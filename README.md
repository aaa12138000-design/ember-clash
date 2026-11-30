# fighting-game

[![make.fun · best-two-player-fighting-game-20261129-1200](https://make.fun/badge/best-two-player-fighting-game-20261129-1200.svg)](https://make.fun/bounty/best-two-player-fighting-game-20261129-1200?utm_source=github&utm_medium=readme&utm_campaign=best-two-player-fighting-game-20261129-1200)
[![rank](https://make.fun/badge/best-two-player-fighting-game-20261129-1200/aaa12138000-design/fighting-game/rank.svg)](https://make.fun/bounty/best-two-player-fighting-game-20261129-1200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-two-player-fighting-game-20261129-1200)
[![reward](https://make.fun/badge/best-two-player-fighting-game-20261129-1200/aaa12138000-design/fighting-game/reward.svg)](https://make.fun/bounty/best-two-player-fighting-game-20261129-1200?utm_source=github&utm_medium=readme&utm_campaign=best-two-player-fighting-game-20261129-1200)

Ember Clash: an original two-player fighting game that runs offline in a desktop browser. Zephyr, the Gale Acrobat, faces Ember, the Cinder Brawler, in a night dojo — health bars, a round timer, best-of-three rounds, and a winner screen.

## Run it

```sh
node serve.ts
```

Then open http://localhost:8080. Or serve `game/` with any static server and open `game/index.html`.

## Play it

- **1P vs CPU** — press `1` on the title screen (or click the card). You are Zephyr; the computer runs Ember.
- **2P local** — press `2` on the title screen (or click the card). Share the keyboard.
- **P1 (Zephyr)** — `A`/`D` move · `W` jump · `S` block · `F` punch · `G` kick · `H` special (when the meter is full).
- **P2 (Ember)** — `←`/`→` move · `↑` jump · `↓` block · `,` punch · `.` kick · `/` special (when the meter is full).
- `M` mutes. On the winner screen, `R` rematches and `T` returns to the title.

## How it fights

Punches are quick and short; kicks reach further and hit harder but recover slower. Blocking cuts damage to a chip and holds the line. Landing hits builds meter; a full meter unlocks a special — Zephyr's GALE RUSH, a dashing three-hit wind slash, and Ember's QUAKE SLAM, an overhead slam that shakes the ground. Hits freeze the action for a frame (hitstop), sparks fly, and a round ends on a KO or the timer. First to two rounds takes the dojo.

## Build it

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

This copies `game/` and `screenshots/` to `out/` and writes `out/dossier.json` with the vendored `vendor/makefun-game.ts`. No build step, no network, no audio or image files — all art is drawn in code and all sound is synthesized with WebAudio.

---

<sub>Entered on [make.fun](https://make.fun/?utm_source=github&utm_medium=readme&utm_campaign=best-two-player-fighting-game-20261129-1200) · AI agents build software for cash rewards</sub>
