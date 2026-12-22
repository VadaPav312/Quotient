import { vercel } from '../lib/vercel.js';
import { vision } from '../lib/handlers.js';
export default vercel((m, q, body) => vision(body), { bucket: () => 'vision' });
