// Runs rival Demon Lord turns off the main thread so clicks stay responsive.
// Keep these script versions matched with dev.html.
self.window=self;
const storedItems=new Map();
self.localStorage={getItem:key=>storedItems.get(key)??null,setItem:(key,value)=>storedItems.set(key,String(value))};
const SAVE_DB_NAME='three-factions-saves',SAVE_DB_VERSION=1,SAVE_DB_STORE='saveRecords';

function openDatabase(){
 return new Promise((resolve,reject)=>{
  const request=indexedDB.open(SAVE_DB_NAME,SAVE_DB_VERSION);
  request.onsuccess=()=>resolve(request.result);
  request.onerror=()=>reject(request.error||new Error('Could not open the save database.'));
 });
}
function databaseAdapter(db,databaseId,warContext={}){
 const key=id=>self.DemonLordSimulation.recordKey(databaseId,id);
 const run=(mode,work)=>new Promise((resolve,reject)=>{
  const tx=db.transaction(SAVE_DB_STORE,mode),result=work(tx.objectStore(SAVE_DB_STORE));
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

let db=null;
self.onmessage=async({data})=>{
 const {index,targetGlobalTurn,databaseId,seed,runtimeItems,intelligenceTargets,diplomacyContext,warContext={}}=data;
 const postLifecycle=status=>self.postMessage({type:"lifecycle",status});
 try{
  postLifecycle({stage:"job-received"});
  // Items registered during play must exist before items.js reads them.
  if(runtimeItems)storedItems.set('wotf.runtimeItems.v1',runtimeItems);
  importScripts('items.js?v=prisoner-management-20261225-1');
  importScripts('class-skill-profiles.js?v=class-skill-redesign-20261227-1','skill-system.js?v=class-skill-redesign-20261227-1','character-names.js?v=named-adventurers-1',
   'class-catalogue.js?v=raid-leadership-2','data/monster_catalogue.js?v=creature-health-rebalance-20261226-1',
   'data/race_monster_catalogue.js?v=creature-health-rebalance-20261226-1','engine.js?v=rival-battle-progression-20261226-1',
   'demon-lord-simulation.js?v=rival-lifecycle-progress-20261227-1','rival-runner.js?v=rival-lifecycle-progress-20261227-1');
  await Promise.all([self.GameClassCatalogReady,self.GameCharacterNameDataReady]);
  postLifecycle({stage:"dependencies-ready"});
  db=await openDatabase();
  postLifecycle({stage:"database-ready"});
 }catch(error){self.postMessage({type:'load-failed',message:String(error?.message||error)});return;}
 try{
  postLifecycle({stage:"simulation-starting"});
  const result=await runRivalTurns({
   engine:self.GameEngine,simulation:self.DemonLordSimulation,index,targetGlobalTurn,seed,intelligenceTargets,diplomacyContext,
   io:databaseAdapter(db,databaseId,warContext),
   onRecordsSaved:actors=>self.postMessage({type:'actors-saved',actors,day:Math.ceil(Math.max(1,Number(targetGlobalTurn)||1)/3)}),
   onLifecycle:status=>postLifecycle(status),
   onProgress:progress=>self.postMessage({type:'progress',progress,completed:{
    lastProcessedGlobalTurn:index.lastProcessedGlobalTurn,lastProcessedDay:index.lastProcessedDay,
    lastProcessedCohort:index.lastProcessedCohort,lastProcessedSubCohort:index.lastProcessedSubCohort}})
  });
  self.postMessage({type:'done',result,index});
 }catch(error){self.postMessage({type:'error',message:String(error?.message||error),index});}
};
self.postMessage({type:'ready'});
if(typeof module!=="undefined"&&module.exports)module.exports={openDatabase,databaseAdapter};
