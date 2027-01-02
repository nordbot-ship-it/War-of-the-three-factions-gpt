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
