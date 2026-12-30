'use strict'
const A=require('node:assert/strict')
const R=require('./rules'),K=require('./knowledge'),W=R.W,B=W.B
const copy=structuredClone
const {world:w,state:base}=R.start({})
const home=base.owned[0],rival=base.rivals[0].lands[0]
const road=W.route(w,home,h=>h===rival)
const water=w.cells[home].neighbors.find(h=>!R.land(w.cells[h]))
const reload=s=>R.resume(copy({...s,schema:3})).state
const armyDice=[0,2,0,0,0,3]
const single=[0,1,0,0,0,0]
const unit=(id,type='U_Infantry')=>{
 const p=K.projects[type]
 return {id,type,power:p.power,max:p.hp,hp:p.hp,training:0,returning:0,missed:0}
}
A.equal(road.length,9)
A.equal(new Set(base.rivals.flatMap(r=>r.lands)).size,2)
const before=copy(base)
for(const k of ['nextArmy','armies','nextGuard','losses','hospital','reports'])delete before[k]
for(const r of before.rivals)for(const k of ['war','forts','truce','peace','prisoners','captives','routed'])delete r[k]
A.deepEqual(reload(before),reload(base))
// Published slinger example, simultaneous losses and mounted counter limit.
const duel=B.resolve([unit(1),unit(2)],[unit(3,'U_Slingers')],[2,0,0],[0,1,0])
A.deepEqual([duel.dealt,duel.taken,duel.us.live[0].hp,duel.them.fallen],[12,4,6,1])
A(duel.win)
const tie=B.resolve([unit(1)],[unit(2)],[3,0,0],[3,0,0])
A(tie.us.rout&&tie.them.rout&&!tie.win&&!tie.loss)
const spears=[unit(1),unit(2),unit(3)]
A.equal(B.ranks(spears,[unit(4,'U_Mounted_Archers')])[0].counters,2)
A.equal(B.ranks(spears,[unit(4,'U_Slingers')])[0].power,10)
A.equal(B.ranks([unit(1,'U_Slingers')],[unit(2,'U_Copper_Axemen')])[1].power,2)
for(const p of K.list.filter(x=>x.kind==='U'))A([0,1,2].includes(B.group(unit(1,p.id))))
const hurt=B.resolve([unit(1,'U_Copper_Axemen')],[unit(2),unit(1,'U_Slingers')],[1,0,0],[0,0,0])
// The spear counters the axemen. The 3 remaining damage splits 2 to the
// lower-ID slinger and 1 to the infantry.
A.equal(hurt.dealt,3)
A.deepEqual(hurt.them.live.map(c=>c.hp),[4,9])
// Real recruitment and two companies, with formation reservations and undo.
const s=copy(base),t=s.towns[0]
for(let i=0;i<2;i++){
 A(R.queue(w,s,home,'U_Militia',armyDice));R.settle(w,s)
}
A.equal(t.pop,3);A.equal(t.companies.length,2)
const muster={name:'1st river guard',units:[1,2]}
for(const units of [[],[1,1],[9],[null]])A(!R.queue(w,s,home,'deploy',armyDice,{...muster,units}))
t.companies[1].training=1
A(!R.queue(w,s,home,'deploy',armyDice,muster))
t.companies[1].training=0
A(R.queue(w,s,home,'deploy',single,muster));A(!K.disband(s,t,t.companies[0]))
A(!R.queue(w,s,home,'deploy',single,muster))
A.deepEqual(reload(s).orders,s.orders)
R.undo(s,0)
A(R.queue(w,s,home,'deploy',single,muster));R.settle(w,s)
A(t.muster);A.equal(s.armies.length,0);A.equal(t.companies.length,2)
A(!R.queue(w,s,home,'deploy',single,{name:'swap',units:[1]}))
A(W.cancelMuster(s,t))
A(R.queue(w,s,home,'deploy',armyDice,muster))
s.rng=78
R.settle(w,s)
A.equal(s.armies.length,1);A.equal(t.companies.length,0)
A.equal(new Set(s.armies[0].companies.map(c=>c.id)).size,2)
const a=s.armies[0],order={army:a.id}
A(!R.queue(w,s,water,'march',armyDice,order))
A(!R.queue(w,s,road[2],'march',armyDice,order))
A(!R.queue(w,s,road[1],'march',[1,0,0,0,0,0],order))
A(R.queue(w,s,road[1],'march',single,order))
A(!R.queue(w,s,road[1],'march',single,order))
A(!W.garrison(s,a))
const old=reload(s)
R.settle(w,old);R.settle(w,s);A.deepEqual(old,reload(s))
const split=copy(s),first=split.armies[0]
split.armies.push({...copy(first),id:split.nextArmy++,companies:[first.companies.pop()]})
A(W.combine(split,first,split.armies[1]));A.equal(first.companies.length,2)
first.hex=home
A(W.garrison(split,first));A.equal(split.armies.length,0)
A.deepEqual(split.towns[0].companies.map(c=>c.id),[1,2])
A(!W.garrison(split,first))
const dup=copy(s);dup.towns[0].companies.push(dup.armies[0].companies[0]);A.throws(()=>reload(dup),/military/)
// A round trip through carried supplies, hunger and healing at home.
const out=copy(s),oa=out.armies[0],company=oa.companies[0]
company.packs=2;oa.hex=road[1]
for(let i=0;i<4;i++){out.towns[0].food=0;W.resolve(w,out,()=>6)}
A.equal(company.missed,2);A.equal(company.hp,company.max-2);A.equal(B.power(company),1)
out.towns[0].food=300;oa.hex=home;W.resolve(w,out,()=>6)
A.equal(company.hp,company.max);A.equal(company.missed,0)
// The Leybound can carry Arcana from home. Two armies cannot spend the
// same liquid capacity, and water cannot replace missing Arcana.
const supply=copy(s)
supply.blood='ley'
const depot=supply.towns[0],patrol=supply.armies[0]
depot.food=500
patrol.hex=road[1]
depot.climate[home].liquids.arcana=depot.pop*.25+.5
const patrol2={...patrol,id:supply.nextArmy++,companies:[patrol.companies.pop()]}
supply.armies.push(patrol2)
for(const a of supply.armies)a.companies[0].packs=0
W.resolve(w,supply,()=>6)
A(!patrol.companies[0].missed)
A.equal(patrol2.companies[0].missed,1)
// Use a late-game company against an actual rival capital. Stage the attack
// across two turns and preserve its reservation and target through reload.
const x=copy(base),r=x.rivals[0],companyId=x.nextCompany++
x.towns[0].food=800
x.armies.push({name:'The Dawn',id:x.nextArmy++,hex:road.at(-2),prep:null,
  companies:[{...unit(companyId,'U_Walking_Citadel'),packs:2,home}]})
x.known=[...new Set([...x.known,...road])]
const assault={army:1,declare:true,split:[1,3,1,0,0]}
A(!R.queue(w,x,rival,'march',armyDice,{army:1}))
A(!R.queue(w,x,rival,'assault',armyDice,{...assault,declare:false}))
A(!R.queue(w,x,rival,'assault',armyDice,{...assault,split:[1,3,0,1,0]}))
A(!R.queue(w,x,rival,'assault',armyDice,{...assault,split:[1,3,5,0,0]}))
A(R.queue(w,x,rival,'assault',armyDice,assault))
A(!r.war);R.undo(x,0);A(!r.war)
A(R.queue(w,x,rival,'assault',armyDice,{...assault,split:[2,3,0,0,0]}))
W.resolve(w,x,()=>6);x.orders=[]
A(r.war);A.equal(x.armies[0].hex,road.at(-2))
A.equal(x.armies[0].prep.assault,3)
const y=reload(x),yr=y.rivals[0]
A(R.queue(w,y,rival,'assault',armyDice,{army:1,split:[0,0,5,0,0]}))
const check=reload(y);R.settle(w,y);R.settle(w,check);A.deepEqual(y,check)
A.equal(y.armies[0].hex,rival);A.equal(y.reports[0].verdict,'Victory · occupied')
A(!y.owned.includes(rival));A(yr.lands.includes(rival));A(yr.routed)
A.equal(yr.captives,100);A.equal(yr.forts[rival].length,0)
A.deepEqual(W.held(y,yr),[rival])
const bad=copy(y);bad.armies[0].companies[0].packs=9;A.throws(()=>reload(bad),/military/)
for(let i=0;i<6&&yr.war;i++){
 A(R.queue(w,y,rival,'peace',[0,0,2,0,2,3],{}))
 R.settle(w,y)
}
A(!yr.war);A.equal(yr.truce-y.turn,4);A(!yr.captives)
A.equal(y.armies[0].hex,home)
y.armies[0].hex=road.at(-2)
A(!R.queue(w,y,rival,'assault',armyDice,assault))
A.deepEqual(reload(y),y)
console.log('Passed recruitment, reservations, army movement, rations, battle counters, rout, occupation, peace, truce and deterministic replay')
