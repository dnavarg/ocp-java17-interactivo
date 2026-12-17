export const STUDY_AVAILABLE = new Set([
  'ch01-building-blocks',
  'ch02-operators',
  'ch03-making-decisions',
  'ch04-core-apis',
  'ch05-methods',
  'ch06-class-design',
  'ch07-beyond-classes',
  'ch08-lambdas-functional',
  'ch09-collections-generics',
  'ch10-streams',
  'ch11-exceptions-localization',
  'ch12-modules',
  'ch13-concurrency',
  'ch14-io-nio2',
  'ch15-jdbc',
]);

const STUDY_LOADERS = {
  'ch01-building-blocks': () => import('./01-building-blocks.js'),
  'ch02-operators': () => import('./02-operators.js'),
  'ch03-making-decisions': () => import('./03-making-decisions.js'),
  'ch04-core-apis': () => import('./04-core-apis.js'),
  'ch05-methods': () => import('./05-methods.js'),
  'ch06-class-design': () => import('./06-class-design.js'),
  'ch07-beyond-classes': () => import('./07-beyond-classes.js'),
  'ch08-lambdas-functional': () => import('./08-lambdas-functional.js'),
  'ch09-collections-generics': () => import('./09-collections-generics.js'),
  'ch10-streams': () => import('./10-streams.js'),
  'ch11-exceptions-localization': () => import('./11-exceptions-localization.js'),
  'ch12-modules': () => import('./12-modules.js'),
  'ch13-concurrency': () => import('./13-concurrency.js'),
  'ch14-io-nio2': () => import('./14-io-nio2.js'),
  'ch15-jdbc': () => import('./15-jdbc.js'),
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
