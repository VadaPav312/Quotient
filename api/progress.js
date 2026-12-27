import { endpoint } from '../lib/http.js';
import { saveProgress, fullProgress } from '../lib/progress.js';
export default endpoint({
  GET: { run: (ctx) => fullProgress(ctx.user.uid), bucket: 'read', auth: true },
  POST: { run: saveProgress, bucket: 'write', auth: true }
}, { maxBytes: 100_000 });
