import { endpoint } from '../lib/http.js';
import { auth, authInfo } from '../lib/accounts.js';
export default endpoint({ GET: { run: authInfo, bucket: 'read' }, POST: { run: auth, bucket: 'auth' } }, { maxBytes: 20_000 });
