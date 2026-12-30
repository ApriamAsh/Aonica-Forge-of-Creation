'use strict'
const $=id=>document.getElementById(id)
const palette={
  Ocean:'#163c59',Lake:'#4095ae',Glacier:'#ecf8fa',Tundra:'#a5bcbc',
  Mountains:'#91847b',Taiga:'#46756a',Steppes:'#b3a373',Grasslands:'#a8bc62',
  'Temperate Deciduous Forest':'#558349','Temperate Rainforest':'#236554',
  Wetlands:'#6aa99b',Savannah:'#d9af59','Tropical Seasonal Jungle':'#719640',
  'Tropical Jungle':'#255637','Cold Desert':'#cebea7','Hot Desert':'#e18a48'
}
let planet, layer='Biome',selected
const dx=Math.sqrt(3)*10
const corners=Array.from({length:6},(_,i)=>[10*Math.cos((i-.5)*Math.PI/3),10*Math.sin((i-.5)*Math.PI/3)])
const points=corners.map(v=>v.join(',')).join(' ')
function center(c){
  return [dx*((c.q+c.r/2+.5)%planet.width),10+c.r*15]
}
function color(c){
  if(layer==='Biome'||['Lake','Ocean'].includes(c.biome))return palette[c.biome]
  if(layer==='Heat')return 'hsl('+(225-2.25*c.heat)+' 65% 58%)'
  if(layer==='Moisture')return 'hsl('+(32+1.8*c.moisture)+' 58% 53%)'
  if(layer==='Drainage')return 'hsl(165 32% '+(24+Math.min(50,Math.log2(c.flow+1)*8))+'%)'
  return 'hsl(38 18% '+(21+c.elevation*.72)+'%)'
}
function polygon(c,attrs){
  const [x,y]=center(c)
  const shape=a=>'<polygon transform="translate('+a+' '+y+')" points="'+points+'" '+attrs+'/>'
  return shape(x)+(x===0?shape(dx*planet.width):'')
}
function draw(){
  const {width,height,cells,rivers}=planet
  $('map').setAttribute('viewBox','0 0 '+width*dx+' '+(height*15+5))
  const shapes=cells.map(c=>polygon(c,'data-cell="'+c.id+'" fill="'+color(c)+'"')).join('')
  let lines=''
  for(const [a,b] of rivers){
    const c=cells[a],n=cells[b]
    let d=n.q-c.q
    if(Math.abs(d)>1)d-=Math.sign(d)*width
    const dr=n.r-c.r
    const side=dr===0?(d===1?0:3):(d===0?1:2)
    const [x,y]=center(c)
    for(const offset of [0,width*dx,-width*dx]){
      if(offset&&x>dx&&x<(width-1)*dx)continue
      const pt=i=>[x+offset+corners[i][0],y+corners[i][1]].join(',')
      lines+='M'+pt(side)+'L'+pt(side+1)
    }
  }
  $('map').innerHTML='<g stroke="#081c273b" stroke-width=".6">'+shapes+'</g>'+
    '<path pointer-events="none" fill="none" stroke="#57dcff" stroke-width="2.1" d="'+lines+'"/>'+
    '<g id="highlight" pointer-events="none" fill="none" stroke="#ffe494" stroke-width="2"/>'
  $('legend').innerHTML=layer==='Biome'?Object.entries(palette).map(([name,col])=>
    '<span><i style="background:'+col+'"></i>'+name+' · '+cells.filter(c=>c.biome===name).length+'</span>').join(''):
    ({Heat:'Blue → red · cold to hot',Moisture:'Ochre → blue · dry to wet',Elevation:'Dark → light · low to high',Drainage:'Dark → light · increasing upstream catchment'})[layer]
  for(const button of document.querySelectorAll('nav button'))button.setAttribute('aria-pressed',button.textContent===layer)
  inspect(selected)
}
function inspect(c){
  selected=c
  $('highlight').innerHTML=polygon(c,'')
  $('info').innerHTML='<small>HEX '+c.q+' / '+c.r+' &nbsp; · &nbsp; ID '+c.id+'</small><h2>'+c.biome+
    '</h2><p>Elevation '+Math.round(c.elevation)+' · Heat '+c.heat+'<br>Moisture '+c.moisture+' · Open zones '+c.zones.filter(z=>z.kind==='empty').length+' / '+c.space+
    (c.volcanic?' · Volcanic':'')+'<br>Liquids · '+Object.entries(c.liquids).map(([k,n])=>n+' '+k).join(' · ')+'<br>Catchment '+c.flow+(c.river?' · River':'')+'<br>Feature · '+(c.feature||'None')+'</p><small>DISCOVERIES · '+c.sites.length+'</small>'+
    c.sites.map(s=>'<article>'+s.type+'<br><small>'+s.category+' · '+s.roll+' / '+s.draws.join(' → ')+
      '<br>Quality '+s.quality+' · Amount '+s.amount+'</small></article>').join('')
}
function refresh(){
  const settings=Object.fromEntries(new FormData($('settings')))
  for(const key of ['sea','climate','wetness','relief'])settings[key]=Number(settings[key])
  planet=Aonica.generate(settings)
  selected=planet.cells.find(c=>c.biome==='Grasslands'&&c.river)||planet.cells.find(c=>c.biome!=='Ocean')
  $('stats').textContent=planet.width+' × '+planet.height+' · '+planet.cells.length+' hexes · '+planet.rivers.length+' river edges'
  draw()
}
$('map').onclick=e=>{if(e.target.dataset.cell)inspect(planet.cells[e.target.dataset.cell])}
$('layers').onclick=e=>{if(e.target.tagName==='BUTTON'){layer=e.target.textContent;draw()}}
$('settings').onsubmit=e=>{e.preventDefault();refresh()}
$('random').onclick=()=>{$('settings').elements.seed.value=Math.random().toString(36).slice(2,11);refresh()}
$('save').onclick=()=>{
  const link=document.createElement('a')
  link.download='Aonica-planet.json'
  link.href=URL.createObjectURL(new Blob([JSON.stringify(planet)],{type:'application/json'}))
  link.click()
  setTimeout(()=>URL.revokeObjectURL(link.href),1000)
}
refresh()
