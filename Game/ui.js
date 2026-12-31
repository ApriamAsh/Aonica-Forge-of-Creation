'use strict'
const $=id=>document.getElementById(id)
const palette={
  Ocean:'#163c59',Lake:'#4095ae',Glacier:'#ecf8fa',Tundra:'#a5bcbc',
  Mountains:'#91847b',Taiga:'#46756a',Steppes:'#b3a373',Grasslands:'#a8bc62',
  'Temperate Deciduous Forest':'#558349','Temperate Rainforest':'#236554',
  Wetlands:'#6aa99b',Savannah:'#d9af59','Tropical Seasonal Jungle':'#719640',
  'Tropical Jungle':'#255637','Cold Desert':'#cebea7','Hot Desert':'#e18a48'
}

const canvas=$('map'),ctx=canvas.getContext('2d'),bridge=window.chrome?.webview
let w,s,id,zoom=38,cx=0,cy=0,drag,visible=[],edges,known,frontier
function focus(i){
 const c=w.cells[i];id=i;cx=c.q+c.r/2;cy=c.r;zoom=38;render()
}
function init(world,state){
 w=world;s=state;Realm.reset();Campaign.clear();Sound.resolved(null)
 edges=new Set(w.rivers.map(e=>e.join(',')))
 focus(s.towns[0]?.id??s.owned[0])
}
function paint(){
 if(!w)return
 const W=canvas.width=canvas.clientWidth,H=canvas.height=canvas.clientHeight
 const step=Math.sqrt(3)*zoom
 const active=Campaign.get(),command=active&&War.pending(s,active)
 const choices=new Set(active&&!command?w.cells[active.hex].neighbors.filter(h=>War.land(w.cells[h])):[])
 const positions=new Map()
 for(const a of s.armies)positions.set(a.hex,(positions.get(a.hex)||0)+a.companies.length)
 ctx.fillStyle='#08171d';ctx.fillRect(0,0,W,H)
 visible=[]
 for(const c of w.cells){
   const y=H/2+(c.r-cy)*1.5*zoom
   if(y<-zoom||y>H+zoom)continue
   const off=c.q+c.r/2-cx
   const mid=off-Math.round(off/w.width)*w.width
   const show=known.has(c.id)
   const town=s.towns.find(t=>t.id===c.id)
   const rival=s.rivals.find(r=>r.lands.includes(c.id))
   const troops=positions.get(c.id)
   const marker=troops?'⚑':town?'◆':s.owned.includes(c.id)?'♦':s.border.includes(c.id)?'◇':rival?(rival.war?'⚔':'●'):''
   const lit=choices.has(c.id),hostile=lit&&War.next(s,active,c.id)==='assault'
   const selected=c.id===active?.hex,planned=c.id===command?.id
   const first=Math.ceil(((-W/2-zoom)/step-mid)/w.width)
   for(let x=W/2+step*(mid+first*w.width);x<=W+zoom;x+=step*w.width){
     visible.push({x,y,id:c.id})
     ctx.save();ctx.translate(x,y)
     const p=i=>[zoom*Math.cos((i-.5)*Math.PI/3),zoom*Math.sin((i-.5)*Math.PI/3)]
     ctx.beginPath()
     for(let i=0;i<6;i++)ctx.lineTo(...p(i))
     ctx.closePath()
     ctx.fillStyle=show?palette[c.biome]:frontier.has(c.id)?'#29434a':'#152b33'
     ctx.fill();ctx.strokeStyle=c.id===id?'#fff5b4':'#0b2029';ctx.lineWidth=c.id===id?4:.8;ctx.stroke()
     if(lit||planned||selected||troops||show&&rival){
       ctx.fillStyle=planned?'#ffde8a77':troops?'#123e58ad':hostile?'#a43331ac':lit?'#4ee5c03d':'#81272d77'
       ctx.fill();ctx.strokeStyle=planned||selected?'#fff1a3':hostile?'#ff7765':lit?'#90f4d0':troops?'#8cc6ff':'#eb9780'
       ctx.lineWidth=lit||planned||selected?3:1.75;ctx.stroke()
     }
     if(show){
       for(const n of c.neighbors){
         if(!edges.has([Math.min(n,c.id),Math.max(n,c.id)].join(',')))continue
         const b=w.cells[n],dr=b.r-c.r,dq=b.q-c.q
         const side=dr===0?((dq+w.width)%w.width===1?0:3):dr===1?(dq===0?1:2):(dq===0?4:5)
         ctx.beginPath();ctx.moveTo(...p(side));ctx.lineTo(...p(side+1));ctx.lineWidth=3;ctx.strokeStyle='#5ceaff';ctx.stroke()
       }
     }
     if(zoom>=14||marker&&show){
       ctx.fillStyle=show?(troops?'#fff5b1':rival?'#ffb19b':'#ffe6a1'):'#91acb3'
       ctx.font='bold '+Math.max(9,zoom*.64)+'px Georgia';ctx.textAlign='center';ctx.textBaseline='middle'
       ctx.shadowColor='#081319';ctx.shadowBlur=4
       const icon=show?marker||({Mountains:'▲',Taiga:'♠',Glacier:'✧',Ocean:'≈',Lake:'≈'}[c.biome]||(/Forest|Jungle|Rainforest/.test(c.biome)?'♠':' ')):frontier.has(c.id)?'?':''
       ctx.fillText(icon,0,0)
       if(zoom>27&&show&&(town||troops||rival)){
         ctx.font='bold 12px Segoe UI'
         ctx.fillText(troops?troops*100+' troops':town?.name||rival.name,0,zoom*.52,zoom*1.52)
       }
       if(planned&&zoom>=18){ctx.fillStyle='#ffeca8';ctx.fillText('➤',0,-zoom*.53)}
     }
     ctx.restore()
   }
 }
}
canvas.onpointerdown=e=>{canvas.setPointerCapture(e.pointerId);drag=[e.offsetX,e.offsetY,cx,cy]}
canvas.onpointermove=e=>{
 if(!drag)return
 cx=drag[2]-(e.offsetX-drag[0])/(Math.sqrt(3)*zoom)
 cy=Math.max(0,Math.min(w.height-1,drag[3]-(e.offsetY-drag[1])/(1.5*zoom)))
 paint()
}
canvas.onpointercancel=()=>drag=null
canvas.onpointerup=e=>{
 if(!drag)return
 if(Math.hypot(e.offsetX-drag[0],e.offsetY-drag[1])<5){
   let best=zoom
   for(const v of visible){
     const d=Math.hypot(v.x-e.offsetX,v.y-e.offsetY)
     if(d<best){best=d;id=v.id}
   }
   render()
   if(best<zoom){Sound.play('token');if(!Campaign.target(id))Territory.open(id)}
 }
 drag=null
}
function scale(k){zoom=Math.min(80,Math.max(2,zoom*k));paint()}
canvas.onwheel=e=>{e.preventDefault();scale(e.deltaY<0?1.2:1/1.2)}
$('plus').onclick=()=>scale(1.3);$('minus').onclick=()=>scale(1/1.3)
$('home').onclick=()=>focus(s.towns[0]?.id??s.owned[0])
$('fit').onclick=()=>{
 const full=document.body.classList.contains('mapOnly')
 const top=full?0:$('pools').getBoundingClientRect().bottom
 const bottom=full?0:document.querySelector('footer').offsetHeight
 zoom=Math.min(canvas.width/(1.74*w.width),(canvas.height-top-bottom)/(1.55*w.height))
 cy=(w.height-1)/2-(top-bottom)/(3*zoom);paint()
}
function toggleHUD(){
 $('restoreHud').hidden=!document.body.classList.toggle('mapOnly')
 paint()
}
$('restoreHud').onclick=$('unclutter').onclick=toggleHUD
$('screen').onclick=()=>{
 if(bridge)bridge.postMessage('fullscreen|')
 else if(document.fullscreenElement)document.exitFullscreen()
 else document.documentElement.requestFullscreen().catch(()=>$('notice').textContent='Use F11 for full screen')
}
document.addEventListener('fullscreenchange',()=>$('screen').setAttribute('aria-pressed',String(!!document.fullscreenElement)))
document.addEventListener('keydown',e=>{
 if(e.key==='F11'&&bridge){e.preventDefault();if(!e.repeat)$('screen').click();return}
 if(e.ctrlKey||e.altKey||e.metaKey||e.repeat||document.querySelector('dialog[open]'))return
 if(e.key.toLowerCase()==='m'||e.key==='Escape'&&!$('restoreHud').hidden)toggleHUD()
})
$('localButton').onclick=()=>Realm.openLocal()
$('leaveLocal').onclick=()=>$('localPane').close()
$('history').onclick=()=>$('record').showModal()
$('leaveRecord').onclick=()=>$('record').close()
let noticeTimer
new MutationObserver(()=>{
 clearTimeout(noticeTimer)
 if($('notice').textContent)noticeTimer=setTimeout(()=>$('notice').textContent='',3800)
}).observe($('notice'),{childList:true})
window.onresize=paint
function escapeText(v){return String(v).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;')}
const effects={food:'Preserve 10 units per success from a staffed food camp',hunt:'8 meat, 2 hides and a wild trophy per success at a hunting lodge',wood:'10 wood per success',
 scout:'Reveal terrain and deposits',border:'Then claim this hex',claim:'Then found a settlement here',found:'Move one pop and starter supplies from the capital',
 festival:'Spend 10 food to add a Development die next season',farm:'Add 2 food per pop at farmsteads',study:'Add 1 local water availability'}
function allocation(){
 const a=$('action').value,left=Rules.available(s),[label,price,allowed]=Rules.actions[a]
 $('allocation').innerHTML=[...allowed,5].map(i=>'<label>'+Rules.pools[i]+'<input type="number" min="0" max="'+left[i]+'" value="'+(i===5?0:left[i])+'" data-pool="'+i+'"></label>').join('')+Academy.contribution(id,a)
 $('effect').textContent=effects[a]+' · '+Rules.cost(s,a,id)+' successes left'+(price>=3?' · progress carries over':'')
 $('preview').textContent=''
 Academy.wire($('allocation'),id,a,'[data-pool]',preview)
 for(const node of $('allocation').querySelectorAll('input'))node.oninput=preview
 preview()
}
function dice(){
 const v=[0,0,0,0,0,0]
 for(const n of $('allocation').querySelectorAll('[data-pool]'))v[n.dataset.pool]=Number(n.value)
 return v
}
function preview(){
 const n=dice().reduce((a,b)=>a+b,0)
 const a=$('action').value,mod=n?Polity.bonus(s,a):0,points=Academy.workAmount($('allocation'))
 $('preview').textContent=n+' dice · '+(Math.floor(Math.max(0,n+mod)/6)+points)+' to '+(Math.floor(Math.max(0,6*n+mod)/6)+points)+' successes'+(n?Realm.rollNote(a):'')
}
$('ledgerHead').onclick=()=>{
 const hidden=$('ledgerBody').hidden=!$('ledgerBody').hidden
 $('ledgerHead').setAttribute('aria-expanded',String(!hidden))
}
function render(){
 known=new Set(s.known);frontier=new Set(s.known.flatMap(i=>w.cells[i].neighbors))
 const c=w.cells[id],t=s.towns.find(t=>t.id===id),rival=s.rivals.find(r=>r.lands.includes(id))
 Sound.scene(s,known.has(id)?c:null,t)
 $('season').textContent=s.end?'Campaign ended':Rules.seasons[s.turn%4]+' · Year '+(1+Math.floor(s.turn/4))
 $('selection').textContent=(known.has(id)?t?.name||c.biome:'Unknown')+' · '+c.q+', '+c.r
 $('history').textContent='Record · '+s.log.length
 $('end').textContent=s.end?'Campaign result':'Commit season'+(s.orders.length?' · '+s.orders.length:'')
 $('seed').textContent=w.settings.seed+' · '+w.width+' × '+w.height
 $('pools').innerHTML=Rules.available(s).map((n,i)=>'<span>'+Rules.pools[i]+'　<b>'+n+' ⚄</b></span>').join('')
 let html='<small>HEX '+c.q+' / '+c.r+'　'+(known.has(id)?escapeText(t?.name||rival?.name||(s.owned.includes(id)?'Claimed':s.border.includes(id)?'Inside border':'')):'')+'</small>'
 html+='<h2>'+(known.has(id)?c.biome:frontier.has(id)?'Unexplored':'Beyond reach')+'</h2>'
 if(known.has(id)){
   const supply=Zones.owner(s,id)
   const level=supply?Knowledge.liquids(s,supply,id):null
   html+='<div class="waterline'+(level?.short?' risk':'')+'">'+(level?'Liquids · '+level.rows.map(l=>Knowledge.L.names[l.kind]+' '+l.demand+'/'+l.level).join(' · '):'Natural liquids · '+Knowledge.L.fmt(c.liquids))+'</div>'
   html+='<details><summary>'+c.sites.length+' sites · '+(c.feature||'No feature')+(c.river?' · River':'')+'</summary>'+c.sites.map(x=>s.owned.includes(id)||s.prospects.includes(id+'/'+x.slot)?x.type+' · T'+Stores.tier(x.quality)+' · quality '+x.quality+' × '+x.amount:x.category+' · unexamined').join('<br>')+'</details>'
 }else if(!frontier.has(id))html+='<p>Scout a ? next to known land first.</p>'
 const steward=Zones.owner(s,id)
 if(steward){
   const zones=steward.land[id]
   html+='<button id="manageZones" class="landButton">Manage zones <span>'+zones.filter(x=>x.kind!=='empty').length+' / '+zones.length+'　›</span></button>'
   html+='<small>'+escapeText(steward.name)+' · '+Zones.idle(steward)+' of '+steward.pop+(steward.pop===1?' pop idle':' pops idle')+'</small>'
   if(!t&&!Zones.roomToFound(s,id))html+='<p>Finish local projects and leave four slots open to found a settlement.</p>'
 }else if(known.has(id))html+='<p>'+c.zones.filter(z=>z.kind==='empty').length+' of '+c.zones.length+' zones open · '+(s.border.includes(id)?'Claim to manage':'Outside your lands')+'</p>'
 if(t){
   html+=Academy.townSummary(w,s,t)
   const reserves=Object.entries(t.harvest).sort(([a],[b])=>a.localeCompare(b))
   if(reserves.length)html+='<details><summary>Harvest stores · '+reserves.length+' types</summary>'+reserves.map(([name,n])=>escapeText(name)+' × '+n).join('<br>')+'</details>'
   const out=Rules.forecast(w,s,t)
   html+='<small>'+t.pop+(t.pop===1?' POP':' POPS')+' · AVAILABLE / WINTER NEED (+SEASON)</small>'
   for(const {key,need,stock,income,balance} of out){
     if(key==='liquids')continue
     html+='<div class="row"><span class="'+(balance<0?'risk':'')+'">'+(key==='food'?'Nutrition':key)+' '+stock+' / '+need+'</span><span>+'+income+' per season</span></div>'
   }
   html+='<small>Field improvements '+t.farms+'/3</small>'
   for(const issue of out[1].report.cells.filter(c=>c.short)){
     const loc=w.cells[issue.hex]
     html+='<p class="risk">Hex '+loc.q+', '+loc.r+' · short '+issue.rows.filter(l=>l.short).map(l=>l.short+' '+l.kind).join(', ')+'. '+(issue.thirsty?'Pops at risk in winter.':'Check your garrison and dry buildings.')+'</p>'
   }
   const gaps=out.filter(x=>x.key!=='liquids'&&x.balance<0).map(x=>-x.balance+' '+x.key)
   if(gaps.length&&!s.end)html+='<p class="risk">Winter shortfall at current jobs · '+gaps.join(', ')+'</p>'
 }
 const legal=Rules.legal(w,s,id)
 if(legal.length)html+='<hr><small>COUNCIL ORDER</small><select id="action">'+legal.map(a=>'<option value="'+a+'">'+Rules.actions[a][0]+'</option>').join('')+'</select><p id="effect"></p><div id="allocation"></div><div class="row"><small id="preview"></small><button id="queue">Queue</button></div><div id="result"></div>'
 $('inspect').innerHTML=html
 for(const el of $('inspect').querySelectorAll('[data-tab]'))el.onclick=()=>Academy.open(el.dataset.tab)
 if($('manageZones'))$('manageZones').onclick=()=>Territory.open(id)
 for(const el of $('inspect').querySelectorAll('[data-return]'))el.onclick=()=>{
   Knowledge.disband(s,t,t.companies.find(c=>c.id===Number(el.dataset.return)));render()
 }
 if(legal.length){
   $('action').onchange=allocation;allocation()
   $('queue').onclick=()=>{
     if(Rules.queue(w,s,id,$('action').value,dice(),undefined,Academy.workAmount($('allocation'))))render()
     else $('result').textContent='Use available dice or workplace successes and queue each order once.'
   }
 }
 $('orders').innerHTML='<hr><small>ORDERS · '+s.orders.length+'</small>'+s.orders.map((o,i)=>'<div class="row">'+Rules.actions[o.a][0]+(o.at?' · Z'+(1+Number(o.at.split(':')[1])):'')+' · '+(Rules.payment(o.a)|| (War.free(o.a)?'Free order':o.dice.reduce((a,b)=>a+b,0)+' dice'+(o.work?' + '+o.work+' assigned':'')))+' <button data-remove="'+i+'">Undo</button></div>').join('')
 for(const el of document.querySelectorAll('[data-remove]'))el.onclick=()=>{Rules.undo(s,+el.dataset.remove);render()}
 $('end').disabled=false
 $('goal').innerHTML='<b>'+escapeText(s.end||(s.sandbox?'Sandbox · '+s.towns.length+' settlements':'Ten winters · '+s.towns.length+'/2 settlements'))+'</b><p>Extend a border onto adjacent land, claim it, then found a settlement. Keep every town supplied with food, local liquids and fuel through winter.</p>'+s.towns.map(t=>'<button data-home="'+t.id+'">'+escapeText(t.name)+'</button>').join(' ')
 for(const el of document.querySelectorAll('[data-home]'))el.onclick=()=>focus(+el.dataset.home)
 if(s.end&&s.towns.length&&s.turn===40){
   const keep=document.createElement('button');keep.textContent='Continue in sandbox'
   keep.onclick=()=>{s.end='';s.sandbox=true;render();save('auto')};$('goal').append(keep)
 }
 Realm.refresh();Campaign.refresh();Ledger.map()
 $('chronicle').innerHTML='<small>SEASON RECORD · EACH FULL SIX COUNTS AS ONE SUCCESS</small><br>'+s.log.map(escapeText).join('<br>')
 paint()
}
function save(slot){
 try{
   const json=JSON.stringify({...s,schema:3})
   if(bridge)bridge.postMessage(slot+'|'+json)
   else {localStorage.setItem('aonica.'+slot,json);$('notice').textContent='Saved · '+slot}
 }catch{$('notice').textContent='Could not save'}
}
function restore(json,auto){
 try{
   if(!json)throw Error()
   const {world,state}=Rules.resume(JSON.parse(json))
   init(world,state);$('notice').textContent='Restored'
 }catch{
   if(auto){const p=Rules.start({});init(p.world,p.state);$('setup').showModal()}
   $('notice').textContent=json?'Save unreadable':'No saved campaign'
 }
}
function load(slot){
 if(bridge)bridge.postMessage(slot+'|')
 else restore(localStorage.getItem('aonica.'+slot),slot==='auto')
}
if(bridge)bridge.addEventListener('message',e=>{
 const i=e.data.indexOf('|'),key=e.data.slice(0,i),msg=e.data.slice(i+1)
 if(key==='screen')$('screen').setAttribute('aria-pressed',String(msg==='full'))
 else if(key==='status'){
   if(msg!=='Saved · auto'||!$('notice').textContent)$('notice').textContent=msg
 }
 else restore(msg,key==='auto')
})
function seasonTotals(){
 const count=k=>s.towns.reduce((sum,t)=>sum+t[k],0)
 return {Pops:count('pop'),Nutrition:count('food'),Wood:count('wood'),Stone:count('stone'),Mana:Object.values(s.mana).reduce((a,b)=>a+b,0),Aenima:s.aenima}
}
function seasonReport(previous){
 const last=s.turn-1
 $('reportYear').textContent='YEAR '+(1+Math.floor(last/4))+'   ◆   SEASON REPORT'
 $('reportTitle').textContent=Rules.seasons[last%4]+' ends'
 $('seasonDelta').innerHTML=Object.entries(seasonTotals()).map(([name,total])=>{
   const change=total-previous[name]
   return '<span>'+name+'<b>'+total+(change?' <em class="'+(change>0?'gain':'loss')+'">'+(change>0?'+':'')+change+'</em>':'')+'</b></span>'
 }).join('')
 const done=[],events=[]
 for(const line of s.log){
   if(line.endsWith(' · complete')||/ · [1-9]\d* made| formed at | · arrived at |^Peace with /.test(line))done.push(line.replace(/ · complete$/,''))
   else events.push(line)
 }
 const list=rows=>rows.map(x=>'<p>'+escapeText(x)+'</p>').join('')
 $('seasonLines').innerHTML='<small>COMPLETED　·　'+done.length+'</small>'+list(done.length?done:['No orders completed this season.'])+
   (events.length?'<small>SEASON RECORD</small>'+list(events):'')+(s.end?'<h3>'+escapeText(s.end)+'</h3>':'')
 $('seasonLines').scrollTop=0
 $('leaveSeason').textContent=s.end?'View campaign result':'Continue to '+Rules.seasons[s.turn%4]
 $('seasonReport').showModal()
}
$('end').onclick=()=>{
 if(s.end){Realm.openLocal();return}
 const previous=seasonTotals()
 const stages=s.bound.map(n=>s.spirits[n].stage)
 const before=s.armies.map(a=>a.id)
 const discoveries=s.knowledge.length,lands=s.owned.length,towns=s.towns.length
 Rules.settle(w,s);save('auto');Campaign.after(before)
 const divine=s.bound.find((n,i)=>s.spirits[n].stage>stages[i]||['miracle','divine'].some(k=>s.spirits[n][k]===s.turn-1))
 const alert=s.log.find(x=>/lost a pop|entered wrath|raid breached/.test(x))
 Sound.season(s.reports.some(r=>r.turn===s.turn-1)?'clash':divine?'grace':
   s.knowledge.length>discoveries?'discovery':s.owned.length>lands||s.towns.length>towns?'standard':null)
 if(divine||alert)$('notice').textContent=alert||Realm.patronName(divine)+' · '+Polity.stages[s.spirits[divine].stage]+' · See season record'
 if(s.end)Realm.openLocal()
 seasonReport(previous)
}
$('save').onclick=()=>save('manual')
$('load').onclick=()=>load('manual')
$('open').onclick=()=>$('setup').showModal()
$('cancel').onclick=()=>$('setup').close()
$('shuffle').onclick=()=>$('create').elements.seed.value=Math.random().toString(36).slice(2,11)
$('create').onsubmit=e=>{
 e.preventDefault()
 const opts=Object.fromEntries(new FormData(e.target))
 for(const k of ['climate','wetness','sea','relief'])opts[k]=+opts[k]
 try{
   const p=Rules.start(opts,opts.name.trim()||'Janas',opts)
   $('setup').close();init(p.world,p.state);save('auto')
 }catch(err){$('warning').textContent=err.message}
}
const bloodMenu=$('create').elements.blood
bloodMenu.innerHTML=Object.entries(Blood.peoples).map(([k,[name]])=>'<option value="'+k+'">'+name+'</option>').join('')
bloodMenu.onchange=()=>$('bloodNote').textContent=Blood.effects(bloodMenu.value)
bloodMenu.onchange()
Realm.setup()
Academy.setup()
Territory.setup()
Campaign.setup()
load('auto')
