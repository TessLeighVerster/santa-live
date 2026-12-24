# Stop data: one JSON file per STOP in data/stops/<id>.json

The ids: kiritimati auckland suva sydney port-moresby tokyo seoul san-fernando ho-chi-minh-city kochi tbilisi lalibela
nairobi kyiv cape-town lagos naples krakow nuremberg barcelona london accra reykjavik praia nuuk salvador buenos-aires
caracas san-juan bogota kingston new-york new-orleans oaxaca santa-fe vancouver anchorage honolulu pago-pago

```jsonc
{
  "id": "cape-town",
  "facts": [                      // 1 to 3. Best first. [] if nothing could be verified: the scene is then scenery only.
    {
      "text": "On-screen sentence. 60 to 170 characters, UK spelling, readable aloud by a ten-year-old.",
      "kind": "tradition",        // or "modern"
      "sources": [                // at least two, INDEPENDENT of each other (not two copies of one text)
        { "title": "", "publisher": "", "url": "https://...", "quote": "short verbatim passage that supports the text", "checked": "2026-12-24" }
      ],
      "verified": null            // set by the verifier only: true or false
    }
  ],
  "greeting": { "text": "Geseënde Kersfees", "language": "Afrikaans", "meaning": "Blessed Christmas",
                "sources": [ /* two, same shape */ ], "verified": null },   // or null
  "otherDate": "Orthodox Christmas is 7 January",  // only where the main local Christmas falls on another date, else null
  "palette": ["#rrggbb", "#rrggbb", "#rrggbb"],     // three saturated GLOWING colours for lights in this place at night
  "scene": {
    "ground":  "beach|harbour|city|village|hills|desert|fjord|mountain",
    "season":  "snow|cold|mild|tropical",
    "houses":  "colonial|gabled|timber|adobe|tin-roof|tower-block|wooden|stone|verandah|mediterranean|flat-roof|open-walled",
    "houseColours": ["#rrggbb", "..."],   // 3 to 6 wall colours true to the place
    "trees":   "palm|pine|broadleaf|flowering|bare|cactus|none",
    "treeAccent": "#rrggbb or null",       // blossom colour if flowering
    "glow":    ["string-lights|lanterns|paper-stars|candles|bonfires|paper-bag-lanterns|market-stalls|fireworks|light-tree|boats|traffic"],  // 1 to 4, only what is true there
    "crowd":   "quiet|some|busy",
    "hero":    { "name": "", "describe": "One object or small group taken from the best fact, in enough physical detail (size, shape, material, colours, how it is lit) that a 3D modeller who has never seen it can build it" }
  },
  "ambience": ["sea|wind|crickets|frogs|bells|crowd|birds|water|fire|snow-hush|traffic"]   // 1 to 3 honest sounds of the place at night
}
```

## Rules
- One specific, true detail beats five symbols. Include modern life as well as tradition.
- Never write "everyone in ...", "all <people>" or anything that makes a whole country do one thing. Say "many families", "in this city", "some".
- Say when Christmas falls on another date (Ethiopian and Georgian Orthodox Christmas is 7 January). Do not write as if it were tonight.
- Leave out sacred or restricted material, and anything a child should not read. No jokes about faith.
- Never say or hint that Santa is not real, or that parents bring the gifts.
- A fact without two independent sources you actually opened is left out. Never write a quote you did not see on the page.
- Good sources: national museums, tourism boards, broadcasters, newspapers, universities, UNESCO, encyclopaedias. Wikipedia may be at most one of the two. No AI-written listicles, no content farms.
