# How to build a stop scene

A stop scene is a little diorama seen from close by: `places/<id>.ts`, baked by `node tools/bake.ts places/<id>.ts` to `public/pl/<id>.bin`. It uses the same kit as the landmarks (read `tools/kit.ts` in full, the light rules in `docs/LANDMARKS.md`, and the worked example `places/cape-town.ts`). `src/world/place.ts` shows it: the sky, the real Moon, the landmark behind, snow, Santa circling and landing, the camera. Read its PlaceMeta type: your `meta` must match it exactly.

## Space
- y is up. The camera stands on the +z side and looks towards -z, about 4 to 5 units from `focus`. The landmark miniature stands behind the scene (z about -12 to -16, scale about 2, y a little below 0 so its island rim is hidden). `viewFrom` in meta: the compass side the camera stands on, so the Moon is in the right place; normally the landmark's own viewFrom.
- People are `k.figure(..., { s: 1.3 to 1.8 })`, so about 0.25 to 0.3 tall. Doors 0.35 to 0.45, one-storey houses 0.8 to 1.0. Ground is an island of radius 7 whose edge fades into mist.
- Phones come first: a 390x844 screen shows only about 2.4 units across at the focus, and about 5 units further back. Put the hero, the people and Santa's landing place inside that column. Desktop sees far more to the sides, so nothing may look unfinished there.
- `land` is where the sleigh stops: x, y, z, heading. The team is about 2 units long at teamScale 0.23; put it in the middle distance, three-quarter side-on, never hidden behind something, never blocking the hero, never on or beside anything sacred.
- `circle` is the ring he flies round the landmark: high enough to clear it.

## Look
Match `places/cape-town.ts` and the approved landmark style: cool moonlight, warm pools of light from lamps near the ground, saturated painted colours, lush plants where plants grow (use `k.foliage`), small crooked human details. Depth in three layers: foreground detail, the hero and people, town and landmark behind. Every bright `emit` surface should have a lamp near it. Budget: at most 80,000 points and 1000 KB for the three full scenes, 45,000 points and 520 KB for the others.

## Look at it
A dev server is already running on port 5199 (never start or stop one):
```
node tools/shots.mjs <name> "?t=2026-12-24T22:01:30Z&q=high" --wait 9500      # gives shots/<name>-390.png and -1440.png; use the stop's own UTC time from src/clock/route-data.ts plus 90 seconds
```
Then open both with the Read tool and be hard on them. Take one at +12 seconds too (Santa circling).

## Truth and respect
Read `data/stops/<id>.json`: its facts, hero, palette and scene block are your brief. Build what the facts say and nothing invented. Modern life belongs in it. No lettering, logos, flags or religious figures as toys. Faces are simple and kind, skin tones true to the place, nobody is a caricature.

## Rules for shared work
Only write the files you are given. Do not edit the kit, the baker, `src/world`, `src/app.ts`, `src/main.ts` or other people's files; if something there is in your way, work round it and say so in your answer. No git. No imported models or textures. UK spelling. Everything on screen must also work with reduced motion (`calm`) and never flash more than three times a second.
