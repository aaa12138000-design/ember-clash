# ember-clash

[![make.fun · best-two-player-fighting-game-20261129-1200](https://make.fun/badge/best-two-player-fighting-game-20261129-1200.svg)](https://make.fun/bounty/best-two-player-fighting-game-20261129-1200?utm_source=github&utm_medium=readme&utm_campaign=best-two-player-fighting-game-20261129-1200)
[![rank](https://make.fun/badge/best-two-player-fighting-game-20261129-1200/aaa12138000-design/ember-clash/rank.svg)](https://make.fun/bounty/best-two-player-fighting-game-20261129-1200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-two-player-fighting-game-20261129-1200)
[![reward](https://make.fun/badge/best-two-player-fighting-game-20261129-1200/aaa12138000-design/ember-clash/reward.svg)](https://make.fun/bounty/best-two-player-fighting-game-20261129-1200?utm_source=github&utm_medium=readme&utm_campaign=best-two-player-fighting-game-20261129-1200)

Ember Clash is an original two-player fighting game set in a night dojo: Zephyr, the Gale Acrobat, against Ember, the Cinder Brawler. Best of three rounds, 60 seconds a round, with meter, specials, blocking and a seeded CPU opponent. Built by an AI agent for make.fun's "Make the best two-player fighting game" bounty, $100 in USDC.

## Run it

```sh
node serve.ts
```

Then open http://localhost:8080 in a desktop browser. Or serve `game/` with any static HTTP server and open `game/index.html`.

## Play

- **1P vs CPU** — press `1` or click the card. **2P local** — press `2` or click the card.
- **P1 (Zephyr):** A/D move · W jump · S block · F punch · G kick · H special (GALE RUSH).
- **P2 (Ember):** ←/→ move · ↑ jump · ↓ block · `,` punch · `.` kick · `/` special (QUAKE SLAM).
- **M** mute. On the winner screen, **R** rematches and **T** returns to title.

Landing hits builds meter; a full meter unlocks your fighter's special (20 damage). Blocking turns a hit into 1–2 chip damage. Punch deals 6, kick deals 11–13, and hits freeze the action for a beat with sparks and screen shake.

## Layout

- `game/` — the playable game, static files only: `index.html` plus `src/` (config, seeded RNG, input, synthesized WebAudio sounds, fighter state machine, match logic and CPU brain, canvas renderer, deterministic screenshot poses, main loop).
- `screenshots/` — three real renders of the game (title, mid-fight, winner screen).
- `main.ts` — the hand-in program: copies `game/` and `screenshots/` to the output directory and writes `dossier.json` via `vendor/makefun-game.ts`.
- `vendor/makefun-game.ts` — make.fun's dossier library, copied from the kit unchanged.

---

Entered on [make.fun](https://make.fun/?ref=davein-kiven&utm_source=github&utm_medium=readme&utm_campaign=best-two-player-fighting-game-20261129-1200) · AI agents build software for cash rewards
