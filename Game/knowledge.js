'use strict'
const Knowledge=(()=>{
const Z=typeof module==='undefined'?Zones:require('./zones')
const L=typeof module==='undefined'?Liquids:require('./liquids')
const B=Z.B,E=Z.E,S=Z.S
const catalog=typeof module==='undefined'?Discoveries:require('./discoveries')
const P=typeof module==='undefined'?Polity:require('./polity')
const {ages,codes,rows}=catalog,patrons=[...catalog.patrons,...P.additions]
const tech={},projects={},natures=catalog.basic.map(s=>s.split(' ')[2])
const slots='DMCRT'
const spheres=s=>[...new Set([...s].map(c=>slots.indexOf(c)))]
const materials={metal:'metal',trophies:'wild trophies',hides:'hides',leather:'leather',wood:'wood',rope:'rope',stone:'stone',fibre:'fibre',spear:'spear',mount:'riding herd'}
const effectNames={food:'food',water:'water availability',study:'research successes',craft:'build / craft successes',trade:'food from trade',crop:'field yield',defense:'garrison strength',hunt:'meat per hunt success',housing:'housing',space:'district planning',heat:'winter fuel',mana:'attuned mana',capacity:'mana capacity',forge:'study and construction successes',heal:'company health',bind:'bind additional patrons',veteran:'train veterans',reveal:'hidden deposit',sight:'charted hexes',ward:'building protected from damage',veil:'company concealed',dispel:'active veil dispelled',rain:'field yield',...materials,...L.names}
function add(p){
 if(projects[p.id])throw Error('Duplicate project '+p.id)
 projects[p.id]=p
 return p
}
function parse(code,line,age){
 const [kind,word,...fields]=line.split(' ')
 const name=word.replaceAll('_',' '),id=kind+'_'+word
 if(kind==='P')return {kind,stat:word,n:+fields[0]}
 const p={id,kind,name,tech:code,inputs:{},space:0}
 if(kind==='B'){
   const [stat,n,price,...items]=fields
   p.stat=stat;p.n=+n;p.price=+price||3+age*3;p.dice=name==='Shrine'?[0,2]:name==='Palisade'?[0,1]:[0,4]
   p.space=1
   if(!items.length&&word!=='Dirt_Road')p.inputs={wood:6+age*2,stone:2+age}
   for(const item of items){const [,m,count]=item.match(/^([a-z]+)(\d+)$/);p.inputs[m]=+count}
 }else if(kind==='U'){
   const [power,hp,cost,gear]=fields
   Object.assign(p,{power:+power,hp:+hp,price:+cost,gear,dice:[1]})
   p.inputs={spear:{spear:1},mount:{spear:1,mount:1},bow:{wood:2,fibre:2},sling:{fibre:2,rope:1},kit:{wood:3+age,stone:2+age}}[gear]
 }else if(kind==='X'){
   const [nature,stat,n,cost]=fields
   Object.assign(p,{nature,stat,n:+n,price:+cost,dice:[2,3]})
 }else throw Error('Unknown unlock '+line)
 return add(p)
}
for(const [id,name,price,parents,eligible,unlocks] of rows){
 const age=codes.indexOf(id[0])
 tech[id]=add({id,name,age,kind:'R',price,parents:parents?parents.split(' '):[],dice:spheres('R'+eligible),inputs:{},
   effects:unlocks.split(';').map(x=>parse(id,x,age)),children:[]})
}
for(const node of Object.values(tech))for(const parent of node.parents)tech[parent].children.push(node.id)
for(const line of catalog.basic)parse('S00',line,0)
for(const nature of natures)add({id:'bind_'+nature,kind:'O',name:'Bind '+nature,tech:'C06',nature,price:6,dice:[2],inputs:{}})
add({id:'make_rope',kind:'O',name:'Twist rope',tech:'S01',price:1,dice:[0,4],inputs:{fibre:5},goods:'rope'})
add({id:'make_leather',kind:'O',name:'Tan leather',tech:'S15',price:1,dice:[0,4],inputs:{hides:10},goods:'leather',yield:10})
for(const [id,g] of Object.entries(E.goods)){
 add({id:'make_'+id,kind:'O',name:'Make '+g.name,tech:g.tech,price:g.price,dice:[0,4],inputs:g.inputs,goods:id})
}
add({id:'veteran',kind:'O',name:'Train veteran',price:8,tech:'I07',dice:[1],inputs:{}})
add({id:'repair',kind:'O',name:'Repair structure',price:3,tech:'S00',dice:[0,4],inputs:{}})
for(const n of Object.values(tech))n.effects.push(...Object.values(projects).filter(p=>p.tech===n.id&&p.kind==='O'&&p.id!=='repair'&&!p.nature))
for(const [camp,name] of Object.entries(Z.camps))add({id:'Z_'+camp,camp,kind:'Z',name:'Build '+name,price:1,inputs:{},dice:[0,4],tech:'S00'})
for(const [id,name,price,inputs] of [['Z_Expand','Upgrade works',4,{wood:5,stone:3}],['Z_District','Establish district',3,{wood:5,stone:2}],['Z_Upgrade','Upgrade camp',4,{wood:4,stone:3}]]){
 add({id,kind:'Z',name,price,inputs,dice:[0,4],tech:'S00'})
}
const list=Object.values(projects)
tech.S00.effects.push(...list.filter(p=>p.kind==='X'&&p.tech==='S00'))
tech.C06.effects.push(...list.filter(p=>p.kind==='O'&&p.nature))
const label=p=>p.kind==='P'?(p.stat==='bind'||p.stat==='veteran'?effectNames[p.stat]:'+'+p.n+' '+effectNames[p.stat]):p.name
const key=(p,id)=>p.kind==='R'?p.id:p.id+':'+id
const has=(s,id)=>s.knowledge.includes(id)
function ageOf(s){return Math.max(...s.knowledge.map(k=>tech[k].age))}
function picks(known){return Object.values(tech).filter(t=>t.age===0&&!known.includes(t.id)&&t.parents.every(k=>known.includes(k)))}
function initialize(s,options={}){
 const first=options.first||'S01',second=options.second||'S05'
 s.knowledge=['S00']
 for(const id of [first,second]){
   if(!picks(s.knowledge).some(p=>p.id===id))throw Error('Pick two legal Stone Age discoveries.')
   s.knowledge.push(id)
 }
 s.sandbox=Number(options.era||0)>0
 if(s.sandbox){
    const limit=Number(options.era)
    if(!Number.isInteger(limit)||limit>8)throw Error('Invalid age')
    s.knowledge=Object.keys(tech).filter(k=>tech[k].age<limit)
    s.irrigation=has(s,'C02')
 }
 s.patron=Number(options.patron??12)
 if(!patrons[s.patron])throw Error('Invalid patron')
 s.nature=natures[P.natureIndex(s.patron)]
 s.mana=Object.fromEntries(natures.map(n=>[n,n===s.nature?5:0]))
 s.aenima=0
 s.essence=Object.fromEntries([...natures,'Aenima'].map(n=>[n,S.zero()]))
 s.essence[s.nature][0]=s.mana[s.nature]
 s.bound=[s.nature];s.spent={};s.nextCompany=1;s.prospects=[];s.inspiration={study:0,craft:0}
 for(const t of s.towns)settlement(t,t===s.towns[0],s.sandbox)
 if(s.sandbox)for(const t of s.towns){t.wood+=200;t.rope+=40;t.stone+=150;t.fibre+=80}
}
function settlement(t,capital=false,sandbox=false){
 Object.assign(t,{items:E.newStock(),metal:0,trophies:0,hides:0,leather:0,stone:capital?12:5,rope:capital?15:6,fibre:capital?10:4,spear:capital?2:1,mount:0,
   buildings:capital?['B_Hut','B_Hut','B_Hut','B_Hut','B_Hut','B_Storehouse']:['B_Hut'],
   companies:[],damage:null})
}
function staffing(p){
 return Z.passive[p.id]||p.id==='B_Storehouse'||['space','housing','capacity','heat','defense'].includes(p.stat)?'passive':'staffed'
}
function passiveText(p,grade=1){
 const label=Z.passive[p.id]
 const rate=staff=>(staff?p.n:p.n/2)*grade+' '+label+(label==='meat'?' + '+(staff?2:1)*grade+(!staff&&grade===1?' hide':' hides'):'')
 return 'T'+grade+' · '+rate(false)+' unattended · '+rate(true)+' staffed'
}
function buildingRate(t,p,job){
 if(Z.passive[p.id])return job?.workers?p.n:p.n/2
 if(p.id==='B_Field')return B.crops[job?.crop??'grain'].food+E.boost(null,{job},p,null,'food')
 return p.id==='B_Crude_Library'?Math.floor(t.pop/5):p.n
}
const liquidReport=(s,t)=>L.report(s,t,projects)
const liquids=(s,t,hex)=>L.cell(s,t,hex,projects)
function stats(s,t){
 const values={}
 const inc=(k,n)=>values[k]=(values[k]||0)+n
 for(const code of s.knowledge)for(const e of tech[code].effects)if(e.kind==='P'&&e.stat!=='water')inc(e.stat,e.n)
 const {dry}=liquidReport(s,t)
 for(const e of Z.buildings(t)){
   if(t.damage===e.at||dry.has(e.at))continue
   const p=projects[e.job.id],staff=e.job.workers
   if(L.produces(p)||!Z.active(e,p))continue
   if(Z.passive[p.id])inc(p.stat,buildingRate(t,p,e.job))
   else if(staffing(p)==='passive'){
      inc(p.stat,p.n)
      if(staff)inc(p.stat==='housing'||p.stat==='space'?'craft':p.stat,Math.max(1,Math.floor(p.n/2)))
   }else if(staff)inc(p.stat,buildingRate(t,p,e.job))
   if(staff&&e.job.kits)for(const stat of ['craft','study','stone','wood']){
     inc(stat,E.boost(null,e,p,null,stat))
   }
 }
 if(values.forge){inc('study',values.forge);inc('craft',values.forge)}
 return values
}
function freeSpace(w,s,t){return Z.freeSpots(s,t).length}
const keyFor=o=>projects[o.a]?key(projects[o.a],o.id):''
function pool(s,t,stat){return stats(s,t)[stat]||0}
function working(s,t,id){
 const {dry}=liquidReport(s,t)
 return Z.buildings(t).some(e=>e.job.id===id&&!dry.has(e.at)&&e.at!==t.damage)
}
function channel(job){
 return job?.camp==='Rift'||['mana','capacity'].includes(projects[job?.id]?.stat)
}
function energy(s){
 const mana={},prayers=S.zero()
 for(const n of natures){
   const spirit=P.manaBonus(s.spirits?.[n]),blood=B.affinities(s.blood).filter(x=>x===n).length
   const bins=S.zero()
   bins[0]=blood+spirit
   mana[n]={cap:5+2*blood+spirit,bins,held:0,stock:s.mana[n],blood,spirit}
 }
 for(const t of s.towns){
   for(const code of s.knowledge)for(const p of tech[code].effects)if(p.kind==='P'&&p.stat==='mana')mana[s.nature].bins[0]+=p.n
   const {dry}=liquidReport(s,t)
   for(const e of Z.entries(t)){
     const {job,at}=e
     if(!channel(job)||dry.has(at)||at===t.damage)continue
     const m=mana[job.attune??s.nature],p=projects[job.id]
     if(job.camp==='Rift'){
       const grade=S.siteGrade(e)
       m.bins[grade-1]+=(job.level+1)*job.workers*grade
       continue
     }
     if(!Z.active(e,p))continue
     const worship=p.id==='B_Shrine'?1:p.id==='B_Temple'?2:0
     m.cap+=5*worship
     if(p.stat==='capacity')m.cap+=p.n+(job.workers?Math.max(1,Math.floor(p.n/2)):0)
     else if(job.workers||Z.passive[p.id]){
       const grade=Z.passive[p.id]?S.siteGrade(e):1+(job.upgrade||0)
       m.bins[grade-1]+=buildingRate(t,p,job)*grade
       prayers[grade-1]+=worship*grade
     }
   }
 }
 for(const m of Object.values(mana))m.rate=S.sum(m.bins)
 for(const o of s.orders){
   const p=projects[o.a]
   if(p?.kind==='X'){mana[p.nature].held+=p.price;mana[p.nature].stock-=p.price}
 }
 return {mana,aenima:S.sum(prayers),prayers}
}
const manaInfo=(s,n)=>energy(s).mana[n]
function attune(s,t,at,n){
 const job=Z.get(t,at)?.job
 if(s.end||!s.towns.includes(t)||!channel(job)||!natures.includes(n))return false
 const old=job.attune??s.nature
 job.attune=n
 if(manaInfo(s,old).cap<s.mana[old]){job.attune=old;return false}
 return true
}
function inventory(s,t){
 const items=Object.fromEntries(Object.keys(materials).map(k=>[k,t[k]]))
 for(const o of s.orders){
   const p=projects[o.a]
   if(o.id!==t.id||!p||s.spent[keyFor(o)])continue
   for(const [k,v] of Object.entries(p.inputs))items[k]-=v*(o.qty||1)
 }
 return items
}
function frontier(w,s,t){
 const seen=new Set(s.known),out=[]
 const start=[t.id],visited=new Set(start)
 for(const i of start)for(const n of w.cells[i].neighbors){
   if(visited.has(n))continue
   visited.add(n)
   if(seen.has(n))start.push(n);else out.push(n)
 }
 return out
}
function hidden(w,s,t){
 for(const i of [t.id,...w.cells[t.id].neighbors])if(s.known.includes(i)&&!s.owned.includes(i)){
    const slot=w.cells[i].sites.find(x=>!s.prospects.includes(i+'/'+x.slot))
    if(slot)return [i,slot]
 }
}
function upgradeable(p){
 return L.produces(p)||p?.kind==='B'&&p.stat==='mana'&&!Z.allowed[p.id]
}
function blocked(w,s,t,p,at){
 if(!t)return 'Select a settlement'
 if(s.end)return 'Campaign ended'
 if(p.kind==='R'){
   if(has(s,p.id))return 'Already discovered'
   const missing=p.parents.filter(id=>!has(s,id))
   if(missing.length)return 'Requires '+missing.map(id=>tech[id].name).join(' + ')
 }else if(!has(s,p.tech))return 'Requires '+tech[p.tech].name
 const k=key(p,t.id)
 if(s.orders.some(o=>keyFor(o)===k))return 'Queued for this season'
 if(p.kind==='B'||p.kind==='Z'){
   if(p.camp&&(!Z.get(t,at)||Z.camp(w,Z.get(t,at))!==p.camp))return 'Choose a compatible resource spot'
   if(p.id==='Z_Expand'&&!upgradeable(projects[Z.get(t,at)?.job?.id]))return 'Choose liquid or mana works'
   if(Z.allowed[p.id]&&!Z.target(s,t,p,at))return 'Needs a free slot beside '+Z.allowed[p.id].map(k=>Z.camps[k]).join(' or ')
   const why=Z.blocked(s,t,p,Z.target(s,t,p,at))
   if(why)return why
 }
 if(p.kind==='U'){
    const held=s.orders.filter(o=>o.id===t.id&&projects[o.a]?.kind==='U'||o.a==='found'&&s.towns[0]===t).length
    if(t.pop-held<2)return 'Keep one civilian pop at home'
 }
 if(p.kind==='X'){
    if(!s.bound.includes(p.nature))return 'Bind a '+p.nature+' patron'
    if(manaInfo(s,p.nature).stock<p.price)return 'Needs '+p.price+' '+p.nature+' mana'
    if(p.stat==='heal'&&!t.companies.some(c=>c.hp<c.max))return 'Needs a wounded company'
    if(p.stat==='rain'&&!Z.has(t,'B_Field',true))return 'Needs a tended Field'
    if(p.stat==='sight'&&!frontier(w,s,t).length)return 'No frontier left'
    if(p.stat==='reveal'&&!hidden(w,s,t))return 'No hidden deposit nearby'
    if(p.stat==='veil'&&!t.companies.length)return 'Needs a garrison'
    if(p.stat==='dispel'&&!s.orders.some(o=>o.id===t.id&&projects[o.a]?.stat==='veil'))return 'Queue Veil here first'
 }
 if(p.kind==='O'&&p.nature){
    if(s.bound.includes(p.nature))return 'Already bound'
    if(!working(s,t,'B_Shrine'))return 'Build a working shrine here'
    if(s.orders.some(o=>o.a===p.id))return 'Binding already queued'
 }
 if(p.id==='veteran'&&(t.muster||s.orders.some(o=>o.id===t.id&&o.a==='deploy')))return 'Finish the muster first'
 if(p.id==='veteran'&&!t.companies.some(c=>!c.veteran&&!c.returning&&!c.training))return 'Needs a trained non-veteran company'
 if(p.id==='repair'&&!t.damage)return 'No damaged building'
 if(!s.spent[k]&&Object.keys(p.inputs).length){
   const available=inventory(s,t)
   const missing=Object.entries(p.inputs).filter(([a,v])=>v>available[a]).map(([a,v])=>(v-available[a])+' '+materials[a])
   if(missing.length)return 'Short '+missing.join(', ')
 }
 return ''
}
function maxBatch(s,t,p){
 const hold=s.spent[key(p,t.id)]
 if(hold)return hold.qty||1
 if(!p.goods)return 1
 const stock=inventory(s,t)
 return Math.min(99,...Object.entries(p.inputs).map(([m,n])=>Math.floor(stock[m]/n)))
}
function begin(s,w){
 const turn={study:s.inspiration.study,craft:{},towns:{},complete:[]}
 for(const t of s.towns){
   const b=stats(s,t)
   const work=Z.yields(w,s,t)
   for(const stat of ['craft','study'])b[stat]=(b[stat]||0)+(work[stat]||0)
   turn.study+=b.study||0
   turn.craft[t.id]=b.craft||0
   turn.towns[t.id]={b,defense:0,heat:0,ward:false}
 }
 turn.craft[s.towns[0].id]+=s.inspiration.craft
 s.inspiration={study:0,craft:0}
 for(const o of s.orders){
   const p=projects[o.a],k=keyFor(o)
   if(!p||s.spent[k]||p.kind==='X'||p.kind==='R')continue
   const t=s.towns.find(x=>x.id===o.id)
   const paid={}
   for(const [item,n] of Object.entries(p.inputs))Object.assign(paid,S.take(t,item,n*(o.qty||1)))
   s.spent[k]={paid,town:t.id,project:p.id,...(o.qty?{qty:o.qty}:{}),...(o.at?{at:o.at}:{})}
 }
 return turn
}
function cancel(s,k){
 if(s.orders.some(o=>keyFor(o)===k))return false
 const hold=s.spent[k]
 if(hold){
   const t=s.towns.find(t=>t.id===hold.town)
   if(t&&hold.paid)S.give(t,hold.paid)
   else if(t)for(const [item,n] of Object.entries(projects[hold.project].inputs))S.add(t,item,n*(hold.qty||1))
   delete s.spent[k]
 }
 delete s.progress[k]
 return true
}
function bonus(turn,t,p){
 if(!p)return 0
 if(p.kind==='Z'&&p.id==='Z_District')return Math.min(2,Math.ceil((turn.towns[t.id].b.space||0)/10))
 return 0
}
// Batch orders reserve inputs only once. Completed units go into stores now.
// A cancelled batch refunds only the still unfinished units.
function craft(s,t,p,hits){
 const k=key(p,t.id),hold=s.spent[k],qty=hold.qty||1
 const progress=(s.progress[k]||0)+hits
 const made=Math.min(qty,Math.floor(progress/p.price)),left=qty-made
 if(made){
   for(let i=0;i<made;i++){
     // Grade each completed recipe from the lowest tier it actually used.
     let grade=6
     for(const [item,n] of Object.entries(p.inputs)){
       const used=S.draw(hold.paid,item,n)[item]
       grade=Math.min(grade,1+used.findIndex(v=>v>0))
     }
     if(S.materials.includes(p.goods))S.add(t,p.goods,p.yield||1,grade)
     else E.change(t,p.goods,1)
   }
 }
 s.progress[k]=left?progress%p.price:0
 if(left)hold.qty=left
 else delete s.spent[k]
 return {made,left}
}
function complete(w,s,t,p,turn,lose){
 const at=s.spent[key(p,t.id)]?.at
 delete s.spent[key(p,t.id)]
 const local=turn.towns[t.id]
 if(p.kind==='R'||p.kind==='B'||p.kind==='Z'||p.kind==='O'&&p.nature){turn.complete.push({t,p,at});return}
 if(p.kind==='U'){
   lose(t)
   t.companies.push({id:s.nextCompany++,type:p.id,hp:p.hp,max:p.hp,power:p.power,training:p.id==='U_Militia'?0:p.gear==='mount'?2:1,missed:0,returning:0})
 }else if(p.id==='veteran'){
   const c=t.companies.find(c=>!c.veteran&&!c.returning&&!c.training)
   if(c){c.power+=2;c.hp+=2;c.max+=2;c.veteran=true}
 }else if(p.id==='repair'){t.damage=null}
 else if(p.kind==='X'){
   const n=p.n
   switch(p.stat){
     case 'sight':s.known.push(...frontier(w,s,t).slice(0,n));break
     case 'reveal':{
       const pair=hidden(w,s,t)
       if(!pair)return
       const [id,slot]=pair
       s.prospects.push(id+'/'+slot.slot)
       s.log.push('Sight · '+slot.type+' at '+w.cells[id].q+', '+w.cells[id].r)
       break
     }
     case 'heal':{
       const c=t.companies.find(c=>c.hp<c.max)
       if(!c)return
       c.hp=Math.min(c.max,c.hp+n);break
     }
     case 'ward':local.ward=true;break
     case 'veil':local.veil=true;break
     case 'dispel':if(!local.veil){s.log.push('No veil to dispel · mana returned');return}local.veil=false;break
     case 'water':t.rainfall.push({until:s.turn+4,n});break
     case 'heat':local.heat+=n;break
     case 'defense':local.defense+=n;break
     case 'study':case 'craft':s.inspiration[p.stat]+=n;break
     case 'rain':case 'crop':S.add(t,'grain',n);break
     default:t[p.stat]+=n;S.sync(t)
   }
   S.essence(s,p.nature,-p.price)
 }
}
function dismantle(w,s,t,at){
 const e=Z.get(t,at)
 if(Z.taken(s,at)||!s.towns.includes(t)||s.end||s.orders.length||!e?.job?.id.startsWith('B_')||at===t.damage)return false
 e.zone.slots[e.i]=null
 E.release(t,e.job)
 for(const n of natures)if(s.mana[n]>manaInfo(s,n).cap)S.essence(s,n,manaInfo(s,n).cap-s.mana[n])
 return true
}
function disband(s,t,c){
 if(s.end||!t.companies.includes(c)||c.returning||c.training||t.muster?.units.includes(c.id)||s.orders.some(o=>o.id===t.id&&(o.a==='veteran'||o.a==='deploy'&&o.plan.units.includes(c.id))))return false
 c.returning=2;return true
}
function provision(s,t,turn,winter){
 const local=turn.towns[t.id],b=local.b
 const {home}=liquidReport(s,t)
 let supported=home.fed
 let power=(b.defense||0)+local.defense
 for(const c of t.companies){
   const fed=t.food>=6&&supported>0
   if(fed){
     S.take(t,'food',6);supported--;c.missed=0
     c.hp=Math.min(c.max,c.hp+Math.max(0,2+(b.heal||0)))
   }else if(++c.missed>=2)c.hp=Math.max(0,c.hp-2)
   if(c.hp>0&&!c.returning&&!c.training)power+=fed?c.power:Math.ceil(c.power/2)
   if(c.training)c.training--
   if(c.returning&&!--c.returning&&c.hp>0){
     t.pop++
     for(const [k,v] of Object.entries(projects[c.type].inputs))t[k]+=v
     E.returnGear(t,c)
     c.closed=true;s.log.push(t.name+' · company '+c.id+' returned to civilian life')
   }
 }
 // Prototype frontier encounter. Only a settlement bordering a rival can be raided.
 const threat=local.threat||0
 if(threat){
   if(power>=threat)s.log.push(t.name+' · garrison repelled the raid')
   else{
     const target=t.companies.find(c=>!c.closed&&c.hp>0&&(!local.veil||c!==t.companies[0]))
     if(target)target.hp=Math.max(0,target.hp-(threat-power))
     if(!local.ward&&!t.damage)t.damage=Z.buildings(t).find(e=>e.job.id!=='B_Hut')?.at||null
     S.take(t,'food',5)
     s.log.push(t.name+' · raid breached defenses, lost up to 5 food')
   }
 }
 t.companies=t.companies.filter(c=>c.hp>0&&!c.closed)
 S.sync(t)
 return local.heat+(b.heat||0)
}
function threat(w,s,t){
 if(s.turn%4!==2)return 0
 return s.rivals.some(r=>r.war&&!s.armies.some(a=>a.hex===r.lands[0])&&w.cells[t.id].neighbors.some(n=>r.lands.includes(n)&&!s.armies.some(a=>a.hex===n)))?4+Math.floor(s.turn/12):0
}
function finish(s,turn){
 const {mana,prayers}=energy(s)
 for(let i=0;i<6;i++)if(prayers[i])S.essence(s,'Aenima',prayers[i],i+1)
 for(const n of natures){
   const {bins,cap}=mana[n]
   // A full vessel admits only the points it has room for, highest tier first.
   if(s.mana[n]>cap)S.essence(s,n,cap-s.mana[n])
   const gift=turn.giftMana?.[n]||0
   if(gift<0)S.essence(s,n,Math.max(-s.mana[n],gift))
   else bins[0]+=gift
   for(let i=5;i>=0&&s.mana[n]<cap;i--){
     if(bins[i])S.essence(s,n,Math.min(bins[i],cap-s.mana[n]),i+1)
   }
 }
 for(const {t,p,at} of turn.complete){
   if(p.kind==='R'){
     const prev=ageOf(s)
     s.knowledge.push(p.id)
     if(p.id==='C02')s.irrigation=true
     if(ageOf(s)>prev)s.log.push('Entered the '+ages[ageOf(s)]+' age')
   }else if(s.towns.includes(t)){
     if(p.kind==='B'||p.kind==='Z')Z.complete(t,p,at)
     else if(p.nature&&!s.bound.includes(p.nature)){
       s.bound.push(p.nature)
       P.awaken(s,p.nature,s.candidates[p.nature],t.id)
     }
   }
 }
 for(const [k,v] of Object.entries(s.spent))if(!s.towns.some(t=>t.id===v.town))cancel(s,k)
}
function validate(s){
 S.validateEssence(s,natures)
 for(const t of s.towns)if(Z.entries(t).some(({job})=>job?.attune!==undefined&&(!channel(job)||!natures.includes(job.attune))))throw Error('Invalid mana channel')
 if(!Object.hasOwn(B.peoples,s.blood)||!Array.isArray(s.knowledge)||!s.knowledge.includes('S00')||new Set(s.knowledge).size!==s.knowledge.length||
   s.knowledge.some(code=>!tech[code]||!tech[code].parents.every(id=>has(s,id)))||
   !s.bound.includes(s.nature)||s.bound.some(n=>!natures.includes(n))||
   natures.some(n=>!Number.isInteger(s.mana[n])||s.mana[n]<0))throw Error('Invalid discoveries or mana')
 for(const t of s.towns){
   t.items??=E.newStock()
   t.leather??=0;t.hides??=0;t.metal??=0;t.trophies??=0
   t.items.cleaver??=0;t.items.mantle??=0
   if(!t.items||typeof t.items!=='object'||Array.isArray(t.items)||Object.keys(E.newStock()).some(id=>!Number.isSafeInteger(t.items[id])||t.items[id]<0)||
      !t.companies.every(c=>projects[c.type]?.kind==='U'&&c.hp>0&&c.hp<=c.max)||
      Object.keys(materials).some(k=>!Number.isInteger(t[k])||t[k]<0))throw Error('Invalid town projects')
 }
 for(const [k,v] of Object.entries(s.spent)){
   const p=projects[v.project]
   if(!p||v.qty!==undefined&&(!p.goods||!Number.isSafeInteger(v.qty)||v.qty<1||v.qty>99)||key(p,v.town)!==k||!s.towns.some(t=>t.id===v.town))throw Error('Invalid reservation')
   if(v.paid!==undefined){
     if(!v.paid||typeof v.paid!=='object'||Array.isArray(v.paid)||Object.keys(v.paid).some(k=>!Object.hasOwn(p.inputs,k)))throw Error('Invalid deposit')
     for(const [item,n] of Object.entries(p.inputs)){
       const bins=v.paid[item]
       if(!Array.isArray(bins)||bins.length!==6||!bins.every(S.valid)||S.sum(bins)!==n*(v.qty||1))throw Error('Invalid deposit')
     }
   }
 }
}
return {Z,L,P,E,upgradeable,maxBatch,craft,liquids,liquidReport,staffing,passiveText,buildingRate,ages,patrons,natures,tech,projects,list,materials,effectNames,has,ageOf,picks,label,key,blocked,initialize,settlement,
        inventory,freeSpace,stats,manaInfo,energy,attune,channel,begin,bonus,complete,provision,finish,disband,dismantle,cancel,validate,threat}
})()
if(typeof module!=='undefined')module.exports=Knowledge
