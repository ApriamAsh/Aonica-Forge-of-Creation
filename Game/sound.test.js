'use strict'
// Use a fresh browser context with the staged Web folder. Observe native
// playback instead of mocking play() so missing files and codecs fail the test.
const {chromium}=require('playwright')
const assert=require('node:assert/strict')
const {pathToFileURL}=require('node:url')
const path=require('node:path')
;(async()=>{
 const browser=await chromium.launch({channel:'msedge',headless:true})
 const page=await browser.newPage({viewport:{width:1280,height:800}})
 const errors=[]
 page.setDefaultTimeout(7500)
 page.on('pageerror',e=>errors.push(e.message))
 page.on('requestfailed',r=>{if(!r.failure()?.errorText.includes('ABORTED'))errors.push(r.url())})
 const click=k=>page.locator(k).first().click()
 const heard=k=>page.waitForFunction(k=>window.played.includes(k),k)
 const running=k=>page.waitForFunction(k=>{
   const a=media[k]
   return a&&!a.paused&&a.readyState>=2&&a.currentTime>.05&&a.volume>0
 },k)
 try{
   await page.addInitScript(()=>{
     window.media={}
     window.played=[]
     const native=window.Audio
     window.Audio=class extends native{
       constructor(url){
         super(url)
         const key=url.split('/').pop().split('.')[0]
         media[key]=this
         this.addEventListener('playing',()=>played.push(key))
       }
     }
   })
   await page.goto(pathToFileURL(process.argv[2]).href)
   await page.waitForFunction(()=>Sound.ready())
   assert.deepEqual(await page.evaluate(()=>played),[])
   await click('#create .gold')
   await running('dawn');await running('hearth')
   await click('#sound')
   await page.fill('#ambient','21');await page.fill('#music','29');await page.fill('#volume','32')
   await page.waitForFunction(()=>media.dawn.volume===.29&&media.hearth.volume===.21)
   assert.match(await page.innerText('#nowPlaying'),/First Light/)
   if(process.argv[3])await page.screenshot({path:path.join(process.argv[3],'Audio.png')})
   await click('#nextMusic')
   await running('roads')
   await page.waitForFunction(()=>media.dawn.volume>0&&media.dawn.volume<.29&&media.roads.volume>0&&media.roads.volume<.29)
   await page.waitForFunction(()=>media.dawn.paused&&media.roads.volume===.29)
   const pos=await page.evaluate(()=>media.roads.currentTime)
   await page.evaluate(()=>{render();render();render()})
   assert(await page.evaluate(p=>media.roads.currentTime>=p,pos))
   // Verify the live end-of-track transition without waiting the full track.
   await page.evaluate(()=>{media.roads.currentTime=media.roads.duration-3.8})
   await running('frost')
   await click('#nextMusic');await running('banners')
   await page.fill('#music','0')
   assert(await page.evaluate(()=>media.banners.paused&&!media.hearth.paused))
   await page.fill('#music','29');await running('banners')
   await click('#nextMusic');await running('dawn')
   await page.fill('#ambient','0')
   assert(await page.evaluate(()=>media.hearth.paused&&!media.dawn.paused))
   await page.fill('#ambient','21')
   await click('#mute')
   assert(await page.evaluate(()=>Object.values(media).every(a=>a.paused)))
   await page.reload()
   await click('#sound')
   assert.deepEqual(await page.evaluate(()=>played),[])
   assert.equal(await page.innerText('#mute'),'Unmute')
   assert.deepEqual(await page.evaluate(()=>['music','ambient','volume'].map(k=>+document.getElementById(k).value)),[29,21,32])
   await click('#mute');await running('dawn')
   await click('#leaveSound')
   // Move the selection through actual cells in this seed. Unexplored cells
   // must sound identical, regardless of terrain.
   for(const [biome,key] of [['Lake','brook'],['Mountains','wind'],['Temperate Deciduous Forest','grove']]){
     await page.evaluate(b=>{
       const c=w.cells.find(x=>x.biome===b&&!s.owned.includes(x.id)&&(b!=='Temperate Deciduous Forest'||!x.fresh&&!x.coast))
       if(!s.known.includes(c.id))s.known.push(c.id)
       focus(c.id)
     },biome)
     await running(key)
   }
   await page.evaluate(()=>focus(w.cells.find(c=>!s.known.includes(c.id)).id))
   await page.waitForFunction(()=>Object.values(media).filter(a=>a.loop).every(a=>a.paused))
   await click('#home');await running('hearth')
   await page.evaluate(()=>{
     Object.defineProperty(document,'hidden',{value:true,configurable:true})
     document.dispatchEvent(new Event('visibilitychange'))
   })
   assert(await page.evaluate(()=>Object.values(media).every(a=>a.paused)))
   await page.evaluate(()=>{delete document.hidden;document.dispatchEvent(new Event('visibilitychange'))})
   await running('dawn')
   // Queue real research and claim orders, with progress advanced for speed.
   assert(await page.evaluate(()=>{
     const p=Knowledge.tech.S06
     s.progress.S06=p.price-1;s.rng=78
     return Rules.queue(w,s,id,p.id,Rules.available(s).map((n,i)=>p.dice.includes(i)||i===5?n:0))
   }))
   await click('#end');await click('#leaveSeason');await heard('discovery')
   assert(await page.evaluate(()=>s.knowledge.includes('S06')))
   assert(await page.evaluate(()=>{
     const h=w.cells[id].neighbors.find(h=>Rules.legal(w,s,h).includes('border'))
     s.border.push(h);s.progress['claim:'+h]=3;s.rng=78
     return Rules.queue(w,s,h,'claim',[2,0,0,0,0,3])
   }))
   await click('#end');await click('#leaveSeason');await heard('standard')
   assert.equal(await page.evaluate(()=>s.owned.length),2)
   await click('#end');await click('#leaveSeason');await running('frost')
   assert.equal(await page.innerText('#scoreMood'),'WINTER')
   await page.evaluate(()=>{s.rivals[0].war=true;render()})
   await running('banners')
   assert.equal(await page.innerText('#scoreMood'),'AT WAR')
   await page.evaluate(()=>{s.rivals[0].war=false;render()})
   await running('frost')
   await page.waitForFunction(()=>Object.entries(media).filter(([k,a])=>a.src.endsWith('.mp3')&&!a.paused).length===1)
   await click('#end');await click('#leaveSeason');await running('dawn')
   await click('#save');await click('#load')
   assert.equal(await page.evaluate(()=>s.turn),4)
   // A silent legacy profile must not suddenly start music after the update.
   await page.evaluate(()=>localStorage.setItem('aonica.audio',JSON.stringify({volume:0,ambient:0,muted:false})))
   await page.reload()
   await click('#sound')
   assert.equal(await page.inputValue('#music'),'0')
   assert.deepEqual(await page.evaluate(()=>played),[])
   await page.fill('#music','18')
   await running('dawn')
   assert.deepEqual(await page.evaluate(()=>[...new Set(played)]),['dawn'])
   assert.deepEqual(errors,[])
   assert(await page.evaluate(()=>Object.values(media).every(a=>!a.error)))
   console.log('Passed native music, fades, advancing, four environments, fog, independent levels, mute, reload, visibility, discovery, claim, winter, war, peace and turn saves')
 }finally{await browser.close()}
})()
