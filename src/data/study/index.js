export const STUDY_AVAILABLE = new Set(['ch03-making-decisions']);

const STUDY_LOADERS = {
  'ch03-making-decisions': () => import('./03-making-decisions.js'),
};

const studyCache = new Map();

export async function loadStudyGuide(topicId) {
  if (!STUDY_LOADERS[topicId]) {
    return null;
  }
  if (studyCache.has(topicId)) {
    return studyCache.get(topicId);
  }
  const mod = await STUDY_LOADERS[topicId]();
  const data = mod.default ?? mod;
  studyCache.set(topicId, data);
  return data;
}
