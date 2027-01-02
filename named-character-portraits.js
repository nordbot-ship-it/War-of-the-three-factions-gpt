(function(root,factory){
  const api=factory();
  if(typeof module!=="undefined"&&module.exports)module.exports=api;
  if(root)root.GameNamedCharacterPortraits=api;
})(typeof window!=="undefined"?window:globalThis,function(){
  "use strict";

  const PORTRAIT_DIRECTORY="assets/creatures/named_characters/";
  const CACHE_VERSION="named-character-portraits-20270101-1";
  const LEVEL_50=50;

  // Keys are the engine's stable storyCharacterKey values, never display names.
  const PORTRAITS=Object.freeze({
    vlad_soara:Object.freeze({file:"vlad_soara.png"}),
    holo_william:Object.freeze({file:"holo_william.png"}),
    cellinia_texas:Object.freeze({
      switchLevel:LEVEL_50,
      pre50:"cellinia_texas_pre50.png",
      post50:"cellinia_texas_post50.png"
    }),
    lappland_saluzzo:Object.freeze({file:"lappland_saluzzo.png"}),
    leon_kennedy:Object.freeze({file:"leon_kennedy.png"}),
    long_haochen:Object.freeze({
      switchLevel:LEVEL_50,
      pre50:"long_haochan_pre50.png",
      post50:"long_haochan_post50.png"
    }),
    ryomen_sukuna:Object.freeze({
      switchLevel:LEVEL_50,
      pre50:"ryomen_sukuna_pre50.png",
      post50:"ryomen_sukuna_post50.png"
    }),
    sung_jin_woo:Object.freeze({
      switchLevel:LEVEL_50,
      pre50:"sung_jinwoo_pre50.png",
      post50:"sung_jinwoo_post50.png"
    }),
    tang_san:Object.freeze({
      switchLevel:LEVEL_50,
      pre50:"tang_san_pre50.png",
      post50:"tang_san_post50.png"
    })
  });

  function getPortraitFilename(character){
    const key=String(character?.storyCharacterKey||"").trim().toLowerCase();
    if(!Object.prototype.hasOwnProperty.call(PORTRAITS,key))return null;
    const entry=PORTRAITS[key];
    if(entry.file)return entry.file;
    const rawLevel=Number(character?.level??character?.characterLevel);
    const level=Number.isFinite(rawLevel)?Math.max(1,Math.floor(rawLevel)):1;
    return level>=entry.switchLevel?entry.post50:entry.pre50;
  }

  function getPortraitPath(character){
    const filename=getPortraitFilename(character);
    return filename?PORTRAIT_DIRECTORY+encodeURIComponent(filename)+"?v="+CACHE_VERSION:null;
  }

  return Object.freeze({
    PORTRAIT_DIRECTORY,
    CACHE_VERSION,
    LEVEL_50,
    PORTRAITS,
    getPortraitFilename,
    getPortraitPath
  });
});
