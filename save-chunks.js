// Stores each named-adventurer group as its own record, so a save only writes groups that changed.
// Older saves (everything in one record) still load unchanged.
(function(){
 const PREFIX='savechunk:',REFS='savechunk_refs';
 const orderOf=save=>save.dungeonState.state.world.order;
 const request=r=>new Promise((resolve,reject)=>{r.onsuccess=()=>resolve(r.result);r.onerror=()=>reject(r.error);});
 async function hash(text){
  const bytes=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(text));
  return Array.from(new Uint8Array(bytes),b=>b.toString(16).padStart(2,'0')).join('');
 }
 // Puts the groups back into a snapshot, producing the old single-record layout.
 function inflate(save){
  const {adventurerParts,...whole}=save;
  if(adventurerParts)orderOf(whole).namedAdventurers=Object.fromEntries(Object.entries(adventurerParts).map(([group,text])=>[group,window.SharedProfiles.unpack(text)]));
  return whole;
 }
 // One transaction writes new groups, the save and the reference list, then drops unused groups.
 // If any step fails, the previous saves stay as they were.
 async function write(db,storeName,key,save){
  const {adventurerParts,...record}=save,chunks=new Map(),groups={};
  for(const [group,text] of Object.entries(adventurerParts||{})){
   const id=await hash(text);groups[group]=id;chunks.set(PREFIX+id,text);
  }
  if(adventurerParts)record.adventurerChunks=groups;
  await new Promise((resolve,reject)=>{
   const tx=db.transaction(storeName,'readwrite'),store=tx.objectStore(storeName);
   tx.oncomplete=resolve;
   tx.onerror=tx.onabort=()=>reject(tx.error||new Error('Save write was aborted.'));
   const existing=store.getAllKeys(IDBKeyRange.bound(PREFIX,PREFIX+'\uffff'));
   existing.onsuccess=()=>{
    const refsRequest=store.get(REFS);
    refsRequest.onsuccess=()=>{
     const stored=new Set(existing.result),refs=refsRequest.result?.value||{};
     for(const [id,value] of chunks)if(!stored.has(id))store.put({id,value});
     refs[key]=Object.values(groups).map(id=>PREFIX+id);
     store.put({id:key,value:record});
     store.put({id:REFS,value:refs});
     const used=new Set(Object.values(refs).flat());
     for(const id of stored)if(!used.has(id))store.delete(id);
    };
   };
  });
 }
 async function hydrate(db,storeName,save){
  if(!save?.adventurerChunks)return save;
  const store=db.transaction(storeName,'readonly').objectStore(storeName);
  const parts=await Promise.all(Object.entries(save.adventurerChunks).map(async([group,id])=>{
   const found=await request(store.get(PREFIX+id));
   if(!found)throw new Error('This save is missing adventurer data ('+group+').');
   return [group,found.value];
  }));
  const {adventurerChunks,...record}=save;
  return inflate({...record,adventurerParts:Object.fromEntries(parts)});
 }
 window.SaveChunks={inflate,write,hydrate};
})();
