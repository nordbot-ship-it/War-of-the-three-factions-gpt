/* Class-by-class authored skill identities. Loaded before skill-system.js. */
(() => {
  "use strict";
  const profiles = {
  "footman": {
    "className": "Footman",
    "category": "Tank",
    "focus": "disciplined line infantry; formation spacing and shield-to-shield defence",
    "prohibited": "No spellcasting or healing",
    "ultimate": "Lock a battle line in place and redirect attacks into its ranks"
  },
  "guard": {
    "className": "Guard",
    "category": "Tank",
    "focus": "watchful perimeter defence; intercept threats and punish approaches",
    "prohibited": "No healing or ranged-caster kit",
    "ultimate": "Perfect Intercept: intercept every hostile attack aimed at a chosen ally, then counter"
  },
  "shield_infantry": {
    "className": "Shield Infantry",
    "category": "Tank",
    "focus": "shield-wall formation; brace, advance and repel groups",
    "prohibited": "No magical nukes or healing",
    "ultimate": "Shieldwall Domain: an advancing wall that crushes and displaces enemy formations"
  },
  "sentry": {
    "className": "Sentry",
    "category": "Tank",
    "focus": "sentinel post; detection, watch arcs and ranged interception",
    "prohibited": "No healing; defensive post rather than mobile bruiser",
    "ultimate": "Unblinking Watch: expose every hostile and automatically intercept the first attack from each"
  },
  "bulwark": {
    "className": "Bulwark",
    "category": "Tank",
    "focus": "immovable defensive mass; barriers, bracing and damage absorption",
    "prohibited": "No healing or offensive spell kit",
    "ultimate": "Citadel of the Last Wall: a temporary fortification that absorbs a massive finite damage pool"
  },
  "militia_defender": {
    "className": "Militia Defender",
    "category": "Tank",
    "focus": "improvised defence; teamwork, scavenged shields and stubborn survival",
    "prohibited": "No advanced magic or high-speed duelling",
    "ultimate": "Rally of the Common Line: nearby allies stand together and share incoming pressure"
  },
  "gatekeeper": {
    "className": "Gatekeeper",
    "category": "Tank",
    "focus": "threshold control; deny passage, shove intruders back and hold narrow approaches",
    "prohibited": "No healing or ranged magic",
    "ultimate": "The Uncrossable Gate: hostile movement and passage through a chosen lane are sealed"
  },
  "man_at_arms": {
    "className": "Man-at-Arms",
    "category": "Tank",
    "focus": "trained weapon-and-shield soldier; disciplined counters and weapon drills",
    "prohibited": "No healing or magical artillery",
    "ultimate": "Armsmaster's Muster: a sequence of perfectly timed guards and counterstrikes"
  },
  "heavy_infantry": {
    "className": "Heavy Infantry",
    "category": "Tank",
    "focus": "heavy armour and measured advances; stagger resistance and crushing contact",
    "prohibited": "No healing or caster-style attacks",
    "ultimate": "Iron March: an unstoppable armoured advance that breaks enemy guard and formation"
  },
  "shieldbearer": {
    "className": "Shieldbearer",
    "category": "Tank",
    "focus": "shield mastery; angled blocks, ally cover and shield bashes",
    "prohibited": "No healing or offensive magic",
    "ultimate": "Living Rampart: a mobile shield domain protects allies behind the bearer"
  },
  "sentinel": {
    "className": "Sentinel",
    "category": "Tank",
    "focus": "alert guardian; threat marking, interception and counter timing",
    "prohibited": "No healing or ranged magical damage",
    "ultimate": "Sentinel's Edict: mark a protected ally; attacks against them trigger guaranteed interception"
  },
  "ironclad": {
    "className": "Ironclad",
    "category": "Tank",
    "focus": "armour endurance; harden, brace and retaliate against heavy blows",
    "prohibited": "No healing or spellcasting",
    "ultimate": "Adamant Shell: near-total mitigation for a short, finite window, followed by a retaliatory shock"
  },
  "guardian": {
    "className": "Guardian",
    "category": "Tank",
    "focus": "ally protection; body-blocking, guard links and threat redirection",
    "prohibited": "No damage-focused spell kit or solo assassin tricks",
    "ultimate": "Guardian's Covenant: bind the party's survival to one protected charge"
  },
  "phalanx_soldier": {
    "className": "Phalanx Soldier",
    "category": "Tank",
    "focus": "spear-and-shield ranks; layered reach and formation thrusts",
    "prohibited": "No healing or free-form spellcasting",
    "ultimate": "Phalanx of the Unbroken Sun: a unified spear wall attacks and defends as one"
  },
  "tower_guard": {
    "className": "Tower Guard",
    "category": "Tank",
    "focus": "long-reach perimeter defence; elevated guard arcs and area denial",
    "prohibited": "No healing or fast assassin movement",
    "ultimate": "Tower's Reach: a vast defensive arc that denies approach and punishes entry"
  },
  "bodyguard": {
    "className": "Bodyguard",
    "category": "Tank",
    "focus": "personal protection; intercept, escort, disarm and counter for one chosen ally",
    "prohibited": "No broad offensive magic or party healing",
    "ultimate": "No Step Past Me: all hostile intent against the chosen charge is intercepted"
  },
  "knight": {
    "className": "Knight",
    "category": "Tank",
    "focus": "longsword-and-shield knight; mounted-style charge, disciplined cuts and guard",
    "prohibited": "No healing unless explicitly a Paladin-like specialization",
    "ultimate": "Knight's Vow: a single charge that breaks the enemy line and protects the allies behind"
  },
  "paladin": {
    "className": "Paladin",
    "category": "Tank",
    "focus": "holy oath and shield; radiant defence, judgement and limited restorative blessing",
    "prohibited": "No generic mage artillery or assassin techniques",
    "ultimate": "Sanctified Bastion: a holy refuge that shields allies and punishes attackers"
  },
  "oathbearer": {
    "className": "Oathbearer",
    "category": "Tank",
    "focus": "vow-bound defender; oath marks, sacrifice and duty-based protection",
    "prohibited": "No unrelated elemental spell kit",
    "ultimate": "Oath Fulfilled: take a chosen ally's lethal blow and return its force against the attacker"
  },
  "warden": {
    "className": "Warden",
    "category": "Tank",
    "focus": "containment and restraint; bind dangerous targets and hold territory",
    "prohibited": "No healing or high-damage caster kit",
    "ultimate": "Warden's Sentence: imprison a chosen hostile in an inescapable restraint field"
  },
  "vanguard": {
    "className": "Vanguard",
    "category": "Tank",
    "focus": "frontline breach; charge, shield-break and create space for allies",
    "prohibited": "No healing or backline sniping",
    "ultimate": "First Through: a breach-domain that opens the enemy formation and draws fire"
  },
  "fortress_knight": {
    "className": "Fortress Knight",
    "category": "Tank",
    "focus": "siege defence; layered guard, fortification and heavy counterattacks",
    "prohibited": "No healing or agile assassin moves",
    "ultimate": "Mobile Fortress: erect a temporary fortress around the party and retaliate against assaults"
  },
  "dreadnought": {
    "className": "Dreadnought",
    "category": "Tank",
    "focus": "relentless heavy combat; poise, stagger and crushing retaliation",
    "prohibited": "No healing or ranged spellcasting",
    "ultimate": "Dreadnought Protocol: become an unstoppable siege presence that cannot be displaced"
  },
  "bastion_guard": {
    "className": "Bastion Guard",
    "category": "Tank",
    "focus": "bastion defence; barriers, cover lanes and shared protection",
    "prohibited": "No offensive mage kit or healing spam",
    "ultimate": "Bastion of a Thousand Shields: a layered party-wide barrier with a finite reserve"
  },
  "templar": {
    "className": "Templar",
    "category": "Tank",
    "focus": "consecrated martial defence; warding, judgement and shielded charges",
    "prohibited": "No elemental mage kit or generic healing pool",
    "ultimate": "Temple of the Vow: consecrate the field so hostile attacks are judged and repelled"
  },
  "juggernaut": {
    "className": "Juggernaut",
    "category": "Tank",
    "focus": "momentum and unstoppable impact; charges, shoves and armour-breaking",
    "prohibited": "No healing, stealth or delicate ranged attacks",
    "ultimate": "Worldweight Charge: build unstoppable momentum and devastate a chosen path"
  },
  "aegis_defender": {
    "className": "Aegis Defender",
    "category": "Tank",
    "focus": "reflective defence; deflect force and punish attackers",
    "prohibited": "No healing or unrelated spell damage",
    "ultimate": "Aegis Reversal: reflect a bounded portion of incoming damage back at its sources"
  },
  "aegis_knight": {
    "className": "Aegis Knight",
    "category": "Tank",
    "focus": "elite aegis-and-longsword defender; aura-like guard and precise counters",
    "prohibited": "No generic healer skills or ranged-mage pool",
    "ultimate": "Absolute Aegis: create a personal defensive domain that converts blocked force into a decisive counter"
  },
  "immortal_guardian": {
    "className": "Immortal Guardian",
    "category": "Tank",
    "focus": "regeneration, persistence and protection against attrition",
    "prohibited": "No offensive mage artillery or assassin kit",
    "ultimate": "Eternal Watch: survive otherwise fatal pressure for a limited duration while guarding allies"
  },
  "worldshield": {
    "className": "Worldshield",
    "category": "Tank",
    "focus": "battlefield-scale protection; anchor, shelter and deny territory",
    "prohibited": "No healing spam or ordinary melee-only kit",
    "ultimate": "Worldshield Domain: designate a protected territory where allied positions cannot be overrun"
  },
  "king_of_kings": {
    "className": "King of Kings",
    "category": "Tank",
    "focus": "sovereign champion; command presence, royal guard and supreme martial defence",
    "prohibited": "No generic spellcaster or healer kit",
    "ultimate": "Sovereign Mandate: command the battlefield's defensive hierarchy and personally answer the greatest threat"
  },
  "brawler": {
    "className": "Brawler",
    "category": "Physical Fighter",
    "focus": "close-quarters fists; hooks, body shots, grapples and pressure",
    "prohibited": "No spellcasting, ranged weapons or healing",
    "ultimate": "Eightfold Impact: a chained body-strike sequence that overwhelms guard"
  },
  "swordsman": {
    "className": "Swordsman",
    "category": "Physical Fighter",
    "focus": "longsword fundamentals; cuts, thrusts, parries and footwork",
    "prohibited": "No healing or spellcaster actions",
    "ultimate": "Sword Saint's Arc: one perfect sword sequence with escalating cuts"
  },
  "axeman": {
    "className": "Axeman",
    "category": "Physical Fighter",
    "focus": "heavy axe technique; cleaves, hooks, armour splitting and momentum",
    "prohibited": "No healing or spellcasting",
    "ultimate": "Worldsplitter's Hew: a colossal armour-breaking cleave"
  },
  "spearman": {
    "className": "Spearman",
    "category": "Physical Fighter",
    "focus": "spear reach; thrust lines, sweeps, counters and zone control",
    "prohibited": "No healing or unrelated magic",
    "ultimate": "Unbroken Thrustline: command a corridor with layered, unavoidable spear strikes"
  },
  "club_fighter": {
    "className": "Club Fighter",
    "category": "Physical Fighter",
    "focus": "blunt-force impact; stagger, knockdown and guard crushing",
    "prohibited": "No healing or spellcasting",
    "ultimate": "Mountainfall Blow: one devastating impact that shatters poise and armour"
  },
  "pit_fighter": {
    "className": "Pit Fighter",
    "category": "Physical Fighter",
    "focus": "arena brawling; feints, grapples, dirty counters and finishing holds",
    "prohibited": "No spellcasting or healing",
    "ultimate": "Pit Champion's Rule: isolate one opponent in a brutal no-retreat duel"
  },
  "knifeman": {
    "className": "Knifeman",
    "category": "Physical Fighter",
    "focus": "knife work; quick cuts, close thrusts and evasive positioning",
    "prohibited": "No healing or elemental spellcasting",
    "ultimate": "Hundred Hidden Points: a precise multi-angle knife execution"
  },
  "thug": {
    "className": "Thug",
    "category": "Physical Fighter",
    "focus": "dirty street fighting; ambushes, shoves, improvised weapons and intimidation",
    "prohibited": "No healing or formal spell kit",
    "ultimate": "No Rules Brawl: turn the nearby fight into a chaotic close-range beatdown"
  },
  "berserker": {
    "className": "Berserker",
    "category": "Physical Fighter",
    "focus": "rage-fuelled weapon assault; pain conversion and escalating pressure",
    "prohibited": "No healing or ranged spellcasting",
    "ultimate": "Redline Frenzy: trade safety for an overwhelming rampage"
  },
  "lancer": {
    "className": "Lancer",
    "category": "Physical Fighter",
    "focus": "long spear charges; momentum, piercing lines and mounted-style attacks",
    "prohibited": "No healing or spellcasting",
    "ultimate": "Heaven-Piercing Charge: a full-lane unstoppable lance assault"
  },
  "martial_artist": {
    "className": "Martial Artist",
    "category": "Physical Fighter",
    "focus": "disciplined unarmed forms; counters, pressure points and body control",
    "prohibited": "No ordinary weapon or healing skills",
    "ultimate": "Perfect Form: chain counters and pressure-point strikes without losing rhythm"
  },
  "greatweapon_fighter": {
    "className": "Greatweapon Fighter",
    "category": "Physical Fighter",
    "focus": "greatsword and heavy-weapon control; wide arcs and committed blows",
    "prohibited": "No healing or spellcasting",
    "ultimate": "Colossus Cleave: a battlefield-wide heavy-weapon arc"
  },
  "cutpurse": {
    "className": "Cutpurse",
    "category": "Physical Fighter",
    "focus": "quick theft and opportunistic knife attacks; disarm and resource theft",
    "prohibited": "No healing or direct spellcasting",
    "ultimate": "Empty the King's Hand: disarm, strip and execute a chosen target's exposed guard"
  },
  "skirmisher": {
    "className": "Skirmisher",
    "category": "Physical Fighter",
    "focus": "hit-and-run melee; rapid reposition, feints and pursuit",
    "prohibited": "No healing or stationary tanking kit",
    "ultimate": "Vanishing Engagement: strike through multiple positions before enemies can respond"
  },
  "trapper": {
    "className": "Trapper",
    "category": "Physical Fighter",
    "focus": "physical traps, snares and prepared ambushes; immobilize and punish movement",
    "prohibited": "No healing or elemental mage artillery",
    "ultimate": "Killing Ground: turn a defined combat area into a coordinated trap field"
  },
  "scout": {
    "className": "Scout",
    "category": "Physical Fighter",
    "focus": "reconnaissance and ambush; precise opening strikes and evasive movement",
    "prohibited": "No healing or heavy tanking kit",
    "ultimate": "Ghostpath Ambush: exploit every detected opening for a coordinated first strike"
  },
  "weaponmaster": {
    "className": "Weaponmaster",
    "category": "Physical Fighter",
    "focus": "adaptive weapon mastery; switch techniques and exploit weapon matchups",
    "prohibited": "No healing or generic spellcasting",
    "ultimate": "Arsenal Without Limit: chain the defining techniques of mastered weapon forms"
  },
  "gladiator": {
    "className": "Gladiator",
    "category": "Physical Fighter",
    "focus": "arena spectacle and pressure; counters, sweeping attacks and crowd momentum",
    "prohibited": "No healing or spellcasting",
    "ultimate": "Grand Arena: force a chosen duel while crowd momentum empowers every exchange"
  },
  "champion": {
    "className": "Champion",
    "category": "Physical Fighter",
    "focus": "honourable single-combat mastery; perfect attacks and resilient resolve",
    "prohibited": "No healing or mage abilities",
    "ultimate": "Champion's Certain Victory: challenge one foe and dominate every exchange"
  },
  "duelist": {
    "className": "Duelist",
    "category": "Physical Fighter",
    "focus": "precision fencing; parries, ripostes, feints and disarming thrusts",
    "prohibited": "No healing or spellcasting",
    "ultimate": "One Perfect Exchange: read and punish a target's next committed action"
  },
  "assassin": {
    "className": "Assassin",
    "category": "Physical Fighter",
    "focus": "stealth, vulnerable-point attacks and lethal single-target openings",
    "prohibited": "No healing or overt magic artillery",
    "ultimate": "Silent End: a single concealed execution against a target with a confirmed opening"
  },
  "cutthroat": {
    "className": "Cutthroat",
    "category": "Physical Fighter",
    "focus": "close ambush and brutal finishing cuts; bleeding and interruption",
    "prohibited": "No healing or ranged magic",
    "ultimate": "Throat-Severing Moment: a guaranteed finishing strike against a fully exposed target"
  },
  "nightstalker": {
    "className": "Nightstalker",
    "category": "Physical Fighter",
    "focus": "night pursuit, shadowed approach and repeated flank attacks",
    "prohibited": "No healing or front-line tanking",
    "ultimate": "Hunt Beneath the Dark: plunge the field into darkness and strike from unseen angles"
  },
  "poisoner": {
    "className": "Poisoner",
    "category": "Physical Fighter",
    "focus": "weapon-delivered toxins; poison stacks, weakening and delayed lethality",
    "prohibited": "No healing or generic elemental casting",
    "ultimate": "Venom Sovereign: a toxin sequence that turns every wound into a cascading poison"
  },
  "shadowblade": {
    "className": "Shadowblade",
    "category": "Physical Fighter",
    "focus": "shadow-infused blade attacks; phase steps and ambush cuts",
    "prohibited": "No healing or generic mage support",
    "ultimate": "Shadow-Edge Dominion: attack through shadows from every marked angle"
  },
  "deathstalker": {
    "className": "Deathstalker",
    "category": "Physical Fighter",
    "focus": "relentless predator; mark, pursue and finish wounded prey",
    "prohibited": "No healing or heavy shield-wall tactics",
    "ultimate": "Final Quarry: mark one prey and relentlessly execute its escape routes"
  },
  "saboteur": {
    "className": "Saboteur",
    "category": "Physical Fighter",
    "focus": "physical sabotage; disable equipment, break formations and set charges",
    "prohibited": "No healing or direct spellcasting",
    "ultimate": "Collapse the Plan: disable a target's combat advantages and detonate a prepared chain"
  },
  "phantom_blade": {
    "className": "Phantom Blade",
    "category": "Physical Fighter",
    "focus": "intangible sword movement; phase cuts and spatial feints",
    "prohibited": "No healing or generic mage blasts",
    "ultimate": "Blade Between Moments: strike from a displaced instant through a sequence of phase cuts"
  },
  "soul_assassin": {
    "className": "Soul Assassin",
    "category": "Physical Fighter",
    "focus": "soul-marked precision attacks; harvest vitality and punish one target",
    "prohibited": "No healing or broad elemental spellcasting",
    "ultimate": "Soul's Last Name: sever one marked target's life-thread in a deterministic execution"
  },
  "living_shadow": {
    "className": "Living Shadow",
    "category": "Physical Fighter",
    "focus": "shadow-body combat; split, merge, evade and attack from darkness",
    "prohibited": "No healing or conventional ranged weapons",
    "ultimate": "Night Made Flesh: expand into a living shadow that attacks from every connected dark space"
  },
  "aura_knight": {
    "className": "Aura Knight",
    "category": "Physical Fighter",
    "focus": "mana-aura longsword; projected Aura Blade slashes, body/speed enhancement and absolute sword edge; 8+ martial actives and only 1–2 self-buffs",
    "prohibited": "No healing, generic support actions, physical skills powered only by mana-free defaults, or unrelated elemental spells",
    "ultimate": "Five personal Worlds: a passion-born flaming storm; a high-damage single-target revenge finisher; an absolute-edge World; a thousand-step speed World; and a horizon-spanning Aura Blade World"
  },
  "blade_master": {
    "className": "Blade Master",
    "category": "Physical Fighter",
    "focus": "technical sword supremacy; stance transitions, precision cuts and perfect counters",
    "prohibited": "No healing or unrelated spellcasting",
    "ultimate": "Blade Without Equal: combine every mastered sword stance into one flawless sequence"
  },
  "slinger": {
    "className": "Slinger",
    "category": "Ranged Fighter",
    "focus": "sling projectiles; ricochet, weighted stones and aim disruption",
    "prohibited": "No melee brawler kit or healing",
    "ultimate": "Heaven's Sling: a ricocheting projectile sequence that strikes every marked target"
  },
  "bow_hunter": {
    "className": "Bow Hunter",
    "category": "Ranged Fighter",
    "focus": "hunting bow; tracking shots, weak-point aim and prey control",
    "prohibited": "No melee skills or healing",
    "ultimate": "Perfect Hunt: mark a quarry and land a sequence of unavoidable hunting shots"
  },
  "javelin_thrower": {
    "className": "Javelin Thrower",
    "category": "Ranged Fighter",
    "focus": "javelin throws; piercing trajectory and retrieval pressure",
    "prohibited": "No melee brawler kit or healing",
    "ultimate": "Skyline Impaler: a line of piercing javelins across the battlefield"
  },
  "knife_thrower": {
    "className": "Knife Thrower",
    "category": "Ranged Fighter",
    "focus": "throwing knives; rapid volleys, ricochets and precision marks",
    "prohibited": "No melee knife-fighting kit or healing",
    "ultimate": "Thousand Knives: fill a chosen arc with precision-guided blades"
  },
  "axe_thrower": {
    "className": "Axe Thrower",
    "category": "Ranged Fighter",
    "focus": "throwing axes; heavy projectile impact and shield disruption",
    "prohibited": "No melee axe kit or healing",
    "ultimate": "Storm of Returning Axes: a rotating axe barrage that punishes every exposed target"
  },
  "crossbowman": {
    "className": "Crossbowman",
    "category": "Ranged Fighter",
    "focus": "crossbow use; reload discipline, penetration and pinning",
    "prohibited": "No melee weapon kit or healing",
    "ultimate": "Boltstorm Formation: a coordinated penetrating volley"
  },
  "pistolier": {
    "className": "Pistolier",
    "category": "Ranged Fighter",
    "focus": "single-pistol technique; quick draw, measured shots and recoil control",
    "prohibited": "No melee skills or healing",
    "ultimate": "First Draw, Last Word: a perfect draw sequence against marked hostiles"
  },
  "musketeer": {
    "className": "Musketeer",
    "category": "Ranged Fighter",
    "focus": "musket volleys; formation fire, bayonet-distance control and reload timing",
    "prohibited": "No healing or magic artillery",
    "ultimate": "Grand Volley: synchronised musket fire across the visible enemy line"
  },
  "archer": {
    "className": "Archer",
    "category": "Ranged Fighter",
    "focus": "general bow mastery; rapid shots, precision and arrow control",
    "prohibited": "No melee or healing",
    "ultimate": "Rain of True Arrows: a controlled storm of arrows across multiple marked foes"
  },
  "longbowman": {
    "className": "Longbowman",
    "category": "Ranged Fighter",
    "focus": "longbow range and draw power; armour-piercing distance shots",
    "prohibited": "No melee or healing",
    "ultimate": "Far Horizon: a single extreme-range shot that pierces a line of targets"
  },
  "shortbow_skirmisher": {
    "className": "Shortbow Skirmisher",
    "category": "Ranged Fighter",
    "focus": "mobile shortbow combat; quick releases and evasive firing",
    "prohibited": "No melee or healing",
    "ultimate": "Moving Rain: maintain a relentless moving volley while never holding position"
  },
  "composite_bowman": {
    "className": "Composite Bowman",
    "category": "Ranged Fighter",
    "focus": "composite-bow force; flexible draw, punch-through and rapid release",
    "prohibited": "No melee or healing",
    "ultimate": "Composite Cataclysm: a full-draw shot that fractures a defensive line"
  },
  "harpooner": {
    "className": "Harpooner",
    "category": "Ranged Fighter",
    "focus": "harpoon throws; tether, drag and anchor control",
    "prohibited": "No melee or healing",
    "ultimate": "Leviathan's Hook: impale and drag a chosen target through a lethal firing lane"
  },
  "blowgunner": {
    "className": "Blowgunner",
    "category": "Ranged Fighter",
    "focus": "blowgun darts; toxins, silence and subtle precision",
    "prohibited": "No melee or healing",
    "ultimate": "Breath of Stillness: a near-silent dart sequence that shuts down marked targets"
  },
  "rifleman": {
    "className": "Rifleman",
    "category": "Ranged Fighter",
    "focus": "rifle marksmanship; stable aim, penetration and controlled fire",
    "prohibited": "No melee or healing",
    "ultimate": "Dead-Stable Line: a piercing rifle shot through every aligned target"
  },
  "grenadier": {
    "className": "Grenadier",
    "category": "Ranged Fighter",
    "focus": "hand-thrown explosives; blast placement, fragmentation and area denial",
    "prohibited": "No melee or healing",
    "ultimate": "Saturation Pattern: blanket a chosen zone with a timed explosive sequence"
  },
  "marksman": {
    "className": "Marksman",
    "category": "Ranged Fighter",
    "focus": "precision marksmanship; weak-point shots and target prioritisation",
    "prohibited": "No melee or healing",
    "ultimate": "One Breath, Many Hearts: precision shots chain through a sequence of marked weak points"
  },
  "crossbow_sniper": {
    "className": "Crossbow Sniper",
    "category": "Ranged Fighter",
    "focus": "patient crossbow sniping; penetration, setup and single-shot certainty",
    "prohibited": "No melee or healing",
    "ultimate": "Bolt Beyond Guard: a perfectly placed bolt that ignores ordinary cover and armour gaps"
  },
  "javelin_master": {
    "className": "Javelin Master",
    "category": "Ranged Fighter",
    "focus": "master javelin trajectories; repeated throws, pins and line control",
    "prohibited": "No melee or healing",
    "ultimate": "Spearfall: a field-spanning javelin storm with a guaranteed central hit"
  },
  "chakram_fighter": {
    "className": "Chakram Fighter",
    "category": "Ranged Fighter",
    "focus": "returning circular blades; multi-angle throws and orbiting trajectories",
    "prohibited": "No melee or healing",
    "ultimate": "Orbit of Severance: a ring of chakrams that repeatedly cuts all marked targets"
  },
  "dual_pistol_shooter": {
    "className": "Dual Pistol Shooter",
    "category": "Ranged Fighter",
    "focus": "paired pistols; alternating volleys, crossfire and rapid target switching",
    "prohibited": "No melee or healing",
    "ultimate": "Twin-Horizon Barrage: converging crossfire from both firing hands"
  },
  "sharpshooter": {
    "className": "Sharpshooter",
    "category": "Ranged Fighter",
    "focus": "elite precision shooting; focus, aim windows and devastating single shots",
    "prohibited": "No melee or healing",
    "ultimate": "Perfect Sightline: every shot through one chosen sightline strikes its target"
  },
  "bombardier": {
    "className": "Bombardier",
    "category": "Ranged Fighter",
    "focus": "heavy bombardment; explosive arcs, blast timing and area suppression",
    "prohibited": "No melee or healing",
    "ultimate": "Siegefall: a chained bombardment that reshapes a large combat zone"
  },
  "repeater_gunner": {
    "className": "Repeater Gunner",
    "category": "Ranged Fighter",
    "focus": "repeating firearms; sustained fire, heat and suppression",
    "prohibited": "No melee or healing",
    "ultimate": "Endless Magazine: a sustained firing domain that pins multiple enemies"
  },
  "deadeye": {
    "className": "Deadeye",
    "category": "Ranged Fighter",
    "focus": "single-shot certainty; target analysis and critical precision",
    "prohibited": "No melee or healing",
    "ultimate": "The Last Sight: select one visible target and land a devastating assured shot"
  },
  "artillery_specialist": {
    "className": "Artillery Specialist",
    "category": "Ranged Fighter",
    "focus": "long-range artillery; trajectory calculation and zone saturation",
    "prohibited": "No melee or healing",
    "ultimate": "Coordinates of Ruin: a precisely targeted artillery strike across a large area"
  },
  "demolitionist": {
    "className": "Demolitionist",
    "category": "Ranged Fighter",
    "focus": "structural explosives; chained charges, breaches and controlled collapse",
    "prohibited": "No melee or healing",
    "ultimate": "Total Demolition: a staged detonation sequence that devastates a chosen zone"
  },
  "phantom_marksman": {
    "className": "Phantom Marksman",
    "category": "Ranged Fighter",
    "focus": "ethereal precision shots; phasing projectiles and impossible angles",
    "prohibited": "No melee or healing",
    "ultimate": "Shot From Nowhere: fire from several displaced angles in one instant"
  },
  "master_bombardier": {
    "className": "Master Bombardier",
    "category": "Ranged Fighter",
    "focus": "advanced explosive craft; timed payloads and multi-stage blast patterns",
    "prohibited": "No melee or healing",
    "ultimate": "Grand Ordnance: a carefully sequenced battlefield-wide explosive pattern"
  },
  "death_s_reach": {
    "className": "Death's Reach",
    "category": "Ranged Fighter",
    "focus": "extreme-distance execution shooting; mark, wait and strike from beyond response range",
    "prohibited": "No melee or healing",
    "ultimate": "Beyond the Worldline: one lethal shot from the farthest valid sightline"
  },
  "gunslinger": {
    "className": "Gunslinger",
    "category": "Ranged Fighter",
    "focus": "pistols, rapid draws and trick shots; movement-linked firing",
    "prohibited": "No melee or healing",
    "ultimate": "Sixfold Last Draw: a perfect multi-target draw sequence with no wasted shot"
  },
  "apprentice_mage": {
    "className": "Apprentice Mage",
    "category": "Mage",
    "focus": "foundational arcane bolts, shaping and disciplined spell control",
    "prohibited": "No physical weapon damage and no healing",
    "ultimate": "Arcane Graduation: turn every prepared spell into one convergent arcane strike"
  },
  "fire_caster": {
    "className": "Fire Caster",
    "category": "Mage",
    "focus": "direct fire spells; ignition, flame arcs and burning pressure",
    "prohibited": "No physical damage or healing",
    "ultimate": "Sunheart Eruption: a catastrophic fire domain that consumes the battlefield"
  },
  "frost_caster": {
    "className": "Frost Caster",
    "category": "Mage",
    "focus": "ice magic; shards, freezing fields and brittle shatter effects",
    "prohibited": "No physical damage or healing",
    "ultimate": "Absolute Winter: freeze the battlefield's movement and shatter the frozen field"
  },
  "storm_caster": {
    "className": "Storm Caster",
    "category": "Mage",
    "focus": "storm and lightning magic; chaining arcs and charged air",
    "prohibited": "No physical damage or healing",
    "ultimate": "Eye of the Worldstorm: a storm domain that chains lightning through every hostile"
  },
  "earth_caster": {
    "className": "Earth Caster",
    "category": "Mage",
    "focus": "earth shaping; stone spikes, walls and crushing pressure",
    "prohibited": "No physical damage or healing",
    "ultimate": "Continental Rupture: raise and fracture the battlefield with earth magic"
  },
  "water_caster": {
    "className": "Water Caster",
    "category": "Mage",
    "focus": "water shaping; pressure jets, currents and crushing waves",
    "prohibited": "No physical damage or healing",
    "ultimate": "Abyssal Tide: drown the field in a crushing magical tide"
  },
  "arcane_student": {
    "className": "Arcane Student",
    "category": "Mage",
    "focus": "pure arcane geometry; bolts, barriers and formula control",
    "prohibited": "No physical damage or healing",
    "ultimate": "Perfect Equation: solve and release a single overwhelming arcane formula"
  },
  "necromantic_acolyte": {
    "className": "Necromantic Acolyte",
    "category": "Mage",
    "focus": "minor necromancy; grave energy, spectral hands and curse marks",
    "prohibited": "No physical damage or healing",
    "ultimate": "First Grave: call a spectral host to overwhelm all marked enemies"
  },
  "pyromancer": {
    "className": "Pyromancer",
    "category": "Mage",
    "focus": "advanced flame shaping; explosions, firestorms and ignition chains",
    "prohibited": "No physical damage or healing",
    "ultimate": "Worldfire: turn the combat area into a sustained inferno"
  },
  "cryomancer": {
    "className": "Cryomancer",
    "category": "Mage",
    "focus": "advanced ice shaping; prisons, frozen lances and shatter control",
    "prohibited": "No physical damage or healing",
    "ultimate": "Glacial Prison: seal hostile movement in an absolute frozen domain"
  },
  "electromancer": {
    "className": "Electromancer",
    "category": "Mage",
    "focus": "lightning shaping; conduction, chaining and paralysis",
    "prohibited": "No physical damage or healing",
    "ultimate": "Heaven's Circuit: chain one vast lightning circuit through the enemy force"
  },
  "geomancer": {
    "className": "Geomancer",
    "category": "Mage",
    "focus": "earth magic; terrain pillars, fault lines and stone constructs",
    "prohibited": "No physical damage or healing",
    "ultimate": "Living Mountain: raise a moving stone domain that crushes hostile positions"
  },
  "hydromancer": {
    "className": "Hydromancer",
    "category": "Mage",
    "focus": "water magic; pressure, mist, currents and water constructs",
    "prohibited": "No physical damage or healing",
    "ultimate": "World Ocean: create an oceanic pressure field that controls the entire combat space"
  },
  "windcaller": {
    "className": "Windcaller",
    "category": "Mage",
    "focus": "wind magic; cutting gusts, vacuum pockets and trajectory control",
    "prohibited": "No physical damage or healing",
    "ultimate": "Breath of the Firmament: command every current of air in a battlefield-wide storm"
  },
  "shadow_caster": {
    "className": "Shadow Caster",
    "category": "Mage",
    "focus": "shadow magic; bolts, binding darkness and visibility distortion",
    "prohibited": "No physical damage or healing",
    "ultimate": "Nightfall Beyond Night: extinguish light and attack through connected shadows"
  },
  "spirit_caller": {
    "className": "Spirit Caller",
    "category": "Mage",
    "focus": "spirit magic; spectral bolts, bindings and temporary spirit manifestations",
    "prohibited": "No physical damage or healing",
    "ultimate": "Spirit Procession: unleash a procession of spectral entities against marked enemies"
  },
  "elementalist": {
    "className": "Elementalist",
    "category": "Mage",
    "focus": "multi-element magic; switch elements to exploit resistance and status",
    "prohibited": "No physical damage or healing",
    "ultimate": "Primal Convergence: combine elemental forces into one convergent catastrophe"
  },
  "battle_mage": {
    "className": "Battle Mage",
    "category": "Mage",
    "focus": "combat spellcraft; rapid offensive spells and self-directed arcane enhancement",
    "prohibited": "No physical weapon damage and no healing",
    "ultimate": "War-Sorcery Engine: cast a chained sequence of battle spells without a gap"
  },
  "arcanist": {
    "className": "Arcanist",
    "category": "Mage",
    "focus": "arcane structures, glyphs and formulae; calculated spell effects",
    "prohibited": "No physical damage or healing",
    "ultimate": "Grand Arcanum: inscribe a vast spell matrix and trigger it at once"
  },
  "necromancer": {
    "className": "Necromancer",
    "category": "Mage",
    "focus": "death magic; spectral assault, soul bindings and undead manifestations",
    "prohibited": "No physical damage or healing",
    "ultimate": "Kingdom of the Dead: flood the battlefield with a temporary necromantic dominion"
  },
  "summoner": {
    "className": "Summoner",
    "category": "Mage",
    "focus": "conjuration; call magical entities and coordinate their attacks",
    "prohibited": "No physical weapon damage or healing",
    "ultimate": "Thousandfold Calling: summon a unique overwhelming host for one decisive battle"
  },
  "blood_mage": {
    "className": "Blood Mage",
    "category": "Mage",
    "focus": "blood magic; spend caster HP for powerful offensive spells and bindings",
    "prohibited": "No physical weapon damage or healing; HP cost is central to the discipline",
    "ultimate": "Crimson Genesis: convert the caster's vitality into a devastating blood domain"
  },
  "curse_weaver": {
    "className": "Curse Weaver",
    "category": "Mage",
    "focus": "curse magic; marks, afflictions, delayed triggers and compounding weakness",
    "prohibited": "No physical damage or healing",
    "ultimate": "Thread of Ruin: link all marked enemies so every curse cascades between them"
  },
  "rune_mage": {
    "className": "Rune Mage",
    "category": "Mage",
    "focus": "rune arrays; prepared sigils, spell traps and precise detonations",
    "prohibited": "No physical damage or healing",
    "ultimate": "Runic Worldscript: inscribe a battlefield rune that triggers an ordered chain of effects"
  },
  "spellblade": {
    "className": "Spellblade",
    "category": "Mage",
    "focus": "magical blade constructs and spell-shaped edges; all damage is Magic-based",
    "prohibited": "No physical weapon damage or healing; blade visuals remain magical",
    "ultimate": "Blade of the Written Law: manifest an arcane blade that cuts through magical laws"
  },
  "void_mage": {
    "className": "Void Mage",
    "category": "Mage",
    "focus": "void magic; spatial collapse, erasure pulses and silence",
    "prohibited": "No physical damage or healing",
    "ultimate": "Absolute Null: create a bounded void that consumes hostile magic and space"
  },
  "soul_reaper": {
    "className": "Soul Reaper",
    "category": "Mage",
    "focus": "soul magic; soul marks, drain and spectral scythes",
    "prohibited": "No physical damage or healing",
    "ultimate": "Harvest of Names: reap the souls of marked enemies in a single sweeping rite"
  },
  "archmage": {
    "className": "Archmage",
    "category": "Mage",
    "focus": "supreme arcane breadth; high-order formulas and spell chaining",
    "prohibited": "No physical damage or healing",
    "ultimate": "Archmage's First Principle: rewrite the active magical conditions of the battlefield"
  },
  "elemental_sovereign": {
    "className": "Elemental Sovereign",
    "category": "Mage",
    "focus": "elemental authority; command and combine element-specific domains",
    "prohibited": "No physical damage or healing",
    "ultimate": "Sovereign Elemental World: impose a chosen element as the battlefield's ruling law"
  },
  "worldbreaker": {
    "className": "Worldbreaker",
    "category": "Mage",
    "focus": "catastrophic magic; reality pressure, spatial fracture and world-scale attacks",
    "prohibited": "No physical damage or healing",
    "ultimate": "Worldbreak: rupture the battlefield's structure with a bounded reality-ending spell"
  },
  "field_medic": {
    "className": "Field Medic",
    "category": "Healer",
    "focus": "fast battlefield triage; stabilise, bandage and restore wounded allies",
    "prohibited": "No offensive weapon damage or mage artillery",
    "ultimate": "Mass Casualty Protocol: stabilise and restore the entire allied line in one decisive triage"
  },
  "herbalist": {
    "className": "Herbalist",
    "category": "Healer",
    "focus": "herbal remedies; restorative brews, antidotes and regeneration",
    "prohibited": "No physical attacks or elemental mage nukes",
    "ultimate": "Garden of Renewal: create a healing field of restorative flora"
  },
  "first_aid_adept": {
    "className": "First Aid Adept",
    "category": "Healer",
    "focus": "immediate first aid; stop bleeding, restore function and prevent downing",
    "prohibited": "No offensive attacks",
    "ultimate": "Hands That Refuse: prevent allied deaths and restore the most critical wounded"
  },
  "novice_cleric": {
    "className": "Novice Cleric",
    "category": "Healer",
    "focus": "basic sacred restoration; cleansing and protective blessings",
    "prohibited": "No physical weapon skills or offensive mage pool",
    "ultimate": "First Benediction: a broad sacred blessing that restores and shields allies"
  },
  "life_acolyte": {
    "className": "Life Acolyte",
    "category": "Healer",
    "focus": "early life magic; vitality transfer, regeneration and stabilisation",
    "prohibited": "No physical damage or unrelated elemental attacks",
    "ultimate": "Pulse of First Life: return vitality to every wounded ally"
  },
  "chirurgeon": {
    "className": "Chirurgeon",
    "category": "Healer",
    "focus": "surgical precision; wound treatment, fracture repair and emergency recovery",
    "prohibited": "No combat weapon attacks or offensive spells",
    "ultimate": "The Perfect Operation: instantly repair the gravest wounds in the allied party"
  },
  "wound_tender": {
    "className": "Wound Tender",
    "category": "Healer",
    "focus": "ongoing wound care; pain relief, recovery over time and injury control",
    "prohibited": "No physical attacks or mage damage",
    "ultimate": "Mercy Without End: remove severe wounds and maintain continuous regeneration"
  },
  "vitalist_apprentice": {
    "className": "Vitalist Apprentice",
    "category": "Healer",
    "focus": "vitality manipulation; restore HP, stamina and life-force stability",
    "prohibited": "No offensive damage skills",
    "ultimate": "Vitality Cascade: flood the party with renewed life and endurance"
  },
  "medic": {
    "className": "Medic",
    "category": "Healer",
    "focus": "trained battlefield medicine; efficient triage and multi-target recovery",
    "prohibited": "No physical attacks or offensive spells",
    "ultimate": "Field Hospital: establish a temporary field hospital that continuously restores allies"
  },
  "priest": {
    "className": "Priest",
    "category": "Healer",
    "focus": "prayer and divine restoration; blessings, cleansing and protection",
    "prohibited": "No weapon damage kit or dark mage attacks",
    "ultimate": "Divine Intercession: prevent a lethal outcome and restore the chosen ally"
  },
  "druidic_healer": {
    "className": "Druidic Healer",
    "category": "Healer",
    "focus": "nature-based restoration; roots, herbs and living regeneration",
    "prohibited": "No physical weapon damage or offensive elemental nukes",
    "ultimate": "Worldtree Sanctuary: grow a living sanctuary that heals and shelters all allies"
  },
  "restoration_mage": {
    "className": "Restoration Mage",
    "category": "Healer",
    "focus": "pure restoration magic; potent healing, shields and magical cleansing",
    "prohibited": "No physical damage or offensive mage kit",
    "ultimate": "Restoration Beyond Death: restore all allies to fighting condition and remove severe afflictions"
  },
  "purifier": {
    "className": "Purifier",
    "category": "Healer",
    "focus": "purification; remove curses, poisons and hostile conditions",
    "prohibited": "No physical attacks or generic damage magic",
    "ultimate": "Absolute Purge: cleanse the party and erase hostile status effects in a wide field"
  },
  "spirit_healer": {
    "className": "Spirit Healer",
    "category": "Healer",
    "focus": "spirit-guided recovery; soul repair and protective spirit wards",
    "prohibited": "No physical weapon attacks or offensive spirit mage pool",
    "ultimate": "Choir of the Living: restore downed allies and cleanse spiritual afflictions"
  },
  "regenerator": {
    "className": "Regenerator",
    "category": "Healer",
    "focus": "continuous tissue and vitality restoration; regeneration and resilience",
    "prohibited": "No offensive weapon or spell damage",
    "ultimate": "Everlasting Renewal: grant extreme regeneration to all allies for a finite duration"
  },
  "bone_mender": {
    "className": "Bone Mender",
    "category": "Healer",
    "focus": "skeletal repair; fractures, structure and physical recovery",
    "prohibited": "No physical attacks or mage artillery",
    "ultimate": "Sculptor of Life: repair broken bodies and restore structural integrity"
  },
  "cleric": {
    "className": "Cleric",
    "category": "Healer",
    "focus": "mature divine healing; restoration, warding and cleansing",
    "prohibited": "No physical weapon damage or unrelated offensive spells",
    "ultimate": "Sanctuary Absolute: a powerful sanctuary that protects and restores the whole party"
  },
  "life_weaver": {
    "className": "Life Weaver",
    "category": "Healer",
    "focus": "weave vitality between allies; redirect healing and distribute recovery",
    "prohibited": "No offensive weapon or magic damage",
    "ultimate": "Tapestry of Life: link all allies and distribute healing wherever it is needed"
  },
  "high_medic": {
    "className": "High Medic",
    "category": "Healer",
    "focus": "expert medical triage; large-scale recovery and injury treatment",
    "prohibited": "No physical attacks or offensive spellcasting",
    "ultimate": "Grand Triage: resolve every critical wound and restore a broad allied group"
  },
  "plague_doctor": {
    "className": "Plague Doctor",
    "category": "Healer",
    "focus": "medical toxins and antidotes; remove disease, poison and infection while sustaining allies",
    "prohibited": "No physical weapon attacks or pure destructive mage pool",
    "ultimate": "Black-and-White Remedy: convert hostile disease effects into restorative recovery"
  },
  "soul_healer": {
    "className": "Soul Healer",
    "category": "Healer",
    "focus": "soul restoration; mend spiritual damage and clear soul-afflictions",
    "prohibited": "No physical attacks or necromantic offensive damage",
    "ultimate": "Soul Stitch: restore a downed ally and repair spiritual injuries and afflictions"
  },
  "resurrectionist": {
    "className": "Resurrectionist",
    "category": "Healer",
    "focus": "emergency recovery rites; stabilize downed allies and prevent permanent loss without resurrecting the dead",
    "prohibited": "No physical attacks or offensive magic",
    "ultimate": "Second Wind: restore all eligible downed allies to fighting condition"
  },
  "nature_s_hand": {
    "className": "Nature's Hand",
    "category": "Healer",
    "focus": "living nature restoration; pollen, roots, sap and natural recovery",
    "prohibited": "No weapon damage or destructive elemental spells",
    "ultimate": "Mother's Green World: a living restorative domain that continuously mends allies"
  },
  "blood_healer": {
    "className": "Blood Healer",
    "category": "Healer",
    "focus": "blood transfusion and vitality exchange; powerful healing with HP trade-offs",
    "prohibited": "No physical weapon attacks or generic blood-mage damage kit",
    "ultimate": "Blood Covenant: restore allies by redistributing a large, explicitly costed pool of vitality"
  },
  "high_priest": {
    "className": "High Priest",
    "category": "Healer",
    "focus": "supreme sacred restoration; mass cleansing, blessing and protection",
    "prohibited": "No physical damage or generic attack spells",
    "ultimate": "Heaven's Mercy: a battlefield-wide divine restoration and protection rite"
  },
  "saint": {
    "className": "Saint",
    "category": "Healer",
    "focus": "miraculous healing; protection from death and extraordinary recovery",
    "prohibited": "No weapon damage or offensive mage attacks",
    "ultimate": "Grace of the Living: prevent a downed ally from being lost and restore the allied party"
  },
  "life_sage": {
    "className": "Life Sage",
    "category": "Healer",
    "focus": "life theory; precision healing, vitality efficiency and complete restoration",
    "prohibited": "No physical attacks or offensive spells",
    "ultimate": "Origin of Life: restore allies and renew their life-force beyond ordinary healing"
  },
  "miracle_worker": {
    "className": "Miracle Worker",
    "category": "Healer",
    "focus": "improbable saves; emergency stabilization, injury recovery and status reversal",
    "prohibited": "No physical damage or mage artillery",
    "ultimate": "The Impossible Answer: stabilize the most critically wounded ally and restore them to fighting condition"
  },
  "soul_redeemer": {
    "className": "Soul Redeemer",
    "category": "Healer",
    "focus": "soul release and redemption; recover corrupted or damaged spirits",
    "prohibited": "No physical attacks or curse damage",
    "ultimate": "Cleansing of Every Soul: remove soul-afflictions and restore the allied party"
  },
  "avatar_of_life": {
    "className": "Avatar of Life",
    "category": "Healer",
    "focus": "embodied life force; supreme healing aura and regeneration",
    "prohibited": "No physical weapon attacks or offensive mage kit",
    "ultimate": "Avatar's World of Spring: impose a life domain that restores and protects allies"
  },
  "the_blessed_one": {
    "className": "The Blessed One",
    "category": "Healer",
    "focus": "transcendent blessing; protection, recovery and miraculous intervention",
    "prohibited": "No physical attacks or unrelated offensive magic",
    "ultimate": "Blessing Beyond Fate: grant the party a short, extraordinary reprieve from defeat"
  },
  "standard_bearer": {
    "className": "Standard Bearer",
    "category": "Support",
    "focus": "banner positioning; rally, formation signals and morale anchors",
    "prohibited": "No healing role or weapon-damage rotation",
    "ultimate": "Banner of the Last Advance: the banner becomes an unbreakable rally point"
  },
  "war_drummer": {
    "className": "War Drummer",
    "category": "Support",
    "focus": "battle rhythm; tempo buffs, timing disruption and cadence control",
    "prohibited": "No healing or physical damage kit",
    "ultimate": "Drumbeat of the End: impose a battle rhythm that synchronises every allied action"
  },
  "encourager": {
    "className": "Encourager",
    "category": "Support",
    "focus": "morale and courage; rally fear, restore resolve and strengthen allies",
    "prohibited": "No physical damage or destructive mage spells",
    "ultimate": "Courage Without End: remove fear and amplify allied commitment for a decisive window"
  },
  "hex_acolyte": {
    "className": "Hex Acolyte",
    "category": "Support",
    "focus": "minor hexes; weakness marks, bad-luck effects and enemy disruption",
    "prohibited": "No healing or physical weapon attacks",
    "ultimate": "Hex of the Forsaken: bind a marked enemy group under compounding misfortune"
  },
  "intimidator": {
    "className": "Intimidator",
    "category": "Support",
    "focus": "fear and coercion; frighten, interrupt and scatter hostile resolve",
    "prohibited": "No healing or physical damage kit",
    "ultimate": "Terror Made Real: a fear domain that collapses enemy coordination"
  },
  "distractor": {
    "className": "Distractor",
    "category": "Support",
    "focus": "misdirection; decoys, false targets and attention control",
    "prohibited": "No healing or weapon damage",
    "ultimate": "One Hundred False Selves: fill the field with convincing false positions and misdirect every hostile"
  },
  "snare_setter": {
    "className": "Snare Setter",
    "category": "Support",
    "focus": "field snares; roots, movement denial and prepared control zones",
    "prohibited": "No healing or physical attack rotation",
    "ultimate": "Web of the Unseen: lay a vast control network across the combat field"
  },
  "signal_caller": {
    "className": "Signal Caller",
    "category": "Support",
    "focus": "signals and coordination; target marking, timing and movement orders",
    "prohibited": "No healing or direct damage focus",
    "ultimate": "Perfect Signal: coordinate every ally into one perfectly timed action sequence"
  },
  "war_priest": {
    "className": "War Priest",
    "category": "Support",
    "focus": "battle liturgy; morale, protection and enemy suppression through sacred rites",
    "prohibited": "No physical damage or dedicated healer pool",
    "ultimate": "Litany of the Unbroken: establish a sacred battle cadence that empowers and protects allies"
  },
  "tactician": {
    "className": "Tactician",
    "category": "Support",
    "focus": "battlefield analysis; order changes, vulnerabilities and tactical prediction",
    "prohibited": "No healing or personal damage rotation",
    "ultimate": "Checkmate Formation: constrain enemy options and coordinate a decisive allied trap"
  },
  "banner_knight": {
    "className": "Banner Knight",
    "category": "Support",
    "focus": "martial banner leadership; guard-linked buffs and formation protection",
    "prohibited": "No healing or mage artillery",
    "ultimate": "Standard of the Iron Host: the banner projects a protective command field"
  },
  "curse_caster": {
    "className": "Curse Caster",
    "category": "Support",
    "focus": "curses and lingering debuffs; weaken, mark and suppress hostile actions",
    "prohibited": "No physical weapon damage or healing",
    "ultimate": "Curse of the Empty Crown: strip a chosen foe group of its defining combat advantages"
  },
  "enfeebler": {
    "className": "Enfeebler",
    "category": "Support",
    "focus": "weakening effects; reduce enemy force, accuracy and resolve",
    "prohibited": "No healing or weapon damage",
    "ultimate": "The Frailty Principle: make enemy strength collapse across a defined field"
  },
  "fearmonger": {
    "className": "Fearmonger",
    "category": "Support",
    "focus": "psychological warfare; stack fear and trigger rout behaviour",
    "prohibited": "No healing or direct physical attacks",
    "ultimate": "Nightmare Procession: force the enemy line to confront its own fears"
  },
  "entangler": {
    "className": "Entangler",
    "category": "Support",
    "focus": "binding magic and field control; roots, vines and movement denial",
    "prohibited": "No healing or weapon attacks",
    "ultimate": "Thousand Roots: the battlefield itself binds every hostile position"
  },
  "illusionist": {
    "className": "Illusionist",
    "category": "Support",
    "focus": "illusions; false terrain, decoys, concealment and target confusion",
    "prohibited": "No healing or direct damage weapon kit",
    "ultimate": "The Untrue World: replace perceived battlefield positions with a controlled illusion field"
  },
  "battle_commander": {
    "className": "Battle Commander",
    "category": "Support",
    "focus": "group command; coordinated bursts, formation shifts and ally timing",
    "prohibited": "No healing or personal damage rotation",
    "ultimate": "Grand Command: issue a sequence of allied commands that resolves as one coordinated manoeuvre"
  },
  "enchanter": {
    "className": "Enchanter",
    "category": "Support",
    "focus": "weapon and armour enchantment; empower allies and weaken hostile equipment",
    "prohibited": "No healing or weapon-damage focus",
    "ultimate": "Enchantment of the First Forge: temporarily rewrite allied equipment with powerful enhancements"
  },
  "spirit_conductor": {
    "className": "Spirit Conductor",
    "category": "Support",
    "focus": "conduct spirit forces; link allies, disrupt enemies and guide spiritual effects",
    "prohibited": "No healing or physical weapon attacks",
    "ultimate": "Spirit Orchestra: command a host of spirits to empower allies and bind foes"
  },
  "doom_weaver": {
    "className": "Doom Weaver",
    "category": "Support",
    "focus": "doom marks and delayed consequences; prepare triggers and punish actions",
    "prohibited": "No healing or physical attacks",
    "ultimate": "Doom's Final Thread: every prepared mark resolves together against its target"
  },
  "plague_binder": {
    "className": "Plague Binder",
    "category": "Support",
    "focus": "spread and contain plague effects; infection links and debuff propagation",
    "prohibited": "No healing or weapon attacks",
    "ultimate": "Pestilence Network: link hostile targets so afflictions spread through their ranks"
  },
  "suppressor": {
    "className": "Suppressor",
    "category": "Support",
    "focus": "suppress hostile abilities; silence, interrupt and reduce action opportunities",
    "prohibited": "No healing or physical weapon damage",
    "ultimate": "Silence of the Battlefield: shut down hostile skill use within a bounded suppression domain"
  },
  "gravity_controller": {
    "className": "Gravity Controller",
    "category": "Support",
    "focus": "gravity manipulation; pin, pull, slow and distort positions",
    "prohibited": "No healing or physical weapon attacks",
    "ultimate": "Event Horizon: impose a gravity well that controls movement and compresses hostiles"
  },
  "battlefield_shaper": {
    "className": "Battlefield Shaper",
    "category": "Support",
    "focus": "terrain control; create barriers, lanes, hazards and cover",
    "prohibited": "No healing or direct weapon damage",
    "ultimate": "Rewrite the Field: reshape a large part of the combat arena to favour allies"
  },
  "grand_enchanter": {
    "className": "Grand Enchanter",
    "category": "Support",
    "focus": "high-order enchantment; layered ally enhancements and enemy gear suppression",
    "prohibited": "No healing or direct weapon attacks",
    "ultimate": "Grand Enchantment: sustain a multi-layer enchantment lattice across the party"
  },
  "master_hexer": {
    "className": "Master Hexer",
    "category": "Support",
    "focus": "complex curses; linked hexes, escalation and conditional punishment",
    "prohibited": "No healing or physical damage skills",
    "ultimate": "Hexed Causality: link curse conditions so one hostile action triggers several punishments"
  },
  "war_controller": {
    "className": "War Controller",
    "category": "Support",
    "focus": "battlefield command and denial; orders, suppression and action control",
    "prohibited": "No healing or physical damage rotation",
    "ultimate": "The War Engine: take command of a bounded field and dictate its tactical tempo"
  },
  "archon_of_command": {
    "className": "Archon of Command",
    "category": "Support",
    "focus": "supreme command authority; coordinated orders and ally action amplification",
    "prohibited": "No healing or personal attack rotation",
    "ultimate": "Archon's Decree: issue one absolute battlefield command with powerful but bounded effects"
  },
  "grand_manipulator": {
    "className": "Grand Manipulator",
    "category": "Support",
    "focus": "manipulate enemy intentions; feints, forced target shifts and confusion",
    "prohibited": "No healing or weapon damage",
    "ultimate": "Puppet Strings: seize control of hostile targeting and movement for a brief domain"
  },
  "fate_weaver": {
    "className": "Fate Weaver",
    "category": "Support",
    "focus": "fate manipulation; probability marks, outcome redirection and conditional triggers",
    "prohibited": "No healing or physical weapon damage",
    "ultimate": "Worldline of the Chosen: choose a favourable outcome branch for a decisive allied action"
  }
};
  // Each five-stat profile and investment order is individually authored from the
  // class's actual skill kit, mechanics, focus and written identity; no category template.
  profiles["footman"].statRanks = {"Magic":"D","Mana":"D","Body":"A","Power":"S","Knowledge":"C"};
  profiles["footman"].statInvestmentPriority = ["Power","Body","Knowledge","Mana","Magic"];
  profiles["guard"].statRanks = {"Magic":"D","Mana":"D","Body":"S","Power":"A","Knowledge":"C"};
  profiles["guard"].statInvestmentPriority = ["Body","Power","Knowledge","Mana","Magic"];
  profiles["shield_infantry"].statRanks = {"Magic":"D","Mana":"D","Body":"S","Power":"A","Knowledge":"C"};
  profiles["shield_infantry"].statInvestmentPriority = ["Body","Power","Knowledge","Mana","Magic"];
  profiles["sentry"].statRanks = {"Magic":"D","Mana":"D","Body":"B","Power":"A","Knowledge":"S"};
  profiles["sentry"].statInvestmentPriority = ["Knowledge","Power","Body","Mana","Magic"];
  profiles["bulwark"].statRanks = {"Magic":"D","Mana":"C","Body":"S","Power":"A","Knowledge":"B"};
  profiles["bulwark"].statInvestmentPriority = ["Body","Power","Knowledge","Mana","Magic"];
  profiles["militia_defender"].statRanks = {"Magic":"D","Mana":"D","Body":"A","Power":"B","Knowledge":"C"};
  profiles["militia_defender"].statInvestmentPriority = ["Body","Power","Knowledge","Mana","Magic"];
  profiles["gatekeeper"].statRanks = {"Magic":"C","Mana":"C","Body":"S","Power":"A","Knowledge":"B"};
  profiles["gatekeeper"].statInvestmentPriority = ["Body","Knowledge","Power","Mana","Magic"];
  profiles["man_at_arms"].statRanks = {"Magic":"D","Mana":"C","Body":"A","Power":"S","Knowledge":"C"};
  profiles["man_at_arms"].statInvestmentPriority = ["Power","Body","Knowledge","Mana","Magic"];
  profiles["heavy_infantry"].statRanks = {"Magic":"D","Mana":"D","Body":"S","Power":"A","Knowledge":"C"};
  profiles["heavy_infantry"].statInvestmentPriority = ["Body","Power","Knowledge","Mana","Magic"];
  profiles["shieldbearer"].statRanks = {"Magic":"D","Mana":"D","Body":"A","Power":"S","Knowledge":"B"};
  profiles["shieldbearer"].statInvestmentPriority = ["Power","Body","Knowledge","Mana","Magic"];
  profiles["sentinel"].statRanks = {"Magic":"C","Mana":"C","Body":"A","Power":"S","Knowledge":"A"};
  profiles["sentinel"].statInvestmentPriority = ["Knowledge","Power","Body","Mana","Magic"];
  profiles["ironclad"].statRanks = {"Magic":"D","Mana":"C","Body":"S","Power":"A","Knowledge":"C"};
  profiles["ironclad"].statInvestmentPriority = ["Body","Power","Knowledge","Mana","Magic"];
  profiles["guardian"].statRanks = {"Magic":"C","Mana":"C","Body":"S","Power":"A","Knowledge":"A"};
  profiles["guardian"].statInvestmentPriority = ["Body","Knowledge","Power","Mana","Magic"];
  profiles["phalanx_soldier"].statRanks = {"Magic":"D","Mana":"D","Body":"A","Power":"S","Knowledge":"B"};
  profiles["phalanx_soldier"].statInvestmentPriority = ["Power","Body","Knowledge","Mana","Magic"];
  profiles["tower_guard"].statRanks = {"Magic":"D","Mana":"C","Body":"A","Power":"S","Knowledge":"S"};
  profiles["tower_guard"].statInvestmentPriority = ["Knowledge","Power","Body","Mana","Magic"];
  profiles["bodyguard"].statRanks = {"Magic":"D","Mana":"D","Body":"S","Power":"A","Knowledge":"A"};
  profiles["bodyguard"].statInvestmentPriority = ["Body","Power","Knowledge","Mana","Magic"];
  profiles["knight"].statRanks = {"Magic":"D","Mana":"C","Body":"A","Power":"S","Knowledge":"B"};
  profiles["knight"].statInvestmentPriority = ["Power","Body","Knowledge","Mana","Magic"];
  profiles["paladin"].statRanks = {"Magic":"A","Mana":"B","Body":"A","Power":"S","Knowledge":"B"};
  profiles["paladin"].statInvestmentPriority = ["Magic","Power","Body","Knowledge","Mana"];
  profiles["oathbearer"].statRanks = {"Magic":"A","Mana":"B","Body":"S","Power":"A","Knowledge":"B"};
  profiles["oathbearer"].statInvestmentPriority = ["Body","Magic","Knowledge","Power","Mana"];
  profiles["warden"].statRanks = {"Magic":"B","Mana":"B","Body":"S","Power":"A","Knowledge":"S"};
  profiles["warden"].statInvestmentPriority = ["Knowledge","Body","Mana","Magic","Power"];
  profiles["vanguard"].statRanks = {"Magic":"D","Mana":"D","Body":"A","Power":"S","Knowledge":"B"};
  profiles["vanguard"].statInvestmentPriority = ["Power","Body","Knowledge","Mana","Magic"];
  profiles["fortress_knight"].statRanks = {"Magic":"D","Mana":"C","Body":"S","Power":"A","Knowledge":"B"};
  profiles["fortress_knight"].statInvestmentPriority = ["Body","Power","Knowledge","Mana","Magic"];
  profiles["dreadnought"].statRanks = {"Magic":"D","Mana":"D","Body":"S","Power":"S","Knowledge":"C"};
  profiles["dreadnought"].statInvestmentPriority = ["Body","Power","Magic","Mana","Knowledge"];
  profiles["bastion_guard"].statRanks = {"Magic":"C","Mana":"C","Body":"S","Power":"A","Knowledge":"A"};
  profiles["bastion_guard"].statInvestmentPriority = ["Body","Knowledge","Power","Mana","Magic"];
  profiles["templar"].statRanks = {"Magic":"B","Mana":"C","Body":"A","Power":"S","Knowledge":"B"};
  profiles["templar"].statInvestmentPriority = ["Power","Magic","Body","Knowledge","Mana"];
  profiles["juggernaut"].statRanks = {"Magic":"D","Mana":"D","Body":"S","Power":"S","Knowledge":"D"};
  profiles["juggernaut"].statInvestmentPriority = ["Power","Body","Magic","Mana","Knowledge"];
  profiles["aegis_defender"].statRanks = {"Magic":"B","Mana":"C","Body":"S","Power":"A","Knowledge":"B"};
  profiles["aegis_defender"].statInvestmentPriority = ["Body","Magic","Knowledge","Power","Mana"];
  profiles["aegis_knight"].statRanks = {"Magic":"B","Mana":"B","Body":"A","Power":"S","Knowledge":"A"};
  profiles["aegis_knight"].statInvestmentPriority = ["Power","Knowledge","Body","Magic","Mana"];
  profiles["immortal_guardian"].statRanks = {"Magic":"B","Mana":"A","Body":"S","Power":"A","Knowledge":"B"};
  profiles["immortal_guardian"].statInvestmentPriority = ["Body","Magic","Power","Knowledge","Mana"];
  profiles["worldshield"].statRanks = {"Magic":"A","Mana":"A","Body":"S","Power":"A","Knowledge":"S"};
  profiles["worldshield"].statInvestmentPriority = ["Knowledge","Body","Magic","Mana","Power"];
  profiles["king_of_kings"].statRanks = {"Magic":"B","Mana":"B","Body":"S","Power":"S","Knowledge":"A"};
  profiles["king_of_kings"].statInvestmentPriority = ["Power","Body","Knowledge","Magic","Mana"];
  profiles["brawler"].statRanks = {"Magic":"D","Mana":"F","Body":"A","Power":"S","Knowledge":"D"};
  profiles["brawler"].statInvestmentPriority = ["Power","Body","Knowledge","Mana","Magic"];
  profiles["swordsman"].statRanks = {"Magic":"D","Mana":"D","Body":"A","Power":"S","Knowledge":"C"};
  profiles["swordsman"].statInvestmentPriority = ["Power","Body","Knowledge","Mana","Magic"];
  profiles["axeman"].statRanks = {"Magic":"D","Mana":"F","Body":"A","Power":"S","Knowledge":"D"};
  profiles["axeman"].statInvestmentPriority = ["Power","Body","Knowledge","Mana","Magic"];
  profiles["spearman"].statRanks = {"Magic":"D","Mana":"D","Body":"A","Power":"S","Knowledge":"B"};
  profiles["spearman"].statInvestmentPriority = ["Power","Body","Knowledge","Mana","Magic"];
  profiles["club_fighter"].statRanks = {"Magic":"D","Mana":"F","Body":"A","Power":"S","Knowledge":"D"};
  profiles["club_fighter"].statInvestmentPriority = ["Power","Body","Knowledge","Mana","Magic"];
  profiles["pit_fighter"].statRanks = {"Magic":"D","Mana":"F","Body":"A","Power":"S","Knowledge":"C"};
  profiles["pit_fighter"].statInvestmentPriority = ["Power","Body","Knowledge","Mana","Magic"];
  profiles["knifeman"].statRanks = {"Magic":"D","Mana":"F","Body":"B","Power":"S","Knowledge":"C"};
  profiles["knifeman"].statInvestmentPriority = ["Power","Knowledge","Body","Mana","Magic"];
  profiles["thug"].statRanks = {"Magic":"D","Mana":"F","Body":"A","Power":"S","Knowledge":"D"};
  profiles["thug"].statInvestmentPriority = ["Power","Body","Knowledge","Mana","Magic"];
  profiles["berserker"].statRanks = {"Magic":"E","Mana":"F","Body":"S","Power":"S","Knowledge":"D"};
  profiles["berserker"].statInvestmentPriority = ["Body","Power","Magic","Knowledge","Mana"];
  profiles["lancer"].statRanks = {"Magic":"D","Mana":"F","Body":"A","Power":"S","Knowledge":"C"};
  profiles["lancer"].statInvestmentPriority = ["Power","Body","Knowledge","Mana","Magic"];
  profiles["martial_artist"].statRanks = {"Magic":"D","Mana":"D","Body":"A","Power":"S","Knowledge":"A"};
  profiles["martial_artist"].statInvestmentPriority = ["Power","Knowledge","Body","Magic","Mana"];
  profiles["greatweapon_fighter"].statRanks = {"Magic":"D","Mana":"F","Body":"S","Power":"S","Knowledge":"D"};
  profiles["greatweapon_fighter"].statInvestmentPriority = ["Power","Body","Knowledge","Mana","Magic"];
  profiles["cutpurse"].statRanks = {"Magic":"D","Mana":"F","Body":"B","Power":"A","Knowledge":"S"};
  profiles["cutpurse"].statInvestmentPriority = ["Knowledge","Power","Body","Mana","Magic"];
  profiles["skirmisher"].statRanks = {"Magic":"D","Mana":"D","Body":"B","Power":"S","Knowledge":"A"};
  profiles["skirmisher"].statInvestmentPriority = ["Power","Body","Knowledge","Mana","Magic"];
  profiles["trapper"].statRanks = {"Magic":"D","Mana":"D","Body":"B","Power":"A","Knowledge":"S"};
  profiles["trapper"].statInvestmentPriority = ["Knowledge","Power","Body","Mana","Magic"];
  profiles["scout"].statRanks = {"Magic":"D","Mana":"D","Body":"B","Power":"A","Knowledge":"S"};
  profiles["scout"].statInvestmentPriority = ["Knowledge","Power","Body","Mana","Magic"];
  profiles["weaponmaster"].statRanks = {"Magic":"D","Mana":"C","Body":"A","Power":"S","Knowledge":"A"};
  profiles["weaponmaster"].statInvestmentPriority = ["Power","Body","Knowledge","Magic","Mana"];
  profiles["gladiator"].statRanks = {"Magic":"D","Mana":"F","Body":"A","Power":"S","Knowledge":"C"};
  profiles["gladiator"].statInvestmentPriority = ["Power","Body","Knowledge","Mana","Magic"];
  profiles["champion"].statRanks = {"Magic":"C","Mana":"D","Body":"A","Power":"S","Knowledge":"B"};
  profiles["champion"].statInvestmentPriority = ["Power","Body","Knowledge","Magic","Mana"];
  profiles["duelist"].statRanks = {"Magic":"D","Mana":"F","Body":"B","Power":"S","Knowledge":"A"};
  profiles["duelist"].statInvestmentPriority = ["Power","Knowledge","Body","Mana","Magic"];
  profiles["assassin"].statRanks = {"Magic":"D","Mana":"F","Body":"B","Power":"S","Knowledge":"S"};
  profiles["assassin"].statInvestmentPriority = ["Knowledge","Power","Body","Mana","Magic"];
  profiles["cutthroat"].statRanks = {"Magic":"D","Mana":"F","Body":"B","Power":"S","Knowledge":"A"};
  profiles["cutthroat"].statInvestmentPriority = ["Power","Knowledge","Body","Mana","Magic"];
  profiles["nightstalker"].statRanks = {"Magic":"D","Mana":"D","Body":"B","Power":"S","Knowledge":"S"};
  profiles["nightstalker"].statInvestmentPriority = ["Knowledge","Power","Body","Mana","Magic"];
  profiles["poisoner"].statRanks = {"Magic":"C","Mana":"B","Body":"B","Power":"A","Knowledge":"S"};
  profiles["poisoner"].statInvestmentPriority = ["Knowledge","Magic","Power","Body","Mana"];
  profiles["shadowblade"].statRanks = {"Magic":"C","Mana":"D","Body":"B","Power":"S","Knowledge":"S"};
  profiles["shadowblade"].statInvestmentPriority = ["Knowledge","Power","Magic","Body","Mana"];
  profiles["deathstalker"].statRanks = {"Magic":"C","Mana":"C","Body":"A","Power":"S","Knowledge":"A"};
  profiles["deathstalker"].statInvestmentPriority = ["Power","Knowledge","Body","Magic","Mana"];
  profiles["saboteur"].statRanks = {"Magic":"D","Mana":"C","Body":"B","Power":"A","Knowledge":"S"};
  profiles["saboteur"].statInvestmentPriority = ["Knowledge","Power","Body","Mana","Magic"];
  profiles["phantom_blade"].statRanks = {"Magic":"B","Mana":"D","Body":"A","Power":"S","Knowledge":"A"};
  profiles["phantom_blade"].statInvestmentPriority = ["Power","Knowledge","Magic","Body","Mana"];
  profiles["soul_assassin"].statRanks = {"Magic":"A","Mana":"C","Body":"B","Power":"S","Knowledge":"S"};
  profiles["soul_assassin"].statInvestmentPriority = ["Knowledge","Magic","Power","Body","Mana"];
  profiles["living_shadow"].statRanks = {"Magic":"B","Mana":"C","Body":"S","Power":"A","Knowledge":"S"};
  profiles["living_shadow"].statInvestmentPriority = ["Knowledge","Body","Power","Magic","Mana"];
  profiles["aura_knight"].statRanks = {"Magic":"C","Mana":"S","Body":"S","Power":"S","Knowledge":"D"};
  profiles["aura_knight"].statInvestmentPriority = ["Power","Body","Mana","Magic","Knowledge"];
  profiles["blade_master"].statRanks = {"Magic":"D","Mana":"D","Body":"A","Power":"S","Knowledge":"A"};
  profiles["blade_master"].statInvestmentPriority = ["Power","Knowledge","Body","Mana","Magic"];
  profiles["slinger"].statRanks = {"Magic":"D","Mana":"D","Body":"B","Power":"S","Knowledge":"B"};
  profiles["slinger"].statInvestmentPriority = ["Power","Knowledge","Body","Mana","Magic"];
  profiles["bow_hunter"].statRanks = {"Magic":"D","Mana":"D","Body":"B","Power":"S","Knowledge":"A"};
  profiles["bow_hunter"].statInvestmentPriority = ["Knowledge","Power","Body","Mana","Magic"];
  profiles["javelin_thrower"].statRanks = {"Magic":"D","Mana":"D","Body":"F","Power":"S","Knowledge":"C"};
  profiles["javelin_thrower"].statInvestmentPriority = ["Power","Body","Knowledge","Mana","Magic"];
  profiles["knife_thrower"].statRanks = {"Magic":"D","Mana":"D","Body":"F","Power":"S","Knowledge":"A"};
  profiles["knife_thrower"].statInvestmentPriority = ["Power","Knowledge","Body","Mana","Magic"];
  profiles["axe_thrower"].statRanks = {"Magic":"D","Mana":"D","Body":"F","Power":"S","Knowledge":"C"};
  profiles["axe_thrower"].statInvestmentPriority = ["Power","Body","Knowledge","Mana","Magic"];
  profiles["crossbowman"].statRanks = {"Magic":"D","Mana":"D","Body":"B","Power":"S","Knowledge":"B"};
  profiles["crossbowman"].statInvestmentPriority = ["Power","Knowledge","Body","Mana","Magic"];
  profiles["pistolier"].statRanks = {"Magic":"D","Mana":"D","Body":"F","Power":"S","Knowledge":"A"};
  profiles["pistolier"].statInvestmentPriority = ["Power","Knowledge","Body","Mana","Magic"];
  profiles["musketeer"].statRanks = {"Magic":"D","Mana":"D","Body":"B","Power":"S","Knowledge":"B"};
  profiles["musketeer"].statInvestmentPriority = ["Power","Body","Knowledge","Mana","Magic"];
  profiles["archer"].statRanks = {"Magic":"D","Mana":"D","Body":"B","Power":"S","Knowledge":"A"};
  profiles["archer"].statInvestmentPriority = ["Power","Body","Knowledge","Mana","Magic"];
  profiles["longbowman"].statRanks = {"Magic":"D","Mana":"D","Body":"A","Power":"S","Knowledge":"A"};
  profiles["longbowman"].statInvestmentPriority = ["Power","Knowledge","Body","Mana","Magic"];
  profiles["shortbow_skirmisher"].statRanks = {"Magic":"D","Mana":"D","Body":"B","Power":"A","Knowledge":"S"};
  profiles["shortbow_skirmisher"].statInvestmentPriority = ["Knowledge","Power","Body","Mana","Magic"];
  profiles["composite_bowman"].statRanks = {"Magic":"D","Mana":"D","Body":"F","Power":"S","Knowledge":"B"};
  profiles["composite_bowman"].statInvestmentPriority = ["Power","Body","Knowledge","Mana","Magic"];
  profiles["harpooner"].statRanks = {"Magic":"D","Mana":"D","Body":"A","Power":"S","Knowledge":"B"};
  profiles["harpooner"].statInvestmentPriority = ["Power","Body","Knowledge","Mana","Magic"];
  profiles["blowgunner"].statRanks = {"Magic":"C","Mana":"B","Body":"B","Power":"A","Knowledge":"S"};
  profiles["blowgunner"].statInvestmentPriority = ["Knowledge","Magic","Power","Body","Mana"];
  profiles["rifleman"].statRanks = {"Magic":"D","Mana":"D","Body":"B","Power":"S","Knowledge":"A"};
  profiles["rifleman"].statInvestmentPriority = ["Power","Knowledge","Body","Mana","Magic"];
  profiles["grenadier"].statRanks = {"Magic":"D","Mana":"C","Body":"B","Power":"S","Knowledge":"A"};
  profiles["grenadier"].statInvestmentPriority = ["Power","Body","Knowledge","Mana","Magic"];
  profiles["marksman"].statRanks = {"Magic":"D","Mana":"D","Body":"B","Power":"S","Knowledge":"S"};
  profiles["marksman"].statInvestmentPriority = ["Knowledge","Power","Body","Mana","Magic"];
  profiles["crossbow_sniper"].statRanks = {"Magic":"D","Mana":"C","Body":"B","Power":"S","Knowledge":"S"};
  profiles["crossbow_sniper"].statInvestmentPriority = ["Knowledge","Power","Body","Mana","Magic"];
  profiles["javelin_master"].statRanks = {"Magic":"D","Mana":"D","Body":"A","Power":"S","Knowledge":"A"};
  profiles["javelin_master"].statInvestmentPriority = ["Power","Knowledge","Body","Mana","Magic"];
  profiles["chakram_fighter"].statRanks = {"Magic":"D","Mana":"C","Body":"B","Power":"S","Knowledge":"A"};
  profiles["chakram_fighter"].statInvestmentPriority = ["Power","Knowledge","Body","Mana","Magic"];
  profiles["dual_pistol_shooter"].statRanks = {"Magic":"D","Mana":"D","Body":"F","Power":"S","Knowledge":"A"};
  profiles["dual_pistol_shooter"].statInvestmentPriority = ["Power","Knowledge","Body","Mana","Magic"];
  profiles["sharpshooter"].statRanks = {"Magic":"D","Mana":"D","Body":"B","Power":"S","Knowledge":"S"};
  profiles["sharpshooter"].statInvestmentPriority = ["Knowledge","Power","Body","Mana","Magic"];
  profiles["bombardier"].statRanks = {"Magic":"D","Mana":"C","Body":"B","Power":"S","Knowledge":"A"};
  profiles["bombardier"].statInvestmentPriority = ["Power","Body","Knowledge","Mana","Magic"];
  profiles["repeater_gunner"].statRanks = {"Magic":"D","Mana":"D","Body":"F","Power":"S","Knowledge":"B"};
  profiles["repeater_gunner"].statInvestmentPriority = ["Power","Body","Knowledge","Mana","Magic"];
  profiles["deadeye"].statRanks = {"Magic":"D","Mana":"D","Body":"B","Power":"S","Knowledge":"S"};
  profiles["deadeye"].statInvestmentPriority = ["Knowledge","Power","Body","Mana","Magic"];
  profiles["artillery_specialist"].statRanks = {"Magic":"D","Mana":"B","Body":"B","Power":"S","Knowledge":"S"};
  profiles["artillery_specialist"].statInvestmentPriority = ["Power","Knowledge","Body","Mana","Magic"];
  profiles["demolitionist"].statRanks = {"Magic":"C","Mana":"C","Body":"A","Power":"S","Knowledge":"A"};
  profiles["demolitionist"].statInvestmentPriority = ["Power","Body","Knowledge","Mana","Magic"];
  profiles["phantom_marksman"].statRanks = {"Magic":"B","Mana":"C","Body":"B","Power":"S","Knowledge":"S"};
  profiles["phantom_marksman"].statInvestmentPriority = ["Knowledge","Power","Magic","Body","Mana"];
  profiles["master_bombardier"].statRanks = {"Magic":"C","Mana":"B","Body":"A","Power":"S","Knowledge":"S"};
  profiles["master_bombardier"].statInvestmentPriority = ["Power","Knowledge","Body","Magic","Mana"];
  profiles["death_s_reach"].statRanks = {"Magic":"D","Mana":"C","Body":"B","Power":"S","Knowledge":"S"};
  profiles["death_s_reach"].statInvestmentPriority = ["Knowledge","Power","Body","Mana","Magic"];
  profiles["gunslinger"].statRanks = {"Magic":"D","Mana":"D","Body":"F","Power":"S","Knowledge":"A"};
  profiles["gunslinger"].statInvestmentPriority = ["Power","Knowledge","Body","Mana","Magic"];
  profiles["apprentice_mage"].statRanks = {"Magic":"S","Mana":"A","Body":"D","Power":"D","Knowledge":"C"};
  profiles["apprentice_mage"].statInvestmentPriority = ["Magic","Mana","Knowledge","Body","Power"];
  profiles["fire_caster"].statRanks = {"Magic":"S","Mana":"B","Body":"C","Power":"D","Knowledge":"C"};
  profiles["fire_caster"].statInvestmentPriority = ["Magic","Mana","Body","Knowledge","Power"];
  profiles["frost_caster"].statRanks = {"Magic":"A","Mana":"S","Body":"C","Power":"D","Knowledge":"B"};
  profiles["frost_caster"].statInvestmentPriority = ["Magic","Mana","Knowledge","Body","Power"];
  profiles["storm_caster"].statRanks = {"Magic":"S","Mana":"A","Body":"C","Power":"D","Knowledge":"B"};
  profiles["storm_caster"].statInvestmentPriority = ["Magic","Mana","Knowledge","Body","Power"];
  profiles["earth_caster"].statRanks = {"Magic":"A","Mana":"B","Body":"S","Power":"D","Knowledge":"B"};
  profiles["earth_caster"].statInvestmentPriority = ["Body","Magic","Mana","Knowledge","Power"];
  profiles["water_caster"].statRanks = {"Magic":"A","Mana":"S","Body":"C","Power":"D","Knowledge":"B"};
  profiles["water_caster"].statInvestmentPriority = ["Magic","Mana","Knowledge","Body","Power"];
  profiles["arcane_student"].statRanks = {"Magic":"S","Mana":"B","Body":"D","Power":"D","Knowledge":"A"};
  profiles["arcane_student"].statInvestmentPriority = ["Magic","Knowledge","Mana","Body","Power"];
  profiles["necromantic_acolyte"].statRanks = {"Magic":"A","Mana":"A","Body":"D","Power":"D","Knowledge":"B"};
  profiles["necromantic_acolyte"].statInvestmentPriority = ["Magic","Mana","Knowledge","Body","Power"];
  profiles["pyromancer"].statRanks = {"Magic":"S","Mana":"A","Body":"C","Power":"D","Knowledge":"B"};
  profiles["pyromancer"].statInvestmentPriority = ["Magic","Mana","Body","Knowledge","Power"];
  profiles["cryomancer"].statRanks = {"Magic":"A","Mana":"S","Body":"C","Power":"D","Knowledge":"A"};
  profiles["cryomancer"].statInvestmentPriority = ["Mana","Magic","Knowledge","Body","Power"];
  profiles["electromancer"].statRanks = {"Magic":"S","Mana":"A","Body":"C","Power":"D","Knowledge":"A"};
  profiles["electromancer"].statInvestmentPriority = ["Magic","Mana","Knowledge","Body","Power"];
  profiles["geomancer"].statRanks = {"Magic":"A","Mana":"B","Body":"S","Power":"D","Knowledge":"B"};
  profiles["geomancer"].statInvestmentPriority = ["Body","Magic","Knowledge","Mana","Power"];
  profiles["hydromancer"].statRanks = {"Magic":"A","Mana":"S","Body":"C","Power":"D","Knowledge":"A"};
  profiles["hydromancer"].statInvestmentPriority = ["Magic","Mana","Knowledge","Body","Power"];
  profiles["windcaller"].statRanks = {"Magic":"A","Mana":"B","Body":"B","Power":"D","Knowledge":"S"};
  profiles["windcaller"].statInvestmentPriority = ["Magic","Knowledge","Mana","Body","Power"];
  profiles["shadow_caster"].statRanks = {"Magic":"A","Mana":"A","Body":"C","Power":"D","Knowledge":"S"};
  profiles["shadow_caster"].statInvestmentPriority = ["Magic","Knowledge","Mana","Body","Power"];
  profiles["spirit_caller"].statRanks = {"Magic":"A","Mana":"S","Body":"D","Power":"D","Knowledge":"B"};
  profiles["spirit_caller"].statInvestmentPriority = ["Magic","Mana","Knowledge","Body","Power"];
  profiles["elementalist"].statRanks = {"Magic":"S","Mana":"A","Body":"C","Power":"D","Knowledge":"B"};
  profiles["elementalist"].statInvestmentPriority = ["Magic","Mana","Knowledge","Body","Power"];
  profiles["battle_mage"].statRanks = {"Magic":"S","Mana":"B","Body":"A","Power":"A","Knowledge":"C"};
  profiles["battle_mage"].statInvestmentPriority = ["Magic","Power","Mana","Body","Knowledge"];
  profiles["arcanist"].statRanks = {"Magic":"S","Mana":"A","Body":"D","Power":"D","Knowledge":"S"};
  profiles["arcanist"].statInvestmentPriority = ["Magic","Knowledge","Mana","Body","Power"];
  profiles["necromancer"].statRanks = {"Magic":"S","Mana":"A","Body":"D","Power":"D","Knowledge":"A"};
  profiles["necromancer"].statInvestmentPriority = ["Magic","Mana","Knowledge","Body","Power"];
  profiles["summoner"].statRanks = {"Magic":"A","Mana":"S","Body":"C","Power":"D","Knowledge":"A"};
  profiles["summoner"].statInvestmentPriority = ["Mana","Magic","Knowledge","Body","Power"];
  profiles["blood_mage"].statRanks = {"Magic":"S","Mana":"S","Body":"C","Power":"D","Knowledge":"B"};
  profiles["blood_mage"].statInvestmentPriority = ["Magic","Mana","Knowledge","Body","Power"];
  profiles["curse_weaver"].statRanks = {"Magic":"S","Mana":"A","Body":"D","Power":"D","Knowledge":"S"};
  profiles["curse_weaver"].statInvestmentPriority = ["Magic","Knowledge","Mana","Body","Power"];
  profiles["rune_mage"].statRanks = {"Magic":"S","Mana":"A","Body":"C","Power":"D","Knowledge":"S"};
  profiles["rune_mage"].statInvestmentPriority = ["Magic","Knowledge","Mana","Body","Power"];
  profiles["spellblade"].statRanks = {"Magic":"S","Mana":"B","Body":"B","Power":"A","Knowledge":"S"};
  profiles["spellblade"].statInvestmentPriority = ["Magic","Power","Mana","Knowledge","Body"];
  profiles["void_mage"].statRanks = {"Magic":"S","Mana":"S","Body":"D","Power":"D","Knowledge":"A"};
  profiles["void_mage"].statInvestmentPriority = ["Magic","Mana","Knowledge","Body","Power"];
  profiles["soul_reaper"].statRanks = {"Magic":"S","Mana":"A","Body":"B","Power":"D","Knowledge":"A"};
  profiles["soul_reaper"].statInvestmentPriority = ["Magic","Knowledge","Power","Mana","Body"];
  profiles["archmage"].statRanks = {"Magic":"S","Mana":"S","Body":"C","Power":"D","Knowledge":"S"};
  profiles["archmage"].statInvestmentPriority = ["Magic","Mana","Knowledge","Body","Power"];
  profiles["elemental_sovereign"].statRanks = {"Magic":"S","Mana":"S","Body":"B","Power":"D","Knowledge":"A"};
  profiles["elemental_sovereign"].statInvestmentPriority = ["Magic","Mana","Body","Knowledge","Power"];
  profiles["worldbreaker"].statRanks = {"Magic":"S","Mana":"S","Body":"D","Power":"C","Knowledge":"A"};
  profiles["worldbreaker"].statInvestmentPriority = ["Magic","Mana","Body","Knowledge","Power"];
  profiles["field_medic"].statRanks = {"Magic":"B","Mana":"B","Body":"S","Power":"D","Knowledge":"B"};
  profiles["field_medic"].statInvestmentPriority = ["Body","Magic","Mana","Knowledge","Power"];
  profiles["herbalist"].statRanks = {"Magic":"B","Mana":"A","Body":"B","Power":"D","Knowledge":"S"};
  profiles["herbalist"].statInvestmentPriority = ["Mana","Knowledge","Magic","Body","Power"];
  profiles["first_aid_adept"].statRanks = {"Magic":"B","Mana":"B","Body":"S","Power":"D","Knowledge":"B"};
  profiles["first_aid_adept"].statInvestmentPriority = ["Body","Magic","Mana","Knowledge","Power"];
  profiles["novice_cleric"].statRanks = {"Magic":"A","Mana":"B","Body":"C","Power":"D","Knowledge":"B"};
  profiles["novice_cleric"].statInvestmentPriority = ["Magic","Mana","Knowledge","Body","Power"];
  profiles["life_acolyte"].statRanks = {"Magic":"S","Mana":"A","Body":"C","Power":"D","Knowledge":"B"};
  profiles["life_acolyte"].statInvestmentPriority = ["Magic","Mana","Body","Knowledge","Power"];
  profiles["chirurgeon"].statRanks = {"Magic":"B","Mana":"B","Body":"S","Power":"D","Knowledge":"A"};
  profiles["chirurgeon"].statInvestmentPriority = ["Body","Knowledge","Mana","Magic","Power"];
  profiles["wound_tender"].statRanks = {"Magic":"A","Mana":"A","Body":"B","Power":"D","Knowledge":"S"};
  profiles["wound_tender"].statInvestmentPriority = ["Mana","Knowledge","Magic","Body","Power"];
  profiles["vitalist_apprentice"].statRanks = {"Magic":"S","Mana":"A","Body":"B","Power":"D","Knowledge":"B"};
  profiles["vitalist_apprentice"].statInvestmentPriority = ["Magic","Mana","Body","Knowledge","Power"];
  profiles["medic"].statRanks = {"Magic":"B","Mana":"B","Body":"S","Power":"D","Knowledge":"A"};
  profiles["medic"].statInvestmentPriority = ["Body","Knowledge","Magic","Mana","Power"];
  profiles["priest"].statRanks = {"Magic":"S","Mana":"A","Body":"C","Power":"D","Knowledge":"B"};
  profiles["priest"].statInvestmentPriority = ["Magic","Mana","Knowledge","Body","Power"];
  profiles["druidic_healer"].statRanks = {"Magic":"A","Mana":"A","Body":"B","Power":"D","Knowledge":"S"};
  profiles["druidic_healer"].statInvestmentPriority = ["Mana","Knowledge","Magic","Body","Power"];
  profiles["restoration_mage"].statRanks = {"Magic":"S","Mana":"A","Body":"C","Power":"D","Knowledge":"B"};
  profiles["restoration_mage"].statInvestmentPriority = ["Magic","Mana","Knowledge","Body","Power"];
  profiles["purifier"].statRanks = {"Magic":"A","Mana":"B","Body":"B","Power":"D","Knowledge":"S"};
  profiles["purifier"].statInvestmentPriority = ["Knowledge","Magic","Mana","Body","Power"];
  profiles["spirit_healer"].statRanks = {"Magic":"S","Mana":"A","Body":"C","Power":"D","Knowledge":"A"};
  profiles["spirit_healer"].statInvestmentPriority = ["Magic","Knowledge","Mana","Body","Power"];
  profiles["regenerator"].statRanks = {"Magic":"A","Mana":"A","Body":"S","Power":"D","Knowledge":"B"};
  profiles["regenerator"].statInvestmentPriority = ["Body","Magic","Mana","Knowledge","Power"];
  profiles["bone_mender"].statRanks = {"Magic":"C","Mana":"C","Body":"S","Power":"D","Knowledge":"A"};
  profiles["bone_mender"].statInvestmentPriority = ["Body","Knowledge","Mana","Magic","Power"];
  profiles["cleric"].statRanks = {"Magic":"S","Mana":"A","Body":"B","Power":"D","Knowledge":"A"};
  profiles["cleric"].statInvestmentPriority = ["Magic","Knowledge","Mana","Body","Power"];
  profiles["life_weaver"].statRanks = {"Magic":"S","Mana":"A","Body":"C","Power":"D","Knowledge":"S"};
  profiles["life_weaver"].statInvestmentPriority = ["Magic","Knowledge","Mana","Body","Power"];
  profiles["high_medic"].statRanks = {"Magic":"B","Mana":"A","Body":"S","Power":"D","Knowledge":"A"};
  profiles["high_medic"].statInvestmentPriority = ["Body","Knowledge","Magic","Mana","Power"];
  profiles["plague_doctor"].statRanks = {"Magic":"B","Mana":"A","Body":"B","Power":"D","Knowledge":"S"};
  profiles["plague_doctor"].statInvestmentPriority = ["Knowledge","Mana","Magic","Body","Power"];
  profiles["soul_healer"].statRanks = {"Magic":"S","Mana":"A","Body":"C","Power":"D","Knowledge":"S"};
  profiles["soul_healer"].statInvestmentPriority = ["Magic","Knowledge","Mana","Body","Power"];
  profiles["resurrectionist"].statRanks = {"Magic":"S","Mana":"S","Body":"C","Power":"D","Knowledge":"A"};
  profiles["resurrectionist"].statInvestmentPriority = ["Magic","Mana","Knowledge","Body","Power"];
  profiles["nature_s_hand"].statRanks = {"Magic":"A","Mana":"A","Body":"B","Power":"D","Knowledge":"S"};
  profiles["nature_s_hand"].statInvestmentPriority = ["Knowledge","Mana","Magic","Body","Power"];
  profiles["blood_healer"].statRanks = {"Magic":"S","Mana":"A","Body":"B","Power":"D","Knowledge":"A"};
  profiles["blood_healer"].statInvestmentPriority = ["Magic","Mana","Body","Knowledge","Power"];
  profiles["high_priest"].statRanks = {"Magic":"S","Mana":"S","Body":"C","Power":"D","Knowledge":"A"};
  profiles["high_priest"].statInvestmentPriority = ["Magic","Mana","Knowledge","Body","Power"];
  profiles["saint"].statRanks = {"Magic":"S","Mana":"A","Body":"B","Power":"D","Knowledge":"S"};
  profiles["saint"].statInvestmentPriority = ["Magic","Knowledge","Mana","Body","Power"];
  profiles["life_sage"].statRanks = {"Magic":"S","Mana":"A","Body":"C","Power":"D","Knowledge":"S"};
  profiles["life_sage"].statInvestmentPriority = ["Magic","Knowledge","Mana","Body","Power"];
  profiles["miracle_worker"].statRanks = {"Magic":"S","Mana":"S","Body":"D","Power":"D","Knowledge":"A"};
  profiles["miracle_worker"].statInvestmentPriority = ["Magic","Mana","Knowledge","Body","Power"];
  profiles["soul_redeemer"].statRanks = {"Magic":"S","Mana":"A","Body":"B","Power":"D","Knowledge":"S"};
  profiles["soul_redeemer"].statInvestmentPriority = ["Knowledge","Magic","Mana","Body","Power"];
  profiles["avatar_of_life"].statRanks = {"Magic":"S","Mana":"S","Body":"S","Power":"D","Knowledge":"A"};
  profiles["avatar_of_life"].statInvestmentPriority = ["Magic","Mana","Body","Knowledge","Power"];
  profiles["the_blessed_one"].statRanks = {"Magic":"S","Mana":"S","Body":"B","Power":"D","Knowledge":"S"};
  profiles["the_blessed_one"].statInvestmentPriority = ["Magic","Knowledge","Mana","Body","Power"];
  profiles["standard_bearer"].statRanks = {"Magic":"B","Mana":"A","Body":"B","Power":"A","Knowledge":"S"};
  profiles["standard_bearer"].statInvestmentPriority = ["Knowledge","Mana","Power","Body","Magic"];
  profiles["war_drummer"].statRanks = {"Magic":"C","Mana":"B","Body":"B","Power":"A","Knowledge":"S"};
  profiles["war_drummer"].statInvestmentPriority = ["Knowledge","Mana","Power","Body","Magic"];
  profiles["encourager"].statRanks = {"Magic":"C","Mana":"A","Body":"B","Power":"D","Knowledge":"S"};
  profiles["encourager"].statInvestmentPriority = ["Knowledge","Mana","Magic","Body","Power"];
  profiles["hex_acolyte"].statRanks = {"Magic":"A","Mana":"B","Body":"C","Power":"D","Knowledge":"S"};
  profiles["hex_acolyte"].statInvestmentPriority = ["Knowledge","Magic","Mana","Body","Power"];
  profiles["intimidator"].statRanks = {"Magic":"B","Mana":"C","Body":"A","Power":"A","Knowledge":"S"};
  profiles["intimidator"].statInvestmentPriority = ["Knowledge","Magic","Power","Body","Mana"];
  profiles["distractor"].statRanks = {"Magic":"A","Mana":"A","Body":"B","Power":"D","Knowledge":"S"};
  profiles["distractor"].statInvestmentPriority = ["Knowledge","Magic","Mana","Body","Power"];
  profiles["snare_setter"].statRanks = {"Magic":"B","Mana":"B","Body":"B","Power":"A","Knowledge":"S"};
  profiles["snare_setter"].statInvestmentPriority = ["Knowledge","Power","Mana","Body","Magic"];
  profiles["signal_caller"].statRanks = {"Magic":"C","Mana":"A","Body":"B","Power":"A","Knowledge":"S"};
  profiles["signal_caller"].statInvestmentPriority = ["Knowledge","Mana","Power","Body","Magic"];
  profiles["war_priest"].statRanks = {"Magic":"A","Mana":"A","Body":"B","Power":"A","Knowledge":"S"};
  profiles["war_priest"].statInvestmentPriority = ["Magic","Knowledge","Mana","Power","Body"];
  profiles["tactician"].statRanks = {"Magic":"B","Mana":"A","Body":"B","Power":"A","Knowledge":"S"};
  profiles["tactician"].statInvestmentPriority = ["Knowledge","Power","Mana","Body","Magic"];
  profiles["banner_knight"].statRanks = {"Magic":"B","Mana":"B","Body":"A","Power":"S","Knowledge":"A"};
  profiles["banner_knight"].statInvestmentPriority = ["Power","Knowledge","Mana","Body","Magic"];
  profiles["curse_caster"].statRanks = {"Magic":"S","Mana":"A","Body":"C","Power":"D","Knowledge":"S"};
  profiles["curse_caster"].statInvestmentPriority = ["Magic","Knowledge","Mana","Body","Power"];
  profiles["enfeebler"].statRanks = {"Magic":"A","Mana":"B","Body":"B","Power":"D","Knowledge":"S"};
  profiles["enfeebler"].statInvestmentPriority = ["Knowledge","Magic","Mana","Body","Power"];
  profiles["fearmonger"].statRanks = {"Magic":"A","Mana":"A","Body":"B","Power":"D","Knowledge":"S"};
  profiles["fearmonger"].statInvestmentPriority = ["Knowledge","Magic","Mana","Body","Power"];
  profiles["entangler"].statRanks = {"Magic":"S","Mana":"A","Body":"B","Power":"D","Knowledge":"S"};
  profiles["entangler"].statInvestmentPriority = ["Knowledge","Magic","Mana","Body","Power"];
  profiles["illusionist"].statRanks = {"Magic":"S","Mana":"A","Body":"B","Power":"D","Knowledge":"S"};
  profiles["illusionist"].statInvestmentPriority = ["Magic","Knowledge","Mana","Body","Power"];
  profiles["battle_commander"].statRanks = {"Magic":"B","Mana":"A","Body":"A","Power":"A","Knowledge":"S"};
  profiles["battle_commander"].statInvestmentPriority = ["Knowledge","Power","Body","Mana","Magic"];
  profiles["enchanter"].statRanks = {"Magic":"S","Mana":"A","Body":"B","Power":"D","Knowledge":"S"};
  profiles["enchanter"].statInvestmentPriority = ["Magic","Knowledge","Mana","Body","Power"];
  profiles["spirit_conductor"].statRanks = {"Magic":"S","Mana":"S","Body":"C","Power":"D","Knowledge":"A"};
  profiles["spirit_conductor"].statInvestmentPriority = ["Magic","Mana","Knowledge","Body","Power"];
  profiles["doom_weaver"].statRanks = {"Magic":"A","Mana":"A","Body":"B","Power":"D","Knowledge":"S"};
  profiles["doom_weaver"].statInvestmentPriority = ["Knowledge","Magic","Mana","Body","Power"];
  profiles["plague_binder"].statRanks = {"Magic":"A","Mana":"S","Body":"B","Power":"D","Knowledge":"S"};
  profiles["plague_binder"].statInvestmentPriority = ["Magic","Knowledge","Mana","Body","Power"];
  profiles["suppressor"].statRanks = {"Magic":"S","Mana":"A","Body":"C","Power":"D","Knowledge":"S"};
  profiles["suppressor"].statInvestmentPriority = ["Magic","Knowledge","Mana","Body","Power"];
  profiles["gravity_controller"].statRanks = {"Magic":"S","Mana":"A","Body":"B","Power":"D","Knowledge":"S"};
  profiles["gravity_controller"].statInvestmentPriority = ["Magic","Knowledge","Mana","Body","Power"];
  profiles["battlefield_shaper"].statRanks = {"Magic":"A","Mana":"B","Body":"S","Power":"D","Knowledge":"S"};
  profiles["battlefield_shaper"].statInvestmentPriority = ["Body","Knowledge","Magic","Mana","Power"];
  profiles["grand_enchanter"].statRanks = {"Magic":"S","Mana":"S","Body":"B","Power":"D","Knowledge":"S"};
  profiles["grand_enchanter"].statInvestmentPriority = ["Magic","Mana","Knowledge","Body","Power"];
  profiles["master_hexer"].statRanks = {"Magic":"S","Mana":"A","Body":"B","Power":"D","Knowledge":"S"};
  profiles["master_hexer"].statInvestmentPriority = ["Magic","Knowledge","Mana","Body","Power"];
  profiles["war_controller"].statRanks = {"Magic":"A","Mana":"S","Body":"B","Power":"D","Knowledge":"S"};
  profiles["war_controller"].statInvestmentPriority = ["Knowledge","Magic","Mana","Body","Power"];
  profiles["archon_of_command"].statRanks = {"Magic":"S","Mana":"S","Body":"B","Power":"D","Knowledge":"S"};
  profiles["archon_of_command"].statInvestmentPriority = ["Magic","Knowledge","Mana","Body","Power"];
  profiles["grand_manipulator"].statRanks = {"Magic":"A","Mana":"S","Body":"B","Power":"D","Knowledge":"S"};
  profiles["grand_manipulator"].statInvestmentPriority = ["Knowledge","Magic","Mana","Body","Power"];
  profiles["fate_weaver"].statRanks = {"Magic":"S","Mana":"S","Body":"C","Power":"D","Knowledge":"S"};
  profiles["fate_weaver"].statInvestmentPriority = ["Magic","Knowledge","Mana","Body","Power"];
  const customSkillNames = {
  "black_swordsman": {
    "a": [
      "Black Iron Cleave",
      "Grim Edge",
      "Berserker's Advance",
      "Dragonslayer Swing",
      "Armour Splitter",
      "Guts' Guard Break",
      "Heavy Pursuit",
      "Battering Arc",
      "Crushing Finish",
      "Black Sword Tempest"
    ],
    "p": [
      "Greatsword Weight Control",
      "Iron Grip",
      "Pain-Enduring Resolve",
      "Heavy-Step Balance",
      "Armour Reading",
      "Counterweight Training",
      "Cleave Efficiency",
      "Impact Conditioning",
      "Battlefield Awareness",
      "Unyielding Pursuit"
    ],
    "u": [
      "Black Blade Cataclysm",
      "Armour-Breaking World",
      "Berserker's Last Stand",
      "Dragonfall Cleave",
      "Black Swordsman's Judgement"
    ]
  },
  "barren_fang": {
    "a": [
      "Barren Fang Draw",
      "Silencing Crosscut",
      "Spellbreaker Lunge",
      "Fang's Double Strike",
      "Disrupting Edge",
      "Mute the Caster",
      "Stunning Reversal",
      "Twin Fang Flurry",
      "Skillbreaker Slash",
      "Barren Execution"
    ],
    "p": [
      "Twin-Sword Rhythm",
      "Dual-Edge Alignment",
      "Disruption Timing",
      "Silence Recognition",
      "Spellcaster Reading",
      "Weapon Transition",
      "Stamina Discipline",
      "Evasive Footwork",
      "Target Interrupt Sense",
      "Barren Resolve"
    ],
    "u": [
      "Twin Fang Tempest",
      "Silence of the Blade",
      "The Spellbreaker",
      "Fangstorm Execution",
      "World of the Barren Edge"
    ]
  },
  "singularity_sovereign": {
    "a": [
      "Red: Reversal",
      "Blue: Attraction",
      "Hollow Purple",
      "Limitless Pulse",
      "Cursed Technique Red",
      "Blue Compression",
      "Violet Rupture",
      "Infinity Lance",
      "Crushing Blue",
      "Hollow Break"
    ],
    "p": [
      "Limitless Calculus",
      "Cursed Energy Control",
      "Spatial Awareness",
      "Mana Circulation",
      "Technique Precision",
      "Barrier Focus",
      "High-Speed Casting",
      "Perception Mastery",
      "Arcane Efficiency",
      "Limitless Composure"
    ],
    "u": [
      "Limitless",
      "Hollow Purple: Maximum",
      "Infinity",
      "Cursed Technique: Reversal",
      "Domain of the Limitless"
    ]
  },
  "harbinger_of_annihilation": {
    "a": [
      "Annihilation Bolt",
      "Mana Erasure",
      "Stamina Devour",
      "Obliteration Lance",
      "Blackout Curse",
      "Ruinous Detonation",
      "Bodypart Rend",
      "Durability Ruin",
      "Abyssal Consumption",
      "Total Erasure"
    ],
    "p": [
      "Annihilation Focus",
      "Dark Affinity",
      "Mana Siphoning",
      "Stamina Drain Control",
      "Body-Part Precision",
      "Durability Reading",
      "Spell Intensity",
      "Ruinous Efficiency",
      "Enemy Weakness Reading",
      "Harbinger's Resolve"
    ],
    "u": [
      "Total Annihilation",
      "Darkness Beyond Form",
      "Obliteration of the Host",
      "Black Sun Erasure",
      "World of Utter Ruin"
    ]
  },
  "heaven_s_bastion": {
    "a": [
      "Heavenly Shield",
      "Celestial Ward",
      "Seraphic Barrier",
      "Sanctuary Pulse",
      "Heaven's Aegis",
      "Radiant Bulwark",
      "Protective Benediction",
      "Guardian Light",
      "Sacred Intercession",
      "Bastion of Heaven"
    ],
    "p": [
      "Magical Shielding",
      "Barrier Efficiency",
      "Mana Circulation",
      "Ally Protection",
      "Divine Focus",
      "Shield Timing",
      "Ward Strength",
      "Threat Awareness",
      "Sacred Resolve",
      "Bastion Discipline"
    ],
    "u": [
      "Heaven's Bastion",
      "Sanctuary of Ten Thousand",
      "Aegis of the Heavens",
      "Celestial Shelter",
      "World of the Protected Host"
    ]
  },
  "chrono_medic": {
    "a": [
      "Emergency Stabilisation",
      "Critical Dressing",
      "Precision Suture",
      "Deep-Wound Repair",
      "Trauma Relief",
      "Fracture Setting",
      "Vital Organ Support",
      "Pain Management",
      "Rapid Triage",
      "Complete Recovery"
    ],
    "p": [
      "Medical Timing",
      "Anatomical Precision",
      "Steady Hands",
      "Wound Recognition",
      "Triage Discipline",
      "Restoration Efficiency",
      "Emergency Calm",
      "Surgical Knowledge",
      "Mana Economy",
      "Medic's Resolve"
    ],
    "u": [
      "Grand Triage",
      "The Perfect Operation",
      "Life-Saving Procedure",
      "Field Hospital",
      "The Final Necessary Stitch"
    ]
  },
  "the_oppressor": {
    "a": [
      "Ability Seal",
      "Casting Interruption",
      "Silence Brand",
      "Action Suppression",
      "Crippling Edict",
      "Skill Lock",
      "Suppression Pulse",
      "Weakness Decree",
      "Mute the Host",
      "Absolute Oppression"
    ],
    "p": [
      "Suppression Stability",
      "Interruption Timing",
      "Casting Pattern Recognition",
      "Debuff Precision",
      "Mana Economy",
      "Enemy Skill Reading",
      "Silence Duration",
      "Control Focus",
      "Action Denial",
      "Oppressor's Resolve"
    ],
    "u": [
      "Silence of the Battlefield",
      "The Sealed Arsenal",
      "No Second Action",
      "Suppression Field",
      "World Without Skills"
    ]
  },
  "seal_knight_of_the_throne": {
    "a": [
      "Royal Challenge",
      "Throneward Slash",
      "Radiant Taunt",
      "Crowned Guard",
      "Sovereign Intercept",
      "Divine Reprisal",
      "Seal of Protection",
      "Royal Aegis",
      "Throne's Command",
      "Judgment of the Crown"
    ],
    "p": [
      "Royal Command",
      "Party Leadership",
      "Inspired Presence",
      "Divine Defence",
      "Shield Discipline",
      "Threat Assessment",
      "Oathbound Endurance",
      "Interception Timing",
      "Sovereign Resolve",
      "Throne Mastery"
    ],
    "u": [
      "Throne of Eternity and Creation",
      "Throne of Fear and Sorrow",
      "Throne of Doom and Slaughter",
      "Throne of Protection and Compassion",
      "Throne of Law and Order"
    ]
  },
  "sword_god": {
    "a": [
      "Sword Rain",
      "Blade Cyclone",
      "Heaven-Cutting Draw",
      "Apex Severance",
      "Godspeed Crosscut",
      "Longsword Tempest",
      "Crescent Reversal",
      "Dragon's Verdict",
      "Sword Aura",
      "Cleave"
    ],
    "p": [
      "Sword God Rhythm",
      "Consecutive Edge",
      "Target Focus",
      "Dual Longsword Mastery",
      "Aura Control",
      "Perfect Measure",
      "Stamina Efficiency",
      "Flanking Instinct",
      "Precision Footwork",
      "Sword Saint's Resolve"
    ],
    "u": [
      "Sword Rain: Heavenfall",
      "Blade Cyclone: Godstorm",
      "World of the Burning Edge",
      "Sword God's Judgment",
      "Cleave of the Sword God"
    ]
  },
  "menace": {
    "a": [
      "Headshot",
      "Critical Shot",
      "Crippling Shot",
      "Second Wind",
      "Grenade Toss",
      "Hatchet Strike",
      "Hatchet Throw",
      "Flashbang",
      "Combat Dash",
      "Final Revolver"
    ],
    "p": [
      "Quickdraw Reflex",
      "Pistol Mastery",
      "Hatchet Flow",
      "Evasive Reflex",
      "Parry Timing",
      "Target Acquisition",
      "Recoil Control",
      "Body Conditioning",
      "Stamina Economy",
      "Flanker Instinct"
    ],
    "u": [
      "Final Revolver",
      "Menace's Barrage",
      "Deadly Crossfire",
      "Hatchet Execution",
      "World of the Last Shot"
    ]
  },
  "shadow_monarch": {
    "a": [
      "Shadow Extraction",
      "Dagger Severance",
      "Shadow Step",
      "Umbral Lance",
      "Raise the Fallen",
      "Shadow Bind",
      "Darkened Backstab",
      "Monarch's Command",
      "Shadow Assault",
      "Arise"
    ],
    "p": [
      "Shadow Command",
      "Dark Affinity",
      "Dagger Precision",
      "Mana Reservoir",
      "Shadow Cohort Control",
      "Predator's Instinct",
      "Monarch's Presence",
      "Umbral Focus",
      "Kill Memory",
      "Army Discipline"
    ],
    "u": [
      "Army of Shadows",
      "Arise: Shadow Host",
      "Monarch's Shadow",
      "Nightfall Army",
      "World of the Shadow Throne"
    ]
  },
  "divine_sacred_beast": {
    "a": [
      "Divine Wolf Transformation",
      "Sacred Paw",
      "Lunar Pounce",
      "Healing Howl",
      "Radiant Mend",
      "One-Turn Aegis",
      "Packwide Aegis",
      "Banish Undead",
      "Severed Limb Restoration",
      "Divine Bite"
    ],
    "p": [
      "Wolfhide Resistance",
      "Divine Healing",
      "Mana Mastery",
      "Natural Weapon Training",
      "Protective Instinct",
      "Injury Restoration",
      "Sacred Beast's Senses",
      "Blessed Endurance",
      "Pack Guardian",
      "Holy Resolve"
    ],
    "u": [
      "Divine Wolf Ascendance",
      "Resurrection of the Faithful",
      "Sanctuary of the Sacred Beast",
      "Heavenly Banishment",
      "World of Divine Life"
    ]
  },
  "tang_sect": {
    "a": [
      "Blue Grass Bind",
      "Ten Thousand Strikes",
      "Hammer to the Anvil",
      "Reverberating Smash",
      "Venomous Web",
      "Poison Bloom",
      "Thousand Vines",
      "Crushing Hammer",
      "Blue Grass Prison",
      "Toxic Rupture"
    ],
    "p": [
      "Blue Grass Control",
      "Poison Potency",
      "War Hammer Mastery",
      "Control Duration",
      "Plant Resonance",
      "Fast Footwork",
      "Vulnerability Reading",
      "Venom Efficiency",
      "Free Revival",
      "Tang Sect Discipline"
    ],
    "u": [
      "Frozen Time",
      "Blue Grass Domain",
      "Poisoned Thousand Webs",
      "Heaven-Shaking Hammer",
      "World of Tang Sect"
    ]
  },
  "arbiter_of_the_covenant": {
    "a": [
      "Kneel",
      "Overclock Edict",
      "Unbroken Clause",
      "Absolute Focus",
      "Silent Judgment",
      "Shared Burden",
      "Restricted Advance",
      "Oath of Exhaustion",
      "Covenant of Precision",
      "Equal Sacrifice"
    ],
    "p": [
      "Covenant Arithmetic",
      "Restriction Efficiency",
      "Mana Economy",
      "Ally Cost Management",
      "Debuff Precision",
      "Command Authority",
      "Risk Assessment",
      "Condition Timing",
      "Battlefield Judgment",
      "Arbiter's Resolve"
    ],
    "u": [
      "Domain Expansion - Certain Verdict",
      "Domain Expansion - Stillness",
      "Domain Expansion - Exposure",
      "Domain Expansion - Unbroken",
      "Domain Expansion - Equal Sacrifice"
    ]
  }
};
  Object.assign(customSkillNames, {
  "dragon_bastion": {
    "a": [
      "Dragonhide Brace",
      "Scale-Line Intercept",
      "Wyrmward Bash",
      "Flameward Guard",
      "Dragon's Challenge",
      "Scales of Shelter",
      "Tail-Sweep Counter",
      "Wyrmplate Advance",
      "Ancient Guard",
      "Dragon Bastion"
    ],
    "p": [
      "Dragonhide Conditioning",
      "Scale Alignment",
      "Threat Instinct",
      "Shield Discipline",
      "Wyrmward Resolve",
      "Guarded Advance",
      "Impact Endurance",
      "Flank Awareness",
      "Defensive Rhythm",
      "Ancient Stamina"
    ],
    "u": [
      "Citadel of Scales",
      "Wyrm King's Guard",
      "Dragonfire Rampart",
      "The Unbroken Scale",
      "World of the Dragon Bastion"
    ]
  },
  "valkyrie_marshal": {
    "a": [
      "Valkyrie Intercept",
      "Winged Advance",
      "Spear of the Chosen",
      "Rescue Descent",
      "Aerial Shield Bash",
      "Valour's Challenge",
      "Skyward Counter",
      "Rallying Charge",
      "Heavenward Guard",
      "Valkyrie's Decree"
    ],
    "p": [
      "Aerial Footwork",
      "Guardian's Reflex",
      "Battlefield Awareness",
      "Spear Discipline",
      "Rescue Instinct",
      "Courageous Bearing",
      "Formation Reading",
      "Stamina Control",
      "Protective Resolve",
      "Valkyrie Training"
    ],
    "u": [
      "Wings of the Battlefield",
      "Valhalla's Shieldwall",
      "Chosen's Last Stand",
      "Valkyrie Descent",
      "World of the Winged Host"
    ]
  },
  "titan_warden": {
    "a": [
      "Titan's Brace",
      "Grounding Blow",
      "Stonewall Guard",
      "Colossus Challenge",
      "Warden's Bash",
      "Unmoved Counter",
      "Titanic Advance",
      "Crushing Guard",
      "Lasting Hold",
      "Warden's Verdict"
    ],
    "p": [
      "Titanic Constitution",
      "Anchored Stance",
      "Impact Resistance",
      "Threat Patience",
      "Guard Rotation",
      "Stamina Reserve",
      "Stonewall Training",
      "Counterforce",
      "Formation Discipline",
      "Warden's Resolve"
    ],
    "u": [
      "Titan's Bulwark",
      "The Immovable Warden",
      "Colossus Guard",
      "Mountain of Defence",
      "World of the Titan"
    ]
  },
  "mirror_fortress": {
    "a": [
      "Mirror Guard",
      "Reflected Bash",
      "Twin-Surface Ward",
      "Prism Intercept",
      "Mirrorwall Advance",
      "Reversal Strike",
      "Glass Bastion",
      "Reflective Challenge",
      "Shattered Counter",
      "Mirror Fortress"
    ],
    "p": [
      "Reflective Guard",
      "Angle Reading",
      "Barrier Efficiency",
      "Threat Observation",
      "Defensive Geometry",
      "Guarded Focus",
      "Impact Awareness",
      "Mana Circulation",
      "Mirror Discipline",
      "Fortress Resolve"
    ],
    "u": [
      "Hall of Reflections",
      "Mirror Bastion",
      "Reflected Assault",
      "The Unbroken Mirror",
      "World of the Mirror Fortress"
    ]
  },
  "sacred_oath_sovereign": {
    "a": [
      "Sovereign Oath",
      "Vowbound Intercept",
      "Sacred Challenge",
      "Oath-Shield Bash",
      "Consecrated Guard",
      "Vow Reprisal",
      "Guardian's Promise",
      "Judgment Advance",
      "Sacred Bulwark",
      "Oath Fulfilled"
    ],
    "p": [
      "Oath Discipline",
      "Ally Protection",
      "Sacred Focus",
      "Guarded Resolve",
      "Threat Reading",
      "Formation Leadership",
      "Shield Mastery",
      "Mana Control",
      "Vow Endurance",
      "Sovereign Presence"
    ],
    "u": [
      "Oath of the Last Guardian",
      "Sanctuary of the Sovereign",
      "Sacred Intercession",
      "Judgment of the Faithful",
      "World of the Sacred Oath"
    ]
  },
  "oni_breaker": {
    "a": [
      "Oni Skullbreaker",
      "Demon's Knuckle",
      "Iron Jaw Strike",
      "Oni Rush",
      "Bone-Rattling Blow",
      "Demonbreaker Hook",
      "Crushing Uppercut",
      "Feral Combination",
      "Red Oni Finish",
      "Oni's Ruin"
    ],
    "p": [
      "Oni Constitution",
      "Impact Conditioning",
      "Fist Alignment",
      "Pain Tolerance",
      "Aggression Reading",
      "Stamina Control",
      "Close-Range Instinct",
      "Guard Crushing",
      "Relentless Rhythm",
      "Oni Resolve"
    ],
    "u": [
      "Demon King's Fist",
      "Oni Rampage",
      "Heaven-Shaking Impact",
      "The Broken Titan",
      "World of the Oni"
    ]
  },
  "crimson_flash": {
    "a": [
      "Crimson Draw",
      "Flashstep Cut",
      "Redline Thrust",
      "Afterimage Slash",
      "Crimson Crosscut",
      "Flicker Reversal",
      "Scarlet Pursuit",
      "Flashpoint Strike",
      "Thousandfold Edge",
      "Crimson Finish"
    ],
    "p": [
      "Flashstep Footwork",
      "Blade Timing",
      "Speed Conditioning",
      "Target Reading",
      "Precision Measure",
      "Evasive Rhythm",
      "Stamina Economy",
      "Duelist's Instinct",
      "Cutting Accuracy",
      "Crimson Composure"
    ],
    "u": [
      "Final Light",
      "Thousand-Step Severance",
      "Scarlet Horizon",
      "The Unseen Draw",
      "World of the Crimson Flash"
    ]
  },
  "dragonheart_lancer": {
    "a": [
      "Dragonheart Thrust",
      "Wyrmline Charge",
      "Scale-Piercing Lance",
      "Dragonwing Sweep",
      "Heavenward Impalement",
      "Wyrm's Reversal",
      "Lance of the Deep Flame",
      "Dragon Rush",
      "Heart-Seeking Thrust",
      "Dragonheart Finish"
    ],
    "p": [
      "Lance Alignment",
      "Charge Timing",
      "Dragonhide Conditioning",
      "Reach Judgement",
      "Impact Balance",
      "Stamina Reserve",
      "Target-Line Reading",
      "Spearwall Instinct",
      "Momentum Control",
      "Dragonheart Resolve"
    ],
    "u": [
      "Dragonheart Cataclysm",
      "Wyrm King's Charge",
      "Heaven-Piercing Lance",
      "The Last Dragon Thrust",
      "World of the Dragonheart"
    ]
  },
  "eclipse_reaver": {
    "a": [
      "Eclipse Cut",
      "Duskward Feint",
      "Nightfall Crosscut",
      "Shadowline Pursuit",
      "Eclipse Reversal",
      "Darkened Draw",
      "Twilight Severance",
      "Rending Crescent",
      "Night's End",
      "Eclipse Finish"
    ],
    "p": [
      "Twin-Edge Balance",
      "Darkness Reading",
      "Feint Discipline",
      "Target Patience",
      "Cutting Rhythm",
      "Evasive Footwork",
      "Stamina Economy",
      "Guard Awareness",
      "Flanking Instinct",
      "Eclipse Resolve"
    ],
    "u": [
      "Eclipse Reaver's End",
      "Duskfall Tempest",
      "Night-Sundered Edge",
      "The Vanishing Cut",
      "World of the Eclipse"
    ]
  },
  "phantom_gunslinger": {
    "a": [
      "Phantom Quickdraw",
      "Ghost Chamber",
      "Ricochet Feint",
      "Spectral Headshot",
      "Crossfire Step",
      "Phantom Burst",
      "Deadman's Reload",
      "Trickshot Line",
      "Ghostfire Volley",
      "Last Chamber"
    ],
    "p": [
      "Quickdraw Reflex",
      "Recoil Control",
      "Aim Discipline",
      "Reload Rhythm",
      "Target Acquisition",
      "Range Judgement",
      "Evasive Footwork",
      "Stamina Economy",
      "Trigger Control",
      "Phantom Focus"
    ],
    "u": [
      "Ghosts in the Crossfire",
      "Phantom Salvo",
      "One Draw, Ten Graves",
      "The Last Chamber",
      "World of the Phantom Gun"
    ]
  },
  "dragonbane_ballistician": {
    "a": [
      "Dragonbane Bolt",
      "Siegebreaker Shot",
      "Scale-Piercing Bolt",
      "Crankdraw Volley",
      "Wyrm Hunter's Mark",
      "Heavy Pinning Shot",
      "Dragonfall Barrage",
      "Piercing Reload",
      "Ballistic Rupture",
      "Dragonbane Finish"
    ],
    "p": [
      "Crossbow Calibration",
      "Penetration Reading",
      "Reload Discipline",
      "Stable Bracing",
      "Target Anatomy",
      "Bolthead Knowledge",
      "Trigger Timing",
      "Range Estimation",
      "Stamina Economy",
      "Dragonbane Focus"
    ],
    "u": [
      "The Dragonbane Volley",
      "Siege of the Wyrm",
      "Piercing Horizon",
      "Ten Thousand Bolts",
      "World of the Dragonbane"
    ]
  },
  "mirage_sharpshooter": {
    "a": [
      "Mirage Shot",
      "False Trajectory",
      "Distant Mark",
      "Mirrored Release",
      "Horizon Feint",
      "Ghostline Bullet",
      "Decoy Angle",
      "Mirage Volley",
      "Vanishing Target",
      "Perfect Mirage"
    ],
    "p": [
      "Sightline Memory",
      "Trajectory Calculation",
      "Aim Patience",
      "Wind Reading",
      "Target Recognition",
      "Recoil Control",
      "Position Discipline",
      "Perception Training",
      "Shot Economy",
      "Mirage Focus"
    ],
    "u": [
      "Mirage of a Thousand Shots",
      "The Unseen Crosshair",
      "Perfect False Angle",
      "Horizon Without Escape",
      "World of the Mirage"
    ]
  },
  "skyfall_archer": {
    "a": [
      "Skyfall Arrow",
      "Descending Volley",
      "Cloudline Shot",
      "Windbreak Release",
      "Falling Star Arrow",
      "Aerial Pin",
      "Rain of Feathers",
      "Skyward Pursuit",
      "Piercing Downpour",
      "Heavenfall Barrage"
    ],
    "p": [
      "Aerial Aim",
      "Draw Discipline",
      "Wind Compensation",
      "Range Estimation",
      "Arrow Memory",
      "Target Tracking",
      "Stamina Control",
      "High-Ground Awareness",
      "Volley Rhythm",
      "Skyfall Focus"
    ],
    "u": [
      "Heavenfall Rain",
      "Skybreak Volley",
      "A Thousand Falling Arrows",
      "The Last Skyshot",
      "World of Skyfall"
    ]
  },
  "starshot_sniper": {
    "a": [
      "Starshot",
      "Far-Horizon Mark",
      "Starlight Piercer",
      "Silent Chamber",
      "Patient Trigger",
      "Starfall Round",
      "Weakpoint Alignment",
      "Distant Execution",
      "Unerring Trajectory",
      "Final Starshot"
    ],
    "p": [
      "Long-Range Focus",
      "Trigger Discipline",
      "Breath Control",
      "Range Calculation",
      "Weakpoint Reading",
      "Sight Picture",
      "Patience",
      "Recoil Management",
      "Stamina Conservation",
      "Starshot Precision"
    ],
    "u": [
      "One Star, One Target",
      "The Far Horizon",
      "Starfall Execution",
      "No Distance Safe",
      "World of the Starshot"
    ]
  },
  "prism_arcanist": {
    "a": [
      "Prism Bolt",
      "Refracted Lance",
      "Colourless Burst",
      "Prismatic Ward",
      "Spectrum Flare",
      "Refraction Chain",
      "Prism Collapse",
      "Arcane Shard",
      "Convergent Ray",
      "Prism Nova"
    ],
    "p": [
      "Prism Geometry",
      "Spell Precision",
      "Mana Circulation",
      "Elemental Reading",
      "Formula Memory",
      "Arcane Focus",
      "Casting Economy",
      "Resonance Control",
      "Ward Discipline",
      "Prismatic Composure"
    ],
    "u": [
      "Spectrum Cataclysm",
      "Prism of the First Light",
      "Convergent Spectrum",
      "Grand Refraction",
      "World of the Prism"
    ]
  },
  "starcaller": {
    "a": [
      "Starfall Spark",
      "Astral Lance",
      "Meteor Fragment",
      "Celestial Flare",
      "Starlight Burst",
      "Comet Chain",
      "Nova Pulse",
      "Falling Constellation",
      "Astral Detonation",
      "Starcaller Nova"
    ],
    "p": [
      "Celestial Calculation",
      "Mana Reservoir",
      "Astral Focus",
      "Spell Geometry",
      "Meteor Reading",
      "Conduit Stability",
      "Arcane Efficiency",
      "Starlight Attunement",
      "Casting Rhythm",
      "Starcaller Resolve"
    ],
    "u": [
      "Meteor Sovereignty",
      "The Falling Constellation",
      "Astral Cataclysm",
      "Heaven's Starfall",
      "World of the Starcaller"
    ]
  },
  "mirror_dimension_mage": {
    "a": [
      "Mirror Bolt",
      "Reflected Lance",
      "Prism Collapse",
      "Glassfire Burst",
      "Mirror Ward",
      "Refraction Curse",
      "Shattered Formula",
      "Twin Reflection",
      "Mirror Nova",
      "Fractured Horizon"
    ],
    "p": [
      "Mirror Geometry",
      "Refraction Memory",
      "Mana Circulation",
      "Spell Accuracy",
      "Arcane Focus",
      "Defensive Formula",
      "Perception Reading",
      "Casting Economy",
      "Resonance Control",
      "Mirror Composure"
    ],
    "u": [
      "The Shattered Reflection",
      "Mirror Dimension",
      "Ten Thousand Refractions",
      "Glass Horizon",
      "World of the Mirror"
    ]
  },
  "abyssal_tidecaller": {
    "a": [
      "Abyssal Pressure",
      "Undertow Lance",
      "Crushing Current",
      "Tidal Burst",
      "Deepwater Bind",
      "Maelstrom Bolt",
      "Pressure Collapse",
      "Abyssal Wave",
      "Trench Surge",
      "Tidecaller Ruin"
    ],
    "p": [
      "Water Attunement",
      "Pressure Control",
      "Current Reading",
      "Mana Circulation",
      "Fluid Geometry",
      "Tidal Memory",
      "Casting Economy",
      "Deepwater Focus",
      "Spell Stability",
      "Abyssal Composure"
    ],
    "u": [
      "Abyssal Tide",
      "The Crushing Current",
      "World Ocean",
      "Trench of Ruin",
      "World of the Deep"
    ]
  },
  "soulflame_magus": {
    "a": [
      "Soulflame Bolt",
      "Dark Ember",
      "Ashen Lance",
      "Cinder Curse",
      "Blackfire Burst",
      "Soul Scorch",
      "Umbral Detonation",
      "Withering Flame",
      "Ashfall Nova",
      "Soulflame Ruin"
    ],
    "p": [
      "Dark Affinity",
      "Flame Control",
      "Mana Reservoir",
      "Spell Intensity",
      "Soul Recognition",
      "Curse Precision",
      "Casting Economy",
      "Ashen Focus",
      "Damage Calculation",
      "Soulflame Resolve"
    ],
    "u": [
      "Black Soulfire",
      "Ashen Dominion",
      "The Burning Void",
      "Soulflame Apocalypse",
      "World of the Black Flame"
    ]
  },
  "phoenix_chirurgeon": {
    "a": [
      "Phoenix Suture",
      "Rekindling Touch",
      "Ashen Restoration",
      "Vital Flame",
      "Emergency Revival of the Downed",
      "Phoenix Ward",
      "Burn Cleansing",
      "Regrowth Incision",
      "Critical Recovery",
      "Phoenix Renewal"
    ],
    "p": [
      "Surgical Precision",
      "Phoenix Lore",
      "Healing Focus",
      "Mana Economy",
      "Wound Recognition",
      "Emergency Calm",
      "Vitality Sense",
      "Restoration Efficiency",
      "Anatomical Memory",
      "Chirurgeon's Resolve"
    ],
    "u": [
      "Phoenix's Mercy",
      "Ashen Renewal",
      "Grand Phoenix Triage",
      "Second Breath",
      "World of the Rekindled"
    ]
  },
  "dawn_seraph": {
    "a": [
      "Dawn Benediction",
      "Radiant Mend",
      "Seraphic Cleanse",
      "Morning Ward",
      "Light of Recovery",
      "Dawn Renewal",
      "Sacred Shield",
      "Purifying Ray",
      "Wings of Mercy",
      "First Light Restoration"
    ],
    "p": [
      "Divine Focus",
      "Healing Efficiency",
      "Mana Circulation",
      "Cleansing Knowledge",
      "Benevolent Instinct",
      "Protective Prayer",
      "Restoration Precision",
      "Dawn Attunement",
      "Ally Awareness",
      "Seraphic Resolve"
    ],
    "u": [
      "Dawn of Renewal",
      "Seraphic Sanctuary",
      "Mercy of the First Light",
      "Heaven's Embrace",
      "World of the Dawn"
    ]
  },
  "worldtree_keeper": {
    "a": [
      "Worldroot Mend",
      "Living Sap",
      "Rootbound Recovery",
      "Greenblood Restore",
      "Verdant Cleanse",
      "Barkskin Ward",
      "Worldtree Blessing",
      "Vital Root",
      "Canopy Renewal",
      "Heartwood Restoration"
    ],
    "p": [
      "Herbal Knowledge",
      "Nature Attunement",
      "Living Growth",
      "Mana Economy",
      "Regeneration Control",
      "Wound Care",
      "Antidote Lore",
      "Protective Roots",
      "Vitality Sense",
      "Worldtree Patience"
    ],
    "u": [
      "Worldtree Sanctuary",
      "Heartwood Renewal",
      "Canopy of Mercy",
      "The Living Green",
      "World of the First Root"
    ]
  },
  "soul_shepherd": {
    "a": [
      "Soul Stitch",
      "Spirit Mend",
      "Gentle Recollection",
      "Ancestral Ward",
      "Essence Rebalance",
      "Soul Cleanse",
      "Returning Breath",
      "Spirit Shelter",
      "Memory of Life",
      "Shepherd's Grace"
    ],
    "p": [
      "Soul Boundary",
      "Spirit Listening",
      "Essence Memory",
      "Mana Circulation",
      "Ancestral Lore",
      "Restoration Focus",
      "Cleansing Precision",
      "Protective Instinct",
      "Calm Presence",
      "Shepherd's Resolve"
    ],
    "u": [
      "Choir of the Living",
      "Soul's Refuge",
      "The Returning Chorus",
      "Mercy of the Ancestors",
      "World of the Reclaimed"
    ]
  },
  "seal_scribe": {
    "a": [
      "Binding Seal",
      "Mute Sigil",
      "Rooting Script",
      "Weakness Inscription",
      "Silence Glyph",
      "Seal of Stillness",
      "Suppression Mark",
      "Enfeebling Seal",
      "Written Prohibition",
      "Final Seal"
    ],
    "p": [
      "Seal Precision",
      "Inscription Memory",
      "Mana Economy",
      "Status Timing",
      "Arcane Literacy",
      "Debuff Duration",
      "Target Reading",
      "Formula Stability",
      "Casting Efficiency",
      "Scribe's Resolve"
    ],
    "u": [
      "Hundredfold Seal",
      "The Unspoken Script",
      "Prison of Runes",
      "Seal of the Last Word",
      "World of the Written Seal"
    ]
  },
  "banner_marshal": {
    "a": [
      "Marshal's Signal",
      "Banner Advance",
      "Rallying Standard",
      "Guard Formation",
      "Call to Arms",
      "Marked Target",
      "Courage March",
      "Protective Standard",
      "Spearpoint Command",
      "Final Muster"
    ],
    "p": [
      "Command Presence",
      "Signal Discipline",
      "Formation Memory",
      "Morale Reading",
      "Battlefield Awareness",
      "Ally Coordination",
      "Timing Instinct",
      "Leadership Focus",
      "Defensive Planning",
      "Marshal's Resolve"
    ],
    "u": [
      "Banner of the Last Advance",
      "Grand Muster",
      "Standard of the Iron Host",
      "Rally of a Thousand",
      "World of the Marshal"
    ]
  },
  "resonance_conductor": {
    "a": [
      "Resonant Pulse",
      "Harmonic Guard",
      "Battle Chord",
      "Dissonant Mark",
      "Resonance Surge",
      "Harmonised Strike",
      "Concordant Ward",
      "Discordant Note",
      "Sustaining Rhythm",
      "Final Chord"
    ],
    "p": [
      "Harmonic Memory",
      "Mana Control",
      "Ally Awareness",
      "Buff Timing",
      "Resonance Reading",
      "Battle Rhythm",
      "Support Efficiency",
      "Dissonance Control",
      "Formation Listening",
      "Conductor's Resolve"
    ],
    "u": [
      "Symphony of Strength",
      "Discordant Battlefield",
      "Grand Concord",
      "The Last Chord",
      "World of Resonance"
    ]
  },
  "dreamweaver": {
    "a": [
      "Drowsing Mark",
      "False Image",
      "Nightmare Whisper",
      "Blinding Dream",
      "Confusing Vision",
      "Dreambound Root",
      "Phantom Target",
      "Sleepwalker's Curse",
      "Nightmare Pulse",
      "Dream Collapse"
    ],
    "p": [
      "Illusion Precision",
      "Perception Reading",
      "Mana Control",
      "Dream Memory",
      "Debuff Timing",
      "Target Confusion",
      "Concealment Sense",
      "Mental Discipline",
      "Control Efficiency",
      "Dreamweaver's Composure"
    ],
    "u": [
      "Nightmare Procession",
      "The Untrue World",
      "Dreams Without Dawn",
      "Hall of False Faces",
      "World of the Dream"
    ]
  },
  "hex_marshal": {
    "a": [
      "Marshal's Hex",
      "Withering Order",
      "Curse of Weakness",
      "Suppression Seal",
      "Marked Misfortune",
      "Hexed Command",
      "Painful Decree",
      "Dooming Brand",
      "Affliction Muster",
      "Final Hex"
    ],
    "p": [
      "Hex Persistence",
      "Curse Recognition",
      "Affliction Timing",
      "Mana Economy",
      "Debuff Precision",
      "Enemy Reading",
      "Mark Discipline",
      "Status Duration",
      "Command Presence",
      "Hex Marshal's Resolve"
    ],
    "u": [
      "Hex of the Forsaken",
      "Curse of the Empty Crown",
      "The Compounding Hex",
      "March of Misfortune",
      "World of the Hex Marshal"
    ]
  },
  "atlas_colossus": {
    "a": [
      "Atlas Brace",
      "Worldweight Bash",
      "Colossus Intercept",
      "Titanic Guard",
      "Atlas Challenge",
      "Mountain Reversal",
      "Sovereign Shelter",
      "Crushing Counter",
      "Last Colossus Advance",
      "Atlas's Judgment"
    ],
    "p": [
      "Atlas Constitution",
      "Mass Endurance",
      "Damage Absorption",
      "Guard Discipline",
      "Ally Protection",
      "Impact Conditioning",
      "Threat Reading",
      "Stamina Reserve",
      "Formation Stability",
      "Colossus Resolve"
    ],
    "u": [
      "Atlas's Burden",
      "The World Holds",
      "Colossus Bastion",
      "Unbroken Atlas",
      "World of the Titan"
    ]
  },
  "crown_bastion": {
    "a": [
      "Crown Guard",
      "Royal Barrier",
      "Sovereign Challenge",
      "Crowned Intercept",
      "Bastion Command",
      "King's Reprisal",
      "Throneward Shield",
      "Royal Bulwark",
      "Crown's Last Stand",
      "Bastion Verdict"
    ],
    "p": [
      "Royal Discipline",
      "Barrier Strength",
      "Threat Command",
      "Ally Protection",
      "Shield Mastery",
      "Stamina Efficiency",
      "Defensive Awareness",
      "Formation Control",
      "Crowned Resolve",
      "Bastion Mastery"
    ],
    "u": [
      "Crown of the Last Wall",
      "Royal Sanctuary",
      "The Sovereign Shield",
      "Kingdom Unbroken",
      "World of the Crown"
    ]
  },
  "sword_saint_ascendant": {
    "a": [
      "Saint's First Draw",
      "Perfect Measure",
      "Ascendant Crosscut",
      "Heavenward Severance",
      "Saint's Reversal",
      "Thousand-Cut Path",
      "Edge of Conviction",
      "Unerring Thrust",
      "Sacred Finish",
      "Ascendant Blade"
    ],
    "p": [
      "Perfect Measure",
      "Sword Saint's Rhythm",
      "Precision Footwork",
      "Edge Alignment",
      "Counter Reading",
      "Stamina Efficiency",
      "Blade Memory",
      "Duelist's Focus",
      "Target Timing",
      "Saint's Resolve"
    ],
    "u": [
      "Sword Saint's Arc",
      "The Perfect Exchange",
      "Thousand-Cut Horizon",
      "Blade Without Equal",
      "World of the Sword Saint"
    ]
  },
  "ashura_fist": {
    "a": [
      "Ashura's First Fist",
      "Sixfold Combination",
      "Demon Palm",
      "Heaven-Shaking Hook",
      "Pressure Point Rupture",
      "Ashura Rush",
      "Iron Body Strike",
      "Eightfold Punishment",
      "Falling Godfist",
      "Ashura's End"
    ],
    "p": [
      "Combat Breathing",
      "Pressure Point Knowledge",
      "Fist Alignment",
      "Impact Control",
      "Pain Resistance",
      "Stamina Economy",
      "Close-Range Reading",
      "Counter Timing",
      "Martial Discipline",
      "Ashura Resolve"
    ],
    "u": [
      "Six-Armed Ruin",
      "Ashura's Descent",
      "Eightfold Impact",
      "The Final Fist",
      "World of the Ashura"
    ]
  },
  "deadeye_sovereign": {
    "a": [
      "Sovereign Mark",
      "Deadeye Release",
      "Heartline Shot",
      "Perfect Crosshair",
      "Deadeye Volley",
      "Armour Gap Round",
      "Final Chamber",
      "True Aim",
      "Horizon Execution",
      "Sovereign Shot"
    ],
    "p": [
      "Deadeye Focus",
      "Weakpoint Memory",
      "Recoil Mastery",
      "Range Judgment",
      "Trigger Discipline",
      "Target Priority",
      "Breath Control",
      "Sight Picture",
      "Ammunition Economy",
      "Sovereign Precision"
    ],
    "u": [
      "The Certain Shot",
      "Sovereign Marksman",
      "Horizon Piercer",
      "The Last Crosshair",
      "World of the Deadeye"
    ]
  },
  "horizon_breaker": {
    "a": [
      "Horizon Piercer",
      "Linebreaker Shot",
      "Longshot Volley",
      "Armourline Rupture",
      "Piercing Horizon",
      "Heavy Trajectory",
      "Farline Barrage",
      "Penetrating Round",
      "Skyline Splitter",
      "Horizon Cataclysm"
    ],
    "p": [
      "Long-Range Strength",
      "Trajectory Memory",
      "Recoil Recovery",
      "Penetration Judgment",
      "Stable Bracing",
      "Range Calculation",
      "Reload Discipline",
      "Target Alignment",
      "Stamina Economy",
      "Horizon Focus"
    ],
    "u": [
      "Beyond the Horizon",
      "Worldline Piercer",
      "Rain of Ruin",
      "Last Horizon",
      "World of the Horizon Breaker"
    ]
  },
  "astral_artillerist": {
    "a": [
      "Astral Barrage",
      "Starfall Shell",
      "Arcane Volley",
      "Comet Salvo",
      "Celestial Saturation",
      "Meteor Sequence",
      "Astral Rupture",
      "Starstorm",
      "Falling Convergence",
      "Final Bombardment"
    ],
    "p": [
      "Projectile Calculation",
      "Area Judgement",
      "Reload Discipline",
      "Trajectory Memory",
      "Mana Stability",
      "Target Grouping",
      "Blast Timing",
      "Resource Economy",
      "Battlefield Reading",
      "Artillerist's Focus"
    ],
    "u": [
      "Celestial Barrage",
      "Starfall Volley",
      "Astral Cataclysm",
      "Heaven's Saturation",
      "World of the Artillerist"
    ]
  },
  "eclipse_archmage": {
    "a": [
      "Eclipse Bolt",
      "Umbral Radiance",
      "Darklight Lance",
      "Twilight Collapse",
      "Solar Veil",
      "Lunar Rupture",
      "Eclipse Nova",
      "Blackened Dawn",
      "Radiant Night",
      "Total Eclipse"
    ],
    "p": [
      "Light-Dark Attunement",
      "Mana Reservoir",
      "Arcane Focus",
      "Spell Geometry",
      "Elemental Reading",
      "Conduit Stability",
      "Casting Economy",
      "Status Precision",
      "Domain Knowledge",
      "Eclipse Composure"
    ],
    "u": [
      "Eclipse of Creation",
      "World of Two Lights",
      "Darkness and Dawn",
      "Sovereign Eclipse",
      "World of the Eclipse"
    ]
  },
  "lifebound_sovereign": {
    "a": [
      "Lifebound Mend",
      "Vitality Transfer",
      "Shared Renewal",
      "Life's Bulwark",
      "Critical Restoration",
      "Boundless Regeneration",
      "Lifeline Ward",
      "Vitality Reversal",
      "Mass Recovery",
      "Sovereign Benediction"
    ],
    "p": [
      "Vitality Sense",
      "Healing Precision",
      "Mana Economy",
      "Life-Flow Control",
      "Emergency Timing",
      "Ally Awareness",
      "Restoration Efficiency",
      "Protective Instinct",
      "Regeneration Mastery",
      "Lifebound Resolve"
    ],
    "u": [
      "Tapestry of Life",
      "The Unbroken Lifeline",
      "World of Renewal",
      "Sovereign Restoration",
      "World of the Lifebound"
    ]
  },
  "divine_oracle": {
    "a": [
      "Oracle's Benediction",
      "Foreseen Injury",
      "Fateful Ward",
      "Protective Premonition",
      "Restorative Vision",
      "Cleansing Revelation",
      "Guardian Prophecy",
      "Vital Forecast",
      "Divine Intercession",
      "Oracle's Grace"
    ],
    "p": [
      "Threat Foresight",
      "Healing Insight",
      "Mana Circulation",
      "Ally Awareness",
      "Cleansing Knowledge",
      "Protective Prayer",
      "Triage Priority",
      "Divine Focus",
      "Status Recognition",
      "Oracle's Composure"
    ],
    "u": [
      "Heaven's Mercy",
      "The Foreseen Dawn",
      "Divine Intercession",
      "World of the Blessed Light",
      "Oracle's Last Answer"
    ]
  },
  "sanctuary_paragon": {
    "a": [
      "Sanctuary Mend",
      "Paragon Ward",
      "Radiant Shelter",
      "Grand Restoration",
      "Sanctuary Cleanse",
      "Protective Wave",
      "Sacred Reprieve",
      "Healing Circle",
      "Fortified Grace",
      "Paragon's Mercy"
    ],
    "p": [
      "Sanctuary Discipline",
      "Healing Output",
      "Mana Efficiency",
      "Shield Timing",
      "Ally Protection",
      "Restoration Precision",
      "Status Cleansing",
      "Emergency Awareness",
      "Divine Focus",
      "Paragon Resolve"
    ],
    "u": [
      "Sanctuary Absolute",
      "Heaven's Embrace",
      "The Unbroken Sanctuary",
      "World of Renewal",
      "Paragon's Benediction"
    ]
  },
  "thread_sovereign": {
    "a": [
      "Threaded Mark",
      "Binding Thread",
      "Weakened Thread",
      "Threaded Silence",
      "Entangling Decree",
      "Marked Web",
      "Thread of Ruin",
      "Suppression Weave",
      "Fatebound Snare",
      "Sovereign Thread"
    ],
    "p": [
      "Thread Precision",
      "Control Duration",
      "Mana Circulation",
      "Status Recognition",
      "Affliction Timing",
      "Target Linking",
      "Debuff Efficiency",
      "Battlefield Reading",
      "Control Focus",
      "Thread Sovereign Resolve"
    ],
    "u": [
      "Threads of Eternity",
      "The Unwritten Web",
      "World of Control",
      "The Final Thread",
      "World of the Thread Sovereign"
    ]
  },
  "battlefield_cantor": {
    "a": [
      "Cantor's Rally",
      "Battle Hymn",
      "Discordant Cry",
      "Harmonising Ward",
      "Courageous Cadence",
      "Weakening Chorus",
      "Marching Rhythm",
      "Protective Anthem",
      "Commanding Refrain",
      "Final Chorus"
    ],
    "p": [
      "Morale Reading",
      "Vocal Discipline",
      "Buff Timing",
      "Ally Coordination",
      "Debuff Precision",
      "Battle Rhythm",
      "Mana Economy",
      "Fear Resistance",
      "Command Presence",
      "Cantor's Resolve"
    ],
    "u": [
      "Drumbeat of the End",
      "Litany of the Unbroken",
      "Grand Concord",
      "Courage Without End",
      "World of the Battlefield Cantor"
    ]
  }
});
  for (const [id, names] of Object.entries(customSkillNames)) {
    profiles[id] = profiles[id] || {};
    profiles[id].activeSkillNames = names.a;
    profiles[id].passiveSkillNames = names.p;
    profiles[id].ultimateSkillNames = names.u;
  }
  const classMechanicProfiles = {
"menace": {
    "leftHandSkillSlots": [
      5,
      6
    ],
    "activeSkillTypes": [
      "ranged",
      "ranged",
      "ranged",
      "support",
      "ranged",
      "physical",
      "ranged",
      "control",
      "support",
      "ranged"
    ],
    "allStaminaOnly": true,
    "activeHealingSlots": [
      3
    ],
    "activeSkillOverrides": [
      {
        "statusEffects": [
          {
            "key": "marked",
            "chance": 1,
            "duration": 2
          }
        ]
      },
      {
        "statusEffects": [
          {
            "key": "rended",
            "chance": 1,
            "amount": 18
          }
        ]
      },
      {
        "statusEffects": [
          {
            "key": "crippled",
            "chance": 1,
            "duration": 2
          }
        ]
      },
      {
        "targetMode": "self",
        "baseHealing": 55,
        "statusEffects": [
          {
            "key": "regenerating",
            "chance": 1,
            "amount": 25,
            "duration": 2
          }
        ]
      },
      {
        "baseDamage": 0,
        "statusEffects": [
          {
            "key": "burning",
            "chance": 1,
            "amount": 25,
            "duration": 2
          }
        ]
      },
      {
        "statusEffects": [
          {
            "key": "stunned",
            "chance": 0.5,
            "duration": 1
          }
        ]
      },
      {
        "statusEffects": [
          {
            "key": "rended",
            "chance": 1,
            "amount": 20
          }
        ]
      },
      {
        "statusEffects": [
          {
            "key": "blinded",
            "chance": 1,
            "duration": 2
          }
        ]
      },
      {
        "targetMode": "self",
        "statusEffects": [
          {
            "key": "hastened",
            "chance": 1,
            "duration": 2
          }
        ]
      },
      {
        "statusEffects": [
          {
            "key": "marked",
            "chance": 1,
            "duration": 2
          }
        ]
      }
    ]
  },
  "barren_fang": {
    "leftHandSkillSlots": [
      2,
      4,
      7
    ],
    "activeSkillTypes": [
      "physical",
      "physical",
      "physical",
      "physical",
      "physical",
      "physical",
      "physical",
      "physical",
      "physical",
      "physical"
    ],
    "activeSkillOverrides": [
      {
        "statusEffects": [
          {
            "key": "rended",
            "chance": 1,
            "amount": 14
          }
        ]
      },
      {
        "statusEffects": [
          {
            "key": "silenced",
            "chance": 1,
            "duration": 2
          }
        ]
      },
      {
        "statusEffects": [
          {
            "key": "suppressed",
            "chance": 1,
            "duration": 2
          }
        ]
      },
      {
        "statusEffects": [
          {
            "key": "stunned",
            "chance": 0.55,
            "duration": 1
          }
        ]
      },
      {
        "statusEffects": [
          {
            "key": "silenced",
            "chance": 1,
            "duration": 2
          },
          {
            "key": "weakened",
            "chance": 1,
            "amount": 12
          }
        ]
      },
      {
        "statusEffects": [
          {
            "key": "stunned",
            "chance": 0.35,
            "duration": 1
          }
        ]
      },
      {
        "statusEffects": [
          {
            "key": "suppressed",
            "chance": 1,
            "duration": 2
          }
        ]
      },
      {
        "statusEffects": [
          {
            "key": "silenced",
            "chance": 1,
            "duration": 2
          }
        ]
      },
      {
        "statusEffects": [
          {
            "key": "stunned",
            "chance": 0.65,
            "duration": 1
          }
        ]
      },
      {
        "statusEffects": [
          {
            "key": "rended",
            "chance": 1,
            "amount": 22
          }
        ]
      }
    ]
  },
  "singularity_sovereign": {
    "activeSkillTypes": [
      "spell",
      "spell",
      "spell",
      "spell",
      "spell",
      "spell",
      "spell",
      "spell",
      "spell",
      "spell"
    ],
    "ultimateScopes": "HHHHH",
    "activeSkillOverrides": [
      {
        "baseDamage": 78,
        "statusEffects": [
          {
            "key": "weakened",
            "chance": 1,
            "amount": 15
          }
        ]
      },
      {
        "baseDamage": 64,
        "statusEffects": [
          {
            "key": "slowed",
            "chance": 1,
            "duration": 2
          }
        ]
      },
      {
        "baseDamage": 120,
        "statusEffects": [
          {
            "key": "rended",
            "chance": 1,
            "amount": 28
          }
        ]
      },
      {
        "baseDamage": 66,
        "statusEffects": [
          {
            "key": "stunned",
            "chance": 0.35,
            "duration": 1
          }
        ]
      },
      {
        "baseDamage": 82,
        "statusEffects": [
          {
            "key": "weakened",
            "chance": 1,
            "amount": 18
          }
        ]
      },
      {
        "baseDamage": 72,
        "statusEffects": [
          {
            "key": "slowed",
            "chance": 1,
            "duration": 2
          }
        ]
      },
      {
        "baseDamage": 100,
        "statusEffects": [
          {
            "key": "rended",
            "chance": 1,
            "amount": 20
          }
        ]
      },
      {
        "baseDamage": 58,
        "statusEffects": [
          {
            "key": "suppressed",
            "chance": 1,
            "duration": 2
          }
        ]
      },
      {
        "baseDamage": 90,
        "statusEffects": [
          {
            "key": "weakened",
            "chance": 1,
            "amount": 20
          }
        ]
      },
      {
        "baseDamage": 110,
        "statusEffects": [
          {
            "key": "stunned",
            "chance": 0.5,
            "duration": 1
          }
        ]
      }
    ],
    "uniqueUltimateEffects": [
      {
        "kind": "standard_ultimate",
        "scope": "all_hostiles",
        "duration": 3,
        "stunDuration": 3,
        "statusKeys": ["stunned"],
        "invulnerabilityDuration": 4,
        "persistent": false
      },
      {},
      {},
      {},
      {}
    ]
  },
  "harbinger_of_annihilation": {
    "activeSkillTypes": [
      "spell",
      "spell",
      "spell",
      "spell",
      "spell",
      "spell",
      "spell",
      "spell",
      "spell",
      "spell"
    ],
    "activeSkillOverrides": [
      {
        "baseDamage": 90,
        "statusEffects": [
          {
            "key": "cursed",
            "chance": 1,
            "duration": 2
          }
        ]
      },
      {
        "baseDamage": 70,
        "secondaryEffects": [
          {
            "type": "drain_mana",
            "amount": 45
          }
        ],
        "statusEffects": [
          {
            "key": "mana_sickness",
            "chance": 1,
            "duration": 2
          }
        ]
      },
      {
        "baseDamage": 70,
        "secondaryEffects": [
          {
            "type": "drain_stamina",
            "amount": 45
          }
        ],
        "statusEffects": [
          {
            "key": "crippled",
            "chance": 1,
            "duration": 2
          }
        ]
      },
      {
        "baseDamage": 115,
        "statusEffects": [
          {
            "key": "rended",
            "chance": 1,
            "amount": 30
          }
        ]
      },
      {
        "baseDamage": 85,
        "statusEffects": [
          {
            "key": "blinded",
            "chance": 1,
            "duration": 2
          }
        ]
      },
      {
        "baseDamage": 105,
        "secondaryEffects": [
          {
            "type": "armor_durability",
            "amount": 50
          }
        ],
        "statusEffects": [
          {
            "key": "weakened",
            "chance": 1,
            "amount": 20
          }
        ]
      },
      {
        "baseDamage": 95,
        "secondaryEffects": [
          {
            "type": "body_part_damage",
            "amount": 45
          }
        ],
        "statusEffects": [
          {
            "key": "rended",
            "chance": 1,
            "amount": 25
          }
        ]
      },
      {
        "baseDamage": 60,
        "secondaryEffects": [
          {
            "type": "armor_durability",
            "amount": 90
          }
        ]
      },
      {
        "baseDamage": 115,
        "secondaryEffects": [
          {
            "type": "drain_mana",
            "amount": 35
          },
          {
            "type": "drain_stamina",
            "amount": 35
          }
        ],
        "statusEffects": [
          {
            "key": "weakened",
            "chance": 1,
            "amount": 18
          }
        ]
      },
      {
        "baseDamage": 135,
        "statusEffects": [
          {
            "key": "cursed",
            "chance": 1,
            "duration": 3
          }
        ]
      }
    ]
  },
  "seal_knight_of_the_throne": {
    "ultimateScopes": "AH1AH",
    "uniqueUltimateEffects": [
      {
        "kind": "seal_throne_revival",
        "scope": "all_allies",
        "resurrectDead": false,
        "downedHpRatio": 0.5
      },
      {
        "kind": "seal_throne_fear",
        "scope": "all_hostiles",
        "duration": 3,
        "statusKeys": [
          "fearful",
          "weakened",
          "rended"
        ]
      },
      {
        "kind": "seal_throne_execution",
        "scope": "one_target",
        "allowAnyTarget": true
      },
      {
        "kind": "seal_throne_protection",
        "scope": "all_allies",
        "duration": 4,
        "damageReduction": 0.7
      },
      {
        "kind": "seal_moon_god_domain",
        "scope": "all_hostiles",
        "duration": 3
      }
    ]
  },
  "sword_god": {
    "uniqueUltimateEffects": [
      {},
      {},
      {},
      {},
      {
        "kind": "sword_god_cleave",
        "scope": "one_target",
        "allowAnyTarget": false,
        "guaranteedKill": true
      }
    ]
  },
  "tang_sect": {
    "activeSkillTypes": [
      "control",
      "physical",
      "physical",
      "physical",
      "control",
      "control",
      "control",
      "physical",
      "control",
      "control"
    ],
    "activeSkillOverrides": [
      {
        "blueGrassControl": true,
        "statusEffects": [
          {
            "key": "rooted",
            "chance": 1,
            "duration": 2
          }
        ]
      },
      {
        "statusEffects": [
          {
            "key": "stunned",
            "chance": 0.4,
            "duration": 1
          }
        ]
      },
      {
        "statusEffects": [
          {
            "key": "rended",
            "chance": 1,
            "amount": 18
          }
        ]
      },
      {
        "statusEffects": [
          {
            "key": "stunned",
            "chance": 0.55,
            "duration": 1
          }
        ]
      },
      {
        "blueGrassControl": true,
        "statusEffects": [
          {
            "key": "poisoned",
            "chance": 1,
            "amount": 22,
            "duration": 2
          }
        ]
      },
      {
        "blueGrassControl": true,
        "statusEffects": [
          {
            "key": "poisoned",
            "chance": 1,
            "amount": 30,
            "duration": 3
          }
        ]
      },
      {
        "blueGrassControl": true,
        "statusEffects": [
          {
            "key": "rooted",
            "chance": 1,
            "duration": 3
          }
        ]
      },
      {
        "statusEffects": [
          {
            "key": "rended",
            "chance": 1,
            "amount": 25
          }
        ]
      },
      {
        "blueGrassControl": true,
        "statusEffects": [
          {
            "key": "rooted",
            "chance": 1,
            "duration": 3
          },
          {
            "key": "weakened",
            "chance": 1,
            "amount": 15
          }
        ]
      },
      {
        "blueGrassControl": true,
        "statusEffects": [
          {
            "key": "poisoned",
            "chance": 1,
            "amount": 38,
            "duration": 3
          }
        ]
      }
    ],
    "uniqueUltimateEffects": [
      {
        "kind": "tang_sect_time_freeze",
        "scope": "all_hostiles",
        "duration": 4,
        "stunDuration": 4
      },
      {},
      {},
      {},
      {}
    ]
  },
  "divine_sacred_beast": {
    "activeSkillTypes": [
      "physical",
      "physical",
      "physical",
      "support",
      "support",
      "support",
      "support",
      "control",
      "support",
      "physical"
    ],
    "activeHealingSlots": [
      3,
      4,
      5,
      6,
      8
    ],
    "activeSkillOverrides": [
      {
        "isNaturalAttack": true,
        "statusEffects": [
          {
            "key": "stunned",
            "chance": 0.25,
            "duration": 1
          }
        ]
      },
      {
        "isNaturalAttack": true,
        "statusEffects": [
          {
            "key": "rended",
            "chance": 1,
            "amount": 20
          }
        ]
      },
      {
        "isNaturalAttack": true,
        "statusEffects": [
          {
            "key": "stunned",
            "chance": 0.5,
            "duration": 1
          }
        ]
      },
      {
        "targetMode": "self",
        "baseHealing": 60,
        "statusEffects": [
          {
            "key": "regenerating",
            "chance": 1,
            "amount": 25,
            "duration": 2
          }
        ]
      },
      {
        "baseHealing": 45
      },
      {
        "baseHealing": 45,
        "baseShield": 55,
        "shieldDuration": 1,
        "targetLimit": 1,
        "invulnerableDuration": 1
      },
      {
        "baseHealing": 50,
        "baseShield": 60,
        "shieldDuration": 1,
        "targetMode": "all_allies",
        "invulnerableDuration": 1
      },
      {
        "baseDamage": 0,
        "banishUndead": true,
        "statusEffects": [
          {
            "key": "fearful",
            "chance": 1,
            "duration": 1
          }
        ]
      },
      {
        "targetMode": "self",
        "baseHealing": 90,
        "statusEffects": [
          {
            "key": "regenerating",
            "chance": 1,
            "amount": 40,
            "duration": 3
          }
        ]
      },
      {
        "isNaturalAttack": true,
        "statusEffects": [
          {
            "key": "rended",
            "chance": 1,
            "amount": 30
          }
        ]
      }
    ],
    "uniqueUltimateEffects": [
      {
        "kind": "divine_beast_resurrection",
        "scope": "all_allies",
        "resurrectDead": true
      },
      {},
      {},
      {},
      {}
    ]
  },
  "shadow_monarch": {
    "activeSkillTypes": [
      "control",
      "physical",
      "support",
      "spell",
      "support",
      "control",
      "physical",
      "support",
      "physical",
      "support"
    ],
    "activeSkillOverrides": [
      {
        "shadowExtraction": true,
        "statusEffects": [
          {
            "key": "weakened",
            "chance": 1,
            "amount": 20
          }
        ]
      },
      {
        "statusEffects": [
          {
            "key": "bleeding",
            "chance": 1,
            "amount": 18
          }
        ]
      },
      {
        "targetMode": "self",
        "statusEffects": [
          {
            "key": "hastened",
            "chance": 1,
            "duration": 2
          }
        ]
      },
      {
        "baseDamage": 85,
        "statusEffects": [
          {
            "key": "rended",
            "chance": 1,
            "amount": 20
          }
        ]
      },
      {
        "targetMode": "self",
        "shadowSummon": true
      },
      {
        "statusEffects": [
          {
            "key": "rooted",
            "chance": 1,
            "duration": 2
          }
        ]
      },
      {
        "statusEffects": [
          {
            "key": "weakened",
            "chance": 1,
            "amount": 20
          }
        ]
      },
      {
        "targetMode": "self",
        "statusEffects": [
          {
            "key": "inspired",
            "chance": 1,
            "duration": 2
          }
        ]
      },
      {
        "statusEffects": [
          {
            "key": "rended",
            "chance": 1,
            "amount": 22
          }
        ]
      },
      {
        "targetMode": "self",
        "shadowSummon": true
      }
    ],
    "uniqueUltimateEffects": [
      {
        "kind": "shadow_army_summon",
        "scope": "self"
      },
      {},
      {},
      {},
      {}
    ]
  },
  "arbiter_of_the_covenant": {
    "activeSkillTypes": [
      "control",
      "support",
      "support",
      "support",
      "control",
      "support",
      "support",
      "support",
      "support",
      "support"
    ],
    "activeSkillOverrides": [
      {
        "statusEffects": [
          {
            "key": "rooted",
            "chance": 1,
            "duration": 2
          },
          {
            "key": "slowed",
            "chance": 1,
            "duration": 2
          },
          {
            "key": "disoriented",
            "chance": 1,
            "duration": 2
          },
          {
            "key": "enraged",
            "chance": 1,
            "duration": 2
          }
        ]
      },
      {
        "statusEffects": [
          {
            "key": "powered_up",
            "chance": 1,
            "duration": 3
          },
          {
            "key": "hastened",
            "chance": 1,
            "duration": 2
          }
        ],
        "allyRestriction": {
          "staminaCostMultiplier": 2.5,
          "bpCostMultiplier": 0.5,
          "damageMultiplier": 1.6,
          "duration": 3
        }
      },
      {
        "statusEffects": [
          {
            "key": "fortified",
            "chance": 1,
            "duration": 3
          }
        ],
        "allyRestriction": {
          "evasionMultiplier": 0,
          "damageReduction": 0.5,
          "duration": 3
        }
      },
      {
        "statusEffects": [
          {
            "key": "inspired",
            "chance": 1,
            "duration": 3
          },
          {
            "key": "marked",
            "chance": 1,
            "duration": 3
          }
        ],
        "allyRestriction": {
          "targetLock": true,
          "damageMultiplier": 1.5,
          "duration": 3
        }
      },
      {
        "statusEffects": [
          {
            "key": "silenced",
            "chance": 1,
            "duration": 2
          },
          {
            "key": "suppressed",
            "chance": 1,
            "duration": 2
          }
        ],
        "allyDamagePenalty": 0.3
      },
      {
        "statusEffects": [
          {
            "key": "rallied",
            "chance": 1,
            "duration": 3
          }
        ],
        "allyRestriction": {
          "damageMultiplier": 1.4,
          "staminaCostMultiplier": 1.8,
          "duration": 3
        }
      },
      {
        "statusEffects": [
          {
            "key": "rooted",
            "chance": 1,
            "duration": 2
          }
        ],
        "allyRestriction": {
          "damageMultiplier": 1.7,
          "duration": 2
        }
      },
      {
        "statusEffects": [
          {
            "key": "crippled",
            "chance": 1,
            "duration": 2
          }
        ],
        "allyRestriction": {
          "damageMultiplier": 1.6,
          "staminaCostMultiplier": 2,
          "duration": 2
        }
      },
      {
        "statusEffects": [
          {
            "key": "inspired",
            "chance": 1,
            "duration": 3
          }
        ],
        "allyRestriction": {
          "accuracy": 20,
          "dodgeChancePenalty": 15,
          "duration": 3
        }
      },
      {
        "statusEffects": [
          {
            "key": "powered_up",
            "chance": 1,
            "duration": 3
          }
        ],
        "allyRestriction": {
          "damageMultiplier": 1.5,
          "staminaCostMultiplier": 2,
          "duration": 3
        }
      }
    ],
    "uniqueUltimateEffects": [
      {
        "kind": "arbiter_domain",
        "domainType": "certain_verdict",
        "scope": "all_hostiles",
        "duration": 3,
        "guaranteedHit": true
      },
      {
        "kind": "arbiter_domain",
        "domainType": "stillness",
        "scope": "all_hostiles",
        "duration": 3,
        "guaranteedHit": true
      },
      {
        "kind": "arbiter_domain",
        "domainType": "exposure",
        "scope": "all_hostiles",
        "duration": 3,
        "guaranteedHit": true
      },
      {
        "kind": "arbiter_domain",
        "domainType": "unbroken",
        "scope": "all_allies",
        "duration": 3,
        "guaranteedHit": true
      },
      {
        "kind": "arbiter_domain",
        "domainType": "equal_sacrifice",
        "scope": "all_allies",
        "duration": 3,
        "guaranteedHit": true
      }
    ]
  }
};
  Object.assign(classMechanicProfiles.menace,{dualWieldWeaponTypes:["Pistol","Axe"],weaponTypes:["Pistol"],affinity:"air"});
  Object.assign(classMechanicProfiles.barren_fang,{weaponTypes:["Long Sword"]});
  Object.assign(classMechanicProfiles.sword_god,{weaponTypes:["Long Sword"],affinity:"fire",ultimateScopes:"HHHH1"});
  Object.assign(classMechanicProfiles.shadow_monarch,{weaponTypes:["Dagger"],affinity:"dark"});
  Object.assign(classMechanicProfiles.divine_sacred_beast,{weaponTypes:["Staff"],affinity:"light"});
  Object.assign(classMechanicProfiles.seal_knight_of_the_throne,{weaponTypes:["Sword and Shield"],affinity:"light"});
  Object.assign(classMechanicProfiles.tang_sect,{weaponTypes:["War Hammer"]});
  Object.assign(classMechanicProfiles.harbinger_of_annihilation,{weaponTypes:["Staff"],affinity:"dark"});
  Object.assign(classMechanicProfiles.singularity_sovereign,{weaponTypes:["Staff"]});
  classMechanicProfiles.black_swordsman=classMechanicProfiles.black_swordsman||{};
  Object.assign(classMechanicProfiles.black_swordsman,{weaponTypes:["Great Sword"]});
  Object.assign(classMechanicProfiles.arbiter_of_the_covenant,{weaponTypes:["Staff"],ultimateScopes:"SSSSS"});
  classMechanicProfiles.barren_fang = {...(classMechanicProfiles.barren_fang||{}),dualWieldWeaponTypes:["Long Sword","Long Sword"],leftHandSkillSlots:[2,4,7],weaponTypes:["Long Sword"]};
  classMechanicProfiles.sword_god = {...(classMechanicProfiles.sword_god||{}),dualWieldWeaponTypes:["Long Sword","Long Sword"],leftHandSkillSlots:[1,3,5],weaponTypes:["Long Sword"],affinity:"fire",ultimateScopes:"HHHH1"};
  classMechanicProfiles.menace = {...(classMechanicProfiles.menace||{}),dualWieldWeaponTypes:["Pistol","Axe"],leftHandSkillSlots:[5,6],weaponTypes:["Pistol"],affinity:"air"};
  classMechanicProfiles.black_swordsman = {...(classMechanicProfiles.black_swordsman||{}),weaponTypes:["Great Sword"]};
  classMechanicProfiles.shadow_monarch = {...(classMechanicProfiles.shadow_monarch||{}),weaponTypes:["Dagger"],affinity:"dark"};
  classMechanicProfiles.divine_sacred_beast = {...(classMechanicProfiles.divine_sacred_beast||{}),weaponTypes:["Staff"],affinity:"light"};
  classMechanicProfiles.seal_knight_of_the_throne = {...(classMechanicProfiles.seal_knight_of_the_throne||{}),weaponTypes:["Sword and Shield"],affinity:"light"};
  classMechanicProfiles.tang_sect = {...(classMechanicProfiles.tang_sect||{}),weaponTypes:["War Hammer"]};
  classMechanicProfiles.harbinger_of_annihilation = {...(classMechanicProfiles.harbinger_of_annihilation||{}),weaponTypes:["Staff"],affinity:"dark"};
  classMechanicProfiles.singularity_sovereign = {...(classMechanicProfiles.singularity_sovereign||{}),weaponTypes:["Staff"]};
  classMechanicProfiles.arbiter_of_the_covenant = {...(classMechanicProfiles.arbiter_of_the_covenant||{}),weaponTypes:["Staff"],ultimateScopes:"SSSSS"};
  for (const [id, patch] of Object.entries(classMechanicProfiles)) {
    profiles[id] = profiles[id] || {};
    profiles[id].skillOverrides = patch;
  }
  for (const [id, patch] of Object.entries(classMechanicProfiles)) {
    profiles[id] = profiles[id] || {};
    profiles[id].skillOverrides = patch;
  }
  profiles["black_swordsman"].statRanks = {Magic:"D",Mana:"C",Body:"S",Power:"S",Knowledge:"B"};
  profiles["black_swordsman"].statInvestmentPriority = ["Body","Power","Mana","Knowledge","Magic"];
  profiles["dragon_bastion"].statRanks = {Magic:"B",Mana:"A",Body:"S",Power:"A",Knowledge:"B"};
  profiles["dragon_bastion"].statInvestmentPriority = ["Body","Power","Mana","Magic","Knowledge"];
  profiles["valkyrie_marshal"].statRanks = {Magic:"B",Mana:"B",Body:"S",Power:"S",Knowledge:"A"};
  profiles["valkyrie_marshal"].statInvestmentPriority = ["Body","Power","Knowledge","Mana","Magic"];
  profiles["titan_warden"].statRanks = {Magic:"C",Mana:"B",Body:"S",Power:"S",Knowledge:"A"};
  profiles["titan_warden"].statInvestmentPriority = ["Body","Power","Knowledge","Mana","Magic"];
  profiles["mirror_fortress"].statRanks = {Magic:"S",Mana:"A",Body:"S",Power:"B",Knowledge:"A"};
  profiles["mirror_fortress"].statInvestmentPriority = ["Magic","Body","Knowledge","Mana","Power"];
  profiles["sacred_oath_sovereign"].statRanks = {Magic:"A",Mana:"S",Body:"S",Power:"A",Knowledge:"S"};
  profiles["sacred_oath_sovereign"].statInvestmentPriority = ["Mana","Body","Knowledge","Power","Magic"];
  profiles["oni_breaker"].statRanks = {Magic:"D",Mana:"C",Body:"S",Power:"S",Knowledge:"B"};
  profiles["oni_breaker"].statInvestmentPriority = ["Power","Body","Mana","Knowledge","Magic"];
  profiles["crimson_flash"].statRanks = {Magic:"D",Mana:"C",Body:"A",Power:"S",Knowledge:"S"};
  profiles["crimson_flash"].statInvestmentPriority = ["Power","Knowledge","Body","Mana","Magic"];
  profiles["dragonheart_lancer"].statRanks = {Magic:"D",Mana:"D",Body:"S",Power:"S",Knowledge:"A"};
  profiles["dragonheart_lancer"].statInvestmentPriority = ["Power","Body","Knowledge","Mana","Magic"];
  profiles["eclipse_reaver"].statRanks = {Magic:"C",Mana:"D",Body:"B",Power:"S",Knowledge:"S"};
  profiles["eclipse_reaver"].statInvestmentPriority = ["Power","Knowledge","Body","Magic","Mana"];
  profiles["phantom_gunslinger"].statRanks = {Magic:"D",Mana:"C",Body:"S",Power:"S",Knowledge:"A"};
  profiles["phantom_gunslinger"].statInvestmentPriority = ["Power","Body","Knowledge","Mana","Magic"];
  profiles["dragonbane_ballistician"].statRanks = {Magic:"D",Mana:"C",Body:"A",Power:"S",Knowledge:"S"};
  profiles["dragonbane_ballistician"].statInvestmentPriority = ["Power","Knowledge","Body","Mana","Magic"];
  profiles["mirage_sharpshooter"].statRanks = {Magic:"C",Mana:"D",Body:"B",Power:"S",Knowledge:"S"};
  profiles["mirage_sharpshooter"].statInvestmentPriority = ["Power","Knowledge","Magic","Body","Mana"];
  profiles["skyfall_archer"].statRanks = {Magic:"D",Mana:"D",Body:"S",Power:"S",Knowledge:"B"};
  profiles["skyfall_archer"].statInvestmentPriority = ["Power","Body","Knowledge","Mana","Magic"];
  profiles["starshot_sniper"].statRanks = {Magic:"D",Mana:"B",Body:"B",Power:"S",Knowledge:"S"};
  profiles["starshot_sniper"].statInvestmentPriority = ["Power","Knowledge","Mana","Body","Magic"];
  profiles["prism_arcanist"].statRanks = {Magic:"S",Mana:"S",Body:"C",Power:"D",Knowledge:"S"};
  profiles["prism_arcanist"].statInvestmentPriority = ["Magic","Mana","Knowledge","Body","Power"];
  profiles["starcaller"].statRanks = {Magic:"S",Mana:"S",Body:"D",Power:"C",Knowledge:"S"};
  profiles["starcaller"].statInvestmentPriority = ["Magic","Mana","Knowledge","Power","Body"];
  profiles["mirror_dimension_mage"].statRanks = {Magic:"S",Mana:"S",Body:"C",Power:"D",Knowledge:"S"};
  profiles["mirror_dimension_mage"].statInvestmentPriority = ["Magic","Mana","Knowledge","Body","Power"];
  profiles["abyssal_tidecaller"].statRanks = {Magic:"S",Mana:"S",Body:"C",Power:"D",Knowledge:"A"};
  profiles["abyssal_tidecaller"].statInvestmentPriority = ["Magic","Mana","Body","Knowledge","Power"];
  profiles["soulflame_magus"].statRanks = {Magic:"S",Mana:"S",Body:"D",Power:"D",Knowledge:"A"};
  profiles["soulflame_magus"].statInvestmentPriority = ["Magic","Mana","Knowledge","Body","Power"];
  profiles["phoenix_chirurgeon"].statRanks = {Magic:"S",Mana:"S",Body:"B",Power:"D",Knowledge:"A"};
  profiles["phoenix_chirurgeon"].statInvestmentPriority = ["Magic","Mana","Knowledge","Body","Power"];
  profiles["dawn_seraph"].statRanks = {Magic:"S",Mana:"S",Body:"C",Power:"D",Knowledge:"S"};
  profiles["dawn_seraph"].statInvestmentPriority = ["Magic","Mana","Knowledge","Body","Power"];
  profiles["worldtree_keeper"].statRanks = {Magic:"A",Mana:"S",Body:"B",Power:"D",Knowledge:"S"};
  profiles["worldtree_keeper"].statInvestmentPriority = ["Mana","Knowledge","Magic","Body","Power"];
  profiles["chrono_medic"].statRanks = {Magic:"S",Mana:"A",Body:"S",Power:"D",Knowledge:"A"};
  profiles["chrono_medic"].statInvestmentPriority = ["Body","Magic","Mana","Knowledge","Power"];
  profiles["soul_shepherd"].statRanks = {Magic:"S",Mana:"S",Body:"C",Power:"D",Knowledge:"S"};
  profiles["soul_shepherd"].statInvestmentPriority = ["Magic","Mana","Knowledge","Body","Power"];
  profiles["seal_scribe"].statRanks = {Magic:"S",Mana:"S",Body:"D",Power:"D",Knowledge:"S"};
  profiles["seal_scribe"].statInvestmentPriority = ["Magic","Mana","Knowledge","Body","Power"];
  profiles["banner_marshal"].statRanks = {Magic:"A",Mana:"A",Body:"B",Power:"C",Knowledge:"S"};
  profiles["banner_marshal"].statInvestmentPriority = ["Knowledge","Mana","Magic","Body","Power"];
  profiles["resonance_conductor"].statRanks = {Magic:"A",Mana:"S",Body:"C",Power:"D",Knowledge:"S"};
  profiles["resonance_conductor"].statInvestmentPriority = ["Mana","Magic","Knowledge","Body","Power"];
  profiles["dreamweaver"].statRanks = {Magic:"S",Mana:"A",Body:"C",Power:"D",Knowledge:"S"};
  profiles["dreamweaver"].statInvestmentPriority = ["Magic","Knowledge","Mana","Body","Power"];
  profiles["hex_marshal"].statRanks = {Magic:"S",Mana:"S",Body:"D",Power:"D",Knowledge:"S"};
  profiles["hex_marshal"].statInvestmentPriority = ["Magic","Mana","Knowledge","Body","Power"];
  profiles["atlas_colossus"].statRanks = {Magic:"C",Mana:"A",Body:"S",Power:"S",Knowledge:"A"};
  profiles["atlas_colossus"].statInvestmentPriority = ["Body","Power","Knowledge","Mana","Magic"];
  profiles["heaven_s_bastion"].statRanks = {Magic:"S",Mana:"S",Body:"A",Power:"D",Knowledge:"S"};
  profiles["heaven_s_bastion"].statInvestmentPriority = ["Magic","Mana","Knowledge","Body","Power"];
  profiles["crown_bastion"].statRanks = {Magic:"A",Mana:"S",Body:"S",Power:"A",Knowledge:"S"};
  profiles["crown_bastion"].statInvestmentPriority = ["Body","Mana","Power","Knowledge","Magic"];
  profiles["sword_saint_ascendant"].statRanks = {Magic:"D",Mana:"C",Body:"A",Power:"S",Knowledge:"S"};
  profiles["sword_saint_ascendant"].statInvestmentPriority = ["Power","Knowledge","Body","Mana","Magic"];
  profiles["ashura_fist"].statRanks = {Magic:"D",Mana:"D",Body:"S",Power:"S",Knowledge:"A"};
  profiles["ashura_fist"].statInvestmentPriority = ["Power","Body","Knowledge","Mana","Magic"];
  profiles["barren_fang"].statRanks = {Magic:"D",Mana:"C",Body:"A",Power:"S",Knowledge:"S"};
  profiles["barren_fang"].statInvestmentPriority = ["Power","Knowledge","Body","Mana","Magic"];
  profiles["deadeye_sovereign"].statRanks = {Magic:"D",Mana:"D",Body:"B",Power:"S",Knowledge:"S"};
  profiles["deadeye_sovereign"].statInvestmentPriority = ["Power","Knowledge","Body","Mana","Magic"];
  profiles["horizon_breaker"].statRanks = {Magic:"D",Mana:"D",Body:"A",Power:"S",Knowledge:"S"};
  profiles["horizon_breaker"].statInvestmentPriority = ["Power","Knowledge","Body","Mana","Magic"];
  profiles["astral_artillerist"].statRanks = {Magic:"C",Mana:"B",Body:"B",Power:"S",Knowledge:"S"};
  profiles["astral_artillerist"].statInvestmentPriority = ["Power","Knowledge","Mana","Body","Magic"];
  profiles["singularity_sovereign"].statRanks = {Magic:"S",Mana:"S",Body:"D",Power:"D",Knowledge:"S"};
  profiles["singularity_sovereign"].statInvestmentPriority = ["Magic","Mana","Knowledge","Body","Power"];
  profiles["eclipse_archmage"].statRanks = {Magic:"S",Mana:"S",Body:"D",Power:"D",Knowledge:"S"};
  profiles["eclipse_archmage"].statInvestmentPriority = ["Magic","Mana","Knowledge","Body","Power"];
  profiles["harbinger_of_annihilation"].statRanks = {Magic:"S",Mana:"S",Body:"D",Power:"D",Knowledge:"A"};
  profiles["harbinger_of_annihilation"].statInvestmentPriority = ["Magic","Mana","Knowledge","Body","Power"];
  profiles["lifebound_sovereign"].statRanks = {Magic:"S",Mana:"S",Body:"A",Power:"D",Knowledge:"S"};
  profiles["lifebound_sovereign"].statInvestmentPriority = ["Magic","Mana","Body","Knowledge","Power"];
  profiles["divine_oracle"].statRanks = {Magic:"S",Mana:"S",Body:"C",Power:"D",Knowledge:"S"};
  profiles["divine_oracle"].statInvestmentPriority = ["Knowledge","Magic","Mana","Body","Power"];
  profiles["sanctuary_paragon"].statRanks = {Magic:"S",Mana:"A",Body:"S",Power:"D",Knowledge:"S"};
  profiles["sanctuary_paragon"].statInvestmentPriority = ["Magic","Body","Knowledge","Mana","Power"];
  profiles["thread_sovereign"].statRanks = {Magic:"S",Mana:"S",Body:"C",Power:"D",Knowledge:"S"};
  profiles["thread_sovereign"].statInvestmentPriority = ["Knowledge","Magic","Mana","Body","Power"];
  profiles["battlefield_cantor"].statRanks = {Magic:"A",Mana:"S",Body:"B",Power:"A",Knowledge:"S"};
  profiles["battlefield_cantor"].statInvestmentPriority = ["Mana","Knowledge","Power","Body","Magic"];
  profiles["the_oppressor"].statRanks = {Magic:"S",Mana:"S",Body:"D",Power:"D",Knowledge:"S"};
  profiles["the_oppressor"].statInvestmentPriority = ["Magic","Mana","Knowledge","Body","Power"];
  profiles["seal_knight_of_the_throne"].statRanks = {Magic:"S",Mana:"S",Body:"S",Power:"S",Knowledge:"S"};
  profiles["seal_knight_of_the_throne"].statInvestmentPriority = ["Body","Power","Magic","Mana","Knowledge"];
  profiles["sword_god"].statRanks = {Magic:"S",Mana:"S",Body:"S",Power:"S",Knowledge:"S"};
  profiles["sword_god"].statInvestmentPriority = ["Power","Body","Magic","Mana","Knowledge"];
  profiles["menace"].statRanks = {Magic:"S",Mana:"S",Body:"S",Power:"S",Knowledge:"S"};
  profiles["menace"].statInvestmentPriority = ["Body","Power","Knowledge","Magic","Mana"];
  profiles["shadow_monarch"].statRanks = {Magic:"S",Mana:"S",Body:"S",Power:"S",Knowledge:"S"};
  profiles["shadow_monarch"].statInvestmentPriority = ["Mana","Magic","Knowledge","Power","Body"];
  profiles["divine_sacred_beast"].statRanks = {Magic:"S",Mana:"S",Body:"S",Power:"S",Knowledge:"S"};
  profiles["divine_sacred_beast"].statInvestmentPriority = ["Mana","Magic","Body","Knowledge","Power"];
  profiles["tang_sect"].statRanks = {Magic:"S",Mana:"S",Body:"S",Power:"S",Knowledge:"S"};
  profiles["tang_sect"].statInvestmentPriority = ["Magic","Mana","Knowledge","Body","Power"];
  profiles["arbiter_of_the_covenant"].statRanks = {Magic:"S",Mana:"S",Body:"S",Power:"S",Knowledge:"S"};
  profiles["arbiter_of_the_covenant"].statInvestmentPriority = ["Knowledge","Magic","Mana","Body","Power"];
  Object.assign(profiles["black_swordsman"],{className:"Black Swordsman",category:"Physical Fighter",focus:"greatsword specialist; heavy cleaves, armor breaks and punishing close-range pressure",prohibited:"No healing, spellcasting or ranged weapon kit",ultimate:"Black Blade Cataclysm: a devastating greatsword assault with existing Rended and Stunned effects",personality:"brave / proud / protective / relentless"});
  Object.assign(profiles["dragon_bastion"],{className:"Dragon Bastion",category:"Tank",focus:"dragon-scale frontline defender; shield pressure, interception and heavy counters",prohibited:"No healing or ranged caster kit",ultimate:"Citadel of Scales: a powerful defensive ultimate that fortifies allies and punishes attackers",personality:"proud / steadfast / protective"});
  Object.assign(profiles["valkyrie_marshal"],{className:"Valkyrie Marshal",category:"Tank",focus:"mobile guardian; spear-and-shield interception, rescue and rallying charges",prohibited:"No healer spell pool or assassin kit",ultimate:"Wings of the Battlefield: a party-protection and rallying assault",personality:"brave / loyal / compassionate"});
  Object.assign(profiles["titan_warden"],{className:"Titan Warden",category:"Tank",focus:"heavy restraint defender; anchors the frontline and punishes enemies that approach",prohibited:"No healing or mage artillery",ultimate:"Titan's Bulwark: an overwhelming guard and counterattack",personality:"calm / stubborn / disciplined"});
  Object.assign(profiles["mirror_fortress"],{className:"Mirror Fortress",category:"Tank",focus:"reflective shield specialist; wards, intercepts and precise defensive counters",prohibited:"No healing or dedicated offensive mage skills",ultimate:"Hall of Reflections: a party-wide defensive shield and counter",personality:"cautious / calculating / patient"});
  Object.assign(profiles["sacred_oath_sovereign"],{className:"Sacred Oath Sovereign",category:"Tank",focus:"vow-bound protector; shield discipline, ally protection and radiant challenge",prohibited:"No generic mage artillery or assassin techniques",ultimate:"Oath of the Last Guardian: protect allies and punish attackers",personality:"loyal / honourable / protective"});
  Object.assign(profiles["oni_breaker"],{className:"Oni Breaker",category:"Physical Fighter",focus:"brutal unarmed fighter; bone-rattling strikes, stuns and guard-crushing combinations",prohibited:"No spellcasting, ranged weapons or healing",ultimate:"Demon King's Fist: an overwhelming physical combination",personality:"bloodthirsty / bold / competitive"});
  Object.assign(profiles["crimson_flash"],{className:"Crimson Flash",category:"Physical Fighter",focus:"high-speed swordsman; fast cuts, precise counters and relentless pursuit",prohibited:"No healing or dedicated ranged weapon kit",ultimate:"Crimson Flash: Final Light: a rapid sequence of high-damage sword strikes",personality:"graceful / proud / aggressive"});
  Object.assign(profiles["dragonheart_lancer"],{className:"Dragonheart Lancer",category:"Physical Fighter",focus:"dragon-themed spear specialist; charges, piercing thrusts and reach control",prohibited:"No healing or spellcasting",ultimate:"Dragonheart Cataclysm: a devastating piercing charge",personality:"brave / disciplined / direct"});
  Object.assign(profiles["eclipse_reaver"],{className:"Eclipse Reaver",category:"Physical Fighter",focus:"dual-blade duelist; feints, crosscuts and evasive finishing attacks",prohibited:"No healing or generic spellcasting",ultimate:"Eclipse Reaver's End: a powerful sequence of close-range cuts",personality:"cunning / proud / ruthless"});
  Object.assign(profiles["phantom_gunslinger"],{className:"Phantom Gunslinger",category:"Ranged Fighter",focus:"pistol specialist; quickdraws, ricochets, trick shots and mobile firing",prohibited:"No healing or melee brawler rotation",ultimate:"Ghosts in the Crossfire: a multi-target pistol barrage",personality:"cool / confident / opportunistic"});
  Object.assign(profiles["dragonbane_ballistician"],{className:"Dragonbane Ballistician",category:"Ranged Fighter",focus:"heavy crossbow specialist; penetration, pinning and disciplined reloads",prohibited:"No melee brawler kit or healing",ultimate:"The Dragonbane Volley: a penetrating crossbow barrage",personality:"patient / disciplined / resolute"});
  Object.assign(profiles["mirage_sharpshooter"],{className:"Mirage Sharpshooter",category:"Ranged Fighter",focus:"deceptive marksman; false firing angles, precision shots and target misdirection",prohibited:"No melee weapon rotation or healing",ultimate:"Mirage of a Thousand Shots: a precision volley against marked targets",personality:"cunning / graceful / elusive"});
  Object.assign(profiles["skyfall_archer"],{className:"Skyfall Archer",category:"Ranged Fighter",focus:"mobile archer; aerial volleys, piercing shots and long-range pressure",prohibited:"No melee brawler skills or healing",ultimate:"Heavenfall Rain: a devastating multi-target arrow storm",personality:"bold / energetic / independent"});
  Object.assign(profiles["starshot_sniper"],{className:"Starshot Sniper",category:"Ranged Fighter",focus:"extreme-range marksman; patient aim, weakpoint shots and decisive single-target damage",prohibited:"No melee weapon kit or healing",ultimate:"One Star, One Target: an exceptionally powerful precision shot",personality:"patient / observant / calculating"});
  Object.assign(profiles["prism_arcanist"],{className:"Prism Arcanist",category:"Mage",focus:"refraction spellcaster; varied magical damage, wards and existing status effects",prohibited:"No physical weapon attacks or healing",ultimate:"Spectrum Cataclysm: a powerful convergent magical blast",personality:"curious / intelligent / composed"});
  Object.assign(profiles["starcaller"],{className:"Starcaller",category:"Mage",focus:"celestial spellcaster; starbursts, comet strikes and meteor-like area damage",prohibited:"No physical weapon attacks or healing",ultimate:"Meteor Sovereignty: a devastating celestial bombardment",personality:"ambitious / proud / visionary"});
  Object.assign(profiles["mirror_dimension_mage"],{className:"Mirror Dimension Mage",category:"Mage",focus:"refraction mage; reflected bolts, magical wards and disorienting spells",prohibited:"No physical weapon attacks or healing",ultimate:"The Shattered Reflection: a powerful reflected magical assault",personality:"cunning / patient / analytical"});
  Object.assign(profiles["abyssal_tidecaller"],{className:"Abyssal Tidecaller",category:"Mage",focus:"water-pressure caster; crushing currents, undertow attacks and slowing effects",prohibited:"No physical weapon attacks or healing",ultimate:"Abyssal Tide: a crushing wave of magical water damage",personality:"calm / persistent / adaptable"});
  Object.assign(profiles["soulflame_magus"],{className:"Soulflame Magus",category:"Mage",focus:"dark-flame caster; burning damage, curses and soul-themed magical attacks",prohibited:"No physical weapon attacks or healing",ultimate:"Black Soulfire: a powerful dark-fire barrage",personality:"intense / proud / ruthless"});
  Object.assign(profiles["phoenix_chirurgeon"],{className:"Phoenix Chirurgeon",category:"Healer",focus:"expert healer; surgical recovery, severe injury treatment and restorative fire-themed magic",prohibited:"No resurrection of dead characters, physical damage rotation or mage artillery",ultimate:"Phoenix's Mercy: restore critical allies and cleanse severe injuries",personality:"compassionate / decisive / brave"});
  Object.assign(profiles["dawn_seraph"],{className:"Dawn Seraph",category:"Healer",focus:"sacred healer; party restoration, purification and protective blessings",prohibited:"No resurrection of dead characters or offensive weapon kit",ultimate:"Dawn of Renewal: restore and cleanse the allied line",personality:"kind / loyal / hopeful"});
  Object.assign(profiles["worldtree_keeper"],{className:"Worldtree Keeper",category:"Healer",focus:"nature healer; regeneration, restorative roots and antidotes",prohibited:"No resurrection of dead characters or destructive spell artillery",ultimate:"Worldtree Sanctuary: sustained healing and protection for allies",personality:"patient / nurturing / protective"});
  Object.assign(profiles["chrono_medic"],{className:"Chrono Medic",category:"Healer",focus:"high-level battlefield medic; trauma treatment, injury repair and rapid triage",prohibited:"No time manipulation, resurrection of dead characters or offensive spells",ultimate:"Grand Triage: restore critical allies and treat severe injuries",personality:"calm / intelligent / dutiful"});
  Object.assign(profiles["soul_shepherd"],{className:"Soul Shepherd",category:"Healer",focus:"spiritual healer; downed recovery, soul-affliction cleansing and protective wards",prohibited:"No resurrection of dead characters or necromantic attacks",ultimate:"Choir of the Living: restore downed allies and cleanse spiritual afflictions",personality:"gentle / wise / loyal"});
  Object.assign(profiles["seal_scribe"],{className:"Seal Scribe",category:"Support",focus:"seal-based debuffer; silences, roots and suppresses enemies with existing effects",prohibited:"No healer role or physical damage rotation",ultimate:"Hundredfold Seal: apply powerful existing control effects to hostiles",personality:"methodical / serious / observant"});
  Object.assign(profiles["banner_marshal"],{className:"Banner Marshal",category:"Support",focus:"battlefield commander; party buffs, rallying calls and target marking",prohibited:"No healer specialization or personal damage rotation",ultimate:"Banner of the Last Advance: strengthen and rally the allied formation",personality:"confident / loyal / inspiring"});
  Object.assign(profiles["resonance_conductor"],{className:"Resonance Conductor",category:"Support",focus:"support specialist; coordinated buffs, dissonant debuffs and party-wide tempo",prohibited:"No dedicated healing or weapon damage rotation",ultimate:"Symphony of Strength: empower allies and weaken hostiles",personality:"charismatic / composed / collaborative"});
  Object.assign(profiles["dreamweaver"],{className:"Dreamweaver",category:"Support",focus:"illusion controller; Blinded, Disoriented and misdirection through existing status effects",prohibited:"No healing or direct weapon damage focus",ultimate:"Nightmare Procession: inflict widespread existing control effects",personality:"cunning / curious / subtle"});
  Object.assign(profiles["hex_marshal"],{className:"Hex Marshal",category:"Support",focus:"curse specialist; linked weaknesses, suppression and persistent debuffs",prohibited:"No healing or physical weapon rotation",ultimate:"Hex of the Forsaken: afflict hostile targets with powerful existing curses",personality:"calculating / proud / severe"});
  Object.assign(profiles["atlas_colossus"],{className:"Atlas Colossus",category:"Tank",focus:"massive defensive champion; powerful blocks, interception and retaliatory impact",prohibited:"No healing or ranged mage kit",ultimate:"Atlas's Burden: absorb pressure and protect the party",personality:"unshakable / protective / proud"});
  Object.assign(profiles["heaven_s_bastion"],{className:"Heaven's Bastion",category:"Tank",focus:"divine shield guardian; party-wide magical shields, protection and defensive counters",prohibited:"No healer spell pool or assassin kit",ultimate:"Sanctuary of Ten Thousand: a powerful one-turn party-wide magical shield",personality:"serene / loyal / selfless"});
  Object.assign(profiles["crown_bastion"],{className:"Crown Bastion",category:"Tank",focus:"royal shield defender; command presence, group protection and punishing counters",prohibited:"No healing or offensive mage artillery",ultimate:"Crown of the Last Wall: protect allies and strike back against attackers",personality:"commanding / protective / disciplined"});
  Object.assign(profiles["sword_saint_ascendant"],{className:"Sword Saint Ascendant",category:"Physical Fighter",focus:"master swordsman; flawless measure, counters and high-precision cuts",prohibited:"No healing or unrelated spellcasting",ultimate:"Sword Saint's Arc: a decisive sequence of sword techniques",personality:"calm / proud / perfectionist"});
  Object.assign(profiles["ashura_fist"],{className:"Ashura Fist",category:"Physical Fighter",focus:"relentless martial artist; rapid combinations, pressure points and heavy impact",prohibited:"No ordinary weapon or healing skills",ultimate:"Six-Armed Ruin: an overwhelming series of unarmed strikes",personality:"fierce / courageous / relentless"});
  Object.assign(profiles["barren_fang"],{className:"Barren Fang",category:"Physical Fighter",focus:"dual longsword disruptor; physical strikes stun, disrupt magical spells and silence skills/spells",prohibited:"No healing, spellcasting or ranged weapon kit",ultimate:"Twin Fang Tempest: a rapid dual-sword assault with existing interrupt and silence effects",personality:"cold / disciplined / relentless"});
  Object.assign(profiles["deadeye_sovereign"],{className:"Deadeye Sovereign",category:"Ranged Fighter",focus:"precision marksman; weakpoint targeting, accurate shots and decisive single-target damage",prohibited:"No melee brawler kit or healing",ultimate:"The Certain Shot: a devastating long-range execution shot",personality:"quiet / patient / exacting"});
  Object.assign(profiles["horizon_breaker"],{className:"Horizon Breaker",category:"Ranged Fighter",focus:"long-range projectile specialist; penetrating shots and broad firing lanes",prohibited:"No melee brawler kit or healing",ultimate:"Beyond the Horizon: a powerful line-piercing shot",personality:"proud / calm / determined"});
  Object.assign(profiles["astral_artillerist"],{className:"Astral Artillerist",category:"Ranged Fighter",focus:"heavy ranged attacker; ordinary AoE barrages and multi-turn projectile damage",prohibited:"No summon systems, custom resources or melee brawler kit",ultimate:"Celestial Barrage: a large-area multi-projectile attack",personality:"bold / calculating / relentless"});
  Object.assign(profiles["singularity_sovereign"],{className:"Singularity Sovereign",category:"Mage",focus:"Gojo-inspired mage; Red, Blue and Hollow Purple deal distinct magical damage with existing effects; Limitless grants timed invulnerability and stuns",prohibited:"No physical weapon damage or healing",ultimate:"Limitless: four turns of invulnerability and a three-turn stun against visible enemies",personality:"confident / playful / brilliant"});
  Object.assign(profiles["eclipse_archmage"],{className:"Eclipse Archmage",category:"Mage",focus:"light-and-dark spell specialist; varied magical damage, existing debuffs and powerful AoE",prohibited:"No physical weapon damage or healing",ultimate:"Eclipse of Creation: a powerful light-and-dark magical blast",personality:"scholarly / composed / ambitious"});
  Object.assign(profiles["harbinger_of_annihilation"],{className:"Harbinger of Annihilation",category:"Mage",focus:"darkness annihilation caster; drains enemy Mana/Stamina, damages body parts and armor durability through existing systems",prohibited:"No physical weapon damage or healing",ultimate:"Total Annihilation: a high-cost dark magical assault that damages resources and equipment",personality:"ruthless / solemn / relentless"});
  Object.assign(profiles["lifebound_sovereign"],{className:"Lifebound Sovereign",category:"Healer",focus:"high-output healer; vitality restoration, ally protection and recovery from severe injuries",prohibited:"No resurrection of dead characters or offensive weapon kit",ultimate:"Tapestry of Life: restore the allied party and protect its members",personality:"protective / patient / devoted"});
  Object.assign(profiles["divine_oracle"],{className:"Divine Oracle",category:"Healer",focus:"sacred healer; anticipates threats through ordinary AI targeting, restores and protects allies",prohibited:"No resurrection of dead characters or offensive weapon kit",ultimate:"Heaven's Mercy: party-wide restoration and protection",personality:"wise / attentive / cautious"});
  Object.assign(profiles["sanctuary_paragon"],{className:"Sanctuary Paragon",category:"Healer",focus:"defensive healer; restoration, cleansing and one-turn magical shields",prohibited:"No resurrection of dead characters or offensive weapon kit",ultimate:"Sanctuary Absolute: restore and shield the allied party",personality:"calm / compassionate / steadfast"});
  Object.assign(profiles["thread_sovereign"],{className:"Thread Sovereign",category:"Support",focus:"high-order control specialist; roots, marks, silences and weakens with existing statuses",prohibited:"No healing or physical weapon rotation",ultimate:"Threads of Eternity: widespread hostile control and debuffs",personality:"calculating / patient / subtle"});
  Object.assign(profiles["battlefield_cantor"],{className:"Battlefield Cantor",category:"Support",focus:"battle support; rallying buffs, morale and existing hostile debuffs",prohibited:"No healing specialization or personal weapon damage rotation",ultimate:"Drumbeat of the End: rally and empower the allied formation",personality:"inspiring / loyal / decisive"});
  Object.assign(profiles["the_oppressor"],{className:"The Oppressor",category:"Support",focus:"extreme suppressor; silences, suppresses and weakens hostile skills and spells",prohibited:"No healing or physical weapon rotation",ultimate:"Silence of the Battlefield: suppress hostile abilities across the enemy line",personality:"domineering / calculating / merciless"});
  Object.assign(profiles["seal_knight_of_the_throne"],{className:"Seal Knight of the Throne",category:"Tank",focus:"divine throne guardian; party leadership, taunts, defence and five distinct Divine Thrones",prohibited:"No generic mage artillery or assassin techniques",ultimate:"Throne of Eternity and Creation: revive allies and unleash Eternal Stars",personality:"commanding / protective / fearless"});
  Object.assign(profiles["sword_god"],{className:"Sword God",category:"Physical Fighter",focus:"supreme dual-longsword fighter; consecutive hits build damage, with sword aura techniques and a decisive Cleave",prohibited:"No healing or unrelated spellcasting",ultimate:"Cleave of the Sword God: a high-cost guaranteed one-target execution",personality:"proud / relentless / disciplined"});
  Object.assign(profiles["menace"],{className:"Menace",category:"Ranged Fighter",focus:"agile pistol-and-hatchet flanker; dodge/parry, pistol attacks and stamina-only skills",prohibited:"No magic, mana costs or healing spells",ultimate:"World of the Last Shot: a decisive ranged barrage",personality:"cunning / daring / adaptable"});
  Object.assign(profiles["shadow_monarch"],{className:"Shadow Monarch",category:"Mage",focus:"dark dagger-fighting summoner; extracts defeated eligible creatures as Shadows and commands an active/unsummoned pool",prohibited:"No light-element healing or conventional staff artillery",ultimate:"Army of Shadows: summon the unsummoned eligible Shadow cohort",personality:"commanding / calculating / relentless"});
  Object.assign(profiles["divine_sacred_beast"],{className:"Divine Sacred Beast",category:"Healer",focus:"divine wolf healer; natural paw attacks, high resistance, restorative magic, one-turn shields and SSR resurrection",prohibited:"No weapon-based wolf attacks or non-SSR style limitations",ultimate:"Resurrection of the Faithful: resurrect all allies",personality:"protective / serene / loyal"});
  Object.assign(profiles["tang_sect"],{className:"Tang Sect",category:"Support",focus:"plant/web control and poison specialist; War Hammer techniques, scaling control and one free revival",prohibited:"No stronger-enemy full-skill unlock; no non-SSR-style general weapon magic",ultimate:"Frozen Time: stun all visible enemies",personality:"patient / cunning / strategic"});
  Object.assign(profiles["arbiter_of_the_covenant"],{className:"Arbiter of the Covenant",category:"Support",focus:"restriction specialist; imposes costly conditions on allies or crippling restrictions on enemies in exchange for powerful benefits",prohibited:"No standalone unrestricted buffs; every covenant pairs benefit with a meaningful restriction",ultimate:"Domain Expansion - Certain Verdict: guarantee allied attacks hit while preserving ordinary block/armor",personality:"authoritative / calculating / uncompromising"});


  // STORY_ONLY_CLASS_THE_WEAKEST_HUNTER_20261229
  // Intentionally underpowered F-rank assassin. Runtime-only so ordinary
  // Adventurer generation and generic class rolls cannot select this class.
  const weakestHunterProfile = {
    className:"The Weakest Hunter",category:"Physical Fighter",
    focus:"untrained dagger assassin; favors stealth, ambushes and backstabs but uses weak, hesitant strikes",
    prohibited:"No healing, spell artillery, heavy weapons, or advanced combat techniques",
    ultimate:"Desperate Backstab: a clumsy close-range dagger attempt with modest damage",
    personality:"cautious / nervous / opportunistic / evasive",
    archetype:"assassin",
    statRanks:{Magic:"F",Mana:"F",Body:"F",Power:"F",Knowledge:"F"},
    statInvestmentPriority:["Power","Body","Knowledge","Mana","Magic"],
    weaponTypes:["Dagger"],dualWieldWeaponTypes:["Dagger","Dagger"],
    activeSkillTypes:["physical","physical","physical","physical","physical","physical","physical","physical","physical","physical"],
    activeSkillNames:[
      "Unsteady Dagger Jab","Desperate Backstab","Poorly Timed Ambush","Shallow Side Cut","Hesitant Twin Stab",
      "Clumsy Opening Strike","Panic Retreat Cut","Untrained Kidney Thrust","Last-Ditch Dagger Rush","Backstab from Cover"
    ],
    passiveSkillNames:[
      "Uncertain Grip","Nervous Footwork","Basic Concealment","Poorly Learned Anatomy","Hesitant Approach",
      "Unsteady Balance","Faint Presence","Survival Instinct","Inconsistent Aim","Untrained Opportunist"
    ],
    ultimateSkillNames:[
      "Desperate Backstab","A Hunter's Last Chance","Unsteady Twin Strike","Panic-Fueled Ambush","The Weakest's Gamble"
    ],
    activeSkillOverrides:[
      {damageMultiplier:0.46,accuracy:58,range:1},
      {damageMultiplier:0.50,accuracy:62,range:1},
      {damageMultiplier:0.42,accuracy:55,range:1},
      {damageMultiplier:0.48,accuracy:60,range:1},
      {damageMultiplier:0.52,accuracy:58,range:1},
      {damageMultiplier:0.44,accuracy:56,range:1},
      {damageMultiplier:0.40,accuracy:54,range:1},
      {damageMultiplier:0.50,accuracy:61,range:1},
      {damageMultiplier:0.54,accuracy:60,range:1},
      {damageMultiplier:0.58,accuracy:64,range:1}
    ],
    skillPreferences:{physical:55,control:12,support:4,spell:0,ranged:5},
    personalityType:"cautious",
    ai:["flank",34,92,38,24,90,95,8,12,18,28,62],
    prefs:{physical:55,control:12,support:4,spell:0,ranged:5}
  };
  profiles["the_weakest_hunter"] = weakestHunterProfile;

  // APPROVED_S_RANK_EXTENSION_20261229
  // Additive, data-driven S-rank class identities. All skills use the existing
  // standard skill/ultimate resolver, existing resources and registered statuses.
  const approvedSRankClasses = [
    {
      id:"titan_bastion",name:"Titan Bastion",category:"Tank",rank:"S",archetype:"bastion",
      focus:"colossal frontline bulwark inspired by giant-scale defenders; anchors the line, intercepts pressure, braces allies and answers assaults with heavy shield counters",
      prohibited:"No healing, time manipulation, resurrection, or mage artillery; defence and physical retaliation only",
      ultimate:"Atlas of the Last Wall: fortify the allied line, draw hostile pressure and punish attackers with a massive defensive counter",
      personality:"stoic / protective / immovable / patient",weaponTypes:["War Hammer","Sword and Shield","Great Axe"],
      stats:{Magic:"C",Mana:"B",Body:"S",Power:"S",Knowledge:"A"},priority:["Body","Power","Knowledge","Mana","Magic"],
      archetype:"bastion",types:["physical","physical","control","physical","physical","physical","support","physical","support","physical"],
      active:["Continental Brace","Colossus Challenge","Faultline Shield-Rim","Mountain-Square Counter","Worldweight Intercept","Titan's Heel Turn","Last-Rampart Reprisal","Unbroken Wall","Bastion's Resolve","Atlas Advance"],
      passive:["Continental Stance","Weight-Bearing Frame","Rampart Timing","Pressure Reading","Shield-Root Discipline","Unmoved Guard","Colossus Endurance","Frontline Awareness","Retaliation Measure","Atlas Resolve"],
      ultimateNames:["Atlas of the Last Wall","The Unmoved Continent","Colossus Reprisal","The Titan's Shelter","Weight of the Standing World"],
      scopes:"AAHHA",effects:["fortified","taunted","stunned","rended","weakened","slowed","fortified","rended","encouraged","rended"],
      personalityType:"brave",ai:["front",78,70,74,92,20,24,72,96,62,82,72],
      prefs:{physical:94,control:82,support:90,spell:12,ranged:10}
    },
    {
      id:"beskar_duelguard",name:"Beskar Duelguard",category:"Tank",rank:"S",archetype:"interceptor",
      focus:"precision-armored guardian inspired by beskar-clad protectors; measured parries, weapon catches, close escort and exact counterstrikes",
      prohibited:"No healing, offensive spellcasting, time manipulation or resurrection",
      ultimate:"Beskar's Unbroken Answer: protect a chosen ally through disciplined interception and a decisive counter",
      personality:"disciplined / watchful / loyal / understated",weaponTypes:["Sword and Shield","Long Sword","Spear"],
      stats:{Magic:"D",Mana:"C",Body:"A",Power:"S",Knowledge:"S"},priority:["Knowledge","Power","Body","Mana","Magic"],
      archetype:"interceptor",types:["physical","support","physical","control","physical","physical","control","physical","support","physical"],
      active:["Beskar Edge Check","Escorter's Guard","Vambrace Riposte","Whistling Feint","Steel-Line Intercept","Armored Crosscut","Countermand Step","Wrist-Lock Reversal","The Protected Charge","Measured Finisher"],
      passive:["Beskar Guard Angle","Parry Calibration","Threat-Path Reading","Escort Distance","Impact Distribution","Counter Timing","Armor Endurance","Quiet Vigil","Ally-First Instinct","Unbroken Discipline"],
      ultimateNames:["Beskar's Unbroken Answer","The Armored Promise","Perfect Counterguard","No Strike Reaches Them","Last Mandalorian Stand"],
      scopes:"AAHHA",effects:["rended","fortified","weakened","disoriented","fortified","rended","stunned","weakened","rallied","rended"],
      personalityType:"loyal",ai:["front",62,88,92,88,18,26,65,100,42,94,78],
      prefs:{physical:88,control:78,support:96,spell:10,ranged:15}
    },
    {
      id:"dragon_guard",name:"Dragon Guard",category:"Tank",rank:"S",archetype:"oath",
      focus:"dragon-themed guardian who pairs scale-hard defence with spear reach, interception and forceful challenges; fiery imagery is expressed through existing Burning effects only",
      prohibited:"No healer role, summoning, time manipulation or resurrection",
      ultimate:"Wyrm King's Aegis: rally and fortify allies while a commanding counterattack punishes the hostile line",
      personality:"proud / courageous / protective / direct",weaponTypes:["Spear","Sword and Shield","Long Sword"],
      stats:{Magic:"B",Mana:"B",Body:"S",Power:"S",Knowledge:"A"},priority:["Body","Power","Magic","Knowledge","Mana"],
      archetype:"oath",types:["physical","physical","support","control","physical","physical","physical","support","support","physical"],
      active:["Scale-Breaker Thrust","Wyrmguard Stance","Dragon's Breath Rally","Drake-Tail Sweep","Flameward Intercept","Royal Spearfall","Clawline Counter","Scales of the Vanguard","Wyrm King's Challenge","Heaven-Piercing Reprisal"],
      passive:["Dragonhide Conditioning","Spear-Line Mastery","Wyrm Threat Sense","Scale-Guard Timing","Proud Frontline","Flameproof Resolve","Intercepting Reach","Commanding Presence","Measured Ferocity","Guardian's Oath"],
      ultimateNames:["Wyrm King's Aegis","Dragonwall Advance","Sovereign Spearfall","Scales Against the Storm","Last Wyrm's Challenge"],
      scopes:"AAHHA",effects:["rended","fortified","rallied","rooted","stunned","rended","weakened","fortified","encouraged","rended"],
      personalityType:"brave",ai:["front",82,58,72,88,12,26,86,94,78,84,80],
      prefs:{physical:94,control:74,support:84,spell:25,ranged:30}
    },
    {
      id:"spartan_centurion",name:"Spartan Centurion",category:"Tank",rank:"S",archetype:"infantry",
      focus:"formation captain inspired by elite sci-fi infantry; shield-and-spear coordination, disciplined interception and tactical line control",
      prohibited:"No healing, mage artillery, time manipulation or resurrection",
      ultimate:"Centurion's Final Formation: rally the allied line, fortify its defenders and break an advancing hostile formation",
      personality:"disciplined / decisive / dutiful / analytical",weaponTypes:["Sword and Shield","Spear","War Hammer"],
      stats:{Magic:"D",Mana:"D",Body:"A",Power:"S",Knowledge:"S"},priority:["Knowledge","Power","Body","Mana","Magic"],
      archetype:"infantry",types:["support","physical","physical","physical","control","physical","support","physical","support","physical"],
      active:["Centurion's Signal","Shieldline Advance","Spearpoint Rotation","Lockstep Countermarch","Formation Breaker","Shield-Rim Punisher","Rally the Third Rank","Line-Holder's Cut","Centurion's Guard","Commander's Thrust"],
      passive:["Squadline Awareness","Centurion's Bearing","Shield Spacing","Spear Rotation Drill","Threat Assignment","Rank Integrity","Disciplined Advance","Ally Interposition","Battlefield Read","Last-Rank Resolve"],
      ultimateNames:["Centurion's Final Formation","The Unbroken Cohort","Shieldwall Countermarch","Spear of the Last Rank","Command of the Iron Line"],
      scopes:"AAHHA",effects:["rallied","fortified","rended","rooted","weakened","stunned","encouraged","fortified","rallied","rended"],
      personalityType:"disciplined",ai:["front",72,76,100,96,12,18,92,92,45,100,96],
      prefs:{physical:86,control:82,support:96,spell:8,ranged:24}
    },
    {
      id:"oni_ironwall",name:"Oni Ironwall",category:"Tank",rank:"S",archetype:"momentum",
      focus:"folkloric oni defender built around immense resilience, brutal guard breaks, heavy weapon counters and intimidating challenges",
      prohibited:"No healing, spell artillery, time manipulation or resurrection",
      ultimate:"Iron Oni's Rampart: withstand a concentrated assault, stun approaching enemies and answer with a crushing impact",
      personality:"stubborn / intimidating / honourable / protective",weaponTypes:["War Hammer","Great Axe","Mace"],
      stats:{Magic:"D",Mana:"C",Body:"S",Power:"S",Knowledge:"B"},priority:["Body","Power","Knowledge","Mana","Magic"],
      archetype:"momentum",types:["physical","physical","control","physical","physical","physical","support","physical","support","physical"],
      active:["Oni's Iron Stance","Demon-Yoke Smash","Gate-Cracking Blow","Ironwall Shoulder","Mountain-Cleaver","Crushing Pursuit","Unflinching Roar","Anvil Counter","Oni's Challenge","Last Ironfall"],
      passive:["Iron Oni Hide","Impact Conditioning","Intimidating Presence","Heavy-Weapon Grip","Stagger Resistance","Pain-Enduring Frame","Guard-Crush Instinct","Unyielding Footwork","Frontline Appetite","Ironwall Resolve"],
      ultimateNames:["Iron Oni's Rampart","Demon Gatefall","Mountain-Breaking Answer","Unmovable Ogre","Last Ironfall"],
      scopes:"AAHHA",effects:["fortified","rended","stunned","weakened","rended","slowed","fortified","fortified","encouraged","rended"],
      personalityType:"stubborn",ai:["front",92,42,54,76,8,18,88,90,94,66,82],
      prefs:{physical:98,control:82,support:66,spell:5,ranged:5}
    },
    {
      id:"demon_breath_swordsman",name:"Demon-Breath Swordsman",category:"Physical Fighter",rank:"S",archetype:"blade",
      focus:"fast katana specialist inspired by elemental sword-form anime; uses precise cuts, rhythmic combinations, burning-looking effects and disciplined counters without a separate breathing resource",
      prohibited:"No healing, time manipulation, resurrection or new breathing meter",
      ultimate:"Final Sunlit Form: a fast sword sequence that rends and burns exposed hostiles through existing effects",
      personality:"focused / compassionate / courageous / relentless",weaponTypes:["Katana","Long Sword"],
      stats:{Magic:"C",Mana:"B",Body:"A",Power:"S",Knowledge:"S"},priority:["Power","Knowledge","Body","Mana","Magic"],
      archetype:"blade",types:["physical","physical","physical","physical","physical","physical","physical","physical","control","physical"],
      active:["First Ember Draw","Waterline Crescent","Thunderclap Step","Flamewheel Severance","Serpent-Coil Cut","Mist Veil Parry","Sun-Breath Crosscut","Hinokami Horizon","Demon-Slaying Feint","Final Form: Dawn Severance"],
      passive:["Breath Rhythm Discipline","Katana Edge Alignment","Form Transition Memory","Demon-Hunter Resolve","Opening Scent","Footwork Economy","Flame-Cut Precision","Parry Before Dawn","Composure Under Pressure","Final-Form Patience"],
      ultimateNames:["Final Sunlit Form","Hinokami Horizon","Thousand-Form Crosscut","Demon-Slaying Dawn","The Last Breathing Form"],
      scopes:"HHH1S",effects:["burning","bleeding","rended","burning","slowed","weakened","rended","burning","disoriented","rended"],
      personalityType:"brave",ai:["front",88,58,84,54,10,26,80,55,92,72,86],
      prefs:{physical:98,control:58,support:22,spell:5,ranged:10}
    },
    {
      id:"dragon_fist_adept",name:"Dragon Fist Adept",category:"Physical Fighter",rank:"S",archetype:"martial",
      focus:"unarmed martial prodigy inspired by high-energy martial-arts anime; chains body blows, pressure-point strikes, counters and powerful finishing combinations",
      prohibited:"No ordinary weapon preference, healing, spellcasting, time manipulation or resurrection",
      ultimate:"Dragon Ascendant Combination: a sustained unarmed sequence that stuns, weakens and rends its target",
      personality:"competitive / honourable / energetic / courageous",weaponTypes:["Martial Gauntlet"],
      stats:{Magic:"D",Mana:"D",Body:"S",Power:"S",Knowledge:"A"},priority:["Power","Body","Knowledge","Magic","Mana"],
      archetype:"martial",types:["physical","physical","physical","physical","physical","physical","control","physical","support","physical"],
      active:["Dragon's Gate Jab","Rising Meteor Fist","Five-Point Nerve Tap","Coiling Dragon Hook","Heavenward Knee","Iron Palm Reversal","Meridian Breaker","Eightfold Dragon Rush","Warrior's Breath","Azure Dragon Impact"],
      passive:["Iron Palm Conditioning","Meridian Knowledge","Combination Rhythm","Bodyline Reading","Perfect Stance","Impact Transfer","Counterflow Instinct","Unbroken Focus","Martial Adaptation","Dragon Fist Mastery"],
      ultimateNames:["Dragon Ascendant Combination","Eightfold Meteor Fist","Meridian Kingbreaker","The Unanswerable Dragon","Heaven-Shaking Palm"],
      scopes:"HHH1S",effects:["stunned","rended","weakened","rended","stunned","weakened","crippled","rended","powered_up","stunned"],
      personalityType:"brave",ai:["front",96,46,82,46,12,28,75,42,100,62,85],
      prefs:{physical:100,control:72,support:28,spell:2,ranged:2}
    },
    {
      id:"moonlit_ronin",name:"Moonlit Ronin",category:"Physical Fighter",rank:"S",archetype:"blade",
      focus:"wandering katana duelist with an understated, watchful style; specialises in measured parries, single-target precision, pursuit and decisive counter-cuts",
      prohibited:"No healing, time manipulation, resurrection or generic spellcasting",
      ultimate:"Moon Without a Master: isolate a chosen foe with a perfect counter-sequence and a final rending cut",
      personality:"quiet / honourable / observant / independent",weaponTypes:["Katana","Long Sword"],
      stats:{Magic:"D",Mana:"C",Body:"B",Power:"S",Knowledge:"S"},priority:["Knowledge","Power","Body","Mana","Magic"],
      archetype:"blade",types:["physical","physical","physical","control","physical","physical","physical","physical","support","physical"],
      active:["Draw Beneath the Moon","Falling Petal Parry","Crescent Return","Silent Measure","Moon-Shadow Thrust","Lone Road Riposte","White-Robe Cut","Waning Crescent Arc","Wanderer's Focus","No-Master Finish"],
      passive:["Moonlit Observation","Single-Edge Economy","Still-Hand Parry","Duelist's Patience","Footstep Listening","Quiet Resolve","Counter-Cut Geometry","Lone-Wolf Awareness","Wound-Reading","Ronin's Discipline"],
      ultimateNames:["Moon Without a Master","Last Crescent Draw","A Thousand Quiet Petals","Waning Moon Execution","The Empty Road Duel"],
      scopes:"HHH1S",effects:["bleeding","weakened","rended","disoriented","rended","stunned","bleeding","rended","inspired","rended"],
      personalityType:"calm",ai:["flank",74,92,96,34,52,60,72,35,58,40,74],
      prefs:{physical:98,control:56,support:28,spell:5,ranged:8}
    },
    {
      id:"titan_breaker",name:"Titan Breaker",category:"Physical Fighter",rank:"S",archetype:"heavy_weapon",
      focus:"heavy-weapon specialist inspired by giant-hunting action fiction; studies weak points, breaks armor, cripples limbs and brings down oversized opponents with committed strikes",
      prohibited:"No healing, spellcasting, time manipulation or resurrection",
      ultimate:"Colossus Fall: a focused weak-point assault that rends and stuns one large hostile",
      personality:"fearless / stubborn / analytical / protective",weaponTypes:["Great Axe","War Hammer","Great Sword"],
      stats:{Magic:"D",Mana:"D",Body:"S",Power:"S",Knowledge:"A"},priority:["Power","Body","Knowledge","Mana","Magic"],
      archetype:"heavy_weapon",types:["physical","physical","physical","control","physical","physical","physical","physical","control","physical"],
      active:["Nape-Point Hew","Armour-Splitting Windup","Tendon-Crushing Hook","Anchor Break","Colossus Kneebreaker","Wall-Cracking Cleave","Weakpoint Pursuit","Giantfall Reversal","Crippling Overhead","Final Titan Hew"],
      passive:["Anatomical Weakpoint Study","Heavy Grip Mastery","Armor Fracture Sense","Large-Target Measure","Committed Footwork","Impact Followthrough","Tendon-Line Reading","Pain-Enduring Focus","Giant-Hunter Patience","Finisher Discipline"],
      ultimateNames:["Colossus Fall","Nape of the World","Giantbreaker Cataclysm","The Last Anchor Cut","One Hew to Bring Them Down"],
      scopes:"HHHH1",effects:["rended","rended","crippled","stunned","crippled","rended","marked","stunned","crippled","rended"],
      personalityType:"brave",ai:["front",94,36,98,34,16,30,96,42,100,58,94],
      prefs:{physical:100,control:84,support:10,spell:2,ranged:2}
    },
    {
      id:"phantom_thief",name:"Phantom Thief",category:"Physical Fighter",rank:"S",archetype:"assassin",
      focus:"agile close-range infiltrator inspired by stylish phantom-thief fiction; uses feints, distraction, stealthy approaches and precise knife work without mind-control or supernatural disguise subsystems",
      prohibited:"No healing, summoning, time manipulation, resurrection or new disguise/steal systems",
      ultimate:"Calling Card Finale: expose one marked foe, blind its guard and deliver a precise finishing assault",
      personality:"clever / theatrical / daring / loyal",weaponTypes:["Dagger","Katana","Martial Gauntlet"],
      stats:{Magic:"B",Mana:"C",Body:"B",Power:"S",Knowledge:"S"},priority:["Knowledge","Power","Body","Magic","Mana"],
      archetype:"assassin",types:["physical","physical","control","physical","physical","control","physical","support","physical","physical"],
      active:["Calling Card Cut","Velvet-Room Feint","Phantom Step","Blindside Dagger","Mask of Misdirection","Red-Handed Disarm","Curtain-Call Slash","Ace Up the Sleeve","Grand Theft Opening","Final Encore"],
      passive:["Infiltrator's Patience","Calling-Card Timing","Shadowed Footwork","Audience Reading","Escape-Route Memory","False-Opening Sense","Quiet Hands","Team Setup Instinct","Risk Calculation","Phantom's Composure"],
      ultimateNames:["Calling Card Finale","The Grand Heist","Phantom's Last Encore","A Thief's Perfect Opening","Curtain Falls"],
      scopes:"HHH1S",effects:["bleeding","disoriented","blinded","rended","blinded","weakened","bleeding","hastened","marked","rended"],
      personalityType:"cunning",ai:["flank",78,86,92,78,96,94,72,64,52,94,88],
      prefs:{physical:88,control:90,support:48,spell:10,ranged:10}
    },
    {
      id:"deadeye_gunslinger",name:"Deadeye Gunslinger",category:"Ranged Fighter",rank:"S",archetype:"precision",
      focus:"precision pistol-and-rifle marksman inspired by space-western gunfighters; holds aim, marks priority targets and lands measured shots on exposed weaknesses",
      prohibited:"No healing, melee brawler rotation, time manipulation or resurrection",
      ultimate:"One Breath, One Bullet: a perfectly measured shot against a marked single target",
      personality:"quiet / confident / patient / exacting",weaponTypes:["Pistol","Rifle"],
      stats:{Magic:"D",Mana:"D",Body:"B",Power:"S",Knowledge:"S"},priority:["Knowledge","Power","Body","Mana","Magic"],
      archetype:"precision",types:["ranged","ranged","ranged","ranged","ranged","ranged","ranged","ranged","control","ranged"],
      active:["Quickdraw Mark","Dead-Still Sight","Ricochet Needle","Center-Mass Break","Long-Horizon Round","Caliber Feint","Second-Shot Correction","Crosswind Execution","Suppressive Pin","One Breath Release"],
      passive:["Sight Picture Discipline","Trigger Control","Range Estimation","Recoil Recovery","Weakpoint Memory","Calm Under Fire","Ammunition Economy","Target Prioritisation","Steady Breathing","Deadeye Patience"],
      ultimateNames:["One Breath, One Bullet","The Certain Draw","Deadeye's Last Word","Seven Steps to Silence","Perfect Sightline"],
      scopes:"HHHH1",effects:["marked","rended","rended","weakened","marked","disoriented","rended","marked","slowed","rended"],
      personalityType:"calm",ai:["rear",68,92,100,38,20,18,58,30,34,88,92],
      prefs:{ranged:100,control:48,support:12,physical:4,spell:2}
    },
    {
      id:"spirit_bow_sniper",name:"Spirit Bow Sniper",category:"Ranged Fighter",rank:"S",archetype:"precision",
      focus:"long-range bow specialist inspired by spirit-archer action anime; tracks a single quarry, reads firing lanes and uses ordinary arrows and existing Marked/Rended effects",
      prohibited:"No spirit meter, summoned arrows, healing, time manipulation or resurrection",
      ultimate:"Spirit Arrow: Silent Horizon: a single marked-target shot with exceptional precision",
      personality:"serene / observant / disciplined / compassionate",weaponTypes:["Great Bow","Recurve Bow"],
      stats:{Magic:"B",Mana:"C",Body:"A",Power:"S",Knowledge:"S"},priority:["Knowledge","Power","Body","Mana","Magic"],
      archetype:"precision",types:["ranged","ranged","ranged","ranged","ranged","ranged","ranged","ranged","control","ranged"],
      active:["Spirit-Line Nock","Horizon-Seeking Arrow","Quiet Meridian Shot","Piercing Spirit Arc","Marked Quarry Release","Wind-Thread Aim","Stillwater Draw","Seven-Point Volley","Pinned Wing Shot","Last Horizon Arrow"],
      passive:["Spirit Archer's Focus","String-Tension Memory","Long-Range Patience","Wind Reading","Arrow-Line Geometry","Target Rhythm Study","Quiet Draw","Weakpoint Recognition","Breath Economy","Horizon Discipline"],
      ultimateNames:["Spirit Arrow: Silent Horizon","One Arrow Beyond Sight","The Sevenfold Spirit Volley","Marked Soul's Final Flight","The Still Sky Shot"],
      scopes:"HHHH1",effects:["marked","rended","slowed","rended","marked","weakened","marked","rended","crippled","rended"],
      personalityType:"calm",ai:["rear",70,94,100,44,14,18,58,34,28,84,90],
      prefs:{ranged:100,control:58,support:8,physical:3,spell:4}
    },
    {
      id:"quickdraw_outlaw",name:"Quickdraw Outlaw",category:"Ranged Fighter",rank:"S",archetype:"firearm",
      focus:"mobile pistol specialist inspired by frontier gunslingers; quick-draw volleys, interrupting shots, evasive repositioning and opportunistic target finishes",
      prohibited:"No healing, melee brawler rotation, time manipulation or resurrection",
      ultimate:"Last Chamber: draw and fire a rapid sequence at exposed hostiles, ending on a chosen marked target",
      personality:"daring / irreverent / adaptable / opportunistic",weaponTypes:["Pistol","Rifle"],
      stats:{Magic:"D",Mana:"D",Body:"B",Power:"S",Knowledge:"A"},priority:["Power","Knowledge","Body","Mana","Magic"],
      archetype:"firearm",types:["ranged","ranged","ranged","ranged","ranged","ranged","ranged","control","support","ranged"],
      active:["Holster-Flash Draw","Dustline Doubletap","Outlaw's Ricochet","Knee-High Suppression","Last-Round Mark","Backstep Shot","Crossdraw Burst","Hand-Crank Interrupt","Gambler's Haste","Wanted Dead Shot"],
      passive:["Quickdraw Reflex","Holster Familiarity","Recoil Instinct","Moving-Target Aim","Last-Round Awareness","Risky Opening Sense","Dust-Cover Footwork","Ammunition Counting","Pressure Shooting","Outlaw's Nerve"],
      ultimateNames:["Last Chamber","Fastest Draw at Sundown","Outlaw's Crossfire","Wanted: Final Bullet","Noon at the Last Stop"],
      scopes:"HHHH1",effects:["marked","rended","rended","slowed","marked","disoriented","stunned","suppressed","hastened","rended"],
      personalityType:"cunning",ai:["flank",92,42,76,48,38,66,74,24,84,50,82],
      prefs:{ranged:100,control:62,support:24,physical:5,spell:1}
    },
    {
      id:"explosive_marksman",name:"Explosive Marksman",category:"Ranged Fighter",rank:"S",archetype:"ordnance",
      focus:"technical ordnance shooter inspired by explosive-action heroes; calculates existing blast placement, stagger and area denial rather than inventing special ammunition or a resource meter",
      prohibited:"No healing, bespoke ammunition resource, melee brawler kit, time manipulation or resurrection",
      ultimate:"Saturation Sightline: place a coordinated existing explosive barrage across a defined hostile zone",
      personality:"bold / inventive / calculating / relentless",weaponTypes:["Rifle","Pistol"],
      stats:{Magic:"C",Mana:"B",Body:"B",Power:"S",Knowledge:"S"},priority:["Knowledge","Power","Body","Mana","Magic"],
      archetype:"ordnance",types:["ranged","ranged","ranged","ranged","ranged","ranged","ranged","ranged","control","ranged"],
      active:["Blast-Radius Sight","Fragmenting Shot","Fuse-Point Volley","Breachline Round","Detonation Marker","Shatter-Screen Burst","Calculated Scatter","Concussive Pin","Safe-Lane Suppression","Saturation Sightline"],
      passive:["Blast Geometry","Fuse Timing","Fragment Pattern Study","Backblast Awareness","Projectile Calibration","Safe-Lane Judgement","Recoil Conditioning","Area Denial Sense","Ordnance Patience","Demolitionist's Focus"],
      ultimateNames:["Saturation Sightline","Grand Fragmentation","Breach the Iron Line","Concussive Horizon","The Perfect Blast Pattern"],
      scopes:"HHHHH",effects:["marked","burning","stunned","rended","marked","burning","rended","slowed","stunned","burning"],
      personalityType:"bold",ai:["rear",88,48,94,50,10,22,100,38,90,84,94],
      prefs:{ranged:100,control:78,support:10,physical:5,spell:5}
    },
    {
      id:"pirate_sharpshooter",name:"Pirate Sharpshooter",category:"Ranged Fighter",rank:"S",archetype:"bow",
      focus:"versatile shipboard marksman inspired by swashbuckling pirate adventures; swaps between existing pistols and bows, tags dangerous enemies and fires through narrow lanes",
      prohibited:"No sea-command subsystem, summoning, healing, time manipulation or resurrection",
      ultimate:"Broadside of One: a precise multi-shot attack that punishes a marked hostile line",
      personality:"cheerful / daring / loyal / adventurous",weaponTypes:["Pistol","Recurve Bow","Rifle"],
      stats:{Magic:"C",Mana:"C",Body:"B",Power:"S",Knowledge:"S"},priority:["Power","Knowledge","Body","Mana","Magic"],
      archetype:"bow",types:["ranged","ranged","ranged","ranged","ranged","ranged","ranged","ranged","control","support"],
      active:["Corsair's Opening Shot","Rigging-Line Ricochet","Jolly Roger Mark","Boarding-Lane Volley","Captain's Warning Round","Crossdeck Snipe","Grappleline Pin","Treasure-Island Barrage","Powder-Smoke Feint","Crew Rally Shot"],
      passive:["Saltwind Aim","Deck-Balance Footwork","Powder Discipline","Rigging-Lane Reading","Crew-Aware Targeting","Broadside Patience","Quick-Reload Habit","Distant-Sail Tracking","Unshaken Sea Legs","Corsair's Nerve"],
      ultimateNames:["Broadside of One","Jolly Roger Barrage","The Captain's Certain Shot","Across the Seven Seas","Last Shot Before the Tide"],
      scopes:"HHHHA",effects:["rended","marked","marked","slowed","stunned","rended","rooted","rended","blinded","rallied"],
      personalityType:"bold",ai:["mid",82,58,82,94,20,48,76,54,74,88,86],
      prefs:{ranged:100,control:50,support:54,physical:4,spell:2}
    },
    {
      id:"alchemy_savant",name:"Alchemy Savant",category:"Mage",rank:"S",archetype:"earth",
      focus:"scholarly alchemical combat mage inspired by transmutation fiction; converts elemental theory into existing earth/fire attacks, roots and defensive fortification, without transmutation rules or materials-as-combat-resource",
      prohibited:"No physical weapon attacks, healing, time manipulation, resurrection or transmutation subsystem",
      ultimate:"Grand Formula: Elemental Convergence: an existing earth-and-fire magical assault that roots and burns hostile targets",
      personality:"curious / exacting / analytical / composed",weaponTypes:["Staff","Wand"],
      stats:{Magic:"S",Mana:"A",Body:"C",Power:"D",Knowledge:"S"},priority:["Magic","Knowledge","Mana","Body","Power"],
      archetype:"earth",types:["spell","spell","spell","control","spell","spell","spell","spell","control","spell"],
      active:["Calcination Lance","Stone-Salt Array","Cinder Reagent Burst","Binding Sigil","Crucible Shardstorm","Geode Reaction","Redox Fireline","Alkahest Rupture","Containment Formula","Grand Formula: Convergence"],
      passive:["Reaction Sequencing","Reagent Theory","Elemental Proportion","Formula Memory","Crucible Geometry","Arcane Measurement","Catalytic Efficiency","Faultline Observation","Controlled Experiment","Savant's Precision"],
      ultimateNames:["Grand Formula: Elemental Convergence","The Philosopher's Crucible","Transmutationless Cataclysm","Stone and Cinder Equation","Final Reagent"],
      scopes:"HHHHA",effects:["burning","rooted","burning","rooted","rended","weakened","burning","stunned","slowed","burning"],
      personalityType:"curious",ai:["rear",78,90,100,44,8,12,82,28,38,94,92],
      prefs:{spell:100,control:82,support:10,physical:0,ranged:0},affinity:"earth"
    },
    {
      id:"psychic_prodigy",name:"Psychic Prodigy",category:"Mage",rank:"S",archetype:"arcane",
      focus:"high-output mental-force mage inspired by psychic anime; applies magical pressure, interruption, disorientation and immobilising control through existing spell and status systems only",
      prohibited:"No physical weapon attacks, healing, direct mind control, time manipulation, resurrection or psychic resource meter",
      ultimate:"Overwhelming Psychic Field: stun and disorient visible hostiles with a bounded existing control effect",
      personality:"intense / empathetic / introspective / disciplined",weaponTypes:["Staff","Wand"],
      stats:{Magic:"S",Mana:"S",Body:"C",Power:"D",Knowledge:"S"},priority:["Magic","Mana","Knowledge","Body","Power"],
      archetype:"arcane",types:["spell","spell","control","spell","control","spell","control","spell","control","spell"],
      active:["Psychic Lance","Telekinetic Hammer","Thought-Pressure Wave","Neural Disruption","Focused Repulsion","Mind's Edge","Silent Compression","Kinetic Burst","Concentration Break","Limitless Focus"],
      passive:["Psychic Output Control","Mental Fortitude","Thought-Pattern Reading","Focus Recovery","Kinetic Precision","Emotional Restraint","Concentration Under Fire","Target-Mind Awareness","Mana Discipline","Prodigy's Clarity"],
      ultimateNames:["Overwhelming Psychic Field","Mindstorm Cataclysm","The Unspoken Pressure","Silent Neural Collapse","Psychic Prodigy's Zenith"],
      scopes:"HHHHA",effects:["weakened","stunned","disoriented","rended","rooted","weakened","suppressed","stunned","blinded","stunned"],
      personalityType:"calm",ai:["rear",72,82,100,54,10,12,90,44,46,94,94],
      prefs:{spell:100,control:100,support:8,physical:0,ranged:0},affinity:"air"
    },
    {
      id:"cursed_sorcerer",name:"Cursed Sorcerer",category:"Mage",rank:"S",archetype:"curse",
      focus:"curse specialist inspired by modern exorcist anime; layers existing Cursed, Hexed, Weakened and Silenced effects through destructive magic and control",
      prohibited:"No physical weapon attacks, healing, possession system, time manipulation or resurrection",
      ultimate:"Cursed Technique: Malevolent Pressure: afflict the hostile group with existing curse and suppression effects",
      personality:"sardonic / calculating / severe / fearless",weaponTypes:["Staff","Wand"],
      stats:{Magic:"S",Mana:"S",Body:"D",Power:"D",Knowledge:"S"},priority:["Magic","Knowledge","Mana","Body","Power"],
      archetype:"curse",types:["spell","spell","control","spell","debuff","spell","control","spell","debuff","spell"],
      active:["Cursed Energy Bolt","Malison Brand","Hex-Thread Snare","Grudge Spiral","Silencing Curse","Black Votive Lance","Weakness Incantation","Malevolent Burst","Dread Seal","Cursed Technique: Ruin"],
      passive:["Curse Recognition","Malison Potency","Hex Persistence","Enemy Weakness Study","Incantation Timing","Suppression Control","Mana Economy","Grudge Resilience","Debilitating Precision","Sorcerer's Composure"],
      ultimateNames:["Cursed Technique: Malevolent Pressure","Domain of Black Vows","Grudge Without End","The Final Malison","Hexed Execution Field"],
      scopes:"HHHHA",effects:["cursed","hexed","rooted","weakened","silenced","cursed","weakened","hexed","suppressed","cursed"],
      personalityType:"cunning",ai:["rear",82,78,94,32,8,12,100,28,70,92,96],
      prefs:{spell:100,control:88,support:10,physical:0,ranged:0},affinity:"dark"
    },
    {
      id:"solar_magus",name:"Solar Magus",category:"Mage",rank:"S",archetype:"fire",
      focus:"radiant offensive mage inspired by magical-girl and solar fantasy; releases brilliant fire/light spells, blinds targets and marks exposed enemies using existing magical and status effects",
      prohibited:"No physical weapon attacks, healing, time manipulation or resurrection",
      ultimate:"Solar Zenith: unleash a radiant magical storm that burns and blinds the hostile line",
      personality:"hopeful / bold / passionate / compassionate",weaponTypes:["Staff","Wand"],
      stats:{Magic:"S",Mana:"S",Body:"C",Power:"D",Knowledge:"A"},priority:["Magic","Mana","Knowledge","Body","Power"],
      archetype:"fire",types:["spell","spell","spell","spell","spell","spell","spell","spell","control","spell"],
      active:["Sunlance","Corona Burst","Solar Flare Sigil","Dawnfire Spiral","Radiant Spearfall","Halo of Cinders","Daystar Detonation","Blinding Dawn","Sunspot Lock","Zenith Ray"],
      passive:["Solar Conduction","Radiant Focus","Flare Geometry","Daylight Control","Heat Shaping","Brilliance Timing","Mana Reservoir","Dazzling Precision","Luminous Resilience","Zenith Discipline"],
      ultimateNames:["Solar Zenith","Crown of the Daystar","Heaven's Radiant Fire","Corona Cataclysm","Noon Without Shadow"],
      scopes:"HHHHA",effects:["burning","blinded","burning","weakened","burning","marked","burning","blinded","slowed","burning"],
      personalityType:"brave",ai:["rear",88,72,88,42,8,14,80,42,65,80,92],
      prefs:{spell:100,control:60,support:10,physical:0,ranged:0},affinity:"light"
    },
    {
      id:"blood_rune_witch",name:"Blood Rune Witch",category:"Mage",rank:"S",archetype:"blood_magic",
      focus:"dark ritual mage inspired by blood-rune fantasy; uses existing Mana costs for bleeding, cursed and withering magical attacks without adding a blood meter or rune inventory",
      prohibited:"No physical weapon attacks, healing, new blood/rune resource, time manipulation or resurrection",
      ultimate:"Crimson Rune Cataclysm: a high-cost magical assault that bleeds, curses and weakens hostiles",
      personality:"solemn / cunning / meticulous / ruthless",weaponTypes:["Staff","Wand"],
      stats:{Magic:"S",Mana:"S",Body:"C",Power:"D",Knowledge:"S"},priority:["Magic","Knowledge","Mana","Body","Power"],
      archetype:"blood_magic",types:["spell","spell","spell","control","spell","spell","debuff","spell","control","spell"],
      active:["Sanguine Glyph","Hemal Lance","Redline Sigil","Veinbinding Hex","Crimson Equation","Blood-Moon Bolt","Withering Rune","Sanguine Rupture","Forbidden Mark","Heart of the Grimoire"],
      passive:["Rune-Pattern Memory","Blood-Price Restraint","Hemal Precision","Ritual Geometry","Vein-Flow Knowledge","Curse Timing","Pain Tolerance","Mana Conversion Discipline","Red Sigil Focus","Witch's Calculation"],
      ultimateNames:["Crimson Rune Cataclysm","The Hemal Grimoire","Red Sigil Apocalypse","Blood-Moon Convergence","Last Sanguine Formula"],
      scopes:"HHHHA",effects:["bleeding","cursed","weakened","rooted","wither","poisoned","hexed","rended","marked","cursed"],
      personalityType:"cunning",ai:["rear",86,80,94,34,10,12,94,30,70,94,94],
      prefs:{spell:100,control:78,support:6,physical:0,ranged:0},affinity:"dark"
    },
    {
      id:"chakra_physician",name:"Chakra Physician",category:"Healer",rank:"S",archetype:"surgery",
      focus:"precision healer inspired by medical-ninja anime; channels existing restorative Mana into triage, body-part repair, cleansing and downed recovery, with chakra as imagery only",
      prohibited:"No physical attacks, offensive magic, dead-character resurrection, time manipulation or chakra resource meter",
      ultimate:"Hundredfold Healing Seal: restore and stabilize the allied party using existing healing and one-turn shield rules",
      personality:"calm / decisive / compassionate / disciplined",weaponTypes:["Staff","Wand"],
      stats:{Magic:"S",Mana:"A",Body:"S",Power:"D",Knowledge:"S"},priority:["Body","Magic","Knowledge","Mana","Power"],
      archetype:"surgery",types:["support","support","support","support","support","support","support","support","support","support"],
      active:["Chakra Pulse","Mystic Palm Triage","Ten-Thousand-Hand Renewal","Meridian Cleanse","Protective Chakra Barrier","Cellular Renewal","Vital Point Ward","Surgical Chakra Flow","Medical Barrier","Lasting Recovery Seal"],
      passive:["Chakra Control","Anatomical Mastery","Triage Observation","Fine-Handed Healing","Meridian Diagnosis","Calm Under Pressure","Restorative Efficiency","Injury Memory","Patient Protection","Medical-Ninja Discipline"],
      ultimateNames:["Hundredfold Healing Seal","Medical Nerve Restoration","Five-Point Triage","The Unbroken Allied Line","Supreme Palm of Recovery"],
      scopes:"AAAAA",effects:["regenerating","cleansed","regenerating","cleansed","inspired","regenerating","cleansed","fortified","fortified","regenerating"],
      personalityType:"calm",ai:["rear",48,100,100,100,0,0,48,100,12,100,100],
      prefs:{support:100,control:12,spell:70,physical:0,ranged:0}
    },
    {
      id:"white_mage",name:"White Mage",category:"Healer",rank:"S",archetype:"divine_heal",
      focus:"versatile restorative mage inspired by classic fantasy white-magic traditions; specialises in healing, cleansing, protective blessings and one-turn shields",
      prohibited:"No physical/ranged attacks, offensive mage artillery, dead-character resurrection or time manipulation",
      ultimate:"Sanctuary of the White Star: restore the party, cleanse dangerous conditions and grant a one-turn protective shield",
      personality:"gentle / hopeful / steadfast / selfless",weaponTypes:["Staff","Wand"],
      stats:{Magic:"S",Mana:"S",Body:"C",Power:"D",Knowledge:"A"},priority:["Magic","Mana","Knowledge","Body","Power"],
      archetype:"divine_heal",types:["support","support","support","support","support","support","support","support","support","support"],
      active:["Cure","Cura","Renewal Blessing","Esuna","Protect","Greater Restoration","Shell","Downed Ally Recovery","Holy Ward","Benediction"],
      passive:["White-Magic Affinity","Restoration Potency","Cleanse Discipline","Protective Instinct","Mana Conservation","Sanctuary Awareness","Healing Precision","Blessing Duration","Gentle Resolve","White Mage's Oath"],
      ultimateNames:["Sanctuary of the White Star","Grand Curaga","Pure Light Benediction","Absolute Esuna","One Turn of Sanctuary"],
      scopes:"AAAAA",effects:["regenerating","regenerating","regenerating","cleansed","fortified","fortified","regenerating","inspired","fortified","cleansed"],
      personalityType:"kind",ai:["rear",42,100,92,100,0,0,44,100,8,100,98],
      prefs:{support:100,control:8,spell:72,physical:0,ranged:0},affinity:"light"
    },
    {
      id:"jade_physician",name:"Jade Physician",category:"Healer",rank:"S",archetype:"nature_heal",
      focus:"cultivated restorative physician inspired by xianxia herbal masters; uses existing regeneration, poison cleansing, injury recovery and protective nature-themed magic",
      prohibited:"No physical attacks, destructive spell artillery, dead-character resurrection, time manipulation or cultivation resource system",
      ultimate:"Jade Lotus Sanctuary: renew and protect the allied party through existing regeneration, cleansing and one-turn shielding",
      personality:"patient / wise / nurturing / observant",weaponTypes:["Staff","Wand"],
      stats:{Magic:"A",Mana:"S",Body:"A",Power:"D",Knowledge:"S"},priority:["Knowledge","Mana","Magic","Body","Power"],
      archetype:"nature_heal",types:["support","support","support","support","support","support","support","support","support","support"],
      active:["Jade Dew Recovery","Lotus-Petal Cleanse","Green Meridian Flow","Herbal Renewal","Bamboo-Reed Ward","Jade-Blood Circulation","Poison-Root Purge","Living Branch Repair","Spring Qi Blessing","Lotus Heart Restoration"],
      passive:["Herbal Diagnosis","Jade Meridian Knowledge","Poison Recognition","Living-Root Practice","Restorative Patience","Gentle Mana Flow","Body-Part Expertise","Nature's Balance","Patient's Pulse","Jade Physician's Wisdom"],
      ultimateNames:["Jade Lotus Sanctuary","Ten-Thousand Leaves Renewal","Green Spring Benediction","Purity of the Jade Heart","Worldtree's Gentle Hand"],
      scopes:"AAAAA",effects:["regenerating","cleansed","regenerating","regenerating","fortified","regenerating","cleansed","regenerating","inspired","regenerating"],
      personalityType:"calm",ai:["rear",38,100,96,100,0,0,34,100,6,100,100],
      prefs:{support:100,control:8,spell:66,physical:0,ranged:0},affinity:"earth"
    },
    {
      id:"shrine_purifier",name:"Shrine Purifier",category:"Healer",rank:"S",archetype:"divine_heal",
      focus:"ritual purifier inspired by shrine guardians; removes existing curses, hexes, poison and hostile conditions, then protects the party with restorative wards",
      prohibited:"No physical attack rotation, offensive magic, dead-character resurrection or time manipulation",
      ultimate:"Sacred Boundary of Purification: cleanse the allied party and establish a one-turn protective shield",
      personality:"serene / vigilant / principled / compassionate",weaponTypes:["Staff","Wand","Sword and Shield"],
      stats:{Magic:"S",Mana:"A",Body:"C",Power:"D",Knowledge:"S"},priority:["Knowledge","Magic","Mana","Body","Power"],
      archetype:"divine_heal",types:["support","support","support","support","support","support","support","support","support","support"],
      active:["Ofuda Cleansing","Sacred Water Wash","Purity Bell","Boundary Restoration","Exorcist's Ward","Cursed-Thread Removal","Poison-Purging Prayer","Shrine Guardian's Blessing","Hallowed Barrier","Final Purification Rite"],
      passive:["Curse Detection","Purification Knowledge","Sacred Boundary Awareness","Ritual Precision","Poison Diagnosis","Calm Exorcism","Protective Prayer","Mana Discipline","Shrine Vigilance","Purifier's Resolve"],
      ultimateNames:["Sacred Boundary of Purification","Grand Exorcism of the Living","One-Turn Shrine Sanctuary","The Cleansed Allied Line","Final Hallowed Rite"],
      scopes:"AAAAA",effects:["cleansed","cleansed","inspired","regenerating","fortified","cleansed","cleansed","inspired","fortified","cleansed"],
      personalityType:"calm",ai:["rear",46,96,100,98,0,0,72,100,12,100,100],
      prefs:{support:100,control:36,spell:72,physical:0,ranged:0},affinity:"light"
    },
    {
      id:"combat_chirurgeon",name:"Combat Chirurgeon",category:"Healer",rank:"S",archetype:"surgery",
      focus:"battlefield surgeon inspired by medical drama; triages critical allies, repairs injuries and stabilises downed patients while avoiding direct combat",
      prohibited:"No physical/ranged attack skills, offensive spellcasting, dead-character resurrection or time manipulation",
      ultimate:"Field Theatre: Grand Triage: restore critical allies, cleanse complications and shield them for one turn",
      personality:"practical / calm / dutiful / courageous",weaponTypes:["Staff","Wand","Sword and Shield"],
      stats:{Magic:"A",Mana:"B",Body:"S",Power:"D",Knowledge:"S"},priority:["Body","Knowledge","Mana","Magic","Power"],
      archetype:"surgery",types:["support","support","support","support","support","support","support","support","support","support"],
      active:["Rapid Triage","Arterial Stabilisation","Wound Assessment","Emergency Sutures","Blood Loss Control","Sterile Field Renewal","Clean Dressing Barrier","Critical Patient Recovery","Surgical Ward","Final Patient Stabilisation"],
      passive:["Anatomical Precision","Rapid Diagnosis","Triage Priority","Steady Surgical Hands","Wound Classification","Bleeding Control","Supply Discipline","Pain Recognition","Patient-First Reflex","Chirurgeon's Composure"],
      ultimateNames:["Field Theatre: Grand Triage","Mass Trauma Stabilisation","Clean Surgical Line","The Last Emergency Ward","Surgeon's Final Benediction"],
      scopes:"AAAAA",effects:["regenerating","cleansed","regenerating","cleansed","cleansed","inspired","cleansed","regenerating","fortified","regenerating"],
      personalityType:"calm",ai:["rear",34,100,100,100,0,0,58,100,4,100,100],
      prefs:{support:100,control:4,spell:50,physical:0,ranged:0}
    },
    {
      id:"geass_strategist",name:"Geass Strategist",category:"Support",rank:"S",archetype:"command",
      focus:"command-and-control specialist inspired by strategic supernatural anime; marks priority hostiles, suppresses dangerous actions and coordinates allies without mind control or compelled-action mechanics",
      prohibited:"No true mind control, healing, resurrection, time manipulation or new geass resource",
      ultimate:"Commander's Checkmate: mark and weaken hostile leaders while rallying the allied formation through existing effects",
      personality:"brilliant / theatrical / calculating / commanding",weaponTypes:["Staff","Wand","Sword and Shield"],
      stats:{Magic:"S",Mana:"S",Body:"C",Power:"D",Knowledge:"S"},priority:["Knowledge","Magic","Mana","Body","Power"],
      archetype:"command",types:["support","control","support","debuff","support","control","support","debuff","support","control"],
      active:["Absolute Command Signal","Zero's Target Mark","Checkmate Directive","Strategic Weakness Seal","Allied Opening","Royal Suppression","Calculated Rally","Enemy Formation Break","Commander's Reversal","Final Decree"],
      passive:["Strategic Foresight","Enemy Intent Reading","Command Signal Efficiency","Threat Hierarchy","Ally Timing","Composure Under Pressure","Deception Recognition","Order Precision","Leader Protection","Checkmate Patience"],
      ultimateNames:["Commander's Checkmate","Zero Requiem Formation","The Black King's Decree","Unavoidable Strategic Opening","Final Move of the Genius"],
      scopes:"AAHHA",effects:["rallied","marked","inspired","weakened","encouraged","suppressed","rallied","disoriented","inspired","suppressed"],
      personalityType:"calculating",ai:["mid",78,78,100,100,22,34,100,90,40,100,100],
      prefs:{support:100,control:94,debuff:90,spell:45,physical:4,ranged:4}
    },
    {
      id:"puppetmaster_tactician",name:"Puppetmaster Tactician",category:"Support",rank:"S",archetype:"illusion",
      focus:"misdirection specialist inspired by puppet-and-illusion anime; creates decoy-like confusion through existing Blinded, Disoriented and Marked effects without summons, puppets or extra puppet resources",
      prohibited:"No puppet summoning system, independent puppets, healing, time manipulation or resurrection",
      ultimate:"Hundred False Strings: disorient and mark hostile targets while coordinating allied focus fire",
      personality:"cunning / patient / theatrical / observant",weaponTypes:["Dagger","Staff","Wand"],
      stats:{Magic:"A",Mana:"S",Body:"B",Power:"D",Knowledge:"S"},priority:["Knowledge","Magic","Mana","Body","Power"],
      archetype:"illusion",types:["control","support","control","debuff","control","control","debuff","support","control","support"],
      active:["False Master Image","String-Pull Feint","Mirror Body Decoy","Marionette's Misdirection","Crossed Perception","Hidden-Hand Order","Blindspot Projection","Unseen Command","Puppet-Stage Confusion","Final String Directive"],
      passive:["False-Image Stability","Misdirection Timing","Perception Reading","Decoy Placement","Enemy Attention Study","Threadline Geometry","Patient Manipulation","Ally Setup Awareness","Quiet Handwork","Puppetmaster's Calculation"],
      ultimateNames:["Hundred False Strings","The Unseen Puppeteer's Stage","Perception's Collapse","False Master, True Victory","Final Marionette"],
      scopes:"AAHHA",effects:["disoriented","inspired","blinded","weakened","marked","disoriented","suppressed","rallied","blinded","inspired"],
      personalityType:"cunning",ai:["flank",64,92,100,92,92,90,86,72,28,96,90],
      prefs:{support:88,control:100,debuff:88,spell:38,physical:8,ranged:8}
    },
    {
      id:"conqueror_marshal",name:"Conqueror Marshal",category:"Support",rank:"S",archetype:"morale",
      focus:"commanding morale specialist inspired by conquering pirate captains; strengthens allied resolve, breaks hostile nerve and rallies the formation using existing morale statuses only",
      prohibited:"No Haki-like resource, mind control, healing, time manipulation or resurrection",
      ultimate:"King's Advance: rally and fortify allies while spreading fear and weakness through hostile ranks",
      personality:"charismatic / fearless / loyal / ambitious",weaponTypes:["Sword and Shield","Long Sword","War Hammer"],
      stats:{Magic:"B",Mana:"A",Body:"A",Power:"S",Knowledge:"S"},priority:["Knowledge","Power","Body","Mana","Magic"],
      archetype:"morale",types:["support","support","debuff","support","control","support","debuff","support","control","support"],
      active:["Conqueror's Presence","King's Rally","Intimidating Challenge","Unbroken Crew","Overwhelming Roar","Resolve Anchor","Enemy Nerve Break","Captain's Encouragement","Fearsome Advance","Sovereign Rally"],
      passive:["Supreme Confidence","Crew Loyalty","Morale Reading","Fear Resistance","Commanding Bearing","Rally Timing","Battlefield Presence","Unyielding Ambition","Ally Resolve","Conqueror's Will"],
      ultimateNames:["King's Advance","Conqueror's Presence","The Unbroken Fleet","Fear of the True King","Sovereign Will"],
      scopes:"AAHHA",effects:["rallied","encouraged","fearful","inspired","fearful","fortified","weakened","encouraged","suppressed","rallied"],
      personalityType:"bold",ai:["front",84,58,86,100,8,34,100,96,82,92,100],
      prefs:{support:100,control:80,debuff:82,physical:18,spell:24,ranged:5}
    },
    {
      id:"hex_general",name:"Hex General",category:"Support",rank:"S",archetype:"hex",
      focus:"battlefield curse commander inspired by dark sorcery fiction; distributes existing Hexed, Cursed, Weakened and Suppressed effects to disable hostile coordination",
      prohibited:"No healing, physical weapon damage rotation, bespoke curse economy, time manipulation or resurrection",
      ultimate:"Hex of the Forsaken Host: afflict hostile ranks with layered existing curses and weaknesses",
      personality:"severe / calculating / methodical / uncompromising",weaponTypes:["Staff","Wand"],
      stats:{Magic:"S",Mana:"S",Body:"D",Power:"D",Knowledge:"S"},priority:["Knowledge","Magic","Mana","Body","Power"],
      archetype:"hex",types:["debuff","control","debuff","control","support","debuff","control","debuff","support","control"],
      active:["General's Misfortune Mark","Hexline Deployment","Weakness Command","Black Standard Curse","Suppression Edict","Compounding Malison","Hostile Linkage","Cursed Formation Break","Hexguard Rally","Final Hex Muster"],
      passive:["Curse Persistence","Debuff Coverage","Hex Recognition","Hostile-Link Awareness","Misfortune Timing","Mana Efficiency","Suppression Geometry","Target Weakness Reading","Command Discipline","General's Patience"],
      ultimateNames:["Hex of the Forsaken Host","The Black Standard","Compounding Misfortune","The General's Curse","World of the Unlucky"],
      scopes:"AAHHA",effects:["hexed","cursed","weakened","suppressed","rallied","cursed","hexed","weakened","inspired","suppressed"],
      personalityType:"calculating",ai:["rear",86,82,100,82,16,18,100,68,54,100,100],
      prefs:{debuff:100,control:100,support:68,spell:70,physical:0,ranged:0},affinity:"dark"
    },
    {
      id:"battlefield_oracle",name:"Battlefield Oracle",category:"Support",rank:"S",archetype:"command",
      focus:"knowledge-led support inspired by tactical fantasy strategists; observes enemy patterns, marks vulnerabilities and coordinates allies with existing information and support mechanics, never predicts or alters time",
      prohibited:"No future-sight subsystem, time manipulation, healing, resurrection or direct physical damage rotation",
      ultimate:"Perfect Battle Read: reveal and mark the hostile line while rallying allies to exploit existing weaknesses",
      personality:"wise / observant / measured / reassuring",weaponTypes:["Staff","Wand","Recurve Bow"],
      stats:{Magic:"A",Mana:"S",Body:"C",Power:"D",Knowledge:"S"},priority:["Knowledge","Mana","Magic","Body","Power"],
      archetype:"command",types:["support","control","support","debuff","support","control","support","debuff","support","control"],
      active:["Threat-Pattern Survey","Vulnerability Mark","Calculated Formation","Oracle's Weakness Call","Allied Signal","Enemy Intent Disruption","Measured Rally","Exposed Flank Directive","Tactical Reassessment","Perfect Battle Read"],
      passive:["Battlefield Observation","Threat Pattern Memory","Knowledge Discipline","Weakpoint Catalogue","Signal Clarity","Enemy Role Recognition","Calm Decision Making","Ally Coordination","Information Retention","Oracle's Composure"],
      ultimateNames:["Perfect Battle Read","The Exposed Formation","Strategic Dawn","Allies of the Certain Path","The Oracle's Final Call"],
      scopes:"AAHHA",effects:["inspired","weakened","rallied","weakened","inspired","suppressed","encouraged","marked","rallied","marked"],
      personalityType:"calm",ai:["mid",60,96,100,100,8,12,96,100,18,100,100],
      prefs:{support:100,control:74,debuff:72,spell:32,physical:2,ranged:10}
    },
    {
      id:"shadow_broker",name:"Shadow Broker",category:"Support",rank:"S",archetype:"illusion",
      focus:"covert information specialist inspired by masked detectives and espionage fiction; reveals threats, marks vulnerabilities and disrupts enemy coordination through existing stealth, perception and suppression effects",
      prohibited:"No separate intelligence currency, mind control, healing, time manipulation, resurrection or physical damage rotation",
      ultimate:"Black Ledger Exposed: blind and disorient hostile ranks, mark key targets and rally allies around the revealed threat",
      personality:"reserved / suspicious / resourceful / calculating",weaponTypes:["Dagger","Recurve Bow","Wand"],
      stats:{Magic:"B",Mana:"A",Body:"B",Power:"S",Knowledge:"S"},priority:["Knowledge","Power","Magic","Body","Mana"],
      archetype:"illusion",types:["control","debuff","support","control","debuff","support","control","debuff","support","control"],
      active:["Unseen Informant","Black Ledger Mark","Shadowed Signal","False Lead","Threat Exposure","Rumour of Weakness","Hidden Route Call","Interference Pattern","Covert Coordination","Broker's Final Reveal"],
      passive:["Information Discipline","Source Protection","Threat Catalogue","Quiet Observation","Pattern Recognition","Deception Detection","Network Patience","Target Exposure","Shadowed Movement","Broker's Composure"],
      ultimateNames:["Black Ledger Exposed","The Unseen Network","Truth Behind the Mask","No Secret Remains","Broker's Final Reveal"],
      scopes:"AAHHA",effects:["blinded","marked","rallied","disoriented","weakened","inspired","suppressed","marked","encouraged","blinded"],
      personalityType:"cunning",ai:["back",60,96,100,82,100,92,96,78,16,100,100],
      prefs:{support:92,control:100,debuff:92,spell:30,physical:8,ranged:12}
    }
  ];

  const classPlaystyleFromTheme = spec => {
    const [lane,aggression,caution,intelligence,teamwork,stealth,ambush,disruption,protection,risk,objective,resource] = spec.ai;
    const front = lane==="front" ? 94 : lane==="mid" ? 58 : lane==="flank" ? 26 : 8;
    const mid = lane==="mid" ? 92 : lane==="front" ? 62 : lane==="flank" ? 62 : 30;
    const back = lane==="rear" || lane==="back" ? 94 : lane==="mid" ? 48 : 10;
    const flank = lane==="flank" ? 96 : stealth>75 ? 74 : 22;
    return {
      formation:{frontline:front,midline:mid,backline:back,flanker:flank,backstab:Math.max(5,stealth)},
      movement:{
        close_distance:lane==="front"||lane==="flank"?90:35,
        maintain_distance:lane==="rear"||lane==="back"?94:lane==="mid"?62:28,
        create_distance:lane==="rear"||lane==="back"?78:40,
        split_from_stack:stealth>75?66:25,flank,backstab:Math.max(5,stealth),
        pursue:aggression,disengage:caution,return_to_formation:teamwork,protect_position:protection
      },
      action_preferences:{
        attack:aggression,use_skill:Math.min(100,72+Math.floor(intelligence/4)),
        use_spell:spec.category==="Mage"?98:spec.category==="Healer"||spec.category==="Support"?70:12,
        dodge:Math.min(100,Math.floor((caution+aggression)/2)),block:spec.category==="Tank"?92:caution,
        parry:spec.id==="beskar_duelguard"||spec.id==="moonlit_ronin"?96:spec.category==="Physical Fighter"?72:35,
        counterattack:spec.category==="Tank"||spec.category==="Physical Fighter"?86:48,
        shove:spec.category==="Tank"?75:42,charge:lane==="front"?82:aggression,
        guard:protection,intercept:spec.category==="Tank"?protection:Math.floor(protection*.55),
        retreat:caution,recover:Math.floor((caution+teamwork)/2)
      },
      target_preferences:{
        nearest_enemy:lane==="front"?78:42,lowest_health:aggression,highest_threat:intelligence,
        enemy_healer:Math.min(100,intelligence+10),enemy_mage:Math.min(100,intelligence+8),
        enemy_ranged:lane==="flank"?90:intelligence,enemy_leader:objective,
        enemy_support:intelligence,isolated_enemy:stealth>70?92:ambush,
        attacking_ally:protection,vulnerable_enemy:Math.max(aggression,objective)
      },
      survival:{
        risk_tolerance:risk,self_preservation:caution,ally_preservation:protection,
        resource_conservation:resource,critical_health_retreat:caution,
        fight_to_death:Math.max(0,100-caution),protect_leader:protection,protect_healer:protection
      },
      teamwork:{
        stay_with_stack:teamwork,assist_ally:teamwork,protect_allies:protection,
        heal_ally:spec.category==="Healer"?100:spec.category==="Tank"||spec.category==="Support"?50:10,
        revive_ally:spec.category==="Healer"?100:spec.category==="Tank"||spec.category==="Support"?48:10,
        follow_leader:teamwork,coordinate_attacks:teamwork,surround_enemy:ambush,
        avoid_friendly_fire:100
      },
      tactical:{
        stealth_preference:stealth,ambush_preference:ambush,
        enemy_formation_disruption:disruption,prisoner_protection_no_capture:teamwork,
        prisoner_rescue:protection,objective_priority:objective
      },
      skill_preferences:{...spec.prefs}
    };
  };

  for (const spec of approvedSRankClasses) {
    if (profiles[spec.id]) throw new Error("Approved S-rank class profile already exists: "+spec.id);
    profiles[spec.id] = {
      className:spec.name,category:spec.category,focus:spec.focus,prohibited:spec.prohibited,
      ultimate:spec.ultimate,personality:spec.personality,personalityType:spec.personalityType,
      archetype:spec.archetype,weaponTypes:spec.weaponTypes.slice(),
      statRanks:{...spec.stats},statInvestmentPriority:spec.priority.slice(),
      activeSkillTypes:spec.types.slice(),activeSkillNames:spec.active.slice(),
      passiveSkillNames:spec.passive.slice(),ultimateSkillNames:spec.ultimateNames.slice(),
      ultimateScopes:spec.scopes,skillPreferences:{...spec.prefs},
      activeSkillOverrides:spec.effects.map((key,index)=>{
        if(!key)return {statusEffects:[]};
        const beneficial=["regenerating","cleansed","inspired","rallied","fortified","encouraged","powered_up","hastened"].includes(key);
        const scaling=["bleeding","poisoned","burning","rended","weakened","wither","cursed","hexed"].includes(key);
        return {statusEffects:[{key,chance:beneficial?1:(spec.category==="Mage"?.72:.46),
          ...(scaling?{amount:14+index*2}:{}),
          ...(["rooted","frozen","stunned","blinded","fearful","slowed","suppressed","disoriented","silenced","crippled","petrified"].includes(key)?{duration:1+index%2}:beneficial?{duration:2}:{})}]};
      }),
      playstyle:classPlaystyleFromTheme(spec)
    };
  }

  const approvedSRankRows = approvedSRankClasses.map(spec=>({
    id:spec.id,class_name:spec.name,broad_category:spec.category,category:spec.category,
    rank:"S",class_rank:"S",personality:spec.personality,personalityType:spec.personalityType,
    playstyle:classPlaystyleFromTheme(spec),skill_preferences:{...spec.prefs}
  }));

  const weakestHunterRow = {
    id:"the_weakest_hunter",class_name:"The Weakest Hunter",
    broad_category:"Physical Fighter",category:"Physical Fighter",
    rank:"F",class_rank:"F",storyOnly:true,
    skill_profile:JSON.parse(JSON.stringify(weakestHunterProfile)),
    playstyle:classPlaystyleFromTheme({...weakestHunterProfile,id:"the_weakest_hunter"}),
    skill_preferences:{...weakestHunterProfile.prefs}
  };
  // Main's generic Knight is C-rank. Long Haochen's specification is E-rank,
  // so give him a separate story-only copy of the Knight archetype rather than
  // changing the global class or altering generic Adventurer progression.
  const storyKnightProfile = {
    ...JSON.parse(JSON.stringify(profiles["knight"])),
    className:"Knight",
    category:"Tank",
    focus:"E-rank longsword-and-shield Knight; basic charges, disciplined cuts and guard",
    personality:"honourable / protective / earnest",
    personalityType:"guardian",
    archetype:"tank",
    ai:["front",62,86,72,92,18,14,48,96,28,82,86],
    prefs:{tank:88,physical_fighter:68,physical:72,support:72,defensive:94,control:58,shielding:92,buff:40}
  };
  profiles["story_knight"] = storyKnightProfile;
  const storyKnightRow = {
    id:"story_knight",class_name:"Knight",
    broad_category:"Tank",category:"Tank",
    rank:"E",class_rank:"E",storyOnly:true,
    skill_profile:JSON.parse(JSON.stringify(storyKnightProfile)),
    playstyle:classPlaystyleFromTheme({...storyKnightProfile,id:"story_knight"}),
    skill_preferences:{...storyKnightProfile.prefs}
  };
  const storyOnlyRows = [weakestHunterRow,storyKnightRow];
  const extensionRows = [...approvedSRankRows,...storyOnlyRows];

  const approvedSRankIds = new Set(approvedSRankRows.map(row=>row.id));
  if (approvedSRankRows.length!==31||approvedSRankIds.size!==31)
    throw new Error("The approved S-rank extension must contain 31 unique class identities.");

  const classCatalogueExtension = {
    expectedBaseCount:240,expectedExtendedCount:273,rows:approvedSRankRows,storyOnlyRows,
    apply(catalogue) {
      if(!catalogue||!Array.isArray(catalogue.classes))
        throw new Error("A class catalogue with a classes array is required.");
      const normalizedClassId=row=>String(row?.id||row?.class_name||row?.className||row?.name||"")
        .trim().toLowerCase().replace(/[^a-z0-9]+/g,"_").replace(/^_|_$/g,"");
      const existing=new Set(catalogue.classes.map(normalizedClassId));
      const already=extensionRows.every(row=>existing.has(row.id));
      if(already&&catalogue.classes.length===273)return catalogue;
      if(catalogue.classes.length!==240)
        throw new Error("S-rank extension expected 240 base classes; received "+catalogue.classes.length+".");
      const collisions=extensionRows.filter(row=>existing.has(row.id));
      if(collisions.length)
        throw new Error("S-rank extension would duplicate class IDs: "+collisions.map(row=>row.id).join(", "));
      catalogue.classes.push(...extensionRows.map(row=>JSON.parse(JSON.stringify(row))));
      const finalIds=catalogue.classes.map(normalizedClassId);
      if(catalogue.classes.length!==273||finalIds.some(id=>!id)||new Set(finalIds).size!==finalIds.length)
        throw new Error("Class extension did not produce 273 uniquely identified classes.");
      return catalogue;
    }
  };
  if (typeof window !== "undefined") window.GameClassCatalogueExtension = classCatalogueExtension;

  if (typeof window !== "undefined") window.GameClassSkillProfiles = profiles;
  if (typeof module !== "undefined" && module.exports) module.exports = profiles;
})();
