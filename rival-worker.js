// Runs rival Demon Lord turns off the main thread so clicks stay responsive.
// The page and this Worker share a bounded, acknowledged transfer protocol.
if(typeof importScripts==="function")importScripts('rival-worker-transfer.js?v=rival-worker-handoff-20261227-1');
self.window=self;
const transfer=self.RivalWorkerTransfer;
const storedItems=new Map();
self.localStorage={
 getItem:key=>storedItems.get(key)??null,
 setItem:(key,value)=>storedItems.set(key,String(value))
};
const SAVE_DB_NAME='three-factions-saves',SAVE_DB_VERSION=1,SAVE_DB_STORE='saveRecords';
const MAX_TRANSFER_CHUNKS=100000;

let db=null,jobHeader=null,workerContext=null;
let runtimeItemParts=[],runtimeItemsPresent=false,runtimeItemsExpected=null;
let contextPendingStrings=new Map(),contextPacketsReceived=0,contextTransferStarted=false;
let workerInitializing=false,workerInitialized=false,simulationStarted=false;

function post(type,payload={}){
 self.postMessage({type,...payload});
}
function postLifecycle(status){
 post("lifecycle",{status});
}
function failBeforeSimulation(error){
 if(simulationStarted){
  post("error",{message:String(error?.message||error)});
 }else{
  post("load-failed",{message:String(error?.message||error)});
 }
}
function openDatabase(){
 return new Promise((resolve,reject)=>{
  const request=indexedDB.open(SAVE_DB_NAME,SAVE_DB_VERSION);
  request.onsuccess=()=>resolve(request.result);
  request.onerror=()=>reject(request.error||new Error('Could not open the save database.'));
 });
}
function databaseAdapter(database,databaseId,warContext={}){
 const key=id=>self.DemonLordSimulation.recordKey(databaseId,id);
 const run=(mode,work)=>new Promise((resolve,reject)=>{
  const tx=database.transaction(SAVE_DB_STORE,mode),result=work(tx.objectStore(SAVE_DB_STORE));
  tx.oncomplete=()=>resolve(result);
  tx.onerror=tx.onabort=()=>reject(tx.error||new Error('The Demon Lord database transaction failed.'));
 });
 return {
  async loadRecords(ids){
   const requests=await run('readonly',store=>ids.map(id=>store.get(key(id))));
   return requests.map((request,i)=>{
    const record=request.result?.value;
    if(!record)throw new Error('A Demon Lord record is missing from the unified database: '+ids[i]);
    const lock=warContext?.[String(ids[i])];
    if(lock){
     record.divineWarCooldownUntilTurn=Math.max(Number(record.divineWarCooldownUntilTurn)||0,Number(lock.divineWarCooldownUntilTurn)||0);
     record.divineWarAPLockStartTurn=Math.max(Number(record.divineWarAPLockStartTurn)||0,Number(lock.divineWarAPLockStartTurn)||0);
     record.divineWarAPLockUntilTurn=Math.max(Number(record.divineWarAPLockUntilTurn)||0,Number(lock.divineWarAPLockUntilTurn)||0);
    }
    return record;
   });
  },
  async saveRecords(records){
   await run('readwrite',store=>records.forEach(record=>store.put({id:key(record.id),value:record})));
  }
 };
}
<<<<<<< Updated upstream
async function initializeWorker(){
 if(workerInitializing||workerInitialized)return;
 workerInitializing=true;
 try{
=======
async function loadDependencies(){
>>>>>>> Stashed changes
  if(runtimeItemsPresent)storedItems.set('wotf.runtimeItems.v1',runtimeItemParts.join(''));
  // Items registered during play must exist before items.js reads them.
  importScripts('items.js?v=prisoner-management-20261225-1');
  importScripts('class-skill-profiles.js?v=class-skill-redesign-20261228-3','skill-system.js?v=class-skill-redesign-20261228-3',
   'character-names.js?v=named-adventurers-1','class-catalogue.js?v=raid-leadership-2',
   'data/monster_catalogue.js?v=creature-health-rebalance-20261226-1',
   'data/race_monster_catalogue.js?v=creature-health-rebalance-20261226-1',
<<<<<<< Updated upstream
   'engine.js?v=class-skill-redesign-20261228-3',
   'demon-lord-simulation.js?v=rival-lifecycle-progress-20261227-1',
   'rival-runner.js?v=rival-context-once-20261228-1');
=======
   'engine.js?v=rival-workers-20261228-3',
   'demon-lord-simulation.js?v=rival-lifecycle-progress-20261227-1',
   'rival-runner.js?v=rival-workers-20261228-3');
>>>>>>> Stashed changes
  await Promise.all([self.GameClassCatalogReady,self.GameCharacterNameDataReady]);
  postLifecycle({stage:"dependencies-ready"});
  db=await openDatabase();
  postLifecycle({stage:"database-ready"});
<<<<<<< Updated upstream
  workerInitialized=true;
  post("request-context");
 }catch(error){
  failBeforeSimulation(error);
 }finally{
  workerInitializing=false;
 }
}
async function runPreparedSimulation(){
 if(simulationStarted)return;
 if(!workerInitialized||!contextTransferStarted||!workerContext?.index?.ready)
  throw new Error("The rival Worker was asked to start before its dependencies, database, and context were ready.");
 const {index,intelligenceTargets,diplomacyContext,warContext}=workerContext;
 const {targetGlobalTurn,databaseId,seed}=jobHeader;
 if(!databaseId||String(index.databaseId)!==String(databaseId))
  throw new Error("The transferred Worker index does not match its database header.");
 simulationStarted=true;
 postLifecycle({stage:"simulation-starting"});
=======
}
async function initializeWorker(){
 if(workerInitializing||workerInitialized)return;
 workerInitializing=true;
>>>>>>> Stashed changes
 try{
  await loadDependencies();
  workerInitialized=true;
  post("request-context");
 }catch(error){
  failBeforeSimulation(error);
 }finally{
  workerInitializing=false;
 }
}
// Lords are split between up to four helper Workers. Each Lord stays with one helper for the whole job.
function rivalWorkerCount(){
 if(typeof Worker!=="function")return 1;
 const cores=Math.floor(Number(self.navigator?.hardwareConcurrency)||1);
 return Math.max(1,Math.min(4,cores<=2?cores:cores-1));
}
function splitRivalIndex(index,count){
 const share=(groups,slot)=>groups&&Object.fromEntries(Object.entries(groups).map(([key,ids])=>[key,ids.filter((_,i)=>i%count===slot)]));
 return Array.from({length:count},(_,slot)=>({...index,
  ...(index.subCohortIds?{subCohortIds:share(index.subCohortIds,slot)}:{}),
  ...(index.cohortIds?{cohortIds:share(index.cohortIds,slot)}:{})}));
}
async function startHelpers(count){
 const helpers=[];
 try{
  await Promise.all(Array.from({length:count},()=>new Promise((resolve,reject)=>{
   const helper=new Worker(self.location.href);helpers.push(helper);
   const timer=setTimeout(()=>reject(new Error("A rival helper Worker did not start.")),45000);
   helper.onerror=event=>{clearTimeout(timer);reject(new Error(event.message||"A rival helper Worker failed to load."));};
   helper.onmessage=({data})=>{
    if(data.type==="helper-ready"){clearTimeout(timer);resolve();}
    else if(data.type==="helper-failed"){clearTimeout(timer);reject(new Error(data.message));}
   };
   helper.postMessage({type:"helper-init",runtimeItems:runtimeItemsPresent?runtimeItemParts.join(''):null});
  })));
  return helpers;
 }catch(error){
  helpers.forEach(helper=>helper.terminate());
  console.warn("Running rival Demon Lords on one Worker.",error);
  return null;
 }
}
// Runs the helpers and reports their combined progress to the page as if one Worker did the work.
function runHelpers(helpers,context,header){
 const parts=splitRivalIndex(context.index,helpers.length);
 const turns=new Map(),deltas=[];
 const groupKey=turn=>self.DemonLordSimulation.getScheduledCohortForTurn(turn);
 const totalFor=turn=>(context.index.subCohortIds?.[groupKey(turn)]||[]).length;
 const tally=turn=>{if(!turns.has(turn))turns.set(turn,{done:0,started:0,finished:0});return turns.get(turn);};
 return new Promise((resolve,reject)=>{
  let remaining=helpers.length,failed=false,final=null;
  const stop=()=>helpers.forEach(helper=>helper.terminate());
  const fail=message=>{if(failed)return;failed=true;stop();reject(new Error(message));};
  helpers.forEach((helper,slot)=>{
   helper.onerror=event=>fail(event.message||"A rival helper Worker stopped unexpectedly.");
   helper.onmessage=({data})=>{
    if(failed)return;
    if(data.type==="error")return fail(data.message);
    if(data.type==="actors-saved")return post("actors-saved",{actors:data.actors,day:data.day});
    if(data.type==="lifecycle"){
     const status={...data.status},turn=status.globalTurn;
     const state=tally(turn),total=totalFor(turn)||status.total;
     if(status.stage==="subcohort-start"){if(++state.started>1)return;}
     if(status.stage==="subcohort-complete"){if(++state.finished<helpers.length)return;status.processed=total;status.recordCount=total;}
     if(status.stage==="lord-complete")state.done++;
     if(status.total!==undefined){
      status.total=total;
      if(status.stage!=="subcohort-complete")status.processed=state.done;
      if(status.position!==undefined)status.position=Math.min(total,state.done+(status.stage==="lord-complete"?0:1));
     }
     return postLifecycle(status);
    }
    if(data.type==="progress"){
     const turn=data.progress.globalTurn;
     return post("progress",{progress:{...data.progress,processed:tally(turn).done,total:totalFor(turn)},completed:data.completed});
    }
    if(data.type==="done"){
     if(data.result.diplomacyDelta)deltas.push({...data.result.diplomacyDelta,id:data.result.diplomacyDelta.id+"|w"+slot});
     final=data;helper.terminate();
     if(--remaining===0)resolve({result:{...final.result,diplomacyDelta:null,diplomacyDeltas:deltas},indexMetadata:final.indexMetadata});
    }
   };
   helper.postMessage({type:"helper-run",header,context:{...context,index:parts[slot]}});
  });
 });
}
async function runPreparedSimulation(){
 if(simulationStarted)return;
 if(!workerInitialized||!contextTransferStarted||!workerContext?.index?.ready)
  throw new Error("The rival Worker was asked to start before its dependencies, database, and context were ready.");
 const {index,intelligenceTargets,diplomacyContext,warContext}=workerContext;
 const {targetGlobalTurn,databaseId,seed}=jobHeader;
 if(!databaseId||String(index.databaseId)!==String(databaseId))
  throw new Error("The transferred Worker index does not match its database header.");
 simulationStarted=true;
 postLifecycle({stage:"simulation-starting"});
 try{
  const count=self.isRivalHelper?1:rivalWorkerCount();
  const helpers=count>1?await startHelpers(count):null;
  if(helpers){
   const combined=await runHelpers(helpers,workerContext,jobHeader);
   Object.assign(index,combined.indexMetadata);
   post("done",combined);
   return;
  }
  const result=await runRivalTurns({
   engine:self.GameEngine,simulation:self.DemonLordSimulation,index,targetGlobalTurn,seed,intelligenceTargets,diplomacyContext,warContext,
   io:databaseAdapter(db,databaseId,warContext),
   onRecordsSaved:actors=>post("actors-saved",{actors,day:Math.ceil(Math.max(1,Number(targetGlobalTurn)||1)/3)}),
   onLifecycle:status=>postLifecycle(status),
   onProgress:progress=>post("progress",{progress,completed:{
    lastProcessedGlobalTurn:index.lastProcessedGlobalTurn,lastProcessedDay:index.lastProcessedDay,
    lastProcessedCohort:index.lastProcessedCohort,lastProcessedSubCohort:index.lastProcessedSubCohort}})
  });
  post("done",{result,indexMetadata:{
   lastProcessedGlobalTurn:index.lastProcessedGlobalTurn,lastProcessedDay:index.lastProcessedDay,
   lastProcessedCohort:index.lastProcessedCohort,lastProcessedSubCohort:index.lastProcessedSubCohort,
   schemaVersion:index.schemaVersion
  }});
 }catch(error){
  post("error",{message:String(error?.message||error)});
 }
}

self.onmessage=({data})=>{
 try{
  if(!data||typeof data!=="object")throw new Error("The rival Worker received an invalid transfer message.");
<<<<<<< Updated upstream
=======
  if(data.type==="helper-init"){
   runtimeItemsPresent=data.runtimeItems!==null;
   runtimeItemParts=runtimeItemsPresent?[data.runtimeItems]:[];
   loadDependencies().then(()=>{workerInitialized=true;post("helper-ready");},
    error=>post("helper-failed",{message:String(error?.message||error)}));
   return;
  }
  if(data.type==="helper-run"){
   jobHeader=data.header;workerContext=data.context;contextTransferStarted=true;
   self.isRivalHelper=true;
   void runPreparedSimulation();
   return;
  }
>>>>>>> Stashed changes
  if(data.type==="prepare"){
   if(jobHeader)throw new Error("The rival Worker received a duplicate job header.");
   const job=data.job||{};
   if(!Number.isFinite(Number(job.targetGlobalTurn))||!job.databaseId)
    throw new Error("The rival Worker job header is missing its target turn or database ID.");
   jobHeader={targetGlobalTurn:Math.floor(Number(job.targetGlobalTurn)),databaseId:String(job.databaseId),seed:job.seed};
   postLifecycle({stage:"job-received"});
   post("request-runtime-items");
   return;
  }
  if(data.type==="runtime-items-start"){
   if(!jobHeader||runtimeItemsExpected!==null)throw new Error("The Worker received an out-of-order runtime-item header.");
   const count=Math.floor(Number(data.chunkCount));
   if(!Number.isFinite(count)||count<0||count>MAX_TRANSFER_CHUNKS)
    throw new Error("The Worker received an invalid runtime-item chunk count.");
   runtimeItemsPresent=data.present===true;
   runtimeItemsExpected=count;
   runtimeItemParts=[];
   post("runtime-items-ack",{sequence:-1});
   if(count===0)void initializeWorker();
   return;
  }
  if(data.type==="runtime-items-chunk"){
   if(runtimeItemsExpected===null||workerInitialized)throw new Error("Runtime-item data arrived outside its transfer stage.");
   const sequence=Number(data.sequence);
   if(sequence!==runtimeItemParts.length||sequence>=runtimeItemsExpected||typeof data.value!=="string")
    throw new Error("The Worker received an out-of-order runtime-item chunk.");
   if(data.value.length>32768)throw new Error("A runtime-item chunk exceeded the transfer size limit.");
   runtimeItemParts.push(data.value);
   post("runtime-items-ack",{sequence});
   if(runtimeItemParts.length===runtimeItemsExpected)void initializeWorker();
   return;
  }
  if(data.type==="context-start"){
   if(!workerInitialized||contextTransferStarted)throw new Error("The Worker received an out-of-order context header.");
   contextTransferStarted=true;workerContext={};contextPendingStrings=new Map();contextPacketsReceived=0;
   post("context-ack",{sequence:-1});
   return;
  }
  if(data.type==="context-chunk"){
   if(!contextTransferStarted||!workerContext)throw new Error("Context packets arrived before the context transfer header.");
   const packet=data.packet||{};
   if(Number(packet.sequence)!==contextPacketsReceived)
    throw new Error("The Worker received an out-of-order context packet.");
   if(!Array.isArray(packet.operations)||packet.operations.length>24)
    throw new Error("The Worker received a context packet outside the operation limit.");
   transfer.applyContextPacket(workerContext,packet,contextPendingStrings);
   contextPacketsReceived++;
   post("context-ack",{sequence:packet.sequence});
   return;
  }
  if(data.type==="context-complete"){
   if(!contextTransferStarted||Number(data.packetCount)!==contextPacketsReceived)
    throw new Error("The Worker received an incomplete context transfer marker.");
   if(contextPendingStrings.size)
    throw new Error("The Worker context ended with an incomplete string value.");
   const projectedIndex=workerContext?.index;
   const hasSubCohorts=projectedIndex?.subCohortIds&&typeof projectedIndex.subCohortIds==="object";
   const hasLegacyCohorts=projectedIndex?.cohortIds&&typeof projectedIndex.cohortIds==="object";
   if(!projectedIndex||(!hasSubCohorts&&!hasLegacyCohorts))
    throw new Error("The Worker context is missing the cohort scheduler index.");
   post("context-complete-ack",{packetCount:contextPacketsReceived});
   Promise.resolve().then(()=>runPreparedSimulation()).catch(error=>failBeforeSimulation(error));
   return;
  }
  throw new Error("Unknown rival Worker transfer message: "+String(data.type));
 }catch(error){
  failBeforeSimulation(error);
 }
};
if(typeof importScripts==="function")post("ready");
if(typeof module!=="undefined"&&module.exports)module.exports={openDatabase,databaseAdapter};
