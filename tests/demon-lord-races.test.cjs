<!doctype html>
<!--
=== INSTRUCTIONS FOR CHATGPT ===
Repo: https://github.com/nordbot-ship-it/War-of-the-three-factions-gpt   Branch: main
Task: publish the new world map. Commit these three attached files to the repository root:
  1. index.html          (this file, replaces the current one)
  2. territories.js      (new: 20,000 precomputed territory polygons)
  3. world_map_game.jpg  (new: map image)
Rules:
  - Upload the files exactly as attached. Do not retype, reformat, shorten or regenerate
    territories.js or the JPG. If you cannot upload a file byte for byte, stop and say so.
  - Keep the file names. Do not change engine.js, dev.html or any other file.
  - This file was built on commit 505893b. If index.html on main has changed since then,
    stop and report the difference instead of overwriting it.
  - You may delete this comment block before committing. Change nothing else.
  - Commit message: "Replace grid territories with polygon world map"
  - After pushing, open the game and check: Play > Chaos is enabled, zooming shows
    irregular borders, a territory can be selected, and the game starts.
================================
-->
<html lang="en">
<head>
<meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<meta name="theme-color" content="#101820"><title>Dungeon Battle Royale</title>
<style>
:root{color-scheme:dark;--bg:#101419;--panel:#1b2228;--line:#3d4b52;--text:#eee;--muted:#aab6bb}
*{box-sizing:border-box}body{margin:0;background:var(--bg);color:var(--text);font:16px/1.45 system-ui,-apple-system,BlinkMacSystemFont,"Segoe UI",sans-serif}
button{font:inherit;border:1px solid #66757b;background:#29343a;color:#f4f4f4;border-radius:9px;padding:12px 15px;min-height:44px;cursor:pointer}button:disabled{opacity:.35;cursor:not-allowed}
header{display:flex;justify-content:space-between;align-items:center;padding:12px 15px;border-bottom:1px solid #333;background:#141a1e;position:sticky;top:0;z-index:10}
.brand{font-weight:750;letter-spacing:.04em}.small{font-size:12px;color:var(--muted)}main{max-width:1200px;margin:auto;padding:22px 16px 50px}.screen{display:none}.screen.active{display:block}.generation-screen{min-height:70vh;display:none;align-items:center;justify-content:center;text-align:center}.generation-screen.active{display:flex}.generation-card{width:min(100%,460px);padding:38px 24px;background:var(--panel);border:1px solid #3b454a;border-radius:16px;box-shadow:0 18px 60px #0008}.generation-card h1{margin:18px 0 6px}.generation-card p{margin:6px 0}.generation-spinner{width:42px;height:42px;margin:0 auto;border:4px solid #59636a;border-top-color:#c9a4ff;border-radius:50%;animation:worldSpin .9s linear infinite}@keyframes worldSpin{to{transform:rotate(360deg)}}
h1{font-size:clamp(25px,6vw,38px);line-height:1.15;margin:8px 0 12px}h2{font-size:21px;margin:0 0 12px}p{color:#c9d0d2}.stack{display:grid;gap:12px}.menu{max-width:430px;margin:9vh auto 0}.menu button{width:100%;font-size:17px}.panel{background:var(--panel);border:1px solid #333;border-radius:14px;padding:16px;margin:14px 0}.muted{color:var(--muted)}.row{display:flex;gap:10px;flex-wrap:wrap;align-items:center}.row>*{flex:1}.back{background:transparent}.factions{display:grid;grid-template-columns:1fr;gap:10px}.faction{min-height:76px;text-align:left}.faction strong{display:block;font-size:18px}.faction span{font-size:13px;color:#aaa}.faction.chaos{border-color:#88734c;background:#29251d}.stats{display:grid;grid-template-columns:repeat(3,1fr);gap:8px}.stat{background:#222b30;border-radius:8px;padding:10px}.stat b{display:block;font-size:19px}.notice{border-left:3px solid #b99a60;padding:9px 12px;background:#242a2c;color:#d0d3d1;font-size:14px}
.mapwrap{position:relative;box-sizing:border-box;width:100%;height:auto;aspect-ratio:3344 / 1882;min-height:0;background:#071b2b;border:1px solid #647078;border-radius:10px;overflow:hidden;touch-action:none}
.world-map-info{display:flex;flex-direction:column;align-items:stretch;justify-content:center;gap:4px;padding:12px}
.world-map-toolbar{display:flex;align-items:center;gap:8px;width:100%;flex-wrap:nowrap}
.world-map-toolbar .mapmodes{display:flex;flex:1 1 auto;width:auto;max-width:none;min-width:0;gap:7px;flex-wrap:nowrap;margin:0 0 4px}
.world-map-info .mapmodes button{flex:1 1 0;min-width:0;white-space:nowrap;padding:8px 12px}
.world-map-info .mapcontrols-inline{position:static;display:flex;flex:0 0 auto;align-items:center;gap:5px;z-index:auto}
.world-map-info .mapcontrols-inline button{width:38px;height:38px;min-height:38px;padding:0;font-size:20px}
.world-map-info .mapcontrols-inline button.reset{width:auto;padding:0 10px;font-size:11px}
.world-map-info p{margin:2px 0;line-height:1.4;overflow-wrap:anywhere}
.world-action-buttons{display:flex;justify-content:flex-start;gap:10px;flex-wrap:wrap;margin-top:5px}
.world-action-buttons button{flex:0 0 auto;min-width:140px}.claim-marker{position:absolute;z-index:20;pointer-events:auto;width:68px;height:76px;padding:0;border:0;background:transparent;box-shadow:none;transform:translate(-50%,-100%);cursor:pointer;filter:drop-shadow(0 3px 7px #000b);animation:claimPulse 1.6s ease-in-out infinite}.claim-marker svg{display:block;width:100%;height:100%;overflow:visible}.claim-marker:focus-visible{outline:3px solid #fff;outline-offset:4px;border-radius:50%}@keyframes claimPulse{0%,100%{opacity:1}50%{opacity:.7}}
.country-info-backdrop{position:fixed;inset:0;z-index:1000;background:rgba(0,0,0,.86);display:grid;place-items:center;padding:2vh 2vw;overflow-y:auto}
.country-info-panel{width:min(1160px,96vw);max-height:min(92vh,960px);overflow:auto;background:#1b1b1b;border:1px solid #a58a52;border-radius:16px;padding:20px 24px;box-shadow:0 20px 80px rgba(0,0,0,.8)}
.country-info-panel h2{margin:8px 0 4px;font-size:25px;color:#e7d29b}
.country-info-title-row{display:flex;align-items:center;gap:12px;padding-bottom:8px;border-bottom:1px solid #45413a;margin-bottom:12px}
.country-info-title-row h2{margin:0 0 3px}
.country-info-emblem{flex:0 0 46px;width:46px;height:52px;filter:drop-shadow(0 2px 4px #0008)}
.country-info-emblem svg{display:block;width:100%;height:100%}
.country-polity-label{font-size:12px;letter-spacing:.08em;text-transform:uppercase;color:#d5bd83}
.country-info-summary{margin:0 0 12px}
.country-info-grid{display:grid;grid-template-columns:minmax(270px,.82fr) minmax(0,1.18fr);gap:16px;align-items:start}
.country-info-column{min-width:0}
.country-info-block{background:#171717;border:1px solid #393939;border-radius:11px;padding:12px 14px;margin:0 0 12px}
.country-info-block h3{margin:0 0 9px;color:#e7d29b;font-size:15px}
.country-info-block p{margin:6px 0}
.country-named-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px}
.country-named-locations{min-width:0;padding:8px 10px;background:#111;border:1px solid #3d3d3d;border-radius:9px;margin:0}
.country-named-locations b{display:block;margin-bottom:4px;color:#e7d29b;font-size:12px}
.country-named-locations span{display:block;font-size:12px;color:#d0d5d6;line-height:1.6;overflow-wrap:anywhere}
.country-info-panel h3{margin:18px 0 8px;color:#e7d29b;font-size:16px}
.country-population-bar{display:flex;width:100%;height:18px;overflow:hidden;border-radius:999px;background:#111;border:1px solid #69747b;margin:9px 0;isolation:isolate}
.country-population-segment{height:100%;min-width:0;display:flex;align-items:center;justify-content:center;overflow:visible;transition:width .2s ease;font-size:10px;font-weight:800;line-height:1;font-variant-numeric:tabular-nums;white-space:nowrap}
.country-population-segment.order{background:#f3f2ed;color:#17212b}
.country-population-segment.neutral{background:#347fe5;color:#fff}
.country-population-segment.chaos{background:#8652c5;color:#fff}
.country-population-segment span{display:block;max-width:100%;padding:0 3px;overflow:hidden;text-overflow:clip}
.country-structure-lines{padding:9px 10px;background:#111;border:1px solid #3d3d3d;border-radius:9px;margin:8px 0 0;line-height:1.65;font-size:13px}
.country-info-backdrop.hidden{display:none!important}#cloudSaveStatus,#cloudSaveStatusSaves{margin:8px 0;color:#aab6bb}#cloudSaveConflict{border-color:#a58a52}#cloudSaveConflict .row{display:flex;gap:8px;flex-wrap:wrap}#cloudSaveConflict .row button{flex:1 1 190px}#cloudSaveHistoryList .cloud-history-item{display:flex;gap:10px;align-items:center;justify-content:space-between;flex-wrap:wrap;padding:9px;border:1px solid #3d4b52;border-radius:8px}#cloudSaveHistoryList .cloud-history-item span{font-size:12px;color:#aab6bb}
@media(max-width:760px){
 .country-info-backdrop{padding:10px}
 .country-info-panel{width:100%;max-height:94vh;padding:16px}
 .country-info-grid{grid-template-columns:1fr;gap:10px}
 .country-named-grid{grid-template-columns:repeat(2,minmax(0,1fr))}
}
@media(max-width:480px){
 .country-info-panel{padding:13px}
 .country-named-grid{grid-template-columns:1fr}
 .country-population-bar{height:16px}
 .country-population-segment{font-size:9px}
 .country-population-segment span{padding:0 2px}
}
@media(max-width:760px){
 .world-map-toolbar{flex-wrap:wrap}
 .world-map-toolbar .mapmodes{flex:1 1 100%}
 .world-map-info .mapcontrols-inline{margin:0 0 3px}
}
#worldMap{will-change:transform;position:absolute;inset:0;display:block;width:100%;height:100%;object-fit:fill;cursor:grab}#worldMap.dragging{cursor:grabbing}.maphud{position:absolute;left:10px;top:10px;display:flex;gap:6px;flex-wrap:wrap;pointer-events:none}.maphud span{background:#101820d9;border:1px solid #71818a;border-radius:6px;padding:5px 8px;font-size:11px;color:#e7e6dc}.mapcontrols{position:absolute;right:12px;bottom:12px;display:flex;gap:6px;z-index:3}.mapcontrols button{width:42px;height:42px;padding:0;font-size:22px;font-weight:700;background:#101820eF;border:1px solid #a5b1b4;color:#fff;box-shadow:0 2px 8px #0008}.mapcontrols button.reset{width:auto;padding:0 12px;font-size:12px}.sectionnav{display:flex;gap:8px;margin:0 0 14px}.sectionnav button{flex:1;background:#202b31;border:1px solid #62727a;color:#d8e0df;border-radius:9px;padding:10px 12px;font-weight:700}.sectionnav button.active{background:#52656b;border-color:#e0c77b;color:#fff}.sectionnav .menu-icon{flex:0 0 42px;width:42px;padding:8px 0;font-size:19px;line-height:1}#dungeonFrame{display:block;width:100%;height:100%;min-height:0;border:0;background:transparent}
body.in-game{height:100dvh;overflow:hidden;display:flex;flex-direction:column}
body.in-game>header{height:54px;min-height:54px;flex:0 0 54px;padding:8px 18px}
body.in-game>#mainInterfaceNav{height:50px;min-height:50px;flex:0 0 50px;margin:0;padding:5px 12px;background:#111a20;border-bottom:1px solid #35434a}
body.in-game>#mainInterfaceNav button{min-height:38px;padding:7px 14px;border-radius:7px}
body.in-game>main{width:100%;max-width:none;flex:1;min-height:0;height:auto;margin:0;padding:0;overflow:hidden}
body.in-game>main>.screen{height:100%;min-height:0}
body.in-game>main>#game.active{display:flex;flex-direction:column;align-items:stretch;gap:10px;overflow-x:hidden;overflow-y:auto;padding:10px clamp(12px,2vw,28px) 24px;box-sizing:border-box}
body.in-game>main>#game.active>.panel{flex:0 0 auto;width:100%;min-width:0;min-height:0;margin:0;box-sizing:border-box}
body.in-game>main>#game.active>.panel:first-child{display:flex;flex-direction:column;align-items:stretch;overflow:visible;padding:10px}
body.in-game>main>#game.active>.panel:first-child .mapwrap{flex:0 0 auto;width:100%;max-width:none;height:auto;aspect-ratio:3344 / 1882;margin:0}
body.in-game>main>#game.active>.world-map-info{overflow:visible}
body.in-game>main>#game.active>.expedition-panel{display:flex;flex-direction:column;align-items:stretch}
body.in-game>main>#dungeon.active{overflow:hidden}
body.in-game>main>#dungeon.active #dungeonFrame{height:100%;border-radius:0}
@media(max-width:760px){body.in-game>header{padding:7px 10px}body.in-game>#mainInterfaceNav{padding:4px 8px}body.in-game>main>#game.active{padding:8px;gap:6px}body.in-game>main>#game.active>.panel:first-child{padding:7px}.world-map-info .mapmodes{max-width:none}.world-map-info .mapmodes button{padding:8px 6px;font-size:11px}}#topStatus{font-size:18px;font-weight:800;letter-spacing:.01em}.mapmodes{display:flex;gap:7px;flex-wrap:wrap;margin:10px 0}.mapmodes button{flex:1 1 125px;padding:9px 11px;background:#202b31;border:1px solid #62727a;color:#d8e0df;font-size:12px}.mapmodes button.active{background:#52656b;border-color:#e0c77b;color:#fff;box-shadow:inset 0 0 0 1px #e0c77b}.maplegend{display:flex;gap:12px;flex-wrap:wrap;font-size:12px;color:#ccc;margin:10px 0}.swatch{display:inline-block;width:10px;height:10px;border:1px solid #ddd;margin-right:4px}.swatch.you{background:#bd3939}.swatch.chaos{background:#241b27}.swatch.order{background:#e7e5d8}.swatch.neutral{background:#78878a}.mapnote{font-size:12px;color:#aeb9bb}.start-actions{display:grid;gap:10px;margin-top:12px}.start-actions button{width:100%}
@media(min-width:600px){.factions{grid-template-columns:repeat(3,1fr)}.faction{min-height:125px}}.hidden{display:none!important}
.raid-list,.expedition-actions{display:flex;gap:8px;flex-wrap:wrap;margin:10px 0}.raid-list .active{border-color:#f0c46c;background:#4a5a60}.raid-members{display:grid;grid-template-columns:repeat(auto-fill,minmax(220px,1fr));gap:6px;margin-bottom:12px}.raid-members label{display:flex;gap:8px;padding:8px;border:1px solid #46545b;border-radius:8px}#raidName{padding:8px;background:#111;color:inherit;border:1px solid #62727a;border-radius:8px}
@media(min-width:761px){
body.in-game>main>#game.active{display:grid;grid-template-columns:minmax(0,1.9fr) minmax(0,1fr);grid-template-rows:minmax(220px,1fr) auto;gap:8px;padding:8px 16px;overflow:auto}
body.in-game>main>#game.active>.panel{margin:0;min-width:0}
body.in-game>main>#game.active>.panel:first-child{grid-column:1/-1;min-height:0;padding:6px}
body.in-game>main>#game.active>.panel:first-child .mapwrap{flex:1 1 0;height:100%;aspect-ratio:auto;container-type:size}
#gameMapWrap>#worldMap{inset:auto;left:0;top:calc((100cqh - 100cqw*941/1672)/2);width:100%;height:auto;aspect-ratio:1672/941}
#game>.panel:not(:first-child){padding:8px 12px;font-size:12px}
#game h2{margin:0;font-size:16px}#game #territoryName{margin:2px 0}#game .stats{display:flex;gap:6px;margin:4px 0}#game .stat{flex:1;padding:4px 8px}#game .stat b{font-size:14px}#game .row button{padding:6px 10px}
}
body.in-game>header{display:none}body.in-game>#mainInterfaceNav{height:28px;min-height:28px;flex:0 0 28px;padding:3px 12px}body.in-game>#mainInterfaceNav button{min-height:0;height:21px;padding:0 14px;line-height:19px;font-size:13px;display:flex;align-items:center;justify-content:center}
@media screen and (orientation:landscape) and (hover:none) and (pointer:coarse) and (max-width:1024px) and (max-height:600px){
 body.in-game>#mainInterfaceNav{position:relative;z-index:100;flex:0 0 28px}
 body.in-game>main>#game.active{display:flex;flex-direction:column;align-items:stretch;gap:6px;overflow-x:hidden;overflow-y:auto;padding:8px;-webkit-overflow-scrolling:touch;overscroll-behavior-y:contain}
 body.in-game>main>#game.active>.panel{flex:0 0 auto;min-height:0}
 body.in-game>main>#game.active>.panel:first-child{display:flex;align-items:center;justify-content:center;padding:7px}
 body.in-game>main>#game.active>.panel:first-child .mapwrap{flex:0 0 auto;width:min(100%,calc(177.79dvh - 131.57px));height:auto;max-width:100%;aspect-ratio:3344 / 1882;min-height:0;margin:0 auto;touch-action:pan-y}
}

.character-creation{max-width:900px;margin:20px auto;padding:0 12px}.character-fields{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:14px}.character-field{display:grid;gap:7px}.character-field input[type="text"]{width:100%;min-height:46px;border:1px solid #66757b;border-radius:9px;padding:10px 12px;background:#202a30;color:var(--text);font:inherit}.gender-options{display:flex;gap:10px;flex-wrap:wrap}.gender-choice{display:flex;align-items:center;gap:9px;flex:1;min-width:120px;padding:12px;border:1px solid var(--line);border-radius:10px;background:#202a30;cursor:pointer}.gender-choice input{accent-color:#c9a4ff;width:18px;height:18px}.skill-options{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:10px}.starting-skill-option{display:flex;align-items:flex-start;gap:10px;padding:12px;border:1px solid var(--line);border-radius:10px;background:#202a30;cursor:pointer;min-height:88px}.starting-skill-option:has(input:checked){border-color:#c9a4ff;background:#30263c;box-shadow:0 0 0 1px #c9a4ff inset}.starting-skill-option input{margin-top:4px;accent-color:#c9a4ff}.starting-skill-copy{display:grid;gap:4px}.starting-skill-copy strong{font-size:15px}.starting-skill-copy span{font-size:13px;color:var(--muted)}@media(max-width:640px){.character-fields,.skill-options{grid-template-columns:1fr}.character-creation{margin:8px auto}.starting-skill-option{min-height:0}}
</style>
<link rel="stylesheet" href="diplomacy.css?v=known-party-details-20261231-1">
</head>
<body>
<header><div class="brand">DUNGEON BATTLE ROYALE</div><div class="small" id="topStatus">Turn 1 · Day 1</div></header><nav id="mainInterfaceNav" class="sectionnav hidden" aria-label="Main interfaces"><button type="button" data-main-view="world" aria-pressed="false">World</button><button type="button" data-main-view="dungeon" aria-pressed="false">Dungeon</button><button type="button" data-main-view="diplomacy" aria-pressed="false">Diplomacy</button><button type="button" id="gameMenu" class="menu-icon" aria-label="Open game menu" title="Menu">☰</button></nav>
<main>
<section id="home" class="screen active"><div class="menu stack"><div class="small">A text-based, turn-based world simulation</div><h1>World of<br>Three Factions</h1><p>A shattered fantasy world. Three factions. Ten years to decide its fate.</p><button id="newGame">Play</button><button id="continueGame" disabled>Continue Game</button><button id="loadMenu">Load Save</button><p id="cloudSaveStatus" class="small" role="status" aria-live="polite">Checking cloud save configuration…</p><div class="notice">Mythic Continents & Elemental Isles · 20,000 land-qualified territories.</div></div></section>
<section id="faction" class="screen"><button class="back" data-go="home">← Main Menu</button><h1>Choose your faction</h1><p>Your choice determines your starting position and the rules that govern you.</p><p class="small" id="atlasStatus" role="status">Loading the world atlas and preparing 20,000 territories…</p><div class="factions"><button class="faction chaos" id="chooseChaos" disabled><strong>Chaos</strong><span>Demon Lords · Playable</span></button><button class="faction" disabled><strong>Law / Order</strong><span>Not yet playable</span></button><button class="faction" disabled><strong>Neutral</strong><span>Not yet playable</span></button></div></section>
<section id="character" class="screen"><button class="back" data-go="faction">← Back to Factions</button><div class="character-creation stack"><h1>Create your Demon Lord</h1><p>Choose your character identity.</p><div class="panel stack"><div class="character-fields"><label class="character-field" for="characterName"><strong>Character name</strong><input id="characterName" type="text" maxlength="40" autocomplete="off" placeholder="Enter your character name"></label><div class="character-field"><strong>Gender</strong><div class="gender-options" role="radiogroup" aria-label="Character gender"><label class="gender-choice"><input type="radio" name="characterGender" value="Male"><span>Male</span></label><label class="gender-choice"><input type="radio" name="characterGender" value="Female"><span>Female</span></label></div></div></div></div><button id="characterContinue" class="primary wide" disabled>Continue to starting territory</button></div></section>
<section id="setup" class="screen"><button class="back" data-go="character">← Back to Character</button><h1>Choose your starting territory</h1><div class="mapwrap" id="setupWrap"><canvas id="worldMap" width="1672" height="941" aria-label="Mythic Continents and Elemental Isles world map"></canvas><div class="maphud"><span>MYTHIC CONTINENTS & ELEMENTAL ISLES</span><span id="setupZoom">Zoom 1.0×</span></div><div class="mapcontrols" aria-label="Map zoom controls"><button type="button" data-map-zoom="out" data-map="setup" aria-label="Zoom out">−</button><button type="button" data-map-zoom="in" data-map="setup" aria-label="Zoom in">+</button><button type="button" class="reset" data-map-zoom="reset" data-map="setup">Reset</button></div><button type="button" id="claimTerritoryBtn" class="claim-marker" aria-label="Claim this territory and start the game" title="Claim territory" hidden><svg viewBox="0 0 68 76" aria-hidden="true"><path d="M34 3C16.9 3 3 16.2 3 32.6c0 15.8 12.7 28.6 28.5 29.3L27 73l16-11.7C55.8 57.8 65 46.3 65 32.6 65 16.2 51.1 3 34 3Z" fill="#c9a4ff" stroke="#fff" stroke-width="3.2" stroke-linejoin="round"/><path d="M19 30 15 18l13 7c4-2 8-2 12 0l13-7-4 13c2 4 2 9-1 13-3 5-8 7-14 7s-12-2-15-7c-3-4-3-9 0-14Z" fill="#57377e" stroke="#fff" stroke-width="1.8" stroke-linejoin="round"/><path d="m25 35 5 2m13-2-5 2" stroke="#f7efff" stroke-width="3.4" stroke-linecap="round"/><path d="M30 45q4 4 8 0" fill="none" stroke="#f7efff" stroke-width="2" stroke-linecap="round"/></svg></button></div></section>
<section id="generating" class="screen generation-screen" aria-live="polite"><div class="generation-card"><div class="generation-spinner" aria-hidden="true"></div><h1>Generating World...</h1><p>This may take a few minutes. Please wait.</p><p class="small">Calculating territories, terrain, factions, and borders.</p></div></section>
<section id="game" class="screen">

<div class="panel"><div class="mapwrap" id="gameMapWrap"><div class="maphud"><span>WORLD MAP</span><span id="gameZoom">Zoom 1.0×</span></div><button type="button" id="countryInfoMarker" class="claim-marker" aria-label="Open country information" title="Country information" hidden></button></div></div><div class="panel world-map-info"><div class="world-map-toolbar"><div class="mapmodes" role="group" aria-label="World map view"><button type="button" data-map-mode="default" class="active" aria-pressed="true">Default</button><button type="button" data-map-mode="factions" aria-pressed="false">Factions</button><button type="button" data-map-mode="naked" aria-pressed="false">Clear</button></div><div class="mapcontrols mapcontrols-inline" aria-label="Map zoom controls"><button type="button" data-map-zoom="out" data-map="game" aria-label="Zoom out">−</button><button type="button" data-map-zoom="in" data-map="game" aria-label="Zoom in">+</button><button type="button" class="reset" data-map-zoom="reset" data-map="game">Reset</button></div></div><p id="ownershipSummary" class="small">Territory ownership test not generated.</p><p id="territoryInfo" class="small">Select a territory to inspect it. Zoom in to see territory boundaries.</p><div class="row world-action-buttons"><button type="button" id="invadeSelectedDemonLord" disabled>Invade Rival Dungeon</button><span id="rivalInvasionStatus" class="small" aria-live="polite">Select a known rival dungeon to invade.</span></div></div>
<div class="panel"><h2>Your Territory</h2><p id="territoryName">The Ashen Reach</p><div class="stats"><div class="stat"><span class="small">In-game day</span><b id="dayLarge">1</b></div><div class="stat"><span class="small">Turn</span><b id="turn">1 / 3</b></div><div class="stat"><span class="small">Time</span><b id="time">00:00–08:00</b></div></div><div class="row world-action-buttons"><button id="endTurn">End Turn</button><button id="saveGame">Save Game</button></div></div>
</section>
<section id="diplomacy" class="screen diplomacy-screen"><div class="diplomacy-page"><div class="diplomacy-page-heading"><div><h1>Diplomacy</h1></div><div class="diplomacy-resource-summary" id="diplomacyResourceSummary">Connecting to the world...</div></div><div id="diplomacyContent" aria-live="polite"><div class="diplomacy-loading">The diplomatic registry is initializing.</div></div></div></section>
<div id="raidModal" class="country-info-backdrop hidden"><section class="country-info-panel" role="dialog" aria-modal="true" aria-label="Raid parties"><h2>Raid Parties</h2><div class="row"><input id="raidName" maxlength="30" placeholder="Party name"><button type="button" id="raidNew">Form new party</button></div><div id="raidList" class="raid-list"></div><h3>Members</h3><div id="raidMembers" class="raid-members"></div><p id="expeditionStatus" class="small" aria-live="polite">Select a territory to plan a raiding expedition.</p><p id="expeditionEstimate" class="small">March speed and route length will appear here.</p><div class="row expedition-actions"><button type="button" id="dispatchWorldExpedition" disabled>Dispatch to selected territory</button><button type="button" id="recallWorldExpedition" disabled>Recall Home</button></div><button type="button" class="primary wide" id="raidClose">Close</button></section></div>
<div id="countryInfoModal" class="country-info-backdrop hidden" role="presentation"><section class="country-info-panel" role="dialog" aria-modal="true" aria-labelledby="countryInfoTitle"><div id="countryInfoContent"></div><button type="button" class="primary wide" id="countryInfoClose">Close</button></section></div>
<section id="dungeon" class="screen"><iframe id="dungeonFrame" src="dev.html?v=dungeon-master-phase-b-20270101-1" title="Dungeon interfaces"></iframe></section>
<section id="saves" class="screen"><button class="back" data-go="home">← Main Menu</button><h1>Load Save</h1><p>Choose a saved game from this device or the shared cloud save.</p><p id="cloudSaveStatusSaves" class="small" role="status" aria-live="polite"></p><div id="cloudSaveConflict" class="panel hidden" role="group" aria-label="Cloud save conflict"><strong>Cloud save conflict</strong><p id="cloudSaveConflictMessage" class="small">A newer cloud save exists. Your local save is safe.</p><div class="row"><button id="loadCloudSave" type="button">Load Cloud Save</button><button id="overwriteCloudSave" type="button">Replace Cloud Save With This Device</button></div></div><div id="cloudSaveHistory" class="panel hidden"><strong>Previous cloud saves</strong><p class="small">Restore one of the two previous cloud snapshots.</p><div id="cloudSaveHistoryList" class="stack"></div></div><h2>Autosaves</h2><p class="small">The three most recent autosaves are kept automatically.</p><div id="autoSaveList" class="stack"></div><h2>Manual Saves</h2><div id="saveList" class="stack"></div></section>
<section id="menu" class="screen"><h1>Game Menu</h1><div id="rivalSimulationMenuPanel" class="panel" hidden role="status" aria-live="polite"><h2>Rival Demon Lord Simulation</h2><p id="rivalSimulationMenuPhase" class="small">Preparing status…</p><p id="rivalSimulationMenuDetails" class="small muted"></p></div><div class="stack"><button id="saveFromMenu">Save Game</button><button id="returnGame">Return to Game</button><button id="quitGame">Main Menu</button></div></section>
</main>
<div id="urbanAssaultModal" role="dialog" aria-modal="true" aria-labelledby="urbanAssaultTitle" style="display:none;position:fixed;inset:0;z-index:10000;background:rgba(0,0,0,.78);align-items:center;justify-content:center;padding:20px">
 <div style="width:min(520px,96vw);padding:22px;border:1px solid #536773;border-radius:14px;background:#15232b;color:#edf3f6;box-shadow:0 18px 60px rgba(0,0,0,.55)">
  <h2 id="urbanAssaultTitle">Settlement captured</h2>
  <p id="urbanAssaultDetails">Choose the settlement's fate.</p>
  <label for="urbanAssaultCasualtyRate">Population casualties when destroying (%)</label>
  <input id="urbanAssaultCasualtyRate" type="number" min="0" max="100" step="1" value="25" style="display:block;width:100%;margin:8px 0 14px;padding:10px">
  <div class="wm-row" style="display:flex;gap:8px;flex-wrap:wrap">
   <button id="urbanAssaultDestroyClaim" type="button">Destroy &amp; claim</button>
   <button id="urbanAssaultDestroyLeave" type="button">Destroy &amp; leave</button>
   <button id="urbanAssaultOccupy" type="button">Occupy intact</button>
   <button id="urbanAssaultLeave" type="button">Leave settlement</button>
   <button id="urbanAssaultClose" type="button">Close</button>
  </div>
 </div>
</div>
<script src="territories.js"></script>
<script src="terrain_data.js"></script>
<script src="country-naming.js"></script>
<script src="war-management.js?v=war-completion-20261227-2"></script>
<script src="world-expeditions.js?v=dungeon-master-phase-b-20270101-1"></script>
<script src="world-raid-scheduler.js?v=forced-party-departure-20261227-1"></script>
<script src="dungeon-master-system.js?v=dungeon-master-phase-b-20270101-1"></script>
<script src="demon-lord-simulation.js?v=creature-breeding-20261230-1"></script>
<script src="rival-runner.js?v=creature-breeding-20261230-1"></script>
<script src="rival-worker-transfer.js?v=rival-worker-handoff-20261227-1"></script>
<script src="shared-profiles.js?v=1"></script>
<script src="save-chunks.js?v=2"></script>
<script src="lord-records.js?v=1"></script>
<script src="cloud-save-config.js?v=1"></script>
<script src="cloud-save.js?v=5"></script>
<script>
const $=id=>document.getElementById(id),slots=3,MAP_W=1672,MAP_H=941,TILE_TARGET=20000,LAND_THRESHOLD=.75,MAP_ID='mythic-continents-v2';
let mapReady=false,borderPath=null,countryBorderPath=null,hitGrid=null;
const SAVE_DB_NAME='three-factions-saves',SAVE_DB_VERSION=1,SAVE_DB_STORE='saveRecords';
let saveDbPromise=null,saveStorageReady=null,saveStorageMode='IndexedDB',autosaveInFlight=false;
function openSaveDatabase(){
 if(!window.indexedDB)return Promise.reject(new Error('IndexedDB is unavailable in this browser.'));
 if(saveDbPromise)return saveDbPromise;
 saveDbPromise=new Promise((resolve,reject)=>{
  const request=window.indexedDB.open(SAVE_DB_NAME,SAVE_DB_VERSION);
  request.onupgradeneeded=()=>{const db=request.result;if(!db.objectStoreNames.contains(SAVE_DB_STORE))db.createObjectStore(SAVE_DB_STORE,{keyPath:'id'});};
  request.onsuccess=()=>resolve(request.result);
  request.onerror=()=>reject(request.error||new Error('Could not open the save database.'));
  request.onblocked=()=>reject(new Error('Save database upgrade is blocked by another game tab.'));
 });
 return saveDbPromise;
}
function saveDbGet(db,id){
 return new Promise((resolve,reject)=>{
  const request=db.transaction(SAVE_DB_STORE,'readonly').objectStore(SAVE_DB_STORE).get(id);
  request.onsuccess=()=>resolve(request.result?.value??null);
  request.onerror=()=>reject(request.error||new Error('Could not read a save record.'));
 });
}
function saveDbPut(db,id,value){
 return new Promise((resolve,reject)=>{
  const transaction=db.transaction(SAVE_DB_STORE,'readwrite');
  transaction.objectStore(SAVE_DB_STORE).put({id,value});
  transaction.oncomplete=()=>resolve(true);
  transaction.onerror=()=>reject(transaction.error||new Error('Could not write a save record.'));
  transaction.onabort=()=>reject(transaction.error||new Error('Save write was aborted.'));
 });
}
async function ensureSaveStorage(){
 if(!saveStorageReady)saveStorageReady=(async()=>{
  try{
   const db=await openSaveDatabase();
   // Copy the legacy slots into IndexedDB but keep localStorage backups intact.
   for(let slot=1;slot<=3;slot++){
    for(const key of ['threefactions_save_'+slot,'threefactions_autosave_'+slot]){
     let raw=null;try{raw=localStorage.getItem(key)}catch(error){}
     if(!raw)continue;
     try{const existing=await saveDbGet(db,key);if(existing===null)await saveDbPut(db,key,JSON.parse(raw));}
     catch(error){console.warn('Legacy save migration skipped for '+key,error);}
    }
   }
   saveStorageMode='IndexedDB';
  }catch(error){
   saveStorageMode='localStorage';
   console.warn('IndexedDB save storage is unavailable; using browser storage fallback.',error);
  }
 })();
 await saveStorageReady;
 return saveStorageMode;
}
async function readSaveByKey(key){
 await ensureSaveStorage();
 if(saveStorageMode==='IndexedDB'){
  try{return await saveDbGet(await openSaveDatabase(),key);}
  catch(error){saveStorageMode='localStorage';console.warn('Save database read failed; switching to localStorage fallback.',error);}
 }
 const raw=localStorage.getItem(key);
 return raw?JSON.parse(raw):null;
}


let cloudSaveClient=null,cloudSaveConflict=null,cloudSaveLocalState=null,cloudSaveInitializing=false;
function setCloudSaveStatus(message){
 const text=String(message||"");
 for(const id of ["cloudSaveStatus","cloudSaveStatusSaves"]){const node=$(id);if(node)node.textContent=text;}
}
function showCloudSaveConflict(saveKey,currentRevision,reason,latest){
 cloudSaveConflict={saveKey,currentRevision:Number(currentRevision)||0,reason:reason||"revision",latest:latest||null};
 const panel=$("cloudSaveConflict"),message=$("cloudSaveConflictMessage");
 if(panel)panel.classList.remove("hidden");
 if(message)message.textContent=reason==="new-world"
  ?"This device has a different world from the one currently stored in the cloud. Your local world is safe. Choose which world to keep."
  :"A newer cloud save exists than the one this device last downloaded. Your local save is safe. Choose which copy to keep.";
 setCloudSaveStatus("Cloud save conflict — local progress is preserved. Open Load Save to resolve it.");
}
function clearCloudSaveConflict(){cloudSaveConflict=null;$("cloudSaveConflict")?.classList.add("hidden");}
function saveDbDelete(db,id){
 return new Promise((resolve,reject)=>{
  const tx=db.transaction(SAVE_DB_STORE,"readwrite");tx.objectStore(SAVE_DB_STORE).delete(id);
  tx.oncomplete=()=>resolve(true);tx.onerror=()=>reject(tx.error||new Error("Could not clear a local cloud-save record."));
  tx.onabort=()=>reject(tx.error||new Error("Local cloud-save cleanup was aborted."));
 });
}
function saveDbGetAllByPrefix(db,prefix){
 return new Promise((resolve,reject)=>{
  const rows=[],tx=db.transaction(SAVE_DB_STORE,"readonly"),request=tx.objectStore(SAVE_DB_STORE).openCursor(IDBKeyRange.bound(prefix,prefix+"\uffff"));
  request.onsuccess=()=>{const cursor=request.result;if(!cursor)return;rows.push({id:String(cursor.key),value:cursor.value?.value});cursor.continue();};
  request.onerror=()=>reject(request.error||new Error("Could not read linked cloud-save records."));
  tx.oncomplete=()=>resolve(rows);tx.onerror=()=>reject(tx.error||new Error("Could not enumerate linked cloud-save records."));
 });
}
async function collectCloudSaveRecords(saveKey){
 const db=await openSaveDatabase(),mainSave=await saveDbGet(db,saveKey);
 if(!mainSave)throw new Error("The local save record is missing.");
 const linked=[];
 for(const id of Object.values(mainSave.adventurerChunks||{})){
  const key=window.CloudSave.CHUNK_PREFIX+String(id),value=await saveDbGet(db,key);
  if(value===null)throw new Error("A saved Adventurer profile chunk is missing: "+key);
  linked.push({id:key,value});
 }
 const cohort=mainSave.world?.demonLordCohorts,databaseId=cohort?.databaseId||cohort?.storageSetId;
 if(cohort?.ready===true&&databaseId){
  linked.push(...await saveDbGetAllByPrefix(db,window.CloudSave.COHORT_PREFIX+String(databaseId)+":"));
 }
 return window.CloudSave.buildSnapshotRecords(saveKey,mainSave,linked);
}
async function restoreCloudSaveRecords(latest){
 const saveKey=window.CloudSave&&latest?.snapshot?.metadata?.saveKey;
 if(!saveKey)throw new Error("The cloud snapshot is missing its save-slot metadata.");
 const db=await openSaveDatabase(),existingChunkRefs=await saveDbGet(db,window.CloudSave.CHUNK_REFS_KEY)||{};let mainSave=null;
 const records=[];
 for(const source of latest.records){
  const row={...source,payload:await window.CloudSave.expandPayload(source.payload)};
  records.push(String(row?.record_key||"").startsWith(window.CloudSave.COHORT_PREFIX)
  ?{...row,payload:row.payload?.lordGzip64
   ?{lordGzip:Uint8Array.from(atob(row.payload.lordGzip64),ch=>ch.charCodeAt(0))}
   :await window.LordRecords.pack(row.payload)}:row);
 }
 await new Promise((resolve,reject)=>{
  const tx=db.transaction(SAVE_DB_STORE,"readwrite"),store=tx.objectStore(SAVE_DB_STORE);
  window.CloudSave.restoreSnapshotRecords(records,saveKey,(key,value)=>store.put({id:key,value}))
   .then(value=>{mainSave=value;}).catch(error=>{try{tx.abort();}catch{}reject(error);});
  tx.oncomplete=()=>resolve(true);
  tx.onerror=()=>reject(tx.error||new Error("Could not restore the cloud save to this device."));
  tx.onabort=()=>reject(tx.error||new Error("Cloud save restoration was aborted."));
 });
 const cloudChunkRefs=records.find(row=>row.record_key===window.CloudSave.CHUNK_REFS_KEY)?.payload||{};
 await saveDbPut(db,window.CloudSave.CHUNK_REFS_KEY,{...existingChunkRefs,...cloudChunkRefs});
 await saveDbPut(db,"cloud_save_state",{revision:Number(latest.head.revision)||0,saveKey,seed:mainSave?.seed??latest.snapshot.metadata?.seed??null,lastSyncedAt:new Date().toISOString(),snapshotId:latest.head.snapshot_id});
 await saveDbDelete(db,"cloud_save_pending").catch(()=>{});
 cloudSaveLocalState=await saveDbGet(db,"cloud_save_state");clearCloudSaveConflict();
 setCloudSaveStatus("Cloud save connected · revision "+cloudSaveLocalState.revision+" · Day "+(mainSave?.day||1)+".");
 await refreshContinueButton();return mainSave;
}
async function persistCloudSavePending(saveKey,reason){
 await saveDbPut(await openSaveDatabase(),"cloud_save_pending",{saveKey,reason:reason||"offline",queuedAt:new Date().toISOString()});
}
async function syncLocalSaveToCloud(saveKey,options={}){
 if(!cloudSaveClient)return {status:"disabled"};
 if(saveStorageMode!=="IndexedDB")return {status:"unavailable"};
 if(cloudSaveConflict&&!options.force){
  // A manual save made during a conflict becomes the one that "overwrite" uploads.
  if(!saveKey.includes("autosave")){cloudSaveConflict.saveKey=saveKey;await persistCloudSavePending(saveKey,cloudSaveConflict.reason);setCloudSaveStatus("Cloud save conflict · overwrite will now upload Save Slot "+saveKey.slice(-1)+".");}
  return {status:"conflict"};
 }
 const db=await openSaveDatabase(),save=await saveDbGet(db,saveKey);
 if(!save)return {status:"missing"};
 const localState=cloudSaveLocalState||await saveDbGet(db,"cloud_save_state")||{revision:0};
 if(!options.force&&localState.seed!==null&&localState.seed!==undefined&&String(localState.seed)!==String(save.seed)){
  const head=await cloudSaveClient.readHead();await persistCloudSavePending(saveKey,"new-world");
  showCloudSaveConflict(saveKey,head.revision,"new-world",null);return {status:"conflict"};
 }
 setCloudSaveStatus("Uploading complete world save to the cloud…");
 try{
  const records=await collectCloudSaveRecords(saveKey);
  const metadata={saveKey,seed:save.seed??null,day:Number(save.day)||1,turn:Number(save.turn)||1,globalTurn:Number(save.globalTurn)||0,faction:save.faction||"Chaos",autosave:saveKey.includes("autosave"),savedAt:save.cloudLocalSavedAt||new Date().toISOString()};
  const expectedRevision=options.force?Number(options.expectedRevision):Number(localState.revision)||0;
  const published=await cloudSaveClient.publish(records,metadata,expectedRevision);
  cloudSaveLocalState={revision:published.revision,saveKey,seed:save.seed??null,lastSyncedAt:new Date().toISOString(),snapshotId:published.snapshotId};
  await saveDbPut(db,"cloud_save_state",cloudSaveLocalState);await saveDbDelete(db,"cloud_save_pending").catch(()=>{});
  clearCloudSaveConflict();setCloudSaveStatus("Cloud save synced · revision "+published.revision+" · Day "+(save.day||1)+".");
  await refreshContinueButton();return {status:"published",revision:published.revision};
 }catch(error){
  await persistCloudSavePending(saveKey,error.name==="CloudSaveConflictError"?"conflict":"offline").catch(()=>{});
  if(error instanceof window.CloudSave.CloudSaveConflictError){
   const head=await cloudSaveClient.readHead().catch(()=>null);showCloudSaveConflict(saveKey,head?.revision??error.currentRevision,"revision",null);
   return {status:"conflict",error};
  }
  console.warn("Cloud save upload deferred; local save is safe:",error);
  setCloudSaveStatus("Saved on this device · cloud upload failed: "+String(error?.message||error));return {status:"queued",error};
 }
}
async function findMostRecentLocalSave(){
 let best=null;
 for(const prefix of ["threefactions_save_","threefactions_autosave_"])for(let slot=1;slot<=3;slot++){
  const key=prefix+slot,save=await readSaveByKey(key);if(!save)continue;
  const turn=Number(save.globalTurn)||0,stamp=Date.parse(save.autosaveAt||save.created||"")||0;
  if(!best||turn>best.turn||(turn===best.turn&&stamp>best.stamp))best={key,save,turn,stamp};
 }
 return best;
}
async function refreshContinueButton(){
 const button=$("continueGame");if(!button)return;
 const key=cloudSaveLocalState?.saveKey,saved=key?await readSaveByKey(key):null;
 button.disabled=!(saved||(await findMostRecentLocalSave())?.save);
}
async function initializeCloudSaves(){
 if(cloudSaveInitializing)return;cloudSaveInitializing=true;
 try{
  const config=window.GAME_CLOUD_SAVE_CONFIG||{};
  if(!config.supabaseUrl||!config.publishableKey){
   setCloudSaveStatus("Cloud saves are ready to configure · local saves remain available on this device.");
   await refreshContinueButton();return;
  }
  cloudSaveClient=window.CloudSave.createClient(config);setCloudSaveStatus("Connecting to your shared cloud save…");
  const db=await openSaveDatabase();cloudSaveLocalState=await saveDbGet(db,"cloud_save_state");
  const pending=await saveDbGet(db,"cloud_save_pending"),latest=await cloudSaveClient.readLatestInfo();
  if(latest.snapshot){
   const remoteRevision=Number(latest.head.revision)||0;
   if(pending){
    if(remoteRevision>Number(cloudSaveLocalState?.revision||0))showCloudSaveConflict(pending.saveKey,remoteRevision,"revision",latest);
    else{
     const retry=await syncLocalSaveToCloud(pending.saveKey);
     if(retry.status!=="published")setCloudSaveStatus("A local save is waiting to synchronize · open Load Save for details.");
    }
   }else{
    const local=await findMostRecentLocalSave(),remoteTurn=Number(latest.snapshot.metadata?.globalTurn)||0;
    if(local&&window.CloudSave.localSaveNeedsConflict(local.save,latest.snapshot.metadata)){
     await persistCloudSavePending(local.key,"new-world");showCloudSaveConflict(local.key,remoteRevision,"new-world",latest);
    }else if(!local||cloudSaveLocalState?.snapshotId!==latest.head.snapshot_id)await restoreCloudSaveRecords(await cloudSaveClient.readLatest());
    else setCloudSaveStatus("Cloud save connected · revision "+remoteRevision+".");
   }
  }else{
   const local=await findMostRecentLocalSave();cloudSaveLocalState=cloudSaveLocalState||{revision:0,seed:null,saveKey:null};
   if(local)await syncLocalSaveToCloud(local.key);
   else{await saveDbPut(db,"cloud_save_state",cloudSaveLocalState);setCloudSaveStatus("Cloud connected · no saved world yet. Your first save will sync automatically.");}
  }
  await refreshContinueButton();
 }catch(error){
  console.warn("Cloud save initialization failed; local saves remain available:",error);
  setCloudSaveStatus("Cloud unavailable · local saves remain available and can sync when reconnected.");
  await refreshContinueButton();
 }finally{cloudSaveInitializing=false;}
}
async function continueMostRecentSave(){
 const key=cloudSaveLocalState?.saveKey,saved=key?await readSaveByKey(key):null;
 const local=saved?{key,save:saved}:await findMostRecentLocalSave();
 if(local?.save)await loadSaveData(local.save);else{show("saves");await renderSaves();}
}
async function resolveLoadCloudConflict(){
 if(!cloudSaveClient)return;
 try{
  setCloudSaveStatus("Downloading the current cloud save…");
  const latest=await cloudSaveClient.readLatest();if(!latest.snapshot)throw new Error("There is no completed cloud save to load.");
  const save=await restoreCloudSaveRecords(latest);await loadSaveData(save);
 }catch(error){console.error("Could not load the cloud save:",error);alert("Could not load the cloud save: "+String(error.message||error));}
}
async function resolveOverwriteCloudConflict(){
 if(!cloudSaveClient||!cloudSaveConflict)return;
 const conflict=cloudSaveConflict;
 if(!confirm("Replace the shared cloud save with this device's local save? The previous cloud snapshots remain available for recovery."))return;
 try{
  const head=await cloudSaveClient.readHead();
  const result=await syncLocalSaveToCloud(conflict.saveKey,{force:true,expectedRevision:Number(head.revision)||0});
  if(result.status==="published")alert("Your local game is now the shared cloud save.");
  else if(result.status==="conflict")alert("Another device changed the cloud save during the upload. Nothing was overwritten; review the conflict again.");
 }catch(error){console.error("Cloud overwrite failed:",error);setCloudSaveStatus("Cloud overwrite failed · your local save remains safe.");alert("Could not replace the cloud save: "+String(error.message||error));}
}

async function refreshCloudSaveHistory(){
 const panel=$("cloudSaveHistory"),list=$("cloudSaveHistoryList");
 if(!panel||!list)return;
 if(!cloudSaveClient){panel.classList.add("hidden");return;}
 try{
  const [history,head]=await Promise.all([cloudSaveClient.readHistory(),cloudSaveClient.readHead()]);
  const previous=history.filter(item=>item.snapshot_id!==head.snapshot_id).slice(0,2);
  list.replaceChildren();
  if(!previous.length){panel.classList.add("hidden");return;}
  for(const item of previous){
   const row=document.createElement("div");row.className="cloud-history-item";
   const description=document.createElement("span"),button=document.createElement("button");
   const meta=item.metadata||{};
   description.textContent="Revision "+item.revision+" · Day "+(meta.day||"?")+" · Turn "+(meta.turn||"?")+" · "+(meta.seed!==undefined?"World "+meta.seed:"Saved "+(item.created_at||"date unavailable"));
   button.type="button";button.textContent="Restore as current";button.onclick=()=>restoreCloudSaveHistoryRevision(item.snapshot_id,item.revision,meta);
   row.append(description,button);list.appendChild(row);
  }
  panel.classList.remove("hidden");
 }catch(error){console.warn("Cloud save history could not be loaded:",error);panel.classList.add("hidden");}
}
async function restoreCloudSaveHistoryRevision(snapshotId,revision,metadata){
 if(!cloudSaveClient)return;
 if(!confirm("Restore cloud revision "+revision+" from Day "+(metadata?.day||"?")+" as the current game? The current cloud save will remain in recovery history."))return;
 try{
  setCloudSaveStatus("Restoring previous cloud revision "+revision+"…");
  const [head,loaded]=await Promise.all([cloudSaveClient.readHead(),cloudSaveClient.readSnapshot(snapshotId)]);
  const mainSave=await restoreCloudSaveRecords({head:{revision:Number(head.revision)||0,snapshot_id:snapshotId},snapshot:loaded.snapshot,records:loaded.records});
  const saveKey=loaded.snapshot.metadata?.saveKey;
  if(!saveKey)throw new Error("The selected recovery snapshot is missing its save-slot metadata.");
  const result=await syncLocalSaveToCloud(saveKey,{force:true,expectedRevision:Number(head.revision)||0});
  if(result.status==="published"){
   setCloudSaveStatus("Previous cloud revision restored as the new current save.");
   await refreshCloudSaveHistory();await loadSaveData(mainSave);
  }else if(result.status==="conflict"){
   alert("Another device changed the cloud save during recovery. Your restored local copy is safe; resolve the cloud conflict from Load Save.");
  }else{
   alert("The previous revision is restored locally, but could not yet become the current cloud save. It will remain queued for synchronization.");
  }
 }catch(error){
  console.error("Cloud save recovery failed:",error);
  setCloudSaveStatus("Cloud recovery failed · existing local and cloud saves remain available.");
  alert("Could not recover that cloud snapshot: "+String(error.message||error));
 }
}
window.addEventListener("online",async()=>{
 if(!cloudSaveClient||cloudSaveConflict)return;
 const pending=await saveDbGet(await openSaveDatabase(),"cloud_save_pending").catch(()=>null);
 if(pending?.saveKey)await syncLocalSaveToCloud(pending.saveKey);
});


function demonLordRecordKey(databaseId,lordId){return window.DemonLordSimulation.recordKey(databaseId,lordId);}
function demonLordLegacyCohortKey(databaseId,cohortId){return window.DemonLordSimulation.legacyCohortKey(databaseId,cohortId);}
function makeDemonLordDatabaseId(prefix){return String(prefix||"demons")+"_"+Date.now().toString(36)+"_"+Math.floor(Math.random()*1e9).toString(36);}
async function writeDemonLordDatabase(databaseId,records){
 if(!databaseId||!Array.isArray(records))throw new Error("A unified Demon Lord database ID and record array are required.");
 const db=await openSaveDatabase();
 if(records.some(record=>!record?.id))throw new Error("A Demon Lord database record is missing its ID.");
 const values=await Promise.all(records.map(record=>window.LordRecords.pack(record)));
 await new Promise((resolve,reject)=>{
  const tx=db.transaction(SAVE_DB_STORE,"readwrite"),store=tx.objectStore(SAVE_DB_STORE);
  records.forEach((record,i)=>store.put({id:demonLordRecordKey(databaseId,record.id),value:values[i]}));
  tx.oncomplete=()=>resolve(true);
  tx.onerror=()=>reject(tx.error||new Error("Could not write the unified Demon Lord database."));
  tx.onabort=()=>reject(tx.error||new Error("Unified Demon Lord database write was aborted."));
 });
}
async function loadDemonLordCohort(databaseId,index,cohortId){
 const ids=index?.cohortIds?.[cohortId];
 if(!Array.isArray(ids))throw new Error("The requested Demon Lord cohort assignment is missing.");
 const db=await openSaveDatabase(),records=[];
 for(let start=0;start<ids.length;start+=250){
  const batch=await Promise.all(ids.slice(start,start+250).map(async id=>window.LordRecords.unpack(await saveDbGet(db,demonLordRecordKey(databaseId,id)))));
  for(let i=0;i<batch.length;i++){
   if(!batch[i])throw new Error("A Demon Lord record is missing from the unified database: "+ids[start+i]);
   records.push(batch[i]);
  }
 }
 return records;
}

function buildDebugRivalDemonLordIntelRecords(records){
 return (Array.isArray(records)?records:[]).filter(record=>record?.id).map(record=>{
  const facts=[],add=(key,value)=>{if(value!==undefined&&value!==null&&value!=="")facts.push({key,value:typeof value==="string"?value:JSON.stringify(value)});};
  const identity=record.identity||{},playstyle=record.playstyle||{},leadership=record.nationalLeadership||record.personality||{};
  const territories=Array.isArray(record.territoryIds)?record.territoryIds:[record.homeTerritoryId].filter(Boolean);
  const groups=Array.isArray(record.territoryGroups)?record.territoryGroups:[];
  const stats=record.stats||record.statRanks||{};
  const armies=record.armies?.stacks||record.armies||[];
  const vassals=Array.isArray(record.vassals)?record.vassals:[];
  add("demon_lord_identity",record.name||record.id);
  add("demon_lord_race",record.assignedRace||identity.assignedRace||identity.race||record.race||"Unassigned");
  add("demon_lord_level",Math.max(1,Number(record.level)||1));
  add("demon_lord_rank",record.rank||"Unknown");
  add("demon_lord_status",record.status||"Unknown");
  add("demon_lord_home_territory",record.homeTerritoryId||territories[0]||"Unknown");
  add("demon_lord_territories",territories.length);
  add("demon_lord_territory_ids",territories.join(", ")||"None");
  add("demon_lord_territory_groups",groups.length);
  add("demon_lord_stats",stats);
  if(record.statInvestments)add("demon_lord_stat_investments",record.statInvestments);
  if(record.equipment)add("demon_lord_equipment",record.equipment);
  add("demon_lord_vassal_count",vassals.length);
  if(vassals.length)add("demon_lord_vassals",vassals.map(v=>v?.name||v?.id||"Unknown").join(", "));
  const armyStacks=Array.isArray(armies)?armies:Object.values(armies||{});
  add("demon_lord_army_stacks",armyStacks.length);
  if(record.resources)add("demon_lord_resources",record.resources);
  add("demon_lord_playstyle",playstyle.name||playstyle.id||"Unknown");
  if(playstyle.preferredActions)add("demon_lord_preferred_actions",playstyle.preferredActions.join(", "));
  if(leadership.primaryGoal)add("demon_lord_primary_goal",leadership.primaryGoal);
  if(leadership.secondaryGoals)add("demon_lord_secondary_goals",leadership.secondaryGoals.join(", "));
  if(leadership.traits)add("demon_lord_personality_traits",leadership.traits);
  if(record.dungeon?.templateId)add("demon_lord_dungeon_template",record.dungeon.templateId);
  if(record.intelligence){
   add("demon_lord_known_intel_targets",(record.intelligence.knownTargets||[]).length);
   add("demon_lord_intel_reports",(record.intelligence.reports||[]).length);
  }
  return {id:String(record.id),name:String(record.name||record.id),facts};
 });
}
async function saveDemonLordCohort(databaseId,records){await writeDemonLordDatabase(databaseId,records);}

async function loadDemonLordRecordsByIds(databaseId,ids){
 if(!Array.isArray(ids)||!ids.length)return [];
 const db=await openSaveDatabase();
 return new Promise((resolve,reject)=>{
  const tx=db.transaction(SAVE_DB_STORE,"readonly"),store=tx.objectStore(SAVE_DB_STORE),values=new Array(ids.length);
  let missing=null;
  ids.forEach((id,index)=>{
   const request=store.get(demonLordRecordKey(databaseId,id));
   request.onsuccess=()=>{
    values[index]=request.result?.value??null;
    if(!values[index]&&!missing)missing=String(id);
   };
   request.onerror=()=>reject(request.error||new Error("Could not load Demon Lord record "+id+"."));
  });
  tx.oncomplete=()=>{
   if(missing)reject(new Error("A Demon Lord record is missing from the unified database: "+missing));
   else Promise.all(values.map(value=>window.LordRecords.unpack(value))).then(resolve,reject);
  };
  tx.onerror=()=>reject(tx.error||new Error("Could not read a cohort batch from the unified Demon Lord database."));
  tx.onabort=()=>reject(tx.error||new Error("Demon Lord cohort batch read was aborted."));
 });
}
function copyRivalRaidData(value){return value===undefined?undefined:JSON.parse(JSON.stringify(value));}
function buildRivalDemonLordRaidRoster(lord,sim,{marching=false}={}){
 return buildRivalDemonLordRaidMembers(lord,{
  units:sim?.units||[],
  vassals:sim?.vassals||[],
  marching,
  includeDemonLord:!marching||Math.max(1,Math.floor(Number(lord.level)||1))>=10,
  includeUnattachedUnits:!marching,
  leaderSource:copyRivalRaidData(sim?.player||{})
 });
}
function summarizeRivalRaidRoster(members){
 const fields=["id","name","status","hp","maxHp","count","unitMaxHp","size","totalSize","maxStack","poise",
 "rank","overallRank","level","xp","totalXP","baseXP","unitKey","species","race","raceFamily","elementalAffinity","attackElement",
 "damage","baseDamage","baseSpellDamage","defense","defence","armor","physicalResistance","magicalResistance","magicAttackMultiplier",
 "lifestealPercent","baseStats","speed","range","role","vassalId","vassal","isVassal","isDemonLord","isLeader","isAdventurer",
 "isNamedAdventurer","adventurer","_raidMemberType","ownerDemonLordId","deferCreatureEvolution","attachedVassalId",
 "stackUnitId","stackGroupId","stackLeader","stackRootId","vassalLeaderId","vassalIds","kills","veterancy","veterancyRecord",
 "veterancyXP","veterancySP","veterancyStars","veterancyBaseName","veterancyRank","veterancyLevel","veterancyTitle",
 "veterancyBadge","veterancyPersonality","veterancySkillState","veterancyPerks","veterancyModifiers","equipment","position",
 "floorId","canUseWeapons","isHumanoid","stats","statRanks","statInvestment","statProgress","statPoints","allocatedStats",
 "attributes","sp","skills","activeSkills","passiveSkills","startingSkill","unlockedSkills","unlockedSkillIds",
 "unlockedActiveSkillIds","unlockedPassiveSkillIds","unlockedUltimateSkillIds","classProgression","classPersonality",
 "creatureSkillPools","skillPools","evolution","evolutionMilestones","evolutionHistory","evolutionRootId"];
 return (members||[]).map(member=>{const out={};for(const key of fields)if(member?.[key]!==undefined)out[key]=copyRivalRaidData(member[key]);return out;});
}
function applyRivalRaidRosterToSimulation(sim,members,engine){
 return applyRivalDemonLordRaidRosterToSimulation(sim,members,engine);
}
async function prepareRivalDemonLordRaidProfilesForDay(day,engine){
 const index=state?.world?.demonLordCohorts,scheduler=state?.world?.expeditions?.scheduler;
 const noOp={getRivalDemonLordActor:()=>null,getRivalDemonLordDefenderActor:()=>null,
  getDemonLordOwner:()=>null,onRivalRaidRosterUpdated:()=>{},finish:async()=>({loaded:0,saved:0})};
 if(!index?.ready||!(index.databaseId||index.storageSetId)||!scheduler)return noOp;
 const expeditions=state.world.expeditions?.parties||{},encounters=state.world.expeditions?.encounters||[];
 const knownLordIds=new Set([...Object.values(index.cohortIds||{}).flat(),...Object.values(index.subCohortIds||{}).flat(),...Object.values(index.territoryToDemonLordId||{})].map(String));
 const ids=new Set(),marchingLordIds=new Set(),defenderLordIds=new Set(),travellingMemberIdsByLord=new Map();
 const addLordId=id=>{const key=String(id||"");if(key&&knownLordIds.has(key))ids.add(key);};
 const addMarchingLordId=id=>{const key=String(id||"");if(!key)return;addLordId(key);if(knownLordIds.has(key))marchingLordIds.add(key);};
 const addDefenderLordId=id=>{const key=String(id||"");if(!key)return;addLordId(key);if(knownLordIds.has(key))defenderLordIds.add(key);};
 // Physical travel comes only from actual member IDs on genuinely deployed expeditions.
 // Returned expeditions can still have status="arrived"; their old member snapshot is not travel.
 for(const [lordId,memberIds] of getActiveRivalDemonLordTravellingMemberIdsByLord(expeditions)){
  if(!knownLordIds.has(lordId))continue;
  let travelling=travellingMemberIdsByLord.get(lordId);
  if(!travelling){travelling=new Set();travellingMemberIdsByLord.set(lordId,travelling);}
  for(const memberId of memberIds)travelling.add(memberId);
 }
 for(const operation of Object.values(scheduler.pendingOperations||{})){
  if(!operation||["resolved","completed","cancelled"].includes(String(operation.status||"")))continue;
  const expedition=expeditions[String(operation.expeditionId||"")];
  const ready=operation.status==="awaiting_tactical_resolution"||["arrived","encounter"].includes(String(expedition?.status||""));
  if(!ready)continue;
  if(operation.operationType==="rival_raid"&&operation.rivalId)addMarchingLordId(operation.rivalId);
  if(expedition?.kind==="rival_demon_lord")addMarchingLordId(operation.rivalId||expedition.demonLordId||expedition.partyId);
  if(operation.targetDemonLordId)addDefenderLordId(operation.targetDemonLordId);
  let targetExpeditionId=operation.targetExpeditionId||null;
  if(!targetExpeditionId&&operation.encounterId){
   const encounter=encounters.find(item=>String(item.id)===String(operation.encounterId));
   targetExpeditionId=(encounter?.expeditionIds||[]).find(id=>String(id)!==String(operation.expeditionId))||null;
  }
  const targetExpedition=targetExpeditionId?expeditions[String(targetExpeditionId)]:null;
  const targetOperation=targetExpeditionId?Object.values(scheduler.pendingOperations||{}).find(candidate=>
   candidate&&String(candidate.expeditionId)===String(targetExpeditionId)&&
   !["resolved","completed","cancelled"].includes(String(candidate.status||""))):null;
  if(targetExpedition?.kind==="rival_demon_lord")addMarchingLordId(targetOperation?.rivalId||targetExpedition.demonLordId||targetExpedition.partyId);
  const targetSiteId=String(operation.targetSiteId||"");
  const worldSites=Array.isArray(state.world.dungeonSites)?state.world.dungeonSites:[];
  const engineSites=Object.entries(state.dungeonState?.world?.order?.dungeons||{}).map(([id,site])=>({...site,id:site?.id||id}));
  const site=[...(scheduler.dungeonSites||[]),...worldSites,...engineSites].find(item=>String(item?.id)===targetSiteId)||operation.targetSiteSnapshot;
  if(site?.ownerDemonLordId)addDefenderLordId(site.ownerDemonLordId);
 }
 if(!ids.size)return noOp;
 if(!engine?.load||!engine?.hydrateRivalDemonLordRaidProfiles||!engine?.prepareRivalDemonLordSimulationState||!engine?.createRivalDemonLordState)
  throw new Error("The rival Demon Lord raid-profile hydrator is unavailable.");
 const databaseId=index.databaseId||index.storageSetId,records=await loadDemonLordRecordsByIds(databaseId,[...ids]),contexts=new Map();
 for(const lord of records){
  if(!lord?.id)continue;
  const sim=lord.simulationState?engine.load(lord.simulationState):engine.createRivalDemonLordState(lord,{country:"Chaos",countryId:"chaos",lat:0,lng:0});
  engine.prepareRivalDemonLordSimulationState(sim,lord.assignedRace||lord.identity?.assignedRace||lord.identity?.race||lord.race);
  engine.hydrateRivalDemonLordRaidProfiles(sim);
  const lordId=String(lord.id),travellingIds=travellingMemberIdsByLord.get(lordId)||new Set();
  const fullHomeRoster=buildRivalDemonLordRaidRoster(lord,sim,{marching:false});
  const marchingRoster=buildRivalDemonLordRaidRoster(lord,sim,{marching:true});
  const defenderRoster=filterRivalDemonLordHomeDefenseMembers(fullHomeRoster,[...travellingIds]);
  const schedulerActor=(scheduler.rivalDemonLords||[]).find(item=>String(item.id)===lordId)||null;
  const fallbackActor={id:lordId,name:String(lord.name||"Rival Demon Lord"),countryId:lord.countryId||null,faction:"chaos",
   tileId:String(lord.homeTerritoryId||lord.territoryIds?.[0]||""),status:lord.status||"active",
   nextDecisionDay:Math.max(day,Number(lord.nextDecisionDay)||day+1),knownDungeonIds:[]};
  const marchingActor=schedulerActor||{...fallbackActor,members:[]};
  if(marchingLordIds.has(lordId))marchingActor.members=copyRivalRaidData(marchingRoster);
  // Keep the defender view separate from the scheduler's restricted marching actor.
  // A Lord remains at home unless the actual travelling expedition member list includes him.
  const defenderRival={...(schedulerActor||fallbackActor),members:copyRivalRaidData(defenderRoster)};
  const defenderActor={kind:"party",members:defenderRival.members,partyId:lordId,rival:defenderRival};
  contexts.set(lordId,{lord,sim,marchingActor,defenderActor,fullHomeRoster,
   updatedMembers:new Map(),raidResolved:false,hasMarchingRoster:marchingLordIds.has(lordId)});
 }
 return {
  getRivalDemonLordActor:id=>contexts.get(String(id))?.marchingActor||null,
  getRivalDemonLordDefenderActor:id=>contexts.get(String(id))?.defenderActor||null,
  getDemonLordOwner:id=>contexts.get(String(id))?.sim?.player||null,
  onRivalRaidRosterUpdated:(id,roster,role)=>{
   const context=contexts.get(String(id));if(!context)return;
   context.raidResolved=true;
   for(const member of roster||[])if(member?.id)context.updatedMembers.set(String(member.id),copyRivalRaidData([member])[0]);
   if(role==="defender"&&context.defenderActor?.rival){
    const update=new Map((roster||[]).map(member=>[String(member.id),member]));
    context.defenderActor.rival.members=(context.defenderActor.rival.members||[]).map(member=>update.get(String(member.id))||member);
   }
  },
  finish:async()=>{
   const changed=[];
   for(const {lord,sim,marchingActor,defenderActor,fullHomeRoster,updatedMembers,raidResolved} of contexts.values()){
    if(raidResolved){
     const mergedRoster=fullHomeRoster.map(member=>updatedMembers.get(String(member.id))||member);
     applyRivalRaidRosterToSimulation(sim,mergedRoster,engine);
     const player=sim.player||{};
     if(["dead","defeated"].includes(String(player.status||""))||Number(player.hp)<=0)lord.status="dead";
     else if(String(player.status||"")==="captured")lord.status="captured";
     else if(lord.status==="captured")lord.status="active";
     engine.prepareRivalDemonLordSimulationState(sim,lord.assignedRace||lord.identity?.assignedRace||lord.identity?.race||lord.race);
     syncRivalDemonLordRecordFromState(lord,sim);lord.simulationState=engine.save(sim);changed.push(lord);
     const schedulerRecord=(scheduler.rivalDemonLords||[]).find(item=>String(item.id)===String(lord.id));
     if(schedulerRecord){
      const refreshedActor=buildRivalDemonLordWorldRaidActor(lord,day);
      Object.assign(schedulerRecord,mergeRivalDemonLordWorldRaidActor(schedulerRecord,refreshedActor));
     }
    }else if(Array.isArray(marchingActor?.members))marchingActor.members=summarizeRivalRaidRoster(marchingActor.members);
    if(defenderActor?.rival&&Array.isArray(defenderActor.rival.members))
     defenderActor.rival.members=summarizeRivalRaidRoster(defenderActor.rival.members);
   }
   if(changed.length)await saveDemonLordCohort(databaseId,changed);
   return {loaded:contexts.size,saved:changed.length};
  }
 };
}

let rivalSimulationTiming="";
function reportRivalSimulationTiming(timing,run){
 const workers=(timing||[]).filter(Boolean),sec=ms=>(ms/1000).toFixed(1)+"s";
 const lords=workers.reduce((sum,w)=>sum+w.lords,0)||run.lords;
 const total="Took "+sec(run.totalMs)+" for "+lords+" Lords ("+(lords/Math.max(.001,run.totalMs/1000)*5).toFixed(0)+" per 5s). ";
 rivalSimulationTiming=!workers.length?total+"Ran on the game page, no workers: "+run.fallback:total+workers.length+" worker(s)"+(workers[0].note?" ("+workers[0].note+")":"")+" · "+workers.map((w,i)=>"#"+(i+1)+": "+w.lords+" Lords, "+(w.lords/Math.max(.001,w.totalMs/1000)).toFixed(1)+"/s (load "+sec(w.loadMs)+", simulate "+sec(Math.max(0,w.totalMs-w.loadMs-w.saveMs))+", save "+sec(w.saveMs)+")").join(" · ");
 console.info("Rival simulation timing: "+rivalSimulationTiming);
 navigator.storage?.estimate?.().then(({usage,quota})=>{
  rivalSimulationTiming+=" · storage "+Math.round(usage/1048576)+" of "+Math.round(quota/1048576)+" MB";
  console.info("Rival simulation timing: "+rivalSimulationTiming);renderRivalDemonLordMenuProgress();
 }).catch(()=>{});
}
// Runs the rival simulation in a background thread. Falls back to the page only if the worker cannot start.
function runRivalTurnsInBackground(job,onProgress,runOnPage,onLifecycle){
 const startedAt=Date.now(),report=onLifecycle;
 let fallbackReason="";
 onLifecycle=status=>{if(status?.stage==="page-fallback")fallbackReason=status.message;report?.(status);};
 const applyResult=result=>{for(const delta of [result?.diplomacyDelta,...(result?.diplomacyDeltas||[])])if(delta)applyRivalDemonLordDiplomacyDelta(delta);return result;};
 // Page runs have no worker timing, so their result is timed here.
 const applyPageResult=result=>{
  if(typeof reportRivalSimulationTiming==="function")reportRivalSimulationTiming(null,{totalMs:Date.now()-startedAt,lords:(result?.cycles||[]).reduce((sum,cycle)=>sum+(Number(cycle.recordCount)||0),0),fallback:fallbackReason});
  return applyResult(result);
 };
 const transfer=window.RivalWorkerTransfer;
 if(!transfer){
  onLifecycle?.({stage:"page-fallback",message:"The Worker transfer helper is unavailable; using the game page."});
  return Promise.resolve().then(()=>runOnPage(onLifecycle)).then(applyPageResult);
 }
 if(typeof Worker!=="function"){
  onLifecycle?.({stage:"page-fallback",message:"Background workers are unavailable in this browser."});
  return Promise.resolve().then(()=>runOnPage(onLifecycle)).then(applyPageResult);
 }
 return new Promise((resolve,reject)=>{
  let worker,completed=false,fallbackStarted=false,firstCohortStarted=false,startupWatchdog=null;
  let runtimeChunks=[],runtimeNext=0,waitingRuntimeAck=null;
  let contextIterator=null,contextNext=0,waitingContextAck=null;
  const clearStartupWatchdog=()=>{
   if(startupWatchdog!==null){clearTimeout(startupWatchdog);startupWatchdog=null;}
  };
  const armStartupWatchdog=stage=>{
   if(firstCohortStarted||completed||fallbackStarted)return;
   clearStartupWatchdog();
   startupWatchdog=setTimeout(()=>{
    fail("The background worker did not complete "+String(stage||"startup")+
     " within 30 seconds. The game page is taking over before any Lord cycle has started.");
   },30000);
  };
  const fail=reason=>{
   if(completed||fallbackStarted)return;
   clearStartupWatchdog();
   if(firstCohortStarted){
    completed=true;
    worker?.terminate();
    onLifecycle?.({stage:"worker-error",message:String(reason||"The background worker failed after cohort processing began.")});
    reject(new Error(String(reason||"The background worker failed after cohort processing began.")));
    return;
   }
   fallbackStarted=true;
   worker?.terminate();
   console.warn("Rival worker handoff failed before cohort processing; simulating on the page.",reason);
   onLifecycle?.({stage:"page-fallback",message:String(reason||"The background worker handoff failed. The game page is running the simulation instead.")});
   Promise.resolve().then(()=>runOnPage(onLifecycle)).then(applyPageResult).then(result=>{
    completed=true;resolve(result);
   },error=>{
    completed=true;reject(error);
   });
  };
  const send=(message,stage)=>{
   try{
    worker.postMessage(message);
   }catch(error){
    fail("Could not transfer "+String(stage||message?.type||"Worker data")+": "+
     String(error?.name||"Error")+" · "+String(error?.message||error));
    return false;
   }
   armStartupWatchdog(stage||message?.type||"Worker startup");
   return true;
  };
  const sendNextRuntimeChunk=()=>{
   if(runtimeNext>=runtimeChunks.length)return;
   const sequence=runtimeNext;
   waitingRuntimeAck=sequence;
   if(send({type:"runtime-items-chunk",sequence,value:runtimeChunks[sequence]},"runtime item chunk "+(sequence+1))){
    onLifecycle?.({stage:"runtime-items-transfer",chunk:sequence+1,total:runtimeChunks.length});
    runtimeNext++;
   }
  };
  const beginRuntimeItems=()=>{
   let runtimeItems=null;
   try{runtimeItems=localStorage.getItem("wotf.runtimeItems.v1");}
   catch(error){fail("Could not read registered runtime items: "+String(error?.message||error));return;}
   runtimeChunks=runtimeItems===null?[]:transfer.chunkString(runtimeItems);
   runtimeNext=0;waitingRuntimeAck=-1;
   onLifecycle?.({stage:"runtime-items-transfer",chunk:0,total:runtimeChunks.length});
   send({type:"runtime-items-start",present:runtimeItems!==null,chunkCount:runtimeChunks.length},"runtime item transfer header");
  };
  const beginContextTransfer=()=>{
   try{
    const payload={
     index:transfer.projectIndex(job.index,job.databaseId),
     intelligenceTargets:job.intelligenceTargets||[],
     diplomacyContext:job.diplomacyContext||null,
     warContext:job.warContext||{}
    };
    contextIterator=transfer.createContextPackets(payload)[Symbol.iterator]();
    contextNext=0;waitingContextAck=-1;
    onLifecycle?.({stage:"context-transfer",chunk:0});
    send({type:"context-start"},"context transfer header");
   }catch(error){
    fail("Could not prepare the bounded Worker context: "+String(error?.message||error));
   }
  };
  const sendNextContextPacket=()=>{
   if(!contextIterator||completed||fallbackStarted)return;
   let next;
   try{next=contextIterator.next();}
   catch(error){fail("Could not create the next Worker context packet: "+String(error?.message||error));return;}
   if(next.done){
    waitingContextAck=null;
    send({type:"context-complete",packetCount:contextNext},"context completion marker");
    return;
   }
   const packet=next.value;
   if(packet.sequence!==contextNext){fail("Worker context packet sequence became inconsistent.");return;}
   waitingContextAck=contextNext;
   if(send({type:"context-chunk",packet},"context packet "+(contextNext+1))){
    onLifecycle?.({stage:"context-transfer",chunk:contextNext+1});
    contextNext++;
   }
  };
  try{
   worker=new Worker("rival-worker.js?v=creature-breeding-20261230-1");
   onLifecycle?.({stage:"worker-created"});
   armStartupWatchdog("worker script readiness");
  }catch(error){
   fail(error?.message||error);return;
  }
  worker.onerror=event=>{
   event.preventDefault?.();
   fail(event.message||"The rival simulation Worker stopped unexpectedly.");
  };
  worker.onmessageerror=()=>{
   fail("The game page could not deserialize a message from the rival simulation Worker.");
  };
  worker.onmessage=({data})=>{
   try{
    if(data?.type==="ready"){
     onLifecycle?.({stage:"worker-ready"});
     send({type:"prepare",job:{
      targetGlobalTurn:job.targetGlobalTurn,databaseId:job.databaseId,seed:job.seed
     }},"small Worker job header");
     return;
    }
    if(data.type==="lifecycle"){
     const status=data.status||{};
     if(["subcohort-start","batch-start","batch-loaded","lord-start","lord-action-progress","lord-heartbeat","lord-complete"].includes(status.stage)){
      firstCohortStarted=true;clearStartupWatchdog();
     }else if(!firstCohortStarted){
      armStartupWatchdog(status.stage||"Worker initialization");
     }
     onLifecycle?.(status);return;
    }
    if(data?.type==="request-runtime-items"){
     beginRuntimeItems();return;
    }
    if(data?.type==="runtime-items-ack"){
     if(data.sequence!==waitingRuntimeAck){
      fail("The Worker acknowledged an unexpected runtime-item chunk.");return;
     }
     waitingRuntimeAck=null;
     armStartupWatchdog("runtime item transfer");
     if(runtimeNext<runtimeChunks.length)sendNextRuntimeChunk();
     else onLifecycle?.({stage:"runtime-items-transfer-complete",chunk:runtimeChunks.length,total:runtimeChunks.length});
     return;
    }
    if(data?.type==="request-context"){
     beginContextTransfer();return;
    }
    if(data?.type==="context-ack"){
     if(data.sequence!==waitingContextAck){
      fail("The Worker acknowledged an unexpected context packet.");return;
     }
     waitingContextAck=null;
     armStartupWatchdog("context transfer");
     sendNextContextPacket();return;
    }
    if(data?.type==="context-complete-ack"){
     armStartupWatchdog("first cohort processing");
     onLifecycle?.({stage:"context-transfer-complete",packetCount:contextNext});return;
    }
    if(data?.type==="progress"){
     firstCohortStarted=true;clearStartupWatchdog();
     Object.assign(job.index,data.completed||{});
     onProgress(data.progress);return;
    }
    if(data?.type==="actors-saved"){
     firstCohortStarted=true;
     registerWorldRivalDemonLordActors(data.actors,data.day||state?.day||1);
     return;
    }
    if(data?.type==="load-failed"||data?.type==="error"){
     fail(data.message||"The rival simulation Worker reported an error.");return;
    }
    if(data?.type==="done"){
     reportRivalSimulationTiming(data.timing,{totalMs:Date.now()-startedAt,lords:0});
     clearStartupWatchdog();completed=true;worker.terminate();
     Object.assign(job.index,data.indexMetadata||{});
     resolve(applyResult(data.result));return;
    }
    fail("The rival simulation Worker sent an unexpected message: "+String(data?.type||"unknown"));
   }catch(error){
    fail("The rival simulation handoff failed: "+String(error?.message||error));
   }
  };
 }); 
}
function rivalIntelKnowledgeRank(character){
 const ranks=['F','E','D','C','B','A','S'];
 const raw=String(character?.stats?.Knowledge||character?.statRanks?.Knowledge||'F').toUpperCase();
 return ranks.includes(raw)?raw:'F';
}
function rivalIntelAverageRank(characters){
 const ranks=['F','E','D','C','B','A','S'];
 const members=(characters||[]).filter(Boolean);
 if(!members.length)return 'F';
 const average=members.reduce((sum,character)=>sum+Math.max(0,ranks.indexOf(rivalIntelKnowledgeRank(character))),0)/members.length;
 return ranks[Math.max(0,Math.min(6,Math.round(average)))];
}
function buildRivalDemonLordIntelTargets(){
 const world=state?.world||{},engineWorld=state?.dungeonState?.world||{};
 const order=engineWorld.order||world.order||{},registry=order.namedAdventurers||{};
 const countries=registry.countries||{},adventurers=registry.adventurers||{},heads=registry.governmentHeads||{},parties=registry.parties||{};
 const snapshots=[];
 const countryRecords=Object.values(countries).filter(country=>country?.id||country?.name)
  .sort((a,b)=>(Number(b.currentPopulation)||0)-(Number(a.currentPopulation)||0)).slice(0,5);
 for(const country of countryRecords){
  const headId=country.governmentHeadId||country.leaderId;
  const head=heads[headId]||adventurers[headId];
  const partyRecords=(country.partyIds||[]).map(id=>parties[id]).filter(Boolean);
  const members=partyRecords.flatMap(party=>(party.memberIds||[]).map(id=>adventurers[id]).filter(Boolean));
  const facts=[
   {level:1,key:'country_identity',value:country.name||country.id},
   {level:2,key:'adventurer_population',value:Math.max(0,Number(country.currentPopulation)||0).toLocaleString()+' adventurers in the national pool'},
   {level:2,key:'active_roster',value:Math.max(0,Number(country.activeAdventurerCount)||members.length)+' named field adventurers and '+partyRecords.length+' field parties'}
  ];
  if(head)facts.push({level:3,key:'government_head',value:(head.name||head.id)+' · '+(head.classRank||head.rank||'unknown')+' class rank'});
  if(partyRecords.length)facts.push({level:4,key:'notable_parties',value:partyRecords.slice(0,5).map(p=>(p.name||p.id)+' ('+(p.overallRank||p.rank||'unknown')+')').join('; ')});
  if(members.length)facts.push({level:5,key:'member_observations',value:members.slice(0,15).map(m=>(m.name||m.id)+' · '+(m.className||'unknown class')+' · '+(m.classRank||'F')+':'+Math.max(1,Number(m.level)||1)).join('; ')});
  snapshots.push({targetType:'country',targetId:String(country.id||country.name),targetName:String(country.name||country.id),
   knowledgeRank:rivalIntelKnowledgeRank(head),facts});
 }
 const partyRecords=Object.values(parties).filter(p=>p?.id).sort((a,b)=>(Number(b.renown)||0)-(Number(a.renown)||0)).slice(0,5);
 for(const party of partyRecords){
  const members=(party.memberIds||[]).map(id=>adventurers[id]||heads[id]).filter(Boolean);
  const leader=adventurers[party.leaderId]||heads[party.leaderId];
  const facts=[{level:1,key:'party_identity',value:party.name||party.id},
   {level:1,key:'party_size',value:(party.memberIds||[]).length+' members'}];
  if(leader)facts.push({level:2,key:'party_leader',value:(leader.name||leader.id)+' · '+(leader.className||'unknown class')});
  facts.push({level:3,key:'party_strength',value:'Observed overall rank '+(party.overallRank||party.rank||'unknown')+'; guild '+(party.guildName||'independent')+'; renown '+Math.round(Number(party.renown)||0)});
  if(members.length)facts.push({level:4,key:'party_members',value:members.slice(0,12).map(m=>(m.name||m.id)+' · '+(m.className||'unknown class')+' · '+(m.classRank||'F')+':'+Math.max(1,Number(m.level)||1)).join('; ')});
  if(party.guildName)facts.push({level:5,key:'party_affiliation',value:'Affiliation confirmed: '+party.guildName});
  snapshots.push({targetType:'party',targetId:String(party.id),targetName:String(party.name||party.id),
   knowledgeRank:rivalIntelAverageRank(members.length?members:[leader]),facts});
 }
 const guilds=Object.values(engineWorld.intelligence?.order?.guilds||world.intelligence?.order?.guilds||{}).filter(guild=>guild?.id)
  .sort((a,b)=>(Number(b.treasury)||0)-(Number(a.treasury)||0)).slice(0,5);
 for(const guild of guilds){
  const affiliated=Object.values(parties).filter(p=>p.guildId===guild.id);
  const members=[...new Set(affiliated.flatMap(p=>p.memberIds||[]))].map(id=>adventurers[id]||heads[id]).filter(Boolean);
  const facts=[{level:1,key:'guild_identity',value:guild.name||guild.id},
   {level:2,key:'guild_presence',value:affiliated.length+' affiliated adventurer parties identified'}];
  if(affiliated.length)facts.push({level:3,key:'guild_parties',value:affiliated.slice(0,8).map(p=>(p.name||p.id)+' ('+(p.overallRank||p.rank||'unknown')+')').join('; ')});
  facts.push({level:4,key:'guild_home_country',value:guild.countryId||'Unknown home country'});
  snapshots.push({targetType:'guild',targetId:String(guild.id),targetName:String(guild.name||guild.id),
   knowledgeRank:rivalIntelAverageRank(members),facts});
 }
 const dungeonCandidates=new Map();
 for(const [id,dungeon] of Object.entries(order.dungeons||{})){
  if(!id||!dungeon)continue;
  dungeonCandidates.set(String(id),{...dungeon,id:String(id)});
 }
 const registeredSites=[
  ...(world.expeditions?.scheduler?.dungeonSites||[]),
  ...(engineWorld.expeditions?.scheduler?.dungeonSites||[]),
  ...(world.dungeonSites||[]),
  ...(engineWorld.dungeonSites||[])
 ];
 for(const site of registeredSites){
  if(!site?.id)continue;
  const id=String(site.id),prior=dungeonCandidates.get(id)||{};
  dungeonCandidates.set(id,{...site,...prior,id,tileId:site.tileId||prior.tileId||null,
   name:prior.name||site.name||id,estimatedRank:prior.estimatedRank||site.estimatedRank||site.rank||'E'});
 }
 const dungeonRecords=[...dungeonCandidates.entries()]
  .sort((a,b)=>(Number(b[1].lootPotential)||0)-(Number(a[1].lootPotential)||0)||String(a[1].name||a[0]).localeCompare(String(b[1].name||b[0])))
  .slice(0,24);
 for(const [id,dungeon] of dungeonRecords){
  const facts=[{level:1,key:'dungeon_identity',value:dungeon.name||id}];
  const estimatedRank=dungeon.estimatedRank||dungeon.rank;
  if(estimatedRank)facts.push({level:2,key:'estimated_danger',value:'Current independent estimate: '+estimatedRank+' rank'});
  if(dungeon.tileId)facts.push({level:2,key:'dungeon_location',value:'Registered world location: '+String(dungeon.tileId)});
  if(dungeon.ownerCountryId)facts.push({level:2,key:'dungeon_owner_country',value:String(dungeon.ownerCountryId)});
  if(Array.isArray(dungeon.knownFacts)&&dungeon.knownFacts.length)facts.push({level:3,key:'known_features',value:dungeon.knownFacts.slice(0,8).map(f=>typeof f==='string'?f:(f.summary||f.name||f.type||'Observed feature')).join('; ')});
  const rank=dungeon.knowledgeRank||dungeon.ownerKnowledgeRank||dungeon.targetKnowledgeRank||'F';
  snapshots.push({targetType:'dungeon',targetId:String(id),targetName:String(dungeon.name||id),
   knowledgeRank:String(rank).toUpperCase(),tileId:dungeon.tileId||null,estimatedRank:estimatedRank||null,facts});
 }
 const headsList=Object.values(heads);
 const worldFacts=[{level:1,key:'route_survey',value:'A wider-world survey identified '+Object.keys(countries).length+' countries, '+Object.keys(parties).length+' adventurer parties, and '+Object.keys(order.dungeons||{}).length+' recorded dungeons.'}];
 if(countryRecords.length)worldFacts.push({level:2,key:'world_factions',value:countryRecords.map(country=>country.name||country.id).join('; ')});
 snapshots.push({targetType:'world',targetId:'world',targetName:'The wider world',knowledgeRank:rivalIntelAverageRank(headsList),facts:worldFacts});
 return snapshots;
}

function rivalJsonClone(value){return value==null?value:JSON.parse(JSON.stringify(value));}
function buildRivalDemonLordDiplomacyContext(requiredRivalDemonLordIds=null){
 const requiredIds=Array.isArray(requiredRivalDemonLordIds)?new Set(requiredRivalDemonLordIds.map(String)):null;
 const outerWorld=state?.world||{},world=state?.dungeonState?.world||{},source=world.order?.namedAdventurers||{},atlas=outerWorld.countries||{};
 const sourceCountries=source.countries||{},heads=source.governmentHeads||{},adventurers=source.adventurers||{},sourceParties=source.parties||{};
 const countries={},governmentHeads={},leaderAdventurers={},parties={};
 for(const [id,country] of Object.entries(sourceCountries)){
  const leaderId=String(country?.leaderId||country?.governmentHeadId||"");
  countries[id]={id:String(country.id||id),name:String(country.name||id),leaderId,governmentHeadId:leaderId,
   factionAlignment:country.factionAlignment||country.relationship||"neutral",neighborIds:(country.neighborIds||[]).map(String),
   territoryCount:Math.max(1,Number(country.territoryCount)||country.territoryIds?.length||1),
   currentPopulation:Number(country.currentPopulation)||0,startingPopulation:Number(country.startingPopulation)||0,
   intelTreasury:Math.max(0,Number(country.intelTreasury)||0),intelSilver:Math.max(0,Number(country.intelSilver)||0),
   intelCopper:Math.max(0,Number(country.intelCopper)||0),
   partyIds:(country.partyIds||[]).map(String),polityTitle:country.polityTitle||"Realm"};
  const head=heads[leaderId]||adventurers[leaderId];
  if(head){
   const compact={id:String(head.id||leaderId),name:String(head.name||head.id||leaderId),countryId:String(head.countryId||id),
    status:head.status||"active",morality:Number(head.morality??50),nationalLeadership:rivalJsonClone(head.nationalLeadership||{}),
    stats:rivalJsonClone(head.stats||{}),statRanks:rivalJsonClone(head.statRanks||{}),rank:head.rank||"F",level:Math.max(1,Number(head.level)||1),
    className:head.className||null,classRank:head.classRank||null,renown:Number(head.renown)||0,infamy:Number(head.infamy)||0};
   if(heads[leaderId])governmentHeads[leaderId]=compact;else leaderAdventurers[leaderId]=compact;
  }
 }
 for(const [id,party] of Object.entries(sourceParties))parties[id]={id:String(party.id||id),name:String(party.name||id),
  countryId:party.countryId||null,renown:Number(party.renown)||0,infamy:Number(party.infamy)||0,
  memberIds:[],leaderId:party.leaderId||null,guildId:party.guildId||null,guildName:party.guildName||null,rank:party.rank||party.overallRank||"F"};
 const homeCountriesByTerritory={},index=outerWorld.demonLordCohorts||{},territoryToLord=index.territoryToDemonLordId||{};
 const atlasCountries=new Map((atlas.countries||[]).map(country=>[String(country.id),country]));
 for(const territoryId of Object.keys(territoryToLord)){
  if(requiredIds&&!requiredIds.has(String(territoryToLord[territoryId]||"")))continue;
  const countryId=String(atlas.territoryCountry?.[territoryId]||"");if(!countryId)continue;
  const country=atlasCountries.get(countryId);if(!country)continue;
  homeCountriesByTerritory[String(territoryId)]={id:countryId,name:country.name||countryId,
   neighborIds:(country.neighborIds||[]).map(String),territoryCount:Math.max(1,Number(country.territoryIds?.length)||1)};
 }
 const orderIntelCountries={};
 for(const [id,entry] of Object.entries(world.intelligence?.order?.countries||{}))
  orderIntelCountries[id]={countryId:String(entry.countryId||id),reports:rivalJsonClone(entry.reports||[]),
   dossiers:rivalJsonClone(entry.dossiers||{dungeons:{},countries:{},parties:{},prisoners:{},guilds:{}}),lastReportTurn:Number(entry.lastReportTurn)||0};
 const currentMarket=world.intelligence?.market||{};
 const market={quotes:{},transactions:rivalJsonClone((currentMarket.transactions||[]).slice(0,250)),
  deliveryLedger:rivalJsonClone(currentMarket.deliveryLedger||{}),appliedRivalDeltas:rivalJsonClone(currentMarket.appliedRivalDeltas||[]),
  nextTransaction:Math.max(1,Number(currentMarket.nextTransaction)||1)};
 const namedAdventurers={initialized:true,version:Number(source.version)||1,countries,governmentHeads,adventurers:leaderAdventurers,parties,
  guilds:{},totalPopulation:Number(source.totalPopulation)||0,totalActive:Number(source.totalActive)||0};
 const orderCountries=rivalJsonClone(world.order?.countries||{});
 const diplomacy=rivalJsonClone(world.diplomacy||{schemaVersion:1,initialized:false,countries:{},fearRelations:{},treaties:[],proposals:[],history:[],secrets:[],lastProcessedDay:0,resolutionSequence:0});
 return {namedAdventurers,orderCountries,orderIntelCountries,market,homeCountriesByTerritory,diplomacy};
}
function applyRivalDemonLordDiplomacyDelta(delta){
 if(!delta||!state?.dungeonState?.world)return;
 const world=state.dungeonState.world,intelligence=world.intelligence||(world.intelligence={});
 const market=intelligence.market||(intelligence.market={quotes:{},transactions:[],deliveryLedger:{},nextTransaction:1});
 market.appliedRivalDeltas=Array.isArray(market.appliedRivalDeltas)?market.appliedRivalDeltas:[];
 const deltaId=String(delta.id||"");
 if(deltaId&&market.appliedRivalDeltas.includes(deltaId))return;
 const registry=world.order?.namedAdventurers||{},countries=registry.countries||{};
 for(const change of delta.countryBalances||[]){
  const country=countries[String(change.countryId)];if(!country)continue;
  country.intelTreasury=Math.max(0,(Number(country.intelTreasury)||0)+(Number(change.gold)||0));
  country.intelSilver=Math.max(0,(Number(country.intelSilver)||0)+(Number(change.silver)||0));
  country.intelCopper=Math.max(0,(Number(country.intelCopper)||0)+(Number(change.copper)||0));
 }
 const orderIntelRoot=world.intelligence||(world.intelligence={}),order=orderIntelRoot.order||(orderIntelRoot.order={countries:{},guilds:{}});
 order.countries=order.countries||{};
 const worldOrder=world.order||(world.order={});
 worldOrder.countries=worldOrder.countries&&typeof worldOrder.countries==="object"?worldOrder.countries:{};
 const orderCountries=worldOrder.countries;
 for(const update of delta.orderCountries||[]){
  const id=String(update.countryId||"");if(!id||!update.changes)continue;
  const target=orderCountries[id]||(orderCountries[id]={name:id,relationship:"neutral",permitsForeignAdventurers:false,relationships:{}});
  const changes=update.changes;
  if(Object.prototype.hasOwnProperty.call(changes,"relationship"))target.relationship=changes.relationship;
  if(Object.prototype.hasOwnProperty.call(changes,"permitsForeignAdventurers"))target.permitsForeignAdventurers=!!changes.permitsForeignAdventurers;
  target.relationships=target.relationships&&typeof target.relationships==="object"?target.relationships:{};
  for(const [otherCountry,relationship] of Object.entries(changes.relationships||{}))target.relationships[otherCountry]=relationship;
 }
 for(const update of delta.namedCountries||[]){
  const id=String(update.countryId||"");if(!id||!update.record)continue;
  const target=countries[id];if(!target)continue;
  for(const [field,value] of Object.entries(update.record))target[field]=rivalJsonClone(value);
 }
 for(const update of delta.countryIntel||[]){
  const id=String(update.countryId),target=order.countries[id]||(order.countries[id]={countryId:id,reports:[],dossiers:{countries:{},parties:{},dungeons:{},prisoners:{},guilds:{},demonLords:{}}});
  target.reports=Array.isArray(target.reports)?target.reports:[];
  const seen=new Set(target.reports.map(report=>String(report.id||"")));
  for(const report of update.reports||[])if(report?.id&&!seen.has(String(report.id))){target.reports.unshift(rivalJsonClone(report));seen.add(String(report.id));}
  if(target.reports.length>100)target.reports.length=100;
  target.dossiers=target.dossiers||{};
  if(update.counterIntelligence&&typeof update.counterIntelligence==="object"){
   const prior=target.counterIntelligence||{},incoming=rivalJsonClone(update.counterIntelligence),exposures=new Map();
   for(const exposure of [...(prior.exposures||[]),...(incoming.exposures||[])]){
    const key=String(exposure.id||exposure.operationId||JSON.stringify(exposure)),old=exposures.get(key);
    if(!old||Number(exposure.day||0)>=Number(old.day||0))exposures.set(key,rivalJsonClone(exposure));
   }
   target.counterIntelligence={...prior,...incoming,exposures:[...exposures.values()].slice(-30),
    experience:Math.max(Number(prior.experience)||0,Number(incoming.experience)||0),
    investigationBonus:Math.max(Number(prior.investigationBonus)||0,Number(incoming.investigationBonus)||0),
    surveillanceBonus:Math.max(Number(prior.surveillanceBonus)||0,Number(incoming.surveillanceBonus)||0),
    localSecurityBonus:Math.max(Number(prior.localSecurityBonus)||0,Number(incoming.localSecurityBonus)||0),
    informationProtection:Math.max(Number(prior.informationProtection)||0,Number(incoming.informationProtection)||0),
    doubleAgentExperience:Math.max(Number(prior.doubleAgentExperience)||0,Number(incoming.doubleAgentExperience)||0),
    missionsCompleted:Math.max(Number(prior.missionsCompleted)||0,Number(incoming.missionsCompleted)||0)};
  }
  for(const [bucket,entries] of Object.entries(update.dossiers||{})){
   target.dossiers[bucket]=target.dossiers[bucket]||{};
   for(const [targetId,incoming] of Object.entries(entries||{})){
    const prior=target.dossiers[bucket][targetId]||{},facts=new Map();
    for(const fact of [...(prior.facts||[]),...(incoming.facts||[])]){
     const key=String(fact.id||((fact.key||"")+"|"+(fact.value||"")+"|"+(fact.sourceReportId||fact.reportId||"")));
     const old=facts.get(key);if(!old||Number(fact.confidence||0)>=Number(old.confidence||0))facts.set(key,rivalJsonClone(fact));
    }
    target.dossiers[bucket][targetId]={...prior,...rivalJsonClone(incoming),facts:[...facts.values()],
     level:Math.max(Number(prior.level)||0,Number(incoming.level)||0),confidence:Math.max(Number(prior.confidence)||0,Number(incoming.confidence)||0),
     lastUpdatedTurn:Math.max(Number(prior.lastUpdatedTurn)||0,Number(incoming.lastUpdatedTurn)||0)};
   }
  }
 }
 market.quotes=market.quotes||{};market.transactions=Array.isArray(market.transactions)?market.transactions:[];market.deliveryLedger=market.deliveryLedger||{};
 const transactionIds=new Set(market.transactions.map(item=>String(item.id)));
 for(const item of delta.transactions||[])if(item?.id&&!transactionIds.has(String(item.id))){market.transactions.unshift(rivalJsonClone(item));transactionIds.add(String(item.id));}
 if(market.transactions.length>250)market.transactions.length=250;
 for(const [key,value] of Object.entries(delta.deliveryLedger||{}))if(JSON.stringify(market.deliveryLedger[key])!==JSON.stringify(value))market.deliveryLedger[key]=rivalJsonClone(value);
 market.nextTransaction=Math.max(Number(market.nextTransaction)||1,Number(delta.nextTransaction)||1);

 const updateDiplomacy=delta.diplomacy;
 if(updateDiplomacy){
  const canonical=world.diplomacy||(world.diplomacy={schemaVersion:1,initialized:false,countries:{},fearRelations:{},treaties:[],proposals:[],history:[],secrets:[],lastProcessedDay:0,resolutionSequence:0});
  canonical.schemaVersion=1;canonical.initialized=canonical.initialized||!!updateDiplomacy.initialized;
  if(updateDiplomacy.rules)canonical.rules=rivalJsonClone(updateDiplomacy.rules);
  canonical.countries=canonical.countries||{};
  const mergeRecords=(key,updates,max)=>{
   canonical[key]=Array.isArray(canonical[key])?canonical[key]:[];
   const byId=new Map(canonical[key].map((item,index)=>[String(item?.id||""),index]));
   for(const item of updates||[]){
    const id=String(item?.id||"");if(!id)continue;
    const index=byId.get(id);
    if(index===undefined){canonical[key].unshift(rivalJsonClone(item));byId.set(id,0);}
    else canonical[key][index]={...canonical[key][index],...rivalJsonClone(item)};
   }
   if(max&&canonical[key].length>max)canonical[key].length=max;
  };
  mergeRecords("treaties",updateDiplomacy.treaties,200);
  mergeRecords("proposals",updateDiplomacy.proposals,100);
  mergeRecords("history",updateDiplomacy.history,100);
  for(const change of updateDiplomacy.countries||[]){
   const id=String(change.countryId||"");if(!id||!change.record)continue;
   const prior=canonical.countries[id]||{},record=rivalJsonClone(change.record);
   const proposalCooldowns={...(prior.lastAiProposalDayByActor||{})};
   for(const [actorId,proposalDay] of Object.entries(record.lastAiProposalDayByActor||{}))
    proposalCooldowns[actorId]=Math.max(Number(proposalCooldowns[actorId])||0,Number(proposalDay)||0);
   canonical.countries[id]={...prior,...record,
    treatyIds:[...new Set([...(prior.treatyIds||[]),...(record.treatyIds||[])].map(String))],
    lastAiProposalDayByActor:proposalCooldowns,
    lastAiProposalDay:Math.max(Number(prior.lastAiProposalDay)||0,Number(record.lastAiProposalDay)||0)};
   const namedCountry=countries[id];
   if(namedCountry){
    for(const field of ["factionAlignment","subjectStatus","status"])
     if(record[field]!==undefined)namedCountry[field]=record[field];
   }
  }
 }
 if(deltaId){market.appliedRivalDeltas.push(deltaId);if(market.appliedRivalDeltas.length>1000)market.appliedRivalDeltas=market.appliedRivalDeltas.slice(-1000);}
}
function buildRivalDivineWarContext(requiredRivalDemonLordIds=null){
 const requiredIds=Array.isArray(requiredRivalDemonLordIds)?new Set(requiredRivalDemonLordIds.map(String)):null;
 const isRequired=id=>!requiredIds||requiredIds.has(String(id));
 const world=state?.world||{},wars=world.wars||{},context={};
 for(const [lordId,untilTurn] of Object.entries(wars.declarationCooldowns||{})){
  if(!isRequired(lordId))continue;
  const previous=context[String(lordId)]||{};
  context[String(lordId)]={...previous,divineWarCooldownUntilTurn:Math.max(Number(previous.divineWarCooldownUntilTurn)||0,Number(untilTurn)||0)};
 }
 // World conquest and group organization are authoritative between cohort passes.
 for(const rival of world?.expeditions?.scheduler?.rivalDemonLords||[]){
  if(!rival?.id||!isRequired(rival.id))continue;
  const lordId=String(rival.id),previous=context[lordId]||{};
  const deployedMemberIds=[...new Set(Object.values(world?.expeditions?.parties||{})
   .filter(expedition=>String(expedition?.kind||"")==="rival_demon_lord"&&
    String(expedition?.demonLordId||expedition?.partyId||"")===lordId&&
    ["in_transit","encounter","arrived"].includes(String(expedition?.status||""))&&
    String(expedition?.missionStatus||"")!=="returned")
   .flatMap(expedition=>(expedition.memberIds||[]).map(String)))];
  context[lordId]={
   ...previous,
   worldOwnedState:{
    status:String(rival.status||"active"),
    territoryIds:[...(rival.territoryIds||[])].map(String),
    territoryCount:Math.max(0,Number(rival.territoryCount)||rival.territoryIds?.length||0),
    territoryGroups:JSON.parse(JSON.stringify(rival.territoryGroups||[])),
    vassals:JSON.parse(JSON.stringify(rival.vassals||[])),
    armies:JSON.parse(JSON.stringify(rival.armies||{stacks:[]})),
    deployedMemberIds,
    deployedWorldDays:JSON.parse(JSON.stringify(rival.deployedWorldDays||[])),
    lastWorldBattleDay:Number(rival.lastWorldBattleDay)||0,
    ap:JSON.parse(JSON.stringify(rival.ap||{})),
    surrenderAPBonus:Math.max(0,Number(rival.surrenderAPBonus)||Number(rival.ap?.surrenderBonus)||0),
    hp:Number(rival.hp)||undefined,maxHp:Number(rival.maxHp)||undefined
   }
  };
 }
 for(const war of Object.values(wars.records||{})){
  if(!war||war.status!=="active"||!war.divine||!war.apDisabledLordId)continue;
  const lordId=String(war.apDisabledLordId);if(!isRequired(lordId))continue;
  const previous=context[lordId]||{};
  context[lordId]={
   ...previous,
   divineWarAPLockStartTurn:Math.max(Number(previous.divineWarAPLockStartTurn)||0,Number(war.graceUntilTurn||war.declaredTurn)+1),
   divineWarAPLockUntilTurn:Math.max(Number(previous.divineWarAPLockUntilTurn)||0,Number(war.endsTurn)||0)
  };
 }
 return context;
}
function formatRivalSimulationElapsed(milliseconds){
 const seconds=Math.max(0,Math.floor((Number(milliseconds)||0)/1000));
 const minutes=Math.floor(seconds/60);
 return minutes?minutes+"m "+String(seconds%60).padStart(2,"0")+"s":seconds+"s";
}
function updateRivalDemonLordMenuProgress(progress){
 if(!progress||typeof progress!=="object")return;
 rivalDemonLordMenuProgress={...(rivalDemonLordMenuProgress||{}),...progress,updatedAt:Date.now()};
 if(progress.phase==="completed"||progress.phase==="failed"){
  rivalDemonLordMenuProgress.currentLordId=null;
  rivalDemonLordMenuProgress.currentLordStartedAt=null;
 }
 const lifecycleActive=state?.world?.demonLordCohorts?.processing===true||
  ["generating","persisting"].includes(rivalDemonLordMenuProgress.phase);
 if(lifecycleActive){
  if(!rivalDemonLordMenuRefreshTimer)rivalDemonLordMenuRefreshTimer=setInterval(()=>{
   if($("menu")?.classList.contains("active"))renderRivalDemonLordMenuProgress();
  },1000);
 }else if(rivalDemonLordMenuRefreshTimer){
  clearInterval(rivalDemonLordMenuRefreshTimer);
  rivalDemonLordMenuRefreshTimer=null;
 }
 renderRivalDemonLordMenuProgress();
}
function renderRivalDemonLordMenuProgress(){
 const panel=$("rivalSimulationMenuPanel"),phaseNode=$("rivalSimulationMenuPhase"),detailsNode=$("rivalSimulationMenuDetails");
 if(!panel||!phaseNode||!detailsNode)return;
 const index=state?.world?.demonLordCohorts;
 if(!state?.started||!index){panel.hidden=true;return;}
 panel.hidden=false;
 const progress=rivalDemonLordMenuProgress||{};
 const generatedTotal=Math.max(0,Math.floor(Number(index.activeDemonLordCount)||4999));
 const generatedText=generatedTotal.toLocaleString()+" / "+generatedTotal.toLocaleString()+" Lords generated and stored";
 let phase="Rival Demon Lord database status";
 let details=generatedTotal.toLocaleString()+" Lords are assigned to the world.";
 if(progress.stage==="actor-cache-preparing"){
  phase="Preparing the scheduled Demon Lord cohort";
  details="Selecting the due sub-cohort and identifying active expeditions, battles, wars, and conquest decisions to keep resident.";
 }else if(progress.stage==="actor-cache-prune"||progress.stage==="cohort-cache-prune"){
  phase="Persisting off-cohort world state";
  details="Saving "+Math.max(0,Number(progress.processed)||0).toLocaleString()+" / "+
   Math.max(0,Number(progress.total)||0).toLocaleString()+" off-cohort records before unloading their scheduler actors…";
 }else if(progress.stage==="actor-cache-loading"){
  phase="Loading the scheduled Demon Lord cohort";
  details="Sub-cohort "+String(progress.subCohortId||"—")+" · Loaded "+
   Math.max(0,Number(progress.processed)||0).toLocaleString()+" / "+
   Math.max(0,Number(progress.total)||0).toLocaleString()+" due-cohort and active-world records in batches of 50.";
 }else if(progress.stage==="context-intelligence"||progress.stage==="context-diplomacy"||progress.stage==="context-war"){
  const label=progress.stage==="context-intelligence"?"world intelligence":progress.stage==="context-diplomacy"?"diplomacy":"active wars";
  phase="Preparing strategic context";
  details="Building the "+label+" snapshot for Turn "+Math.max(1,Number(progress.globalTurn)||1)+
   " · Sub-cohort "+String(progress.subCohortId||"—")+".";
 }else if(progress.stage==="worker-created"){
  phase="Launching background worker";
  details="Creating a background thread for the rival simulation…";
 }else if(progress.stage==="worker-ready"){
  phase="Background worker started";
  details="Worker script ready. Sending a small job header…";
 }else if(progress.stage==="runtime-items-transfer"){
  phase="Preparing background worker";
  details="Transferring runtime item data · chunk "+Math.max(0,Number(progress.chunk)||0)+
   " / "+Math.max(0,Number(progress.total)||0)+".";
 }else if(progress.stage==="runtime-items-transfer-complete"){
  phase="Background worker initialized";
  details="Runtime item data transferred. Loading the simulation dependencies…";
 }else if(progress.stage==="context-transfer"){
  phase="Transferring rival simulation context";
  details="Sending bounded context packet "+Math.max(0,Number(progress.chunk)||0)+
   ". Waiting for the Worker to acknowledge each packet.";
 }else if(progress.stage==="context-transfer-complete"){
  phase="Rival simulation context ready";
  details="All "+Math.max(0,Number(progress.packetCount)||0).toLocaleString()+
   " context packets were acknowledged. Starting the scheduled sub-cohort…";
 }else if(progress.stage==="job-received"){
  phase="Worker received the simulation job";
  details="Loading the game engine, catalogues, and rival simulation code…";
 }else if(progress.stage==="dependencies-ready"){
  phase="Rival simulation dependencies loaded";
  details="Opening the local rival Demon Lord database…";
 }else if(progress.stage==="database-ready"){
  phase="Rival database ready";
  details="The worker opened the database. Preparing the scheduled sub-cohort…";
 }else if(progress.stage==="simulation-starting"){
  phase="Beginning strategic simulation";
  details="Database ready. Calculating the current turn and scheduled sub-cohort…";
 }else if(progress.stage==="page-fallback"){
  phase="Using main-thread simulation fallback";
  details=String(progress.message||"The background worker could not start; the simulation is continuing on the game page.");
 }else if(progress.stage==="subcohort-start"){
  phase="Strategic simulation in progress";
  details="Turn "+Math.max(1,Number(progress.globalTurn)||1)+" · Sub-cohort "+String(progress.subCohortId||"—")+" · 0 / "+
   Math.max(0,Number(progress.total)||0).toLocaleString()+" Lords. Preparing the first batch…";
 }else if(progress.stage==="batch-start"){
  const now=Date.now();
  const elapsed=Math.max(0,now-(Number(progress.batchStartedAt)||now));
  const inactive=Math.max(0,now-(Number(progress.lastActivityAt)||now));
  phase="Loading rival Demon Lord records";
  details="Turn "+Math.max(1,Number(progress.globalTurn)||1)+" · Sub-cohort "+String(progress.subCohortId||"—")+" · Batch "+
   Number(progress.batchNumber||1)+" · Records "+Number(progress.batchStart||0)+"–"+Number(progress.batchEnd||0)+
   " of "+Math.max(0,Number(progress.total)||0).toLocaleString()+" · Loading "+formatRivalSimulationElapsed(elapsed)+".";
  if(inactive>=30000)details+=" WARNING: this batch has not reported back for "+formatRivalSimulationElapsed(inactive)+".";
 }else if(progress.stage==="batch-loaded"){
  phase="First rival batch loaded";
  details="Batch "+Number(progress.batchNumber||1)+" loaded ("+Number(progress.loaded||0)+" Lords). Processing records…";
 }else if(progress.currentLordId){
  const now=Date.now();
  const elapsed=Math.max(0,now-(Number(progress.currentLordStartedAt)||now));
  const inactive=Math.max(0,now-(Number(progress.lastActivityAt)||now));
  const inactiveSeconds=Math.floor(inactive/1000);
  phase="Processing rival Demon Lord";
  details="Turn "+Math.max(1,Number(progress.globalTurn)||1)+" · Sub-cohort "+String(progress.subCohortId||"—")+
   " · Lord "+Math.max(1,Number(progress.currentLordPosition)||Number(progress.position)||1)+" / "+
   Math.max(0,Number(progress.total)||0).toLocaleString()+" ("+String(progress.currentLordId)+") · "+
   Math.max(0,Number(progress.processed)||0).toLocaleString()+" / "+Math.max(0,Number(progress.total)||0).toLocaleString()+
   " completed · Running "+formatRivalSimulationElapsed(elapsed)+" · Last activity "+formatRivalSimulationElapsed(inactive)+" ago.";
  if(inactiveSeconds>=30)details+=" WARNING: no activity update for "+formatRivalSimulationElapsed(inactive)+". The simulation has not been stopped.";
 }else if(progress.stage==="lord-complete"){
  phase="Strategic simulation in progress";
  details="Turn "+Math.max(1,Number(progress.globalTurn)||1)+" · Sub-cohort "+String(progress.subCohortId||"—")+" · "+
   Math.max(0,Number(progress.processed)||0).toLocaleString()+" / "+Math.max(0,Number(progress.total)||0).toLocaleString()+
   " Lords processed. Last record: "+String(progress.lordId||"—")+" ("+String(progress.recordStatus||"processed")+").";
 }else if(progress.stage==="batch-persisted"){
  phase="Saving completed rival batch";
  details="Batch "+Number(progress.batchNumber||1)+" saved · "+Math.max(0,Number(progress.processed)||0).toLocaleString()+
   " / "+Math.max(0,Number(progress.total)||0).toLocaleString()+" Lords processed in this sub-cohort.";
 }else if(progress.stage==="subcohort-complete"){
  phase="Strategic sub-cohort pass complete";
  details="Turn "+Math.max(1,Number(progress.globalTurn)||1)+" · Sub-cohort "+String(progress.subCohortId||"—")+" · "+
   Math.max(0,Number(progress.processed)||0).toLocaleString()+" / "+Math.max(0,Number(progress.total)||0).toLocaleString()+" records processed.";
 }else if(progress.phase==="generating"){
  phase="Generating rival Demon Lords";
  details=Math.max(0,Number(progress.processed)||0).toLocaleString()+" / "+Math.max(0,Number(progress.total)||generatedTotal).toLocaleString()+" Lords generated.";
 }else if(progress.phase==="persisting"){
  phase="Saving rival Demon Lord records";
  details=generatedText+". Writing the unified cohort database to local storage…";
 }else if(progress.phase==="starting"){
  phase="Starting strategic simulation";
  details=generatedText+". Preparing the current turn's sub-cohort pass…";
 }else if(progress.phase==="simulating"){
  phase="Strategic simulation in progress";
  details="Turn "+Math.max(1,Number(progress.globalTurn)||1)+" · Sub-cohort "+String(progress.subCohortId||"—")+" · "+
   Math.max(0,Number(progress.processed)||0).toLocaleString()+" / "+Math.max(0,Number(progress.total)||0).toLocaleString()+
   " Lords processed in this pass. This is a sub-cohort, not all 4,999 Lords at once.";
 }else if(progress.phase==="completed"){
  const total=Math.max(0,Number(progress.total)||0),processed=Math.max(0,Number(progress.processed??total)||0);
  phase="Strategic simulation pass complete";
  details=generatedText+". Last completed pass: Turn "+Math.max(1,Number(progress.globalTurn)||Number(index.lastProcessedGlobalTurn)||1)+
   " · Sub-cohort "+String(progress.subCohortId||index.lastProcessedSubCohort||"—")+" · "+processed.toLocaleString()+" / "+total.toLocaleString()+" Lords."+(rivalSimulationTiming?" "+rivalSimulationTiming:"");
 }else if(progress.phase==="failed"||index.processingFailed||index.status==="failed"){
  phase="Strategic simulation paused — error";
  details=String(progress.error||index.lastProcessingError||index.error||"An error stopped the rival simulation.").slice(0,700);
 }else if(index.processing){
  phase="Strategic simulation starting";
  details=generatedText+". Waiting for the first sub-cohort progress report…";
 }else if(index.ready){
  phase="Rival Demon Lord database ready";
  details=generatedText+(Number(index.lastProcessedGlobalTurn)>0
   ?". Last completed pass: Turn "+Number(index.lastProcessedGlobalTurn)+" · Sub-cohort "+String(index.lastProcessedSubCohort||"—")+"."
   :". Waiting for the first strategic simulation pass.");
 }else if(index.status==="generating"||index.status==="initializing"){
  phase="Preparing rival Demon Lords";
  details="The rival database is being generated. Progress will appear here.";
 }else{
  phase="Rival Demon Lord simulation unavailable";
  details=String(index.error||"The rival Demon Lord database is not ready.").slice(0,700);
 }
 const inactiveSinceEvent=Math.max(0,Date.now()-(Number(progress.lastActivityAt||progress.updatedAt)||Date.now()));
 if(index.processing&&inactiveSinceEvent>=30000&&!progress.currentLordId&&progress.stage!=="batch-start"&&!details.includes("WARNING:"))
  details+=" WARNING: no new simulation progress event for "+formatRivalSimulationElapsed(inactiveSinceEvent)+". The simulation has not been stopped.";
 phaseNode.textContent=phase;
 detailsNode.textContent=details;
}

function processRivalDemonLordCohorts(targetGlobalTurn){
 const index=state?.world?.demonLordCohorts;
 if(!state?.started||!index?.ready||!(index.databaseId||index.storageSetId))return null;
 if(rivalDemonLordProcessingPromise)return rivalDemonLordProcessingPromise;
 const engine=$("dungeonFrame")?.contentWindow?.GameEngine;
 const simulation=window.DemonLordSimulation;
 if(!engine?.createRivalDemonLordState||!engine?.prepareRivalDemonLordSimulationState||!engine?.getRivalDemonLordAvailableActions||!engine?.executeRivalDemonLordAction||!engine?.refreshRivalDemonLordUnitVeterancy||!simulation?.processDueCohorts)
  throw new Error("The rival Demon Lord action engine is unavailable.");
 const databaseId=index.databaseId||index.storageSetId;
 index.processing=true;index.processingFailed=false;delete index.lastProcessingError;
 updateRivalDemonLordMenuProgress({phase:"starting",globalTurn:targetGlobalTurn});
 renderGame();
 rivalDemonLordProcessingPromise=(async()=>{
  const showProgress=progress=>{
   const status=$("topStatus");
   if(status)status.textContent="Simulating rival Demon Lords · Turn "+progress.globalTurn+" · Sub-cohort "+progress.subCohortId+" · "+progress.processed.toLocaleString()+" / "+progress.total.toLocaleString();
   const current=rivalDemonLordMenuProgress||{};
   updateRivalDemonLordMenuProgress({...current,...progress,phase:"simulating",
    stage:current.currentLordId?current.stage:"batch-progress",lastActivityAt:Date.now()});
  };
  const showLifecycle=status=>{
   if(!status||typeof status!=="object")return;
   const now=Date.now(),current=rivalDemonLordMenuProgress||{};
   const next={...current,...status,lastActivityAt:now};
   if(status.stage==="batch-start")next.batchStartedAt=now;
   else if(status.stage==="batch-loaded"||status.stage==="batch-persisted")next.batchStartedAt=null;
   if(status.stage==="lord-start"){
    next.phase="simulating";next.currentLordId=status.lordId;next.currentLordPosition=status.position;
    next.currentLordStartedAt=now;next.actionCount=0;
   }else if(status.stage==="lord-action-progress"){
    next.phase="simulating";next.currentLordId=current.currentLordId||status.lordId;
    next.currentLordPosition=current.currentLordPosition||status.position;
    next.currentLordStartedAt=current.currentLordStartedAt||now;
   }else if(status.stage==="lord-complete"){
    next.phase="simulating";next.currentLordId=null;next.currentLordStartedAt=null;
    next.lastCompletedLordId=status.lordId;
   }else if(["worker-created","worker-ready","job-received","runtime-items-transfer","runtime-items-transfer-complete",
    "dependencies-ready","database-ready","context-transfer","context-transfer-complete","simulation-starting","page-fallback"].includes(status.stage)){
    next.phase="starting";next.currentLordId=null;next.currentLordStartedAt=null;
   }else{
    next.phase="simulating";
    if(["subcohort-start","batch-start","batch-loaded","batch-persisted","subcohort-complete"].includes(status.stage)){
     next.currentLordId=null;next.currentLordStartedAt=null;
    }
   }
   updateRivalDemonLordMenuProgress(next);
  };
  const actorCache=await ensureWorldRivalDemonLordActors(state.day||1,targetGlobalTurn);
  const dueRivalDemonLordIds=actorCache.rivalDemonLordIds||getRivalDemonLordDueSubCohort(targetGlobalTurn).ids;
  updateRivalDemonLordMenuProgress({phase:"starting",stage:"context-intelligence",globalTurn:targetGlobalTurn,
   subCohortId:actorCache.subCohortId,processed:0,total:dueRivalDemonLordIds.length});
  await yieldRivalSchedulerToBrowser();
  const intelligenceTargets=buildRivalDemonLordIntelTargets();
  updateRivalDemonLordMenuProgress({phase:"starting",stage:"context-diplomacy",globalTurn:targetGlobalTurn,
   subCohortId:actorCache.subCohortId,processed:dueRivalDemonLordIds.length,total:dueRivalDemonLordIds.length});
  await yieldRivalSchedulerToBrowser();
  updateRivalDemonLordMenuProgress({phase:"starting",stage:"context-war",globalTurn:targetGlobalTurn,
   subCohortId:actorCache.subCohortId,processed:dueRivalDemonLordIds.length,total:dueRivalDemonLordIds.length});
  await yieldRivalSchedulerToBrowser();
  const workerRivalDemonLordIds=[...new Set([
   ...dueRivalDemonLordIds,...(actorCache.pinnedRivalDemonLordIds||[])
  ].map(String))];
  const diplomacyContext=buildRivalDemonLordDiplomacyContext(workerRivalDemonLordIds);
  const warContext=buildRivalDivineWarContext(workerRivalDemonLordIds);
  const result=await runRivalTurnsInBackground({index,targetGlobalTurn,databaseId,seed:state.seed,intelligenceTargets,diplomacyContext,warContext},showProgress,
    onLifecycle=>runRivalTurns({
   engine,simulation,index,targetGlobalTurn,seed:state.seed,onProgress:showProgress,onLifecycle,intelligenceTargets,diplomacyContext,warContext,
   onRecordsSaved:actors=>registerWorldRivalDemonLordActors(actors,Math.ceil(Math.max(1,Number(targetGlobalTurn)||1)/3)),
   io:{loadRecords:ids=>loadDemonLordRecordsByIds(databaseId,ids),saveRecords:records=>saveDemonLordCohort(databaseId,records)}
  }),showLifecycle);
  await pruneRivalDemonLordActorsForTurn(targetGlobalTurn);
  index.processing=false;
  index.lastProcessingError=null;
  const latestProgress=rivalDemonLordMenuProgress||{};
  const completedCycle=Array.isArray(result.cycles)&&result.cycles.length?result.cycles[result.cycles.length-1]:null;
  if(completedCycle){
   const completedSubCohort=String(completedCycle.subCohortId||index.lastProcessedSubCohort||"");
   const completedTotal=Math.max(0,Number(index.subCohortIds?.[completedSubCohort]?.length)||Number(latestProgress.total)||Number(completedCycle.recordCount)||0);
   updateRivalDemonLordMenuProgress({phase:"completed",globalTurn:completedCycle.globalTurn||result.lastProcessedGlobalTurn||targetGlobalTurn,
    subCohortId:completedSubCohort,processed:completedTotal,total:completedTotal});
  }else{
   rivalDemonLordMenuProgress=null;
   renderRivalDemonLordMenuProgress();
  }
  renderGame();
  if($("game")?.classList.contains("active"))drawMap("game");
  if(state.globalTurn>0&&state.globalTurn%7===0)autoSaveGame().catch(error=>console.error("Autosave after rival processing failed:",error));
  return result;
 })().catch(error=>{
  index.processing=false;index.processingFailed=true;index.lastProcessingError=String(error?.message||error);
  updateRivalDemonLordMenuProgress({phase:"failed",error:index.lastProcessingError});
  console.error("Rival Demon Lord cohort processing failed:",error);
  renderGame();
  alert("Rival Demon Lord simulation paused because an action failed: "+String(error?.message||error)+". The world clock and saving are locked so no cohort is silently skipped. Reloading the save will retry unfinished cohort work.");
  throw error;
 }).finally(()=>{rivalDemonLordProcessingPromise=null;});
 return rivalDemonLordProcessingPromise;
}

async function migrateLegacyDemonLordCohortSet(sourceId,targetId,index){
 const db=await openSaveDatabase(),records=[];
 for(const cohortId of ["A","B","C"]){
  const file=await saveDbGet(db,demonLordLegacyCohortKey(sourceId,cohortId));
  if(!file)continue;
  if(file.cohortId!==cohortId||!Array.isArray(file.records))throw new Error("A legacy Demon Lord cohort record is malformed: "+cohortId);
  records.push(...file.records);
 }
 if(records.length!==Number(index?.activeDemonLordCount||0))
  throw new Error("The legacy Demon Lord cohort set is incomplete; expected "+Number(index?.activeDemonLordCount||0)+" Lords and found "+records.length+".");
 await writeDemonLordDatabase(targetId,records);
 return records.length;
}
async function copyDemonLordDatabase(sourceId,targetId,index){
 if(!sourceId||!targetId)throw new Error("Both source and destination Demon Lord database IDs are required.");
 const db=await openSaveDatabase();
 const firstId=["A","B","C"].flatMap(id=>index?.cohortIds?.[id]||[])[0];
 const firstRecord=firstId?await saveDbGet(db,demonLordRecordKey(sourceId,firstId)):null;
 if(!firstRecord){await migrateLegacyDemonLordCohortSet(sourceId,targetId,index);return true;}
 const sourcePrefix="demonlord_record:"+String(sourceId)+":",targetPrefix="demonlord_record:"+String(targetId)+":";
 // Copy 50 at a time, compressing any records that were saved before compression.
 const keys=await new Promise((resolve,reject)=>{
  const request=db.transaction(SAVE_DB_STORE,"readonly").objectStore(SAVE_DB_STORE).getAllKeys(IDBKeyRange.bound(sourcePrefix,sourcePrefix+"\uffff"));
  request.onsuccess=()=>resolve(request.result);
  request.onerror=()=>reject(request.error||new Error("Could not read Demon Lord database records for copying."));
 });
 for(let start=0;start<keys.length;start+=50){
  const batch=keys.slice(start,start+50);
  const values=await Promise.all(batch.map(async key=>window.LordRecords.pack(await saveDbGet(db,key))));
  await new Promise((resolve,reject)=>{
   const tx=db.transaction(SAVE_DB_STORE,"readwrite"),store=tx.objectStore(SAVE_DB_STORE);
   batch.forEach((key,i)=>store.put({id:targetPrefix+String(key).slice(sourcePrefix.length),value:values[i]}));
   tx.oncomplete=resolve;
   tx.onerror=tx.onabort=()=>reject(tx.error||new Error("Could not copy the unified Demon Lord database."));
  });
 }
 return true;
}
// Each load or new game makes a temporary "loaded_" or "runtime_" copy of the Lord database.
// Delete the ones no open tab is using. Saved slots use "save_" and "autosave_" copies, which are kept.
function holdDemonLordDatabase(databaseId){
 navigator.locks?.request("wotf-lords:"+databaseId,{mode:"shared"},()=>new Promise(()=>{}));
}
async function deleteOrphanedDemonLordDatabases(){
 const db=await openSaveDatabase(),root="demonlord_record:";
 const keys=await new Promise((resolve,reject)=>{
  const request=db.transaction(SAVE_DB_STORE,"readonly").objectStore(SAVE_DB_STORE).getAllKeys(IDBKeyRange.bound(root,root+"\uffff"));
  request.onsuccess=()=>resolve(request.result);request.onerror=()=>reject(request.error);
 });
 const held=new Set(((await navigator.locks?.query?.())?.held||[]).map(lock=>lock.name));
 const current=state?.world?.demonLordCohorts?.databaseId;
 const orphans=[...new Set(keys.map(key=>String(key).slice(root.length).split(":")[0]))]
  .filter(id=>/^(loaded|runtime)_/.test(id)&&id!==current&&!held.has("wotf-lords:"+id));
 for(const id of orphans)await deleteDemonLordDatabase(id);
 if(orphans.length)console.info("Removed "+orphans.length+" unused Demon Lord database copies.");
}
async function deleteDemonLordDatabase(databaseId){
 if(!databaseId)return;
 const db=await openSaveDatabase(),prefix="demonlord_record:"+String(databaseId)+":";
 await new Promise((resolve,reject)=>{
  const tx=db.transaction(SAVE_DB_STORE,"readwrite"),store=tx.objectStore(SAVE_DB_STORE);
  const request=store.openCursor(IDBKeyRange.bound(prefix,prefix+"\uffff"));
  request.onsuccess=()=>{const cursor=request.result;if(!cursor)return;cursor.delete();cursor.continue();};
  request.onerror=()=>reject(request.error||new Error("Could not enumerate Demon Lord database records for deletion."));
  tx.oncomplete=()=>resolve(true);
  tx.onerror=()=>reject(tx.error||new Error("Could not delete the unified Demon Lord database."));
  tx.onabort=()=>reject(tx.error||new Error("Unified Demon Lord database deletion was aborted."));
 });
}

async function writeSaveByKey(key,value){
 await ensureSaveStorage();
 if(saveStorageMode==='IndexedDB'){
  try{
   const db=await openSaveDatabase();
   if(window.crypto?.subtle)await window.SaveChunks.write(db,SAVE_DB_STORE,key,value);
   else await saveDbPut(db,key,window.SaveChunks.inflate(value));
   return 'IndexedDB';
  }
  catch(error){saveStorageMode='localStorage';console.warn('Save database write failed; switching to localStorage fallback.',error);}
 }
 localStorage.setItem(key,JSON.stringify(window.SaveChunks.inflate(value)));
 return 'localStorage';
}

const worldImage=new Image();worldImage.crossOrigin='anonymous';worldImage.src='https://cdn.jsdelivr.net/gh/nordbot-ship-it/War-of-the-three-factions-gpt@6118cce9fd0163b81d7760ebf8c07a692555407d/world_map_game.jpg';
const TURN_TIMES=['00:00–08:00','08:00–16:00','16:00–24:00'];
let expeditionEstimateCacheKey='',expeditionEstimateCache=null;
let demonLordCohortInitializationPromise=null;
let rivalDemonLordProcessingPromise=null,rivalDemonLordMenuProgress=null,rivalDemonLordMenuRefreshTimer=null;
let dungeonMasterReviewPromise=null;
let state=null,pendingStart=null,selectedTileId=null,dungeonFrameReady=false,dungeonInitializedForFrame=false,dungeonInitSentFor=null,pendingDungeonTurn=false,pendingSaveSlot=null,tiles=[],tileById=new Map(),mapViews={setup:{scale:1,ox:0,oy:0},game:{scale:1,ox:0,oy:0}},mapCanvases={},gameMapMode='default';
let pendingPlayerProfile=null;
const TERRAIN_TYPES={
 plains:{id:'plains',name:'Plains',class:'land',description:'Open, mostly level grassland with few natural obstacles.'},
 forest:{id:'forest',name:'Forest',class:'land',description:'Wooded terrain with dense tree cover.'},
 riverland:{id:'riverland',name:'Riverland',class:'land',description:'Land shaped by a major river system, with waterways and fertile banks.'},
 desert:{id:'desert',name:'Desert',class:'land',description:'Dry, arid terrain with sparse vegetation.'},
 mountains:{id:'mountains',name:'Mountains',class:'land',description:'High, steep, rugged terrain with major elevation changes.'},
 hills:{id:'hills',name:'Hills',class:'land',description:'Rolling elevated terrain between plains and mountains.'},
 coastland:{id:'coastland',name:'Coastland',class:'land',description:'Land bordering a sea or ocean, including beaches and coastal lowlands.'},
 volcano:{id:'volcano',name:'Volcano',class:'land',description:'Volcanic terrain with lava fields, ash, and unstable ground.'},
 arcane_rift:{id:'arcane_rift',name:'Arcane Rift',class:'land',description:'A region altered by concentrated or unstable magical energy.'},
 tundra:{id:'tundra',name:'Tundra',class:'land',description:'Cold, largely treeless terrain with frozen ground.'},
 lakeland:{id:'lakeland',name:'Lakeland',class:'land',description:'Land dominated by lakes, wetlands, and connected waterways.'},
 mesa:{id:'mesa',name:'Mesa',class:'land',description:'Desert mountains: elevated plateaus, steep escarpments, and arid rock formations.'},
 ocean:{id:'ocean',name:'Ocean',class:'water',description:'Open saltwater; distinct from coastal land and inland lakes.'}
};
const WORLD_TILE_SET_TYPES=Object.freeze({
 road:Object.freeze({id:'road',name:'Road'}),
 village:Object.freeze({id:'village',name:'Village'}),
 town:Object.freeze({id:'town',name:'Town'}),
 city:Object.freeze({id:'city',name:'City'}),
 port:Object.freeze({id:'port',name:'Port'}),
 fort:Object.freeze({id:'fort',name:'Fort'}),
 castle:Object.freeze({id:'castle',name:'Castle'}),
 watch_tower:Object.freeze({id:'watch_tower',name:'Watch Tower'})
});
const WORLD_TILE_SET_IDS=Object.keys(WORLD_TILE_SET_TYPES);
const WORLD_TILE_SET_SPAWN_CHANCE=.06;
const WORLD_POPULATION_TOTAL=25000000;
const WORLD_POPULATION_BY_FACTION=Object.freeze({demonLord:5000,order:20000000,neutral:4995000});
const WORLD_POPULATION_WEIGHTS=Object.freeze({city:7,port:6,town:5,castle:4,village:3,fort:2,watch_tower:1,road:0});
function allocateWeightedPopulation(entries,total,output){
 const weightTotal=entries.reduce((sum,tile)=>sum+(WORLD_POPULATION_WEIGHTS[tile.type]||0),0);
 if(!entries.length||weightTotal<=0)throw new Error('Population cannot be assigned: no eligible structured territories for this faction.');
 const fractions=[];let assigned=0;
 for(const tile of entries){
  const exact=total*WORLD_POPULATION_WEIGHTS[tile.type]/weightTotal;
  const base=Math.floor(exact);
  output[tile.id]=base;assigned+=base;
  fractions.push({id:tile.id,remainder:exact-base});
 }
 fractions.sort((a,b)=>b.remainder-a.remainder||a.id.localeCompare(b.id));
 for(let i=0;i<total-assigned;i++)output[fractions[i].id]++;
}
function assignWorldPopulation(world){
 const populationByTile={},demonLordAssignments=[];
 const byFaction={demonLord:0,order:0,neutral:0};
 const byType={city:0,port:0,town:0,castle:0,village:0,fort:0,watch_tower:0,road:0};
 const demonTerritories=tiles.filter(tile=>['you','chaos'].includes(world.owners[tile.id])).sort((a,b)=>a.id.localeCompare(b.id));
 if(demonTerritories.length!==WORLD_POPULATION_BY_FACTION.demonLord)throw new Error('Population allocation expected exactly 5,000 Demon Lord territories, found '+demonTerritories.length+'.');
 // Demon Lords live on their own territories: exactly one population per tile.
 // These tiles are excluded from both Order and Neutral settlement allocation.
 for(const tile of demonTerritories){
  populationByTile[tile.id]=1;
  demonLordAssignments.push(tile.id);
  const type=world.tileSets[tile.id];
  if(Object.prototype.hasOwnProperty.call(byType,type))byType[type]++;
 }
 byFaction.demonLord=demonLordAssignments.length;
 // Both civilian populations are assigned in this same post-generation pass.
 for(const faction of ['order','neutral']){
  const eligible=tiles.filter(tile=>{
   const type=world.tileSets[tile.id];
   if(!type||type==='road'||!Object.prototype.hasOwnProperty.call(WORLD_POPULATION_WEIGHTS,type))return false;
   const owner=world.owners[tile.id]||'neutral';
   return owner===faction;
  }).map(tile=>({id:tile.id,type:world.tileSets[tile.id]}));
  allocateWeightedPopulation(eligible,WORLD_POPULATION_BY_FACTION[faction],populationByTile);
  byFaction[faction]=WORLD_POPULATION_BY_FACTION[faction];
  for(const tile of eligible)byType[tile.type]+=populationByTile[tile.id]||0;
 }
 const total=byFaction.demonLord+byFaction.order+byFaction.neutral;
 const tilePopulationTotal=Object.values(populationByTile).reduce((sum,pop)=>sum+pop,0);
 if(total!==WORLD_POPULATION_TOTAL||tilePopulationTotal!==WORLD_POPULATION_TOTAL)throw new Error('World population total mismatch: faction total '+total+', tile total '+tilePopulationTotal+'.');
 return {version:2,total,byFaction,byType,populationByTile,demonLordAssignments,weights:{...WORLD_POPULATION_WEIGHTS}};
}
const COUNTRY_STRUCTURE_FIELDS=Object.freeze({city:'cities',port:'ports',town:'towns',village:'villages',castle:'castles',fort:'forts',watch_tower:'watchTowers'});
function assignCountryStatistics(world){
 const atlas=world?.countries,population=world?.population;
 if(!atlas?.territoryCountry||!Array.isArray(atlas.countries)||!population?.populationByTile)throw new Error('Country statistics require generated country borders and assigned world population.');
 const byId=new Map();
 for(const country of atlas.countries){
  country.population={order:0,neutral:0,chaos:0,total:0,adventurers:0};
  country.structures={cities:0,ports:0,towns:0,villages:0,castles:0,forts:0,watchTowers:0};
  byId.set(country.id,country);
 }
 let assignedTerritories=0;
 for(const tile of tiles){
  const country=byId.get(atlas.territoryCountry[tile.id]);
  if(!country)continue;
  assignedTerritories++;
  const owner=world.owners?.[tile.id]||(tile.id===state?.startTerritoryId?'you':'neutral');
  const faction=owner==='you'||owner==='chaos'?'chaos':owner==='order'?'order':'neutral';
  country.population[faction]+=Math.max(0,Math.floor(Number(population.populationByTile[tile.id])||0));
  const field=COUNTRY_STRUCTURE_FIELDS[world.tileSets?.[tile.id]];
  if(field)country.structures[field]++;
 }
 if(assignedTerritories!==tiles.length)throw new Error('Country population assignment covered '+assignedTerritories+' of '+tiles.length+' territories.');
 let assignedPopulation=0;
 const factionTotals={order:0,neutral:0,demonLord:0};
 for(const country of atlas.countries){
  const p=country.population;
  p.total=p.order+p.neutral+p.chaos;
  p.adventurers=p.order+p.neutral;
  assignedPopulation+=p.total;
  factionTotals.order+=p.order;factionTotals.neutral+=p.neutral;factionTotals.demonLord+=p.chaos;
 }
 if(assignedPopulation!==Number(population.total))throw new Error('Country population totals do not match world population ('+assignedPopulation+'/'+population.total+').');
 population.byFaction={...population.byFaction,...factionTotals};
 if(window.GameCountryNaming)window.GameCountryNaming.assignPoliticalTitles(atlas.countries,population.total,tiles.length);
 for(const country of atlas.countries)assignCountrySettlementNames(country,world,state?.seed||1);
 atlas.statisticsVersion=2;
 return atlas;
}
function worldTileDistance(startId,targetIds,maxDistance=Infinity){
 const targets=targetIds instanceof Set?targetIds:new Set(targetIds);
 const queue=[startId],dist=new Map([[startId,0]]);
 for(let head=0;head<queue.length;head++){
  const id=queue[head],d=dist.get(id);
  if(targets.has(id))return d;
  if(d>=maxDistance)continue;
  const tile=tileById.get(id);
  for(const next of tile?.neighbors||[])if(!dist.has(next)){dist.set(next,d+1);queue.push(next)}
 }
 return Infinity;
}
function worldTileDistances(targetIds,maxDistance=Infinity){
 const queue=[],dist=new Map();
 for(const id of targetIds)if(!dist.has(id)){dist.set(id,0);queue.push(id)}
 for(let head=0;head<queue.length;head++){
  const id=queue[head],d=dist.get(id);
  if(d>=maxDistance)continue;
  for(const next of tileById.get(id)?.neighbors||[])if(!dist.has(next)){dist.set(next,d+1);queue.push(next)}
 }
 return dist;
}
function extendWorldTileDistances(dist,sourceId,maxDistance=Infinity){
 const queue=[sourceId],seen=new Set([sourceId]);
 if((dist.get(sourceId)??Infinity)>0)dist.set(sourceId,0);
 for(let head=0;head<queue.length;head++){
  const id=queue[head],d=dist.get(id);
  if(d>=maxDistance)continue;
  for(const next of tileById.get(id)?.neighbors||[]){
   if(seen.has(next))continue;
   const nextDistance=d+1;
   if(nextDistance>maxDistance||(dist.get(next)??Infinity)<=nextDistance)continue;
   dist.set(next,nextDistance);seen.add(next);queue.push(next);
  }
 }
}
function generateWorldTileSets(seed){
 const assigned={},cityIds=[],portIds=[],castleIds=[],fortIds=[];
 const cityTerrain=new Set(['forest','desert','plains','riverland']);
 const townTerrain=new Set([...cityTerrain,'lakeland']);
 const villageTerrain=new Set([...townTerrain,'mesa','mountains']);
 const candidates=tiles.map((tile,index)=>({tile,index,roll:hash((seed||1)+7919,index+104729),pick:hash((seed||1)+15485863,index+32452843)}))
  .filter(x=>x.roll<WORLD_TILE_SET_SPAWN_CHANCE)
  .sort((a,b)=>a.pick-b.pick);
 const eligible=(tile,type)=>type==='port'?['coastland','riverland','lakeland'].includes(tile.terrain):type==='city'?cityTerrain.has(tile.terrain):type==='town'?townTerrain.has(tile.terrain):type==='village'?villageTerrain.has(tile.terrain):type==='watch_tower';
 // Settlement centers grow into irregular, radial clusters. Directions are
 // based on the eight compass sectors around each center; each spoke has its
 // own independently seeded reach, so clusters are deliberately asymmetric.
 const directionCount=8;
 const directionAngle=(tile,center)=>Math.atan2(-(tile.cy-center.cy),tile.cx-center.cx);
 const directionSector=(tile,center)=>{
  const angle=(directionAngle(tile,center)+Math.PI*2)%(Math.PI*2);
  return Math.round(angle/(Math.PI*2/directionCount))%directionCount;
 };
 const seeded=(salt,index)=>hash((seed||1)+salt,index+271828);
 function weightedReach(roll,weights){
  let total=weights.reduce((a,b)=>a+b,0),v=roll*total;
  for(let i=0;i<weights.length;i++){v-=weights[i];if(v<0)return i}
  return weights.length-1;
 }
 function growSettlementCluster(center,type,item){
  const terrain=type==='city'?cityTerrain:type==='town'?townTerrain:villageTerrain;
  const weights=type==='city'?[0,34,34,20,12]:type==='town'?[48,38,10,4]:[88,12];
  const reaches=Array.from({length:directionCount},(_,d)=>weightedReach(seeded(81001+item.index*13,d),weights));
  if(type==='city')reaches[weightedReach(seeded(82003,item.index),Array(8).fill(1))]=Math.max(3,reaches[weightedReach(seeded(82003,item.index),Array(8).fill(1))]);
  if(type==='town'&&!reaches.some(n=>n>=1))reaches[weightedReach(seeded(82007,item.index),Array(8).fill(1))]=1;
  if(type==='village'&&seeded(82009,item.index)<.12)reaches[weightedReach(seeded(82011,item.index),Array(8).fill(1))]=1;
  const centerId=center.id;
  if(assigned[centerId]||!terrain.has(center.terrain))return;
  assigned[centerId]=type;
  const spokes=Array.from({length:directionCount},()=>({id:centerId,used:new Set([centerId])}));
  for(let step=1;step<=(type==='city'?4:type==='town'?3:1);step++){
   for(let d=0;d<directionCount;d++){
    if(reaches[d]<step)continue;
    const spoke=spokes[d],current=tileById.get(spoke.id);
    const options=(current?.neighbors||[]).map(id=>tileById.get(id)).filter(t=>t&&!spoke.used.has(t.id)&&!assigned[t.id]&&terrain.has(t.terrain));
    options.sort((a,b)=>{
     const da=directionAngle(a,center),db=directionAngle(b,center);
     const target=d*Math.PI*2/directionCount;
     const diff=x=>Math.abs(Math.atan2(Math.sin(x-target),Math.cos(x-target)));
     return diff(da)-diff(db)||seeded(83000+item.index*17,a.id)-seeded(83000+item.index*17,b.id);
    });
    const next=options[0];
    if(!next)continue;
    assigned[next.id]=type;spoke.id=next.id;spoke.used.add(next.id);
   }
  }
 }
 for(const item of candidates){
  const {tile}=item;
  // Keep major settlements rare: city and town centers are deliberately much less common than villages.
  // These thresholds are applied only to settlement/feature centers; castle and fort placement
  // still use their own later spacing and proximity rules.
  const type=item.pick<.015?'city':item.pick<.06?'town':item.pick<.40?'village':item.pick<.55?'port':item.pick<.70?'watch_tower':'road';
  if(type==='road'||type==='castle'||type==='fort')continue;
  if(!eligible(tile,type)||assigned[tile.id])continue;
  if(type==='city'||type==='town'||type==='village'){
   growSettlementCluster(tile,type,item);
   if(type==='city'&&assigned[tile.id]==='city')cityIds.push(tile.id);
   continue;
  }
  if(type==='port'&&worldTileDistance(tile.id,new Set(portIds),20)<=20)continue;
  assigned[tile.id]=type;
  if(type==='port')portIds.push(tile.id);
 }
 // Include every city tile in the city network, not only cluster centers.
 cityIds.length=0;
 for(const tile of tiles)if(assigned[tile.id]==='city')cityIds.push(tile.id);
 // Castles require a city or port within 15 tiles and stay at least 15 tiles apart.
 const cityDistances=worldTileDistances([...cityIds,...portIds],15);
 let castleDistances=worldTileDistances([],15);
 for(const item of candidates){
  const id=item.tile.id;
  if(assigned[id]||!villageTerrain.has(item.tile.terrain))continue;
  if(hash((seed||1)+49999,item.index+97)>.22)continue;
  if((cityDistances.get(id)??Infinity)>15||(castleDistances.get(id)??Infinity)<=15)continue;
  assigned[id]='castle';castleIds.push(id);extendWorldTileDistances(castleDistances,id,15);
 }
 // Forts must be near a settlement (including ports), and at least 10 tiles from castles and other forts.
 const settlementIds=tiles.filter(t=>['city','town','village','port'].includes(assigned[t.id])).map(t=>t.id);
 const settlementDistances=worldTileDistances(settlementIds,10);
 const castleExclusionDistances=worldTileDistances(castleIds,10);
 let fortDistances=worldTileDistances([],10);
 for(const item of candidates){
  const id=item.tile.id;
  if(assigned[id]||!villageTerrain.has(item.tile.terrain))continue;
  if(hash((seed||1)+70001,item.index+193)>.24)continue;
  if((settlementDistances.get(id)??Infinity)>10)continue;
  if((castleExclusionDistances.get(id)??Infinity)<=10||(fortDistances.get(id)??Infinity)<=10)continue;
  assigned[id]='fort';fortIds.push(id);extendWorldTileDistances(fortDistances,id,10);
 }
 // Build a separate connected road network on each contiguous landmass.
 // Every city is connected to the local city network; every castle joins it too.
 const routeTypes=new Set(['road','city','port','castle']);
 const routeNeighborCount=id=>(tileById.get(id)?.neighbors||[]).reduce((n,next)=>n+(routeTypes.has(assigned[next])?1:0),0);
 const components=[],componentSeen=new Set();
 for(const tile of tiles){
  if(componentSeen.has(tile.id))continue;
  const component=[],queue=[tile.id];componentSeen.add(tile.id);
  for(let head=0;head<queue.length;head++){
   const id=queue[head];component.push(id);
   for(const next of tileById.get(id)?.neighbors||[])if(!componentSeen.has(next)){componentSeen.add(next);queue.push(next)}
  }
  components.push(component);
 }
 function findRoadPath(targetId,connected){
  const blocked=new Set();
  for(let attempt=0;attempt<8;attempt++){
   const queue=[],previous=new Map(),seen=new Set();
   for(const id of connected){queue.push(id);seen.add(id);previous.set(id,null)}
   let found=null;
   for(let head=0;head<queue.length&&!found;head++){
    const id=queue[head];
    if(id===targetId){found=id;break}
    for(const next of tileById.get(id)?.neighbors||[]){
     if(seen.has(next)||blocked.has(next))continue;
     if(next===targetId&&!['city','port','castle'].includes(assigned[next]))continue;
     if(next!==targetId&&['city','port','castle'].includes(assigned[next])){
      seen.add(next);previous.set(next,id);queue.push(next);continue;
     }
     const adjacent=tileById.get(next)?.neighbors||[];
     const fixedDegree=adjacent.reduce((n,adj)=>n+(routeTypes.has(assigned[adj])?1:0),0);
     if(fixedDegree>2)continue;
     if(adjacent.some(adj=>assigned[adj]==='road'&&routeNeighborCount(adj)>=2))continue;
     seen.add(next);previous.set(next,id);queue.push(next);
    }
   }
   if(!found)return null;
   const path=[];for(let id=found;id!==null;id=previous.get(id))path.push(id);
   path.reverse();
   const additions=new Set(path.filter(id=>!['city','port','castle'].includes(assigned[id])));
   let invalid=null;
   for(const id of additions){
    const degree=(tileById.get(id)?.neighbors||[]).reduce((n,adj)=>n+(routeTypes.has(assigned[adj])||additions.has(adj)?1:0),0);
    if(degree>2){invalid=id;break}
    for(const adj of tileById.get(id)?.neighbors||[])if(assigned[adj]==='road'){
     const after=routeNeighborCount(adj)+1;
     if(after>2){invalid=id;break}
    }
    if(invalid)break;
   }
   if(!invalid)return path;
   blocked.add(invalid);
  }
  return null;
 }
 for(const component of components){
  const componentSet=new Set(component);
  const localCities=[...cityIds,...portIds].filter(id=>componentSet.has(id));
  const localCastles=castleIds.filter(id=>componentSet.has(id));
  const terminals=[...localCities,...localCastles];
  if(!terminals.length)continue;
  const connected=new Set([localCities[0]||localCastles[0]]);
  for(const target of terminals){
   if(connected.has(target))continue;
   const path=findRoadPath(target,connected);
   if(!path)continue;
   for(const id of path){if(!['city','port','castle'].includes(assigned[id]))assigned[id]='road';connected.add(id)}
  }
 }
 // If a settlement cannot be reached without creating a road junction above
 // degree two, relocate it to a legal tile directly beside its connected network.
 for(const component of components){
  const componentSet=new Set(component);
  const localCities=[...cityIds,...portIds].filter(id=>componentSet.has(id));
  if(!localCities.length)continue;
  const reachable=new Set([localCities[0]]),queue=[localCities[0]];
  for(let head=0;head<queue.length;head++)for(const next of tileById.get(queue[head])?.neighbors||[]){
   if(routeTypes.has(assigned[next])&&!reachable.has(next)){reachable.add(next);queue.push(next)}
  }
  const canAttach=id=>{
   const adjacent=tileById.get(id)?.neighbors||[];
   if(!adjacent.some(next=>reachable.has(next)))return false;
   return adjacent.every(next=>assigned[next]!=='road'||routeNeighborCount(next)<2);
  };
  for(const oldId of [...localCities]){
   if(reachable.has(oldId))continue;
   const oldType=assigned[oldId],isPort=oldType==='port';
   const allowedTerrain=isPort?new Set(['coastland','riverland','lakeland']):cityTerrain;
   const otherPortDistances=isPort?worldTileDistances(portIds.filter(id=>id!==oldId),20):null;
   const options=component.filter(id=>id!==oldId&&!routeTypes.has(assigned[id])&&allowedTerrain.has(tileById.get(id).terrain)&&(!isPort||(otherPortDistances.get(id)??Infinity)>20)&&canAttach(id));
   options.sort((a,b)=>Number(!!assigned[a])-Number(!!assigned[b])||hash((seed||1)+99173,tileById.get(a).cx|0)-hash((seed||1)+99173,tileById.get(b).cx|0));
   const next=options[0];if(!next)continue;
   delete assigned[oldId];assigned[next]=oldType;
   const ids=isPort?portIds:cityIds;ids[ids.indexOf(oldId)]=next;reachable.add(next);
  }
  const localCityDistances=worldTileDistances([...cityIds,...portIds].filter(city=>componentSet.has(city)),15);
  const localCastles=castleIds.filter(id=>componentSet.has(id));
  for(const oldId of [...localCastles]){
   const tooFarFromCity=(localCityDistances.get(oldId)??Infinity)>15;
   if(reachable.has(oldId)&&!tooFarFromCity)continue;
   const currentCastleSpacing=new Map();
   for(const castleId of castleIds)if(castleId!==oldId)extendWorldTileDistances(currentCastleSpacing,castleId,15);
   let next=null,bestScore=Infinity;
   for(const candidateId of component){
    if(candidateId===oldId||routeTypes.has(assigned[candidateId]))continue;
    const candidate=tileById.get(candidateId);
    if(!villageTerrain.has(candidate.terrain)||(localCityDistances.get(candidateId)??Infinity)>15||(currentCastleSpacing.get(candidateId)??Infinity)<=15||!canAttach(candidateId))continue;
    const score=hash((seed||1)+199999,candidate.cy|0);
    if(score<bestScore){bestScore=score;next=candidateId}
   }
   if(!next)continue;
   if(assigned[next]==='fort')fortIds.splice(fortIds.indexOf(next),1);
   delete assigned[oldId];assigned[next]='castle';castleIds[castleIds.indexOf(oldId)]=next;reachable.add(next);
  }
 }
 // A city that gains a castle cannot also retain a nearby fort.
 const finalCastleDistances=worldTileDistances(castleIds,10);
 const finalSettlements=tiles.filter(tile=>['city','town','village','port'].includes(assigned[tile.id])).map(tile=>tile.id);
 const finalSettlementDistances=worldTileDistances(finalSettlements,10);
 let finalFortDistances=new Map(),retainedFortIds=[];
 for(const fortId of [...fortIds]){
  if(assigned[fortId]!=='fort')continue;
  const hasSettlement=(finalSettlementDistances.get(fortId)??Infinity)<=10;
  const conflicts=(finalCastleDistances.get(fortId)??Infinity)<=10||(finalFortDistances.get(fortId)??Infinity)<=10;
  if(hasSettlement&&!conflicts){retainedFortIds.push(fortId);extendWorldTileDistances(finalFortDistances,fortId,10);continue}
  let next=null,bestScore=Infinity;
  for(const tile of tiles){
   if(tile.id===fortId||assigned[tile.id]||!villageTerrain.has(tile.terrain))continue;
   if((finalSettlementDistances.get(tile.id)??Infinity)>10||(finalCastleDistances.get(tile.id)??Infinity)<=10||(finalFortDistances.get(tile.id)??Infinity)<=10)continue;
   const score=hash((seed||1)+299993,tile.cx|0);
   if(score<bestScore){bestScore=score;next=tile}
  }
  delete assigned[fortId];
  if(next){assigned[next.id]='fort';retainedFortIds.push(next.id);extendWorldTileDistances(finalFortDistances,next.id,10)}
 }
 fortIds.length=0;fortIds.push(...retainedFortIds);
 // Remove any leftover road fragments from a settlement relocation; every
 // retained road must belong to a network reachable from a city.
 const cityReachable=new Set([...cityIds,...portIds]),cityQueue=[...cityIds,...portIds];
 for(let head=0;head<cityQueue.length;head++)for(const next of tileById.get(cityQueue[head])?.neighbors||[]){
  if(routeTypes.has(assigned[next])&&!cityReachable.has(next)){cityReachable.add(next);cityQueue.push(next)}
 }
 for(const id of Object.keys(assigned))if(assigned[id]==='road'&&!cityReachable.has(id))delete assigned[id];
 return assigned;
}

function assignCountryNames(countries,seed){
 const data=window.GameCountryNameData;
 if(!data)throw new Error('Country name data has not finished loading.');
 const origins=Object.keys(data).sort(),usedByOrigin=new Map(),orderedByOrigin=new Map();
 const displayOrigin=value=>origins.find(origin=>origin.toLowerCase()===String(value||'').trim().toLowerCase())||null;
 const requiredOrigins=['Russian','Japanese','Korean','Italian','Old English'].filter(origin=>
  !!displayOrigin(origin)&&(data[displayOrigin(origin)]?.country||[]).length>0
 );
 const protectedIndexes=new Set();
 for(let index=0;index<countries.length;index++){
  if(requiredOrigins.includes(displayOrigin(countries[index].origin)))protectedIndexes.add(index);
 }
 const forcedOriginByIndex=new Map();
 requiredOrigins.forEach((requiredOrigin,originIndex)=>{
  if(countries.some(country=>displayOrigin(country.origin)===requiredOrigin))return;
  const candidates=countries.map((country,index)=>index).filter(index=>!protectedIndexes.has(index)&&!forcedOriginByIndex.has(index));
  if(!candidates.length)return;
  const pick=Math.floor(hash((seed||1)+61002+originIndex*97,countries.length)*candidates.length)%candidates.length;
  const chosen=candidates[pick];
  forcedOriginByIndex.set(chosen,requiredOrigin);
  protectedIndexes.add(chosen);
 });
 for(let index=0;index<countries.length;index++){
  const country=countries[index];
  const existingOrigin=displayOrigin(country.origin);
  const origin=forcedOriginByIndex.get(index)||existingOrigin||origins[Math.floor(hash((seed||1)+61001,index+1)*origins.length)%origins.length];
  const pool=data[origin]?.country||[];
  if(!pool.length)throw new Error('No fantasy country names are available for '+origin+'.');
  if(!orderedByOrigin.has(origin))orderedByOrigin.set(origin,window.GameCountryNaming.selectNames(pool,pool.length,String(seed||1)+'|'+origin+'|countries'));
  const ordered=orderedByOrigin.get(origin),used=usedByOrigin.get(origin)||0,base=ordered[used%ordered.length];
  country.origin=origin;
  country.name=used<ordered.length?base:base+' '+(Math.floor(used/ordered.length)+1);
  country.nameParts=[country.name];
  country.nameVersion=2;
  usedByOrigin.set(origin,used+1);
 }
}
function assignCountrySettlementNames(country,world,seed){
 const pools=window.GameCountryNameData?.[country.origin];if(!pools)return;
 const groups={cities:[],ports:[],towns:[],villages:[],castles:[]};
 for(const id of country.territoryIds||[]){
  const type=world.tileSets?.[id];
  if(type==='city')groups.cities.push(id);
  else if(type==='port')groups.ports.push(id);
  else if(type==='town')groups.towns.push(id);
  else if(type==='village')groups.villages.push(id);
  else if(type==='castle')groups.castles.push(id);
 }
 const namesByTerritory={},settlementNames={cities:[],ports:[],towns:[],villages:[],castles:[]};
 const configs=[['cities','city'],['ports','city'],['towns','town'],['villages','town'],['castles','castle']];
 for(const [group,poolKey] of configs){
  const ids=groups[group].sort((a,b)=>String(a).localeCompare(String(b))),pool=pools[poolKey]||[];
  if(!pool.length)continue;
  const selected=window.GameCountryNaming.selectNames(pool,Math.min(pool.length,ids.length),String(seed||1)+'|'+country.id+'|'+group);
  for(let index=0;index<ids.length;index++){
   const name=selected[index]||pool[index%pool.length]+' '+(Math.floor(index/pool.length)+1);
   namesByTerritory[ids[index]]=name;settlementNames[group].push(name);
  }
 }
 country.settlementNames=settlementNames;
 country.settlementNamesByTerritory=namesByTerritory;
 country.capitalName=namesByTerritory[country.capitalId]||settlementNames.cities[0]||'—';
 country.settlementNameVersion=1;
}
async function loadCountryNameData(){
 const response=await fetch('data/character_names.json',{cache:'no-cache'});
 if(!response.ok)throw new Error('Country name manifest request failed ('+response.status+').');
 const manifest=await response.json();
 const entries=await Promise.all(Object.entries(manifest.shards||{}).map(async([origin,path])=>{
  const shardResponse=await fetch(path,{cache:'no-cache'});
  if(!shardResponse.ok)throw new Error('Country name data failed to load for '+origin+'.');
  const shard=await shardResponse.json();
  const names=type=>[...new Set((shard.entries||[]).filter(entry=>entry.type===type&&entry.origin===origin&&typeof entry.name==='string'&&entry.name.trim()).map(entry=>entry.name.trim()))];
  return [origin,{country:names('country_name'),city:names('city_name'),town:names('town_name'),castle:names('castle_name')}];
 }));
 const data=Object.fromEntries(entries);
 if(!Object.values(data).some(pools=>pools.country.length&&pools.city.length&&pools.town.length&&pools.castle.length))throw new Error('The fantasy country and settlement name pools did not load.');
 window.GameCountryNameData=data;
 return data;
}
function generateCountries(seed,tileSets){
 const cityTerrain=new Set(['forest','desert','plains','riverland']);
 let cityIds=tiles.filter(t=>tileSets[t.id]==='city').map(t=>t.id);
 // Guarantee enough city anchors for the requested country range without
 // replacing existing settlements or features.
 if(cityIds.length<15){
  const extra=tiles.filter(t=>!tileSets[t.id]&&cityTerrain.has(t.terrain)&&!cityIds.includes(t.id))
   .sort((a,b)=>hash((seed||1)+404009,Number(a.id.slice(3)))-hash((seed||1)+404009,Number(b.id.slice(3))));
  for(const t of extra){if(cityIds.length>=15)break;tileSets[t.id]='city';cityIds.push(t.id)}
 }
 if(cityIds.length<10)throw new Error('Country generation needs at least 10 city territories.');
 const rand=hash((seed||1)+91009,773);
 const countryCount=10+Math.floor(rand*6);
 const countries=Array.from({length:countryCount},(_,i)=>({id:'country-'+(i+1),name:'Country '+(i+1),territoryIds:[],cityIds:[],capitalId:null}));
 const cityTiles=cityIds.map(id=>tileById.get(id)).filter(Boolean);
 // Select geographically varied city anchors, with seeded variation so
 // countries do not form a regular grid or evenly sized bands.
 const chosen=[];
 const first= Math.floor(hash((seed||1)+91013,19)*cityTiles.length);
 chosen.push(cityTiles[first]);
 while(chosen.length<countryCount){
  let best=null,bestScore=-Infinity;
  for(const tile of cityTiles){
   if(chosen.some(x=>x.id===tile.id))continue;
   const nearest=Math.min(...chosen.map(x=>Math.hypot(tile.cx-x.cx,tile.cy-x.cy)));
   const jitter=.72+hash((seed||1)+91019,Number(tile.id.slice(3)))*.56;
   const score=nearest*jitter;
   if(score>bestScore){bestScore=score;best=tile}
  }
  if(!best)break;
  chosen.push(best);
 }
 for(let i=0;i<countries.length;i++){
  const city=chosen[i];
  countries[i].capitalId=city.id;
  countries[i].cityIds.push(city.id);
 }
 // Place up to two additional cities in each country, preferring nearby cities.
 const remaining=cityTiles.filter(t=>!chosen.some(c=>c.id===t.id));
 for(const tile of remaining){
  let best=null,bestDistance=Infinity;
  for(const country of countries){
   if(country.cityIds.length>=3)continue;
   const anchor=tileById.get(country.capitalId);
   const d=Math.hypot(tile.cx-anchor.cx,tile.cy-anchor.cy);
   if(d<bestDistance){bestDistance=d;best=country}
  }
  if(best)best.cityIds.push(tile.id);
 }
 const owner=new Map(),distance=new Map(),heap=[];
 const preferredBorderTerrain=new Set(['mountains','riverland','lakeland','mesa']);
 const push=(node)=>{heap.push(node);let i=heap.length-1;while(i){const p=(i-1)>>1;if(heap[p].cost<=node.cost)break;heap[i]=heap[p];i=p}heap[i]=node};
 const pop=()=>{const top=heap[0],last=heap.pop();if(heap.length){let i=0;while(true){let l=i*2+1,r=i*2+2,b=i;if(l<heap.length&&heap[l].cost<heap[b].cost)b=l;if(r<heap.length&&heap[r].cost<heap[b].cost)b=r;if(b===i)break;heap[i]=heap[b];i=b}heap[i]=last}return top};
 for(const country of countries){
  for(const id of country.cityIds){
   distance.set(id,0);owner.set(id,country.id);push({id,cost:0,countryId:country.id});
  }
 }
 // The atlas includes disconnected components (for example, detached islands
 // and separated landmasses). Any component without a city anchor must receive
 // its own seed, assigned to the country whose capital is geographically closest.
 // Expansion within that component still follows the actual territory neighbors.
 const visitedComponents=new Set();
 for(const startTile of tiles){
  if(visitedComponents.has(startTile.id))continue;
  const component=[],queue=[startTile.id];visitedComponents.add(startTile.id);
  let hasSeed=false;
  for(let qi=0;qi<queue.length;qi++){
   const id=queue[qi],tile=tileById.get(id);component.push(tile);
   if(owner.has(id))hasSeed=true;
   for(const nextId of tile?.neighbors||[]){
    if(tileById.has(nextId)&&!visitedComponents.has(nextId)){
     visitedComponents.add(nextId);queue.push(nextId);
    }
   }
  }
  if(!hasSeed){
   let seedTile=null,seedCountry=null,bestDistance=Infinity;
   for(const tile of component)for(const country of countries){
    const capital=tileById.get(country.capitalId);
    const dx=tile.cx-capital.cx,dy=tile.cy-capital.cy,d=dx*dx+dy*dy;
    if(d<bestDistance){bestDistance=d;seedTile=tile;seedCountry=country}
   }
   if(seedTile){
    owner.set(seedTile.id,seedCountry.id);distance.set(seedTile.id,0);
    push({id:seedTile.id,cost:0,countryId:seedCountry.id});
   }
  }
 }
 // Every territory remains reachable. Preferred natural-border terrain has
 // the lowest traversal cost; disfavored terrain is more expensive, never blocked.
 // This avoids disconnected leftovers being assigned by straight-line distance.
 while(heap.length){
  const current=pop();
  if(current.cost!==distance.get(current.id)||owner.get(current.id)!==current.countryId)continue;
  const tile=tileById.get(current.id);
  for(const nextId of tile?.neighbors||[]){
   const next=tileById.get(nextId);if(!next)continue;
   const terrainCost=preferredBorderTerrain.has(next.terrain)?1:3.4;
   const variation=.88+hash((seed||1)+92003,Number(next.id.slice(3)))*.24;
   const nextCost=current.cost+terrainCost*variation;
   if(nextCost<(distance.get(nextId)??Infinity)){
    distance.set(nextId,nextCost);owner.set(nextId,current.countryId);push({id:nextId,cost:nextCost,countryId:current.countryId});
   }
  }
 }
 // Add a small, strictly capped second pass for the four major land regions.
 // The original 10–15 country pass remains unchanged; up to five extra countries
 // are reserved for splitting the Heartlands, Verdant Isles, Astral Marches,
 // and Frostcrown rather than expanding elsewhere.
 const splitTargets=[
  // Reserve Astral's split first so the other regions cannot consume its slot.
  {name:'The Astral Marches',kind:'astral',minimum:2},
  {name:'The Heartlands',kind:'central',minimum:3},
  {name:'The Verdant Isles',kind:'tropical',minimum:2},
  {name:'The Frostcrown',kind:'snow',minimum:2}
 ];
 let extraCountryCount=0;
 for(const target of splitTargets){
  // Match the explicit region label as well as its internal kind. This avoids
  // silently skipping a region if its display name and kind metadata diverge.
  const regionTiles=tiles.filter(t=>t.region===target.name||t.regionKind===target.kind);
  if(regionTiles.length<2)continue;
  const regionIds=new Set(regionTiles.map(t=>t.id));
  const presentIds=[...new Set(regionTiles.map(t=>owner.get(t.id)).filter(Boolean))];
  const seeds=[];
  for(const countryId of presentIds){
   const country=countries.find(c=>c.id===countryId);
   const capital=country&&tileById.get(country.capitalId);
   const candidates=regionTiles.filter(t=>owner.get(t.id)===countryId);
   if(!candidates.length)continue;
   let representative=candidates[0],best=Infinity;
   for(const tile of candidates){
    const dx=tile.cx-(capital?.cx??tile.cx),dy=tile.cy-(capital?.cy??tile.cy),d=dx*dx+dy*dy;
    if(d<best){best=d;representative=tile}
   }
   seeds.push({id:representative.id,countryId});
  }
  // Add enough new capital seeds to meet this region's minimum, subject to
  // the five-country global ceiling. Astral is processed first to protect its slot.
  while(seeds.length<target.minimum&&extraCountryCount<5){
   let seedTile=null,best=-Infinity;
   for(const tile of regionTiles){
    if(seeds.some(seed=>seed.id===tile.id))continue;
    const nearest=seeds.length?Math.min(...seeds.map(seed=>{
     const p=tileById.get(seed.id),dx=tile.cx-p.cx,dy=tile.cy-p.cy;return dx*dx+dy*dy;
    })):Infinity;
    if(nearest>best){best=nearest;seedTile=tile}
   }
   if(!seedTile)break;
   const oldCountry=countries.find(c=>c.id===owner.get(seedTile.id));
   if(oldCountry&&seedTile.id!==oldCountry.capitalId)oldCountry.cityIds=oldCountry.cityIds.filter(id=>id!==seedTile.id);
   if(tileSets[seedTile.id]!=='city')tileSets[seedTile.id]='city';
   const number=countries.length+1,id='country-'+number;
   countries.push({id,name:'Country '+number,territoryIds:[],cityIds:[seedTile.id],capitalId:seedTile.id});
   seeds.push({id:seedTile.id,countryId:id});
   extraCountryCount++;
  }
  if(seeds.length<2)continue;
  // Ensure every disconnected island/component inside this region has a seed.
  const seededIds=new Set(seeds.map(seed=>seed.id)),seen=new Set();
  for(const start of regionTiles){
   if(seen.has(start.id))continue;
   const component=[],queue=[start.id];seen.add(start.id);let hasSeed=false;
   for(let qi=0;qi<queue.length;qi++){
    const id=queue[qi],tile=tileById.get(id);component.push(tile);
    if(seededIds.has(id))hasSeed=true;
    for(const nextId of tile.neighbors)if(regionIds.has(nextId)&&!seen.has(nextId)){seen.add(nextId);queue.push(nextId)}
   }
   if(!hasSeed){
    let chosen=seeds[0],best=Infinity;
    for(const seed of seeds){
     const p=tileById.get(seed.id);
     for(const tile of component){const dx=tile.cx-p.cx,dy=tile.cy-p.cy,d=dx*dx+dy*dy;if(d<best){best=d;chosen=seed}}
    }
    let nearestTile=component[0];best=Infinity;const p=tileById.get(chosen.id);
    for(const tile of component){const dx=tile.cx-p.cx,dy=tile.cy-p.cy,d=dx*dx+dy*dy;if(d<best){best=d;nearestTile=tile}}
    seeds.push({id:nearestTile.id,countryId:chosen.countryId});seededIds.add(nearestTile.id);
   }
  }
  const regionalDistance=new Map(),regionalOwner=new Map();heap.length=0;
  for(const seed of seeds){regionalDistance.set(seed.id,0);regionalOwner.set(seed.id,seed.countryId);push({id:seed.id,cost:0,countryId:seed.countryId})}
  while(heap.length){
   const current=pop();
   if(current.cost!==regionalDistance.get(current.id)||regionalOwner.get(current.id)!==current.countryId)continue;
   const tile=tileById.get(current.id);
   for(const nextId of tile.neighbors){
    if(!regionIds.has(nextId))continue;
    const next=tileById.get(nextId),terrainCost=preferredBorderTerrain.has(next.terrain)?1:3.4;
    const variation=.88+hash((seed||1)+93017,Number(next.id.slice(3)))*.24;
    const cost=current.cost+terrainCost*variation;
    if(cost<(regionalDistance.get(nextId)??Infinity)){
     regionalDistance.set(nextId,cost);regionalOwner.set(nextId,current.countryId);
     push({id:nextId,cost,countryId:current.countryId});
    }
   }
  }
  for(const tile of regionTiles){const assigned=regionalOwner.get(tile.id);if(assigned)owner.set(tile.id,assigned)}
 }
 // Enforce connected country territories before applying the size cap.
 // Regional reassignment can leave one country with detached components; each
 // component becomes an independent country rather than being forced through
 // a split operation that cannot reach across water or an ownership boundary.
 const MAX_COUNTRY_TERRITORIES=1200;
 for(const country of [...countries]){
  const ownedIds=new Set(tiles.filter(t=>owner.get(t.id)===country.id).map(t=>t.id));
  const components=[],seen=new Set();
  for(const startId of ownedIds){
   if(seen.has(startId))continue;
   const component=[],queue=[startId];seen.add(startId);
   for(let qi=0;qi<queue.length;qi++){
    const id=queue[qi];component.push(id);
    for(const nextId of tileById.get(id)?.neighbors||[]){
     if(ownedIds.has(nextId)&&!seen.has(nextId)){seen.add(nextId);queue.push(nextId)}
    }
   }
   components.push(component);
  }
  if(!components.length)continue;
  let keepIndex=components.findIndex(component=>component.includes(country.capitalId));
  if(keepIndex<0){keepIndex=components.reduce((best,c,i)=>c.length>components[best].length?i:best,0);country.capitalId=components[keepIndex][0]}
  for(let i=0;i<components.length;i++){
   if(i===keepIndex)continue;
   const component=components[i],componentSet=new Set(component);
   let capitalId=country.cityIds.find(id=>componentSet.has(id));
   if(!capitalId){
    const center=component.reduce((acc,id)=>{const t=tileById.get(id);acc.x+=t.cx;acc.y+=t.cy;return acc},{x:0,y:0});
    center.x/=component.length;center.y/=component.length;
    capitalId=component.map(id=>tileById.get(id)).sort((x,y)=>Math.hypot(x.cx-center.x,x.cy-center.y)-Math.hypot(y.cx-center.x,y.cy-center.y))[0].id;
    tileSets[capitalId]='city';
   }
   const newId='country-'+(countries.length+1);
   const cities=country.cityIds.filter(id=>componentSet.has(id));
   country.cityIds=country.cityIds.filter(id=>!componentSet.has(id));
   countries.push({id:newId,name:'Country '+(countries.length+1),territoryIds:[],cityIds:[...new Set([capitalId,...cities])],capitalId});
   for(const id of component)owner.set(id,newId);
  }
 }
 // Split any remaining oversized connected country into contiguous pieces.
 let safetySplits=0;
 while(true){
  const sizes=new Map();
  for(const id of owner.values())sizes.set(id,(sizes.get(id)||0)+1);
  let largestId=null,largestSize=0;
  for(const [id,size] of sizes)if(size>largestSize){largestId=id;largestSize=size}
  if(largestSize<=MAX_COUNTRY_TERRITORIES)break;
  if(++safetySplits>tiles.length)throw new Error('Country size limit could not be enforced safely.');
  const oldCountry=countries.find(c=>c.id===largestId),capitalId=oldCountry?.capitalId;
  if(!oldCountry||!capitalId||owner.get(capitalId)!==largestId)throw new Error('Cannot split oversized country '+largestId+': its capital is missing.');
  const graphDistance=new Map([[capitalId,0]]),queue=[capitalId];
  for(let qi=0;qi<queue.length;qi++){
   const id=queue[qi],d=graphDistance.get(id);
   for(const nextId of tileById.get(id)?.neighbors||[]){
    if(owner.get(nextId)!==largestId||graphDistance.has(nextId))continue;
    graphDistance.set(nextId,d+1);queue.push(nextId);
   }
  }
  if(graphDistance.size!==largestSize)throw new Error('Country '+largestId+' still contains disconnected territory after component separation.');
  let splitId=null,furthest=-1;
  for(const [id,d] of graphDistance)if(id!==capitalId&&d>furthest){furthest=d;splitId=id}
  if(!splitId)throw new Error('Country '+largestId+' has no reachable territory available for splitting.');
  const newId='country-'+(countries.length+1);
  if(tileSets[splitId]!=='city')tileSets[splitId]='city';
  oldCountry.cityIds=oldCountry.cityIds.filter(id=>id!==splitId);
  countries.push({id:newId,name:'Country '+(countries.length+1),territoryIds:[],cityIds:[splitId],capitalId:splitId});
  const localDistance=new Map([[capitalId,0],[splitId,0]]),localOwner=new Map([[capitalId,largestId],[splitId,newId]]);
  heap.length=0;push({id:capitalId,cost:0,countryId:largestId});push({id:splitId,cost:0,countryId:newId});
  while(heap.length){
   const current=pop();
   if(current.cost!==localDistance.get(current.id)||localOwner.get(current.id)!==current.countryId)continue;
   for(const nextId of tileById.get(current.id)?.neighbors||[]){
    if(owner.get(nextId)!==largestId)continue;
    const next=tileById.get(nextId),terrainCost=preferredBorderTerrain.has(next.terrain)?1:3.4;
    const variation=.88+hash((seed||1)+94009,Number(next.id.slice(3)))*.24;
    const cost=current.cost+terrainCost*variation;
    if(cost<(localDistance.get(nextId)??Infinity)){
     localDistance.set(nextId,cost);localOwner.set(nextId,current.countryId);
     push({id:nextId,cost,countryId:current.countryId});
    }
   }
  }
  if(localOwner.size!==largestSize)throw new Error('Country split could not reach its connected component in '+largestId+'.');
  for(const [id,countryId] of localOwner)owner.set(id,countryId);
 }
 if(owner.size!==tiles.length)throw new Error('Country generation left territories unassigned ('+owner.size+'/'+tiles.length+').');
 const territoryCountry={};
 for(const tile of tiles){const id=owner.get(tile.id);territoryCountry[tile.id]=id;countries.find(c=>c.id===id)?.territoryIds.push(tile.id)}
 assignCountryNames(countries,seed);
 return {version:1,generatedFrom:'connected-city-anchored-terrain-weighted',count:countries.length,countries,territoryCountry};
}
// Outlines are grouped into a grid so a zoomed view only strokes the lines that are on screen.
function chunkedLines(lines){
 const cells=new Map();
 for(const line of lines){
  const key=Math.floor(line[0][0]/(MAP_W/12))+','+Math.floor(line[0][1]/(MAP_H/8));
  let cell=cells.get(key);
  if(!cell){cell={path:new Path2D(),x0:Infinity,y0:Infinity,x1:-Infinity,y1:-Infinity};cells.set(key,cell)}
  line.forEach(([x,y],i)=>{
   cell.path[i?'lineTo':'moveTo'](x,y);
   cell.x0=Math.min(cell.x0,x);cell.y0=Math.min(cell.y0,y);cell.x1=Math.max(cell.x1,x);cell.y1=Math.max(cell.y1,y);
  });
 }
 return [...cells.values()];
}
function visibleLines(cells,view){
 const pad=8,x0=-view.ox/view.scale-pad,y0=-view.oy/view.scale-pad,x1=(MAP_W-view.ox)/view.scale+pad,y1=(MAP_H-view.oy)/view.scale+pad;
 const path=new Path2D();
 for(const cell of cells)if(cell.x1>=x0&&cell.x0<=x1&&cell.y1>=y0&&cell.y0<=y1)path.addPath(cell.path);
 return path;
}
function buildCountryBorderPath(){
 const edgeMap=new Map();
 const pointKey=p=>Math.round(p[0]*100)+','+Math.round(p[1]*100);
 const countries=state?.world?.countries?.territoryCountry||{};
 for(const tile of tiles){
  const country=countries[tile.id];if(!country)continue;
  for(const poly of tile.polys)for(let i=0;i<poly.length;i++){
   const a=poly[i],b=poly[(i+1)%poly.length],ka=pointKey(a),kb=pointKey(b),key=ka<kb?ka+'|'+kb:kb+'|'+ka;
   let edge=edgeMap.get(key);
   if(!edge){edge={a,b,country,uses:0,mixed:false};edgeMap.set(key,edge)}
   else if(edge.country!==country)edge.mixed=true;
   edge.uses++;
  }
 }
 // Draw shared edges between different countries AND exposed coastline edges.
 // Exposed edges (used by only one territory polygon) form the outer outlines
 // of islands and coastlines; omitting them made isolated landmasses look blank.
 const lines=[];
 for(const edge of edgeMap.values()){
  if((edge.uses===1)||(edge.uses>1&&edge.mixed))lines.push([edge.a,edge.b]);
 }
 countryBorderPath=chunkedLines(lines);
}

function getWorldTileSet(tileOrId){
 const id=typeof tileOrId==='string'?tileOrId:tileOrId?.id;
 const type=state?.world?.tileSets?.[id];
 return type?WORLD_TILE_SET_TYPES[type]||null:null;
}
function normalizeWorldTileSetId(value){const id=String(value||'').toLowerCase().replace(/[ -]+/g,'_');return WORLD_TILE_SET_TYPES[id]?id:null}
const TERRAIN_IDS=Object.keys(TERRAIN_TYPES);
function normalizeTerrainId(value){const id=String(value||'').toLowerCase().replace(/[ -]+/g,'_');return TERRAIN_TYPES[id]?id:null}
function setTileTerrain(id,terrain){const tile=tileById.get(id),terrainId=normalizeTerrainId(terrain);if(!tile||!terrainId)return false;tile.terrain=terrainId;return true}
function getTileTerrain(id){const tile=tileById.get(id);return tile?TERRAIN_TYPES[tile.terrain]||null:null}
const regions=[
{name:'The Heartlands',kind:'central'},
{name:'The Astral Marches',kind:'astral'},
{name:'The Frostcrown',kind:'snow'},
{name:'The Suncleft',kind:'desert'},
{name:'The Emberchain',kind:'volcanic'},
{name:'The Verdant Isles',kind:'tropical'}
];
function sendDungeonInit(){
 if(!state?.started)return;
 if(!dungeonFrameReady){requestDungeonReady();return;}
 if(dungeonInitSentFor===state)return;
 dungeonInitSentFor=state;
 const start=tileById.get(state.startTerritoryId);
 const countryId=state.world?.countries?.territoryCountry?.[state.startTerritoryId]||'';
 const country=state.world?.countries?.countries?.find(item=>item.id===countryId)||null;
 const countryAtlas=state.world?.countries;
 if(countryAtlas&&!countryAtlas.neighborIndexVersion){
  const neighbors=new Map((countryAtlas.countries||[]).map(item=>[item.id,new Set()]));
  const territoryCountry=countryAtlas.territoryCountry||{};
  for(const tile of tiles){
   const from=territoryCountry[tile.id];if(!from||!neighbors.has(from))continue;
   for(const adjacentId of tile.neighbors||[]){const to=territoryCountry[adjacentId];if(to&&to!==from&&neighbors.has(to))neighbors.get(from).add(to);}
  }
  for(const item of countryAtlas.countries||[])item.neighborIds=[...(neighbors.get(item.id)||[])].sort();
  countryAtlas.neighborIndexVersion=1;
 }
 const adventurerCountries=(state.world?.countries?.countries||[]).map(item=>{
  const population=item.population||{};
  const alignmentRows=[['chaos',Number(population.chaos)||0],['order',Number(population.order)||0],['neutral',Number(population.neutral)||0]].sort((a,b)=>b[1]-a[1]);
  const factionAlignment=alignmentRows[0][1]===alignmentRows[1][1]?'neutral':alignmentRows[0][0];
  return {
   id:item.id,name:item.displayName||item.name||item.id,origin:item.origin||null,
   startingAdventurerPopulation:Math.max(0,Math.floor(Number(population.adventurers)||0)),
   factionAlignment,neighborIds:item.neighborIds||[],territoryCount:item.territoryIds?.length||1,
   polityTitle:item.polityTitle||'Realm',capitalName:item.capitalName||null,
   population:{order:Number(population.order)||0,neutral:Number(population.neutral)||0,chaos:Number(population.chaos)||0,total:Number(population.total)||0}
  };
 });
 $('dungeonFrame').contentWindow.postMessage({
  type:'dungeon-init',engineState:state.dungeonState||null,
  day:state.day||1,globalTurn:state.globalTurn||((Math.max(1,state.day||1)-1)*3+(state.turn||1)),
  start:{id:state.startTerritoryId||'world-start',country:country?.displayName||country?.name||start?.region||'Unknown Region',countryId,terrain:start?.terrain||null,lat:0,lng:0,playerProfile:state.playerProfile||null},
  adventurerCountries
 },'*');
}
async function cleanupDungeonMasterExpiredMutations(day){
 const system=window.DungeonMasterSystem,frameEngine=$("dungeonFrame")?.contentWindow?.GameEngine;
 if(!system||!state?.world||!state?.dungeonState||!frameEngine)return {cleaned:0};
 const pending=(state.world.dungeonMaster?.events||[]).filter(event=>
  event?.effects?.type==="dungeon_mutation"&&["expired","ended","cancelled"].includes(event.status)&&
  event.mutationsCleaned!==true&&!(state.world.dungeonMaster.cleanedDivineEventIds||[]).includes(event.id));
 if(!pending.length)return {cleaned:0};
 const ownerIds=[...new Set(pending.map(event=>String(event.effects?.ownerDemonLordId||""))
  .filter(id=>id&&id!=="player"))];
 const cohortIndex=state.world.demonLordCohorts||{},databaseId=cohortIndex.databaseId||cohortIndex.storageSetId||null;
 let records=[];
 try{
  if(ownerIds.length){
   if(!databaseId)throw new Error("The rival Demon Lord database is unavailable for divine dungeon cleanup.");
   records=await loadDemonLordRecordsByIds(databaseId,ownerIds);
  }
 }catch(error){
  console.warn("Dungeon Master temporary rival dungeon cleanup is waiting for its canonical Lord records.",error);
  return {cleaned:0,error:String(error?.message||error)};
 }
 const byId=new Map(records.map(record=>[String(record.id),record]));
 const original=new Map(records.map(record=>[String(record.id),JSON.parse(JSON.stringify(record))]));
 const cleanedIdsBefore=[...(state.world.dungeonMaster.cleanedDivineEventIds||[])];
 const cleanedEventIds=new Set();
 const modified=new Set();
 const refreshSite=(effect,layout)=>{
  const site=(state.world.expeditions?.scheduler?.dungeonSites||[]).find(item=>String(item.id)===String(effect.dungeonSiteId));
  if(!site||!layout)return;
  const floors=Array.isArray(layout.floors)?layout.floors:[];
  window.WorldRaidScheduler?.registerDungeon?.(state.world,{...site,isDemonLordLair:true,dungeonLayoutGenerated:true,
   territoryGroupId:"main",floorCount:Math.max(1,floors.length),estimatedFloorCount:Math.max(1,floors.length),
   floorIds:floors.map(floor=>String(floor.id)),
   hiddenFloorIds:(layout.hiddenFloors||[]).map(floor=>String(floor.id)).slice(0,30),
   hiddenEntranceCandidates:(layout.hiddenEntrances||[]).slice(0,30),
   rooms:(layout.rooms||[]).slice(0,200),
   dungeon:{floors:floors.map(floor=>({id:floor.id,name:floor.name,level:floor.level})),
    hiddenFloors:(layout.hiddenFloors||[]).slice(0,30).map(floor=>({id:floor.id,name:floor.name})),rooms:(layout.rooms||[]).slice(0,200)}
  });
 };
 const result=system.cleanupExpiredDungeonMutations(state.world,state.dungeonState,day,{
  cleanupDungeonMutation:(effect,eventId)=>{
   const ownerId=String(effect?.ownerDemonLordId||"");
   if(ownerId==="player"){
    const cleaned=frameEngine.cleanupDivineDungeonMutation?.(state.dungeonState,eventId);
    if(cleaned?.ok){cleanedIdsBefore.push;cleanedEventIds.add(String(eventId));refreshSite(effect,state.dungeonState.dungeon);}
    return cleaned||{ok:false,reason:"The player dungeon cleanup adapter is unavailable."};
   }
   const lord=byId.get(ownerId);
   if(!lord||typeof window.cleanupRivalDemonLordDivineDungeonMutation!=="function")
    return {ok:false,reason:"The canonical rival Demon Lord dungeon record is unavailable."};
   const cleaned=window.cleanupRivalDemonLordDivineDungeonMutation(lord,frameEngine,eventId);
   if(cleaned?.ok){modified.add(ownerId);cleanedEventIds.add(String(eventId));refreshSite(effect,lord.playerRaidDungeon?.layout);}
   return cleaned||{ok:false,reason:"The rival dungeon cleanup adapter is unavailable."};
  }
 });
 if(modified.size){
  try{await saveDemonLordCohort(databaseId,[...modified].map(id=>byId.get(id)));}
  catch(error){
   for(const id of modified){const live=byId.get(id),snapshot=original.get(id);if(live&&snapshot)Object.assign(live,snapshot);}
   state.world.dungeonMaster.cleanedDivineEventIds=cleanedIdsBefore;
   for(const event of pending)if(cleanedEventIds.has(String(event.id))){
    event.mutationsCleaned=false;delete event.mutationsCleanedDay;
   }
   console.warn("Dungeon Master temporary dungeon cleanup was rolled back because the canonical Lord records could not be saved.",error);
   return {cleaned:0,error:String(error?.message||error)};
  }
 }
 return result;
}

async function runDungeonMasterWorldReview(day,globalTurn){
 const system=window.DungeonMasterSystem;
 if(!state?.started||!state.world||!state.dungeonState||!system)return {status:"unavailable"};
 system.ensure(state.world,{day});
 system.tick(state.world,day);
 const start=system.beginReview(state.world,state.dungeonState,day,globalTurn);
 if(start.status==="recovery_required"){
  return system.fallbackReview(state.world,state.dungeonState,start.requestId,day,
   "A previous world-review request was interrupted before its result was saved. The saved request was closed safely without resubmitting it.");
 }
 if(start.status!=="ready")return start;
 const frameEngineForContext=$("dungeonFrame")?.contentWindow?.GameEngine;
 const itemCandidates=frameEngineForContext?.listCatalogItems?.({})||[];
 const rankOrder={S:0,A:1,B:2,C:3,D:4,E:5,F:6};
 start.context.world.treasureItemCandidates=itemCandidates.slice().sort((left,right)=>
  (rankOrder[String(left.rank||"").toUpperCase()]??9)-(rankOrder[String(right.rank||"").toUpperCase()]??9)||
  String(left.name||left.id).localeCompare(String(right.name||right.id))
 ).slice(0,100).map(item=>({id:String(item.id),name:String(item.name||item.id),kind:String(item.kind||"item"),rank:String(item.rank||"")}));
 start.context.world.dungeonMutationCapabilities={
  roomTemplateCandidates:Object.entries(frameEngineForContext?.catalogs?.rooms||{}).filter(([id])=>id!=="throne_room").map(([id,room])=>({
   id,name:String(room?.name||id),kind:String(room?.kind||"room"),blocking:room?.blocking===true
  })).slice(0,40),
  permittedTerritoryGroup:"main",maxMutationOperations:6
 };
 start.context.world.dungeonSiteMutationCandidates=(start.context.world.dungeonSites||[])
  .filter(site=>site.isDemonLordLair===true&&site.dungeonLayoutGenerated===true&&String(site.territoryGroupId||"main")==="main")
  .slice(0,20).map(site=>({id:site.id,tileId:site.tileId,ownerDemonLordId:site.ownerDemonLordId,
   territoryGroupId:"main",floorIds:site.floorIds||[],roomCandidates:site.roomCandidates||[]}));
 if(dungeonMasterReviewPromise)return {status:"in_flight",requestId:start.requestId};
 dungeonMasterReviewPromise=(async()=>{
  try{
   if(typeof fetch!=="function")throw new Error("The world-director endpoint is unavailable on this hosting origin.");
   const requestOptions={
    method:"POST",headers:{"Content-Type":"application/json"},
    body:JSON.stringify({event:"world_review",context:start.context})
   };
   if(typeof AbortSignal!=="undefined"&&typeof AbortSignal.timeout==="function")
    requestOptions.signal=AbortSignal.timeout(16000);
   const response=await fetch("/api/world-director",requestOptions);
   let result=null;
   try{result=await response.json();}catch(_){throw new Error("The world-director endpoint returned an unreadable response.");}
   if(!response.ok)throw new Error(result?.error||("World-director request failed ("+response.status+")."));
   if(String(result?.requestId||"")!==start.requestId||!Array.isArray(result?.actions))
    throw new Error("The world-director response did not match the pending review contract.");
   const frameEngine=$("dungeonFrame")?.contentWindow?.GameEngine;
   const itemCatalog=frameEngine?{get:id=>frameEngine.getCatalogItem?.(id)||null,create:id=>frameEngine.createCatalogItem?.(id)||null}:null;
   const existingEvents=state.world.dungeonMaster?.events||[];
   const mutationEffectsToLoad=[];
   for(const action of result.actions||[]){
    if(action?.type==="event_create"&&action.category==="dungeon_mutation")mutationEffectsToLoad.push(action.effects||{});
    if(["event_end","event_cancel"].includes(action?.type)){
     const existing=existingEvents.find(item=>String(item.id)===String(action.eventId||""));
     if(existing?.effects?.type==="dungeon_mutation")mutationEffectsToLoad.push(existing.effects);
    }
   }
   const ownerIds=[...new Set(mutationEffectsToLoad.map(effect=>String(effect?.ownerDemonLordId||""))
    .filter(id=>id&&id!=="player"))];
   const cohortIndex=state.world.demonLordCohorts||{},databaseId=cohortIndex.databaseId||cohortIndex.storageSetId||null;
   const mutationRecords=ownerIds.length
    ?(databaseId?await loadDemonLordRecordsByIds(databaseId,ownerIds):[])
    :[];
   if(ownerIds.length&&mutationRecords.length!==ownerIds.length)
    throw new Error("The canonical rival Demon Lord record set is incomplete for this dungeon mutation.");
   const recordsById=new Map(mutationRecords.map(record=>[String(record.id),record]));
   const originalRecords=new Map(mutationRecords.map(record=>[String(record.id),JSON.parse(JSON.stringify(record))]));
   const modifiedRecords=new Set();
   const refreshDungeonSite=(effect,layout)=>{
    const site=(state.world.expeditions?.scheduler?.dungeonSites||[]).find(item=>String(item.id)===String(effect.dungeonSiteId));
    if(!site||!layout)return;
    const floors=Array.isArray(layout.floors)?layout.floors:[];
    window.WorldRaidScheduler?.registerDungeon?.(state.world,{...site,
     isDemonLordLair:true,dungeonLayoutGenerated:true,territoryGroupId:"main",
     floorCount:Math.max(1,floors.length),estimatedFloorCount:Math.max(1,floors.length),
     floorIds:floors.map(floor=>String(floor.id)),
     hiddenFloorIds:(layout.hiddenFloors||[]).map(floor=>String(floor.id)).slice(0,30),
     hiddenEntranceCandidates:(layout.hiddenEntrances||[]).slice(0,30),
     rooms:(layout.rooms||[]).slice(0,200),
     dungeon:{floors:floors.map(floor=>({id:floor.id,name:floor.name,level:floor.level})),
    hiddenFloors:(layout.hiddenFloors||[]).slice(0,30).map(floor=>({id:floor.id,name:floor.name})),rooms:(layout.rooms||[]).slice(0,200)}
    });
   };
   const applyDungeonMutation=(effect,eventId)=>{
    const ownerId=String(effect?.ownerDemonLordId||"");
    if(ownerId==="player"){
     const home=String(state.dungeonState?.player?.territory?.id||state.startTerritoryId||"");
     if(String(effect.tileId||"")!==home||String(effect.territoryGroupId||"main")!=="main")
      return {ok:false,reason:"The player dungeon mutation does not target the primary home lair."};
     const applied=frameEngine?.applyDivineDungeonMutation?.(state.dungeonState,{...effect,eventId});
     if(!applied?.ok)return {ok:false,reason:"The player dungeon engine rejected the mutation."};
     refreshDungeonSite(effect,state.dungeonState.dungeon);
     return {ok:true,receipt:applied.receipt};
    }
    const lord=recordsById.get(ownerId);
    if(!lord||typeof window.applyRivalDemonLordDivineDungeonMutation!=="function")
     return {ok:false,reason:"The canonical rival Demon Lord dungeon record is unavailable."};
    const applied=window.applyRivalDemonLordDivineDungeonMutation(lord,frameEngine,effect,eventId);
    if(applied?.ok){modifiedRecords.add(ownerId);refreshDungeonSite(effect,lord.playerRaidDungeon?.layout);}
    return applied||{ok:false,reason:"The rival dungeon engine rejected the mutation."};
   };
   const cleanupDungeonMutation=(effect,eventId)=>{
    const ownerId=String(effect?.ownerDemonLordId||"");
    if(ownerId==="player"){
     const cleaned=frameEngine?.cleanupDivineDungeonMutation?.(state.dungeonState,eventId);
     if(cleaned?.ok)refreshDungeonSite(effect,state.dungeonState.dungeon);
     return cleaned||{ok:false,reason:"The player dungeon cleanup adapter is unavailable."};
    }
    const lord=recordsById.get(ownerId);
    if(!lord||typeof window.cleanupRivalDemonLordDivineDungeonMutation!=="function")
     return {ok:false,reason:"The canonical rival Demon Lord dungeon record is unavailable."};
    const cleaned=window.cleanupRivalDemonLordDivineDungeonMutation(lord,frameEngine,eventId);
    if(cleaned?.ok){modifiedRecords.add(ownerId);refreshDungeonSite(effect,lord.playerRaidDungeon?.layout);}
    return cleaned||{ok:false,reason:"The rival dungeon cleanup adapter is unavailable."};
   };
   const applied=system.applyReview(state.world,state.dungeonState,start.requestId,result,{
    day,itemCatalog,applyDungeonMutation,cleanupDungeonMutation,
    addHiddenEventSignal:signal=>frameEngine?.addHiddenWorldEventSignal?.(state.dungeonState,signal)
   });
   if(modifiedRecords.size){
    try{await saveDemonLordCohort(databaseId,[...modifiedRecords].map(id=>recordsById.get(id)));}
    catch(error){
     for(const id of modifiedRecords){
      const live=recordsById.get(id),snapshot=originalRecords.get(id);
      if(live&&snapshot)Object.assign(live,snapshot);
     }
     for(const event of state.world.dungeonMaster.events||[]){
      if(event.provenance?.requestId===start.requestId&&event.effects?.type==="dungeon_mutation"){
       event.status="cancelled";event.mutationsPersistenceFailed=true;
       event.endReason="The canonical Demon Lord record could not be saved.";
      }
     }
     console.error("Dungeon Master rival dungeon mutation was rolled back because its Lord record could not be saved.",error);
     throw error;
    }
   }
   console.info("Dungeon Master world review completed.",{
    day,requestId:start.requestId,accepted:applied.accepted,rejected:applied.rejected
   });
   return applied;
  }catch(error){
   const reason=String(error?.message||error).slice(0,240);
   const fallback=system.fallbackReview(state.world,state.dungeonState,start.requestId,day,reason);
   console.warn("Dungeon Master used its deterministic world-review fallback.",{day,reason});
   return fallback;
  }finally{
   dungeonMasterReviewPromise=null;
  }
 })();
 return dungeonMasterReviewPromise;
}

function requestDungeonReady(){
 const frame=$('dungeonFrame');
 if(!frame?.contentWindow)return;
 frame.contentWindow.postMessage({type:'dungeon-parent-ready'},'*');
}
$('dungeonFrame').addEventListener('load',()=>{
 dungeonFrameReady=false;dungeonInitializedForFrame=false;dungeonInitSentFor=null;
 requestDungeonReady();
});
setInterval(()=>{
 if(state?.started&&!dungeonInitializedForFrame){
  if(dungeonFrameReady)sendDungeonInit();
  else requestDungeonReady();
 }
},500);
// Do not inspect iframe.contentDocument here: the game may be hosted across
// origins, where that read throws a SecurityError and prevents the message
// listener below from ever being installed. The iframe load event and ready
// handshake are sufficient.
window.addEventListener('message',async event=>{
 if(event.source!==$('dungeonFrame')?.contentWindow||!event.data)return;
 const data=event.data;
 if(data.shared)data.engineState=$('dungeonFrame').contentWindow.getDungeonState();
 if(data.type==='dungeon-ready'){
  dungeonFrameReady=true;
  if(state?.started&&!dungeonInitializedForFrame)sendDungeonInit();
 }else if(data.type==='dungeon-initialized'){
  dungeonInitializedForFrame=true;
  if(state?.started&&!state.world?.demonLordCohorts?.ready&&state.world?.demonLordCohorts?.status!=="failed")initializeRivalDemonLordCohorts().catch(()=>{});
  // A save loaded on a 30-day boundary may have no new day transition message;
  // resume its unprocessed logical review once the dungeon engine is hydrated.
  if(state?.started&&state.world&&window.DungeonMasterSystem?.dueReviewDay(Number(state.day)||1)){
   state.dungeonState=$('dungeonFrame')?.contentWindow?.getDungeonState?.()||state.dungeonState;
   const loadedDay=Math.max(1,Number(state.day)||1);
   const loadedTurn=Math.max(1,Number(state.globalTurn)||((loadedDay-1)*3+(Number(state.turn)||1)));
   Promise.resolve(rivalDemonLordProcessingPromise).catch(error=>{
    console.warn("Rival Demon Lord processing failed before the loaded-day Dungeon Master review.",error);return null;
   }).then(()=>runDungeonMasterWorldReview(loadedDay,loadedTurn)).catch(error=>{
    console.error("Loaded-day Dungeon Master review failed safely.",error);
   });
  }
  if(pendingDungeonTurn&&state?.started){pendingDungeonTurn=false;$('dungeonFrame').contentWindow.postMessage({type:'dungeon-world-turn'},'*')}
 }else if(data.type==='dungeon-debug-reveal-world-intel-request'&&state?.started){
  const requestId=String(data.requestId||"");
  try{
   const index=state.world?.demonLordCohorts,databaseId=index?.databaseId||index?.storageSetId;
   if(!index?.ready||!databaseId)throw new Error("The persistent rival Demon Lord database is not ready yet.");
   let records=[];
   const cohorts=Object.keys(index.cohortIds||{}).sort();
   if(cohorts.length){
    const loaded=await Promise.all(cohorts.map(cohortId=>loadDemonLordCohort(databaseId,index,cohortId)));
    records=loaded.flat();
   }else{
    const ids=[...new Set(Object.values(index.subCohortIds||{}).flat().map(String))];
    if(!ids.length)throw new Error("The rival Demon Lord cohort index contains no record IDs.");
    records=await loadDemonLordRecordsByIds(databaseId,ids);
   }
   const uniqueRecords=[...new Map(records.filter(record=>record?.id).map(record=>[String(record.id),record])).values()];
   const frame=$('dungeonFrame').contentWindow,engine=frame?.GameEngine;
   const engineState=frame?.getDungeonState?.()||state.dungeonState;
   if(!engine?.debugRevealAllWorldIntel||!engineState)throw new Error("The dungeon debug intelligence engine is unavailable.");
   state.dungeonState=engineState;
   const summaries=buildDebugRivalDemonLordIntelRecords(uniqueRecords);
   const result=engine.debugRevealAllWorldIntel(engineState,summaries);
   state.level=engineState.player?.level??state.level;
   state.ap=engineState.player?.ap??state.ap;
   state.apMax=engineState.player?.apMax??state.apMax;
   try{window.DiplomacyUI?.render?.();}catch(renderError){console.warn("Diplomacy refresh after Reveal All failed:",renderError);}
   frame.postMessage({type:'dungeon-debug-world-intel-complete',requestId,ok:true,result},'*');
  }catch(error){
   $('dungeonFrame').contentWindow?.postMessage({type:'dungeon-debug-world-intel-complete',requestId,ok:false,message:String(error?.message||error)},'*');
  }
 }else if(data.type==='dungeon-save-request'&&state?.started){requestSaveGame();
  }else if(data.type==='dungeon-save-snapshot'&&state?.started){state.dungeonState=data.engineState;state.globalTurn=Number(data.globalTurn)||state.globalTurn;state.day=Number(data.day)||state.day;state.turn=((state.globalTurn-1)%3)+1;state.level=data.engineState?.player?.level??state.level;state.ap=data.engineState?.player?.ap??state.ap;state.apMax=data.engineState?.player?.apMax??state.apMax;const slot=pendingSaveSlot; if(slot)saveWorldAndDungeonToSlot(slot).catch(error=>console.error('Save failed:',error));
  }else if(data.type==='dungeon-state'&&state?.started){
  if(data.engineState?.world?.activeRivalInvasion?.active===true&&
    data.engineState.world.activeRivalInvasion.battleStarted===true&&data.engineState.combat?.active!==true){
   try{
    const restored=await finishActiveRivalDungeonInvasion(data.engineState);
    if(restored)return;
   }catch(error){console.error("Rival dungeon finish/restore failed:",error);}
  }
  const previousDay=Number(state.day)||1;
  const previousGlobalTurn=Math.max(0,Math.floor(Number(state.globalTurn)||0));
  state.dungeonState=data.engineState;
  state.globalTurn=Math.max(previousGlobalTurn,Math.floor(Number(data.globalTurn)||previousGlobalTurn));
  state.gameOver=data.engineState.gameOver||null;
  state.day=data.day;state.turn=((state.globalTurn-1)%3)+1;state.ap=data.engineState.player?.ap??state.ap;state.apMax=data.engineState.player?.apMax??state.apMax;state.level=data.engineState.player?.level??state.level;
  const reportedDay=Math.max(previousDay,Number(data.day)||previousDay);
  if(window.WarManagement&&state.world){
   try{
    const getWarLord=lordId=>{
     if(String(lordId)==="player")return state.dungeonState?.player||null;
     return (state.world?.expeditions?.scheduler?.rivalDemonLords||[]).find(item=>String(item.id)===String(lordId))||null;
    };
    const isWarLordAlive=participant=>{
     if(participant?.type!=="demon_lord")return true;
     const lord=getWarLord(participant.demonLordId);
     return !!lord&&String(lord.status||"active")!=="dead"&&Number(lord.hp??1)>0;
    };
    const warTurnResult=window.WarManagement.processTurn(state.world,state.globalTurn,{
     getLord:getWarLord,
     evaluateDivineWar:war=>({
      result:"time_expired",
      attackerAlive:isWarLordAlive(war.attacker),
      defenderAlive:isWarLordAlive(war.defender)
     })
    });
    if(warTurnResult.settled.length)syncWorldRaidStateToDungeon();
   }catch(error){console.error("War management turn processing failed:",error);}
  }
  if(reportedDay>previousDay&&window.DungeonMasterSystem){
   window.DungeonMasterSystem.ensure(state.world,{day:reportedDay});
   window.DungeonMasterSystem.tick(state.world,reportedDay);
  }
  if(reportedDay>previousDay&&window.WorldExpeditions){
   const dailyResult=window.WorldExpeditions.processDay(state.world,tiles,reportedDay,{
    getPlayerMembers:(day,expedition)=>{
     const ids=new Set((expedition?.memberIds||[]).map(String));
     const source=state.dungeonState||{},units=new Set((source.units||[]).map(member=>String(member.id))),vassals=new Set((source.vassals||[]).map(member=>String(member.id)));
     return getFullRoster().filter(member=>ids.has(String(member.id))).map(member=>({...member,
      _raidMemberType:String(member.id)==="player"?"player":vassals.has(String(member.id))?"vassal":units.has(String(member.id))?"unit":"member"
     }));
    }
   });
   if(window.DungeonMasterSystem){
    window.DungeonMasterSystem.syncDivineFieldEffects(state.world,state.dungeonState,reportedDay);
    const mutationCleanup=await cleanupDungeonMasterExpiredMutations(reportedDay);
    if(mutationCleanup.cleaned)console.info("Dungeon Master temporary dungeon mutations expired.",mutationCleanup);
   }
   if(dailyResult.events.some(item=>item.type==='encounter'))console.info('A hostile world expedition intercepted the Demon Lord’s raiding party.',dailyResult.events);
   const discoveries=window.DungeonMasterSystem?.recordEventDiscoveries(state.world,reportedDay,state.dungeonState)||{discovered:0,records:[]};
   const discoveryEngine=$("dungeonFrame")?.contentWindow?.GameEngine;
   for(const discovery of discoveries.records||[]){
    try{discoveryEngine?.recordDungeonMasterEventDiscovery?.(state.dungeonState,discovery);}
    catch(error){console.warn("Could not write a discovered world event to its existing intelligence report owner.",{eventId:discovery.event?.id,ownerType:discovery.ownerType,ownerId:discovery.ownerId});}
   }
   if(discoveries.discovered)console.info("Dungeon Master event discoveries recorded.",{count:discoveries.discovered});
   if(window.WorldRaidScheduler&&state.dungeonState){
    try{
     state.world.rivalRaidProfileProcessing=true;
     try{
      const raidEngine=$('dungeonFrame')?.contentWindow?.GameEngine;
      const rivalActorCache=await ensureWorldRivalDemonLordActors(reportedDay,state.globalTurn||((reportedDay-1)*3+1));
      const raidProfiles=await prepareRivalDemonLordRaidProfilesForDay(reportedDay,raidEngine);
      try{
       window.WorldRaidScheduler.processDay(state.world,state.dungeonState,tiles,reportedDay,{
       rivalDemonLordIds:rivalActorCache.rivalDemonLordIds,
       seed:state.seed,startTerritoryId:state.startTerritoryId,
      startCountryId:state.world?.countries?.territoryCountry?.[state.startTerritoryId]||null,
      countryAnchor:getCountryAnchorTerritory,expeditionsApi:window.WorldExpeditions,dailyDispatchLimit:3,
      dispatchNPC:options=>options?.kind==='rival_demon_lord'
        ?window.FantasyWorldExpeditions.dispatchRivalDemonLord(options)
        :window.FantasyWorldExpeditions.dispatchNpcExpedition(options),
        getPlayerMembers:()=>{
         const game=state.dungeonState||{},unitIds=new Set((game.units||[]).map(member=>String(member.id))),vassalIds=new Set((game.vassals||[]).map(member=>String(member.id)));
         return getPlayerMarchRoster().map(member=>({...member,_raidMemberType:String(member.id)==="player"?"player":vassalIds.has(String(member.id))?"vassal":unitIds.has(String(member.id))?"unit":"member"}));
        },
        resolveForcedPartyDeparture:(memberId,sourcePartyId,createNewParty)=>raidEngine?.resolveForcedPartyDeparture?.(state.dungeonState,memberId,sourcePartyId,createNewParty)||null,
        recordAdventurerDeath:(memberId,deathOptions={})=>raidEngine?.recordAdventurerDeath?.(state.dungeonState,memberId,deathOptions)||null,
        recordVassalDeath:(vassalId,deathOptions={})=>raidEngine?.recordVassalDeath?.(state.dungeonState,vassalId,deathOptions)||false,
        ...buildRivalDemonLordRaidProfileSchedulerAdapters(raidProfiles),
        completeEncounter:(encounterId,options={})=>window.WorldExpeditions.completeEncounter(state.world,encounterId,{...options,day:reportedDay}),
        resolveBattle:context=>{
         if(!raidEngine?.resolveWorldRaidBattle)throw new Error('The tactical autoresolver is not available in the dungeon engine.');
         // A divine manifestation is an event-owned temporary defender, never a saved party or garrison.
         const battleTileId=String(context.battleTileId||context.targetSite?.tileId||context.destinationTileId||"");
         const manifestation=window.DungeonMasterSystem?.buildDivineManifestationCombatant(
          state.world,battleTileId,reportedDay,raidEngine.catalogs?.units
         );
         const eligibility=window.DungeonMasterSystem?.buildBattleEligibility(state.world,state.dungeonState,context,reportedDay)||null;
         return raidEngine.resolveWorldRaidBattle(state.dungeonState,{...context,
          divineManifestation:manifestation,dungeonMasterEligibility:eligibility,day:reportedDay,maxCombatTurns:24,
          resolveDemonLordOwner:id=>raidProfiles.getDemonLordOwner?.(id)||null});
        },
       onDemonLordSurrenderOffer:offer=>{
        const frame=$('dungeonFrame')?.contentWindow,combatState=frame?.getDungeonState?.()||state.dungeonState;
        if(String(offer.receivingDemonLordId)==="player"&&combatState?.combat?.active){
         frame?.postMessage({type:"dungeon-demon-lord-surrender-offer",offer},"*");
        }
        if($('diplomacy')?.classList.contains('active'))window.DiplomacyUI?.render();
       },
       onDemonLordSurrenderResolved:offer=>{
        if(String(offer.receivingDemonLordId)==="player"){
         $('dungeonFrame')?.contentWindow?.postMessage({
          type:"dungeon-demon-lord-surrender-resolved",offerId:String(offer.id),accepted:offer.accepted===true
         },"*");
        }
       }
       });
      }finally{await raidProfiles.finish();}
     }finally{delete state.world.rivalRaidProfileProcessing;}
     $('dungeonFrame').contentWindow.postMessage({
      type:'dungeon-world-raid-state-sync',
  ...dungeonSyncData()
     },'*');
    }catch(error){console.error('World raid scheduler failed:',error);}
   }
  }
  let cohortCyclePromise=null;
  if(state.globalTurn>previousGlobalTurn&&state.world?.demonLordCohorts?.ready){
   cohortCyclePromise=Promise.resolve(processRivalDemonLordCohorts(state.globalTurn)).catch(error=>{
    console.warn("Rival Demon Lord cohort processing failed before the Dungeon Master review.",error);return null;
   });
  }else if(rivalDemonLordProcessingPromise){
   cohortCyclePromise=Promise.resolve(rivalDemonLordProcessingPromise).catch(error=>{
    console.warn("An existing rival Demon Lord cohort cycle failed before the Dungeon Master review.",error);return null;
   });
  }
  try{
   window.DungeonMasterSystem?.ensure(state.world,{day:reportedDay});
   window.DungeonMasterSystem?.tick(state.world,reportedDay);
   if(window.DungeonMasterSystem?.dueReviewDay(reportedDay)){
    if(cohortCyclePromise)await cohortCyclePromise;
    await runDungeonMasterWorldReview(reportedDay,state.globalTurn);
   }
  }catch(error){console.error("Dungeon Master world-review processing failed safely.",error);}
  renderGame();if($('game').classList.contains('active'))drawMap('game');if($('diplomacy')?.classList.contains('active'))window.DiplomacyUI?.render();if(state.globalTurn>previousGlobalTurn&&state.globalTurn%7===0)autoSaveGame().catch(error=>console.error('Autosave failed:',error));
 }else if(data.type==='urban-assault-complete'){
  state.pendingUrbanAssault= data.assault||null;
  const modal=$('urbanAssaultModal');
  const assault=state.pendingUrbanAssault;
  $('urbanAssaultTitle').textContent=assault?.attackerWon?'Settlement secured':'Urban assault repelled';
  $('urbanAssaultDetails').textContent=assault?.attackerWon
   ?(String(assault.site?.name||assault.territoryId)+' has been secured. Choose whether to destroy it, occupy it, or leave it.')
   :'The defenders held the settlement. No population or territory changes were made.';
  ['urbanAssaultDestroyClaim','urbanAssaultDestroyLeave','urbanAssaultOccupy','urbanAssaultLeave'].forEach(id=>$(id).style.display=assault?.attackerWon?'inline-flex':'none');
  modal.style.display='flex';
 }else if(data.type==='urban-assault-error'){
  const panel=$('warManagementPanel');const feedback=panel?.querySelector('#wmFeedback');
  if(feedback)feedback.textContent=data.message||'The urban assault could not be started.';
 }else if(data.type==='demon-lord-surrender-response'&&state?.started&&window.WorldRaidScheduler){
  try{
   window.FantasyWars.resolveDemonLordSurrenderOffer(String(data.offerId||""),data.accept===true);
  }catch(error){
   $('dungeonFrame')?.contentWindow?.postMessage({
    type:"dungeon-demon-lord-surrender-resolved",offerId:String(data.offerId||""),accepted:false,ok:false,message:String(error?.message||error)
   },"*");
  }
 }else if(data.type==='diplomacy-action-result'){
  window.DiplomacyUI?.handleActionResult(data);
 }else if(data.type==='dungeon-init-failed'){
  dungeonInitializedForFrame=false;dungeonInitSentFor=null;
  console.error('Dungeon initialization failed:',data.error);
 }
});
// Also initiate the handshake after the listener is installed. This covers an
// iframe that finished loading before the load listener was attached.
requestDungeonReady();
function show(id){if(id!=='game')closeCountryInfo();document.querySelectorAll('.screen').forEach(s=>s.classList.remove('active'));$(id).classList.add('active');if(id==='setup'||id==='game')$(id==='setup'?'setupWrap':'gameMapWrap').prepend($('worldMap'));const inGame=id==='game'||id==='dungeon'||id==='diplomacy';document.body.classList.toggle('in-game',inGame);$('mainInterfaceNav').classList.toggle('hidden',!inGame);if(id==='menu')renderRivalDemonLordMenuProgress();if(id==='game')setTimeout(()=>{if($('game').classList.contains('active')&&state?.world)drawMap('game')},80);if(id==='dungeon'){requestDungeonReady();sendDungeonInit();if(dungeonInitializedForFrame)syncWorldRaidStateToDungeon();}if(id==='diplomacy'){window.DiplomacyUI?.enter?.();if(state?.started&&!dungeonInitializedForFrame)sendDungeonInit();setTimeout(()=>{window.DiplomacyUI?.render();renderWarManagementPanel();},0);}if(inGame){const activeView=id==='game'?'world':id==='dungeon'?'dungeon':'diplomacy';document.querySelectorAll('[data-main-view]').forEach(b=>{const active=b.dataset.mainView===activeView;b.classList.toggle('active',active);b.setAttribute('aria-pressed',String(active))})}}
document.querySelectorAll('[data-go]').forEach(b=>b.onclick=()=>show(b.dataset.go));document.querySelectorAll('[data-main-view]').forEach(b=>b.onclick=()=>show(({world:'game',dungeon:'dungeon',diplomacy:'diplomacy'})[b.dataset.mainView]||'game'));
document.querySelectorAll('[data-map-mode]').forEach(b=>b.onclick=()=>setGameMapMode(b.dataset.mapMode));
function setGameMapMode(mode){
 if(!['default','factions','naked'].includes(mode))return;
 gameMapMode=mode;
 if(mode!=='default'){const v=mapViews.game;v.scale=1;v.ox=0;v.oy=0}
 document.querySelectorAll('[data-map-mode]').forEach(b=>{const active=b.dataset.mapMode===mode;b.classList.toggle('active',active);b.setAttribute('aria-pressed',String(active))});
 drawMap('game');
}
$('newGame').onclick=()=>{pendingPlayerProfile=null;show('faction')};$('continueGame').onclick=()=>continueMostRecentSave();$('loadCloudSave').onclick=()=>resolveLoadCloudConflict();$('overwriteCloudSave').onclick=()=>resolveOverwriteCloudConflict();$('loadMenu').onclick=async()=>{show('saves');try{await renderSaves()}catch(error){console.error('Save list could not be loaded:',error);$('saveList').innerHTML='<div class="notice">Save list could not be loaded: '+String(error?.message||error)+'</div>'}};$('loadMenu').addEventListener('click',()=>refreshCloudSaveHistory());$('chooseChaos').onclick=()=>beginCharacterCreation();$('gameMenu').onclick=()=>show('menu');$('returnGame').onclick=()=>show('game');$('quitGame').onclick=()=>show('home');$('endTurn').onclick=()=>advanceTurn();$('invadeSelectedDemonLord').onclick=()=>startSelectedRivalDungeonInvasion().catch(error=>{console.error('Rival dungeon invasion failed:',error);const status=$('rivalInvasionStatus');if(status)status.textContent=String(error?.message||error);refreshRivalDungeonInvadeControl()});$('dispatchWorldExpedition').onclick=dispatchSelectedExpedition;$('recallWorldExpedition').onclick=recallPlayerExpedition;$('claimTerritoryBtn').onclick=()=>{if(pendingStart)startGame()};$('saveGame').onclick=requestSaveGame;$('saveFromMenu').onclick=requestSaveGame;$('countryInfoMarker').onclick=openRaidParties;$('countryInfoClose').onclick=closeCountryInfo;$('countryInfoModal').onclick=event=>{if(event.target===$('countryInfoModal'))closeCountryInfo()};document.addEventListener('keydown',event=>{if(event.key==='Escape')closeCountryInfo()});
$('characterName').addEventListener('input',refreshCharacterContinue);
document.querySelectorAll('input[name="characterGender"]').forEach(input=>input.addEventListener('change',refreshCharacterContinue));

$('characterContinue').onclick=continueCharacterCreation;
function settleUrbanAssault(choice,claimTerritory){
 const assault=state?.pendingUrbanAssault;
 if(!assault)return;
 try{
  const percentage=Math.min(100,Math.max(0,Number($('urbanAssaultCasualtyRate').value)||0));
  const result=window.FantasyWars.resolveUrbanAssault({
   assault,choice,claimTerritory,
   battlePopulationCasualties:Number(assault.populationCasualties??assault.defenderLosses??0),
   casualtyFraction:choice==='destroy'?percentage/100:undefined
  });
  const el=$('warManagementPanel')?.querySelector('#wmFeedback');
  if(el)el.textContent='Urban assault resolved: '+result.status+'. Population casualties: '+(result.populationCasualties||0)+'.';
 }catch(error){
  $('urbanAssaultDetails').textContent=String(error?.message||error);
 }
}
$('urbanAssaultDestroyClaim').onclick=()=>settleUrbanAssault('destroy',true);
$('urbanAssaultDestroyLeave').onclick=()=>settleUrbanAssault('destroy',false);
$('urbanAssaultOccupy').onclick=()=>settleUrbanAssault('occupy',true);
$('urbanAssaultLeave').onclick=()=>settleUrbanAssault('leave',false);
$('urbanAssaultClose').onclick=()=>{
 if(state?.pendingUrbanAssault?.attackerWon!==true){
  window.FantasyWars?.resolveUrbanAssault({assault:state.pendingUrbanAssault,choice:'leave',claimTerritory:false});
 }else $('urbanAssaultModal').style.display='none';
};
function advanceTurn(){if(!state?.started||state.gameOver)return;if(state.world?.rivalRaidProfileProcessing){alert('The world cannot advance while a rival raid is loading or resolving.');return;}if(state.world?.demonLordCohorts&&(!state.world.demonLordCohorts.ready||state.world.demonLordCohorts.processing||state.world.demonLordCohorts.processingFailed)){alert('The world cannot advance until rival Demon Lord processing is complete.');return;}if(dungeonInitializedForFrame){const globalTurn=Number(state.globalTurn)||((Math.max(1,Number(state.day)||1)-1)*3+(Number(state.turn)||1));const incomeDay=Math.max(1,Number(state.day)||1)+(globalTurn%3===0?1:0);const dungeonMasterIncomeModifiers=window.DungeonMasterSystem?.getIncomeModifiers?.(state.world,incomeDay)||[];$('dungeonFrame').contentWindow.postMessage({type:'dungeon-world-turn',deployedMemberIds:[...new Set(getPlayerDeployedExpeditions().flatMap(expedition=>expedition.memberIds||[]).map(String))],dungeonMasterIncomeModifiers},'*');}else{pendingDungeonTurn=true;requestDungeonReady();if(dungeonFrameReady)sendDungeonInit();}}
function hash(a,b){let x=(Math.imul(a|0,374761393)+Math.imul(b|0,668265263))|0;x=Math.imul(x^(x>>>13),1274126177);return ((x^(x>>>16))>>>0)/4294967296}
function regionAt(x,y){
 if(x>.79&&y<.25)return regions[4];
 if(y<.22)return regions[2];
 if(x<.27&&y>.18&&y<.78)return regions[1];
 if(x>.76&&y>.22&&y<.78)return regions[3];
 if(y>.76)return regions[5];
 return regions[0];
}
const tileId=i=>'FR-'+String(i+1).padStart(5,'0');
// Detect coastline arcs (edges used by only one territory) and find each tile's most open-water edge.
function findCoasts(D,arcs){
 const uses=new Uint8Array(arcs.length),arcId=ref=>ref>=0?ref:~ref;
 for(const [rings] of D.t)for(const ring of rings)for(const ref of ring)uses[arcId(ref)]++;
 D.t.forEach(([rings],n)=>{
  const shore=[];
  for(const ring of rings)for(const ref of ring){
   if(uses[arcId(ref)]!==1)continue;
   const a=arcs[arcId(ref)];
   for(let i=1;i<a.length;i++){
    const [ax,ay]=a[i-1],[bx,by]=a[i],len=Math.hypot(bx-ax,by-ay);
    if(!len)continue;
    const x=(ax+bx)/2,y=(ay+by)/2;let nx=(by-ay)/len,ny=(ax-bx)/len;
    if(tileAt(x+nx*.4,y+ny*.4)){nx=-nx;ny=-ny}
    let open=0;while(open<12&&!tileAt(x+nx*(open+.6),y+ny*(open+.6)))open++;
    shore.push({x,y,nx,ny,len,open});
   }
  }
  if(!shore.length)return;
  const best=Math.max(...shore.map(e=>e.open)),wide=shore.filter(e=>e.open===best);
  const main=wide.reduce((a,b)=>b.len>a.len?b:a);
  tiles[n].coast={x:main.x,y:main.y,angle:Math.atan2(main.ny,main.nx),open:best};
 });
}
function generateTerritories(){
 if(tiles.length)return tiles;
 const D=window.TERRITORY_DATA;if(!D)throw new Error('territories.js is missing.');
 const k=MAP_W/D.width;
 const arcs=D.arcs.map(a=>{const p=[];for(let i=0;i<a.length;i+=2)p.push([a[i]*k,a[i+1]*k]);return p});
 borderPath=chunkedLines(arcs);
 hitGrid=new Map();
 tiles=D.t.map(([rings,cx,cy,area,near],n)=>{
  const path=new Path2D();let x0=1e9,y0=1e9,x1=-1e9,y1=-1e9;
  const polys=rings.map(ring=>{
   const pts=[];
   for(const ref of ring){const a=ref>=0?arcs[ref]:arcs[~ref].slice().reverse();for(let i=0;i<a.length-1;i++)pts.push(a[i])}
   pts.forEach(([x,y],i)=>{i?path.lineTo(x,y):path.moveTo(x,y);x0=Math.min(x0,x);y0=Math.min(y0,y);x1=Math.max(x1,x);y1=Math.max(y1,y)});
   path.closePath();return pts;
  });
  const region=regionAt(cx*k/MAP_W,cy*k/MAP_H);
  const t={id:tileId(n),path,polys,area,neighbors:near.map(tileId),cx:cx*k,cy:cy*k,landFraction:1,region:region.name,regionKind:region.kind,terrain:'plains',terrainSource:'provisional-default',owner:'neutral'};
  for(let gy=Math.floor(y0/16);gy<=Math.floor(y1/16);gy++)for(let gx=Math.floor(x0/16);gx<=Math.floor(x1/16);gx++){const key=gx+','+gy;if(!hitGrid.has(key))hitGrid.set(key,[]);hitGrid.get(key).push(t)}
  return t;
 });
 tileById=new Map(tiles.map(t=>[t.id,t]));
 assignTerrainFromAtlas();
 findCoasts(D,arcs);
 return tiles;
}
function pointInTile(tile,x,y){
 let inside=false;
 for(const poly of tile.polys){
  let hit=false;
  for(let i=0,j=poly.length-1;i<poly.length;j=i++){
   const [ax,ay]=poly[i],[bx,by]=poly[j];
   if((ay>y)!==(by>y)&&x<(bx-ax)*(y-ay)/(by-ay)+ax)hit=!hit;
  }
  if(hit)inside=!inside;
 }
 return inside;
}
function assignTerrainFromAtlas(){
 const data=window.TERRAIN_DATA;
 if(!data||data.tiles.length!==tiles.length)throw new Error('terrain_data.js is missing or does not match territories.js.');
 const counts=Object.fromEntries(TERRAIN_IDS.map(id=>[id,0]));
 tiles.forEach((tile,i)=>{tile.terrain=data.codes[data.tiles[i]];tile.terrainSource='terrain-data';counts[tile.terrain]++});
 window.FantasyWorldTerrainCounts=counts;
}
function tileAt(x,y){
 for(const t of hitGrid.get(Math.floor(x/16)+','+Math.floor(y/16))||[]){
  let inside=false;
  for(const p of t.polys)for(let i=0,j=p.length-1;i<p.length;j=i++){const[ax,ay]=p[i],[bx,by]=p[j];if((ay>y)!==(by>y)&&x<(bx-ax)*(y-ay)/(by-ay)+ax)inside=!inside}
  if(inside)return t;
 }
 return null;
}
function ensureWorld(){
 if(!state.world||state.world.schemaVersion!==2||state.world.mapId!==MAP_ID)state.world={schemaVersion:2,mapId:MAP_ID,territoryCount:TILE_TARGET,landThreshold:LAND_THRESHOLD,owners:{}};
 state.world.owners=state.world.owners||{};
 if(!state.world.tileSets||state.world.tileSetVersion!==2){state.world.tileSets=generateWorldTileSets(state.seed||1);state.world.tileSetVersion=2}
 if(!state.world.countries?.territoryCountry)state.world.countries=generateCountries(state.seed||1,state.world.tileSets);
 else if(state.world.countries.countries?.some(c=>!c.origin||!c.name||/^Country \d+$/.test(c.name)||c.nameVersion!==2))assignCountryNames(state.world.countries.countries,state.seed||1);
 if(state.world.population?.version!==2)state.world.population=assignWorldPopulation(state.world);
 if(state.world.countries?.statisticsVersion!==2)assignCountryStatistics(state.world);
 if(!countryBorderPath)buildCountryBorderPath();
 if(window.WorldExpeditions)window.WorldExpeditions.ensure(state.world,state.day);
 return state.world;
}

function ownerFor(tile){if(!state?.world)return tile.owner||'neutral';return state.world.owners[tile.id]|| (tile.id===state.startTerritoryId?'you':'neutral')}
function setTerritoryOwner(id,owner){if(!tileById.has(id)||!['you','chaos','order','neutral'].includes(owner))return false;const world=ensureWorld();if(owner==='neutral'&&id!==state.startTerritoryId)delete world.owners[id];else world.owners[id]=owner;assignCountryStatistics(world);return true}
function registerTerritory(tile,owner){if(!tile||!tileById.has(tile.id))return null;if(owner)setTerritoryOwner(tile.id,owner);return {id:tile.id,region:tile.region,regionKind:tile.regionKind,landFraction:tile.landFraction,owner:ownerFor(tile)}}
window.FantasyWorld={generateTerritories,territories:()=>tiles,registerTerritory,setTerritoryOwner,getTerritory:id=>tileById.get(id)||null,getPopulation:id=>state?.world?.population?.populationByTile?.[id]||0,getDemonLordCount:id=>state?.world?.population?.demonLordAssignments?.filter(territoryId=>territoryId===id).length||0,getPopulationSummary:()=>state?.world?.population||null,territoryCount:TILE_TARGET,landThreshold:LAND_THRESHOLD,regions,terrainTypes:TERRAIN_TYPES,terrainIds:TERRAIN_IDS,worldTileSetTypes:WORLD_TILE_SET_TYPES,worldTileSetIds:WORLD_TILE_SET_IDS,normalizeWorldTileSetId,getWorldTileSet,setTileTerrain,getTileTerrain,getTerrainCounts:()=>({...window.FantasyWorldTerrainCounts})};
function getCountryAnchorTerritory(countryId){
 const country=state?.world?.countries?.countries?.find(item=>String(item.id)===String(countryId));
 if(!country)return null;
 const ids=Array.isArray(country.territoryIds)?country.territoryIds:[];
 const named=country.settlementNamesByTerritory||{};
 const capitalId=ids.find(id=>String(named[id]||"")===String(country.capitalName||""));
 if(capitalId&&tileById.has(capitalId))return capitalId;
 const fortified=ids.find(id=>["castle","city","fort"].includes(state?.world?.tileSets?.[id])&&tileById.has(id));
 return fortified||ids.find(id=>tileById.has(id))||null;
}
// Data is only copied across when the two screens cannot share the live state.
function dungeonSyncData(){
 const live=$('dungeonFrame')?.contentWindow;
 let shared=false;try{shared=live?.getDungeonState?.()===state.dungeonState}catch(error){}
 const payload=shared?{}:{world:state.dungeonState.world,relationships:state.dungeonState.relationships,events:state.dungeonState.events};
 payload.warState=state.world?.wars||{};
 payload.playerDeployedMemberIds=[...new Set(getPlayerDeployedExpeditions().flatMap(expedition=>expedition.memberIds||[]).map(String))];
 return payload;
}
function syncWorldRaidStateToDungeon(){
 if(!state?.started||!state.dungeonState)return false;
 $('dungeonFrame')?.contentWindow?.postMessage({
  type:'dungeon-world-raid-state-sync',
  ...dungeonSyncData()
 },'*');
 return true;
}
function recordWorldRaidEvent(event={}){
 if(!state?.started||!window.WorldRaidScheduler)throw new Error("The world raid scheduler is not initialized.");
 const result=window.WorldRaidScheduler.recordEvent(state.world,state.dungeonState,event);
 syncWorldRaidStateToDungeon();
 return result;
}
function resolveWorldRaidOperation(operationId,outcome={}){
 if(!state?.started||!window.WorldRaidScheduler)throw new Error("The world raid scheduler is not initialized.");
 const result=window.WorldRaidScheduler.resolveOperation(state.world,state.dungeonState,operationId,{...outcome,day:outcome.day??state.day});
 syncWorldRaidStateToDungeon();
 if(result){renderGame();if($('game').classList.contains('active'))drawMap('game');}
 return result;
}
function registerWorldDungeon(site){
 if(!state?.started||!window.WorldRaidScheduler)throw new Error("The world raid scheduler is not initialized.");
 return window.WorldRaidScheduler.registerDungeon(state.world,site);
}
function registerWorldAdventurerParty(party){
 if(!state?.started||!window.WorldRaidScheduler)throw new Error("The world raid scheduler is not initialized.");
 return window.WorldRaidScheduler.registerParty(state.world,party,state.day);
}
function registerWorldRivalDemonLord(actor){
 if(!state?.started||!window.WorldRaidScheduler)throw new Error("The world raid scheduler is not initialized.");
 return window.WorldRaidScheduler.registerRivalDemonLord(state.world,actor);
}
function yieldRivalSchedulerToBrowser(){
 return new Promise(resolve=>{
  if(typeof MessageChannel==="function"){
   const channel=new MessageChannel();
   channel.port1.onmessage=()=>{channel.port1.close();channel.port2.close();resolve();};
   channel.port2.postMessage(0);
  }else setTimeout(resolve,0);
 });
}
function ensureRivalDemonLordSubCohortIndex(index){
 if(!index||index.subCohortIds||!index.cohortIds)return;
 const subCohortIds={A1:[],A2:[],A3:[],B1:[],B2:[],B3:[],C1:[],C2:[],C3:[]};
 for(const cohortId of ["A","B","C"]){
  const ids=Array.isArray(index.cohortIds[cohortId])?index.cohortIds[cohortId]:[];
  ids.forEach((id,i)=>subCohortIds[cohortId+String((i%3)+1)].push(String(id)));
 }
 index.subCohortIds=subCohortIds;
 index.subCohortCounts=Object.fromEntries(Object.entries(subCohortIds).map(([id,ids])=>[id,ids.length]));
}
function getRivalDemonLordDueSubCohort(globalTurn=state?.globalTurn||1){
 const index=state?.world?.demonLordCohorts,simulation=window.DemonLordSimulation;
 if(!index)return {subCohortId:"A1",ids:[]};
 ensureRivalDemonLordSubCohortIndex(index);
 const turn=Math.max(1,Math.floor(Number(globalTurn)||1));
 const subCohortId=simulation?.getScheduledCohortForTurn?.(turn)||"A1";
 return {subCohortId,ids:[...(index.subCohortIds?.[subCohortId]||[])].map(String)};
}
function collectPinnedRivalDemonLordIds(){
 const world=state?.world||{},index=world.demonLordCohorts||{},scheduler=world.expeditions?.scheduler||{};
 ensureRivalDemonLordSubCohortIndex(index);
 const known=new Set(Object.values(index.subCohortIds||{}).flat().map(String)),pinned=new Set();
 const add=id=>{const key=String(id||"");if(key&&key!=="player"&&known.has(key))pinned.add(key);};
 const activeStatuses=new Set(["in_transit","encounter","arrived"]);
 const expeditions=world.expeditions?.parties||{};
 for(const expedition of Object.values(expeditions)){
  if(!expedition||!activeStatuses.has(String(expedition.status||""))||String(expedition.missionStatus||"")==="returned")continue;
  if(String(expedition.kind||"")==="rival_demon_lord")add(expedition.demonLordId||expedition.partyId);
  add(expedition.targetDemonLordId||expedition.ownerDemonLordId);
 }
 const operations=scheduler.pendingOperations||{};
 for(const operation of Object.values(operations)){
  if(!operation||["resolved","completed","cancelled"].includes(String(operation.status||"")))continue;
  add(operation.rivalId||operation.demonLordId||operation.attackerDemonLordId||operation.defenderDemonLordId);
  add(operation.targetDemonLordId||operation.ownerDemonLordId||operation.defeatedLordId);
  const expedition=expeditions[String(operation.expeditionId||"")];
  if(String(expedition?.kind||"")==="rival_demon_lord")add(expedition.demonLordId||expedition.partyId||operation.rivalId);
  const targetExpedition=expeditions[String(operation.targetExpeditionId||"")];
  if(String(targetExpedition?.kind||"")==="rival_demon_lord")add(targetExpedition.demonLordId||targetExpedition.partyId);
  const site=(scheduler.dungeonSites||[]).find(item=>String(item?.id||"")===String(operation.targetSiteId||""))||
   operation.targetSiteSnapshot;
  add(site?.ownerDemonLordId);
 }
 for(const war of Object.values(world.wars?.records||{})){
  if(!war||war.status!=="active")continue;
  for(const side of ["attacker","defender"]){
   const seat=war[side];
   if(seat?.type==="demon_lord")add(seat.demonLordId||seat.id);
  }
  add(war.apDisabledLordId);
 }
 for(const choice of Object.values(scheduler.pendingConquestChoices||{})){
  if(!choice)continue;
  add(choice.victoriousDemonLordId);add(choice.defeatedLordId);
  const operation=operations[String(choice.operationId||"")];
  add(operation?.rivalId||operation?.targetDemonLordId);
 }
 for(const threat of Object.values(scheduler.countryThreat||{}))add(threat?.targetDemonLordId);
 return [...pinned];
}
function registerWorldRivalDemonLordActors(actors,day=state?.day||1){
 if(!state?.started||!state.world||!window.WorldRaidScheduler)return 0;
 const safeDay=Math.max(1,Math.floor(Number(day)||1));
 const scheduler=window.WorldRaidScheduler.ensure(state.world,safeDay);
 const existingById=new Map((scheduler.rivalDemonLords||[]).map(item=>[String(item?.id||""),item]));
 const incoming=[];
 for(const actor of Array.isArray(actors)?actors:[]){
  if(!actor?.id||!actor.tileId)continue;
  const id=String(actor.id),merged=mergeRivalDemonLordWorldRaidActor(existingById.get(id),actor);
  existingById.set(id,merged);incoming.push(merged);
 }
 if(typeof window.WorldRaidScheduler.registerRivalDemonLords==="function")
  return window.WorldRaidScheduler.registerRivalDemonLords(state.world,incoming);
 let registered=0;
 for(const actor of incoming){registerWorldRivalDemonLord(actor);registered++;}
 return registered;
}
function mergeWorldRaidActorIntoDemonLordRecord(record,actor){
 if(!record||!actor?.id)throw new Error("Cannot persist a world-raid actor without its canonical Demon Lord record.");
 if(Array.isArray(actor.territoryIds)&&actor.territoryIds.length){
  record.territoryIds=[...new Set(actor.territoryIds.map(String))];
  record.territoryCount=Math.max(1,Number(actor.territoryCount)||record.territoryIds.length);
 }
 if(Array.isArray(actor.territoryGroups))record.territoryGroups=JSON.parse(JSON.stringify(actor.territoryGroups));
 if(Array.isArray(actor.vassals))record.vassals=JSON.parse(JSON.stringify(actor.vassals));
 if(actor.armies&&typeof actor.armies==="object")
  record.armies={...(record.armies||{}),...JSON.parse(JSON.stringify(actor.armies)),
   stacks:JSON.parse(JSON.stringify(actor.armies.stacks||[]))};
 if(Number.isFinite(Number(actor.hp)))record.hp=Math.max(0,Number(actor.hp));
 if(Number.isFinite(Number(actor.maxHp)))record.maxHp=Math.max(1,Number(actor.maxHp));
 if(Number.isFinite(Number(actor.lastWorldBattleDay)))record.lastWorldBattleDay=Math.max(Number(record.lastWorldBattleDay)||0,Math.floor(Number(actor.lastWorldBattleDay)));
 if(Array.isArray(actor.deployedWorldDays))record.deployedWorldDays=[...new Set([
  ...(Array.isArray(record.deployedWorldDays)?record.deployedWorldDays:[]),
  ...actor.deployedWorldDays
 ].map(value=>Math.max(0,Math.floor(Number(value)||0))).filter(value=>value>0))].sort((a,b)=>a-b).slice(-45);
 record.divineWarCooldownUntilTurn=Math.max(Number(record.divineWarCooldownUntilTurn)||0,Number(actor.divineWarCooldownUntilTurn)||0);
 record.divineWarAPLockStartTurn=Math.max(Number(record.divineWarAPLockStartTurn)||0,Number(actor.divineWarAPLockStartTurn)||0);
 record.divineWarAPLockUntilTurn=Math.max(Number(record.divineWarAPLockUntilTurn)||0,Number(actor.divineWarAPLockUntilTurn)||0);
 if(Array.isArray(actor.knownDungeonIds))record.knownDungeonIds=[...new Set(actor.knownDungeonIds.map(String))];
 record.worldRaidState={
  ...(record.worldRaidState||{}),
  tileId:String(actor.tileId||record.worldRaidState?.tileId||record.homeTerritoryId||record.territoryIds?.[0]||""),
  nextDecisionDay:Math.max(1,Math.floor(Number(actor.nextDecisionDay)||1)),
  currentExpeditionId:actor.currentExpeditionId||null,
  raidPartyMemberIds:JSON.parse(JSON.stringify(actor.raidPartyMemberIds||{})),
  warPartyMemberIds:JSON.parse(JSON.stringify(actor.warPartyMemberIds||{})),
  lastDivineWarDeclarationTurn:Math.max(0,Number(actor.lastDivineWarDeclarationTurn)||0)
 };
 if(actor.status==="dead"||Number(actor.hp)<=0)record.status="dead";
 return record;
}
async function pruneRivalDemonLordWorldActors(databaseId,keepIds,progressPrefix="actor-cache-prune"){
 const scheduler=window.WorldRaidScheduler?.ensure(state?.world,state?.day||1);
 if(!scheduler||!databaseId)return 0;
 const keep=new Set((keepIds||[]).map(String));
 // Keep only stale IDs in memory. Actor payloads are looked up one batch at a time
 // and removed immediately after their canonical state is committed to IndexedDB.
 const staleIds=(scheduler.rivalDemonLords||[]).filter(actor=>actor?.id&&!keep.has(String(actor.id))).map(actor=>String(actor.id));
 if(!staleIds.length)return 0;
 updateRivalDemonLordMenuProgress({phase:"starting",stage:progressPrefix,processed:0,total:staleIds.length});
 let evicted=0;
 for(let start=0;start<staleIds.length;start+=50){
  const batchIds=staleIds.slice(start,start+50),batchSet=new Set(batchIds);
  const currentById=new Map();
  for(const actor of scheduler.rivalDemonLords||[]){
   const id=String(actor?.id||"");
   if(batchSet.has(id)&&!currentById.has(id))currentById.set(id,actor);
  }
  const batch=batchIds.map(id=>currentById.get(id)).filter(Boolean);
  if(batch.length!==batchIds.length)
   throw new Error("The rival actor cache changed during eviction; refusing to discard an actor without persisting it.");
  const records=await loadDemonLordRecordsByIds(databaseId,batchIds);
  const byId=new Map(records.map(record=>[String(record.id),record]));
  const updates=batch.map(actor=>{
   const record=byId.get(String(actor.id));
   if(!record)throw new Error("Cannot evict rival actor "+actor.id+": its canonical cohort record is missing.");
   mergeWorldRaidActorIntoDemonLordRecord(record,actor);
   return record;
  });
  await saveDemonLordCohort(databaseId,updates);
  // Only remove actors after the matching records have been durably written.
  scheduler.rivalDemonLords=(scheduler.rivalDemonLords||[]).filter(actor=>!batchSet.has(String(actor?.id||"")));
  evicted+=batch.length;
  updateRivalDemonLordMenuProgress({phase:"starting",stage:progressPrefix,processed:evicted,total:staleIds.length});
  await yieldRivalSchedulerToBrowser();
 }
 return evicted;
}
async function pruneRivalDemonLordActorsForTurn(globalTurn){
 const index=state?.world?.demonLordCohorts,databaseId=index?.databaseId||index?.storageSetId;
 if(!index?.ready||!databaseId)return 0;
 const due=getRivalDemonLordDueSubCohort(globalTurn),pinned=collectPinnedRivalDemonLordIds();
 return pruneRivalDemonLordWorldActors(databaseId,[...due.ids,...pinned],"cohort-cache-prune");
}
async function ensureWorldRivalDemonLordActors(day=state?.day||1,globalTurn=state?.globalTurn||1){
 const index=state?.world?.demonLordCohorts;
 if(!state?.started||!state.world||!index?.ready||!(index.databaseId||index.storageSetId)||!window.WorldRaidScheduler)
  return {registered:0,missing:0,rivalDemonLordIds:[],subCohortId:""};
 const databaseId=index.databaseId||index.storageSetId,due=getRivalDemonLordDueSubCohort(globalTurn);
 const pinned=collectPinnedRivalDemonLordIds(),keepIds=[...new Set([...due.ids,...pinned])];
 await pruneRivalDemonLordWorldActors(databaseId,keepIds,"actor-cache-prune");
 const scheduler=window.WorldRaidScheduler.ensure(state.world,day);
 const knownIds=new Set(Object.values(index.subCohortIds||{}).flat().map(String));
 const registeredIds=new Set((scheduler.rivalDemonLords||[]).map(actor=>String(actor?.id||"")));
 const requestedIds=[...new Set(keepIds)].filter(id=>knownIds.has(String(id)));
 const missingIds=requestedIds.filter(id=>!registeredIds.has(id));
 let registered=0;
 updateRivalDemonLordMenuProgress({phase:"starting",stage:"actor-cache-loading",subCohortId:due.subCohortId,processed:0,total:missingIds.length});
 for(let start=0;start<missingIds.length;start+=50){
  await yieldRivalSchedulerToBrowser();
  const batchIds=missingIds.slice(start,start+50);
  const records=await loadDemonLordRecordsByIds(databaseId,batchIds);
  const actors=records.map(record=>buildRivalDemonLordWorldRaidActor(record,day));
  registered+=registerWorldRivalDemonLordActors(actors,day);
  updateRivalDemonLordMenuProgress({phase:"starting",stage:"actor-cache-loading",subCohortId:due.subCohortId,
   processed:Math.min(start+batchIds.length,missingIds.length),total:missingIds.length});
 }
 return {registered,missing:missingIds.length,rivalDemonLordIds:due.ids,subCohortId:due.subCohortId,pinnedRivalDemonLordIds:pinned};
}
function expeditionNpcDispatch(options={},kind="adventurer"){
 if(!state?.started||!state.world)throw new Error("Start a world before dispatching an NPC expedition.");
 const registry=state.dungeonState?.world?.order?.namedAdventurers;
 const party=options.partyId?registry?.parties?.[options.partyId]:null;
 const countryId=options.countryId||party?.countryId||null;
 const country=countryId?state.world.countries?.countries?.find(item=>String(item.id)===String(countryId)):null;
 const members=Array.isArray(options.members)?options.members:(party?.memberIds||[]).map(id=>registry?.adventurers?.[id]||registry?.governmentHeads?.[id]).filter(Boolean);
 const originTileId=options.originTileId||getCountryAnchorTerritory(countryId);
 if(!originTileId)throw new Error("The expedition needs a valid origin territory.");
 return window.WorldExpeditions.dispatchNPC(state.world,tiles,{
  ...options,kind,day:options.day??state.day,partyId:options.partyId||null,
  countryId,faction:options.faction||country?.factionAlignment||null,
  name:options.name||party?.name||"Adventurer Expedition",members,originTileId
 });
}
window.FantasyWorldExpeditions=Object.freeze({
 dispatchAdventurerParty:options=>expeditionNpcDispatch(options,"adventurer"),
 dispatchRivalDemonLord:options=>expeditionNpcDispatch(options,"rival_demon_lord"),
 dispatchNpcExpedition:options=>expeditionNpcDispatch(options,options?.kind||"npc"),
 getExpeditions:()=>state?.world?.expeditions?Object.values(state.world.expeditions.parties).map(item=>JSON.parse(JSON.stringify(item))):[],
 getVisibleMarkers:()=>state?.world?window.WorldExpeditions.getVisibleMarkers(state.world,state.day):[],
 canReceiveNewDestination:(expeditionId,day=state?.day)=>{const item=state?.world?.expeditions?.parties?.[expeditionId];return window.WorldExpeditions.canReceiveNewDestination(item,day);},
 completeEncounter:(encounterId,options={})=>window.WorldExpeditions.completeEncounter(state.world,encounterId,{...options,day:options.day??state.day}),
 recordRaidEvent:recordWorldRaidEvent,
 resolveRaidOperation:resolveWorldRaidOperation,
 registerDungeon:registerWorldDungeon,
 registerAdventurerParty:registerWorldAdventurerParty,
 registerRivalDemonLord:registerWorldRivalDemonLord,
 getRaidSchedulerState:()=>state?.world?.expeditions?.scheduler?JSON.parse(JSON.stringify(state.world.expeditions.scheduler)):null
});
window.FantasyWars=Object.freeze({
 declareDivineWar:(targetType,targetId)=>{
  if(!state?.started||!window.WarManagement)throw new Error("War management is not initialized.");
  const war=window.WarManagement.declareDemonLordWar(state.world,{
   turn:state.globalTurn||1,declaringLord:state.dungeonState.player,
   targetType,target:{id:String(targetId)}
  });
  syncWorldRaidStateToDungeon();renderGame();return war;
 },
 declareHumanWar:(kind,attackingCountryId,defendingId)=>{
  if(!state?.started||!window.WarManagement)throw new Error("War management is not initialized.");
  const registry=state.dungeonState?.world?.order?.namedAdventurers;
  const attacker=registry?.countries?.[String(attackingCountryId)];
  const defender=kind==="human_human"?registry?.countries?.[String(defendingId)]:{id:String(defendingId)};
  const war=window.WarManagement.declareHumanWar(state.world,{
   turn:state.globalTurn||1,kind,attackingCountry:attacker,defendingTarget:defender
  });
  syncWorldRaidStateToDungeon();renderGame();return war;
 },
 offerWhitePeace:(warId,side,offer)=>{
  const result=window.WarManagement.offerWhitePeace(state.world,warId,side,offer,state.globalTurn||1);
  syncWorldRaidStateToDungeon();return result;
 },
 getPendingDemonLordSurrenders:()=>{
  if(!window.WorldRaidScheduler||!state?.world)return [];
  return window.WorldRaidScheduler.getPendingDemonLordSurrenders(state.world,state.day||1);
 },
 offerDemonLordSurrender:(targetLordId)=>{
  if(!state?.started||!window.WorldRaidScheduler)throw new Error("The world raid scheduler is not initialized.");
  const target=state.world?.expeditions?.scheduler?.rivalDemonLords?.find(item=>String(item.id)===String(targetLordId));
  if(!target||target.status!=="active")throw new Error("That identified Demon Lord is no longer available to receive a surrender offer.");
  const offer=window.WorldRaidScheduler.offerDemonLordSurrender(state.world,state.dungeonState,"player",String(target.id),{
   source:"diplomacy",day:state.day||1
  });
  const accept=window.WorldRaidScheduler.rivalAcceptsDemonLordSurrender(target,state.dungeonState.player,{day:state.day||1});
  let result;
  try{
   result=window.WorldRaidScheduler.resolveDemonLordSurrenderOffer(state.world,state.dungeonState,offer.id,accept,state.day||1);
  }catch(error){
   if(offer.status==="pending")throw error;
   result={accepted:accept,offer,message:String(error?.message||error)};
  }
  syncWorldRaidStateToDungeon();renderGame();window.DiplomacyUI?.render();
  return { ...result,message:result.accepted
   ?target.name+" accepted your surrender. You became an A-rank Vassal."
   :target.name+" declined your surrender and executed your Demon Lord." };
 },
 resolveDemonLordSurrenderOffer:(offerId,accept)=>{
  if(!state?.started||!window.WorldRaidScheduler)throw new Error("The world raid scheduler is not initialized.");
  const frame=$('dungeonFrame')?.contentWindow;
  if(frame?.getDungeonState)state.dungeonState=frame.getDungeonState()||state.dungeonState;
  const result=window.WorldRaidScheduler.resolveDemonLordSurrenderOffer(
   state.world,state.dungeonState,String(offerId),accept===true,state.day||1,{
    onResolved:offer=>{
     frame?.postMessage({
      type:"dungeon-demon-lord-surrender-resolved",offerId:String(offer.id),accepted:offer.accepted===true
     },"*");
    }
   }
  );
  syncWorldRaidStateToDungeon();renderWarManagementPanel();renderGame();
  window.DiplomacyUI?.render();
  if($("game")?.classList.contains("active"))drawMap("game");
  return result;
 },
 respondWhitePeace:(warId,offerId,side,accept)=>{
  const registry=state.dungeonState?.world?.order?.namedAdventurers;
  const result=window.WarManagement.respondWhitePeace(state.world,warId,offerId,side,accept,state.globalTurn||1,{registry,onPartyTransferred:party=>window.GameEngine.assignPartyToCountryGuild(state,party)});
  syncWorldRaidStateToDungeon();renderGame();return result;
 },
 createTerritoryGroup:(territoryIds,vassalId,options={})=>{
  const engine=$('dungeonFrame')?.contentWindow?.GameEngine;
  if(!engine||!state?.dungeonState)throw new Error("The Demon Lord state is not available.");
  const group=engine.createPlayerTerritoryGroup(state.dungeonState,territoryIds,vassalId,options);
  syncWorldRaidStateToDungeon();renderGame();return group;
 },
 stationTerritoryOverseer:(vassalId,territoryId)=>{
  const engine=$('dungeonFrame')?.contentWindow?.GameEngine;
  if(!engine||!state?.dungeonState)throw new Error("The Demon Lord state is not available.");
  const group=engine.stationPlayerTerritoryOverseer(state.dungeonState,vassalId,territoryId);
  syncWorldRaidStateToDungeon();renderGame();return group;
 },
 startUrbanAssault:(territoryId)=>{
  if(!state?.started||!window.WarManagement)throw new Error("War management is not initialized.");
  const tileId=String(territoryId||"");
  const countryId=String(state.world?.countries?.territoryCountry?.[tileId]||"");
  const feature=String(state.world?.tileSets?.[tileId]||"").toLowerCase();
  if(!["city","town","port","castle","capital"].includes(feature))throw new Error("Choose a city, town, port, castle, or capital.");
  const playerId=String(state.dungeonState?.player?.id||"player");
  const turn=Math.max(1,Number(state.globalTurn)||1);
  const war=Object.values(window.WarManagement.ensure(state.world,turn).records).find(item=>
   item.status==="active"&&item.kind==="divine_human_country"&&String(item.attacker?.demonLordId)===playerId&&
   String(item.defender?.countryId)===countryId);
  if(!war)throw new Error("Declare divine war against the settlement's country before beginning an urban assault.");
  if(turn<=Number(war.graceUntilTurn||0))throw new Error("The war grace period must end before the assault begins.");
  const country=state.dungeonState?.world?.order?.namedAdventurers?.countries?.[countryId];
  if(!country)throw new Error("The settlement's owning country record is unavailable.");
  const tile=tiles.find(item=>String(item.id)===tileId);
  const site={id:"urban-settlement-"+tileId,tileId,name:feature.replaceAll("_"," ").replace(/\\b\\w/g,ch=>ch.toUpperCase()),
   feature,population:Number(state.world?.population?.territoryPopulation?.[tileId]??state.world?.population?.byTerritory?.[tileId])||
    Math.max(100,Math.floor((Number(country.currentPopulation)||10000)/Math.max(1,Number(country.territoryIds?.length)||20))),
   ownerCountryId:countryId};
  const members=[];
  for(const partyId of country.partyIds||[]){
   const party=state.dungeonState?.world?.order?.namedAdventurers?.parties?.[partyId];
   if(!party||party.status!=="active")continue;
   for(const memberId of party.memberIds||[]){
    const member=state.dungeonState?.world?.order?.namedAdventurers?.adventurers?.[memberId];
    if(member&&member.status==="active"&&Number(member.hp??1)>0)members.push({...member,partyId:party.id,countryId});
   }
  }
  const defenders=members.slice(0,80);
  syncWorldRaidStateToDungeon();
  $('dungeonFrame')?.contentWindow?.postMessage({type:"start-urban-assault",options:{
   site,countryId,warId:war.id,defenders,defenderCount:Math.max(12,defenders.length||12),
   defenderLevel:Math.max(10,Math.floor(Number(country.militaryExperience)||10)),defenderRank:"E"
  }},"*");
  return {status:"starting",warId:war.id,territoryId:tileId,defenderCount:defenders.length||12};
 },
 resolvePlayerConquestChoice:(choiceId,territoryChoice,vassalId=null)=>{
  if(!state?.started||!window.WorldRaidScheduler)throw new Error("The world raid scheduler is not initialized.");
  const result=window.WorldRaidScheduler.resolvePendingConquestChoice(
   state.world,state.dungeonState,String(choiceId),String(territoryChoice||"absorb"),vassalId,state.day||1
  );
  syncWorldRaidStateToDungeon();renderWarManagementPanel();renderGame();
  if($("game").classList.contains("active"))drawMap("game");
  return result;
 },
 resolveUrbanAssault:(options={})=>{
  const pending=state?.pendingUrbanAssault||null;
  const assault=options.assault||pending;
  if(!assault)throw new Error("There is no completed urban assault awaiting settlement.");
  const registry=state.dungeonState?.world?.order?.namedAdventurers;
  const country=registry?.countries?.[String(assault.countryId||options.countryId||"")];
  if(!country)throw new Error("The settlement's owning country record is unavailable.");
  const player=state.dungeonState?.player;
  const claim=options.claimTerritory===true||options.choice==="occupy";
  const result=window.WarManagement.resolveUrbanAssault(state.world,{
   ...options,site:assault.site,territoryId:assault.territoryId,countryId:assault.countryId,
   ownerCountry:country,attackerWon:assault.attackerWon===true,
   claimingDemonLordId:claim?String(player?.id||"player"):null,
   demonLordRecord:claim?player:null,registry
  });
  if(result.territoryChanged&&assault.warId){
   window.WarManagement.recordTerritoryChange(state.world,assault.warId,{
    territoryId:result.territoryId,fromOwnerId:assault.countryId,toOwnerId:assault.countryId,
    fromAlignment:"neutral",toAlignment:result.toAlignment||"chaos"
   },state.globalTurn||1);
  }
  if(result.territoryChanged&&result.claimingDemonLordId&&window.WorldRaidScheduler){
   window.WorldRaidScheduler.registerDungeon(state.world,{
    id:"dungeon-"+result.claimingDemonLordId+"-"+result.territoryId,tileId:result.territoryId,
    name:assault.site.name+" Dungeon",ownerCountryId:assault.countryId,ownerFaction:"chaos",
    ownerDemonLordId:result.claimingDemonLordId,rank:"E",resourceImpact:100,xpZone:false,
    lootPotential:25,publicKnowledge:true
   });
  }
  state.pendingUrbanAssault=null;
  $('urbanAssaultModal').style.display="none";
  $('dungeonFrame')?.contentWindow?.postMessage({type:"urban-assault-settled",result},"*");
  syncWorldRaidStateToDungeon();renderGame();drawMap('game');
  return result;
 },
 getWars:()=>Object.values(window.WarManagement.ensure(state.world,state.globalTurn||1).records).map(war=>JSON.parse(JSON.stringify(war)))
});
function escapeCharacterOptionText(value){return String(value??"").replace(/[&<>"']/g,char=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[char]));}
function refreshCharacterContinue(){
 const name=String($('characterName')?.value||'').trim();
 const gender=document.querySelector('input[name="characterGender"]:checked')?.value||'';
 const button=$('characterContinue');
 if(button)button.disabled=!(name.length>0&&['Male','Female'].includes(gender));
}
function beginCharacterCreation(){
 show('character');
 $('characterName').value=pendingPlayerProfile?.name||'';
 document.querySelectorAll('input[name="characterGender"]').forEach(input=>{input.checked=input.value===(pendingPlayerProfile?.gender||'');});
 refreshCharacterContinue();
}
function continueCharacterCreation(){
 const name=String($('characterName')?.value||'').trim();
 const gender=document.querySelector('input[name="characterGender"]:checked')?.value||'';
 if(!name){$('characterName')?.focus();refreshCharacterContinue();return;}
 if(!['Male','Female'].includes(gender)){refreshCharacterContinue();return;}
 pendingPlayerProfile={name,gender};
 beginSetup();
}
function beginSetup(){if(!mapReady)return;state={version:7,faction:'Chaos',seed:Math.floor(Math.random()*1e9),started:false,playerProfile:pendingPlayerProfile?{...pendingPlayerProfile}:null};pendingStart=null;selectedTileId=null;mapViews.setup={scale:1,ox:0,oy:0};$('claimTerritoryBtn').hidden=true;show('setup');drawMap('setup')}
function buildTestOwnership(startId,seed){
 const sizes=[300,350,400,450,500,550,600,450,400,350,300,350];
 const rand=(()=>{let x=(seed>>>0)||1;return ()=>{x^=x<<13;x^=x>>>17;x^=x<<5;return (x>>>0)/4294967296}})();
 const byId=new Map(tiles.map((t,i)=>[t.id,i]));
 const startIndex=byId.get(startId);
 if(startIndex===undefined)throw new Error('Starting territory is missing from the atlas.');
 const seedIndices=[startIndex];
 while(seedIndices.length<sizes.length){
  let best=-1,bestDistance=-1;
  for(let i=0;i<tiles.length;i++){
   if(seedIndices.includes(i))continue;
   const t=tiles[i];let nearest=Infinity;
   for(const si of seedIndices){const dx=t.cx-tiles[si].cx,dy=t.cy-tiles[si].cy;nearest=Math.min(nearest,dx*dx+dy*dy)}
   if(nearest>bestDistance){bestDistance=nearest;best=i}
  }
  if(best<0)throw new Error('Could not place all Demon Lord cluster seeds.');
  seedIndices.push(best);
 }
 const owners={},claimed=new Set(),clusterSeeds=[];
 for(let c=0;c<sizes.length;c++){
  const seedIndex=seedIndices[c],frontier=[seedIndex],queued=new Set([seedIndex]);let placed=0;
  while(placed<sizes[c]){
   if(!frontier.length){
    let next=-1,nearest=Infinity;
    for(let i=0;i<tiles.length;i++)if(!claimed.has(i)){
     const dx=tiles[i].cx-tiles[seedIndex].cx,dy=tiles[i].cy-tiles[seedIndex].cy,d=dx*dx+dy*dy;
     if(d<nearest){nearest=d;next=i}
    }
    if(next<0)throw new Error('Not enough unassigned territories for Demon Lord clusters.');
    frontier.push(next);queued.add(next);
   }
   const pick=Math.floor(rand()*frontier.length),idx=frontier[pick];
   frontier[pick]=frontier[frontier.length-1];frontier.pop();queued.delete(idx);
   if(claimed.has(idx))continue;
   claimed.add(idx);owners[tiles[idx].id]=idx===startIndex?'you':'chaos';placed++;
   for(const id of tiles[idx].neighbors){const ni=byId.get(id);if(ni!==undefined&&!claimed.has(ni)&&!queued.has(ni)){frontier.push(ni);queued.add(ni)}}
  }
  clusterSeeds.push({territoryId:tiles[seedIndex].id,size:sizes[c]});
 }
 const tileSets=generateWorldTileSets(seed);
 const countries=generateCountries(seed,tileSets);
 const orderIds=new Set();
 // Every city and port outside Demon Lord territory belongs to ORDER.
 // This is intentionally uncapped: city/port ownership takes priority over a fixed faction quota.
 const orderCityPortIds=tiles.filter(t=>['city','port'].includes(tileSets[t.id])&&!['you','chaos'].includes(owners[t.id])).map(t=>t.id);
 for(const id of orderCityPortIds){owners[id]='order';orderIds.add(id)}
 // Only when no eligible city or port exists, seed ORDER on ten unclaimed towns.
 if(orderIds.size===0){
  const townCandidates=tiles.filter(t=>tileSets[t.id]==='town'&&!owners[t.id]).map(t=>t.id);
  for(let i=townCandidates.length-1;i>0;i--){const j=Math.floor(rand()*(i+1));[townCandidates[i],townCandidates[j]]=[townCandidates[j],townCandidates[i]]}
  if(townCandidates.length<10)throw new Error('Not enough unclaimed town territories to place the 10 fallback ORDER territories.');
  for(const id of townCandidates.slice(0,10)){owners[id]='order';orderIds.add(id)}
 }
 const chaosCount=Object.values(owners).filter(v=>v==='chaos'||v==='you').length;
 const orderCount=orderIds.size;
 const neutralCount=TILE_TARGET-chaosCount-orderCount;
 if(chaosCount!==5000)throw new Error('Ownership allocation mismatch: '+chaosCount+' Demon Lord territories.');
 const world={schemaVersion:2,mapId:MAP_ID,territoryCount:TILE_TARGET,landThreshold:LAND_THRESHOLD,distribution:'city-port-order-v2',counts:{demonLord:chaosCount,neutral:neutralCount,order:orderCount},clusterSeeds,owners,tileSets,tileSetVersion:2,countries};
 world.population=assignWorldPopulation(world);
 assignCountryStatistics(world);
 return world;
}

async function initializeRivalDemonLordCohorts(){
 if(!state?.started||!state.world)return null;
 const existing=state.world.demonLordCohorts;
 if(existing?.ready&&(existing.databaseId||existing.storageSetId))return existing;
 if(existing?.status==="failed")throw new Error(existing.error||"Rival Demon Lord initialization previously failed.");
 if(demonLordCohortInitializationPromise)return demonLordCohortInitializationPromise;
 demonLordCohortInitializationPromise=(async()=>{
  const generator=window.DemonLordSimulation,dungeonWindow=$("dungeonFrame")?.contentWindow,engine=dungeonWindow?.GameEngine;
  if(!generator?.generateCohorts||typeof engine?.createDemonLordLeadershipProfile!=="function")
   throw new Error("The Demon Lord cohort generator or personality system is unavailable.");
  const territoryIds=tiles.filter(tile=>state.world.owners?.[tile.id]==="chaos").map(tile=>String(tile.id));
  const atlas=state.world.countries,countryById=new Map((atlas?.countries||[]).map(country=>[String(country.id),country]));
  const originByTerritory={};
  for(const territoryId of territoryIds){
   const countryId=String(atlas?.territoryCountry?.[territoryId]||""),country=countryById.get(countryId);
   if(!country?.origin)throw new Error("Cannot generate Demon Lord names: home territory "+territoryId+" has no country with a valid cultural origin.");
   originByTerritory[territoryId]=String(country.origin);
  }
  const terrainByTerritory=Object.fromEntries(territoryIds.map(id=>[
   String(id),String(tiles.find(tile=>String(tile.id)===String(id))?.terrain||"plains")
  ]));
  const characterNameData=dungeonWindow?.GameCharacterNameData||
   (dungeonWindow?.GameCharacterNameDataReady?await dungeonWindow.GameCharacterNameDataReady:null);
  if(!characterNameData)throw new Error("Cannot generate Demon Lord names: the origin-specific character-name data has not loaded.");
  const setId=makeDemonLordDatabaseId("runtime_"+state.seed);holdDemonLordDatabase(setId);
  state.world.demonLordCohorts={schemaVersion:3,ready:false,status:"generating",databaseId:null,storageSetId:null,activeDemonLordCount:territoryIds.length,cohortCounts:{A:0,B:0,C:0},subCohortCounts:{A1:0,A2:0,A3:0,B1:0,B2:0,B3:0,C1:0,C2:0,C3:0}};
  updateRivalDemonLordMenuProgress({phase:"generating",processed:0,total:territoryIds.length});
  renderGame();
  const generated=await generator.generateCohorts({
   territoryIds,seed:state.seed,databaseId:setId,batchSize:50,day:state.day||1,globalTurn:Math.max(1,Number(state.globalTurn)||1),
   terrainByTerritory,
   creatureDefinitions:engine.catalogs?.characterTemplates||{},
   originByTerritory,characterNameData,
   createLeadershipProfile:id=>engine.createDemonLordLeadershipProfile(state.seed,id,state.day||1),
   onProgress:progress=>{
    const status=$("topStatus");
    if(status)status.textContent="Creating rival Demon Lords · "+progress.processed.toLocaleString()+" / "+progress.total.toLocaleString();
    updateRivalDemonLordMenuProgress({...progress,phase:"generating"});
   }
  });
  updateRivalDemonLordMenuProgress({phase:"persisting",processed:generated.records.length,total:generated.records.length});
  await writeDemonLordDatabase(setId,generated.records);
  generated.index.databaseId=setId;generated.index.storageSetId=setId;
  state.world.demonLordCohorts=generated.index;
  state.world.demonLordCohorts.initializedAtGlobalTurn=Number(state.globalTurn)||1;
  updateRivalDemonLordMenuProgress({phase:"starting",stage:"actor-cache-preparing",globalTurn:Math.max(1,Number(state.globalTurn)||1)});
  await processRivalDemonLordCohorts(Math.max(1,Number(state.globalTurn)||1));
  renderGame();
  if($("game")?.classList.contains("active"))drawMap("game");
  return state.world.demonLordCohorts;
 })().catch(error=>{
  if(state?.world)state.world.demonLordCohorts={...(state.world.demonLordCohorts||{}),schemaVersion:1,ready:false,status:"failed",error:String(error?.message||error)};
  updateRivalDemonLordMenuProgress({phase:"failed",error:String(error?.message||error)});
  renderGame();
  console.error("Rival Demon Lord generation failed:",error);
  alert("Rival Demon Lord initialization failed: "+String(error?.message||error)+". The game clock and saving remain disabled to avoid an incomplete world.");
  throw error;
 }).finally(()=>{demonLordCohortInitializationPromise=null;});
 return demonLordCohortInitializationPromise;
}

function startGame(){
 if(!pendingStart)return;
 const startId=pendingStart.id,seed=state.seed;
 const claim=$('claimTerritoryBtn');if(claim)claim.hidden=true;
 state={version:7,faction:'Chaos',level:1,ap:100,apMax:100,day:1,turn:1,territory:pendingStart.region+' · '+pendingStart.id,seed,startTerritoryId:startId,created:new Date().toISOString(),started:true,playerProfile:pendingPlayerProfile?{...pendingPlayerProfile}:null,world:null};
 $('gameMapWrap').insertBefore($('worldMap'),$('gameMapWrap').firstChild);mapViews.game={scale:1,ox:0,oy:0};
 // Keep the map screen hidden while all synchronous world calculations run.
 show('generating');
 setTimeout(()=>{
  try{
   state.world=buildTestOwnership(startId,seed);
   state.world.demonLordCohorts={schemaVersion:2,ready:false,status:"initializing",databaseId:null,storageSetId:null,activeDemonLordCount:4999,cohortCounts:{A:0,B:0,C:0}};
   window.WorldExpeditions?.ensure(state.world,1);
    window.DungeonMasterSystem?.ensure(state.world,{day:1});
   countryBorderPath=null;
   renderGame();
   show('game');
   // Paint the completed world immediately; build the country linework afterward
   // so border processing cannot delay the map appearing.
   try{drawMap('game')}catch(drawError){console.error('Initial world map draw failed:',drawError)}
   sendDungeonInit();
   setTimeout(()=>{try{buildCountryBorderPath();if($('game').classList.contains('active'))drawMap('game')}catch(error){console.error('Country border rendering failed:',error)}},80);
  }catch(error){
   state.started=false;state.world=null;
   console.error('World generation failed:',error);
   alert('The world could not be generated: '+error.message+'. Please return to the territory selection screen and try again.');
   show('setup');
  }
 },40);
}
function renderWarManagementPanel(){
 const panel=$("warManagementPanel"),groupPanel=$("territoryGroupingPanel");
 if(!panel&&!groupPanel)return;
 if(!state?.started||!window.WarManagement){
  if(panel)panel.innerHTML="";
  if(groupPanel)groupPanel.innerHTML="";
  return;
 }
 const turn=Math.max(1,Math.floor(Number(state.globalTurn)||((Math.max(1,Number(state.day)||1)-1)*3+(Number(state.turn)||1))));
 const world=state.world||{},player=state.dungeonState?.player||{};
 const registry=state.dungeonState?.world?.order?.namedAdventurers||{};
 const wars=Object.values(window.WarManagement.ensure(world,turn).records||{});
 const active=wars.filter(war=>war.status==="active");
 const rivals=world.expeditions?.scheduler?.rivalDemonLords||[];
 const targetOptions=[
  ...rivals.filter(lord=>lord.status!=="dead"&&String(lord.id)!=="player").map(lord=>({value:"demon_lord|"+lord.id,label:"Demon Lord · "+(lord.name||lord.id)})),
  ...Object.values(registry.countries||{}).filter(country=>country&&String(country.factionAlignment||"").toLowerCase()!=="chaos").map(country=>({value:"human_country|"+country.id,label:"Human country · "+(country.name||country.id)}))
 ];
 const owned=(player.territoryIds||[player.territory?.id].filter(Boolean)).map(String);
 const groups=window.WarManagement.ensureTerritoryGroups({
  level:player.level,territoryIds:owned,territoryGroups:player.territoryGroups
 });
 const vassals=(state.dungeonState?.vassals||[]).filter(v=>{
  const status=String(v.status||"loyal").toLowerCase();
  return !["dead","defeated","captured","imprisoned","released","retired","inactive"].includes(status)&&Number(v.hp??v.maxHp??1)>0;
 });
 const groupRows=groups.map(group=>{
  const stationed=vassals.filter(v=>group.territoryIds.includes(String(v.stationTerritoryId||v.territoryId||v.assignedTerritoryId||"")));
  return '<div class="wm-group"><b>'+escapeCharacterOptionText(group.id==="main"?"Main territory group":group.id)+'</b><span>'+group.territoryIds.length+' territory/tile(s): '+group.territoryIds.map(escapeCharacterOptionText).join(", ")+'</span><span>Overseers: '+(stationed.map(v=>escapeCharacterOptionText(v.name||v.id)).join(", ")||"None")+'</span><span>Unsupervised: '+(group.unsupervisedSinceDay==null?"No":("since day "+group.unsupervisedSinceDay))+'</span></div>';
 }).join("");
 const warRows=active.map(war=>{
  const side=(seat)=>seat?.type==="demon_lord"?"Demon Lord "+(seat.demonLordId||""):"Country "+(seat?.countryId||"");
  const remaining=war.endsTurn==null?"Ongoing":Math.max(0,war.endsTurn-turn+1)+" turn(s) remaining";
  return '<div class="wm-war"><b>'+escapeCharacterOptionText(war.kind.replaceAll("_"," "))+'</b><span>'+escapeCharacterOptionText(side(war.attacker))+' vs '+escapeCharacterOptionText(side(war.defender))+'</span><span>'+escapeCharacterOptionText(remaining)+' · '+escapeCharacterOptionText(war.id)+'</span><span>Parties deployed: '+window.WarManagement.countDeployedWarParties(world,war.id,"attacker",turn)+' / '+window.WarManagement.countDeployedWarParties(world,war.id,"defender",turn)+' (max 10 per side)</span></div>';
 }).join("");
 const status=player.level<10?"Divine war declarations unlock at Demon Lord level 10.":"Your Demon Lord can declare divine war.";
 const targetHtml=targetOptions.length?targetOptions.map(item=>'<option value="'+escapeCharacterOptionText(item.value)+'">'+escapeCharacterOptionText(item.label)+'</option>').join(""):'<option value="">No known targets</option>';
 const territoryOptions=owned.map(id=>'<option value="'+escapeCharacterOptionText(id)+'">'+escapeCharacterOptionText(id)+'</option>').join("");
 const ungrouped=owned.filter(id=>!groups.some(group=>group.id!=="main"&&group.territoryIds.includes(id)));
 const splitOptions=ungrouped.length>1?ungrouped.map(id=>'<option value="'+escapeCharacterOptionText(id)+'">'+escapeCharacterOptionText(id)+'</option>').join(""):'<option value="">No main-group territory available to split</option>';
 const vassalOptions=vassals.map(v=>'<option value="'+escapeCharacterOptionText(v.id)+'">'+escapeCharacterOptionText(v.name||v.id)+'</option>').join("");
 const multiplier=window.WarManagement.territoryGroupAPMultiplier({territoryIds:owned,territoryGroups:groups});
 const playerId=String(player.id||"player");
 const urbanTargets=active.filter(war=>war.kind==="divine_human_country"&&
   String(war.attacker?.demonLordId||"")===playerId&&turn>Number(war.graceUntilTurn||0))
  .flatMap(war=>{
   const countryId=String(war.defender?.countryId||"");
   const country=registry.countries?.[countryId]||
    (world.countries?.countries||[]).find(item=>String(item.id)===countryId)||null;
   const territoryIds=[...new Set([
    ...((country?.territoryIds||[]).map(String)),
    ...Object.entries(world.countries?.territoryCountry||{}).filter(([,owner])=>String(owner)===countryId).map(([tileId])=>String(tileId))
   ])];
   return territoryIds.map(territoryId=>({
    warId:war.id,territoryId,countryId,
    feature:String(world.tileSets?.[territoryId]||"").toLowerCase(),
    name:(String(world.tileSets?.[territoryId]||"settlement").replaceAll("_"," ")+" · "+territoryId)
   }));
  }).filter(item=>["city","town","port","castle","capital"].includes(item.feature));
 const uniqueUrbanTargets=[...new Map(urbanTargets.map(item=>[item.territoryId,item])).values()];
 const urbanHtml=uniqueUrbanTargets.map(item=>'<option value="'+escapeCharacterOptionText(item.territoryId)+'">'+escapeCharacterOptionText(item.name)+'</option>').join("");
 const pendingConquestChoices=Object.values(world.expeditions?.scheduler?.pendingConquestChoices||{})
  .filter(choice=>choice&&String(choice.victoriousDemonLordId)===playerId);
 const playerConquestRecord={...player,vassals};
 const conquestDecisionRows=pendingConquestChoices.map(choice=>{
  const choiceId=String(choice.id);
  const validOverseers=vassals.filter(vassal=>
   window.WarManagement.canRetainDividedTerritories(playerConquestRecord,choice.territoryIds,{
    vassalId:String(vassal.id),day:Math.max(1,Number(state.day)||1)
   })
  );
  const divideOption=validOverseers.length
   ?'<option value="divided">Keep territories divided</option>':'';
  const overseerSelect=validOverseers.length
   ?'<select id="wmConquestVassal-'+escapeCharacterOptionText(choiceId)+'">'+validOverseers.map(vassal=>
     '<option value="'+escapeCharacterOptionText(vassal.id)+'">'+escapeCharacterOptionText(vassal.name||vassal.id)+'</option>'
    ).join("")+'</select>'
   :'';
  return '<div class="wm-conquest"><b>'+escapeCharacterOptionText(choice.defeatedLordName||choice.defeatedLordId)+'</b>'+
   '<span>Defeated Demon Lord · '+escapeCharacterOptionText((choice.territoryIds||[]).length)+' territory/territories transferred</span>'+
   '<div class="wm-row"><select id="wmConquestMode-'+escapeCharacterOptionText(choiceId)+'">'+
    '<option value="absorb">Absorb into my domain</option>'+divideOption+
   '</select>'+overseerSelect+
   '<button type="button" data-wm-conquest="'+escapeCharacterOptionText(choiceId)+'">Finalize conquest</button></div>'+
   '</div>';
 }).join("");
 const sharedStyles='<style>#warManagementPanel,#territoryGroupingPanel{margin:14px 0 28px;padding:16px;border:1px solid #334650;border-radius:12px;background:#111b21;color:#e6edf0}#warManagementPanel h2,#territoryGroupingPanel h2{margin:0 0 10px}#warManagementPanel h3,#territoryGroupingPanel h3{margin:14px 0 7px}#warManagementPanel p,#warManagementPanel small,#territoryGroupingPanel p,#territoryGroupingPanel small{color:#aebdc4}#warManagementPanel .wm-row,#territoryGroupingPanel .wm-row{display:flex;gap:8px;flex-wrap:wrap;margin:8px 0}#warManagementPanel select,#warManagementPanel input,#territoryGroupingPanel select,#territoryGroupingPanel input{min-width:150px;padding:8px;background:#1c2a31;color:#fff;border:1px solid #465c67;border-radius:6px}#warManagementPanel button,#territoryGroupingPanel button{padding:8px 12px}#warManagementPanel .wm-war,#warManagementPanel .wm-conquest,#territoryGroupingPanel .wm-group{display:grid;gap:4px;padding:10px 0;border-top:1px solid #334650}#warManagementPanel .wm-muted,#territoryGroupingPanel .wm-muted{font-size:.88rem;color:#aebdc4}</style>';
 if(panel){
  panel.innerHTML=sharedStyles+
   '<h2>War Management</h2>'+
   '<p>Divine wars use the Evil God rules. Each side may deploy up to 10 parties simultaneously; troops within those parties are uncapped. Ordinary raids keep their existing limits.</p>'+
   '<div class="wm-row"><select id="wmTarget">'+targetHtml+'</select><button id="wmDeclare" '+(player.level<10||!targetOptions.length?"disabled":"")+' type="button">Declare Divine War</button></div><div class="wm-muted">'+escapeCharacterOptionText(status)+'</div>'+
   '<h3>Urban assaults</h3><p>During your divine war against a human country, choose a city, town, port or castle to attack on a 10×10 tactical map.</p>'+
   (uniqueUrbanTargets.length?'<div class="wm-row"><select id="wmUrbanTarget">'+urbanHtml+'</select><button id="wmUrbanStart" type="button">Assault settlement</button></div>':'<p class="wm-muted">No eligible settlements are currently available under an active divine war.</p>')+
   (conquestDecisionRows?'<h3>Pending conquest decisions</h3><p class="wm-muted">Choose how to settle the defeated Lord’s territories. Divide is shown only when level 5 and a separate living Vassal overseer are available.</p>'+conquestDecisionRows:'')+
   '<h3>Active wars</h3>'+(warRows||'<p class="wm-muted">There are no active wars recorded in this world.</p>')+
   '<p id="wmFeedback" class="wm-muted" aria-live="polite"></p>';
 }
 if(groupPanel){
  groupPanel.innerHTML=sharedStyles+
   '<h2>Territory groups</h2><p>Level 5 unlocks grouping. Every group, including the main group, needs a living stationed Vassal. An unsupervised group merges after seven days and loses its troops.</p>'+
   '<p><b>Effective AP multiplier:</b> '+Math.round(multiplier*100)+'%</p>'+
   (player.level<5?'<p class="wm-muted">Territory grouping unlocks at level 5.</p>':
   '<div>'+groupRows+'</div>'+
   '<div class="wm-row"><select id="wmStationTerritory">'+territoryOptions+'</select><select id="wmStationVassal">'+(vassalOptions||'<option value="">No eligible Vassals</option>')+'</select><button id="wmStation" type="button" '+(!vassalOptions?"disabled":"")+'>Station Vassal here</button></div>'+
   '<div class="wm-row"><select id="wmSplitTerritory">'+splitOptions+'</select><select id="wmSplitVassal">'+(vassalOptions||'<option value="">No eligible Vassals</option>')+'</select><button id="wmSplit" type="button" '+(player.level<5||ungrouped.length<=1||!vassalOptions?"disabled":"")+'>Create separate group</button></div>')+
   '<p id="wmGroupFeedback" class="wm-muted" aria-live="polite"></p>';
 }
 const feedback=message=>{const el=panel?.querySelector("#wmFeedback");if(el)el.textContent=String(message||"");};
 const groupFeedback=message=>{const el=groupPanel?.querySelector("#wmGroupFeedback");if(el)el.textContent=String(message||"");};
 panel?.querySelectorAll("[data-wm-conquest]").forEach(button=>{
  button.addEventListener("click",()=>{
   const choiceId=String(button.getAttribute("data-wm-conquest")||"");
   const mode=$("wmConquestMode-"+choiceId)?.value||"absorb";
   const overseer=$("wmConquestVassal-"+choiceId)?.value||null;
   try{
    const result=window.FantasyWars.resolvePlayerConquestChoice(choiceId,mode,overseer);
    feedback("Conquest finalized: "+(mode==="divided"?"territories kept divided":"territories absorbed")+
     (result?.status==="resolved"?".":"; settlement pending."));
    renderWarManagementPanel();
   }catch(error){feedback(error.message);}
  });
 });
 panel?.querySelector("#wmDeclare")?.addEventListener("click",()=>{
  try{const [type,targetId]=String(panel.querySelector("#wmTarget")?.value||"").split("|");
   if(!type||!targetId)throw new Error("Select a valid target.");
   const war=window.FantasyWars.declareDivineWar(type,targetId);
   feedback("Divine war declared: "+war.id+". Turn 1 is the grace period.");
   renderWarManagementPanel();
  }catch(error){feedback(error.message);}
 });
 panel?.querySelector("#wmUrbanStart")?.addEventListener("click",()=>{
  try{
   const territoryId=String(panel.querySelector("#wmUrbanTarget")?.value||"");
   if(!territoryId)throw new Error("Select a settlement to assault.");
   const result=window.FantasyWars.startUrbanAssault(territoryId);
   feedback("Urban assault started at "+territoryId+". The tactical battle is opening.");
   if(result?.status!=="starting")feedback("Urban assault could not be started.");
  }catch(error){feedback(error.message);}
 });
 groupPanel?.querySelector("#wmStation")?.addEventListener("click",()=>{
  try{const territory=groupPanel.querySelector("#wmStationTerritory")?.value,vassal=groupPanel.querySelector("#wmStationVassal")?.value;
   window.FantasyWars.stationTerritoryOverseer(vassal,territory);
   groupFeedback("Vassal assigned to territory "+territory+".");
   renderWarManagementPanel();
  }catch(error){groupFeedback(error.message);}
 });
 groupPanel?.querySelector("#wmSplit")?.addEventListener("click",()=>{
  try{const territory=groupPanel.querySelector("#wmSplitTerritory")?.value,vassal=groupPanel.querySelector("#wmSplitVassal")?.value;
   if(!territory||!vassal)throw new Error("Choose a territory and an overseeing Vassal.");
   const result=window.FantasyWars.createTerritoryGroup([territory],vassal,{});
   groupFeedback("Created territory group "+result.id+".");
   renderWarManagementPanel();
  }catch(error){groupFeedback(error.message);}
 });
}
function renderGame(){refreshRivalDungeonInvadeControl();if(!state)return;if($('diplomacy')?.classList.contains('active'))renderWarManagementPanel();$('dayLarge').textContent=state.day;$('turn').textContent=state.turn+' / 3';$('time').textContent=TURN_TIMES[state.turn-1];$('territoryName').textContent=state.territory;$('topStatus').textContent='Turn '+state.turn+' · Day '+state.day+(state.gameOver?' · GAME OVER':'');$('endTurn').disabled=!!state.gameOver||!!(state.world?.demonLordCohorts&&(!state.world.demonLordCohorts.ready||state.world.demonLordCohorts.processing||state.world.demonLordCohorts.processingFailed));const counts=state.world?.counts,pop=state.world?.population;if($('ownershipSummary')&&counts)$('ownershipSummary').textContent='Territories · Demon Lord: '+counts.demonLord.toLocaleString()+' · Neutral: '+counts.neutral.toLocaleString()+' · Order: '+counts.order.toLocaleString()+(pop?' · Population: '+pop.total.toLocaleString()+' (Demon Lords '+pop.byFaction.demonLord.toLocaleString()+' / Order '+pop.byFaction.order.toLocaleString()+' / Neutral '+pop.byFaction.neutral.toLocaleString()+')' :'');renderExpeditionPanel();}

function getPlayerOutgoingMarchRoster(){
 const source=state?.dungeonState||{},player=source.player;
 if(!player)return [];
 const lordRecord={
  id:"player",name:String(player.name||"Demon Lord"),
  level:Math.max(1,Math.floor(Number(player.level)||1)),
  status:player.status||"active",hp:player.hp,maxHp:player.maxHp,
  rank:player.rank||"E",overallRank:player.overallRank||player.rank||"E",
  race:player.race||"Demon Lord",activeRace:player.race||"Demon Lord",
  assignedRace:player.assignedRace||player.race||"demon_lord",
  elementalAffinity:player.elementalAffinity||"dark",
  creatureBaseData:{
   baseResources:{hp:Math.max(1,Number(player.maxHp)||Number(player.hp)||100)},
   hp:Math.max(1,Number(player.maxHp)||Number(player.hp)||100),
   damage:Number(player.damage)||8,speed:Number(player.speed)||10,
   range:Number(player.range)||1,size:Number(player.size)||1
  }
 };
 const trainingIds=new Set(window.GameEngine?.getPlayerUnitTrainingMemberIds?.(source)||[]);
 return buildRivalDemonLordRaidMembers(lordRecord,{
  units:source.units||[],vassals:source.vassals||[],marching:true,
  includeDemonLord:Math.max(1,Math.floor(Number(player.level)||1))>=10,
  includeUnattachedUnits:false,
  leaderSource:{...player,id:"player"}
 }).filter(member=>!trainingIds.has(String(member.id||""))&&
   !(member.attachedVassalId&&trainingIds.has(String(member.attachedVassalId))));
}
function playerPartyIsDeployed(expedition){
 return !!expedition&&window.WorldExpeditions?.isDeployedExpedition?.(expedition)===true;
}
function getPlayerDeployedExpeditions(){
 return state?.world&&window.WorldExpeditions?window.WorldExpeditions.getPlayerExpeditions(state.world,state.day):[];
}
function getPlayerMarchRoster(){
 const all=getFullRoster(),active=playerExpedition(),deployed=playerPartyIsDeployed(active);
 // A deployed party keeps its departure roster, whether travelling, engaged,
 // or stationed at a territory. Reassignment is available again after return.
 if(deployed){
  return active.memberIds?.length?all.filter(member=>active.memberIds.includes(String(member.id))):all;
 }
 const ids=state?.world?.raidParties?.find(party=>party.id===state.world.raidPartyId)?.memberIds||[];
 if(!ids.length)return [];
 const deployedIds=new Set(getPlayerDeployedExpeditions()
  .filter(expedition=>String(expedition.raidPartyId||"legacy")!==String(state.world.raidPartyId||"legacy"))
  .flatMap(expedition=>expedition.memberIds||[]).map(String));
 const selected=filterRivalDemonLordMarchPartyMembers(getPlayerOutgoingMarchRoster(),ids)
  .filter(member=>!deployedIds.has(String(member.id)));
 const selectedIds=new Set(selected.map(member=>String(member.id)));
 return all.filter(member=>selectedIds.has(String(member.id)));
}
function renderRaidParties(){
 const world=state.world,parties=world.raidParties||(world.raidParties=[]),current=parties.find(p=>p.id===world.raidPartyId),active=playerExpedition(),busy=playerPartyIsDeployed(active);
 const outgoingRoster=getPlayerOutgoingMarchRoster(),eligibleIds=new Set(outgoingRoster.map(member=>String(member.id)));
 const outgoingById=new Map(outgoingRoster.map(member=>[String(member.id),member]));
 if(current&&!busy){
  const activeIds=new Set(getPlayerDeployedExpeditions()
   .filter(expedition=>String(expedition.id)!==String(active?.id||""))
   .flatMap(expedition=>expedition.memberIds||[]).map(String));
  const otherPartyIds=new Set(parties.filter(party=>party!==current)
   .flatMap(party=>party.memberIds||[]).map(String));
  const reservedIds=new Set([...activeIds,...otherPartyIds]);
  const valid=filterRivalDemonLordMarchPartyMembers(outgoingRoster,current.memberIds)
   .filter(member=>!reservedIds.has(String(member.id)));
  const validIds=new Set(valid.map(member=>String(member.id)));
  current.memberIds=current.memberIds.filter(id=>validIds.has(String(id)));
 }
 const list=$("raidList"),members=$("raidMembers");list.innerHTML="";members.innerHTML="";$("raidNew").disabled=false;
 const refresh=()=>{expeditionEstimateCacheKey="";renderRaidParties();renderExpeditionPanel()};
 const button=(text,fn,disabled=false)=>{const b=document.createElement("button");b.type="button";b.textContent=text;b.disabled=disabled;b.onclick=fn;list.append(b);return b;};
 for(const party of parties){
  const deployment=window.WorldExpeditions?.getPlayerExpedition(world,state.day,party.id);
  const suffix=playerPartyIsDeployed(deployment)?" · deployed":"";
  button(party.name+" ("+party.memberIds.length+")"+suffix,()=>{world.raidPartyId=party.id;refresh()}).className=party===current?"active":"";
 }
 if(current)button("Disband "+current.name,()=>{world.raidParties=parties.filter(party=>party!==current);world.raidPartyId=null;refresh()},busy);
 if(!current){members.textContent="Form or choose a party to add members.";return;}
 for(const member of getFullRoster()){
  const id=String(member.id),other=parties.find(party=>party!==current&&party.memberIds.includes(id)),eligible=eligibleIds.has(id);
  const deployedElsewhere=getPlayerDeployedExpeditions().some(expedition=>
   String(expedition.id)!==String(active?.id||"")&&
   (expedition.memberIds||[]).map(String).includes(id)
  );
  const marchMember=outgoingById.get(id),escortId=String(marchMember?.attachedVassalId||"");
  const escortBlocked=!!escortId&&!current.memberIds.includes(escortId);
  const label=document.createElement("label"),box=document.createElement("input");
  box.type="checkbox";box.checked=current.memberIds.includes(id);box.disabled=busy||!!other||deployedElsewhere||!eligible||escortBlocked;
  box.onchange=()=>{
   const next=box.checked?[...current.memberIds,id]:current.memberIds.filter(value=>value!==id);
   const valid=filterRivalDemonLordMarchPartyMembers(outgoingRoster,next);
   const validIds=new Set(valid.map(member=>String(member.id)));
   current.memberIds=next.filter(value=>validIds.has(String(value)));
   refresh();
  };
  const restriction=deployedElsewhere?" · deployed in another party":!eligible?(id==="player"?" · Demon Lord requires level 10":" · Vassal or attached stack only"):(escortBlocked?" · add its Vassal first":"");
  label.append(box,(id==="player"?"Demon Lord":member.name||member.type||id)+(member.count>1?" ×"+member.count:"")+(other?" · in "+other.name:"")+restriction);members.append(label);
 }
}
function openRaidParties(){if(!state?.started||!state.world)return;renderRaidParties();renderExpeditionPanel();$('raidModal').classList.remove('hidden')}
$('raidClose').onclick=()=>$('raidModal').classList.add('hidden');
$('raidNew').onclick=()=>{const list=state.world.raidParties||(state.world.raidParties=[]),id='party-'+Date.now();list.push({id,name:$('raidName').value.trim()||'Raid Party '+(list.length+1),memberIds:[]});state.world.raidPartyId=id;$('raidName').value='';expeditionEstimateCacheKey='';renderRaidParties();renderExpeditionPanel()};
function getFullRoster(){
 const source=state?.dungeonState||{},player=source.player?{...source.player,id:"player",speed:source.player.speed??source.player.baseSpeed??10}:null;
 const units=(source.units||[]).filter(unit=>unit&&!unit.vassalId&&unit.status==="active"&&Number(unit.hp)>0);
 const vassals=(source.vassals||[]).filter(unit=>unit&&!["dead","released","defeated","captured","imprisoned"].includes(unit.status)&&(unit.hp===undefined||Number(unit.hp)>0));
 return [player,...units,...vassals].filter(Boolean);
}
function playerExpedition(){
 if(!state?.world||!window.WorldExpeditions)return null;
 const partyId=state.world.raidPartyId;
 return partyId?window.WorldExpeditions.getPlayerExpedition(state.world,state.day,partyId):window.WorldExpeditions.getPlayerExpedition(state.world,state.day);
}
function getExpeditionEstimate(){
 if(!state?.world||!window.WorldExpeditions)return null;
 const active=playerExpedition(),origin=active?.currentTileId||active?.destinationTileId||state.startTerritoryId,destination=selectedTileId;
 if(!origin||!destination||origin===destination)return null;
 const roster=getPlayerMarchRoster(),speedSignature=roster.map(member=>String(member.id||member.name||"unit")+":"+window.WorldExpeditions.calculateMarchPoints([member])).join(",");
 const key=[origin,destination,speedSignature].join("|");
 if(key===expeditionEstimateCacheKey)return expeditionEstimateCache;
 expeditionEstimateCacheKey=key;
 try{expeditionEstimateCache=window.WorldExpeditions.getDispatchSummary(state.world,tiles,origin,destination,roster);}
 catch(error){expeditionEstimateCache={error:String(error?.message||error)};}
 return expeditionEstimateCache;
}
function renderExpeditionPanel(){
 const status=$("expeditionStatus"),estimate=$("expeditionEstimate"),dispatch=$("dispatchWorldExpedition"),recall=$("recallWorldExpedition");
 if(!status||!estimate||!dispatch||!recall)return;
 if(!state?.started||!state.world||!window.WorldExpeditions){
  status.textContent="World expedition systems are initializing.";estimate.textContent="";dispatch.disabled=true;recall.disabled=true;return;
 }
 const active=playerExpedition(),selected=selectedTileId?tileById.get(selectedTileId):null;
 const deployedParties=getPlayerDeployedExpeditions();
 const warAssignment=selected?playerWarAssignmentForTile(selected.id):null;
 const ordinaryDeployedParties=deployedParties.filter(expedition=>!expedition.warId);
 const ordinaryDeployedCount=ordinaryDeployedParties.length;
 const warDeployedCount=warAssignment?deployedParties.filter(expedition=>
  String(expedition.warId||"")===String(warAssignment.warId)&&
  String(expedition.warSide||"")===String(warAssignment.warSide)
 ).length:0;
 const activeOrdinaryDeployed=playerPartyIsDeployed(active)&&!active?.warId;
 const activeInSelectedWar=playerPartyIsDeployed(active)&&
  String(active?.warId||"")===String(warAssignment?.warId||"")&&
  String(active?.warSide||"")===String(warAssignment?.warSide||"");
 const deploymentLabel=warAssignment
  ?"War parties deployed: "+warDeployedCount+"/10 for this side. "
  :"Ordinary parties deployed: "+ordinaryDeployedCount+"/3. ";
 if(active?.status==="encounter"){
  const encounter=state.world.expeditions.encounters.find(item=>item.id===active.encounterId);
  status.textContent=deploymentLabel+"Selected party is engaged at "+(encounter?.tileId||active.currentTileId)+". Resolve the encounter before redirecting it.";
 }else if(active?.status==="in_transit"){
  status.textContent=deploymentLabel+"Selected party is travelling from "+active.originTileId+" toward "+active.destinationTileId+". Current territory: "+active.currentTileId+".";
 }else if(playerPartyIsDeployed(active)&&active?.status==="arrived"){
  status.textContent=deploymentLabel+"Selected party is stationed at "+active.currentTileId+". It occupies one deployment slot until recalled home.";
 }else{
  status.textContent=deploymentLabel+"Selected party is ready at "+state.startTerritoryId+". Select a destination on the map.";
 }
 const summary=getExpeditionEstimate();
 if(selected&&summary?.error){
  estimate.textContent=summary.error;
 }else if(selected&&summary){
  estimate.textContent="Route: "+summary.path.length+" territories · March Points: "+summary.marchPoints.toFixed(2)+"/day · Estimated travel: "+summary.travelDays+" day"+(summary.travelDays===1?"":"s")+".";
 }else if(active?.status==="in_transit"){
  estimate.textContent="The party remains on its current territory until it completes the next march leg. Daily movement is applied at the day boundary.";
 }else{
  estimate.textContent="Select a different territory to preview its route and travel time.";
 }
 const origin=active?.currentTileId||state.startTerritoryId;
 const activeIsDeployed=playerPartyIsDeployed(active);
 const canUseAnotherSlot=warAssignment
  ?activeInSelectedWar||warDeployedCount<10
  :activeOrdinaryDeployed||ordinaryDeployedCount<(window.WorldExpeditions.MAX_DEMON_LORD_PARTIES||3);
 dispatch.textContent=activeIsDeployed?"Redirect selected party":"Dispatch selected party";
 dispatch.disabled=!getPlayerMarchRoster().length||!selected||!summary||!!summary.error||selected.id===origin||active?.status==="encounter"||!canUseAnotherSlot;
 recall.disabled=!activeIsDeployed||active.status==="encounter"||active.currentTileId===active.homeTileId;
}
function playerWarAssignmentForTile(territoryId){
 const playerId=String(state?.dungeonState?.player?.id||"player");
 const tile=String(territoryId||"");
 const site=(state?.world?.expeditions?.scheduler?.dungeonSites||[]).find(item=>String(item.tileId)===tile);
 const targetLordId=String(site?.ownerDemonLordId||state?.world?.territoryDemonLordOwners?.[tile]||"");
 const targetCountryId=String(state?.world?.countries?.territoryCountry?.[tile]||site?.ownerCountryId||"");
 const wars=Object.values(state?.world?.wars?.records||{}).filter(war=>war&&war.status==="active");
 for(const war of wars){
  const side=war.attacker?.type==="demon_lord"&&String(war.attacker.demonLordId)===playerId?"attacker":
   war.defender?.type==="demon_lord"&&String(war.defender.demonLordId)===playerId?"defender":null;
  if(!side)continue;
  if(war.kind==="divine_demon_lord"){
   const opponent=side==="attacker"?war.defender:war.attacker;
   if(opponent?.type==="demon_lord"&&targetLordId===String(opponent.demonLordId)&&
      Number(state.globalTurn||1)>Number(war.graceUntilTurn||0))return {warId:war.id,warSide:side};
  }else if(war.kind==="divine_human_country"&&side==="attacker"&&
      String(war.defender?.countryId||"")===targetCountryId&&Number(state.globalTurn||1)>Number(war.graceUntilTurn||0)){
   return {warId:war.id,warSide:side};
  }
 }
 return null;
}
function dispatchSelectedExpedition(){
 if(!state?.started||!selectedTileId||!window.WorldExpeditions)return;
 const active=playerExpedition(),members=getPlayerMarchRoster(),day=Number(state.day)||1,raidPartyId=String(state.world.raidPartyId||"legacy");
 const warAssignment=playerWarAssignmentForTile(selectedTileId);
 try{
  if(active?.status==="encounter")throw new Error("This party must resolve its current encounter first.");
  if(playerPartyIsDeployed(active)){
   window.WorldExpeditions.redirectPlayer(state.world,tiles,selectedTileId,day,members,raidPartyId,warAssignment);
  }else{
   const origin=active?.currentTileId||state.startTerritoryId;
   const party=state.world.raidParties?.find(item=>String(item.id)===raidPartyId);
   window.WorldExpeditions.dispatchPlayer(state.world,tiles,{
    day,raidPartyId,originTileId:origin,destinationTileId:selectedTileId,homeTileId:state.startTerritoryId,
    countryId:state.world.countries?.territoryCountry?.[state.startTerritoryId]||null,faction:"chaos",members,
    ...(warAssignment||{}),name:party?.name||"Demon Lord's Raiding Party"
   });
  }
  syncWorldRaidStateToDungeon();
  expeditionEstimateCacheKey="";renderGame();drawMap("game");
 }catch(error){alert("Expedition order failed: "+String(error?.message||error));}
}
function recallPlayerExpedition(){
 if(!state?.started||!window.WorldExpeditions)return;
 const raidPartyId=String(state.world.raidPartyId||"legacy");
 try{
  window.WorldExpeditions.recallPlayer(state.world,tiles,Number(state.day)||1,getPlayerMarchRoster(),raidPartyId);
  syncWorldRaidStateToDungeon();
  expeditionEstimateCacheKey="";renderGame();drawMap("game");
 }catch(error){alert("Recall failed: "+String(error?.message||error));}
}
function drawWorldExpeditionOverlay(ctx,view){
 if(!state?.world||!window.WorldExpeditions)return;
 const playerRoutes=getPlayerDeployedExpeditions().filter(expedition=>expedition.status==="in_transit"&&Array.isArray(expedition.route));
 for(const expedition of playerRoutes){
  ctx.save();ctx.beginPath();
  const start=tileById.get(expedition.currentTileId);
  if(start)ctx.moveTo(start.cx,start.cy);
  for(let i=(Number(expedition.routeIndex)||0)+1;i<expedition.route.length;i++){
   const tile=tileById.get(expedition.route[i]);if(tile)ctx.lineTo(tile.cx,tile.cy);
  }
  ctx.strokeStyle="rgba(255,208,117,.95)";ctx.lineWidth=4/view.scale;ctx.setLineDash([9/view.scale,6/view.scale]);ctx.stroke();ctx.setLineDash([]);ctx.restore();
 }
 const markers=window.WorldExpeditions.getVisibleMarkers(state.world,state.day);
 ctx.save();
 for(const marker of markers){
  const tile=tileById.get(marker.tileId);if(!tile)continue;
  const player=marker.kind==="player",radius=(player?9:7)/view.scale;
  ctx.beginPath();ctx.arc(tile.cx,tile.cy,radius,0,Math.PI*2);
  ctx.fillStyle=marker.status==="encounter"?"#e35d5d":player?"#f0c46c":"#85b7eb";
  ctx.strokeStyle="#101820";ctx.lineWidth=2/view.scale;ctx.fill();ctx.stroke();
  ctx.font="bold "+(player?13:11)/view.scale+"px sans-serif";ctx.textAlign="center";ctx.textBaseline="middle";
  ctx.fillStyle="#15202a";ctx.fillText(player?"⚔":"✦",tile.cx,tile.cy+.2/view.scale);
 }
 ctx.restore();
}

function drawTerrain(ctx){
 if(!worldImage.complete||!worldImage.naturalWidth)throw new Error('The uploaded world atlas could not be loaded.');
 ctx.drawImage(worldImage,0,0,MAP_W,MAP_H);
}
// World tile artwork. The PNG variants are selected deterministically per territory.
const tileArt={city:[],town:[],village:[],castle:[],fort:[],watch_tower:[],port:[],road:null};
function loadTileArt(){
 const load=src=>{const img=new Image();img.onload=()=>{artVersion++;clearTimeout(artTimer);artTimer=setTimeout(()=>{if(state?.started&&$('game').classList.contains('active'))drawMap('game')},250)};img.onerror=()=>{img.onerror=null;img.src='https://cdn.jsdelivr.net/gh/nordbot-ship-it/War-of-the-three-factions-gpt@main/assets/world/'+src+'.png'};img.src='assets/world/'+src+'.png';return img};
 for(const [type,folder] of [['city','cities'],['town','towns'],['village','villages'],['castle','castles'],['fort','forts'],['watch_tower','watch_towers'],['port','ports']]){
  for(let i=1;i<=10;i++)tileArt[type].push(load(folder+'/'+type+'_'+String(i).padStart(2,'0')));
 }
 tileArt.road=load('roads/road_E');
}
const artReady=img=>!!img&&img.complete&&img.naturalWidth>0;
const artVariant=(type,t)=>tileArt[type][Math.floor(hash(Number(t.id.slice(3)),7331)*10)];
const cityPatterns=new Map();
let roadPattern=null;
function cityPattern(ctx,img){
 let p=cityPatterns.get(img);
 if(!p){p=ctx.createPattern(img,'repeat');p.setTransform(new DOMMatrix().scale(6/img.naturalWidth));cityPatterns.set(img,p)}
 return p;
}
function drawTileArt(ctx,view){
 const sets=state.world.tileSets,pad=12,x0=-view.ox/view.scale-pad,y0=-view.oy/view.scale-pad,x1=x0+MAP_W/view.scale+pad*2,y1=y0+MAP_H/view.scale+pad*2;
 const shown=tiles.filter(t=>sets[t.id]&&t.cx>x0&&t.cx<x1&&t.cy>y0&&t.cy<y1);
 const linked=type=>type==='road'||type==='city'||type==='port'||type==='castle';
 const road=tileArt.road;
 if(artReady(road)){
  const path=new Path2D();
  for(const t of shown){
   if(sets[t.id]!=='road')continue;
   for(const id of t.neighbors){const n=tileById.get(id);if(!n||!linked(sets[id]))continue;path.moveTo(t.cx,t.cy);path.lineTo(n.cx,n.cy)}
  }
  if(!roadPattern){
   const c=document.createElement('canvas');c.width=c.height=16;c.getContext('2d').drawImage(road,96,56,16,16,0,0,16,16);
   roadPattern=ctx.createPattern(c,'repeat');roadPattern.setTransform(new DOMMatrix().scale(.08));
  }
  ctx.save();ctx.lineCap='round';ctx.lineJoin='round';ctx.strokeStyle='rgba(62,50,36,.7)';ctx.lineWidth=2;ctx.stroke(path);ctx.strokeStyle=roadPattern;ctx.lineWidth=1.5;ctx.stroke(path);ctx.restore();
 }
 for(const t of shown){
  const type=sets[t.id];if(type!=='city'&&type!=='port')continue;
  const img=artVariant('city',t);if(artReady(img)){const pattern=cityPattern(ctx,img);if(pattern){ctx.fillStyle=pattern;ctx.fill(t.path,'evenodd')}}
 }
 for(const t of shown){
  const type=sets[t.id],scale={town:1.25,village:1.25,castle:1.6,fort:1.4,watch_tower:1.15}[type];if(!scale)continue;
  const img=artVariant(type,t),size=Math.sqrt(t.area)*scale;
  if(artReady(img))ctx.drawImage(img,t.cx-size/2,t.cy-size/2,size,size);
 }
 for(const t of shown){
  if(sets[t.id]!=='port'||!t.coast)continue;
  const img=artVariant('port',t),size=Math.sqrt(t.area)*1.8;
  if(!artReady(img))continue;
  ctx.save();ctx.translate(t.coast.x,t.coast.y);ctx.rotate(t.coast.angle);ctx.drawImage(img,-size/2,-size/2,size,size);ctx.restore();
 }
}

loadTileArt();
let mapBase=null,mapBaseKey='',mapBaseRefs=[],artVersion=0,wheelTimer=0,artTimer=0,drawnView=null;
function drawMap(which){
 clearTimeout(wheelTimer);
 const canvas=$('worldMap');if(!canvas)return;const ctx=canvas.getContext('2d'),view=mapViews[which];
 const mode=which==='game'?gameMapMode:'default';
 if(which==='game'&&canvas.offsetHeight){const crop=Math.max(0,(canvas.offsetHeight-canvas.parentElement.clientHeight)/2)*MAP_H/canvas.offsetHeight;view.ox=Math.min(0,Math.max(MAP_W*(1-view.scale),view.ox));view.oy=Math.min(crop,Math.max(MAP_H*(1-view.scale)-crop,view.oy))}
 const refs=[state?.world,state?.world?.tileSets,countryBorderPath,borderPath,pendingStart];
 const key=[which,mode,view.scale,view.ox,view.oy,state?.turn,state?.day,state?.globalTurn,state?.started,state?.startTerritoryId,artVersion,JSON.stringify(state?.world?.owners||null)].join('|');
 canvas.style.transform='';drawnView={...view};
 if(!mapBase){mapBase=document.createElement('canvas');mapBase.width=MAP_W;mapBase.height=MAP_H}
 if(key!==mapBaseKey||refs.some((r,i)=>r!==mapBaseRefs[i])){
 const ctx=mapBase.getContext('2d');ctx.clearRect(0,0,MAP_W,MAP_H);ctx.save();ctx.translate(view.ox,view.oy);ctx.scale(view.scale,view.scale);drawTerrain(ctx);
 for(const t of tiles){
  const owner=ownerFor(t);
  
   // Default View marks every territory owned by the player in red.
   if(mode==='default'&&owner==='you'){ctx.fillStyle='rgba(229,57,53,.58)';ctx.fill(t.path,'evenodd')}

 }
 const showArt=which==='game'&&!!state?.world?.tileSets;
 if(showArt)drawTileArt(ctx,view);
 // Apply faction colors AFTER settlement artwork so city and port tiles are tinted too.
 // Strong, deliberately separated values keep ORDER white distinct from neutral gray.
 if(mode==='factions'){
  for(const t of tiles){
   const owner=ownerFor(t);
   ctx.fillStyle=owner==='you'?'rgba(205,35,45,.88)':owner==='chaos'?'rgba(58,25,78,.88)':owner==='order'?'rgba(250,252,255,.96)':'rgba(83,99,111,.86)';
   ctx.fill(t.path,'evenodd');
  }
 }
 if(mode==='default'&&view.scale>=1.7){ctx.strokeStyle='rgba(8,16,20,.5)';ctx.lineWidth=Math.min(.45,1.2/view.scale);ctx.stroke(visibleLines(borderPath,view))}
 const mark=which==='setup'?pendingStart:(state?.started?tileById.get(state.startTerritoryId):null);
 if(mark&&which==='setup'&&mode==='default'){ctx.strokeStyle='#fff4b0';ctx.lineWidth=Math.max(.6,2.5/view.scale);ctx.stroke(mark.path)}
 // Turn 3 is the night phase (16:00–24:00). Darken the full world map, including faction overlays.
 if(which==='game'&&state?.turn===3){ctx.fillStyle='rgba(5,9,24,.52)';ctx.fillRect(0,0,MAP_W,MAP_H)}
  if(which==='game'&&state?.world?.tileSets){
   ctx.save();
   for(const tile of tiles){const feature=state.world.tileSets[tile.id];if(feature&&!(showArt&&tileArt[feature]!==undefined)){const isRoad=feature==='road';ctx.fillStyle=isRoad?'#299cff':'#ffd52a';ctx.strokeStyle=isRoad?'rgba(0,35,90,.95)':'rgba(45,35,0,.9)';ctx.beginPath();ctx.arc(tile.cx,tile.cy,2.2/view.scale,0,Math.PI*2);ctx.fill();ctx.lineWidth=.65/view.scale;ctx.stroke()}}
   ctx.restore();
  }
 // Country boundaries are drawn last so terrain features and settlement markers cannot cover them.
 if(which==='game'&&state?.world?.countries?.territoryCountry&&countryBorderPath){
  ctx.save();ctx.strokeStyle='#050505';ctx.lineWidth=4.6/view.scale;ctx.lineJoin='round';ctx.lineCap='round';ctx.stroke(visibleLines(countryBorderPath,view));ctx.restore();
 }
 ctx.restore();mapBaseKey=key;mapBaseRefs=refs;
 }
 ctx.clearRect(0,0,MAP_W,MAP_H);ctx.drawImage(mapBase,0,0);ctx.save();ctx.translate(view.ox,view.oy);ctx.scale(view.scale,view.scale);
 const selected=selectedTileId?tileById.get(selectedTileId):null;
 if(selected&&which==='game'){
  const mine=ownerFor(selected)==='you';
  ctx.save();ctx.shadowColor=mine?'rgba(229,57,53,.95)':'rgba(255,224,90,.95)';ctx.shadowBlur=18/view.scale;
  ctx.fillStyle=mine?'rgba(229,57,53,.42)':'rgba(255,224,90,.38)';ctx.fill(selected.path,'evenodd');
  ctx.lineWidth=3/view.scale;ctx.strokeStyle=mine?'rgba(255,80,72,.98)':'rgba(255,239,150,.98)';ctx.stroke(selected.path);ctx.restore();
 }
 if(which==='game')drawWorldExpeditionOverlay(ctx,view);
 ctx.restore();
 const zoomEl=$(which==='setup'?'setupZoom':'gameZoom');if(zoomEl)zoomEl.textContent='Zoom '+view.scale.toFixed(1)+'×';updateClaimMarker(which);
}
function countryForTerritory(id){const atlas=state?.world?.countries,countryId=atlas?.territoryCountry?.[id];return atlas?.countries?.find(country=>country.id===countryId)||null}
function countryInfoNumber(value){return Math.max(0,Math.floor(Number(value)||0)).toLocaleString()}
function countryEmblemSvg(country){
 const tier=Math.max(0,Math.min(7,Math.floor(Number(country?.polityTier)||0))),palette=window.GameCountryNaming.emblemPalette(tier);
 const symbol=tier<=1
  ?'<path d="M17 49V29h8v6h5v-6h6v6h5v-6h8v20Z" fill="'+palette.inner+'" stroke="#fff" stroke-width="1.8" stroke-linejoin="round"/><path d="M25 49V40h7v9m5 0V40h7v9" fill="none" stroke="#f7efff" stroke-width="1.8"/>'
  :tier<=4
   ?'<path d="m17 25 10 9 7-15 7 15 10-9-3 23H20Z" fill="'+palette.inner+'" stroke="#fff" stroke-width="1.8" stroke-linejoin="round"/><path d="M22 42h24" stroke="#f7efff" stroke-width="2"/>'
   :'<path d="m15 29 10 7 9-18 9 18 10-7-4 22H19Z" fill="'+palette.inner+'" stroke="#fff" stroke-width="1.8" stroke-linejoin="round"/><path d="m34 7 2.5 5.2 5.7.8-4.1 4 .9 5.7-5-2.7-5 2.7.9-5.7-4.1-4 5.7-.8Z" fill="#f3df9b" stroke="#fff" stroke-width="1"/>'
 return '<svg viewBox="0 0 68 76" role="img" aria-label="'+String(country?.polityTitle||'Realm')+' emblem"><path d="M34 3C16.9 3 3 16.2 3 32.6c0 15.8 12.7 28.6 28.5 29.3L27 73l16-11.7C55.8 57.8 65 46.3 65 32.6 65 16.2 51.1 3 34 3Z" fill="'+palette.fill+'" stroke="#fff" stroke-width="3.2" stroke-linejoin="round"/>'+symbol+'</svg>';
}
function countryLocationMarkup(label,names,htmlSafe){
 const list=Array.isArray(names)?names:[];
 return '<div class="country-named-locations"><b>'+label+' ('+countryInfoNumber(list.length)+')</b><span>'+(list.length?list.map(htmlSafe).join(' · '):'—')+'</span></div>';
}
function openCountryInfo(countryId){
 if(!state?.started)return;
 const country=state.world?.countries?.countries?.find(c=>c.id===countryId);
 if(!country)return;
 const p=country.population||{},s=country.structures||{},order=Math.max(0,Number(p.order)||0),neutral=Math.max(0,Number(p.neutral)||0),chaos=Math.max(0,Number(p.chaos)||0),total=order+neutral+chaos||1,orderPct=order/total*100,neutralPct=neutral/total*100,chaosPct=chaos/total*100;
 const displayWidths={order:0,neutral:0,chaos:0},remaining=[{key:'order',population:order,minimum:10},{key:'neutral',population:neutral,minimum:10},{key:'chaos',population:chaos,minimum:5}].filter(f=>f.population>0);
 let remainingPct=100;
 while(remaining.length){
  const populationTotal=remaining.reduce((sum,f)=>sum+f.population,0);
  const belowMinimum=remaining.filter(f=>remainingPct*f.population/populationTotal<f.minimum);
  if(!belowMinimum.length){for(const faction of remaining)displayWidths[faction.key]=remainingPct*faction.population/populationTotal;break;}
  for(const faction of belowMinimum){displayWidths[faction.key]=faction.minimum;remainingPct-=faction.minimum;}
  for(let i=remaining.length-1;i>=0;i--)if(belowMinimum.includes(remaining[i]))remaining.splice(i,1);
 }
 const displayOrderPct=displayWidths.order,displayNeutralPct=displayWidths.neutral,displayChaosPct=displayWidths.chaos;
 const htmlSafe=value=>String(value??'').replace(/[&<>"']/g,ch=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[ch]));
 const populationBar='<div class="country-population-bar" role="img" aria-label="Country population: Order '+countryInfoNumber(order)+' ('+orderPct.toFixed(1)+' percent), Neutral '+countryInfoNumber(neutral)+' ('+neutralPct.toFixed(1)+' percent), Chaos '+countryInfoNumber(chaos)+' ('+chaosPct.toFixed(1)+' percent). Visual minimum widths when present: Order 10 percent, Neutral 10 percent, Chaos 5 percent."><div class="country-population-segment order" style="width:'+displayOrderPct+'%" title="Order: '+countryInfoNumber(order)+' · '+orderPct.toFixed(1)+'%"><span>'+countryInfoNumber(order)+'</span></div><div class="country-population-segment neutral" style="width:'+displayNeutralPct+'%" title="Neutral: '+countryInfoNumber(neutral)+' · '+neutralPct.toFixed(1)+'%"><span>'+countryInfoNumber(neutral)+'</span></div><div class="country-population-segment chaos" style="width:'+displayChaosPct+'%" title="Chaos: '+countryInfoNumber(chaos)+' · '+chaosPct.toFixed(1)+'%"><span>'+countryInfoNumber(chaos)+'</span></div></div>';
 const settlement=country.settlementNames||{},title=country.polityTitle||'Realm',displayName=window.GameCountryNaming.formatCountryName(country),capital=country.capitalName||'—';
 $('countryInfoContent').innerHTML='<div class="country-info-title-row"><div class="country-info-emblem">'+countryEmblemSvg(country)+'</div><div><h2 id="countryInfoTitle">'+htmlSafe(displayName)+'</h2><div class="country-polity-label">'+htmlSafe(title)+' · '+countryInfoNumber(country.territoryIds?.length||0)+' territories</div></div></div><p class="country-info-summary"><b>Origin:</b> '+htmlSafe(country.origin||'—')+' · <b>Capital:</b> '+htmlSafe(capital)+'</p><div class="country-info-grid"><div class="country-info-column"><section class="country-info-block"><h3>Population</h3>'+populationBar+'<p><b>Total population:</b> '+countryInfoNumber(total)+' · <b>Adventurers:</b> '+countryInfoNumber(p.adventurers??((Number(p.order)||0)+(Number(p.neutral)||0)))+'</p></section><section class="country-info-block"><h3>Settlement & Fortification Counts</h3><div class="country-structure-lines">Cities: '+countryInfoNumber(s.cities)+' · Ports: '+countryInfoNumber(s.ports)+' · Towns: '+countryInfoNumber(s.towns)+' · Villages: '+countryInfoNumber(s.villages)+'</div><div class="country-structure-lines">Castles: '+countryInfoNumber(s.castles)+' · Forts: '+countryInfoNumber(s.forts)+' · Watchtowers: '+countryInfoNumber(s.watchTowers)+'</div></section></div><div class="country-info-column"><section class="country-info-block"><h3>Named Settlements</h3><div class="country-named-grid">'+countryLocationMarkup('Cities',settlement.cities,htmlSafe)+countryLocationMarkup('Towns',settlement.towns,htmlSafe)+countryLocationMarkup('Ports',settlement.ports,htmlSafe)+countryLocationMarkup('Villages',settlement.villages,htmlSafe)+'</div></section><section class="country-info-block"><h3>Castles</h3><div class="country-named-grid">'+countryLocationMarkup('Castles',settlement.castles,htmlSafe)+'</div></section></div></div>';
 $('countryInfoContent').insertAdjacentHTML('beforeend','<div class="country-info-diplomacy-action"><button type="button" id="countryOpenDiplomacy" class="primary">Open Diplomacy</button></div>');
 $('countryOpenDiplomacy').onclick=()=>{const selectedCountry=country;closeCountryInfo();if(selectedCountry){window.DiplomacyUI?.openCountry(selectedCountry.id);show('diplomacy');}};
 $('countryInfoModal').classList.remove('hidden');
 $('countryInfoClose').focus();
}
function closeCountryInfo(){$('countryInfoModal')?.classList.add('hidden')}
const territoryMarkerImageCache=new Map();
const TERRITORY_MARKER_TYPES=['barony','county','dukedom','kingdom','empire'];
function territoryMarkerImageSource(type){
 let entry=territoryMarkerImageCache.get(type);
 if(entry)return entry.src;
 const image=new Image();
 entry={src:'assets/world/markers/map_'+type+'.png?v=small-1',image,retries:0};
 image.decoding='async';
 image.fetchPriority='high';
 image.onload=()=>{if(image.decode)image.decode().catch(()=>{})};
 image.onerror=()=>{
  if(entry.retries<2){
   entry.retries++;
   entry.src='https://cdn.jsdelivr.net/gh/nordbot-ship-it/War-of-the-three-factions-gpt@main/assets/world/markers/map_'+type+'.png?v=small-1&retry='+entry.retries;
   image.src=entry.src;
  }
 };
 image.src=entry.src;
 territoryMarkerImageCache.set(type,entry);
 return entry.src;
}
// Fetch and decode every rank marker before the player selects a country.
for(const type of TERRITORY_MARKER_TYPES)territoryMarkerImageSource(type);
function updateClaimMarker(which){
 const canvas=$('worldMap');if(!canvas)return;
 const claim=$('claimTerritoryBtn');
 if(which==='setup'){
  const marker=$('countryInfoMarker');if(marker)marker.hidden=true;
  if(!claim)return;
  if(!pendingStart){claim.hidden=true;return}
  const view=mapViews.setup,px=canvas.offsetLeft+(pendingStart.cx*view.scale+view.ox)/MAP_W*canvas.clientWidth,py=canvas.offsetTop+(pendingStart.cy*view.scale+view.oy)/MAP_H*canvas.clientHeight;
  claim.style.left=px+'px';claim.style.top=py+'px';claim.hidden=false;return;
 }
 const marker=$('countryInfoMarker'),selected=selectedTileId?tileById.get(selectedTileId):null;
 if(!marker)return;
 const country=selected?countryForTerritory(selected.id):null;
 if(!selected||!country){marker.hidden=true;return}
 const view=mapViews.game,px=canvas.offsetLeft+(selected.cx*view.scale+view.ox)/MAP_W*canvas.clientWidth,py=canvas.offsetTop+(selected.cy*view.scale+view.oy)/MAP_H*canvas.clientHeight;
 const displayName=window.GameCountryNaming.formatCountryName(country);
 const tier=Math.max(0,Math.min(7,Math.floor(Number(country.polityTier)||0)));
 const markerType=tier>=6?'empire':tier===5?'kingdom':tier===4?'dukedom':tier===3?'county':'barony';
 marker.querySelector('svg')?.remove();
 let markerImage=marker.querySelector('img[data-country-marker]');
 if(!markerImage){
  markerImage=document.createElement('img');
  markerImage.dataset.countryMarker='true';
  markerImage.alt='';
  markerImage.draggable=false;
  markerImage.decoding='async';
  markerImage.fetchPriority='high';
  markerImage.style.cssText='display:block;width:100%;height:100%;object-fit:contain;pointer-events:none';
  markerImage.onload=()=>{markerImage.style.display='block'};
  markerImage.onerror=()=>{
   const retries=Number(markerImage.dataset.markerRetries||0);
   const failedType=markerImage.dataset.markerType||markerType;
   if(retries<2){
    markerImage.dataset.markerRetries=String(retries+1);
    markerImage.src='https://cdn.jsdelivr.net/gh/nordbot-ship-it/War-of-the-three-factions-gpt@main/assets/world/markers/map_'+failedType+'.png?v=small-1&retry='+(retries+1);
   }else markerImage.style.display='none';
  };
  marker.appendChild(markerImage);
 }
 if(markerImage.dataset.markerType!==markerType){
  markerImage.style.display='none';
  markerImage.dataset.markerRetries='0';
  markerImage.src=territoryMarkerImageSource(markerType);
  markerImage.dataset.markerType=markerType;
 }
 marker.dataset.markerType=markerType;
 marker.title=displayName+' · Form raid parties';
 marker.setAttribute('aria-label','Form raid parties near '+displayName);
 marker.dataset.polityTier=String(country.polityTier??0);
 marker.style.left=px+'px';marker.style.top=py+'px';marker.hidden=false;
}
function changeMapZoom(which,action){const v=mapViews[which];if(action==='reset'){v.scale=1;v.ox=0;v.oy=0}else{const next=Math.max(1,Math.min(20,v.scale*(action==='in'?1.35:1/1.35))),cx=MAP_W/2,cy=MAP_H/2,wx=(cx-v.ox)/v.scale,wy=(cy-v.oy)/v.scale;v.scale=next;v.ox=cx-wx*next;v.oy=cy-wy*next}drawMap(which)}
function attachMapControls(){
  const canvas=$('worldMap');let drag=null;canvas.style.transformOrigin='0 0';
  const activeMap=()=>canvas.closest('#setup')?'setup':'game';
  canvas.onpointerdown=e=>{
   const which=activeMap();if(canvas.style.transform)drawMap(which);const rect=canvas.getBoundingClientRect();
   const nativeVerticalScroll=e.pointerType!=='mouse';
   drag={which,x:e.clientX,y:e.clientY,pointerId:e.pointerId,rectLeft:rect.left,rectTop:rect.top,rectWidth:rect.width,rectHeight:rect.height,ox:mapViews[which].ox,oy:mapViews[which].oy,nativeVerticalScroll,captured:!nativeVerticalScroll,moved:false};
   canvas.style.transform='';
   if(!nativeVerticalScroll)canvas.setPointerCapture(e.pointerId);
   canvas.classList.add('dragging');
  };
  // Touch/pen input keeps vertical gestures native so the world screen can scroll.
  // A clearly horizontal gesture captures the pointer and pans the map instead.
  // Mouse input retains its immediate pointer capture and existing drag behavior.
  canvas.onpointermove=e=>{
   if(!drag)return;
   const dx=e.clientX-drag.x,dy=e.clientY-drag.y,absX=Math.abs(dx),absY=Math.abs(dy);
   if(drag.nativeVerticalScroll&&!drag.captured){
    if(Math.max(absX,absY)>6){
     if(absY>=absX){
      drag=null;canvas.style.transform='';canvas.classList.remove('dragging');return;
     }
     drag.moved=true;drag.captured=true;canvas.setPointerCapture(e.pointerId);
    }
    if(!drag.captured)return;
   }
   if(Math.abs(dx)+Math.abs(dy)>4)drag.moved=true;
   if(drag.moved)canvas.style.transform='translate('+dx+'px,'+dy+'px)';
  };
  canvas.onpointerup=e=>{
   if(!drag)return;
   const d=drag;drag=null;canvas.classList.remove('dragging');
   if(d.moved){
    const dx=(e.clientX-d.x)*MAP_W/d.rectWidth,dy=(e.clientY-d.y)*MAP_H/d.rectHeight,v=mapViews[d.which];
    v.ox=d.ox+dx;v.oy=d.oy+dy;canvas.style.transform='';drawMap(d.which);
   }else{
    canvas.style.transform='';
    const cx=(e.clientX-d.rectLeft)*MAP_W/d.rectWidth,cy=(e.clientY-d.rectTop)*MAP_H/d.rectHeight,v=mapViews[d.which],x=(cx-v.ox)/v.scale,y=(cy-v.oy)/v.scale;
    selectTileAt(x,y,d.which);
   }
  };
  canvas.onpointercancel=()=>{drag=null;canvas.style.transform='';canvas.classList.remove('dragging')};
  canvas.onwheel=e=>{
   e.preventDefault();if(drag)return;
   const which=activeMap(),wrap=canvas.parentElement,r=wrap.getBoundingClientRect(),w=canvas.offsetWidth,ht=canvas.offsetHeight,v=mapViews[which];
   const cx=(e.clientX-r.left-wrap.clientLeft-canvas.offsetLeft)*MAP_W/w,cy=(e.clientY-r.top-wrap.clientTop-canvas.offsetTop)*MAP_H/ht,wx=(cx-v.ox)/v.scale,wy=(cy-v.oy)/v.scale;
   v.scale=Math.max(1,Math.min(20,v.scale*(e.deltaY<0?1.18:.85)));v.ox=cx-wx*v.scale;v.oy=cy-wy*v.scale;
   const d=drawnView||v,k=v.scale/d.scale;
   canvas.style.transform='translate('+((v.ox-d.ox*k)*w/MAP_W)+'px,'+((v.oy-d.oy*k)*ht/MAP_H)+'px) scale('+k+')';
   clearTimeout(wheelTimer);wheelTimer=setTimeout(()=>drawMap(which),120);
  };
}
function selectedRivalDungeonTarget(){
 if(!state?.started||!selectedTileId)return null;
 const tile=tiles.find(item=>String(item.id)===String(selectedTileId));
 if(!tile||String(state.world?.owners?.[selectedTileId]||"").toLowerCase()!=="chaos")return null;
 const cohorts=state.world?.demonLordCohorts;
 if(!cohorts?.ready)return null;
 const lordId=String(cohorts.territoryToDemonLordId?.[String(selectedTileId)]||"");
 if(!lordId)return null;
 const dungeonId="dungeon-"+String(selectedTileId);
 const intel=state.dungeonState?.world?.intelligence?.demonLord||{};
 const dossier=intel.dossiers?.dungeons?.[dungeonId]||null;
 const reports=Array.isArray(intel.reports)?intel.reports:[];
 const known=!!dossier&&(
   Number(dossier.level)>0||Array.isArray(dossier.facts)&&dossier.facts.length>0
  )||reports.some(report=>String(report.targetType||"")==="dungeon"&&String(report.targetId||"")===dungeonId);
 return {tile,lordId,dungeonId,dossier,known};
}
function refreshRivalDungeonInvadeControl(){
 const button=$("invadeSelectedDemonLord");if(!button)return;
 const target=selectedRivalDungeonTarget(),active=state?.dungeonState?.world?.activeRivalInvasion?.active===true;
 button.disabled=!target?.known||active;
 const status=$("rivalInvasionStatus");
 if(status)status.textContent=active
  ?"A rival dungeon invasion is in progress."
  :target?.known
   ?"Discovered dungeon · "+(target.tile.id)
   :"Select a rival Demon Lord territory whose dungeon is already discovered.";
}
async function startSelectedRivalDungeonInvasion(){
 const button=$("invadeSelectedDemonLord"),status=$("rivalInvasionStatus");
 const target=selectedRivalDungeonTarget();
 if(!target?.known)throw new Error("You must discover this rival dungeon through intelligence before invading it.");
 const frame=$("dungeonFrame"),engine=frame?.contentWindow?.GameEngine;
 if(!engine?.generateRivalDemonLordRaidDungeon||!engine?.startCombat)throw new Error("The tactical dungeon engine is not ready.");
 const cohorts=state.world.demonLordCohorts;
 const databaseId=String(cohorts.databaseId||cohorts.storageSetId||"");
 if(!databaseId)throw new Error("The unified Demon Lord database is unavailable.");
 if(!state.dungeonState)throw new Error("The player's dungeon session has not initialized.");
 if(state.dungeonState.combat?.active)throw new Error("Finish the current combat before entering a rival dungeon.");
 if(state.dungeonState.world?.activeRivalInvasion?.active)throw new Error("A rival dungeon invasion is already active.");
 const [record]=await loadDemonLordRecordsByIds(databaseId,[target.lordId]);
 if(!record||["dead","vassalized","surrendered","inactive"].includes(String(record.status||"active").toLowerCase()))
  throw new Error("That Demon Lord is no longer an active invasion target.");
 const terrain=String(target.tile.terrain||record.dungeon?.terrain||"plains");
 const homeState=engine.save(state.dungeonState);
 button.disabled=true;if(status)status.textContent="Preparing "+(record.name||"Rival Demon Lord")+"'s dungeon…";
 try{
  let generated;
  if(record.playerRaidDungeon?.generated===true&&record.playerRaidDungeon.layout){
   generated={playerRaidDungeon:record.playerRaidDungeon,dungeon:record.dungeon,layout:record.playerRaidDungeon.layout};
  }else{
   generated=engine.generateRivalDemonLordRaidDungeon(record,{
    terrain,day:Math.max(1,Number(state.day)||1),
    territory:{id:String(target.tile.id),country:target.tile.region||"Chaos",
     countryId:String(state.world?.countries?.territoryCountry?.[target.tile.id]||"chaos"),
     lat:Number(target.tile.lat)||0,lng:Number(target.tile.lng)||0}
   });
   record.playerRaidDungeon=generated.playerRaidDungeon;
   record.dungeon={...(record.dungeon||{}),...(generated.dungeon||{})};
   await saveDemonLordCohort(databaseId,[record]);
  }
  const raidSim=engine.createRivalDemonLordState(record,{
   id:String(target.tile.id),country:"Chaos",countryId:String(state.world?.countries?.territoryCountry?.[target.tile.id]||"chaos"),
   terrain,lat:Number(target.tile.lat)||0,lng:Number(target.tile.lng)||0
  });
  engine.prepareRivalDemonLordSimulationState(raidSim,record.assignedRace||record.identity?.assignedRace||record.race);
  if(typeof hydrateRivalWorldOwnedStateIntoSimulation==="function")
   hydrateRivalWorldOwnedStateIntoSimulation(record,raidSim,engine);
  raidSim.dungeon=JSON.parse(JSON.stringify(generated.layout));
  raidSim.player.playerRaidDungeon=JSON.parse(JSON.stringify(generated.playerRaidDungeon));
  raidSim.player.dungeonProgression=JSON.parse(JSON.stringify(record.dungeon||{}));
  const defenders=buildRivalDemonLordRaidRoster(record,raidSim,{marching:false});
  if(!Array.isArray(defenders)||!defenders.length)throw new Error("This rival dungeon has no living defenders.");
  const playerState=state.dungeonState;
  playerState.world=playerState.world||{};
  playerState.world.activeRivalInvasion={
   version:1,active:true,battleStarted:false,
   dungeonId:target.dungeonId,tileId:String(target.tile.id),
   ownerDemonLordId:String(record.id),ownerName:String(record.name||"Rival Demon Lord"),
   outerGlobalTurn:Math.max(1,Number(state.globalTurn)||1),
   outerDay:Math.max(1,Number(state.day)||1),outerTurn:Math.max(1,Number(state.turn)||1),
   homeDungeonState:homeState,
   layoutGeneratedThroughLevel:Math.max(1,Number(generated.playerRaidDungeon.generatedThroughLevel)||Number(record.level)||1)
  };
  playerState.dungeon=JSON.parse(JSON.stringify(generated.layout));
  playerState.player.position={x:0,y:0};
  playerState.meta=playerState.meta||{};
  playerState.meta.day=Math.max(1,Number(state.day)||1);
  const result=engine.startCombat(playerState,(record.name||"Rival Demon Lord")+" Dungeon",{
   objective:"dungeon_clear",adventurers:defenders,rivalDungeonInvasion:true,
   dungeonOwnerDemonLordId:String(record.id),dungeonOwnerName:String(record.name||"Rival Demon Lord"),
   dungeonId:target.dungeonId
  });
  playerState.world.activeRivalInvasion.battleStarted=true;
  playerState.world.activeRivalInvasion.battleId=String(result?.id||playerState.combat?.id||"rival-invasion");
  state.dungeonState=playerState;
  dungeonInitializedForFrame=false;dungeonInitSentFor=null;
  sendDungeonInit();
  show("dungeon");
  if(status)status.textContent="Invading "+(record.name||"Rival Demon Lord")+"'s dungeon.";
 }catch(error){
  try{state.dungeonState=engine.load(homeState);}catch(restoreError){console.error("Could not restore the home dungeon after failed invasion start:",restoreError);}
  dungeonInitializedForFrame=false;dungeonInitSentFor=null;sendDungeonInit();
  refreshRivalDungeonInvadeControl();
  throw error;
 }
}
async function finishActiveRivalDungeonInvasion(engineState){
 const active=engineState?.world?.activeRivalInvasion;
 if(!active?.active||!active.battleStarted||engineState.combat?.active===true||!active.homeDungeonState)return false;
 const frame=$("dungeonFrame"),engine=frame?.contentWindow?.GameEngine;
 if(!engine?.load)throw new Error("The home dungeon restore engine is unavailable.");
 const index=state.world?.demonLordCohorts,databaseId=String(index?.databaseId||index?.storageSetId||"");
 let settlementError=null;
 try{
  if(databaseId){
   const [record]=await loadDemonLordRecordsByIds(databaseId,[String(active.ownerDemonLordId)]);
   if(record){
    const battleEnemies=Array.isArray(engineState.combat?.enemies)?engineState.combat.enemies:[];
    record.playerRaidDungeon=record.playerRaidDungeon||{generated:true,layoutId:"rival-raid-dungeon:"+record.id};
    record.playerRaidDungeon.generated=true;
    record.playerRaidDungeon.layout=JSON.parse(JSON.stringify(engineState.dungeon));
    record.playerRaidDungeon.floorCount=engineState.dungeon?.floors?.length||record.playerRaidDungeon.floorCount||1;
    record.playerRaidDungeon.generatedThroughLevel=Math.max(1,Number(record.playerRaidDungeon.generatedThroughLevel)||Number(active.layoutGeneratedThroughLevel)||Number(record.level)||1);
    record.playerRaidDungeon.roomCount=engineState.dungeon?.rooms?.length||0;
    record.playerRaidDungeon.dpUsed=Math.max(0,Number(engineState.player?.dpUsed)||0);
    record.playerRaidDungeon.trapCount=(engineState.dungeon?.rooms||[]).filter(room=>room&&!room.disabled&&!room.destroyed&&
      (String(room.template||"").startsWith("trap_")||room.kind==="trap")).length;
    const updatedEnemies=new Map(battleEnemies.map(member=>[String(member.id),member]));
    const demonLordSnapshot=battleEnemies.find(member=>member?.isDemonLord===true||String(member?.id||"")===String(record.id));
    if(demonLordSnapshot){
     record.hp=Math.max(0,Number(demonLordSnapshot.hp)||0);
     record.maxHp=Math.max(1,Number(demonLordSnapshot.maxHp)||record.maxHp||1);
     record.status=record.hp<=0?"dead":"active";
     record.injuries=JSON.parse(JSON.stringify(demonLordSnapshot.injuries||record.injuries||[]));
     record.equipment=JSON.parse(JSON.stringify(demonLordSnapshot.equipment||record.equipment||{}));
    }
    for(const member of battleEnemies){
     if(member?._raidMemberType==="vassal"||member?.isVassal===true||member?.vassal===true){
      const id=String(member.vassalId||member.id||"");
      const target=(record.vassals||[]).find(item=>String(item.id)===id);
      if(target)Object.assign(target,JSON.parse(JSON.stringify(member)));
     }else if(member?._raidMemberType==="unit"){
      const target=(record.armies?.stacks||[]).find(item=>String(item.id)===String(member.id));
      if(target)Object.assign(target,JSON.parse(JSON.stringify(member)));
     }
    }
    record.dungeon={...(record.dungeon||{}),generated:true,layoutGenerated:true,
     floorCount:record.playerRaidDungeon.floorCount,estimatedFloorCount:Math.max(1,Number(record.level)||1),
     roomCount:record.playerRaidDungeon.roomCount,trapCount:record.playerRaidDungeon.trapCount,
     generatedThroughLevel:record.playerRaidDungeon.generatedThroughLevel};
    await saveDemonLordCohort(databaseId,[record]);
   }
  }
 }catch(error){settlementError=error;console.error("Rival dungeon settlement failed:",error);}
 const home=engine.load(active.homeDungeonState);
 // Keep the player's home dungeon, allied positions, and prisoner ownership intact.
 const copyKeys=["hp","maxHp","stamina","maxStamina","mana","maxMana","xp","totalXP","rank","stats","sp","equipment","injuries","skills","activeSkills","startingSkill","status","gold","silver","copper"];
 for(const key of copyKeys)if(engineState.player?.[key]!==undefined)home.player[key]=JSON.parse(JSON.stringify(engineState.player[key]));
 if(engineState.inventory)home.inventory=JSON.parse(JSON.stringify(engineState.inventory));
 if(engineState.player?.position)home.player.position=JSON.parse(JSON.stringify(active.homePlayerPosition||home.player.position));
 const homeUnits=new Map((home.units||[]).map(unit=>[String(unit.id),unit]));
 for(const updated of engineState.units||[]){
  const target=homeUnits.get(String(updated.id));if(!target)continue;
  const position=target.position&&JSON.parse(JSON.stringify(target.position)),floorId=target.floorId,guardPosition=target.guardPosition&&JSON.parse(JSON.stringify(target.guardPosition));
  Object.assign(target,JSON.parse(JSON.stringify(updated)));
  if(position)target.position=position;if(floorId)target.floorId=floorId;if(guardPosition)target.guardPosition=guardPosition;
 }
 const homeVassals=new Map((home.vassals||[]).map(vassal=>[String(vassal.id),vassal]));
 for(const updated of engineState.vassals||[]){
  const target=homeVassals.get(String(updated.id));if(target)Object.assign(target,JSON.parse(JSON.stringify(updated)));
 }
 const sourceIntel=engineState.world?.intelligence?.demonLord?.dossiers?.dungeons?.[String(active.dungeonId)]||null;
 if(sourceIntel){
  home.world=home.world||{};home.world.intelligence=home.world.intelligence||{};
  home.world.intelligence.demonLord=home.world.intelligence.demonLord||{reports:[],dossiers:{}};
  const root=home.world.intelligence.demonLord;
  root.reports=Array.isArray(root.reports)?root.reports:[];
  root.dossiers=root.dossiers&&typeof root.dossiers==="object"?root.dossiers:{};
  root.dossiers.dungeons=root.dossiers.dungeons&&typeof root.dossiers.dungeons==="object"?root.dossiers.dungeons:{};
  root.dossiers.dungeons[String(active.dungeonId)]=JSON.parse(JSON.stringify(sourceIntel));
 }
 if(home.world?.activeRivalInvasion)delete home.world.activeRivalInvasion;
 state.dungeonState=home;
 state.globalTurn=Math.max(1,Number(active.outerGlobalTurn)||Number(state.globalTurn)||1);
 state.day=Math.max(1,Number(active.outerDay)||Number(state.day)||1);
 state.turn=Math.max(1,Number(active.outerTurn)||((state.globalTurn-1)%3)+1);
 dungeonInitializedForFrame=false;dungeonInitSentFor=null;
 sendDungeonInit();show("game");
 const invadeStatus=$("rivalInvasionStatus");
 if(invadeStatus)invadeStatus.textContent=settlementError
  ?"Invasion ended; home dungeon restored, but rival results could not be saved: "+String(settlementError.message||settlementError)
  :"Rival dungeon invasion completed. Home dungeon restored.";
 refreshRivalDungeonInvadeControl();
 return true;
}
function selectTileAt(x,y,which){
 if(x<0||y<0||x>=MAP_W||y>=MAP_H)return;
 const tile=tileAt(x,y);
 if(!tile){
  if(which==='setup'){pendingStart=null;$('claimTerritoryBtn').hidden=true;drawMap(which)}
  else{selectedTileId=null;drawMap(which)}
  return;
 }
 if(which==='setup')pendingStart=tile;
 else{
  selectedTileId=tile.id;
  const country=countryForTerritory(tile.id),feature=getWorldTileSet(tile),population=state?.world?.population,pop=population?.populationByTile?.[tile.id]||0,isDemonLord=population?.demonLordAssignments?.includes(tile.id),settlementName=country?.settlementNamesByTerritory?.[tile.id];
  $('territoryInfo').textContent=tile.id+' · '+tile.region+' · '+ownerFor(tile).toUpperCase()+' · '+(TERRAIN_TYPES[tile.terrain]?.name||'Unknown Terrain').toUpperCase()+' · '+(feature?.name||'No Building Feature')+(settlementName?' · '+settlementName:'')+' · Population: '+pop.toLocaleString()+(isDemonLord?' · Demon Lord assigned':'')+' · '+tile.neighbors.length+' bordering territories'+(country?' · * '+window.GameCountryNaming.formatCountryName(country)+(country.origin?' · Origin: '+country.origin:''):'');
 }
 drawMap(which);if(which==='game'){refreshRivalDungeonInvadeControl();renderExpeditionPanel();}
}
function migrateSave(s){if(!s)return s;if(s.saveFormat==='three-factions-world-state'&&s.saveFormatVersion>=2&&s.version>=7&&s.world?.mapId===MAP_ID)return s;if(s.version>=7&&s.world?.mapId===MAP_ID)return {...s,saveFormat:'three-factions-world-state',saveFormatVersion:1};const oldDay=s.day||1,oldTurn=s.turn||1,oldLevel=s.level||1,oldAp=s.ap??100,oldApMax=s.apMax||100,seed=s.seed||1;return {...s,version:7,day:oldDay,turn:oldTurn,level:oldLevel,ap:oldAp,apMax:oldApMax,seed,faction:s.faction||'Chaos',territory:'The Heartlands · FR-10000',startTerritoryId:'FR-10000',started:true,world:{schemaVersion:2,mapId:MAP_ID,territoryCount:TILE_TARGET,landThreshold:LAND_THRESHOLD,owners:{'FR-10000':'you'}},migrationNotice:'Your save was moved to the Mythic Continents atlas. Day, turn, level, and action points were preserved.'}}
function createSaveSnapshot(){
 if(!state?.started)throw new Error('Start a game before saving.');
 const frame=$('dungeonFrame'),engine=frame?.contentWindow?.GameEngine;
 if(!state.dungeonState||!engine?.save)throw new Error('The dungeon is still initializing. Please wait a moment, then save again.');
 // Serialize adventurer groups one by one; the rest of the dungeon state is serialized without them.
 const source=state.dungeonState,order=source.world?.order,named=order?.namedAdventurers;
 const dungeonState=JSON.parse(engine.save(named?{...source,world:{...source.world,order:{...order,namedAdventurers:{}}}}:source));
 const adventurerParts=named?Object.fromEntries(Object.entries(named).map(([group,value])=>[group,window.SharedProfiles.pack(value)])):undefined;
 return {saveFormat:'three-factions-world-state',saveFormatVersion:3,version:7,faction:state.faction||'Chaos',seed:state.seed,started:true,day:state.day||1,turn:state.turn||1,globalTurn:state.globalTurn||((Math.max(1,state.day||1)-1)*3+(state.turn||1)),level:state.level||1,ap:state.ap??100,apMax:state.apMax||100,territory:state.territory,startTerritoryId:state.startTerritoryId,created:state.created,gameOver:state.gameOver||null,world:state.world?JSON.parse(JSON.stringify(state.world)):null,dungeonState,adventurerParts};
}
function requestSaveGame(){
 if(!state?.started){alert('Start a game before saving.');return}
 if(state.world?.demonLordCohorts&&(!state.world.demonLordCohorts.ready||state.world.demonLordCohorts.processing||state.world.demonLordCohorts.processingFailed)){alert('Saving is unavailable until rival Demon Lord simulation is complete.');return}
 const choice=prompt('Save to slot 1, 2, or 3?','1');
 if(!['1','2','3'].includes(choice))return;
 pendingSaveSlot=Number(choice);
 const frame=$('dungeonFrame');
 if(frame?.contentWindow&&dungeonInitializedForFrame){
  frame.contentWindow.postMessage({type:'dungeon-save-snapshot-request'},'*');
  return;
 }
 saveWorldAndDungeonToSlot(pendingSaveSlot).catch(error=>console.error('Save failed:',error));
}
async function saveWorldAndDungeonToSlot(slot){
 if(!state?.started||![1,2,3].includes(Number(slot)))return;
 let copiedSetId=null;
 try{
  const key="threefactions_save_"+slot,previous=await readSaveByKey(key),save=createSaveSnapshot();
  save.cloudLocalSavedAt=new Date().toISOString();
  const sourceSetId=save.world?.demonLordCohorts?.databaseId||save.world?.demonLordCohorts?.storageSetId;
  if(save.world?.demonLordCohorts&&!save.world.demonLordCohorts.ready)throw new Error("Rival Demon Lord processing must finish before saving.");
  if(sourceSetId){
   copiedSetId=makeDemonLordDatabaseId("save_"+slot+"_"+save.seed);
   await copyDemonLordDatabase(sourceSetId,copiedSetId,save.world.demonLordCohorts);
   save.world.demonLordCohorts.databaseId=copiedSetId;save.world.demonLordCohorts.storageSetId=copiedSetId;
  }
  const storage=await writeSaveByKey(key,save);pendingSaveSlot=null;
  const oldSetId=previous?.world?.demonLordCohorts?.storageSetId;
  if(oldSetId&&oldSetId!==sourceSetId&&oldSetId!==copiedSetId)await deleteDemonLordDatabase(oldSetId).catch(error=>console.warn("Old cohort snapshot cleanup failed.",error));
  copiedSetId=null;
  const cloudResult=await syncLocalSaveToCloud(key).catch(error=>({status:"queued",error}));
  const cloudMessage=cloudResult.status==="published"?" Cloud synchronized.":cloudResult.status==="conflict"?" Saved locally; resolve the cloud conflict from Load Save.":cloudResult.status==="queued"?" Saved locally; cloud upload failed: "+String(cloudResult.error?.message||cloudResult.error):"";
  alert("Saved the complete game (world, dungeon, and rival Demon Lord cohorts) to Save Slot "+slot+"."+(storage==="IndexedDB"?"":" Using browser storage fallback.")+cloudMessage);
 }catch(error){
  if(copiedSetId)await deleteDemonLordDatabase(copiedSetId).catch(()=>{});
  pendingSaveSlot=null;console.error("Could not save complete game state:",error);alert("Save failed: "+error.message);
 }
}
async function autoSaveGame(){
 if(autosaveInFlight)return;
 if(state?.world?.demonLordCohorts&&(!state.world.demonLordCohorts.ready||state.world.demonLordCohorts.processing||state.world.demonLordCohorts.processingFailed))return;
 const globalTurn=Number(state?.globalTurn)||0;if(!globalTurn||globalTurn%7!==0)return;
 autosaveInFlight=true;let copiedSetId=null;
 try{
  await ensureSaveStorage();
  const existing=[];
  for(let i=1;i<=3;i++){const save=await readSaveByKey("threefactions_autosave_"+i);if(save)existing.push({slot:i,save});}
  if(existing.some(item=>Number(item.save.globalTurn)===globalTurn&&item.save.seed===state.seed))return;
  const save=createSaveSnapshot(),now=new Date();save.cloudLocalSavedAt=now.toISOString();save.autosaveAt=now.toISOString();save.autosaveLabel=now.toLocaleString();save.autosaveTurn=globalTurn;
  let target=1;for(let i=1;i<=3;i++)if(!existing.some(item=>item.slot===i)){target=i;break}
  if(existing.length>=3)target=existing.reduce((old,item)=>Number(item.save.autosaveAt?Date.parse(item.save.autosaveAt):0)<Number(old.save.autosaveAt?Date.parse(old.save.autosaveAt):0)?item:old).slot;
  const previous=existing.find(item=>item.slot===target)?.save,sourceSetId=save.world?.demonLordCohorts?.databaseId||save.world?.demonLordCohorts?.storageSetId;
  if(sourceSetId){
   copiedSetId=makeDemonLordDatabaseId("autosave_"+target+"_"+save.seed);
   await copyDemonLordDatabase(sourceSetId,copiedSetId,save.world.demonLordCohorts);
   save.world.demonLordCohorts.databaseId=copiedSetId;save.world.demonLordCohorts.storageSetId=copiedSetId;
  }
  const autosaveKey="threefactions_autosave_"+target;
  await writeSaveByKey(autosaveKey,save);
  const oldSetId=previous?.world?.demonLordCohorts?.storageSetId;
  if(oldSetId&&oldSetId!==sourceSetId&&oldSetId!==copiedSetId)await deleteDemonLordDatabase(oldSetId).catch(error=>console.warn("Old autosave cohort cleanup failed.",error));
  copiedSetId=null;
  await syncLocalSaveToCloud(autosaveKey).catch(error=>console.warn("Autosave cloud upload failed:",error));
  console.info("Autosaved world progress at global turn "+globalTurn+" ("+save.autosaveLabel+").");
 }catch(error){
  if(copiedSetId)await deleteDemonLordDatabase(copiedSetId).catch(()=>{});
  console.error("Autosave failed:",error);
 }finally{autosaveInFlight=false;}
}
async function loadSaveData(saved){
 try{
  if(saved?.adventurerChunks)saved=await window.SaveChunks.hydrate(await openSaveDatabase(),SAVE_DB_STORE,saved);
  const loaded=migrateSave(saved);
  const sourceSetId=loaded.world?.demonLordCohorts?.databaseId||loaded.world?.demonLordCohorts?.storageSetId;
  if(loaded.world?.demonLordCohorts?.ready&&sourceSetId){
   const runtimeSetId=makeDemonLordDatabaseId("loaded_"+loaded.seed);
   await deleteOrphanedDemonLordDatabases().catch(error=>console.warn("Unused Lord database cleanup failed.",error));
   navigator.storage?.persist?.().catch(()=>{});
   try{await copyDemonLordDatabase(sourceSetId,runtimeSetId,loaded.world.demonLordCohorts);}
   catch(error){await deleteDemonLordDatabase(runtimeSetId).catch(()=>{});throw error;}
   holdDemonLordDatabase(runtimeSetId);
   loaded.world.demonLordCohorts.databaseId=runtimeSetId;loaded.world.demonLordCohorts.storageSetId=runtimeSetId;
  }else if(loaded.world){
   loaded.world.demonLordCohorts={schemaVersion:1,ready:false,status:"initializing",storageSetId:null};
  }
  state=loaded;selectedTileId=null;
  state.globalTurn=Number(state.globalTurn)||((Math.max(1,state.day||1)-1)*3+(state.turn||1));
  state.dungeonState=state.dungeonState||null;countryBorderPath=null;
  ensureWorld();renderGame();sendDungeonInit();show("game");drawMap("game");
 }catch(error){
  console.error("Could not load Demon Lord cohort data:",error);
  alert("The save could not be loaded because its rival Demon Lord cohort data is unavailable: "+String(error?.message||error));
  show("saves");
 }
}
async function uploadSlotToCloud(slot){
 const key='threefactions_save_'+slot;
 try{
  if(!cloudSaveClient)throw new Error('The cloud is not connected. Reload and try again.');
  const save=await readSaveByKey(key);if(!save)throw new Error('That slot is empty.');
  const label='Slot '+slot+' (Day '+save.day+', Turn '+(save.turn||1)+', Level '+save.level+')';
  if(!confirm('Make '+label+' the current cloud save?'))return;
  const head=await cloudSaveClient.readHead();
  const result=await syncLocalSaveToCloud(key,{force:true,expectedRevision:Number(head.revision)||0});
  if(result.status!=='published')throw new Error(String(result.error?.message||result.status));
  await refreshCloudSaveHistory();
  alert(label+' is now the cloud save.');
 }catch(error){alert('Upload failed: '+error.message);}
}
async function renderSaves(){
 await ensureSaveStorage();
 const autoList=$('autoSaveList');autoList.innerHTML='';
 for(let i=1;i<=3;i++){
  const saved=await readSaveByKey('threefactions_autosave_'+i),box=document.createElement('div');box.className='panel';
  if(saved){const info=document.createElement('div');info.innerHTML='<b>Autosave '+i+'</b><div class="small">'+(saved.autosaveLabel||saved.autosaveAt||'Timestamp unavailable')+' · Day '+saved.day+' · Turn '+saved.turn+' · Level '+saved.level+'</div>';const load=document.createElement('button');load.textContent='Load Autosave';load.onclick=async()=>loadSaveData(await readSaveByKey('threefactions_autosave_'+i));box.append(info,load)}
  else box.innerHTML='<b>Autosave '+i+'</b><div class="small">Empty</div>';
  autoList.appendChild(box);
 }
 const list=$('saveList');list.innerHTML='';
 for(let i=1;i<=slots;i++){
  const saved=await readSaveByKey('threefactions_save_'+i),box=document.createElement('div');box.className='panel';
  if(saved){try{const current=migrateSave(saved),info=document.createElement('div');info.innerHTML='<b>Slot '+i+'</b><div class="small">'+current.faction+' · Day '+current.day+' · Turn '+(current.turn||1)+' · Level '+current.level+(current.migrationNotice?' · Fantasy map migration':'')+'</div>';const load=document.createElement('button');load.textContent='Load';load.onclick=async()=>loadSaveData(await readSaveByKey('threefactions_save_'+i));const up=document.createElement('button');up.textContent='Upload Slot '+i+' to cloud';up.onclick=()=>uploadSlotToCloud(i);box.append(info,load,up)}catch{box.textContent='Slot '+i+' · Invalid save'}}
  else box.innerHTML='<b>Slot '+i+'</b><div class="small">Empty</div>';
  list.appendChild(box);
 }
}
async function boot(){
 $('atlasStatus').textContent='Loading the uploaded map…';
 try{
  if(!worldImage.complete)await new Promise((resolve,reject)=>{worldImage.onload=resolve;worldImage.onerror=()=>reject(new Error('Could not load world_map_game.jpg.'))});
  if(!worldImage.naturalWidth)throw new Error('world_map_game.jpg could not be read.');
  await ensureSaveStorage();
  await initializeCloudSaves();
  await refreshCloudSaveHistory();
  await loadCountryNameData();
  generateTerritories();mapReady=true;
  attachMapControls();document.querySelectorAll('[data-map-zoom]').forEach(btn=>btn.onclick=()=>changeMapZoom(btn.dataset.map,btn.dataset.mapZoom));$('chooseChaos').disabled=false;
  $('atlasStatus').textContent=tiles.length.toLocaleString()+' territories ready. You can choose Chaos.';
  

 }catch(error){
  $('atlasStatus').textContent='World map failed to initialize: '+error.message+' Reload the game to retry.';
  console.error(error);
 }
}
boot();
</script><script src="named-character-portraits.js?v=named-character-portraits-20261231-1"></script><script src="diplomacy-ui.js?v=known-party-details-20261231-1"></script></body></html>