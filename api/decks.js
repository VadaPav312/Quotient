import { endpoint } from '../lib/http.js';
import { decks } from '../lib/handlers.js';
const write = { run: decks, bucket: 'deckWrite' };
export default endpoint({ GET: { run: decks, bucket: 'deckRead' }, POST: write, PUT: write, DELETE: write }, { maxBytes: 1_200_000 });
