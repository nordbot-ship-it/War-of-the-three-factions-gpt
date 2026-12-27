/* Class skill catalogues, progression, and skill-resolution rules.
 * Loaded before engine.js. The engine consumes this API; no combat state is owned here.
 */
(() => {
  "use strict";
  const ELEMENTS = ["water","fire","earth","air","light","dark"];
  const CATEGORIES = ["Tank","Physical Fighter","Ranged Fighter","Mage","Healer","Support"];
  const RANKS = ["F","E","D","C","B","A","S"];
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
    "Healer":["Apotheosis of Life","World's Renewal","Dawn Eternal","Divine Rebirth","Sanctuary Absolute","Life Beyond Death","Mercy of the First Light","Heaven's Embrace","Everlasting Spring","Phoenix Covenant","Grace Unending","Soul Reclamation","Blessing of Origins","Eternal Benediction","Radiant Resurrection","Garden of Eternity","Heart of Creation","Final Miracle","Life's Sovereignty","All Things Restored"],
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
    const name=className(c).toLowerCase(),category=categoryOf(c);
    if(/martial artist|martial arts|monk|pugilist|brawler|拳|fist fighter/.test(name))return ["Martial Gauntlet"];
    if(/gunner|gunslinger|rifleman|pistolier|artillerist/.test(name))return ["Pistol","Rifle"];
    if(/crossbow/.test(name))return ["Rifle","Short Bow","Recurve Bow"];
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
  function makeClassRoster(c) {
    const name=className(c),id=classId(c),category=categoryOf(c),rank=String(c?.rank||c?.classRank||c?.class_rank||"F").toUpperCase();
    const active=ACTIVE_FORMS.map((form,i)=>{
      const actionType=category==="Tank"?(i===2?"control":[3,6,7,8,9].includes(i)?"support":"physical"):category==="Mage"?"spell":category==="Healer"?(i<3?"spell":"support"):category==="Support"?"support":category==="Ranged Fighter"?"ranged":"physical";
      const physical=actionType==="physical"||actionType==="ranged",spell=actionType==="spell",support=actionType==="support";
      const statusEffects=category==="Tank"?(i===1?[{key:"weakened",chance:0.35,amount:15}]:i===2?[{key:"taunted",chance:0.85,duration:2}]:i===3?[{key:"encouraged",chance:1,duration:2}]:i===5?[{key:"slowed",chance:0.35,duration:2}]:i===6?[{key:"rallied",chance:1,duration:2}]:i===7?[{key:"encouraged",chance:1,duration:2}]:i===8?[{key:"powered_up",chance:1,duration:2}]:i===9?[{key:"inspired",chance:1,duration:2}]:[]):category==="Healer"?(i===5?[{key:"regenerating",chance:0.8,amount:20}]:i===8?[{key:"cleansed",chance:1,duration:1}]:i===9?[{key:"inspired",chance:1,duration:2}]:[]):category==="Support"?(i===0?[{key:"rallied",chance:1,duration:2}]:i===2?[{key:"inspired",chance:1,duration:2}]:i===3?[{key:"encouraged",chance:1,duration:2}]:i===5?[{key:"regenerating",chance:0.8,amount:20}]:i===6?[{key:"cleansed",chance:1,duration:1}]:i===8?[{key:"hastened",chance:1,duration:2}]:i===9?[{key:"inspired",chance:1,duration:2}]:[]):i===2?[{key:"bleeding",chance:0.2,amount:8+i*2}]:i===3?[{key:"weakened",chance:0.3,amount:12}]:i===4?[{key:"burning",chance:0.25,amount:10}]:i===5?[{key:"slowed",chance:0.25,duration:2}]:i===6?[{key:"stunned",chance:0.12,duration:1}]:i===9?[{key:"inspired",chance:1,duration:2}]:[];
      const baseHealing=support&&category==="Healer"&&[3,4,5,7,9].includes(i)?25+i*8:0,baseShield=support&&(category==="Tank"||category==="Healer"&&i===6||category==="Support"&&[1,4,7].includes(i))?30+i*7:0;
      return {
        id:id+".active."+String(i+1).padStart(2,"0"),name:(CATEGORY_SKILL_NAMES[category]?.[i]||form[0]),description:form[1],classId:id,className:name,category,
        kind:"active",actionType,damageMultiplier:physical?1.15+i*.08:null,baseDamage:spell?18+i*5:0,
        baseHealing,baseShield,
        accuracy:Math.max(45,Math.min(100,(actionType==="physical"?100:actionType==="ranged"?90:spell?80:70)+[0,-10,5,-5,0,5,-10,0,5,-5][i])),
        affinity:elementFor(i,hashSeed(id)%6),resource:physical?"stamina":"mana",
        staminaCost:physical?12+i*3:0,manaCost:physical?0:10+i*4,bpCost:Math.min(8,1+Math.floor(i/2)),
        range:actionType==="physical"?1:actionType==="ranged"?5:spell?4:actionType==="control"?3:3,statusEffects,
        tags:[category.toLowerCase().replace(/ /g,"_"),actionType,form[0].toLowerCase().replace(/ /g,"_"),...(support?["defensive",...(baseHealing>0?["healing"]:[]),...(baseShield>0?["shielding"]:[]),...(statusEffects.length?["buff"]:[])]:["offensive"]),...(statusEffects.some(e=>["stunned","slowed","weakened","rooted","silenced","frozen","fearful","petrified","crippled","disoriented","taunted"].includes(e.key))?["control"]:[])]
      };
    });
    const passiveMods=[
      {staminaCostMultiplier:.95},{damageReduction:.04},{accuracy:2},{magicDamageMultiplier:1.05},
      {affinityDamageMultiplier:1.08},{damageMultiplier:1.03},{damageReduction:.03},{manaCostMultiplier:.95},
      {damageMultiplier:1.04},{healingMultiplier:1.05}
    ];
    const passive=PASSIVE_FORMS.map((form,i)=>({id:id+".passive."+String(i+1).padStart(2,"0"),name:form[0],description:form[1],classId:id,className:name,category,kind:"passive",affinity:elementFor(i,hashSeed(id)%6),modifiers:passiveMods[i],tags:[category.toLowerCase().replace(/ /g,"_"),"passive",form[0].toLowerCase().replace(/ /g,"_")]}));
    return {classId:id,className:name,category,rank,active,passive,preferredWeaponTypes:preferredWeaponTypesForClass(c),skillPreferences:{...(CLASS_PREFERENCE_PROFILES[category]||{})}};
  }
  function build(catalogue) {
    const classes=Array.isArray(catalogue)?catalogue:Array.isArray(catalogue?.classes)?catalogue.classes:[];
    const rosters=Object.fromEntries(classes.map(c=>[classId(c),makeClassRoster(c)]));
    const ultimates=Object.fromEntries(CATEGORIES.map(category=>[category,ULTIMATE_FORMS[category].map((name,i)=>{
      const actionType=category==="Mage"?"spell":category==="Healer"||category==="Support"?"support":category==="Ranged Fighter"?"ranged":"physical";
      const physical=actionType==="physical"||actionType==="ranged",spell=actionType==="spell",support=actionType==="support";
      return {
        id:"ultimate."+norm(category)+"."+String(i+1).padStart(2,"0"),name,category,kind:"ultimate",actionType,
        damageMultiplier:physical?2.5+i*.18:null,baseDamage:spell?100+i*15:0,baseHealing:support&&i%2===0?150+i*20:0,baseShield:support&&i%2===1?150+i*20:0,
        accuracy:(actionType==="physical"?100:actionType==="ranged"?90:spell?80:70)+[0,-10,5,-5,0][i%5],affinity:elementFor(i,hashSeed(category)%6),
        resource:physical?"stamina":"mana",staminaCost:physical?50+i*3:0,manaCost:physical?0:70+i*3,bpCost:8+i%5,range:actionType==="physical"?1:actionType==="ranged"?6:spell?5:4,
        statusEffects:support?(i%3===0?[{key:"inspired",chance:1,duration:3}]:i%3===1?[{key:"rallied",chance:1,duration:3}]:[{key:"cleansed",chance:1,duration:1}]):[],tags:[norm(category),"ultimate"]
      };
    })]));
    return {version:1,elements:[...ELEMENTS,null],categories:[...CATEGORIES],classes:rosters,ultimates};
  }
  function preferenceScore(skill,preferences={}) {
    const tags=Array.isArray(skill?.tags)?skill.tags:[];
    const values=tags.filter(tag=>Object.prototype.hasOwnProperty.call(preferences,tag)).map(tag=>Math.max(0,Math.min(100,Number(preferences[tag])||0)));
    return values.length?values.reduce((a,b)=>a+b,0)/values.length:50;
  }
  function choosePreferredSkill(pool,preferences={},seed=1) {
    const available=(pool||[]).filter(Boolean);if(!available.length)return null;if(available.length===1)return available[0];
    const weighted=available.map(skill=>({skill,weight:Math.exp((preferenceScore(skill,preferences)-50)/35)}));
    const total=weighted.reduce((sum,item)=>sum+item.weight,0),roll=rng(seed)()*total;
    let cursor=0;for(const item of weighted){cursor+=item.weight;if(roll<cursor)return item.skill;}
    return weighted[weighted.length-1].skill;
  }
  function tacticalSkillScore(skill,preferences={},situation={}){
    if(!skill)return -Infinity;
    const distance=Math.max(0,Number(situation.distance)||0),range=Math.max(0,Number(skill.range)||0);
    const action=skill.actionType||"physical",allyHpRatio=situation.allyHpRatio??1;
    if(situation.canUse===false||(action!=="support"&&distance>range))return -Infinity;
    const mana=Number(situation.mana??Infinity),stamina=Number(situation.stamina??Infinity),bp=Number(situation.bp??Infinity);
    if((Number(skill.manaCost)||0)>mana||(Number(skill.staminaCost)||0)>stamina||(Number(skill.bpCost)||0)>bp)return -Infinity;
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
    const totalCost=(Number(skill.manaCost)||0)+(Number(skill.staminaCost)||0)+bpCost*3;
    const rawConservation=situation.resourceConservation;
    const conservation=rawConservation===undefined||rawConservation===null?50:typeof rawConservation==="boolean"?(rawConservation?100:0):Math.max(0,Math.min(100,Number(rawConservation)||0));
    utility-=totalCost*.12*(1+conservation/100*.8);
    const bpReserve=Math.max(0,Number(situation.bpReserve)||0);
    if(bpReserve&&bp-bpCost<bpReserve&&!situation.emergencySupport)return -Infinity;
    const manaAfter=mana-(Number(skill.manaCost)||0),staminaAfter=stamina-(Number(skill.staminaCost)||0);
    if(Number.isFinite(Number(situation.manaReserve))&&manaAfter<Number(situation.manaReserve)&&!situation.emergencySupport)return -Infinity;
    if(Number.isFinite(Number(situation.staminaReserve))&&staminaAfter<Number(situation.staminaReserve)&&!situation.emergencySupport)return -Infinity;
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
    const isS=roster.rank==="S",specialized=p.previousClasses.length>0;
    const classLevel=isS&&!specialized?level:(specialized?Math.max(1,level-50):Math.min(50,level));
    const milestones=isS&&!specialized?[[1,"active"],[10,"passive"],[20,"active"],[30,"active"],[40,"active"],[50,"passive"],[55,"passive"],[60,"active"],[70,"active"],[80,"active"],[90,"active"]]:[[1,"active"],[10,"passive"],[20,"active"],[30,"active"],[40,"active"]];
    for(const [at,kind] of milestones){const key=roster.classId+":"+at+":"+kind;if(classLevel>=at&&!p.unlockedMilestones.some(m=>m.key===key)){const firstUnlock=(at===1&&kind==="active")||(at===10&&kind==="passive");const priorSkills=kind==="active"?p.unlockedSkills:p.unlockedPassives;const alreadyHasKind=firstUnlock&&priorSkills.some(id=>findSkill(catalogue,id)?.classId===roster.classId);if(alreadyHasKind)continue;const skill=grant(unit,kind,{...roster},specialized?50+at:at,hashSeed(unit.id+":"+key));if(skill)p.unlockedMilestones[p.unlockedMilestones.length-1].key=key;}}
    p.characterLevel=level;p.currentClassLevel=classLevel;
    if(!isS&&level>=50&&p.previousClasses.length===0){rollSpecialization(unit,catalogue);return advance(unit,level,catalogue);}
    if(level>=100&&!p.unlockedUltimates.length){const pool=catalogue.ultimates[roster.category]||[];const u=pick(pool,hashSeed(unit.id+":ultimate:"+roster.category),p.unlockedUltimates);if(u)p.unlockedUltimates.push(u.id);}
    return {progression:JSON.parse(JSON.stringify(p)),newSkills:p.unlockedSkills.filter(id=>!beforeSkills.has(id)).map(id=>findSkill(catalogue,id)).filter(Boolean),newPassives:p.unlockedPassives.filter(id=>!beforePassives.has(id)).map(id=>findSkill(catalogue,id)).filter(Boolean),ultimate:p.unlockedUltimates.filter(id=>!beforeUltimates.has(id)).map(id=>findSkill(catalogue,id)).filter(Boolean)};
  }
  function findSkill(catalogue,id){for(const r of Object.values(catalogue.classes||{})){const found=[...r.active,...r.passive].find(s=>s.id===id);if(found)return found;}for(const pool of Object.values(catalogue.ultimates||{})){const found=pool.find(s=>s.id===id);if(found)return found;}return null;}
  function getUnlockedSkills(character,catalogue){
    if(character?.creatureSkillPools){
      const active=Array.isArray(character.skillPools?.active)?character.skillPools.active:[];
      const veteran=Array.isArray(character.skillPools?.veteran)?character.skillPools.veteran:[];
      const ultimate=Array.isArray(character.skillPools?.ultimate)?character.skillPools.ultimate:[];
      const ids=[...new Set([...(character.unlockedActiveSkillIds||[]),...(character.unlockedUltimateSkillIds||[])])];
      const pool=[...active,...veteran,...ultimate],byId=new Map(pool.map(skill=>[skill.id,skill]));
      return ids.map(id=>byId.get(id)).filter(skill=>skill&&(skill.kind==="active"||skill.kind==="ultimate"));
    }
    const p=character?.classProgression||{},ids=[...new Set([...(p.unlockedSkills||[]),...(p.unlockedUltimates||[])])];
    return ids.map(id=>findSkill(catalogue,id)).filter(skill=>skill&&(skill.kind==="active"||skill.kind==="ultimate"));
  }
  function specialize(unit,newClass,catalogue,totalLevel=50) {
    const p=ensureCharacter(unit),old=catalogue.classes[p.currentClassId];if(!old)throw new Error("Current class is unavailable.");
    if(old.rank==="S")throw new Error("S-rank classes cannot specialize.");
    const next=catalogue.classes[classId(newClass)];if(!next)throw new Error("Specialization class is unavailable.");
    const oldIndex=RANKS.indexOf(old.rank),newIndex=RANKS.indexOf(next.rank);
    if(newIndex<=oldIndex||newIndex>oldIndex+3)throw new Error("Specialization must advance one to three class ranks.");
    p.previousClasses.push({classId:old.classId,className:old.className,rank:old.rank,level:50});
    p.classUnlocks.push({classId:next.classId,level:1,specializedAt:50});
    p.currentClassId=next.classId;p.currentClassLevel=1;p.characterLevel=Math.max(50,Number(totalLevel)||50);
    unit.classId=next.classId;unit.className=next.className;unit.classCategory=next.category;unit.classRank=next.rank;
    unit.preferredWeaponTypes=Array.isArray(next.preferredWeaponTypes)?next.preferredWeaponTypes.slice():[];
    const rankOrder=["F","E","D","C","B","A","S"],targetIndex=Math.max(0,rankOrder.indexOf(String(next.rank||"F").toUpperCase()));
    unit.statRanks=unit.statRanks&&typeof unit.statRanks==="object"?unit.statRanks:{};
    const category=String(next.category||"").toLowerCase();
    const sStats=category==="mage"?["Magic","Mana"]:category==="healer"?["Magic","Knowledge"]:category==="support"?["Knowledge","Mana"]:["Body","Power"];
    for(const stat of ["Magic","Mana","Body","Power","Knowledge"]){
      const targetStatRank=String(next.rank).toUpperCase()==="S"?(sStats.includes(stat)?"S":"A"):String(next.rank).toUpperCase();
      const current=String(unit.statRanks[stat]||"F").toUpperCase(),currentIndex=rankOrder.indexOf(current),targetStatIndex=rankOrder.indexOf(targetStatRank);
      if(currentIndex<targetStatIndex)unit.statRanks[stat]=targetStatRank;
    }
    unit.rank=rankOrder[Math.max(targetIndex,...Object.values(unit.statRanks).map(value=>rankOrder.indexOf(String(value).toUpperCase())).filter(index=>index>=0))];
    unit.overallRank=unit.rank;
    const skill=grant(unit,"active",next,50,hashSeed(unit.id+":specialize:"+next.classId));
    if(skill)p.unlockedMilestones[p.unlockedMilestones.length-1].key=next.classId+":1:active";
    return {progression:JSON.parse(JSON.stringify(p)),active:skill,rank:unit.rank,statRanks:{...unit.statRanks}};
  }
  function eligibleSpecializations(unit,catalogue){const p=unit.classProgression||{},old=catalogue.classes?.[p.currentClassId];if(!old||old.rank==="S")return[];const i=RANKS.indexOf(old.rank);return Object.values(catalogue.classes).filter(c=>{const n=RANKS.indexOf(c.rank);return n>i&&n<=i+3;});}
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
  window.GameSkillSystem=Object.freeze({ELEMENTS,CATEGORIES,RANKS,STATUS,build,makeClassRoster,categoryOf,preferredWeaponTypesForClass,ensureCharacter,advance,specialize,rollSpecialization,eligibleSpecializations,findSkill,getUnlockedSkills,resolveValues,staffEffectMultiplier,preferenceScore,choosePreferredSkill,tacticalSkillScore,chooseTacticalSkill,chooseTacticalAction,chooseCharacterTacticalSkill,hashSeed});
})();