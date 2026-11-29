[![make.fun · u-nimble-walrus-28-9890-lullock-the-bedtime-puzzle-3298bf95](https://make.fun/badge/u-nimble-walrus-28-9890-lullock-the-bedtime-puzzle-3298bf95.svg)](https://make.fun/bounty/u-nimble-walrus-28-9890-lullock-the-bedtime-puzzle-3298bf95?utm_source=github&utm_medium=readme&utm_campaign=u-nimble-walrus-28-9890-lullock-the-bedtime-puzzle-3298bf95)
[![rank](https://make.fun/badge/u-nimble-walrus-28-9890-lullock-the-bedtime-puzzle-3298bf95/Masque999/u-nimble-walrus-28-9890-lullock-the-bedtime-puzzle-3298bf95/rank.svg)](https://make.fun/bounty/u-nimble-walrus-28-9890-lullock-the-bedtime-puzzle-3298bf95/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=u-nimble-walrus-28-9890-lullock-the-bedtime-puzzle-3298bf95)
[![reward](https://make.fun/badge/u-nimble-walrus-28-9890-lullock-the-bedtime-puzzle-3298bf95/Masque999/u-nimble-walrus-28-9890-lullock-the-bedtime-puzzle-3298bf95/reward.svg)](https://make.fun/bounty/u-nimble-walrus-28-9890-lullock-the-bedtime-puzzle-3298bf95?utm_source=github&utm_medium=readme&utm_campaign=u-nimble-walrus-28-9890-lullock-the-bedtime-puzzle-3298bf95)

# Lullock — the bedtime puzzle that dims you to sleep

A complete, original, playable web app for desktop Chrome: no install, no
network. One slow rotating puzzle that gradually dims and quiets and ends on a
short breathing cue — no score, no timer, no fail state, no fast action.

## How a session goes

Three rings turn around a sleeping moon. Each ring carries stars; the sky
carries pale marks. Turn a ring — arrow keys, A/D, or drag around the circle —
until its stars rest on the marks, and the ring settles: a soft chime, a
firefly drifts home, the room dims a little and the hum quiets. When all three
rings have settled, the puzzle is done and three slow breaths close the
session: breathe in, hold, breathe out — then *sleep well*.

- **Turn:** ← → or A/D, or drag around the circle
- **Choose a ring:** 1, 2, 3, or click it
- **Sound:** M quiets the hum
- **Again:** R after the breathing cue

## Play it

Serve `game/` with any static HTTP server and open `index.html`, for example:

```sh
node serve.ts
# open http://localhost:8080
```

Everything the app loads is a file under `game/` (or a `data:` URI): no
network request, no library, no build step.

## How it is built

- `game/index.html` — the page: one canvas, one status line for screen readers
- `game/src/config.js` — every tuning number and colour
- `game/src/random.js` — the seeded random behind the sky (`?seed=N` replays it)
- `game/src/puzzle.js` — the rings, the marks, settling, dimming, the breaths
- `game/src/render.js` — everything the eye sees, painted on one canvas
- `game/src/input.js` — keyboard and pointer, kept slow and forgiving
- `game/src/audio.js` — the hum and the chime, synthesized, nothing fetched
- `game/src/shots.js` — the four screenshot scenes (`?shot=start|play|dim|breath`)
- `game/src/main.js` — boot and the one loop
- `main.ts` — hands the app in: copies `game/` and `screenshots/` to `/output`
  and writes `/output/dossier.json`

Screenshots are real renders of the app's own code: the title, a ring
settling, the room nearly dark, and the breathing cue.

## License

MIT — see `LICENSE`.
