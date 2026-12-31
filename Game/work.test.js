'use strict'
const A=require('node:assert/strict')
const R=require('./rules'),K=require('./knowledge')
const {Z,E}=K,{Work:W}=R
const {world:w,state:base}=R.start({})
const home=base.owned[0],none=[0,0,0,0,0,0]
const entry=(t,name)=>Z.entries(t).find(e=>e.job?.id===name)
const at=(t,name)=>entry(t,name).at
const place=(s,t,p)=>{
 const spot=Z.target(s,t,K.projects[p])
 Z.complete(t,K.projects[p],spot)
 A(Z.move(s,t,null,spot))
 return spot
}
function fresh(){
 const s=structuredClone(base),t=s.towns[0]
 Z.complete(t,K.projects.Z_Farm,home+':3:0')
 const shop=place(s,t,'B_Basic_Workshop')
 return {s,t,shop}
}
const reload=s=>R.resume(structuredClone(s)).state
const queue=(s,a,work,qty=1,dice=none)=>R.queue(w,s,home,a,dice,undefined,work,qty)
{
 const {s,t,shop}=fresh()
 const initial=R.available(s)
 A.equal(W.balance(w,s)[home],2)
 A(!queue(s,'make_rope',3,3))
 A(!queue(s,'make_rope',2,3))
 A(!queue(s,'make_rope',1.5,2))
 A(!queue(s,'U_Militia',1));A(!queue(s,'S06',1))
 A(queue(s,'make_rope',2,2))
 A.equal(K.inventory(s,t).fibre,0)
 A.deepEqual(R.available(s),initial)
 A(!queue(s,'B_Hut',1))
 A(!W.assign(w,s,s.orders[0],0))
 A(W.assign(w,s,s.orders[0],1))
 A(queue(s,'B_Hut',1))
 A.equal(W.balance(w,s)[home],0)
 A.deepEqual(reload(s),s)
 R.undo(s,1);A(W.assign(w,s,s.orders[0],2))
 const before=t.rope
 R.settle(w,s)
 A.equal(t.rope,before+2)
 A.equal(t.fibre,0)
 A.equal(W.balance(w,s)[home],2)
 A(queue(s,'B_Hut',1));A(queue(s,'make_hammer',1))
 const copy=reload(s)
 R.settle(w,s);R.settle(w,copy)
 A.deepEqual(s,copy)
 A.equal(s.progress['B_Hut:'+home],1)
 A.equal(t.items.hammer,1)
 A(W.tool(w,s,t,shop,0,0,'hammer'))
 A.equal(W.balance(w,s)[home],3)
 A(queue(s,'B_Hut',1));A(queue(s,'make_axe',2,2))
 A(!W.tool(w,s,t,shop,0,0,''))
 R.settle(w,s)
 A.equal(t.items.axe,2)
 A.equal(s.progress['B_Hut:'+home],0)
 A.equal(Z.buildings(t).filter(e=>e.job.id==='B_Hut').length,6)
 A(W.tool(w,s,t,shop,0,1,'axe'))
 A(!W.tool(w,s,t,shop,0,2,'axe'))
 const timber=home+':4:0'
 Z.complete(t,K.projects.Z_Timber,timber)
 A(Z.move(s,t,null,timber))
 const wood=R.yieldOf(w,s,t)[2]
 A(W.tool(w,s,t,timber,0,0,'axe'))
 A.equal(R.yieldOf(w,s,t)[2],wood+2*Z.S.tier(w.cells[home].sites[4].quality))
 A(Z.move(s,t,timber,null));A.deepEqual(E.kits(Z.get(t,timber).job,0),['axe'])
 A(Z.move(s,t,shop,null))
 A.equal(W.balance(w,s)[home],0)
 A.deepEqual(E.kits(t,Z.idle(t)-1),['hammer','axe'])
 A(Z.move(s,t,null,shop))
 A.equal(W.balance(w,s)[home],3)
 t.damage=shop;A.equal(W.balance(w,s)[home],0)
 t.damage=null
 A(K.dismantle(w,s,t,shop))
 A.equal(t.items.hammer,1);A.equal(t.items.axe,1)
 A.deepEqual(reload(s),s)
}
{
 const {s,t,shop}=fresh()
 const before=t.rope
 A(queue(s,'make_rope',1,2))
 R.settle(w,s)
 A.equal(t.rope,before+1)
 A.equal(t.fibre,0)
 const k='make_rope:'+home
 A.equal(s.spent[k].qty,1)
 const saved=reload(s)
 A(!queue(s,'make_rope',1,2))
 A(K.cancel(s,k));A.equal(t.fibre,5)
 A(queue(saved,'make_rope',1));R.settle(w,saved)
 A.equal(saved.towns[0].rope,before+2);A.equal(saved.towns[0].fibre,0)
 A(Z.move(s,t,shop,at(t,'B_Hut')))
 A.equal(W.balance(w,s)[home],1)
 A(queue(s,'B_Field',1,1,[2,0,0,0,0,0]))
 R.settle(w,s)
 A(s.progress['B_Field:'+home]>=1)
}
{
 const {s,t}=fresh()
 place(s,t,'B_Crude_Library')
 A.equal(W.balance(w,s).study,1)
 A(queue(s,'S06',1))
 A(!queue(s,'S04',1))
 A(queue(s,'make_hoe',1))
 A.deepEqual(R.available(s),R.available(base))
 R.settle(w,s)
 A.equal(s.progress.S06,1)
 A.equal(t.items.hoe,1)
 const field=place(s,t,'B_Field')
 A(W.tool(w,s,t,field,0,0,'hoe'))
 A.equal(K.buildingRate(t,K.projects.B_Field,Z.get(t,field).job),8)
}
{
 const s=structuredClone(base),t=s.towns[0]
 t.items.shield=1;t.items.bow=1;t.items.axe=1
 A(queue(s,'U_Militia',0,1,[0,2,0,0,0,3]))
 R.settle(w,s)
 const c=t.companies[0],hp=c.hp
 A(queue(s,'U_Militia',0,1,[0,2,0,0,0,3]))
 A(!W.outfit(s,t,c,'weapon','spear'))
 R.undo(s,0)
 A(W.outfit(s,t,c,'weapon','bow'))
 A.equal(c.power,4);A.equal(R.W.B.weapon(c),'ranged')
 A(W.outfit(s,t,c,'armor','shield'));A.equal(c.hp,hp+2)
 c.hp=1;A(!W.outfit(s,t,c,'armor',''));c.hp=hp+1
 A(W.outfit(s,t,c,'armor',''));A.equal(c.hp,hp-1)
 A(W.outfit(s,t,c,'armor','shield'))
 A(W.outfit(s,t,c,'weapon','axe'));A.equal(t.items.bow,1)
 A.equal(R.W.B.weapon(c),'blade')
 A(R.queue(w,s,home,'deploy',none,{name:'Watch',units:[c.id]}))
 R.settle(w,s)
 A.deepEqual(reload(s),s)
 const a=s.armies[0],h=R.W.trail(w,s,a)
 A.equal(E.gear(a.companies[0]),'Axe · Hide shield')
 A(R.queue(w,s,h,'march',none,{army:a.id}));A(!W.outfit(s,t,c,'weapon',''))
 R.settle(w,s)
 A.equal(a.hex,h);A(!W.outfit(s,t,c,'weapon',''))
 A(R.queue(w,s,home,'march',none,{army:a.id}));R.settle(w,s)
 A(R.W.garrison(s,a))
 A(K.disband(s,t,c));R.settle(w,s);R.settle(w,s)
 A.equal(t.items.axe,1);A.equal(t.items.shield,1);A.equal(t.spear,2)
}
{
 const {s,t}=fresh()
 s.knowledge=Object.keys(K.tech)
 for(const k of Object.keys(K.materials))t[k]=500
 for(const id of E.catalog){
   const q=structuredClone(s),town=q.towns[0],before=E.count(town,id)
   const name='make_'+id,project=K.projects[name]
   A(queue(q,name,project.price),name)
   R.settle(w,q)
   A.equal(E.count(town,id),before+1,id)
   A.deepEqual(reload(q),q)
 }
 const broken=structuredClone(s)
 entry(broken.towns[0],'B_Basic_Workshop').job.kits={0:['axe','axe']}
 A.throws(()=>reload(broken),/tools/)
}
console.log('Passed workshop splits, dice-free batches, partial refunds, research, mixed orders, tools, military refits, losses, reload and '+E.catalog.length+' equipment recipes')
