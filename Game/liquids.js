'use strict'
// A local capacity budget. No player stock, cross-hex pooling or implicit substitution.
const Liquids=(()=>{
 const Z=typeof module==='undefined'?Zones:require('./zones')
 const B=Z.B,round=B.round
 const names={water:'Water',lava:'Lava',arcana:'Arcana',brine:'Brine',oil:'Oil',sap:'Sap',acid:'Acid'}
 const recipes={
   B_Desalination_Plant:{brine:2},B_Aether_Still:{water:1,lava:1},
   B_Lava_Forge:{lava:2},B_Runic_Press:{arcana:1},B_Salt_Pans:{brine:2},
   B_Fuel_Distillery:{oil:2},B_Resin_Workshop:{sap:1},B_Etching_Works:{acid:1,water:1}
 }
 const produces=p=>p?.kind==='B'&&Object.hasOwn(names,p.stat)
 const amount=(p,job)=>p.n*(1+(job?.upgrade||0))
 const fmt=values=>Object.entries(values).filter(([,n])=>n).map(([k,n])=>n+' '+k).join(' + ')||'none'
 function cost(p,job){
   if(!p||p.kind!=='B')return {}
   if(recipes[p.id])return recipes[p.id]
   if(p.id==='B_Field')return B.crops[job?.crop??'grain'].needs
   if(produces(p)||['housing','space','defense','heat','capacity'].includes(p.stat)||p.id==='B_Dirt_Road')return {}
   return {water:p.id==='B_Pasture'?2:1}
 }
 function cell(s,t,hex,projects){
   const c=t.climate[hex],home=+hex===t.id,local=Z.entries(t,hex)
   const people=local.reduce((n,e)=>n+(e.job?.workers||0),0)+(home?Z.idle(t):0)
   const companies=home?t.companies.length:0,rates=B.rates(s,c)
   const lines={},dry=new Set(),pending=[],converters=[],running=new Set()
   for(const kind of Object.keys(names)){
     const base=c.liquids[kind]||0,rate=rates[kind]||0
     const bonus=kind==='water'?Number(s.irrigation)+(home?(t.spring||0)+t.rainfall.reduce((v,r)=>v+(r.until>s.turn?r.n:0),0):0):0
     const bins=Z.S.zero()
     bins[0]=base+bonus
     lines[kind]={kind,base,rate,bonus,bins,staffed:0,converted:0,conversion:0,pops:round(people*rate),companies:round(companies*rate),buildings:0,level:base+bonus}
   }
   for(const e of local){
     if(e.at===t.damage||!e.job)continue
     const p=projects[e.job.id]
     if(e.job.id==='gather'&&e.zone.source){
       const l=lines[e.zone.source],grade=Z.S.siteGrade(e)
       // Promote one natural supply point at this site without counting it twice.
       if(grade>1&&l.bins[0]>0){
         l.bins[0]--;l.bins[grade-1]+=grade
         l.level+=grade-1;l.bonus+=grade-1
       }
     }
     if(!p)continue
     const needs=cost(p,e.job)
     if(produces(p)){
       if(!e.job.workers)continue
       const n=amount(p,e.job),i=e.job.upgrade||0
       if(recipes[p.id])converters.push({at:e.at,needs,type:p.stat,n,i})
       else{lines[p.stat].bins[i]+=n;lines[p.stat].level+=n;lines[p.stat].staffed+=n}
     }else if(Object.keys(needs).length)pending.push({at:e.at,needs})
   }
   // Explicit converters consume only available primary capacity after living needs.
   // Their outputs are not eligible as inputs to another converter in this season.
   const free={}
   for(const l of Object.values(lines))free[l.kind]=round(l.level-l.pops-l.companies)
   const enough=needs=>Object.entries(needs).every(([k,n])=>free[k]>=n)
   for(const r of converters){
      for(const [k,n] of Object.entries(r.needs))lines[k].buildings+=n
      if(!enough(r.needs)){dry.add(r.at);continue}
      for(const [k,n] of Object.entries(r.needs)){
        free[k]=round(free[k]-n);lines[k].conversion+=n
      }
      lines[r.type].bins[r.i]+=r.n
      lines[r.type].converted+=r.n
      running.add(r.at)
   }
   for(const l of Object.values(lines)){
      free[l.kind]=round(free[l.kind]+l.converted);l.level+=l.converted
   }
   for(const r of pending){
      for(const [k,n] of Object.entries(r.needs))lines[k].buildings+=n
      if(!enough(r.needs)){dry.add(r.at);continue}
      for(const [k,n] of Object.entries(r.needs))free[k]=round(free[k]-n)
   }
   const rows=Object.values(lines)
   for(const l of rows){
      l.demand=round(l.pops+l.companies+l.buildings)
      l.short=Math.max(0,round(l.demand-l.level))
      l.left=free[l.kind]
   }
   return {hex:+hex,people,lines,dry,running,rows:rows.filter(l=>l.level||l.demand||l.kind==='water'),
     thirsty:rows.some(l=>l.pops>l.level),short:rows.some(l=>l.short),
     canGrow:rows.every(l=>l.level>=round(l.demand+l.rate)),
     fed:rows.reduce((n,l)=>l.rate?Math.min(n,Math.max(0,Math.floor((l.level-l.pops+.0001)/l.rate))):n,companies)}
 }
 function report(s,t,projects){
   const cells=Object.keys(t.land).map(id=>cell(s,t,id,projects))
   return {cells,home:cells.find(c=>c.hex===t.id),dry:new Set(cells.flatMap(c=>[...c.dry])),
     short:cells.some(c=>c.short),thirsty:cells.find(c=>c.thirsty)}
 }
 return {names,recipes,produces,amount,fmt,cost,cell,report}
})()
if(typeof module!=='undefined')module.exports=Liquids
