import { endpoint } from '../lib/http.js';
import { vision } from '../lib/handlers.js';
export default endpoint({ POST: { run: vision, bucket: 'vision' } }, { maxBytes: 12_000_000 });
