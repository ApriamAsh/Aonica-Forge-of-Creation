'use strict'
// Founding IDs are saved in campaigns. Keep this table in Polity.titles order.
// A blessing turns a percentage of one activity into a resource. Active gifts
// share a vocabulary with the resolver so previews show the actual amounts.
const Gifts=(()=>{
 const local=(effects,seasons=1)=>({effects,seasons,all:false})
 const realm=(effects,seasons=1)=>({effects,seasons,all:true})
 const gift=(name,basis,reward,miracle,m,power,d)=>({
    blessing:{name,basis,reward},miracle:{name:miracle,...m},divine:{name:power,...d}
 })
 return [
 // Water
 gift('Reed beds','fishing','food','River in bloom',local({food:20,water:2}),'Open the Floodgates',realm({field:40,water:5})),
 gift('Ferryman’s due','water','rope','Crossing at dusk',local({rope:5,commerce:1}),'Road of Boats',realm({rope:8,food:12,commerce:1})),
 gift('Cool seep','water','food','Cup of springs',local({water:10}),'The Deep Well',local({spring:5})),
 gift('Shell guard','water','defense','Safe harbour',local({heal:5,ward:1}),'The Returning Tide',realm({heal:12,defense:6,veil:1})),
 // Earth
 gift('Vein sense','mining','stone','Whisper of ore',local({prospect:1,stone:6}),'The Mountain Opens',realm({prospect:6,stone:20,craft:2})),
 gift('Bonded stone','walls','defense','Hold the hearth',local({ward:1,defense:3}),'Walls of the First City',realm({ward:1,defense:5},3)),
 gift('Pack roads','roads','rope','Fleet caravan',local({commerce:2,food:8}),'The King’s Highway',realm({repair:1,rope:6,development:1},2)),
 gift('Deep loam','fields','food','Mend the furrow',local({food:30}),'Second Harvest',local({field:60,food:25})),
 // Life
 gift('Orchard song','trees','food','Winter fruit',local({food:20,fibre:4}),'Spring Without End',local({food:20,water:4},4)),
 gift('White pasture','herds','food','Fodder in plenty',local({food:18,mount:1}),'The Great Calving',realm({mount:2,food:30})),
 gift('Care of kin','people','heal','Warm hands',local({heal:10,food:6}),'House of Mercy',local({heal:100,defense:4,water:3},3)),
 gift('Root network','forage','fibre','Grotto feast',local({food:10,fibre:10}),'The Lower Garden',local({garden:8,fibre:12})),
 // Fire
 gift('Lasting embers','timber','wood','Bank the coals',local({wood:10,craft:1}),'Fire Beneath the City',local({heat:40,craft:2},4)),
 gift('Spear flame','arms','defense','Reforge',local({spear:2,heal:3}),'Arsenal of Embers',local({spear:6,heal:20,defense:10,military:2})),
 gift('Glazed brick','mining','craft','Quick kiln',local({stone:5,craft:3}),'City of Fired Earth',local({food:100,ward:1})),
 gift('Sand mantle','heat','defense','Evening shade',local({water:6,defense:2}),'Road Across the Sun',realm({water:4,military:1,defense:3},2)),
 // Light
 gift('Archer’s mark','scouts','defense','Farwatch',local({sight:4,military:1}),'Sky of Glass',local({radius:4,defense:8},2)),
 gift('Tablet light','scholars','study','Lamp of learning',local({study:3}),'The Lost Library',local({study:12,research:2},3)),
 gift('Peace dividend','roads','food','White pennant',local({truce:2,commerce:1}),'Open Council',local({truce:8,culture:2,commerce:2})),
 gift('Capital bells','capital','defense','Bell of concord',local({leadership:2}),'Day of Redress',local({council:2})),
 // Dark
 gift('Unseen step','scouts','rope','Cloak of dusk',local({veil:1,sight:3}),'The Unseen Host',realm({veil:1,defense:7},2)),
 gift('Votive smoke','holy','mana','Ancestor’s hand',local({leadership:1,culture:1}),'Council of Ancestors',local({leadership:2},4)),
 gift('Frost watch','cold','defense','Snowfire',local({wood:10,heat:10}),'The Still Winter',realm({heat:1000},4)),
 gift('Cave echoes','mining','defense','Echo sounding',local({sight:2,prospect:3}),'The Hollow Road',realm({stone:10,sight:8,development:2})),
 // Arcana
 gift('Prismatic current','wells','mana','Split the light',local({confluence:3,study:1}),'Great Confluence',local({confluence:12,culture:3})),
 gift('Shorter paths','holy','rope','Thread delivery',local({wood:5,stone:5,fibre:5}),'Fold the World',realm({military:2,food:20,ward:1})),
 gift('Silken quill','weaving','fibre','Mirror rune',local({craft:1,study:2}),'The Speaking Loom',local({craft:8,study:8,fibre:16})),
 gift('Celestial bearings','scouts','study','Falling star',local({sight:8}),'The Star Atlas',local({radius:5,prospect:12})),
 // Anarcana
 gift('Chain breaker','wells','defense','Cut the tether',local({repair:1,defense:4}),'Unbinding',realm({repair:1,ward:1,mana:4},2)),
 gift('Mirror sight','scouts','mana','Unmask',local({radius:2,prospect:1}),'The Unmasked Plain',realm({radius:3,prospect:5,military:1})),
 gift('Gate watch','holy','defense','Bar the gate',local({defense:7}),'The Last Lock',realm({truce:4,ward:1,defense:8},2)),
 gift('Empty vessel','people','mana','Still the pool',local({mana:5,culture:1}),'Quiet Sanctuary',local({confluence:8,ward:1},2)),
 // Later patrons, paired in the same eight natures
 gift('Cloud orchard','fields','fibre','Silver drizzle',local({water:3,field:8}),'The Long Monsoon',realm({water:6,field:10},3)),
 gift('Tide tax','fishing','stone','Beachcomber',local({stone:8,rope:4}),'Judgment of the Tides',realm({stone:14,water:3,commerce:2})),
 gift('Crystal seam','mining','study','Geode of memory',local({stone:7,study:2}),'Mountain of Memories',local({stone:40,study:12,prospect:8})),
 gift('Marked stones','walls','stone','Set the cairn',local({stone:10,ward:1}),'First Rampart',realm({stone:15,defense:6,repair:1})),
 gift('Golden seed','fields','mana','Sun basket',local({field:12,food:8}),'Thousandfold Sowing',realm({garden:4,field:24})),
 gift('Moss trail','trees','wood','Soft road',local({wood:8,fibre:5,heal:3}),'The Green Roads',realm({wood:8,heal:5,food:10},3)),
 gift('Ash mulch','heat','food','Cinder grain',local({field:10,food:12,heat:5}),'Orchard of Flame',realm({field:20,food:8,heat:12},2)),
 gift('Basalt tools','heat','craft','Lava hammer',local({spear:1,craft:3}),'Heart of the Caldera',local({craft:5,stone:8,spear:2},3)),
 gift('First flight','people','study','Daybreak',local({sight:3,research:1}),'A Dawn Without End',realm({sight:5,study:4,culture:1},2)),
 gift('Signal fires','timber','defense','Raise the beacon',local({sight:3,defense:5}),'Chain of Suns',realm({sight:6,defense:6,wood:10},2)),
 gift('Night silk','weaving','mana','Moth veil',local({veil:1,fibre:8}),'Starless Court',local({veil:1,culture:2,leadership:1},3)),
 gift('Name keeper','holy','study','Recalled name',local({study:2,culture:1}),'Tapestry of Names',local({study:5,leadership:1,heal:8},3)),
 gift('Spellglass','wells','study','Bright refraction',local({mana:4,prospect:2}),'The Glass Sea',realm({confluence:4,water:5,study:3})),
 gift('Etched plans','scholars','craft','Dream blueprint',local({development:1,craft:2}),'Palace of Dreams',local({craft:6,development:2,wood:12},2)),
 gift('Silent ranks','arms','heal','Hushed march',local({military:1,veil:1,food:8}),'The Silent March',realm({military:1,heal:8,veil:1},3)),
 gift('Truth in dust','roads','study','Break the bond',local({truce:3,leadership:1}),'End of False Oaths',local({truce:10,council:1,confluence:5}))
 ]
})()
if(typeof module!=='undefined')module.exports=Gifts
