(function(){
 "use strict";
 const byId=id=>document.getElementById(id);
 let selectedCountryId=null,activeTab="countries",searchText="",flashMessage="",flashError=false,lastMessage="",actionPending=false;
 const countryOrder=["neutral","chaos","order"];
 const label=value=>String(value??"—").replace(/_/g," ").replace(/\b\w/g,c=>c.toUpperCase());
 const esc=value=>String(value??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
 const number=value=>Math.max(0,Math.floor(Number(value)||0)).toLocaleString();
 const pct=value=>Math.max(0,Math.min(100,Number(value)||0));
 const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
 const factionOf=value=>{
  const f=String(value||"neutral").toLowerCase().replace(/[ _-]/g,"");
  return ["chaos","demonlord","you"].includes(f)?"chaos":f==="order"?"order":"neutral";
 };
 const factionName=f=>({chaos:"Chaos",order:"Order",neutral:"Neutral"}[factionOf(f)]||"Neutral");
 const factionClass=f=>factionOf(f);
 const traitNames={ambition:"Ambition",greed:"Greed",aggression:"Aggression",caution:"Caution",diplomacy:"Diplomacy",loyalty:"Loyalty",deceitfulness:"Deceitfulness",fearfulness:"Fearfulness",independence:"Independence",pragmatism:"Pragmatism"};
 const goalNames={
  preserve_nation:"Preserve the nation",seek_chaos_protection:"Seek Chaos protection",secure_trade:"Secure trade",balance_powers:"Balance regional powers",protect_independence:"Protect independence",strengthen_defenses:"Strengthen defenses",
  preserve_order:"Preserve Order",contain_chaos:"Contain Chaos",secure_borders:"Secure borders",maintain_unity:"Maintain unity",undermine_rival:"Undermine a rival",expand_influence:"Expand influence",
  strengthen_chaos:"Strengthen Chaos",undermine_order:"Undermine Order",secure_resources:"Secure resources",maintain_autonomy:"Maintain autonomy",protect_subjects:"Protect subject states"
 };
 const treatyNames={trade_agreement:"Trade Agreement",open_borders:"Open Borders",cultural_exchange:"Cultural Exchange",mutual_assistance:"Mutual Assistance",protection_pact:"Protection Pact",vassalage:"Political Vassalage"};
 const treatyDescriptions={
  trade_agreement:"Peaceful commercial ties; improves the relationship gradually.",
  open_borders:"Allows authorized foreign adventurers to enter the country.",
  cultural_exchange:"Builds personal familiarity and diplomatic bonds between the leaders.",
  mutual_assistance:"A recorded aid commitment. It does not dispatch troops or resolve battles.",
  protection_pact:"A political protection promise; does not change the country's faction alignment.",
  vassalage:"The country recognizes Chaos sovereignty and becomes politically aligned with Chaos."
 };
 function currentState(){try{return typeof state!=="undefined"?state:null}catch{return null}}
 function latestIntelFacts(dossier){
  const facts=Array.isArray(dossier?.facts)?dossier.facts:[];
  const byKey=new Map();
  for(const fact of facts)if(fact?.key)byKey.set(String(fact.key),fact);
  return [...byKey.values()];
 }
 function hasDirectContact(ctx,country){
  const id=String(country?.id||"");
  return !!(country?.diplomatic?.embassy||
   (ctx.diplomacy?.treaties||[]).some(item=>String(item.countryId)===id)||
   (ctx.diplomacy?.history||[]).some(item=>String(item.countryId)===id)||
   (ctx.diplomacy?.proposals||[]).some(item=>String(item.countryId||item.fromCountryId)===id));
 }
 function getContext(){
  const outer=currentState(),inner=outer?.dungeonState||null,world=inner?.world||{},registry=world?.order?.namedAdventurers||null,diplomacy=world?.diplomacy||null;
  const intel=world?.intelligence?.demonLord||{},rawDossiers=intel.dossiers||{};
  const countryDossiers={...(rawDossiers.countries||{})},partyDossiers={...(rawDossiers.parties||{})};
  // Older saves may contain completed field reports without their matching dossier entry.
  for(const report of intel.reports||[]){
   const targetType=String(report.targetType||""),targetId=String(report.targetId||"");
   if(!targetId||!Array.isArray(report.facts))continue;
   const destination=targetType==="country"?countryDossiers:targetType==="party"?partyDossiers:null;
   if(!destination)continue;
   const hasIdentity=report.facts.some(f=>f?.key===(targetType==="country"?"country_identity":"party_identity"));
   if(!hasIdentity)continue;
   const previous=destination[targetId]||{id:targetId,name:report.title||targetId,level:0,facts:[],confidence:0,lastUpdatedTurn:0};
   destination[targetId]={...previous,level:Math.max(Number(previous.level)||0,Number(report.intelligenceLevel)||1),confidence:Math.max(Number(previous.confidence)||0,Number(report.confidence)||0),lastUpdatedTurn:Math.max(Number(previous.lastUpdatedTurn)||0,Number(report.turn)||0),facts:[...(previous.facts||[]),...report.facts]};
  }
  const mapCountries=outer?.world?.countries?.countries||[];
  const registryCountries=registry?.countries||{};
  const ids=new Set([...mapCountries.map(c=>String(c.id)),...Object.keys(registryCountries)]);
  const countries=[...ids].map(id=>{
   const map=mapCountries.find(c=>String(c.id)===id)||{};
   const record=registryCountries[id]||{};
   const dossier=countryDossiers[id]||null,facts=latestIntelFacts(dossier);
   const identity=facts.find(f=>f.key==="country_identity");
   const dc=diplomacy?.countries?.[id]||{};
   return {...map,...record,id,name:String(identity?.value||""),displayName:String(identity?.value||""),
    origin:"",population:{},territoryIds:[],
    leaderId:record.leaderId||record.governmentHeadId||null,
    factionAlignment:factionOf(dc.factionAlignment||record.factionAlignment||"neutral"),diplomatic:dc,
    intelDossier:dossier,intelFacts:facts,intelName:String(identity?.value||"")};
  }).filter(c=>c.leaderId&&c.intelName);
  const knownParties=Object.entries(partyDossiers).map(([id,dossier])=>{
   const facts=latestIntelFacts(dossier),identity=facts.find(f=>f.key==="party_identity");
   return {id:String(id),name:String(identity?.value||""),dossier,facts};
  }).filter(p=>p.name).sort((a,b)=>a.name.localeCompare(b.name));
  return {outer,inner,world,registry,diplomacy,countries,intelDossiers:{countries:countryDossiers,parties:partyDossiers},knownParties};
 }
 function leaderFor(ctx,country){return ctx.registry?.governmentHeads?.[country.leaderId]||ctx.registry?.adventurers?.[country.leaderId]||null}
 function relationRecord(ctx,fromId,toId){
  return ctx.inner?.relationships?.[String(fromId)+"::"+String(toId)]||null;
 }
 function diplomacyHash(value){
  const source=String(value??"");let hash=2166136261;
  for(let i=0;i<source.length;i++){hash^=source.charCodeAt(i);hash=Math.imul(hash,16777619);}
  return hash>>>0;
 }
 function diplomacySeed(ctx,key){return diplomacyHash(String(ctx.inner?.meta?.seed||1)+"|"+String(key));}
 function diplomacyOffset(ctx,key,spread){const width=Math.max(0,Math.floor(Number(spread)||0));return (diplomacySeed(ctx,key)%(width*2+1))-width;}
 function leaderTrait(leader,key){return clamp(Number(leader?.nationalLeadership?.traits?.[key]??50),0,100);}
 function leaderGoals(leader){return [...new Set([leader?.nationalLeadership?.primaryGoal,...(leader?.nationalLeadership?.secondaryGoals||[])].filter(Boolean).map(String))];}
 function playerGoalAffinity(leader){
  const scores={seek_chaos_protection:18,strengthen_chaos:10,undermine_order:7,secure_resources:5,preserve_nation:3,secure_trade:2,protect_subjects:4,maintain_autonomy:0,balance_powers:1,protect_independence:-2,undermine_rival:2,contain_chaos:-12,preserve_order:-8,maintain_unity:-2,secure_borders:0,strengthen_defenses:1,expand_influence:0};
  return leaderGoals(leader).reduce((sum,goal,index)=>sum+(scores[goal]||0)*(index===0?1:.45),0);
 }
 function defaultRelation(ctx,fromId,toId){
  const from=fromId==="player"?null:ctx.countries.find(c=>c.leaderId===fromId),to=toId==="player"?null:ctx.countries.find(c=>c.leaderId===toId);
  if(!from&&!to)return {trust:50,bond:10};
  if(from&&to){
   const a=leaderFor(ctx,from),b=leaderFor(ctx,to),compatibility=leaderPairCompatibilityFor(ctx,fromId,toId);
   const trust=46+(leaderTrait(a,"diplomacy")-50)*.16+(leaderTrait(a,"pragmatism")-50)*.10+(leaderTrait(a,"loyalty")-50)*.08
    -(leaderTrait(a,"deceitfulness")-50)*.12-(leaderTrait(a,"aggression")-50)*.06+(leaderTrait(b,"loyalty")-50)*.08
    -(leaderTrait(b,"deceitfulness")-50)*.08+compatibility.trust+diplomacyOffset(ctx,fromId+"->"+toId+"|initial-trust",7);
   const bond=12+(leaderTrait(a,"diplomacy")+leaderTrait(b,"diplomacy")-100)*.04+(leaderTrait(a,"loyalty")+leaderTrait(b,"loyalty")-100)*.035
    +compatibility.bond+diplomacyOffset(ctx,fromId+"->"+toId+"|initial-bond",3);
   return {trust:clamp(Math.round(trust),0,100),bond:clamp(Math.round(bond),0,100)};
  }
  if(from){
   const leader=leaderFor(ctx,from),affinity=playerGoalAffinity(leader);
   return {
    trust:clamp(Math.round(46+(leaderTrait(leader,"diplomacy")-50)*.14+(leaderTrait(leader,"pragmatism")-50)*.10+(leaderTrait(leader,"loyalty")-50)*.07
     -(leaderTrait(leader,"deceitfulness")-50)*.11-(leaderTrait(leader,"aggression")-50)*.035+affinity+diplomacyOffset(ctx,fromId+"->player|initial-trust",6)),0,100),
    bond:clamp(Math.round(8+Math.max(0,affinity)*.55+(leaderTrait(leader,"loyalty")-50)*.04+(leaderTrait(leader,"diplomacy")-50)*.03
     +diplomacyOffset(ctx,fromId+"->player|initial-bond",3)),0,100)
   };
  }
  const leader=leaderFor(ctx,to),affinity=playerGoalAffinity(leader);
  return {
   trust:clamp(Math.round(50+(leaderTrait(leader,"loyalty")-50)*.08-(leaderTrait(leader,"deceitfulness")-50)*.12+(leaderTrait(leader,"diplomacy")-50)*.03
    +affinity*.30+diplomacyOffset(ctx,"player->"+toId+"|initial-trust",5)),0,100),
   bond:clamp(Math.round(8+Math.max(0,affinity)*.20+(leaderTrait(leader,"loyalty")-50)*.02+diplomacyOffset(ctx,"player->"+toId+"|initial-bond",2)),0,100)
  };
 }
 function leaderPairCompatibilityFor(ctx,fromId,toId){
  const left=leaderGoals(leaderFor(ctx,ctx.countries.find(c=>c.leaderId===fromId))),right=leaderGoals(leaderFor(ctx,ctx.countries.find(c=>c.leaderId===toId)));
  const shared=left.filter(goal=>right.includes(goal)).length,conflicts=[["strengthen_chaos","contain_chaos"],["preserve_order","undermine_order"]];
  let tension=0;for(const [a,b] of conflicts)if((left.includes(a)&&right.includes(b))||(left.includes(b)&&right.includes(a)))tension++;
  const fromCountry=ctx.countries.find(c=>c.leaderId===fromId),toCountry=ctx.countries.find(c=>c.leaderId===toId);
  const sharedNeighbors=(fromCountry?.neighborIds||[]).filter(id=>(toCountry?.neighborIds||[]).includes(id)).length;
  return {trust:Math.min(16,shared*8)+Math.min(6,sharedNeighbors*2)-tension*12,bond:Math.min(20,shared*11)+Math.min(4,sharedNeighbors*2)-tension*8};
 }
 function fearRecord(ctx,fromId,toId){
  const key=String(fromId)+"::"+String(toId),stored=ctx.diplomacy?.fearRelations?.[key];
  if(Number.isFinite(Number(stored)))return Number(stored);
  const from=fromId==="player"?null:ctx.countries.find(c=>c.leaderId===fromId),to=toId==="player"?null:ctx.countries.find(c=>c.leaderId===toId);
  if(!from&&!to)return 0;
  if(from&&!to){
   const leader=leaderFor(ctx,from),rankIndex=Math.max(0,["F","E","D","C","B","A","S","S+","SS","SSR"].indexOf(String(ctx.inner?.player?.rank||"E").toUpperCase()));
   const level=Math.max(1,Number(ctx.inner?.player?.level)||1),activeForces=(ctx.inner?.units||[]).filter(unit=>unit.status==="active"&&Number(unit.hp)>0).reduce((sum,unit)=>sum+Math.max(1,Number(unit.count)||1),0);
   const subjects=(ctx.inner?.vassals||[]).filter(vassal=>vassal.status!=="dead"&&vassal.status!=="released").length;
   return clamp(Math.round(22+Math.min(18,(level-1)*.12)+rankIndex*1.8+Math.min(8,activeForces*.35)+Math.min(5,subjects*.5)+(leaderTrait(leader,"fearfulness")-50)*.12),0,100);
  }
  if(!from&&to)return 0;
  const a=leaderFor(ctx,from),b=leaderFor(ctx,to);
  let fear=4;if((from.neighborIds||[]).includes(to.id))fear+=14;
  const power=country=>Math.sqrt(Math.max(1,Number(country?.territoryCount)||1)*Math.max(1,Number(country?.currentPopulation??country?.startingPopulation)||1));
  fear+=Math.min(40,Math.max(0,Math.round((power(to)/Math.max(1,power(from))-1)*32)));
  fear+=(leaderTrait(a,"fearfulness")-50)*.12+(leaderTrait(b,"aggression")-50)*.10+(leaderTrait(b,"ambition")-50)*.04;
  return clamp(Math.round(fear),0,100);
 }
 function relation(ctx,fromId,toId){
  const value=relationRecord(ctx,fromId,toId)||defaultRelation(ctx,fromId,toId);
  const trust=clamp(Number(value.trust)||0,0,100),bond=clamp(Number(value.bond)||0,0,100),fear=clamp(fearRecord(ctx,fromId,toId),0,100);
  return {trust,bond,fear,trustRank:rankName(trust,"trust"),bondRank:rankName(bond,"bond"),fearRank:fearName(fear)};
 }
 function rankName(value,type){
  const tiers=type==="trust"?[[0,9,"Hostile"],[10,24,"Disobedient"],[25,39,"Unreliable"],[40,54,"Neutral"],[55,69,"Reliable"],[70,84,"Loyal"],[85,100,"Devoted"]]:[[0,19,"Acquaintance"],[20,39,"Familiar"],[40,59,"Friendly"],[60,79,"Close"],[80,100,"Soul Bound"]];
  return tiers.find(([lo,hi])=>value>=lo&&value<=hi)?.[2]||"Neutral";
 }
 function fearName(value){return [[0,9,"Unconcerned"],[10,24,"Wary"],[25,39,"Uneasy"],[40,59,"Afraid"],[60,79,"Terrified"],[80,100,"Broken"]].find(([lo,hi])=>value>=lo&&value<=hi)?.[2]||"Unconcerned"}
 function trustBondFearCards(rel){
  return [["trust","Trust",rel.trust,rel.trustRank],["bond","Bond",rel.bond,rel.bondRank],["fear","Fear",rel.fear,rel.fearRank]].map(([cls,name,value,rank])=>
   '<div class="dip-meter '+cls+'"><div class="dip-meter-head"><span>'+name+'</span><strong>'+Math.round(value)+'/100</strong></div><div class="dip-track"><span style="width:'+pct(value)+'%"></span></div><div class="dip-tier">'+esc(rank)+'</div></div>'
  ).join("");
 }
 function sendAction(action){
  const ctx=getContext(),frame=byId("dungeonFrame");
  if(!ctx.inner||!frame?.contentWindow){setFlash("The world simulation is not connected yet.",true);return}
  if(actionPending){return}
  actionPending=true;
  document.querySelectorAll("[data-dip-action]").forEach(button=>button.disabled=true);
  frame.contentWindow.postMessage({type:"diplomacy-action",action},"*");
 }
 function setFlash(message,error=false){
  flashMessage=String(message||"");flashError=!!error;
  const content=byId("diplomacyContent");
  if(content){
   const existing=content.querySelector(".dip-flash");
   if(existing){existing.className="dip-flash"+(flashError?" error":"");existing.textContent=flashMessage;}
   else render();
  }
 }
 function countryStatus(country){
  const dc=country.diplomatic||{};
  if(dc.subjectStatus==="vassal")return "Chaos Vassal";
  if(dc.protectionPact)return "Protected by Chaos";
  return dc.status==="independent"?"Independent":label(dc.status||"independent");
 }
 function factionPopulation(country){
  const p=country.population||{};
  return {chaos:Number(p.chaos)||0,order:Number(p.order)||0,neutral:Number(p.neutral)||0,total:Number(p.total)||(Number(p.chaos)||0)+(Number(p.order)||0)+(Number(p.neutral)||0)};
 }
 function formatAmount(n){return number(n)}
 function getSelected(ctx){
  if(!ctx.countries.length)return null;
  let selected=ctx.countries.find(c=>c.id===selectedCountryId);
  if(!selected){selected=ctx.countries[0];selectedCountryId=selected.id}
  return selected;
 }
 function renderRules(){
  return '<div class="dip-rules">'+
   '<div class="dip-rule"><strong>Chaos Victory</strong><span>If Chaos eliminates Order, all remaining Order and Neutral populations are eliminated.</span></div>'+
   '<div class="dip-rule"><strong>Order Victory</strong><span>If Order eliminates Chaos, all Chaos population is eliminated.</span></div>'+
   '<div class="dip-rule"><strong>Neutral Victory</strong><span>If Neutral wins, all three factions survive.</span></div>'+
   '<div class="dip-rule warning"><strong>World Mortality</strong><span>At least 50% of the world population must die by game end. Otherwise every faction loses and all sides die.</span></div>'+
   '<div class="dip-rule"><strong>Political Independence</strong><span>Faction alignment does not determine a ruler’s personal Trust, Bond or Fear. A Neutral or Order-aligned country can independently cooperate with Chaos.</span></div>'+
   '<div class="dip-rule"><strong>Chaos Vassal Protection</strong><span>Accepted political vassalage reclassifies that country as Chaos for victory accounting. A protection pact alone does not change faction alignment.</span></div>'+
  '</div>';
 }
 function renderResources(ctx){
  const player=ctx.inner?.player||{},inv=ctx.inner?.inventory||{},materials=inv.materials||{};
  const bits=[
   ["AP",formatAmount(player.ap??0)],["Gold",formatAmount(inv.gold??0)],["Silver",formatAmount(inv.silver??0)],["Copper",formatAmount(inv.copper??0)],
   ["Herb",formatAmount(materials.herb??0)],["Iron",formatAmount(materials.iron??0)],["Hide",formatAmount(materials.hide??0)],["Wood",formatAmount(materials.wood??0)]
  ];
  const target=byId("diplomacyResourceSummary");
  if(target)target.innerHTML=bits.map(([k,v])=>'<span class="dip-resource">'+esc(k)+': <b>'+esc(v)+'</b></span>').join("");
 }
 function renderCountryList(ctx,selected){
  const list=byId("diplomacyCountryList"),visible=ctx.countries.filter(c=>c.name.toLowerCase().includes(searchText));
  if(!list)return;
  if(!visible.length){list.innerHTML='<div class="dip-empty">No identified countries match that search. Your character only sees countries confirmed by field intelligence.</div>';return}
  list.innerHTML=visible.sort((a,b)=>a.name.localeCompare(b.name)).map(c=>{
   const dossier=c.intelDossier||{},level=Math.max(1,Number(dossier.level)||1),confidence=Math.max(0,Number(dossier.confidence)||0);
   return '<div style="display:flex;gap:4px"><button type="button" style="flex:1" class="dip-country-row '+(selected?.id===c.id?"active":"")+'" data-dip-country="'+esc(c.id)+'"><span><span class="dip-country-name">'+esc(c.name)+'</span><span class="dip-country-meta">Field intelligence · Level '+level+'/5 · '+confidence+'% confidence</span></span><span class="dip-country-state">'+(hasDirectContact(ctx,c)?"Contact":"Intel")+'</span></button><button type="button" data-dip-info="'+esc(c.id)+'" aria-label="More info about '+esc(c.name)+'" title="More info">⋮</button></div>';
  }).join("");
 }
 function renderTraitGrid(leader){
  const traits=leader?.nationalLeadership?.traits||{};
  const list=Object.entries(traitNames);
  return '<div class="dip-traits">'+list.map(([key,name])=>{
   const value=clamp(Number(traits[key])||50,0,100);
   return '<div class="dip-trait"><span>'+esc(name)+'</span><b>'+value+'</b><div class="dip-trait-track"><i style="width:'+value+'%"></i></div></div>';
  }).join("")+'</div>';
 }
 function renderNeighbors(ctx,country){
  const neighbors=(country.neighborIds||[]).map(id=>ctx.countries.find(c=>c.id===id)).filter(Boolean).slice(0,12);
  if(!neighbors.length)return '<div class="dip-empty">No bordering countries recorded.</div>';
  return '<div class="dip-neighbor-list">'+neighbors.map(n=>{
   const leader=leaderFor(ctx,n),r=relation(ctx,country.leaderId,n.leaderId),f=factionOf(n.factionAlignment);
   return '<button class="dip-neighbor" type="button" data-dip-country="'+esc(n.id)+'"><b>'+esc(n.name)+'</b><br><span>'+esc(factionName(f))+' · '+esc(r.trustRank)+' / '+esc(r.fearRank)+'</span></button>';
  }).join("")+'</div>';
 }
 function renderCountryTreaties(ctx,country){
  const active=(ctx.diplomacy?.treaties||[]).filter(t=>t.countryId===country.id&&t.status==="active");
  if(!active.length)return '<div class="dip-empty">No active agreements.</div>';
  return '<div class="dip-treaty-list">'+active.map(t=>{
   const duration=t.expiresDay?("Expires day "+number(t.expiresDay)):"No expiration";
   return '<div class="dip-list-row"><div><strong>'+esc(treatyNames[t.type]||label(t.type))+(t.secret?' · Secret':'')+'</strong><p>'+esc(treatyDescriptions[t.type]||"Diplomatic agreement")+' · '+esc(duration)+'</p></div><button type="button" class="dip-button-danger" data-dip-action="revoke-treaty" data-treaty-id="'+esc(t.id)+'">Terminate</button></div>';
  }).join("")+'</div>';
 }
 function renderActions(ctx,country){
  const dc=country.diplomatic||{},ap=Number(ctx.inner?.player?.ap)||0,inv=ctx.inner?.inventory||{};
  const alreadyVassal=dc.subjectStatus==="vassal";
  const treatyOpts=Object.entries(treatyNames).filter(([type])=>type!=="vassalage").map(([type,name])=>'<option value="'+type+'">'+esc(name)+'</option>').join("");
  const maxResource={gold:1000,silver:500,copper:500,herb:50,iron:50,hide:50,wood:50};
  return '<div class="dip-action-grid">'+
   '<div class="dip-action-card"><label for="dipResource">Send resources · 5 AP</label><select id="dipResource"><option value="gold">Gold</option><option value="silver">Silver</option><option value="copper">Copper</option><option value="herb">Herbs</option><option value="iron">Iron</option><option value="hide">Hide</option><option value="wood">Wood</option></select><input id="dipResourceAmount" type="number" min="1" max="1000" value="100" aria-label="Amount to send"><button type="button" class="dip-button-primary" data-dip-action="send-resource" '+(ap<5?'disabled':'')+'>Send Aid</button></div>'+
   '<div class="dip-action-card"><label>Establish Embassy · 100 Gold + 10 AP</label><p>'+ (dc.embassy?'An embassy is already established.':'Permanent diplomatic presence; improves relations daily.')+'</p><button type="button" data-dip-action="establish-embassy" class="dip-button-purple" '+(dc.embassy||Number(inv.gold||0)<100||ap<10?'disabled':'')+'>Establish Embassy</button></div>'+
   '<div class="dip-action-card"><label for="dipTreaty">Propose Agreement · 8 AP</label><select id="dipTreaty">'+treatyOpts+'</select><button type="button" data-dip-action="propose-treaty" '+(ap<8?'disabled':'')+'>Propose Agreement</button></div>'+
   '<div class="dip-action-card"><label>Political Vassalage · 15 AP</label><p>'+(alreadyVassal?'This country is already a Chaos vassal.':'A voluntary submission. Accepted vassalage changes its political faction alignment to Chaos.')+'</p><button type="button" data-dip-action="offer-vassalage" class="dip-button-purple" '+(alreadyVassal||ap<15?'disabled':'')+'>Offer Vassalage</button></div>'+
  '</div>'+
  '<div class="dip-note" style="margin-top:9px">Resource aid is delivered immediately. An accepted protection pact does not change faction alignment; only accepted political vassalage does. War, troop dispatch and battle resolution are not part of this diplomacy release.</div>';
 }
 function renderProposals(ctx,country){
  const knownIds=new Set(ctx.countries.map(c=>String(c.id)));
  const proposals=(ctx.diplomacy?.proposals||[]).filter(p=>{
   const id=String(p.countryId||p.fromCountryId||"");
   return p.status==="pending"&&knownIds.has(id)&&(!country||id===String(country.id));
  });
  if(!proposals.length)return '<div class="dip-empty">No pending proposals from countries your character has identified.</div>';
  return '<div class="dip-proposal-list">'+proposals.map(p=>{
   const from=ctx.countries.find(c=>c.id===String(p.countryId||p.fromCountryId));
   const isIncoming=p.toCountryId==="player";
   return '<div class="dip-list-row"><div><strong>'+esc(p.title||label(p.type))+(p.secret?' · Secret':'')+'</strong><p>'+esc(p.description||"A diplomatic offer is awaiting a response.")+'<br>From: '+esc(from?.name||"Unknown country")+' · Expires day '+number(p.expiresDay)+'</p></div>'+(isIncoming?'<div class="dip-proposal-buttons"><button type="button" class="dip-button-primary" data-dip-action="respond-accept" data-proposal-id="'+esc(p.id)+'">Accept</button><button type="button" data-dip-action="respond-reject" data-proposal-id="'+esc(p.id)+'">Reject</button></div>':'<span class="dip-approval">Awaiting response</span>')+'</div>';
  }).join("")+'</div>';
 }
 function renderHistory(ctx,country){
  const knownIds=new Set(ctx.countries.map(c=>String(c.id)));
  const history=(ctx.diplomacy?.history||[]).filter(h=>country?String(h.countryId)===String(country.id):knownIds.has(String(h.countryId))).slice(0,12);
  if(!history.length)return '<div class="dip-empty">No diplomatic events have been recorded for countries your character knows.</div>';
  return '<div class="dip-history-list">'+history.map(h=>'<div class="dip-list-row"><div><strong>Day '+number(h.day)+' · '+esc(label(h.action||"diplomatic event"))+'</strong><p>'+esc(h.text||"Diplomatic event recorded.")+'</p></div></div>').join("")+'</div>';
 }
 function renderCountryProfile(ctx,country){
  const facts=country.intelFacts||latestIntelFacts(country.intelDossier),dossier=country.intelDossier||{};
  const currentTurn=Number(ctx.inner?.meta?.turn)||1,updatedTurn=Number(dossier.lastUpdatedTurn)||0;
  const age=updatedTurn?Math.max(0,currentTurn-updatedTurn):null;
  const factsToShow=facts.filter(f=>!["country_identity","country_unconfirmed"].includes(f.key));
  const factNames={adventurer_population:"Adventurer Population",active_roster:"Active Field Roster",government_head:"Identified Government Leader",notable_parties:"Observed Field Parties",member_observations:"Observed Adventurers"};
  const factRows=factsToShow.map(f=>'<div class="dip-list-row"><div><strong>'+esc(factNames[f.key]||label(f.key))+'</strong><p>'+esc(f.value||"No details recorded.")+'</p><span class="dip-subtitle">Source: '+esc(f.source||"Field intelligence")+' · '+number(f.confidence??dossier.confidence)+'% confidence'+(f.turn?' · Turn '+number(f.turn):"")+'</span></div></div>').join("");
  const leader=leaderFor(ctx,country),contact=hasDirectContact(ctx,country);
  const relationshipPanel=contact&&leader?'<div class="dip-section"><h3>Personal Diplomatic Relationship</h3><div class="dip-two-col"><div class="dip-mini-card"><strong>'+esc(leader.name)+' → Demon Lord</strong><span>Recorded ruler-to-player relationship after diplomatic contact.</span><div class="dip-relationship-grid" style="margin-top:8px">'+trustBondFearCards(relation(ctx,country.leaderId,"player"))+'</div></div><div class="dip-mini-card"><strong>Demon Lord → '+esc(leader.name)+'</strong><span>Your character’s recorded relationship toward this ruler.</span><div class="dip-relationship-grid" style="margin-top:8px">'+trustBondFearCards(relation(ctx,"player",country.leaderId))+'</div></div></div></div>':'<div class="dip-section"><h3>Personal Diplomatic Relationship</h3><div class="dip-empty">No direct diplomatic contact is recorded. Personal Trust, Bond, and Fear remain unknown.</div></div>';
  const status=contact&&(country.diplomatic?.subjectStatus==="vassal"||country.diplomatic?.protectionPact)?'<div class="dip-pills"><span class="dip-pill">'+esc(countryStatus(country))+'</span></div>':"";
  return '<div class="dip-panel dip-profile"><div class="dip-title-row"><div class="dip-emblem">⌕</div><div style="min-width:0;flex:1"><h2>'+esc(country.name)+'</h2><div class="dip-subtitle">Confirmed country identity · Intelligence level '+Math.max(1,Number(dossier.level)||1)+'/5 · '+number(dossier.confidence)+'% confidence</div>'+status+'</div></div>'+
   '<div class="dip-section"><h3>Field Intelligence Dossier</h3><p class="dip-subtitle">'+(age===null?"Update date unavailable":age===0?"Updated this world turn":"Last updated '+number(age)+' world turn(s) ago")+'. Information below is limited to facts actually returned by your intelligence operations.</p>'+(factRows||'<div class="dip-empty">The country has been identified, but no further details have been confirmed.</div>')+'</div>'+
   relationshipPanel+
   '<div class="dip-section"><h3>Diplomatic Actions</h3>'+renderActions(ctx,country)+'</div>'+
   '<div class="dip-section"><h3>Active Agreements</h3>'+renderCountryTreaties(ctx,country)+'</div>'+
   '<div class="dip-section"><h3>Pending Negotiations</h3>'+renderProposals(ctx,country)+'</div>'+
   '<div class="dip-section"><h3>Diplomatic History</h3>'+renderHistory(ctx,country)+'</div></div>';
 }
 function renderKnownParties(ctx){
  const parties=ctx.knownParties||[];
  if(!parties.length)return '<div class="dip-panel"><div class="dip-empty">No adventurer parties have been positively identified by your character yet. Parties appear here only after a field report confirms their identity.</div></div>';
  return '<div class="dip-panel"><div class="dip-panel-heading"><h2>Known Adventurer Parties</h2><span class="dip-approval">'+number(parties.length)+' identified</span></div><div class="dip-section"><div class="dip-treaty-list">'+parties.map(p=>{
   const level=Math.max(1,Number(p.dossier?.level)||1),confidence=Math.max(0,Number(p.dossier?.confidence)||0);
   const rows=p.facts.filter(f=>f.key!=="party_identity").map(f=>'<div class="dip-list-row"><div><strong>'+esc(label(f.key))+'</strong><p>'+esc(f.value||"No details recorded.")+'</p><span class="dip-subtitle">Source: '+esc(f.source||"Field intelligence")+' · '+number(f.confidence??confidence)+'% confidence</span></div></div>').join("");
   return '<div class="dip-country-card"><div class="dip-title-row"><div><h3>'+esc(p.name)+'</h3><span class="dip-subtitle">Intelligence level '+level+'/5 · '+confidence+'% confidence</span></div></div>'+(rows||'<div class="dip-empty">Identity confirmed; no further details are recorded.</div>')+'</div>';
  }).join("")+'</div></div></div>';
 }
 function renderCountryActions(ctx,country){
  return '<div class="dip-panel"><div class="dip-panel-heading"><h3>Diplomatic Actions</h3><span class="dip-approval">'+number(ctx.inner?.player?.ap||0)+' AP available</span></div><div class="dip-section">'+renderActions(ctx,country)+'</div></div>'+
   '<div class="dip-panel"><div class="dip-panel-heading"><h3>Active Agreements</h3></div><div class="dip-section">'+renderCountryTreaties(ctx,country)+'</div></div>';
 }
 function renderInboundAndEvents(ctx,country){
  return '<div class="dip-panel"><div class="dip-panel-heading"><h3>Pending Negotiations</h3></div><div class="dip-section">'+renderProposals(ctx,country)+'</div></div>'+
   '<div class="dip-panel"><div class="dip-panel-heading"><h3>Diplomatic History</h3></div><div class="dip-section">'+renderHistory(ctx,country)+'</div></div>';
 }
 function renderOverview(ctx){
  const knownIds=new Set(ctx.countries.map(c=>String(c.id)));
  const records=ctx.countries.map(c=>{
   const dossier=c.intelDossier||{};
   return '<div class="dip-list-row"><div><strong>'+esc(c.name)+'</strong><p>Field intelligence · Level '+Math.max(1,Number(dossier.level)||1)+'/5 · '+number(dossier.confidence)+'% confidence</p></div><button type="button" data-dip-country="'+esc(c.id)+'">Inspect</button></div>';
  }).join("");
  const active=(ctx.diplomacy?.treaties||[]).filter(t=>knownIds.has(String(t.countryId))&&t.status==="active").length;
  const pending=(ctx.diplomacy?.proposals||[]).filter(p=>knownIds.has(String(p.countryId||p.fromCountryId))&&p.status==="pending").length;
  const vassals=ctx.countries.filter(c=>c.diplomatic?.subjectStatus==="vassal").length;
  return '<div class="dip-layout"><div class="dip-panel"><div class="dip-panel-heading"><h2>Intelligence-Limited Overview</h2></div><div class="dip-section"><div class="dip-overview-grid"><div class="dip-stat"><span>Known Countries</span><b>'+number(ctx.countries.length)+'</b></div><div class="dip-stat"><span>Known Parties</span><b>'+number(ctx.knownParties.length)+'</b></div><div class="dip-stat"><span>Known Agreements</span><b>'+number(active)+'</b></div><div class="dip-stat"><span>Pending Offers</span><b>'+number(pending)+'</b></div></div><p style="margin-top:12px">This overview includes only confirmed country and party dossiers held by your character. Unidentified world records are not shown.</p></div></div><div class="dip-panel"><div class="dip-panel-heading"><h2>Identified Countries</h2></div><div class="dip-section"><div class="dip-treaty-list">'+(records||'<div class="dip-empty">No countries have been identified yet. Complete a country intelligence expedition to add a dossier.</div>')+'</div></div></div></div>';
 }
 function render(ctxOverride){
  const ctx=ctxOverride||getContext(),content=byId("diplomacyContent");
  if(!content)return;
  renderResources(ctx);
  if(!ctx.outer?.started){content.innerHTML='<div class="dip-empty">Start a Chaos campaign from the world map to use diplomacy.</div>';return}
  if(!ctx.inner||!ctx.registry?.initialized||!ctx.diplomacy?.initialized){
   content.innerHTML='<div class="dip-loading">The country leadership registry is initializing. Open the Dungeon once if the simulation has not started yet.</div>';return;
  }
  const country=getSelected(ctx),pendingFlash=flashMessage?'<div class="dip-flash'+(flashError?' error':'')+'">'+esc(flashMessage)+'</div>':'';
  content.innerHTML=pendingFlash+renderRules()+
   '<div class="dip-tabs"><button class="dip-tab '+(activeTab==="countries"?"active":"")+'" data-dip-tab="countries">Known Countries</button><button class="dip-tab '+(activeTab==="parties"?"active":"")+'" data-dip-tab="parties">Known Parties</button><button class="dip-tab '+(activeTab==="overview"?"active":"")+'" data-dip-tab="overview">Overview</button><button class="dip-tab '+(activeTab==="negotiations"?"active":"")+'" data-dip-tab="negotiations">Negotiations</button><button class="dip-tab '+(activeTab==="history"?"active":"")+'" data-dip-tab="history">History</button></div>'+
   (activeTab==="overview"?renderOverview(ctx):activeTab==="parties"?renderKnownParties(ctx):activeTab==="negotiations"?'<div class="dip-panel"><div class="dip-panel-heading"><h2>Known Diplomacy · Pending Offers</h2></div><div class="dip-section">'+renderProposals(ctx,null)+'</div></div>':activeTab==="history"?'<div class="dip-panel"><div class="dip-panel-heading"><h2>Known Diplomacy · History</h2></div><div class="dip-section">'+renderHistory(ctx,null)+'</div></div>':
   '<div class="dip-layout"><div class="dip-panel"><div class="dip-panel-heading"><h2>Known Countries</h2><span class="dip-approval">'+number(ctx.countries.length)+'</span></div><div class="dip-section"><input class="dip-country-search" id="dipCountrySearch" placeholder="Search identified countries" value="'+esc(searchText)+'"></div><div class="dip-country-list" id="diplomacyCountryList"></div></div><div class="dip-main">'+(country?renderCountryProfile(ctx,country)+renderCountryActions(ctx,country):'<div class="dip-empty">Your character has not identified any countries yet. Use the Intel tab to send a field expedition; confirmed countries will appear here when reports return.</div>')+'</div></div>');
  if(activeTab==="countries")renderCountryList(ctx,country);
  bindContent(content);
 }
 function bindContent(content){
  content.onclick=event=>{
   const info=event.target.closest("[data-dip-info]");if(info){window.openCountryInfo(info.dataset.dipInfo);return}
   const countryButton=event.target.closest("[data-dip-country]");
   if(countryButton){selectedCountryId=countryButton.dataset.dipCountry;activeTab="countries";flashMessage="";render();return}
   const tab=event.target.closest("[data-dip-tab]");
   if(tab){activeTab=tab.dataset.dipTab;flashMessage="";render();return}
   const button=event.target.closest("[data-dip-action]");
   if(!button)return;
   const action=button.dataset.dipAction,ctx=getContext(),country=ctx.countries.find(c=>c.id===selectedCountryId);
   if(action==="send-resource"){
    const resource=byId("dipResource")?.value||"gold",amount=Number(byId("dipResourceAmount")?.value||0);
    sendAction({type:"send_resource",countryId:selectedCountryId,resource,amount});return;
   }
   if(action==="establish-embassy"){sendAction({type:"establish_embassy",countryId:selectedCountryId});return}
   if(action==="propose-treaty"){sendAction({type:"propose_treaty",countryId:selectedCountryId,treatyType:byId("dipTreaty")?.value||"trade_agreement"});return}
   if(action==="offer-vassalage"){sendAction({type:"offer_vassalage",countryId:selectedCountryId});return}
   if(action==="revoke-treaty"){sendAction({type:"revoke_treaty",countryId:selectedCountryId,treatyId:button.dataset.treatyId});return}
   if(action==="respond-accept"||action==="respond-reject"){sendAction({type:"respond_proposal",proposalId:button.dataset.proposalId,accept:action==="respond-accept"});return}
  };
  const search=content.querySelector("#dipCountrySearch");
  if(search)search.oninput=()=>{
   const start=search.selectionStart,end=search.selectionEnd;
   searchText=search.value.toLowerCase();
   const selected=getSelected(getContext());
   renderCountryList(getContext(),selected);
   const replacement=byId("dipCountrySearch");if(replacement){replacement.focus();replacement.setSelectionRange(start,end)}
  };
 }
 function openCountry(countryId){
  const ctx=getContext(),id=String(countryId);
  activeTab="countries";searchText="";
  if(!ctx.countries.some(country=>String(country.id)===id)){
   selectedCountryId=null;flashMessage="Your character's intelligence has not identified that country yet.";flashError=false;render(ctx);return;
  }
  selectedCountryId=id;flashMessage="";flashError=false;render(ctx);
 }
 function handleActionResult(data){
  actionPending=false;
  if(data?.ok){const message=data.result?.message||"Diplomatic action completed.";setFlash(message,false);}
  else setFlash(data?.message||"The diplomatic action failed.",true);
  const ctx=getContext();render(ctx);
 }
 window.DiplomacyUI=Object.freeze({render,openCountry,handleActionResult});
})();