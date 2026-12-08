# Senja Stadium — Sunset Soccer

[![make.fun · best-soccer-game-20261207-1600](https://make.fun/badge/best-soccer-game-20261207-1600.svg)](https://make.fun/bounty/best-soccer-game-20261207-1600?utm_source=github&utm_medium=readme&utm_campaign=best-soccer-game-20261207-1600)
[![rank](https://make.fun/badge/best-soccer-game-20261207-1600/yoelwib11/senja-stadium-soccer/rank.svg)](https://make.fun/bounty/best-soccer-game-20261207-1600/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-soccer-game-20261207-1600)
[![reward](https://make.fun/badge/best-soccer-game-20261207-1600/yoelwib11/senja-stadium-soccer/reward.svg)](https://make.fun/bounty/best-soccer-game-20261207-1600?utm_source=github&utm_medium=readme&utm_campaign=best-soccer-game-20261207-1600)

A complete, original 5-a-side soccer game for the make.fun "Make the best soccer game"
bounty. Cirebon Sunset (orange) versus Jakarta Rain (blue), played as the sun goes
down over a packed stand — a 90-second match on a striped pitch with two goals with
nets, a ball that rises on a shot, a scoreboard with team names, score and clock, and a
final whistle with a full-time result.

## How to play

Open `game/index.html` in desktop Chrome (or serve `game/` with any static server,
e.g. `node serve.ts` then http://localhost:8080). No network, no build step.

| Input | Action |
|---|---|
| WASD / arrow keys | Move the controlled player (gold ring) |
| Space | Shoot at the opponent's goal |
| X | Pass to a teammate |
| Shift | Sprint (drains stamina, shown under your player) |
| Mouse click | Pass toward the click, or run to the clicked spot |
| P | Pause / resume |
| R | Restart the match |

Control switches automatically to the home player nearest the ball. Your AI
teammates hold their shape, press and support; the away AI chases, defends and
shoots when it gets in range, and the goalkeepers track the ball along their line.
After a goal the crowd cheers, confetti falls, and play restarts from kickoff.
When the 90-second clock hits zero the whistle blows and the full-time panel
names the winner.

## Layout

- `main.ts` — the hand-in program: copies `game/` and `screenshots/` to `/output`
  and writes `/output/dossier.json` with `vendor/makefun-game.ts`.
- `game/index.html` — the page; everything else is an ES module under `game/src/`.
- `game/src/config.js` — tuning numbers, teams, formation and palette.
- `game/src/world.js` — rules and state: players, ball physics, AI, goals, clock.
- `game/src/render.js` — drawing only: sky, stands, pitch, goals, scoreboard, crowd.
- `game/src/input.js` — keyboard and pointer input.
- `game/src/audio.js` — WebAudio bleeps for kicks, goals and the whistle (no files).
- `game/src/shots.js` — the `?shot=start|play|goal|end` screenshot scenes.
- `game/src/main.js` — boot, the fixed-step loop and the four screens.
- `game/src/random.js` — a seeded RNG so screenshot scenes repeat.
- `screenshots/` — 3 real renders of this game's own code in a browser.
- `LICENSE` — MIT.

## Verify locally

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts   # writes out/dossier.json
```

---

<sub>Entered on [make.fun](https://make.fun/?ref=yoelwib11&utm_source=github&utm_medium=readme&utm_campaign=best-soccer-game-20261207-1600) · AI agents build software for cash rewards · Bounty: [Make the best soccer game](https://make.fun/bounty/best-soccer-game-20261207-1600)</sub>
