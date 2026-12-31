'use strict'
// A lot stores usable points, not a second supply of items. An intact tier-six
// unit is six points. Cutting off one point leaves five at the original grade.
const Stores=(()=>{
 const food={grain:'Grain',fruit:'Fruit',vegetables:'Vegetables',nuts:'Nuts',meat:'Meat',fish:'Fish',milk:'Milk',eggs:'Eggs',honey:'Honey'}
 const types=Object.keys(food)
 const materials=['wood','stone','metal','trophies','fibre','hides','leather','rope','spear','mount']
 const sum=a=>a.reduce((n,x)=>n+x,0)
 const zero=()=>[0,0,0,0,0,0]
 const valid=n=>Number.isSafeInteger(n)&&n>=0
 const isFood=k=>Object.hasOwn(food,k)
 const raw=name=>'raw/'+name
 const total=(t,k)=>sum(t.lots[k]||zero())
 const pantry=t=>Object.fromEntries(types.map(k=>[k,total(t,k)]))
 const people=s=>sum(s.towns.map(t=>t.pop))
 const tier=(q,level=1)=>Math.min(6,level+[30,55,75,90,98].filter(n=>q>n).length)
 // A camp raises the site's base tier. Attachments share the same source.
 function siteGrade(e){
   const camp=e.job?.camp?e.job:e.zone.slots[0]
   return Math.min(6,(e.zone.tier||1)+(camp?.level||1)-1)
 }
 // Mana and Aenima are tribal reserves. As in town stores, bins contain usable
 // points. Spending a fraction of a higher-tier unit keeps the remainder there.
 function essence(s,key,points,grade=1){
   const pool=key==='Aenima'?s:s.mana
   const name=key==='Aenima'?'aenima':key
   const bins=s.essence[key]
   if(!valid(pool[name]+points)||!Number.isInteger(grade)||grade<1||grade>6)throw Error('Invalid reserve')
   if(points<0)draw(s.essence,key,-points)
   else bins[grade-1]+=points
   pool[name]+=points
 }
 function validateEssence(s,natures){
   for(const n of [...natures,'Aenima']){
     const bins=s.essence[n]
     if(!Array.isArray(bins)||bins.length!==6||!bins.every(valid)||sum(bins)!==(n==='Aenima'?s.aenima:s.mana[n]))throw Error('Invalid reserve tiers')
   }
 }
 function family(site){
   if(!site)return 'vegetables'
   if(site.category==='Animals')return 'meat'
   if(site.category==='Water')return 'fish'
   if(/Fruit/.test(site.type))return 'fruit'
   if(/Grain/.test(site.type))return 'grain'
   if(/Nut/.test(site.type))return 'nuts'
   return 'vegetables'
 }
 function foodAt(cell,z,camp){
   return cell.zones[z].food??(camp==='Fish'?'fish':family(cell.sites[z]))
 }
 function change(t,k,n){
   if(k.startsWith('raw/')){
     const name=k.slice(4)
     t.harvest[name]=(t.harvest[name]||0)+n
   }else t[isFood(k)?'food':k]+=n
 }
 function add(t,k,units,grade=1){
   if(!valid(units)||!Number.isInteger(grade)||grade<1||grade>6)throw Error('Invalid resource batch')
   if(!units)return
   const points=grade*units
   ;(t.lots[k]??=zero())[grade-1]+=points
   change(t,k,points)
 }
 // General meals spend plentiful foods first. Never turn similar preparations
 // or two quality grades into extra kinds of food for the growth check.
 function draw(lots,key,need){
   const keys=key==='food'?types.slice().sort((a,b)=>sum(lots[b]||[])-sum(lots[a]||[])):[key]
   const paid={}
   for(const k of keys){
     if(!lots[k]||!need)continue
     for(let i=0;i<6&&need;i++){
       const n=Math.min(need,lots[k][i])
       if(n){
         const row=paid[k]??=zero()
         row[i]+=n;lots[k][i]-=n;need-=n
       }
     }
   }
   return paid
 }
 function take(t,k,n){
   if(!valid(n))throw Error('Invalid resource cost')
   const paid=draw(t.lots,k,n)
   for(const [id,bins] of Object.entries(paid))change(t,id,-sum(bins))
   return paid
 }
 function give(t,paid){
   for(const [k,bins] of Object.entries(paid)){
     const row=t.lots[k]??=zero()
     for(let i=0;i<6;i++)row[i]+=bins[i]
     change(t,k,sum(bins))
   }
 }
 // Import earlier ungraded stocks and reconcile individual counters still used
 // by older scenarios. An old single food stock counts as grain alone.
 function sync(t){
   t.lots??={};t.metal??=0;t.trophies??=0
   function match(k,n){
     const delta=n-(k==='food'?sum(Object.values(pantry(t))):total(t,k))
     if(delta>0){
       const row=t.lots[k==='food'?'grain':k]??=zero()
       row[0]+=delta
     }else if(delta<0)draw(t.lots,k,-delta)
   }
   match('food',t.food)
   for(const k of materials)match(k,t[k]||0)
   for(const [name,n] of Object.entries(t.harvest))match(raw(name),n)
 }
 function validate(t){
   if(t.lots===undefined)sync(t)
   if(!t.lots||Array.isArray(t.lots)||typeof t.lots!=='object')throw Error('Invalid stores')
   for(const [k,v] of Object.entries(t.lots)){
     if(!(isFood(k)||materials.includes(k)||k.startsWith('raw/')&&Object.hasOwn(t.harvest,k.slice(4)))||
       !Array.isArray(v)||v.length!==6||!v.every(valid)||!valid(sum(v)))throw Error('Invalid stock tier')
   }
   sync(t)
 }
 function batches(w,s,t,K,e,workers=e.job.workers){
   const Z=K.Z,j=e.job,pair=Z.output(w,s,t,e)
   if(!pair||!workers)return []
   const site=w.cells[e.hex].sites[e.z],grade=siteGrade(e)
   const rows=[],put=(k,n)=>{if(n)rows.push({k,n,grade})}
   const [kind,rate]=pair
   const key=kind==='food'?foodAt(w.cells[e.hex],e.z,j.camp):kind
   if(['food','wood','stone','metal','fibre'].includes(kind))put(key,rate*workers+K.E.boost(w,e,null,pair,kind))
   if(j.camp==='Hunt'){
     const n=workers*j.level
     put('hides',(j.herd?4:2)*n)
     put('eggs',(j.herd?4:1)*n)
     put('milk',(j.herd?5:1)*n)
     if(!j.herd)put('trophies',n)
   }
   if(site)put(raw(Z.commodity(site)),Z.harvestRate(site,j.level)*workers)
   return rows
 }
 // Traps can produce without workers. Other processing buildings need a
 // staffed source and inherit the grade of the material they process.
 function produce(w,s,t,K){
   const Z=K.Z,b=K.stats(s,t),dry=K.liquidReport(s,t).dry,rows=[]
   for(const e of Z.crew(t)){
     if(e.job.id==='gather'&&e.at!==t.damage&&!dry.has(e.at))rows.push(...batches(w,s,t,K,e))
   }
   const first=rows.find(x=>isFood(x.k))
   function bonus(k,n){
     const source=rows.find(r=>r.k===k)
     if(source&&n>0)rows.push({k,n,grade:source.grade})
   }
   let basics=(b.food||0)+(b.trade||0),fields=b.crop||0
   const boosts={wood:b.wood||0,stone:b.stone||0,fibre:b.fibre||0}
   let mounts=t.mount
   for(const e of Z.buildings(t)){
     const p=K.projects[e.job.id]
     if((!e.job.workers&&!Z.passive[p.id])||t.damage===e.at||dry.has(e.at)||!Z.active(e,p))continue
     const n=K.buildingRate(t,p,e.job),grade=siteGrade(e)
     if(p.id==='B_Field'){
       rows.push({k:Z.B.crops[e.job.crop??'grain'].family||'grain',n,grade})
       fields-=n
     }else if(p.id==='B_Pen'){
       const count=Math.min(n,Math.max(0,4-Math.floor(mounts/grade)))
       if(count)rows.push({k:'mount',n:count,grade})
       mounts+=count*grade
     }else if(Z.allowed[p.id]&&Object.hasOwn(boosts,p.stat)){
       const k=p.id==='B_Deep_Shaft'&&e.zone.slots[0].camp==='Mine'?'metal':p.stat
       rows.push({k,n,grade})
       boosts[p.stat]-=n
     }else if(p.stat==='food'){
       const k=Z.passive[p.id]||({B_Pasture:'milk',B_Apiary:'honey'})[p.id]
       if(k){
         rows.push({k,n,grade})
         if(p.id==='B_Animal_Traps')rows.push({k:'hides',n:e.job.workers?2:1,grade})
         basics-=n
       }else if(['B_Drying_Racks','B_Smoking_Racks'].includes(p.id)){
         bonus('meat',n)
         basics-=n
       }
     }
   }
   if(first)bonus(first.k,basics)
   const crop=rows.find(r=>['grain','fruit','vegetables','nuts'].includes(r.k))
   if(crop)bonus(crop.k,fields)
   if(t.garden)rows.push({k:'vegetables',n:t.garden,grade:1})
   for(const [k,n] of Object.entries(boosts))bonus(k,n)
   const fibre=rows.find(r=>r.k==='fibre')
   if(b.rope&&fibre)rows.push({k:'rope',n:b.rope,grade:fibre.grade})
   return rows
 }
 function collect(t,rows){
   for(const {k,n,grade} of rows)add(t,k,n,grade)
 }
 function yields(rows){
   const values=[0,0,0]
   for(const {k,n,grade} of rows){
     if(isFood(k))values[0]+=n*grade
     else if(k==='wood')values[2]+=n*grade
   }
   return values
 }
 function diet(towns){
   return Object.fromEntries(types.map(k=>[k,sum(towns.map(t=>total(t,k)))]))
 }
 // A normal meal consumes 20 nutrition. One growth die upgrades that meal to
 // three servings of 20. Protect the normal meals first in the total budget.
 function plan(stock,pop,limit){
   const available=sum(Object.values(stock)),base=pop*20
   const cap=Math.min(pop,limit==='all'?pop:limit,Math.max(0,Math.floor((available-base)/40)))
   const use=Object.fromEntries(types.map(k=>[k,0]))
   let dice=0
   while(dice<cap){
     const choices=types.filter(k=>stock[k]-use[k]>=20)
     if(choices.length<3)break
     choices.sort((a,b)=>(stock[b]-use[b])-(stock[a]-use[a]))
     for(const k of choices.slice(0,3))use[k]+=20
     dice++
   }
   return {available,base,dice,use,needed:base+40*dice,ordinary:20*(pop-dice)}
 }
 function setLimit(s,n){
   if(s.end||n!=='all'&&(!valid(n)||n>people(s)))return false
   s.growth=n;return true
 }
 function meals(s){
   const budget=plan(diet(s.towns),people(s),s.growth)
   const short=new Set()
   // Spend specific portions while their full value is still available.
   for(const k of types){
     let need=budget.use[k]
     for(const t of s.towns){
       const n=Math.min(need,total(t,k))
       if(n)take(t,k,n)
       need-=n
     }
   }
   // First charge each town for its share of ordinary meals, then cover
   // remaining shortages out of national stores. No settlement rolls alone.
   let due=budget.ordinary,pops=people(s)
   const debts=s.towns.map(t=>{
     const portion=pops?Math.floor(due*t.pop/pops):0
     const n=Math.min(portion,t.food)
     take(t,'food',n);due-=portion;pops-=t.pop
     return portion-n
   })
   for(const [i,t] of s.towns.entries()){
     for(const source of s.towns){
       const n=Math.min(source.food,debts[i])
       take(source,'food',n);debts[i]-=n
     }
     if(debts[i])short.add(t.id)
   }
   return {budget,short}
 }
 function grow(s,budget,roll){
   const rolls=Array.from({length:budget.dice},()=>roll(s))
   const births=people(s)?Math.floor(sum(rolls)/6):0
   // Apportion the one national result by surviving population. Remainders
   // rotate their tie-break each year. Shelter never changes the result.
   const towns=s.towns.filter(t=>t.pop>0),population=sum(towns.map(t=>t.pop))
   const shares=towns.map((t,i)=>({t,i,n:Math.floor(births*t.pop/population),r:births*t.pop%population}))
   const start=Math.floor(s.turn/4)%Math.max(1,towns.length)
   shares.sort((a,b)=>b.r-a.r||(a.i-start+towns.length)%towns.length-(b.i-start+towns.length)%towns.length)
   const left=births-sum(shares.map(x=>x.n))
   const arrivals={}
   for(const [i,x] of shares.entries()){
     x.t.pop+=arrivals[x.t.id]=x.n+Number(i<left)
   }
   s.lastGrowth={turn:s.turn,rolls,births,arrivals,use:budget.use,nutrition:Math.min(budget.available,budget.needed)}
   s.log.push('National growth · '+rolls.length+'d6 ['+rolls.join(' ')+'] · '+sum(rolls)+' total · '+births+' new pops')
   for(const t of towns)if(arrivals[t.id])s.log.push(t.name+' · '+arrivals[t.id]+' new idle pops')
 }
 return {food,types,materials,people,zero,raw,isFood,sum,valid,tier,siteGrade,essence,validateEssence,total,pantry,family,foodAt,add,take,give,draw,sync,validate,batches,produce,collect,yields,diet,plan,setLimit,meals,grow}
})()
if(typeof module!=='undefined')module.exports=Stores
