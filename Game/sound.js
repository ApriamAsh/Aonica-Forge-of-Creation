'use strict'
// A short, local sound palette. Playback failures must never block an order.
const Sound=(()=>{
 const el=id=>document.getElementById(id)
 let volume=35,ambient=18,muted=false,engaged=false
 try{
   const prefs=JSON.parse(localStorage.getItem('aonica.audio'))
   if(Number.isInteger(prefs?.volume))volume=Math.max(0,Math.min(100,prefs.volume))
   if(Number.isInteger(prefs?.ambient))ambient=Math.max(0,Math.min(100,prefs.ambient))
   muted=prefs?.muted===true
 }catch{}
 const cues=Object.fromEntries(['token','scroll','dice','grace','camp','harvest','forge','march','hearth'].map(k=>[k,new Audio('Sounds/'+k+'.wav')]))
 const fire=cues.hearth
 fire.loop=true
 function ambience(){
   fire.volume=muted?0:ambient/100
   if(!fire.volume||document.hidden)fire.pause()
   else if(engaged&&fire.paused)fire.play().catch(()=>{})
 }
 document.addEventListener('visibilitychange',ambience)
 function refresh(){
   el('ambientLevel').value=ambient+'%'
   el('ambient').value=ambient
   el('level').value=volume+'%'
   el('volume').value=volume
   el('mute').setAttribute('aria-pressed',String(muted))
   el('mute').textContent=muted?'Unmute':'Mute'
   el('sound').textContent=muted||(!volume&&!ambient)?'Sound off':'Sound'
   el('listen').disabled=muted||!volume
   for(const [k,c] of Object.entries(cues))if(k!=='hearth')c.volume=muted?0:volume/100*({token:.58,scroll:.46,dice:.68,grace:.6,camp:.72,forge:.68,march:.54,harvest:.76}[k])
   ambience()
   try{localStorage.setItem('aonica.audio',JSON.stringify({volume,ambient,muted}))}catch{}
 }
 function play(key){
   const c=cues[key]
   if(!c||!c.volume)return
   try{c.currentTime=0;c.play().catch(()=>{})}catch{}
 }
 refresh()
 el('sound').onclick=()=>el('audioPanel').showModal()
 el('leaveSound').onclick=()=>el('audioPanel').close()
 el('mute').onclick=()=>{muted=!muted;refresh();play('token')}
 el('volume').oninput=e=>{volume=+e.target.value;muted=false;refresh()}
 el('volume').onchange=()=>play('token')
 el('ambient').oninput=e=>{ambient=+e.target.value;muted=false;refresh()}
 el('listen').onclick=()=>play('grace')
 document.addEventListener('click',e=>{
   if(!engaged){engaged=true;ambience()}
   const b=e.target.closest('button')
   if(!b||b.disabled||['mute','listen','submitOrder','warSubmit'].includes(b.id))return
   if(b.id==='end')play('dice')
   else if(b.matches('[data-work]'))play('camp')
   else if(b.matches('[data-plus],[data-move],[data-herd]'))play('harvest')
   else if(b.matches('[data-realm],#history,#localButton,[data-orders],[data-site],[data-tab],[data-catalog],#open,#sound,#manageZones'))play('scroll')
   else if(b.matches('[data-offer],[data-pledge],#create .gold'))play('grace')
   else play('token')
 },true)
 for(const d of document.querySelectorAll('dialog'))d.addEventListener('cancel',()=>play('token'))
 const ready=()=>Object.values(cues).every(c=>c.readyState>=2&&c.duration>0)
 return {play,ready}
})()
