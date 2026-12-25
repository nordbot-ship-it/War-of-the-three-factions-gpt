(function(root,factory){
  const api=factory();
  if(typeof module!=="undefined"&&module.exports)module.exports=api;
  root.GameCountryNaming=api;
})(typeof globalThis!=="undefined"?globalThis:this,function(){
  "use strict";
  const TITLE_STYLES=Object.freeze({
    "Japanese":["Clan","Domain","March","Principality","Duchy","Kingdom","Shogunate","Dynasty"],
    "Korean":["House","Province","March","Principality","Grand Duchy","Kingdom","Empire","Dynasty"],
    "Old English":["Hold","March","Barony","Earldom","Duchy","Kingdom","High Kingdom","Empire"],
    "Old German":["Mark","March","Barony","Grafschaft","Duchy","Kingdom","Empire","Imperium"],
    "Italian":["Signoria","March","Barony","Principality","Duchy","Kingdom","Empire","Imperium"],
    "Roman / Latin":["Provincia","March","Civitas","Principate","Duchy","Regnum","Empire","Imperium"],
    "Old Greek":["Polity","March","Polis","Archonate","Principality","Hegemony","Empire","Imperium"],
    "Russian":["Knyazate","March","Principality","Voivodeship","Grand Duchy","Tsardom","Empire","Imperium"]
  });
  const DEFAULT_TITLES=Object.freeze(["Hold","March","Barony","Principality","Duchy","Kingdom","Empire","Imperium"]);
  const EMBLEM_PALETTE=Object.freeze([
    {fill:"#647d78",inner:"#263c3a"},
    {fill:"#7793aa",inner:"#293f54"},
    {fill:"#8b9270",inner:"#454a2c"},
    {fill:"#9c805d",inner:"#4f3827"},
    {fill:"#a68c54",inner:"#51401e"},
    {fill:"#b57b48",inner:"#57351e"},
    {fill:"#b45e53",inner:"#572823"},
    {fill:"#9570b8",inner:"#392450"}
  ]);
  function hashString(value){
    const source=String(value??"");let hash=2166136261;
    for(let i=0;i<source.length;i++){hash^=source.charCodeAt(i);hash=Math.imul(hash,16777619);}
    return hash>>>0;
  }
  function selectNames(pool,count,key="fantasy-place"){
    const names=[...new Set((Array.isArray(pool)?pool:[]).map(name=>String(name??"").trim()).filter(Boolean))];
    const limit=Math.max(0,Math.min(names.length,Math.floor(Number(count)||0)));
    return names.map((name,index)=>({name,score:hashString(String(key)+"|"+index+"|"+name)}))
      .sort((a,b)=>a.score-b.score||a.name.localeCompare(b.name))
      .slice(0,limit).map(entry=>entry.name);
  }
  function assignPoliticalTitles(countries,totalPopulation,totalTerritories){
    if(!Array.isArray(countries)||!countries.length)return [];
    const count=countries.length;
    const averagePopulation=Math.max(1,(Number(totalPopulation)||0)/count);
    const averageTerritories=Math.max(1,(Number(totalTerritories)||0)/count);
    const rows=countries.map((country,index)=>{
      const territories=Math.max(1,Number(country?.territoryIds?.length)||Number(country?.territoryCount)||1);
      const population=Math.max(1,Number(country?.population?.total)||0);
      const territoryRatio=territories/averageTerritories;
      const populationRatio=population/averagePopulation;
      const score=Math.sqrt(territoryRatio*populationRatio);
      return {country,index,territories,population,territoryRatio,populationRatio,score,minRatio:Math.min(territoryRatio,populationRatio)};
    }).sort((a,b)=>a.score-b.score||a.territoryRatio-b.territoryRatio||a.populationRatio-b.populationRatio||String(a.country.id||a.index).localeCompare(String(b.country.id||b.index)));
    const boundaries=[.10,.24,.40,.56,.70,.82,.93];
    rows.forEach((row,rank)=>{
      const percentile=count===1?1:rank/(count-1);
      let tier=boundaries.findIndex(boundary=>percentile<boundary);
      if(tier<0)tier=7;
      // Large territory alone or high population alone is not enough for an
      // imperial designation: both must be meaningfully above the world mean.
      if(tier>=7&&row.minRatio<1.7)tier=6;
      if(tier>=6&&row.minRatio<1.25)tier=5;
      if(tier>=5&&row.minRatio<.95)tier=4;
      if(tier>=4&&row.minRatio<.65)tier=3;
      const origin=String(row.country.origin||"");
      const title=(TITLE_STYLES[origin]||DEFAULT_TITLES)[tier]||DEFAULT_TITLES[tier];
      row.country.polityTier=tier;
      row.country.polityTitle=title;
      row.country.polityScale=Number(row.score.toFixed(3));
      row.country.populationScale=Number(row.populationRatio.toFixed(3));
      row.country.territoryScale=Number(row.territoryRatio.toFixed(3));
      row.country.displayName=String(row.country.name||"Unnamed")+(title?" "+title:"");
      row.country.polityTitleVersion=1;
    });
    return countries;
  }
  function formatCountryName(country){
    if(!country)return "Unnamed Country";
    return country.displayName||String(country.name||"Unnamed Country")+(country.polityTitle?" "+country.polityTitle:"");
  }
  function emblemPalette(tier){
    const index=Math.max(0,Math.min(EMBLEM_PALETTE.length-1,Math.floor(Number(tier)||0)));
    return {...EMBLEM_PALETTE[index]};
  }
  return Object.freeze({TITLE_STYLES,DEFAULT_TITLES,EMBLEM_PALETTE,selectNames,assignPoliticalTitles,formatCountryName,emblemPalette});
});
