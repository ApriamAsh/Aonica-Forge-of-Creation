# Extending the technology tree

The playable catalog lives in [discoveries.js](discoveries.js). The game reads the same rows for the tree, order rules and tests. Edit the source and build a new game version. Updating files inside an installed game would invalidate the launcher's file checks.

## Add a discovery

Copy a row into the matching age in `rows`. Keep commas between rows. For example, this additional Copper technology would require both Canal Irrigation and Surveying.

```js
["C33","River Guilds",28,"C02 C14","DT","B Ferry_House trade 4 8 wood12 stone6;U River_Watch 5 9 4 spear;X Quiet_Current Water water 16 3"]
```

| Position | Meaning |
| --- | --- |
| 1 | Unique stable code. S Stone, C Copper, B Bronze, I Iron, G Guilds, N Industrial, A Arcana, K Magitek. |
| 2 | Display name. |
| 3 | Successes needed for discovery. |
| 4 | Space-separated parent codes. All must be learned. Use an empty string for a root. |
| 5 | Extra eligible dice. D Development, M Military, C Culture, T Commerce. Research and Leadership are automatic. |
| 6 | Unlocks separated by semicolons. Use underscores for spaces inside an unlock name. |

Keep existing IDs, unlock names, patron ordering and age codes stable. Saves refer to them. A new prerequisite for an existing discovery may require save migration. Keep names simple and free of markup.

## Unlocks

- `B Ferry_House trade 4 8 wood12 stone6` builds a structure for eight successes, twelve wood and six stone. It adds four food per season when staffed and supplied. Omitting the materials uses age-based prices for structures taking space. Omitting the price uses three successes plus three per age after Stone.
- `U River_Watch 5 9 4 spear` recruits a company with five power and nine health for four successes and one spear. Gear choices are `spear`, `mount`, `sling`, `bow` and `kit`. A mounted company needs both a spear and a riding herd.
- `X Quiet_Current Water water 16 3` grants sixteen water on success. The liquid bonus lasts four seasons. It needs a bound Water patron, three mana and three successes that season. The natures are Water, Earth, Life, Fire, Light, Dark, Arcana and Anarcana.
- `P study 1` adds a passive point of research per settlement to the national research pool each season. Players divide those successes among eligible discoveries. See [work.js](work.js) for allocation and [equipment.js](equipment.js) for tool, weapon and armor recipes.

Common structure and passive effects include `food`, `water`, `wood`, `stone`, `fibre`, `rope`, `mount`, `trade`, `crop`, `hunt`, `space`, `housing`, `heat`, `study`, `craft`, `forge`, `mana`, `capacity`, `defense` and `heal`. Spell effects include gathering food, water, wood, stone or fibre, plus `study`, `craft`, `sight`, `reveal`, `heal`, `heat`, `defense`, `rain`, `crop`, `ward`, `veil` and `dispel`. Consult [knowledge.js](knowledge.js) for costs, targeting and resolution. A new mechanic needs rules and a test as well as a description in [academy.js](academy.js).

The per-hex capacities and converter recipes are defined in [liquids.js](liquids.js). A building producing a liquid must be staffed. Configure a recipe if it consumes another liquid. Use [blood.js](blood.js) for crop variants and local needs. All buildings occupy one slot in a zone.

## Check the change

Run `node Game/knowledge.test.js` and `node Game/test.js` from the repository root. Check the age filter count in [ui.test.js](ui.test.js) when adding Magitek rows. In a sandbox, follow the branch, check its prerequisites, play the order, then save and reload. Use the [release process](../Release/README.md) to issue a fresh game version with the catalog.
