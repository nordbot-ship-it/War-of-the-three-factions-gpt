const test=require("node:test");
const assert=require("node:assert/strict");
const B=require("../breeding-system.js");

test("Monster Den housing uses creature size and caps at two size-10 creatures",()=>{
 assert.equal(B.MONSTER_DEN_CAPACITY,20);
 assert.equal(B.monsterDenHousingUsed(10),10);
 assert.equal(B.monsterDenCapacity(1),20);
 assert.equal(B.monsterDenHousingUsed(.2),.2);
});
test("hybrid gestation uses the human baseline, size scaling, and both racial modifiers",()=>{
 assert.equal(B.calculateHybridGestationTurns({race:"human",size:1},{race:"human",size:1}),270);
 assert.equal(B.calculateHybridGestationTurns({race:"human",size:10},{race:"dragon",size:10}),570);
 assert.equal(B.calculateHybridGestationTurns({race:"dragon",size:10},{race:"dragon",size:10}),690);
 assert.equal(B.calculateHybridGestationTurns({race:"fallen_angel",size:1},{race:"human",size:1}),350);
 assert.equal(B.calculateHybridGestationTurns({race:"oni",size:1},{race:"demonic",size:1}),330);
});
test("normal reproduction interval is size-led and Dragons receive a long delay",()=>{
 assert.equal(B.calculateNormalBreedingInterval({race:"slime",size:.2}),1);
 assert.equal(B.calculateNormalBreedingInterval({race:"human",size:1}),3);
 assert.equal(B.calculateNormalBreedingInterval({race:"dragon",size:10}),360);
});
test("normal offspring count is randomized within the configured inclusive range",()=>{
 assert.equal(B.rollNormalOffspring({offspringMin:1,offspringMax:4},()=>0),1);
 assert.equal(B.rollNormalOffspring({offspringMin:1,offspringMax:4},()=>.999),4);
 assert.equal(B.rollNormalOffspring({race:"slime"},()=>0),1);
 assert.equal(B.rollNormalOffspring({race:"slime"},()=>.999),4);
});
test("normal food remains modest while hybrid food scales up with both parents",()=>{
 assert.equal(B.normalBreedingFoodCost(.2,4),1);
 assert.equal(B.normalBreedingFoodCost(10,2),2);
 assert.equal(B.hybridBreedingFoodCost(1,1),4);
 assert.ok(B.hybridBreedingFoodCost(10,10)>B.normalBreedingFoodCost(10,2));
});
test("hybrid AP charges are process costs and additive with a five-gestation cap",()=>{
 const fiveLordParent=Array.from({length:5},()=>({demonLordIsParent:true}));
 const fiveVassalPairs=Array.from({length:5},()=>({demonLordIsParent:false}));
 assert.deepEqual(B.calculateHybridApCommitment(100,fiveLordParent),{rate:1,ap:100,gestationCount:5,canStartAnother:false});
 assert.deepEqual(B.calculateHybridApCommitment(100,fiveVassalPairs),{rate:.5,ap:50,gestationCount:5,canStartAnother:false});
 const mixed=B.calculateHybridApCommitment(200,[{demonLordIsParent:true},{demonLordIsParent:false}]);
 assert.equal(mixed.ap,60);
});
test("hybrid race label preserves maternal then paternal order",()=>{
 assert.equal(B.formatHybridRace("human","vampiric"),"Human • Vampiric");
});
