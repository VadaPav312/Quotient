// The one InkNet a page uses, with what it has learned of this person's handwriting.
import { loadNet } from './inknet.js';
import { store } from './ui.js';
let net = null;
export const getNet = () => (net ||= loadNet().then((n) => { n.version = 0; try { n.restore(store.get('inknet')); } catch { store.del('inknet'); } return n; }).catch((e) => { net = null; throw e; }));
export const keepNet = (n) => store.set('inknet', n.save());
