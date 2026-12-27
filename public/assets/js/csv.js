// Spreadsheets run cells that start with = + - @, so those get a leading '.
const cell = (v) => { let s = String(v ?? ''); if (/^[=+\-@\t\r]/.test(s) && typeof v !== 'number') s = `'${s}`; return /[",\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s; };
export function downloadCsv(name, rows) {
  const url = URL.createObjectURL(new Blob([`\ufeff${rows.map((r) => r.map(cell).join(',')).join('\r\n')}`], { type: 'text/csv' })), a = document.createElement('a');
  a.href = url; a.download = `${name.replace(/[^\p{L}\p{N} _-]/gu, '').trim() || 'class'}.csv`; a.click();
  setTimeout(() => URL.revokeObjectURL(url), 5000);
}
