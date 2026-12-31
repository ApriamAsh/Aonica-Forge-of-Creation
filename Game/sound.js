'use strict'
// Audio is a view of the campaign. It never advances the turn or uses game RNG.
const Sound=(()=>{
 const el=id=>document.getElementById(id)
 const scores={dawn:'First Light',roads:'The Amber Road',frost:'Long Winter',banners:'Under Banners'}
 const rotation={peace:['dawn','roads','frost'],winter:['frost','dawn'],war:['banners','frost']}
 const places={hearth:'Settled land · Campfire',brook:'Waterside · Running water',wind:'Exposed land · Wind',grove:'Open country · Leaves and birds'}
 const gains={token:.4,scroll:.46,dice:.68,grace:.6,camp:.72,forge:.68,march:.46,harvest:.76,standard:.75,discovery:.72,clash:.68}
 const clips=Object.fromEntries(Object.keys(gains).map(k=>[k,new Audio('Sounds/'+k+'.wav')]))
 // A page turn and low bell mark each report, beneath the usual event accent.
 gains.report=.38
 clips.report=new Audio('Sounds/discovery.wav')
 clips.report.preservesPitch=false
 clips.report.playbackRate=.74
 function season(key){
   play('scroll')
   resolved(key||'report')
 }
 let prefs
 try{prefs=JSON.parse(localStorage.getItem('aonica.audio'))}catch{}
 const level=(key,fallback)=>Number.isInteger(prefs?.[key])?Math.max(0,Math.min(100,prefs[key])):fallback
 const mix={volume:level('volume',35),ambient:level('ambient',18),music:level('music',prefs?.volume===0&&prefs?.ambient===0?0:26),muted:prefs?.muted===true}
 const beds=new Map()
 let engaged=false,mood='',place='',track='',cursor=0,timer,accent
 const audible=()=>engaged&&!mix.muted&&!document.hidden
 const ready=()=>Object.values(clips).every(c=>c.readyState>=2&&c.duration>0)
 function play(key){
   const clip=clips[key]
   if(!clip||!audible()||!mix.volume)return
   try{clip.currentTime=0;clip.play().catch(()=>{})}catch{}
 }
 function describe(){
   el('scoreMood').textContent=mix.muted?'MUTED':!mix.music?'MUSIC OFF':({peace:'EXPLORATION',winter:'WINTER',war:'AT WAR'}[mood]||'CAMPAIGN SCORE')
   el('nowPlaying').textContent=scores[track]||'First Light'
   el('soundPlace').textContent=places[place]||'Uncharted land · Quiet'
   el('nextMusic').disabled=mix.muted||!mix.music||!track
 }
 // A layer keeps its playhead when paused. Retarget the current fade on rapid
 // selections so a third click never restarts a piece or leaves a stale loop.
 function start(key,channel){
   if(!key||!audible()||!mix[channel])return
   if(!beds.has(key)){
     const a=new Audio('Sounds/'+key+(channel==='music'?'.mp3':'.wav'))
     a.volume=0
     a.loop=channel==='ambient'
     const bed={a,channel}
     beds.set(key,bed)
     if(!a.loop){
       const finish=()=>{
         if(track===key&&audible()&&mix.music)advance()
       }
       a.onended=finish
       a.ontimeupdate=()=>{if(!a.paused&&a.duration-a.currentTime<=4)finish()}
     }
   }
   const {a}=beds.get(key)
   if(a.paused){
     if(!a.loop&&a.duration-a.currentTime<=5)a.currentTime=0
     a.play().catch(()=>{})
   }
 }
 function advance(){
   const list=rotation[mood]
   cursor=(cursor+1)%list.length
   if(list[cursor]===track)cursor=(cursor+1)%list.length
   track=list[cursor]
   sync()
 }
 function transition(){
   let moving=false
   const now=performance.now()
   for(const bed of beds.values()){
     const {a,to,from,since,ms}=bed
     const f=Math.min(1,(now-since)/ms)
     a.volume=f===1?to:from+(to-from)*(.5-.5*Math.cos(Math.PI*f))
     if(f<1)moving=true
     else if(!to&&!a.paused)a.pause()
   }
   if(!moving){clearInterval(timer);timer=null}
 }
 function sync(){
   describe()
   start(track,'music')
   start(place,'ambient')
   for(const [key,bed] of beds){
     const {a,channel}=bed
     const live=audible()&&mix[channel]
     const chosen=key===(channel==='music'?track:place)
     const to=live&&chosen?mix[channel]/100:0
     if(!live){
       bed.to=bed.from=a.volume=0;bed.since=0;bed.ms=1
       a.pause()
     }else if(to!==bed.to){
       bed.ms=bed.to&&to?100:channel==='music'?3200:1250
       bed.from=a.volume;bed.to=to;bed.since=performance.now()
     }
   }
   if(!timer&&beds.size)timer=setInterval(transition,40)
 }
 function scene(state,cell,town){
   const winter=state.turn%4===3
   const next=state.rivals.some(r=>r.war)?'war':winter?'winter':'peace'
   const where=!cell?'':town?'hearth':winter||/Mountains|Tundra|Desert|Glacier/.test(cell.biome)?'wind':
       cell.fresh||cell.coast||/Lake|Ocean|Wetlands/.test(cell.biome)?'brook':'grove'
   if(next===mood&&where===place)return
   if(next!==mood){
     mood=next
     cursor=0
     track=rotation[mood][cursor]
   }
   place=where
   sync()
 }
 // Let the dice land first. Only the most important resolved event gets an accent.
 function resolved(key){
   clearTimeout(accent)
   if(key&&audible()&&mix.volume)accent=setTimeout(()=>play(key),620)
 }
 function refresh(){
   for(const [key,out] of [['volume','level'],['ambient','ambientLevel'],['music','musicLevel']]){
     el(key).value=mix[key]
     el(out).value=mix[key]+'%'
   }
   el('mute').setAttribute('aria-pressed',String(mix.muted))
   el('mute').textContent=mix.muted?'Unmute':'Mute'
   el('sound').textContent=mix.muted||(!mix.volume&&!mix.ambient&&!mix.music)?'Sound off':'Sound'
   el('listen').disabled=mix.muted||!mix.volume
   for(const [k,c] of Object.entries(clips)){
     c.volume=mix.muted?0:mix.volume/100*gains[k]
     if(!c.volume||document.hidden){c.pause();clearTimeout(accent)}
   }
   sync()
 }
 function change(){
   refresh()
   try{localStorage.setItem('aonica.audio',JSON.stringify(mix))}catch{}
 }
 document.addEventListener('visibilitychange',refresh)
 el('sound').onclick=()=>el('audioPanel').showModal()
 el('leaveSound').onclick=()=>el('audioPanel').close()
 el('mute').onclick=()=>{mix.muted=!mix.muted;change();play('token')}
 for(const key of ['volume','ambient','music'])el(key).oninput=e=>{mix[key]=+e.target.value;mix.muted=false;change()}
 el('volume').onchange=()=>play('token')
 el('listen').onclick=()=>play('grace')
 el('nextMusic').onclick=()=>{
   const all=Object.keys(scores)
   track=all[(all.indexOf(track)+1)%all.length]
   cursor=rotation[mood].indexOf(track)
   sync()
 }
 function engage(){
   if(!engaged){engaged=true;sync()}
   else if(audible()){
     // A host can defer playback until the next real user interaction.
     start(track,'music')
     start(place,'ambient')
   }
 }
 document.addEventListener('keydown',e=>{if(!e.repeat&&!e.ctrlKey&&!e.metaKey&&!e.altKey)engage()},true)
 document.addEventListener('click',e=>{
   engage()
   const b=e.target.closest('button')
   if(!b||b.disabled||['mute','listen','nextMusic','submitOrder','warSubmit'].includes(b.id))return
   if(b.id==='end')play('dice')
   else if(b.matches('[data-work]'))play('camp')
   else if(b.matches('[data-plus],[data-move],[data-herd]'))play('harvest')
   else if(b.matches('[data-realm],#history,#localButton,[data-orders],[data-site],[data-tab],[data-catalog],#open,#sound,#manageZones'))play('scroll')
   else if(b.matches('[data-offer],[data-pledge],#create .gold'))play('grace')
   else play('token')
 },true)
 for(const d of document.querySelectorAll('dialog'))d.addEventListener('cancel',()=>play('token'))
 refresh()
 return {play,ready,scene,resolved,season}
})()
