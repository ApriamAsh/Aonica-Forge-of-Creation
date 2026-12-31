'use strict'
// A common projection for the map overlay, population policy and stores.
const Ledger=(()=>{
 const S=Stores,K=Knowledge
 const total=(list,fn)=>list.reduce((v,r)=>v+fn(r),0)
 const sign=n=>n>0?'+'+n:String(n)
 function tiers(ts,k){
   return bins(S.zero().map((_,i)=>total(ts,t=>t.lots[k]?.[i]||0)))
 }
 function bins(values){
   return '<span class="tiers">'+values.map((n,i)=>{
     return '<span class="'+(n?'positive':'')+'" title="'+n+' usable points at tier '+(i+1)+'">T'+(i+1)+' <b>'+n+'</b></span>'
   }).join('')+'</span>'
 }
 function growth(group,item,link){
   const b=Rules.growthForecast(w,s),g=s.lastGrowth
   const goal=s.growth==='all'?b.people:Math.min(b.people,s.growth)
   const diet=Object.entries(b.stock).filter(([,n])=>n).map(([k,n])=>S.food[k]+' '+n+(b.use[k]?' (−'+b.use[k]+')':'')).join('　·　')
   group('National growth · winter')
   const policy='<div class="ration"><label>Growth rations <input type="number" id="growthLimit" min="0" max="'+b.people+'" step="1" value="'+goal+'" '+(s.end?'disabled':'')+'></label>'+
     '<button data-diet="all" aria-pressed="'+(s.growth==='all')+'" '+(s.end?'disabled':'')+'>All eligible</button>'+
     '<button data-diet="0" aria-pressed="'+(!s.growth)+'" '+(s.end?'disabled':'')+'>Off</button></div>'
   item((s.growth==='all'?'All eligible':!s.growth?'Growth off':'Up to '+goal+' pops')+'　·　'+b.dice+'d6 projected',
     'Every pop eats 20 nutrition. A growth ration replaces that meal with 20 each from three foods. Each full six across the national roll adds one idle pop.<br>'+
     '<b>'+b.available+'</b> projected nutrition　− '+b.base+' base　− '+(40*b.dice)+' extra　= '+sign(b.available-b.needed)+' remaining'+
     '<br>Winter estimate · '+(diet||'No food')+'<br>'+b.possible+' of '+b.people+' pops can receive a growth ration at current production. Regular meals come first.',policy,null,b.available<b.base)
   if(g)item('Last winter　·　'+g.births+(g.births===1?' new pop':' new pops'),g.rolls.length+'d6　['+g.rolls.join(' ')+']　= '+S.sum(g.rolls)+' total　·　'+g.nutrition+' nutrition spent',link('view','stock','Stores'))
 }
 function map(){
   const root=$('ledger')
   if(!s.towns.length){root.hidden=true;return}
   root.hidden=false
   const list=s.towns.map(t=>({t,inv:K.inventory(s,t),forecast:Rules.forecast(w,s,t),rows:S.produce(w,s,t,K)}))
   const b=Rules.growthForecast(w,s)
   const cnt=f=>total(list,f)
   const food=cnt(x=>x.t.food),wood=cnt(x=>x.t.wood),need=cnt(x=>x.forecast[2].need)
   const troops=cnt(x=>6*x.t.companies.length+War.upkeep(w,s,x.t))+total(s.hospital,x=>6*Math.ceil(x.people/100))
   const cells=list.flatMap(x=>x.forecast[1].report.cells)
   const short=cells.filter(c=>c.short).length
   const row=(k,n,inc,use,warn=false)=>'<div class="goodsRow'+(warn?' risk':'')+'"><span>'+k+'</span><b>'+n+'</b><i>'+(inc?sign(inc):'–')+'</i><em>'+(use?'−'+use:'–')+'</em></div>'
   const detail=(id,title,body)=>'<details id="'+id+'" '+($(id)?.open?'open':'')+'><summary>'+title+'</summary>'+body+'</details>'
   let html='<div class="goodsRow captions"><span>Stores</span><span>Held</span><span>Gain</span><span>Use</span></div>'
   html+=row('Nutrition',food,cnt(x=>x.forecast[0].income),troops+cnt(x=>x.t.food-x.forecast[0].stock),b.available<b.base)
   html+=row('Wood',wood,cnt(x=>x.forecast[2].income),cnt(x=>x.t.wood-x.inv.wood),list.some(x=>x.forecast[2].balance<0))
   for(const k of Object.keys(K.materials)){
     if(k==='wood')continue
     const n=cnt(x=>x.t[k]),use=cnt(x=>x.t[k]-x.inv[k])
     const gain=cnt(x=>total(x.rows,r=>r.k===k?r.n*r.grade:0))
     if(n||gain||use||['stone','fibre','metal'].includes(k))html+=row(K.materials[k],n,gain,use)
   }
   html+='<small>Per season · includes queued costs</small>'
   const {mana,aenima}=K.energy(s)
   html+=detail('manaRows','Mana & Aenima',row('Aenima',s.aenima,aenima,K.P.aenima(s).held)+
     Object.entries(mana).map(([n,m])=>row(n,s.mana[n]+'/'+m.cap,m.rate,m.held)).join('')+'<small>Mana shows stock / capacity. Gains exclude offerings and rites.</small>')
   const incoming=k=>cnt(x=>total(x.rows,r=>r.k===k?r.n*r.grade:0))
   html+=detail('mealRows','Food by type',S.types.map(k=>row(S.food[k],cnt(x=>S.total(x.t,k)),incoming(k),b.use[k])).join('')+'<small>Use shows projected growth servings only. Other meals use plentiful foods first.</small>')
   const raw=[...new Set(list.flatMap(x=>[...Object.keys(x.t.harvest),...x.rows.filter(r=>r.k.startsWith('raw/')).map(r=>r.k.slice(4))]))].sort()
   if(raw.length)html+=detail('harvestRows','Named harvests',raw.map(k=>row(escapeText(k),cnt(x=>x.t.harvest[k]||0),incoming(S.raw(k)),0)).join(''))
   const liquids=Object.keys(K.L.names).map(k=>{
     const lines=cells.flatMap(c=>c.rows.filter(r=>r.kind===k))
     if(!lines.length)return ''
     const usage=total(lines,r=>r.demand),supply=total(lines,r=>r.level)
     return '<div class="winterLine '+(lines.some(r=>r.short)?'risk':'')+'"><span>'+K.L.names[k]+'</span><b>'+Zones.B.round(usage)+' / '+Zones.B.round(supply)+'</b></div>'
   }).join('')
   html+=detail('liquidRows','Cell liquids · used / supply',liquids+'<small>Local only. Red indicates a shortage in at least one hex.</small>')
   html+='<div class="winterHead">WINTER　 /　 '+b.dice+'d6 growth</div>'
   html+='<div class="winterLine"><span>Meals</span><b>'+b.needed+' nutrition</b></div><div class="winterLine"><span>Heating</span><b>'+need+' wood</b></div>'
   html+='<div class="winterLine '+(short?'risk':'')+'"><span>Liquids</span><b>'+(short?short+' short hexes':'Supplied')+'</b></div>'
   html+='<div class="winterLine"><span>Idle pops</span><b>'+cnt(x=>Zones.idle(x.t))+' / '+b.people+'</b></div>'
   if(!cnt(x=>x.rows.some(r=>S.isFood(r.k))?1:0))html+='<button id="firstCamp">'+(s.towns.some(t=>Zones.entries(t).some(e=>e.job?.camp&&Zones.output(w,s,t,e)[0]==='food'))?'Staff':'Build')+' a food camp ›</button>'
   html+='<div class="supplyLinks"><button id="showStores">Resources</button><button id="showMeals">Growth</button></div>'
   $('ledgerBody').innerHTML=html
   $('showStores').onclick=()=>Realm.show('stock')
   $('showMeals').onclick=()=>Realm.show('pops')
   if($('firstCamp'))$('firstCamp').onclick=()=>{
     const sites=s.towns.flatMap(t=>Zones.entries(t)).filter(e=>e.i===0&&['bare','gather'].includes(e.job?.id)&&['Hunt','Farm','Grove','Fish','Forage'].includes(Zones.camp(w,e)))
     const e=sites.find(e=>e.job.id==='gather')||sites.find(e=>!Zones.taken(s,e.at))||sites[0]
     if(e){focus(e.hex);Territory.open(e.hex,e.z)}else Realm.show('land')
   }
 }
 return {growth,map,tiers,bins}
})()
