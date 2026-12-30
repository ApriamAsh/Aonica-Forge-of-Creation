'use strict'
const War=(()=>{
 const B=typeof module==='undefined'?Battle:require('./battle')
 const K=typeof module==='undefined'?Knowledge:require('./knowledge')
 const Z=K.Z
 const actions={deploy:['Form army',1,[1]],march:['March',1,[1]],assault:['Assault',3,[1]],peace:['Negotiate peace',8,[2,4]]}
 const land=c=>!!c&&!['Ocean','Lake','Glacier','Mountains'].includes(c.biome)
 const enemy=(s,h)=>s.rivals.find(r=>r.lands.includes(h))
 const here=(s,h)=>s.armies.filter(a=>a.hex===h)
 const unit=(s,id)=>s.armies.find(a=>a.id===id)
 const ready=c=>!!c&&c.hp>0&&!c.returning&&!c.training
 const pending=(s,a)=>s.orders.find(o=>o.plan?.army===a.id)
 const stationed=(s,t)=>t.companies.filter(ready)
 const position=(w,h)=>w.cells[h].q+', '+w.cells[h].r
 const held=(s,r)=>r.lands.filter(h=>here(s,h).length)
 const healthyId=i=>Number.isSafeInteger(i)&&i>=0
 const validName=x=>typeof x==='string'&&x.trim().length>0&&x.length<=32
 const groupNames=['March','Assault',...B.names]
 // Breadth first paths use the planet's actual edges, including the wrap.
 function route(w,start,goal,allowed=()=>true){
   const queue=[start],parent=new Map([[start,null]])
   for(const h of queue){
     if(goal(h)){
       const result=[]
       for(let p=h;p!==null;p=parent.get(p))result.push(p)
       return result.reverse()
     }
     for(const i of w.cells[h].neighbors.slice().sort((x,y)=>x-y)){
       if(!parent.has(i)&&land(w.cells[i])&&allowed(i)){parent.set(i,h);queue.push(i)}
     }
   }
   return []
 }
 // Place a reachable neighbouring nation on new worlds where terrain permits.
 // Never move an existing nation's holdings when restoring a campaign.
 function camps(w,homes){
   const [start]=homes,q=[start],dist=new Map([[start,0]])
   for(const h of q)for(const i of w.cells[h].neighbors){
     if(!dist.has(i)&&land(w.cells[i])){dist.set(i,dist.get(h)+1);q.push(i)}
   }
   const near=q.find(h=>dist.get(h)>=8)??(q.length>4?q.at(-1):homes[1])
   const far=homes.slice(1).find(h=>dist.has(h)&&h!==near&&route(w,near,i=>i===h).length>=7)
   return [start,near,far??q.slice().reverse().find(h=>h!==near&&dist.get(h)>=3)??homes.slice(1).find(h=>h!==near)]
 }
 function defend(s,r,h){
   const capital=h===r.lands[0]
   const types=capital?['U_Infantry','U_Slingers']:['U_Militia']
   r.forts[h]=types.map(type=>{
     const p=K.projects[type]
     return {type,id:s.nextGuard++,power:p.power,hp:p.hp,max:p.hp,missed:0}
   })
 }
 function initialize(s){
   s.armies??=[];s.nextArmy??=1;s.nextGuard??=1
   s.losses??={dead:0,wounded:0};s.hospital??=[]
   s.reports??=[]
   for(const r of s.rivals){
     r.war??=false;r.truce??=0;r.routed??=false;r.peace??=0
     r.captives??=0;r.prisoners??=0;r.forts??={}
     for(const h of r.lands)if(!Object.hasOwn(r.forts,h))defend(s,r,h)
   }
 }
 function reveal(w,s,h){
   for(const i of [h,...w.cells[h].neighbors])if(!s.known.includes(i))s.known.push(i)
 }
 function stage(a,h){
   return a.prep?.target===h?a.prep:{target:h,march:0,assault:0}
 }
 function next(s,a,h){
   const r=enemy(s,h)
   return r&&!here(s,h).length?'assault':'march'
 }
 function trail(w,s,a){
   // A scout's bearing offers a first step without charting hidden hexes.
   return route(w,a.hex,h=>!!enemy(s,h)&&!here(s,h).length&&enemy(s,h).truce<=s.turn,h=>!enemy(s,h)||enemy(s,h).truce<=s.turn)[1]
 }
 function line(w,s,a){
   const known=new Set(s.known)
   const path=route(w,a.hex,h=>s.towns.some(t=>t.id===h),h=>known.has(h)&&(!enemy(s,h)||here(s,h).length))
   return path.length?s.towns.find(t=>t.id===path.at(-1)):null
 }
 function upkeep(w,s,t){
   return B.sum(s.armies.filter(a=>line(w,s,a)===t).map(a=>a.companies.length))*6
 }
 function roster(t,ids){
   return Array.isArray(ids)&&ids.length&&new Set(ids).size===ids.length&&ids.every(id=>t.companies.some(c=>c.id===id&&ready(c)))
 }
 function queue(w,s,id,action,dice,plan,left){
   if(s.end||!w.cells[id]||!healthyId(id)||!Array.isArray(dice)||dice.length!==6||!dice.some(Boolean)||
     !dice.every((n,i)=>healthyId(n)&&n<=left[i]&&(!n||i===5||actions[action][2].includes(i))))return false
   const rival=enemy(s,id),other=s.orders.filter(o=>o.plan&&enemy(s,o.id)===rival)
   let order
   if(action==='deploy'){
     const t=s.towns.find(t=>t.id===id)
     if(!t||!validName(plan?.name)||!roster(t,plan.units)||s.orders.some(o=>o.id===id&&['deploy','veteran'].includes(o.a)))return false
     if(t.muster&&(t.muster.name!==plan.name||String(t.muster.units)!==String(plan.units)))return false
     order={name:plan.name.trim(),units:[...plan.units]}
   }else if(action==='peace'){
     if(!rival?.war||!rival.routed||id!==rival.lands[0]||other.some(o=>o.a==='peace'||o.a==='assault'))return false
     order={}
   }else{
     const a=unit(s,plan?.army)
     if(!a||pending(s,a)||!w.cells[a.hex].neighbors.includes(id)||!s.known.includes(id)||!land(w.cells[id])||
       next(s,a,id)!==action||rival?.truce>s.turn)return false
     order={army:a.id}
     if(action==='assault'){
       if(!rival||(!rival.war&&plan.declare!==true)||other.some(o=>o.a==='peace'||o.id===id))return false
       const v=plan.split,prep=stage(a,id)
       if(!Array.isArray(v)||v.length!==5||!v.every(healthyId)||B.sum(v)!==B.sum(dice)||
         v[0]&&prep.march||v[1]&&prep.assault>=3||v.slice(2).some((n,i)=>n&&!a.companies.some(c=>B.group(c)===i)))return false
       order.split=[...v];order.declare=plan.declare===true
     }
   }
   s.orders.push({id,a:action,dice:[...dice],plan:order})
   return true
 }
 function cancelMuster(s,t){
   if(s.end||!s.towns.includes(t)||!t.muster||s.orders.some(o=>o.a==='deploy'&&o.id===t.id))return false
   delete t.muster;return true
 }
 function garrison(s,a){
   const t=s.towns.find(t=>t.id===a?.hex)
   if(s.end||!t||!s.armies.includes(a)||pending(s,a))return false
   for(const c of a.companies){
     t.food+=6*c.packs;delete c.packs
     t.companies.push(c)
   }
   s.armies.splice(s.armies.indexOf(a),1)
   return true
 }
 function combine(s,a,b){
   if(s.end||!s.armies.includes(a)||!s.armies.includes(b)||a===b||a.hex!==b.hex||pending(s,a)||pending(s,b))return false
   a.companies.push(...b.companies);s.armies.splice(s.armies.indexOf(b),1)
   a.prep=null;return true
 }
 // Supply is charged exactly once per field company, before the march.
 // Draw local liquid first, then deliver only the same liquid along the
 // supply line. All armies share one ledger of unused capacity per hex.
 function demand(s,c,n=1){
   return Object.fromEntries(Object.entries(Z.B.rates(s,c)).map(([key,v])=>[key,Z.B.round(v*2*n)]))
 }
 function supply(w,s){
   const spare=new Map(),restock=[]
   function surplus(h){
     if(!spare.has(h)){
       const owner=Z.owner(s,h)
       const free=owner?Object.fromEntries(K.liquids(s,owner,h).rows.map(l=>[l.kind,Math.max(0,l.left)])):{...w.cells[h].liquids}
       spare.set(h,free)
     }
     return spare.get(h)
   }
   for(const a of s.armies.slice().sort((a,b)=>a.id-b.id)){
     const t=line(w,s,a),h=a.hex,stock=surplus(h),depot=t&&h!==t.id?surplus(t.id):{}
     const needs=Object.entries(demand(s,w.cells[h]))
     for(const u of a.companies){
       const supplied=t&&t.food>=6&&needs.every(([k,n])=>(stock[k]||0)+(depot[k]||0)+.0001>=n)
       if(supplied){
         for(const [k,n] of needs){
           const local=Math.min(n,stock[k]||0)
           stock[k]=Z.B.round((stock[k]||0)-local)
           if(local<n)depot[k]=Z.B.round((depot[k]||0)-(n-local))
         }
         t.food-=6
         restock.push({t,u})
       }else if(u.packs)u.packs--
       else{
         if(++u.missed>=2)u.hp=Math.max(0,u.hp-2)
         continue
       }
       u.missed=0
       if(t?.id===h)u.hp=Math.min(u.max,u.hp+2)
     }
     const lost=a.companies.filter(c=>!c.hp).length
     if(lost){remnants(s,lost,false,null);a.companies=a.companies.filter(c=>c.hp);s.log.push(a.name+' · '+lost+(lost===1?' company':' companies')+' lost to shortages')}
     if(a.companies.some(c=>c.missed))s.log.push(a.name+' · short of supplies, reduced power')
   }
   // Feed all available companies before loading extra carried rations.
   for(const level of [1,2])for(const {t,u} of restock)if(u.packs<level&&t.food>=6){t.food-=6;u.packs++}
   s.armies=s.armies.filter(a=>a.companies.length)
 }
 function remnants(s,count,captured,r){
   s.losses.dead+=count*50
   if(captured)r.prisoners+=count*50
   else if(count){s.hospital.push({people:count*50,left:2});s.losses.wounded+=count*50}
 }
 function hospital(s){
   const t=s.towns[0]
   if(!t)return
   for(const x of s.hospital){
     const n=Math.ceil(x.people/100)*6
     if(t.food<n)continue
     t.food-=n
     if(!--x.left){
       s.losses.wounded-=x.people
       t.recovered=(t.recovered||0)+x.people
       s.log.push(t.name+' · '+x.people+' wounded returned to civilian life')
     }
   }
   s.hospital=s.hospital.filter(x=>x.left)
   while(t.recovered>=100){t.recovered-=100;t.pop++}
 }
 function rollPool(s,roll,n){
   const values=Array.from({length:n},()=>roll(s))
   return {values,hits:Math.floor(B.sum(values)/6)}
 }
 function deploy(s,o,successes){
   const t=s.towns.find(t=>t.id===o.id),{name,units}=o.plan
   if(!t||!roster(t,units))return
   const done=(t.muster?.done||0)+successes
   if(done<units.length){
     t.muster={name,units,done}
     s.log.push(name+' · mustering '+done+' / '+units.length)
     return
   }
   const companies=t.companies.filter(c=>units.includes(c.id))
   t.companies=t.companies.filter(c=>!units.includes(c.id))
   for(const c of companies){c.home??=t.id;c.packs=0}
   delete t.muster
   s.armies.push({name,id:s.nextArmy++,hex:t.id,companies,prep:null})
   s.log.push(name+' formed at '+t.name+' · '+companies.length+' companies')
 }
 function returnHome(w,s,a){
   const path=route(w,a.hex,h=>s.owned.includes(h),h=>!enemy(s,h)||here(s,h).length)
   if(!path.length)return false
   a.hex=path.at(-1);a.prep=null
   reveal(w,s,a.hex);return true
 }
 function peace(w,s,r,hits){
   r.peace+=hits
   if(r.peace<8){s.log.push(r.name+' · peace talks '+r.peace+' / 8');return}
   for(const a of s.armies){
     if(r.lands.includes(a.hex)){
       if(!returnHome(w,s,a)){a.hex=s.towns[0].id;a.prep=null}
     }
     if(r.lands.includes(a.prep?.target))a.prep=null
   }
   if(r.prisoners){
     s.hospital.push({people:r.prisoners,left:2});s.losses.wounded+=r.prisoners
   }
   r.captives=0;r.prisoners=0;r.truce=s.turn+5;r.war=false;r.routed=false;r.peace=0
   s.log.push('Peace with '+r.name+' · territory and prisoners returned, four seasons of truce')
 }
 function clash(w,s,a,r,h,hits,roll,retreats){
   const defenders=r.forts[h],prisoners=r.prisoners,captives=r.captives
   a.lastBattle=s.turn
   const reply=B.names.map((_,i)=>rollPool(s,roll,defenders.some(c=>B.group(c)===i)?2:0))
   const result=B.resolve(a.companies,defenders,hits,reply.map(x=>x.hits))
   const {us,them,win,loss,dealt,taken}=result
   remnants(s,us.fallen,loss,r)
   if(win)r.captives+=them.fallen*50
   a.companies=us.live;r.forts[h]=them.live
   let verdict='Line held'
   if(us.rout){
     a.prep=null
     if(loss)r.prisoners+=a.companies.splice(0,Math.floor(a.companies.length/2)).length*100
     if(a.companies.length&&!returnHome(w,s,a)){
       if(loss)r.prisoners+=100*a.companies.length
       else{a.hex=s.towns[0].id;reveal(w,s,a.hex)}
       if(loss)a.companies=[]
     }
     verdict=loss?'Defeat':'Mutual rout'
   }
   if(them.rout){
     if(win)r.captives+=them.live.splice(0,Math.floor(them.live.length/2)).length*100
     const away=route(w,h,i=>i!==h&&r.lands.includes(i)&&!here(s,i).length,i=>!s.owned.includes(i)&&!here(s,i).length)
     if(away.length){
       retreats.push({r,from:h,units:them.live})
       r.forts[h]=[]
     }else if(win){r.captives+=them.live.length*100;r.forts[h]=[]}
   }
   if(win){
     a.hex=h;a.prep=null;r.routed=true;verdict='Victory · occupied'
     reveal(w,s,h)
   }
   s.log.push(a.name+' vs '+r.name+' · '+verdict+' at '+position(w,h)+' · '+dealt+' damage dealt, '+taken+' taken')
   s.log.push('Enemy rolls '+reply.map((x,i)=>x.values.length?B.names[i]+' ['+x.values.join(' ')+']':'').filter(Boolean).join(' · ')+
     ' · Companies fallen '+us.fallen+' friendly / '+them.fallen+' enemy')
   s.reports.unshift({turn:s.turn,hex:h,name:a.name,enemy:r.name,verdict,dealt,taken,ours:us.fallen,theirs:them.fallen,army:a.id,prisoners:r.prisoners-prisoners,captives:r.captives-captives})
   s.reports.length=Math.min(12,s.reports.length)
 }
 function assault(w,s,a,o,roll,retreats){
   const h=o.id,r=enemy(s,h),p=stage(a,h)
   const rolls=o.plan.split.map(n=>rollPool(s,roll,n))
   s.log.push(a.name+' · '+rolls.map((x,i)=>x.values.length?groupNames[i]+' ['+x.values.join(' ')+'] → '+x.hits:'').filter(Boolean).join(' · '))
   p.march=Math.min(1,p.march+rolls[0].hits)
   p.assault=Math.min(3,p.assault+rolls[1].hits)
   a.prep=p
   if(!p.march||p.assault<3||r.forts[h].length&&!B.sum(o.plan.split.slice(2))){
     s.log.push(a.name+' · approach '+p.march+'/1 · assault '+p.assault+'/3 · held position')
     return
   }
   clash(w,s,a,r,h,rolls.slice(2).map(x=>x.hits),roll,retreats)
 }
 function resolve(w,s,roll){
   const plans=s.orders.filter(o=>o.plan),retreats=[]
   const orders=plans.slice().sort((x,y)=>x.id-y.id||(x.plan.army||0)-(y.plan.army||0))
   for(const o of orders)if(o.a==='assault'){
     const r=enemy(s,o.id)
     if(!r.war){r.war=true;s.log.push('War declared on '+r.name)}
   }
   for(const o of orders)if(o.a==='deploy'){
     const {hits,values}=rollPool(s,roll,B.sum(o.dice))
     s.log.push('Deploy ['+values.join(' ')+'] → '+hits)
     deploy(s,o,hits)
   }
   hospital(s)
   supply(w,s)
   for(const o of orders){
     if(o.a==='deploy'||o.a==='peace')continue
     const a=unit(s,o.plan.army)
     if(!a)continue
     if(o.a==='assault')assault(w,s,a,o,roll,retreats)
     else{
       const {values,hits}=rollPool(s,roll,B.sum(o.dice))
       if(hits){
         a.hex=o.id;a.prep=null;reveal(w,s,a.hex)
       }
       s.log.push(a.name+' · march ['+values.join(' ')+'] · '+(hits?'arrived at '+position(w,a.hex):'held position'))
     }
   }
   s.armies=s.armies.filter(a=>a.companies.length)
   // Arriving survivors cannot be counted a second time in a later battle.
   for(const {r,from,units} of retreats){
     const path=route(w,from,h=>h!==from&&r.lands.includes(h)&&!here(s,h).length,h=>!s.owned.includes(h)&&!here(s,h).length)
     if(path.length)r.forts[path.at(-1)].push(...units)
     else if(here(s,from).length)r.captives+=100*units.length
     else r.forts[from].push(...units)
   }
   for(const o of orders)if(o.a==='peace'){
     const {values,hits}=rollPool(s,roll,B.sum(o.dice))
     s.log.push('Negotiate ['+values.join(' ')+'] → '+hits)
     peace(w,s,enemy(s,o.id),hits)
   }
 }
 function update(s,r){
   if(s.turn%4===3&&!here(s,r.lands[0]).length){
     for(const h of r.lands){
       if(!r.forts[h].length&&!here(s,h).length)defend(s,r,h)
     }
   }
 }
 function validate(w,s){
   const bad=()=>{throw Error('Invalid military records')}
   const claimed=new Set(s.owned),units=new Set(),armies=new Set(),guards=new Set()
   const soldier=(c,set,limit)=>{
     if(!healthyId(c.id)||c.id<1||c.id>=limit||set.has(c.id)||K.projects[c.type]?.kind!=='U'||
       ![c.hp,c.max,c.power,c.missed].every(healthyId)||!c.hp||c.hp>c.max||!c.power)bad()
     set.add(c.id)
   }
   if(!Array.isArray(s.armies)||!Array.isArray(s.reports)||s.reports.length>12||!Array.isArray(s.hospital)||
     ![s.nextGuard,s.nextCompany,s.nextArmy,s.losses.dead,s.losses.wounded].every(healthyId))bad()
   for(const t of s.towns){
     for(const c of t.companies)soldier(c,units,s.nextCompany)
     if(t.muster&&(!validName(t.muster.name)||!roster(t,t.muster.units)||!healthyId(t.muster.done)||t.muster.done>=t.muster.units.length))bad()
   }
   for(const r of s.rivals){
     if(!r.lands.length||typeof r.war!=='boolean'||![r.truce,r.peace,r.captives,r.prisoners].every(healthyId)||r.peace>=8)bad()
     for(const h of r.lands){
       if(claimed.has(h)||!land(w.cells[h])||!Array.isArray(r.forts[h]))bad()
       claimed.add(h)
       for(const c of r.forts[h])soldier(c,guards,s.nextGuard)
     }
   }
   for(const a of s.armies){
     const r=enemy(s,a.hex),p=a.prep
     if(!healthyId(a.id)||!a.id||a.id>=s.nextArmy||armies.has(a.id)||!validName(a.name)||!land(w.cells[a.hex])||
       !s.known.includes(a.hex)||!a.companies.length||r&&(!r.war||r.forts[a.hex].length))bad()
     armies.add(a.id)
     for(const c of a.companies){
       soldier(c,units,s.nextCompany)
       if(!ready(c)||!healthyId(c.packs)||c.packs>2||!s.owned.includes(c.home))bad()
     }
     if(p&&(!w.cells[a.hex].neighbors.includes(p.target)||!enemy(s,p.target)?.war||
        ![0,1].includes(p.march)||!healthyId(p.assault)||p.assault>3))bad()
   }
   for(const x of s.reports)if(!w.cells[x.hex]||!validName(x.name)||!validName(x.enemy)||!validName(x.verdict)||
       ![x.turn,x.dealt,x.taken,x.ours,x.theirs,x.army,x.prisoners,x.captives].every(healthyId))bad()
   for(const x of s.hospital)if(!healthyId(x.people)||![1,2].includes(x.left))bad()
 }
 return {B,actions,land,enemy,here,unit,held,pending,ready,stationed,position,camps,initialize,defend,route,stage,next,trail,line,upkeep,
   demand,queue,cancelMuster,garrison,combine,resolve,update,validate}
})()
if(typeof module!=='undefined')module.exports=War
