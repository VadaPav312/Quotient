// Records the demo against a made-up class: npm run demo
// Same app, but accounts are pretend and the data goes to a throwaway file, so
// the real database and real sign-in are never touched.
import path from 'path';
import { fileURLToPath } from 'url';

const DIR = path.dirname(fileURLToPath(import.meta.url));
Object.assign(process.env, {
  PORT: process.env.DEMO_PORT || '3100', DEMO_CLASS: '1',
  STORE: 'file', STORE_FILE: path.join(DIR, '.cache', 'class.json'),
  FIREBASE_AUTH_EMULATOR_HOST: '127.0.0.1:9099', FIREBASE_PROJECT_ID: 'demo-quotient', FIREBASE_API_KEY: 'demo-key'
});
await import('../server.js');
