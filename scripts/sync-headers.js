// Regenerates vercel.json's security headers from lib/csp.js so production
// and local dev never drift apart. Usage: npm run sync-headers
import fs from 'fs';
import { headers } from '../lib/csp.js';

const config = {
  $schema: 'https://openapi.vercel.sh/vercel.json',
  framework: null,
  outputDirectory: 'public',
  cleanUrls: true,
  functions: { 'api/*.js': { maxDuration: 60 } },
  headers: [{
    source: '/(.*)',
    headers: [
      ...Object.entries(headers()).map(([key, value]) => ({ key, value })),
      { key: 'Strict-Transport-Security', value: 'max-age=63072000; includeSubDomains; preload' }
    ]
  }]
};
fs.writeFileSync(new URL('../vercel.json', import.meta.url), JSON.stringify(config, null, 2) + '\n');
console.log('vercel.json updated');
