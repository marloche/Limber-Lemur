# Limber-Lemur

A calisthenics skills PWA. 35 skills in three levels, from pull-up to one-arm handstand, each a tree of easier steps. Tap the step you can already do, practice it with guided timers, and climb when every set reaches the goal. It works offline and is made for an iPhone Home Screen first, desktop browsers second.

Gear: floor, pull-up bar, small dip bars. No routines or training plans: you choose the skill, and **Pick for me** suggests one only when you ask.

## Setup and dev
Needs Node 24.
```
npm install
npm run dev        # local dev server
npm test           # unit tests (session engine, steps, bests, database update, backup)
npm run build      # icons + type check + production build in dist/
npm run preview    # serve dist/ under /Limber-Lemur/, as Pages does
```

## Deploy (GitHub Pages)
Pushing to `main` runs `.github/workflows/pages.yml`, which tests, builds and deploys to https://marloche.github.io/Limber-Lemur/.

One-time setting before the first deploy: repo **Settings → Pages → Source: GitHub Actions**.

The Pages path is the `BASE` constant in `vite.config.ts`. It must match the repo name exactly, including upper and lower case.

Installed copies show "A new version is ready" after a deploy. Reload swaps the version and keeps all data.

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
| `skills` | your step in each skill, and sets and goals you changed |
| `sessions` | every saved practice |
| `active` | the practice in progress, so a reload resumes it |
| `settings` | rest time, warm-up, stretch, sound, vibration, the skill you looked at last, last backup |
| `exercises`, `routines` | unused since the skills version (2026-12). Kept so an older version still opens. |

Backups from the routines version can still be restored: their workouts and settings come in, and your steps stay as they are.
Every cache and storage name starts with `limber-lemur` because other apps share the marloche.github.io origin.

## Code map
- `src/content/skills.ts`: the skills, their levels, steps, goals, cues, warm-ups and stretches. Change a skill here.
- `src/engine/`: a skill turned into steps, and the practice player as a pure, tested reducer
- `src/db/`: Dexie tables, the update from the routines version, backup and restore
- `src/logic/`: places and goals, Pick for me, bests, formatting
- `src/screens/`, `src/ui/`: the screens, and the parts they are built from
- `src/ui/poses.ts`, `src/ui/draw.ts`: the lemur. A pose is a list of joint angles, and `draw.ts` turns it into an SVG. A new step needs a pose here.
- `src/ui/wood.tsx`, `src/ui/trunk.svg`, `src/ui/forest.svg`: the branches and leaves, the trunk, and the far trees behind every screen

## Look
The theme is **Night tree**: a lemur in front of the moon, and branches to climb. There is one mode only. Colors are in the `:root` block of `src/styles.css`. All text uses Baloo 2 (SIL Open Font License, in `public/fonts/`).

The app icon is older than this look and is drawn from `src/ui/art.ts`.
