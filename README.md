# CINDY

A 20 minute AMRAP tracker. Countdown clock to the hundredth, a tap square for rounds, split logging, a ghost pacer, and a local top 10 board.

Single file, no build step, no dependencies. `index.html` is the whole app.

## Run it

Open `index.html` in a browser, or serve the folder:

```
python3 -m http.server 8000
```

## Publish it

GitHub Pages, from the repo root:

1. Push this folder to a new repo.
2. Settings → Pages → Source: Deploy from a branch → `main` / `root`.
3. Wait for the green check, then open `https://<user>.github.io/<repo>/`.

## Install on a phone

The app carries standalone display flags and generates its own icon, so it opens without browser chrome once installed.

- **Android (Chrome or Samsung Internet)** — open the Pages URL, menu → Add to Home screen.
- **iPhone** — open the Pages URL in Safari, Share → Add to Home Screen. Safari only; Chrome on iOS can't install it.

It needs a network connection on launch. Offline support requires a service worker, which isn't in here yet.

## How scoring works

- Scores are recorded only for runs at exactly 20:00 that log at least one round. Any other duration shows a practice-run banner and is not scored.
- The board keeps the top 10 by rounds, ties broken by earliest date.
- Scores live in the browser's storage for that device. There is no shared or global board yet.

## Ghost pacer

Two sources, switchable, both 20 minutes only:

- **PR pace** — your best board entry. Uses its real recorded splits, or even splits if that entry has none.
- **Tom Holland · 27** — a modeled 27 round pace: fast opening, fade through the middle, small kick in the last three rounds. These splits are invented, not real published data.

Amber ticks are the ghost's rounds, blue ticks below are yours, the line and dot track the clock.

## Seed data

On first run the board seeds one entry: 24 rounds at even 50 second splits, shown as `seed pace`. Beat it and it drops down the board. `Clear scores` wipes everything, including the seed.

## Roadmap

- Service worker for offline use
- Shared global board (Cloudflare Worker + KV, or Supabase)
- Round type breakdown: pull-ups, push-ups, squats
