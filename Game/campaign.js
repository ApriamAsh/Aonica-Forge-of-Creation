'use strict'
// Map targeting and the Soldiers register share one selected army. Orders only
// mutate the simulation through Rules.queue and War's garrison operations.
const Campaign=(()=>{
 const W=War,B=Battle,K=Knowledge
 const esc=x=>escapeText(String(x))
 const loc=h=>W.position(w,h)
 const get=()=>W.unit(s,active)
 const units=cs=>cs.map(c=>K.projects[c.type].name+(c.veteran?' ★':'')+' #'+c.id).join(' · ')
 const btn=(key,value,label,disabled=false)=>'<button data-'+key+'="'+value+'"'+(disabled?' disabled':'')+'>'+esc(label)+'</button>'
 const troop=c=>'<strong>'+esc(K.projects[c.type].name)+(c.veteran?' ★':'')+' #'+c.id+'</strong><span>'+B.weapon(c)+' · '+B.power(c)+' power · '+c.hp+'/'+c.max+' HP'+(c.missed?' · Hungry':'')+'</span>'
 let active=null,hint,submit
 function clear(){active=null;hint=null;$('armyStrip').hidden=true}
 function setup(){
   $('leaveField').onclick=()=>$('field').close()
   $('warSubmit').onclick=()=>submit?.()
   $('stopAim').onclick=()=>{clear();paint()}
   $('armyDetails').onclick=()=>{if(get())orders(get())}
   $('followTrail').onclick=()=>{if(get()&&hint!==undefined)target(hint)}
   $('battleBack').onclick=()=>{$('field').close();$('lands').close();Realm.reset();Realm.show('army')}
   document.addEventListener('keydown',e=>{
     if(e.key==='Escape'&&active&&!document.querySelector('dialog[open]')){clear();paint()}
   })
 }
 function show(title,meta,body,label,action){
   $('warTitle').textContent=title
   $('warMeta').textContent=meta
   $('fieldBody').innerHTML=body
   $('warMessage').textContent=''
   $('warSubmit').textContent=label||''
   $('warSubmit').hidden=!action
   $('warSubmit').disabled=!!s.end
   submit=action
   if(!$('field').open)$('field').showModal()
   $('fieldBody').scrollTop=0
 }
 function side(label,cs){
   return '<div class="force"><small>'+esc(label)+'</small><h3>'+cs.length*100+' soldiers · '+B.strength(cs)+' power</h3>'+
     cs.map(c=>'<div class="warUnit">'+troop(c)+'</div>').join('')+'</div>'
 }
 function pools(indices,all=false){
   const left=Rules.available(s)
   return '<div class="warPools">'+indices.map(i=>'<label>'+Rules.pools[i]+' · '+left[i]+' free<input type="number" min="0" max="'+left[i]+'" data-war-die="'+i+'" value="'+(i===5&&!all?0:left[i])+'"></label>').join('')+'</div>'
 }
 function dice(){
   const out=[0,0,0,0,0,0]
   for(const el of $('fieldBody').querySelectorAll('[data-war-die]'))out[el.dataset.warDie]=el.valueAsNumber
   return out
 }
 function error(text){$('warMessage').textContent=text}
 function send(h,verb,plan){
   if(!Rules.queue(w,s,h,verb,dice(),plan)){error('Check the available dice and the selected companies.');return}
   $('field').close();$('lands').close();Realm.reset()
   if(plan.army)active=plan.army
   else clear()
   render()
   $('notice').textContent=Rules.actions[verb][0]+' queued · Commit season to resolve'
 }
 function form(t){
   const ready=W.stationed(s,t),m=t.muster
   let body='<label>Army name<input id="armyName" maxlength="32" '+(m?'readonly':'')+'></label>'+
     '<p>Select ready companies. Each costs one success. The garrison keeps them until the muster finishes.</p>'+
     ready.map(c=>'<label class="warUnit enlist"><input type="checkbox" data-enlist="'+c.id+'" '+
       (m?'disabled '+(m.units.includes(c.id)?'checked':''):'checked')+'>'+troop(c)+'</label>').join('')+
     '<div id="musterTotal"></div>'+pools([1,5],!!m||ready.length>1)
   const picks=()=>[...$('fieldBody').querySelectorAll('[data-enlist]:checked')].map(e=>+e.dataset.enlist)
   const update=()=>{
     const cs=ready.filter(c=>picks().includes(c.id))
     $('musterTotal').textContent=cs.length*100+' soldiers · '+B.strength(cs)+' power · '+(m?.done||0)+' / '+cs.length+' successes · '+cs.length*6+' food each season · up to '+cs.length*12+' extra for packs'
     $('warSubmit').disabled=!cs.length||!!s.end
   }
   show(m?'Continue muster':'Form army',t.name+'　 /　 '+loc(t.id),body,'Queue muster',()=>{
     const name=$('armyName').value.trim(),selected=picks()
     if(!name||!selected.length){error('Name the army and select a company.');return}
     send(t.id,'deploy',{name,units:m?.units||selected})
   })
   $('armyName').value=m?.name||('Army '+s.nextArmy+' · '+t.name).slice(0,32)
   for(const e of $('fieldBody').querySelectorAll('[data-enlist]'))e.onchange=update
   update()
 }
 function command(a){
   $('field').close();$('lands').close();Realm.reset()
   active=a.id;focus(a.hex)
 }
 function supplies(a){
   const town=W.line(w,s,a)
   return (town?'Supply from '+esc(town.name):'Supply line cut')+' · '+a.companies.length*6+' food / season · '+
     B.sum(a.companies.map(c=>c.packs))+' / '+(a.companies.length*2)+' packed rations<br>Field liquids · '+K.L.fmt(W.demand(s,w.cells[a.hex],a.companies.length))+
     (a.companies.some(c=>c.missed)?' · <b>Short of supplies</b>':'')
 }
 function orders(a){
   const t=s.towns.find(t=>t.id===a.hex),r=W.enemy(s,a.hex),busy=W.pending(s,a)
   const partners=W.here(s,a.hex).filter(b=>b!==a&&!W.pending(s,b))
   const body=side('Field army',a.companies)+'<p>'+supplies(a)+'</p>'+
     '<p>Each company needs six food and two liquid levels adjusted by Blood. Known open land brings food and any spare matching liquid from a settlement. Spare supplies fill two carried rations. A shortage halves power and a second missed ration costs 2 HP.</p>'+
     (r?'<p class="risk">Occupying '+esc(r.name)+' territory. Leave an army here to hold it.</p>':'')+
     (a.prep?'<p>Approach '+a.prep.march+'/1 · Assault '+a.prep.assault+'/3 at '+loc(a.prep.target)+'. Moving away or preparing another attack resets progress.</p>':'')+
     (busy?'<p>Queued · '+Rules.actions[busy.a][0]+' at '+loc(busy.id)+'</p>':'')+
     '<div class="warPools">'+(t?btn('stand',a.id,'Garrison at '+t.name,!!busy||s.end):'')+
     partners.map(b=>btn('join',b.id,'Merge '+b.name+' into this army',!!busy||s.end)).join('')+'</div>'
   show(a.name,loc(a.hex)+'　 /　 '+w.cells[a.hex].biome,body,busy?'View on map':'Choose destination',()=>command(a))
   $('fieldBody').querySelector('[data-stand]')?.addEventListener('click',()=>{
     if(W.garrison(s,a)){clear();$('field').close();render()}
   })
   for(const b of $('fieldBody').querySelectorAll('[data-join]'))b.onclick=()=>{
     if(W.combine(s,a,W.unit(s,+b.dataset.join))){render();orders(a)}
   }
 }
 function peace(r){
   show('Peace with '+r.name,'Negotiations　 /　 '+r.peace+' of 8 successes',
     '<p>Return all occupied territory and exchange prisoners. Your occupying armies withdraw home. Both nations observe a four-season truce.</p><p>'+
     W.held(s,r).length+' hexes occupied · '+r.captives+' captives · '+r.prisoners+' of your soldiers held</p>'+pools([2,4,5]),'Queue peace talks',()=>send(r.lands[0],'peace',{}))
 }
 function suggest(a,h,total){
   const p=W.stage(a,h),v=[0,0,0,0,0],def=W.enemy(s,h).forts[h]
   const ranks=B.ranks(a.companies,def)
   const strongest=ranks.reduce((best,g,i)=>g.power>ranks[best].power?i:best,0)+2
   // First prepare the approach. Reserve dice for the strongest combat group
   // when there is a reasonable chance of finishing preparations this turn.
   if(!p.march){v[0]=Math.min(2,total);total-=v[0]}
   const need=3-p.assault
   const reserve=def.length&&total>=need+2?2:0
   v[1]=Math.min(need*2,total-reserve)
   v[strongest]=total-v[1]
   return v
 }
 function attack(a,h){
   const r=W.enemy(s,h),def=r.forts[h],p=W.stage(a,h),ranks=B.ranks(a.companies,def)
   const stages=['Approach · '+p.march+' / 1','Assault · '+p.assault+' / 3',...ranks.map(g=>g.name+' · '+g.power+' power'+(g.counters?' ↓':''))]
   const blocked=[p.march,p.assault===3,...ranks.map(g=>!g.units.length)]
   const values=()=>[...$('fieldBody').querySelectorAll('[data-split]')].map(x=>x.valueAsNumber)
   const body='<div class="opponents">'+side(a.name,a.companies)+side(r.name,def)+'</div>'+
     (!r.war?'<label class="declare"><input id="declareWar" type="checkbox"> Declare war on '+esc(r.name)+' when this season is committed</label>':'')+
     '<p>Prepare the approach and assault separately. Progress holds at this target. Each full six per pool gives one success. Only group dice deal damage. Both sides strike together.</p>'+
     pools([1,5],true)+'<div class="warSplit">'+stages.map((label,i)=>'<label>'+label+'<input data-split="'+i+'" type="number" min="0" value="0" '+(blocked[i]?'disabled':'')+'></label>').join('')+'</div>'+
     '<div id="splitNote"></div><details><summary>Battle rules and counters</summary><p>Spears counter blades, blades counter ranged weapons, and ranged weapons counter spears. Each counter halves power once, rounded up. Cavalry can counter twice. The defender rolls two dice per group. Losing half of starting power causes a rout. A victory occupies this hex while your army stays here.</p></details>'
   show('Assault · '+r.name,'Hostile order　 /　 '+loc(h)+'　 /　 '+w.cells[h].biome,body,'Queue assault',()=>{
     send(h,'assault',{army:a.id,split:values(),declare:!!$('declareWar')?.checked})
   })
   const inputs=[...$('fieldBody').querySelectorAll('[data-split]')]
   function check(){
     const v=values(),free=B.sum(dice())-B.sum(v),strike=B.sum(v.slice(2)),need=3-p.assault
     const warning=(!p.march&&!v[0]||v[1]<need)?'Preparation only · no combat possible this season':
       !strike&&def.length?'Prepare only · assign combat dice in a later season to engage':'Combat on successful preparation'
     $('warSubmit').textContent=!strike&&def.length?'Queue preparation':'Queue assault'
     $('splitNote').textContent=free===0?warning:free>0?free+' dice unassigned':(-free)+' dice over budget'
     $('warSubmit').disabled=!!s.end||free!==0||!B.sum(v)||inputs.some(e=>!e.validity.valid)||(!r.war&&!$('declareWar').checked)
   }
   const auto=()=>{
     const v=suggest(a,h,B.sum(dice()))
     inputs.forEach((e,i)=>e.value=v[i]);check()
   }
   for(const e of $('fieldBody').querySelectorAll('[data-war-die]'))e.oninput=auto
   for(const e of inputs)e.oninput=check
   if(!r.war)$('declareWar').onchange=check
   auto()
 }
 function target(h){
   const a=get()
   if(!a||s.end)return false
   if(h===a.hex){orders(a);return true}
   if(!w.cells[a.hex].neighbors.includes(h)||!W.land(w.cells[h])||W.pending(s,a))return false
   const r=W.enemy(s,h)
   if(r?.truce>s.turn){$('notice').textContent='Truce · '+(r.truce-s.turn)+' seasons left';return true}
   if(W.next(s,a,h)==='assault'){attack(a,h);return true}
   show('March to '+w.cells[h].biome,a.name+'　 /　 '+loc(a.hex)+' → '+loc(h),
     side('On the march',a.companies)+'<p>'+supplies(a)+'</p><p>One success moves one hex and reveals adjacent terrain. A failed roll holds position.</p>'+
     (W.enemy(s,a.hex)?'<p class="risk">Leaving an occupied hex can release it to the enemy.</p>':'')+pools([1,5]),'Queue march',()=>send(h,'march',{army:a.id}))
   return true
 }
 function refresh(){
   const a=get()
   if(!a||s.end){clear();return}
   const order=W.pending(s,a)
   hint=order?undefined:W.trail(w,s,a)
   $('armyStrip').hidden=false
   $('armyDetails').textContent='⚑ '+a.name+' · '+100*a.companies.length
   $('aimHelp').textContent=order?Rules.actions[order.a][0]+' queued · '+loc(order.id):'Choose a lit hex · Red to attack'
   $('followTrail').hidden=hint===undefined
   if(hint!==undefined)$('followTrail').textContent=(W.next(s,a,hint)==='assault'?'Assault':'Scout trail')+' · '+loc(hint)
 }
 function after(before){
   const formed=s.armies.find(a=>!before.includes(a.id))
   if(formed)active=formed.id
   const a=get()
   if(a)focus(a.hex)
   else render()
   const reports=s.reports.filter(x=>x.turn===s.turn-1)
   if(reports.length&&!s.end){
     const result=reports.map(x=>{
       const force=W.unit(s,x.army)
       const location=force?'Survivors at '+loc(force.hex)+' · '+force.companies.length*100+' soldiers':'No companies remain in the field.'
       const fallen=n=>n+(n===1?' company':' companies')+' fell · '+n*50+' dead'
       const advice=x.verdict==='Victory · occupied'?'Hold this hex with a company. Peace talks are available under Soldiers.':
         x.verdict==='Line held'?'Your preparations still stand. You can attack again next season.':location
       return '<h3>'+esc(x.verdict)+' · '+loc(x.hex)+'</h3><div class="opponents">'+
         '<div class="force"><small>'+esc(x.name)+'</small><h3>'+x.dealt+' damage dealt</h3><p>'+fallen(x.ours)+'<br>'+x.prisoners+' soldiers taken prisoner</p></div>'+
         '<div class="force"><small>'+esc(x.enemy)+'</small><h3>'+x.taken+' damage dealt</h3><p>'+fallen(x.theirs)+'<br>'+x.captives+' soldiers taken prisoner</p></div></div><p>'+advice+'</p>'
     }).join('<hr>')
     show('Battle report',Rules.seasons[(s.turn-1)%4]+'　 /　 Year '+(1+Math.floor((s.turn-1)/4)),result,'Return to map',()=>$('field').close())
   }
   if(!a&&active)clear()
 }
 function cell(h){
   const r=W.enemy(s,h),own=W.here(s,h),town=s.towns.find(t=>t.id===h)
   let html=own.map(a=>'<div class="fieldRow"><div><b>'+esc(a.name)+'</b><br>'+esc(units(a.companies))+' · '+B.strength(a.companies)+' power</div>'+
     btn('command',a.id,'Command')+'</div>').join('')
   if(town&&W.stationed(s,town).length)html+=btn('muster',h,town.muster?'Continue muster':'Form army',s.end||s.orders.some(o=>o.id===h&&['veteran','deploy'].includes(o.a)))
   if(r&&s.known.includes(h)){
     html+='<p>'+esc(r.name)+(r.lands[0]===h?' · Capital':' · Frontier')+' · '+(own.length?'Occupied':r.war?'At war':r.truce>s.turn?'Truce':'Neutral')+'</p>'
     if(r.forts[h].length)html+='<p>'+esc(units(r.forts[h]))+' · '+B.strength(r.forts[h])+' power</p>'
     if(!own.length)for(const a of s.armies)if(w.cells[h].neighbors.includes(a.hex))html+=btn('attack',a.id,'Assault with '+a.name,s.end||W.pending(s,a)||r.truce>s.turn)
   }
   return html
 }
 function act(d){
   if(d.muster!==undefined)form(s.towns.find(t=>t.id===+d.muster))
   else if(d.command)orders(W.unit(s,+d.command))
   else if(d.aim)command(W.unit(s,+d.aim))
   else if(d.attack)attack(W.unit(s,+d.attack),id)
   else if(d.peace!==undefined)peace(s.rivals[+d.peace])
   else if(d.release!==undefined){W.cancelMuster(s,s.towns.find(t=>t.id===+d.release));render()}
   else return false
   return true
 }
 return {setup,clear,get,target,refresh,after,cell,act,supplies,units}
})()
