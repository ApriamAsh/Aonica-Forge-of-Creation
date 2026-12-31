'use strict'
const {chromium}=require('playwright')
const assert=require('node:assert/strict')
const {pathToFileURL}=require('node:url')
;(async()=>{
 const browser=await chromium.launch({channel:'msedge',headless:true})
 try{
   const page=await browser.newPage({viewport:{width:1280,height:800}})
   page.setDefaultTimeout(4200)
   const errors=[]
   page.on('pageerror',error=>{errors.push(error.message);console.error(error.message)})
   await page.addInitScript(()=>{
     const play=HTMLMediaElement.prototype.play
     window.audioEvents=[]
     HTMLMediaElement.prototype.play=function(){
       return play.call(this).then(()=>window.audioEvents.push(this.src.split('/').pop()))
     }
   })
   await page.goto(pathToFileURL(process.argv[2]).href)
   const click=x=>page.click(x)
   await click('#create .gold')
   await click('#nav-stock')
   assert.match(await page.innerText('#realmList'),/Aenima/)
   await click('#exitRealm')
   await click('#nav-spells')
   await click('[data-pick="X_Kindle"]')
   assert.equal(await page.locator('#commission [data-die]').count(),0)
   await click('#submitOrder')
   await click('#leaveTree')
   await page.evaluate(()=>{
     Object.assign(s.spirits.Fire,{stage:1,growth:8})
     Stores.essence(s,'Aenima',2)
     render()
   })
   await click('#nav-faith')
   await click('[data-rite="miracle_Fire"]')
   await click('#exitRealm')
   assert(await page.evaluate(()=>s.orders.length===2&&s.orders.every(o=>!o.dice.some(Boolean))))
   await click('#end')
   assert.match(await page.innerText('#seasonLines'),/Kindle/)
   assert.match(await page.innerText('#seasonLines'),/2 Aenima/)
   assert.equal(await page.evaluate(()=>s.aenima),0)
   await page.waitForFunction(()=>audioEvents.includes('grace.wav'))
   if(process.argv[3]){
     await page.evaluate(()=>Promise.all(document.getAnimations().filter(a=>a.animationName==='revealReport').map(a=>a.finished)))
     await page.screenshot({path:process.argv[3]})
   }
   await click('#leaveSeason')
   await page.evaluate(()=>{window.audioEvents=[]})
   await click('#end')
   assert.match(await page.innerText('#seasonLines'),/No orders completed/)
   await page.waitForFunction(()=>audioEvents.includes('scroll.wav')&&audioEvents.includes('discovery.wav'))
   await page.keyboard.press('Escape')
   assert(!await page.isVisible('#seasonReport'))
   assert.deepEqual(errors,[])
   console.log('Passed spell and miracle controls, two seasonal reports, playback and dismissal.')
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
