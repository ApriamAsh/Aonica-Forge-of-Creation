'use strict'
// A founding Blood travels with the people. The local terrain decides which traits apply.
const Blood=(()=>{
const traits={
 scaled:{name:'Scaled Skin',why:'Hot weather reduces water use by 20%. Winter fuel rises 20%.',water:c=>c.heat>=70?.8:1,fuel:()=>1.2},
 fur:{name:'Thick Fur',why:'Winter fuel falls 30%. Hot weather raises water use 25%.',water:c=>c.heat>=70?1.25:1,fuel:()=>.7},
 desert:{name:'Desert Adapted',why:'Hot deserts reduce water use by 30%. Cold weather raises fuel use 25%.',water:c=>c.biome==='Hot Desert'?.7:1,fuel:c=>c.heat<=30?1.25:1},
 ember:{name:'Ember Veins',why:'On volcanic ground a pop needs 0.25 lava instead of drinking water. Winter fuel rises 25% elsewhere.',water:c=>c.volcanic?0:1,lava:c=>c.volcanic?.25:0,fuel:c=>c.volcanic?1:1.25},
 kiln:{name:'Basalt Marrow',why:'On volcanic ground winter fuel falls 50%.',fuel:c=>c.volcanic?.5:1},
 dew:{name:'Dew Catchers',why:'Dry uplands halve water demand. Wetlands raise it by 25%.',water:c=>c.upland?.5:c.biome==='Wetlands'?1.25:1},
 brine:{name:'Salt Glands',why:'Coasts need 0.25 water and 0.5 brine per pop. Inland demand rises by 20%.',water:c=>c.coast?.25:1.2,brine:c=>c.coast?.5:0},
 mist:{name:'Mist Lungs',why:'Wetlands and rainforests meet drinking needs. Dry ground doubles water demand.',water:c=>/Wetlands|Rainforest/.test(c.biome)?0:c.moisture<35?2:1},
 ley:{name:'Luminous Blood',why:'Each pop needs 0.5 water and 0.25 arcana.',water:()=>.5,arcana:()=>.25},
 root:{name:'Deep Roots',why:'Freshwater hexes halve drinking demand. Winter fuel rises by 10%.',water:c=>c.fresh?.5:1,fuel:()=>1.1}
}
const peoples={
 plain:['Unadapted',[],()=>false],
 ember:['Cinderborn',['ember','kiln'],c=>c.volcanic],
 dry:['Dune walkers',['desert','scaled'],c=>c.biome==='Hot Desert'],
 ridge:['Highland folk',['dew'],c=>c.upland],
 ley:['Leybound',['ley'],c=>c.liquids.arcana>=2],
 salt:['Tideborn',['brine'],c=>c.coast],
 mire:['Reed kin',['mist'],c=>c.biome==='Wetlands'],
 grove:['Spring keepers',['root'],c=>c.fresh],
 fur:['Frost kin',['fur'],c=>c.heat<=30],
 scaled:['Sun kin',['scaled'],c=>c.heat>=70]
}
const crops={
 vegetables:{name:'Root vegetables',needs:{water:1},food:5,family:'vegetables'},
 fruit:{name:'Orchard fruit',needs:{water:2},food:6,family:'fruit'},
 nuts:{name:'Nut grove',needs:{water:1},food:4,family:'nuts'},
 grain:{name:'Grain',needs:{water:2},food:6},
 millet:{name:'Dryland millet',needs:{water:1},food:4},
 rice:{name:'Paddy rice',needs:{water:3},food:9},
 ash:{name:'Embergrain',needs:{lava:1},food:7,where:c=>c.volcanic},
 star:{name:'Starbloom',needs:{arcana:1},food:8},
 kelp:{name:'Salt reed',needs:{brine:1},food:5,where:c=>c.coast}
}
const keys=id=>peoples[id][1]
const alignment={scaled:'Fire',fur:'Dark',desert:'Light',ember:'Fire',kiln:'Earth',dew:'Water',brine:'Water',mist:'Anarcana',ley:'Arcana',root:'Life'}
const affinities=id=>keys(id).map(k=>alignment[k])
function effects(id){return keys(id).map(k=>traits[k].name+' · '+traits[k].why+' +1 '+alignment[k]+' mana per season and +2 capacity.').join(' ')||'One water level per pop. No climate modifiers.'}
const round=n=>Math.round(n*100)/100
function multiplier(s,c,kind){
 return round(keys(s.blood).reduce((v,key)=>v*(traits[key][kind]?.(c)??1),1))
}
function rates(s,c){
 const out={water:multiplier(s,c,'water')}
 for(const key of keys(s.blood))for(const type of ['lava','arcana','brine'])if(traits[key][type])out[type]=traits[key][type](c)
 return out
}
function fuel(s,t,housing=t.pop){
 const exposed=Math.max(0,t.pop-housing)
 return Math.ceil(2*(t.pop+2*exposed)*multiplier(s,t.climate[t.id],'fuel')-1e-8)
}
function climate(c){
 const {liquids,heat,moisture,biome,volcanic,coast,upland,fresh}=c
 return {liquids,heat,moisture,biome,volcanic,coast,upland,fresh}
}
function tags(c){return [c.volcanic?'Volcanic':'',c.coast?'Coast':'',c.upland?'Dry upland':'',c.heat>=70?'Hot':c.heat<=30?'Cold':''].filter(Boolean).join(' · ')}
function cropAllowed(c,key){return Object.hasOwn(crops,key)&&(!crops[key].where||crops[key].where(c))}
return {affinities,traits,peoples,crops,effects,rates,round,multiplier,fuel,climate,tags,cropAllowed}
})()
if(typeof module!=='undefined')module.exports=Blood
