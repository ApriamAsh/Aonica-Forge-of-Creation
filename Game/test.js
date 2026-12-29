'use strict'
const assert=require('node:assert/strict')
const R=require('./rules')
const {world:w,state:s}=R.start({})
const capital=s.owned[0],target=w.cells[capital].neighbors.find(i=>R.land(w.cells[i]))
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
   if(state.towns[1]){
     const t=state.towns[1]
     if(t.water<5)R.queue(w,state,target,'water',[0,0,0,0,2,0])
     t.jobs=t.water<5?[0,1,0]:t.wood<2?[0,0,1]:[1,0,0]
   }
   R.settle(w,state)
   assert(state.turn<=40)
   for(const t of state.towns){
     assert(t.jobs.reduce((a,b)=>a+b,0)<=t.pop)
     assert(Math.min(t.food,t.water,t.wood,...t.jobs)>=0)
   }
 }
 return state
}
campaign(s)
assert.equal(s.turn,40)
assert.match(s.end,/Victory/)
assert.deepEqual(s,campaign(JSON.parse(saved)))
const hungry=R.start({}).state
hungry.towns[0].jobs=[0,0,0]
while(!hungry.end)R.settle(w,hungry)
assert.match(hungry.end,/last hearth/)
const scout=R.start({}).state
const unknown=scout.known.flatMap(i=>w.cells[i].neighbors).find(i=>!scout.known.includes(i))
assert(R.queue(w,scout,unknown,'scout',[0,2,0,2,0,3]))
R.settle(w,scout)
assert(scout.known.includes(unknown))
console.log('Passed: orders, dice limits, scouting, 40-season victory, deterministic reload, starvation defeat')
