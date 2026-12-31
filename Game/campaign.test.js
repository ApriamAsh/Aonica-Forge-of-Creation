'use strict'
const {chromium}=require('playwright')
const assert=require('node:assert/strict')
const {pathToFileURL}=require('node:url')
const path=require('node:path')
;(async()=>{
 const browser=await chromium.launch({channel:'msedge',headless:true})
 const page=await browser.newPage({viewport:{width:1366,height:810}})
 const errors=[]
 page.on('pageerror',e=>{errors.push(e.message);console.error(e.message)})
 const click=s=>page.locator(s).first().click()
 const shot=async n=>{if(process.argv[3])await page.screenshot({path:path.join(process.argv[3],n+'.png')})}
 const hex=async h=>{
   const p=await page.evaluate(h=>visible.find(v=>v.id===h),h)
   assert(p,'target is visible')
   await page.mouse.click(p.x,p.y)
 }
 try{
   page.setDefaultTimeout(4500)
   await page.goto(pathToFileURL(process.argv[2]).href)
   await click('#create .gold')
   await page.evaluate(()=>{const t=s.towns[0];Zones.complete(t,Knowledge.projects.Z_Farm,t.id+':3:0');Zones.move(s,t,null,t.id+':3:0');render()})
   for(let i=0;i<2;i++){
     await click('#nav-army')
     await click('#realmTools [data-catalog]')
     await click('[data-pick="U_Militia"]')
     await page.fill('[data-die="5"]','3')
     await click('#submitOrder');await click('#leaveTree')
     await click('#exitRealm')
     await click('#end');await click('#leaveSeason')
   }
   await click('#nav-army')
   await click('#realmList [data-muster]')
   await page.fill('#armyName','The Ashen Guard')
   assert.equal(await page.locator('[data-enlist]').count(),2)
   await click('[data-enlist="1"]')
   assert.match(await page.innerText('#musterTotal'),/100 soldiers/)
   await click('[data-enlist="1"]')
   assert.equal(await page.locator('[data-war-die]').count(),0)
   await shot('Muster')
   await click('#warSubmit')
   if(await page.isVisible('#field')){assert(await page.isDisabled('#warSubmit'));await click('#leaveField')}
   if(await page.isVisible('#lands'))await click('#leaveLand')
   if(await page.isVisible('#realmPanel'))await click('#exitRealm')
   await click('#nav-orders')
   await click('[data-drop]')
   await click('#exitRealm')
   await hex(await page.evaluate(()=>s.towns[0].id))
   await click('#landDetail [data-muster]')
   await page.fill('#armyName','The Ashen Guard')
   await click('#warSubmit')
   if(await page.isVisible('#field')){assert(await page.isDisabled('#warSubmit'));await click('#leaveField')}
   if(await page.isVisible('#lands'))await click('#leaveLand')
   if(await page.isVisible('#realmPanel'))await click('#exitRealm')
   await click('#save')
   await click('#load')
   assert.equal(await page.evaluate(()=>s.orders[0].plan.name),'The Ashen Guard')
   await click('#end');await click('#leaveSeason')
   assert.equal(await page.evaluate(()=>s.armies[0].companies.length),2)
   assert.equal(await page.evaluate(()=>s.towns[0].companies.length),0)
   await click('#armyDetails')
   await shot('Army')
   await click('#warSubmit')
   if(await page.isVisible('#field')){assert(await page.isDisabled('#warSubmit'));await click('#leaveField')}
   if(await page.isVisible('#lands'))await click('#leaveLand')
   if(await page.isVisible('#realmPanel'))await click('#exitRealm')
   const first=await page.evaluate(()=>War.trail(w,s,s.armies[0]))
   await hex(first)
   assert.match(await page.innerText('#warTitle'),/March/)
   await click('#warSubmit')
   if(await page.isVisible('#field')){assert(await page.isDisabled('#warSubmit'));await click('#leaveField')}
   if(await page.isVisible('#lands'))await click('#leaveLand')
   if(await page.isVisible('#realmPanel'))await click('#exitRealm')
   await click('#end');await click('#leaveSeason')
   await click('#stopAim')
   await click('#nav-army')
   assert.match(await page.innerText('#realmList'),/Ashen Guard/)
   await click('[data-aim]')
   for(let i=0;i<18;i++){
     const target=await page.evaluate(()=>{
       const a=s.armies[0],h=War.trail(w,s,a)
       return {h,attack:War.next(s,a,h)==='assault'}
     })
     if(target.attack)break
     await hex(target.h)
     assert.equal(await page.locator('[data-war-die]').count(),0)
     await click('#warSubmit')
   if(await page.isVisible('#field')){assert(await page.isDisabled('#warSubmit'));await click('#leaveField')}
   if(await page.isVisible('#lands'))await click('#leaveLand')
   if(await page.isVisible('#realmPanel'))await click('#exitRealm')
     await click('#end');await click('#leaveSeason')
   }
   await page.evaluate(()=>$('notice').textContent='')
   await shot('March')
   const target=await page.evaluate(()=>War.trail(w,s,s.armies[0]))
   await hex(target)
   assert.match(await page.innerText('#warTitle'),/Assault/)
   assert(await page.isDisabled('#warSubmit'))
   await click('#declareWar')
   assert.equal(await page.locator('[data-war-die]').count(),0)
   await shot('Assault')
   await click('#warSubmit')
   if(await page.isVisible('#field')){assert(await page.isDisabled('#warSubmit'));await click('#leaveField')}
   if(await page.isVisible('#lands'))await click('#leaveLand')
   if(await page.isVisible('#realmPanel'))await click('#exitRealm')
   assert.equal(await page.evaluate(()=>s.rivals[0].war),false)
   await click('#save')
   await click('#load')
   await click('#end');await click('#leaveSeason')
   assert.equal(await page.evaluate(()=>s.rivals[0].war),true)
   await page.setViewportSize({width:984,height:660})
   assert(await page.evaluate(()=>$('warSubmit').getBoundingClientRect().bottom<=innerHeight))
   assert(await page.evaluate(()=>s.reports.length>0))
   assert.match(await page.innerText('#field'),/Battle report/)
   await shot('Aftermath')
   await click('#warSubmit')
   if(await page.isVisible('#field')){assert(await page.isDisabled('#warSubmit'));await click('#leaveField')}
   if(await page.isVisible('#lands'))await click('#leaveLand')
   if(await page.isVisible('#realmPanel'))await click('#exitRealm')
   await click('#save')
   await click('#load')
   await click('#nav-army')
   assert.match(await page.innerText('#realmList'),/Battle reports/i)
   await page.locator('#realmList .realmItem').last().scrollIntoViewIfNeeded()
   await shot('Battle')
   await click('#exitRealm')
   // A separate late-game encounter checks the winning branch and peace terms.
   await page.evaluate(()=>{
     window.battleHeard=false
     const play=HTMLMediaElement.prototype.play
     HTMLMediaElement.prototype.play=function(){
       if(this.src.endsWith('/clash.wav'))this.addEventListener('playing',()=>window.battleHeard=true,{once:true})
       return play.call(this)
     }
     const p=Rules.start({},'Ember',{era:8})
     init(p.world,p.state)
     const h=s.rivals[0].lands[0],path=War.route(w,s.owned[0],x=>x===h)
     s.known=[...new Set([...s.known,...path])]
     const u=Knowledge.projects.U_Walking_Citadel
     s.armies.push({name:'High Guard',id:s.nextArmy++,hex:path.at(-2),prep:null,
       companies:[{id:s.nextCompany++,type:u.id,hp:u.hp,max:u.hp,power:u.power,training:0,returning:0,missed:0,home:s.owned[0],packs:2}]})
     render()
   })
   await click('#nav-army')
   await click('[data-aim]')
   await click('#followTrail')
   await click('#declareWar')
   await click('#warSubmit')
   if(await page.isVisible('#field')){assert(await page.isDisabled('#warSubmit'));await click('#leaveField')}
   if(await page.isVisible('#lands'))await click('#leaveLand')
   if(await page.isVisible('#realmPanel'))await click('#exitRealm')
   await click('#end');await click('#leaveSeason')
   assert.match(await page.innerText('#field'),/Victory · occupied/)
   await page.waitForFunction(()=>window.battleHeard)
   assert.equal(await page.innerText('#scoreMood'),'AT WAR')
   await shot('Victory')
   await click('#battleBack')
   for(let i=0;i<5&&await page.evaluate(()=>s.rivals[0].war);i++){
     await click('[data-peace="0"]')
     await click('#warSubmit')
   if(await page.isVisible('#field')){assert(await page.isDisabled('#warSubmit'));await click('#leaveField')}
   if(await page.isVisible('#lands'))await click('#leaveLand')
   if(await page.isVisible('#realmPanel'))await click('#exitRealm')
     await click('#end');await click('#leaveSeason')
     await click('#nav-army')
   }
   assert.match(await page.innerText('#realmList'),/Truce/)
   await click('[data-command]')
   await click('[data-stand]')
   assert.equal(await page.evaluate(()=>s.armies.length),0)
   assert.equal(await page.evaluate(()=>s.towns[0].companies.length),1)
   assert.deepEqual(errors,[])
   console.log('Passed recruitment, naming, multi-company deployment from the map, undo, save, map march, war confirmation, dice-free assault, victory, peace, garrison and battle reports')
 }catch(e){await shot('Failure');throw e}
 finally{await browser.close()}
})()
