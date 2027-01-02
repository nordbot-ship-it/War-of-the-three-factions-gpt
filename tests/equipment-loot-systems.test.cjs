"use strict";
const test=require("node:test");
const assert=require("node:assert/strict");

global.window={};
require("../items.js");
window.GameSkillCatalogue={classes:{}};
require("../data/monster_catalogue.js");
require("../data/race_monster_catalogue.js");
require("../engine.js");
const E=window.GameEngine;

function state(){
  const s=E.createInitialState({id:"equipment-loot-test",country:"Chaos",lat:0,lng:0});
  s.player.stats={...(s.player.stats||{}),Alchemy:"C",Creation:"S"};
  s.player.ap=1000;
  s.player.apMax=1000;
  s.inventory.gold=0;
  s.inventory.silver=0;
  s.inventory.copper=0;
  s.inventory.items=[];
  s.inventory.materials=s.inventory.materials||{};
  s.player.isRivalDemonLord=false;
  return s;
}

test("weapon and staff catalogue instances receive the exact rank durability maxima",()=>{
  const expected={F:1000,E:1150,D:1350,C:1650,B:2000,A:2500,S:3250};
  for(const [rank,max] of Object.entries(expected)){
    const weapon=E.listCatalogItems({kind:"weapon",rank})[0];
    const staff=E.listCatalogItems({kind:"staff",rank})[0];
    assert.ok(weapon,"a "+rank+" weapon exists");
    assert.ok(staff,"a "+rank+" staff exists");
    for(const definition of [weapon,staff]){
      const item=E.createCatalogItem(definition.id);
      assert.equal(item.maxDurability,max,rank+" "+definition.kind+" max durability");
      assert.equal(item.durability,max,rank+" "+definition.kind+" starts full");
      item.durability=0;
      assert.equal(E.weaponEffectiveRating(item),0,"broken equipment contributes no rating");
    }
  }
});

test("all currency recipes pay the denomination they declare at the 350 AP baseline",()=>{
  const s=state();
  for(const [recipe,denomination,amount] of [
    ["gold_bundle","gold",1],
    ["silver_bundle","silver",100],
    ["copper_bundle","copper",100000]
  ]){
    s.player.ap=350;
    const before={gold:s.inventory.gold,silver:s.inventory.silver,copper:s.inventory.copper};
    E.craftItem(s,recipe,1);
    assert.equal(s.player.ap,0,recipe+" spends 350 AP");
    assert.equal(s.inventory[denomination],before[denomination]+amount,recipe+" credits declared denomination");
    for(const other of ["gold","silver","copper"])if(other!==denomination)
      assert.equal(s.inventory[other],before[other],recipe+" does not credit "+other);
  }
  for(const [id,currency,amount] of [
    ["gold_bundle","gold",1],["silver_bundle","silver",100],["copper_bundle","copper",100000]
  ]){
    const definition=E.getCatalogItem(id);
    const recipe=E.catalogs.recipes[id];
    assert.equal(definition.currency,currency);
    assert.equal(definition.amount,amount);
    assert.equal(definition.apCost,recipe.ap);
  }
});

test("player equipment purchases are capped by Alchemy even when Creation is higher",()=>{
  const s=state();
  s.player.stats.Alchemy="F";
  s.player.stats.Creation="S";
  s.player.ap=1000;
  const cItem=E.listCatalogItems({kind:"weapon",rank:"C"})[0];
  assert.ok(cItem);
  assert.throws(()=>E.purchaseCatalogItem(s,cItem.id,1),/requires Alchemy rank C/i);
  assert.equal(s.player.ap,1000,"rejected crafting must not spend AP");
  assert.equal(s.inventory.items.length,0,"rejected crafting creates no item");

  s.player.stats.Alchemy="C";
  E.purchaseCatalogItem(s,cItem.id,1);
  assert.equal(s.inventory.items.length,1);
  assert.equal(s.inventory.items[0].catalogId,cItem.id);
});

test("creature summoning continues to use Creation rather than Alchemy",()=>{
  const s=state();
  s.player.stats.Alchemy="S";
  s.player.stats.Creation="F";
  const candidate=Object.entries(E.catalogs.units).find(([,definition])=>
    definition&&String(definition.rank||"F").toUpperCase()!=="F"&&
    definition.summonable!==false&&definition.isBaseCharacterTemplate!==true&&
    !(Number(definition.evolution||0)>0)&&
    (definition.raceSummonRequirement??"always")==="always"
  );
  assert.ok(candidate,"a higher-rank summonable creature exists");
  assert.throws(()=>E.summonUnit(s,candidate[0],1,{x:2,y:2}),/Creation rank/i);
});

test("rival equipment crafting uses owner Alchemy, spends AP once, and equips eligible troops",()=>{
  const s=state();
  s.player.stats.Alchemy="C";
  s.player.stats.Creation="F";
  s.player.ap=700;
  const unit={
    id:"rival-equipment-recipient",name:"Rival Guard",status:"active",hp:100,maxHp:100,count:1,
    isHumanoid:true,canUseWeapons:true,role:"fighter",className:"Fighter",rank:"F",classRank:"F",
    equipment:{weapon:{instanceId:"old-bronze",kind:"weapon",name:"Old Blade",weaponType:"Long Sword",rank:"F",rating:100,durability:10,maxDurability:1000}}
  };
  s.units=[unit];
  const actions=E.getRivalDemonLordAvailableActions(s,{remainingAP:700,playstyleId:"crafter"});
  const action=actions.find(entry=>entry.type==="craft_equipment"&&entry.targetType==="unit"&&entry.targetId===unit.id);
  assert.ok(action,"the rival offers a catalogue equipment action for its troop");
  const definition=E.getCatalogItem(action.itemId);
  assert.ok(definition);
  assert.ok(["weapon","staff","armor"].includes(definition.kind));
  assert.ok(["F","E","D","C"].includes(definition.rank),"equipment rank is within owner C Alchemy");
  const before=s.player.ap;
  const result=E.executeRivalDemonLordAction(s,action);
  assert.equal(result.apCost,action.apCost);
  assert.equal(s.player.ap,before-action.apCost,"the owner's AP is charged exactly once");
  const equipped=unit.equipment[action.slot];
  assert.ok(equipped,"the crafted item is assigned to the target unit");
  assert.equal(equipped.instanceId?true:false,true,"the equipped item is a real catalogue instance");
  assert.equal(equipped.id,definition.id);
  assert.ok(equipped.maxDurability>0);
  assert.ok(equipped.durability>0);
});

test("rival equipment that has no troop recipient is retained as an actual stock instance",()=>{
  const s=state();
  s.player.stats.Alchemy="C";
  s.player.ap=700;
  s.units=[];
  s.vassals=[];
  const actions=E.getRivalDemonLordAvailableActions(s,{remainingAP:700,playstyleId:"crafter"});
  const action=actions.find(entry=>entry.type==="craft_equipment"&&entry.targetType==="stock");
  assert.ok(action,"the rival offers an equipment stock action");
  const before=s.player.ap;
  const result=E.executeRivalDemonLordAction(s,action);
  assert.equal(result.result.stored,true);
  assert.equal(s.player.ap,before-action.apCost,"stock production is paid from owner AP");
  const stock=s.inventory.items.find(item=>item.instanceId===result.result.item.instanceId);
  assert.ok(stock,"the real new item instance remains in inventory stock");
  assert.ok(["weapon","staff","armor"].includes(stock.kind));
  assert.ok(stock.maxDurability>0);
  assert.ok(stock.durability>0);
});


test("weapon durability is charged once per item and action, including a repeated multi-target token",()=>{
  const weapon=E.createCatalogItem("f-bronze-long-sword");
  const actor={id:"durability-action-test",equipment:{weapon}};
  const first=E.consumeWeaponUseDurability(actor,"right","multi-target-action");
  assert.equal(first.spent,1);
  assert.equal(weapon.durability,999);
  const secondTarget=E.consumeWeaponUseDurability(actor,"right","multi-target-action");
  assert.equal(secondTarget.spent,0);
  assert.equal(weapon.durability,999);
  assert.equal(E.consumeWeaponUseDurability(actor,"right","next-action").spent,1);
  assert.equal(weapon.durability,998);
});

test("block and parry spend exactly 15 durability on the defensive weapon",()=>{
  const weapon=E.createCatalogItem("f-bronze-long-sword");
  const defender={id:"defensive-wear-test",equipment:{weapon}};
  const result=E.consumeDefensiveReactionDurability(defender,{reaction:"block",outcome:"blocked"});
  assert.equal(result.length,1);
  assert.equal(result[0].spent,15);
  assert.equal(weapon.durability,985);
});

test("first loot acquisition rolls the documented condition and transfer does not reroll",()=>{
  const broken=E.createCatalogItem("f-bronze-long-sword");
  const brokenResult=E.rollEquipmentLootCondition(broken,()=>.2);
  assert.equal(brokenResult.broken,true);
  assert.equal(broken.conditionBand,"broken");
  assert.equal(broken.durability,0);

  const worn=E.createCatalogItem("f-bronze-long-sword");
  const rolls=[.96,.5];
  const wornResult=E.rollEquipmentLootCondition(worn,()=>rolls.shift());
  assert.equal(wornResult.broken,false);
  assert.equal(worn.condition,"Worn");
  const durability=worn.durability;
  E.rollEquipmentLootCondition(worn,()=>.1);
  assert.equal(worn.durability,durability);
});

test("party repairs use only party stock and member gear from the party Copper wallet",()=>{
  const s=state();
  const playerItem=E.createCatalogItem("f-bronze-long-sword");
  playerItem.durability=500;
  s.inventory.items.push(playerItem);
  s.inventory.copper=777;
  const partyStock=E.createCatalogItem("f-bronze-dagger");
  partyStock.durability=500;
  const memberWeapon=E.createCatalogItem("f-bronze-spear");
  memberWeapon.durability=500;
  const member={id:"order-repair-member",equipment:{weapon:memberWeapon}};
  const party={
    id:"order-repair-party",countryId:"order-repair-country",status:"active",
    worldTileId:"order-repair-city",memberIds:[member.id],
    equipmentInventory:[partyStock],rewardBalanceCopper:1000
  };
  s.world=s.world||{};
  s.world.owners={"order-repair-city":"order"};
  s.world.tiles={"order-repair-city":{type:"city"}};
  s.world.order={namedAdventurers:{
    countries:{"order-repair-country":{id:"order-repair-country",factionAlignment:"order",territoryIds:["order-repair-city"]}},
    adventurers:{[member.id]:member},governmentHeads:{},parties:{[party.id]:party}
  }};
  const quote=E.equipmentRepairEligible(s,{party,tileId:party.worldTileId});
  assert.equal(quote,true,"the party can repair in its own home city");
  const result=E.repairEquipment(s,{party,wallet:"party",tileId:party.worldTileId});
  const expected=Math.ceil(partyStock.apCost*10*.5)+Math.ceil(memberWeapon.apCost*10*.5);
  assert.equal(result.repaired,2);
  assert.equal(result.copperCost,expected);
  assert.equal(party.rewardBalanceCopper,1000-expected,"party Copper pays for the party's repairs");
  assert.equal(s.inventory.copper,777,"party repairs do not debit the Demon Lord's Copper");
  assert.equal(partyStock.durability,partyStock.maxDurability);
  assert.equal(memberWeapon.durability,memberWeapon.maxDurability);
  assert.equal(playerItem.durability,500,"party repair never repairs the Demon Lord's private stock");
});

test("repairs restore full durability using Copper and the AP-based formula",()=>{
  const s=state();
  const item=E.createCatalogItem("f-bronze-long-sword");
  item.durability=500;
  s.inventory.items.push(item);
  s.inventory.copper=100;
  s.player.factionAlignment="chaos";
  s.player.territoryIds=["repair-city"];
  s.world=s.world||{};
  s.world.owners={"repair-city":"chaos"};
  s.world.tiles={"repair-city":{type:"city"}};
  const result=E.repairEquipment(s,{tileId:"repair-city"});
  assert.equal(result.repaired,1);
  assert.equal(result.copperCost,60);
  assert.equal(item.durability,item.maxDurability);
  assert.equal(s.inventory.copper,40);
});
test("each named unique armor set exposes three separately craftable one-of-a-kind armor pieces",()=>{
  const sets=E.listCatalogItems({kind:"armor-set"}).filter(item=>item.unique===true);
  assert.ok(sets.length>0,"named unique armor-set templates exist");
  for(const set of sets){
    const pieces=E.listCatalogItems({kind:"armor"}).filter(item=>item.unique===true&&item.uniqueSetId===set.id);
    assert.equal(pieces.length,3,set.name+" has exactly three unique armor pieces");
    assert.deepEqual(pieces.map(item=>item.slot).sort(),["Cuirass","Greaves","Helmet"]);
    assert.ok(pieces.every(item=>item.kind==="armor"&&item.rank===set.rank&&item.apCost>0));
    assert.equal(pieces.reduce((sum,item)=>sum+item.physicalRating,0),set.physicalRating);
    assert.equal(pieces.reduce((sum,item)=>sum+item.magicRating,0),set.magicRating);
    assert.equal(pieces.reduce((sum,item)=>sum+item.durability,0),set.durability);
    assert.equal(pieces.reduce((sum,item)=>sum+item.apCost,0),set.apCost);
    assert.ok(pieces.every(item=>item.unique===true&&item.id!==set.id));
  }
});

test("unique armor pieces are independent: crafting one slot does not consume the other two",()=>{
  const s=state();
  const set=E.listCatalogItems({kind:"armor-set"}).find(item=>item.unique);
  const pieces=E.listCatalogItems({kind:"armor"}).filter(item=>item.unique&&item.uniqueSetId===set.id);
  s.player.ap=100000;
  const helmet=pieces.find(item=>item.slot==="Helmet");
  const cuirass=pieces.find(item=>item.slot==="Cuirass");
  const greaves=pieces.find(item=>item.slot==="Greaves");
  const oversizedPurchase=state();
  oversizedPurchase.player.ap=100000;
  assert.throws(()=>E.purchaseCatalogItem(oversizedPurchase,helmet.id,2),/one-of-a-kind/i,
    "a unique piece cannot be purchased in a multi-item quantity");
  for(const item of [helmet,cuirass,greaves]){
    E.purchaseCatalogItem(s,item.id,1);
    assert.ok(s.inventory.items.some(entry=>(entry.catalogId||entry.key)===item.id),"crafted "+item.slot);
  }
  assert.equal(s.inventory.items.filter(entry=>pieces.some(piece=>(entry.catalogId||entry.key)===piece.id)).length,3);
  assert.throws(()=>E.purchaseCatalogItem(s,helmet.id,1),/one-of-a-kind/i,
    "a unique armor piece cannot be acquired a second time through the shared catalogue purchase API");
});
