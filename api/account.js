import { endpoint } from '../lib/http.js';
import { accountInfo, accountUpdate, accountDelete } from '../lib/accounts.js';
export default endpoint({
  GET: { run: accountInfo, bucket: 'read', auth: true },
  POST: { run: accountUpdate, bucket: 'write', auth: true },
  DELETE: { run: accountDelete, bucket: 'write', auth: true }
}, { maxBytes: 20_000 });
