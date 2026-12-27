import { endpoint } from '../lib/http.js';
import { readAssign, changeAssign } from '../lib/assign.js';
export default endpoint({
  GET: { run: readAssign, bucket: 'read', auth: true },
  POST: { run: changeAssign, bucket: 'work', auth: true }
}, { maxBytes: 900_000 });
