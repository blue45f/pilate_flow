import { createServer } from 'vite';
import { fileURLToPath } from 'node:url';

const server = await createServer({
  root: fileURLToPath(new URL('../', import.meta.url)),
  configFile: false,
  optimizeDeps: { noDiscovery: true, include: [] },
  server: { middlewareMode: true, hmr: false },
  appType: 'custom',
});
try {
  const scope = process.argv.find((arg) => arg.startsWith('--scope='))?.slice(8) ?? 'world';
  const choices = {
    world: ['/src/data/worldPilatesRepertoire1000.ts', 'WORLD_PILATES_EXERCISES'],
    initial: ['/src/data/pilatesCatalog.ts', 'INITIAL_EXERCISES'],
    specialty: ['/src/data/completePilatesSpecialtyRepertoire.ts', 'SPECIALTY_PILATES_EXERCISES'],
  };
  if (!Object.hasOwn(choices, scope)) throw new Error('scope must be world, initial, or specialty');
  const [modulePath, exportName] = choices[scope];
  const exercises = (await server.ssrLoadModule(modulePath))[exportName];
  const { INSTRUCTOR_VIDEO_SOURCES } = await server.ssrLoadModule('/src/data/instructorVideoSources.ts');
  const { getExerciseVideoReferences, getInstructorVideoSources, buildExerciseVideoDiscoveryLinks } = await server.ssrLoadModule('/src/utils/exerciseVideoReferences.ts');
  const { hasDirectExerciseArtwork } = await server.ssrLoadModule('/src/utils/exerciseArtworkCache.ts');
  const byApparatus = {};
  const distinctVideos = new Set();
  const publishedLinks = new Set();
  const rows = exercises.map((exercise) => {
    const references = getExerciseVideoReferences(exercise);
    const official = getInstructorVideoSources(exercise);
    references.forEach(({ videoId }) => distinctVideos.add(videoId));
    official.forEach(({ href }) => publishedLinks.add(href));
    const group = (byApparatus[exercise.apparatus] ??= { total: 0, withoutYouTube: 0, withoutBoth: 0, directArtwork: 0 });
    group.total += 1;
    if (!references.length) group.withoutYouTube += 1;
    if (!references.length && !official.length) group.withoutBoth += 1;
    if (hasDirectExerciseArtwork(exercise)) group.directArtwork += 1;
    return {
      id: exercise.id,
      name: exercise.nameKo,
      apparatus: exercise.apparatus,
      videos: references.map(({ videoId, relation, exactDemonstrationVerified, professionalReviewVerified }) => ({
        videoId, relation, exactDemonstrationVerified, professionalReviewVerified,
      })),
      publisherPages: official.map(({ href, match }) => ({ href, match })),
      namedDiscovery: buildExerciseVideoDiscoveryLinks(exercise).isCatalogSearch,
    };
  });
  const catalogIds = new Set(rows.map(({ id }) => id));
  const unmatchedPublisherRecords = scope === 'world'
    ? INSTRUCTOR_VIDEO_SOURCES.map(({ exerciseId }) => exerciseId).filter((id) => !catalogIds.has(id))
    : [];
  const unmappedPublisherRows = INSTRUCTOR_VIDEO_SOURCES.filter((item) => catalogIds.has(item.exerciseId) && !publishedLinks.has(item.href));
  console.log(JSON.stringify({
    scope: exportName,
    total: rows.length,
    withYouTube: rows.filter((row) => row.videos.length).length,
    withPublisherPage: rows.filter((row) => row.publisherPages.length).length,
    distinctYouTube: distinctVideos.size,
    distinctPublisherPages: publishedLinks.size,
    exactVideoDemonstrations: rows.filter((row) => row.videos.some((video) => video.exactDemonstrationVerified)).length,
    professionalVideoReview: rows.filter((row) => row.videos.some((video) => video.professionalReviewVerified)).length,
    namedDiscovery: rows.filter((row) => row.namedDiscovery).length,
    unmatchedPublisherRecords,
    unmappedPublisherRows: unmappedPublisherRows.map(({ exerciseId }) => exerciseId),
    byApparatus,
    ...(process.argv.includes('--details') ? { rows } : {}),
  }, null, 2));
  if (unmatchedPublisherRecords.length || unmappedPublisherRows.length || catalogIds.size !== rows.length) process.exitCode = 1;
} finally {
  await server.close();
}
