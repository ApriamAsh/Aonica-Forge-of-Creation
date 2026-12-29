# The First Tribe

Open **Aonica Launcher** from Start. Choose **Install game** once, then **Play Aonica**. Use **Settings** in the launcher to manage game and launcher updates. Requires Windows with .NET Framework 4.8 and [Microsoft Edge WebView2 Runtime](https://developer.microsoft.com/microsoft-edge/webview2/).

## First season

1. Choose a seed or keep Shanixheim. Found the tribe. Your capital starts with five groups and one winter of provisions.
2. Click a neighboring land hex. Queue **Extend border**. Add Leadership dice to speed it up. Commit the season. Each full six rolled across an order earns one success.
3. Continue until the border is complete, then **Claim land** and **Found settlement** on that hex. Progress on these three orders carries between seasons. The new settlement takes one group and provisions from the capital.
4. Check each town using its button below the goal. Reassign a worker with minus and plus. Supplement production with orders for water, food or wood. Each winter costs 20 food, 5 water and 2 wood per group. A shortfall costs a group.
5. Keep two or more towns occupied and fully supplied at the end of winter ten. Losing the last group ends the campaign.

Drag to pan and scroll to zoom. Question marks can be scouted. Click the capital button to return. Rivals claim land over time. Orders can be undone until commitment. A feast grants an extra Development die next season.

The desktop game resumes the latest autosave. **Save** and **Load** use a separate manual slot. Starting a new campaign replaces the autosave. The launcher supplies AONICA_SAVES. The default location is %LOCALAPPDATA%/Aonica/ForgeOfCreation/saves. Saves store generator version, seed, settings and campaign state. Keep a backup before changing versions.

## Technology and magic

Open **Technology** and choose a working settlement. Select a discovery to see its parents above and its unlocks and children below. Click any branch to follow it. Search also matches unlock names, so you can look up a soldier or building directly from Research. **Available now** filters by requirements. Check remaining dice before queueing.

- The tribe starts with Fire and two legal discoveries. With Primitive Tools and Agriculture you can build a Field immediately, or research Primitive Excavation and then Canal Irrigation. Every full six rolled on the order adds one success. Research carries across seasons and applies to all towns.
- Choose **Buildings** for local structures. Materials and space are reserved as you work. Cancel a project to return its materials. A completed building starts working next season. Dismantle older structures before placing orders to make room. Materials spent on finished buildings are gone.
- Choose **Soldiers** to recruit a company of 100 from one civilian group. Leave at least one group to run the town. Each company needs six food and two water per season. Raise riding herds with a Pen. Companies support the garrison against adjacent rivals in autumn. Disbanding takes two seasons.
- Your founding patron gives five mana of one nature. **Spells** require mana and a successful roll in a single season. Failed casts release the mana. Build a Shrine to restore mana. Research Spirit Shrines and use **Workshops & rites** to bind more natures. Mana Vessels increase storage for stronger spells.
- Reach a new age by discovering its first technology. Each age beyond Stone adds two Research dice and one Culture die. Every second age adds one die each for Development, Military and Commerce. Study boosts apply to the first research project. Craft boosts apply to the first build or craft in the town.
- After the tenth winter you can continue in sandbox if a town survives. To explore late discoveries sooner, start a new world in a later age. All earlier ages are learned. For example, start in Magitek and research Mana Engines to begin work on Construct Foundries.

See [Extending the technology tree](TECHNOLOGIES.md) for the catalog format.

## Prototype boundaries

The game uses the atlas generator directly. Atlas review shows hidden resources. The game reveals them on scouting. Production bonuses, job changes, local supplies, order costs outside the core expansion sequence and rival expansion use provisional rules. Age bonuses, resource prices, garrison raids and spell effects are provisional. The game models an economy and local defense. Advanced technologies such as Terraforming act through settlement bonuses. Field armies, tactical battles, succession, custom factions and multiplayer remain future work. Earlier campaigns inherit the default discoveries and patron. Keep a backup for use with earlier game versions.

## Build and tests

Use Windows x64, PowerShell 7, .NET SDK 8, .NET Framework 4.8, Edge and its WebView2 runtime. The first build restores the pinned Microsoft WebView2 package from NuGet. Use Node 22 or newer for rules tests. From the repository root run

```powershell
node Planet/test.js
node Game/test.js
node Game/knowledge.test.js
./Game/build.ps1 -Test
```

Development builds write to a fresh temporary directory. Use the [release process](../Release/README.md) to create a numbered download. Test mode uses disposable saves and a local transport for the launcher's installation checks. With Playwright installed, run `node Game/ui.test.js <path-to-staged-Web/index.html>`. For the standalone atlas use `node Planet/review.js` and open Aonica-Atlas.html.
