# Class-by-class skill design inventory

**Baseline:** live class catalogue from `main` (185 entries). Each class receives its own 10 active, 10 passive and 5 ultimate definitions. Class entries may share generic engine primitives, but not a broad-category skill pool. No class-specific resource economy is introduced: individual skills declare HP, stamina and mana costs, independently or in combination; BP remains the combat action budget.

## Design rules

- Class identity and prohibited actions below are hard authoring constraints, not just AI preferences.
- Mages use magic/control effects only: no physical weapon-damage actions and no healing skills. Healers own restoration/cleansing. Support classes focus on buffs, control, debuffs and battlefield manipulation. Tanks primarily defend and physically engage. Physical Fighters are weapon/martial specialists. Ranged Fighters are projectile and ordnance specialists.
- Costs and output are tuned against current individual creature HP, size, natural damage, rank/stat-rank, resistance and stack counts; current Power/Magic/Knowledge/Mana formulas; weapon rating/100 flat damage; staff multiplier 1 + rating/10000; and existing armor, hit, formation, BP, stamina and mana rules.
- HP is an allowed cost. Cast costs are checked together before deduction; HP costs are nonlethal by default (leave at least 1 HP) unless a specific ultimate is explicitly designed as a lethal sacrifice.
- Each class's five ultimates form its own level-100 roll pool. Ultimate effects are signature systems, not only higher damage multipliers. Effects must specify target/area, duration, hit/defense interaction, stacking/removal and valid scope.
- Aura Knight is the named exception within Physical Fighter: mostly physical longsword skills, exactly one or two self-buffs, a purposeful stamina/mana mix, Aura Blade projections, aura body/speed reinforcement and an absolute-edge sword technique. Its revenge World is a deterministic one-target kill as described by the player; the other four Worlds are separate personal-domain mechanics, not character-generated bespoke content.

## Inventory
| Class | Category | Individual identity and core skill focus | Excluded/off-theme actions | Signature ultimate system |
|---|---|---|---|---|
| Footman | Tank | disciplined line infantry; formation spacing and shield-to-shield defence | No spellcasting or healing | Lock a battle line in place and redirect attacks into its ranks |
| Guard | Tank | watchful perimeter defence; intercept threats and punish approaches | No healing or ranged-caster kit | Perfect Intercept: intercept every hostile attack aimed at a chosen ally, then counter |
| Shield Infantry | Tank | shield-wall formation; brace, advance and repel groups | No magical nukes or healing | Shieldwall Domain: an advancing wall that crushes and displaces enemy formations |
| Sentry | Tank | sentinel post; detection, watch arcs and ranged interception | No healing; defensive post rather than mobile bruiser | Unblinking Watch: expose every hostile and automatically intercept the first attack from each |
| Bulwark | Tank | immovable defensive mass; barriers, bracing and damage absorption | No healing or offensive spell kit | Citadel of the Last Wall: a temporary fortification that absorbs a massive finite damage pool |
| Militia Defender | Tank | improvised defence; teamwork, scavenged shields and stubborn survival | No advanced magic or high-speed duelling | Rally of the Common Line: nearby allies stand together and share incoming pressure |
| Gatekeeper | Tank | threshold control; deny passage, shove intruders back and hold narrow approaches | No healing or ranged magic | The Uncrossable Gate: hostile movement and passage through a chosen lane are sealed |
| Man-at-Arms | Tank | trained weapon-and-shield soldier; disciplined counters and weapon drills | No healing or magical artillery | Armsmaster's Muster: a sequence of perfectly timed guards and counterstrikes |
| Heavy Infantry | Tank | heavy armour and measured advances; stagger resistance and crushing contact | No healing or caster-style attacks | Iron March: an unstoppable armoured advance that breaks enemy guard and formation |
| Shieldbearer | Tank | shield mastery; angled blocks, ally cover and shield bashes | No healing or offensive magic | Living Rampart: a mobile shield domain protects allies behind the bearer |
| Sentinel | Tank | alert guardian; threat marking, interception and counter timing | No healing or ranged magical damage | Sentinel's Edict: mark a protected ally; attacks against them trigger guaranteed interception |
| Ironclad | Tank | armour endurance; harden, brace and retaliate against heavy blows | No healing or spellcasting | Adamant Shell: near-total mitigation for a short, finite window, followed by a retaliatory shock |
| Guardian | Tank | ally protection; body-blocking, guard links and threat redirection | No damage-focused spell kit or solo assassin tricks | Guardian's Covenant: bind the party's survival to one protected charge |
| Phalanx Soldier | Tank | spear-and-shield ranks; layered reach and formation thrusts | No healing or free-form spellcasting | Phalanx of the Unbroken Sun: a unified spear wall attacks and defends as one |
| Tower Guard | Tank | long-reach perimeter defence; elevated guard arcs and area denial | No healing or fast assassin movement | Tower's Reach: a vast defensive arc that denies approach and punishes entry |
| Bodyguard | Tank | personal protection; intercept, escort, disarm and counter for one chosen ally | No broad offensive magic or party healing | No Step Past Me: all hostile intent against the chosen charge is intercepted |
| Knight | Tank | longsword-and-shield knight; mounted-style charge, disciplined cuts and guard | No healing unless explicitly a Paladin-like specialization | Knight's Vow: a single charge that breaks the enemy line and protects the allies behind |
| Paladin | Tank | holy oath and shield; radiant defence, judgement and limited restorative blessing | No generic mage artillery or assassin techniques | Sanctified Bastion: a holy refuge that shields allies and punishes attackers |
| Oathbearer | Tank | vow-bound defender; oath marks, sacrifice and duty-based protection | No unrelated elemental spell kit | Oath Fulfilled: take a chosen ally's lethal blow and return its force against the attacker |
| Warden | Tank | containment and restraint; bind dangerous targets and hold territory | No healing or high-damage caster kit | Warden's Sentence: imprison a chosen hostile in an inescapable restraint field |
| Vanguard | Tank | frontline breach; charge, shield-break and create space for allies | No healing or backline sniping | First Through: a breach-domain that opens the enemy formation and draws fire |
| Fortress Knight | Tank | siege defence; layered guard, fortification and heavy counterattacks | No healing or agile assassin moves | Mobile Fortress: erect a temporary fortress around the party and retaliate against assaults |
| Dreadnought | Tank | relentless heavy combat; poise, stagger and crushing retaliation | No healing or ranged spellcasting | Dreadnought Protocol: become an unstoppable siege presence that cannot be displaced |
| Bastion Guard | Tank | bastion defence; barriers, cover lanes and shared protection | No offensive mage kit or healing spam | Bastion of a Thousand Shields: a layered party-wide barrier with a finite reserve |
| Templar | Tank | consecrated martial defence; warding, judgement and shielded charges | No elemental mage kit or generic healing pool | Temple of the Vow: consecrate the field so hostile attacks are judged and repelled |
| Juggernaut | Tank | momentum and unstoppable impact; charges, shoves and armour-breaking | No healing, stealth or delicate ranged attacks | Worldweight Charge: build unstoppable momentum and devastate a chosen path |
| Aegis Defender | Tank | reflective defence; deflect force and punish attackers | No healing or unrelated spell damage | Aegis Reversal: reflect a bounded portion of incoming damage back at its sources |
| Aegis Knight | Tank | elite aegis-and-longsword defender; aura-like guard and precise counters | No generic healer skills or ranged-mage pool | Absolute Aegis: create a personal defensive domain that converts blocked force into a decisive counter |
| Immortal Guardian | Tank | regeneration, persistence and protection against attrition | No offensive mage artillery or assassin kit | Eternal Watch: survive otherwise fatal pressure for a limited duration while guarding allies |
| Worldshield | Tank | battlefield-scale protection; anchor, shelter and deny territory | No healing spam or ordinary melee-only kit | Worldshield Domain: designate a protected territory where allied positions cannot be overrun |
| King of Kings | Tank | sovereign champion; command presence, royal guard and supreme martial defence | No generic spellcaster or healer kit | Sovereign Mandate: command the battlefield's defensive hierarchy and personally answer the greatest threat |
| Brawler | Physical Fighter | close-quarters fists; hooks, body shots, grapples and pressure | No spellcasting, ranged weapons or healing | Eightfold Impact: a chained body-strike sequence that overwhelms guard |
| Swordsman | Physical Fighter | longsword fundamentals; cuts, thrusts, parries and footwork | No healing or spellcaster actions | Sword Saint's Arc: one perfect sword sequence with escalating cuts |
| Axeman | Physical Fighter | heavy axe technique; cleaves, hooks, armour splitting and momentum | No healing or spellcasting | Worldsplitter's Hew: a colossal armour-breaking cleave |
| Spearman | Physical Fighter | spear reach; thrust lines, sweeps, counters and zone control | No healing or unrelated magic | Unbroken Thrustline: command a corridor with layered, unavoidable spear strikes |
| Club Fighter | Physical Fighter | blunt-force impact; stagger, knockdown and guard crushing | No healing or spellcasting | Mountainfall Blow: one devastating impact that shatters poise and armour |
| Pit Fighter | Physical Fighter | arena brawling; feints, grapples, dirty counters and finishing holds | No spellcasting or healing | Pit Champion's Rule: isolate one opponent in a brutal no-retreat duel |
| Knifeman | Physical Fighter | knife work; quick cuts, close thrusts and evasive positioning | No healing or elemental spellcasting | Hundred Hidden Points: a precise multi-angle knife execution |
| Thug | Physical Fighter | dirty street fighting; ambushes, shoves, improvised weapons and intimidation | No healing or formal spell kit | No Rules Brawl: turn the nearby fight into a chaotic close-range beatdown |
| Berserker | Physical Fighter | rage-fuelled weapon assault; pain conversion and escalating pressure | No healing or ranged spellcasting | Redline Frenzy: trade safety for an overwhelming rampage |
| Lancer | Physical Fighter | long spear charges; momentum, piercing lines and mounted-style attacks | No healing or spellcasting | Heaven-Piercing Charge: a full-lane unstoppable lance assault |
| Martial Artist | Physical Fighter | disciplined unarmed forms; counters, pressure points and body control | No ordinary weapon or healing skills | Perfect Form: chain counters and pressure-point strikes without losing rhythm |
| Greatweapon Fighter | Physical Fighter | greatsword and heavy-weapon control; wide arcs and committed blows | No healing or spellcasting | Colossus Cleave: a battlefield-wide heavy-weapon arc |
| Cutpurse | Physical Fighter | quick theft and opportunistic knife attacks; disarm and resource theft | No healing or direct spellcasting | Empty the King's Hand: disarm, strip and execute a chosen target's exposed guard |
| Skirmisher | Physical Fighter | hit-and-run melee; rapid reposition, feints and pursuit | No healing or stationary tanking kit | Vanishing Engagement: strike through multiple positions before enemies can respond |
| Trapper | Physical Fighter | physical traps, snares and prepared ambushes; immobilize and punish movement | No healing or elemental mage artillery | Killing Ground: turn a defined combat area into a coordinated trap field |
| Scout | Physical Fighter | reconnaissance and ambush; precise opening strikes and evasive movement | No healing or heavy tanking kit | Ghostpath Ambush: exploit every detected opening for a coordinated first strike |
| Weaponmaster | Physical Fighter | adaptive weapon mastery; switch techniques and exploit weapon matchups | No healing or generic spellcasting | Arsenal Without Limit: chain the defining techniques of mastered weapon forms |
| Gladiator | Physical Fighter | arena spectacle and pressure; counters, sweeping attacks and crowd momentum | No healing or spellcasting | Grand Arena: force a chosen duel while crowd momentum empowers every exchange |
| Champion | Physical Fighter | honourable single-combat mastery; perfect attacks and resilient resolve | No healing or mage abilities | Champion's Certain Victory: challenge one foe and dominate every exchange |
| Duelist | Physical Fighter | precision fencing; parries, ripostes, feints and disarming thrusts | No healing or spellcasting | One Perfect Exchange: read and punish a target's next committed action |
| Assassin | Physical Fighter | stealth, vulnerable-point attacks and lethal single-target openings | No healing or overt magic artillery | Silent End: a single concealed execution against a target with a confirmed opening |
| Cutthroat | Physical Fighter | close ambush and brutal finishing cuts; bleeding and interruption | No healing or ranged magic | Throat-Severing Moment: a guaranteed finishing strike against a fully exposed target |
| Nightstalker | Physical Fighter | night pursuit, shadowed approach and repeated flank attacks | No healing or front-line tanking | Hunt Beneath the Dark: plunge the field into darkness and strike from unseen angles |
| Poisoner | Physical Fighter | weapon-delivered toxins; poison stacks, weakening and delayed lethality | No healing or generic elemental casting | Venom Sovereign: a toxin sequence that turns every wound into a cascading poison |
| Shadowblade | Physical Fighter | shadow-infused blade attacks; phase steps and ambush cuts | No healing or generic mage support | Shadow-Edge Dominion: attack through shadows from every marked angle |
| Deathstalker | Physical Fighter | relentless predator; mark, pursue and finish wounded prey | No healing or heavy shield-wall tactics | Final Quarry: mark one prey and relentlessly execute its escape routes |
| Saboteur | Physical Fighter | physical sabotage; disable equipment, break formations and set charges | No healing or direct spellcasting | Collapse the Plan: disable a target's combat advantages and detonate a prepared chain |
| Phantom Blade | Physical Fighter | intangible sword movement; phase cuts and spatial feints | No healing or generic mage blasts | Blade Between Moments: strike from a displaced instant through a sequence of phase cuts |
| Soul Assassin | Physical Fighter | soul-marked precision attacks; harvest vitality and punish one target | No healing or broad elemental spellcasting | Soul's Last Name: sever one marked target's life-thread in a deterministic execution |
| Living Shadow | Physical Fighter | shadow-body combat; split, merge, evade and attack from darkness | No healing or conventional ranged weapons | Night Made Flesh: expand into a living shadow that attacks from every connected dark space |
| Aura Knight | Physical Fighter | mana-aura longsword; projected Aura Blade slashes, body/speed reinforcement and absolute sword edge; 8+ martial actives and only 1–2 self-buffs | No healing, generic support actions, physical skills powered only by mana-free defaults, or unrelated elemental spells | Five personal Worlds: a passion-born flaming storm; a revenge World with a guaranteed one-target kill; an absolute-edge World; a thousand-step speed World; and a horizon-spanning Aura Blade World |
| Blade Master | Physical Fighter | technical sword supremacy; stance transitions, precision cuts and perfect counters | No healing or unrelated spellcasting | Blade Without Equal: combine every mastered sword stance into one flawless sequence |
| Slinger | Ranged Fighter | sling projectiles; ricochet, weighted stones and aim disruption | No melee brawler kit or healing | Heaven's Sling: a ricocheting projectile sequence that strikes every marked target |
| Bow Hunter | Ranged Fighter | hunting bow; tracking shots, weak-point aim and prey control | No melee skills or healing | Perfect Hunt: mark a quarry and land a sequence of unavoidable hunting shots |
| Javelin Thrower | Ranged Fighter | javelin throws; piercing trajectory and retrieval pressure | No melee brawler kit or healing | Skyline Impaler: a line of piercing javelins across the battlefield |
| Knife Thrower | Ranged Fighter | throwing knives; rapid volleys, ricochets and precision marks | No melee knife-fighting kit or healing | Thousand Knives: fill a chosen arc with precision-guided blades |
| Axe Thrower | Ranged Fighter | throwing axes; heavy projectile impact and shield disruption | No melee axe kit or healing | Storm of Returning Axes: a rotating axe barrage that punishes every exposed target |
| Crossbowman | Ranged Fighter | crossbow use; reload discipline, penetration and pinning | No melee weapon kit or healing | Boltstorm Formation: a coordinated penetrating volley |
| Pistolier | Ranged Fighter | single-pistol technique; quick draw, measured shots and recoil control | No melee skills or healing | First Draw, Last Word: a perfect draw sequence against marked hostiles |
| Musketeer | Ranged Fighter | musket volleys; formation fire, bayonet-distance control and reload timing | No healing or magic artillery | Grand Volley: synchronised musket fire across the visible enemy line |
| Archer | Ranged Fighter | general bow mastery; rapid shots, precision and arrow control | No melee or healing | Rain of True Arrows: a controlled storm of arrows across multiple marked foes |
| Longbowman | Ranged Fighter | longbow range and draw power; armour-piercing distance shots | No melee or healing | Far Horizon: a single extreme-range shot that pierces a line of targets |
| Shortbow Skirmisher | Ranged Fighter | mobile shortbow combat; quick releases and evasive firing | No melee or healing | Moving Rain: maintain a relentless moving volley while never holding position |
| Composite Bowman | Ranged Fighter | composite-bow force; flexible draw, punch-through and rapid release | No melee or healing | Composite Cataclysm: a full-draw shot that fractures a defensive line |
| Harpooner | Ranged Fighter | harpoon throws; tether, drag and anchor control | No melee or healing | Leviathan's Hook: impale and drag a chosen target through a lethal firing lane |
| Blowgunner | Ranged Fighter | blowgun darts; toxins, silence and subtle precision | No melee or healing | Breath of Stillness: a near-silent dart sequence that shuts down marked targets |
| Rifleman | Ranged Fighter | rifle marksmanship; stable aim, penetration and controlled fire | No melee or healing | Dead-Stable Line: a piercing rifle shot through every aligned target |
| Grenadier | Ranged Fighter | hand-thrown explosives; blast placement, fragmentation and area denial | No melee or healing | Saturation Pattern: blanket a chosen zone with a timed explosive sequence |
| Marksman | Ranged Fighter | precision marksmanship; weak-point shots and target prioritisation | No melee or healing | One Breath, Many Hearts: precision shots chain through a sequence of marked weak points |
| Crossbow Sniper | Ranged Fighter | patient crossbow sniping; penetration, setup and single-shot certainty | No melee or healing | Bolt Beyond Guard: a perfectly placed bolt that ignores ordinary cover and armour gaps |
| Javelin Master | Ranged Fighter | master javelin trajectories; repeated throws, pins and line control | No melee or healing | Spearfall: a field-spanning javelin storm with a guaranteed central hit |
| Chakram Fighter | Ranged Fighter | returning circular blades; multi-angle throws and orbiting trajectories | No melee or healing | Orbit of Severance: a ring of chakrams that repeatedly cuts all marked targets |
| Dual Pistol Shooter | Ranged Fighter | paired pistols; alternating volleys, crossfire and rapid target switching | No melee or healing | Twin-Horizon Barrage: converging crossfire from both firing hands |
| Sharpshooter | Ranged Fighter | elite precision shooting; focus, aim windows and devastating single shots | No melee or healing | Perfect Sightline: every shot through one chosen sightline strikes its target |
| Bombardier | Ranged Fighter | heavy bombardment; explosive arcs, blast timing and area suppression | No melee or healing | Siegefall: a chained bombardment that reshapes a large combat zone |
| Repeater Gunner | Ranged Fighter | repeating firearms; sustained fire, heat and suppression | No melee or healing | Endless Magazine: a sustained firing domain that pins multiple enemies |
| Deadeye | Ranged Fighter | single-shot certainty; target analysis and critical precision | No melee or healing | The Last Sight: select one visible target and land a devastating assured shot |
| Artillery Specialist | Ranged Fighter | long-range artillery; trajectory calculation and zone saturation | No melee or healing | Coordinates of Ruin: a precisely targeted artillery strike across a large area |
| Demolitionist | Ranged Fighter | structural explosives; chained charges, breaches and controlled collapse | No melee or healing | Total Demolition: a staged detonation sequence that devastates a chosen zone |
| Phantom Marksman | Ranged Fighter | ethereal precision shots; phasing projectiles and impossible angles | No melee or healing | Shot From Nowhere: fire from several displaced angles in one instant |
| Master Bombardier | Ranged Fighter | advanced explosive craft; timed payloads and multi-stage blast patterns | No melee or healing | Grand Ordnance: a carefully sequenced battlefield-wide explosive pattern |
| Death's Reach | Ranged Fighter | extreme-distance execution shooting; mark, wait and strike from beyond response range | No melee or healing | Beyond the Worldline: one lethal shot from the farthest valid sightline |
| Gunslinger | Ranged Fighter | pistols, rapid draws and trick shots; movement-linked firing | No melee or healing | Sixfold Last Draw: a perfect multi-target draw sequence with no wasted shot |
| Apprentice Mage | Mage | foundational arcane bolts, shaping and disciplined spell control | No physical weapon damage and no healing | Arcane Graduation: turn every prepared spell into one convergent arcane strike |
| Fire Caster | Mage | direct fire spells; ignition, flame arcs and burning pressure | No physical damage or healing | Sunheart Eruption: a catastrophic fire domain that consumes the battlefield |
| Frost Caster | Mage | ice magic; shards, freezing fields and brittle shatter effects | No physical damage or healing | Absolute Winter: freeze the battlefield's movement and shatter the frozen field |
| Storm Caster | Mage | storm and lightning magic; chaining arcs and charged air | No physical damage or healing | Eye of the Worldstorm: a storm domain that chains lightning through every hostile |
| Earth Caster | Mage | earth shaping; stone spikes, walls and crushing pressure | No physical damage or healing | Continental Rupture: raise and fracture the battlefield with earth magic |
| Water Caster | Mage | water shaping; pressure jets, currents and crushing waves | No physical damage or healing | Abyssal Tide: drown the field in a crushing magical tide |
| Arcane Student | Mage | pure arcane geometry; bolts, barriers and formula control | No physical damage or healing | Perfect Equation: solve and release a single overwhelming arcane formula |
| Necromantic Acolyte | Mage | minor necromancy; grave energy, spectral hands and curse marks | No physical damage or healing | First Grave: call a spectral host to overwhelm all marked enemies |
| Pyromancer | Mage | advanced flame shaping; explosions, firestorms and ignition chains | No physical damage or healing | Worldfire: turn the combat area into a sustained inferno |
| Cryomancer | Mage | advanced ice shaping; prisons, frozen lances and shatter control | No physical damage or healing | Glacial Prison: seal hostile movement in an absolute frozen domain |
| Electromancer | Mage | lightning shaping; conduction, chaining and paralysis | No physical damage or healing | Heaven's Circuit: chain one vast lightning circuit through the enemy force |
| Geomancer | Mage | earth magic; terrain pillars, fault lines and stone constructs | No physical damage or healing | Living Mountain: raise a moving stone domain that crushes hostile positions |
| Hydromancer | Mage | water magic; pressure, mist, currents and water constructs | No physical damage or healing | World Ocean: create an oceanic pressure field that controls the entire combat space |
| Windcaller | Mage | wind magic; cutting gusts, vacuum pockets and trajectory control | No physical damage or healing | Breath of the Firmament: command every current of air in a battlefield-wide storm |
| Shadow Caster | Mage | shadow magic; bolts, binding darkness and visibility distortion | No physical damage or healing | Nightfall Beyond Night: extinguish light and attack through connected shadows |
| Spirit Caller | Mage | spirit magic; spectral bolts, bindings and temporary spirit manifestations | No physical damage or healing | Spirit Procession: unleash a procession of spectral entities against marked enemies |
| Elementalist | Mage | multi-element magic; switch elements to exploit resistance and status | No physical damage or healing | Primal Convergence: combine elemental forces into one convergent catastrophe |
| Battle Mage | Mage | combat spellcraft; rapid offensive spells and self-directed arcane reinforcement | No physical weapon damage and no healing | War-Sorcery Engine: cast a chained sequence of battle spells without a gap |
| Arcanist | Mage | arcane structures, glyphs and formulae; calculated spell effects | No physical damage or healing | Grand Arcanum: inscribe a vast spell matrix and trigger it at once |
| Necromancer | Mage | death magic; spectral assault, soul bindings and undead manifestations | No physical damage or healing | Kingdom of the Dead: flood the battlefield with a temporary necromantic dominion |
| Summoner | Mage | conjuration; call magical entities and coordinate their attacks | No physical weapon damage or healing | Thousandfold Calling: summon a unique overwhelming host for one decisive battle |
| Blood Mage | Mage | blood magic; spend caster HP for powerful offensive spells and bindings | No physical weapon damage or healing; HP cost is central to the discipline | Crimson Genesis: convert the caster's vitality into a devastating blood domain |
| Curse Weaver | Mage | curse magic; marks, afflictions, delayed triggers and compounding weakness | No physical damage or healing | Thread of Ruin: link all marked enemies so every curse cascades between them |
| Rune Mage | Mage | rune arrays; prepared sigils, spell traps and precise detonations | No physical damage or healing | Runic Worldscript: inscribe a battlefield rune that triggers an ordered chain of effects |
| Spellblade | Mage | magical blade constructs and spell-shaped edges; all damage is Magic-based | No physical weapon damage or healing; blade visuals remain magical | Blade of the Written Law: manifest an arcane blade that cuts through magical laws |
| Void Mage | Mage | void magic; spatial collapse, erasure pulses and silence | No physical damage or healing | Absolute Null: create a bounded void that consumes hostile magic and space |
| Soul Reaper | Mage | soul magic; soul marks, drain and spectral scythes | No physical damage or healing | Harvest of Names: reap the souls of marked enemies in a single sweeping rite |
| Archmage | Mage | supreme arcane breadth; high-order formulas and spell chaining | No physical damage or healing | Archmage's First Principle: rewrite the active magical conditions of the battlefield |
| Elemental Sovereign | Mage | elemental authority; command and combine element-specific domains | No physical damage or healing | Sovereign Elemental World: impose a chosen element as the battlefield's ruling law |
| Worldbreaker | Mage | catastrophic magic; reality pressure, spatial fracture and world-scale attacks | No physical damage or healing | Worldbreak: rupture the battlefield's structure with a bounded reality-ending spell |
| Field Medic | Healer | fast battlefield triage; stabilise, bandage and restore wounded allies | No offensive weapon damage or mage artillery | Mass Casualty Protocol: stabilise and restore the entire allied line in one decisive triage |
| Herbalist | Healer | herbal remedies; restorative brews, antidotes and regeneration | No physical attacks or elemental mage nukes | Garden of Renewal: create a healing field of restorative flora |
| First Aid Adept | Healer | immediate first aid; stop bleeding, restore function and prevent downing | No offensive attacks | Hands That Refuse: prevent allied deaths and restore the most critical wounded |
| Novice Cleric | Healer | basic sacred restoration; cleansing and protective blessings | No physical weapon skills or offensive mage pool | First Benediction: a broad sacred blessing that restores and shields allies |
| Life Acolyte | Healer | early life magic; vitality transfer, regeneration and stabilisation | No physical damage or unrelated elemental attacks | Pulse of First Life: return vitality to every wounded ally |
| Chirurgeon | Healer | surgical precision; wound treatment, fracture repair and emergency recovery | No combat weapon attacks or offensive spells | The Perfect Operation: instantly repair the gravest wounds in the allied party |
| Wound Tender | Healer | ongoing wound care; pain relief, recovery over time and injury control | No physical attacks or mage damage | Mercy Without End: remove severe wounds and maintain continuous regeneration |
| Vitalist Apprentice | Healer | vitality manipulation; restore HP, stamina and life-force stability | No offensive damage skills | Vitality Cascade: flood the party with renewed life and endurance |
| Medic | Healer | trained battlefield medicine; efficient triage and multi-target recovery | No physical attacks or offensive spells | Field Hospital: establish a temporary field hospital that continuously restores allies |
| Priest | Healer | prayer and divine restoration; blessings, cleansing and protection | No weapon damage kit or dark mage attacks | Divine Intercession: prevent a lethal outcome and restore the chosen ally |
| Druidic Healer | Healer | nature-based restoration; roots, herbs and living regeneration | No physical weapon damage or offensive elemental nukes | Worldtree Sanctuary: grow a living sanctuary that heals and shelters all allies |
| Restoration Mage | Healer | pure restoration magic; potent healing, shields and magical cleansing | No physical damage or offensive mage kit | Restoration Beyond Death: restore all allies to fighting condition and remove severe afflictions |
| Purifier | Healer | purification; remove curses, poisons and hostile conditions | No physical attacks or generic damage magic | Absolute Purge: cleanse the party and erase hostile status effects in a wide field |
| Spirit Healer | Healer | spirit-guided recovery; soul repair and protective spirit wards | No physical weapon attacks or offensive spirit mage pool | Choir of Returning Souls: restore fallen allies within the battle's valid recovery rules |
| Regenerator | Healer | continuous tissue and vitality restoration; regeneration and resilience | No offensive weapon or spell damage | Everlasting Renewal: grant extreme regeneration to all allies for a finite duration |
| Bone Mender | Healer | skeletal repair; fractures, structure and physical recovery | No physical attacks or mage artillery | Sculptor of Life: repair broken bodies and restore structural integrity |
| Cleric | Healer | mature divine healing; restoration, warding and cleansing | No physical weapon damage or unrelated offensive spells | Sanctuary Absolute: a powerful sanctuary that protects and restores the whole party |
| Life Weaver | Healer | weave vitality between allies; redirect healing and distribute recovery | No offensive weapon or magic damage | Tapestry of Life: link all allies and distribute healing wherever it is needed |
| High Medic | Healer | expert medical triage; large-scale recovery and injury treatment | No physical attacks or offensive spellcasting | Grand Triage: resolve every critical wound and restore a broad allied group |
| Plague Doctor | Healer | medical toxins and antidotes; remove disease, poison and infection while sustaining allies | No physical weapon attacks or pure destructive mage pool | Black-and-White Remedy: convert hostile disease effects into restorative recovery |
| Soul Healer | Healer | soul restoration; mend spiritual damage and clear soul-afflictions | No physical attacks or necromantic offensive damage | Soul's Homecoming: restore a chosen fallen ally's spirit and return them to battle |
| Resurrectionist | Healer | revival rites; recover downed allies and prevent permanent loss in combat | No physical attacks or offensive magic | Second Dawn: revive all eligible fallen allies under the battle's revival limits |
| Nature's Hand | Healer | living nature restoration; pollen, roots, sap and natural recovery | No weapon damage or destructive elemental spells | Mother's Green World: a living restorative domain that continuously mends allies |
| Blood Healer | Healer | blood transfusion and vitality exchange; powerful healing with HP trade-offs | No physical weapon attacks or generic blood-mage damage kit | Blood Covenant: restore allies by redistributing a large, explicitly costed pool of vitality |
| High Priest | Healer | supreme sacred restoration; mass cleansing, blessing and protection | No physical damage or generic attack spells | Heaven's Mercy: a battlefield-wide divine restoration and protection rite |
| Saint | Healer | miraculous healing; protection from death and extraordinary recovery | No weapon damage or offensive mage attacks | Miracle of the Living: reverse a decisive allied defeat within explicit battle limits |
| Life Sage | Healer | life theory; precision healing, vitality efficiency and complete restoration | No physical attacks or offensive spells | Origin of Life: restore allies and renew their life-force beyond ordinary healing |
| Miracle Worker | Healer | improbable saves; emergency revival and status reversal | No physical damage or mage artillery | The Impossible Answer: reverse one otherwise decisive combat outcome for the allies |
| Soul Redeemer | Healer | soul release and redemption; recover corrupted or damaged spirits | No physical attacks or curse damage | Redemption of Every Soul: free and restore every eligible allied soul in the battle |
| Avatar of Life | Healer | embodied life force; supreme healing aura and regeneration | No physical weapon attacks or offensive mage kit | Avatar's World of Spring: impose a life domain that restores and protects allies |
| The Blessed One | Healer | transcendent blessing; protection, recovery and miraculous intervention | No physical attacks or unrelated offensive magic | Blessing Beyond Fate: grant the party a short, extraordinary reprieve from defeat |
| Standard Bearer | Support | banner positioning; rally, formation signals and morale anchors | No healing role or weapon-damage rotation | Banner of the Last Advance: the banner becomes an unbreakable rally point |
| War Drummer | Support | battle rhythm; tempo buffs, timing disruption and cadence control | No healing or physical damage kit | Drumbeat of the End: impose a battle rhythm that synchronises every allied action |
| Encourager | Support | morale and courage; rally fear, restore resolve and strengthen allies | No physical damage or destructive mage spells | Courage Without End: remove fear and amplify allied commitment for a decisive window |
| Hex Acolyte | Support | minor hexes; weakness marks, bad-luck effects and enemy disruption | No healing or physical weapon attacks | Hex of the Forsaken: bind a marked enemy group under compounding misfortune |
| Intimidator | Support | fear and coercion; frighten, interrupt and scatter hostile resolve | No healing or physical damage kit | Terror Made Real: a fear domain that collapses enemy coordination |
| Distractor | Support | misdirection; decoys, false targets and attention control | No healing or weapon damage | One Hundred False Selves: fill the field with convincing false positions and misdirect every hostile |
| Snare Setter | Support | field snares; roots, movement denial and prepared control zones | No healing or physical attack rotation | Web of the Unseen: lay a vast control network across the combat field |
| Signal Caller | Support | signals and coordination; target marking, timing and movement orders | No healing or direct damage focus | Perfect Signal: coordinate every ally into one perfectly timed action sequence |
| War Priest | Support | battle liturgy; morale, protection and enemy suppression through sacred rites | No physical damage or dedicated healer pool | Litany of the Unbroken: establish a sacred battle cadence that empowers and protects allies |
| Tactician | Support | battlefield analysis; order changes, vulnerabilities and tactical prediction | No healing or personal damage rotation | Checkmate Formation: constrain enemy options and coordinate a decisive allied trap |
| Banner Knight | Support | martial banner leadership; guard-linked buffs and formation protection | No healing or mage artillery | Standard of the Iron Host: the banner projects a protective command field |
| Curse Caster | Support | curses and lingering debuffs; weaken, mark and suppress hostile actions | No physical weapon damage or healing | Curse of the Empty Crown: strip a chosen foe group of its defining combat advantages |
| Enfeebler | Support | weakening effects; reduce enemy force, accuracy and resolve | No healing or weapon damage | The Frailty Principle: make enemy strength collapse across a defined field |
| Fearmonger | Support | psychological warfare; stack fear and trigger rout behaviour | No healing or direct physical attacks | Nightmare Procession: force the enemy line to confront its own fears |
| Entangler | Support | binding magic and field control; roots, vines and movement denial | No healing or weapon attacks | Thousand Roots: the battlefield itself binds every hostile position |
| Illusionist | Support | illusions; false terrain, decoys, concealment and target confusion | No healing or direct damage weapon kit | The Untrue World: replace perceived battlefield positions with a controlled illusion field |
| Battle Commander | Support | group command; coordinated bursts, formation shifts and ally timing | No healing or personal damage rotation | Grand Command: issue a sequence of allied commands that resolves as one coordinated manoeuvre |
| Enchanter | Support | weapon and armour enchantment; empower allies and weaken hostile equipment | No healing or weapon-damage focus | Enchantment of the First Forge: temporarily rewrite allied equipment with powerful enhancements |
| Spirit Conductor | Support | conduct spirit forces; link allies, disrupt enemies and guide spiritual effects | No healing or physical weapon attacks | Spirit Orchestra: command a host of spirits to empower allies and bind foes |
| Doom Weaver | Support | doom marks and delayed consequences; prepare triggers and punish actions | No healing or physical attacks | Doom's Final Thread: every prepared mark resolves together against its target |
| Plague Binder | Support | spread and contain plague effects; infection links and debuff propagation | No healing or weapon attacks | Pestilence Network: link hostile targets so afflictions spread through their ranks |
| Suppressor | Support | suppress hostile abilities; silence, interrupt and reduce action opportunities | No healing or physical weapon damage | Silence of the Battlefield: shut down hostile skill use within a bounded suppression domain |
| Gravity Controller | Support | gravity manipulation; pin, pull, slow and distort positions | No healing or physical weapon attacks | Event Horizon: impose a gravity well that controls movement and compresses hostiles |
| Battlefield Shaper | Support | terrain control; create barriers, lanes, hazards and cover | No healing or direct weapon damage | Rewrite the Field: reshape a large part of the combat arena to favour allies |
| Grand Enchanter | Support | high-order enchantment; layered ally enhancements and enemy gear suppression | No healing or direct weapon attacks | Grand Enchantment: sustain a multi-layer enchantment lattice across the party |
| Master Hexer | Support | complex curses; linked hexes, escalation and conditional punishment | No healing or physical damage skills | Hexed Causality: link curse conditions so one hostile action triggers several punishments |
| War Controller | Support | battlefield command and denial; orders, suppression and action control | No healing or physical damage rotation | The War Engine: take command of a bounded field and dictate its tactical tempo |
| Archon of Command | Support | supreme command authority; coordinated orders and ally action amplification | No healing or personal attack rotation | Archon's Decree: issue one absolute battlefield command with powerful but bounded effects |
| Grand Manipulator | Support | manipulate enemy intentions; feints, forced target shifts and confusion | No healing or weapon damage | Puppet Strings: seize control of hostile targeting and movement for a brief domain |
| Fate Weaver | Support | fate manipulation; probability marks, outcome redirection and conditional triggers | No healing or physical weapon damage | Worldline of the Chosen: choose a favourable outcome branch for a decisive allied action |

**Original catalogue audit:** 185 classes (the approved extension and current canonical inventory are recorded below). Category counts: Tank 31; Physical Fighter 32; Ranged Fighter 31; Mage 30; Healer 31; Support 30. The identity above is the source for per-class active/passive/ultimate authoring and theme/resource validation tests.

## Skill naming, descriptions, and target-range display

- Every class skill has a concise, standalone name for the actual technique or benefit. Do not prepend the class name or broad discipline and do not append a decorative class-focus label. Avoid filler distinctions such as "Technique" and "Master Form" when they do not describe a mechanically distinct action.
- Every active and ultimate description is written for that definition's mechanics, not copied from the class's general identity paragraph. State its attack, spell, healing, shield, control or domain behavior and the relevant status/chance/duration/value.
- Every non-self-targeting active and ultimate explicitly states its existing maximum target range in tiles. Self-targeting skills and passive skills do not receive a tile-range sentence.
- Passive descriptions state their actual recorded modifier and magnitude. Ultimate descriptions state their real target scope and signature mechanic. Descriptive improvements do not alter skill IDs or mechanics.


## Individually authored Adventurer stat identities

The original class profile catalogue contained **185 individually authored stat identities** in `class-skill-profiles.js`. Every profile defines all five individual stat ranks — Magic, Mana, Body, Power, and Knowledge — and a complete five-stat investment priority. These values are authored class by class from the class's actual Active, Passive, and Ultimate techniques, effect magnitudes, resource demands, tactical focus, and written identity. They are not generated from the six broad class categories or a shared category template.

Aura Knight's current approved upper-rank profile is **Magic C, Mana S, Body S, Power S, Knowledge D**, giving it three S-ranked stats and an overall S+ rank. The overall rank is not copied from class rank: it is derived from the second-highest of the five stat ranks, with the existing S+, SS, and SSR extensions retained. A single S and an A therefore produces overall A; two S stats produce overall S.

When a new Adventurer is generated, it receives the selected class's five authored stat baselines. At level-50 specialization, the new class supplies its individually authored baselines while any higher earned stat rank, lifetime stat investment, partial progress, and remaining SP are retained. No unrelated stat is artificially promoted to class rank and no earned investment is erased. The non-catalogue F-rank population fallback remains five F stats; the special government-head role keeps its separately defined S/S/A/A/A profile.

Stat roles are deliberately distinct: Power drives physical damage, attack speed, and cooldowns; Body drives movement, HP, stamina, stamina recovery, and AP; Magic drives magical damage/healing output and the intensity of control, buff, and debuff effects; Mana drives mana pool/recovery and applied effect duration; Knowledge drives information/reveal capability and stealth strength/detection. The class-specific investment priority is also the automatic Adventurer Veterancy SP allocation order.

## Approved upper-rank class extension — 2026-12-29

The canonical class catalogue now contains **271 unique classes**: the prior 240-class inventory (185 original classes, 29 new S+ identities, 18 SS identities, seven SSR identities, and Black Swordsman as one new S-rank identity; Aura Knight is promoted to S+) plus the 31 approved new S-rank identities. The 31 additions are appended by the additive `GameClassCatalogueExtension` after either the remote 240-row compressed catalogue or its bundled 240-row offline fallback is decoded. The compressed source remains the prior 240-row base; the live and test catalogues must contain 271 rows.

Every one of the 271 classes has an individually authored five-stat profile and five-stat investment priority, plus ten Active skills, ten Passives, and five class Ultimates. The new S-rank classes also have unique weapon preferences, descriptive class temperaments, and individually tuned AI playstyles and skill preferences. The S+/SS/SSR ranks extend the class-rank ladder; individual stat ranks remain F through S. The character's overall rank is still calculated from its individual stats, not copied from the class rank. No class rank guarantees that all five stats share that rank.

The new S-rank addition is exactly five Tank, five Physical Fighter, five Ranged Fighter, five Mage, five Healer, and six Support identities. Their approved names, categories and themes are: **Titan Bastion, Beskar Duelguard, Dragon Guard, Spartan Centurion, Oni Ironwall** (Tank); **Demon-Breath Swordsman, Dragon Fist Adept, Moonlit Ronin, Titan Breaker, Phantom Thief** (Physical Fighter); **Deadeye Gunslinger, Spirit Bow Sniper, Quickdraw Outlaw, Explosive Marksman, Pirate Sharpshooter** (Ranged Fighter); **Alchemy Savant, Psychic Prodigy, Cursed Sorcerer, Solar Magus, Blood Rune Witch** (Mage); **Chakra Physician, White Mage, Jade Physician, Shrine Purifier, Combat Chirurgeon** (Healer); **Geass Strategist, Puppetmaster Tactician, Conqueror Marshal, Hex General, Battlefield Oracle, Shadow Broker** (Support).

The 31 class profiles are individually authored in `class-skill-profiles.js`: starting Magic/Mana/Body/Power/Knowledge ranks and their investment priority; ten named Actives, ten named Passives and five named Ultimates; existing weapon-type preferences; class personality/temperament; and a separate AI playstyle spanning formation, movement, action selection, target selection, survival, teamwork, tactics and skill preferences. Pop-culture references inform names, tone, weapon choice and existing-effect combinations only; they do not introduce franchise-specific rules.

## General dual wielding

- The right hand is the default/main hand. Existing `equipment.weapon` and `equipment.staff` values remain the legacy right-hand fallback; `mainHand` may be used as the explicit modern right-hand slot.
- Ordinary attacks and skills use the right hand unless a skill explicitly declares `weaponHand: "left"` and a compatible `requiredWeaponType`. A missing or mismatched off-hand item makes that skill unavailable; it must not fall back to the right hand.
- When both hands contain a weapon or staff, each item's own effective rating is reduced by 35% (65% remains). The ratings are never summed. A skill uses only the selected hand's rating.
- Dual wield applies the existing -10 percentage-point accuracy and -20% tracking penalties to physical, ranged, and magical attacks. Healing and magical output are not exempt from the equipment penalty.
- Staff-based magical damage, healing, and shields use one selected staff multiplier only. When both hands contain staffs, the selected staff is individually reduced to 65%; the second staff is not added to the result.
- Single-hand equipment retains its full rating and incurs no dual-wield penalty. The optional off-hand field is additive and requires no save migration.

## Healer recovery, resurrection, and shields

Non-SSR Healers may restore HP, stabilize characters, recover downed allies, prevent an imminent death state, cleanse conditions, and repair injuries/body parts. Those recovery effects do not resurrect a character whose canonical state is truly dead or defeated. True resurrection of dead/defeated characters is restricted to the SSR Divine Sacred Beast's approved resurrection mechanic. A shield created by a Healer lasts exactly one turn. Before S rank, its target scope may be self, one ally, or up to three allies; party-wide shielding requires S rank or above.

## SSR class mechanics

SSR classes are the only classes authorized to use the following bespoke mechanics. They must resolve through canonical combat, status, resource, equipment, death, XP, save, and world-battle paths.

- **Shadow Monarch:** extract eligible defeated creatures as Shadows; retain the unsummoned and active pools; pay the higher full-summon cost to deploy unsummoned Shadows; on Shadow defeat, pay the lower restoration cost to restore at 35% HP, or return it to the unsummoned pool when unaffordable. Active Shadows contribute to world-autoresolve power and their resulting state returns to the owning Monarch.
- **Seal Knight of the Throne:** five distinct Throned effects, including downed-only revival, fear/retreat, hostile-only execution, party protection, and Moon God phase progression. Its temporary wider skill access is conditioned on an opposing active unit having more total invested stat points.
- **Divine Sacred Beast:** temporary Divine Wolf form with stored/restored equipment, one-turn Aegis/Pack Aegis, Banish Undead, injury recovery, and SSR true resurrection.
- **Tang Sect:** Blue Grass control scaling capped at 50%, a one-time 35%-HP free revival, and the four-turn Time Freeze.
- **Arbiter of the Covenant:** five distinct guaranteed-hit domains and meaningful restrictions, including target-lock behavior and the Equal Sacrifice attack restriction.
- **Sword God:** consecutive-hit pressure is tied to one target and resets on a target change or two idle turns; Cleave is the class's decisive finisher.
- **Menace:** Pistol/Axe dual-wield loadout, defensive dodge/parry advantage, and Stamina-only class skills.


## Approved 31 S-rank Adventurer classes — 2026-12-29

All 31 entries below are class rank **S**. Each has exactly two S-ranked starting stats; the other three are below S and retain their individual identity emphasis. Starting ranks are in the order **Magic / Mana / Body / Power / Knowledge**. Investment order is written first-to-last. Weapon preferences use existing catalogue weapon types only.

| Category | Class | Starting ranks | SP priority | Preferred weapons | Temperament / combat identity |
|---|---|---|---|---|---|
| Tank | Titan Bastion | F / D / S / S / C | Body → Power → Knowledge → Mana → Magic | War Hammer, Sword and Shield, Great Axe | Stoic, protective, immovable; absorbs pressure and counters |
| Tank | Beskar Duelguard | F / D / C / S / S | Knowledge → Power → Body → Mana → Magic | Sword and Shield, Long Sword, Spear | Disciplined, watchful, loyal; parries and intercepts |
| Tank | Dragon Guard | C / F / S / S / D | Body → Power → Magic → Knowledge → Mana | Spear, Sword and Shield, Long Sword | Proud, courageous, protective; spear reach and guardian counters |
| Tank | Spartan Centurion | F / D / C / S / S | Knowledge → Power → Body → Mana → Magic | Sword and Shield, Spear, War Hammer | Disciplined, dutiful, analytical; formation captain |
| Tank | Oni Ironwall | F / D / S / S / C | Body → Power → Knowledge → Mana → Magic | War Hammer, Great Axe, Mace | Stubborn, intimidating, honourable; heavy guard breaks and retaliation |
| Physical Fighter | Demon-Breath Swordsman | F / D / C / S / S | Power → Knowledge → Body → Mana → Magic | Katana, Long Sword | Focused, compassionate, courageous; fast sword forms and burning/rending cuts |
| Physical Fighter | Dragon Fist Adept | D / F / S / S / C | Power → Body → Knowledge → Magic → Mana | Martial Gauntlet | Competitive, honourable, energetic; unarmed combinations and pressure points |
| Physical Fighter | Moonlit Ronin | F / D / C / S / S | Knowledge → Power → Body → Mana → Magic | Katana, Long Sword | Quiet, honourable, observant; precise parries and single-target counters |
| Physical Fighter | Titan Breaker | F / D / S / S / C | Power → Body → Knowledge → Mana → Magic | Great Axe, War Hammer, Great Sword | Fearless, stubborn, analytical; weakpoint and armor-breaking specialist |
| Physical Fighter | Phantom Thief | D / F / C / S / S | Knowledge → Power → Body → Magic → Mana | Dagger, Katana, Martial Gauntlet | Clever, theatrical, daring; stealth, feints and exposed-target attacks |
| Ranged Fighter | Deadeye Gunslinger | F / D / C / S / S | Knowledge → Power → Body → Mana → Magic | Pistol, Rifle | Quiet, confident, patient; precision marksman |
| Ranged Fighter | Spirit Bow Sniper | F / D / C / S / S | Knowledge → Power → Body → Mana → Magic | Great Bow, Recurve Bow | Serene, observant, disciplined; long-range quarry tracking |
| Ranged Fighter | Quickdraw Outlaw | F / D / C / S / S | Power → Knowledge → Body → Mana → Magic | Pistol, Rifle | Daring, irreverent, adaptable; mobile quickdraw and interruption |
| Ranged Fighter | Explosive Marksman | F / D / C / S / S | Knowledge → Power → Body → Mana → Magic | Rifle, Pistol | Bold, inventive, calculating; existing ordnance and blast placement |
| Ranged Fighter | Pirate Sharpshooter | F / D / C / S / S | Power → Knowledge → Body → Mana → Magic | Pistol, Recurve Bow, Rifle | Cheerful, daring, loyal; adaptable shipboard sharpshooting |
| Mage | Alchemy Savant | S / C / D / F / S | Magic → Knowledge → Mana → Body → Power | Staff, Wand | Curious, exacting, analytical; earth/fire formula-themed spells |
| Mage | Psychic Prodigy | S / S / D / F / C | Magic → Mana → Knowledge → Body → Power | Staff, Wand | Intense, empathetic, introspective; magical pressure and control |
| Mage | Cursed Sorcerer | S / C / D / F / S | Magic → Knowledge → Mana → Body → Power | Staff, Wand | Sardonic, calculating, severe; curses, hexes and suppression |
| Mage | Solar Magus | S / S / D / F / C | Magic → Mana → Knowledge → Body → Power | Staff, Wand | Hopeful, bold, passionate; radiant fire magic and blinding |
| Mage | Blood Rune Witch | S / C / D / F / S | Magic → Knowledge → Mana → Body → Power | Staff, Wand | Solemn, cunning, meticulous; Mana-costed blood-themed spells |
| Healer | Chakra Physician | S / D / S / F / C | Body → Magic → Knowledge → Mana → Power | Staff, Wand | Calm, decisive, compassionate; precise treatment and downed recovery |
| Healer | White Mage | S / S / D / F / C | Magic → Mana → Knowledge → Body → Power | Staff, Wand | Gentle, hopeful, steadfast; healing, cleansing and one-turn wards |
| Healer | Jade Physician | C / S / D / F / S | Knowledge → Mana → Magic → Body → Power | Staff, Wand | Patient, wise, nurturing; herbal recovery and poison cleansing |
| Healer | Shrine Purifier | S / C / D / F / S | Knowledge → Magic → Mana → Body → Power | Staff, Wand, Sword and Shield | Serene, vigilant, principled; curse and condition purification |
| Healer | Combat Chirurgeon | D / C / S / F / S | Body → Knowledge → Mana → Magic → Power | Staff, Wand, Sword and Shield | Practical, calm, dutiful; field triage and injury repair |
| Support | Geass Strategist | S / C / D / F / S | Knowledge → Magic → Mana → Body → Power | Staff, Wand, Sword and Shield | Brilliant, theatrical, calculating; marks, suppression and command |
| Support | Puppetmaster Tactician | S / C / D / F / S | Knowledge → Magic → Mana → Body → Power | Dagger, Staff, Wand | Cunning, patient, theatrical; illusion and misdirection |
| Support | Conqueror Marshal | F / D / C / S / S | Knowledge → Power → Body → Mana → Magic | Sword and Shield, Long Sword, War Hammer | Charismatic, fearless, loyal; rally, intimidation and morale pressure |
| Support | Hex General | S / C / D / F / S | Knowledge → Magic → Mana → Body → Power | Staff, Wand | Severe, calculating, methodical; linked curses and suppression |
| Support | Battlefield Oracle | C / S / D / F / S | Knowledge → Mana → Magic → Body → Power | Staff, Wand, Recurve Bow | Wise, observant, measured; battlefield analysis and coordination |
| Support | Shadow Broker | C / F / D / S / S | Knowledge → Power → Magic → Body → Mana | Dagger, Recurve Bow, Wand | Reserved, suspicious, resourceful; covert information and exposure |

### Skill and balance boundaries for the 31 new classes

- Each profile contains **10 unique Active names, 10 unique Passive names, and 5 unique Ultimate names**. The existing skill builder supplies effect descriptions, current resource costs, BP costs, targeting and target-range text from those authored names, action types and existing effect fields.
- All 31 use only existing resources: HP, Stamina, Mana and BP. HP costs use the existing nonlethal default. No chakra, Haki, geass, puppet, alchemy, blood, rune, spirit-arrow, ammunition or other franchise-specific resource is added.
- All skill effects use statuses already in the canonical registry. New status IDs and custom status handlers are not permitted.
- All new Ultimates use the existing `standard_ultimate` resolver with one-target, self, all-allies or all-hostiles scopes. No new class-specific ultimate handler is introduced.
- Mages use spell/control/debuff skills only and do not heal. Healers use existing healing, cleansing, one-turn shields, injury repair and downed recovery; they cannot resurrect truly dead/defeated characters. Time stop, rewind, reversal or other time manipulation is not part of any new S-rank kit. True resurrection and time manipulation remain SSR-exclusive.
- Tank, Physical Fighter, Ranged Fighter and Support profiles keep their existing category restrictions. Weapon preferences point only at existing item types; they do not create or grant unavailable weapons.
- Every profile has an authored class temperament and distinct AI playstyle. Veterancy SP uses that class's own five-stat investment priority, and tactical action selection receives the class's individual playstyle/skill-preference data.
