import fs from 'node:fs';
import module from 'node:module';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const BUNDLED_THIRD_PARTY_URL =
  'file:///usr/local/lib/node_modules/chrome-devtools-mcp/build/src/third_party/index.js';

const ZOD_SHIM_SOURCE = `
import { zod } from "${BUNDLED_THIRD_PARTY_URL}";
export const z = zod;
export default zod;
`;

function resolveRelativePath(parentDir, specifier) {
  for (const ext of ['', '.ts', '.tsx', '.js', '.mjs', '.json']) {
    const candidate = path.resolve(parentDir, specifier + ext);
    if (fs.existsSync(candidate) && fs.statSync(candidate).isFile()) {
      return candidate;
    }
  }
  return null;
}

module.registerHooks({
  resolve(specifier, context, nextResolve) {
    if (specifier === 'zod') {
      return {
        url: `data:text/javascript,${encodeURIComponent(ZOD_SHIM_SOURCE)}`,
        shortCircuit: true,
      };
    }

    if (
      (specifier.startsWith('./') || specifier.startsWith('../')) &&
      context.parentURL &&
      context.parentURL.startsWith('file:')
    ) {
      const parentDir = path.dirname(fileURLToPath(context.parentURL));
      const resolvedFile = resolveRelativePath(parentDir, specifier);
      if (resolvedFile) {
        return {
          url: pathToFileURL(resolvedFile).href,
          shortCircuit: true,
        };
      }
    }

    return nextResolve(specifier, context);
  },

  load(url, context, nextLoad) {
    if (url.startsWith('file:') && url.endsWith('.json')) {
      const raw = fs.readFileSync(fileURLToPath(url), 'utf8');
      return {
        format: 'module',
        source: `export default ${raw};\n`,
        shortCircuit: true,
      };
    }
    return nextLoad(url, context);
  },
});

const BROWSER_SOURCE_EXTENSIONS = new Set(['.ts', '.tsx', '.js', '.mjs', '.json']);

export function resolveBrowserSourceFile(filePath, repoRoot) {
  const configuredSource = path.join(fs.realpathSync(repoRoot), 'src');
  const canonicalSource = fs.realpathSync(configuredSource);
  if (canonicalSource !== configuredSource) {
    throw new RangeError('Audit source directory must not be a symbolic link.');
  }

  const canonicalFile = fs.realpathSync(filePath);
  const relative = path.relative(canonicalSource, canonicalFile);
  if (
    !relative || relative === '..' || relative.startsWith(`..${path.sep}`) ||
    path.isAbsolute(relative) || !BROWSER_SOURCE_EXTENSIONS.has(path.extname(canonicalFile)) ||
    !fs.statSync(canonicalFile).isFile()
  ) {
    throw new RangeError('File is outside the audit source boundary or has unsupported type.');
  }
  return canonicalFile;
}

/**
 * Transforms a read-only TypeScript or JSON file from `src/` into browser-loadable
 * ES module JavaScript without modifying any source file on disk.
 */
export function transformRepoFileForBrowser(absFilePath, repoRoot) {
  const canonicalRoot = fs.realpathSync(repoRoot);
  const sourceFile = resolveBrowserSourceFile(absFilePath, canonicalRoot);
  if (sourceFile.endsWith('.json')) {
    const raw = fs.readFileSync(sourceFile, 'utf8');
    return `export default ${raw};\n`;
  }

  const rawTs = fs.readFileSync(sourceFile, 'utf8');
  const stripped = module.stripTypeScriptTypes(rawTs, {
    mode: 'transform',
    sourceUrl: path.relative(canonicalRoot, sourceFile),
  });

  const fileDir = path.dirname(sourceFile);

  return stripped.replace(
    /((?:import|export)\s+(?:[^'"]*?\s+from\s+)?['"])(\.\.?\/[^'"]+)(['"])/g,
    (fullMatch, prefix, specifier, suffix) => {
      const resolved = resolveRelativePath(fileDir, specifier);
      if (!resolved) {
        return fullMatch;
      }
      const safeImport = resolveBrowserSourceFile(resolved, canonicalRoot);
      const relFromRepo = '/' + path.relative(canonicalRoot, safeImport).split(path.sep).join('/');
      return `${prefix}${relFromRepo}${suffix}`;
    },
  );
}
