(function(root,factory){
  const api=factory();
  if(typeof module!=="undefined"&&module.exports)module.exports=api;
  if(root)root.DungeonMasterPublicText=api;
})(typeof window!=="undefined"?window:globalThis,function(){
  "use strict";
  const RULES=Object.freeze([
    /\b(?:this|our|the)\s+(?:(?:entire|whole|real)\s+)?(?:world|war|conflict|battle)\s+(?:is|was|are|were)\s+(?:(?:just|only)\s+)?(?:a\s+)?(?:game|simulation)\b/i,
    /\b(?:video\s+game|simulation\s+world|game\s+world|world\s+simulation)\b/i,
    /\b(?:demon\s+lords?)\s+(?:were|was|are|is|used\s+to\s+be|once\s+were|once\s+was)\s+(?:once\s+)?(?:all\s+)?(?:human|humans|people)\b/i,
    /\b(?:former|ex|once)\s+human\s+demon\s+lords?\b/i,
    /\b(?:benevolent|good|holy)\s+angel\b.{0,140}\b(?:evil|demon|false|lie|deception|dungeon\s+master)\b/i,
    /\bangel\b.{0,140}\b(?:evil\s+god|dungeon\s+master|is\s+actually\s+evil|is\s+a\s+lie|is\s+false|is\s+a\s+demon)\b/i,
    /\b(?:angel|benevolent\s+angel)\s+(?:is|was)\s+(?:the\s+)?(?:evil|demon|dungeon\s+master)\b/i
  ]);
  function normalize(value,maxLength=500){
    return String(value??"").replace(/[\u0000-\u001f\u007f]/g," ").replace(/\s+/g," ").trim().slice(0,Math.max(0,Number(maxLength)||500));
  }
  function violations(value){
    const text=normalize(value,2000);
    return RULES.filter(pattern=>pattern.test(text)).map(pattern=>pattern.source);
  }
  function isSafe(value){return violations(value).length===0;}
  function safe(value,maxLength=500){
    const text=normalize(value,maxLength);
    return isSafe(text)?text:"";
  }
  return Object.freeze({normalize,violations,isSafe,safe});
});
