"use strict";
const test=require("node:test");
const assert=require("node:assert/strict");
const RivalRunner=require("../rival-runner.js");

function intelligenceEngine(){
  return {
    ensureIntelligenceSystems(sim){
      sim.world=sim.world||{};
      sim.world.intelligence=sim.world.intelligence||{};
      sim.world.intelligence.demonLord=sim.world.intelligence.demonLord||{
        reports:[],dossiers:{dungeons:{},countries:{},parties:{},demonLords:{}}
      };
      sim.world.intelligence.demonLord.reports=Array.isArray(sim.world.intelligence.demonLord.reports)
        ?sim.world.intelligence.demonLord.reports:[];
      sim.world.intelligence.demonLord.dossiers=sim.world.intelligence.demonLord.dossiers||{dungeons:{}};
      sim.world.intelligence.demonLord.dossiers.dungeons=sim.world.intelligence.demonLord.dossiers.dungeons||{};
      return sim.world.intelligence;
    },
    addDemonLordIntelReport(sim,report){
      const root=this.ensureIntelligenceSystems(sim);
      const entry={id:"report-"+(root.demonLord.reports.length+1),...report};
      root.demonLord.reports.push(entry);
      return entry;
    }
  };
}

test("each rival receives ten SP and one verified max-confidence neighboring dungeon report exactly once",()=>{
  const lord={
    id:"rival-demon-lord:tile-11",initialSpGiftApplied:false,initialNeighborIntelApplied:false,
    initialNeighborIntel:{
      receiptKey:"starting-neighbor-intel-v1",
      neighborDemonLordId:"rival-demon-lord:tile-12",
      neighborName:"The Ash Tyrant",
      neighborTileId:"tile-12",
      dungeonSiteId:"war-dungeon-rival-demon-lord:tile-12-tile-12"
    }
  };
  const sim={player:{id:lord.id,isRivalDemonLord:true,sp:10},meta:{turn:1,day:1},world:{}};
  const engine=intelligenceEngine();

  const result=RivalRunner.ensureRivalStartingBonuses(lord,sim,engine);
  assert.equal(result.spGiftApplied,true);
  assert.equal(result.neighborIntelApplied,true);
  assert.equal(sim.player.sp,20);

  const root=sim.world.intelligence.demonLord;
  assert.equal(root.reports.length,1);
  assert.equal(root.reports[0].targetId,"war-dungeon-rival-demon-lord:tile-12-tile-12");
  assert.equal(root.reports[0].targetType,"dungeon");
  assert.equal(root.reports[0].confidence,100);
  assert.equal(root.reports[0].verified,true);
  assert.equal(root.reports[0].facts[0].confidence,100);
  assert.equal(root.reports[0].facts[0].verified,true);
  const dossier=root.dossiers.dungeons["war-dungeon-rival-demon-lord:tile-12-tile-12"];
  assert.equal(dossier.confidence,100);
  assert.equal(dossier.reports.length,1);

  RivalRunner.ensureRivalStartingBonuses(lord,sim,engine);
  assert.equal(sim.player.sp,20);
  assert.equal(root.reports.length,1);
  assert.equal(dossier.facts.length,1);

  const restoredLord=JSON.parse(JSON.stringify(lord));
  const restoredSim=JSON.parse(JSON.stringify(sim));
  RivalRunner.ensureRivalStartingBonuses(restoredLord,restoredSim,engine);
  assert.equal(restoredSim.player.sp,20);
  assert.equal(restoredSim.world.intelligence.demonLord.reports.length,1);
});
