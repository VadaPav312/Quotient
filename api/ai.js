import { endpoint } from '../lib/http.js';
import { ai } from '../lib/handlers.js';
export default endpoint({ POST: { run: ai, bucket: 'ai' } });
