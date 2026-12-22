# MathAssist — Setup & Complete Project Guide

This document has two jobs:

1. **Part 1 — API keys:** exactly how to obtain every API key this project
   needs, where to paste it, and how to keep it safe.
2. **Part 2 — The project explained in detail:** a long, thorough tour of what
   MathAssist is, how every part fits together, how to run and deploy it, and
   how to extend it. (This section alone is well over 3,000 words, so if you are
   brand new to the codebase you can read only Part 2 and understand the whole
   thing.)

If you only remember one sentence: **MathAssist is a static, framework‑free
multi‑page web app for practicing Algebra 1, Geometry, Algebra 2, Precalculus,
and Calculus, with a thin serverless AI layer that talks to Cerebras for hints
and step‑by‑step explanations.**

---

# Part 1 — API Keys: How to Get Each One

## How many keys does this project use?

**One.** The project uses a single third‑party service — **Cerebras** — for all
of its AI features. There is **no** OpenAI key, **no** Groq key, **no** Google/
Gemini key, **no** Anthropic key, **no** database key, and **no** auth provider
key. User accounts, XP, and streaks are stored entirely in the browser's
`localStorage`, so there is nothing to configure there either.

That means the entire secret configuration of this app is a single environment
variable:

```
CEREBRAS_API_KEY=your-key-here
```

Everything below explains how to get that one key and where it goes.

## The only key: `CEREBRAS_API_KEY`

### What it is
Cerebras Cloud provides an OpenAI‑compatible chat‑completions endpoint
(`https://api.cerebras.ai/v1/chat/completions`) running very fast inference on
open models. This app calls it with the model **`gpt-oss-120b`** by default (a
reasoning model), and can also use **`zai-glm-4.7`**. These two are the only
models the server will accept; any other value falls back to `gpt-oss-120b`.

### Step‑by‑step: obtaining the key

1. Go to the Cerebras Cloud console: **https://cloud.cerebras.ai/**.
2. **Create an account** (or sign in). You can typically sign up with an email
   or a Google/GitHub account.
3. Once inside the console, find the **API Keys** section. It is usually in the
   left‑hand navigation or under an account/settings menu, labeled **"API Keys"**
   or **"API Access."**
4. Click **"Create API Key"** (or **"Generate Key"**). Give it a recognizable
   name such as `mathassist-local` or `mathassist-vercel`.
5. **Copy the key immediately.** Most providers, Cerebras included, show the full
   secret only once. If you lose it, you delete the old key and create a new one.
6. The key is a long string. Treat it like a password — anyone who has it can
   spend your Cerebras quota.

### Where to put the key

There are **two** places, depending on where the app is running:

**A) Local development (`npm start`)**

Create a file named `.env` in the project root (copy `.env.example` first):

```bash
cp .env.example .env
```

Then open `.env` and paste your key:

```
CEREBRAS_API_KEY=sk-your-real-cerebras-key
PORT=3000
```

`server.js` loads this at startup via the `dotenv` package. When you run
`npm start` you should see `🔑 Cerebras key: loaded` in the console. If it says
`MISSING`, the `.env` file is absent or the variable name is misspelled.

> The `.env` file is listed in `.gitignore`, so it will **never** be committed to
> Git. This is intentional — never put a real key anywhere that gets pushed to
> GitHub.

**B) Production on Vercel**

On Vercel you do **not** use a `.env` file. Instead:

1. Open your project on **vercel.com**.
2. Go to **Settings → Environment Variables**.
3. Add a new variable:
   - **Name:** `CEREBRAS_API_KEY`
   - **Value:** your Cerebras key
   - **Environments:** tick **Production**, **Preview**, and **Development** so
     the key is available for every deployment type.
4. Click **Save**, then **redeploy** the project (environment variables are only
   applied on a fresh deployment). You can trigger this from
   **Deployments → ⋯ → Redeploy**.

### How to verify the key works

- **Locally:** start the server and run a quick test:
  ```bash
  curl -s -X POST http://localhost:3000/api/practice \
    -H "Content-Type: application/json" \
    -H "Origin: http://localhost:3000" \
    -d '{"json":true,"messages":[{"role":"user","content":"Generate 1 easy slope problem as JSON {topic,problems:[{question,answer,hint}]}"}]}'
  ```
  A JSON body with a `content` field means the key is valid.
- **In the app:** open **Learn** or **Practice Tests** and confirm lessons and
  tests render. The key is server‑side only, so any feature that needs it (AI
  hints/explanations) will fail politely if it is missing.

### Important cost & reliability note about the model

`gpt-oss-120b` is a **reasoning model**: it spends tokens on a hidden reasoning
trace *before* it writes the visible answer. If the token budget is too small,
the model uses it all up "thinking" and returns an **empty** answer. This app
avoids that by sending `reasoning_effort: "low"` and a generous `max_tokens`
(and it retries once with a bigger budget if the content comes back empty). If
you ever change models or prompts and problems stop appearing, this is the first
thing to check.

### Keeping the key safe

- Never hard‑code the key into any `.html`, `.js`, or committed file. It lives
  **only** in `.env` (local) or Vercel's env settings (production).
- The browser never sees the key. All AI calls go through the server
  (`/api/practice`, `/api/chat`), which attaches the key server‑side.
- Set a **spend/usage cap** in the Cerebras dashboard so a leaked key or abuse
  can't run up an unbounded bill.
- The API endpoints are guarded (same‑origin checks, input size caps, and rate
  limiting — see Part 2's Security section) to reduce abuse of your key on a
  public deployment.

---

# Part 2 — The Project, Explained in Detail

## 1. What MathAssist is

MathAssist is a browser‑based math learning app covering five math
courses: **Algebra 1**, **Geometry**, **Algebra 2**, **Precalculus**, and
**Calculus**. Its goal is to make
practicing math low‑friction and a little bit fun: clear lessons, full‑length
unit tests with multiple versions per unit, instant grading, hints, and
step‑by‑step explanations — all wrapped in a polished dark‑themed interface with
gentle animations, confetti on a perfect score, and a floating calculator.

The product is deliberately **self‑contained and dependency‑light**. It is not a
React/Vue/Svelte single‑page app; it is a **classic multi‑page website** made of
plain HTML files, a handful of shared vanilla‑JavaScript modules, and two small
serverless functions for the AI features. This makes it fast to load, trivial to
host, and easy to read: every page is literally a file you can open.

## 2. Guiding philosophy & tech choices

- **No build step.** There is no Webpack, Vite, Babel, or TypeScript compile.
  What you write is what ships. You can edit a `.html` file, refresh the browser,
  and see the change.
- **No frontend framework.** State is managed with small helper objects on
  `window` (`MA`, `MA_FMT`, `MA_CHROME`, `MA_BANK`) and DOM APIs.
- **Progressive enhancement.** Math renders even if a network hiccup delays a
  library; the answer grader still runs if MathJax hasn't loaded yet, etc.
- **Local‑first data.** User accounts, XP, streaks, and progress all live in
  `localStorage`. There is no server database. This keeps the app deployable as
  pure static files plus a stateless AI proxy.
- **One external brain.** All "intelligence" (fresh problems, hints,
  explanations) comes from a single provider (Cerebras) via a narrow server API.

## 3. High‑level architecture

```
Browser (static HTML/CSS/JS)
   │
   ├── Shared modules loaded on every page:
   │      profile.js        → accounts, XP, streaks, progress (localStorage)
   │      math-format.js    → LaTeX rendering, shared header/nav, calculator,
   │                          answer normalization, per‑question format hints
   │      problem-bank.js   → offline topic catalog
   │      curriculum.js     → lesson content + quiz checks for the Learn section
   │
   └── AI calls (fetch) → /api/practice  and  /api/chat
                                │
                                ▼
                     Serverless functions (Vercel)  OR  Express (local dev)
                                │  attaches CEREBRAS_API_KEY
                                ▼
                     https://api.cerebras.ai/v1/chat/completions
```

Two runtimes serve the exact same endpoints:

- **Locally**, `server.js` (Express) serves the static files and implements
  `/api/chat` and `/api/practice`.
- **On Vercel**, the static files are served directly, and the files in `/api`
  (`api/chat.js`, `api/practice.js`) become serverless functions that replace the
  Express routes. Express is **not** used on Vercel.

Both paths share the same guard logic in `lib/guard.js` and the same security
headers, so local behavior mirrors production.

## 4. The file map

At the repository root you'll find:

**Entry & marketing**
- `index.html` — the landing/home page. Notably, this is the only page whose
  top navigation bar is written directly into the HTML; every other page has its
  bar **injected** by `math-format.js`.
- `login.html` — sign‑in / sign‑up screen (local accounts only).

**Learning**
- `learn.html` — the interactive lesson experience, driven by `curriculum.js`.
- `lesson.html` — an individual lesson view.
- `library.html` + `libstyle.css` — a resource library of reference material.
- `formulas.html` — a formula sheet.
- `notes.html` — a personal notes scratchpad.

**Assessment & practice**
- `tests.html` — the Practice Tests hub: a searchable, filterable grid linking to
  every unit test.
- `alg1u1.html … alg1u15.html`, `geo1u1.html … geo1u9.html`,
  `alg2u1.html … alg2u12.html` — 36 root‑level unit test pages, one per
  curriculum unit of Algebra 1, Geometry, and Algebra 2.
- `tests/precalc/u1.html … u10.html`, `tests/calc/u1.html … u10.html` — 20 unit
  test pages for Precalculus and Calculus (10 units each), organized in
  subfolders. Each page contains **10 full‑length versions** of its unit test
  (20 questions per version: 6 easy, 8 moderate, 6 hard), and a version is
  chosen at random each visit. These pages are **generated** by
  `scripts/gen-tests.cjs` from `scripts/test-specs.cjs` — edit the specs and
  re-run the generator rather than hand-editing the HTML.
- `tests/verify-bank.cjs` — a validation script that extracts the `testBank`
  JSON from every generated page and checks question/answer integrity
  (`node tests/verify-bank.cjs`).
- `challenge.html` — a daily challenge.

**Tools & account**
- `calculator.html` — a full calculator page (a compact version also floats on
  every page).
- `focus.html` — a focus/pomodoro timer.
- `dashboard.html` — the signed‑in dashboard: level, XP, streak, progress.
- `settings.html` — preferences.

**Shared JavaScript**
- `profile.js` — the `window.MA` account/XP/streak/progress system.
- `math-format.js` — the `window.MA_FMT` and `window.MA_CHROME` utilities.
- `curriculum.js` — lesson content (`window.__CURR_alg1`, etc.), now with five
  course arrays (alg1, geo, alg2, precalc, calc).
- `topics.js` — small navigation helpers.

**Server & AI**
- `server.js` — Express server for local development.
- `api/practice.js` — serverless function: generates problems / hints /
  explanations.
- `api/chat.js` — serverless function: general chat proxy used by other pages.
- `lib/guard.js` — shared request guard (security) imported by both functions
  and the Express server.

**Config & docs**
- `package.json`, `package-lock.json` — Node metadata and dependencies (Express
  and friends, used only for local dev).
- `vercel.json` — Vercel configuration: function timeout, security headers, and
  the `framework: null` / `outputDirectory: "."` settings that make Vercel serve
  the multi‑page static site correctly.
- `.env` / `.env.example` — local secrets (git‑ignored) and their template.
- `.gitignore` — keeps secrets and `node_modules` out of Git.
- `README.md` — quick start and security overview.
- `SETUP_AND_PROJECT_GUIDE.md` — this document.

## 5. The shared chrome: `math-format.js` in depth

This one file is the backbone of the app's consistency. It runs on every page
and does five distinct jobs:

1. **Loads MathJax and renders LaTeX everywhere.** It auto‑injects MathJax v3 and
   configures `$...$` and `$$...$$` as math delimiters. Every question, answer,
   hint, and explanation writes math as single‑dollar LaTeX, and MathJax turns it
   into properly typeset math. There is also a `mathify()` translator that wraps
   *bare* math (e.g. a model that forgot to use LaTeX) so it still renders — while
   carefully **not** mangling prose like "y‑intercept" or "cross‑section."

2. **Injects the shared header/navigation.** Because only `index.html` hard‑codes
   its bar, `MA_CHROME.injectHeader()` builds the identical top bar (logo, nav
   links, Sign‑In button or profile pill) on every other page. This is why, if
   `math-format.js` fails to load, the top bar disappears on those pages — the bar
   is generated by this script at runtime.

3. **Provides a floating calculator.** A small calculator button (FAB) appears in
   the bottom‑right corner, opening a popup calculator backed by a tiny, safe
   recursive‑descent expression evaluator (supports `+ - * / ^`, parentheses,
   `sin/cos/tan/log/ln/sqrt/abs`, `pi`, `e`, and `ans`). It is hidden during
   tests via a "test mode."

4. **Live answer preview.** Any input marked `data-ma-format` gets a live‑rendered
   math preview underneath as the student types, converting shorthand like `x^2`,
   `sqrt(2)`, `1/2`, and `pi` into real notation. It even "heals" half‑typed LaTeX
   so the preview never flashes red errors between keystrokes.

5. **Answer grading & format hints (crucial for tests and practice).** Two
   functions matter here:
   - `normalizeAnswer(s)` canonicalizes an answer so grading is forgiving. It
     strips `$` delimiters and spaces, understands both plain notation and LaTeX
     (`\frac{3}{4}` ⇄ `3/4`, `\sqrt{x}` ⇄ `sqrt(x)`, `x^{2}` ⇄ `x^2`), lower‑cases
     everything, strips a stray leading variable assignment (so typing `x=4` still
     matches an answer of `4`), and — importantly — **treats fractions and
     decimals as equivalent** by converting a pure numeric answer to a canonical
     decimal (so `3/4`, `0.75`, and `.75` all match). This is what lets students
     answer in whatever form is natural.
   - `answerFormatHint(answer)` reads the expected answer and returns a
     one‑sentence, **per‑question** instruction telling the student exactly how to
     type it — including whether to write the variable. For a numeric answer it
     says *"Just the number — no need to write 'x ='. A fraction (3/4) or decimal
     (0.75) are both accepted."* For an expression it says *"Enter the expression
     only — e.g. 4x… no need to write 'x ='."* For an answer that genuinely is an
     assignment (like `x=3`) it says *"Include the variable."*

## 6. Data files: `curriculum.js` and `problem-bank.js`

- **`curriculum.js`** holds the *teaching* content for the Learn section. It
  defines arrays like `window.__CURR_alg1` where each unit is an object with:
  `id`, `name`, `blurb`, a list of `concepts` (each with a title, an explanatory
  body, and a worked example), a list of `checks` (multiple‑choice comprehension
  questions with the correct answer and an explanation), and `formulas`. All the
  math is LaTeX so it renders cleanly.

- **`problem-bank.js`** is an *offline* catalog of practice topics
  (`MA_BANK.topics`) grouped by course (`alg1`, `geo`, `alg2`, `precalc`,
  `calc`), each with a generator that returns a deterministic pool of problems.
  It also exposes fuzzy matching helpers (`match`, `allMatches`, `getProblems`)
  and a human‑readable `SCOPE_MESSAGE`.

## 7. The AI layer

Three files implement the same idea in two runtimes:

- **`api/practice.js`** (Vercel) and the `/api/practice` route in **`server.js`**
  (local) accept `{ messages, model, temperature, json, reasoning_effort }`. They
  validate and guard the request, then forward it to Cerebras with the secret key
  attached server‑side. Key behaviors:
  - Only `gpt-oss-120b` and `zai-glm-4.7` are allowed models; anything else falls
    back to the default.
  - `reasoning_effort` defaults to `"low"` and `max_tokens` is generous, because
    the default model is a reasoning model (see the cost note in Part 1).
  - If the model returns empty content (all tokens spent reasoning), it **retries
    once** with a higher token budget.
  - When `json: true`, it requests a strict JSON object response so callers can
    parse a clean `{ topic, problems: [...] }` structure.

- **`api/chat.js`** and the `/api/chat` route are a simpler general chat proxy
  used by other pages that need a single text answer (e.g. a hint or explanation
  elsewhere in the app).

The AI prompts are written so the model returns **grader‑friendly** answers: the
visible question uses LaTeX, but the `answer` field is the single simplest
plain‑text value a student would type — no `x=`, no units, no spaces — and may be
a fraction or a decimal since the grader accepts both. Multiple solutions are
returned comma‑separated (e.g. `-3,3`).

## 8. Page‑by‑page tour

- **Home (`index.html`)** — hero pitch, an animated "solved problem" card,
  feature chips, and quick stats. It has its own baked‑in header.

- **Learn (`learn.html`)** — reads `curriculum.js` and presents each unit's
  concepts, worked examples, formulas, and comprehension checks with instant
  feedback. This is the "teach me" side of the app.

- **Practice Tests (`tests.html`)** — a hub with a search box and course filter
  pills (All / Algebra 1 / Geometry / Algebra 2 / Precalculus / Calculus). It
  shows every course as a section of unit cards (`U01`, `U02`, …) that link to
  all 56 unit test pages.

- **Unit tests (`alg1u1.html`, …)** — each page defines its own `testBank` of
  questions `{ q, a, d }` (question, answer, difficulty). On load it renders the
  questions with a **per‑question format hint** (from `answerFormatHint`) and a
  live‑preview answer box. On submit it grades with `normalizeAnswer` (so
  fractions/decimals/LaTeX/plain all match), colors each card green/red, reveals
  the correct answer beneath every question, computes a percentage, and fires
  confetti for high scores. During a test the shared calculator is hidden and the
  nav becomes a "Quit Test" button ("test mode").

- **Practice Lab (removed)** — the AI‑generated practice set page
  (`practice.html`) was removed. Its endpoint (`/api/practice`) remains for
  compatibility but no page calls it by default.

- **Library (`library.html`)**, **Formulas (`formulas.html`)**,
  **Notes (`notes.html`)** — reference and note‑taking utilities.

- **Calculator (`calculator.html`)** and **Focus (`focus.html`)** — a full
  calculator and a study timer.

- **Daily Challenge (`challenge.html`)** — a rotating problem for daily practice.

- **Dashboard (`dashboard.html`)** and **Settings (`settings.html`)** — the
  signed‑in home base (level, XP, streak, progress) and preferences.

- **Login (`login.html`)** — creates or signs into a **local** account.

## 9. Accounts, XP, and streaks (`profile.js`)

The `window.MA` object is a small, self‑contained profile system stored entirely
in `localStorage` — there is **no backend and no real authentication**; passwords
are only lightly obscured for demo purposes, not securely hashed. It provides:

- `MA.auth` — `isAuthenticated()`, sign‑up, sign‑in, sign‑out, and the active
  user record.
- `MA.profile` — XP and leveling (`addXP`), streak tracking (with a heatmap),
  and per‑course progress (including recording a placement‑test result to unlock
  the first *N* units of a course).
- `MA.toast(...)` — the little pop‑up notifications (e.g. "Level Up!").

Because everything is local, clearing browser storage resets all progress, and
progress does not sync across devices. This is a deliberate trade‑off that keeps
the app hostable as static files.

## 10. Answer grading, in practice

Grading is the same on every test page and is intentionally
forgiving so students aren't marked wrong for cosmetic differences:

- **Case‑insensitive** and **space‑insensitive**.
- **LaTeX or plain** notation both accepted (`\frac{1}{2}` = `1/2`, `\sqrt{2}` =
  `sqrt(2)`, `x^{2}` = `x^2`).
- **Fractions and decimals are interchangeable** (`3/4` = `0.75`).
- A **stray leading `x=`** is ignored, so `x=4` matches `4`.
- Multiple solutions can be compared when the answer is comma‑separated.

And every question tells the student *up front* how to format the answer, so the
forgiving grader and the clear instruction work together to remove guesswork.

## 11. Security model

Because the AI endpoints call a paid service with a secret key, a public
deployment must not let anyone abuse it. `lib/guard.js` (used by both the
serverless functions and the Express server) enforces:

- **Same‑origin only** — requests whose `Origin`/`Referer` point at another site
  are rejected with `403`, blocking cross‑site browser abuse.
- **Input caps** — message count, per‑message length, and total payload size are
  bounded (`400` on violation) so a single call can't run up a huge token bill.
- **Rate limiting** — a best‑effort in‑memory throttle (about 30 requests/minute
  per IP; `429` when exceeded).

In addition, `vercel.json` (mirrored in `server.js` for local dev) sends a strict
**Content‑Security‑Policy** that only allows the app's own origin plus the exact
CDNs it uses (MathJax/confetti on jsDelivr, Google Fonts), along with
`X‑Content‑Type‑Options: nosniff`, `X‑Frame‑Options: SAMEORIGIN`, a
`Referrer‑Policy`, a `Permissions‑Policy`, and HSTS. The secret key is never sent
to the browser. For hard guarantees, also set a spend cap in the Cerebras
dashboard and consider Vercel's firewall/rate limiting, since in‑memory limits
only cover a single warm serverless instance.

## 12. Running the project locally

```bash
npm install            # installs Express and friends (local dev only)
cp .env.example .env   # then paste your Cerebras key into .env
npm start              # starts http://localhost:3000
```

`server.js` serves the static files and the two AI routes. Open
`http://localhost:3000`, sign up for a local account, and explore. If the console
shows `🔑 Cerebras key: MISSING`, fix your `.env`.

## 13. Deploying to Vercel

1. Push the repo to GitHub (already configured as the `origin` remote).
2. In Vercel, **Add New → Project** and import the repo.
3. In **Settings → Build & Deployment**, make sure **Framework Preset** is
   **Other**, and that **Build Command** and **Output Directory** overrides are
   **off/blank**. The committed `vercel.json` already pins `framework: null` and
   `outputDirectory: "."` so Vercel serves the multi‑page static site and treats
   only `/api/*.js` as functions. (If a framework preset is left on, Vercel may
   apply an SPA fallback that routes everything to `index.html` — the classic
   "only the home page works, the top bar disappears" bug.)
4. Under **Settings → Environment Variables**, add `CEREBRAS_API_KEY`.
5. **Deploy** (and redeploy after adding env vars). Static pages serve from `/`,
   and the AI endpoints live at `/api/chat` and `/api/practice`.

## 14. Extending the app

- **Add or edit lesson content:** edit the unit objects in `curriculum.js`
  (concepts, worked examples, checks, formulas). Write all math as `$...$` LaTeX.
- **Add or edit a Precalculus/Calculus unit test:** edit the unit's builders in
  `scripts/test-specs.cjs`, run `node scripts/gen-tests.cjs` (requires the
  CommonJS extensions — the project is `"type": "module"`), and validate with
  `node tests/verify-bank.cjs`.
- **Extend a course:** add units to the right `window.__CURR_*` array in
  `curriculum.js`, add test pages under `tests/<course>/`, and add a course
  entry to `MA_CURRICULUM.courses`.
- **Change the AI model:** the allowed set lives in both `api/practice.js` and
  `server.js` (`gpt-oss-120b`, `zai-glm-4.7`). Update those sets and the default.
- **Adjust limits/security:** the caps and rate‑limit numbers are constants at
  the top of `lib/guard.js`.

## 15. Troubleshooting

- **AI features fail.** The key is missing/invalid, or the model spent its whole
  budget reasoning. Confirm `CEREBRAS_API_KEY` is set, and keep
  `reasoning_effort: "low"` with a large `max_tokens`.
- **Top bar missing / other pages 404 on Vercel.** The site is being served as a
  single‑page app instead of a multi‑page static site. Ensure Framework Preset is
  **Other** and the `vercel.json` `framework`/`outputDirectory` settings are in
  effect, then redeploy.
- **Math shows as raw `$...$`.** MathJax didn't load or run. Check the browser
  console and that `math-format.js` is being served (a 404 here also kills the
  injected header).
- **A correct answer is marked wrong.** Check the expected answer's form; the
  grader is forgiving (fractions/decimals/LaTeX/plain) but the two sides still
  have to normalize to the same value.
- **Progress vanished.** Data is in `localStorage`; clearing site data or using a
  different browser/device resets it.

## 16. Quick glossary

- **MathJax** — the library that renders LaTeX math in the browser.
- **LaTeX** — the math notation the app writes between `$...$`.
- **Reasoning model** — an LLM that "thinks" in hidden tokens before answering;
  needs a generous token budget or it returns nothing.
- **Serverless function** — a small backend handler (the files in `/api`) that
  Vercel runs on demand; it holds the secret key so the browser never does.
- **localStorage** — the browser's built‑in key/value store where accounts, XP,
  streaks, and progress live.
- **CSP (Content‑Security‑Policy)** — the header that restricts which origins the
  page may load code, styles, fonts, and connections from.

---

### TL;DR

- **Only one key is needed:** `CEREBRAS_API_KEY`, from
  **https://cloud.cerebras.ai/** → API Keys → Create. Put it in `.env` locally
  and in Vercel's Environment Variables for production.
- **The app** is a framework‑free, build‑free multi‑page site for Algebra 1,
  Geometry, Algebra 2, Precalculus, and Calculus, with local‑only accounts and a
  thin, guarded Cerebras AI layer powering unlimited practice, hints, and
  explanations.
