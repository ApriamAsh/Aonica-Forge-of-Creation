'use strict'
// Work succeeds directly. A settlement shares one local production pool across
// building sites and recipes. All settlements contribute to national study.
const Work=(()=>{
 const K=typeof module==='undefined'?Knowledge:require('./knowledge')
 const {E,Z}=K
 function pool(s,id,a){
   const p=K.projects[a]
   if(p?.kind==='R'||a==='study')return 'study'
   if(a==='found')return s.towns[0].id
   if(['B','Z'].includes(p?.kind)||p?.goods||['repair','farm'].includes(a))return id
 }
 function totals(w,s){
   const result={study:s.inspiration.study}
   for(const t of s.towns){
     const b=K.stats(s,t),y=Z.yields(w,s,t)
     result[t.id]=(b.craft||0)+(y.craft||0)+(t===s.towns[0]?s.inspiration.craft:0)
     result.study+=(b.study||0)+(y.study||0)
     // Use the same signed fractions and cap at zero as the start of a turn.
     let base
     for(const n of s.bound){
       const a=s.spirits[n],D=K.P.D
       if(!['study','craft'].includes(D.gifts[a.patron].blessing.reward))continue
       const b=D.blessing(s,K,a,t,base??=D.activity(w,s,t,K))
       const key=b.reward==='study'?'study':t.id
       result[key]=Math.max(0,result[key]+b.amount)
     }
   }
   return result
 }
 function balance(w,s,skip){
   const result=totals(w,s)
   for(const o of s.orders)if(o.work&&o!==skip)result[pool(s,o.id,o.a)]-=o.work
   return result
 }
 function enough(w,s){
   return !s.orders.some(o=>o.work)||Object.values(balance(w,s)).every(x=>x>=0)
 }
 function need(s,id,a,qty=1){
   const p=K.projects[a]
   if(p)return p.price*qty-(s.progress[K.key(p,id)]||0)
   return ({study:12,farm:5,found:6}[a]||0)-(s.progress[a==='study'?a:a+':'+id]||0)
 }
 function limit(w,s,id,a,qty=1,skip){
   const key=pool(s,id,a)
   return key===undefined?0:Math.min(balance(w,s,skip)[key],need(s,id,a,qty))
 }
 function assign(w,s,o,n){
   if(s.end||!s.orders.includes(o)||!Number.isSafeInteger(n)||n<0||(!n&&!o.dice.some(Boolean))||
     n>limit(w,s,o.id,o.a,o.qty||1,o))return false
   if(n)o.work=n
   else delete o.work
   return true
 }
 function available(s,t,id){return id==='spear'?K.inventory(s,t).spear:E.count(t,id)}
 function tool(w,s,t,at,index,slot,id){
   if(s.end||!s.towns.includes(t)||!Number.isSafeInteger(index)||index<0||![0,1,2].includes(slot))return false
   const e=Z.get(t,at),holder=at?e?.job:t
   if(!holder||index>=(holder.id==='gather'?1:at?holder.workers:Z.idle(t)))return false
   if(id&&holder.id==='gather'&&(!E.fits(id,'tool')||!E.applies(w,e,null,Z.output(w,s,t,e),id)))return false
   const before=E.kits(holder,index),old=before[slot],ids=before.slice()
   if(slot>ids.length||!id&&!old||id&&(!E.fits(id,'tool')||ids.includes(id)||available(s,t,id)<1))return false
   if(id)ids[slot]=id
   else ids.splice(slot,1)
   E.put(holder,index,ids)
   if(!enough(w,s)){E.put(holder,index,before);return false}
   if(old)E.change(t,old,1)
   if(id)E.change(t,id,-1)
   return true
 }
 function outfit(s,t,c,slot,id){
   if(s.end||!s.towns.includes(t)||!c||c.returning||!['weapon','armor'].includes(slot))return false
   const army=s.armies.find(a=>a.companies.includes(c))
   if(army?army.hex!==t.id||s.orders.some(o=>o.plan?.army===army.id):!t.companies.includes(c))return false
   const old=c[slot]
   if(!id&&!old||id&&(!E.fits(id,slot)||old===id||available(s,t,id)<1))return false
   const delta=stat=>(E.goods[id]?.[stat]||0)-(E.goods[old]?.[stat]||0)
   const hp=delta('hp')
   // Preserve damage across swaps. Removing protection cannot heal or kill.
   if(c.hp+hp<=0)return false
   c.hp+=hp;c.max+=hp;c.power+=delta('power')
   if(old)E.change(t,old,1)
   if(id){E.change(t,id,-1);c[slot]=id}
   else delete c[slot]
   return true
 }
 return {pool,totals,balance,enough,need,limit,assign,available,tool,outfit}
})()
if(typeof module!=='undefined')module.exports=Work
