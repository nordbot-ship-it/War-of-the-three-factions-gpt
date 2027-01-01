/* Class skill catalogues, progression, and skill-resolution rules.
 * Loaded before engine.js. The engine consumes this API; no combat state is owned here.
 */
(() => {
  "use strict";
  const ELEMENTS = ["water","fire","earth","air","light","dark"];
  const CATEGORIES = ["Tank","Physical Fighter","Ranged Fighter","Mage","Healer","Support"];
  const RANKS = ["F","E","D","C","B","A","S","S+","SS","SSR"];

  const STORY_CLASS_PROMOTIONS = Object.freeze({
    holo_william:{startingClassId:"high_medic",startingRank:"C",targetClassId:"divine_sacred_beast"},
    sung_jin_woo:{startingClassId:"the_weakest_hunter",startingRank:"F",targetClassId:"shadow_monarch"},
    cellinia_texas:{startingClassId:"swordsman",startingRank:"E",targetClassId:"sword_god"},
    long_haochen:{startingClassId:"knight",startingRank:"C",targetClassId:"seal_knight_of_the_throne"},
    tang_san:{startingRank:"C",targetClassId:"tang_sect",randomStartingClass:true},
    ryomen_sukuna:{startingRank:"B",targetClassId:"arbiter_of_the_covenant",randomStartingClass:true},
    lappland_saluzzo:{startingClassId:"swordsman",startingRank:"E",targetClassId:"barren_fang"},
    leon_kennedy:{startingClassId:"sharpshooter",targetClassId:"menace"}
  });
  const STATUS = ["bleeding","pain","fracture","poisoned","regenerating","wither","rended","weakened","disoriented","suppressed","enraged","crippled","mana_sickness","cursed","rooted","silenced","stunned","blinded","frozen","slowed","fearful","petrified","burning","hexed","marked","inspired","rallied","cleansed","taunted","fortified","encouraged","powered_up","hastened"];
  const ACTIVE_FORMS = [
    ["Strike","A focused attack that exploits an opening.", "physical",1.15,0,0,1],
    ["Cleave","A forceful sweeping weapon technique.", "physical",1.35,0,0,2],
    ["Piercing Thrust","A precise attack designed to penetrate defenses.", "physical",1.25,0,0,2],
    ["Guard Break","A heavy technique that disrupts an opponent.", "physical",1.1,0,0,2],
    ["Elemental Burst","A focused elemental spell.", "spell",0,24,0,3],
    ["Arcane Lance","A precise magical projectile.", "spell",0,30,0,3],
    ["Greater Invocation","A powerful elemental spell.", "spell",0,42,0,4],
    ["Restorative Pulse","A restorative spell with a fixed base healing value.", "support",0,28,30,3],
    ["Protective Ward","A defensive spell with a fixed base shield value.", "support",0,24,24,2],
    ["Battle Hymn","A support spell that strengthens an ally.", "support",0,32,0,3]
  ];
  const CATEGORY_SKILL_NAMES = {
    "Tank":["Shield Bash","Guard Break","Taunting Challenge","Iron Wall","Counterstrike","Ground Slam","Fortress Stance","Intercept","Aegis Pulse","Unbreakable Guard"],
    "Physical Fighter":["Slash","Cleave","Jab","Lunge","Whirlwind","Rending Strike","Heavy Blow","Executioner's Cut","Blade Dance","Final Assault"],
    "Ranged Fighter":["Quick Shot","Aimed Shot","Piercing Arrow","Volley","Suppressive Fire","Ricochet","Deadeye","Barrage","Pinning Shot","Rain of Arrows"],
    "Mage":["Arcane Bolt","Fireball","Ice Spike","Elemental Lance","Chain Lightning","Meteor","Void Pulse","Arcane Nova","Mana Burst","Cataclysm"],
    "Healer":["Holy Bolt","Radiant Smite","Purifying Flame","Mend Wounds","Healing Wave","Regeneration","Sanctuary","Greater Restoration","Cleanse","Divine Grace"],
    "Support":["Rallying Cry","Protective Ward","Battle Hymn","Tactical Command","Fortify","Inspiring Aura","Purge","Guardian Link","Haste","Grand Strategy"]
  };
  const CLASS_PREFERENCE_PROFILES = {
    "Tank": {"tank":88,"physical_fighter":68,"physical":72,"ranged":25,"spell":25,"support":72,"offensive":58,"defensive":94,"control":86,"healing":48,"shielding":92,"buff":62},
    "Physical Fighter": {"tank":38,"physical_fighter":94,"physical":96,"ranged":28,"spell":12,"support":24,"offensive":94,"defensive":35,"control":58,"healing":12,"shielding":15,"buff":18},
    "Ranged Fighter": {"tank":22,"physical_fighter":42,"physical":25,"ranged_fighter":96,"ranged":98,"spell":20,"support":25,"offensive":90,"defensive":42,"control":76,"healing":12,"shielding":18,"buff":20},
    "Mage": {"tank":15,"physical_fighter":18,"physical":12,"ranged":42,"spell":98,"support":42,"offensive":92,"defensive":32,"control":72,"healing":22,"shielding":30,"buff":48},
    "Healer": {"tank":38,"physical_fighter":15,"physical":12,"ranged":12,"spell":62,"support":96,"offensive":28,"defensive":86,"control":52,"healing":100,"shielding":90,"buff":88},
    "Support": {"tank":48,"physical_fighter":28,"physical":22,"ranged":22,"spell":62,"support":100,"offensive":38,"defensive":76,"control":82,"healing":78,"shielding":86,"buff":100}
  };
  const PASSIVE_FORMS = [
    ["Vigor","Reduces stamina costs by 5%."],["Iron Resolve","Reduces incoming damage by 4%."],
    ["Keen Instinct","Adds 2 percentage points to skill accuracy."],["Focused Mind","Increases spell damage by 5%."],
    ["Elemental Attunement","Increases affinity-aligned damage by 8%."],["Combat Rhythm","Increases skill damage by 3%."],
    ["Guardian's Poise","Reduces incoming damage by a further 3%."],["Efficient Casting","Reduces mana costs by 5%."],
    ["Battle Readiness","Increases skill damage by 4%."],["Unyielding Spirit","Increases healing received and performed by 5%."]
  ];
  const ULTIMATE_FORMS = {
    "Tank":["Aegis of Eternity","World's Bastion","Unbreakable Citadel","Titan's Oath","Last Fortress","Sovereign Guard","Immovable Mountain","Absolute Bulwark","Sanctuary of Steel","Guardian Ascendant","Iron Dominion","Eternal Vigil","Fortress Heart","Indomitable Wall","Bastion of Kings","Sentinel's Judgment","Unshaken Realm","Colossus Stance","Divine Rampart","Final Shelter"],
    "Physical Fighter":["Worldsplitter","Heaven-Cutting Blade","Hundredfold Ruin","Apex Execution","War God's Descent","Endless Assault","Crimson Judgment","Titan Breaker","Phantom Onslaught","Absolute Severance","Dragon's Verdict","Sovereign Edge","Final Convergence","Ruinous Tempest","Limitless Duel","Kingmaker's Strike","Void Rend","Eclipse Reaver","Unbound Arsenal","Last Word"],
    "Ranged Fighter":["Horizon Piercer","Rain of Ruin","Starfall Volley","Deadeye's End","Thousandfold Barrage","Worldline Shot","Silent Extinction","Heaven's Crosshair","Final Trajectory","Phantom Salvo","Sovereign Marksman","Eclipse Barrage","Dragonpiercer","Absolute Ricochet","Storm of Arrows","Last Horizon","Voidline Sniper","Unerring Cataclysm","Celestial Volley","Endless Pursuit"],
    "Mage":["Worldbreak","Genesis Nova","Eternal Cataclysm","Astral Collapse","Elemental Apocalypse","Singularity","Heaven's Rupture","Arcane Dominion","Primal Erasure","Starless Abyss","Sovereign Equation","Infinite Convergence","Void Genesis","Celestial Ruin","Reality Unbound","Dragonheart Nova","Absolute Invocation","Eclipse of Creation","Last Spell","Origin's End"],
    "Healer":["Apotheosis of Life","World's Renewal","Dawn Eternal","Divine Restoration","Sanctuary Absolute","Life Renewed","Mercy of the First Light","Heaven's Embrace","Everlasting Spring","Phoenix Renewal","Grace Unending","Soul Reclamation","Blessing of Origins","Eternal Benediction","Radiant Recovery","Garden of Eternity","Heart of Creation","Final Miracle","Life's Sovereignty","All Things Restored"],
    "Support":["Fate's Grand Design","Absolute Command","Crown of Providence","Worldweaver's Edict","Sovereign Symphony","Threads of Eternity","Grand Concord","Unwritten Future","Perfect Coordination","Domain of the Strategist","Destiny's Turning","Eternal Standard","Unbreakable Covenant","A Thousand Possibilities","Final Arrangement","Convergence of Will","Heaven's Mandate","Fate Unbound","Allies Ascendant","The Last Directive"]
  };
  const norm = s => String(s||"").toLowerCase().replace(/[^a-z0-9]+/g,"_").replace(/^_|_$/g,"");
  const className = c => String(c?.class_name||c?.className||c?.name||c?.id||"Unknown Class");
  const classId = c => String(c?.id||c?.key||c?.classId||norm(className(c)));
  function categoryOf(c) {
    const raw=String(c?.category||c?.broadCategory||c?.broad_category||c?.class_category||c?.type||c?.role||"").toLowerCase();
    if(raw.includes("tank")||raw.includes("defend"))return "Tank";
    if(raw.includes("range")||raw.includes("archer")||raw.includes("gun"))return "Ranged Fighter";
    if(raw.includes("heal"))return "Healer";
    if(raw.includes("support")||raw.includes("buffer"))return "Support";
    if(raw.includes("mage")||raw.includes("magic")||raw.includes("spell"))return "Mage";
    if(raw.includes("physical")||raw.includes("fighter")||raw.includes("sword")||raw.includes("spear"))return "Physical Fighter";
    const name=className(c).toLowerCase();
    if(/healer|priest|cleric|saint|life|blessed/.test(name))return "Healer";
    if(/mage|wizard|sorcer|warlock|witch|sage|spell|element/.test(name))return "Mage";
    if(/archer|ranger|sniper|gun|marksman|ranged/.test(name))return "Ranged Fighter";
    if(/tank|guardian|knight|paladin|shield|warden|defender/.test(name))return "Tank";
    if(/support|bard|tactician|leader|weaver|oracle|commander/.test(name))return "Support";
    return "Physical Fighter";
  }
  function hashSeed(text) { let h=2166136261; for(const ch of String(text)){h^=ch.charCodeAt(0);h=Math.imul(h,16777619);} return h>>>0; }
  function rng(seed) { let x=seed>>>0; return () => {x+=0x6D2B79F5;let t=x;t=Math.imul(t^(t>>>15),t|1);t^=t+Math.imul(t^(t>>>7),t|61);return ((t^(t>>>14))>>>0)/4294967296;}; }
  function elementFor(index,offset=0){return (index+offset)%7===6?null:ELEMENTS[(index+offset)%6];}
  function preferredWeaponTypesForClass(c) {
    const profile=c?.skill_profile||c?.skillProfile||{};
    if(Array.isArray(profile.dualWieldWeaponTypes)&&profile.dualWieldWeaponTypes.length)return profile.dualWieldWeaponTypes.slice();
    if(Array.isArray(profile.weaponTypes)&&profile.weaponTypes.length)return profile.weaponTypes.slice();
    const name=className(c).toLowerCase(),category=categoryOf(c);
    if(/martial artist|martial arts|monk|pugilist|brawler|拳|fist fighter/.test(name))return ["Martial Gauntlet"];
    if(/gunner|gunslinger|rifleman|pistolier|pistol|musketeer|artillerist|bombardier|grenadier|demolitionist/.test(name))return ["Pistol","Rifle"];
    if(/crossbow/.test(name))return ["Rifle","Short Bow","Recurve Bow"];
    if(/harpoon|javelin/.test(name))return ["Javelin","Spear","Recurve Bow"];
    if(/knife thrower|knifeman|cutpurse/.test(name))return ["Dagger","Javelin","Katana"];
    if(/axe thrower|axeman/.test(name))return ["Axe","Great Axe","Javelin"];
    if(/slinger/.test(name))return ["Short Bow","Javelin","Dagger"];
    if(/archer|bowman|bow master|ranger|sniper|marksman/.test(name))return ["Great Bow","Recurve Bow","Short Bow","Javelin"];
    if(/swordsman|swordmaster|blade dancer|duelist|samurai|knight/.test(name))return ["Long Sword","Sword and Shield","Katana","Great Sword"];
    if(category==="Tank")return ["Sword and Shield","Long Sword","Spear","Mace"];
    if(category==="Mage")return ["Staff","Wand"];
    if(category==="Healer"||category==="Support")return ["Staff","Wand","Sword and Shield"];
    if(category==="Ranged Fighter")return ["Recurve Bow","Short Bow","Great Bow","Pistol","Rifle","Javelin"];
    if(category==="Melee Fighter")return ["Long Sword","Sword and Shield","Katana","Great Sword","Spear","Martial Gauntlet"];
    if(category==="Physical Fighter")return ["Long Sword","Sword and Shield","Great Sword","Spear","Axe","Martial Gauntlet"];
    return ["Long Sword","Sword and Shield","Spear","Dagger"];
  }
  function makeLegacyClassRoster(c) {
    const name=className(c),id=classId(c),category=categoryOf(c),rank=String(c?.rank||c?.classRank||c?.class_rank||"F").toUpperCase();
    const profile=window.GameClassSkillProfiles?.[id]||{};
    const active=ACTIVE_FORMS.map((form,i)=>{
      const actionType=category==="Tank"?(i===2?"control":[3,6,7,8,9].includes(i)?"support":"physical"):category==="Mage"?"spell":category==="Healer"?(i<3?"spell":"support"):category==="Support"?"support":category==="Ranged Fighter"?"ranged":"physical";
      const physical=actionType==="physical"||actionType==="ranged",spell=actionType==="spell",support=actionType==="support";
      const statusEffects=category==="Tank"?(i===1?[{key:"weakened",chance:0.35,amount:15}]:i===2?[{key:"taunted",chance:0.85,duration:2}]:i===3?[{key:"encouraged",chance:1,duration:2}]:i===5?[{key:"slowed",chance:0.35,duration:2}]:i===6?[{key:"rallied",chance:1,duration:2}]:i===7?[{key:"encouraged",chance:1,duration:2}]:i===8?[{key:"powered_up",chance:1,duration:2}]:i===9?[{key:"inspired",chance:1,duration:2}]:[]):category==="Healer"?(i===5?[{key:"regenerating",chance:0.8,amount:20}]:i===8?[{key:"cleansed",chance:1,duration:1}]:i===9?[{key:"inspired",chance:1,duration:2}]:[]):category==="Support"?(i===0?[{key:"rallied",chance:1,duration:2}]:i===2?[{key:"inspired",chance:1,duration:2}]:i===3?[{key:"encouraged",chance:1,duration:2}]:i===5?[{key:"regenerating",chance:0.8,amount:20}]:i===6?[{key:"cleansed",chance:1,duration:1}]:i===8?[{key:"hastened",chance:1,duration:2}]:i===9?[{key:"inspired",chance:1,duration:2}]:[]):i===2?[{key:"bleeding",chance:0.2,amount:8+i*2}]:i===3?[{key:"weakened",chance:0.3,amount:12}]:i===4?[{key:"burning",chance:0.25,amount:10}]:i===5?[{key:"slowed",chance:0.25,duration:2}]:i===6?[{key:"stunned",chance:0.12,duration:1}]:i===9?[{key:"inspired",chance:1,duration:2}]:[];
      const baseHealing=support&&category==="Healer"&&[3,4,5,7,9].includes(i)?25+i*8:0,baseShield=support&&(category==="Tank"||category==="Healer"&&i===6||category==="Support"&&[1,4,7].includes(i))?30+i*7:0;
      return {
        id:id+".active."+String(i+1).padStart(2,"0"),name:(CATEGORY_SKILL_NAMES[category]?.[i]||form[0]),description:"",classId:id,className:name,
        kind:"active",actionType,damageMultiplier:physical?1.15+i*.08:null,baseDamage:spell?18+i*5:0,
        baseHealing,baseShield,
        accuracy:Math.max(45,Math.min(100,(actionType==="physical"?100:actionType==="ranged"?90:spell?80:70)+[0,-10,5,-5,0,5,-10,0,5,-5][i])),
        affinity:elementFor(i,hashSeed(id)%6),resource:physical?"stamina":"mana",
        staminaCost:physical?12+i*3:0,manaCost:physical?0:10+i*4,bpCost:Math.min(8,1+Math.floor(i/2)),
        range:actionType==="physical"?1:actionType==="ranged"?5:spell?4:actionType==="control"?3:3,statusEffects,
        tags:[category.toLowerCase().replace(/ /g,"_"),actionType,form[0].toLowerCase().replace(/ /g,"_"),...(support?["defensive",...(baseHealing>0?["healing"]:[]),...(baseShield>0?["shielding"]:[]),...(statusEffects.length?["buff"]:[])]:["offensive"]),...(statusEffects.some(e=>["stunned","slowed","weakened","rooted","silenced","frozen","fearful","petrified","crippled","disoriented","taunted"].includes(e.key))?["control"]:[])]
      };
    });
    for(const skill of active)skill.description=describeActiveSkill(skill);
    const passiveMods=[
      {staminaCostMultiplier:.95},{damageReduction:.04},{accuracy:2},{magicDamageMultiplier:1.05},
      {affinityDamageMultiplier:1.08},{damageMultiplier:1.03},{damageReduction:.03},{manaCostMultiplier:.95},
      {damageMultiplier:1.04},{healingMultiplier:1.05}
    ];
    const passive=PASSIVE_FORMS.map((form,i)=>({id:id+".passive."+String(i+1).padStart(2,"0"),name:form[0],description:"",classId:id,className:name,category,kind:"passive",affinity:profile.affinity||elementFor(i,hashSeed(id)%6),modifiers:passiveMods[i],tags:[category.toLowerCase().replace(/ /g,"_"),"passive",form[0].toLowerCase().replace(/ /g,"_")]}));
    for(const skill of passive)skill.description=describePassiveSkill(skill);
    return {classId:id,className:name,category,rank,active,passive,preferredWeaponTypes:preferredWeaponTypesForClass(c),skillPreferences:{...(CLASS_PREFERENCE_PROFILES[category]||{})}};
  }
  const AUTHORED_ACTIVE_SUFFIXES = Object.freeze({
    "Tank":["Advance","Brace","Interpose","Countermarch","Challenge","Guard Break","Holdfast","Guard Rotation","Reprisal","Last Bastion"],
    "Physical Fighter":["Opening Technique","Driving Assault","Feinting Step","Counterstrike","Guard Break","Pursuit Cut","Sweeping Form","Pressure Sequence","Finishing Technique","Apex Form"],
    "Ranged Fighter":["Quick Release","Piercing Shot","Repositioning Volley","Marked Shot","Suppressing Fire","Penetrating Barrage","Ricochet Line","Precision Burst","Pursuit Shot","Apex Trajectory"],
    "Mage":["First Invocation","Arcane Lance","Conduit Shift","Overload Pulse","Binding Formula","Chain Invocation","Domain Pulse","Spell Collapse","Ruinous Formula","Apex Incantation"],
    "Healer":["Rapid Triage","Restorative Touch","Purifying Rite","Regenerative Flow","Vitality Transfer","Protective Benediction","Deep Restoration","Cleansing Wave","Renewal Circle","Life's Answer"],
    "Support":["Command Signal","Tactical Feint","Weakening Mark","Binding Directive","Rallying Edict","Disruption Pattern","Protective Array","Field Reversal","Coordinated Response","Final Directive"]
  });
  const AUTHORED_PASSIVE_SUFFIXES = Object.freeze({
    "Tank":["Formation Discipline","Impact Conditioning","Guarded Breathing","Interception Instinct","Armour Endurance","Threat Reading","Anchored Footwork","Counterforce Training","Protective Resolve","Holdfast Mastery"],
    "Physical Fighter":["Weapon Rhythm","Perfect Measure","Edge Economy","Combat Poise","Pressure Instinct","Pursuit Discipline","Wound Reading","Recovery Footwork","Finishing Sense","Mastery of Form"],
    "Ranged Fighter":["Steady Draw","Trajectory Memory","Recoil Control","Range Judgement","Wind Reading","Reload Discipline","Target Recognition","Firing Rhythm","Ammunition Economy","Perfect Sight"],
    "Mage":["Mana Circulation","Spell Geometry","Arcane Focus","Conduit Stability","Formula Memory","Resonance Control","Casting Economy","Elemental Reading","Ward Discipline","Overchannel Tolerance"],
    "Healer":["Triage Instinct","Gentle Precision","Restoration Efficiency","Cleansing Knowledge","Vitality Sense","Steady Hands","Protective Prayer","Deep Recovery","Emergency Focus","Life's Measure"],
    "Support":["Command Presence","Signal Discipline","Enemy Reading","Morale Timing","Control Theory","Formation Memory","Debuff Precision","Allied Awareness","Tempo Sense","Grand Strategy"]
  });
  const ACTIVE_TYPES = Object.freeze({
    "Tank":["physical","physical","physical","physical","physical","physical","physical","physical","support","support"],
    "Physical Fighter":["physical","physical","physical","physical","physical","physical","physical","physical","control","support"],
    "Ranged Fighter":["ranged","ranged","ranged","ranged","ranged","ranged","ranged","ranged","control","support"],
    "Mage":["spell","spell","spell","spell","spell","spell","spell","spell","control","control"],
    "Healer":["support","support","support","support","support","support","support","support","support","support"],
    "Support":["support","support","control","support","control","support","control","support","control","support"]
  });
  const PASSIVE_MODIFIERS = Object.freeze({
    "Tank":[
      {damageReduction:.025},{physicalDamageMultiplier:.03},{accuracy:2},{damageReduction:.025},{statusResistance:.03},
      {staminaCostMultiplier:-.04},{evasion:2},{physicalDamageMultiplier:.04},{damageReduction:.03},{statusResistance:.04}
    ],
    "Physical Fighter":[
      {physicalDamageMultiplier:.035},{accuracy:2},{staminaCostMultiplier:-.04},{evasion:2},{physicalDamageMultiplier:.04},
      {damageReduction:.02},{accuracy:2},{staminaCostMultiplier:-.05},{physicalDamageMultiplier:.05},{damageReduction:.02}
    ],
    "Ranged Fighter":[
      {physicalDamageMultiplier:.03},{accuracy:3},{staminaCostMultiplier:-.04},{accuracy:2},{evasion:2},
      {physicalDamageMultiplier:.035},{accuracy:3},{damageReduction:.015},{staminaCostMultiplier:-.05},{accuracy:4}
    ],
    "Mage":[
      {magicDamageMultiplier:.03},{manaCostMultiplier:-.04},{accuracy:2},{statusResistance:.02},{magicDamageMultiplier:.04},
      {damageReduction:.015},{manaCostMultiplier:-.05},{statusResistance:.03},{magicDamageMultiplier:.05},{manaCostMultiplier:-.03}
    ],
    "Healer":[
      {healingMultiplier:.04},{manaCostMultiplier:-.04},{healingReceivedMultiplier:.03},{statusResistance:.03},{healingMultiplier:.05},
      {damageReduction:.02},{healingReceivedMultiplier:.04},{manaCostMultiplier:-.05},{healingMultiplier:.06},{statusResistance:.04}
    ],
    "Support":[
      {manaCostMultiplier:-.04},{statusResistance:.02},{accuracy:2},{damageReduction:.02},{manaCostMultiplier:-.04},
      {statusResistance:.03},{damageReduction:.02},{accuracy:2},{manaCostMultiplier:-.05},{statusResistance:.04}
    ]
  });
  const ULTIMATE_SUFFIXES = Object.freeze({
    "Tank":["The Unbroken Front","Citadel of the Chosen","Sovereign Intercept","Last Rampart","World of Holdfast"],
    "Physical Fighter":["Masterstroke Unbound","The Final Form","Sovereign Cut","World of the Hunt","Last Perfect Exchange"],
    "Ranged Fighter":["Horizon of Ruin","The Unerring Volley","Sovereign Trajectory","Worldline Barrage","Last Sightline"],
    "Mage":["Primal Cataclysm","Sovereign Equation","World of the First Law","Absolute Invocation","Origin's Rupture"],
    "Healer":["Miraculous Recovery","Sanctuary of All","World of Renewal","The First Benediction","Life's Final Answer"],
    "Support":["Fate's Grand Design","Absolute Command","World of Control","The Last Directive","Sovereign Concord"]
  });
  const ULTIMATE_KINDS = Object.freeze({
    "Tank":["fortress_domain","guardian_intercept","reflective_bastion","formation_surge","last_stand"],
    "Physical Fighter":["apex_assault","execution","speed_domain","armor_sever","duel_domain"],
    "Ranged Fighter":["multi_barrage","piercing_mark","saturation_zone","ricochet_storm","perfect_sight"],
    "Mage":["elemental_domain","spell_cascade","null_field","summoning_rite","reality_rupture"],
    "Healer":["mass_restoration","mass_cleanse","mass_stabilization","life_domain","fatal_intercession"],
    "Support":["command_domain","curse_domain","illusion_domain","gravity_domain","fate_domain"]
  });
  const CLASS_SKILL_ARCHETYPES = Object.freeze({
    infantry:{category:"Tank",types:"PPPPPPUPPP",range:1,statuses:["rended","weakened","rooted"],moves:["Lockstep Advance","Interlocking Guard","Countermarch","Line Breaker","Last Rank Reprisal"],passives:["Rank-and-File Drill","Shield Spacing","Line Discipline","Veteran Formation","Unbroken Cohesion"],ultScopes:"AAHHA",ults:["The Line That Holds","Phalanx of the Last Guard","Countermarch of Steel","Unbroken Formation","Field of Locked Lines"],ultStatuses:["fortified","rallied","rended","rooted","fortified"]},
    interceptor:{category:"Tank",types:"PPUPPUPPPP",range:2,statuses:["taunted","rended","weakened"],moves:["Threat Mark","Covering Step","Body Interpose","Weapon Catch","Punishing Riposte"],passives:["Threat Reading","Protective Reflex","Interception Timing","Threat Redirection","Counterguard Mastery"],ultScopes:"AAHHA",ults:["Perfect Intercept","The Protected Charge","Retaliation Covenant","Protector's Answer","No Step Past Me"],ultStatuses:["fortified","rallied","rended","weakened","fortified"]},
    shieldwall:{category:"Tank",types:"PPPPUPPPPP",range:2,statuses:["rended","slowed","rooted"],moves:["Shieldwall Advance","Overlapping Plates","Shield-Rim Crush","Cornered Defence","Wallbreaker Counter"],passives:["Overlapping Guard","Brace Timing","Shield Integrity","Formation Pressure","Wall Discipline"],ultScopes:"AAHHA",ults:["Wall of Ten Thousand Edges","The Unbroken Rampart","Shieldfall Reprisal","Advance of the Iron Wall","Citadel in Motion"],ultStatuses:["fortified","rallied","slowed","rooted","fortified"]},
    watcher:{category:"Tank",types:"PPPPPUPPPP",range:3,statuses:["marked","slowed","stunned"],moves:["Perimeter Challenge","Unblinking Mark","Watchline Strike","Alert Intercept","Watchline Warning"],passives:["Watch Rotation","Threat Memory","Perimeter Discipline","First-Strike Awareness","Unblinking Vigil"],ultScopes:"AAHHA",ults:["Unblinking Watch","The Exposed Host","First Threat Intercept","Ring of Vigilance","Last Watch of the Realm"],ultStatuses:["fortified","marked","stunned","slowed","marked"]},
    bastion:{category:"Tank",types:"PPPPUPUPPP",range:1,statuses:["fortified","weakened","rended"],moves:["Layered Bulwark","Impact Reservoir","Bastion Pulse","Stonefast Counter","Barrier Reversal"],passives:["Barrier Weaving","Impact Storage","Anchor Stance","Layered Defence","Bastion Memory"],ultScopes:"AAHHA",ults:["Citadel of the Last Wall","Reservoir Unleashed","Bastion Reversal","The Sheltering Keep","World of the Immovable Wall"],ultStatuses:["fortified","rallied","rended","fortified","fortified"]},
    gatekeeper:{category:"Tank",types:"PPPPPUPPPP",range:2,statuses:["rooted","slowed","weakened"],moves:["Threshold Seal","Gatehouse Shove","Passage Denial","Iron Latch","Last Door Counter"],passives:["Threshold Sense","Narrow-Ground Mastery","Gate Brace","Passage Memory","Closed-Road Resolve"],ultScopes:"AHHHA",ults:["The Uncrossable Gate","Sealed Passage","Iron Threshold","No Road Beyond","Keeper of the Last Door"],ultStatuses:["fortified","rooted","slowed","weakened","rooted"]},
    oath:{category:"Tank",types:"PPPPUPPPPP",range:2,statuses:["weakened","rended","stunned"],moves:["Oathbrand Strike","Vowbound Guard","Judgement Cut","Consecrated Challenge","Vow Reprisal"],passives:["Oath Discipline","Vow Endurance","Judgement Sense","Consecrated Guard","Unbroken Promise"],ultScopes:"AAHHA",ults:["Oath Fulfilled","Sanctified Bastion","Judgement of the Vow","The Hallowed Line","World of the Sacred Oath"],ultStatuses:["fortified","rallied","weakened","stunned","fortified"]},
    momentum:{category:"Tank",types:"PPPPPPPPPU",range:2,statuses:["rended","stunned","weakened"],moves:["Momentum Build","Crushing Advance","Unstoppable Shoulder","Armour Quake","Recoil Charge"],passives:["Stored Momentum","Impact Conditioning","Relentless Drive","Displacement Resistance","Siegebreaker Instinct"],ultScopes:"HHHHS",ults:["Worldweight Charge","Unstoppable Advance","Armourquake","The Moving Cataclysm","Last Momentum"],ultStatuses:["rended","stunned","weakened","rooted","inspired"]},
    martial:{category:"Physical Fighter",types:"PPPPPPPPPU",range:1,statuses:["stunned","weakened","rended"],moves:["Bodyline Entry","Eightfold Combination","Pressure-Point Tap","Counterform","Finishing Clinch"],passives:["Breath Discipline","Bodyline Reading","Impact Rhythm","Joint Knowledge","Perfect Form"],ultScopes:"HHH1S",ults:["Eightfold Impact","Perfect Form","The Unanswerable Counter","Pressure-Point Dominion","World of the Fighting Spirit"],ultStatuses:["stunned","weakened","rended","stunned","inspired"]},
    blade:{category:"Physical Fighter",types:"PPPPPPPPPU",range:1,statuses:["bleeding","rended","weakened"],moves:["Opening Draw","Crossguard Parry","Flowing Cut","Horizon Thrust","Returning Edge"],passives:["Edge Alignment","Measure of Steel","Cutting Rhythm","Guard Reading","Master of the Blade"],ultScopes:"HHH1S",ults:["Sword Saint's Arc","The Perfect Parry","Thousand-Cut Horizon","Blade Without Equal","World of the True Edge"],ultStatuses:["rended","weakened","bleeding","rended","inspired"]},
    heavy_weapon:{category:"Physical Fighter",types:"PPPPPPPPPU",range:1,statuses:["rended","stunned","weakened"],moves:["Weighted Windup","Armour Hook","Cleaving Arc","Quake Impact","Execution Hew"],passives:["Heavy-Head Control","Committed Footwork","Armour Fracture Sense","Impact Followthrough","Siege Weapon Mastery"],ultScopes:"HHH1S",ults:["Mountainfall Blow","Worldsplitter's Hew","The Armourbreaker","Colossus Cleave","World of the Falling Mountain"],ultStatuses:["rended","stunned","weakened","rended","inspired"]},
    spear:{category:"Physical Fighter",types:"PPPPPPPPPU",range:2,statuses:["rended","rooted","slowed"],moves:["Measure the Reach","Piercing Entry","Sweep the Line","Returning Thrust","Heavenward Impalement"],passives:["Reach Judgement","Shaft Control","Thrust Alignment","Line-Sweep Timing","Spearwall Instinct"],ultScopes:"HHH1S",ults:["Heaven-Piercing Charge","Unbroken Thrustline","The Impaler's Measure","Spearfall Duel","World of the Long Point"],ultStatuses:["rended","rooted","slowed","rended","inspired"]},
    assassin:{category:"Physical Fighter",types:"PPPPPPPPPU",range:2,statuses:["bleeding","blinded","weakened","rended"],moves:["Silent Approach","Vulnerable Point","Vein-Seeking Cut","Shadow Feint","Confirmed Finish"],passives:["Quiet Footfall","Weakpoint Memory","First-Cut Discipline","Escape Route Sense","Execution Patience"],ultScopes:"HH1HS",ults:["Silent End","The Exposed Heart","Hundred Hidden Points","Final Quarry","World Beneath the Guard"],ultStatuses:["bleeding","weakened","blinded","rended","inspired"]},
    trapper:{category:"Physical Fighter",types:"PPPPPPPPPU",range:3,statuses:["rooted","slowed","rended"],moves:["Snaresman's Mark","Anchor Wire","Punji Preparation","Tripline Trigger","Killing-Ground Lure"],passives:["Trigger Patience","Wire Placement","Trap Concealment","Escape Denial","Prepared Ground"],ultScopes:"HHHHS",ults:["Killing Ground","Web of the Prepared","The Triggered Maze","No Safe Footing","World of the Hidden Snare"],ultStatuses:["rooted","slowed","rended","rooted","inspired"]},
    poison:{category:"Physical Fighter",types:"PPPPPPPPPU",range:1,statuses:["poisoned","weakened","rended"],moves:["Coated Opening","Venom Nick","Toxin Reapplication","Bloodstream Feint","Terminal Dose"],passives:["Toxin Potency","Dose Economy","Venom Timing","Antidote Knowledge","Toxin Patience"],ultScopes:"HHH1S",ults:["Venom Sovereign","Cascading Toxin","The Living Antidote","Terminal Sequence","World of the Poisoned Wound"],ultStatuses:["poisoned","weakened","poisoned","rended","inspired"]},
    saboteur:{category:"Physical Fighter",types:"PPPPPPPPPU",range:2,statuses:["weakened","rended","suppressed"],moves:["Equipment Survey","Fastener Sever","Guard Mechanism Jam","Formation Sabotage","Prepared Collapse"],passives:["Weakpoint Inspection","Tool Concealment","Structural Memory","Sabotage Timing","Failure Chain Sense"],ultScopes:"HHH1S",ults:["Collapse the Plan","The Broken Mechanism","Chain of Failures","Fortification's End","World of the Saboteur"],ultStatuses:["weakened","rended","suppressed","rooted","inspired"]},
    shadow:{category:"Physical Fighter",types:"PPPPPPPPPU",range:2,statuses:["blinded","bleeding","disoriented"],moves:["Darkstep Entry","Phase-Cut","Shadow Crossing","False Position","Nightbound Finish"],passives:["Shadow Geometry","Darkness Acclimation","Phase Timing","False-Image Control","Night Pursuit"],ultScopes:"HHH1S",ults:["Night Made Flesh","Blade Between Moments","Hunt Beneath the Dark","Shadow-Edge Dominion","World of the Living Night"],ultStatuses:["blinded","disoriented","bleeding","weakened","inspired"]},
    bow:{category:"Ranged Fighter",types:"RRRRRRRRRR",range:6,statuses:["marked","rended","slowed"],moves:["Hunter's Draw","Split-Feather Shot","Pursuit Arrow","Wind-Read Release","Preyline Volley"],passives:["Draw Consistency","Arrow Memory","Range Estimation","Wind Compensation","Hunter's Patience"],ultScopes:"HHHH1",ults:["Perfect Hunt","Rain of True Arrows","Far Horizon","The Marked Quarry","World of the Arrowfall"],ultStatuses:["marked","rended","slowed","marked","rended"]},
    crossbow:{category:"Ranged Fighter",types:"RRRRRRRRRR",range:7,statuses:["rended","rooted","marked"],moves:["Bolt Seating","Crank-Draw Release","Piercing Bolt","Pinning Trajectory","Reload Punisher"],passives:["Tension Calibration","Bolthead Knowledge","Reload Discipline","Penetration Memory","Stable Bracing"],ultScopes:"HHHH1",ults:["Bolt Beyond Guard","The Unerring Boltstorm","Armourline Piercer","The Pinned Target","World of the Crossbow"],ultStatuses:["rended","rooted","marked","rended","marked"]},
    firearm:{category:"Ranged Fighter",types:"RRRRRRRRRR",range:7,statuses:["stunned","rended","marked"],moves:["Quickdraw Line","Controlled Burst","Recoil-Split Shot","Crossfire Shift","Final Chamber"],passives:["Sight Picture","Recoil Recovery","Trigger Discipline","Reload Economy","Firing-Lane Memory"],ultScopes:"HHHH1",ults:["First Draw, Last Word","Grand Volley","Twin-Horizon Barrage","Perfect Sightline","World of the Last Shot"],ultStatuses:["stunned","rended","marked","rended","marked"]},
    javelin:{category:"Ranged Fighter",types:"RRRRRRRRRR",range:6,statuses:["rended","rooted","slowed"],moves:["Spear-Throw Measure","Line-Piercing Cast","Tethering Throw","Returning Grip","Skyline Impalement"],passives:["Throwing Balance","Trajectory Memory","Grip Recovery","Penetration Judgement","Long Cast Discipline"],ultScopes:"HHHH1",ults:["Skyline Impaler","Spearfall","Leviathan's Hook","The Piercing Horizon","World of the Thrown Spear"],ultStatuses:["rended","rooted","slowed","rended","marked"]},
    throwing:{category:"Ranged Fighter",types:"RRRRRRRRRR",range:5,statuses:["bleeding","marked","rended"],moves:["Snap Release","Returning Arc","Cross-Angle Throw","Ricochet Mark","Hand-to-Hand Volley"],passives:["Release Timing","Returning-Arc Memory","Grip Transition","Angle Calculation","Projectile Rhythm"],ultScopes:"HHHH1",ults:["Thousand Knives","Orbit of Severance","Storm of Returning Axes","The Perfect Ricochet","World of the Returning Blade"],ultStatuses:["bleeding","marked","rended","marked","rended"]},
    ordnance:{category:"Ranged Fighter",types:"RRRRRRRRRR",range:8,statuses:["burning","stunned","rended"],moves:["Fuse Calculation","Fragmentation Pattern","Saturation Throw","Breach Charge","Timed Detonation"],passives:["Fuse Memory","Blast-Radius Judgement","Fragment Patterning","Safe-Throw Discipline","Ordnance Timing"],ultScopes:"HHHHH",ults:["Saturation Pattern","Siegefall","Total Demolition","Grand Ordnance","World of the Falling Payload"],ultStatuses:["burning","stunned","rended","burning","rooted"]},
    dart:{category:"Ranged Fighter",types:"RRRRRRRRRR",range:5,statuses:["poisoned","silenced","slowed"],moves:["Breath-Set Dart","Quiet Needle","Toxin Dart","Throatline Aim","Stillness Volley"],passives:["Breath Control","Needle Balance","Dose Calibration","Quiet Release","Anatomical Aim"],ultScopes:"HHHH1",ults:["Breath of Stillness","The Silent Needle","Venom from Afar","The Unheard Volley","World of the Last Breath"],ultStatuses:["silenced","poisoned","slowed","blinded","poisoned"]},
    precision:{category:"Ranged Fighter",types:"RRRRRRRRRR",range:9,statuses:["marked","rended","weakened"],moves:["Sightline Lock","Breath-Hold Shot","Weakpoint Calculation","Penetrating Release","No-Waste Followup"],passives:["Sight Picture","Breath Economy","Weakpoint Memory","Long-Range Stability","One-Shot Patience"],ultScopes:"HHHH1",ults:["The Last Sight","Perfect Sightline","Shot From Nowhere","Beyond the Worldline","World of Certain Aim"],ultStatuses:["marked","rended","weakened","marked","rended"]},
    fire:{category:"Mage",types:"SSSSCSSSSC",range:7,statuses:["burning","stunned","weakened"],moves:["Kindling Lance","Cinder Spiral","Ignition Brand","Combustion Lattice","Emberfall Formula"],passives:["Flame Control","Ignition Memory","Heat Shaping","Combustion Efficiency","Inferno Geometry"],ultScopes:"HHHHH",ults:["Sunheart Eruption","Worldfire","The Burning Equation","Cinderstorm","World of the First Flame"],ultStatuses:["burning","weakened","stunned","burning","burning"]},
    frost:{category:"Mage",types:"SSSSCSSSSC",range:7,statuses:["frozen","slowed","rended"],moves:["Frost Lance","Rime Cage","Brittle Sigil","Glacial Needle","Shatter Pattern"],passives:["Cold Conduction","Ice Geometry","Rime Density","Freeze Timing","Shatter Precision"],ultScopes:"HHHHH",ults:["Absolute Winter","Glacial Prison","The Shatterfield","Rime Cathedral","World of the Still Frost"],ultStatuses:["frozen","slowed","rended","frozen","frozen"]},
    storm:{category:"Mage",types:"SSSSCSSSSC",range:8,statuses:["stunned","marked","weakened"],moves:["Arc Spark","Conduction Link","Thunderhead Coil","Static Prison","Chain Lightning Formula"],passives:["Conduction Memory","Charge Separation","Arc Control","Storm Reading","Lightning Pathing"],ultScopes:"HHHHH",ults:["Eye of the Worldstorm","Heaven's Circuit","Thunder Crown","Stormglass Rupture","World of the Living Storm"],ultStatuses:["stunned","marked","weakened","stunned","stunned"]},
    earth:{category:"Mage",types:"SSSSCSSSSC",range:6,statuses:["rooted","rended","slowed"],moves:["Stone Needle","Faultline Mark","Pillar Rise","Gravitic Slab","Continental Fracture"],passives:["Stone Resonance","Fault Memory","Pillar Geometry","Seismic Sense","Earthform Stability"],ultScopes:"HHHHH",ults:["Continental Rupture","Living Mountain","The Faultline Crown","Pillarfall","World of the Deep Stone"],ultStatuses:["rooted","rended","slowed","rooted","rended"]},
    water:{category:"Mage",types:"SSSSCSSSSC",range:7,statuses:["slowed","weakened","rooted"],moves:["Pressure Jet","Undertow Lash","Mist Veil Formula","Crushing Current","Abyssal Sphere"],passives:["Pressure Control","Current Reading","Mist Density","Fluid Geometry","Tidal Resonance"],ultScopes:"HHHHH",ults:["Abyssal Tide","World Ocean","The Crushing Current","Tidal Prison","World of the Deep Water"],ultStatuses:["slowed","rooted","weakened","slowed","rooted"]},
    wind:{category:"Mage",types:"SSSSCSSSSC",range:8,statuses:["disoriented","slowed","rended"],moves:["Cutting Gust","Vacuum Thread","Crosswind Lance","Cyclone Bind","Firmament Shear"],passives:["Airflow Reading","Pressure Difference","Current Shaping","Vacuum Stability","Windline Geometry"],ultScopes:"HHHHH",ults:["Breath of the Firmament","Worldwind","The Vacuum Crown","Cyclone Dominion","World of the Unbound Air"],ultStatuses:["disoriented","slowed","rended","rooted","disoriented"]},
    shadow_magic:{category:"Mage",types:"SSSSCSSSSC",range:7,statuses:["blinded","weakened","silenced"],moves:["Umbral Bolt","Darkness Thread","Shadow Anchor","Nightfold Pulse","Connected Shade"],passives:["Shadow Geometry","Darkness Reading","Shade Density","Umbral Focus","Night Resonance"],ultScopes:"HHHHH",ults:["Nightfall Beyond Night","Shadow Dominion","The Blackened Field","Silence of the Deep Shade","World of the Unlit"],ultStatuses:["blinded","weakened","silenced","rooted","blinded"]},
    necromancy:{category:"Mage",types:"SSSSCSSSSC",range:7,statuses:["weakened","cursed","rooted"],moves:["Grave Spark","Bone Suture","Spectral Grasp","Soul Anchor","Tombline Rupture"],passives:["Grave Resonance","Soul Boundary","Bone Geometry","Death-Energy Control","Spectral Memory"],ultScopes:"HHHHH",ults:["First Grave","Kingdom of the Dead","Procession of Lost Names","The Unquiet Host","World Beneath the Barrow"],ultStatuses:["cursed","weakened","rooted","blinded","cursed"]},
    summoning:{category:"Mage",types:"SSSSCSSSSC",range:7,statuses:["marked","weakened","rooted"],moves:["Conjure Familiar","Binding Circle","Linked Incarnation","Manifested Guardian","Calling Sequence"],passives:["Binding Capacity","Summon Coordination","Conjuration Stability","Entity Memory","Calling Efficiency"],ultScopes:"HHHHH",ults:["Thousandfold Calling","Host of the Bound","The Grand Manifestation","Convergence of Summons","World of the Answering Call"],ultStatuses:["marked","rooted","weakened","stunned","marked"]},
    blood_magic:{category:"Mage",types:"SSSSCSSSSC",range:6,statuses:["bleeding","weakened","poisoned"],moves:["Blood Price Lance","Sanguine Seal","Pulse Theft","Crimson Thread","Hemal Rupture"],passives:["Vitality Conversion","Blood-Price Measure","Sanguine Flow","Wound Resonance","Crimson Efficiency"],ultScopes:"HHHHS",ults:["Crimson Genesis","Blood Moon Formula","The Sanguine Equation","Heartline Severance","World of the Living Vein"],ultStatuses:["bleeding","weakened","poisoned","rended","inspired"]},
    curse:{category:"Mage",types:"SSSSCSSSSC",range:7,statuses:["cursed","weakened","suppressed"],moves:["Misfortune Mark","Withering Thread","Hexed Geometry","Debt of Pain","Curse Convergence"],passives:["Curse Persistence","Affliction Timing","Mark Recognition","Hex Link Memory","Withering Efficiency"],ultScopes:"HHHHH",ults:["Thread of Ruin","Curse of the Empty Crown","The Compounding Hex","Causality of Pain","World of the Unanswered Curse"],ultStatuses:["cursed","weakened","suppressed","slowed","cursed"]},
    rune:{category:"Mage",types:"SSSSCSSSSC",range:7,statuses:["rooted","marked","suppressed"],moves:["Runic Etching","Sigil Anchor","Glyph Detonation","Rune Chain","Prepared Array"],passives:["Rune Precision","Inscription Memory","Sigil Stability","Trigger Calculation","Runic Economy"],ultScopes:"HHHHH",ults:["Runic Worldscript","Grand Sigil Array","The Triggered Formula","Runic Cataclysm","World of the Written Rune"],ultStatuses:["rooted","marked","suppressed","stunned","rooted"]},
    void:{category:"Mage",types:"SSSSCSSSSC",range:7,statuses:["silenced","weakened","disoriented"],moves:["Null Lance","Spatial Fold","Void Anchor","Erasure Pulse","Eventless Collapse"],passives:["Nullspace Geometry","Spatial Awareness","Void Stability","Silence Control","Boundary Erasure"],ultScopes:"HHHHH",ults:["Absolute Null","Event Horizon","The Empty Coordinate","Void Without End","World of the Unmade"],ultStatuses:["silenced","weakened","disoriented","rooted","silenced"]},
    elemental:{category:"Mage",types:"SSSSCSSSSC",range:8,statuses:["burning","frozen","stunned","rooted","slowed"],moves:["Primal Ember","Glacial Thread","Storm Convergence","Living Stone","Elemental Interweave"],passives:["Elemental Attunement","Affinity Switching","Primal Balance","Resonance Memory","Convergent Control"],ultScopes:"HHHHH",ults:["Primal Convergence","Sovereign Elemental World","The Fivefold Cataclysm","Elemental Crown","World of the First Elements"],ultStatuses:["burning","frozen","stunned","rooted","slowed"]},
    arcane:{category:"Mage",types:"SSSSCSSSSC",range:7,statuses:["marked","suppressed","weakened"],moves:["Arcane Bolt","Formula Lance","Aether Geometry","Mana Lattice","First-Principle Pulse"],passives:["Formula Memory","Aether Control","Spell Geometry","Arcane Efficiency","Conduit Stability"],ultScopes:"HHHHH",ults:["Perfect Equation","Grand Arcanum","First Principle of Arcana","The Convergent Formula","World of the First Equation"],ultStatuses:["marked","suppressed","weakened","stunned","marked"]},
    spellblade:{category:"Mage",types:"SSSSCSSSSC",range:5,statuses:["rended","marked","weakened"],moves:["Constructed Edge","Runeblade Projection","Arcane Crosscut","Spell-Shaped Thrust","Written-Law Severance"],passives:["Edge Construct Stability","Mana Blade Geometry","Projection Accuracy","Arcane Edge Memory","Arcane Blade Harmony"],ultScopes:"HHH1S",ults:["Blade of the Written Law","The Arcane Edge World","Severed Formula","A Thousand Spell-Cuts","World of the Manifest Blade"],ultStatuses:["rended","marked","weakened","rended","inspired"]},
    triage:{category:"Healer",types:"UUUUUUUUUU",range:4,statuses:["regenerating","cleansed","inspired"],moves:["Rapid Stabilisation","Bleed Control","Emergency Dressing","Trauma Relief","Critical Triage"],passives:["Triage Order","Steady Hands","Wound Recognition","Medical Economy","Emergency Calm"],ultScopes:"AAAAA",ults:["Mass Casualty Protocol","Field Hospital","Grand Triage","Hands That Refuse","World of the Living Ward"],ultStatuses:["regenerating","cleansed","inspired","fortified","regenerating"]},
    nature_heal:{category:"Healer",types:"UUUUUUUUUU",range:5,statuses:["regenerating","cleansed","fortified"],moves:["Herbal Poultice","Living Sap","Rootbound Recovery","Pollen Cleanse","Greenblood Renewal"],passives:["Herbal Knowledge","Plant Resonance","Natural Recovery","Antidote Craft","Living-Growth Memory"],ultScopes:"AAAAA",ults:["Garden of Renewal","Worldtree Sanctuary","Mother's Green World","The Living Canopy","World of the First Spring"],ultStatuses:["regenerating","cleansed","fortified","inspired","regenerating"]},
    divine_heal:{category:"Healer",types:"UUUUUUUUUU",range:5,statuses:["cleansed","fortified","inspired"],moves:["Benediction","Sanctified Wound","Prayer of Mending","Purifying Light","Sacred Restoration"],passives:["Prayer Discipline","Sacred Focus","Benediction Memory","Purity of Spirit","Divine Conduit"],ultScopes:"AAAAA",ults:["Divine Intercession","First Benediction","Heaven's Mercy","Sanctuary Absolute","World of the Blessed Light"],ultStatuses:["fortified","cleansed","inspired","regenerating","fortified"]},
    surgery:{category:"Healer",types:"UUUUUUUUUU",range:3,statuses:["regenerating","cleansed","fortified"],moves:["Precision Suture","Fracture Setting","Deep Wound Repair","Pain Management","Vital Organ Stabilisation"],passives:["Anatomical Precision","Instrument Memory","Surgical Calm","Wound-Depth Judgement","Emergency Procedure"],ultScopes:"AAAAA",ults:["The Perfect Operation","Sculptor of Life","Grand Surgical Repair","The Last Necessary Stitch","World of the Restored Body"],ultStatuses:["regenerating","cleansed","fortified","inspired","regenerating"]},
    spirit_heal:{category:"Healer",types:"UUUUUUUUUU",range:5,statuses:["cleansed","regenerating","inspired"],moves:["Spirit Mend","Soul Stitch","Ancestral Ward","Essence Rebalance","Returning Breath"],passives:["Soul Boundary","Spirit Listening","Essence Memory","Ancestral Conduit","Soul-Repair Knowledge"],ultScopes:"AAAAA",ults:["Choir of Returning Souls","Soul's Homecoming","Redemption of Every Soul","The Returning Chorus","World of the Reclaimed Spirit"],ultStatuses:["cleansed","regenerating","inspired","fortified","regenerating"]},
    life_heal:{category:"Healer",types:"UUUUUUUUUU",range:5,statuses:["regenerating","fortified","cleansed"],moves:["Vitality Pulse","Renewal Thread","Life-Force Transfer","Regrowth Wave","Origin Blessing"],passives:["Vitality Sense","Life-Flow Control","Regeneration Memory","Renewal Efficiency","Living Essence"],ultScopes:"AAAAA",ults:["Origin of Life","Everlasting Renewal","Miracle of the Living","Avatar's World of Spring","Life's Final Answer"],ultStatuses:["regenerating","fortified","cleansed","inspired","regenerating"]},
    blood_heal:{category:"Healer",types:"UUUUUUUUUU",range:4,statuses:["regenerating","fortified","cleansed"],moves:["Vitality Transfusion","Blood-Price Remedy","Sanguine Stitch","Shared Circulation","Emergency Exchange"],passives:["Transfusion Control","Blood Volume Sense","Vitality Accounting","Sanguine Resilience","Exchange Efficiency"],ultScopes:"AAAAA",ults:["Blood Covenant","Crimson Restoration","The Shared Heart","Vitality Without Waste","World of the Sanguine Bond"],ultStatuses:["regenerating","fortified","cleansed","inspired","regenerating"]},
    command:{category:"Support",types:"UCDUCDUCDU",range:5,statuses:["rallied","marked","weakened"],moves:["Rally Signal","Target Designation","Formation Shift","Coordinated Opening","Commander's Reversal"],passives:["Command Presence","Signal Timing","Formation Memory","Threat Assessment","Directive Economy"],ultScopes:"AAHHA",ults:["Grand Command","Checkmate Formation","The Perfect Signal","Sovereign Mandate","World of the Coordinated Host"],ultStatuses:["rallied","inspired","marked","weakened","rallied"]},
    morale:{category:"Support",types:"UCDUCDUCDU",range:5,statuses:["rallied","fearful","weakened"],moves:["Courage Call","Fear Break","Rousing Cadence","Resolve Anchor","Enemy Nerve Shatter"],passives:["Morale Reading","Courage Timing","Fear Resistance","Rally Memory","Resolve Maintenance"],ultScopes:"AAHHA",ults:["Courage Without End","Terror Made Real","Nightmare Procession","The Last Rally","World of Unbroken Resolve"],ultStatuses:["rallied","fortified","fearful","weakened","inspired"]},
    hex:{category:"Support",types:"DCDDCUDCDC",range:6,statuses:["cursed","weakened","suppressed"],moves:["Misfortune Mark","Hex Thread","Bad-Luck Trigger","Weakness Seal","Compounding Affliction"],passives:["Hex Persistence","Curse Recognition","Affliction Timing","Mark Linkage","Misfortune Economy"],ultScopes:"HHHHA",ults:["Hex of the Forsaken","Curse of the Empty Crown","The Compounding Hex","Hexed Causality","World of the Unlucky"],ultStatuses:["cursed","weakened","suppressed","slowed","fortified"]},
    illusion:{category:"Support",types:"DCDUCDUCDC",range:6,statuses:["blinded","disoriented","marked"],moves:["False Position","Mirror Decoy","Perception Fold","Phantom Terrain","Misleading Target"],passives:["Illusion Stability","False-Image Memory","Perception Reading","Decoy Timing","Untrue-Space Geometry"],ultScopes:"HHHHA",ults:["The Untrue World","One Hundred False Selves","Perception's End","The False Battlefield","World of the Unseen Shape"],ultStatuses:["blinded","disoriented","marked","weakened","inspired"]},
    control:{category:"Support",types:"DCDUCDUCDC",range:6,statuses:["rooted","slowed","suppressed"],moves:["Binding Directive","Movement Denial","Area Lock","Forced Reposition","Field Constraint"],passives:["Control Geometry","Binding Memory","Movement Prediction","Containment Timing","Zone Awareness"],ultScopes:"HHHHA",ults:["Web of the Unseen","Thousand Roots","Silence of the Battlefield","The Uncrossable Field","World of Total Control"],ultStatuses:["rooted","slowed","suppressed","weakened","fortified"]},
    enchant:{category:"Support",types:"UCUUCDUCDU",range:5,statuses:["inspired","fortified","rended"],moves:["Weapon Rune","Armour Lattice","Edge Tempering","Resonance Shift","Hostile Gear Fracture"],passives:["Enchanting Precision","Rune Durability","Resonance Memory","Equipment Insight","Layered Enchantment"],ultScopes:"AAHHA",ults:["Enchantment of the First Forge","Grand Enchantment","The Empowered Arsenal","The Broken Armory","World of the Living Forge"],ultStatuses:["inspired","fortified","weakened","rended","rallied"]},
    doom:{category:"Support",types:"DCDDCUDCDC",range:6,statuses:["weakened","cursed","rended"],moves:["Doom Mark","Delayed Consequence","Action Trigger","Fate Debt","Final Thread"],passives:["Trigger Patience","Doom Recognition","Conditional Memory","Consequence Stacking","Fate Calculation"],ultScopes:"HHHHA",ults:["Doom's Final Thread","Thread of Ruin","The Last Consequence","A Thousand Delayed Ends","World of the Certain Doom"],ultStatuses:["weakened","cursed","rended","suppressed","inspired"]},
    suppress:{category:"Support",types:"DCDDCUDCDC",range:6,statuses:["silenced","suppressed","weakened"],moves:["Ability Seal","Casting Interruption","Action Suppression","Silence Pulse","Skill Lock"],passives:["Casting Pattern Recognition","Interruption Timing","Suppression Stability","Silence Memory","Action Denial"],ultScopes:"HHHHA",ults:["Silence of the Battlefield","The Sealed Arsenal","No Second Action","Suppression Field","World Without Skills"],ultStatuses:["silenced","suppressed","weakened","rooted","fortified"]},
    gravity:{category:"Support",types:"DCDDCUDCDC",range:7,statuses:["rooted","slowed","disoriented"],moves:["Gravity Pin","Pull Vector","Weight Shift","Orbit Lock","Compression Well"],passives:["Mass Reading","Vector Memory","Gravity Control","Spatial Anchor","Compression Stability"],ultScopes:"HHHHA",ults:["Event Horizon","The Weight of Worlds","Orbit of the Bound","Gravity Well","World of the Heavy Sky"],ultStatuses:["rooted","slowed","disoriented","weakened","fortified"]},
    fate:{category:"Support",types:"UCDUCDUCDU",range:6,statuses:["marked","weakened","inspired"],moves:["Outcome Mark","Probability Thread","Fortune Redirect","Failure Forewarning","Chosen Moment"],passives:["Probability Sense","Outcome Memory","Fortune Timing","Causality Reading","Fate Thread Stability"],ultScopes:"AAHHA",ults:["Worldline of the Chosen","Blessing Beyond Fate","The Favoured Outcome","Causality Rewritten","World of the Certain Chance"],ultStatuses:["inspired","fortified","weakened","marked","rallied"]}
  });
  const ARCHETYPE_RULES = Object.freeze([
    ["Tank",/footman|militia defender|heavy infantry|man.at.arms|phalanx soldier/i,"infantry"],
    ["Tank",/guard|bodyguard|guardian/i,"interceptor"],
    ["Tank",/sent|sentry|tower guard/i,"watcher"],
    ["Tank",/shield|bulwark|bastion|aegis|worldshield|fortress/i,"shieldwall"],
    ["Tank",/gatekeeper|warden/i,"gatekeeper"],
    ["Tank",/paladin|templar|oathbearer|knight|king of kings/i,"oath"],
    ["Tank",/juggernaut|vanguard|dreadnought/i,"momentum"],
    ["Physical Fighter",/brawler|martial artist|pit fighter|gladiator|club fighter/i,"martial"],
    ["Physical Fighter",/axe|greatweapon/i,"heavy_weapon"],
    ["Physical Fighter",/spear|lancer/i,"spear"],
    ["Physical Fighter",/trapper/i,"trapper"],
    ["Physical Fighter",/poisoner/i,"poison"],
    ["Physical Fighter",/saboteur/i,"saboteur"],
    ["Physical Fighter",/assassin|cutthroat|knifeman|cutpurse|nightstalker|deathstalker|shadowblade|phantom blade|soul assassin|living shadow/i,"assassin"],
    ["Physical Fighter",/shadow/i,"shadow"],
    ["Physical Fighter",/sword|blade|duelist|weaponmaster|champion/i,"blade"],
    ["Physical Fighter",/.*/,"martial"],
    ["Ranged Fighter",/grenadier|bombard|artillery|demolition/i,"ordnance"],
    ["Ranged Fighter",/blowgun/i,"dart"],
    ["Ranged Fighter",/crossbow/i,"crossbow"],
    ["Ranged Fighter",/pistol|musketeer|rifle|gunslinger|repeater/i,"firearm"],
    ["Ranged Fighter",/javelin|harpoon/i,"javelin"],
    ["Ranged Fighter",/knife thrower|axe thrower|chakram/i,"throwing"],
    ["Ranged Fighter",/deadeye|marksman|sharpshooter|death.s reach|phantom marksman/i,"precision"],
    ["Ranged Fighter",/.*/,"bow"],
    ["Mage",/elementalist|elemental sovereign/i,"elemental"],
    ["Mage",/fire|pyro/i,"fire"],
    ["Mage",/frost|ice|cryo/i,"frost"],
    ["Mage",/storm|electro|lightning/i,"storm"],
    ["Mage",/earth|geo/i,"earth"],
    ["Mage",/water|hydro/i,"water"],
    ["Mage",/wind/i,"wind"],
    ["Mage",/shadow/i,"shadow_magic"],
    ["Mage",/necrom|death magic|soul reaper/i,"necromancy"],
    ["Mage",/summon|spirit caller/i,"summoning"],
    ["Mage",/blood/i,"blood_magic"],
    ["Mage",/curse/i,"curse"],
    ["Mage",/rune/i,"rune"],
    ["Mage",/void|worldbreaker/i,"void"],
    ["Mage",/spellblade/i,"spellblade"],
    ["Mage",/.*/,"arcane"],
    ["Healer",/blood healer/i,"blood_heal"],
    ["Healer",/herbal|nature|druid/i,"nature_heal"],
    ["Healer",/priest|cleric|paladin|saint|blessed/i,"divine_heal"],
    ["Healer",/chirurgeon|surg|bone mender/i,"surgery"],
    ["Healer",/spirit|soul|resurrection|redeemer/i,"spirit_heal"],
    ["Healer",/life|vital|regenerat|miracle|avatar/i,"life_heal"],
    ["Healer",/.*/,"triage"],
    ["Support",/banner|drummer|signal|tactician|commander|archon|war controller|standard bearer/i,"command"],
    ["Support",/fear|intimid|encourag/i,"morale"],
    ["Support",/hex|curse|enfeebler/i,"hex"],
    ["Support",/illusion|distractor/i,"illusion"],
    ["Support",/gravity/i,"gravity"],
    ["Support",/snare|entangler|battlefield shaper/i,"control"],
    ["Support",/enchant/i,"enchant"],
    ["Support",/doom|plague/i,"doom"],
    ["Support",/suppress/i,"suppress"],
    ["Support",/fate/i,"fate"],
    ["Support",/.*/,"command"]
  ]);
  function skillArchetypeFor(name,category){
    const text=String(name||"").toLowerCase();
    return ARCHETYPE_RULES.find(rule=>rule[0]===category&&rule[1].test(text))?.[2]||
      (category==="Tank"?"infantry":category==="Physical Fighter"?"martial":category==="Ranged Fighter"?"bow":category==="Mage"?"arcane":category==="Healer"?"triage":"command");
  }
  function archetypeActiveTypes(plan,category){
    const decode={P:"physical",R:"ranged",S:"spell",C:"control",D:"debuff",U:"support"};
    return String(plan.types||"").split("").slice(0,10).map(code=>decode[code]||"physical");
  }
  const AURA_KNIGHT_ACTIVE = Object.freeze([
    {name:"Crescent Severance",description:"Crescent Severance: Projects a crescent-shaped Aura Blade slash. Has a 35% chance to Rend the target.",actionType:"ranged",damageMultiplier:1.45,range:5,costs:{hp:0,stamina:14,mana:18},isMagical:true,statusEffects:[{key:"rended",chance:.35,amount:12}]},
    {name:"Horizon Split",description:"Horizon Split: Unleashes a powerful projected Aura Blade slash. Has a 30% chance to Weaken the target.",actionType:"ranged",damageMultiplier:1.58,range:6,costs:{hp:0,stamina:18,mana:24},isMagical:true,statusEffects:[{key:"weakened",chance:.3,amount:12}]},
    {name:"Armor-Splitting Draw",description:"Armor-Splitting Draw: Draws the longsword through a nearby enemy with an aura-coated cut. Has a 65% chance to Rend the target.",actionType:"physical",damageMultiplier:1.78,range:1,costs:{hp:0,stamina:26,mana:22},isMagical:true,statusEffects:[{key:"rended",chance:.65,amount:18}]},
    {name:"Thousandfold Cut",description:"Thousandfold Cut: Delivers a rapid succession of close-range sword cuts. Has a 40% chance to cause Bleeding.",actionType:"physical",damageMultiplier:1.48,range:1,costs:{hp:0,stamina:24,mana:8},isMagical:false,statusEffects:[{key:"bleeding",chance:.4,amount:12}]},
    {name:"Flash Advance",description:"Flash Advance: Surges forward with an aura-empowered step and strikes a nearby enemy. Has a 25% chance to Disorient the target.",actionType:"physical",damageMultiplier:1.34,range:2,costs:{hp:0,stamina:16,mana:14},isMagical:true,statusEffects:[{key:"disoriented",chance:.25,duration:1}]},
    {name:"Returning Edge",description:"Returning Edge: Sends a curved Aura Blade slash toward a distant enemy. Has a 50% chance to Mark the target for 2 turns.",actionType:"ranged",damageMultiplier:1.38,range:5,costs:{hp:0,stamina:12,mana:16},isMagical:true,statusEffects:[{key:"marked",chance:.5,duration:2}]},
    {name:"Severing Line",description:"Severing Line: Channels aura through the longsword to deliver a focused straight-line cut. Has a 35% chance to Weaken the target.",actionType:"physical",damageMultiplier:1.62,range:1,costs:{hp:0,stamina:22,mana:12},isMagical:true,statusEffects:[{key:"weakened",chance:.35,amount:14}]},
    {name:"Sword Echo",description:"Sword Echo: Releases a projected sword echo that travels outward toward a distant enemy. Has a 30% chance to Rend the target.",actionType:"ranged",damageMultiplier:1.42,range:4,costs:{hp:0,stamina:14,mana:18},isMagical:true,statusEffects:[{key:"rended",chance:.3,amount:10}]},
    {name:"Aura Mantle",description:"Aura Mantle: Surrounds the knight in a hardened mana aura, granting Fortified and Powered Up for 2 turns.",actionType:"support",targetMode:"self",damageMultiplier:null,range:1,costs:{hp:0,stamina:0,mana:24},isMagical:true,statusEffects:[{key:"fortified",chance:1,duration:2},{key:"powered_up",chance:1,duration:2}]},
    {name:"Body of the Unbroken Star",description:"Body of the Unbroken Star: Channels aura through the knight's body, granting Hasted and Inspired for 2 turns.",actionType:"support",targetMode:"self",damageMultiplier:null,range:1,costs:{hp:0,stamina:12,mana:28},isMagical:true,statusEffects:[{key:"hastened",chance:1,duration:2},{key:"inspired",chance:1,duration:2}]}
  ]);
  const AURA_KNIGHT_PASSIVES = Object.freeze([
    "Aura Perception","Longsword Harmony","Mental Projection","Mana Circulation","Edge Coherence",
    "Step Between Blades","Resolute Image","Aura Efficiency","Unbroken Focus","World's Core"
  ]);
  const AURA_KNIGHT_ULTIMATES = Object.freeze([
    {name:"World of the Last Flame",actionType:"ranged",ultimateEffect:{kind:"standard_ultimate",scope:"all_hostiles",statusKeys:["burning"],duration:3},costs:{hp:0,stamina:45,mana:70},baseDamage:0,damageMultiplier:2.15,range:8,isMagical:true},
    {name:"World of the Unanswered Vow",actionType:"physical",ultimateEffect:{kind:"standard_ultimate",scope:"one_target",statusKeys:["rended"],duration:2},costs:{hp:0,stamina:65,mana:80},damageMultiplier:4.2,range:1,isMagical:false},
    {name:"World of the Absolute Edge",actionType:"physical",ultimateEffect:{kind:"standard_ultimate",scope:"one_target",statusKeys:["rended","weakened"],duration:2},costs:{hp:0,stamina:55,mana:90},damageMultiplier:4.5,range:1,isMagical:false},
    {name:"World of a Thousand Steps",actionType:"support",targetMode:"self",ultimateEffect:{kind:"standard_ultimate",scope:"self",statusKeys:["hastened","inspired","powered_up"],duration:2},costs:{hp:0,stamina:55,mana:65},range:1,isMagical:true},
    {name:"World of the Distant Horizon",actionType:"ranged",ultimateEffect:{kind:"standard_ultimate",scope:"all_hostiles",statusKeys:["rended","marked"],duration:2},costs:{hp:0,stamina:50,mana:85},damageMultiplier:2.8,range:9,isMagical:true}
  ]);
  function titleWords(value){return String(value||"").replace(/[-_/]+/g," ").split(/\s+/).filter(Boolean).map(word=>word.charAt(0).toUpperCase()+word.slice(1)).join(" ");}
  function themeLabel(profile){
    const first=String(profile?.focus||"").split(/[;,]/)[0].trim();
    const words=first.match(/[A-Za-z0-9'-]+/g)||[];
    const filtered=words.filter(word=>!["a","an","and","the","of","with","for","to","from","by","on","in","use","uses","using","based"].includes(word.toLowerCase()));
    const picked=filtered.slice(-2).join(" ")||profile.className;
    return titleWords(picked);
  }
  function authoredStatus(profile,category,index,actionType){
    const theme=(profile.className+" "+profile.focus+" "+profile.ultimate).toLowerCase();
    if(actionType==="support"){
      if(category==="Healer"){
        if([2,7].includes(index))return [{key:"cleansed",chance:1,duration:1}];
        if([3,8].includes(index))return [{key:"regenerating",chance:1,amount:12,duration:2}];
        if(index===5)return [{key:"inspired",chance:1,duration:2}];
        return [];
      }
      if(category==="Tank")return [{key:index===8?"encouraged":"fortified",chance:1,duration:2}];
      if(category==="Physical Fighter"||category==="Ranged Fighter")return [{key:index===8?"hastened":"powered_up",chance:1,duration:2}];
      return [{key:["rallied","inspired","hastened","encouraged"][index%4],chance:1,duration:2}];
    }
    let key=null;
    if(/poison|plague|venom|toxin|infection/.test(theme))key="poisoned";
    else if(/fire|flame|pyro|burn|ember/.test(theme))key="burning";
    else if(/frost|ice|cryo|winter|glacier/.test(theme))key="frozen";
    else if(/storm|lightning|electro|thunder/.test(theme))key="stunned";
    else if(/shadow|night|illusion|phantom/.test(theme))key="blinded";
    else if(/trap|snare|entang|root|gravity|gatekeeper/.test(theme))key="rooted";
    else if(/curse|hex|doom|enfeeb|suppress/.test(theme))key="weakened";
    else if(/fear|intimid|terror/.test(theme))key="fearful";
    else if(actionType==="control")key=["rooted","slowed","suppressed","disoriented"][index%4];
    else if(index===2)key="bleeding";
    else if(index===4)key="weakened";
    if(!key)return [];
    const amount=["burning","poisoned","bleeding"].includes(key)?10+index*2:0;
    return [{key,chance:category==="Mage"?.72:.35,amount:amount||undefined,duration:["rooted","frozen","stunned","blinded","fearful","slowed","suppressed","disoriented"].includes(key)?1+index%2:undefined}];
  }
  function authoredActiveTypes(category){
    return (ACTIVE_TYPES[category]||ACTIVE_TYPES["Physical Fighter"]).slice();
  }
  function authoredCosts(category,actionType,index,classIdValue){
    let costs={hp:0,stamina:0,mana:0};
    if(actionType==="physical"||actionType==="ranged")costs.stamina=9+index*2;
    else if(actionType==="spell"||actionType==="control"||actionType==="debuff")costs.mana=9+index*2;
    else if(category==="Tank"||category==="Physical Fighter"||category==="Ranged Fighter")costs.stamina=7+index*2;
    else costs.mana=8+index*2;
    if(classIdValue==="blood_mage"&&[3,6,8].includes(index)){costs.hpPercent=.04+index*.003;costs.mana+=6;}
    if(classIdValue==="blood_healer"&&[1,4,8].includes(index)){costs.hpPercent=.035+index*.002;costs.mana+=5;}
    if(classIdValue==="oathbearer"&&index===9){costs.hpPercent=.05;costs.stamina+=8;}
    if(classIdValue==="soul_assassin"&&index===7){costs.hpPercent=.035;costs.stamina+=10;}
    return costs;
  }
  const STATUS_DISPLAY_NAMES = Object.freeze({
    bleeding:"Bleeding",pain:"Pain",fracture:"Fracture",poisoned:"Poison",regenerating:"Regeneration",wither:"Wither",
    rended:"Rend",weakened:"Weaken",disoriented:"Disorientation",suppressed:"Suppression",enraged:"Enrage",
    crippled:"Cripple",mana_sickness:"Mana Sickness",cursed:"Curse",rooted:"Root",silenced:"Silence",
    stunned:"Stun",blinded:"Blind",frozen:"Freeze",slowed:"Slow",fearful:"Fear",petrified:"Petrification",
    burning:"Burning",hexed:"Hex",marked:"Mark",inspired:"Inspired",rallied:"Rally",cleansed:"Cleanse",
    taunted:"Taunt",fortified:"Fortified",encouraged:"Encouraged",powered_up:"Powered Up",hastened:"Haste"
  });
  const BENEFICIAL_STATUS_KEYS = new Set(["regenerating","inspired","rallied","cleansed","fortified","encouraged","powered_up","hastened"]);
  const STATUS_SKILL_NAMES = Object.freeze({
    bleeding:"Bleeding Cut",pain:"Pain Strike",fracture:"Fracturing Blow",poisoned:"Venom Strike",
    regenerating:"Renewal Pulse",wither:"Withering Touch",rended:"Armor Break",weakened:"Weakening Strike",
    disoriented:"Disorienting Feint",suppressed:"Suppressing Strike",enraged:"Rage Drive",crippled:"Crippling Blow",
    mana_sickness:"Mana Break",cursed:"Curse Mark",rooted:"Binding Strike",silenced:"Silencing Cut",
    stunned:"Staggering Strike",blinded:"Blinding Feint",frozen:"Frost Bind",slowed:"Hamstring",
    fearful:"Terror Pulse",petrified:"Stonebind",burning:"Ignition Burst",hexed:"Hex Mark",
    marked:"Marked Shot",inspired:"Battle Focus",rallied:"Rallying Cry",cleansed:"Purifying Touch",
    taunted:"Taunting Challenge",fortified:"Fortifying Guard",encouraged:"Courage Surge",
    powered_up:"Power Surge",hastened:"Quickstep"
  });
  const ACTIVE_NAME_FALLBACKS = Object.freeze({
    "Tank":["Advance","Brace","Interpose","Countermarch","Challenge","Guard Break","Holdfast","Guard Rotation","Reprisal","Last Bastion"],
    "Physical Fighter":["Opening Cut","Driving Assault","Feinting Step","Counterstrike","Guard Break","Pursuit Cut","Sweeping Form","Pressure Sequence","Finishing Cut","Apex Form"],
    "Ranged Fighter":["Quick Release","Piercing Shot","Repositioning Volley","Marked Shot","Suppressing Fire","Penetrating Barrage","Ricochet Line","Precision Burst","Pursuit Shot","Apex Trajectory"],
    "Mage":["First Invocation","Arcane Lance","Conduit Shift","Overload Pulse","Binding Formula","Chain Invocation","Domain Pulse","Spell Collapse","Ruinous Formula","Apex Incantation"],
    "Healer":["Rapid Triage","Restorative Touch","Purifying Rite","Regenerative Flow","Vitality Transfer","Protective Benediction","Deep Restoration","Cleansing Wave","Renewal Circle","Life's Answer"],
    "Support":["Command Signal","Tactical Feint","Weakening Mark","Binding Directive","Rallying Edict","Disruption Pattern","Protective Array","Field Reversal","Coordinated Response","Final Directive"]
  });

  function uniqueSkillNames(names,fallbacks=[]){
    const used=new Set();
    return names.map((raw,index)=>{
      let title=String(raw||"").trim();
      if(!title||used.has(title))title=String(fallbacks[index]||"").trim();
      if(!title||used.has(title))title="Skill "+(index+1);
      let candidate=title,suffix=2;
      while(used.has(candidate))candidate=title+" "+suffix++;
      used.add(candidate);
      return candidate;
    });
  }
  function activeSkillNamesFor(plan,category){
    const fallbacks=ACTIVE_NAME_FALLBACKS[category]||ACTIVE_NAME_FALLBACKS["Physical Fighter"];
    const moves=Array.isArray(plan?.moves)?plan.moves:[];
    const statuses=Array.isArray(plan?.statuses)?plan.statuses:[];
    const names=Array.from({length:10},(_,i)=>{
      if(i<5)return moves[i]||fallbacks[i];
      const status=statuses.length?statuses[(i-5)%statuses.length]:null;
      return STATUS_SKILL_NAMES[status]||fallbacks[i];
    });
    return uniqueSkillNames(names,fallbacks);
  }
  function passiveSkillNamesFor(plan,category){
    const authored=AUTHORED_PASSIVE_SUFFIXES[category]||AUTHORED_PASSIVE_SUFFIXES["Physical Fighter"];
    const names=[...(Array.isArray(plan?.passives)?plan.passives.slice(0,5):[]),...authored.slice(5,10)];
    return uniqueSkillNames(names,authored);
  }
  function formatPercent(value){
    const rounded=Math.round(Number(value||0)*10)/10;
    return (Number.isInteger(rounded)?String(rounded):rounded.toFixed(1))+"%";
  }
  function displayStatus(effect){
    return STATUS_DISPLAY_NAMES[effect?.key]||String(effect?.key||"effect").replace(/_/g," ").replace(/\b\w/g,ch=>ch.toUpperCase());
  }
  function statusEffectSentence(effect,targetMode=""){
    const key=String(effect?.key||"");
    const status=displayStatus(effect);
    const duration=Number(effect?.duration)>0?" for "+Number(effect.duration)+" turn"+(Number(effect.duration)===1?"":"s"):"";
    const chance=Number.isFinite(Number(effect?.chance))?Math.max(0,Math.min(1,Number(effect.chance))):1;
    let action;
    if(key==="cleansed")action=targetMode==="self"?"cleanses the user":"cleanses the recipient";
    else if(BENEFICIAL_STATUS_KEYS.has(key))action="grants "+status+" to "+(targetMode==="self"?"the user":"the recipient");
    else action="inflicts "+status+" on the target";
    return chance<.999
      ?"Has a "+Math.round(chance*100)+"% chance to "+action+duration+"."
      :action.charAt(0).toUpperCase()+action.slice(1)+duration+".";
  }
  function targetRangeSentence(skill){
    if(skill?.targetMode==="self"||skill?.ultimateEffect?.scope==="self")return "";
    const range=Math.max(0,Math.floor(Number(skill?.range)||0));
    return range>0?"Target range: up to "+range+" tile"+(range===1?"":"s")+".":"";
  }
  function describeActiveSkill(skill){
    const type=String(skill?.actionType||"").toLowerCase();
    let action;
    if(skill?.targetMode==="self")action="Strengthens the user.";
    else if(Number(skill?.baseHealing)>0)action="Restores "+Number(skill.baseHealing)+" base HP to an ally.";
    else if(Number(skill?.baseShield)>0)action="Creates a "+Number(skill.baseShield)+"-point shield on an ally.";
    else if(type==="physical")action="Makes a close-range weapon strike using a "+Number(skill.damageMultiplier||1).toFixed(2)+"× damage multiplier.";
    else if(type==="ranged")action="Launches a ranged attack using a "+Number(skill.damageMultiplier||1).toFixed(2)+"× damage multiplier.";
    else if(type==="spell")action="Casts an offensive spell for "+Number(skill.baseDamage||0)+" base magical damage.";
    else if(type==="control"||type==="debuff")action="Disrupts the target with a control effect.";
    else if(type==="support")action="Applies a targeted support effect.";
    else action="Performs a class-specific combat action.";
    const statuses=(Array.isArray(skill?.statusEffects)?skill.statusEffects:[]).map(effect=>statusEffectSentence(effect,skill?.targetMode||""));
    const extras=[action,...statuses,targetRangeSentence(skill)].filter(Boolean);
    return String(skill?.name||"Skill")+": "+extras.join(" ");
  }
  function describePassiveSkill(skill){
    const modifiers=skill?.modifiers&&typeof skill.modifiers==="object"?skill.modifiers:{};
    const sentences=[];
    for(const [key,raw] of Object.entries(modifiers)){
      const value=Number(raw);
      if(!Number.isFinite(value))continue;
      const multiplierPercent=(v)=>formatPercent(v>1?(v-1)*100:v*100);
      if(key==="physicalDamageMultiplier")sentences.push("increases physical damage dealt by "+multiplierPercent(value));
      else if(key==="magicDamageMultiplier")sentences.push("increases magical damage dealt by "+multiplierPercent(value));
      else if(key==="damageMultiplier")sentences.push("increases overall damage dealt by "+multiplierPercent(value));
      else if(key==="affinityDamageMultiplier")sentences.push("increases affinity-aligned damage by "+multiplierPercent(value));
      else if(key==="healingMultiplier")sentences.push("increases healing performed by "+multiplierPercent(value));
      else if(key==="healingReceivedMultiplier")sentences.push("increases healing received by "+multiplierPercent(value));
      else if(key==="staminaCostMultiplier")sentences.push("reduces stamina costs by "+formatPercent(value<0?-value*100:(1-value)*100));
      else if(key==="manaCostMultiplier")sentences.push("reduces mana costs by "+formatPercent(value<0?-value*100:(1-value)*100));
      else if(key==="damageReduction")sentences.push("reduces incoming damage by "+formatPercent(value*100));
      else if(key==="statusResistance")sentences.push("increases status resistance by "+formatPercent(value*100));
      else if(key==="accuracy")sentences.push("adds "+value+" percentage points to skill accuracy");
      else if(key==="evasion")sentences.push("adds "+value+" points to evasion");
      else sentences.push("modifies "+key.replace(/([A-Z])/g," $1").toLowerCase()+" by "+value);
    }
    return String(skill?.name||"Passive")+": "+(sentences.length?sentences.join("; "):"provides its recorded class passive bonus")+".";
  }
  const AURA_WORLD_DESCRIPTIONS=Object.freeze({
    flame_world:"Creates a flame domain that burns all hostiles for 3 turns.",
    revenge_execution:"Selects one active enemy character and guarantees that character's death; bosses are valid targets.",
    absolute_edge_world:"Creates a 2-turn sword domain that ignores armour and repeatedly rends hostiles.",
    thousand_steps_world:"Empowers the user for 2 turns with Haste, Inspired, and Powered Up, and grants 4 additional BP.",
    horizon_blade_world:"Projects an Aura Blade across all hostiles, dealing continuing damage and applying Rend and Mark for 2 turns."
  });
  function describeUltimateSkill(skill){
    const effect=skill?.ultimateEffect||{},scope=String(effect.scope||"all_hostiles");
    const special=AURA_WORLD_DESCRIPTIONS[effect.kind];
    const parts=[];
    if(special)parts.push(special);
    else{
      if(scope==="self")parts.push("Affects the user.");
      else if(scope==="one_target")parts.push("Targets one enemy character.");
      else if(scope==="all_allies")parts.push("Affects all allies.");
      else if(scope==="all_hostiles")parts.push("Affects all hostile characters.");
      else parts.push("Affects the defined target area.");
      if(effect.guaranteedKill)parts.push("Guarantees the selected active enemy character's death, including bosses.");
      else if(effect.ignoreArmor)parts.push("Ignores armour.");
      if(Number(skill?.damageMultiplier)>0)parts.push("Uses a "+Number(skill.damageMultiplier).toFixed(2)+"× damage multiplier.");
      else if(Number(skill?.baseDamage)>0)parts.push("Deals "+Number(skill.baseDamage)+" base magical damage.");
      if(Number(skill?.baseHealing)>0)parts.push("Restores "+Number(skill.baseHealing)+" base HP.");
      if(Number(skill?.baseShield)>0)parts.push("Creates "+Number(skill.baseShield)+" shield points.");
      if(Number(effect.damageScale)>0)parts.push("Deals continuing damage while the effect persists.");
      if(Number(effect.bonusBP)>0)parts.push("Grants "+Number(effect.bonusBP)+" additional BP.");
      const statuses=Array.isArray(effect.statusKeys)?effect.statusKeys:[];
      if(statuses.length){
        const statusText=statuses.map(key=>STATUS_DISPLAY_NAMES[key]||String(key).replace(/_/g," ")).join(" and ");
        parts.push("Applies "+statusText+(Number(effect.duration)>0?" for "+Number(effect.duration)+" turns.":"."));
      }else if(Number(effect.duration)>0)parts.push("Lasts "+Number(effect.duration)+" turns.");
    }
    const range=targetRangeSentence(skill);
    if(range)parts.push(range);
    return String(skill?.name||"Ultimate")+": "+parts.join(" ");
  }
  function appendTargetRange(description,skill){
    const range=targetRangeSentence(skill);
    return [String(description||"").trim(),range].filter(Boolean).join(" ");
  }

  function unprefixedSkillNames(values){
    return uniqueSkillNames(Array.isArray(values)?values:[]);
  }
  function classTheme(profile,name){return String(profile?.skillTheme||profile?.theme||name).trim();}
  function buildAuthoredRoster(c,profile){
    const name=className(c),id=classId(c),category=profile.category,rank=String(c?.rank||c?.classRank||c?.class_rank||"F").toUpperCase();
    const archetype=id==="aura_knight"?"blade":(profile.archetype||skillArchetypeFor(name,category));
    const plan=CLASS_SKILL_ARCHETYPES[archetype]||CLASS_SKILL_ARCHETYPES[
      category==="Tank"?"infantry":category==="Physical Fighter"?"martial":category==="Ranged Fighter"?"bow":category==="Mage"?"arcane":category==="Healer"?"triage":"command"
    ];
    const types=Array.isArray(profile.activeSkillTypes)&&profile.activeSkillTypes.length===10
      ?profile.activeSkillTypes.slice()
      :archetypeActiveTypes(plan,category);
    const theme=classTheme(profile,name);
    const activeNames=Array.isArray(profile.activeSkillNames)&&profile.activeSkillNames.length===10
      ?profile.activeSkillNames.slice()
      :activeSkillNamesFor(plan,category);
    const passiveNames=Array.isArray(profile.passiveSkillNames)&&profile.passiveSkillNames.length===10
      ?profile.passiveSkillNames.slice()
      :passiveSkillNamesFor(plan,category);
    const active=types.map((actionType,i)=>{
      const costs=profile.allStaminaOnly
        ?{hp:0,stamina:12+i*3,mana:0}
        :authoredCosts(category,actionType,i,id),physical=actionType==="physical"||actionType==="ranged",
        spell=actionType==="spell"||actionType==="control"||actionType==="debuff";
      let statusKey=plan.statuses[i%plan.statuses.length];
      let statusEffects=[];
      if(actionType==="support"&&category==="Healer"){
        if([2,6].includes(i))statusEffects=[{key:"cleansed",chance:1,duration:1}];
        else if([3,7,9].includes(i))statusEffects=[{key:"regenerating",chance:1,amount:12+i,duration:2}];
        else statusEffects=[{key:statusKey||"inspired",chance:1,duration:2}];
      }else if(actionType==="support"&&(category==="Physical Fighter"||category==="Ranged Fighter")){
        statusEffects=[{key:i%2===0?"hastened":"powered_up",chance:1,duration:2}];
      }else if(actionType==="support"&&category==="Tank"){
        statusEffects=[{key:i%2===0?"fortified":"rallied",chance:1,duration:2}];
      }else if(actionType==="support"&&category==="Support"){
        statusEffects=[{key:statusKey||"inspired",chance:1,duration:2}];
      }else if(statusKey){
        const amount=["burning","poisoned","bleeding","rended"].includes(statusKey)?10+i*2:undefined;
        statusEffects=[{key:statusKey,chance:spell?.72:.4,amount,duration:["rooted","frozen","stunned","blinded","fearful","slowed","suppressed","disoriented","silenced"].includes(statusKey)?1+i%2:2}];
      }
      const healSlots=category==="Healer"?[0,1,3,5,7,9]:[];
      const shieldSlots=category==="Tank"?[4,6,8]:category==="Healer"?[4,6,8]:category==="Support"?[0,6]:[];
      const baseHealing=healSlots.includes(i)?12+i*4:
        Array.isArray(profile.activeHealingSlots)&&profile.activeHealingSlots.includes(i)?44+i*6:0;
      const baseShield=shieldSlots.includes(i)?24+i*5:0;
      const selfBuff=actionType==="support"&&(category==="Physical Fighter"||category==="Ranged Fighter")||category==="Healer"&&i===8&&baseShield>0;
      const skill={
        id:id+".active."+String(i+1).padStart(2,"0"),name:activeNames[i],description:"",
        classId:id,className:name,category,kind:"active",actionType,
        damageMultiplier:physical?Number((1.08+(i%5)*.12+(plan.damageBonus||0)).toFixed(2)):null,
        baseDamage:spell?Math.round((plan.baseDamage||14)+(i%5)*5):0,
        baseHealing,baseShield,targetMode:selfBuff?"self":undefined,targetLimit:category==="Healer"&&baseShield>0?(i===6?3:1):undefined,shieldDuration:category==="Healer"&&baseShield>0?1:undefined,isMagical:spell,
        accuracy:actionType==="physical"?100:actionType==="ranged"?90:actionType==="spell"?80:actionType==="control"||actionType==="debuff"?70:100,
        affinity:profile.affinity||elementFor(i,hashSeed(id)%6),
        resource:costs.stamina&&costs.mana?"mixed":costs.hpPercent||costs.hp?"hp":costs.stamina?"stamina":costs.mana?"mana":"none",
        costs,hpCost:costs.hp||0,hpCostPercent:costs.hpPercent||0,staminaCost:costs.stamina||0,manaCost:costs.mana||0,
        bpCost:Math.min(6,1+Math.floor(i/2)),
        range:actionType==="physical"?Math.max(1,Number(plan.range)||1):actionType==="ranged"?Math.max(4,Number(plan.range)||5):actionType==="spell"?Math.max(4,Number(plan.range)||5):actionType==="control"||actionType==="debuff"?Math.max(3,Number(plan.range)||4):3,
        statusEffects,tags:[category.toLowerCase().replace(/ /g,"_"),"class_skill",actionType,id,archetype,...(statusEffects.length?["control"]:[])]
      };
      const leftSlots=Array.isArray(profile.leftHandSkillSlots)?profile.leftHandSkillSlots:[];
      if(leftSlots.includes(i)&&Array.isArray(profile.dualWieldWeaponTypes)&&profile.dualWieldWeaponTypes[1]){
        skill.weaponHand="left";skill.requiredWeaponType=profile.dualWieldWeaponTypes[1];
      }
      const override=Array.isArray(profile.activeSkillOverrides)?profile.activeSkillOverrides[i]:null;
      if(override&&typeof override==="object")Object.assign(skill,override);
      if(profile.allStaminaOnly){skill.costs={hp:0,stamina:12+i*3,mana:0};skill.hpCost=0;skill.hpCostPercent=0;skill.staminaCost=skill.costs.stamina;skill.manaCost=0;skill.resource="stamina";}
      skill.description=describeActiveSkill(skill);
      return skill;
    });
    if(id==="aura_knight"){
      active.splice(0,active.length,...AURA_KNIGHT_ACTIVE.map((skill,i)=>({
        id:id+".active."+String(i+1).padStart(2,"0"),classId:id,className:name,category,kind:"active",
        accuracy:skill.actionType==="physical"?100:skill.actionType==="ranged"?90:100,affinity:null,
        bpCost:Math.min(6,1+Math.floor(i/2)),statusEffects:[],tags:[category.toLowerCase().replace(/ /g,"_"),"class_skill",skill.actionType,"aura_blade"],...skill,
        hpCost:Number(skill.costs?.hp)||0,hpCostPercent:Number(skill.costs?.hpPercent)||0,
        staminaCost:Number(skill.costs?.stamina)||0,manaCost:Number(skill.costs?.mana)||0,resource:"mixed",
        description:appendTargetRange(skill.description,skill)
      })));
    }
    const passives=id==="aura_knight"?AURA_KNIGHT_PASSIVES.map((value,i)=>({
      id:id+".passive."+String(i+1).padStart(2,"0"),name:value,description:"",
      classId:id,className:name,category,kind:"passive",affinity:null,
      modifiers:PASSIVE_MODIFIERS["Physical Fighter"][i],tags:["physical_fighter","passive","aura_knight"]
    })) : passiveNames.map((suffix,i)=>({
      id:id+".passive."+String(i+1).padStart(2,"0"),name:suffix,description:"",
      classId:id,className:name,category,kind:"passive",affinity:profile.affinity||elementFor(i,hashSeed(id)%6),
      modifiers:PASSIVE_MODIFIERS[category][i],tags:[category.toLowerCase().replace(/ /g,"_"),"passive",id,archetype]
    }));
    for(const passive of passives)passive.description=describePassiveSkill(passive);
    let ultimates;
    if(id==="aura_knight"){
      const auraWorlds=[
        {name:"World of the Last Flame",scope:"all_hostiles",actionType:"physical",statusKeys:["burning"],duration:3,damageScale:1.0},
        {name:"World of the Unanswered Vow",scope:"one_target",actionType:"physical",statusKeys:["rended"],duration:2,damageScale:2.8},
        {name:"World of the Absolute Edge",scope:"one_target",actionType:"physical",statusKeys:["rended","weakened"],duration:2,damageScale:3.0},
        {name:"World of a Thousand Steps",scope:"self",actionType:"support",statusKeys:["hastened","inspired","powered_up"],duration:3,damageScale:0},
        {name:"World of the Distant Horizon",scope:"all_hostiles",actionType:"ranged",statusKeys:["rended","marked"],duration:2,damageScale:1.5}
      ];
      ultimates=auraWorlds.map((u,i)=>{
        const mechanicId=id+".ultimate."+String(i+1).padStart(2,"0");
        const effect={kind:"standard_ultimate",scope:u.scope,statusKeys:u.statusKeys,duration:u.duration,
          persistent:u.scope==="all_hostiles",damageScale:u.damageScale,mechanicId,signature:profile.ultimate,classId:id};
        const costs={hp:0,stamina:42+i*4,mana:58+i*5};
        return {id:mechanicId,name:u.name,description:"",classId:id,className:name,category,kind:"ultimate",
          actionType:u.actionType,damageMultiplier:["physical","ranged"].includes(u.actionType)?u.damageScale:null,
          baseDamage:0,baseHealing:0,baseShield:0,accuracy:u.actionType==="ranged"?95:100,
          affinity:profile.affinity||null,costs,hpCost:0,staminaCost:costs.stamina,manaCost:costs.mana,
          resource:"mixed",bpCost:10+i,range:u.scope==="self"?1:8,targetMode:u.scope==="self"?"self":undefined,
          statusEffects:u.scope==="self"?u.statusKeys.map(key=>({key,chance:1,duration:u.duration})):[],
          ultimateEffect:effect,tags:["physical_fighter","ultimate",id,"blade",u.scope]};
      });
    }else{
      const scopeCode=String(profile.ultimateScopes||plan.ultScopes||"HHHHH").padEnd(5,"H");
      const rawUltimateKinds=plan.ults||ULTIMATE_SUFFIXES[category]||ULTIMATE_SUFFIXES["Physical Fighter"];
      const ultimateKinds=Array.isArray(profile.ultimateSkillNames)&&profile.ultimateSkillNames.length===5
        ?profile.ultimateSkillNames.slice()
        :unprefixedSkillNames(rawUltimateKinds);
      ultimates=Array.from({length:5},(_,i)=>{
        const suffix=ultimateKinds[i],scope=scopeCode[i]==="A"?"all_allies":scopeCode[i]==="S"?"self":scopeCode[i]==="1"?"one_target":"all_hostiles";
        const actionType=scope==="all_allies"||scope==="self"?"support":
          category==="Mage"?"spell":category==="Ranged Fighter"?"ranged":category==="Support"?"control":"physical";
        const noDamage=category==="Support"&&scope==="all_hostiles";
        const costs={hp:0,stamina:["physical","ranged"].includes(actionType)?42+i*4:0,mana:["spell","control","debuff","support"].includes(actionType)?48+i*5:0};
        if(id==="blood_mage"&&i===4){costs.hpPercent=.1;costs.mana+=20;}
        if(id==="blood_healer"&&i===4){costs.hpPercent=.08;costs.mana+=15;}
        if(id==="oathbearer"&&i===2){costs.hpPercent=.06;costs.stamina+=18;}
        const statusKey=plan.ultStatuses[i%plan.ultStatuses.length];
        const mechanicId=id+".ultimate."+String(i+1).padStart(2,"0");
        const uniqueEffect=Array.isArray(profile.uniqueUltimateEffects)?profile.uniqueUltimateEffects[i]:null;
        const effect={kind:"standard_ultimate",scope,statusKeys:[statusKey],duration:3,
          persistent:scope==="all_hostiles"||scope==="all_allies",noDamage,
          damageScale:scope==="all_hostiles"&&!noDamage?1.0+i*.12:0,
          ...(uniqueEffect&&typeof uniqueEffect==="object"?uniqueEffect:{}),mechanicId,
          signature:profile.ultimate,classId:id,archetype};
        const healerGroupAllowed=category==="Healer"&&["S","S+","SS","SSR"].includes(rank);
        const healerScope=category==="Healer"&&scope==="all_allies"&&!healerGroupAllowed?"one_target":scope;
        const baseHealing=category==="Healer"?75+i*12:0;
        const baseShield=category==="Tank"||category==="Support"||category==="Healer"&&healerGroupAllowed?70+i*10:0;
        return {id:mechanicId,name:suffix,description:"",classId:id,className:name,category,kind:"ultimate",
          actionType:category==="Healer"&&healerScope==="one_target"?"support":actionType,
          damageMultiplier:["physical","ranged"].includes(actionType)?2.35+i*.2:null,
          baseDamage:actionType==="spell"?65+i*12:0,baseHealing:healerScope==="all_allies"||healerScope==="one_target"?baseHealing:0,
          baseShield:healerScope==="all_allies"||healerScope==="one_target"?baseShield:0,
          accuracy:actionType==="physical"?100:actionType==="ranged"?95:actionType==="spell"?90:80,
          affinity:profile.affinity||elementFor(i,hashSeed(id)%6),costs,hpCost:costs.hp||0,hpCostPercent:costs.hpPercent||0,
          staminaCost:costs.stamina||0,manaCost:costs.mana||0,resource:costs.stamina&&costs.mana?"mixed":costs.stamina?"stamina":costs.hpPercent?"hp":"mana",
          bpCost:10+i,range:actionType==="physical"?Math.max(1,Number(plan.range)||1):actionType==="ranged"?Math.max(6,Number(plan.range)||8):actionType==="spell"?Math.max(6,Number(plan.range)||7):5,
          targetMode:healerScope==="self"?"self":undefined,targetLimit:category==="Healer"&&baseShield>0&&healerScope!=="all_allies"?3:undefined,
          shieldDuration:category==="Healer"&&baseShield>0?1:undefined,
          statusEffects:healerScope==="all_hostiles"&&statusKey?[{key:statusKey,chance:1,duration:3}]:[],
          ultimateEffect:{...effect,scope:healerScope},allowAnyTarget:effect.allowAnyTarget===true,tags:[category.toLowerCase().replace(/ /g,"_"),"ultimate",id,archetype,healerScope]};
      });
    }
    for(const ultimate of ultimates)ultimate.description=describeUltimateSkill(ultimate);
    const hasAuthoredStats=!!(profile.statRanks&&Array.isArray(profile.statInvestmentPriority));
    return {classId:id,className:name,category,rank,active,passive:passives,ultimates,
      ...(hasAuthoredStats?{statRanks:{...profile.statRanks},statInvestmentPriority:profile.statInvestmentPriority.slice()}:{}),
      preferredWeaponTypes:preferredWeaponTypesForClass({...c,category,skill_profile:profile}),
      dualWieldWeaponTypes:Array.isArray(profile.dualWieldWeaponTypes)?profile.dualWieldWeaponTypes.slice():undefined,
      dualWieldWeaponTypes:Array.isArray(profile.dualWieldWeaponTypes)?profile.dualWieldWeaponTypes.slice():undefined,
      leftHandSkillSlots:Array.isArray(profile.leftHandSkillSlots)?profile.leftHandSkillSlots.slice():undefined,
      skillPreferences:{...(CLASS_PREFERENCE_PROFILES[category]||{}),...(c.playstyle?.skill_preferences||c.playstyle?.skillPreferences||{}),...(profile.skillPreferences||{})},
      skillIdentity:{focus:profile.focus,prohibited:profile.prohibited,ultimate:profile.ultimate,personality:profile.personality,skillTheme:theme,archetype}};
  }
  function makeClassRoster(c){
    const id=classId(c),profile=window.GameClassSkillProfiles?.[id];
    if(profile){
      const roster=buildAuthoredRoster({...c,category:profile.category},profile);
      if(c?.storyOnly===true)roster.storyOnly=true;
      return roster;
    }
    return makeLegacyClassRoster(c);
  }

  function build(catalogue) {
    const classes=Array.isArray(catalogue)?catalogue:Array.isArray(catalogue?.classes)?catalogue.classes:[];
    // Aura Knight is an S+-rank class in the canonical class catalogue.
    for(const definition of classes){if(className(definition)==="Aura Knight")definition.rank="S+";}
    const profileIndex=window.GameClassSkillProfiles||(window.GameClassSkillProfiles={});
    for(const definition of classes){
      const nested=definition?.skill_profile||definition?.skillProfile;
      const id=classId(definition);
      const existingProfile=profileIndex[id]||{};
      // The individually authored profile is authoritative for starting stat ranks
      // and investment order. Some upper-tier catalogue rows also contain an older
      // nested skill_profile copy; merge its skill metadata without letting that
      // stale duplicate overwrite the canonical class stat identity.
      const authoredStatRanks=existingProfile.statRanks?{...existingProfile.statRanks}:null;
      const authoredStatInvestmentPriority=Array.isArray(existingProfile.statInvestmentPriority)
        ?existingProfile.statInvestmentPriority.slice():null;
      profileIndex[id]={...existingProfile,className:className(definition),category:categoryOf(definition),
        ...(nested||{})};
      const overrides=profileIndex[id]?.skillOverrides;
      if(overrides&&typeof overrides==="object")Object.assign(profileIndex[id],overrides);
      // Keep authored starting stats authoritative even if a legacy skill override
      // happens to carry a duplicate stat field.
      if(authoredStatRanks)profileIndex[id].statRanks=authoredStatRanks;
      if(authoredStatInvestmentPriority)profileIndex[id].statInvestmentPriority=authoredStatInvestmentPriority;
    }
    const rosters=Object.fromEntries(classes.map(c=>[classId(c),makeClassRoster(c)]));
    const legacyUltimates=Object.fromEntries(CATEGORIES.map(category=>[category,ULTIMATE_FORMS[category].map((name,i)=>{
      const actionType=category==="Mage"?"spell":category==="Healer"||category==="Support"?"support":category==="Ranged Fighter"?"ranged":"physical";
      const physical=actionType==="physical"||actionType==="ranged",spell=actionType==="spell",support=actionType==="support";
      return {
        id:"ultimate."+norm(category)+"."+String(i+1).padStart(2,"0"),name,category,kind:"ultimate",actionType,
        damageMultiplier:physical?2.5+i*.18:null,baseDamage:spell?100+i*15:0,baseHealing:support&&i%2===0?150+i*20:0,baseShield:support&&i%2===1?150+i*20:0,
        accuracy:(actionType==="physical"?100:actionType==="ranged"?90:spell?80:70)+[0,-10,5,-5,0][i%5],affinity:elementFor(i,hashSeed(category)%6),
        resource:physical?"stamina":"mana",staminaCost:physical?50+i*3:0,manaCost:physical?0:70+i*3,bpCost:8+i%5,range:actionType==="physical"?1:actionType==="ranged"?6:spell?5:4,
        statusEffects:support?(i%3===0?[{key:"inspired",chance:1,duration:3}]:i%3===1?[{key:"rallied",chance:1,duration:3}]:[{key:"cleansed",chance:1,duration:1}]):[],tags:[norm(category),"legacy_ultimate"]
      };
    })]));
    const ultimates={...legacyUltimates};
    for(const roster of Object.values(rosters)){
      if(!Array.isArray(roster.ultimates)||!roster.ultimates.length)roster.ultimates=legacyUltimates[roster.category]||[];
      if(window.GameClassSkillProfiles?.[roster.classId])ultimates[roster.classId]=roster.ultimates;
    }
    return {version:2,elements:[...ELEMENTS,null],categories:[...CATEGORIES],classes:rosters,ultimates,legacyUltimates};
  }
  function preferenceScore(skill,preferences={}) {
    const tags=Array.isArray(skill?.tags)?skill.tags:[];
    const values=tags.filter(tag=>Object.prototype.hasOwnProperty.call(preferences,tag)).map(tag=>Math.max(0,Math.min(100,Number(preferences[tag])||0)));
    const actionType=String(skill?.actionType||"").toLowerCase();
    const actionPreferenceKey=actionType==="spell"?"magic":actionType==="debuff"?"control":actionType;
    if(actionPreferenceKey&&Object.prototype.hasOwnProperty.call(preferences,actionPreferenceKey)&&!tags.includes(actionPreferenceKey)){
      values.push(Math.max(0,Math.min(100,Number(preferences[actionPreferenceKey])||0)));
    }
    return values.length?values.reduce((a,b)=>a+b,0)/values.length:50;
  }
  function choosePreferredSkill(pool,preferences={},seed=1) {
    const available=(pool||[]).filter(Boolean);if(!available.length)return null;if(available.length===1)return available[0];
    const weighted=available.map(skill=>({skill,weight:Math.exp((preferenceScore(skill,preferences)-50)/35)}));
    const total=weighted.reduce((sum,item)=>sum+item.weight,0),roll=rng(seed)()*total;
    let cursor=0;for(const item of weighted){cursor+=item.weight;if(roll<cursor)return item.skill;}
    return weighted[weighted.length-1].skill;
  }
  function resolveSkillCosts(skill,situation={}){
    const authored=skill?.costs&&typeof skill.costs==="object"?skill.costs:null;
    const source=authored||skill?.resourceCosts||{};
    const hpBase=Math.max(0,Number(source.hp??skill?.hpCost)||0);
    const hpPercent=Math.max(0,Number(source.hpPercent??skill?.hpCostPercent)||0);
    const maxHp=Math.max(1,Number(situation.maxHp??situation.maxHP)||1);
    const hp=Math.max(0,Math.ceil(hpBase+maxHp*hpPercent));
    const staminaMultiplier=Math.max(.2,Number(situation.staminaCostMultiplier)||1);
    const manaMultiplier=Math.max(.2,Number(situation.manaCostMultiplier)||1);
    let stamina=Math.max(0,Math.ceil((Number(source.stamina??skill?.staminaCost)||0)*staminaMultiplier));
    let mana=Math.max(0,Math.ceil((Number(source.mana??skill?.manaCost)||0)*manaMultiplier));
    if(!authored&&Number(situation.dynamicManaCost)>0)mana=Math.max(mana,Math.ceil(Number(situation.dynamicManaCost)));
    if(situation.infiniteResources===true){stamina=0;mana=0;}
    const bp=Math.max(0,Math.ceil((Number(skill?.bpCost)||0)*Math.max(0,Number(situation.bpCostMultiplier)||1)));
    return {hp,stamina,mana,bp};
  }
  function canAffordSkillCosts(skill,situation={},costs=resolveSkillCosts(skill,situation)){
    const hp=Number(situation.hp??Infinity),stamina=Number(situation.stamina??Infinity),mana=Number(situation.mana??Infinity),bp=Number(situation.bp??Infinity);
    const hpAffordable=costs.hp<=0||(skill?.canKillCaster===true?hp>=costs.hp:hp-costs.hp>=1);
    return hpAffordable&&stamina>=costs.stamina&&mana>=costs.mana&&bp>=costs.bp;
  }
  function tacticalSkillScore(skill,preferences={},situation={}){
    if(!skill)return -Infinity;
    const distance=Math.max(0,Number(situation.distance)||0),range=Math.max(0,Number(skill.range)||0);
    const action=skill.actionType||"physical",allyHpRatio=situation.allyHpRatio??1;
    if(situation.canUse===false||(action!=="support"&&distance>range)||(skill.targetMode==="self"&&situation.targetIsSelf===false))return -Infinity;
    const mana=Number(situation.mana??Infinity),stamina=Number(situation.stamina??Infinity),bp=Number(situation.bp??Infinity);
    const costs=resolveSkillCosts(skill,situation);if(!canAffordSkillCosts(skill,situation,costs))return -Infinity;
    const pref=preferenceScore(skill,preferences);
    let utility=20+(pref-50)*.42;
    if(action==="support"){
      if((Number(skill.baseHealing)||0)>0){
        if(!situation.allyNeedsHealing||allyHpRatio>=.92)return -Infinity;
        const missingRatio=1-allyHpRatio;
        utility+=missingRatio*78+(situation.allyRecentlyDamaged?10:0);
        utility+=Math.min(24,Math.max(0,Number(situation.allyTriagePriority)||0)*.16);
        if(situation.allyCritical)utility+=28;
        utility-=Math.max(0,Number(situation.healingWasteRatio)||0)*18;
      }
      if((Number(skill.baseShield)||0)>0){
        if(!situation.allyThreatened||situation.allyAlreadyShielded)return -Infinity;
        utility+=Math.max(0,Number(situation.incomingThreat)||0)*.45+(situation.allyRecentlyDamaged?14:0);
        if(situation.allyCritical)utility+=18;
      }
      const cleanse=skill.statusEffects?.some(effect=>effect.key==="cleansed");
      if(cleanse&&!situation.allyHasNegativeStatus)return -Infinity;
      if(!(skill.baseHealing>0||skill.baseShield>0)&&!cleanse){
        const buffEffects=(skill.statusEffects||[]).map(effect=>effect.key).filter(key=>key!=="cleansed");
        const exactMissing=buffEffects.filter(key=>!(situation.targetStatuses||[]).includes(key));
        if(!buffEffects.length||!situation.hasUsefulBuffTarget||!situation.allyNeedsBuff||!exactMissing.length)return -Infinity;
        utility+=24+Math.min(18,exactMissing.length*6);
      }
      if(cleanse)utility+=situation.allyHasDangerousNegativeStatus?38:20;
    }else{
      if(!situation.targetPresent)return -Infinity;
      const power=action==="spell"?Number(skill.baseDamage||0)*Math.max(0,Number(situation.magicMultiplier)||1)*staffEffectMultiplier(situation.staffRating??0):action==="control"?0:(Number(situation.weaponDamage)||Number(situation.baseDamage)||1)*(Number(skill.damageMultiplier)||1);
      utility+=Math.min(55,power/Math.max(1,Number(situation.targetMaxHp)||100)*100);
      if(skill.tags?.includes("control")&&situation.targetDangerous&&!situation.targetControlled)utility+=22;
      if((action==="control"||skill.tags?.includes("control"))&&situation.targetControlled)utility-=30;
      if(situation.targetRankScore!==undefined)utility+=Math.max(-8,Math.min(18,Number(situation.targetRankScore)||0));
      const repeatedEffects=(skill.statusEffects||[]).filter(effect=>situation.targetStatuses?.includes(effect.key)).length;
      utility-=repeatedEffects*18;
      const freshEffects=(skill.statusEffects||[]).filter(effect=>!situation.targetStatuses?.includes(effect.key)).length;
      utility+=Math.min(18,freshEffects*6);
      if(situation.targetHealthRatio!==undefined&&situation.targetHealthRatio<=.3)utility+=12;
      if(situation.targetPriority!==undefined)utility+=Math.max(-10,Math.min(20,Number(situation.targetPriority)||0));
    }
    const bpCost=Math.max(0,Number(skill.bpCost)||0);
    const totalCost=costs.hp*2+costs.mana+costs.stamina+bpCost*3;
    const rawConservation=situation.resourceConservation;
    const conservation=rawConservation===undefined||rawConservation===null?50:typeof rawConservation==="boolean"?(rawConservation?100:0):Math.max(0,Math.min(100,Number(rawConservation)||0));
    utility-=totalCost*.12*(1+conservation/100*.8);
    const bpReserve=Math.max(0,Number(situation.bpReserve)||0);
    if(bpReserve&&bp-bpCost<bpReserve&&!situation.emergencySupport)return -Infinity;
    const manaAfter=mana-costs.mana,staminaAfter=stamina-costs.stamina,hpAfter=Number(situation.hp??Infinity)-costs.hp;
    if(Number.isFinite(Number(situation.manaReserve))&&manaAfter<Number(situation.manaReserve)&&!situation.emergencySupport)return -Infinity;
    if(Number.isFinite(Number(situation.staminaReserve))&&staminaAfter<Number(situation.staminaReserve)&&!situation.emergencySupport)return -Infinity;
    if(Number.isFinite(Number(situation.hpReserve))&&hpAfter<Number(situation.hpReserve)&&!situation.emergencySupport)return -Infinity;
    if(action==="physical"||action==="ranged"){if(situation.staminaReservePressure)utility-=12;}
    else if(situation.manaReservePressure)utility-=12;
    if(skill.kind==="ultimate"&&situation.saveUltimate)utility-=35;
    if(situation.objectivePriority!==undefined)utility+=(pref-50)*Math.max(0,Number(situation.objectivePriority)-50)*.002;
    return utility;
  }
  function chooseTacticalSkill(pool,preferences={},situation={},seed=1){
    const ranked=(pool||[]).map(skill=>({skill,score:tacticalSkillScore(skill,preferences,situation)})).filter(item=>Number.isFinite(item.score));
    if(!ranked.length)return null;
    const best=Math.max(...ranked.map(item=>item.score));
    const weights=ranked.map(item=>({skill:item.skill,weight:Math.exp(Math.max(-20,Math.min(20,(item.score-best)/18)))}));
    const total=weights.reduce((sum,item)=>sum+item.weight,0),roll=rng(seed)()*total;let cursor=0;
    for(const item of weights){cursor+=item.weight;if(roll<cursor)return item.skill;}
    return weights[weights.length-1].skill;
  }
  function chooseCharacterTacticalSkill(unit,catalogue,situation={},seed=1){
    if(unit?.creatureSkillPools){const pool=getUnlockedSkills(unit,catalogue),preferences={...(unit.playstyle?.skill_preferences||{})};return chooseTacticalSkill(pool,preferences,situation,seed);}
    const progression=unit?.classProgression;if(!progression||!catalogue)return null;
    const roster=catalogue.classes?.[progression.currentClassId];if(!roster)return null;
    const ids=[...(progression.unlockedSkills||[]),...(progression.unlockedUltimates||[])];
    const pool=[...new Set(ids)].map(id=>findSkill(catalogue,id)).filter(skill=>skill&&skill.kind!=="passive");
    const preferences={...(roster.skillPreferences||{}),...(unit.playstyle?.skill_preferences||{})};
    return chooseTacticalSkill(pool,preferences,situation,seed);
  }
  function chooseTacticalAction(actions,preferences={},leaderOrders={},orderInfluence=0,seed=1){
    const influence=Math.max(0,Math.min(.95,Number(orderInfluence)||0));
    const leadership=key=>Math.max(0,Math.min(100,Number(leaderOrders[key]??50)||0));
    const aggression=leadership("aggressiveness"),caution=leadership("caution"),intelligence=leadership("tacticalIntelligence"),disruption=leadership("disruption"),objectivePriority=leadership("objectivePriority");
    const ranked=(actions||[]).map(action=>{
      const skill=action?.skill,situation=action?.situation||{};
      const personal=tacticalSkillScore(skill,preferences,situation);
      if(!Number.isFinite(personal))return null;
      const actionType=skill.actionType||"physical",support=actionType==="support",control=actionType==="control"||skill.tags?.includes("control");
      const targetValue=Math.max(0,Number(situation.targetPriority)||0);
      const rankValue=Math.max(0,Number(situation.targetRankScore)||0);
      const supportUrgency=(situation.allyCritical?24:0)+(situation.allyHasDangerousNegativeStatus?18:0)+Math.min(18,Math.max(0,Number(situation.incomingThreat)||0)*.25)+Math.min(16,Math.max(0,Number(situation.allyTriagePriority)||0)*.1);
      const leaderScore=support
        ?36+caution*.42+objectivePriority*.08+supportUrgency*(.35+caution/200)
        :control
          ?34+disruption*.38+intelligence*.28+aggression*.08+targetValue*intelligence*.08+rankValue*intelligence*.12
          :32+aggression*.48+intelligence*.16-caution*.12+targetValue*(intelligence*.06+aggression*.04)+rankValue*intelligence*.08+(situation.targetDangerous?aggression*.08:0);
      const score=personal*(1-influence)+leaderScore*influence;
      return {...action,score};
    }).filter(Boolean);
    if(!ranked.length)return null;
    const best=Math.max(...ranked.map(action=>action.score));
    const weighted=ranked.map(action=>({action,weight:Math.exp(Math.max(-20,Math.min(20,(action.score-best)/15)))}));
    const total=weighted.reduce((sum,item)=>sum+item.weight,0),roll=rng(seed)()*total;let cursor=0;
    for(const item of weighted){cursor+=item.weight;if(roll<cursor)return item.action;}
    return weighted[weighted.length-1].action;
  }
  function ensureCharacter(unit,initialClass) {
    unit.classProgression=unit.classProgression&&typeof unit.classProgression==="object"?unit.classProgression:{};
    const p=unit.classProgression;
    if(!p.currentClassId&&initialClass){p.currentClassId=classId(initialClass);p.currentClassLevel=1;p.previousClasses=[];p.classUnlocks=[{classId:p.currentClassId,level:1}];p.unlockedSkills=[];p.unlockedPassives=[];p.unlockedUltimates=[];p.unlockedMilestones=[];}
    p.previousClasses=Array.isArray(p.previousClasses)?p.previousClasses:[];
    p.classUnlocks=Array.isArray(p.classUnlocks)?p.classUnlocks:[];
    p.unlockedSkills=Array.isArray(p.unlockedSkills)?p.unlockedSkills:[];
    p.unlockedPassives=Array.isArray(p.unlockedPassives)?p.unlockedPassives:[];
    p.unlockedUltimates=Array.isArray(p.unlockedUltimates)?p.unlockedUltimates:[];
    p.unlockedMilestones=Array.isArray(p.unlockedMilestones)?p.unlockedMilestones:[];
    return p;
  }
  function pick(pool,seed,used) {const available=pool.filter(s=>!used.includes(s.id));if(!available.length)return null;const roll=rng(seed)();return available[Math.floor(roll*available.length)];}
  function grant(unit,kind,roster,level,seed) {
    const p=unit.classProgression,field=kind==="active"?"unlockedSkills":"unlockedPassives",pool=roster[kind],used=p[field];
    const selected=pick(pool,seed,used);if(!selected)return null;
    used.push(selected.id);p.unlockedMilestones.push({level,kind,skillId:selected.id,classId:roster.classId});return selected;
  }
  function advance(unit,totalLevel,catalogue,initialClass) {
    const p=ensureCharacter(unit,initialClass),roster=catalogue.classes[p.currentClassId];if(!roster)throw new Error("Character's current class is not in the skill catalogue.");
    const beforeSkills=new Set(p.unlockedSkills),beforePassives=new Set(p.unlockedPassives),beforeUltimates=new Set(p.unlockedUltimates);
    const level=Math.max(1,Math.min(100,Math.floor(Number(totalLevel)||1)));
    const isTopRank=RANKS.indexOf(roster.rank)>=RANKS.indexOf("S"),specialized=p.previousClasses.length>0;
    const classLevel=isTopRank&&!specialized?level:(specialized?Math.max(1,level-50):Math.min(50,level));
    const milestones=isTopRank&&!specialized?[[1,"active"],[10,"passive"],[20,"active"],[30,"active"],[40,"active"],[50,"passive"],[55,"passive"],[60,"active"],[70,"active"],[80,"active"],[90,"active"]]:[[1,"active"],[10,"passive"],[20,"active"],[30,"active"],[40,"active"]];
    for(const [at,kind] of milestones){const key=roster.classId+":"+at+":"+kind;if(classLevel>=at&&!p.unlockedMilestones.some(m=>m.key===key)){const firstUnlock=(at===1&&kind==="active")||(at===10&&kind==="passive");const priorSkills=kind==="active"?p.unlockedSkills:p.unlockedPassives;const alreadyHasKind=firstUnlock&&priorSkills.some(id=>findSkill(catalogue,id)?.classId===roster.classId);if(alreadyHasKind)continue;const skill=grant(unit,kind,{...roster},specialized?50+at:at,hashSeed(unit.id+":"+key));if(skill)p.unlockedMilestones[p.unlockedMilestones.length-1].key=key;}}
    p.characterLevel=level;p.currentClassLevel=classLevel;
    const storyKey=String(unit.storyCharacterKey||"");
    const storyRule=STORY_CLASS_PROMOTIONS[storyKey]||null;
    const guaranteedStoryPromotion=!!storyRule&&level>=50&&p.previousClasses.length===0;
    const genericPromotion=RANKS.indexOf(String(roster.rank||"").toUpperCase())>=0&&
      RANKS.indexOf(String(roster.rank||"").toUpperCase())<=RANKS.indexOf("S")&&
      level>=50&&p.previousClasses.length===0&&eligibleSpecializations(unit,catalogue).length>0;
    if(guaranteedStoryPromotion||genericPromotion){
      if(unit.storyCharacterKey==="vlad_soara"){
        const currentClass=catalogue.classes[p.currentClassId];
        const target=Object.values(catalogue.classes||{}).find(c=>c&&c.className==="Aura Knight"&&String(c.rank).toUpperCase()==="S+");
        if(!currentClass||currentClass.className!=="Swordsman"||String(currentClass.rank).toUpperCase()!=="E"||!target)
          throw new Error("Vlad Soara's guaranteed Swordsman-to-Aura Knight story specialization is unavailable in the current class catalogue.");
        specialize(unit,target,catalogue,50,{storyException:true,preserveStatRanks:true});
      }else if(guaranteedStoryPromotion){
        const currentClass=catalogue.classes[p.currentClassId];
        const savedStartingClassId=String(unit.storyProgression?.startingClassId||currentClass?.classId||"");
        const requiredStartingRank=String(storyRule.startingRank||catalogue.classes[storyRule.startingClassId]?.rank||"").toUpperCase();
        const startingClassValid=!!currentClass&&String(currentClass.rank||"").toUpperCase()===requiredStartingRank&&
          (storyRule.randomStartingClass?savedStartingClassId===currentClass.classId:currentClass.classId===storyRule.startingClassId);
        const target=catalogue.classes[storyRule.targetClassId];
        if(!startingClassValid||!target)
          throw new Error("The guaranteed level-50 story promotion is unavailable or its starting class identity changed for "+storyKey+".");
        specialize(unit,target,catalogue,50,{storyException:true,storyPromotionKey:storyKey,preserveStatRanks:true});
      }else rollSpecialization(unit,catalogue);
      return advance(unit,level,catalogue);
    }
    if(level>=100&&!p.unlockedUltimates.some(id=>findSkill(catalogue,id)?.classId===roster.classId)){const pool=Array.isArray(roster.ultimates)?roster.ultimates:(catalogue.ultimates[roster.classId]||catalogue.ultimates[roster.category]||[]);const u=pick(pool,hashSeed(unit.id+":ultimate:"+roster.classId),p.unlockedUltimates);if(u)p.unlockedUltimates.push(u.id);}
    if(unit.isAdventurer===true||unit.isNamedAdventurer===true)applyAdventurerVeterancyReplacements(unit,catalogue);
    const usableSkillIds=p.unlockedSkills.filter(id=>!new Set(p.replacedSkillIds||[]).has(id));
    return {progression:JSON.parse(JSON.stringify(p)),newSkills:usableSkillIds.filter(id=>!beforeSkills.has(id)).map(id=>findSkill(catalogue,id)).filter(Boolean),newPassives:p.unlockedPassives.filter(id=>!beforePassives.has(id)).map(id=>findSkill(catalogue,id)).filter(Boolean),ultimate:p.unlockedUltimates.filter(id=>!beforeUltimates.has(id)).map(id=>findSkill(catalogue,id)).filter(Boolean)};
  }
  function findSkill(catalogue,id){for(const r of Object.values(catalogue.classes||{})){const found=[...r.active,...r.passive,...(r.ultimates||[])].find(s=>s.id===id);if(found)return found;}for(const pool of Object.values(catalogue.ultimates||{})){const found=pool.find(s=>s.id===id);if(found)return found;}return null;}
  function getUnlockedSkills(character,catalogue){
    if(character?.creatureSkillPools){
      const active=Array.isArray(character.skillPools?.active)?character.skillPools.active:[];
      const veteran=Array.isArray(character.skillPools?.veteran)?character.skillPools.veteran:[];
      const ultimate=Array.isArray(character.skillPools?.ultimate)?character.skillPools.ultimate:[];
      const ids=[...new Set([...(character.unlockedActiveSkillIds||[]),...(character.unlockedUltimateSkillIds||[])])];
      const pool=[...active,...veteran,...ultimate],byId=new Map(pool.map(skill=>[skill.id,skill]));
      return ids.map(id=>byId.get(id)).filter(skill=>skill&&(skill.kind==="active"||skill.kind==="ultimate"));
    }
    const p=character?.classProgression||{},replaced=new Set(p.replacedSkillIds||[]),
      ids=[...new Set([...(p.unlockedSkills||[]),...(p.unlockedUltimates||[])])].filter(id=>!replaced.has(id));
    const currentRoster=catalogue?.classes?.[p.currentClassId];
    const candidates=character?.sealKnightTemporarySkillUnlock===true&&currentRoster
      ?[...(currentRoster.active||[]),...(currentRoster.ultimates||[])]
      :ids.map(id=>findSkill(catalogue,id));
    const unique=[...new Map(candidates.filter(Boolean).map(skill=>[skill.id,skill])).values()];
    return unique.filter(skill=>{
      if(skill.kind!=="active"&&skill.kind!=="ultimate")return false;
      if(skill.weaponHand==="left"){
        const offHand=character?.equipment?.offHand||character?.equipment?.leftHand;
        if(!offHand||!["weapon","staff"].includes(offHand.kind))return false;
        if(skill.requiredWeaponType&&String(offHand.weaponType||"")!==String(skill.requiredWeaponType))return false;
      }
      return true;
    });
  }
  function getUnlockedPassives(character,catalogue){
    const p=character?.classProgression||{},replaced=new Set(p.replacedSkillIds||[]);
    if(character?.sealKnightTemporarySkillUnlock===true){
      const roster=catalogue?.classes?.[p.currentClassId];
      if(roster)return (roster.passive||[]).slice();
    }
    return [...new Set(p.unlockedPassives||[])].filter(id=>!replaced.has(id))
      .map(id=>findSkill(catalogue,id)).filter(skill=>skill&&skill.kind==="passive");
  }
  function calculateOverallRankFromStatRanks(statRanks={}){
    const order=["F","E","D","C","B","A","S"];
    const values=["Magic","Mana","Body","Power","Knowledge"].map(stat=>order.indexOf(String(statRanks[stat]||"F").toUpperCase())).sort((a,b)=>b-a);
    const sCount=values.filter(value=>value===6).length;
    if(sCount>=5)return "SSR";if(sCount>=4)return "SS";if(sCount>=3)return "S+";
    return order[values[1]??0]||"F";
  }
  function applyAdventurerVeterancyReplacements(unit,catalogue){
    if(!unit||!(unit.isAdventurer===true||unit.isNamedAdventurer===true))return {applied:[],pending:false};
    const p=ensureCharacter(unit),stars=Math.max(0,Math.min(10,Math.floor(Number(unit.veterancyStars??unit.veterancyLevel)||0)));
    if(!p.previousClasses?.length)return {applied:[],pending:stars>=3};
    const current=catalogue?.classes?.[p.currentClassId];if(!current)return {applied:[],pending:true};
    const originalIds=new Set(p.previousClasses.map(item=>String(item.classId||"")));
    p.replacedSkillIds=Array.isArray(p.replacedSkillIds)?p.replacedSkillIds:[];
    p.replacedSkillHistory=Array.isArray(p.replacedSkillHistory)?p.replacedSkillHistory:[];
    p.adventurerVeterancyMilestones=p.adventurerVeterancyMilestones&&typeof p.adventurerVeterancyMilestones==="object"?p.adventurerVeterancyMilestones:{};
    const state=p.adventurerVeterancyMilestones,applied=[];
    const oldSkills=(field,kind)=>p[field].filter(id=>{
      const skill=findSkill(catalogue,id);return skill&&kind.includes(skill.kind)&&originalIds.has(String(skill.classId||""))&&!p.replacedSkillIds.includes(id);
    });
    const replace=(field,kind,pool,count,milestone)=>{
      const previous=oldSkills(field,kind),targets=previous.slice(0,count);
      if(!targets.length)return;
      const used=p[field],newSkills=[];
      for(let index=0;index<targets.length;index++){
        const choice=pick(pool,hashSeed(unit.id+":veterancy:"+milestone+":"+index+":"+current.classId),used);
        if(!choice)break;
        used.push(choice.id);newSkills.push(choice);
      }
      const replaceCount=Math.min(targets.length,newSkills.length);
      for(const id of targets.slice(0,replaceCount)){
        if(!p.replacedSkillIds.includes(id))p.replacedSkillIds.push(id);
        const skill=findSkill(catalogue,id);
        p.replacedSkillHistory.push({skillId:id,classId:skill?.classId||null,kind:skill?.kind||null,replacedAtStars:stars,milestone});
      }
      applied.push(...newSkills.slice(0,replaceCount).map(skill=>skill.id));
      state[milestone]=true;
    };
    if(stars>=3&&!state.active3)replace("unlockedSkills",["active"],current.active||[],2,"active3");
    if(stars>=6&&!state.active6)replace("unlockedSkills",["active"],current.active||[],2,"active6");
    if(stars>=10&&!state.passives10)replace("unlockedPassives",["passive"],current.passive||[],Number.MAX_SAFE_INTEGER,"passives10");
    if(stars>=10&&Number(p.characterLevel||unit.level||1)>=100&&!state.extraUltimate10){
      const choice=pick(current.ultimates||[],hashSeed(unit.id+":veterancy:extra-ultimate:"+current.classId),p.unlockedUltimates);
      if(choice){p.unlockedUltimates.push(choice.id);state.extraUltimate10=true;applied.push(choice.id);}
    }
    return {applied,pending:stars>=10&&!state.extraUltimate10};
  }
  function specialize(unit,newClass,catalogue,totalLevel=50,options={}) {
    const p=ensureCharacter(unit),old=catalogue.classes[p.currentClassId];if(!old)throw new Error("Current class is unavailable.");
    if(String(old.rank||"").toUpperCase()==="SSR")throw new Error("SSR-rank classes cannot specialize.");
    const next=catalogue.classes[classId(newClass)];if(!next)throw new Error("Specialization class is unavailable.");
    const namedVladException=options.storyException===true&&options.preserveStatRanks===true&&
      unit.storyCharacterKey==="vlad_soara"&&old.className==="Swordsman"&&
      next.className==="Aura Knight"&&String(old.rank).toUpperCase()==="E"&&String(next.rank).toUpperCase()==="S+";
    const storyKey=String(unit.storyCharacterKey||""),storyRule=STORY_CLASS_PROMOTIONS[storyKey];
    const namedStoryPromotionException=options.storyException===true&&options.preserveStatRanks===true&&
      options.storyPromotionKey===storyKey&&!!storyRule&&storyRule.targetClassId===next.classId&&
      String(old.rank||"").toUpperCase()===String(storyRule.startingRank||catalogue.classes[storyRule.startingClassId]?.rank||old.rank||"").toUpperCase()&&p.previousClasses.length===0&&
      (storyRule.randomStartingClass
        ?String(unit.storyProgression?.startingClassId||"")===old.classId
        :old.classId===storyRule.startingClassId);
    const oldIndex=RANKS.indexOf(String(old.rank||"").toUpperCase()),newIndex=RANKS.indexOf(String(next.rank||"").toUpperCase());
    if(newIndex<=oldIndex||newIndex>oldIndex+3&&!namedVladException&&!namedStoryPromotionException)
      throw new Error("Specialization must advance one to three class ranks unless a registered story promotion explicitly applies.");
    p.previousClasses.push({classId:old.classId,className:old.className,rank:old.rank,level:50,
      statRanks:{...(unit.statRanks||{})}});
    p.classUnlocks.push({classId:next.classId,level:1,specializedAt:50});
    p.currentClassId=next.classId;p.currentClassLevel=1;p.characterLevel=Math.max(50,Number(totalLevel)||50);
    unit.classId=next.classId;unit.className=next.className;unit.classCategory=next.category;unit.classRank=next.rank;
    unit.preferredWeaponTypes=Array.isArray(next.preferredWeaponTypes)?next.preferredWeaponTypes.slice():[];
    const rankOrder=["F","E","D","C","B","A","S"];
    unit.statRanks=unit.statRanks&&typeof unit.statRanks==="object"?unit.statRanks:{};
    if(next.statRanks&&next.statInvestmentPriority){
      // Adventurer specializations use the class-authored baselines and preserve
      // higher earned ranks as well as all lifetime investments and progress.
      for(const stat of ["Magic","Mana","Body","Power","Knowledge"]){
        const baseline=String(next.statRanks[stat]||"").toUpperCase();
        if(!rankOrder.includes(baseline))throw new Error("Invalid authored "+stat+" baseline for "+next.className+".");
        const current=String(unit.statRanks[stat]||"F").toUpperCase();
        unit.statRanks[stat]=rankOrder.indexOf(current)>=rankOrder.indexOf(baseline)?current:baseline;
      }
      unit.rank=calculateOverallRankFromStatRanks(unit.statRanks);
      unit.overallRank=unit.rank;
    }else{
      // Non-Adventurer/custom class catalogues retain the legacy rank progression.
      const target=String(next.rank||"F").toUpperCase();
      const category=String(next.category||"").toLowerCase();
      const sStats=category==="mage"?["Magic","Mana"]:category==="healer"?["Magic","Knowledge"]:category==="support"?["Knowledge","Mana"]:["Body","Power"];
      for(const stat of ["Magic","Mana","Body","Power","Knowledge"]){
        const baseline=target==="S"?(sStats.includes(stat)?"S":"A"):target;
        const current=String(unit.statRanks[stat]||"F").toUpperCase();
        if(rankOrder.indexOf(current)<rankOrder.indexOf(baseline))unit.statRanks[stat]=baseline;
      }
      unit.rank=calculateOverallRankFromStatRanks(unit.statRanks);
      unit.overallRank=unit.rank;
    }
    if(namedVladException){
      // Vlad receives S-rank Mana from his story promotion, not from SP investment.
      unit.statRanks.Mana="S";
      unit.statProgress=unit.statProgress&&typeof unit.statProgress==="object"?unit.statProgress:{};
      unit.statProgress.Mana=0;
      unit.storyProgression=unit.storyProgression&&typeof unit.storyProgression==="object"?unit.storyProgression:{};
      const rotation=unit.storyProgression.postManaCycle;
      if(!rotation||!["Power","Body"].includes(rotation.nextStat)||!Number.isInteger(Number(rotation.investedInBlock))||Number(rotation.investedInBlock)<0||Number(rotation.investedInBlock)>=10){
        unit.storyProgression.postManaCycle={nextStat:"Power",investedInBlock:0};
      }
      unit.rank=calculateOverallRankFromStatRanks(unit.statRanks);
      unit.overallRank=unit.rank;
    }
    const skill=grant(unit,"active",next,50,hashSeed(unit.id+":specialize:"+next.classId));
    if(skill)p.unlockedMilestones[p.unlockedMilestones.length-1].key=next.classId+":1:active";
    const veterancyReplacements=applyAdventurerVeterancyReplacements(unit,catalogue);
    return {progression:JSON.parse(JSON.stringify(p)),active:skill,veterancyReplacements,rank:unit.rank,statRanks:{...unit.statRanks}};
  }
  function eligibleSpecializations(unit,catalogue){const p=unit.classProgression||{},old=catalogue.classes?.[p.currentClassId];if(!old||String(old.rank||"").toUpperCase()==="SSR")return[];const i=RANKS.indexOf(old.rank);return Object.values(catalogue.classes).filter(c=>{if(c.storyOnly===true)return false;const n=RANKS.indexOf(c.rank);return n>i&&n<=i+3;});}
  function rollSpecialization(unit,catalogue){const choices=eligibleSpecializations(unit,catalogue);if(!choices.length)throw new Error("No higher-rank specialization is available.");const roll=rng(hashSeed(unit.id+":specialization:"+unit.classProgression.currentClassId))();const chosen=choices[Math.floor(roll*choices.length)];return specialize(unit,chosen,catalogue,50);}
  function staffEffectMultiplier(staffRating=0){return 1+Math.max(0,Number(staffRating)||0)/10000;}
  function scaledValue(base,multiplier=1){return Math.max(0,Number(base)||0)*Math.max(0,Number(multiplier)||0);}
  function resolveValues(skill,staffRating=0,scaling={}) {
    const action=String(skill?.actionType||"").toLowerCase();
    const magical=action==="spell"||action==="control"||action==="debuff"||
      (action==="support"&&(Number(skill.baseHealing)>0||Number(skill.baseShield)>0))||skill?.isMagical===true;
    const staffMultiplier=magical?staffEffectMultiplier(staffRating):1;
    const magicMultiplier=Math.max(0,Number(scaling?.magicMultiplier)||1);
    return {
      damage:skill.damageMultiplier?null:Math.round(scaledValue(skill.baseDamage,magicMultiplier*staffMultiplier)),
      weaponDamageMultiplier:skill.damageMultiplier||null,
      healing:Math.round(scaledValue(skill.baseHealing,magicMultiplier*staffMultiplier)),
      shield:Math.round(scaledValue(skill.baseShield,magicMultiplier*staffMultiplier)),
      staffMultiplier,magicMultiplier
    };
  }
  window.GameSkillSystem=Object.freeze({ELEMENTS,CATEGORIES,RANKS,STATUS,CLASS_SKILL_ARCHETYPES,skillArchetypeFor,build,makeClassRoster,categoryOf,preferredWeaponTypesForClass,ensureCharacter,advance,specialize,rollSpecialization,eligibleSpecializations,findSkill,getUnlockedSkills,getUnlockedPassives,applyAdventurerVeterancyReplacements,resolveValues,resolveSkillCosts,canAffordSkillCosts,staffEffectMultiplier,preferenceScore,choosePreferredSkill,tacticalSkillScore,chooseTacticalSkill,chooseTacticalAction,chooseCharacterTacticalSkill,hashSeed});
})();