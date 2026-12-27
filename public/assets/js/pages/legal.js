// Privacy and Terms: static text, plus the site's contact address if one is set.
import { initPage, $, h, esc } from '../ui.js';

initPage('', { footer: true });
fetch('/api/auth').then((r) => r.json()).then(({ contact }) => {
  if (contact) $('[data-contact]').replaceWith(h(`<span>Questions? Email <a href="mailto:${esc(contact)}">${esc(contact)}</a>.</span>`));
}).catch(() => {});
