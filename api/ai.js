import { vercel } from '../lib/vercel.js';
import { ai } from '../lib/handlers.js';
export default vercel((m, q, body) => ai(body));
