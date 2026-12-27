# Quotient

A high school math study site with seven full courses: Algebra 1, Geometry, Algebra 2, Precalculus, AP Calculus AB and BC, and AP Statistics. The study tools work without an account. Signing in saves a student's progress and lets them join a class, so their teacher can follow along from another computer.

| Page | What it does |
| --- | --- |
| **Learn** (`/learn`) | An atlas of 331 topics. Each tile shows the topic's own picture, grey at first, and gains colour in quarters. **Explore** the picture, the rule and two worked examples, then **climb**: practice that gets harder as you get answers right, drawn as a line graph. Students say how sure they are, so "sure but wrong" stands out. Nothing is locked, and finished topics return for quick checks after 3, 7, 21 and 60 days. |
| **Practice** (`/practice`) | An AI chat in a sidebar. Paste problems and it writes new ones like them, with hints, AI-graded answers and step-by-step solutions. Also a bank of 4,634 prebuilt problems (14 per topic). |
| **Whiteboard** (`/whiteboard`) | Pen, highlighter, eraser, shapes, pages and undo, with pan and zoom. **Check my work** sends the board to the vision AI and boxes each line that has a mistake. |
| **Calculator** (`/calculator`) | A graphing calculator in the style of Desmos. It handles functions, sliders, implicit curves, inequalities, polar and parametric graphs, and points, and it finds roots, extrema and intersections. It also has a scientific calculator (deg/rad, history, fractions). |
| **Tests** (`/tests`) | Timed tests. Questions are ordered easy to hard and the time limit comes from their difficulty. Includes ready-made unit tests, midterms and finals, and a full review afterwards. |
| **Flashcards** (`/flashcards`) | Make decks and study them with Flashcards, Learn, Match or Test. Share a deck by link or 7-character code; anyone can open it. |
| **My progress / My classes** (`/dashboard`) | Students see their activity, weak topics, tests and classes. Teachers create classes with a join code and see a sortable roster, the topics the class misses most, a student-by-topic grid, each student's full report, and a CSV export. |
| **Account** (`/account`) | Name, password reset, sign out everywhere, download your data, delete your account. |
| **Import** (`/import`) | Upload a PDF, photo or pasted text of a worksheet and get back a quiz with solutions, a flashcard deck, or a practice set. |

A one-minute tour (`public/assets/js/tour.js`) opens on a guest's first visit, and a student or teacher version opens after sign-up. It can be replayed from the footer, the account menu or Account settings.

## Run it locally

```bash
npm install
cp .env.example .env     # then paste your keys in
npm run dev              # http://localhost:3000
npm run dev:auth         # try accounts with made-up users, no Firebase project needed
npm test                 # checks the API, every problem generator and every visual
```

## Keys

Every key is optional. Without a key, the features that need it say what's missing.

| Variable | Used for | How to get it |
| --- | --- | --- |
| `FIREBASE_PROJECT_ID`, `FIREBASE_API_KEY` | Signing in | See **Set up accounts** below. |
| `UPSTASH_REDIS_REST_URL`, `UPSTASH_REDIS_REST_TOKEN` | Accounts, progress, classes, shared decks | [console.upstash.com](https://console.upstash.com) → **Create Database** (Redis) → **REST API** section. On Vercel, **Storage → Upstash Redis** sets `KV_REST_API_URL` / `KV_REST_API_TOKEN` for you, which also works. |
| `GEMINI_API_KEY` | Whiteboard checking, photo/PDF imports, backup for text tasks | [aistudio.google.com/apikey](https://aistudio.google.com/apikey). Read Google's age rules before opening the AI features to students under 18. |
| `CEREBRAS_API_KEY` | Practice generator, solutions, grading, text imports | [cloud.cerebras.ai](https://cloud.cerebras.ai) → **API Keys**. |
| `CONTACT_EMAIL` | Shown on the Privacy and Terms pages | An address you check. |
| `AI_DAILY_LIMIT` | Most AI requests per day for the whole site (default 3000) | `0` turns AI off. |

Without Upstash keys, local dev saves to a file in `data/`. On Vercel, accounts need the database.

## Set up accounts

1. Go to [console.firebase.google.com](https://console.firebase.google.com) and create a project. You don't need Analytics or Hosting.
2. **Build → Authentication → Get started → Sign-in method**: turn on **Email/Password** and **Google**.
3. For **Microsoft**: in the [Microsoft Entra admin center](https://entra.microsoft.com), go to **App registrations → New registration**. Choose accounts in any organizational directory **and** personal accounts. Add the redirect address that Firebase shows on its Microsoft page (`https://PROJECT_ID.firebaseapp.com/__/auth/handler`) as a **Web** redirect URI. Then copy the **Application (client) ID** and a new **client secret** into Firebase. The secret expires, so note the date. Then set `FIREBASE_MICROSOFT=on` so the button shows, and add Microsoft to the privacy page. It's hidden until then.
4. **Authentication → Settings → Authorized domains**: add your site's domain, such as `your-app.vercel.app`.
5. **Authentication → Settings**: keep **Email enumeration protection** on, and set the **Password policy** to at least 8 characters.
6. **Project settings → General → Your apps → Web (`</>`)**: register an app, then copy `projectId` and `apiKey` into the two variables above. They are public identifiers, not secrets.

## Deploy to Vercel

1. Import the repo into Vercel. `vercel.json` already sets the output folder, clean URLs and security headers.
2. Add the variables above under **Settings → Environment Variables**.
3. Deploy, add the domain to Firebase (step 4 above), and try signing in each way.

If you change `lib/csp.js`, run `npm run sync-headers` to update `vercel.json`.

## Security

- Firebase checks passwords. The server verifies Firebase's signed token, then starts its own session: a random token in an `HttpOnly`, `Secure` cookie, stored only as a hash. "Sign out everywhere" ends all of them.
- Every request for student work is checked on the server: a teacher can read only students who joined a class that teacher owns. Teachers must confirm their email.
- Requests are limited per person and per network, changes from other sites are refused, and a content security policy blocks inline and unknown scripts. CDN files are pinned with integrity hashes.
- Answers are graded in the student's browser, so a determined student could fake results. Treat the dashboard as practice data, not as proof for a grade.

## Assignments

Teachers build homework, quizzes, tests and Learn goals in **My classes → a class → New assignment**, from the problem bank, their own questions, or an uploaded worksheet with an answer key.

- Work is graded on the server (`lib/assign.js`, `lib/grade.js`). A student's browser gets the answers only when the teacher's settings allow it.
- Time limits and due dates are kept by the server. If a student closes the page, their saved answers are turned in when time runs out.
- Worksheet pages are stored in the database as JPEGs (up to 8 per assignment and 150 per teacher). They are the largest thing stored, so watch the size of a free Upstash database.
- "Pause AI help" blocks this site's AI for a signed-in student with the work open. It can't block other sites or a second device.

## Demo video

`npm run demo`, then open `http://localhost:3100/demo` and choose **Record video**. It drives the real app, but with a made-up class in a throwaway file, so your database and sign-in aren't touched.

- The words are in `demo/script.js`. A line you change is voiced again by ElevenLabs (or by the Mac's voice without a key); the rest are reused.
- `?scene=assign&to=phone` plays only part of it.
- The iPhone scene plays `demo/.cache/phone.mp4`, a recording of the app in the simulator (`xcrun simctl io booted recordVideo --codec h264`).

## iPhone and iPad app

`ios/Quotient.xcodeproj` is a small SwiftUI app around this same site, so accounts, classes, assignments and grades are shared with the web and a change to the site shows up in both. The app adds its own tab bar, reminders for assigned work, haptics, the share sheet for downloads, and Google sign-in through the system's sheet.

1. `site` in `ios/Quotient/Config.swift` is the live address. To try local changes in the simulator, set it to `http://localhost:3000` while `npm start` runs.
2. For Google sign-in, add an iOS app in Firebase with the bundle ID `com.vadapav312.quotient` and copy its `CLIENT_ID` into `googleClientID`. While it's empty, the app offers email sign-in only.
3. Open the project in Xcode, pick a simulator or your iPhone, and press Run. A real iPhone needs your Apple ID under Signing & Capabilities.

## How it's built

- Plain HTML, CSS and ES modules, with no build step. Animations use [anime.js](https://animejs.com) v4 and sign-in uses the Firebase SDK (both in `public/assets/vendor`); math rendering uses KaTeX; parsing and graphing use math.js; PDF reading uses pdf.js.
- `public/assets/js/topics/`: one seeded generator per topic. Each returns a question, answer, 4 choices, hint and worked steps at difficulty 1 to 3. `syllabus.js` sets the order.
- `public/assets/js/visuals/`: one interactive picture per topic.
- `public/assets/js/math.js`: answer checking for numbers, sets, points, expressions (checked by evaluating at random points), complex numbers and text.
- `public/assets/js/track.js`: saves a signed-in student's work, and keeps it in the browser until the server confirms it.
- `lib/`: server code shared by `server.js` (local Express) and `api/*.js` (Vercel). System prompts never leave the server.
