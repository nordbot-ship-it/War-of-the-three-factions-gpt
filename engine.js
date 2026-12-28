/* World of Three Factions — deterministic game systems core
   Development build. No network calls and no AI mutation of game state. */
(() => {
  "use strict";

  const RANKS = ["F","E","D","C","B","A","S"];
    // Cumulative lifetime-XP thresholds calibrated against catalogue kill rewards
  // for the 6-8 month (about 550-820 turn) progression targets. Demon Lords
  // use a deliberately slower curve; their level checks also require kill counts.
  // Demon Lord ~10; vassals ~20-30; ordinary adventurers ~20-40;
  // exceptional adventuring parties can reach ~50. Thresholds are cumulative.
  const XP_PROGRESSION_CURVES=Object.freeze({
    demonLord:Object.freeze({scale:500,exponent:1.5}),
    vassal:Object.freeze({scale:7,exponent:1.8}),
    adventurer:Object.freeze({scale:10,exponent:1.8}),
    alliedStack:Object.freeze({scale:14,exponent:1.8})
  });
  function xpProgressionType(character,explicitType=""){
    if(explicitType&&XP_PROGRESSION_CURVES[explicitType])return explicitType;
    if(character?.xpProgressionType&&XP_PROGRESSION_CURVES[character.xpProgressionType])return character.xpProgressionType;
    if(character?.id==="player")return "demonLord";
    if(character?.vassal===true||character?.isVassal===true||character?.vassalId)return "vassal";
    if(character?.isAdventurer===true||character?.adventurer===true||String(character?.unitKey||"").toLowerCase().includes("adventurer"))return "adventurer";
    return "alliedStack";
  }
  function xpThresholdForLevel(level,type="adventurer"){
    const curve=XP_PROGRESSION_CURVES[type]||XP_PROGRESSION_CURVES.adventurer;
    return Math.ceil(curve.scale*Math.pow(Math.max(1,Number(level)||1),curve.exponent));
  }
  const LIGHT_LEVELS=Object.freeze({pitch_darkness:0,darkness:1,blackness:2,faint:3,illuminated:4,bright:5,radiating:6,blinding:7});
  const LIGHT_NAMES=Object.freeze(["Pitch Darkness","Darkness","Blackness","Faint","Illuminated","Bright","Radiating","Blinding"]);
  const DL_RANKS = ["E","D","C","B","A","S"];
  const STAT_COST = {F:1,E:2,D:5,C:10,B:50,A:100};
  const DL_STAT_COST = {E:2,D:5,C:10,B:50,A:100};
  const clamp = (n,min,max) => Math.max(min,Math.min(max,n));
  const uid = (prefix="id") => `${prefix}-${Math.random().toString(36).slice(2,9)}-${Date.now().toString(36)}`;
  const clone = value => JSON.parse(JSON.stringify(value));

  const STAT_NAMES = ["Body","Magic","Knowledge","Creation","Alchemy"];
  const DEMON_LORD_STAT_ALIASES=Object.freeze({body:"Body",power:"Body",magic:"Magic",mana:"Magic",knowledge:"Knowledge",creation:"Creation",alchemy:"Alchemy"});
  function canonicalDemonLordStat(stat){return DEMON_LORD_STAT_ALIASES[String(stat||"").trim().toLowerCase()]||null;}
  function initialDemonLordStatRanks(definition={}){return Object.fromEntries(STAT_NAMES.map(stat=>{const rank=String(definition.baseStatRanks?.[stat]||"E").toUpperCase();return [stat,DL_RANKS.includes(rank)?rank:"E"];}));}
  const ELEMENTS = ["water","fire","earth","air","light","dark"];
  const RACE_ELEMENTAL_AFFINITIES = Object.freeze({human:"earth",oni:"fire",demonic:"dark",demon:"dark",elf:"air",dwarf:"earth",slime:"water",beast:"earth",fairy:"air",vampire:"dark",vampiric:"dark",dragon:"fire",fallen_angel:"light",fallenangel:"light"});
  const SIZE_RULES = Object.freeze({min:0.1,max:10,minStack:1,maxStack:10});
  const unitSize = u => clamp(Number(u?.size)||1,SIZE_RULES.min,SIZE_RULES.max);
  const maxStackForSize = size => {const value=clamp(Number(size)||1,SIZE_RULES.min,SIZE_RULES.max);if(value>=8)return 1;if(value>=5)return 2;if(value>=3)return 3;if(value>=0.8)return 4;return clamp(Math.min(10,Math.ceil(4+Math.round((0.8-value)*10))),1,10);};
  // Size-to-BP bands: 0.1–0.2 = 8, 0.3–0.4 = 7, 0.5–0.6 = 6,
  // 0.7–0.8 = 5, 0.9–2 = 4, 2.5–5 = 3, and 6–10 = 2.
  const battlePointsForSize = size => {const value=clamp(Number(size)||1,SIZE_RULES.min,SIZE_RULES.max);if(value<=0.2)return 8;if(value<=0.4)return 7;if(value<=0.6)return 6;if(value<=0.8)return 5;if(value<=2)return 4;if(value<=5)return 3;return 2;};
  const stackSizeFor = u => unitSize(u)*Math.max(1,Number(u?.count)||1);
  // Future combat data only: these multipliers are intentionally not applied to damage yet.
  // Affinity-to-attack alignment is separate from attack-element effectiveness against a target.
  const ELEMENTAL_AFFINITY_DAMAGE_MULTIPLIERS = {same:1.5,different:0.75};
  const ELEMENTAL_TYPE_CHART = {
    water:{water:0.33,fire:2,earth:1,air:1,light:0.9,dark:0.9},
    fire:{water:1,fire:0.33,earth:2,air:1,light:0.9,dark:0.9},
    earth:{water:1,fire:1,earth:0.33,air:2,light:0.9,dark:0.9},
    air:{water:2,fire:1,earth:1,air:0.33,light:0.9,dark:0.9},
    light:{water:0.9,fire:0.9,earth:0.9,air:0.9,light:0.33,dark:2},
    dark:{water:0.9,fire:0.9,earth:0.9,air:0.9,light:2,dark:0.33}
  };
  const ELEMENTAL_DATA = Object.freeze({
    elements:ELEMENTS,
    affinityAttackMultipliers:ELEMENTAL_AFFINITY_DAMAGE_MULTIPLIERS,
    attackVsAffinity:ELEMENTAL_TYPE_CHART
  });
  const UNIT_CATALOG = window.GameMonsterCatalog?.units;
  const BASE_CHARACTER_CATALOG = window.GameMonsterCatalog?.characterTemplates;
  if(!UNIT_CATALOG || typeof UNIT_CATALOG!=="object") throw new Error("Monster catalogue failed to load before the game engine.");
  if(!BASE_CHARACTER_CATALOG || typeof BASE_CHARACTER_CATALOG!=="object") throw new Error("Base character catalogue failed to load before the game engine.");
  const HUMAN_BASE_DEFINITION=BASE_CHARACTER_CATALOG.human;
  const DEMON_LORD_BASE_DEFINITION=BASE_CHARACTER_CATALOG.demon_lord;
  if(!HUMAN_BASE_DEFINITION||!DEMON_LORD_BASE_DEFINITION)throw new Error("Canonical Human and Demon Lord creature profiles must load before the game engine.");
  function creatureDefinitionById(id){const key=String(id||"");return UNIT_CATALOG[key]||BASE_CHARACTER_CATALOG[key]||null;}
  function demonLordCreatureDefinition(player={}) {
    const race=String(player?.race||"").toLowerCase().trim().replace(/[ -]/g,"_");
    const normalized=race==="vampire"?"vampiric":race;
    if(player?.raceChosen===true&&normalized!=="demon_lord"){
      const selected=BASE_CHARACTER_CATALOG["demon_lord_"+normalized];
      if(selected?.isDemonLordRaceTemplate===true)return selected;
    }
    const raw=String(player?.creatureDefinitionId||"").trim();
    if(raw&&BASE_CHARACTER_CATALOG[raw]?.isDemonLord===true)return BASE_CHARACTER_CATALOG[raw];
    return DEMON_LORD_BASE_DEFINITION;
  }
  function applyDemonLordCreatureDefinition(player={}) {
    const definition=demonLordCreatureDefinition(player);
    player.creatureDefinitionId=definition.id;player.isDemonLord=true;
    player.species=definition.species||definition.race||"demon_lord";
    player.raceFamily=definition.raceFamily||"demon_lord";
    player.baseSpeed=Number(definition.speed)||10;
    player.speed=player.baseSpeed;
    player.damage=Number(definition.damage??5);player.baseDamage=player.damage;player.isHumanoid=definition.isHumanoid===true;player.canUseWeapons=definition.canUseWeapons===true;
    player.range=Math.max(1,Number(definition.range)||1);
    player.role=definition.role||"melee";
    player.elementalAffinity=definition.elementalAffinity||"dark";
    player.attackElement=definition.attackElement||player.elementalAffinity;
    player.size=Number(definition.size)||1;player.totalSize=player.size;
    player.maxStack=Number(definition.maxStack)||1;
    player.poise=player.size*10;player.battlePoints=battlePointsForSize(player.size);
    player.baseXP=Number(definition.baseXP)||DEMON_LORD_BASE_DEFINITION.baseXP;
    player.baseProfileStats=clone(definition.baseStats||{});
    return definition;
  }
  const ROOM_CATALOG = {
    corridor_horizontal:{name:"Horizontal Corridor",dp:0,ap:3,kind:"path",hostile:false,orientation:"horizontal"},
    corridor_vertical:{name:"Vertical Corridor",dp:0,ap:3,kind:"path",hostile:false,orientation:"vertical"},
    trap_corridor_horizontal:{name:"Horizontal Trap Corridor",dp:3,ap:18,kind:"trap",hostile:true,orientation:"horizontal"},
    trap_corridor_vertical:{name:"Vertical Trap Corridor",dp:3,ap:18,kind:"trap",hostile:true,orientation:"vertical"},
    wall:{name:"Wall",dp:0,ap:1,kind:"wall",hostile:false,blocking:true},
    throne_room:{name:"Throne Room",dp:0,ap:0,kind:"special",hostile:false},
    chamber:{name:"Empty Chamber",dp:0,ap:5,kind:"room",hostile:false},
    breeding_chamber:{name:"Breeding Chamber",dp:1,ap:1,kind:"room",hostile:false},
    vault:{name:"Vault / Treasury",dp:1,ap:1,kind:"room",hostile:false},
    barracks:{name:"Barracks",dp:1,ap:1,kind:"room",hostile:false},
    armory:{name:"Armory",dp:1,ap:1,kind:"room",hostile:false},
    prison_cell:{name:"Prison Cells",dp:1,ap:1,kind:"room",hostile:false,prisonerCapacity:8},
    monster_den:{name:"Monster Den",dp:1,ap:1,kind:"room",hostile:true},
    safe_room:{name:"Player Safe Room",dp:-50,ap:25,kind:"safe",hostile:false},
    chest:{name:"Treasure Chest",dp:-1,ap:8,kind:"loot",hostile:false}
  };
  const DUNGEON_TILESET_CATALOG = Object.freeze({
    arcane_rift:"Arcane Rift",castle:"Abandoned Castle",cave:"Mines",coastline:"Coastline",
    desert:"Desert",estate:"Vampiric Estate",factory:"Factory",forest:"Forest",
    lakeland:"Lakeland",mesa:"Mesa",mountain:"Mountain",riverland:"Riverland",
    snow:"Snowfield",town:"Destroyed Village",volcano:"Volcano / Magma Lair"
  });
  const DUNGEON_TILESET_IDS = Object.freeze(Object.keys(DUNGEON_TILESET_CATALOG));
  const DUNGEON_TILESET_OPTIONS = Object.freeze({
    // Automatic mode retains the terrain-specific default pools. Manual choices
    // may use any ID in DUNGEON_TILESET_CATALOG, independent of terrain.
    plains:["forest","castle","town","factory","riverland"],
    forest:["forest","castle","town","factory"],
    desert:["castle","factory","town","desert"],
    mountains:["cave","estate","castle","mountain"],
    hills:["cave","estate","castle"],
    volcano:["volcano","estate"],
    arcane_rift:["snow","arcane_rift","castle"],
    tundra:["snow"],
    mesa:["mesa","castle"],
    lakeland:["lakeland","town"],
    riverland:["riverland","castle","town"],
    coastland:["coastline","town"]
  });
  function getDungeonTileset(state) {
    const manual=String(state?.dungeon?.tilesetId||"").trim().toLowerCase();
    if(DUNGEON_TILESET_IDS.includes(manual))return manual;
    const terrain=String(state?.player?.territory?.terrain||"").trim().toLowerCase();
    if(terrain==="ocean")return null;
    const choices=DUNGEON_TILESET_OPTIONS[terrain];
    if(!choices?.length)return "forest";
    const seed=Math.abs(Math.floor(Number(state?.meta?.seed)||0));
    return choices[seed%choices.length];
  }
  function randomDungeonArtVariant() { return Math.floor(Math.random()*8); }
  const RECIPES = window.GameItemCatalog.recipes;
  const CONDITION_CATALOG = {
    invader_limit_12:{name:"Limited Incursion",description:"No more than 12 invaders may enter at once.",dp:80,ap:100,approved:true},
    hostile_terrain:{name:"Hostile Terrain",description:"The dungeon's terrain hinders intruders.",dp:35,ap:55,approved:true},
    mana_drain:{name:"Mana Suppression",description:"Intruders slowly lose mana while inside.",dp:45,ap:70,approved:true}
  };

  const STATUS_SCALING_TIERS=Object.freeze([{min:1,max:15,label:"Minor"},{min:16,max:30,label:"Moderate"},{min:31,max:65,label:"Severe"},{min:66,max:100,label:"Critical"}]);
  const STATUS_EFFECT_CATALOG=Object.freeze({
    bleeding:{name:"Bleeding",kind:"scaling",description:"Deals HP damage each turn.",tiers:["Minor","Heavy","Severe","Catastrophic"]},
    pain:{name:"Pain",kind:"scaling",description:"Reduces accuracy and evasion; at 80% causes Down Shock and at 100% causes Pain Shock.",tiers:["Light","High","Intense","Critical","Deadly"],thresholds:[{min:1,max:30},{min:31,max:60},{min:61,max:79},{min:80,max:99},{min:100,max:100}]},
    fracture:{name:"Fracture",kind:"scaling",description:"Reduces stamina regeneration and movement speed.",tiers:["Minor","Heavy","Severe","Catastrophic"]},
    poisoned:{name:"Poisoned",kind:"scaling",description:"Gradually reduces HP, stamina, and mana.",tiers:["Minor","Heavy","Severe","Catastrophic"]},
    regenerating:{name:"Regenerating",kind:"scaling",description:"Restores HP and gradually heals ordinary wounds.",tiers:["Recovering","Regenerating","Blessed","Apotheosis"],thresholds:[{min:1,max:15},{min:16,max:35},{min:36,max:80},{min:81,max:100}],healPct:[5,15,25,55]},
    wither:{name:"Wither",kind:"progression",description:"Advances through Tired, Drained, Frail, Husk, and Death stages by turn count.",stages:["Tired","Drained","Frail","Husk","Death"]},
    rended:{name:"Rended",kind:"binary",description:"Armor-related effect; mechanics deferred until the armor system is implemented."},
    weakened:{name:"Weakened",kind:"scaling",description:"Reduces damage dealt."},
    disoriented:{name:"Disoriented",kind:"scaling",description:"Reduces accuracy, tracking, and evasion."},
    suppressed:{name:"Suppressed",kind:"scaling",description:"Reduces accuracy and skill effectiveness."},
    enraged:{name:"Enraged",kind:"scaling",description:"Increases physical damage while reducing evasion and defense."},
    crippled:{name:"Crippled",kind:"scaling",description:"Reduces speed, dodge, and fleeing effectiveness."},
    mana_sickness:{name:"Mana Sickness",kind:"scaling",description:"Reduces magical damage and mana regeneration."},
    cursed:{name:"Cursed",kind:"scaling",description:"Reduces healing received and increases incoming damage."},
    magic_fatigue:{name:"Magic Fatigue",kind:"scaling",description:"Reduces spell damage and increases spell BP costs."},
    disrupted:{name:"Disrupted",kind:"turn",description:"Prevents magical attacks and spellcasting for its duration; physical actions remain available."},
    fortified:{name:"Fortified",kind:"scaling",description:"Armor-related defensive effect; mechanics deferred until the armor system is implemented."},
    resistant:{name:"Resistant",kind:"scaling",description:"Reduces damage from a specified element."},
    adapted:{name:"Adapted",kind:"scaling",description:"Builds resistance to repeated damage from a specified element."},
    stabilized:{name:"Stabilized",kind:"scaling",description:"Prevents bleeding and HP loss from worsening."},
    burning:{name:"Burning",kind:"scaling",description:"Applies Burn damage over time." ,damageType:"burn"},
    frostbite:{name:"Frostbite",kind:"scaling",description:"Applies the Frostbite injury and its movement penalties.",injuryType:"frostbite"},
    drenched:{name:"Drenched",kind:"turn",description:"Applied by water attacks; reduces incoming fire damage."},
    petrified:{name:"Petrified",kind:"scaling",description:"Progressively reduces movement and can eventually prevent movement."},
    hastened:{name:"Hastened",kind:"turn",description:"Increases action or movement tempo for its duration."},
    slowed:{name:"Slowed",kind:"turn",description:"Reduces movement tempo for its duration."},
    overwatch:{name:"Overwatch",kind:"turn",description:"Prepares a counterattack against qualifying enemies."},
    reflecting:{name:"Reflecting",kind:"turn",description:"Reflects a portion of incoming damage."},
    thorns:{name:"Thorns",kind:"turn",description:"Damages enemies that strike the affected character with physical attacks."},
    channeling:{name:"Channeling",kind:"turn",description:"Builds magical power while the character channels."},
    charging:{name:"Charging",kind:"turn",description:"Builds physical attack power while the character charges."},
    marked:{name:"Marked",kind:"turn",description:"Makes the target easier to track and hit."},
    taunted:{name:"Taunted",kind:"turn",description:"Draws enemy targeting toward the taunting source."},
    invisible:{name:"Invisible",kind:"turn",description:"Stealth-related effect; mechanics deferred until the stealth system is implemented."},
    camouflaged:{name:"Camouflaged",kind:"turn",description:"Stealth-related effect; mechanics deferred until the stealth system is implemented."},
    fearful:{name:"Fearful",kind:"scaling",description:"Reduces combat effectiveness and increases fleeing."},
    resting:{name:"Resting",kind:"turn",description:"Cannot act until awakened or the effect expires."},
    last_stand:{name:"Last Stand",kind:"turn",description:"Temporarily prevents death until the effect expires."},
    undead:{name:"Undead",kind:"trait",description:"Cannot be permanently killed unless Light damage deals the killing blow."},
    splitting:{name:"Splitting",kind:"trait",description:"Eligible attacks may deal half damage and split the unit into two; split offspring cannot split again."},
    rooted:{name:"Rooted",kind:"turn",description:"Prevents movement; rooted members of a moving stack are left behind."},
    silenced:{name:"Silenced",kind:"turn",description:"Prevents skills and spells from being cast."},
    stunned:{name:"Stunned",kind:"turn",description:"Reduces combat BP to zero for the affected turn."},
    blinded:{name:"Blinded",kind:"turn",description:"Doubles combat BP costs and reduces accuracy and evasion."},
    hexed:{name:"Hexed",kind:"scaling",description:"Consumes current and maximum mana over time."},
    frozen:{name:"Frozen",kind:"turn",description:"Prevents movement and applies Frostbite each frozen turn."},
    encouraged:{name:"Encouraged",kind:"turn",description:"Reduces flee chance."},
    rallied:{name:"Rallied",kind:"turn",description:"Stops fleeing, reduces flee chance, and restores 20% stamina and mana; only applies when the leader has not ordered retreat."},
    powered_up:{name:"Powered Up",kind:"turn",description:"Adds 5 percentage points to stamina and mana regeneration."},
    inspired:{name:"Inspired",kind:"turn",description:"Multiplies skill and spell damage by 1.15."},
    cleansed:{name:"Cleansed",kind:"turn",description:"Removes turn-based negative statuses and prevents new turn-based negative statuses for one turn."}
  });
  const ATTACK_EFFECT_CATALOG=Object.freeze({
    lifesteal:{name:"Lifesteal",description:"Restores HP based on damage dealt."},
    leech:{name:"Leech",description:"Restores mana based on damage dealt."}
  });
  function statusEffectTier(key,value){const def=STATUS_EFFECT_CATALOG[key];if(!def||def.kind!=="scaling")return null;const tiers=def.thresholds||STATUS_SCALING_TIERS.map(t=>({min:t.min,max:t.max}));for(let i=0;i<tiers.length;i++)if(value>=tiers[i].min&&value<=tiers[i].max)return def.tiers[i];return null;}
  function applyStatusEffect(unit,key,options={}){const def=STATUS_EFFECT_CATALOG[key];if(!def)throw new Error("Unknown status effect: "+key);if(key==="fearful"&&unit?.personality==="uncaring")return {id:null,key,remainingTurns:0,ignored:true};unit.statusEffects=Array.isArray(unit.statusEffects)?unit.statusEffects:[];const amount=clamp(Number(options.amount??options.value??(def.kind==="scaling"?1:0))||0,0,100),duration=Math.max(0,Math.floor(Number(options.duration)||0)),existing=unit.statusEffects.find(x=>x.key===key);if(def.kind==="scaling"){if(existing)existing.amount=clamp((Number(existing.amount)||0)+amount,0,100);else unit.statusEffects.push({id:uid("status"),key,amount,source:options.source||null,element:options.element||null,appliedTurn:Number(options.turn)||0});}else if(existing){existing.remainingTurns=duration||existing.remainingTurns||0;existing.source=options.source||existing.source||null;existing.stacks=Math.max(1,Number(existing.stacks)||1);}else unit.statusEffects.push({id:uid("status"),key,remainingTurns:duration,stage:0,turns:0,source:options.source||null,element:options.element||null,appliedTurn:Number(options.turn)||0});const applied=unit.statusEffects.find(x=>x.key===key);if(key==="stunned"&&unit.id==="player")unit.ap=0;if(key==="rallied"){unit.retreating=false;unit.stamina=Math.min(effectiveMaxStamina(unit),(Number(unit.stamina)||0)+Math.ceil(effectiveMaxStamina(unit)*.2));unit.mana=Math.min(effectiveMaxMana(unit),(Number(unit.mana)||0)+Math.ceil(effectiveMaxMana(unit)*.2));}if(key==="cleansed"){unit.statusEffects=unit.statusEffects.filter(x=>!["bleeding","poisoned","burning","fracture","disoriented","suppressed","weakened","crippled","mana_sickness","cursed","magic_fatigue","hexed","rooted","silenced","stunned","blinded","frozen","slowed","fearful","petrified","rended"].includes(x.key));unit.statusEffects.push({id:uid("status"),key:"cleansed",remainingTurns:1,turns:0});}return applied;}
  function removeStatusEffect(unit,key){unit.statusEffects=(unit.statusEffects||[]).filter(x=>x.key!==key);return unit.statusEffects.length;}
  function tickStatusEffects(unit){unit.statusEffects=Array.isArray(unit.statusEffects)?unit.statusEffects:[];const expired=[];for(const effect of unit.statusEffects){if(Number.isFinite(effect.remainingTurns)&&effect.remainingTurns>0){effect.remainingTurns--;if(effect.remainingTurns<=0)expired.push(effect.key);}effect.turns=(Number(effect.turns)||0)+1;}unit.statusEffects=unit.statusEffects.filter(x=>!expired.includes(x.key));return expired;}
  function statusEffect(unit,key){return (unit?.statusEffects||[]).find(effect=>effect.key===key)||null;}
  function statusAmount(unit,key){return clamp(Number(statusEffect(unit,key)?.amount)||0,0,100);}
  function hasStatus(unit,key){return !!statusEffect(unit,key);}
  function statusScale(unit,key,maxPenalty){return maxPenalty*(statusAmount(unit,key)/100);}
  function statusIncomingDamageMultiplier(unit,element=null,category="melee") {
    if(hasStatus(unit,"invincible"))return 0;
    let mult=1;
    if(hasStatus(unit,"cursed"))mult*=1+statusScale(unit,"cursed",.3);
    if(element==="fire"&&hasStatus(unit,"drenched"))mult*=.5;
    const resistant=statusEffect(unit,"resistant");
    if(resistant&&(!resistant.element||resistant.element===element))mult*=1-statusScale(unit,"resistant",.5);
    const adapted=statusEffect(unit,"adapted");
    if(adapted&&(!adapted.element||adapted.element===element))mult*=1-statusScale(unit,"adapted",.35);
    const magical=category==="magic"||category==="debuff"||category==="control";
    const resistance=magical
      ?Number(unit?.magicalResistance??unit?.baseStats?.magicalResistance??unit?.stats?.magicalResistance??0)
      :Number(unit?.physicalResistance??unit?.baseStats?.physicalResistance??unit?.stats?.physicalResistance??0);
    mult*=1-clamp(Number.isFinite(resistance)?resistance:0,0,.85);
    const passive=creaturePassiveModifiers(unit);mult*=1-passive.damageReduction;
    return Math.max(0,mult);
  }
  function processStatusTurn(unit){if(!unit||typeof unit!=="object")return [];unit.statusEffects=Array.isArray(unit.statusEffects)?unit.statusEffects:[];const log=[],maxHp=Math.max(1,Number(unit.maxHp)||100),maxStamina=effectiveMaxStamina(unit),maxMana=effectiveMaxMana(unit);const damage=(key,pct)=>{const amount=statusAmount(unit,key);if(amount<=0)return;const tier=amount<=15?0:amount<=30?1:amount<=65?2:3;const rates={bleeding:[.01,.025,.05,.1],poisoned:[.005,.01,.025,.05],burning:[.01,.02,.04,.08],hexed:[.01,.02,.04,.08]};const rate=rates[key]?.[tier]||0;if(!rate)return;const loss=Math.max(1,Math.round((key==="hexed"?maxMana:maxHp)*rate));if(key==="hexed"){unit.mana=Math.max(0,(Number(unit.mana)||0)-loss);unit.manaCapReduced=true;}else{unit.hp=Math.max(0,(Number(unit.hp)||0)-loss);if(key==="poisoned"){unit.stamina=Math.max(0,(Number(unit.stamina)||0)-Math.max(1,Math.round(maxStamina*rate)));unit.mana=Math.max(0,(Number(unit.mana)||0)-Math.max(1,Math.round(maxMana*rate)));}}log.push(key+" dealt "+loss+" "+(key==="hexed"?"mana":"HP")+" damage.");};if(!hasStatus(unit,"stabilized"))damage("bleeding");damage("poisoned");damage("burning");damage("hexed");if(hasStatus(unit,"frozen")){applyWound(unit,1,"frostbite");log.push("Frozen: Frostbite injury worsened.");}const wither=statusEffect(unit,"wither");if(wither){wither.turns=(Number(wither.turns)||0)+1;wither.stage=Math.min(4,Math.floor(wither.turns/3));if(wither.stage>=4){unit.hp=0;unit.status="dead";log.push("Wither reached Death.");}else log.push("Wither advanced to "+["Tired","Drained","Frail","Husk"][wither.stage]+".");if(wither.stage===2&&!wither.frailApplied){unit.maxHp=Math.max(1,Math.round(maxHp*.5));unit.hp=Math.min(unit.hp,unit.maxHp);unit.maxMana=Math.max(1,Math.round(maxMana*.5));wither.frailApplied=true;}}const regen=statusEffect(unit,"regenerating");if(regen){const tier=regen.amount<=15?0:regen.amount<=35?1:regen.amount<=80?2:3,pct=[.05,.15,.25,.55][tier],gain=Math.min(maxHp-(Number(unit.hp)||0),Math.max(1,Math.round(maxHp*pct)));unit.hp=Math.min(maxHp,(Number(unit.hp)||0)+gain);log.push("Regenerating restored "+gain+" HP.");}const expired=unit.statusEffects.filter(effect=>Number.isFinite(effect.remainingTurns)&&effect.remainingTurns>0&&effect.remainingTurns<=1).map(effect=>effect.key);for(const effect of unit.statusEffects){if(Number.isFinite(effect.remainingTurns)&&effect.remainingTurns>0)effect.remainingTurns--;effect.turns=(Number(effect.turns)||0)+1;}unit.statusEffects=unit.statusEffects.filter(effect=>!Number.isFinite(effect.remainingTurns)||effect.remainingTurns>0);if(expired.includes("last_stand")&&unit.lastStandPendingDeath){unit.hp=0;unit.lastStandPendingDeath=false;log.push("Last Stand expired; the character could no longer resist death.");}if(unit.hp<=0){unit.hp=0;unit.status="dead";unit.deathCause=hasStatus(unit,"bleeding")?"bleeding":hasStatus(unit,"poisoned")?"poison":"status effect";}return log;}
  function consumeAttackPreparation(unit,category){let bonus=1;const magical=category==="magic"||category==="control"||category==="debuff";for(const [key,kind] of [["channeling","magic"],["charging","physical"]]){const effect=statusEffect(unit,key);if(effect&&((magical)===(kind==="magic"))){bonus*=1+.25*Math.max(1,Number(effect.stacks)||1);removeStatusEffect(unit,key);}}return bonus;}
  function applySpecialSurvival(unit,damage,source="physical"){let dealt=Math.max(0,Math.round(damage));const light=/light|holy|radiant|smite/i.test(String(source));if(dealt>=Number(unit.hp||0)&&hasStatus(unit,"undead")&&!light){dealt=Math.max(0,Number(unit.hp||1)-1);unit.hp=1;return {damage:dealt,saved:"undead"};}if(dealt>=Number(unit.hp||0)&&hasStatus(unit,"last_stand")){dealt=Math.max(0,Number(unit.hp||1)-1);unit.hp=1;unit.lastStandPendingDeath=true;return {damage:dealt,saved:"last_stand"};}return {damage:dealt,saved:null};}
  function trySplitEnemy(b,target,damage){if(!hasStatus(target,"splitting")||target.splitDisabled||target.splitFrom)return {damage,split:false};if(Math.random()>=.25)return {damage,split:false};const p=target.position||{x:0,y:0},occupied=q=>b.enemies.some(e=>e!==target&&e.status==="active"&&e.position?.x===q.x&&e.position?.y===q.y),options=[{x:p.x,y:p.y-1},{x:p.x+1,y:p.y},{x:p.x,y:p.y+1},{x:p.x-1,y:p.y}].filter(q=>q.x>=0&&q.y>=0&&q.x<b.mapWidth&&q.y<b.mapHeight&&!occupied(q));if(!options.length)return {damage,split:false};const reduced=Math.max(1,Math.round(damage*.5));const totalHp=Math.max(2,Number(target.hp)||2),first=Math.ceil(totalHp/2),second=Math.floor(totalHp/2);target.hp=first;target.maxHp=Math.max(first,Math.ceil((Number(target.maxHp)||totalHp)/2));target.splitDisabled=true;removeStatusEffect(target,"splitting");const child=clone(target);child.id=uid("split");child.name=(target.name||"Unit")+" Split";child.hp=second;child.maxHp=Math.max(1,Math.floor((Number(target.maxHp)||totalHp)/1));child.position=options[0];child.splitFrom=target.id;child.splitDisabled=true;child.statusEffects=(child.statusEffects||[]).filter(x=>x.key!=="splitting");b.enemies.push(child);b.log.unshift(target.name+" split into two units! The triggering attack dealt half damage.");return {damage:reduced,split:true};}
  function triggerDefensiveEffects(defender,attacker,damage,b,attackerIsPlayer=false){if(!defender||!attacker||damage<=0)return 0;let retaliation=0;if(hasStatus(defender,"thorns"))retaliation+=Math.max(1,Math.round(damage*.2));if(hasStatus(defender,"reflecting"))retaliation+=Math.max(1,Math.round(damage*.3));if(hasStatus(defender,"overwatch")){retaliation+=Math.max(1,Math.round((Number(defender.damage)||5)*1.5));removeStatusEffect(defender,"overwatch");}if(retaliation>0){if(attackerIsPlayer){attacker.hp=Math.max(0,attacker.hp-retaliation);staminaDamage(attacker,retaliation);}else{attacker.hp=Math.max(0,(Number(attacker.hp)||0)-retaliation);if(attacker.hp<=0)attacker.status="defeated";}b.log.unshift(defender.name+" triggered defensive effects for "+retaliation+" retaliation damage.");}return retaliation;}
  function createInitialState(start) {
    if (!start || !Number.isFinite(start.lat) || !Number.isFinite(start.lng))
      throw new Error("A valid starting territory is required.");
    const demonLordBase=DEMON_LORD_BASE_DEFINITION;
    const suppliedProfile=start.playerProfile&&typeof start.playerProfile==="object"?start.playerProfile:null;
    let playerName=demonLordBase.name||"Demon Lord",playerGender="",startingSkill=null;
    if(suppliedProfile){
      playerName=String(suppliedProfile.name||"").trim();
      playerGender=String(suppliedProfile.gender||suppliedProfile.sex||"");
      if(!playerName)throw new Error("Player character creation requires a non-empty character name.");
      if(!["Male","Female"].includes(playerGender))throw new Error("Player character creation requires Male or Female.");
      const classMatches=Object.values(window.GameSkillCatalogue?.classes||{}).filter(entry=>{
        const className=String(entry?.className||"").trim().toLowerCase();
        return className==="aura knight"&&String(entry?.rank||"").toUpperCase()==="S";
      });
      if(classMatches.length!==1)throw new Error("The S-rank Aura Knight active-skill catalogue is unavailable or ambiguous.");
      const auraKnightActive=classMatches[0].active;
      if(!Array.isArray(auraKnightActive)||auraKnightActive.length!==10||auraKnightActive.some(skill=>skill?.kind!=="active"))
        throw new Error("The S-rank Aura Knight must provide exactly ten active skills.");
      const requestedSkillId=String(suppliedProfile.startingSkillId||"");
      startingSkill=auraKnightActive.find(skill=>String(skill?.id||"")===requestedSkillId)||null;
      if(!startingSkill)throw new Error("The selected starting skill is not in the S-rank Aura Knight active-skill pool.");
      startingSkill=clone(startingSkill);
    }
    const initialPlayer={id:"player",creatureDefinitionId:demonLordBase.id,isDemonLord:true,
      race:"Demon Lord",raceChosen:false,species:demonLordBase.species,baseSpeed:demonLordBase.speed,
      rank:demonLordBase.rank||"E",size:Number(demonLordBase.size)||1,stats:initialDemonLordStatRanks(demonLordBase)};
    const initialHp=demonLordMaxHpFor(initialPlayer),initialStamina=maxStaminaFor(initialPlayer),initialMana=maxManaFor(initialPlayer);
    const cells = [];
    for (let y=0;y<10;y++) for (let x=0;x<10;x++) {
      const type = (x===0&&y===0)?"entrance":(x===9&&y===9)?"core":(x===8&&y===9)?"throne_room":(x===1&&y===0)?"corridor_horizontal":"empty";
      cells.push({x,y,type,room:null,unitIds:[],artVariant:randomDungeonArtVariant()});
    }
    const state={
      schemaVersion:1, meta:{createdAt:new Date().toISOString(),turn:1,day:1,phase:"world",seed:Math.floor(Math.random()*1e9)},
      player:{id:"player",name:playerName,gender:playerGender,sex:playerGender,startingSkillId:startingSkill?.id||null,startingSkill,creatureDefinitionId:demonLordBase.id,isDemonLord:true,
        baseXP:Number(demonLordBase.baseXP),faction:"Chaos",race:"Demon Lord",raceChosen:false,rank:demonLordBase.rank||"E",
        species:demonLordBase.species,baseSpeed:demonLordBase.speed,size:Number(demonLordBase.size)||1,totalSize:Number(demonLordBase.size)||1,
        maxStack:5,poise:(Number(demonLordBase.size)||1)*10,battlePoints:battlePointsForSize(demonLordBase.size),
        level:1,xp:0,totalXP:0,xpNext:29,xpProgressionType:"demonLord",hp:initialHp,maxHp:initialHp,baseMaxHp:initialHp,
        stamina:initialStamina,maxStamina:initialStamina,baseMaxStamina:initialStamina,staminaPotionsUsed:0,
        mana:initialMana,maxMana:initialMana,baseMaxMana:initialMana,manaPotionsUsed:0,xpNext:10000,sp:10,
        elementalAffinity:demonLordBase.elementalAffinity||"dark",attackElement:demonLordBase.attackElement||null,elementalAttacks:[],
        stats:initialPlayer.stats,
        ap:100,apMax:100,baseApMax:100,dpUsed:0,dpCapacity:10,territory:{id:start.id,country:start.country,countryId:start.countryId||null,lat:start.lat,lng:start.lng,terrain:start.terrain||null},
        kills:{players:0,monsters:0},unitsSpawned:0,unitsLost:0,skills:[],activeSkills:startingSkill?[clone(startingSkill)]:[],equipment:{},vassalIds:[],territoryCount:1,territoryIds:[String(start.id)],
        territoryGroups:[{id:"main",territoryIds:[String(start.id)],vassalIds:[],unsupervisedSinceDay:null}],territoryGroupsUnlocked:false},
      dungeon:{floors:[{id:"floor-1",level:1,name:"Ground Floor",width:10,height:10,cells,entrance:{x:0,y:0},core:{x:9,y:9},lightLevel:5,lightingConfigured:false}],rooms:[{id:"throne-room-default",floorId:"floor-1",template:"throne_room",name:"Throne Room",x:8,y:9,dp:0,apCost:0,blocking:false,hostile:false,artVariant:randomDungeonArtVariant()}],lights:[],conditions:[],entrance:{x:0,y:0},core:{x:9,y:9}},
      units:[],vassals:[],inventory:{items:[],offerPool:[],materials:{herb:5,iron:5,hide:5,wood:5},gold:0,silver:0,copper:0},
      prisoners:[],prisonerHistory:[],prisonerSystem:{lastProcessedDay:1,lastWillActionDay:0},dmRequests:[],events:[{id:uid("event"),turn:1,type:"system",text:"Your first day as a Demon Lord begins."}],
      world:{population:{order:5598600000,neutral:1398600000,chaos:1400000},territoryLedger:[],relationships:[],order:{}}
    };
    applyDemonLordCreatureDefinition(state.player);ensureOrderSystems(state);ensureRelationships(state);ensureDemonLordRaceProgress(state.player);refreshDemonLordCurrentLight(state);refreshDemonLordDerivedResources(state.player,{preserveRatio:true});return state;
  }

  function assertState(s) {
    if (!s || s.schemaVersion!==1 || !s.player || !s.dungeon) throw new Error("Invalid game state.");
    if (!Number.isFinite(s.player.ap) || s.player.ap<0) throw new Error("Invalid AP value.");
    if (s.dungeon.conditions.length>3) throw new Error("A dungeon cannot have more than three special conditions.");
    return true;
  }
  function addEvent(s,type,text,extra={}) {
    s.events.unshift({id:uid("event"),turn:s.meta.turn,day:s.meta.day,type,text,...extra});
    if(s.events.length>100)s.events.length=100;
  }
  const RELATIONSHIP_TIERS=Object.freeze({trust:[{min:0,max:9,name:"Hostile"},{min:10,max:24,name:"Disobedient"},{min:25,max:39,name:"Unreliable"},{min:40,max:54,name:"Neutral"},{min:55,max:69,name:"Reliable"},{min:70,max:84,name:"Loyal"},{min:85,max:100,name:"Devoted"}],bond:[{min:0,max:19,name:"Acquaintance"},{min:20,max:39,name:"Familiar"},{min:40,max:59,name:"Friendly"},{min:60,max:79,name:"Close"},{min:80,max:100,name:"Soul Bound"}]});
  function relationshipKey(a,b){return String(a)+"::"+String(b);}
  function findCharacter(s,id){
    if(id==="player")return s.player||null;
    const local=[...(s.units||[]),...(s.vassals||[]),...(s.combat?.enemies||[])].find(v=>v?.id===id);
    if(local)return local;
    const registry=s.world?.order?.namedAdventurers;
    return registry?.adventurers?.[id]||registry?.governmentHeads?.[id]||null;
  }
  function relationshipDefault(s,a,b){
    const diplomatic=diplomacyRelationshipDefault(s,a,b);if(diplomatic)return diplomatic;
    const from=findCharacter(s,a),to=findCharacter(s,b);
    if(b==="player")return from&&s.vassals?.some(v=>v.id===a)?{trust:60,bond:15}:{trust:50,bond:10};
    if(from?.partyId&&to?.partyId&&from.partyId===to.partyId)return {trust:50,bond:20};
    if(s.combat?.enemies?.some(v=>v.id===a)&&s.combat?.enemies?.some(v=>v.id===b))return {trust:50,bond:20};
    return {trust:50,bond:10};
  }
  function ensureMorality(character){
    if(!character||!character.id)return null;
    character.morality=clamp(Number.isFinite(Number(character.morality))?Number(character.morality):50,0,100);
    character.conduct=character.conduct&&typeof character.conduct==="object"?character.conduct:{};
    for(const key of ["betrayals","abandonments","brokenPromises","stolenLoot"])character.conduct[key]=Math.max(0,Math.floor(Number(character.conduct[key])||0));
    if(character.isNamedAdventurer)delete character.disloyalty;
    return character.conduct;
  }
  // New named adventurers use morality and persistent Trust/Bond only. Legacy combat actors
  // retain a neutral, non-random compatibility record for older combat interactions.
  function ensureDisloyaltyProfile(character){
    if(!character||!character.id)return null;
    if(character.isNamedAdventurer)return ensureMorality(character);
    if(!character.disloyalty||typeof character.disloyalty!=="object")character.disloyalty={rotten:false,permanent:{betrayal:0,abandonment:0,deception:0},secrets:[],betrayals:0,abandonments:0,brokenPromises:0,stolenLoot:0};
    const profile=character.disloyalty;profile.permanent=profile.permanent||{betrayal:0,abandonment:0,deception:0};profile.secrets=Array.isArray(profile.secrets)?profile.secrets:[];
    for(const key of ["betrayals","abandonments","brokenPromises","stolenLoot"])profile[key]=Math.max(0,Math.floor(Number(profile[key])||0));
    return profile;
  }
  function disloyaltyChance(s,actorId,targetId,kind="betrayal"){
    const actor=findCharacter(s,actorId),target=findCharacter(s,targetId);if(!actor||!target||actorId===targetId)return 0;
    const r=getRelationship(s,actorId,targetId);
    if(actor.isNamedAdventurer){
      ensureMorality(actor);
      const moralPressure=clamp((50-actor.morality)*.008,0,.4);
      const trustPressure=clamp((55-r.trust)*.006,0,.33);
      const bondPressure=clamp((35-r.bond)*.003,0,.105);
      return clamp(moralPressure+trustPressure+bondPressure,0,.85);
    }
    const legacy=ensureDisloyaltyProfile(actor),base=Number(legacy.permanent?.[kind])||0;
    const pressure=clamp((55-r.trust)*.006+(35-r.bond)*.003,0,.55);
    return clamp(base+(1-base)*pressure,0,.98);
  }
  function rememberConductOffender(target,field,offenderId){
    if(!target||!offenderId)return;
    const conduct=ensureMorality(target);
    const ids=Array.isArray(conduct[field])?conduct[field].map(String):[];
    const key=String(offenderId);
    if(!ids.includes(key))ids.push(key);
    if(ids.length>64)ids.splice(0,ids.length-64);
    conduct[field]=ids;
  }
  function rememberConductOffenderForVictim(s,target,targetId,field,offenderId){
    rememberConductOffender(target,field,offenderId);
    const registry=s.world?.order?.namedAdventurers;
    const persistent=registry?.adventurers?.[String(targetId)]||registry?.governmentHeads?.[String(targetId)];
    if(persistent&&persistent!==target)rememberConductOffender(persistent,field,offenderId);
  }
  function recordBetrayal(s,actorId,targetId,style="self_serving"){
    const actor=findCharacter(s,actorId),target=findCharacter(s,targetId);if(!actor||!target)throw new Error("Betrayal requires two existing characters.");
    const d=actor.isNamedAdventurer?ensureMorality(actor):ensureDisloyaltyProfile(actor);
    d.betrayals++;
    rememberConductOffenderForVictim(s,target,targetId,"betrayedByIds",actorId);
    if(actor.isNamedAdventurer)actor.morality=clamp(actor.morality-8,0,100);
    else d.secrets.push({type:"betrayal",targetId,style,turn:s.meta?.turn||0});
    adjustRelationship(s,targetId,actorId,{trust:-18,bond:-8});
    return {recorded:true,style,count:d.betrayals,morality:actor.morality};
  }
  function recordAbandonment(s,actorId,targetIds=[]){
    const actor=findCharacter(s,actorId);if(!actor)throw new Error("Abandonment requires an existing character.");
    const d=actor.isNamedAdventurer?ensureMorality(actor):ensureDisloyaltyProfile(actor);
    d.abandonments++;if(actor.isNamedAdventurer)actor.morality=clamp(actor.morality-5,0,100);
    else for(const targetId of targetIds)d.secrets.push({type:"abandonment",targetId,turn:s.meta?.turn||0});
    for(const targetId of targetIds){
      const target=findCharacter(s,targetId);if(!target)continue;
      rememberConductOffenderForVictim(s,target,targetId,"abandonedByIds",actorId);
      adjustRelationship(s,targetId,actorId,{trust:-12,bond:-5});
    }
    return {recorded:true,count:d.abandonments,morality:actor.morality};
  }
  function recordBrokenPromise(s,actorId,victimIds=[],kind="deception"){
    const actor=findCharacter(s,actorId);if(!actor)throw new Error("A broken promise requires an existing character.");
    const d=actor.isNamedAdventurer?ensureMorality(actor):ensureDisloyaltyProfile(actor);
    d.brokenPromises++;if(actor.isNamedAdventurer)actor.morality=clamp(actor.morality-3,0,100);
    else d.secrets.push({type:"broken_promise",kind,victimIds:[...victimIds],turn:s.meta?.turn||0});
    for(const victimId of victimIds)if(findCharacter(s,victimId))adjustRelationship(s,victimId,actorId,{trust:-10,bond:-3});
    return {recorded:true,kind,count:d.brokenPromises,morality:actor.morality};
  }
  function recordLootTheft(s,actorId,victimIds=[],amount=1){
    const actor=findCharacter(s,actorId);if(!actor)throw new Error("A character is required to record loot theft.");
    const d=actor.isNamedAdventurer?ensureMorality(actor):ensureDisloyaltyProfile(actor);
    d.stolenLoot+=Math.max(1,Math.floor(Number(amount)||1));
    if(actor.isNamedAdventurer)actor.morality=clamp(actor.morality-4,0,100);
    return recordBrokenPromise(s,actorId,victimIds,"loot_theft");
  }
  function demonLordOfferAcceptanceChance(s,actorId,baseChance=25){
    const actor=findCharacter(s,actorId);if(!actor)return clamp(Number(baseChance)||0,0,100);
    const d=ensureMorality(actor),registry=s.world?.order?.namedAdventurers,party=registry&&actor.partyId?registry.parties?.[actor.partyId]:null;
    const relatedIds=party?.memberIds?.filter(id=>id!==actorId)||[...(s.units||[]),...(s.vassals||[]),...(s.combat?.enemies||[])].filter(v=>v.id!==actorId).map(v=>v.id);
    const relationships=relatedIds.map(id=>getRelationship(s,actorId,id));
    const avgTrust=relationships.length?relationships.reduce((n,r)=>n+r.trust,0)/relationships.length:50;
    const avgBond=relationships.length?relationships.reduce((n,r)=>n+r.bond,0)/relationships.length:20;
    const broken=d.brokenPromises*4+d.betrayals*6+d.abandonments*3;
    return clamp((Number(baseChance)||0)+(50-actor.morality)*.45+(50-avgTrust)*.35+(25-avgBond)*.2+broken,0,100);
  }
  function ensureRelationships(s){
    s.relationships=s.relationships&&typeof s.relationships==="object"?s.relationships:{};
    const people=[s.player,...(s.units||[]),...(s.vassals||[]),...(s.combat?.enemies||[])].filter(v=>v?.id);
    for(const p of people)ensureMorality(p);
    for(const [key,old] of Object.entries(s.relationships)){
      if(!old||typeof old!=="object"||!key.includes("::")){delete s.relationships[key];continue;}
      s.relationships[key]={trust:clamp(Number(old.trust??50),0,100),bond:clamp(Number(old.bond??10),0,100)};
    }
    return s.relationships;
  }
  function getRelationship(s,a,b){if(!a||!b||a===b)return {trust:100,bond:100};s.relationships=s.relationships&&typeof s.relationships==="object"?s.relationships:{};const key=relationshipKey(a,b);if(!s.relationships[key])s.relationships[key]=relationshipDefault(s,a,b);const relationship=s.relationships[key],actor=b==="player"?(s.units||[]).find(u=>u.id===a&&!u.vassal):null;return clone(actor?.stackGroupId?{...relationship,trust:clamp(Number(actor.stackTrust??relationship.trust),0,100)}:relationship);}
  function relationshipTier(value,type="trust"){const n=clamp(Number(value)||0,0,100),tiers=RELATIONSHIP_TIERS[type]||RELATIONSHIP_TIERS.trust;return tiers.find(v=>n>=v.min&&n<=v.max)?.name||tiers[tiers.length-1].name;}
  function adjustRelationship(s,a,b,changes={},reason=""){if(!a||!b||a===b)throw new Error("Two different character IDs are required.");s.relationships=s.relationships&&typeof s.relationships==="object"?s.relationships:{};const key=relationshipKey(a,b),r=s.relationships[key]||relationshipDefault(s,a,b),actor=b==="player"?(s.units||[]).find(u=>u.id===a&&!u.vassal):null;if(actor?.stackGroupId)r.trust=clamp(Number(actor.stackTrust??r.trust),0,100);const before=clone(r);r.trust=clamp(Math.round(((Number(r.trust)||0)+(Number(changes.trust)||0))*100)/100,0,100);r.bond=clamp(Math.round(((Number(r.bond)||0)+(Number(changes.bond)||0))*100)/100,0,100);s.relationships[key]=r;if(actor?.stackGroupId&&changes.trust){for(const member of s.units||[])if(!member.vassal&&member.stackGroupId===actor.stackGroupId){member.stackTrust=r.trust;s.relationships[relationshipKey(member.id,"player")]={...(s.relationships[relationshipKey(member.id,"player")]||relationshipDefault(s,member.id,"player")),trust:r.trust};}}if(reason&&(changes.trust||changes.bond))addEvent(s,"relationship",reason,{fromId:a,toId:b,trust:r.trust,bond:r.bond});return {before,after:clone(r)};}
  function recordCharacterRallied(s,id){const c=findCharacter(s,id);return adjustRelationship(s,id,"player",{trust:3},(c?.name||"An ally")+" gained trust after being rallied by the Demon Lord.");}
  function recordCharacterRevived(s,reviver,target){adjustRelationship(s,target,reviver,{trust:8,bond:5},(findCharacter(s,target)?.name||"A character")+" gained trust and bond after being revived by "+(findCharacter(s,reviver)?.name||"an ally")+".");adjustRelationship(s,reviver,target,{trust:3,bond:3});recordVeterancyEvent(s,findCharacter(s,reviver),"ally_saved",{label:"Revived an ally"});return getRelationship(s,target,reviver);}
  function recordCharacterSavedFromCapture(s,rescuer,target,options={}){
    adjustRelationship(s,target,rescuer,{trust:10,bond:6},(findCharacter(s,target)?.name||"A character")+" was saved from capture by "+(findCharacter(s,rescuer)?.name||"an ally")+".");
    adjustRelationship(s,rescuer,target,{trust:4,bond:3});
    recordVeterancyEvent(s,findCharacter(s,rescuer),"ally_saved",{label:"Rescued an ally from capture"});
    if(options.priorRaid){
      const saver=findCharacter(s,rescuer),saved=findCharacter(s,target);
      if(saver?.isNamedAdventurer&&saved?.isNamedAdventurer){
        saver.records=saver.records||{};
        saver.records.priorRaidCaptivesRescued=(Number(saver.records.priorRaidCaptivesRescued)||0)+1;
        const partyId=saver.partyId;
        if(partyId&&s.combat?.partyState){
          s.combat.partyState.priorRaidCaptivesRescuedByParty=s.combat.partyState.priorRaidCaptivesRescuedByParty||{};
          s.combat.partyState.priorRaidCaptivesRescuedByParty[partyId]=(Number(s.combat.partyState.priorRaidCaptivesRescuedByParty[partyId])||0)+1;
        }
      }
    }
    return getRelationship(s,target,rescuer);
  }
  function recordSuccessfulRaid(s,ids){
    ids=[...new Set((ids||[]).filter(id=>findCharacter(s,id)))];
    const groups=new Map();
    for(const id of ids){const member=findCharacter(s,id),key=member?.partyId||"legacy-party";if(!groups.has(key))groups.set(key,[]);groups.get(key).push(id);}
    for(const members of groups.values())for(const a of members)for(const b of members)if(a!==b)adjustRelationship(s,a,b,{trust:3,bond:2});
    for(const id of ids){const member=findCharacter(s,id);if(member?.isAdventurer){ensureMorality(member);member.records=member.records||{};member.records.raidsCompleted=(Number(member.records.raidsCompleted)||0)+1;}}
    return ids.length;
  }
  function applyPassiveBondTrust(s){ensureRelationships(s);const stackIds=new Set((s.units||[]).filter(u=>!u.vassal&&u.stackGroupId).map(u=>u.id));for(const [key,r] of Object.entries(s.relationships))if(!key.endsWith("::player")||!stackIds.has(key.slice(0,-8))){if((Number(r.bond)||0)>=20)r.trust=clamp(Math.round(((Number(r.trust)||0)+Math.min(.1,(Number(r.bond)||0)/1000))*100)/100,0,100);}const handled=new Set();for(const unit of s.units||[]){if(unit.vassal||!unit.stackGroupId||handled.has(unit.stackGroupId))continue;handled.add(unit.stackGroupId);const members=(s.units||[]).filter(member=>!member.vassal&&member.stackGroupId===unit.stackGroupId),averageBond=members.length?members.reduce((sum,member)=>sum+Number(s.relationships[relationshipKey(member.id,"player")]?.bond||0),0)/members.length:0,root=members.find(member=>member.id===unit.stackRootId)||unit,current=clamp(Number(root.stackTrust??s.relationships[relationshipKey(root.id,"player")]?.trust??50),0,100),trust=averageBond>=20?clamp(Math.round((current+Math.min(.1,averageBond/1000))*100)/100,0,100):current;for(const member of members){member.stackTrust=trust;const key=relationshipKey(member.id,"player");s.relationships[key]={...(s.relationships[key]||relationshipDefault(s,member.id,"player")),trust};}}}
  function bondExperienceMultiplier(s,characterId,partyIds=[]){const companions=[...new Set((partyIds||[]).filter(id=>id!==characterId&&findCharacter(s,id)))];if(!companions.length)return 1;const average=companions.reduce((n,id)=>n+getRelationship(s,characterId,id).bond,0)/companions.length;return 1+Math.min(.2,Math.max(0,average)/100*.2);}
  function bondAdjustedExperience(s,characterId,baseXP,partyIds=[]){const base=Math.max(0,Number(baseXP)||0),multiplier=bondExperienceMultiplier(s,characterId,partyIds);return {baseXP:base,multiplier,awardedXP:Math.round(base*multiplier)};}
  function healPlayerFull(s) {
    if(!s?.player)throw new Error("No active game state.");
    const missing=Math.max(0,(s.player.maxHp||100)-(s.player.hp||0));
    s.player.hp=s.player.maxHp||100;
    addEvent(s,"testing","Demon Lord restored to full health · "+s.player.hp+" HP.",{healed:missing});
    return {hp:s.player.hp,healed:missing};
  }
  function spendAP(s,cost) {
    if (!Number.isFinite(cost)||cost<0) throw new Error("Invalid AP cost.");
    if(s.player.ap<cost) throw new Error(`Not enough AP. Need ${cost}; have ${s.player.ap}.`);
    s.player.ap-=cost;
  }
  function spendCombatBP(s,cost) {
    const b=s.combat;if(!b?.active)throw new Error("There is no active combat.");
    if(!Number.isFinite(cost)||cost<0)throw new Error("Invalid Battle Point cost.");
    if(hasStatus(s.player,"stunned")){b.bp=0;throw new Error("You are stunned and have lost your Battle Points for this turn.");}
    const actualCost=cost*(hasStatus(s.player,"blinded")?2:1);
    if(!b.infiniteBP&&b.bp<actualCost)throw new Error(`Not enough BP. Need ${actualCost}; have ${b.bp}.`);
    if(!b.infiniteBP)b.bp=Math.max(0,Math.round((b.bp-actualCost)*100)/100);
    return actualCost;
  }
  function ensureDemonLordStatInvestment(player){
    if(!player||typeof player!=="object")throw new Error("A Demon Lord is required.");
    player.statInvestment=player.statInvestment&&typeof player.statInvestment==="object"?player.statInvestment:{};
    player.statProgress=player.statProgress&&typeof player.statProgress==="object"?player.statProgress:{};
    for(const stat of STAT_NAMES){
      const progress=Math.max(0,Number(player.statProgress[stat]??player.statInvestment[stat])||0);
      player.statProgress[stat]=progress;
      player.statInvestment[stat]=progress;
    }
    player.sp=Math.max(0,Math.floor(Number(player.sp)||0));
    return player;
  }
  function demonLordStatInvestment(s,stat){
    if(!s?.player)throw new Error("No active Demon Lord.");
    if(!STAT_NAMES.includes(stat))throw new Error("Unknown Demon Lord stat.");
    const player=ensureDemonLordStatInvestment(s.player);
    const rank=String(player.stats?.[stat]||"E").toUpperCase();
    const required=DL_STAT_COST[rank]||0;
    const invested=Math.max(0,Number(player.statInvestment[stat])||0);
    return {stat,rank,effectiveRank:demonLordStatRank(s,stat),invested,required,remaining:required?Math.max(0,required-invested):0,maxed:rank==="S"};
  }
  function investDemonLordStat(s,stat,amount=1){
    if(!s?.player)throw new Error("No active Demon Lord.");
    if(!STAT_NAMES.includes(stat))throw new Error("Unknown Demon Lord stat.");
    const player=ensureDemonLordStatInvestment(s.player);
    const points=Number(amount);
    if(!Number.isInteger(points)||points<1)throw new Error("Invest exactly one or more whole SP.");
    const currentRank=String(player.stats?.[stat]||"E").toUpperCase();
    if(currentRank==="S")throw new Error("That stat is already at its maximum rank.");
    if(player.sp<points)throw new Error("Not enough SP. "+points+" required; have "+player.sp+".");
    const resourceBefore=demonLordResourceSnapshot(player);
    const advancements=[];
    let remaining=points,rank=currentRank,invested=player.statInvestment[stat];
    if(!DL_RANKS.includes(rank))throw new Error("That stat has an invalid base rank.");
    while(remaining>0&&rank!=="S"){
      const threshold=DL_STAT_COST[rank];
      if(!threshold)throw new Error("That stat cannot advance from rank "+rank+".");
      const applied=Math.min(remaining,threshold-invested);
      invested+=applied;remaining-=applied;
      if(invested>=threshold){
        const next=DL_RANKS[DL_RANKS.indexOf(rank)+1];
        advancements.push({from:rank,to:next,cost:threshold});
        rank=next;invested=0;
      }
    }
    const spent=points-remaining;
    player.sp-=spent;
    player.stats[stat]=rank;
    player.statInvestment[stat]=invested;
    player.statProgress[stat]=invested;
    player.statRanks=player.statRanks&&typeof player.statRanks==="object"?player.statRanks:{};
    player.statRanks[stat]=rank;
    refreshDemonLordDerivedResources(player,{previous:resourceBefore});
    for(const advancement of advancements){
      addEvent(s,"leveling",stat+" advanced from "+advancement.from+" to "+advancement.to+".",{stat,...advancement,spCost:advancement.cost});
    }
    addEvent(s,"leveling",stat+" received "+spent+" SP investment.",{stat,spent,investment:invested,rank,remainingSP:player.sp});
    return {stat,spent,remainingSP:player.sp,investment:invested,required:DL_STAT_COST[rank]||0,rank,effectiveRank:demonLordStatRank(s,stat),advancements};
  }
  // Legacy callers now invest one point instead of bypassing the milestone track.
  function rankUpStat(s,stat){return investDemonLordStat(s,stat,1);}
  const KILL_XP_RANK_MULTIPLIER=Object.freeze({
    F:0.5,E:0.75,D:1,C:1.25,B:1.5,A:2,S:3,"S+":4,SS:5,SSR:6
  });
  const DEMON_LORD_KILL_BASE_XP=Number(DEMON_LORD_BASE_DEFINITION.baseXP);
  if(!Number.isFinite(DEMON_LORD_KILL_BASE_XP)||DEMON_LORD_KILL_BASE_XP<0)throw new Error("The Demon Lord creature profile must define baseXP.");
  function isDemonLordXPTarget(target={}) {
    const definitionId=String(target.creatureDefinitionId||"").toLowerCase();
    return target.isDemonLord===true||definitionId==="demon_lord"||definitionId.startsWith("demon_lord_")||
      String(target.race||"").toLowerCase().replace(/[ -]/g,"_")==="demon_lord"||
      String(target.unitKey||"").toLowerCase()==="demon_lord";
  }
  function creatureDefinitionForXP(target={}) {
    const ids=[target.creatureDefinitionId,target.unitKey];
    for(const id of ids){
      const definition=creatureDefinitionById(id);
      if(definition&&Number.isFinite(Number(definition.baseXP)))return definition;
    }
    if(isDemonLordXPTarget(target)){
      const definition=demonLordCreatureDefinition(target);
      return Number.isFinite(Number(definition?.baseXP))?definition:DEMON_LORD_BASE_DEFINITION;
    }
    const humanAdventurer=target.isAdventurer===true||target.adventurer===true||
      String(target.race||"").toLowerCase().replace(/[ _-]/g,"")==="human";
    return humanAdventurer?HUMAN_BASE_DEFINITION:null;
  }
  function calculateKillXP(target={}) {
    const definition=creatureDefinitionForXP(target);
    const definitionBaseXP=Number(definition?.baseXP);
    const listedBaseXP=Number(target.baseXP);
    const baseXP=Number.isFinite(definitionBaseXP)&&definitionBaseXP>=0?definitionBaseXP:
      target.baseXP!==undefined&&target.baseXP!==null&&target.baseXP!==""&&Number.isFinite(listedBaseXP)&&listedBaseXP>=0?listedBaseXP:10;
    const creatureKilledTotalXP=Math.max(0,Number(target.totalXP??target.totalXp??target.lifetimeXP??target.cumulativeXP)||0);
    const totalRank=String(target.overallRank??target.rank??"F").trim().toUpperCase();
    const rankMultiplier=KILL_XP_RANK_MULTIPLIER[totalRank]??KILL_XP_RANK_MULTIPLIER.F;
    return (baseXP+creatureKilledTotalXP)*0.10*rankMultiplier;
  }
  function ensureXPProgression(character,type=""){
    if(!character||typeof character!=="object")return character;
    const accumulated=Math.max(0,Number(character.xp)||0,Number(character.totalXP)||0,Number(character.totalXp)||0);
    character.xp=accumulated;character.totalXP=accumulated;
    const progression=xpProgressionType(character,type);
    character.level=Math.max(1,Math.floor(Number(character.level)||1));
    character.xpProgressionType=progression;
    character.xpNext=xpThresholdForLevel(character.level+1,progression);
    return character;
  }
  function grantCharacterXP(character,amount,{type="",stack=false}={}){
    if(!character||!Number.isFinite(amount)||amount<0)throw new Error("Character XP must be a non-negative number.");
    ensureXPProgression(character,type);
    character.xp+=amount;character.totalXP+=amount;
    const levels=[];
    while(character.level<100&&character.xp>=character.xpNext){
      const result=levelUpCharacter(character,{stack,type:character.xpProgressionType});
      levels.push(result);
    }
    return {xpGained:amount,totalXP:character.totalXP,level:character.level,xpNext:character.xpNext,levelsGained:levels.length,levels};
  }
  function addXP(s,amount,source="") {if(!Number.isFinite(amount)||amount<0)throw new Error("XP must be a positive number.");ensureXPProgression(s.player,"demonLord");s.player.xp+=amount;s.player.totalXP+=amount;addEvent(s,"experience",`Gained ${Math.floor(amount)} XP${source?` (${source})`:""}.`);return s.player.xp;}
  function demonLordTerritoryKillShareRate(s,context={},assumeHomeWhenUnspecified=false,ownerIdValue=null){
    const lordId=String(ownerIdValue??s?.player?.id??"player");
    const playerId=String(s?.player?.id||"player");
    const explicitOwner=context?.territoryOwnerDemonLordId??context?.battleTile?.ownerDemonLordId??
      context?.targetSite?.ownerDemonLordId??context?.ownerDemonLordId??context?.dungeonOwnerDemonLordId;
    if(explicitOwner!==undefined&&explicitOwner!==null&&String(explicitOwner)!=="")return String(explicitOwner)===lordId ? .02 : .01;
    if(context?.targetKind==="player_dungeon"||context?.targetSite?.id==="player-dungeon")return lordId===playerId ? .02 : .01;
    const territoryId=String(context?.battleTileId||context?.battleTile?.id||context?.territoryId||context?.targetSite?.tileId||context?.targetSite?.territoryId||context?.destinationTileId||"");
    if(territoryId){
      const owner=lordId===playerId?s?.player:
        (typeof context?.resolveDemonLordOwner==="function"?context.resolveDemonLordOwner(lordId):null);
      const ownedTerritories=[
        owner?.territory?.id,owner?.homeTerritoryId,owner?.homeTerritory?.id,
        ...(Array.isArray(owner?.territoryIds)?owner.territoryIds:[])
      ].filter(Boolean).map(String);
      if(ownedTerritories.includes(territoryId))return .02;
      const ledger=Array.isArray(s?.world?.territoryLedger)?s.world.territoryLedger:[];
      const owned=ledger.some(entry=>{
        const id=String(entry?.id||entry?.tileId||entry?.territoryId||"");
        if(id!==territoryId)return false;
        const explicitLordOwner=String(entry?.ownerDemonLordId||entry?.demonLordId||entry?.ownerId||"");
        if(explicitLordOwner)return explicitLordOwner===lordId;
        if(String(entry?.owner||"")===lordId)return true;
        return lordId===playerId&&lordId==="player"&&(entry?.owner==="player"||String(entry?.faction||"").toLowerCase()==="chaos"||entry?.demonLordOwned===true);
      });
      return owned ? .02 : .01;
    }
    return assumeHomeWhenUnspecified&&lordId===playerId ? .02 : .01;
  }
  function awardDemonLordXPToOwner(s,owner,amount,source=""){
    if(!owner||!(Number(amount)>0))return {awarded:false,xp:0};
    if(owner===s?.player||String(owner.id||"")===String(s?.player?.id||"")){
      addXP(s,amount,source);
      return {awarded:true,ownerId:String(owner.id||"player"),xp:amount};
    }
    ensureXPProgression(owner,"demonLord");
    owner.xp+=amount;owner.totalXP+=amount;
    addEvent(s,"experience",(owner.name||"Demon Lord")+" gained "+Math.floor(amount)+" XP"+(source?" ("+source+")":"."));
    return {awarded:true,ownerId:String(owner.id||""),xp:amount};
  }
  function awardCombatKillXP(s,b,target,attacker=null){
    if(!target)return 0;
    const killer=attacker||[s.player,...(s.units||[]),...(b?.enemies||[])].find(unit=>unit.id===target.lastDamagedById)||null;
    const isCurrentDemonLord=killer===s.player||String(killer?.id||"")===String(s.player?.id||"");
    if(target.status==="defeated"&&isCurrentDemonLord&&(target.demonLordPersonalKill===true||target.executed===true))recordDemonLordPersonalAdventurerKill(s,target,killer);
    if(target.xpAwardedForDeath||target.status!=="defeated"||!killer)return 0;
    const isDemonLordTarget=isDemonLordXPTarget(target);
    const reward=calculateKillXP(target)*(isCurrentDemonLord&&isDemonLordTarget?10:1);
    if(!(reward>0))return 0;
    target.xpAwardedForDeath=true;
    if(isCurrentDemonLord){
      recordVeterancyEvent(s,killer,"kill",{target,targetId:target.id});
      addXP(s,reward,isDemonLordTarget?"personal Demon Lord kill (10x XP)":"personal kill: "+(target.name||"enemy"));
      return reward;
    }
    const attachedStack=killer.stackUnitId?(s.units||[]).find(unit=>unit.id===killer.stackUnitId):null;
    const attachedVassalIds=Array.isArray(killer.vassalIds)?killer.vassalIds:Array.isArray(attachedStack?.vassalIds)?attachedStack.vassalIds:[];
    const vassalId=killer.vassalId||killer.vassalLeaderId||attachedStack?.vassalLeaderId||(attachedVassalIds.length===1?attachedVassalIds[0]:null);
    const normalizedVassalId=String(vassalId||killer.id||"").replace(/^vassal-unit-/,"");
    const vassal=vassalId?(s.vassals||[]).find(v=>String(v.id)===String(normalizedVassalId)):null;
    const stackRoot=killer.stackRootId||killer.stackGroupId||killer.id;
    const stackRecipient=(s.units||[]).find(unit=>!unit.vassal&&(unit.id===stackRoot||unit.id===killer.id||unit.stackRootId===stackRoot))||killer;
    const recipient=vassal||stackRecipient;
    const isEnemyAdventurer=(b?.enemies||[]).some(enemy=>enemy.id===killer.id)||killer.isAdventurer===true||killer.adventurer===true||killer.isNamedAdventurer===true||["order","neutral"].includes(String(killer.faction||"").toLowerCase());
    const progressionType=vassal?"vassal":(isEnemyAdventurer||String(killer.unitKey||"").toLowerCase().includes("adventurer")?"adventurer":"alliedStack");
    grantCharacterXP(recipient,reward,{type:progressionType,stack:!vassal});
    if(progressionType==="adventurer"||progressionType==="alliedStack"||progressionType==="vassal")
      recordVeterancyEvent(s,recipient,"kill",{target,targetId:target.id,isVassal:target.vassal===true||target.isVassal===true||!!target.vassalId,isDemonLord:isDemonLordXPTarget(target)});
    if(vassal){
      const proxy=(s.units||[]).find(unit=>String(unit.vassalId||"").replace(/^vassal-unit-/,"")===String(vassal.id));
      if(proxy){
        proxy.xp=recipient.xp;proxy.totalXP=recipient.totalXP;proxy.xpNext=recipient.xpNext;proxy.xpProgressionType=recipient.xpProgressionType;
        proxy.level=recipient.level;proxy.sp=recipient.sp;proxy.statRanks=clone(recipient.statRanks);
        proxy.statInvestment=clone(recipient.statInvestment);proxy.statProgress=clone(recipient.statProgress);proxy.evolution=clone(recipient.evolution);
      }
    }
    const ownedUnit=!vassal&&!isEnemyAdventurer&&!killer.isAdventurer&&!killer.isNamedAdventurer&&
      (s.units||[]).some(unit=>!unit.vassal&&(String(unit.id)===String(killer.id)||String(unit.id)===String(stackRoot)||String(unit.stackRootId||"")===String(stackRoot)));
    const ownedVassal=!!vassal&&(s.vassals||[]).some(unit=>String(unit.id)===String(vassal.id));
    if((ownedUnit||ownedVassal)&&s.player?.status!=="dead"&&Number(s.player?.hp??1)>0&&!demonLordIsInCombat(s,b)){
      const shareRate=demonLordTerritoryKillShareRate(s,{
        territoryOwnerDemonLordId:b?.dungeonOwnerDemonLordId||b?.targetSite?.ownerDemonLordId,
        battleTileId:b?.battleTileId,
        territoryId:b?.territoryId,
        targetSite:b?.targetSite
      },true);
      addXP(s,reward*shareRate,(shareRate===.02?"in-territory":"field")+" unit contribution: "+(recipient.name||killer.name||"allied unit"));
    }
    addEvent(s,"experience",(recipient.name||killer.name||"Allied unit")+" gained "+Math.floor(reward)+" XP for defeating "+(target.name||"an enemy")+".");
    return reward;
  }

  function debugSetPlayerLevel(s,requestedLevel){
    if(!s?.player)throw new Error("No active player Demon Lord exists.");
    const level=Math.floor(Number(requestedLevel));
    if(![1,10].includes(level))throw new Error("The TEST level controls support only level 1 or level 10.");
    const previousLevel=Math.max(1,Math.floor(Number(s.player.level)||1));
    s.player.level=level;
    s.player.xp=0;
    s.player.xpNext=xpThresholdForLevel(level+1,"demonLord");
    s.player.xpProgressionType="demonLord";
    addEvent(s,"testing","TEST control set Demon Lord level to "+level+".",{fromLevel:previousLevel,toLevel:level});
    return {level,xp:s.player.xp,xpNext:s.player.xpNext,previousLevel};
  }
  function debugSetInfiniteAP(s,enabled){
    if(!s?.player)throw new Error("No active player Demon Lord exists.");
    const active=enabled===true;
    const normalMaximum=Math.max(0,Math.floor(Number(s.player.apMax)||100));
    s.player.ap=active?1000000:normalMaximum;
    addEvent(s,"testing",active?"TEST control granted 1,000,000 AP.":"TEST control restored normal AP to "+normalMaximum+".",{infiniteAP:active,ap:s.player.ap});
    return {enabled:active,ap:s.player.ap,normalMaximum};
  }
  function debugDossierFact(key,value,turn,source="TEST menu"){
    return {key:String(key),value:String(value??"Unknown"),source,turn,confidence:100,verified:true};
  }
  function debugUpsertDossier(bucket,id,name,facts,turn,source){
    const key=String(id||"").trim();if(!key)return false;
    const existing=bucket[key]||{id:key,name:String(name||key),level:0,confidence:0,facts:[]};
    const seen=new Set((existing.facts||[]).map(fact=>String(fact.key)+"|"+String(fact.value)));
    for(const fact of facts||[]){
      const entry=debugDossierFact(fact.key,fact.value,turn,source),signature=entry.key+"|"+entry.value;
      if(!seen.has(signature)){existing.facts.push(entry);seen.add(signature);}
    }
    existing.name=String(name||existing.name||key);
    existing.level=5;existing.confidence=100;existing.lastUpdatedTurn=turn;
    existing.debugRevealed=true;
    bucket[key]=existing;return true;
  }
  function debugCharacterIntelFacts(character,prefix="member"){
    if(!character)return [];
    const facts=[],add=(key,value)=>facts.push({key:prefix+"_"+key,value});
    add("identity",character.name||character.displayName||character.id);
    add("race",character.race||character.species||character.unitKey||"Unknown");
    add("level",Math.max(1,Number(character.level)||1));
    add("rank",character.overallRank||character.rank||"Unknown");
    add("class",character.className||"Unknown");
    if(character.classRank)add("class_rank",character.classRank);
    if(character.stats)add("stats",JSON.stringify(character.stats));
    else if(character.statRanks)add("stats",JSON.stringify(character.statRanks));
    if(character.equipment)add("equipment",JSON.stringify(character.equipment));
    if(character.status)add("status",character.status);
    if(character.morality!==undefined)add("morality",Math.round(Number(character.morality)||0));
    return facts;
  }
  function debugRevealAllWorldIntel(s,rivalLordRecords=[]){
    if(!s?.player)throw new Error("No active player Demon Lord exists.");
    const root=ensureIntelligenceSystems(s),registry=ensureOrderSystems(s).namedAdventurers||{};
    const turn=Math.max(1,Math.floor(Number(s.meta?.turn)||1)),dossiers=root.demonLord.dossiers;
    const countries=Object.values(registry.countries||{}),parties=Object.values(registry.parties||{});
    let countryCount=0,partyCount=0,lordCount=0;
    for(const country of countries){
      if(!country?.id)continue;
      const headId=String(country.governmentHeadId||country.leaderId||"");
      const head=registry.governmentHeads?.[headId]||registry.adventurers?.[headId]||null;
      const countryParties=(country.partyIds||[]).map(id=>registry.parties?.[String(id)]).filter(Boolean);
      const facts=[
        {key:"country_identity",value:country.name||country.id},
        {key:"country_origin",value:country.origin||"Unknown"},
        {key:"country_alignment",value:country.factionAlignment||country.relationship||"Unknown"},
        {key:"country_population",value:country.currentPopulation??country.startingPopulation??0},
        {key:"country_active_adventurers",value:country.activeAdventurerCount??country.activePopulation??0},
        {key:"country_reserve_adventurers",value:country.reservePopulation??0},
        {key:"country_territories",value:(country.territoryIds||[]).length||country.territoryCount||0},
        {key:"country_parties",value:countryParties.length}
      ];
      if(country.capitalName)facts.push({key:"country_capital",value:country.capitalName});
      if(head){
        facts.push({key:"government_head",value:head.name||head.id});
        facts.push(...debugCharacterIntelFacts(head,"ruler"));
      }else facts.push({key:"government_head",value:"No registered government head"});
      debugUpsertDossier(dossiers.countries,country.id,country.name||country.id,facts,turn,"TEST menu · complete world registry");
      countryCount++;
    }
    for(const party of parties){
      if(!party?.id)continue;
      const leader=registry.adventurers?.[party.leaderId]||registry.governmentHeads?.[party.leaderId]||null;
      const members=(party.memberIds||[]).map(id=>registry.adventurers?.[id]||registry.governmentHeads?.[id]).filter(Boolean);
      const facts=[
        {key:"party_identity",value:party.name||party.id},
        {key:"party_country",value:party.countryId||"Unknown"},
        {key:"party_size",value:(party.memberIds||[]).length},
        {key:"party_renown",value:party.renown??0},
        {key:"party_infamy",value:party.infamy??0},
        {key:"party_guild",value:party.guildName||"Independent"},
        {key:"party_status",value:party.status||"Unknown"}
      ];
      if(leader){facts.push({key:"party_leader",value:leader.name||leader.id});facts.push(...debugCharacterIntelFacts(leader,"leader"));}
      for(const member of members)facts.push(...debugCharacterIntelFacts(member,"member_"+String(member.id||"unknown")));
      debugUpsertDossier(dossiers.parties,party.id,party.name||party.id,facts,turn,"TEST menu · complete world registry");
      partyCount++;
    }
    for(const lord of Array.isArray(rivalLordRecords)?rivalLordRecords:[]){
      if(!lord?.id)continue;
      const facts=Array.isArray(lord.facts)?lord.facts:[];
      debugUpsertDossier(dossiers.demonLords,lord.id,lord.name||lord.id,facts,turn,"TEST menu · persistent rival Demon Lord database");
      lordCount++;
    }
    const summary={
      id:uid("intel-report"),turn,day:Math.max(1,Math.floor(Number(s.meta?.day)||1)),type:"debug_world_intel",
      title:"Complete world intelligence revealed",summary:"TEST menu revealed every registered country and ruler, Adventurer party and member, and rival Demon Lord.",
      source:"TEST menu",sourceType:"debug control",confidence:100,verified:true,targetType:"world",targetId:"world",
      facts:[
        debugDossierFact("countries_revealed",countryCount,turn),
        debugDossierFact("parties_revealed",partyCount,turn),
        debugDossierFact("rival_demon_lords_revealed",lordCount,turn)
      ]
    };
    root.demonLord.reports.unshift(summary);
    if(root.demonLord.reports.length>100)root.demonLord.reports.length=100;
    addEvent(s,"testing","TEST control revealed complete intelligence for "+countryCount+" countries, "+partyCount+" Adventurer parties, and "+lordCount+" rival Demon Lords.",{countryCount,partyCount,rivalDemonLordCount:lordCount});
    return {countryCount,partyCount,rivalDemonLordCount:lordCount,total:countryCount+partyCount+lordCount};
  }
  function debugWipePlayerIntel(s){
    const root=ensureIntelligenceSystems(s),demonLord=root.demonLord,buckets=demonLord.dossiers||{};
    const removed={
      reports:(demonLord.reports||[]).length,
      dossiers:Object.values(buckets).reduce((sum,bucket)=>sum+Object.keys(bucket||{}).length,0),
      bestiary:(demonLord.codex?.bestiary||[]).length
    };
    demonLord.reports=[];
    demonLord.dossiers={dungeons:{},countries:{},parties:{},guilds:{},prisoners:{},demonLords:{}};
    demonLord.codex=demonLord.codex||{lore:[],mechanics:[],bestiary:[]};
    demonLord.codex.bestiary=[];
    for(const signal of root.hiddenSignals||[]){
      if(signal?.discoveredByOwners)delete signal.discoveredByOwners.demonLord;
    }
    if(root.market?.deliveryLedger){
      for(const key of Object.keys(root.market.deliveryLedger))if(key.startsWith("player|"))delete root.market.deliveryLedger[key];
    }
    addEvent(s,"testing","TEST control wiped the player's acquired intelligence records.",removed);
    return removed;
  }
  function checkLevelRequirements(s) {
    const targetLevel=s.player.level+1;
    const requirement={4:{players:5,monsters:40},5:{players:50,monsters:50}};
    const r=targetLevel<=3?{players:0,monsters:0}:(requirement[targetLevel]||{players:targetLevel*20,monsters:targetLevel*25});
    const playerKills=s.player.kills.players,monsterKills=s.player.kills.monsters;
    return {canLevel:s.player.xp>=s.player.xpNext&&playerKills>=r.players&&monsterKills>=r.monsters,
      reason:`To reach level ${targetLevel}: requires ${s.player.xpNext} XP, ${r.players} player kills and ${r.monsters} monster kills.`,
      targetLevel,required:r};
  }
  function levelUp(s) {
    const check=checkLevelRequirements(s);if(!check.canLevel)throw new Error(check.reason);
    const old=s.player.level;s.player.level++;s.player.sp+=5;
    if(s.player.level>=5)s.player.territoryGroupsUnlocked=true;
    if(s.player.isRivalDemonLord)activateRivalAssignedDemonLordRace(s);
    s.player.xpProgressionType="demonLord";s.player.xpNext=xpThresholdForLevel(s.player.level+1,"demonLord");
    s.player.apMax+=100;if(Number.isFinite(Number(s.player.baseApMax))){s.player.baseApMax+=100;syncVassalApCapacity(s);}s.player.dpCapacity+=2;
    const floors=s.dungeon.floors.length;
    addEvent(s,"leveling",`Demon Lord level increased to ${s.player.level}. AP capacity increased by 100.`,{from:old,to:s.player.level});
    return {level:s.player.level,spGained:5,apMax:s.player.apMax,dpCapacity:s.player.dpCapacity,unlockedFloor:s.player.level>floors};
  }
  function floor(s,id) {const f=s.dungeon.floors.find(x=>x.id===id);if(!f)throw new Error("Floor not found.");return f;}
  function cellAt(f,x,y){return f.cells.find(c=>c.x===x&&c.y===y);}
  // The answer depends only on floor size, entrance, core and blocked tiles, so remember it.
  const pathResults=new Map();
  function pathExists(f,rooms) {
    const blocked=new Set(rooms.filter(r=>r.blocking).map(r=>`${r.x},${r.y}`));
    const key=[f.width,f.height,f.entrance?.x,f.entrance?.y,f.core?.x,f.core?.y,...[...blocked].sort()].join("|");
    let result=pathResults.get(key);
    if(result===undefined){
      if(pathResults.size>=5000)pathResults.clear();
      pathResults.set(key,result=searchPath(f,blocked));
    }
    return result;
  }
  function searchPath(f,blocked) {
    const start=`${f.entrance?.x??0},${f.entrance?.y??0}`,goal=`${f.core?.x??9},${f.core?.y??9}`;
    if(blocked.has(start)||blocked.has(goal))return false;
    const q=[start],seen=new Set(q);
    while(q.length){const p=q.shift();if(p===goal)return true;const [x,y]=p.split(",").map(Number);
      for(const [nx,ny] of [[x+1,y],[x-1,y],[x,y+1],[x,y-1]]){const k=`${nx},${ny}`;
        if(nx<0||ny<0||nx>=f.width||ny>=f.height||seen.has(k)||blocked.has(k))continue;
        seen.add(k);q.push(k);
      }
    }return false;
  }
  // Read-only version of placeRoom's checks, for rival action planning.
  function canPlaceRoom(s,floorId,roomKey,x,y) {
    const def=ROOM_CATALOG[roomKey],f=floor(s,floorId);
    if(!def||!Number.isInteger(x)||!Number.isInteger(y)||x<0||y<0||x>=f.width||y>=f.height)return false;
    if((x===f.entrance.x&&y===f.entrance.y)||(x===f.core.x&&y===f.core.y))return false;
    if(roomKey==="throne_room"&&s.dungeon.rooms.some(r=>r.template==="throne_room"))return false;
    if(s.dungeon.rooms.some(r=>r.floorId===floorId&&r.x===x&&r.y===y))return false;
    if(s.player.dpUsed+def.dp>s.player.dpCapacity)return false;
    if(!Number.isFinite(def.ap)||def.ap<0||s.player.ap<def.ap)return false;
    const rooms=s.dungeon.rooms.filter(r=>r.floorId===floorId);
    rooms.push({x,y,blocking:!!def.blocking});
    return pathExists(f,rooms);
  }
  function placeRoom(s,floorId,roomKey,x,y) {
    const def=ROOM_CATALOG[roomKey];if(!def)throw new Error("Unknown room template.");
    const f=floor(s,floorId);if(!Number.isInteger(x)||!Number.isInteger(y)||x<0||y<0||x>=f.width||y>=f.height)throw new Error("Room position is outside the floor.");
    if((x===f.entrance.x&&y===f.entrance.y)||(x===f.core.x&&y===f.core.y))throw new Error("The entrance and core cannot be replaced.");
    if(roomKey==="throne_room"&&s.dungeon.rooms.some(r=>r.template==="throne_room"))throw new Error("Only one Throne Room can exist in the dungeon.");
    if(s.dungeon.rooms.some(r=>r.floorId===floorId&&r.x===x&&r.y===y))throw new Error("That tile is already occupied.");
    const nextDP=s.player.dpUsed+def.dp;
    if(nextDP>s.player.dpCapacity)throw new Error("Dungeon Point capacity exceeded.");
    spendAP(s,def.ap);
    const room={id:uid("room"),floorId,template:roomKey,name:def.name,x,y,...(def.orientation?{orientation:def.orientation}:{}),dp:def.dp,apCost:def.ap,blocking:!!def.blocking,hostile:def.hostile,...(def.kind==="trap"||String(roomKey).startsWith("trap_")?{ownerDemonLordId:String(s.player?.id||"player")}:{}),artVariant:randomDungeonArtVariant()};
    s.dungeon.rooms.push(room);s.player.dpUsed=nextDP;cellAt(f,x,y).room=room.id;
    if(!pathExists(f,s.dungeon.rooms.filter(r=>r.floorId===floorId))) {
      s.dungeon.rooms.pop();cellAt(f,x,y).room=null;s.player.dpUsed-=def.dp;s.player.ap+=def.ap;
      throw new Error("That placement would break the required path between entrance and core.");
    }
    addEvent(s,"dungeon",`${def.name} placed at (${x+1}, ${y+1}).`,{roomId:room.id});
    return clone(room);
  }
  function moveDungeonMarker(s,marker,x,y,floorId="floor-1") {
    const f=floor(s,floorId);
    if(!["entrance","core"].includes(marker))throw new Error("Choose entrance or core.");
    if(!Number.isInteger(x)||!Number.isInteger(y)||x<0||y<0||x>=f.width||y>=f.height)throw new Error("Marker position is outside the floor.");
    if(s.dungeon.rooms.some(r=>r.floorId===floorId&&r.x===x&&r.y===y))throw new Error("Remove the room from that tile before moving the marker there.");
    const other=marker==="entrance"?"core":"entrance";
    if(f[other].x===x&&f[other].y===y)throw new Error("Entrance and core must occupy different tiles.");
    const previous={...f[marker]};f[marker]={x,y};
    if(floorId==="floor-1")s.dungeon[marker]={x,y};
    if(!pathExists(f,s.dungeon.rooms.filter(r=>r.floorId===floorId))){f[marker]=previous;if(floorId==="floor-1")s.dungeon[marker]={...previous};throw new Error("That move would disconnect the entrance from the core.");}
    const cell=cellAt(f,x,y);if(cell){cell.type=marker;cell.artVariant=randomDungeonArtVariant();}
    const old=cellAt(f,previous.x,previous.y);if(old)old.type="empty";
    addEvent(s,"dungeon",`${marker==="entrance"?"Entrance":"Core"} moved to (${x+1}, ${y+1}).`);
    return clone(f[marker]);
  }
  function placeUnitOnTile(s,unitId,x,y,floorId="floor-1") {
    const u=s.units.find(v=>v.id===unitId&&v.status==="active");if(!u)throw new Error("Active unit stack not found.");
    const f=floor(s,floorId);if(!Number.isInteger(x)||!Number.isInteger(y)||x<0||y<0||x>=f.width||y>=f.height)throw new Error("Tile is outside the floor.");
    const c=cellAt(f,x,y);
    const occupants=s.units.filter(v=>v.status==="active"&&v.floorId===floorId&&v.position?.x===x&&v.position?.y===y&&v.id!==unitId);
    const limit=maxStackForSize(unitSize(u));
    if(occupants.some(v=>v.unitKey!==u.unitKey))throw new Error("Only units of the same type may share a tile.");
    if(occupants.reduce((n,v)=>n+v.count,0)+u.count>limit)throw new Error(`That tile exceeds this unit type's size-based stack limit of ${limit}.`);
    u.floorId=floorId;u.position={x,y};if(!u.guardPosition)u.guardPosition={x,y};if(!c.unitIds)c.unitIds=[];if(!c.unitIds.includes(unitId))c.unitIds.push(unitId);
    addEvent(s,"dungeon",`${u.name} stack positioned at (${x+1}, ${y+1}).`);return clone(u);
  }
  function moveUnitOnMap(s,unitId,direction) {
    if(s.combat?.active)throw new Error("Use combat movement while a battle is active.");
    const unit=s.units.find(v=>v.id===unitId&&v.status==="active"&&v.hp>0);
    if(!unit)throw new Error("Active unit stack not found.");
    if(!["up","down","left","right"].includes(direction))throw new Error("Choose an adjacent direction.");
    const delta={up:[0,-1],down:[0,1],left:[-1,0],right:[1,0]}[direction];
    const from=unit.position||{x:0,y:0},to={x:from.x+delta[0],y:from.y+delta[1]},f=floor(s,unit.floorId||"floor-1");
    if(to.x<0||to.y<0||to.x>=f.width||to.y>=f.height)throw new Error("You cannot move beyond the floor.");
    const rule=movementTileRule(s,{floorId:f.id},from,to,delta[0],delta[1]);
    const playerTrapKnowledge=ensurePlayerTrapKnowledge(s);
    const worldObservers=(s.units||[]).filter(member=>member.status==="active"&&Number(member.hp)>0&&member.floorId===f.id&&member.position);
    const detectedTraps=detectAdjacentDungeonTraps(s,null,worldObservers,playerTrapKnowledge,"world:"+String(s.meta?.turn||1),{floorId:f.id});
    if(detectedTraps.length)throw new Error("Your stack detected a trap one tile away. The party knows its location and will not continue into it.");
    const destinationTrap=activeDungeonTrapAt(s,f.id,to);
    if(destinationTrap&&playerTrapKnowledge.knownTrapIds.includes(destinationTrap.id))throw new Error("Your party knows about that active trap. It must be disarmed or bypassed.");
    const profile=movementProfile(unit),terrain=movementTerrainProfile(s,{floorId:f.id},from,to),cost=profile.walkBP*terrain.bp,staminaCost=(rule?profile.emptyTileStamina:profile.walkStamina)*terrain.stamina;
    const occupants=s.units.filter(v=>v.status==="active"&&v.id!==unit.id&&v.floorId===f.id&&v.position?.x===to.x&&v.position?.y===to.y);
    const capacity=maxStackForSize(unitSize(unit));
    if(occupants.some(v=>v.unitKey!==unit.unitKey)||occupants.reduce((n,v)=>n+v.count,0)+unit.count>capacity)throw new Error("That tile cannot fit this unit stack.");
    if(occupants.length)throw new Error("Move to an unoccupied tile; unit stacks cannot overlap.");
    const available=Number(unit.worldBP??profile.bp);
    if(available<cost)throw new Error("Not enough Battle Points for another movement this turn.");
    if(Number(unit.stamina??effectiveMaxStamina(unit))<staminaCost)throw new Error("Not enough stamina to move.");
    unit.worldBP=Math.max(0,Math.round((available-cost)*100)/100);
    unit.stamina=Math.max(0,Number(unit.stamina??effectiveMaxStamina(unit))-staminaCost);
    unit.position=to;
    for(const follower of s.units.filter(v=>v.vassal&&v.stackUnitId===unit.id)){follower.position={...to};follower.floorId=unit.floorId;}
    if(destinationTrap)triggerDungeonTrap(s,null,unit,destinationTrap);
    addEvent(s,"dungeon",unit.name+" moved "+direction+" to ("+(to.x+1)+", "+(to.y+1)+") · "+cost+" BP · "+staminaCost+" stamina.");
    return clone(unit);
  }
  function moveUnitPartyOnMap(s,unitId,direction) {
    if(s.combat?.active)throw new Error("Use combat movement while a battle is active.");
    const leader=s.units.find(v=>v.id===unitId&&v.status==="active"&&v.hp>0);
    if(!leader)throw new Error("Active unit stack not found.");
    if(!["up","down","left","right"].includes(direction))throw new Error("Choose an adjacent direction.");
    const delta={up:[0,-1],down:[0,1],left:[-1,0],right:[1,0]}[direction];
    const from=leader.position||{x:0,y:0},to={x:from.x+delta[0],y:from.y+delta[1]},floorId=leader.floorId||"floor-1",f=floor(s,floorId);
    if(to.x<0||to.y<0||to.x>=f.width||to.y>=f.height)throw new Error("You cannot move beyond the floor.");
    const party=s.units.filter(v=>v.status==="active"&&v.hp>0&&v.floorId===floorId&&v.position?.x===from.x&&v.position?.y===from.y&&!hasStatus(v,"rooted")&&!hasStatus(v,"frozen")&&statusAmount(v,"petrified")<66);
    if(!party.length)throw new Error("Every member of this stack is rooted, frozen, or petrified and cannot move.");
    const external=s.units.filter(v=>v.status==="active"&&v.hp>0&&v.floorId===floorId&&!party.some(p=>p.id===v.id)&&v.position?.x===to.x&&v.position?.y===to.y);
    if(external.length)throw new Error("The destination is occupied by another unit stack.");
    const rule=movementTileRule(s,{floorId},from,to,delta[0],delta[1]);
    const playerTrapKnowledge=ensurePlayerTrapKnowledge(s);
    const worldObservers=(s.units||[]).filter(member=>member.status==="active"&&Number(member.hp)>0&&member.floorId===floorId&&member.position);
    const detectedTraps=detectAdjacentDungeonTraps(s,null,worldObservers,playerTrapKnowledge,"world:"+String(s.meta?.turn||1),{floorId});
    if(detectedTraps.length)throw new Error("The party detected a trap one tile away. Everyone stops before entering its corridor.");
    const destinationTrap=activeDungeonTrapAt(s,floorId,to);
    if(destinationTrap&&playerTrapKnowledge.knownTrapIds.includes(destinationTrap.id))throw new Error("Your party knows about that active trap. It must be disarmed or bypassed.");
    const plans=party.map(unit=>{const profile=movementProfile(unit),terrain=movementTerrainProfile(s,{floorId},from,to),cost=profile.walkBP*terrain.bp,staminaCost=(rule?profile.emptyTileStamina:profile.walkStamina)*terrain.stamina,available=Number(unit.worldBP??profile.bp),stamina=Number(unit.stamina??effectiveMaxStamina(unit));if(available<cost)throw new Error(unit.name+" does not have enough BP to keep the party together.");if(stamina<staminaCost)throw new Error(unit.name+" does not have enough stamina to keep the party together.");return {unit,cost,staminaCost,available,stamina};});
    for(const plan of plans){plan.unit.worldBP=Math.max(0,Math.round((plan.available-plan.cost)*100)/100);plan.unit.stamina=Math.max(0,plan.stamina-plan.staminaCost);plan.unit.position={...to};}
    if(destinationTrap)for(const plan of plans)triggerDungeonTrap(s,null,plan.unit,destinationTrap,{simultaneous:true});
    const leftBehind=s.units.filter(v=>v.status==="active"&&v.hp>0&&v.floorId===floorId&&v.position?.x===from.x&&v.position?.y===from.y&&!party.some(p=>p.id===v.id));addEvent(s,"dungeon","Party moved "+direction+" together ("+party.length+" stacks) to ("+(to.x+1)+", "+(to.y+1)+")."+(leftBehind.length?" "+leftBehind.map(v=>v.name).join(", ")+" remained behind due to movement-preventing statuses.":""));
    return party.map(clone);
  }
  function individualStackHp(unit){
    const count=Math.max(0,Math.floor(Number(unit?.count)||0));
    if(!count)return [];
    const perUnitBase=Number(unit.unitMaxHp)||Number(UNIT_CATALOG[unit.unitKey]?.hp)||1;
    const maxPerUnit=Number(unit.maxHp)>0?Number(unit.maxHp)/count:perUnitBase*(1-woundTotals(unit).healthPct);
    const hp=Math.max(0,Number(unit.hp)||0);
    let members=Array.isArray(unit.individualHp)&&unit.individualHp.length===count
      ?unit.individualHp.map(value=>clamp(Number(value)||0,0,maxPerUnit))
      :Array(count).fill(maxPerUnit);
    members.sort((a,b)=>b-a);
    let delta=members.reduce((sum,value)=>sum+value,0)-hp;
    if(delta>0){
      for(let i=members.length-1;i>=0&&delta>0;i--){const take=Math.min(members[i],delta);members[i]-=take;delta-=take;}
    }else if(delta<0){
      let healing=-delta;
      for(let i=members.length-1;i>=0&&healing>0;i--){const restore=Math.min(maxPerUnit-members[i],healing);members[i]+=restore;healing-=restore;}
    }
    return members.filter(value=>value>0);
  }
  function splitUnitStack(s,unitId,splitCount) {
    const u=s.units.find(v=>v.id===unitId&&v.status==="active");if(!u)throw new Error("Active unit stack not found.");if(!u.vassal){u.stackRootId=u.stackRootId||u.id;u.stackGroupId=u.stackGroupId||u.stackRootId;u.stackTrust=clamp(Number(u.stackTrust??getRelationship(s,u.id,"player").trust),0,100);u.stackOrders=u.stackOrders||u.orders||"guard";u.stackGoal=u.stackGoal??u.goal??null;}
    if(!Number.isInteger(splitCount)||splitCount<1||splitCount>=u.count)throw new Error("Split amount must leave at least one unit in each stack.");
    const def=UNIT_CATALOG[u.unitKey],perUnit=u.unitMaxHp||def.hp,inCombat=!!(s.combat?.active&&u.floorId===s.combat.floorId),available=Number(inCombat?(u.turnBP??u.worldBP??movementProfile(u).bp):(u.worldBP??movementProfile(u).bp));
    if(available<1)throw new Error(u.name+" needs at least 1 BP to split a stack.");
    if(inCombat)u.turnBP=Math.max(0,Math.round((available-1)*100)/100);else u.worldBP=Math.max(0,Math.round((available-1)*100)/100);
    const oldCount=u.count,oldMaxPerUnit=Math.max(1,Number(u.maxHp||perUnit*oldCount)/oldCount);
    const memberHp=individualStackHp(u),detachedHp=memberHp.slice(-splitCount),retainedHp=memberHp.slice(0,-splitCount);
    const share=detachedHp.reduce((sum,value)=>sum+value,0);
    const newStack={...clone(u),id:uid("unit"),count:splitCount,hp:share,maxHp:oldMaxPerUnit*splitCount,unitMaxHp:perUnit,individualHp:detachedHp,position:{...u.position},skills:[...(u.skills||[])],equipment:{...(u.equipment||{})}};
    newStack.stackRootId=u.stackRootId||u.id;newStack.stackGroupId=u.stackGroupId||newStack.stackRootId;newStack.stackTrust=clamp(Number(u.stackTrust??getRelationship(s,u.id,"player").trust),0,100);newStack.stackOrders=u.stackOrders||u.orders||"guard";newStack.stackGoal=u.stackGoal??u.goal??null;
    u.count=retainedHp.length;u.individualHp=retainedHp;u.hp=retainedHp.reduce((sum,value)=>sum+value,0);u.maxHp=oldMaxPerUnit*u.count;
    if(!u.count){u.status="defeated";u.hp=0;}
    s.units.push(newStack);
    addEvent(s,"unit",`${u.name} stack split into groups of ${u.count} and ${newStack.count}.`);return clone(newStack);
  }
  function splitUnitStackToTile(s,unitId,splitCount,x,y) {
    const u=s.units.find(v=>v.id===unitId&&v.status==="active");
    if(!u)throw new Error("Active unit stack not found.");
    if(!Number.isInteger(splitCount)||splitCount<1||splitCount>=u.count)throw new Error("Choose a split amount that leaves at least one unit in each stack.");
    const from=u.position||{x:0,y:0},f=floor(s,u.floorId||"floor-1");
    if(!Number.isInteger(x)||!Number.isInteger(y)||x<0||y<0||x>=f.width||y>=f.height||Math.max(Math.abs(x-from.x),Math.abs(y-from.y))!==1)throw new Error("The detached stack must move to an adjacent tile.");
    if((s.dungeon.rooms||[]).some(r=>r.floorId===u.floorId&&r.x===x&&r.y===y&&r.blocking))throw new Error("That tile is blocked by a dungeon room.");
    if(s.units.some(v=>v.id!==unitId&&v.status==="active"&&v.floorId===u.floorId&&v.position?.x===x&&v.position?.y===y))throw new Error("Choose an empty tile with no allied units.");
    if(s.combat?.active&&s.combat.enemies.some(v=>v.status==="active"&&v.position.x===x&&v.position.y===y))throw new Error("Humans occupy that tile; choose another adjacent tile.");
    if(s.combat?.active&&s.combat.playerPosition.x===x&&s.combat.playerPosition.y===y)throw new Error("The Demon Lord occupies that tile.");
    const playerTrapKnowledge=ensurePlayerTrapKnowledge(s),observerFloor=s.combat?.active?s.combat.floorId:(u.floorId||"floor-1");
    const observers=(s.units||[]).filter(member=>member.status==="active"&&member.hp>0&&member.floorId===observerFloor&&member.position);
    const detected=detectAdjacentDungeonTraps(s,s.combat?.active?s.combat:null,observers,playerTrapKnowledge,(s.combat?.active?"combat:":"world:")+String(s.combat?.active?s.combat.turn:s.meta?.turn||1),{floorId:observerFloor});
    if(detected.length)throw new Error("Your party detected an active trap one tile away. The stack cannot split into its corridor.");
    const destinationTrap=activeDungeonTrapAt(s,observerFloor,{x,y});
    if(destinationTrap&&playerTrapKnowledge.knownTrapIds.includes(destinationTrap.id))throw new Error("Your party knows about that active trap. Disarm it or choose another tile.");
    const detached=splitUnitStack(s,unitId,splitCount),created=s.units.find(v=>v.id===detached.id);created.position={x,y};created.turnBP=0;
    if(destinationTrap)triggerDungeonTrap(s,s.combat?.active?s.combat:null,created,destinationTrap);
    addEvent(s,"unit",splitCount+" "+created.name+" detached to tile ("+(x+1)+", "+(y+1)+").");return clone(created);
  }
  function combineUnitStacks(s,firstId,secondId) {
    if(firstId===secondId)throw new Error("Choose two different stacks.");
    const a=s.units.find(v=>v.id===firstId&&v.status==="active"),b=s.units.find(v=>v.id===secondId&&v.status==="active");
    if(!a||!b||a.unitKey!==b.unitKey)throw new Error("Only active stacks of the same unit type can be combined.");
    if(a.floorId!==b.floorId||a.position?.x!==b.position?.x||a.position?.y!==b.position?.y)throw new Error("Move both stacks to the same tile before combining.");
    const def=UNIT_CATALOG[a.unitKey],perUnit=a.unitMaxHp||b.unitMaxHp||def.hp,available=Number(a.worldBP??movementProfile(a).bp);if(available<1)throw new Error(a.name+" needs at least 1 BP to merge stacks.");a.unitMaxHp=perUnit;const combinedLimit=maxStackForSize(unitSize(a));if(a.count+b.count>combinedLimit)throw new Error(`Combined stack exceeds the size-based limit of ${combinedLimit}.`);
    a.worldBP=Math.max(0,Math.round((available-1)*100)/100);
    if(Array.isArray(a.individualHp)||Array.isArray(b.individualHp)){
      const aHp=individualStackHp(a),bHp=individualStackHp(b);
      const aMax=Number(a.maxHp)||perUnit*a.count,bMax=Number(b.maxHp)||perUnit*b.count;
      a.individualHp=[...aHp,...bHp];a.count=a.individualHp.length;a.hp=a.individualHp.reduce((sum,value)=>sum+value,0);a.maxHp=aMax+bMax;
    }else{a.count+=b.count;a.hp+=b.hp;a.maxHp=perUnit*a.count;}
    a.totalSize=stackSizeFor(a);a.maxStack=combinedLimit;a.poise=a.totalSize*10;b.status="combined";b.count=0;
    addEvent(s,"unit",`${a.name} stacks combined into one stack of ${a.count}.`);return clone(a);
  }
  function suggestConditionToDM(s,suggestion) {
    const text=String(suggestion||"").trim();if(text.length<8)throw new Error("Describe the condition in at least eight characters.");
    const request={id:uid("dm-request"),type:"condition",text,status:"pending",turn:s.meta.turn,day:s.meta.day};
    if(!s.dmRequests)s.dmRequests=[];s.dmRequests.unshift(request);
    addEvent(s,"dm","Condition suggestion sent to the Dungeon Master for review.",{requestId:request.id});return clone(request);
  }
  function moveDungeonRoom(s,roomId,x,y,floorId) {
    const room=s.dungeon.rooms.find(r=>r.id===roomId);
    if(!room)throw new Error("Room not found.");
    floorId=floorId||room.floorId;
    if(room.floorId!==floorId)throw new Error("A room cannot be moved to a different floor.");
    const f=floor(s,floorId);
    if(!Number.isInteger(x)||!Number.isInteger(y)||x<0||y<0||x>=f.width||y>=f.height)throw new Error("Room position is outside the floor.");
    if((x===f.entrance.x&&y===f.entrance.y)||(x===f.core.x&&y===f.core.y))throw new Error("The Throne Room cannot occupy the entrance or core tile.");
    if(s.dungeon.rooms.some(r=>r.id!==roomId&&r.floorId===floorId&&r.x===x&&r.y===y))throw new Error("That tile is already occupied.");
    if(room.x===x&&room.y===y)return clone(room);
    const previous={x:room.x,y:room.y};
    const oldCell=cellAt(f,room.x,room.y),newCell=cellAt(f,x,y);
    room.x=x;room.y=y;
    if(oldCell)oldCell.room=null;
    if(newCell)newCell.room=room.id;
    if(!pathExists(f,s.dungeon.rooms.filter(r=>r.floorId===floorId))){
      room.x=previous.x;room.y=previous.y;
      if(oldCell)oldCell.room=room.id;
      if(newCell)newCell.room=null;
      throw new Error("That move would disconnect the entrance from the core.");
    }
    room.artVariant=randomDungeonArtVariant();
    addEvent(s,"dungeon",`${room.name} moved from (${previous.x+1}, ${previous.y+1}) to (${x+1}, ${y+1}).`);
    return clone(room);
  }
  function removeRoom(s,roomId) {
    const i=s.dungeon.rooms.findIndex(r=>r.id===roomId);if(i<0)throw new Error("Room not found.");
    const r=s.dungeon.rooms[i];if(r.template==="throne_room")throw new Error("The Throne Room is permanent and cannot be removed.");
    const f=floor(s,r.floorId);
    s.dungeon.rooms.splice(i,1);s.player.dpUsed-=r.dp;cellAt(f,r.x,r.y).room=null;
    addEvent(s,"dungeon",`${r.name} removed. Dungeon Points adjusted by ${-r.dp}.`);
    return clone(r);
  }
  function addFloor(s,name="New Floor") {
    if(s.dungeon.floors.length>=s.player.level)throw new Error("Your dungeon cannot have more floors than your Demon Lord level.");
    spendAP(s,1000);const id=uid("floor"),cells=[];
    for(let y=0;y<10;y++)for(let x=0;x<10;x++)cells.push({x,y,type:x===0&&y===0?"entrance":x===9&&y===9?"core":"empty",room:null,unitIds:[],artVariant:randomDungeonArtVariant()});
    const f={id,level:s.dungeon.floors.length+1,name,width:10,height:10,cells,entrance:{x:0,y:0},core:{x:9,y:9},lightLevel:5,lightingConfigured:false};
    s.dungeon.floors.push(f);addEvent(s,"dungeon",`${name} constructed for 1,000 AP.`);return clone(f);
  }
  function addCondition(s,key) {
    const def=CONDITION_CATALOG[key];if(!def)throw new Error("Unknown condition. Conditions requiring AI approval must be reviewed before they can be added.");
    if(s.dungeon.conditions.length>=3)throw new Error("The dungeon already has the maximum of three special conditions.");
    if(s.dungeon.conditions.some(c=>c.key===key))throw new Error("That condition is already active.");
    if(!def.approved)throw new Error("This condition requires Dungeon Master approval.");
    if(s.player.dpUsed+def.dp>s.player.dpCapacity)throw new Error("Not enough Dungeon Point capacity.");
    spendAP(s,def.ap);s.player.dpUsed+=def.dp;
    const c={id:uid("condition"),key,name:def.name,description:def.description,dp:def.dp,apCost:def.ap,level:1};
    s.dungeon.conditions.push(c);addEvent(s,"condition",`Special condition activated: ${def.name}.`);return clone(c);
  }
  function removeCondition(s,id) {
    const i=s.dungeon.conditions.findIndex(c=>c.id===id);if(i<0)throw new Error("Condition not found.");
    const c=s.dungeon.conditions.splice(i,1)[0];s.player.dpUsed-=c.dp;
    addEvent(s,"condition",`Special condition removed: ${c.name}.`);return clone(c);
  }
  function normalizeUnitStack(u) {
    const count=Math.max(0,Number(u.count)||0);
    let def=UNIT_CATALOG[u.unitKey];
    if(def&&Number.isInteger(def.evolution)&&u.status!=="defeated"&&u.status!=="dead"){
      ensureCreatureEvolutionState(u,def);
      advanceCreatureEvolution(u);
      def=UNIT_CATALOG[u.unitKey]||def;
    }
    const perUnit=Number(u.unitMaxHp)>0?Number(u.unitMaxHp):(Number(u.maxHp)>0&&count?Number(u.maxHp)/count:(def?.hp||1));
    u.unitMaxHp=perUnit;u.size=clamp(Number(u.size)||Number(UNIT_CATALOG[u.unitKey]?.size)||1,SIZE_RULES.min,SIZE_RULES.max);u.totalSize=stackSizeFor(u);u.maxStack=maxStackForSize(u.size);u.poise=u.totalSize*10;delete u.actionPoints;delete u.turnAP;
    const hp=Math.max(0,Number(u.hp)||0),healthPct=woundTotals(u).healthPct;
    if(Array.isArray(u.individualHp)){
      const maxPerUnit=Math.max(1,perUnit*(1-healthPct));
      let members=individualStackHp({...u,hp,count});
      members=members.map(value=>Math.min(maxPerUnit,value)).filter(value=>value>0).sort((a,b)=>b-a);
      u.individualHp=members;u.count=members.length;u.hp=members.reduce((sum,value)=>sum+value,0);
      u.baseMaxHp=perUnit*u.count;u.maxHp=Math.max(0,Math.floor(u.baseMaxHp*(1-healthPct)));
      if(!u.count){u.hp=0;u.status="defeated";}
      return u;
    }
    const survivors=hp>0?Math.min(count,Math.ceil((hp-1e-9)/perUnit)):0;
    u.count=survivors;
    u.baseMaxHp=perUnit*survivors;
    u.maxHp=Math.max(0,Math.floor(u.baseMaxHp*(1-healthPct)));
    if(survivors===0){u.hp=0;u.status="defeated";}
    return u;
  }
  function rebaseCreatureStackHealth(unit,definition){
    if(!unit||!definition)return unit;
    const previousCount=Math.max(1,Math.floor(Number(unit.count)||1));
    const oldMaxTotal=Math.max(1,Number(unit.maxHp)||Number(unit.unitMaxHp)*previousCount||Number(unit.hp)||Number(definition.hp)*previousCount||1);
    const oldMaxPerUnit=Math.max(1,oldMaxTotal/previousCount);
    const healthPct=clamp(Number(woundTotals(unit).healthPct)||0,0,1);
    const nextUnitMaxHp=Math.max(1,Number(definition.hp)||1);
    const alive=Number(unit.hp)>0&&!['defeated','dead'].includes(String(unit.status||''));
    const oldMembers=alive?individualStackHp({...unit,count:previousCount,maxHp:oldMaxTotal}):[];
    unit.unitMaxHp=nextUnitMaxHp;
    if(!oldMembers.length){
      unit.baseMaxHp=nextUnitMaxHp*previousCount;
      unit.maxHp=Math.max(0,Math.floor(unit.baseMaxHp*(1-healthPct)));
      unit.hp=0;
      if(Array.isArray(unit.individualHp))unit.individualHp=[];
      return unit;
    }
    const nextEffectiveMaxPerUnit=nextUnitMaxHp*(1-healthPct);
    const nextMembers=oldMembers.map(value=>Math.max(0,Math.min(nextEffectiveMaxPerUnit,(Number(value)||0)/oldMaxPerUnit*nextEffectiveMaxPerUnit))).filter(value=>value>0);
    unit.individualHp=nextMembers;
    unit.count=nextMembers.length;
    unit.baseMaxHp=nextUnitMaxHp*unit.count;
    unit.maxHp=Math.max(0,Math.floor(unit.baseMaxHp*(1-healthPct)));
    unit.hp=nextMembers.reduce((sum,value)=>sum+value,0);
    if(!unit.count&&unit.status==='active')unit.status='defeated';
    return unit;
  }

  function chooseCreatureSkillIds(def,type,count,excludedIds=[]){
    const pool=Array.isArray(def?.skillPools?.[type])?def.skillPools[type]:[];
    const excluded=new Set(excludedIds||[]);
    const choices=pool.filter(skill=>skill?.id&&!excluded.has(skill.id));
    for(let i=choices.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[choices[i],choices[j]]=[choices[j],choices[i]];}
    return choices.slice(0,Math.max(0,count)).map(skill=>skill.id);
  }
  function unlockCreatureUltimate(character){
    const currentDef=UNIT_CATALOG[character?.unitKey];
    if(!character?.creatureSkillPools||Number(character.level)<100||!currentDef||Number(currentDef.evolution)!==3)return null;
    const rootId=currentDef.evolutionRootId||currentDef.id;
    const rootDef=UNIT_CATALOG[rootId];
    const pool=rootDef?.skillPools?.ultimate||[];
    if(!pool.length)return null;
    character.unlockedUltimateSkillIds=Array.isArray(character.unlockedUltimateSkillIds)?character.unlockedUltimateSkillIds:[];
    const poolIds=new Set(pool.map(skill=>skill.id));
    character.unlockedUltimateSkillIds=character.unlockedUltimateSkillIds.filter(id=>poolIds.has(id));
    if(character.unlockedUltimateSkillIds.length){
      character.selectedUltimateSkillId=character.unlockedUltimateSkillIds[0];
      return character.selectedUltimateSkillId;
    }
    const selected=pool[Math.floor(Math.random()*pool.length)];
    character.unlockedUltimateSkillIds.push(selected.id);
    character.selectedUltimateSkillId=selected.id;
    return selected.id;
  }
  function summonUnit(s,key,count=1,position=null,skipAP=false) {
    const def=UNIT_CATALOG[key];if(!def)throw new Error("Unknown unit type.");
    if(def.isBaseCharacterTemplate===true||def.summonable===false)throw new Error(def.name+" is a base character profile and cannot be summoned as a dungeon unit.");
    if(Number(def.evolution||0)>0){const previous=UNIT_CATALOG[def.evolvesFrom];throw new Error(`${def.name} can only be obtained by evolving ${previous?.name||"its previous form"}.`);}
    const raceRequirement=def.raceSummonRequirement??"always";
    if(raceRequirement!=="always"){const allowed=(Array.isArray(raceRequirement)?raceRequirement:[raceRequirement]).map(value=>String(value).toLowerCase().replace(/[ -]/g,"_"));let currentRace=String(s.player.race||"").toLowerCase().replace(/[ -]/g,"_");if(currentRace==="vampire")currentRace="vampiric";if(!allowed.includes(currentRace))throw new Error(`${def.name} requires Demon Lord race ${allowed.join(" or ")}.`);}
    const rankOrder=["F","E","D","C","B","A","S"],creationRank=s.player.stats.Creation||"E";
    if(rankOrder.indexOf(def.rank)>rankOrder.indexOf(creationRank))throw new Error(`${def.name} requires Creation rank ${def.rank} or higher; your Creation rank is ${creationRank}.`);
    if(!Number.isInteger(count)||count<1||count>999)throw new Error("Choose a stack size between 1 and 999.");
    if(!position)throw new Error("Select a dungeon tile before summoning.");const pos=position,f=floor(s,"floor-1");if(!Number.isInteger(pos.x)||!Number.isInteger(pos.y)||pos.x<0||pos.y<0||pos.x>=f.width||pos.y>=f.height)throw new Error("Choose a valid dungeon tile before summoning.");
    const size=clamp(Number(def.size)||1,SIZE_RULES.min,SIZE_RULES.max),stackLimit=maxStackForSize(size);
    const occupants=s.units.filter(u=>u.status==="active"&&u.floorId==="floor-1"&&u.position?.x===pos.x&&u.position?.y===pos.y);
    const tileCount=occupants.reduce((n,u)=>n+u.count,0);
    if(occupants.some(u=>u.unitKey!==key))throw new Error("Only units of the same type may share a tile. Choose an empty tile or matching stack.");
    if(tileCount+count>stackLimit)throw new Error(`This tile has room for only ${Math.max(0,stackLimit-tileCount)} more units (maximum ${stackLimit}).`);
    if(count>stackLimit)throw new Error(`${def.name} has size ${size}; its maximum stack is ${stackLimit}.`);
    const cost=def.ap*count;if(!skipAP)spendAP(s,cost);
    const deferRaidProfile=s.world?.isRivalDemonLordSimulation===true;
    let stack=s.units.find(u=>u.unitKey===key&&u.status==="active"&&u.floorId==="floor-1"&&u.position?.x===pos.x&&u.position?.y===pos.y);
    if(stack){stack.count+=count;stack.hp+=def.hp*count;stack.maxHp+=def.hp*count;stack.unitMaxHp=stack.unitMaxHp||def.hp;stack.size=size;stack.totalSize=stackSizeFor(stack);stack.maxStack=stackLimit;stack.poise=stack.totalSize*10;}
    else {
      const id=uid("unit");
      stack={id,stackRootId:id,stackGroupId:id,stackTrust:50,stackOrders:"guard",stackGoal:null,
        unitKey:key,name:def.name,race:def.race||def.raceFamily||null,species:def.species||key,
        raceFamily:def.raceFamily||def.race||null,isHumanoid:def.isHumanoid===true,canUseWeapons:def.canUseWeapons===true,rank:def.rank,baseXP:def.baseXP,role:def.role,
        elementalAffinity:def.elementalAffinity,attackElement:def.attackElement||def.elementalAffinity||null,
        elementalAttacks:[],size,totalSize:size*count,maxStack:stackLimit,poise:size*10,count,
        hp:def.hp*count,maxHp:def.hp*count,unitMaxHp:def.hp,icon:def.icon||"◆",damage:def.damage,
        level:1,xp:0,veterancy:0,orders:"guard",status:"active",floorId:"floor-1",
        position:{x:pos.x,y:pos.y},guardPosition:{x:pos.x,y:pos.y},kills:0,skills:[],equipment:{},
        creatureSkillPools:!deferRaidProfile&&!!def.creatureSkillPools,evolution:def.evolution||0,
        evolutionRootId:def.evolutionRootId||def.id,evolvesFrom:def.evolvesFrom??null,
        evolvesTo:def.evolvesTo??null,statRanks:creatureStatRanksForDefinition(def),
        skillPools:deferRaidProfile?{}:clone(def.skillPools||{}),
        unlockedPassiveSkillIds:deferRaidProfile?[]:chooseCreatureSkillIds(def,"passive",1),
        unlockedActiveSkillIds:deferRaidProfile?[]:chooseCreatureSkillIds(def,"active",4),
        unlockedUltimateSkillIds:[],deferRaidProfile,raidProfilePending:deferRaidProfile};
      s.units.push(stack);
    }
    if(!deferRaidProfile){
      stack.playstyle=clone(def.playstyle||stack.playstyle||{});
      stack.personality=def.personality||stack.personality||"brave";
      delete stack.resourcePersonality;
      stack.personalityProfileVersion=Number(def.personalityProfileVersion)||1;
    }
    stack.baseXP=Number(def.baseXP)||stack.baseXP||10;
    stack.attackElement=def.attackElement||def.elementalAffinity||stack.attackElement||null;
    stack.baseStats=clone(def.baseStats||stack.baseStats||{});
    if(def.isHumanoid!==undefined)stack.isHumanoid=def.isHumanoid===true;
    if(def.canUseWeapons!==undefined)stack.canUseWeapons=def.canUseWeapons===true;
    for(const field of ["physicalResistance","magicalResistance","magicAttackMultiplier","lifestealPercent"])if(def[field]!==undefined)stack[field]=def[field];
    if(Array.isArray(def.attackEffects))stack.attackEffects=clone(def.attackEffects);
    if(Array.isArray(def.racialCombatTraits))stack.racialCombatTraits=[...def.racialCombatTraits];
    if(!deferRaidProfile)ensureCreatureSkillState(stack,def);
    if(!deferRaidProfile){stack.classPersonality=normalizePlaystyle(def.playstyle||{});applyVeterancyState(stack);}
    if(unitCanUseWeapons(stack))assignPreferredWeaponLoadout(stack);
    ensureRelationships(s);s.player.unitsSpawned+=count;
    const summonedRace=String(def.raceFamily??def.raceSummonRequirement??def.race??"always").toLowerCase().replace(/[ -]/g,"_");
    if(["slime","beast","fairy"].includes(summonedRace)){ensureDemonLordRaceProgress(s.player);s.player.raceSummonCounts[summonedRace]+=count;}
    addEvent(s,"unit",`${count} ${def.name}${count>1?"s":""} summoned for ${cost} AP.`,{unitKey:key,count,raceFamily:summonedRace});
    return clone(stack);
  }

  const DEMON_LORD_RACE_PROFILES=Object.freeze(Object.values(BASE_CHARACTER_CATALOG)
    .filter(definition=>definition?.isDemonLordRaceTemplate===true)
    .sort((a,b)=>Number(a.demonLordRaceOrder)-Number(b.demonLordRaceOrder)));
  const DEMON_LORD_RACE_KEYS=Object.freeze(DEMON_LORD_RACE_PROFILES.map(definition=>definition.demonLordRace));
  if(DEMON_LORD_RACE_KEYS.length!==11)throw new Error("The creature catalogue must define all eleven Demon Lord race profiles.");
  const DEMON_LORD_RACE_STAT_BONUSES=Object.freeze(Object.fromEntries(
    DEMON_LORD_RACE_PROFILES.map(definition=>[definition.demonLordRace,Object.freeze({...definition.demonLordStatBonuses})])
  ));
  const DEMON_LORD_SS_STAT_MULTIPLIER=5.2;
  function normalizeDemonLordRace(race){const key=String(race||"").toLowerCase().trim().replace(/[ -]/g,"_");return key==="vampire"?"vampiric":key;}
  function ensureDemonLordRaceProgress(player){
    if(!player||typeof player!=="object")throw new Error("A Demon Lord is required.");
    player.raceSummonCounts=player.raceSummonCounts&&typeof player.raceSummonCounts==="object"?player.raceSummonCounts:{};
    for(const key of ["slime","beast","fairy"])player.raceSummonCounts[key]=Math.max(0,Math.floor(Number(player.raceSummonCounts[key])||0));
    player.raceProgress=player.raceProgress&&typeof player.raceProgress==="object"?player.raceProgress:{};
    player.raceProgress.personalAdventurerKills=Math.max(0,Math.floor(Number(player.raceProgress.personalAdventurerKills)||0));
    player.raceProgress.personalAdventurerCPlusKills=Math.max(0,Math.floor(Number(player.raceProgress.personalAdventurerCPlusKills)||0));
    player.raceProgress.fallenAngelBetrayal=player.raceProgress.fallenAngelBetrayal===true;
    player.vampiricDarknessTurns=Math.max(0,Math.min(90,Math.floor(Number(player.vampiricDarknessTurns)||0)));
    return player.raceProgress;
  }
  function demonLordTileContext(s){
    const b=s?.combat?.active?s.combat:null,fallbackFloor=s?.player?.currentFloorId||s?.player?.floorId||"floor-1";
    if(b)return {position:b.playerPosition||s.player?.position||null,floorId:b.floorId||fallbackFloor};
    const position=s?.player?.position||null,floorId=s?.player?.position?.floorId||fallbackFloor;
    if(position)return {position,floorId};
    const throne=(s?.dungeon?.rooms||[]).find(room=>room.floorId===floorId&&room.template==="throne_room");
    const f=(s?.dungeon?.floors||[]).find(floor=>floor.id===floorId);
    return {position:throne?{x:throne.x,y:throne.y}:f?.entrance||{x:0,y:0},floorId};
  }
  function demonLordCurrentLightLevel(s){
    const context=demonLordTileContext(s);
    return lightLevelAt(s,context.position,context.floorId);
  }
  function refreshDemonLordCurrentLight(s){
    if(!s?.player)return 5;
    const level=demonLordCurrentLightLevel(s);
    s.player.currentLightLevel=level;
    if(level>4&&Number(s.player.vampiricDarknessTurns)>0)s.player.vampiricDarknessTurns=0;
    return level;
  }
  function updateVampiricDarknessProgress(s){
    ensureDemonLordRaceProgress(s.player);
    const level=refreshDemonLordCurrentLight(s),before=s.player.vampiricDarknessTurns;
    if(level<=4)s.player.vampiricDarknessTurns=Math.min(90,before+1);
    else s.player.vampiricDarknessTurns=0;
    if(before<90&&s.player.vampiricDarknessTurns>=90)addEvent(s,"race","The Demon Lord has endured 30 days in darkness. The Vampiric transformation is now attainable.");
    return {turns:s.player.vampiricDarknessTurns,required:90,lightLevel:level,qualified:s.player.vampiricDarknessTurns>=90};
  }
  function demonLordHasFrostbite(player){
    return hasStatus(player,"frostbite")||(player?.wounds||[]).some(wound=>String(wound.type||wound.injuryType||"").toLowerCase().replace(/[ _-]/g,"")==="frostbite");
  }
  function effectiveDemonLordStatRank(player,stat){
    const name=canonicalDemonLordStat(stat);
    if(!name)return "E";
    const ranks=[...DL_RANKS,"SS"],base=String(player?.stats?.[name]||"E").toUpperCase(),baseIndex=Math.max(0,DL_RANKS.indexOf(base));
    const race=normalizeDemonLordRace(player?.race),light=Math.max(0,Math.min(7,Number(player?.currentLightLevel??5)));
    let delta=Number(DEMON_LORD_RACE_STAT_BONUSES[race]?.[name])||0;
    if(DEMON_LORD_RACE_STAT_BONUSES[race]?.[name]==="environmental"){
      if(race==="dragon")delta=hasStatus(player,"drenched")||demonLordHasFrostbite(player)?-1:1;
      else if(race==="vampiric")delta=light<=4?1:-1;
      else if(race==="fallen_angel")delta=light>=3?1:-1;
    }
    return ranks[clamp(baseIndex+delta,0,ranks.length-1)];
  }
  function demonLordStatRank(s,stat){
    if(!s?.player)return "E";
    refreshDemonLordCurrentLight(s);
    return effectiveDemonLordStatRank(s.player,stat);
  }
  function demonLordStatRankMultiplier(unit,stat,rank){
    return unit?.id==="player"&&String(rank||"").toUpperCase()==="SS"?DEMON_LORD_SS_STAT_MULTIPLIER:characterRankMultiplier(rank);
  }
  function demonLordRaceRequirementDetails(s,key){
    const p=s.player,progress=ensureDemonLordRaceProgress(p),summons=p.raceSummonCounts;
    const list={
      human:["No additional requirement."],
      oni:["Body rank C or higher."],
      demonic:["Magic rank C or higher."],
      elf:["Knowledge rank C or higher."],
      dwarf:["Alchemy rank C or higher."],
      slime:[`Summon 250 individual Slime-type creatures. Current: ${summons.slime}/250.`],
      beast:[`Summon 50 individual Beast-type creatures. Current: ${summons.beast}/50.`],
      fairy:[`Summon 50 individual Fairy-type creatures. Current: ${summons.fairy}/50.`],
      vampiric:[`Remain on tiles with effective light level 4 or lower for 90 consecutive world turns (30 days). Current: ${p.vampiricDarknessTurns}/90.`],
      dragon:[`Body rank C or higher: ${p.stats?.Body||"E"}.`,`Magic rank C or higher: ${p.stats?.Magic||"E"}.`,`Personally kill 20 adventurers total: ${progress.personalAdventurerKills}/20.`,`At least 5 personal kills must be C-rank or higher: ${progress.personalAdventurerCPlusKills}/5.`],
      fallen_angel:[`Magic rank B or higher: ${p.stats?.Magic||"E"}.`,`Knowledge rank B or higher: ${p.stats?.Knowledge||"E"}.`,"Personally execute an ally whose Trust is at least 70 or whose Bond is at least 50: "+(progress.fallenAngelBetrayal?"completed":"not completed")+"."]
    };
    return list[key]||[];
  }
  function getDemonLordRaceEligibility(s,race){
    if(!s?.player)throw new Error("A game state is required.");
    const p=s.player,key=normalizeDemonLordRace(race),progress=ensureDemonLordRaceProgress(p);
    const requirementsRevealed=DEMON_LORD_RACE_KEYS.slice(0,8).includes(key)?knowledgeRankIndex(p)>=2:knowledgeRankIndex(p)>=3;
    const rankAtLeast=(stat,rank)=>DL_RANKS.indexOf(String(p.stats?.[stat]||"E"))>=DL_RANKS.indexOf(rank);
    let checks=[];
    switch(key){
      case "human":checks=[];break;
      case "oni":checks=[rankAtLeast("Body","C")];break;
      case "demonic":checks=[rankAtLeast("Magic","C")];break;
      case "elf":checks=[rankAtLeast("Knowledge","C")];break;
      case "dwarf":checks=[rankAtLeast("Alchemy","C")];break;
      case "slime":checks=[p.raceSummonCounts.slime>=250];break;
      case "beast":checks=[p.raceSummonCounts.beast>=50];break;
      case "fairy":checks=[p.raceSummonCounts.fairy>=50];break;
      case "vampiric":checks=[p.vampiricDarknessTurns>=90];break;
      case "dragon":checks=[rankAtLeast("Body","C"),rankAtLeast("Magic","C"),progress.personalAdventurerKills>=20,progress.personalAdventurerCPlusKills>=5];break;
      case "fallen_angel":checks=[rankAtLeast("Magic","B"),rankAtLeast("Knowledge","B"),progress.fallenAngelBetrayal];break;
      default:throw new Error("Unknown Demon Lord race.");
    }
    const levelMet=p.level>=3,available=!p.raceChosen&&normalizeDemonLordRace(p.race)==="demon_lord";
    return {race:key,eligible:levelMet&&available&&checks.every(Boolean),requirementsMet:checks.every(Boolean),levelMet,available,requirementsRevealed,requirements:requirementsRevealed?demonLordRaceRequirementDetails(s,key):[],reason:!levelMet?"Race selection unlocks at level 3.":!available?"The Demon Lord has already chosen a race or is no longer eligible to choose.":checks.every(Boolean)?"Eligible":"You do not meet the requirements.",checks:requirementsRevealed?checks:[]};
  }
  function recordDemonLordPersonalAdventurerKill(s,target,killer){
    if(!s?.player||killer?.id!=="player"||target?.demonLordRaceKillRecorded)return false;
    if(!(target?.isAdventurer===true||target?.isNamedAdventurer===true||target?.adventurer===true))return false;
    const progress=ensureDemonLordRaceProgress(s.player),rank=String(target.classRank||target.rank||target.overallRank||"F").toUpperCase();
    target.demonLordRaceKillRecorded=true;
    progress.personalAdventurerKills++;
    if(["C","B","A","S","S+","SS","SSR"].includes(rank))progress.personalAdventurerCPlusKills++;
    addEvent(s,"race",`Personal adventurer kills: ${progress.personalAdventurerKills}/20 total; ${progress.personalAdventurerCPlusKills}/5 C-rank or higher.`,{targetId:target.id,rank});
    return true;
  }
  function executeAlly(s,allyId){
    if(s.combat?.active)throw new Error("You cannot execute an ally during combat.");
    const unit=(s.units||[]).find(value=>value.id===allyId&&value.status==="active");
    const vassal=(s.vassals||[]).find(value=>value.id===allyId&&!["dead","defeated","captured","released"].includes(value.status));
    const ally=unit||vassal;
    if(!ally)throw new Error("Choose a living allied unit or vassal.");
    if(unit&&Math.max(1,Number(unit.count)||1)!==1)throw new Error("Only a single individual can be personally executed; split the stack first.");
    const relationship=getRelationship(s,ally.id,"player"),trust=Number(relationship.trust)||0,bond=Number(relationship.bond)||0;
    const betrayalQualifies=trust>=70||bond>=50,progress=ensureDemonLordRaceProgress(s.player);
    ally.hp=0;ally.status="dead";ally.icon="💀";ally.executedByDemonLord=true;ally.executedAtTurn=s.meta?.turn||1;
    if(unit?.vassalId){
      const linked=(s.vassals||[]).find(value=>value.id===unit.vassalId);
      if(linked){linked.hp=0;linked.status="dead";linked.executedByDemonLord=true;linked.executedAtTurn=s.meta?.turn||1;}
    }else if(vassal){
      const proxy=(s.units||[]).find(value=>value.vassalId===vassal.id);
      if(proxy){proxy.hp=0;proxy.status="dead";proxy.icon="💀";proxy.executedByDemonLord=true;}
    }
    if(betrayalQualifies&&!progress.fallenAngelBetrayal){
      progress.fallenAngelBetrayal=true;
      progress.fallenAngelBetrayalRecord={allyId:ally.id,allyName:ally.name||"Ally",trust,bond,turn:s.meta?.turn||1};
    }
    syncVassalApCapacity(s);
    addEvent(s,"race",`The Demon Lord personally executed ${ally.name||"an ally"} (Trust ${trust}, Bond ${bond}).${betrayalQualifies?" The betrayal qualifies for the Fallen Angel path.":""}`,{allyId:ally.id,trust,bond,betrayalQualifies});
    return {allyId:ally.id,trust,bond,betrayalQualifies,fallenAngelQualified:progress.fallenAngelBetrayal};
  }
  function changeDemonLordRace(s,race) {
    if(s.player.raceChosen||normalizeDemonLordRace(s.player.race)!=="demon_lord")throw new Error("Demon Lord race can only be chosen once.");
    const key=normalizeDemonLordRace(race),definition=BASE_CHARACTER_CATALOG["demon_lord_"+key],eligibility=getDemonLordRaceEligibility(s,key),affinity=definition?.elementalAffinity;
    if(!definition||definition.isDemonLordRaceTemplate!==true||!affinity)throw new Error("No creature profile has been assigned to "+race+".");
    if(!eligibility.eligible)throw new Error("You do not meet the requirements to choose "+key.replace(/_/g," ")+".");
    const resourceBefore=demonLordResourceSnapshot(s.player);
    s.player.race=key;s.player.raceChosen=true;applyDemonLordCreatureDefinition(s.player);s.player.elementalAffinity=affinity;
    ensureDemonLordRaceProgress(s.player);
    refreshDemonLordCurrentLight(s);
    refreshDemonLordDerivedResources(s.player,{previous:resourceBefore});
    addEvent(s,"race",`Demon Lord race chosen: ${key}; affinity is now ${affinity}.`);
    return {race:s.player.race,elementalAffinity:affinity,stats:Object.fromEntries(STAT_NAMES.map(stat=>[stat,effectiveDemonLordStatRank(s.player,stat)]))};
  }
  function activateRivalAssignedDemonLordRace(s){
    const player=s?.player;
    if(!player)throw new Error("A rival Demon Lord state is required.");
    const assignedRace=normalizeDemonLordRace(player.assignedRace||player.race);
    if(assignedRace==="demon_lord")return {activated:false,reason:"no_assigned_race"};
    const definition=BASE_CHARACTER_CATALOG["demon_lord_"+assignedRace];
    if(!definition||definition.isDemonLordRaceTemplate!==true)
      throw new Error("No canonical Demon Lord profile exists for assigned race "+assignedRace+".");
    player.assignedRace=assignedRace;
    player.assignedRaceDefinitionId=definition.id;
    if(Math.max(1,Math.floor(Number(player.level)||1))<3){
      if(player.raceChosen||normalizeDemonLordRace(player.race)!=="demon_lord"){
        const resourceBefore=demonLordResourceSnapshot(player);
        player.race="Demon Lord";player.raceChosen=false;player.creatureDefinitionId="demon_lord";applyDemonLordCreatureDefinition(player);
        refreshDemonLordCurrentLight(s);
        refreshDemonLordDerivedResources(player,{previous:resourceBefore});
      }
      player.assignedRacePending=true;
      return {activated:false,assignedRace,level:Math.max(1,Number(player.level)||1),requiredLevel:3};
    }
    if(player.raceChosen===true&&normalizeDemonLordRace(player.race)===assignedRace){
      player.assignedRacePending=false;
      return {activated:false,alreadyActive:true,assignedRace};
    }
    const resourceBefore=demonLordResourceSnapshot(player);
    player.race=assignedRace;
    player.raceChosen=true;
    applyDemonLordCreatureDefinition(player,definition);
    player.elementalAffinity=definition.elementalAffinity||player.elementalAffinity;
    player.attackElement=definition.attackElement||definition.elementalAffinity||player.attackElement;
    player.assignedRacePending=false;
    ensureDemonLordRaceProgress(player);
    refreshDemonLordCurrentLight(s);
    refreshDemonLordDerivedResources(player,{previous:resourceBefore});
    addEvent(s,"race","Rival Demon Lord reached level 3 and activated its assigned race: "+assignedRace+".",
      {race:assignedRace,elementalAffinity:player.elementalAffinity});
    return {activated:true,assignedRace,elementalAffinity:player.elementalAffinity};
  }
  function deferRivalUnitRaidProfile(unit){
    if(!unit||typeof unit!=="object")return unit;
    unit.deferRaidProfile=true;
    unit.raidProfilePending=true;
    unit.creatureSkillPools=false;
    unit.skillPools={};
    // Retain selected skill IDs as compact state; hydration restores definitions without rerolling.
    unit.unlockedPassiveSkillIds=Array.isArray(unit.unlockedPassiveSkillIds)?unit.unlockedPassiveSkillIds:[];
    unit.unlockedActiveSkillIds=Array.isArray(unit.unlockedActiveSkillIds)?unit.unlockedActiveSkillIds:[];
    unit.unlockedUltimateSkillIds=Array.isArray(unit.unlockedUltimateSkillIds)?unit.unlockedUltimateSkillIds:[];
    unit.skills=[];
    delete unit.playstyle;
    delete unit.classPersonality;
    delete unit.veterancyPersonality;
    delete unit.veterancyPerks;
    delete unit.veterancyModifiers;delete unit.veterancy;
    delete unit.personality;
    delete unit.resourcePersonality;
    delete unit.personalityProfileVersion;
    return unit;
  }
  function hydrateRivalDemonLordRaidProfiles(s){
    if(!s||!Array.isArray(s.units))throw new Error("A rival Demon Lord raid state is required.");
    let hydrated=0;
    for(const unit of s.units){
      if(!unit||unit.vassal||!unit.deferRaidProfile)continue;
      const definition=UNIT_CATALOG[unit.unitKey];
      if(!definition)throw new Error("Missing creature definition for raid hydration: "+String(unit.unitKey));
      unit.classPersonality=normalizePlaystyle(definition.playstyle||{});
      unit.playstyle=clone(definition.playstyle||{});
      unit.personality=definition.personality||"brave";
      delete unit.resourcePersonality;
      unit.personalityProfileVersion=Number(definition.personalityProfileVersion)||1;
      unit.creatureSkillPools=!!definition.creatureSkillPools;
      unit.skills=Array.isArray(definition.skills)?clone(definition.skills):[];
      if(definition.creatureSkillPools)ensureCreatureSkillState(unit,definition);
      unit.deferRaidProfile=false;
      delete unit.raidProfilePending;
      applyVeterancyState(unit);
      hydrated++;
    }
    if(s.world)s.world.isRivalDemonLordSimulation=false;
    return {hydrated};
  }
  function advanceRivalDemonLordUnitEvolutions(s){
    if(!s?.player||s.world?.isRivalDemonLordSimulation!==true)
      throw new Error("A rival Demon Lord simulation state is required for creature evolution.");
    const groups=new Map();
    for(const unit of s.units||[]){
      if(!unit||unit.vassal)continue;
      const rootId=String(unit.stackRootId||unit.stackGroupId||unit.id||"");
      if(!rootId)continue;
      if(!groups.has(rootId))groups.set(rootId,[]);
      groups.get(rootId).push(unit);
    }
    const evolved=[];
    for(const [rootId,members] of groups){
      const root=members.find(member=>String(member.id)===rootId)||members[0];
      const rootDefinition=UNIT_CATALOG[root.unitKey];
      if(!rootDefinition||!Number.isInteger(rootDefinition.evolution))continue;
      const fromUnitKey=String(root.unitKey);
      const evolvedForms=[];
      for(const member of members){
        const forms=advanceCreatureEvolution(member,{deferRaidProfile:true});
        if(forms.length)evolvedForms.push(...forms);
      }
      if(evolvedForms.length)evolved.push({rootId,memberIds:members.map(member=>String(member.id)),fromUnitKey,toUnitKey:String(root.unitKey),evolvedForms});
    }
    return {unitsEvolved:evolved.reduce((sum,item)=>sum+item.memberIds.length,0),groupsEvolved:evolved.length,evolved};
  }
  function prepareRivalDemonLordSimulationState(s,assignedRaceValue=null){
    if(!s?.player)throw new Error("A rival Demon Lord simulation state is required.");
    s.world=s.world||{};
    s.world.isRivalDemonLordSimulation=true;
    const player=s.player;
    player.isRivalDemonLord=true;
    const assignedRace=normalizeDemonLordRace(assignedRaceValue||player.assignedRace||player.race);
    const definition=BASE_CHARACTER_CATALOG["demon_lord_"+assignedRace];
    if(!definition||definition.isDemonLordRaceTemplate!==true)
      throw new Error("No canonical assigned-race definition exists for "+assignedRace+".");
    player.assignedRace=assignedRace;
    player.assignedRaceDefinitionId=definition.id;
    if(Math.max(1,Math.floor(Number(player.level)||1))<3){
      const resourceBefore=demonLordResourceSnapshot(player);
      player.race="Demon Lord";
      player.raceChosen=false;
      player.creatureDefinitionId="demon_lord";
      applyDemonLordCreatureDefinition(player);
      player.assignedRacePending=true;
      refreshDemonLordCurrentLight(s);
      refreshDemonLordDerivedResources(player,{previous:resourceBefore});
    }else{
      activateRivalAssignedDemonLordRace(s);
    }
    for(const unit of s.units||[])if(!unit.vassal)deferRivalUnitRaidProfile(unit);
    return {assignedRace,activeRace:normalizeDemonLordRace(player.race),raceChosen:player.raceChosen===true,
      assignedRacePending:player.assignedRacePending===true};
  }
  function createRivalDemonLordState(record,territory={}){
    if(!record||!record.id)throw new Error("A persistent rival Demon Lord record is required.");
    const start={
      id:String(record.homeTerritoryId||record.territoryIds?.[0]||record.id),
      country:String(territory.country||"Chaos"),countryId:String(territory.countryId||"chaos"),
      lat:Number.isFinite(Number(territory.lat))?Number(territory.lat):0,
      lng:Number.isFinite(Number(territory.lng))?Number(territory.lng):0
    };
    const s=createInitialState(start),player=s.player;
    s.meta.seed=Math.max(1,Math.floor(Number(record.worldSeed)||stableDemonLordSeed(record.id)));
    s.world=s.world||{};
    s.world.isRivalDemonLordSimulation=true;
    player.isRivalDemonLord=true;
    player.id=String(record.id);player.name=String(record.name||"Rival Demon Lord");
    player.nationalLeadership=clone(record.nationalLeadership||record.personality||{});
    player.personality=clone(record.personality||record.nationalLeadership||{});
    player.playstyle=clone(record.playstyle||{});
    const assignedRace=normalizeDemonLordRace(record.assignedRace||record.identity?.assignedRace||record.identity?.race||record.race);
    const assignedDefinition=BASE_CHARACTER_CATALOG["demon_lord_"+assignedRace];
    if(!assignedDefinition||assignedDefinition.isDemonLordRaceTemplate!==true)
      throw new Error("No canonical Demon Lord creature profile exists for assigned race "+assignedRace+".");
    const genericDefinition=BASE_CHARACTER_CATALOG.demon_lord;
    if(!genericDefinition)throw new Error("The canonical unselected Demon Lord profile is unavailable.");
    const resourceBefore=demonLordResourceSnapshot(player);
    player.race="Demon Lord";player.raceChosen=false;
    applyDemonLordCreatureDefinition(player,genericDefinition);
    player.assignedRace=assignedRace;
    player.assignedRaceDefinitionId=assignedDefinition.id;
    player.assignedRacePending=true;
    refreshDemonLordCurrentLight(s);
    refreshDemonLordDerivedResources(player,{previous:resourceBefore});
    player.level=Math.max(1,Math.floor(Number(record.level)||1));
    player.divineWarCooldownUntilTurn=Math.max(0,Number(record.divineWarCooldownUntilTurn)||0);
    player.divineWarAPLockStartTurn=Math.max(0,Number(record.divineWarAPLockStartTurn)||0);
    player.divineWarAPLockUntilTurn=Math.max(0,Number(record.divineWarAPLockUntilTurn)||0);
    player.xp=Math.max(0,Number(record.xp)||0);
    player.totalXP=Math.max(player.xp,Number(record.totalXP)||0);
    player.stats={...player.stats,...(record.stats||{})};
    player.statRanks={...player.stats};
    player.rank=String(record.rank||player.rank||"E");
    player.sp=Math.max(0,Math.floor(Number(record.sp??player.sp)||0));
    player.territoryCount=Math.max(1,Math.floor(Number(record.territoryCount)||record.territoryIds?.length||1));
    player.territoryIds=Array.isArray(record.territoryIds)&&record.territoryIds.length
      ?record.territoryIds.map(String):[String(record.homeTerritoryId||start.id)];
    player.territoryGroups=Array.isArray(record.territoryGroups)&&record.territoryGroups.length
      ?clone(record.territoryGroups):[{id:"main",territoryIds:[...player.territoryIds],vassalIds:[],unsupervisedSinceDay:null}];
    player.territoryGroupsUnlocked=record.territoryGroupsUnlocked===true||player.level>=5;
    player.apMax=Math.max(1,Math.floor(Number(record.ap?.maxPerTurn)||100));
    player.ap=player.apMax;
    player.hp=Math.max(1,Math.min(player.maxHp,Number(record.hp)||player.maxHp));
    player.stamina=Math.max(0,Math.min(player.maxStamina,Number(record.stamina)||player.maxStamina));
    player.mana=Math.max(0,Math.min(player.maxMana,Number(record.mana)||player.maxMana));
    player.equipment=clone(record.equipment||{});
    s.inventory.gold=Math.max(0,Number(record.resources?.gold)||0);
    s.inventory.silver=Math.max(0,Number(record.resources?.silver)||0);
    s.inventory.copper=Math.max(0,Number(record.resources?.copper)||0);
    s.inventory.materials={...s.inventory.materials,...(record.resources?.materials||{})};
    s.units=Array.isArray(record.armies?.stacks)?clone(record.armies.stacks):[];
    for(const unit of s.units)if(!unit.vassal)deferRivalUnitRaidProfile(unit);
    s.vassals=Array.isArray(record.vassals)?clone(record.vassals):[];
    s.prisoners=Array.isArray(record.prisoners)?clone(record.prisoners):[];
    s.prisonerHistory=Array.isArray(record.prisonerHistory)?clone(record.prisonerHistory):[];
    s.prisonerSystem=record.prisonerSystem&&typeof record.prisonerSystem==="object"?clone(record.prisonerSystem):{};
    s.inventory.rations=Math.max(0,Math.floor(Number(record.resources?.food??record.resources?.rations)||0));
    ensurePrisonerSystems(s);
    player.vassalIds=s.vassals.map(vassal=>String(vassal.id));
    s.relationships=clone(record.relationships||{});
    ensureRelationships(s);
    ensureDemonLordRaceProgress(player);
    prepareRivalDemonLordSimulationState(s,assignedRace);
    return s;
  }
  function stableDemonLordSeed(id){
    let hash=2166136261;for(const character of String(id)){hash^=character.charCodeAt(0);hash=Math.imul(hash,16777619);}
    return hash>>>0||1;
  }
  function rivalActionShadow(s){
    return {player:clone(s.player),dungeon:clone(s.dungeon),events:[],meta:s.meta};
  }
  function rivalFreeDungeonPositions(s,floorId="floor-1"){
    const f=floor(s,floorId);
    return f.cells.filter(cell=>cell?.type==="empty"&&!cell.room&&
      !s.dungeon.rooms.some(room=>room.floorId===floorId&&room.x===cell.x&&room.y===cell.y)&&
      !(s.units||[]).some(unit=>unit.status==="active"&&unit.floorId===floorId&&unit.position?.x===cell.x&&unit.position?.y===cell.y))
      .map(cell=>({x:cell.x,y:cell.y}));
  }
  function rivalRoomAction(roomKey){
    if(roomKey==="wall")return {id:"dungeon_misdirection",preferredFor:["trickster","mastermind"]};
    if(roomKey.startsWith("trap_corridor"))return {id:"trap_construction",preferredFor:["trickster","mastermind"]};
    if(roomKey==="chest"||roomKey==="vault")return {id:"loot_bait",preferredFor:["trickster","mastermind"]};
    if(roomKey==="monster_den")return {id:"kill_room_design",preferredFor:["trickster","mastermind","general"]};
    if(roomKey==="barracks"||roomKey==="armory"||roomKey==="prison_cell")return {id:"lair_defense",preferredFor:["fighter","head_on","general","crafter"]};
    return {id:"balanced_recruitment",preferredFor:["general"]};
  }
  function rivalUnitAction(def,count){
    const role=String(def.role||"").toLowerCase(),preferredFor=[];
    let id="balanced_recruitment";
    if(Number(def.ap)<=10){id=count>1?"mass_summon":"cheap_unit_summon";preferredFor.push("zerger");}
    if(["mage","ranged","healer","support"].includes(role)){id="mage_recruitment";preferredFor.push("mage","general");}
    else if(["tank","melee"].includes(role)){if(Number(def.ap)>10)id="frontline_deployment";preferredFor.push("fighter","head_on","general");}
    else if(["rogue","assassin"].includes(role)){id="stealth_deployment";preferredFor.push("ambusher","trickster");}
    return {id,preferredFor};
  }

  const RIVAL_INTEL_TRADE_AP_COST=5;
  const RIVAL_INTEL_TRADE_COOLDOWN_DAYS=3;
  const RIVAL_INTEL_DEAL_COOLDOWN_DAYS=12;
  function rivalIntelTargetsForOwner(s,owner){
    const root=ensureIntelligenceSystems(s),dossiers=owner?.type==="country"
      ?ensureOrderIntelCountry(s,owner.id).dossiers:root.demonLord.dossiers;
    const targets=new Map();
    for(const [type,bucket] of [["country","countries"],["party","parties"]]){
      for(const id of Object.keys(dossiers?.[bucket]||{}))targets.set(type+"|"+id,{targetType:type,targetId:String(id)});
    }
    for(const report of intelOwnerReports(s,owner)){
      const type=String(report?.targetType||""),id=String(report?.targetId||"");
      if(id&&["country","party"].includes(type))targets.set(type+"|"+id,{targetType:type,targetId:id});
    }
    return [...targets.values()];
  }
  function rivalIntelOwnerHasSource(s,owner){
    return rivalIntelTargetsForOwner(s,owner).some(target=>{
      try{const bundle=intelBundleForOwner(s,owner,target.targetType,target.targetId);
        return !!bundle.reports.length||!!bundle.dossier?.facts?.length;
      }catch(error){return false;}
    });
  }
  function rivalIntelAffordableCurrency(s,owner,amount){
    for(const currency of ["gold","silver","copper"]){
      try{if(intelCurrencyBalance(s,owner,currency)>=amount)return currency;}catch(error){}
    }
    return null;
  }
  function rivalIntelPlaystyleWeight(s,kind,relation,traits){
    const style=String(s.player?.playstyle?.id||"general");
    const styleBase=style==="intel_broker"?4.2:
      (style==="general"||style==="mastermind"||style==="crafter"||style==="trickster"||style==="ambusher")?1.05:.42;
    const diplomacy=(Number(traits.diplomacy)||50)/100;
    const greed=(Number(traits.greed)||50)/100;
    const pragmatism=(Number(traits.pragmatism)||50)/100;
    const caution=(Number(traits.caution)||50)/100;
    const trust=clamp(Number(relation?.trust)||0,0,100)/100;
    const bond=clamp(Number(relation?.bond)||0,0,100)/100;
    const relationshipFactor=.35+.45*trust+.20*bond;
    const traitFactor=kind==="sell"?.65+.75*greed+.25*pragmatism:
      kind==="buy"?.65+.45*pragmatism+.35*caution+.20*diplomacy:
      .55+.65*diplomacy+.35*pragmatism;
    return Math.max(.08,styleBase*relationshipFactor*traitFactor);
  }
  function rivalIntelPreferredStyles(s,kind,traits){
    const styles=[];
    if(String(s.player?.playstyle?.id||"")==="intel_broker")styles.push("intel_broker");
    if(Number(traits.diplomacy)>=65||Number(traits.pragmatism)>=75)styles.push("general","mastermind");
    if(kind==="sell"&&Number(traits.greed)>=70)styles.push("crafter","zerger");
    if(kind==="buy"&&Number(traits.caution)>=70)styles.push("ambusher","trickster","mage");
    if(Number(traits.deceitfulness)>=75)styles.push("trickster","ambusher");
    return [...new Set(styles)];
  }
  function getRivalDemonLordDiplomacyActions(s,remainingAP){
    if(!s?.player?.isRivalDemonLord||Number(remainingAP)<RIVAL_INTEL_TRADE_AP_COST)return [];
    const initialized=ensureDiplomacy(s);if(!initialized.initialized)return [];
    const registry=adventurerWorld(s),d=diplomacyState(s);
    const contacts=(s.world?.rivalDemonLordDiplomacyContacts||[])
      .map(value=>typeof value==="string"?value:String(value?.id||"")).filter(Boolean);
    const playerOwner=actingIntelOwnerRef(s),playerTraits=s.player?.nationalLeadership?.traits||{};
    const day=Math.max(1,Math.floor(Number(s.meta?.day)||1)),actions=[];
    const maxTradeActionsPerContact=4;
    for(const countryId of [...new Set(contacts)].slice(0,20)){
      const country=registry.countries?.[countryId],dc=d.countries?.[countryId];
      const leader=country&&(registry.governmentHeads?.[country.leaderId]||registry.adventurers?.[country.leaderId]);
      if(!country||!dc||!leader||["dead","retired","inactive"].includes(String(leader.status||"").toLowerCase()))continue;
      const relation=getDiplomacyRelation(s,diplomacyActorId(s),leader.id);
      const cooldowns=s.player.rivalIntelCooldowns&&typeof s.player.rivalIntelCooldowns==="object"?s.player.rivalIntelCooldowns:{};
      s.player.rivalIntelCooldowns=cooldowns;
      const countryCooldown=cooldowns[countryId]&&typeof cooldowns[countryId]==="object"?cooldowns[countryId]:{};
      const lastTrade=Math.max(0,Number(countryCooldown.tradeDay)||0);
      if(lastTrade===0||day-lastTrade>=RIVAL_INTEL_TRADE_COOLDOWN_DAYS){
        const countryOwner=intelOwnerRef("country",countryId);
        const directions=[
          {direction:"buy",seller:countryOwner,buyer:playerOwner,kind:"buy"},
          {direction:"sell",seller:playerOwner,buyer:countryOwner,kind:"sell"}
        ];
        let added=0;
        for(const direction of directions){
          for(const target of rivalIntelTargetsForOwner(s,direction.seller)){
            if(added>=maxTradeActionsPerContact)break;
            try{
              const bundle=intelBundleForOwner(s,direction.seller,target.targetType,target.targetId);
              if(intelOwnerAlreadyHasBundle(s,direction.buyer,target.targetType,target.targetId,bundle))continue;
              const price=calculateIntelTradePrice(s,direction.seller,target.targetType,target.targetId,bundle.dossier,bundle.reports,"gold");
              const currency=rivalIntelAffordableCurrency(s,direction.buyer,price.amount);
              if(!currency)continue;
              const targetProfile=intelTargetProfile(s,target.targetType,target.targetId);
              const kind=direction.kind;
              actions.push({id:"intel_trade",type:"rival_intel_trade",countryId,direction:direction.direction,
                targetType:target.targetType,targetId:target.targetId,targetName:targetProfile.name,currency,
                apCost:RIVAL_INTEL_TRADE_AP_COST,weight:rivalIntelPlaystyleWeight(s,kind,relation,playerTraits)*
                  (1+Math.min(1,price.amount/500)*.12),
                preferredFor:rivalIntelPreferredStyles(s,kind,playerTraits)});
              added++;
            }catch(error){}
          }
          if(added>=maxTradeActionsPerContact)break;
        }
      }
      const lastDeal=Math.max(0,Number(countryCooldown.dealDay)||0);
      if(lastDeal>0&&day-lastDeal<RIVAL_INTEL_DEAL_COOLDOWN_DAYS)continue;
      const activeTypes=new Set((d.treaties||[]).filter(t=>t.countryId===countryId&&t.status==="active").map(t=>t.type));
      const actorId=diplomacyActorId(s),pendingTypes=new Set((d.proposals||[]).filter(p=>p.countryId===countryId&&p.status==="pending").map(p=>p.type));
      const dealWeight=rivalIntelPlaystyleWeight(s,"deal",relation,playerTraits);
      if(!activeTypes.has("intelligence_sharing")&&!pendingTypes.has("intelligence_sharing")&&
        intelSharingRelationshipEligible(s,countryId)&&remainingAP>=8){
        actions.push({id:"diplomatic_intel_deal",type:"rival_intel_treaty",countryId,
          treatyType:"intelligence_sharing",apCost:8,weight:dealWeight*1.25,
          preferredFor:["intel_broker","general","mastermind"]});
      }
      if(!activeTypes.has("intelligence_supplier")&&!pendingTypes.has("intelligence_supplier")&&remainingAP>=8){
        const directions=[
          {supplierOwnerType:"country",supplier:intelOwnerRef("country",countryId)},
          {supplierOwnerType:"player",supplier:playerOwner}
        ];
        const acceptanceChance=diplomacyOfferChance(s,countryId,"intelligence_supplier");
        if(acceptanceChance>=25){
          for(const direction of directions){
            if(!rivalIntelOwnerHasSource(s,direction.supplier))continue;
            for(const currency of ["gold","silver","copper"]){
              try{
                intelSupplierTerms(s,countryId,{supplierOwnerType:direction.supplierOwnerType,currency});
                actions.push({id:"diplomatic_intel_deal",type:"rival_intel_treaty",countryId,
                  treatyType:"intelligence_supplier",supplierOwnerType:direction.supplierOwnerType,currency,
                  apCost:8,weight:dealWeight*(acceptanceChance/100)*
                    (direction.supplierOwnerType==="player"?1.05:1),
                  preferredFor:["intel_broker","general"]});
                break;
              }catch(error){}
            }
          }
        }
      }
    }
    return actions;
  }

  function getRivalDemonLordAvailableActions(s,options={}){
    if(!s?.player||!s?.dungeon)throw new Error("A valid rival Demon Lord state is required.");
    if(s.player.isRivalDemonLord)activateRivalAssignedDemonLordRace(s);
    const p=s.player,remaining=Math.max(0,Number(options.remainingAP??p.ap)||0),actions=[];
    if(remaining<=0)return actions;
    const floorId="floor-1",freePositions=rivalFreeDungeonPositions(s,floorId);
    const roomKeys=["wall","trap_corridor_horizontal","trap_corridor_vertical","barracks","armory","monster_den","chest","vault","prison_cell","chamber","breeding_chamber","corridor_horizontal","corridor_vertical","safe_room"];
    const roomCells=[...freePositions].sort((a,b)=>{
      const da=Math.abs(a.x-s.dungeon.floors[0].entrance.x)+Math.abs(a.y-s.dungeon.floors[0].entrance.y);
      const db=Math.abs(b.x-s.dungeon.floors[0].entrance.x)+Math.abs(b.y-s.dungeon.floors[0].entrance.y);
      return da-db||a.y-b.y||a.x-b.x;
    });
    for(const roomKey of roomKeys){
      const def=ROOM_CATALOG[roomKey];if(!def||def.ap>remaining||p.dpUsed+def.dp>p.dpCapacity)continue;
      const preference=rivalRoomAction(roomKey);let selectedPosition=null;
      for(const position of roomCells){
        if(canPlaceRoom(s,floorId,roomKey,position.x,position.y)){selectedPosition=position;break;}
      }
      if(selectedPosition)actions.push({id:preference.id,type:"place_room",roomKey,floorId,...selectedPosition,
        apCost:def.ap,weight:roomKey.startsWith("trap_corridor")||roomKey==="monster_den"?1.15:1,preferredFor:preference.preferredFor});
    }
    const rankOrder=["F","E","D","C","B","A","S"],creationIndex=Math.max(0,rankOrder.indexOf(String(p.stats?.Creation||"E").toUpperCase()));
    const race=normalizeDemonLordRace(p.race);
    const unitCandidates=Object.entries(UNIT_CATALOG).filter(([key,def])=>{
      if(!def||def.summonable===false||def.isBaseCharacterTemplate===true||Number(def.evolution||0)>0)return false;
      const cost=Number(def.ap)||0;if(cost<=0||cost>remaining)return false;
      if(rankOrder.indexOf(String(def.rank||"F").toUpperCase())>creationIndex)return false;
      const requirement=def.raceSummonRequirement??"always";
      if(requirement!=="always"){
        const allowed=(Array.isArray(requirement)?requirement:[requirement]).map(value=>normalizeDemonLordRace(value));
        if(!allowed.includes(race))return false;
      }
      return true;
    }).sort((a,b)=>(Number(a[1].ap)||0)-(Number(b[1].ap)||0)||a[0].localeCompare(b[0])).slice(0,24);
    for(const [key,def] of unitCandidates){
      const size=clamp(Number(def.size)||1,SIZE_RULES.min,SIZE_RULES.max),limit=maxStackForSize(size),cost=Number(def.ap)||0;
      const stack=s.units.find(unit=>unit.status==="active"&&unit.unitKey===key&&unit.floorId===floorId&&Number(unit.count)<limit);
      const position=stack?.position||freePositions[0];
      if(!position)continue;
      const currentCount=stack?Number(stack.count)||0:0;
      const count=Math.min(999,limit-currentCount,Math.floor(remaining/cost));
      if(count<1)continue;
      const preference=rivalUnitAction(def,count);
      actions.push({id:preference.id,type:"summon_unit",unitKey:key,count,position:{x:position.x,y:position.y},
        apCost:cost*count,weight:Math.max(.5,12/Math.max(1,cost)),preferredFor:preference.preferredFor});
    }
    for(const [key,recipe] of Object.entries(RECIPES||{})){
      const apCost=Number(recipe?.ap)||0;
      if(apCost<=0||apCost>remaining)continue;
      const kind=String(recipe?.kind||"").toLowerCase();
      if(["weapon","staff","armor"].includes(kind)){
        const slot=kind==="armor"?"cuirass":kind;
        const current=p.equipment?.[slot];
        const definition=window.GameItemCatalog?.get?.(key)||{};
        const currentRating=kind==="armor"
          ?Math.max(Number(current?.physicalRating)||0,Number(current?.magicRating)||0)
          :Number(current?.rating)||0;
        const newRating=kind==="armor"
          ?Math.max(Number(definition.physicalRating)||0,Number(definition.magicRating)||0)
          :Number(definition.rating)||0;
        if(!current||newRating>currentRating){
          let count=Math.min(1,Math.floor(remaining/apCost));
          for(const [material,amount] of Object.entries(recipe.materials||{}))
            count=Math.min(count,Math.floor((Number(s.inventory.materials?.[material])||0)/Number(amount||1)));
          if(count>0)actions.push({id:"equipment_crafting",type:"craft_and_equip",recipeKey:key,slot,count,apCost:apCost*count,
            weight:1.15,preferredFor:["crafter","zerger","general"]});
        }
      }else if(kind==="currency"&&Number(s.inventory.gold||0)<1000){
        let count=Math.min(10,Math.ceil((1000-Number(s.inventory.gold||0))/Math.max(1,Number(recipe.amount)||1)),Math.floor(remaining/apCost));
        for(const [material,amount] of Object.entries(recipe.materials||{}))
          count=Math.min(count,Math.floor((Number(s.inventory.materials?.[material])||0)/Number(amount||1)));
        if(count>0)actions.push({id:"resource_acquisition",type:"craft_currency",recipeKey:key,count,apCost:apCost*count,
          weight:1,preferredFor:["crafter","zerger","intel_broker","general"]});
      }
    }
    if(s.dungeon.floors.length<p.level&&remaining>=1000)
      actions.push({id:"dungeon_expansion",type:"add_floor",apCost:1000,weight:1.2,preferredFor:["general","mage","mastermind"]});
    for(const [key,def] of Object.entries(CONDITION_CATALOG)){
      if(!def?.approved||def.ap>remaining||s.dungeon.conditions.some(condition=>condition.key===key)||s.dungeon.conditions.length>=3)continue;
      if(p.dpUsed+def.dp>p.dpCapacity)continue;
      actions.push({id:"lair_defense",type:"add_condition",conditionKey:key,apCost:def.ap,weight:1,
        preferredFor:["fighter","head_on","general","mastermind"]});
    }
    const groundFloor=s.dungeon.floors.find(item=>item.id===floorId);
    if(groundFloor&&!groundFloor.lightingConfigured&&remaining>=100){
      const targetLightLevel=race==="vampiric"?3:4;
      actions.push({id:"stealth_deployment",type:"configure_lighting",floorId,level:targetLightLevel,
        apCost:100,weight:race==="vampiric"?1.5:1,preferredFor:["ambusher","mastermind","trickster"]});
    }
    actions.push(...getRivalDemonLordDiplomacyActions(s,remaining));
    const knownRaidTargetIds=Array.isArray(s.world?.rivalDemonLordKnownDungeonIds)?s.world.rivalDemonLordKnownDungeonIds.map(String):[];
    const needsRaidIntelligence=knownRaidTargetIds.length===0;
    const demonLordKnowledge=knowledgeRankIndex(p);
    if(demonLordKnowledge>=2||Math.max(1,Math.floor(Number(p.level)||1))>=3){
      const targets=Array.isArray(s.world?.rivalDemonLordIntelTargets)&&s.world.rivalDemonLordIntelTargets.length
        ?s.world.rivalDemonLordIntelTargets:[{targetType:"world",targetId:"world",targetName:"The wider world",knowledgeRank:"F",facts:[]}];
      const methods=[
        {method:"scouting",preferredFor:["general","intel_broker","mastermind"],weight:1},
        {method:"infiltration",preferredFor:["ambusher","trickster","mastermind","intel_broker"],weight:1.05},
        {method:"informant",preferredFor:["intel_broker","general"],weight:1.15}
      ];
      for(const vassal of s.vassals||[]){
        if(vassal?.status!=="loyal"||vassal.intelMissionId||Math.floor(Number(vassal.level)||1)<10)continue;
        if(!activeEquipment(vassal.equipment?.weapon||vassal.equipment?.Weapon)&&!activeEquipment(vassal.equipment?.staff||vassal.equipment?.Staff))continue;
        for(const target of targets.slice(0,24)){
          if(!target?.targetType||!["country","dungeon","guild","party","world"].includes(target.targetType)||!target.targetId)continue;
          const dossierType=target.targetType==="country"?"countries":target.targetType==="dungeon"?"dungeons":target.targetType==="party"?"parties":target.targetType==="guild"?"guilds":"countries";
          const prior=s.world?.intelligence?.demonLord?.dossiers?.[dossierType]?.[String(target.targetId)];
          const daysSince=Number(s.meta?.turn||1)-Number(prior?.lastUpdatedTurn||0);
          const novelty=!prior?.facts?.length?1.35:(daysSince>60?1.15:.8);
          for(const durationDays of [2,3,5]){
            const apCost=8+Math.floor(durationDays/2),zennyCost=25+durationDays*15,rationsRequired=durationDays*2;
            const rationsPurchaseCount=Math.max(0,rationsRequired-(Number(s.inventory.rations)||0));
            const totalGoldCost=zennyCost+rationsPurchaseCount*5;
            if(apCost>remaining||totalGoldCost>(Number(s.inventory.gold)||0)||rationsPurchaseCount>100)continue;
            for(const method of methods){
              actions.push({id:"intel_operation",type:"intel_operation",vassalId:vassal.id,targetType:target.targetType,
                targetId:String(target.targetId),targetName:String(target.targetName||target.name||target.targetId),
                targetSnapshot:clone(target),method:method.method,durationDays,apCost,zennyCost,rationsPurchaseCount,
                disguiseAsHuman:false,combatReady:true,
                weight:method.weight*novelty*(1+Math.max(0,knowledgeRankIndex(vassal)-knowledgeRankIndex({stats:{Knowledge:target.knowledgeRank||"F"}}))*.04),
                strategicObjective:needsRaidIntelligence?(target.targetType==="dungeon"?"discover_raid_targets":"gather_intelligence"):null,
                preferredFor:method.preferredFor});
            }
          }
        }
      }
    }
    const interrogationAPCost=Math.max(1,Math.ceil(Math.max(1,Number(p.apMax)||100)*.2));
    if(interrogationAPCost<=remaining){
      for(const prisoner of s.prisoners||[]){
        if(!prisoner||prisoner.interrogatedByDemonLord||prisoner.interrogationReportId)continue;
        actions.push({id:"prisoner_interrogation",type:"interrogate_prisoner",prisonerId:prisoner.id,
          apCost:interrogationAPCost,weight:1.1+knowledgeRankIndex(prisoner.character||prisoner.snapshot||prisoner)*.05,
          strategicObjective:needsRaidIntelligence?"gather_intelligence":null,
          preferredFor:["intel_broker","mastermind","general"]});
      }
    }
    return actions;
  }
  function executeRivalDemonLordAction(s,action){
    if(!s?.player||!action?.type)throw new Error("A rival Demon Lord and a valid action are required.");
    if(s.player.isRivalDemonLord)activateRivalAssignedDemonLordRace(s);
    const before=Math.max(0,Number(s.player.ap)||0);let result=null;
    if(action.type==="place_room")result=placeRoom(s,action.floorId||"floor-1",action.roomKey,action.x,action.y);
    else if(action.type==="summon_unit")result=summonUnit(s,action.unitKey,action.count,action.position);
    else if(action.type==="craft_item")result=craftItem(s,action.recipeKey,action.count);
    else if(action.type==="craft_currency")result=craftItem(s,action.recipeKey,action.count);
    else if(action.type==="craft_and_equip"){
      result=craftItem(s,action.recipeKey,action.count||1);
      const item=window.GameItemCatalog?.createInstance?.(action.recipeKey);
      if(!item)throw new Error("The crafted equipment definition could not be instantiated: "+action.recipeKey+".");
      equipGear(s.player,action.slot,item);
      const stored=(s.inventory.items||[]).find(entry=>String(entry.key||entry.catalogId||entry.id)===String(action.recipeKey)&&Number(entry.count)>0);
      if(stored){stored.count=Math.max(0,Number(stored.count)-1);if(!stored.count)s.inventory.items=s.inventory.items.filter(entry=>entry!==stored);}
    }
    else if(action.type==="add_floor")result=addFloor(s);
    else if(action.type==="add_condition")result=addCondition(s,action.conditionKey);
    else if(action.type==="configure_lighting")result=configureFloorLighting(s,action.floorId,action.level);
    else if(action.type==="intel_operation"){
      if(Number(action.rationsPurchaseCount)>0)buyTravelRations(s,Math.floor(Number(action.rationsPurchaseCount)));
      result=startDemonLordIntelOperation(s,{vassalId:action.vassalId,targetType:action.targetType,targetId:action.targetId,
        targetName:action.targetName,targetSnapshot:action.targetSnapshot,method:action.method,durationDays:action.durationDays,
        apCost:action.apCost,zennyCost:action.zennyCost,disguiseAsHuman:!!action.disguiseAsHuman,combatReady:action.combatReady!==false});
    }
    else if(action.type==="interrogate_prisoner")result=interrogatePrisoner(s,action.prisonerId,{apCost:action.apCost});
    else if(action.type==="rival_intel_trade"){
      const quote=applyDiplomacyAction(s,{type:"quote_intel_trade",countryId:action.countryId,direction:action.direction,
        targetType:action.targetType,targetId:action.targetId,currency:action.currency});
      result=applyDiplomacyAction(s,{type:"complete_intel_trade",countryId:action.countryId,quoteId:quote.quote.id});
      spendAP(s,Math.max(1,Math.floor(Number(action.apCost)||RIVAL_INTEL_TRADE_AP_COST)));
      s.player.rivalIntelCooldowns=s.player.rivalIntelCooldowns&&typeof s.player.rivalIntelCooldowns==="object"?s.player.rivalIntelCooldowns:{};
      const cooldown=s.player.rivalIntelCooldowns[String(action.countryId)]||(s.player.rivalIntelCooldowns[String(action.countryId)]={});
      cooldown.tradeDay=Number(s.meta?.day)||1;
    }
    else if(action.type==="rival_intel_treaty"){
      result=applyDiplomacyAction(s,{type:"propose_treaty",countryId:action.countryId,treatyType:action.treatyType,
        supplierOwnerType:action.supplierOwnerType,currency:action.currency});
      s.player.rivalIntelCooldowns=s.player.rivalIntelCooldowns&&typeof s.player.rivalIntelCooldowns==="object"?s.player.rivalIntelCooldowns:{};
      const cooldown=s.player.rivalIntelCooldowns[String(action.countryId)]||(s.player.rivalIntelCooldowns[String(action.countryId)]={});
      cooldown.dealDay=Number(s.meta?.day)||1;
    }
    else throw new Error("Unknown rival Demon Lord action type: "+action.type+".");
    const spent=before-(Number(s.player.ap)||0);
    if(spent<=0)throw new Error("A rival Demon Lord action did not consume AP.");
    return {success:true,apCost:spent,actionId:action.id,result};
  }
  const STEALTH_TIERS=Object.freeze(["none","camo_1","camo_2","cloaked_1","cloaked_2","invisible"]);
  const STEALTH_DETECTION_RANK=Object.freeze({camo_1:"D",camo_2:"C",cloaked_1:"B",cloaked_2:"A",invisible:"A"});
  const STEALTH_AMBUSH_FAILURE=Object.freeze([0,.5,.4,.3,.2,.1]);
  function stealthTierIndex(unit){const raw=unit?.stealthTier??unit?.stealthSkillTier??0;if(typeof raw==="number")return clamp(Math.floor(raw),0,5);const key=String(raw).toLowerCase().replace(/[ -]/g,"_");const index=STEALTH_TIERS.indexOf(key);return index>=0?index:0;}
  function stealthTierName(unit){return STEALTH_TIERS[stealthTierIndex(unit)]||"none";}
  function stealthRankIndex(target){const effective=stealthEffectiveTier(target);if(effective<=0)return 0;if(effective===5&&stealthTierIndex(target)===5)return Math.max(RANK_INDEX.A,RANK_INDEX[String(target?.rank??target?.overallRank??"A").toUpperCase()]??RANK_INDEX.A);const tier=STEALTH_TIERS[effective];return RANK_INDEX[STEALTH_DETECTION_RANK[tier]]??RANK_INDEX.D;}
  function stealthEffectiveTier(unit){const base=stealthTierIndex(unit);if(!unit?.stealthActive)return 0;const bonus=unit.stealthSource==="recon"||unit.orders==="recon"||unit.orders==="spy"?2:unit.stealthSource==="ambush"||unit.orders==="ambush"?1:0;return clamp(base+bonus,0,5);}
  function stealthAware(observer,target){if(!observer||!target)return false;const id=String(target.id||"demon-lord");return Array.isArray(observer.stealthAwareIds)&&observer.stealthAwareIds.includes(id);}
  function revealStealthTo(observer,target){if(!observer||!target)return false;const id=String(target.id||"demon-lord");observer.stealthAwareIds=Array.isArray(observer.stealthAwareIds)?observer.stealthAwareIds:[];if(!observer.stealthAwareIds.includes(id))observer.stealthAwareIds.push(id);return true;}function announceCombatStealth(s,b,attacker,target=null){
    if(!s||!b||!attacker?.id)return 0;
    const tier=stealthEffectiveTier(attacker);if(tier<=0)return 0;
    const attackerIsInvader=(b.enemies||[]).some(unit=>unit.id===attacker.id);
    const observers=(attackerIsInvader?[s.player,...(s.units||[])]:[...(b.enemies||[])]).filter(unit=>unit&&unit.id!==attacker.id&&unit.status!=="dead"&&unit.status!=="defeated");
    const attackerPosition=attacker===s.player?b.playerPosition:attacker.position;
    const amount=combatActionThreat("stealth",tier,0);let revealed=0;
    if(target?.id)revealStealthTo(target,attacker);
    for(const observer of observers){
      const observerPosition=observer===s.player?b.playerPosition:observer.position;
      const inSight=observer.id===target?.id||(observerPosition&&attackerPosition&&stealthLineOfSight(s,b,observerPosition,attackerPosition,3));
      if(!inSight)continue;
      stealthShareAwareness(observer,attacker,observers);
      recordCombatThreat(observer,attacker,amount,"stealth_reveal",Number(b.turn)||1);revealed++;
    }
    return revealed;
  }function revealStealthAttack(s,b,attacker,target){return announceCombatStealth(s,b,attacker,target);}
  function handleStealthAttack(s,b,attacker,target) {
    if(stealthEffectiveTier(attacker)<=0)return false;
    const source=String(attacker?.stealthSource||"").toLowerCase();
    const ambush=source==="ambush"||source==="ambush_stance"||source==="recon_ambush";
    if(!ambush)return false;
    revealStealthAttack(s,b,attacker,target);
    attacker.stealthActive=false;attacker.stealthSource=null;attacker.stealthEffectiveTier=0;
    attacker.stealthExitPenalty=true;
    if(attacker.id==="player"&&!b.infiniteBP)b.bp=Math.floor((b.bp||0)/2);
    if(attacker.orders==="ambush")attacker.orders="wait";
    return true;
  }
  function stealthTargetHidden(observer,target){return stealthEffectiveTier(target)>0&&!stealthAware(observer,target);}
  function stealthCanDetect(observer,target){if(stealthEffectiveTier(target)<=0)return true;const overallRank=RANK_INDEX[String(observer?.rank??observer?.overallRank??"F").toUpperCase()]??0;if(overallRank<RANK_INDEX.D)return false;const required=stealthRankIndex(target),manaRank=Math.max(RANK_INDEX[combatStatRank(observer,"mana")]??0,RANK_INDEX[combatStatRank(observer,"magic")]??0),bodyRank=RANK_INDEX[combatStatRank(observer,"body")]??0;return Math.max(manaRank,bodyRank)>=required;}
  function stealthLineOfSight(s,b,from,to,maxRange=5){if(!from||!to)return false;const dx=to.x-from.x,dy=to.y-from.y,dist=Math.max(Math.abs(dx),Math.abs(dy));if(dist>Math.min(maxRange,visibilityRangeAt(s,from,b.floorId)))return false;const rooms=(s.dungeon?.rooms||[]).filter(r=>r.floorId===b.floorId);for(let i=1;i<dist;i++){const x=Math.round(from.x+dx*i/dist),y=Math.round(from.y+dy*i/dist);if(rooms.some(r=>r.x===x&&r.y===y&&(r.blocking||r.template==="wall")))return false;}return true;}
  function stealthDetectionChance(s,position){const level=lightLevelAt(s,position);return level<=2?1:level>=5?10:5;}
  function stealthShareAwareness(observer,target,observers){revealStealthTo(observer,target);const role=String(observer.role||"").toLowerCase(),behaviors=observer.behaviors||[];if(["mage","healer","support","buffer","debuffer","control"].includes(role)||behaviors.some(v=>["healer","buffer","debuffer","control","detection","scout"].includes(v))){for(const ally of observers||[])if(ally.id!==observer.id)revealStealthTo(ally,target);}}
  function detectStealthForObserver(s,b,observer,target,observers=[]){if(stealthEffectiveTier(target)<=0||stealthAware(observer,target)||!stealthCanDetect(observer,target))return false;if(!stealthLineOfSight(s,b,observer.position,target.position,5))return false;if(observer.stealthDetectionTurn!==b.turn){observer.stealthDetectionTurn=b.turn;observer.stealthDetectionRolls={};}observer.stealthDetectionRolls=observer.stealthDetectionRolls||{};const rollKey=String(target.id||"demon-lord");if(observer.stealthDetectionRolls[rollKey])return false;observer.stealthDetectionRolls[rollKey]=true;const chance=stealthDetectionChance(s,target.position),count=Math.max(1,Number(observer.count)||1),combined=100*(1-Math.pow(1-chance/100,count));if(Math.random()*100>=combined)return false;stealthShareAwareness(observer,target,observers);const revealThreat=combatActionThreat("stealth",stealthEffectiveTier(target),0);for(const known of [observer,...(observers||[]).filter(member=>stealthAware(member,target))])recordCombatThreat(known,target,revealThreat,"stealth_detected",Number(b.turn)||1);if(target.stealthSource==="ambush"||target.orders==="ambush"){target.orders="wait";target.stealthSource=null;target.stealthActive=stealthTierIndex(target)>0;target.ambushDetected=true;}b.log?.unshift(observer.name+" detected "+(target.name||"a hidden enemy")+".");return true;}
  function setUnitOrder(s,id,order){
    const normalized=order,allowed=["wait","guard","chase","ambush","recon","spy"];
    if(!allowed.includes(normalized))throw new Error("Invalid unit order.");
    let u=id==="demon-lord"?s.player:(s.units.find(x=>x.id===id)||(s.combat?.enemies||[]).find(x=>x.id===id));
    if(!u)throw new Error("Unit stack not found.");
    const isStoredUnit=()=>((s.units||[]).some(x=>x.id===u.id));
    if(isStoredUnit()){
      if(!u.vassal){u.stackRootId=u.stackRootId||u.id;u.stackGroupId=u.stackGroupId||u.stackRootId;u.stackTrust=clamp(Number(u.stackTrust??getRelationship(s,u.id,"player").trust),0,100);}
      const trust=u.vassal?getRelationship(s,u.id,"player").trust:u.stackTrust,refusalChance=trust<10?.75:trust<25?.45:trust<40?.2:0;
      if(Math.random()<refusalChance){if(s.combat?.active)s.combat.log.unshift(u.name+" disobeyed the Demon Lord order (shared stack Trust "+Math.round(trust)+").");else addEvent(s,"unit",u.name+" disobeyed the Demon Lord order because of shared stack Trust.");return clone(u);}
    }
    if(normalized==="spy"&&isStoredUnit()&&!u.vassal){
      const parent=u,homePosition={...(u.position||s.combat?.playerPosition||{x:0,y:0})},homeGroupId=u.stackGroupId||u.stackRootId||u.id;
      if(Number(u.count)>1){
        const detached=splitUnitStack(s,u.id,1);
        u=s.units.find(x=>x.id===detached.id)||detached;
      }
      u.stackRootId=u.id;u.stackGroupId=u.id;u.stackOrders="spy";u.stackGoal=null;
      u.spyMission={state:"scouting",homeStackId:parent.id,homeGroupId,homePosition,startedTurn:Number(s.combat?.turn)||0,reports:[]};
    }
    if(u===s.player&&s.combat?.active)u.position={...s.combat.playerPosition};
    if(normalized==="ambush"||normalized==="recon"||normalized==="spy"){
      const base=stealthTierIndex(u),bonus=normalized==="ambush"?1:2,effective=clamp(base+bonus,1,5),failure=s.combat?.active&&normalized==="ambush"?STEALTH_AMBUSH_FAILURE[Math.max(1,base)]:0;
      if(failure&&Math.random()<failure){u.orders="wait";u.stealthActive=false;u.stealthSource=null;s.combat.log.unshift(u.name+" failed to enter Ambush stance.");return clone(u);}
      u.stealthActive=true;u.stealthSource=normalized==="spy"?"recon":normalized;u.stealthWasActive=true;u.ambushDetected=false;u.stealthEffectiveTier=effective;u.cannotAttackUntilStanceEnds=normalized==="recon"||normalized==="spy";
      if(s.combat?.active){if(s.player&&s.combat?.active)s.player.position={...s.combat.playerPosition};const observers=[...(s.combat.enemies||[]),...(s.units||[]),s.player].filter(v=>v&&v.id!==u.id&&v.position);for(const observer of observers)if(stealthLineOfSight(s,s.combat,observer.position,u.position,3))revealStealthTo(observer,u);}
    }else{
      if(u.stealthActive&&s.combat?.active)announceCombatStealth(s,s.combat,u,null);
      if(u.stealthActive&&s.combat?.active&&!u.ambushDetected)s.combat.log.unshift(u.name+" left stealth.");
      if(u.stealthActive&&u.stealthWasActive&&!u.ambushDetected){u.stealthExitPenalty=true;if(u===s.player&&s.combat?.active&&!s.combat.infiniteBP)s.combat.bp=Math.floor((s.combat.bp||0)/2);}
      u.stealthActive=false;u.stealthSource=null;u.stealthEffectiveTier=0;u.cannotAttackUntilStanceEnds=false;u.stealthWasActive=false;
    }
    u.orders=normalized;
    if(isStoredUnit()&&!u.vassal){
      if(normalized==="spy"){
        u.stackOrders="spy";
        u.orders="spy";
      }else{
        u.stackOrders=normalized;
        const groupId=u.stackGroupId||u.stackRootId||u.id;
        for(const member of s.units||[])if(!member.vassal&&(member.stackGroupId||member.id)===groupId){member.orders=normalized;member.stackOrders=normalized;member.stackGoal=member.stackGoal??u.stackGoal??null;}
        for(const v of s.vassals||[])if(v.stackGroupId===groupId||v.stackUnitId===u.id){v.orders=normalized;const proxy=s.units.find(x=>x.vassalId===v.id);if(proxy){proxy.orders=normalized;proxy.stackOrders=normalized;proxy.stackGoal=u.stackGoal??null;}}
      }
    }else if(u.vassal){
      const v=s.vassals.find(x=>x.id===u.vassalId),groupId=v?.stackGroupId;
      if(normalized==="spy"){if(v)v.orders="spy";}
      else if(v?.stackUnitId&&v.leadsStack&&groupId){for(const member of s.units||[])if(!member.vassal&&(member.stackGroupId||member.id)===groupId){member.orders=normalized;member.stackOrders=normalized;}for(const member of s.vassals||[])if(member.stackGroupId===groupId){member.orders=normalized;const proxy=s.units.find(x=>x.vassalId===member.id);if(proxy)proxy.orders=normalized;}}
      else if(v?.stackUnitId){const stack=s.units.find(x=>!x.vassal&&x.id===v.stackUnitId)||s.units.find(x=>!x.vassal&&(x.stackGroupId||x.id)===groupId),inherited=stack?.stackOrders||stack?.orders||"guard";u.orders=inherited;v.orders=inherited;}
    }
    return clone(u);
  }
  function setCombatStealth(s,unitId,tier="none"){
    const b=s.combat;if(!b?.active)throw new Error("Stealth can only be changed during combat.");
    const unit=unitId==="demon-lord"?s.player:(s.units||[]).find(u=>u.id===unitId)||(b.enemies||[]).find(u=>u.id===unitId);
    if(!unit)throw new Error("Combat unit not found.");
    const key=typeof tier==="number"?clamp(Math.floor(tier),0,5):STEALTH_TIERS.indexOf(String(tier).toLowerCase().replace(/[ -]/g,"_"));
    if(key<0)throw new Error("Choose a valid stealth tier.");
    const unitRank=RANK_INDEX[String(unit.rank??unit.overallRank??"F").toUpperCase()]??0;if(key>0&&unitRank<RANK_INDEX.D)throw new Error("Stealth skills and spells require D rank or higher.");if(key===5&&unitRank<RANK_INDEX.A)throw new Error("Invisible requires A rank or higher.");
    if(key===0){
      if(unit.stealthActive)announceCombatStealth(s,b,unit,null);
      if(unit.stealthActive&&!unit.ambushDetected){unit.stealthExitPenalty=true;if(unitId==="demon-lord")b.bp=Math.floor((b.bp||0)/2);}
      unit.stealthActive=false;unit.stealthSource=null;unit.stealthEffectiveTier=0;unit.cannotAttackUntilStanceEnds=false;unit.stealthWasActive=false;return clone(unit);
    }
    unit.stealthTier=key;unit.stealthActive=true;unit.stealthSource="skill";unit.stealthEffectiveTier=key;unit.stealthWasActive=true;unit.ambushDetected=false;
    if(s.player)s.player.position={...b.playerPosition};const observers=[...(b.enemies||[]),...(s.units||[]),s.player].filter(v=>v&&v.id!==unit.id&&v.position);
    for(const observer of observers)if(stealthLineOfSight(s,b,observer.position,unit.position,3))revealStealthTo(observer,unit);
    return clone(unit);
  }
  function setUnitFormation(s,id,formation) {
    const allowed=["frontline","midline","backline","flanker","backstab"];
    if(!allowed.includes(formation))throw new Error("Invalid stack formation.");
    const u=s.units.find(x=>x.id===id&&x.status==="active");if(!u)throw new Error("Active unit stack not found.");
    u.formation=formation;return clone(u);
  }
  const CARDINALS=Object.freeze({N:{x:0,y:-1,arrow:"↑"},E:{x:1,y:0,arrow:"→"},S:{x:0,y:1,arrow:"↓"},W:{x:-1,y:0,arrow:"←"}});
  function cardinalFacing(from,to) {
    const dx=(to?.x||0)-(from?.x||0),dy=(to?.y||0)-(from?.y||0);
    return Math.abs(dx)>Math.abs(dy)?(dx>=0?"E":"W"):(dy>=0?"S":"N");
  }
  function formationKind(unit) {
    const b=unit?.behaviors||[];
    if(["frontline","midline","backline","flanker","backstab"].includes(unit?.formation))return unit.formation;
    if(b.includes("backstab"))return "backstab";
    if(b.includes("flanker"))return "flanker";
    if(b.includes("frontline")||b.includes("head_on"))return "frontline";
    if(b.includes("midline"))return "midline";
    if(b.includes("backline"))return "backline";
    const profile=unit?.playstyle?.formation||{};
    const preferred=Object.entries(profile).sort((a,c)=>(Number(c[1])||0)-(Number(a[1])||0))[0];
    if(preferred&&Number(preferred[1])>=58)return preferred[0];
    if(unit?.role==="tank"||unit?.role==="melee")return "frontline";
    if(unit?.role==="ranged"||unit?.role==="mage"||unit?.role==="healer")return "backline";
    return "midline";
  }
  function attackFace(target,attackerPosition) {
    const face=CARDINALS[target?.facing]||CARDINALS.N,dx=(attackerPosition?.x||0)-(target?.position?.x||0),dy=(attackerPosition?.y||0)-(target?.position?.y||0);
    const front=dx*face.x+dy*face.y,side=dx*(-face.y)+dy*face.x;
    return front>0?"front":front<0&&side===0?"backstab":"flank";
  }
  function isBehindFacing(position,facing,targetPosition) {
    const face=CARDINALS[facing]||CARDINALS.N,dx=targetPosition.x-position.x,dy=targetPosition.y-position.y;
    return dx*face.x+dy*face.y<0&&dx*(-face.y)+dy*face.x===0;
  }
  function facingForDirection(direction) {
    return ({up:"N",forward:"N",down:"S",back:"S",left:"W",right:"E"})[direction]||"N";
  }
  const RANK_INDEX=Object.freeze({F:0,E:1,D:2,C:3,B:4,A:5,S:6,"S+":7,SS:8,SSR:9,SSS:10});

  const TRAP_DETECTION_RANK_CHANCES=Object.freeze({F:10,E:20,D:30,C:45,B:65,A:75,S:90,"S+":93,SS:95,SSR:97,SSS:99});
  const TRAP_STEALTH_SPECIALIST_BONUS=15,TRAP_SCOUT_BONUS=10,TRAP_DETECTION_CAP=99;
  function trapDetectionBonus(unit={}){
    const classIdentity=[unit.className,unit.class_name,unit.characterClass,unit.character_class,unit.class,unit.role,unit.combatClassName]
      .filter(Boolean).join(" ").toLowerCase().replace(/[^a-z0-9]+/g," ");
    const classSpecialist=/\b(rogue|assassin|thief|ninja|shadow|stalker|infiltrator|spy)\b/.test(classIdentity);
    const classScout=/\b(scout|ranger|pathfinder)\b/.test(classIdentity);
    if(classSpecialist)return TRAP_STEALTH_SPECIALIST_BONUS;
    const identity=[unit.unitKey,unit.creatureDefinitionId,unit.id,unit.name,unit.species,unit.race,unit.raceFamily,unit.description]
      .filter(Boolean).join(" ").toLowerCase().replace(/[^a-z0-9]+/g," ");
    const definition=creatureDefinitionById(unit.unitKey||unit.creatureDefinitionId||unit.id)||null;
    const catalogProfile=unit.playstyle||definition?.playstyle||{};
    const tactical=catalogProfile.tactical||catalogProfile.party_leadership||{};
    const stealth=Number(tactical.stealth_preference??tactical.stealthPreference??0);
    const ambush=Number(tactical.ambush_preference??tactical.ambushPreference??0);
    const skills=[...(Array.isArray(unit.skillList)?unit.skillList:[]),...(Array.isArray(unit.skills)?unit.skills:[]),
      ...(Array.isArray(unit.selectedSkills)?unit.selectedSkills:[]),...(Array.isArray(definition?.skillList)?definition.skillList:[])]
      .map(skill=>typeof skill==="string"?skill:(skill?.name||skill?.id||"")).join(" ").toLowerCase();
    const catalogStealthy=stealth>=55&&ambush>=55;
    const identityStealthy=/\b(imp|rat|bat|goblin|kobold|dark elf|assassin|rogue|thief|ninja|shadow|stalker|infiltrator|spy)\b/.test(identity);
    const skillStealthy=/\b(stealth|shadow|sneak|skulk|fade|mist form|night flight|ambush|backstab|burrow|conceal|concealed|smoke|invisible|vanish|stalker|quickstep|quick step|cloak|hide|bat swarm|elusive)\b/.test(skills);
    if(catalogStealthy||identityStealthy||skillStealthy)return TRAP_STEALTH_SPECIALIST_BONUS;
    return classScout||/\b(scout|ranger|pathfinder)\b/.test(identity)||/\bscout\b/.test(skills)?TRAP_SCOUT_BONUS:0;
  }
  function trapDetectionChance(unit={}){
    const rank=String(unit.rank||unit.overallRank||unit.classRank||"F").toUpperCase().trim();
    const base=TRAP_DETECTION_RANK_CHANCES[rank]??TRAP_DETECTION_RANK_CHANCES.F;
    return Math.min(TRAP_DETECTION_CAP,base+trapDetectionBonus(unit));
  }
  function isActiveDungeonTrap(room){
    if(!room||room.destroyed||room.disabled||room.trapActive===false)return false;
    const template=String(room.template||"").toLowerCase();
    return /^trap_/.test(template)||String(room.kind||"").toLowerCase()==="trap";
  }
  function orthogonallyAdjacent(a,b){
    return !!a&&!!b&&Math.abs(Number(a.x)-Number(b.x))+Math.abs(Number(a.y)-Number(b.y))===1;
  }
  function activeDungeonTrapAt(s,floorId,position){
    return (s.dungeon?.rooms||[]).find(room=>room.floorId===floorId&&isActiveDungeonTrap(room)&&room.x===position?.x&&room.y===position?.y)||null;
  }
  function ensurePlayerTrapKnowledge(s){
    if(!s.dungeon||typeof s.dungeon!=="object")s.dungeon={};
    s.dungeon.trapKnowledge=s.dungeon.trapKnowledge&&typeof s.dungeon.trapKnowledge==="object"?s.dungeon.trapKnowledge:{};
    const record=s.dungeon.trapKnowledge.player&&typeof s.dungeon.trapKnowledge.player==="object"?s.dungeon.trapKnowledge.player:{};
    record.knownTrapIds=Array.isArray(record.knownTrapIds)?record.knownTrapIds:[];
    record.triggeredTrapIds=Array.isArray(record.triggeredTrapIds)?record.triggeredTrapIds:[];
    s.dungeon.trapKnowledge.player=record;
    return record;
  }
  function ensureInvaderTrapKnowledge(s,b,unit){
    if(!b.partyState||typeof b.partyState!=="object")b.partyState={};
    if(!b.partyState.partyLeaderStates||typeof b.partyState.partyLeaderStates!=="object")b.partyState.partyLeaderStates={};
    const partyId=String(unit?.partyId||"legacy-deployment");
    const states=b.partyState.partyLeaderStates;
    const state=states[partyId]&&typeof states[partyId]==="object"?states[partyId]:(states[partyId]={partyId,memberIds:[],knownTrapIds:[],trapDisarmAction:null});
    state.knownTrapIds=Array.isArray(state.knownTrapIds)?state.knownTrapIds:[];
    state.triggeredTrapIds=Array.isArray(state.triggeredTrapIds)?state.triggeredTrapIds:[];
    state.memberIds=Array.isArray(state.memberIds)?state.memberIds:[];
    const persistent=s.world?.order?.namedAdventurers?.parties?.[partyId];
    for(const item of persistent?.knownTraps||[]){
      const id=typeof item==="string"?item:item?.id;
      if(id&&!state.knownTrapIds.includes(id))state.knownTrapIds.push(id);
    }
    return state;
  }
  function trapKnowledgeForUnit(s,b,unit){
    if(b?.enemies?.some(member=>member.id===unit?.id))return ensureInvaderTrapKnowledge(s,b,unit);
    return ensurePlayerTrapKnowledge(s);
  }
  function partyKnowsTrap(s,b,unit,trapId){
    return trapKnowledgeForUnit(s,b,unit).knownTrapIds.includes(trapId);
  }
  function persistInvaderTrapKnowledge(s,b,unit,room){
    const partyId=String(unit?.partyId||"legacy-deployment");
    const persistent=s.world?.order?.namedAdventurers?.parties?.[partyId];
    if(!persistent)return;
    persistent.knownTraps=Array.isArray(persistent.knownTraps)?persistent.knownTraps:[];
    if(!persistent.knownTraps.some(item=>(typeof item==="string"?item:item?.id)===room.id)){
      persistent.knownTraps.push({id:room.id,name:room.name,x:room.x,y:room.y,floorId:room.floorId,template:room.template,knownTurn:s.meta?.turn||1});
    }
  }
  function rememberTrapForUnit(s,b,unit,room,{triggered=false,reason="detected"}={}){
    const record=trapKnowledgeForUnit(s,b,unit);
    if(!record.knownTrapIds.includes(room.id))record.knownTrapIds.push(room.id);
    if(triggered&&!record.triggeredTrapIds.includes(room.id))record.triggeredTrapIds.push(room.id);
    if(b?.enemies?.some(member=>member.id===unit?.id)){
      const party=b.partyState;
      party.trapsAttempted=Array.isArray(party.trapsAttempted)?party.trapsAttempted:[];
      party.trapsTriggered=Array.isArray(party.trapsTriggered)?party.trapsTriggered:[];
      party.knownTraps=Array.isArray(party.knownTraps)?party.knownTraps:[];
      if(!party.trapsAttempted.includes(room.id))party.trapsAttempted.push(room.id);
      if(triggered&&!party.trapsTriggered.includes(room.id))party.trapsTriggered.push(room.id);
      if(!party.knownTraps.some(item=>item?.id===room.id))party.knownTraps.push({id:room.id,name:room.name,x:room.x,y:room.y,floorId:room.floorId,template:room.template,triggered,knownTurn:b.turn});
      persistInvaderTrapKnowledge(s,b,unit,room);
    }else{
      const knowledge=ensurePlayerTrapKnowledge(s);
      if(triggered&&!knowledge.triggeredTrapIds.includes(room.id))knowledge.triggeredTrapIds.push(room.id);
    }
    return record;
  }
  function detectAdjacentDungeonTraps(s,b,members,record,turnKey,options={}){
    const observers=(members||[]).filter(unit=>unit&&unit.position&&unit.status!=="dead"&&unit.status!=="defeated"&&Number(unit.hp??1)>0);
    if(!observers.length)return [];
    record.knownTrapIds=Array.isArray(record.knownTrapIds)?record.knownTrapIds:[];
    const floorId=options.floorId||b?.floorId||observers[0].floorId||"floor-1";
    const discovered=[];
    const traps=(s.dungeon?.rooms||[]).filter(room=>room.floorId===floorId&&isActiveDungeonTrap(room));
    for(const trap of traps){
      if(record.knownTrapIds.includes(trap.id))continue;
      const eligible=observers.filter(unit=>(unit.floorId===undefined||unit.floorId===floorId)&&orthogonallyAdjacent(unit.position,trap));
      if(!eligible.length)continue;
      let detectedBy=null;
      for(const observer of eligible){
        observer.trapDetectionChecks=observer.trapDetectionChecks&&typeof observer.trapDetectionChecks==="object"?observer.trapDetectionChecks:{};
        if(observer.trapDetectionChecks[trap.id]===turnKey)continue;
        observer.trapDetectionChecks[trap.id]=turnKey;
        const chance=trapDetectionChance(observer),count=Math.max(1,Math.floor(Number(observer.count)||1));
        for(let individual=0;individual<count;individual++){
          if(Math.random()*100<chance&&!detectedBy)detectedBy=observer;
        }
      }
      if(detectedBy){
        rememberTrapForUnit(s,b,detectedBy,trap,{reason:"detected"});
        discovered.push({trap,detectedBy,partyId:detectedBy.partyId||null});
        options.onDetected?.(trap,detectedBy);
        if(b?.log)b.log.unshift(detectedBy.name+" detected a dungeon trap in "+trap.name+" at ("+(trap.x+1)+", "+(trap.y+1)+"). The party knows its location.");
        else addEvent(s,"dungeon",detectedBy.name+" detected a dungeon trap at ("+(trap.x+1)+", "+(trap.y+1)+").");
      }
    }
    return discovered;
  }
  function awardDungeonTrapKillXP(s,b,unit,trap,killedIndividuals,options={}){
    const killed=Math.max(0,Math.floor(Number(killedIndividuals)||0));
    if(!killed)return {awarded:false,xp:0,kills:0};
    const ownerId=String(trap?.ownerDemonLordId||b?.dungeonOwnerDemonLordId||"");
    const ownerReference=options.trapOwner||b?.trapOwner||trap?.ownerDemonLord||null;
    const owner=ownerId
      ?(String(s.player?.id||"player")===ownerId?s.player:ownerReference&&String(ownerReference.id||"")===ownerId?ownerReference:null)
      :s.player;
    if(!owner)return {awarded:false,pending:true,ownerId,xp:0,kills:killed};
    const individualMax=Math.max(1,Number(unit?.unitMaxHp)||Number(unit?.maxHp)||Number(unit?.hp)||1);
    const victim={...clone(unit),count:1,totalSize:Math.max(.1,Number(unit?.size)||Number(unit?.unitSize)||1),hp:0,maxHp:individualMax,unitMaxHp:individualMax};
    delete victim.individualHp;
    const xpPerKill=Math.max(0,Number(calculateKillXP(victim))||0);
    const totalXP=xpPerKill*killed;
    const award=awardDemonLordXPToOwner(s,owner,totalXP,"trap kill: "+(unit?.name||"enemy")+" ×"+killed);
    return {...award,ownerId:String(owner.id||ownerId||""),xp:totalXP,xpPerKill,kills:killed};
  }
  function triggerDungeonTrap(s,b,unit,trap,options={}){
    if(!isActiveDungeonTrap(trap)||(!options.simultaneous&&partyKnowsTrap(s,b,unit,trap.id)))return {triggered:false,failed:0,damage:0};
    const count=Math.max(1,Math.floor(Number(unit.count)||1));
    const totalMax=Math.max(1,Number(unit.maxHp)||Number(unit.hp)||1);
    const individualMax=Math.max(1,Number(unit.unitMaxHp)||totalMax/count);
    const evasion=clamp(Number(combatAttributes(unit).evasion)||1,1,100);
    const failedMembers=[];
    for(let individual=0;individual<count;individual++)failedMembers.push(Math.random()*100>=evasion);
    const failed=failedMembers.filter(Boolean).length;
    const perCreatureDamage=Math.max(1,Math.ceil(individualMax*.33));
    let damage=failed*perCreatureDamage,killedIndividuals=0;
    if(count>1){
      const memberHp=individualStackHp({...unit,count});
      for(let individual=0;individual<Math.min(count,memberHp.length);individual++){
        if(!failedMembers[individual])continue;
        const previousHp=Math.max(0,Number(memberHp[individual])||0);
        memberHp[individual]=Math.max(0,previousHp-perCreatureDamage);
        if(previousHp>0&&memberHp[individual]===0)killedIndividuals++;
      }
      unit.individualHp=memberHp.filter(value=>value>0);
      unit.count=unit.individualHp.length;
      unit.hp=unit.individualHp.reduce((sum,value)=>sum+value,0);
      unit.maxHp=Math.floor(individualMax*unit.count);
      normalizeUnitStack(unit);
      damage=failed*perCreatureDamage;
    }else{
      const previousHp=Math.max(0,Number(unit.hp)||0);
      unit.hp=Math.max(0,previousHp-damage);
      if(previousHp>0&&unit.hp===0)killedIndividuals=1;
    }
    rememberTrapForUnit(s,b,unit,trap,{triggered:true,reason:"triggered"});
    let defeated=false,trapOwnerAward=null;
    const isEnemy=b?.enemies?.some(member=>member.id===unit.id);
    if(isEnemy){
      if(killedIndividuals>0){
        unit.killedByTrap=true;
        b.partyState.enemyKills=(Number(b.partyState.enemyKills)||0)+killedIndividuals;
        s.player.kills.players=(s.player.kills.players||0)+killedIndividuals;
        trapOwnerAward=awardDungeonTrapKillXP(s,b,unit,trap,killedIndividuals,options);
      }
      if(unit.hp<=0){unit.status="defeated";unit.icon="💀";unit.killedByTrap=true;defeated=true;}
    }else if(unit===s.player){
      if(unit.hp<=0){unit.status="dead";unit.killedByTrap=true;defeated=true;}
    }else if(Number(unit.count)>0){
      normalizeUnitStack(unit);
      if(unit.hp<=0){unit.status="defeated";unit.killedByTrap=true;defeated=true;}
    }
    const message=failed
      ?unit.name+" triggered "+trap.name+": "+failed+" of "+count+" individual(s) failed their evasion rolls and took "+perCreatureDamage+" damage each ("+damage+" total, 33% max HP per failed roll)."
      :unit.name+" triggered "+trap.name+" but every individual evaded it.";
    if(b?.log)b.log.unshift(message);else addEvent(s,"dungeon",message);
    if(defeated&&b?.log)b.log.unshift(unit.name+" was defeated by the dungeon trap.");
    return {triggered:true,failed,damage,defeated,killedIndividuals,trapOwnerAward,trapOwnerXP:trapOwnerAward?.xp||0};
  }
  function convertDungeonTrapToCorridor(s,trap){
    if(!isActiveDungeonTrap(trap))throw new Error("That trap is no longer active.");
    const horizontal=trap.orientation==="horizontal"||String(trap.template).endsWith("_horizontal");
    const template=horizontal?"corridor_horizontal":"corridor_vertical";
    const definition=ROOM_CATALOG[template];
    trap.template=template;trap.name=definition.name;trap.orientation=definition.orientation;
    trap.kind=definition.kind;trap.hostile=definition.hostile;trap.blocking=!!definition.blocking;
    trap.dp=definition.dp;trap.apCost=definition.apCost??definition.ap??0;trap.trapActive=false;trap.disarmed=true;
    const f=s.dungeon?.floors?.find(value=>value.id===trap.floorId);
    const cell=f?.cells?.find(value=>value.x===trap.x&&value.y===trap.y);
    if(cell)cell.room=trap.id;
    return trap;
  }
  function activeTrapEntryStatus(s,b,unit,from,to){
    const trap=activeDungeonTrapAt(s,b?.floorId||unit.floorId||"floor-1",to);
    if(!trap)return {allowed:true,trap:null};
    if(partyKnowsTrap(s,b,unit,trap.id))return {allowed:false,trap,known:true};
    const result=triggerDungeonTrap(s,b,unit,trap);
    return {allowed:true,trap,triggered:result.triggered,result};
  }
  function isInvaderTrapDisarmLocked(s,b,unit){
    if(!b?.active||!b.enemies?.some(member=>member.id===unit?.id))return false;
    const state=ensureInvaderTrapKnowledge(s,b,unit);
    return !!state.trapDisarmAction||Number(state.trapPauseTurn)===Number(b.turn);
  }
  function isPlayerTrapDisarmLocked(b,actorId){
    return !!b?.trapDisarmActions?.[String(actorId)];
  }
  function processCombatTrapAwareness(s,b,allies,enemies){
    if(!b?.active)return {detected:0,disarmed:0};
    b.trapDisarmActions=b.trapDisarmActions&&typeof b.trapDisarmActions==="object"?b.trapDisarmActions:{};
    let detected=0,disarmed=0;
    const resolveAction=(action,actor,partyState=null)=>{
      const trap=(s.dungeon?.rooms||[]).find(room=>room.id===action.trapId&&room.floorId===b.floorId);
      if(!trap||!isActiveDungeonTrap(trap)){return {complete:true,cancelled:true};}
      if(!actor||actor.status==="dead"||actor.status==="defeated"||Number(actor.hp)<=0)return {complete:true,cancelled:true};
      const position=actor===s.player?b.playerPosition:actor.position;
      if(!orthogonallyAdjacent(position,trap))return {complete:true,cancelled:true};
      if(actor===s.player)b.bp=0;else actor.turnBP=0;
      if(partyState)partyState.trapPauseTurn=b.turn;
      convertDungeonTrapToCorridor(s,trap);
      b.log.unshift(actor.name+" spent the second full combat turn disarming "+trap.name+". The trap was converted into a normal corridor.");
      return {complete:true,disarmed:true};
    };
    for(const [actorId,action] of Object.entries(b.trapDisarmActions)){
      if(Number(b.turn)<=Number(action.startedTurn))continue;
      const actor=actorId==="player"||actorId===s.player.id?s.player:(s.units||[]).find(unit=>unit.id===actorId);
      const result=resolveAction(action,actor,null);
      if(result.complete){delete b.trapDisarmActions[actorId];if(result.disarmed)disarmed++;else b.log.unshift("The trap-disarming attempt was interrupted before the trap could be reached.");}
    }
    const playerObservers=[s.player,...(allies||[])].filter(unit=>unit&&unit.position&&unit.status!=="dead"&&unit.status!=="defeated");
    detectAdjacentDungeonTraps(s,b,playerObservers,ensurePlayerTrapKnowledge(s),"combat:"+String(b.turn),{floorId:b.floorId});
    const byParty=new Map();
    for(const enemy of enemies||[]){if(!enemy.position||enemy.status!=="active"||Number(enemy.hp)<=0)continue;const id=String(enemy.partyId||"legacy-deployment");if(!byParty.has(id))byParty.set(id,[]);byParty.get(id).push(enemy);}
    for(const [partyId,members] of byParty){
      const state=ensureInvaderTrapKnowledge(s,b,members[0]);
      state.knownTrapIds=Array.isArray(state.knownTrapIds)?state.knownTrapIds:[];
      state.memberIds=members.map(member=>member.id);
      if(state.trapDisarmAction){
        const action=state.trapDisarmAction;
        if(Number(b.turn)>Number(action.startedTurn)){
          const actor=members.find(member=>member.id===action.actorId);
          const result=resolveAction(action,actor,state);
          state.trapDisarmAction=null;
          state.trapPauseTurn=b.turn;
          if(result.disarmed)disarmed++;
          else b.log.unshift((actor?.name||"The party")+" could not complete its trap-disarming attempt.");
        }else{
          const actor=members.find(member=>member.id===action.actorId);
          if(actor)actor.turnBP=0;
          state.trapPauseTurn=b.turn;
        }
        continue;
      }
      const results=detectAdjacentDungeonTraps(s,b,members,state,"combat:"+String(b.turn),{floorId:b.floorId});
      detected+=results.length;
      const newlyDetected=results[0]||null;
      const selectedTrap=newlyDetected?.trap||(s.dungeon?.rooms||[]).find(room=>room.floorId===b.floorId&&isActiveDungeonTrap(room)&&state.knownTrapIds.includes(room.id)&&members.some(member=>orthogonallyAdjacent(member.position,room)));
      if(!selectedTrap)continue;
      const actor=newlyDetected?.detectedBy||members.filter(member=>orthogonallyAdjacent(member.position,selectedTrap)).sort((a,z)=>(Number(z.turnBP)||0)-(Number(a.turnBP)||0))[0];
      if(!actor)continue;
      state.trapDisarmAction={trapId:selectedTrap.id,actorId:actor.id,startedTurn:b.turn};
      state.trapPauseTurn=b.turn;
      actor.turnBP=0;
      b.log.unshift(actor.name+" began disarming the trap. The party is holding position for two full combat turns.");
    }
    return {detected,disarmed};
  }
  function disarmTrap(s,actorId,trapRoomId){
    const b=s.combat;if(!b?.active)throw new Error("Trap disarming requires an active combat turn.");
    const trap=(s.dungeon?.rooms||[]).find(room=>room.id===String(trapRoomId)&&room.floorId===b.floorId);
    if(!isActiveDungeonTrap(trap))throw new Error("Choose an active trap on this combat floor.");
    const known=ensurePlayerTrapKnowledge(s);
    if(!known.knownTrapIds.includes(trap.id))throw new Error("Your party must discover the trap before attempting to disarm it.");
    const actorKey=String(actorId||"");
    const actor=actorKey==="player"||actorKey==="demon-lord"||actorKey===String(s.player.id) ? s.player : (s.units||[]).find(unit=>unit.id===actorKey&&unit.status==="active"&&unit.hp>0&&unit.floorId===b.floorId);
    if(!actor)throw new Error("Choose an active member of your defending party.");
    const position=actor===s.player?b.playerPosition:actor.position;
    if(!orthogonallyAdjacent(position,trap))throw new Error("The disarming character must stand one tile away from the known trap.");
    const actorIdKey=String(actor===s.player?"player":actor.id);
    if(b.trapDisarmActions?.[actorIdKey])throw new Error("That character is already disarming a trap.");
    const otherActions=Object.values(b.trapDisarmActions||{}).some(action=>action.trapId===trap.id);
    const enemyActions=Object.values(b.partyState?.partyLeaderStates||{}).some(state=>state.trapDisarmAction?.trapId===trap.id);
    if(otherActions||enemyActions)throw new Error("Someone is already working to disarm that trap.");
    const available=actor===s.player?Number(b.bp)||0:Number(actor.turnBP??movementProfile(actor).bp)||0;
    if(available<=0)throw new Error("The disarming character has no Battle Points remaining this turn.");
    if(actor===s.player)b.bp=0;else actor.turnBP=0;
    b.trapDisarmActions=b.trapDisarmActions||{};
    b.trapDisarmActions[actorIdKey]={actorId:actorIdKey,trapId:trap.id,startedTurn:b.turn,side:"defender"};
    b.log.unshift(actor.name+" began disarming "+trap.name+" and spent all remaining BP for this combat turn. The process requires one more full combat turn.");
    return {actorId:actorIdKey,trapId:trap.id,startedTurn:b.turn,remainingTurns:1,bpSpent:available};
  }

  const RACE_SPEED=Object.freeze({human:10,slime:5,rat:30,bat:45,wolf:25,goblin:12,kobold:18,orc:8,dark_elf:14,dragon:6,fairy:28,vampire:12,fallen_angel:16});
  const PROJECTILE_PROFILES=Object.freeze({
    melee:{speed:20,tracking:25},
    ranged:{speed:100,tracking:10},
    magic:{speed:60,tracking:85}
  });
  const rankFactor=rank=>1+((RANK_INDEX[String(rank||"E").toUpperCase()]??1)-1)*.12;
  const statKey=stat=>String(stat).toLowerCase();
  function combatStatRank(unit,stat) {
    const key=statKey(stat),cap=key[0].toUpperCase()+key.slice(1),stats=unit?.stats||{},ranks=unit?.statRanks||{};
    // Demon Lord base ranks live in player.stats; generic statRanks can be stale on older saves.
    if(unit?.id==="player"){
      const canonical=canonicalDemonLordStat(key)||cap;
      if(unit.raceChosen)return canonicalDemonLordStat(key)?effectiveDemonLordStatRank(unit,canonical):"E";
      const playerRank=String((typeof stats[canonical]==="string"?stats[canonical]:null)??(typeof stats[cap]==="string"?stats[cap]:null)??ranks[canonical]??ranks[cap]??ranks[key]??"E").toUpperCase();
      return playerRank==="SS"?"S":playerRank;
    }
    const raw=String(ranks[cap]??ranks[key]??unit?.[key+"StatRank"]??unit?.[key+"Rank"]??stats[cap+"Rank"]??(typeof stats[cap]==="string"?stats[cap]:null)??"E").toUpperCase();
    return raw==="SS"?"S":raw;
  }
  function combatStatPoints(unit,stat) {
    const key=statKey(stat),cap=key[0].toUpperCase()+key.slice(1);
    const canonical=unit?.id==="player"?canonicalDemonLordStat(key):null;
    const requested=canonical||cap,requestedKey=requested.toLowerCase();
    const pools=[unit?.statPoints,unit?.statInvestment,unit?.allocatedStats,unit?.attributes,unit?.stats];
    for(const pool of pools){
      const value=pool?.[requested]??pool?.[requestedKey]??pool?.[cap]??pool?.[key];
      if(Number.isFinite(Number(value))&&value!=="")return Math.max(0,Number(value));
    }
    const aliases={body:["bodySPLevel","bodySP","bodyLevel"],power:["bodySPLevel","bodySP","bodyLevel"],magic:["magicSPLevel","magicSP","magicLevel"],mana:["magicSPLevel","magicSP","magicLevel"]};
    for(const field of aliases[key]||[])if(Number.isFinite(Number(unit?.[field])))return Math.max(0,Number(unit[field]));
    return 0;
  }
  const CHARACTER_STAT_NAMES=Object.freeze(["Magic","Mana","Body","Power","Knowledge"]);
  const CHARACTER_STAT_RANKS=Object.freeze(["F","E","D","C","B","A","S"]);
  const CHARACTER_STAT_ADVANCE_COST=Object.freeze({F:1,E:2,D:5,C:10,B:50,A:100});
  const CHARACTER_STAT_RANK_MULTIPLIER=Object.freeze({F:.75,E:1,D:1.25,C:1.6,B:2.1,A:2.8,S:3.8});
  const characterRankMultiplier=rank=>CHARACTER_STAT_RANK_MULTIPLIER[rank]??(["S+","SS","SSR"].includes(String(rank).toUpperCase())?CHARACTER_STAT_RANK_MULTIPLIER.S:rankFactor(rank));
  function ensureCharacterStats(character){
    if(!character||typeof character!=="object")throw new Error("A character is required.");
    character.statRanks=character.statRanks&&typeof character.statRanks==="object"?character.statRanks:{};
    character.statInvestment=character.statInvestment&&typeof character.statInvestment==="object"?character.statInvestment:{};
    character.statProgress=character.statProgress&&typeof character.statProgress==="object"?character.statProgress:{};
    const fallback=CHARACTER_STAT_RANKS.includes(String(character.rank||"").toUpperCase())?String(character.rank).toUpperCase():"E";
    for(const stat of CHARACTER_STAT_NAMES){
      const rank=String(character.statRanks[stat]||character.stats?.[stat]||fallback).toUpperCase();
      character.statRanks[stat]=CHARACTER_STAT_RANKS.includes(rank)?rank:"E";
      character.statInvestment[stat]=Math.max(0,Number(character.statInvestment[stat])||0);
      character.statProgress[stat]=Math.max(0,Number(character.statProgress[stat])||0);
    }
    character.sp=Math.max(0,Number(character.sp)||0);return character;
  }
  function characterStatRank(character,stat){
    ensureCharacterStats(character);const key=CHARACTER_STAT_NAMES.find(x=>x.toLowerCase()===String(stat).toLowerCase());
    if(!key)throw new Error("Unknown character stat: "+stat);return character.statRanks[key];
  }
  function calculateCharacterOverallRank(character){
    ensureCharacterStats(character);
    const ranks=CHARACTER_STAT_NAMES.map(stat=>CHARACTER_STAT_RANKS.indexOf(character.statRanks[stat])).sort((a,b)=>b-a);
    const sCount=ranks.filter(rank=>rank===6).length;
    if(sCount>=5)return "SSR";if(sCount>=4)return "SS";if(sCount>=3)return "S+";
    return CHARACTER_STAT_RANKS[ranks[1]??0]||"F";
  }
  function syncCharacterOverallRank(character){const rank=calculateCharacterOverallRank(character);character.rank=rank;character.overallRank=rank;return rank;}
  function investCharacterStat(character,stat,amount=1){
    ensureCharacterStats(character);const key=CHARACTER_STAT_NAMES.find(x=>x.toLowerCase()===String(stat).toLowerCase()),points=Math.floor(Number(amount));
    if(!key)throw new Error("Unknown character stat: "+stat);
    if(!Number.isInteger(points)||points<1)throw new Error("SP investment must be a positive whole number.");
    if(character.sp<points)throw new Error("Not enough SP. "+points+" required; have "+character.sp+".");
    character.sp-=points;character.statProgress[key]+=points;character.statInvestment[key]=character.statProgress[key];
    const advancements=[];let rank=character.statRanks[key];
    while(rank!=="S"){
      const cost=CHARACTER_STAT_ADVANCE_COST[rank];if(!cost||character.statProgress[key]<cost)break;
      character.statProgress[key]-=cost;const next=CHARACTER_STAT_RANKS[CHARACTER_STAT_RANKS.indexOf(rank)+1];
      advancements.push({from:rank,to:next,cost});rank=next;character.statRanks[key]=rank;character.statInvestment[key]=0;
    }
    const overallRank=syncCharacterOverallRank(character);
    return {stat:key,spent:points,remainingSP:character.sp,investment:character.statInvestment[key],statProgress:character.statProgress[key],statRank:rank,advancements,overallRank};
  }
  function characterStatPriority(character){
    const identity=String(character?.className||character?.class||character?.role||character?.classProgression?.currentClassId||"").toLowerCase();
    if(/mage|magic|wizard|sorcer|warlock|spell/.test(identity))return ["Magic","Mana","Knowledge","Power","Body"];
    if(/healer|priest|cleric/.test(identity))return ["Magic","Knowledge","Mana","Body","Power"];
    if(/support|buffer|debuffer|leader|scholar/.test(identity))return ["Knowledge","Magic","Mana","Body","Power"];
    if(/tank|guardian|defender|warrior/.test(identity))return ["Body","Power","Knowledge","Mana","Magic"];
    if(/rogue|assassin|ranger|archer|scout|fighter/.test(identity))return ["Power","Body","Knowledge","Mana","Magic"];
    return ["Power","Body","Knowledge","Magic","Mana"];
  }
  function autoInvestCharacterSP(character,amount=1,{stack=false}={}){
    ensureCharacterStats(character);const points=Math.min(character.sp,Math.max(0,Math.floor(Number(amount)||0))),invested=[];
    for(let i=0;i<points;i++){
      const eligible=CHARACTER_STAT_NAMES.filter(name=>String(character.statRanks[name]||"F").toUpperCase()!=="S");
      if(!eligible.length)break;
      const stat=stack
        ?eligible.slice().sort((a,b)=>combatStatValue(character,b,10).value-combatStatValue(character,a,10).value||CHARACTER_STAT_NAMES.indexOf(a)-CHARACTER_STAT_NAMES.indexOf(b))[0]
        :characterStatPriority(character).find(name=>eligible.includes(name));
      if(!stat)break;
      const result=investCharacterStat(character,stat,1);invested.push({stat,advancements:result.advancements});
    }
    return {spent:invested.length,remainingSP:character.sp,invested,overallRank:syncCharacterOverallRank(character)};
  }
  function creatureStatRanksForDefinition(def){
    const rank=String(def?.rank||"E").toUpperCase();
    const requiredS=clamp(Math.floor(Number(def?.evolutionSStatCount)||0),0,CHARACTER_STAT_NAMES.length);
    const fallbackRank=CHARACTER_STAT_RANKS.includes(rank)?rank:"A";
    return Object.fromEntries(CHARACTER_STAT_NAMES.map((stat,index)=>[stat,index<requiredS?"S":requiredS>0?"A":fallbackRank]));
  }
  function ensureCreatureEvolutionState(character,def=UNIT_CATALOG[character?.unitKey]){
    if(!character||!def||!Number.isInteger(def.evolution))return null;
    const legacyEvolution=character.evolution;
    if(!Number.isInteger(character.evolution)){
      if(legacyEvolution&&typeof legacyEvolution==="object"&&Array.isArray(legacyEvolution.unlockedMilestones)){
        character.evolutionMilestones=[...new Set([...(character.evolutionMilestones||[]),...legacyEvolution.unlockedMilestones])].sort((a,b)=>a-b);
        const legacySBase=Number(def.evolution)===0&&String(def.rank).toUpperCase()==="S";
        const hadFallbackAllS=CHARACTER_STAT_NAMES.every(stat=>String(character.statRanks?.[stat]||"").toUpperCase()==="S");
        if(legacySBase&&hadFallbackAllS)character.statRanks=creatureStatRanksForDefinition(def);
      }
      character.evolution=def.evolution;
    }
    character.evolutionRootId=def.evolutionRootId||character.evolutionRootId||def.id;
    character.evolvesFrom=def.evolvesFrom??null;
    character.evolvesTo=def.evolvesTo??null;
    character.statRanks=character.statRanks&&typeof character.statRanks==="object"?character.statRanks:{};
    const defaults=creatureStatRanksForDefinition(def);
    for(const stat of CHARACTER_STAT_NAMES){
      const current=String(character.statRanks[stat]||"").toUpperCase();
      character.statRanks[stat]=CHARACTER_STAT_RANKS.includes(current)?current:defaults[stat];
    }
    character.statInvestment=character.statInvestment&&typeof character.statInvestment==="object"?character.statInvestment:{};
    character.statProgress=character.statProgress&&typeof character.statProgress==="object"?character.statProgress:{};
    return def;
  }
  function creaturePassiveModifiers(unit){
    const out={damageMultiplier:1,physicalDamageMultiplier:1,magicDamageMultiplier:1,elementalDamageMultiplier:1,damageReduction:0,accuracy:0,evasion:0,healingMultiplier:1,healingReceivedMultiplier:1,staminaCostMultiplier:1,manaCostMultiplier:1,statusResistance:0};
    const applied=new Set();
    const apply=skill=>{
      if(!skill?.id||applied.has(skill.id))return;applied.add(skill.id);
      const m=skill.modifiers||{};
      for(const key of ["damageMultiplier","physicalDamageMultiplier","magicDamageMultiplier","elementalDamageMultiplier","healingMultiplier","healingReceivedMultiplier"]){const bonus=Number(m[key])||0;if(bonus)out[key]*=Math.max(0.1,1+bonus);}
      for(const key of ["staminaCostMultiplier","manaCostMultiplier"]){const bonus=Number(m[key])||0;if(bonus)out[key]*=Math.max(0.2,1+bonus);}
      for(const key of ["damageReduction","accuracy","evasion","statusResistance"])out[key]+=Number(m[key])||0;
    };
    if(unit?.creatureSkillPools){
      const ids=new Set(unit.unlockedPassiveSkillIds||[]);
      for(const skill of unit.skillPools?.passive||[])if(ids.has(skill.id))apply(skill);
    }
    const progression=unit?.classProgression;
    const classId=progression?.currentClassId||unit?.classId;
    const roster=classId&&window.GameSkillCatalogue?.classes?.[classId];
    if(roster&&Array.isArray(roster.passive)){
      const ids=new Set(progression?.unlockedPassives||[]);
      for(const skill of roster.passive)if(ids.has(skill.id))apply(skill);
    }
    out.damageReduction=clamp(out.damageReduction,0,0.7);out.accuracy=clamp(out.accuracy,-25,20);out.evasion=clamp(out.evasion,0,25);out.statusResistance=clamp(out.statusResistance,0,0.7);
    return out;
  }
  function creaturePassiveDamageMultiplier(unit,category="melee"){
    const m=creaturePassiveModifiers(unit);let value=m.damageMultiplier;
    if(category==="magic"||category==="control"||category==="debuff")value*=m.magicDamageMultiplier;
    else if(category==="melee"||category==="ranged")value*=m.physicalDamageMultiplier;
    if(unit?.attackElement||unit?.elementalAffinity)value*=m.elementalDamageMultiplier;
    return value;
  }
  function applyCreatureVeterancySkillReplacements(character,rootDefinition=null){
    if(!character?.creatureSkillPools||!Array.isArray(character.unlockedActiveSkillIds))return [];
    const currentDef=UNIT_CATALOG[character.unitKey];
    if(!currentDef)return [];
    const rootId=currentDef.evolutionRootId||currentDef.id;
    const rootDef=rootDefinition||UNIT_CATALOG[rootId];
    const pools=rootDef?.skillPools?.veteran;
    if(!pools)return [];
    const veteranSkills=(Array.isArray(pools)?pools:Object.values(pools).flat()).filter(skill=>skill?.id&&skill?.sourceSkillId);
    const veteranById=new Map(veteranSkills.map(skill=>[skill.id,skill]));
    const sourceIds=character.unlockedActiveSkillIds.map(id=>veteranById.get(id)?.sourceSkillId||id);
    const stars=Math.max(0,Math.floor(Number(character.veterancyRecord?.stars??character.veterancyStars)||0));
    const level=Math.max(1,Math.floor(Number(character.level)||1));
    const evolutionStage=Number.isInteger(currentDef.evolution)?currentDef.evolution:Math.max(0,Math.floor(Number(character.evolution)||0));
    const definitions=[
      {tier:1,key:"tier1",starsRequired:3,minimumLevel:40,requiredEvolution:0},
      {tier:2,key:"tier2",starsRequired:6,minimumLevel:40,requiredEvolution:1},
      {tier:3,key:"tier3",starsRequired:10,minimumLevel:60,requiredEvolution:2}
    ];
    const equipped=[];
    for(const tier of definitions){
      if(stars<tier.starsRequired||level<tier.minimumLevel||evolutionStage<tier.requiredEvolution)continue;
      const bySource=new Map(veteranSkills.filter(skill=>Number(skill.veterancyTier)===tier.tier).map(skill=>[skill.sourceSkillId,skill]));
      for(let index=0;index<sourceIds.length;index++){
        const upgrade=bySource.get(sourceIds[index]);
        if(!upgrade)continue;
        sourceIds[index]=upgrade.id;
        equipped.push({tier:tier.tier,sourceSkillId:upgrade.sourceSkillId,skillId:upgrade.id});
      }
    }
    character.unlockedActiveSkillIds=sourceIds;
    character.skillPools={...(character.skillPools||{}),veteran:clone(veteranSkills)};
    character.veterancySkillState={
      equippedSkillIds:equipped.map(item=>item.skillId),
      tiers:definitions.map(tier=>({
        tier:tier.tier,
        ready:stars>=tier.starsRequired&&level>=tier.minimumLevel&&evolutionStage>=tier.requiredEvolution,
        equipped:equipped.filter(item=>item.tier===tier.tier).length
      }))
    };
    return equipped;
  }
  function ensureCreatureSkillState(character,def=UNIT_CATALOG[character?.unitKey]){
    if(!character||!def||!def.creatureSkillPools)return null;
    delete character.resourcePersonality;
    const rootId=def.evolutionRootId||def.id;
    const rootDef=UNIT_CATALOG[rootId];
    if(!rootDef?.skillPools)throw new Error("Missing base creature skill pools for "+rootId);
    const stage=clamp(Math.floor(Number(def.evolution)||0),0,3);
    const rootPassive=rootDef.skillPools.passive||[];
    const rootActive=rootDef.skillPools.active||[];
    const rootUltimate=rootDef.skillPools.ultimate||[];
    if(rootPassive.length!==10||rootActive.length!==10||!rootUltimate.length){
      throw new Error("Creature "+rootId+" must have ten base passive and active choices and an ultimate pool.");
    }
    const stageDefs=[rootDef,...[1,2,3].map(n=>UNIT_CATALOG[rootId+"_evo"+n])];
    const activePools=stageDefs.map((form,index)=>index<=stage&&index<=2?form?.skillPools?.active||[]:[]);
    const allowedActiveIds=new Set(activePools.flat().map(skill=>skill.id));
    const rootPassiveIds=new Set(rootPassive.map(skill=>skill.id));
    const rootUltimateIds=new Set(rootUltimate.map(skill=>skill.id));
    const veteranSkillList=Array.isArray(rootDef.skillPools.veteran)?rootDef.skillPools.veteran:Object.values(rootDef.skillPools.veteran||{}).flat();
    const veteranSkillById=new Map(veteranSkillList.filter(skill=>skill?.id).map(skill=>[skill.id,skill]));
    const basePrefix=rootId+"_evo";
    const normalizeLegacyId=value=>{
      if(typeof value!=="string")return null;
      const veteranSource=veteranSkillById.get(value)?.sourceSkillId;
      if(veteranSource)return veteranSource;
      if(allowedActiveIds.has(value)||rootPassiveIds.has(value)||rootUltimateIds.has(value))return value;
      if(value.startsWith(basePrefix)){
        const match=value.slice(basePrefix.length).match(/^[123]_(passive|active|ultimate)_(\d+)$/);
        if(match){
          const mapped=rootId+"_"+match[1]+"_"+match[2];
          if(match[1]==="active"&&rootActive.some(skill=>skill.id===mapped))return mapped;
          if(match[1]==="passive"&&rootPassiveIds.has(mapped))return mapped;
          if(match[1]==="ultimate"&&rootUltimateIds.has(mapped))return mapped;
        }
      }
      return null;
    };
    const unique=value=>[...new Set((Array.isArray(value)?value:[]).map(normalizeLegacyId).filter(Boolean))];
    let active=unique(character.unlockedActiveSkillIds).filter(id=>allowedActiveIds.has(id));
    let passive=unique(character.unlockedPassiveSkillIds).filter(id=>rootPassiveIds.has(id));
    character.unlockedUltimateSkillIds=unique(character.unlockedUltimateSkillIds).filter(id=>rootUltimateIds.has(id));

    const addFromPool=(selected,pool,targetCount)=>{
      const availableIds=new Set(pool.map(skill=>skill.id));
      const owned=selected.filter(id=>availableIds.has(id));
      const additions=chooseCreatureSkillIds({skillPools:{active:pool}},"active",Math.max(0,targetCount-owned.length),selected);
      return [...selected,...additions];
    };
    active=addFromPool(active,rootActive,4);
    for(let formStage=1;formStage<=Math.min(stage,2);formStage++){
      const pool=activePools[formStage];
      active=addFromPool(active,pool,2);
    }
    const passiveTarget=Math.min(3,stage+1);
    passive=addFromPool(passive,rootPassive,passiveTarget);

    character.unlockedActiveSkillIds=active;
    character.unlockedPassiveSkillIds=passive;
    character.skillPools={
      passive:clone(rootPassive),
      active:clone(activePools.flat()),
      ultimate:clone(rootUltimate),
      veteran:clone(veteranSkillList)
    };
    character.playstyle=clone(def.playstyle||character.playstyle||{});
    character.personality=def.personality||character.personality||"brave";
    delete character.resourcePersonality;
    character.personalityProfileVersion=Number(def.personalityProfileVersion)||1;
    character.creatureSkillPools=true;
    character.evolution=stage;
    character.evolutionRootId=rootId;
    if(stage===3&&Number(character.level)>=100){
      unlockCreatureUltimate(character);
    }else{
      character.unlockedUltimateSkillIds=[];
      delete character.selectedUltimateSkillId;
    }
    applyCreatureVeterancySkillReplacements(character,rootDef);
    return {
      active:character.unlockedActiveSkillIds.slice(),
      passive:character.unlockedPassiveSkillIds.slice(),
      ultimate:character.unlockedUltimateSkillIds.slice()
    };
  }
  function applyCreatureEvolutionStatRanks(character,def){
    const requiredS=clamp(Math.floor(Number(def?.evolutionSStatCount)||0),0,CHARACTER_STAT_NAMES.length);
    const targetRank=String(def?.rank||"E").toUpperCase();
    const targetRankIndex=CHARACTER_STAT_RANKS.indexOf(targetRank);
    for(let index=0;index<CHARACTER_STAT_NAMES.length;index++){
      const stat=CHARACTER_STAT_NAMES[index],current=String(character.statRanks?.[stat]||"E").toUpperCase();
      const currentIndex=CHARACTER_STAT_RANKS.indexOf(current);
      if(index<requiredS){
        character.statRanks[stat]="S";
      }else if(requiredS>0){
        if(currentIndex<CHARACTER_STAT_RANKS.indexOf("A"))character.statRanks[stat]="A";
      }else if(targetRankIndex>=0&&currentIndex<targetRankIndex){
        character.statRanks[stat]=targetRank;
      }
    }
  }
  function advanceCreatureEvolution(character,options={}){
    const currentDef=UNIT_CATALOG[character?.unitKey];
    const deferRaidProfile=options.deferRaidProfile??character?.deferRaidProfile===true;
    if(!currentDef||!Number.isInteger(currentDef.evolution))return [];
    ensureCreatureEvolutionState(character,currentDef);
    const rootId=currentDef.evolutionRootId||currentDef.id;
    const level=Math.max(1,Math.floor(Number(character.level)||1));
    const targetStage=level>=100?3:level>=60?2:level>=30?1:0;
    const currentStage=Math.max(0,Math.min(3,Math.floor(Number(currentDef.evolution)||0)));
    if(targetStage<=currentStage)return [];
    const evolvedForms=[];
    for(let stage=currentStage+1;stage<=targetStage;stage++){
      const nextId=`${rootId}_evo${stage}`;
      const nextDef=UNIT_CATALOG[nextId];
      if(!nextDef)break;
      const previousDef=UNIT_CATALOG[character.unitKey]||currentDef;
      const oldMaxHp=Math.max(1,Number(character.maxHp)||Number(character.unitMaxHp)*Math.max(1,Number(character.count)||1)||Number(previousDef.hp)||1);
      const hpRatio=clamp((Number(character.hp)||0)/oldMaxHp,0,1);
      const count=Math.max(1,Math.floor(Number(character.count)||1));
      const oldIndividualHp=Array.isArray(character.individualHp)?individualStackHp({...character,count}):null;
      character.unitKey=nextDef.id;
      character.veterancyBaseName=nextDef.name;
      character.name=nextDef.name;
      character.rank=nextDef.rank;
      character.overallRank=nextDef.rank;
      character.baseXP=Number(nextDef.baseXP)||character.baseXP||10;
      character.role=nextDef.role||character.role;
      character.elementalAffinity=nextDef.elementalAffinity||character.elementalAffinity;
      character.attackElement=nextDef.attackElement||nextDef.elementalAffinity||character.attackElement||null;
      if(!deferRaidProfile){
        character.classPersonality=normalizePlaystyle(nextDef.playstyle||character.classPersonality||character.playstyle||{});
        character.playstyle=clone(nextDef.playstyle||character.playstyle||{});
        character.personality=nextDef.personality||character.personality||"brave";
        delete character.resourcePersonality;
        character.personalityProfileVersion=Number(nextDef.personalityProfileVersion)||1;
      }
      character.icon=nextDef.icon||character.icon||"◆";
      character.damage=Number(nextDef.damage)||0;
      character.size=clamp(Number(nextDef.size)||Number(character.size)||1,SIZE_RULES.min,SIZE_RULES.max);
      character.totalSize=stackSizeFor(character);
      character.maxStack=maxStackForSize(character.size);
      character.poise=character.totalSize*10;
      character.baseStats=clone(nextDef.baseStats||{});
      character.evolution=stage;
      character.evolutionRootId=rootId;
      character.evolvesFrom=nextDef.evolvesFrom??previousDef.id;
      character.evolvesTo=nextDef.evolvesTo??null;
      if(!deferRaidProfile){
        character.creatureSkillPools=!!nextDef.creatureSkillPools;
        if(Array.isArray(nextDef.skills))character.skills=clone(nextDef.skills);
      }else{
        character.creatureSkillPools=false;
        character.raidProfilePending=true;
        character.skillPools={};
        character.unlockedPassiveSkillIds=[];
        character.unlockedActiveSkillIds=[];
        character.unlockedUltimateSkillIds=[];
      }
      for(const field of ["physicalResistance","magicalResistance","magicAttackMultiplier","lifestealPercent"]){
        if(nextDef[field]!==undefined)character[field]=nextDef[field];
        else delete character[field];
      }
      if(Array.isArray(nextDef.attackEffects))character.attackEffects=clone(nextDef.attackEffects);
      else delete character.attackEffects;
      if(Array.isArray(nextDef.racialCombatTraits))character.racialCombatTraits=[...nextDef.racialCombatTraits];
      else delete character.racialCombatTraits;

      const nextUnitMaxHp=Math.max(1,Number(nextDef.hp)||Number(character.unitMaxHp)||1);
      const nextBaseMaxHp=nextUnitMaxHp*count;
      character.unitMaxHp=nextUnitMaxHp;
      character.baseMaxHp=nextBaseMaxHp;
      character.maxHp=Math.max(1,Math.floor(nextBaseMaxHp*(1-woundTotals(character).healthPct)));
      character.hp=hpRatio>0?Math.min(character.maxHp,Math.max(1,Math.round(character.maxHp*hpRatio))):0;
      if(oldIndividualHp){
        const oldMaxPerUnit=Math.max(1,oldMaxHp/count),newMaxPerUnit=Math.max(0,character.maxHp/count);
        const evolvedMembers=oldIndividualHp.map(value=>Math.max(0,Math.min(newMaxPerUnit,(Number(value)||0)/oldMaxPerUnit*newMaxPerUnit))).filter(value=>value>0);
        character.individualHp=evolvedMembers;
        character.count=evolvedMembers.length;
        character.baseMaxHp=nextUnitMaxHp*character.count;
        character.maxHp=Math.max(0,Math.floor(character.baseMaxHp*(1-woundTotals(character).healthPct)));
        character.hp=evolvedMembers.reduce((sum,value)=>sum+value,0);
      }
      character.statRanks=character.statRanks&&typeof character.statRanks==="object"?character.statRanks:{};
      applyCreatureEvolutionStatRanks(character,nextDef);
      const calculatedRank=calculateCharacterOverallRank(character);
      character.rank=calculatedRank;
      character.overallRank=calculatedRank;
      if(!deferRaidProfile)ensureCreatureSkillState(character,nextDef);
      character.evolutionHistory=Array.isArray(character.evolutionHistory)?character.evolutionHistory:[];
      const milestoneLevel=stage===1?30:stage===2?60:100;
      const historyEntry={from:previousDef.id,to:nextDef.id,stage,level:milestoneLevel};
      character.evolutionHistory.push(historyEntry);
      evolvedForms.push(historyEntry);
    }
    if(evolvedForms.length&&!deferRaidProfile)applyVeterancyState(character);
    return evolvedForms;
  }
  function recordEvolutionMilestones(character){
    const creatureDef=UNIT_CATALOG[character?.unitKey];
    if(creatureDef&&Number.isInteger(creatureDef.evolution)){
      ensureCreatureEvolutionState(character,creatureDef);
      character.evolutionMilestones=Array.isArray(character.evolutionMilestones)?character.evolutionMilestones:[];
      for(const level of [30,60,100])if(Number(character.level)>=level&&!character.evolutionMilestones.includes(level))character.evolutionMilestones.push(level);
      character.evolutionMilestones.sort((a,b)=>a-b);
      return character.evolutionMilestones.slice();
    }
    character.evolution=character.evolution&&typeof character.evolution==="object"?character.evolution:{};
    character.evolution.unlockedMilestones=Array.isArray(character.evolution.unlockedMilestones)?character.evolution.unlockedMilestones:[];
    for(const level of [30,60,100])if(Number(character.level)>=level&&!character.evolution.unlockedMilestones.includes(level))character.evolution.unlockedMilestones.push(level);
    character.evolution.unlockedMilestones.sort((a,b)=>a-b);return character.evolution.unlockedMilestones.slice();
  }
  function levelUpCharacter(character,{stack=false,type=""}={}){
    const existingCreatureDef=UNIT_CATALOG[character?.unitKey];
    if(existingCreatureDef&&Number.isInteger(existingCreatureDef.evolution))ensureCreatureEvolutionState(character,existingCreatureDef);
    ensureCharacterStats(character);if(Number(character.level)>=100)throw new Error("Characters cannot exceed level 100.");
    character.level=Math.max(1,Math.floor(Number(character.level)||1))+1;character.sp+=1;
    character.xpProgressionType=xpProgressionType(character,type);character.xpNext=xpThresholdForLevel(character.level+1,character.xpProgressionType);
    const investment=autoInvestCharacterSP(character,1,{stack});
    const deferCreatureEvolution=character.deferCreatureEvolution===true;
    const evolutionMilestones=deferCreatureEvolution?[]:recordEvolutionMilestones(character);
    const evolvedForms=deferCreatureEvolution?[]:advanceCreatureEvolution(character);
    const unlockedUltimateSkillId=unlockCreatureUltimate(character);
    if(character.creatureSkillPools)applyCreatureVeterancySkillReplacements(character);
    if(character.deferRaidProfile!==true&&window.GameSkillSystem&&window.GameSkillCatalogue&&character.classProgression){
      const oldClassId=character.classProgression.currentClassId;
      window.GameSkillSystem.advance(character,character.level,window.GameSkillCatalogue);
      if(oldClassId!==character.classProgression.currentClassId){
        if(window.GameClassCatalog)attachClassPlaystyles([character],window.GameClassCatalog);
        assignPreferredWeaponLoadout(character,true);
        syncCharacterOverallRank(character);
      }
    }
    return {level:character.level,spGained:1,investment,evolutionMilestones,evolvedForms,evolution:character.evolution,unlockedUltimateSkillId,xpNext:character.xpNext,overallRank:syncCharacterOverallRank(character)};
  }
  function combatStatValue(unit,stat,baseValue=10) {
    const statRank=combatStatRank(unit,stat),overallRank=String(unit?.rank??unit?.overallRank??"E").toUpperCase();
    const points=combatStatPoints(unit,stat),statMultiplier=demonLordStatRankMultiplier(unit,stat,statRank);
    const overallMultiplier=CHARACTER_STAT_RANK_MULTIPLIER[overallRank]??rankFactor(overallRank),pointMultiplier=1+points*.003;
    const multiplier=statMultiplier*overallMultiplier*pointMultiplier;
    return {value:clamp(baseValue*multiplier,1,100),points,statRank,overallRank,multiplier};
  }
  const RACE_STAMINA_MULTIPLIERS=Object.freeze({human:1,demon_lord:1.15,demon:1.1,orc:1.2,dragon:1.35,giant:1.4,fairy:.8,elf:.95,dark_elf:.95,vampire:1.05,fallen_angel:1.1,angel:1.05,slime:.9,rat:.7,bat:.75,wolf:1.05,goblin:.9,kobold:.85});
  const RACE_MANA_MULTIPLIERS=Object.freeze({human:1,demon_lord:1.15,demon:1.1,orc:.85,dragon:1.35,giant:.8,fairy:1.2,elf:1.15,dark_elf:1.15,vampire:1.05,fallen_angel:1.1,angel:1.1,slime:.9,rat:.6,bat:.7,wolf:.75,goblin:.8,kobold:.8});
  function maxManaFor(unit={}) {
    const definition=unit?.id==="player"?demonLordCreatureDefinition(unit):null;
    const race=String(unit.species||unit.race||unit.unitKey||"human").toLowerCase().replace(/[ -]/g,"_");
    const base=Number(definition?.baseResources?.mana)||50;
    const overall=String(unit.rank||unit.overallRank||"E").toUpperCase();
    const magic=combatStatRank(unit,"magic"),points=combatStatPoints(unit,"magic");
    const overallMult=characterRankMultiplier(overall),magicMult=demonLordStatRankMultiplier(unit,"Magic",magic);
    return Math.max(1,Math.round(base*overallMult*magicMult*(1+points*.003)*(RACE_MANA_MULTIPLIERS[race]??1)+1e-9));
  }
  function effectiveMaxMana(unit={}) {
    const base=Number(unit.baseMaxMana)||maxManaFor(unit);
    const witherStage=Number(statusEffect(unit,"wither")?.stage)||0;return Math.max(1,Math.floor(base*(unit.manaCapReduced?.5:1)*(witherStage>=2?.5:1)));
  }
  function initializeMana(unit={}) {
    if(!Number.isFinite(unit.baseMaxMana))unit.baseMaxMana=maxManaFor(unit);
    if(!Number.isFinite(unit.maxMana))unit.maxMana=unit.baseMaxMana;
    if(!Number.isFinite(unit.mana))unit.mana=unit.maxMana;
    unit.mana=clamp(unit.mana,0,effectiveMaxMana(unit));
    unit.manaPotionsUsed=Math.max(0,Number(unit.manaPotionsUsed)||0);
    return unit;
  }
  function manaDown(unit) {
    initializeMana(unit);
    if(unit.mana<=0&&!unit.manaDowned){unit.manaDowned=true;unit.manaDownedAtTurn=unit.currentTurn??0;unit.manaDownedTurns=0;if(unit!==undefined)unit.status="downed";}
    return !!unit.manaDowned;
  }
  function restoreMana(unit,amount) {
    initializeMana(unit);
    const restored=Math.max(0,Math.round(Number(amount)||0));
    unit.mana=Math.min(effectiveMaxMana(unit),unit.mana+restored);
    if(unit.manaDowned&&unit.mana>=Math.ceil((unit.baseMaxMana||maxManaFor(unit))*.1)){
      unit.manaDowned=false;unit.manaDownedTurns=0;
      if(unit.status==="downed")unit.status="active";
      if(Number(unit.hp)<=0)unit.hp=Math.max(1,Number(unit.downedHp)||1);
      if(unit.icon==="✚")unit.icon="👤";
    }
    return restored;
  }
  function drainMana(unit,amount) {
    initializeMana(unit);
    const lost=Math.max(0,Math.round(Number(amount)||0));
    unit.mana=Math.max(0,unit.mana-lost);
    if(unit.mana<=effectiveMaxMana(unit)*.5)unit.manaCapReduced=true;
    unit.mana=Math.min(unit.mana,effectiveMaxMana(unit));
    if(unit.mana<=0)manaDown(unit);
    if(unit.mana<=effectiveMaxMana(unit)*.05){
      unit.activeSkills=(unit.activeSkills||[]).filter(skill=>!(skill?.requiresMana||skill?.manaRequired||skill?.resource==="mana"));
      unit.activeEffects=(unit.activeEffects||[]).filter(effect=>!(effect?.requiresMana||effect?.manaRequired||effect?.resource==="mana"));
    }
    return lost;
  }
  function regenerateMana(unit,percent=.05) {
    initializeMana(unit);
    const cap=effectiveMaxMana(unit),powered=hasStatus(unit,"powered_up")?.05:0,manaSickness=statusScale(unit,"mana_sickness",.75),magicFatigue=statusScale(unit,"magic_fatigue",.5),gain=Math.max(0,Math.round((unit.baseMaxMana||maxManaFor(unit))*Math.max(0,percent+powered)*(1-manaSickness)*(1-magicFatigue)));
    restoreMana(unit,gain);
    return gain;
  }
  function manaCostForSpell(unit,{strength=0,duration=0,basePercent=5}={}) {
    initializeMana(unit);
    const fatigue=statusScale(unit,"magic_fatigue",1),pct=clamp((basePercent+Math.max(0,Number(strength)||0)*.25+Math.max(0,Number(duration)||0))*(1+fatigue),1,90);
    return Math.max(1,Math.ceil(effectiveMaxMana(unit)*pct/100));
  }
  function useManaPotion(s,unit=s.player) {
    initializeMana(unit);
    if(unit.manaPotionsUsed>=3)throw new Error("This character has reached the limit of 3 mana potions per rest.");
    const index=s.inventory.items.findIndex(i=>i.key==="mana_potion"&&i.kind==="consumable"&&(i.count||0)>0);
    if(index<0)throw new Error("You do not have a mana potion.");
    const item=s.inventory.items[index],cap=effectiveMaxMana(unit),restored=Math.min(Math.ceil(cap*.5),cap-unit.mana);
    restoreMana(unit,restored);unit.manaPotionsUsed++;
    item.count--;if(item.count<=0)s.inventory.items.splice(index,1);
    addEvent(s,"mana",(unit.name||"Character")+" restored "+restored+" mana with a potion.");
    return {mana:unit.mana,maxMana:cap,potionsUsed:unit.manaPotionsUsed,restored};
  }
  function transferMana(s,fromId,toId,amount) {
    const find=id=>id==="player"?s.player:[...(s.units||[]),...(s.vassals||[])].find(u=>u.id===id&&u.status!=="dead");
    const from=find(fromId),to=find(toId),n=Math.floor(Number(amount));
    if(!from||!to||from===to)throw new Error("Choose two different magic users.");
    const eligible=u=>u.magicUser===true||u.role==="mage"||u.role==="healer"||u===s.player;
    const qualified=u=>["C","B","A","S"].includes(combatStatRank(u,"mana"))||["B","A","S"].includes(combatStatRank(u,"magic"));
    if(!eligible(from)||!eligible(to)||!qualified(from)||!qualified(to))throw new Error("Both characters must be magic users and have at least C Mana rank or B Magic rank.");
    if(!Number.isFinite(n)||n<1)throw new Error("Enter a positive whole-number mana amount.");
    initializeMana(from);initializeMana(to);
    if(from.mana<n)throw new Error("The sender does not have enough mana.");
    const received=Math.min(n,effectiveMaxMana(to)-to.mana);
    if(received<=0)throw new Error("The recipient's mana is already full.");
    drainMana(from,n);restoreMana(to,received);
    addEvent(s,"mana",(from.name||"Demon Lord")+" transferred "+received+" mana to "+(to.name||"an ally")+".");
    return {transferred:received,from:from.mana,to:to.mana};
  }
  function maxStaminaFor(unit={}) {
    const definition=unit?.id==="player"?demonLordCreatureDefinition(unit):null;
    const race=String(unit.species||unit.race||unit.unitKey||"human").toLowerCase().replace(/[ -]/g,"_");
    const base=Number(definition?.baseResources?.stamina)||50;
    const overall=String(unit.rank||unit.overallRank||"E").toUpperCase();
    const body=combatStatRank(unit,"body");
    const points=combatStatPoints(unit,"body");
    const overallMult=CHARACTER_STAT_RANK_MULTIPLIER[overall]??rankFactor(overall),bodyMult=demonLordStatRankMultiplier(unit,"Body",body);
    return Math.max(1,Math.round(base*overallMult*bodyMult*(1+points*.003)*(RACE_STAMINA_MULTIPLIERS[race]??1)+1e-9));
  }
  function effectiveMaxStamina(unit={}) {
    const base=Number(unit.maxStamina)||maxStaminaFor(unit);
    const legacyInjuries=Math.max(0,(unit.injuries||[]).filter(i=>!(unit.wounds||[]).some(w=>w.id===i.id)).length);
    const injuryFactor=Math.max(.1,1-legacyInjuries*.1)*(1-woundTotals(unit).staminaPct)*localizedInjuryEffects(unit).staminaCapacityMultiplier;
    const hpRatio=clamp(Number(unit.hp??unit.maxHp??1)/Math.max(1,Number(unit.maxHp)||1),0,1);
    const witherStage=Number(statusEffect(unit,"wither")?.stage)||0;return Math.max(1,Math.floor(base*injuryFactor*(hpRatio<.5?.5:1)*(witherStage>=1?.5:1)));
  }
  function initializeStamina(unit={}) {
    if(!Number.isFinite(unit.baseMaxStamina))unit.baseMaxStamina=maxStaminaFor(unit);
    unit.wounds=Array.isArray(unit.wounds)?unit.wounds:[];
    initializeBodyParts(unit);
    if(!Number.isFinite(unit.pain))unit.pain=0;
    unit.injuries=Array.isArray(unit.injuries)?unit.injuries:[];
    unit.injuryCount=Math.max(Number(unit.injuryCount)||0,unit.injuries.length);
    unit.maxStamina=unit.baseMaxStamina;
    if(!Number.isFinite(unit.stamina))unit.stamina=unit.maxStamina;
    unit.stamina=clamp(unit.stamina,0,effectiveMaxStamina(unit));
    return unit;
  }
  function demonLordMaxHpFor(unit={}) {
    const definition=demonLordCreatureDefinition(unit),base=Number(definition?.baseResources?.hp??definition?.hp)||100;
    const bodyRank=combatStatRank(unit,"body");
    return Math.max(1,Math.round(base*demonLordStatRankMultiplier(unit,"Body",bodyRank)));
  }
  function demonLordResourceSnapshot(unit={}) {
    return {
      hp:Math.max(0,Number(unit.hp)||0),
      maxHp:Math.max(1,Number(unit.maxHp)||demonLordMaxHpFor(unit)),
      stamina:Math.max(0,Number(unit.stamina)||0),
      maxStamina:effectiveMaxStamina(unit),
      mana:Math.max(0,Number(unit.mana)||0),
      maxMana:effectiveMaxMana(unit)
    };
  }
  function refreshDemonLordDerivedResources(unit={},options={}) {
    if(unit?.id!=="player")return unit;
    const previous=options.previous||demonLordResourceSnapshot(unit),preserveRatio=options.preserveRatio===true;
    const hpRatio=clamp(previous.hp/Math.max(1,previous.maxHp),0,1);
    const staminaRatio=clamp(previous.stamina/Math.max(1,previous.maxStamina),0,1);
    const manaRatio=clamp(previous.mana/Math.max(1,previous.maxMana),0,1);
    const nextBaseHp=demonLordMaxHpFor(unit);
    unit.baseMaxHp=nextBaseHp;
    // Rescale body-part health with the Demon Lord's new Body-derived maximum.
    if(unit.bodyParts&&typeof unit.bodyParts==="object"){
      for(const [part,multiplier] of Object.entries(BODY_PARTS)){
        const old=unit.bodyParts[part];
        if(!old)continue;
        const oldMax=Math.max(1,Number(old.maxHp)||Number(old.hp)||1),nextMax=Math.max(1,Math.round(nextBaseHp*multiplier));
        unit.bodyParts[part]={...old,maxHp:nextMax,hp:Math.round(nextMax*clamp(Number(old.hp)||0,0,oldMax)/oldMax)};
      }
    }
    initializeBodyParts(unit);
    const wounds=woundTotals(unit),localized=localizedInjuryEffects(unit);
    const nextMaxHp=Math.max(1,Math.floor(nextBaseHp*(1-wounds.healthPct)*localized.healthCapacityMultiplier));
    unit.maxHp=nextMaxHp;
    unit.hp=preserveRatio?Math.round(nextMaxHp*hpRatio):Math.round(previous.hp+(nextMaxHp-previous.maxHp));
    unit.hp=clamp(unit.hp,0,nextMaxHp);

    const nextBaseStamina=maxStaminaFor(unit);
    unit.baseMaxStamina=nextBaseStamina;unit.maxStamina=nextBaseStamina;
    const nextMaxStamina=effectiveMaxStamina(unit);
    unit.stamina=preserveRatio?Math.round(nextMaxStamina*staminaRatio):Math.round(previous.stamina+(nextMaxStamina-previous.maxStamina));
    unit.stamina=clamp(unit.stamina,0,nextMaxStamina);

    const nextBaseMana=maxManaFor(unit);
    unit.baseMaxMana=nextBaseMana;unit.maxMana=nextBaseMana;
    const nextMaxMana=effectiveMaxMana(unit);
    unit.mana=preserveRatio?Math.round(nextMaxMana*manaRatio):Math.round(previous.mana+(nextMaxMana-previous.maxMana));
    unit.mana=clamp(unit.mana,0,nextMaxMana);
    return unit;
  }
  function staminaDamage(unit,amount) {
    initializeStamina(unit);
    const loss=Math.max(0,Math.round(Number(amount)||0));
    unit.stamina=Math.max(0,unit.stamina-loss);
    return loss;
  }
  function addInjury(unit,description="Combat injury") {
    initializeStamina(unit);
    unit.injuries.push({id:uid("injury"),description});
    unit.injuryCount=unit.injuries.length;
    unit.stamina=Math.min(unit.stamina,effectiveMaxStamina(unit));
  }
  const WOUND_TYPES=Object.freeze({slash:"Slash",pierced:"Pierced",bruise:"Bruise",burn:"Burn",frostbite:"Frostbite",corroded:"Corroded",smited:"Smited",enshrouded:"Enshrouded",torn:"Torn",obliterated:"Obliterated"});
  const WOUND_SIZES=Object.freeze({small:0.2,minor:0.4,large:0.7,massive:1.25,obliterated:2});
  const BODY_PARTS=Object.freeze({head:.70,neck:.50,torso:1,leftArm:.60,rightArm:.60,leftHand:.30,rightHand:.30,leftLeg:.70,rightLeg:.70,leftFoot:.35,rightFoot:.35});
  const PAIN_BY_SIZE=Object.freeze({small:4,minor:8,large:16,massive:24});
  const PAIN_MULTIPLIER=Object.freeze({burn:1.2,frostbite:1.2,corroded:1.2,smited:1.2,enshrouded:1.2,bruise:.7,torn:1.1});
  function woundSizeFor(damage,maxHp){const pct=Math.max(0,Number(damage)||0)/Math.max(1,Number(maxHp)||1)*100;return pct>=61?"massive":pct>=31?"large":pct>=16?"minor":pct>=1?"small":null;}
  function initializeBodyParts(u={}){const base=Math.max(1,Math.round(Number(u.baseMaxHp)||Number(u.maxHp)||100));u.bodyParts=u.bodyParts&&typeof u.bodyParts==="object"?u.bodyParts:{};for(const [part,mult] of Object.entries(BODY_PARTS)){const max=Math.max(1,Math.round(base*mult)),old=u.bodyParts[part];u.bodyParts[part]={maxHp:max,hp:old&&Number.isFinite(old.hp)?clamp(Math.round(old.hp),0,max):max,obliterated:!!old?.obliterated};if(u.bodyParts[part].obliterated)u.bodyParts[part].hp=0;}return u.bodyParts;} 
  function localizedInjuryEffects(u={}) {
    const parts=initializeBodyParts(u);
    const loss=k=>parts[k]?.obliterated?1:clamp(1-(Number(parts[k]?.hp)||0)/Math.max(1,Number(parts[k]?.maxHp)||1),0,1);
    const leftArmHand=Math.min(.5,loss("leftArm")*.3+loss("leftHand")*.2);
    const rightArmHand=Math.min(.5,loss("rightArm")*.3+loss("rightHand")*.2);
    const leftLegFoot=Math.min(.5,loss("leftLeg")*.3+loss("leftFoot")*.2);
    const rightLegFoot=Math.min(.5,loss("rightLeg")*.3+loss("rightFoot")*.2);
    const arm=loss("leftArm")+loss("rightArm"),hand=loss("leftHand")+loss("rightHand");
    const leg=loss("leftLeg")+loss("rightLeg"),foot=loss("leftFoot")+loss("rightFoot");
    const head=loss("head"),neck=loss("neck"),torso=loss("torso");
    const weaponPenalty=clamp(leftArmHand+rightArmHand,0,1);
    const movementPenalty=clamp(leftLegFoot+rightLegFoot,0,1);
    return {
      head,neck,torso,arm,hand,leg,foot,leftArmHand,rightArmHand,leftLegFoot,rightLegFoot,
      accuracyPenalty:head*20+arm*10+hand*15,perceptionPenalty:head*35,
      meleeDamageMultiplier:1-weaponPenalty,
      staminaCapacityMultiplier:Math.max(.4,1-neck*.25-torso*.25),
      staminaRegenMultiplier:Math.max(.25,1-neck*.5-torso*.25),
      healthCapacityMultiplier:Math.max(.5,1-neck*.15-torso*.2),
      speedMultiplier:1-movementPenalty,dodgePenalty:movementPenalty*100,
      fleePenalty:movementPenalty*100,sprintStaminaMultiplier:1+foot*.25,
      weaponHandlingPenalty:weaponPenalty*100
    };
  }

  function painForWound(w){return (PAIN_BY_SIZE[w.size]||0)*(PAIN_MULTIPLIER[w.type]||1)*(1-clamp(Number(w.healedPct)||0,0,1));}
  function updatePainState(u){u.wounds=Array.isArray(u.wounds)?u.wounds:[];const obliterated=Object.values(initializeBodyParts(u)).some(p=>p.obliterated);u.pain=Math.min(100,Math.round(u.wounds.reduce((n,w)=>n+painForWound(w),0)+(obliterated?60:0)));if(u.pain>=100){u.status=u.id==="player"?"dead":"defeated";u.deathCause="pain shock";u.hp=0;u.downedShock=false;u.icon="💀";}else if(u.pain>=80){if(!u.downedShock){u.downedShock=true;u.downedShockTurns=0;u.downedShockAtTurn=Number(u.currentTurn)||0;}if(u.status!=="dead")u.status="downed";}else if(u.downedShock){u.downedShock=false;u.downedShockTurns=0;if(u.status==="downed"&&u.hp>0)u.status="active";}return u.pain;}
  function woundEffects(w){const size=WOUND_SIZES[w.size]??WOUND_SIZES.small,treated=w.bandaged?.5:1,unhealed=1-clamp(Number(w.healedPct)||0,0,1),factor=treated*unhealed;return {healthPct:.1*size*factor,staminaPct:.1*size*factor,speedPct:.12*size*factor,dodgePct:12*size*factor,fleePct:12*size*factor};}
  function woundTotals(u={}){return (u.wounds||[]).reduce((a,w)=>{const e=woundEffects(w);for(const k of Object.keys(a))a[k]+=e[k];return a;},{healthPct:0,staminaPct:0,speedPct:0,dodgePct:0,fleePct:0});}
  function woundKind(source=""){const k=String(source).toLowerCase();if(/light|holy|radiant|smite/.test(k))return "smited";if(/dark|shadow|void|enshroud/.test(k))return "enshrouded";if(/frost|ice|freeze/.test(k))return "frostbite";if(/acid|corros|poison.*corros/.test(k))return "corroded";if(/fire|flame|burn|immolate/.test(k))return "burn";if(/wind|air|water|earth/.test(k)){const choices=/earth/.test(k)?["pierced","torn"]:["slash","torn","pierced"];return choices[Math.floor(Math.random()*choices.length)];}if(/tear|rend|claw|bite/.test(k))return "torn";if(/pierc|arrow|bow|bolt|spear|dagger|knife|stab|small blade|ranged/.test(k))return "pierced";if(/slash|sword|cleave|blade/.test(k))return "slash";return "bruise";}
  function refreshWoundDerived(u){const base=Number(u.baseMaxHp)||Number(u.maxHp)||100,totals=woundTotals(u),localized=localizedInjuryEffects(u);u.maxHp=Math.max(1,Math.floor(base*(1-totals.healthPct)*localized.healthCapacityMultiplier));u.hp=Math.min(Number(u.hp)||0,u.maxHp);u.stamina=Math.min(Number(u.stamina)||0,effectiveMaxStamina(u));updatePainState(u);}
  function applyWound(u,damage,source="blunt",targetPart=null){initializeStamina(u);const dealt=Math.max(0,Number(damage)||0),base=Math.max(1,Number(u.baseMaxHp)||Number(u.maxHp)||100);if(!dealt)return null;initializeBodyParts(u);const names=Object.keys(BODY_PARTS).filter(k=>!u.bodyParts[k].obliterated),part=targetPart&&u.bodyParts[targetPart]&&!u.bodyParts[targetPart].obliterated?targetPart:names[Math.floor(Math.random()*names.length)]||"torso",body=u.bodyParts[part],before=body.hp;body.hp=Math.max(0,body.hp-dealt);const actual=before-body.hp,obliterated=body.hp<=0;if(obliterated)body.obliterated=true;if(obliterated&&["head","neck","torso"].includes(part)){u.status=u.id==="player"?"dead":"defeated";u.deathCause="critical body part obliterated";u.hp=0;u.icon="💀";}if(Math.random()>=clamp(.06+dealt/base*.5,.06,.65)&&!obliterated){refreshWoundDerived(u);return null;}const type=obliterated?"obliterated":woundKind(source),size=obliterated?"obliterated":woundSizeFor(actual,body.maxHp);if(!size&&!obliterated)return null;const w={id:uid("wound"),type,size,bodyPart:part,damage:actual,bodyPartMaxHp:body.maxHp,source:String(source),turn:u.currentTurn??0,bandaged:false};u.wounds=Array.isArray(u.wounds)?u.wounds:[];u.wounds.push(w);u.baseMaxHp=base;u.injuries=Array.isArray(u.injuries)?u.injuries:[];u.injuries.push({id:w.id,description:size+" "+type+" wound ("+part+")"});u.injuryCount=u.wounds.length;refreshWoundDerived(u);const woundStaminaLoss=Math.ceil((Number(u.baseMaxStamina)||maxStaminaFor(u))*woundEffects(w).staminaPct);u.stamina=Math.max(0,Math.min((Number(u.stamina)||0)-woundStaminaLoss,effectiveMaxStamina(u)));w.staminaLoss=woundStaminaLoss;return w;}
  function healWounds(u,{amount=1,all=false,percent=0}={}){u.wounds=Array.isArray(u.wounds)?u.wounds:[];initializeBodyParts(u);const eligible=u.wounds.filter(w=>w.type!=="obliterated"),count=all?eligible.length:percent>0?Math.min(eligible.length,Math.max(1,Math.floor(eligible.length*clamp(percent,0,1)))):Math.min(eligible.length,Math.max(1,Math.floor(amount))),selected=new Set(eligible.slice(0,count));for(const w of selected){const p=u.bodyParts[w.bodyPart];if(p&&!p.obliterated)p.hp=Math.min(p.maxHp,p.hp+Math.max(0,Math.round(Number(w.damage)||0)));}u.wounds=u.wounds.filter(w=>!selected.has(w));const woundIds=new Set([...selected].map(w=>w.id));u.injuries=(u.injuries||[]).filter(i=>!woundIds.has(i.id));u.injuryCount=u.wounds.length;refreshWoundDerived(u);return {healed:selected.size,remaining:u.wounds.length,maxHp:u.maxHp,pain:u.pain};}
  function restHealWounds(u){u.wounds=Array.isArray(u.wounds)?u.wounds:[];initializeBodyParts(u);const woundIds=new Set(u.wounds.map(w=>w.id));for(const w of u.wounds){if(w.size==="obliterated")continue;const previous=Math.max(0,Number(w.damage)||0),next=previous*.67,recovered=Math.round(previous-next),part=u.bodyParts[w.bodyPart];if(part&&!part.obliterated)part.hp=Math.min(part.maxHp,part.hp+recovered);w.damage=next;const pct=w.damage/Math.max(1,Number(w.bodyPartMaxHp)||Number(u.baseMaxHp)||100)*100;w.size=pct<1?null:pct<=15?"small":pct<=30?"minor":pct<=60?"large":"massive";}u.wounds=u.wounds.filter(w=>w.size);u.injuries=(u.injuries||[]).filter(i=>!woundIds.has(i.id)||u.wounds.some(w=>w.id===i.id));u.injuryCount=u.wounds.length;refreshWoundDerived(u);return {remaining:u.wounds.length,damageReduction:.33,pain:u.pain};}
  function bandageWounds(s,u=s.player){if(s.combat?.active)throw new Error("Bandages cannot be used during battle.");if(!u.wounds?.length)throw new Error("This character has no wounds to treat.");const i=s.inventory.items.findIndex(x=>x.key==="bandage"&&x.kind==="consumable"&&x.count>0);if(i<0)throw new Error("You do not have a bandage.");u.wounds.forEach(w=>w.bandaged=true);s.inventory.items[i].count--;if(!s.inventory.items[i].count)s.inventory.items.splice(i,1);u.activeEffects=[];u.statusEffects=[];const base=Number(u.baseMaxHp)||Number(u.maxHp)||100;u.maxHp=Math.max(1,Math.floor(base*(1-woundTotals(u).healthPct)));u.hp=Math.min(u.hp,u.maxHp);u.stamina=Math.min(u.stamina,effectiveMaxStamina(u));return {bandaged:u.wounds.length,remaining:u.wounds.length,maxHp:u.maxHp};}
  function healWoundWithHealer(s,healerId,targetId="player"){const healer=s.units.find(u=>u.id===healerId&&u.status==="active"&&u.role==="healer"),target=targetId==="player"?s.player:s.units.find(u=>u.id===targetId&&u.status!=="dead");if(!healer||!target)throw new Error("Choose an active healer and a valid target.");initializeBodyParts(target);const lostPart=Object.entries(target.bodyParts).find(([,p])=>p.obliterated);if(lostPart){if(!["A","S"].includes(combatStatRank(healer,"magic")))throw new Error("Restoring an obliterated body part requires a healer with Magic rank A or higher.");let cost=0;if(s.combat?.active){cost=manaCostForSpell(healer,{strength:30});if(healer.mana<cost||healer.mana<=effectiveMaxMana(healer)*.05)throw new Error("The healer does not have enough mana.");drainMana(healer,cost);}const [part,p]=lostPart;p.obliterated=false;p.hp=p.maxHp;target.wounds=target.wounds.filter(w=>!(w.type==="obliterated"&&w.bodyPart===part));refreshWoundDerived(target);addEvent(s,"healing",healer.name+" restored "+part+" on "+(target.name||"the Demon Lord")+".");if(s.combat?.active)s.combat.log.unshift(healer.name+" restored "+part+" on "+(target.name||"the Demon Lord")+".");return {restoredPart:part,pain:target.pain,manaCost:cost};}if(!target.wounds?.length)throw new Error("That character has no wounds to heal.");let cost=0;if(s.combat?.active){cost=manaCostForSpell(healer,{strength:15});if(healer.mana<cost||healer.mana<=effectiveMaxMana(healer)*.05)throw new Error("The healer does not have enough mana.");drainMana(healer,cost);}const result=healWounds(target,{amount:1});addEvent(s,"healing",healer.name+" healed a wound on "+(target.name||"the Demon Lord")+".");if(s.combat?.active)s.combat.log.unshift(healer.name+" healed one wound on "+(target.name||"the Demon Lord")+".");return {...result,manaCost:cost};}
  function useHealingPotionOnWound(s,u=s.player){const i=s.inventory.items.findIndex(x=>x.key==="minor_potion"&&x.kind==="consumable"&&x.count>0);if(i<0)throw new Error("You do not have a healing potion.");if(!u.wounds?.length)throw new Error("This character has no wounds to heal.");if(s.combat?.active)spendCombatBP(s,1);const item=s.inventory.items[i];item.count--;if(!item.count)s.inventory.items.splice(i,1);const result=healWounds(u,{amount:1});const restored=Math.min(30,Math.max(0,(u.maxHp||100)-(u.hp||0)));u.hp=Math.min(u.maxHp,u.hp+30);if(s.combat?.active)s.combat.log.unshift("Used "+item.name+" · healed one wound and restored "+restored+" HP.");else addEvent(s,"healing","Used "+item.name+" to heal one wound.");return {...result,restored};}
  function applyLowHealthStaminaPenalty(unit,turn) {
    initializeStamina(unit);
    const ratio=clamp(Number(unit.hp??unit.maxHp??1)/Math.max(1,Number(unit.maxHp)||1),0,1);
    if(ratio<.5&&unit.staminaPenaltyTurn!==turn){
      unit.stamina=Math.max(0,Math.floor(unit.stamina*.75));
      unit.staminaPenaltyTurn=turn;
    }
    unit.stamina=Math.min(unit.stamina,effectiveMaxStamina(unit));
  }
  function regenerateStamina(unit,percent=.05) {
    initializeStamina(unit);
    const cap=effectiveMaxStamina(unit),powered=hasStatus(unit,"powered_up")?.05:0,fracture=statusScale(unit,"fracture",.75),drained=hasStatus(unit,"wither")&&Number(statusEffect(unit,"wither")?.stage)>=1?.5:1,gain=Math.max(0,Math.round(cap*Math.max(0,percent+powered)*(localizedInjuryEffects(unit).staminaRegenMultiplier)*(1-fracture)*drained));
    unit.stamina=Math.min(cap,unit.stamina+gain);
    return gain;
  }
  function useStaminaPotion(s,unit=s.player) {
    initializeStamina(unit);
    if(!Number.isFinite(unit.staminaPotionsUsed))unit.staminaPotionsUsed=0;
    if(unit.staminaPotionsUsed>=3)throw new Error("This character has reached the limit of 3 stamina potions per rest.");
    const index=s.inventory.items.findIndex(i=>i.key==="stamina_potion"&&i.kind==="consumable"&&(i.count||0)>0);
    if(index<0)throw new Error("You do not have a stamina potion.");
    const item=s.inventory.items[index],cap=effectiveMaxStamina(unit),restored=Math.max(0,cap-unit.stamina);
    unit.stamina=Math.min(cap,unit.stamina+Math.ceil(cap*.5));
    unit.staminaPotionsUsed++;
    item.count--;if(item.count<=0)s.inventory.items.splice(index,1);
    addEvent(s,"stamina",(unit.name||"Character")+" restored "+restored+" stamina with a potion.");
    return {stamina:unit.stamina,maxStamina:cap,potionsUsed:unit.staminaPotionsUsed,restored:Math.min(restored,Math.ceil(cap*.5))};
  }
  function castStaminaHeal(s,allyId) {
    const b=s.combat;if(!b?.active)throw new Error("Stamina healing can only be cast during combat.");
    const healer=s.units.find(u=>u.id===allyId&&u.status==="active"&&u.role==="healer");
    if(!healer)throw new Error("Choose an active healer.");
    initializeMana(healer);
    const cost=manaCostForSpell(healer,{strength:10});
    if(healer.mana<=effectiveMaxMana(healer)*.05)throw new Error("The healer has too little mana to cast this spell.");
    if(healer.mana<cost)throw new Error("The healer needs "+cost+" mana to cast this spell.");
    const targets=[s.player,...s.units.filter(u=>u.status==="active"&&u.hp>0)];
    const target=targets.filter(u=>u.id!==allyId).sort((a,c)=>(effectiveMaxStamina(c)-c.stamina)-(effectiveMaxStamina(a)-a.stamina))[0]||s.player;
    drainMana(healer,cost);
    initializeStamina(target);
    const cap=effectiveMaxStamina(target),restored=Math.min(Math.ceil(cap*.25),cap-target.stamina);
    target.stamina+=restored;
    b.log.unshift(healer.name+" restored "+restored+" stamina to "+(target.name||"the Demon Lord")+" · "+cost+" mana.");
    return {target:target.id||"player",restored,manaCost:cost,stamina:target.stamina};
  }
  function rest(s,{insideDungeon=false,safeZone=false,position=null}={}) {
    if(s.combat?.active)throw new Error("You cannot rest during an active battle.");
    const party=[s.player,...(s.units||[]),...(s.vassals||[])];
    const safeRoom=(s.dungeon.rooms||[]).find(r=>r.template==="safe_room"&&(!position||(r.x===position.x&&r.y===position.y)));
    if(insideDungeon&&safeZone&&!safeRoom)throw new Error("You can only rest safely while occupying a designated Safe Room.");
    const previousVision=s.player.vision??100;
    if(insideDungeon&&!safeZone){
      s.player.restVisionBefore=previousVision;
      for(const unit of party){unit.restVisionBefore=unit.vision??100;unit.vision=0;}
      s.player.vision=0;
      const ambushed=Math.random()<.25;
      if(ambushed){
        const damage=15;
        for(const unit of party){
          if(Number.isFinite(unit.hp))unit.hp=Math.max(1,unit.hp-damage);
          if(Number.isFinite(unit.stamina))staminaDamage(unit,damage);
        }
        s.player.restAmbushPending=true;
        addEvent(s,"combat","The party was ambushed while resting in an unsafe dungeon area. All party vision dropped to zero and resting characters took 150% ambush damage.");
        return {rested:false,ambushed:true,damage,vision:0,canFlee:true};
      }
    }
    for(const unit of party)restHealWounds(unit);
    for(const unit of party){initializeStamina(unit);unit.stamina=effectiveMaxStamina(unit);unit.staminaPotionsUsed=0;initializeMana(unit);unit.mana=unit.baseMaxMana;unit.manaCapReduced=false;unit.manaPotionsUsed=0;unit.manaDowned=false;}
    for(const unit of party){if(unit.vision!==undefined)unit.vision=unit.restVisionBefore??unit.vision;delete unit.restVisionBefore;}
    s.player.vision=previousVision;
    s.player.restAmbushPending=false;
    addEvent(s,"rest","The party rested. Stamina and mana were fully restored, mana-cap penalties were cleared, and each character's stamina- and mana-potion limits were refreshed.");
    return {rested:true,ambushed:false};
  }
  function fleeRestAmbush(s) {
    if(!s.player?.restAmbushPending)throw new Error("There is no ambush to flee from.");
    for(const unit of [s.player,...(s.units||[]),...(s.vassals||[])]){unit.vision=unit.restVisionBefore??100;delete unit.restVisionBefore;}
    s.player.restAmbushPending=false;
    addEvent(s,"combat","The party immediately fled after being ambushed during rest.");
    return {fled:true};
  }
  function speedCategory(speed) {
    const value=clamp(Number(speed)||10,1,100);
    if(value<=4)return {name:"Super slow",min:1,max:4,bp:2,walkBP:3,sprintBP:4,walkStamina:10,sprintStamina:20};
    if(value<=9)return {name:"Slow",min:5,max:9,bp:3,walkBP:2,sprintBP:2,walkStamina:5,sprintStamina:15};
    if(value<=25)return {name:"Average",min:10,max:25,bp:4,walkBP:1,sprintBP:2,walkStamina:5,sprintStamina:15};
    if(value<=65)return {name:"Fast",min:26,max:65,bp:6,walkBP:.5,sprintBP:1,walkStamina:5,sprintStamina:15};
    return {name:"Fastest",min:66,max:100,bp:8,walkBP:.5,sprintBP:1,walkStamina:2.5,sprintStamina:7.5};
  }
  function movementProfile(unit={}) {
    const attributes=combatAttributes(unit),category=speedCategory(attributes.speed);
    const localized=localizedInjuryEffects(unit);return {...category,speed:attributes.speed,sprintStamina:category.sprintStamina*localized.sprintStaminaMultiplier,emptyTileStamina:(2+(category.name==="Super slow"?5:category.name==="Fastest"?-1:0))*localized.sprintStaminaMultiplier};
  }
  function movementTileRule(s,b,from,to,dx,dy) {
    const rooms=(s.dungeon?.rooms||[]).filter(r=>r.floorId===(b?.floorId||"floor-1"));
    const at=(x,y)=>rooms.find(r=>r.x===x&&r.y===y);
    const source=at(from.x,from.y),destination=at(to.x,to.y);
    if(destination&&(destination.blocking||destination.template==="wall"||destination.template==="wall"))throw new Error("That tile is blocked by a wall.");
    const horizontal=r=>r?.template==="corridor_horizontal"||r?.orientation==="horizontal";
    const vertical=r=>r?.template==="corridor_vertical"||r?.orientation==="vertical";
    if(horizontal(source)&&dy!==0)throw new Error("A horizontal corridor only allows left or right movement.");
    if(vertical(source)&&dx!==0)throw new Error("A vertical corridor only allows up or down movement.");
    if(horizontal(destination)&&dy!==0)throw new Error("A horizontal corridor only allows left or right movement.");
    if(vertical(destination)&&dx!==0)throw new Error("A vertical corridor only allows up or down movement.");
    return !source&&!destination;
  }
  function movementTerrainProfile(s,b,from,to) {
    const f=s.dungeon?.floors?.find(v=>v.id===(b?.floorId||"floor-1"));
    const roomAt=p=>(s.dungeon?.rooms||[]).find(r=>r.floorId===(b?.floorId||"floor-1")&&r.x===p.x&&r.y===p.y);
    const cellAtPos=p=>(f?.cells||[]).find(c=>c.x===p.x&&c.y===p.y);
    const tags=[roomAt(to)?.template,roomAt(to)?.terrain,cellAtPos(to)?.terrain,cellAtPos(to)?.type,roomAt(from)?.terrain,cellAtPos(from)?.terrain].filter(Boolean).map(v=>String(v).toLowerCase().replace(/[ -]/g,"_"));
    const terrain={mud:{bp:1.5,stamina:1.5},swamp:{bp:2,stamina:2},water:{bp:1.5,stamina:2},deep_water:{bp:2,stamina:2.5},rubble:{bp:1.5,stamina:1.5},rough:{bp:1.25,stamina:1.25},rough_terrain:{bp:1.25,stamina:1.25},forest:{bp:1.25,stamina:1.25},sand:{bp:1.25,stamina:1.5},stone:{bp:1,stamina:1},floor:{bp:1,stamina:1}};
    return tags.reduce((best,tag)=>{const value=terrain[tag];return value?{bp:Math.max(best.bp,value.bp),stamina:Math.max(best.stamina,value.stamina)}:best;},{bp:1,stamina:1});
  }
  function combatAttributes(unit={}) {
    const body=combatStatValue(unit,"body",Number(unit.baseSpeed??unit.speedStat??RACE_SPEED[String(unit.species||unit.race||"human").toLowerCase().replace(/[ -]/g,"_")]??RACE_SPEED[unit.unitKey]??10));
    const size=clamp(Number(unit.size)||1,.1,10);
    const sizeEvasion=clamp((1-size)*2.5,-22.5,22.5);
    const manaRatio=clamp(Number(unit.mana??unit.maxMana??100)/Math.max(1,Number(unit.baseMaxMana??unit.maxMana)||100),0,1);
    const manaFatigue=manaRatio<=.5?.65:1;
    const wounds=woundTotals(unit),localized=localizedInjuryEffects(unit),pain=clamp(Number(unit.pain)||0,0,100),painFactor=1-pain*.003,perceptionFactor=1-localized.perceptionPenalty/100;
    const disorientation=statusScale(unit,"disoriented",.5),cripple=statusScale(unit,"crippled",.6),fear=statusScale(unit,"fearful",.35),fracture=statusScale(unit,"fracture",.5),petrify=statusScale(unit,"petrified",.9),witherStage=Number(statusEffect(unit,"wither")?.stage)||0;
    const speed=clamp(body.value*manaFatigue*(1-wounds.speedPct)*localized.speedMultiplier*painFactor*(1-disorientation)*(1-cripple)*(1-fracture)*(1-petrify)*(witherStage>=0&&hasStatus(unit,"wither")?.5:1)*(hasStatus(unit,"slowed")?.5:1)*(hasStatus(unit,"hastened")?1.25:1),1,100);
    const evasion=clamp((body.value*manaFatigue+sizeEvasion)*(1-wounds.dodgePct/100)*(1-localized.dodgePenalty/100)*perceptionFactor*painFactor*(1-disorientation)*(1-cripple)*(1-fear)*(1-fracture)*(1-petrify)*(hasStatus(unit,"wither")?.5:1),1,100);
    const power=combatStatValue(unit,"power",10),magic=combatStatValue(unit,"magic",10);
    const trackingPhysical=clamp((PROJECTILE_PROFILES.ranged.tracking*power.multiplier+power.points*1.5)*perceptionFactor*(1-disorientation),1,100);
    const trackingMagic=clamp((PROJECTILE_PROFILES.magic.tracking*magic.multiplier+magic.points*1.5)*(manaRatio<.25?Math.max(.2,manaRatio/.25):1)*perceptionFactor*(1-disorientation),1,100);
    return {speed,evasion,woundFleePenalty:wounds.fleePct+localized.fleePenalty,localized,trackingPhysical,trackingMagic,bodySPLevel:body.points,bodyStatRank:body.statRank,powerStatRank:power.statRank,magicStatRank:magic.statRank,overallRank:body.overallRank,bodyMultiplier:body.multiplier,powerMultiplier:power.multiplier,magicMultiplier:magic.multiplier,size};
  }
  function lightLevelAt(s,position,floorId=s.combat?.floorId||"floor-1"){
    const f=s.dungeon?.floors?.find(v=>v.id===floorId);if(!f||!position)return 5;
    let level=clamp(Math.round(Number(f.lightLevel??5)),0,7);
    const turnInDay=((Number(s.meta?.turn||1)-1)%3)+1;
    if(position.x===f.entrance?.x&&position.y===f.entrance?.y){if(turnInDay<=2)level=5;else level=3;}
    for(const light of s.dungeon?.lights||[]){if(light.floorId!==floorId)continue;const distance=Math.max(Math.abs(position.x-light.x),Math.abs(position.y-light.y));level=Math.max(level,Math.max(0,Number(light.lightLevel??4)-distance*2));}
    const room=(s.dungeon?.rooms||[]).find(r=>r.floorId===floorId&&r.x===position.x&&r.y===position.y),cell=f.cells?.[position.y]?.[position.x],override=room?.lightLevel??cell?.lightLevel;
    if(override!==undefined&&override!==null)level=Math.max(level,clamp(Math.round(Number(override)),0,7));
    return level;
  }
  function ambientLightAt(s,position){return lightLevelAt(s,position)/5;}
  function visibilityRangeAt(s,position,floorId=s.combat?.floorId||"floor-1"){
    const level=lightLevelAt(s,position,floorId);
    if(level===0||level===7)return 0;
    if(level===1||level===2||level===6)return 1;
    if(level===3||level===4)return 2;
    return 3;
  }
  function configureFloorLighting(s,floorId,level){
    const f=floor(s,floorId),value=typeof level==="string"&&Object.hasOwn(LIGHT_LEVELS,level)?LIGHT_LEVELS[level]:Number(level);
    if(!Number.isInteger(value)||value<0||value>7)throw new Error("Choose a light level from 0 to 7.");
    const cost=f.lightingConfigured?1000:100;spendAP(s,cost);f.lightLevel=value;f.lightingConfigured=true;
    addEvent(s,"dungeon",f.name+" lighting set to "+LIGHT_NAMES[value]+" · "+cost+" AP.");
    return {floorId,level:value,name:LIGHT_NAMES[value],cost};
  }
  function placeLightSource(s,floorId,x,y,type="candle"){
    const definitions={candle:{name:"Candle",lightLevel:4,cost:10},torch:{name:"Wall Torch",lightLevel:6,cost:25}};
    const def=definitions[type];if(!def)throw new Error("Unknown light source.");
    const f=floor(s,floorId);if(!Number.isInteger(x)||!Number.isInteger(y)||x<0||y<0||x>=f.width||y>=f.height)throw new Error(def.name+" position is outside the floor.");
    if((s.dungeon.lights||[]).some(v=>v.floorId===floorId&&v.x===x&&v.y===y))throw new Error("Only one light source can be placed on a tile.");
    spendAP(s,def.cost);if(!Array.isArray(s.dungeon.lights))s.dungeon.lights=[];
    const light={id:uid("light"),floorId,x,y,type,name:def.name,lightLevel:def.lightLevel};s.dungeon.lights.push(light);
    addEvent(s,"dungeon",def.name+" placed at ("+(x+1)+", "+(y+1)+") · "+def.cost+" AP.");return clone(light);
  }
  function placeCandle(s,floorId,x,y){return placeLightSource(s,floorId,x,y,"candle");}
  function placeTorch(s,floorId,x,y){return placeLightSource(s,floorId,x,y,"torch");}
  function removeCandle(s,id){const i=(s.dungeon.lights||[]).findIndex(v=>v.id===id);if(i<0)throw new Error("Light source not found.");const [light]=s.dungeon.lights.splice(i,1);addEvent(s,"dungeon","Candle removed from ("+(light.x+1)+", "+(light.y+1)+").");return clone(light);}
  function applyExtremeLightEffects(s,b,unit){
    if(!unit?.position)return null;const level=lightLevelAt(s,unit.position,b.floorId);unit.currentLightLevel=level;
    if(level===0){if(unit.personality==="uncaring"){removeStatusEffect(unit,"fearful");return null;}const effect=statusEffect(unit,"fearful");if(effect)effect.amount=Math.max(Number(effect.amount)||0,25);else applyStatusEffect(unit,"fearful",{amount:25,source:"pitch darkness"});return "fearful";}
    if(level===7){applyStatusEffect(unit,"stunned",{duration:2,source:"blinding light"});return "stunned";}
    return null;
  }
  function hasClearShot(s,b,from,to) {
    if(!from||!to)return true;
    const dx=to.x-from.x,dy=to.y-from.y,steps=Math.max(Math.abs(dx),Math.abs(dy));
    const rooms=(s.dungeon?.rooms||[]).filter(r=>r.floorId===b.floorId);
    for(let i=1;i<steps;i++){
      const x=Math.round(from.x+dx*i/steps),y=Math.round(from.y+dy*i/steps);
      if(rooms.some(r=>r.x===x&&r.y===y&&(r.blocking||r.template==="wall")))return false;
    }
    return true;
  }
  function combatHitChance(attacker,target,{category="melee",distance=1,range=1,clearShot=true,light=1,accuracyModifier=0}={}) {
    if(["heal","buff"].includes(category))return {chance:100,base:100,modifiers:{},alwaysHit:true};
    const base=category==="debuff"||category==="control"?70:category==="magic"?80:category==="ranged"?90:100;
    const attackerCreaturePassives=creaturePassiveModifiers(attacker),targetCreaturePassives=creaturePassiveModifiers(target);
    const modifiers={skillAccuracy:clamp(Number(accuracyModifier)||0,-55,20),creaturePassiveAccuracy:attackerCreaturePassives.accuracy,creaturePassiveEvasion:-targetCreaturePassives.evasion};
    modifiers.targetSize=clamp((unitSize(target)-unitSize(attacker))*2.5,-20,20);
    const attackerWounds=woundTotals(attacker||{}),localized=localizedInjuryEffects(attacker||{});
    modifiers.wounds=-Math.min(25,Math.max(0,attackerWounds.speedPct*100*.5));
    modifiers.localizedInjuries=-Math.min(35,localized.accuracyPenalty);
    modifiers.statusAccuracy=-Math.round(statusScale(attacker,"disoriented",35)+statusScale(attacker,"suppressed",25)+statusScale(attacker,"weakened",10));
    modifiers.blinded=hasStatus(attacker,"blinded")?-20:0;modifiers.marked=hasStatus(target,"marked")?Math.round(statusScale(target,"marked",20)):0;modifiers.stealthAware=stealthEffectiveTier(target)>0&&stealthAware(attacker,target)?-20:0;
    modifiers.pain=-Math.min(30,Math.max(0,Number(attacker?.pain)||0)*.35);
    const hpRatio=clamp(Number(attacker?.hp??attacker?.maxHp??1)/Math.max(1,Number(attacker?.maxHp)||1),0,1);
    modifiers.injury=-20*(1-hpRatio);
    const resourceKey=category==="magic"||category==="debuff"||category==="control"?"mana":"stamina";
    const resourceMax=Number(attacker?.["max"+resourceKey[0].toUpperCase()+resourceKey.slice(1)])||100;
    const resource=attacker?.[resourceKey]===undefined?resourceMax:Number(attacker[resourceKey]);
    modifiers.resource=-15*(1-clamp(resource/resourceMax,0,1));
    if(resourceKey==="mana"&&resource/resourceMax<.25)modifiers.lowMana=-25*(.25-resource/resourceMax)/.2;
    const experience=Number(attacker?.experience??attacker?.xp??attacker?.level??1)||1;
    modifiers.experience=Math.min(10,Math.max(0,(experience-1)*.5));modifiers.teamwork=clamp(((Number(attacker?.teamworkTrust)||50)-50)*.1,-5,5);
    const statName=category==="magic"||category==="debuff"||category==="control"?"magic":"power";
    const stat=combatStatValue(attacker,statName,10);
    modifiers.statInvestment=clamp(stat.points*1.5*stat.multiplier,0,30);
    modifiers.statRank=clamp((rankFactor(stat.statRank)-1)*15,-15,20);
    modifiers.overallRank=clamp((rankFactor(stat.overallRank)-1)*15,-15,20);
    modifiers.light=(light-1)*20;modifiers.extremeLighting=light<=0||light>=1.4?-200:0;
    modifiers.obstruction=clearShot?0:-35;
    modifiers.distance=range>1?-Math.max(0,distance-1)*2:0;
    const chance=clamp(base+Object.values(modifiers).reduce((a,v)=>a+v,0),0,100);
    return {chance,base,modifiers,statUsed:statName,statRank:stat.statRank,overallRank:stat.overallRank,statPoints:stat.points,alwaysHit:false};
  }
  const GEAR_RANKS=Object.freeze(["F","E","D","C","B","A","S"]);
  const GEAR_RANK_MULTIPLIERS=Object.freeze({F:1,E:1.15,D:1.35,C:1.65,B:2,A:2.5,S:3.25});
  const ARMOR_SLOTS=Object.freeze({helmet:["head","neck"],cuirass:["torso","leftArm","rightArm","leftHand","rightHand"],greaves:["leftLeg","rightLeg","leftFoot","rightFoot"]});
  function gearRankMultiplier(rank="F"){return GEAR_RANK_MULTIPLIERS[String(rank||"F").toUpperCase()]||1;}
  function createWeapon(name,rank="F",rating=100,options={}){const r=String(rank||"F").toUpperCase(),value=Number(rating);if(!name||!GEAR_RANKS.includes(r)||!Number.isFinite(value)||value<=0)throw new Error("A weapon needs a name, valid F–S rank, and positive rating.");return {id:uid("weapon"),kind:"weapon",name:String(name),rank:r,rating:Math.round(value),enchantments:[],...clone(options)};}
  function createStaff(name,rank="F",rating=100,options={}){const r=String(rank||"F").toUpperCase(),value=Number(rating);if(!name||!GEAR_RANKS.includes(r)||!Number.isFinite(value)||value<=0)throw new Error("A staff needs a name, valid F–S rank, and positive rating.");return {id:uid("staff"),kind:"staff",name:String(name),rank:r,rating:Math.round(value),enchantments:[],...clone(options)};}
  function createArmor(name,rank="F",physicalRating=100,magicRating=50,options={}){const r=String(rank||"F").toUpperCase(),physical=Number(physicalRating),magic=Number(magicRating);if(!name||!GEAR_RANKS.includes(r)||!Number.isFinite(physical)||physical<=0||!Number.isFinite(magic)||magic<=0)throw new Error("Armor needs a name, valid F–S rank, and positive physical and magic ratings.");const durabilityMax=Math.max(1,Math.round((physical+magic*.5)*gearRankMultiplier(r)*2));return {id:uid("armor"),kind:"armor",name:String(name),rank:r,physicalRating:Math.round(physical),magicRating:Math.round(magic),durability:durabilityMax,maxDurability:durabilityMax,enchantments:[],...clone(options)};}
  function unitCanUseWeapons(unit) {
    if(unit?.canUseWeapons!==undefined)return unit.canUseWeapons===true;
    if(unit?.isHumanoid===true||unit?.isAdventurer===true||unit?.isDemonLord===true||unit?.id==="player")return true;
    const definition=creatureDefinitionById(unit?.unitKey||unit?.creatureDefinitionId);
    if(definition?.canUseWeapons!==undefined)return definition.canUseWeapons===true;
    if(definition?.isHumanoid!==undefined)return definition.isHumanoid===true;
    return !(unit?.unitKey||unit?.creatureSkillPools);
  }
  function preferredWeaponTypesForUnit(unit) {
    const roster=window.GameSkillCatalogue?.classes?.[unit?.classProgression?.currentClassId||unit?.classId]||null;
    if(Array.isArray(unit?.preferredWeaponTypes)&&unit.preferredWeaponTypes.length)return unit.preferredWeaponTypes;
    if(Array.isArray(roster?.preferredWeaponTypes)&&roster.preferredWeaponTypes.length)return roster.preferredWeaponTypes;
    const name=String(unit?.className||unit?.class_name||unit?.role||"").toLowerCase();
    if(/martial|monk|pugilist|brawler/.test(name))return ["Martial Gauntlet"];
    if(/gunner|gunslinger|artiller/.test(name))return ["Pistol","Rifle"];
    if(/archer|bowman|ranger|marksman|sniper/.test(name))return ["Great Bow","Recurve Bow","Short Bow"];
    if(/mage|wizard|sorcer|warlock/.test(name))return ["Staff","Wand"];
    if(/healer|support|priest|cleric/.test(name))return ["Staff","Wand","Sword and Shield"];
    if(/tank|guardian|knight|paladin|warden|defender/.test(name))return ["Sword and Shield","Long Sword","Spear"];
    if(/rogue|assassin|duelist|ninja/.test(name))return ["Dagger","Katana","Martial Gauntlet"];
    if(["ranged","archer","gunner"].includes(String(unit?.role||"").toLowerCase()))return ["Recurve Bow","Short Bow","Great Bow","Pistol","Rifle"];
    if(String(unit?.role||"").toLowerCase()==="mage")return ["Staff","Wand"];
    if(["healer","support"].includes(String(unit?.role||"").toLowerCase()))return ["Staff","Wand","Sword and Shield"];
    if(String(unit?.role||"").toLowerCase()==="tank")return ["Sword and Shield","Long Sword"];
    return ["Long Sword","Sword and Shield","Spear","Martial Gauntlet"];
  }
  function assignPreferredWeaponLoadout(unit,force=false) {
    if(!unit||unit.id==="player")return null;
    unit.equipment=unit.equipment&&typeof unit.equipment==="object"?unit.equipment:{};
    if(!unitCanUseWeapons(unit)){
      for(const slot of ["weapon","staff","mainHand","offHand"]){
        const item=unit.equipment[slot];
        if(item&&["weapon","staff"].includes(item.kind))unit.equipment[slot]=null;
      }
      return null;
    }
    if(!window.GameItemCatalog?.list)return null;
    const preferences=preferredWeaponTypesForUnit(unit);
    const existing=unit.equipment.weapon||unit.equipment.staff;
    if(existing){
      const existingType=String(existing.weaponType||"");
      if(preferences.includes(existingType)||!force)return existing;
      unit.equipment.weapon=null;unit.equipment.staff=null;
    }
    const items=[
      ...window.GameItemCatalog.list({kind:"weapon"}),
      ...window.GameItemCatalog.list({kind:"staff"})
    ];
    const rankOrder=["F","E","D","C","B","A","S"],desired=String(unit.classRank||unit.rank||"F").toUpperCase();
    const desiredIndex=Math.max(0,rankOrder.indexOf(desired));
    const available=items.filter(item=>rankOrder.indexOf(String(item.rank||"F").toUpperCase())<=desiredIndex);
    for(const type of preferences){
      const matches=available.filter(item=>String(item.weaponType||"")===type);
      if(!matches.length)continue;
      matches.sort((a,b)=>rankOrder.indexOf(String(b.rank||"F").toUpperCase())-rankOrder.indexOf(String(a.rank||"F").toUpperCase())||(Number(b.rating)||0)-(Number(a.rating)||0));
      const definition=matches[0],instance=window.GameItemCatalog.createInstance(definition.id);
      const slot=definition.kind==="staff"?"staff":"weapon";
      unit.equipment[slot]=instance;
      return instance;
    }
    return null;
  }
  function equipGear(unit,slot,item) {
    if(!unit||typeof unit!=="object")throw new Error("Choose a character to equip.");
    if(typeof item==="string")item=window.GameItemCatalog.createInstance(item);
    unit.equipment=unit.equipment&&typeof unit.equipment==="object"?unit.equipment:{};
    if(slot==="weapon"||slot==="staff"){
      if(item&&item.kind!==slot)throw new Error(slot==="staff"?"Staff slot requires a staff.":"Weapon slot requires a weapon.");
      if(item&&!unitCanUseWeapons(unit))throw new Error((unit.name||"This creature")+" cannot use humanoid weapons or staffs.");
      unit.equipment[slot]=item?clone(item):null;return clone(unit.equipment[slot]);
    }
    if(!Object.prototype.hasOwnProperty.call(ARMOR_SLOTS,slot))throw new Error("Armor slot must be helmet, cuirass, or greaves.");
    if(item&&item.kind!=="armor")throw new Error("Armor slots require armor.");
    unit.equipment[slot]=item?clone(item):null;return clone(unit.equipment[slot]);
  }
  function weaponEffectiveRating(weapon){const rating=weapon?.kind==="staff"?(weapon.rating??weapon.staffEffectRating):weapon?.rating;return weapon&&["weapon","staff"].includes(weapon.kind)?Math.max(0,Number(rating)||0):0;}
  function weaponFlatDamage(unit) {
    const weapon=unit?.equipment?.weapon;
    if(!weapon||weapon.kind!=="weapon"||String(weapon.weaponType||"").toLowerCase()==="wand")return 0;
    return weaponEffectiveRating(weapon)/100;
  }
  function staffRatingFor(unit) {
    const staff=unit?.equipment?.staff||(String(unit?.equipment?.weapon?.weaponType||"").toLowerCase()==="wand"?unit.equipment.weapon:null);
    return staff?weaponEffectiveRating(staff):0;
  }
  function staffEffectMultiplierFor(unit) {return 1+staffRatingFor(unit)/10000;}
  function weaponDamageMultiplier(unit,category="melee") {
    if(category==="magic"||category==="debuff"||category==="control")return staffEffectMultiplierFor(unit);
    return 1;
  }
  function physicalAttackPower(unit,skillCoefficient=1,count=1) {
    const base=Number(unit?.baseDamage??unit?.damage??1),weapon=weaponFlatDamage(unit);
    const power=combatStatValue(unit,"power",10).multiplier;
    return Math.max(0,Math.round((Math.max(0,base)+weapon)*power*Math.max(0,Number(skillCoefficient)||0)*Math.max(1,Number(count)||1)));
  }
  function spellAttackPower(unit,baseSpellDamage,count=1) {
    const magic=combatStatValue(unit,"magic",10).multiplier;
    return Math.max(0,Math.round(Math.max(0,Number(baseSpellDamage)||0)*magic*staffEffectMultiplierFor(unit)*Math.max(1,Number(count)||1)));
  }
  function skillEffectDuration(skill,actor,baseDuration) {
    const base=Math.max(0,Number(baseDuration)||0);if(!base)return 0;
    const action=String(skill?.actionType||"").toLowerCase();
    const utility=action==="support"&&!(Number(skill.baseHealing)>0||Number(skill.baseShield)>0)&&skill?.isMagical!==true;
    const stat=String(skill?.durationScalingStat||skill?.utilityScalingStat||(utility?"knowledge":"mana")).toLowerCase();
    const statValue=combatStatValue(actor,stat,10).value;
    const statScale=Math.max(.1,1+(statValue-10)*.01);
    const magical=!utility&&(action==="spell"||action==="control"||action==="debuff"||action==="support"||skill?.isMagical===true);
    const staffScale=magical?staffEffectMultiplierFor(actor):1;
    return Math.max(1,Math.round(base*statScale*staffScale));
  }
  function armorSlotForPart(part){for(const [slot,parts] of Object.entries(ARMOR_SLOTS))if(parts.includes(part))return slot;return null;}
  function armorRatingForPart(unit,part,category){const slot=armorSlotForPart(part),armor=slot?unit?.equipment?.[slot]:null;if(!armor||armor.kind!=="armor"||Number(armor.durability)<=0)return {armor:null,slot,rating:0};const raw=(category==="magic"||category==="debuff"||category==="control")?armor.magicRating:armor.physicalRating;return {armor,slot,rating:Math.round(Math.max(0,Number(raw)||0)*gearRankMultiplier(armor.rank))};}
  function resolveArmorDamage(unit,damage,weaponRating,category="melee",part=null,forcedRoll=null,durabilityDamageBase=null){const parts=Object.keys(BODY_PARTS),hitPart=part&&BODY_PARTS[part]?part:parts[Math.floor(Math.random()*parts.length)]||"torso",found=armorRatingForPart(unit,hitPart,category),armor=found.armor;if(!armor)return {damage:Math.max(0,Math.round(damage)),part:hitPart,armor:null,slot:found.slot,multiplier:1,roll:null,pierced:false,durabilityDamage:0};const attack=Math.max(0,Number(weaponRating)||0),defense=found.rating,ratio=defense>0?attack/defense:Infinity;let multiplier=0,roll=null,pierced=false;if(ratio>1.1){multiplier=1;pierced=true;}else if(ratio>=.9){roll=forcedRoll??(1+Math.floor(Math.random()*6));multiplier=roll<=2?.4:roll<=4?.7:.9;}else if(ratio>.8){roll=forcedRoll??(1+Math.floor(Math.random()*6));multiplier=roll<=3?.2:.4;}const durabilityScale=ratio>1.1?2.5:ratio>=.9?1.5:ratio>.8?1:.7,durabilityDamage=Math.max(1,Math.round(durabilityDamageBase!==null&&durabilityDamageBase!==undefined?Math.max(0,Number(durabilityDamageBase)||0):Math.max(0,Number(damage)||0)*durabilityScale));armor.durability=Math.max(0,Math.round((Number(armor.durability)||0)-durabilityDamage));return {damage:Math.max(0,Math.round((Number(damage)||0)*multiplier)),part:hitPart,armor:armor.name,slot:found.slot,armorRating:defense,weaponRating:attack,multiplier,roll,pierced,durabilityDamage,durability:armor.durability,maxDurability:armor.maxDurability};}
  function attackRatingFor(attacker,category,base=1){return Math.max(1,Math.round(Math.max(0,Number(base)||0)*100));}
  function defensiveWeaponProfile(unit){
    const weapon=unit?.equipment?.weapon||{},type=String(weapon.weaponType||weapon.type||weapon.name||"").toLowerCase();
    const block=Number(weapon.blockValue);
    const blockValue=Number.isFinite(block)?clamp(block,0,100):
      /sword and shield|short sword/.test(type)?100:
      /great sword|great axe|war hammer|halberd/.test(type)?72:
      /long sword|spear|axe|mace/.test(type)?58:
      /katana/.test(type)?38:/dagger/.test(type)?22:/bow|javelin|pistol|rifle/.test(type)?8:30;
    const agility=Number.isFinite(Number(weapon.parryAgility))?Number(weapon.parryAgility):/dagger/.test(type)?24:/katana/.test(type)?20:/sword and shield|short sword/.test(type)?14:/long sword/.test(type)?8:/great sword|great axe|war hammer|halberd/.test(type)?-12:0;
    return {weapon,blockValue,agility};
  }
function blockRatingFor(unit,category="melee") {
    const magical=category==="magic"||category==="debuff"||category==="control";
    const key=magical?"magicalBlockRating":"physicalBlockRating",shortKey=magical?"magic":"physical";
    const raw=unit?.[key]??unit?.blockRatings?.[shortKey]??unit?.stats?.[key]??unit?.baseStats?.[key];
    if(raw!==undefined&&raw!==null&&raw!=="")return clamp(Number(raw)||0,0,100);
    return 0;
  }
  function defensiveShieldBonus(unit) {
    const weapon=unit?.equipment?.weapon||{},shield=unit?.equipment?.shield||unit?.equipment?.offhand||unit?.shield;
    let bonus=Math.max(0,Number(weapon.shieldBlockBonus)||0)+Math.max(0,Number(shield?.blockBonus??unit?.shieldBlockBonus)||0);
    if(shield||weapon.hasShield===true)bonus+=12;
    if(hasStatus(unit,"fortified"))bonus+=22;
    if(Number(unit?.skillShield)>0)bonus+=8;
    return bonus;
  }
  function blockScoreBase(unit,category="melee") {
    const weapon=defensiveWeaponProfile(unit);
    return 18+weapon.blockValue*.52+blockRatingFor(unit,category)+defensiveShieldBonus(unit);
  }
    function defensiveReactionPreferences(unit){
    const p=unit?.playstyle||{},a=p.action_preferences||{},skills=p.skill_preferences||{};
    const name=String(unit?.className||unit?.class_name||unit?.role||"").toLowerCase();
    const tank=/tank|guardian|knight|paladin|warden|defender/.test(name);
    const mage=/mage|wizard|sorcer|warlock|witch/.test(name);
    const agile=/rogue|assassin|duelist|ninja|ranger|scout/.test(name);
    return {
      dodge:clamp(Number(a.dodge??skills.dodge??(agile?82:50)),0,100),
      block:clamp(Number(a.block??skills.block??(tank||mage?90:45)),0,100),
      parry:clamp(Number(a.parry??skills.parry??(agile?88:45)),0,100)
    };
  }
  function blockResolutionForScore(score,incomingDamage=100){
    const value=clamp(Number(score)||0,0,100),incoming=Math.max(1,Number(incomingDamage)||1);
    if(value>=81)return {outcome:"perfect_block",damageMultiplier:0,durabilityDamageBase:incoming*.05};
    if(value>=61)return {outcome:"blocked",damageMultiplier:.30,durabilityDamageBase:incoming*.30};
    if(value>=41)return {outcome:"blocked",damageMultiplier:.50,durabilityDamageBase:incoming*.50};
    if(value>=21)return {outcome:"blocked",damageMultiplier:.80,durabilityDamageBase:incoming*.80};
    return {outcome:"block_failed",damageMultiplier:1,durabilityDamageBase:incoming*1.5};
  }
  function isDedicatedGuardian(unit){
    if(!unit||unit.guardianDefense===false||unit.defensiveRole===false)return false;
    if(unit.tacticalDuty==="tank")return true;
    if(unit.guardianDefense===true||unit.defensiveRole===true)return true;
    const identity=String(unit.role||"")+" "+String(unit.className||unit.class_name||unit.class||"");
    if(/\b(tank|guardian|knight|paladin|warden|defender)\b/i.test(identity))return true;
    const behaviors=Array.isArray(unit.behaviors)?unit.behaviors:[];
    const action=unit.playstyle?.action_preferences||{},teamwork=unit.playstyle?.teamwork||{};
    const explicitlyDefensive=behaviors.includes("defensive")||behaviors.includes("guardian")||
      Number(action.guard)>=65||Number(action.intercept)>=65||Number(teamwork.protect_allies)>=65;
    return formationKind(unit)==="frontline"&&explicitlyDefensive;
  }
  function combatThreatScore(actor,targetId,turn=1){
    if(!actor||!targetId)return 0;
    const entry=actor.combatThreatByTarget?.[String(targetId)];
    if(!entry)return 0;
    const value=typeof entry==="number"?entry:Number(entry.value)||0;
    const lastTurn=typeof entry==="number"?turn:Number(entry.lastTurn??turn);
    const age=Math.max(0,Number(turn)-lastTurn);
    return Math.max(0,value*Math.pow(.88,age));
  }
  function recordCombatThreat(actor,target,amount,source="action",turn=1){
    const value=Math.max(0,Number(amount)||0);
    if(!actor||!target?.id||value<=0)return 0;
    actor.combatThreatByTarget=actor.combatThreatByTarget&&typeof actor.combatThreatByTarget==="object"?actor.combatThreatByTarget:{};
    const id=String(target.id),current=combatThreatScore(actor,id,turn),next=Math.min(100000,current+value);
    actor.combatThreatByTarget[id]={value:next,lastTurn:Number(turn)||1,source:String(source||"action")};
    return next;
  }
  const COMBAT_THREAT_ACTION_PROFILE=Object.freeze({
    damage:{weight:1,flat:0,duration:0},
    healing:{weight:.55,flat:8,duration:0},
    buff:{weight:.4,flat:12,duration:5},
    shield:{weight:.4,flat:8,duration:2},
    control:{weight:.3,flat:24,duration:12},
    debuff:{weight:.35,flat:16,duration:8},
    stealth:{weight:0,flat:58,duration:0},
    taunt:{weight:0,flat:36,duration:18}
  });
  function combatActionThreat(source,magnitude=0,duration=0){
    const key=String(source||"action").toLowerCase(),profile=COMBAT_THREAT_ACTION_PROFILE[key]||COMBAT_THREAT_ACTION_PROFILE.damage;
    const value=Math.max(0,Number(magnitude)||0),rounds=Math.max(0,Number(duration)||0);
    return Math.max(0,Math.round((profile.flat+value*profile.weight+rounds*profile.duration)*100)/100);
  }
  function combatUnitRankIndex(unit){
    const rank=String(unit?.rank??unit?.overallRank??"E").toUpperCase();
    return RANK_INDEX[rank]??RANK_INDEX.E;
  }
  function combatUnitLevel(unit){
    return Math.max(1,Math.floor(Number(unit?.level??unit?.characterLevel??unit?.classProgression?.currentClassLevel??unit?.currentClassLevel)||1));
  }
  function combatInitialThreat(target){
    if(!target)return 0;
    const size=Math.max(.1,Number(target.totalSize)||0,Number(target.size)||0,Number(target.count)||0);
    const rankMultiplier=1+combatUnitRankIndex(target)*.28;
    return Math.max(1,Math.round((8+18*Math.sqrt(size))*rankMultiplier));
  }
  function seedCombatThreatLedgers(b,player,allies=[]){
    if(!b)return 0;
    const defenders=[player,...(allies||[])].filter(unit=>unit&&unit.id&&unit.status!=="dead"&&unit.status!=="defeated");
    const invaders=(b.enemies||[]).filter(unit=>unit&&unit.id&&unit.status==="active"&&Number(unit.hp)>0);
    let seeded=0;
    for(const observer of [...defenders,...invaders]){
      const opponents=invaders.includes(observer)?defenders:invaders;
      for(const target of opponents){
        if(!target||target.id===observer.id||stealthEffectiveTier(target)>0)continue;
        recordCombatThreat(observer,target,combatInitialThreat(target),"opening_presence",Number(b.turn)||1);
        seeded++;
      }
    }
    return seeded;
  }
  function combatDangerAssessment(observer,target){
    if(!observer||!target)return {overmatched:false,rankGap:0,levelGap:0,levelRatio:1,severe:false,recognitionDelay:3};
    const rankGap=combatUnitRankIndex(target)-combatUnitRankIndex(observer);
    const observerLevel=combatUnitLevel(observer),targetLevel=combatUnitLevel(target);
    const levelGap=targetLevel-observerLevel,levelRatio=targetLevel/Math.max(1,observerLevel);
    const overranked=rankGap>=2;
    const overlevelled=levelGap>=10&&levelRatio>=2;
    const overmatched=overranked||overlevelled;
    const severe=rankGap>=3||(levelGap>=12&&levelRatio>=3);
    return {overmatched,overranked,overlevelled,rankGap,levelGap,levelRatio,severe,recognitionDelay:severe?2:3};
  }
  function recordCombatDangerObservation(observer,target,turn=1){
    const assessment=combatDangerAssessment(observer,target);
    if(!assessment.overmatched||!observer?.id||!target?.id)return {...assessment,recognized:false,newlyRecognized:false,observedTurns:0};
    observer.combatDangerIntel=observer.combatDangerIntel&&typeof observer.combatDangerIntel==="object"?observer.combatDangerIntel:{};
    const key=String(target.id),entry=observer.combatDangerIntel[key]||(observer.combatDangerIntel[key]={
      firstSeenTurn:Number(turn)||1,lastObservedTurn:null,observedTurns:0,recognitionDelay:assessment.recognitionDelay,recognized:false
    });
    entry.recognitionDelay=Math.max(2,Math.min(3,Number(entry.recognitionDelay)||assessment.recognitionDelay));
    if(Number(entry.lastObservedTurn)!==Number(turn)){
      entry.observedTurns=(Number(entry.observedTurns)||0)+1;
      entry.lastObservedTurn=Number(turn)||1;
    }
    let newlyRecognized=false;
    if(!entry.recognized&&entry.observedTurns>=entry.recognitionDelay){
      entry.recognized=true;entry.recognizedTurn=Number(turn)||1;newlyRecognized=true;
      const bonus=500+Math.max(0,assessment.rankGap)*180+Math.max(0,assessment.levelRatio-1)*180;
      recordCombatThreat(observer,target,bonus,"overmatched_danger",turn);
    }
    return {...assessment,recognized:!!entry.recognized,newlyRecognized,observedTurns:entry.observedTurns,recognitionDelay:entry.recognitionDelay};
  }
  function applyCombatTaunt(target,taunter,duration=1,turn=1){
    if(!target||!taunter?.id)return null;
    const rounds=Math.max(1,Math.floor(Number(duration)||1));
    const taunterId=taunter.id==="player"||taunter.isDemonLord===true?"demon-lord":String(taunter.id);
    applyStatusEffect(target,"taunted",{duration:rounds,source:taunterId,turn});
    target.tauntTargetId=taunterId;target.tauntExpiresTurn=(Number(turn)||1)+rounds-1;
    recordCombatThreat(target,taunter,combatActionThreat("taunt",0,rounds),"taunt",turn);
    return {targetId:target.id,taunterId,duration:rounds,expiresTurn:target.tauntExpiresTurn};
  }
  function combatTauntTargetId(unit,turn=1){
    if(!unit||!hasStatus(unit,"taunted"))return null;
    const id=unit.tauntTargetId||statusEffect(unit,"taunted")?.source||null;
    if(!id)return null;
    if(Number.isFinite(Number(unit.tauntExpiresTurn))&&Number(turn)>Number(unit.tauntExpiresTurn)){
      removeStatusEffect(unit,"taunted");unit.tauntTargetId=null;unit.tauntExpiresTurn=null;
      return null;
    }
    return String(id);
  }
  function recordCombatActionWitnessThreat(s,b,actor,affected,source,magnitude=0,duration=0,options={}){
    if(!s||!b||!actor?.id)return 0;
    const actorIsInvader=(b.enemies||[]).some(unit=>unit.id===actor.id);
    const observers=actorIsInvader?[s.player,...(s.units||[]).filter(unit=>unit.floorId===b.floorId)]:[...(b.enemies||[])];
    const actorPosition=actor===s.player?b.playerPosition:actor.position;
    const affectedPosition=affected===s.player?b.playerPosition:affected?.position;
    recordVeterancyContribution(s,actor,affected,source,magnitude,actorPosition,affectedPosition,Number(b.turn)||1);
    if(actor?.id==="player"||affected?.id==="player")b.playerContributedToCombat=true;
    const fullValue=combatActionThreat(source,magnitude,duration);
    if(fullValue<=0)return 0;
    let recorded=0;
    for(const observer of observers){
      if(!observer?.id||observer.id===actor.id||observer.status==="dead"||observer.status==="defeated"||Number(observer.hp)===0)continue;
      const isAffected=!!affected&&observer.id===affected.id;
      if(isAffected&&options.excludeAffected)continue;
      const observerPosition=observer===s.player?b.playerPosition:observer.position;
      const distanceToActor=observerPosition&&actorPosition?Math.max(Math.abs(observerPosition.x-actorPosition.x),Math.abs(observerPosition.y-actorPosition.y)):Infinity;
      const distanceToAffected=observerPosition&&affectedPosition?Math.max(Math.abs(observerPosition.x-affectedPosition.x),Math.abs(observerPosition.y-affectedPosition.y)):Infinity;
      if(!isAffected&&Math.min(distanceToActor,distanceToAffected)>4)continue;
      const scale=isAffected?1:Math.max(0,Number(options.witnessScale??.6));
      if(scale<=0)continue;
      recordCombatThreat(observer,actor,fullValue*scale,source,Number(b.turn)||1);recorded++;
    }
    return recorded;
  }
  function combatHealerPriorityScore(member,incomingThreat=0,turn=1){
    if(!member||member.status!=="active"||Number(member.hp)<=0)return -Infinity;
    const maxHp=Math.max(1,Number(member.maxHp)||1),hp=Math.max(0,Number(member.hp)||0),missing=maxHp-hp,ratio=hp/maxHp;
    if(missing<Math.max(5,maxHp*.06))return -Infinity;
    const recent=Number.isFinite(Number(member.lastDamagedTurn))&&Number(turn)-Number(member.lastDamagedTurn)<=1;
    const wounds=Array.isArray(member.wounds)?member.wounds:[];
    const woundPressure=Math.min(18,wounds.reduce((sum,wound)=>sum+Math.max(1,Number(wound.severity)||1)*2,0));
    const effects=Array.isArray(member.statusEffects)?member.statusEffects:[];
    const dangerous=effects.some(effect=>["bleeding","poisoned","burning","stunned","silenced","frozen","fracture","rended","wither"].includes(effect.key));
    const critical=ratio<=.25?36:ratio<=.4?20:ratio<=.6?8:0;
    return (1-ratio)*100+critical+(recent?14:0)+Math.min(24,Math.max(0,Number(incomingThreat)||0)*2)+woundPressure+(dangerous?12:0);
  }
  function chooseCombatHealerTarget(members,incomingThreatFor=()=>0,turn=1){
    return (members||[]).map(member=>({member,priority:combatHealerPriorityScore(member,incomingThreatFor(member),turn)}))
      .filter(item=>Number.isFinite(item.priority)).sort((a,b)=>b.priority-a.priority||a.member.hp-b.member.hp)[0]?.member||null;
  }
  function refreshRaidPartyDuties(party,members,turn=1,skillSystem=window.GameSkillSystem,skillCatalogue=window.GameSkillCatalogue){
    if(!party||!Array.isArray(members))return {assignments:{},changes:[]};
    const previous=party.dutyAssignments&&typeof party.dutyAssignments==="object"?party.dutyAssignments:{},assignments={},used=new Set(),changes=[];
    const active=members.filter(member=>member&&member.status==="active"&&Number(member.hp??1)>0);
    const hasHealingSkill=member=>{
      if(!skillSystem?.getUnlockedSkills||!skillCatalogue)return false;
      const skills=skillSystem.getUnlockedSkills(member,skillCatalogue)||[];
      return skills.some(skill=>skill?.actionType==="support"&&Number(skill.baseHealing)>0);
    };
    const capability=(member,duty)=>{
      const role=String(member.role||member.className||member.class_name||"").toLowerCase(),behaviors=Array.isArray(member.behaviors)?member.behaviors:[];
      if(duty==="tank"){
        if(/tank|guardian|knight|paladin|warden|defender/.test(role))return 100;
        if(behaviors.includes("guardian"))return 82;
        if(behaviors.includes("defensive")&&formationKind(member)==="frontline")return 76;
        if(formationKind(member)==="frontline")return 48;
        return 0;
      }
      if(duty==="healer"){
        if(role==="healer"||behaviors.includes("healer"))return 100;
        if(/cleric|priest|medic/.test(role))return 92;
        if(hasHealingSkill(member))return 78;
        return 0;
      }
      if(duty==="scout"){
        if(/rogue|assassin|scout|ninja/.test(role))return 100;
        if(behaviors.includes("scout")||behaviors.includes("recon"))return 84;
        if(stealthTierIndex(member)>0)return 68;
        return 0;
      }
      return 0;
    };
    for(const duty of ["tank","healer","scout"]){
      const key=duty+"Id",oldId=previous[key]||null;
      let assigned=active.find(member=>member.id===oldId&&!used.has(member.id)&&capability(member,duty)>0);
      if(!assigned){
        assigned=active.filter(member=>!used.has(member.id)).map(member=>({member,score:capability(member,duty)}))
          .filter(item=>item.score>0)
          .sort((a,b)=>b.score-a.score||(RANK_INDEX[String(b.member.rank||"F").toUpperCase()]??0)-(RANK_INDEX[String(a.member.rank||"F").toUpperCase()]??0))[0]?.member||null;
      }
      if(assigned){assignments[key]=assigned.id;used.add(assigned.id);}
      if(oldId&&oldId!==(assigned?.id||null)){
        const oldMember=members.find(member=>member.id===oldId);
        changes.push({duty,fromId:oldId,fromName:oldMember?.name||"a former party member",toId:assigned?.id||null,toName:assigned?.name||null,turn});
      }
    }
    for(const member of members)delete member.tacticalDuty;
    for(const [key,id] of Object.entries(assignments)){
      const member=members.find(candidate=>candidate.id===id);
      if(member)member.tacticalDuty=key.slice(0,-2);
    }
    party.dutyAssignments=assignments;
    party.dutyAssignmentsInitialized=true;
    return {assignments:clone(assignments),changes};
  }
  function setUnitDefensiveRole(s,id,enabled=true){
    const unit=id==="demon-lord"?s.player:(s.units||[]).find(v=>v.id===id)||(s.combat?.enemies||[]).find(v=>v.id===id);
    if(!unit)throw new Error("Choose an existing character to assign a defensive role.");
    unit.defensiveRole=!!enabled;
    return clone(unit);
  }
  function expectedBlockDamageMultiplier(defender,category="melee"){
    const base=blockScoreBase(defender,category);
    let total=0;
    for(let roll=0;roll<=34;roll++)total+=blockResolutionForScore(clamp(base+roll,0,100)).damageMultiplier;
    return total/35;
  }
  function resolveDefensiveReaction(attacker,target,options={}){
    const {category="melee",tracking=20,hitChance=50,projectileProfile={}}=options;
    const maxStamina=Number(target?.maxStamina)||effectiveMaxStamina(target)||100;
    if(!target||typeof target!=="object")return {reaction:"none",damageMultiplier:1,durabilityDamageBase:null};
    if(!Number.isFinite(target.stamina))target.stamina=maxStamina;
    const stamina=Number(target.stamina),stats=combatAttributes(target),prefs=defensiveReactionPreferences(target),weapon=defensiveWeaponProfile(target);
    const shielded=Number(target.skillShield)>0||hasStatus(target,"fortified");
    const guardians=(options.guardians||[]).filter(guardian=>guardian&&guardian.id!==target.id&&guardian.status==="active"&&Number(guardian.hp??1)>0&&
      guardian.position&&target.position&&guardian.position.x===target.position.x&&guardian.position.y===target.position.y&&isDedicatedGuardian(guardian));
    if(guardians.length){
      const costs={dodge:Math.max(10,maxStamina*.1),block:Math.max(6,maxStamina*.06),parry:Math.max(3,maxStamina*.03)};
      const candidates=[{type:"accept",defender:target,mitigation:0,utility:0,cost:0}];
      const addCandidate=(type,defender,preference,mitigation,cost,maxResource,resource)=>{
        if(resource<cost||mitigation<=0)return;
        const preferenceFactor=.9+clamp(Number(preference)||50,0,100)*.002;
        const reservePenalty=(cost/Math.max(1,maxResource))*.12+(cost/Math.max(1,resource))*.04;
        candidates.push({type,defender,mitigation,utility:mitigation*preferenceFactor-reservePenalty,cost});
      };
      const canDodge=stamina>=costs.dodge,canBlock=stamina>=costs.block,canParry=stamina>=costs.parry;
      const dodgeChance=clamp(12+((stats.speed+stats.evasion-projectileProfile.speed-tracking)*.25)+(stealthEffectiveTier(target)>0?35:0)+Math.min(5,(Number(target.teamworkBond)||0)*.05),0,85);
      if(canDodge)addCandidate("dodge",target,prefs.dodge,dodgeChance/100,costs.dodge,maxStamina,stamina);
      if(canBlock){
        const blockBase=blockScoreBase(target,category);
        let expected=0;for(let roll=0;roll<=34;roll++)expected+=blockResolutionForScore(clamp(blockBase+roll,0,100)).damageMultiplier;
        addCandidate("block",target,prefs.block,1-expected/35,costs.block,maxStamina,stamina);
      }
      if(canParry){
        const chance=clamp(35+(stats.speed-tracking)*.6+weapon.agility+(hitChance-50)*.12,5,90);
        addCandidate("parry",target,prefs.parry,1-(1-chance/100)*1.25,costs.parry,maxStamina,stamina);
      }
      for(const guardian of guardians){
        const guardianMax=Number(guardian.maxStamina)||effectiveMaxStamina(guardian)||100;
        if(!Number.isFinite(guardian.stamina))guardian.stamina=guardianMax;
        const guardianStamina=Number(guardian.stamina),guardianCost=Math.max(6,guardianMax*.06);
        if(guardianStamina<guardianCost)continue;
        const guardianStats=combatAttributes(guardian),guardianPrefs=defensiveReactionPreferences(guardian),guardianWeapon=defensiveWeaponProfile(guardian);
        const guardianShielded=Number(guardian.skillShield)>0||hasStatus(guardian,"fortified");
        const blockBase=blockScoreBase(guardian,category);
        let expected=0;for(let roll=0;roll<=34;roll++)expected+=blockResolutionForScore(clamp(blockBase+roll,0,100)).damageMultiplier;
        addCandidate("guardian_block",guardian,guardianPrefs.block,1-expected/35,guardianCost,guardianMax,guardianStamina);
      }
      candidates.sort((a,b)=>b.utility-a.utility||a.cost-b.cost||(a.type==="guardian_block"?1:0));
      const selected=candidates[0];
      if(!selected||selected.type==="accept")return {reaction:"none",damageMultiplier:1,durabilityDamageBase:null};
      if(selected.type==="guardian_block"){
        const guardian=selected.defender,guardianMax=Number(guardian.maxStamina)||effectiveMaxStamina(guardian)||100;
        const guardianStats=combatAttributes(guardian),guardianWeapon=defensiveWeaponProfile(guardian);
        guardian.stamina=Math.max(0,Number(guardian.stamina)-selected.cost);
        const score=clamp(blockScoreBase(guardian,category)+Math.random()*34,0,100);
        return {reaction:"guardian_block",guardianBlock:true,guardianId:guardian.id,guardianName:guardian.name||guardian.className||"Guardian",staminaSpent:selected.cost,...blockResolutionForScore(score,options.incomingDamage),blockScore:score,guardianStamina:guardian.stamina,guardianMaxStamina:guardianMax};
      }
      if(selected.type==="dodge"){
        target.stamina=Math.max(0,stamina-selected.cost);
        if(Math.random()*100<dodgeChance)return {reaction:"dodge",outcome:"dodged",damageMultiplier:0,dodgeChance,durabilityDamageBase:0};
        return {reaction:"dodge",outcome:"dodge_failed",damageMultiplier:1,dodgeChance,durabilityDamageBase:null};
      }
      if(selected.type==="block"){
        target.stamina=Math.max(0,stamina-selected.cost);
        const score=clamp(18+weapon.blockValue*.52+stats.speed*.12+stats.evasion*.08+(shielded?22:0)+Math.random()*34,0,100);
        return {reaction:"block",...blockResolutionForScore(score,options.incomingDamage),blockScore:score};
      }
      target.stamina=Math.max(0,stamina-selected.cost);
      const parryChance=clamp(35+(stats.speed-tracking)*.6+weapon.agility+(hitChance-50)*.12,5,90);
      if(Math.random()*100<parryChance){
        target.stamina=Math.max(0,Number(target.stamina)-Math.max(0,costs.dodge-costs.parry));
        const counterCategory=target.role==="mage"?"magic":category==="ranged"?"ranged":"melee";
        const counterPhysical=counterCategory==="melee"||counterCategory==="ranged";
        const counterBase=counterPhysical?physicalAttackPower(target,.5,target.count):spellAttackPower(target,Number(target.baseSpellDamage??target.damage??1)*.5,target.count);
        const counterRaw=rollDamage(counterBase);
        const counterArmor=resolveArmorDamage(attacker,counterRaw,attackRatingFor(target,counterCategory,counterBase),counterCategory),counterDamage=Math.max(1,Math.round(Number(counterArmor.damage)||0));
        attacker.hp=Math.max(0,Number(attacker.hp??attacker.maxHp??1)-counterDamage);
        if(attacker.hp<=0){attacker.status="defeated";attacker.icon="💀";}
        return {reaction:"parry",outcome:"parried",damageMultiplier:0,durabilityDamageBase:Math.max(1,Number(options.incomingDamage)||1)*.05,counterDamage,counterArmor:counterArmor.armor};
      }
      return {reaction:"parry",outcome:"parry_failed",damageMultiplier:1.25,durabilityDamageBase:Math.max(1,Number(options.incomingDamage)||1)*1.25,parryChance};
    }

    const canDodge=stamina>=Math.max(10,maxStamina*.1),canBlock=stamina>=Math.max(6,maxStamina*.06),canParry=stamina>=Math.max(3,maxStamina*.03);
    const weights={
      dodge:canDodge?Math.max(0,18+prefs.dodge*.55+stats.evasion*.18-stats.speed*.05):0,
      block:canBlock?Math.max(0,12+prefs.block*.55+weapon.blockValue*.42+(shielded?22:0)):0,
      parry:canParry?Math.max(0,8+prefs.parry*.55+weapon.agility+stats.speed*.2):0
    };
    if(!canDodge&&!canBlock&&!canParry)return {reaction:"none",damageMultiplier:1,durabilityDamageBase:null};
    const total=weights.dodge+weights.block+weights.parry;let pick=Math.random()*Math.max(1,total),reaction="none";
    for(const key of ["dodge","block","parry"]){pick-=weights[key];if(pick<0){reaction=key;break;}}
    if(reaction==="none")return {reaction,damageMultiplier:1,durabilityDamageBase:null};
    const costs={dodge:Math.max(10,maxStamina*.1),block:Math.max(6,maxStamina*.06),parry:Math.max(3,maxStamina*.03)};
    target.stamina=Math.max(0,stamina-costs[reaction]);
    if(reaction==="dodge"){
      const chance=clamp(12+((stats.speed+stats.evasion-projectileProfile.speed-tracking)*.25)+(stealthEffectiveTier(target)>0?35:0)+Math.min(5,(Number(target.teamworkBond)||0)*.05),0,85);
      if(Math.random()*100<chance)return {reaction,outcome:"dodged",damageMultiplier:0,dodgeChance:chance,durabilityDamageBase:0};
      return {reaction,outcome:"dodge_failed",damageMultiplier:1,dodgeChance:chance,durabilityDamageBase:null};
    }
    if(reaction==="block"){
      const score=clamp(18+weapon.blockValue*.52+stats.speed*.12+stats.evasion*.08+Math.random()*34,0,100);
      return {reaction,...blockResolutionForScore(score,options.incomingDamage),blockScore:score};
    }
    const parryChance=clamp(35+(stats.speed-tracking)*.6+weapon.agility+(hitChance-50)*.12,5,90);
    if(Math.random()*100<parryChance){
      target.stamina=Math.max(0,Number(target.stamina)-Math.max(0,costs.dodge-costs.parry));
      const counterCategory=target.role==="mage"?"magic":category==="ranged"?"ranged":"melee";
      const counterPhysical=counterCategory==="melee"||counterCategory==="ranged";
      const counterBase=counterPhysical?physicalAttackPower(target,.5,target.count):spellAttackPower(target,Number(target.baseSpellDamage??target.damage??1)*.5,target.count);
      const counterRaw=rollDamage(counterBase);
      const counterArmor=resolveArmorDamage(attacker,counterRaw,attackRatingFor(target,counterCategory,counterBase),counterCategory),counterDamage=Math.max(1,Math.round(Number(counterArmor.damage)||0));
      attacker.hp=Math.max(0,Number(attacker.hp??attacker.maxHp??1)-counterDamage);
      if(attacker.hp<=0){attacker.status="defeated";attacker.icon="💀";}
      return {reaction,outcome:"parried",damageMultiplier:0,durabilityDamageBase:Math.max(1,Number(options.incomingDamage)||1)*.05,counterDamage,counterArmor:counterArmor.armor};
    }
    return {reaction,outcome:"parry_failed",damageMultiplier:1.25,durabilityDamageBase:Math.max(1,Number(options.incomingDamage)||1)*1.25,parryChance};
  }
  function resolveCombatAttackCheck(attacker,target,options={}) {
    const {category="melee",distance=1,range=1,clearShot=true,light=1,accuracyModifier=0}=options;
    const hit=combatHitChance(attacker,target,{category,distance,range,clearShot,light,accuracyModifier});
    const forcedHit=!!hit.alwaysHit;
    const physicalMissPenalty=options.physicalMissPenalty??(category==="melee"||category==="ranged");
    const adjusted=forcedHit?100:clamp(hit.chance+(Math.random()*10-5)-(physicalMissPenalty?10:0),0,100);
    const roll=Math.random()*100;
    if(roll>=95)return {outcome:"critical_miss",hitChance:adjusted,dodgeChance:0,damageMultiplier:0,modifiers:hit.modifiers};
    const glancing=roll>adjusted;
    const profile=PROJECTILE_PROFILES[category==="magic"||category==="debuff"||category==="control"?"magic":category==="ranged"?"ranged":"melee"];
    const attackerStats=combatAttributes(attacker),attackKind=category==="magic"||category==="debuff"||category==="control"?"magic":category==="ranged"?"ranged":"melee";
    const tracking=attackKind==="magic"?attackerStats.trackingMagic:attackKind==="ranged"?attackerStats.trackingPhysical:profile.tracking;
    const incoming=Number(options.incomingDamage)||Math.max(1,Number(attacker?.damage)||1);
    const reaction=resolveDefensiveReaction(attacker,target,{category,tracking,hitChance:adjusted,projectileProfile:profile,incomingDamage:incoming,guardians:options.guardians||[]});
    if(reaction.guardianBlock){
      const guardian=(options.guardians||[]).find(candidate=>candidate?.id===reaction.guardianId);
      if(guardian)recordCombatThreat(attacker,guardian,Math.max(6,incoming*1.2),"guardian_intercept",Number(options.turn??attacker.currentTurn)||1);
    }
    const base={hitChance:adjusted,dodgeChance:reaction.dodgeChance||0,modifiers:hit.modifiers,projectile:{...profile,tracking},...reaction};
    if(reaction.outcome==="dodged"||reaction.outcome==="perfect_block"||reaction.outcome==="parried")return {...base,damageMultiplier:0};
    return {...base,outcome:reaction.outcome|| (glancing?"glancing":"hit"),damageMultiplier:(glancing?.5:1)*(reaction.damageMultiplier??1)};
  }
  function rollDamage(base) {
    return Math.max(0,Math.round(Number(base||0)*(0.85+Math.random()*.3)));
  }
  function formationDamage(attacker,target,attackerPosition,{ranged=false,aoe=false,protectors=[]}={}) {
    const face=attackFace(target,attackerPosition),atk=formationKind(attacker),def=formationKind(target);
    const protectedBackline=def==="backline"&&face==="front"&&!ranged&&!aoe&&protectors.some(p=>p.id!==target.id&&p.status==="active"&&p.hp>0&&p.position?.x===target.position?.x&&p.position?.y===target.position?.y&&formationKind(p)==="frontline");
    if(protectedBackline)return {damage:0,face,reason:"A suitable frontline is protecting the backline."};
    let multiplier=1;
    if(face==="front"&&atk==="frontline")multiplier=.7;
    if(face==="flank"&&atk==="backline")multiplier=1.25;
    if(face==="backstab"&&(atk==="frontline"||atk==="backstab"))multiplier=1.25;
    if(face==="backstab"&&atk==="backline")multiplier=1.75;
    return {damage:multiplier,face,reason:null};
  }
  function craftItem(s,key,count=1) {
    const r=RECIPES[key];if(!r)throw new Error("Unknown recipe.");
    if(!Number.isInteger(count)||count<1||count>99)throw new Error("Invalid crafting quantity.");
    for(const [mat,n] of Object.entries(r.materials))if((s.inventory.materials[mat]||0)<n*count)throw new Error(`Not enough ${mat}.`);
    spendAP(s,r.ap*count);
    for(const [mat,n] of Object.entries(r.materials))s.inventory.materials[mat]-=n*count;
    if(r.kind==="currency"){s.inventory.gold=Math.max(0,Number(s.inventory.gold)||0)+r.amount*count;}
    else {const existing=s.inventory.items.find(i=>i.key===key);if(existing)existing.count+=count;else s.inventory.items.push({id:uid("item"),key,name:r.name,kind:r.kind,rank:r.rank||null,count});}
    addEvent(s,"crafting",`Crafted ${count} × ${r.name}.`);return clone(s.inventory);
  }
  const VASSAL_BASELINE_RACE_FAMILIES=Object.freeze({
    human:"human",slime:"slime",elf:"elf",dark_elf:"elf",dwarf:"dwarf",
    orc:"oni",goblin:"fairy",dragon:"dragon",vampire:"vampiric",
    fairy:"fairy",fallen_angel:"fallen_angel"
  });
  function medianPositive(values){
    const sorted=(values||[]).map(Number).filter(value=>Number.isFinite(value)&&value>0).sort((a,b)=>a-b);
    if(!sorted.length)return 0;
    const middle=Math.floor(sorted.length/2);
    return sorted.length%2?sorted[middle]:(sorted[middle-1]+sorted[middle])/2;
  }
  function normalizedCreatureFamilyHealth(family){
    const rankStat=CHARACTER_STAT_RANK_MULTIPLIER;
    const roots=Object.values(UNIT_CATALOG).filter(definition=>
      Number(definition?.evolution)===0&&
      String(definition?.raceFamily||definition?.raceSummonRequirement||definition?.race||"").toLowerCase()===family
    );
    return medianPositive(roots.map(definition=>{
      const rank=String(definition.rank||"E").toUpperCase();
      const overall=1+((RANK_INDEX[rank]??1)-1)*.12;
      const statMultiplier=rankStat[rank]??1;
      return Number(definition.hp)/(statMultiplier*overall);
    }));
  }
  const VASSAL_HUMAN_FAMILY_NORMALIZED_HP=normalizedCreatureFamilyHealth("human")||Number(HUMAN_BASE_DEFINITION.hp)||45;
  function vassalRaceBaseHp(race,fallback=45,size=1,damage=1,role=""){
    const family=VASSAL_BASELINE_RACE_FAMILIES[String(race||"human").toLowerCase()]||String(race||"human").toLowerCase();
    if(family==="human")return Math.max(1,Number(HUMAN_BASE_DEFINITION.hp)||45);
    const normalized=normalizedCreatureFamilyHealth(family);
    if(!(normalized>0&&VASSAL_HUMAN_FAMILY_NORMALIZED_HP>0))return Math.max(1,Math.round(Number(fallback)||45));
    const bodySize=Math.max(.1,Math.min(10,Number(size)||1));
    const sizeFactor=.75+bodySize*.25;
    const authoredDamage=Math.max(1,Number(damage)||1);
    const damageFactor=1+Math.min(.45,Math.max(0,authoredDamage-1)*.025);
    const roleFactor=String(role||"").toLowerCase()==="tank"?1.25:1;
    return Math.max(1,Math.round(Number(HUMAN_BASE_DEFINITION.hp)*normalized/VASSAL_HUMAN_FAMILY_NORMALIZED_HP*sizeFactor*damageFactor*roleFactor));
  }
  const VASSAL_RACE_BASELINES=Object.freeze({
    human:{hp:vassalRaceBaseHp("human"),damage:1,baseDamage:1,speed:Number(HUMAN_BASE_DEFINITION.speed),range:Number(HUMAN_BASE_DEFINITION.range),size:Number(HUMAN_BASE_DEFINITION.size),role:HUMAN_BASE_DEFINITION.role,isHumanoid:true,canUseWeapons:true},
    slime:{hp:vassalRaceBaseHp("slime",45,1,1,"tank"),damage:1,baseDamage:1,speed:10,range:1,size:1,role:"tank",isHumanoid:false,canUseWeapons:false},
    elf:{hp:vassalRaceBaseHp("elf",45,1,1,"ranged"),damage:1,baseDamage:1,speed:42,range:2,size:1,role:"ranged",isHumanoid:true,canUseWeapons:true},
    dark_elf:{hp:vassalRaceBaseHp("dark_elf",45,1,1,"ranged"),damage:1,baseDamage:1,speed:38,range:2,size:1,role:"ranged",isHumanoid:true,canUseWeapons:true},
    dwarf:{hp:vassalRaceBaseHp("dwarf",45,1.1,1,"tank"),damage:1,baseDamage:1,speed:18,range:1,size:1.1,role:"tank",isHumanoid:true,canUseWeapons:true},
    orc:{hp:vassalRaceBaseHp("orc",45,1.2,1,"tank"),damage:1,baseDamage:1,speed:22,range:1,size:1.2,role:"tank",isHumanoid:true,canUseWeapons:true},
    goblin:{hp:vassalRaceBaseHp("goblin",45,.8,1,"rogue"),damage:1,baseDamage:1,speed:38,range:1,size:.8,role:"rogue",isHumanoid:true,canUseWeapons:true},
    dragon:{hp:vassalRaceBaseHp("dragon",45,2,15,"mage"),damage:15,baseDamage:15,speed:35,range:2,size:2,role:"mage",isHumanoid:false,canUseWeapons:false},
    vampire:{hp:vassalRaceBaseHp("vampire",45,1,1,"rogue"),damage:1,baseDamage:1,speed:36,range:1,size:1,role:"rogue",isHumanoid:true,canUseWeapons:true},
    fairy:{hp:vassalRaceBaseHp("fairy",45,.6,1,"mage"),damage:1,baseDamage:1,speed:52,range:2,size:.6,role:"mage",isHumanoid:true,canUseWeapons:true},
    fallen_angel:{hp:vassalRaceBaseHp("fallen_angel",45,1,1,"mage"),damage:1,baseDamage:1,speed:32,range:2,size:1,role:"mage",isHumanoid:true,canUseWeapons:true}
  });
  const VASSAL_RANK_MULTIPLIER=Object.freeze({F:.75,E:1,D:1.25,C:1.6,B:2.1,A:2.8,S:3.8});
  const VASSAL_ELF_AP_RATE=.02;
  const VASSAL_ELF_AP_PERCENT_CAP=.60;
  const VASSAL_ELF_AP_OVERFLOW_COST=200;
  const VASSAL_FAIRY_AP_RATE=Object.freeze({F:.015,E:.02,D:.025,C:.03,B:.04,A:.05,S:.06});
  const VASSAL_FALLEN_AP_RATE=Object.freeze({F:.02,E:.025,D:.03,C:.04,B:.05,A:.06,S:.08});
  const VASSAL_FAIRY_AP_MIN=200;
  const VASSAL_FALLEN_AP_MIN=250;
  const VASSAL_SACRIFICE_AP_MIN=Object.freeze({F:20,E:40,D:80,C:200,B:500,A:1200,S:3000});
  const VASSAL_CHALLENGE_METHODS=Object.freeze({oni:"oni_submission",slime:"slime_absorption",beast:"beast_sympathy",dragon:"dragon_domination",fallen_angel:"fallen_angel_convert"});
  function vassalCapacityForLevel(level){return 5+Math.floor(Math.max(0,(Number(level)||3)-3)/2)*5;}
  function vassalRankIndex(unit){const rank=String(unit?.rank||"F").toUpperCase();return Math.max(0,CHARACTER_STAT_RANKS.indexOf(rank));}
  function vassalApRankCost(table,s,unit,minimum=1){
    const rank=String(unit?.rank||"F").toUpperCase(),rate=Number(table[rank]||table.F||0);
    return Math.max(minimum,Math.ceil(Math.max(1,Number(s?.player?.apMax)||100)*rate));
  }
  function activeElfCovenants(s){return (s?.vassals||[]).filter(v=>v.method==="elven_covenant"&&v.status!=="dead"&&v.status!=="released");}
  function elfCovenantApTotals(s){
    let rate=0,fixed=0;
    for(const v of activeElfCovenants(s)){
      const hasRate=v.apCapacityRate!==undefined&&v.apCapacityRate!==null;
      const hasFlat=v.apCapacityFlat!==undefined&&v.apCapacityFlat!==null;
      if(hasRate)rate+=Math.max(0,Number(v.apCapacityRate)||0);
      if(hasFlat)fixed+=Math.max(0,Number(v.apCapacityFlat)||0);
      if(!hasRate&&!hasFlat)fixed+=Math.max(0,Number(v.apCapacityPenalty)||0);
    }
    return {rate:Math.min(VASSAL_ELF_AP_PERCENT_CAP,rate),fixed};
  }
  function elfCovenantBaseAp(s){
    const current=Math.max(1,Number(s?.player?.apMax)||100),known=Number(s?.player?.baseApMax);
    if(Number.isFinite(known)&&known>0)return known;
    const totals=elfCovenantApTotals(s);
    return Math.max(1,Math.ceil((current+totals.fixed)/Math.max(.01,1-totals.rate)));
  }
  function nextElfCovenantApCost(s){
    const totals=elfCovenantApTotals(s),base=elfCovenantBaseAp(s),remaining=Math.max(0,VASSAL_ELF_AP_PERCENT_CAP-totals.rate);
    if(remaining>0){const rate=Math.min(VASSAL_ELF_AP_RATE,remaining);return {rate,flat:0,base,penalty:Math.ceil(base*rate),currentRate:totals.rate};}
    return {rate:0,flat:VASSAL_ELF_AP_OVERFLOW_COST,base,penalty:VASSAL_ELF_AP_OVERFLOW_COST,currentRate:totals.rate};
  }
  function dominationStatRank(character,stat){
    const rank=String(character?.statRanks?.[stat]??character?.stats?.[stat]??character?.[stat.toLowerCase()+"Rank"]??character?.rank??"F").toUpperCase();
    const index=CHARACTER_STAT_RANKS.indexOf(rank);
    return {rank:index>=0?rank:"F",index:index>=0?index:0};
  }
  function dominationPlayerStatRank(player,stat){
    // The Demon Lord's attribute set is smaller than a creature's: Body represents both
    // creature Power and Body, while Magic represents both creature Magic and Mana.
    const playerStat=({Power:"Body",Body:"Body",Magic:"Magic",Mana:"Magic",Knowledge:"Knowledge"})[stat]||stat;
    const raw=player?.statRanks?.[playerStat]??player?.stats?.[playerStat]??player?.[playerStat.toLowerCase()+"Rank"]??null;
    const rank=String(raw||"F").toUpperCase(),index=CHARACTER_STAT_RANKS.indexOf(rank);
    return index>=0?{rank,index}:{rank:"F",index:0};
  }
  const DOMINATION_RANK_PRESSURE=Object.freeze([4,6,8,10,13,16,22,30,42,58,70,82,92]);
  function dominationRankPressure(gap){return DOMINATION_RANK_PRESSURE[clamp(Math.round(gap),-6,6)+6];}
  function dominationAdvantageTier(gap){
    if(gap<=-4)return "PATHETIC";
    if(gap<=-2)return "INFERIOR";
    if(gap<=1)return "EQUALS";
    if(gap<=3)return "SUPERIOR";
    return "DOMINATING";
  }
  const DOMINATION_STANCES=Object.freeze({
    challenge:{title:"Open Challenge",prompt:"The target squares up and dares you to prove that your strength is greater than theirs.",testStat:"Power",weakTo:["physical_overwhelm"],resists:["overawe"],pressure:18},
    guard:{title:"Defensive Guard",prompt:"The target closes off obvious openings and waits for you to waste your strength against their defense.",testStat:"Body",weakTo:["body_guard"],resists:["physical_overwhelm","mana_surge"],pressure:16},
    feint:{title:"False Opening",prompt:"The target presents a tempting opening, watching to see whether you will commit carelessly.",testStat:"Knowledge",weakTo:["body_guard"],resists:["overawe"],pressure:18},
    defiance:{title:"Defiant Authority",prompt:"The target tries to turn the contest into a battle of wills, refusing to acknowledge your authority.",testStat:"Magic",weakTo:["overawe"],resists:["feint"],pressure:18},
    withdraw:{title:"Measured Withdrawal",prompt:"The target gives ground and tries to make you chase their terms instead of imposing your own.",testStat:"Mana",weakTo:["mana_surge"],resists:["body_guard"],pressure:14},
    counter:{title:"Adaptive Counter",prompt:"The target has started reading your habits and is preparing for the tactic you relied on most recently.",testStat:"Last",weakTo:["feint"],resists:[],counterLastAction:true,pressure:21},
    desperation:{title:"Desperate Resistance",prompt:"Their resolve is nearly broken. They abandon their careful approach and make one desperate attempt to resist.",testStat:"Power",weakTo:["physical_overwhelm"],resists:["mana_surge"],pressure:20}
  });
  const DOMINATION_ACTIONS=Object.freeze([
    {id:"physical_overwhelm",name:"Dominate",stat:"Power"},
    {id:"body_guard",name:"Endure",stat:"Body"},
    {id:"overawe",name:"Overwhelm",stat:"Magic"},
    {id:"mana_surge",name:"Mana Surge",stat:"Mana"},
    {id:"feint",name:"Feint",stat:"Knowledge"},
    {id:"random",name:"Unpredictable",stat:"Random"}
  ]);
  function prepareDominationRound(c,target){
    c.stance=dominationStanceFor(c,target);
    const stance=DOMINATION_STANCES[c.stance]||DOMINATION_STANCES.challenge;
    const guaranteed=stance.weakTo[0]||"physical_overwhelm";
    const options=DOMINATION_ACTIONS.filter(action=>action.id!==guaranteed&&action.stat!=="Random");
    c.guaranteedCounter=guaranteed;
    c.randomCounter=options[Math.floor(Math.random()*options.length)]?.id||"body_guard";
  }
  function dominationPersonality(target){
    const values=[target?.personality,target?.personalityType,target?.disposition,target?.temperament,target?.behavior,...(Array.isArray(target?.personalityTraits)?target.personalityTraits:[]),...(Array.isArray(target?.traits)?target.traits:[])];
    const known=new Set(["proud","brave","aggressive","bloodthirsty","cowardly","cautious","smart","cunning","greedy","loyal","protective","disciplined","ambitious"]);
    for(const value of values){const key=String(typeof value==="object"?(value?.key||value?.id||value?.name||""):value||"").toLowerCase().replace(/[ -]/g,"_");if(known.has(key))return key;}
    const race=String(target?.race||target?.unitKey||"").toLowerCase().replace(/[ -]/g,"_");
    return ({dragon:"proud",oni:"aggressive",vampire:"cunning",vampiric:"cunning",elf:"disciplined",dwarf:"stubborn",human:"cautious",fairy:"cunning"})[race]||"proud";
  }
  function dominationStanceFor(c,target){
    if(Number(c.resolve)<=25)return "desperation";
    if(Number(c.repeatedActionCount)>=1&&Number(c.round)>1&&Number(c.round)<5)return "counter";
    const personality=c.personality||dominationPersonality(target);
    const sequences={
      proud:["challenge","defiance","guard","challenge","desperation"],
      brave:["challenge","defiance","counter","challenge","desperation"],
      aggressive:["challenge","challenge","counter","defiance","desperation"],
      bloodthirsty:["challenge","defiance","counter","challenge","desperation"],
      cowardly:["guard","withdraw","feint","counter","desperation"],
      cautious:["challenge","guard","feint","counter","desperation"],
      smart:["feint","guard","counter","defiance","desperation"],
      cunning:["feint","guard","counter","defiance","desperation"],
      greedy:["challenge","feint","counter","guard","desperation"],
      loyal:["guard","defiance","counter","guard","desperation"],
      protective:["guard","challenge","counter","guard","desperation"],
      disciplined:["guard","defiance","counter","guard","desperation"],
      ambitious:["challenge","feint","counter","defiance","desperation"]
    };
    const sequence=sequences[personality]||sequences.proud;
    return sequence[Math.min(sequence.length-1,Math.max(0,(Number(c.round)||1)-1))];
  }
  function dominationPrompt(s,c){
    const target=vassalTargetById(s,c.targetId),stance=DOMINATION_STANCES[c.stance]||DOMINATION_STANCES.challenge;
    const testStat=stance.testStat==="Last"?(c.lastResolvedStat||"Power"):stance.testStat||"Power";
    const playerTest=dominationPlayerStatRank(s.player,testStat),targetTest=dominationStatRank(target,testStat),statGap=playerTest.index-targetTest.index;
    const actions=DOMINATION_ACTIONS.map(action=>({...action,available:true,playerRank:action.stat==="Random"?"RANDOM":dominationPlayerStatRank(s.player,action.stat).rank}));
    return {system:"domination",title:"Domination",targetId:c.targetId,race:c.race,targetName:target?.name||c.targetName||"Target",targetRace:target?.race||"unknown",targetRank:target?.rank||"F",personality:c.personality,round:c.round,rounds:5,status:c.status,resolve:c.resolve,maxResolve:c.maxResolve,strain:c.strain,maxStrain:c.maxStrain,momentum:c.momentum,prompt:stance.prompt,phase:stance.title,testStat,targetTestRank:targetTest.rank,advantageTier:dominationAdvantageTier(statGap),statGap,worldTurnsPassed:Number(c.worldTurnsPassed)||0,history:clone(c.history||[]),actions,result:c.result||""};
  }
  function finishDominationChallenge(s,c,target,success,result){
    c.status=success?"won":"lost";c.result=result;
    if(success){
      try{const v=completeVassalRecruitment(s,c.targetId,{challengeComplete:true});c.vassalId=v.id;c.result=result+" "+target.name+" became your vassal.";}
      catch(error){c.status="lost";c.result=error?.message||String(error);}
    }
    addEvent(s,"vassal",c.result,{targetId:c.targetId,method:"dragon_domination",status:c.status,resolve:c.resolve,strain:c.strain});
    return getVassalChallengePrompt(s);
  }
  function advanceDragonDomination(s,c,target,choice){
    if(!c.guaranteedCounter||!c.randomCounter)prepareDominationRound(c,target);
    const action=DOMINATION_ACTIONS.find(item=>item.id===choice),isFinisher=choice==="final_submission";
    if((!action&&!isFinisher)||(isFinisher&&Number(c.resolve)>20))throw new Error("Choose an available Domination action.");
    const stance=DOMINATION_STANCES[c.stance]||DOMINATION_STANCES.challenge;
    const randomStats=["Power","Body","Magic","Mana","Knowledge"],resolvedStat=action?.stat==="Random"?randomStats[Math.floor(Math.random()*randomStats.length)]:action?.stat||"Power";
    const playerStat=dominationPlayerStatRank(s.player,resolvedStat),targetStat=dominationStatRank(target,resolvedStat),gap=playerStat.index-targetStat.index,pressure=dominationRankPressure(gap);
    let damage=0;
    if(isFinisher)damage=Number(c.resolve)||0;
    else if(choice==="physical_overwhelm")damage=pressure;
    else if(choice==="body_guard")damage=Math.max(3,Math.round(pressure*.42));
    else if(choice==="overawe")damage=Math.round(pressure*.72);
    else if(choice==="mana_surge")damage=Math.round(pressure*.86);
    else if(choice==="feint")damage=Math.max(6,Math.round(pressure*.68));
    else if(choice==="random")damage=Math.max(3,Math.round(pressure*.82));
    const weak=choice===c.guaranteedCounter||choice===c.randomCounter,resisted=stance.resists.includes(choice)||(stance.counterLastAction&&choice===c.lastAction);
    let matchup=weak?1.22:(resisted ? .68 : 1);
    if(choice==="physical_overwhelm"&&gap>=3&&!weak)matchup=Math.max(matchup,.9);
    const repeated=choice===c.lastAction?(Number(c.repeatedActionCount)||0)+1:0;
    const repetitionBase=choice==="physical_overwhelm"&&gap>=3?.92:.82;
    const repetitionMultiplier=Math.max(.48,Math.pow(repetitionBase,repeated));
    const momentumMultiplier=1+Math.min(.18,(Number(c.momentum)||0)*.04);
    damage=isFinisher?damage:Math.max(0,Math.min(100,Math.round(damage*matchup*repetitionMultiplier*momentumMultiplier)));
    const previousResolve=Number(c.resolve)||0,previousStrain=Number(c.strain)||0;
    c.resolve=Math.max(0,previousResolve-damage);
    let strainChange=weak?Math.max(4,Math.round(stance.pressure*.25)):resisted?Math.round(stance.pressure*1.45):Math.round(stance.pressure*.78);
    if(choice==="body_guard")strainChange-=22;
    if(repeated>0)strainChange+=4*repeated;
    c.strain=clamp(previousStrain+strainChange,0,100);
    if(weak)c.momentum=Math.min(4,(Number(c.momentum)||0)+1);
    else if(resisted)c.momentum=Math.max(0,(Number(c.momentum)||0)-1);
    else if(choice==="body_guard")c.momentum=Math.min(4,(Number(c.momentum)||0)+1);
    else c.momentum=Math.max(0,(Number(c.momentum)||0)-.5);
    const message="Round "+c.round+" · "+stance.title+": "+(action?.name||"Final Submission")+" · "+resolvedStat+" "+playerStat.rank+" vs "+targetStat.rank+" · Resolve −"+damage+" ("+Math.round(previousResolve)+" → "+Math.round(c.resolve)+") · Strain "+(strainChange<0?"−"+Math.abs(strainChange):"+"+strainChange)+" ("+Math.round(previousStrain)+" → "+Math.round(c.strain)+").";
    c.history.push({round:c.round,phase:stance.title,choice,stat:resolvedStat,success:weak||c.resolve<=0,resolveDamage:damage,strainChange,message});
    c.lastAction=choice;c.lastResolvedStat=resolvedStat;c.repeatedActionCount=repeated;
    if(c.resolve<=0)finishDominationChallenge(s,c,target,true,"You overwhelmed the target's resistance and established absolute dominance.");
    else if(c.strain>=100)finishDominationChallenge(s,c,target,false,"Your Strain reached its limit. The target resisted and turned the contest against you.");
    else if(c.round>=5)finishDominationChallenge(s,c,target,false,"Five rounds passed without breaking the target's Resolve. The target refused to submit.");
    else{
      c.round++;
      prepareDominationRound(c,target);
    }
    const worldTurn=endTurn(s);
    c.worldTurnsPassed=(Number(c.worldTurnsPassed)||0)+1;
    c.lastWorldTurn=worldTurn.turn;
    return getVassalChallengePrompt(s);
  }
  function prisonerRecordForCharacter(s,id){return (s.prisoners||[]).find(p=>p.capturedFromId===id||p.character?.id===id||p.snapshot?.id===id)||null;}
  function vassalTargetById(s,id){const prisoner=prisonerRecordForCharacter(s,id)||(s.prisoners||[]).find(p=>p.id===id);return (s.units||[]).find(member=>member.id===id&&!member.vassal&&!member.vassalId)||(s.combat?.enemies||[]).find(member=>member.id===id)||(prisoner?.character||prisoner?.snapshot||findCharacter(s,prisoner?.capturedFromId)||null);}
  function isCapturedVassalTarget(s,target){return !!target&&target.status==="captured"&&!s.combat?.active&&((s.combat?.enemies||[]).some(member=>member.id===target.id)||!!prisonerRecordForCharacter(s,target.id));}
  function equippedItemDefinition(item){
    if(!item)return null;
    if(typeof item==="string")return window.GameItemCatalog?.get?.(item)||window.GameItemCatalog?.list?.({}).find(def=>def.name===item)||null;
    return window.GameItemCatalog?.get?.(item.catalogId||item.key||item.id)||item;
  }
  function highestVassalSacrificeItem(unit){
    const candidates=[];
    for(const [slot,value] of Object.entries(unit?.equipment||{})){
      const items=Array.isArray(value)?value:[value];
      for(let itemIndex=0;itemIndex<items.length;itemIndex++){
        const equipped=items[itemIndex];if(!equipped)continue;
        const definition=equippedItemDefinition(equipped);
        const apCost=Math.max(0,Number(equipped?.apCost??equipped?.apValue??equipped?.ap??definition?.apCost??definition?.apValue)||0);
        const itemRank=String(equipped?.rank||definition?.rank||"F").toUpperCase();
        candidates.push({slot,itemIndex,item:clone(equipped),definition:definition?clone(definition):null,apCost,itemRank,requiredAp:VASSAL_SACRIFICE_AP_MIN[itemRank]||VASSAL_SACRIFICE_AP_MIN.F,name:equipped?.name||definition?.name||String(equipped)});
      }
    }
    candidates.sort((a,b)=>b.apCost-a.apCost||a.slot.localeCompare(b.slot)||a.itemIndex-b.itemIndex);
    return candidates[0]||null;
  }
  function bloodChaliceCount(s){
    return (s?.inventory?.items||[]).reduce((sum,item)=>sum+([item.key,item.catalogId,item.id].some(value=>String(value||"").toLowerCase()==="blood_chalice")?Math.max(0,Number(item.count)||0):0),0);
  }
  function vassalSkillKey(skill){
    if(skill&&typeof skill==="object")return String(skill.id||skill.skillId||skill.key||skill.name||skill.code||JSON.stringify(skill));
    return String(skill??"");
  }
  function vassalRelationship(s,targetId){return getRelationship(s,targetId,"player");}
  function vassalRecruitmentStatus(s,unitOrId){
    const unit=typeof unitOrId==="string"?vassalTargetById(s,unitOrId):unitOrId;
    if(!unit)return {allowed:false,reason:"The target is no longer available."};
    const race=String(s.player?.race||"").trim().toLowerCase().replace(/[ -]/g,"_"),rank=String(unit.rank||"F").toUpperCase(),relationship=vassalRelationship(s,unit.id),captured=isCapturedVassalTarget(s,unit);
    if(race==="human")return {allowed:relationship.bond>=80,method:"human_bond",bond:relationship.bond,requiredBond:80,reason:relationship.bond>=80?"The personal bond is strong enough.":"Build the personal bond to 80 (Soul Bound) before recruitment."};
    if(race==="oni"){
      const personallyDowned=captured&&unit.demonLordDownedById==="player";
      return {allowed:personallyDowned,method:"oni_submission",personallyDowned,requiresCapture:true,reason:!personallyDowned?"The target must be personally downed by the Demon Lord in combat, then captured.":"The captured target is eligible for the Submission minigame."};
    }
    if(race==="demonic"){
      const sacrifice=highestVassalSacrificeItem(unit),requiredAp=sacrifice?.requiredAp||VASSAL_SACRIFICE_AP_MIN.F;
      return {allowed:!!sacrifice&&sacrifice.apCost>=requiredAp,method:"hells_pact",sacrifice,requiredAp,itemRank:sacrifice?.itemRank||null,reason:!sacrifice?"The target has no equipped item that can be sacrificed.":sacrifice.apCost<requiredAp?"The highest-AP equipped item is "+sacrifice.itemRank+" rank and costs "+sacrifice.apCost+" AP; it needs at least "+requiredAp+" AP.":"The target can offer "+sacrifice.name+" ("+sacrifice.itemRank+" rank) as a sacrifice."};
    }
    if(race==="elf"){
      const cost=nextElfCovenantApCost(s);
      const skillCount=new Set([...(unit.skills||[]),...(unit.activeSkills||[]),...(unit.unlockedActiveSkillIds||[]),...(unit.unlockedPassiveSkillIds||[]),...(unit.unlockedUltimateSkillIds||[])].map(vassalSkillKey).filter(Boolean)).size;
      return {allowed:true,method:"elven_covenant",apPenalty:cost.penalty,apPenaltyRate:cost.rate,apPenaltyFlat:cost.flat,apBase:cost.base,apPercentCap:VASSAL_ELF_AP_PERCENT_CAP,skillsLost:Math.min(3,Math.ceil(skillCount/3)),reason:cost.rate>0?"The covenant costs 2% of base maximum AP per Elf until the combined percentage reaches 60%; additional Elves then cost 200 maximum AP each.":"The 60% percentage threshold has been reached; this Elf adds a flat 200 maximum AP cost."};
    }
    if(race==="dwarf")return {allowed:false,method:"dwarven_drinking_bout",reason:"Complete the existing nine-round Drinking Bout."};
    if(race==="slime")return {allowed:true,method:"slime_absorption",needsChallenge:true,reason:"Complete the Absorption minigame to create a loyal clone."};
    if(race==="beast")return {allowed:true,method:"beast_sympathy",needsChallenge:true,hpSacrifice:.15,reason:"Complete the Sympathy minigame; the vassal permanently sacrifices 15% of maximum HP."};
    if(race==="fairy"){
      const apCost=vassalApRankCost(VASSAL_FAIRY_AP_RATE,s,unit,VASSAL_FAIRY_AP_MIN),apCostRate=VASSAL_FAIRY_AP_RATE[rank]||VASSAL_FAIRY_AP_RATE.F,apMax=Number(s.player.apMax)||100,ready=relationship.trust>=85&&Number(s.player.ap)>=apCost;
      return {allowed:ready,method:"fairy_trust",trust:relationship.trust,requiredTrust:85,apCost,apCostRate,apMax,reason:relationship.trust<85?"Build mutual Trust to 85 (Devoted) before the oath.":Number(s.player.ap)<apCost?"The Fairy Trust oath requires "+apCost+" AP ("+Math.round(apCostRate*100)+"% of "+apMax+" maximum AP).":"The target trusts you enough to swear the oath."};
    }
    if(race==="vampiric"){
      const chalices=bloodChaliceCount(s);
      return {allowed:chalices>0,method:"vampiric_bloodoath",chalices,reason:chalices>0?"A Blood Chalice is ready for the oath.":"Create a Blood Chalice in Alchemy (F-rank Potions)."};
    }
    if(race==="dragon"){
      const ap=Math.max(0,Number(s.player?.ap)||0),apMax=Math.max(0,Number(s.player?.apMax)||0),fullAp=apMax>0&&ap===apMax;
      return {allowed:fullAp,method:"dragon_domination",needsChallenge:true,ap,apMax,reason:fullAp?"The target is ready for Domination.":"Domination requires full AP ("+ap+"/"+apMax+")."};
    }
    if(race==="fallen_angel"){
      const knowledge=String(s.player?.stats?.Knowledge||"F").toUpperCase(),knowledgeIndex=CHARACTER_STAT_RANKS.indexOf(knowledge),apCost=vassalApRankCost(VASSAL_FALLEN_AP_RATE,s,unit,VASSAL_FALLEN_AP_MIN),apCostRate=VASSAL_FALLEN_AP_RATE[rank]||VASSAL_FALLEN_AP_RATE.F,apMax=Number(s.player.apMax)||100,trusted=relationship.trust>=70;
      const ready=knowledgeIndex>=CHARACTER_STAT_RANKS.indexOf("C")&&trusted&&Number(s.player.ap)>=apCost;
      return {allowed:ready,method:"fallen_angel_convert",needsChallenge:true,trust:relationship.trust,requiredTrust:70,knowledge,requiredKnowledge:"C",apCost,apCostRate,apMax,reason:knowledgeIndex<CHARACTER_STAT_RANKS.indexOf("C")?"Knowledge must be C rank or higher.":!trusted?"The target must have at least 70 Trust in the Demon Lord.":Number(s.player.ap)<apCost?"Conversion requires "+apCost+" AP ("+Math.round(apCostRate*100)+"% of "+apMax+" maximum AP).":"The target is ready for conversion."};
    }
    return {allowed:true,method:"recruitment",reason:"Ready for recruitment."};
  }
  function syncVassalApCapacity(s){
    if(!s?.player)return 0;
    const totals=elfCovenantApTotals(s);
    if(!Number.isFinite(Number(s.player.baseApMax))||Number(s.player.baseApMax)<=0)s.player.baseApMax=elfCovenantBaseAp(s);
    const baseAp=Math.max(1,Number(s.player.baseApMax)||100);
    const groupMultiplier=window.WarManagement?.territoryGroupAPMultiplier
      ?window.WarManagement.territoryGroupAPMultiplier(s.player):1;
    const effectiveBaseAp=Math.max(1,Math.floor(baseAp*groupMultiplier));
    const activePenalties=Math.ceil(effectiveBaseAp*totals.rate)+totals.fixed;
    for(const v of activeElfCovenants(s)){
      if(v.apCapacityRate!==undefined&&v.apCapacityRate!==null)v.apCapacityPenalty=Math.ceil(effectiveBaseAp*Math.max(0,Number(v.apCapacityRate)||0))+Math.max(0,Number(v.apCapacityFlat)||0);
      else if(v.apCapacityFlat!==undefined&&v.apCapacityFlat!==null)v.apCapacityPenalty=Math.max(0,Number(v.apCapacityFlat)||0);
    }
    s.player.apMax=Math.max(1,Math.floor(effectiveBaseAp-activePenalties));
    s.player.ap=Math.min(Math.max(0,Number(s.player.ap)||0),s.player.apMax);
    s.player.vassalApPenalty=activePenalties;
    return activePenalties;
  }
  function increaseCharacterStatRank(character,stat){
    ensureCharacterStats(character);
    const current=String(character.statRanks[stat]||"F").toUpperCase(),index=CHARACTER_STAT_RANKS.indexOf(current);
    if(index<0||index>=CHARACTER_STAT_RANKS.length-1)return {from:current,to:current,changed:false};
    const next=CHARACTER_STAT_RANKS[index+1];character.statRanks[stat]=next;character.statProgress[stat]=0;character.statInvestment[stat]=0;syncCharacterOverallRank(character);
    return {from:current,to:next,changed:true};
  }
  function removeRandomVassalSkills(character){
    if(!character)return [];
    const fields=["skills","activeSkills","unlockedActiveSkillIds","unlockedPassiveSkillIds","unlockedUltimateSkillIds"],all=new Map();
    for(const field of fields)if(Array.isArray(character[field]))for(const skill of character[field]){
      const key=vassalSkillKey(skill);if(key&&key!=="undefined")all.set(key,skill);
    }
    const keys=[...all.keys()],lossCount=Math.min(3,Math.ceil(keys.length/3));
    for(let i=keys.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[keys[i],keys[j]]=[keys[j],keys[i]];}
    const lost=keys.slice(0,lossCount);
    for(const field of fields)if(Array.isArray(character[field]))character[field]=character[field].filter(skill=>!lost.includes(vassalSkillKey(skill)));
    character.lostSkills=[...(character.lostSkills||[]),...lost];
    return lost;
  }
  const VASSAL_CHALLENGES=Object.freeze({
    oni:{title:"Oni Submission",rounds:[
      {prompt:"The target keeps their guard high and watches your hands.",phase:"Guarded stance",correct:"feint",choices:[["feint","Draw out an opening"],["force","Drive straight through the guard"],["wait","Give them time to recover"]]},
      {prompt:"They strain against your hold and try to break free.",phase:"Struggling against the hold",correct:"overpower",choices:[["overpower","Use controlled strength to pin them"],["taunt","Waste time mocking them"],["release","Loosen the hold"]]},
      {prompt:"They begin to anticipate your next movement.",phase:"Reading your movement",correct:"restrain",choices:[["restrain","Change grip and restrain their movement"],["repeat","Repeat the same hold"],["retreat","Give them space"]]},
      {prompt:"Their resistance is slowing, but they are looking for one last opening.",phase:"Resistance weakening",correct:"pressure",choices:[["pressure","Maintain steady pressure"],["rush","Make a reckless final charge"],["pause","Stop the contest"]]},
      {prompt:"They make one final attempt to rise.",phase:"Final submission",correct:"disarm",choices:[["disarm","Remove their leverage and secure the pin"],["strike","Punish them with another blow"],["release","Let them stand"]]}
    ]},
    slime:{title:"Slime Absorption",rounds:[
      {prompt:"The target's outer form resists the first contact.",phase:"Outer surface",correct:"envelop",choices:[["envelop","Spread around the outer form"],["pierce","Force a narrow entry"],["compress","Crush the surface inward"]]},
      {prompt:"The target's limbs keep pulling free of the forming clone.",phase:"Separating the limbs",correct:"separate",choices:[["separate","Isolate each limb before drawing it in"],["swallow","Engulf everything at once"],["stretch","Pull the form apart"]]},
      {prompt:"A dense core keeps the target's identity anchored.",phase:"Core assimilation",correct:"isolate",choices:[["isolate","Surround the core without damaging it"],["crush","Break the core"],["ignore","Leave the core untouched"]]},
      {prompt:"Fragments of memory and instinct ripple through the slime.",phase:"Memory imprint",correct:"mimic",choices:[["mimic","Mirror the target's pattern"],["erase","Discard the pattern"],["overwrite","Force an unrelated pattern"]]},
      {prompt:"The new body is taking shape but still wavers.",phase:"Clone stabilization",correct:"anchor",choices:[["anchor","Anchor the copied form"],["split","Create another unstable split"],["release","Let the clone dissolve"]]}
    ]},
    beast:{title:"Beast Sympathy",rounds:[
      {prompt:"The target is frightened and unsure whether you are safe.",phase:"Fear",correct:"listen",choices:[["listen","Give them room to speak"],["command","Demand immediate obedience"],["dismiss","Tell them there is nothing to fear"]]},
      {prompt:"Their words turn sharp as old anger surfaces.",phase:"Anger",correct:"validate",choices:[["validate","Acknowledge why they are angry"],["argue","Tell them they are wrong"],["threaten","Warn them to control themselves"]]},
      {prompt:"They fall quiet as they remember a loss.",phase:"Grief",correct:"share",choices:[["share","Share a sincere part of your own burden"],["fix","Offer an immediate solution"],["ignore","Change the subject"]]},
      {prompt:"They are proud and wary of being treated as weak.",phase:"Pride",correct:"respect",choices:[["respect","Recognize their strength without belittling them"],["flatter","Offer empty praise"],["dominate","Try to break their pride"]]},
      {prompt:"They admit that they do not want to face the future alone.",phase:"Loneliness",correct:"reassure",choices:[["reassure","Offer a genuine place beside you"],["promise","Make a promise you cannot guarantee"],["withdraw","End the conversation"]]}
    ]},
    dragon:{title:"Domination",rounds:[
      {prompt:"The target studies your presence, waiting for a sign of weakness.",phase:"Establish authority",correct:"command",choices:[["command","Give a direct order without hesitation"],["plead","Ask them to accept your authority"],["wait","Let them dictate the opening"]]},
      {prompt:"They test whether your first command was backed by genuine resolve.",phase:"Test of resolve",correct:"hold",choices:[["hold","Maintain your position and composure"],["retreat","Give ground to avoid conflict"],["rage","Lose control and lash out"]]},
      {prompt:"They challenge your right to decide their future.",phase:"Claim of purpose",correct:"declare",choices:[["declare","State the purpose and place you offer them"],["threaten","Threaten them without offering a reason"],["deceive","Promise whatever they want to hear"]]},
      {prompt:"They look for hesitation and try to take control of the exchange.",phase:"Turn the contest",correct:"anticipate",choices:[["anticipate","Anticipate their move and answer it"],["repeat","Repeat your first command"],["submit","Allow them to set the terms"]]},
      {prompt:"The target has one final chance to reject your will.",phase:"Final claim",correct:"claim",choices:[["claim","Make the final claim and leave no doubt"],["bargain","Offer to surrender your authority"],["withdraw","End the challenge without a decision"]]}
    ]},
    fallen_angel:{title:"Fallen Angel Conversion",rounds:[
      {prompt:"The target repeats the oath that once defined their identity.",phase:"The old oath",correct:"question",choices:[["question","Ask what the oath truly cost them"],["mock","Ridicule the oath"],["erase","Demand they forget it"]]},
      {prompt:"They admit that the oath left them with guilt.",phase:"Guilt",correct:"acknowledge",choices:[["acknowledge","Recognize the guilt without excusing it"],["condemn","Tell them they deserve it"],["deny","Claim nothing happened"]]},
      {prompt:"They doubt that a different path can have meaning.",phase:"Doubt",correct:"reframe",choices:[["reframe","Show how their choices can have new meaning"],["command","Demand faith in you"],["ignore","Move on without answering"]]},
      {prompt:"They ask what purpose remains after abandoning their former allegiance.",phase:"Purpose",correct:"offer_choice",choices:[["offer_choice","Offer a purpose they may freely accept"],["enslave","Replace one unquestioned master with another"],["deceive","Promise them anything"]]},
      {prompt:"They must decide whether this change is truly their own.",phase:"Self-determination",correct:"accept",choices:[["accept","Let them choose the new path"],["force","Take away their choice"],["reject","Refuse their decision"]]}
    ]}
  });
  function startVassalChallenge(s,targetId){
    if(s.combat?.active)throw new Error("A vassalization challenge cannot begin during active combat.");
    const target=vassalTargetById(s,targetId);if(!target)throw new Error("Choose a valid vassalization target.");
    const heldPrisoner=prisonerRecordForCharacter(s,target.id);if(heldPrisoner&&Number(heldPrisoner.will??100)>0)throw new Error("The prisoner's Will must be completely broken before Force Vassal can begin.");
    if(heldPrisoner&&(Number(s.player?.level)<3||s.player?.raceChosen!==true))throw new Error("Force Vassal requires Demon Lord level 3 and a selected race.");
    const race=String(s.player?.race||"").trim().toLowerCase().replace(/[ -]/g,"_"),method=VASSAL_CHALLENGE_METHODS[race];
    if(!method)throw new Error("This Demon Lord race does not use a vassalization minigame.");
    const status=vassalRecruitmentStatus(s,target);
    if(race==="oni"&&!status.allowed)throw new Error(status.reason);
    if(race==="fallen_angel"&&!status.allowed)throw new Error(status.reason);
    if(race==="dragon"&&!status.allowed)throw new Error(status.reason);
    if(s.vassalChallenge&&["playing","paused"].includes(s.vassalChallenge.status))throw new Error("Resume or exit the current vassalization challenge first.");
    if(race==="dragon"){
      const apCost=Math.max(0,Number(s.player.apMax)||0);
      if(!apCost||Number(s.player.ap)!==apCost)throw new Error("Dragon Domination can only begin at full AP.");
      s.player.ap=0;
      const challenge={targetId:target.id,targetName:target.name||target.race||"Target",race,method,system:"domination",round:1,resolve:100,maxResolve:100,strain:0,maxStrain:100,momentum:0,weaknessRevealed:0,lastAction:null,lastResolvedStat:null,repeatedActionCount:0,personality:dominationPersonality(target),status:"playing",history:[],startedTurn:s.meta.turn,title:"Domination",apPaid:apCost,worldTurnsPassed:0};
      prepareDominationRound(challenge,target);
      s.vassalChallenge=challenge;
      addEvent(s,"vassal","Domination began against "+(target.name||target.race||"the target")+".");
      return getVassalChallengePrompt(s);
    }
    const rankIndex=vassalRankIndex(target);
    s.vassalChallenge={targetId:target.id,race,method,round:1,score:0,requiredScore:Math.min(9,6+Math.ceil(rankIndex/2)),status:"playing",history:[],startedTurn:s.meta.turn,title:VASSAL_CHALLENGES[race].title};
    addEvent(s,"vassal",VASSAL_CHALLENGES[race].title+" began for "+target.name+".");
    return getVassalChallengePrompt(s);
  }
  function getVassalChallengePrompt(s){
    const c=s?.vassalChallenge;if(!c)return null;
    if(c.system==="domination")return dominationPrompt(s,c);
    const spec=VASSAL_CHALLENGES[c.race],round=spec?.rounds?.[(Number(c.round)||1)-1];
    return {title:spec?.title||c.title||"Vassalization Challenge",targetId:c.targetId,race:c.race,round:c.round,rounds:spec?.rounds?.length||5,score:c.score,requiredScore:c.requiredScore,status:c.status,history:clone(c.history||[]),prompt:round?.prompt||"",phase:round?.phase||"",choices:clone(round?.choices||[]),result:c.result||""};
  }
  function completeVassalRecruitment(s,targetId,options={}){
    if(s.combat?.active)throw new Error("Vassalization can only be completed after combat ends.");
    const target=vassalTargetById(s,targetId);if(!target)throw new Error("The vassalization target is no longer available.");
    const heldPrisoner=prisonerRecordForCharacter(s,target.id),isPrisoner=!!heldPrisoner,isEnemy=isPrisoner||(s.combat?.enemies||[]).some(member=>member.id===target.id),isFriendly=(s.units||[]).some(member=>member.id===target.id&&!member.vassal&&!member.vassalId);
    if(isPrisoner&&Number(heldPrisoner.will??100)>0)throw new Error("The prisoner's Will must be completely broken before Force Vassal can complete.");
    if(isPrisoner&&(Number(s.player?.level)<3||s.player?.raceChosen!==true))throw new Error("Force Vassal requires Demon Lord level 3 and a selected race.");
    if(!isEnemy&&!isFriendly)throw new Error("Choose a valid friendly unit or captured enemy.");
    if(isEnemy&&!isCapturedVassalTarget(s,target))throw new Error("An enemy must be captured before vassalization.");
    if(isFriendly&&target.status!=="active")throw new Error("Only an active allied unit can become a vassal.");
    const race=String(s.player?.race||"").trim().toLowerCase().replace(/[ -]/g,"_"),status=vassalRecruitmentStatus(s,target),method=status.method||"recruitment";
    if(race==="dwarf"&&options.dwarvenCeremonyComplete!==true)throw new Error("A Dwarf Demon Lord must win the existing Drinking Bout.");
    if(["oni_submission","slime_absorption","beast_sympathy","dragon_domination","fallen_angel_convert"].includes(method)){
      const challenge=s.vassalChallenge;
      if(options.challengeComplete!==true||challenge?.status!=="won"||challenge.targetId!==targetId||challenge.method!==method)throw new Error("Complete the matching vassalization minigame first.");
    }else if(!status.allowed&&method!=="dwarven_drinking_bout")throw new Error(status.reason||"The target does not meet this race's vassal requirements.");
    if(s.vassals.length>=vassalCapacityForLevel(s.player.level))throw new Error("Vassal capacity reached.");
    const sacrifice=method==="hells_pact"?highestVassalSacrificeItem(target):null;
    if(method==="hells_pact"&&(!sacrifice||sacrifice.apCost<(sacrifice.requiredAp||VASSAL_SACRIFICE_AP_MIN.F)))throw new Error("The target's highest-AP equipped item no longer meets the minimum AP requirement for its own rank.");
    if(method==="vampiric_bloodoath"&&bloodChaliceCount(s)<1)throw new Error("A Blood Chalice is required for the Bloodoath.");
    if(method==="fairy_trust"&&s.player.ap<status.apCost)throw new Error("Not enough AP for the Fairy Trust oath.");
    if(method==="fallen_angel_convert"&&s.player.ap<status.apCost)throw new Error("Not enough AP to convert this target.");
    if(method==="elven_covenant")syncVassalApCapacity(s);
    const originalRace=String(target.race||target.unitKey||"human"),name=String(target.name||originalRace),definition=UNIT_CATALOG[target.unitKey]||{};
    const isFallen=method==="fallen_angel_convert";
    let sacrificedItem=null;
    if(sacrifice){
      const current=target.equipment?.[sacrifice.slot];
      if(Array.isArray(current)){current.splice(sacrifice.itemIndex,1);if(!current.length)delete target.equipment[sacrifice.slot];}
      else delete target.equipment[sacrifice.slot];
      sacrificedItem=clone(sacrifice.item);
      const inventoryItem=typeof sacrificedItem==="string"?{key:sacrificedItem,catalogId:sacrificedItem,name:sacrifice.name,kind:sacrifice.definition?.kind||"misc",rank:sacrifice.itemRank,count:1}:({...sacrificedItem,key:sacrificedItem.key||sacrificedItem.catalogId||sacrifice.definition?.id||sacrificedItem.id,catalogId:sacrificedItem.catalogId||sacrifice.definition?.id||undefined,rank:sacrifice.itemRank,count:1});
      s.inventory.items=s.inventory.items||[];s.inventory.items.push(inventoryItem);
    }
    if(method==="fairy_trust"||method==="fallen_angel_convert")spendAP(s,status.apCost);
    if(method==="vampiric_bloodoath"){
      const chalice=(s.inventory.items||[]).find(item=>[item.key,item.catalogId,item.id].some(value=>String(value||"").toLowerCase()==="blood_chalice")&&Number(item.count)>0);
      if(!chalice)throw new Error("A Blood Chalice is required for the Bloodoath.");
      chalice.count=Math.max(0,Number(chalice.count)-1);if(!chalice.count)s.inventory.items=s.inventory.items.filter(item=>item!==chalice);
    }
    const carriedEquipment=clone(target.equipment||{});
    const sourceRaceKey=String(originalRace||"human").toLowerCase().trim().replace(/[ -]/g,"_"),sourceBaseline=VASSAL_RACE_BASELINES[sourceRaceKey]||VASSAL_RACE_BASELINES[String(target.unitKey||"").toLowerCase().replace(/[ -]/g,"_")]||VASSAL_RACE_BASELINES.human;
    const baseCombatProfile=isFallen?{
      hp:Math.max(1,Number(target.unitMaxHp)||Number(definition.unitMaxHp)||sourceBaseline.hp),
      damage:Number.isFinite(Number(target.damage))?Number(target.damage):(Number.isFinite(Number(definition.damage))?Number(definition.damage):sourceBaseline.damage),
      speed:Number.isFinite(Number(target.speed))?Number(target.speed):(Number.isFinite(Number(definition.speed))?Number(definition.speed):sourceBaseline.speed),
      range:Math.max(1,Number(target.range)||Number(definition.range)||sourceBaseline.range),
      size:Math.max(.1,Number(target.size)||Number(definition.size)||sourceBaseline.size),
      role:String(target.role||definition.role||sourceBaseline.role)
    }:null;
    const character={
      ...clone(target),
      name,
      race:isFallen?"fallen_angel":originalRace,
      baseCombatProfile:isFallen?baseCombatProfile:target.baseCombatProfile,
      hybridBaseRace:isFallen?originalRace:(target.hybridBaseRace||null),
      hybridDisplayName:isFallen?("Fallen Angel × "+String(originalRace).replace(/_/g," ")):target.hybridDisplayName,
      method,
      level:target.level||1,
      rank:target.rank||definition.rank||"F",
      equipment:carriedEquipment,
      skills:clone(target.skills||[]),
      activeSkills:clone(target.activeSkills||[]),
      unlockedActiveSkillIds:clone(target.unlockedActiveSkillIds||[]),
      unlockedPassiveSkillIds:clone(target.unlockedPassiveSkillIds||[]),
      unlockedUltimateSkillIds:clone(target.unlockedUltimateSkillIds||[]),
      sp:target.sp||0,
      statRanks:clone(target.statRanks||target.stats||{}),
      maxHpMultiplier:method==="beast_sympathy"?Math.max(.1,Number(target.maxHpMultiplier)||1)*.85:(Number(target.maxHpMultiplier)||1),
      elementalAffinity:isFallen?"light":target.elementalAffinity
    };
    const createdVassal=createVassal(s,character);
    // createVassal intentionally returns a defensive copy; post-creation ritual metadata
    // must be attached to the canonical record stored in s.vassals.
    const v=s.vassals.find(member=>member.id===createdVassal.id)||createdVassal;
    v.sourceCharacterId=target.id;
    if(isFriendly&&target.unitKey){
      const count=Math.max(1,Number(target.count)||1),unitHp=Math.max(1,Number(target.unitMaxHp)||Number(target.maxHp)/count||1000000),ratio=Math.max(0,Math.min(1,(Number(target.hp)||0)/Math.max(1,Number(target.maxHp)||unitHp*count)));
      v.sourceUnitKey=target.unitKey;
      if(count===1)s.units=s.units.filter(unit=>unit.id!==target.id);
      else {target.count=count-1;target.maxHp=Math.max(1,(Number(target.maxHp)||unitHp*count)-unitHp);target.hp=Math.max(0,(Number(target.hp)||0)-unitHp*ratio);target.totalSize=stackSizeFor(target);target.poise=target.totalSize*10;}
    }else if(isEnemy){
      target.status="captured";target.vassalizedById=v.id;
      if(isPrisoner)setPrisonerFate(s,heldPrisoner,"vassalized",{vassalId:v.id,vassalName:v.name});
      s.prisoners=(s.prisoners||[]).filter(prisoner=>prisoner.capturedFromId!==target.id&&prisoner.id!==heldPrisoner?.id);
    }
    if(method==="elven_covenant"){
      const cost=nextElfCovenantApCost(s);
      v.apCapacityRate=cost.rate;v.apCapacityFlat=cost.flat;v.apCapacityPenalty=cost.penalty;
      v.covenantCreatedTurn=s.meta.turn;v.lostSkills=removeRandomVassalSkills(v);
      syncVassalApCapacity(s);
    }
    if(method==="beast_sympathy")v.maxHpSacrifice=.15;
    if(method==="slime_absorption")v.absorptionClone={sourceCharacterId:target.id,sourceRace:originalRace,createdTurn:s.meta.turn};
    const upgradedStat=isFallen?(String(v.statRanks.Magic||"F").toUpperCase()==="S"?"Knowledge":"Magic"):"Power",statIncrease=increaseCharacterStatRank(v,upgradedStat);
    const proxy=s.units.find(unit=>unit.vassalId===v.id);
    if(proxy){
      proxy.statRanks=clone(v.statRanks);proxy.statInvestment=clone(v.statInvestment);proxy.statProgress=clone(v.statProgress);
      proxy.skills=clone(v.skills||[]);proxy.activeSkills=clone(v.activeSkills||[]);proxy.unlockedActiveSkillIds=clone(v.unlockedActiveSkillIds||[]);
      proxy.unlockedPassiveSkillIds=clone(v.unlockedPassiveSkillIds||[]);proxy.unlockedUltimateSkillIds=clone(v.unlockedUltimateSkillIds||[]);
      if(method==="beast_sympathy"){v.maxHpSacrifice=.15;v.maxHp=proxy.maxHp;v.hp=proxy.hp;}
    }
    if(isFallen){v.originalRace=originalRace;v.hybridBaseRace=originalRace;v.hybridDisplayName="Fallen Angel × "+String(originalRace).replace(/_/g," ").replace(/(^| )([a-z])/g,(match,space,char)=>space+char.toUpperCase());v.fallenAngelRewardStat=upgradedStat;v.elementalAffinity="light";if(proxy)proxy.elementalAffinity="light";}
    if(sacrificedItem)v.sacrificedItem=sacrificedItem;
    if(options.challengeComplete&&s.vassalChallenge){s.vassalChallenge.status="won";s.vassalChallenge.vassalId=v.id;}
    addEvent(s,"vassal",name+" became a "+(isFallen?(v.hybridDisplayName+" "):"")+ "vassal through "+method.replace(/_/g," ")+".",{vassalId:v.id,sourceCharacterId:target.id,originalRace,statIncrease,apCapacityPenalty:v.apCapacityPenalty||0,skillsLost:v.lostSkills||[],sacrificedItem});
    if(isEnemy&&s.combat?.enemies)updateBattleClearState(s.combat);
    return clone(v);
  }
  function advanceVassalChallenge(s,targetId,choice){
    const c=s.vassalChallenge;if(!c||c.status!=="playing"||c.targetId!==targetId)throw new Error("There is no matching active vassalization challenge.");
    const target=vassalTargetById(s,targetId);if(!target)throw new Error("The challenge target is no longer available.");
    if(c.system==="domination")return advanceDragonDomination(s,c,target,choice);
    const round=VASSAL_CHALLENGES[c.race]?.rounds?.[c.round-1];if(!round)throw new Error("The challenge has no remaining rounds.");
    const selected=round.choices.find(option=>option[0]===choice);if(!selected)throw new Error("Choose one of the displayed responses.");
    const success=choice===round.correct,points=success?2:0;c.score+=points;
    const message="Round "+c.round+" — "+round.phase+": "+selected[1]+(success?" · Good read (+2).":" · The approach did not work.");
    c.history.push({round:c.round,phase:round.phase,choice,success,points,message});
    if(c.race==="beast")adjustRelationship(s,target.id,"player",success?{trust:2,bond:3}:{trust:-1,bond:0},success?"A sincere response strengthened the mutual bond.":"The attempted response did not build trust.");
    c.round++;
    const total=VASSAL_CHALLENGES[c.race].rounds.length;
    if(c.round>total){
      if(c.score>=c.requiredScore){
        c.status="won";
        try{const v=completeVassalRecruitment(s,targetId,{challengeComplete:true});c.vassalId=v.id;c.result=c.race==="slime"?"The target's pattern was absorbed and rebuilt in a stable clone.":c.race==="beast"?"The target accepted the mutual bond and sacrificed 15% of maximum HP.":c.race==="fallen_angel"?"The target became "+(s.vassals.find(vassal=>vassal.id===v.id)?.hybridDisplayName||"a Fallen Angel hybrid")+".":c.race==="dragon"?"The target acknowledged the Dragon Demon Lord's Domination.":"The target submitted to the Oni Demon Lord."; }
        catch(error){c.status="lost";c.result=error?.message||String(error);}
      }else{c.status="lost";c.result="The challenge failed. The target resisted the vassal oath.";}
      addEvent(s,"vassal",c.result,{targetId});
    }
    return getVassalChallengePrompt(s);
  }
  function cancelVassalChallenge(s){
    const challenge=s?.vassalChallenge;if(!challenge)return false;
    if(challenge.system==="domination"&&challenge.status==="playing"){
      challenge.status="paused";
      addEvent(s,"vassal","Domination was paused at round "+challenge.round+".",{targetId:challenge.targetId,method:"dragon_domination"});
      return true;
    }
    s.vassalChallenge=null;return true;
  }
  function resumeVassalChallenge(s){
    const challenge=s?.vassalChallenge;
    if(!challenge||challenge.system!=="domination"||challenge.status!=="paused")throw new Error("There is no paused Dragon Domination challenge to resume.");
    if(!vassalTargetById(s,challenge.targetId))throw new Error("The Domination target is no longer available.");
    challenge.status="playing";
    addEvent(s,"vassal","Domination resumed at round "+challenge.round+".",{targetId:challenge.targetId,method:"dragon_domination"});
    return getVassalChallengePrompt(s);
  }
  function vassalCombatStats(v){
    const key=String(v?.race||"human").toLowerCase().trim().replace(/[ -]/g,"_"),base=v?.baseCombatProfile||VASSAL_RACE_BASELINES[key]||VASSAL_RACE_BASELINES.human;
    const level=Math.min(100,Math.max(1,Math.floor(Number(v?.level)||1))),rank=String(v?.rank||"F").toUpperCase(),rankIndex=RANKS.indexOf(rank);
    const levelScale=1+(level-1)*.06,rankScale=VASSAL_RANK_MULTIPLIER[rank]||1;
    return {hp:Math.max(1,Math.round(base.hp*levelScale*rankScale*Math.max(.1,Number(v?.maxHpMultiplier)||1))),damage:Math.max(1,Math.round(base.damage*levelScale*rankScale)),speed:Math.min(100,Math.round(base.speed+(level-1)*.35+Math.max(0,rankIndex-1)*3)),range:base.range,size:base.size,role:base.role,rank,level};
  }
  function vassalUnitFor(s,v,position=null){
    const stats=vassalCombatStats(v),floorId=v.deployment?.floorId||"floor-1",f=floor(s,floorId);
    const throne=s.dungeon.rooms.find(r=>r.floorId===floorId&&r.template==="throne_room")||{x:(f.core?.x??8)-1,y:f.core?.y??9},p=position||v.deployment?.position||throne;
    return {id:"vassal-unit-"+v.id,vassalId:v.id,stackUnitId:v.stackUnitId||null,stackGroupId:v.stackGroupId||null,stackLeader:!!v.leadsStack,unitKey:"vassal:"+v.id,name:v.name,race:v.race,rank:stats.rank,level:stats.level,role:stats.role,className:stats.role,size:stats.size,totalSize:stats.size,count:1,maxStack:1,poise:stats.size*10,battlePoints:battlePointsForSize(stats.size),hp:v.hp===undefined?stats.hp:Math.max(0,Number(v.hp)||0),maxHp:stats.hp,unitMaxHp:stats.hp,damage:stats.damage,speed:stats.speed,baseSpeed:stats.speed,range:stats.range,elementalAffinity:v.elementalAffinity||RACE_ELEMENTAL_AFFINITIES[String(v.race||"").toLowerCase().replace(/[ -]/g,"_")]||"dark",skills:v.skills||[],activeSkills:v.activeSkills||[],unlockedActiveSkillIds:v.unlockedActiveSkillIds||[],unlockedPassiveSkillIds:v.unlockedPassiveSkillIds||[],unlockedUltimateSkillIds:v.unlockedUltimateSkillIds||[],skillPools:clone(v.skillPools||{}),creatureSkillPools:!!v.creatureSkillPools,playstyle:clone(v.playstyle||{}),classPersonality:clone(v.classPersonality||{}),veterancyPersonality:clone(v.veterancyPersonality||{}),isVassal:true,veterancyRecord:v.veterancyRecord?clone(v.veterancyRecord):undefined,veterancyStars:v.veterancyStars,veterancyLevel:v.veterancyLevel,veterancyXP:v.veterancyXP,veterancySP:v.veterancySP,veterancySkillState:v.veterancySkillState?clone(v.veterancySkillState):undefined,personality:v.personality||"brave",personalityProfileVersion:Number(v.personalityProfileVersion)||1,orders:v.orders||"guard",status:["dead","injured"].includes(v.status)?"defeated":"active",floorId,position:{x:p.x,y:p.y},guardPosition:{x:p.x,y:p.y},skills:v.skills||[],equipment:v.equipment||{},wounds:v.wounds||[],statusEffects:v.statusEffects||[],sp:v.sp||0,statRanks:clone(v.statRanks||{}),statInvestment:clone(v.statInvestment||{}),statProgress:clone(v.statProgress||{}),evolution:clone(v.evolution||{}),vassal:true};
  }
  function detachVassalFromStack(s,v,unit=s.units.find(x=>x.vassalId===v.id)){const oldId=unit?.stackUnitId||v.stackUnitId,oldGroup=unit?.stackGroupId||v.stackGroupId;for(const stack of s.units||[])if(!stack.vassal&&(stack.id===oldId||(oldGroup&&(stack.stackGroupId||stack.id)===oldGroup))){stack.vassalIds=(stack.vassalIds||[]).filter(vassalId=>vassalId!==v.id);if(stack.vassalLeaderId===v.id)delete stack.vassalLeaderId;}v.stackUnitId=null;v.stackGroupId=null;v.leadsStack=false;if(unit){unit.stackUnitId=null;unit.stackGroupId=null;unit.stackLeader=false;}}
  function syncVassalUnit(s,v){
    const unit=s.units.find(u=>u.vassalId===v.id);if(!unit)return null;
    v.hp=Math.max(0,Number(unit.hp)||0);v.status=unit.status==="defeated"?"injured":unit.status==="dead"?"dead":"loyal";v.wounds=clone(unit.wounds||[]);v.statusEffects=clone(unit.statusEffects||[]);
    for(const key of ["veterancyRecord","veterancyStars","veterancyLevel","veterancyXP","veterancySP","veterancyRank","veterancyTitle","veterancyBadge","veterancyPersonality","veterancySkillState","statRanks","statInvestment","statProgress"]){if(unit[key]!==undefined)v[key]=clone(unit[key]);}
    if(unit.stackUnitId){v.stackUnitId=unit.stackUnitId;v.stackGroupId=unit.stackGroupId||v.stackGroupId||null;v.orders=unit.orders||v.orders||"guard";v.leadsStack=!!unit.stackLeader;}else{v.stackUnitId=null;v.stackGroupId=null;v.leadsStack=false;}
    v.deployment={...(v.deployment||{}),floorId:unit.floorId,position:{...unit.position},mode:v.stackUnitId?"stack":(v.deployment?.mode==="tile"?"tile":"throne"),unitId:v.stackUnitId||null};return v;
  }
  function deployVassal(s,id,options={}){
    if(s.combat?.active)throw new Error("Vassals cannot be redeployed during combat.");
    const v=s.vassals.find(x=>x.id===id);if(!v)throw new Error("Vassal not found.");
    if(v.intelMissionId)throw new Error("This vassal is away on an intelligence expedition and cannot be redeployed.");
    const floorId=options.floorId||"floor-1";let position=null,mode="tile",stack=null;
    if(options.unitId){stack=s.units.find(u=>!u.vassal&&u.id===options.unitId&&u.status==="active"&&u.floorId===floorId);if(!stack)throw new Error("Choose an active monster stack on this floor.");position={...stack.position};mode="stack";}
    else if(Number.isInteger(options.x)&&Number.isInteger(options.y))position={x:options.x,y:options.y};else throw new Error("Choose a monster stack or a specific dungeon tile.");
    const f=floor(s,floorId);if(position.x<0||position.y<0||position.x>=f.width||position.y>=f.height)throw new Error("Deployment tile is outside the floor.");
    const room=s.dungeon.rooms.find(r=>r.floorId===floorId&&r.x===position.x&&r.y===position.y);if(room&&(room.blocking||room.template==="wall"))throw new Error("Vassals cannot deploy inside a wall.");
    let unit=s.units.find(u=>u.vassalId===v.id);detachVassalFromStack(s,v,unit);
    if(stack){const groupId=stack.stackGroupId||stack.stackRootId||stack.id;v.stackUnitId=stack.id;v.stackGroupId=groupId;v.leadsStack=!!options.lead;v.orders=stack.stackOrders||stack.orders||"guard";stack.vassalIds=Array.isArray(stack.vassalIds)?stack.vassalIds:[];if(!stack.vassalIds.includes(v.id))stack.vassalIds.push(v.id);if(v.leadsStack){for(const other of s.vassals||[])if(other.id!==v.id&&other.stackGroupId===groupId){other.leadsStack=false;const otherProxy=s.units.find(x=>x.vassalId===other.id);if(otherProxy)otherProxy.stackLeader=false;}for(const member of s.units||[])if(!member.vassal&&(member.stackGroupId||member.id)===groupId)member.vassalLeaderId=v.id;}}
    if(unit){unit.floorId=floorId;unit.position={...position};unit.guardPosition={...position};unit.stackUnitId=v.stackUnitId||null;unit.stackGroupId=v.stackGroupId||null;unit.stackLeader=!!v.leadsStack;unit.orders=v.stackUnitId?v.orders:(unit.orders||"guard");unit.status=v.status==="loyal"?"active":"defeated";if(unit.hp<=0&&v.status==="loyal")unit.hp=unit.maxHp;}else{unit=vassalUnitFor(s,v,position);s.units.push(unit);}
    v.deployment={mode,floorId,position:{...position},unitId:v.stackUnitId||null};
    addEvent(s,"vassal",v.name+" deployed "+(mode==="stack"?"with a monster stack":"to dungeon tile ("+(position.x+1)+", "+(position.y+1)+")")+".");return clone(v);
  }
  function createVassal(s,character) {
    if(s.player.level<3||!s.player.raceChosen||String(s.player.race||"").toLowerCase().replace(/[ -]/g,"_")==="demon_lord")throw new Error("Choose a qualifying Demon Lord race at level 3 before unlocking vassals.");
    const cap=vassalCapacityForLevel(s.player.level);if(s.vassals.length>=cap)throw new Error(`Vassal capacity reached (${cap}).`);
    if(!character||!character.name||!character.race||!character.method)throw new Error("Vassal candidate details are incomplete.");
    const initialRank=CHARACTER_STAT_RANKS.includes(String(character.rank||"").toUpperCase())?String(character.rank).toUpperCase():"E";
    const v={id:uid("vassal"),name:character.name,race:character.race,level:Math.min(100,Math.max(1,Math.floor(Number(character.level)||1))),rank:initialRank,method:character.method,status:"loyal",covert:String(character.race).toLowerCase()==="human",subjectUnitIds:[],equipment:clone(character.equipment||{}),baseCombatProfile:character.baseCombatProfile?clone(character.baseCombatProfile):null,hybridBaseRace:character.hybridBaseRace||null,hybridDisplayName:character.hybridDisplayName||null,skills:clone(character.skills||[]),activeSkills:clone(character.activeSkills||[]),skillPools:clone(character.skillPools||{}),creatureSkillPools:!!character.creatureSkillPools,playstyle:clone(character.playstyle||{}),classPersonality:clone(character.classPersonality||{}),veterancyPersonality:clone(character.veterancyPersonality||{}),isVassal:true,veterancyRecord:character.veterancyRecord?clone(character.veterancyRecord):undefined,veterancyStars:character.veterancyStars,veterancyLevel:character.veterancyLevel,veterancyXP:character.veterancyXP,veterancySP:character.veterancySP,veterancySkillState:character.veterancySkillState?clone(character.veterancySkillState):undefined,personality:character.personality||"brave",personalityProfileVersion:Number(character.personalityProfileVersion)||1,unlockedActiveSkillIds:clone(character.unlockedActiveSkillIds||[]),unlockedPassiveSkillIds:clone(character.unlockedPassiveSkillIds||[]),unlockedUltimateSkillIds:clone(character.unlockedUltimateSkillIds||[]),maxHpMultiplier:Math.max(.1,Number(character.maxHpMultiplier)||1),xp:0,sp:Math.max(0,Number(character.sp)||0),statRanks:clone(character.statRanks||Object.fromEntries(CHARACTER_STAT_NAMES.map(stat=>[stat,initialRank]))),statInvestment:clone(character.statInvestment||{}),statProgress:clone(character.statProgress||{}),evolution:clone(character.evolution||{unlockedMilestones:[]}),stackUnitId:null,stackGroupId:null,leadsStack:false,orders:"guard",createdTurn:s.meta.turn,deployment:{mode:"throne",floorId:"floor-1"}};
    ensureCharacterStats(v);recordEvolutionMilestones(v);
    const stats=vassalCombatStats(v),f=floor(s,"floor-1"),throne=s.dungeon.rooms.find(r=>r.floorId===f.id&&r.template==="throne_room")||{x:(f.core?.x??8)-1,y:f.core?.y??9};
    v.hp=stats.hp;v.maxHp=stats.hp;v.damage=stats.damage;v.speed=stats.speed;v.deployment.position={x:throne.x,y:throne.y};
    s.vassals.push(v);s.units.push(vassalUnitFor(s,v,v.deployment.position));s.player.vassalIds.push(v.id);ensureRelationships(s);
    for(const other of s.vassals)if(other.id!==v.id){adjustRelationship(s,v.id,other.id,{trust:5,bond:3});adjustRelationship(s,other.id,v.id,{trust:5,bond:3});}
    addEvent(s,"vassal",v.name+" has become your vassal and is stationed in the Throne Room.",{vassalId:v.id});return clone(v);
  }
  function makeUnitVassal(s,unitId,options={}){
    if(s.combat?.active)throw new Error("A friendly unit cannot be made a vassal during combat.");
    const unit=(s.units||[]).find(member=>member.id===unitId&&!member.vassal&&!member.vassalId&&member.status==="active"&&member.unitKey);
    if(!unit)throw new Error("Choose an active friendly summoned unit stack.");
    return completeVassalRecruitment(s,unitId,options);
  }
  function makeSlimeVassal(s,unitId) {const unit=s.units.find(u=>u.id===unitId);if(!unit||unit.unitKey!=="slime")throw new Error("Choose an active summoned slime stack.");return makeUnitVassal(s,unitId);}
  function releaseVassal(s,id) {
    const missionVassal=(s.vassals||[]).find(v=>v.id===id);if(missionVassal?.intelMissionId)throw new Error("A vassal cannot be released while away on an intelligence expedition.");
    const i=s.vassals.findIndex(v=>v.id===id);if(i<0)throw new Error("Vassal not found.");
    const v=s.vassals[i];detachVassalFromStack(s,v);s.vassals.splice(i,1);s.units=s.units.filter(u=>u.vassalId!==id);s.player.vassalIds=s.player.vassalIds.filter(x=>x!==id);syncVassalApCapacity(s);
    addEvent(s,"vassal",`${v.name} was released and can no longer leave a territory as a vassal.`);return clone(v);
  }

  function resolveHumanDamage(b,target,damage,source="blunt",attackCategory="melee",weaponRating=null,durabilityDamageBase=null,attacker=null,gameState=null) {
    if(attacker?.id)target.lastDamagedById=attacker.id;
    const incoming=Math.max(0,Math.round(Number(damage)||0)),shield=Math.max(0,Math.round(Number(target.skillShield)||0)),absorbed=Math.min(incoming,shield);
    if(absorbed>0){target.skillShield=shield-absorbed;damage=incoming-absorbed;b.log.unshift(target.name+"'s skill shield absorbed "+absorbed+" damage.");}
    if(damage<=0){if(durabilityDamageBase>0){const bodyParts=initializeBodyParts(target),eligible=Object.keys(bodyParts).filter(k=>!bodyParts[k].obliterated),part=eligible[Math.floor(Math.random()*eligible.length)]||"torso";resolveArmorDamage(target,0,weaponRating??100,attackCategory,part,null,durabilityDamageBase);}return target.status;}
    const hpBeforeDamage=Math.max(0,Number(target.hp)||0);
    const split=trySplitEnemy(b,target,damage);damage=split.damage;const bodyParts=initializeBodyParts(target),eligible=Object.keys(bodyParts).filter(k=>!bodyParts[k].obliterated),part=eligible[Math.floor(Math.random()*eligible.length)]||"torso",armorResult=resolveArmorDamage(target,damage,weaponRating??100,attackCategory,part,null,durabilityDamageBase),survival=applySpecialSurvival(target,Math.round(armorResult.damage*statusIncomingDamageMultiplier(target,/fire|burn|immolat/i.test(source)?"fire":/ice|frost/i.test(source)?"ice":null,attackCategory)),source);damage=survival.damage;target.hp=Math.max(0,target.hp-damage);target.lastHit=Date.now();staminaDamage(target,damage);applyWound(target,damage,source,part);if(armorResult.armor)b.log.unshift(target.name+"'s "+armorResult.armor+" "+(armorResult.pierced?"was pierced":"absorbed part of the hit")+" ("+Math.round(armorResult.multiplier*100)+"% damage; durability "+armorResult.durability+"/"+armorResult.maxDurability+").");if(survival.saved)b.log.unshift(target.name+" survived a lethal blow due to "+survival.saved+".");
    if(target.hp===0){
      if(target.deathCause==="pain shock"){
        target.status="defeated";target.icon="💀";b.log.unshift(target.name+" died from pain shock.");
      }else if(Math.random()<.20){
        target.status="downed";target.downedAtTurn=b.turn;target.downedAtRound=b.round;target.demonLordDownedById=attacker?.id==="player"?"player":null;target.icon="✚";addInjury(target,"Critical injury");
        b.log.unshift(target.name+" was critically injured and is downed.");
      }else{
        target.status="defeated";target.icon="💀";
        b.log.unshift(target.name+" was defeated.");
        if(b.partyState){
          b.partyState.recentDeaths=[...(b.partyState.recentDeaths||[]),{turn:b.turn,id:target.id}];
          if(target.id===b.partyState.leaderId){
            b.partyState.leaderDeaths=(b.partyState.leaderDeaths||0)+1;
            const successor=b.enemies.find(e=>e.id!==target.id&&e.status==="active"&&e.hp>0);
            b.partyState.leaderId=successor?.id||null;
            b.log.unshift(successor?successor.name+" became the new party leader.":"The human party has no eligible leader remaining.");
            if((b.partyState.leaderDeaths||0)>=3)b.partyState.retreatReason="Three party leaders were killed.";
          }
        }
      }
      if(target.status==="defeated"&&attacker?.id==="player")target.demonLordPersonalKill=true;
      if(target.status==="defeated"&&gameState&&attacker?.id)awardCombatKillXP(gameState,b,target,attacker);
      if(target.status==="defeated"){for(const ally of b.enemies||[]){if(ally.id===target.id||ally.status!=="active")continue;const bond=Math.max(Number(b.relationships?.[target.id+"::"+ally.id]?.bond)||0,Number(b.relationships?.[ally.id+"::"+target.id]?.bond)||0);if(bond>=80){applyStatusEffect(ally,"enraged",{amount:35,source:"bonded_character_death"});const effect=statusEffect(ally,"enraged");if(effect)effect.remainingTurns=2;b.log.unshift(ally.name+" became Enraged after the death of bonded "+target.name+".");}}}
    }else{
      const chance=target.hp/Math.max(1,target.maxHp)<=.33?.10:.03;
      if(Math.random()<chance){
        target.status="downed";target.downedAtTurn=b.turn;target.downedAtRound=b.round;target.downedHp=target.hp;target.demonLordDownedById=attacker?.id==="player"?"player":null;target.hp=0;target.icon="✚";addInjury(target,"Combat injury");
        b.log.unshift(target.name+" was knocked down by the hit.");
      }
    }
    const actualHpLoss=Math.max(0,hpBeforeDamage-(Number(target.hp)||0));
    if(actualHpLoss>0&&attacker?.id){recordCombatThreat(target,attacker,actualHpLoss*(isDedicatedGuardian(attacker)?1.45:1),"damage",Number(b.turn)||1);if(gameState?.combat)recordCombatActionWitnessThreat(gameState,b,attacker,target,"damage",actualHpLoss*.55,0,{excludeAffected:true});}
    return target.status;
  }

  // ORDER raid selection: travel distance is evaluated independently from party quotas.
  // Coordinates are world-map squares; Manhattan distance is used for orthogonal world travel.
  // Threat is deliberately a neutral hook until the threat system is designed.
  function evaluateOrderRaidTravel(distance,dungeonRank="C") {
    const d=Number(distance);
    if(!Number.isFinite(d)||d<0)throw new Error("Raid distance must be a non-negative world-square distance.");
    const rank=String(dungeonRank||"C").toUpperCase();
    const isSRaid=rank==="S";
    const threat=arguments.length>2?clamp(Number(arguments[2])||0,0,100):0;
    const threatFactor=threat>=80?Math.min(2.5,1+(threat-80)/13.333):1;
    const effectiveDistance=d/threatFactor;
    const allowed=isSRaid||effectiveDistance<=40;
    const chanceMultiplier=isSRaid?1:(effectiveDistance>20?0.5:1);
    return {distance:d,allowed,chanceMultiplier,distancePenalty:chanceMultiplier===0.5?0.5:0,distanceTieBreak:-effectiveDistance,threatLevel:threat,threatPriorityMultiplier:1+threat/100,threatOverridesDistance:threat>=80,effectiveDistance};
  }
  function worldSquareDistance(from,to) {
    if(!from||!to||![from.x,from.y,to.x,to.y].every(Number.isFinite))throw new Error("World-map coordinates are required to calculate raid distance.");
    return Math.abs(from.x-to.x)+Math.abs(from.y-to.y);
  }


  // ORDER threat, national intelligence, diplomacy, and Vengeance campaign state.
  // Country-level adventurer pools are supplied by the world/roster systems as they are implemented.
  const ORDER_COUNTRIES = [
    "Afghanistan","Albania","Algeria","Andorra","Angola","Antigua and Barbuda","Argentina","Armenia","Australia","Austria","Azerbaijan","Bahamas","Bahrain","Bangladesh","Barbados","Belarus","Belgium","Belize","Benin","Bhutan","Bolivia","Bosnia and Herzegovina","Botswana","Brazil","Brunei","Bulgaria","Burkina Faso","Burundi","Cabo Verde","Cambodia","Cameroon","Canada","Central African Republic","Chad","Chile","China","Colombia","Comoros","Congo","Costa Rica","Côte d'Ivoire","Croatia","Cuba","Cyprus","Czechia","Democratic Republic of the Congo","Denmark","Djibouti","Dominica","Dominican Republic","Ecuador","Egypt","El Salvador","Equatorial Guinea","Eritrea","Estonia","Eswatini","Ethiopia","Fiji","Finland","France","Gabon","Gambia","Georgia","Germany","Ghana","Greece","Grenada","Guatemala","Guinea","Guinea-Bissau","Guyana","Haiti","Honduras","Hungary","Iceland","India","Indonesia","Iran","Iraq","Ireland","Israel","Italy","Jamaica","Japan","Jordan","Kazakhstan","Kenya","Kiribati","Kosovo","Kuwait","Kyrgyzstan","Laos","Latvia","Lebanon","Lesotho","Liberia","Libya","Liechtenstein","Lithuania","Luxembourg","Madagascar","Malawi","Malaysia","Maldives","Mali","Malta","Marshall Islands","Mauritania","Mauritius","Mexico","Micronesia","Moldova","Monaco","Mongolia","Montenegro","Morocco","Mozambique","Myanmar","Namibia","Nauru","Nepal","Netherlands","New Zealand","Nicaragua","Niger","Nigeria","North Korea","North Macedonia","Norway","Oman","Pakistan","Palau","Palestine","Panama","Papua New Guinea","Paraguay","Peru","Philippines","Poland","Portugal","Qatar","Romania","Russia","Rwanda","Saint Kitts and Nevis","Saint Lucia","Saint Vincent and the Grenadines","Samoa","San Marino","Sao Tome and Principe","Saudi Arabia","Senegal","Serbia","Seychelles","Sierra Leone","Singapore","Slovakia","Slovenia","Solomon Islands","Somalia","South Africa","South Korea","South Sudan","Spain","Sri Lanka","Sudan","Suriname","Sweden","Switzerland","Syria","Taiwan","Tajikistan","Tanzania","Thailand","Timor-Leste","Togo","Tonga","Trinidad and Tobago","Tunisia","Türkiye","Turkmenistan","Tuvalu","Uganda","Ukraine","United Arab Emirates","United Kingdom","United States","Uruguay","Uzbekistan","Vanuatu","Vatican City","Venezuela","Vietnam","Yemen","Zambia","Zimbabwe"
  ];
  const ORDER_THREAT_ACTIONS = Object.freeze({
    rapid_conquest:5, excessive_raids:4, dungeon_killings:3, renowned_team_wipe:9,
    demon_lord_revealed:5, sanctuary_attack:8, hostile_deception:6, isolated_expansion:4,
    order_settlement_destroyed:7, order_official_killed:6, rescue_party_destroyed:8,
    trade_route_attacked:5, demon_lord_alliance:8, force_buildup:3, demands_refused:2,
    famous_adventurer_displayed:8
  });
  const ORDER_CALM_ACTIONS = Object.freeze({
    trade_with_order:2, lost_territory:3, exp_farming_destination:3, demon_lord_hidden:1,
    rare_item_offering:3, adventurers_survive:2, captured_adventurers_released:4,
    bodies_returned:2, reparations_paid:4, peaceful_passage:2,
    diplomatic_agreement:3, order_monster_threat_defeated:4
  });
  const ORDER_RANK_SCORE = Object.freeze({F:0,E:1,D:2,C:3,B:4,A:5,S:6});
  const ADVENTURER_ACTIVE_POPULATION_FRACTION=0.0005;
  const ADVENTURER_CLASS_RANK_WEIGHTS=Object.freeze({F:45,E:25,D:14,C:8,B:5,A:3});
  const ADVENTURER_CLASS_RANKS=Object.freeze(["F","E","D","C","B","A"]);
  const ADVENTURER_OVERALL_RANKS=Object.freeze(["F","E","D","C","B","A","S","S+","SS","SSR"]);
  const ADVENTURER_FIRST_NAME_FALLBACK=["Alden","Mira","Rowan","Elara","Cassian","Soren","Lyra","Bram","Iris","Darian"];
  const ADVENTURER_LAST_NAME_FALLBACK=["Ashford","Blackthorn","Duskwood","Emberfall","Frostmere","Greywatch","Ravenshade","Stormvale"];
  function adventurerRankIndex(rank){
    const key=String(rank||"F").toUpperCase();
    return ["S","S+","SS","SSR"].includes(key)?6:Math.max(0,["F","E","D","C","B","A"].indexOf(key));
  }
  function adventurerRankFromStats(character){
    if(!character)return "F";
    return calculateCharacterOverallRank(character);
  }
  function rollAdventurerClassRank(){
    const total=Object.values(ADVENTURER_CLASS_RANK_WEIGHTS).reduce((n,v)=>n+v,0);
    let roll=Math.random()*total;
    for(const rank of ADVENTURER_CLASS_RANKS){roll-=ADVENTURER_CLASS_RANK_WEIGHTS[rank]||0;if(roll<0)return rank;}
    return "F";
  }
  function adventurerClassRoster(rank){
    const classes=Object.values(window.GameSkillCatalogue?.classes||{}),matching=classes.filter(c=>String(c.rank||"F").toUpperCase()===String(rank||"F").toUpperCase());
    return matching.length?matching[Math.floor(Math.random()*matching.length)]:null;
  }
  function adventurerRoleForClass(cls){
    const category=String(cls?.category||"Physical Fighter");
    return ({"Tank":"tank","Physical Fighter":"melee","Melee Fighter":"melee","Ranged Fighter":"ranged","Mage":"mage","Healer":"healer","Support":"support"})[category]||"melee";
  }
  function adventurerName(country,sequence){
    const pool=window.GameCharacterNameData?.[String(country?.origin||"Old English")];
    const firstNames=pool?.firstNames?.length?pool.firstNames:ADVENTURER_FIRST_NAME_FALLBACK;
    const lastNames=pool?.lastNames?.length?pool.lastNames:ADVENTURER_LAST_NAME_FALLBACK;
    const first=firstNames[Math.floor(Math.random()*firstNames.length)],last=lastNames[Math.floor(Math.random()*lastNames.length)];
    return {firstName:first,lastName:last,name:first+" "+last};
  }
  function makePersistentAdventurer(s,registry,country,classRank,options={}){
    const id=uid("adventurer"),cls=adventurerClassRoster(classRank),name=adventurerName(country,registry.nextNameIndex++);
    const category=String(cls?.category||"").toLowerCase();
    const sStats=category==="mage"?["Magic","Mana"]:category==="healer"?["Magic","Knowledge"]:category==="support"?["Knowledge","Mana"]:["Body","Power"];
    const classRankProfile=String(classRank).toUpperCase()==="S"
      ?Object.fromEntries(["Magic","Mana","Body","Power","Knowledge"].map(stat=>[stat,sStats.includes(stat)?"S":"A"]))
      :{Magic:"F",Mana:"F",Body:"F",Power:"F",Knowledge:"F"};
    const statRanks=options.governmentHead
      ?{Magic:"S",Mana:"S",Body:"A",Power:"A",Knowledge:"A"}
      :classRankProfile;
    const classId=cls?.classId||("fallback-"+String(classRank).toLowerCase()+"-"+String(options.role||"fighter"));
    const className=cls?.className||String(classRank)+"-Rank "+String(options.role||"Fighter");
    const character={
      id,creatureDefinitionId:HUMAN_BASE_DEFINITION.id,baseXP:Number(HUMAN_BASE_DEFINITION.baseXP),baseDamage:Number(HUMAN_BASE_DEFINITION.damage)||1,damage:Number(HUMAN_BASE_DEFINITION.damage)||1,
      hp:Number(HUMAN_BASE_DEFINITION.hp)||65,maxHp:Number(HUMAN_BASE_DEFINITION.hp)||65,baseMaxHp:Number(HUMAN_BASE_DEFINITION.hp)||65,
      race:"Human",species:HUMAN_BASE_DEFINITION.species,isHumanoid:true,canUseWeapons:true,size:Number(HUMAN_BASE_DEFINITION.size)||1,totalSize:Number(HUMAN_BASE_DEFINITION.size)||1,
      speed:Number(HUMAN_BASE_DEFINITION.speed)||25,baseSpeed:Number(HUMAN_BASE_DEFINITION.speed)||25,range:Number(HUMAN_BASE_DEFINITION.range)||1,
      name:name.name,firstName:name.firstName,lastName:name.lastName,sex:Math.random()<.5?"Female":"Male",age:18+Math.floor(Math.random()*35),
      country:country.name,countryId:country.id,origin:country.origin||null,status:options.governmentHead?"government":"active",
      isAdventurer:true,isNamedAdventurer:true,governmentHead:!!options.governmentHead,availableFromDay:options.governmentHead?366:1,
      classId,className,classCategory:cls?.category||"Physical Fighter",role:adventurerRoleForClass(cls),classRank:String(classRank).toUpperCase(),
      level:1,characterLevel:1,statRanks,rank:"F",overallRank:"F",morality:50,partyId:null,
      renown:0,fame:0,infamy:0,achievements:{sRankDemonLordClear:false},
      records:{raidsCompleted:0,raidsFailed:0,demonLordsDefeated:0,vassalsDefeated:0,priorRaidCaptivesRescued:0,timesCaptured:0,memberLosses:0},
      classProgression:{currentClassId:classId,currentClassLevel:1,characterLevel:1,previousClasses:[],classUnlocks:[{classId,level:1}],unlockedSkills:[],unlockedPassives:[],unlockedUltimates:[],unlockedMilestones:[]}
    };
    if(options.governmentHead){character.rank="S";character.overallRank="S";}
    else {character.rank=adventurerRankFromStats(character);character.overallRank=character.rank;}
    if(cls){character.preferredWeaponTypes=Array.isArray(cls.preferredWeaponTypes)?cls.preferredWeaponTypes.slice():[];}
    if(cls&&window.GameClassCatalog)attachClassPlaystyles([character],window.GameClassCatalog);
    assignPreferredWeaponLoadout(character);
    applyVeterancyState(character);
    registry.adventurers[id]=character;
    if(options.governmentHead)registry.governmentHeads[id]=character;
    return character;
  }
  function createPersistentParty(s,registry,country,members,index=0){
    if(!Array.isArray(members)||members.length<2||members.length>20)throw new Error("A persistent adventurer party must contain 2–20 members.");
    const id=uid("adventurer-party"),leader=members[0],suffix=leader.lastName||leader.name||("Company "+(index+1));
    const partyNames=["Company","Vanguard","Expedition","Covenant","Pioneers","Wayfarers","Sentinels","Freeblades"];
    const party={id,name:suffix+" "+partyNames[index%partyNames.length],countryId:country.id,country:country.name,origin:country.origin||null,
      leaderId:leader.id,memberIds:members.map(m=>m.id),renown:0,fame:0,infamy:0,guildId:null,guildName:null,status:"active",
      createdTurn:s.meta?.turn||1,achievements:{sRankDemonLordClear:false},
      records:{raidsCompleted:0,raidsFailed:0,demonLordsDefeated:0,vassalsDefeated:0,priorRaidCaptivesRescued:0,memberLosses:0}};
    registry.parties[id]=party;country.partyIds.push(id);
    for(const member of members){member.partyId=id;member.status="active";if(!country.adventurerIds.includes(member.id))country.adventurerIds.push(member.id);}
    return party;
  }
  function partitionPersistentAdventurers(s,registry,country,members){
    let cursor=0,index=0;
    while(cursor<members.length){
      const remaining=members.length-cursor;
      let size=remaining<=20?remaining:4+Math.floor(Math.random()*5);
      if(remaining-size===1)size--;
      size=Math.max(2,Math.min(20,size));
      const partyMembers=members.slice(cursor,cursor+size);
      if(partyMembers.length<2)break;
      createPersistentParty(s,registry,country,partyMembers,index++);
      cursor+=size;
    }
  }

  const DIPLOMACY_FEAR_TIERS=Object.freeze([
    {min:0,max:9,name:"Unconcerned"},{min:10,max:24,name:"Wary"},{min:25,max:39,name:"Uneasy"},
    {min:40,max:59,name:"Afraid"},{min:60,max:79,name:"Terrified"},{min:80,max:100,name:"Broken"}
  ]);
  const DIPLOMACY_TREATIES=Object.freeze({
    trade_agreement:{name:"Trade Agreement",description:"Establishes peaceful commercial ties and gradually builds trust.",dailyTrust:.25,dailyBond:.04},
    open_borders:{name:"Open Borders",description:"Permits authorized foreign adventurers to enter this country.",dailyTrust:.15,dailyBond:.02},
    cultural_exchange:{name:"Cultural Exchange",description:"Builds familiarity and personal bonds between the two leaderships.",dailyTrust:.12,dailyBond:.22},
    mutual_assistance:{name:"Mutual Assistance",description:"Records a non-war aid commitment. It does not dispatch troops or resolve battles.",dailyTrust:.18,dailyBond:.08},
    protection_pact:{name:"Protection Pact",description:"Records a political protection promise without changing faction allegiance or implementing warfare.",dailyTrust:.22,dailyBond:.06},
    intelligence_sharing:{name:"Intelligence Sharing Agreement",description:"Both rulers share newly acquired intelligence for a three-month term.",dailyTrust:0,dailyBond:0},
    intelligence_supplier:{name:"Intelligence Supplier Agreement",description:"One ruler supplies newly acquired intelligence to the other for weekly payment over three months.",dailyTrust:0,dailyBond:0},
    vassalage:{name:"Political Vassalage",description:"Places the country under Chaos sovereignty and changes its political faction alignment to Chaos.",dailyTrust:.08,dailyBond:.03}
  });
  function normalizeDiplomacyFaction(value){
    const faction=String(value||"neutral").toLowerCase().replace(/[ _-]/g,"");
    if(["chaos","demonlord","you"].includes(faction))return "chaos";
    if(faction==="order")return "order";
    return "neutral";
  }
  function diplomacyHash(value){
    const text=String(value??"");let hash=2166136261;
    for(let i=0;i<text.length;i++){hash^=text.charCodeAt(i);hash=Math.imul(hash,16777619);}
    return hash>>>0;
  }
  function diplomacySeed(s,key){return diplomacyHash(String(s?.meta?.seed||1)+"|"+String(key));}
  function diplomacyRange(s,countryId,key,min=20,max=80){return min+(diplomacySeed(s,countryId+"|"+key)%(max-min+1));}
  function diplomacyActorId(s){return s?.player?.isRivalDemonLord===true?String(s.player.id||"rival-demon-lord"):"player";}
  function diplomacyLeader(s,id){
    if(!id)return null;
    if(id==="player"||(s?.player?.isRivalDemonLord===true&&String(id)===String(s.player.id))){
      if(s?.player?.isRivalDemonLord===true&&s?.world?.rivalDemonLordHomeCountry)
        return {character:s.player,country:s.world.rivalDemonLordHomeCountry};
      return null;
    }
    const registry=s?.world?.order?.namedAdventurers,character=registry?.governmentHeads?.[id]||registry?.adventurers?.[id];
    if(!character)return null;
    const country=registry?.countries?.[character.countryId];
    if(!country||String(country.leaderId||country.governmentHeadId||"")!==String(id))return null;
    return {character,country};
  }
  function diplomacyLeadershipGoals(character){
    const leadership=character?.nationalLeadership||{};
    return [...new Set([leadership.primaryGoal,...(leadership.secondaryGoals||[])].filter(Boolean).map(String))];
  }
  function diplomacyGoalCompatibility(from,to){
    const left=diplomacyLeadershipGoals(from?.character),right=diplomacyLeadershipGoals(to?.character);
    const shared=left.filter(goal=>right.includes(goal)).length;
    const conflicts=[["strengthen_chaos","contain_chaos"],["preserve_order","undermine_order"]];
    let tension=0;
    for(const [a,b] of conflicts)if((left.includes(a)&&right.includes(b))||(left.includes(b)&&right.includes(a)))tension++;
    const sharedNeighbors=(from?.country?.neighborIds||[]).filter(id=>(to?.country?.neighborIds||[]).includes(id)).length;
    return {trust:Math.min(16,shared*8)+Math.min(6,sharedNeighbors*2)-tension*12,
      bond:Math.min(20,shared*11)+Math.min(4,sharedNeighbors*2)-tension*8};
  }
  function diplomacySeededOffset(s,key,spread){
    const width=Math.max(0,Math.floor(Number(spread)||0));
    return (diplomacySeed(s,key)%(width*2+1))-width;
  }
  function diplomacyTrait(character,key){return clamp(Number(character?.nationalLeadership?.traits?.[key]??50),0,100);}
  function diplomacyPlayerGoalAffinity(leader){
    const scores={seek_chaos_protection:18,strengthen_chaos:10,undermine_order:7,secure_resources:5,
      preserve_nation:3,secure_trade:2,protect_subjects:4,maintain_autonomy:0,balance_powers:1,
      protect_independence:-2,undermine_rival:2,contain_chaos:-12,preserve_order:-8,maintain_unity:-2,
      secure_borders:0,strengthen_defenses:1,expand_influence:0};
    return diplomacyLeadershipGoals(leader).reduce((sum,goal,index)=>sum+(scores[goal]||0)*(index===0?1:.45),0);
  }
  function diplomacyRelationshipDefault(s,fromId,toId){
    const from=diplomacyLeader(s,fromId),to=diplomacyLeader(s,toId);
    if(!from&&!to)return null;
    if(from&&to){
      const a=from.character,b=to.character,compatibility=diplomacyGoalCompatibility(from,to);
      const trust=46
        +(diplomacyTrait(a,"diplomacy")-50)*.16
        +(diplomacyTrait(a,"pragmatism")-50)*.10
        +(diplomacyTrait(a,"loyalty")-50)*.08
        -(diplomacyTrait(a,"deceitfulness")-50)*.12
        -(diplomacyTrait(a,"aggression")-50)*.06
        +(diplomacyTrait(b,"loyalty")-50)*.08
        -(diplomacyTrait(b,"deceitfulness")-50)*.08
        +compatibility.trust+diplomacySeededOffset(s,fromId+"->"+toId+"|initial-trust",7);
      const bond=12
        +(diplomacyTrait(a,"diplomacy")+diplomacyTrait(b,"diplomacy")-100)*.04
        +(diplomacyTrait(a,"loyalty")+diplomacyTrait(b,"loyalty")-100)*.035
        +compatibility.bond+diplomacySeededOffset(s,fromId+"->"+toId+"|initial-bond",3);
      return {trust:clamp(Math.round(trust),0,100),bond:clamp(Math.round(bond),0,100)};
    }
    if(from){
      const leader=from.character,goalAffinity=diplomacyPlayerGoalAffinity(leader);
      const trust=46
        +(diplomacyTrait(leader,"diplomacy")-50)*.14
        +(diplomacyTrait(leader,"pragmatism")-50)*.10
        +(diplomacyTrait(leader,"loyalty")-50)*.07
        -(diplomacyTrait(leader,"deceitfulness")-50)*.11
        -(diplomacyTrait(leader,"aggression")-50)*.035
        +goalAffinity+diplomacySeededOffset(s,fromId+"->player|initial-trust",6);
      const bond=8+Math.max(0,goalAffinity)*.55
        +(diplomacyTrait(leader,"loyalty")-50)*.04
        +(diplomacyTrait(leader,"diplomacy")-50)*.03
        +diplomacySeededOffset(s,fromId+"->player|initial-bond",3);
      return {trust:clamp(Math.round(trust),0,100),bond:clamp(Math.round(bond),0,100)};
    }
    const leader=to.character,goalAffinity=diplomacyPlayerGoalAffinity(leader);
    const trust=50
      +(diplomacyTrait(leader,"loyalty")-50)*.08
      -(diplomacyTrait(leader,"deceitfulness")-50)*.12
      +(diplomacyTrait(leader,"diplomacy")-50)*.03
      +goalAffinity*.30+diplomacySeededOffset(s,"player->"+toId+"|initial-trust",5);
    const bond=8+Math.max(0,goalAffinity)*.20
      +(diplomacyTrait(leader,"loyalty")-50)*.02
      +diplomacySeededOffset(s,"player->"+toId+"|initial-bond",2);
    return {trust:clamp(Math.round(trust),0,100),bond:clamp(Math.round(bond),0,100)};
  }
  function diplomacyCountryPowerScore(country){
    const territories=Math.max(1,Number(country?.territoryCount)||1);
    const population=Math.max(1,Number(country?.currentPopulation??country?.startingPopulation)||1);
    return Math.sqrt(territories*population);
  }
  function diplomacyFearDefault(s,fromId,toId){
    const from=diplomacyLeader(s,fromId),to=diplomacyLeader(s,toId);
    if(!from&&!to)return 0;
    if(from&&!to){
      const rankIndex=Math.max(0,["F","E","D","C","B","A","S","S+","SS","SSR"].indexOf(String(s.player?.rank||"E").toUpperCase()));
      const level=Math.max(1,Number(s.player?.level)||1);
      const activeForces=(s.units||[]).filter(unit=>unit.status==="active"&&Number(unit.hp)>0).reduce((sum,unit)=>sum+Math.max(1,Number(unit.count)||1),0);
      const subjectForces=(s.vassals||[]).filter(vassal=>vassal.status!=="dead"&&vassal.status!=="released").length;
      const demonLordThreat=22+Math.min(18,(level-1)*.12)+rankIndex*1.8+Math.min(8,activeForces*.35)+Math.min(5,subjectForces*.5);
      return clamp(Math.round(demonLordThreat+(diplomacyTrait(from.character,"fearfulness")-50)*.12),0,100);
    }
    if(!from&&to)return 0;
    let fear=4;
    if((from.country.neighborIds||[]).includes(to.country.id))fear+=14;
    const powerRatio=diplomacyCountryPowerScore(to.country)/Math.max(1,diplomacyCountryPowerScore(from.country));
    fear+=Math.min(40,Math.max(0,Math.round((powerRatio-1)*32)));
    fear+=(diplomacyTrait(from.character,"fearfulness")-50)*.12;
    fear+=(diplomacyTrait(to.character,"aggression")-50)*.10;
    fear+=(diplomacyTrait(to.character,"ambition")-50)*.04;
    return clamp(Math.round(fear),0,100);
  }
  function createNationalLeadership(s,country){
    const faction=normalizeDiplomacyFaction(country.factionAlignment),traits={};
    for(const key of ["ambition","greed","aggression","caution","diplomacy","loyalty","deceitfulness","fearfulness","independence","pragmatism"])traits[key]=diplomacyRange(s,country.id,key,20,80);
    const pools={
      neutral:["preserve_nation","seek_chaos_protection","secure_trade","balance_powers","protect_independence","strengthen_defenses"],
      order:["preserve_order","contain_chaos","secure_borders","maintain_unity","undermine_rival","expand_influence"],
      chaos:["strengthen_chaos","undermine_order","secure_resources","expand_influence","maintain_autonomy","protect_subjects"]
    };
    const goals=pools[faction]||pools.neutral,first=diplomacySeed(s,country.id+"|primary-goal")%goals.length;
    let second=diplomacySeed(s,country.id+"|secondary-goal")%goals.length;if(second===first)second=(second+1)%goals.length;
    return {traits,primaryGoal:goals[first],secondaryGoals:[goals[second]],assignedDay:Number(s.meta?.day)||1,goalVersion:1};
  }
  function createDemonLordLeadershipProfile(seed,id,day=1){
    const safeSeed=Math.max(1,Math.floor(Number(seed)||1));
    const safeId=String(id||"").trim();
    if(!safeId)throw new Error("A stable Demon Lord ID is required for personality generation.");
    return createNationalLeadership({meta:{seed:safeSeed,day:Math.max(1,Math.floor(Number(day)||1))}},
      {id:safeId,factionAlignment:"chaos"});
  }
  function diplomacyState(s){
    s.world=s.world&&typeof s.world==="object"?s.world:{};
    const d=s.world.diplomacy&&typeof s.world.diplomacy==="object"?s.world.diplomacy:{};
    s.world.diplomacy=d;d.schemaVersion=1;d.initialized=!!d.initialized;
    d.countries=d.countries&&typeof d.countries==="object"?d.countries:{};
    d.fearRelations=d.fearRelations&&typeof d.fearRelations==="object"?d.fearRelations:{};
    d.treaties=Array.isArray(d.treaties)?d.treaties:[];d.proposals=Array.isArray(d.proposals)?d.proposals:[];d.history=Array.isArray(d.history)?d.history:[];d.secrets=Array.isArray(d.secrets)?d.secrets:[];
    d.lastProcessedDay=Number.isFinite(d.lastProcessedDay)?d.lastProcessedDay:0;d.resolutionSequence=Math.max(0,Math.floor(Number(d.resolutionSequence)||0));
    const defaultRules={
      chaosVictory:"If Chaos eliminates Order, Chaos wins and all remaining Order and Neutral populations are eliminated.",
      orderVictory:"If Order eliminates Chaos, Order wins and all Chaos population is eliminated.",
      neutralVictory:"If Neutral wins, all three factions survive.",
      victoryOutcomes:{chaos:{eliminates:["order","neutral"]},order:{eliminates:["chaos"]},neutral:{eliminates:[]}},
      minimumDeathsPercent:50,
      mortalityFailure:"At least half of the world population must die by game end. Otherwise every faction loses and all sides die.",
      vassalageProtection:"A country that accepts Chaos political vassalage is politically reclassified as Chaos and is protected from Neutral/Order elimination in a Chaos victory.",
      protectionPactsDoNotReclassify:true
    };
    d.rules={...defaultRules,...(d.rules||{})};
    d.rules.victoryOutcomes={...defaultRules.victoryOutcomes,...(d.rules?.victoryOutcomes||{})};
    return d;
  }
  function initializeDiplomacy(s,sourceCountries=[]){
    const registry=s?.world?.order?.namedAdventurers;if(!registry?.initialized)return {initialized:false,reason:"The country leader registry is not initialized."};
    const d=diplomacyState(s),sourceById=new Map((Array.isArray(sourceCountries)?sourceCountries:[]).map(source=>[String(source.id||source.name||""),source]));
    for(const country of Object.values(registry.countries||{})){
      const source=sourceById.get(String(country.id))||{};
      if(!country.leaderId)country.leaderId=country.governmentHeadId||null;
      const leader=registry.governmentHeads?.[country.leaderId]||registry.adventurers?.[country.leaderId];if(!leader)continue;
      if(!country.factionAlignment)country.factionAlignment=normalizeDiplomacyFaction(source.factionAlignment);
      else country.factionAlignment=normalizeDiplomacyFaction(country.factionAlignment);
      if(!country.initialFactionAlignment)country.initialFactionAlignment=country.factionAlignment;
      if(Array.isArray(source.neighborIds))country.neighborIds=[...new Set(source.neighborIds.map(String).filter(id=>id&&id!==country.id))];
      else country.neighborIds=Array.isArray(country.neighborIds)?country.neighborIds:[];
      country.territoryCount=Math.max(1,Math.floor(Number(source.territoryCount??country.territoryCount)||1));
      country.polityTitle=source.polityTitle||country.polityTitle||"Realm";
      country.capitalName=source.capitalName||country.capitalName||null;
      country.governmentType=country.governmentType||source.governmentType||[
        "Absolute Monarchy","Feudal Monarchy","Republic","Merchant Republic","Military State","Theocracy","Clan Confederation","Magocracy","Tribal Confederation"
      ][diplomacySeed(s,country.id+"|government")%9];
      leader.nationalLeadership=leader.nationalLeadership||createNationalLeadership(s,country);
      const dc=d.countries[country.id]||{};dc.id=country.id;dc.name=country.name;dc.leaderId=country.leaderId;
      dc.factionAlignment=dc.subjectStatus==="vassal"?(dc.factionAlignment||"chaos"):country.factionAlignment;
      dc.initialFactionAlignment=dc.initialFactionAlignment||country.initialFactionAlignment;
      dc.status=dc.status||"independent";dc.subjectStatus=dc.subjectStatus||"independent";dc.protectionFaction=dc.protectionFaction||null;
      dc.autonomy=Number.isFinite(dc.autonomy)?clamp(dc.autonomy,0,100):100;dc.loyalty=Number.isFinite(dc.loyalty)?clamp(dc.loyalty,0,100):100;
      dc.embassy=!!dc.embassy;dc.treatyIds=Array.isArray(dc.treatyIds)?dc.treatyIds:[];
      dc.aidReceived=dc.aidReceived&&typeof dc.aidReceived==="object"?dc.aidReceived:{gold:0,silver:0,copper:0,herb:0,iron:0,hide:0,wood:0};
      dc.lastAiProposalDay=Number(dc.lastAiProposalDay)||0;
      dc.lastAiProposalDayByActor=dc.lastAiProposalDayByActor&&typeof dc.lastAiProposalDayByActor==="object"?dc.lastAiProposalDayByActor:{};
      d.countries[country.id]=dc;
      if(dc.subjectStatus==="vassal"){country.factionAlignment="chaos";dc.factionAlignment="chaos";dc.protectionFaction="chaos";dc.victoryProtection=dc.victoryProtection||{faction:"chaos",reason:"political_vassalage",originalFactionAlignment:dc.originalFactionAlignment||dc.initialFactionAlignment||"neutral",appliedDay:Number(s.meta?.day)||1};}
    }
    const leaders=Object.values(registry.countries||{}).filter(country=>country.leaderId&&(registry.governmentHeads?.[country.leaderId]||registry.adventurers?.[country.leaderId]));
    const actorId=diplomacyActorId(s),endpoints=[{id:actorId},...leaders.map(country=>({id:country.leaderId}))];
    for(const from of endpoints)for(const to of endpoints){
      if(from.id===to.id)continue;
      const key=relationshipKey(from.id,to.id);
      if(d.fearRelations[key]===undefined)d.fearRelations[key]=diplomacyFearDefault(s,from.id,to.id);
    }
    d.initialized=true;d.initializedDay=d.initializedDay||Number(s.meta?.day)||1;
    return {initialized:true,countryCount:leaders.length,treatyCount:d.treaties.length};
  }
  function ensureDiplomacy(s){
    if(!s?.world?.order?.namedAdventurers?.initialized)return {initialized:false};
    return initializeDiplomacy(s,[]);
  }
  function getDiplomacyRelation(s,fromId,toId){
    ensureDiplomacy(s);const relation=getRelationship(s,String(fromId),String(toId)),d=diplomacyState(s),key=relationshipKey(String(fromId),String(toId));
    if(d.fearRelations[key]===undefined)d.fearRelations[key]=diplomacyFearDefault(s,String(fromId),String(toId));
    const fear=clamp(Number(d.fearRelations[key])||0,0,100),fearTier=DIPLOMACY_FEAR_TIERS.find(tier=>fear>=tier.min&&fear<=tier.max)||DIPLOMACY_FEAR_TIERS[0];
    return {fromId:String(fromId),toId:String(toId),trust:relation.trust,bond:relation.bond,fear,trustRank:relationshipTier(relation.trust,"trust"),bondRank:relationshipTier(relation.bond,"bond"),fearRank:fearTier.name};
  }
  function adjustDiplomacyFear(s,fromId,toId,amount){
    const d=diplomacyState(s),key=relationshipKey(String(fromId),String(toId));
    if(d.fearRelations[key]===undefined)d.fearRelations[key]=diplomacyFearDefault(s,String(fromId),String(toId));
    d.fearRelations[key]=clamp(Math.round((Number(d.fearRelations[key])+(Number(amount)||0))*100)/100,0,100);return d.fearRelations[key];
  }
  function recordDiplomacyHistory(s,entry){
    const d=diplomacyState(s),countryId=entry.countryId||null,dc=countryId?d.countries[countryId]:null;
    const record={id:uid("diplomacy"),day:Number(s.meta?.day)||1,turn:Number(s.meta?.turn)||1,actorId:diplomacyActorId(s),...clone(entry)};
    d.history.unshift(record);if(d.history.length>100)d.history.length=100;
    if(entry.text)addEvent(s,"diplomacy",entry.text,{countryId,countryName:dc?.name||null,action:entry.action||null});
    return record;
  }
  function diplomacyOfferChance(s,countryId,type){
    ensureDiplomacy(s);const registry=adventurerWorld(s),country=registry.countries[String(countryId)],dc=diplomacyState(s).countries[String(countryId)];
    if(!country||!dc)return 0;
    const leader=registry.governmentHeads?.[country.leaderId]||registry.adventurers?.[country.leaderId];
    if(!leader||leader.status==="dead"||leader.status==="retired")return 0;
    const actorId=diplomacyActorId(s),traits=leader.nationalLeadership?.traits||{},relation=getRelationship(s,leader.id,actorId),fear=getDiplomacyRelation(s,leader.id,actorId).fear;
    const alignment=normalizeDiplomacyFaction(country.factionAlignment),goals=[leader.nationalLeadership?.primaryGoal,...(leader.nationalLeadership?.secondaryGoals||[])];
    if(type==="intelligence_sharing")return intelSharingRelationshipEligible(s,countryId)?100:0;
    let chance=0;
    if(type==="vassalage"){
      chance=-2+relation.trust*.25+relation.bond*.10+fear*.25+(Number(traits.diplomacy)||50)*.15+(Number(traits.pragmatism)||50)*.15+(Number(traits.fearfulness)||50)*.15-(Number(traits.independence)||50)*.10;
      if(alignment==="neutral"&&goals.includes("seek_chaos_protection"))chance+=10;
      if(alignment==="order")chance-=18;if(alignment==="chaos")chance+=8;if(dc.status==="vassal")return 0;
    }else{
      chance=14+relation.trust*.48+relation.bond*.12+(Number(traits.diplomacy)||50)*.18+(Number(traits.pragmatism)||50)*.12+(Number(traits.greed)||50)*.04-(Number(traits.independence)||50)*.06;
      if(alignment==="order")chance-=8;if(alignment==="neutral")chance+=5;
      if(type==="protection_pact"&&alignment==="neutral"&&goals.includes("seek_chaos_protection"))chance+=12;
      if(type==="covert_trade")chance+=(Number(traits.deceitfulness)||50)*.10;
    }
    return clamp(Math.round(chance),0,100);
  }
  function diplomacyResolutionRoll(s,countryId,type){
    const d=diplomacyState(s);d.resolutionSequence++;
    return diplomacySeed(s,String(countryId)+"|"+String(type)+"|"+String(s.meta?.turn||1)+"|"+d.resolutionSequence)%100;
  }
  function diplomacyCreateTreaty(s,countryId,type,options={}){
    const d=diplomacyState(s),registry=adventurerWorld(s),country=registry.countries[String(countryId)],dc=d.countries[String(countryId)];
    if(!country||!dc)throw new Error("The diplomatic country no longer exists.");
    if(!DIPLOMACY_TREATIES[type])throw new Error("Unknown diplomatic agreement.");
    if(d.treaties.some(treaty=>treaty.countryId===String(countryId)&&treaty.type===type&&treaty.status==="active"))throw new Error("This agreement is already active.");
    const actorId=diplomacyActorId(s);
    const treaty={id:uid("treaty"),type,countryId:String(countryId),countryName:country.name,status:"active",actorId,fromCountryId:actorId,secret:!!options.secret,createdDay:Number(s.meta?.day)||1,
      expiresDay:options.expiresDay===null?null:(Number(options.durationDays)>0?(Number(s.meta?.day)||1)+Math.floor(Number(options.durationDays)):null),terms:clone(options.terms||{})};
    d.treaties.unshift(treaty);if(d.treaties.length>200)d.treaties.length=200;dc.treatyIds.push(treaty.id);
    if(type==="open_borders"){
      setForeignAdventurerPermission(s,country.name,true);
      const playerCountry=String(s.player?.territory?.country||"").trim();
      if(playerCountry&&playerCountry!==country.name){
        setOrderCountryRelationship(s,country.name,"friendly",playerCountry);
        setOrderCountryRelationship(s,playerCountry,"friendly",country.name);
      }
    }
    if(type==="protection_pact")dc.protectionPact=true;
    const leaderId=country.leaderId;
    if(leaderId&&!["intelligence_sharing","intelligence_supplier"].includes(type)){
      const relation=type==="cultural_exchange"?{trust:3,bond:4}:type==="vassalage"?{trust:2,bond:1}:{trust:3,bond:1};
      adjustRelationship(s,leaderId,actorId,relation);adjustRelationship(s,actorId,leaderId,{trust:2,bond:1});
      adjustDiplomacyFear(s,leaderId,actorId,type==="vassalage"?0:-2);
    }
    return treaty;
  }
  function diplomacyCreateProposal(s,values){
    const d=diplomacyState(s),actorId=diplomacyActorId(s),fromCountryId=String(values.fromCountryId||actorId),toCountryId=String(values.toCountryId||actorId);
    const proposal={id:uid("proposal"),status:"pending",createdDay:Number(s.meta?.day)||1,createdTurn:Number(s.meta?.turn)||1,
      actorId:fromCountryId===actorId||toCountryId===actorId?actorId:String(values.actorId||"player"),
      fromCountryId,toCountryId,countryId:values.countryId||values.fromCountryId||null,
      type:values.type||"proposal",secret:!!values.secret,title:values.title||"Diplomatic Proposal",description:values.description||"",
      expiresDay:(Number(s.meta?.day)||1)+Math.max(3,Math.floor(Number(values.durationDays)||30))};
    d.proposals.unshift(proposal);if(d.proposals.length>100)d.proposals.length=100;return proposal;
  }
  function diplomacyOfferVassalage(s,countryId){
    const registry=adventurerWorld(s),country=registry.countries[String(countryId)],dc=diplomacyState(s).countries[String(countryId)];
    const leader=country&&(registry.governmentHeads?.[country.leaderId]||registry.adventurers?.[country.leaderId]);
    if(!country||!dc||!leader)throw new Error("A living national leader is required for vassalage.");
    if(dc.subjectStatus==="vassal")throw new Error("This country is already a Chaos vassal.");
    const chance=diplomacyOfferChance(s,countryId,"vassalage"),roll=diplomacyResolutionRoll(s,countryId,"vassalage"),accepted=roll<chance;
    const originalFaction=normalizeDiplomacyFaction(country.factionAlignment);
    const proposal=diplomacyCreateProposal(s,{fromCountryId:"player",toCountryId:countryId,countryId,type:"vassalage",title:"Offer of Political Vassalage",description:country.name+" was offered political vassalage under Chaos.",durationDays:30});
    proposal.status=accepted?"accepted":"rejected";proposal.responseDay=Number(s.meta?.day)||1;proposal.chance=chance;proposal.roll=roll;
    if(accepted){
      dc.originalFactionAlignment=dc.originalFactionAlignment||originalFaction;dc.factionAlignment="chaos";dc.subjectStatus="vassal";dc.status="vassal";dc.protectionFaction="chaos";dc.victoryProtection={faction:"chaos",reason:"political_vassalage",originalFactionAlignment:originalFaction,appliedDay:Number(s.meta?.day)||1};
      dc.autonomy=65;const relation=getDiplomacyRelation(s,leader.id,"player");
      dc.loyalty=clamp(Math.round(35+relation.trust*.35+relation.bond*.15-relation.fear*.08),10,100);
      country.factionAlignment="chaos";country.subjectStatus="vassal";
      diplomacyCreateTreaty(s,countryId,"vassalage",{terms:{overlord:"Chaos",autonomy:dc.autonomy,originalFactionAlignment:originalFaction}});
      adjustRelationship(s,leader.id,"player",{trust:8,bond:2});if(relation.trust>=relation.fear)adjustDiplomacyFear(s,leader.id,"player",-3);
      recordDiplomacyHistory(s,{countryId,action:"vassalage_accepted",text:country.name+" accepted political vassalage under Chaos. Its political faction alignment is now Chaos."});
      return {accepted:true,chance,roll,proposalId:proposal.id,message:country.name+" accepted vassalage. It is now politically aligned with Chaos and is protected from Neutral/Order-side elimination in a Chaos victory."};
    }
    adjustRelationship(s,leader.id,"player",{trust:-4});adjustDiplomacyFear(s,leader.id,"player",5);
    recordDiplomacyHistory(s,{countryId,action:"vassalage_rejected",text:country.name+" rejected the offer of political vassalage."});
    return {accepted:false,chance,roll,proposalId:proposal.id,message:country.name+" rejected the offer of vassalage."};
  }
  function processDiplomacyTurn(s){
    const initialized=ensureDiplomacy(s);if(!initialized.initialized)return {processed:false};
    const d=diplomacyState(s),day=Math.max(1,Math.floor(Number(s.meta?.day)||1));if(d.lastProcessedDay===day)return {processed:false,day};
    d.lastProcessedDay=day;const registry=adventurerWorld(s),actorId=diplomacyActorId(s);
    if(!s.player?.isRivalDemonLord)processDiplomaticDeceptions(s,registry,d,day);
    for(const treaty of d.treaties){
      const treatyActorId=String(treaty.actorId||treaty.fromCountryId||"player");
      if(treatyActorId!==actorId||treaty.status!=="active")continue;
      if(Number.isFinite(treaty.expiresDay)&&treaty.expiresDay!==null&&day>=treaty.expiresDay){
        treaty.status="expired";treaty.expiredDay=day;
        recordDiplomacyHistory(s,{countryId:treaty.countryId,action:"treaty_expired",text:(treaty.countryName||"A country")+" allowed its "+(DIPLOMACY_TREATIES[treaty.type]?.name||treaty.type)+" to expire."});
        continue;
      }
      const country=registry.countries[treaty.countryId],dc=d.countries[treaty.countryId];if(!country||!dc||!country.leaderId)continue;
      const effect=DIPLOMACY_TREATIES[treaty.type]||{};
      if(effect.dailyTrust||effect.dailyBond)adjustRelationship(s,country.leaderId,actorId,{trust:Number(effect.dailyTrust)||0,bond:Number(effect.dailyBond)||0});
    }
    for(const country of Object.values(registry.countries||{})){
      const dc=d.countries[country.id],leader=registry.governmentHeads?.[country.leaderId]||registry.adventurers?.[country.leaderId];
      if(!dc||!leader||leader.status==="dead"||leader.status==="retired")continue;
      if(dc.embassy)adjustRelationship(s,leader.id,actorId,{trust:.18,bond:.04});
      if(dc.subjectStatus==="vassal"){
        const relation=getRelationship(s,leader.id,actorId);
        dc.loyalty=clamp(Math.round((Number(dc.loyalty)||0)+(relation.trust-45)*.012+(relation.bond-20)*.006),0,100);
      }
      dc.lastAiProposalDayByActor=dc.lastAiProposalDayByActor&&typeof dc.lastAiProposalDayByActor==="object"?dc.lastAiProposalDayByActor:{};
      const lastActorProposalDay=Math.max(0,Number(dc.lastAiProposalDayByActor[actorId]??(actorId==="player"?dc.lastAiProposalDay:0))||0);
      if(day-lastActorProposalDay<12)continue;
      const neighbors=(country.neighborIds||[]).map(id=>registry.countries[id]).filter(Boolean);
      let rival=null,rivalFear=0;
      for(const neighbor of neighbors){
        if(!neighbor.leaderId)continue;
        const fear=Number(d.fearRelations[relationshipKey(leader.id,neighbor.leaderId)]??diplomacyFearDefault(s,leader.id,neighbor.leaderId))||0;
        if(fear>rivalFear){rivalFear=fear;rival=neighbor;}
      }
      if(!rival||rivalFear<35)continue;
      const playerRelation=getDiplomacyRelation(s,leader.id,actorId),leadership=leader.nationalLeadership||{},traits=leadership.traits||{};
      const faction=normalizeDiplomacyFaction(country.factionAlignment),goalList=[leadership.primaryGoal,...(leadership.secondaryGoals||[])];
      let proposalType=null,proposalChance=0;
      if(faction==="neutral"&&rivalFear>playerRelation.fear+8&&playerRelation.trust>=25&&(goalList.includes("seek_chaos_protection")||(Number(traits.fearfulness)||0)>=65)){
        proposalType="request_protection";proposalChance=10+(rivalFear-playerRelation.fear)*.65+(Number(traits.pragmatism)||50)*.12;
      }else if(faction==="order"&&rivalFear>playerRelation.fear+12&&(Number(traits.pragmatism)||0)>=65&&(Number(traits.deceitfulness)||0)>=55){
        proposalType="covert_trade";proposalChance=6+(rivalFear-playerRelation.fear)*.55+(Number(traits.pragmatism)||50)*.14;
      }
      if(!proposalType)continue;
      dc.lastAiProposalDayByActor[actorId]=day;
      if(actorId==="player")dc.lastAiProposalDay=day;
      const roll=diplomacySeed(s,country.id+"|ai-proposal|"+day)%100;if(roll>=clamp(proposalChance,0,80))continue;
      const secret=proposalType==="covert_trade",title=proposalType==="request_protection"?"Request for Chaos Protection":"Secret Offer of Cooperation";
      const description=proposalType==="request_protection"
        ?country.name+" privately requests aid and a protection relationship with Chaos because it fears a neighboring power."
        :country.name+" privately seeks cooperation with Chaos because its ruler fears a stronger neighboring kingdom more than the Demon Lords.";
      const proposal=diplomacyCreateProposal(s,{fromCountryId:country.id,toCountryId:actorId,countryId:country.id,type:proposalType,title,description,secret,durationDays:30});
      recordDiplomacyHistory(s,{countryId:country.id,action:"ai_proposal",proposalId:proposal.id,text:country.name+" sent a diplomatic proposal to the Demon Lord."});
    }
    processIntelSupplierPayments(s,d,day,actorId);
    for(const proposal of d.proposals){
      const proposalActorId=String(proposal.actorId||
        (proposal.fromCountryId===actorId||proposal.toCountryId===actorId?actorId:
         proposal.fromCountryId==="player"||proposal.toCountryId==="player"?"player":proposal.fromCountryId||"player"));
      if(proposalActorId===actorId&&proposal.status==="pending"&&Number(proposal.expiresDay)<=day){
        proposal.status="expired";proposal.responseDay=day;
      }
    }
    return {processed:true,day};
  }
  function applyDiplomacyAction(s,action={}){
    if(!action||typeof action!=="object")throw new Error("A diplomatic action is required.");
    if(!ensureDiplomacy(s).initialized)throw new Error("The country leadership registry has not initialized.");
    const d=diplomacyState(s),registry=adventurerWorld(s),type=String(action.type||"");
    if(type==="respond_proposal"){
      const actorId=diplomacyActorId(s),proposal=d.proposals.find(item=>item.id===String(action.proposalId)&&item.status==="pending"&&item.toCountryId===actorId);
      if(!proposal)throw new Error("That diplomatic proposal is no longer available.");
      const country=registry.countries[proposal.countryId],dc=d.countries[proposal.countryId],leader=country&&(registry.governmentHeads?.[country.leaderId]||registry.adventurers?.[country.leaderId]);
      if(!country||!dc||!leader)throw new Error("The proposing country's leader is no longer available.");
      spendAP(s,3);
      if(action.accept===true){
        if(proposal.type==="request_protection")diplomacyCreateTreaty(s,country.id,"protection_pact",{terms:{requestedByCountry:true,changesFactionAlignment:false}});
        else if(proposal.type==="covert_trade")diplomacyCreateTreaty(s,country.id,"trade_agreement",{secret:true,terms:{covert:true}});
        else throw new Error("This proposal type is not supported by the current diplomacy release.");
        proposal.status="accepted";proposal.responseDay=Number(s.meta?.day)||1;
        adjustRelationship(s,leader.id,actorId,{trust:6,bond:2});adjustDiplomacyFear(s,leader.id,actorId,-2);
        recordDiplomacyHistory(s,{countryId:country.id,action:"ai_proposal_accepted",text:"The Demon Lord accepted "+country.name+"'s diplomatic proposal."});
        return {accepted:true,message:country.name+"'s proposal was accepted. The agreement is now active."};
      }
      proposal.status="rejected";proposal.responseDay=Number(s.meta?.day)||1;adjustRelationship(s,leader.id,actorId,{trust:-2});
      recordDiplomacyHistory(s,{countryId:country.id,action:"ai_proposal_rejected",text:"The Demon Lord rejected "+country.name+"'s diplomatic proposal."});
      return {accepted:false,message:country.name+"'s proposal was rejected."};
    }
    const countryId=String(action.countryId||""),country=registry.countries[countryId],dc=d.countries[countryId];
    if(!country||!dc)throw new Error("Select a valid diplomatic country.");
    const leader=registry.governmentHeads?.[country.leaderId]||registry.adventurers?.[country.leaderId];
    if(!leader||leader.status==="dead"||leader.status==="retired")throw new Error("This country has no living national leader.");
    if(type==="send_resource"){
      const resource=String(action.resource||""),allowed=["gold","silver","copper","herb","iron","hide","wood"];
      if(!allowed.includes(resource))throw new Error("That resource cannot be sent diplomatically.");
      const amount=Math.floor(Number(action.amount)||0),maximum=resource==="gold"?1000:(resource==="silver"||resource==="copper"?500:50);
      if(amount<1||amount>maximum)throw new Error("Choose a valid resource amount.");
      s.inventory=s.inventory||{gold:0,silver:0,copper:0,materials:{}};s.inventory.materials=s.inventory.materials||{};
      const available=(resource==="gold"||resource==="silver"||resource==="copper")?Math.max(0,Number(s.inventory[resource])||0):Math.max(0,Number(s.inventory.materials[resource])||0);
      if(available<amount)throw new Error("You do not have enough "+resource+" to send.");
      spendAP(s,5);
      if(resource==="gold"||resource==="silver"||resource==="copper")s.inventory[resource]=available-amount;else s.inventory.materials[resource]=available-amount;
      dc.aidReceived[resource]=(Number(dc.aidReceived[resource])||0)+amount;
      const gain=resource==="gold"?Math.min(8,1+amount/100):Math.min(5,1+amount/10);
      adjustRelationship(s,leader.id,"player",{trust:gain,bond:Math.min(2,amount/10)});
      adjustRelationship(s,"player",leader.id,{trust:Math.min(4,gain/2),bond:Math.min(1,amount/20)});
      adjustDiplomacyFear(s,leader.id,"player",-Math.min(3,gain*.25));
      const message="Sent "+amount+" "+resource+" to "+country.name+".";
      recordDiplomacyHistory(s,{countryId,action:"resource_aid",resource,amount,text:message});return {message};
    }
    if(type==="establish_embassy"){
      if(dc.embassy)throw new Error("An embassy is already established in this country.");
      if((Number(s.inventory?.gold)||0)<100)throw new Error("Establishing an embassy costs 100 gold.");
      spendAP(s,10);s.inventory.gold-=100;dc.embassy=true;dc.embassyEstablishedDay=Number(s.meta?.day)||1;
      adjustRelationship(s,leader.id,"player",{trust:5,bond:2});adjustRelationship(s,"player",leader.id,{trust:2,bond:1});adjustDiplomacyFear(s,leader.id,"player",-3);
      recordDiplomacyHistory(s,{countryId,action:"embassy_established",text:"A Chaos diplomatic embassy was established in "+country.name+"."});
      return {message:"Embassy established in "+country.name+". It will improve relations gradually each in-game day."};
    }
    if(type==="quote_intel_trade")return quoteIntelTrade(s,{...action,countryId});
    if(type==="complete_intel_trade")return completeIntelTrade(s,action);
    if(type==="propose_treaty"){
      const treatyType=String(action.treatyType||"");
      if(!["trade_agreement","open_borders","cultural_exchange","mutual_assistance","protection_pact","intelligence_sharing","intelligence_supplier"].includes(treatyType))throw new Error("That agreement is not available in this release.");
      if(d.treaties.some(t=>t.countryId===countryId&&t.type===treatyType&&t.status==="active"))throw new Error("This agreement is already active.");
      const intelTerms=treatyType==="intelligence_supplier"?intelSupplierTerms(s,countryId,action):null;
      spendAP(s,8);
      const chance=diplomacyOfferChance(s,countryId,treatyType),roll=diplomacyResolutionRoll(s,countryId,treatyType),accepted=roll<chance;
      const actorId=diplomacyActorId(s),proposal=diplomacyCreateProposal(s,{fromCountryId:actorId,toCountryId:countryId,countryId,type:treatyType,title:DIPLOMACY_TREATIES[treatyType].name,description:"The Demon Lord proposed a "+DIPLOMACY_TREATIES[treatyType].name+" to "+country.name+"."});
      proposal.status=accepted?"accepted":"rejected";proposal.responseDay=Number(s.meta?.day)||1;proposal.chance=chance;proposal.roll=roll;
      if(accepted){
        let terms={};
        if(treatyType==="intelligence_sharing")terms={participants:[actingIntelOwnerRef(s),intelOwnerRef("country",countryId)],startDay:Number(s.meta?.day)||1,expiresDay:(Number(s.meta?.day)||1)+90};
        else if(treatyType==="intelligence_supplier")terms=intelTerms;
        const treaty=diplomacyCreateTreaty(s,countryId,treatyType,{durationDays:90,terms});
        if(treatyType==="intelligence_supplier"&&!intelSupplierTakePayment(s,treaty,Number(s.meta?.day)||1,true))throw new Error("The first supplier payment could not be collected.");
        recordDiplomacyHistory(s,{countryId,action:"treaty_accepted",treatyType,text:country.name+" accepted the "+DIPLOMACY_TREATIES[treatyType].name+"."});
        return {accepted:true,chance,roll,proposalId:proposal.id,treaty:clone(treaty),message:country.name+" accepted the "+DIPLOMACY_TREATIES[treatyType].name+"."};
      }
      adjustRelationship(s,leader.id,diplomacyActorId(s),{trust:-1});
      recordDiplomacyHistory(s,{countryId,action:"treaty_rejected",treatyType,text:country.name+" rejected the "+DIPLOMACY_TREATIES[treatyType].name+"."});
      return {accepted:false,chance,roll,proposalId:proposal.id,message:country.name+" rejected the "+DIPLOMACY_TREATIES[treatyType].name+"."};
    }
    if(type==="offer_vassalage"){spendAP(s,15);return diplomacyOfferVassalage(s,countryId);}
    if(type==="revoke_treaty"){
      const treaty=d.treaties.find(item=>item.id===String(action.treatyId)&&item.countryId===countryId&&item.status==="active");
      if(!treaty)throw new Error("That agreement is not active.");
      spendAP(s,5);treaty.status="terminated";treaty.terminatedDay=Number(s.meta?.day)||1;
      if(treaty.type==="vassalage"){
        dc.status="independent";dc.subjectStatus="independent";dc.protectionFaction=null;dc.victoryProtection=null;dc.autonomy=100;dc.loyalty=100;
        country.factionAlignment=dc.originalFactionAlignment||dc.initialFactionAlignment||"neutral";dc.factionAlignment=country.factionAlignment;
        adjustRelationship(s,leader.id,"player",{trust:-12,bond:-4});adjustDiplomacyFear(s,leader.id,"player",8);
      }
      if(treaty.type==="protection_pact")dc.protectionPact=false;
      if(treaty.type==="open_borders"&&!d.treaties.some(item=>item.countryId===countryId&&item.type==="open_borders"&&item.status==="active"&&item.id!==treaty.id))setForeignAdventurerPermission(s,country.name,false);
      recordDiplomacyHistory(s,{countryId,action:"treaty_terminated",treatyType:treaty.type,text:"The Demon Lord terminated the "+(DIPLOMACY_TREATIES[treaty.type]?.name||treaty.type)+" with "+country.name+"."});
      return {message:"The agreement with "+country.name+" was terminated."};
    }
    throw new Error("Unknown diplomatic action.");
  }

  function initializeAdventurerWorld(s,countries=[],options={}){
    const o=ensureOrderSystems(s),registry=o.namedAdventurers;
    if(registry.initialized){initializeDiplomacy(s,countries);return clone({initialized:true,activePopulationFraction:registry.activePopulationFraction,totalPopulation:registry.totalPopulation,totalActive:registry.totalActive,totalReserves:registry.totalReserves,countryCount:Object.keys(registry.countries).length,partyCount:Object.keys(registry.parties).length});}
    if(!Array.isArray(countries)||!countries.length)return {initialized:false,reason:"Country population data has not been supplied."};
    registry.countries={};registry.adventurers={};registry.governmentHeads={};registry.parties={};registry.nextNameIndex=1;
    registry.activePopulationFraction=ADVENTURER_ACTIVE_POPULATION_FRACTION;registry.classRankWeights={...ADVENTURER_CLASS_RANK_WEIGHTS};
    registry.totalPopulation=0;registry.totalActive=0;registry.totalReserves=0;registry.totalDeaths=0;
    for(const source of countries){
      const population=Math.max(0,Math.floor(Number(source.startingAdventurerPopulation??source.adventurerPopulation??source.population?.adventurers)||0));
      const country={id:String(source.id||source.name||"country-"+Object.keys(registry.countries).length),name:String(source.name||source.displayName||source.id||"Unknown Country"),origin:source.origin||null};
      // The 0.05% setting applies to the field roster, not the government head.
      // Tiny countries may have no deployable party until their pool is large enough.
      let fieldCount=Math.floor(population*ADVENTURER_ACTIVE_POPULATION_FRACTION);
      if(fieldCount===1)fieldCount=0;
      fieldCount=Math.max(0,Math.min(Math.max(0,population-1),fieldCount));
      const record={id:country.id,name:country.name,origin:country.origin,startingPopulation:population,currentPopulation:population,
        activePopulation:fieldCount+1,activeAdventurerCount:fieldCount,reservePopulation:Math.max(0,population-fieldCount-1),
        governmentHeadId:null,leaderId:null,factionAlignment:normalizeDiplomacyFaction(source.factionAlignment),initialFactionAlignment:normalizeDiplomacyFaction(source.factionAlignment),neighborIds:Array.isArray(source.neighborIds)?[...new Set(source.neighborIds.map(String))]:[],territoryCount:Math.max(1,Math.floor(Number(source.territoryCount)||1)),polityTitle:source.polityTitle||"Realm",capitalName:source.capitalName||null,governmentType:source.governmentType||null,
        adventurerIds:[],partyIds:[],deaths:0,initializedTurn:s.meta?.turn||1};
      registry.countries[country.id]=record;
      const head=makePersistentAdventurer(s,registry,country,"S",{governmentHead:true});
      record.governmentHeadId=head.id;record.leaderId=head.id;
      const members=[];
      for(let i=0;i<fieldCount;i++)members.push(makePersistentAdventurer(s,registry,country,rollAdventurerClassRank()));
      partitionPersistentAdventurers(s,registry,record,members);
      registry.totalPopulation+=population;registry.totalActive+=fieldCount+1;registry.totalReserves+=record.reservePopulation;
      const orderCountryRecord=orderCountry(s,country.name);
      if(orderCountryRecord){
        orderCountryRecord.adventurers.total=population;
        orderCountryRecord.adventurers.byRank={F:Math.max(0,population-1),E:0,D:0,C:0,B:0,A:0,S:1};
        orderCountryRecord.adventurers.localTotal=fieldCount;
        orderCountryRecord.adventurers.localByRank={F:fieldCount,E:0,D:0,C:0,B:0,A:0,S:0};
      }
    }
    registry.initialized=true;registry.initializedTurn=s.meta?.turn||1;registry.initializedDay=Number(s.meta?.day)||1;
    initializeDiplomacy(s,countries);
    const summary={countries:Object.keys(registry.countries).length,active:registry.totalActive,reserves:registry.totalReserves,parties:Object.keys(registry.parties).length};
    addEvent(s,"adventurers","Named adventurers and persistent parties entered the world. "+summary.active.toLocaleString()+" materialized from 0.05% of national pools.");
    return clone({initialized:true,activePopulationFraction:registry.activePopulationFraction,totalPopulation:registry.totalPopulation,totalActive:registry.totalActive,totalReserves:registry.totalReserves,countryCount:summary.countries,partyCount:summary.parties});
  }
  function normalizedAdventurerRank(rank){
    const value=String(rank||"F").toUpperCase();
    return ["S","S+","SS","SSR"].includes(value)?"S":(["F","E","D","C","B","A"].includes(value)?value:"F");
  }
  function adjustCountryOrderRank(s,country,rank,delta){
    if(!country)return null;
    const orderCountry=s.world?.order?.countries?.[country.name];
    if(!orderCountry)return null;
    const pool=orderCountry.adventurers=orderCountry.adventurers||{total:country.currentPopulation,byRank:{F:0,E:0,D:0,C:0,B:0,A:0,S:0},localTotal:0,localByRank:{F:0,E:0,D:0,C:0,B:0,A:0,S:0}};
    pool.byRank=pool.byRank||{F:0,E:0,D:0,C:0,B:0,A:0,S:0};
    const key=normalizedAdventurerRank(rank);
    pool.byRank[key]=Math.max(0,(Number(pool.byRank[key])||0)+Number(delta||0));
    pool.total=Math.max(0,Number(country.currentPopulation)||0);
    return pool;
  }
  function syncCountryOrderAdventurers(s,country){
    if(!country)return null;
    const orderCountry=s.world?.order?.countries?.[country.name];
    if(!orderCountry)return null;
    const registry=s.world?.order?.namedAdventurers;
    const pool=orderCountry.adventurers=orderCountry.adventurers||{};
    const localByRank={F:0,E:0,D:0,C:0,B:0,A:0,S:0};
    let localTotal=0;
    for(const id of country.adventurerIds||[]){
      const member=registry?.adventurers?.[id]||registry?.governmentHeads?.[id];
      if(!member||member.status==="dead"||member.status==="retired")continue;
      const rank=normalizedAdventurerRank(member.overallRank||member.rank);
      localByRank[rank]++;localTotal++;
    }
    pool.total=Math.max(0,Number(country.currentPopulation)||0);
    pool.localTotal=localTotal;
    pool.localByRank=localByRank;
    return pool;
  }
  function adventurerWorld(s){return ensureOrderSystems(s).namedAdventurers;}
  function getAdventurer(s,id){
    const registry=adventurerWorld(s);
    return registry.adventurers[String(id)]||registry.governmentHeads[String(id)]||null;
  }
  function getAdventurerCountry(s,countryId){return clone(adventurerWorld(s).countries[String(countryId)]||null);}
  function partyOverallRank(s,partyOrId){
    const registry=adventurerWorld(s),party=typeof partyOrId==="string"?registry.parties[partyOrId]:partyOrId;
    if(!party)return "F";
    let best=0;
    for(const id of party.memberIds||[]){const member=registry.adventurers[id]||registry.governmentHeads[id];if(member)best=Math.max(best,adventurerRankIndex(member.overallRank||member.rank));}
    return ["F","E","D","C","B","A","S"][best]||"F";
  }
  function getAdventurerParties(s,countryId=null){
    const registry=adventurerWorld(s);
    return Object.values(registry.parties).filter(p=>!countryId||p.countryId===String(countryId)).map(p=>({...clone(p),rank:partyOverallRank(s,p)}));
  }
  function adventurerRenownTitle(renown,party=null){
    const value=clamp(Number(renown)||0,0,100);
    if(value>=95&&party?.achievements?.sRankDemonLordClear)return "Mythic";
    if(value>=80)return "Legendary";if(value>=60)return "Renowned";if(value>=40)return "Recognized";if(value>=20)return "Locally Known";return "Nobody";
  }
  function partyForAdventurer(registry,character){return character?.partyId?registry.parties[character.partyId]||null:null;}
  function assignAdventurerToParty(registry,character,party){
    if(!character||!party||party.memberIds.length>=20)return false;
    if(!party.memberIds.includes(character.id))party.memberIds.push(character.id);
    character.partyId=party.id;character.status="active";
    const country=registry.countries[character.countryId];if(country&&!country.adventurerIds.includes(character.id))country.adventurerIds.push(character.id);
    if(!party.leaderId)party.leaderId=character.id;
    return true;
  }
  function promoteAdventurerReserve(s,registry,country,party){
    if(!country||country.reservePopulation<=0||!party||party.memberIds.length>=20)return null;
    country.reservePopulation--;registry.totalReserves=Math.max(0,registry.totalReserves-1);
    const character=makePersistentAdventurer(s,registry,{id:country.id,name:country.name,origin:country.origin},rollAdventurerClassRank());
    registry.totalActive++;country.activeAdventurerCount++;country.activePopulation++;
    assignAdventurerToParty(registry,character,party);
    syncCountryOrderAdventurers(s,country);
    return character;
  }
  function resolveForcedPartyDeparture(s,memberId,sourcePartyId,createNewParty=false){
    const registry=adventurerWorld(s),member=registry.adventurers[String(memberId)];
    if(!member)return null;
    const sourceId=String(sourcePartyId||""),source=sourceId?registry.parties[sourceId]:null;
    let sourcePartyDeleted=!source;
    if(source){
      source.memberIds=Array.isArray(source.memberIds)?source.memberIds.map(String):[];
      if(source.memberIds.length===0){
        delete registry.parties[source.id];
        const sourceCountry=registry.countries[String(source.countryId)];
        if(sourceCountry)sourceCountry.partyIds=(sourceCountry.partyIds||[]).filter(id=>String(id)!==String(source.id));
        sourcePartyDeleted=true;
      }else if(source.memberIds.length===1){
        // The scheduler must resolve the sole survivor as a second mover before
        // invoking this helper. Never silently preserve or replenish a singleton.
        return {blocked:true,party:null,companion:null,sourcePartyDeleted:false};
      }else if(!source.leaderId||!source.memberIds.includes(String(source.leaderId))){
        source.leaderId=source.memberIds[0]||null;
      }
    }
    const country=registry.countries[String(member.countryId||"")];
    member.status="active";
    member.availableForAdventure=true;
    if(!createNewParty||!country||!(Number(country.reservePopulation)>0)){
      if(createNewParty)member.partyId=null;
      return {party:null,companion:null,sourcePartyDeleted,unassigned:!member.partyId};
    }
    country.reservePopulation=Math.max(0,Math.floor(Number(country.reservePopulation)||0)-1);
    registry.totalReserves=Math.max(0,Math.floor(Number(registry.totalReserves)||0)-1);
    const companion=makePersistentAdventurer(s,registry,{id:country.id,name:country.name,origin:country.origin},rollAdventurerClassRank());
    companion.level=1;companion.characterLevel=1;
    if(companion.classProgression){
      companion.classProgression.currentClassLevel=1;
      companion.classProgression.characterLevel=1;
    }
    registry.totalActive=Math.max(0,Math.floor(Number(registry.totalActive)||0))+1;
    country.activePopulation=Math.max(0,Math.floor(Number(country.activePopulation)||0))+1;
    country.activeAdventurerCount=Math.max(0,Math.floor(Number(country.activeAdventurerCount)||0))+1;
    const party=createPersistentParty(s,registry,country,[member,companion],country.partyIds.length);
    syncCountryOrderAdventurers(s,country);
    return {party:clone(party),companion:clone(companion),sourcePartyDeleted,unassigned:false};
  }
  function destroyPersistentParty(registry,country,party){
    if(!party)return;
    for(const id of party.memberIds||[]){const member=registry.adventurers[id];if(member){member.partyId=null;if(member.status==="active")member.status="retired";}}
    delete registry.parties[party.id];
    if(country)country.partyIds=country.partyIds.filter(id=>id!==party.id);
  }
  function resolveSingletonParty(s,registry,country,party){
    if(!party||party.memberIds.length!==1)return;
    const survivor=registry.adventurers[party.memberIds[0]];
    const other=country?.partyIds.map(id=>registry.parties[id]).find(p=>p&&p.id!==party.id&&p.memberIds.length<20);
    if(other){
      party.memberIds=[];delete registry.parties[party.id];country.partyIds=country.partyIds.filter(id=>id!==party.id);
      assignAdventurerToParty(registry,survivor,other);return;
    }
    if(country?.reservePopulation>0){promoteAdventurerReserve(s,registry,country,party);return;}
    if(survivor){
      survivor.partyId=null;survivor.status="retired";
      registry.totalActive=Math.max(0,registry.totalActive-1);registry.totalReserves++;
      if(country){
        country.adventurerIds=country.adventurerIds.filter(id=>id!==survivor.id);
        country.activePopulation=Math.max(0,country.activePopulation-1);
        country.activeAdventurerCount=Math.max(0,country.activeAdventurerCount-1);
        country.reservePopulation++;
        syncCountryOrderAdventurers(s,country);
      }
    }
    delete registry.parties[party.id];if(country)country.partyIds=country.partyIds.filter(id=>id!==party.id);
  }
  function recordAdventurerDeaths(s,ids=[],options={}){
    const registry=adventurerWorld(s),dead=Array.from(new Set(ids||[])).map(id=>registry.adventurers[id]||registry.governmentHeads[id]).filter(c=>c&&c.status!=="dead");
    const groups=new Map();
    for(const character of dead){const key=character.partyId||"unassigned:"+character.countryId;if(!groups.has(key))groups.set(key,[]);groups.get(key).push(character);}
    const result={deaths:dead.length,replacements:0,wipedParties:[],mergedParties:[]};
    for(const [partyId,casualties] of groups){
      const party=registry.parties[partyId]||null,country=registry.countries[casualties[0].countryId]||null;
      const partyRankBefore=party?partyOverallRank(s,party):"F";
      const otherRanks=country?.partyIds.map(id=>registry.parties[id]).filter(p=>p&&p.id!==partyId).map(p=>adventurerRankIndex(partyOverallRank(s,p)))||[];
      const partyWasClearlyTop=!!party&&(!otherRanks.length||adventurerRankIndex(partyRankBefore)>=Math.max(...otherRanks));
      for(const character of casualties){
        character.status="dead";character.partyId=null;character.diedTurn=s.meta?.turn||1;clearVeterancyOnDeath(character);
        if(country)country.adventurerIds=country.adventurerIds.filter(id=>id!==character.id);
        registry.totalPopulation=Math.max(0,registry.totalPopulation-1);registry.totalActive=Math.max(0,registry.totalActive-1);registry.totalDeaths++;
        if(country){
          country.currentPopulation=Math.max(0,country.currentPopulation-1);
          country.activePopulation=Math.max(0,country.activePopulation-1);
          if(party)country.activeAdventurerCount=Math.max(0,country.activeAdventurerCount-1);
          country.deaths++;
          adjustCountryOrderRank(s,country,character.overallRank||character.rank,-1);
          syncCountryOrderAdventurers(s,country);
        }
      }
      if(!party)continue;
      if(options.dungeonId&&party.memberIds.length){
        const important=casualties.filter(character=>adventurerRankIndex(character.overallRank||character.rank)>=5||Number(character.renown||0)>=60||character.famous||character.legendary);
        if(important.length){
          const current=s.world?.order?.dungeons?.[options.dungeonId]||{estimatedRank:"E",intelligence:0,knownFacts:[]};
          const rankOrder=["F","E","D","C","B","A","S"],currentIndex=Math.max(0,rankOrder.indexOf(String(current.estimatedRank||"E").toUpperCase()));
          const estimatedRank=rankOrder[Math.min(6,currentIndex+1)];
          const knownFacts=[...(Array.isArray(current.knownFacts)?current.knownFacts:[]),{type:"important_adventurer_death",turn:s.meta?.turn||1,characterRank:important[0].overallRank||important[0].rank,partyRank:partyRankBefore,count:important.length}].slice(-12);
          setDungeonOrderIntelligence(s,options.dungeonId,{estimatedRank,intelligence:clamp((Number(current.intelligence)||0)+10,0,100),knownFacts});
        }
      }
      const deadIds=new Set(casualties.map(c=>c.id)),leaderWasKilled=deadIds.has(party.leaderId);party.memberIds=party.memberIds.filter(id=>!deadIds.has(id));if(leaderWasKilled&&party.memberIds.length)party.leaderId=party.memberIds[0];
      party.records=party.records||{};party.records.memberLosses=(Number(party.records.memberLosses)||0)+casualties.length;
      if(!party.memberIds.length){
        result.wipedParties.push(partyId);destroyPersistentParty(registry,country,party);
        if(options.dungeonId){
          const current=s.world?.order?.dungeons?.[options.dungeonId]||{estimatedRank:"E",intelligence:0,knownFacts:[],highEndPartyLosses:0,partyLosses:0};
          const highEnd=adventurerRankIndex(partyRankBefore)>=5,highEndPartyLosses=(Number(current.highEndPartyLosses)||0)+(highEnd?1:0);
          const previousRank=["F","E","D","C","B","A","S"].indexOf(String(current.estimatedRank||"E").toUpperCase());
          const raisedRank=["F","E","D","C","B","A","S"][Math.min(6,Math.max(0,previousRank)+1)];
          const estimatedRank=(partyWasClearlyTop||(highEnd&&highEndPartyLosses>=2))?"S":raisedRank;
          const knownFacts=[...(Array.isArray(current.knownFacts)?current.knownFacts:[]),{type:"adventurer_party_wipe",turn:s.meta?.turn||1,partyRank:partyRankBefore,witnessed:!!options.witnessedByOtherParty}].slice(-12);
          setDungeonOrderIntelligence(s,options.dungeonId,{estimatedRank,intelligence:clamp((Number(current.intelligence)||0)+15,0,100),highEndPartyLosses,partyLosses:(Number(current.partyLosses)||0)+1,knownFacts});
        }
        let slots=casualties.length;
        const otherParties=country?.partyIds.map(id=>registry.parties[id]).filter(p=>p&&p.memberIds.length<20)||[];
        for(const other of otherParties){
          while(slots>0&&country.reservePopulation>0&&other.memberIds.length<20){
            if(!promoteAdventurerReserve(s,registry,country,other))break;
            result.replacements++;slots--;
          }
        }
        // Form new parties from reserve recruits only in groups of at least two.
        // The wiped party remains destroyed and is never re-created under its old identity.
        if(slots>=2&&country?.reservePopulation>=2){
          const count=Math.min(slots,country.reservePopulation),newMembers=[];
          for(let i=0;i<count;i++){
            country.reservePopulation--;registry.totalReserves=Math.max(0,registry.totalReserves-1);
            const replacement=makePersistentAdventurer(s,registry,{id:country.id,name:country.name,origin:country.origin},rollAdventurerClassRank());
            country.activeAdventurerCount++;country.activePopulation++;registry.totalActive++;
            newMembers.push(replacement);result.replacements++;
          }
          partitionPersistentAdventurers(s,registry,country,newMembers);
          syncCountryOrderAdventurers(s,country);
        }
        continue;
      }
      if(options.witnessedByPartyMembers)party.infamy=clamp((Number(party.infamy)||0)+Math.min(5,casualties.length)*.1,0,100);
      for(let i=0;i<casualties.length&&country?.reservePopulation>0&&party.memberIds.length<20;i++)if(promoteAdventurerReserve(s,registry,country,party))result.replacements++;
      if(party.memberIds.length===1)resolveSingletonParty(s,registry,country,party);
    }
    return result;
  }
  function recordAdventurerDeath(s,id,options={}){return recordAdventurerDeaths(s,[id],options);}
  function activateGovernmentHeadsAtYearTwo(s){
    if((Number(s.meta?.day)||1)<366)return {activated:0};
    const registry=adventurerWorld(s);let activated=0;
    for(const country of Object.values(registry.countries)){
      const head=registry.governmentHeads[country.governmentHeadId];
      if(!head||head.status==="dead"||head.partyId)continue;
      const party=country.partyIds.map(id=>registry.parties[id]).find(p=>p&&p.memberIds.length<20);
      if(party){
        assignAdventurerToParty(registry,head,party);country.activeAdventurerCount++;
        head.governmentHead=false;head.status="active";
        country.governmentHeadId=null;delete registry.governmentHeads[head.id];
        syncCountryOrderAdventurers(s,country);activated++;
      }else if(country.reservePopulation>0){
        country.reservePopulation--;registry.totalReserves=Math.max(0,registry.totalReserves-1);
        const newMember=makePersistentAdventurer(s,registry,{id:country.id,name:country.name,origin:country.origin},rollAdventurerClassRank());
        country.activeAdventurerCount+=2;country.activePopulation++;registry.totalActive++;
        createPersistentParty(s,registry,country,[head,newMember],country.partyIds.length);
        head.governmentHead=false;head.status="active";country.governmentHeadId=null;delete registry.governmentHeads[head.id];
        syncCountryOrderAdventurers(s,country);activated++;
      }
    }
    return {activated};
  }
  function recordAdventurerRaidResult(s,partyId,result={}){
    const registry=adventurerWorld(s),party=registry.parties[partyId];if(!party)return null;
    party.records=party.records||{};party.achievements=party.achievements||{sRankDemonLordClear:false};
    if(result.success)party.records.raidsCompleted=(Number(party.records.raidsCompleted)||0)+1;
    else party.records.raidsFailed=(Number(party.records.raidsFailed)||0)+1;
    for(const field of ["demonLordsDefeated","vassalsDefeated","priorRaidCaptivesRescued"]){
      const amount=Math.max(0,Math.floor(Number(result[field])||0));party.records[field]=(Number(party.records[field])||0)+amount;
    }
    if(result.success){
      const credited=Array.isArray(result.participantIds)?result.participantIds:party.memberIds;
      for(const id of credited){const member=registry.adventurers[id]||registry.governmentHeads[id];if(member)recordVeterancyEvent(s,member,"objective",{label:"Successful adventurer raid"});}
    }
    if(result.sRankDemonLordClear&&result.success){
      party.achievements.sRankDemonLordClear=true;
      const participants=Array.isArray(result.participantIds)?result.participantIds:party.memberIds;
      for(const id of participants){const c=registry.adventurers[id]||registry.governmentHeads[id];if(c){c.achievements=c.achievements||{};c.achievements.sRankDemonLordClear=true;}}
    }
    if(result.witnessed&&result.reported){
      const fameGain=Math.max(0,Number(result.fame)||.1),renownGain=Math.max(0,Number(result.renown)||.1),infamyGain=Math.max(0,Number(result.infamy)||0);
      if(result.success){party.fame=clamp((Number(party.fame)||0)+fameGain,0,100);party.renown=clamp((Number(party.renown)||0)+renownGain,0,100);}
      if(infamyGain)party.infamy=clamp((Number(party.infamy)||0)+infamyGain,0,100);
      const credited=Array.isArray(result.participantIds)?result.participantIds:party.memberIds;
      for(const id of credited){
        const character=registry.adventurers[id]||registry.governmentHeads[id];if(!character)continue;
        if(result.success){character.fame=clamp((Number(character.fame)||0)+fameGain,0,100);character.renown=clamp((Number(character.renown)||0)+renownGain,0,100);}
        if(infamyGain)character.infamy=clamp((Number(character.infamy)||0)+infamyGain,0,100);
      }
    }
    return clone(party);
  }
  function ensureOrderSystems(s) {
    s.world=s.world||{};
    const w=s.world;
    w.order=w.order||{};
    const o=w.order;
    o.threat=o.threat||{value:0,momentum:0,lastChangeTurn:s.meta?.turn||1,history:[],weights:{...ORDER_THREAT_ACTIONS},calmWeights:{...ORDER_CALM_ACTIONS},passiveDecay:0.04,momentumDecay:0.08};
    o.threat.history=Array.isArray(o.threat.history)?o.threat.history:[];
    o.countries=o.countries||{};
    o.namedAdventurers=o.namedAdventurers||{version:1,initialized:false,activePopulationFraction:ADVENTURER_ACTIVE_POPULATION_FRACTION,classRankWeights:{...ADVENTURER_CLASS_RANK_WEIGHTS},countries:{},adventurers:{},governmentHeads:{},parties:{},totalPopulation:0,totalActive:0,totalReserves:0,totalDeaths:0,nextNameIndex:1};
    o.namedAdventurers.countries=o.namedAdventurers.countries||{};o.namedAdventurers.adventurers=o.namedAdventurers.adventurers||{};o.namedAdventurers.governmentHeads=o.namedAdventurers.governmentHeads||{};o.namedAdventurers.parties=o.namedAdventurers.parties||{};
    for(const name of ORDER_COUNTRIES){
      if(!o.countries[name])o.countries[name]={name,relationship:"neutral",permitsForeignAdventurers:false,intelligence:0,intelligenceMomentum:0,intelligenceUpdatedTurn:s.meta?.turn||1,adventurers:{total:0,byRank:{F:0,E:0,D:0,C:0,B:0,A:0,S:0},localTotal:0,localByRank:{F:0,E:0,D:0,C:0,B:0,A:0,S:0},permanentlyInjured:0,captured:0,missing:0},relationships:{},territoryIds:[]};
    }
    if(s.player?.territory?.country&&!o.countries[s.player.territory.country])o.countries[s.player.territory.country]={name:s.player.territory.country,relationship:"neutral",permitsForeignAdventurers:false,intelligence:0,intelligenceMomentum:0,intelligenceUpdatedTurn:s.meta?.turn||1,adventurers:{total:0,byRank:{F:0,E:0,D:0,C:0,B:0,A:0,S:0},localTotal:0,localByRank:{F:0,E:0,D:0,C:0,B:0,A:0,S:0},permanentlyInjured:0,captured:0,missing:0},relationships:{},territoryIds:[]};
    o.dungeons=o.dungeons||{};
    o.vengeance=o.vengeance||null;
    o.config=o.config||{localRadiusBase:20,localRadiusPerCountry:10,maximumDistanceMultiplier:2,thresholds:{globalLossFraction:.4,highRankLossFraction:.25,nationalLossFraction:.5,nationalHighRankLossFraction:.35,localReplacementDelay:6,minimumLocalAdventurers:4}};
    o.lastVengeanceFailed=!!o.lastVengeanceFailed;
    ensureIntelligenceSystems(s);
    return o;
  }
  function configureOrderSystems(s,settings={}) {
    const o=ensureOrderSystems(s),t=o.threat;
    if(settings.threatWeights)t.weights={...t.weights,...clone(settings.threatWeights)};
    if(settings.calmWeights)t.calmWeights={...t.calmWeights,...clone(settings.calmWeights)};
    if(settings.passiveDecay!==undefined)t.passiveDecay=Math.max(0,Number(settings.passiveDecay)||0);
    if(settings.momentumDecay!==undefined)t.momentumDecay=Math.max(0,Number(settings.momentumDecay)||0);
    if(settings.localRadiusBase!==undefined)o.config.localRadiusBase=Math.max(1,Number(settings.localRadiusBase)||1);
    if(settings.localRadiusPerCountry!==undefined)o.config.localRadiusPerCountry=Math.max(0,Number(settings.localRadiusPerCountry)||0);
    if(settings.maximumDistanceMultiplier!==undefined)o.config.maximumDistanceMultiplier=Math.max(1,Number(settings.maximumDistanceMultiplier)||1);
    if(settings.thresholds)o.config.thresholds={...o.config.thresholds,...clone(settings.thresholds)};
    return clone({threat:t,config:o.config});
  }
  function orderCountry(s,name) {
    const o=ensureOrderSystems(s),key=String(name||"").trim();
    if(!key)throw new Error("A country name is required.");
    if(!o.countries[key])o.countries[key]={name:key,relationship:"neutral",permitsForeignAdventurers:false,intelligence:0,intelligenceMomentum:0,intelligenceUpdatedTurn:s.meta?.turn||1,adventurers:{total:0,byRank:{F:0,E:0,D:0,C:0,B:0,A:0,S:0},permanentlyInjured:0,captured:0,missing:0},territoryIds:[]};
    return o.countries[key];
  }
  function recordOrderThreat(s,action,detail={}) {
    const o=ensureOrderSystems(s),t=o.threat,weight=Number(t.weights[action]);
    if(!Number.isFinite(weight)||weight<=0)throw new Error("Unknown or disabled ORDER threat action: "+action);
    const amount=weight*Math.max(.1,Number(detail.multiplier)||1);
    t.value=clamp(t.value+amount,0,100);t.momentum=clamp(t.momentum+amount*.8,0,100);t.lastChangeTurn=s.meta.turn;
    const entry={turn:s.meta.turn,action,amount,value:t.value,momentum:t.momentum,detail:clone(detail)};
    t.history.unshift(entry);if(t.history.length>200)t.history.length=200;
    if(detail.country){const c=orderCountry(s,detail.country);c.intelligence=clamp(c.intelligence+Math.max(1,amount*.7),0,100);c.intelligenceMomentum=clamp(c.intelligenceMomentum+amount*.5,0,100);c.intelligenceUpdatedTurn=s.meta.turn;}
    addEvent(s,"order-threat","ORDER threat increased by "+amount.toFixed(1)+" ("+action.replaceAll("_"," ")+").",{threat:t.value,momentum:t.momentum,action});
    return clone(t);
  }
  function reduceOrderThreat(s,action,detail={}) {
    const o=ensureOrderSystems(s),t=o.threat,weight=Number(t.calmWeights[action]);
    if(!Number.isFinite(weight)||weight<=0)throw new Error("Unknown or disabled ORDER calming action: "+action);
    const amount=weight*Math.max(.1,Number(detail.multiplier)||1);
    t.value=clamp(t.value-amount,0,100);t.momentum=clamp(t.momentum-amount*.65,0,100);t.lastChangeTurn=s.meta.turn;
    if(detail.country){const c=orderCountry(s,detail.country);c.intelligence=clamp(c.intelligence+1,0,100);}
    t.history.unshift({turn:s.meta.turn,action,amount:-amount,value:t.value,momentum:t.momentum,detail:clone(detail)});if(t.history.length>200)t.history.length=200;
    addEvent(s,"order-threat","ORDER threat decreased by "+amount.toFixed(1)+" ("+action.replaceAll("_"," ")+").",{threat:t.value,momentum:t.momentum,action});
    return clone(t);
  }
  function tickOrderIntelligence(s) {
    const o=ensureOrderSystems(s),t=o.threat;
    // Momentum sustains threat; once momentum fades, the global score slowly cools.
    t.momentum=clamp(t.momentum-t.momentumDecay,0,100);
    if(t.momentum<=0)t.value=clamp(t.value-t.passiveDecay,0,100);
    if(o.vengeance?.active){for(const p of o.vengeance.participants.filter(x=>x.status==="committed")){const local=Number(orderCountry(s,p.country).adventurers.localTotal)||0;p.reinforcementDelay=local<o.vengeance.thresholds.minimumLocalAdventurers?(Number(p.reinforcementDelay)||0)+1:0;}}
    for(const c of Object.values(o.countries)){
      c.intelligenceMomentum=clamp((Number(c.intelligenceMomentum)||0)-.05,0,100);
      if(c.intelligenceMomentum<=0)c.intelligence=clamp((Number(c.intelligence)||0)-.02,0,100);
    }
    const operations=tickIntelOperations(s);
    return {threat:t.value,momentum:t.momentum,completedIntelOperations:operations.completed};
  }
  function setOrderCountryRelationship(s,country,relationship,otherCountry=null) {
    const allowed=["hostile","at_war","unfriendly","neutral","friendly","cooperative","allied"];
    if(!allowed.includes(relationship))throw new Error("Invalid country relationship.");
    const c=orderCountry(s,country);
    if(otherCountry){orderCountry(s,otherCountry);c.relationships=c.relationships||{};c.relationships[otherCountry]=relationship;}
    else c.relationship=relationship;
    if(["hostile","at_war"].includes(relationship)&&!otherCountry)c.permitsForeignAdventurers=false;
    return clone(c);
  }
  function orderCountriesFriendly(s,a,b) {
    const ca=orderCountry(s,a),cb=orderCountry(s,b);
    const ar=ca.relationships?.[b]||ca.relationship,br=cb.relationships?.[a]||cb.relationship;
    const friendly=["friendly","cooperative","allied"];
    return friendly.includes(ar)&&friendly.includes(br);
  }
  function setForeignAdventurerPermission(s,country,allowed) {
    const c=orderCountry(s,country);c.permitsForeignAdventurers=!!allowed;return clone(c);
  }
  function canAdventurersEnterCountry(s,originCountry,destinationCountry) {
    if(originCountry===destinationCountry)return true;
    const destination=orderCountry(s,destinationCountry),origin=orderCountry(s,originCountry);
    return !!destination.permitsForeignAdventurers&&orderCountriesFriendly(s,originCountry,destinationCountry);
  }
  function setCountryAdventurerPool(s,country,pool) {
    const c=orderCountry(s,country),ranks=["F","E","D","C","B","A","S"];
    if(!pool||!Number.isFinite(Number(pool.total))||Number(pool.total)<0)throw new Error("A non-negative national adventurer total is required.");
    const byRank={};for(const rank of ranks){const n=Number(pool.byRank?.[rank]??0);if(!Number.isFinite(n)||n<0)throw new Error("Adventurer rank counts must be non-negative.");byRank[rank]=Math.floor(n);}
    const localByRank={};for(const rank of ranks){const n=Number(pool.localByRank?.[rank]??byRank[rank]);if(!Number.isFinite(n)||n<0)throw new Error("Local adventurer rank counts must be non-negative.");localByRank[rank]=Math.floor(n);}
    c.adventurers={...c.adventurers,...clone(pool),total:Math.floor(Number(pool.total)),byRank,localTotal:Math.floor(Number(pool.localTotal??pool.total)),localByRank,permanentlyInjured:Math.max(0,Math.floor(Number(pool.permanentlyInjured)||0)),captured:Math.max(0,Math.floor(Number(pool.captured)||0)),missing:Math.max(0,Math.floor(Number(pool.missing)||0))};
    return clone(c.adventurers);
  }
  function setDungeonOrderIntelligence(s,dungeonId,values={}) {
    const o=ensureOrderSystems(s),id=String(dungeonId||"").trim();if(!id)throw new Error("A dungeon identifier is required.");
    const previous=o.dungeons[id]||{estimatedRank:"E",intelligence:0,knownFacts:[],lastUpdatedTurn:s.meta.turn};
    const rank=String(values.estimatedRank||previous.estimatedRank).toUpperCase();if(!["F","E","D","C","B","A","S"].includes(rank))throw new Error("Invalid estimated dungeon rank.");
    o.dungeons[id]={...previous,...clone(values),estimatedRank:rank,intelligence:clamp(Number(values.intelligence??previous.intelligence)||0,0,100),knownFacts:Array.isArray(values.knownFacts)?values.knownFacts:previous.knownFacts,lastUpdatedTurn:s.meta.turn};
    return clone(o.dungeons[id]);
  }

  const INTEL_RANKS=["F","E","D","C","B","A","S"];
  const INTELLIGENCE_MARKET_PRICING=Object.freeze({
    oneOffBase:20,knowledgeRankStep:.25,dossierLevelStep:.20,confidenceBase:.50,factStep:.025,
    partyRenownPerThousand:.25,partyInfamyPerThousand:.35,partyNotorietyCap:4,countryMoralityPerTwentyFive:1,
    supplierWeeklyBase:10,supplierWeeklyKnowledgeStep:10,quoteLifetimeDays:1
  });
  function ensureIntelligenceSystems(s){
    if(!s||typeof s!=="object")throw new Error("A game state is required for intelligence.");
    s.world=s.world||{};
    const root=s.world.intelligence||(s.world.intelligence={version:1,demonLord:{reports:[],dossiers:{dungeons:{},countries:{},parties:{},demonLords:{}},codex:{lore:[],mechanics:[],bestiary:[]}},order:{countries:{},guilds:{}},operations:{},hiddenSignals:[],nextOperation:1});
    root.version=1;
    root.demonLord=root.demonLord||{reports:[],dossiers:{dungeons:{},countries:{},parties:{},demonLords:{}},codex:{lore:[],mechanics:[],bestiary:[]}};
    root.demonLord.reports=Array.isArray(root.demonLord.reports)?root.demonLord.reports:[];
    root.demonLord.dossiers=root.demonLord.dossiers||{dungeons:{},countries:{},parties:{},prisoners:{}};
    for(const key of ["dungeons","countries","parties","guilds","prisoners","demonLords"])root.demonLord.dossiers[key]=root.demonLord.dossiers[key]||{};
    root.demonLord.codex=root.demonLord.codex||{lore:[],mechanics:[],bestiary:[]};
    for(const key of ["lore","mechanics","bestiary"])root.demonLord.codex[key]=Array.isArray(root.demonLord.codex[key])?root.demonLord.codex[key]:[];
    root.order=root.order||{countries:{},guilds:{}};
    root.order.countries=root.order.countries||{};
    root.order.guilds=root.order.guilds||{};
    root.operations=root.operations||{};
    root.hiddenSignals=Array.isArray(root.hiddenSignals)?root.hiddenSignals:[];
    root.nextOperation=Math.max(1,Math.floor(Number(root.nextOperation)||1));
    s.inventory=s.inventory||{items:[],gold:0,silver:0,copper:0};
    s.inventory.rations=Math.max(0,Math.floor(Number(s.inventory.rations)||0));
    return root;
  }
  function knowledgeRankIndex(character){
    // player.stats is authoritative after a Demon Lord rank-up. Older engine
    // callers and saves may still provide Knowledge only through statRanks.
    const canonical=String(character?.stats?.Knowledge||"").toUpperCase();
    const legacy=String(character?.statRanks?.Knowledge||"").toUpperCase();
    const rank=character?.id==="player"&&(!canonical||canonical==="E")&&INTEL_RANKS.includes(legacy)?legacy:(canonical||legacy||"E");
    return Math.max(0,INTEL_RANKS.indexOf(rank));
  }
  function knowledgeRankName(character){return INTEL_RANKS[Math.max(0,knowledgeRankIndex(character))]||"F";}
  function addBoundedIntelReport(list,report,limit=100){list.unshift(clone(report));if(list.length>limit)list.length=limit;return report;}
  function ensureOrderIntelCountry(s,countryId){
    const root=ensureIntelligenceSystems(s),id=String(countryId||"").trim();
    if(!id)throw new Error("A country identifier is required for an ORDER intelligence record.");
    return root.order.countries[id]||(root.order.countries[id]={countryId:id,reports:[],dossiers:{dungeons:{},countries:{},parties:{},prisoners:{}},codex:{bestiary:[],mechanics:[]},lastReportTurn:0});
  }
  function addDemonLordIntelReport(s,report){
    const root=ensureIntelligenceSystems(s),entry={id:uid("intel-report"),turn:s.meta?.turn||1,day:s.meta?.day||1,confidence:50,verified:false,...clone(report)};
    addBoundedIntelReport(root.demonLord.reports,entry);
    distributeAcquiredIntelReport(s,actingIntelOwnerRef(s),entry);
    return entry;
  }
  function addOrderIntelReport(s,countryId,report){
    const owner=ensureOrderIntelCountry(s,countryId),entry={id:uid("order-intel-report"),turn:s.meta?.turn||1,day:s.meta?.day||1,confidence:50,verified:false,...clone(report)};
    addBoundedIntelReport(owner.reports,entry);owner.lastReportTurn=entry.turn;
    distributeAcquiredIntelReport(s,{type:"country",id:String(countryId)},entry);
    return entry;
  }
  function ensureIntelMarket(s){
    const root=ensureIntelligenceSystems(s);
    root.market=root.market&&typeof root.market==="object"?root.market:{};
    root.market.quotes=root.market.quotes&&typeof root.market.quotes==="object"?root.market.quotes:{};
    root.market.transactions=Array.isArray(root.market.transactions)?root.market.transactions:[];
    root.market.deliveryLedger=root.market.deliveryLedger&&typeof root.market.deliveryLedger==="object"?root.market.deliveryLedger:{};
    root.market.nextTransaction=Math.max(1,Math.floor(Number(root.market.nextTransaction)||1));
    return root.market;
  }
  function intelOwnerRef(type,id){return type==="country"?{type:"country",id:String(id||"")}:{type:"player",id:String(id||"player")};}
  function actingIntelOwnerRef(s){return intelOwnerRef("player",s?.player?.isRivalDemonLord?String(s.player.id):"player");}
  function intelOwnerKey(owner){return owner?.type==="country"?"country:"+String(owner.id):owner?.id&&String(owner.id)!=="player"?"demonlord:"+String(owner.id):"player";}
  function sameIntelOwner(a,b){return !!a&&!!b&&a.type===b.type&&String(a.id)===String(b.id);}
  function intelOwnerReports(s,owner){const root=ensureIntelligenceSystems(s);return owner?.type==="country"?ensureOrderIntelCountry(s,owner.id).reports:root.demonLord.reports;}
  function intelDossierBucket(type){return type==="country"?"countries":type==="party"?"parties":type==="demon_lord"?"demonLords":type==="dungeon"?"dungeons":type==="guild"?"guilds":(["prisoner","missing_adventurer"].includes(type)?"prisoners":null);}
  function intelOwnerDossier(s,owner,type,id){
    const bucket=intelDossierBucket(type);if(!bucket)return null;
    const root=ensureIntelligenceSystems(s),dossiers=owner?.type==="country"?ensureOrderIntelCountry(s,owner.id).dossiers:root.demonLord.dossiers;
    dossiers[bucket]=dossiers[bucket]||{};return dossiers[bucket][String(id)]||null;
  }
  function intelOwnerDossierBucket(s,owner,type){
    const bucket=intelDossierBucket(type);if(!bucket)return null;
    const root=ensureIntelligenceSystems(s),dossiers=owner?.type==="country"?ensureOrderIntelCountry(s,owner.id).dossiers:root.demonLord.dossiers;
    dossiers[bucket]=dossiers[bucket]||{};return dossiers[bucket];
  }
  function intelCurrencyBalance(s,owner,currency){
    if(!["gold","silver","copper"].includes(currency))throw new Error("Choose gold, silver, or copper.");
    if(owner?.type==="country"){
      const country=ensureOrderSystems(s).namedAdventurers.countries[String(owner.id)];
      if(!country)throw new Error("The country currency account no longer exists.");
      initializeCountryIntelTreasury(country);
      return Math.max(0,Math.floor(Number(currency==="gold"?country.intelTreasury:country[currency==="silver"?"intelSilver":"intelCopper"])||0));
    }
    ensureIntelligenceSystems(s);return Math.max(0,Math.floor(Number(s.inventory[currency])||0));
  }
  function changeIntelCurrency(s,owner,currency,delta){
    const amount=Math.floor(Number(delta)||0),balance=intelCurrencyBalance(s,owner,currency);
    if(amount<0&&balance<Math.abs(amount))throw new Error("Insufficient "+currency+" to complete the intelligence transaction.");
    if(owner?.type==="country"){
      const country=ensureOrderSystems(s).namedAdventurers.countries[String(owner.id)];
      if(currency==="gold")country.intelTreasury=balance+amount;
      else country[currency==="silver"?"intelSilver":"intelCopper"]=balance+amount;
    }else s.inventory[currency]=balance+amount;
    return balance+amount;
  }
  function intelOwnerKnowledgeIndex(s,owner){
    if(owner?.type!=="country")return knowledgeRankIndex(s.player);
    const registry=ensureOrderSystems(s).namedAdventurers,country=registry.countries[String(owner.id)];
    const leader=country&&(registry.governmentHeads?.[country.leaderId]||registry.adventurers?.[country.leaderId]);
    return knowledgeRankIndex(leader);
  }
  function intelTargetProfile(s,type,id){
    const registry=ensureOrderSystems(s).namedAdventurers,key=String(id||"");
    if(type==="country"){
      const country=registry.countries[key];if(!country)throw new Error("The selected intelligence target country does not exist.");
      const leader=registry.governmentHeads?.[country.leaderId]||registry.adventurers?.[country.leaderId];
      if(!leader)throw new Error("The selected country has no identifiable ruler.");
      return {name:country.name||key,morality:clamp(Number(leader.morality??50),0,100),leaderId:leader.id};
    }
    if(type==="party"){
      const party=registry.parties[key];if(!party)throw new Error("The selected adventurer party does not exist.");
      return {name:party.name||key,renown:Math.max(0,Number(party.renown)||0),infamy:Math.abs(Number(party.infamy)||0),partyId:key};
    }
    throw new Error("Intelligence can only be traded about a country/ruler or an adventurer party.");
  }
  function intelDossierQuality(dossier,reports){
    const facts=Array.isArray(dossier?.facts)?dossier.facts:[];
    const values=[...facts.map(f=>Number(f?.confidence)),...(reports||[]).map(r=>Number(r?.confidence))].filter(Number.isFinite);
    return {level:clamp(Math.floor(Number(dossier?.level)||0),0,5),
      confidence:clamp(Math.round(values.length?values.reduce((a,b)=>a+b,0)/values.length:Number(dossier?.confidence)||50),0,100),factCount:facts.length};
  }
  function calculateIntelTradePrice(s,owner,type,id,dossier,reports,currency){
    const rank=intelOwnerKnowledgeIndex(s,owner),quality=intelDossierQuality(dossier,reports),target=intelTargetProfile(s,type,id);
    const knowledgeMultiplier=1+rank*INTELLIGENCE_MARKET_PRICING.knowledgeRankStep;
    const levelMultiplier=1+quality.level*INTELLIGENCE_MARKET_PRICING.dossierLevelStep;
    const confidenceMultiplier=INTELLIGENCE_MARKET_PRICING.confidenceBase+quality.confidence/100;
    const factMultiplier=1+quality.factCount*INTELLIGENCE_MARKET_PRICING.factStep;
    let targetMultiplier=1,targetAdjustment={};
    if(type==="party"){
      const renownPremium=Math.min(2,target.renown/1000*INTELLIGENCE_MARKET_PRICING.partyRenownPerThousand);
      const infamyPremium=Math.min(2,target.infamy/1000*INTELLIGENCE_MARKET_PRICING.partyInfamyPerThousand);
      targetMultiplier=1+Math.min(INTELLIGENCE_MARKET_PRICING.partyNotorietyCap,renownPremium+infamyPremium);
      targetAdjustment={renown:target.renown,infamy:target.infamy,renownPremium,infamyPremium};
    }else{
      const moralityDistance=Math.abs(target.morality-50),moralityPremium=moralityDistance/25*INTELLIGENCE_MARKET_PRICING.countryMoralityPerTwentyFive;
      targetMultiplier=1+moralityPremium;targetAdjustment={morality:target.morality,moralityDistance,moralityPremium};
    }
    const raw=INTELLIGENCE_MARKET_PRICING.oneOffBase*knowledgeMultiplier*levelMultiplier*confidenceMultiplier*factMultiplier*targetMultiplier;
    return {amount:Math.max(1,Math.ceil(raw)),currency,base:INTELLIGENCE_MARKET_PRICING.oneOffBase,supplierKnowledgeRank:INTEL_RANKS[rank]||"F",
      dossierLevel:quality.level,averageConfidence:quality.confidence,factCount:quality.factCount,knowledgeMultiplier,levelMultiplier,
      confidenceMultiplier,factMultiplier,targetMultiplier,targetAdjustment};
  }
  function intelBundleForOwner(s,owner,type,id){
    const dossier=intelOwnerDossier(s,owner,type,id),reports=intelOwnerReports(s,owner).filter(r=>String(r.targetType||"")===String(type)&&String(r.targetId||"")===String(id));
    if(!dossier&&!reports.length)throw new Error("The selected counterparty has not acquired intelligence about that target.");
    if(!reports.length&&!(dossier?.facts||[]).length)throw new Error("There is no acquired intelligence to trade about that target.");
    return {dossier:dossier?clone(dossier):{id:String(id),name:intelTargetProfile(s,type,id).name,level:0,confidence:0,facts:[]},reports:clone(reports)};
  }
  function intelOwnerAlreadyHasBundle(s,owner,type,id,sourceBundle){
    const recipientDossier=intelOwnerDossier(s,owner,type,id),recipientReports=intelOwnerReports(s,owner)
      .filter(report=>String(report.targetType||"")===String(type)&&String(report.targetId||"")===String(id));
    const reportIds=new Set(recipientReports.map(report=>String(report.originalReportId||report.id)));
    const allReports=(sourceBundle.reports||[]).every(report=>reportIds.has(String(report.originalReportId||report.id)));
    const factIds=new Set((recipientDossier?.facts||[]).map(fact=>[fact.key,fact.value,fact.source,fact.turn].join("|")));
    const allFacts=(sourceBundle.dossier?.facts||[]).every(fact=>factIds.has([fact.key,fact.value,fact.source,fact.turn].join("|")));
    const dossierCovered=Number(recipientDossier?.level||0)>=Number(sourceBundle.dossier?.level||0)&&
      Number(recipientDossier?.confidence||0)>=Number(sourceBundle.dossier?.confidence||0)&&
      Number(recipientDossier?.lastUpdatedTurn||0)>=Number(sourceBundle.dossier?.lastUpdatedTurn||0);
    return allReports&&allFacts&&dossierCovered;
  }
  function mergeIntelDossierCopy(s,recipient,type,id,sourceDossier,meta){
    const bucket=intelOwnerDossierBucket(s,recipient,type);if(!bucket)return null;
    const key=String(id),existing=bucket[key]||{id:key,name:sourceDossier.name||key,level:0,confidence:0,facts:[]};
    const seen=new Set((existing.facts||[]).map(f=>[f.key,f.value,f.source,f.turn].join("|")));
    for(const original of sourceDossier.facts||[]){
      const fact={...clone(original),originalSourceOwner:original.originalSourceOwner||meta.sourceOwner};
      const sig=[fact.key,fact.value,fact.source,fact.turn].join("|");
      if(!seen.has(sig)){existing.facts.push(fact);seen.add(sig);}
    }
    existing.name=existing.name||sourceDossier.name||key;
    existing.level=Math.max(Number(existing.level)||0,Number(sourceDossier.level)||0);
    existing.confidence=Math.max(Number(existing.confidence)||0,Number(sourceDossier.confidence)||0);
    existing.lastUpdatedTurn=Math.max(Number(existing.lastUpdatedTurn)||0,Number(sourceDossier.lastUpdatedTurn)||0);
    existing.marketProvenance=Array.isArray(existing.marketProvenance)?existing.marketProvenance:[];
    const provenanceId=meta.transactionId||meta.agreementId||null;
    if(provenanceId&&!existing.marketProvenance.some(x=>x.id===provenanceId))existing.marketProvenance.push({id:provenanceId,type:meta.transactionId?"purchase":"agreement",sourceOwner:meta.sourceOwner,acquiredDay:meta.day});
    bucket[key]=existing;return existing;
  }
  function copyIntelReportToOwner(s,recipient,report,deliveryKey,meta){
    const market=ensureIntelMarket(s),originalReportId=String(report.originalReportId||report.id),recipientKey=intelOwnerKey(recipient);
    if(report.originalSourceOwner===recipientKey)return null;
    const ledgerKey=recipientKey+"|"+originalReportId;
    if(market.deliveryLedger[ledgerKey])return null;
    const copy={...clone(report),id:uid("intel-copy"),originalReportId,immediateSourceReportId:report.id,
      acquiredAsCopy:true,marketDeliveryId:deliveryKey,
      originalSourceOwner:report.originalSourceOwner||meta.sourceOwner,acquiredFromOwner:meta.sourceOwner,acquiredDay:meta.day,
      marketTransactionId:meta.transactionId||null,agreementId:meta.agreementId||null};
    addBoundedIntelReport(intelOwnerReports(s,recipient),copy);market.deliveryLedger[ledgerKey]=copy.id;return copy;
  }
  function deliverIntelReport(s,source,recipient,report,agreementId){
    if(sameIntelOwner(source,recipient))return false;
    const day=Number(s.meta?.day)||1,deliveryKey=String(agreementId)+":"+String(report.id);
    const copy=copyIntelReportToOwner(s,recipient,report,deliveryKey,{sourceOwner:intelOwnerKey(source),day,agreementId});
    if(report.targetType&&report.targetId&&Array.isArray(report.facts)){
      mergeIntelDossierCopy(s,recipient,report.targetType,report.targetId,{
        id:String(report.targetId),name:report.targetName||report.title||String(report.targetId),
        level:Number(report.intelligenceLevel)||1,confidence:Number(report.confidence)||50,
        lastUpdatedTurn:Number(report.turn)||Number(s.meta?.turn)||1,facts:report.facts
      },{sourceOwner:intelOwnerKey(source),day,agreementId});
    }
    return !!copy;
  }
  function distributeAcquiredIntelReport(s,source,report){
    const day=Number(s.meta?.day)||1,diplomacy=diplomacyState(s);
    processIntelSupplierPayments(s,diplomacy,day);
    const treaties=diplomacy.treaties||[];
    for(const treaty of treaties){
      if(treaty.status!=="active"||day<Number(treaty.createdDay||1)||day>=Number(treaty.expiresDay||Infinity))continue;
      const terms=treaty.terms||{};
      if(treaty.type==="intelligence_sharing"){
        const participants=Array.isArray(terms.participants)?terms.participants:[];
        if(!participants.some(x=>sameIntelOwner(x,source)))continue;
        const recipient=participants.find(x=>!sameIntelOwner(x,source));
        if(recipient)deliverIntelReport(s,source,recipient,report,treaty.id);
      }else if(treaty.type==="intelligence_supplier"&&sameIntelOwner(terms.supplier,source)&&day<Number(terms.paidThroughDay||0)){
        if(terms.buyer)deliverIntelReport(s,source,terms.buyer,report,treaty.id);
      }
    }
  }
  function intelSharingRelationshipEligible(s,countryId){
    const registry=ensureOrderSystems(s).namedAdventurers,country=registry.countries[String(countryId)];
    const leader=country&&(registry.governmentHeads?.[country.leaderId]||registry.adventurers?.[country.leaderId]);
    if(!leader)return false;
    const actorId=diplomacyActorId(s);return Number(getRelationship(s,leader.id,actorId).bond)>=60&&Number(getRelationship(s,actorId,leader.id).bond)>=60;
  }
  function intelSupplierWeeklyRate(s,supplier){
    return INTELLIGENCE_MARKET_PRICING.supplierWeeklyBase+intelOwnerKnowledgeIndex(s,supplier)*INTELLIGENCE_MARKET_PRICING.supplierWeeklyKnowledgeStep;
  }
  function intelSupplierCharge(rate,days){return Math.max(1,Math.ceil(Math.max(0,Number(rate)||0)*Math.max(0,Number(days)||0)/7));}
  function intelSupplierTerms(s,countryId,action){
    const currency=String(action.currency||"gold");if(!["gold","silver","copper"].includes(currency))throw new Error("Choose gold, silver, or copper for the supplier agreement.");
    const supplier=action.supplierOwnerType==="country"?intelOwnerRef("country",countryId):actingIntelOwnerRef(s);
    const buyer=supplier.type==="country"?actingIntelOwnerRef(s):intelOwnerRef("country",countryId);
    const rank=intelOwnerKnowledgeIndex(s,supplier),rate=intelSupplierWeeklyRate(s,supplier),startDay=Number(s.meta?.day)||1,expiresDay=startDay+90;
    const firstCharge=intelSupplierCharge(rate,Math.min(7,expiresDay-startDay));
    if(intelCurrencyBalance(s,buyer,currency)<firstCharge)throw new Error("The buyer cannot afford the first supplier payment of "+firstCharge+" "+currency+".");
    return {supplier,buyer,currency,weeklyRate:rate,supplierKnowledgeRank:INTEL_RANKS[rank]||"F",startDay,expiresDay,
      nextPaymentDay:startDay+7,paidThroughDay:Math.min(expiresDay,startDay+7),lastPaymentDay:startDay,totalPaid:0,paymentHistory:[]};
  }
  function intelSupplierTakePayment(s,treaty,day,initial=false){
    const terms=treaty.terms||{},days=Math.min(7,Math.max(0,Number(terms.expiresDay)-day));if(days<=0)return true;
    const amount=intelSupplierCharge(terms.weeklyRate,days);
    try{changeIntelCurrency(s,terms.buyer,terms.currency,-amount);}
    catch(error){
      treaty.status="payment_defaulted";treaty.endedDay=day;treaty.paymentFailureDay=day;
      recordDiplomacyHistory(s,{countryId:treaty.countryId,action:"intel_supplier_payment_defaulted",text:"The Intelligence Supplier Agreement with "+(treaty.countryName||"the counterparty")+" ended because the buyer could not make its scheduled "+terms.currency+" payment."});
      return false;
    }
    changeIntelCurrency(s,terms.supplier,terms.currency,amount);
    terms.paidThroughDay=Math.min(Number(terms.expiresDay),day+days);terms.lastPaymentDay=day;terms.nextPaymentDay=day+7;
    terms.totalPaid=(Number(terms.totalPaid)||0)+amount;terms.paymentHistory=Array.isArray(terms.paymentHistory)?terms.paymentHistory:[];
    terms.paymentHistory.push({day,amount,currency:terms.currency,periodDays:days,initial:!!initial});return true;
  }
  function processIntelSupplierPayments(s,d,day,actorId=diplomacyActorId(s)){
    for(const treaty of d.treaties||[]){
      if(String(treaty.actorId||treaty.fromCountryId||"player")!==String(actorId)||
        treaty.type!=="intelligence_supplier"||treaty.status!=="active")continue;
      const terms=treaty.terms||{};
      if(day>=Number(terms.expiresDay||treaty.expiresDay||0))continue;
      if(day>=Number(terms.nextPaymentDay||Infinity))intelSupplierTakePayment(s,treaty,day,false);
    }
  }
  function quoteIntelTrade(s,action){
    const countryId=String(action.countryId||""),direction=action.direction==="sell"?"sell":"buy";
    if(!ensureOrderSystems(s).namedAdventurers.countries[countryId])throw new Error("Select a valid country counterparty.");
    const type=String(action.targetType||""),id=String(action.targetId||"");if(!id)throw new Error("Choose the country/ruler or adventurer party whose information you want to trade.");
    const currency=String(action.currency||"gold");if(!["gold","silver","copper"].includes(currency))throw new Error("Choose gold, silver, or copper.");
    const seller=direction==="buy"?intelOwnerRef("country",countryId):actingIntelOwnerRef(s);
    const buyer=direction==="buy"?actingIntelOwnerRef(s):intelOwnerRef("country",countryId);
    const bundle=intelBundleForOwner(s,seller,type,id);
    if(intelOwnerAlreadyHasBundle(s,buyer,type,id,bundle))throw new Error("The selected buyer already has this intelligence at the same or better quality.");
    const price=calculateIntelTradePrice(s,seller,type,id,bundle.dossier,bundle.reports,currency);
    const market=ensureIntelMarket(s),day=Number(s.meta?.day)||1,quoteId=uid("intel-quote");
    const quote={id:quoteId,countryId,direction,targetType:type,targetId:id,targetName:bundle.dossier.name||intelTargetProfile(s,type,id).name,
      seller,buyer,currency,amount:price.amount,priceBreakdown:price,sourceReportIds:bundle.reports.map(r=>r.id),
      sourceDossierLastUpdatedTurn:Number(bundle.dossier.lastUpdatedTurn)||0,sourceDossierSignature:JSON.stringify(bundle.dossier),
      createdDay:day,expiresDay:day+INTELLIGENCE_MARKET_PRICING.quoteLifetimeDays};
    market.quotes[quoteId]=quote;
    return {quote:clone(quote),buyerBalance:intelCurrencyBalance(s,buyer,currency),message:"The quoted price is "+quote.amount+" "+currency+" for "+quote.targetName+" intelligence."};
  }
  function completeIntelTrade(s,action){
    const market=ensureIntelMarket(s),quote=market.quotes[String(action.quoteId||"")];
    if(!quote)throw new Error("That intelligence quote is unavailable or has already been used.");
    if(String(action.countryId||"")!==String(quote.countryId))throw new Error("That quote belongs to a different diplomatic counterparty.");
    if(Number(s.meta?.day||1)>=Number(quote.expiresDay))throw new Error("That intelligence quote has expired. Request a new quote.");
    const current=intelBundleForOwner(s,quote.seller,quote.targetType,quote.targetId);
    if(intelOwnerAlreadyHasBundle(s,quote.buyer,quote.targetType,quote.targetId,current))
      throw new Error("The buyer already has this intelligence at the same or better quality.");
    const price=calculateIntelTradePrice(s,quote.seller,quote.targetType,quote.targetId,current.dossier,current.reports,quote.currency);
    const currentReportIds=current.reports.map(report=>report.id);
    if(price.amount!==quote.amount||JSON.stringify(price)!==JSON.stringify(quote.priceBreakdown)||
      Number(current.dossier.lastUpdatedTurn||0)!==Number(quote.sourceDossierLastUpdatedTurn||0)||
      JSON.stringify(currentReportIds)!==JSON.stringify(quote.sourceReportIds||[])||
      JSON.stringify(current.dossier)!==String(quote.sourceDossierSignature||""))
      throw new Error("The seller's dossier, Knowledge rank, or report list changed after the quote. Request a fresh price.");
    if(intelCurrencyBalance(s,quote.buyer,quote.currency)<quote.amount)throw new Error("The buyer does not have enough "+quote.currency+".");
    const transactionOwner=[quote.seller,quote.buyer].find(owner=>owner?.type==="player"&&String(owner.id||"player")!=="player");
    const transactionId=(transactionOwner?"intel-transaction:"+String(transactionOwner.id)+":":"intel-transaction-")+market.nextTransaction++,day=Number(s.meta?.day)||1;
    changeIntelCurrency(s,quote.buyer,quote.currency,-quote.amount);changeIntelCurrency(s,quote.seller,quote.currency,quote.amount);
    const transaction={id:transactionId,quoteId:quote.id,day,direction:quote.direction,targetType:quote.targetType,targetId:quote.targetId,targetName:quote.targetName,
      buyer:clone(quote.buyer),seller:clone(quote.seller),currency:quote.currency,amount:quote.amount,transferredReportIds:[],
      sourceReportIds:current.reports.map(report=>report.id),sourceDossierLastUpdatedTurn:quote.sourceDossierLastUpdatedTurn};
    for(const report of current.reports){
      const copy=copyIntelReportToOwner(s,quote.buyer,report,transactionId+":"+report.id,{sourceOwner:intelOwnerKey(quote.seller),day,transactionId});
      if(copy)transaction.transferredReportIds.push(copy.id);
    }
    mergeIntelDossierCopy(s,quote.buyer,quote.targetType,quote.targetId,current.dossier,{sourceOwner:intelOwnerKey(quote.seller),day,transactionId});
    market.transactions.unshift(transaction);if(market.transactions.length>250)market.transactions.length=250;
    delete market.quotes[quote.id];
    recordDiplomacyHistory(s,{countryId:quote.countryId,action:"intel_trade_completed",transactionId,currency:quote.currency,amount:quote.amount,
      text:(quote.direction==="buy"?"Purchased":"Sold")+" intelligence about "+quote.targetName+" for "+quote.amount+" "+quote.currency+"."});
    return {transaction:clone(transaction),message:(quote.direction==="buy"?"Purchased":"Sold")+" intelligence about "+quote.targetName+" for "+quote.amount+" "+quote.currency+"."};
  }
  function demonLordKnowledgeCodex(s){
    const player=s.player||{},rank=knowledgeRankIndex(player),knownLore=[],mechanics=[];
    knownLore.push({id:"manufactured_war",title:"The Manufactured War",text:"The three-faction conflict was deliberately started by an evil god. Demon Lords know the war is not a natural dispute, but the god's full purpose and the histories of the other factions remain obscured.",source:"Innate Demon Lord knowledge",turn:1,confidence:100,verified:true});
    if(rank>=2)knownLore.push({id:"ordinary_world",title:"Before the Factions",text:"The world was ordinary before the divine intervention that began the current conflict.",source:"Knowledge insight",turn:s.meta?.turn||1,confidence:78,verified:false});
    if(rank>=3)knownLore.push({id:"divine_test",title:"The Test",text:"The faction split is connected to a test imposed by the god, not a spontaneous evolution of the world's peoples.",source:"Knowledge insight",turn:s.meta?.turn||1,confidence:82,verified:false});
    if(rank>=4)knownLore.push({id:"half_world_goal",title:"The God’s Intended Culling",text:"The god intends to exterminate roughly half of the world's population and uses the faction war as its indirect instrument.",source:"Knowledge insight",turn:s.meta?.turn||1,confidence:88,verified:false});
    if(rank>=5)knownLore.push({id:"faction_test_outcomes",title:"The Three Responses",text:"Human test participants were transformed into Demon Lords; Neutral members refused the test; ORDER accepted the test and failed it.",source:"Deep Knowledge",turn:s.meta?.turn||1,confidence:92,verified:false});
    if(rank>=6)knownLore.push({id:"erased_memories",title:"The Erased Lives",text:"ORDER and Neutral memories of their families and of events involving the Chaos faction were erased. They do not remember that Demon Lords were once human.",source:"Complete Knowledge",turn:s.meta?.turn||1,confidence:96,verified:false});
    if(rank>=2)mechanics.push({id:"attribute_growth",title:"Attribute Growth",text:"Stat points are invested into attributes and change character capabilities. The full progression rules are not yet understood.",source:"Personal observation",turn:1,confidence:65,verified:false});
    if(rank>=3)mechanics.push({id:"stat_investment",title:"Stat Investment",text:"Each attribute has its own rank progression. Investment is not interchangeable with class rank or overall combat rank.",source:"Knowledge insight",turn:s.meta?.turn||1,confidence:82,verified:false});
    if(rank>=2)mechanics.push({id:"standard_race_requirements",title:"Standard Race Requirements",text:"D-rank Knowledge reveals the attribute and summon-count requirements for Human, Oni, Demonic, Elf, Dwarf, Slime, Beast, and Fairy race choices. Race selection itself becomes visible at level 3 regardless of Knowledge.",source:"Knowledge insight",turn:s.meta?.turn||1,confidence:86,verified:true});
    if(rank>=3)mechanics.push({id:"advanced_race_requirements",title:"Advanced Race Requirements",text:"C-rank Knowledge reveals the special unlock conditions for Vampiric, Dragon, and Fallen Angel. Eligibility is still enforced at every Knowledge rank; only the detailed explanations are concealed.",source:"Knowledge insight",turn:s.meta?.turn||1,confidence:86,verified:true});
    if(rank>=2||Math.max(1,Math.floor(Number(player.level)||1))>=3)mechanics.push({id:"vassal_expeditions",title:"Vassal Expedition Permission",text:"D-rank Knowledge or Demon Lord level 3 reveals that loyal level-10+ Vassals can undertake field-intelligence expeditions when properly equipped and supplied.",source:"Knowledge insight",turn:s.meta?.turn||1,confidence:90,verified:true});
    if(rank>=3)mechanics.push({id:"progression_requirements",title:"Level Experience Threshold",text:"C-rank Knowledge reveals the exact experience threshold needed for the next Demon Lord level. Player-kill and monster-kill requirements are always apparent, regardless of Knowledge rank. Dungeon optimization doctrine is still unknown and must be learned through experimentation.",source:"Knowledge insight",turn:s.meta?.turn||1,confidence:86,verified:true});
    return {rank:knowledgeRankName(player),rankIndex:rank,lore:knownLore,mechanics,bestiary:clone(ensureIntelligenceSystems(s).demonLord.codex.bestiary)};
  }
  function getAdventurerKnowledge(s,characterOrId){
    const character=typeof characterOrId==="string"?getAdventurer(s,characterOrId):characterOrId;
    if(!character)return {rank:"F",rankIndex:0,intelligenceBonus:0,lore:[],mechanics:[],bestiary:[]};
    const rank=knowledgeRankIndex(character),mechanics=[];
    if(rank>=2)mechanics.push({id:"personal_growth",title:"Personal Growth",text:"Training and investment can change a character\u2019s capabilities, although the precise effect of each attribute is not yet fully understood."});
    if(rank>=3)mechanics.push({id:"attribute_investment",title:"Attribute Investment",text:"Stat points can be directed into separate attributes. Class rank and attribute progression are not the same measure."});
    if(rank>=4)mechanics.push({id:"overall_rank",title:"Combat Rank",text:"A character\u2019s overall combat rank reflects the two highest attribute ranks; class rank is a separate measure."});
    if(rank>=2)mechanics.push({id:"field_observation",title:"Field Observation",text:"Direct sightings are more reliable than unverified tavern stories."});
    if(rank>=3)mechanics.push({id:"monster_records",title:"Monster Records",text:"Monster types, observed behaviour, and weaknesses belong in field reports after direct encounters."});
    if(rank>=4)mechanics.push({id:"dungeon_reports",title:"Dungeon Reports",text:"Room layouts, traps, and monster sightings should be reported separately from estimates."});
    if(rank>=5)mechanics.push({id:"report_confidence",title:"Report Verification",text:"Corroborated reports should be distinguished from a single party's uncertain account."});
    if(rank>=6)mechanics.push({id:"intelligence_analysis",title:"Intelligence Analysis",text:"Old reports must be checked against current party composition and dungeon conditions."});
    return {rank:knowledgeRankName(character),rankIndex:rank,intelligenceBonus:rank*4,lore:[],mechanics,bestiary:[]};
  }
  function getOrderIntelligenceDashboard(s,countryId){
    const owner=ensureOrderIntelCountry(s,countryId),turn=Number(s.meta?.turn)||1;
    const reports=(owner.reports||[]).map(report=>({...clone(report),ageTurns:Math.max(0,turn-Number(report.turn||turn)),freshness:turn-Number(report.turn||turn)>(Number(report.staleAfterTurns)||24)?"stale":"current"}));
    const operations=Object.values(ensureIntelligenceSystems(s).operations).filter(op=>op.owner==="order"&&op.countryId===String(countryId)&&["active","returning"].includes(op.status)).map(op=>({...clone(op),turnsRemaining:Math.max(0,Number(op.dueTurn||turn)-turn),daysRemaining:Math.max(0,Math.ceil((Number(op.dueTurn||turn)-turn)/3))}));
    return {countryId:String(countryId),reports,dossiers:clone(owner.dossiers||{dungeons:{},countries:{},parties:{}}),codex:clone(owner.codex||{bestiary:[],mechanics:[]}),operations,activeReportCount:reports.length};
  }
  function getIntelligenceDashboard(s){
    const root=ensureIntelligenceSystems(s),knowledge=demonLordKnowledgeCodex(s),turn=Number(s.meta?.turn)||1;
    const operations=Object.values(root.operations).filter(op=>op.owner==="demonLord"&&["active","returning"].includes(op.status)).map(op=>({...clone(op),turnsRemaining:Math.max(0,op.dueTurn-turn),daysRemaining:Math.max(0,Math.ceil((op.dueTurn-turn)/3))}));
    const reports=root.demonLord.reports.map(report=>({...clone(report),ageTurns:Math.max(0,turn-Number(report.turn||turn)),freshness:turn-Number(report.turn||turn)>(Number(report.staleAfterTurns)||24)?"stale":"current"}));
    const dossierCounts=Object.fromEntries(Object.entries(root.demonLord.dossiers||{}).map(([key,bucket])=>[key,Object.keys(bucket||{}).length]));
    return {knowledge,reports,operations,rations:Number(s.inventory?.rations)||0,zenny:Number(s.inventory?.gold)||0,ap:Number(s.player?.ap)||0,dossierCounts};
  }
  function buyTravelRations(s,quantity=5){
    ensureIntelligenceSystems(s);const count=Math.floor(Number(quantity));
    if(!Number.isInteger(count)||count<1||count>100)throw new Error("Choose between 1 and 100 travel rations.");
    const cost=count*5;if((Number(s.inventory.gold)||0)<cost)throw new Error("Not enough Zenny to purchase those rations.");
    s.inventory.gold-=cost;s.inventory.rations+=count;
    addEvent(s,"intelligence","Purchased "+count+" travel rations for "+cost+" Zenny.",{knowledgeOwner:"demonLord"});
    return {quantity:count,unitPrice:5,cost,totalRations:s.inventory.rations,zenny:s.inventory.gold};
  }
  function activeEquipment(item){return !!item&&(!(Number.isFinite(Number(item.durability)))||Number(item.durability)>0);}
  function startDemonLordIntelOperation(s,options={}){
    const root=ensureIntelligenceSystems(s),durationDays=clamp(Math.floor(Number(options.durationDays)||3),1,14),v=(s.vassals||[]).find(item=>item.id===String(options.vassalId||""));
    if(!v||v.status!=="loyal")throw new Error("Choose one of your loyal vassals for the expedition.");
    if(v.intelMissionId)throw new Error("That vassal is already away on an intelligence expedition.");
    if(knowledgeRankIndex(s.player)<2&&Math.max(1,Math.floor(Number(s.player.level)||1))<3)throw new Error("D-rank Knowledge or Demon Lord level 3 is required to learn how to send a Vassal on a field-intelligence expedition.");
    if(Math.floor(Number(v.level)||1)<10)throw new Error("This vassal is not yet capable of undertaking an expedition beyond your territory.");
    const disguiseAsHuman=!!options.disguiseAsHuman,combatReady=options.combatReady!==false,nonHuman=!/human/i.test(String(v.race||""));
    if(disguiseAsHuman&&nonHuman&&!activeEquipment(v.equipment?.helmet||v.equipment?.Helmet||v.equipment?.headCovering||v.equipment?.HeadCovering))throw new Error("A non-human vassal needs an intact helmet or head covering to pass as human.");
    if(combatReady&&!activeEquipment(v.equipment?.weapon||v.equipment?.Weapon)&&!activeEquipment(v.equipment?.staff||v.equipment?.Staff))throw new Error("A field expedition that may encounter combat requires an equipped weapon or staff.");
    const targetType=["country","dungeon","guild","party","world"].includes(String(options.targetType||"world"))?String(options.targetType||"world"):"world";
    const targetId=String(options.targetId||"world").trim()||"world",targetName=String(options.targetName||targetId).trim()||targetId;
    const requestedMethod=String(options.method||"scouting").toLowerCase();
    const method=["spy","investigation","investigate"].includes(requestedMethod)?"scouting":(["scouting","infiltration","informant"].includes(requestedMethod)?requestedMethod:"scouting");
    const apCost=Math.max(1,Math.floor(Number(options.apCost)||8+Math.floor(durationDays/2))),zennyCost=Math.max(0,Math.floor(Number(options.zennyCost)||25+durationDays*15)),rationsRequired=durationDays*2;
    if((Number(s.player.ap)||0)<apCost)throw new Error("Not enough AP. Dispatching this vassal costs "+apCost+" AP.");
    if((Number(s.inventory.gold)||0)<zennyCost)throw new Error("Not enough Zenny. This expedition requires "+zennyCost+" Zenny for travel and expenses.");
    if((Number(s.inventory.rations)||0)<rationsRequired)throw new Error("Not enough food. This expedition needs "+rationsRequired+" travel rations for "+durationDays+" days.");
    spendAP(s,apCost);s.inventory.gold-=zennyCost;s.inventory.rations-=rationsRequired;
    const targetSnapshot=options.targetSnapshot&&typeof options.targetSnapshot==="object"?clone(options.targetSnapshot):null;
    const id=uid("demon-intel-operation"),operation={id,owner:"demonLord",actorId:v.id,actorName:v.name,ownerFaction:"Chaos",targetType,targetId,targetName,method,objective:"field_intelligence",disguiseAsHuman,combatReady,durationDays,rationsSpent:rationsRequired,apPaid:apCost,zennyPaid:zennyCost,startTurn:s.meta?.turn||1,startDay:s.meta?.day||1,dueTurn:(s.meta?.turn||1)+durationDays*3,status:"active",confidenceBase:clamp(50+knowledgeRankIndex(v)*4+(disguiseAsHuman?5:0),35,90),targetSnapshot};
    root.operations[id]=operation;v.intelMissionId=id;v.fieldLocation={type:"outside_territory",targetType,targetId,targetName,disguised:disguiseAsHuman};
    addEvent(s,"intelligence",v.name+" departed on a "+durationDays+"-day "+method.replaceAll("_"," ")+" expedition. "+apCost+" AP, "+zennyCost+" Zenny, and "+rationsRequired+" rations were committed.",{knowledgeOwner:"demonLord"});
    return clone(operation);
  }
  function releaseIntelOperationVassal(s,operation){
    const v=(s.vassals||[]).find(item=>item.id===operation.actorId);
    if(v&&v.intelMissionId===operation.id){delete v.intelMissionId;v.fieldLocation={type:"home"};}
    return v||null;
  }
  function reportHiddenSignalsForOperation(s,operation,ownerType,ownerId){
    const root=ensureIntelligenceSystems(s),found=[],ownerKey=ownerType==="demonLord"?"demonLord":"order:"+String(ownerId||"");
    for(const signal of root.hiddenSignals){
      signal.discoveredByOwners=signal.discoveredByOwners||{};
      if(signal.discoveredByOwners[ownerKey])continue;
      const matches=signal.targetType==="world"||operation.targetType==="world"||String(signal.targetId||"")===String(operation.targetId||"")||String(signal.regionId||"")===String(operation.targetId||"");
      if(!matches)continue;
      const revealDay=Number(signal.startsOnDay)||Number(signal.signalDay)||0,daysUntil=revealDay-(Number(s.meta?.day)||1);
      if(revealDay&&daysUntil>Math.max(7,operation.durationDays+2))continue;
      const report={type:"world_event_warning",title:signal.publicTitle||"Unusual world conditions reported",summary:signal.clue||"A field source reported an impending change in the world's conditions.",source:operation.actorName||"Field intelligence",sourceType:ownerType,confidence:clamp(Number(operation.confidenceBase)||50,20,90),verified:false,eventWindow:{startsInDays:Math.max(0,daysUntil),durationDays:Math.max(1,Math.floor(Number(signal.durationDays)||1))},targetId:signal.targetId||signal.regionId||"world",staleAfterTurns:Math.max(3,Math.ceil((Math.max(1,daysUntil)+Math.max(1,Number(signal.durationDays)||1))*3))};
      if(ownerType==="demonLord")addDemonLordIntelReport(s,report);
      else addOrderIntelReport(s,ownerId,{...report,sourceType:"adventurer report"});
      signal.discoveredByOwners[ownerKey]={turn:s.meta.turn,operationId:operation.id};signal.lastDiscoveredTurn=s.meta.turn;found.push(report);
    }
    return found;
  }
  function collectDemonLordTargetFacts(s,operation,level,confidence){
    const root=ensureIntelligenceSystems(s),registry=ensureOrderSystems(s).namedAdventurers,facts=[],target=String(operation.targetId||"").toLowerCase(),targetName=String(operation.targetName||"").toLowerCase();
    const add=(key,value)=>facts.push({key,value:String(value),source:operation.actorName,turn:s.meta?.turn||1,confidence,verified:false});
    if(Array.isArray(operation.targetSnapshot?.facts)){
      for(const fact of operation.targetSnapshot.facts){
        const minimumLevel=Math.max(1,Math.floor(Number(fact?.level)||1));
        if(level>=minimumLevel&&fact?.key&&fact.value!==undefined&&fact.value!==null)add(String(fact.key),fact.value);
      }
      return facts;
    }
    if(operation.targetType==="prisoner"||operation.targetType==="missing_adventurer"){
      const prisoner=(s.prisoners||[]).find(p=>p.id===operation.targetId||p.capturedFromId===operation.targetId)||(s.prisonerHistory||[]).find(p=>p.id===operation.targetId||p.capturedFromId===operation.targetId);
      if(prisoner){const discovery=recordPrisonerIntelDiscovery(s,prisoner,operation.countryId);const fate=discovery?.status||prisoner.actualStatus||prisoner.status||"unknown";add("missing_adventurer_identity",prisoner.name||operation.targetName);add("prisoner_current_status",["held","prisoner"].includes(fate)?"Alive · held in the dungeon":fate.replace(/_/g," "));if(level>=3&&prisoner.cellId){const cell=prisonCellRooms(s).find(room=>room.id===prisoner.cellId);if(cell)add("prisoner_location",cell.name+" · "+cell.x+","+cell.y);}}
      else add("missing_adventurer_status","The party could not confirm the adventurer's fate.");
    }else if(operation.targetType==="country"){
      const country=registry.countries[operation.targetId]||Object.values(registry.countries).find(item=>String(item.name||"").toLowerCase()===target||String(item.name||"").toLowerCase()===targetName);
      if(country){
        add("country_identity",country.name||country.id);
        if(level>=2){add("adventurer_population",Math.max(0,Number(country.currentPopulation)||0).toLocaleString()+" adventurers in the national pool");add("active_roster",Math.max(0,Number(country.activeAdventurerCount)||0)+" named field adventurers and "+(country.partyIds||[]).length+" field parties");}
        if(level>=3){const head=registry.governmentHeads?.[country.governmentHeadId];if(head)add("government_head",head.name+" · "+(head.classRank||head.rank||"unknown")+" class rank");}
        if(level>=4){const parties=(country.partyIds||[]).map(id=>registry.parties[id]).filter(Boolean).slice(0,5);add("notable_parties",parties.map(p=>p.name+" ("+partyOverallRank(s,p.id)+")").join("; ")||"No field parties identified");}
        if(level>=5){const parties=(country.partyIds||[]).map(id=>registry.parties[id]).filter(Boolean),members=parties.flatMap(p=>(p.memberIds||[]).map(id=>registry.adventurers[id]).filter(Boolean)).slice(0,15);add("member_observations",members.map(member=>member.name+" · "+(member.className||"unknown class")+" · "+(member.classRank||"F")+":"+Math.max(1,Number(member.level)||1)).join("; ")||"No individual adventurers identified");}
      }else add("country_unconfirmed","The vassal reached the reported country, but could not positively identify its registry or government.");
    }else if(operation.targetType==="party"){
      const party=registry.parties[operation.targetId]||Object.values(registry.parties).find(item=>String(item.name||"").toLowerCase()===target||String(item.name||"").toLowerCase()===targetName);
      if(party){
        add("party_identity",party.name);add("party_size",(party.memberIds||[]).length+" members");
        if(level>=2){const leader=registry.adventurers[party.leaderId];if(leader)add("party_leader",leader.name+" · "+(leader.className||"unknown class"));}
        if(level>=3)add("party_strength","Observed overall rank "+partyOverallRank(s,party.id)+"; guild "+(party.guildName||"independent")+"; renown "+adventurerRenownTitle(party.renown,party));
        if(level>=4){const members=(party.memberIds||[]).map(id=>registry.adventurers[id]).filter(Boolean).slice(0,12);add("party_members",members.map(member=>member.name+" · "+(member.className||"unknown class")+" · "+(member.classRank||"F")+":"+Math.max(1,Number(member.level)||1)).join("; "));}
        if(level>=5){const guild=party.guildName||"independent";add("party_affiliation","Affiliation confirmed: "+guild);}
      }else add("party_unconfirmed","The reported party could not be positively identified.");
    }else if(operation.targetType==="guild"){
      const guild=root.order.guilds[operation.targetId]||Object.values(root.order.guilds).find(item=>String(item.name||"").toLowerCase()===targetName||String(item.name||"").toLowerCase()===target);
      if(guild){
        const parties=Object.values(registry.parties).filter(p=>p.guildId===guild.id);
        add("guild_identity",guild.name);if(level>=2)add("guild_presence",parties.length+" affiliated adventurer parties identified");
        if(level>=3)add("guild_parties",parties.slice(0,8).map(p=>p.name+" ("+partyOverallRank(s,p.id)+")").join("; ")||"No affiliated parties observed");
        if(level>=4)add("guild_home_country",guild.countryId||"Unknown home country");
      }else add("guild_unconfirmed","No guild matching the reported identity could be confirmed.");
    }else if(operation.targetType==="dungeon"){
      const dungeon=ensureOrderSystems(s).dungeons[operation.targetId]||Object.entries(ensureOrderSystems(s).dungeons).find(([id,value])=>id.toLowerCase()===target||String(value?.name||"").toLowerCase()===targetName)?.[1];
      if(dungeon){
        add("dungeon_identity",operation.targetName);
        if(level>=2&&dungeon.estimatedRank)add("estimated_danger","Current independent estimate: "+dungeon.estimatedRank+" rank");
        if(level>=3&&Array.isArray(dungeon.knownFacts)&&dungeon.knownFacts.length)add("known_features",dungeon.knownFacts.slice(0,8).map(f=>typeof f==="string"?f:(f.summary||f.name||f.type||"Observed feature")).join("; "));
      }else add("dungeon_unconfirmed","The location was surveyed, but no reliable dungeon dossier or danger estimate could be independently confirmed.");
    }else{
      add("route_survey","The vassal surveyed the assigned route and could not confirm a specific country, guild, party, or dungeon record from the available observations.");
    }
    return facts;
  }
  function finishDemonLordIntelOperation(s,operation){
    const root=ensureIntelligenceSystems(s),v=releaseIntelOperationVassal(s,operation),vassalKnowledge=knowledgeRankIndex(v),demonLordKnowledge=knowledgeRankIndex(s.player),observerKnowledge=Math.round((vassalKnowledge+demonLordKnowledge)/2),targetKnowledge=demonLordIntelTargetKnowledgeIndex(s,operation),knowledge=intelligenceKnowledgeOutcome(observerKnowledge,targetKnowledge,operation.durationDays),level=knowledge.intelligenceLevel,confidence=knowledge.confidence,facts=collectDemonLordTargetFacts(s,operation,level,confidence);
    const summary=operation.actorName+" returned from a "+operation.durationDays+"-day "+operation.method+" expedition to "+operation.targetName+". The report contains "+facts.length+" observed fact(s); unvisited or unidentified details remain unknown.";
    const report=addDemonLordIntelReport(s,{type:"field_survey",title:operation.targetName+" field report",summary,source:operation.actorName,sourceType:"vassal expedition",confidence,verified:false,intelligenceLevel:level,observerKnowledgeRank:knowledge.observerKnowledgeRank,targetKnowledgeRank:knowledge.targetKnowledgeRank,knowledgeAdvantage:knowledge.knowledgeAdvantage,targetType:operation.targetType,targetId:operation.targetId,facts,staleAfterTurns:Math.max(12,operation.durationDays*9)});
    const dossierType=operation.targetType==="dungeon"?"dungeons":operation.targetType==="party"?"parties":operation.targetType==="guild"?"guilds":"countries",dossier=root.demonLord.dossiers[dossierType],key=operation.targetId;
    if(!dossier[key])dossier[key]={id:key,name:operation.targetName,level:0,facts:[],lastUpdatedTurn:s.meta.turn};
    const entry=dossier[key];entry.level=Math.max(Number(entry.level)||0,level);entry.confidence=confidence;entry.lastUpdatedTurn=s.meta.turn;entry.facts.push(...facts);
    if(!facts.length)entry.facts.push({key:"survey",value:summary,source:operation.actorName,turn:s.meta.turn,confidence,verified:false});
    if(entry.facts.length>30)entry.facts.splice(0,entry.facts.length-30);
    const discoveries=reportHiddenSignalsForOperation(s,operation,"demonLord",null);
    operation.discoveredSignals=discoveries.length;operation.status="returned";operation.completedTurn=s.meta.turn;operation.actualConfidence=confidence;operation.intelligenceLevel=level;operation.observerKnowledgeRank=knowledge.observerKnowledgeRank;operation.targetKnowledgeRank=knowledge.targetKnowledgeRank;operation.knowledgeAdvantage=knowledge.knowledgeAdvantage;operation.reportId=report.id;operation.targetSnapshot=null;
    addEvent(s,"intelligence",operation.actorName+" returned with "+facts.length+" observed fact(s), "+discoveries.length+" world-event warning(s), and a "+confidence+"% confidence field report.",{knowledgeOwner:"demonLord",reportId:report.id});
    return v;
  }
  function initializeCountryIntelTreasury(country){
    if(country&&country.intelTreasury===undefined){const population=Math.max(0,Number(country.currentPopulation)||0);country.intelTreasury=clamp(Math.round(Math.sqrt(population)*10),500,30000);}
    if(country){country.intelSilver=Math.max(0,Math.floor(Number(country.intelSilver)||0));country.intelCopper=Math.max(0,Math.floor(Number(country.intelCopper)||0));}
    return country?Math.max(0,Number(country.intelTreasury)||0):0;
  }
  function registerIntelligenceGuild(s,options={}){
    const root=ensureIntelligenceSystems(s),id=String(options.id||"").trim(),partyId=String(options.partyId||"").trim(),party=ensureOrderSystems(s).namedAdventurers.parties[partyId];
    if(!id||!party)throw new Error("A guild identifier and an existing persistent party are required.");
    const guild=root.order.guilds[id]||(root.order.guilds[id]={id,name:String(options.name||id),treasury:Math.max(0,Math.floor(Number(options.treasury)||0)),countryId:party.countryId,reports:[],createdTurn:s.meta?.turn||1});
    if(options.treasury!==undefined)guild.treasury=Math.max(0,Math.floor(Number(options.treasury)||0));
    party.guildId=id;party.guildName=guild.name;party.guildJoinedTurn=s.meta?.turn||1;return clone(guild);
  }
  function partyKnowledgeIndex(s,party){
    const registry=ensureOrderSystems(s).namedAdventurers,ids=party?.memberIds||[];
    if(!ids.length)return 0;
    return Math.round(ids.reduce((sum,id)=>sum+knowledgeRankIndex(registry.adventurers[id]||registry.governmentHeads[id]),0)/ids.length);
  }
  function intelligenceKnowledgeOutcome(observerRank,targetRank,durationDays=0){
    const observer=clamp(Math.floor(Number(observerRank)||0),0,6),target=clamp(Math.floor(Number(targetRank)||0),0,6);
    const duration=Math.max(0,Math.floor(Number(durationDays)||0)),advantage=observer-target;
    return {observerKnowledgeRank:INTEL_RANKS[observer]||"F",targetKnowledgeRank:INTEL_RANKS[target]||"F",
      knowledgeAdvantage:advantage,intelligenceLevel:clamp(1+advantage+Math.floor(duration/5),1,5),
      confidence:clamp(50+advantage*7+Math.floor(duration/2),20,95)};
  }
  function demonLordIntelTargetKnowledgeIndex(s,operation){
    const snapshot=operation?.targetSnapshot;
    if(snapshot?.knowledgeRank!==undefined&&snapshot?.knowledgeRank!==null){
      if(Number.isFinite(Number(snapshot.knowledgeRank)))return clamp(Math.floor(Number(snapshot.knowledgeRank)),0,6);
      return knowledgeRankIndex({stats:{Knowledge:snapshot.knowledgeRank},statRanks:{Knowledge:snapshot.knowledgeRank}});
    }
    const id=String(operation?.targetId||""),registry=ensureOrderSystems(s).namedAdventurers;
    if(operation?.targetType==="country"){
      const country=registry.countries[id]||Object.values(registry.countries||{}).find(item=>String(item.name||"").toLowerCase()===String(operation.targetName||"").toLowerCase());
      const leaderId=country?.governmentHeadId||country?.leaderId,leader=registry.governmentHeads?.[leaderId]||registry.adventurers?.[leaderId];
      return knowledgeRankIndex(leader);
    }
    if(operation?.targetType==="party"){
      const party=registry.parties[id]||Object.values(registry.parties||{}).find(item=>String(item.name||"").toLowerCase()===String(operation.targetName||"").toLowerCase());
      return partyKnowledgeIndex(s,party);
    }
    if(operation?.targetType==="guild"){
      const guild=ensureIntelligenceSystems(s).order.guilds[id]||Object.values(ensureIntelligenceSystems(s).order.guilds||{}).find(item=>String(item.name||"").toLowerCase()===String(operation.targetName||"").toLowerCase());
      const parties=Object.values(registry.parties||{}).filter(p=>p.guildId===id||guild&&p.guildId===guild.id);
      const members=[...new Set(parties.flatMap(p=>p.memberIds||[]))].map(memberId=>registry.adventurers[memberId]||registry.governmentHeads[memberId]).filter(Boolean);
      return members.length?Math.round(members.reduce((sum,member)=>sum+knowledgeRankIndex(member),0)/members.length):0;
    }
    if(operation?.targetType==="dungeon"){
      const dungeon=ensureOrderSystems(s).dungeons[id]||Object.values(ensureOrderSystems(s).dungeons||{}).find(item=>String(item.name||"").toLowerCase()===String(operation.targetName||"").toLowerCase());
      const raw=dungeon?.knowledgeRank??dungeon?.ownerKnowledgeRank??dungeon?.targetKnowledgeRank;
      if(raw!==undefined)return Number.isFinite(Number(raw))?clamp(Math.floor(Number(raw)),0,6):knowledgeRankIndex({stats:{Knowledge:raw}});
      const ownerId=dungeon?.ownerDemonLordId||dungeon?.ownerId;
      if(ownerId){const owner=findCharacter(s,String(ownerId));if(owner)return knowledgeRankIndex(owner);}
      return 0;
    }
    if(operation?.targetType==="prisoner"||operation?.targetType==="missing_adventurer"){
      const prisoner=(s.prisoners||[]).find(p=>p.id===id||p.capturedFromId===id)||(s.prisonerHistory||[]).find(p=>p.id===id||p.capturedFromId===id);
      return knowledgeRankIndex(prisoner?.character||prisoner?.snapshot||findCharacter(s,prisoner?.capturedFromId));
    }
    if(operation?.targetType==="world"){
      const heads=Object.values(registry.governmentHeads||{});
      return heads.length?Math.round(heads.reduce((sum,head)=>sum+knowledgeRankIndex(head),0)/heads.length):0;
    }
    return 0;
  }
  function startAdventurerIntelOperation(s,options={}){
    const root=ensureIntelligenceSystems(s),registry=ensureOrderSystems(s).namedAdventurers,countryId=String(options.countryId||s.player?.territory?.countryId||"").trim(),party=registry.parties[String(options.partyId||"")],country=registry.countries[countryId];
    if(!country||!party||party.countryId!==countryId)throw new Error("Choose an available adventurer party from its home country.");
    if(party.status!=="active"||party.intelMissionId||!(party.memberIds||[]).every(id=>{const c=registry.adventurers[id];return c&&c.status==="active"&&c.availableForAdventure!==false;}))throw new Error("That party is not available for an intelligence expedition.");
    const source=options.source==="guild_guest"?"guild_guest":"country_scouting",guildId=String(options.guildId||party.guildId||"").trim(),guild=source==="guild_guest"?root.order.guilds[guildId]:null;
    if(source==="guild_guest"&&(!guild||party.guildId!==guildId))throw new Error("Guild guest exploration requires a party affiliated with a funded guild.");
    const targetType=["dungeon","country","world","party","guild","prisoner","missing_adventurer"].includes(String(options.targetType||"dungeon"))?String(options.targetType||"dungeon"):"dungeon",targetId=String(options.targetId||"unknown-dungeon").trim()||"unknown-dungeon",targetName=String(options.targetName||targetId).trim()||targetId;
    const durationDays=clamp(Math.floor(Number(options.durationDays)||3),1,14),cost=Math.max(1,Math.floor(Number(options.cost)||80+durationDays*25)),wallet=source==="guild_guest"?guild:country;
    if(source!=="guild_guest")initializeCountryIntelTreasury(country);
    const availableFunds=Number(source==="guild_guest"?wallet.treasury:wallet.intelTreasury)||0;
    if(availableFunds<cost)throw new Error("The "+(source==="guild_guest"?"guild":"country")+" treasury does not have the "+cost+" Zenny needed for this expedition.");
    wallet[source==="guild_guest"?"treasury":"intelTreasury"]-=cost;
    const id=uid("order-intel-operation"),members=(party.memberIds||[]).slice();
    for(const memberId of members){const c=registry.adventurers[memberId];if(c)c.availableForAdventure=false;}
    party.status="intel_mission";party.intelMissionId=id;
    const operation={id,owner:"order",countryId,partyId:party.id,partyName:party.name,guildId:source==="guild_guest"?guildId:null,guildName:source==="guild_guest"?guild.name:null,source,objective:"exploration",targetType,targetId,targetName,durationDays,costZenny:cost,startTurn:s.meta?.turn||1,startDay:s.meta?.day||1,dueTurn:(s.meta?.turn||1)+durationDays*3,status:"active",memberIds:members,knowledgeRank:INTEL_RANKS[partyKnowledgeIndex(s,party)]||"F"};
    root.operations[id]=operation;addEvent(s,"intelligence",party.name+" departed on a "+durationDays+"-day "+(source==="guild_guest"?"guild guest exploration":"country intelligence expedition")+" to survey "+targetName+". "+cost+" Zenny was committed.",{knowledgeOwner:"order",countryId,partyId:party.id,guildId:source==="guild_guest"?guildId:null});
    return clone(operation);
  }
  function collectOrderTargetFacts(s,operation,level,confidence){
    const registry=ensureOrderSystems(s).namedAdventurers,root=ensureIntelligenceSystems(s),facts=[],target=String(operation.targetId||"").toLowerCase(),targetName=String(operation.targetName||"").toLowerCase();
    const add=(key,value)=>facts.push({key,value:String(value),source:operation.partyName,turn:s.meta?.turn||1,confidence,verified:false});
    if(operation.targetType==="prisoner"||operation.targetType==="missing_adventurer"){
      const prisoner=(s.prisoners||[]).find(p=>p.id===operation.targetId||p.capturedFromId===operation.targetId)||(s.prisonerHistory||[]).find(p=>p.id===operation.targetId||p.capturedFromId===operation.targetId);
      if(prisoner){const discovery=recordPrisonerIntelDiscovery(s,prisoner,operation.countryId),fate=discovery?.status||prisoner.actualStatus||prisoner.status||"unknown";add("missing_adventurer_identity",prisoner.name||operation.targetName);add("prisoner_current_status",["held","prisoner"].includes(fate)?"Alive · held in the dungeon":fate.replace(/_/g," "));if(level>=3&&prisoner.cellId){const cell=prisonCellRooms(s).find(room=>room.id===prisoner.cellId);if(cell)add("prisoner_location",cell.name+" · "+cell.x+","+cell.y);}}
      else add("missing_adventurer_status","The party could not confirm the adventurer's fate.");
    }else if(operation.targetType==="country"){
      const country=registry.countries[operation.targetId]||Object.values(registry.countries).find(item=>String(item.name||"").toLowerCase()===target||String(item.name||"").toLowerCase()===targetName);
      if(country){add("country_identity",country.name||country.id);if(level>=2)add("adventurer_population",Math.max(0,Number(country.currentPopulation)||0).toLocaleString()+" adventurers in the national pool");if(level>=3)add("field_roster",(country.partyIds||[]).length+" active parties identified");if(level>=4){const head=registry.governmentHeads?.[country.governmentHeadId];if(head)add("government_head",head.name+" · "+(head.overallRank||head.rank||"unknown")+" overall rank");}}
      else add("country_unconfirmed","The party reached the reported region but could not identify a matching country record.");
    }else if(operation.targetType==="party"){
      const party=registry.parties[operation.targetId]||Object.values(registry.parties).find(item=>String(item.name||"").toLowerCase()===target||String(item.name||"").toLowerCase()===targetName);
      if(party){add("party_identity",party.name);if(level>=2)add("party_size",(party.memberIds||[]).length+" members");if(level>=3){const leader=registry.adventurers[party.leaderId];if(leader)add("party_leader",leader.name+" · "+(leader.className||"unknown class"));add("party_estimate","Observed rank "+partyOverallRank(s,party.id)+" · guild "+(party.guildName||"independent"));}if(level>=4){const members=(party.memberIds||[]).map(id=>registry.adventurers[id]).filter(Boolean).slice(0,10);add("party_members",members.map(member=>member.name+" · "+(member.className||"unknown class")+" · "+(member.classRank||"F")+":"+Math.max(1,Number(member.level)||1)).join("; "));}}
      else add("party_unconfirmed","The party identity could not be confirmed.");
    }else if(operation.targetType==="guild"){
      const guild=root.order.guilds[operation.targetId]||Object.values(root.order.guilds).find(item=>String(item.name||"").toLowerCase()===target||String(item.name||"").toLowerCase()===targetName);
      if(guild){const parties=Object.values(registry.parties).filter(p=>p.guildId===guild.id);add("guild_identity",guild.name);if(level>=2)add("guild_presence",parties.length+" affiliated adventurer parties identified");if(level>=3)add("guild_party_list",parties.slice(0,8).map(p=>p.name+" ("+partyOverallRank(s,p.id)+")").join("; ")||"No affiliated parties observed");}
      else add("guild_unconfirmed","The party could not confirm a guild matching the reported identity.");
    }else if(operation.targetType==="dungeon"){
      const country=registry.countries[operation.countryId],dungeon=ensureOrderSystems(s).dungeons[operation.targetId];
      add("dungeon_approach","The party surveyed the dungeon approach and surrounding route. This non-entry mission did not map interior rooms.");
      if(dungeon&&Array.isArray(dungeon.knownFacts)&&dungeon.knownFacts.length&&level>=2)add("previous_reports","The country already held "+dungeon.knownFacts.length+" prior dungeon report fact(s); this expedition did not independently verify every item.");
      if(country&&level>=4)add("home_country",country.name);
    }else{
      add("route_survey","The party surveyed the assigned route; no specific registry subject was positively identified.");
    }
    return facts;
  }
  function finishAdventurerIntelOperation(s,operation){
    const root=ensureIntelligenceSystems(s),registry=ensureOrderSystems(s).namedAdventurers,party=registry.parties[operation.partyId],knowledge=partyKnowledgeIndex(s,party),confidence=clamp(45+knowledge*5+Math.min(10,operation.durationDays),40,90),level=Math.min(5,1+Math.floor(knowledge/2)+Math.floor(operation.durationDays/5));
    const facts=collectOrderTargetFacts(s,operation,level,confidence);
    if(party){party.status="active";delete party.intelMissionId;party.lastIntelMissionTurn=s.meta.turn;}
    for(const id of operation.memberIds||[]){const member=registry.adventurers[id];if(member)member.availableForAdventure=true;}
    const report={type:operation.source==="guild_guest"?"guild_guest_exploration":"dungeon_exploration",title:operation.targetName+" exploration report",summary:operation.partyName+" returned after "+operation.durationDays+" days. The party submitted "+facts.length+" confidence-rated field observation(s); unexplored interior details remain unknown.",source:operation.partyName,sourceType:operation.source==="guild_guest"?"guild guest":"adventurer party",confidence,verified:false,intelligenceLevel:level,targetType:operation.targetType,targetId:operation.targetId,partyId:operation.partyId,guildId:operation.guildId||null,facts,staleAfterTurns:Math.max(12,operation.durationDays*9)};
    const dossierOwner=ensureOrderIntelCountry(s,operation.countryId),dossierType=operation.targetType==="dungeon"?"dungeons":operation.targetType==="party"?"parties":operation.targetType==="guild"?"guilds":["prisoner","missing_adventurer"].includes(operation.targetType)?"prisoners":"countries";
    dossierOwner.dossiers[dossierType]=dossierOwner.dossiers[dossierType]||{};
    dossierOwner.dossiers[dossierType][operation.targetId]=dossierOwner.dossiers[dossierType][operation.targetId]||{id:operation.targetId,name:operation.targetName,level:0,facts:[]};
    const dossier=dossierOwner.dossiers[dossierType][operation.targetId];dossier.level=Math.min(5,Math.max(Number(dossier.level)||0,level));dossier.confidence=confidence;dossier.lastUpdatedTurn=s.meta.turn;dossier.facts.push(...facts);if(dossier.facts.length>30)dossier.facts.splice(0,dossier.facts.length-30);
    addOrderIntelReport(s,operation.countryId,report);
    if(operation.source==="guild_guest"){const guild=root.order.guilds[operation.guildId];if(guild)addBoundedIntelReport(guild.reports,clone(report));}
    const found=reportHiddenSignalsForOperation(s,operation,"order",operation.countryId);
    operation.discoveredSignals=found.length;operation.status="returned";operation.completedTurn=s.meta.turn;operation.actualConfidence=confidence;operation.intelligenceLevel=level;operation.reportId=report.id;
    addEvent(s,"intelligence",party?.name+" returned with "+facts.length+" field observation(s), "+confidence+"% confidence"+(found.length?" and "+found.length+" world-event warning(s)":"")+".",{knowledgeOwner:"order",countryId:operation.countryId,guildId:operation.guildId||null,reportId:report.id});
    return report;
  }
  function startGuildGuestExplore(s,options={}){return startAdventurerIntelOperation(s,{...options,source:"guild_guest",objective:"exploration",targetType:options.targetType||"dungeon"});}

  function startOrderExplorationRaid(s,options={}){
    const root=ensureIntelligenceSystems(s),registry=ensureOrderSystems(s).namedAdventurers,countryId=String(options.countryId||"").trim(),country=registry.countries[countryId];
    if(!country)throw new Error("Choose a country with a persistent adventurer roster.");
    const activeTruce=(s.world?.prisonerTruces||[]).find(truce=>truce.status==="active"&&truce.countryId===countryId&&(Number(s.meta?.day)||1)<Number(truce.expiresDay));
    if(activeTruce)throw new Error("A ten-day prisoner truce with "+country.name+" prevents this country from sending another raid.");
    if(!isOrderRaidingAllowed(s))throw new Error("ORDER has not yet organized a coordinated dungeon expedition.");
    const source=options.source==="guild_guest"?"guild_guest":"country",guildId=String(options.guildId||"").trim(),guild=source==="guild_guest"?root.order.guilds[guildId]:null;
    if(source==="guild_guest"&&!guild)throw new Error("Guild guest exploration requires a registered guild.");
    const selectedPartyId=String(options.partyId||"").trim();
    const eligibleParties=(country.partyIds||[]).map(id=>registry.parties[id]).filter(p=>p&&p.status==="active"&&!p.intelMissionId&&(!selectedPartyId||p.id===selectedPartyId)&&(source!=="guild_guest"||p.guildId===guildId));
    if(source==="guild_guest"&&!selectedPartyId)throw new Error("Choose a specific party affiliated with the guest guild.");
    if(selectedPartyId&&!eligibleParties.some(p=>p.id===selectedPartyId))throw new Error(source==="guild_guest"?"That party is not available for this guild guest expedition.":"That party is not available for an ORDER raid.");
    const available=eligibleParties.flatMap(p=>(p.memberIds||[]).map(id=>registry.adventurers[id]).filter(member=>member&&member.status==="active"&&member.availableForAdventure!==false));
    const rank=String(options.dungeonRank||"E").toUpperCase(),selection=evaluateOrderRaidSelection(s,{orderRaid:true,dungeonRank:rank,availableAdventurers:available,distance:options.distance,partySize:options.partySize,objective:"exploration",specialConditions:options.specialConditions});
    if(!selection.allowed)throw new Error(selection.openingReason||selection.quota.reason+(selection.distance.allowed?"":" The dungeon is outside the permitted travel range."));
    const roster=selection.roster.map(member=>clone(member)),raidPartyIds=[...new Set(roster.map(member=>member.partyId).filter(Boolean))],cost=Math.max(0,Math.floor(Number(options.costZenny)||40+roster.length*3));
    let wallet;
    if(source==="guild_guest")wallet=guild;
    else{initializeCountryIntelTreasury(country);wallet=country;}
    const funds=Number(source==="guild_guest"?wallet.treasury:wallet.intelTreasury)||0;
    if(funds<cost)throw new Error("The "+(source==="guild_guest"?"guild":"country")+" treasury cannot afford this exploration raid. "+cost+" Zenny is required.");
    const operationId=uid(source==="guild_guest"?"guild-exploration-raid":"order-exploration-raid");
    wallet[source==="guild_guest"?"treasury":"intelTreasury"]-=cost;
    for(const partyId of raidPartyIds){
      const party=registry.parties[partyId];
      if(!party||party.status!=="active"||party.intelMissionId)throw new Error("A selected party became unavailable before dispatch.");
      party.status="on_raid";party.raidMissionId=operationId;
      for(const id of party.memberIds||[]){const member=registry.adventurers[id];if(member)member.availableForAdventure=false;}
    }
    try{
      startCombat(s,source==="guild_guest"?"Guild Guest Exploration":"ORDER Exploration Raid",{orderRaid:true,objective:"exploration",dungeonRank:rank,distance:options.distance,partySize:roster.length,adventurers:roster,availableAdventurers:roster,countryId,country:country.name,raidPartyIds,raidMissionId:operationId,missionSource:source,guildId:source==="guild_guest"?guildId:null,orderRaidCostZenny:cost});
      s.combat.partyState.raidPartyIds=raidPartyIds;s.combat.partyState.raidMissionId=operationId;s.combat.partyState.orderRaidCostZenny=cost;s.combat.partyState.missionSource=source;s.combat.partyState.guildId=source==="guild_guest"?guildId:null;
      addEvent(s,"intelligence",raidPartyIds.length+" adventurer party/parties entered the dungeon to explore. "+cost+" Zenny was committed from the "+(source==="guild_guest"?"guild "+guild.name:"treasury of "+country.name)+".",{knowledgeOwner:"order",countryId,partyIds:raidPartyIds,guildId:source==="guild_guest"?guildId:null});
      return clone(s.combat);
    }catch(error){
      wallet[source==="guild_guest"?"treasury":"intelTreasury"]+=cost;
      for(const partyId of raidPartyIds){const party=registry.parties[partyId];if(party?.raidMissionId===operationId){party.status="active";delete party.raidMissionId;for(const id of party.memberIds||[]){const member=registry.adventurers[id];if(member)member.availableForAdventure=true;}}}
      throw error;
    }
  }
  function startGuildGuestExplorationRaid(s,options={}){
    return startOrderExplorationRaid(s,{...options,source:"guild_guest"});
  }
  function tickIntelOperations(s){
    const root=ensureIntelligenceSystems(s),turn=Number(s.meta?.turn)||1,completed=[];
    for(const operation of Object.values(root.operations)){
      if(operation.status!=="active"||turn<Number(operation.dueTurn||Infinity))continue;
      if(operation.owner==="demonLord"){finishDemonLordIntelOperation(s,operation);completed.push(operation.id);}
      else if(operation.owner==="order"){finishAdventurerIntelOperation(s,operation);completed.push(operation.id);}
    }
    return {completed};
  }
  function addHiddenWorldEventSignal(s,event={}){
    const root=ensureIntelligenceSystems(s),id=String(event.id||uid("world-signal"));
    if(root.hiddenSignals.some(signal=>signal.id===id))throw new Error("That hidden world-event signal already exists.");
    const signal={id,targetType:event.targetType||"world",targetId:event.targetId||null,regionId:event.regionId||null,startsOnDay:Math.max(0,Math.floor(Number(event.startsOnDay)||0)),durationDays:Math.max(1,Math.floor(Number(event.durationDays)||1)),clue:String(event.clue||"A change in the world's conditions may be approaching."),publicTitle:event.publicTitle||"Unusual world conditions reported",createdTurn:s.meta?.turn||1,discoveredTurn:null};
    root.hiddenSignals.push(signal);return {id,stored:true,hidden:true};
  }
  function shareDemonLordKnowledge(s,loreId,options={}){
    const codex=demonLordKnowledgeCodex(s),fact=codex.lore.find(item=>item.id===String(loreId)),countryId=String(options.countryId||"").trim();
    if(!fact)throw new Error("That piece of world knowledge has not been unlocked.");
    if(!countryId)throw new Error("Choose a country to receive the message.");
    const rumor={type:"unverified_claim",title:"A message from a Demon Lord",summary:"A Demon Lord claims: \""+fact.title+"\". "+fact.text,source:"Demon Lord testimony",sourceType:"deliberately shared claim",claimId:fact.id,confidence:clamp(Math.floor(Number(options.confidence)||25),5,55),verified:false,turn:s.meta?.turn||1,day:s.meta?.day||1,staleAfterTurns:60};
    addOrderIntelReport(s,countryId,rumor);addEvent(s,"intelligence","A piece of Demon Lord knowledge was deliberately shared with a human country as an unverified claim.",{knowledgeOwner:"demonLord",countryId,claimId:fact.id});
    return clone(rumor);
  }
  function recordDungeonExplorationIntel(s,options={}){
    const root=ensureIntelligenceSystems(s),b=options.battle||s.combat,partyState=b?.partyState||{},registry=ensureOrderSystems(s).namedAdventurers;
    const surviving=(b?.enemies||[]).filter(member=>["active","escaped"].includes(member.status)&&registry.adventurers?.[member.id]);
    if(!surviving.length)return null;
    const partyId=surviving.find(member=>member.partyId)?.partyId||options.partyId||null,party=partyId?registry.parties[partyId]:null;
    const countryId=String(options.countryId||surviving[0].countryId||party?.countryId||"").trim();if(!countryId)return null;
    const dungeonId=String(partyState.dungeonId||options.dungeonId||"unknown-dungeon"),floorId=b.floorId||"floor-1",floorState=(s.dungeon?.floors||[]).find(f=>f.id===floorId);
    const visited=new Set((partyState.visited||[]).map(tile=>typeof tile==="string"?tile:(tile.x+","+tile.y))),totalTiles=Math.max(1,(floorState?.width||10)*(floorState?.height||10));
    const discoveries=new Set(partyState.discoveries||[]),attempted=new Set(partyState.trapsAttempted||[]),triggered=new Set(partyState.trapsTriggered||[]);
    const knownTrapReports=Array.isArray(partyState.knownTraps)?partyState.knownTraps:[],knownEnemyReports=Array.isArray(partyState.knownEnemies)?partyState.knownEnemies:[];
    const knownTrapIds=new Set([...attempted,...knownTrapReports.map(item=>item.id).filter(Boolean)]);
    const knownEnemyIds=new Set(knownEnemyReports.map(item=>item.targetId||item.id).filter(Boolean));
    const hiddenRoomIds=new Set((partyState.knownHiddenRooms||[]).map(item=>item.id).filter(Boolean));
    const observedRooms=(s.dungeon?.rooms||[]).filter(room=>{
      if(room.floorId!==floorId)return false;
      const id=String(room.id||""),key=room.x+","+room.y,hidden=room.hidden===true||room.isHidden===true||room.secret===true||room.concealed===true||/secret_room|hidden_room/.test(String(room.template||""))||room.template==="secret_loot";
      if(hidden)return discoveries.has(id)||hiddenRoomIds.has(id);
      if(/^trap_/.test(String(room.template||"")))return knownTrapIds.has(id);
      return visited.has(key)||discoveries.has(id);
    });
    const memberKnowledge=party?partyKnowledgeIndex(s,party):0,coverage=clamp(visited.size/totalTiles,0,1),confidence=clamp(40+memberKnowledge*5+Math.round(coverage*20)+Math.min(10,surviving.length*2),35,95);
    const facts=[{key:"floor_coverage",value:"Explored "+visited.size+" of "+totalTiles+" visible floor tiles ("+Math.round(coverage*100)+"%).",turn:s.meta.turn,confidence,verified:false}];
    const roomFacts=observedRooms.filter(room=>!/^trap_/.test(String(room.template||""))).slice(0,30).map(room=>({name:room.name||room.template||"Unknown room",x:Number(room.x)+1,y:Number(room.y)+1,template:room.template||"unknown"}));
    if(roomFacts.length)facts.push({key:"room_observations",value:roomFacts.map(room=>room.name+" at ("+room.x+", "+room.y+")").join("; "),observations:roomFacts,turn:s.meta.turn,confidence,verified:false});
    const trapFacts=observedRooms.filter(room=>/^trap_/.test(String(room.template||""))).map(room=>({id:room.id,name:room.name||room.template,template:room.template,attempted:attempted.has(room.id),triggered:triggered.has(room.id)}));
    if(trapFacts.length)facts.push({key:"trap_observations",value:trapFacts.map(trap=>trap.name+" ("+(trap.triggered?"triggered":trap.attempted?"avoided":"spotted")+")").join("; "),observations:trapFacts,turn:s.meta.turn,confidence:clamp(confidence+5,0,98),verified:false});
    const visitedUnits=(s.units||[]).filter(unit=>{
      if(!unit?.position||unit.floorId!==floorId||!visited.has(unit.position.x+","+unit.position.y)||["dead","captured"].includes(unit.status))return false;
      const hidden=stealthEffectiveTier(unit)>0&&!knownEnemyIds.has(unit.id);
      return !hidden;
    });
    const monsterFacts=[...new Map(visitedUnits.map(unit=>[String(unit.unitKey||unit.race||unit.name||unit.id),unit])).values()].slice(0,20).map(unit=>({name:unit.name||unit.unitKey||unit.race||"Unknown monster",race:unit.race||null,rank:unit.rank||null,observedStatus:unit.status||"observed"}));
    if(monsterFacts.length)facts.push({key:"monster_sightings",value:monsterFacts.map(unit=>unit.name+(unit.rank?" · "+unit.rank+" rank":"")).join("; "),observations:monsterFacts,turn:s.meta.turn,confidence,verified:false});
    const lootFacts=(partyState.knownLoot||[]).filter(item=>item&&item.id).slice(0,20).map(item=>({name:item.name||"Loot site",x:item.x+1,y:item.y+1,template:item.template||"unknown"}));
    if(lootFacts.length)facts.push({key:"loot_sightings",value:lootFacts.map(item=>item.name+" at ("+item.x+", "+item.y+")").join("; "),observations:lootFacts,turn:s.meta.turn,confidence,verified:false});
    if(!roomFacts.length&&!trapFacts.length&&!monsterFacts.length&&!lootFacts.length)facts.push({key:"limited_observation",value:"The surviving party returned, but its recorded observations do not identify specific rooms, traps, monsters, or loot.",turn:s.meta.turn,confidence:Math.min(confidence,60),verified:false});
    const owner=ensureOrderIntelCountry(s,countryId),dossier=owner.dossiers.dungeons[dungeonId]||(owner.dossiers.dungeons[dungeonId]={id:dungeonId,name:dungeonId,level:0,facts:[]});
    dossier.level=Math.min(5,Math.max(Number(dossier.level)||0,1+Math.floor(memberKnowledge/2)+Math.floor(coverage*2)));dossier.confidence=confidence;dossier.lastUpdatedTurn=s.meta.turn;dossier.facts.push(...facts);if(dossier.facts.length>30)dossier.facts.splice(0,dossier.facts.length-30);
    const report=addOrderIntelReport(s,countryId,{type:"dungeon_exploration",title:dungeonId+" floor survey",summary:(party?.name||"An adventurer party")+" returned from an exploration raid with observations from "+visited.size+" floor tiles and "+observedRooms.length+" recorded room feature(s).",source:party?.name||"Adventurer party",sourceType:"returning raid party",confidence,verified:false,targetType:"dungeon",targetId:dungeonId,partyId,guildId:party?.guildId||null,objective:"exploration",facts,staleAfterTurns:36});
    if(party){party.intelligenceReports=Array.isArray(party.intelligenceReports)?party.intelligenceReports:[];party.intelligenceReports.unshift(report.id);if(party.intelligenceReports.length>20)party.intelligenceReports.length=20;}
    const central=ensureOrderSystems(s).dungeons[dungeonId]||(ensureOrderSystems(s).dungeons[dungeonId]={estimatedRank:"E",intelligence:0,knownFacts:[],lastUpdatedTurn:s.meta.turn});
    central.countryReports=central.countryReports||{};central.countryReports[countryId]={reportId:report.id,confidence,turn:s.meta.turn,coverage,observedRoomCount:observedRooms.length};
    if(party?.guildId){const guild=root.order.guilds[party.guildId];if(guild)addBoundedIntelReport(guild.reports,clone(report));}
    return report;
  }
  function recordCombatKnowledgeDiscoveries(s,b=s.combat){
    if(!b)return {demonLord:0,order:0};
    const root=ensureIntelligenceSystems(s),registry=ensureOrderSystems(s).namedAdventurers;let demonLord=0,order=0;
    const observedHumans=(b.enemies||[]).filter(e=>e.isAdventurer||registry.adventurers?.[e.id]);
    for(const enemy of observedHumans){
      const role=String(enemy.className||enemy.role||"Unknown");
      if(!root.demonLord.codex.bestiary.some(item=>item.id==="human:"+role.toLowerCase())){
        root.demonLord.codex.bestiary.push({id:"human:"+role.toLowerCase(),kind:"human_adventurer",name:role,firstSeenTurn:s.meta.turn,source:"Direct combat observation",detail:"This adventurer role has been encountered. Its detailed abilities and counters remain unverified."});demonLord++;
      }
    }
    const surviving=(b.enemies||[]).filter(e=>registry.adventurers?.[e.id]),countryId=String(surviving[0]?.countryId||registry.parties[surviving[0]?.partyId]?.countryId||"");
    if(countryId){
      const owner=ensureOrderIntelCountry(s,countryId),seen=new Set();
      for(const unit of s.units||[]){
        if(!unit||["dead","defeated","captured"].includes(unit.status))continue;
        if(unit.lastDamagedTurn===undefined&&!(b.log||[]).some(line=>String(line).includes(unit.name)))continue;
        const id=String(unit.unitKey||unit.race||unit.name||"unknown");
        if(seen.has(id)||owner.codex.bestiary.some(item=>item.id===id))continue;
        seen.add(id);owner.codex.bestiary.push({id,kind:"monster_sighting",name:unit.name||id,firstSeenTurn:s.meta.turn,source:"Direct dungeon encounter",detail:"This monster type has been encountered; reported behaviour is limited to observed actions."});
        if(owner.codex.bestiary.length>100)owner.codex.bestiary.shift();order++;
      }
    }
    return {demonLord,order};
  }
  function isOrderRaidingAllowed(s){return Number(s?.meta?.day||1)>=31;}

  function startOrderVengeance(s,options={}) {
    const o=ensureOrderSystems(s);if(o.vengeance?.active)throw new Error("A Vengeance operation is already active.");
    const ledger=Array.isArray(s.world.territoryLedger)?s.world.territoryLedger:[];
    const owned=[...(s.player?.territory?[s.player.territory]:[]),...ledger.filter(t=>t.owner==="player"||t.faction==="Chaos"||t.demonLordOwned)].filter(t=>t.country);
    const counts={};for(const territory of owned)counts[territory.country]=(counts[territory.country]||0)+1;
    const host=Object.entries(counts).sort((a,b)=>b[1]-a[1]||a[0].localeCompare(b[0]))[0]?.[0];
    if(!host)throw new Error("The Demon Lord has no country territory from which to assign a Vengeance host.");
    const candidates=Object.values(o.countries).filter(c=>c.name!==host&&orderCountriesFriendly(s,c.name,host)&&canAdventurersEnterCountry(s,c.name,host)).map(c=>c.name).sort();
    const unique=[host];for(const candidate of candidates){if(unique.every(existing=>orderCountriesFriendly(s,candidate,existing)))unique.push(candidate);}
    const localRadius=o.config.localRadiusBase+o.config.localRadiusPerCountry*Math.max(0,unique.length-1);
    const campaign={id:uid("vengeance"),active:true,startedTurn:s.meta.turn,hostCountry:host,participants:unique.map(country=>{const pool=orderCountry(s,country).adventurers;return {country,status:"committed",initialAdventurers:Number(pool.total)||0,initialLocalAdventurers:Number(pool.localTotal??pool.total)||0,initialHighRank:(Number(pool.byRank?.A)||0)+(Number(pool.byRank?.S)||0),losses:{dead:0,permanentlyInjured:0,captured:0,missing:0},reinforcementDelay:0};}),localRadius,maximumDistance:localRadius*o.config.maximumDistanceMultiplier,losses:{dead:0,permanentlyInjured:0,captured:0,missing:0},history:[],withdrawalReason:null,thresholds:{...o.config.thresholds,...clone(options.thresholds||{})}};
    o.vengeance=campaign;o.lastVengeanceFailed=false;
    addEvent(s,"vengeance","ORDER began a multinational Vengeance operation. "+host+" is the fixed host country.",{campaignId:campaign.id,hostCountry:host,participants:unique,localRadius});
    return clone(campaign);
  }
  function recordVengeanceLoss(s,country,kind,rank="E",count=1) {
    const o=ensureOrderSystems(s),v=o.vengeance;if(!v?.active)return null;
    if(!["dead","permanentlyInjured","captured","missing"].includes(kind))throw new Error("Invalid Vengeance loss category.");
    const n=Math.max(1,Math.floor(Number(count)||1)),participant=v.participants.find(p=>p.country===country);
    if(!participant)throw new Error("That country is not participating in this Vengeance operation.");
    participant.losses[kind]+=n;v.losses[kind]+=n;
    const rankKey=String(rank).toUpperCase();const national=orderCountry(s,country).adventurers;national.total=Math.max(0,(Number(national.total)||0)-n);national.byRank[rankKey]=Math.max(0,(Number(national.byRank?.[rankKey])||0)-n);national.localTotal=Math.max(0,(Number(national.localTotal??national.total)||0)-n);national.localByRank[rankKey]=Math.max(0,(Number(national.localByRank?.[rankKey])||0)-n);if(kind==="permanentlyInjured")national.permanentlyInjured=(Number(national.permanentlyInjured)||0)+n;if(kind==="captured")national.captured=(Number(national.captured)||0)+n;if(kind==="missing")national.missing=(Number(national.missing)||0)+n;
    participant.losses.total=(participant.losses.total||0)+n;v.losses.total=(v.losses.total||0)+n;
    if(ORDER_RANK_SCORE[rankKey]>=ORDER_RANK_SCORE.A){participant.losses.highRank=(participant.losses.highRank||0)+n;v.losses.highRank=(v.losses.highRank||0)+n;}
    v.history.unshift({turn:s.meta.turn,country,kind,rank:rankKey,count:n});return clone(v);
  }
  function withdrawVengeanceCountry(s,country,reason="Excessive national losses") {
    const o=ensureOrderSystems(s),v=o.vengeance;if(!v?.active)throw new Error("No active Vengeance operation.");
    const p=v.participants.find(x=>x.country===country);if(!p||p.status!=="committed")throw new Error("That country is not an active participant.");
    p.status="withdrawn";p.withdrawalReason=reason;
    if(country===v.hostCountry){v.active=false;v.endedTurn=s.meta.turn;v.endReason="The host country withdrew: "+reason;o.lastVengeanceFailed=true;s.meta.lastVengeanceFailed=true;o.vengeance=null;addEvent(s,"vengeance","Vengeance ended because its host country withdrew.",{country,reason});return {ended:true,hostWithdrawn:true};}
    addEvent(s,"vengeance",country+" withdrew from the multinational Vengeance operation.",{country,reason});
    return {ended:false,hostWithdrawn:false};
  }
  function evaluateVengeanceSustainability(s) {
    const o=ensureOrderSystems(s),v=o.vengeance;if(!v?.active)return {active:false,sustainable:false};
    const committed=v.participants.filter(p=>p.status==="committed");
    const total=committed.reduce((n,p)=>n+(Number(orderCountry(s,p.country).adventurers.total)||0),0);
    const initial=v.participants.reduce((n,p)=>n+(Number(p.initialAdventurers)||0),0);
    const highInitial=v.participants.reduce((n,p)=>n+(Number(p.initialHighRank)||0),0);
    const highLoss=Number(v.losses.highRank)||0,allLoss=Number(v.losses.total)||0;
    for(const participant of committed){
      if(participant.reinforcementDelay>=v.thresholds.localReplacementDelay){withdrawVengeanceCountry(s,participant.country,"Local adventurer reserves could not be replenished in time.");if(!ensureOrderSystems(s).vengeance?.active)return {active:false,sustainable:false,reason:"The host country withdrew or the campaign ended after local reinforcement failure."};continue;}
      const nationalLoss=Number(participant.losses.total)||0,nationalHighLoss=Number(participant.losses.highRank)||0;
      const nationalExceeded=participant.initialAdventurers>0&&nationalLoss/participant.initialAdventurers>=v.thresholds.nationalLossFraction;
      const eliteExceeded=participant.initialHighRank>0&&nationalHighLoss/participant.initialHighRank>=v.thresholds.nationalHighRankLossFraction;
      if(nationalExceeded||eliteExceeded){withdrawVengeanceCountry(s,participant.country,nationalExceeded?"National adventurer losses exceeded the withdrawal threshold.":"National A- and S-rank losses exceeded the withdrawal threshold.");if(!ensureOrderSystems(s).vengeance?.active)return {active:false,sustainable:false,reason:"The host country withdrew or the campaign ended after national losses."};}
    }
    const tooManyGlobal=initial>0&&allLoss/initial>=v.thresholds.globalLossFraction;
    const tooManyElite=highInitial>0&&highLoss/highInitial>=v.thresholds.highRankLossFraction;
    const delayed=committed.length>0&&committed.every(p=>p.reinforcementDelay>=v.thresholds.localReplacementDelay);
    const host=v.participants.find(p=>p.country===v.hostCountry);
    if(!host||host.status!=="committed"){v.active=false;v.endReason="Host country withdrew";o.lastVengeanceFailed=true;s.meta.lastVengeanceFailed=true;o.vengeance=null;return {active:false,sustainable:false,reason:v.endReason};}
    if(tooManyGlobal||tooManyElite||delayed||!committed.length){const reason=tooManyGlobal?"Cumulative national adventurer losses exceeded the operation threshold.":tooManyElite?"Too many A- and S-rank adventurers were lost.":delayed?"Local reinforcement delays made the operation unsustainable.":"No participating countries remain.";
      v.active=false;v.endedTurn=s.meta.turn;v.endReason=reason;o.lastVengeanceFailed=true;o.vengeance=null;addEvent(s,"vengeance","ORDER called off Vengeance: "+reason);return {active:false,sustainable:false,reason};}
    return {active:true,sustainable:true,remainingAdventurers:total,losses:clone(v.losses)};
  }
  function setVengeanceReinforcementDelay(s,country,turns) {
    const v=ensureOrderSystems(s).vengeance;if(!v?.active)throw new Error("No active Vengeance operation.");
    const p=v.participants.find(x=>x.country===country);if(!p||p.status!=="committed")throw new Error("Country is not an active participant.");
    p.reinforcementDelay=Math.max(0,Math.floor(Number(turns)||0));return p.reinforcementDelay;
  }
  function endOrderVengeance(s,failed=false,reason="Operation concluded") {
    const o=ensureOrderSystems(s),v=o.vengeance;if(!v?.active)throw new Error("No active Vengeance operation.");
    v.active=false;v.endedTurn=s.meta.turn;v.endReason=reason;o.lastVengeanceFailed=!!failed;s.meta.lastVengeanceFailed=!!failed;o.lastVengeanceSummary=clone(v);o.vengeance=null;
    addEvent(s,"vengeance","Vengeance operation ended: "+reason,{failed:!!failed,hostCountry:v.hostCountry,participants:v.participants.map(p=>p.country)});
    return {failed:!!failed,hostCountry:v.hostCountry,reason};
  }
  function orderSnipeRoster(roster,maximumSize) {
    const groups=new Map();
    for(const member of roster||[]){
      const rank=normalizedAdventurerRank(member?.overallRank||member?.rank||"F");
      if(ORDER_RANK_SCORE[rank]===undefined||["government","captured","dead","defeated","downed","retired","missing"].includes(String(member.status||"active"))||member.availableForAdventure===false)continue;
      const key=member.partyId||"legacy-snipe-roster";
      if(!groups.has(key))groups.set(key,[]);
      groups.get(key).push(member);
    }
    const eligible=[...groups.values()].filter(members=>members.length>=2&&(
      members.some(member=>adventurerRankIndex(member.overallRank||member.rank)>=6)||
      members.some(member=>String(member.overallRank||member.rank||"F").toUpperCase()==="A"&&["healer","support"].includes(String(member.role||member.className||"").toLowerCase()))
    ));
    eligible.sort((a,b)=>{
      const rankOf=members=>Math.max(...members.map(member=>ORDER_RANK_SCORE[normalizedAdventurerRank(member.overallRank||member.rank||"F")]||0));
      return rankOf(b)-rankOf(a);
    });
    const selected=[],limit=Math.max(0,Math.floor(maximumSize));
    for(const members of eligible)if(selected.length+members.length<=limit)selected.push(...members);
    return selected;
  }

  const ORDER_RAID_QUOTA=Object.freeze({F:2,E:4,D:8,C:16,B:24,A:32});
  const ORDER_RAID_RANK_POINTS=Object.freeze({F:.5,E:1,D:2,C:4,B:8,A:16,S:32});
  function evaluateOrderRaidQuota(dungeonRank,availableAdventurers=[],options={}) {
    const rank=String(dungeonRank||"E").toUpperCase();
    if(!["F","E","D","C","B","A","S"].includes(rank))throw new Error("Invalid ORDER dungeon rank.");
    const threshold=ORDER_RAID_QUOTA[rank];
    const eligible=(availableAdventurers||[]).filter(u=>u&&!["government","captured","dead","defeated","downed","retired","missing"].includes(String(u.status||"active"))&&u.availableForAdventure!==false&&["F","E","D","C","B","A","S","S+","SS","SSR"].includes(String(u.overallRank||u.rank||"F").toUpperCase()));
    const normalizedRank=u=>normalizedAdventurerRank(u?.overallRank||u?.rank||"F");
    const groups=new Map();
    for(const member of eligible){const key=member.partyId||"unassigned";if(!groups.has(key))groups.set(key,[]);groups.get(key).push(member);}
    const groupRanks=[...groups.values()].map(members=>members.reduce((best,u)=>adventurerRankIndex(normalizedRank(u))>adventurerRankIndex(best)?normalizedRank(u):best,"F"));
    const actualPartyRank=String(options.partyRank||groupRanks.sort((a,b)=>adventurerRankIndex(b)-adventurerRankIndex(a))[0]||"F").toUpperCase();
    const allGroupsS=groupRanks.length>0&&groupRanks.every(r=>adventurerRankIndex(r)>=6);
    if(rank==="S"&&((groups.size>1&&!allGroupsS)||(groups.size===1&&adventurerRankIndex(groupRanks[0])<6)||(!groups.size&&adventurerRankIndex(actualPartyRank)<6))){
      return {allowed:false,reason:"Only parties with an actual S overall rank may enter an S-rank dungeon.",dungeonRank:rank,partyRank:actualPartyRank,points:0,threshold:32,availableCount:eligible.length};
    }
    const points=eligible.reduce((n,u)=>n+(ORDER_RAID_RANK_POINTS[normalizedRank(u)]||0),0);
    const minimum=rank==="S"?32:threshold;
    const counts=Object.fromEntries(["F","E","D","C","B","A","S"].map(r=>[r,eligible.filter(u=>normalizedRank(u)===r).length]));
    return {allowed:points>=minimum,reason:points>=minimum?"Available local adventurers meet ORDER's authorization quota.":"Insufficient available local adventurer strength.",dungeonRank:rank,partyRank:actualPartyRank,points,threshold:minimum,availableCount:eligible.length,rankCounts:counts};
  }
  function orderRaidRoster(available,dungeonRank="E",maximum=100,threat=0) {
    const rank=String(dungeonRank||"E").toUpperCase(),target=ORDER_RANK_SCORE[rank]??1;
    const preferred=target+(Number(threat)>=80?1:0),groups=new Map();
    for(const member of available||[]){
      const memberRank=normalizedAdventurerRank(member?.overallRank||member?.rank||"F");
      if(!member||ORDER_RANK_SCORE[memberRank]===undefined||["government","captured","dead","defeated","downed","retired","missing"].includes(String(member.status||"active"))||member.availableForAdventure===false)continue;
      const key=member.partyId||"legacy-deployment";
      if(!groups.has(key))groups.set(key,[]);
      groups.get(key).push(member);
    }
    const parties=[...groups.entries()].map(([id,members])=>({
      id,members,rank:members.reduce((best,member)=>ORDER_RANK_SCORE[normalizedAdventurerRank(member.overallRank||member.rank||"F")]>ORDER_RANK_SCORE[best]?normalizedAdventurerRank(member.overallRank||member.rank||"F"):best,"F")
    })).filter(group=>group.members.length>=2&&group.members.length<=20);
    const candidates=rank==="S"?parties.filter(group=>group.rank==="S"):parties;
    candidates.sort((a,b)=>{
      const ar=ORDER_RANK_SCORE[a.rank],br=ORDER_RANK_SCORE[b.rank];
      return Math.abs(ar-preferred)-Math.abs(br-preferred)||br-ar||a.members.length-b.members.length;
    });
    const selected=[],limit=Math.max(0,Math.floor(maximum));
    for(const group of candidates)if(selected.length+group.members.length<=limit)selected.push(...group.members);
    return selected;
  }
  function evaluateOrderRaidSelection(s,options={}) {
    const rank=String(options.dungeonRank||"E").toUpperCase(),objective=options.objective||"dungeon_clear",available=Array.isArray(options.availableAdventurers)?options.availableAdventurers:[];
    const openingAllowed=!(options.orderRaid===true&&!isOrderRaidingAllowed(s));
    const distance=evaluateOrderRaidTravel(Number(options.distance)||0,rank,ensureOrderSystems(s).threat.value);
    const hasTwelve=(options.specialConditions||s.dungeon.conditions||[]).some(c=>c.key==="invader_limit_12");
    const maximum=hasTwelve?12:100,requested=Math.floor(Number(options.partySize)||maximum),partySize=clamp(requested,2,maximum);
    const snipe=objective==="dungeon_snipe";
    const roster=snipe?orderSnipeRoster(available,partySize):orderRaidRoster(available,rank,partySize,ensureOrderSystems(s).threat.value);
    const partyRank=roster.reduce((best,member)=>adventurerRankIndex(member?.overallRank||member?.rank)>adventurerRankIndex(best)?String(member.overallRank||member.rank):best,"F");
    const quota=evaluateOrderRaidQuota(rank,roster,{objective,partyRank});
    const threat=ensureOrderSystems(s).threat.value;
    const behavior={raidFrequencyMultiplier:1+threat/100,rankEscalationChance:threat*.0075,upperPartySizeBias:threat/100,specializedCounterTeamChance:clamp((threat-50)/50,0,1),renownedAdventurerChance:clamp((threat-60)/40,0,1)*.25};
    return {allowed:openingAllowed&&quota.allowed&&distance.allowed&&roster.length>=2,openingAllowed,openingReason:openingAllowed?null:"ORDER remains disorganized during the opening month; organized dungeon raids begin on day 31.",quota,distance,partySize:roster.length,maximumPartySize:maximum,roster,threat,behavior};
  }

  const PLAYSTYLE_GROUPS={formation:["frontline","midline","backline","flanker","backstab"],movement:["close_distance","maintain_distance","create_distance","split_from_stack","flank","backstab","pursue","disengage","return_to_formation","protect_position"],action_preferences:["attack","use_skill","use_spell","dodge","block","parry","counterattack","shove","charge","guard","intercept","retreat","recover"],target_preferences:["nearest_enemy","lowest_health","highest_threat","enemy_healer","enemy_mage","enemy_ranged","enemy_leader","enemy_support","isolated_enemy","attacking_ally","vulnerable_enemy"],survival:["risk_tolerance","self_preservation","ally_preservation","resource_conservation","critical_health_retreat","fight_to_death","protect_leader","protect_healer"],teamwork:["stay_with_stack","assist_ally","protect_allies","heal_ally","revive_ally","follow_leader","coordinate_attacks","surround_enemy","avoid_friendly_fire"],tactical:["stealth_preference","ambush_preference","enemy_formation_disruption","prisoner_protection_no_capture","prisoner_rescue","objective_priority","reinforcement_preference"]};
  const LEADERSHIP_KEYS=["raid_leadership","aggressiveness","caution","tactical_intelligence","recklessness","formation_adaptation","stealth_preference","ambush_preference","enemy_formation_disruption","prisoner_protection_no_capture","prisoner_rescue","objective_priority","reinforcement_preference"];
  const preferenceValue=(value,fallback=50)=>clamp(Number.isFinite(Number(value))?Number(value):fallback,0,100);
  function normalizePlaystyle(input={}){
    const source=input&&typeof input==="object"?input:{},leadership=source.leadership&&typeof source.leadership==="object"?source.leadership:{},partyLeadership=source.party_leadership&&typeof source.party_leadership==="object"?source.party_leadership:{};
    const out={};for(const [group,keys] of Object.entries(PLAYSTYLE_GROUPS)){const values=source[group]&&typeof source[group]==="object"?source[group]:{};out[group]=Object.fromEntries(keys.filter(key=>Object.prototype.hasOwnProperty.call(values,key)).map(key=>[key,preferenceValue(values[key])]));for(const key of keys)if(!(key in out[group]))out[group][key]=50;}
    out.skill_preferences=Object.fromEntries(Object.entries(source.skill_preferences||{}).map(([key,value])=>[key,preferenceValue(value)]));
    for(const key of LEADERSHIP_KEYS){const value=leadership[key]??source[key];if(value!==undefined)out[key]=preferenceValue(value);}
    out.party_leadership=Object.fromEntries(LEADERSHIP_KEYS.filter(key=>partyLeadership[key]!==undefined||leadership[key]!==undefined||source[key]!==undefined).map(key=>[key,preferenceValue(partyLeadership[key]??leadership[key]??source[key])]));
    return out;
  }
  function averagePlaystyleProfiles(classPersonality={},veterancyPersonality={}){
    const classProfile=normalizePlaystyle(classPersonality||{}),veterancyProfile=normalizePlaystyle(veterancyPersonality||{});
    const average=(left,right)=>clamp((preferenceValue(left,50)+preferenceValue(right,50))/2,0,100);
    const out={};
    for(const [group,keys] of Object.entries(PLAYSTYLE_GROUPS)){
      out[group]=Object.fromEntries(keys.map(key=>[key,average(classProfile[group]?.[key],veterancyProfile[group]?.[key])]));
    }
    const skillKeys=new Set([...Object.keys(classProfile.skill_preferences||{}),...Object.keys(veterancyProfile.skill_preferences||{})]);
    out.skill_preferences=Object.fromEntries([...skillKeys].sort().map(key=>[key,average(classProfile.skill_preferences?.[key],veterancyProfile.skill_preferences?.[key])]));
    out.party_leadership={};
    for(const key of LEADERSHIP_KEYS){
      const value=average(classProfile.party_leadership?.[key]??classProfile[key],veterancyProfile.party_leadership?.[key]??veterancyProfile[key]);
      out[key]=value;out.party_leadership[key]=value;
    }
    return out;
  }
  function resourceConservationScore(unit){
    if(!unit||unit.creatureSkillPools===true||unit.vassal===true||!!unit.vassalId||
      !(unit.isNamedAdventurer===true||unit.isAdventurer===true))return 0;
    const temperament=String(unit.resourcePersonality||"").toLowerCase();
    if(temperament==="explosive")return 0;
    if(temperament==="balanced")return 50;
    if(temperament==="reservist")return 100;
    // Resource management is adventurer-only and must not be learned through Veterancy.
    return preferenceValue(unit.classPersonality?.survival?.resource_conservation,50);
  }
  function attachClassPlaystyles(units,catalogue){
    const classes=Array.isArray(catalogue?.classes)?catalogue.classes:[],byName=new Map();
    for(const c of classes){for(const key of [c.class_name,c.className,c.name,c.id])if(key)byName.set(String(key).toLowerCase(),c);}
    for(const unit of units||[]){
      const classKey=unit.classProgression?.currentClassId||unit.className||unit.class_name||unit.classId||"";
      const match=byName.get(String(classKey).toLowerCase());
      if(match){
        unit.classPersonality=normalizePlaystyle(match.playstyle||match.ai_playstyle||{});
        const classPrefs=match.skill_preferences||match.skillPreferences||{};
        unit.classPersonality.skill_preferences={...classPrefs,...(unit.classPersonality.skill_preferences||{})};
      }else{
        unit.classPersonality=normalizePlaystyle(unit.classPersonality||unit.playstyle||{});
      }
      if(unit.isNamedAdventurer||unit.isAdventurer||unit.unitKey||unit.veterancyRecord)applyVeterancyState(unit);
      else unit.veterancyPersonality=normalizePlaystyle(unit.veterancyPersonality??unit.veterancy?.personality??{});
      unit.playstyle=averagePlaystyleProfiles(unit.classPersonality,unit.veterancyPersonality);
      assignPreferredWeaponLoadout(unit,unit.isNamedAdventurer===true||unit.isAdventurer===true);
    }
    return units;
  }

  const VETERANCY_HISTORY_LIMIT=60;
  const VETERANCY_SP_PER_STAR=5;
  // Initial balance defaults only; the design transcript defines ten stars and the
  // contribution types, but does not set numeric XP thresholds or award weights.
  const VETERANCY_XP_THRESHOLDS=Object.freeze([100,250,450,700,1000,1350,1750,2200,2700,3250]);
  const VETERANCY_CONTRIBUTION_XP=Object.freeze({
    battleParticipation:20,battleSurvival:10,battleVictory:10,kill:18,tanking:1.8,
    objective:12,allySaved:8,damage:2.5,healing:2.5,support:1.5,
    shield:1.5,control:2,debuff:2,buff:1
  });
  const VETERANCY_BEHAVIOR_DEFAULTS=Object.freeze({
    longRange:0,closeRange:0,frontline:0,backline:0,precision:0,flanking:0,
    support:0,healing:0,damage:0,control:0,mobility:0,objectives:0,survival:0,
    weaponMelee:0,weaponRanged:0,weaponMagic:0,weaponExplosive:0,
    skillPhysical:0,skillRanged:0,skillMagic:0,skillSupport:0,
    targetHealer:0,targetMage:0,targetLeader:0,targetPriority:0,
    moveAdvance:0,moveRetreat:0,moveFlank:0,tacticalAggressive:0,tacticalDefensive:0
  });
  const VETERANCY_CAREER_DEFAULTS=Object.freeze({
    kills:0,vassalKills:0,demonLordKills:0,battles:0,battlesWon:0,
    battlesSurvived:0,objectivesCompleted:0,alliesSaved:0
  });
  function veterancyCareerDefaults(){return {...VETERANCY_CAREER_DEFAULTS};}
  function veterancyStarCountForXP(xp){
    const value=Math.max(0,Number(xp)||0);
    let stars=0;for(const threshold of VETERANCY_XP_THRESHOLDS){if(value+1e-9<threshold)break;stars++;}
    return stars;
  }
  function veterancyXPForNextStar(stars){
    const index=Math.max(0,Math.floor(Number(stars)||0));
    return index>=VETERANCY_XP_THRESHOLDS.length?null:VETERANCY_XP_THRESHOLDS[index];
  }
  function ensureVeterancyRecord(character){
    if(!character||typeof character!=="object")return null;
    const record=character.veterancyRecord&&typeof character.veterancyRecord==="object"?character.veterancyRecord:{};
    const hasStoredStarCount=Object.prototype.hasOwnProperty.call(record,"stars");
    record.version=3;record.career={...veterancyCareerDefaults(),...(record.career||{})};
    for(const key of Object.keys(VETERANCY_CAREER_DEFAULTS))record.career[key]=Math.max(0,Math.floor(Number(record.career[key])||0));
    if(!record.career.kills)record.career.kills=Math.max(0,Math.floor(Number(character.kills)||Number(character.records?.kills)||0));
    if(!record.career.battlesWon)record.career.battlesWon=Math.max(0,Math.floor(Number(character.records?.raidsCompleted)||0));
    if(!record.career.battles)record.career.battles=record.career.battlesWon+Math.max(0,Math.floor(Number(character.records?.raidsFailed)||0));
    if(!record.career.battlesSurvived)record.career.battlesSurvived=record.career.battlesWon;
    // Previous implementation used these labels for the two special target classes.
    if(!record.career.vassalKills)record.career.vassalKills=Math.max(0,Math.floor(Number(record.career.eliteKills)||0));
    if(!record.career.demonLordKills)record.career.demonLordKills=Math.max(0,Math.floor(Number(record.career.bossKills)||0));
    delete record.career.eliteKills;delete record.career.bossKills;delete record.career.deaths;delete record.career.woundsReceived;
    record.xp=Math.max(0,Number(record.xp??character.veterancyXP)||0);
    record.stars=hasStoredStarCount?Math.max(0,Math.min(10,Math.floor(Number(record.stars)||0))):veterancyStarCountForXP(record.xp);
    record.veterancySP=Math.max(0,Math.floor(Number(record.veterancySP??character.veterancySP??record.stars)||0));
    const needsSPMigration=Number(record.spAwardVersion||0)<2;
    if(needsSPMigration){
      // Earlier builds awarded one Veterancy SP per star. Existing invested points
      // remain invested; top up four more per earned star to reach five total.
      record.veterancySP+=record.stars*(VETERANCY_SP_PER_STAR-1);
      record.spAwardVersion=2;
      record.veterancySPAwardedTotal=record.stars*VETERANCY_SP_PER_STAR;
    }else{
      record.spAwardVersion=2;
      record.veterancySPAwardedTotal=Math.max(0,Math.floor(Number(record.veterancySPAwardedTotal)||record.stars*VETERANCY_SP_PER_STAR));
    }
    record.behaviorTotals={...VETERANCY_BEHAVIOR_DEFAULTS,...(record.behaviorTotals||{})};
    for(const key of Object.keys(VETERANCY_BEHAVIOR_DEFAULTS))record.behaviorTotals[key]=Number(record.behaviorTotals[key])||0;
    record.pendingBehaviorScores={...VETERANCY_BEHAVIOR_DEFAULTS,...(record.pendingBehaviorScores||{})};
    for(const key of Object.keys(VETERANCY_BEHAVIOR_DEFAULTS))record.pendingBehaviorScores[key]=Number(record.pendingBehaviorScores[key])||0;
    record.history=Array.isArray(record.history)?record.history.filter(entry=>!["death","wound","injury"].includes(String(entry?.type||"").toLowerCase())).slice(-VETERANCY_HISTORY_LIMIT):[];
    record.recentKillTargets=Array.isArray(record.recentKillTargets)?record.recentKillTargets.slice(-30):[];
    record.lastUpdatedTurn=Math.max(0,Math.floor(Number(record.lastUpdatedTurn)||0));
    record.specialization=record.specialization&&typeof record.specialization==="object"?record.specialization:null;
    character.veterancyRecord=record;character.veterancySP=record.veterancySP;
    if(needsSPMigration&&record.veterancySP>0)autoInvestVeterancySP(character);
    return record;
  }
  function isVeterancyEligible(character){
    return !!character&&(character.id==="player"||character.isDemonLord===true||character.isNamedAdventurer===true||
      character.isAdventurer===true||character.vassal===true||character.isVassal===true||!!character.vassalId||
      !!character.unitKey||!!character.stackRootId||!!character.veterancyRecord);
  }
  function clearVeterancyOnDeath(character){
    if(!character||typeof character!=="object")return false;
    const baseName=String(character.veterancyBaseName||"");
    if(baseName){character.name=baseName;character.displayName=baseName;}
    for(const key of ["veterancyRecord","veterancy","veterancyXP","veterancySP","veterancyStars","veterancyLevel","veterancyRank","veterancyTitle","veterancyBadge","veterancyPersonality","veterancyPerks","veterancyModifiers","veterancyBaseName","veterancySkillState","veterancySkillIds","veterancySpecialization"]){
      delete character[key];
    }
    if(character.classPersonality&&typeof character.classPersonality==="object")character.playstyle=clone(character.classPersonality);
    return true;
  }
  function addVeterancyXP(character,amount,label="Combat contribution",metadata={}){
    if(!isVeterancyEligible(character))return {awarded:0,starsGained:0};
    const record=ensureVeterancyRecord(character),gain=Math.max(0,Number(amount)||0);
    if(!gain)return {awarded:0,starsGained:0};
    const previousStars=record.stars;record.xp+=gain;
    const nextStars=veterancyStarCountForXP(record.xp),starsGained=Math.max(0,nextStars-previousStars);
    if(starsGained){
      record.stars=nextStars;record.veterancySP+=starsGained*VETERANCY_SP_PER_STAR;
      record.veterancySPAwardedTotal=(Number(record.veterancySPAwardedTotal)||previousStars*VETERANCY_SP_PER_STAR)+starsGained*VETERANCY_SP_PER_STAR;
      character.veterancySP=record.veterancySP;
      autoInvestVeterancySP(character);
    }
    record.lastUpdatedTurn=Math.max(0,Math.floor(Number(metadata.turn)||0));
    record.history.push({type:"xp",turn:record.lastUpdatedTurn,label:String(label||"Combat contribution").slice(0,80),xp:Math.round(gain*100)/100,starsGained});
    if(record.history.length>VETERANCY_HISTORY_LIMIT)record.history.splice(0,record.history.length-VETERANCY_HISTORY_LIMIT);
    character.veterancyXP=record.xp;character.veterancyStars=record.stars;character.veterancySP=record.veterancySP;
    if(starsGained>0)applyVeterancyState(character);
    return {awarded:gain,starsGained,totalXP:record.xp,stars:record.stars,veterancySP:record.veterancySP};
  }
  function investVeterancyStat(character,stat,amount=1){
    if(!character||typeof character!=="object")throw new Error("A character is required.");
    ensureCharacterStats(character);const key=CHARACTER_STAT_NAMES.find(name=>name.toLowerCase()===String(stat).toLowerCase()),points=Math.floor(Number(amount));
    if(!key)throw new Error("Unknown character stat: "+stat);
    if(!Number.isInteger(points)||points<1)throw new Error("Veterancy SP investment must be a positive whole number.");
    const record=ensureVeterancyRecord(character);
    if(record.veterancySP<points)throw new Error("Not enough Veterancy SP. "+points+" required; have "+record.veterancySP+".");
    record.veterancySP-=points;character.veterancySP=record.veterancySP;
    const normalSP=character.sp;character.sp=points;
    const result=investCharacterStat(character,key,points);
    character.sp=normalSP;character.veterancySP=record.veterancySP;
    applyVeterancyState(character);
    return {...result,spentVeterancySP:points,remainingVeterancySP:record.veterancySP};
  }
  function autoInvestVeterancySP(character){
    if(!character||!isVeterancyEligible(character))return {spent:0,remaining:0,invested:[]};
    const record=ensureVeterancyRecord(character),points=record.veterancySP;
    if(points<=0||character.id==="player"||character.isDemonLord===true)return {spent:0,remaining:points,invested:[]};
    const normalSP=character.sp;character.sp=points;
    const stack=!!(character.unitKey||character.stackRootId)&&!character.isNamedAdventurer&&!character.isAdventurer&&!character.vassal;
    const result=autoInvestCharacterSP(character,points,{stack});
    const spent=result.spent;character.sp=normalSP;
    record.veterancySP=Math.max(0,points-spent);character.veterancySP=record.veterancySP;
    return {spent,remaining:record.veterancySP,invested:result.invested};
  }
  function recordVeterancyContribution(s,actor,affected,source,magnitude=0,actorPosition=null,affectedPosition=null,turn=1){
    if(!isVeterancyEligible(actor))return 0;
    const kind=String(source||"").toLowerCase(),amount=Math.max(0,Number(magnitude)||0);
    if(amount<=0)return 0;
    const rate=VETERANCY_CONTRIBUTION_XP[kind]??0;
    if(rate<=0&&kind!=="damage")return 0;
    const rootId=String(actor.stackRootId||actor.stackGroupId||actor.id||"");
    let target=actor;
    if(s&&Array.isArray(s.units)&&actor.id!=="player"&&!actor.isNamedAdventurer&&!actor.isAdventurer){
      const root=s.units.find(unit=>!unit.vassal&&String(unit.id)===rootId);if(root)target=root;
    }
    const record=ensureVeterancyRecord(target),scores=record.pendingBehaviorScores;
    const score=Math.max(.1,Math.log1p(amount/10)),distance=actorPosition&&affectedPosition?Math.max(Math.abs(actorPosition.x-affectedPosition.x),Math.abs(actorPosition.y-affectedPosition.y)):0;
    const actionType=String(actor.lastVeterancyActionType||actor.lastActionType||"").toLowerCase();
    const skillTags=Array.isArray(actor.lastVeterancySkillTags)?actor.lastVeterancySkillTags:[];
    const weapon=String(actor.lastVeterancyWeaponType||actor.weaponType||actor.equipment?.weapon?.type||"").toLowerCase();
    if(distance>=3){scores.longRange+=score;scores.closeRange-=score;}
    else if(distance<=1){scores.closeRange+=score;scores.longRange-=score;}
    const form=String(actor.formation||actor.behaviors?.[0]||"").toLowerCase();
    if(/backline|backstab/.test(form)){scores.backline+=score;scores.frontline-=score;}
    else if(/frontline|head_on/.test(form)){scores.frontline+=score;scores.backline-=score;}
    if(/flank|backstab/.test(form)){scores.flanking+=score;scores.moveFlank+=score;}
    if(kind==="damage"){
      scores.damage+=score;scores.support-=score;
      if(distance>=3){scores.weaponRanged+=score;scores.skillRanged+=score;}
      else{scores.weaponMelee+=score;if(actionType==="physical")scores.skillPhysical+=score;}
      if(actionType==="spell"||actionType==="magic"){scores.weaponMagic+=score;scores.skillMagic+=score;}
      if(/explosive|bomb|grenade/.test(weapon)||skillTags.some(tag=>/explosive|bomb|grenade/.test(String(tag))))scores.weaponExplosive+=score;
      const targetRole=String(affected?.role||affected?.className||"").toLowerCase();
      if(targetRole==="healer"||targetRole==="support")scores.targetHealer+=score;
      if(targetRole==="mage")scores.targetMage+=score;
      if(affected?.isLeader||affected?.isDemonLord||affected?.id==="player")scores.targetLeader+=score;
      if(["healer","support","mage","ranged"].includes(targetRole))scores.precision+=score;
      if(targetRole)scores.targetPriority+=score;
      if(actionType==="physical")scores.skillPhysical+=score;
      if(actionType==="ranged")scores.skillRanged+=score;
      if(actionType==="spell")scores.skillMagic+=score;
      if(skillTags.some(tag=>/offensive|damage/.test(String(tag))))scores.tacticalAggressive+=score;
      if(distance<=1)scores.tacticalAggressive+=score;
      if(distance>=3)scores.tacticalDefensive+=score;
    }else if(kind==="healing"){
      scores.healing+=score;scores.support+=score;scores.damage-=score;scores.skillSupport+=score;
    }else if(["support","shield","buff"].includes(kind)){
      scores.support+=score;scores.damage-=score;scores.skillSupport+=score;scores.tacticalDefensive+=score;
    }else if(["control","debuff"].includes(kind)){
      scores.control+=score;scores.skillMagic+=(actionType==="spell"?score:0);scores.precision+=score;
    }
    if(kind==="damage"&&isVeterancyEligible(affected)){
      const receivedXP=VETERANCY_CONTRIBUTION_XP.tanking*Math.log1p(amount/10);
      if(receivedXP>0)addVeterancyXP(affected,receivedXP,"damage absorbed",{turn});
      const defenderRecord=ensureVeterancyRecord(affected),defenderScores=defenderRecord.pendingBehaviorScores;
      defenderScores.survival+=score;defenderScores.frontline+=score;defenderScores.backline-=score;
    }
    const previous=record.lastActionPosition;
    if(previous&&actorPosition){
      const travel=Math.abs(actorPosition.x-previous.x)+Math.abs(actorPosition.y-previous.y);
      if(travel>0){
        const previousTarget=record.lastObservedTargetPosition;
        const oldDistance=previousTarget?Math.max(Math.abs(previous.x-previousTarget.x),Math.abs(previous.y-previousTarget.y)):null;
        const newDistance=affectedPosition?Math.max(Math.abs(actorPosition.x-affectedPosition.x),Math.abs(actorPosition.y-affectedPosition.y)):null;
        if(oldDistance!==null&&newDistance!==null&&newDistance<oldDistance)scores.moveAdvance+=Math.min(4,travel);
        else if(oldDistance!==null&&newDistance!==null&&newDistance>oldDistance)scores.moveRetreat+=Math.min(4,travel);
      }
    }
    if(actorPosition)record.lastActionPosition={x:actorPosition.x,y:actorPosition.y};
    if(affectedPosition)record.lastObservedTargetPosition={x:affectedPosition.x,y:affectedPosition.y};
    const xp=rate*Math.log1p(amount/10);
    const award=xp>0?addVeterancyXP(target,xp,kind+" contribution",{turn}):0;
    return typeof award==="object"?award.awarded:0;
  }
  function commitVeterancyBehavior(character){
    if(!isVeterancyEligible(character))return null;
    const record=ensureVeterancyRecord(character),pending=record.pendingBehaviorScores,totals=record.behaviorTotals;
    let changed=false;
    for(const key of Object.keys(VETERANCY_BEHAVIOR_DEFAULTS)){
      const delta=Number(pending[key])||0;
      if(delta){totals[key]=Number(totals[key]||0)+delta;pending[key]=0;changed=true;}
    }
    if(changed)applyVeterancyState(character);
    return changed?clone(totals):null;
  }
  function veterancyPersonalityForBehaviorScores(scores={}){
    const profile=normalizePlaystyle({}),value=key=>Number(scores?.[key])||0;
    const pref=key=>clamp(50+Math.max(-45,Math.min(45,value(key)*2.5)),0,100);
    const longRange=pref("longRange"),closeRange=pref("closeRange");
    const backline=pref("backline"),frontline=pref("frontline");
    const support=pref("support"),healing=pref("healing"),damage=pref("damage");
    const precision=pref("precision"),flanking=pref("flanking"),control=pref("control");
    Object.assign(profile.formation,{frontline,backline,flanker:flanking,backstab:flanking});
    Object.assign(profile.movement,{close_distance:closeRange,maintain_distance:longRange,create_distance:longRange,flank:pref("moveFlank"),backstab:flanking,pursue:pref("moveAdvance"),disengage:pref("moveRetreat")});
    Object.assign(profile.action_preferences,{attack:damage,use_skill:clamp((pref("skillPhysical") + pref("skillRanged") + pref("skillMagic") + pref("skillSupport")) / 4, 0, 100),use_spell:pref("skillMagic"),guard:support,retreat:pref("moveRetreat"),charge:pref("tacticalAggressive"),dodge:pref("survival")});
    Object.assign(profile.target_preferences,{enemy_healer:pref("targetHealer"),enemy_support:pref("targetHealer"),enemy_mage:pref("targetMage"),enemy_leader:pref("targetLeader"),highest_threat:precision,lowest_health:pref("targetPriority"),vulnerable_enemy:precision});
    Object.assign(profile.teamwork,{assist_ally:support,protect_allies:support,heal_ally:healing,revive_ally:healing});
    Object.assign(profile.tactical,{objective_priority:pref("objectives"),enemy_formation_disruption:control,reinforcement_preference:pref("support")});
    profile.aggressiveness=clamp((damage+pref("tacticalAggressive"))/2,0,100);
    profile.caution=clamp((pref("survival")+pref("tacticalDefensive"))/2,0,100);
    profile.recklessness=100-profile.caution;
    profile.tactical_intelligence=precision;
    profile.formation_adaptation=clamp((backline+frontline)/2,0,100);
    return normalizePlaystyle(profile);
  }
  function applyVeterancyState(character){
    const record=ensureVeterancyRecord(character);if(!record)return character;
    const stars=Math.max(0,Math.min(10,record.stars));
    record.rankIndex=stars;record.rank=stars+" Star"+(stars===1?"":"s");
    character.veterancyRank=record.rank;character.veterancyLevel=stars;character.veterancyStars=stars;
    character.veterancyTitle=stars?record.rank:"Recruit";
    character.veterancyBadge="★".repeat(stars)+"☆".repeat(10-stars);
    character.veterancyXP=record.xp;character.veterancySP=record.veterancySP;
    delete character.veterancyPerks;delete character.veterancyModifiers;delete record.powerScore;
    if(!character.classPersonality||typeof character.classPersonality!=="object")character.classPersonality=normalizePlaystyle(character.playstyle||{});
    const hasLearnedBehavior=Object.values(record.behaviorTotals||{}).some(value=>Number(value)!==0);
    character.veterancyPersonality=hasLearnedBehavior?veterancyPersonalityForBehaviorScores(record.behaviorTotals):normalizePlaystyle(character.classPersonality);
    character.playstyle=averagePlaystyleProfiles(character.classPersonality,character.veterancyPersonality);
    // Veterancy changes identity only when a data-defined specialization has been earned.
    if(character.veterancyBaseName===undefined)character.veterancyBaseName=String(character.name||character.unitKey||"Unknown").replace(/^(?:Recruit|Blooded|Seasoned|Veteran|Elite|Legendary|Mythic)\s+/i,"");
    if(!record.specialization?.displayName){character.name=character.veterancyBaseName;character.displayName=character.name;}
    else{character.name=record.specialization.displayName;character.displayName=character.name;}
    if(character.creatureSkillPools)applyCreatureVeterancySkillReplacements(character);
    return character;
  }
  function veterancyNextRankRequirements(characterOrRecord){
    const record=characterOrRecord?.veterancyRecord||characterOrRecord||{},stars=Math.max(0,Math.min(10,Math.floor(Number(record.stars)||0)));
    const requiredXP=veterancyXPForNextStar(stars);
    return {rank:stars+" Star"+(stars===1?"":"s"),nextRank:requiredXP===null?null:(stars+1)+" Stars",currentXP:Math.max(0,Number(record.xp)||0),requiredXP,remainingXP:requiredXP===null?0:Math.max(0,requiredXP-(Number(record.xp)||0)),complete:requiredXP===null};
  }
  function recordVeterancyEvent(s,character,event,metadata={}){
    if(!isVeterancyEligible(character))return {recorded:false,reason:"not_veterancy_eligible"};
    const owners=[],add=owner=>{if(owner&&typeof owner==="object"&&!owners.includes(owner))owners.push(owner);};
    let owner=character;
    if(s&&Array.isArray(s.vassals)&&(character.vassal===true||character.isVassal===true||character.vassalId)){
      const vassalId=String(character.vassalId||character.id||"").replace(/^vassal-unit-/,"");
      const persistentVassal=s.vassals.find(vassal=>String(vassal.id)===vassalId);if(persistentVassal)owner=persistentVassal;
    }else if(s&&Array.isArray(s.units)&&character.id!=="player"&&!character.isNamedAdventurer&&!character.isAdventurer&&!character.vassal&&!character.isVassal&&!character.vassalId){
      const rootId=String(character.stackRootId||character.stackGroupId||character.id||"");
      const root=s.units.find(unit=>!unit.vassal&&String(unit.id)===rootId);if(root)owner=root;
    }
    add(owner);
    const registry=s?.world?.order?.namedAdventurers;
    if((character.isNamedAdventurer||character.isAdventurer)&&registry){add(registry.adventurers?.[character.id]);add(registry.governmentHeads?.[character.id]);}
    const results=[];
    for(const target of owners){
      const record=ensureVeterancyRecord(target),career=record.career;
      let xpGain=0;
      if(event==="kill"){
        career.kills++;
        const victim=metadata.target||{};
        const isVassal=metadata.isVassal===true||metadata.vassal===true||victim.vassal===true||victim.isVassal===true||!!victim.vassalId;
        const isDemonLord=metadata.isDemonLord===true||metadata.demonLord===true||isDemonLordXPTarget(victim);
        if(isVassal)career.vassalKills++;
        if(isDemonLord)career.demonLordKills++;
        const targetKey=String(victim.unitKey||victim.race||victim.name||victim.rank||"unknown");
        const recent=record.recentKillTargets.filter(key=>key===targetKey).length;
        record.recentKillTargets.push(targetKey);if(record.recentKillTargets.length>30)record.recentKillTargets.shift();
        const attackerStrength=adventurerRankIndex(target.rank||target.overallRank||"F")*2+Math.max(0,Number(target.level)||1);
        const victimStrength=adventurerRankIndex(victim.rank||victim.overallRank||"F")*2+Math.max(0,Number(victim.level)||1);
        const strongerBonus=Math.max(0,Math.min(24,(victimStrength-attackerStrength)*1.5));
        xpGain=VETERANCY_CONTRIBUTION_XP.kill*(1+strongerBonus/24)*Math.max(.25,1/Math.sqrt(1+recent));
      }else if(event==="battle"){
        career.battles++;if(metadata.won===true)career.battlesWon++;if(metadata.survived===true)career.battlesSurvived++;
        commitVeterancyBehavior(target);
        xpGain=VETERANCY_CONTRIBUTION_XP.battleParticipation+(metadata.survived===true?VETERANCY_CONTRIBUTION_XP.battleSurvival:0)+(metadata.won===true?VETERANCY_CONTRIBUTION_XP.battleVictory:0);
      }else if(event==="objective"){career.objectivesCompleted++;xpGain=VETERANCY_CONTRIBUTION_XP.objective;record.pendingBehaviorScores.objectives+=1;}
      else if(event==="ally_saved"){career.alliesSaved++;xpGain=VETERANCY_CONTRIBUTION_XP.allySaved;record.pendingBehaviorScores.support+=1;}
      else return {recorded:false,reason:"unknown_event"};
      record.lastUpdatedTurn=Math.max(0,Math.floor(Number(s?.meta?.turn)||Number(s?.meta?.day)||Number(metadata.turn)||0));
      record.history.push({type:event,turn:record.lastUpdatedTurn,targetId:metadata.targetId||metadata.target?.id||null,label:String(metadata.label||event.replace(/_/g," ")).slice(0,80),won:metadata.won===true,survived:metadata.survived===true});
      if(record.history.length>VETERANCY_HISTORY_LIMIT)record.history.splice(0,record.history.length-VETERANCY_HISTORY_LIMIT);
      const award=addVeterancyXP(target,xpGain,event.replace(/_/g," "),{turn:record.lastUpdatedTurn});
      applyVeterancyState(target);
      if(owner!==character&&target===owner){
        for(const key of ["veterancyRecord","veterancyStars","veterancyLevel","veterancyXP","veterancySP","veterancyRank","veterancyTitle","veterancyBadge","veterancyPersonality","veterancySkillState"]){if(owner[key]!==undefined)character[key]=clone(owner[key]);}
      }
      results.push({id:target.id,rank:target.veterancyRank,stars:target.veterancyStars,xp:award.awarded,starsGained:award.starsGained||0});
    }
    if(s&&owner?.stackRootId){
      const rootId=String(owner.stackRootId),root=s.units?.find(unit=>String(unit.id)===rootId);
      if(root?.veterancyRecord)for(const fragment of s.units.filter(unit=>!unit.vassal&&String(unit.stackRootId||unit.id)===rootId&&unit!==root)){fragment.veterancyRecord=clone(root.veterancyRecord);applyVeterancyState(fragment);}
    }
    return {recorded:results.length>0,results};
  }
  function veterancyTierStatus(characterOrRecord,levelValue=null){
    const character=characterOrRecord?.veterancyRecord?characterOrRecord:null;
    const record=character?ensureVeterancyRecord(character):(characterOrRecord||{});
    const stars=Math.max(0,Math.floor(Number(record.stars??character?.veterancyStars)||0));
    const level=Math.max(1,Math.floor(Number(levelValue??character?.level)||1));
    const definition=character?.unitKey?UNIT_CATALOG[character.unitKey]:null;
    const rootDefinition=definition?UNIT_CATALOG[definition.evolutionRootId||definition.id]:null;
    const evolutionStage=Number.isInteger(definition?.evolution)?Number(definition.evolution):Math.max(0,Math.floor(Number(character?.evolution)||0));
    const definitions=[
      {tier:1,starsRequired:3,activeSkills:4,replaces:"Evolution 0 active skills",minimumLevel:40,requiredEvolution:0},
      {tier:2,starsRequired:6,activeSkills:2,replaces:"Evolution 1 active skills",minimumLevel:40,requiredEvolution:1},
      {tier:3,starsRequired:10,activeSkills:2,replaces:"Evolution 2 active skills",minimumLevel:60,requiredEvolution:2}
    ];
    return definitions.map(tier=>{
      const starReady=stars>=tier.starsRequired,levelReady=level>=tier.minimumLevel;
      const evolutionReady=!definition||evolutionStage>=tier.requiredEvolution;
      const veteranPool=rootDefinition?.skillPools?.veteran;
      const skillPool=Array.isArray(veteranPool)?veteranPool.filter(skill=>Number(skill.veterancyTier)===tier.tier):veteranPool?.["tier"+tier.tier];
      const supported=!!(character?.creatureSkillPools&&Array.isArray(skillPool)&&skillPool.length>0);
      const status=!starReady?"locked":!levelReady||!evolutionReady?"pending":supported?"ready":"unsupported";
      const equipped=Number(character?.veterancySkillState?.tiers?.find(item=>item.tier===tier.tier)?.equipped)||0;
      return {...tier,starReady,levelReady,evolutionReady,supported,equipped,status};
    });
  }
  function getVeterancySummary(character){
    if(!character)return null;const record=ensureVeterancyRecord(character);if(!record)return null;applyVeterancyState(character);
    const next=veterancyNextRankRequirements(record);
    return {rank:record.rank,rankIndex:record.rankIndex,stars:record.stars,xp:record.xp,xpForNextStar:next.requiredXP,remainingXP:next.remainingXP,veterancySP:record.veterancySP,statPointsPerStar:VETERANCY_SP_PER_STAR,veterancySPAwardedTotal:record.veterancySPAwardedTotal||0,career:clone(record.career),behaviorTotals:clone(record.behaviorTotals),pendingBehaviorScores:clone(record.pendingBehaviorScores),skillTiers:veterancyTierStatus(character),nextRank:next.nextRank,criteria:[],history:clone(record.history)};
  }

  function refreshRivalDemonLordUnitVeterancy(s,globalTurn=0){
    if(!s?.player||s.world?.isRivalDemonLordSimulation!==true)
      throw new Error("A rival Demon Lord simulation state is required for cohort Veterancy refresh.");
    const turn=Math.max(0,Math.floor(Number(globalTurn)||0));
    const refreshedUnits=[],refreshedVassals=[];
    const isUnavailable=character=>["dead","defeated","captured","released","absorbed"].includes(String(character?.status||"").toLowerCase());
    const applyProfile=(character)=>{
      const deferred=character.deferRaidProfile===true;
      if(deferred){
        const definition=UNIT_CATALOG[character.unitKey];
        character.classPersonality=normalizePlaystyle(definition?.playstyle||character.classPersonality||character.playstyle||{});
        character.creatureSkillPools=!!definition?.creatureSkillPools;
        if(character.creatureSkillPools)ensureCreatureSkillState(character,definition);
      }
      applyVeterancyState(character);
      if(deferred){
        character.creatureSkillPools=false;
        character.skillPools={};
        delete character.classPersonality;
        delete character.playstyle;
      }
    };
    const refreshCharacter=(character)=>{
      if(!isVeterancyEligible(character)||isUnavailable(character))return null;
      const record=ensureVeterancyRecord(character);
      const oldStars=Math.max(0,Math.floor(Number(record.stars)||0));
      const xpStars=veterancyStarCountForXP(record.xp);
      const starsGained=Math.max(0,xpStars-oldStars);
      if(starsGained>0){
        record.stars=xpStars;
        record.veterancySP+=starsGained*VETERANCY_SP_PER_STAR;
        record.veterancySPAwardedTotal=Math.max(Number(record.veterancySPAwardedTotal)||0,oldStars*VETERANCY_SP_PER_STAR)+starsGained*VETERANCY_SP_PER_STAR;
        record.history.push({type:"cohort_refresh",turn,label:"Cohort Veterancy refresh",xp:record.xp,starsGained});
        if(record.history.length>VETERANCY_HISTORY_LIMIT)record.history.splice(0,record.history.length-VETERANCY_HISTORY_LIMIT);
      }
      record.lastRefreshedTurn=Math.max(Number(record.lastRefreshedTurn)||0,turn);
      character.veterancySP=record.veterancySP;
      autoInvestVeterancySP(character);
      applyProfile(character);
      return {id:String(character.id||""),stars:record.stars,starsGained,xp:record.xp,veterancySP:record.veterancySP};
    };
    const copyProgression=(source,target)=>{
      if(!source||!target)return;
      for(const key of ["veterancyRecord","veterancyXP","veterancySP","veterancyStars","veterancyLevel","veterancyRank","veterancyTitle","veterancyBadge","veterancyBaseName","veterancyPersonality","veterancySkillState","classPersonality","playstyle","unlockedActiveSkillIds","statRanks","statInvestment","statProgress","sp"]){
        if(source[key]!==undefined)target[key]=clone(source[key]);
      }
      target.veterancyRecord=clone(source.veterancyRecord);
      if(!isUnavailable(target))applyProfile(target);
    };
    const roots=new Map();
    for(const unit of s.units||[]){
      if(!unit||unit.vassal)continue;
      const rootId=String(unit.stackRootId||unit.stackGroupId||unit.id||"");
      if(!rootId||roots.has(rootId))continue;
      const root=(s.units||[]).find(candidate=>candidate&&!candidate.vassal&&String(candidate.id)===rootId)||unit;
      roots.set(rootId,root);
      const result=refreshCharacter(root);
      if(!result)continue;
      refreshedUnits.push(result);
      for(const fragment of s.units||[]){
        if(fragment===root||fragment?.vassal)continue;
        if(String(fragment.stackRootId||fragment.stackGroupId||fragment.id||"")!==rootId)continue;
        copyProgression(root,fragment);
      }
    }
    for(const vassal of s.vassals||[]){
      const result=refreshCharacter(vassal);
      if(!result)continue;
      refreshedVassals.push(result);
      const proxy=(s.units||[]).find(unit=>unit?.vassal&&String(unit.vassalId||"")===String(vassal.id));
      if(proxy)copyProgression(vassal,proxy);
    }
    return {globalTurn:turn,unitsRefreshed:refreshedUnits.length,vassalsRefreshed:refreshedVassals.length,
      units:refreshedUnits,vassals:refreshedVassals};
  }
  function diplomacyDeceptionChance(s,actorLeaderId,targetLeaderId){
    const actor=diplomacyLeader(s,actorLeaderId),target=diplomacyLeader(s,targetLeaderId);
    if(!actor||!target||actor.country.id===target.country.id)return 0;
    const relation=getRelationship(s,actorLeaderId,targetLeaderId),deceit=diplomacyTrait(actor.character,"deceitfulness"),loyalty=diplomacyTrait(actor.character,"loyalty");
    const propensity=deceit*.6+(100-loyalty)*.4;
    return clamp((propensity-55)*.055+(50-relation.trust)*.035,0,3.5);
  }
  function processDiplomaticDeceptions(s,registry,d,day){
    const countries=Object.values(registry?.countries||{}).filter(country=>country?.leaderId);
    const secrets=Array.isArray(d.secrets)?d.secrets:(d.secrets=[]);
    for(const country of countries){
      const leader=registry.governmentHeads?.[country.leaderId]||registry.adventurers?.[country.leaderId];
      if(!leader||leader.status==="dead"||leader.status==="retired")continue;
      for(const target of (country.neighborIds||[]).map(id=>registry.countries[id]).filter(Boolean)){
        if(!target.leaderId)continue;
        const targetLeader=registry.governmentHeads?.[target.leaderId]||registry.adventurers?.[target.leaderId];
        if(!targetLeader||targetLeader.status==="dead"||targetLeader.status==="retired")continue;
        const key=String(country.id)+"->"+String(target.id),leadership=leader.nationalLeadership||(leader.nationalLeadership={});
        leadership.deceptionCooldowns=leadership.deceptionCooldowns||{};
        const lastSuccessfulLieDay=Number(leadership.deceptionCooldowns[key])||0;
        if(lastSuccessfulLieDay>0&&day-lastSuccessfulLieDay<90)continue;
        const chance=diplomacyDeceptionChance(s,leader.id,targetLeader.id);if(chance<=0)continue;
        const roll=(diplomacySeed(s,key+"|leader-deception|"+day)%10000)/100;
        if(roll>=chance)continue;
        leadership.deceptionCooldowns[key]=day;
        leadership.diplomaticBetrayals=Math.max(0,Number(leadership.diplomaticBetrayals)||0)+1;
        recordBrokenPromise(s,leader.id,[targetLeader.id],"diplomatic_lie");
        secrets.unshift({id:uid("diplomatic-secret"),type:"diplomatic_lie",fromCountryId:country.id,toCountryId:target.id,
          actorLeaderId:leader.id,targetLeaderId:targetLeader.id,day,turn:Number(s.meta?.turn)||1,discovered:false,roll,chance});
        if(secrets.length>200)secrets.length=200;
      }
    }
  }

  function leadershipValue(leader,key){return preferenceValue(leader?.playstyle?.party_leadership?.[key]??leader?.playstyle?.leadership?.[key]??leader?.playstyle?.[key]);}
  function raidPartyDoctrine(leader,objective="dungeon_clear",members=[]){
    const activeLeader=!!leader&&leader.status!=="defeated"&&leader.status!=="captured"&&leader.status!=="escaped"&&(Number(leader.hp??1)>0);
    // Legacy generated leaders retain personality-based doctrine. Persistent named adventurers have
    // no randomized personality, so this lookup is empty and their class playstyle/default applies.
    const temperament={brave:{aggressiveness:76,caution:28,recklessness:58},cowardly:{aggressiveness:24,caution:86,recklessness:12},greedy:{aggressiveness:52,caution:48,objective_priority:72},smart:{tactical_intelligence:88,caution:58,formation_adaptation:86,objective_priority:78},dumb:{tactical_intelligence:18,recklessness:76},cautious:{caution:82,recklessness:18},bloodthirsty:{aggressiveness:94,caution:12,recklessness:88},loyal:{prisoner_rescue:70,objective_priority:65},protective:{caution:68,prisoner_rescue:88,formation_adaptation:72}}[leader?.personality]||{};
    const value=key=>preferenceValue(leader?.playstyle?.party_leadership?.[key]??leader?.playstyle?.leadership?.[key]??leader?.playstyle?.[key]??temperament[key]);
    const profile={aggressiveness:value("aggressiveness"),caution:value("caution"),tacticalIntelligence:value("tactical_intelligence"),recklessness:value("recklessness"),formationAdaptation:value("formation_adaptation"),stealth:value("stealth_preference"),ambush:value("ambush_preference"),disruption:value("enemy_formation_disruption"),objectivePriority:value("objective_priority"),prisonerRescue:value("prisoner_rescue"),reinforcement:value("reinforcement_preference"),raidLeadership:value("raid_leadership")};
    let formation="balanced";
    if(objective==="rescue_captive")formation="rescue";
    else if(profile.stealth>=70&&profile.ambush>=65&&profile.tacticalIntelligence>=55)formation="stealth_ambush";
    else if(profile.disruption>=75)formation="disruptive";
    else if(profile.aggressiveness>=70&&profile.caution<=45)formation="aggressive";
    else if(profile.caution>=70&&profile.aggressiveness<=50)formation="defensive";
    else if(profile.formationAdaptation>=75)formation="screened_advance";
    return {...profile,activeLeader,objective,formation,members:(members||[]).length};
  }
  function raidObjectiveProfile(objective="dungeon_clear",doctrine={}){
    const base=INVADER_OBJECTIVES?.[objective]||{trapChance:.35,loot:1,combat:1};
    const caution=preferenceValue(doctrine.caution),intelligence=preferenceValue(doctrine.tacticalIntelligence??doctrine.tactical_intelligence),aggression=preferenceValue(doctrine.aggressiveness),recklessness=preferenceValue(doctrine.recklessness),priority=preferenceValue(doctrine.objectivePriority??doctrine.objective_priority);
    const trapChance=clamp(base.trapChance+(recklessness-50)*.003-(caution-50)*.002-(intelligence-50)*.0015,.02,.95);
    const combat=clamp(base.combat*(.75+aggression/200+recklessness/250),.1,4);
    // The raid objective remains authoritative for target eligibility, rank
    // selection, trap exposure, and retreat rules. Leader goals are recorded
    // separately and must never promote a forbidden target or raid type.
    const goal=String(doctrine.goal||objective);
    const retreatMultiplier=clamp(1+(caution-50)*.009-(aggression-50)*.004-(recklessness-50)*.006-(priority-50)*.002,.45,1.8);
    return {objective,goal,trapChance,loot:base.loot,combat,retreatMultiplier,objectivePriority:priority};
  }
  function raidOrderFollowChance(s,member,leader,order={}){
    if(!member||!leader)return 0;
    const relation=getRelationship(s,member.id,leader.id),trust=preferenceValue(relation.trust),bond=preferenceValue(relation.bond);
    const behavior=String(order.behavior||order.formation||"balanced"),prefs=normalizePlaystyle(member.playstyle||{}).formation;
    const preference=preferenceValue(prefs[behavior],50),conflict=Math.max(0,50-preference);
    const authority=leadershipValue(leader,"raid_leadership");
    return clamp(.12+trust*.0045+bond*.0018+authority*.0015-conflict*.004,0,1);
  }
  function raidPartyEngagementCheck(members,canEngage){
    const eligible=(members||[]).filter(member=>member.status==="active"&&!member.retreating),engaged=eligible.filter(member=>typeof canEngage==="function"&&canEngage(member));
    return {engaged:engaged.length>0,engagedMemberIds:engaged.map(member=>member.id),engagedIds:engaged.length?eligible.map(member=>member.id):[]};
  }
  function applyRaidLeaderOrders(s,party,members,leader,doctrine){
    if(!leader||!doctrine?.activeLeader)return {issued:false,assigned:[]};
    const assigned=[];
    for(const member of members||[]){if(member.status!=="active"||member.id===leader.id)continue;
      const prefs=normalizePlaystyle(member.playstyle||{}).formation;
      const own=Object.entries(prefs).sort((a,b)=>b[1]-a[1])[0];
      const adaptive=doctrine.formationAdaptation>=60&&own&&own[1]>=55;
      const preferred=adaptive?own[0]:doctrine.formation==="aggressive"?"frontline":doctrine.formation==="defensive"?"backline":doctrine.formation==="stealth_ambush"?"backstab":doctrine.formation==="disruptive"?"flanker":doctrine.formation==="rescue"?"midline":"midline";
      const chance=raidOrderFollowChance(s,member,leader,{behavior:preferred});
      const roll=((Number.parseInt(String(member.id||"").replace(/\D/g,"").slice(-6),10)||1)*9301+((Number(s.meta?.turn)||1)*49297))%10000/10000;
      member.commandedFormation=roll<chance?preferred:(own?.[1]>=55?own[0]:preferred);
      member.raidOrderLeaderId=leader.id;assigned.push({id:member.id,formation:member.commandedFormation,obedience:chance});
    }
    party.commandedFormationByMember=Object.fromEntries(assigned.map(item=>[item.id,item.formation]));
    party.doctrine=clone(doctrine);
    return {issued:true,assigned};
  }

  function assignRaidSquadOrders(party,members,leader,doctrine,objective="dungeon_clear",turn=1){
    if(!party||!Array.isArray(members))return {orders:{},changes:[]};
    const groups=new Map();
    for(const member of members.filter(value=>value&&value.status==="active"&&Number(value.hp??1)>0)){
      const stackIndex=Number.isFinite(Number(member.stackIndex))?Math.max(0,Math.floor(Number(member.stackIndex))):0;
      const key=String(stackIndex);
      if(!groups.has(key))groups.set(key,{stackIndex,members:[]});
      groups.get(key).members.push(member);
    }
    const ordered=[...groups.entries()].sort((a,b)=>a[1].stackIndex-b[1].stackIndex);
    const prior=party.squadOrders&&typeof party.squadOrders==="object"?party.squadOrders:{};
    const signature=[leader?.id||"no-leader",objective,...ordered.map(([key,group])=>key+":"+group.members.map(member=>member.id).sort().join(","))].join("|");
    if(party.squadOrderSignature===signature)return {orders:clone(prior),changes:[]};
    const orders={},changes=[];
    for(let index=0;index<ordered.length;index++){
      const [key,group]=ordered[index],ids=group.members.map(member=>member.id);
      const hasHealer=group.members.some(member=>String(member.role||member.className||"").toLowerCase()==="healer"||(member.behaviors||[]).includes("healer"));
      const hasSupport=group.members.some(member=>["support","buffer"].includes(String(member.role||member.className||"").toLowerCase())||(member.behaviors||[]).includes("buffer"));
      const hasRogue=group.members.some(member=>["rogue","assassin","scout","ninja"].includes(String(member.role||member.className||"").toLowerCase())||(member.behaviors||[]).includes("scout"));
      let task="advance";
      if(objective==="looting"){
        task=ids.some(id=>party.lootTeamIds?.includes(id))?"loot":"distraction";
      }else if(objective==="dungeon_snipe"){
        task=ids.some(id=>party.snipeAssignments?.some(assignment=>assignment.id===id&&assignment.role==="core"))?"core_strike":"distraction";
      }else if(objective==="rescue_captive"){
        task=index===0?"rescue":"screen";
      }else if(objective==="questing"){
        task=index===0?"objective":hasHealer||hasSupport?"support":index%2?"flank":"screen";
      }else if(index===0){
        task=doctrine?.formation==="defensive"?"screen":"vanguard";
      }else if(hasHealer||hasSupport){
        task="support";
      }else if(doctrine?.formation==="disruptive"||doctrine?.formation==="aggressive"){
        task="flank";
      }else if(doctrine?.formation==="stealth_ambush"&&hasRogue){
        task="recon";
      }else if(index===ordered.length-1){
        task="rear_guard";
      }else{
        task="flank";
      }
      const previous=prior[key]?.task||null;
      orders[key]={stackIndex:group.stackIndex,task,memberIds:ids,leaderId:leader?.id||null,objective,assignedTurn:Number(turn)||1};
      for(const member of group.members){member.squadTask=task;member.squadOrderLeaderId=leader?.id||null;}
      if(previous!==task)changes.push({stackIndex:group.stackIndex,from:previous,to:task,memberIds:ids});
    }
    party.squadOrders=orders;
    party.squadOrderSignature=signature;
    party.squadOrderLeaderId=leader?.id||null;
    party.squadOrderObjective=objective;
    return {orders:clone(orders),changes};
  }

  function raidRoutDisposition(s,actor,members=[],leaderId=null){
    if(!actor)return {averageTrust:50,leaderTrust:50,lowTrust:0,cowardice:0,selfPreservation:50,allyPreservation:50,abandonChance:0,malice:0,sacrificeChance:0};
    const companions=(members||[]).filter(member=>member&&member.id!==actor.id&&["active","downed"].includes(member.status));
    const relationships=companions.map(member=>s?getRelationship(s,actor.id,member.id):{trust:50,bond:20});
    const averageTrust=relationships.length?relationships.reduce((sum,relation)=>sum+Number(relation.trust||0),0)/relationships.length:50;
    const leader=companions.find(member=>member.id===leaderId)||null;
    const leaderTrust=leader&&s?getRelationship(s,actor.id,leader.id).trust:averageTrust;
    const lowTrust=clamp((50-averageTrust)/50,0,1);
    const leaderDistrust=clamp((40-leaderTrust)/40,0,1);
    const profile=s?ensureDisloyaltyProfile(actor):(actor.disloyalty||{permanent:{},betrayals:0,abandonments:0});
    const permanent=profile?.permanent||{};
    const playstyle=normalizePlaystyle(actor.playstyle||{});
    const survival=playstyle.survival||{};
    const teamwork=playstyle.teamwork||{};
    const selfPreservation=preferenceValue(survival.self_preservation,50);
    const allyPreservation=clamp((preferenceValue(survival.ally_preservation,50)+preferenceValue(teamwork.protect_allies,50))/2,0,100);
    const riskTolerance=preferenceValue(survival.risk_tolerance,50);
    const cowardice=actor.personality==="cowardly"?.18:actor.personality==="cautious"?.07:actor.personality==="simple"?.025:0;
    const protective=actor.personality==="loyal"?.08:actor.personality==="protective"?.12:0;
    const abandonmentChance=clamp(.015+cowardice+
      (selfPreservation-50)*.0025+(50-riskTolerance)*.0012+
      (50-allyPreservation)*.0015+lowTrust*.30+leaderDistrust*.15+
      Math.min(.18,(Number(profile?.abandonments)||0)*.035)+
      (Number(permanent.abandonment)||0)*.20-protective,0,.85);
    const betrayalBase=clamp(Number(permanent.betrayal)||0,0,1);
    const betrayalHistory=Math.min(.24,(Number(profile?.betrayals)||0)*.06);
    const malice=clamp(betrayalBase*.72+betrayalHistory+lowTrust*.10+
      Math.max(0,50-allyPreservation)*.001+
      (actor.personality==="bloodthirsty"?.06:0),0,1);
    const sacrificeChance=clamp(.01+betrayalBase*.46+betrayalHistory*.6+
      lowTrust*.12+Math.max(0,50-allyPreservation)*.001+
      (actor.personality==="bloodthirsty"?.045:0),0,.8);
    return {averageTrust,leaderTrust,lowTrust,cowardice,selfPreservation,allyPreservation,riskTolerance,
      abandonmentChance,malice,sacrificeChance,malicious:malice>=.35};
  }
  function raidRoutShoveChance(s,mover,blocker,members=[],leaderId=null){
    const moverSize=Math.max(unitSize(mover),Number(mover?.totalSize)||0);
    const blockerSize=Math.max(unitSize(blocker),Number(blocker?.totalSize)||0);
    const disposition=raidRoutDisposition(s,mover,members,leaderId);
    const relation=s?getRelationship(s,mover.id,blocker.id):{trust:50,bond:20};
    const personality=mover?.personality;
    let chance=blockerSize<moverSize?.85:clamp(.5*moverSize/Math.max(.1,blockerSize),.05,.75);
    chance+=(disposition.selfPreservation-50)*.002+
      (50-disposition.allyPreservation)*.0015+
      (50-Number(relation.trust||50))*.0015+
      (mover?.routBehavior==="bolt"?.16:0)+
      (personality==="cowardly"?.06:0)+
      (personality==="brave"||personality==="bloodthirsty"?.04:0)-
      (personality==="loyal"||personality==="protective"?.10:0);
    return clamp(chance,.05,.95);
  }
  function assignRaidRoutBehaviors(s,party,members,turn=1){
    const plan=party?.retreatPlan;
    if(!plan)return {bolterIds:[],ruthlessIds:[],assigned:false};
    const behaviorMap=plan.routBehaviors&&typeof plan.routBehaviors==="object"?plan.routBehaviors:{};
    const eligible=(members||[]).filter(member=>member&&member.status==="active"&&Number(member.hp??1)>0);
    const newMembers=eligible.filter(member=>!behaviorMap[member.id]);
    if(plan.routBehaviorsAssigned&&!newMembers.length)return {bolterIds:[...(plan.bolterIds||[])],ruthlessIds:[...(plan.ruthlessIds||[])],assigned:false};
    const bolterIds=[...(plan.bolterIds||[])],ruthlessIds=[...(plan.ruthlessIds||[])];
    for(const member of newMembers){
      const disposition=raidRoutDisposition(s,member,members,plan.leaderId);
      member.routDisposition={averageTrust:disposition.averageTrust,leaderTrust:disposition.leaderTrust,
        abandonmentChance:disposition.abandonmentChance,malice:disposition.malice};
      if(Math.random()<disposition.abandonmentChance){
        member.routBehavior="bolt";member.disloyaltyRetreat=true;bolterIds.push(member.id);
      }else if(disposition.malicious){
        member.routBehavior="ruthless";ruthlessIds.push(member.id);
      }else member.routBehavior="cohesive";
      behaviorMap[member.id]=member.routBehavior;
    }
    for(const member of members||[])if(member&&member.status==="downed"&&!member.routBehavior)member.routBehavior="downed";
    plan.bolterIds=[...new Set(bolterIds)];plan.ruthlessIds=[...new Set(ruthlessIds)];
    plan.routBehaviors=behaviorMap;plan.routBehaviorsAssigned=true;
    for(const id of newMembers.filter(member=>member.routBehavior==="bolt").map(member=>member.id)){
      const abandoned=eligible.filter(member=>member.id!==id&&!plan.bolterIds.includes(member.id)).map(member=>member.id);
      if(s&&abandoned.length)recordAbandonment(s,id,abandoned);
    }
    if(newMembers.some(member=>member.routBehavior==="bolt"))plan.abandonedAtTurn=Number(turn)||1;
    return {bolterIds:plan.bolterIds,ruthlessIds:plan.ruthlessIds,assigned:newMembers.length>0};
  }
  function resolveRaidRoutBetrayal(s,party,actor,target,members,turn=1){
    if(!s||!party?.retreatPlan||!actor||!target||actor.id===target.id||actor.status!=="active"||target.status!=="active"||Number(target.hp)<=0)return null;
    const retreatId=Number(party.retreatPlan.startedTurn)||Number(turn)||1;
    if(actor.routBetrayalRetreatId===retreatId)return null;
    const disposition=raidRoutDisposition(s,actor,members,party.retreatPlan.leaderId);
    if(!disposition.malicious||Math.random()>=disposition.sacrificeChance)return null;
    const damage=Math.max(1,Math.ceil((Number(actor.damage)||1)*Math.max(1,Number(actor.count)||1)*1.25));
    target.hp=Math.max(0,(Number(target.hp)||0)-damage);
    target.lastDamagedById=actor.id;target.lastDamagedTurn=Number(turn)||1;
    if(target.hp<=0){target.status="downed";target.hp=0;target.downedHp=1;target.downedAtTurn=Number(turn)||1;target.downedAtRound=s.combat?.round||1;target.icon="✚";}
    actor.routBetrayalRetreatId=retreatId;
    recordBetrayal(s,actor.id,target.id,"murderous_rout");
    return {success:true,damage,targetId:target.id,downed:target.status==="downed"};
  }

  function beginRaidPartyRetreat(party,members,reason,turn=1,entrance={x:0,y:0},s=null){
    if(!party)return null;
    party.retreatReason=party.retreatReason||String(reason||"The party leader ordered a retreat.");
    const retreaters=(members||[]).filter(member=>member&&["active","downed"].includes(member.status));
    const active=retreaters.filter(member=>member.status==="active"&&Number(member.hp??1)>0);
    const leader=active.find(member=>member.id===party.leaderId)||active[0]||retreaters[0]||null;
    const guardScore=member=>((member.tacticalDuty==="tank"||String(member.role||member.className||"").toLowerCase()==="tank")?100:0)+((member.behaviors||[]).includes("frontline")?30:0);
    const rearGuard=active.filter(member=>member.id!==leader?.id).sort((a,b)=>guardScore(b)-guardScore(a)||String(a.id).localeCompare(String(b.id)))[0]||null;
    if(!party.retreatPlan)party.retreatPlan={status:"rallying",startedTurn:Number(turn)||1,leaderId:leader?.id||null,rearGuardId:rearGuard?.id||null,
      entrance:{x:Number(entrance.x)||0,y:Number(entrance.y)||0},memberIds:retreaters.map(member=>member.id),rallyStalledTurns:0,lastRallyTurn:Number(turn)||1};
    else{
      party.retreatPlan.memberIds=retreaters.map(member=>member.id);
      if(!active.some(member=>member.id===party.retreatPlan.leaderId))party.retreatPlan.leaderId=leader?.id||null;
      if(!active.some(member=>member.id===party.retreatPlan.rearGuardId))party.retreatPlan.rearGuardId=rearGuard?.id||null;
    }
    for(const member of retreaters){member.retreating=true;member.retreatOrderTurn=Number(turn)||1;}
    party.ambushState=null;party.regroupState=null;party.mode="retreating";
    assignRaidRoutBehaviors(s,party,retreaters,turn);
    return clone(party.retreatPlan);
  }
  function ensureRaidPartyRegroupState(party,members,turn=1){
    if(!party)return null;
    const active=(members||[]).filter(member=>member&&member.status==="active"&&Number(member.hp??1)>0);
    const engagementId=party.engagementId||("turn-"+(Number(turn)||1));
    if(!party.regroupState||party.regroupState.engagementId!==engagementId){
      const leader=active.find(member=>member.id===party.leaderId)||active[0]||null;
      const rally=party.combatFormation?.[leader?.id]?.position||leader?.position||party.entrance||{x:0,y:0};
      party.regroupState={engagementId,phase:"forming",startedTurn:Number(turn)||1,leaderId:leader?.id||null,
        rallyPoint:{x:Number(rally.x)||0,y:Number(rally.y)||0},memberIds:active.map(member=>member.id),stalledTurns:0,lastProgressTurn:Number(turn)||1,fallback:false};
    }else party.regroupState.memberIds=active.map(member=>member.id);
    return party.regroupState;
  }

  function createRaidPartyAmbushPlan(party,members,target,turn=1,walkableTiles=[]){
    if(!party||!target?.position)return null;
    const active=(members||[]).filter(member=>member&&member.status==="active"&&Number(member.hp??1)>0&&
      (!member.spyMission||["returned","aborted","lost"].includes(member.spyMission.state)));
    if(active.length<2)return null;
    const pos={x:Number(target.position.x),y:Number(target.position.y)},vectors={N:{x:0,y:-1},E:{x:1,y:0},S:{x:0,y:1},W:{x:-1,y:0}};
    const face=vectors[String(target.facing||"N").toUpperCase()]||vectors.N,behind={x:pos.x-face.x,y:pos.y-face.y};
    const left={x:pos.x-face.y,y:pos.y+face.x},right={x:pos.x+face.y,y:pos.y-face.x},front={x:pos.x+face.x,y:pos.y+face.y};
    const dist=(a,b)=>Math.max(Math.abs(a.x-b.x),Math.abs(a.y-b.y)),candidateMap=new Map();
    for(let radius=1;radius<=3;radius++)for(let y=-radius;y<=radius;y++)for(let x=-radius;x<=radius;x++)if(Math.max(Math.abs(x),Math.abs(y))===radius){const p={x:pos.x+x,y:pos.y+y};candidateMap.set(p.x+","+p.y,p);}
    const walkableSet=Array.isArray(walkableTiles)&&walkableTiles.length?new Set(walkableTiles.map(p=>p.x+","+p.y)):null;
    const candidates=[...candidateMap.values()].filter(p=>(p.x!==pos.x||p.y!==pos.y)&&(!walkableSet||walkableSet.has(p.x+","+p.y)));
    const formationOf=m=>String(m.formation||m.commandedFormation||(m.behaviors||[]).find(v=>["backstab","flanker","frontline","head_on","midline","backline"].includes(v))||"midline");
    const rank=f=>f==="backstab"?0:f==="flanker"?1:["frontline","head_on"].includes(f)?2:f==="midline"?3:4;
    const assigned=new Set(),slots={};
    const ordered=active.slice().sort((a,b)=>rank(formationOf(a))-rank(formationOf(b))||String(a.id).localeCompare(String(b.id)));
    for(const member of ordered){
      const formation=formationOf(member),ranged=["backline","midline"].includes(formation)||["mage","ranged"].includes(String(member.role||"").toLowerCase()),range=ranged?2:1;
      const preferred=formation==="backstab"?[behind,left,right]:formation==="flanker"?[left,right,behind]:[front,left,right,behind];
      const preferredSet=new Set(preferred.map(p=>p.x+","+p.y));
      const score=p=>{
        const preferredIndex=preferred.findIndex(slot=>slot.x===p.x&&slot.y===p.y);
        const preferenceBonus=preferredIndex===0?-26:preferredIndex>0?-14:0;
        return Math.abs(dist(p,pos)-range)*12+dist(member.position||pos,p)*2+preferenceBonus;
      };
      const choice=candidates.filter(p=>!assigned.has(p.x+","+p.y)).sort((a,b)=>score(a)-score(b)||a.y-b.y||a.x-b.x)[0]||{...(member.position||pos)};
      assigned.add(choice.x+","+choice.y);slots[member.id]={...choice};member.ambushSlot={...choice};member.ambushReady=false;
      if(stealthTierIndex(member)>0&&(!member.spyMission||["returned","aborted","lost"].includes(member.spyMission.state))){
        member.stealthActive=true;member.stealthSource="ambush";member.stealthWasActive=true;member.stealthEffectiveTier=clamp(stealthTierIndex(member)+1,1,5);member.ambushDetected=false;
      }
    }
    party.ambushState={status:"preparing",targetId:String(target.id||"unknown"),targetName:target.name||"the target",targetPosition:pos,startedTurn:Number(turn)||1,preparingTurns:0,memberIds:active.map(m=>m.id),slots,readyMemberIds:[],readyTurn:null};
    party.mode="ambushing";return clone(party.ambushState);
  }
  function updateRaidPartyAmbushReadiness(party,members,turn=1){
    const state=party?.ambushState;if(!state||state.status!=="preparing")return {ready:false,status:state?.status||"idle",readyMemberIds:[]};
    const participantIds=new Set(state.memberIds||[]);
    const active=(members||[]).filter(m=>m&&participantIds.has(m.id)&&m.status==="active"&&Number(m.hp??1)>0);
    if(active.length<2||active.some(m=>m.ambushDetected)){state.status="compromised";state.compromisedTurn=Number(turn)||1;return {ready:false,status:state.status,readyMemberIds:[]};}
    state.memberIds=active.map(m=>m.id);const ready=[];
    for(const member of active){const slot=state.slots?.[member.id]||member.position,at=!!slot&&!!member.position&&member.position.x===slot.x&&member.position.y===slot.y;member.ambushReady=at;if(at)ready.push(member.id);}
    state.readyMemberIds=ready;
    if(ready.length===active.length){state.status="release_pending";state.readyTurn=Number(turn)||1;return {ready:true,status:state.status,readyMemberIds:ready};}
    return {ready:false,status:state.status,readyMemberIds:ready};
  }
  function activateRaidPartyAmbush(party,members,turn=1){
    const state=party?.ambushState;if(!state||state.status!=="release_pending"||Number(turn)<=Number(state.readyTurn))return false;
    state.status="released";state.releaseTurn=Number(turn)||1;party.mode="combat";
    for(const member of members||[])if(state.memberIds?.includes(member.id)&&member.status==="active"&&Number(member.hp??1)>0){
      member.ambushReady=true;member.cannotAttackUntilStanceEnds=false;
      if(stealthTierIndex(member)>0&&!member.ambushDetected){member.stealthActive=true;member.stealthSource="ambush";member.stealthWasActive=true;member.stealthEffectiveTier=clamp(stealthTierIndex(member)+1,1,5);}
    }
    return true;
  }

  const INVADER_OBJECTIVES=Object.freeze({
    dungeon_clear:{name:"Dungeon Clear",trapChance:.35,loot:1,combat:1},
    grinding:{name:"Grinding",trapChance:.35,loot:1.25,combat:1.2},
    vengeance:{name:"Vengeance",trapChance:.35,loot:.65,combat:2},
    looting:{name:"Looting",trapChance:.65,loot:3,combat:.35},
    exploration:{name:"Exploration",trapChance:.1,loot:1.1,combat:1},
    questing:{name:"Questing",trapChance:.35,loot:1,combat:1},
    dungeon_snipe:{name:"Dungeon Snipe",trapChance:.35,loot:0,combat:2.5},
    rescue_captive:{name:"Rescue Captive",trapChance:.05,loot:0,combat:.1},
    find_missing_adventurer:{name:"Find Missing Adventurer",trapChance:.1,loot:0,combat:.25}
  });
  function getInvaderPartyStatus(s){
    const members=(s.combat?.enemies||[]),active=members.filter(e=>e.status==="active"),remaining=members.filter(e=>["active","downed"].includes(e.status));
    const sum=(list,key)=>list.reduce((n,u)=>n+Math.max(0,Number(u[key])||0),0);
    const items=s.inventory?.items||[],inventoryCount=key=>items.filter(x=>x.key===key&&x.kind==="consumable").reduce((n,x)=>n+Math.max(0,Number(x.count)||0),0);
    const resourceMembers=members.filter(e=>["active","downed"].includes(e.status)),mana=sum(resourceMembers,"mana"),maxMana=sum(resourceMembers,"maxMana"),stamina=sum(resourceMembers,"stamina"),maxStamina=sum(resourceMembers,"maxStamina");
    const personalHealthPotions=sum(remaining,"healthPotions")+sum(remaining,"healingPotions")+sum(remaining,"hpPotions");
    const healthPotions=personalHealthPotions+inventoryCount("health_potion")+inventoryCount("minor_potion")+inventoryCount("healing_potion");
    const manaPotions=sum(resourceMembers,"manaPotions")+inventoryCount("mana_potion"),staminaPotions=sum(resourceMembers,"staminaPotions")+inventoryCount("stamina_potion");
    const injuries=remaining.flatMap(e=>(e.wounds||[]).map(w=>({memberId:e.id,memberName:e.name,...clone(w)})));
    const statusEffects=remaining.flatMap(e=>(e.statusEffects||[]).map(effect=>({memberId:e.id,memberName:e.name,...clone(effect)})));
    return {
      resources:{mana,maxMana,stamina,maxStamina,manaPotions,staminaPotions,healthPotions,totalPotions:manaPotions+staminaPotions+healthPotions},
      health:{membersRemaining:remaining.length,activeMembers:active.length,totalMembers:members.length,hpRemaining:sum(active,"hp")+remaining.filter(e=>e.status==="downed").reduce((n,e)=>n+Math.max(0,Number(e.downedHp)||0),0),maxHp:sum(remaining,"maxHp"),healthPotions,hasHealer:active.some(e=>e.role==="healer"||(e.behaviors||[]).includes("healer")),injuries,statusEffects,injuryCount:injuries.length,statusEffectCount:statusEffects.length,woundedMembers:remaining.filter(e=>(e.wounds||[]).length>0).length,affectedMembers:remaining.filter(e=>(e.statusEffects||[]).length>0).length}
    };
  }
  function setInvaderObjective(s,objective,quest=null){
    if(!INVADER_OBJECTIVES[objective])throw new Error("Unknown invading-party objective.");
    if(!s.combat?.active||!s.combat.partyState)throw new Error("There is no active invading party.");
    if(objective==="dungeon_snipe"&&!s.meta?.lastVengeanceFailed&&!ensureOrderSystems(s).lastVengeanceFailed)throw new Error("Dungeon Snipe is only available after a failed Vengeance raid.");
    if(objective==="dungeon_snipe"&&(s.combat.enemies||[]).some(e=>!(String(e.rank||"F").toUpperCase()==="S"||(String(e.rank||"F").toUpperCase()==="A"&&["healer","support"].includes(String(e.role||e.className||"").toLowerCase())))))throw new Error("Dungeon Snipe parties may contain only S-rank adventurers or A-rank healers/support.");
    const party=s.combat.partyState;if(objective==="rescue_captive"||objective==="find_missing_adventurer"){const temporary=(s.combat.temporaryCaptives||[]).find(p=>p.id===quest?.targetId||p.capturedFromId===quest?.targetId),prisoner=temporary||(s.prisoners||[]).find(p=>p.id===quest?.targetId||p.capturedFromId===quest?.targetId)||(objective==="find_missing_adventurer"?(s.prisonerHistory||[]).find(p=>p.id===quest?.targetId||p.capturedFromId===quest?.targetId):null)||(s.prisoners||[])[0];if(!prisoner)throw new Error(objective==="rescue_captive"?"There are no captives to rescue.":"There are no missing-adventurer leads to investigate.");party.rescueTargetId=prisoner.id;party.rescueTargetPosition=prisoner.position?{...prisoner.position}:{...(party.entrance||{x:0,y:0})};party.rescueCellId=prisoner.cellId||prisoner.reservedCellId||null;party.rescueProgressTurns=0;}else{party.rescueTargetId=null;party.rescueTargetPosition=null;party.rescueCellId=null;party.rescueProgressTurns=0;}party.objective=objective;party.quest=quest?clone(quest):null;party.target=null;party.stuckTurns=0;party.mode="explore";
    if(objective==="dungeon_snipe"){party.snipeAssignments=(s.combat.enemies||[]).map((e,i)=>({id:e.id,role:i<Math.ceil(s.combat.enemies.length*.7)?"core":"distraction"}));}
    addEvent(s,"combat","Invading party objective changed to "+INVADER_OBJECTIVES[objective].name+".");
    return {objective,quest:party.quest};
  }
  function initializeInvaderTestProgression(enemies){
    for(const unit of enemies||[]){unit.level=20;unit.characterLevel=20;}
    const skills=window.GameSkillSystem,catalogue=window.GameSkillCatalogue;
    if(!skills||!catalogue?.classes)return {initialized:0,available:false};
    const categoryByRole={tank:"Tank",melee:"Physical Fighter",rogue:"Physical Fighter",ranged:"Ranged Fighter",mage:"Mage",healer:"Healer",support:"Support"};
    const rosters=Object.values(catalogue.classes);
    let initialized=0;
    for(const unit of enemies||[]){
      const category=categoryByRole[unit.role]||"Physical Fighter";
      const roster=rosters.find(item=>item.category===category);
      if(!roster)continue;
      unit.level=20;unit.characterLevel=20;unit.combatClassName=roster.className;
      unit.classProgression={currentClassId:roster.classId,currentClassLevel:20,characterLevel:20,previousClasses:[],classUnlocks:[{classId:roster.classId,level:1}],unlockedSkills:[],unlockedPassives:[],unlockedUltimates:[],unlockedMilestones:[]};
      skills.advance(unit,20,catalogue,roster);
      initialized++;
    }
    return {initialized,available:true};
  }
  function startCombat(s, encounter="Dungeon Defense", options={}) {
    if(s.combat?.active) throw new Error("A combat encounter is already active.");
    ensureDemonLordRaceProgress(s.player);refreshDemonLordCurrentLight(s);
    if(options?.orderRaid){
      const selection=evaluateOrderRaidSelection(s,{orderRaid:true,dungeonRank:options.dungeonRank,availableAdventurers:options.availableAdventurers||options.adventurers||[],distance:options.distance,partySize:options.partySize,objective:options.objective,specialConditions:options.specialConditions});
      if(!selection.allowed)throw new Error(selection.openingAllowed===false?selection.openingReason:selection.quota.reason+" "+(selection.distance.allowed?"":"The dungeon is outside the permitted travel range."));
      options={...options,partySize:selection.partySize,adventurers:selection.roster};
    }
    const f=floor(s,"floor-1"), entrance=f.entrance||{x:0,y:0}, core=f.core||{x:9,y:9}, throne=s.dungeon.rooms.find(r=>r.floorId===f.id&&r.template==="throne_room")||{x:core.x-1,y:core.y};
    const walkable=[];
    for(let y=0;y<f.height;y++)for(let x=0;x<f.width;x++)walkable.push({x,y});
    const objective=options?.objective||"dungeon_clear";if(!INVADER_OBJECTIVES[objective])throw new Error("Unknown invading-party objective.");const rescuePrisoner=["rescue_captive","find_missing_adventurer"].includes(objective)?((s.prisoners||[]).find(p=>p.id===options?.quest?.targetId||p.capturedFromId===options?.quest?.targetId)||(objective==="find_missing_adventurer"?(s.prisonerHistory||[]).find(p=>p.id===options?.quest?.targetId||p.capturedFromId===options?.quest?.targetId):null)||(s.prisoners||[])[0]):null;if(["rescue_captive","find_missing_adventurer"].includes(objective)&&!rescuePrisoner)throw new Error(objective==="rescue_captive"?"There are no permanent captives to rescue.":"There are no missing-adventurer leads to investigate.");if(objective==="vengeance"&&!ensureOrderSystems(s).vengeance?.active)throw new Error("A global Vengeance operation must be active before deploying its raids.");if(objective==="dungeon_snipe"&&!s.meta?.lastVengeanceFailed&&!ensureOrderSystems(s).lastVengeanceFailed)throw new Error("Dungeon Snipe is only available after a failed Vengeance raid.");const hasTwelveInvaderLimit=(s.dungeon.conditions||[]).some(c=>c.key==="invader_limit_12");const divineWarOverride=options?.divineWar===true&&options?.ignoreDungeonInvaderRestrictions===true;const configuredPartyLimit=divineWarOverride?Math.max(100,Array.isArray(options?.adventurers)?options.adventurers.length:0):(hasTwelveInvaderLimit?12:100);const requestedPartySize=Math.floor(Number(options?.partySize)||configuredPartyLimit);const partyLimit=divineWarOverride?Math.max(2,requestedPartySize):clamp(requestedPartySize,2,configuredPartyLimit);
    const deploymentRoster=(Array.isArray(options.adventurers)?options.adventurers:[]).slice(0,partyLimit);
    const deploymentPartyCounts=new Map();
    for(const member of deploymentRoster){const key=member.partyId||"legacy-deployment";deploymentPartyCounts.set(key,(deploymentPartyCounts.get(key)||0)+1);}
    const stackCount=deploymentPartyCounts.size
      ?[...deploymentPartyCounts.values()].reduce((total,count)=>total+Math.ceil(count/4),0)
      :Math.ceil(partyLimit/4);
    const humanTiles=[];
    const blockedStart=p=>s.dungeon.rooms.some(r=>r.floorId===f.id&&r.x===p.x&&r.y===p.y&&(r.blocking||r.template==="wall"));
    // Spawn four compact stacks instead of putting four backliners together
    // in the third tile (which exceeds the two-backliner stack limit).
    const preferredStarts=options?.urbanAssault?[
      {x:core.x-1,y:core.y},{x:core.x-2,y:core.y},
      {x:core.x-1,y:core.y-1},{x:core.x-2,y:core.y+1},
      {x:core.x-3,y:core.y},{x:core.x-3,y:core.y+1},
      {x:core.x-3,y:core.y-1}
    ]:[
      {x:entrance.x+1,y:entrance.y},{x:entrance.x+2,y:entrance.y},
      {x:entrance.x+1,y:entrance.y+1},{x:entrance.x+2,y:entrance.y+1},
      {x:entrance.x,y:entrance.y+1},{x:entrance.x+1,y:entrance.y+2},
      {x:entrance.x+2,y:entrance.y+2}
    ];
    for(const p of preferredStarts){
      if(humanTiles.length>=stackCount)break;
      if(p.x<0||p.y<0||p.x>=f.width||p.y>=f.height||blockedStart(p)||
        p.x===entrance.x&&p.y===entrance.y||p.x===core.x&&p.y===core.y||
        humanTiles.some(q=>q.x===p.x&&q.y===p.y))continue;
      humanTiles.push(p);
    }
    while(humanTiles.length<stackCount){
      const p=walkable.filter(p=>!blockedStart(p)&&!(p.x===entrance.x&&p.y===entrance.y)&&!(p.x===core.x&&p.y===core.y)&&!humanTiles.some(q=>q.x===p.x&&q.y===p.y))
        .sort((a,z)=>Math.max(Math.abs(a.x-entrance.x),Math.abs(a.y-entrance.y))-Math.max(Math.abs(z.x-entrance.x),Math.abs(z.y-entrance.y)))[0];
      if(!p)break;humanTiles.push(p);
    }
    const roles=["tank","melee","rogue","ranged","mage","healer","support"],names={tank:"Human Tank",melee:"Human Melee Fighter",rogue:"Human Rogue",ranged:"Human Ranged Fighter",mage:"Human Mage",healer:"Human Healer",support:"Human Support"};
    const colors=["red","blue","green","yellow","white","black","purple","pink"];
    // Generic fallback invaders use neutral role-based behavior; persistent named adventurers
    // use their class personality averaged with their veterancy personality.
    const humanBaseHp=Math.max(1,Number(HUMAN_BASE_DEFINITION.hp)||65);
    const behaviorSets={
      tank:["frontline","defensive"],melee:["head_on","balanced"],rogue:["backstab","offensive"],ranged:["backline","offensive"],
      mage:["midline","magic"],healer:["backline","healer"],support:["midline","buffer"]
    };
    const enemies=[];
    for(let rosterIndex=0;rosterIndex<partyLimit;rosterIndex++){
      const role=roles[rosterIndex%roles.length],hp=humanBaseHp,index=Math.floor(rosterIndex/4);
      enemies.push({id:uid("human"),creatureDefinitionId:HUMAN_BASE_DEFINITION.id,baseXP:Number(HUMAN_BASE_DEFINITION.baseXP),
        name:names[role],role,className:role,formation:role==="rogue"?"backstab":undefined,behaviors:[...behaviorSets[role]],orders:role==="rogue"?"ambush":"guard",stealthTier:0,stealthActive:role==="rogue",stealthSource:role==="rogue"?"ambush":null,stealthEffectiveTier:role==="rogue"?1:0,stealthWasActive:role==="rogue",facing:"S",race:"Human",species:HUMAN_BASE_DEFINITION.species,isAdventurer:true,sex:rosterIndex%2===0?"Male":"Female",age:18+((rosterIndex*7+index*3)%43),size:Number(HUMAN_BASE_DEFINITION.size)||1,totalSize:Number(HUMAN_BASE_DEFINITION.size)||1,maxStack:5,poise:10,baseSpeed:Number(HUMAN_BASE_DEFINITION.speed)||25,elementalAffinity:ELEMENTS[rosterIndex%ELEMENTS.length],attackElement:null,elementalAttacks:[],hp:objective==="dungeon_snipe"?Math.ceil(hp*1.5):hp,maxHp:objective==="dungeon_snipe"?Math.ceil(hp*1.5):hp,stamina:objective==="dungeon_snipe"?75:50,maxStamina:objective==="dungeon_snipe"?75:50,baseMaxStamina:objective==="dungeon_snipe"?75:50,staminaPotionsUsed:0,staminaPotions:1,mana:objective==="dungeon_snipe"?150:100,maxMana:objective==="dungeon_snipe"?150:100,manaPotions:1,damage:Number(HUMAN_BASE_DEFINITION.damage)||1,baseDamage:Number(HUMAN_BASE_DEFINITION.damage)||1,isHumanoid:true,canUseWeapons:true,range:role==="mage"||role==="ranged"?2:1,reviveRange:role==="healer"?3:0,color:colors[rosterIndex%colors.length],rank:"E",status:"active",position:{x:entrance.x,y:entrance.y}});
      assignPreferredWeaponLoadout(enemies[enemies.length-1]);
    }
    if(options?.orderRaid||objective==="dungeon_snipe"||(Array.isArray(options?.adventurers)&&options.adventurers.length)){
      const roster=objective==="dungeon_snipe"?orderSnipeRoster(options?.adventurers||[],partyLimit):(options?.adventurers||[]).slice(0,partyLimit);
      if(!roster.length)throw new Error("ORDER could not assemble an eligible adventurer party from the available local roster.");
      enemies.splice(0,enemies.length,...roster.map((u,i)=>({...clone(u),id:u.id||uid("order-adventurer"),creatureDefinitionId:u.creatureDefinitionId||HUMAN_BASE_DEFINITION.id,baseXP:Number.isFinite(Number(u.baseXP))?Number(u.baseXP):Number(HUMAN_BASE_DEFINITION.baseXP),rank:String(u.rank||"F").toUpperCase(),isAdventurer:true,race:u.race||"Human",species:u.species||HUMAN_BASE_DEFINITION.species,baseSpeed:Number(u.baseSpeed)||Number(HUMAN_BASE_DEFINITION.speed)||25,attackElement:null,role:u.role||u.className||"melee",className:u.className||u.role||"melee",status:"active",position:{x:entrance.x,y:entrance.y},hp:Number(u.hp)||Number(u.maxHp)||humanBaseHp,maxHp:Number(u.maxHp)||Number(u.hp)||humanBaseHp,damage:Number(u.damage??HUMAN_BASE_DEFINITION.damage??1),baseDamage:Number(u.baseDamage??u.damage??HUMAN_BASE_DEFINITION.damage??1),elementalAffinity:u.elementalAffinity||"dark",size:Number(u.size)||Number(HUMAN_BASE_DEFINITION.size)||1,totalSize:Number(u.size)||Number(HUMAN_BASE_DEFINITION.size)||1,maxStack:5,poise:10,behaviors:Array.isArray(u.behaviors)?u.behaviors:(behaviorSets[u.role||u.className]||[])})));
    }
    // Mandatory pre-combat check-and-pass. Reorganize all members before the
    // combat state is exposed; each party receives its own stacks of up to four members.
    const organizeOneInvadingParty=(members,stackOffset=0)=>{
      const count=Math.ceil(members.length/4),groups=Array.from({length:count},()=>[]);
      const kind=u=>formationKind(u);
      const front=members.filter(u=>kind(u)==="frontline");
      const back=members.filter(u=>kind(u)==="backline");
      const middle=members.filter(u=>!["frontline","backline"].includes(kind(u)));
      const takeBalanced=(pool,category)=>{
        for(const unit of pool){
          const eligible=groups.map((g,i)=>({g,i})).filter(({g})=>g.length<4&&(category==="frontline"?g.filter(u=>kind(u)==="frontline").length<2:category==="backline"?g.filter(u=>kind(u)==="backline").length<2:true));
          eligible.sort((a,b)=>a.g.length-b.g.length||a.i-b.i);
          if(!eligible.length)break;
          eligible[0].g.push(unit);
        }
      };
      for(let i=0;i<count;i++){const unit=front.shift();if(unit)groups[i].push(unit);}
      takeBalanced(front,"frontline");
      for(let i=0;i<count;i++){const unit=back.shift();if(unit&&groups[i].length<4)groups[i].push(unit);}
      takeBalanced(back,"backline");
      for(const group of groups)while(group.length<4&&middle.length)group.push(middle.shift());
      for(const group of groups){
        if(group.some(u=>kind(u)==="frontline"))continue;
        const candidate=group.find(u=>kind(u)!=="backline")||group[0];
        if(candidate){candidate.formation="frontline";candidate.organizedFrontline=true;}
      }
      groups.forEach((group,index)=>{
        const frontUnits=group.filter(u=>kind(u)==="frontline");
        const backUnits=group.filter(u=>kind(u)==="backline");
        const middleUnits=group.filter(u=>!["frontline","backline"].includes(kind(u)));
        const frontSlots=[...frontUnits,...middleUnits].slice(0,2);
        const rearSlots=[...backUnits,...middleUnits.filter(u=>!frontSlots.includes(u)),...frontUnits.filter(u=>!frontSlots.includes(u))].slice(0,2);
        [...frontSlots.map(u=>[u,"frontline"]),...rearSlots.map(u=>[u,"backline"])].forEach(([unit,slot])=>{unit.stackPosition=slot;unit.stackIndex=stackOffset+index;});
        const tile=humanTiles[stackOffset+index]||humanTiles[humanTiles.length-1]||entrance;
        group.forEach(unit=>{unit.position={x:tile.x,y:tile.y};});
      });
      return groups;
    };
    const organizeInvadingParty=members=>{
      const byParty=new Map();
      for(const member of members){const key=member.partyId||"legacy-deployment";if(!byParty.has(key))byParty.set(key,[]);byParty.get(key).push(member);}
      const organized=[];let stackOffset=0;
      for(const partyMembers of byParty.values()){
        const groups=organizeOneInvadingParty(partyMembers,stackOffset);
        organized.push(...groups);stackOffset+=groups.length;
      }
      return organized;
    };
    const organizedStacks=organizeInvadingParty(enemies);
    if(organizedStacks.some(group=>!group.length||group.length>4||group.some(member=>(member.partyId||"legacy-deployment")!==(group[0].partyId||"legacy-deployment"))))throw new Error("Invading party organization failed the independent party-stack check.");
    if(organizedStacks.some(group=>!group.some(u=>formationKind(u)==="frontline")))throw new Error("Invading party organization failed the frontline check.");
    bReset: {
      const coreUnit={id:"dungeon-core",name:"Dungeon Core",size:10,totalSize:10,maxStack:1,poise:100,battlePoints:battlePointsForSize(10),elementalAffinity:"dark",attackElement:null,elementalAttacks:[],hp:1,maxHp:1,status:"active",position:{x:core.x,y:core.y}};
      const partyMemberGroups=new Map();
      for(const member of enemies){const key=member.partyId||"legacy-deployment";if(!partyMemberGroups.has(key))partyMemberGroups.set(key,[]);partyMemberGroups.get(key).push(member);}
      const partyLeaderStates={};
      for(const [partyId,members] of partyMemberGroups){
        const persistentParty=s.world?.order?.namedAdventurers?.parties?.[partyId]||null;
        const groupLeader=members.find(member=>member.id===persistentParty?.leaderId&&member.status==="active")||members.find(member=>member.status==="active")||members[0];
        partyLeaderStates[partyId]={partyId,memberIds:members.map(member=>member.id),leaderId:groupLeader?.id||null,leaderDeaths:0,recentDeaths:[],dutyAssignments:{},
          doctrineLeaderId:null,leaderProfile:groupLeader?clone(normalizePlaystyle(groupLeader.playstyle||{}).party_leadership):{},leaderDoctrine:null};
      }
      const primaryPartyId=partyMemberGroups.keys().next().value||null;
      const leader=enemies.find(member=>member.id===partyLeaderStates[primaryPartyId]?.leaderId)||enemies[0];
      const initialBP=battlePointsForSize(s.player.size);
      if(!options?.orderRaid&&!options?.adventurers)initializeInvaderTestProgression(enemies);
      if(window.GameClassCatalog?.classes)attachClassPlaystyles(enemies,window.GameClassCatalog);
    s.combat={active:true,name:encounter,turn:1,bp:initialBP,bpMax:initialBP,round:1,floorId:f.id,playerPosition:s.player?.position&&(!s.player.currentFloorId||s.player.currentFloorId===f.id)?{x:s.player.position.x,y:s.player.position.y}:{x:throne.x,y:throne.y},mapWidth:f.width,mapHeight:f.height,coreUnit,cores:[coreUnit],enemies,log:[],dungeonOwnerDemonLordId:String(options.dungeonOwnerDemonLordId||options.trapOwner?.id||s.player?.id||"player"),territoryId:String(options.territoryId||options.battleTileId||s.player?.territory?.id||""),targetSite:options.targetSite?clone(options.targetSite):null,trapOwner:options.trapOwner||null,
        allyStartPositions:Object.fromEntries(s.units.filter(u=>u.status==="active"&&u.position&&u.floorId===f.id).map(u=>[u.id,{position:{...u.position},facing:u.facing||"N"}])),
        playerFacing:"N",movementMode:options?.sprint?"sprint":"walk",sprintAvailable:true,sprintAllies:!!options?.sprintAllies,sprintInvaders:!!options?.sprintInvaders,openingSprintPending:!!(options?.sprintAllies||options?.sprintInvaders),movementLocked:false,partyState:{objective,orderRaid:!!options.orderRaid,missionSource:options.missionSource||null,countryId:options.countryId||enemies.find(member=>member.countryId)?.countryId||null,guildId:options.guildId||null,initialLivingVassalIds:(s.vassals||[]).filter(v=>!["dead","defeated","captured"].includes(v.status)).map(v=>v.id),dungeonRank:options?.dungeonRank||null,dungeonId:options?.dungeonId||options?.dungeonKey||s.player?.territory?.id||"player-dungeon",quest:options?.quest?clone(options.quest):null,engagementId:null,country:options?.country||ensureOrderSystems(s).vengeance?.hostCountry||s.player?.territory?.country||null,hostCountry:ensureOrderSystems(s).vengeance?.hostCountry||null,vengeanceCampaignId:ensureOrderSystems(s).vengeance?.id||null,mode:"explore",visited:[],target:null,stuckTurns:0,entrance:{...entrance},primaryPartyId,partyLeaderStates,leaderId:leader?.id||null,leaderGoal:options?.leaderGoal||({grinding:"exp_farm",looting:"loot",rescue_captive:"rescue",find_missing_adventurer:"investigate",vengeance:"vengeance",dungeon_clear:"dungeon_clear",exploration:"exploration",questing:"questing",dungeon_snipe:"dungeon_snipe"}[objective]||"dungeon_clear"),leaderProfile:normalizePlaystyle(leader?.playstyle||{}).party_leadership,leaderDoctrine:null,doctrineLeaderId:null,leaderDeaths:0,recentDeaths:[],enemyKills:0,lootCollected:[],retreatReason:null,escapedIds:[],discoveries:[],trapsAttempted:[],trapsTriggered:[],questCompleted:false,rescueTargetId:rescuePrisoner?.id||null,rescueTargetPosition:rescuePrisoner?.position?{...rescuePrisoner.position}:{x:throne.x,y:throne.y},rescueCellId:rescuePrisoner?.cellId||rescuePrisoner?.reservedCellId||null,rescueProgressTurns:0,snipeAssignments:objective==="dungeon_snipe"?enemies.map((e,i)=>({id:e.id,role:i<Math.ceil(enemies.length*.7)?"core":"distraction"})):[]}};
      ensureRelationships(s);s.combat.relationships=s.relationships;
    }
    s.player.position={...s.combat.playerPosition};seedCombatThreatLedgers(s.combat,s.player,s.units.filter(u=>u.status==="active"&&u.floorId===f.id));for(const unit of [s.player,...s.combat.enemies,...s.units.filter(u=>u.status==="active"&&u.floorId===f.id)])applyExtremeLightEffects(s,s.combat,unit);
    addEvent(s,"combat",`Dungeon defense started on ${f.name}. Twelve human intruders entered the dungeon.`);
    return clone(s.combat);
  }
  function demonLordIsInCombat(s,b=s.combat){if(!b?.active)return false;const distance=(a,c)=>Math.max(Math.abs(a.x-c.x),Math.abs(a.y-c.y));const enemies=(b.enemies||[]).filter(e=>e.status==="active"&&e.hp>0&&!e.retreating);const withinAttackRange=enemies.some(e=>{const behaviors=e.behaviors||[],formation=behaviors.find(v=>["frontline","midline","backline","head_on"].includes(v)),style=behaviors.find(v=>["balanced","power","dexterity","magic"].includes(v));let reach=e.range||((e.role==="mage"||e.role==="ranged")?2:1);if(formation==="frontline"||formation==="head_on")reach=1;if(formation==="midline")reach=Math.max(2,reach);if(formation==="backline"||style==="magic")reach=Math.max(3,reach);return distance(e.position,b.playerPosition)<=reach&&hasClearShot(s,b,e.position,b.playerPosition);});const recentlyDamaged=Number.isFinite(b.playerLastDamagedTurn)&&b.turn-b.playerLastDamagedTurn<=1;const recentlyDealt=enemies.some(e=>(Number.isFinite(e.lastDamageDealtTurn)&&b.turn-e.lastDamageDealtTurn<=1)||(Number.isFinite(e.lastDamagedTurn)&&b.turn-e.lastDamagedTurn<=1));return withinAttackRange||recentlyDamaged||recentlyDealt;}
  function combatMovePlayer(s,direction,options={}) {
    const b=s.combat;if(!b?.active)throw new Error("There is no active combat.");
    if(s.player.downedShock)throw new Error("You are in down shock and cannot act until you recover.");
    if(!["forward","back","up","down","left","right"].includes(direction))throw new Error("Choose a valid adjacent direction.");
    const inCombat=demonLordIsInCombat(s,b);if(hasStatus(s.player,"rooted")||hasStatus(s.player,"frozen")||statusAmount(s.player,"petrified")>=66)throw new Error("Your status prevents movement.");if(b.movementLocked&&inCombat)throw new Error("You are recovering from an overcommitted movement and cannot move this turn.");
    const delta={forward:[0,-1],up:[0,-1],back:[0,1],down:[0,1],left:[-1,0],right:[1,0]}[direction];
    const sprint=!!options.sprint;
    const inPartyCombat=inCombat;
    if(isPlayerTrapDisarmLocked(b,"player"))throw new Error("You are spending this turn disarming a trap and cannot move.");
    s.player.position={...b.playerPosition};
    const playerTrapKnowledge=ensurePlayerTrapKnowledge(s);
    const newlyDetected=detectAdjacentDungeonTraps(s,b,[s.player,...s.units.filter(unit=>unit.status==="active"&&unit.hp>0&&unit.floorId===b.floorId)],playerTrapKnowledge,"combat:"+String(b.turn),{floorId:b.floorId});
    if(newlyDetected.length)throw new Error("Your party detected a trap one tile away. Disarm it or choose another route.");
    const steps=sprint?2:1,profile=movementProfile(s.player);
    const path=Array.from({length:steps},(_,i)=>({x:b.playerPosition.x+delta[0]*(i+1),y:b.playerPosition.y+delta[1]*(i+1)}));
    b.playerFacing=facingForDirection(direction);
    let allEmptySpace=true;
    for(let i=0;i<path.length;i++){
      const p=path[i],previous=i?path[i-1]:b.playerPosition;
      if(p.x<0||p.y<0||p.x>=b.mapWidth||p.y>=b.mapHeight)throw new Error("You cannot move beyond the dungeon map.");
      if(b.enemies.some(e=>e.status==="active"&&e.position.x===p.x&&e.position.y===p.y))return {x:b.playerPosition.x,y:b.playerPosition.y,blocked:true};
      const trap=activeDungeonTrapAt(s,b.floorId,p);
      if(trap&&playerTrapKnowledge.knownTrapIds.includes(trap.id))throw new Error("Your party knows about that active trap. Disarm it or go around.");
      if(trap&&sprint)throw new Error("A trap corridor interrupts a dash. Walk one tile at a time so the trap cannot be bypassed.");
      if(!movementTileRule(s,b,previous,p,delta[0],delta[1]))allEmptySpace=false;
    }
    // The Demon Lord always pays 1 BP to walk one tile. A dash is a
    // normal first tile plus a 2-BP second tile (3 BP total).
    const terrainProfiles=path.map((p,i)=>movementTerrainProfile(s,b,i?path[i-1]:b.playerPosition,p));
    const terrainMultiplier=Math.max(...terrainProfiles.map(v=>v.stamina));
    const bpCost=path.reduce((sum,p,i)=>sum+(sprint?(i===0?1:2):1)*movementTerrainProfile(s,b,i?path[i-1]:b.playerPosition,p).bp,0);
    const staminaCost=inPartyCombat?(allEmptySpace?profile.emptyTileStamina*steps:(sprint?profile.sprintStamina:profile.walkStamina))*terrainMultiplier:0;
    const actualBPCost=inPartyCombat?bpCost:0;
    if(inPartyCombat&&Number(s.player.stamina??effectiveMaxStamina(s.player))<staminaCost)throw new Error("Not enough stamina to move.");
    if(inPartyCombat&&b.bp<actualBPCost){
      if(profile.name!=="Super slow")throw new Error("Not enough Battle Points to move.");
      b.movementLockedNextTurn=true;b.movementLocked=true;b.bp=0;
      if(inPartyCombat)s.player.stamina=Math.max(0,Number(s.player.stamina??effectiveMaxStamina(s.player))-staminaCost);
      b.playerPosition=path[path.length-1];s.player.position={...b.playerPosition};s.player.currentFloorId=b.floorId;s.player.currentLightLevel=lightLevelAt(s,b.playerPosition,b.floorId);if(s.player.currentLightLevel>4)s.player.vampiricDarknessTurns=0;applyExtremeLightEffects(s,b,s.player);
      b.log.unshift("Demon Lord committed to an overlong movement, spending all remaining BP. Movement recovery will prevent movement next turn and halve that turn's BP.");
      return clone(b.playerPosition);
    }
    if(inPartyCombat){b.bp=Math.max(0,Math.round((b.bp-actualBPCost)*100)/100);s.player.stamina=Math.max(0,Number(s.player.stamina??effectiveMaxStamina(s.player))-staminaCost);}
    b.playerPosition=path[path.length-1];s.player.position={...b.playerPosition};s.player.currentFloorId=b.floorId;s.player.currentLightLevel=lightLevelAt(s,b.playerPosition,b.floorId);if(s.player.currentLightLevel>4)s.player.vampiricDarknessTurns=0;
    const enteredTrap=activeDungeonTrapAt(s,b.floorId,b.playerPosition);if(enteredTrap)triggerDungeonTrap(s,b,s.player,enteredTrap);
    b.log.unshift("Demon Lord "+(sprint?"dashed two tiles":"walked one tile")+(inPartyCombat?" · "+actualBPCost+" BP · "+staminaCost+" stamina.":" · exploration movement (no BP or stamina cost)."));
    return clone(b.playerPosition);
  }
  function rollDungeonChestLoot(s) {
    const inv=s.inventory||(s.inventory={items:[],materials:{},gold:0,silver:0,copper:0});
    inv.gold=Math.max(0,Number(inv.gold)||0);inv.silver=Math.max(0,Number(inv.silver)||0);inv.copper=Math.max(0,Number(inv.copper)||0);
    const categoryRoll=Math.random();
    let category=categoryRoll<.70?"gold":categoryRoll<.95?"junk":"item";
    if(category==="gold"&&inv.gold>0){
      const fraction=.01+.19*Math.pow(Math.random(),2.4);
      const amount=Math.max(1,Math.min(inv.gold,Math.floor(inv.gold*fraction)));
      inv.gold-=amount;
      return {type:"gold",amount,label:amount.toLocaleString()+" Gold Zenny"};
    }
    if(category==="item"){
      const pool=Array.isArray(inv.offerPool)?inv.offerPool.filter(x=>(Number(x.count)||0)>0):[];
      if(pool.length){
        const totalAP=pool.reduce((sum,x)=>sum+Math.max(1,Number(x.apCost)||1)*Math.max(0,Number(x.count)||0),0);
        const weights=pool.map(x=>Math.max(0,Number(x.count)||0)*Math.max(0,totalAP-Math.max(1,Number(x.apCost)||1)));
        const total=weights.reduce((a,v)=>a+v,0);
        let roll=Math.random()*(total||pool.reduce((sum,x)=>sum+Math.max(0,Number(x.count)||0),0)),chosen=pool[pool.length-1];
        for(let i=0;i<pool.length;i++){roll-=total?weights[i]:Math.max(0,Number(pool[i].count)||0);if(roll<0){chosen=pool[i];break;}}
        chosen.count=Math.max(0,(Number(chosen.count)||0)-1);
        inv.offerPool=pool.filter(x=>(Number(x.count)||0)>0);
        return {type:"item",catalogId:chosen.catalogId,name:chosen.name,label:chosen.name};
      }
    }
    return {type:"junk",name:"Dungeon Junk",label:"Dungeon Junk"};
  }
  function updateBattleClearState(b) {
    const cleared=b.enemies.every(e=>["defeated","captured","escaped","dead"].includes(e.status));
    if(cleared&&b.partyState&&Array.isArray(b.partyState.lootCollected)&&b.partyState.lootCollected.length&&!b.partyState.lootStatus){
      b.partyState.lootStatus=(b.partyState.escapedIds||[]).length?"retained_by_party":"lost_on_party_wipe";
      b.log.unshift(b.partyState.lootStatus==="retained_by_party"?"The surviving party escaped with its collected loot.":"The party was wiped out; its collected loot was lost.");
    }
    if(cleared&&!b.infiniteBP){b.infiniteBP=true;b.bp=Number.MAX_SAFE_INTEGER;b.bpMax=Number.MAX_SAFE_INTEGER;b.log.unshift("All enemies have fled, died, or been captured. Battle Points are now unlimited. Choose End Battle when ready.");}
    return cleared;
  }
  function expireDownedEnemies(s,b) {
    for(const enemy of b.enemies){if(enemy.status!=="downed")continue;const downedAt=Number.isFinite(enemy.downedAtTurn)?enemy.downedAtTurn:b.turn;
      if(b.turn-downedAt>=3){enemy.status="defeated";enemy.hp=0;enemy.icon="💀";enemy.expiredAfterDowned=true;s.player.kills.players++;awardCombatKillXP(s,b,enemy);
        if(b.partyState){
          b.partyState.recentDeaths=[...(b.partyState.recentDeaths||[]),{turn:b.turn,id:enemy.id}];
          if(enemy.id===b.partyState.leaderId){
            b.partyState.leaderDeaths=(b.partyState.leaderDeaths||0)+1;
            const successor=b.enemies.find(e=>e.id!==enemy.id&&e.status==="active"&&e.hp>0);
            b.partyState.leaderId=successor?.id||null;
            b.log.unshift(successor?successor.name+" became the new party leader.":"The human party has no eligible leader remaining.");
            if(b.partyState.leaderDeaths>=3)b.partyState.retreatReason="Three party leaders were killed.";
          }
        }
        b.log.unshift(enemy.name+" died after remaining downed for three battle turns.");
      }}
    updateBattleClearState(b);
  }

  const PRISON_CELL_CAPACITY=8;
  function ensurePrisonerSystems(s){
    s.prisoners=Array.isArray(s.prisoners)?s.prisoners:[];
    s.prisonerHistory=Array.isArray(s.prisonerHistory)?s.prisonerHistory:[];
    s.prisonerSystem=s.prisonerSystem&&typeof s.prisonerSystem==="object"?s.prisonerSystem:{};
    s.prisonerSystem.lastProcessedDay=Math.max(0,Math.floor(Number(s.prisonerSystem.lastProcessedDay)||0));
    s.prisonerSystem.lastWillActionDay=Math.max(0,Math.floor(Number(s.prisonerSystem.lastWillActionDay)||0));
    for(const p of s.prisoners){if(!p||typeof p!=="object")continue;if(!Number.isFinite(Number(p.will)))p.will=100;if(!Number.isFinite(Number(p.hunger)))p.hunger=3;p.hunger=clamp(Number(p.hunger),0,3);if(!p.status)p.status="prisoner";if(!p.cellId)p.legacyHolding=true;}
    return s.prisonerSystem;
  }
  function prisonCellRooms(s){return (s.dungeon?.rooms||[]).filter(room=>room.template==="prison_cell");}
  function prisonCellOccupancy(s,cellId){return (s.prisoners||[]).filter(p=>p.cellId===cellId).length;}
  function findAvailablePrisonCell(s){ensurePrisonerSystems(s);for(const cell of prisonCellRooms(s))if(prisonCellOccupancy(s,cell.id)<PRISON_CELL_CAPACITY)return cell;return null;}
  function createTemporaryCaptiveRecord(s,battle,target,witnessIds=[],extra={}){
    const countryId=target.countryId||battle.partyState?.countryId||null,countryName=target.country||target.countryName||battle.partyState?.country||battle.partyState?.hostCountry||null,registry=s.world?.order?.namedAdventurers,country=registry?.countries?.[countryId]||Object.values(registry?.countries||{}).find(c=>c.name===countryName),resolvedCountryId=country?.id||countryId;
    return {id:uid("prisoner"),capturedFromId:target.id,capturedInEngagementId:battle.partyState?.engagementId||null,name:target.name,role:target.role,color:target.color,rank:target.rank,overallRank:target.overallRank||target.rank,level:Number(target.level||target.characterLevel)||1,status:"temporary_capture",capturedAtTurn:s.meta.turn,capturedDay:s.meta.day||1,countryId:resolvedCountryId,countryName:country?.name||countryName||null,partyId:target.partyId||battle.partyState?.primaryPartyId||null,floorId:battle.floorId,position:{...target.position},captureWitnessed:witnessIds.length>0,witnessIds:[...witnessIds],witnessCountryIds:resolvedCountryId?[...new Set([resolvedCountryId,...Object.values(registry?.countries||{}).filter(other=>{if(!other?.id||other.id===resolvedCountryId)return false;const forward=String(country?.relationships?.[other.id]||country?.relationship||"").toLowerCase(),reverse=String(other.relationships?.[resolvedCountryId]||other.relationship||"").toLowerCase();return ["friendly","cooperative","allied"].includes(forward)&&["friendly","cooperative","allied"].includes(reverse);}).map(other=>other.id)])]:[],will:100,hunger:3,character:clone(target),...extra};
  }
  function addPrisonerHistory(s,p,status="held",extra={}){
    ensurePrisonerSystems(s);
    let entry=s.prisonerHistory.find(item=>item.id===p.id||item.capturedFromId===p.capturedFromId);
    if(!entry){entry={...clone(p),actualStatus:status,history:[]};s.prisonerHistory.push(entry);}
    entry.actualStatus=status;entry.lastStatusTurn=s.meta?.turn||1;entry.lastStatusDay=s.meta?.day||1;entry.history=Array.isArray(entry.history)?entry.history:[];entry.history.unshift({status,turn:s.meta?.turn||1,day:s.meta?.day||1,...clone(extra)});if(entry.history.length>50)entry.history.length=50;
    Object.assign(entry,clone(extra));return entry;
  }
  function setPrisonerFate(s,p,status,extra={}){if(!p)return null;p.actualStatus=status;p.lastStatusTurn=s.meta?.turn||1;p.lastStatusDay=s.meta?.day||1;return addPrisonerHistory(s,p,status,extra);}
  function recordPrisonerDeath(s,p,reason="executed"){
    const id=p?.capturedFromId||p?.character?.id||p?.snapshot?.id,registry=s.world?.order?.namedAdventurers;
    if(id&&(registry?.adventurers?.[id]||registry?.governmentHeads?.[id])&&registry.adventurers?.[id]?.status!=="dead"&&registry.governmentHeads?.[id]?.status!=="dead"){
      try{recordAdventurerDeaths(s,[id],{witnessedByPartyMembers:false,dungeonId:s.combat?.partyState?.dungeonId});}catch(error){}
    }
    updateCapturedCharacterStatus(s,p,"dead",{hp:0,available:false});
    return id||null;
  }
  function updateCapturedCharacterStatus(s,p,status,options={}){
    const id=p?.capturedFromId||p?.character?.id||p?.snapshot?.id;if(!id)return null;
    const registry=s.world?.order?.namedAdventurers,char=registry?.adventurers?.[id]||registry?.governmentHeads?.[id]||p.character||p.snapshot;
    if(char){char.status=status;if(options.hp!==undefined)char.hp=options.hp;if(options.available!==undefined)char.availableForAdventure=!!options.available;if(status==="dead"){char.availableForAdventure=false;char.deathDay=s.meta?.day||1;}}
    const live=s.combat?.enemies?.find(member=>member.id===id);if(live){live.status=status;if(options.hp!==undefined)live.hp=options.hp;}
    return char||live||null;
  }
  function prisonerRelationChanges(s,p,scale=1){
    const id=p.capturedFromId||p.character?.id,registry=ensureOrderSystems(s).namedAdventurers,party=registry.parties?.[p.partyId]||Object.values(registry.parties||{}).find(item=>(item.memberIds||[]).includes(id)),memberIds=[...new Set([...(party?.memberIds||[]),id].filter(Boolean))],country=registry.countries?.[p.countryId],leader=registry.governmentHeads?.[country?.leaderId]||registry.adventurers?.[country?.leaderId];
    for(const memberId of memberIds)if(memberId!==id)adjustRelationship(s,memberId,id,{trust:2*scale,bond:2*scale},"A party member's fate changed after imprisonment.");
    for(const memberId of memberIds)if(memberId!=="player")adjustRelationship(s,memberId,"player",{trust:2*scale,bond:2*scale});
    if(leader&&leader.id!=="player")adjustRelationship(s,leader.id,"player",{trust:2*scale,bond:2*scale});
  }
  function applyPrisonerPoliticalConsequences(s,p,kind){
    if(!p?.captureWitnessed)return false;
    const severe=kind==="vassalized",penalty=severe?12:6,registry=ensureOrderSystems(s).namedAdventurers,party=registry.parties?.[p.partyId]||Object.values(registry.parties||{}).find(item=>(item.memberIds||[]).includes(p.capturedFromId)),bonded=[...(s.units||[]),...(s.vassals||[]),...(s.combat?.enemies||[])].filter(member=>member?.id&&member.id!==p.capturedFromId&&Number(getRelationship(s,member.id,p.capturedFromId).bond)>=40).map(member=>member.id),ids=[...new Set([...(party?.memberIds||[]),...bonded,p.capturedFromId].filter(Boolean))];
    for(const id of ids)if(id!=="player")adjustRelationship(s,id,"player",{trust:-penalty,bond:-Math.ceil(penalty*.5)},severe?"A witnessed prisoner was discovered as a forced vassal.":"A witnessed captive was executed.");
    const country=registry.countries?.[p.countryId],leader=registry.governmentHeads?.[country?.leaderId]||registry.adventurers?.[country?.leaderId],vassalId=p.vassalId||p.vassalizedById;
    if(leader&&leader.id!=="player")adjustRelationship(s,leader.id,"player",{trust:-penalty,bond:-Math.ceil(penalty*.5)});
    if(severe&&vassalId){for(const id of [...ids,leader?.id].filter(Boolean))if(id!==vassalId){adjustRelationship(s,id,vassalId,{trust:-penalty,bond:-Math.ceil(penalty*.5)});adjustRelationship(s,vassalId,id,{trust:-Math.ceil(penalty*.5),bond:-Math.ceil(penalty*.5)});}}
    if(kind==="executed")try{recordOrderThreat(s,"dungeon_killings",{country:p.countryName||country?.name,character:p.name});}catch(error){}
    if(severe)try{recordOrderThreat(s,"dungeon_killings",{country:p.countryName||country?.name,character:p.name,multiplier:2});}catch(error){}
    return true;
  }
  function finalizeTemporaryCaptives(s,battle){
    const captives=battle?.temporaryCaptives||[];if(!captives.length)return {transferred:0,executed:0};
    const survivorsGone=(battle.enemies||[]).every(member=>member.status==="captured"||["escaped","defeated","dead"].includes(member.status));
    if(!survivorsGone)return {transferred:0,executed:0,pending:true};
    ensurePrisonerSystems(s);let transferred=0,executed=0;
    for(const temp of [...captives]){
      const target=(battle.enemies||[]).find(member=>member.id===temp.capturedFromId)||temp.character||temp,cell=findAvailablePrisonCell(s);
      if(!cell){
        target.status="dead";target.hp=0;target.executed=true;setPrisonerFate(s,temp,"executed",{reason:"No prison capacity remained at permanent transfer."});recordPrisonerDeath(s,temp,"executed");applyPrisonerPoliticalConsequences(s,temp,"executed");executed++;
        addEvent(s,"prisoner",temp.name+" was automatically executed because no Prison Cell space remained when the raid ended.",{capturedFromId:temp.capturedFromId});continue;
      }
      const prisoner={...clone(temp),status:"prisoner",cellId:cell.id,legacyHolding:false,actualStatus:"held",will:100,hunger:3,hungerMax:3,character:clone(target),position:{x:cell.x,y:cell.y},permanentCaptureDay:s.meta.day||1,lastStatusIntelDay:null,statusIntelByCountries:{},fateBeliefByCountry:{}};
      delete prisoner.reservedCellId;
      s.prisoners.push(prisoner);addPrisonerHistory(s,prisoner,"held");transferred++;addEvent(s,"prisoner",temp.name+" was transferred into permanent custody in "+cell.name+".",{prisonerId:prisoner.id,cellId:cell.id});
    }
    battle.temporaryCaptives=[];return {transferred,executed};
  }
  function prisonerForAction(s,id){ensurePrisonerSystems(s);const p=s.prisoners.find(item=>item.id===id||item.capturedFromId===id);if(!p)throw new Error("That prisoner is no longer in permanent custody.");return p;}
  function consumePrisonerFood(s){
    const items=s.inventory?.items||[];
    for(let index=0;index<items.length;index++){const item=items[index],key=item.catalogId||item.key||item.id,definition=window.GameItemCatalog?.get?.(key)||{};if(String(item.category||definition.category||"").toLowerCase()!=="food"||Number(item.count??1)<=0)continue;const count=Math.max(1,Math.floor(Number(item.count)||1));if(count>1)item.count=count-1;else items.splice(index,1);return item.name||definition.name||"Food";}
    return null;
  }
  function processPrisonerDaily(s,day){
    const system=ensurePrisonerSystems(s);if(system.lastProcessedDay===day)return {processed:false,day};system.lastProcessedDay=day;let fed=0,starved=0;
    for(const p of [...s.prisoners]){const meal=consumePrisonerFood(s);if(meal){p.hunger=clamp((Number(p.hunger)||0)+1,0,3);p.lastMealDay=day;p.lastMealItem=meal;fed++;}else{p.hunger=Math.max(0,(Number(p.hunger??3)||0)-1);p.lastMissedMealDay=day;if(p.hunger<=0){p.status="dead";setPrisonerFate(s,p,"starved",{reason:"Hunger reached zero."});recordPrisonerDeath(s,p,"starved");s.prisoners=s.prisoners.filter(item=>item.id!==p.id);starved++;addEvent(s,"prisoner",p.name+" died after missing three daily meals.",{prisonerId:p.id});}}}
    return {processed:true,day,fed,starved};
  }
  function tickPrisonerFateUncertainty(s,day){
    ensurePrisonerSystems(s);let presumed=0;
    for(const p of s.prisonerHistory){if(!p.captureWitnessed||day-(Number(p.capturedDay)||day)<30)continue;p.presumedDeadByCountries=p.presumedDeadByCountries||{};for(const countryId of p.witnessCountryIds||[])if(!p.statusIntelByCountries?.[countryId]&&!p.presumedDeadByCountries[countryId]){p.presumedDeadByCountries[countryId]={day,status:"presumed_dead"};presumed++;}}
    return {presumed};
  }
  function recordPrisonerIntelDiscovery(s,p,countryId){
    if(!p)return null;ensurePrisonerSystems(s);const id=String(countryId||p.countryId||"");if(!id)return null;
    const history=s.prisonerHistory.find(item=>item.id===p.id||item.capturedFromId===p.capturedFromId)||p;
    history.statusIntelByCountries=history.statusIntelByCountries||{};history.statusIntelByCountries[id]={day:s.meta?.day||1,turn:s.meta?.turn||1,status:history.actualStatus||p.status||"held"};
    if(p.statusIntelByCountries){p.statusIntelByCountries[id]=clone(history.statusIntelByCountries[id]);p.lastStatusIntelDay=s.meta?.day||1;}
    if((history.actualStatus||p.actualStatus)==="vassalized"&&!history.vassalizationPenaltyApplied){applyPrisonerPoliticalConsequences(s,history,"vassalized");history.vassalizationPenaltyApplied=true;p.vassalizationPenaltyApplied=true;}
    return {countryId:id,status:history.actualStatus||p.actualStatus||"held",day:s.meta?.day||1};
  }
  function processPrisonCellRescue(s){
    const b=s.combat;if(!b?.active||!b.partyState||b.partyState.objective!=="rescue_captive"||!b.partyState.rescueCellId)return {processed:false};
    const party=b.partyState;if(party.rescueLastProcessedGlobalTurn===s.meta.turn)return {processed:false};party.rescueLastProcessedGlobalTurn=s.meta.turn;
    const cell=prisonCellRooms(s).find(room=>room.id===party.rescueCellId);if(!cell){party.rescueProgressTurns=0;return {processed:true,progress:0};}
    const active=(b.enemies||[]).filter(member=>member.status==="active"&&member.hp>0),atCell=active.some(member=>Math.max(Math.abs(member.position.x-cell.x),Math.abs(member.position.y-cell.y))<=1);
    const defenders=[...(s.units||[]).filter(unit=>unit.status==="active"&&unit.hp>0&&unit.floorId===b.floorId),s.player].filter(unit=>Number(unit.hp)>0),threatened=defenders.some(unit=>unit.position&&Math.max(Math.abs(unit.position.x-cell.x),Math.abs(unit.position.y-cell.y))<=2),recentlyEngaged=Number.isFinite(Number(b.playerLastDamagedTurn))&&b.turn-Number(b.playerLastDamagedTurn)<2||Number.isFinite(Number(party.lastDamageDealtTurn))&&b.turn-Number(party.lastDamageDealtTurn)<2||(b.enemies||[]).some(member=>Number.isFinite(Number(member.lastDamageDealtTurn))&&b.turn-Number(member.lastDamageDealtTurn)<2);
    if(!atCell||threatened||recentlyEngaged){party.rescueProgressTurns=0;return {processed:true,progress:0};}
    party.rescueProgressTurns=(Number(party.rescueProgressTurns)||0)+1;if(party.rescueProgressTurns<3){b.log.unshift("The invading party is securing Prison Cell "+cell.name+" ("+party.rescueProgressTurns+"/3 safe turns).");return {processed:true,progress:party.rescueProgressTurns};}
    const rescued=s.prisoners.filter(p=>p.cellId===cell.id);if(!rescued.length){party.rescueProgressTurns=0;return {processed:true,progress:0};}
    const rescuer=party.leaderId||active[0].id;
    for(const p of rescued){setPrisonerFate(s,p,"rescued",{rescuedByPartyId:party.primaryPartyId||null});const maxHp=Math.max(1,Number(p.character?.maxHp)||Number(p.character?.hp)||1),hp=Math.max(1,Math.ceil(maxHp*.1));updateCapturedCharacterStatus(s,p,"active",{hp,available:true});recordCharacterSavedFromCapture(s,rescuer,p.capturedFromId,{priorRaid:true});prisonerRelationChanges(s,p,.6);}
    s.prisoners=s.prisoners.filter(p=>p.cellId!==cell.id);party.retreatReason="The party rescued "+rescued.length+" captive(s) from "+cell.name+" and is retreating to extract them.";for(const member of active)member.retreating=true;b.log.unshift(party.retreatReason);return {processed:true,progress:3,rescued:rescued.length};
  }
  function breakPrisonerWill(s,id){
    const p=prisonerForAction(s,id),system=ensurePrisonerSystems(s),day=Number(s.meta?.day)||1;if(system.lastWillActionDay===day)throw new Error("The Demon Lord can attempt to break Will only once per in-game day.");
    const maxAp=Math.max(1,Number(s.player.apMax)||100),cost=Math.max(1,Math.ceil(maxAp*.2));if(Number(s.player.ap)<cost)throw new Error("Not enough AP. Breaking Will costs "+cost+" AP (20% of maximum AP).");spendAP(s,cost);
    const difference=knowledgeRankIndex(s.player)-knowledgeRankIndex(p.character||p),standard=10*Math.max(.1,1+difference*.1),loss=Math.max(1,Math.round(standard*(.8+Math.random()*.4))),before=Number(p.will??100);p.will=clamp(before-loss,0,100);p.lastWillActionDay=day;system.lastWillActionDay=day;
    const entry=s.prisonerHistory.find(item=>item.id===p.id);if(entry){entry.will=p.will;entry.lastWillActionDay=day;}addEvent(s,"prisoner","The Demon Lord spent "+cost+" AP to break "+p.name+"'s Will by "+Math.min(before,loss)+" points ("+p.will+" remaining).",{prisonerId:p.id,knowledgeRankDifference:difference});return {prisonerId:p.id,apCost:cost,knowledgeRankDifference:difference,willLoss:Math.min(before,loss),will:p.will,day};
  }
  function interrogatePrisoner(s,id,options={}){
    const prisoner=prisonerForAction(s,id),root=ensureIntelligenceSystems(s),system=ensurePrisonerSystems(s);
    if(prisoner.interrogationReportId||prisoner.interrogatedByDemonLord)throw new Error("This prisoner has already been interrogated for intelligence.");
    const apMax=Math.max(1,Number(s.player.apMax)||100),apCost=Math.max(1,Math.floor(Number(options.apCost)||Math.ceil(apMax*.2)));
    if(Number(s.player.ap)<apCost)throw new Error("Not enough AP. Interrogation costs "+apCost+" AP.");
    const character=prisoner.character||prisoner.snapshot||findCharacter(s,prisoner.capturedFromId)||{},targetKnowledge=knowledgeRankIndex(character);
    const knowledge=intelligenceKnowledgeOutcome(knowledgeRankIndex(s.player),targetKnowledge,0),level=knowledge.intelligenceLevel,confidence=knowledge.confidence;
    spendAP(s,apCost);
    const facts=[],add=(key,value,minLevel=1)=>{if(level>=minLevel&&value!==undefined&&value!==null&&String(value)!=="")facts.push({key,value:String(value),source:"Prisoner interrogation",turn:s.meta?.turn||1,confidence,verified:false});};
    const party=prisoner.partyId?ensureOrderSystems(s).namedAdventurers.parties[prisoner.partyId]:null;
    const country=prisoner.countryId?ensureOrderSystems(s).namedAdventurers.countries[prisoner.countryId]:null;
    add("prisoner_identity",prisoner.name||character.name||"Unknown captive");
    add("prisoner_role",prisoner.role||character.role||"Adventurer",2);
    add("prisoner_origin",prisoner.countryName||country?.name||prisoner.countryId,2);
    add("prisoner_class",(character.className||character.class||character.classId||"Unknown class")+
      " · "+String(character.overallRank||character.rank||prisoner.overallRank||prisoner.rank||"F")+" rank · level "+Math.max(1,Number(character.level||character.characterLevel||prisoner.level)||1),2);
    if(party)add("prisoner_party",party.name||party.id,3);
    if(character.guildName||party?.guildName)add("prisoner_guild",character.guildName||party.guildName,3);
    add("prisoner_knowledge_rank",knowledge.targetKnowledgeRank,4);
    const knownTargets=Array.isArray(character.knownTargets)?character.knownTargets:[];
    if(knownTargets.length)add("prisoner_known_targets",knownTargets.slice(0,10).map(item=>typeof item==="string"?item:(item.name||item.id||item.targetName||"Known target")).join("; "),4);
    const knownReports=Array.isArray(character.intelligence?.reports)?character.intelligence.reports:[];
    if(knownReports.length)add("prisoner_disclosed_reports",knownReports.slice(0,8).map(item=>item.title||item.summary||item.targetName||"Known report").join("; "),5);
    const report=addDemonLordIntelReport(s,{type:"prisoner_interrogation",title:(prisoner.name||"Prisoner")+" interrogation",summary:"Interrogation of "+(prisoner.name||"the captive")+" produced "+facts.length+" fact(s) at intelligence depth "+level+".",source:"Demon Lord interrogation",sourceType:"prisoner interrogation",confidence,verified:false,intelligenceLevel:level,observerKnowledgeRank:knowledge.observerKnowledgeRank,targetKnowledgeRank:knowledge.targetKnowledgeRank,knowledgeAdvantage:knowledge.knowledgeAdvantage,targetType:"prisoner",targetId:prisoner.id,facts,staleAfterTurns:90});
    const dossier=root.demonLord.dossiers.prisoners||(root.demonLord.dossiers.prisoners={});
    const entry=dossier[prisoner.id]||(dossier[prisoner.id]={id:prisoner.id,name:prisoner.name||"Prisoner",level:0,facts:[],lastUpdatedTurn:s.meta?.turn||1});
    entry.name=prisoner.name||entry.name;entry.level=Math.max(Number(entry.level)||0,level);entry.confidence=confidence;entry.lastUpdatedTurn=s.meta?.turn||1;entry.facts.push(...facts);
    if(entry.facts.length>30)entry.facts.splice(0,entry.facts.length-30);
    prisoner.interrogatedByDemonLord=true;prisoner.interrogatedTurn=s.meta?.turn||1;prisoner.interrogatedDay=s.meta?.day||1;prisoner.interrogationReportId=report.id;
    const history=(s.prisonerHistory||[]).find(item=>item.id===prisoner.id);
    if(history){history.interrogatedByDemonLord=true;history.interrogatedTurn=prisoner.interrogatedTurn;history.interrogatedDay=prisoner.interrogatedDay;history.interrogationReportId=report.id;}
    addEvent(s,"intelligence","The Demon Lord interrogated "+(prisoner.name||"a prisoner")+" for "+apCost+" AP and obtained "+facts.length+" intelligence fact(s) at "+confidence+"% confidence.",{prisonerId:prisoner.id,reportId:report.id,knowledgeAdvantage:knowledge.knowledgeAdvantage});
    system.lastInterrogationTurn=s.meta?.turn||1;
    return {prisonerId:prisoner.id,apCost,report:clone(report),intelligenceLevel:level,confidence,knowledgeAdvantage:knowledge.knowledgeAdvantage};
  }
  function releasePrisonerInternal(s,p,reason="released",scale=1){
    const character=p.character||p.snapshot||findCharacter(s,p.capturedFromId),targetId=p.capturedFromId||character?.id;setPrisonerFate(s,p,reason,{releasedDay:s.meta.day||1});
    if(character){character.status="active";character.availableForAdventure=true;character.hp=Math.max(1,Math.ceil((Number(character.maxHp)||Number(character.hp)||1)*.1));}
    updateCapturedCharacterStatus(s,p,"active",{hp:character?.hp,available:true});prisonerRelationChanges(s,p,scale);s.prisoners=s.prisoners.filter(item=>item.id!==p.id);return {prisonerId:p.id,capturedFromId:targetId,name:p.name,reason};
  }
  function voluntaryReleasePrisoner(s,id){const p=prisonerForAction(s,id),result=releasePrisonerInternal(s,p,"released",3.5);addEvent(s,"prisoner",p.name+" was voluntarily released; relations improved with the adventurer, their party, and their country.",{prisonerId:p.id});return result;}
  function executePrisoner(s,id){
    const p=prisonerForAction(s,id);p.status="executed";setPrisonerFate(s,p,"executed",{executedDay:s.meta.day||1});recordPrisonerDeath(s,p,"executed");
    if(p.captureWitnessed)applyPrisonerPoliticalConsequences(s,p,"executed");s.prisoners=s.prisoners.filter(item=>item.id!==p.id);addEvent(s,"prisoner",p.name+" was executed.",{prisonerId:p.id,witnessed:p.captureWitnessed});return {prisonerId:p.id,name:p.name,status:"executed",witnessed:p.captureWitnessed};
  }
  function hasCountryPrisonerIntel(s,countryId,countryName=null){
    const dossiers=s.world?.intelligence?.demonLord?.dossiers?.countries||{},country=ensureOrderSystems(s).namedAdventurers.countries?.[countryId],name=country?.name||countryName;
    return !!(dossiers[countryId]&&((Number(dossiers[countryId].level)||0)>0||(dossiers[countryId].facts||[]).length>0)||name&&dossiers[name]&&((Number(dossiers[name].level)||0)>0||(dossiers[name].facts||[]).length>0));
  }
  function canNegotiatePrisonerRansom(s,id){
    const p=prisonerForAction(s,id),hasIntel=hasCountryPrisonerIntel(s,p.countryId,p.countryName),hasVassal=(s.vassals||[]).some(v=>!["dead","released"].includes(v.status)),level=Number(s.player?.level)||1,allowed=hasIntel&&(hasVassal||level>=10);
    return {allowed,hasCountryIntel:hasIntel,hasVassal,level,countryId:p.countryId,reason:!hasIntel?"Country intelligence is required.":!hasVassal&&level<10?"You need at least one vassal or Demon Lord level 10.":"Negotiations are available."};
  }
  function countryForPrisoner(s,p){const registry=ensureOrderSystems(s).namedAdventurers;return registry.countries?.[p.countryId]||Object.values(registry.countries||{}).find(c=>c.name===p.countryName)||null;}
  function registryCharacter(s,id){const registry=s.world?.order?.namedAdventurers;return registry?.governmentHeads?.[id]||registry?.adventurers?.[id]||null;}
  function prisonerNegotiationChance(s,p,kind,premium=0){
    const country=countryForPrisoner(s,p);if(!country)return 0;const leader=registryCharacter(s,country.governmentHeadId||country.leaderId),traits=leader?.nationalLeadership?.traits||{},leaderId=leader?.id||country.leaderId,relation=leaderId?getRelationship(s,leaderId,"player"):{trust:50,bond:10},fear=leaderId?getDiplomacyRelation(s,leaderId,"player").fear:0;
    let chance=28+relation.trust*.24+relation.bond*.12+fear*.12+(Number(traits.diplomacy)||50)*.14+(Number(traits.pragmatism)||50)*.10+(100-(Number(traits.independence)||50))*.04+Math.min(12,adventurerRankIndex(p.overallRank||p.rank||"F")*2+Math.floor((Number(p.level)||1)/10))+Math.min(12,Math.sqrt(Math.max(0,Number(country.currentPopulation)||0))/100);
    if(kind==="ransom")chance-=premium*.22+((Number(traits.greed)||50)-50)*.08;if(kind==="truce")chance+=8+((Number(traits.pragmatism)||50)-50)*.12+(100-(Number(traits.independence)||50))*.08;return clamp(Math.round(chance),3,95);
  }
  function requestPrisonerRansom(s,id){
    const p=prisonerForAction(s,id),access=canNegotiatePrisonerRansom(s,id);if(!access.allowed)throw new Error(access.reason);const day=Number(s.meta?.day)||1;if(Number(p.lastRansomAttemptDay)>0&&day-Number(p.lastRansomAttemptDay)<3)throw new Error("Wait three in-game days before requesting another ransom offer.");
    const country=countryForPrisoner(s,p);if(!country)throw new Error("The captive's host country is no longer available for negotiations.");if(!Number.isFinite(Number(country.ransomTreasury)))country.ransomTreasury=clamp(Math.round(Math.sqrt(Math.max(1,Number(country.currentPopulation)||1))*100),1000,100000);
    const rank=adventurerRankIndex(p.overallRank||p.rank||"F"),base=Math.max(50,Math.round(60+Math.sqrt(Math.max(0,Number(country.currentPopulation)||0))*1.4+rank*110+(Number(p.level)||1)*8)),amount=Math.min(Math.max(0,Number(country.ransomTreasury)||0),base);if(amount<=0)throw new Error("The country cannot afford a ransom offer.");
    p.lastRansomAttemptDay=day;p.ransomOffer={id:uid("ransom"),countryId:country.id||p.countryId,countryName:country.name||p.countryName,amount,createdDay:day,status:"pending",chance:prisonerNegotiationChance(s,p,"ransom",0)};addEvent(s,"prisoner",country.name+" offered "+amount+" Zenny for the return of "+p.name+".",{prisonerId:p.id,countryId:p.countryId});return clone(p.ransomOffer);
  }
  function rejectPrisonerRansom(s,id){const p=prisonerForAction(s,id);if(!p.ransomOffer||!["pending","counter_accepted"].includes(p.ransomOffer.status))throw new Error("There is no pending ransom offer to reject.");p.ransomOffer.status="rejected";p.ransomOffer.rejectedDay=s.meta.day||1;addEvent(s,"prisoner","The ransom offer for "+p.name+" was rejected. The captive remains imprisoned.",{prisonerId:p.id});return clone(p.ransomOffer);}
  function acceptPrisonerRansom(s,id){
    const p=prisonerForAction(s,id),offer=p.ransomOffer;if(!offer||!["pending","counter_accepted"].includes(offer.status))throw new Error("There is no accepted ransom offer available.");const country=countryForPrisoner(s,p),amount=Math.max(0,Number(offer.amount)||0);if(!country||Number(country.ransomTreasury)<amount)throw new Error("The country can no longer afford this ransom offer.");
    country.ransomTreasury-=amount;s.inventory=s.inventory||{items:[],gold:0,silver:0,copper:0};s.inventory.gold=(Number(s.inventory.gold)||0)+amount;offer.status="accepted";offer.acceptedDay=s.meta.day||1;const released=releasePrisonerInternal(s,p,"ransomed",1);try{reduceOrderThreat(s,"reparations_paid",{country:p.countryName||country.name,character:p.name});}catch(error){}addEvent(s,"prisoner",country.name+" paid "+amount+" Zenny for "+p.name+".",{prisonerId:p.id,amount,countryId:p.countryId});return {offer:clone(offer),released,amount};
  }
  function counterPrisonerRansom(s,id,request){
    const p=prisonerForAction(s,id),offer=p.ransomOffer;if(!offer||!["pending","counter_accepted"].includes(offer.status))throw new Error("A country-generated ransom offer is required before negotiating.");
    const key=String(request||""),premium={10:10,20:20,50:50,100:100}[key],country=countryForPrisoner(s,p);if(!country)throw new Error("The country no longer exists.");
    if(key==="truce"){const chance=prisonerNegotiationChance(s,p,"truce",0),roll=Math.random()*100,accepted=roll<chance;p.lastNegotiationRoll={type:"truce",chance,roll,accepted,day:s.meta.day||1};if(accepted){s.world=s.world||{};s.world.prisonerTruces=Array.isArray(s.world.prisonerTruces)?s.world.prisonerTruces:[];s.world.prisonerTruces.push({id:uid("prisoner-truce"),countryId:p.countryId,countryName:country.name,startDay:s.meta.day||1,expiresDay:(s.meta.day||1)+10,status:"active"});offer.status="truce_accepted";const released=releasePrisonerInternal(s,p,"ransomed",1);addEvent(s,country.name+" accepted a ten-day truce in exchange for "+p.name+".",{prisonerId:p.id,countryId:p.countryId});return {accepted:true,chance,roll,type:"truce",released};}addEvent(s,country.name+" rejected the ten-day truce counteroffer for "+p.name+".",{prisonerId:p.id,chance,roll});return {accepted:false,chance,roll,type:"truce"};}
    if(!premium)throw new Error("Choose +10%, +20%, +50%, +100%, or a ten-day truce.");const requested=Math.round(Number(offer.amount)*(1+premium/100)),available=Math.max(0,Number(country.ransomTreasury)||0),chance=prisonerNegotiationChance(s,p,"ransom",premium),roll=Math.random()*100,accepted=roll<chance&&available>=requested;p.lastNegotiationRoll={type:"ransom",premium,chance,roll,accepted,day:s.meta.day||1};
    if(accepted){offer.amount=requested;offer.status="counter_accepted";offer.counterPremium=premium;addEvent(s,country.name+" accepted the +"+premium+"% ransom counteroffer for "+p.name+".",{prisonerId:p.id,chance,roll,amount:requested});}else addEvent(s,country.name+" rejected the +"+premium+"% ransom counteroffer for "+p.name+".",{prisonerId:p.id,chance,roll});return {accepted,chance,roll,type:"ransom",amount:offer.amount};
  }
  function processPrisonerTruces(s,day){for(const truce of s.world?.prisonerTruces||[])if(truce.status==="active"&&day>=truce.expiresDay){truce.status="expired";truce.expiredDay=day;addEvent(s,"diplomacy",(truce.countryName||"The country")+" ended its ten-day prisoner truce.");}}

  function getMissingAdventurerIntelTargets(s,countryId=null){
    ensurePrisonerSystems(s);
    return (s.prisonerHistory||[]).filter(p=>p.captureWitnessed).filter(p=>{
      const witnesses=p.witnessCountryIds||[],countries=countryId?[String(countryId)]:witnesses;
      return countries.some(id=>witnesses.includes(id)&&!p.statusIntelByCountries?.[id]);
    }).map(p=>({id:p.id,capturedFromId:p.capturedFromId,name:p.name,countryId:p.countryId,countryName:p.countryName,status:p.actualStatus||p.status,day:p.capturedDay||p.capturedAtDay||null})).sort((a,b)=>(Number(a.day)||0)-(Number(b.day)||0));
  }
  function advanceGlobalTurn(s) {s.meta.turn++;processPrisonCellRescue(s);if(s.meta.turn%3===1){s.meta.day++;processPrisonerDaily(s,s.meta.day);tickPrisonerFateUncertainty(s,s.meta.day);processPrisonerTruces(s,s.meta.day);}updateVampiricDarknessProgress(s);activateGovernmentHeadsAtYearTwo(s);tickOrderIntelligence(s);if(ensureOrderSystems(s).vengeance?.active)evaluateVengeanceSustainability(s);processDiplomacyTurn(s);}
  function syncPersistentRaidOutcome(s,b){
    const registry=s.world?.order?.namedAdventurers;
    if(!registry?.initialized)return {tracked:0,deaths:0,wipedParties:[]};
    const participants=new Map(),deadIds=[],persistent=[];
    const raidSuccess=b.partyState?.worldRaidSuccess===undefined?!!b.defeat:!!b.partyState.worldRaidSuccess;
    for(const enemy of b.enemies||[]){
      const character=registry.adventurers?.[enemy.id]||registry.governmentHeads?.[enemy.id];
      if(!character)continue;
      const previousOverallRank=normalizedAdventurerRank(character.overallRank||character.rank||"F");
      persistent.push({enemy,character});
      const partyId=character.partyId||enemy.partyId;
      if(partyId){if(!participants.has(partyId))participants.set(partyId,[]);participants.get(partyId).push(character.id);}
      for(const key of ["level","characterLevel","rank","overallRank","statRanks","statInvestment","statProgress","resourcePersonality","classRank","classProgression","xp","totalXP","sp","morality","conduct","records","achievements","hp","maxHp","equipment","injuries","permanentlyInjured","wounds","bodyParts","statusEffects","stamina","maxStamina","mana","maxMana","veterancyLevel","veterancyRank","veterancyTitle","veterancyBadge","veterancyRecord","veterancyPersonality","veterancyBaseName","displayName","classPersonality","playstyle"]){
        if(enemy[key]!==undefined)character[key]=clone(enemy[key]);
      }
      ensureMorality(character);
      const nextOverallRank=normalizedAdventurerRank(character.overallRank||character.rank||"F");
      if(previousOverallRank!==nextOverallRank){
        const country=registry.countries[character.countryId];
        adjustCountryOrderRank(s,country,previousOverallRank,-1);
        adjustCountryOrderRank(s,country,nextOverallRank,1);
        syncCountryOrderAdventurers(s,country);
      }
      if(["defeated","dead"].includes(enemy.status))deadIds.push(character.id);
      else {character.status=enemy.status==="escaped"?"active":(enemy.status||"active");character.lastDeployedTurn=s.meta?.turn||1;}
    }
    for(const {enemy} of persistent)recordVeterancyEvent(s,enemy,"battle",{won:raidSuccess,survived:!["defeated","dead"].includes(enemy.status),label:"Adventurer raid"});
    const deathResult=deadIds.length?recordAdventurerDeaths(s,deadIds,{dungeonId:b.partyState?.dungeonId,witnessedByPartyMembers:persistent.some(p=>!["defeated","dead"].includes(p.enemy.status))}):{deaths:0,replacements:0,wipedParties:[]};
    if(b.defeat&&adventurerRankIndex(b.partyState?.dungeonRank||"F")>=6){
      for(const {character} of persistent){
        character.achievements=character.achievements||{};
        character.achievements.sRankDemonLordClear=true;
      }
    }
    const vassalDefeatsByParty={};
    const initialVassalIds=new Set(b.partyState?.initialLivingVassalIds||[]);
    for(const vassal of s.vassals||[]){
      if(!initialVassalIds.has(vassal.id)||!["dead","defeated","captured"].includes(vassal.status))continue;
      const proxy=(s.units||[]).find(unit=>unit.vassalId===vassal.id);
      const attackerId=proxy?.lastDamagedById,attacker=(b.enemies||[]).find(member=>member.id===attackerId)||registry.adventurers?.[attackerId]||registry.governmentHeads?.[attackerId];
      const partyId=attacker?.partyId||b.partyState?.primaryPartyId;
      if(partyId)vassalDefeatsByParty[partyId]=(Number(vassalDefeatsByParty[partyId])||0)+1;
    }
    for(const [partyId,participantIds] of participants){
      if(!registry.parties[partyId])continue;
      for(const id of participantIds){
        const combatant=persistent.find(item=>item.character.id===id)?.enemy;
        if(!combatant)continue;
        combatant.records=combatant.records||{};
        if(!raidSuccess)combatant.records.raidsFailed=(Number(combatant.records.raidsFailed)||0)+1;
        else if(deadIds.includes(id))combatant.records.raidsCompleted=(Number(combatant.records.raidsCompleted)||0)+1;
        if(b.defeat)combatant.records.demonLordsDefeated=(Number(combatant.records.demonLordsDefeated)||0)+1;
        const vassalCount=Number(vassalDefeatsByParty[partyId])||0;
        if(vassalCount)combatant.records.vassalsDefeated=(Number(combatant.records.vassalsDefeated)||0)+vassalCount;
        const rescued=Number(b.partyState?.priorRaidCaptivesRescuedByParty?.[partyId])||0;
        if(rescued)combatant.records.priorRaidCaptivesRescued=(Number(combatant.records.priorRaidCaptivesRescued)||0)+rescued;
      }
    }
    // Copy any raid-counter or morality changes made to active combat copies back to the saved character records.
    for(const {enemy,character} of persistent){
      if(enemy.records)character.records=clone(enemy.records);
      if(enemy.morality!==undefined)character.morality=clamp(Number(enemy.morality)||0,0,100);
      if(enemy.conduct)character.conduct=clone(enemy.conduct);
      if(deadIds.includes(character.id))character.status="dead";
    }
    for(const [partyId,participantIds] of participants){
      if(!registry.parties[partyId])continue;
      const surviving=participantIds.filter(id=>registry.adventurers[id]&&!["dead","retired"].includes(registry.adventurers[id].status));
      recordAdventurerRaidResult(s,partyId,{
        success:raidSuccess,witnessed:surviving.length>0,reported:false,
        sRankDemonLordClear:!!(b.defeat&&String(b.partyState?.dungeonRank||"").toUpperCase()==="S"),
        participantIds,demonLordsDefeated:b.defeat?1:0,
        vassalsDefeated:Number(vassalDefeatsByParty[partyId])||0,
        priorRaidCaptivesRescued:Number(b.partyState?.priorRaidCaptivesRescuedByParty?.[partyId])||0
      });
    }
    return {tracked:persistent.length,deaths:deadIds.length,wipedParties:deathResult.wipedParties};
  }
  function startUrbanAssault(s,options={}){
    if(!s||!s.player)throw new Error("A live Demon Lord state is required.");
    if(s.combat?.active)throw new Error("Finish the current combat before starting an urban assault.");
    const site=options.site&&typeof options.site==="object"?clone(options.site):null;
    const tileId=String(options.territoryId||site?.tileId||"");
    const countryId=String(options.countryId||site?.ownerCountryId||"");
    const warId=String(options.warId||"");
    if(!site||!tileId||!countryId||!warId)throw new Error("An urban assault needs a registered settlement, owner country, and active war.");
    const war=s.world?.wars?.records?.[warId];
    if(!war||war.status!=="active"||war.kind!=="divine_human_country"||String(war.attacker?.demonLordId||"")!==String(s.player.id||"player")||
      String(war.defender?.countryId||"")!==countryId)throw new Error("The player must have an active divine war against this settlement's country.");
    const originalDungeon=clone(s.dungeon),originalPlayerTerritory=clone(s.player.territory||{}),originalPlayerPosition=clone(s.player.position||null),
      originalCurrentFloorId=s.player.currentFloorId||"floor-1";
    const unitPositions=(s.units||[]).map(unit=>({id:unit.id,position:clone(unit.position||null),floorId:unit.floorId||"floor-1"}));
    const baseFloor=clone(s.dungeon.floors?.[0]||{id:"floor-1",name:"Urban Assault",width:10,height:10,cells:[]});
    baseFloor.id="floor-1";baseFloor.level=1;baseFloor.width=10;baseFloor.height=10;
    baseFloor.entrance={x:0,y:4};baseFloor.core={x:9,y:4};
    if(!Array.isArray(baseFloor.cells)||baseFloor.cells.length!==100){
      baseFloor.cells=Array.from({length:100},(_,index)=>({x:index%10,y:Math.floor(index/10),type:"empty",room:null}));
    }else{
      baseFloor.cells=baseFloor.cells.map((cell,index)=>({...cell,x:index%10,y:Math.floor(index/10),type:"empty",room:null}));
    }
    const cityWalls=[];
    const blocks=[
      {x0:2,x1:4,y0:0,y1:3},{x0:2,x1:4,y0:5,y1:8},
      {x0:6,x1:8,y0:0,y1:3},{x0:6,x1:8,y0:5,y1:8}
    ];
    let wallIndex=0;
    for(const block of blocks)for(let y=block.y0;y<=block.y1;y++)for(let x=block.x0;x<=block.x1;x++){
      if((x===4&&y===4)||(x===5&&y===4)||(x===9&&y===4)||(x===0&&y===4))continue;
      cityWalls.push({id:"urban-wall-"+(++wallIndex),floorId:"floor-1",template:"wall",name:"City Building",x,y,dp:0,apCost:0,blocking:true,hostile:false});
    }
    s.dungeon={...(originalDungeon||{}),floors:[baseFloor],rooms:cityWalls,lights:[],conditions:[],
      entrance:{x:0,y:4},core:{x:9,y:4}};
    s.player.position={x:4,y:4};s.player.currentFloorId="floor-1";
    for(const [index,unit] of (s.units||[]).filter(unit=>unit.status==="active"&&Number(unit.hp)>0).entries()){
      unit.floorId="floor-1";unit.position={x:5,y:3+(index%3)};
    }
    let defenders=Array.isArray(options.defenders)?options.defenders.map(clone):[];
    if(!defenders.length){
      const count=clamp(Math.floor(Number(options.defenderCount)||12),2,100);
      const roles=["tank","melee","rogue","ranged","mage","healer","support"];
      for(let index=0;index<count;index++){
        const definition=HUMAN_BASE_DEFINITION,role=roles[index%roles.length],hp=Math.max(1,Number(definition.hp)||65);
        defenders.push({id:uid("urban-defender"),creatureDefinitionId:definition.id,baseXP:Number(definition.baseXP)||50,
          name:"City Defender "+(index+1),role,className:role,rank:options.defenderRank||"E",overallRank:options.defenderRank||"E",
          level:Math.max(1,Math.floor(Number(options.defenderLevel)||10)),xp:0,totalXP:0,race:"Human",species:definition.species,
          size:1,totalSize:1,maxStack:5,poise:10,baseSpeed:Number(definition.speed)||25,
          hp,maxHp:hp,stamina:50,maxStamina:50,mana:100,maxMana:100,damage:Number(definition.damage)||1,
          baseDamage:Number(definition.damage)||1,isAdventurer:true,isHumanoid:true,canUseWeapons:true,
          status:"active",availableForAdventure:true,partyId:"urban-garrison-"+countryId,position:{x:0,y:4}});
      }
      initializeInvaderTestProgression(defenders);
    }
    const homelandAlignment=String(s.world?.owners?.[tileId]||"neutral").toLowerCase();
    if(homelandAlignment==="order"&&window.WarManagement?.applyOrderHomelandDefense){
      defenders=defenders.map(defender=>window.WarManagement.applyOrderHomelandDefense(defender,"order"));
    }
    const assault={
      warId,countryId,territoryId:tileId,site,originalDungeon,originalPlayerTerritory,
      originalPlayerPosition,originalCurrentFloorId,unitPositions,startedDay:Number(s.meta?.day)||1,
      divineWar:true
    };
    try{
      startCombat(s,"Urban Assault · "+String(site.name||site.feature||"Settlement"),{
        objective:"dungeon_clear",adventurers:defenders,partySize:defenders.length,urbanAssault:true,
        divineWar:true,ignoreDungeonInvaderRestrictions:true,
        dungeonOwnerDemonLordId:String(s.player.id||"player"),territoryId:tileId,
        battleTileId:tileId,targetSite:site,warId,warSide:"attacker"
      });
      s.combat.urbanAssault=assault;
      s.combat.partyState.mode="urban_assault";
      s.combat.partyState.urbanAssault=true;
      addEvent(s,"war","Urban assault began against "+String(site.name||tileId)+". Defeat the defenders before choosing the settlement's fate.",{warId,countryId,territoryId:tileId});
      return {status:"started",warId,countryId,territoryId:tileId,defenderCount:defenders.length};
    }catch(error){
      s.dungeon=originalDungeon;s.player.territory=originalPlayerTerritory;
      s.player.position=originalPlayerPosition;s.player.currentFloorId=originalCurrentFloorId;
      for(const saved of unitPositions){const unit=s.units.find(item=>String(item.id)===String(saved.id));if(unit){unit.position=saved.position;unit.floorId=saved.floorId;}}
      throw error;
    }
  }
  function finishCombat(s,b) {
    if(b.globalTurnFinalized)return;
    if(b.playerPosition){s.player.position={x:b.playerPosition.x,y:b.playerPosition.y};s.player.currentFloorId=b.floorId||s.player.currentFloorId||"floor-1";s.player.currentLightLevel=lightLevelAt(s,s.player.position,s.player.currentFloorId);}
    const completed=Math.max(0,(b.turn||1)-1);
    if(completed%8!==0&&!b.worldTurnSimulation)advanceGlobalTurn(s);
    // Combat BP is separate from the world AP pool; do not refill world AP here.
    // Restore original positions, then reunite detached groups with their source stack.
    for(const unit of s.units||[]){
      const home=b.allyStartPositions?.[unit.id];
      if(home&&unit.status==="active"&&unit.hp>0){unit.position={...home.position};unit.facing=home.facing;}
    }
    for(const detached of [...(s.units||[])].filter(u=>!u.vassal&&u.stackRootId&&u.stackRootId!==u.id&&u.status==="active"&&u.hp>0)){
      const root=s.units.find(u=>u.id===detached.stackRootId&&!u.vassal&&u.status==="active"&&u.hp>0);if(!root||root.unitKey!==detached.unitKey)continue;
      const limit=maxStackForSize(unitSize(root));if(root.count+detached.count>limit)continue;
      detached.position={...root.position};detached.floorId=root.floorId;root.count+=detached.count;root.hp+=detached.hp;root.maxHp=(root.unitMaxHp||detached.unitMaxHp||1)*root.count;root.totalSize=stackSizeFor(root);root.poise=root.totalSize*10;detached.status="combined";detached.count=0;detached.hp=0;
      addEvent(s,"unit",detached.name+" rejoined its original stack after combat. Shared Trust, orders, and objective were retained.");
    }
    for(const v of s.vassals||[])syncVassalUnit(s,v);
    syncVassalApCapacity(s);
    if(b.partyState){
      const isVengeance=b.partyState.objective==="vengeance";
      for(const enemy of b.enemies||[]){
        const country=enemy.country||b.partyState.country||b.partyState.hostCountry||s.player?.territory?.country;
        if(isVengeance&&ensureOrderSystems(s).vengeance?.active&&country){
          if(["defeated","dead"].includes(enemy.status))recordVengeanceLoss(s,country,"dead",enemy.rank||"E");
          else if(enemy.status==="captured")recordVengeanceLoss(s,country,"captured",enemy.rank||"E");
          else if(enemy.permanentlyInjured||enemy.permanentInjury)recordVengeanceLoss(s,country,"permanentlyInjured",enemy.rank||"E");
          else if(enemy.status==="missing")recordVengeanceLoss(s,country,"missing",enemy.rank||"E");
        }else if(!isVengeance&&["defeated","dead"].includes(enemy.status)){
          try{recordOrderThreat(s,enemy.renowned||enemy.famous||enemy.legendary?"renowned_team_wipe":"dungeon_killings",{country,multiplier:enemy.renowned||enemy.famous||enemy.legendary?1:0.5,character:enemy.name});}catch(error){}
        }
      }
      if(b.defeat)recordSuccessfulRaid(s,(b.enemies||[]).filter(e=>["active","escaped"].includes(e.status)).map(e=>e.id));
      syncPersistentRaidOutcome(s,b);
      finalizeTemporaryCaptives(s,b);
      recordCombatKnowledgeDiscoveries(s,b);
      if(b.partyState.objective==="exploration"&&b.partyState.orderRaid)recordDungeonExplorationIntel(s,{battle:b,countryId:b.partyState.countryId,dungeonId:b.partyState.dungeonId});
      for(const partyId of b.partyState.raidPartyIds||[]){const party=ensureOrderSystems(s).namedAdventurers.parties[partyId];if(party&&party.status!=="destroyed"&&party.status!=="wiped"&&(party.memberIds||[]).length>=2){party.status="active";delete party.raidMissionId;for(const id of party.memberIds||[]){const member=ensureOrderSystems(s).namedAdventurers.adventurers[id];if(member&&member.status==="active")member.availableForAdventure=true;}}}
      if(isVengeance&&ensureOrderSystems(s).vengeance?.active)evaluateVengeanceSustainability(s);
      b.partyState.mode="explore";b.partyState.target=null;b.partyState.stuckTurns=0;b.partyState.objectMemory={};
    }
    const seenVeterancyRoots=new Set();
    for(const unit of s.units||[]){
      if(unit.vassal||unit.status==="combined")continue;
      const rootId=String(unit.stackRootId||unit.stackGroupId||unit.id);
      if(b.allyStartPositions&&!b.allyStartPositions[unit.id]&&!b.allyStartPositions[rootId])continue;
      if(seenVeterancyRoots.has(rootId))continue;seenVeterancyRoots.add(rootId);
      const root=s.units.find(candidate=>!candidate.vassal&&String(candidate.id)===rootId)||unit;
      if(root.unitKey||root.veterancyRecord){
        const survived=root.status!=="dead"&&root.status!=="defeated"&&Number(root.hp)>0;
        recordVeterancyEvent(s,root,"battle",{won:!!b.defeat,survived,label:"Dungeon battle"});
      }
    }
    for(const unit of s.units||[])if(["dead","defeated"].includes(String(unit.status||"").toLowerCase())&&Number(unit.hp)<=0)clearVeterancyOnDeath(unit);
    if(["dead","defeated"].includes(String(s.player?.status||"").toLowerCase())&&Number(s.player?.hp)<=0)clearVeterancyOnDeath(s.player);
    for(const enemy of b.enemies||[])if(["dead","defeated"].includes(String(enemy.status||"").toLowerCase())&&Number(enemy.hp)<=0)clearVeterancyOnDeath(enemy);
    if(b.playerContributedToCombat)recordVeterancyEvent(s,s.player,"battle",{won:!!b.defeat,survived:s.player.status!=="dead"&&Number(s.player.hp)>0,label:"Demon Lord personal combat"});
    b.globalTurnFinalized=true;
    addEvent(s,"combat",`Combat ended after ${completed} combat turns. Global turn ${completed%8===0?"was already advanced on the eighth-turn boundary":"advanced once at combat end"}; combat Battle Points reset; world AP remains ${s.player.ap}.`);
    if(b.urbanAssault){
      const assault=b.urbanAssault;
      const attackerWon=(b.enemies||[]).every(enemy=>["defeated","dead","captured"].includes(String(enemy.status||"")));
      const defenderLosses=(b.enemies||[]).filter(enemy=>["defeated","dead"].includes(String(enemy.status||""))).length;
      s.pendingUrbanAssaultSettlement={warId:assault.warId,countryId:assault.countryId,territoryId:assault.territoryId,
        site:clone(assault.site),attackerWon,completedDay:Number(s.meta?.day)||assault.startedDay,
        defenderLosses,populationCasualties:defenderLosses};
      s.dungeon=clone(assault.originalDungeon);
      s.player.territory=clone(assault.originalPlayerTerritory);
      s.player.position=clone(assault.originalPlayerPosition);
      s.player.currentFloorId=assault.originalCurrentFloorId;
      for(const saved of assault.unitPositions||[]){
        const unit=(s.units||[]).find(item=>String(item.id)===String(saved.id));
        if(unit){unit.position=clone(saved.position);unit.floorId=saved.floorId;}
      }
      if(typeof window!=="undefined"&&window.parent&&window.parent!==window){
        window.parent.postMessage({type:"urban-assault-complete",assault:clone(s.pendingUrbanAssaultSettlement)},"*");
      }
    }
  }
  function completeCombatTurn(s,b) {
    b.turn++;b.round++;
        const completed=b.turn-1;
    if(completed>0&&completed%8===0&&!b.worldTurnSimulation){advanceGlobalTurn(s);addEvent(s,"turn",`Global turn advanced after ${completed} completed combat turns. Battle Points refreshed from the Demon Lord size profile.`);}
    if(!b.infiniteBP){b.bpMax=battlePointsForSize(s.player.size);b.bp=b.movementLockedNextTurn?Math.floor(b.bpMax/2):b.bpMax;b.movementLocked=!!b.movementLockedNextTurn;b.movementLockedNextTurn=false;if(b.movementLocked)b.log.unshift("Movement recovery: half BP this turn; movement is unavailable.");}
    for(const message of processStatusTurn(s.player))b.log.unshift("Demon Lord: "+message);applyExtremeLightEffects(s,b,s.player);
    if(s.player.hp<=0){s.player.status="dead";b.log.unshift("The Demon Lord died from a status effect.");}
    if(s.player.downedShock){s.player.downedShockTurns=(Number(s.player.downedShockTurns)||0)+1;if(s.player.downedShockTurns>=5&&s.player.pain>=80){s.player.downedShock=false;s.player.status="active";s.player.downedShockTurns=0;b.log.unshift("The Demon Lord recovered from down shock.");}}regenerateStamina(s.player,.05);applyLowHealthStaminaPenalty(s.player,b.turn);regenerateMana(s.player,.05);s.player.currentTurn=b.turn;
    for(const enemy of b.enemies){if(["active","downed"].includes(enemy.status)){for(const message of processStatusTurn(enemy))b.log.unshift(enemy.name+": "+message);applyExtremeLightEffects(s,b,enemy);if(enemy.hp<=0){enemy.status="defeated";enemy.icon="💀";if(!enemy.xpAwardedForDeath)s.player.kills.players=(s.player.kills.players||0)+1;awardCombatKillXP(s,b,enemy);b.log.unshift(enemy.name+" died from a status effect.");continue;}if(enemy.downedShock){enemy.downedShockTurns=(Number(enemy.downedShockTurns)||0)+1;if(enemy.downedShockTurns>=5&&enemy.pain>=80){enemy.downedShock=false;enemy.status="active";enemy.downedShockTurns=0;b.log.unshift(enemy.name+" recovered from down shock.");}}const resting=enemy.resourceResting&&s.dungeon.rooms.some(r=>r.floorId===b.floorId&&r.template==="safe_room"&&r.x===enemy.position?.x&&r.y===enemy.position?.y);regenerateStamina(enemy,resting?.1:.05);applyLowHealthStaminaPenalty(enemy,b.turn);regenerateMana(enemy,resting?.1:.05);enemy.currentTurn=b.turn;if(enemy.manaDowned&&enemy.mana>=Math.ceil((enemy.baseMaxMana||maxManaFor(enemy))*.1)){enemy.manaDowned=false;enemy.status="active";enemy.hp=Math.max(1,Number(enemy.downedHp)||1);enemy.icon="👤";b.log.unshift(enemy.name+" recovered enough mana to stand back up.");}}}
    for(const ally of s.units||[]){if(["active","downed"].includes(ally.status)){for(const message of processStatusTurn(ally))b.log.unshift(ally.name+": "+message);applyExtremeLightEffects(s,b,ally);if(ally.hp<=0){ally.status="dead";continue;}regenerateStamina(ally,.05);applyLowHealthStaminaPenalty(ally,b.turn);regenerateMana(ally,.05);ally.currentTurn=b.turn;if(ally.manaDowned&&ally.mana>=Math.ceil((ally.baseMaxMana||maxManaFor(ally))*.1)){ally.manaDowned=false;ally.status="active";ally.hp=Math.max(1,Number(ally.downedHp)||1);}}}
    // Covenant capacity is tied to the vassal's living status, so restore it the
    // same turn their vassal proxy dies rather than waiting for combat to finish.
    for(const vassal of s.vassals||[])syncVassalUnit(s,vassal);
    syncVassalApCapacity(s);
    if(!b.active)finishCombat(s,b);
    return {turn:b.turn,bp:b.bp,active:b.active,globalTurn:s.meta.turn};
  }
  function endBattle(s) {
    const b=s.combat;if(!b?.active)throw new Error("There is no active combat.");
    if(!updateBattleClearState(b))throw new Error("You can end the battle after every enemy has fled, died, or been captured.");
    b.active=false;b.completed=true;finishCombat(s,b);addEvent(s,"combat","You ended the battle after clearing every enemy.");return {active:false,completed:true,globalTurn:s.meta.turn};
  }
  function combatAttack(s,targetId,skillId) {
    const b=s.combat;if(!b?.active)throw new Error("There is no active combat.");
    s.player.currentLightLevel=lightLevelAt(s,b.playerPosition,b.floorId);
    if(s.player.downedShock)throw new Error("You are in down shock and cannot act until you recover.");
    if(s.player.cannotAttackUntilStanceEnds)throw new Error("You cannot attack while in Recon stance. Leave the stance first.");
    if(hasStatus(s.player,"stunned"))throw new Error("You are stunned and cannot act.");
    if(hasStatus(s.player,"resting"))throw new Error("You are resting and cannot act.");
    const skillPool=[...(Array.isArray(s.player.activeSkills)?s.player.activeSkills:[]),...(s.player.startingSkill?[s.player.startingSkill]:[])];
    const savedSkill=skillPool.find(entry=>entry&&entry.id===String(skillId||"")&&entry.kind!=="passive");
    const catalogueSkill=window.GameSkillSystem?.findSkill?.(window.GameSkillCatalogue||{},String(skillId||""));
    const skill=catalogueSkill&&(!savedSkill?.classId||catalogueSkill.classId===savedSkill.classId)?catalogueSkill:savedSkill;
    if(!skill)throw new Error("Demon Lords must use an unlocked active skill or spell; ordinary basic attacks are not available.");
    const actionType=String(skill.actionType||"physical").toLowerCase();
    const physical=actionType==="physical"||actionType==="ranged";
    const magical=actionType==="spell"||actionType==="control"||actionType==="debuff"||skill.isMagical===true;
    const support=actionType==="support";
    const targetEnemy=b.enemies.find(unit=>unit.id===targetId&&unit.status==="active")||null;
    const targetAlly=targetId==="player"?s.player:(s.units||[]).find(unit=>unit.id===targetId&&unit.status==="active"&&Number(unit.hp)>0)||null;
    const target=targetEnemy||targetAlly;
    if(!target)throw new Error("Choose a living target for this skill.");
    const targetPosition=target===s.player?b.playerPosition:target.position;
    if(!targetPosition)throw new Error("The selected target has no battle position.");
    const origin=targetEnemy?b.playerPosition:(s.player.position||b.playerPosition);
    const distance=Math.max(Math.abs((targetPosition.x||0)-(origin.x||0)),Math.abs((targetPosition.y||0)-(origin.y||0)));
    const range=Math.max(1,Number(skill.range)|| (support?3:1));
    if(distance>range)throw new Error("Target is "+distance+" tiles away; "+skill.name+" reaches only "+range+".");
    if(targetEnemy&&stealthTargetHidden(s.player,targetEnemy))throw new Error("You have not detected that hidden target.");
    if(targetEnemy&&isBehindFacing(b.playerPosition,b.playerFacing||"N",targetPosition))throw new Error("You cannot attack directly behind your current facing. Move or turn toward that direction first.");
    if(skill.targetMode==="self"&&target!==s.player)throw new Error(skill.name+" can only target its user.");
    if(support&&!targetAlly)throw new Error("Support skills must target the Demon Lord or a living allied unit.");
    if(!support&&!targetEnemy)throw new Error("Offensive skills must target an active enemy.");
    if(magical&&(hasStatus(s.player,"silenced")||hasStatus(s.player,"disrupted")||(hasStatus(s.player,"wither")&&Number(statusEffect(s.player,"wither")?.stage)>=3)))
      throw new Error("Your current status prevents magical attacks and skills.");

    const category=physical?(actionType==="ranged"?"ranged":"melee"):magical?(actionType==="control"||actionType==="debuff"?"control":"magic"):"support";
    const skillDamageMultiplier=Math.max(0,Number(skill.damageMultiplier)||1);
    const baseSpellDamage=Math.max(0,Number(skill.baseDamage)||0);
    const staffRating=staffRatingFor(s.player);
    const resolved=window.GameSkillSystem?.resolveValues
      ?window.GameSkillSystem.resolveValues(skill,staffRating,{magicMultiplier:combatStatValue(s.player,"magic",10).multiplier})
      :{damage:spellAttackPower(s.player,baseSpellDamage),healing:spellAttackPower(s.player,Number(skill.baseHealing)||0),shield:spellAttackPower(s.player,Number(skill.baseShield)||0)};
    const preDefenseBase=physical?physicalAttackPower(s.player,skillDamageMultiplier,1):
      magical?spellAttackPower(s.player,baseSpellDamage,1):0;
    initializeStamina(s.player);initializeMana(s.player);
    const passiveCosts=creaturePassiveModifiers(s.player);
    const legacyManaCost=(!skill.costs&&!skill.resourceCosts&&!skill.hpCost&&!skill.hpCostPercent&&!physical)
      ?manaCostForSpell(s.player,{strength:preDefenseBase||baseSpellDamage,duration:Math.max(0,...(skill.statusEffects||[]).map(effect=>Number(effect.duration)||0))}):0;
    const costSituation={hp:Number(s.player.hp)||0,maxHp:Number(s.player.maxHp)||Number(s.player.baseMaxHp)||100,
      stamina:Number(s.player.stamina)||0,mana:Number(s.player.mana)||0,bp:Number(b.bp)||0,
      staminaCostMultiplier:passiveCosts.staminaCostMultiplier,manaCostMultiplier:passiveCosts.manaCostMultiplier,
      dynamicManaCost:legacyManaCost};
    const skillCosts=window.GameSkillSystem?.resolveSkillCosts
      ?window.GameSkillSystem.resolveSkillCosts(skill,costSituation)
      :{hp:Math.max(0,Number(skill.hpCost)||0),stamina:Math.max(0,Number(skill.staminaCost)||0),
        mana:Math.max(0,Number(skill.manaCost)||legacyManaCost),bp:Math.max(1,Math.ceil(Number(skill.bpCost)||1))};
    const affordable=window.GameSkillSystem?.canAffordSkillCosts
      ?window.GameSkillSystem.canAffordSkillCosts(skill,costSituation,skillCosts)
      :costSituation.hp-skillCosts.hp>=1&&costSituation.stamina>=skillCosts.stamina&&costSituation.mana>=skillCosts.mana&&costSituation.bp>=skillCosts.bp;
    if(!affordable){
      if(costSituation.hp-skillCosts.hp<(skill.canKillCaster===true?0:1))throw new Error("Not enough HP to pay "+skill.name+"'s cast cost.");
      if(costSituation.stamina<skillCosts.stamina)throw new Error("Not enough stamina. "+skill.name+" requires "+skillCosts.stamina+" stamina.");
      if(costSituation.mana<skillCosts.mana)throw new Error("Not enough mana to use "+skill.name+". Required: "+skillCosts.mana+"; available: "+costSituation.mana+".");
      throw new Error("Not enough BP. "+skill.name+" requires "+skillCosts.bp+" BP; have "+costSituation.bp+".");
    }
    const bpCost=Math.max(1,Math.ceil(skillCosts.bp||1));
    if(!b.infiniteBP)b.bp-=bpCost;
    if(skillCosts.hp>0){s.player.hp=Math.max(0,s.player.hp-skillCosts.hp);if(s.player.hp<=0)s.player.status="dead";}
    if(skillCosts.stamina>0)s.player.stamina=Math.max(0,s.player.stamina-skillCosts.stamina);
    if(skillCosts.mana>0){
      drainMana(s.player,skillCosts.mana);
      const manaRatio=s.player.mana/Math.max(1,s.player.baseMaxMana||maxManaFor(s.player));
      if(magical&&manaRatio<.25){const strain=Math.ceil((preDefenseBase||baseSpellDamage)*( .25-manaRatio)/.2);s.player.hp=Math.max(1,s.player.hp-strain);b.log.unshift("Low mana strain dealt "+strain+" HP damage to the caster.");}
    }
    if(s.player.hp<=0)throw new Error("The cast cost killed the Demon Lord before the skill could resolve.");
    b.playerContributedToCombat=true;
    s.player.lastVeterancyActionType=physical?(actionType==="ranged"?"ranged":"physical"):magical?"spell":"support";
    s.player.lastVeterancyWeaponType=String(s.player.equipment?.weapon?.weaponType||s.player.equipment?.staff?.weaponType||"skill").toLowerCase();

    if(support){
      const targetPassives=creaturePassiveModifiers(target);
      const healing=Math.min(Math.max(0,Number(target.maxHp||0)-Number(target.hp||0)),
        Math.max(0,Math.round((Number(resolved.healing)||0)*targetPassives.healingReceivedMultiplier)));
      const shield=Math.max(0,Math.round(Number(resolved.shield)||0));
      if(healing>0){target.hp=Math.min(Number(target.maxHp)||target.hp+healing,(Number(target.hp)||0)+healing);target.lastHealedTurn=b.turn;}
      if(shield>0){target.skillShield=Math.max(0,Number(target.skillShield)||0)+shield;target.lastShieldedTurn=b.turn;}
      const applied=[];
      for(const effect of skill.statusEffects||[]){
        if(Math.random()>Number(effect.chance??1))continue;
        const duration=skillEffectDuration(skill,s.player,effect.duration);
        if(Math.random()<creaturePassiveModifiers(target).statusResistance)continue;
        try{
          const value=effect.key==="taunted"?applyCombatTaunt(target,s.player,duration,b.turn):
            applyStatusEffect(target,effect.key,{amount:effect.amount,duration,source:skill.id,turn:b.turn,element:skill.affinity||s.player.attackElement||null});
          if(value)applied.push(effect.key);
        }catch(error){}
      }
      b.log.unshift(s.player.name+" used "+skill.name+" on "+(target.name||"the Demon Lord")+
        (healing?" and restored "+healing+" HP":"")+(shield?" and granted "+shield+" shield":"")+
        (applied.length?" ("+applied.join(", ")+")":"")+".");
      if(healing>0||shield>0||applied.length)recordCombatActionWitnessThreat(s,b,s.player,target,healing?"healing":"buff",Math.max(4,healing+shield),2,{excludeAffected:true});
      if(!b.infiniteBP&&physical)b.bp=0;
      return {damage:0,healing,shield,bpCost,target:clone(target),active:b.active};
    }

    if(!targetEnemy)throw new Error("An offensive skill needs a hostile target.");
    if(physical)initializeStamina(s.player);
    const formation=formationDamage({role:physical&&actionType==="ranged"?"ranged":"melee",behaviors:[physical&&actionType==="ranged"?"backline":"frontline"],rank:s.player.rank||"E",stats:s.player.stats,bodyStatRank:combatStatRank(s.player,"body")},target,b.playerPosition,{ranged:physical&&actionType==="ranged"||magical,protectors:b.enemies});
    const check=resolveCombatAttackCheck(s.player,target,{
      category,distance,range,clearShot:hasClearShot(s,b,b.playerPosition,target.position),
      light:ambientLightAt(s,b.playerPosition),accuracyModifier:Number(skill.accuracy)||0,
      incomingDamage:Math.max(1,preDefenseBase),turn:b.turn,
      guardians:b.enemies.filter(g=>g.id!==target.id&&g.status==="active"&&g.position?.x===target.position?.x&&g.position?.y===target.position?.y)
    });
    const stealthStrike=stealthEffectiveTier(s.player)>0&&!stealthAware(target,s.player);
    if(stealthEffectiveTier(s.player)>0)handleStealthAttack(s,b,s.player,target);
    const preparation=consumeAttackPreparation(s.player,category);
    const localized=localizedInjuryEffects(s.player);
    const raw=preDefenseBase>0?rollDamage(preDefenseBase):0;
    const damage=formation.damage===0?0:Math.max(0,Math.round(raw*formation.damage*check.damageMultiplier*
      (physical?localized.meleeDamageMultiplier:1)*(stealthStrike?1.25:1)*
      (hasStatus(s.player,"inspired")?1.15:1)*(1+statusScale(s.player,"enraged",.5))*
      (1-statusScale(s.player,"weakened",.5))*(1-statusScale(s.player,"suppressed",.25))*
      (magical?(1-statusScale(s.player,"magic_fatigue",.5))*(1-statusScale(s.player,"mana_sickness",.5)):1)*preparation));
    const priorStatus=target.status;
    if(damage>0||check.durabilityDamageBase>0){
      resolveHumanDamage(b,target,damage,skill.name,category,attackRatingFor(s.player,category,preDefenseBase),check.durabilityDamageBase,s.player,s);
      if(damage>0){target.lastDamagedTurn=b.turn;triggerDefensiveEffects(target,s.player,damage,b,true);}
    }
    const landed=check.damageMultiplier>0&&!["dodged","perfect_block","parried","critical_miss"].includes(check.outcome);
    const applied=[];
    if(landed){
      for(const effect of skill.statusEffects||[]){
        if(Math.random()>Number(effect.chance??1))continue;
        const duration=skillEffectDuration(skill,s.player,effect.duration);
        if(Math.random()<creaturePassiveModifiers(target).statusResistance)continue;
        try{
          const value=effect.key==="taunted"?applyCombatTaunt(target,s.player,duration,b.turn):
            applyStatusEffect(target,effect.key,{amount:effect.amount,duration,source:skill.id,turn:b.turn,element:skill.affinity||s.player.attackElement||null});
          if(value)applied.push(effect.key);
        }catch(error){}
      }
    }
    b.log.unshift(check.outcome==="dodged"?target.name+" dodged "+s.player.name+"'s "+skill.name+".":
      check.outcome==="perfect_block"?target.name+" perfectly blocked "+skill.name+".":
      check.outcome==="critical_miss"?s.player.name+"'s "+skill.name+" critically missed "+target.name+".":
      s.player.name+" used "+skill.name+" on "+target.name+" for "+damage+" damage ("+Math.round(check.hitChance)+"% hit)"+
      (applied.length?" and applied "+applied.join(", "):"")+".");
    if(check.guardianBlock)b.log.unshift(check.guardianName+" blocked for "+target.name+"; "+target.name+" spent no stamina.");
    if(target.status==="defeated"&&priorStatus!=="defeated"){s.player.kills.players++;awardCombatKillXP(s,b,target,s.player);}
    updateBattleClearState(b);
    return {damage,bpCost,target:clone(target),active:b.active,skillId:skill.id};
  }
  function combatExecute(s,enemyId,skillId) {
    const b=s.combat;if(!b?.active)throw new Error("There is no active combat.");
    if(s.player.downedShock)throw new Error("You are in down shock and cannot act until you recover.");
    const target=b.enemies.find(enemy=>enemy.id===enemyId&&enemy.status==="downed");
    if(!target)throw new Error("Only a downed enemy can be executed.");
    if(target.manaDowned)throw new Error("This enemy is unconscious from mana exhaustion and cannot be executed while protected by the mana-recovery window.");
    const selectedSkills=[...(Array.isArray(s.player.activeSkills)?s.player.activeSkills:[]),...(s.player.startingSkill?[s.player.startingSkill]:[])];
    const skill=selectedSkills.find(entry=>entry&&entry.id===String(skillId||"")&&entry.kind!=="passive");
    let range=0,validLegacyStyle=false;
    if(skill){
      const action=String(skill.actionType||"physical").toLowerCase();
      if(action==="support")throw new Error("A support skill cannot execute a hostile target.");
      range=Math.max(1,Number(skill.range)||1);
    }else{
      const legacyRange={melee:1,ranged2:2,ranged3:3};
      validLegacyStyle=Object.prototype.hasOwnProperty.call(legacyRange,String(skillId||""));
      range=legacyRange[String(skillId||"")]||0;
    }
    if(range<=0)throw new Error("Execution requires an unlocked offensive skill or a valid execution range.");
    const distance=Math.max(Math.abs(target.position.x-b.playerPosition.x),Math.abs(target.position.y-b.playerPosition.y));
    if(distance>range)throw new Error("Execution requires the selected skill's range or an adjacent melee position.");
    spendCombatBP(s,3);
    target.status="defeated";target.hp=0;target.icon="💀";target.executed=true;target.demonLordPersonalKill=true;b.playerContributedToCombat=true;
    s.player.kills.players++;awardCombatKillXP(s,b,target,s.player);
    b.log.unshift("You executed "+target.name+" · 3 BP spent.");
    updateBattleClearState(b);
    return {target:clone(target),active:b.active,skillId:skill?.id||null};
  }
  function resolveDialogueProposal(s,proposal,heardBy={}){
    const b=s?.combat;
    if(!b?.active)throw new Error("There is no active battle to receive dialogue orders.");
    if(!proposal||typeof proposal!=="object"||Array.isArray(proposal))throw new Error("The agent did not provide a valid action proposal.");
    const type=String(proposal.type||"").trim(),args=proposal.args&&typeof proposal.args==="object"&&!Array.isArray(proposal.args)?proposal.args:{};
    const allowed=["ally_rally","ally_move","ally_inspire","ally_hold_fire","ally_heal","ally_defend","ally_retreat","enemy_flee","enemy_surrender","enemy_taunt","enemy_fear","enemy_trade","enemy_vassalage","enemy_duel"];
    if(!allowed.includes(type))throw new Error("The requested goal is not an approved dialogue action.");
    const ids=Array.isArray(proposal.targetIds)?[...new Set(proposal.targetIds.map(String))]:[];
    if(!ids.length||ids.length>12)throw new Error("The action must identify between one and twelve targets.");
    const isAlly=type.startsWith("ally_"),pool=isAlly?(s.units||[]):(b.enemies||[]);
    const targets=ids.map(id=>pool.find(u=>u.id===id));
    if(targets.some(u=>!u))throw new Error("One or more targets do not belong to the correct side or no longer exist.");
    if(isAlly&&targets.some(u=>u.status!=="active"||Number(u.hp)<=0))throw new Error("Ally orders can only target living, active allied units.");
    if(!isAlly&&targets.some(u=>!["active","downed"].includes(u.status)))throw new Error("Enemy dialogue actions can only target active or downed opponents.");
    const distance=(a,c)=>Math.max(Math.abs((a?.x??0)-(c?.x??0)),Math.abs((a?.y??0)-(c?.y??0)));
    const playerPos=b.playerPosition||s.player.position||{x:0,y:0};
    const targetDistance=u=>distance(u.position,playerPos);
    const log=message=>{b.log=Array.isArray(b.log)?b.log:[];b.log.unshift(message);};
    const audibleIds=isAlly?(heardBy.allies||[]):(heardBy.enemies||[]);
    if(targets.some(u=>!audibleIds.includes(u.id)))throw new Error("One or more targets could not hear the Demon Lord's message.");
    if(isAlly&&targets.some(u=>u.floorId&&u.floorId!==b.floorId))throw new Error("That ally is not participating on this battle floor.");
    if(isAlly&&targets.some(u=>targetDistance(u)>3))throw new Error("Your ally is too far away to hear and receive that order.");
    if(type==="ally_rally"){
      for(const u of targets){applyStatusEffect(u,"rallied",{duration:2,source:"demon_lord_dialogue",turn:b.turn});recordCharacterRallied(s,u.id);recordCombatActionWitnessThreat(s,b,s.player,u,"buff",20,2);}
      log("The Demon Lord rallied "+targets.map(u=>u.name).join(", ")+".");
    }else if(type==="ally_inspire"){
      for(const u of targets){applyStatusEffect(u,"inspired",{duration:2,source:"demon_lord_dialogue",turn:b.turn});recordCombatActionWitnessThreat(s,b,s.player,u,"buff",15,2);}
      log("The Demon Lord inspired "+targets.map(u=>u.name).join(", ")+".");
    }else if(type==="ally_hold_fire"){
      for(const u of targets){const group=!u.vassal&&u.stackGroupId?s.units.filter(member=>member.stackGroupId===u.stackGroupId):[u];for(const member of group)member.holdFire=true;}
      log("The Demon Lord ordered "+targets.map(u=>u.name).join(", ")+" to hold fire.");
    }else if(type==="ally_move"){
      const order=String(args.order||"guard"),destination=args.destination;
      if(!["chase","guard","wait"].includes(order))throw new Error("Dialogue movement orders may only use chase, guard, or wait.");
      if(!destination||!Number.isInteger(destination.x)||!Number.isInteger(destination.y)||destination.x<0||destination.y<0||destination.x>=b.mapWidth||destination.y>=b.mapHeight)throw new Error("A valid destination tile is required for a movement order.");
      const destinationRoom=(s.dungeon.rooms||[]).find(r=>r.floorId===b.floorId&&r.x===destination.x&&r.y===destination.y);
      if(destinationRoom&&(destinationRoom.blocking||destinationRoom.template==="wall"))throw new Error("The destination is blocked by a wall.");
      if((b.enemies||[]).some(e=>e.status==="active"&&e.position?.x===destination.x&&e.position?.y===destination.y))throw new Error("The destination is occupied by an enemy.");
      for(const u of targets){setUnitOrder(s,u.id,order);const group=!u.vassal&&u.stackGroupId?s.units.filter(member=>member.stackGroupId===u.stackGroupId):[u];for(const member of group){member.holdFire=order==="wait";member.moveGoal={x:destination.x,y:destination.y};if(!member.vassal)member.stackGoal={type:"move",destination:{x:destination.x,y:destination.y}};}}
      log("The Demon Lord ordered "+targets.map(u=>u.name).join(", ")+" to move toward tile ("+(destination.x+1)+", "+(destination.y+1)+").");
    }else if(type==="ally_defend"){
      for(const u of targets){setUnitOrder(s,u.id,"guard");recordCombatActionWitnessThreat(s,b,s.player,u,"buff",10,2);const group=!u.vassal&&u.stackGroupId?s.units.filter(member=>member.stackGroupId===u.stackGroupId):[u];for(const member of group){member.guardPosition={...(u.position||playerPos)};member.holdFire=false;if(!member.vassal)member.stackGoal={type:"guard",position:{...(u.position||playerPos)}};}}
      log("The Demon Lord ordered "+targets.map(u=>u.name).join(", ")+" to defend their positions.");
    }else if(type==="ally_heal"){
      const healerId=String(args.healerId||""),targetId=String(args.healTargetId||args.targetId||"");
      const healer=(s.units||[]).find(u=>u.id===healerId&&u.status==="active"&&String(u.role||"").toLowerCase()==="healer");
      if(!healer||!ids.includes(healerId))throw new Error("The selected allied healer must be one of the authorized targets.");
      const patient=targetId==="player"?s.player:(s.units||[]).find(u=>u.id===targetId&&u.status==="active");
      if(!patient)throw new Error("The healing target is not a living ally.");
      if(patient!==s.player&&patient.floorId&&patient.floorId!==b.floorId)throw new Error("The patient is not on this battle floor.");
      const patientPos=patient===s.player?playerPos:patient.position;
      if(distance(healer.position,patientPos)>2)throw new Error("The healer is too far away; healing dialogue orders reach two tiles.");
      if(!patient.wounds?.length&&!Object.values(patient.bodyParts||{}).some(p=>p.obliterated))throw new Error("The selected ally has no wounds to heal.");
      const result=healWoundWithHealer(s,healerId,targetId);
      recordCombatActionWitnessThreat(s,b,healer,patient,"healing",Number(result.restored)||15);
      log(healer.name+" obeyed the Demon Lord and healed "+(patient.name||"the Demon Lord")+".");
      return {accepted:true,applied:true,type,targetIds:ids,result,log:"Healing order completed."};
    }else if(type==="ally_retreat"){
      for(const u of targets){u.retreating=true;u.holdFire=true;}
      log("The Demon Lord ordered "+targets.map(u=>u.name).join(", ")+" to retreat toward the throne room.");
    }else if(type==="enemy_flee"){
      const affected=targets.filter(u=>u.personality!=="uncaring");
      for(const u of affected)u.retreating=true;
      log(affected.length?"The Demon Lord's words caused "+affected.map(u=>u.name).join(", ")+" to begin fleeing.":"The words failed to frighten the uncaring creature.");
    }else if(type==="enemy_fear"){
      const affected=targets.filter(u=>u.personality!=="uncaring");
      for(const u of affected){applyStatusEffect(u,"fearful",{duration:3,source:"demon_lord_dialogue",turn:b.turn});u.retreating=true;recordCombatActionWitnessThreat(s,b,s.player,u,"control",80,3);}
      log(affected.length?"The Demon Lord inspired fear in "+affected.map(u=>u.name).join(", ")+".":"The uncaring creature felt no fear.");
    }else if(type==="enemy_taunt"){
      const provokeTarget=String(args.provokeTargetId||"demon-lord");
      if(provokeTarget!=="demon-lord"&&!(s.units||[]).some(u=>u.id===provokeTarget&&u.status==="active"))throw new Error("The taunt target must be the Demon Lord or a living allied unit.");
      const taunter=provokeTarget==="demon-lord"?s.player:(s.units||[]).find(unit=>unit.id===provokeTarget&&unit.status==="active");
      for(const u of targets)applyCombatTaunt(u,taunter,3,b.turn);
      log("The Demon Lord taunted "+targets.map(u=>u.name).join(", ")+".");
    }else if(type==="enemy_surrender"){
      ensurePrisonerSystems(s);b.temporaryCaptives=Array.isArray(b.temporaryCaptives)?b.temporaryCaptives:[];
      const staged=[];
      for(const u of targets){
        const witnesses=b.enemies.filter(member=>member.id!==u.id&&["active","downed"].includes(member.status)).map(member=>member.id);
        staged.push({target:u,temp:createTemporaryCaptiveRecord(s,b,u,witnesses,{disarmed:true,surrendered:true})});
      }
      for(const entry of staged){b.temporaryCaptives.push(entry.temp);entry.target.status="captured";entry.target.icon="⛓️";entry.target.hp=0;entry.target.retreating=false;entry.target.equipment={};}
      log(targets.map(u=>u.name).join(", ")+" surrendered, were disarmed, and were captured. They remain battlefield captives until the surviving allies flee.");
      updateBattleClearState(b);
    }else if(type==="enemy_trade"||type==="enemy_vassalage"||type==="enemy_duel"){
      if(args.accepted!==true)throw new Error("The opposing character has not accepted this offer or challenge.");
      b.dialogueNegotiations=Array.isArray(b.dialogueNegotiations)?b.dialogueNegotiations:[];
      const negotiation={id:uid("negotiation"),type,targetIds:ids,args:clone(args),turn:b.turn,status:"accepted_pending_resolution"};
      b.dialogueNegotiations.push(negotiation);
      log(targets.map(u=>u.name).join(", ")+" accepted the "+type.replace("enemy_","").replace(/_/g," ")+" proposal; it is queued for its dedicated resolution system.");
      return {accepted:true,applied:false,pending:true,type,targetIds:ids,negotiation:clone(negotiation),log:"Accepted and queued; the dedicated negotiation/duel mechanics must resolve it."};
    }
    return {accepted:true,applied:true,pending:false,type,targetIds:ids,log:"The engine validated and applied "+type.replace(/_/g," ")+ "."};
  }
  function combatCapture(s,enemyId) {
    const b=s.combat;if(!b?.active)throw new Error("There is no active combat.");
    if(s.player.downedShock)throw new Error("You are in down shock and cannot act until you recover.");
    const target=b.enemies.find(e=>e.id===enemyId&&e.status==="downed");
    if(!target)throw new Error("Only a downed invading party member can be captured.");
    const distance=Math.max(Math.abs(target.position.x-b.playerPosition.x),Math.abs(target.position.y-b.playerPosition.y));
    if(distance>1)throw new Error("You must be on the same tile or an adjacent tile to capture an enemy.");
    spendCombatBP(s,8);
    const targetWounds=woundTotals(target);
    const captureChance=clamp(5+Math.min(20,targetWounds.healthPct*100*.5)+Math.min(20,(Number(target.pain)||0)*.25)+(target.downedShock?20:0)+(statusAmount(target,"marked")*.2),1,95);
    const success=Math.random()*100<captureChance;
    if(success){
      target.status="captured";target.icon="⛓️";target.hp=0;
      const party=b.partyState||(b.partyState={});
      party.engagementId=party.engagementId||uid("engagement");
      party.mode="combat";
      b.temporaryCaptives=Array.isArray(b.temporaryCaptives)?b.temporaryCaptives:[];
      const witnessIds=b.enemies.filter(member=>member.id!==target.id&&["active","downed"].includes(member.status)).map(member=>member.id);
      b.temporaryCaptives.push(createTemporaryCaptiveRecord(s,b,target,witnessIds));
      b.log.unshift("Capture successful: "+target.name+" is held on the battlefield; permanent custody waits until the surviving allies flee · "+Math.round(captureChance)+"% chance · 8 BP spent.");
    }else{
      b.log.unshift("Capture failed: "+target.name+" resisted · "+Math.round(captureChance)+"% chance · 8 BP spent.");
    }
    updateBattleClearState(b);
    return {success,target:clone(target),active:b.active};
  }
  function combatSupport(s,allyId) {
    const b=s.combat;if(!b?.active)throw new Error("There is no active combat.");
    if(s.player.downedShock)throw new Error("You are in down shock and cannot act until you recover.");
    if(b.bp<1)throw new Error("Not enough Battle Points.");
    const ally=s.units.find(u=>u.id===allyId&&u.status==="active");if(!ally)throw new Error("Choose a living allied stack.");
    const distance=Math.abs((ally.position?.x??b.playerPosition.x)-b.playerPosition.x)+Math.abs((ally.position?.y??b.playerPosition.y)-b.playerPosition.y);
    if(distance>2)throw new Error("Support and healing can only reach allies up to two tiles away.");
    normalizeUnitStack(ally);b.bp-=1;const restored=Math.max(1,Math.floor(ally.maxHp*.2)),before=Number(ally.hp)||0;ally.hp=Math.min(ally.maxHp,ally.hp+restored);const actualRestored=ally.hp-before;normalizeUnitStack(ally);
    if(actualRestored>0)recordCombatActionWitnessThreat(s,b,s.player,ally,"healing",actualRestored);
    b.log.unshift(`Support restored ${actualRestored} HP to ${ally.name}.`);return {restored:actualRestored,ally:clone(ally)};
  }
  function combatSummon(s,key,count=1,position=null) {
    const b=s.combat;if(!b?.active)throw new Error("There is no active combat.");
    if(s.player.downedShock)throw new Error("You are in down shock and cannot act until you recover.");
    const def=UNIT_CATALOG[key];if(!def)throw new Error("Unknown unit type.");
    const bpCost=Number(def.bp??1)*count,firstSummon=b.summonPaidTurn!==b.turn,firstSummonFee=firstSummon?4:0,totalBPCost=bpCost+firstSummonFee,requiredBPCost=totalBPCost*(hasStatus(s.player,"blinded")?2:1);
    if(!b.infiniteBP&&b.bp<requiredBPCost)throw new Error(`Not enough BP. Summoning ${count} ${def.name} requires ${requiredBPCost} BP; have ${b.bp}.`);
    const unit=summonUnit(s,key,count,position,true);
    spendCombatBP(s,totalBPCost);
    if(firstSummon)b.summonPaidTurn=b.turn;
    b.log.unshift((firstSummon?"First":"Additional")+" summon this combat turn · "+bpCost+" BP"+(firstSummon?" plus 4 BP first-summon fee.":"."));
    return unit;
  }
  function combatUseItem(s,itemId) {
    const b=s.combat;if(!b?.active)throw new Error("There is no active combat.");
    if(s.player.downedShock)throw new Error("You are in down shock and cannot act until you recover.");
    const index=s.inventory.items.findIndex(i=>i.id===itemId),item=s.inventory.items[index];
    if(!item)throw new Error("That item is no longer in your inventory.");
    if(item.kind!=="consumable")throw new Error("Only consumable items can be used during combat.");
    if((item.count||0)<1)throw new Error("You do not have any of that item left.");
    if(item.key==="minor_potion"&&s.player.wounds?.length){const result=useHealingPotionOnWound(s,s.player);b.log.unshift("Used "+item.name+" · healed one wound and restored "+result.restored+" HP · 1 BP.");return {item:item.name,...result};}
    const catalogEffect=item.effect;
    if(catalogEffect&&["hp","mana","stamina"].includes(catalogEffect.resource)){
      spendCombatBP(s,1);
      const resource=catalogEffect.resource,amount=Math.max(0,Math.floor(Number(catalogEffect.amount)||0));
      const cap=resource==="hp"?(Number(s.player.maxHp)||100):resource==="mana"?effectiveMaxMana(s.player):effectiveMaxStamina(s.player);
      const current=Number(s.player[resource])||0,restored=Math.min(amount,Math.max(0,cap-current));
      s.player[resource]=Math.min(cap,current+amount);
      item.count--;if(item.count<=0)s.inventory.items.splice(index,1);
      b.log.unshift("Used "+item.name+" · restored "+restored+" "+(resource==="hp"?"HP":resource)+" · 1 BP.");
      return {item:item.name,resource,restored,[resource]:s.player[resource]};
    }
    const effect=item.key==="minor_potion"?{healing:30}:item.key==="stamina_potion"?{stamina:true}:item.key==="mana_potion"?{mana:true}:null;
    if(!effect)throw new Error("This consumable does not have a combat effect yet.");
    if(effect.stamina){
      if((s.player.staminaPotionsUsed||0)>=3)throw new Error("This character has reached the limit of 3 stamina potions per rest.");
      spendCombatBP(s,1);
      const result=useStaminaPotion(s,s.player);
      b.log.unshift("Used "+item.name+" · restored "+result.restored+" stamina · 1 BP.");
      return {item:item.name,...result};
    }
    if(effect.mana){
      if((s.player.manaPotionsUsed||0)>=3)throw new Error("This character has reached the limit of 3 mana potions per rest.");
      spendCombatBP(s,1);
      const result=useManaPotion(s,s.player);
      b.log.unshift("Used "+item.name+" · restored "+result.restored+" mana · 1 BP.");
      return {item:item.name,...result};
    }
    spendCombatBP(s,1);
    const restored=Math.min(effect.healing,Math.max(0,s.player.maxHp-s.player.hp));
    s.player.hp=Math.min(s.player.maxHp,s.player.hp+effect.healing);
    item.count--;
    if(item.count<=0)s.inventory.items.splice(index,1);
    b.log.unshift("Used "+item.name+" · restored "+restored+" HP · 1 BP.");
    return {item:item.name,restored,hp:s.player.hp};
  }
  function combatRetreat(s) {
    const b=s.combat;if(!b?.active)throw new Error("There is no active combat.");
    if(s.player.downedShock)throw new Error("You are in down shock and cannot act until you recover.");
    const inCombat=demonLordIsInCombat(s,b),chance=inCombat?20:100;
    if(Math.random()*100>=chance){b.bp=0;b.log.unshift("Retreat failed. The Demon Lord lost all remaining Battle Points.");return {success:false,chance,bp:b.bp,active:true};}
    b.active=false;b.retreat=true;finishCombat(s,b);
    addEvent(s,"combat",inCombat?"The Demon Lord successfully retreated from active combat.":"The Demon Lord safely withdrew while outside enemy engagement range. No Battle Points were spent.");
    return {success:true,chance,bpSpent:0,active:false};
  }
  function nextBattleTurn(s) {
    const b=s.combat;if(!b?.active)throw new Error("There is no active combat.");
    if(updateBattleClearState(b))throw new Error("All enemies are defeated. Choose End Battle when you are ready.");
    expireDownedEnemies(s,b);
    if(updateBattleClearState(b))return {turn:b.turn,bp:b.bp,active:true,cleared:true};
    const livingAllies=()=>s.units.filter(u=>u.status==="active"&&u.count>0&&u.hp>0&&u.floorId===b.floorId);
    const livingEnemies=()=>b.enemies.filter(e=>e.status==="active"&&e.hp>0);
    const disloyaltyAction=(actor,party,side)=>{
      if(!actor||actor.status!=="active"||actor.hp<=0||actor.personality==="uncaring")return null;
      const targets=party.filter(t=>t.id!==actor.id&&t.status==="active"&&t.hp>0);
      const abandoned=party.filter(t=>t.id!==actor.id&&["active","downed"].includes(t.status));
      if(!targets.length&&!abandoned.length)return null;
      const betrayal=targets.length?disloyaltyChance(s,actor.id,targets[0].id,"betrayal"):0;
      if(targets.length&&Math.random()<.035*betrayal){
        const target=targets.slice().sort((a,c)=>(a.hp/Math.max(1,a.maxHp))-(c.hp/Math.max(1,c.maxHp)))[0];
        const damage=Math.max(1,Math.round((Number(actor.damage)||1)*Math.max(1,Number(actor.count)||1)));
        target.hp=Math.max(0,Number(target.hp)||0);target.hp=Math.max(0,target.hp-damage);
        if(target.hp<=0){target.status="downed";target.downedHp=1;target.downedAtTurn=b.turn;}
        recordBetrayal(s,actor.id,target.id,"murderous");
        b.log.unshift(actor.name+" BETRAYED "+target.name+" and attacked an ally for "+damage+" damage.");
        return "betrayal";
      }
      const abandonmentTarget=abandoned.find(t=>t.status==="downed")||abandoned[0];
      const abandonment=abandonmentTarget?disloyaltyChance(s,actor.id,abandonmentTarget.id,"abandonment"):0;
      if(abandoned.length&&Math.random()<.025*abandonment){
        recordAbandonment(s,actor.id,abandoned.map(t=>t.id));
        actor.retreating=true;actor.disloyaltyRetreat=true;
        b.log.unshift(actor.name+" abandoned the party and fled, leaving allies behind.");
        return "abandonment";
      }
      return null;
    };
    const distance=(a,c)=>Math.max(Math.abs(a.x-c.x),Math.abs(a.y-c.y));
    const resourceRatio=(unit,key)=>{const cap=key==="mana"?effectiveMaxMana(unit):effectiveMaxStamina(unit);return clamp(Number(unit[key]??cap)/Math.max(1,cap),0,1);};
    const resourceLimit=unit=>{
      const score=resourceConservationScore(unit);
      return score<=50?score/50*.25:.25+(score-50)/50*.30;
    };
    const useAIResourcePotion=(unit,key)=>{
      const field=key==="mana"?"manaPotions":"staminaPotions",used=key==="mana"?"manaPotionsUsed":"staminaPotionsUsed",ratio=resourceRatio(unit,key);
      if(ratio>=.35||Number(unit[used]||0)>=3)return false;
      const inventoryKey=key+"_potion",itemIndex=(s.inventory?.items||[]).findIndex(item=>item.key===inventoryKey&&item.kind==="consumable"&&(item.count||0)>0);
      const personalCount=Number(unit[field]||0),useInventory=personalCount<=0&&itemIndex>=0;
      if(personalCount<=0&&!useInventory)return false;
      const cap=key==="mana"?effectiveMaxMana(unit):effectiveMaxStamina(unit),before=Number(unit[key]||0);
      unit[key]=Math.min(cap,before+Math.ceil(cap*.5));
      if(useInventory){s.inventory.items[itemIndex].count--;if(s.inventory.items[itemIndex].count<=0)s.inventory.items.splice(itemIndex,1);}else unit[field]--;
      unit[used]=(unit[used]||0)+1;
      if(key==="mana"&&unit.manaDowned&&unit.mana>=Math.ceil((unit.baseMaxMana||maxManaFor(unit))*.1)){unit.manaDowned=false;unit.status="active";unit.hp=Math.max(1,Number(unit.downedHp)||1);}
      b.log.unshift(unit.name+" used a "+key+" potion and restored "+(unit[key]-before)+" "+key+".");return true;
    };
    const allies=livingAllies(),enemies=livingEnemies();
    for(const unit of [s.player,...allies,...enemies])applyExtremeLightEffects(s,b,unit);

    const prepareMovementTurn=unit=>{const p=movementProfile(unit),baseBP=Number.isFinite(Number(unit.battlePoints))?Number(unit.battlePoints):p.bp,recovering=!!unit.movementLockedNextTurn;unit.turnBP=recovering?Math.floor(baseBP/2):baseBP;unit.turnBPMax=baseBP;unit.movementLocked=recovering;unit.movementLockedNextTurn=false;if(recovering)b.log.unshift(unit.name+" is movement-locked this turn and has half BP after overcommitting last turn.");};
    const spendUnitMovement=(unit,next)=>{
      if(!unit?.position||!next||hasStatus(unit,"stunned")||hasStatus(unit,"rooted")||hasStatus(unit,"frozen")||statusAmount(unit,"petrified")>=66)return false;
      if(isInvaderTrapDisarmLocked(s,b,unit)||isPlayerTrapDisarmLocked(b,unit.id))return false;
      const dx=next.x-unit.position.x,dy=next.y-unit.position.y;
      if(Math.max(Math.abs(dx),Math.abs(dy))!==1)return false;
      const destinationTrap=activeDungeonTrapAt(s,b.floorId,next);
      if(destinationTrap&&partyKnowsTrap(s,b,unit,destinationTrap.id))return false;
      const p=movementProfile(unit),empty=movementTileRule(s,b,unit.position,next,dx,dy),terrain=movementTerrainProfile(s,b,unit.position,next);
      const cost=p.walkBP*terrain.bp,staminaCost=(empty?p.emptyTileStamina:p.walkStamina)*terrain.stamina;
      if(unit.movementLocked||Number(unit.stamina??effectiveMaxStamina(unit))<staminaCost)return false;
      if(Number(unit.turnBP??p.bp)<cost){
        if(p.name!=="Super slow")return false;
        unit.turnBP=0;unit.movementLockedNextTurn=true;unit.movementLocked=true;
        unit.stamina=Math.max(0,Number(unit.stamina??effectiveMaxStamina(unit))-staminaCost);
        unit.position={x:next.x,y:next.y};unit.currentLightLevel=lightLevelAt(s,next,b.floorId);applyExtremeLightEffects(s,b,unit);
      for(const follower of s.units.filter(v=>v.vassal&&v.stackUnitId===unit.id)){follower.position={x:next.x,y:next.y};follower.floorId=unit.floorId;}
      if(destinationTrap)triggerDungeonTrap(s,b,unit,destinationTrap);
      return true;
      }
      unit.turnBP=Math.max(0,Math.round((Number(unit.turnBP??p.bp)-cost)*100)/100);
      unit.stamina=Math.max(0,Number(unit.stamina??effectiveMaxStamina(unit))-staminaCost);
      unit.position={x:next.x,y:next.y};
      for(const follower of s.units.filter(v=>v.vassal&&v.stackUnitId===unit.id)){follower.position={x:next.x,y:next.y};follower.floorId=unit.floorId;}
      if(destinationTrap)triggerDungeonTrap(s,b,unit,destinationTrap);
      return true;
    };
    for(const unit of [...allies,...enemies])prepareMovementTurn(unit);
    processCombatTrapAwareness(s,b,allies,enemies);
    // A defender rogue detaches one member from a larger stack to scout and backstab.
    for(const stack of [...allies]){const rogue=stack.role==="rogue"||stack.className==="rogue"||stack.formation==="backstab"||(stack.behaviors||[]).includes("backstab");if(!rogue||stack.count<=1||stack.backstabScoutAssigned)continue;const target=enemies.slice().sort((a,c)=>distance(stack.position||b.playerPosition,a.position)-distance(stack.position||b.playerPosition,c.position))[0];if(!target||distance(stack.position||b.playerPosition,target.position)>6)continue;try{const detached=splitUnitStack(s,stack.id,1);const scout=s.units.find(u=>u.id===detached.id);scout.role="rogue";scout.className="rogue";scout.formation="backstab";scout.behaviors=[...new Set([...(scout.behaviors||[]),"backstab","offensive"])];scout.backstabScoutAssigned=true;stack.backstabScoutAssigned=true;allies.push(scout);setUnitOrder(s,scout.id,"ambush");b.log.unshift(scout.name+" split off from "+stack.name+" to stalk "+target.name+" from behind.");}catch(error){b.log.unshift(stack.name+" could not split off its backstabber: "+error.message);}}
    const performOpeningSprint=(unit,target,side,group=[unit])=>{
      if(!unit.position||hasStatus(unit,"stunned")||group.some(member=>member.movementLocked||hasStatus(member,"stunned")))return false;
      if(group.some(member=>isInvaderTrapDisarmLocked(s,b,member)||isPlayerTrapDisarmLocked(b,member.id)))return false;
      const p=movementProfile(unit),start={...unit.position},path=[];let cursor={...start};
      for(let step=0;step<2;step++){
        const choices=[{x:cursor.x,y:cursor.y-1},{x:cursor.x+1,y:cursor.y},{x:cursor.x,y:cursor.y+1},{x:cursor.x-1,y:cursor.y}].filter(q=>q.x>=0&&q.y>=0&&q.x<b.mapWidth&&q.y<b.mapHeight);
        choices.sort((a,c)=>distance(a,target.position)-distance(c,target.position));
        const next=choices.find(q=>{try{movementTileRule(s,b,cursor,q,q.x-cursor.x,q.y-cursor.y);const trap=activeDungeonTrapAt(s,b.floorId,q);if(trap)return false;return !path.some(v=>v.x===q.x&&v.y===q.y)&&!b.enemies.some(v=>!group.includes(v)&&v.status==="active"&&v.position?.x===q.x&&v.position?.y===q.y)&&!s.units.some(v=>!group.includes(v)&&v.status==="active"&&v.floorId===b.floorId&&v.position?.x===q.x&&v.position?.y===q.y);}catch{return false;}});
        if(!next)return false;path.push(next);cursor=next;
      }
      const terrains=path.map((q,i)=>movementTerrainProfile(s,b,i?path[i-1]:start,q));
      const bpCost=p.sprintBP*Math.max(...terrains.map(v=>v.bp));
      const staminaCost=p.sprintStamina*Math.max(...terrains.map(v=>v.stamina));
      const plans=group.map(member=>{const profile=movementProfile(member);return {member,bpCost:profile.sprintBP*Math.max(...terrains.map(v=>v.bp)),staminaCost:profile.sprintStamina*Math.max(...terrains.map(v=>v.stamina))};});
      if(plans.some(plan=>Number(plan.member.stamina??effectiveMaxStamina(plan.member))<plan.staminaCost||(Number(plan.member.turnBP??movementProfile(plan.member).bp)<plan.bpCost&&movementProfile(plan.member).name!=="Super slow")))return false;
      for(const plan of plans){const available=Number(plan.member.turnBP??movementProfile(plan.member).bp);if(available<plan.bpCost){plan.member.turnBP=0;plan.member.movementLockedNextTurn=true;plan.member.movementLocked=true;b.log.unshift(plan.member.name+" overcommitted its opening sprint and will lose movement next turn.");}else plan.member.turnBP=Math.max(0,Math.round((available-plan.bpCost)*100)/100);plan.member.stamina=Math.max(0,Number(plan.member.stamina??effectiveMaxStamina(plan.member))-plan.staminaCost);plan.member.position={...path[1]};}
      b.log.unshift((group.length>1?group.length+" "+unit.name+" party members":unit.name)+" opened combat with a two-tile sprint ("+side+") · "+bpCost+" BP each · "+staminaCost+" stamina each.");return true;
    };
    if(b.openingSprintPending){
      const sprintSide=(group,opponents,enabled,side)=>{
        if(!enabled)return;
        const grouped=new Map();
        for(const unit of group){if(unit.status!=="active"||!unit.position)continue;const key=unit.position.x+","+unit.position.y;if(!grouped.has(key))grouped.set(key,[]);grouped.get(key).push(unit);}
        for(const members of grouped.values()){const unit=members[0],target=opponents.filter(v=>v.status==="active"&&v.position).sort((a,c)=>distance(unit.position,a.position)-distance(unit.position,c.position))[0]||(side==="invading"?{position:b.playerPosition}:null);if(target)performOpeningSprint(unit,target,side,members);}
      };
      sprintSide(allies,enemies,b.sprintAllies,"allied");sprintSide(enemies,allies,b.sprintInvaders,"invading");b.openingSprintPending=false;
    }
    for(const ally of allies){if(!CARDINALS[ally.facing]){const nearest=enemies.slice().sort((a,c)=>distance(ally.position||b.playerPosition,a.position)-distance(ally.position||b.playerPosition,c.position))[0];if(nearest)ally.facing=cardinalFacing(ally.position||b.playerPosition,nearest.position);}}
    for(const enemy of enemies){if(!CARDINALS[enemy.facing]){const nearest=allies.slice().sort((a,c)=>distance(enemy.position,a.position||b.playerPosition)-distance(enemy.position,c.position||b.playerPosition))[0];enemy.facing=cardinalFacing(enemy.position,nearest?.position||b.playerPosition);}}

    // Battle Points are the combat action and movement budget.
    const width=b.mapWidth,height=b.mapHeight;
    const alliedAt=(x,y,self)=>livingAllies().filter(u=>u.id!==self?.id&&u.position?.x===x&&u.position?.y===y).reduce((n,u)=>n+u.count,0);
    const humanAt=(x,y)=>livingEnemies().some(e=>e.position.x===x&&e.position.y===y);
    const ownReach=u=>u.role==="ranged"||u.role==="mage"?3:u.role==="support"?2:1;
    const hostileReach=e=>e.role==="mage"?3:e.role==="ranged"?2:1;
    const adjacent=p=>[{x:p.x,y:p.y-1},{x:p.x+1,y:p.y},{x:p.x,y:p.y+1},{x:p.x-1,y:p.y}];
    const canOccupy=(p,u)=>p.x>=0&&p.y>=0&&p.x<width&&p.y<height&&!humanAt(p.x,p.y)&&alliedAt(p.x,p.y,u)+u.count<=4;
    const stepToward=(from,to,u,extra=()=>true)=>{
      const dirs=[[-1,-1],[0,-1],[1,-1],[-1,0],[1,0],[-1,1],[0,1],[1,1]];
      const key=(x,y)=>x+","+y,queue=[{x:from.x,y:from.y}],first=new Map(),seen=new Set([key(from.x,from.y)]);
      while(queue.length){
        const p=queue.shift();
        if(p.x===to.x&&p.y===to.y)return first.get(key(p.x,p.y))||null;
        for(const [dx,dy] of dirs){
          const x=p.x+dx,y=p.y+dy,k=key(x,y);
          const tileBlocked=s.dungeon.rooms.some(r=>r.floorId===b.floorId&&r.x===x&&r.y===y&&(r.blocking||r.template==="wall"));
          const tileCapacity=maxStackForSize(unitSize(u));
          if(seen.has(k)||x<0||y<0||x>=width||y>=height||tileBlocked||humanAt(x,y)||!extra({x,y})||alliedAt(x,y,u)+u.count>tileCapacity)continue;
          seen.add(k);first.set(k,first.get(key(p.x,p.y))||{x,y});queue.push({x,y});
        }
      }
      return null;
    };
    const approachSlot=(unit,target,preferred=[])=>{
      if(preferred.some(p=>unit.position?.x===p.x&&unit.position?.y===p.y))return null;
      if(!preferred.length&&distance(unit.position,target.position)<=1)return null;
      const around=[{x:target.position.x,y:target.position.y-1},{x:target.position.x+1,y:target.position.y},{x:target.position.x,y:target.position.y+1},{x:target.position.x-1,y:target.position.y},
        {x:target.position.x-1,y:target.position.y-1},{x:target.position.x+1,y:target.position.y-1},{x:target.position.x+1,y:target.position.y+1},{x:target.position.x-1,y:target.position.y+1}];
      const candidates=around.filter(p=>p.x>=0&&p.y>=0&&p.x<width&&p.y<height&&!humanAt(p.x,p.y)&&alliedAt(p.x,p.y,unit)+unit.count<=4);
      candidates.sort((a,c)=>{
        const pref=p=>preferred.findIndex(q=>q.x===p.x&&q.y===p.y);
        const pa=pref(a),pc=pref(c);
        if(pa!==pc)return (pa<0?99:pa)-(pc<0?99:pc);
        const occupancy=p=>alliedAt(p.x,p.y,unit);
        return occupancy(a)-occupancy(c)||distance(unit.position,a)-distance(unit.position,c);
      });
      for(const goal of candidates){if(distance(unit.position,goal)===0)return null;const step=stepToward(unit.position,goal,unit);if(step)return step;}
      return null;
    };
    const hitEnemy=(ally,target)=>{
      const reach=ownReach(ally),ranged=reach>1,category=ally.role==="mage"?"magic":ranged?"ranged":"melee";
      const physical=category==="melee"||category==="ranged";
      const base=physical?physicalAttackPower(ally,1,ally.count):spellAttackPower(ally,Number(ally.baseSpellDamage??ally.damage??1),ally.count);
      ally.lastVeterancyActionType=category==="melee"?"physical":category==="ranged"?"ranged":"spell";
      ally.lastVeterancyWeaponType=String(ally.equipment?.weapon?.type||ally.weaponType||category).toLowerCase();
      const passive=creaturePassiveModifiers(ally);
      if(physical){initializeStamina(ally);const cost=Math.max(1,Math.ceil(2*passive.staminaCostMultiplier));if(ally.stamina<cost){b.log.unshift(ally.name+" conserved stamina rather than spend its last reserves.");return;}ally.stamina-=cost;}
      else{initializeMana(ally);const cost=Math.max(1,Math.ceil(manaCostForSpell(ally,{strength:Math.max(1,base),duration:0})*passive.manaCostMultiplier));if(ally.mana<cost){b.log.unshift(ally.name+" did not have enough mana to cast.");return;}drainMana(ally,cost);}
      const check=resolveCombatAttackCheck(ally,target,{category,distance:distance(ally.position,target.position),range:reach,clearShot:hasClearShot(s,b,ally.position,target.position),light:ambientLightAt(s,ally.position),incomingDamage:base,turn:b.turn,guardians:livingEnemies().filter(g=>g.id!==target.id&&g.position?.x===target.position?.x&&g.position?.y===target.position?.y)});
      const formation=formationDamage(ally,target,ally.position,{ranged,protectors:livingEnemies()});
      const stealthStrike=stealthEffectiveTier(ally)>0&&!stealthAware(target,ally);
      if(stealthEffectiveTier(ally)>0)handleStealthAttack(s,b,ally,target);
      const damage=base===0||formation.damage===0?0:rollDamage(base*creaturePassiveDamageMultiplier(ally,category)*formation.damage*check.damageMultiplier*(physical?localizedInjuryEffects(ally).meleeDamageMultiplier:1)*(stealthStrike?1.25:1)*(hasStatus(ally,"inspired")?1.15:1)*consumeAttackPreparation(ally,category));
      const priorStatus=target.status;if(damage>0||check.durabilityDamageBase>0){resolveHumanDamage(b,target,damage,category==="magic"?(ally.attackElement||"magic"):category,category,attackRatingFor(ally,category,base),check.durabilityDamageBase,ally,s);if(damage>0){ally.lastDamageDealtTurn=b.turn;target.lastDamagedTurn=b.turn;if(b.partyState)b.partyState.lastDamageDealtTurn=b.turn;triggerDefensiveEffects(target,ally,damage,b,false);}}
      b.log.unshift(check.outcome==="dodged"?target.name+" dodged "+ally.name+"'s attack.":check.outcome==="perfect_block"?target.name+" perfectly blocked "+ally.name+"'s attack.":check.outcome==="blocked"?target.name+" partially blocked "+ally.name+"'s attack.":check.outcome==="block_failed"?target.name+" failed to block "+ally.name+"'s attack.":check.outcome==="parried"?target.name+" parried "+ally.name+"'s attack and countered.":check.outcome==="parry_failed"?target.name+" failed to parry "+ally.name+"'s attack.":check.outcome==="dodge_failed"?target.name+" attempted to dodge "+ally.name+"'s attack but failed.":check.outcome==="critical_miss"?ally.name+" critically missed "+target.name+".":formation.face==="backstab"?ally.name+" backstabbed "+target.name+" for "+damage+" damage ("+Math.round(check.hitChance)+"% hit).":ally.name+" "+(check.outcome==="glancing"?"landed a glancing blow on ":"dealt ")+damage+" damage to "+target.name+" ("+Math.round(check.hitChance)+"% hit, "+Math.round(check.dodgeChance)+"% dodge).");
      if(check.guardianBlock)b.log.unshift(check.guardianName+" blocked for "+target.name+"; "+target.name+" spent no stamina.");
      if(target.status==="defeated"&&priorStatus!=="defeated"){s.player.kills.players++;awardCombatKillXP(s,b,target,ally);}
    };
    const performCreatureSkill=(actor,defaultTarget,supportOnly=false)=>{
      const system=window.GameSkillSystem;
      if(!actor?.creatureSkillPools||!system?.getUnlockedSkills||!system?.chooseTacticalAction)return 0;
      const unlockedSkills=system.getUnlockedSkills(actor,window.GameSkillCatalogue||{});
      if(actor.personality==="uncaring"&&supportOnly)return 0;
      const skills=unlockedSkills.filter(skill=>actor.personality==="uncaring"?skill.actionType!=="support":!supportOnly||skill.actionType==="support");
      if(!skills.length)return 0;
      const preferences=actor.playstyle?.skill_preferences||{},actionPreferences=actor.playstyle?.action_preferences||{};
      const useChance=clamp(Number(actionPreferences.use_skill??50),0,100);
      if(useChance<=0||Math.random()*100>useChance)return 0;
      initializeStamina(actor);initializeMana(actor);
      const passives=creaturePassiveModifiers(actor),friends=livingAllies().filter(unit=>unit.status==="active"&&unit.hp>0);
      const hostiles=livingEnemies(),actions=[];
      const negativeStatuses=["bleeding","poisoned","burning","weakened","disoriented","suppressed","crippled","mana_sickness","cursed","rooted","silenced","stunned","blinded","frozen","slowed","fearful","petrified","rended","hexed"];
      for(const skill of skills){
        const actionType=skill.actionType||"physical",support=actionType==="support",bpCost=Math.max(1,Math.ceil(Number(skill.bpCost)||2));
        if(Number(actor.turnBP||0)<bpCost)continue;
        const resourceKey=["physical","ranged"].includes(actionType)?"stamina":"mana";
        const baseCost=resourceKey==="stamina"?Number(skill.staminaCost)||0:Number(skill.manaCost)||0;
        const costMultiplier=resourceKey==="stamina"?passives.staminaCostMultiplier:passives.manaCostMultiplier;
        const resourceCost=Math.max(0,Math.ceil(baseCost*costMultiplier));
        if(Number(actor[resourceKey]||0)<resourceCost)continue;
        if(support){
          for(const target of friends){
            const d=distance(actor.position||b.playerPosition,target.position||b.playerPosition),range=Math.max(1,Number(skill.range)||3);
            if(target.id!==actor.id&&d>range)continue;
            const hpRatio=clamp(Number(target.hp||0)/Math.max(1,Number(target.maxHp)||1),0,1);
            const targetStatuses=(target.statusEffects||[]).map(effect=>effect.key);
            const negative=targetStatuses.filter(key=>negativeStatuses.includes(key));
            const statusEffects=skill.statusEffects||[];
            const missingBuffs=statusEffects.map(effect=>effect.key).filter(key=>key!=="cleansed"&&!targetStatuses.includes(key));
            const cleanse=statusEffects.some(effect=>effect.key==="cleansed");
            const nearbyThreats=hostiles.filter(enemy=>distance(enemy.position,target.position||actor.position)<=3);
            const recentlyDamaged=Number.isFinite(target.lastDamagedTurn)&&b.turn-target.lastDamagedTurn<=1;
            const incomingThreat=nearbyThreats.reduce((sum,enemy)=>sum+Math.max(1,Number(enemy.damage)||1),0);
            actions.push({skill,target,situation:{
              canUse:true,distance:d,bp:Number(actor.turnBP)||0,stamina:Number(actor.stamina)||0,mana:Number(actor.mana)||0,targetPresent:true,targetStatuses,resourceConservation:0,
              allyHpRatio:hpRatio,allyNeedsHealing:Number(skill.baseHealing)>0&&hpRatio<.92,allyRecentlyDamaged:recentlyDamaged,
              allyCritical:hpRatio<=.3,allyTriagePriority:(1-hpRatio)*100+(Number(actor.playstyle?.teamwork?.heal_ally)||50)*.12,
              healingWasteRatio:0,allyThreatened:nearbyThreats.length>0||recentlyDamaged,allyAlreadyShielded:Number(target.skillShield||0)>0,
              incomingThreat,allyHasNegativeStatus:negative.length>0,allyHasDangerousNegativeStatus:negative.some(key=>["bleeding","poisoned","burning","stunned","frozen"].includes(key)),
              hasUsefulBuffTarget:missingBuffs.length>0||cleanse&&negative.length>0,allyNeedsBuff:missingBuffs.length>0||cleanse&&negative.length>0,
              targetPriority:target.id===actor.id?0:5
            }});
          }
        }else{
          const range=Math.max(1,Number(skill.range)||1);
          for(const target of hostiles){
            const d=distance(actor.position||b.playerPosition,target.position);
            if(d>range||!hasClearShot(s,b,actor.position||b.playerPosition,target.position))continue;
            const targetStatuses=(target.statusEffects||[]).map(effect=>effect.key),targetRole=String(target.role||target.className||"").toLowerCase();
            const rolePriority=targetRole==="healer"?18:targetRole==="mage"?14:targetRole==="ranged"?10:targetRole==="support"?8:0;
            const targetRank=Math.max(0,["F","E","D","C","B","A","S","S+","SS","SSR","SSS"].indexOf(String(target.rank||"E").toUpperCase()));
            actions.push({skill,target,situation:{
              canUse:true,distance:d,bp:Number(actor.turnBP)||0,stamina:Number(actor.stamina)||0,mana:Number(actor.mana)||0,targetPresent:true,targetStatuses,resourceConservation:0,
              targetHealthRatio:clamp(Number(target.hp||0)/Math.max(1,Number(target.maxHp)||1),0,1),targetMaxHp:Number(target.maxHp)||100,
              targetDangerous:rolePriority>=14,targetControlled:targetStatuses.some(key=>["stunned","rooted","frozen","slowed"].includes(key)),
              targetPriority:rolePriority+Math.max(-5,Math.min(12,combatThreatScore(actor,target.id,b.turn)/10)),targetRankScore:targetRank*1.5,
              weaponDamage:["physical","ranged"].includes(actionType)?physicalAttackPower(actor,1,actor.count):spellAttackPower(actor,Number(skill.baseDamage)||Number(actor.baseSpellDamage??actor.damage)||1,actor.count),
              baseDamage:Math.max(0,Number(actor.baseDamage??actor.damage??1))*Math.max(1,Number(actor.count)||1),
              staffRating:staffRatingFor(actor),magicMultiplier:combatStatValue(actor,"magic",10).multiplier
            }});
          }
        }
      }
      if(!actions.length)return 0;
      if(actor.personality==="uncaring"&&actions.some(entry=>/devour|consume|eat|feed|digest|engulf/i.test(entry.skill?.name||""))){const feedingActions=actions.filter(entry=>/devour|consume|eat|feed|digest|engulf/i.test(entry.skill?.name||""));actions.splice(0,actions.length,...feedingActions);}
      const selected=system.chooseTacticalAction(actions,preferences,actor.playstyle?.party_leadership||{},.12,system.hashSeed(actor.id+":"+b.turn+":"+String(defaultTarget?.id||"")));
      if(!selected?.skill||!selected.target)return 0;
      const skill=selected.skill,target=selected.target,actionType=skill.actionType||"physical";
      actor.lastVeterancyActionType=actionType;actor.lastVeterancySkillTags=Array.isArray(skill.tags)?skill.tags.slice():[];
      actor.lastVeterancyWeaponType=String(skill.weaponType||skill.tags?.find(tag=>/explosive|bomb|grenade/.test(String(tag)))||actor.weaponType||"").toLowerCase();
      const bpCost=Math.max(1,Math.ceil(Number(skill.bpCost)||2)),resourceKey=["physical","ranged"].includes(actionType)?"stamina":"mana";
      const costMultiplier=resourceKey==="stamina"?passives.staminaCostMultiplier:passives.manaCostMultiplier;
      const resourceCost=Math.max(0,Math.ceil((resourceKey==="stamina"?Number(skill.staminaCost)||0:Number(skill.manaCost)||0)*costMultiplier));
      if(Number(actor.turnBP||0)<bpCost||Number(actor[resourceKey]||0)<resourceCost)return 0;
      if(resourceKey==="stamina")actor.stamina=Math.max(0,Number(actor.stamina||0)-resourceCost);else drainMana(actor,resourceCost);
      const resolved=system.resolveValues(skill,staffRatingFor(actor),{magicMultiplier:combatStatValue(actor,"magic",10).multiplier});
      const applyEffects=recipient=>{
        for(const effect of skill.statusEffects||[]){
          if(Math.random()>(Number(effect.chance??1)))continue;
          if(Math.random()<creaturePassiveModifiers(recipient).statusResistance)continue;
          try{applyStatusEffect(recipient,effect.key,{amount:effect.amount,duration:skillEffectDuration(skill,actor,effect.duration),source:skill.id,turn:b.turn,element:skill.affinity||actor.attackElement||null});}catch(error){}
        }
      };
      if(actionType==="support"){
        const targetPassives=creaturePassiveModifiers(target);
        const healing=Math.min(Math.max(0,Number(target.maxHp||0)-Number(target.hp||0)),Math.max(0,Math.round((Number(resolved.healing)||0)*Math.max(1,Number(actor.count)||1)*passives.healingMultiplier*targetPassives.healingReceivedMultiplier)));
        const shield=Math.max(0,Math.round((Number(resolved.shield)||0)*Math.max(1,Number(actor.count)||1)*passives.healingMultiplier));
        if(healing>0){target.hp=Math.min(Number(target.maxHp)||target.hp+healing,(Number(target.hp)||0)+healing);target.lastHealedTurn=b.turn;}
        if(shield>0){target.skillShield=Math.max(0,Number(target.skillShield)||0)+shield;target.lastShieldedTurn=b.turn;}
        applyEffects(target);
        const effects=(skill.statusEffects||[]).map(effect=>effect.key).join(", ");
        b.log.unshift(actor.name+" used "+skill.name+" on "+target.name+(healing?" and restored "+healing+" HP":"")+(shield?" and granted "+shield+" shield":"")+(effects?" ("+effects+")":"")+".");
        if(healing>0||shield>0||effects)recordCombatActionWitnessThreat(s,b,actor,target,"support",Math.max(4,healing+shield),2,{excludeAffected:true});
        return bpCost;
      }
      const category=actionType==="spell"?"magic":actionType==="control"?"control":actionType==="ranged"?"ranged":"melee";
      const physical=category==="melee"||category==="ranged",ranged=category!=="melee";
      const check=resolveCombatAttackCheck(actor,target,{category,distance:distance(actor.position||b.playerPosition,target.position),range:Math.max(1,Number(skill.range)||1),clearShot:hasClearShot(s,b,actor.position||b.playerPosition,target.position),light:ambientLightAt(s,actor.position||b.playerPosition),accuracyModifier:Number(skill.accuracy)||0,turn:b.turn,guardians:livingEnemies().filter(g=>g.id!==target.id&&g.position?.x===target.position?.x&&g.position?.y===target.position?.y)});
      const formation=formationDamage(actor,target,actor.position||b.playerPosition,{ranged,protectors:livingEnemies()});
      const stealthStrike=stealthEffectiveTier(actor)>0&&!stealthAware(target,actor);
      if(stealthEffectiveTier(actor)>0)handleStealthAttack(s,b,actor,target);
      const base=physical?physicalAttackPower(actor,Number(resolved.weaponDamageMultiplier)||1,actor.count):Math.max(0,Number(resolved.damage)||0)*Math.max(1,Number(actor.count)||1);
      const damage=base===0||formation.damage===0?0:rollDamage(base*creaturePassiveDamageMultiplier(actor,category)*formation.damage*check.damageMultiplier*(physical?localizedInjuryEffects(actor).meleeDamageMultiplier:1)*(stealthStrike?1.25:1)*(hasStatus(actor,"inspired")?1.15:1)*consumeAttackPreparation(actor,category));
      const priorStatus=target.status;
      if(damage>0||check.durabilityDamageBase>0){resolveHumanDamage(b,target,damage,skill.name,category,attackRatingFor(actor,category,base),check.durabilityDamageBase,actor,s);if(damage>0){actor.lastDamageDealtTurn=b.turn;target.lastDamagedTurn=b.turn;if(b.partyState)b.partyState.lastDamageDealtTurn=b.turn;triggerDefensiveEffects(target,actor,damage,b,false);}}
      const landed=check.damageMultiplier>0&&!["dodged","perfect_block","parried","critical_miss"].includes(check.outcome);
      if(landed)applyEffects(target);
      if(damage>0&&Number(skill.lifestealPercent)>0){const restored=Math.min(Math.max(0,Number(actor.maxHp||0)-Number(actor.hp||0)),Math.ceil(damage*Number(skill.lifestealPercent)*passives.healingMultiplier));if(restored>0)actor.hp+=restored;}
      b.log.unshift(check.outcome==="dodged"?target.name+" dodged "+actor.name+"'s "+skill.name+".":check.outcome==="perfect_block"?target.name+" perfectly blocked "+actor.name+"'s "+skill.name+".":check.outcome==="critical_miss"?actor.name+"'s "+skill.name+" critically missed "+target.name+".":actor.name+" used "+skill.name+" on "+target.name+" for "+damage+" damage ("+Math.round(check.hitChance)+"% hit)"+(landed&&(skill.statusEffects||[]).length?" and applied its status effects":"")+".");
      if(check.guardianBlock)b.log.unshift(check.guardianName+" blocked for "+target.name+"; "+target.name+" spent no stamina.");
      if(target.status==="defeated"&&priorStatus!=="defeated"){s.player.kills.players++;awardCombatKillXP(s,b,target,actor);}
      if(damage>0)recordCombatActionWitnessThreat(s,b,actor,target,"damage",damage*.55,1,{excludeAffected:true});
      return bpCost;
    };
    const orderedAllies=[...allies].sort((a,c)=>distance(a.position||b.playerPosition,b.playerPosition)-distance(c.position||b.playerPosition,b.playerPosition));
    for(const ally of orderedAllies){
      if(ally.status!=="active"||!livingEnemies().length)continue;
      const uncaring=ally.personality==="uncaring";
      if(uncaring){ally.retreating=false;ally.disloyaltyRetreat=false;removeStatusEffect(ally,"fearful");}
      ally.turnBP=Number(ally.turnBP??movementProfile(ally).bp);
      if(hasStatus(ally,"stunned")){ally.turnBP=0;b.log.unshift(ally.name+" is stunned by blinding light and loses its turn.");continue;}
      if(disloyaltyAction(ally,livingAllies(),"allied")==="abandonment"){ally.turnBP=0;continue;}
      const survivalStyle=ally.playstyle?.survival||{},allyHpRatio=Number(ally.hp||0)/Math.max(1,Number(ally.maxHp)||1),retreatThreshold=clamp(.08+(Number(survivalStyle.critical_health_retreat)||50)/100*.22-(Number(survivalStyle.risk_tolerance)||50)/100*.1,.05,.35);
      if(!uncaring&&!ally.retreating&&ally.playstyle&&allyHpRatio<=retreatThreshold&&(Number(survivalStyle.self_preservation)||50)>=55&&(Number(survivalStyle.fight_to_death)||50)<85){ally.retreating=true;b.log.unshift(ally.name+" withdrew at critical health in line with its survival instincts.");}
      if(ally.retreating){
        const throne=s.dungeon.rooms.find(r=>r.floorId===b.floorId&&r.template==="throne_room")||{x:b.playerPosition.x,y:b.playerPosition.y};
        if(ally.position?.x===throne.x&&ally.position?.y===throne.y){ally.retreatedFromBattle=true;ally.turnBP=0;b.log.unshift(ally.name+" reached the throne room and withdrew from the battle.");continue;}
        const retreatStep=stepToward(ally.position||b.playerPosition,throne,ally);
        if(retreatStep&&spendUnitMovement(ally,retreatStep)){ally.turnBP=0;b.log.unshift(ally.name+" is retreating toward the throne room.");continue;}
        ally.turnBP=0;b.log.unshift(ally.name+" could not find a safe route to the throne room.");continue;
      }
      if(ally.moveGoal){
        const goal=ally.moveGoal;
        if(ally.position?.x===goal.x&&ally.position?.y===goal.y){delete ally.moveGoal;b.log.unshift(ally.name+" reached the ordered destination.");continue;}
        const moveStep=stepToward(ally.position||b.playerPosition,goal,ally);
        if(moveStep&&spendUnitMovement(ally,moveStep)){b.log.unshift(ally.name+" moved toward the Demon Lord's ordered destination.");continue;}
        delete ally.moveGoal;b.log.unshift(ally.name+" could not reach the ordered destination.");continue;
      }
      if(!ally.position)ally.position={...b.playerPosition};
      if(!ally.guardPosition)ally.guardPosition={...ally.position};
      const commandStack=ally.vassal&&(ally.stackUnitId||ally.stackGroupId)?(livingAllies().find(unit=>unit.id===ally.stackUnitId)||livingAllies().find(unit=>!unit.vassal&&(unit.stackGroupId||unit.id)===ally.stackGroupId)):null;
      if(commandStack&&ally.position&&commandStack.position&&(ally.position.x!==commandStack.position.x||ally.position.y!==commandStack.position.y)){const follow=stepToward(ally.position,commandStack.position,ally);if(follow&&spendUnitMovement(ally,follow)){ally.turnBP=0;b.log.unshift(ally.name+" regrouped with its assigned monster stack.");continue;}}
      let order=commandStack?.stackOrders||commandStack?.orders||ally.stackOrders||ally.orders||"guard";const movementStyle=ally.playstyle?.movement||{};if(uncaring)order="chase";else if(order==="guard"&&Number(movementStyle.close_distance)>=78&&Number(movementStyle.pursue)>=70)order="chase";const sharedStackTrust=ally.vassal?getRelationship(s,ally.id,"player").trust:clamp(Number(ally.stackTrust??getRelationship(s,ally.id,"player").trust),0,100);if(!uncaring&&!ally.vassal&&sharedStackTrust<25){if(ally.hp/Math.max(1,ally.maxHp)<.35)ally.retreating=true;else if(["chase","ambush","recon"].includes(order))order="guard";}const creatureSkills=ally.creatureSkillPools&&window.GameSkillSystem?.getUnlockedSkills?window.GameSkillSystem.getUnlockedSkills(ally,window.GameSkillCatalogue||{}):[];const creatureSkillReach=creatureSkills.filter(skill=>skill.actionType!=="support").reduce((max,skill)=>Math.max(max,Number(skill.range)||0),0);const reach=Math.max(ownReach(commandStack||ally),creatureSkillReach),engagementActor=commandStack||ally,engagementPosition=engagementActor.position||ally.position||b.playerPosition;
      const recentDamage=(Number.isFinite(ally.lastDamagedTurn)&&b.turn-ally.lastDamagedTurn<=1)||(Number.isFinite(ally.lastDamageDealtTurn)&&b.turn-ally.lastDamageDealtTurn<=1)||(commandStack&&((Number.isFinite(commandStack.lastDamagedTurn)&&b.turn-commandStack.lastDamagedTurn<=1)||(Number.isFinite(commandStack.lastDamageDealtTurn)&&b.turn-commandStack.lastDamageDealtTurn<=1)));
      const inOwnEngagementRange=livingEnemies().some(enemy=>distance(engagementPosition,enemy.position)<=reach&&hasClearShot(s,b,engagementPosition,enemy.position));
      const canProtectivelyTaunt=!uncaring&&isDedicatedGuardian(ally)&&order==="guard"&&livingEnemies().some(enemy=>
        distance(ally.position,enemy.position)<=3&&hasClearShot(s,b,ally.position,enemy.position)&&
        livingAllies().some(member=>member.id!==ally.id&&member.lastDamagedById===enemy.id&&b.turn-Number(member.lastDamagedTurn||0)<=1));
      ally.engaged=recentDamage||inOwnEngagementRange||canProtectivelyTaunt;
      if(!ally.engaged&&order!=="chase"){ally.turnBP=0;continue;}
      if(canProtectivelyTaunt&&ally.turnBP>=1&&ally.lastAutoTauntTurn!==b.turn){
        const tauntTargets=livingEnemies().filter(enemy=>distance(ally.position,enemy.position)<=3&&hasClearShot(s,b,ally.position,enemy.position)&&
          !stealthTargetHidden(ally,enemy)&&livingAllies().some(member=>member.id!==ally.id&&member.lastDamagedById===enemy.id&&b.turn-Number(member.lastDamagedTurn||0)<=1));
        tauntTargets.sort((a,c)=>livingAllies().reduce((sum,member)=>sum+combatThreatScore(member,a.id,b.turn),0)-livingAllies().reduce((sum,member)=>sum+combatThreatScore(member,c.id,b.turn),0));
        const tauntTarget=tauntTargets[0];
        if(tauntTarget&&combatTauntTargetId(tauntTarget,b.turn)!==ally.id){
          ally.turnBP--;ally.lastAutoTauntTurn=b.turn;
          applyCombatTaunt(tauntTarget,ally,2,b.turn);
          b.log.unshift(ally.name+" drew "+tauntTarget.name+"'s attention away from the threatened party member.");
        }
      }
      let actions=0;
      while(ally.turnBP>0&&actions++<Math.ceil(ally.turnBPMax||movementProfile(ally).bp||3)&&livingEnemies().length){
        const here=ally.position;
        const targetPreferences=ally.playstyle?.target_preferences||{};
        const targetPreferenceScore=target=>{
          const targetDistance=distance(here,target.position),hpRatio=Number(target.hp||0)/Math.max(1,Number(target.maxHp)||1),role=String(target.role||target.className||"").toLowerCase();
          const threat=combatThreatScore(ally,target.id,b.turn),isolated=livingEnemies().filter(other=>other.id!==target.id&&distance(other.position,target.position)<=1).length===0;
          const leader=!!target.isLeader||!!target.partyLeader||target.id===b.partyState?.leaderId;
          const attacking=Number.isFinite(target.lastDamageDealtTurn)&&b.turn-target.lastDamageDealtTurn<=1;
          return (Number(targetPreferences.nearest_enemy??50)-50)/(targetDistance+1)*.65
            +(Number(targetPreferences.lowest_health??50)-50)*(1-hpRatio)*.32
            +(Number(targetPreferences.highest_threat??50)-50)*threat*.012
            +(Number(targetPreferences.enemy_healer??50)-50)*(role==="healer"?1:0)*.25
            +(Number(targetPreferences.enemy_mage??50)-50)*(role==="mage"?1:0)*.25
            +(Number(targetPreferences.enemy_ranged??50)-50)*(role==="ranged"?1:0)*.22
            +(Number(targetPreferences.enemy_support??50)-50)*(["support","healer"].includes(role)?1:0)*.22
            +(Number(targetPreferences.enemy_leader??50)-50)*(leader?1:0)*.25
            +(Number(targetPreferences.isolated_enemy??50)-50)*(isolated?1:0)*.2
            +(Number(targetPreferences.attacking_ally??50)-50)*(attacking?1:0)*.22
            +(Number(targetPreferences.vulnerable_enemy??50)-50)*(hpRatio<=.35?1:0)*.25;
        };
        const target=livingEnemies().sort((a,c)=>{
          if(ally.personality==="uncaring")return distance(here,a.position)-distance(here,c.position)||a.hp-c.hp;
          if(sharedStackTrust<25)return (a.hp/Math.max(1,a.maxHp))-(c.hp/Math.max(1,c.maxHp)||0)||distance(here,a.position)-distance(here,c.position);
          const preferenceDifference=targetPreferenceScore(c)-targetPreferenceScore(a);
          if(Math.abs(preferenceDifference)>4)return preferenceDifference;
          const threatDifference=combatThreatScore(ally,c.id,b.turn)-combatThreatScore(ally,a.id,b.turn);
          if(Math.abs(threatDifference)>1)return threatDifference;
          if(ally.personality==="bloodthirsty")return a.hp/Math.max(1,a.maxHp)-c.hp/Math.max(1,c.maxHp);
          if(ally.personality==="smart"){const priority=unit=>({healer:0,support:1,mage:2,ranged:3}[String(unit.role||"").toLowerCase()]??4);if(priority(a)!==priority(c))return priority(a)-priority(c);}
          return distance(here,a.position)-distance(here,c.position)||a.hp-c.hp;
        })[0];
        if(!target)break;
        ally.facing=cardinalFacing(here,target.position);
        const d=distance(here,target.position);
        if(order==="spy"){
          const safeGap=hostileReach(target)+1;
          if(d>safeGap){
            const next=stepToward(here,target.position,ally,p=>distance(p,target.position)>=safeGap);
            if(next&&spendUnitMovement(ally,next)){b.log.unshift(`${ally.name} shadowed ${target.name} without engaging.`);continue;}
          }else if(d<safeGap){
            const retreat=adjacent(here).filter(p=>canOccupy(p,ally)&&distance(p,target.position)>d).sort((a,c)=>distance(c,target.position)-distance(a,target.position))[0];
            if(retreat&&spendUnitMovement(ally,retreat)){b.log.unshift(`${ally.name} kept its distance from ${target.name}.`);continue;}
          }
          break;
        }
        let ambushReady=order!=="ambush";
        if(order==="ambush"){
          const face=CARDINALS[target.facing]||CARDINALS.S;
          const behind={x:target.position.x-face.x,y:target.position.y-face.y};
          ambushReady=here.x===behind.x&&here.y===behind.y;
          if(!ambushReady){
            const next=stepToward(here,behind,ally);
            if(next&&spendUnitMovement(ally,next)){b.log.unshift(`${ally.name} maneuvered behind ${target.name} for an ambush.`);continue;}
            break;
          }
        }
        if(d<=reach&&order!=="spy"&&ambushReady&&!ally.holdFire){
          const supportBP=performCreatureSkill(ally,target,true);
          if(supportBP>0){ally.turnBP=Math.max(0,ally.turnBP-supportBP);continue;}
        }
        const allyFormation=formationKind(ally);
        if(allyFormation==="flanker"||allyFormation==="backstab"){
          const face=CARDINALS[target.facing]||CARDINALS.S,flanks=[{x:target.position.x-face.y,y:target.position.y+face.x},{x:target.position.x+face.y,y:target.position.y-face.x}];
          const behind={x:target.position.x-face.x,y:target.position.y-face.y};
          const preferred=allyFormation==="backstab"?[behind,...flanks]:flanks;
          const next=approachSlot(ally,target,preferred);
          if(next&&spendUnitMovement(ally,next)){ally.facing=cardinalFacing(next,target.position);b.log.unshift(ally.name+" maneuvered to surround "+target.name+" from the "+allyFormation+" position.");continue;}
        }
        if(order==="guard"){
          const anchor=ally.guardPosition,leash=p=>distance(p,anchor)<=2,enemyThreat=hostileReach(target);
          if(allyFormation==="backline"&&(d<=Math.max(enemyThreat,1)||alliedAt(here.x,here.y,ally)>0)){
            const safer=adjacent(here).filter(p=>canOccupy(p,ally)&&leash(p)&&distance(p,target.position)<=reach&&distance(p,target.position)>enemyThreat).sort((a,c)=>distance(c,target.position)-distance(a,target.position))[0];
            if(safer&&spendUnitMovement(ally,safer)){b.log.unshift(`${ally.name} retreated to a safer firing position.`);continue;}
          }
          if(d>reach){
            const next=approachSlot(ally,target)||stepToward(here,target.position,ally,leash);
            if(next&&spendUnitMovement(ally,next)){b.log.unshift(`${ally.name} advanced toward ${target.name} to join the engagement.`);continue;}
          }
        }
        if(order==="chase"&&d>reach){
          const next=approachSlot(ally,target)||stepToward(here,target.position,ally);
          if(next&&spendUnitMovement(ally,next)){b.log.unshift(`${ally.name} chased ${target.name}.`);continue;}
        }
        if(d<=reach&&order!=="spy"&&ambushReady&&!ally.holdFire){
          const skillBP=performCreatureSkill(ally,target);
          if(skillBP>0){ally.turnBP=Math.max(0,ally.turnBP-skillBP);continue;}
          if(d>ownReach(commandStack||ally)||ally.turnBP<2)break;
          hitEnemy(ally,target);ally.turnBP-=2;continue;
        }
        break;
      }
    }
    if(!livingEnemies().length){
      const turnResult=completeCombatTurn(s,b);
      expireDownedEnemies(s,b);
      updateBattleClearState(b);
      if(!b.active)finishCombat(s,b);
      return {...turnResult,active:b.active,cleared:updateBattleClearState(b)};
    }

    // Enemy turns use their own speed-based Battle Point budgets. The Demon Lord is the default objective;
    // the Core takes priority only when visible and within attack range.
    const core=b.coreUnit||{id:"dungeon-core",name:"Dungeon Core",hp:1,maxHp:1,status:"active",position:{...floor(s,b.floorId).core}};
    b.coreUnit=core;
    const player=s.player,rooms=s.dungeon.rooms.filter(r=>r.floorId===b.floorId);
    const allAllies=()=>livingAllies().filter(u=>u.position);
    const isLarge=u=>Math.max(Number(u.totalSize)||0,unitSize(u))>=2.5;
    const lineClear=(from,to,enemyIdForSight=null)=>{
      const dx=to.x-from.x,dy=to.y-from.y,steps=Math.max(Math.abs(dx),Math.abs(dy));
      for(let i=1;i<steps;i++){
        const x=Math.round(from.x+dx*i/steps),y=Math.round(from.y+dy*i/steps);
        if(rooms.some(r=>r.x===x&&r.y===y&&r.blocking))return false;
        if(allAllies().some(u=>u.position.x===x&&u.position.y===y&&isLarge(u)))return false;
        if(livingEnemies().some(u=>u.id!==enemyIdForSight&&u.position.x===x&&u.position.y===y&&isLarge(u)))return false;
      }
      return true;
    };
    const canSee=(enemy,target)=>{
      const dx=target.x-enemy.position.x,dy=target.y-enemy.position.y,dist=Math.max(Math.abs(dx),Math.abs(dy));
      if(dist===0)return true;
      const room=rooms.find(r=>r.x===enemy.position.x&&r.y===enemy.position.y);
      // Hard vision ceiling: no unit can see beyond three tiles, even in
      // open terrain. Walls and large units still block the line of sight.
      let range=room?1:3,orientation=null;range=Math.max(1,Math.floor(range*(1-localizedInjuryEffects(enemy).perceptionPenalty/100)));
      if(/corridor_(horizontal|vertical)$/.test(room?.template||"")){
        range=3;orientation=room.template.endsWith("horizontal")?"horizontal":"vertical";
      }
      if(dist>3||dist>range)return false;
      if(orientation==="horizontal"&&(dy!==0||dx===0))return false;
      if(orientation==="vertical"&&(dx!==0||dy===0))return false;
      range=Math.min(range,visibilityRangeAt(s,enemy.position,b.floorId));
      if(dist>range)return false;
      return lineClear(enemy.position,target,enemy.id);
    };
    const sightTiles=enemy=>{
      const out=[];for(let y=0;y<height;y++)for(let x=0;x<width;x++)if(canSee(enemy,{x,y}))out.push({x,y});return out;
    };
    // Human party stacks are composition-limited: at most two frontliners
    // and two backliners may occupy the same tile. Monster units do not use
    // this rule; their own size-based stack limits are handled separately.
    const canHumanPartyOccupy=(mover,x,y)=>{
      if(!b.partyState||mover.race!=="Human")return livingEnemies().filter(v=>v.id!==mover.id&&v.position.x===x&&v.position.y===y).length<4;
      const occupants=livingEnemies().filter(v=>v.id!==mover.id&&v.position.x===x&&v.position.y===y);
      if(occupants.length>=4)return false;
      const category=unit=>{
        const kind=formationKind(unit);
        if(["frontline","flanker"].includes(kind))return "front";
        if(kind==="backline")return "back";
        return "midline";
      };
      const wanted=category(mover);
      return wanted==="midline"||occupants.filter(v=>category(v)===wanted).length<2;
    };
    const canEnemyStep=(enemy,fromX,fromY,x,y,allowPartyBlockers=false)=>{
      if(x<0||y<0||x>=width||y>=height||
        rooms.some(r=>r.x===x&&r.y===y&&(r.blocking||r.template==="wall"))||
        (!allowPartyBlockers&&!canHumanPartyOccupy(enemy,x,y)))return false;
      const knownTrap=activeDungeonTrapAt(s,b.floorId,{x,y});
      if(knownTrap&&partyKnowsTrap(s,b,enemy,knownTrap.id))return false;
      const from={x:fromX,y:fromY},dx=x-fromX,dy=y-fromY;
      if(Math.abs(dx)+Math.abs(dy)!==1)return false;
      try{movementTileRule(s,b,from,{x,y},dx,dy);}catch{return false;}
      return true;
    };
    const routeStep=(enemy,goal,allowPartyBlockers=false)=>{
      const key=(x,y)=>x+","+y,dist=new Map(),first=new Map(),open=[{x:enemy.position.x,y:enemy.position.y,cost:0}];
      dist.set(key(enemy.position.x,enemy.position.y),0);
      // Dungeon movement is orthogonal. Diagonal steps would let a party
      // cut across corridor walls or bypass a corridor's directional entry.
      const dirs=[[0,-1],[1,0],[0,1],[-1,0]];
      let bestKey=key(enemy.position.x,enemy.position.y),bestHeuristic=distance(enemy.position,goal),bestCost=0;
      while(open.length){
        open.sort((a,c)=>a.cost-c.cost);
        const node=open.shift(),nk=key(node.x,node.y);
        if(node.cost!==dist.get(nk))continue;
        const heuristic=distance(node,goal);
        if(heuristic<bestHeuristic||(heuristic===bestHeuristic&&node.cost<bestCost)){
          bestKey=nk;bestHeuristic=heuristic;bestCost=node.cost;
        }
        if(node.x===goal.x&&node.y===goal.y){bestKey=nk;break;}
        for(const [dx,dy] of dirs){
          const x=node.x+dx,y=node.y+dy,k=key(x,y);
          if(!canEnemyStep(enemy,node.x,node.y,x,y,allowPartyBlockers))continue;
          const nc=node.cost+1;
          if(nc<(dist.get(k)??Infinity)){dist.set(k,nc);first.set(k,first.get(nk)||{x,y});open.push({x,y,cost:nc});}
        }
      }
      return bestKey===key(enemy.position.x,enemy.position.y)?null:first.get(bestKey)||null;
    };
    const shovePastDungeonDefender=(enemy,next)=>{
      if(objective!=="dungeon_snipe")return;
      const blocker=(s.units||[]).find(u=>u.status==="active"&&u.hp>0&&u.floorId===b.floorId&&u.position?.x===next.x&&u.position?.y===next.y);
      if(!blocker)return;
      const exits=[[0,-1],[1,0],[0,1],[-1,0]].map(([dx,dy])=>({x:next.x+dx,y:next.y+dy})).filter(p=>{
        if(p.x<0||p.y<0||p.x>=width||p.y>=height||
          rooms.some(r=>r.x===p.x&&r.y===p.y&&(r.blocking||r.template==="wall"))||
          s.units.some(u=>u.id!==blocker.id&&u.status==="active"&&u.floorId===b.floorId&&u.position?.x===p.x&&u.position?.y===p.y)||
          b.enemies.some(u=>u.id!==enemy.id&&u.status==="active"&&u.position?.x===p.x&&u.position?.y===p.y)||
          (b.playerPosition.x===p.x&&b.playerPosition.y===p.y))return false;
        try{movementTileRule(s,b,next,p,p.x-next.x,p.y-next.y);return true;}catch{return false;}
      });
      if(exits.length){blocker.position=exits[0];b.log.unshift(enemy.name+" shoved past "+blocker.name+" to keep the Dungeon Snipe moving.");}
      else{const damage=Math.max(1,Math.ceil((Number(enemy.damage)||1)*1.75));blocker.hp=Math.max(0,(Number(blocker.hp)||0)-damage);normalizeUnitStack(blocker);if(blocker.hp<=0)blocker.status="defeated";b.log.unshift(enemy.name+" struck the blocking "+blocker.name+" with an elite attack for "+damage+" damage.");}
    };
    const loseAllCores=()=>{
      const otherCores=[...(b.cores||[]),...(player.cores||[]),...(s.dungeon.cores||[])].filter((c,i,a)=>c.id!==core.id&&(c.status||"active")!=="destroyed"&&(c.hp===undefined||c.hp>0)&&a.findIndex(v=>v.id===c.id)===i);
      if(otherCores.length){core.hp=0;core.status="destroyed";return false;}
      core.hp=0;core.status="destroyed";player.hp=0;
      for(const u of s.units){if(u.status==="active"){u.status="defeated";u.hp=0;}}
      for(const v of s.vassals||[]){if(v.status==="active")v.status="dead";}
      b.active=false;b.defeat=true;
      b.log.unshift("The final Dungeon Core was destroyed. The Demon Lord and all remaining minions have perished.");
      addEvent(s,"combat","The last owned Dungeon Core was destroyed. The Demon Lord and all minions died instantly.");
      return true;
    };
    const reviveHelpers=[...livingEnemies()];
    for(const helper of reviveHelpers){
      const healer=helper.role==="healer",cost=healer?2:3,wait=healer?1:2;
      const candidates=b.enemies.filter(e=>e.status==="downed"&&b.turn-(e.downedAtTurn??b.turn)>=wait)
        .filter(e=>healer?(distance(helper.position,e.position)<=(helper.reviveRange||3)&&lineClear(helper.position,e.position)):(helper.position.x===e.position.x&&helper.position.y===e.position.y));
      const target=candidates.sort((a,c)=>((a.hp/a.maxHp)-getRelationship(s,helper.id,a.id).bond*.002)-((c.hp/c.maxHp)-getRelationship(s,helper.id,c.id).bond*.002))[0];
      if(target&&Number(helper.turnBP||0)>=cost){
        helper.turnBP-=cost;target.status="active";target.hp=Math.max(1,Math.ceil(target.maxHp*.25));delete target.downedAtTurn;delete target.downedAtRound;delete target.downedHp;target.icon=null;
        recordCharacterRevived(s,helper.id,target.id);b.log.unshift(helper.name+" revived "+target.name+" for "+target.hp+"/"+target.maxHp+" HP · "+cost+" BP.");
      }
    }
    const enemyOrder=[...livingEnemies()];
    const relationshipGroups=[enemyOrder,livingAllies()];for(const group of relationshipGroups)for(const member of group){const companions=group.filter(other=>other.id!==member.id);member.teamworkTrust=companions.length?companions.reduce((n,other)=>n+getRelationship(s,member.id,other.id).trust,0)/companions.length:50;member.teamworkBond=companions.length?companions.reduce((n,other)=>n+getRelationship(s,member.id,other.id).bond,0)/companions.length:0;}
    player.position={...b.playerPosition};
    const detectionObservers=[player,...livingAllies()];
    for(const unit of [player,...livingAllies(),...enemyOrder])applyExtremeLightEffects(s,b,unit);
    for(const observer of detectionObservers)for(const hiddenTarget of enemyOrder)detectStealthForObserver(s,b,observer,hiddenTarget,detectionObservers);
    // Recalculate the complete party vision set every turn; never carry old yellow tiles forward.
    for(const scout of enemyOrder)scout.sightTiles=sightTiles(scout);
    const enemyCanSeeObjective=e=>sightTiles(e).some(p=>
      (core.status==="active"&&core.hp>0&&p.x===core.position.x&&p.y===core.position.y)||
      (p.x===b.playerPosition.x&&p.y===b.playerPosition.y&&!stealthTargetHidden(e,player)))||stealthAware(e,player);
    // Shared party memory: unexplored tiles are the only exploration goals.
    if(!b.partyState)b.partyState={mode:"explore",visited:[],target:null,stuckTurns:0,entrance:{...(floor(s,b.floorId).entrance||{x:0,y:0})}};
    const party=b.partyState;party.objective=INVADER_OBJECTIVES[party.objective]?party.objective:"dungeon_clear";const objective=party.objective;
    if(party.ambushState?.status==="release_pending"&&b.turn>Number(party.ambushState.readyTurn||0)){
      if(activateRaidPartyAmbush(party,enemyOrder,b.turn))b.log.unshift("The human party released its coordinated ambush together · all ready members struck on the same turn.");
    }
    if((party.ambushState?.status==="released"&&b.turn>Number(party.ambushState.releaseTurn||0))||
       (party.ambushState?.status==="compromised"&&b.turn>Number(party.ambushState.compromisedTurn||0)))party.ambushState=null;
    if(!Array.isArray(party.recentDeaths))party.recentDeaths=[];
    if(!Array.isArray(party.lootCollected))party.lootCollected=[];
    if(!Array.isArray(party.escapedIds))party.escapedIds=[];
    if(!Array.isArray(party.discoveries))party.discoveries=[];if(!Array.isArray(party.trapsAttempted))party.trapsAttempted=[];if(!Array.isArray(party.trapsTriggered))party.trapsTriggered=[];
    if(objective==="looting"&&!party.lootTeamIds){party.lootTeamIds=enemyOrder.filter((e,i)=>i<Math.ceil(enemyOrder.length/2)).map(e=>e.id);party.distractionTeamIds=enemyOrder.filter(e=>!party.lootTeamIds.includes(e.id)).map(e=>e.id);}
    const refreshPartyVision=()=>{
      for(const scout of enemyOrder)scout.sightTiles=sightTiles(scout);
      party.visibleTiles=[...new Set(enemyOrder.filter(e=>e.status==="active").flatMap(e=>(e.sightTiles||[]).map(p=>p.x+","+p.y)))];
      return party.visibleTiles;
    };
    refreshPartyVision();
    const activeParty=b.enemies.filter(e=>e.status==="active"||e.status==="downed");
    const partyLeaderStates=party.partyLeaderStates&&typeof party.partyLeaderStates==="object"?party.partyLeaderStates:{};
    if(!Object.keys(partyLeaderStates).length){
      party.partyLeaderStates={legacy:{partyId:"legacy-deployment",memberIds:enemyOrder.map(member=>member.id),leaderId:party.leaderId||enemyOrder.find(member=>member.status==="active")?.id||null,leaderDeaths:0,recentDeaths:[],dutyAssignments:{},doctrineLeaderId:null,leaderProfile:{},leaderDoctrine:null}};
    }
    const leaderOrderChanges=[];
    const persistentRegistry=s.world?.order?.namedAdventurers;
    for(const [partyId,groupState] of Object.entries(party.partyLeaderStates)){
      const members=enemyOrder.filter(member=>groupState.memberIds?.includes(member.id));
      if(!members.length)continue;
      groupState.recentDeaths=Array.isArray(groupState.recentDeaths)?groupState.recentDeaths:[];
      const previousGroupLeader=(b.enemies||[]).find(member=>member.id===groupState.leaderId)||null;
      if(!previousGroupLeader||previousGroupLeader.status!=="active"||Number(previousGroupLeader.hp)<=0){
        const successor=members.find(member=>member.status==="active"&&Number(member.hp)>0);
        if(successor&&successor.id!==groupState.leaderId){
          groupState.leaderDeaths=(Number(groupState.leaderDeaths)||0)+1;
          groupState.leaderId=successor.id;
          const persistentParty=persistentRegistry?.parties?.[partyId];
          if(persistentParty)persistentParty.leaderId=successor.id;
          b.log.unshift(successor.name+" took command"+(previousGroupLeader?" from "+previousGroupLeader.name:" after the previous leader became unavailable")+" as leader of "+(persistentParty?.name||"their party")+".");
          if(groupState.leaderDeaths>=3)groupState.retreatReason="Three party leaders were killed.";
        }else if(!successor)groupState.leaderId=null;
      }
      groupState.recentDeaths=groupState.recentDeaths.filter(death=>b.turn-Number(death.turn||0)<=2);
      const dutyRefresh=refreshRaidPartyDuties(groupState,members,b.turn);
      for(const change of dutyRefresh.changes)leaderOrderChanges.push(change.toId
        ?"Party reassigned "+change.duty+" duty from "+change.fromName+" to "+change.toName+"."
        :"Party lost its "+change.duty+" duty after "+change.fromName+" became unavailable.");
      const groupLeader=members.find(member=>member.id===groupState.leaderId&&member.status==="active")||null;
      if(!groupLeader)continue;
      const groupDoctrine=raidPartyDoctrine(groupLeader,objective,members.filter(member=>member.status==="active"||member.status==="downed"));
      groupDoctrine.goal=party.leaderGoal||objective;
      groupState.leaderProfile=clone(normalizePlaystyle(groupLeader.playstyle||{}).party_leadership);
      if(groupState.doctrineLeaderId!==groupLeader.id){
        applyRaidLeaderOrders(s,groupState,members,groupLeader,groupDoctrine);
        groupState.doctrineLeaderId=groupLeader.id;
      }
      groupState.leaderDoctrine=clone(groupDoctrine);
      const assignments=assignRaidSquadOrders(groupState,members,groupLeader,groupDoctrine,objective,b.turn);
      for(const change of assignments.changes)leaderOrderChanges.push(change.from
        ?"Party leader reassigned Stack "+(change.stackIndex+1)+" from "+change.from+" to "+change.to+"."
        :"Party leader assigned Stack "+(change.stackIndex+1)+" to "+change.to+".");
    }
    for(const message of leaderOrderChanges)b.log.unshift(message);
    party.recentDeaths=party.recentDeaths.filter(death=>b.turn-Number(death.turn||0)<=2);
    const primaryGroup=party.partyLeaderStates[party.primaryPartyId]||Object.values(party.partyLeaderStates)[0]||null;
    if(primaryGroup?.leaderId)party.leaderId=primaryGroup.leaderId;
    if(primaryGroup){
      party.squadOrderLeaderId=primaryGroup.squadOrderLeaderId||primaryGroup.leaderId||null;
      party.squadOrders=clone(primaryGroup.squadOrders||{});
      party.squadOrderSignature=primaryGroup.squadOrderSignature||null;
      party.commandedFormationByMember=clone(primaryGroup.commandedFormationByMember||{});
      party.dutyAssignments=clone(primaryGroup.dutyAssignments||party.dutyAssignments||{});
    }
    party.leaderDeaths=Object.values(party.partyLeaderStates).reduce((total,group)=>total+(Number(group.leaderDeaths)||0),0);
    if(party.leaderDeaths>=3)party.retreatReason=party.retreatReason||"Three party leaders were killed.";
    const raidLeader=enemyOrder.find(member=>member.id===primaryGroup?.leaderId&&member.status==="active")||null;
    const leaderGoal=party.leaderGoal||({grinding:"exp_farm",looting:"loot",rescue_captive:"rescue"}[objective]||objective);
    party.leaderGoal=leaderGoal;
    const raidDoctrine=clone(primaryGroup?.leaderDoctrine||raidPartyDoctrine(raidLeader,objective,activeParty));
    raidDoctrine.goal=leaderGoal;
    const raidProfile=raidObjectiveProfile(objective,raidDoctrine);
    party.leaderProfile=raidLeader?clone(normalizePlaystyle(raidLeader.playstyle||{}).party_leadership):party.leaderProfile||{};
    party.leaderDoctrine=clone(raidDoctrine);
    const partyMaxHp=b.enemies.reduce((n,e)=>n+(e.maxHp||0),0);
    const partyCurrentHp=b.enemies.reduce((n,e)=>n+(e.status==="active"?Math.max(0,e.hp||0):e.status==="downed"?Math.max(0,Number(e.downedHp)||0):0),0);
    const partyHpPct=partyMaxHp?partyCurrentHp/partyMaxHp*100:0;
    const partyResourceRatio=key=>{const members=activeParty.filter(e=>e.status==="active");const current=members.reduce((n,e)=>n+Math.max(0,Number(e[key])||0),0),cap=members.reduce((n,e)=>n+(key==="mana"?effectiveMaxMana(e):effectiveMaxStamina(e)),0);return cap?clamp(current/cap,0,1):0;};
    const visibleHostileUnits=enemyOrder.reduce((set,e)=>{const sight=e.sightTiles||sightTiles(e);for(const u of s.units.filter(v=>v.status==="active"&&v.hp>0&&v.position&&((sight.some(p=>p.x===v.position.x&&p.y===v.position.y)&&!stealthTargetHidden(e,v))||stealthAware(e,v))))set.add(u.id);return set;},new Set());
    const visibleHostileMembers=(s.units||[]).filter(u=>u.status==="active"&&u.hp>0&&u.position&&enemyOrder.some(e=>(e.sightTiles||[]).some(p=>p.x===u.position.x&&p.y===u.position.y)&&!stealthTargetHidden(e,u)));
    const strongHostileMembers=visibleHostileMembers.filter(u=>stealthEffectiveTier(u)===0&&(Math.max(Number(u.size)||0,Number(u.totalSize)||0)>=2.5||["A","S","SS","SSS"].includes(String(u.rank||"").toUpperCase())||Number(u.maxHp||0)>=Math.max(30,...enemyOrder.map(e=>Number(e.maxHp)||1))*1.5));
    const visibleThreatsFor=observer=>{
      if(!observer)return 0;
      const sight=observer.sightTiles||sightTiles(observer),weights=new Map();
      for(const u of s.units.filter(v=>v.status==="active"&&v.hp>0&&v.position)){
        const inSight=sight.some(p=>p.x===u.position.x&&p.y===u.position.y);
        if((inSight&&!stealthTargetHidden(observer,u))||stealthAware(observer,u))weights.set(u.id,stealthEffectiveTier(u)>0?1.1:1);
      }
      const demonInSight=sight.some(p=>p.x===b.playerPosition.x&&p.y===b.playerPosition.y);
      if((demonInSight&&!stealthTargetHidden(observer,player))||stealthAware(observer,player))weights.set("demon-lord",stealthEffectiveTier(player)>0?1.1:1);
      if(core.status==="active"&&sight.some(p=>p.x===core.position.x&&p.y===core.position.y))weights.set("dungeon-core",1);
      return [...weights.values()].reduce((sum,value)=>sum+value,0);
    };
    const fleeChance=(member,partyWide=false)=>{
      const hpPct=partyWide?partyHpPct:(member.maxHp?member.hp/member.maxHp*100:0);
      let chance=Math.min(25,Math.max(0,25*(100-hpPct)/75));
      // Threat pressure only influences retreat after the party/member
      // has actually suffered damage. A healthy party never flees merely
      // because enemies are visible.
      if(hpPct<100){const threatObserver=partyWide?(enemyOrder.find(e=>e.id===party.leaderId)||member):member;chance+=Math.min(15,visibleThreatsFor(threatObserver)*3);}
      chance+=party.recentDeaths.length*10;
      if(partyWide){
        chance*=raidProfile.retreatMultiplier;
        chance+=(raidDoctrine.caution-50)*.08-(raidDoctrine.aggressiveness-50)*.06-(raidDoctrine.recklessness-50)*.04;
      }else{
        const survival=normalizePlaystyle(member.playstyle||{}).survival;
        chance+=(50-survival.risk_tolerance)*.06+(survival.self_preservation-50)*.05;
      }
      const companions=enemyOrder.filter(e=>e.id!==member.id&&["active","downed"].includes(e.status));if(companions.length){const trust=companions.reduce((n,e)=>n+getRelationship(s,member.id,e.id).trust,0)/companions.length,bond=companions.reduce((n,e)=>n+getRelationship(s,member.id,e.id).bond,0)/companions.length;chance-=Math.max(0,trust-40)*.12;chance-=bond*.08;}
      chance+=Number(combatAttributes(member).woundFleePenalty||0);chance+=statusScale(member,"fearful",30);if(hasStatus(member,"encouraged"))chance*=.5;if(hasStatus(member,"rallied")&&!party.retreatReason)chance=0;
      chance-=Math.max(0,party.enemyKills||0)*10;
      const personalReserve=Math.min(resourceRatio(member,"stamina"),resourceRatio(member,"mana"));
      const groupReserve=Math.min(partyResourceRatio("stamina"),partyResourceRatio("mana"));
      if(partyWide&&groupReserve<.12)chance+=35;else if(partyWide&&groupReserve<.22)chance+=12;
      if(!partyWide&&personalReserve<.08)chance+=35;else if(!partyWide&&personalReserve<.15)chance+=15;
      const trait=member.personality;
      if(objective==="vengeance"&&hpPct>20)chance=0;
      if(objective==="dungeon_snipe")chance=0;
      if(objective==="exploration"&&demonSpotted&&partyHpPct>=60&&Math.min(partyResourceRatio("stamina"),partyResourceRatio("mana"))>=.25)chance=0;
      if(objective==="grinding"&&strongHostileMembers.length)chance+=20;
      if(objective==="looting"&&strongHostileMembers.length)chance+=30;
      if(objective==="grinding"&&visibleHostileUnits.size>=3)chance+=20;
      if(objective==="looting"&&visibleHostileUnits.size>=2)chance+=25;
      if(objective==="grinding"||objective==="looting")chance=Math.min(95,chance*1.25);
      if(trait==="brave")chance*=.5;
      if(trait==="cowardly")chance*=1.5;
      if(trait==="loyal")chance*=.75;
      if(trait==="cautious")chance*=1.2;
      if(trait==="proud")chance*=.8;
      if(trait==="greedy"&&party.lootCollected.length>=2)chance+=10+party.lootCollected.length*2;
      if(trait==="simple")chance*=.9;
      return clamp(chance,0,95);
    };
    const entrance=party.entrance||floor(s,b.floorId).entrance||{x:0,y:0};
    if(party.retreatReason)for(const e of activeParty)e.retreating=true;
    const retreating=!!party.retreatReason||activeParty.some(e=>e.retreating);
    const demonSpotted=enemyOrder.some(e=>stealthAware(e,player)||((e.sightTiles||[]).some(p=>p.x===b.playerPosition.x&&p.y===b.playerPosition.y)&&!stealthTargetHidden(e,player)));
    if(!party.retreatReason&&((objective==="grinding"||objective==="looting")&&demonSpotted)){
      party.retreatReason="The party spotted the Demon Lord and fled according to its "+INVADER_OBJECTIVES[objective].name+" objective.";for(const e of activeParty)e.retreating=true;b.log.unshift(party.retreatReason);
    }
    if(!party.retreatReason&&objective==="exploration"&&demonSpotted&&(partyHpPct<60||Math.min(partyResourceRatio("stamina"),partyResourceRatio("mana"))<.25)){party.retreatReason="The exploration party encountered the Demon Lord while in poor condition and retreated.";for(const e of activeParty)e.retreating=true;b.log.unshift(party.retreatReason);}
    if(!party.retreatReason&&objective==="exploration"&&(visibleHostileUnits.size>=5||strongHostileMembers.length>0)){party.retreatReason="The exploration party encountered an overwhelming group or a powerful monster.";for(const e of activeParty)e.retreating=true;b.log.unshift(party.retreatReason);}
    if(!party.retreatReason&&objective==="looting"&&(visibleHostileUnits.size>=5||strongHostileMembers.length>0)){party.retreatReason="The looting party retreated from a dangerous group of monsters.";for(const e of activeParty)e.retreating=true;b.log.unshift(party.retreatReason);}
    if(!party.retreatReason&&objective==="vengeance"&&partyHpPct<=20){party.retreatReason="The Vengeance party suffered critical losses and can no longer continue.";for(const e of activeParty)e.retreating=true;b.log.unshift(party.retreatReason);}
    if(!party.retreatReason&&objective==="questing"){
      const questReserve=Math.min(partyResourceRatio("stamina"),partyResourceRatio("mana"));
      const noRecovery=activeParty.filter(e=>e.status==="active").every(e=>!(Number(e.healthPotions||0)+Number(e.healingPotions||0)+Number(e.hpPotions||0)+Number(e.manaPotions||0)+Number(e.staminaPotions||0)>0));
      if(partyHpPct<=30||(questReserve<=.12&&noRecovery)){party.retreatReason="The questing party retreated because its health or recovery resources were critically low.";for(const e of activeParty)e.retreating=true;b.log.unshift(party.retreatReason);}
    }
    if(!party.retreatReason&&objective==="exploration"&&Math.min(partyResourceRatio("stamina"),partyResourceRatio("mana"))<.12&&Math.random()<.25){party.retreatReason="The exploration party is slowly withdrawing after exhausting its resources.";for(const e of activeParty)e.retreating=true;b.log.unshift(party.retreatReason);}
    if(!party.retreatReason&&party.leaderId){
      const leader=b.enemies.find(e=>e.id===party.leaderId&&e.status==="active");
      const groupReserve=Math.min(partyResourceRatio("stamina"),partyResourceRatio("mana"));
      if(leader&&groupReserve<.3&&!party.resourceWithdrawing){party.resourceWithdrawing=true;party.resourceWithdrawTarget=s.dungeon.rooms.filter(r=>r.floorId===b.floorId&&r.template==="safe_room").sort((a,z)=>distance(leader.position,a)-distance(leader.position,z))[0]||party.entrance;b.log.unshift("The human party is withdrawing toward a safe recovery point to conserve resources, not fleeing the dungeon.");}
      if(party.resourceWithdrawing&&groupReserve>=.65){party.resourceWithdrawing=false;party.resourceWithdrawTarget=null;b.log.unshift("The human party has recovered enough resources to resume its objective.");}
      if(leader&&Math.random()*100<fleeChance(leader,true)){
        party.retreatReason=leader.personality==="greedy"&&party.lootCollected.length>=2?"The greedy leader ordered a retreat with the party's collected loot.":"The party leader ordered a retreat.";
        for(const e of activeParty)e.retreating=true;
        b.log.unshift(party.retreatReason+" Party health: "+Math.round(partyHpPct)+"%; flee chance: "+Math.round(fleeChance(leader,true))+"%.");
      }
    }
    if(party.retreatReason){
      beginRaidPartyRetreat(party,activeParty,party.retreatReason,b.turn,entrance,s);
      const plan=party.retreatPlan;
      if(plan?.abandonedAtTurn===b.turn&&!plan.abandonmentAnnounced){
        const bolters=(plan.bolterIds||[]).map(id=>b.enemies.find(member=>member.id===id)?.name).filter(Boolean);
        if(bolters.length)b.log.unshift(bolters.join(", ")+" broke ranks during the rout and is fleeing independently, leaving the party behind.");
        plan.abandonmentAnnounced=true;
      }
    }
    for(const e of activeParty){
      if(party.resourceWithdrawing&&!e.retreating&&e.status==="active"){
        const goal=party.resourceWithdrawTarget||party.entrance;
        if(e.position.x!==goal.x||e.position.y!==goal.y){const step=routeStep(e,goal);if(step&&spendUnitMovement(e,step)){e.resourceWithdrawing=true;continue;}}
        e.resourceResting=true;
      }
      if(e.retreating||e.id!==party.leaderId){
        if(hasStatus(e,"rallied")&&!party.retreatReason)e.retreating=false;if(!e.retreating&&e.status==="active"&&Math.random()*100<fleeChance(e,false)){
          e.retreating=true;b.log.unshift(e.name+" broke away and is fleeing toward the entrance.");
        }
      }
    }
    if(!party.formation){
      const origin={...(enemyOrder[0]?.position||party.entrance)};
      party.formation={origin,slots:Object.fromEntries(enemyOrder.map(e=>[e.id,{x:e.position.x-origin.x,y:e.position.y-origin.y}]))};
    }
    party.visited=Array.isArray(party.visited)?party.visited:[];
    const visitKey=p=>p.x+","+p.y;
    const recordPartyRoomDiscovery=e=>{
      const found=rooms.find(r=>r.x===e.position.x&&r.y===e.position.y);
      if(!found||party.discoveries.includes(found.id))return;
      party.discoveries.push(found.id);
      if(["chest","vault","secret_loot"].includes(found.template)){const reward=rollDungeonChestLoot(s);party.lootCollected.push({roomId:found.id,template:found.template,turn:b.turn,reward});b.log.unshift("The human party looted "+found.name+": "+reward.label+".");}
      if(objective==="questing"&&party.quest&&!party.questCompleted&&party.quest.targetType==="room"&&(found.id===party.quest.targetId||found.template===party.quest.targetId||!party.quest.targetId)){
        if(party.quest.action==="destroy")found.destroyed=true;
        party.questCompleted=true;b.log.unshift("Quest objective "+party.quest.action+" completed in "+found.name+".");
      }
      if(objective==="questing"&&party.quest&&!party.questCompleted&&party.quest.targetType==="staircase"&&found.template==="staircase"){party.questCompleted=true;b.log.unshift("Quest objective reached: staircase.");}
      b.log.unshift("The human party discovered "+found.name+".");
    };
    for(const e of enemyOrder){const k=visitKey(e.position);if(!party.visited.includes(k))party.visited.push(k);}
    const walkableTiles=[];
    for(let y=0;y<height;y++)for(let x=0;x<width;x++){
      if(!rooms.some(r=>r.x===x&&r.y===y&&(r.blocking||r.template==="wall")))walkableTiles.push({x,y});
    }
    const partyLeader=enemyOrder[0];
    const partyCenter=enemyOrder.reduce((p,e)=>({x:p.x+e.position.x/Math.max(1,enemyOrder.length),y:p.y+e.position.y/Math.max(1,enemyOrder.length)}),{x:0,y:0});
    if(objective==="looting"&&!party.lootSplitLogged){const mobs=(s.units||[]).filter(u=>u.status==="active"&&u.hp>0&&u.floorId===b.floorId&&u.position);if(mobs.length)party.distractionTarget={...mobs.sort((a,z)=>distance(partyCenter,a.position)-distance(partyCenter,z.position))[0].position};party.lootSplitLogged=true;b.log.unshift("The looting party split into a looting team and a distraction team.");}
    if(!party.coreSaboteurId&&enemyOrder.some(e=>(e.sightTiles||[]).some(p=>p.x===core.position.x&&p.y===core.position.y))&&["vengeance","looting","exploration","questing"].includes(objective)){party.coreSaboteurId=enemyOrder.slice().reverse().find(e=>e.status==="active")?.id||null;b.log.unshift("The party split off "+(b.enemies.find(e=>e.id===party.coreSaboteurId)?.name||"a member")+" to attack the Dungeon Core.");}
    const enemyCanEngage=e=>{
      const sight=sightTiles(e),behaviors=e.behaviors||[];
      const formation=behaviors.find(v=>["frontline","midline","backline","flanker","head_on","backstab"].includes(v));
      const style=behaviors.find(v=>["balanced","power","dexterity","magic"].includes(v));
      if((Number.isFinite(e.lastDamageDealtTurn)&&b.turn-e.lastDamageDealtTurn<=1)||(Number.isFinite(e.lastDamagedTurn)&&b.turn-e.lastDamagedTurn<=1))return true;
      let reach=e.range||((e.role==="mage"||e.role==="ranged")?2:1);
      if(formation==="frontline"||formation==="head_on")reach=1;
      if(formation==="midline")reach=Math.max(2,reach);
      if(formation==="backline"||style==="magic")reach=Math.max(3,reach);
      const canReach=p=>sight.some(v=>v.x===p.x&&v.y===p.y)&&distance(e.position,p)<=reach&&hasClearShot(s,b,e.position,p);
      const seesCore=core.status==="active"&&core.hp>0&&canReach(core.position),seesDemon=canReach(b.playerPosition);
      if(objective==="dungeon_snipe")return party.snipeAssignments?.find(a=>a.id===e.id)?.role==="core"?seesCore:seesDemon;
      if(objective==="questing"&&party.quest){
        const q=party.quest,type=q.targetType||"core";
        if(type==="core")return seesCore;
        if(type==="demon_lord")return seesDemon;
        if(type==="mob")return allAllies().some(u=>u.position&&(!q.targetId||u.id===q.targetId||u.unitKey===q.targetId)&&canReach(u.position));
        return false;
      }
      if(objective==="exploration"){if(seesCore&&e.id===party.coreSaboteurId)return true;if(seesDemon)return true;return allAllies().some(u=>u.position&&canReach(u.position));}
      if(seesCore)return true;
      if(seesDemon)return true;
      return allAllies().some(u=>u.position&&canReach(u.position));
    };
    // Spotting a hostile starts an approach, not a formation split. Tactical
    // combat movement begins only once at least one party member can engage.
    const engagedMembers=enemyOrder.filter(e=>e.status==="active"&&!e.retreating&&enemyCanEngage(e));
    if(!party.retreatReason&&!party.ambushState&&raidDoctrine.formation==="stealth_ambush"&&engagedMembers.length>0&&enemyOrder.filter(e=>e.status==="active").length>1){
      const visibleTarget=visibleHostileMembers.slice().sort((a,z)=>distance(partyCenter,a.position)-distance(partyCenter,z.position))[0];
      const coreVisible=core.status==="active"&&core.hp>0&&enemyOrder.some(member=>(member.sightTiles||[]).some(point=>point.x===core.position.x&&point.y===core.position.y));
      const ambushTarget=objective==="dungeon_snipe"&&coreVisible?core:(visibleTarget||(demonSpotted?player:(coreVisible?core:null)));
      if(ambushTarget){
        const plan=createRaidPartyAmbushPlan(party,enemyOrder,ambushTarget,b.turn,walkableTiles);
        if(plan)b.log.unshift("The human party began a coordinated ambush on "+plan.targetName+"; members are moving into synchronized strike positions.");
      }
    }
    const ambushPreparing=party.ambushState?.status==="preparing";
    const ambushReleased=["released","compromised"].includes(party.ambushState?.status);
    const allSeeObjective=!ambushPreparing&&(engagedMembers.length>0||ambushReleased);
    party.engagedMemberIds=allSeeObjective?(engagedMembers.length?engagedMembers.map(e=>e.id):enemyOrder.filter(e=>e.status==="active").map(e=>e.id)):[];
    for(const e of enemyOrder)e.engaged=!!(e.status==="active"&&!e.retreating&&allSeeObjective);
    const allSeen=walkableTiles.every(p=>party.visited.includes(visitKey(p)));
    const chooseExploreTarget=()=>{
      if(allSeen&&objective==="exploration")return {...party.entrance};
      const roomAt=p=>rooms.find(r=>r.x===p.x&&r.y===p.y);
      const unvisited=walkableTiles.filter(p=>!party.visited.includes(visitKey(p)));
      const candidates=unvisited.length?unvisited:walkableTiles;
      const mobs=(s.units||[]).filter(u=>u.status==="active"&&u.hp>0&&u.floorId===b.floorId&&u.position);
      if(objective==="dungeon_snipe")return {...core.position};
      if(objective==="questing"&&party.quest){
        const q=party.quest,type=q.targetType||q.target||"room";
        if(type==="core")return {...core.position};
        if(type==="demon_lord")return {...b.playerPosition};
        if(type==="mob"){const target=mobs.find(u=>!q.targetId||u.id===q.targetId||u.unitKey===q.targetId);if(target)return {...target.position};}
        if(type==="staircase"){const stair=(floor(s,b.floorId).stairs||[])[0]||rooms.find(r=>r.template==="staircase");if(stair)return {...(stair.position||{x:stair.x,y:stair.y})};}
        const room=rooms.find(r=>(!q.targetId||r.id===q.targetId||r.template===q.targetId||r.name===q.targetId)&&(!q.roomTemplate||r.template===q.roomTemplate));
        if(room)return {x:room.x,y:room.y};
      }
      if(objective==="vengeance"&&mobs.length){const target=mobs.slice().sort((a,z)=>distance(partyCenter,a.position)-distance(partyCenter,z.position))[0];return {...target.position};}
      
      if(objective==="looting"){
        const chests=rooms.filter(r=>["chest","vault","secret_loot"].includes(r.template)&&!party.discoveries?.includes(r.id));
        if(chests.length){const target=chests.sort((a,z)=>distance(partyCenter,a)-distance(partyCenter,z))[0];return {x:target.x,y:target.y};}
      }
      if(objective==="vengeance"&&mobs.length===0)return {...core.position};
      if(allSeen&&objective!=="exploration"&&objective!=="dungeon_clear")return {...core.position};
      const leader=b.enemies.find(e=>e.id===party.leaderId);
      const score=p=>{
        const room=roomAt(p),template=room?.template;
        let value=distance(p,partyCenter);
        const chest=["chest","vault","secret_loot"].includes(template);
        if(objective==="looting")value+=chest?-120:40;
        if(objective==="grinding"){const mobHere=mobs.some(u=>u.position.x===p.x&&u.position.y===p.y);value+=chest?-115:mobHere?-100:["monster_den","barracks"].includes(template)?-80:0;}
        if(objective==="vengeance")value+=["monster_den","barracks"].includes(template)?-120:0;
        if(objective==="exploration")value+=chest?-12:0;
        if(objective==="questing"&&party.quest?.targetType==="room")value+=template===party.quest.targetId?-200:0;
        const trap=/^trap_/.test(template),trapPenalty=INVADER_OBJECTIVES[objective].trapChance*80;
        if(trap)value+=trapPenalty;
        if(leader?.personality==="greedy"&&objective==="dungeon_clear")value+=chest?-100:0;
        if(leader?.personality==="smart"&&trap)value+=100;
        if(leader?.personality==="dumb"&&trap)value-=20;
        return value;
      };
      candidates.sort((a,z)=>score(a)-score(z));
      return candidates[0]||{...party.entrance};
    };
    // Rogue reconnaissance uses the party's existing sight, line-of-sight, and stealth rules.
    // A scout moves independently for a short mission, reports from sight range without
    // stepping onto trap/loot tiles, then returns to its original stack before sharing intel.
    party.sharedIntel=Array.isArray(party.sharedIntel)?party.sharedIntel:[];
    party.knownTraps=Array.isArray(party.knownTraps)?party.knownTraps:[];
    party.knownLoot=Array.isArray(party.knownLoot)?party.knownLoot:[];
    party.knownHiddenRooms=Array.isArray(party.knownHiddenRooms)?party.knownHiddenRooms:[];
    party.knownEnemies=Array.isArray(party.knownEnemies)?party.knownEnemies:[];
    party.spyAssignedStacks=Array.isArray(party.spyAssignedStacks)?party.spyAssignedStacks:[];
    const spyRoomType=room=>{
      const template=String(room?.template||"").toLowerCase(),kind=String(room?.kind||"").toLowerCase();
      const trap=/^trap_/.test(template)||kind==="trap";
      const loot=["chest","vault","secret_loot"].includes(template)||kind==="loot"||kind==="treasure";
      const hidden=room?.hidden===true||room?.isHidden===true||room?.secret===true||room?.concealed===true||/secret_room|hidden_room/.test(template)||template==="secret_loot";
      return {trap,loot,hidden};
    };
    const addSpyReport=(scout,type,record)=>{
      const mission=scout.spyMission;if(!mission)return;
      const identity=String(record.id||record.targetId||record.x+","+record.y);
      const key=type+":"+identity;
      mission.reports=Array.isArray(mission.reports)?mission.reports:[];
      if(!mission.reports.some(report=>report.key===key))mission.reports.push({key,type,...clone(record),floorId:b.floorId,scoutId:scout.id,scoutName:scout.name,seenTurn:b.turn});
    };
    const scanSpy=(scout)=>{
      if(!scout?.position||!scout.spyMission)return;
      scout.sightTiles=sightTiles(scout);
      const visible=new Set((scout.sightTiles||[]).map(visitKey));
      for(const room of rooms){
        if(room.floorId!==b.floorId||!visible.has(visitKey({x:room.x,y:room.y})))continue;
        const type=spyRoomType(room);
        if(type.trap)addSpyReport(scout,"trap",{id:room.id,name:room.name,x:room.x,y:room.y,template:room.template});
        if(type.loot&&!type.hidden)addSpyReport(scout,"loot",{id:room.id,name:room.name,x:room.x,y:room.y,template:room.template});
        if(type.hidden){
          const rank=RANK_INDEX[String(scout.rank||"E").toUpperCase()]??0;
          const detectionChance=clamp(45+rank*7+stealthEffectiveTier(scout)*3,45,90);
          if(Math.random()*100<detectionChance){
            addSpyReport(scout,"hidden_room",{id:room.id,name:room.name,x:room.x,y:room.y,template:room.template});
            if(type.loot)addSpyReport(scout,"loot",{id:room.id,name:room.name,x:room.x,y:room.y,template:room.template});
          }
        }
      }
      const hostiles=[...(s.units||[]).filter(unit=>unit.status==="active"&&unit.hp>0&&unit.floorId===b.floorId&&unit.position),s.player].filter(Boolean);
      for(const target of hostiles){
        const position=target.id==="player"?b.playerPosition:target.position;
        if(!position||!visible.has(visitKey(position))||target.status==="defeated"||Number(target.hp)<=0)continue;
        const stealthed=stealthEffectiveTier(target)>0;
        if(stealthed&&!stealthAware(scout,target)&&!detectStealthForObserver(s,b,scout,target,enemyOrder))continue;
        addSpyReport(scout,stealthed?"stealthed_enemy":"enemy",{targetId:target.id||"demon-lord",name:target.name||"Demon Lord",x:position.x,y:position.y,rank:target.rank||null,stealthTier:stealthed?stealthEffectiveTier(target):0});
      }
    };
    const spyStackPeers=mission=>enemyOrder.filter(member=>member.id!==mission.scoutId&&member.status==="active"&&(mission.homeMemberIds||[]).includes(member.id)&&member.position);
    const spyReturnPosition=mission=>{
      const peers=spyStackPeers(mission),counts=new Map();
      for(const member of peers){const key=visitKey(member.position),entry=counts.get(key)||{position:{...member.position},count:0};entry.count++;counts.set(key,entry);}
      const mostCommon=[...counts.values()].sort((a,z)=>z.count-a.count)[0];
      return mostCommon?.position||mission.homePosition||party.entrance;
    };
    const chooseSpyWaypoint=(scout,home)=>{
      const target=party.target&&walkableTiles.some(tile=>tile.x===party.target.x&&tile.y===party.target.y)?party.target:chooseExploreTarget();
      const specialTiles=new Set(rooms.filter(room=>{const type=spyRoomType(room);return room.floorId===b.floorId&&(type.trap||type.loot||type.hidden);}).map(room=>visitKey({x:room.x,y:room.y})));
      const occupied=tile=>enemyOrder.some(member=>member.id!==scout.id&&member.status==="active"&&member.position?.x===tile.x&&member.position?.y===tile.y)||
        (s.units||[]).some(unit=>unit.status==="active"&&unit.hp>0&&unit.floorId===b.floorId&&unit.position?.x===tile.x&&unit.position?.y===tile.y)||
        b.playerPosition.x===tile.x&&b.playerPosition.y===tile.y;
      const originDistance=distance(home,target);
      const candidates=walkableTiles.filter(tile=>{
        const away=distance(home,tile);
        return away>=2&&away<=4&&!specialTiles.has(visitKey(tile))&&!occupied(tile);
      });
      candidates.sort((a,z)=>{
        const score=tile=>distance(tile,target)*10+Math.abs(distance(home,tile)-3)*5;
        return score(a)-score(z);
      });
      for(const tile of candidates)if(routeStep(scout,tile))return {...tile};
      return null;
    };
    const shareSpyReports=(scout,aborted=false)=>{
      const mission=scout.spyMission;if(!mission||mission.shared)return;
      const bucket={trap:"knownTraps",loot:"knownLoot",hidden_room:"knownHiddenRooms",enemy:"knownEnemies",stealthed_enemy:"knownEnemies"};
      for(const report of mission.reports||[]){
        const targetBucket=party[bucket[report.type]]||[];
        let shared=targetBucket.find(item=>item.id===report.id&&item.targetId===report.targetId);
        const reportKey=report.key||[report.type,report.id,report.targetId||""].join(":");
        if(!shared){
          shared={...clone(report),key:reportKey,sharedTurn:b.turn,sharedBy:scout.id};
          targetBucket.push(shared);party[bucket[report.type]]=targetBucket;
        }
        if(!party.sharedIntel.some(item=>(item.key||[item.type,item.id,item.targetId||""].join(":"))===reportKey)){
          party.sharedIntel.push({...clone(shared),sharedTurn:b.turn,sharedBy:scout.id});
        }
        for(const member of enemyOrder){
          member.sharedIntel=Array.isArray(member.sharedIntel)?member.sharedIntel:[];
          if(!member.sharedIntel.some(item=>(item.key||[item.type,item.id,item.targetId||""].join(":"))===reportKey))member.sharedIntel.push({...clone(report),key:reportKey});
          if(report.type==="stealthed_enemy"){
            const hiddenTarget=report.targetId==="demon-lord"?s.player:(s.units||[]).find(unit=>unit.id===report.targetId);
            if(hiddenTarget)revealStealthTo(member,hiddenTarget);
          }
        }
      }
      mission.shared=true;mission.sharedTurn=b.turn;
      const summary=(mission.reports||[]).reduce((counts,report)=>(counts[report.type]=(counts[report.type]||0)+1,counts),{});
      const details=[];
      for(const [type,label] of [["trap","trap(s)"],["loot","loot location(s)"],["hidden_room","hidden room(s)"],["enemy","enemy position(s)"],["stealthed_enemy","stealthed enemy(ies)"]])if(summary[type])details.push(summary[type]+" "+label);
      b.log.unshift(aborted?scout.name+" ended Spy mode during the party's retreat and shared "+(details.join(", ")||"no new discoveries")+".":scout.name+" returned to its stack, left Spy mode, and shared "+(details.join(", ")||"no new discoveries")+".");
    };
    const finishSpyMission=(scout,aborted=false)=>{
      const mission=scout.spyMission;if(!mission)return;
      if(scout.stealthActive&&scout.stealthWasActive&&!scout.ambushDetected)scout.stealthExitPenalty=true;
      scout.stealthActive=false;scout.stealthSource=null;scout.stealthEffectiveTier=0;scout.stealthWasActive=false;scout.cannotAttackUntilStanceEnds=false;
      scout.orders="guard";mission.state=aborted?"aborted":"returned";mission.completedTurn=b.turn;
      shareSpyReports(scout,aborted);
    };
    // Assign at most one rogue per existing four-person stack. This does not
    // create squads, change targeting, or modify formation/flanking calculations.
    if(!allSeeObjective&&!party.retreatReason&&!["combat","regroup","returning","returned","ambushing"].includes(party.mode)){
      const rogueStacks=new Set();
      for(const rogue of enemyOrder.filter(member=>member.status==="active"&&!member.retreating&&(String(member.role||member.className||member.class_name||"").toLowerCase()==="rogue"||member.id===party.dutyAssignments?.scoutId||member.tacticalDuty==="scout"))){
        const stackKey=String(rogue.stackIndex??("tile-"+visitKey(rogue.position||party.entrance)));
        if(rogueStacks.has(stackKey)||party.spyAssignedStacks.includes(stackKey)||rogue.spyMission)continue;
        rogueStacks.add(stackKey);
        const peers=enemyOrder.filter(member=>member.status==="active"&&member.stackIndex===rogue.stackIndex&&member.position);
        const home=peers[0]?.position||rogue.position;
        const waypoint=chooseSpyWaypoint(rogue,home);
        if(!waypoint)continue;
        party.spyAssignedStacks.push(stackKey);
        rogue.spyMission={state:"outbound",scoutId:rogue.id,stackKey,homePosition:{...home},homeMemberIds:peers.filter(member=>member.id!==rogue.id).map(member=>member.id),target:waypoint,scoutingTurn:null,reports:[],shared:false};
        rogue.orders="spy";rogue.stealthActive=true;rogue.stealthSource="recon";rogue.stealthWasActive=true;rogue.ambushDetected=false;
        rogue.stealthEffectiveTier=clamp(stealthTierIndex(rogue)+2,1,5);rogue.cannotAttackUntilStanceEnds=true;
        b.log.unshift(rogue.name+" split away from its stack and entered Spy mode to scout ahead.");
      }
    }
    for(const scout of enemyOrder.filter(member=>member.spyMission&& !["returned","aborted","lost"].includes(member.spyMission.state))){
      const mission=scout.spyMission;
      if(scout.status!=="active"||scout.hp<=0){mission.state="lost";continue;}
      scanSpy(scout);
      if(party.retreatReason||scout.retreating)mission.state="returning";
      if(allSeeObjective||party.mode==="combat"||party.mode==="regroup"||party.mode==="ambushing"||party.ambushState?.status==="preparing")mission.state="returning";
      if(mission.state==="outbound"){
        let guard=0;
        while(Number(scout.turnBP)>0&&guard++<8&&distance(scout.position,mission.target)>0){
          const step=routeStep(scout,mission.target);
          if(!step||mission.reports.some(report=>["trap","loot","hidden_room"].includes(report.type)&&report.x===step.x&&report.y===step.y)){mission.state="returning";break;}
          if(!spendUnitMovement(scout,step)){mission.state="returning";break;}
          scanSpy(scout);
        }
        if(distance(scout.position,mission.target)===0){mission.state="scouting";mission.scoutingTurn=b.turn;scanSpy(scout);}
        else if(!Number(scout.turnBP))continue;
      }else if(mission.state==="scouting"){
        scanSpy(scout);
        if(allSeeObjective||b.turn>Number(mission.scoutingTurn??b.turn))mission.state="returning";
      }
      if(mission.state==="returning"){
        const home=spyReturnPosition(mission);
        let guard=0;
        while(Number(scout.turnBP)>0&&guard++<8&&distance(scout.position,home)>0){
          const step=routeStep(scout,home);
          if(!step||!spendUnitMovement(scout,step))break;
          scanSpy(scout);
        }
        if(distance(scout.position,home)===0){scanSpy(scout);finishSpyMission(scout,!!party.retreatReason||!!scout.retreating);}
        else scout.turnBP=0;
      }
    }
    const sweepComplete=allSeen&&["dungeon_clear","exploration"].includes(objective);if(objective==="exploration"&&party.coreSaboteurId&&!party.explorationTarget)party.explorationTarget=chooseExploreTarget();if(!sweepComplete&&(party.mode==="returned"||party.mode==="returning")){party.mode="explore";party.target=null;party.stuckTurns=0;}
    const engagementCaptives=[...(b.temporaryCaptives||[]),...(s.prisoners||[])].filter(p=>p.capturedInEngagementId&&p.capturedInEngagementId===party.engagementId&&b.enemies.some(e=>e.id===p.capturedFromId&&e.status==="captured"));
    if(!allSeeObjective&&!party.retreatReason&&party.ambushState?.status==="preparing"){
      const state=party.ambushState;
      let movementMade=false;
      const activeAmbushers=enemyOrder.filter(member=>member.status==="active"&&Number(member.hp??1)>0);
      for(const member of activeAmbushers){
        if(member.spyMission&&!["returned","aborted","lost"].includes(member.spyMission.state)){member.turnBP=0;continue;}
        const slot=state.slots?.[member.id]||member.position;
        if(!slot){member.turnBP=0;continue;}
        let guard=0;
        while(Number(member.turnBP)>0&&guard++<Math.ceil(member.turnBPMax||movementProfile(member).bp||3)&&distance(member.position,slot)>0){
          const step=routeStep(member,slot);
          if(!step||step.x===member.position.x&&step.y===member.position.y){
            const formation=formationKind(member),desiredRange=["backline","midline"].includes(formation)||["mage","ranged"].includes(String(member.role||"").toLowerCase())?2:1;
            const blocked=Object.entries(state.slots||{}).some(([id,slot])=>id!==member.id&&slot?.x===point.x&&slot?.y===point.y)||
              activeAmbushers.some(other=>other.id!==member.id&&other.position?.x===point.x&&other.position?.y===point.y)||
              s.units.some(unit=>unit.status==="active"&&unit.hp>0&&unit.floorId===b.floorId&&unit.position?.x===point.x&&unit.position?.y===point.y)||
              (b.playerPosition.x===point.x&&b.playerPosition.y===point.y);
            const alternatives=walkableTiles.filter(point=>
              distance(point,state.targetPosition)<=3&&distance(point,state.targetPosition)>0&&!blocked(point)&&
              canHumanPartyOccupy(member,point.x,point.y)&&
              (point.x===member.position.x&&point.y===member.position.y||routeStep(member,point)))
              .sort((a,z)=>{
                const score=point=>Math.abs(distance(point,state.targetPosition)-desiredRange)*10+distance(member.position,point);
                return score(a)-score(z)||a.y-z.y||a.x-z.x;
              });
            const fallback=alternatives[0];
            if(!fallback){state.status="compromised";state.compromisedTurn=b.turn;break;}
            state.slots[member.id]={...fallback};member.ambushSlot={...fallback};
            if(fallback.x===member.position.x&&fallback.y===member.position.y)break;
            const fallbackStep=routeStep(member,fallback);
            if(!fallbackStep||!spendUnitMovement(member,fallbackStep))break;
            movementMade=true;
            continue;
          }
          if(!spendUnitMovement(member,step))break;
          movementMade=true;
        }
        member.turnBP=0;
      }
      const readiness=updateRaidPartyAmbushReadiness(party,enemyOrder,b.turn);
      state.preparingTurns=(Number(state.preparingTurns)||0)+1;
      if(readiness.status==="compromised"||state.preparingTurns>=5){
        state.status="release_pending";state.readyTurn=b.turn;state.compromised=true;
        b.log.unshift(readiness.status==="compromised"
          ?"The coordinated ambush was compromised; the party will attack together on its next turn."
          :"The party could not complete every ambush position in time and is releasing the coordinated attack.");
      }else if(readiness.ready){
        b.log.unshift("The human party reached all assigned ambush positions and is holding for a synchronized release.");
      }else if(movementMade){
        b.log.unshift("The human party is closing into its assigned ambush positions; no member will attack before the group is ready.");
      }
      party.mode="ambushing";
    }else if(!allSeeObjective&&engagementCaptives.length&&!party.retreatReason){
      party.mode="rescuing";
      const captive=engagementCaptives.sort((a,c)=>distance(partyCenter,a.position)-distance(partyCenter,c.position))[0];
      const captiveUnit=b.enemies.find(e=>e.id===captive.capturedFromId&&e.status==="captured");
      const rescuers=enemyOrder.filter(e=>e.status==="active"&&!e.retreating&&Number(e.turnBP)>0).sort((a,c)=>distance(a.position,captive.position)-distance(c.position,captive.position));
      let rescuer=null;
      for(const candidate of rescuers){
        if(candidate.position.x===captive.position.x&&candidate.position.y===captive.position.y){rescuer=candidate;break;}
        const step=routeStep(candidate,captive.position);
        if(step){rescuer=candidate;break;}
      }
      if(rescuer){
        let movementGuard=0;
        while(rescuer.turnBP>0&&movementGuard++<Math.ceil(rescuer.turnBPMax||movementProfile(rescuer).bp||3)&&!(rescuer.position.x===captive.position.x&&rescuer.position.y===captive.position.y)){
          const step=routeStep(rescuer,captive.position);
          if(!step||step.x===rescuer.position.x&&step.y===rescuer.position.y||!spendUnitMovement(rescuer,step))break;
        }
        if(rescuer.position.x===captive.position.x&&rescuer.position.y===captive.position.y&&rescuer.turnBP>0){
          const bpSpent=Number(rescuer.turnBP)||0;
          rescuer.turnBP=0;
          if(captiveUnit){
            captiveUnit.status="active";
            captiveUnit.hp=Math.max(1,Math.ceil((Number(captiveUnit.maxHp)||1)*.1));
            captiveUnit.icon=null;
            captiveUnit.retreating=false;
            delete captiveUnit.downedAtTurn;delete captiveUnit.downedAtRound;delete captiveUnit.downedHp;
            if((b.temporaryCaptives||[]).some(p=>p.id===captive.id))b.temporaryCaptives=b.temporaryCaptives.filter(p=>p.id!==captive.id);
            else s.prisoners=s.prisoners.filter(p=>p.id!==captive.id);
            recordCharacterSavedFromCapture(s,rescuer.id,captiveUnit.id,{priorRaid:!!(captive.capturedInEngagementId&&captive.capturedInEngagementId!==party.engagementId)});
            b.log.unshift(rescuer.name+" reached "+captiveUnit.name+"'s tile and rescued them, spending all remaining "+bpSpent.toFixed(2)+" BP. They returned at 10% HP; injuries and status effects remain.");
          }
          if(!(s.prisoners||[]).some(p=>p.capturedInEngagementId===party.engagementId&&b.enemies.some(e=>e.id===p.capturedFromId&&e.status==="captured")))party.mode="regroup";
        }else{
          b.log.unshift(rescuer.name+" is moving toward the captured party member at "+captive.position.x+", "+captive.position.y+" to attempt a rescue.");
        }
      }
    }else if(!allSeeObjective&&party.mode==="combat")party.mode="regroup";
    if(!allSeeObjective&&party.mode==="rescuing"&&!engagementCaptives.length)party.mode="regroup";
    if(!allSeeObjective&&party.mode==="regroup"){
      const regroup=ensureRaidPartyRegroupState(party,enemyOrder,b.turn);
      const regroupMembers=enemyOrder.filter(member=>member.status==="active"&&!member.retreating&&Number(member.hp??1)>0);
      let movedAny=false,blocked=false;
      for(const e of regroupMembers){
        const home=party.combatFormation?.[e.id]||party.formation?.slots?.[e.id]&&{position:{x:party.formation.origin.x+party.formation.slots[e.id].x,y:party.formation.origin.y+party.formation.slots[e.id].y}};
        const goal=home?.position||e.position;
        if(!goal||e.position.x===goal.x&&e.position.y===goal.y)continue;
        const step=routeStep(e,goal);
        if(step&&spendUnitMovement(e,step))movedAny=true;
        else if(Number(e.turnBP)>0)blocked=true;
      }
      let regrouped=regroupMembers.every(member=>{
        const goal=party.combatFormation?.[member.id]?.position||party.formation?.slots?.[member.id]&&{x:party.formation.origin.x+party.formation.slots[member.id].x,y:party.formation.origin.y+party.formation.slots[member.id].y};
        return !goal||member.position.x===goal.x&&member.position.y===goal.y;
      });
      if(regrouped){
        party.mode="explore";party.target=null;party.stuckTurns=0;party.combatFormation=null;party.engagementId=null;party.regroupState=null;
        b.log.unshift("The human party regrouped into formation; every active member checked in before exploration resumed.");
      }else{
        if(movedAny){regroup.stalledTurns=0;regroup.lastProgressTurn=b.turn;}
        else if(blocked)regroup.stalledTurns=(Number(regroup.stalledTurns)||0)+1;
        if(regroup.stalledTurns>=3){
          const used=new Set();
          party.combatFormation=party.combatFormation||{};
          for(const member of regroupMembers){
            const candidates=walkableTiles.filter(point=>distance(point,regroup.rallyPoint)<=2&&!used.has(point.x+","+point.y)&&
              !regroupMembers.some(other=>other.id!==member.id&&other.position.x===point.x&&other.position.y===point.y))
              .sort((a,z)=>distance(a,member.position)-distance(z,member.position)||distance(a,regroup.rallyPoint)-distance(z,regroup.rallyPoint));
            const slot=candidates[0];
            if(slot){used.add(slot.x+","+slot.y);party.combatFormation[member.id]={position:{...slot},facing:member.facing||"S"};}
          }
          regroup.stalledTurns=0;regroup.fallback=true;
          b.log.unshift("The original formation lanes were blocked; the leader assigned nearby rally positions.");
        }
        b.log.unshift("The human party is regrouping at its rally point; it will not resume exploration until every active member checks in.");
      }
    }else if(!allSeeObjective&&party.mode==="rescuing"){
      // Keep the party in its rescue maneuver; do not overwrite the rescuer's movement with exploration.
    }else if(!allSeeObjective&&(party.mode==="ambushing"||party.mode==="retreating")){
      // Ambush staging and coordinated extraction have their own movement phase later in this turn.
      // Do not replace either shared order with normal exploration movement.
    }else if(!allSeeObjective){
      if(party.mode!=="returning"&&party.mode!=="returned")party.mode="explore";
      if(!party.target||party.visited.includes(visitKey(party.target)))party.target=chooseExploreTarget();
      if(party.mode!=="returned"&&(sweepComplete||party.stuckTurns>=3)){party.mode="returning";party.target={...party.entrance};}
      let moved=false;
      const atEntrance=partyLeader&&Math.max(Math.abs(partyLeader.position.x-party.entrance.x),Math.abs(partyLeader.position.y-party.entrance.y))<=1;
      if(party.mode==="returned"){
        moved=true;
      }else if(party.mode==="returning"&&atEntrance){
        party.mode="returned";party.target=null;moved=true;
        b.log.unshift("The human party returned to the entrance.");
      }else{
        // Move each party member toward its own formation slot around the shared exploration target.
        // This avoids the old rigid translation failing whenever one follower is beside a wall or map edge.
        for(const e of enemyOrder){
          if(e.spyMission&&!["returned","aborted","lost"].includes(e.spyMission.state))continue;
          const slot=party.formation.slots[e.id]||{x:0,y:0};
          let movementTarget=party.target;
          const squadTask=party.squadOrders?.[String(e.stackIndex??0)]?.task||"advance";
          if(squadTask==="loot"||(objective==="looting"&&party.lootTeamIds?.includes(e.id))){
            const chests=rooms.filter(r=>["chest","vault","secret_loot"].includes(r.template)&&!party.discoveries?.includes(r.id));
            if(chests.length){const chest=chests.sort((a,z)=>distance(e.position,a)-distance(e.position,z))[0];movementTarget={x:chest.x,y:chest.y};}
          }else if(squadTask==="distraction"&&party.distractionTarget){
            movementTarget=party.distractionTarget;
          }else if(squadTask==="distraction"&&objective==="dungeon_snipe"){
            movementTarget={...b.playerPosition};
          }else if(squadTask==="flank"){
            const dx=party.target.x-partyCenter.x,dy=party.target.y-partyCenter.y,side=(Number(e.stackIndex)||0)%2===0?-1:1;
            const flankGoal=Math.abs(dx)>=Math.abs(dy)?{x:party.target.x,y:party.target.y+side*2}:{x:party.target.x+side*2,y:party.target.y};
            movementTarget=walkableTiles.filter(tile=>distance(tile,flankGoal)<=2)
              .sort((a,z)=>distance(a,flankGoal)-distance(z,flankGoal)||distance(a,party.target)-distance(z,party.target))[0]||party.target;
          }else if(squadTask==="support"||squadTask==="rear_guard"||squadTask==="screen"||squadTask==="recon"){
            const dx=party.target.x-partyCenter.x,dy=party.target.y-partyCenter.y;
            const behindGoal={x:party.target.x-(Math.abs(dx)>=Math.abs(dy)?Math.sign(dx):0),y:party.target.y-(Math.abs(dx)>=Math.abs(dy)?0:Math.sign(dy))};
            movementTarget=walkableTiles.filter(tile=>distance(tile,behindGoal)<=2)
              .sort((a,z)=>distance(a,behindGoal)-distance(z,behindGoal)||distance(a,party.target)-distance(z,party.target))[0]||party.target;
          }else if(objective==="looting"&&party.distractionTarget){
            movementTarget=party.distractionTarget;
          }
          const desired={x:movementTarget.x+slot.x,y:movementTarget.y+slot.y};
          // Keep the formation inside walkable map tiles instead of clamping
          // out-of-bounds backliners onto the map's outer edge.
          const boundedGoal=walkableTiles.filter(p=>distance(p,movementTarget)<=2)
            .sort((a,z)=>distance(a,desired)-distance(z,desired)||distance(a,movementTarget)-distance(z,movementTarget))[0]||movementTarget;
          const step=routeStep(e,boundedGoal);
          if(step&&(step.x!==e.position.x||step.y!==e.position.y)){shovePastDungeonDefender(e,step);if(spendUnitMovement(e,step)){
            moved=true;
          }}
        }
      }
      if(!moved){
        party.stuckTurns++;
        if(party.target&&!party.visited.includes(visitKey(party.target)))party.visited.push(visitKey(party.target));
        party.target=null;
        if(party.stuckTurns>=3){party.mode="returning";party.target={...party.entrance};}
        b.log.unshift("The human party could not find a route and is searching for the entrance.");
      }else if(party.mode==="explore"){
        party.stuckTurns=0;
        b.log.unshift("The human party explored together · 1 tile.");
      }
      if(!party.discoveries)party.discoveries=[];for(const e of enemyOrder)if(!e.spyMission||["returned","aborted","lost"].includes(e.spyMission.state))recordPartyRoomDiscovery(e);
    }else{
      // Capture the party's current positions exactly once when engagement
      // begins. These are the positions members must return to after combat.
      if(party.mode!=="combat"&&party.mode!=="regroup"){
        party.engagementId=uid("engagement");
        party.combatFormation=Object.fromEntries(enemyOrder.filter(e=>e.status==="active"&&!e.retreating&&e.position).map(e=>[e.id,{position:{...e.position},facing:e.facing||"S"}]));
        party.combatStartedTurn=b.turn;
      }
      party.mode="combat";
    }
    // Fleeing members physically travel to the entrance. Friendly units blocking
    // the route must be shoved aside (2 BP), then movement spends its normal terrain-based BP cost.
    const markRoutImpact=(target,damage,source)=>{
      target.hp=Math.max(0,(Number(target.hp)||0)-Math.max(1,damage));
      target.lastDamagedById=source?.id||null;target.lastDamagedTurn=b.turn;
      if(target.hp<=0){target.status="downed";target.hp=0;target.downedHp=1;target.downedAtTurn=b.turn;target.downedAtRound=b.round;target.icon="✚";}
    };
    const shoveAndAdvance=(enemy,step)=>{
      const movementCost=movementProfile(enemy).walkBP*movementTerrainProfile(s,b,enemy.position,step).bp;
      const partyBlocker=b.enemies.find(member=>member.id!==enemy.id&&member.status==="active"&&Number(member.hp)>0&&member.position?.x===step.x&&member.position?.y===step.y);
      if(partyBlocker){
        const attackCost=Math.max(1,Number(enemy.attackBP)||2);
        if(enemy.turnBP>=attackCost+movementCost){
          const betrayal=resolveRaidRoutBetrayal(s,party,enemy,partyBlocker,retreatersForRout(),b.turn);
          if(betrayal){
            enemy.turnBP-=attackCost;
            b.log.unshift(enemy.name+" BETRAYED "+partyBlocker.name+" during the rout, sacrificing an ally to clear the escape lane for "+betrayal.damage+" damage.");
            if(betrayal.downed&&spendUnitMovement(enemy,step)){
              b.log.unshift(enemy.name+" pushed past the downed "+partyBlocker.name+" and continued toward the entrance.");
              return 1;
            }
            return 0;
          }
        }
        const exits=[{x:step.x+1,y:step.y},{x:step.x-1,y:step.y},{x:step.x,y:step.y+1},{x:step.x,y:step.y-1}].filter(point=>
          point.x>=0&&point.y>=0&&point.x<width&&point.y<height&&
          !rooms.some(room=>room.x===point.x&&room.y===point.y&&(room.blocking||room.template==="wall"))&&
          !b.enemies.some(member=>member.id!==enemy.id&&member.id!==partyBlocker.id&&["active","downed"].includes(member.status)&&member.position.x===point.x&&member.position.y===point.y)&&
          !s.units.some(unit=>unit.status==="active"&&unit.floorId===b.floorId&&unit.position?.x===point.x&&unit.position?.y===point.y)&&
          !(b.playerPosition.x===point.x&&b.playerPosition.y===point.y));
        if(enemy.turnBP<2+movementCost)return 0;
        if(!exits.length){
          enemy.turnBP-=2;
          const collision=Math.max(1,Math.ceil(Math.min(unitSize(enemy),unitSize(partyBlocker))*.5));
          markRoutImpact(enemy,collision,partyBlocker);markRoutImpact(partyBlocker,collision,enemy);
          if(s.relationships){adjustRelationship(s,enemy.id,partyBlocker.id,{trust:-2,bond:-1},"Allies injured each other while forcing through a blocked escape route.");adjustRelationship(s,partyBlocker.id,enemy.id,{trust:-2,bond:-1});}
          b.log.unshift(enemy.name+" and "+partyBlocker.name+" injured each other in a desperate struggle over the blocked escape lane.");
          return 0;
        }
        const shoveChance=raidRoutShoveChance(s,enemy,partyBlocker,retreatersForRout(),party.retreatPlan?.leaderId);
        enemy.turnBP-=2;
        if(Math.random()<shoveChance&&spendUnitMovement(enemy,step)){
          partyBlocker.position=exits[0];
          if(s.relationships)adjustRelationship(s,partyBlocker.id,enemy.id,{trust:-3,bond:-1},partyBlocker.name+" lost trust after being shoved aside during a rout.");
          b.log.unshift(enemy.name+" shoved past "+partyBlocker.name+" to escape · "+Math.round(shoveChance*100)+"% success chance.");
          return 1;
        }
        const collision=Math.max(1,Math.ceil(Math.min(unitSize(enemy),unitSize(partyBlocker))*.5));
        markRoutImpact(enemy,collision,partyBlocker);markRoutImpact(partyBlocker,collision,enemy);
        if(s.relationships){adjustRelationship(s,enemy.id,partyBlocker.id,{trust:-2,bond:-1});adjustRelationship(s,partyBlocker.id,enemy.id,{trust:-2,bond:-1});}
        b.log.unshift(enemy.name+" failed to shove past "+partyBlocker.name+"; both allies took "+collision+" collision damage.");
        return 0;
      }
      const blocker=s.units.find(u=>u.status==="active"&&u.hp>0&&u.floorId===b.floorId&&u.position?.x===step.x&&u.position?.y===step.y);
      if(!blocker){return spendUnitMovement(enemy,step)?1:0;}
      if((enemy.turnBP||0)<2+movementCost)return 0;
      const enemyPoise=unitSize(enemy)*10,blockerPoise=Math.max(Number(blocker.poise)||unitSize(blocker)*10,unitSize(blocker)*10);
      const exits=[{x:step.x+1,y:step.y},{x:step.x-1,y:step.y},{x:step.x,y:step.y+1},{x:step.x,y:step.y-1}].filter(p=>
        p.x>=0&&p.y>=0&&p.x<width&&p.y<height&&
        !rooms.some(r=>r.x===p.x&&r.y===p.y&&(r.blocking||r.template==="wall"))&&
        !b.enemies.some(e=>e.id!==enemy.id&&(e.status==="active"||e.status==="downed")&&e.position.x===p.x&&e.position.y===p.y)&&
        !s.units.some(u=>u.id!==blocker.id&&u.status==="active"&&u.floorId===b.floorId&&u.position?.x===p.x&&u.position?.y===p.y)&&
        !(b.playerPosition.x===p.x&&b.playerPosition.y===p.y));
      if(!exits.length){
        const attackCost=enemy.attackBP||2;
        if(enemy.turnBP<attackCost)return 0;
        const before=blocker.count||1;blocker.hp=Math.max(0,(blocker.hp||0)-Math.max(1,enemy.damage||1));normalizeUnitStack(blocker);
        const killed=Math.max(0,before-(blocker.count||0));
        b.log.unshift(enemy.name+" attacked "+blocker.name+" blocking the escape route"+(killed?" and defeated "+killed+" unit(s)":"")+" · "+attackCost+" BP.");
        if(blocker.status==="defeated"&&enemy.turnBP>=attackCost+movementCost&&spendUnitMovement(enemy,step)){enemy.turnBP-=attackCost;return 1;}
        enemy.turnBP-=attackCost;return 0;
      }
      const moverSize=Math.max(unitSize(enemy),Number(enemy.totalSize)||0);
      const blockerSize=Math.max(unitSize(blocker),Number(blocker.totalSize)||0);
      const shoveChance=blockerSize<moverSize?1:Math.max(.03,.5*moverSize/blockerSize);
      enemy.turnBP-=2;
      if(Math.random()>=shoveChance){
        const overwhelming=blockerSize>=moverSize*2.5;
        if(overwhelming){
          enemy.status="downed";enemy.downedAtTurn=b.turn;enemy.downedAtRound=b.round;enemy.downedHp=enemy.hp||1;enemy.hp=0;enemy.icon="✚";
          b.log.unshift(enemy.name+" tried to shove past the vastly larger "+blocker.name+" and was instantly knocked down.");
        }else{
          const collisionDamage=Math.max(1,Math.ceil(blockerSize/Math.max(.1,moverSize)));
          enemy.hp=Math.max(0,(enemy.hp||1)-collisionDamage);
          b.log.unshift(enemy.name+" failed to shove past "+blocker.name+" and took "+collisionDamage+" collision damage.");
          if(enemy.hp<=0){enemy.status="downed";enemy.downedAtTurn=b.turn;enemy.downedAtRound=b.round;enemy.downedHp=1;enemy.icon="✚";}
        }
        return 0;
      }
      if(!spendUnitMovement(enemy,step))return 0;blocker.position=exits[0];
      b.log.unshift(enemy.name+" shoved past "+blocker.name+" · "+Math.round(shoveChance*100)+"% success chance · "+Math.round((2+movementCost)*100)/100+" BP.");
      return 1;
    };
    const retreaters=b.enemies.filter(e=>(e.status==="active"||e.status==="downed")&&e.retreating);
    const retreatersForRout=()=>retreaters.filter(member=>["active","downed"].includes(member.status));
    const retreatPlan=party.retreatPlan;
    const retreatLeader=retreaters.find(member=>member.id===retreatPlan?.leaderId&&member.status==="active"&&member.routBehavior!=="bolt")||
      retreaters.find(member=>member.status==="active"&&member.routBehavior!=="bolt")||
      retreaters.find(member=>member.status==="active")||null;
    if(retreatPlan&&retreatLeader)retreatPlan.leaderId=retreatLeader.id;
    const retreatStragglers=retreatLeader?retreaters.filter(member=>member.status==="active"&&member.routBehavior!=="bolt"&&distance(member.position,retreatLeader.position)>2):[];
    const needsRally=retreatStragglers.length>0&&Number(retreatPlan?.rallyStalledTurns||0)<3;
    if(needsRally){
      let rallyProgress=false,hadMovementBP=false;
      for(const member of retreatStragglers.sort((a,c)=>distance(c.position,retreatLeader.position)-distance(a.position,retreatLeader.position))){
        let guard=0;if(Number(member.turnBP)>0)hadMovementBP=true;
        while(member.turnBP>0&&guard++<Math.ceil(member.turnBPMax||movementProfile(member).bp||3)&&distance(member.position,retreatLeader.position)>0){
          const step=routeStep(member,retreatLeader.position,true);
          if(!step||!shoveAndAdvance(member,step))break;
          rallyProgress=true;
        }
        member.turnBP=0;
      }
      const bolters=retreaters.filter(member=>member.status==="active"&&member.routBehavior==="bolt");
      for(const member of bolters){
        let guard=0;
        while(member.turnBP>0&&guard++<Math.ceil(member.turnBPMax||movementProfile(member).bp||3)){
          if(member.position.x===entrance.x&&member.position.y===entrance.y){member.status="escaped";party.escapedIds.push(member.id);break;}
          const step=routeStep(member,entrance,true);
          if(!step||!shoveAndAdvance(member,step))break;
        }
        if(member.status==="active"&&member.position.x===entrance.x&&member.position.y===entrance.y){
          member.status="escaped";party.escapedIds.push(member.id);
          b.log.unshift(member.name+" abandoned the party and escaped alone during the rout.");
        }
      }
      for(const member of retreaters)if(!retreatStragglers.includes(member)&&!bolters.includes(member))member.turnBP=0;
      if(retreatPlan){
        retreatPlan.phase="rallying";retreatPlan.lastRallyTurn=b.turn;
        if(rallyProgress)retreatPlan.rallyStalledTurns=0;
        else if(hadMovementBP)retreatPlan.rallyStalledTurns=(Number(retreatPlan.rallyStalledTurns)||0)+1;
      }
      b.log.unshift("The human party is rallying separated members before continuing its retreat.");
    }else{
      if(retreatPlan)retreatPlan.phase="withdrawing";
      for(const enemy of retreaters.sort((a,c)=>{
        if(a.routBehavior==="bolt"&&c.routBehavior!=="bolt")return -1;
        if(c.routBehavior==="bolt"&&a.routBehavior!=="bolt")return 1;
        if(a.id===retreatPlan?.leaderId)return -1;if(c.id===retreatPlan?.leaderId)return 1;
        if(a.id===retreatPlan?.rearGuardId)return 1;if(c.id===retreatPlan?.rearGuardId)return -1;
        return distance(c.position,entrance)-distance(a.position,entrance);
      })){
      
      if(hasStatus(enemy,"stunned")){enemy.turnBP=0;continue;}
      let guard=0;
      while(enemy.turnBP>0&&guard++<Math.ceil(enemy.turnBPMax||movementProfile(enemy).bp||3)){
        if(enemy.position.x===entrance.x&&enemy.position.y===entrance.y){
          enemy.status="escaped";party.escapedIds.push(enemy.id);
          b.log.unshift(enemy.name+" escaped through the dungeon entrance with the party's loot.");
          break;
        }
        let step=routeStep(enemy,entrance,true);
        if(!step||step.x===enemy.position.x&&step.y===enemy.position.y){
          const alternatives=[[0,-1],[1,0],[0,1],[-1,0]].map(([dx,dy])=>({x:enemy.position.x+dx,y:enemy.position.y+dy}))
            .filter(p=>canEnemyStep(enemy,enemy.position.x,enemy.position.y,p.x,p.y))
            .sort((a,c)=>distance(a,entrance)-distance(c,entrance));
          step=alternatives[0]||null;
        }
        if(!step||step.x===enemy.position.x&&step.y===enemy.position.y)break;
        const cost=shoveAndAdvance(enemy,step);
        if(!cost)break;
      }
      if(enemy.status==="active"&&enemy.position.x===entrance.x&&enemy.position.y===entrance.y){
        enemy.status="escaped";party.escapedIds.push(enemy.id);
        b.log.unshift(enemy.name+" escaped through the dungeon entrance.");
      }
      }
    }
    if(party.retreatReason&&activeParty.every(e=>e.status==="escaped"||e.status==="defeated"||e.status==="captured")){
      b.active=false;b.retreat=true;party.mode="retreated";if(party.retreatPlan)party.retreatPlan.phase="complete";if(objective==="vengeance")s.meta.lastVengeanceFailed=true;party.lootStatus=party.lootCollected.length?"retained_by_party":"no_loot";b.log.unshift("The human party completed its retreat from the dungeon.");
    }
    if(party.retreatReason){
      // Party-wide retreat movement was handled above; no combat or exploration actions follow.
    }else if(!allSeeObjective){
      // The whole party takes one shared movement step during exploration.
    }else for(const enemy of enemyOrder){
      if(enemy.status!=="active"||(enemy.retreating&&!combatTauntTargetId(enemy,b.turn))||!b.active)continue;
      if(isInvaderTrapDisarmLocked(s,b,enemy)){enemy.turnBP=0;continue;}
      if(party.fearRetreatTriggered&&party.fearRetreatTurn===b.turn){enemy.turnBP=0;continue;}
      if(enemy.spyMission&&!["returned","aborted","lost"].includes(enemy.spyMission.state)&&!combatTauntTargetId(enemy,b.turn)){enemy.turnBP=0;continue;}
      useAIResourcePotion(enemy,"stamina");useAIResourcePotion(enemy,"mana");
      if(party.resourceWithdrawing&&!combatTauntTargetId(enemy,b.turn)){enemy.turnBP=0;continue;}
      
      if(hasStatus(enemy,"stunned")){enemy.turnBP=0;b.log.unshift(enemy.name+" is stunned by blinding light and loses its turn.");continue;}
      const behaviors=enemy.behaviors||[];
      const formation=behaviors.find(v=>["frontline","midline","backline","flanker","head_on","backstab"].includes(v));
      const style=behaviors.find(v=>["balanced","power","dexterity","magic"].includes(v));
      const priority=behaviors.find(v=>["offensive","defensive","support"].includes(v));
      let attackCost=enemy.attackBP||2;
      if(style==="power")attackCost=Math.max(2,attackCost);
      if(style==="dexterity")attackCost=Math.max(1,attackCost-1);
      let reach=enemy.range||((enemy.role==="mage"||enemy.role==="ranged")?2:1);
      if(formation==="frontline"||formation==="head_on")reach=1;
      if(formation==="midline")reach=Math.max(2,reach);
      if(formation==="backline")reach=Math.max(3,reach);
      if(style==="magic")reach=Math.max(3,reach);
      if(!enemy.objectMemory||typeof enemy.objectMemory!=="object")enemy.objectMemory={};
      while(enemy.turnBP>0&&enemy.status==="active"&&b.active){
        // Recheck vision after every action and at the start of every turn.
        enemy.sightTiles=sightTiles(enemy);
        const seesCoreNow=core.status==="active"&&core.hp>0&&enemy.sightTiles.some(p=>p.x===core.position.x&&p.y===core.position.y);
        const activeTauntId=combatTauntTargetId(enemy,b.turn);
        const seesDemonNow=(enemy.sightTiles.some(p=>p.x===b.playerPosition.x&&p.y===b.playerPosition.y)&&!stealthTargetHidden(enemy,player))||stealthAware(enemy,player)||activeTauntId==="demon-lord"||activeTauntId===player.id;
        for(const hiddenTarget of allAllies())detectStealthForObserver(s,b,enemy,hiddenTarget,enemyOrder);
        const visibleAlliesNow=allAllies().filter(u=>enemy.sightTiles.some(p=>p.x===u.position.x&&p.y===u.position.y)&&!stealthTargetHidden(enemy,u));
        const sharedVisibleAllies=allAllies().filter(u=>stealthAware(enemy,u));
        const forcedTauntTarget=activeTauntId?(activeTauntId==="demon-lord"||activeTauntId===player.id?player:allAllies().find(member=>member.id===activeTauntId&&member.status==="active"&&Number(member.hp)>0)||null):null;
        if(activeTauntId&&!forcedTauntTarget){removeStatusEffect(enemy,"taunted");enemy.tauntTargetId=null;enemy.tauntExpiresTurn=null;}
        if(forcedTauntTarget&&forcedTauntTarget!==player){
          if(!visibleAlliesNow.some(member=>member.id===forcedTauntTarget.id))visibleAlliesNow.push(forcedTauntTarget);
          if(!sharedVisibleAllies.some(member=>member.id===forcedTauntTarget.id))sharedVisibleAllies.push(forcedTauntTarget);
        }
        let recognizedDanger=null;
        const dangerTargets=[...visibleAlliesNow,...(seesDemonNow?[player]:[])];
        for(const dangerTarget of dangerTargets){
          if(!dangerTarget?.id||dangerTarget.status==="dead"||dangerTarget.status==="defeated"||Number(dangerTarget.hp)<=0)continue;
          const danger=recordCombatDangerObservation(enemy,dangerTarget,b.turn);
          if(danger.newlyRecognized){recognizedDanger={target:dangerTarget,assessment:danger};break;}
        }
        if(recognizedDanger&&!party.fearRetreatTriggered&&!party.retreatReason){
          party.fearRetreatTriggered=true;party.fearRetreatTurn=b.turn;party.fearRetreatTargetId=recognizedDanger.target.id;
          party.retreatReason="The party recognized "+recognizedDanger.target.name+" as overwhelmingly powerful and panicked into a retreat.";
          for(const member of enemyOrder.filter(unit=>unit.status==="active"&&Number(unit.hp)>0)){
            const effect=applyStatusEffect(member,"fearful",{amount:80,source:"overmatched_enemy",turn:b.turn});
            effect.remainingTurns=Math.max(3,Number(effect.remainingTurns)||0);
          }
          b.log.unshift(party.retreatReason);
          enemy.turnBP=0;break;
        }
        // Use unlocked class skills as real combat actions before falling back
        // to the party's basic attack and support behaviors.
        const skillSystem=window.GameSkillSystem,skillCatalogue=window.GameSkillCatalogue;
        if(skillSystem?.chooseTacticalAction&&skillCatalogue&&!enemy.cannotAttackUntilStanceEnds&&!forcedTauntTarget){
          const targetPriority=u=>{
            const role={healer:48,support:42,mage:36,ranged:30,rogue:24,melee:18,tank:10}[String(u.role||u.className||"").toLowerCase()]||0;
            const hpRatio=Number(u.hp||0)/Math.max(1,Number(u.maxHp)||1);
            const effects=u.statusEffects||[];
            
            const vulnerability=effects.reduce((n,e)=>n+(["marked","weakened","disoriented","suppressed","cursed","rended"].includes(e.key)?5:0),0);
            const controlPenalty=effects.some(e=>["stunned","rooted","silenced","frozen","taunted"].includes(e.key))?10:0;
            const threat=Math.min(36,combatThreatScore(enemy,u.id,b.turn)*.4);
            return role+(1-hpRatio)*22+Math.min(12,(Number(u.damage)||0)*1.5)+vulnerability-controlPenalty+threat;
          };
          const hostileTargets=visibleAlliesNow.filter(u=>u.status==="active"&&u.hp>0);
          const supportFriends=b.enemies.filter(u=>u.status==="active"&&u.hp>0&&distance(enemy.position,u.position)<=4);
          const negativeKeys=["bleeding","poisoned","burning","weakened","disoriented","suppressed","crippled","cursed","slowed","fearful","stunned","silenced","frozen","fracture","pain","rended","wither","hexed"];
          const dangerousNegativeKeys=["stunned","silenced","frozen","poisoned","bleeding","burning","fracture","rended","wither"];
          const statusKeys=u=>(u.statusEffects||[]).map(effect=>effect.key);
          const unlockedSkillIds=[...(enemy.classProgression?.unlockedSkills||[]),...(enemy.classProgression?.unlockedUltimates||[])];
          const currentRoster=skillCatalogue?.classes?.[enemy.classProgression?.currentClassId];
          const unlockedSkills=skillSystem.getUnlockedSkills?skillSystem.getUnlockedSkills(enemy,skillCatalogue):(currentRoster?[...currentRoster.active,...Object.values(skillCatalogue.ultimates||{}).flat()].filter(skill=>unlockedSkillIds.includes(skill.id)):[]);
          const doctrine=party.leaderDoctrine||{};
          const relation=raidLeader&&enemy.id!==raidLeader.id?getRelationship(s,enemy.id,raidLeader.id):{trust:0,bond:0};
          const trustFactor=clamp((Number(relation.trust)-20)/65,0,1),bondFactor=clamp((Number(relation.bond)-15)/65,0,1);
          const authority=clamp(.65+(Number(doctrine.raidLeadership??50)/300),.65,.98);
          const leaderInfluence=!raidLeader?0:enemy.id===raidLeader.id?1:Math.min(.95,Math.sqrt(trustFactor*bondFactor)*authority);
          const aggression=Number(doctrine.aggressiveness??50),caution=Number(doctrine.caution??50),intelligence=Number(doctrine.tacticalIntelligence??50);
          const leaderBpReserve=clamp(2+Math.round((caution-50)/25)+Math.round((intelligence-50)/50)-Math.round((aggression-50)/35),1,5);
          const bpReserve=Math.round(2*(1-leaderInfluence)+leaderBpReserve*leaderInfluence);
          const ownResourceFloor=resourceLimit(enemy);
          const leaderResourceFloor=clamp(.10+caution*.002+intelligence*.0005,.12,.5);
          const resourceFloor=resourceConservationScore(enemy)>0?ownResourceFloor*(1-leaderInfluence)+leaderResourceFloor*leaderInfluence:0;
          const staminaCap=effectiveMaxStamina(enemy),manaCap=effectiveMaxMana(enemy);
          const staminaReserve=staminaCap*resourceFloor,manaReserve=manaCap*resourceFloor;
          const staminaReservePressure=resourceRatio(enemy,"stamina")<resourceFloor;
          const manaReservePressure=resourceRatio(enemy,"mana")<resourceFloor;
          const hostileThreat=friend=>Math.max(0,...hostileTargets.filter(h=>distance(h.position,friend.position)<=Math.max(1,Number(h.range)||1)).map(h=>Number(h.damage)||0));
          const skillActions=[];
          for(const skill of unlockedSkills){
            const isSupport=skill.actionType==="support";
            if(isSupport){
              const effects=(skill.statusEffects||[]).map(effect=>effect.key).filter(key=>key!=="cleansed");
              for(const friend of supportFriends){
                const d=distance(enemy.position,friend.position);if(d>Math.max(0,Number(skill.range)||0))continue;
                const friendStatuses=statusKeys(friend),missingHp=Math.max(0,Number(friend.maxHp)-Number(friend.hp));
                const projected=skillSystem.resolveValues(skill,staffRatingFor(enemy),{magicMultiplier:combatStatValue(enemy,"magic",10).multiplier});
                const healValue=Math.max(0,Number(projected.healing)||0),shieldValue=Math.max(0,Number(projected.shield)||0);
                const recent=Number(friend.lastDamagedTurn)>=b.turn-1,incoming=hostileThreat(friend);
                const threatened=incoming>0||recent;
                const needsHealing=healValue>0&&friend.hp<friend.maxHp*.92&&missingHp>=Math.max(5,healValue*.2);
                const needsShield=shieldValue>0&&threatened&&(Number(friend.skillShield)||0)<Math.max(1,shieldValue*.75);
                const canCleanse=(skill.statusEffects||[]).some(effect=>effect.key==="cleansed");
                const cleansable=canCleanse&&friendStatuses.some(key=>negativeKeys.includes(key));
                const missingBuff=effects.length>0&&effects.some(key=>!friendStatuses.includes(key));
                if(!(needsHealing||needsShield||cleansable||missingBuff))continue;
                const emergency=(friend.hp/Math.max(1,friend.maxHp)<=.25&&needsHealing)||(dangerousNegativeKeys.some(key=>friendStatuses.includes(key))&&cleansable);
                const situation={
                  distance:d,targetPresent:false,allyNeedsHealing:needsHealing,allyHpRatio:friend.hp/Math.max(1,friend.maxHp),
                  allyTriagePriority:combatHealerPriorityScore(friend,incoming,b.turn),
                  allyRecentlyDamaged:recent,allyCritical:friend.hp/Math.max(1,friend.maxHp)<=.25,
                  healingWasteRatio:healValue>0?Math.max(0,healValue-missingHp)/healValue:0,
                  allyThreatened:needsShield,allyAlreadyShielded:!needsShield&&Number(friend.skillShield)>0,
                  incomingThreat:incoming,allyHasNegativeStatus:cleansable,
                  allyHasDangerousNegativeStatus:cleansable&&friendStatuses.some(key=>dangerousNegativeKeys.includes(key)),
                  hasUsefulBuffTarget:missingBuff,allyNeedsBuff:missingBuff,targetStatuses:friendStatuses,
                  emergencySupport:!!emergency,mana:Number(enemy.mana??manaCap),stamina:Number(enemy.stamina??staminaCap),
                  manaReserve,staminaReserve,bp:Number(enemy.turnBP||0),bpReserve,
                  resourceConservation:resourceConservationScore(enemy),
                  staminaReservePressure,manaReservePressure,saveUltimate:party.leaderGoal==="exp_farm"||party.leaderGoal==="grinding"
                };
                skillActions.push({skill,target:friend,situation});
              }
            }else{
              for(const target of hostileTargets){
                const d=distance(enemy.position,target.position),range=Math.max(0,Number(skill.range)||0);
                if(d>range||!hasClearShot(s,b,enemy.position,target.position))continue;
                const effects=statusKeys(target),controlled=effects.some(key=>["stunned","rooted","silenced","frozen","slowed","taunted"].includes(key));
                const controlSkill=skill.actionType==="control"||skill.tags?.includes("control");
                if(controlSkill&&controlled&&(skill.statusEffects||[]).every(effect=>effects.includes(effect.key)))continue;
                const targetRank=({F:0,E:1,D:2,C:3,B:4,A:5,S:6,SS:7,SSS:8}[String(target.rank||"F").toUpperCase()]||0);
                const targetDangerous=(Number(target.damage)||0)>=Math.max(4,Number(enemy.damage)||1)||targetRank>=5||["healer","support","mage","ranged"].includes(String(target.role||"").toLowerCase());
                const situation={
                  distance:d,targetPresent:true,targetMaxHp:target.maxHp||100,targetDangerous,targetControlled:controlled,
                  targetStatuses:effects,targetAffinity:target.elementalAffinity||null,
                  targetHealthRatio:target.hp/Math.max(1,target.maxHp),targetPriority:targetPriority(target)/5,targetRankScore:({F:0,E:1,D:2,C:3,B:4,A:5,S:6,SS:7,SSS:8}[String(target.rank||"F").toUpperCase()]||0)*2,
                  mana:Number(enemy.mana??manaCap),stamina:Number(enemy.stamina??staminaCap),manaReserve,staminaReserve,
                  bp:Number(enemy.turnBP||0),bpReserve,weaponDamage:physicalAttackPower(enemy,1,1),
                  staffRating:staffRatingFor(enemy),magicMultiplier:combatStatValue(enemy,"magic",10).multiplier,
                  resourceConservation:resourceConservationScore(enemy),staminaReservePressure,manaReservePressure,
                  saveUltimate:party.leaderGoal==="exp_farm"||party.leaderGoal==="grinding"
                };
                skillActions.push({skill,target,situation});
              }
            }
          }
          const chosenAction=skillSystem?.chooseTacticalAction&&skillActions.length
            ?skillSystem.chooseTacticalAction(skillActions,{...(currentRoster?.skillPreferences||{}),...(enemy.playstyle?.skill_preferences||{})},doctrine,leaderInfluence,skillSystem.hashSeed(String(enemy.id)+":"+b.turn+":"+enemy.turnBP))
            :null;
          const chosenSkill=chosenAction?.skill||null;
          if(chosenSkill){
            enemy.lastVeterancyActionType=chosenSkill.actionType||"physical";
            enemy.lastVeterancySkillTags=Array.isArray(chosenSkill.tags)?chosenSkill.tags.slice():[];
            enemy.lastVeterancyWeaponType=String(chosenSkill.weaponType||chosenSkill.tags?.find(tag=>/explosive|bomb|grenade/.test(String(tag)))||enemy.weaponType||"").toLowerCase();
            const isSupport=chosenSkill.actionType==="support";
            const healing=Number(chosenSkill.baseHealing)||0,shield=Number(chosenSkill.baseShield)||0;
            const effectKeys=(chosenSkill.statusEffects||[]).map(effect=>effect.key);
            const skillTarget=chosenAction.target;
            const skillRange=Math.max(0,Number(chosenSkill.range)||0);
            const skillDistance=skillTarget?.position?distance(enemy.position,skillTarget.position):0;
            const actionCost=Math.max(1,Math.ceil(Number(chosenSkill.bpCost)||attackCost));
            const physicalSkill=chosenSkill.actionType==="physical"||chosenSkill.actionType==="ranged";
            const resourceCost=physicalSkill?Number(chosenSkill.staminaCost)||0:Number(chosenSkill.manaCost)||0;
            const resourceKey=physicalSkill?"stamina":"mana";
            const resourceAvailable=resourceKey==="stamina"?Number(enemy.stamina??effectiveMaxStamina(enemy)):Number(enemy.mana??effectiveMaxMana(enemy));
            const resourceCap=resourceKey==="stamina"?effectiveMaxStamina(enemy):effectiveMaxMana(enemy);
            const resourceReserveOk=true;
            if(skillTarget&&skillDistance<=skillRange&&enemy.turnBP>=actionCost&&resourceAvailable>=resourceCost){
              enemy.turnBP-=actionCost;
              if(resourceKey==="stamina")enemy.stamina=Math.max(0,resourceAvailable-resourceCost);
              else if(resourceCost>0)drainMana(enemy,resourceCost);
              let skillHit=true,skillDamage=0;
              const rating=staffRatingFor(enemy);
              const values=skillSystem.resolveValues(chosenSkill,rating,{magicMultiplier:combatStatValue(enemy,"magic",10).multiplier});
              if(isSupport){
                if(healing>0){
                  const amount=Math.max(0,Math.round(Number(values.healing)||0)),before=skillTarget.hp;
                  skillTarget.hp=Math.min(skillTarget.maxHp,skillTarget.hp+amount);
                  const restored=skillTarget.hp-before;
                  if(restored>0)recordCombatActionWitnessThreat(s,b,enemy,skillTarget,"healing",restored);
                  b.log.unshift(enemy.name+" used "+chosenSkill.name+" on "+skillTarget.name+" and restored "+restored+" HP · "+actionCost+" BP.");
                }
                if(shield>0){
                  const amount=Math.max(0,Math.round(Number(values.shield)||0));
                  skillTarget.skillShield=(Number(skillTarget.skillShield)||0)+amount;
                  recordCombatActionWitnessThreat(s,b,enemy,skillTarget,"shield",amount,2);
                  b.log.unshift(enemy.name+" used "+chosenSkill.name+" to shield "+skillTarget.name+" for "+amount+" · "+actionCost+" BP.");
                }
              }else if(skillTarget){
                const category=chosenSkill.actionType==="spell"?"magic":chosenSkill.actionType==="ranged"?"ranged":["control","debuff"].includes(chosenSkill.actionType)?"control":"melee";
                const baseline=category==="magic"?80:category==="ranged"?90:category==="control"?70:100;
                const check=resolveCombatAttackCheck(enemy,skillTarget,{category,distance:skillDistance,range:skillRange,clearShot:hasClearShot(s,b,enemy.position,skillTarget.position),light:ambientLightAt(s,enemy.position),accuracyModifier:Number(chosenSkill.accuracy??baseline)-baseline,physicalMissPenalty:false,turn:b.turn,guardians:livingAllies().filter(g=>g.id!==skillTarget.id&&g.position?.x===skillTarget.position?.x&&g.position?.y===skillTarget.position?.y)});
                skillHit=check.damageMultiplier>0&&check.outcome!=="critical_miss";
                if(skillHit){
                  const raw=["spell","control","debuff"].includes(chosenSkill.actionType)?Number(values.damage)||0:physicalAttackPower(enemy,Number(chosenSkill.damageMultiplier)||1,1);
                  skillDamage=rollDamage(raw*check.damageMultiplier*(hasStatus(enemy,"inspired")?1.15:1));
                  if(skillDamage>0||check.durabilityDamageBase>0){resolveHumanDamage(b,skillTarget,skillDamage,chosenSkill.affinity||enemy.attackElement||category,category,attackRatingFor(enemy,category,raw),check.durabilityDamageBase,enemy,s);if(skillDamage>0){enemy.lastDamageDealtTurn=b.turn;skillTarget.lastDamagedTurn=b.turn;}}
                  b.log.unshift(enemy.name+" used "+chosenSkill.name+" on "+skillTarget.name+" for "+skillDamage+" damage ("+Math.round(check.hitChance)+"% hit chance) · "+actionCost+" BP.");
                  if(check.guardianBlock)b.log.unshift(check.guardianName+" blocked for "+skillTarget.name+"; "+skillTarget.name+" spent no stamina.");
                }else b.log.unshift(enemy.name+" used "+chosenSkill.name+" but missed "+skillTarget.name+" · "+actionCost+" BP.");
              }
              if(skillHit){
                const effectTarget=skillTarget;
                for(const effect of chosenSkill.statusEffects||[]){
                  if(effectTarget&&Math.random()<=clamp(Number(effect.chance??1),0,1)){
                    try{
                      const scaledDuration=skillEffectDuration(chosenSkill,enemy,effect.duration);
                      const applied=effect.key==="taunted"?applyCombatTaunt(effectTarget,enemy,scaledDuration,b.turn):applyStatusEffect(effectTarget,effect.key,{amount:effect.amount,duration:scaledDuration,source:enemy.id,element:chosenSkill.affinity,turn:b.turn});
                      if(applied){
                        const controlKeys=["stunned","rooted","silenced","frozen","petrified","resting"];
                        const debuffKeys=["bleeding","poisoned","burning","weakened","disoriented","suppressed","crippled","cursed","slowed","fearful","fracture","rended","wither","hexed","marked"];
                        const kind=effect.key==="taunted"||chosenSkill.actionType==="control"||controlKeys.includes(effect.key)?"control":chosenSkill.actionType==="debuff"||debuffKeys.includes(effect.key)?"debuff":"buff";
                        if(effect.key!=="taunted")recordCombatActionWitnessThreat(s,b,enemy,effectTarget,kind,Number(effect.amount)||10,Number(effect.duration)||1);
                      }
                    }catch{}
                  }
                }
              }
              continue;
            }
          }
        }
        if(seesCoreNow)enemy.objectMemory["dungeon-core"]={type:"core",position:{...core.position},seenTurn:b.turn};
        if(seesDemonNow)enemy.objectMemory["demon-lord"]={type:"demon",position:{...b.playerPosition},seenTurn:b.turn};
        for(const ally of visibleAlliesNow)enemy.objectMemory[ally.id]={type:"ally",position:{...ally.position},seenTurn:b.turn};
        // One-turn object permanence: a target last seen on the previous
        // combat turn may be searched for once; older sightings are discarded.
        for(const [id,memory] of Object.entries(enemy.objectMemory)){
          if(b.turn-(memory.seenTurn||0)>1)delete enemy.objectMemory[id];
        }
        const remembered=Object.entries(enemy.objectMemory).filter(([id,m])=>{if(b.turn-m.seenTurn!==1)return false;if(m.type==="ally"){const hiddenTarget=allAllies().find(u=>u.id===id);if(hiddenTarget&&stealthTargetHidden(enemy,hiddenTarget))return false;}return true;}).map(([id,m])=>({...m,id}));
        const objectiveMover=objective==="rescue_captive"||objective==="find_missing_adventurer"||objective==="dungeon_snipe"||objective==="grinding"||objective==="vengeance"||(objective==="looting"&&party.lootTeamIds?.includes(enemy.id))||(objective==="questing"&&party.quest)||(objective==="exploration"&&party.coreSaboteurId&&enemy.id!==party.coreSaboteurId&&!seesDemonNow);
        if(!seesCoreNow&&!seesDemonNow&&!visibleAlliesNow.length&&!sharedVisibleAllies.length&&!remembered.length&&!objectiveMover){
          // Ordinary members without a sighting return to formation; objective teams keep navigating toward their strategic target.
          break;
        }
        if(!forcedTauntTarget&&disloyaltyAction(enemy,b.enemies.filter(e=>e.status==="active"&&e.hp>0),"invading")==="abandonment")break;
        if(enemy.retreating&&!forcedTauntTarget)break;
        if(!forcedTauntTarget&&objective==="questing"&&party.questCompleted&&party.quest?.action!=="destroy"){enemy.turnBP=0;break;}
        const healerDuty=enemy.role==="healer"||enemy.id===party.dutyAssignments?.healerId||enemy.tacticalDuty==="healer"||behaviors.includes("healer");
        if(!forcedTauntTarget&&(healerDuty||["buffer","debuffer","control","guardian"].some(v=>behaviors.includes(v)))){
          const incomingThreatForPatient=patient=>livingAllies().filter(hostile=>hostile.position&&patient.position&&distance(hostile.position,patient.position)<=hostileReach(hostile)&&hasClearShot(s,b,hostile.position,patient.position))
            .reduce((sum,hostile)=>sum+Math.max(1,Number(hostile.damage)||1),0);
          const wounded=chooseCombatHealerTarget(b.enemies.filter(member=>member.status==="active"),incomingThreatForPatient,b.turn);
          if(wounded&&healerDuty&&distance(enemy.position,wounded.position)<=3&&enemy.turnBP>=2){
            const manaCost=manaCostForSpell(enemy,{strength:10,duration:0});
            if(enemy.mana>=manaCost&&(resourceConservationScore(enemy)<25||resourceRatio(enemy,"mana")>=resourceLimit(enemy)||Number(enemy.teamworkTrust)>=75)){
              drainMana(enemy,manaCost);
              const healed=Math.min(Math.ceil(wounded.maxHp*.2),wounded.maxHp-wounded.hp);wounded.hp+=healed;enemy.turnBP-=2;
              if(healed>0)recordCombatActionWitnessThreat(s,b,enemy,wounded,"healing",healed);
              b.log.unshift(enemy.name+" spent "+manaCost+" mana to heal "+wounded.name+" for "+healed+" HP · 2 BP.");continue;
            }
          }
          if(wounded&&behaviors.includes("buffer")&&distance(enemy.position,wounded.position)<=2&&enemy.turnBP>=1){
            const shield=Math.max(1,Math.ceil(wounded.maxHp*.05));wounded.skillShield=(Number(wounded.skillShield)||0)+shield;
            recordCombatActionWitnessThreat(s,b,enemy,wounded,"buff",shield,2);
            enemy.turnBP--;b.log.unshift(enemy.name+" reinforced "+wounded.name+" with a defensive buff.");continue;
          }
        }
        const coreDistance=distance(enemy.position,core.position);
        const seesCore=core.status==="active"&&core.hp>0&&enemy.sightTiles.some(p=>p.x===core.position.x&&p.y===core.position.y);
        if(!forcedTauntTarget&&objective==="questing"&&party.quest?.targetType==="core"&&party.quest.action!=="destroy"&&seesCore&&!party.questCompleted){party.questCompleted=true;b.log.unshift("Quest objective completed: the core was researched or gathered.");enemy.turnBP=0;continue;}
        if(!forcedTauntTarget&&!enemy.cannotAttackUntilStanceEnds&&seesCore&&coreDistance<=reach&&objective!=="rescue_captive"&&(objective!=="vengeance"&&objective!=="looting"&&objective!=="exploration"&&objective!=="questing"||enemy.id===party.coreSaboteurId||objective==="grinding"||objective==="dungeon_snipe")){
          if(enemy.turnBP<attackCost)break;
          enemy.turnBP-=attackCost;core.hp=Math.max(0,core.hp-Math.max(1,enemy.coreDamage||1));
          b.log.unshift(enemy.name+" struck the visible Dungeon Core · "+attackCost+" BP.");
          if(core.hp<=0){if(objective==="questing"&&party.quest?.targetType==="core"){party.questCompleted=true;b.log.unshift("Quest objective completed: the Dungeon Core was destroyed.");}if(objective==="dungeon_snipe"){party.retreatReason="The Dungeon Snipe party destroyed its target and is immediately retreating.";for(const member of activeParty)member.retreating=true;b.log.unshift(party.retreatReason);}if(loseAllCores())break;}
          continue;
        }
        const seesDemon=(enemy.sightTiles.some(p=>p.x===b.playerPosition.x&&p.y===b.playerPosition.y)&&!stealthTargetHidden(enemy,player))||stealthAware(enemy,player)||activeTauntId==="demon-lord"||activeTauntId===player.id;
        const demonDistance=distance(enemy.position,b.playerPosition);
        const tauntDrawsEnemyToAlly=!!(forcedTauntTarget&&forcedTauntTarget!==player);
        if(!forcedTauntTarget&&objective==="questing"&&party.quest?.targetType==="demon_lord"&&party.quest.action!=="destroy"&&seesDemon&&!party.questCompleted){party.questCompleted=true;b.log.unshift("Quest objective completed: the Demon Lord was located.");enemy.turnBP=0;continue;}
        if(!enemy.cannotAttackUntilStanceEnds&&seesDemon&&demonDistance<=reach&&!tauntDrawsEnemyToAlly&&(forcedTauntTarget===player||(objective!=="rescue_captive"&&!(objective==="dungeon_snipe"&&party.snipeAssignments?.find(a=>a.id===enemy.id)?.role==="core")&&!(objective==="looting"&&party.lootTeamIds?.includes(enemy.id))))){
          enemy.facing=cardinalFacing(enemy.position,b.playerPosition);
          if(enemy.turnBP<attackCost)break;
          enemy.turnBP-=attackCost;
          const category=enemy.role==="mage"?"magic":reach>1?"ranged":"melee";
          const physical=category==="melee"||category==="ranged";
          const base=physical?physicalAttackPower(enemy,style==="power"?1.5:style==="dexterity"?.75:1,1):spellAttackPower(enemy,Number(enemy.baseSpellDamage??enemy.damage??1),1);
          enemy.lastVeterancyActionType=category==="melee"?"physical":category==="ranged"?"ranged":"spell";
          enemy.lastVeterancyWeaponType=String(enemy.equipment?.weapon?.type||enemy.weaponType||category).toLowerCase();
          if(physical){initializeStamina(enemy);if(enemy.stamina<2||resourceRatio(enemy,"stamina")<resourceLimit(enemy)){b.log.unshift(enemy.name+" conserved stamina rather than spend its reserves.");break;}enemy.stamina-=2;}
          else{initializeMana(enemy);const cost=manaCostForSpell(enemy,{strength:base,duration:0});if(enemy.mana<cost||resourceRatio(enemy,"mana")<resourceLimit(enemy)){b.log.unshift(enemy.name+" held back its spell to conserve mana.");break;}drainMana(enemy,cost);}
          const check=resolveCombatAttackCheck(enemy,player,{category,distance:demonDistance,range:reach,clearShot:hasClearShot(s,b,enemy.position,b.playerPosition),light:ambientLightAt(s,enemy.position),incomingDamage:base,turn:b.turn,guardians:livingAllies().filter(g=>g.position?.x===b.playerPosition.x&&g.position?.y===b.playerPosition.y)});
          const stealthStrike=stealthEffectiveTier(enemy)>0&&!stealthAware(player,enemy);
          if(stealthEffectiveTier(enemy)>0)handleStealthAttack(s,b,enemy,player);
          const rawDamage=rollDamage(base*check.damageMultiplier*(physical?localizedInjuryEffects(enemy).meleeDamageMultiplier:1)*(stealthStrike?1.25:1));
          const bodyParts=initializeBodyParts(player),bodyPartKeys=Object.keys(bodyParts).filter(k=>!bodyParts[k].obliterated),hitPart=bodyPartKeys[Math.floor(Math.random()*bodyPartKeys.length)]||"torso",armorHit=resolveArmorDamage(player,rawDamage,attackRatingFor(enemy,category,base),category,hitPart,null,check.durabilityDamageBase);
          let damage=Math.max(0,Math.round(armorHit.damage*statusIncomingDamageMultiplier(player,category==="magic"?(enemy.attackElement||"magic"):"physical",category)));
          const survival=applySpecialSurvival(player,damage,category==="magic"?(enemy.attackElement||"magic"):category);damage=survival.damage;player.hp=Math.max(0,(Number.isFinite(player.hp)?player.hp:100)-damage);if(survival.saved)b.log.unshift("The Demon Lord survived a lethal blow due to "+survival.saved+".");if(damage>0){b.playerLastDamagedTurn=b.turn;enemy.lastDamageDealtTurn=b.turn;recordCombatThreat(player,enemy,damage,"damage",b.turn);recordCombatActionWitnessThreat(s,b,enemy,player,"damage",damage*.55,0,{excludeAffected:true});}staminaDamage(player,damage);triggerDefensiveEffects(player,enemy,damage,b,false);applyWound(player,damage,category==="magic"?(enemy.attackElement||"magic"):category==="ranged"?(enemy.weaponType||"bow"):(enemy.weaponType||category),hitPart);if(armorHit.armor)b.log.unshift("Your "+armorHit.armor+" "+(armorHit.pierced?"was pierced":"absorbed part of the hit")+" ("+Math.round(armorHit.multiplier*100)+"% damage; durability "+armorHit.durability+"/"+armorHit.maxDurability+").");
          b.log.unshift(check.outcome==="dodged"?"The Demon Lord dodged "+enemy.name+"'s attack.":check.outcome==="perfect_block"?"You perfectly blocked "+enemy.name+"'s attack.":check.outcome==="blocked"?"You partially blocked "+enemy.name+"'s attack.":check.outcome==="block_failed"?"You failed to block "+enemy.name+"'s attack.":check.outcome==="parried"?"You parried "+enemy.name+"'s attack and countered.":check.outcome==="parry_failed"?"You failed to parry "+enemy.name+"'s attack.":check.outcome==="dodge_failed"?"You attempted to dodge "+enemy.name+"'s attack but failed.":check.outcome==="critical_miss"?enemy.name+" critically missed the Demon Lord.":enemy.name+" "+(check.outcome==="glancing"?"landed a glancing blow on the Demon Lord for ":"attacked the Demon Lord for ")+damage+" damage ("+Math.round(check.hitChance)+"% hit, "+Math.round(check.dodgeChance)+"% dodge) · "+attackCost+" BP. ("+player.hp+"/"+(player.maxHp||100)+" HP)");
          if(check.guardianBlock)b.log.unshift(check.guardianName+" blocked for the Demon Lord; the Demon Lord spent no stamina.");
          if(player.hp<=0){if(objective==="questing"&&party.quest?.targetType==="demon_lord")party.questCompleted=true;b.active=false;b.defeat=true;addEvent(s,"combat","The Demon Lord was defeated.");break;}
          continue;
        }
        let goal=objective==="dungeon_snipe"?core.position:b.playerPosition;
        if(!forcedTauntTarget&&objective==="rescue_captive"){
          const temporary=(b.temporaryCaptives||[]).find(p=>p.id===party.rescueTargetId||p.capturedFromId===party.rescueTargetId),captive=(s.prisoners||[]).find(p=>p.id===party.rescueTargetId),targetId=temporary?.capturedFromId||captive?.capturedFromId||party.rescueTargetId,cell=captive?.cellId?rooms.find(room=>room.id===captive.cellId):null,rescuePos=temporary?.position||captive?.position||party.rescueTargetPosition;
          if(rescuePos){goal=cell?{x:cell.x,y:cell.y}:{x:rescuePos.x,y:rescuePos.y};if(temporary&&distance(enemy.position,goal)<=1){const rescuedEnemy=b.enemies.find(member=>member.id===targetId);if(rescuedEnemy){rescuedEnemy.status="active";rescuedEnemy.hp=Math.max(1,Math.ceil((Number(rescuedEnemy.maxHp)||1)*.1));rescuedEnemy.icon="👤";}b.temporaryCaptives=b.temporaryCaptives.filter(p=>p.id!==temporary.id);recordCharacterSavedFromCapture(s,enemy.id,targetId,{priorRaid:false});recordSuccessfulRaid(s,activeParty.map(member=>member.id));party.rescueCompleted=true;party.retreatReason="The party rescued "+(temporary.name||"the captive")+" from the battlefield and is retreating to extract them.";for(const member of activeParty)member.retreating=true;b.log.unshift(party.retreatReason);break;}else if(captive&&cell&&distance(enemy.position,goal)<=1){party.rescueCellId=cell.id;party.rescueAtCell=true;}}
        }
        if(!forcedTauntTarget&&objective==="find_missing_adventurer"){
          const captive=(s.prisoners||[]).find(p=>p.id===party.rescueTargetId)||(s.prisonerHistory||[]).find(p=>p.id===party.rescueTargetId),cell=captive?.cellId?rooms.find(room=>room.id===captive.cellId):null,rescuePos=cell?{x:cell.x,y:cell.y}:captive?.position;
          if(rescuePos){goal={x:rescuePos.x,y:rescuePos.y};if(distance(enemy.position,goal)<=1&&!party.missingAdventurerLocated){party.missingAdventurerLocated=true;recordPrisonerIntelDiscovery(s,captive,party.countryId||captive.countryId);party.retreatReason="The party found information about "+captive.name+" and is returning with its report.";for(const member of activeParty)member.retreating=true;b.log.unshift(party.retreatReason);break;}}
        }
        if(objective==="grinding"||objective==="vengeance"){const mobs=(s.units||[]).filter(u=>u.status==="active"&&u.hp>0&&u.floorId===b.floorId&&u.position);if(mobs.length)goal=mobs.sort((a,z)=>distance(enemy.position,a.position)-distance(enemy.position,z.position))[0].position;}
        if(objective==="questing"&&party.quest){const q=party.quest,type=q.targetType||"core";if(type==="core")goal=core.position;else if(type==="demon_lord")goal=b.playerPosition;else if(type==="mob"){const mob=(s.units||[]).find(u=>u.status==="active"&&u.hp>0&&u.floorId===b.floorId&&u.position&&(!q.targetId||u.id===q.targetId||u.unitKey===q.targetId));if(mob)goal=mob.position;}else if(type==="room"){const room=rooms.find(r=>r.id===q.targetId||r.template===q.targetId||r.name===q.targetId);if(room)goal={x:room.x,y:room.y};}else if(type==="staircase"){const stair=(floor(s,b.floorId).stairs||[])[0]||rooms.find(r=>r.template==="staircase");if(stair)goal=stair.position||{x:stair.x,y:stair.y};}}
        let visibleAllies=visibleAlliesNow.length?visibleAlliesNow:sharedVisibleAllies;
        if(objective==="dungeon_snipe"&&party.snipeAssignments?.find(a=>a.id===enemy.id)?.role==="core")visibleAllies=[];
        if(objective==="rescue_captive"||objective==="find_missing_adventurer")visibleAllies=[];
        if(objective==="exploration"&&party.coreSaboteurId&&enemy.id!==party.coreSaboteurId&&!seesDemonNow){visibleAllies=[];goal=party.explorationTarget||chooseExploreTarget();}
        if(objective==="looting"&&party.lootTeamIds?.includes(enemy.id)){visibleAllies=[];const chests=rooms.filter(r=>["chest","vault","secret_loot"].includes(r.template)&&!party.discoveries?.includes(r.id));if(chests.length){const chest=chests.sort((a,z)=>distance(enemy.position,a)-distance(enemy.position,z))[0];goal={x:chest.x,y:chest.y};}}
        if(forcedTauntTarget===player){visibleAllies=[];goal={...b.playerPosition};}
        else if(forcedTauntTarget){visibleAllies=[forcedTauntTarget];goal={...forcedTauntTarget.position};}
        if(!seesCoreNow&&!seesDemonNow&&!visibleAllies.length&&remembered.length){
          const last=remembered.sort((a,c)=>distance(enemy.position,a.position)-distance(enemy.position,c.position))[0];
          goal={...last.position};
          const step=routeStep(enemy,goal);
          if(step&&spendUnitMovement(enemy,step)){b.log.unshift(enemy.name+" searched the last known position of a target it saw last turn.");continue;}
          break;
        }
        if(!enemy.cannotAttackUntilStanceEnds&&visibleAllies.length){
          visibleAllies.sort((a,c)=>{
            const tauntId=hasStatus(enemy,"taunted")?enemy.tauntTargetId:null;
            if(tauntId&&a.id===tauntId&&c.id!==tauntId)return -1;
            if(tauntId&&c.id===tauntId&&a.id!==tauntId)return 1;
            const threatA=combatThreatScore(enemy,a.id,b.turn)+(isDedicatedGuardian(a)&&allAllies().some(member=>member.id!==a.id&&distance(member.position,a.position)<=2)?12:0);
            const threatC=combatThreatScore(enemy,c.id,b.turn)+(isDedicatedGuardian(c)&&allAllies().some(member=>member.id!==c.id&&distance(member.position,c.position)<=2)?12:0);
            return Math.abs(threatA-threatC)>1?threatC-threatA:distance(enemy.position,a.position)-distance(enemy.position,c.position);
          });
          const targetAlly=visibleAllies[0],face=CARDINALS[targetAlly.facing]||CARDINALS.N;
          if(formation==="backline"){
            // Backliners split only after a nearby frontline has established
            // a screen. Their firing lane stays close to that frontline.
            const frontliners=enemyOrder.filter(v=>v.id!==enemy.id&&v.status==="active"&&formationKind(v)==="frontline"&&distance(v.position,targetAlly.position)<=2);
            const screen=frontliners.sort((a,c)=>distance(a.position,targetAlly.position)-distance(c.position,targetAlly.position))[0];
            const firingTiles=[];
            if(screen)for(let y=0;y<height;y++)for(let x=0;x<width;x++){
              const p={x,y},d=distance(p,targetAlly.position);
              if(d<2||d>Math.max(2,reach)||distance(screen.position,p)>2||x===targetAlly.position.x&&y===targetAlly.position.y)continue;
              if(rooms.some(r=>r.x===x&&r.y===y&&(r.blocking||r.template==="wall")))continue;
              if(enemyOrder.some(v=>v.id!==enemy.id&&v.status==="active"&&v.position.x===x&&v.position.y===y))continue;
              if(distance(screen.position,targetAlly.position)>=d)continue;
              firingTiles.push(p);
            }
            firingTiles.sort((a,c)=>distance(enemy.position,a)-distance(enemy.position,c));
            goal=firingTiles[0]||{...(screen?.position||enemy.position)};
          }else if(formation==="midline"){
            // Midline/support advances with the nearest frontline stack.
            const frontliners=enemyOrder.filter(v=>v.id!==enemy.id&&v.status==="active"&&formationKind(v)==="frontline");
            const screen=frontliners.sort((a,c)=>distance(enemy.position,a.position)-distance(enemy.position,c.position))[0];
            goal=screen?{...screen.position}:{...enemy.position};
          }else if(formation==="flanker"||formation==="backstab"){
            const flankA={x:targetAlly.position.x-face.y,y:targetAlly.position.y+face.x};
            const flankB={x:targetAlly.position.x+face.y,y:targetAlly.position.y-face.x};
            const behind={x:targetAlly.position.x-face.x,y:targetAlly.position.y-face.y};
            const choices=formation==="backstab"?[behind,flankA,flankB]:[flankA,flankB];
            goal=choices.find(p=>p.x>=0&&p.y>=0&&p.x<width&&p.y<height&&!rooms.some(r=>r.x===p.x&&r.y===p.y&&(r.blocking||r.template==="wall"))&&!livingEnemies().some(v=>v.id!==enemy.id&&v.position.x===p.x&&v.position.y===p.y))||{...targetAlly.position};
          }else if(formation==="frontline"||formation==="head_on"){
            const adjacentSlots=[{x:targetAlly.position.x,y:targetAlly.position.y-1},{x:targetAlly.position.x+1,y:targetAlly.position.y},{x:targetAlly.position.x,y:targetAlly.position.y+1},{x:targetAlly.position.x-1,y:targetAlly.position.y}];
            const openSlots=adjacentSlots.filter(p=>p.x>=0&&p.y>=0&&p.x<width&&p.y<height&&!rooms.some(r=>r.x===p.x&&r.y===p.y&&(r.blocking||r.template==="wall"))&&!enemyOrder.some(v=>v.id!==enemy.id&&v.status==="active"&&v.position.x===p.x&&v.position.y===p.y));
            openSlots.sort((a,c)=>distance(enemy.position,a)-distance(enemy.position,c));
            goal=openSlots[0]||{...targetAlly.position};
          }else goal={...targetAlly.position};
        }
        if(visibleAllies.length){
          visibleAllies.sort((a,c)=>{
            const tauntId=hasStatus(enemy,"taunted")?enemy.tauntTargetId:null;
            if(tauntId&&a.id===tauntId&&c.id!==tauntId)return -1;
            if(tauntId&&c.id===tauntId&&a.id!==tauntId)return 1;
            if(formation==="backstab"){
              const priority=u=>({healer:0,support:1,mage:2,ranged:3,rogue:4,melee:5,tank:6}[String(u.role||u.className||"").toLowerCase()]??7);
              if(priority(a)!==priority(c))return priority(a)-priority(c);
              const health=(u)=>Number(u.hp||0)/Math.max(1,Number(u.maxHp)||1);
              if(Math.abs(health(a)-health(c))>.08)return health(a)-health(c);
            }else{
              const threatA=combatThreatScore(enemy,a.id,b.turn)+(isDedicatedGuardian(a)&&allAllies().some(member=>member.id!==a.id&&distance(member.position,a.position)<=2)?12:0);
              const threatC=combatThreatScore(enemy,c.id,b.turn)+(isDedicatedGuardian(c)&&allAllies().some(member=>member.id!==c.id&&distance(member.position,c.position)<=2)?12:0);
              if(Math.abs(threatA-threatC)>1)return threatC-threatA;
            }
            if(objective==="grinding"){
              const rankOrder=["F","E","D","C","B","A","S","S+","SS","SSR","SSS"],value=u=>Math.max(0,rankOrder.indexOf(String(u.rank||"E").toUpperCase()))*100+Math.max(Number(u.size)||0,Number(u.totalSize)||0)*20+(Number(u.maxHp)||10)*.1;
              if(value(a)!==value(c))return value(a)-value(c);
            }
            if(enemy.personality==="smart"){
              const value=u=>u.role==="healer"||u.role==="support"?0:u.role==="mage"?1:u.role==="ranged"?2:3;
              if(value(a)!==value(c))return value(a)-value(c);
            }
            if(enemy.personality==="bloodthirsty")return a.hp/Math.max(1,a.maxHp)-c.hp/Math.max(1,c.maxHp);
            return distance(enemy.position,a.position)-distance(enemy.position,c.position);
          });
          if(!forcedTauntTarget&&objective==="questing"&&party.quest?.targetType==="mob"){const wanted=party.quest.targetId?visibleAllies.find(u=>u.id===party.quest.targetId||u.unitKey===party.quest.targetId):visibleAllies[0];if(!wanted){enemy.turnBP=0;break;}visibleAllies=[wanted];if(party.quest.action!=="destroy"&&!party.questCompleted){party.questCompleted=true;b.log.unshift("Quest objective completed: the target monster was located.");enemy.turnBP=0;break;}}
          const targetAlly=visibleAllies[0],allyDistance=distance(enemy.position,targetAlly.position);
          enemy.facing=cardinalFacing(enemy.position,targetAlly.position);
          if(allyDistance<=reach&&enemy.turnBP>=attackCost){
            enemy.turnBP-=attackCost;
            const before=targetAlly.count||1,category=enemy.role==="mage"?"magic":reach>1?"ranged":"melee";
            const physical=category==="melee"||category==="ranged";
            const base=physical?physicalAttackPower(enemy,1,1):spellAttackPower(enemy,Number(enemy.baseSpellDamage??enemy.damage??1),1);
            if(physical){initializeStamina(enemy);if(enemy.stamina<2||resourceRatio(enemy,"stamina")<resourceLimit(enemy)){b.log.unshift(enemy.name+" conserved stamina rather than spend its reserves.");break;}enemy.stamina-=2;}
            else{initializeMana(enemy);const cost=manaCostForSpell(enemy,{strength:base,duration:0});if(enemy.mana<cost||resourceRatio(enemy,"mana")<resourceLimit(enemy)){b.log.unshift(enemy.name+" held back its spell to conserve mana.");break;}drainMana(enemy,cost);}
            const check=resolveCombatAttackCheck(enemy,targetAlly,{category,distance:allyDistance,range:reach,clearShot:hasClearShot(s,b,enemy.position,targetAlly.position),light:ambientLightAt(s,enemy.position),turn:b.turn,guardians:livingAllies().filter(g=>g.id!==targetAlly.id&&g.position?.x===targetAlly.position?.x&&g.position?.y===targetAlly.position?.y)});
            const formationResult=formationDamage(enemy,targetAlly,enemy.position,{protectors:livingAllies()});
            const stealthStrike=stealthEffectiveTier(enemy)>0&&!stealthAware(targetAlly,enemy);
            if(stealthEffectiveTier(enemy)>0)handleStealthAttack(s,b,enemy,targetAlly);
            const rawDamage=formationResult.damage===0?0:rollDamage(base*formationResult.damage*check.damageMultiplier*(physical?localizedInjuryEffects(enemy).meleeDamageMultiplier:1)*(stealthStrike?1.25:1));
            const bodyParts=initializeBodyParts(targetAlly),bodyPartKeys=Object.keys(bodyParts).filter(k=>!bodyParts[k].obliterated),hitPart=bodyPartKeys[Math.floor(Math.random()*bodyPartKeys.length)]||"torso",armorHit=resolveArmorDamage(targetAlly,rawDamage,attackRatingFor(enemy,category,base),category,hitPart,null,check.durabilityDamageBase),damage=Math.max(0,Math.round(armorHit.damage*statusIncomingDamageMultiplier(targetAlly,category==="magic"?(enemy.attackElement||"magic"):"physical",category)));
            targetAlly.hp=Math.max(0,(targetAlly.hp||0)-damage);if(damage>0){enemy.lastDamageDealtTurn=b.turn;targetAlly.lastDamagedTurn=b.turn;if(b.partyState)b.partyState.lastDamageDealtTurn=b.turn;recordCombatThreat(targetAlly,enemy,damage,"damage",b.turn);recordCombatActionWitnessThreat(s,b,enemy,targetAlly,"damage",damage*.55,0,{excludeAffected:true});}staminaDamage(targetAlly,damage);applyWound(targetAlly,damage,category==="magic"?(enemy.attackElement||"magic"):category==="ranged"?(enemy.weaponType||"bow"):(enemy.weaponType||category),hitPart);if(armorHit.armor)b.log.unshift(targetAlly.name+"'s "+armorHit.armor+" "+(armorHit.pierced?"was pierced":"absorbed part of the hit")+" ("+Math.round(armorHit.multiplier*100)+"% damage; durability "+armorHit.durability+"/"+armorHit.maxDurability+").");normalizeUnitStack(targetAlly);
            if(objective==="questing"&&party.quest?.targetType==="mob"&&!party.questCompleted&&targetAlly.status==="defeated"&&(!party.quest.targetId||party.quest.targetId===targetAlly.id||party.quest.targetId===targetAlly.unitKey)){party.questCompleted=true;b.log.unshift("Quest objective completed: target monster defeated.");}
            const killed=Math.max(0,before-(targetAlly.count||0));
            party.enemyKills=(party.enemyKills||0)+killed;
            if(objective==="grinding"&&killed>0){const xpGain=killed*Math.max(5,Math.round((Number(targetAlly.maxHp)||10)*.25));party.experienceGained=(party.experienceGained||0)+xpGain;const activeCount=Math.max(1,enemyOrder.filter(e=>e.status==="active").length);for(const member of enemyOrder.filter(e=>e.status==="active"))member.xpGained=(member.xpGained||0)+Math.ceil(xpGain/activeCount);b.log.unshift("The Grinding party gained "+xpGain+" shared experience from defeating "+killed+" low-level unit(s).");}
            b.log.unshift(check.outcome==="dodged"?targetAlly.name+" dodged "+enemy.name+"'s attack.":check.outcome==="perfect_block"?targetAlly.name+" perfectly blocked "+enemy.name+"'s attack.":check.outcome==="blocked"?targetAlly.name+" partially blocked "+enemy.name+"'s attack.":check.outcome==="block_failed"?targetAlly.name+" failed to block "+enemy.name+"'s attack.":check.outcome==="parried"?targetAlly.name+" parried "+enemy.name+"'s attack and countered.":check.outcome==="parry_failed"?targetAlly.name+" failed to parry "+enemy.name+"'s attack.":check.outcome==="dodge_failed"?targetAlly.name+" attempted to dodge "+enemy.name+"'s attack but failed.":check.outcome==="critical_miss"?enemy.name+" critically missed "+targetAlly.name+".":formationResult.face==="backstab"?enemy.name+" backstabbed "+targetAlly.name+" for "+damage+" damage ("+Math.round(check.hitChance)+"% hit)"+(killed?" and defeated "+killed+" unit(s)":"")+" · "+attackCost+" BP.":enemy.name+" "+(check.outcome==="glancing"?"landed a glancing blow on ":"attacked ")+targetAlly.name+" for "+damage+" damage ("+Math.round(check.hitChance)+"% hit, "+Math.round(check.dodgeChance)+"% dodge)"+(killed?" and defeated "+killed+" unit(s)":"")+" · "+attackCost+" BP.");
            if(check.guardianBlock)b.log.unshift(check.guardianName+" blocked for "+targetAlly.name+"; "+targetAlly.name+" spent no stamina.");
            continue;
          }
        }
        let step=routeStep(enemy,goal);
        if((!step||step.x===enemy.position.x&&step.y===enemy.position.y)&&visibleAllies.length&&(formation==="backstab"||formation==="flanker")){
          const targetAlly=visibleAllies[0],face=CARDINALS[targetAlly.facing]||CARDINALS.N;
          const flankA={x:targetAlly.position.x-face.y,y:targetAlly.position.y+face.x},flankB={x:targetAlly.position.x+face.y,y:targetAlly.position.y-face.x};
          const behind={x:targetAlly.position.x-face.x,y:targetAlly.position.y-face.y};
          const fallbacks=formation==="backstab"?[flankA,flankB]:[flankB,flankA];
          for(const p of fallbacks){if(p.x<0||p.y<0||p.x>=width||p.y>=height)continue;const candidate=routeStep(enemy,p);if(candidate){step=candidate;break;}}
        }
        if(!step||(step.x===enemy.position.x&&step.y===enemy.position.y))break;
        shovePastDungeonDefender(enemy,step);if(!spendUnitMovement(enemy,step))break;recordPartyRoomDiscovery(enemy);if(objective==="exploration"&&party.coreSaboteurId&&enemy.id!==party.coreSaboteurId&&!seesDemonNow){const key=visitKey(enemy.position);if(!party.visited.includes(key))party.visited.push(key);if(party.explorationTarget&&enemy.position.x===party.explorationTarget.x&&enemy.position.y===party.explorationTarget.y)party.explorationTarget=chooseExploreTarget();}
        const movementLabel=formation==="backstab"?"backstab/flank":formation==="flanker"?"flanking":formation==="backline"?"ranged firing":formation==="midline"?"supporting":"engagement";
        b.log.unshift(enemy.name+" moved to a "+movementLabel+" position around the allied stack · 1 BP.");
      }
    }

        for(const unit of [s.player,...livingAllies(),...b.enemies])if(hasStatus(unit,"stunned")){if(unit===s.player)b.bp=0;else unit.turnBP=0;}
        refreshPartyVision();
        return completeCombatTurn(s,b);
  }
  function automaticDemonLordAction(s,b) {
    if(!b?.active||s.player.hp<=0)return false;
    const living=(b.enemies||[]).filter(e=>e.status==="active"&&e.hp>0&&!stealthTargetHidden(s.player,e));
    if(!living.length)return false;
    const distance=e=>Math.max(Math.abs(e.position.x-b.playerPosition.x),Math.abs(e.position.y-b.playerPosition.y));
    const target=living.sort((a,c)=>distance(a)-distance(c))[0],d=distance(target);
    b.playerFacing=cardinalFacing(b.playerPosition,target.position);s.player.position={...b.playerPosition};
    if(d>2)return false;
    const mana=Number(s.player.mana)||0,spellCost=manaCostForSpell(s.player,{strength:18,duration:0}),styles=[];
    if(mana>Math.max(1,effectiveMaxMana(s.player)*.05)&&mana>=spellCost&&!hasStatus(s.player,"silenced")&&!hasStatus(s.player,"disrupted"))styles.push("dark_blast","immolate");
    if(d<=1)styles.push("slash","cleave");
    for(const style of styles){try{combatAttack(s,target.id,style);b.log.unshift("The Demon Lord automatically attacked from the Throne Room approach.");return true;}catch(error){}}
    return false;
  }
  function isDemonLordWarAPRegenerationDisabled(world,lordId,turn){
    const current=Math.max(1,Math.floor(Number(turn)||1)),owner=String(lordId||"player");
    return Object.values(world?.wars?.records||{}).some(war=>war&&war.status==="active"&&war.divine===true&&
      String(war.apDisabledLordId||"")===owner&&current>Number(war.graceUntilTurn||0)&&current<=Number(war.endsTurn||0));
  }
  function playerTerritoryGroupAdapter(s){
    const territoryIds=Array.isArray(s.player.territoryIds)&&s.player.territoryIds.length
      ?s.player.territoryIds.map(String):[String(s.player.territory?.id||"")].filter(Boolean);
    return {
      id:String(s.player.id||"player"),level:Number(s.player.level)||1,
      territoryIds,territoryCount:territoryIds.length,
      territoryGroups:s.player.territoryGroups,vassals:s.vassals,
      armies:{stacks:s.units},units:s.units
    };
  }
  function syncPlayerTerritoryGroupAdapter(s,adapter){
    s.player.territoryIds=[...adapter.territoryIds];
    s.player.territoryCount=s.player.territoryIds.length;
    s.player.territoryGroups=clone(adapter.territoryGroups||[]);
    s.units=adapter.armies?.stacks||s.units;
    syncVassalApCapacity(s);
  }
  function createPlayerTerritoryGroup(s,territoryIds,vassalId,options={}){
    if(!s?.player)throw new Error("A live Demon Lord state is required.");
    if(Number(s.player.level)<5)throw new Error("Territory groups unlock at Demon Lord level 5.");
    s.player.territoryGroupsUnlocked=true;
    const adapter=playerTerritoryGroupAdapter(s);
    const result=window.WarManagement.createTerritoryGroup(adapter,territoryIds,{...options,vassalId,day:s.meta.day});
    syncPlayerTerritoryGroupAdapter(s,adapter);
    addEvent(s,"territory", "Created territory group "+result.id+" with "+result.territoryIds.length+" territory(ies).");
    return clone(result);
  }
  function stationPlayerTerritoryOverseer(s,vassalId,territoryId){
    if(!s?.player)throw new Error("A live Demon Lord state is required.");
    const adapter=playerTerritoryGroupAdapter(s);
    const result=window.WarManagement.stationVassal(adapter,vassalId,territoryId);
    syncPlayerTerritoryGroupAdapter(s,adapter);
    addEvent(s,"territory","Assigned Vassal "+vassalId+" to oversee territory "+territoryId+".");
    return clone(result);
  }
  function processPlayerTerritoryGroups(s){
    if(!s?.player||!window.WarManagement)return {collapsed:[],apMultiplier:1};
    if(Number(s.player.level)>=5)s.player.territoryGroupsUnlocked=true;
    const adapter=playerTerritoryGroupAdapter(s);
    const result=window.WarManagement.processTerritoryGroups(adapter,s.meta.day||1);
    syncPlayerTerritoryGroupAdapter(s,adapter);
    if(result.collapsed.length)addEvent(s,"territory",result.collapsed.length+" territory group(s) auto-merged after seven days without Vassal oversight; their troops were lost.");
    return result;
  }
  function endTurn(s) {
    const b=s.combat?.active?s.combat:null;let simulated=0;
    if(b){
      b.worldTurnSimulation=true;
      try {
        const throne=s.dungeon.rooms.find(r=>r.floorId===b.floorId&&r.template==="throne_room");
        if(!demonLordIsInCombat(s,b)&&throne){b.playerPosition={x:throne.x,y:throne.y};s.player.position={...b.playerPosition};}
        for(let i=0;i<8&&b.active;i++){
          if(updateBattleClearState(b)){b.active=false;b.completed=true;break;}
          automaticDemonLordAction(s,b);
          if(s.player.hp<=0){b.active=false;b.defeat=true;break;}
          try{nextBattleTurn(s);simulated++;}
          catch(error){if(updateBattleClearState(b)){b.active=false;b.completed=true;break;}throw error;}
          if(s.player.hp<=0){s.player.status="dead";b.active=false;b.defeat=true;break;}
        }
        if(b.active&&updateBattleClearState(b)){b.active=false;b.completed=true;}
        if(!b.active&&!b.globalTurnFinalized)finishCombat(s,b);
      } finally {
        // Never let an interrupted world-turn simulation disable normal combat turns.
        b.worldTurnSimulation=false;
      }
      advanceGlobalTurn(s);
      if(s.player.hp<=0){s.player.status="dead";s.gameOver={reason:"The Demon Lord was killed during the invasion.",turn:s.meta.turn,day:s.meta.day};addEvent(s,"gameover","The Demon Lord was killed while the world turn was passing. The dungeon has fallen.");}
      addEvent(s,"turn",`World turn passed during an invasion. ${simulated} automatic combat turn${simulated===1?"":"s"} resolved; ${b.active?"the invading party remains inside":"the invasion has ended"}.`);
    }else advanceGlobalTurn(s);
    if(!isDemonLordWarAPRegenerationDisabled(s.world,s.player.id,s.meta.turn))s.player.ap=s.player.apMax;
    processPlayerTerritoryGroups(s);
    for(const u of s.units||[])if(u.status==="active")u.worldBP=movementProfile(u).bp;
    if(!b?.active){
      const floorGroups=new Map();
      for(const unit of s.units||[])if(unit.status==="active"&&Number(unit.hp)>0&&unit.position){
        const floorId=unit.floorId||"floor-1";if(!floorGroups.has(floorId))floorGroups.set(floorId,[]);floorGroups.get(floorId).push(unit);
      }
      if(s.player?.position){const playerFloor=s.player.currentFloorId||"floor-1";if(!floorGroups.has(playerFloor))floorGroups.set(playerFloor,[]);floorGroups.get(playerFloor).push(s.player);}
      for(const [floorId,members] of floorGroups)detectAdjacentDungeonTraps(s,null,members,ensurePlayerTrapKnowledge(s),"world:"+String(s.meta?.turn||1),{floorId});
    }
    for(const u of s.units){if(["active","downed"].includes(u.status)){if(u.status==="active")u.hp=Math.min(u.maxHp,u.hp+Math.ceil(u.maxHp*.03));regenerateStamina(u,.05);regenerateMana(u,.05);}}
    regenerateStamina(s.player,.05);regenerateMana(s.player,.05);
    for(const v of s.vassals||[]){regenerateStamina(v,.05);regenerateMana(v,.05);}
    applyPassiveBondTrust(s);if(!b)addEvent(s,"turn",`Day ${s.meta.day}, turn ${((s.meta.turn-1)%3)+1} begins. AP restored to ${s.player.ap}.`);
    return {turn:s.meta.turn,day:s.meta.day,ap:s.player.ap,combatTurns:simulated,gameOver:!!s.gameOver};
  }
  function worldBattleRankIndex(rank){
    const values=["F","E","D","C","B","A","S"];
    return Math.max(0,values.indexOf(String(rank||"F").toUpperCase()));
  }
  function worldBattleRole(member,index=0){
    const role=String(member?.role||member?.className||"").toLowerCase();
    if(["tank","melee","rogue","ranged","mage","healer","support"].includes(role))return role;
    const formation=String(member?.formation||member?.commandedFormation||"").toLowerCase();
    if(formation==="backstab")return "rogue";
    if(formation==="backline")return index%3===0?"healer":"ranged";
    return ["tank","melee","rogue","ranged","mage","healer","support"][index%7];
  }
  function worldBattleUnit(member,index,position,partyId=null){
    const role=worldBattleRole(member,index),rank=String(member?.overallRank||member?.rank||"F").toUpperCase();
    const rankScore=worldBattleRankIndex(rank),defaultHp=14+rankScore*5,defaultDamage=3+rankScore*1.5;
    const copy=clone(member||{});
    return {
      ...copy,id:String(member?.id||("world-defender-"+index)),
      name:String(member?.name||member?.unitKey||("Defender "+(index+1))),
      status:["dead","defeated","captured","retired"].includes(member?.status)?"dead":"active",
      hp:Math.max(1,Number(member?.hp)||Number(member?.maxHp)||defaultHp),
      maxHp:Math.max(1,Number(member?.maxHp)||Number(member?.hp)||defaultHp),
      damage:Math.max(1,Number(member?.damage)||defaultDamage),
      level:Math.max(1,Number(member?.level)||1),characterLevel:Math.max(1,Number(member?.level)||1),
      rank,overallRank:rank,role,className:member?.className||role,
      count:Math.max(1,Math.floor(Number(member?.count)||1)),size:Math.max(.1,Number(member?.size)||1),
      totalSize:Math.max(.1,Number(member?.totalSize)||Number(member?.size)||1),
      maxStack:Math.max(1,Math.floor(Number(member?.maxStack)||4)),poise:Math.max(1,Number(member?.poise)||10),
      baseSpeed:Math.max(1,Number(member?.baseSpeed)||Number(member?.speed)||20),speed:Math.max(1,Number(member?.speed)||20),
      stamina:Math.max(1,Number(member?.stamina)||50),maxStamina:Math.max(1,Number(member?.maxStamina)||50),
      mana:Math.max(1,Number(member?.mana)||30),maxMana:Math.max(1,Number(member?.maxMana)||30),
      battlePoints:battlePointsForSize(Math.max(.1,Number(member?.size)||1)),
      range:Math.max(1,Number(member?.range)||(role==="mage"||role==="ranged"?2:1)),
      reviveRange:Math.max(0,Number(member?.reviveRange)||(role==="healer"?3:0)),
      behaviors:Array.isArray(member?.behaviors)?clone(member.behaviors):({tank:["frontline","defensive"],melee:["head_on","balanced"],rogue:["backstab","offensive"],ranged:["backline","offensive"],mage:["midline","magic"],healer:["backline","healer"],support:["midline","buffer"]}[role]||[]),
      formation:member?.formation||(["tank","melee"].includes(role)?"frontline":["rogue"].includes(role)?"backstab":"backline"),
      orders:"chase",stackOrders:"chase",partyId:member?.partyId||partyId||null,
      position:{x:position.x,y:position.y},floorId:"floor-1",
      isAdventurer:member?.isAdventurer!==false,
      wounds:Array.isArray(member?.wounds)?clone(member.wounds):[],
      bodyParts:member?.bodyParts&&typeof member.bodyParts==="object"?clone(member.bodyParts):{},
      equipment:member?.equipment&&typeof member.equipment==="object"?clone(member.equipment):{},
      classProgression:member?.classProgression?clone(member.classProgression):undefined,
      xpProgressionType:"adventurer"
    };
  }
  function worldBattleArenaDungeon(name){
    const cells=[];
    for(let y=0;y<10;y++)for(let x=0;x<10;x++){
      const type=x===0&&y===0?"entrance":x===9&&y===9?"core":x===8&&y===9?"throne_room":(x===1&&y===0)?"corridor_horizontal":"empty";
      cells.push({x,y,type,room:null,unitIds:[],artVariant:randomDungeonArtVariant()});
    }
    return {
      floors:[{id:"floor-1",level:1,name:"Remote Dungeon",width:10,height:10,cells,entrance:{x:0,y:0},core:{x:9,y:9},lightLevel:5,lightingConfigured:false}],
      rooms:[{id:"world-throne-room",floorId:"floor-1",template:"throne_room",name:name||"Dungeon Throne",x:8,y:9,dp:0,apCost:0,blocking:false,hostile:false,artVariant:randomDungeonArtVariant()}],
      lights:[],conditions:[],entrance:{x:0,y:0},core:{x:9,y:9}
    };
  }
const WORLD_BATTLE_PROGRESSION_FIELDS=Object.freeze([
    "level","characterLevel","rank","overallRank","classRank",
    "xp","totalXP","totalXp","xpNext","xpProgressionType","sp",
    "stats","statRanks","statInvestment","statProgress","statPoints","allocatedStats","attributes",
    "evolution","evolutionMilestones","evolutionHistory","evolutionRootId","evolvesFrom","evolvesTo",
    "unitKey","creatureDefinitionId","baseXP","name","role",
    "elementalAffinity","attackElement","classProgression","classPersonality",
    "creatureSkillPools","skillPools","ultimateSkillId","selectedUltimateSkillId",
    "unlockedUltimateSkillIds","unlockedActiveSkillIds","unlockedPassiveSkillIds",
    "skills","unlockedSkills","unlockedSkillIds","activeSkills","passiveSkills","startingSkill",
    "veterancy","veterancyRecord","veterancyXP","veterancySP","veterancyStars","veterancyLevel",
    "veterancyRank","veterancyTitle","veterancyBadge","veterancyPersonality","veterancySkillState",
    "veterancyPerks","veterancyModifiers","veterancyBaseName",
    "personality","personalityProfileVersion","icon","damage","baseDamage","baseSpellDamage",
    "defense","defence","armor","canUseWeapons","isHumanoid",
    "size","totalSize","maxStack","poise","baseStats","physicalResistance","magicalResistance",
    "magicAttackMultiplier","lifestealPercent","attackEffects","racialCombatTraits"
  ]);
  function copyWorldBattleProgression(target,source){
    if(!target||!source)return;
    for(const key of WORLD_BATTLE_PROGRESSION_FIELDS)if(source[key]!==undefined)target[key]=clone(source[key]);
  }
  function copyWorldBattleMember(character,combatant){
    if(!character||!combatant)return;
    const fields=["status","hp","maxHp","morality","conduct","records","achievements","equipment","injuries","permanentlyInjured","wounds","bodyParts","availableForAdventure"];
    for(const key of fields)if(combatant[key]!==undefined)character[key]=clone(combatant[key]);
    copyWorldBattleProgression(character,combatant);
    if(["dead","defeated"].includes(combatant.status)){character.status="dead";character.availableForAdventure=false;}
    else if(combatant.status==="escaped"||combatant.status==="active"){character.status="active";character.availableForAdventure=true;}
    else character.availableForAdventure=false;
  }
  function resolveWorldRaidBattle(s,options={}){
    if(!s||!s.world)throw new Error("A saved world game state is required to resolve a world battle.");
    const random=typeof options.random==="function"?options.random:Math.random;
    const rand=()=>Math.max(0,Math.min(.999999,Number(random())||0));
    const clampBattle=(value,min,max)=>Math.max(min,Math.min(max,Number(value)||0));
    const rankMultipliers={F:1,E:1.1,D:1.22,C:1.38,B:1.56,A:1.76,S:2};
    const terrainMultipliers={plains:1,forest:1.12,desert:1.04,mountains:1.2,hills:1.12,volcano:1.12,arcane_rift:1.18,tundra:1.1,mesa:1.08,lakeland:1.08,riverland:1.12,coastland:1.06};
    const targetSite=options.targetSite&&typeof options.targetSite==="object"?clone(options.targetSite):null;
    const targetKind=String(options.targetKind||"dungeon");
    const mission=String(options.mission||options.operation?.mission||"dungeon_clear");
    const attackerMembers=(Array.isArray(options.attackerMembers)?options.attackerMembers:[]).filter(member=>member&&member.id).map(member=>clone(member));
    if(!attackerMembers.length)throw new Error("A world battle needs at least one attacker combatant.");
    let defenderMembers=(Array.isArray(options.defenderMembers)?options.defenderMembers:[]).filter(member=>member&&member.id).map(member=>clone(member));
    const rank=String(targetSite?.rank||targetSite?.estimatedRank||options.targetRank||"E").toUpperCase();
    const rankIndex=worldBattleRankIndex(rank);
    const livePlayerDungeon=targetKind==="player_dungeon";
    const livePlayerParty=targetKind==="player_party";

    // The player's actual lair supplies its real defending roster and installed trap rooms.
    if(livePlayerDungeon){
      defenderMembers=[{...clone(s.player||{}),id:"player",_raidMemberType:"player",isDemonLord:true,isLeader:true}];
      for(const unit of s.units||[]){
        if(!unit||unit.status!=="active"||Number(unit.hp)<=0)continue;
        defenderMembers.push({...clone(unit),_raidMemberType:unit.vassalId?"vassal":"unit"});
      }
      const representedVassals=new Set(defenderMembers.filter(member=>member.vassalId).map(member=>String(member.vassalId)));
      for(const vassal of s.vassals||[]){
        if(!vassal||representedVassals.has(String(vassal.id))||["dead","captured","retired"].includes(String(vassal.status||"").toLowerCase())||Number(vassal.hp)<=0)continue;
        defenderMembers.push({...clone(vassal),_raidMemberType:"vassal"});
      }
      options={...options,defenderLeaderId:"player"};
    }

    // Remote dungeons can supply their own defender roster. If they do not, build a
    // lightweight rank-based garrison so the power calculation still has an opponent.
    if(!defenderMembers.length&&!livePlayerParty){
      const supplied=Array.isArray(targetSite?.defenders)?targetSite.defenders:
        Array.isArray(targetSite?.guardianRoster)?targetSite.guardianRoster:
        Array.isArray(targetSite?.dungeon?.defenders)?targetSite.dungeon.defenders:[];
      if(supplied.length){
        defenderMembers=supplied.map((member,index)=>({...clone(member),id:String(member.id||("world-guard-"+String(options.operation?.id||targetSite?.id||"site")+"-"+index))}));
      }else{
        const guardian=targetSite?.guardian&&typeof targetSite.guardian==="object"?clone(targetSite.guardian):{};
        const guardCount=Math.max(1,Math.min(5,Math.floor(Number(targetSite?.defenderCount)||rankIndex+1)));
        const roles=["tank","melee","ranged","mage","healer"];
        const guardianHp=Math.max(30,Number(guardian.maxHp)||Number(targetSite?.guardianHp)||Number(HUMAN_BASE_DEFINITION.hp)||65);
        const guardianMember={
          ...guardian,id:String(guardian.id||("world-guardian-"+String(targetSite?.id||options.operation?.id||"site"))),
          name:String(guardian.name||targetSite?.guardianName||((targetSite?.name||"Dungeon")+" Guardian")),
          rank:String(guardian.rank||rank),overallRank:String(guardian.overallRank||guardian.rank||rank),
          className:guardian.className||"Tank",classCategory:guardian.classCategory||"Tank",classRank:String(guardian.classRank||rank),
          level:Math.max(1,Number(guardian.level)||1+rankIndex*5),hp:Math.max(1,Number(guardian.hp)||guardianHp),
          maxHp:guardianHp,baseDamage:Number(guardian.baseDamage??guardian.damage??HUMAN_BASE_DEFINITION.damage??1),
          damage:Number(guardian.baseDamage??guardian.damage??HUMAN_BASE_DEFINITION.damage??1),
          isHumanoid:true,canUseWeapons:true,role:guardian.role||"tank",count:1,isLeader:true
        };
        assignPreferredWeaponLoadout(guardianMember);
        defenderMembers.push(guardianMember);
        for(let index=1;index<guardCount;index++){
          const hp=Number(HUMAN_BASE_DEFINITION.hp)||65,role=roles[index%roles.length];
          const guard={
            id:"world-guard-"+String(options.operation?.id||targetSite?.id||"site")+"-"+index,
            name:"Dungeon Guard "+index,rank,overallRank:rank,level:Math.max(1,1+rankIndex*3),
            className:role,classCategory:({tank:"Tank",melee:"Melee Fighter",ranged:"Ranged Fighter",mage:"Mage",healer:"Healer"}[role]||"Support"),
            classRank:rank,hp,maxHp:hp,baseDamage:Number(HUMAN_BASE_DEFINITION.damage)||1,damage:Number(HUMAN_BASE_DEFINITION.damage)||1,
            isHumanoid:true,canUseWeapons:true,role,count:1
          };
          assignPreferredWeaponLoadout(guard);
          defenderMembers.push(guard);
        }
      }
    }
    if(!defenderMembers.length)throw new Error("A world battle needs at least one defender combatant.");

    const isDemonLord=member=>!!member&&(member.isDemonLord===true||String(member.race||"").toLowerCase()==="demon lord"||String(member.raceFamily||"").toLowerCase()==="demon_lord"||String(member.creatureDefinitionId||"").startsWith("demon_lord"));
    const getRole=member=>{
      const raw=String(member?.role||member?.className||member?.classCategory||"").toLowerCase();
      if(/tank|guardian|defend/.test(raw))return "tank";
      if(/heal|medic/.test(raw))return "healer";
      if(/support|buffer|debuffer/.test(raw))return "support";
      if(/mage|magic|caster|wizard/.test(raw))return "mage";
      if(/ranged|archer|bow|marksman/.test(raw))return "ranged";
      if(/rogue|assassin|thief/.test(raw))return "rogue";
      if(/melee|warrior|fighter|knight|front/.test(raw))return "melee";
      return "melee";
    };
    const countOf=member=>Math.max(1,Math.floor(Number(member?.count)||1));
    function equipmentValue(equipment){
      let score=0;const seen=new Set();
      const weights={attack:.36,damage:.36,power:.3,armor:.25,defense:.25,protection:.22,block:.22,rating:.5,magic:.3,spell:.25,quality:.18,tier:3,rarity:0};
      const rarityValues={common:1,uncommon:2,rare:4,epic:7,legendary:11,mythic:15,artifact:18};
      function visit(value,key="",depth=0){
        if(depth>5||value==null)return;
        const normalized=String(key||"").toLowerCase();
        if(typeof value==="number"&&Number.isFinite(value)){
          for(const [part,weight] of Object.entries(weights))if(normalized===part||normalized.includes(part)){score+=Math.max(0,value)*weight;return;}
          return;
        }
        if(typeof value==="string"){
          if(normalized==="rarity")score+=rarityValues[value.toLowerCase()]||0;
          else if(/^[a-z0-9_-]+$/.test(value)&&window.GameItemCatalog?.get){
            try{const item=window.GameItemCatalog.get(value);if(item&&typeof item==="object"&&item!==value)visit(item,"item",depth+1);}catch(_){}
          }
          return;
        }
        if(typeof value!=="object"||seen.has(value))return;
        seen.add(value);
        if(Array.isArray(value)){for(const item of value)visit(item,key,depth+1);return;}
        for(const [childKey,child] of Object.entries(value))visit(child,childKey,depth+1);
      }
      visit(equipment);
      return clampBattle(score,0,60);
    }
    function veterancyScore(member){
      return clampBattle(Math.floor(Number(member?.veterancyRecord?.stars??member?.veterancyStars??member?.veterancyLevel)||0),0,10);
    }
    function worldStatPowerProfile(member){
      const worldStatPoints=(subject,stat)=>{
        const key=stat.toLowerCase();
        const canonical=subject?.id==="player"
          ?(["body","power"].includes(key)?"Body":["magic","mana"].includes(key)?"Magic":stat)
          :stat;
        const canonicalKey=String(canonical).toLowerCase();
        const pools=[subject?.statPoints,subject?.statProgress,subject?.statInvestment,subject?.allocatedStats,subject?.attributes,subject?.stats];
        const values=[];
        for(const pool of pools){const value=pool?.[canonical]??pool?.[canonicalKey]??pool?.[stat]??pool?.[key];if(value!==""&&Number.isFinite(Number(value)))values.push(Math.max(0,Number(value)));}
        const aliases={body:["bodySPLevel","bodySP","bodyLevel"],power:["bodySPLevel","bodySP","bodyLevel"],magic:["magicSPLevel","magicSP","magicLevel"],mana:["magicSPLevel","magicSP","magicLevel"]};
        for(const field of aliases[key]||[])if(Number.isFinite(Number(subject?.[field])))values.push(Math.max(0,Number(subject[field])));
        return values.length?Math.max(...values):0;
      };
      const overallRank=String(member?.overallRank??member?.rank??"F").toUpperCase();
      const overallRankMultiplier=characterRankMultiplier(overallRank);
      const attributes=[];
      const hasOwn=(object,key)=>!!object&&Object.prototype.hasOwnProperty.call(object,key);
      for(const stat of CHARACTER_STAT_NAMES){
        const key=stat.toLowerCase();
        const sourceStat=member?.id==="player"
          ?(["body","power"].includes(key)?"Body":["magic","mana"].includes(key)?"Magic":stat)
          :stat;
        const sourceKey=String(sourceStat).toLowerCase(),rankPools=[member?.statRanks,member?.stats];
        const hasRankData=rankPools.some(pool=>{
          if(!pool)return false;
          const value=pool[sourceStat]??pool[sourceKey]??pool[stat]??pool[key];
          return typeof value==="string"&&value.trim()!=="";
        })||typeof member?.[sourceKey+"StatRank"]==="string"||typeof member?.[sourceKey+"Rank"]==="string"||
          typeof member?.stats?.[sourceStat+"Rank"]==="string";
        const pointPools=[member?.statPoints,member?.statInvestment,member?.statProgress,member?.allocatedStats,member?.attributes,member?.stats];
        const hasPointData=pointPools.some(pool=>{
          if(!pool||(!hasOwn(pool,sourceStat)&&!hasOwn(pool,sourceKey)&&!hasOwn(pool,stat)&&!hasOwn(pool,key)))return false;
          const value=pool[sourceStat]??pool[sourceKey]??pool[stat]??pool[key];
          return value!==""&&Number.isFinite(Number(value));
        })||["SPLevel","SP","Level"].some(suffix=>Number.isFinite(Number(member?.[sourceKey+suffix]))||Number.isFinite(Number(member?.[key+suffix])));
        if(!hasRankData&&!hasPointData)continue;
        const rawRank=hasRankData?combatStatRank(member,key):overallRank;
        const statRank=rawRank==="SS"&&member?.id==="player"?"SS":(CHARACTER_STAT_RANKS.includes(rawRank)?rawRank:overallRank);
        const statRankMultiplier=demonLordStatRankMultiplier(member,stat,statRank);
        const investedPoints=worldStatPoints(member,stat);
        const investmentMultiplier=1+investedPoints*.003;
        const normalizedRankMultiplier=statRankMultiplier/Math.max(.01,overallRankMultiplier);
        const normalizedMultiplier=normalizedRankMultiplier*investmentMultiplier;
        attributes.push({stat,statRank,statRankMultiplier:round(statRankMultiplier),investedPoints:round(investedPoints),
          investmentMultiplier:round(investmentMultiplier),normalizedMultiplier:round(normalizedMultiplier)});
      }
      if(!attributes.length)return {multiplier:1,attributes:[]};
      const average=attributes.reduce((sum,item)=>sum+item.normalizedMultiplier,0)/attributes.length;
      return {multiplier:round(clampBattle(average,.5,10)),attributes};
    }
    function unitPower(member){
      const count=countOf(member);
      const maxHp=Math.max(1,Number(member.maxHp)||Number(member.hp)||30);
      const hp=Math.max(0,Number(member.hp??maxHp));
      const unitMaxHp=Math.max(1,Number(member.unitMaxHp)||maxHp/count);
      const baseDamage=Math.max(0,Number(member.baseDamage??member.damage??member.attack)||0);
      const equipment=member.equipment||member.equippedItems||member.gear||{};
      const weapon=equipment.weapon&&equipment.weapon.kind==="weapon"?equipment.weapon:null;
      const staff=equipment.staff||(String(weapon?.weaponType||"").toLowerCase()==="wand"?weapon:null);
      const weaponDamage=weapon&&String(weapon.weaponType||"").toLowerCase()!=="wand"&&member.canUseWeapons!==false
        ?Math.max(0,Number(weapon.rating)||0)/100:0;
      const staffMultiplier=staff&&member.canUseWeapons!==false?1+Math.max(0,Number(staff.rating??staff.staffEffectRating)||0)/10000:1;
      const statsForAttack=worldStatPowerProfile(member);
      const statMultiplier=stat=>Math.max(.1,Number(statsForAttack.attributes.find(item=>item.stat.toLowerCase()===stat.toLowerCase())?.normalizedMultiplier)||1);
      const isDemonLord=member?.isDemonLord===true||member?.id==="player";
      const isMage=String(member.role||"").toLowerCase()==="mage";
      const activeSkills=[...(Array.isArray(member.activeSkills)?member.activeSkills:[]),...(member.startingSkill?[member.startingSkill]:[])].filter(skill=>skill&&skill.kind!=="passive");
      const physicalSkill=activeSkills.filter(skill=>["physical","ranged"].includes(String(skill.actionType||"").toLowerCase()));
      const magicSkill=activeSkills.filter(skill=>["spell","control","debuff"].includes(String(skill.actionType||"").toLowerCase()));
      const skillPhysicalMultiplier=Math.max(1,...physicalSkill.map(skill=>Number(skill.damageMultiplier)||1));
      const skillSpellBase=Math.max(0,...magicSkill.map(skill=>Number(skill.baseDamage)||0));
      const physicalAttack=(baseDamage+weaponDamage)*statMultiplier("Power")*skillPhysicalMultiplier;
      const spellBase=skillSpellBase||Math.max(0,Number(member.baseSpellDamage)||0);
      const spellAttack=spellBase*statMultiplier("Magic")*staffMultiplier;
      const attack=isDemonLord
        ?Math.max(0,physicalSkill.length?physicalAttack:0,magicSkill.length?spellAttack:0)
        :Math.max(1,isMage?Math.max(spellAttack,physicalAttack):Math.max(physicalAttack,spellAttack));
      const attackType=attack<=0?"none":magicSkill.length>0&&spellAttack>=physicalAttack?"magic":"physical";
      const defense=Math.max(0,Number(member.defense)||Number(member.armor)||Number(member.defence)||0);
      const size=Math.max(.1,Number(member.size)||Number(member.unitSize)||(count>1?Number(member.totalSize)/count:Number(member.totalSize))||1);
      const baseXP=Math.max(0,Number(member.baseXP)||0);
      const baseTypePower=Math.max(1,(10+attack*2.2+Math.sqrt(unitMaxHp)*2.1+defense*.9+Math.min(8,baseXP*.015))*clampBattle(Math.sqrt(size),.7,1.8)*count);
      const vet=veterancyScore(member);
      const veterancyEligible=vet>0;
      const veterancyMultiplier=1+Math.min(1.4,Math.log1p(vet)*.42);
      const statProfile=worldStatPowerProfile(member),statPowerMultiplier=statProfile.multiplier;
      const level=Math.max(1,Number(member.level)||Number(member.characterLevel)||1);
      const levelMultiplier=1+Math.min(.85,(level-1)*.025);
      let rankKey=String(member.overallRank||member.rank||"F").toUpperCase();
      if(["SS","SSR","S+","S-"].includes(rankKey))rankKey="S";
      const rankMultiplier=rankMultipliers[rankKey]||1;
      const defensiveEquipment={...equipment};delete defensiveEquipment.weapon;delete defensiveEquipment.staff;delete defensiveEquipment.mainHand;delete defensiveEquipment.offHand;
      const equipmentScore=equipmentValue(defensiveEquipment);
      const equipmentMultiplier=1+Math.min(.6,equipmentScore/100);
      const hpRatio=clampBattle(hp/maxHp,0,1);
      const healthMultiplier=.35+.65*hpRatio;
      const wounds=Array.isArray(member.wounds)?member.wounds:[];
      const injuries=Array.isArray(member.injuries)?member.injuries:[];
      const injuryCount=Math.max(wounds.length,injuries.length,Number(member.injuryCount)||0);
      const severity={tiny:.4,small:.75,medium:1,large:1.5,severe:2.1,critical:2.5,obliterated:3};
      const woundSeverity=wounds.reduce((sum,wound)=>sum+(severity[String(wound?.size||"").toLowerCase()]||.65),0);
      const injuryMultiplier=clampBattle(1-injuryCount*.025-woundSeverity*.025,.55,1);
      const activeCount=Math.max((member.activeSkills||[]).length,(member.unlockedActiveSkillIds||[]).length);
      const passiveCount=(member.unlockedPassiveSkillIds||[]).length;
      const ultimateCount=(member.unlockedUltimateSkillIds||[]).length;
      const skillCount=Math.max(activeCount,(member.skills||[]).length);
      const skillMultiplier=1+Math.min(.35,skillCount*.018+passiveCount*.009+ultimateCount*.045);
      const total=baseTypePower*veterancyMultiplier*statPowerMultiplier*levelMultiplier*rankMultiplier*equipmentMultiplier*healthMultiplier*injuryMultiplier*skillMultiplier;
      return {
        id:String(member.id),name:String(member.name||member.unitKey||member.id),role:getRole(member),count,
        baseTypePower:round(baseTypePower),effectiveAttackPower:round(attack),attackType,veterancyScore:round(vet),veterancyStars:vet,veterancyEligible,veterancyMultiplier:round(veterancyMultiplier),
        statPowerMultiplier:round(statPowerMultiplier),statBreakdown:statProfile.attributes,
        level,levelMultiplier:round(levelMultiplier),rank:rankKey,rankMultiplier:round(rankMultiplier),
        equipmentScore:round(equipmentScore),equipmentMultiplier:round(equipmentMultiplier),
        hpRatio:round(hpRatio),healthMultiplier:round(healthMultiplier),injuryCount,
        injuryMultiplier:round(injuryMultiplier),skillMultiplier:round(skillMultiplier),power:round(total)
      };
    }
    function round(value){return Math.round((Number(value)||0)*100)/100;}
    function sidePower(members,party,leaderId,side){
      const eligible=members.filter(member=>member&&!["dead","defeated","captured","retired","combined"].includes(String(member.status||"").toLowerCase())&&Number(member.hp??1)>0);
      const unitBreakdown=eligible.map(unitPower);
      const basePower=unitBreakdown.reduce((sum,item)=>sum+item.power,0);
      const roles=new Set(unitBreakdown.map(item=>item.role));
      const hasFront=roles.has("tank")||roles.has("melee");
      const hasBack=roles.has("ranged")||roles.has("mage")||roles.has("rogue");
      const hasSupport=roles.has("healer")||roles.has("support");
      const synergyMultiplier=1+Math.min(.15,(hasFront&&hasBack?.06:0)+(hasSupport?.05:0)+(roles.size>=4?.04:0));
      const leader=eligible.find(member=>String(member.id)===String(leaderId||""))||
        eligible.find(member=>member.isLeader===true||member.leader===true)||
        (side==="defender"&&livePlayerDungeon?clone(s.player):null);
      const leadershipValue=Number(party?.leadershipScore??leader?.leadershipScore??leader?.leadership??leader?.playstyle?.party_leadership?.leadership??50);
      const leadershipMultiplier=clampBattle(.95+leadershipValue/1000,.95,1.1);
      const moraleValue=Number(party?.morale??party?.cohesion??leader?.morale??leader?.cohesion??50);
      const moraleMultiplier=clampBattle(.9+moraleValue/500,.9,1.1);
      const demonLordLeaderBonus=isDemonLord(leader)?1.65:1;
      return {
        members:eligible,unitBreakdown,unitCount:unitBreakdown.reduce((sum,item)=>sum+item.count,0),
        basePower:round(basePower),synergyMultiplier:round(synergyMultiplier),
        leadershipValue:round(leadershipValue),leadershipMultiplier:round(leadershipMultiplier),
        moraleValue:round(moraleValue),moraleMultiplier:round(moraleMultiplier),
        leaderId:leader?.id||null,leaderName:leader?.name||null,
        demonLordLeaderBonus:round(demonLordLeaderBonus)
      };
    }
    function roundSide(side,terrainMultiplier,homeCourtMultiplier,trapMultiplier){
      side.terrainMultiplier=round(terrainMultiplier);
      side.homeCourtMultiplier=round(homeCourtMultiplier);
      side.trapMultiplier=round(trapMultiplier);
      side.totalPower=round(Math.max(.01,side.basePower*side.synergyMultiplier*side.leadershipMultiplier*side.moraleMultiplier*side.demonLordLeaderBonus*terrainMultiplier*homeCourtMultiplier*trapMultiplier));
      return side;
    }
    const attackerLeaderId=options.attackerLeaderId||options.attackerParty?.leaderId||options.operation?.leaderId||null;
    const defenderLeaderId=options.defenderLeaderId||options.defenderParty?.leaderId||targetSite?.guardianId||null;
    const attackerParty=options.attackerParty||null;
    const defenderParty=options.defenderParty||null;
    const attacker=sidePower(attackerMembers,attackerParty,attackerLeaderId,"attacker");
    const defender=sidePower(defenderMembers,defenderParty,defenderLeaderId,"defender");
    const terrain=String(options.battleTile?.terrain||options.terrain||targetSite?.terrain||"plains").toLowerCase();
    const terrainMultiplier=terrainMultipliers[terrain]||1;
    const rawAmbushSide=String(options.ambushSide||"").toLowerCase();
    const ambushSide=["attacker","defender"].includes(rawAmbushSide)?rawAmbushSide:null;
    const terrainAdvantageSide=ambushSide==="attacker"?"attacker":"defender";
    const attackerTerrain=terrainAdvantageSide==="attacker"?terrainMultiplier:1;
    const defenderTerrain=terrainAdvantageSide==="defender"?terrainMultiplier:1;
    const defenderLeader=defender.members.find(member=>String(member.id)===String(defender.leaderId||""))||null;
    const isDemonLordLair=livePlayerDungeon||targetSite?.isDemonLordLair===true||targetSite?.demonLordLair===true||
      (!!defenderLeader&&isDemonLord(defenderLeader)&&String(targetSite?.ownerDemonLordId||"")===String(defender.leaderId||""));
    const homeCourtMultiplier=isDemonLordLair&&isDemonLord(defenderLeader)?1.25:1;
    const trapRooms=livePlayerDungeon?(s.dungeon?.rooms||[]):(targetSite?.rooms||targetSite?.dungeon?.rooms||[]);
    let trapCount=trapRooms.filter(room=>room&&!room.disabled&&!room.destroyed&&
      (String(room.template||"").startsWith("trap_")||room.kind==="trap"||ROOM_CATALOG[String(room.template||"")]?.kind==="trap")).length;
    if(!livePlayerDungeon){
      trapCount=Math.max(trapCount,Math.floor(Number(targetSite?.trapCount)||0));
      if(Array.isArray(targetSite?.traps))trapCount=Math.max(trapCount,targetSite.traps.filter(trap=>trap&&trap.disabled!==true&&trap.armed!==false).length);
    }
    const trapMultiplier=1+Math.min(.35,trapCount*.05);
    delete attacker.members;delete defender.members;
    roundSide(attacker,attackerTerrain,1,1);
    roundSide(defender,defenderTerrain,homeCourtMultiplier,trapMultiplier);

    const attackerPower=Math.max(.01,attacker.totalPower),defenderPower=Math.max(.01,defender.totalPower);
    const powerLogRatio=Math.log(attackerPower/defenderPower);
    const randomA=rand(),randomB=rand();
    const variance=(randomA+randomB-1)*.75;
    const adjustedEdge=powerLogRatio+variance;
    const estimatedAttackerWinChance=1/(1+Math.exp(-2.2*powerLogRatio));
    let outcome="Draw",winner=null;
    if(adjustedEdge>=1) {outcome="Domination";winner="attacker";}
    else if(adjustedEdge>=.45) {outcome="Decisive";winner="attacker";}
    else if(adjustedEdge>=.12) {outcome="Pyrrhic Victory";winner="attacker";}
    else if(adjustedEdge<=-1) {outcome="Wipe";winner="defender";}
    else if(adjustedEdge<=-.45) {outcome="Crushing Defeat";winner="defender";}
    else if(adjustedEdge<=-.12) {outcome="Defeat";winner="defender";}

    const margin=Math.abs(adjustedEdge);
    let attackerLoss,defenderLoss;
    if(!winner){
      attackerLoss={deathRate:.08,hpLoss:.24,injuryChance:.48,wipe:false};
      defenderLoss={deathRate:.08,hpLoss:.24,injuryChance:.48,wipe:false};
    }else if(margin>=1){
      const winnerLoss={deathRate:0,hpLoss:.1,injuryChance:.28,wipe:false};
      const loserLoss={deathRate:1,hpLoss:1,injuryChance:0,wipe:true};
      attackerLoss=winner==="attacker"?winnerLoss:loserLoss;
      defenderLoss=winner==="defender"?winnerLoss:loserLoss;
    }else if(margin>=.45){
      const winnerLoss={deathRate:.025,hpLoss:.17,injuryChance:.4,wipe:false};
      const loserLoss={deathRate:.32,hpLoss:.42,injuryChance:.78,wipe:false};
      attackerLoss=winner==="attacker"?winnerLoss:loserLoss;
      defenderLoss=winner==="defender"?winnerLoss:loserLoss;
    }else{
      const winnerLoss={deathRate:.18,hpLoss:.38,injuryChance:.72,wipe:false};
      const loserLoss={deathRate:.3,hpLoss:.46,injuryChance:.82,wipe:false};
      attackerLoss=winner==="attacker"?winnerLoss:loserLoss;
      defenderLoss=winner==="defender"?winnerLoss:loserLoss;
    }
    let injurySerial=0;
    function applySideCasualties(roster,profile,sideName){
      const result={roster:[],deaths:[],deathCount:0,unitCountLost:0,injuries:0,survivors:0,casualties:[]};
      for(const source of roster){
        const member=clone(source),oldCount=countOf(member);
        const oldMax=Math.max(1,Number(member.maxHp)||Number(member.hp)||30);
        const oldHp=clampBattle(Number(member.hp??oldMax),0,oldMax);
        let deaths=0;
        if(profile.wipe)deaths=oldCount;
        else for(let unitIndex=0;unitIndex<oldCount;unitIndex++)if(rand()<profile.deathRate)deaths++;
        const remaining=Math.max(0,oldCount-deaths);
        result.deathCount+=deaths;result.unitCountLost+=deaths;
        if(deaths>0)result.casualties.push({target:{...clone(source),count:1},count:deaths});
        if(deaths>0&&remaining===0){
          member.hp=0;
          member.status=(member._raidMemberType==="unit"||member._raidMemberType==="vassal"||member.vassal===true)?"defeated":"dead";
          member.availableForAdventure=false;
          result.deaths.push(String(member.id));
        }else{
          if(Number(member.count)>1||member.count!==undefined){
            member.count=remaining;
            const perUnitMax=Math.max(1,Number(member.unitMaxHp)||oldMax/oldCount);
            member.maxHp=Math.max(1,Math.round(perUnitMax*remaining));
          }else member.maxHp=oldMax;
          const scaledHp=oldHp*(remaining/oldCount);
          const damageRatio=profile.hpLoss*(.65+rand()*.7);
          member.hp=Math.max(1,Math.min(member.maxHp,Math.round(scaledHp*(1-damageRatio))));
          const wasVassal=member._raidMemberType==="vassal"||member.vassal===true;
          member.status=wasVassal?((source.status&&source.status!=="active")?source.status:"loyal"):"active";
          member.availableForAdventure=true;
          if(rand()<profile.injuryChance){
            const injuries=Array.isArray(member.injuries)?member.injuries.slice():[];
            const wounds=Array.isArray(member.wounds)?member.wounds.slice():[];
            const injuryId="world-auto-injury-"+String(options.operation?.id||"battle")+"-"+sideName+"-"+String(member.id)+"-"+(++injurySerial);
            const severityRoll=rand();
            const size=severityRoll>.88?"large":severityRoll>.52?"medium":"small";
            const damage=Math.max(1,Math.round(oldMax*profile.hpLoss*.3));
            injuries.push({id:injuryId,description:size+" battle wound"});
            wounds.push({id:injuryId,type:"bruise",size,damage,source:"world autoresolve",turn:Number(s.meta?.turn)||1,bandaged:false});
            member.injuries=injuries;member.wounds=wounds;member.injuryCount=Math.max(Number(member.injuryCount)||0,injuries.length);
            result.injuries++;
          }
          result.survivors+=remaining;
        }
        result.roster.push(member);
      }
      return result;
    }
    const participatingDemonLordIds=new Set([...attackerMembers,...defenderMembers]
      .filter(member=>member&&(member.id==="player"||member._raidMemberType==="player"||
        member._raidMemberType==="demon_lord"||member.isDemonLord===true||isDemonLord(member)))
      .map(member=>String(member.id||"")).filter(Boolean));
    const attackerResult=applySideCasualties(attackerMembers,attackerLoss,"attacker");
    const defenderResult=applySideCasualties(defenderMembers,defenderLoss,"defender");
    function worldBattleDemonLord(member){
      return !!member&&(member.id==="player"||member._raidMemberType==="player"||isDemonLord(member));
    }
    function worldBattleVassal(member){
      return !!member&&(member._raidMemberType==="vassal"||member.vassal===true||member.isVassal===true||!!member.vassalId);
    }
    function worldBattleSurvivor(member){
      const status=String(member?.status||"").toLowerCase();
      return !!member&&!["dead","defeated","captured","retired","combined"].includes(status)&&
        Number(member.hp??1)>0&&countOf(member)>0;
    }
    function worldBattleProgressionType(member){
      if(worldBattleDemonLord(member))return "demonLord";
      if(worldBattleVassal(member))return "vassal";
      if(member?._raidMemberType==="unit"||member?.stackRootId||member?.stackGroupId)return "alliedStack";
      const explicit=String(member?.xpProgressionType||"");
      if(XP_PROGRESSION_CURVES[explicit])return explicit;
      if(member?.isNamedAdventurer===true||member?.isAdventurer===true||member?.adventurer===true||
        String(member?.unitKey||"").toLowerCase().includes("adventurer")||
        ["order","neutral"].includes(String(member?.faction||"").toLowerCase()))return "adventurer";
      return "alliedStack";
    }
    function worldBattleProgressionOwnerKey(member,type){
      if(type==="alliedStack")return "stack:"+String(member.stackRootId||member.stackGroupId||member.id);
      if(type==="vassal")return "vassal:"+String(member.vassalId||member.id||"").replace(/^vassal-unit-/,"");
      return type+":"+String(member.id||"");
    }
    function allocateWorldIntegerShares(total,recipients,weightFor){
      const shares=new Map(recipients.map(member=>[member,0]));
      const amount=Math.max(0,Math.floor(Number(total)||0));
      if(!amount||!recipients.length)return shares;
      const weighted=recipients.map((member,index)=>({
        member,index,weight:Math.max(.000001,Number(weightFor(member))||.000001)
      }));
      const weightTotal=weighted.reduce((sum,item)=>sum+item.weight,0);
      let assigned=0;
      for(const item of weighted){
        const exact=amount*item.weight/weightTotal;
        const whole=Math.floor(exact);
        item.remainder=exact-whole;
        shares.set(item.member,whole);
        assigned+=whole;
      }
      const remainderOrder=weighted.slice().sort((a,b)=>
        b.remainder-a.remainder||
        (String(a.member.id||"")<String(b.member.id||"")?-1:String(a.member.id||"")>String(b.member.id||"")?1:a.index-b.index));
      for(let index=0;index<amount-assigned;index++){
        const item=remainderOrder[index%remainderOrder.length];
        shares.set(item.member,shares.get(item.member)+1);
      }
      return shares;
    }
    function allocateWorldXPhares(total,recipients,weightFor){
      const shares=new Map(recipients.map(member=>[member,0]));
      const amount=Math.max(0,Number(total)||0);
      if(!(amount>0)||!recipients.length)return shares;
      const weights=recipients.map(member=>Math.max(.000001,Number(weightFor(member))||.000001));
      const weightTotal=weights.reduce((sum,value)=>sum+value,0);
      recipients.forEach((member,index)=>shares.set(member,amount*weights[index]/weightTotal));
      return shares;
    }
    function worldBattleOwnedKillerType(member){
      if(!member||member.isAdventurer===true||member.isNamedAdventurer===true||member.adventurer===true)return null;
      const ownerId=String(member.ownerDemonLordId||"");
      const vassal=worldBattleVassal(member);
      const unit=member._raidMemberType==="unit"||!!member.stackRootId||!!member.stackGroupId;
      if(ownerId&&(vassal||unit))return {ownerId,type:vassal?"vassal":"unit"};
      const playerOwnerId=String(s.player?.id||"player");
      const rawVassalId=member.vassalId||((member._raidMemberType==="vassal"||member.vassal===true||member.isVassal===true)?member.id:null);
      const vassalId=String(rawVassalId||"").replace(/^vassal-unit-/,"");
      if(vassalId&&(s.vassals||[]).some(vassalRecord=>String(vassalRecord.id)===vassalId))
        return {ownerId:playerOwnerId,type:"vassal"};
      const rootId=String(member.stackRootId||member.stackGroupId||member.id||"");
      const ownUnit=(s.units||[]).find(unitRecord=>!unitRecord.vassal&&(
        String(unitRecord.id)===String(member.id||"")||String(unitRecord.id)===rootId||
        String(unitRecord.stackRootId||unitRecord.stackGroupId||"")===rootId));
      return ownUnit?{ownerId:playerOwnerId,type:"unit"}:null;
    }
    function awardWorldBattleKillPool(recipientRoster,casualtyResult,recipientPower,battleContext={},participatingOwners=new Set()){
      const survivors=(recipientRoster||[]).filter(worldBattleSurvivor);
      const casualtyGroups=Array.isArray(casualtyResult?.casualties)?casualtyResult.casualties:[];
      const totalKills=casualtyGroups.reduce((sum,item)=>sum+Math.max(0,Math.floor(Number(item.count)||0)),0);
      const totalXP=casualtyGroups.reduce((sum,item)=>{
        const perKill=Math.max(0,Number(calculateKillXP({...item.target,count:1}))||0);
        return sum+perKill*Math.max(0,Math.floor(Number(item.count)||0));
      },0);
      const powers=new Map((recipientPower?.unitBreakdown||[]).map(item=>[String(item.id),Math.max(.000001,Number(item.power)||.000001)]));
      const combatPower=member=>powers.get(String(member.id))||Math.max(.000001,Number(unitPower(member).power)||.000001);
      const nonLordWeight=member=>combatPower(member)*(worldBattleVassal(member)?2:1);
      const killShares=new Map(survivors.map(member=>[member,0]));
      const xpShares=new Map(survivors.map(member=>[member,0]));
      let demonLordPassiveXP=0,passiveKillCount=0;
      const passiveAwardsByOwner=new Map();
      const resolvedOwners=new Map();
      const resolveOwner=ownerId=>{
        if(resolvedOwners.has(ownerId))return resolvedOwners.get(ownerId);
        let owner=null;
        if(String(s.player?.id||"player")===ownerId)owner=s.player;
        else if(typeof battleContext.resolveDemonLordOwner==="function")owner=battleContext.resolveDemonLordOwner(ownerId)||null;
        if(owner&&String(owner.id||"")!==ownerId)owner=null;
        const status=String(owner?.status||"active").toLowerCase();
        if(!owner||["dead","defeated","captured","retired","absorbed"].includes(status)||Number(owner.hp??1)<=0)owner=null;
        resolvedOwners.set(ownerId,owner);
        return owner;
      };
      const demonLords=survivors.filter(worldBattleDemonLord);
      const others=survivors.filter(member=>!worldBattleDemonLord(member));
      const distribute=(group,kills,xp,weightFor)=>{
        if(!group.length)return;
        const allocatedKills=allocateWorldIntegerShares(kills,group,weightFor);
        const allocatedXP=allocateWorldXPhares(xp,group,weightFor);
        for(const member of group){
          killShares.set(member,(killShares.get(member)||0)+allocatedKills.get(member));
          xpShares.set(member,(xpShares.get(member)||0)+allocatedXP.get(member));
        }
      };
      if(demonLords.length&&others.length){
        const lordKills=Math.round(totalKills*.6);
        const lordXP=totalXP*.6;
        distribute(demonLords,lordKills,lordXP,combatPower);
        distribute(others,totalKills-lordKills,totalXP-lordXP,nonLordWeight);
      }else{
        const onlySurvivors=demonLords.length?demonLords:others;
        distribute(onlySurvivors,totalKills,totalXP,demonLords.length?combatPower:nonLordWeight);
      }

      // Assign each integer kill once, preserving the defeated unit's identity for
      // Veterancy victim-type, rank, and stronger-opponent calculations.
      let casualtyIndex=0,casualtyRemaining=Math.max(0,Math.floor(Number(casualtyGroups[0]?.count)||0));
      const nextVictim=()=>{
        while(casualtyIndex<casualtyGroups.length&&casualtyRemaining<=0){
          casualtyIndex++;
          casualtyRemaining=Math.max(0,Math.floor(Number(casualtyGroups[casualtyIndex]?.count)||0));
        }
        if(casualtyIndex>=casualtyGroups.length)return null;
        casualtyRemaining--;
        return casualtyGroups[casualtyIndex].target;
      };
      for(const member of survivors){
        const credits=killShares.get(member)||0;
        const ownerType=worldBattleOwnedKillerType(member);
        const owner=ownerType&&!participatingOwners.has(ownerType.ownerId)?resolveOwner(ownerType.ownerId):null;
        const passiveShareRate=owner?demonLordTerritoryKillShareRate(s,battleContext,false,ownerType.ownerId):0;
        for(let index=0;index<credits;index++){
          const victim=nextVictim();
          if(!victim)break;
          recordVeterancyEvent(s,member,"kill",{target:victim,targetId:victim.id,label:"World autoresolve kill credit"});
          if(owner&&passiveShareRate>0){
            const prior=passiveAwardsByOwner.get(ownerType.ownerId)||{ownerId:ownerType.ownerId,ownerName:String(owner.name||"Demon Lord"),owner,xp:0,kills:0,rate:passiveShareRate};
            prior.xp+=Math.max(0,Number(calculateKillXP(victim))||0)*passiveShareRate;
            prior.kills++;
            passiveAwardsByOwner.set(ownerType.ownerId,prior);
          }
        }
      }
      for(const award of passiveAwardsByOwner.values()){
        if(!(award.xp>0))continue;
        awardDemonLordXPToOwner(s,award.owner,award.xp,
          "passive army kill share ("+(award.rate===.02?"2% in Demon Lord territory":"1% outside Demon Lord territory")+")");
        demonLordPassiveXP+=award.xp;
        passiveKillCount+=award.kills;
      }

      // Fragments of a single ordinary stack are one progression owner. Aggregate
      // their XP before invoking level-up so a split stack cannot level twice.
      const progressionGroups=new Map();
      const awards=[];
      for(const member of survivors){
        const type=worldBattleProgressionType(member);
        const xp=Math.max(0,Number(xpShares.get(member))||0);
        const kills=Math.max(0,Number(killShares.get(member))||0);
        const basePower=combatPower(member);
        const roleWeight=!worldBattleDemonLord(member)&&worldBattleVassal(member)?2:1;
        const key=worldBattleProgressionOwnerKey(member,type);
        let group=progressionGroups.get(key);
        if(!group){
          group={key,type,primary:member,members:[],xp:0,levelBefore:Math.max(1,Math.floor(Number(member.level)||1)),progressionResult:null};
          progressionGroups.set(key,group);
        }
        group.members.push(member);group.xp+=xp;
        awards.push({
          member,memberId:String(member.id||""),memberName:String(member.name||member.id||"Unit"),
          progressionOwner:key,progressionType:type,kills,xp,powerWeight:basePower,roleWeight,
          totalWeight:basePower*roleWeight
        });
      }
      for(const group of progressionGroups.values()){
        if(group.xp>0){
          group.progressionResult=grantCharacterXP(group.primary,group.xp,{
            type:group.type,stack:group.type==="alliedStack"
          });
          for(const member of group.members)copyWorldBattleProgression(member,group.primary);
        }
        for(const award of awards.filter(item=>item.progressionOwner===group.key)){
          award.levelBefore=group.levelBefore;
          award.levelAfter=Math.max(1,Math.floor(Number(group.primary.level)||1));
          award.levelsGained=group.progressionResult?.levelsGained||0;
          award.totalOwnerXP=Number(group.primary.totalXP)||0;
        }
      }
      const killsAssigned=awards.reduce((sum,item)=>sum+item.kills,0);
      const xpAssigned=awards.reduce((sum,item)=>sum+item.xp,0);
      return {
        killsAvailable:totalKills,killsAssigned,unassignedKills:Math.max(0,totalKills-killsAssigned),
        xpAvailable:totalXP,xpAssigned,unassignedXP:Math.max(0,totalXP-xpAssigned),
        demonLordPassiveXP:Math.round(demonLordPassiveXP*100)/100,
        demonLordPassiveKillCount:passiveKillCount,
        demonLordPassiveRate:passiveAwardsByOwner.get(String(s.player?.id||"player"))?.rate||
          (passiveAwardsByOwner.size===1?[...passiveAwardsByOwner.values()][0].rate:0),
        demonLordPassiveAwards:[...passiveAwardsByOwner.values()].map(award=>({
          ownerId:award.ownerId,ownerName:award.ownerName,xp:Math.round(award.xp*100)/100,
          kills:award.kills,rate:award.rate
        })),
        recipients:awards.map(item=>({
          memberId:item.memberId,name:item.memberName,progressionType:item.progressionType,
          progressionOwner:item.progressionOwner,kills:item.kills,xp:Math.round(item.xp*100)/100,
          powerWeight:Math.round(item.powerWeight*100)/100,roleWeight:item.roleWeight,
          totalWeight:Math.round(item.totalWeight*100)/100,
          levelBefore:item.levelBefore,levelAfter:item.levelAfter,levelsGained:item.levelsGained,
          totalOwnerXP:Math.round(item.totalOwnerXP*100)/100
        }))
      };
    }
    const attackerProgressionAwards=awardWorldBattleKillPool(attackerResult.roster,defenderResult,attacker,options,participatingDemonLordIds);
    const defenderProgressionAwards=awardWorldBattleKillPool(defenderResult.roster,attackerResult,defender,options,participatingDemonLordIds);
    for(const member of attackerResult.roster)recordVeterancyEvent(s,member,"battle",{won:winner==="attacker",survived:!["dead","defeated"].includes(String(member.status||"").toLowerCase()),label:"World autoresolved battle"});
    for(const member of defenderResult.roster)recordVeterancyEvent(s,member,"battle",{won:winner==="defender",survived:!["dead","defeated"].includes(String(member.status||"").toLowerCase()),label:"World autoresolved battle"});
    if(winner==="attacker")for(const member of attackerResult.roster)if(!["dead","defeated"].includes(String(member.status||"").toLowerCase()))recordVeterancyEvent(s,member,"objective",{label:"World raid objective completed"});
    if(winner==="defender")for(const member of defenderResult.roster)if(!["dead","defeated"].includes(String(member.status||"").toLowerCase()))recordVeterancyEvent(s,member,"objective",{label:"Defended territory or party"});
    function copyCombatCondition(target,source,includeStatus=true){
      if(!target||!source)return;
      for(const key of ["hp","maxHp","count","unitMaxHp","injuries","wounds","injuryCount","availableForAdventure","veterancy","veterancyLevel","veterancyStars","veterancyXP","veterancySP","veterancyRank","veterancyTitle","veterancyBadge","veterancyRecord","veterancyPersonality","veterancySkillState","veterancyPerks","veterancyModifiers","veterancyBaseName","displayName","classPersonality","playstyle"]){
        if(source[key]!==undefined)target[key]=clone(source[key]);
      }
      copyWorldBattleProgression(target,source);
      if(includeStatus&&source.status!==undefined)target.status=source.status;
      if(["dead","defeated"].includes(String(source.status||"").toLowerCase())&&Number(source.hp)<=0){clearVeterancyOnDeath(target);clearVeterancyOnDeath(source);}
    }
    const registry=s.world?.order?.namedAdventurers;
    const persistentDeaths=[];
    function persistRoster(roster){
      for(const member of roster){
        const id=String(member.id||"");
        if(!id)continue;
        if(member._raidMemberType==="player"||id==="player"){
          copyCombatCondition(s.player,member);
          if(member.status==="dead"||member.status==="defeated"){s.player.status="dead";s.player.hp=0;}
          continue;
        }
        const isVassal=member._raidMemberType==="vassal"||member.vassal===true;
        if(isVassal){
          const vassalId=String(member.vassalId||id);
          const vassal=(s.vassals||[]).find(item=>String(item.id)===vassalId);
          if(vassal){
            copyCombatCondition(vassal,member,member.status!=="dead"&&member.status!=="defeated");
            if(member.status==="dead"||member.status==="defeated"){vassal.status="dead";vassal.hp=0;}
          }
        }
        const unit=(s.units||[]).find(item=>String(item.id)===id||String(item.vassalId||"")===id);
        if(unit)copyCombatCondition(unit,member);
        const character=registry?.adventurers?.[id]||registry?.governmentHeads?.[id];
        if(character){
          copyCombatCondition(character,member,member.status!=="dead"&&member.status!=="defeated");
          if(member.status==="dead"||member.status==="defeated")persistentDeaths.push(id);
          else {character.status="active";character.availableForAdventure=true;}
        }
      }
    }
    persistRoster(attackerResult.roster);
    persistRoster(defenderResult.roster);
    function mirrorWorldStackProgression(rosters){
      const roots=new Map();
      for(const member of rosters){
        if(worldBattleProgressionType(member)!=="alliedStack")continue;
        const rootId=String(member.stackRootId||member.stackGroupId||member.id||"");
        if(rootId&&!roots.has(rootId))roots.set(rootId,member);
      }
      for(const [rootId,member] of roots){
        const root=(s.units||[]).find(unit=>!unit.vassal&&String(unit.id)===rootId);
        const source=root||member;
        if(root&&root!==member)copyWorldBattleProgression(root,member);
        for(const fragment of s.units||[]){
          const fragmentRoot=String(fragment.stackRootId||fragment.stackGroupId||fragment.id||"");
          if(!fragment.vassal&&fragmentRoot===rootId)copyWorldBattleProgression(fragment,source);
        }
      }
    }
    mirrorWorldStackProgression(attackerResult.roster);
    mirrorWorldStackProgression(defenderResult.roster);
    const uniqueDeaths=[...new Set(persistentDeaths)];
    if(uniqueDeaths.length)recordAdventurerDeaths(s,uniqueDeaths,{dungeonId:targetSite?.id||"world-expedition-battle",witnessedByPartyMembers:true});
    if(s.player?.status==="dead"){
      s.gameOver={reason:"The Demon Lord was killed during an autoresolved world battle.",day:s.meta?.day||1,turn:s.meta?.turn||1};
    }

    const attackerOutcome=winner==="attacker"?outcome:winner==="defender"?(outcome==="Wipe"?"Wipe":outcome):"Draw";
    let defenderOutcome="Draw";
    if(winner==="attacker")defenderOutcome=margin>=1?"Wipe":margin>=.45?"Crushing Defeat":"Defeat";
    else if(winner==="defender")defenderOutcome=margin>=1?"Domination":margin>=.45?"Decisive":"Pyrrhic Victory";
    const battleRoles={
      attacker:ambushSide==="attacker"?"defender":ambushSide==="defender"?"attacker":"attacker",
      defender:ambushSide==="attacker"?"attacker":ambushSide==="defender"?"defender":"defender",
      ambushSide:ambushSide||null,terrainAdvantageSide
    };
    const report={
      type:"world_autoresolve",method:"power_roll",mission,success:winner==="attacker",winner,
      outcome,attackerOutcome,defenderOutcome,battleRoles,
      targetName:targetSite?.name||options.targetName||"World Defenders",targetRank:rank,
      battleTileId:options.battleTile?.id||options.battleTileId||targetSite?.tileId||null,
      terrain,terrainAdvantageSide,trapCount,homeCourtApplied:homeCourtMultiplier>1,
      turns:0,turnLimit:0,timedOut:false,
      attackerCount:attacker.unitCount,defenderCount:defender.unitCount,
      attackerDeaths:attackerResult.deathCount,defenderDeaths:defenderResult.deathCount,
      attackerInjuries:attackerResult.injuries,defenderInjuries:defenderResult.injuries,
      attackerPower,defenderPower,powerDifference:round(attackerPower-defenderPower),
      powerRatio:round(attackerPower/defenderPower),powerLogRatio:round(powerLogRatio),
      estimatedAttackerWinChance:round(estimatedAttackerWinChance*100),
      roll:{randomA:round(randomA),randomB:round(randomB),variance:round(variance),powerEdge:round(powerLogRatio),adjustedEdge:round(adjustedEdge)},
      powerBreakdown:{attacker,defender},
      territoryOwnerDemonLordId:String(options.targetSite?.ownerDemonLordId||options.territoryOwnerDemonLordId||""),
      progressionAwards:{attacker:attackerProgressionAwards,defender:defenderProgressionAwards},
      objectiveProgress:{roomsVisited:0,discoveries:0,enemyKills:0,lootCollected:[],questCompleted:false,rescueCompleted:false},
      wipedSide:attackerLoss.wipe?"attacker":defenderLoss.wipe?"defender":null,
      log:[
        "Attacker power "+round(attackerPower)+" vs defender power "+round(defenderPower)+".",
        "Terrain: "+terrain+"; terrain advantage: "+terrainAdvantageSide+".",
        trapCount?("Defender lair traps contributed a "+Math.round((trapMultiplier-1)*100)+"% power bonus."): "No defending traps were counted.",
        "Outcome: "+outcome+"."
      ]
    };
    const attackerDeaths=attackerResult.roster.filter(member=>["dead","defeated"].includes(String(member.status||"").toLowerCase())).map(member=>String(member.id));
    const defenderDeaths=defenderResult.roster.filter(member=>["dead","defeated"].includes(String(member.status||"").toLowerCase())).map(member=>String(member.id));
    return {
      success:winner==="attacker",outcome,day:Math.max(1,Number(s.meta?.day)||1),
      positionTileId:options.destinationTileId||options.battleTileId||targetSite?.tileId||null,
      combatRecordsApplied:false,battleReport:report,
      attackerRoster:attackerResult.roster,defenderRoster:defenderResult.roster,
      attackerDeaths,defenderDeaths,attackerEscaped:[],attackerCaptured:[]
    };
  }
  function save(s) {
    assertState(s);
    const allowed=["schemaVersion","meta","player","dungeon","units","vassals","inventory","prisoners","dmRequests","events","world","relationships","combat","gameOver","vassalChallenge","pendingUrbanAssaultSettlement"];
    const out={format:"three-factions-dungeon-state",formatVersion:2,state:{}};
    for(const key of allowed)if(s[key]!==undefined)out.state[key]=clone(s[key]);
    // Unit identity and progression persist; their balance and presentation values
    // are deliberately rehydrated from the current unit catalog on load.
    const definitionFields=["name","rank","role","icon","damage","size","elementalAffinity","unitMaxHp","totalSize","maxStack","poise","battlePoints","actionPoints"];
    for(const unit of out.state.units||[])for(const key of definitionFields)delete unit[key];
    return JSON.stringify(out);
  }
  function load(raw) {const parsed=typeof raw==="string"?JSON.parse(raw):clone(raw);const s=parsed?.format==="three-factions-dungeon-state"&&parsed.state?clone(parsed.state):parsed;s.player.raceChosen=s.player.raceChosen===true||String(s.player.race||"").toLowerCase()!=="demon lord";applyDemonLordCreatureDefinition(s.player);ensureXPProgression(s.player,"demonLord");if(s.world?.isRivalDemonLordSimulation===true)for(const unit of s.units||[])if(!unit.vassal)deferRivalUnitRaidProfile(unit);for(const character of s.units||[])grantCharacterXP(character,0,{type:xpProgressionType(character)});for(const character of s.vassals||[])grantCharacterXP(character,0,{type:"vassal"});for(const character of s.combat?.enemies||[])grantCharacterXP(character,0,{type:"adventurer"});s.inventory=s.inventory||{items:[],materials:{},gold:0};s.inventory.offerPool=Array.isArray(s.inventory.offerPool)?s.inventory.offerPool:[];const refreshItemDefinition=item=>{if(!item||typeof item!=="object")return item;const id=item.catalogId||item.key||item.id,definition=id&&window.GameItemCatalog?.get?.(id);if(!definition)return item;const instanceFields=["instanceId","durability","maxDurability","upgrades","enchantments","sockets","customName","quantity","count","stackCount","bound","craftedAt","ownerId"];const instance={};for(const key of instanceFields)if(item[key]!==undefined)instance[key]=clone(item[key]);return {...definition,...instance,catalogId:definition.id};};s.inventory.items=(s.inventory.items||[]).map(refreshItemDefinition);for(const owner of [s.player,...(s.units||[]),...(s.vassals||[]),...(s.combat?.enemies||[])])if(owner?.equipment&&typeof owner.equipment==="object"){for(const [slot,item] of Object.entries(owner.equipment))if(item)owner.equipment[slot]=refreshItemDefinition(item);}if(s.inventory.materials)delete s.inventory.materials.essence;s.inventory.gold=Math.max(0,Number.isFinite(s.inventory.gold)?s.inventory.gold:0,Number(s.inventory.zenny)||0);s.inventory.silver=Number.isFinite(s.inventory.silver)?Math.max(0,s.inventory.silver):0;s.inventory.copper=Number.isFinite(s.inventory.copper)?Math.max(0,s.inventory.copper):0;delete s.inventory.zenny;s.dungeon.lights=Array.isArray(s.dungeon.lights)?s.dungeon.lights:[];for(const f of s.dungeon.floors||[]){f.lightLevel=Number.isInteger(f.lightLevel)?clamp(f.lightLevel,0,7):5;f.lightingConfigured=!!f.lightingConfigured;}s.player.elementalAffinity=ELEMENTS.includes(s.player.elementalAffinity)?s.player.elementalAffinity:(RACE_ELEMENTAL_AFFINITIES[String(s.player.race||"").toLowerCase().replace(/[ -]/g,"_")]||"dark");s.player.size=clamp(Number(s.player.size)||1,SIZE_RULES.min,SIZE_RULES.max);s.player.battlePoints=battlePointsForSize(s.player.size);delete s.player.actionPoints;s.player.attackElement=s.player.attackElement||null;s.player.elementalAttacks=Array.isArray(s.player.elementalAttacks)?s.player.elementalAttacks:[];for(const r of s.dungeon.rooms||[]){if(r.template==="corridor")r.template="corridor_horizontal";const def=ROOM_CATALOG[r.template];if(def){r.name=def.name;r.dp=def.dp;r.apCost=def.ap;r.blocking=!!def.blocking;r.hostile=!!def.hostile;if(def.orientation)r.orientation=def.orientation;else delete r.orientation;}}for(const c of s.dungeon.conditions||[]){const def=CONDITION_CATALOG[c.key];if(def){c.name=def.name;c.description=def.description;c.dp=def.dp;c.apCost=def.ap;}}for(const [index,e] of (s.combat?.enemies||[]).entries()){ensureCharacterStats(e);e.level=Math.min(100,Math.max(1,Math.floor(Number(e.level)||1)));recordEvolutionMilestones(e);e.elementalAffinity=ELEMENTS.includes(e.elementalAffinity)?e.elementalAffinity:ELEMENTS[index%ELEMENTS.length];e.size=1;e.totalSize=1;e.maxStack=5;e.poise=10;delete e.battlePoints;delete e.actionPoints;delete e.turnAP;e.attackElement=e.isAdventurer?null:(e.attackElement||e.elementalAffinity||null);e.elementalAttacks=Array.isArray(e.elementalAttacks)?e.elementalAttacks:[];if(s.combat?.partyState){e.behaviors=Array.isArray(e.behaviors)?e.behaviors:[];if(!e.isAdventurer)e.personality=e.personality||"brave";}if(e.status==="downed"){e.downedAtTurn=Number.isFinite(e.downedAtTurn)?e.downedAtTurn:s.combat.turn-1;e.icon="✚";}if(e.status==="defeated")e.icon="💀";initializeStamina(e);initializeMana(e);updatePainState(e);if(e.isAdventurer||e.isNamedAdventurer)applyVeterancyState(e);}s.player.baseMaxHp=Number(s.player.baseMaxHp)||100;s.player.wounds=Array.isArray(s.player.wounds)?s.player.wounds:[];initializeBodyParts(s.player);updatePainState(s.player);s.player.maxHp=Math.max(1,Math.floor(s.player.baseMaxHp*(1-woundTotals(s.player).healthPct)));s.player.hp=Math.min(Number(s.player.hp)||s.player.maxHp,s.player.maxHp);initializeStamina(s.player);initializeMana(s.player);if(s.combat?.active&&!s.combat.coreUnit){const f=s.dungeon.floors.find(x=>x.id===s.combat.floorId)||s.dungeon.floors[0];s.combat.coreUnit={id:"dungeon-core",name:"Dungeon Core",size:10,battlePoints:battlePointsForSize(10),hp:1,maxHp:1,status:"active",position:{...(f.core||s.dungeon.core)}};}else if(s.combat?.coreUnit){s.combat.coreUnit.size=Number(s.combat.coreUnit.size)||10;s.combat.coreUnit.battlePoints=battlePointsForSize(s.combat.coreUnit.size);delete s.combat.coreUnit.actionPoints;}for(const u of s.units||[]){if(u.vassal)u.battlePoints=battlePointsForSize(u.size||1);if(!u.vassal){const initialDef=UNIT_CATALOG[u.unitKey];u.level=Math.min(100,Math.max(1,Math.floor(Number(u.level)||1)));if(initialDef&&Number.isInteger(initialDef.evolution)){ensureCreatureEvolutionState(u,initialDef);ensureCharacterStats(u);recordEvolutionMilestones(u);if(u.status!=="defeated"&&u.status!=="dead")advanceCreatureEvolution(u);}else{ensureCharacterStats(u);recordEvolutionMilestones(u);}}const def=UNIT_CATALOG[u.unitKey];if(!u.vassal){u.stackRootId=u.stackRootId||u.id;u.stackGroupId=u.stackGroupId||u.stackRootId;u.stackTrust=clamp(Number(u.stackTrust??getRelationship(s,u.id,"player").trust),0,100);u.stackOrders=u.stackOrders||u.orders||"guard";u.stackGoal=u.stackGoal??u.goal??null;u.orders=u.stackOrders;}if(def){u.name=def.name;u.species=u.species||u.race||def.species||u.unitKey;u.race=def.race||def.raceFamily||u.race||null;u.raceFamily=def.raceFamily||def.race||u.raceFamily||null;u.rank=Number.isInteger(def.evolution)?calculateCharacterOverallRank(u):def.rank;u.overallRank=u.rank;u.baseXP=Number(def.baseXP)||u.baseXP||10;u.role=def.role;u.icon=def.icon||"◆";if(def.creatureSkillPools&&!u.deferRaidProfile){ensureCreatureSkillState(u,def);if(def.personality==="uncaring"){u.personality="uncaring";u.playstyle=clone(def.playstyle||u.playstyle||{});}}u.damage=def.damage;u.size=def.size;u.baseStats=clone(def.baseStats||u.baseStats||{});if(def.isHumanoid!==undefined)u.isHumanoid=def.isHumanoid===true;if(def.canUseWeapons!==undefined)u.canUseWeapons=def.canUseWeapons===true;rebaseCreatureStackHealth(u,def);u.elementalAffinity=def.elementalAffinity||"earth";}u.size=clamp(Number(u.size)||Number(def?.size)||1,SIZE_RULES.min,SIZE_RULES.max);u.totalSize=stackSizeFor(u);u.maxStack=maxStackForSize(u.size);u.poise=u.totalSize*10;delete u.actionPoints;delete u.turnAP;u.elementalAffinity=ELEMENTS.includes(u.elementalAffinity)?u.elementalAffinity:(def?.elementalAffinity||"earth");u.attackElement=def?.attackElement||u.elementalAffinity||null;u.elementalAttacks=Array.isArray(u.elementalAttacks)?u.elementalAttacks:[];if(u.status==="active")normalizeUnitStack(u);initializeStamina(u);initializeMana(u);updatePainState(u);if(!u.vassal&&u.deferRaidProfile!==true)applyVeterancyState(u);}for(const v of s.vassals||[]){v.isVassal=true;if(v.veterancyRecord)applyVeterancyState(v);ensureCharacterStats(v);recordEvolutionMilestones(v);const stats=vassalCombatStats(v),oldMax=Math.max(1,Number(v.maxHp)||Number(v.hp)||stats.hp),ratio=clamp((Number(v.hp)||0)/oldMax,0,1);v.maxHp=stats.hp;v.hp=Math.min(stats.hp,stats.hp*ratio);v.damage=stats.damage;v.speed=stats.speed;const proxy=s.units.find(u=>u.vassalId===v.id);if(proxy){const proxyMax=Math.max(1,Number(proxy.maxHp)||stats.hp),proxyRatio=clamp((Number(proxy.hp)||0)/proxyMax,0,1);proxy.name=v.name;proxy.isVassal=true;proxy.veterancyRecord=v.veterancyRecord?clone(v.veterancyRecord):undefined;proxy.veterancyStars=v.veterancyStars;proxy.veterancyLevel=v.veterancyLevel;proxy.veterancyXP=v.veterancyXP;proxy.veterancySP=v.veterancySP;proxy.veterancySkillState=v.veterancySkillState?clone(v.veterancySkillState):undefined;proxy.rank=stats.rank;proxy.level=stats.level;proxy.sp=v.sp;proxy.statRanks=clone(v.statRanks);proxy.statInvestment=clone(v.statInvestment);proxy.statProgress=clone(v.statProgress);proxy.evolution=clone(v.evolution);proxy.role=stats.role;proxy.className=stats.role;proxy.size=stats.size;proxy.totalSize=stats.size;proxy.maxStack=1;proxy.poise=stats.size*10;delete proxy.actionPoints;delete proxy.turnAP;proxy.maxHp=stats.hp;proxy.hp=Math.min(stats.hp,stats.hp*proxyRatio);proxy.damage=stats.damage;proxy.speed=stats.speed;proxy.baseSpeed=stats.speed;proxy.range=stats.range;proxy.elementalAffinity=RACE_ELEMENTAL_AFFINITIES[String(v.race||"").toLowerCase().replace(/[ -]/g,"_")]||"dark";}initializeStamina(v);initializeMana(v);updatePainState(v);}for(const v of s.vassals||[]){const proxy=s.units.find(u=>u.vassalId===v.id);if(proxy?.stackUnitId){v.stackUnitId=proxy.stackUnitId;v.stackGroupId=proxy.stackGroupId||v.stackGroupId||null;v.leadsStack=!!(proxy.stackLeader||v.leadsStack);const stack=s.units.find(u=>!u.vassal&&u.id===v.stackUnitId)||s.units.find(u=>!u.vassal&&(u.stackGroupId||u.id)===v.stackGroupId);if(stack){stack.vassalIds=Array.isArray(stack.vassalIds)?stack.vassalIds:[];if(!stack.vassalIds.includes(v.id))stack.vassalIds.push(v.id);proxy.orders=stack.stackOrders||stack.orders||v.orders||"guard";v.orders=proxy.orders;}}else{v.stackUnitId=null;v.stackGroupId=null;v.leadsStack=false;}}if(!s.dungeon.rooms.some(r=>r.template==="throne_room")){const f=s.dungeon.floors.find(v=>v.id==="floor-1")||s.dungeon.floors[0],core=f.core||{x:9,y:9},candidates=[{x:core.x-1,y:core.y},{x:core.x,y:core.y-1},{x:core.x+1,y:core.y},{x:core.x,y:core.y+1}],spot=candidates.find(p=>p.x>=0&&p.y>=0&&p.x<f.width&&p.y<f.height&&!(p.x===f.entrance.x&&p.y===f.entrance.y)&&!s.dungeon.rooms.some(r=>r.floorId===f.id&&r.x===p.x&&r.y===p.y));if(spot){const id="throne-room-migrated";s.dungeon.rooms.push({id,floorId:f.id,template:"throne_room",name:"Throne Room",x:spot.x,y:spot.y,dp:0,apCost:0,blocking:false,hostile:false});const cell=cellAt(f,spot.x,spot.y);if(cell){cell.type="throne_room";cell.room=id;}}}
    ensureOrderSystems(s);ensureRelationships(s);ensureDemonLordRaceProgress(s.player);refreshDemonLordCurrentLight(s);refreshDemonLordDerivedResources(s.player,{preserveRatio:true});assertState(s);return s;}

  window.GameEngine = Object.freeze({
XP_PROGRESSION_CURVES,xpThresholdForLevel,calculateKillXP,DEMON_LORD_KILL_BASE_XP,ensureXPProgression,grantCharacterXP,awardCombatKillXP,copyWorldBattleProgression,VETERANCY_SP_PER_STAR,VETERANCY_XP_THRESHOLDS,VETERANCY_CONTRIBUTION_XP,ensureVeterancyRecord,applyCreatureVeterancySkillReplacements,clearVeterancyOnDeath,investVeterancyStat,autoInvestVeterancySP,recordVeterancyEvent,recordVeterancyContribution,commitVeterancyBehavior,veterancyTierStatus,getVeterancySummary,refreshRivalDemonLordUnitVeterancy,veterancyNextRankRequirements,diplomacyDeceptionChance,normalizePlaystyle,resourceConservationScore,attachClassPlaystyles,defensiveWeaponProfile,blockResolutionForScore,resolveDefensiveReaction,combatThreatScore,recordCombatThreat,combatActionThreat,combatInitialThreat,seedCombatThreatLedgers,combatDangerAssessment,recordCombatDangerObservation,applyCombatTaunt,combatTauntTargetId,recordCombatActionWitnessThreat,combatHealerPriorityScore,chooseCombatHealerTarget,refreshRaidPartyDuties,assignRaidSquadOrders,createRaidPartyAmbushPlan,updateRaidPartyAmbushReadiness,activateRaidPartyAmbush,raidRoutDisposition,raidRoutShoveChance,assignRaidRoutBehaviors,resolveRaidRoutBetrayal,beginRaidPartyRetreat,ensureRaidPartyRegroupState,raidPartyDoctrine,raidObjectiveProfile,raidOrderFollowChance,applyRaidLeaderOrders,raidPartyEngagementCheck,    initializeInvaderTestProgression,
    maxStackForSize,battlePointsForSize,createInitialState,assertState,addEvent,debugSetPlayerLevel,debugSetInfiniteAP,debugRevealAllWorldIntel,debugWipePlayerIntel,initializeAdventurerWorld,initializeDiplomacy,createDemonLordLeadershipProfile,ensureDiplomacy,getDiplomacyRelation,adjustDiplomacyFear,diplomacyOfferChance,applyDiplomacyAction,processDiplomacyTurn,DIPLOMACY_FEAR_TIERS,DIPLOMACY_TREATIES,INTELLIGENCE_MARKET_PRICING,getAdventurerCountry,getAdventurerParties,getAdventurer,partyOverallRank,adventurerRenownTitle,recordAdventurerDeath,recordAdventurerDeaths,resolveForcedPartyDeparture,recordAdventurerRaidResult,activateGovernmentHeadsAtYearTwo,spendAP,ensureCharacterStats,characterStatRank,combatStatRank,calculateCharacterOverallRank,syncCharacterOverallRank,investCharacterStat,autoInvestCharacterSP,ensureDemonLordStatInvestment,demonLordStatInvestment,investDemonLordStat,levelUpCharacter,recordEvolutionMilestones,CHARACTER_STAT_NAMES,CHARACTER_STAT_RANKS,CHARACTER_STAT_ADVANCE_COST,rollDungeonChestLoot,resolveDialogueProposal,rankUpStat,addXP,checkLevelRequirements,levelUp,combatAttributes,speedCategory,movementProfile,combatHitChance,resolveCombatAttackCheck,createWeapon,createStaff,createArmor,equipGear,getCatalogItem:(id)=>window.GameItemCatalog.get(id),listCatalogItems:(filters)=>window.GameItemCatalog.list(filters),registerCatalogItem:(item,options)=>window.GameItemCatalog.register(item,options),createCatalogItem:(id)=>window.GameItemCatalog.createInstance(id),weaponEffectiveRating,weaponDamageMultiplier,weaponFlatDamage,staffRatingFor,staffEffectMultiplierFor,physicalAttackPower,spellAttackPower,skillEffectDuration,unitCanUseWeapons,preferredWeaponTypesForUnit,assignPreferredWeaponLoadout,blockRatingFor,blockScoreBase,expectedBlockDamageMultiplier,armorSlotForPart,armorRatingForPart,resolveArmorDamage,resolveHumanDamage,attackRatingFor,maxStaminaFor,effectiveMaxStamina,useStaminaPotion,maxManaFor,effectiveMaxMana,initializeMana,restoreMana,drainMana,regenerateMana,manaCostForSpell,useManaPotion,transferMana,castStaminaHeal,rest,fleeRestAmbush,
    placeRoom,moveDungeonRoom,moveDungeonMarker,breakPrisonerWill,interrogatePrisoner,voluntaryReleasePrisoner,executePrisoner,requestPrisonerRansom,acceptPrisonerRansom,rejectPrisonerRansom,counterPrisonerRansom,canNegotiatePrisonerRansom,getMissingAdventurerIntelTargets,ensurePrisonerSystems,prisonCellOccupancy,placeUnitOnTile,moveUnitOnMap,moveUnitPartyOnMap,disarmTrap,trapDetectionChance,trapDetectionBonus,ensurePlayerTrapKnowledge,detectAdjacentDungeonTraps,triggerDungeonTrap,convertDungeonTrapToCorridor,processCombatTrapAwareness,configureFloorLighting,placeLightSource,placeCandle,placeTorch,removeCandle,lightLevelAt,ambientLightAt,visibilityRangeAt,healPlayerFull,applyWound,healWounds,restHealWounds,bandageWounds,healWoundWithHealer,useHealingPotionOnWound,woundTotals,initializeBodyParts,localizedInjuryEffects,updatePainState,splitUnitStack,splitUnitStackToTile,combineUnitStacks,suggestConditionToDM,demonLordIsInCombat,combatMovePlayer,combatSupport,combatExecute,combatCapture,removeRoom,addFloor,addCondition,removeCondition,summonUnit,setUnitOrder,setCombatStealth,stealthTierName,stealthEffectiveTier,stealthCanDetect,stealthDetectionChance,stealthTargetHidden,craftItem,
    createPlayerTerritoryGroup,stationPlayerTerritoryOverseer,processPlayerTerritoryGroups,startUrbanAssault,
    evaluateOrderRaidTravel,worldSquareDistance,evaluateOrderRaidQuota,evaluateOrderRaidSelection,orderRaidRoster,ORDER_RAID_QUOTA,ORDER_RAID_RANK_POINTS,ensureOrderSystems,configureOrderSystems,orderCountriesFriendly,recordOrderThreat,reduceOrderThreat,tickOrderIntelligence,setOrderCountryRelationship,setForeignAdventurerPermission,canAdventurersEnterCountry,setCountryAdventurerPool,setDungeonOrderIntelligence,ensureIntelligenceSystems,getIntelligenceDashboard,getOrderIntelligenceDashboard,demonLordKnowledgeCodex,getAdventurerKnowledge,buyTravelRations,startDemonLordIntelOperation,intelligenceKnowledgeOutcome,demonLordIntelTargetKnowledgeIndex,startAdventurerIntelOperation,startGuildGuestExplore,startOrderExplorationRaid,startGuildGuestExplorationRaid,registerIntelligenceGuild,addHiddenWorldEventSignal,shareDemonLordKnowledge,recordDungeonExplorationIntel,recordCombatKnowledgeDiscoveries,isOrderRaidingAllowed,tickIntelOperations,recordVengeanceLoss,withdrawVengeanceCountry,evaluateVengeanceSustainability,setVengeanceReinforcementDelay,endOrderVengeance,orderSnipeRoster,createVassal,makeSlimeVassal,makeUnitVassal,completeVassalRecruitment,vassalRecruitmentStatus,vassalCapacityForLevel,startVassalChallenge,getVassalChallengePrompt,advanceVassalChallenge,cancelVassalChallenge,resumeVassalChallenge,bloodChaliceCount,syncVassalApCapacity,releaseVassal,deployVassal,vassalCombatStats,createRivalDemonLordState,activateRivalAssignedDemonLordRace,prepareRivalDemonLordSimulationState,advanceRivalDemonLordUnitEvolutions,hydrateRivalDemonLordRaidProfiles,getRivalDemonLordAvailableActions,executeRivalDemonLordAction,getDemonLordRaceEligibility,demonLordStatRank,effectiveDemonLordStatRank,demonLordStatRankMultiplier,ensureDemonLordRaceProgress,updateVampiricDarknessProgress,recordDemonLordPersonalAdventurerKill,executeAlly,changeDemonLordRace,startCombat,setInvaderObjective,getInvaderPartyStatus,combatAttack,combatSummon,combatUseItem,combatRetreat,nextBattleTurn,endBattle,endTurn,resolveWorldRaidBattle,save,load,setUnitFormation,setUnitDefensiveRole,
    applyStatusEffect,removeStatusEffect,tickStatusEffects,statusEffectTier,processStatusTurn,ensureRelationships,ensureDisloyaltyProfile,disloyaltyChance,recordBetrayal,recordAbandonment,recordBrokenPromise,recordLootTheft,demonLordOfferAcceptanceChance,getRelationship,adjustRelationship,relationshipTier,recordCharacterRallied,recordCharacterRevived,recordCharacterSavedFromCapture,recordSuccessfulRaid,bondExperienceMultiplier,bondAdjustedExperience,RELATIONSHIP_TIERS,STATUS_SCALING_TIERS,ATTACK_EFFECT_CATALOG,catalogs:{items:window.GameItemCatalog,stats:STAT_NAMES,ranks:DL_RANKS,lightLevels:LIGHT_NAMES.map((name,level)=>({level,name})),units:UNIT_CATALOG,characterTemplates:BASE_CHARACTER_CATALOG,rooms:ROOM_CATALOG,dungeonTilesetCatalog:DUNGEON_TILESET_CATALOG,dungeonTilesetIds:DUNGEON_TILESET_IDS,dungeonTilesetOptions:DUNGEON_TILESET_OPTIONS,getDungeonTileset,recipes:RECIPES,conditions:CONDITION_CATALOG,statusEffects:STATUS_EFFECT_CATALOG,attackEffects:ATTACK_EFFECT_CATALOG,invaderObjectives:INVADER_OBJECTIVES,humanBehaviors:{frontline:"Frontline",midline:"Midline",backline:"Backline",flanker:"Flanker",head_on:"Head on",backstab:"Backstab",offensive:"Offensive",defensive:"Defensive",support:"Support",balanced:"Balanced fighter",power:"Power fighter",dexterity:"Dexterity fighter",magic:"Magic fighter",buffer:"Buffer",debuffer:"Debuffer",control:"Control",healer:"Healer",guardian:"Guardian"},personalities:["brave","cowardly","greedy","simple","smart","dumb","graceful","clumsy","loyal","bloodthirsty","cautious","protective","proud","curious"],elements:ELEMENTS,elementalData:ELEMENTAL_DATA,raceElementalAffinities:RACE_ELEMENTAL_AFFINITIES,sizeRules:SIZE_RULES,maxStackForSize}
  });
})();