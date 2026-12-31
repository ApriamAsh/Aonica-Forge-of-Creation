'use strict'
const assert=require('node:assert/strict')
const R=require('./rules'),K=require('./knowledge'),Z=K.Z,S=Z.S
const atlas=require('../Planet/planet')
// Duplicate lodges, no useful byproducts at start, and an already varied village.
for(const [seed,added] of [['Dry',2],['Shanixheim',1],['Ice',0]]){
 const {world:w,state:s}=R.start({seed})
 const t=s.towns[0],hex=t.id,c=w.cells[hex],original=atlas.generate(s.settings).cells[hex]
 assert.equal(Z.idle(t),5)
 assert.equal(s.growth,0)
 assert(!s.knowledge.includes('S07'))
 assert.deepEqual(c.sites,original.sites.map(site=>({...site,quality:Math.min(30,site.quality)})))
 assert.equal(c.zones.filter(z=>z.food).length,added)
 original.zones.forEach((zone,i)=>{if(zone.kind!=='empty')assert.deepEqual(c.zones[i],zone)})
 const foods=new Set()
 for(const e of Z.entries(t,hex)){
   if(!e.job?.camp)continue
   const row=S.batches(w,s,t,K,e,1)[0]
   if(!S.isFood(row?.k)||foods.has(row.k))continue
   assert(Z.move(s,t,null,e.at))
   foods.add(row.k)
   if(foods.size===3)break
 }
 assert.equal(foods.size,3)
 assert(S.setLimit(s,1))
 const forecast=R.growthForecast(w,s)
 assert.equal(forecast.dice,1)
 assert.equal(forecast.needed,140)
 const reload=R.resume(JSON.parse(JSON.stringify({...s,schema:3})))
 assert.deepEqual(reload.world.cells[hex].zones,c.zones)
 for(let i=0;i<4;i++)R.settle(reload.world,reload.state)
 assert.equal(reload.state.lastGrowth.rolls.length,1)
 assert.deepEqual(Object.values(reload.state.lastGrowth.use).filter(Boolean),[20,20,20])
 console.log(seed,[...foods].join(', '),'→ 1 winter die')
}
