import { vercel } from '../lib/vercel.js';
import { announce } from '../lib/announce.js';
export default vercel(announce, {
  methods: ['GET', 'POST'],
  bucket: (m) => (m === 'GET' ? 'announceRead' : 'announceWrite')
});
