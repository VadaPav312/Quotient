// One hand-made interactive visual per topic, keyed by topic id.
import alg1 from './alg1.js';
import geo from './geo.js';
import alg2 from './alg2.js';
import precalc from './precalc.js';
import calcab from './calcab.js';
import calcbc from './calcbc.js';

const ALL = { alg1, geo, alg2, precalc, calcab, calcbc };
export function visualFor(topicId) {
  const [course, id] = topicId.split('.');
  return ALL[course]?.[id] || null;
}
export { mountVisual } from './engine.js';
export const VISUAL_IDS = Object.entries(ALL).flatMap(([c, set]) => Object.keys(set).map((id) => `${c}.${id}`));
