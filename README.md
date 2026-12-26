# Limber-Lemur

A calisthenics skills PWA. Eleven skills, from pull-up to planche, each a ladder of easier moves. Tap the rung you can already do, practice it with guided timers, and climb when every set reaches the goal. It works offline and is made for an iPhone Home Screen first, desktop browsers second.

Gear: floor, pull-up bar, small dip bars. No routines or training plans: you choose the skill, and **Pick for me** suggests one only when you ask.

## Setup and dev
Needs Node 24.
```
npm install
npm run dev        # local dev server
npm test           # unit tests (session engine, ladders, bests, database update, backup)
npm run build      # icons + type check + production build in dist/
npm run preview    # serve dist/ under /Limber-Lemur/, as Pages does
```

## Deploy (GitHub Pages)
Pushing to `main` runs `.github/workflows/pages.yml`, which tests, builds and deploys to https://marloche.github.io/Limber-Lemur/.

One-time setting before the first deploy: repo **Settings → Pages → Source: GitHub Actions**.

The Pages path is the `BASE` constant in `vite.config.ts`. It must match the repo name exactly, including upper and lower case.

Installed copies show "New version ready" after a deploy. Reload swaps the version and keeps all data.

## Install on iPhone
Open the app in Safari, tap Share, then **Add to Home Screen**. The Home Screen app has its own storage, separate from Safari's, so install first and practice from the icon.

An installed copy keeps the icon it was added with. To get a new one, remove the app and add it again.

Removing the icon deletes the app's data. Save a backup first: **Settings → Save a backup file**.

## iPhone limits
- No vibration: iOS doesn't offer it to web apps.
- Keeping the screen on needs iOS 18.4 or newer in a Home Screen app.
- No beeps while the phone is locked. The timer still catches up, because it runs on timestamps.

## Data
Everything is stored on the device in IndexedDB (`limber-lemur`). There are no accounts, analytics or servers.

| Table | Holds |
|---|---|
| `skills` | your place on each ladder, and sets and goals you changed |
| `sessions` | every saved practice |
| `active` | the practice in progress, so a reload resumes it |
| `settings` | rest time, warm-up, stretch, sound, theme |
| `exercises`, `routines` | unused since the skills version (2026-12). Kept so an older version still opens. |

Backups from the routines version can still be restored: their workouts and settings come in, and your ladders stay as they are.
Every cache and storage name starts with `limber-lemur` because other apps share the marloche.github.io origin.

## Code map
- `src/content/skills.ts`: the skills, their rungs, goals, cues, warm-ups and stretches. Change a ladder here.
- `src/engine/`: a skill turned into steps, and the practice player as a pure, tested reducer
- `src/db/`: Dexie tables, the update from the routines version, backup and restore
- `src/logic/`: ladder places and goals, Pick for me, bests, formatting
- `src/screens/`, `src/ui/`: the screens, and the Wall Bars parts they are built from

## Look
The theme is **Wall Bars**, the stall bars and crash mats of a school gym. Colors and fonts are in the `:root` block of `src/styles.css`, drawings in `src/ui/art.ts`. Headings use Big Shoulders Stencil (SIL Open Font License, in `public/fonts/`); numbers always use the system font.
