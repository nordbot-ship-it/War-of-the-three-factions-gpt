const test=require("node:test");
const assert=require("node:assert/strict");
const worldDirector=require("../api/world-director.js");

function makeResponse(){
  return {
    statusCode:200,headers:{},body:null,
    setHeader(name,value){this.headers[name]=value;},
    status(code){this.statusCode=code;return this;},
    json(value){this.body=value;return this;}
  };
}
function context(event="world_review",overrides={}){
  return {
    schemaVersion:1,event,requestId:"dungeon-master-review-day-30",day:30,globalTurn:88,
    world:{countries:[],characterCandidates:[],partyCandidates:[]},
    dungeonMaster:{personality:{},neutralFavor:50,compactMemory:[]},
    allowedTargets:{characters:["player"],parties:[]},
    ...overrides
  };
}
function playerChatContext(event,message=""){
  const value=context(event,{
    requestId:"evil-god-player-chat-test",
    playerChat:{
      schemaVersion:1,playerId:"player",
      ...(message?{message}:{}),
      ...(event==="player_chat"?{
        godName:"N'Zoryth",
        favorThresholds:{ordinaryQuestions:27,favoredOne:58,specificActions:72,ultimateChaosChampion:94},
        favor:63,freeQuestionUsed:true,
        activeSourceEvents:[{id:"event-active",startDay:1,endDay:8}],
        allowedAgentKinds:["champion","messenger","avatar"],
        divinePowerProfiles:["power_blessing_minor","protection_ward_minor"],
        catalogs:{characterTemplateIds:["champion-template"]},
        playerTileId:"tile-player"
      }:{})
    }
  });
  return value;
}
function withEnvironment(values,fn){
  const previous={};
  for(const key of ["WORLD_DIRECTOR_API_KEY","WORLD_DIRECTOR_MODEL","GROQ_API_KEY","GROQ_MODEL","AI_API_KEY","AI_MODEL","AI_BASE_URL"]){
    previous[key]=process.env[key];
    delete process.env[key];
  }
  Object.assign(process.env,values||{});
  return Promise.resolve().then(fn).finally(()=>{
    for(const [key,value] of Object.entries(previous)){
      if(value===undefined)delete process.env[key];else process.env[key]=value;
    }
  });
}
async function call(event,ctx,provider){
  const oldFetch=global.fetch;
  if(provider)global.fetch=provider;
  const response=makeResponse();
  try{await worldDirector({method:"POST",body:{event,context:ctx}},response);}
  finally{global.fetch=oldFetch;}
  return response;
}

test("world review sends the immutable lore in a server-side system message and returns the bounded contract",async()=>{
  await withEnvironment({WORLD_DIRECTOR_API_KEY:"server-only-secret",WORLD_DIRECTOR_MODEL:"test-model"},async()=>{
    let sent=null;
    const response=await call("world_review",context(),async(url,options)=>{
      sent={url,options,body:JSON.parse(options.body)};
      return {ok:true,status:200,json:async()=>({choices:[{message:{content:JSON.stringify({
        summary:"The god watches the world.",actions:[{type:"memory_add",text:"An observation."}]
      })}}]})};
    });
    assert.equal(response.statusCode,200);
    assert.equal(response.body.requestId,"dungeon-master-review-day-30");
    assert.equal(response.body.summary,"The god watches the world.");
    assert.equal(response.body.actions.length,1);
    assert.equal(sent.url,"https://api.groq.com/openai/v1/chat/completions");
    assert.equal(sent.body.model,"test-model");
    assert.equal(sent.options.headers.Authorization,"Bearer server-only-secret");
    assert.equal(sent.body.messages[0].role,"system");
    const primer=sent.body.messages[0].content;
    assert.match(primer,/Demon Lords know the god is evil/);
    assert.match(primer,/game or simulation/);
    assert.match(primer,/Demon Lords were once human/);
    assert.match(primer,/day 31 is the first eligible day/i);
    assert.match(primer,/global turns 1 through 1,095/);
    assert.match(primer,/creative director, not the game engine/);
    assert.match(primer,/event_create/);
    assert.match(primer,/population_migration/);
    assert.match(primer,/income_modifier/);
    assert.match(primer,/treasure_discovery/);
    assert.match(primer,/ORDER-owned city/);
    assert.equal(sent.body.messages[1].role,"user");
    assert.doesNotMatch(JSON.stringify(response.body),/server-only-secret/);
  });
});

test("provider output is structurally checked and capped at thirty world actions",async()=>{
  await withEnvironment({WORLD_DIRECTOR_API_KEY:"test"},async()=>{
    const actions=Array.from({length:35},(_,index)=>({type:"memory_add",text:"memory-"+index}));
    const response=await call("world_review",context(),async()=>({
      ok:true,status:200,json:async()=>({choices:[{message:{content:JSON.stringify({summary:"bounded",actions})}}]})
    }));
    assert.equal(response.statusCode,200);
    assert.equal(response.body.actions.length,30);
  });
});

test("battle review has a separate no-intervention/proposal response contract",async()=>{
  await withEnvironment({WORLD_DIRECTOR_API_KEY:"test"},async()=>{
    const battleContext=context("battle_review",{event:"battle_review",battle:{eligible:true}});
    const response=await call("battle_review",battleContext,async()=>({
      ok:true,status:200,json:async()=>({choices:[{message:{content:JSON.stringify({
        decision:"no_intervention",reason:"The existing result is entertaining.",proposal:null
      })}}]})
    }));
    assert.equal(response.statusCode,200);
    assert.equal(response.body.decision,"no_intervention");
    assert.equal(response.body.proposal,null);
  });
});

test("missing server credentials fall back through a service-unavailable response",async()=>{
  await withEnvironment({},async()=>{
    const response=await call("world_review",context(),async()=>{throw new Error("fetch must not run");});
    assert.equal(response.statusCode,503);
    assert.equal(response.body.code,"world_director_unavailable");
  });
});

test("provider rate limiting returns a bounded retryable error without leaking provider text",async()=>{
  await withEnvironment({WORLD_DIRECTOR_API_KEY:"test"},async()=>{
    const response=await call("world_review",context(),async()=>({
      ok:false,status:429,json:async()=>({error:{message:"quota exceeded for private account",code:"rate_limit"}})
    }));
    assert.equal(response.statusCode,429);
    assert.equal(response.body.code,"world_director_rate_limited");
    assert.doesNotMatch(JSON.stringify(response.body),/private account|quota exceeded/);
  });
});

test("malformed provider JSON is rejected for deterministic browser fallback",async()=>{
  await withEnvironment({WORLD_DIRECTOR_API_KEY:"test"},async()=>{
    const response=await call("world_review",context(),async()=>({
      ok:true,status:200,json:async()=>({choices:[{message:{content:"not json"}}]})
    }));
    assert.equal(response.statusCode,502);
    assert.equal(response.body.code,"world_director_invalid_json");
  });
});

test("an incomplete world-review response is rejected instead of silently accepting no actions",async()=>{
  await withEnvironment({WORLD_DIRECTOR_API_KEY:"test"},async()=>{
    const response=await call("world_review",context(),async()=>({
      ok:true,status:200,json:async()=>({choices:[{message:{content:JSON.stringify({summary:"missing actions"})}}]})
    }));
    assert.equal(response.statusCode,502);
    assert.equal(response.body.code,"world_director_invalid_contract");
  });
});

test("invalid event types, mismatched contexts and malformed request identifiers are rejected",async()=>{
  await withEnvironment({WORLD_DIRECTOR_API_KEY:"test"},async()=>{
    let response=await call("other",context("other"),async()=>{throw new Error("fetch must not run");});
    assert.equal(response.statusCode,400);
    response=await call("world_review",context("battle_review"),async()=>{throw new Error("fetch must not run");});
    assert.equal(response.statusCode,400);
    response=await call("world_review",context("world_review",{requestId:"bad request"}),async()=>{throw new Error("fetch must not run");});
    assert.equal(response.statusCode,400);
  });
});

test("oversized request contexts are rejected before calling the provider",async()=>{
  await withEnvironment({WORLD_DIRECTOR_API_KEY:"test"},async()=>{
    const large=context("world_review",{large:"x".repeat(181000)});
    const response=await call("world_review",large,async()=>{throw new Error("fetch must not run");});
    assert.equal(response.statusCode,413);
  });
});

test("provider transport failures return a generic error and do not disclose credential data",async()=>{
  await withEnvironment({WORLD_DIRECTOR_API_KEY:"private-key"},async()=>{
    const response=await call("world_review",context(),async()=>{throw new Error("private-key network dump");});
    assert.equal(response.statusCode,502);
    assert.equal(response.body.code,"world_director_unreachable");
    assert.doesNotMatch(JSON.stringify(response.body),/private-key|network dump/);
  });
});


test("player-chat initialization asks the AI to choose a new name and all four in-range thresholds",async()=>{
  await withEnvironment({WORLD_DIRECTOR_API_KEY:"test",WORLD_DIRECTOR_MODEL:"test-model"},async()=>{
    let sent=null;
    const gates={ordinaryQuestions:24,favoredOne:61,specificActions:76,ultimateChaosChampion:97};
    const response=await call("player_chat_init",playerChatContext("player_chat_init"),async(url,options)=>{
      sent={url,body:JSON.parse(options.body)};
      return {ok:true,status:200,json:async()=>({choices:[{message:{content:JSON.stringify({godName:"N'Zoryth",favorThresholds:gates})}}]})};
    });
    assert.equal(response.statusCode,200);
    assert.equal(response.body.requestId,"evil-god-player-chat-test");
    assert.equal(response.body.godName,"N'Zoryth");
    assert.deepEqual(response.body.favorThresholds,gates);
    assert.equal(sent.body.messages[0].role,"system");
    assert.match(sent.body.messages[0].content,/choose an original, memorable evil-god name/i);
    assert.match(sent.body.messages[0].content,/ordinaryQuestions 20–35/);
    assert.match(sent.body.messages[0].content,/favoredOne 45–65/);
    assert.match(sent.body.messages[0].content,/specificActions 60–85/);
    assert.match(sent.body.messages[0].content,/ultimateChaosChampion 85–100/);
  });
});

test("player-chat initialization rejects an AI-selected value outside its allowed range",async()=>{
  await withEnvironment({WORLD_DIRECTOR_API_KEY:"test"},async()=>{
    const response=await call("player_chat_init",playerChatContext("player_chat_init"),async()=>({
      ok:true,status:200,json:async()=>({choices:[{message:{content:JSON.stringify({
        godName:"N'Zoryth",
        favorThresholds:{ordinaryQuestions:36,favoredOne:61,specificActions:76,ultimateChaosChampion:97}
      })}}]})
    }));
    assert.equal(response.statusCode,502);
    assert.equal(response.body.code,"world_director_invalid_contract");
  });
});

test("player chat receives the immutable saved name and thresholds and returns a bounded action array",async()=>{
  await withEnvironment({WORLD_DIRECTOR_API_KEY:"test"},async()=>{
    let sent=null;
    const action={type:"divine_effect_create",effectId:"blessing-player",profileId:"power_blessing_minor",
      targetType:"character",targetId:"player",sourceEventId:"event-active",endDay:8,reason:"A small blessing."};
    const response=await call("player_chat",playerChatContext("player_chat","Bless Me."),async(url,options)=>{
      sent={url,body:JSON.parse(options.body)};
      return {ok:true,status:200,json:async()=>({choices:[{message:{content:JSON.stringify({
        classification:"specific_action",reply:"I Grant You A Minor Blessing.",actions:[action]
      })}}]})};
    });
    assert.equal(response.statusCode,200);
    assert.equal(response.body.classification,"specific_action");
    assert.deepEqual(response.body.actions,[action]);
    const primer=sent.body.messages[0].content;
    assert.match(primer,/N'Zoryth/);
    assert.match(primer,/ordinaryQuestions=27/);
    assert.match(primer,/favoredOne=58/);
    assert.match(primer,/specificActions=72/);
    assert.match(primer,/ultimateChaosChampion=94/);
    assert.match(primer,/Never change or reselect them/);
    assert.match(primer,/actions/);
  });
});

test("player-chat rejects an invalid request message before provider access",async()=>{
  await withEnvironment({WORLD_DIRECTOR_API_KEY:"test"},async()=>{
    const invalid=playerChatContext("player_chat","   ");
    const response=await call("player_chat",invalid,async()=>{throw new Error("provider must not be called");});
    assert.equal(response.statusCode,400);
  });
});
