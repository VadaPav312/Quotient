// Turns PDFs and photos into JPEG pages in the browser. Used by Import and by
// teachers uploading a worksheet.
const PDFJS = 'https://cdn.jsdelivr.net/npm/pdfjs-dist@4.10.38/build/pdf.min.mjs';
const PDFJS_WORKER = 'https://cdn.jsdelivr.net/npm/pdfjs-dist@4.10.38/build/pdf.worker.min.mjs';
export const MAX_SIDE = 1600;

let pdfjsLib = null;
export async function loadPdfJs() {
  if (pdfjsLib) return pdfjsLib;
  pdfjsLib = await import(PDFJS);
  // Workers must be same-origin: wrap the CDN worker in a blob module worker.
  try {
    const blob = new Blob([`import "${PDFJS_WORKER}";`], { type: 'text/javascript' });
    pdfjsLib.GlobalWorkerOptions.workerPort = new Worker(URL.createObjectURL(blob), { type: 'module' });
  } catch { pdfjsLib.GlobalWorkerOptions.workerSrc = PDFJS_WORKER; }
  return pdfjsLib;
}

export async function imageToJpeg(src, { maxSide = MAX_SIDE, maxChars = 1.7e6 } = {}) {
  // src: File/Blob or canvas
  let bmp, w, hgt;
  if (src instanceof HTMLCanvasElement) { bmp = src; w = src.width; hgt = src.height; }
  else {
    try { bmp = await createImageBitmap(src); }
    catch { throw new Error(`Couldn't open ${src.name || 'that image'}. HEIC photos may need converting to JPG first.`); }
    w = bmp.width; hgt = bmp.height;
  }
  const k = Math.min(1, maxSide / Math.max(w, hgt));
  const c = document.createElement('canvas');
  c.width = Math.round(w * k); c.height = Math.round(hgt * k);
  const g = c.getContext('2d');
  g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height);
  g.drawImage(bmp, 0, 0, c.width, c.height);
  let q = 0.85, url = c.toDataURL('image/jpeg', q);
  while (url.length > maxChars && q > 0.4) { q -= 0.15; url = c.toDataURL('image/jpeg', q); }
  return { mime: 'image/jpeg', data: url.split(',')[1], canvas: c };
}

export const isPdf = (f) => f.type === 'application/pdf' || /\.pdf$/i.test(f.name);
// Every page of the chosen files, in order: [{ mime, data, canvas }].
export async function toPages(files, max, opts) {
  const out = [];
  let left = 0;
  for (const f of files) {
    if (!isPdf(f)) { if (out.length < max) out.push(await imageToJpeg(f, opts)); else left++; continue; }
    const lib = await loadPdfJs(), doc = await lib.getDocument({ data: await f.arrayBuffer(), isEvalSupported: false }).promise;
    for (let p = 1; p <= doc.numPages; p++) {
      if (out.length >= max) { left += doc.numPages - p + 1; break; }
      const page = await doc.getPage(p), v = page.getViewport({ scale: 1 }), vp = page.getViewport({ scale: Math.min(2, MAX_SIDE / Math.max(v.width, v.height)) });
      const c = document.createElement('canvas'); c.width = Math.round(vp.width); c.height = Math.round(vp.height);
      await page.render({ canvasContext: c.getContext('2d'), viewport: vp, background: '#fff' }).promise;
      out.push(await imageToJpeg(c, opts));
    }
  }
  return { pages: out, left };
}
