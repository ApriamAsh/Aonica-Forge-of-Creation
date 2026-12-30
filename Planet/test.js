const assert=require('node:assert/strict')
const {generate,biome,pick,deposits}=require('./planet')
const {categories,types,features}=require('./tables')
assert.equal(Object.keys(categories).length,16)
for(const [name,row] of Object.entries(categories)){
  assert.equal(features[name].length,2)
  for(let i=1;i<=100;i++){
    const cat=pick(row,i)
    assert(types[cat])
    assert.equal(cat==='Anomaly',i===100)
    for(let d=1;d<=100;d++) assert(pick(types[cat],d))
  }
}
assert.equal(pick(categories.Grasslands,67),'Crops')
assert.equal(pick(categories.Mountains,67),'Minerals')
assert.equal(pick(types.Minerals,12),'Iron')
const retry=deposits(0,'Grasslands',(_,s,p,r)=>p===2?.665:p===3?(r?.905:.895):0)
assert.deepEqual(retry.sites[0].draws,[90,91])
assert.equal(retry.sites[0].type,'Spice Crop')
for(const [h,m,b] of [[8,20,'Glacier'],[9,20,'Tundra'],[20,40,'Tundra'],[21,40,'Taiga'],
[40,39,'Steppes'],[41,40,'Grasslands'],[69,19,'Cold Desert'],[70,19,'Hot Desert'],
[70,20,'Savannah'],[70,50,'Tropical Seasonal Jungle'],[70,75,'Tropical Jungle'],
[50,60,'Temperate Deciduous Forest'],[50,80,'Temperate Rainforest']])assert.equal(biome(h,m,30,false,false),b)
assert.equal(biome(8,70,25,true,true),'Glacier')
assert.equal(biome(9,70,25,true,true),'Mountains')
assert.equal(biome(55,74,25,false,true),'Wetlands')
const seen=new Set()
let total=0
for(const size of ['Small','Standard','Large'])for(const i of [0,1,2]){
  const opts={size,seed:'world'+i,sea:[45,60,75][i],climate:[12,0,-12][i],wetness:[-15,0,15][i],relief:[8,15,25][i]}
  const p=generate(opts),{width:w,height:h,cells}=p
  assert.equal(JSON.stringify(p),JSON.stringify(generate(opts)))
  assert.equal(cells.filter(c=>c.biome==='Ocean').length,w*h*opts.sea/100)
  assert(cells[0].neighbors.includes(w-1))
  for(const c of cells.slice().reverse()){
    total++; seen.add(c.biome)
    assert.equal(c.neighbors.length,c.r===0||c.r===h-1?4:6)
    for(const n of c.neighbors)assert(cells[n].neighbors.includes(c.id))
    assert(c.sites.length>=1&&c.sites.length<=6)
    assert(Number.isInteger(c.liquids.water)&&c.liquids.water>=0&&c.liquids.water<=10)
    if(c.volcanic)assert(c.liquids.lava>=3)
    for(const n of Object.values(c.liquids))assert(Number.isInteger(n)&&n>=0)
    assert.equal(c.space,10);assert.equal(c.zones.length,10)
    assert.equal(c.zones.filter(z=>z.kind==='empty').length,10-c.sites.length-Number(!!c.feature))
    assert.deepEqual(c.zones.filter(z=>z.kind==='deposit').map(z=>z.name),c.sites.map(x=>x.type))
    assert.equal(c.zones.find(z=>z.kind==='landmark')?.name||null,c.feature)
    let x=c,steps=0
    while(x.outlet!==null){
      assert(x.neighbors.includes(x.outlet))
      assert(cells[x.outlet].surface<=x.surface)
      x=cells[x.outlet];assert(++steps<cells.length)
    }
    assert.equal(x.biome,'Ocean')
  }
  for(const [a,b] of p.rivers){
    assert(a<b&&cells[a].neighbors.includes(b))
    const source=cells[a].outlet===b?cells[a]:cells[b]
    assert(source.flow>=18)
  }
}
assert.notEqual(generate({seed:'A'}).cells[0].sites[0].quality,generate({seed:'B'}).cells[0].sites[0].quality)
console.log('Passed: 9 planets,',total,'hexes,',seen.size,'biomes, 1600 category rolls, replay and drainage')
