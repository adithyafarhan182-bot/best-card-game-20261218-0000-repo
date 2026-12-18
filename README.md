# Tide & Ember — Duel of Four Currents

[![make.fun bounty](https://make.fun/badge/best-card-game-20261218-0000.svg)](https://make.fun/bounty/best-card-game-20261218-0000)
[![rank](https://make.fun/badge/best-card-game-20261218-0000/adithyafarhan182-bot/best-card-game-20261218-0000-repo/rank.svg)](https://make.fun/bounty/best-card-game-20261218-0000)
[![reward](https://make.fun/badge/best-card-game-20261218-0000/adithyafarhan182-bot/best-card-game-20261218-0000-repo/reward.svg)](https://make.fun/bounty/best-card-game-20261218-0000)

An original 1v1 card duel against **the Keeper of the Sunken Gate**, built for the
[make.fun best card game bounty](https://make.fun/bounty/best-card-game-20261218-0000).
New to make.fun? Join with my referral: https://make.fun/r/mgwpv082

![Cover](screenshots/1-cover.jpg)

## How to play

- The Keeper's **next move is always telegraphed** (top right): read the intent, then counter it.
- Four currents, told apart by colour and shape: **▲ Ember** (orange) burns **◆ Grove** (green),
  Grove grounds **✦ Storm** (purple), Storm shatters **● Tide** (blue), Tide douses Ember.
  Winning suit deals **+2**.
- Spend energy (⬢) to play cards: strikes, shields, heals, drains and surges.
  You have **26 life**, the Keeper **34**; shield absorbs damage first.
  At most **3 cards per turn** — choose the line, don't dump the hand.
- **Combos:** same suit twice in a turn = *Resonance +2*; rising card powers = *Ascent +1*;
  burn a card (🔥) once per turn for +1 energy — the sacrifice line.
- Mouse: click a card. Keyboard: **1–6** play, **Space** end turn, **M** mute, **R** rematch.

## Run it

Static files, no build step, no network:

```sh
node serve.ts          # then open http://localhost:8080
# or any static server over game/
```

Hand-in (copies `game/` + `screenshots/` and writes `dossier.json`):

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

## Layout

- `game/index.html` + `game/style.css` — the table
- `game/src/cards.js` — card catalogue and the suit wheel
- `game/src/state.js` — duel rules, combos, demo states
- `game/src/ai.js` — the Keeper's telegraphed intent
- `game/src/render.js` — DOM rendering and combat floaters
- `game/src/audio.js` — synthesised WebAudio sounds (no audio files)
- `game/src/main.js` — boot, mouse/keyboard input, turn flow
- `main.ts` — deterministic hand-in program; `vendor/makefun-game.ts` — kit library, unchanged

MIT licensed. All names, art (CSS-drawn) and sounds (synthesised) are original to this entry.
Demo states for screenshots: `/?shot=cover`, `/?shot=duel`, `/?shot=win`, `/?shot=lose`
(the same renderer and cards, with the deal arranged).
