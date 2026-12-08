# Build log — Senja Stadium (built 2026-12-08 evening, deadline 23:00 WIB)

## What was changed vs the kit starter
- The starter was Block Dodger (dodge falling blocks, catch coins). It was NOT
  reused as a game: only its architecture was kept (fixed 1/60 s step, ES-module
  files split by job, `?shot=` screenshot staging, `main.ts` + `vendor/makefun-game.ts`
  hand-in). Every soccer rule, drawing and sound is new code written for this entry.
- New files: `game/src/world.js` (5v5 soccer rules, ball physics, AI, stamina,
  goals, 90-second clock), `game/src/render.js` (sunset sky, crowd stands, striped
  pitch, goals with nets, scoreboard), `game/src/audio.js` (WebAudio kick/goal/
  whistle, no sound files), `game/src/shots.js` (start/play/goal/end scenes).
- Reworked: `game/src/config.js` (teams Cirebon Sunset vs Jakarta Rain, formation,
  sunset palette), `game/src/input.js` (WASD/arrows + Space shoot + X pass + Shift
  sprint + P pause + R restart + mouse click to pass/run), `game/src/main.js`
  (title/play/paused/full-time screens), `game/index.html` (new title/aria label).
- Kept unchanged: `vendor/makefun-game.ts` (copied from the kit), `LICENSE` (MIT),
  `game/src/random.js` (mulberry32, same as the starter's).

## Controls
WASD/arrows move (gold-ringed player, auto-switches to the home player nearest the
ball), Space shoot, X pass, Shift sprint (stamina bar under your player), click to
pass toward the click or run to the spot, P pause, R restart.

## How to run locally
- `node serve.ts` then open http://localhost:8080 (serves `game/`), or open
  `game/index.html` from any static server. Needs no network.
- Dossier check: `mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts`
- Screenshots: headless Chrome against the local server with
  `?shot=start|play|goal|end&seed=1`, 1280x720, converted to JPEG under 256 KiB.

## Notes
- No external fonts, images, audio or libraries; no network requests at all.
- Screenshots are real renders of this game's code (see `shots.json` for the
  queries used); the cover is `1-start.jpg`.
