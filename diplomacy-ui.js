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
 function getContext(){
  const outer=currentState(),inner=outer?.dungeonState||null,world=inner?.world||{},registry=world?.order?.namedAdventurers||null,diplomacy=world?.diplomacy||null;
  const mapCountries=outer?.world?.countries?.countries||[];
  const registryCountries=registry?.countries||{};
  const ids=new Set([...mapCountries.map(c=>String(c.id)),...Object.keys(registryCountries)]);
  const countries=[...ids].map(id=>{
   const map=mapCountries.find(c=>String(c.id)===id)||{};
   const record=registryCountries[id]||{};
   const dc=diplomacy?.countries?.[id]||{};
   return {...map,...record,id,name:map.displayName||map.name||record.name||id,displayName:map.displayName||map.name||record.name||id,
    origin:map.origin||record.origin||"",population:map.population||{},territoryIds:map.territoryIds||[],
    leaderId:record.leaderId||record.governmentHeadId||null,
    factionAlignment:factionOf(dc.factionAlignment||record.factionAlignment||"neutral"),diplomatic:dc};
  }).filter(c=>c.leaderId);
  return {outer,inner,world,registry,diplomacy,countries};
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
 function worldConflict(ctx,countryId){
  const key=["player",String(countryId||"")].sort().join("::");
  return ctx.diplomacy?.countryRelations?.[key]||{status:"peace",updatedDay:0};
 }
 function renderWorldBattleReports(ctx,country){
  const reports=(ctx.inner?.world?.intelligence?.demonLord?.reports||[])
   .filter(report=>report.type==="world_tile_battle"&&(report.targetCountryId===country.id||report.opponentCountryId===country.id))
   .slice(0,8);
  if(!reports.length)return '<div class="dip-empty">No world-battle intelligence has been received about this country.</div>';
  const turn=Number(ctx.inner?.meta?.turn)||1;
  return '<div class="dip-history-list">'+reports.map(report=>{
   const age=Math.max(0,turn-(Number(report.turn)||turn));
   return '<div class="dip-list-row"><div><strong>'+esc(report.title||"World Tile Battle")+' · '+esc(report.outcome||"unknown outcome")+'</strong><p>'+esc(report.summary||"No battle summary recorded.")+'</p><span class="dip-approval">Day '+number(report.day||0)+' · '+age+' turn(s) old · '+number(report.confidence||0)+'% confidence · '+(report.verified?"Verified":"Unverified")+'</span></div></div>';
  }).join("")+'</div>';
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
  const list=byId("diplomacyCountryList"),visible=ctx.countries.filter(c=>(c.name+" "+c.origin+" "+c.factionAlignment).toLowerCase().includes(searchText));
  if(!list)return;
  if(!visible.length){list.innerHTML='<div class="dip-empty">No countries match that search.</div>';return}
  list.innerHTML=visible.sort((a,b)=>{
   const aa=countryOrder.indexOf(factionOf(a.factionAlignment)),bb=countryOrder.indexOf(factionOf(b.factionAlignment));
   return aa-bb||a.name.localeCompare(b.name);
  }).map(c=>{
   const rel=relation(ctx,c.leaderId,"player"),f=factionOf(c.factionAlignment);
   return '<button type="button" class="dip-country-row '+(selected?.id===c.id?"active":"")+'" data-dip-country="'+esc(c.id)+'"><span><span class="dip-country-name">'+esc(c.name)+'</span><span class="dip-country-meta">'+esc(c.origin||"Unknown origin")+' · '+esc(c.governmentType||"Government not recorded")+'</span></span><span class="dip-country-state '+f+'">'+esc(factionName(f))+'<br>'+esc(rel.trustRank)+'</span></button>';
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
  const alreadyVassal=dc.subjectStatus==="vassal",conflict=worldConflict(ctx,country.id),atWar=conflict.status==="war";
  const treatyOpts=Object.entries(treatyNames).filter(([type])=>type!=="vassalage").map(([type,name])=>'<option value="'+type+'">'+esc(name)+'</option>').join("");
  const maxResource={gold:1000,silver:500,copper:500,herb:50,iron:50,hide:50,wood:50};
  return '<div class="dip-action-grid">'+
   '<div class="dip-action-card"><label for="dipResource">Send resources · 5 AP</label><select id="dipResource"><option value="gold">Gold</option><option value="silver">Silver</option><option value="copper">Copper</option><option value="herb">Herbs</option><option value="iron">Iron</option><option value="hide">Hide</option><option value="wood">Wood</option></select><input id="dipResourceAmount" type="number" min="1" max="1000" value="100" aria-label="Amount to send"><button type="button" class="dip-button-primary" data-dip-action="send-resource" '+(ap<5?'disabled':'')+'>Send Aid</button></div>'+
   '<div class="dip-action-card"><label>Establish Embassy · 100 Gold + 10 AP</label><p>'+ (dc.embassy?'An embassy is already established.':'Permanent diplomatic presence; improves relations daily.')+'</p><button type="button" data-dip-action="establish-embassy" class="dip-button-purple" '+(dc.embassy||Number(inv.gold||0)<100||ap<10?'disabled':'')+'>Establish Embassy</button></div>'+
   '<div class="dip-action-card"><label for="dipTreaty">Propose Agreement · 8 AP</label><select id="dipTreaty">'+treatyOpts+'</select><button type="button" data-dip-action="propose-treaty" '+(ap<8?'disabled':'')+'>Propose Agreement</button></div>'+
   '<div class="dip-action-card"><label>World Conflict · '+(atWar?'8 AP to declare / 5 AP to make peace':'8 AP to declare war')+'</label><p>'+(atWar?'Your country is currently at war with this realm. Route intersections between its expeditions and yours can produce tile battles.':'Peace is in effect. Expeditions do not attack this realm merely because its faction alignment differs.')+'</p><button type="button" data-dip-action="'+(atWar?'make-peace':'declare-war')+'" class="'+(atWar?'dip-button-primary':'dip-button-danger')+'" '+(ap<(atWar?5:8)?'disabled':'')+'>'+(atWar?'Make Peace':'Declare War')+'</button></div>'+
   '<div class="dip-action-card"><label>Political Vassalage · 15 AP</label><p>'+(alreadyVassal?'This country is already a Chaos vassal.':'A voluntary submission. Accepted vassalage changes its political faction alignment to Chaos.')+'</p><button type="button" data-dip-action="offer-vassalage" class="dip-button-purple" '+(alreadyVassal||ap<15?'disabled':'')+'>Offer Vassalage</button></div>'+
  '</div>'+
  '<div class="dip-note" style="margin-top:9px">Resource aid is delivered immediately. Protection pacts remain political promises and do not declare war. War is a separate bilateral state; only an explicit declaration makes route encounters hostile. World-tile battle reports update intelligence and national leader relationships.</div>';
 }
 function renderProposals(ctx,country){
  const proposals=(ctx.diplomacy?.proposals||[]).filter(p=>p.status==="pending"&&(p.toCountryId==="player"||p.countryId===country?.id));
  if(!proposals.length)return '<div class="dip-empty">No pending diplomatic proposals.</div>';
  return '<div class="dip-proposal-list">'+proposals.map(p=>{
   const from=ctx.countries.find(c=>c.id===p.countryId);
   const isIncoming=p.toCountryId==="player";
   return '<div class="dip-list-row"><div><strong>'+esc(p.title||label(p.type))+(p.secret?' · Secret':'')+'</strong><p>'+esc(p.description||"A diplomatic offer is awaiting a response.")+'<br>From: '+esc(from?.name||p.fromCountryId)+' · Expires day '+number(p.expiresDay)+'</p></div>'+(isIncoming?'<div class="dip-proposal-buttons"><button type="button" class="dip-button-primary" data-dip-action="respond-accept" data-proposal-id="'+esc(p.id)+'">Accept</button><button type="button" data-dip-action="respond-reject" data-proposal-id="'+esc(p.id)+'">Reject</button></div>':'<span class="dip-approval">Awaiting response</span>')+'</div>';
  }).join("")+'</div>';
 }
 function renderHistory(ctx,country){
  const history=(ctx.diplomacy?.history||[]).filter(h=>!country||h.countryId===country.id).slice(0,12);
  if(!history.length)return '<div class="dip-empty">No diplomatic events have been recorded yet.</div>';
  return '<div class="dip-history-list">'+history.map(h=>'<div class="dip-list-row"><div><strong>Day '+number(h.day)+' · '+esc(label(h.action||"diplomatic event"))+'</strong><p>'+esc(h.text||"Diplomatic event recorded.")+'</p></div></div>').join("")+'</div>';
 }
 function renderCountryProfile(ctx,country){
  const leader=leaderFor(ctx,country),diplomatic=country.diplomatic||{},pop=factionPopulation(country),leaderToPlayer=relation(ctx,country.leaderId,"player"),playerToLeader=relation(ctx,"player",country.leaderId);
  const conflict=worldConflict(ctx,country.id),worldConflictStatus=conflict.status==="war"?"At War":"Peace";
  const traits=leader?.nationalLeadership||{},goals=[traits.primaryGoal,...(traits.secondaryGoals||[])].filter(Boolean);
  const f=factionOf(country.factionAlignment);
  const alignmentChanged=diplomatic.originalFactionAlignment&&diplomatic.originalFactionAlignment!=="chaos"&&f==="chaos";
  const playerRelation='<div class="dip-section"><h3>National Leader ↔ Demon Lord</h3><div class="dip-two-col"><div class="dip-mini-card"><strong>'+esc(leader?.name||"Country leader")+' → Demon Lord</strong><span>How the ruler regards the player Demon Lord.</span><div class="dip-relationship-grid" style="margin-top:8px">'+trustBondFearCards(leaderToPlayer)+'</div></div><div class="dip-mini-card"><strong>Demon Lord → '+esc(leader?.name||"Country leader")+'</strong><span>The player character’s directional relationship toward this ruler.</span><div class="dip-relationship-grid" style="margin-top:8px">'+trustBondFearCards(playerToLeader)+'</div></div></div></div>';
  const otherCountries=ctx.countries.filter(item=>item.id!==country.id);
  const rivalRows=otherCountries.map(n=>{
   const r=relation(ctx,country.leaderId,n.leaderId),bordering=(country.neighborIds||[]).includes(n.id);
   return '<div class="dip-list-row"><div><strong>'+esc(n.name)+(bordering?' · Bordering':'')+'</strong><p>'+esc(factionName(n.factionAlignment))+' · Leader relationship: '+esc(r.trustRank)+' Trust / '+esc(r.bondRank)+' Bond / '+esc(r.fearRank)+' Fear</p></div><button type="button" data-dip-country="'+esc(n.id)+'">View</button></div>';
  }).join("");
  return '<div class="dip-panel dip-profile"><div class="dip-title-row"><div class="dip-emblem">'+(f==="chaos"?"♜":f==="order"?"⚖":"✧")+'</div><div style="min-width:0;flex:1"><h2>'+esc(country.name)+'</h2><div class="dip-subtitle">'+esc(country.origin||"Unknown origin")+' · '+esc(country.polityTitle||"Realm")+' · Capital: '+esc(country.capitalName||"Unknown")+'</div><div class="dip-pills"><span class="dip-pill '+f+'">'+esc(factionName(f))+'</span><span class="dip-pill">'+esc(countryStatus(country))+'</span><span class="dip-pill">'+esc(country.governmentType||"Government unknown")+'</span>'+(alignmentChanged?'<span class="dip-pill chaos">Former '+esc(factionName(diplomatic.originalFactionAlignment))+'</span>':'')+'</div></div></div>'+
   '<div class="dip-overview-grid"><div class="dip-stat"><span>Territories</span><b>'+number(country.territoryCount||country.territoryIds?.length)+'</b></div><div class="dip-stat"><span>Population</span><b>'+number(pop.total)+'</b></div><div class="dip-stat"><span>Adventurers</span><b>'+number(pop.total?((Number(pop.order)||0)+(Number(pop.neutral)||0)):0)+'</b></div><div class="dip-stat"><span>Autonomy</span><b>'+number(diplomatic.autonomy??100)+'%</b></div></div>'+
   '<div class="dip-section"><h3>National Leader</h3><div class="dip-two-col"><div class="dip-mini-card"><strong>'+esc(leader?.name||"Leader not found")+'</strong><span>S-Rank national leader · Level '+number(leader?.level||1)+' · '+esc(leader?.className||"Class unknown")+' · '+esc(leader?.status||"government")+'</span></div><div class="dip-mini-card"><strong>National loyalty</strong><span>'+number(diplomatic.loyalty??100)+'/100'+(diplomatic.subjectStatus==="vassal"?" · Subject loyalty":" · Independent government")+'</span></div></div></div>'+
   '<div class="dip-section"><h3>Political Goals</h3><div class="dip-two-col">'+goals.map((goal,index)=>'<div class="dip-mini-card"><strong>'+(index===0?"Primary Objective":"Secondary Objective")+'</strong><span>'+esc(goalNames[goal]||label(goal))+'</span></div>').join("")+'</div></div>'+
   '<div class="dip-section"><h3>Leader Traits</h3>'+renderTraitGrid(leader)+'</div>'+
   playerRelation+
   '<div class="dip-section"><h3>Bordering Countries</h3>'+renderNeighbors(ctx,country)+'</div>'+
   '<div class="dip-section"><h3>National Relationships with Other Country Leaders</h3>'+(rivalRows||'<div class="dip-empty">No neighboring country relationships are available.</div>')+'</div>'+
   '<div class="dip-section"><h3>World Conflict Status</h3><div class="dip-mini-card"><strong>'+worldConflictStatus+'</strong><span>Last changed day '+number(conflict.updatedDay||0)+'. Only explicit war status makes this country\'s travelling expeditions hostile to the Demon Lord. Faction alignment alone never starts a war.</span></div></div>'+
   '<div class="dip-section"><h3>World-Battle Intelligence</h3>'+renderWorldBattleReports(ctx,country)+'</div>'+
   '<div class="dip-section"><h3>Faction Population Composition</h3><div class="dip-two-col">'+[['Chaos',pop.chaos],['Order',pop.order],['Neutral',pop.neutral]].map(([name,value])=>'<div class="dip-mini-card"><strong>'+name+'</strong><span>'+number(value)+' people · '+(pop.total?((value/pop.total)*100).toFixed(1):"0.0")+'%</span></div>').join("")+'</div></div></div>';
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
  const records=ctx.countries.map(c=>{
   const r=relation(ctx,c.leaderId,"player");
   return '<div class="dip-list-row"><div><strong>'+esc(c.name)+'</strong><p>'+esc(factionName(c.factionAlignment))+' · '+esc(r.trustRank)+' Trust / '+esc(r.bondRank)+' Bond / '+esc(r.fearRank)+' Fear</p></div><button type="button" data-dip-country="'+esc(c.id)+'">Inspect</button></div>';
  }).join("");
  const active=(ctx.diplomacy?.treaties||[]).filter(t=>t.status==="active").length,pending=(ctx.diplomacy?.proposals||[]).filter(p=>p.status==="pending").length,vassals=ctx.countries.filter(c=>c.diplomatic?.subjectStatus==="vassal").length;
  return '<div class="dip-layout"><div class="dip-panel"><div class="dip-panel-heading"><h2>Diplomatic Summary</h2></div><div class="dip-section"><div class="dip-overview-grid"><div class="dip-stat"><span>Countries</span><b>'+number(ctx.countries.length)+'</b></div><div class="dip-stat"><span>Agreements</span><b>'+number(active)+'</b></div><div class="dip-stat"><span>Pending</span><b>'+number(pending)+'</b></div><div class="dip-stat"><span>Chaos Vassals</span><b>'+number(vassals)+'</b></div></div><p style="margin-top:12px">National leaders are the existing S-rank government heads. Each leader has their own strategic goals and directional relationship values.</p></div></div><div class="dip-panel"><div class="dip-panel-heading"><h2>Country Relations</h2></div><div class="dip-section"><div class="dip-treaty-list">'+(records||'<div class="dip-empty">No country records are available.</div>')+'</div></div></div></div>';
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
   '<div class="dip-tabs"><button class="dip-tab '+(activeTab==="countries"?"active":"")+'" data-dip-tab="countries">Countries</button><button class="dip-tab '+(activeTab==="overview"?"active":"")+'" data-dip-tab="overview">Overview</button><button class="dip-tab '+(activeTab==="negotiations"?"active":"")+'" data-dip-tab="negotiations">Negotiations</button><button class="dip-tab '+(activeTab==="history"?"active":"")+'" data-dip-tab="history">History</button></div>'+
   (activeTab==="overview"?renderOverview(ctx):activeTab==="negotiations"?'<div class="dip-panel"><div class="dip-panel-heading"><h2>All Pending Offers</h2></div><div class="dip-section">'+renderProposals(ctx,null)+'</div></div>':activeTab==="history"?'<div class="dip-panel"><div class="dip-panel-heading"><h2>All Diplomatic History</h2></div><div class="dip-section">'+renderHistory(ctx,null)+'</div></div>':
   '<div class="dip-layout"><div class="dip-panel"><div class="dip-panel-heading"><h2>Countries</h2><span class="dip-approval">'+number(ctx.countries.length)+'</span></div><div class="dip-section"><input class="dip-country-search" id="dipCountrySearch" placeholder="Search by country, origin or faction" value="'+esc(searchText)+'"></div><div class="dip-country-list" id="diplomacyCountryList"></div></div><div class="dip-main">'+(country?renderCountryProfile(ctx,country)+renderCountryActions(ctx,country)+renderInboundAndEvents(ctx,country):'<div class="dip-empty">No countries are available.</div>')+'</div></div>');
  if(activeTab==="countries")renderCountryList(ctx,country);
  bindContent(content);
 }
 function bindContent(content){
  content.onclick=event=>{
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
   if(action==="declare-war"){sendAction({type:"declare_war",countryId:selectedCountryId});return}
   if(action==="make-peace"){sendAction({type:"make_peace",countryId:selectedCountryId});return}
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
  selectedCountryId=String(countryId);activeTab="countries";searchText="";flashMessage="";
  render();
 }
 function handleActionResult(data){
  actionPending=false;
  if(data?.ok){const message=data.result?.message||"Diplomatic action completed.";setFlash(message,false);}
  else setFlash(data?.message||"The diplomatic action failed.",true);
  const ctx=getContext();render(ctx);
 }
 window.DiplomacyUI=Object.freeze({render,openCountry,handleActionResult});
})();