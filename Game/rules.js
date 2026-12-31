'use strict'
const Rules=(()=>{
const atlas=typeof module==='undefined'?Aonica:require('../Planet/planet')
const K=typeof module==='undefined'?Knowledge:require('./knowledge')
const Z=K.Z,P=K.P,S=Z.S
const W=typeof module==='undefined'?War:require('./war')
const Labor=typeof module==='undefined'?Work:require('./work')
const seasons=['Spring','Summer','Autumn','Winter']
const pools=[...P.spheres,'Leadership']
const actions={
 scout:['Scout',1,[1,3]],border:['Extend border',3,[0]],claim:['Claim land',4,[0]],
 found:['Found settlement',6,[0]],food:['Preserve food',1,[4]],
 hunt:['Hunt',1,[1]],farm:['Improve fields',5,[0]],festival:['Hold feast',2,[2]],
 study:['Research irrigation',12,[3]],wood:['Cut timber',1,[0,4]]
}
for(const p of K.list)actions[p.id]=[p.name,p.price,p.dice]
Object.assign(actions,W.actions)
const land=W.land
const devotion={}
for(const n of K.natures)for(const [verb,[name,cost]] of Object.entries(P.rites)){
 const a=verb+'_'+n
 actions[a]=[name+' · '+n,cost,[2]]
 devotion[a]={n,verb}
}
function radius(world,id,n){
 const ids=new Set([id])
 for(let i=0;i<n;i++)for(const a of [...ids])for(const b of world.cells[a].neighbors)ids.add(b)
 return [...ids]
}
function starts(world,blood='plain'){
 const landings=world.cells.filter(c=>land(c)&&c.neighbors.some(i=>land(world.cells[i])))
 const fed=landings.filter(c=>c.zones.some((z,i)=>z.kind!=='empty'&&['Farm','Hunt','Fish','Grove','Forage'].includes(Z.camp(world,{hex:c.id,z:i}))))
 const candidates=fed.length>=30?fed:landings
 candidates.sort((a,b)=>value(b)-value(a)||a.id-b.id)
 function value(c){return 50*Number(Z.B.peoples[blood][2](c))+6*Number(c.fresh)+3*Number(c.biome==='Grasslands')+c.sites.filter(s=>['Animals','Crops','Trees'].includes(s.category)).length}
 const homes=[],avoid=new Set()
 for(const c of candidates)if(!avoid.has(c.id)){
   homes.push(c.id)
   if(homes.length===3)return homes
   radius(world,c.id,7).forEach(id=>avoid.add(id))
 }
 throw Error('Try a different seed for three starting camps.')
}
function town(id,name,pop){
 return {id,name,pop,food:pop*20,wood:50,farms:0,jobs:pop===1?[1,0,0]:[pop-1,0,1],missed:false}
}
const loseGroup=Z.depart
function reservedFood(s,id){
 return s.orders.some(o=>o.a==='festival'&&o.id===id)?10:0
}
// Campaign starting sites share the T1 quality band. Other hexes retain their rolls.
function startingSites(world,state){
 for(const hex of [state.owned[0],...state.rivals.map(r=>r.lands[0])]){
   for(const site of world.cells[hex].sites)site.quality=Math.min(site.quality,30)
 }
}
function start(settings,name='Janas',options={}){
 const blood=options.blood||'plain'
 if(!Object.hasOwn(Z.B.peoples,blood))throw Error('Choose a founding Blood')
 const world=atlas.generate(settings),[id,...others]=W.camps(world,starts(world,blood))
 let rng=127
 for(const c of world.settings.seed)rng=(Math.imul(rng,31)+c.codePointAt(0))>>>0
 const state={blood,settings:world.settings,version:world.version,rng,turn:0,known:radius(world,id,1),
 towns:[town(id,name,5)],owned:[id],border:[],rivals:others.map((id,i)=>({name:['Veyr','Orun'][i],lands:[id],progress:0})),
 progress:{},orders:[],support:false,irrigation:false,log:['Your starting camps are ready. Assign pops in Zones. New claims need camps before gathering.'],end:''}
 K.initialize(state,options)
 startingSites(world,state)
 state.foundingForage=true
 const foods=Z.foundingForage(world,id)
 state.log.push('For winter growth, staff these camps from spring: '+foods+'. Choose Growth → All eligible.')
 Z.init(world,state)
 // Only the founding hex starts equipped. Claims and loaded games keep their own sites.
 const capital=state.towns[0]
 for(const e of Z.entries(capital,id))if(e.job?.id==='bare'){
   Z.complete(capital,K.projects['Z_'+Z.camp(world,e)],e.at)
 }
 state.growth=0;state.harvestRules=1
 for(const t of state.towns)S.sync(t)
 P.initialize(state,K)
 W.initialize(state)
 return {world,state}
}
function available(s){
 // Later spells must be affordable in a single season.
 const age=K.ageOf(s),extra=Math.floor(age/2)
 const left=[2+extra,2+extra,2+age,2+2*age,2+extra,3]
 if(s.support)left[0]++
 if(s.giftDice)s.giftDice.forEach((v,i)=>left[i]+=v)
 for(const f of s.factions)left[f.sphere]+=f.bonus
 for(const order of s.orders)order.dice.forEach((v,i)=>left[i]-=v)
 return left
}
const key=(a,id)=>K.projects[a]?K.key(K.projects[a],id):a==='study'?'study':a+':'+id
function cost(s,a,id){return actions[a][1]-(s.progress[key(a,id)]||0)}
function legal(w,s,id){
 if(s.end||!w.cells[id])return []
 const c=w.cells[id],near=c.neighbors.some(i=>s.owned.includes(i))
 const home=s.towns.find(t=>t.id===id)
 if(home){
   const work=Z.crew(home).filter(e=>e.job.id==='gather')
   return [...(work.some(e=>Z.output(w,s,home,e)[0]==='food')?['food']:[]),
     ...(work.some(e=>e.job.camp==='Hunt'&&!e.job.herd)?['hunt']:[]),
     ...(work.some(e=>e.job.camp==='Timber')?['wood']:[]),
     ...(work.some(e=>e.job.camp==='Farm')&&home.farms<3&&K.has(s,'S05')?['farm']:[]),...((s.progress.study||s.legacyStudy)&&!s.irrigation&&!K.has(s,'C02')?['study']:[]),...(home.food>=10?['festival']:[])]
 }
 if(!s.known.includes(id))return c.neighbors.some(i=>s.known.includes(i))?['scout']:[]
 if(!land(c)||s.rivals.some(r=>r.lands.includes(id)))return []
 if(s.owned.includes(id)){
   const booked=s.orders.filter(o=>o.a==='found'&&o.id!==id).length
   const training=s.orders.filter(o=>K.projects[o.a]?.kind==='U'&&o.id===s.towns[0].id).length
   return Z.roomToFound(s,id)&&s.towns.length+booked<3&&s.towns[0].pop>1+booked+training?['found']:[]
 }
 if(s.border.includes(id))return ['claim']
 return near?['border']:[]
}
function payment(a){
 const p=K.projects[a]
 if(p?.kind==='X')return p.price+' '+p.nature+' mana'
 if(devotion[a]?.verb==='miracle')return P.miracleCost+' Aenima'
 return ''
}
function queue(w,s,id,a,dice=[],at,work=0,qty=1){
 if(!Object.hasOwn(actions,a)||!Array.isArray(dice)||!Number.isSafeInteger(work)||work<0||
    !Number.isSafeInteger(qty)||qty<1||qty>99)return false
 if(work&&work>Labor.limit(w,s,id,a,qty)||qty>1&&!K.projects[a]?.goods)return false
 const left=available(s)
 if(Object.hasOwn(W.actions,a))return W.queue(w,s,id,a,dice,at,left)
 const p=K.projects[a],rite=devotion[a]
 if(rite){
   if(at!==undefined||s.end||P.blocked(s,K,rite.n,rite.verb,id)||(!P.power(rite.verb)&&id!==s.spirits[rite.n].home)||s.orders.some(o=>o.a===a))return false
 }else if(p){
   const t=s.towns.find(t=>t.id===id)
   if(!t||!Object.hasOwn(K.projects,a))return false
   if(p.kind==='B'||p.kind==='Z')at=Z.target(s,t,p,at)
   else if(at!==undefined)return false
   if(K.blocked(w,s,t,p,at))return false
   if(p.goods){
     const hold=s.spent[K.key(p,id)]
     if(hold?qty!==(hold.qty||1):qty>K.maxBatch(s,t,p))return false
   }
 }else if(at!==undefined||!legal(w,s,id).includes(a)||s.orders.some(o=>key(o.a,o.id)===key(a,id)))return false
 if(payment(a)){
   if(work||qty!==1)return false
   s.orders.push({id,a,dice:[0,0,0,0,0,0]})
   return true
 }
 if(dice.length!==6||!work&&!dice.some(Boolean)||!dice.every((n,i)=>Number.isInteger(n)&&n>=0&&n<=left[i]&&(!n||i===5||actions[a][2].includes(i))))return false
 s.orders.push({id,a,dice:[...dice],...(work?{work}:{}),...(qty>1?{qty}:{}),...(at?{at}:{})});return true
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
 return S.yields(S.produce(w,s,t,K))
}
function shelter(s,t){
 const b=K.stats(s,t),beds=b.housing||0
 return {beds,exposed:Math.max(0,t.pop-beds),fuel:Z.B.fuel(s,t,beds)}
}
function growthForecast(w,s){
 const shadows=s.towns.map(t=>{
   const f=forecast(w,s,t)[0],shadow={...t,lots:structuredClone(t.lots)}
   const rows=S.produce(w,s,t,K).filter(x=>S.isFood(x.k))
   S.collect(shadow,rows.map(r=>({...r,n:r.n*(4-s.turn%4)})))
   shadow.food=Math.max(0,f.balance+20*t.pop)
   S.sync(shadow)
   return shadow
 })
 const stock=S.diet(shadows),people=S.people(s)
 return {stock,people,...S.plan(stock,people,s.growth),possible:S.plan(stock,people,'all').dice}
}
function forecast(w,s,t){
 const income=yieldOf(w,s,t),remaining=4-s.turn%4,grace=P.D.outlook(w,s,K,t,remaining)
 return ['food','liquids','wood'].map((key,i)=>{
   if(key==='liquids'){
     const report=K.liquidReport(s,t)
     return {key,report}
   }
   const need=Math.max(0,(i===2?shelter(s,t).fuel:20*t.pop)-(i===2?(K.stats(s,t).heat||0)+grace.heat:0))+remaining*(t.companies.length*6+W.upkeep(w,s,t))*Number(i===0)
   const stock=i===2?K.inventory(s,t).wood:t[key]-(i===0?reservedFood(s,t.id):0)
   return {key,need,stock,income:income[i]+grace.next[key],balance:stock+income[i]*remaining+grace[key]-need}
 })
}
function settle(w,s){
 if(s.end)return
 P.initialize(s,K)
 const winter=s.turn%4===3,winterCosts=new Map()
 for(const t of s.towns)S.sync(t)
 s.log=[];s.support=false
 // A later workforce transfer may have left a ritual without a staffed site.
 for(let i=s.orders.length-1;i>=0;i--){
   const d=devotion[s.orders[i].a]
   if(d&&P.blocked(s,K,d.n,d.verb,s.orders[i].id)){s.log.push('Ritual paused · '+P.blocked(s,K,d.n,d.verb,s.orders[i].id));undo(s,i)}
 }
 // Never consume materials for a project whose workforce became unavailable.
 if(!Labor.enough(w,s)){
   const remaining=Labor.totals(w,s)
   for(let i=0;i<s.orders.length;i++){
     const o=s.orders[i]
     if(!o.work)continue
     const key=Labor.pool(s,o.id,o.a)
     if(o.work>remaining[key]){
       s.log.push(actions[o.a][0]+' paused · insufficient workplace successes')
       undo(s,i--)
     }else remaining[key]-=o.work
   }
 }
 const turn=K.begin(s,w)
 P.respond(s)
 // Reserve feast supplies before any settlement can transfer them.
 const feasts=new Map()
 for(const o of s.orders)if(o.a==='festival')feasts.set(o.id,S.take(s.towns.find(t=>t.id===o.id),'food',10))
 P.D.begin(w,s,K,turn)
 for(const {a,id,dice,work=0} of s.orders){
   if(Object.hasOwn(W.actions,a))continue
   const t=s.towns.find(t=>t.id===id),k=key(a,id)
   if(payment(a)){
     const p=K.projects[a]
     let title=actions[a][0]
     if(p?.kind==='X'){
       const stock=s.mana[p.nature]
       K.complete(w,s,t,p,turn,loseGroup)
       if(stock===s.mana[p.nature]){s.log.push(title+' · no valid target · mana released');continue}
     }else{
       const {n,verb}=devotion[a]
       P.complete(s,n,verb)
       P.D.invoke(w,s,K,turn,n,verb,t)
     }
     s.progress[k]=0
     s.log.push(title+' ['+payment(a)+'] · complete')
     continue
   }
   const rolls=Array.from({length:dice.reduce((a,b)=>a+b,0)},()=>roll(s))
   const p=K.projects[a],extra=work+K.bonus(turn,t,p)
   const mods=rolls.length?P.modifiers(s,a):[]
   const hits=Math.floor(Math.max(0,rolls.reduce((a,b)=>a+b,0)+mods.reduce((v,x)=>v+x.value,0))/6)+extra
   const detail=mods.map(m=>' · '+m.name+' '+(m.value>0?'+2':'−2')).join('')
   const effort=(rolls.length?' ['+rolls.join(' ')+']'+detail:'')+(work?' · '+work+' assigned':'')
   if(p?.goods){
     const {made,left}=K.craft(s,t,p,hits)
     s.log.push(p.name+effort+' → '+hits+' successes · '+made*(p.yield||1)+' made'+(left?' · '+left+' left':' · complete'))
     continue
   }
   const need=cost(s,a,id)
   const carry=devotion[a]?true:p?p.kind!=='X':['study','farm','found','claim','border'].includes(a)
   const done=hits>=need
   s.progress[k]=done||!carry?0:(s.progress[k]||0)+hits
   s.log.push(actions[a][0]+effort+' → '+hits+' successes · '+(done?'complete':carry?cost(s,a,id)+' left':'failed'))
   if(!done)continue
   if(devotion[a]){
     const {n,verb}=devotion[a]
     P.complete(s,n,verb,1+Math.floor((hits-need)/actions[a][1]))
     if(P.power(verb))P.D.invoke(w,s,K,turn,n,verb,t)
     continue
   }
   if(p){K.complete(w,s,t,p,turn,loseGroup);continue}
   switch(a){
    case 'scout': s.known.push(id);break
    case 'border':s.border.push(id);break
    case 'claim':s.border=s.border.filter(x=>x!==id);s.owned.push(id);Z.create(w,Z.nearest(w,s,id),id);break
    case 'found':{
      const capital=s.towns[0]
      if(capital.pop<2||s.towns.length>=3){s.log.push('No settlers available');break}
      loseGroup(capital)
      const colony=town(id,'Haven '+s.towns.length,1)
      K.settlement(colony);Z.foundation(w,colony,Z.owner(s,id))
      for(const k of ['food',...S.materials])colony[k]=0
      S.sync(colony)
      for(const [item,n] of [['food',20],['wood',10]])S.give(colony,S.take(capital,item,n))
      turn.towns[id]={b:{},defense:0,heat:0};s.towns.push(colony);break
    }
    case 'food':case 'hunt':case 'wood':{
      const e=Z.crew(t).find(e=>e.job.id==='gather'&&(a==='hunt'?e.job.camp==='Hunt'&&!e.job.herd:Z.output(w,s,t,e)[0]===a))
      if(!e){s.log.push('No matching staffed camp');break}
      const source=S.batches(w,s,t,K,e,1)[0]
      if(a==='hunt'){
        S.add(t,'hides',2*hits,source.grade);S.add(t,'trophies',hits,source.grade)
        S.add(t,'meat',(8+(K.stats(s,t).hunt||0))*hits,source.grade)
      }else S.add(t,source.k,10*hits,source.grade)
      break
    }
    case 'farm':t.farms++;break
    case 'festival':feasts.delete(id);s.support=true;break
    case 'study':s.irrigation=true;break
   }
 }
 W.resolve(w,s,roll)
 s.orders=[]
 for(const t of s.towns){
   if(feasts.has(t.id))S.give(t,feasts.get(t.id))
   S.collect(t,S.produce(w,s,t,K))
   // A resting field army can join its town's defense. Companies that
   // already fought an assault this season cannot fight in a second battle.
   for(const a of W.here(s,t.id))if(a.lastBattle!==s.turn)turn.towns[t.id].defense+=W.B.strength(a.companies)
   turn.towns[t.id].threat=K.threat(w,s,t)
   const heating=K.provision(s,t,turn,winter)
   if(t.muster&&!t.muster.units.every(id=>t.companies.some(c=>c.id===id&&W.ready(c))))delete t.muster
   if(winter)winterCosts.set(t.id,Math.max(0,shelter(s,t).fuel-heating))
 }
 if(winter){
   const {budget,short}=S.meals(s)
   for(const t of s.towns){
     const fuel=winterCosts.get(t.id),supply=K.liquidReport(s,t)
     t.missed=short.has(t.id)||!!supply.thirsty||t.wood<fuel
     S.take(t,'wood',fuel)
     if(t.missed)loseGroup(t,supply.thirsty?.hex)
     s.log.push(t.name+(t.missed?' lost a pop to shortages.':' survived winter.'))
   }
   S.grow(s,budget,roll)
 }
 const lost=s.towns.filter(t=>!t.pop)
 s.towns=s.towns.filter(t=>t.pop)
 if(s.towns.length)for(const t of lost)for(const [hex,zones] of Object.entries(t.land)){
   const next=Z.nearest(w,s,+hex)
   for(const e of Z.entries(t,+hex))if(e.job){e.job.workers=0;delete e.job.kits}
   next.land[hex]=zones;next.climate[hex]=t.climate[hex]
 }
 K.finish(s,turn)
 P.endSeason(s,K)
 for(const t of s.towns)S.sync(t)
 for(const rival of s.rivals){
   W.update(s,rival)
   if(W.here(s,rival.lands[0]).length)continue
   P.rivalTurn(s,rival)
   rival.progress+=Math.floor((roll(s)+roll(s))/6)
   if(rival.progress<7)continue
   const target=rival.lands.flatMap(i=>w.cells[i].neighbors).find(i=>land(w.cells[i])&&!s.owned.includes(i)&&!s.border.includes(i)&&!W.here(s,i).length&&!s.rivals.some(r=>r.lands.includes(i)))
   if(target!==undefined){rival.lands.push(target);W.defend(s,rival,target);rival.progress-=7}
 }
 s.turn++
 for(const t of s.towns)t.rainfall=t.rainfall.filter(r=>r.until>s.turn)
 if(!s.towns.length)s.end='The last hearth fell silent.'
 else if(!s.sandbox&&s.turn===40)s.end=s.towns.length>=2&&s.towns.every(t=>!t.missed)?'Victory · Two hearths endure':'Ten winters passed · The tribe needed two fully supplied settlements.'
 if(!s.log.length)s.log.push('Pops collected supplies. No orders rolled.')
}
// A release number is independent of the save schema and generator version.
// Validate legacy 0.1.0 campaigns before replacing the active session.
function resume(state){
 const world=atlas.generate(state.settings)
 state.blood??='plain'
 const validId=i=>Number.isInteger(i)&&!!world.cells[i]
 const counts=a=>Array.isArray(a)&&a.every(x=>Number.isSafeInteger(x)&&x>=0)
 const ids=a=>Array.isArray(a)&&a.every(validId)
 if(!state.knowledge&&((state.schema??1)===1)){
   K.initialize(state)
   state.legacyStudy=state.orders?.some(o=>o.a==='study')||false
 }
 if(![1,2,3].includes(state.schema??1)||state.version!==world.version||!ids(state.owned)||!state.owned.length||
    !ids(state.border)||!ids(state.known)||!Array.isArray(state.rivals)||state.rivals.length!==2||
    !state.rivals.every(r=>ids(r.lands)&&counts([r.progress]))||!counts([state.turn,state.rng])||
    (!state.sandbox&&state.turn>40)||typeof state.end!=='string'||!Array.isArray(state.log)||!Array.isArray(state.orders)||
    !state.progress||!counts(Object.values(state.progress))||!Array.isArray(state.towns)||
    (!state.towns.length&&!state.end))throw Error('Incompatible campaign')
 for(const t of state.towns){
   if(!state.owned.includes(t.id)||!counts([t.pop,t.food,t.wood,t.farms])||
      !t.pop)
     throw Error('Invalid settlement')
 }
 // The atlas is rebuilt from the seed. Only new campaigns have founding forage.
 startingSites(world,state)
 if(state.foundingForage===true)Z.foundingForage(world,state.owned[0])
 if((state.schema??1)<3&&state.towns.some(t=>!t.land)){
   Z.init(world,state)
 }
 P.initialize(state,K)
 P.validate(state,K)
 P.D.validate(state)
 state.growth??=0
 if(state.growth!=='all'&&!S.valid(state.growth))throw Error('Invalid growth policy')
 const g=state.lastGrowth
 if(g&&(!counts([g.turn,g.births,g.nutrition])||!counts(g.rolls)||g.rolls.some(n=>n<1||n>6)||g.births>Math.floor(S.sum(g.rolls)/6)))throw Error('Invalid winter report')
 K.validate(state)
 if(!state.harvestRules){
   for(const t of state.towns){S.sync(t);Z.migrate(world,state,t)}
   for(const [k,v] of Object.entries(state.spent))if(v.project==='Z_Upgrade'||Z.allowed[v.project])K.cancel(state,k)
   state.orders=state.orders.filter(o=>!['Z_Upgrade','wood','food','hunt','farm'].includes(o.a)&&!Z.allowed[o.a]&&!o.work)
   state.harvestRules=1
   state.log.push('New camp rules · Former gatherers are idle. Build camps on resource spots and reassign work.')
 }
 for(const t of state.towns)S.validate(t)
 W.initialize(state)
 W.validate(world,state)
 Z.relocate(state,K.projects)
 Z.validate(world,state,K.projects)
 const orders=state.orders
 state.orders=[]
 for(const o of orders){
   // Before 0.4.5 field orders reserved dice. Release them on import.
   if(W.free(o.a)&&o.plan){
     o.dice=[0,0,0,0,0,0];delete o.plan.split
   }
   if(queue(world,state,o.id,o.a,o.dice,o.plan??o.at,o.work,o.qty))continue
   // The player can unstaff a holy site after queuing a rite. Leave earned
   // progress in place and release this season's dice just as settlement does.
   const d=devotion[o.a]
   if(d&&P.blocked(state,K,d.n,d.verb,o.id)){
     state.log.push('Ritual paused · '+P.blocked(state,K,d.n,d.verb,o.id))
     continue
   }
   throw Error('Invalid order')
 }
 return {world,state}
}
return {W,payment,Work:Labor,start,resume,queue,undo,available,legal,settle,actions,pools,seasons,key,devotion,cost,yieldOf,land,forecast,shelter,growthForecast}
})()
if(typeof module!=='undefined')module.exports=Rules
