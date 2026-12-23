# Quotient

A high school math study site for Algebra 1, Geometry, Algebra 2 and Precalculus, with Calculus AB and BC for students who take them. There are no accounts: progress lives in the browser, and shared flashcard decks live in the cloud.

| Page | What it does |
| --- | --- |
| **Learn** (`/learn`) | A full-year lesson path for each course, taught with visuals. All 276 topics open with an interactive diagram (sliders, an animation and a small challenge), then the rule, then worked examples one step at a time. Three levels per topic, unit checkpoints, jump tests and hearts. The diagrams live in `public/assets/js/visuals/`. |
| **Practice** (`/practice`) | An AI chat in a sidebar. Paste problems and it writes new ones like them, with hints, AI-graded answers and step-by-step solutions. Also a bank of 1,260 prebuilt problems (14 per topic, 15 topics per course). |
| **Whiteboard** (`/whiteboard`) | Pen, highlighter, eraser, shapes, pages and undo, with pan and zoom. **Check my work** sends the board to the vision AI and boxes each line that has a mistake. |
| **Calculator** (`/calculator`) | A graphing calculator in the style of Desmos. It handles functions, sliders, implicit curves, inequalities, polar and parametric graphs, and points, and it finds roots, extrema and intersections. It also has a scientific calculator (deg/rad, history, fractions). |
| **Tests** (`/tests`) | Timed tests. Questions are ordered easy to hard and the time limit comes from their difficulty. Includes ready-made unit tests, midterms and finals, and a full review afterwards. |
| **Flashcards** (`/flashcards`) | Make decks and study them with Flashcards, Learn, Match or Test. Share a deck by link or 7-character code; anyone can open it. |
| **Import** (`/import`) | Upload a PDF, photo or pasted text of a worksheet and get back a quiz with solutions, a flashcard deck, or a practice set. |

## Run it locally

```bash
npm install
cp .env.example .env     # then paste your keys in
npm run dev              # http://localhost:3000
npm test                 # checks every problem generator (all 90 topics)
```

## API keys

Every key is optional. Without a key, the features that need it show a message saying what's missing.

| Variable | Used for | How to get it |
| --- | --- | --- |
| `CEREBRAS_API_KEY` | Practice generator, solutions, grading, text imports | Sign in at [cloud.cerebras.ai](https://cloud.cerebras.ai) and go to **API Keys**, then **Create**. |
| `GEMINI_API_KEY` | Whiteboard checking, photo/PDF imports, and backup for text tasks | Go to [aistudio.google.com/apikey](https://aistudio.google.com/apikey) and click **Create API key**. The free tier is enough. |
| `UPSTASH_REDIS_REST_URL`, `UPSTASH_REDIS_REST_TOKEN` | Flashcard decks that other people can open | Go to [console.upstash.com](https://console.upstash.com) → **Create Database** (Redis, free) → copy the two values from the **REST API** section. On Vercel you can instead add **Storage → Upstash Redis** from the Marketplace, which sets `KV_REST_API_URL` / `KV_REST_API_TOKEN` automatically (also supported). |

Without Upstash keys, local dev saves decks to `data/decks.json`, so anyone using your local server sees them. On Vercel without the keys, decks are saved only in each person's browser.

## Deploy to Vercel

1. Import the repo into Vercel. `vercel.json` already sets `public/` as the output directory, clean URLs and the security headers.
2. Add the environment variables above under **Settings → Environment Variables**.
3. Deploy. The functions are in `api/` (`ai`, `vision`, `decks`).

If you change `lib/csp.js`, run `npm run sync-headers` to regenerate the headers in `vercel.json`.

## How it's built

- Plain HTML, CSS and ES modules, with no build step. Animations use [anime.js](https://animejs.com) v4 (vendored in `public/assets/vendor`); math rendering uses KaTeX; parsing and graphing use math.js; PDF reading uses pdf.js.
- `public/assets/js/topics/`: one seeded generator per topic. Each returns a question, answer, 4 choices, hint and worked steps at difficulty 1 to 3.
- `public/assets/js/math.js`: answer checking for numbers, sets, points, expressions (checked by evaluating at random points), complex numbers and text.
- `lib/`: server code shared by `server.js` (local Express) and `api/*.js` (Vercel). It holds the prompts, the LLM clients, deck storage, rate limits and a same-origin guard. System prompts never leave the server.
- The old site is kept in `_legacy/` (excluded from deploys) in case you want anything back.
