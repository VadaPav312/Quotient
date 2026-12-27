import { endpoint } from '../lib/http.js';
import { readClasses, changeClasses } from '../lib/classes.js';
export default endpoint({
  GET: { run: readClasses, bucket: 'read', auth: true },
  POST: { run: changeClasses, bucket: 'write', auth: true }
}, { maxBytes: 20_000 });
