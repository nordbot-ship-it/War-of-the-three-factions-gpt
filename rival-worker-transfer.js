(function(root,factory){
 const api=factory();
 if(typeof module!=="undefined"&&module.exports)module.exports=api;
 if(root)root.RivalWorkerTransfer=api;
})(typeof self!=="undefined"?self:typeof window!=="undefined"?window:globalThis,function(){
 "use strict";
 const DEFAULT_MAX_OPERATIONS=24;
 const DEFAULT_MAX_STRING_CHARS=16384;
 function isPlainObject(value){
  const prototype=Object.getPrototypeOf(value);
  return prototype===null||Object.getPrototypeOf(prototype)===null;
 }

 function cloneJsonData(value,seen=new WeakSet()){
  if(value===null||typeof value!=="object")return value;
  if(seen.has(value))throw new TypeError("Worker transfer data must not contain circular references.");
  seen.add(value);
  let copy;
  if(Array.isArray(value)){
   copy=value.map(item=>cloneJsonData(item,seen));
  }else{
   const prototype=Object.getPrototypeOf(value);
   if(prototype!==Object.prototype&&prototype!==null)
    throw new TypeError("Worker transfer data must contain only plain objects and arrays.");
   copy={};
   for(const key of Object.keys(value))
    Object.defineProperty(copy,key,{value:cloneJsonData(value[key],seen),enumerable:true,writable:true,configurable:true});
  }
  seen.delete(value);
  return copy;
 }

 function projectIndex(index,databaseId){
  if(!index||typeof index!=="object")throw new TypeError("A ready Demon Lord cohort index is required for the Worker.");
  const projected={ready:index.ready===true,databaseId:String(databaseId||index.databaseId||index.storageSetId||"")};
  if(!projected.databaseId)throw new Error("The Worker cohort projection requires a database ID.");
  for(const key of ["schemaVersion","lastProcessedGlobalTurn","lastProcessedDay","lastProcessedCohort",
   "lastProcessedSubCohort","cohortIds","subCohortIds","cohortCounts","subCohortCounts"]){
   if(Object.prototype.hasOwnProperty.call(index,key)&&index[key]!==undefined)
    projected[key]=cloneJsonData(index[key]);
  }
  return projected;
 }

 function chunkString(value,maxChars=DEFAULT_MAX_STRING_CHARS){
  const source=String(value??"");
  const limit=Math.max(2,Math.floor(Number(maxChars)||DEFAULT_MAX_STRING_CHARS));
  const chunks=[];
  for(let start=0;start<source.length;){
   let end=Math.min(source.length,start+limit);
   if(end<source.length){
    const last=source.charCodeAt(end-1),next=source.charCodeAt(end);
    if(last>=0xD800&&last<=0xDBFF&&next>=0xDC00&&next<=0xDFFF)end--;
   }
   chunks.push(source.slice(start,end));
   start=end;
  }
  return chunks;
 }

 function* createContextPackets(value,options={}){
  const maxOperations=Math.max(1,Math.floor(Number(options.maxOperations)||DEFAULT_MAX_OPERATIONS));
  const maxStringChars=Math.max(2,Math.floor(Number(options.maxStringChars)||DEFAULT_MAX_STRING_CHARS));
  const active=new WeakSet();
  const stack=[{type:"value",path:[],value}];
  let operations=[],sequence=0;
  const pushOperation=operation=>operations.push(operation);
  const flush=()=>{
   const packet={sequence:sequence++,operations};
   operations=[];
   return packet;
  };
  while(stack.length){
   const task=stack.pop();
   if(task.type==="array-next"){
    if(task.index<task.value.length){
     stack.push({...task,index:task.index+1});
     stack.push({type:"value",path:[...task.path,task.index],value:task.value[task.index]});
    }else active.delete(task.value);
   }else if(task.type==="object-next"){
    if(task.index<task.keys.length){
     const key=task.keys[task.index];
     stack.push({...task,index:task.index+1});
     stack.push({type:"value",path:[...task.path,key],value:task.value[key]});
    }else active.delete(task.value);
   }else if(task.type==="operation"){
    pushOperation(task.operation);
   }else{
    const item=task.value,path=task.path;
    if(Array.isArray(item)){
     if(active.has(item))throw new TypeError("Worker transfer data must not contain circular references.");
     active.add(item);
     pushOperation({kind:"array",path,length:item.length});
     if(item.length)stack.push({type:"array-next",path,value:item,index:0});
     else active.delete(item);
    }else if(item!==null&&typeof item==="object"){
     if(!isPlainObject(item))
      throw new TypeError("Worker transfer data must contain only plain objects and arrays.");
     if(active.has(item))throw new TypeError("Worker transfer data must not contain circular references.");
     active.add(item);
     const keys=Object.keys(item);
     pushOperation({kind:"object",path});
     if(keys.length)stack.push({type:"object-next",path,value:item,keys,index:0});
     else active.delete(item);
    }else if(typeof item==="string"&&item.length>maxStringChars){
     const chunks=chunkString(item,maxStringChars);
     pushOperation({kind:"string-start",path,length:item.length,chunkCount:chunks.length});
     for(let i=chunks.length-1;i>=0;i--)
      stack.push({type:"operation",operation:{kind:"string-part",path,index:i,value:chunks[i]}});
    }else{
     if(typeof item==="function"||typeof item==="symbol")
      throw new TypeError("Worker transfer data contains an unsupported value.");
     pushOperation({kind:"value",path,value:item});
    }
   }
   if(operations.length>=maxOperations)yield flush();
  }
  if(operations.length)yield flush();
 }

 function assignPath(root,path,value){
  if(!Array.isArray(path))throw new TypeError("A Worker context operation requires a path.");
  if(path.length===0){
   if(value&&typeof value==="object"&&!Array.isArray(value)){
    for(const key of Object.keys(root))delete root[key];
    for(const key of Object.keys(value))Object.defineProperty(root,key,{value:value[key],enumerable:true,writable:true,configurable:true});
   }
   return root;
  }
  let parent=root;
  for(let i=0;i<path.length-1;i++){
   const key=path[i],next=path[i+1];
   if(parent[key]===null||typeof parent[key]!=="object")
    Object.defineProperty(parent,key,{value:typeof next==="number"?[]:{},enumerable:true,writable:true,configurable:true});
   parent=parent[key];
  }
  Object.defineProperty(parent,path[path.length-1],{value,enumerable:true,writable:true,configurable:true});
  return root;
 }

 function applyContextPacket(root,packet,pendingStrings=new Map()){
  if(!root||typeof root!=="object"||Array.isArray(root))throw new TypeError("The Worker context root must be an object.");
  if(!packet||!Array.isArray(packet.operations))throw new TypeError("A Worker context packet must contain operations.");
  for(const operation of packet.operations){
   if(operation.kind==="object"){
    if(operation.path.length)assignPath(root,operation.path,{});
   }else if(operation.kind==="array"){
    assignPath(root,operation.path,new Array(Math.max(0,Math.floor(Number(operation.length)||0))));
   }else if(operation.kind==="value"){
    assignPath(root,operation.path,operation.value);
   }else if(operation.kind==="string-start"){
    const key=JSON.stringify(operation.path);
    pendingStrings.set(key,{path:operation.path,length:operation.length,parts:new Array(operation.chunkCount),received:0});
   }else if(operation.kind==="string-part"){
    const key=JSON.stringify(operation.path),pending=pendingStrings.get(key);
    if(!pending)throw new Error("A Worker context string chunk arrived without its header.");
    if(!Number.isInteger(operation.index)||operation.index<0||operation.index>=pending.parts.length)
     throw new Error("A Worker context string chunk had an invalid sequence.");
    if(pending.parts[operation.index]===undefined){
     pending.parts[operation.index]=operation.value;
     pending.received++;
    }
    if(pending.received===pending.parts.length){
     const assembled=pending.parts.join("");
     if(assembled.length!==pending.length)throw new Error("A Worker context string did not reassemble to its declared length.");
     assignPath(root,pending.path,assembled);
     pendingStrings.delete(key);
    }
   }else{
    throw new Error("Unknown Worker context operation: "+String(operation.kind));
   }
  }
  return root;
 }

 return Object.freeze({DEFAULT_MAX_OPERATIONS,DEFAULT_MAX_STRING_CHARS,projectIndex,chunkString,createContextPackets,applyContextPacket});
});
