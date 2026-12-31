'use strict'
const A=require('node:assert/strict')
const R=require('./rules'),K=require('./knowledge'),{Z}=K,S=Z.S
const {world:w,state:base}=R.start({}),h=base.owned[0]
const reset=()=>structuredClone(base)
const dice=[0,0,0,0,0,0]
const reload=s=>R.resume(JSON.parse(JSON.stringify(s))).state
function empty(t){
 S.take(t,'food',t.food)
 A.equal(t.food,0)
}
{
 const s=reset(),t=s.towns[0]
 A.equal(Z.idle(t),5)
 A.deepEqual(R.yieldOf(w,s,t),[0,0,0])
 for(const e of Z.entries(t,h).filter(e=>!e.i&&['deposit','landmark'].includes(e.zone.kind))){
   A.equal(e.job.camp,Z.camp(w,e));A.equal(e.job.level,1)
 }
 const outpost=w.cells[h].neighbors.find(i=>R.land(w.cells[i])&&w.cells[i].sites[0]?.category==='Animals')
 s.owned.push(outpost);Z.create(w,t,outpost)
 for(const z of Z.entries(t,outpost).filter(e=>e.job?.id==='bare')){
   A(!Z.move(s,t,null,z.at))
   A(!R.Work.tool(w,s,t,z.at,0,0,'axe'))
   A(!R.queue(w,s,h,'Z_Upgrade',[2,0,0,0,0,0],z.at))
 }
 for(const a of ['food','wood','hunt'])A(!R.legal(w,s,h).includes(a))
 Z.complete(t,K.projects.Z_District,Z.entries(t).find(e=>e.zone.kind==='empty').at)
 const district=Z.freeSpots(s,t).find(e=>e.zone.kind==='district').at
 s.knowledge=Object.keys(K.tech)
 for(const a of ['B_Pasture','B_Field','B_Quarry','B_Forestry_Lodge','Z_Timber','Z_Farm'])A(K.blocked(w,s,t,K.projects[a],district),a)
 Z.complete(t,K.projects.B_Kiln,district)
 A(Z.move(s,t,null,district))
 A.deepEqual(S.produce(w,s,t,K),[])
 const first=outpost+':0:0',hut=Z.buildings(t).find(e=>e.job.id==='B_Hut').at
 A(!R.queue(w,s,h,'Z_Timber',[1,0,0,0,0,0],first))
 A(Z.move(s,t,null,hut))
 A(R.queue(w,s,h,'Z_Hunt',dice,first,1))
 A.deepEqual(reload(s),s)
 R.settle(w,s)
 A.equal(t.food,100);A.equal(t.stone,12);A.equal(t.fibre,10)
 A.equal(Z.get(t,first).job.level,1)
 A(Z.move(s,t,hut,first))
 const yields=()=>Object.fromEntries(S.batches(w,s,t,K,Z.get(t,first)).map(r=>[r.k,r.n*r.grade]))
 const hunted=yields()
 A(hunted.meat&&hunted.hides&&hunted.eggs&&hunted.milk&&hunted.trophies)
 A(R.legal(w,s,h).includes('hunt'))
 A(Z.mode(s,t,first,true));const raised=yields()
 for(const k of ['meat','hides','eggs','milk'])A(raised[k]>hunted[k],k)
 A(!raised.trophies);A(!R.legal(w,s,h).includes('hunt'))
 A.deepEqual(reload(s),s)
 R.settle(w,s);A.equal(t.trophies,0)
 A(Z.mode(s,t,first,false));R.settle(w,s);A(t.trophies>0)
 const bad=structuredClone(s)
 Z.get(bad.towns[0],first).job.camp='Mine'
 A.throws(()=>reload(bad))
}
{
 const s=reset(),t=s.towns[0]
 empty(t)
 S.add(t,'fruit',1,6);A.equal(t.food,6)
 const r=S.take(t,'food',1);A.equal(t.food,5)
 S.give(t,r);A.equal(t.lots.fruit[5],6)
 S.add(t,'fruit',120);S.add(t,'milk',30)
 A.equal(S.plan(S.diet([t]),5,'all').dice,0)
 S.add(t,'eggs',20)
 A.equal(S.plan(S.diet([t]),5,'all').dice,1)
 S.take(t,'fruit',45);A.equal(S.plan(S.diet([t]),5,'all').dice,0)
 const bad=structuredClone(s);bad.towns[0].lots.eggs[0]=-1
 A.throws(()=>reload(bad))
 S.take(t,'fibre',10);S.add(t,'fibre',2,6)
 S.add(t,'metal',1,6);A.equal(t.metal,6)
 A(Z.move(s,t,null,Z.buildings(t).find(e=>e.job.id==='B_Hut').at))
 A(R.queue(w,s,h,'make_rope',dice,undefined,1,2))
 R.settle(w,s)
 A.equal(t.fibre,2);A.deepEqual(reload(s),s)
 A(K.cancel(s,'make_rope:'+h))
 A.deepEqual(t.lots.fibre,[0,0,0,0,0,7])
}
{
 const s=reset(),t=s.towns[0]
 A.equal(R.shelter(s,t).fuel,10)
 for(const e of Z.buildings(t).filter(e=>e.job.id==='B_Hut')){
   A(K.dismantle(w,s,t,e.at))
   A.equal(R.shelter(s,t).fuel,10+4*R.shelter(s,t).exposed)
 }
 A.equal(R.forecast(w,s,t)[2].need,30)
 S.add(t,'fruit',100);S.add(t,'fish',100)
 A(S.setLimit(s,'all'));s.turn=3
 const forecast=R.growthForecast(w,s)
 A.equal(forecast.dice,5)
 const twin=reload(s)
 R.settle(w,s);R.settle(w,twin);A.deepEqual(twin,s)
 A.equal(t.wood,20);A.equal(t.food,0)
 A.equal(s.lastGrowth.rolls.length,5)
 A.equal(t.pop,5+Math.floor(S.sum(s.lastGrowth.rolls)/6))
 A(t.pop>5);A.equal(Z.idle(t),t.pop);A.deepEqual(reload(s),s)
 const full=reset()
 S.grow(full,{dice:5,available:300,needed:300},()=>6)
 A.equal(full.towns[0].pop,10)
}
{
 const s=reset(),t=s.towns[0],b=structuredClone(t)
 t.pop=b.pop=1;b.id++;s.towns.push(b)
 empty(t);empty(b)
 S.add(t,'fruit',40);S.add(b,'grain',40);S.add(b,'milk',40)
 A(S.setLimit(s,'all'))
 const {budget,short}=S.meals(s)
 A.equal(budget.dice,2);A.equal(budget.needed,120);A.equal(short.size,0)
 A.equal(b.food+t.food,0)
 S.grow(s,budget,()=>3)
 A.deepEqual(s.lastGrowth.rolls,[3,3]);A.equal(s.lastGrowth.births,1)
 A.equal(t.pop+b.pop,3)
 S.add(t,'milk',59);A.equal(S.meals(s).short.size,1)
}
console.log('Passed bare sites, camp placement and tools, husbandry, tiered refunds, national diets, mixed-town dice, housing, fuel, save replay')
