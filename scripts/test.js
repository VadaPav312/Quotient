// Runs every check, split by course so the parts run side by side.
// Usage: npm test            everything
//        npm test -- stats   one course (plus the API checks)
import { spawn } from 'child_process';
import os from 'os';
import { SYLLABUS } from '../public/assets/js/topics/syllabus.js';

const only = process.argv[2];
const courses = Object.keys(SYLLABUS).filter((c) => !only || c === only);
const jobs = [
  ['check-api.js'], ['check-mistakes.js'], ['check-inknet.js'], ['check-offline.js'], ['check-foresight.js'],
  ...courses.map((c) => ['check-topics.js', `${c}.`]),
  ...courses.map((c) => ['check-visuals.js', `${c}.`])
];
const width = Math.max(2, Math.min(6, Math.floor(os.availableParallelism() / 2))); // leave the computer usable
let failed = 0;
async function worker() {
  for (let job; (job = jobs.shift());) {
    await new Promise((done) => {
      const p = spawn(process.execPath, [new URL(job[0], import.meta.url).pathname.replace(/%20/g, ' '), ...job.slice(1)], { env: process.env });
      let out = '';
      p.stdout.on('data', (d) => { out += d; }); p.stderr.on('data', (d) => { out += d; });
      p.on('close', (code) => { if (code) failed++; console.log(`${code ? '✗' : '✓'} ${job.join(' ')}\n${code ? out : `  ${out.trim().split('\n').at(-1)}`}`); done(); });
    });
  }
}
await Promise.all(Array.from({ length: width }, worker));
console.log(failed ? `\n${failed} checks failed` : '\nEverything passed');
process.exit(failed ? 1 : 0);
