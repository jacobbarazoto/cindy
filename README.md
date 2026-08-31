# CINDY

A 20 minute AMRAP tracker. Countdown clock to the hundredth, a tap square for rounds, split logging, a ghost pacer, and a shared leaderboard.

Live at **https://cindy-amrap.web.app**.

Vite + vanilla JS (no framework), Firebase (Auth + Firestore + Hosting).

## Run it locally

```
npm install
cp .env.example .env   # fill in Firebase config from the console, or ask Jacob
npm run dev
```

## Publish it

```
npm run build
firebase deploy
```

Requires `firebase login` once, and being a collaborator on the `cindy-amrap` Firebase project.

## Install on a phone

Visit the live URL — no app store, no separate download link.

- **Android (Chrome or Samsung Internet)** — open the site, then either tap the "Install app" prompt the browser shows, or use the menu → Add to Home screen / Install app.
- **iPhone** — open the site in **Safari** (Chrome on iOS can't install it), tap Share → Add to Home Screen.

Either way it opens standalone, full-screen, with its own icon — no browser chrome. It needs a network connection on launch. Offline support requires a service worker, which isn't in here yet.

## How scoring works

- Scores are recorded only for runs at exactly 20:00 that log at least one round. Any other duration shows a practice-run banner and is not scored — no Firestore write is even attempted.
- Sign in with Google to submit — the timer, splits, and ghost pacer all work fully signed out, but finishing an eligible run while signed out shows "sign in to put it on the board" instead of syncing.
- The board is shared and global — everyone signed in sees the same top 10, live, ranked by rounds, ties broken by earliest date.
- You can delete your own scores. Only Jacob (admin) can delete anyone's. No one can edit a score after it's submitted — bad entries get deleted and resubmitted, not corrected in place.

## Account

Click your avatar (top right) → **Account** to set a display name other than your Google name — check "Use my Google name" to default back to it (greys out the field and auto-fills it), or uncheck it to type a custom one. **Settings** is a placeholder for now.

## Ghost pacer

Two sources, switchable, both 20 minutes only:

- **PR pace** — your own best score on the shared board (not the global #1 — always races your personal best). Uses its real recorded splits, or even splits if that entry has none.
- **Tom Holland · 27** — a modeled 27 round pace: fast opening, fade through the middle, small kick in the last three rounds. These splits are invented, not real published data.

Amber ticks are the ghost's rounds, blue ticks below are yours, the line and dot track the clock.

## Roadmap

- Service worker for offline use
- Round type breakdown: pull-ups, push-ups, squats
- Settings panel (currently a placeholder)
