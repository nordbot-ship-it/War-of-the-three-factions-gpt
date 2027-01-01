(function(){
 "use strict";
 const byId=id=>document.getElementById(id);
 let selectedCountryId=null,selectedPartyId=null,selectedPartyMemberId=null,activeTab="overview",countrySearchText="",partySearchText="",demonLordSearchText="",flashMessage="",flashError=false,lastMessage="",actionPending=false,preserveCountryOnNextEnter=false,pendingIntelQuote=null,intelTradeDirection="buy",intelTradeCurrency="silver",intelTradeTarget="";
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
 const treatyNames={trade_agreement:"Trade Agreement",open_borders:"Open Borders",cultural_exchange:"Cultural Exchange",mutual_assistance:"Mutual Assistance",protection_pact:"Protection Pact",intelligence_sharing:"Intelligence Sharing Agreement",intelligence_supplier:"Intelligence Supplier Agreement",vassalage:"Political Vassalage"};
 const treatyDescriptions={
  trade_agreement:"Peaceful commercial ties; improves the relationship gradually.",
  open_borders:"Allows authorized foreign adventurers to enter the country.",
  cultural_exchange:"Builds personal familiarity and diplomatic bonds between the leaders.",
  mutual_assistance:"A recorded aid commitment. It does not dispatch troops or resolve battles.",
  protection_pact:"A political protection promise; does not change the country's faction alignment.",
  intelligence_sharing:"Both rulers share newly acquired intelligence in both directions for 90 days.",
  intelligence_supplier:"One ruler supplies all newly acquired intelligence to the buyer for a weekly fee.",
  vassalage:"The country recognizes Chaos sovereignty and becomes politically aligned with Chaos."
 };
 function currentState(){try{return typeof state!=="undefined"?state:null}catch{return null}}
 function latestIntelFacts(dossier){
  const facts=Array.isArray(dossier?.facts)?dossier.facts:[];
  const byKey=new Map();
  for(const fact of facts)if(fact?.key)byKey.set(String(fact.key),fact);
  return [...byKey.values()];
 }
 function isInternalDossierCode(value){
  const text=String(value??"").trim();
  return !text||/^(?:member_)?(?:story|adventurer|adventurers|adv|party|country|demon[-_]lord|dl)[-_][a-z0-9][a-z0-9_-]*$/i.test(text)||
   /^member_.+_(?:identity|race|level|rank|class_rank|class|stats|equipment|status|morality)$/i.test(text)||
   /^[a-f0-9]{24,}$/i.test(text);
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
  const countryDossiers={...(rawDossiers.countries||{})},partyDossiers={...(rawDossiers.parties||{})},demonLordDossiers={...(rawDossiers.demonLords||{})};
  // Older saves may contain completed field reports without their matching dossier entry.
  for(const report of intel.reports||[]){
   const targetType=String(report.targetType||""),targetId=String(report.targetId||"");
   if(!targetId||!Array.isArray(report.facts))continue;
   const destination=targetType==="country"?countryDossiers:targetType==="party"?partyDossiers:targetType==="demon_lord"?demonLordDossiers:null;
   if(!destination)continue;
   const identityKey=targetType==="country"?"country_identity":targetType==="party"?"party_identity":"demon_lord_identity";
   const hasIdentity=report.facts.some(f=>f?.key===identityKey);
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
   const names=[map.displayName,map.name,record.name,record.displayName].filter(Boolean).map(value=>String(value).trim().toLowerCase());
   const dossier=countryDossiers[id]||Object.values(countryDossiers).find(entry=>{
    const identity=latestIntelFacts(entry).find(f=>f.key==="country_identity");
    return !!identity&&names.includes(String(identity.value||"").trim().toLowerCase());
   })||null,facts=latestIntelFacts(dossier);
   const identity=facts.find(f=>f.key==="country_identity");
   const dc=diplomacy?.countries?.[id]||{};
   const originFact=facts.find(f=>f.key==="country_origin");
   return {...map,...record,id,name:String(identity?.value||""),displayName:String(identity?.value||""),
    origin:String(originFact?.value||""),population:{},territoryIds:[],
    leaderId:record.leaderId||record.governmentHeadId||null,
    factionAlignment:factionOf(dc.factionAlignment||record.factionAlignment||"neutral"),diplomatic:dc,
    intelDossier:dossier,intelFacts:facts,intelName:String(identity?.value||"")};
  }).filter(c=>c.leaderId&&c.intelName);
  const knownDemonLords=Object.entries(demonLordDossiers).map(([id,dossier])=>{
   const facts=latestIntelFacts(dossier),identity=facts.find(f=>f.key==="demon_lord_identity");
   const factValue=key=>facts.find(f=>f.key===key)?.value||"";
   const tileMatch=String(id).match(/^rival-demon-lord:(.+)$/i);
   return {id:String(id),name:String(identity?.value||dossier.name||id),tileId:tileMatch?tileMatch[1]:"",race:factValue("demon_lord_race"),
    level:factValue("demon_lord_level"),rank:factValue("demon_lord_rank"),status:factValue("demon_lord_status"),dossier,facts};
  }).filter(item=>item.name).sort((a,b)=>a.name.localeCompare(b.name));
  const surrenderOffers=Object.values(outer?.world?.expeditions?.scheduler?.pendingDemonLordSurrenders||{})
   .filter(offer=>offer&&offer.status==="pending"&&String(offer.receivingDemonLordId)==="player");
  const knownParties=Object.entries(partyDossiers).map(([id,dossier])=>{
   const facts=latestIntelFacts(dossier),identity=facts.find(f=>f.key==="party_identity");
   return {id:String(id),name:String(identity?.value||""),dossier,facts};
  }).filter(p=>p.name&&!isInternalDossierCode(p.name)).sort((a,b)=>a.name.localeCompare(b.name));
  return {outer,inner,world,registry,diplomacy,countries,intelDossiers:{countries:countryDossiers,parties:partyDossiers,demonLords:demonLordDossiers},knownParties,knownDemonLords,surrenderOffers};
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

 function renderResources(ctx){
  const inv=ctx.inner?.inventory||{};
  const coins=[
   ["Gold",inv.gold??0,"coin_gold"],
   ["Silver",inv.silver??0,"coin_silver"],
   ["Copper",inv.copper??0,"coin_copper"]
  ];
  const target=byId("diplomacyResourceSummary");
  if(target)target.innerHTML=coins.map(([name,amount,icon])=>'<span class="dip-resource" aria-label="'+esc(name)+': '+esc(formatAmount(amount))+'"><img class="dip-resource-icon" src="https://cdn.jsdelivr.net/gh/nordbot-ship-it/War-of-the-three-factions-gpt@main/assets/icons/'+icon+'.png?v=diplomacy-coins-1" alt=""><b>'+esc(formatAmount(amount))+'</b></span>').join("");
 }
 function renderCountryList(ctx,selected){
  const term=countrySearchText;
  const list=byId("diplomacyCountryList"),visible=ctx.countries.filter(c=>
   (String(c.name||"")+" "+String(c.origin||"")).toLowerCase().includes(term)
  );
  if(!list)return;
  if(!visible.length){list.innerHTML='<div class="dip-empty">No identified countries match that search. Your character only sees countries confirmed by field intelligence.</div>';return}
  list.innerHTML=visible.sort((a,b)=>a.name.localeCompare(b.name)).map(c=>{
   const dossier=c.intelDossier||{},level=Math.max(1,Number(dossier.level)||1),confidence=Math.max(0,Number(dossier.confidence)||0);
   return '<div><button type="button" style="width:100%" class="dip-country-row '+(selected?.id===c.id?"active":"")+'" data-dip-country="'+esc(c.id)+'"><span><span class="dip-country-name">'+esc(c.name)+'</span><span class="dip-country-meta">Field intelligence · Level '+level+'/5 · '+confidence+'% confidence</span></span><span class="dip-country-state">'+(hasDirectContact(ctx,c)?"Contact":"Intel")+'</span></button></div>';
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
   const duration=t.expiresDay?("Expires day "+number(t.expiresDay)):"No expiration",terms=t.terms||{};
   let special="";
   if(t.type==="intelligence_sharing")special=" · Two-way sharing of new intelligence";
   if(t.type==="intelligence_supplier"){
    const supplier=terms.supplier?.type==="country"?country.name:"Demon Lord",buyer=terms.buyer?.type==="country"?country.name:"Demon Lord";
    special=" · "+esc(supplier)+" supplies "+esc(buyer)+" · "+number(terms.weeklyRate)+" "+esc(terms.currency||"gold")+"/week · next payment day "+number(terms.nextPaymentDay);
   }
   return '<div class="dip-list-row"><div><strong>'+esc(treatyNames[t.type]||label(t.type))+(t.secret?' · Secret':'')+'</strong><p>'+esc(treatyDescriptions[t.type]||"Diplomatic agreement")+' · '+esc(duration)+special+'</p></div><button type="button" class="dip-button-danger" data-dip-action="revoke-treaty" data-treaty-id="'+esc(t.id)+'">Terminate</button></div>';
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
   '<div class="dip-action-card"><label for="dipTreaty">Propose Agreement · 8 AP</label><select id="dipTreaty">'+treatyOpts+'</select><label for="dipIntelSupplier">Supplier (supplier agreement only)</label><select id="dipIntelSupplier"><option value="country">'+esc(country.name)+' supplies · you buy</option><option value="player">Demon Lord supplies · '+esc(country.name)+' buys</option></select><label for="dipIntelSupplierCurrency">Weekly payment currency</label><select id="dipIntelSupplierCurrency"><option value="silver">Silver</option><option value="copper">Copper</option><option value="gold">Gold</option></select><button type="button" data-dip-action="propose-treaty" '+(ap<8?'disabled':'')+'>Propose Agreement</button></div>'+
   '<div class="dip-action-card"><label>Political Vassalage · 15 AP</label><p>'+(alreadyVassal?'This country is already a Chaos vassal.':'A voluntary submission. Accepted vassalage changes its political faction alignment to Chaos.')+'</p><button type="button" data-dip-action="offer-vassalage" class="dip-button-purple" '+(alreadyVassal||ap<15?'disabled':'')+'>Offer Vassalage</button></div>'+
  '</div>'+
  '<div class="dip-note" style="margin-top:9px">Resource aid is delivered immediately. An accepted protection pact does not change faction alignment; only accepted political vassalage does. War, troop dispatch and battle resolution are not part of this diplomacy release.</div>';
 }
 function marketTargets(ctx,country,direction){
  const intel=ctx.world?.intelligence||{},owner=direction==="buy"?(intel.order?.countries?.[country.id]||{}):(intel.demonLord||{});
  const dossiers=owner.dossiers||{},reports=Array.isArray(owner.reports)?owner.reports:[],result=[],seen=new Set();
  for(const type of ["country","party"]){
   const bucket=type==="country"?(dossiers.countries||{}):(dossiers.parties||{});
   for(const [id,dossier] of Object.entries(bucket)){
    const hasFacts=Array.isArray(dossier?.facts)&&dossier.facts.length>0,hasReports=reports.some(report=>report.targetType===type&&String(report.targetId)===String(id));
    if(!hasFacts&&!hasReports)continue;
    const key=type+":"+id;if(seen.has(key))continue;seen.add(key);
    const identity=(dossier.facts||[]).find(f=>f.key===(type==="country"?"country_identity":"party_identity"));
    result.push({key,type,id,name:String(dossier.name||identity?.value||id)});
   }
  }
  for(const report of reports){
   const type=String(report.targetType||""),id=String(report.targetId||"");
   if(!["country","party"].includes(type)||!id)continue;
   const key=type+":"+id;if(seen.has(key))continue;seen.add(key);
   result.push({key,type,id,name:String(report.targetName||report.title||id)});
  }
  return result.sort((a,b)=>a.name.localeCompare(b.name));
 }
 function renderIntelQuote(){
  const q=pendingIntelQuote;if(!q||String(q.countryId)!==String(selectedCountryId))return "";
  const b=q.priceBreakdown||{},target=b.targetAdjustment||{};
  const targetDetail=q.targetType==="party"?
   "Renown "+number(target.renown)+" · Infamy "+number(target.infamy):
   "Ruler morality "+number(target.morality)+" (distance from neutral: "+number(target.moralityDistance)+")";
  const multiplier=value=>Number(value||0).toFixed(2);
  const breakdown="Base "+number(b.base)+" × Knowledge "+multiplier(b.knowledgeMultiplier)+" × Dossier "+multiplier(b.levelMultiplier)+
   " × Confidence "+multiplier(b.confidenceMultiplier)+" × Facts "+multiplier(b.factMultiplier)+" × Target "+multiplier(b.targetMultiplier);
  return '<div class="dip-mini-card" style="margin-top:10px"><strong>Quote: '+number(q.amount)+' '+esc(q.currency)+'</strong><p>'+esc(breakdown)+'</p><p>Supplier Knowledge '+esc(b.supplierKnowledgeRank||"F")+' · Dossier level '+number(b.dossierLevel)+'/5 · Average confidence '+number(b.averageConfidence)+'% · '+number(b.factCount)+' fact(s)</p><p>'+esc(targetDetail)+'</p><button type="button" class="dip-button-primary" data-dip-action="complete-intel-trade" data-quote-id="'+esc(q.id)+'">Confirm Purchase / Sale</button></div>';
 }
 function renderIntelMarket(ctx,country){
  const targets=marketTargets(ctx,country,intelTradeDirection);
  if(!targets.some(t=>t.key===intelTradeTarget))intelTradeTarget=targets[0]?.key||"";
  const options=targets.length?targets.map(t=>'<option value="'+esc(t.key)+'" '+(t.key===intelTradeTarget?'selected':'')+'>'+esc(t.name)+' · '+(t.type==="country"?"Country / ruler":"Adventurer party")+'</option>').join(""):'<option value="">No target-specific dossier available</option>';
  const market=ctx.world?.intelligence?.market||{},history=(market.transactions||[]).filter(t=>String(t.buyer?.id)===String(country.id)||String(t.seller?.id)===String(country.id)).slice(0,5);
  const historyRows=history.map(t=>'<div class="dip-list-row"><div><strong>'+esc(t.direction==="buy"?"Bought":"Sold")+' · '+esc(t.targetName||t.targetId)+'</strong><p>'+number(t.amount)+' '+esc(t.currency)+' · day '+number(t.day)+'</p></div></div>').join("");
  return '<div class="dip-panel"><div class="dip-panel-heading"><h3>Intelligence Market</h3><span class="dip-approval">Target-specific trades</span></div><div class="dip-section"><p class="dip-subtitle">The selected ruler is your counterparty. Choose a separate country/ruler or adventurer party from the seller’s available dossier list.</p><div class="dip-action-grid"><div class="dip-action-card"><label for="dipIntelDirection">Trade direction</label><select id="dipIntelDirection"><option value="buy" '+(intelTradeDirection==="buy"?"selected":"")+'>Buy from '+esc(country.name)+'</option><option value="sell" '+(intelTradeDirection==="sell"?"selected":"")+'>Sell to '+esc(country.name)+'</option></select><label for="dipIntelTarget">Intelligence target</label><select id="dipIntelTarget" '+(!targets.length?'disabled':'')+'>'+options+'</select><label for="dipIntelCurrency">Payment currency</label><select id="dipIntelCurrency"><option value="gold" '+(intelTradeCurrency==="gold"?"selected":"")+'>Gold</option><option value="silver" '+(intelTradeCurrency==="silver"?"selected":"")+'>Silver</option><option value="copper" '+(intelTradeCurrency==="copper"?"selected":"")+'>Copper</option></select><button type="button" class="dip-button-primary" data-dip-action="quote-intel-trade" '+(!targets.length?'disabled':'')+'>Get Price Quote</button></div></div>'+renderIntelQuote()+'<div class="dip-section"><h4>Recent Intelligence Trades</h4>'+(historyRows||'<div class="dip-empty">No intelligence transactions with this ruler yet.</div>')+'</div></div></div>';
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
   '<div class="dip-section"><h3>Field Intelligence Dossier</h3><p class="dip-subtitle">'+(age===null?"Update date unavailable":age===0?"Updated this world turn":"Last updated "+number(age)+" world turn(s) ago")+'. Information below is limited to facts actually returned by your intelligence operations.</p>'+(factRows||'<div class="dip-empty">The country has been identified, but no further details have been confirmed.</div>')+'</div>'+
   relationshipPanel+'</div>';
 }
 function partyFactValue(facts,key){
  const list=Array.isArray(facts)?facts:[];
  for(let index=list.length-1;index>=0;index--)
   if(String(list[index]?.key||"")===key)return list[index].value;
  return undefined;
 }
 function partyFactJson(value){
  if(value===undefined||value===null||value==="")return null;
  if(typeof value!=="string")return value;
  try{return JSON.parse(value)}catch(error){return null}
 }
 function partyBannerStem(value){
  const stem=String(value||"").trim().replace(/\.png$/i,"");
  return /^banner_(?:0[1-9]|[1-4][0-9]|50)_[a-z0-9_]+$/i.test(stem)?stem:"banner_01_lantern";
 }
 function partyBannerPicture(value,view,alt){
  const stem=partyBannerStem(value),knownList=view==="known-list";
  const desktopFolder=knownList?"desktop_known_list":"desktop_opened_party";
  const mobileFolder=knownList?"mobile_known_list":"mobile_opened_party";
  const desktopSize=knownList?"2836x176":"1462x192";
  const mobileSize=knownList?"680x136":"224x156";
  const root="assets/party%20banners/";
  const desktopSrc=root+desktopFolder+"/"+stem+"_"+desktopSize+".png";
  const mobileSrc=root+mobileFolder+"/"+stem+"_"+mobileSize+".png";
  const imageClass=knownList?"dip-party-list-banner":"dip-party-modal-banner";
  return '<picture class="dip-party-banner-picture '+(knownList?"dip-party-known-list-picture":"dip-party-opened-picture")+'"><source media="(max-width: 620px)" srcset="'+esc(mobileSrc)+'"><img class="'+imageClass+'" src="'+esc(desktopSrc)+'" alt="'+esc(alt)+'" loading="lazy" decoding="async"></picture>';
 }
 function partyMemberFacts(facts){
  const suffixes="class_rank|story_character_key|veterancy_stars|active_skills|passive_skills|identity|race|level|rank|class|stats|equipment|status|morality";
  const memberPattern=new RegExp("^member_(.+?)_("+suffixes+")$");
  const grouped=new Map();
  for(const fact of facts||[]){
   const match=String(fact?.key||"").match(memberPattern);
   if(!match)continue;
   const id=match[1],field=match[2],record=grouped.get(id)||{};
   record[field]=fact.value;grouped.set(id,record);
  }
  return [...grouped.entries()].map(([id,record])=>{
   const name=String(record.identity||"").trim();
   const veterancyStars=record.veterancy_stars===undefined?null:Math.max(0,Math.min(10,Math.floor(Number(record.veterancy_stars)||0)));
   return {
    id,
    storyCharacterKey:String(record.story_character_key||"").trim(),
    name:name===id||isInternalDossierCode(name)?"":name,
    className:String(record.class||"").trim(),
    classRank:String(record.class_rank||"").trim(),
    level:record.level,
    race:String(record.race||"").trim(),
    overallRank:String(record.rank||"").trim(),
    stats:partyFactJson(record.stats),
    equipment:partyFactJson(record.equipment),
    status:String(record.status||"").trim(),
    morality:record.morality===undefined?null:Number(record.morality),
    activeSkills:partyFactJson(record.active_skills)||[],
    passiveSkills:partyFactJson(record.passive_skills)||[],
    veterancyStars
   };
  }).filter(member=>member.name);
 }
  function partyMemberSummary(value){
  if(value===undefined||value===null||value==="")return [];
  return String(value).split(";").map(entry=>{
   const parts=entry.trim().split(" · ").map(part=>part.trim()).filter(Boolean);
   if(parts.length<2||!parts[0])return null;
   const rankLevel=parts.length>2?parts[parts.length-1].match(/^([A-Z][A-Z0-9+]*):(\d+)$/i):null;
   return {
    name:parts[0],
    className:rankLevel?parts.slice(1,-1).join(" · "):parts.slice(1).join(" · "),
    classRank:rankLevel?rankLevel[1].toUpperCase():"",
    level:rankLevel?Number(rankLevel[2]):undefined,
   };
  }).filter(member=>member&&!isInternalDossierCode(member.name));
 }
 function knownPartyRoster(facts,leaderName,leaderFacts){
  const detailed=partyMemberFacts(facts),summary=partyMemberSummary(partyFactValue(facts,"party_members"));
  const byName=new Map();
  for(const member of [...detailed,...summary]){
   const key=member.name.toLocaleLowerCase();
   const existing=byName.get(key)||{};
   byName.set(key,{
    id:existing.id||member.id,
    storyCharacterKey:existing.storyCharacterKey||member.storyCharacterKey,
    name:existing.name||member.name,
    className:existing.className||member.className,
    classRank:existing.classRank||member.classRank,
    level:existing.level??member.level,
    race:existing.race||member.race,
    overallRank:existing.overallRank||member.overallRank,
    stats:existing.stats||member.stats,
    equipment:existing.equipment||member.equipment,
    status:existing.status||member.status,
    morality:existing.morality??member.morality,
    activeSkills:existing.activeSkills||member.activeSkills,
    passiveSkills:existing.passiveSkills||member.passiveSkills,
    veterancyStars:existing.veterancyStars??member.veterancyStars
   });
  }
  const leaderKey=String(leaderName||"").trim().toLocaleLowerCase();
  if(leaderKey&&!byName.has(leaderKey)){
   const classFromPartyLeader=String(partyFactValue(facts,"party_leader")||"").split(" · ").slice(1).join(" · ");
   byName.set(leaderKey,{
    name:leaderName,
    className:String(leaderFacts?.className||partyFactValue(facts,"leader_class")||classFromPartyLeader||"").trim(),
    classRank:String(leaderFacts?.classRank||partyFactValue(facts,"leader_class_rank")||"").trim(),
    level:leaderFacts?.level??partyFactValue(facts,"leader_level"),
    veterancyStars:leaderFacts?.veterancyStars??partyFactValue(facts,"leader_veterancy_stars")
   });
  }else if(leaderKey&&leaderFacts){
   const leader=byName.get(leaderKey);
   if(leader){
    leader.className=leader.className||String(leaderFacts.className||"").trim();
    leader.classRank=leader.classRank||String(leaderFacts.classRank||"").trim();
    leader.level=leader.level??leaderFacts.level;
    leader.veterancyStars=leader.veterancyStars??leaderFacts.veterancyStars;
   }
  }
  return [...byName.values()].map(member=>({...member,isLeader:!!leaderKey&&member.name.toLocaleLowerCase()===leaderKey}));
 }
  function partySearchTerms(party){
  const facts=Array.isArray(party?.facts)?party.facts:[];
  const leaderField=String(partyFactValue(facts,"party_leader")||"");
  const leaderName=(leaderField.split(" · ")[0]||String(partyFactValue(facts,"leader_identity")||"")).trim();
  const leaderFacts={
   className:partyFactValue(facts,"leader_class"),
   classRank:partyFactValue(facts,"leader_class_rank"),
   level:partyFactValue(facts,"leader_level")
  };
  const members=knownPartyRoster(facts,leaderName,leaderFacts);
  return [party?.name||"",...members.map(member=>member.name)].join(" ").toLocaleLowerCase();
 }
 function dossierCountryForParty(ctx,partyFacts){
  const countryId=String(partyFactValue(partyFacts,"party_country")||"");
  const dossiers=ctx.intelDossiers?.countries||{};
  let dossier=countryId?dossiers[countryId]:null;
  if(!dossier){
   const countryName=String(partyFactValue(partyFacts,"party_country_name")||"").trim().toLocaleLowerCase();
   if(countryName)dossier=Object.values(dossiers).find(entry=>
    String(latestIntelFacts(entry).find(f=>f.key==="country_identity")?.value||"").trim().toLocaleLowerCase()===countryName
   )||null;
  }
  return {id:countryId,dossier,facts:latestIntelFacts(dossier)};
 }
 function intelDisplay(value){
  return value===undefined||value===null||String(value).trim()===""?"Unknown":String(value);
 }
 function intelStat(labelText,value){
  return '<div class="dip-registry-stat"><span>'+esc(labelText)+'</span><b>'+esc(intelDisplay(value))+'</b></div>';
 }
 function partyCountryName(ctx,party){
  const facts=Array.isArray(party?.facts)?party.facts:[];
  const country=dossierCountryForParty(ctx,facts);
  return String(partyFactValue(facts,"party_country_name")||
   country.facts.find(f=>f.key==="country_identity")?.value||"Unknown");
 }
 function renderKnownPartyModal(ctx,party){
  const facts=Array.isArray(party.facts)?party.facts:[],country=dossierCountryForParty(ctx,facts),countryFacts=country.facts;
  const countryFact=key=>countryFacts.find(f=>f.key===key)?.value;
  const partyFact=key=>partyFactValue(facts,key);
  const countryName=partyCountryName(ctx,party),countryOrigin=partyFact("party_country_origin")||countryFact("country_origin")||"Unknown";
  const registryStats=[
   intelStat("Population",countryFact("country_population")??countryFact("adventurer_population")),
   intelStat("Field Roster",countryFact("country_active_adventurers")??countryFact("active_roster")),
   intelStat("Reserves",countryFact("country_reserve_adventurers"))
  ].join("");
  const headValue=String(countryFact("government_head")||"Unknown"),headName=(headValue.split(" · ")[0]||"Unknown").trim();
  const headClass=countryFact("ruler_class")||"Unknown",headRank=countryFact("ruler_class_rank")||"Unknown",headLevel=countryFact("ruler_level")||"Unknown";
  const leaderValue=String(partyFact("party_leader")||"Unknown"),leaderName=(leaderValue.split(" · ")[0]||"Unknown").trim();
  const leaderRank=partyFact("leader_class_rank")||"Unknown",leaderLevel=partyFact("leader_level")||"Unknown",leaderClass=partyFact("leader_class")||leaderValue.split(" · ").slice(1).join(" · ")||"Unknown";
  const members=knownPartyRoster(facts,leaderName==="Unknown"?"":leaderName,{
   className:partyFact("leader_class"),classRank:partyFact("leader_class_rank"),level:partyFact("leader_level"),
   storyCharacterKey:partyFact("leader_story_character_key"),race:partyFact("leader_race"),overallRank:partyFact("leader_rank"),
   stats:partyFactJson(partyFact("leader_stats")),equipment:partyFactJson(partyFact("leader_equipment")),
   status:partyFact("leader_status"),morality:partyFact("leader_morality")===undefined?null:Number(partyFact("leader_morality")),
   activeSkills:partyFactJson(partyFact("leader_active_skills"))||[],passiveSkills:partyFactJson(partyFact("leader_passive_skills"))||[],
   veterancyStars:partyFact("leader_veterancy_stars")===undefined?null:Number(partyFact("leader_veterancy_stars"))
  });
  const selectedMember=members.find(member=>member.id&&String(member.id)===String(selectedPartyMemberId))||null;
  const memberTiles=members.map(member=>{
   const path=window.GameNamedCharacterPortraits?.getPortraitPath({storyCharacterKey:member.storyCharacterKey,level:member.level});
   const initial=esc(String(member.name||"?").trim().charAt(0).toLocaleUpperCase()||"?");
   const portrait=path?'<span class="dip-party-roster-portrait-wrap"><img class="dip-party-portrait-image" src="'+esc(path)+'" alt="'+esc(member.name)+' portrait" loading="lazy" decoding="async" onerror="this.nextElementSibling.hidden=false;this.remove()"><span class="dip-party-portrait-placeholder" aria-hidden="true" hidden>'+initial+'</span></span>':'<span class="dip-party-portrait-placeholder" aria-hidden="true">'+initial+'</span>';
   const chosen=member.id&&String(member.id)===String(selectedPartyMemberId);
   const body=portrait+'<strong>'+esc(member.name)+'</strong>';
   return member.id?'<button type="button" class="dip-party-roster-member dip-party-roster-member-button '+(chosen?'selected':'')+'" data-dip-party-member="'+esc(member.id)+'" aria-pressed="'+(chosen?'true':'false')+'" aria-label="View details for '+esc(member.name)+'">'+body+'</button>':'<article class="dip-party-roster-member">'+body+'</article>';
  }).join("");
  const factRows=record=>record&&typeof record==="object"?Object.entries(record).filter(([key,value])=>String(key).toLowerCase()!=="autooffhandclassid"&&value!==undefined&&value!==null&&value!=="").map(([key,value])=>{
   const display=typeof value==="object"?(value.name||value.displayName||value.weaponType||value.kind||"Recorded"):String(value);
   return '<div class="dip-member-fact"><span>'+esc(label(key))+'</span><b>'+esc(display)+'</b></div>';
  }).join(""):"";
  const skillRows=(skills,kind)=>Array.isArray(skills)&&skills.length?skills.map(skill=>{
   const item=typeof skill==="string"?{name:skill}:skill||{},meta=[item.rank,item.kind==="ultimate"?"Ultimate":kind].filter(Boolean).join(" · ");
   return '<div class="dip-member-skill"><div class="row"><strong>'+esc(item.name||"Unknown skill")+'</strong>'+(meta?'<span>'+esc(meta)+'</span>':"")+'</div>'+(item.description?'<p>'+esc(item.description)+'</p>':"")+'</div>';
  }).join(""):'<p class="dip-member-undiscovered">No '+esc(kind.toLowerCase())+' skills have been confirmed in this dossier.</p>';
  const memberDetail=selectedMember?(()=>{
   const portraitPath=window.GameNamedCharacterPortraits?.getPortraitPath({storyCharacterKey:selectedMember.storyCharacterKey,level:selectedMember.level});
   const initial=esc(String(selectedMember.name||"?").trim().charAt(0).toLocaleUpperCase()||"?");
   const portrait=portraitPath?'<span class="dip-member-profile-portrait-wrap"><img class="dip-member-profile-portrait" src="'+esc(portraitPath)+'" alt="'+esc(selectedMember.name)+' portrait" onerror="this.nextElementSibling.hidden=false;this.remove()"><span class="dip-member-profile-portrait dip-member-profile-portrait-placeholder" aria-label="Portrait unavailable" hidden>'+initial+'</span></span>':'<div class="dip-member-profile-portrait dip-member-profile-portrait-placeholder" aria-label="Portrait unavailable">'+initial+'</div>';
   const values=selectedMember.stats&&typeof selectedMember.stats==="object"?selectedMember.stats:{};
   const statDefs=[["Power","power"],["Body","body"],["Magic","magic"],["Mana","mana"],["Knowledge","knowledge"]];
   const statRows=statDefs.map(([name,key])=>{
    const actual=Object.keys(values).find(candidate=>candidate.toLowerCase()===key);
    if(!actual||values[actual]===undefined||values[actual]===null||values[actual]==="")return "";
    const value=values[actual],display=typeof value==="object"?(value.rank||value.value||value.name||"Recorded"):String(value);
    return '<div class="dip-member-profile-stat"><span>'+name+'</span><b>'+esc(display)+'</b></div>';
   }).join("");
   const moralityValue=selectedMember.morality===null||selectedMember.morality===undefined||selectedMember.morality===""?NaN:Number(selectedMember.morality);
   const morality=!Number.isFinite(moralityValue)?"UNKNOWN":moralityValue>=70?"GOOD":moralityValue>=40?"NEUTRAL":"EVIL";
   const skills=Array.isArray(selectedMember.activeSkills)?selectedMember.activeSkills:[];
   const ultimate=skills.filter(skill=>typeof skill==="object"&&skill!==null&&String(skill.kind||skill.type||"").toLowerCase()==="ultimate");
   const active=skills.filter(skill=>!ultimate.includes(skill));
   const stars=selectedMember.veterancyStars===null||selectedMember.veterancyStars===undefined?'<span class="dip-member-profile-veterancy-unknown">Veterancy unknown</span>':'<span class="dip-member-profile-stars">'+('★'.repeat(Math.max(0,Math.min(10,selectedMember.veterancyStars))))+('☆'.repeat(10-Math.max(0,Math.min(10,selectedMember.veterancyStars))))+'</span>';
   const rank=selectedMember.classRank||selectedMember.overallRank||"Unknown";
   return '<div class="dip-member-profile-overlay" data-dip-member-profile-backdrop><section class="dip-member-profile-modal" role="dialog" aria-modal="true" aria-label="Adventurer details · '+esc(selectedMember.name)+'"><div class="dip-member-profile-grid">'+
    '<section class="dip-member-profile-left">'+portrait+'<div class="dip-member-profile-morality">Morality: <strong>'+esc(morality)+'</strong></div>'+
     '<div class="dip-member-profile-stats">'+(statRows||'<p class="dip-member-undiscovered">Attributes have not been confirmed in this dossier.</p>')+'</div></section>'+
    '<section class="dip-member-profile-main"><h2>'+esc(selectedMember.name)+'</h2><div class="dip-member-profile-veterancy">'+stars+'</div><p class="dip-member-profile-class">'+esc(rank)+' Rank · '+esc(selectedMember.className||"Class unknown")+(selectedMember.level!==undefined&&selectedMember.level!==null?' · Level '+esc(selectedMember.level):"")+'</p><h3 class="dip-member-profile-section-title">ACTIVE SKILLS</h3>'+skillRows(active,"Active")+'<h3 class="dip-member-profile-section-title">ULTIMATE SKILLS</h3>'+skillRows(ultimate,"Ultimate")+'</section>'+
    '<section class="dip-member-profile-right"><button type="button" class="dip-party-modal-close dip-member-profile-close" data-dip-party-member-close aria-label="Close character details">×</button><h3 class="dip-member-profile-section-title">EQUIPMENT</h3>'+(factRows(selectedMember.equipment)||'<p class="dip-member-undiscovered">Equipment has not been confirmed in this dossier.</p>')+'<h3 class="dip-member-profile-section-title dip-member-profile-passive-title">PASSIVE SKILLS</h3>'+skillRows(selectedMember.passiveSkills,"Passive")+'</section>'+
   '</div></section></div>';
  })():"";
  const bannerRecord=ctx.registry?.parties?.[party.id]||null,bannerId=String(bannerRecord?.bannerId||"");
  const banner=partyBannerPicture(bannerId,"opened-party",party.name+" banner");
  const guildName=partyFact("party_guild");
  const partyIntelLevel=Math.max(0,Number(party.dossier?.level)||0),partyConfidence=pct(party.dossier?.confidence);
  const detailStats=[
   intelStat("Rank",partyFact("party_rank")),intelStat("Members",partyFact("party_size")),
   intelStat("Renown",partyFact("party_renown_title")??partyFact("party_renown")),intelStat("Fame",partyFact("party_fame")),
   intelStat("Infamy",partyFact("party_infamy")),intelStat("Raids Completed",partyFact("party_raids_completed")),
   intelStat("Raids Failed",partyFact("party_raids_failed")),intelStat("Demon Lords Killed",partyFact("party_demon_lords_defeated")),
   intelStat("Vassals Killed",partyFact("party_vassals_defeated")),intelStat("Members Lost",partyFact("party_member_losses"))
  ].join("");
  return '<div class="dip-party-overlay" data-dip-party-backdrop><section class="dip-party-modal" role="dialog" aria-modal="true" aria-label="Adventurer Registry · '+esc(party.name)+'">'+
   '<header class="dip-party-modal-header dip-party-registry-header"><div class="dip-party-registry-country"><div class="dip-registry-eyebrow">Adventurer Registry</div><h2>'+esc(countryName)+'</h2><p>Country Origin: '+esc(intelDisplay(countryOrigin))+'</p></div>'+
    '<div class="dip-registry-head dip-party-government-head"><h3>Head of Government</h3><strong>'+esc(headName)+'</strong><p>'+esc(headRank)+':'+esc(headLevel)+' · '+esc(headClass)+'</p></div>'+
    '<button type="button" class="dip-party-modal-close" data-dip-party-close aria-label="Close registry">×</button></header>'+
   '<section class="dip-registry-section dip-party-national-registry"><h3>National Registry</h3><div class="dip-registry-stats">'+registryStats+'</div></section>'+
   '<section class="dip-registry-section dip-registry-party dip-party-identity-section"><div class="dip-registry-party-summary">'+
    '<div class="dip-registry-party-title">'+(guildName?'<strong class="dip-party-guild-name">'+esc(intelDisplay(guildName))+'</strong>':"")+'<h3>'+esc(party.name)+'</h3><p>Intel Level '+esc(partyIntelLevel||"Unknown")+' · Confidence '+esc(number(partyConfidence))+'%</p><p>Leader: '+esc(leaderName)+' · '+esc(leaderRank)+':'+esc(leaderLevel)+' · '+esc(leaderClass)+'</p></div>'+
    '<div class="dip-party-modal-banner-wrap">'+banner+'</div></div></section>'+
   '<section class="dip-party-metrics" aria-label="Party statistics">'+detailStats+'</section>'+
   '<section class="dip-registry-section dip-party-known-members"><h3>Known Party Members</h3><div class="dip-party-roster-grid">'+(memberTiles||'<div class="dip-empty">No individual member details have been confirmed by this dossier yet.</div>')+'</div></section>'+
  '</section>'+memberDetail+'</div>';
 }
 function renderKnownParties(ctx){
  const parties=ctx.knownParties||[];
  const visible=parties.filter(party=>partySearchTerms(party).includes(partySearchText));
  const cards=visible.map(p=>{
   const facts=Array.isArray(p.facts)?p.facts:[],level=Math.max(0,Number(p.dossier?.level)||0);
   const confidence=Math.max(0,Number(p.dossier?.confidence)||0);
   const rawSize=partyFactValue(facts,"party_size");
   const parsedSize=rawSize===undefined||rawSize===null||rawSize===""?"Unknown":(/^\s*\d+\s*$/.test(String(rawSize))?number(rawSize):String(rawSize).replace(/\s+members?$/i,""));
   const countryName=partyCountryName(ctx,p);
   const sizeLabel=parsedSize==="Unknown"?"Unknown members":parsedSize+" members";
   const meta=sizeLabel+" · "+countryName+" · Intel Level "+(level||"Unknown")+" · Confidence "+number(confidence)+"%";
   const bannerRecord=ctx.registry?.parties?.[p.id]||null,bannerId=String(bannerRecord?.bannerId||"");
   return '<article class="dip-party-card dip-party-card-compact"><div class="dip-party-card-heading"><strong>'+esc(p.name)+'</strong></div><div class="dip-party-card-meta">'+esc(meta)+'</div><button type="button" class="dip-party-banner-button" data-dip-party-banner="'+esc(p.id)+'" aria-label="Open '+esc(p.name)+' Adventurer Registry">'+partyBannerPicture(bannerId,"known-list",p.name+" banner")+'</button></article>';
  }).join("");
  const emptyMessage=partySearchText
   ?"No identified parties or character names match that search."
   :"No adventurer parties have been positively identified by your character yet. Parties appear here only after a field report confirms their identity.";
  const selected=selectedPartyId?parties.find(p=>String(p.id)===String(selectedPartyId)):null;
  return '<div class="dip-panel"><div class="dip-panel-heading"><h2>Known Adventurer Parties</h2><span class="dip-approval">'+number(visible.length)+' of '+number(parties.length)+' identified</span></div><div class="dip-section"><input class="dip-country-search" id="dipPartySearch" type="search" placeholder="Search party or character name" value="'+esc(partySearchText)+'" aria-label="Search known parties and identified characters"></div><div class="dip-section"><div class="dip-party-list">'+(cards||'<div class="dip-empty">'+emptyMessage+'</div>')+'</div></div></div>'+(selected?renderKnownPartyModal(ctx,selected):"");
 }
  function renderCountryActions(ctx,country){
  return '<div class="dip-panel"><div class="dip-panel-heading"><h3>Diplomatic Actions</h3><span class="dip-approval">'+number(ctx.inner?.player?.ap||0)+' AP available</span></div><div class="dip-section">'+renderActions(ctx,country)+'</div></div>'+
   '<div class="dip-panel"><div class="dip-panel-heading"><h3>Active Agreements</h3></div><div class="dip-section">'+renderCountryTreaties(ctx,country)+'</div></div>'+
   renderIntelMarket(ctx,country);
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
  return '<div class="dip-layout"><div class="dip-panel"><div class="dip-panel-heading"><h2>Intelligence-Limited Overview</h2></div><div class="dip-section"><div class="dip-overview-grid"><div class="dip-stat"><span>Known Countries</span><b>'+number(ctx.countries.length)+'</b></div><div class="dip-stat"><span>Known Parties</span><b>'+number(ctx.knownParties.length)+'</b></div><div class="dip-stat"><span>Known Agreements</span><b>'+number(active)+'</b></div><div class="dip-stat"><span>Pending Offers</span><b>'+number(pending)+'</b></div></div><p style="margin-top:12px">This overview includes only confirmed country and party dossiers held by your character. Unidentified world records are not shown.</p></div></div><div class="dip-panel"><div class="dip-panel-heading"><h2>Identified Countries</h2></div><div class="dip-section"><div class="dip-treaty-list">'+(records||'<div class="dip-empty">No countries have been identified yet. Complete a country intelligence expedition to add a dossier.</div>')+'</div></div></div></div><section id="territoryGroupingPanel" aria-label="Territory groups"></section>';
 }
 function renderDemonLords(ctx){
  const incoming=ctx.surrenderOffers||[];
  const offerRows=incoming.map(offer=>
   '<div class="dip-list-row"><div><strong>'+esc(offer.surrenderingDemonLordName||offer.surrenderingDemonLordId)+'</strong><p>'+
   (offer.source==="combat"?"Surrender offered during combat.":"Diplomatic surrender offer.")+
   ' Accepting makes this Lord an A-rank Vassal and transfers all his troops and territories into a divided group. Declining executes him.</p></div>'+
   '<div class="dip-proposal-buttons"><button type="button" class="dip-button-primary" data-dip-surrender="accept" data-offer-id="'+esc(offer.id)+'">Accept Surrender</button>'+
   '<button type="button" class="dip-button-danger" data-dip-surrender="decline" data-offer-id="'+esc(offer.id)+'">Decline &amp; Execute</button></div></div>'
  ).join("");
  const known=ctx.knownDemonLords||[];
  const visible=known.filter(lord=>
   (String(lord.name||"")+" "+String(lord.tileId||"")).toLowerCase().includes(demonLordSearchText)
  );
  const knownRows=visible.map(lord=>{
   const terminal=["dead","defeated","vassalized","surrendered","inactive"].includes(String(lord.status||"").toLowerCase());
   const tileLabel=lord.tileId?' · Tile '+esc(lord.tileId):"";
   return '<div class="dip-list-row"><div><strong>'+esc(lord.name)+'</strong><p>'+
    esc(lord.race||"Race unknown")+' · '+(lord.rank?esc(lord.rank)+' rank · ':"")+
    (lord.level?"Level "+esc(lord.level):"Level unknown")+tileLabel+
    (lord.status?" · "+esc(lord.status):"")+'</p></div>'+
    '<button type="button" data-dip-surrender="offer" data-lord-id="'+esc(lord.id)+'" '+(terminal?'disabled':'')+'>Offer Surrender</button></div>';
  }).join("");
  const emptyMessage=demonLordSearchText
   ?"No identified Demon Lords or tile numbers match that search."
   :"No rival Demon Lords have been identified yet. Complete a Demon Lord intelligence report first.";
  return '<div class="dip-panel"><div class="dip-panel-heading"><h2>Known Demon Lords</h2><span class="dip-approval">'+number(visible.length)+' of '+number(known.length)+' identified</span></div><div class="dip-section">'+
   '<input class="dip-country-search" id="dipDemonLordSearch" type="search" placeholder="Search Demon Lord name or tile number" value="'+esc(demonLordSearchText)+'" aria-label="Search known Demon Lords by name or tile number">'+
   '<p class="dip-subtitle">Only Demon Lords identified through your character’s intelligence records are shown here. You can offer your own surrender to a known rival.</p>'+
   (knownRows||'<div class="dip-empty">'+emptyMessage+'</div>')+
   '</div></div><div class="dip-panel"><div class="dip-panel-heading"><h2>Incoming Surrender Offers</h2><span class="dip-approval">'+number(incoming.length)+' pending</span></div><div class="dip-section">'+
   (offerRows||'<div class="dip-empty">No Demon Lords have offered to surrender to you.</div>')+
   '</div></div>';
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
  content.innerHTML=pendingFlash+
   '<div class="dip-tabs"><button class="dip-tab '+(activeTab==="overview"?"active":"")+'" data-dip-tab="overview">Overview</button><button class="dip-tab '+(activeTab==="war"?"active":"")+'" data-dip-tab="war">War</button><button class="dip-tab '+(activeTab==="countries"?"active":"")+'" data-dip-tab="countries">Known Countries</button><button class="dip-tab '+(activeTab==="parties"?"active":"")+'" data-dip-tab="parties">Known Parties</button><button class="dip-tab '+(activeTab==="demonlords"?"active":"")+'" data-dip-tab="demonlords">Demon Lords</button><button class="dip-tab '+(activeTab==="negotiations"?"active":"")+'" data-dip-tab="negotiations">Negotiations</button><button class="dip-tab '+(activeTab==="history"?"active":"")+'" data-dip-tab="history">History</button></div>'+
   (activeTab==="overview"?renderOverview(ctx):activeTab==="war"?'<section id="warManagementPanel" aria-label="War Management"></section>':activeTab==="parties"?renderKnownParties(ctx):activeTab==="demonlords"?renderDemonLords(ctx):activeTab==="negotiations"?'<div class="dip-panel"><div class="dip-panel-heading"><h2>Known Diplomacy · Pending Offers</h2></div><div class="dip-section">'+renderProposals(ctx,null)+'</div></div>':activeTab==="history"?'<div class="dip-panel"><div class="dip-panel-heading"><h2>Known Diplomacy · History</h2></div><div class="dip-section">'+renderHistory(ctx,null)+'</div></div>':
   '<div class="dip-layout"><div class="dip-panel"><div class="dip-panel-heading"><h2>Known Countries</h2><span class="dip-approval">'+number(ctx.countries.length)+'</span></div><div class="dip-section"><input class="dip-country-search" id="dipCountrySearch" type="search" placeholder="Search identified countries" aria-label="Search known countries by name or origin" value="'+esc(countrySearchText)+'"></div><div class="dip-country-list" id="diplomacyCountryList"></div></div><div class="dip-main">'+(country?renderCountryProfile(ctx,country)+renderCountryActions(ctx,country)+renderInboundAndEvents(ctx,country):'<div class="dip-empty">Your character has not identified any countries yet. Use the Intel tab to send a field expedition; confirmed countries will appear here when reports return.</div>')+'</div></div>');
  if(activeTab==="countries")renderCountryList(ctx,country);
  bindContent(content);
  if(activeTab==="overview"||activeTab==="war")window.renderWarManagementPanel?.();
 }
 function bindContent(content){
  content.onclick=event=>{
   const partyBanner=event.target.closest("[data-dip-party-banner]");if(partyBanner){selectedPartyId=partyBanner.dataset.dipPartyBanner;selectedPartyMemberId=null;render();return}
   const partyMember=event.target.closest("[data-dip-party-member]");if(partyMember){selectedPartyMemberId=partyMember.dataset.dipPartyMember;render();return}
   const partyMemberClose=event.target.closest("[data-dip-party-member-close]");if(partyMemberClose){selectedPartyMemberId=null;render();return}
   const memberProfileBackdrop=event.target.closest("[data-dip-member-profile-backdrop]");if(memberProfileBackdrop){if(event.target===memberProfileBackdrop){selectedPartyMemberId=null;render()}return}
   const partyBackdrop=event.target.closest("[data-dip-party-backdrop]");if(partyBackdrop&&event.target===partyBackdrop){selectedPartyId=null;selectedPartyMemberId=null;render();return}
   const partyClose=event.target.closest("[data-dip-party-close]");if(partyClose){selectedPartyId=null;selectedPartyMemberId=null;render();return}
   const info=event.target.closest("[data-dip-info]");if(info){window.openCountryInfo(info.dataset.dipInfo);return}
   const countryButton=event.target.closest("[data-dip-country]");
   if(countryButton){selectedCountryId=countryButton.dataset.dipCountry;activeTab="countries";flashMessage="";render();return}
   const tab=event.target.closest("[data-dip-tab]");
   if(tab){activeTab=tab.dataset.dipTab;if(activeTab!=="parties")selectedPartyId=null;flashMessage="";render();return}
   const surrenderButton=event.target.closest("[data-dip-surrender]");
   if(surrenderButton){
    const action=surrenderButton.dataset.dipSurrender;
    try{
     if(action==="accept"||action==="decline"){
      const result=window.FantasyWars?.resolveDemonLordSurrenderOffer?.(surrenderButton.dataset.offerId,action==="accept");
      setFlash(action==="accept"?"Surrender accepted. The Lord joined your Vassals and his surviving forces were retained.":"Surrender declined. The Lord was executed under the ordinary defeat rules.",false);
     }else if(action==="offer"){
      const result=window.FantasyWars?.offerDemonLordSurrender?.(surrenderButton.dataset.lordId);
      setFlash(result?.message||"Your surrender offer was delivered to the rival Demon Lord.",false);
     }
    }catch(error){setFlash(error?.message||String(error),true);}
    render();return;
   }
   const button=event.target.closest("[data-dip-action]");
   if(!button)return;
   const action=button.dataset.dipAction,ctx=getContext(),country=ctx.countries.find(c=>c.id===selectedCountryId);
   if(action==="send-resource"){
    const resource=byId("dipResource")?.value||"gold",amount=Number(byId("dipResourceAmount")?.value||0);
    sendAction({type:"send_resource",countryId:selectedCountryId,resource,amount});return;
   }
   if(action==="establish-embassy"){sendAction({type:"establish_embassy",countryId:selectedCountryId});return}
   if(action==="propose-treaty"){
    sendAction({type:"propose_treaty",countryId:selectedCountryId,treatyType:byId("dipTreaty")?.value||"trade_agreement",
     supplierOwnerType:byId("dipIntelSupplier")?.value||"country",currency:byId("dipIntelSupplierCurrency")?.value||"gold"});return;
   }
   if(action==="quote-intel-trade"){
    const selected=(byId("dipIntelTarget")?.value||"").split(":");if(selected.length!==2)return;
    intelTradeDirection=byId("dipIntelDirection")?.value||"buy";intelTradeCurrency=byId("dipIntelCurrency")?.value||"gold";intelTradeTarget=selected.join(":");pendingIntelQuote=null;
    sendAction({type:"quote_intel_trade",countryId:selectedCountryId,direction:intelTradeDirection,targetType:selected[0],targetId:selected[1],currency:intelTradeCurrency});return;
   }
   if(action==="complete-intel-trade"){sendAction({type:"complete_intel_trade",countryId:selectedCountryId,quoteId:button.dataset.quoteId});return;}
   if(action==="offer-vassalage"){sendAction({type:"offer_vassalage",countryId:selectedCountryId});return}
   if(action==="revoke-treaty"){sendAction({type:"revoke_treaty",countryId:selectedCountryId,treatyId:button.dataset.treatyId});return}
   if(action==="respond-accept"||action==="respond-reject"){sendAction({type:"respond_proposal",proposalId:button.dataset.proposalId,accept:action==="respond-accept"});return}
  };
  const direction=content.querySelector("#dipIntelDirection");
  if(direction)direction.onchange=()=>{intelTradeDirection=direction.value;pendingIntelQuote=null;intelTradeTarget="";render();};
  const target=content.querySelector("#dipIntelTarget");
  if(target)target.onchange=()=>{intelTradeTarget=target.value;pendingIntelQuote=null;render();};
  const currency=content.querySelector("#dipIntelCurrency");
  if(currency)currency.onchange=()=>{intelTradeCurrency=currency.value;pendingIntelQuote=null;render();};
  const bindLiveSearch=(id,setValue)=>{
   const search=content.querySelector("#"+id);
   if(!search)return;
   search.oninput=()=>{
    const start=search.selectionStart,end=search.selectionEnd;
    setValue(String(search.value||"").toLowerCase());
    render();
    const replacement=byId(id);
    if(replacement){replacement.focus();if(start!==null&&end!==null)replacement.setSelectionRange(start,end);}
   };
  };
  bindLiveSearch("dipCountrySearch",value=>{countrySearchText=value;});
  bindLiveSearch("dipPartySearch",value=>{partySearchText=value;});
  bindLiveSearch("dipDemonLordSearch",value=>{demonLordSearchText=value;});
 }
 function enter(){
  if(preserveCountryOnNextEnter){preserveCountryOnNextEnter=false;return;}
  activeTab="overview";countrySearchText="",partySearchText="",demonLordSearchText="";flashMessage="";flashError=false;
 }
 function openCountry(countryId){
  const ctx=getContext(),id=String(countryId);
  preserveCountryOnNextEnter=true;activeTab="countries";countrySearchText="";
  if(!ctx.countries.some(country=>String(country.id)===id)){
   selectedCountryId=null;flashMessage="Your character's intelligence has not identified that country yet.";flashError=false;render(ctx);return;
  }
  selectedCountryId=id;flashMessage="";flashError=false;render(ctx);
 }
 function handleActionResult(data){
  actionPending=false;
  if(data?.ok&&data.result?.quote){
   pendingIntelQuote=data.result.quote;intelTradeDirection=pendingIntelQuote.direction;intelTradeCurrency=pendingIntelQuote.currency;
   intelTradeTarget=pendingIntelQuote.targetType+":"+pendingIntelQuote.targetId;flashMessage=data.result.message||"Price quote ready.";flashError=false;
  }else if(data?.ok&&data.result?.transaction){pendingIntelQuote=null;flashMessage=data.result.message||"Intelligence trade completed.";flashError=false;}
  else if(data?.ok){flashMessage=data.result?.message||"Diplomatic action completed.";flashError=false;}
  else {flashMessage=data?.message||"The diplomatic action failed.";flashError=true;}
  const ctx=getContext();render(ctx);
 }
 window.DiplomacyUI=Object.freeze({render,openCountry,enter,handleActionResult});
})();