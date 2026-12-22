# MathAssist

An interactive math learning app (Algebra 1, Geometry, Algebra 2, Precalculus,
Calculus) with lessons, full-length practice tests with multiple versions per
unit, AI hints/explanations, and instant grading.

## Local development

```bash
npm install
cp .env.example .env      # then paste your Cerebras key into .env
npm start                 # http://localhost:3000
```

`server.js` is a small Express server used only for local development. It serves
the static HTML and exposes `/api/chat` and `/api/practice`, which proxy to
Cerebras. The Practice Lab page was removed; these endpoints remain for any AI
features (hints, explanations) that call them.

## Deploying to Vercel

The app is set up for **zero-config Vercel deployment**:

- All HTML/CSS/JS files in the repo root are served as static files.
- `api/chat.js` and `api/practice.js` are Vercel serverless functions that
  replace the Express routes (Express is **not** used on Vercel).
- `vercel.json` raises the function timeout so AI calls have room to respond.

### Steps

1. Push this repo to GitHub.
2. In Vercel, **Add New → Project** and import the repo. No build settings or
   framework preset are required.
3. Under **Settings → Environment Variables**, add:
   - `CEREBRAS_API_KEY` = your Cerebras API key
4. Deploy. The site is served at `/`, and the AI endpoints live at
   `/api/chat` and `/api/practice`.

> The `.env` file is git-ignored and is **only** for local dev. On Vercel the
> key must be set as an environment variable in the dashboard.

## Security

The `/api/chat` and `/api/practice` endpoints proxy to Cerebras using a **secret
server-side key** (`CEREBRAS_API_KEY`), which is never exposed to the browser.
Because a public deployment shouldn't let anyone burn your credits, the proxy is
guarded (`lib/guard.js`, applied by both the serverless functions and the local
Express server):

- **Same-origin only** — requests whose `Origin`/`Referer` point at another site
  are rejected (`403`), blocking cross-site browser abuse.
- **Input caps** — message count, per-message length, and total payload size are
  bounded (`400` on violation) so a single call can't run up a large token bill.
- **Rate limiting** — best-effort in-memory throttle (30 req/min per IP, `429`
  when exceeded).
- **Security headers** — a strict Content-Security-Policy (only the app's own
  origin plus the MathJax/confetti/Google-Fonts CDNs), `X-Content-Type-Options`,
  `X-Frame-Options`, `Referrer-Policy`, `Permissions-Policy`, and HSTS are sent
  via `vercel.json` (and mirrored in `server.js` for local dev).

> In-memory rate limiting only covers a single warm serverless instance. For
> hard guarantees also set a **spend/usage cap in the Cerebras dashboard** and,
> optionally, enable **Vercel's Firewall / rate limiting**.
