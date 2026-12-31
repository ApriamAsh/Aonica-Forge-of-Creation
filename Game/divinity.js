'use strict'
const Divinity=(()=>{
 const gifts=typeof module==='undefined'?Gifts:require('./gifts')
 const rate=[2,4,6,10,20]
 const dice=['development','military','culture','research','commerce','leadership']
 const outputs={food:'food',wood:'wood',stone:'stone',fibre:'fibre',rope:'rope',spear:'spears',mount:'riding herds (cap 4)',
  defense:'defense',heal:'HP per company',heat:'fuel saved',water:'local water this season',
  study:'research successes next season',craft:'capital craft successes next season',mana:'patron mana',
  confluence:'mana per bound nature',sight:'frontier hexes charted',prospect:'nearby deposits identified',
  field:'food per working field',truce:'expansion progress lost per rival',council:'dice in each council sphere next season',
  garden:'permanent seasonal food',spring:'permanent water'}
 function describe(p){
   const parts=Object.entries(p.effects).map(([k,v])=>{
     if(k==='radius')return 'chart to radius '+v
     if(k==='veil')return 'hide the first company'
     if(k==='ward')return 'prevent building damage'
     if(k==='repair')return 'repair a damaged building'
     if(k==='heat'&&v===1000)return 'waive winter fuel'
     if(dice.includes(k))return '+'+v+' '+k+' '+(v===1?'die':'dice')+' next season'
     return v+' '+outputs[k]
   })
   return (p.all?'Nationwide · ':'')+parts.join(' · ')+(p.seasons>1?' · repeats for '+p.seasons+' seasons':'')
 }
 // Activity is measured once, from the season's starting workforce. A town
 // includes its outlying workplaces. Rates are stored in hundredths of a unit.
 const units={
   fishing:'fishing yield',water:'local water',mining:'stone output',walls:'buildings',roads:'claimed hexes',
   fields:'working field yield',trees:'woodland harvest',herds:'herds and animal workers',people:'pops',
   forage:'foraging yield',timber:'wood output',arms:'garrison strength',heat:'hot lands and fuel use',
   scouts:'known hexes (up to 25)',scholars:'research and pops',capital:'capital pops',holy:'staffed holy sites',
   cold:'cold lands and fuel use',wells:'mana infrastructure',weaving:'fibre output'
 }
 const count=(arr,test)=>arr.filter(test).length
 const holy=e=>['B_Temple','B_Shrine'].includes(e.job.id)
 function activity(w,s,t,K){
   const Z=K.Z,b=K.stats(s,t),work=Z.yields(w,s,t),cl=K.liquidReport(s,t)
   const workers=Z.crew(t).filter(e=>e.at!==t.damage&&!cl.dry.has(e.at))
   const site=e=>e.zone.kind==='deposit'?w.cells[e.hex].sites[e.z]?.category:''
   const pick=test=>workers.reduce((v,e)=>v+(test(e)?(Z.output(w,s,t,e)?.[1]||0)*e.job.workers:0),0)
   const hexes=Object.keys(t.land),fuel=Z.B.fuel(s,t,b.housing||0)
   const fields=workers.filter(e=>e.job.id==='B_Field')
   return {
     fishing:pick(e=>site(e)==='Water'),water:Math.floor(cl.home.rows.find(r=>r.kind==='water')?.level||0),
     mining:work.stone?(b.stone||0)+work.stone:0,walls:Z.buildings(t).length,roads:hexes.length,
     fields:fields.reduce((v,e)=>v+K.buildingRate(t,K.projects.B_Field,e.job),0),
     trees:pick(e=>site(e)==='Trees'||e.job.id==='timber'&&w.cells[e.hex].sites.some(x=>x.category==='Trees')),
     herds:t.mount+count(workers,e=>site(e)==='Animals'),people:t.pop,forage:pick(e=>['Farm','Forage','Grove'].includes(e.job.camp)),
     timber:work.wood?work.wood+(b.wood||0):0,arms:t.companies.reduce((v,c)=>v+c.power,0),
     heat:fuel+5*count(hexes,h=>w.cells[h].liquids.lava||w.cells[h].biome==='Hot Desert'),
     cold:fuel+5*count(hexes,h=>/Cold|Taiga|Tundra/.test(w.cells[h].biome)),scouts:Math.min(25,s.known.length),
     scholars:t.pop+(b.study||0)+(work.study||0),capital:t===s.towns[0]?t.pop:0,holy:count(workers,holy),
     wells:1+(b.mana||0)+(b.capacity||0)+(work.mana||0),weaving:2+(b.fibre||0)+(work.fibre||0)
   }
 }
 function covers(s,K,a,t,active=false){
   if(!t)return false
   if(a.stage===4||active&&a.stage>=3||t.land[a.home])return true
   if(a.stage<2)return false
   const dry=K.liquidReport(s,t).dry
   return K.Z.buildings(t).some(e=>holy(e)&&e.job.workers&&t.damage!==e.at&&!dry.has(e.at))
 }
 function blessing(s,K,a,t,activity){
   const b=gifts[a.patron].blessing
   const pct=!covers(s,K,a,t)?0:a.wrath?-rate[a.stage]:a.idle>=2?0:rate[a.stage]
   const amount=(t.grace?.[a.patron]||0)+pct*activity[b.basis]
   return {...b,pct,amount:Math.trunc(amount/100),carry:amount%100}
 }
 function name(b){return units[b.basis]+' → '+({study:'research',craft:'local craft',heal:'company recovery'}[b.reward]||outputs[b.reward])}
 function survey(w,s,t,effects){
   const seen=new Set(s.known),near=new Set([t.id])
   for(let i=0;i<(effects.radius||0);i++)for(const id of [...near])for(const x of w.cells[id].neighbors)near.add(x)
   for(const id of near)seen.add(id)
   const fringe=new Set()
   for(const id of seen)for(const x of w.cells[id].neighbors)if(!seen.has(x))fringe.add(x)
   for(const x of [...fringe].slice(0,effects.sight||0))seen.add(x)
   s.known=[...seen]
   let left=effects.prospect||0
   for(const id of new Set([...w.cells[t.id].neighbors,...seen])){
     if(!left)break
     if(!seen.has(id)||s.owned.includes(id))continue
     for(const site of w.cells[id].sites){
       const key=id+'/'+site.slot
       if(left&&!s.prospects.includes(key)){s.prospects.push(key);left--}
     }
   }
 }
 // Resolve national effects once, even on an invocation covering every town.
 function apply(w,s,K,turn,n,target,p){
   const e=p.effects
   if(e.truce)for(const r of s.rivals)r.progress=Math.max(0,r.progress-e.truce)
   dice.forEach((key,i)=>s.giftDice[i]+=(e[key]||0)+(i<5?e.council||0:0))
   for(const b of s.bound){
     const amount=(b===n?e.mana||0:0)+(e.confluence||0)
     if(amount)turn.giftMana[b]=(turn.giftMana[b]||0)+amount
   }
   for(const t of p.all?s.towns:[target]){
     const local=turn.towns[t.id]
     if(e.sight||e.radius||e.prospect)survey(w,s,t,e)
     if(e.ward)local.ward=true
     if(e.veil)local.veil=true
     if(e.repair)t.damage=null
     if(e.water)t.rainfall.push({until:s.turn+1,n:e.water})
     if(e.spring)t.spring=(t.spring||0)+e.spring
     if(e.garden)t.garden=(t.garden||0)+e.garden
     if(e.field){
       const dry=K.liquidReport(s,t).dry
       t.food+=e.field*count(K.Z.buildings(t),x=>x.job.id==='B_Field'&&x.job.workers&&x.at!==t.damage&&!dry.has(x.at))
     }
     if(e.mount&&t.mount<4)t.mount=Math.min(4,t.mount+e.mount)
     for(const k of ['food','wood','rope','stone','fibre','spear'])if(e[k])t[k]=Math.max(0,t[k]+e[k])
     for(const k of ['study','craft'])if(e[k])s.inspiration[k]+=e[k]
     K.Z.S.sync(t)
     if(e.heal)for(const c of t.companies)c.hp=Math.min(c.max,c.hp+e.heal)
     local.defense+=e.defense||0
     local.heat+=e.heat||0
   }
 }
 // Predict only earned effects at unchanged staffing. Future rituals and
 // successful orders are deliberately excluded from the winter forecast.
 function outlook(w,s,K,t,seasons){
   const base=activity(w,s,t,K)
   const result={food:0,wood:0,heat:0,next:{food:0,wood:0}}
   const dry=K.liquidReport(s,t).dry
   const fields=count(K.Z.buildings(t),e=>e.job.id==='B_Field'&&e.job.workers&&e.at!==t.damage&&!dry.has(e.at))
   const shadow={...t,grace:{...t.grace}}
   for(let i=0;i<seasons;i++){
     for(const n of s.bound){
       const a=s.spirits[n]
       if(!a)continue
       const b=blessing(s,K,{...a,wrath:Math.max(0,a.wrath-i),idle:(a.idle||0)+i},shadow,base)
       if(!['food','wood'].includes(b.reward))continue
       shadow.grace[a.patron]=b.carry
       result[b.reward]+=b.amount
     }
     for(const x of s.boons||[])if(x.until>s.turn+i&&(x.all||x.id===t.id)){
       const e=gifts[s.spirits[x.n].patron][x.verb].effects
       result.food+=(e.food||0)+(e.field||0)*fields
       result.wood+=e.wood||0
       if(i===seasons-1)result.heat+=e.heat||0
     }
     if(!i)result.next={food:result.food,wood:result.wood}
   }
   return result
 }
 function begin(w,s,K,turn){
   s.giftDice=dice.map(()=>0)
   turn.giftMana={}
   for(const t of s.towns){
     const base=activity(w,s,t,K)
     t.grace??={}
     for(const n of s.bound){
       const a=s.spirits[n],b=blessing(s,K,a,t,base)
       if(!b.pct)continue
       t.grace[a.patron]=b.carry
       if(!b.amount)continue
       // Store losses cannot take reserved materials. Wrath on healing
       // reduces seasonal recovery without directly killing soldiers.
       if(b.reward==='heal'||b.reward==='study'||b.reward==='craft'){
         if(b.reward==='heal')turn.towns[t.id].b.heal=(turn.towns[t.id].b.heal||0)+b.amount
         else if(b.reward==='study')turn.study=Math.max(0,turn.study+b.amount)
         else turn.craft[t.id]=Math.max(0,turn.craft[t.id]+b.amount)
       }else apply(w,s,K,turn,n,t,{effects:{[b.reward]:b.amount}})
       s.log.push(t.name+' · '+b.name+' '+(b.amount>0?'+':'')+b.amount+' '+b.reward)
     }
   }
   s.boons=(s.boons||[]).filter(x=>x.until>s.turn&&(x.all||s.towns.some(t=>t.id===x.id)))
   for(const x of s.boons){
     const p=gifts[s.spirits[x.n].patron][x.verb]
     apply(w,s,K,turn,x.n,s.towns.find(t=>t.id===x.id),p)
     s.log.push(p.name+' · '+(x.until-s.turn)+' seasons including this one')
   }
 }
 function invoke(w,s,K,turn,n,verb,t){
   const a=s.spirits[n],p=gifts[a.patron][verb]
   apply(w,s,K,turn,n,t,p)
   a[verb]=s.turn
   if(p.seasons>1)s.boons.push({n,verb,id:t.id,until:s.turn+p.seasons,all:p.all})
   s.log.push(p.name+' · '+(p.all?'Realm':t.name)+' · '+describe(p))
 }
 function validate(s){
   const small=x=>Number.isSafeInteger(x)&&x>=0
   if(s.giftDice!==undefined&&(!Array.isArray(s.giftDice)||s.giftDice.length!==6||!s.giftDice.every(x=>small(x)&&x<=100)))throw Error('Invalid divine dice')
   for(const t of s.towns){
     if(!small(t.garden??0)||!small(t.spring??0)||t.grace!=null&&typeof t.grace!=='object'||Object.entries(t.grace||{}).some(([k,v])=>!gifts[k]||!Number.isInteger(v)||Math.abs(v)>=100))throw Error('Invalid blessing')
   }
   for(const n of s.bound){
     const a=s.spirits[n]
     if(!small(a.idle??0)||(a.idle??0)>2)throw Error('Invalid devotion')
     for(const k of ['miracle','divine'])if(a[k]!==undefined&&(!small(a[k])||a[k]>=s.turn))throw Error('Invalid cooldown')
   }
   for(const x of s.boons||[]){
     const a=s.spirits[x.n],p=a&&gifts[a.patron][x.verb]
     if(!s.bound.includes(x.n)||!['miracle','divine'].includes(x.verb)||!small(x.until)||x.until>s.turn+p.seasons-1||
       !s.owned.includes(x.id)||x.all!==p.all)throw Error('Invalid divine duration')
   }
 }
 return {gifts,rate,describe,outlook,activity,covers,blessing,name,begin,invoke,validate}
})()
if(typeof module!=='undefined')module.exports=Divinity
