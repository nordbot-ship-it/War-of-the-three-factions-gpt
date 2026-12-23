/* Loads the committed origin-specific name shards before character generation. */
window.GameCharacterNameDataReady=(async()=>{
  const manifestResponse=await fetch("data/character_names.json",{cache:"no-cache"});
  if(!manifestResponse.ok)throw new Error("Name manifest request failed ("+manifestResponse.status+").");
  const manifest=await manifestResponse.json();
  const loaded=await Promise.all(Object.entries(manifest.shards||{}).map(async([origin,path])=>{
    const response=await fetch(path,{cache:"no-cache"});
    if(!response.ok)throw new Error("Name shard request failed for "+origin+" ("+response.status+").");
    const shard=await response.json(),entries=Array.isArray(shard.entries)?shard.entries:[];
    const firstNames=[...new Set(entries.filter(e=>e.type==="first_name"&&typeof e.name==="string"&&e.name.trim()).map(e=>e.name.trim()))];
    const lastNames=[...new Set(entries.filter(e=>e.type==="last_name"&&typeof e.name==="string"&&e.name.trim()).map(e=>e.name.trim()))];
    if(!firstNames.length||!lastNames.length)throw new Error("Name shard is missing first or last names: "+origin);
    return [origin,{firstNames,lastNames}];
  }));
  window.GameCharacterNameData=Object.freeze(Object.fromEntries(loaded));
  return window.GameCharacterNameData;
})().catch(error=>{window.GameCharacterNameLoadError=error;throw error;});
