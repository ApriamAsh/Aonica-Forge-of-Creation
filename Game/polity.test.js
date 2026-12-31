'use strict'
const assert=require('node:assert/strict')
const R=require('./rules'),K=require('./knowledge'),P=K.P,Z=K.Z
const {world:w,state:base}=R.start({},'Janas',{era:7,patron:38})
const copy=()=>structuredClone(base)
const reload=s=>R.resume(structuredClone({...s,schema:3})).state
assert.equal(K.patrons.length,48)
assert.equal(new Set(P.titles).size,48)
assert.equal(P.offerings.length,48)
for(const n of K.natures)assert.equal(K.patrons.filter((_,i)=>K.natures[P.natureIndex(i)]===n).length,6)
assert.equal(base.nature,'Fire')
assert.equal(K.patrons[38],'Vara Ashbloom')
for(const nation of [base,...base.rivals]){
  assert.deepEqual(nation.factions.map(f=>P.spheres[f.sphere]),R.pools.slice(0,5))
  for(const f of nation.factions)assert.notEqual(f.good,f.bad)
}
assert.equal(new Set([base,...base.rivals].flatMap(x=>x.factions.map(f=>f.name))).size,15)
assert.deepEqual(reload(base).factions,base.factions)
const older=copy()
delete older.factions;delete older.spirits;delete older.candidates
for(const r of older.rivals)delete r.factions
assert.deepEqual(reload(older).spirits,base.spirits)
const wrong=copy()
wrong.factions[0].sphere=1
assert.throws(()=>reload(wrong),/council/)
const names=copy()
names.factions[1].name=names.factions[0].name
assert.throws(()=>reload(names),/council/)
const mandate=copy(),f=mandate.factions[4],home=mandate.towns[0].id
f.good=0;f.bad=1;f.mood=0;f.done=P.request(mandate,f)-1
assert.equal(P.bonus(mandate,'food'),2)
assert.equal(P.bonus(mandate,'wood'),-2)
const commerce=R.available(mandate)[4]
Z.complete(mandate.towns[0],K.projects.Z_Hunt,home+':0:0')
assert(Z.move(mandate,mandate.towns[0],null,home+':0:0'))
assert(R.queue(w,mandate,home,'food',[0,0,0,0,1,0]))
assert.equal(P.mission(mandate,f).count,1)
R.undo(mandate,0)
assert.equal(P.mission(mandate,f).count,0)
assert(R.queue(w,mandate,home,'food',[0,0,0,0,1,0]))
R.settle(w,mandate)
assert(mandate.log.some(line=>line.includes(f.name+' +2')))
assert.equal(R.available(mandate)[4],commerce+1)
R.settle(w,mandate)
assert.equal(R.available(mandate)[4],commerce)
assert.equal(new Set([0,4,8,12].map(turn=>P.mission({...mandate,turn},f).text)).size,4)
const s=copy(),t=s.towns[0],a=s.spirits.Fire
const dice=()=>R.available(s).map((v,i)=>i===2?v:0)
const queue=verb=>R.queue(w,s,home,verb+'_Fire',dice())
const settle=()=>{R.settle(w,s);assert(!s.end)}
assert(!queue('ascend'))
assert(!queue('consecrate'))
t.food=6000;t.wood=2000
for(let i=0;i<4;i++){
  const stock=t.food
  assert(P.offer(s,K,'Fire',t))
  assert(!P.offer(s,K,'Fire',t))
  assert.equal(t.food,stock-4)
  assert(queue('worship'))
  assert(!queue('worship'))
  settle()
}
assert.equal(a.stage,1)
assert(a.ask&&!a.ask.prayers)
assert(!P.offer(s,K,'Fire',t,true))
a.ask.accepted=true
assert(P.offer(s,K,'Fire',t,true))
assert(!P.offer(s,K,'Fire',t,true))
const neighbour=w.cells[home].neighbors.find(h=>R.land(w.cells[h]))
s.owned.push(neighbour);Z.create(w,t,neighbour)
function build(hex,kind){
 const district=()=>Z.entries(t,hex).find(e=>e.zone.kind==='district'&&!e.job)
 if(!district())Z.complete(t,K.projects.Z_District,Z.entries(t,hex).find(e=>e.zone.kind==='empty').at)
 const spot=district()
 Z.complete(t,K.projects[kind],spot.at)
 assert(Z.move(s,t,null,spot.at))
}
build(home,'B_Shrine')
build(neighbour,'B_Shrine')
build(home,'B_Temple')
assert.deepEqual(P.sites(s,K,a),{home:true,count:2,temple:true})
for(let i=0;i<55&&a.stage<4;i++){
  if(s.turn%4===0&&a.ask&&!a.ask.accepted){
    a.ask.accepted=true
    if(!a.ask.prayers)assert(P.offer(s,K,'Fire',t,true))
  }
  P.offer(s,K,'Fire',t)
  if(a.ask?.prayers&&a.ask.paid<a.ask.amount)assert(queue('worship'))
  else if(!queue('ascend')&&!queue('consecrate'))assert(queue('worship'))
  const restored=reload(s)
  assert.deepEqual(restored.orders,s.orders)
  const stage=a.stage
  settle()
  assert(a.stage-stage<=1)
}
assert.equal(a.stage,4)
assert.equal(a.growth,80)
assert(a.fulfilled>=3)
assert.equal(P.manaBonus(a),5)
assert(!queue('ascend'))
assert.deepEqual(reload(s).spirits,s.spirits)
const broken=copy(),sp=broken.spirits.Fire
Object.assign(sp,{stage:1,growth:9,favor:4,ask:{accepted:true,amount:8,paid:0,prayers:false}})
broken.turn=3
R.settle(w,broken)
assert.equal(sp.favor,2);assert.equal(sp.wrath,2);assert.equal(P.manaBonus(sp),0)
console.log('Passed distinct councils, dice modifiers, yearly mandates, prior saves, 48 patrons, vows, wrath, five-stage ascension and reload')
