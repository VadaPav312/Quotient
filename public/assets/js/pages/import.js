import { initPage, animate, stagger, reduced, $, $$, h, icon, esc, store, toast, segmented, sound, setBar } from '../ui.js';
import { rich } from '../math.js';
import { answerWidget, qHtml, answerHtml, stepsHtml, revealSteps, fromAi, typeable, INPUT_TIPS } from '../problem.js';
import { ai, vision } from '../api.js';

initPage('import');
const view = $('#view');
const PDFJS = 'https://cdn.jsdelivr.net/npm/pdfjs-dist@4.10.38/build/pdf.min.mjs';
const PDFJS_WORKER = 'https://cdn.jsdelivr.net/npm/pdfjs-dist@4.10.38/build/pdf.worker.min.mjs';
const MAX_PAGES = 6, MAX_SIDE = 1600, MAX_FILE = 20 * 1024 * 1024;

let files = []; // { file, kind: 'pdf'|'image', url? }

// ═════════════════════════════════════════════════════════════════════════
//  Start screen
// ═════════════════════════════════════════════════════════════════════════
function renderStart() {
  files = [];
  view.innerHTML = `
    <p class="eyebrow" data-reveal>Import</p>
    <h1 class="display" data-reveal>Worksheet in, study set out.</h1>
    <p class="lead muted" style="max-width:620px" data-reveal>Drop a PDF or a photo of your worksheet, or paste the questions. You'll get a quiz with worked solutions and a flashcard deck you can share.</p>
    <label class="drop" id="drop" data-reveal>
      <input type="file" id="file" accept="application/pdf,image/*" multiple hidden>
      <div class="art">${icon('upload')}</div>
      <h3>Drop files here, or click to choose</h3>
      <p>PDF or images, up to ${MAX_PAGES} pages. Handwriting and scans work too.</p>
      <div class="types"><span class="chip">PDF</span><span class="chip">PNG</span><span class="chip">JPG</span><span class="chip">HEIC from phones</span></div>
    </label>
    <div class="files" id="files"></div>
    <div class="row" id="file-go" hidden style="margin-top:14px"><span class="spacer"></span><button class="btn btn-primary btn-lg" id="go-files">${icon('wand')}Convert</button></div>
    <div class="or" data-reveal>or paste text</div>
    <div class="paste" data-reveal>
      <textarea class="textarea" id="paste" placeholder="1. Solve 3x + 5 = 20&#10;2. Factor x² − 9&#10;3. What is the slope of the line through (1, 2) and (3, 8)?"></textarea>
      <div class="row"><span class="faint" style="font-size:13px" id="paste-count"></span><span class="spacer"></span><button class="btn btn-primary" id="go-text" disabled>${icon('wand')}Convert text</button></div>
    </div>`;
  const drop = $('#drop'), input = $('#file');
  input.addEventListener('change', () => addFiles([...input.files]));
  ['dragenter', 'dragover'].forEach((ev) => drop.addEventListener(ev, (e) => { e.preventDefault(); drop.classList.add('over'); }));
  ['dragleave', 'drop'].forEach((ev) => drop.addEventListener(ev, (e) => { e.preventDefault(); drop.classList.remove('over'); }));
  drop.addEventListener('drop', (e) => addFiles([...e.dataTransfer.files]));
  document.onpaste = (e) => { const imgs = [...(e.clipboardData?.files || [])].filter((f) => f.type.startsWith('image/')); if (imgs.length) { e.preventDefault(); addFiles(imgs); } };
  const ta = $('#paste');
  ta.addEventListener('input', () => { const n = ta.value.trim().length; $('#go-text').disabled = n < 8; $('#paste-count').textContent = n ? `${n.toLocaleString()} characters` : ''; });
  $('#go-text').addEventListener('click', () => convert({ text: ta.value.trim() }));
  $('#go-files').addEventListener('click', () => convert({ files }));
}

function addFiles(list) {
  for (const f of list) {
    if (f.size > MAX_FILE) { toast(`${f.name} is over 20 MB.`, 'bad'); continue; }
    const kind = f.type === 'application/pdf' || /\.pdf$/i.test(f.name) ? 'pdf' : f.type.startsWith('image/') || /\.(heic|heif)$/i.test(f.name) ? 'image' : null;
    if (!kind) { toast(`${f.name} isn't a PDF or image.`, 'bad'); continue; }
    if (kind === 'pdf' && files.some((x) => x.kind === 'pdf')) { toast('One PDF at a time.'); continue; }
    files.push({ file: f, kind, url: kind === 'image' ? URL.createObjectURL(f) : null });
  }
  renderFiles();
}
function renderFiles() {
  const el = $('#files');
  el.innerHTML = files.map((f, i) => `<div class="file-chip">${f.url ? `<img src="${f.url}" alt="">` : `<span class="ph">${icon('file')}</span>`}<div><div style="font-weight:550">${esc(f.file.name)}</div><div class="faint" style="font-size:12px">${(f.file.size / 1024 / 1024).toFixed(1)} MB</div></div><button data-rm="${i}" aria-label="Remove">${icon('x')}</button></div>`).join('');
  $('#file-go').hidden = !files.length;
  el.onclick = (e) => { const b = e.target.closest('[data-rm]'); if (b) { files.splice(+b.dataset.rm, 1); renderFiles(); } };
  if (!reduced) animate($$('.file-chip', el), { opacity: [0, 1], y: [8, 0], delay: stagger(40), duration: 400, ease: 'outExpo' });
}

// ═════════════════════════════════════════════════════════════════════════
//  Conversion
// ═════════════════════════════════════════════════════════════════════════
let pdfjsLib = null;
async function loadPdfJs() {
  if (pdfjsLib) return pdfjsLib;
  pdfjsLib = await import(PDFJS);
  // Workers must be same-origin: wrap the CDN worker in a blob module worker.
  try {
    const blob = new Blob([`import "${PDFJS_WORKER}";`], { type: 'text/javascript' });
    pdfjsLib.GlobalWorkerOptions.workerPort = new Worker(URL.createObjectURL(blob), { type: 'module' });
  } catch { pdfjsLib.GlobalWorkerOptions.workerSrc = PDFJS_WORKER; }
  return pdfjsLib;
}

function progressUI(labels) {
  view.innerHTML = `<div style="text-align:center;padding-top:6vh">
    <p class="eyebrow">Working on it</p>
    <h1 class="display" style="font-size:clamp(36px,5vw,56px)">Reading your worksheet…</h1>
    <div class="page-thumbs" id="thumbs"></div>
    <div class="steps-live">${labels.map((l, i) => `<div class="sl" data-i="${i}"><span class="ic"></span>${esc(l)}</div>`).join('')}</div>
  </div>`;
  if (!reduced) animate('.steps-live .sl', { opacity: [0, 1], x: [-8, 0], delay: stagger(70), duration: 400, ease: 'outExpo' });
  return (i) => $$('.sl').forEach((el, k) => {
    el.classList.toggle('done', k < i); el.classList.toggle('active', k === i);
    const ic = $('.ic', el);
    ic.innerHTML = k < i ? icon('check') : k === i ? '<span class="loader" style="width:14px;height:14px;border-width:2px"></span>' : '';
  });
}

async function imageToJpeg(src, maxSide = MAX_SIDE) {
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
  while (url.length > 1.7e6 && q > 0.4) { q -= 0.15; url = c.toDataURL('image/jpeg', q); }
  return { mime: 'image/jpeg', data: url.split(',')[1], canvas: c };
}

async function convert({ text, files: fs }) {
  document.onpaste = null;
  try {
    let result;
    if (text) {
      const step = progressUI(['Reading the text', 'Solving each problem', 'Writing flashcards']);
      step(0); await tick(300); step(1);
      const t = setTimeout(() => step(2), 6000);
      result = await ai('import', { text: text.slice(0, 30000) });
      clearTimeout(t);
      step(3);
    } else {
      const pdf = fs.find((f) => f.kind === 'pdf');
      const step = progressUI([pdf ? 'Opening the PDF' : 'Preparing images', 'Reading every page', 'Solving each problem', 'Writing flashcards']);
      step(0);
      let images = [], pdfText = '';
      if (pdf) {
        const lib = await loadPdfJs();
        const doc = await lib.getDocument({ data: await pdf.file.arrayBuffer(), isEvalSupported: false }).promise;
        if (doc.numPages > MAX_PAGES) toast(`Only the first ${MAX_PAGES} of ${doc.numPages} pages will be used.`);
        const n = Math.min(doc.numPages, MAX_PAGES);
        let textChars = 0;
        for (let p = 1; p <= n; p++) {
          const page = await doc.getPage(p);
          const tc = await page.getTextContent();
          const pt = tc.items.map((it) => it.str + (it.hasEOL ? '\n' : ' ')).join('');
          textChars += pt.replace(/\s/g, '').length;
          pdfText += `\n\n--- Page ${p} ---\n${pt}`;
          const vp = page.getViewport({ scale: 1 });
          const scale = Math.min(2, MAX_SIDE / Math.max(vp.width, vp.height));
          const v2 = page.getViewport({ scale });
          const c = document.createElement('canvas'); c.width = Math.round(v2.width); c.height = Math.round(v2.height);
          await page.render({ canvasContext: c.getContext('2d'), viewport: v2, background: '#fff' }).promise;
          images.push(await imageToJpeg(c));
          thumb(c);
        }
        // Math in PDFs often extracts badly: prefer the page images unless the
        // PDF is long and text-heavy enough that text is cheaper and accurate.
        const textHeavy = textChars / n > 1500 && !/[∫√∑π≤≥]/.test(pdfText);
        if (textHeavy) images = [];
      }
      for (const f of fs.filter((x) => x.kind === 'image').slice(0, MAX_PAGES - images.length)) {
        const im = await imageToJpeg(f.file);
        images.push(im); thumb(im.canvas);
      }
      step(1);
      const t1 = setTimeout(() => step(2), 5000), t2 = setTimeout(() => step(3), 14000);
      try {
        result = images.length
          ? await vision('import', { images: images.map(({ mime, data }) => ({ mime, data })) })
          : await ai('import', { text: pdfText.slice(0, 30000) });
      } catch (e) {
        // If vision isn't configured but the PDF has a text layer, fall back to text.
        if (/not configured/i.test(e.message) && pdfText.replace(/\s|---|Page \d+/g, '').length > 40) result = await ai('import', { text: pdfText.slice(0, 30000) });
        else throw e;
      } finally { clearTimeout(t1); clearTimeout(t2); }
      step(4);
    }
    if (!result.problems.length && !result.cards.length) throw new Error(result.title && result.title !== 'Imported worksheet' ? result.title : "Couldn't find any math problems in that. Try a clearer photo or paste the text.");
    sound('done');
    store.set('import:last', result);
    renderResult(result);
  } catch (e) {
    view.innerHTML = `<div style="text-align:center;padding-top:8vh"><h1 class="display" style="font-size:44px">That didn't work.</h1><p class="muted" style="max-width:520px;margin:10px auto 22px">${esc(e.message)}</p><button class="btn btn-primary" id="retry">Try again</button></div>`;
    $('#retry').addEventListener('click', renderStart);
  }
}
const tick = (ms) => new Promise((r) => setTimeout(r, ms));
function thumb(canvas) {
  const t = $('#thumbs'); if (!t) return;
  const img = new Image(); img.src = canvas.toDataURL('image/jpeg', 0.6); img.alt = '';
  t.append(img);
  if (!reduced) animate(img, { opacity: [0, 1], y: [10, 0], rotate: [(Math.random() - 0.5) * 6, 0], duration: 500, ease: 'outBack' });
}

// ═════════════════════════════════════════════════════════════════════════
//  Result
// ═════════════════════════════════════════════════════════════════════════
function renderResult(r) {
  const hasP = r.problems.length, hasC = r.cards.length;
  view.innerHTML = `
    <button class="btn btn-ghost btn-sm" id="back">${icon('chevron', 'icon-flip')}Import something else</button>
    <div class="out-head"><div><p class="eyebrow">Imported</p><h2>${esc(r.title)}</h2></div><span class="faint">${hasP} problems · ${hasC} flashcards</span></div>
    <div class="actions">
      <button class="action primary" data-a="quiz" ${hasP ? '' : 'disabled'}><div class="ai-ic">${icon('play')}</div><h4>Take it as a quiz</h4><p>Answer each one, with hints and full solutions.</p></button>
      <button class="action" data-a="deck" ${hasC ? '' : 'disabled'}><div class="ai-ic">${icon('layers')}</div><h4>Save as flashcards</h4><p>Review the cards, then share the deck by link.</p></button>
      <button class="action" data-a="practice" ${hasP ? '' : 'disabled'}><div class="ai-ic">${icon('wand')}</div><h4>Practice more like these</h4><p>Open in the generator to make similar problems.</p></button>
    </div>
    <div class="seg" id="tab"><button data-value="p" class="${hasP ? 'on' : ''}">Problems (${hasP})</button><button data-value="c" class="${hasP ? '' : 'on'}">Flashcards (${hasC})</button></div>
    <div id="prev"></div>`;
  const showTab = (t) => {
    $('#prev').innerHTML = t === 'p'
      ? `<div class="prev-list">${r.problems.map((p, i) => `<div class="prev-item"><span class="n">${i + 1}</span><div><div class="rich">${rich(p.question)}</div><div class="ans">Answer: <span class="rich">${rich(p.answer)}</span></div></div><span class="diff" data-d="${p.difficulty}"><i></i><i></i><i></i></span></div>`).join('')}</div>`
      : `<div class="prev-list">${r.cards.map((c) => `<div class="prev-card"><div class="rich">${rich(c.front)}</div><div class="rich">${rich(c.back)}</div></div>`).join('')}</div>`;
    if (!reduced) animate($$('#prev .prev-item, #prev .prev-card').slice(0, 12), { opacity: [0, 1], y: [8, 0], delay: stagger(30), duration: 400, ease: 'outExpo' });
  };
  segmented($('#tab'), showTab);
  showTab(hasP ? 'p' : 'c');
  if (!reduced) animate($$('.action'), { opacity: [0, 1], y: [12, 0], delay: stagger(60), duration: 500, ease: 'outExpo' });
  $('#back').addEventListener('click', renderStart);
  view.querySelector('.actions').addEventListener('click', (e) => {
    const a = e.target.closest('[data-a]')?.dataset.a; if (!a) return;
    if (a === 'quiz') runQuiz(r);
    if (a === 'deck') { store.set('fc:draft', { title: r.title, description: 'Imported from a worksheet.', course: '', cards: r.cards }); location.href = '/flashcards#/new'; }
    if (a === 'practice') {
      store.set('practice:set', { title: r.title, problems: r.problems, at: Date.now() });
      const hist = store.get('practice:history', []);
      hist.push({ role: 'user', content: `I imported a worksheet: "${r.title}".` }, { role: 'assistant', content: `Loaded ${r.problems.length} problems from your worksheet. Ask me for more like them, or for help with any one.`, count: r.problems.length, topic: r.title });
      store.set('practice:history', hist.slice(-30));
      location.href = '/practice';
    }
  });
}

// Quiz -------------------------------------------------------------------------
function runQuiz(r) {
  const probs = r.problems.map(fromAi);
  let k = 0, right = 0, answered = false, w = null;
  const results = [];
  view.innerHTML = `<div class="quiz"><div class="quiz-top"><button class="btn btn-ghost btn-icon" id="q-x" title="Back to results">${icon('x')}</button><div class="bar bar-good" id="q-bar"><i></i></div><span class="faint mono" id="q-n" style="font-size:13px"></span></div><div id="q-body"></div></div>`;
  $('#q-x').addEventListener('click', () => renderResult(r));
  function show() {
    if (k >= probs.length) return done();
    const p = probs[k]; answered = false;
    w = answerWidget(p, { mode: 'auto', onSubmit: () => grade() });
    $('#q-n').textContent = `${k + 1}/${probs.length}`;
    $('#q-body').innerHTML = `<div class="card card-pad">
      <div class="row" style="margin-bottom:12px"><span class="chip">Question ${k + 1}</span><span class="diff" data-d="${p.d}"><i></i><i></i><i></i></span></div>
      <div class="q rich">${qHtml(p)}</div><div id="q-ans"></div>${w.kind === 'input' ? `<p class="tip" style="margin-top:6px">${INPUT_TIPS}</p>` : ''}
      <div id="q-out" style="margin-top:12px"></div>
      <div class="foot"><button class="btn btn-ghost btn-sm" id="q-hint">${icon('lightbulb')}Hint</button><span class="spacer"></span><button class="btn btn-ghost" id="q-skip">Skip</button><button class="btn btn-primary" id="q-check">Check</button></div></div>`;
    $('#q-ans').append(w.el); w.focus();
    if (!reduced) animate('#q-body .card', { opacity: [0, 1], x: [28, 0], duration: 450, ease: 'outExpo' });
    $('#q-check').addEventListener('click', () => (answered ? next() : grade()));
    $('#q-skip').addEventListener('click', () => (answered ? next() : grade(true)));
    $('#q-hint').addEventListener('click', (e) => { e.currentTarget.disabled = true; $('#q-out').insertAdjacentHTML('afterbegin', `<div class="hint-box" style="padding:10px 12px;border-radius:9px;background:var(--warn-soft);color:#7a4a00;font-size:14px;margin-bottom:8px" >${p.hint ? rich(p.hint) : 'Write down what is given and what you need to find.'}</div>`); });
  }
  async function grade(skip) {
    if (answered) return;
    if (!skip && !w.hasValue()) { toast('Enter an answer, or skip.'); return; }
    answered = true;
    let ok = skip ? false : w.grade().correct;
    const p = probs[k];
    if (!ok && !skip && p.ans.type === 'text') {
      $('#q-check').disabled = true; $('#q-check').innerHTML = '<span class="loader"></span>Checking';
      try { ok = (await ai('grade', { question: p.q, expected: p.a, given: w.value() })).correct; } catch { /* keep local verdict */ }
      $('#q-check').disabled = false;
    }
    w.lock(ok); if (ok) right++;
    results.push(ok);
    sound(ok ? 'good' : 'bad');
    setBar($('#q-bar'), (k + 1) / probs.length);
    $('#q-out').innerHTML += `<div style="display:flex;gap:8px;align-items:center;padding:10px 12px;border-radius:9px;font-weight:600;font-size:14px;background:var(--${ok ? 'good' : 'bad'}-soft);color:var(--${ok ? 'good' : 'bad'})">${icon(ok ? 'check' : 'x')}${ok ? 'Correct' : `Answer: <span class="rich" style="font-weight:500;color:var(--ink)">${answerHtml(p)}</span>`}</div>
      ${p.steps.length ? `<details ${ok ? '' : 'open'} style="margin-top:10px"><summary style="cursor:pointer;font-size:13.5px;font-weight:600">Worked solution</summary><div style="margin-top:8px" id="q-steps">${stepsHtml(p)}</div></details>` : ''}`;
    if (!ok && $('#q-steps')) revealSteps($('#q-steps'));
    $('#q-check').textContent = k === probs.length - 1 ? 'Finish' : 'Next';
    $('#q-skip').hidden = true;
  }
  function next() { k++; show(); }
  function done() {
    const pct = Math.round((right / probs.length) * 100);
    $('#q-n').textContent = `${probs.length}/${probs.length}`;
    $('#q-body').innerHTML = `<div class="card card-pad" style="text-align:center;padding:40px 24px"><p class="eyebrow">Quiz complete</p><div style="font-family:var(--serif);font-size:72px;line-height:1.1">${pct}%</div><p class="muted">${right} of ${probs.length} correct</p>
      <div class="row" style="justify-content:center;margin-top:20px"><button class="btn btn-primary" id="again">Retake</button><button class="btn" id="res">Back to results</button></div></div>`;
    if (!reduced) animate('#q-body .card', { opacity: [0, 1], scale: [0.96, 1], duration: 500, ease: 'outExpo' });
    sound('done');
    $('#again').addEventListener('click', () => runQuiz(r));
    $('#res').addEventListener('click', () => renderResult(r));
  }
  show();
}

// Restore the last import if the user comes back (e.g. from Practice).
const last = store.get('import:last', null);
if (last && new URLSearchParams(location.search).has('last')) renderResult(last);
else renderStart();
