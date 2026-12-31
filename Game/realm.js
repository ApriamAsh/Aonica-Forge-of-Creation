'use strict'
// The map remains live while the player browses a national register. All totals
// are derived from the same settlements, queues and workplaces as the cell view.
const Realm=(()=>{
 const K=Knowledge,Z=Zones,P=Polity
 const menu={
   factions:['Factions','M5 22V3m0 1q4-3 8 0t7 0v10q-3 3-7 0t-8 0'],
   tech:['Technology','M12 8Q7 4 2 6v13q5-2 10 2 5-4 10-2V6q-5-2-10 2v13M9 3h6'],
   faith:['Gods & spirits','M12 2l2.5 7.5L22 12l-7.5 2.5L12 22l-2.5-7.5L2 12l7.5-2.5ZM5 3v4M3 5h4m12 12v4m-2-2h4'],
   spells:['Spells','M3 21 15 9m-8 8 2 2m6-16 1.5 4.5L21 9l-4.5 1.5L15 15l-1.5-4.5L9 9l4.5-1.5ZM5 3v4M3 5h4m13 11v5m-2.5-2.5h5'],
   towns:['Settlements','M2 21h20M4 21V10h6v11m0-9h5v9m0-13h5v13M3 10l4-5 4 5m3-2 3.5-6L21 8M6 14h1m10-2h1m-1 4h1'],
   pops:['Pops','M15 7a3 3 0 1 1-6 0 3 3 0 1 1 6 0M6 21v-3a6 6 0 0 1 12 0v3ZM5 6a3 3 0 0 0 0 6m14-6a3 3 0 0 1 0 6M2 20v-3l2-2m18 5v-3l-2-2'],
   army:['Soldiers','M12 2 3 5v6q0 6 9 11 9-5 9-11V5ZM12 6v12M8 9h8'],
   land:['Lands','M12 2 3 7v10l9 5 9-5V7ZM3 7l9 5 9-5m-9 5v10M8 4l9 5'],
   works:['Buildings','M3 21h18M6 18V9m6 9V9m6 9V9M2 7l10-5 10 5ZM4 18h16'],
   stock:['Resources','M3 9h18v12H3ZM2 5h20v4H2Zm7 8h6v3H9ZM7 2h10'],
   items:['Items','M4 8h16l2 5v8H2v-8Zm1 0V5h14v3M2 13h20m-12-2h4v5h-4zM8 5V2h8v3'],
   craft:['Workshops','M4 21l12-12m-4-4 3-3 7 7-3 3ZM3 4l2-2 4 4-2 2Zm4 4 3 3m3 3 6 7 2-2-6-6'],
   orders:['Orders','M7 3h13v15q0 3-3 3H5a3 3 0 0 1-3-3v-2h12v2a3 3 0 0 0 3 3M7 3v13m3-9h7m-7 4h5']
 }
 const academy={tech:'R',spells:'X',craft:'O'}
 const esc=val=>escapeText(val)
 const sum=(list,fn)=>list.reduce((n,x)=>n+fn(x),0)
 const coords=i=>w.cells[i].q+', '+w.cells[i].r
 const place=i=>esc(s.towns.find(t=>t.id===i)?.name||'Hex')+' · '+coords(i)
 const link=(key,value,name,disabled=false)=>'<button data-'+key+'="'+value+'"'+(disabled?' disabled':'')+'>'+esc(name)+'</button>'
 const locate=i=>link('locate',i,'⌖ '+coords(i))
 const zones=(i,z=-1)=>link('site',i+':'+z,z<0?'Manage':'Zone '+(z+1))
 const project=(kind,hex,label,p='')=>link('catalog',[kind,hex,p].join(':'),label,!s.towns.length)
 const home=()=>Z.owner(s,id)||s.towns[0]
 const cap=()=>s.towns[0]?.id??s.owned[0]
 const patronName=n=>{const a=s.spirits[n];return a?.stage===4?P.titles[a.patron]:K.patrons[a?.patron??s.candidates[n]]}
 const rollNote=a=>P.modifiers(s,a).map(x=>' · '+x.name+' '+(x.value>0?'+2':'−2')+' to roll').join('')
 const selected=()=>String($('realmFilter').value)
 const towns=()=>s.towns.filter(t=>!selected()||String(t.id)===selected())
 let panel='',records=[],heading='',origin=null
 const item=(title,detail,buttons='',hex=null,risk=false)=>records.push({heading,title,detail,buttons,hex,risk})
 const group=title=>{heading=title}
 const tools=html=>$('realmTools').innerHTML=html
 const summary=html=>$('realmSummary').innerHTML=html
 function setup(){
   $('realmBar').innerHTML=Object.entries(menu).map(([k,[label,path]])=>
     '<button id="'+(k==='tech'?'treeButton':'nav-'+k)+'" data-realm="'+k+'" title="'+label+'"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="'+path+'"/></svg><span>'+label+'</span><i aria-hidden="true"></i></button>').join('')
   $('realmBar').onclick=e=>{
     const key=e.target.closest('button')?.dataset.realm
     if(!key||!s)return
     if(academy[key]){Academy.open(academy[key]);return}
     show(key===panel?'':key)
   }
   $('realmFilter').onchange=()=>{draw();$('realmList').scrollTop=0}
   $('realmSearch').oninput=()=>{list();$('realmList').scrollTop=0}
   $('exitRealm').onclick=()=>show('')
   $('realmPanel').onclick=act
   $('realmPanel').oncancel=()=>{panel='';refresh()}
   $('realmPanel').onchange=e=>{
     if(e.target.id==='growthLimit'){
       if(!Stores.setLimit(s,e.target.valueAsNumber))e.target.value=s.growth==='all'?Stores.people(s):s.growth
       render();return
     }
     if(e.target.matches('.kitSelect'))itemChange(e.target)
     if(e.target.dataset.allocate!==undefined){
       const o=s.orders[+e.target.dataset.allocate]
       if(!Work.assign(w,s,o,e.target.valueAsNumber))e.target.value=o.work||0
       else render()
     }
     if(e.target.id==='ritualOrigin'){origin=+e.target.value;draw()}
   }
 }
 function reset(){
   panel=''
   $('localPane').close();$('realmPanel').close()
 }
 function openLocal(){
   reset();refresh()
   $('localPane').showModal()
   $('localPane').scrollTop=0
   document.querySelector('.localBody').scrollTop=0
 }
 function show(key){
   if(!key){panel='';$('realmPanel').close();refresh();return}
   panel=key;origin=home()?.id
   $('realmTitle').textContent=menu[key][0]
   $('realmSearch').value='';$('realmFilter').replaceChildren()
   refresh()
   if(!$('realmPanel').open)$('realmPanel').showModal()
   $('realmList').scrollTop=0
 }
 function refresh(){
   const age=K.ages[K.ageOf(s)]
   $('nation').innerHTML=esc(s.towns[0]?.name||'Fallen nation')+'<small>'+esc(age)+' age</small>'
   const tally={factions:s.factions.length,tech:s.knowledge.length,faith:s.bound.length,
     spells:K.list.filter(p=>p.kind==='X'&&s.bound.includes(p.nature)&&K.has(s,p.tech)).length,
     towns:s.towns.length,pops:sum(s.towns,t=>t.pop),army:sum([...s.towns,...s.armies],t=>t.companies.length)*100,
     land:s.owned.length,works:sum(s.towns,t=>Z.entries(t).filter(e=>e.job&&e.job.id!=='bare').length),orders:s.orders.length}
   for(const b of $('realmBar').children){
     const key=b.dataset.realm
     b.setAttribute('aria-pressed',String(key===panel))
     b.disabled=!!academy[key]&&!s.towns.length
     b.querySelector('i').textContent=tally[key]??''
   }
   if(panel)draw()
 }
 function options(){
   const el=$('realmFilter'),before=el.value
   const groups={
     factions:[['','Your council'],...s.rivals.map((r,i)=>[i+1,r.name])],
     faith:[['','Bound spirits'],['all','All spirits'],...K.natures.map(n=>[n,n])],
     orders:[['','All orders'],['queue','Queued'],['held','In progress']]
   }
   const opts=groups[panel]||[['','All settlements'],...s.towns.map(t=>[t.id,t.name])]
   el.replaceChildren(...opts.map(([key,label])=>new Option(label,key)))
   if([...el.options].some(o=>o.value===before))el.value=before
   $('realmMeta').textContent=Rules.seasons[s.turn%4]+'  /  Year '+(1+Math.floor(s.turn/4))
 }
 function draw(){
   options();records=[];heading='';tools('');summary('')
   const fn={towns:settlements,pops:people,army:soldiers,works:buildings,land:lands,stock:resources,items,orders,factions,faith}
   fn[panel]();list()
 }
 function list(){
   const field=$('realmList'),needle=$('realmSearch').value.toLowerCase().trim(),top=field.scrollTop
   let last='',markup=''
   for(const r of records){
     if(needle&&![r.heading,r.title,r.detail,r.hex!==null?coords(r.hex):''].join(' ').replace(/<[^>]*>/g,'').toLowerCase().includes(needle))continue
     if(last!==r.heading){last=r.heading;markup+='<h3>'+esc(last)+'</h3>'}
     markup+='<div class="realmItem'+(r.hex===id?' located':'')+'"><div><strong>'+r.title+'</strong><small class="'+(r.risk?'risk':'')+'">'+r.detail+'</small></div>'+(r.buttons?'<div class="realmLine">'+r.buttons+'</div>':'')+'</div>'
   }
   field.innerHTML=markup||'<p>'+(needle?'No matches. Try another search.':panel==='army'?'No companies stationed here. Recruit soldiers to form a garrison.':panel==='orders'?'No orders here. Select a hex to give an order.':'No entries for this selection.')+'</p>'
   field.scrollTop=top
 }
 function settlements(){
   summary('<b>'+s.towns.length+'</b> settlements · <b>'+s.owned.length+'</b> claimed hexes · <b>'+sum(s.towns,t=>t.pop)+'</b> civilian pops')
   tools(link('view','land','All lands')+link('view','pops','Workforce')+link('view','stock','Stores'))
   for(const t of towns()){
     const [f,l,b]=Rules.forecast(w,s,t),threat=K.threat(w,s,t)
     const risks=[f.balance<0?'Food short by '+(-f.balance):'',b.balance<0?'Fuel short by '+(-b.balance):'',l.report.short?'Liquid shortage':'',threat?'Raid strength '+threat:''].filter(Boolean)
     group(t===s.towns[0]?'Capital':'Settlements')
     item(esc(t.name),t.pop+' pops · '+Z.idle(t)+' idle · '+t.companies.length*100+' soldiers<br>'+Object.keys(t.land).length+' hexes · '+K.freeSpace(w,s,t)+' free slots<br>Winter projection · '+(risks.join(' / ')||'Supplied'),locate(t.id)+zones(t.id),t.id,risks.length>0)
   }
 }
 function people(){
   Ledger.growth(group,item,link)
   const ts=towns(),count=sum(ts,t=>t.pop),idle=sum(ts,Z.idle)
   summary('<b>'+count+'</b> civilian pops · <b>'+(count-idle)+'</b> working · <b>'+idle+'</b> idle<br>'+esc(Blood.peoples[s.blood][0])+' · '+esc(Blood.effects(s.blood)))
   tools(link('view','works','Workplaces')+link('view','army','Soldiers')+link('gear','tool','Tools'))
   for(const t of ts){
     group(t.name+' · '+t.pop+' residents')
     const h=Rules.shelter(s,t)
     item(h.beds+' shelters · '+h.exposed+' exposed',h.fuel+' winter fuel before heating bonuses · Unsheltered pops use triple fuel.',project('B',t.id,'Add hut','B_Hut'))
     if(Z.idle(t))item('Idle at home',Z.idle(t)+' available to assign',locate(t.id)+zones(t.id),t.id)
     const dry=K.liquidReport(s,t).dry
     for(const e of Z.crew(t)){
       const issue=t.damage===e.at?'Damaged':dry.has(e.at)?'Short of liquids':''
       item(esc(Z.label(w,e,K.projects)),'<b>'+e.job.workers+'</b> / '+Math.min(t.pop,Z.capacity(e))+' pops · Slot '+(e.i+1)+(e.hex!==t.id?' · Outlying land':'')+(issue?' · '+issue:''),locate(e.hex)+zones(e.hex,e.z),e.hex,!!issue)
     }
   }
 }
 function soldiers(){
   const ts=towns(),cs=ts.flatMap(t=>t.companies),ready=cs.filter(c=>!c.training&&!c.returning)
   const forces=s.armies.filter(a=>!selected()||a.companies.some(c=>ts.some(t=>t.id===c.home)))
   const mobilized=sum(forces,a=>a.companies.length)
   summary('<b>'+(cs.length+mobilized)*100+'</b> soldiers · '+ready.length+' ready in garrisons · '+forces.length+(forces.length===1?' field army · ':' field armies · ')+(cs.length+mobilized)*6+' food per season<br>Recruit a company, then form an army at its settlement. Select Move / attack to choose an adjacent hex.')
   const target=(selected()?ts[0]:home())?.id
   tools(project('U',target,'Recruit')+project('O',target,'Train veteran','veteran')+link('gear','weapon','Weapons')+link('gear','armor','Armor'))
   if(forces.length)group('Field armies')
   for(const a of forces){
     const queued=War.pending(s,a),r=War.enemy(s,a.hex)
     item('⚑ '+esc(a.name)+' · '+100*a.companies.length+' soldiers',
       esc(Campaign.units(a.companies))+' · '+Battle.strength(a.companies)+' power<br>'+Campaign.supplies(a)+
       (r?'<br>Occupying '+esc(r.name):'')+
       (queued?'<br>'+Rules.actions[queued.a][0]+' queued at '+coords(queued.id):''),
       locate(a.hex)+link('command',a.id,'Details')+(queued?link('drop',s.orders.indexOf(queued),'Undo'):link('aim',a.id,'Move / attack',!!s.end)),a.hex)
   }
   for(const t of ts){
     const danger=K.threat(w,s,t)
     group(t.name+' · '+t.companies.length*100+' soldiers')
     if(!t.companies.length||danger)item(esc(t.name),danger?'Incoming raid · strength '+danger:'No garrison',locate(t.id)+project('U',t.id,'Recruit'),t.id,!!danger)
     const deploying=s.orders.find(o=>o.a==='deploy'&&o.id===t.id)
     const training=s.orders.some(o=>o.a==='veteran'&&o.id===t.id)
     if(War.stationed(s,t).length){
       const desc=deploying?esc(deploying.plan.name)+' · queued':'Ready companies deploy on commitment · no dice needed'
       item('Muster at '+esc(t.name),desc,deploying?link('drop',s.orders.indexOf(deploying),'Undo'):
         link('muster',t.id,t.muster?'Continue muster':'Form army',!!s.end||training)+(t.muster?link('release',t.id,'Cancel muster',!!s.end):''),t.id)
     }
     for(const c of t.companies){
       const status=c.returning?'Returning · '+c.returning:c.training?'Training · '+c.training:'Stationed'
       item(K.projects[c.type].name+(c.veteran?' ★':'')+' · '+c.id,status+' · 100 soldiers<br>'+c.hp+' / '+c.max+' HP · Power '+Battle.power(c)+(K.E.gear(c)?' · '+K.E.gear(c):'')+(c.missed?' · Hungry':''),locate(t.id)+link('disband',t.id+':'+c.id,'Disband',!!(s.end||c.training||c.returning||training||deploying?.plan.units.includes(c.id)||t.muster?.units.includes(c.id))),t.id,!!c.missed)
     }
   }
   group('Foreign borders')
   for(const [i,r] of s.rivals.entries()){
     const seen=r.lands.filter(h=>known.has(h)),peace=s.orders.find(o=>o.a==='peace'&&o.id===r.lands[0])
     const status=r.war?'At war':r.truce>s.turn?'Truce · '+(r.truce-s.turn)+' seasons':'Neutral'
     const note=r.war?'<br>'+War.held(s,r).length+' occupied · '+r.captives+' captives · '+r.prisoners+' soldiers held by enemy'+
       (r.routed?'<br>Peace talks · '+r.peace+'/8':'<br>Rout the enemy to negotiate peace.'):''
     item(esc(r.name)+' · '+status,seen.length+(seen.length===1?' known hex':' known hexes')+note,(seen.length?locate(seen[0]):'')+
       (peace?link('drop',s.orders.indexOf(peace),'Undo'):r.war&&r.routed?link('peace',i,'Peace talks',!!s.end):''))
   }
   if(s.reports.length){
     group('Battle reports · '+s.losses.dead+' fallen · '+s.losses.wounded+' recovering')
     for(const x of s.reports)item(esc(x.name)+' · '+esc(x.verdict),Rules.seasons[x.turn%4]+' '+(1+Math.floor(x.turn/4))+' · '+esc(x.enemy)+
       ' · '+x.dealt+' damage dealt, '+x.taken+' taken<br>Companies lost · '+x.ours+' friendly / '+x.theirs+' enemy',locate(x.hex),x.hex)
   }
 }
 function lands(){
   summary('Your lands · <b>'+s.owned.length+'</b> claimed · <b>'+s.border.length+'</b> inside the border')
   tools(link('view','works','Buildings')+link('view','stock','Supplies'))
   for(const t of towns()){
     group(t.name)
     for(const l of K.liquidReport(s,t).cells){
       const h=l.hex,c=w.cells[h],zonesHere=t.land[h],empty=zonesHere.filter(x=>x.kind==='empty').length
       item(esc(c.biome)+(h===t.id?' · Town':''),l.people+' pops · '+empty+' open zones<br>'+l.rows.map(row=>K.L.names[row.kind]+' '+row.demand+'/'+row.level).join(' · '),locate(h)+zones(h),h,l.short)
     }
   }
   group('Ready to claim')
   if(!selected())for(const h of s.border)item(esc(w.cells[h].biome),'Inside your border',locate(h)+link('map',h,'Orders'),h)
 }
 function buildings(){
   const ts=towns(),target=selected()?ts[0]:home()
   summary('<b>'+sum(ts,t=>K.freeSpace(w,s,t))+'</b> free slots · Manage staffing, crops and upgrades by zone.')
   tools(project('B',target?.id,'Build')+project('O',target?.id,'Repair','repair')+link('view','land','Lands'))
   for(const t of ts){
     const dry=K.liquidReport(s,t).dry
     for(const gather of [false,true]){
       group(t.name+(gather?' · Gathering spots':' · Buildings'))
       for(const e of Z.entries(t).filter(e=>e.job&&(['gather','bare'].includes(e.job.id))===gather)){
         const p=K.projects[e.job.id]
         const issue=t.damage===e.at?'Damaged':dry.has(e.at)?'Dry':p&&!Z.active(e,p)?'Needs a staffed camp':''
         const status=issue||(e.job.workers?'Staffed':p&&K.staffing(p)==='passive'?'Passive':'Vacant')
         const extra=p&&Z.passive[p.id]?' · '+K.passiveText(p,Stores.siteGrade(e)):e.job.id==='bare'?' · Build '+Z.camps[Z.camp(w,e)]:gather?' · Level '+e.job.level+' · T'+Stores.siteGrade(e):p?.id==='B_Field'?' · '+Blood.crops[e.job.crop||'grain'].name:''
         if(e.job.id==='bare'){item(esc(Z.name(w,e))+extra,'Bare site · no production',locate(e.hex)+zones(e.hex,e.z),e.hex);continue}
         item(esc(Z.label(w,e,K.projects))+extra,status+' · '+e.job.workers+' / '+Math.min(t.pop,Z.capacity(e))+' pops · Slot '+(e.i+1),locate(e.hex)+zones(e.hex,e.z),e.hex,!!issue)
       }
     }
   }
 }
 function resources(){
   const ts=towns(),rows=ts.map(t=>({t,inv:K.inventory(s,t),forecast:Rules.forecast(w,s,t)}))
   const cells=rows.flatMap(x=>x.forecast[1].report.cells)
   summary('<b>'+sum(rows,x=>x.forecast[0].stock)+'</b> nutrition · <b>'+sum(rows,x=>x.inv.wood)+'</b> timber · <b>'+cells.filter(c=>c.short).length+'</b> hexes short of liquids<br>Winter meals are shared. Tiers show points held before orders. One T6 unit supplies six points.')
   tools(link('view','pops','Growth')+link('view','works','Production')+link('view','faith','Mana')+project('O',home()?.id,'Craft')+link('view','items','Items'))
   group('Tribal reserves · after queued orders')
   const {mana,aenima}=K.energy(s),pool=P.aenima(s)
   item('Aenima　<b>'+pool.stock+'</b>',Ledger.bins(s.essence.Aenima)+pool.held+' held · +'+aenima+' per season from holy sites · +1 per worship rite or voluntary offering',link('view','faith','Miracles'))
   for(const [n,m] of Object.entries(mana))item(n+' mana　<b>'+m.stock+' / '+m.cap+'</b>',Ledger.bins(s.essence[n])+m.held+' held · +'+m.rate+' per season · '+m.blood+' from Blood · '+m.spirit+' from spirits · '+(m.rate-m.blood-m.spirit)+' from works & discoveries')
   group('Food · nutrition held')
   for(const [key,name] of Object.entries(Stores.food).sort(([a],[b])=>sum(ts,t=>Stores.total(t,b))-sum(ts,t=>Stores.total(t,a)))){
     const n=t=>Stores.total(t,key)
     item(name+'　<b>'+sum(ts,n)+'</b>',Ledger.tiers(ts,key)+ts.filter(n).map(t=>esc(t.name)+' '+n(t)).join(' · '))
   }
   group('Available after orders')
   for(const key of ['food',...Object.keys(K.materials)]){
     const stock=x=>key==='food'?x.forecast[0].stock:x.inv[key]
     const reserved=sum(rows,x=>x.t[key]-stock(x))
     item((K.materials[key]||'Nutrition')+'　<b>'+sum(rows,stock)+'</b>',(key==='food'?'':Ledger.tiers(ts,key))+rows.map(x=>esc(x.t.name)+' '+stock(x)).join(' · ')+(reserved?' · '+reserved+' reserved':''),rows.length===1?locate(rows[0].t.id):'')
   }
   group('Winter outlook')
   for(const {t,forecast:[food,,wood]} of rows){
     item(esc(t.name),[food,wood].map(f=>f.key+' +'+f.income+' / season · winter balance '+(f.balance>0?'+':'')+f.balance).join('<br>'),locate(t.id)+zones(t.id),t.id,food.balance<0||wood.balance<0)
   }
   group('Liquid supply · used / available')
   for(const c of cells.sort((a,b)=>Number(b.short)-Number(a.short))){
     item(place(c.hex),c.rows.map(l=>K.L.names[l.kind]+' '+l.demand+'/'+l.level+Ledger.bins(l.bins)).join(''),locate(c.hex)+zones(c.hex),c.hex,c.short)
   }
   const goods=[...new Set(ts.flatMap(t=>Object.keys(t.harvest)))].sort()
   group('Harvest stores')
   if(!goods.length)item('No harvest yet','Build a matching camp on a bare spot, then staff it.',link('view','works','Workplaces'))
   for(const name of goods)item(esc(name)+'　<b>'+sum(ts,t=>t.harvest[name]||0)+'</b>',Ledger.tiers(ts,Stores.raw(name))+ts.filter(t=>t.harvest[name]).map(t=>esc(t.name)+' '+t.harvest[name]).join(' · '))
 }
 let slot='tool'
 function equipment(kind,town,where){
   slot=kind
   show('items')
   if(town!==undefined){$('realmFilter').value=String(town);draw()}
   if(where)$('realmList').querySelector('[data-place="'+where+'"]')?.scrollIntoView({block:'center'})
 }
 function itemChange(el){
   const t=s.towns.find(t=>t.id===+el.dataset.town)
   let ok=false
   if(el.dataset.company){
     const c=[...t.companies,...s.armies.flatMap(a=>a.companies)].find(c=>c.id===+el.dataset.company)
     ok=Work.outfit(s,t,c,slot,el.value)
   }else ok=Work.tool(w,s,t,el.dataset.place,+el.dataset.pop,+el.dataset.index,el.value)
   render()
   if(!ok)$('realmSummary').textContent=slot==='tool'?'Choose a matching tool. Check assigned successes in Orders before removing one.':'Unable to change equipment. Check wounds, orders and local stores.'
 }
 function items(){
   const E=K.E,ts=towns(),civil=slot==='tool'
   const options=E.catalog.filter(k=>E.fits(k,slot))
   const left=Work.balance(w,s)
   const supply=ts.map(t=>esc(t.name)+' · <b>'+left[t.id]+'</b> build / craft').join('　 /　 ')
   summary(supply+'　 /　 <b>'+left.study+'</b> national research free<br>'+
     (civil?'Tools assigned to a camp stay there between shifts. Other pops can carry three distinct tools.':
     'Each company can add one weapon and one armor set. Refit at any friendly settlement before marching.'))
   tools(Object.entries(E.types).map(([k,label])=>'<button data-gear="'+k+'" aria-pressed="'+(k===slot)+'">'+label+'</button>').join('')+
     project('O',ts[0]?.id,'All recipes')+link('view',civil?'pops':'army',civil?'Pops':'Soldiers'))
   for(const t of ts){
     const free=k=>Work.available(s,t,k)
     const stocked=options.filter(k=>free(k)>0)
     function picker(label,old,attrs,disabled=false,used=[],camp){
       const choices=stocked.filter(k=>!used.includes(k)&&k!==old&&(!camp||E.applies(w,camp,null,Z.output(w,s,t,camp),k)))
       const choice=k=>'<option value="'+k+'" '+(k===old?'selected':'')+'>'+E.goods[k].name+(k===old?'':' × '+free(k))+'</option>'
       return '<select aria-label="'+esc(label)+'" class="kitSelect" data-town="'+t.id+'" '+attrs+(disabled||s.end||!old&&!choices.length?' disabled':'')+'>'+
         '<option value="">'+(old?'Unequip':civil?'Empty tool slot':'Standard issue')+'</option>'+(old?choice(old):'')+choices.map(choice).join('')+'</select>'
     }
     group(t.name+' · '+E.types[slot]+' in store')
     const recipes=options.filter(k=>K.has(s,E.goods[k].tech)||free(k))
     for(const k of recipes){
       const g=E.goods[k],p=K.projects['make_'+k]
       const cost=Object.entries(g.inputs).map(([m,n])=>n+' '+K.materials[m]).join(' · ')
       const q=s.orders.find(o=>o.id===t.id&&o.a===p.id)
       item(g.name+'　<b>× '+free(k)+'</b>',E.description(k)+'<br>'+g.price+' success'+(g.price===1?'':'es')+' · '+cost,
         project('O',t.id,q?'Queued':s.spent[K.key(p,t.id)]?'Continue':'Craft',p.id))
     }
     if(!recipes.length)item('No recipes discovered','Research '+K.tech[E.goods[options[0]].tech].name+' to get started.',project('R',t.id,'Research',E.goods[options[0]].tech))
     if(slot==='armor')item('Tannery supplies',t.hides+' hides · '+t.leather+' leather<br>Hunt or work an animal deposit for hides.',project('O',t.id,'Tan leather','make_leather'))
     if(civil){
       group(t.name+' · Pop assignments')
       const dry=K.liquidReport(s,t).dry
       for(const e of [...Z.entries(t).filter(e=>e.job?.workers||e.job?.camp),null]){
         const job=e?.job||t,count=job.camp?1:e?job.workers:Z.idle(t),label=e?Z.label(w,e,K.projects):'Idle at home'
         for(let i=0;i<count;i++){
           const ids=E.kits(job,i)
           const detail=ids.map(k=>{
             const active=e&&job.workers&&t.damage!==e.at&&!dry.has(e.at)&&E.applies(w,e,K.projects[job.id],Z.output(w,s,t,e),k)
             const g=E.goods[k]
             return g.name+' · '+(active?'+'+g.n+' '+({study:'research',craft:'build / craft'}[g.stat]||g.stat):'inactive')
           })
           const text=e?(job.camp?'Camp tools · '+job.workers+' staffed · ':'')+'Hex '+coords(e.hex)+' · Zone '+(e.z+1)+' · Slot '+(e.i+1):'Available to work'
           if(e&&e.at!==t.damage&&!dry.has(e.at)){
             const p=K.projects[job.id],pair=Z.output(w,s,t,e)
             const stat=p?.stat||pair?.[0]
             const base=pair?.[1]??(p?K.buildingRate(t,p,job):0)
             const source={craft:base+' build / craft',study:base+' research',forge:base+' research and build / craft',
               housing:Math.max(1,Math.floor(base/2))+' build / craft',space:Math.max(1,Math.floor(base/2))+' build / craft'}[stat]
             if(source)detail.unshift('Workplace · +'+source)
           }
           const select=Array.from({length:3},(_,j)=>picker('Tool '+(j+1)+(job.camp?' for camp':' for pop '+(i+1)),ids[j],
             'data-place="'+(e?.at||'')+'" data-pop="'+i+'" data-index="'+j+'"',j>ids.length,ids,job.camp?e:null)).join('')
           item(esc(label)+(count>1?' · Pop '+(i+1):''),text+(detail.length?'<br>'+detail.join(' · '):''),select,e?.hex??t.id)
         }
       }
     }else{
       group(t.name+' · Company assignments')
       const roster=[...t.companies.map(c=>({c})),...s.armies.flatMap(a=>a.companies.filter(c=>a.hex===t.id||!s.towns.some(x=>x.id===a.hex)&&(c.home===t.id||!s.towns.some(x=>x.id===c.home)&&t===s.towns[0])).map(c=>({c,a})))]
       if(!roster.length)item('No soldiers here','Recruit a company from a civilian pop.',project('U',t.id,'Recruit'))
       for(const {a,c} of roster){
         const note=c.returning?'Returning to civilian life':a&&a.hex!==t.id?'In the field · refit at a town':a&&War.pending(s,a)?'Undo the march or assault to refit':''
         item(esc(K.projects[c.type].name)+' #'+c.id+' · '+esc(a?.name||'Garrison'),
           Battle.weapon(c)+' · '+Battle.power(c)+' power · '+c.hp+' / '+c.max+' HP<br>'+ (E.gear(c)||'Standard issue')+(note?'<br>'+note:''),
           picker(E.types[slot]+' for company '+c.id,c[slot],'data-company="'+c.id+'"',!!note)+locate(a?.hex??t.id),a?.hex??t.id)
       }
     }
   }
 }
 function orders(){
   const pending=new Set([...Object.keys(s.spent),...Object.keys(s.progress).filter(k=>s.progress[k]>0)])
   const tally=()=>s.orders.reduce((n,o)=>n+sum(o.dice,x=>x),0)
   for(const o of s.orders)pending.delete(Rules.key(o.a,o.id))
   const free=Work.balance(w,s)
   summary('<b>'+s.orders.length+'</b> queued · '+tally()+' dice committed · '+pending.size+' projects waiting<br>Free successes　'+
     s.towns.map(t=>esc(t.name)+' '+free[t.id]+' build / craft').join('　 /　 ')+'　 /　 '+free.study+' research')
   tools(link('map',id,'Map orders')+project('B',home()?.id,'Build')+project('O',home()?.id,'Craft')+project('R',home()?.id,'Research')+link('view','factions','Council dice'))
   if(selected()!=='held'){
     group('This season')
     s.orders.forEach((o,i)=>{
       const h=o.at?+o.at.split(':')[0]:o.id
       const leader=o.plan?.name||War.unit(s,o.plan?.army)?.name
       const allowed=Work.pool(s,o.id,o.a),cap=Work.limit(w,s,o.id,o.a,o.qty||1,o)
       const allocate=allowed===undefined?'':'<label class="riteDice">'+(allowed==='study'?'Research':'Build / craft')+
         '<input data-allocate="'+i+'" aria-label="Assigned successes for '+esc(Rules.actions[o.a][0])+'" type="number" min="'+(o.dice.some(Boolean)?0:1)+'" max="'+cap+'" value="'+(o.work||0)+'" '+(s.end||!cap?'disabled':'')+'></label>'
       const dice=o.dice.map((d,j)=>d?Rules.pools[j]+' '+d:'').filter(Boolean).join(' · ')
       const funding=Rules.payment(o.a)||(War.free(o.a)?'Free order':(o.work?o.work+' assigned'+(dice?' · ':''):'')+dice+(dice?esc(rollNote(o.a)):''))
       item(esc(Rules.actions[o.a][0]+(leader?' · '+leader:'')+(o.qty?' × '+o.qty:'')),place(h)+(o.at?' · Zone '+(+o.at.split(':')[1]+1):'')+'<br>'+funding,allocate+locate(h)+link('drop',i,'Undo',!!s.end),h)
     })
   }
   if(selected()==='queue')return
   group('In progress')
   for(const k of pending){
     const [a,where]=k.split(':'),p=K.projects[a],hold=s.spent[k]
     if(!Object.hasOwn(Rules.actions,a))continue
     const h=hold?.at?+hold.at.split(':')[0]:where!==undefined?+where:cap()
     if(!w.cells[h])continue
     const go=Rules.devotion[a]?link('view','faith','Rites'):p?.kind==='Z'?zones(h,+hold.at.split(':')[1]):p?project(p.kind,h,'Resume',a):link('map',h,'Orders')
     item(esc(Rules.actions[a][0]),(p?.kind==='R'?'National research':place(h))+' · '+(s.progress[k]||0)+' / '+Rules.actions[a][1]+(hold?' · Reserved'+(hold.qty?' × '+hold.qty:''):''),locate(h)+go,h)
   }
 }
 function factions(){
   const index=Number(selected()),nation=index?s.rivals[index-1]:s
   const left=Rules.available(s)
   summary(index?esc(nation.name)+' · Rival council · '+nation.lands.filter(i=>known.has(i)).length+' known hexes':'Five spheres · <b>'+left[5]+'</b> Leadership dice with the ruler<br>Meet a yearly request to gain one die in its sphere next season.')
   if(!index)tools(link('view','orders','Review orders')+link('view','faith','Spirits'))
   for(const f of nation.factions){
     const i=f.sphere,good=P.traits[i][f.good],bad=P.traits[i][f.bad],goal=P.request(s,f)
     const spent=index?0:sum(s.orders,o=>o.dice[i])
     group(P.spheres[i]+(index?'':' · '+left[i]+' dice free · '+spent+' committed'))
     const desc=esc(P.temperaments[f.mood])+'<br><b>+2　'+good[0]+'</b> · '+good[2]+'<br><span class="risk">−2　'+bad[1]+'</span> · '+bad[2]+
       '<br>Request · '+P.mission(s,f).text+' by winter. <b>'+f.done+' / '+goal+'</b>'+(!index&&f.done<goal&&P.mission(s,f).count?' (+'+Math.min(goal-f.done,P.mission(s,f).count)+' queued)':'')+(f.bonus?' · Granted +1 die':'')
     item(esc(f.name),desc,index?'':link('rename',i,'Rename',!!s.end))
   }
   if(index){
     group('Sighted lands')
     for(const h of nation.lands.filter(i=>known.has(i)))item(esc(w.cells[h].biome),'Known rival claim',locate(h),h)
   }
 }
 function ritual(n,a,verb,town){
   const code=verb+'_'+n,[label,cost,favor]=P.rites[verb]
   const power=P.power(verb)?Gifts[a.patron][verb]:null
   const target=power?P.pending(s,n,verb)??town.id:a.home
   const why=P.blocked(s,K,n,verb,target)
   const queued=s.orders.findIndex(o=>o.a===code),left=Rules.available(s)
   const progress=s.progress[Rules.key(code,target)]||0
   const count=(kind,i)=>'<label class="riteDice">'+kind+'<input aria-label="'+kind+' dice for '+label+' '+n+'" data-'+kind.toLowerCase()+'="'+code+'" type="number" min="0" max="'+left[i]+'" value="'+(i===2?left[i]:0)+'"></label>'
   const miracle=verb==='miracle',dice=left[2]+left[5],can=(miracle||dice)&&!why&&!s.end
   const title=power?'<i class="rank">'+(verb==='miracle'?'II　Miracle':'V　Divine power')+'</i>'+esc(power.name):label
   const effect=power?Divinity.describe(power)+'<br>':''
   const subject=power?(power.all?'Nation':place(target))+' · '+(verb==='miracle'?'Once per season':'Once per year')+'<br>':''
   const price=miracle?Rules.payment(code)+' · '+P.aenima(s).stock+' available':progress+' / '+cost+' successes · '+(favor?favor+' favor':'+1 favor per rite, +1 growth per season')
   const buttons=queued>=0?link('drop',queued,'Undo'):
       (can&&!miracle?count('Culture',2)+count('Leadership',5):'')+
       link('rite',code,why?'Locked':miracle||dice?'Queue':'No dice',!can)+
       (progress&&!s.end?link('abandon',code,'Cancel project'):'')
   item(title,effect+subject+price+esc(rollNote(code))+(why?'<br><b>'+why+'</b>':''),buttons)
 }
 function faith(){
   const filter=selected(),town=s.towns.find(t=>t.id===origin)||home(),bound=s.bound
   summary('<b>'+bound.length+'</b> bound '+(bound.length===1?'nature':'natures')+' · <b>'+bound.filter(n=>s.spirits[n].stage===4).length+'</b>'+(bound.filter(n=>s.spirits[n].stage===4).length===1?' god':' gods')+' · '+K.patrons.length+' spirits<br>Offerings from '+esc(town?.name||'no settlement')+'<br>Aenima <b>'+P.aenima(s).stock+'</b> free · +'+K.energy(s).aenima+' per season · +1 per worship rite or voluntary offering. Miracles spend only Aenima.')
   const target=town?'<label>Settlement <select id="ritualOrigin">'+s.towns.map(t=>'<option value="'+t.id+'"'+(t===town?' selected':'')+'>'+esc(t.name)+'</option>').join('')+'</select></label>':''
   tools(target+project('X',town?.id,'Spells')+project('B',town?.id,'Shrine','B_Shrine')+project('B',town?.id,'Temple','B_Temple')+link('roster','all','All spirits'))
   for(const n of K.natures){
     if(filter&&filter!=='all'&&n!==filter)continue
     const a=s.spirits[n]
     if(!a&&!filter)continue
     group(n+(a?' · Bound':' · Unbound'))
     if(a){
       const m=K.manaInfo(s,n),p=P.sites(s,K,a)
       const rate=m.rate
       const title=a.stage===4?K.patrons[a.patron]:'Divine title · '+P.titles[a.patron]
       const path='<span class="godPath">'+['I','II','III','IV','V'].map((v,i)=>'<span class="'+(a.stage>=i?'lit':'')+'" title="'+P.stages[i]+' · '+[0,8,24,48,80][i]+' growth">'+v+'</span>').join('')+'</span>'
       const next=['Reach 8 growth','Reach 24 growth, staff a home shrine and consecrate','48 growth, two holy sites on different hexes and two fulfilled requests','80 growth, three fulfilled requests and a staffed temple','Ascension complete'][a.stage]
       item(esc(patronName(n)),esc(title)+path+P.stages[a.stage]+' · '+a.growth+' / 80 growth · '+a.favor+' / 20 favor · '+P.held(s,n)+' held<br>Mana '+m.stock+' / '+m.cap+' · +'+rate+' per season · '+m.held+' held<br>'+p.count+' holy sites · '+a.fulfilled+' requests met<br>'+next+(a.wrath?'<br>Wrath · '+a.wrath+' seasons':''),locate(a.home)+zones(a.home),a.home,!!a.wrath)
       if(town){
         const base=Divinity.activity(w,s,town,K)
         const b=Divinity.blessing(s,K,a,town,base)
         const status=a.wrath?'Wrath':a.idle>=2?'Dormant · worship or give an offering':!b.pct?'Outside blessing range':'Active'
         const reach=a.stage===4?'Nationwide':a.stage>=2?'Home and staffed shrine towns':'Home settlement'
         item('<i class="rank">I　Blessing · '+status+'</i>'+b.name,
           (b.pct>0?'+':'')+b.pct+'% · '+Divinity.name(b)+' · '+reach+'<br>'+esc(town.name)+' · base '+base[b.basis]+' · '+(b.amount>0?'+':'')+b.amount+' this season · '+b.carry+' / 100 carried forward'+(a.idle===1&&!a.wrath?'<br><b>Give an offering or worship this season to keep this blessing active.</b>':''))
         for(const v of ['miracle','divine'])ritual(n,a,v,town)
         for(const x of s.boons||[])if(x.n===n&&x.until>s.turn)item(Gifts[a.patron][x.verb].name+' · ongoing',(x.until-s.turn)+' seasons remaining · '+(x.all?'Nation':place(x.id)))
         group(n+' · Devotion')
         for(const v of ['worship',...(a.stage===1?['consecrate']:a.stage===3?['ascend']:[])])ritual(n,a,v,town)
         const g=P.gift(s,K,n,town)
         item('Offering','Once per season · +2 growth<br>Favored gift · '+esc(P.offerings[a.patron]),link('offer',n,'Give 4 '+g.item,!g.ok))
         if(a.ask){
           const req=a.ask,pledge=P.gift(s,K,n,town,true)
           const why=req.prayers?'worship rites':'extra '+pledge.item
           item('Annual request',req.paid+' / '+req.amount+' '+esc(why)+' by winter · +4 growth and +2 favor. A broken promise causes wrath.',
             !req.accepted?link('promise',n,'Accept',!!s.end):req.paid>=req.amount?'<b>Fulfilled</b>':req.prayers?'Accepted':link('pledge',n,'Deliver',!pledge.ok))
         }
       }
     }
     if(filter)group(n+' · Other spirits')
     if(filter)K.patrons.forEach((name,i)=>{
       if(K.natures[P.natureIndex(i)]!==n||i===a?.patron)return
       const busy=s.orders.some(o=>o.a==='bind_'+n)||Object.values(s.spent).some(h=>h.project==='bind_'+n)
       const action=a?'':s.candidates[n]===i?project('O',town?.id,'Bind '+n,'bind_'+n):link('choose',i,'Choose',busy||!!s.end)
       const {blessing:b,miracle:m,divine:d}=Gifts[i]
       item(esc(name),esc(P.titles[i])+' · '+esc(P.offerings[i])+
         '<br><b>I · '+b.name+'</b>　'+Divinity.name(b)+
         '<br><b>II · '+m.name+'</b>　'+Divinity.describe(m)+
         '<br><b>V · '+d.name+'</b>　'+Divinity.describe(d),action)
     })
   }
 }
 function act(event){
   const button=event.target.closest('button')
   if(!button||button.disabled)return
   const d=button.dataset
   if(d.diet!==undefined){Stores.setLimit(s,d.diet==='all'?'all':0);render();return}
   if(Campaign.act(d))return
   if(d.gear){equipment(d.gear,selected()&&panel==='items'?+selected():undefined);return}
   if(d.view){show(d.view);return}
   if(d.roster){$('realmFilter').value=d.roster;$('realmSearch').value='';draw();$('realmList').scrollTop=0;return}
   if(d.locate!==undefined){show('');focus(+d.locate);return}
   if(d.map!==undefined){show('');focus(+d.map);openLocal();return}
   if(d.site){const [h,z]=d.site.split(':').map(Number);focus(h);Territory.open(h,z);return}
   if(d.catalog){
     const [kind,h,p]=d.catalog.split(':')
     if(h)focus(+h)
     Academy.open(kind,null,p);return
   }
   if(s.end)return
   if(d.drop!==undefined)Rules.undo(s,+d.drop)
   else if(d.rename!==undefined){
     const f=s.factions[+d.rename],name=prompt('Name the '+P.spheres[f.sphere]+' faction',f.name)?.trim()
     if(!name)return
     if(name.length>64||s.factions.some(x=>x!==f&&x.name.toLowerCase()===name.toLowerCase())){$('notice').textContent='Use a unique faction name up to 64 characters.';return}
     f.name=name
   }else if(d.disband){
     const [h,c]=d.disband.split(':').map(Number),t=s.towns.find(x=>x.id===h)
     if(!confirm('Return this company to civilian life in two seasons?'))return
     K.disband(s,t,t.companies.find(x=>x.id===c))
   }else if(d.choose!==undefined){
     s.candidates[K.natures[P.natureIndex(+d.choose)]]=+d.choose
   }else if(d.abandon){
     const {n,verb}=Rules.devotion[d.abandon]
     if(confirm('Release the reserved favor and discard progress on this project?'))P.abandon(s,n,verb)
   }else if(d.rite){
     const {n,verb}=Rules.devotion[d.rite],a=s.spirits[n]
     const inputs=['culture','leadership'].map(key=>$('realmList').querySelector('[data-'+key+'="'+d.rite+'"]'))
     const target=P.power(verb)?P.pending(s,n,verb)??origin:a.home
     if(verb==='miracle')Rules.queue(w,s,target,d.rite)
     else if(!inputs.every(x=>x.reportValidity()))return
     else if(!Rules.queue(w,s,target,d.rite,[0,0,+inputs[0].value,0,0,+inputs[1].value])){
       inputs[0].setCustomValidity('Choose at least one available die.')
       inputs[0].reportValidity();inputs[0].setCustomValidity('');return
     }
   }else if(d.offer||d.pledge)P.offer(s,K,d.offer||d.pledge,s.towns.find(t=>t.id===origin)||home(),!!d.pledge)
   else if(d.promise)s.spirits[d.promise].ask.accepted=true
   else return
   render()
 }
 return {setup,reset,refresh,rollNote,patronName,openLocal,show,equipment}
})()
