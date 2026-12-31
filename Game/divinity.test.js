'use strict'
const assert=require('node:assert/strict')
const R=require('./rules'),K=require('./knowledge'),P=K.P,D=P.D,Z=K.Z
const {world:w,state:base}=R.start({},'Ember',{era:7,patron:0})
const home=base.towns[0].id
const copy=structuredClone
const reload=s=>R.resume(copy({...s,schema:3})).state
function nation(patron,stage=4){
 const s=copy(base),n=K.natures[P.natureIndex(patron)]
 s.patron=patron;s.nature=n;s.bound=[n];s.spirits={}
 P.awaken(s,n,patron,home)
 Object.assign(s.spirits[n],{stage,favor:20,growth:[0,8,24,48,80][stage]})
 Z.S.essence(s,'Aenima',4)
 s.towns[0].food=2000
 return s
}
const queue=(s,v,dice=6,id=home)=>R.queue(w,s,id,v+'_'+s.nature,[0,0,dice,0,0,0])
const keys=['blessing','miracle','divine']
assert.equal(D.gifts.length,K.patrons.length)
assert.equal(new Set(D.gifts.flatMap(g=>keys.map(k=>g[k].name))).size,144)
for(const k of keys)assert.equal(new Set(D.gifts.map(g=>JSON.stringify({...g[k],name:''}))).size,48)
for(const [i,g] of D.gifts.entries()){
 const s=nation(i),a=s.spirits[s.nature],t=s.towns[0]
 const activation=D.activity(w,s,t,K),b=g.blessing
 assert(Number.isFinite(activation[b.basis]),K.patrons[i])
 assert(!D.name(b).includes('undefined'))
 for(let stage=0;stage<5;stage++){
   const blessing=D.blessing(s,K,{...a,stage},t,{[b.basis]:50})
   assert.equal(blessing.amount,[1,2,3,5,10][stage])
 }
 assert.equal(D.blessing(s,K,{...a,wrath:1},t,{[b.basis]:50}).amount,-10)
 assert.equal(D.blessing(s,K,{...a,idle:2},t,{[b.basis]:50}).amount,0)
 const locked=nation(i,0)
 assert(!queue(locked,'miracle'));assert(!queue(locked,'divine'))
 locked.spirits[s.nature].stage=1
 assert(queue(locked,'miracle'));assert(!queue(locked,'divine'))
 for(const verb of ['miracle','divine']){
   const x=copy(s),n=x.nature,sp=x.spirits[n],p=g[verb],key=verb+'_'+n+':'+home
   assert(!D.describe(p).includes('undefined'))
   const cost=P.rites[verb][2]
   sp.wrath=1;assert(!queue(x,verb))
   sp.wrath=0
   if(verb==='miracle'){
     Z.S.essence(x,'Aenima',-3);assert(!queue(x,verb));Z.S.essence(x,'Aenima',3)
   }else{
     sp.favor=cost-1;assert(!queue(x,verb))
     x.progress[key]=P.rites[verb][1]-1
   }
   sp.favor=cost
   assert(queue(x,verb));assert(!queue(x,verb,1))
   if(verb==='miracle'){assert(!x.orders[0].dice.some(Boolean));assert.equal(P.aenima(x).stock,2)}
   assert.equal(P.held(x,n),cost)
   R.settle(w,x)
   assert(x.log.some(line=>line.startsWith(p.name+' · ')),p.name)
   if(verb==='miracle')assert.equal(x.aenima,2)
   assert.equal(sp.favor,0);assert.equal(sp[verb],0)
   assert.equal(P.held(x,n),0)
   assert.equal(x.boons.length,+(p.seasons>1))
   assert.equal(sp.stage,4)
   assert(x.towns[0].food>=0&&x.towns[0].wood>=0)
   sp.favor=10
   assert.equal(queue(x,verb),verb==='miracle')
   if(verb==='miracle')R.undo(x,0)
   D.validate(x)
   if(verb==='divine'){
     const y=reload(x)
     assert.deepEqual(y.spirits,x.spirits)
     assert(!queue(y,verb))
     for(let j=0;j<3;j++)R.settle(w,y)
     assert(queue(y,verb))
     R.settle(w,y)
     assert(!y.boons.some(b=>b.until<=y.turn-1))
   }
 }
}
// A miracle can use Aenima even with favor reserved by divine power.
const s=nation(2),n=s.nature,a=s.spirits[n],t=s.towns[0]
a.favor=6
assert(queue(s,'divine',1))
assert(queue(s,'miracle',1));R.undo(s,s.orders.length-1)
R.undo(s,0)
assert.equal(P.held(s,n),0)
s.progress['divine_Water:'+home]=3
assert(queue(s,'miracle',1));R.undo(s,s.orders.length-1)
assert.equal(P.held(reload(s),n),5)
assert(P.abandon(s,n,'divine'))
assert(queue(s,'miracle',1))
R.undo(s,0)
a.ask={accepted:true,paid:0,amount:8,prayers:false}
s.progress['divine_Water:'+home]=9
s.turn=3;R.settle(w,s)
assert.equal(a.wrath,2);assert.equal(a.favor,5)
assert(!queue(s,'divine'))
R.settle(w,s);R.settle(w,s)
assert(queue(s,'divine'))
const water=K.liquids(s,t,home).rows.find(l=>l.kind==='water').level
R.settle(w,s)
assert.equal(K.liquids(s,t,home).rows.find(l=>l.kind==='water').level,water+5)
assert.equal(reload(s).towns[0].spring,5)
// A seasonal percentage below one unit survives saving. An offering ends neglect.
const x=nation(12,0),fire=x.spirits.Fire
const gain=()=>D.activity(w,x,x.towns[0],K).timber*2
const first=gain()
R.settle(w,x);assert.equal(x.towns[0].grace[12],first)
R.settle(w,x);assert.equal(fire.idle,2)
const y=reload(x)
R.settle(w,y);assert.equal(y.towns[0].grace[12],first*2)
assert(P.offer(y,K,'Fire',y.towns[0]))
assert.equal(y.spirits.Fire.idle,0)
const world=nation(19),id=world.towns[0].id
world.progress['divine_Light:'+id]=9
assert(queue(world,'divine'))
R.settle(w,world)
assert.deepEqual(world.giftDice,[2,2,2,2,2,0])
R.settle(w,world)
assert.deepEqual(world.giftDice,[0,0,0,0,0,0])
// A remote town only gains blessing coverage after staffing a holy site.
const f=nation(0,2),sp=f.spirits.Water
const site=w.cells[home].neighbors.find(h=>R.land(w.cells[h]))
f.owned.push(site);Z.create(w,f.towns[0],site)
const town={id:site,name:'Delta',food:100,pop:1,wood:50,farms:0,jobs:[1,0,0]}
K.settlement(town);Z.foundation(w,town,f.towns[0]);f.towns.push(town)
assert(!queue(f,'miracle',1,site))
assert(!D.covers(f,K,sp,town))
const spot=Z.entries(town,site).find(e=>e.zone.kind==='district'&&!e.job)
Z.complete(town,K.projects.B_Shrine,spot.at)
assert(Z.move(f,town,Z.crew(town)[0]?.at,spot.at))
assert(D.covers(f,K,sp,town))
assert(queue(f,'miracle',1,site))
assert.equal(P.pending(f,'Water','miracle'),site)
assert(Z.move(f,town,spot.at,null))
const paused=reload(f)
assert.equal(paused.orders.length,0)
assert.match(paused.log.at(-1),/Ritual paused/)
R.undo(f,0)
sp.stage=1;assert(!queue(f,'miracle',1,site))
sp.stage=3;assert(queue(f,'miracle',1,site))
// The same rules drive next-season forecasts, passive income and winter relief.
const orchard=nation(38)
orchard.progress['divine_Fire:'+home]=9
assert(queue(orchard,'divine'))
R.settle(w,orchard)
const report=R.forecast(w,orchard,orchard.towns[0])[0]
const stock=orchard.towns[0].food
R.settle(w,orchard)
assert.equal(orchard.towns[0].food-stock,report.income)
const ice=nation(22)
ice.progress['divine_Dark:'+home]=9
assert(queue(ice,'divine'))
R.settle(w,ice)
assert.equal(R.forecast(w,ice,ice.towns[0])[2].need,0)
const started=nation(27)
started.progress['divine_Arcana:'+home]=9
assert(queue(started,'divine'))
R.settle(w,started)
assert(started.known.length>70)
assert(started.prospects.length>0)
const healed=nation(10)
healed.towns[0].companies.push({type:'U_Militia',id:1,power:2,hp:1,max:19,training:0,returning:0,missed:0})
healed.progress['divine_Life:'+home]=9
assert(queue(healed,'divine'))
R.settle(w,healed)
assert.equal(healed.towns[0].companies[0].hp,19)
console.log('Passed 144 distinct gifts, all power completions, 5 blessing tiers, favor, cooldowns, reach, wrath, neglect and reload')
