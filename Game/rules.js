'use strict'
const Rules=(()=>{
const atlas=typeof module==='undefined'?Aonica:require('../Planet/planet')
const K=typeof module==='undefined'?Knowledge:require('./knowledge')
const seasons=['Spring','Summer','Autumn','Winter']
const pools=['Development','Military','Culture','Research','Commerce','Leadership']
const actions={
 scout:['Scout',1,[1,3]],border:['Extend border',3,[0]],claim:['Claim land',4,[0]],
 found:['Found settlement',6,[0]],food:['Preserve food',1,[4]],water:['Draw water',1,[4]],
 hunt:['Hunt',1,[1]],farm:['Improve fields',5,[0]],festival:['Hold feast',2,[2]],
 study:['Research irrigation',12,[3]],wood:['Cut timber',1,[0,4]]
}
for(const p of K.list)actions[p.id]=[p.name,p.price,p.dice]
const land=c=>!['Ocean','Lake','Glacier','Mountains'].includes(c.biome)
function radius(world,id,n){
 const ids=new Set([id])
 for(let i=0;i<n;i++)for(const a of [...ids])for(const b of world.cells[a].neighbors)ids.add(b)
 return [...ids]
}
function starts(world){
 const candidates=world.cells.filter(c=>land(c)&&c.space>=14&&c.neighbors.some(i=>land(world.cells[i])))
 candidates.sort((a,b)=>value(b)-value(a)||a.id-b.id)
 function value(c){return 6*Number(c.fresh)+3*Number(c.biome==='Grasslands')+c.sites.filter(s=>['Animals','Crops','Trees'].includes(s.category)).length}
 const homes=[],avoid=new Set()
 for(const c of candidates)if(!avoid.has(c.id)){
   homes.push(c.id)
   if(homes.length===3)return homes
   radius(world,c.id,7).forEach(id=>avoid.add(id))
 }
 throw Error('Try a different seed for three starting camps.')
}
function town(id,name,pop){
 return {id,name,pop,food:pop*20,water:pop*5,wood:50,farms:0,jobs:pop===1?[1,0,0]:[pop-2,1,1],missed:false}
}
function loseGroup(t){
 // Move an idle group first. Otherwise take a worker off the largest crew.
 if(t.jobs.reduce((a,b)=>a+b,0)===t.pop)t.jobs[t.jobs.indexOf(Math.max(...t.jobs))]--
 t.pop--
}
function reservedFood(s,id){
 return s.orders.some(o=>o.a==='festival'&&o.id===id)?10:0
}
function start(settings,name='Janas',options={}){
 const world=atlas.generate(settings),[id,...others]=starts(world)
 let rng=127
 for(const c of world.settings.seed)rng=(Math.imul(rng,31)+c.codePointAt(0))>>>0
 const state={settings:world.settings,version:world.version,rng,turn:0,known:radius(world,id,1),
 towns:[town(id,name,5)],owned:[id],border:[],rivals:others.map((id,i)=>({name:['Veyr','Orun'][i],lands:[id],progress:0})),
 progress:{},orders:[],support:false,irrigation:false,log:['Your council awaits. Scout beyond the frontier or extend your border.'],end:''}
 K.initialize(state,options)
 return {world,state}
}
function available(s){
 // Later spells must be affordable in a single season.
 const age=K.ageOf(s),extra=Math.floor(age/2)
 const left=[2+extra,2+extra,2+age,2+2*age,2+extra,3]
 if(s.support)left[0]++
 for(const order of s.orders)order.dice.forEach((v,i)=>left[i]-=v)
 return left
}
const key=(a,id)=>K.projects[a]?K.key(K.projects[a],id):a==='study'?'study':a+':'+id
function cost(s,a,id){return actions[a][1]-(s.progress[key(a,id)]||0)}
function legal(w,s,id){
 if(s.end||!w.cells[id])return []
 const c=w.cells[id],near=c.neighbors.some(i=>s.owned.includes(i))
 const home=s.towns.find(t=>t.id===id)
 if(home)return ['food','water','hunt','wood',...(home.farms<3&&K.has(s,'S05')?['farm']:[]),...((s.progress.study||s.legacyStudy)&&!s.irrigation&&!K.has(s,'C02')?['study']:[]),...(home.food>=10?['festival']:[])]
 if(!s.known.includes(id))return c.neighbors.some(i=>s.known.includes(i))?['scout']:[]
 if(!land(c)||s.rivals.some(r=>r.lands.includes(id)))return []
 if(s.owned.includes(id)){
   const booked=s.orders.filter(o=>o.a==='found'&&o.id!==id).length
   const training=s.orders.filter(o=>K.projects[o.a]?.kind==='U'&&o.id===s.towns[0].id).length
   return s.towns.length+booked<3&&s.towns[0].pop>1+booked+training?['found']:[]
 }
 if(s.border.includes(id))return ['claim']
 return near?['border']:[]
}
function queue(w,s,id,a,dice){
 const left=available(s)
 const p=K.projects[a]
 if(p){
   if(!Object.hasOwn(K.projects,a)||K.blocked(w,s,s.towns.find(t=>t.id===id),p))return false
 }else if(!legal(w,s,id).includes(a)||s.orders.some(o=>key(o.a,o.id)===key(a,id)))return false
 if(dice.length!==6||!dice.some(Boolean)||!dice.every((n,i)=>Number.isInteger(n)&&n>=0&&n<=left[i]&&(!n||i===5||actions[a][2].includes(i))))return false
 s.orders.push({id,a,dice:[...dice]});return true
}
function undo(s,index){
 const [removed]=s.orders.splice(index,1)
 if(K.projects[removed?.a]?.stat==='veil'&&!s.orders.some(o=>o.id===removed.id&&K.projects[o.a]?.stat==='veil')){
    s.orders=s.orders.filter(o=>o.id!==removed.id||K.projects[o.a]?.stat!=='dispel')
 }
}
function roll(s){
 s.rng=(Math.imul(s.rng,1664525)+1013904223)>>>0
 return 1+Math.floor(s.rng*6/4294967296)
}
function yieldOf(w,s,t){
 const c=w.cells[t.id],has=category=>c.sites.some(x=>x.category===category)
 const b=K.stats(s,t),trade=b.trade||0
 const fields=t.jobs[0]?b.crop||0:0
 return [t.jobs[0]*(10+2*t.farms+(has('Crops')?2:0))+fields+(b.food||0)+trade,
   t.jobs[1]*(c.fresh||s.irrigation?12:8)+(b.water||0)+trade,t.jobs[2]*(has('Trees')?10:6)+(b.wood||0)]
}
function forecast(w,s,t){
 const income=yieldOf(w,s,t),remaining=4-s.turn%4
 return ['food','water','wood'].map((key,i)=>{
   const need=Math.max(0,[20,5,2][i]*t.pop-(i===2?K.stats(s,t).heat||0:0))+remaining*t.companies.length*[6,2,0][i]
   const stock=i===2?K.inventory(s,t).wood:t[key]-(i===0?reservedFood(s,t.id):0)
   return {key,need,stock,income:income[i],balance:stock+income[i]*remaining-need}
 })
}
function settle(w,s){
 if(s.end)return
 const winter=s.turn%4===3
 s.log=[];s.support=false
 const turn=K.begin(s)
 // Reserve feast supplies before any settlement can transfer them.
 const feasts=new Set(s.orders.filter(o=>o.a==='festival').map(o=>o.id))
 for(const t of s.towns)if(feasts.has(t.id))t.food-=10
 for(const {a,id,dice} of s.orders){
   const t=s.towns.find(t=>t.id===id),k=key(a,id)
   const rolls=Array.from({length:dice.reduce((a,b)=>a+b,0)},()=>roll(s))
   const p=K.projects[a],extra=K.bonus(turn,t,p)
   const hits=Math.floor(rolls.reduce((a,b)=>a+b,0)/6)+extra
   const need=cost(s,a,id)
   const carry=p?p.kind!=='X':['study','farm','found','claim','border'].includes(a)
   const done=hits>=need
   s.progress[k]=done||!carry?0:(s.progress[k]||0)+hits
   s.log.push(actions[a][0]+' ['+rolls.join(' ')+'] → '+hits+' successes · '+(done?'complete':carry?cost(s,a,id)+' left':'failed'))
   if(!done)continue
   if(p){K.complete(w,s,t,p,turn,loseGroup);continue}
   switch(a){
    case 'scout': s.known.push(id);break
    case 'border':s.border.push(id);break
    case 'claim':s.border=s.border.filter(x=>x!==id);s.owned.push(id);break
    case 'found':{
      const capital=s.towns[0]
      if(capital.pop<2||s.towns.length>=3){s.log.push('No settlers available');break}
      loseGroup(capital)
      const colony=town(id,'Haven '+s.towns.length,1)
      for(const [item,n] of [['food',20],['water',5],['wood',10]]){
        colony[item]=Math.min(capital[item],n);capital[item]-=colony[item]
      }
      K.settlement(colony);turn.towns[id]={b:{},defense:0,heat:0};s.towns.push(colony);break
    }
    case 'food':t.food+=10*hits;break
    case 'hunt':t.food+=(8+(K.stats(s,t).hunt||0))*hits;break
    case 'water':t.water+=12*hits;break
    case 'wood':t.wood+=10*hits;break
    case 'farm':t.farms++;break
    case 'festival':feasts.delete(id);s.support=true;break
    case 'study':s.irrigation=true;break
   }
 }
 s.orders=[]
 for(const t of s.towns){
   if(feasts.has(t.id))t.food+=10
   const [f,d,l]=yieldOf(w,s,t)
   t.food+=f;t.water+=d;t.wood+=l
   turn.towns[t.id].threat=K.threat(w,s,t)
   const heating=K.provision(s,t,turn,winter)
   const fuel=Math.max(0,2*t.pop-heating)
   if(winter){
     t.missed=t.food<20*t.pop||t.water<5*t.pop||t.wood<fuel
     t.food=Math.max(0,t.food-20*t.pop);t.water=Math.max(0,t.water-5*t.pop);t.wood=Math.max(0,t.wood-fuel)
     if(t.missed)loseGroup(t)
     s.log.push(t.name+(t.missed?' lost a group to shortages.':' survived winter.'))
   }
 }
 s.towns=s.towns.filter(t=>t.pop)
 K.finish(s,turn)
 for(const rival of s.rivals){
   rival.progress+=Math.floor((roll(s)+roll(s))/6)
   if(rival.progress<7)continue
   const target=rival.lands.flatMap(i=>w.cells[i].neighbors).find(i=>land(w.cells[i])&&!s.owned.includes(i)&&!s.border.includes(i)&&!s.rivals.some(r=>r.lands.includes(i)))
   if(target!==undefined){rival.lands.push(target);rival.progress-=7}
 }
 s.turn++
 if(!s.towns.length)s.end='The last hearth fell silent.'
 else if(!s.sandbox&&s.turn===40)s.end=s.towns.length>=2&&s.towns.every(t=>!t.missed)?'Victory · Two hearths endure':'Ten winters passed · The tribe needed two fully supplied settlements.'
 if(!s.log.length)s.log.push('Workers collected supplies. No orders rolled.')
}
// A release number is independent of the save schema and generator version.
// Validate legacy 0.1.0 campaigns before replacing the active session.
function resume(state){
 const world=atlas.generate(state.settings)
 const validId=i=>Number.isInteger(i)&&!!world.cells[i]
 const counts=a=>Array.isArray(a)&&a.every(x=>Number.isSafeInteger(x)&&x>=0)
 const ids=a=>Array.isArray(a)&&a.every(validId)
 if(!state.knowledge&&((state.schema??1)===1)){
   K.initialize(state)
   state.legacyStudy=state.orders?.some(o=>o.a==='study')||false
 }
 if(![1,2].includes(state.schema??1)||state.version!==world.version||!ids(state.owned)||!state.owned.length||
    !ids(state.border)||!ids(state.known)||!Array.isArray(state.rivals)||state.rivals.length!==2||
    !state.rivals.every(r=>ids(r.lands)&&counts([r.progress]))||!counts([state.turn,state.rng])||
    (!state.sandbox&&state.turn>40)||typeof state.end!=='string'||!Array.isArray(state.log)||!Array.isArray(state.orders)||
    !state.progress||!counts(Object.values(state.progress))||!Array.isArray(state.towns)||
    (!state.towns.length&&!state.end))throw Error('Incompatible campaign')
 for(const t of state.towns){
   if(!state.owned.includes(t.id)||!counts([t.pop,t.food,t.wood,t.water,t.farms])||
      !t.pop||!counts(t.jobs)||t.jobs.length!==3||t.jobs.reduce((a,b)=>a+b,0)>t.pop)
     throw Error('Invalid settlement')
 }
 K.validate(state)
 const orders=state.orders
 state.orders=[]
 for(const o of orders)if(!queue(world,state,o.id,o.a,o.dice))throw Error('Invalid order')
 return {world,state}
}
return {start,resume,queue,undo,available,legal,settle,actions,pools,seasons,cost,yieldOf,land,forecast}
})()
if(typeof module!=='undefined')module.exports=Rules
