// One hand-made interactive visual per topic, keyed by topic id.
import alg1 from './alg1.js';
import geo from './geo.js';
import alg2 from './alg2.js';
import precalc from './precalc.js';
import calcab from './calcab.js';
import calcbc from './calcbc.js';
import stats from './stats.js';

import { render, start, W, H } from './engine.js';

const ALL = { alg1, geo, alg2, precalc, calcab, calcbc, stats };
export function visualFor(topicId) {
  const [course, id] = topicId.split('.');
  return ALL[course]?.[id] || null;
}
export { mountVisual } from './engine.js';
// The visual's opening frame as a still picture.
export function thumb(topicId) {
  const v = visualFor(topicId);
  return `<svg viewBox="0 0 ${W} ${H}" aria-hidden="true">${v ? render(v, start(v)).svg : ''}</svg>`;
}
export const VISUAL_IDS = Object.entries(ALL).flatMap(([c, set]) => Object.keys(set).map((id) => `${c}.${id}`));
