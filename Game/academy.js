'use strict'
// A local, navigable view of the prerequisite graph plus its playable orders.
const Academy=(()=>{
 const K=Knowledge,{ages,tech,projects}=K
 const tabs={R:'Research',B:'Buildings',U:'Soldiers',X:'Spells',O:'Workshops & rites'}
 const marks={R:'✦',B:'▥',U:'⚑',X:'✧',O:'⚒'}
 const verbs={R:'Research',B:'Build',U:'Recruit',X:'Cast',O:'Order'}
 let tab='R',town,selected,placement
 const option=(value,label)=>'<option value="'+value+'">'+escapeText(label)+'</option>'
 function setup(){
   const f=$('create').elements
   f.first.innerHTML=K.picks(['S00']).map(p=>option(p.id,p.name)).join('')
   f.first.onchange=()=>{
     f.second.innerHTML=K.picks(['S00',f.first.value]).map(p=>option(p.id,p.name)).join('')
     if(f.first.value==='S01')f.second.value='S05'
   }
   f.first.onchange()
   f.patron.innerHTML=K.patrons.map((n,i)=>option(i,K.natures[Polity.natureIndex(i)]+' · '+n)).join('')
   f.patron.value='12'
   f.patron.onchange=()=>{
     const {blessing:b,miracle:m,divine:d}=Gifts[f.patron.value]
     $('patronNote').innerHTML='<b>'+b.name+'</b> · '+Divinity.name(b)+'<br>Miracle · '+m.name+'　 /　 Godhood · '+d.name
   }
   f.patron.onchange()
   f.era.innerHTML=option(0,'Stone · ten winters')+ages.slice(1).map((a,i)=>option(i+1,a+' · sandbox')).join('')
   f.era.onchange=()=>{
      f.first.disabled=f.second.disabled=f.era.value!=='0'
      $('warning').textContent=f.first.disabled?'Sandbox starts with all earlier discoveries, extra supplies and no time limit. Replaces autosave.':'Fire and two discoveries are free. Starting replaces the autosave.'
   }
   $('filterAge').innerHTML=option('all','All ages')+ages.map((a,i)=>option(i,a)).join('')
   $('leaveTree').onclick=()=>$('council').close()
   $('findNode').oninput=$('filterAge').onchange=$('readyOnly').onchange=()=>draw(true)
   $('targetTown').onchange=()=>{placement=null;town=s.towns.find(t=>t.id===Number($('targetTown').value));draw()}
 }
 function townSummary(w,s,t){
    const threat=K.threat(w,s,t)
    let line='<div class="row"><button data-tab="B">▥ Build</button><button data-tab="U">⚑ Recruit</button><button data-tab="X">✧ Cast</button></div>'
    if(t.damage)line+='<button data-tab="O">Repairs needed</button>'
    if(threat)line+='<p class="risk">Frontier raid this autumn · strength '+threat+'</p>'
    if(t.companies.length){
      line+='<details open><summary>'+100*t.companies.length+' soldiers · '+6*t.companies.length+' food · liquids by Blood</summary>'
      for(const c of t.companies)line+='<div class="row"><span>'+projects[c.type].name+(c.veteran?' ★':'')+' · '+c.hp+'/'+c.max+' HP'+(c.missed?' · hungry':'')+'</span>'+
       (c.returning?'Returning · '+c.returning:c.training?'Training · '+c.training:'<button data-return="'+c.id+'">Disband</button>')+'</div>'
      line+='</details>'
    }
    return line
 }
 function open(kind,spot,project){
   if(!s?.towns.length)return
   town=Zones.owner(s,id)||s.towns[0]
   placement=spot||null
   $('targetTown').innerHTML=s.towns.map(t=>option(t.id,t.name)).join('')
   $('targetTown').value=town.id
   selectTab(kind,projects[project])
   $('council').showModal()
 }
 function selectTab(kind,focus){
   tab=kind;selected=focus
   $('findNode').value='';$('readyOnly').checked=false;$('filterAge').value='all'
   draw(true)
 }
 function address(p){
   if(p.kind!=='B')return
   return s.spent[K.key(p,town.id)]?.at||s.orders.find(o=>o.id===town.id&&o.a===p.id)?.at||Zones.freeSpots(s,town).find(e=>e.at===placement&&Zones.supports(e,p))?.at||Zones.freeSpots(s,town).find(e=>e.hex===id&&Zones.supports(e,p))?.at||Zones.target(s,town,p)
 }
 function reason(p){return K.blocked(w,s,town,p,address(p))}
 function status(p){
   if(p.kind==='R'&&K.has(s,p.id))return 'Known'
   if(s.orders.some(o=>o.a===p.id&&(p.kind==='R'||o.id===town.id)))return 'Queued'
   const progress=s.progress[K.key(p,town.id)]
   if(progress)return progress+' / '+p.price
   return reason(p)?'Locked':'Ready'
 }
 function jump(p,label=p.name){
   return '<button class="branch '+(K.has(s,p.id)?'learned':'')+'" data-jump="'+p.id+'"><span>'+marks[p.kind]+'</span> '+label+'</button>'
 }
 const age=p=>p.kind==='R'?p.age:tech[p.tech].age
 function draw(reset=false){
   $('ageBadge').textContent=ages[K.ageOf(s)].toUpperCase()+'   /   '+s.knowledge.length+' OF '+Object.keys(tech).length+' DISCOVERIES'
   $('discTabs').innerHTML=Object.entries(tabs).map(([k,v])=>'<button aria-pressed="'+(k===tab)+'" data-section="'+k+'">'+marks[k]+'　'+v+'</button>').join('')
   for(const b of $('discTabs').children)b.onclick=()=>selectTab(b.dataset.section)
   const needle=$('findNode').value.trim().toLowerCase(),era=$('filterAge').value
   const site=tab==='B'&&placement?Zones.get(town,placement):null
   const rows=K.list.filter(p=>p.kind===tab&&(!site||Zones.supports(site,p))&&(era==='all'||age(p)===Number(era))&&
      (!needle||[p.id,p.name,p.nature,tech[p.tech]?.name,...(p.effects||[]).map(K.label)].join(' ').toLowerCase().includes(needle))&&
      (!$('readyOnly').checked||!reason(p)))
   if(!rows.includes(selected))selected=rows.find(p=>s.progress[K.key(p,town.id)])||rows.find(p=>!reason(p))||rows[0]
   $('nodeCount').textContent=rows.length+' entries'
   const box=$('nodeList'),y=box.scrollTop
   let last=-1
   box.innerHTML=rows.map(p=>{
     const tag=status(p)
     const heading=age(p)===last?'':'<div class="eraRow">'+ages[age(p)]+'</div>'
     last=age(p)
     return heading+'<button data-pick="'+p.id+'" class="leaf '+(p===selected?'current ':'')+(tag==='Ready'?'ready':tag==='Known'||tag==='Built'?'known':'')+'"><span>'+p.name+'</span><small>'+tag+'</small></button>'
   }).join('')
   box.onclick=e=>{
     const b=e.target.closest('[data-pick]')
     if(b){selected=projects[b.dataset.pick];draw()}
   }
   box.scrollTop=reset?0:y
   if(!selected){
      $('focusNode').innerHTML='<p>No matches. Try another age or uncheck Available now.</p>'
      $('commission').innerHTML='';return
   }
   describe(selected)
   if(reset)requestAnimationFrame(()=>box.querySelector('.current')?.scrollIntoView({block:'nearest'}))
 }
 function effect(p){
   if(p.kind==='U')return p.power+' power · '+p.hp+' health<br>Moves one civilian pop into a 100-soldier garrison. Uses 6 food per season and the local liquids of one pop. Disband in two seasons.'
   if(p.kind==='O')return p.nature?'Attune a shrine to '+p.nature+' and gain its spells.':p.goods?K.E.goods[p.goods]?K.E.description(p.goods)+'. Equip in Items.':p.goods==='leather'?'Tan ten hides into ten leather. Hunting and animal deposits yield hides.':'Twist five fibre into one rope.':p.id==='repair'?'Restore one damaged structure.':'Upgrade one trained company with +2 power and +2 health.'
   if(p.kind==='R')return 'Research once for the whole tribe. Each parent must be known. Unlocks open next season.'
   const desc={study:'research successes to assign',craft:'successes to assign to construction or crafting',trade:'food per season',crop:'food with a pop tending the field',heat:'fuel this winter',heal:'health for a wounded company',mana:'mana per season for the selected nature',sight:'frontier hexes revealed',reveal:'nearby deposit revealed',ward:'building protected from a raid',veil:'company concealed this season',dispel:'active veil dispelled',rain:'food from a tended field'}
   if(K.L.produces(p)){
     const recipe=K.L.recipes[p.id]
     return (recipe?'Converts '+K.L.fmt(recipe)+' into ':'Adds ')+p.n+' '+p.stat+' on this hex while staffed by one pop.'
   }
   if(p.stat==='water')return '+'+p.n+' water availability '+(p.kind==='B'?'on this hex while staffed by one pop.':'on the settlement hex for four seasons.')
   if(Zones.passive[p.id])return K.passiveText(p)+'. Place beside a '+Zones.allowed[p.id].map(k=>Zones.camps[k]).join(' or ')+'. The camp may be idle. Upgrading it increases the resource tier.'
   if(p.id==='B_Apiary')return 'A staffed apiary produces '+p.n+' honey at the local camp tier. Staff both the apiary and a farmstead, orchard or foraging camp in this zone.'
   if(Zones.allowed[p.id])return 'Requires an adjoining staffed '+Zones.allowed[p.id].map(k=>Zones.camps[k]).join(' or ')+' in the same zone. Adds '+p.n+' '+K.effectNames[p.stat]+'.'
   if(p.id==='B_Hut')return 'Shelters one pop from triple winter fuel cost. Staffing it also gives one build or craft success each season.'
   if(p.id==='B_Crude_Library')return '+1 research success per five civilian pops.'
   if(p.stat==='mana'&&['B_Shrine','B_Temple'].includes(p.id))return '+'+p.n+' mana each season and +'+(p.id==='B_Shrine'?5:10)+' capacity for one chosen nature. Staff for +'+p.n+' Aenima per season.'
   return '+'+p.n+' '+(desc[p.stat]||K.effectNames[p.stat])+'. '+(p.kind==='X'?(p.stat==='study'||p.stat==='craft'?'Applies next season. ':'')+'Uses '+p.price+' '+p.nature+' mana. No dice required.':'Opens next season.')
 }
 function describe(p){
   const required=p.kind==='R'?p.parents:[p.tech],unlocks=p.kind==='R'?p.effects:[],children=p.children||[]
   const k=K.key(p,town.id),progress=s.progress[k]||0
   let content='<small>'+ages[age(p)].toUpperCase()+'　 /　'+tabs[p.kind].toUpperCase()+'</small>'
   content+='<div class="branchRow">'+(required.length?required.map(id=>jump(tech[id])).join(''):'<small>No research prerequisites</small>')+'</div>'
   content+='<div class="stem"></div><div class="nucleus"><span class="sigil">'+marks[p.kind]+'</span><h2>'+p.name+'</h2><p>'+effect(p)+'</p>'
   if(p.price&&p.kind!=='X')content+='<progress max="'+p.price+'" value="'+(K.has(s,p.id)?p.price:progress)+'"></progress><small>'+ (K.has(s,p.id)?'Completed':progress+' / '+p.price+' successes')+'</small>'
   content+='</div>'
   if(unlocks.length)content+='<div class="stem"></div><small>UNLOCKS</small><div class="branchRow">'+unlocks.map(e=>e.kind==='P'?'<span class="passive">'+K.label(e)+'</span>':jump(e)).join('')+'</div>'
   if(p.kind==='X'&&!s.bound.includes(p.nature))content+='<div class="branchRow">'+jump(projects['bind_'+p.nature])+'</div>'
   if(children.length)content+='<div class="stem"></div><small>LEADS TO</small><div class="branchRow">'+children.map(id=>jump(tech[id])).join('')+'</div>'
   if(p.kind==='U'&&p.gear==='mount')content+='<div class="branchRow">'+jump(projects.B_Pen,'Raise riding herds in a Pen')+'</div>'
   const focus=$('focusNode')
   focus.innerHTML=content;focus.scrollTop=0
   focus.onclick=e=>{
      const id=e.target.closest('[data-jump]')?.dataset.jump
      if(id)selectTab(projects[id].kind,projects[id])
   }
   controls(p,k,progress)
 }
 function contribution(id,a){
   const pool=Work.pool(s,id,a)
   if(pool===undefined)return ''
   const left=Work.balance(w,s)[pool],label=pool==='study'?'Research':'Build / craft'
   return '<div class="workPool"><label>'+label+' · '+left+' free<input aria-label="Assigned successes" data-labor type="number" min="0" max="'+left+'" value="0"></label>'+
     '<div class="methods"><button type="button" data-only '+(left?'':'disabled')+'>Work only</button><button type="button" data-roll-only>Dice only</button></div></div>'
 }
 function workAmount(box){return box.querySelector('[data-labor]')?.valueAsNumber??0}
 function wire(box,id,a,dice,preview,qty=()=>1){
   const n=box.querySelector('[data-labor]')
   if(!n)return
   const boost=()=>{
     const batch=qty()
     if(!Number.isInteger(batch)||batch<1)return
     n.max=Work.limit(w,s,id,a,batch)
     n.value=n.max
   }
   const only=()=>{
     boost()
     if(+n.value>0)for(const d of box.querySelectorAll(dice))d.value=0
     preview()
   }
   box.querySelector('[data-only]').onclick=only
   box.querySelector('[data-roll-only]').onclick=()=>{
     n.value=0
     for(const d of box.querySelectorAll(dice))d.value=d.defaultValue
     preview()
   }
   const count=box.querySelector('[data-batch]')
   if(count)count.oninput=()=>{const keepZero=n.value==='0';boost();if(keepZero)n.value=0;preview()}
   n.oninput=preview
   only()
 }
 function controls(p,k,progress){
   const inv=K.inventory(s,town),stock=Rules.available(s),why=reason(p)
   const info=$('commission')
   const costs=Object.entries(p.inputs).map(([item,n])=>n+' '+K.materials[item]).join(' · ')
   let html='<small>LOCAL STOCK　/　'+K.freeSpace(w,s,town)+' FREE SLOTS</small><p>'+Object.entries(inv).map(([m,n])=>n+' '+K.materials[m]).join(' · ')+'</p>'
   if(tab==='X'||p.nature||p.id==='C06'){
     html+='<hr><small>'+Realm.patronName(s.nature).toUpperCase()+'</small>'
     const {mana}=K.energy(s)
     for(const [n,m] of Object.entries(mana)){
       html+='<div class="row"><span>'+n+'</span><span>'+m.stock+' / '+m.cap+'　+'+m.rate+(m.held?' · '+m.held+' held':'')+'</span></div>'
     }
   }
   html+='<hr><h3>'+verbs[p.kind]+' · '+p.price+'</h3>'
   if(costs)html+='<p id="inputCost">'+(s.spent[k]?'Reserved · ':'')+costs+'</p>'
   if(p.goods&&!why){
     const hold=s.spent[k],max=K.maxBatch(s,town,p)
     html+='<label>Quantity · '+max+' possible<input type="number" data-batch min="1" max="'+max+'" value="'+(hold?.qty||1)+'" '+(hold?'disabled':'')+'></label>'
   }
   if(p.kind==='B'){
     const fixed=s.spent[k]?.at||s.orders.find(o=>o.a===p.id&&o.id===town.id)?.at
     if(fixed&&placement&&placement!==fixed)html+='<p class="reason">Already started elsewhere. Continue at the reserved location below.</p>'
     const choices=fixed?[Zones.get(town,fixed)]:Zones.freeSpots(s,town).filter(e=>Zones.supports(e,p))
     html+='<p>'+(Zones.allowed[p.id]?'Requires a matching camp':'District slots only')+'</p>'
     if(choices.length){
       html+='<label>Destination · zone / slot<select id="buildSpot" '+(fixed?'disabled':'')+'>'+choices.map(e=>{
         const c=w.cells[e.hex]
         return option(e.at,c.q+','+c.r+' · '+(e.z+1)+' / '+(e.i+1)+' · '+Zones.name(w,e))
       }).join('')+'</select></label>'
     }
     if(choices.length){
       const dest=Zones.get(town,address(p)||choices[0].at)
       const local=K.liquids(s,town,dest.hex),cost=K.L.cost(p)
       if(Zones.passive[p.id])html+='<p>Here · '+K.passiveText(p,Stores.siteGrade(dest))+'</p>'
       html+='<p>Liquid needs · '+K.L.fmt(cost)+'</p>'
       if(Object.entries(cost).some(([kind,n])=>n>local.lines[kind].left))html+='<p class="reason">Insufficient local supply. Add or upgrade liquid works on this hex.</p>'
     }
     html+='<p>'+(K.staffing(p)==='passive'?'Passive · staffing adds a bonus':'Assign one pop after construction')+'</p>'
   }
   if(p.kind==='X')html+='<p>'+p.price+' '+p.nature+' mana · paid when cast</p>'
   if(why)html+='<p class="reason">'+why+'</p>'
   else if(p.kind==='X')html+='<button id="submitOrder" class="gold">Queue spell</button>'
   else{
     html+=contribution(town.id,p.id)
     html+='<div id="councilDice">'+[...p.dice,5].map(i=>'<label>'+Rules.pools[i]+' · '+stock[i]+'<input data-die="'+i+'" type="number" step="1" value="'+(i===5?0:stock[i])+'" min="0" max="'+stock[i]+'"></label>').join('')+'</div>'
     html+='<p id="chances"></p><button id="submitOrder" class="gold">Queue order</button>'
   }
   if((progress||s.spent[k])&&status(p)!=='Queued'&&!s.end)html+='<button id="abandon">Cancel project and refund inputs</button>'
   if(p.kind!=='X')html+='<hr><small>Each full six is one success. Research and construction carry over. Undo queued orders before committing the season.</small>'
   info.innerHTML=html;info.scrollTop=0
   if($('buildSpot')){
      const el=$('buildSpot')
      if(address(p))el.value=address(p)
      el.onchange=()=>{placement=el.value;draw()}
   }
   if($('abandon'))$('abandon').onclick=()=>{if(confirm('Erase progress and return the reserved materials?')){K.cancel(s,k);render();draw()}}
   if(why)return
   const dice=()=>{
     const d=[0,0,0,0,0,0]
     for(const el of info.querySelectorAll('[data-die]'))d[el.dataset.die]=Number(el.value)
     return d
   }
   const qty=()=>info.querySelector('[data-batch]')?.valueAsNumber??1
   function preview(){
     const d=dice(),n=d.reduce((a,b)=>a+b,0)
     const assigned=workAmount(info),batch=qty()
     const valid=n+assigned>0&&[...info.querySelectorAll('input')].every(e=>e.validity.valid&&Number.isInteger(e.valueAsNumber))
     $('submitOrder').disabled=!valid
     if(p.goods){
       const total=p.price*(batch||1)
       info.querySelector('h3').textContent='Craft · '+total+' '+(total===1?'success':'successes')
       const bar=$('focusNode').querySelector('progress')
       bar.max=total
       bar.nextElementSibling.textContent=progress+' / '+total+' '+(total===1?'success':'successes')
     }
     if(p.goods)$('inputCost').textContent=(s.spent[k]?'Reserved · ':'')+Object.entries(p.inputs).map(([m,v])=>(batch||1)*v+' '+K.materials[m]).join(' · ')
     const mod=n?Polity.bonus(s,p.id):0
     const lo=Math.floor(Math.max(0,n+mod)/6)+assigned,hi=Math.floor(Math.max(0,6*n+mod)/6)+assigned
     $('chances').textContent=valid?n+' dice · '+lo+(lo===hi?'':'–'+hi)+(lo===1&&hi===1?' success · ':' successes · ')+(p.price*batch-progress)+' needed'+(n?Realm.rollNote(p.id):''):'Choose available dice or matching successes.'
   }
   if(p.kind!=='X'){
     wire(info,town.id,p.id,'[data-die]',preview,qty)
     $('councilDice').oninput=preview;preview()
   }
   $('submitOrder').onclick=()=>{
     if(Rules.queue(w,s,town.id,p.id,dice(),address(p),workAmount(info),qty())){
       Sound.play(p.goods?'forge':p.kind==='B'?'camp':'scroll')
       const y=$('nodeList').scrollTop
       render();draw();$('nodeList').scrollTop=y
       $('commission').insertAdjacentHTML('afterbegin','<p class="queuedNote" role="status">'+p.name+' queued · Choose another project</p>')
     }else draw()
   }
 }
 return {setup,open,townSummary,contribution,workAmount,wire}
})()
