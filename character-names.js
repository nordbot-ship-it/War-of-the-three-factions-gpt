/* Loads the committed origin-specific name shards before character generation. */
window.GameCharacterNameDataReady=(async()=>{
  const manifestResponse=await fetch("data/character_names.json",{cache:"no-cache"});
  if(!manifestResponse.ok)throw new Error("Name manifest request failed ("+manifestResponse.status+").");
  const manifest=await manifestResponse.json();
  const loaded=await Promise.all(Object.entries(manifest.shards||{}).map(async([origin,path])=>{
    const response=await fetch(path,{cache:"no-cache"});
    if(!response.ok)throw new Error("Name shard request failed for "+origin+" ("+response.status+").");
    const shard=await response.json(),entries=Array.isArray(shard.entries)?shard.entries:[];
    const firstNameEntries=entries.filter(e=>e.type==="first_name"&&typeof e.name==="string"&&e.name.trim());
    const uniqueNames=items=>[...new Set(items.map(e=>e.name.trim()))];
    const firstNames=uniqueNames(firstNameEntries);
    const maleFirstNames=uniqueNames(firstNameEntries.filter(e=>e.gender==="b"||e.gender==="e"));
    const femaleFirstNames=uniqueNames(firstNameEntries.filter(e=>e.gender==="g"||e.gender==="e"));
    const lastNames=uniqueNames(entries.filter(e=>e.type==="last_name"&&typeof e.name==="string"&&e.name.trim()));
    if(!firstNames.length||!lastNames.length)throw new Error("Name shard is missing first or last names: "+origin);
    if(!maleFirstNames.length||!femaleFirstNames.length)throw new Error("Name shard is missing gender-compatible first names: "+origin);
    return [origin,{firstNames,maleFirstNames,femaleFirstNames,lastNames}];
  }));
  window.GameCharacterNameData=Object.freeze(Object.fromEntries(loaded));
  return window.GameCharacterNameData;
})().catch(error=>{window.GameCharacterNameLoadError=error;throw error;});
