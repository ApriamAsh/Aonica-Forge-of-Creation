'use strict'
// A company fights once as infantry, ranged or mounted. Its weapon determines
// its counter independently, so a mounted archer keeps the ranged counter.
const Battle=(()=>{
 const K=typeof module==='undefined'?Knowledge:require('./knowledge')
 const names=['Infantry','Ranged','Cavalry']
 const mounted=c=>K.projects[c.type].gear==='mount'
 function weapon(c){
   if(c.weapon)return K.E.goods[c.weapon].counter
   const gear=K.projects[c.type].gear
   if(['sling','bow'].includes(gear)||/Archers|Ballista|Cannon|Rifle|Bombard/.test(c.type))return 'ranged'
   return gear==='spear'||mounted(c)||/Lancer/.test(c.type)?'spear':'blade'
 }
 const group=c=>mounted(c)?2:weapon(c)==='ranged'?1:0
 const byId=(a,b)=>a.id-b.id
 const sum=arr=>arr.reduce((v,n)=>v+n,0)
 const power=c=>c.missed?Math.ceil(c.power/2):c.power
 const strength=cs=>sum(cs.map(power))
 function ranks(cs,enemy){
   const marked=new Set(),beats={spear:'blade',blade:'ranged',ranged:'spear'}
   const priority=cs.slice().sort((a,b)=>power(b)-power(a)||byId(a,b))
   for(const c of enemy.slice().sort(byId)){
     let reach=mounted(c)?2:1
     for(const target of priority){
       if(!marked.has(target.id)&&beats[weapon(c)]===weapon(target)){
         marked.add(target.id)
         if(!--reach)break
       }
     }
   }
   return names.map((name,i)=>{
     const units=cs.filter(c=>group(c)===i).sort(byId)
     const adjusted=units.map(c=>marked.has(c.id)?Math.ceil(power(c)/2):power(c))
     return {name,units,power:sum(adjusted),counters:units.filter(c=>marked.has(c.id)).length}
   })
 }
 function distribute(groups,damage){
   const targets=groups.filter(g=>g.units.length).sort((a,b)=>byId(a.units[0],b.units[0]))
   if(!targets.length)return
   const share=Math.floor(damage/targets.length)
   targets.forEach(({units},i)=>{
     let remaining=share+Number(i<damage%targets.length)
     for(const c of units){
       const hit=Math.min(c.hp,remaining)
       c.hp-=hit;remaining-=hit
     }
   })
 }
 function resolve(attacker,defender,attackHits=[1,1,1],defenseHits=[1,1,1]){
   const a=ranks(attacker,defender),b=ranks(defender,attacker)
   const damage=(groups,hits)=>sum(groups.map((g,i)=>g.power*hits[i]))
   const dealt=damage(a,attackHits),taken=damage(b,defenseHits)
   distribute(a,taken);distribute(b,dealt)
   const losses=army=>{
     const live=army.filter(c=>c.hp>0).sort(byId),fallen=army.length-live.length
     return {live,fallen,rout:2*strength(live)<=strength(army)}
   }
   const us=losses(attacker),them=losses(defender)
   return {us,them,dealt,taken,win:them.rout&&!us.rout,loss:us.rout&&!them.rout}
 }
 return {names,group,weapon,power,strength,ranks,resolve,sum}
})()
if(typeof module!=='undefined')module.exports=Battle
