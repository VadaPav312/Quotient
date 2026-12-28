import { endpoint } from '../lib/http.js';
import { live } from '../lib/live.js';
export default endpoint({ POST: { run: live, bucket: 'live' } }, { maxBytes: 60_000 });
