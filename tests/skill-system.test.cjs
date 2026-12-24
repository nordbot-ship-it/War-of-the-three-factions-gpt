const fs=require("node:fs");
const vm=require("node:vm");
const assert=require("node:assert/strict");
const window={};
vm.runInNewContext(fs.readFileSync(require.resolve("../skill-system.js"),"utf8"),{window,Math,JSON,Object,Array,String,Number,Error});
const S=window.GameSkillSystem;
const classes=[
 {id:"warrior",name:"Warrior",rank:"C",category:"Physical Fighter"},
 {id:"tank",name:"Tank",rank:"C",category:"Tank"},
 {id:"spellblade",name:"Spellblade",rank:"A",category:"Mage"},
 {id:"worldbreaker",name:"Worldbreaker",rank:"S",category:"Mage"},
 {id:"ranger",name:"Ranger",rank:"D",category:"Ranged Fighter"},
 {id:"healer",name:"Healer",rank:"B",category:"Healer"},
 {id:"support",name:"Support",rank:"C",category:"Support"}
];
const cat=S.build({classes});
assert.equal(Object.keys(cat.classes).length,7);
for(const roster of Object.values(cat.classes)){assert.equal(roster.active.length,10);assert.equal(roster.passive.length,10);}
for(const category of S.CATEGORIES)assert.equal(cat.ultimates[category].length,20);
assert.ok(cat.ultimates.Mage.every(skill=>skill.actionType==="spell"));
assert.ok(cat.ultimates.Healer.every(skill=>skill.actionType==="support"));
assert.ok(cat.ultimates["Ranged Fighter"].every(skill=>skill.actionType==="ranged"));
const mage=cat.classes.worldbreaker;
assert.equal(mage.active.find(skill=>skill.name.endsWith("Fireball")).accuracy,70);
assert.equal(mage.active.find(skill=>skill.name.endsWith("Ice Spike")).accuracy,85);
assert.ok(cat.classes.ranger.active.every(skill=>skill.actionType==="ranged"));
assert.ok(cat.classes.ranger.active.every(skill=>skill.accuracy>=45&&skill.accuracy<=100));
assert.ok(cat.classes.healer.active.some(skill=>skill.actionType==="support"&&skill.baseHealing>0));
assert.ok(cat.classes.healer.skillPreferences.healing>90);
assert.ok(cat.classes.healer.active.find(skill=>skill.name==="Healing Wave").baseHealing>0,"Healing Wave should restore HP rather than create a shield");
assert.ok(cat.classes.healer.active.find(skill=>skill.name==="Sanctuary").baseShield>0,"Sanctuary should provide a real shield");
assert.ok(!cat.classes.support.active.some(skill=>skill.baseHealing>0),"support specialists should focus on buffs, cleansing, and shielding rather than healer-only spells");
const purgeSkill=cat.classes.support.active.find(skill=>skill.name==="Purge");
assert.ok(purgeSkill.statusEffects.some(effect=>effect.key==="cleansed"),"Purge should target negative status effects");
const hasteSkill=cat.classes.support.active.find(skill=>skill.name==="Haste");
assert.ok(hasteSkill.statusEffects.some(effect=>effect.key==="hastened"),"Haste should apply a speed buff");
assert.ok(!mage.active.some(skill=>skill.name.startsWith("Worldbreaker ")),
  "active skill names should not repeat their class name");
assert.ok(!mage.passive.some(skill=>skill.name.startsWith("Worldbreaker ")),
  "passive names should not repeat their class name");
assert.ok(cat.classes.warrior.active.some(skill=>skill.name==="Slash"),
  "active skill names should be displayed without class prefixes");
assert.ok(cat.classes.warrior.passive.some(skill=>skill.name==="Vigor"),
  "passive skill names should be displayed without class prefixes");
assert.ok(cat.classes.worldbreaker.active.every(skill=>!skill.name.startsWith("Worldbreaker ")));
assert.ok(cat.classes.ranger.skillPreferences.ranged>90);
const healerSkill=cat.classes.healer.active.find(skill=>skill.tags.includes("healing"));
const rangedSkill=cat.classes.ranger.active.find(skill=>skill.actionType==="ranged");
const tank=cat.classes.tank;
const tankShieldPool=tank.active.filter(skill=>skill.actionType==="support"&&skill.baseShield>0);
assert.ok(tankShieldPool.length>=1,"tank classes should have real defensive support skills");
const tankShieldSituation={distance:0,allyThreatened:true,allyAlreadyShielded:false,hasUsefulBuffTarget:true,allyNeedsBuff:true,mana:100,stamina:100,bp:8};
assert.ok(S.chooseTacticalSkill(tankShieldPool,tank.skillPreferences,tankShieldSituation,91),"tank AI should choose a shield skill when an ally is threatened");
assert.equal(S.chooseTacticalSkill(tankShieldPool,tank.skillPreferences,{...tankShieldSituation,allyThreatened:false},91),null,"tank AI should not waste a shield skill when nobody is threatened");
const supportCleansePool=cat.classes.support.active.filter(skill=>skill.statusEffects.some(effect=>effect.key==="cleansed"));
assert.ok(S.chooseTacticalSkill(supportCleansePool,cat.classes.support.skillPreferences,{distance:0,allyHasNegativeStatus:true,allyHasDangerousNegativeStatus:true,mana:100,stamina:100,bp:8},92),"support AI should cleanse allies with negative status effects");
assert.equal(S.chooseTacticalSkill(supportCleansePool,cat.classes.support.skillPreferences,{distance:0,allyHasNegativeStatus:false,mana:100,stamina:100,bp:8},92),null,"support AI should not waste cleansing actions when no ally needs cleansing");
const hasteOnly=cat.classes.support.active.filter(skill=>skill.statusEffects.some(effect=>effect.key==="hastened"));
const hasteSituation={distance:0,hasUsefulBuffTarget:true,allyNeedsBuff:true,supportMissingEffectKeys:["hastened"],mana:100,stamina:100,bp:8};
assert.ok(S.chooseTacticalSkill(hasteOnly,cat.classes.support.skillPreferences,hasteSituation,93),"support AI should use Haste when an ally lacks the effect");
assert.equal(S.chooseTacticalSkill(hasteOnly,cat.classes.support.skillPreferences,{...hasteSituation,supportMissingEffectKeys:[]},93),null,"support AI should avoid repeating a buff already present on every eligible ally");
const tauntSkill=tank.active.find(skill=>skill.actionType==="control");
assert.ok(tauntSkill&&tauntSkill.statusEffects.some(effect=>effect.key==="taunted"),"tank control skills should apply taunt");
assert.ok(S.preferenceScore(tankShieldPool[0],tank.skillPreferences)>S.preferenceScore(tank.active.find(skill=>skill.actionType==="physical"),tank.skillPreferences),"tank preferences should favor defensive skills over ordinary physical skills");
assert.ok(S.preferenceScore(healerSkill,cat.classes.healer.skillPreferences)>S.preferenceScore(healerSkill,cat.classes.ranger.skillPreferences));
assert.ok(S.preferenceScore(rangedSkill,cat.classes.ranger.skillPreferences)>S.preferenceScore(rangedSkill,cat.classes.healer.skillPreferences));
let healerWins=0,rangerWins=0;
for(let seed=1;seed<=500;seed++){
  const selected=S.choosePreferredSkill([healerSkill,rangedSkill],cat.classes.healer.skillPreferences,seed);
  if(selected.id===healerSkill.id)healerWins++;else rangerWins++;
}
assert.ok(healerWins>rangerWins*2,"class preferences should materially favor matching skills");
assert.equal(S.choosePreferredSkill([healerSkill,rangedSkill],cat.classes.healer.skillPreferences,123).id,S.choosePreferredSkill([healerSkill,rangedSkill],cat.classes.healer.skillPreferences,123).id,"weighted selection is deterministic");
assert.equal(S.resolveValues({actionType:"support",baseHealing:100,baseShield:50},200).healing,200);
assert.equal(S.resolveValues({actionType:"support",baseHealing:100,baseShield:50},200).shield,100);
assert.equal(S.resolveValues({actionType:"spell",baseDamage:80},150).damage,120);
assert.equal(S.resolveValues({actionType:"physical",damageMultiplier:1.5},100).weaponDamageMultiplier,1.5);
const unit={id:"unit-1",name:"Test",level:1};
S.ensureCharacter(unit,classes[0]);
let result=S.advance(unit,5,cat);assert.equal(result.newPassives.length,1);
result=S.advance(unit,10,cat);assert.equal(result.newSkills.length,1);
result=S.advance(unit,50,cat);
assert.equal(unit.classProgression.previousClasses.length,1,"level 50 automatically specializes");
assert.equal(unit.classProgression.previousClasses[0].level,50);
assert.equal(unit.classProgression.unlockedPassives.length,2,"specialization grants the new class passive");
result=S.advance(unit,55,cat);
assert.equal(unit.classProgression.unlockedPassives.length,3,"new class grants its second passive at class level 5");
result=S.advance(unit,100,cat);
assert.equal(unit.classProgression.unlockedSkills.length,8);
assert.equal(unit.classProgression.unlockedUltimates.length,1);
const s={id:"s-1",level:1};S.ensureCharacter(s,classes.find(item=>item.id==="worldbreaker"));S.advance(s,100,cat);
assert.equal(s.classProgression.previousClasses.length,0,"S rank does not specialize");
assert.equal(s.classProgression.unlockedSkills.length,8);
assert.equal(s.classProgression.unlockedPassives.length,3);
assert.equal(s.classProgression.unlockedUltimates.length,1);
const healOnly=cat.classes.healer.active.filter(skill=>skill.baseHealing>0);
const healSituation={distance:1,allyNeedsHealing:true,allyHpRatio:.25,mana:100,bp:8};
const tacticalHeal=S.chooseTacticalSkill(healOnly,cat.classes.healer.skillPreferences,healSituation,77);
assert.ok(tacticalHeal&&tacticalHeal.baseHealing>0,"healer AI should choose a healing skill when an ally needs healing");
assert.ok(S.chooseTacticalSkill(healOnly,cat.classes.healer.skillPreferences,{...healSituation,distance:5},77),"support skill selection should evaluate the support recipient's range, not the hostile target's range");
assert.equal(S.chooseTacticalSkill(healOnly,cat.classes.healer.skillPreferences,{...healSituation,allyNeedsHealing:false,allyHpRatio:1},77),null,"healer AI should not waste healing on a healthy party");
const affordable=S.chooseTacticalSkill(cat.classes.worldbreaker.active,cat.classes.worldbreaker.skillPreferences,{distance:2,targetPresent:true,targetMaxHp:100,targetDangerous:true,mana:5,stamina:100,bp:8},88);
assert.equal(affordable,null,"AI must reject skills it cannot afford");
const rangedPool=cat.classes.ranger.active;
assert.equal(S.chooseTacticalSkill(rangedPool,cat.classes.ranger.skillPreferences,{distance:8,targetPresent:true,mana:100,stamina:100,bp:8},88),null,"AI must reject skills outside their range");
const bestScore=S.tacticalSkillScore(tacticalHeal,cat.classes.healer.skillPreferences,healSituation);
assert.ok(Number.isFinite(bestScore),"valid tactical actions should receive a finite utility score");
assert.equal(S.chooseTacticalSkill(healOnly,cat.classes.healer.skillPreferences,healSituation,77).id,tacticalHeal.id,"tactical skill selection should be deterministic");
const skilledHealer={classProgression:{currentClassId:"healer",unlockedSkills:[healerSkill.id],unlockedUltimates:[]}};
assert.equal(S.chooseCharacterTacticalSkill(skilledHealer,cat,healSituation,77).id,healerSkill.id,"character selector must only choose unlocked skills from the current class roster");
const lockedHealer={classProgression:{currentClassId:"healer",unlockedSkills:[],unlockedUltimates:[]}};
assert.equal(S.chooseCharacterTacticalSkill(lockedHealer,cat,healSituation,77),null,"character selector must not choose locked skills");

console.log("skill-system tests passed");