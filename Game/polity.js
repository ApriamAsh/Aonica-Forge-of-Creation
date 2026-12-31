'use strict'
// Stable founding IDs 0–31 follow the Spirits roster. Additional patrons are appended
// in pairs for each of the same eight natures to preserve existing worlds.
const Polity=(()=>{
 const S=typeof module==='undefined'?Stores:require('./stores')
 const D=typeof module==='undefined'?Divinity:require('./divinity')
 const additions=["Eyla Rainweaver","Gann of the Tides","Ysra Deepstone","Toll of the Cairns","Mela Sunroot","Boro Mossback","Vara Ashbloom","Torren Emberwright","Ena Dawnwing","Osric of the Beacon","Sev of the Moths","Iri Duskweaver","Neris Spellglass","Fenn Runefinger","Rath of the Hush","Vale the Unbinder"]
 const titles=["Mother of the Delta","Keeper of the Last Crossing","Queen of Hidden Springs","Admiral of the Drowned","Lord of the Deep Veins","Mother of Citadels","Warden of the Long Road","Sovereign of the Black Soil","Lady of a Thousand Orchards","Father of the Horned Hosts","Mercy of the Living","Keeper of the Underforest","Master of the First Forge","Queen of Blades","Builder of the Sun Palace","Sovereign of Noon","Eye of the Horizon","Keeper of the Sun Archive","Witness of Treaties","Judge of the Golden Court","Sovereign of Secrets","Guardian of the Quiet Dead","Lord of the Long Night","Mistress of Echoes","Weaver of the Eight Currents","Maker of Doors","Mistress of Living Script","Navigator of Heaven","Breaker of Chains","Judge of False Shapes","Warden of the Sealed Gate","Keeper of Silence","Lady of the Monsoon","Judge of the Tidal Gates","Regent of the Mountain Halls","Keeper of the First Wall","Matron of the Thousand Seeds","Steward of the Green Roads","Dame of the Burning Fields","Lord of the Lava Forges","Herald of the Unsetting Sun","Guardian of the Daystar","Prince of the Starless Court","Keeper of Lost Names","Queen of the Glass Sea","Architect of Dreams","Sentinel of the Silent March","Breaker of False Oaths"]
 const offerings=["Fish","Wood","Clay","Salt","Stone","Clay","Wood","Grain","Fruit","Fodder","Medical herbs or mushrooms","Edible Mushrooms","Wood","Metal","Clay","Salt","Grain","Crude Oil","Dyes","Copper","Hides","Incense","Meat","Fish","Crystal","Fibres","Crude Tablets","Glass","Salt","Glass","Stone","Pottery","Grain","Fish","Stone","Clay","Fruit","Wood","Grain","Metal","Glass","Wood","Hides","Dyes","Crystal","Stone","Salt","Wood"]
 const natureIndex=i=>i<32?Math.floor(i/4):Math.floor((i-32)/2)
 const stages=['Local spirit','Awakened spirit','Consecrated spirit','Greater spirit','God']
 const spheres=['Development','Military','Culture','Research','Commerce']
 const emblems=['Amber','White','Cinder','Reed','Jade','Cobalt','Iron','Hollow','Ivory','River','Storm','Silver','Sun','Oak','Crimson','Flint']
 const houses=[['Masons','Guild','Builders'],['Guard','Lances','Watch'],['Choir','Keepers','Circle'],['Scholars','Scribes','Lanterns'],['Compact','Factors','Caravan']]
 // Each entry is a pair of opposing traits and the orders they modify.
 const traits=[
   [['Frontier Surveyors','Boundary Feuds','borders and claims','border claim'],['Furrow Masters','Shallow Furrows','fields and improvements','farm B_Field'],['Barn Raisers','Leaky Roofs','huts and storehouses','B_Hut B_Storehouse'],['Stonecutters','Blunt Picks','camp upgrades','Z_Upgrade']],
   [['Trail Watch','Noisy Patrols','scouting','scout'],['Village Watch','Unpopular Levy','militia recruitment','U_Militia'],['Border Wardens','Weak Forts','palisades','B_Palisade'],['Trackers','Poor Aim','hunting','hunt']],
   [['Sacred Masons','Divided Tithes','shrines and temples','B_Shrine B_Temple'],['Chant Leaders','Irregular Worship','worship','worship'],['Hosts','Solemn Vows','feasts','festival'],['Ritualists','Divided Doctrine','patron binding','bind']],
   [['Botanists','Withered Gardens','agriculture and irrigation','S05 C02'],['Excavators','Slow Adopters','early tools and excavation','S01 S06'],['Architects','Scattered Plans','districts','Z_District'],['Hydrologists','Dry Wells','wells and liquid works','B_Well Z_Expand']],
   [['Provisioners','Spoilage','preserving food','food'],['Timber Factors','Wasteful Axes','cutting timber','wood'],['Rope Makers','Loose Knots','twisting rope','make_rope'],['Arms Dealers','Poor Hafting','making spears','make_spear']]
 ]
 const temperaments=['Pragmatic','Ambitious','Traditional','Restless','Patient','Proud','Cautious','Devout']
 const sum=values=>values.reduce((a,b)=>a+b,0)
 function hash(text){
   let v=2166136261
   for(const c of text)v=Math.imul(v^c.codePointAt(0),16777619)
   return v>>>0
 }
 function council(s,name,nation){
   return spheres.map((sphere,i)=>{
     const roll=hash([s.settings.seed,name,nation,sphere].join('/'))
     const good=roll%4,bad=(good+1+(roll>>>6)%3)%4
     const title=emblems[(roll>>>9)%emblems.length]+' '+houses[i][(roll>>>14)%3]
     return {name:(title+' of '+name).slice(0,64),sphere:i,good,bad,mood:(roll>>>16)%temperaments.length,done:0,bonus:0}
   })
 }
 function mission(s,f){
   const style=(f.mood+Math.floor(s.turn/4))%4
   const pool=spheres[f.sphere],goal=request(s,f)
   const tasks=[
     'Spend '+goal+' '+pool+' dice',
     'Back '+goal+' orders with '+pool+' dice',
     'Commit '+pool+' dice in '+goal+' seasons',
     'Pair '+pool+' and Leadership dice on '+goal+' orders'
   ]
   const orders=s.orders.filter(o=>o.dice[f.sphere])
   const count=[sum(orders.map(o=>o.dice[f.sphere])),orders.length,Number(orders.length>0),orders.filter(o=>o.dice[5]).length][style]
   return {text:tasks[style],count}
 }
 function request(s,f){
   const year=Math.floor(s.turn/4)
   const style=(f.mood+year)%4
   return 2+(hash(f.sphere+'|'+year+'|'+s.settings.seed)+f.mood)%(style===0?4:2)
 }
 function modifiers(s,a){
   const action=a.split('_')[0]
   const out=[]
   for(const f of s.factions){
     for(const sign of [1,-1]){
       const trait=traits[f.sphere][sign===1?f.good:f.bad]
       if(trait[3].split(' ').some(x=>x===a||x===action))out.push({name:f.name,trait:trait[sign===1?0:1],value:sign*2})
     }
   }
   return out
 }
 function bonus(s,a){return sum(modifiers(s,a).map(m=>m.value))}
 function requestStep(s,f,count){
   const target=request(s,f),old=f.done
   f.done=Math.min(target,old+count)
   f.bonus=Number(old<target&&f.done===target)
   if(s.turn%4===3)f.done=0
   return f.bonus
 }
 function respond(s){
   for(const f of s.factions){
     if(requestStep(s,f,mission(s,f).count))s.log.push(f.name+' granted one extra '+spheres[f.sphere]+' die next season.')
   }
 }
 function rivalTurn(s,rival){
   // Rivals abstract local orders. A fulfilled mandate contributes to expansion.
   const i=hash(rival.name+s.turn)%5
   for(const f of rival.factions)if(requestStep(s,f,f.sphere===i?2:0))rival.progress++
 }
 function awaken(s,nature,patron,home){
   s.spirits[nature]={patron,home,stage:0,growth:0,favor:0,fulfilled:0,lastGift:-1,lastPrayer:-1,ask:null,wrath:0}
 }
 function initialize(s,K){
   if(s.aenima===undefined){
     s.aenima=0
     for(const k of Object.keys(s.progress))if(k.startsWith('miracle_'))delete s.progress[k]
   }
   s.factions??=council(s,s.towns[0]?.name||'First hearth',0)
   s.rivals.forEach((r,i)=>r.factions??=council(s,r.name,i+1))
   s.spirits??={}
   s.candidates??={}
   for(const n of K.natures){
     s.candidates[n]??=K.patrons.findIndex((_,i)=>K.natures[natureIndex(i)]===n)
     if(s.bound.includes(n)&&!s.spirits[n])awaken(s,n,n===s.nature?s.patron:s.candidates[n],s.towns[0]?.id??s.owned[0])
   }
 }
 function validate(s,K){
   if(!Number.isSafeInteger(s.aenima)||s.aenima<0)throw Error('Invalid Aenima balance')
   if(!Number.isInteger(s.patron)||!K.patrons[s.patron]||K.natures[natureIndex(s.patron)]!==s.nature)throw Error('Invalid patron')
   for(const nation of [s,...s.rivals]){
     const fs=nation.factions
     if(!Array.isArray(fs)||fs.length!==5||new Set(fs.map(f=>f.name.toLowerCase())).size!==5||fs.some((f,i)=>
        f.sphere!==i||!f.name.trim()||f.name.length>64||![f.good,f.bad,f.mood,f.done,f.bonus].every(x=>Number.isInteger(x)&&x>=0)||
        !traits[i][f.good]||!traits[i][f.bad]||f.good===f.bad||!temperaments[f.mood]||f.done>5||f.bonus>1))throw Error('Invalid council')
   }
   for(const n of K.natures){
     const a=s.spirits[n]
     const match=i=>Number.isInteger(i)&&!!K.patrons[i]&&K.natures[natureIndex(i)]===n
     if(!match(s.candidates[n])||!!a!==s.bound.includes(n))throw Error('Invalid attunement')
     if(a&&(!match(a.patron)||!s.owned.includes(a.home)||![a.stage,a.growth,a.favor,a.fulfilled,a.wrath].every(x=>Number.isInteger(x)&&x>=0)||
        a.stage>4||a.growth>80||a.favor>20||a.wrath>2||held(s,n)>a.favor))throw Error('Invalid spirit')
   }
 }
 function sites(s,K,a){
   const active=[],temples=[]
   for(const t of s.towns){
     const dry=K.liquidReport(s,t).dry
     for(const e of K.Z.buildings(t)){
       if(!['B_Shrine','B_Temple'].includes(e.job.id)||!e.job.workers||t.damage===e.at||dry.has(e.at))continue
       active.push(e.hex)
       if(e.job.id==='B_Temple')temples.push(e.hex)
     }
   }
   return {home:active.includes(a.home),count:new Set(active).size,temple:temples.length>0}
 }
 const rites={worship:['Worship',2,0],consecrate:['Consecrate',10,3],ascend:['Ascend',40,10],miracle:['Miracle',0,0],divine:['Divine power',10,5]}
 const miracleCost=2
 function aenima(s,except){
   const held=s.orders.filter(o=>o.a.startsWith('miracle_')&&o.a!=='miracle_'+except).length*miracleCost
   return {held,stock:s.aenima-held}
 }
 const power=verb=>verb==='miracle'||verb==='divine'
 function pending(s,n,verb){
   const code=verb+'_'+n
   const queued=s.orders.find(o=>o.a===code)
   if(queued)return queued.id
   const k=Object.keys(s.progress).find(k=>s.progress[k]&&k.startsWith(code+':'))
   return k===undefined?null:+k.split(':')[1]
 }
 function held(s,n,except){
   return Object.keys(rites).reduce((v,k)=>v+(k!==except&&rites[k][2]&&pending(s,n,k)!==null?rites[k][2]:0),0)
 }
 function abandon(s,n,verb){
   const id=pending(s,n,verb),code=verb+'_'+n
   if(s.end||id===null||!Object.hasOwn(rites,verb)||s.orders.some(o=>o.a===code))return false
   delete s.progress[code+':'+id]
   return true
 }
 function blocked(s,K,n,verb,id){
   const a=s.spirits[n]
   if(!a)return 'Bind this nature first'
   if(verb==='worship')return ''
   const need=rites[verb][2],free=a.favor-held(s,n,verb)
   const cost=free<need?'Needs '+need+' available favor':''
   if(power(verb)){
     const active=pending(s,n,verb)
     if(a.stage<(verb==='miracle'?1:4))return verb==='miracle'?'Awakens at 8 growth':'Requires godhood'
     if(a.wrath)return 'Blocked by wrath'
     if(verb==='divine'&&Math.floor(a.divine/4)===Math.floor(s.turn/4))return 'Returns next spring'
     if(verb==='miracle'&&a.miracle===s.turn)return 'Returns next season'
     if(active!==null&&active!==id)return 'Finish or cancel the existing project'
     if(!D.covers(s,K,a,s.towns.find(t=>t.id===id),true))return 'Choose a covered settlement'
     if(verb==='miracle'&&aenima(s,n).stock<miracleCost)return 'Needs '+miracleCost+' available Aenima'
     return cost
   }
   const places=sites(s,K,a)
   if(verb==='consecrate'){
     if(a.stage!==1||a.growth<24)return 'Needs an awakened spirit with 24 growth'
     if(!places.home)return 'Staff a shrine at the spirit’s home'
   }else{
     if(a.stage!==3||a.growth<80||a.fulfilled<3)return 'Needs a greater spirit, 80 growth and three fulfilled requests'
     if(!places.temple)return 'Staff a temple'
   }
   return cost
 }
 function complete(s,n,verb,repeats=1){
   const a=s.spirits[n]
   if(verb==='worship'){
     S.essence(s,'Aenima',repeats)
     a.favor=Math.min(20,a.favor+repeats)
     if(a.lastPrayer!==s.turn)a.growth=Math.min(80,a.growth+1)
     a.lastPrayer=s.turn
     if(a.ask?.accepted&&a.ask.prayers)a.ask.paid=Math.min(a.ask.amount,a.ask.paid+repeats)
   }else if(verb==='miracle')S.essence(s,'Aenima',-miracleCost)
   else{a.favor-=rites[verb][2];if(!power(verb)){a.stage++;a.advanced=s.turn}}
 }
 function gift(s,K,n,t,pledge=false){
   const a=s.spirits[n],item=offerings[a.patron],amount=pledge?a.ask?.amount:4
   // Allow common tribute while not all named commodities have production chains.
   const key=({Wood:'wood',Stone:'stone',Fibres:'fibre',Grain:'food',Fish:'food',Meat:'food'})[item]||'food'
   const keyStock=key==='food'?t.food-(s.orders.some(o=>o.a==='festival'&&o.id===t.id)?10:0):K.inventory(s,t)[key]
   const named=Object.keys(t.harvest).find(k=>k.toLowerCase()===item.toLowerCase()&&t.harvest[k]>=amount)
   return {stock:named?t.harvest:t,item:named||key,amount,ok:!s.end&&!!amount&&(named||keyStock>=amount)&&
     (pledge?a.ask.accepted&&!a.ask.prayers&&!a.ask.paid:a.lastGift!==s.turn)}
 }
 function offer(s,K,n,t,pledge=false){
   if(!s.towns.includes(t)||!s.spirits[n])return false
   const a=s.spirits[n],g=gift(s,K,n,t,pledge)
   if(!g.ok)return false
   g.stock[g.item]-=g.amount;K.Z.S.sync(t)
   if(pledge)a.ask.paid=g.amount
   else{S.essence(s,'Aenima',1);a.lastGift=s.turn;a.idle=0;a.growth=Math.min(80,a.growth+2)}
   return true
 }
 function endSeason(s,K){
   initialize(s,K)
   for(const n of s.bound){
     const a=s.spirits[n],p=sites(s,K,a)
     a.idle=a.lastGift===s.turn||a.lastPrayer===s.turn||a.advanced===s.turn?0:Math.min(2,(a.idle||0)+1)
     if(a.wrath)a.wrath--
     if(p.count)a.growth=Math.min(80,a.growth+1)
     if(s.turn%4===3&&a.ask?.accepted){
       if(a.ask.paid>=a.ask.amount){
         a.growth=Math.min(80,a.growth+4);a.favor=Math.min(20,a.favor+2);a.fulfilled++
         s.log.push(K.patrons[a.patron]+' rewarded a fulfilled promise.')
       }else{
         const reserve=held(s,n)
         a.favor=Math.max(reserve,a.favor-2);a.wrath=2
         s.log.push(K.patrons[a.patron]+' entered wrath for two seasons.')
       }
     }
     if(a.stage===0&&a.growth>=8)a.stage=1
     else if(a.advanced!==s.turn&&a.stage===2&&a.growth>=48&&p.count>=2&&a.fulfilled>=2)a.stage=3
     if(a.stage>0&&s.turn%4===3){
       const prayers=!!a.ask&&!a.ask.prayers
       a.ask={prayers,amount:(prayers?3:8)*(a.stage===4?2:1),paid:0,accepted:false}
     }
   }
 }
 const manaBonus=a=>a&&!a.wrath?[0,1,2,3,5][a.stage]:0
 return {D,aenima,miracleCost,power,held,pending,abandon,spheres,traits,temperaments,request,mission,respond,rivalTurn,modifiers,bonus,initialize,validate,
   additions,titles,offerings,natureIndex,stages,rites,blocked,complete,offer,gift,sites,endSeason,awaken,manaBonus}
})()
if(typeof module!=='undefined')module.exports=Polity
