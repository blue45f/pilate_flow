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
const RELATIVE_MODULE_IMPORT = /((?:import|export)\s+(?:[^'"]*?\s+from\s+)?['"])(\.\.?\/[^'"]+)(['"])/g;

/**
 * Build the browser's read-only, in-memory module graph before opening the local server.
 * Only the explicit harness entry points and their relative dependencies are exposed.
 * Request paths are keys into this snapshot, never filesystem inputs.
 */
export function createBrowserSourceSnapshot(repoRoot, entryFiles) {
  const root = fs.realpathSync(repoRoot);
  const sourceRoot = path.join(root, 'src');
  if (fs.realpathSync(sourceRoot) !== sourceRoot) {
    throw new RangeError('Audit source directory must not be a symbolic link.');
  }

  const modules = new Map();
  function visit(filename) {
    const relative = path.relative(sourceRoot, filename);
    const canonical = fs.realpathSync(filename);
    if (
      !relative || relative === '..' || relative.startsWith(`..${path.sep}`) ||
      path.isAbsolute(relative) || canonical !== filename ||
      !BROWSER_SOURCE_EXTENSIONS.has(path.extname(filename)) || !fs.statSync(filename).isFile()
    ) {
      throw new RangeError('Audit module is outside the permitted source files.');
    }
    const key = '/src/' + relative.split(path.sep).join('/');
    if (modules.has(key)) return key;
    modules.set(key, '');

    const source = fs.readFileSync(filename, 'utf8');
    if (filename.endsWith('.json')) {
      modules.set(key, `export default ${source};\n`);
      return key;
    }

    const javascript = module.stripTypeScriptTypes(source, { mode: 'transform', sourceUrl: key });
    const rewritten = javascript.replace(RELATIVE_MODULE_IMPORT, (original, prefix, specifier, suffix) => {
      const dependency = resolveRelativePath(path.dirname(filename), specifier);
      return dependency ? `${prefix}${visit(dependency)}${suffix}` : original;
    });
    modules.set(key, rewritten);
    return key;
  }

  for (const entry of entryFiles) visit(path.resolve(sourceRoot, entry));
  return { get: (pathname) => modules.get(pathname) };
}
