// Every valid topic id ("alg1.slope"), so progress can only be saved against
// topics that exist.
import { SYLLABUS } from '../public/assets/js/topics/syllabus.js';

export const COURSE_IDS = Object.keys(SYLLABUS);
export const TOPIC_IDS = new Set(COURSE_IDS.flatMap((c) => SYLLABUS[c].flatMap(([, ids]) => ids.map((id) => `${c}.${id}`))));
// What can be finished: topic parts 0-3 ("alg1.slope:2") and unit mixed sets ("alg1:cp:0").
export function validDone(key) {
  const [a, b, c] = String(key).split(':');
  if (b === 'cp') return COURSE_IDS.includes(a) && /^\d{1,2}$/.test(c) && Number(c) < SYLLABUS[a].length;
  return TOPIC_IDS.has(a) && /^[0-3]$/.test(b) && c === undefined;
}
