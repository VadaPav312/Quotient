import { vercel } from '../lib/vercel.js';
import { decks } from '../lib/handlers.js';
export default vercel(decks, {
  methods: ['GET', 'POST', 'PUT', 'DELETE'],
  bucket: (m) => (m === 'GET' ? 'deckRead' : 'deckWrite')
});
