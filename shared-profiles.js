// Thousands of adventurers carry identical personality profiles. Keep one frozen copy of each.
// Frozen profiles cannot be edited in place: to change one, give the adventurer a new object.
(function(){
 const FIELDS=['playstyle','classPersonality','veterancyPersonality'];
 const shared=new Map(),texts=new WeakMap();
 const isProfile=value=>!!value&&typeof value==='object'&&!Array.isArray(value);
 const freeze=value=>{if(value&&typeof value==='object'&&!Object.isFrozen(value)){Object.values(value).forEach(freeze);Object.freeze(value);}return value;};
 function canonical(profile){
  if(texts.has(profile))return profile;
  const text=JSON.stringify(profile);
  let found=shared.get(text);
  if(!found){found=freeze(profile);shared.set(text,found);texts.set(found,text);}
  return found;
 }
 // Visits every object in a tree that has at least one profile field.
 function visit(node,apply){
  if(!node||typeof node!=='object')return;
  if(FIELDS.some(field=>field in node)){apply(node);return;}
  for(const value of Object.values(node))visit(value,apply);
 }
 function share(tree){
  visit(tree,owner=>{for(const field of FIELDS)if(isProfile(owner[field])){const profile=canonical(owner[field]);if(profile!==owner[field])owner[field]=profile;}});
  return tree;
 }
 // Saved form: each profile is written once and adventurers refer to it by number.
 function pack(tree){
  const numbers=new Map(),profiles=[];
  const data=JSON.stringify(tree,(key,value)=>{
   if(!FIELDS.includes(key)||!isProfile(value))return value;
   const text=texts.get(value)??JSON.stringify(value);
   if(!numbers.has(text)){numbers.set(text,profiles.length);profiles.push(text);}
   return numbers.get(text);
  });
  return '{"$profiles":['+profiles.join(',')+'],"$data":'+data+'}';
 }
 // Also reads groups saved before profiles were packed.
 function unpack(text){
  const parsed=JSON.parse(text);
  if(!parsed||!parsed.$profiles)return parsed;
  const profiles=parsed.$profiles.map(canonical);
  visit(parsed.$data,owner=>{for(const field of FIELDS)if(typeof owner[field]==='number')owner[field]=profiles[owner[field]];});
  return parsed.$data;
 }
 window.SharedProfiles={share,pack,unpack};
})();
