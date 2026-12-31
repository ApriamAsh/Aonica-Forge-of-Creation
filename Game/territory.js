'use strict'
const Territory=(()=>{
 const K=Knowledge,Z=Zones
 let hex,z,t,owned,upgrade
 const q=id=>w.cells[id].q+', '+w.cells[id].r
 const styles={
   district:'M3 20h18M5 20V9l4-4 4 4v11m0-9 3-3 4 4v8M8 20v-5h2v5M9 10v1m8 3v1',
   empty:'M3 9l9-5 9 5-9 5zM3 14l9 5 9-5M12 7v4M10 9h4',
   landmark:'M2 19l7-14 3 6 3-4 7 12zM6 11l3 2 2-3m3 0 2 3 2-1',
   gem:'M2 9l5-5h10l5 5-10 12zM2 9h20M12 21 8 9l4-5 4 5-4 12',
   tree:'M12 22v-6m0-14L5 11h3l-5 6h18l-5-6h3z',
   water:'M12 2C10 6 5 11 5 15a7 7 0 0 0 14 0c0-4-5-9-7-13zM8 15q0 3 3 3',
   crop:'M12 22V8m0 9Q4 17 4 11q8 0 8 6zm0-4q8 0 8-6-8 0-8 6zM12 9Q7 6 12 2q5 4 0 7z',
   herd:'M8 9C3 9 2 6 3 3l5 3c2-2 6-2 8 0l5-3q1 6-5 6m-9 0 2 10q3 3 6 0l2-10M10 11h.3M14 11h.3M10 17h4'
 }
 function glyph(zone,i){
    const type=w.cells[hex].sites[i]?.category
    const code=zone.kind==='deposit'?({Animals:'herd',Crops:'crop',Trees:'tree',Water:'water',Liquids:'water','Herbs/Mushrooms':'crop'}[type]||'gem'):zone.kind
    return '<svg viewBox="0 0 24 24" class="landIcon '+code+'" aria-hidden="true"><path d="'+styles[code]+'"/></svg>'
 }
 function setup(){
   $('overview').onclick=()=>{z=-1;upgrade=null;draw();$('landDetail').scrollTop=0}
   $('leaveLand').onclick=()=>$('lands').close()
   $('selectLand').onchange=()=>{focus(+$('selectLand').value);select(id)}
   $('realmPanel').addEventListener('close',()=>{if($('lands').open)select(id,false)})
   $('council').addEventListener('close',()=>{if($('lands').open)select(id,false)})
   $('landTiles').onclick=event=>{
     const b=event.target.closest('[data-zone]')
     if(b){z=Number(b.dataset.zone);upgrade=null;draw();$('landDetail').scrollTop=0}
   }
   $('landDetail').onclick=act
   $('landDetail').onchange=e=>{
      if(e.target.dataset.attune){
        const ok=K.attune(s,t,e.target.dataset.attune,e.target.value)
        render();draw(ok?'Attunement changed.':'Spend the stored mana before reducing its capacity.')
        return
      }
      const at=e.target.dataset.plant
      if(at){
        const job=Z.get(t,at).job,old=job.crop??'grain'
        if(!Z.plant(s,t,at,e.target.value))return
        const ok=Work.enough(w,s)
        if(!ok)job.crop=old
        render();draw(ok?'Planting changed. Check this field’s local liquid demand.':'This would interrupt allocated production. Reassign it in Orders first.')
      }
   }
 }
 function open(target,zone=-1){
   $('selectLand').innerHTML=[...new Set([target,...s.owned])].map(i=>{
      const home=Z.owner(s,i)
      if(!home)return '<option value="'+i+'">'+q(i)+' · Survey</option>'
      return '<option value="'+i+'">'+q(i)+' · '+escapeText(home.name)+(home.id===i?'':' lands')+'</option>'
   }).join('')
   select(target)
   if(Number.isInteger(zone)&&zone>=0&&zone<t.land[target].length){z=zone;draw()}
   $('lands').showModal()
 }
 function select(target,reset=true){
    if(reset||hex!==target){z=-1;upgrade=null;$('landDetail').scrollTop=0;$('landMap').scrollTop=0}
    hex=target;t=Z.owner(s,hex);owned=!!t
    if(!owned){
      t={land:{},climate:{},pop:0,companies:[],harvest:{},rainfall:[],id:-1,name:'Survey'}
      Z.create(w,t,hex)
    }
    $('selectLand').value=hex
    draw()
 }
 function describe(e){
    return q(e.hex)+' · '+Z.name(w,e)+' · slot '+(1+e.i)
 }
 function overview(c,liquid){
   const rival=s.known.includes(hex)&&War.enemy(s,hex)
   const here=Z.entries(t,hex),troops=t.id===hex?t.companies:[]
   const work=here.filter(e=>e.job).sort((a,b)=>b.job.workers-a.job.workers),stored=Object.entries(t.harvest)
   let h='<div class="row"><small>HEX '+q(hex)+' / '+(owned?'YOUR LANDS':rival?escapeText(rival.name):s.border.includes(hex)?'BORDER':'SURVEY')+'</small><button data-orders>Map orders ›</button></div>'
   h+='<h2>'+c.biome+'</h2><p>'+[Blood.tags(c),c.river?'River':c.fresh?'Near lake':'',c.feature].filter(Boolean).join(' · ')+'</p>'
   h+='<div class="geo">'+[['Elevation',Math.round(c.elevation)],['Heat',c.heat],['Moisture',c.moisture],['Catchment',c.flow]].map(([k,n])=>'<span>'+k+'<b>'+n+'</b></span>').join('')+'</div>'
   h+='<h3>Pops & garrison</h3>'
   if(owned){
     h+='<p>'+Blood.peoples[s.blood][0]+' · '+liquid.people+' pops present · '+(t.id===hex?Z.idle(t):0)+' idle here · '+troops.length*100+' soldiers</p>'
     h+='<small>Per pop · '+K.L.fmt(Blood.rates(s,t.climate[hex]))+'　/　'+escapeText(t.name)+' has '+t.pop+' residents</small>'
     h+=troops.map(a=>'<p>'+K.projects[a.type].name+(a.veteran?' ★':'')+' · '+a.hp+'/'+a.max+' HP · Power '+a.power+' · '+(a.training?'Training '+a.training:a.returning?'Returning '+a.returning:a.missed?'Hungry':'Stationed')+'</p>').join('')
     const threat=hex===t.id?K.threat(w,s,t):0
     if(threat)h+='<p class="risk">Incoming raid · strength '+threat+'</p>'
   }else h+='<p>'+(rival?'Rival territory · civilian numbers unknown.':'No stationed soldiers or resident pops.')+'</p>'
   h+=Campaign.cell(hex)
   h+='<h3>Buildings & gathering</h3><div class="worklist">'
   h+=work.map(e=>{
      const p=K.projects[e.job.id],site=c.sites[e.z]
      const extra=e.job.id==='bare'?Z.camps[Z.camp(w,e)]+' needed':e.job.id==='gather'?'Lv '+e.job.level+' · T'+Stores.siteGrade(e)+(site?' · Q'+site.quality+' × '+site.amount:''):Z.passive[p.id]?K.passiveText(p,Stores.siteGrade(e)):p.id==='B_Field'?Blood.crops[e.job.crop??'grain'].name:''
      return '<button data-detail="'+e.z+'"><span>'+(e.z+1)+'.'+(e.i+1)+'　'+Z.label(w,e,K.projects)+'</span><small>'+(t.damage===e.at?'Damaged':liquid.dry.has(e.at)?'Dry':extra)+'</small><span>'+e.job.workers+' pop'+(e.job.workers===1?'':'s')+' ›</span></button>'
   }).join('')+'</div>'
   h+='<h3>Liquid supply</h3>'
   for(const l of liquid.rows){
     h+='<p><b>'+K.L.names[l.kind]+' · '+l.demand+' / '+l.level+' used</b><br>Natural '+l.base+' · Improvements +'+l.bonus+' · Staffed +'+l.staffed+' · Converted +'+l.converted+'<br>Pops '+l.pops+' · Buildings '+l.buildings+' · Garrison '+l.companies+Ledger.bins(l.bins)+'</p>'
   }
   if(owned){
     h+='<h3>'+escapeText(t.name)+' · shared stores</h3><p>'+Object.entries({food:t.food,...K.inventory(s,t)}).map(([k,n])=>n+' '+(K.materials[k]||k)).join(' · ')+'</p>'
     if(stored.length)h+='<p>'+stored.map(([k,n])=>n+' '+escapeText(k)).join(' · ')+'</p>'
     h+='<small>'+Blood.effects(s.blood)+'</small>'
   }
   const orders=s.orders.filter(o=>o.at?o.at.startsWith(hex+':'):o.id===hex)
   const held=Object.entries(s.spent).filter(([,v])=>v.at?.startsWith(hex+':')||!v.at&&v.town===hex)
   h+='<h3>Orders & projects</h3><p>'+([...orders.map(o=>Rules.actions[o.a][0]+' · '+(War.free(o.a)?'free order':o.dice.reduce((a,b)=>a+b,0)+' dice'+(o.work?' + '+o.work+' assigned':''))),...held.map(([key,v])=>K.projects[v.project].name+' · '+(s.progress[key]||0)+' / '+K.projects[v.project].price)].join('<br>')||'No standing orders here.')+'</p>'
   return h
 }
 function draw(message){
   const c=w.cells[hex],zones=t.land[hex],open=zones.filter(zone=>zone.kind==='empty').length
   const liquid=K.liquids(owned?s:{...s,irrigation:false},t,hex)
   $('zoneMeta').textContent='HEX '+q(hex)+'　 /　'+c.biome.toUpperCase()+'　 /　'+(t.id===hex?'SETTLEMENT':owned?'CLAIMED LAND':'SURVEY')
   $('zoneTitle').textContent=t.name+' · Land & labour'
   $('liquidBudget').innerHTML='<div class="row"><small>CELL LIQUID SUPPLY</small><span>Used / available</span></div>'+liquid.rows.map(l=>
      '<div class="flow '+l.kind+'"><b>'+K.L.names[l.kind]+'</b><progress max="'+Math.max(1,l.level)+'" value="'+l.demand+'"></progress><span class="'+(l.short?'risk':'')+'">'+l.demand+' / '+l.level+'</span><small>Natural '+l.base+'　+'+(l.level-l.base)+' works & bonuses</small></div>').join('')
   $('zoneSummary').innerHTML='<span><b>'+liquid.people+'</b> pops here</span><span><b>'+(hex===t.id?t.companies.length*100:0)+'</b> stationed soldiers</span>'
   if(owned){
     const inv=K.inventory(s,t),income=Rules.yieldOf(w,s,t)
     $('zoneSummary').innerHTML+='<span><b>'+Z.idle(t)+' / '+t.pop+'</b> pops idle in town</span><span>Nutrition <b>+'+income[0]+'</b> · Timber <b>+'+income[2]+'</b></span><span>Stock　<b>'+inv.wood+'</b> wood · <b>'+inv.stone+'</b> stone</span>'
   }else $('zoneSummary').textContent=War.enemy(s,hex)&&s.known.includes(hex)?'Rival claim · see the garrison in Overview':'Survey only · Claim this hex to develop zones and assign pops.'
   $('landCount').textContent=open+' open · '+(zones.length-open)+' in use'
   $('landTiles').innerHTML=zones.map((zone,i)=>{
     const e=Z.get(t,hex+':'+i+':0')
     const title=Z.name(w,e)
     const dots=zone.slots.map((job,j)=>Z.taken(s,hex+':'+i+':'+j)?'◷':!job?'◇':job.id==='bare'?'△':job.workers?'●':'○').join(' ')
     return '<button class="landTile '+zone.kind+'" data-zone="'+i+'" aria-pressed="'+(i===z)+'">'+glyph(zone,i)+
       '<span><small>'+String(i+1).padStart(2,'0')+'　'+(e.job?.id==='bare'?'BARE '+zone.kind.toUpperCase():zone.kind.toUpperCase())+'</small><strong>'+title+'</strong><span class="slotdots">'+dots+'</span></span></button>'
   }).join('')
   $('landNote').textContent=message||(liquid.short?'Local liquid shortage. Review the supply and affected buildings.':'Select a zone to inspect its three slots. Overview shows all workplaces, liquids and orders.')
   if(z<0){$('landDetail').innerHTML=overview(c,liquid);return}
   const zone=zones[z],e=Z.get(t,hex+':'+z+':0'),site=c.sites[z]
   let html='<div class="row"><small>ZONE '+(z+1)+'　 /　'+zone.kind.toUpperCase()+'</small><small>'+zone.slots.filter(j=>j&&j.id!=='bare').length+' / 3 SLOTS</small></div><h2>'+Z.name(w,e)+'</h2>'
   if(site)html+='<small>'+site.category+' · Quality '+site.quality+' · Amount '+site.amount+' · Rolls '+site.roll+' / '+site.draws.join(' → ')+'</small>'+
      '<div class="reserve"><span>In store　<b>'+(t.harvest[Z.commodity(site)]||0)+'</b> '+Z.commodity(site)+'</span><span>Tier '+Stores.siteGrade(e)+'</span></div>'
   if(!owned){
      $('landDetail').innerHTML=html+'<p>'+(site?'Category roll '+site.roll+' · Type rolls '+site.draws.join(' → '):c.feature&&zone.kind==='landmark'?'Landmark roll '+c.featureRoll:'Open land')+'</p><p>Claim this hex before assigning pops or building here.</p><button data-orders>Map orders ›</button>'
      return
   }
   if(zone.kind==='empty'){
     html+='<p>Establish a district on open land to make room for three buildings. They can draw pops from '+escapeText(t.name)+'.</p>'
     html+=project(K.projects.Z_District,e)
   }else{
     if(e.job?.id==='bare'&&!upgrade)html+=project(K.projects['Z_'+Z.camp(w,e)],e)
     html+='<div class="workslots">'+zone.slots.map((job,i)=>workplace(Z.get(t,hex+':'+z+':'+i),liquid)).join('')+'</div>'
     if(upgrade&&Z.get(t,upgrade)?.job)html+=project(K.projects.Z_Expand,Z.get(t,upgrade))
     else if(e.job?.id==='gather'&&e.job.level<6)html+=project(K.projects.Z_Upgrade,e)
   }
   $('landDetail').innerHTML=html
   const order=$('landDetail').querySelector('[data-work]')
   if(order)Academy.wire($('landDetail'),t.id,order.dataset.work,'[data-zone-dice]',()=>{})
 }
 function yieldText(e){
   const lines=Stores.batches(w,s,t,K,e,1).map(r=>{
     const n=r.n*r.grade
     return n+' '+(n===1&&r.k==='eggs'?'egg':n===1&&r.k==='trophies'?'wild trophy':Stores.food[r.k]||K.materials[r.k]||r.k.slice(4))
   })
   const [key,n]=Z.output(w,s,t,e)
   if(['craft','mana','study'].includes(key))lines.unshift((key==='mana'?n*Stores.siteGrade(e):n)+' '+K.effectNames[key])
   return 'T'+Stores.siteGrade(e)+' · '+lines.join(' · ')
 }
 function workplace(e,liquid){
   const job=e.job,ref=e.at,held=Z.taken(s,ref)
   const start='<div class="workplace"><span class="slotNumber">'+(e.i+1)+'</span>'
   if(!job){
     if(held){
       const p=K.projects[held],key=K.key(p,t.id),queued=s.orders.some(o=>o.at===ref)
       return start+'<div><b>'+p.name+'</b><br><small>'+(queued?'Queued':(s.progress[key]||0)+' / '+p.price+' successes')+'</small></div><button data-build="'+ref+'" data-project="'+p.id+'">Review</button></div>'
     }
     return start+'<div>'+(e.zone.kind==='district'?'District slot':'Camp buildings only')+'</div><button data-build="'+ref+'">Build here</button></div>'
   }
   if(job.id==='bare')return start+'<div><b>Bare spot</b><br><small>Build the camp above and assign pops next season. No production yet.</small></div></div>'
   const p=K.projects[job.id],pair=Z.output(w,s,t,e),damaged=t.damage===ref
   const grade=Z.allowed[job.id]?Stores.siteGrade(e):1+(job.upgrade||0)
   const label=({B_Apiary:'honey',B_Pasture:'milk',B_Field:Blood.crops[job.crop??'grain'].name,B_Deep_Shaft:e.zone.slots[0]?.camp==='Mine'?'metal':'stone'})[job.id]
   const txt=pair?yieldText({...e,job:{...job,kits:null}})+' per pop':!Z.active(e,p)?'Inactive · staff the local camp first':
     Z.passive[p.id]?K.passiveText(p,grade):
     Z.allowed[p.id]||p.stat==='mana'?'T'+grade+' · +'+K.buildingRate(t,p,job)*grade+' '+(label||K.effectNames[p.stat])+' when staffed':
     K.staffing(p)==='passive'?'+'+p.n+' '+K.effectNames[p.stat]+' · staffing adds '+Math.max(1,Math.floor(p.n/2))+' '+(['housing','space'].includes(p.stat)?'build successes':K.effectNames[p.stat]):
       '+'+K.buildingRate(t,p,job)+' '+K.effectNames[p.stat]+' when staffed'
   const cap=Z.capacity(e),max=Z.titles[job.id]?Math.min(t.pop,cap):cap
   const needs=K.L.fmt(K.L.cost(p,job))
   const producer=K.L.produces(p)
   const demand=liquid.dry.has(ref)?'<br><span class="risk">Inactive · needs '+needs+'</span>':needs!=='none'?'<br>Uses '+needs:''
   const detail=producer?'T'+grade+' · +'+K.L.amount(p,job)+' '+p.stat+' when staffed':txt
   let html=start+'<div><b>'+(job.id==='gather'?Z.camps[job.camp]+' · Level '+job.level:Z.label(w,e,K.projects))+'</b><br><small>'+(damaged?'Damaged · repair in Workshops & rites':detail+demand)+'</small></div>'
   html+='<div class="stepper"><button aria-label="Release one pop" data-minus="'+ref+'" '+(!job.workers?'disabled':'')+'>−</button><span>'+job.workers+' / '+max+'</span><button aria-label="Assign one idle pop" data-plus="'+ref+'" '+(job.workers>=max||damaged||Z.idle(t)===0?'disabled':'')+'>+</button></div>'
   if(job.workers<max&&!damaged){
     const choices=Z.crew(t).filter(a=>a.at!==ref).sort((a,b)=>b.job.workers-a.job.workers)
     if(choices.length)html+='<div class="transfer"><select aria-label="Move one working pop from" data-from="'+ref+'">'+choices.map(a=>'<option value="'+a.at+'">From '+Z.label(w,a,K.projects)+' ('+a.job.workers+') · '+describe(a)+'</option>').join('')+'</select><button data-move="'+ref+'">Transfer</button></div>'
   }
   if(K.channel(job)){
     const holy=job.id==='B_Shrine'?1:job.id==='B_Temple'?2:0
     html+='<label class="cropPick">Mana type<select data-attune="'+ref+'">'+K.natures.map(n=>'<option '+((job.attune??s.nature)===n?'selected':'')+'>'+n+'</option>').join('')+'</select>'+(holy?'+'+5*holy+' capacity · +'+holy*grade+' Aenima when staffed':'')+'</label>'
   }
   if(job.camp==='Hunt'){
     const unlocked=K.has(s,'S07')
     html+='<div class="transfer"><button data-herd="'+ref+'" '+(unlocked?'':'disabled')+'>'+(job.herd?'Switch to hunting':'Domesticate')+'</button><small>'+(unlocked?job.herd?'Husbandry · more meat, hides, milk and eggs':'Hunting · exclusive wild trophies':'Research Animal Husbandry to raise herds')+'</small></div>'
   }
   if(job.workers||job.camp){
     const names=Object.values(job.kits||{}).flat().map(x=>K.E.goods[x].name).join(' · ')
     html+='<div class="transfer"><button data-equip="'+ref+'">'+(job.camp?'Camp tools':'Tools')+'</button><small>'+(names||'No tools equipped')+'</small></div>'
   }
   if(job.id==='B_Field')html+='<label class="cropPick">Crop<select data-plant="'+ref+'">'+Object.entries(Blood.crops).filter(([key])=>Blood.cropAllowed(t.climate[hex],key)).map(([key,crop])=>'<option value="'+key+'" '+((job.crop??'grain')===key?'selected':'')+'>'+crop.name+' · '+crop.food+' food · '+K.L.fmt(crop.needs)+'</option>').join('')+'</select></label>'
   if(K.upgradeable(p)&&!damaged&&grade<6)html+='<button class="upgrade" data-raise="'+ref+'">'+(upgrade===ref?'Hide upgrade':'Upgrade works · T'+(grade+1))+'</button>'
   if(p&&!damaged)html+='<button class="takeDown" data-dismantle="'+ref+'">Dismantle</button>'
   return html+'</div>'
 }
 function project(p,e){
   const key=K.key(p,t.id),n=s.progress[key]||0,stock=Rules.available(s),hold=s.spent[key]
   const why=K.blocked(w,s,t,p,e.at)
   const here=hold?.at===e.at,queued=s.orders.findIndex(o=>o.a===p.id&&o.id===t.id)
   const next=p.camp?{...e,job:{id:'gather',camp:p.camp,level:1}}:p.id==='Z_Upgrade'?{...e,job:{...e.job,kits:null,level:e.job.level+1}}:null
   let html='<div class="workOrder"><h3>'+p.name+(next?' · Level '+next.job.level:'')+'</h3>'
   if(next){
     if(e.zone.source&&Stores.siteGrade(next)>Stores.siteGrade(e))html+='<p>Local supply +1 '+e.zone.source+'</p>'
     html+='<p>Yield per pop　'+yieldText(next)+'</p>'
   }
   if(p.id==='Z_Expand'){
     const producer=K.projects[e.job.id],tier=2+(e.job.upgrade||0)
     html+='<p>T'+tier+' · '+tier*producer.n+' '+K.effectNames[producer.stat]+(['B_Shrine','B_Temple'].includes(producer.id)?' · '+tier*producer.n+' Aenima':'')+' when staffed</p>'
   }
   if(hold&&!here)return html+'<p>Work in progress at '+describe(Z.get(t,hold.at))+'. Finish or cancel it first.</p></div>'
   html+='<p>'+n+' / '+p.price+(p.price===1?' success':' successes')+' · '+(p.camp?'No materials needed':here?'Materials reserved':p.inputs.wood+' wood · '+p.inputs.stone+' stone')+'</p>'
   if(why)html+='<span class="reason">'+why+'</span>'
   else{
     const boost=p.id==='Z_District'?Math.min(2,Math.ceil((K.stats(s,t).space||0)/10)):0
     if(Realm.rollNote(p.id))html+='<p>Factions'+escapeText(Realm.rollNote(p.id))+'</p>'
     if(boost)html+='<p>District planning adds '+boost+' successes.</p>'
     html+=Academy.contribution(t.id,p.id)
     html+='<div class="landDice">'+[0,4,5].map(i=>'<label>'+Rules.pools[i]+' · '+stock[i]+'<input type="number" data-zone-dice="'+i+'" min="0" max="'+stock[i]+'" value="'+(i===5?0:stock[i])+'"></label>').join('')+'</div><button class="gold" data-work="'+p.id+'">Queue '+(p.camp?'camp':e.job?'upgrade':'district')+'</button>'
   }
   if(queued>=0&&s.orders[queued].at===e.at)html+='<button data-undo="'+queued+'">Undo order</button>'
   if(here&&queued<0&&!s.end)html+='<button data-cancel-work="'+key+'">Cancel and refund materials</button>'
   return html+'</div>'
 }
 function act(event){
   const btn=event.target.closest('button')
   if(!btn)return
   const d=btn.dataset
   if(d.detail!==undefined){z=Number(d.detail);upgrade=null;draw();$('landDetail').scrollTop=0;return}
   if(Campaign.act(d))return
   if(d.orders!==undefined){$('lands').close();Realm.openLocal();return}
   if(!owned||s.end)return
   if(d.equip){Realm.equipment('tool',t.id,d.equip);return}
   if(d.herd){const changed=Z.mode(s,t,d.herd,!Z.get(t,d.herd).job.herd);render();draw(changed?'Harvest changed.':'Undo the hunt order before switching to husbandry.');return}
   if(d.raise){upgrade=upgrade===d.raise?null:d.raise;draw();$('landDetail').querySelector('.workOrder')?.scrollIntoView({block:'nearest'});return}
   let note
   if(d.build){Academy.open('B',d.build,d.project);return}
   if(d.work){
     const dice=[0,0,0,0,0,0]
     for(const el of $('landDetail').querySelectorAll('[data-zone-dice]'))dice[+el.dataset.zoneDice]=Number(el.value)
     if(!Rules.queue(w,s,t.id,d.work,dice,d.work==='Z_Expand'?upgrade:hex+':'+z+':0',Academy.workAmount($('landDetail'))))note='Choose available dice or assign workplace successes.'
     else note='Queued. Close this window and commit the season.'
   }else if(d.dismantle){
     if(s.orders.length)note='Dismantle before queuing orders.'
     else if(confirm('Dismantle this structure? Materials and excess mana will be lost.')&&!K.dismantle(w,s,t,d.dismantle))note='Finish or cancel work here first.'
   }else if(d.undo!==undefined)Rules.undo(s,Number(d.undo))
   else if(d.cancelWork){if(confirm('Cancel this project and return its materials?'))K.cancel(s,d.cancelWork)}
   else{
     const from=d.move?$('landDetail').querySelector('[data-from="'+d.move+'"]').value:d.minus
     const to=d.move||d.plus
     if(!Z.move(s,t,from,to))note='Unable to move this pop. Check available pops and pending spells.'
     else if(!Work.enough(w,s)||s.orders.some(o=>{
       const rite=Rules.devotion[o.a]
       return rite&&Polity.blocked(s,K,rite.n,rite.verb)
     })){
       Z.move(s,t,to,from)
       note='A queued order needs this pop. Change its allocation or undo it first.'
     }
     else note='Assignment changed. Production and winter projections updated.'
   }
   render();draw(note)
 }
 return {open,setup}
})()
