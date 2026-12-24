# How to build a landmark

One file per route point: `landmarks/<id>.ts` (ids are in `src/clock/route-data.ts`). It runs in Node, is baked to `public/lm/<id>.bin`, and only that small file reaches the browser. `landmarks/cape-town.ts` is the worked example. Read `tools/kit.ts` once in full: it is the whole toolbox.

```ts
import { type Kit, mix, smooth, lerp } from '../tools/kit.ts'
export const meta = { viewFrom: 0, height: 3.4, radius: 4.5 }   // viewFrom: compass side of the best view (0 = seen from the north, 90 = from the east). sacred: true for places of worship.
export function build(k: Kit) { ... }
```

Bake and look (a dev server is already running on port 5199; do not start another, do not stop it):
```
node tools/bake.ts landmarks/<id>.ts --draft          # quick look; leave out --draft for the final bake
node tools/shot.mjs "dev.html?m=lm/<id>" shots/lm/<id>.png --size 390x500 --dpr 2       # phone
node tools/shot.mjs "dev.html?m=lm/<id>&el=6&dist=14" shots/lm/<id>-wide.png --size 1000x700
```
Then open the PNG with the Read tool and judge it honestly. Other view options: az (side seen from, degrees), el, dist, aim.

## Size and shape
- Units: an island of radius 4.5 on a globe of radius 100. The landmark itself stands 4 to 6.5 units tall (wide ones: 6 to 7 units across and at least 2.4 tall). It must be the hero: big, centred, readable at 130 pixels tall. Exaggerate the features that make it recognisable; simplify the rest.
- Get the real proportions right first (count the arches, towers, levels, columns). Look up photos or plans on the web if unsure: use WebSearch through ToolSearch, or your own knowledge, and check facts such as orientation.
- Always end with an island (`k.island`) with true-to-place ground, a few surroundings (small lit houses, trees of the right kind, water, rocks, steps), and a ring of about 20 to 26 soft mist puffs at radius 4.1 so the rim melts into the globe.
- Budget: final bake at most 26,000 points and 320 KB, at most about 120 lamps, at most 60 mist puffs. The baker prints all of this. Repeated thin parts are the usual culprit: use fewer sides, `bevel` 0, bars with 4 sides.

- **More greenery (Tessa asked for this on 24 December).** Wherever plants really grow, the island should feel lush: bushes at the feet of walls, creepers, grass tufts along paths and shores, ferns by water, flowering shrubs, small trees in clumps. Use `k.foliage()`: it is cheap (a bush is about 14 points). 80 to 250 plants for a green place, planted in clumps with gaps, never in rows or evenly; let some catch the lamplight. Deserts, ice and bare rock get only what truly grows there (dry scrub, palms at an oasis, dwarf willow) or nothing. Never hide the landmark. For this the budget goes up to 32,000 points and 380 KB.
- **The lighting and colours of landmarks/cape-town.ts are approved by Tessa. Match them; do not invent another mood.**

## Light (this is what makes it beautiful)
- It is night. Moonlight from above is cool blue; everything warm comes from lamps you place. `k.lamp()` light is baked with real shadows, so put floodlights low, close to the walls (0.3 to 0.8 away), pointing up at the subject: power 1 to 3, reach 0.6 to 1.4. Let the light fall off so the top stays cool and moonlit. Do not flood everything evenly: pools of light with dark between them.
- `emit` makes a surface glow (windows, lanterns). Pair the brighter ones with a lamp so that they light their surroundings.
- Albedo colours: mid-tone and saturated, true to the material. Avoid pure white (snow #dfe8ee at most) and black. Stone: grain 0.6 to 1, moss 0.2 to 0.7 where the climate is damp and 0 in deserts. Metal parts: metal 0.5 to 1.
- Use small random differences (`k.rnd`, `k.pick`, the `vary` option), slightly crooked trees, uneven stones: a hand-made model, not a CAD export.

## Rules
- Original work only: model everything from kit shapes. No imported models, no logos, no lettering, no flags of political meaning.
- Sacred places (temples, churches, mosques, mausoleums) are shown calmly and respectfully, without people on them, and with `sacred: true`.
- Only write `landmarks/<your ids>.ts`, `public/lm/<your ids>.bin` and `shots/lm/`. If the kit lacks something, build it in your own file from `k.soup`, `k.hull`, `k.extrude` or `k.lathe`; do not edit the kit, the baker or anything in src/. Do not run git.
- TypeScript runs directly in Node by type stripping: no enums, no parameter properties, import types with `type`.
