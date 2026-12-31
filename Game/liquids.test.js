'use strict'
const assert=require('node:assert/strict')
const K=require('./knowledge'),R=require('./rules'),{Z,L}=K,B=Z.B
const {world:w,state:initial}=R.start({})
function setup(levels,blood='plain'){
 const s=structuredClone(initial),t=s.towns[0],hex=t.id
 s.blood=blood
 const c=t.climate[hex]
 c.liquids=levels
 const supply=()=>K.liquids(s,t,hex)
 const at=id=>Z.entries(t).find(e=>e.job?.id===id).at
 function add(id,staff=true){
   if(id==='B_Field'){Z.complete(t,K.projects.Z_Farm,hex+':3:0');assert(Z.move(s,t,null,hex+':3:0'))}
   const spot=Z.target(s,t,K.projects[id])
   Z.complete(t,K.projects[id],spot)
   if(staff)assert(Z.move(s,t,null,spot))
   return spot
 }
 return {s,t,hex,c,supply,at,add}
}
{
 const {s,t,supply,add,at}=setup({water:5,lava:3,arcana:1})
 assert.deepEqual(supply().rows.map(r=>r.level),[5,3,1])
 assert(supply().short)
 assert(Z.move(s,t,null,at('B_Well')))
 const forge=add('B_Lava_Forge'),press=add('B_Runic_Press'),field=add('B_Field')
 const {lines,dry}=supply()
 assert.deepEqual([lines.water.demand,lines.lava.demand,lines.arcana.demand],[8,2,1])
 assert.equal(dry.size,0)
 assert(Z.plant(s,t,field,'star'));assert(supply().dry.has(press));assert(!supply().dry.has(field)) // The camp field now precedes the district press.
 assert(!Z.plant(s,t,field,'ash'))
 const kiln=add('B_Lava_Forge',false)
 assert(supply().dry.has(kiln))
 assert(!supply().dry.has(forge))
 assert.equal(supply().lines.water.left,2)
}
{
 const {s,t,hex,supply,add,at}=setup({water:2,brine:3})
 const works=add('B_Desalination_Plant',false)
 assert.equal(supply().lines.water.level,2)
 assert(Z.move(s,t,null,works))
 assert.equal(supply().lines.water.converted,4)
 assert.equal(supply().lines.brine.conversion,2)
 assert.equal(supply().lines.brine.left,1)
 const second=add('B_Desalination_Plant')
 assert(supply().dry.has(second))
 assert.equal(supply().lines.water.level,6)
 t.damage=works
 assert(!supply().dry.has(second))
 t.damage=null
 assert(!R.queue(w,s,hex,'Z_Expand',[1,0,0,0,0,0],null))
 for(let i=0;i<2;i++){
   s.progress['Z_Expand:'+hex]=3
   assert(R.queue(w,s,hex,'Z_Expand',[2,0,0,0,2,3],works))
   R.settle(w,s)
   assert.equal(supply().lines.water.converted,4*(i+2))
 }
 assert(R.queue(w,s,hex,'Z_Expand',[1,0,0,0,0,0],works));R.undo(s,0)
}
{
 const {s,t,supply,add,at}=setup({water:9})
 const still=add('B_Aether_Still')
 assert(supply().dry.has(still))
 assert.equal(supply().lines.arcana.converted,0)
 assert.equal(supply().lines.water.conversion,0)
 const tap=add('B_Lava_Tap')
 assert.equal(supply().lines.arcana.converted,2)
 assert.equal(supply().lines.lava.conversion,1)
 assert.equal(supply().lines.water.conversion,1)
 assert(Z.move(s,t,tap,null))
 assert.equal(supply().lines.arcana.converted,0)
}
{
 const {s,t,c,supply,add}=setup({lava:4,water:1},'ember')
 c.volcanic=true
 const field=add('B_Field')
 assert(Z.plant(s,t,field,'ash'))
 assert.equal(supply().lines.water.pops,0)
 assert.equal(supply().lines.lava.pops,1.25)
 assert.equal(supply().lines.lava.buildings,1)
 assert.equal(K.stats(s,t).crop,7)
 assert(Z.plant(s,t,field,'grain'))
 assert(supply().dry.has(field))
 assert.equal(K.stats(s,t).crop,undefined)
}
{
 const {s,t,hex,supply}=setup({water:0})
 const other=w.cells[hex].neighbors.find(i=>R.land(w.cells[i]))
 Z.create(w,t,other);s.owned.push(other)
 t.climate[other].liquids={water:100}
 assert(supply().thirsty)
 s.turn=3;R.settle(w,s);assert.equal(t.pop,4)
}
for(const blood of Object.keys(B.peoples)){
 const {state:s}=R.start({},'People',{blood})
 const t=s.towns[0],c=t.climate[t.id]
 assert.deepEqual(R.resume(JSON.parse(JSON.stringify({...s,schema:3}))).state.towns[0],t)
 if(blood==='ember'){
   assert(c.volcanic)
   for(const n of ['Fire','Earth']){
     assert.equal(K.manaInfo(s,n).cap,7)
     assert.equal(K.manaInfo(s,n).rate,1)
   }
 }
 if(blood==='salt')assert(c.coast)
 assert(K.liquidReport(s,t).home.rows.every(l=>Number.isFinite(l.demand)))
}
assert.equal(B.rates({blood:'dry'},{biome:'Hot Desert',heat:90}).water,.56)
console.log('Passed: seven local liquids, capacity limits, two conversion recipes, two upgrades, shortages, nine crops and nine founding Bloods')
