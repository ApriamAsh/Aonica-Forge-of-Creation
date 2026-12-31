'use strict'
const Aonica = (() => {
const data = typeof module === 'undefined' ? tables : require('./tables.js')
const sizes = {Small:[64,40], Standard:[96,60], Large:[144,90]}
const version = 1
const wrap = (v,w) => (v%w+w)%w
const score = v => Math.max(0,Math.min(100,Math.round(v)))
const pick = (row,d) => row.find(([end])=>d<=end)[1]

function biome(h,m,e,mountain,fresh) {
  if(h<=8) return 'Glacier'
  if(mountain) return 'Mountains'
  if(h<=20) return 'Tundra'
  if(e<=25 && m>=70 && fresh) return 'Wetlands'
  if(m<20) return h>=70?'Hot Desert':'Cold Desert'
  if(h>=70) return m<50?'Savannah':m<75?'Tropical Seasonal Jungle':'Tropical Jungle'
  if(m<40) return 'Steppes'
  if(h<=40) return 'Taiga'
  return m<60?'Grasslands':m<80?'Temperate Deciduous Forest':'Temperate Rainforest'
}

// Integer mixing keeps each draw independent of visit order.
function mix(x) {
  x=Math.imul(x^(x>>>16),0x7feb352d)
  x=Math.imul(x^(x>>>15),0x846ca68b)
  return (x^(x>>>16))>>>0
}
function deposits(id,terrain,random) {
  const die=(slot,purpose,n=100,retry=0)=>1+Math.floor(n*random(id,slot,purpose,retry))
  const sites=Array.from({length:die(0,1,6)},(_,slot)=>{
    const roll=die(slot,2), category=pick(data.categories[terrain],roll)
    const draws=[]
    do { draws.push(die(slot,3,100,draws.length)) }
    while(category==='Crops' && draws.at(-1)===90)
    return {slot,roll,category,draws,type:pick(data.types[category],draws.at(-1)),
      quality:die(slot,4),amount:die(slot,5,10)}
  })
  const featureRoll=die(0,6)
  const feature=featureRoll>35?null:data.features[terrain][featureRoll<=20?0:1]
  const zones=Array.from({length:12},(_,i)=>i<sites.length?{kind:'deposit',name:sites[i].type}:
    i===sites.length&&feature?{kind:'landmark',name:feature}:{kind:'empty',name:'Open land'})
  return {sites,featureRoll,feature,space:zones.length,zones}
}

// Renewable capacity, measured in pop equivalents. Salt water does not count.
function waterLevel(c){
  if(c.biome==='Ocean')return 0
  if(c.biome==='Lake')return 10
  const springs=c.sites.some(site=>['Freshwater','Aquifers','Hot Springs'].includes(site.type))
  const catchment=/Oasis|Watering Hole|Monsoon Basin/.test(c.feature||'')
  const rain=Math.floor(c.moisture/12)
  const terrain=c.volcanic?-3:c.biome==='Wetlands'?2:/Desert|Glacier/.test(c.biome)?-1:0
  return Math.min(10,Math.max(0,rain+terrain+(c.fresh?4:0)+(springs?3:0)+(catchment?3:0)))
}
const liquidTypes=['water','lava','arcana','brine','oil','sap','acid']
function source(site){
 if(site.category==='Water')return site.type==='Saltwater'?'brine':'water'
 if(site.category==='Liquids'){
   if(site.type==='Lava Spring')return 'lava'
   if(site.type==='Crude Oil')return 'oil'
   if(site.type==='Sap Pool')return 'sap'
   if(['Acid Pool','Deathwater','Noxus','Blackwater'].includes(site.type))return 'acid'
   return 'arcana'
 }
 if(site.type==='Arcana Crystal'||site.category==='Anomaly')return 'arcana'
}
function supply(c,random){
 const levels={water:waterLevel(c)}
 if(c.volcanic)levels.lava=3+Math.floor(random(c.id,21,2)*4)
 if(c.coast||c.biome==='Ocean')levels.brine=5
 if(random(c.id,21,3)<.18)levels.arcana=1
 for(const site of c.sites){
   const kind=source(site)
   if(!kind)continue
   site.liquid=kind
   if(kind!=='water')levels[kind]=(levels[kind]||0)+1+Math.floor(site.amount/4)
 }
 return levels
}
function generate({seed='Shanixheim',size='Small',sea=60,relief=15,climate=0,wetness=0}={}) {
  if(!Object.hasOwn(sizes,size)||![45,60,75].includes(sea)||![8,15,25].includes(relief)
    ||![-12,0,12].includes(climate)||![-15,0,15].includes(wetness)) throw Error('Invalid planet settings')
  seed=String(seed)
  const [width,height]=sizes[size], count=width*height
  let key=version
  for(const ch of seed) key=mix(key^ch.codePointAt(0))
  function random(a,b,c,d=0) {
    return mix(mix(mix(mix(key^a)^b)^c)^d)/4294967296
  }
  const fade=t=>t*t*(3-2*t)
  const lerp=(a,b,t)=>a+(b-a)*t
  function noise(q,r,scale,layer) {
    const cols=Math.round(width/scale)
    const x=(q+r/2)*cols/width, y=r*Math.sqrt(.75)/scale
    const i=Math.floor(x), j=Math.floor(y)
    const sample=(a,b)=>random(wrap(a,cols),b,layer)
    const row=b=>lerp(sample(i,b),sample(i+1,b),fade(x-i))
    return lerp(row(j),row(j+1),fade(y-j))
  }
  const at=(q,r)=>r*width+wrap(q,width)
  const cells=Array.from({length:count},(_,id)=>{
    const q=id%width,r=Math.floor(id/width)
    const neighbors=[[1,0],[1,-1],[0,-1],[-1,0],[-1,1],[0,1]]
      .map(([x,y])=>at(q+x,r+y)).filter(n=>n>=0&&n<count)
    const raw=.6*noise(q,r,32,11)+.3*noise(q,r,12,12)+.1*noise(q,r,4,13)
    return {id,q,r,neighbors,raw,flow:1,outlet:null,pops:[],soldiers:[]}
  })
  const ranked=cells.slice().sort((a,b)=>a.raw-b.raw||a.id-b.id)
  const cutoff=Math.round(count*sea/100), low=ranked[cutoff].raw, high=ranked.at(-1).raw
  const ridge=count-Math.round((count-cutoff)*relief/100)
  ranked.forEach((c,i)=>{
    c.elevation=i<cutoff?0:100*(c.raw-low)/(high-low)
    c.mountain=i>=ridge
    if(i<cutoff) { c.biome='Ocean'; c.flow=0 }
  })

  // Priority flood from the sea. First entry fixes the lowest reachable spill level.
  const heap=[], order=[]
  const before=(a,b)=>a.surface<b.surface || (a.surface===b.surface && a.id<b.id)
  function push(c) {
    let i=heap.length
    while(i>0) {
      const p=(i-1)>>1
      if(!before(c,heap[p])) break
      heap[i]=heap[p]; i=p
    }
    heap[i]=c
  }
  function pop() {
    const top=heap[0],last=heap.pop()
    if(heap.length) {
      let i=0
      while(2*i+1<heap.length) {
        let j=2*i+1
        if(heap[j+1]&&before(heap[j+1],heap[j])) j++
        if(!before(heap[j],last)) break
        heap[i]=heap[j]; i=j
      }
      heap[i]=last
    }
    return top
  }
  for(const c of ranked.slice(0,cutoff)) {c.surface=-1; push(c)}
  while(heap.length) {
    const c=pop()
    order.push(c)
    for(const id of c.neighbors) {
      const n=cells[id]
      if(n.surface!==undefined) continue
      n.surface=Math.max(n.elevation,c.surface)
      n.outlet=c.id
      if(n.surface>n.elevation) { n.biome='Lake'; n.flow=0 }
      push(n)
    }
  }
  const rivers=[]
  for(const c of order.reverse()) {
    if(c.outlet===null) continue
    const dest=cells[c.outlet]
    dest.flow+=c.flow
    if(c.flow>=18 && c.biome!=='Lake') {
      c.river=dest.river=true
      rivers.push([Math.min(c.id,dest.id),Math.max(c.id,dest.id)])
    }
  }
  const queue=cells.filter(c=>c.biome)
  for(const c of queue) c.distance=0
  for(const c of queue) for(const id of c.neighbors) {
    const n=cells[id]
    if(n.distance===undefined) { n.distance=c.distance+1; queue.push(n) }
  }
  for(const c of cells) {
    const {q,r,elevation:e}=c
    c.heat=score(95-85*Math.abs(2*r/(height-1)-1)-.3*e+climate+16*noise(q,r,7,14)-8)
    c.mountain=c.mountain&&!c.biome&&c.heat>8
  }
  for(const c of cells) {
    const {q,r}=c
    const peak=dx=>cells[at(q+dx,r)].mountain
    const wind=(peak(1)?10:0)-([1,2,3].some(d=>peak(-d))?20:0)
    c.moisture=score(75-4*c.distance+wetness+16*noise(q,r,7,15)-8+wind+(c.river?15:0))
    c.fresh=!!c.river||c.neighbors.some(n=>cells[n].biome==='Lake')
    c.biome??=biome(c.heat,c.moisture,c.elevation,c.mountain,c.fresh)
    Object.assign(c,deposits(c.id,c.biome,random))
    // Overlays use a separate deterministic roll. No terrain or resource draws change.
    const land=!['Ocean','Lake','Glacier','Mountains'].includes(c.biome)
    c.coast=land&&c.neighbors.some(n=>cells[n].biome==='Ocean')
    c.upland=land&&c.elevation>=35&&c.moisture<50
    c.volcanic=land&&(c.sites.some(x=>x.type==='Lava Spring')||
      c.neighbors.some(n=>cells[n].mountain)&&random(c.id,21,1)<.23)
    c.liquids=supply(c,random)
    delete c.raw
  }
  return {version,settings:{seed,size,sea,relief,climate,wetness},width,height,cells,rivers}
}
return {generate,liquidTypes,biome,deposits,sizes,pick}
})()
if(typeof module!=='undefined') module.exports=Aonica
