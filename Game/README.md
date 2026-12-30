# The First Tribe

Open **Aonica Launcher** from Start. Choose **Install game** once, then **Play Aonica**. Use **Settings** in the launcher to manage game and launcher updates. Requires Windows with .NET Framework 4.8 and [Microsoft Edge WebView2 Runtime](https://developer.microsoft.com/microsoft-edge/webview2/).

## First season

1. Choose a seed or keep Shanixheim. Found the tribe. Your capital starts with five pops and one winter of provisions.
2. Click a neighboring land hex and choose **Map orders**. Queue **Extend border**. Add Leadership dice to speed it up. Commit the season. Each full six rolled across an order earns one success.
3. Continue until the border is complete, then **Claim land** and **Found settlement** on that hex. Progress on these three orders carries between seasons. The new settlement takes one pop and provisions from the capital.
4. Check each town using its button below the goal. Open **Manage zones** to transfer a pop between workplaces. Supplement production with orders for food or wood. Each winter costs 20 food and normally 2 wood per pop. Check local liquid supply before winter. A shortfall costs a pop.
5. Keep two or more towns occupied and fully supplied at the end of winter ten. Losing the last pop ends the campaign.

Drag to pan and scroll to zoom. Question marks can be scouted. Click the capital button to return. Rivals claim land over time. Orders can be undone until commitment. A feast grants an extra Development die next season.

The desktop game resumes the latest autosave. **Save** and **Load** use a separate manual slot. Starting a new campaign replaces the autosave. The launcher supplies AONICA_SAVES. The default location is %LOCALAPPDATA%/Aonica/ForgeOfCreation/saves. Saves store generator version, seed, settings and campaign state. Keep a backup before changing versions.

## Land and labour

Click any hex for a survey, including physical features, deposits, the local liquid mix, workplaces, staffing and orders. On your own land the overview also shows military companies and town stores. Rival rosters are unknown. Use **Map orders** to return to the action panel or **Manage zones** to reopen the cell. Each hex has ten zones. Each deposit or landmark comes with one gathering spot and two building slots. A district built on open land creates three building slots. Buildings and gathering spots share the same limit. Use the hex selector to move between claims.

- **Gather.** Select a deposit or landmark. Use **Transfer** to move a pop from an existing job, or **+** and **−** for idle pops. Each gathering spot supports two pops. Each deposit adds its named resource to **Harvest stores** and gives the displayed economic benefit. Landmarks give their displayed benefit. Stockpile recipes and depletion are outside this prototype.
- **Improve.** Queue an upgrade at a natural spot and commit the season. Improvements raise output through level three. Continue the same order if you need more successes. The first payment reserves the materials. Cancel to recover them.
- **Build.** Choose **Build here** at an open slot, or establish a district first. Pick a structure in the technology tree and check its destination. Orders with the same project type share a single active location per town. Progress stays with that location. New buildings open next season. Use **Transfer** to staff production buildings. Passive buildings show their staffing bonus. The starting lodge and timber yard can employ multiple pops. The village well employs one.
- **Expand.** The nearest town supplies pops for a new claim and receives production. Finish local construction and leave four slots available for a new town. Founding keeps existing structures and gathering levels. Visiting pops return to their town and the new residents staff their own workplaces.

For a quick trial on the default map, select your capital, open **Manage zones**, choose **Grain Crops** and transfer a pop from the foragers’ lodge. The seasonal food forecast updates immediately.

## Blood, fields and liquid supply

One pop represents about 100 people. Your founding Blood sets the traits of your people. The starting site favors their habitat when one is available. The settlement and all its colonies share that Blood. Individual pop histories and mixed populations remain future work.

Every hex has its own renewable supply of **water, lava, arcana, brine, oil, sap and acid**. The meter shows demand divided by available supply. A pop counts once on the hex where it works. Idle pops and soldiers count at home. No pop must draw water for the natural supply to work. A staffed well adds three water. Upgrade a source or a staffed supply building for more capacity. Different liquids cannot substitute for one another.

- **Priority.** The hex supplies pops, then soldiers, then staffed conversion buildings, then other buildings in zone and slot order. Converters must have all inputs. Converted output can supply local demand but cannot feed another converter in that season. A shortage pauses affected buildings. A shortage affecting civilians in winter costs a pop.
- **Conversion.** A staffed Desalination Plant uses two brine to provide four water. An Aether Still consumes one water and one lava to provide two arcana. An unstaffed converter consumes nothing.
- **Fields.** A field takes one building slot. Grain uses two water, millet one, paddy rice three and Starbloom one arcana. Volcanic ground supports Embergrain for one lava and a coast supports Salt reed for one brine. Choose the crop in the field slot and assign a pop to produce food.
- **Volcanic start.** Choose **Cinderborn**. On volcanic soil each pop needs a quarter level of lava and no water. A Lava Forge uses two lava. Build and staff a Lava Tap if supplies run short. A staffed forge adds eight construction successes when supplied.

Liquid costs, crop yields, terrain bonuses and starting Blood choices are playtest values. Named deposit harvests accumulate separately from liquid capacity.

## Technology and magic

Open **Technology** and choose a working settlement. Select a discovery to see its parents above and its unlocks and children below. Click any branch to follow it. Search also matches unlock names, so you can look up a soldier or building directly from Research. **Available now** filters by requirements. Check remaining dice before queueing.

- The tribe starts with Fire and two legal discoveries. With Primitive Tools and Agriculture you can build a Field immediately, or research Primitive Excavation and then Canal Irrigation. Every full six rolled on the order adds one success. Research carries across seasons and applies to all towns.
- Choose **Buildings** for local structures. Materials and space are reserved as you work. Cancel a project to return its materials. A completed building starts working next season. Dismantle older structures before placing orders to make room. Materials spent on finished buildings are gone.
- Choose **Soldiers** to recruit a company of 100 from one civilian pop. Leave at least one pop to run the town. Each company needs six food per season and the liquid demand of one pop at its station. Raise riding herds with a Pen. Companies support the garrison against adjacent rivals in autumn. Disbanding takes two seasons.
- Your founding patron gives five mana of one nature. **Spells** require mana and a successful roll in a single season. Failed casts release the mana. Build and staff a Shrine to restore mana. Research Spirit Shrines and use **Workshops & rites** to bind more natures. Mana Vessels increase storage for stronger spells.
- Reach a new age by discovering its first technology. Each age beyond Stone adds two Research dice and one Culture die. Every second age adds one die each for Development, Military and Commerce. Study boosts apply to the first research project. Craft boosts apply to the first build or craft in the town.
- After the tenth winter you can continue in sandbox if a town survives. To explore late discoveries sooner, start a new world in a later age. All earlier ages are learned. For example, start in Magitek and research Mana Engines to begin work on Construct Foundries.

See [Extending the technology tree](TECHNOLOGIES.md) for the catalog format.

## Prototype boundaries

The game uses the atlas generator directly. Atlas review shows hidden resources. Click a cell to inspect its deposits. Scouting determines where the tribe can act. Production bonuses, job changes, local supplies, order costs outside the core expansion sequence and rival expansion use provisional rules. Age bonuses, resource prices, garrison raids and spell effects are provisional. The game models an economy and local defense. Advanced technologies such as Terraforming act through settlement bonuses. Field armies, tactical battles, succession, custom factions and multiplayer remain future work. Start a fresh campaign to try the new zone rules. Compatibility with older saves is not guaranteed.

## Build and tests

Use Windows x64, PowerShell 7, .NET SDK 8, .NET Framework 4.8, Edge and its WebView2 runtime. The first build restores the pinned Microsoft WebView2 package from NuGet. Use Node 22 or newer for rules tests. From the repository root run

```powershell
node Planet/test.js
node Game/test.js
node Game/knowledge.test.js
node Game/zones.test.js
node Game/liquids.test.js
./Game/build.ps1 -Test
```

Development builds write to a fresh temporary directory. Use the [release process](../Release/README.md) to create a numbered download. Test mode uses disposable saves and a local transport for the launcher's installation checks. With Playwright installed, run `node Game/ui.test.js <path-to-staged-Web/index.html>`. For the standalone atlas use `node Planet/review.js` and open Aonica-Atlas.html.
