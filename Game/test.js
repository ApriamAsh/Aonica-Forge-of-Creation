'use strict'
const assert=require('node:assert/strict')
const R=require('./rules')
const Z=require('./zones')
const {world:w,state:s}=R.start({})
const capital=s.owned[0],target=w.cells[capital].neighbors.find(i=>R.land(w.cells[i])&&w.cells[i].sites.some(x=>x.type==='Blackwood Tree'))
assert.equal(s.towns[0].pop,5)
assert.equal(s.rivals.length,2)
assert.equal(R.queue(w,s,target,'claim',[2,0,0,0,0,0]),false)
assert.equal(R.queue(w,s,target,'border',[0,1,0,0,0,0]),false)
assert(R.queue(w,s,target,'border',[2,0,0,0,0,3]))
assert.equal(R.queue(w,s,capital,'farm',[1,0,0,0,0,0]),false)
assert.equal(R.queue(w,s,target,'border',[2,0,0,0,0,0]),false)
assert.deepEqual(R.available(s),[0,2,2,2,2,0])
const saved=JSON.stringify(s)
function campaign(state){
 while(!state.end){
   if(!state.orders.length){
     const a=R.legal(w,state,target)[0]
     if(['border','claim','found'].includes(a))assert(R.queue(w,state,target,a,[2,0,0,0,0,3]))
   }
   for(const [z,name] of [[3,'Farm'],[4,'Timber']]){
     const t=state.towns[0],at=capital+':'+z+':0',job=Z.get(t,at).job
     if(job.camp){if(!job.workers)assert(Z.move(state,t,null,at))}
     else if(R.available(state)[4])assert(R.queue(w,state,capital,'Z_'+name,[0,0,0,0,2,0],at))
   }
   if(state.towns[1]){
     const t=state.towns[1]
     const at=t.id+':0:0'
     if(Z.get(t,at).job.camp){if(!Z.crew(t).length)assert(Z.move(state,t,null,at))}
     else assert(R.queue(w,state,t.id,'Z_Timber',[2,0,0,0,2,3],at))
   }
   R.settle(w,state)
   assert(state.turn<=40)
   for(const t of state.towns){
     assert(Z.idle(t)>=0)
     assert(Math.min(t.food,t.wood,...Z.crew(t).map(e=>e.job.workers))>=0)
   }
 }
 return state
}
campaign(s)
assert.equal(s.turn,40)
assert.match(s.end,/Victory/)
assert.deepEqual(s,campaign(JSON.parse(saved)))
const hungry=R.start({}).state
hungry.towns[0].wood=0
while(!hungry.end)R.settle(w,hungry)
assert.match(hungry.end,/last hearth/)
const scout=R.start({}).state
const unknown=scout.known.flatMap(i=>w.cells[i].neighbors).find(i=>!scout.known.includes(i))
assert(R.queue(w,scout,unknown,'scout',[0,2,0,2,0,3]))
R.settle(w,scout)
assert(scout.known.includes(unknown))
const legacy=R.resume(JSON.parse(saved))
assert.equal(legacy.state.orders.length,1)
assert.deepEqual(campaign(legacy.state),s)
assert.throws(()=>R.resume({...JSON.parse(saved),schema:99}))
assert.throws(()=>R.resume({...JSON.parse(saved),version:999}))
const reserve=R.start({}).state
reserve.rng=78
reserve.owned.push(target)
reserve.progress['found:'+target]=5
const hearth=reserve.towns[0]
hearth.food=20
assert(R.queue(w,reserve,target,'found',[2,0,0,0,0,3]))
assert(R.queue(w,reserve,capital,'festival',[0,0,2,0,0,0]))
assert.equal(R.forecast(w,reserve,hearth)[0].stock,10)
R.settle(w,reserve)
assert.equal(reserve.towns.length,2)
assert(reserve.support)
assert.equal(hearth.food,R.yieldOf(w,reserve,hearth)[0])
assert.equal(Z.idle(hearth),hearth.pop)
assert.deepEqual(hungry.towns,[])
console.log('Passed: legacy saves, incompatible saves, idle pop departure, feast reservation')
console.log('Passed: orders, dice limits, scouting, 40-season victory, deterministic reload, starvation defeat')
