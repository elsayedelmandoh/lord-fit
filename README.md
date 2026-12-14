# lord.fit

A subscription coaching platform for fitness trainers, built on three levels: the platform owner, the coach, and the client.

**Live demo:** https://elsayedelmandoh-lord-fit.static.hf.space

**Demo video (34s):** https://youtu.be/sTVlmJxnrjw

No signup and no server: open the link, pick a portal, and everything works.

## The three levels

**Platform owner.** Adds coaches himself, there is no self signup. For each coach he sets the subscription length and the maximum number of clients allowed, extends a subscription by days, and suspends or reactivates an account at any moment. He sees the coach list with each subscription's end date, client count against the cap, and platform revenue. Suspending a coach keeps every record and makes their workspace read only.

**Coach.** A workspace isolated from every other coach on the platform: his own video library (added by YouTube or Vimeo link, or a direct upload), weekly workout plans split day by day with a demo video per exercise, nutrition programs with meals and calories, and his own clients. Each client gets the plan and program the coach assigns, a subscription set precisely in days, weeks, months or a specific date, and the coach's contact links, which only that coach's clients can see.

**Client.** A portal that shows only what their coach assigned: the workout week with each day's exercises and videos, the nutrition program with meals and calories, and how much of the subscription is left.

## Features

- Full Arabic and English interface with instant direction switching, no reload.
- Dark and light themes.
- Responsive: the same screens on phone and desktop.
- Automatic reminders 7, 3 and 1 days before a subscription ends, then an automatic lock that keeps every record intact until the subscription is renewed.

## Screenshots

| Coach overview | Video library |
| --- | --- |
| ![Coach overview](docs/coach-overview.png) | ![Video library](docs/library.png) |

| Clients and subscriptions | Client portal |
| --- | --- |
| ![Clients](docs/clients.png) | ![Client portal](docs/client-portal.png) |

## How it is built

- TypeScript, compiled and bundled with Vite. No UI framework: the views are small functions that return DOM nodes, and a hash router maps `#/owner`, `#/coach/:id/:tab` and `#/client/:id/:tab` to them.
- One store module owns the data model, the subscription arithmetic and every mutation. State is persisted to `localStorage`, so a reload keeps the workspace exactly as it was.
- Two dictionaries (Arabic and English) hold every string; switching language sets `dir` on the document and re-renders, so the layout flips immediately. Layout uses CSS logical properties throughout, which is what makes the same stylesheet work in both directions.
- The design tokens (ink, panels, accent, rules) are CSS custom properties, and the light theme is the same token set with different values.

## Build

`npm run build` runs the TypeScript check (`tsc --noEmit`) and then the Vite production build. Result of the last run on a clean install (`npm ci`, Node v22.23.5, npm 10.9.9):

```
> tsc --noEmit && vite build
vite v8.4.2 building client environment for production...
✓ 13 modules transformed.
dist/index.html                  1.32 kB │ gzip:  0.77 kB
dist/assets/index-J5iyGgap.css  21.87 kB │ gzip:  4.77 kB
dist/assets/index-C2Dph9Jw.js   88.25 kB │ gzip: 21.67 kB
✓ built in 46ms
```

Exit code 0: the type check passed and `dist/` came out at 124 KB.

## The demo video

`scripts/record-demo.mjs` is the recorder that produced it: it drives a headless Chrome through the live site over CDP, captures the screencast frames, and the frames are assembled with ffmpeg. Run it with `node scripts/record-demo.mjs` (it needs `puppeteer-core` and a local Chrome).

## Run it locally

```bash
npm install
npm run dev      # http://localhost:5173
npm run build    # type-check + production build into dist/
```

## What the hosted build does and does not do

- It runs entirely in the browser. There is no API and no database behind the hosted demo: the data you see and edit is stored in your own browser's local storage, so every visitor gets their own copy and clearing site data starts a clean one.
- Coaches and clients are signed in by choosing a portal, not by a password. In a hosted deployment each role would sit behind an authenticated API, with the same data model and the same permission boundaries the interface already enforces.
- Subscription reminders are evaluated when the app opens, and the log records what was due at that moment. A hosted deployment runs the same rules from a scheduled job, so a reminder fires whether or not the coach has the page open.
- Video uploads keep a browser object URL, which is valid for the current session; YouTube and Vimeo links persist. A hosted deployment stores the uploaded file in object storage.
- No payments: the platform price per coach is a plan attribute, not a checkout.

## Author

**Elsayed Elmandoh** - NLP/LLM Engineer

- Portfolio: [elsayedelmandoh.github.io](https://elsayedelmandoh.github.io/)
- GitHub: [@elsayedelmandoh](https://github.com/elsayedelmandoh)
