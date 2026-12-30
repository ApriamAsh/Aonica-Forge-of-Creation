'use strict'
// A short, local sound palette. Playback failures must never block an order.
const Sound=(()=>{
 const el=id=>document.getElementById(id)
 let volume=35,muted=false
 try{
   const prefs=JSON.parse(localStorage.getItem('aonica.audio'))
   if(Number.isInteger(prefs?.volume))volume=Math.max(0,Math.min(100,prefs.volume))
   muted=prefs?.muted===true
 }catch{}
 const cues=Object.fromEntries(['token','scroll','dice','grace'].map(k=>[k,new Audio('Sounds/'+k+'.wav')]))
 function refresh(){
   el('level').value=volume+'%'
   el('volume').value=volume
   el('mute').setAttribute('aria-pressed',String(muted))
   el('mute').textContent=muted?'Unmute':'Mute'
   el('sound').textContent=muted||!volume?'Sound off':'Sound'
   el('listen').disabled=muted||!volume
   for(const [k,c] of Object.entries(cues))c.volume=muted?0:volume/100*({token:.8,scroll:.46,dice:.68,grace:.6}[k])
   try{localStorage.setItem('aonica.audio',JSON.stringify({volume,muted}))}catch{}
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
 el('listen').onclick=()=>play('grace')
 document.addEventListener('click',e=>{
   const b=e.target.closest('button')
   if(!b||b.disabled||['mute','listen'].includes(b.id))return
   if(b.id==='end')play('dice')
   else if(b.matches('[data-realm],#history,#localButton,[data-orders],[data-site],[data-tab],[data-catalog],#open,#sound,#manageZones'))play('scroll')
   else if(b.matches('[data-offer],[data-pledge],#create .gold'))play('grace')
   else play('token')
 },true)
 for(const d of document.querySelectorAll('dialog'))d.addEventListener('cancel',()=>play('token'))
 const ready=()=>Object.values(cues).every(c=>c.readyState>=2&&c.duration>0)
 return {play,ready}
})()
