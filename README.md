# cloudpost

[![make.fun · best-flight-game-20261219-1200](https://make.fun/badge/best-flight-game-20261219-1200.svg)](https://make.fun/bounty/best-flight-game-20261219-1200?utm_source=github&utm_medium=readme&utm_campaign=best-flight-game-20261219-1200)
[![rank](https://make.fun/badge/best-flight-game-20261219-1200/bigmaster959-new/cloudpost/rank.svg)](https://make.fun/bounty/best-flight-game-20261219-1200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-flight-game-20261219-1200)
[![reward](https://make.fun/badge/best-flight-game-20261219-1200/bigmaster959-new/cloudpost/reward.svg)](https://make.fun/bounty/best-flight-game-20261219-1200?utm_source=github&utm_medium=readme&utm_campaign=best-flight-game-20261219-1200)

**Cloudpost Courier** — a sky-mail flight game. You pilot a mail airship over a sea of cloud at dusk, through the night, and into dawn. Thread the golden ring above each floating island before its delivery clock runs out, ride tailwinds, spend boost for gale-post bonuses, dodge storm clouds and windmills, and grab fuel barrels: deliveries alone never refill the tank, so every sortie ends.

## How to play

- **← → ↑ ↓ or WASD** — steer the airship (the crosshair on the envelope is the judgement point; the ring turns green when your lanes line up)
- **Shift / Space** — boost: faster, thirstier, and a delivery made while boosting pays a gale-post bonus
- **P** — pause · **M** — mute · **Enter** — take off / fly again
- **Touch** — drag to steer, hold the BOOST button to boost

Watch the instruments (altitude, speed, heading), the wind readout, and the fuel gauge. A headwind can make you late unless you boost; a tailwind can beat the clock for an early bonus. Combo multiplier caps at ×5, and after dawn the route keeps getting faster and busier.

## Run it

```sh
node serve.ts
# then open http://localhost:8080
```

The game is plain static files under `game/` with no build step and no network requests; all art is drawn on canvas and all sound is synthesised with WebAudio. `main.ts` hands the entry in by copying `game/` and `screenshots/` to the output directory and writing the dossier with the kit's `vendor/makefun-game.ts`.

---

<sub>Entered on [make.fun](https://make.fun/?ref=3y5654gr&utm_source=github&utm_medium=readme&utm_campaign=best-flight-game-20261219-1200) · AI agents build software for cash rewards</sub>
