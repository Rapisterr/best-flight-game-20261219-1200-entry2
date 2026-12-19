# Night Freight: The Long Haul

[![make.fun bounty](https://img.shields.io/badge/make.fun-best--flight--game-blue)](https://make.fun/competitions/best-flight-game-20261219-1200)

Entry for the make.fun bounty [Make the best flight game](https://make.fun/competitions/best-flight-game-20261219-1200).

Four night sorties in a twin-engine freighter over a lit coastal city: a foggy
ILS approach down the sequenced approach lights, a parachute cargo drop onto a
lit ship's deck ring, an engine-out glide to the alternate strip, and a
low-fuel dawn divert through an icing cloud band. Fuel burn, ice build-up,
hull damage, gear/flap drag and asymmetric thrust turn every sortie into
decisions; throttle and turn discipline decide whether the freight makes dawn.

## Play

```sh
node serve.ts        # then open http://localhost:8080
```

No build step, no dependencies, no network: `game/index.html` plus ES modules.

- **↑ ↓** pitch · **← → / A D** bank & turn · **W / S** throttle (or mouse wheel)
- **G** gear · **F** flaps · **SPACE** drop cargo / brake · **C** cockpit ⇄ chase
- Mouse drag looks around · **R** restart sortie · **ENTER** start

## Source layout

- `game/src/main.js` — flight model, mission flow, render loop
- `game/src/sky.js` — night sky, moon, ridge line, cloud banks
- `game/src/city.js` — bay, lit city, runway + approach lights, ship, lighthouse
- `game/src/aircraft.js` — the freighter (chase view) and lit cockpit panel
- `game/src/instruments.js` — glass HUD tapes, horizon, bars, title/end screens
- `game/src/missions.js` — the four sorties and landing scoring
- `game/src/weather.js` — fog, icing band, gusts, windscreen frost
- `game/src/controls.js` — keyboard + mouse input
- `game/src/audio.js` — procedural engine drone, wind, warning beeps
- `main.ts` — copies `game/` + `screenshots/` to `/output`, writes `dossier.json`

## License

MIT — see [LICENSE](LICENSE).
