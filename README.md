# Quotient

A high school math study site with seven full courses: Algebra 1, Geometry, Algebra 2, Precalculus, AP Calculus AB and BC, and AP Statistics. The study tools work without an account. Signing in saves a student's progress and lets them join a class, so their teacher can follow along from another computer.

| Page | What it does |
| --- | --- |
| **Learn** (`/learn`) | An atlas of 331 topics. Each tile shows the topic's own picture, grey at first, and gains colour in quarters. **Explore** the picture, the rule and two worked examples, then **climb**: practice that gets harder as you get answers right, drawn as a line graph. Students say how sure they are, so "sure but wrong" stands out. Nothing is locked, and finished topics return for quick checks after 3, 7, 21 and 60 days. |
| **Practice** (`/practice`) | An AI chat in a sidebar. Paste problems and it writes new ones like them, with hints, AI-graded answers and step-by-step solutions. Also a bank of 4,634 prebuilt problems (14 per topic). |
| **Whiteboard** (`/whiteboard`) | Pen, highlighter, eraser, shapes, pages and undo, with pan and zoom. **Check my work** sends the board to the vision AI and boxes each line that has a mistake, with a moving picture of the first one. Without a connection, or when the AI is busy, the device reads the handwriting and checks the math itself. **Bring to life** turns a handwritten equation into a graph with numbers you can drag. |
| **See why** (`/why`) | Type a line with a mistake and get a picture of the wrong rule behind it. Works without AI. |
| **Live** (`/live`) | A teacher hosts a Mistake Map, Speed Race, Tug of War, Spot the Slip or Quick Poll. Anyone joins from a phone by QR code or 6-character code, no account needed. Rooms last 6 hours. |
| **Calculator** (`/calculator`) | A graphing calculator in the style of Desmos. It handles functions, sliders, implicit curves, inequalities, polar and parametric graphs, and points, and it finds roots, extrema and intersections. It also has a scientific calculator (deg/rad, history, fractions). |
| **Tests** (`/tests`) | Timed tests. Questions are ordered easy to hard and the time limit comes from their difficulty. Includes ready-made unit tests, midterms and finals, and a full review afterwards. |
| **Flashcards** (`/flashcards`) | Make decks and study them with Flashcards, Learn, Match or Test. Share a deck by link or 7-character code; anyone can open it. |
| **My progress / My classes** (`/dashboard`) | Students see their activity, weak topics, a forecast of which topics will need work, tests and classes. Teachers create classes with a join code and see a sortable roster, the topics the class misses most, a student-by-topic grid, a forecast of what to reteach, each student's full report, and a CSV export. |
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

If you change `lib/csp.js`, run `npm run sync-headers` to update `vercel.json`. If you add or remove a file in `public/`, run `node scripts/sync-offline.js` to update the list of files saved for offline use.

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
- The iPhone scene plays `demo/.cache/xray.mp4`, a recording of the app in the simulator (`xcrun simctl io booted recordVideo --codec h264`). In a debug build, `XRAY_FRAMES` names a folder of pictures to play in place of a camera, `XRAY_CHECK=1` checks the page by itself, and the `-xray` launch argument opens straight to it. If you record it again, update the times in `XRAY` in `demo/player.js`.
- To use the Mac voice even with an ElevenLabs key: `ELEVENLABS_API_KEY= npm run demo`.

## iPhone and iPad app

`ios/Quotient.xcodeproj` is a small SwiftUI app around this same site, so accounts, classes, assignments and grades are shared with the web and a change to the site shows up in both. The app adds its own tab bar, reminders for assigned work, **X-ray homework** (the camera button on the Whiteboard tab, `XRay.swift`), haptics, the share sheet for downloads, and Google sign-in through the system's sheet.

1. `site` in `ios/Quotient/Config.swift` is the live address. To try local changes in the simulator, set it to `http://localhost:3000` while `npm start` runs.
2. For Google sign-in, add an iOS app in Firebase with the bundle ID `com.vadapav312.quotient` and copy its `CLIENT_ID` into `googleClientID`. While it's empty, the app offers email sign-in only.
3. Open the project in Xcode, pick a simulator or your iPhone, and press Run. A real iPhone needs your Apple ID under Signing & Capabilities.

## How it's built

- Plain HTML, CSS and ES modules, with no build step. Animations use [anime.js](https://animejs.com) v4 and sign-in uses the Firebase SDK (both in `public/assets/vendor`); math rendering uses KaTeX; parsing and graphing use math.js; PDF reading uses pdf.js.
- `public/assets/js/topics/`: one seeded generator per topic. Each returns a question, answer, 4 choices, hint and worked steps at difficulty 1 to 3. `syllabus.js` sets the order.
- `public/assets/js/visuals/`: one interactive picture per topic.
- `public/assets/js/math.js`: answer checking for numbers, sets, points, expressions (checked by evaluating at random points), complex numbers and text.
- `public/assets/js/track.js`: saves a signed-in student's work, and keeps it in the browser until the server confirms it.
- `public/assets/js/mistakes.js`: the mistake engine. Each misconception is a rewrite rule; a match means the rule gives exactly what the student wrote. `why.js` draws it.
- `public/assets/js/inknet.js`: our handwriting network in plain JavaScript, including the training step. `inkread.js` turns its symbols into lines of math, and `offcheck.js` checks them without AI.
- `public/assets/js/foresight.js`: our forecasting model, also plain JavaScript. It reads the last 128 answers from the server's log.
- `public/sw.js`: keeps the site working offline. It uses the network first and never saves anything from `/api`.
- `lib/live.js`: live events. Pages poll the server, which holds the answers and does the grading.
- `lib/`: server code shared by `server.js` (local Express) and `api/*.js` (Vercel). System prompts never leave the server.

## InkNet, the handwriting network

A residual network with squeeze-and-excitation attention (904,676 weights, 9 blocks, 44 symbols), trained in PyTorch and run in the browser. It gets 96.0% of 24,164 test drawings right: 94.1% on HASYv2 symbols by unseen writers, 98.7% on MNIST digits and 94.2% on EMNIST letters.

It works in the background. The whiteboard asks the cloud AI first and falls back to InkNet. When the AI does answer, InkNet learns from any symbol it read differently, and undoes the change if it got worse at the others. On 10 unseen writers this made no real difference for this network (95.2% before, 95.0% after, 421 drawings).

```bash
python ml/prepare.py DATA_DIR             # build the 32x32 pictures (the file says where to get the data)
python ml/train.py DATA_DIR 24            # train
python ml/train.py DATA_DIR 10 continue   # go on with smaller steps
python ml/train.py DATA_DIR 8 continue symbols   # finish, showing math symbols 4 times as often
python ml/export.py DATA_DIR              # write public/assets/model
node ml/newsymbol.js DATA_DIR             # does its training step work? 5 drawings of a new symbol: 610 of 640 right
(cd ml && python writers.py DATA_DIR) && node ml/personal.js DATA_DIR   # does it adapt to one person?
```

Data: [HASYv2](https://zenodo.org/records/259444) by Martin Thoma (ODbL 1.0), MNIST by LeCun, Cortes and Burges, and [EMNIST](https://www.nist.gov/itl/products-and-services/emnist-dataset) by Cohen et al. Brackets and "=" are drawn by `prepare.py`.

## Foresight, the forecasting model

A small relation-aware transformer (169,562 weights) that estimates how a student will do on each topic a month from now. It never sees topic names, only whether each past answer was right, how long ago it was, and whether it was the same, a related or another topic. It runs on the device of whoever opens the report.

It learned from 3,555,381 answers by 11,562 students and was tested on 3,613 others. For later answers on topics practised at least 3 times (35,657 answers):

| Method | AUC | A month or more ahead |
| --- | --- | --- |
| Share right so far | 0.660 | 0.670 |
| Logistic regression | 0.699 | 0.702 |
| Foresight | 0.701 | 0.702 |

So it beats past scores and roughly ties with logistic regression. In the app its forecast counts as 8 answers and the student's own record is added to it (`OWN` in `foresight.js`). That number is a judgement, not a measurement: it should be checked once there are months of real Quotient answers.

Topics a student hasn't tried yet are forecast from related ones (same unit): the model's estimate counts as 8 answers and each related answer as a quarter of one (`KIN`). `KIN` is a judgement too. On 54,548 answers to brand-new topics in the dataset the link was small: AUC 0.663 for Foresight, 0.661 for the student's overall average, 0.657 with `KIN` added.

```bash
python ml/foresight/prepare.py RAW_DIR DATA_DIR
python ml/foresight/train.py DATA_DIR
python ml/foresight/export.py DATA_DIR
```

Data: [XES3G5M](https://github.com/ai4ed/XES3G5M) by Liu et al., NeurIPS 2023 (MIT).
