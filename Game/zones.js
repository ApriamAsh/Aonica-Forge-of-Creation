'use strict'
// A claimed hex belongs to a working town. Addresses are hex:zone:slot.
// Deposits and landmarks retain their generated position when a town is founded.
const Zones=(()=>{
const B=typeof module==='undefined'?Blood:require('./blood')
const E=typeof module==='undefined'?Equipment:require('./equipment')
const S=typeof module==='undefined'?Stores:require('./stores')
const core=['B_Well']
const titles={bare:'Bare gathering spot'}
const camps={Hunt:'Hunting lodge',Farm:'Farmstead',Fish:'Fishing camp',Grove:'Orchard',Timber:'Logging camp',Stone:'Stone pit',Mine:'Ore mine',Fibre:'Gatherers’ camp',Crystal:'Crystal dig',Tap:'Tapping station',Rift:'Rift observatory',Forage:'Foraging camp'}
function camp(w,e){
 const site=w.cells[e.hex].sites[e.z],k=natural(w,e)[0]
 if(site?.category==='Animals')return 'Hunt'
 if(site?.category==='Water'||site?.type==='Saltwater')return 'Fish'
 if(site?.category==='Crops'&&k==='food')return 'Farm'
 if(site?.category==='Trees'&&k==='food')return 'Grove'
 return {food:'Forage',wood:'Timber',stone:'Stone',metal:'Mine',fibre:'Fibre',study:'Crystal',mana:'Rift',craft:'Tap'}[k]
}
function mode(s,t,at,herd){
 const e=get(t,at)
 if(herd&&s.orders.some(o=>o.a==='hunt'&&o.id===t.id)&&!crew(t).some(x=>x.job.camp==='Hunt'&&!x.job.herd&&x.at!==at))return false
 if(s.end||!s.towns.includes(t)||e?.job?.camp!=='Hunt'||!s.knowledge.includes('S07')||typeof herd!=='boolean')return false
 e.job.herd=herd
 return true
}
const allowed={B_Field:['Farm','Forage','Grove'],B_Forestry_Lodge:['Timber'],B_Quarry:['Stone'],B_Deep_Shaft:['Stone','Mine'],B_Pen:['Hunt'],B_Pasture:['Hunt'],B_Animal_Traps:['Hunt'],B_Fish_Traps:['Fish'],B_Mana_Tap:['Rift','Crystal'],B_Apiary:['Farm','Grove','Forage']}
// These attachments need a matching camp, but the camp can be idle.
const passive={B_Animal_Traps:'meat',B_Fish_Traps:'fish',B_Mana_Tap:'mana'}
function supports(e,p){
 const required=allowed[p.id]
 return required?required.includes(e.zone.slots[0]?.camp):e.zone.kind==='district'
}
function active(e,p){
 return !allowed[p.id]||supports(e,p)&&(!!passive[p.id]||!!e.zone.slots[0].workers)
}
const categories={
 Animals:['food',10],Crops:['food',12],Trees:['wood',9],Water:['food',8],Liquids:['craft',2],
 Minerals:['stone',5],Stones:['stone',6],'Crystals/Gems':['study',2],
 'Herbs/Mushrooms':['fibre',5],Volatiles:['craft',2],Anomaly:['mana',2]
}
// Seed the missing primary foods only. Hunting byproducts alone may never
// yield a full winter serving with the founding technology and workforce.
function foundingForage(w,hex){
 const cell=w.cells[hex],sources=new Map()
 for(const [z,zone] of cell.zones.entries()){
   if(zone.kind==='empty'||natural(w,{hex,z})[0]!=='food')continue
   const food=S.foodAt(cell,z,camp(w,{hex,z}))
   if(!sources.has(food))sources.set(food,z)
 }
 // At most six generated deposits and one feature. Fill from the far end
 // so all original sites stay put and the first open zone remains for housing.
 for(const [food,name] of [['fruit','Wild fruit grove'],['vegetables','Wild root patch'],['grain','Wild grain meadow']]){
   if(sources.size>=3)break
   if(sources.has(food))continue
   const z=cell.zones.findLastIndex(zone=>zone.kind==='empty')
   if(z<0)throw Error('Insufficient open land for founding forage')
   cell.zones[z]={kind:'landmark',name,food}
   sources.set(food,z)
 }
 return [...sources].slice(0,3).map(([food,z])=>S.food[food]+' (zone '+(z+1)+')').join(', ')
}
function owner(s,hex){return s.towns.find(t=>t.land[hex])}
function create(w,t,hex){
 t.climate[hex]=B.climate(w.cells[hex])
 t.land[hex]=w.cells[hex].zones.map(({kind},i)=>{
   const natural=kind!=='empty'
   return {kind,tier:S.tier(w.cells[hex].sites[i]?.quality),source:w.cells[hex].sites[i]?.liquid||null,slots:[natural?{id:'bare',workers:0}:null,null,null]}
 })
}
function entries(t,only){
 const out=[]
 for(const hex of only===undefined?Object.keys(t.land):[only]){
    for(const [z,zone] of t.land[hex].entries())for(const [i,job] of zone.slots.entries()){
       out.push({hex:+hex,z,i,zone,job,at:[hex,z,i].join(':')})
    }
 }
 return out
}
function get(t,at){
 if(typeof at!=='string'||!/^\d+:\d{1,2}:[0-2]$/.test(at))return
 const [hex,z,i]=at.split(':').map(Number),zone=t.land[hex]?.[z]
 if(zone&&at===[hex,z,i].join(':'))return {hex,z,i,zone,job:zone.slots[i],at}
}
function name(w,e){
 if(e.zone.stone)return 'Stone outcrop'
 return e.zone.kind==='district'?'District '+(e.z+1):w.cells[e.hex].zones[e.z].name
}
const label=(w,e,projects)=>e.job.id==='gather'?camps[e.job.camp]+' · '+name(w,e):titles[e.job.id]||projects[e.job.id].name
const crew=t=>entries(t).filter(e=>e.job?.workers)
const idle=t=>t.pop-crew(t).reduce((n,e)=>n+e.job.workers,0)
const buildings=t=>entries(t).filter(e=>e.job?.id.startsWith('B_'))
const has=(t,id,staffed=false)=>buildings(t).some(e=>e.job.id===id&&t.damage!==e.at&&(!staffed||e.job.workers&&active(e,{id})))
function nearest(w,s,hex){
 const seen=new Set([hex])
 for(const id of seen){
   const t=s.towns.find(t=>t.id===id)
   if(t)return t
   for(const n of w.cells[id].neighbors)seen.add(n)
 }
}
// Give crowded settlements additional land without renumbering existing addresses.
function develop(zones,kind){
 let zone=zones.find(z=>z.kind==='empty')
 if(!zone){zone={source:null,slots:[null,null,null]};zones.push(zone)}
 zone.kind=kind
 return zone
}
function civicSlot(t,hex,reserved=new Set()){
 const find=()=>entries(t,hex).find(e=>e.zone.kind==='district'&&!e.job&&!reserved.has(e.at))
 const e=find()
 if(e)return e
 develop(t.land[hex],'district')
 return find()
}
function relocate(s,projects){
 // Old civic workplaces, their staff and tools, and unfinished plans stay on the same hex.
 const plans=[...Object.values(s.spent),...s.orders].filter(o=>o.at)
 const reserved=new Set(plans.map(o=>o.at))
 for(const t of s.towns){
   const move=(at,job)=>{
     const e=get(t,at)
     if(!e||e.zone.kind==='district')return
     const dest=civicSlot(t,e.hex,reserved)
     reserved.add(dest.at)
     if(job){dest.zone.slots[dest.i]=job;e.zone.slots[e.i]=null}
     if(t.damage===at)t.damage=dest.at
     for(const plan of plans)if(plan.at===at)plan.at=dest.at
   }
   for(const e of buildings(t))if(!allowed[e.job.id])move(e.at,e.job)
   for(const plan of plans){
     const id=plan.project??plan.a
     if(projects[id]?.kind==='B'&&!allowed[id])move(plan.at)
   }
 }
}
function foundation(w,t,old){
 t.land={}
 t.climate={[t.id]:B.climate(w.cells[t.id])}
 t.harvest={}
 t.rainfall=[]
 delete t.water
 if(old){
   for(const e of entries(old,t.id))if(e.job&&!e.job.camp)E.release(old,e.job)
   t.land[t.id]=old.land[t.id];delete old.land[t.id];delete old.climate[t.id]
   for(const {job} of entries(t))if(job)job.workers=0
   if(old.damage?.startsWith(t.id+':')){t.damage=old.damage;old.damage=null}
 }else create(w,t,t.id)
 if(!Array.isArray(t.jobs)||t.jobs.length!==3||!t.jobs.every(n=>Number.isSafeInteger(n)&&n>=0)||t.jobs.reduce((a,b)=>a+b,0)>t.pop)throw Error('Invalid original workforce')
 const zones=t.land[t.id]
 for(const id of [...core,...t.buildings]){
   const e=civicSlot(t,t.id)
   e.zone.slots[e.i]={id,workers:0}
   if(t.damage===id)t.damage=e.at
 }
 let pit=entries(t,t.id).find(e=>!e.i&&e.zone.kind==='deposit'&&camp(w,e)==='Stone')?.zone
 if(!pit){
   pit=develop(zones,'deposit')
   pit.stone=true
 }
 if(!pit.slots[0]?.camp)pit.slots[0]={id:'gather',camp:'Stone',workers:0,level:1}
 while(zones.filter(z=>z.kind==='district'&&z.slots.every(x=>!x)).length<2)develop(zones,'district')
 delete t.jobs;delete t.buildings
}
function init(w,s){
 for(const t of s.towns)foundation(w,t)
 if(s.towns.length)for(const hex of s.owned)if(!owner(s,hex))create(w,nearest(w,s,hex),hex)
 for(const v of Object.values(s.spent)){
   if(!v.project.startsWith('B_'))continue
   const t=s.towns.find(t=>t.id===v.town)
   v.at=freeSpots(s,t)[0]?.at
 }
}
function taken(s,at){
 return Object.values(s.spent).find(v=>v.at===at)?.project||s.orders.find(o=>o.at===at)?.a
}
function freeSpots(s,t){
 return entries(t).filter(e=>e.zone.kind!=='empty'&&!e.job&&!taken(s,e.at)&&!s.orders.some(o=>o.a==='found'&&o.id===e.hex))
}
function target(s,t,p,at){
 return at??s.spent[p.id+':'+t.id]?.at??(p.kind==='B'?freeSpots(s,t).find(e=>supports(e,p))?.at:undefined)
}
function blocked(s,t,p,at,checkingHold=false){
 const e=get(t,at)
 if(!e)return 'Choose a free slot or establish a district'
 if(s.orders.some(o=>o.a==='found'&&o.id===e.hex))return 'Settlement founding is pending'
 const hold=s.spent[p.id+':'+t.id]
 if(hold&&hold.at!==at)return 'Resume the original project first'
 if(!checkingHold&&taken(s,at)&&!hold)return 'Slot reserved'
 if(p.kind==='B')return e.zone.kind==='empty'?'Establish a district first':e.job?'Slot occupied':!supports(e,p)?!allowed[p.id]?'Requires a district':'Build beside '+allowed[p.id].map(k=>camps[k]).join(' or ')+' on its resource spot':''
 if(p.id==='Z_Expand')return !e.job||!checkingHold&&t.damage===at?'Choose a working building':e.job.upgrade>=5?'Maximum level reached':''
 if(e.i!==0)return 'Invalid zone address'
 if(p.id==='Z_District')return e.zone.kind==='empty'?'':'Land already occupied'
 if(p.camp)return e.job?.id==='bare'?'':'Choose a bare gathering spot'
 if(e.job?.id!=='gather')return 'Build a gathering camp first'
 return e.job.level>=6?'Camp at maximum level':''
}
function complete(t,p,at){
 const {zone,i}=get(t,at)
 if(p.kind==='B')zone.slots[i]={id:p.id,workers:0}
 else if(p.id==='Z_District')zone.kind='district'
 else if(p.id==='Z_Expand')zone.slots[i].upgrade=(zone.slots[i].upgrade||0)+1
 else if(p.camp)zone.slots[i]={id:'gather',camp:p.camp,level:1,workers:0}
 else zone.slots[i].level++
}
function roomToFound(s,id){
 const t=owner(s,id)
 return !t||
   ![...s.orders,...Object.values(s.spent)].some(o=>o.at?.startsWith(id+':'))
}
function plant(s,t,at,key){
 const e=get(t,at)
 if(s.end||!s.towns.includes(t)||e?.job?.id!=='B_Field'||!B.cropAllowed(t.climate[e.hex],key))return false
 e.job.crop=key
 return true
}
function capacity(e){return e.job.id==='bare'?0:e.job.id==='gather'?2:1}
function move(s,t,from,to){
 if(s.end||!s.towns.includes(t)||from===to)return false
 const a=get(t,from),b=get(t,to)
 if(from?!a?.job?.workers:idle(t)<1)return false
 if(to&&(!b?.job||b.job.workers>=capacity(b)||t.damage===to))return false
 const available=idle(t)
 if(a)a.job.workers--
 if(b)b.job.workers++
 const staffed=crew(t).filter(e=>e.job.camp)
 const ready={hunt:()=>staffed.some(e=>e.job.camp==='Hunt'&&!e.job.herd),
   farm:()=>staffed.some(e=>e.job.camp==='Farm'),wood:()=>staffed.some(e=>e.job.camp==='Timber'),
   food:()=>staffed.some(e=>['Fish','Grove','Hunt','Farm','Forage'].includes(e.job.camp)),X_Rain:()=>has(t,'B_Field',true)}
 if(s.orders.some(o=>o.id===t.id&&ready[o.a]&&!ready[o.a]())){
    if(a)a.job.workers++
    if(b)b.job.workers--
    return false
 }
 // Camp implements stay on site, regardless of the shift. Other tools travel with pops.
 if(a?.job.id!=='gather'){
   const src=a?.job||t,i=a?a.job.workers:available-1
   if(b?.job.id==='gather')E.recover(t,src,i)
   else E.transfer(src,i,b?.job||t,b?b.job.workers-1:available)
 }
 return true
}
function depart(t,shortHex){
 const local=crew(t).filter(e=>e.hex===shortHex)
 const worker=local.length&&shortHex!==t.id?local[0]:idle(t)===0?(local.length?local:crew(t)).sort((a,b)=>b.job.workers-a.job.workers)[0]:null
 if(worker){worker.job.workers--;if(worker.job.id!=='gather')E.recover(t,worker.job,worker.job.workers)}
 else E.recover(t,t,idle(t)-1)
 t.pop--
}
function natural(w,e){
 if(e.zone?.stone)return ['stone',6]
 const cell=w.cells[e.hex],site=cell.sites[e.z]
 if(site){
    if(site.category==='Minerals'&&!['Pyrite','Ebonite'].includes(site.type))return ['metal',5]
    if(site.type==='Divine Fruit Tree')return ['food',11]
    if(site.type==='Saltwater')return ['food',6]
    if(site.type==='Material Crop'||site.type==='Dye Crop'||site.type==='Sap Pool')return ['fibre',6]
    if(site.type==='Arcana Pool'||site.type==='Godwater')return ['mana',2]
    if(site.type==='Fruit Tree'||site.type==='Arcane Fruit Tree'||site.type==='Edible')return ['food',11]
    return categories[site.category]
 }
 if(cell.zones[e.z]?.food)return ['food',10]
 const n=cell.feature
 if(/Oasis|Water|Basin|Snowdrift|Ice Cave/.test(n))return ['fibre',5]
 if(/Oak|Trunk|Pines|Roots|Windbreak/.test(n))return ['wood',8]
 if(/Scree|Pass|Salt|Dunes|Permafrost|Crevasse/.test(n))return ['stone',5]
 if(/Grass|Reed|Vines|Thorn|Scrub|Lichen|Moss/.test(n))return ['fibre',5]
 return ['food',10]
}
function output(w,s,t,e){
 const c=w.cells[e.hex]
 switch(e.job.id){
   case 'gather':{
     const [item,rate]=natural(w,e)
     const base=rate+(e.job.herd?2:0)+(e.job.camp==='Farm'?2*t.farms:0)
     return [item,Math.floor(base*(1+(e.job.level-1)*.5))]
   }
 }
}
// Named reserves are distinct from the direct food, materials and order bonuses.
function commodity(site){return site.category==='Water'?'Fish':site.type}
function harvestRate(site,level){return (1+Math.floor((site.amount-1)/4))*level}
// Old unbuilt jobs are retired on import. Return equipment and idle their pops.
function migrate(w,s,t){
 for(const e of entries(t)){
   const j=e.job
   delete e.zone.level
   if(!j)continue
   if(['forage','timber','gather'].includes(j.id)){
     E.release(t,j)
     e.zone.slots[e.i]=j.id==='gather'?{id:'bare',workers:0}:null
   }
 }
}
function yields(w,s,t){
 const totals={}
 for(const e of crew(t)){
    const pair=output(w,s,t,e)
    if(pair)totals[pair[0]]=(totals[pair[0]]||0)+pair[1]*e.job.workers+E.boost(w,e,null,pair,pair[0])
 }
 return totals
}
function validate(w,s,projects){
 const seen=new Set(),holds=new Set()
 const invalid=()=>{throw Error('Invalid land or work assignment')}
 for(const t of s.towns){
   if(!Array.isArray(t.rainfall)||t.rainfall.some(r=>!Number.isInteger(r.until)||!Number.isInteger(r.n)||r.n<0)||!t.land?.[t.id]||!t.harvest||Object.values(t.harvest).some(n=>!Number.isSafeInteger(n)||n<0))invalid()
   for(const [id,zones] of Object.entries(t.land)){
     if(JSON.stringify(B.climate(w.cells[id]))!==JSON.stringify(t.climate[id])||!s.owned.includes(+id)||String(+id)!==id||seen.has(+id)||zones.length<w.cells[id].zones.length||zones.length>24)invalid()
     seen.add(+id)
     for(const [i,z] of zones.entries()){
       const original=w.cells[id].zones[i]?.kind??'empty'
       if(z.stone&&(z.stone!==true||original!=='empty')||i>=w.cells[id].zones.length&&!z.stone&&z.kind!=='district')invalid()
       const origin=z.stone?'deposit':original,natural=origin!=='empty'
       if((z.tier??1)!==S.tier(w.cells[id].sites[i]?.quality))invalid()
       if(z.source!==(w.cells[id].sites[i]?.liquid||null))invalid()
       if(natural?z.kind!==origin||!['bare','gather'].includes(z.slots[0]?.id):!['empty','district'].includes(z.kind))invalid()
       if(z.slots.length!==3||z.kind==='empty'&&z.slots.some(Boolean))invalid()
     }
   }
   E.validate(t,idle(t))
   for(const e of entries(t)){
     if(e.job===null)continue
     const {id,workers}=e.job
     E.validate(e.job,id==='gather'?1:workers)
     if(['bare','gather'].includes(id)){
       if(e.i!==0||!['deposit','landmark'].includes(e.zone.kind))invalid()
       if(id==='bare'&&(e.job.camp||e.job.kits||e.job.level))invalid()
       if(id==='gather'&&(e.job.camp!==camp(w,e)||![1,2,3,4,5,6].includes(e.job.level)||e.job.herd&&(e.job.camp!=='Hunt'||!s.knowledge.includes('S07'))))invalid()
     }else if(projects[id]?.kind!=='B'||!allowed[id]&&e.zone.kind!=='district')invalid()
     if(![0,1,2,3,4,5].includes(e.job.upgrade??0))invalid()
     if(id==='B_Field'&&!B.cropAllowed(t.climate[e.hex],e.job.crop??'grain'))invalid()
     if(!Number.isSafeInteger(workers)||workers<0||workers>capacity(e))invalid()
   }
   if(idle(t)<0||t.damage&&!get(t,t.damage)?.job?.id.startsWith('B_'))invalid()
 }
 if(s.towns.length&&seen.size!==s.owned.length)invalid()
 for(const v of Object.values(s.spent)){
   const t=s.towns.find(t=>t.id===v.town),p=projects[v.project]
   if(!['B','Z'].includes(p.kind))continue
   if(p.camp&&(!get(t,v.at)||camp(w,get(t,v.at))!==p.camp))invalid()
   if(holds.has(v.at)||blocked(s,t,p,v.at,true))invalid()
   holds.add(v.at)
 }
}
return {B,E,S,relocate,plant,core,titles,foundingForage,owner,create,entries,get,name,label,crew,idle,buildings,has,nearest,foundation,init,taken,freeSpots,
        target,blocked,complete,roomToFound,capacity,move,depart,output,yields,commodity,harvestRate,validate,camp,camps,allowed,passive,supports,active,mode,migrate}
})()
if(typeof module!=='undefined')module.exports=Zones
