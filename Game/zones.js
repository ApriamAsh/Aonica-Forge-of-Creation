'use strict'
// A claimed hex belongs to a working town. Addresses are hex:zone:slot.
// Deposits and landmarks retain their generated position when a town is founded.
const Zones=(()=>{
const B=typeof module==='undefined'?Blood:require('./blood')
const E=typeof module==='undefined'?Equipment:require('./equipment')
const core=['forage','B_Well','timber']
const titles={forage:'Foragers’ lodge',timber:'Timber yard'}
const categories={
 Animals:['food',10],Crops:['food',12],Trees:['wood',9],Water:['food',8],Liquids:['craft',2],
 Minerals:['stone',5],Stones:['stone',6],'Crystals/Gems':['study',2],
 'Herbs/Mushrooms':['fibre',5],Volatiles:['craft',2],Anomaly:['mana',2]
}
function owner(s,hex){return s.towns.find(t=>t.land[hex])}
function create(w,t,hex){
 t.climate[hex]=B.climate(w.cells[hex])
 t.land[hex]=w.cells[hex].zones.map(({kind},i)=>{
   const natural=kind!=='empty'
   return {kind,source:w.cells[hex].sites[i]?.liquid||null,level:natural?1:0,slots:[natural?{id:'gather',workers:0}:null,null,null]}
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
 if(typeof at!=='string'||!/^\d+:[0-9]:[0-2]$/.test(at))return
 const [hex,z,i]=at.split(':').map(Number),zone=t.land[hex]?.[z]
 if(zone&&at===[hex,z,i].join(':'))return {hex,z,i,zone,job:zone.slots[i],at}
}
function name(w,e){
 return e.zone.kind==='district'?'District '+(e.z+1):w.cells[e.hex].zones[e.z].name
}
const label=(w,e,projects)=>e.job.id==='gather'?name(w,e):titles[e.job.id]||projects[e.job.id].name
const crew=t=>entries(t).filter(e=>e.job?.workers)
const idle=t=>t.pop-crew(t).reduce((n,e)=>n+e.job.workers,0)
const buildings=t=>entries(t).filter(e=>e.job?.id.startsWith('B_'))
const has=(t,id,staffed=false)=>buildings(t).some(e=>e.job.id===id&&t.damage!==e.at&&(!staffed||e.job.workers))
function nearest(w,s,hex){
 const seen=new Set([hex])
 for(const id of seen){
   const t=s.towns.find(t=>t.id===id)
   if(t)return t
   for(const n of w.cells[id].neighbors)seen.add(n)
 }
}
function foundation(w,t,old){
 t.land={}
 t.climate={[t.id]:B.climate(w.cells[t.id])}
 t.harvest={}
 t.rainfall=[]
 delete t.water
 if(old){
   for(const e of entries(old,t.id))if(e.job)E.release(old,e.job)
   t.land[t.id]=old.land[t.id];delete old.land[t.id];delete old.climate[t.id]
   for(const {job} of entries(t))if(job)job.workers=0
   if(old.damage?.startsWith(t.id+':')){t.damage=old.damage;old.damage=null}
 }else create(w,t,t.id)
 // Keep basic services together. Attach huts to existing zones before opening more districts.
 const townZone=t.land[t.id].find(z=>z.kind==='empty')
 const rank=e=>e.zone===townZone?0:e.zone.kind==='empty'?2:1
 const free=entries(t).filter(e=>!e.job).sort((a,b)=>rank(a)-rank(b))
 const place=(id,workers)=>{
   const e=free.shift()
   if(!e)return false
   if(e.zone.kind==='empty')e.zone.kind='district'
   e.zone.slots[e.i]={id,workers}
   if(t.damage===id)t.damage=e.at
   return true
 }
 if(!Array.isArray(t.jobs)||t.jobs.length!==3||!t.jobs.every(n=>Number.isSafeInteger(n)&&n>=0)||t.jobs.reduce((a,b)=>a+b,0)>t.pop)throw Error('Invalid original workforce')
 core.forEach((id,j)=>place(id,id==='B_Well'?0:t.jobs[j]))
 for(const id of t.buildings)if(!place(id,0))throw Error('Too many buildings for ten zones')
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
 return at??s.spent[p.id+':'+t.id]?.at??(p.kind==='B'?freeSpots(s,t)[0]?.at:undefined)
}
function blocked(s,t,p,at,checkingHold=false){
 const e=get(t,at)
 if(!e)return 'Choose a free slot or establish a district'
 if(s.orders.some(o=>o.a==='found'&&o.id===e.hex))return 'Settlement founding is pending'
 const hold=s.spent[p.id+':'+t.id]
 if(hold&&hold.at!==at)return 'Resume the original project first'
 if(!checkingHold&&taken(s,at)&&!hold)return 'Slot reserved'
 if(p.kind==='B')return e.zone.kind==='empty'?'Establish a district first':e.job?'Slot occupied':''
 if(p.id==='Z_Expand')return !e.job||!checkingHold&&t.damage===at?'Choose a working building':e.job.upgrade>=2?'Maximum level reached':''
 if(e.i!==0)return 'Invalid zone address'
 if(p.id==='Z_District')return e.zone.kind==='empty'?'':'Land already occupied'
 if(e.job?.id!=='gather')return 'Needs a natural gathering spot'
 return e.zone.level>=3?'Gathering at maximum level':''
}
function complete(t,p,at){
 const {zone,i}=get(t,at)
 if(p.kind==='B')zone.slots[i]={id:p.id,workers:0}
 else if(p.id==='Z_District')zone.kind='district'
 else if(p.id==='Z_Expand')zone.slots[i].upgrade=(zone.slots[i].upgrade||0)+1
 else zone.level++
}
function roomToFound(s,id){
 const t=owner(s,id)
 return !t||entries(t,id).filter(e=>!e.job).length>=4&&
   ![...s.orders,...Object.values(s.spent)].some(o=>o.at?.startsWith(id+':'))
}
function plant(s,t,at,key){
 const e=get(t,at)
 if(s.end||!s.towns.includes(t)||e?.job?.id!=='B_Field'||!B.cropAllowed(t.climate[e.hex],key))return false
 e.job.crop=key
 return true
}
function capacity(e){return e.job.id==='gather'?2:titles[e.job.id]?100:1}
function move(s,t,from,to){
 if(s.end||!s.towns.includes(t)||from===to)return false
 const a=get(t,from),b=get(t,to)
 if(from?!a?.job?.workers:idle(t)<1)return false
 if(to&&(!b?.job||b.job.workers>=capacity(b)||t.damage===to))return false
 const available=idle(t)
 if(a)a.job.workers--
 if(b)b.job.workers++
 if(s.orders.some(o=>o.id===t.id&&o.a==='X_Rain')&&!has(t,'B_Field',true)){
    if(a)a.job.workers++
    if(b)b.job.workers--
    return false
 }
 E.transfer(a?.job||t,a?a.job.workers:available-1,b?.job||t,b?b.job.workers-1:available)
 return true
}
function depart(t,shortHex){
 const local=crew(t).filter(e=>e.hex===shortHex)
 const worker=local.length&&shortHex!==t.id?local[0]:idle(t)===0?(local.length?local:crew(t)).sort((a,b)=>b.job.workers-a.job.workers)[0]:null
 if(worker)E.recover(t,worker.job,--worker.job.workers)
 else E.recover(t,t,idle(t)-1)
 t.pop--
}
function natural(w,e){
 const cell=w.cells[e.hex],site=cell.sites[e.z]
 if(site){
    if(site.type==='Saltwater')return ['food',6]
    if(site.type==='Material Crop'||site.type==='Dye Crop'||site.type==='Sap Pool')return ['fibre',6]
    if(site.type==='Arcana Pool'||site.type==='Godwater')return ['mana',2]
    if(site.type==='Fruit Tree'||site.type==='Arcane Fruit Tree'||site.type==='Edible')return ['food',11]
    return categories[site.category]
 }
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
   case 'forage':return ['food',10+2*t.farms+(c.sites.some(x=>x.category==='Crops')?2:0)]
   case 'timber':return ['wood',c.sites.some(x=>x.category==='Trees')?10:6]
   case 'gather':{
     const [item,rate]=natural(w,e),site=c.sites[e.z]
     return [item,Math.floor((rate+(site?Math.floor(site.quality/40):0))*(1+(e.zone.level-1)*.5))]
   }
 }
}
// Named reserves are distinct from the direct food, materials and order bonuses.
function commodity(site){return site.category==='Water'?'Fish':site.type}
function harvestRate(site,level){return (1+Math.floor((site.amount-1)/4))*level}
function gather(w,t){
 for(const e of crew(t)){
   if(e.job.id!=='gather'||e.zone.kind!=='deposit')continue
   const site=w.cells[e.hex].sites[e.z]
   if(site.category==='Animals')t.hides+=2*e.job.workers
   t.harvest[commodity(site)]=(t.harvest[commodity(site)]||0)+harvestRate(site,e.zone.level)*e.job.workers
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
     if(JSON.stringify(B.climate(w.cells[id]))!==JSON.stringify(t.climate[id])||!s.owned.includes(+id)||String(+id)!==id||seen.has(+id)||zones.length!==10)invalid()
     seen.add(+id)
     for(const [i,z] of zones.entries()){
       const origin=w.cells[id].zones[i].kind,natural=origin!=='empty'
       if(z.source!==(w.cells[id].sites[i]?.liquid||null))invalid()
       if(natural?z.kind!==origin||![1,2,3].includes(z.level)||z.slots[0]?.id!=='gather':
          !['empty','district'].includes(z.kind)||z.level!==0)invalid()
       if(z.slots.length!==3||z.kind==='empty'&&z.slots.some(Boolean))invalid()
     }
   }
   E.validate(t,idle(t))
   for(const e of entries(t)){
     if(e.job===null)continue
     const {id,workers}=e.job
     E.validate(e.job,workers)
     if(id==='gather'?!e.zone.level||e.i!==0:!core.includes(id)&&projects[id]?.kind!=='B')invalid()
     if(![0,1,2].includes(e.job.upgrade??0))invalid()
     if(id==='B_Field'&&!B.cropAllowed(t.climate[e.hex],e.job.crop??'grain'))invalid()
     if(!Number.isSafeInteger(workers)||workers<0||workers>capacity(e))invalid()
   }
   if(idle(t)<0||t.damage&&!get(t,t.damage)?.job?.id.startsWith('B_'))invalid()
 }
 if(s.towns.length&&seen.size!==s.owned.length)invalid()
 for(const v of Object.values(s.spent)){
   const t=s.towns.find(t=>t.id===v.town),p=projects[v.project]
   if(!['B','Z'].includes(p.kind))continue
   if(holds.has(v.at)||blocked(s,t,p,v.at,true))invalid()
   holds.add(v.at)
 }
}
return {B,E,plant,core,titles,owner,create,entries,get,name,label,crew,idle,buildings,has,nearest,foundation,init,taken,freeSpots,
        target,blocked,complete,roomToFound,capacity,move,depart,output,yields,commodity,harvestRate,gather,validate}
})()
if(typeof module!=='undefined')module.exports=Zones
