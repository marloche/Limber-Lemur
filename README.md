# Limber-Lemur

A calisthenics and stretching PWA. Pick or build a routine, follow it with guided timers, then log what you did. It works offline and is made for an iPhone Home Screen first, desktop browsers second.

## Setup and dev
Needs Node 24.
```
npm install
npm run dev        # local dev server
npm test           # unit tests (session engine, library, streak and bests, backup round-trip)
npm run build      # icons + type check + production build in dist/
npm run preview    # serve dist/ under /Limber-Lemur/, as Pages does
```

## Deploy (GitHub Pages)
Pushing to `main` runs `.github/workflows/pages.yml`, which tests, builds and deploys to https://marloche.github.io/Limber-Lemur/.

One-time setting before the first deploy: repo **Settings → Pages → Source: GitHub Actions**.

The Pages path is the `BASE` constant in `vite.config.ts`. It must match the repo name exactly, including upper and lower case.

Installed copies show "New version ready" after a deploy. Reload swaps the version and keeps all data.

## Install on iPhone
Open the app in Safari, tap Share, then **Add to Home Screen**. The Home Screen app has its own storage, separate from Safari's, so install first and log workouts from the icon.

Removing the icon deletes the app's data. Save a backup first: **Settings → Save a backup file**.

## iPhone limits
- No vibration: iOS doesn't offer it to web apps.
- Keeping the screen on needs iOS 18.4 or newer in a Home Screen app.
- No beeps while the phone is locked. The timer still catches up, because it runs on timestamps.

## Data
Everything is stored on the device in IndexedDB (`limber-lemur`). There are no accounts, analytics or servers. Every cache and storage name starts with `limber-lemur` because other apps share the marloche.github.io origin.

## Code map
- `src/engine/`: the routine turned into steps, and the session player as a pure, tested reducer
- `src/db/`: Dexie tables, seed exercises and starter routines, backup and restore
- `src/logic/`: search, progressions, streak, bests, formatting
- `src/screens/`, `src/ui/`: the screens, and the Wall Bars parts they are built from

## Look
The theme is **Wall Bars**, the stall bars and crash mats of a school gym. Colors and fonts are in the `:root` block of `src/styles.css`, drawings in `src/ui/art.ts`. Headings use Big Shoulders Stencil (SIL Open Font License, in `public/fonts/`); numbers always use the system font.
