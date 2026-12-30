const test=require("node:test");
const assert=require("node:assert/strict");
const fs=require("node:fs");
const path=require("node:path");
const vm=require("node:vm");
const manifest=require("../data/character_names.json");
const Naming=require("../country-naming.js");

test("every origin has large original fantasy pools for countries, cities, towns, and castles",()=>{
  for(const [origin,relativePath] of Object.entries(manifest.shards)){
    const shard=JSON.parse(fs.readFileSync(path.join(__dirname,"..",relativePath),"utf8"));
    for(const type of ["country_name","city_name","town_name","castle_name"]){
      const entries=shard.entries.filter(entry=>entry.type===type&&entry.origin===origin);
      const minimum={country_name:50,city_name:45,town_name:60,castle_name:40}[type];
      assert.ok(entries.length>=minimum,origin+" "+type+" has "+entries.length);
      assert.equal(new Set(entries.map(entry=>entry.name)).size,entries.length,origin+" "+type+" contains duplicate names");
      assert.ok(entries.every(entry=>entry.attestation_status==="constructed_original_fantasy"),origin+" "+type+" must be marked as invented");
      assert.ok(entries.every(entry=>entry.source_id==="original_fantasy_names"),origin+" "+type+" must use original fantasy attribution");
    }
  }
});

test("the previous historical-polity country names are no longer present in the country pool",()=>{
  for(const relativePath of Object.values(manifest.shards)){
    const shard=JSON.parse(fs.readFileSync(path.join(__dirname,"..",relativePath),"utf8"));
    const countries=shard.entries.filter(entry=>entry.type==="country_name");
    assert.ok(countries.length>=50);
    assert.ok(countries.every(entry=>entry.name_subtype==="original_fantasy_place"));
    assert.ok(countries.every(entry=>!/^(Empire|Kingdom|Dynasty|Imperium) of /i.test(entry.name)));
  }
});

test("personal name pools remain intact alongside fantasy place pools",()=>{
  for(const [origin,relativePath] of Object.entries(manifest.shards)){
    const shard=JSON.parse(fs.readFileSync(path.join(__dirname,"..",relativePath),"utf8"));
    assert.equal(shard.counts.first_name,1000,origin+" first names changed");
    assert.equal(shard.counts.last_name,manifest.counts_by_origin[origin].last_name,origin+" surname count changed");
  }
});

test("the character-name loader exposes male and female pools with unisex names shared by both",async()=>{
  const loaderSource=fs.readFileSync(path.join(__dirname,"..","character-names.js"),"utf8");
  const browserWindow={};
  const mockFetch=async url=>{
    if(url==="data/character_names.json")return {ok:true,json:async()=>manifest};
    const match=Object.entries(manifest.shards).find(([,relativePath])=>relativePath===url);
    assert.ok(match,"unexpected character-name shard request: "+url);
    const shard=JSON.parse(fs.readFileSync(path.join(__dirname,"..",match[1]),"utf8"));
    return {ok:true,json:async()=>shard};
  };
  vm.runInNewContext(loaderSource,{window:browserWindow,fetch:mockFetch},{filename:"character-names.js"});
  const loaded=await browserWindow.GameCharacterNameDataReady;
  for(const [origin,relativePath] of Object.entries(manifest.shards)){
    const shard=JSON.parse(fs.readFileSync(path.join(__dirname,"..",relativePath),"utf8"));
    const firstEntries=shard.entries.filter(entry=>entry.type==="first_name");
    const expectedMale=[...new Set(firstEntries.filter(entry=>entry.gender==="b"||entry.gender==="e").map(entry=>entry.name))];
    const expectedFemale=[...new Set(firstEntries.filter(entry=>entry.gender==="g"||entry.gender==="e").map(entry=>entry.name))];
    const pool=loaded[origin];
    assert.ok(pool,"missing loaded name pool for "+origin);
    assert.equal(pool.firstNames.length,new Set(firstEntries.map(entry=>entry.name)).size);
    assert.deepEqual(Array.from(pool.maleFirstNames).sort(),expectedMale.sort(),origin+" male pool does not match its gender tags");
    assert.deepEqual(Array.from(pool.femaleFirstNames).sort(),expectedFemale.sort(),origin+" female pool does not match its gender tags");
    assert.ok(pool.maleFirstNames.length>0&&pool.femaleFirstNames.length>0,origin+" needs both gender pools");
    assert.ok(firstEntries.filter(entry=>entry.gender==="e").every(entry=>
      pool.maleFirstNames.includes(entry.name)&&pool.femaleFirstNames.includes(entry.name)));
    assert.ok(firstEntries.filter(entry=>!entry.gender).every(entry=>
      !pool.maleFirstNames.includes(entry.name)&&!pool.femaleFirstNames.includes(entry.name)));
  }
});

test("country political titles are driven by both population and territory size",()=>{
  const countries=Array.from({length:10},(_,i)=>({
    id:"country-"+i,origin:"Roman / Latin",name:"Realm"+i,territoryIds:Array(100).fill("tile"),
    population:{total:100000}
  }));
  countries[0].territoryIds=Array(20).fill("tile");countries[0].population.total=20000;
  countries[8].territoryIds=Array(180).fill("tile");countries[8].population.total=180000;
  countries[9].territoryIds=Array(260).fill("tile");countries[9].population.total=260000;
  Naming.assignPoliticalTitles(countries,1000000,1000);
  assert.equal(countries[9].polityTier,7);
  assert.equal(countries[9].polityTitle,"Imperium");
  assert.equal(countries[8].polityTier,6);
  assert.equal(countries[8].polityTitle,"Empire");
  assert.equal(countries[0].polityTier,0);
  assert.equal(Naming.formatCountryName(countries[9]),"Realm9 Imperium");
});

test("an oversized but sparsely populated country does not automatically become an Empire",()=>{
  const countries=Array.from({length:10},(_,i)=>({
    id:"realm-"+i,origin:"Old English",name:"March"+i,
    territoryIds:Array(100).fill("tile"),population:{total:100000}
  }));
  countries[9].territoryIds=Array(500).fill("tile");
  countries[9].population.total=1000;
  Naming.assignPoliticalTitles(countries,901000,1400);
  assert.ok(countries[9].polityTier<6);
});

test("settlement name selection is deterministic and never repeats within one selected pool",()=>{
  const pool=["A","B","C","D","E","F","G"];
  const first=Naming.selectNames(pool,5,"country-1|cities");
  const second=Naming.selectNames(pool,5,"country-1|cities");
  assert.deepEqual(first,second);
  assert.equal(new Set(first).size,5);
  assert.notDeepEqual(first,Naming.selectNames(pool,5,"country-2|cities"));
});
