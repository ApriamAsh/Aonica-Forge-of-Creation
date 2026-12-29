'use strict'
const Knowledge=(()=>{
const catalog=typeof module==='undefined'?Discoveries:require('./discoveries')
const {ages,codes,patrons,rows}=catalog
const tech={},projects={},natures=catalog.basic.map(s=>s.split(' ')[2])
const slots='DMCRT'
const spheres=s=>[...new Set([...s].map(c=>slots.indexOf(c)))]
const materials={wood:'wood',rope:'rope',stone:'stone',fibre:'fibre',spear:'spear',mount:'riding herd'}
const effectNames={food:'food',water:'water',study:'research successes',craft:'build successes',trade:'food and water from trade',crop:'field yield',defense:'garrison strength',hunt:'meat per hunt success',housing:'housing',space:'space',heat:'winter fuel',mana:'patron mana',capacity:'mana capacity',forge:'study and construction successes',heal:'company health',bind:'bind additional patrons',veteran:'train veterans',reveal:'hidden deposit',sight:'charted hexes',ward:'building protected from damage',veil:'company concealed',dispel:'active veil dispelled',rain:'field yield',...materials}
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
   p.space=word==='Dirt_Road'?0:word==='Pasture'?6:word==='Hut'||word.endsWith('Racks')?1:3
   if(!items.length&&p.space)p.inputs={wood:6+age*2,stone:2+age}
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
for(const [id,name,price,inputs] of [['rope','Twist rope',1,{fibre:5}],['spear','Make spear',1,{wood:2,rope:1,stone:1}]]){
 add({id:'make_'+id,kind:'O',name,tech:'S01',price,dice:[0,4],inputs,goods:id})
}
add({id:'veteran',kind:'O',name:'Train veteran',price:8,tech:'I07',dice:[1],inputs:{}})
add({id:'repair',kind:'O',name:'Repair structure',price:3,tech:'S00',dice:[0,4],inputs:{}})
for(const n of Object.values(tech))n.effects.push(...Object.values(projects).filter(p=>p.tech===n.id&&p.kind==='O'&&p.id!=='repair'&&!p.nature))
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
 s.nature=natures[Math.floor(s.patron/4)]
 s.mana=Object.fromEntries(natures.map(n=>[n,n===s.nature?5:0]))
 s.bound=[s.nature];s.spent={};s.nextCompany=1;s.prospects=[];s.inspiration={study:0,craft:0}
 for(const t of s.towns)settlement(t,t===s.towns[0],s.sandbox)
 if(s.sandbox)for(const t of s.towns){t.wood+=200;t.rope+=40;t.stone+=150;t.fibre+=80}
}
function settlement(t,capital=false,sandbox=false){
 Object.assign(t,{stone:capital?12:5,rope:capital?15:6,fibre:capital?10:4,spear:capital?2:1,mount:0,
   buildings:capital?['B_Hut','B_Hut','B_Hut','B_Hut','B_Hut','B_Storehouse']:['B_Hut'],
   companies:[],damage:null})
}
function stats(s,t){
 const values={}
 const inc=(k,n)=>values[k]=(values[k]||0)+n
 for(const code of s.knowledge)for(const e of tech[code].effects)if(e.kind==='P')inc(e.stat,e.n)
 for(const id of t.buildings){
   if(t.damage===id)continue
   const e=projects[id]
   inc(e.stat,id==='B_Crude_Library'?Math.floor(t.pop/5):e.n)
 }
 if(values.forge){inc('study',values.forge);inc('craft',values.forge)}
 return values
}
function freeSpace(w,s,t){
 const held=Object.values(s.spent).filter(v=>v.town===t.id).map(v=>v.project)
 const queued=s.orders.filter(o=>o.id===t.id&&!s.spent[keyFor(o)]).map(o=>o.a)
 return w.cells[t.id].space-3+(stats(s,t).space||0)-[...t.buildings,...held,...queued].reduce((n,id)=>n+(projects[id]?.space||0),0)
}
const keyFor=o=>projects[o.a]?key(projects[o.a],o.id):''
function pool(s,t,stat){return stats(s,t)[stat]||0}
function manaInfo(s,n){
 const bound=s.bound.includes(n)
 const cap=bound?5+s.towns.reduce((v,t)=>v+pool(s,t,'capacity')+(t.buildings.includes('B_Shrine')&&t.damage!=='B_Shrine'?5:0)+(t.buildings.includes('B_Temple')&&t.damage!=='B_Temple'?10:0),0):0
 const rate=bound?s.towns.reduce((v,t)=>v+pool(s,t,'mana'),0):0
 const held=s.orders.reduce((v,o)=>{const a=projects[o.a];return v+(a?.kind==='X'&&a.nature===n?a.price:0)},0)
 return {cap,rate,held,stock:s.mana[n]-held}
}
function inventory(s,t){
 const items=Object.fromEntries(Object.keys(materials).map(k=>[k,t[k]]))
 for(const o of s.orders){
   const p=projects[o.a]
   if(o.id!==t.id||!p||s.spent[keyFor(o)])continue
   for(const [k,v] of Object.entries(p.inputs))items[k]-=v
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
function blocked(w,s,t,p){
 if(!t)return 'Select a settlement'
 if(s.end)return 'Campaign ended'
 if(p.kind==='R'){
   if(has(s,p.id))return 'Already discovered'
   const missing=p.parents.filter(id=>!has(s,id))
   if(missing.length)return 'Requires '+missing.map(id=>tech[id].name).join(' + ')
 }else if(!has(s,p.tech))return 'Requires '+tech[p.tech].name
 const k=key(p,t.id)
 if(s.orders.some(o=>keyFor(o)===k))return 'Queued for this season'
 if(p.kind==='B'){
   if(t.buildings.includes(p.id)&&!['B_Hut','B_Field'].includes(p.id))return 'Already built'
   if(!s.spent[k]&&p.space>freeSpace(w,s,t))return 'Needs '+p.space+' free space'
   if(p.id==='B_Field'&&t.buildings.filter(x=>x===p.id).length>=4)return 'Field limit reached'
 }
 if(p.kind==='U'){
    const held=s.orders.filter(o=>o.id===t.id&&projects[o.a]?.kind==='U'||o.a==='found'&&s.towns[0]===t).length
    if(t.pop-held<2)return 'Keep one civilian group at home'
 }
 if(p.kind==='X'){
    if(!s.bound.includes(p.nature))return 'Bind a '+p.nature+' patron'
    if(manaInfo(s,p.nature).stock<p.price)return 'Needs '+p.price+' '+p.nature+' mana'
    if(p.stat==='heal'&&!t.companies.some(c=>c.hp<c.max))return 'Needs a wounded company'
    if(p.stat==='rain'&&(!t.buildings.includes('B_Field')||!t.jobs[0]))return 'Needs a tended Field'
    if(p.stat==='sight'&&!frontier(w,s,t).length)return 'No frontier left'
    if(p.stat==='reveal'&&!hidden(w,s,t))return 'No hidden deposit nearby'
    if(p.stat==='veil'&&!t.companies.length)return 'Needs a garrison'
    if(p.stat==='dispel'&&!s.orders.some(o=>o.id===t.id&&projects[o.a]?.stat==='veil'))return 'Queue Veil here first'
 }
 if(p.kind==='O'&&p.nature){
    if(s.bound.includes(p.nature))return 'Already bound'
    if(!t.buildings.includes('B_Shrine')||t.damage==='B_Shrine')return 'Build a working shrine here'
    if(s.orders.some(o=>o.a===p.id))return 'Binding already queued'
 }
 if(p.id==='veteran'&&!t.companies.some(c=>!c.veteran&&!c.returning&&!c.training))return 'Needs a trained non-veteran company'
 if(p.id==='repair'&&!t.damage)return 'No damaged building'
 if(!s.spent[k]&&Object.keys(p.inputs).length){
   const available=inventory(s,t)
   const missing=Object.entries(p.inputs).filter(([a,v])=>v>available[a]).map(([a,v])=>(v-available[a])+' '+materials[a])
   if(missing.length)return 'Short '+missing.join(', ')
 }
 return ''
}
function begin(s){
 const turn={study:s.inspiration.study,craft:{},towns:{},complete:[]}
 for(const t of s.towns){
   const b=stats(s,t)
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
   for(const [item,n] of Object.entries(p.inputs))t[item]-=n
   s.spent[k]={town:t.id,project:p.id}
 }
 return turn
}
function cancel(s,k){
 if(s.orders.some(o=>keyFor(o)===k))return false
 const hold=s.spent[k]
 if(hold){
   const t=s.towns.find(t=>t.id===hold.town)
   if(t)for(const [item,n] of Object.entries(projects[hold.project].inputs))t[item]+=n
   delete s.spent[k]
 }
 delete s.progress[k]
 return true
}
function bonus(turn,t,p){
 if(!p)return 0
 if(p.kind==='R'){const n=turn.study;turn.study=0;return n}
 if(p.kind==='B'||p.goods){const n=turn.craft[t.id];turn.craft[t.id]=0;return n}
 return 0
}
function complete(w,s,t,p,turn,lose){
 delete s.spent[key(p,t.id)]
 const local=turn.towns[t.id]
 if(p.kind==='R'||p.kind==='B'||p.kind==='O'&&p.nature){turn.complete.push({t,p});return}
 if(p.kind==='U'){
   lose(t)
   t.companies.push({id:s.nextCompany++,type:p.id,hp:p.hp,max:p.hp,power:p.power,training:p.id==='U_Militia'?0:p.gear==='mount'?2:1,missed:0,returning:0})
 }else if(p.goods)t[p.goods]++
 else if(p.id==='veteran'){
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
     case 'heat':local.heat+=n;break
     case 'defense':local.defense+=n;break
     case 'study':case 'craft':s.inspiration[p.stat]+=n;break
     case 'rain':case 'crop':t.food+=n;break
     default:t[p.stat]+=n
   }
   s.mana[p.nature]-=p.price
 }
}
function dismantle(w,s,t,id){
 const i=t.buildings.indexOf(id)
 if(s.end||s.orders.length||i<0||id===t.damage)return false
 t.buildings.splice(i,1)
 if((projects[id].stat==='housing'&&pool(s,t,'housing')<t.pop+t.companies.length)||freeSpace(w,s,t)<0){
   t.buildings.splice(i,0,id);return false
 }
 for(const n of s.bound)s.mana[n]=Math.min(s.mana[n],manaInfo(s,n).cap)
 return true
}
function disband(s,t,c){
 if(s.end||c.returning||c.training||s.orders.some(o=>o.id===t.id&&o.a==='veteran'))return false
 c.returning=2;return true
}
function provision(s,t,turn,winter){
 const local=turn.towns[t.id],b=local.b
 t.stone+=1+(b.stone||0);t.fibre+=2+(b.fibre||0);t.rope+=b.rope||0
 t.mount=Math.min(4,t.mount+(b.mount||0))
 let power=(b.defense||0)+local.defense
 for(const c of t.companies){
   const fed=t.food>=6&&t.water>=2
   if(fed){
     t.food-=6;t.water-=2;c.missed=0
     c.hp=Math.min(c.max,c.hp+2+(b.heal||0))
   }else if(++c.missed>=2)c.hp=Math.max(0,c.hp-2)
   if(c.hp>0&&!c.returning&&!c.training)power+=fed?c.power:Math.ceil(c.power/2)
   if(c.training)c.training--
   if(c.returning&&!--c.returning&&c.hp>0){
     t.pop++
     for(const [k,v] of Object.entries(projects[c.type].inputs))t[k]+=v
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
     if(!local.ward&&!t.damage)t.damage=t.buildings.find(b=>b!=='B_Hut')||null
     t.food=Math.max(0,t.food-5)
     s.log.push(t.name+' · raid breached defenses, lost up to 5 food')
   }
 }
 t.companies=t.companies.filter(c=>c.hp>0&&!c.closed)
 if(winter&&t.pop+t.companies.length<(b.housing||0)&&t.food>=30*(t.pop+1)&&t.water>=5*(t.pop+1)&&t.wood>=2*(t.pop+1)){
   t.food-=10;t.pop++;s.log.push(t.name+' · a new civilian group needs work')
 }
 return local.heat+(b.heat||0)
}
function threat(w,s,t){
 if(s.turn%4!==2)return 0
 return s.rivals.some(r=>w.cells[t.id].neighbors.some(n=>r.lands.includes(n)))?4+Math.floor(s.turn/12):0
}
function finish(s,turn){
 for(const n of s.bound){
   const {rate,cap}=manaInfo(s,n)
   s.mana[n]=Math.min(cap,s.mana[n]+rate)
 }
 for(const {t,p} of turn.complete){
   if(p.kind==='R'){
     const prev=ageOf(s)
     s.knowledge.push(p.id)
     if(p.id==='C02')s.irrigation=true
     if(ageOf(s)>prev)s.log.push('Entered the '+ages[ageOf(s)]+' age')
   }else if(s.towns.includes(t)){
     if(p.kind==='B')t.buildings.push(p.id)
     else if(p.nature)s.bound.push(p.nature)
   }
 }
 for(const [k,v] of Object.entries(s.spent))if(!s.towns.some(t=>t.id===v.town))cancel(s,k)
}
function validate(s){
 if(!Array.isArray(s.knowledge)||!s.knowledge.includes('S00')||new Set(s.knowledge).size!==s.knowledge.length||
   s.knowledge.some(code=>!tech[code]||!tech[code].parents.every(id=>has(s,id)))||
   !s.bound.includes(s.nature)||s.bound.some(n=>!natures.includes(n))||
   natures.some(n=>!Number.isInteger(s.mana[n])||s.mana[n]<0))throw Error('Invalid discoveries or mana')
 for(const t of s.towns){
   if(!t.buildings.every(id=>projects[id]?.kind==='B')||
      !t.companies.every(c=>projects[c.type]?.kind==='U'&&c.hp>0&&c.hp<=c.max)||
      Object.keys(materials).some(k=>!Number.isInteger(t[k])||t[k]<0))throw Error('Invalid town projects')
 }
 for(const [k,v] of Object.entries(s.spent)){
   const p=projects[v.project]
   if(!p||key(p,v.town)!==k||!s.towns.some(t=>t.id===v.town))throw Error('Invalid reservation')
 }
}
return {ages,patrons,natures,tech,projects,list,materials,effectNames,has,ageOf,picks,label,key,blocked,initialize,settlement,
        inventory,freeSpace,stats,manaInfo,begin,bonus,complete,provision,finish,disband,dismantle,cancel,validate,threat}
})()
if(typeof module!=='undefined')module.exports=Knowledge
