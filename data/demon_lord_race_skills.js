/* Canonical Demon Lord race skill catalogue.
 * This file deliberately stays independent from Adventurer class progression.
 */
(function(root){
  "use strict";
  const ranks=["E","D","C","B","A","S"];
  const rankIndex={E:0,D:1,C:2,B:3,A:4,S:5};
  const tierNames=["D","C","B","A","S"];
  const aliases={
    "demon lord":"human","base":"human","generic":"human","default":"human",
    human:"human",oni:"oni",demonic:"demonic",elf:"elf",dwarf:"dwarf",slime:"slime",
    beast:"beast",fairy:"fairy",vampiric:"vampiric",dragon:"dragon",
    "fallen angel":"fallen_angel",fallen_angel:"fallen_angel","fallen-angel":"fallen_angel"
  };
  function canonicalRace(raw){
    const key=String(raw||"human").trim().toLowerCase().replace(/[-\s]+/g,"_");
    const stripped=key.replace(/^demon_lord_/,"");
    return aliases[key]||aliases[stripped]||"human";
  }
  const specs={
    human:{
      physical:[
        ["Sovereign's Verdict","physical","rended"],["Royal Guard Severance","physical","weakened"],
        ["Bannerbreaker Lunge","ranged","marked"],["Warlord's Crosscut","physical","bleeding"],
        ["Iron Edict","physical","suppressed"],["Battlefield Reversal","physical","disoriented"],
        ["Crownfall Cleave","physical","crippled"],["King's Execution","physical","rended"],
        ["Legion Splitter","ranged","bleeding"],["Unbroken March","physical","inspired"]
      ],
      magical:[
        ["Commander's Resolve","buff","inspired"],["Sovereign Ward","shield","fortified"],
        ["King's Reprieve","heal","regenerating"],["Banner of Dawn","buff","hastened"],
        ["Edict of Silence","control","silenced"],["King's Burden","debuff","weakened"],
        ["Imperial Chains","control","rooted"],["Royal Judgement","damage","marked"],
        ["Oath of Restoration","heal","cleansed"],["Dominion Field","control","suppressed"]
      ]
    },
    oni:{
      physical:[
        ["Ogre-Soul Hammerfist","physical","rended"],["Crimson Horn Impaler","physical","bleeding"],
        ["Demon Drum Rupture","physical","stunned"],["Mountain-Breaking Shoulder","physical","crippled"],
        ["Iron Club Cataclysm","physical","weakened"],["Blood-Moon Headlong Charge","physical","marked"],
        ["Eightfold Ogre Cleaver","physical","rended"],["Thunder Oni Drop","physical","stunned"],
        ["Red Oni War Cry","physical","fearful"],["Titan's Last Laugh","physical","fracture"],
        ["Kanabo Meteor","ranged","burning"],["Dread-Horn Pursuit","physical","bleeding"]
      ],
      magical:[
        ["Yokai Furnace","damage","burning"],["Demon Ale Frenzy","buff","inspired"],
        ["Onihide Regeneration","heal","regenerating"],["Red Gate Curse","debuff","cursed"],
        ["Thunder-Skin Mantle","shield","fortified"],["Hundred-Ogre Roar","control","fearful"],
        ["Ashen Oni Brand","damage","burning"],["Soul-Sake Revival","heal","cleansed"]
      ]
    },
    demonic:{
      physical:[
        ["Abyssal Talon Rend","physical","rended"],["Hellgate Impalement","ranged","bleeding"],
        ["Nightmare Guillotine","physical","weakened"],["Dreadclaw Pursuit","physical","marked"],
        ["Sin-Eater's Ruin","physical","cursed"],["Demonforge Breaker","physical","fracture"],
        ["Black Throne Execution","physical","rended"],["Infernal Chain Lash","ranged","crippled"]
      ],
      magical:[
        ["Abyssal Starfall","damage","burning"],["Sinister Vitality","heal","regenerating"],
        ["Hellfire Covenant","buff","inspired"],["Dread Emperor's Seal","control","silenced"],
        ["Soul Rend Hex","debuff","cursed"],["Nightmare Dominion","control","fearful"],
        ["Black Halo Aegis","shield","fortified"],["Eclipse of Names","damage","weakened"],
        ["Demonheart Rebirth","heal","cleansed"],["Void Maw Collapse","damage","suppressed"],
        ["Seven-Sin Cataclysm","damage","rended"],["Hellbound Chains","control","rooted"]
      ]
    },
    elf:{
      physical:[
        ["Moonleaf Piercing Dance","ranged","marked"],["Silverwood Crescent","physical","bleeding"],
        ["Whispering Thorn Volley","ranged","crippled"],["Elderbow Starshot","ranged","rended"],
        ["Sylvan Executioner's Step","physical","weakened"],["Grove Sentinel's Riposte","physical","disoriented"],
        ["Worldroot Spearfall","ranged","rooted"],["Verdant Fang Spiral","physical","poisoned"]
      ],
      magical:[
        ["Worldroot Restoration","heal","regenerating"],["Moonwell Benediction","buff","hastened"],
        ["Starpetal Comet","damage","burning"],["Elderwood Sanctuary","shield","fortified"],
        ["Thorncourt Binding","control","rooted"],["Gloaming Pollen","debuff","slowed"],
        ["Dawnleaf Renewal","heal","cleansed"],["Sylvan Starlance","damage","marked"],
        ["Wispveil Refrain","buff","inspired"],["Green King's Silence","control","silenced"],
        ["Aurora Canopy","shield","fortified"],["Feywild Withering","debuff","weakened"]
      ]
    },
    dwarf:{
      physical:[
        ["Runeforge Anvilfall","physical","fracture"],["Deepdelver's Sundering","physical","rended"],
        ["Mountain-King's Hammer","physical","stunned"],["Ironroot Shieldbash","physical","weakened"],
        ["Siegebreaker Drill","physical","crippled"],["Molten Core Maul","physical","burning"],
        ["Ancestral Pickaxe Cataclysm","physical","bleeding"],["Vaultbreaker Cleave","physical","rended"],
        ["Granite Bastion Charge","physical","suppressed"],["Forgefather's Final Blow","physical","fracture"],
        ["Thunder-Rivet Throw","ranged","stunned"],["Deep Hall Ballista","ranged","marked"]
      ],
      magical:[
        ["Runic Tempering","buff","fortified"],["Heartstone Mending","heal","regenerating"],
        ["Molten Ward","shield","fortified"],["Anvil-Song Empowerment","buff","inspired"],
        ["Faultline Sigil","damage","fracture"],["Stone Oath Binding","control","rooted"],
        ["Ashen Alloy Curse","debuff","weakened"],["Ancient Forge Renewal","heal","cleansed"]
      ]
    },
    slime:{
      physical:[
        ["Gelatinous Impact","physical","weakened"],["Acid-Sack Burst","ranged","poisoned"],
        ["Elastic Rebound Crush","physical","crippled"],["Devouring Pseudopod","physical","rended"],
        ["Prismatic Body Slam","physical","disoriented"],["Splitting Mass Assault","physical","bleeding"],
        ["Caustic Tendril Snare","ranged","rooted"],["Core-First Catapult","ranged","stunned"]
      ],
      magical:[
        ["Adaptive Core Renewal","heal","regenerating"],["Royal Jelly Bulwark","shield","fortified"],
        ["Mimicry Surge","buff","inspired"],["Dissolving Enzyme Wave","damage","poisoned"],
        ["Amorphous Prison","control","rooted"],["Engulfing Slumber","control","slowed"],
        ["Chromatic Reconstitution","heal","cleansed"],["Catalytic Overdrive","buff","hastened"],
        ["Acidic Core Rupture","damage","poisoned"],["Osmotic Drain","debuff","weakened"],
        ["Mirror-Membrane Aegis","shield","fortified"],["Prime Slime Assimilation","buff","inspired"]
      ]
    },
    beast:{
      physical:[
        ["Apex Predator's Pounce","physical","rended"],["Direfang Rend","physical","bleeding"],
        ["Thunderhoof Stampede","physical","stunned"],["Packlord Flanking Rush","physical","marked"],
        ["Razorhide Mauling","physical","crippled"],["Skyfang Dive","ranged","rended"],
        ["Wildheart Frenzy","physical","inspired"],["Alpha's Neckbreaker","physical","fracture"],
        ["Stormclaw Ambush","physical","disoriented"],["Greatfang Devastation","physical","weakened"],
        ["Primal Horn Barrage","ranged","bleeding"],["Savage Crown Charge","physical","fearful"]
      ],
      magical:[
        ["Totem of the First Hunt","buff","inspired"],["Moonfang Regrowth","heal","regenerating"],
        ["Spirit-Pack Aegis","shield","fortified"],["Howl of the Wild Hunt","control","fearful"],
        ["Venomblood Curse","debuff","poisoned"],["Primal Starbolt","damage","marked"],
        ["Ancestor's Breath","heal","cleansed"],["Alpha Territory","buff","hastened"]
      ]
    },
    fairy:{
      physical:[
        ["Glimmerpin Needle Rain","ranged","marked"],["Pixieglass Crescent","ranged","bleeding"],
        ["Thistle-Dance Feint","physical","disoriented"],["Petalstorm Piercer","ranged","rended"],
        ["Dewdrop Rapier Waltz","physical","weakened"],["Firefly Spiral","ranged","burning"],
        ["Thornwing Reversal","physical","crippled"],["Starlace Ambush","ranged","marked"]
      ],
      magical:[
        ["Queen's Dewdrop Mercy","heal","regenerating"],["Gossamer Aegis","shield","fortified"],
        ["Midsummer's Benediction","buff","inspired"],["Pixie-Dust Cataclysm","damage","burning"],
        ["Dreamweave Slumber","control","slowed"],["Thorn-Crown Hex","debuff","cursed"],
        ["Prismatic Rebirth","heal","cleansed"],["Moonbeam Enchantment","buff","hastened"],
        ["Glimmerglass Prison","control","rooted"],["Fey Cometfall","damage","marked"],
        ["Dancing Aurora Veil","shield","fortified"],["Queen's Unmaking","debuff","weakened"]
      ]
    },
    vampiric:{
      physical:[
        ["Crimson Court Impalement","physical","bleeding"],["Nightfang Execution","physical","rended"],
        ["Blood-Silk Garrote","ranged","crippled"],["Ebon Coffin Breaker","physical","fracture"],
        ["Predator's Moonstep","physical","marked"],["Thirsting Thorn Lunge","physical","weakened"],
        ["Grave-King's Reaping","physical","bleeding"],["Midnight Pall Cleave","physical","rended"],
        ["Red Eclipse Pursuit","ranged","fearful"],["Sanguine Sovereign's End","physical","cursed"]
      ],
      magical:[
        ["Sanguine Communion","heal","regenerating"],["Bloodmoon Dominion","buff","inspired"],
        ["Crimson Veil","shield","fortified"],["Nightgrave Lullaby","control","frozen"],
        ["Hemomancy Ruin","damage","bleeding"],["Thirst of Ages","debuff","weakened"],
        ["Scarlet Rebirth","heal","cleansed"],["Ebon Nightfall","damage","cursed"],
        ["Court of Red Thorns","control","rooted"],["Vampire King's Grace","buff","hastened"]
      ]
    },
    dragon:{
      physical:[
        ["Elder Dragon Cataclysm","physical","rended"],["Worldscale Tailquake","physical","stunned"],
        ["Apex Talon Sundering","physical","fracture"],["Crownfire Wingstrike","physical","burning"],
        ["Mountain-Eater Bite","physical","bleeding"],["Sovereign Horn Impalement","physical","crippled"],
        ["Starfall Claw Barrage","ranged","marked"],["Ancient Wyrm's Ruin","physical","weakened"],
        ["Heaven-Rending Dive","physical","rended"],["Dragonheart Overrun","physical","fearful"],
        ["Caldera Breath Lance","ranged","burning"],["Worldcoil Devastation","physical","stunned"]
      ],
      magical:[
        ["Primal Dragonfire","damage","burning"],["Scale of the First Wyrm","shield","fortified"],
        ["Heartflame Renewal","heal","regenerating"],["Sovereign Roar","control","fearful"],
        ["Elder Rune Empowerment","buff","inspired"],["Wyrm-Curse Extinction","debuff","weakened"],
        ["Starforge Breath","damage","marked"],["Ancient Blood Rebirth","heal","cleansed"]
      ]
    },
    fallen_angel:{
      physical:[
        ["Seraphic Ruinblade","physical","rended"],["Broken Halo Thrust","physical","marked"],
        ["Judgement Wingfall","ranged","crippled"],["Blackfeather Severance","physical","bleeding"],
        ["Exiled Heaven's Spear","ranged","rended"],["Grief-Crowned Cleave","physical","weakened"],
        ["Last Choir Execution","physical","suppressed"],["Ashen Seraph's Descent","physical","stunned"]
      ],
      magical:[
        ["Fallen Star Anathema","damage","burning"],["Halo of Defiance","shield","fortified"],
        ["Exile's Grace","heal","regenerating"],["Silent Choir Bindings","control","silenced"],
        ["Blackwing Malediction","debuff","cursed"],["Judgement Without Heaven","damage","marked"],
        ["Ashen Resurrection","heal","cleansed"],["Oathbreaker's Resolve","buff","inspired"],
        ["Grief of Ten Thousand Wings","control","fearful"],["Abyssal Benediction","buff","hastened"],
        ["Shattered Firmament","damage","rended"],["Last Seraphic Sanctuary","shield","fortified"]
      ]
    }
  };
  const splits={human:10,oni:12,demonic:8,elf:8,dwarf:12,slime:8,beast:12,fairy:8,vampiric:10,dragon:12,fallen_angel:8};
  const effectDurations={bleeding:2,burning:2,poisoned:2,stunned:1,rooted:2,silenced:2,slowed:2,fearful:2,disoriented:2,weakened:2,suppressed:2,crippled:2,cursed:2,marked:2,rended:2,fracture:2,inspired:2,fortified:2,hastened:2,regenerating:2,cleansed:1,frozen:1};
  const effectAmounts={bleeding:12,burning:14,poisoned:12,stunned:1,rooted:1,silenced:1,slowed:18,fearful:18,disoriented:18,weakened:16,suppressed:18,crippled:18,cursed:18,marked:16,rended:18,fracture:20,inspired:18,fortified:18,hastened:16,regenerating:14,cleansed:1,frozen:1};
  const growth=[.12,.14,.16,.18,.2];
  function normalizeRank(value){
    const rank=String(value||"E").trim().toUpperCase().replace(/[^A-Z+]/g,"");
    if(rank==="SS"||rank==="SSS"||rank.startsWith("S+"))return "S";
    return Object.prototype.hasOwnProperty.call(rankIndex,rank)?rank:"E";
  }
  function distributeUnlocks(count){
    const total=Math.max(0,Math.floor(Number(count)||0)),perTier=Math.floor(total/5),remainder=total%5;
    const gains=[perTier,perTier,perTier,perTier,perTier];
    for(let i=0;i<remainder;i++)gains[4-i]+=1;
    const cumulative=[];let sum=0;
    for(const gain of gains){sum+=gain;cumulative.push(sum);}
    return {gains,cumulative,total};
  }
  function effectFor(key,growthSteps){
    if(!key)return [];
    const amount=Math.round((effectAmounts[key]||12)*(1+growthSteps*.12));
    return [{key,amount,duration:Math.max(1,(effectDurations[key]||2)+Math.floor(growthSteps/2)),chance:.78}];
  }
  function makeSkill(raceKey,category,entry,index,unlockIndex){
    const [name,mode,effectKey]=entry;
    const tier=unlockIndex-1,physical=category==="physical";
    const tierPower=[1,1.18,1.42,1.72,2.08][Math.max(0,Math.min(4,tier))]||1;
    const skill={
      id:"demon_lord_"+raceKey+"_"+category+"_"+String(index+1).padStart(2,"0"),
      kind:"active",name,description:name+" channels the "+raceKey.replace(/_/g," ")+" Demon Lord's racial essence into an overwhelming technique.",
      classId:"demon_lord_"+raceKey,className:(raceKey==="human"?"Human":raceKey.replace(/_/g," ").replace(/\b\w/g,c=>c.toUpperCase()))+" Demon Lord",
      raceKey,raceSkillCategory:category,actionType:physical?(mode==="ranged"?"ranged":"physical"):(mode==="damage"?"spell":mode==="control"?"control":mode==="debuff"?"debuff":"support"),
      unlockRank:tierNames[tier],unlockIndex,rank: tierNames[tier],range:physical?(mode==="ranged"?4:1):3,
      bpCost:2+Math.floor(tier*.75),accuracy:mode==="control"?88:mode==="debuff"?90:92,
      damageMultiplier:physical?Number((3.8*tierPower).toFixed(2)):1,
      baseDamage:physical?0:(mode==="damage"||mode==="debuff"||mode==="control"?Math.round((78+36*tier)*tierPower):0),
      baseHealing:!physical&&mode==="heal"?Math.round((72+30*tier)*tierPower):0,
      baseShield:!physical&&mode==="shield"?Math.round((64+28*tier)*tierPower):0,
      targetMode:!physical&&(mode==="heal"||mode==="shield"||mode==="buff")?"self":"single",
      costs:physical
        ?{hp:(index%5===4?Math.round((5+3*tier)*tierPower):0),stamina:Math.round((22+9*tier)*tierPower),mana:0}
        :{hp:(index%4===3?Math.round((4+3*tier)*tierPower):0),stamina:(index%4===1?Math.round((6+4*tier)*tierPower):0),mana:Math.round((24+10*tier)*tierPower)},
      statusEffects:effectFor(effectKey,0),rankGrowth:growth[Math.max(0,Math.min(4,tier))],
      tags:["demon_lord_racial",category,mode]
    };
    if(!physical&&mode==="buff")skill.baseShield=0;
    if(!physical&&mode==="control")skill.baseDamage=Math.round((36+18*tier)*tierPower);
    if(physical&&effectKey==="inspired")skill.statusEffects=[];
    if(physical&&effectKey==="fearful")skill.range=1;
    return skill;
  }
  const catalogues={};
  for(const [raceKey,config] of Object.entries(specs)){
    const total=config.physical.length+config.magical.length;
    if(total!==20)throw new Error("Demon Lord "+raceKey+" catalogue must contain exactly twenty skills.");
    if(config.physical.length<5||config.magical.length<5)throw new Error("Demon Lord "+raceKey+" catalogue must have at least five physical and magical skills.");
    const pools={physical:[],magical:[]};
    for(const category of ["physical","magical"]){
      const entries=config[category],distribution=distributeUnlocks(entries.length);
      let rankIndexForSkill=0;
      for(let tier=0;tier<5;tier++){
        for(let n=0;n<distribution.gains[tier];n++){
          const entry=entries[rankIndexForSkill];
          pools[category].push(makeSkill(raceKey,category,entry,rankIndexForSkill,tier+1));
          rankIndexForSkill++;
        }
      }
      if(rankIndexForSkill!==entries.length)throw new Error("Unlock distribution failed for "+raceKey+" "+category+".");
    }
    const all=[...pools.physical,...pools.magical];
    const expectedPhysical=splits[raceKey];
    if(pools.physical.length!==expectedPhysical)throw new Error("Unexpected physical skill split for "+raceKey+".");
    catalogues[raceKey]=Object.freeze({raceKey,physical:Object.freeze(pools.physical),magical:Object.freeze(pools.magical),all:Object.freeze(all)});
  }
  // "Demon Lord" is the generic pre-specialization template, not another race:
  // both it and Human resolve to these same Human arrays/definitions and IDs.
  catalogues.base=catalogues.human;
  catalogues.generic=catalogues.human;
  function statRank(member,stat){
    const key=stat==="physical"?"Body":"Magic";
    const engine=(root.window||root).GameEngine||root.GameEngine;
    if(member?.isDemonLord===true&&typeof engine?.effectiveDemonLordStatRank==="function"){
      const effective=engine.effectiveDemonLordStatRank(member,key);
      if(effective)return normalizeRank(effective);
    }
    const source=member?.stats?.[key]??member?.statRanks?.[key]??member?.statRanks?.[key.toLowerCase()]??member?.[key.toLowerCase()+"Rank"]??member?.[key.toLowerCase()+"StatRank"];
    return normalizeRank(source);
  }
  function raceFor(member){
    if(!member)return "human";
    const level=Math.max(1,Number(member.level??member.characterLevel)||1);
    const pending=member.raceChosen!==true||level<3&&member.assignedRacePending===true;
    if(pending)return "human";
    const raw=member.demonLordRace||member.assignedRace||member.race||"human";
    return canonicalRace(raw);
  }
  function scaledSkill(skill,currentRank){
    const currentIndex=rankIndex[normalizeRank(currentRank)]||0;
    const steps=Math.max(0,currentIndex-skill.unlockIndex);
    if(!steps)return {...skill,statusEffects:(skill.statusEffects||[]).map(effect=>({...effect})),costs:{...skill.costs}};
    const multiplier=1+skill.rankGrowth*steps;
    return {
      ...skill,
      damageMultiplier:Number((skill.damageMultiplier*multiplier).toFixed(2)),
      baseDamage:Math.round(skill.baseDamage*multiplier),
      baseHealing:Math.round(skill.baseHealing*multiplier),
      baseShield:Math.round(skill.baseShield*multiplier),
      statusEffects:(skill.statusEffects||[]).map(effect=>({...effect,amount:Math.round((Number(effect.amount)||0)*multiplier),duration:Math.max(1,Number(effect.duration)||1)})),
      costs:{...skill.costs}
    };
  }
  function getUnlockedSkills(member){
    const raceKey=raceFor(member),catalogue=catalogues[raceKey]||catalogues.human;
    const bodyIndex=rankIndex[statRank(member,"physical")]||0,magicIndex=rankIndex[statRank(member,"magical")]||0;
    const unlocked=[];
    for(const skill of catalogue.physical)if(skill.unlockIndex<=bodyIndex)unlocked.push(scaledSkill(skill,statRank(member,"physical")));
    for(const skill of catalogue.magical)if(skill.unlockIndex<=magicIndex)unlocked.push(scaledSkill(skill,statRank(member,"magical")));
    return unlocked;
  }
  function getUnlockSummary(member){
    const raceKey=raceFor(member),catalogue=catalogues[raceKey]||catalogues.human;
    const bodyRank=statRank(member,"physical"),magicRank=statRank(member,"magical");
    const bodyIndex=rankIndex[bodyRank]||0,magicIndex=rankIndex[magicRank]||0;
    const physicalCount=bodyIndex>0?(distributeUnlocks(catalogue.physical.length).cumulative[bodyIndex-1]||0):0;
    const magicalCount=magicIndex>0?(distributeUnlocks(catalogue.magical.length).cumulative[magicIndex-1]||0):0;
    return {raceKey,bodyRank,magicRank,physicalUnlocked:physicalCount,physicalTotal:catalogue.physical.length,magicalUnlocked:magicalCount,magicalTotal:catalogue.magical.length,totalUnlocked:physicalCount+magicalCount,totalSkills:catalogue.all.length};
  }
  const api=Object.freeze({
    version:1,ranks:Object.freeze(ranks.slice()),raceKeys:Object.freeze(Object.keys(specs)),
    catalogues:Object.freeze(catalogues),normalizeRank,distributeUnlocks,raceFor,getRaceSkills:(race)=>catalogues[aliases[String(race||"").toLowerCase()]||"human"]?.all||catalogues.human.all,
    getUnlockedSkills,getUnlockSummary
  });
  const host=root.window||root;
  host.GameDemonLordRaceSkills=api;
  if(host!==root)root.GameDemonLordRaceSkills=api;
  if(typeof module!=="undefined"&&module.exports)module.exports=api;
})(typeof globalThis!=="undefined"?globalThis:this);
