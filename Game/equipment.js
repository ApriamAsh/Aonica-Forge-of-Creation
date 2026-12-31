'use strict'
// A stock unit outfits one pop or company. Slots on each workplace distinguish
// its individual pops. Moving the last pop takes that pop's kit to the new job.
const Equipment=(()=>{
 const goods={}
 function tool(id,name,tech,price,inputs,job,stat,n,use){
   goods[id]={name,tech,price,inputs,job,stat,n,use}
 }
 function weapon(id,name,tech,price,inputs,counter,power){
   Object.assign(goods[id]??={name,tech,price,inputs},{counter,power})
 }
 function armor(id,name,tech,price,inputs,hp){
   goods[id]={name,tech,price,inputs,hp}
 }
 tool('hammer','Hammer','S01',1,{stone:2,wood:1,rope:1},'builder','craft',1,'Huts and workshops')
 tool('axe','Axe','S01',1,{stone:2,wood:1,rope:1},'wood','wood',2,'Woodcutters')
 tool('traps','Traps','S04',1,{stone:1,wood:5,rope:5},'hunter','food',2,'Hunting lodges')
 tool('hoe','Hoe','S05',1,{stone:1,wood:1,rope:1},'field','food',2,'Fields')
 tool('scythe','Scythe','S05',1,{stone:3,wood:1,rope:2},'field','food',4,'Fields')
 tool('shovel','Shovel','S06',2,{stone:2,wood:2,rope:1},'stone','stone',2,'Excavation sites')
 tool('nets','Fishing nets','S11',3,{rope:5},'fish','food',3,'Fishing sites')
 tool('stylus','Stone stylus','S03',1,{stone:2},'scholar','study',1,'Research sites')
 tool('gauge','Precision gauge','N04',5,{stone:5,wood:2},'builder','craft',3,'Huts and workshops')
 tool('lens','Crystal lens','G16',4,{stone:4},'scholar','study',2,'Research sites')
 tool('loom','Runic loom','K09',9,{stone:10,rope:6},'builder','craft',6,'Huts and workshops')
 weapon('cleaver','Ore cleaver','C01',3,{metal:3,wood:1},'blade',3)
 armor('mantle','Trophy mantle','S04',2,{trophies:2,hides:2},3)
 weapon('spear','Spear','S01',1,{wood:2,rope:1,stone:1},'spear',1)
 weapon('axe','Axe','S01',1,{},'blade',1)
 weapon('atlatl','Atlatl','S16',1,{wood:2},'ranged',1)
 weapon('sling','Sling','S16',1,{leather:2,rope:1},'ranged',1)
 weapon('bow','Hunting bow','S04',2,{wood:2,fibre:2},'ranged',2)
 weapon('pike','Bronze pike','B19',4,{stone:4,wood:3,rope:1},'spear',3)
 weapon('sword','Iron sword','I01',5,{stone:6,wood:2},'blade',4)
 weapon('runebow','Runebow','I05',6,{wood:5,stone:4,fibre:4},'ranged',4)
 weapon('lance','Aether lance','K01',10,{stone:12,wood:5,rope:3},'spear',8)
 armor('shield','Hide shield','S01',4,{wood:1,hides:2,rope:1},2)
 armor('jerkin','Leather armor','S15',5,{leather:20,fibre:8},4)
 armor('mail','Iron mail','I01',7,{stone:8,fibre:5},6)
 armor('plate','Steel plate','G22',8,{stone:12,leather:4},9)
 armor('aegis','Runic aegis','A29',12,{stone:16,fibre:8},14)
 const catalog=Object.keys(goods)
 const types={tool:'Tools',weapon:'Weapons',armor:'Armor'}
 const fits=(id,slot)=>Object.hasOwn(goods,id)&&!!goods[id][{tool:'job',weapon:'counter',armor:'hp'}[slot]]
 const description=id=>{
   const g=goods[id]
   return [g.job&&g.use+' +'+g.n+' '+({study:'research',craft:'build / craft'}[g.stat]||g.stat),
     g.counter&&g.counter+' · +'+g.power+' power',g.hp&&'+'+g.hp+' HP'].filter(Boolean).join(' · ')
 }
 const newStock=()=>Object.fromEntries(catalog.filter(x=>x!=='spear').map(x=>[x,0]))
 const count=(t,id)=>id==='spear'?t.spear:t.items[id]
 function change(t,id,n){
   if(id!=='spear'){t.items[id]+=n;return}
   const S=typeof module==='undefined'?Stores:require('./stores')
   if(n<0)S.take(t,id,-n)
   else S.add(t,id,n)
 }
 function kits(holder,i){return holder.kits?.[i]||[]}
 function put(holder,i,ids){
    if(ids.length)(holder.kits??={})[i]=ids
    else if(holder.kits){
      delete holder.kits[i]
      if(!Object.keys(holder.kits).length)delete holder.kits
    }
 }
 function transfer(from,i,to,j){
   const ids=kits(from,i)
   if(ids.length){put(from,i,[]);put(to,j,ids)}
 }
 function recover(t,holder,i){
   for(const id of kits(holder,i))change(t,id,1)
   put(holder,i,[])
 }
 function release(t,job){
   for(let i=0;i<(job.id==='gather'?1:job.workers);i++)recover(t,job,i)
 }
 function applies(w,e,p,output,id){
   const g=goods[id],stat=p?.stat||output?.[0]
   const category=e.job.id==='gather'?w.cells[e.hex].sites[e.z]?.category:''
   switch(g.job){
     case 'builder':return ['craft','forge','housing','space'].includes(stat)
     case 'scholar':return ['study','forge'].includes(stat)
     case 'field':return e.job.id==='B_Field'||e.job.camp==='Farm'
     case 'hunter':return category==='Animals'
     case 'fish':return category==='Water'
     default:return stat===g.job
   }
 }
 function boost(w,e,p,output,stat){
   let n=0
   if(e.job.kits)for(const ids of Object.values(e.job.kits))for(const id of ids){
     if(goods[id].stat===stat&&applies(w,e,p,output,id))n+=goods[id].n
   }
   return n
 }
 function gear(c){return [c.weapon,c.armor].filter(Boolean).map(id=>goods[id].name).join(' · ')}
 function returnGear(t,c){for(const key of ['weapon','armor'])if(c[key])change(t,c[key],1)}
 function validate(holder,n){
   if(holder.kits===undefined)return
   if(!holder.kits||typeof holder.kits!=='object'||Array.isArray(holder.kits))throw Error('Invalid tools')
   for(const [i,ids] of Object.entries(holder.kits)){
     if(!/^(0|[1-9]\d*)$/.test(i)||+i>=n||!Array.isArray(ids)||ids.length>3||new Set(ids).size!==ids.length||
       !ids.every(id=>fits(id,'tool')))throw Error('Invalid tools')
   }
 }
 return {goods,catalog,types,fits,description,newStock,count,change,kits,put,transfer,recover,release,applies,boost,gear,returnGear,validate}
})()
if(typeof module!=='undefined')module.exports=Equipment
