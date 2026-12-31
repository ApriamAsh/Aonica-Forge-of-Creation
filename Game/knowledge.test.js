'use strict'
const assert=require('node:assert/strict')
const K=require('./knowledge')
const R=require('./rules')
const Z=K.Z
const at=(t,id)=>Z.entries(t).find(e=>e.job?.id===id).at
function place(s,id,workers=0){
 const t=s.towns[0]
 Z.complete(t,K.projects[id],Z.target(s,t,K.projects[id]))
 if(workers)assert(Z.move(s,t,null,at(t,id)))
}
const {world:w,state:initial}=R.start({})
const home=initial.towns[0].id
function farm(s){
 const t=s.towns[0]
 Z.complete(t,K.projects.Z_Farm,home+':3:0')
 assert(Z.move(s,t,null,home+':3:0'))
}
farm(initial)
const clone=()=>structuredClone(initial)
const all=Object.values(K.tech)
const visited=new Set()
function visit(p,path=[]){
 if(visited.has(p.id))return
 assert(!path.includes(p.id),'Cycle: '+p.id)
 for(const id of p.parents){
    const pre=K.tech[id];assert(pre);assert(pre.age<=p.age)
    visit(pre,[...path,p.id])
 }
 visited.add(p.id)
}
all.forEach(p=>visit(p))
assert.equal(visited.size,all.length)
assert(all.length>=268)
for(const p of K.list.filter(p=>p.kind==='X')){
 assert(K.natures.includes(p.nature)&&p.price>0)
}
for(const p of K.list){
 assert(p.dice.every(n=>n>=0&&n<=4))
 assert(Number.isInteger(p.price)&&p.price>=0)
 assert(Object.keys(p.inputs).every(k=>K.materials[k]))
 if(p.stat)assert(K.effectNames[p.stat])
 if(p.kind==='R')for(const e of p.effects)if(e.kind==='P')assert(K.effectNames[e.stat])
}
assert.throws(()=>R.start({},'invalid',{first:'S05',second:'S01'}))
assert.deepEqual(initial.knowledge,['S00','S01','S05'])
const diceFor=(p,s)=>R.available(s).map((count,i)=>p.dice.includes(i)||i===5?count:0)
function order(s,p){assert(R.queue(w,s,home,p.id,diceFor(p,s)),p.id+' '+K.blocked(w,s,s.towns[0],p))}
function finish(s,p){
 s.progress[K.key(p,home)]=p.price-1
 s.rng=78
 order(s,p);R.settle(w,s)
}
const research=clone()
assert(!R.queue(w,research,home,'K08',[0,0,0,2,0,0]))
order(research,K.tech.S06)
assert(!R.queue(w,research,home,'S06',[0,0,0,1,0,0]))
R.settle(w,research)
assert(research.progress.S06>0&&research.progress.S06<30)
assert.deepEqual(R.resume(structuredClone(research)).state,research)
finish(research,K.tech.S06)
assert(research.knowledge.includes('S06'))
assert(!K.blocked(w,research,research.towns[0],K.tech.C02))
assert(!K.blocked(w,research,research.towns[0],K.tech.C01))
const field=clone()
const town=field.towns[0],before=town.wood
assert.equal(K.inventory(field,town).wood,before)
assert(R.queue(w,field,home,'B_Field',[1,0,0,0,0,0]))
assert.equal(K.inventory(field,town).wood,before-10)
R.settle(w,field)
const fk=K.key(K.projects.B_Field,home)
assert(field.spent[fk])
assert.equal(town.wood,before-10+R.yieldOf(w,field,town)[2])
assert(K.cancel(field,fk))
assert.equal(town.wood,before+R.yieldOf(w,field,town)[2])
finish(field,K.projects.B_Field)
assert(Z.has(town,'B_Field'))
assert(Z.move(field,town,null,at(town,'B_Field')))
assert(!field.spent[fk])
assert.equal(R.yieldOf(w,field,town)[0],R.yieldOf(w,initial,initial.towns[0])[0]+6)
assert(K.dismantle(w,field,town,at(town,'B_Hut')))
assert(K.dismantle(w,field,town,at(town,'B_Field')))
assert.equal(R.yieldOf(w,field,town)[0],R.yieldOf(w,initial,initial.towns[0])[0])
const levy=clone(),camp=levy.towns[0]
finish(levy,K.projects.U_Militia)
assert.equal(camp.pop,4);assert.equal(camp.spear,1);assert.equal(camp.companies.length,1)
assert(K.disband(levy,camp,camp.companies[0]))
R.settle(w,levy);assert.equal(camp.pop,4)
R.settle(w,levy);assert.equal(camp.pop,5);assert.equal(camp.spear,2)
assert.equal(camp.companies.length,0)
const cast=clone()
assert(!R.queue(w,cast,home,'X_Rain',[0,0,1,0,0,0]))
cast.rng=78
const council=R.available(cast)
assert(K.natures.every(n=>K.manaInfo(cast,n).cap===5))
assert(R.queue(w,cast,home,'X_Kindle'))
assert.deepEqual(R.available(cast),council)
assert.equal(K.manaInfo(cast,'Fire').stock,4)
R.settle(w,cast)
assert.equal(cast.mana.Fire,4)
order(cast,K.projects.X_Kindle)
R.settle(w,cast);assert.equal(cast.mana.Fire,3)
finish(cast,K.projects.B_Shrine)
assert(Z.move(cast,cast.towns[0],null,at(cast.towns[0],'B_Shrine')))
assert.equal(cast.mana.Fire,3)
R.settle(w,cast);assert.equal(cast.mana.Fire,4)
assert.equal(cast.aenima,1)
assert(K.attune(cast,cast.towns[0],at(cast.towns[0],'B_Shrine'),'Earth'))
assert.equal(K.manaInfo(cast,'Earth').cap,10)
R.settle(w,cast)
assert.equal(cast.mana.Earth,1)
assert.equal(cast.mana.Fire,4)
const legacy=clone()
for(const x of ['knowledge','nature','bound','patron','mana','spent','nextCompany','inspiration','prospects'])delete legacy[x]
for(const x of ['stone','fibre','rope','spear','mount','buildings','companies','damage'])delete legacy.towns[0][x]
legacy.orders=[{a:'study',id:home,dice:[0,0,0,2,0,0]}]
const migrated=R.resume(legacy).state
assert.equal(migrated.orders.length,1)
assert.equal(migrated.towns[0].food,100)
assert.deepEqual(migrated.knowledge,initial.knowledge)
const rich=R.start({},'Crown',{era:7}).state
assert.equal(K.ageOf(rich),6)
assert(!rich.knowledge.includes('K08'))
assert(rich.sandbox)
const full=R.start({},'Full',{era:8}).state
function outfitted(){
 const s=structuredClone(full),t=s.towns[0]
 farm(s);t.mount=1;t.food=500;place(s,'B_Field',1);place(s,'B_Shrine',1);place(s,'B_Mana_Vessel')
 s.bound=K.natures.slice();for(const n of K.natures)Z.S.essence(s,n,20-s.mana[n])
 return s
}
for(const p of K.list){
 const s=outfitted(),t=s.towns[0]
 if(p.kind==='R'){
   if(p.id==='S00')continue
   s.knowledge=s.knowledge.filter(id=>id!==p.id)
   finish(s,p);assert(s.knowledge.includes(p.id),p.name)
 }else if(p.kind==='B'){
   if(Z.allowed[p.id]&&!Z.target(s,t,p)){
     const site=Z.entries(t).find(e=>e.job?.id==='gather'&&e.zone.slots.slice(1).includes(null))
     Z.complete(t,K.projects['Z_'+Z.allowed[p.id][0]],site.at)
   }
   const before=Z.buildings(t).length
   finish(s,p);assert(Z.has(t,p.id)&&Z.buildings(t).length===before+1,p.name)
 }else if(p.kind==='U'){
   finish(s,p);assert.equal(t.companies[0].type,p.id)
 }else if(p.kind==='X'){
   t.companies=[{id:1,type:'U_Infantry',hp:4,max:10,power:4,missed:0,returning:0,training:0}]
   if(p.stat==='dispel')assert(R.queue(w,s,home,'X_Veil',[0,0,9,0,0,0]))
   s.rng=78
   order(s,p)
   if(p.stat==='dispel'){
      const changed=structuredClone(s)
      R.undo(changed,0);assert.equal(changed.orders.length,0)
   }
   R.settle(w,s)
   assert(s.log.some(line=>line.startsWith(p.name+' [')&&line.endsWith('complete')),p.name+' '+s.log.join(', '))
   assert(!s.log.some(line=>line.includes('mana returned')))
   assert.equal(s.progress[K.key(p,home)],0,p.name)
   assert(s.log.some(line=>line.startsWith(p.name+' [')))
 }else if(p.kind==='O'&&p.nature){
   s.bound=s.bound.filter(n=>n!==p.nature)
   finish(s,p);assert(s.bound.includes(p.nature))
 }
}
console.log('Passed: '+all.length+' reachable discoveries, '+K.list.length+' definitions, all unlocks exercised, reservations, recruitment, disband, mana, migration and sandbox')
