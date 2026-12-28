// Lists every file the site needs to work with no internet, for public/sw.js.
// Usage: node scripts/sync-offline.js          (npm test checks it's up to date)
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
const root = fileURLToPath(new URL('../public/', import.meta.url));
const SKIP = /^(sw\.js|404\.html|assets\/offline\.json)$|^\.|\/\./;
export const files = () => fs.readdirSync(root, { recursive: true, withFileTypes: true }).filter((f) => f.isFile()).map((f) => path.relative(root, path.join(f.parentPath, f.name)).split(path.sep).join('/')).filter((f) => !SKIP.test(f)).map((f) => (f === 'index.html' ? '/' : `/${f.replace(/\.html$/, '')}`)).sort();
export const target = path.join(root, 'assets/offline.json');
if (process.argv[1] === fileURLToPath(import.meta.url)) { fs.writeFileSync(target, `${JSON.stringify(files(), null, 0)}\n`); console.log(`${files().length} files listed`); }
