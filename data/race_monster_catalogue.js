/* Race-locked summonable creature roster.
 * Loaded after data/monster_catalogue.js and before engine.js.
 * Creature size, kill XP, affinity, and randomized skill pools are defined per entry.
 */
(() => {
  "use strict";
  const catalog = window.GameMonsterCatalog;
  if (!catalog || !catalog.units || !catalog.characterTemplates) throw new Error("Base monster and character catalogues must load before race monster catalogue.");
  const roleTemplates = {
    rat: catalog.units.rat.playstyle,
    orc: catalog.units.orc.playstyle,
    bat: catalog.units.bat.playstyle,
    slime: catalog.units.slime.playstyle
  };
  const entries =   [
  {
    "id": "human_scout",
    "name": "Border Scout",
    "rank": "E",
    "role": "ranged",
    "race": "ancient_human",
    "raceSummonRequirement": "human",
    "creationRankRequirement": "E",
    "baseXP": 50,
    "bp": 5,
    "ap": 5,
    "hp": 22,
    "damage": 10,
    "size": 0.8,
    "icon": "🏹",
    "elementalAffinity": "air",
    "attackElement": "air",
    "description": "E-rank border scout bound to the human lineage.",
    "baseStats": {
      "hp": 22,
      "damage": 10,
      "defense": 3,
      "magic": 6,
      "speed": 65,
      "accuracy": 82,
      "evasion": 62,
      "size": 0.8,
      "physicalResistance": 0.1,
      "magicalResistance": 0.1,
      "crafting": 0.5
    },
    "skills": [],
    "skillList": [
      "Quick Shot",
      "Scout"
    ],
    "playstyleTemplate": "bat",
    "physicalResistance": 0.1,
    "magicalResistance": 0.1,
    "crafting": 0.5,
    "skillPools": {
      "passive": [
        {
          "id": "human_scout_passive_1",
          "name": "Air Affinity",
          "type": "passive"
        },
        {
          "id": "human_scout_passive_2",
          "name": "Border Scout Constitution",
          "type": "passive"
        },
        {
          "id": "human_scout_passive_3",
          "name": "Battle Instinct",
          "type": "passive"
        },
        {
          "id": "human_scout_passive_4",
          "name": "Keen Awareness",
          "type": "passive"
        },
        {
          "id": "human_scout_passive_5",
          "name": "Relentless Resolve",
          "type": "passive"
        }
      ],
      "active": [
        {
          "id": "human_scout_active_1",
          "name": "Quick Shot",
          "type": "active"
        },
        {
          "id": "human_scout_active_2",
          "name": "Scout",
          "type": "active"
        },
        {
          "id": "human_scout_active_3",
          "name": "Piercing Shot",
          "type": "active"
        },
        {
          "id": "human_scout_active_4",
          "name": "Rapid Volley",
          "type": "active"
        },
        {
          "id": "human_scout_active_5",
          "name": "Marked Target",
          "type": "active"
        },
        {
          "id": "human_scout_active_6",
          "name": "Suppressing Fire",
          "type": "active"
        },
        {
          "id": "human_scout_active_7",
          "name": "Focused Aim",
          "type": "active"
        },
        {
          "id": "human_scout_active_8",
          "name": "Elemental Bolt",
          "type": "active"
        },
        {
          "id": "human_scout_active_9",
          "name": "Scattershot",
          "type": "active"
        },
        {
          "id": "human_scout_active_10",
          "name": "Pinning Strike",
          "type": "active"
        }
      ],
      "ultimate": [
        {
          "id": "human_scout_ultimate_1",
          "name": "Border Scout: Starfall Barrage",
          "type": "ultimate"
        },
        {
          "id": "human_scout_ultimate_2",
          "name": "Horizon Piercer",
          "type": "ultimate"
        },
        {
          "id": "human_scout_ultimate_3",
          "name": "Tempest of Arrows",
          "type": "ultimate"
        },
        {
          "id": "human_scout_ultimate_4",
          "name": "Annihilation Volley",
          "type": "ultimate"
        },
        {
          "id": "human_scout_ultimate_5",
          "name": "Final Judgement",
          "type": "ultimate"
        }
      ]
    },
    "unlockedPassiveSkillIds": [
      "human_scout_passive_5"
    ],
    "unlockedActiveSkillIds": [
      "human_scout_active_8",
      "human_scout_active_2",
      "human_scout_active_7",
      "human_scout_active_1"
    ],
    "unlockedUltimateSkillIds": [],
    "creatureSkillPools": true
  },
  {
    "id": "human_footman",
    "name": "Footman",
    "rank": "D",
    "role": "melee",
    "race": "ancient_human",
    "raceSummonRequirement": "human",
    "creationRankRequirement": "D",
    "baseXP": 134,
    "bp": 20,
    "ap": 20,
    "hp": 38,
    "damage": 11,
    "size": 1.2,
    "icon": "⚔️",
    "elementalAffinity": "earth",
    "attackElement": "earth",
    "description": "D-rank footman bound to the human lineage.",
    "baseStats": {
      "hp": 38,
      "damage": 11,
      "defense": 8,
      "magic": 2,
      "speed": 58,
      "accuracy": 70,
      "evasion": 55,
      "size": 1.2,
      "physicalResistance": 0.1,
      "magicalResistance": 0.1,
      "crafting": 0.5
    },
    "skills": [],
    "skillList": [
      "Shield Bash",
      "Guarded Strike"
    ],
    "playstyleTemplate": "rat",
    "physicalResistance": 0.1,
    "magicalResistance": 0.1,
    "crafting": 0.5,
    "skillPools": {
      "passive": [
        {
          "id": "human_footman_passive_1",
          "name": "Earth Affinity",
          "type": "passive"
        },
        {
          "id": "human_footman_passive_2",
          "name": "Footman Constitution",
          "type": "passive"
        },
        {
          "id": "human_footman_passive_3",
          "name": "Battle Instinct",
          "type": "passive"
        },
        {
          "id": "human_footman_passive_4",
          "name": "Keen Awareness",
          "type": "passive"
        },
        {
          "id": "human_footman_passive_5",
          "name": "Relentless Resolve",
          "type": "passive"
        }
      ],
      "active": [
        {
          "id": "human_footman_active_1",
          "name": "Shield Bash",
          "type": "active"
        },
        {
          "id": "human_footman_active_2",
          "name": "Guarded Strike",
          "type": "active"
        },
        {
          "id": "human_footman_active_3",
          "name": "Rending Strike",
          "type": "active"
        },
        {
          "id": "human_footman_active_4",
          "name": "Crushing Blow",
          "type": "active"
        },
        {
          "id": "human_footman_active_5",
          "name": "Driving Assault",
          "type": "active"
        },
        {
          "id": "human_footman_active_6",
          "name": "Sweeping Cleave",
          "type": "active"
        },
        {
          "id": "human_footman_active_7",
          "name": "Relentless Rush",
          "type": "active"
        },
        {
          "id": "human_footman_active_8",
          "name": "Guardbreaker",
          "type": "active"
        },
        {
          "id": "human_footman_active_9",
          "name": "Savage Combo",
          "type": "active"
        },
        {
          "id": "human_footman_active_10",
          "name": "Counterattack",
          "type": "active"
        }
      ],
      "ultimate": [
        {
          "id": "human_footman_ultimate_1",
          "name": "Footman: Worldsplitter",
          "type": "ultimate"
        },
        {
          "id": "human_footman_ultimate_2",
          "name": "Apocalyptic Charge",
          "type": "ultimate"
        },
        {
          "id": "human_footman_ultimate_3",
          "name": "Sovereign Execution",
          "type": "ultimate"
        },
        {
          "id": "human_footman_ultimate_4",
          "name": "Cataclysmic Assault",
          "type": "ultimate"
        },
        {
          "id": "human_footman_ultimate_5",
          "name": "Endless Onslaught",
          "type": "ultimate"
        }
      ]
    },
    "unlockedPassiveSkillIds": [
      "human_footman_passive_2"
    ],
    "unlockedActiveSkillIds": [
      "human_footman_active_3",
      "human_footman_active_2",
      "human_footman_active_7",
      "human_footman_active_8"
    ],
    "unlockedUltimateSkillIds": [],
    "creatureSkillPools": true
  },
  {
    "id": "human_crossbow",
    "name": "Crossbowman",
    "rank": "D",
    "role": "ranged",
    "race": "ancient_human",
    "raceSummonRequirement": "human",
    "creationRankRequirement": "D",
    "baseXP": 130,
    "bp": 60,
    "ap": 60,
    "hp": 27,
    "damage": 13,
    "size": 0.6,
    "icon": "🏹",
    "elementalAffinity": "air",
    "attackElement": "air",
    "description": "D-rank crossbowman bound to the human lineage.",
    "baseStats": {
      "hp": 27,
      "damage": 13,
      "defense": 4,
      "magic": 7,
      "speed": 66,
      "accuracy": 82,
      "evasion": 62,
      "size": 0.6,
      "physicalResistance": 0.1,
      "magicalResistance": 0.1,
      "crafting": 0.5
    },
    "skills": [],
    "skillList": [
      "Piercing Bolt",
      "Take Aim"
    ],
    "playstyleTemplate": "bat",
    "physicalResistance": 0.1,
    "magicalResistance": 0.1,
    "crafting": 0.5,
    "skillPools": {
      "passive": [
        {
          "id": "human_crossbow_passive_1",
          "name": "Air Affinity",
          "type": "passive"
        },
        {
          "id": "human_crossbow_passive_2",
          "name": "Crossbowman Constitution",
          "type": "passive"
        },
        {
          "id": "human_crossbow_passive_3",
          "name": "Battle Instinct",
          "type": "passive"
        },
        {
          "id": "human_crossbow_passive_4",
          "name": "Keen Awareness",
          "type": "passive"
        },
        {
          "id": "human_crossbow_passive_5",
          "name": "Relentless Resolve",
          "type": "passive"
        }
      ],
      "active": [
        {
          "id": "human_crossbow_active_1",
          "name": "Piercing Bolt",
          "type": "active"
        },
        {
          "id": "human_crossbow_active_2",
          "name": "Take Aim",
          "type": "active"
        },
        {
          "id": "human_crossbow_active_3",
          "name": "Piercing Shot",
          "type": "active"
        },
        {
          "id": "human_crossbow_active_4",
          "name": "Rapid Volley",
          "type": "active"
        },
        {
          "id": "human_crossbow_active_5",
          "name": "Marked Target",
          "type": "active"
        },
        {
          "id": "human_crossbow_active_6",
          "name": "Suppressing Fire",
          "type": "active"
        },
        {
          "id": "human_crossbow_active_7",
          "name": "Focused Aim",
          "type": "active"
        },
        {
          "id": "human_crossbow_active_8",
          "name": "Elemental Bolt",
          "type": "active"
        },
        {
          "id": "human_crossbow_active_9",
          "name": "Scattershot",
          "type": "active"
        },
        {
          "id": "human_crossbow_active_10",
          "name": "Pinning Strike",
          "type": "active"
        }
      ],
      "ultimate": [
        {
          "id": "human_crossbow_ultimate_1",
          "name": "Crossbowman: Starfall Barrage",
          "type": "ultimate"
        },
        {
          "id": "human_crossbow_ultimate_2",
          "name": "Horizon Piercer",
          "type": "ultimate"
        },
        {
          "id": "human_crossbow_ultimate_3",
          "name": "Tempest of Arrows",
          "type": "ultimate"
        },
        {
          "id": "human_crossbow_ultimate_4",
          "name": "Annihilation Volley",
          "type": "ultimate"
        },
        {
          "id": "human_crossbow_ultimate_5",
          "name": "Final Judgement",
          "type": "ultimate"
        }
      ]
    },
    "unlockedPassiveSkillIds": [
      "human_crossbow_passive_2"
    ],
    "unlockedActiveSkillIds": [
      "human_crossbow_active_3",
      "human_crossbow_active_1",
      "human_crossbow_active_2",
      "human_crossbow_active_7"
    ],
    "unlockedUltimateSkillIds": [],
    "creatureSkillPools": true
  },
  {
    "id": "human_knight",
    "name": "Knight",
    "rank": "C",
    "role": "tank",
    "race": "ancient_human",
    "raceSummonRequirement": "human",
    "creationRankRequirement": "C",
    "baseXP": 345,
    "bp": 100,
    "ap": 100,
    "hp": 87,
    "damage": 14,
    "size": 2.2,
    "icon": "🛡️",
    "elementalAffinity": "light",
    "attackElement": "light",
    "description": "C-rank knight bound to the human lineage.",
    "baseStats": {
      "hp": 87,
      "damage": 14,
      "defense": 26,
      "magic": 5,
      "speed": 36,
      "accuracy": 63,
      "evasion": 29,
      "size": 2.2,
      "physicalResistance": 0.1,
      "magicalResistance": 0.1,
      "crafting": 0.5
    },
    "skills": [],
    "skillList": [
      "Shield Wall",
      "Challenge"
    ],
    "playstyleTemplate": "orc",
    "physicalResistance": 0.1,
    "magicalResistance": 0.1,
    "crafting": 0.5,
    "skillPools": {
      "passive": [
        {
          "id": "human_knight_passive_1",
          "name": "Light Affinity",
          "type": "passive"
        },
        {
          "id": "human_knight_passive_2",
          "name": "Knight Constitution",
          "type": "passive"
        },
        {
          "id": "human_knight_passive_3",
          "name": "Battle Instinct",
          "type": "passive"
        },
        {
          "id": "human_knight_passive_4",
          "name": "Keen Awareness",
          "type": "passive"
        },
        {
          "id": "human_knight_passive_5",
          "name": "Relentless Resolve",
          "type": "passive"
        }
      ],
      "active": [
        {
          "id": "human_knight_active_1",
          "name": "Shield Wall",
          "type": "active"
        },
        {
          "id": "human_knight_active_2",
          "name": "Challenge",
          "type": "active"
        },
        {
          "id": "human_knight_active_3",
          "name": "Shield Bash",
          "type": "active"
        },
        {
          "id": "human_knight_active_4",
          "name": "Iron Guard",
          "type": "active"
        },
        {
          "id": "human_knight_active_5",
          "name": "Taunting Roar",
          "type": "active"
        },
        {
          "id": "human_knight_active_6",
          "name": "Bulwark Stance",
          "type": "active"
        },
        {
          "id": "human_knight_active_7",
          "name": "Counter Slam",
          "type": "active"
        },
        {
          "id": "human_knight_active_8",
          "name": "Fortify",
          "type": "active"
        },
        {
          "id": "human_knight_active_9",
          "name": "Intercept",
          "type": "active"
        },
        {
          "id": "human_knight_active_10",
          "name": "Earthshaker",
          "type": "active"
        }
      ],
      "ultimate": [
        {
          "id": "human_knight_ultimate_1",
          "name": "Knight: Unbreakable Citadel",
          "type": "ultimate"
        },
        {
          "id": "human_knight_ultimate_2",
          "name": "Mountain's Wrath",
          "type": "ultimate"
        },
        {
          "id": "human_knight_ultimate_3",
          "name": "Eternal Aegis",
          "type": "ultimate"
        },
        {
          "id": "human_knight_ultimate_4",
          "name": "Titan's Reprisal",
          "type": "ultimate"
        },
        {
          "id": "human_knight_ultimate_5",
          "name": "Last Bastion",
          "type": "ultimate"
        }
      ]
    },
    "unlockedPassiveSkillIds": [
      "human_knight_passive_3"
    ],
    "unlockedActiveSkillIds": [
      "human_knight_active_10",
      "human_knight_active_5",
      "human_knight_active_2",
      "human_knight_active_4"
    ],
    "unlockedUltimateSkillIds": [],
    "creatureSkillPools": true
  },
  {
    "id": "human_priest",
    "name": "Field Priest",
    "rank": "C",
    "role": "support",
    "race": "ancient_human",
    "raceSummonRequirement": "human",
    "creationRankRequirement": "C",
    "baseXP": 295,
    "bp": 120,
    "ap": 120,
    "hp": 47,
    "damage": 9,
    "size": 1.5,
    "icon": "✨",
    "elementalAffinity": "light",
    "attackElement": "light",
    "description": "C-rank field priest bound to the human lineage.",
    "baseStats": {
      "hp": 47,
      "damage": 9,
      "defense": 9,
      "magic": 20,
      "speed": 48,
      "accuracy": 77,
      "evasion": 43,
      "size": 1.5,
      "physicalResistance": 0.1,
      "magicalResistance": 0.1,
      "crafting": 0.5
    },
    "skills": [],
    "skillList": [
      "Mend Wounds",
      "Ward"
    ],
    "playstyleTemplate": "slime",
    "physicalResistance": 0.1,
    "magicalResistance": 0.1,
    "crafting": 0.5,
    "skillPools": {
      "passive": [
        {
          "id": "human_priest_passive_1",
          "name": "Light Affinity",
          "type": "passive"
        },
        {
          "id": "human_priest_passive_2",
          "name": "Field Priest Constitution",
          "type": "passive"
        },
        {
          "id": "human_priest_passive_3",
          "name": "Battle Instinct",
          "type": "passive"
        },
        {
          "id": "human_priest_passive_4",
          "name": "Keen Awareness",
          "type": "passive"
        },
        {
          "id": "human_priest_passive_5",
          "name": "Relentless Resolve",
          "type": "passive"
        }
      ],
      "active": [
        {
          "id": "human_priest_active_1",
          "name": "Mend Wounds",
          "type": "active"
        },
        {
          "id": "human_priest_active_2",
          "name": "Ward",
          "type": "active"
        },
        {
          "id": "human_priest_active_3",
          "name": "Mending Pulse",
          "type": "active"
        },
        {
          "id": "human_priest_active_4",
          "name": "Protective Ward",
          "type": "active"
        },
        {
          "id": "human_priest_active_5",
          "name": "Battle Hymn",
          "type": "active"
        },
        {
          "id": "human_priest_active_6",
          "name": "Cleansing Light",
          "type": "active"
        },
        {
          "id": "human_priest_active_7",
          "name": "Empower Ally",
          "type": "active"
        },
        {
          "id": "human_priest_active_8",
          "name": "Restorative Wave",
          "type": "active"
        },
        {
          "id": "human_priest_active_9",
          "name": "Spirit Link",
          "type": "active"
        },
        {
          "id": "human_priest_active_10",
          "name": "Sanctuary",
          "type": "active"
        }
      ],
      "ultimate": [
        {
          "id": "human_priest_ultimate_1",
          "name": "Field Priest: Miracle of the Ages",
          "type": "ultimate"
        },
        {
          "id": "human_priest_ultimate_2",
          "name": "Ascendant Benediction",
          "type": "ultimate"
        },
        {
          "id": "human_priest_ultimate_3",
          "name": "Celestial Renewal",
          "type": "ultimate"
        },
        {
          "id": "human_priest_ultimate_4",
          "name": "Grand Communion",
          "type": "ultimate"
        },
        {
          "id": "human_priest_ultimate_5",
          "name": "Worldward Sanctuary",
          "type": "ultimate"
        }
      ]
    },
    "unlockedPassiveSkillIds": [
      "human_priest_passive_2"
    ],
    "unlockedActiveSkillIds": [
      "human_priest_active_8",
      "human_priest_active_6",
      "human_priest_active_1",
      "human_priest_active_4"
    ],
    "unlockedUltimateSkillIds": [],
    "creatureSkillPools": true
  },
  {
    "id": "human_ranger",
    "name": "Ranger",
    "rank": "C",
    "role": "ranged",
    "race": "ancient_human",
    "raceSummonRequirement": "human",
    "creationRankRequirement": "C",
    "baseXP": 291,
    "bp": 160,
    "ap": 160,
    "hp": 41,
    "damage": 20,
    "size": 0.9,
    "icon": "🏹",
    "elementalAffinity": "earth",
    "attackElement": "earth",
    "description": "C-rank ranger bound to the human lineage.",
    "baseStats": {
      "hp": 41,
      "damage": 20,
      "defense": 6,
      "magic": 11,
      "speed": 68,
      "accuracy": 83,
      "evasion": 63,
      "size": 0.9,
      "physicalResistance": 0.1,
      "magicalResistance": 0.1,
      "crafting": 0.5
    },
    "skills": [],
    "skillList": [
      "Marked Shot",
      "Snare"
    ],
    "playstyleTemplate": "bat",
    "physicalResistance": 0.1,
    "magicalResistance": 0.1,
    "crafting": 0.5,
    "skillPools": {
      "passive": [
        {
          "id": "human_ranger_passive_1",
          "name": "Earth Affinity",
          "type": "passive"
        },
        {
          "id": "human_ranger_passive_2",
          "name": "Ranger Constitution",
          "type": "passive"
        },
        {
          "id": "human_ranger_passive_3",
          "name": "Battle Instinct",
          "type": "passive"
        },
        {
          "id": "human_ranger_passive_4",
          "name": "Keen Awareness",
          "type": "passive"
        },
        {
          "id": "human_ranger_passive_5",
          "name": "Relentless Resolve",
          "type": "passive"
        }
      ],
      "active": [
        {
          "id": "human_ranger_active_1",
          "name": "Marked Shot",
          "type": "active"
        },
        {
          "id": "human_ranger_active_2",
          "name": "Snare",
          "type": "active"
        },
        {
          "id": "human_ranger_active_3",
          "name": "Piercing Shot",
          "type": "active"
        },
        {
          "id": "human_ranger_active_4",
          "name": "Rapid Volley",
          "type": "active"
        },
        {
          "id": "human_ranger_active_5",
          "name": "Marked Target",
          "type": "active"
        },
        {
          "id": "human_ranger_active_6",
          "name": "Suppressing Fire",
          "type": "active"
        },
        {
          "id": "human_ranger_active_7",
          "name": "Focused Aim",
          "type": "active"
        },
        {
          "id": "human_ranger_active_8",
          "name": "Elemental Bolt",
          "type": "active"
        },
        {
          "id": "human_ranger_active_9",
          "name": "Scattershot",
          "type": "active"
        },
        {
          "id": "human_ranger_active_10",
          "name": "Pinning Strike",
          "type": "active"
        }
      ],
      "ultimate": [
        {
          "id": "human_ranger_ultimate_1",
          "name": "Ranger: Starfall Barrage",
          "type": "ultimate"
        },
        {
          "id": "human_ranger_ultimate_2",
          "name": "Horizon Piercer",
          "type": "ultimate"
        },
        {
          "id": "human_ranger_ultimate_3",
          "name": "Tempest of Arrows",
          "type": "ultimate"
        },
        {
          "id": "human_ranger_ultimate_4",
          "name": "Annihilation Volley",
          "type": "ultimate"
        },
        {
          "id": "human_ranger_ultimate_5",
          "name": "Final Judgement",
          "type": "ultimate"
        }
      ]
    },
    "unlockedPassiveSkillIds": [
      "human_ranger_passive_4"
    ],
    "unlockedActiveSkillIds": [
      "human_ranger_active_1",
      "human_ranger_active_2",
      "human_ranger_active_7",
      "human_ranger_active_9"
    ],
    "unlockedUltimateSkillIds": [],
    "creatureSkillPools": true
  },
  {
    "id": "human_paladin",
    "name": "Paladin",
    "rank": "B",
    "role": "tank",
    "race": "ancient_human",
    "raceSummonRequirement": "human",
    "creationRankRequirement": "B",
    "baseXP": 711,
    "bp": 240,
    "ap": 240,
    "hp": 128,
    "damage": 20,
    "size": 1.5,
    "icon": "🛡️",
    "elementalAffinity": "light",
    "attackElement": "light",
    "description": "B-rank paladin bound to the human lineage.",
    "baseStats": {
      "hp": 128,
      "damage": 20,
      "defense": 37,
      "magic": 7,
      "speed": 38,
      "accuracy": 64,
      "evasion": 30,
      "size": 1.5,
      "physicalResistance": 0.1,
      "magicalResistance": 0.1,
      "crafting": 0.5
    },
    "skills": [],
    "skillList": [
      "Radiant Smite",
      "Sanctuary"
    ],
    "playstyleTemplate": "orc",
    "physicalResistance": 0.1,
    "magicalResistance": 0.1,
    "crafting": 0.5,
    "skillPools": {
      "passive": [
        {
          "id": "human_paladin_passive_1",
          "name": "Light Affinity",
          "type": "passive"
        },
        {
          "id": "human_paladin_passive_2",
          "name": "Paladin Constitution",
          "type": "passive"
        },
        {
          "id": "human_paladin_passive_3",
          "name": "Battle Instinct",
          "type": "passive"
        },
        {
          "id": "human_paladin_passive_4",
          "name": "Keen Awareness",
          "type": "passive"
        },
        {
          "id": "human_paladin_passive_5",
          "name": "Relentless Resolve",
          "type": "passive"
        }
      ],
      "active": [
        {
          "id": "human_paladin_active_1",
          "name": "Radiant Smite",
          "type": "active"
        },
        {
          "id": "human_paladin_active_2",
          "name": "Sanctuary",
          "type": "active"
        },
        {
          "id": "human_paladin_active_3",
          "name": "Shield Bash",
          "type": "active"
        },
        {
          "id": "human_paladin_active_4",
          "name": "Iron Guard",
          "type": "active"
        },
        {
          "id": "human_paladin_active_5",
          "name": "Taunting Roar",
          "type": "active"
        },
        {
          "id": "human_paladin_active_6",
          "name": "Bulwark Stance",
          "type": "active"
        },
        {
          "id": "human_paladin_active_7",
          "name": "Counter Slam",
          "type": "active"
        },
        {
          "id": "human_paladin_active_8",
          "name": "Fortify",
          "type": "active"
        },
        {
          "id": "human_paladin_active_9",
          "name": "Intercept",
          "type": "active"
        },
        {
          "id": "human_paladin_active_10",
          "name": "Earthshaker",
          "type": "active"
        }
      ],
      "ultimate": [
        {
          "id": "human_paladin_ultimate_1",
          "name": "Paladin: Unbreakable Citadel",
          "type": "ultimate"
        },
        {
          "id": "human_paladin_ultimate_2",
          "name": "Mountain's Wrath",
          "type": "ultimate"
        },
        {
          "id": "human_paladin_ultimate_3",
          "name": "Eternal Aegis",
          "type": "ultimate"
        },
        {
          "id": "human_paladin_ultimate_4",
          "name": "Titan's Reprisal",
          "type": "ultimate"
        },
        {
          "id": "human_paladin_ultimate_5",
          "name": "Last Bastion",
          "type": "ultimate"
        }
      ]
    },
    "unlockedPassiveSkillIds": [
      "human_paladin_passive_4"
    ],
    "unlockedActiveSkillIds": [
      "human_paladin_active_3",
      "human_paladin_active_6",
      "human_paladin_active_10",
      "human_paladin_active_8"
    ],
    "unlockedUltimateSkillIds": [],
    "creatureSkillPools": true
  },
  {
    "id": "human_battlemage",
    "name": "Battlemage",
    "rank": "B",
    "role": "ranged",
    "race": "ancient_human",
    "raceSummonRequirement": "human",
    "creationRankRequirement": "B",
    "baseXP": 762,
    "bp": 280,
    "ap": 280,
    "hp": 59,
    "damage": 29,
    "size": 4.2,
    "icon": "🏹",
    "elementalAffinity": "fire",
    "attackElement": "fire",
    "description": "B-rank battlemage bound to the human lineage.",
    "baseStats": {
      "hp": 59,
      "damage": 29,
      "defense": 9,
      "magic": 15,
      "speed": 70,
      "accuracy": 84,
      "evasion": 64,
      "size": 4.2,
      "physicalResistance": 0.1,
      "magicalResistance": 0.1,
      "crafting": 0.5
    },
    "skills": [],
    "skillList": [
      "Arcane Bolt",
      "Spellguard"
    ],
    "playstyleTemplate": "bat",
    "physicalResistance": 0.1,
    "magicalResistance": 0.1,
    "crafting": 0.5,
    "skillPools": {
      "passive": [
        {
          "id": "human_battlemage_passive_1",
          "name": "Fire Affinity",
          "type": "passive"
        },
        {
          "id": "human_battlemage_passive_2",
          "name": "Battlemage Constitution",
          "type": "passive"
        },
        {
          "id": "human_battlemage_passive_3",
          "name": "Battle Instinct",
          "type": "passive"
        },
        {
          "id": "human_battlemage_passive_4",
          "name": "Keen Awareness",
          "type": "passive"
        },
        {
          "id": "human_battlemage_passive_5",
          "name": "Relentless Resolve",
          "type": "passive"
        }
      ],
      "active": [
        {
          "id": "human_battlemage_active_1",
          "name": "Arcane Bolt",
          "type": "active"
        },
        {
          "id": "human_battlemage_active_2",
          "name": "Spellguard",
          "type": "active"
        },
        {
          "id": "human_battlemage_active_3",
          "name": "Piercing Shot",
          "type": "active"
        },
        {
          "id": "human_battlemage_active_4",
          "name": "Rapid Volley",
          "type": "active"
        },
        {
          "id": "human_battlemage_active_5",
          "name": "Marked Target",
          "type": "active"
        },
        {
          "id": "human_battlemage_active_6",
          "name": "Suppressing Fire",
          "type": "active"
        },
        {
          "id": "human_battlemage_active_7",
          "name": "Focused Aim",
          "type": "active"
        },
        {
          "id": "human_battlemage_active_8",
          "name": "Elemental Bolt",
          "type": "active"
        },
        {
          "id": "human_battlemage_active_9",
          "name": "Scattershot",
          "type": "active"
        },
        {
          "id": "human_battlemage_active_10",
          "name": "Pinning Strike",
          "type": "active"
        }
      ],
      "ultimate": [
        {
          "id": "human_battlemage_ultimate_1",
          "name": "Battlemage: Starfall Barrage",
          "type": "ultimate"
        },
        {
          "id": "human_battlemage_ultimate_2",
          "name": "Horizon Piercer",
          "type": "ultimate"
        },
        {
          "id": "human_battlemage_ultimate_3",
          "name": "Tempest of Arrows",
          "type": "ultimate"
        },
        {
          "id": "human_battlemage_ultimate_4",
          "name": "Annihilation Volley",
          "type": "ultimate"
        },
        {
          "id": "human_battlemage_ultimate_5",
          "name": "Final Judgement",
          "type": "ultimate"
        }
      ]
    },
    "unlockedPassiveSkillIds": [
      "human_battlemage_passive_3"
    ],
    "unlockedActiveSkillIds": [
      "human_battlemage_active_2",
      "human_battlemage_active_8",
      "human_battlemage_active_4",
      "human_battlemage_active_9"
    ],
    "unlockedUltimateSkillIds": [],
    "creatureSkillPools": true
  },
  {
    "id": "human_saint",
    "name": "Saint Knight",
    "rank": "A",
    "role": "tank",
    "race": "ancient_human",
    "raceSummonRequirement": "human",
    "creationRankRequirement": "A",
    "baseXP": 1242,
    "bp": 400,
    "ap": 400,
    "hp": 186,
    "damage": 29,
    "size": 2.4,
    "icon": "🛡️",
    "elementalAffinity": "light",
    "attackElement": "light",
    "description": "A-rank saint knight bound to the human lineage.",
    "baseStats": {
      "hp": 186,
      "damage": 29,
      "defense": 54,
      "magic": 10,
      "speed": 41,
      "accuracy": 66,
      "evasion": 32,
      "size": 2.4,
      "physicalResistance": 0.1,
      "magicalResistance": 0.1,
      "crafting": 0.5
    },
    "skills": [],
    "skillList": [
      "Holy Aegis",
      "Judgment"
    ],
    "playstyleTemplate": "orc",
    "physicalResistance": 0.1,
    "magicalResistance": 0.1,
    "crafting": 0.5,
    "skillPools": {
      "passive": [
        {
          "id": "human_saint_passive_1",
          "name": "Light Affinity",
          "type": "passive"
        },
        {
          "id": "human_saint_passive_2",
          "name": "Saint Knight Constitution",
          "type": "passive"
        },
        {
          "id": "human_saint_passive_3",
          "name": "Battle Instinct",
          "type": "passive"
        },
        {
          "id": "human_saint_passive_4",
          "name": "Keen Awareness",
          "type": "passive"
        },
        {
          "id": "human_saint_passive_5",
          "name": "Relentless Resolve",
          "type": "passive"
        }
      ],
      "active": [
        {
          "id": "human_saint_active_1",
          "name": "Holy Aegis",
          "type": "active"
        },
        {
          "id": "human_saint_active_2",
          "name": "Judgment",
          "type": "active"
        },
        {
          "id": "human_saint_active_3",
          "name": "Shield Bash",
          "type": "active"
        },
        {
          "id": "human_saint_active_4",
          "name": "Iron Guard",
          "type": "active"
        },
        {
          "id": "human_saint_active_5",
          "name": "Taunting Roar",
          "type": "active"
        },
        {
          "id": "human_saint_active_6",
          "name": "Bulwark Stance",
          "type": "active"
        },
        {
          "id": "human_saint_active_7",
          "name": "Counter Slam",
          "type": "active"
        },
        {
          "id": "human_saint_active_8",
          "name": "Fortify",
          "type": "active"
        },
        {
          "id": "human_saint_active_9",
          "name": "Intercept",
          "type": "active"
        },
        {
          "id": "human_saint_active_10",
          "name": "Earthshaker",
          "type": "active"
        }
      ],
      "ultimate": [
        {
          "id": "human_saint_ultimate_1",
          "name": "Saint Knight: Unbreakable Citadel",
          "type": "ultimate"
        },
        {
          "id": "human_saint_ultimate_2",
          "name": "Mountain's Wrath",
          "type": "ultimate"
        },
        {
          "id": "human_saint_ultimate_3",
          "name": "Eternal Aegis",
          "type": "ultimate"
        },
        {
          "id": "human_saint_ultimate_4",
          "name": "Titan's Reprisal",
          "type": "ultimate"
        },
        {
          "id": "human_saint_ultimate_5",
          "name": "Last Bastion",
          "type": "ultimate"
        }
      ]
    },
    "unlockedPassiveSkillIds": [
      "human_saint_passive_4"
    ],
    "unlockedActiveSkillIds": [
      "human_saint_active_3",
      "human_saint_active_8",
      "human_saint_active_6",
      "human_saint_active_2"
    ],
    "unlockedUltimateSkillIds": [],
    "creatureSkillPools": true
  },
  {
    "id": "human_warcaptain",
    "name": "War Captain",
    "rank": "A",
    "role": "melee",
    "race": "ancient_human",
    "raceSummonRequirement": "human",
    "creationRankRequirement": "A",
    "baseXP": 1103,
    "bp": 480,
    "ap": 480,
    "hp": 122,
    "damage": 35,
    "size": 1.6,
    "icon": "⚔️",
    "elementalAffinity": "earth",
    "attackElement": "earth",
    "description": "A-rank war captain bound to the human lineage.",
    "baseStats": {
      "hp": 122,
      "damage": 35,
      "defense": 26,
      "magic": 6,
      "speed": 65,
      "accuracy": 74,
      "evasion": 59,
      "size": 1.6,
      "physicalResistance": 0.1,
      "magicalResistance": 0.1,
      "crafting": 0.5
    },
    "skills": [],
    "skillList": [
      "Rallying Order",
      "Cleave"
    ],
    "playstyleTemplate": "rat",
    "physicalResistance": 0.1,
    "magicalResistance": 0.1,
    "crafting": 0.5,
    "skillPools": {
      "passive": [
        {
          "id": "human_warcaptain_passive_1",
          "name": "Earth Affinity",
          "type": "passive"
        },
        {
          "id": "human_warcaptain_passive_2",
          "name": "War Captain Constitution",
          "type": "passive"
        },
        {
          "id": "human_warcaptain_passive_3",
          "name": "Battle Instinct",
          "type": "passive"
        },
        {
          "id": "human_warcaptain_passive_4",
          "name": "Keen Awareness",
          "type": "passive"
        },
        {
          "id": "human_warcaptain_passive_5",
          "name": "Relentless Resolve",
          "type": "passive"
        }
      ],
      "active": [
        {
          "id": "human_warcaptain_active_1",
          "name": "Rallying Order",
          "type": "active"
        },
        {
          "id": "human_warcaptain_active_2",
          "name": "Cleave",
          "type": "active"
        },
        {
          "id": "human_warcaptain_active_3",
          "name": "Rending Strike",
          "type": "active"
        },
        {
          "id": "human_warcaptain_active_4",
          "name": "Crushing Blow",
          "type": "active"
        },
        {
          "id": "human_warcaptain_active_5",
          "name": "Driving Assault",
          "type": "active"
        },
        {
          "id": "human_warcaptain_active_6",
          "name": "Sweeping Cleave",
          "type": "active"
        },
        {
          "id": "human_warcaptain_active_7",
          "name": "Relentless Rush",
          "type": "active"
        },
        {
          "id": "human_warcaptain_active_8",
          "name": "Guardbreaker",
          "type": "active"
        },
        {
          "id": "human_warcaptain_active_9",
          "name": "Savage Combo",
          "type": "active"
        },
        {
          "id": "human_warcaptain_active_10",
          "name": "Counterattack",
          "type": "active"
        }
      ],
      "ultimate": [
        {
          "id": "human_warcaptain_ultimate_1",
          "name": "War Captain: Worldsplitter",
          "type": "ultimate"
        },
        {
          "id": "human_warcaptain_ultimate_2",
          "name": "Apocalyptic Charge",
          "type": "ultimate"
        },
        {
          "id": "human_warcaptain_ultimate_3",
          "name": "Sovereign Execution",
          "type": "ultimate"
        },
        {
          "id": "human_warcaptain_ultimate_4",
          "name": "Cataclysmic Assault",
          "type": "ultimate"
        },
        {
          "id": "human_warcaptain_ultimate_5",
          "name": "Endless Onslaught",
          "type": "ultimate"
        }
      ]
    },
    "unlockedPassiveSkillIds": [
      "human_warcaptain_passive_1"
    ],
    "unlockedActiveSkillIds": [
      "human_warcaptain_active_2",
      "human_warcaptain_active_8",
      "human_warcaptain_active_10",
      "human_warcaptain_active_7"
    ],
    "unlockedUltimateSkillIds": [],
    "creatureSkillPools": true
  },
  {
    "id": "human_hero",
    "name": "Hero Champion",
    "rank": "S",
    "role": "melee",
    "race": "ancient_human",
    "raceSummonRequirement": "human",
    "creationRankRequirement": "S",
    "baseXP": 1826,
    "bp": 700,
    "ap": 700,
    "hp": 171,
    "damage": 50,
    "size": 2.7,
    "icon": "⚔️",
    "elementalAffinity": "light",
    "attackElement": "light",
    "description": "S-rank hero champion bound to the human lineage.",
    "baseStats": {
      "hp": 171,
      "damage": 50,
      "defense": 36,
      "magic": 9,
      "speed": 69,
      "accuracy": 77,
      "evasion": 62,
      "size": 2.7,
      "physicalResistance": 0.1,
      "magicalResistance": 0.1,
      "crafting": 0.5
    },
    "skills": [],
    "skillList": [
      "Heroic Resolve",
      "Legendary Strike"
    ],
    "playstyleTemplate": "rat",
    "physicalResistance": 0.1,
    "magicalResistance": 0.1,
    "crafting": 0.5,
    "skillPools": {
      "passive": [
        {
          "id": "human_hero_passive_1",
          "name": "Light Affinity",
          "type": "passive"
        },
        {
          "id": "human_hero_passive_2",
          "name": "Hero Champion Constitution",
          "type": "passive"
        },
        {
          "id": "human_hero_passive_3",
          "name": "Battle Instinct",
          "type": "passive"
        },
        {
          "id": "human_hero_passive_4",
          "name": "Keen Awareness",
          "type": "passive"
        },
        {
          "id": "human_hero_passive_5",
          "name": "Relentless Resolve",
          "type": "passive"
        }
      ],
      "active": [
        {
          "id": "human_hero_active_1",
          "name": "Heroic Resolve",
          "type": "active"
        },
        {
          "id": "human_hero_active_2",
          "name": "Legendary Strike",
          "type": "active"
        },
        {
          "id": "human_hero_active_3",
          "name": "Rending Strike",
          "type": "active"
        },
        {
          "id": "human_hero_active_4",
          "name": "Crushing Blow",
          "type": "active"
        },
        {
          "id": "human_hero_active_5",
          "name": "Driving Assault",
          "type": "active"
        },
        {
          "id": "human_hero_active_6",
          "name": "Sweeping Cleave",
          "type": "active"
        },
        {
          "id": "human_hero_active_7",
          "name": "Relentless Rush",
          "type": "active"
        },
        {
          "id": "human_hero_active_8",
          "name": "Guardbreaker",
          "type": "active"
        },
        {
          "id": "human_hero_active_9",
          "name": "Savage Combo",
          "type": "active"
        },
        {
          "id": "human_hero_active_10",
          "name": "Counterattack",
          "type": "active"
        }
      ],
      "ultimate": [
        {
          "id": "human_hero_ultimate_1",
          "name": "Hero Champion: Worldsplitter",
          "type": "ultimate"
        },
        {
          "id": "human_hero_ultimate_2",
          "name": "Apocalyptic Charge",
          "type": "ultimate"
        },
        {
          "id": "human_hero_ultimate_3",
          "name": "Sovereign Execution",
          "type": "ultimate"
        },
        {
          "id": "human_hero_ultimate_4",
          "name": "Cataclysmic Assault",
          "type": "ultimate"
        },
        {
          "id": "human_hero_ultimate_5",
          "name": "Endless Onslaught",
          "type": "ultimate"
        }
      ]
    },
    "unlockedPassiveSkillIds": [
      "human_hero_passive_4"
    ],
    "unlockedActiveSkillIds": [
      "human_hero_active_5",
      "human_hero_active_7",
      "human_hero_active_2",
      "human_hero_active_6"
    ],
    "unlockedUltimateSkillIds": [],
    "creatureSkillPools": true
  },
  {
    "id": "human_archon",
    "name": "Ancient Human Archon",
    "rank": "S",
    "role": "support",
    "race": "ancient_human",
    "raceSummonRequirement": "human",
    "creationRankRequirement": "S",
    "baseXP": 1420,
    "bp": 850,
    "ap": 850,
    "hp": 140,
    "damage": 27,
    "size": 0.9,
    "icon": "✨",
    "elementalAffinity": "light",
    "attackElement": "light",
    "description": "S-rank ancient human archon bound to the Human Demon Lord lineage.",
    "baseStats": {
      "hp": 140,
      "damage": 27,
      "defense": 27,
      "magic": 59,
      "speed": 57,
      "accuracy": 83,
      "evasion": 49,
      "size": 0.9,
      "physicalResistance": 0.1,
      "magicalResistance": 0.1,
      "crafting": 0.5
    },
    "skills": [],
    "skillList": [
      "Divine Edict",
      "Mass Benediction"
    ],
    "playstyleTemplate": "slime",
    "physicalResistance": 0.1,
    "magicalResistance": 0.1,
    "crafting": 0.5,
    "skillPools": {
      "passive": [
        {
          "id": "human_archon_passive_1",
          "name": "Light Affinity",
          "type": "passive"
        },
        {
          "id": "human_archon_passive_2",
          "name": "Ancient Human Archon Constitution",
          "type": "passive"
        },
        {
          "id": "human_archon_passive_3",
          "name": "Battle Instinct",
          "type": "passive"
        },
        {
          "id": "human_archon_passive_4",
          "name": "Keen Awareness",
          "type": "passive"
        },
        {
          "id": "human_archon_passive_5",
          "name": "Relentless Resolve",
          "type": "passive"
        }
      ],
      "active": [
        {
          "id": "human_archon_active_1",
          "name": "Divine Edict",
          "type": "active"
        },
        {
          "id": "human_archon_active_2",
          "name": "Mass Benediction",
          "type": "active"
        },
        {
          "id": "human_archon_active_3",
          "name": "Mending Pulse",
          "type": "active"
        },
        {
          "id": "human_archon_active_4",
          "name": "Protective Ward",
          "type": "active"
        },
        {
          "id": "human_archon_active_5",
          "name": "Battle Hymn",
          "type": "active"
        },
        {
          "id": "human_archon_active_6",
          "name": "Cleansing Light",
          "type": "active"
        },
        {
          "id": "human_archon_active_7",
          "name": "Empower Ally",
          "type": "active"
        },
        {
          "id": "human_archon_active_8",
          "name": "Restorative Wave",
          "type": "active"
        },
        {
          "id": "human_archon_active_9",
          "name": "Spirit Link",
          "type": "active"
        },
        {
          "id": "human_archon_active_10",
          "name": "Sanctuary",
          "type": "active"
        }
      ],
      "ultimate": [
        {
          "id": "human_archon_ultimate_1",
          "name": "Ancient Human Archon: Miracle of the Ages",
          "type": "ultimate"
        },
        {
          "id": "human_archon_ultimate_2",
          "name": "Ascendant Benediction",
          "type": "ultimate"
        },
        {
          "id": "human_archon_ultimate_3",
          "name": "Celestial Renewal",
          "type": "ultimate"
        },
        {
          "id": "human_archon_ultimate_4",
          "name": "Grand Communion",
          "type": "ultimate"
        },
        {
          "id": "human_archon_ultimate_5",
          "name": "Worldward Sanctuary",
          "type": "ultimate"
        }
      ]
    },
    "unlockedPassiveSkillIds": [
      "human_archon_passive_4"
    ],
    "unlockedActiveSkillIds": [
      "human_archon_active_9",
      "human_archon_active_10",
      "human_archon_active_6",
      "human_archon_active_7"
    ],
    "unlockedUltimateSkillIds": [],
    "creatureSkillPools": true
  },
  {
    "id": "oni_imp",
    "name": "Cinder Imp",
    "rank": "E",
    "role": "ranged",
    "race": "oni",
    "raceSummonRequirement": "oni",
    "creationRankRequirement": "E",
    "baseXP": 46,
    "bp": 5,
    "ap": 5,
    "hp": 27,
    "damage": 13,
    "size": 0.6,
    "icon": "🏹",
    "elementalAffinity": "fire",
    "attackElement": "fire",
    "description": "E-rank cinder imp bound to the oni lineage.",
    "baseStats": {
      "hp": 27,
      "damage": 13,
      "defense": 3,
      "magic": 5,
      "speed": 61,
      "accuracy": 82,
      "evasion": 62,
      "size": 0.6,
      "physicalResistance": 0.16,
      "magicalResistance": 0.08,
      "crafting": 0.2
    },
    "skills": [],
    "skillList": [
      "Cinder Dart",
      "Skitter"
    ],
    "playstyleTemplate": "bat",
    "physicalResistance": 0.16,
    "magicalResistance": 0.08,
    "crafting": 0.2,
    "skillPools": {
      "passive": [
        {
          "id": "oni_imp_passive_1",
          "name": "Fire Affinity",
          "type": "passive"
        },
        {
          "id": "oni_imp_passive_2",
          "name": "Cinder Imp Constitution",
          "type": "passive"
        },
        {
          "id": "oni_imp_passive_3",
          "name": "Battle Instinct",
          "type": "passive"
        },
        {
          "id": "oni_imp_passive_4",
          "name": "Keen Awareness",
          "type": "passive"
        },
        {
          "id": "oni_imp_passive_5",
          "name": "Relentless Resolve",
          "type": "passive"
        }
      ],
      "active": [
        {
          "id": "oni_imp_active_1",
          "name": "Cinder Dart",
          "type": "active"
        },
        {
          "id": "oni_imp_active_2",
          "name": "Skitter",
          "type": "active"
        },
        {
          "id": "oni_imp_active_3",
          "name": "Piercing Shot",
          "type": "active"
        },
        {
          "id": "oni_imp_active_4",
          "name": "Rapid Volley",
          "type": "active"
        },
        {
          "id": "oni_imp_active_5",
          "name": "Marked Target",
          "type": "active"
        },
        {
          "id": "oni_imp_active_6",
          "name": "Suppressing Fire",
          "type": "active"
        },
        {
          "id": "oni_imp_active_7",
          "name": "Focused Aim",
          "type": "active"
        },
        {
          "id": "oni_imp_active_8",
          "name": "Elemental Bolt",
          "type": "active"
        },
        {
          "id": "oni_imp_active_9",
          "name": "Scattershot",
          "type": "active"
        },
        {
          "id": "oni_imp_active_10",
          "name": "Pinning Strike",
          "type": "active"
        }
      ],
      "ultimate": [
        {
          "id": "oni_imp_ultimate_1",
          "name": "Cinder Imp: Starfall Barrage",
          "type": "ultimate"
        },
        {
          "id": "oni_imp_ultimate_2",
          "name": "Horizon Piercer",
          "type": "ultimate"
        },
        {
          "id": "oni_imp_ultimate_3",
          "name": "Tempest of Arrows",
          "type": "ultimate"
        },
        {
          "id": "oni_imp_ultimate_4",
          "name": "Annihilation Volley",
          "type": "ultimate"
        },
        {
          "id": "oni_imp_ultimate_5",
          "name": "Final Judgement",
          "type": "ultimate"
        }
      ]
    },
    "unlockedPassiveSkillIds": [
      "oni_imp_passive_3"
    ],
    "unlockedActiveSkillIds": [
      "oni_imp_active_3",
      "oni_imp_active_2",
      "oni_imp_active_7",
      "oni_imp_active_1"
    ],
    "unlockedUltimateSkillIds": [],
    "creatureSkillPools": true
  },
  {
    "id": "oni_brute",
    "name": "Orc Berserker",
    "rank": "D",
    "role": "melee",
    "race": "orc",
    "raceSummonRequirement": "oni",
    "creationRankRequirement": "D",
    "baseXP": 165,
    "bp": 20,
    "ap": 20,
    "hp": 46,
    "damage": 14,
    "size": 1.9,
    "icon": "⚔️",
    "elementalAffinity": "fire",
    "attackElement": "fire",
    "description": "D-rank orc warrior of the Oni lineage, built for direct melee pressure.",
    "baseStats": {
      "hp": 46,
      "damage": 14,
      "defense": 9,
      "magic": 2,
      "speed": 55,
      "accuracy": 70,
      "evasion": 55,
      "size": 1.9,
      "physicalResistance": 0.16,
      "magicalResistance": 0.08,
      "crafting": 0.2
    },
    "skills": [],
    "skillList": [
      "Heavy Fist",
      "Rage"
    ],
    "playstyleTemplate": "rat",
    "physicalResistance": 0.16,
    "magicalResistance": 0.08,
    "crafting": 0.2,
    "skillPools": {
      "passive": [
        {
          "id": "oni_brute_passive_1",
          "name": "Fire Affinity",
          "type": "passive"
        },
        {
          "id": "oni_brute_passive_2",
          "name": "Orc Berserker Constitution",
          "type": "passive"
        },
        {
          "id": "oni_brute_passive_3",
          "name": "Battle Instinct",
          "type": "passive"
        },
        {
          "id": "oni_brute_passive_4",
          "name": "Keen Awareness",
          "type": "passive"
        },
        {
          "id": "oni_brute_passive_5",
          "name": "Relentless Resolve",
          "type": "passive"
        }
      ],
      "active": [
        {
          "id": "oni_brute_active_1",
          "name": "Heavy Fist",
          "type": "active"
        },
        {
          "id": "oni_brute_active_2",
          "name": "Rage",
          "type": "active"
        },
        {
          "id": "oni_brute_active_3",
          "name": "Rending Strike",
          "type": "active"
        },
        {
          "id": "oni_brute_active_4",
          "name": "Crushing Blow",
          "type": "active"
        },
        {
          "id": "oni_brute_active_5",
          "name": "Driving Assault",
          "type": "active"
        },
        {
          "id": "oni_brute_active_6",
          "name": "Sweeping Cleave",
          "type": "active"
        },
        {
          "id": "oni_brute_active_7",
          "name": "Relentless Rush",
          "type": "active"
        },
        {
          "id": "oni_brute_active_8",
          "name": "Guardbreaker",
          "type": "active"
        },
        {
          "id": "oni_brute_active_9",
          "name": "Savage Combo",
          "type": "active"
        },
        {
          "id": "oni_brute_active_10",
          "name": "Counterattack",
          "type": "active"
        }
      ],
      "ultimate": [
        {
          "id": "oni_brute_ultimate_1",
          "name": "Orc Berserker: Worldsplitter",
          "type": "ultimate"
        },
        {
          "id": "oni_brute_ultimate_2",
          "name": "Apocalyptic Charge",
          "type": "ultimate"
        },
        {
          "id": "oni_brute_ultimate_3",
          "name": "Sovereign Execution",
          "type": "ultimate"
        },
        {
          "id": "oni_brute_ultimate_4",
          "name": "Cataclysmic Assault",
          "type": "ultimate"
        },
        {
          "id": "oni_brute_ultimate_5",
          "name": "Endless Onslaught",
          "type": "ultimate"
        }
      ]
    },
    "unlockedPassiveSkillIds": [
      "oni_brute_passive_5"
    ],
    "unlockedActiveSkillIds": [
      "oni_brute_active_3",
      "oni_brute_active_8",
      "oni_brute_active_4",
      "oni_brute_active_10"
    ],
    "unlockedUltimateSkillIds": [],
    "creatureSkillPools": true
  },
  {
    "id": "oni_shaman",
    "name": "Ember Shaman",
    "rank": "D",
    "role": "support",
    "race": "oni",
    "raceSummonRequirement": "oni",
    "creationRankRequirement": "D",
    "baseXP": 144,
    "bp": 60,
    "ap": 60,
    "hp": 38,
    "damage": 8,
    "size": 1.7,
    "icon": "✨",
    "elementalAffinity": "fire",
    "attackElement": "fire",
    "description": "D-rank ember shaman bound to the oni lineage.",
    "baseStats": {
      "hp": 38,
      "damage": 8,
      "defense": 7,
      "magic": 10,
      "speed": 43,
      "accuracy": 76,
      "evasion": 42,
      "size": 1.7,
      "physicalResistance": 0.16,
      "magicalResistance": 0.08,
      "crafting": 0.2
    },
    "skills": [],
    "skillList": [
      "Flame Ward",
      "Searing Hex"
    ],
    "playstyleTemplate": "slime",
    "physicalResistance": 0.16,
    "magicalResistance": 0.08,
    "crafting": 0.2,
    "skillPools": {
      "passive": [
        {
          "id": "oni_shaman_passive_1",
          "name": "Fire Affinity",
          "type": "passive"
        },
        {
          "id": "oni_shaman_passive_2",
          "name": "Ember Shaman Constitution",
          "type": "passive"
        },
        {
          "id": "oni_shaman_passive_3",
          "name": "Battle Instinct",
          "type": "passive"
        },
        {
          "id": "oni_shaman_passive_4",
          "name": "Keen Awareness",
          "type": "passive"
        },
        {
          "id": "oni_shaman_passive_5",
          "name": "Relentless Resolve",
          "type": "passive"
        }
      ],
      "active": [
        {
          "id": "oni_shaman_active_1",
          "name": "Flame Ward",
          "type": "active"
        },
        {
          "id": "oni_shaman_active_2",
          "name": "Searing Hex",
          "type": "active"
        },
        {
          "id": "oni_shaman_active_3",
          "name": "Mending Pulse",
          "type": "active"
        },
        {
          "id": "oni_shaman_active_4",
          "name": "Protective Ward",
          "type": "active"
        },
        {
          "id": "oni_shaman_active_5",
          "name": "Battle Hymn",
          "type": "active"
        },
        {
          "id": "oni_shaman_active_6",
          "name": "Cleansing Light",
          "type": "active"
        },
        {
          "id": "oni_shaman_active_7",
          "name": "Empower Ally",
          "type": "active"
        },
        {
          "id": "oni_shaman_active_8",
          "name": "Restorative Wave",
          "type": "active"
        },
        {
          "id": "oni_shaman_active_9",
          "name": "Spirit Link",
          "type": "active"
        },
        {
          "id": "oni_shaman_active_10",
          "name": "Sanctuary",
          "type": "active"
        }
      ],
      "ultimate": [
        {
          "id": "oni_shaman_ultimate_1",
          "name": "Ember Shaman: Miracle of the Ages",
          "type": "ultimate"
        },
        {
          "id": "oni_shaman_ultimate_2",
          "name": "Ascendant Benediction",
          "type": "ultimate"
        },
        {
          "id": "oni_shaman_ultimate_3",
          "name": "Celestial Renewal",
          "type": "ultimate"
        },
        {
          "id": "oni_shaman_ultimate_4",
          "name": "Grand Communion",
          "type": "ultimate"
        },
        {
          "id": "oni_shaman_ultimate_5",
          "name": "Worldward Sanctuary",
          "type": "ultimate"
        }
      ]
    },
    "unlockedPassiveSkillIds": [
      "oni_shaman_passive_1"
    ],
    "unlockedActiveSkillIds": [
      "oni_shaman_active_7",
      "oni_shaman_active_2",
      "oni_shaman_active_8",
      "oni_shaman_active_3"
    ],
    "unlockedUltimateSkillIds": [],
    "creatureSkillPools": true
  },
  {
    "id": "oni_ogrekin",
    "name": "Ogrekin",
    "rank": "C",
    "role": "tank",
    "race": "ogre",
    "raceSummonRequirement": "oni",
    "creationRankRequirement": "C",
    "baseXP": 377,
    "bp": 100,
    "ap": 100,
    "hp": 106,
    "damage": 18,
    "size": 3.2,
    "icon": "🛡️",
    "elementalAffinity": "earth",
    "attackElement": "earth",
    "description": "C-rank ogrekin bound to the oni lineage.",
    "baseStats": {
      "hp": 106,
      "damage": 18,
      "defense": 29,
      "magic": 4,
      "speed": 34,
      "accuracy": 63,
      "evasion": 29,
      "size": 3.2,
      "physicalResistance": 0.16,
      "magicalResistance": 0.08,
      "crafting": 0.2
    },
    "skills": [],
    "skillList": [
      "Stonebreaker",
      "Iron Hide"
    ],
    "playstyleTemplate": "orc",
    "physicalResistance": 0.16,
    "magicalResistance": 0.08,
    "crafting": 0.2,
    "skillPools": {
      "passive": [
        {
          "id": "oni_ogrekin_passive_1",
          "name": "Earth Affinity",
          "type": "passive"
        },
        {
          "id": "oni_ogrekin_passive_2",
          "name": "Ogrekin Constitution",
          "type": "passive"
        },
        {
          "id": "oni_ogrekin_passive_3",
          "name": "Battle Instinct",
          "type": "passive"
        },
        {
          "id": "oni_ogrekin_passive_4",
          "name": "Keen Awareness",
          "type": "passive"
        },
        {
          "id": "oni_ogrekin_passive_5",
          "name": "Relentless Resolve",
          "type": "passive"
        }
      ],
      "active": [
        {
          "id": "oni_ogrekin_active_1",
          "name": "Stonebreaker",
          "type": "active"
        },
        {
          "id": "oni_ogrekin_active_2",
          "name": "Iron Hide",
          "type": "active"
        },
        {
          "id": "oni_ogrekin_active_3",
          "name": "Shield Bash",
          "type": "active"
        },
        {
          "id": "oni_ogrekin_active_4",
          "name": "Iron Guard",
          "type": "active"
        },
        {
          "id": "oni_ogrekin_active_5",
          "name": "Taunting Roar",
          "type": "active"
        },
        {
          "id": "oni_ogrekin_active_6",
          "name": "Bulwark Stance",
          "type": "active"
        },
        {
          "id": "oni_ogrekin_active_7",
          "name": "Counter Slam",
          "type": "active"
        },
        {
          "id": "oni_ogrekin_active_8",
          "name": "Fortify",
          "type": "active"
        },
        {
          "id": "oni_ogrekin_active_9",
          "name": "Intercept",
          "type": "active"
        },
        {
          "id": "oni_ogrekin_active_10",
          "name": "Earthshaker",
          "type": "active"
        }
      ],
      "ultimate": [
        {
          "id": "oni_ogrekin_ultimate_1",
          "name": "Ogrekin: Unbreakable Citadel",
          "type": "ultimate"
        },
        {
          "id": "oni_ogrekin_ultimate_2",
          "name": "Mountain's Wrath",
          "type": "ultimate"
        },
        {
          "id": "oni_ogrekin_ultimate_3",
          "name": "Eternal Aegis",
          "type": "ultimate"
        },
        {
          "id": "oni_ogrekin_ultimate_4",
          "name": "Titan's Reprisal",
          "type": "ultimate"
        },
        {
          "id": "oni_ogrekin_ultimate_5",
          "name": "Last Bastion",
          "type": "ultimate"
        }
      ]
    },
    "unlockedPassiveSkillIds": [
      "oni_ogrekin_passive_1"
    ],
    "unlockedActiveSkillIds": [
      "oni_ogrekin_active_4",
      "oni_ogrekin_active_5",
      "oni_ogrekin_active_6",
      "oni_ogrekin_active_2"
    ],
    "unlockedUltimateSkillIds": [],
    "creatureSkillPools": true
  },
  {
    "id": "oni_dancer",
    "name": "Fire Dancer",
    "rank": "C",
    "role": "melee",
    "race": "oni",
    "raceSummonRequirement": "oni",
    "creationRankRequirement": "C",
    "baseXP": 310,
    "bp": 120,
    "ap": 120,
    "hp": 70,
    "damage": 22,
    "size": 1.6,
    "icon": "⚔️",
    "elementalAffinity": "fire",
    "attackElement": "fire",
    "description": "C-rank fire dancer bound to the oni lineage.",
    "baseStats": {
      "hp": 70,
      "damage": 22,
      "defense": 13,
      "magic": 2,
      "speed": 56,
      "accuracy": 71,
      "evasion": 56,
      "size": 1.6,
      "physicalResistance": 0.16,
      "magicalResistance": 0.08,
      "crafting": 0.2
    },
    "skills": [],
    "skillList": [
      "Blazing Step",
      "Whirling Cut"
    ],
    "playstyleTemplate": "rat",
    "physicalResistance": 0.16,
    "magicalResistance": 0.08,
    "crafting": 0.2,
    "skillPools": {
      "passive": [
        {
          "id": "oni_dancer_passive_1",
          "name": "Fire Affinity",
          "type": "passive"
        },
        {
          "id": "oni_dancer_passive_2",
          "name": "Fire Dancer Constitution",
          "type": "passive"
        },
        {
          "id": "oni_dancer_passive_3",
          "name": "Battle Instinct",
          "type": "passive"
        },
        {
          "id": "oni_dancer_passive_4",
          "name": "Keen Awareness",
          "type": "passive"
        },
        {
          "id": "oni_dancer_passive_5",
          "name": "Relentless Resolve",
          "type": "passive"
        }
      ],
      "active": [
        {
          "id": "oni_dancer_active_1",
          "name": "Blazing Step",
          "type": "active"
        },
        {
          "id": "oni_dancer_active_2",
          "name": "Whirling Cut",
          "type": "active"
        },
        {
          "id": "oni_dancer_active_3",
          "name": "Rending Strike",
          "type": "active"
        },
        {
          "id": "oni_dancer_active_4",
          "name": "Crushing Blow",
          "type": "active"
        },
        {
          "id": "oni_dancer_active_5",
          "name": "Driving Assault",
          "type": "active"
        },
        {
          "id": "oni_dancer_active_6",
          "name": "Sweeping Cleave",
          "type": "active"
        },
        {
          "id": "oni_dancer_active_7",
          "name": "Relentless Rush",
          "type": "active"
        },
        {
          "id": "oni_dancer_active_8",
          "name": "Guardbreaker",
          "type": "active"
        },
        {
          "id": "oni_dancer_active_9",
          "name": "Savage Combo",
          "type": "active"
        },
        {
          "id": "oni_dancer_active_10",
          "name": "Counterattack",
          "type": "active"
        }
      ],
      "ultimate": [
        {
          "id": "oni_dancer_ultimate_1",
          "name": "Fire Dancer: Worldsplitter",
          "type": "ultimate"
        },
        {
          "id": "oni_dancer_ultimate_2",
          "name": "Apocalyptic Charge",
          "type": "ultimate"
        },
        {
          "id": "oni_dancer_ultimate_3",
          "name": "Sovereign Execution",
          "type": "ultimate"
        },
        {
          "id": "oni_dancer_ultimate_4",
          "name": "Cataclysmic Assault",
          "type": "ultimate"
        },
        {
          "id": "oni_dancer_ultimate_5",
          "name": "Endless Onslaught",
          "type": "ultimate"
        }
      ]
    },
    "unlockedPassiveSkillIds": [
      "oni_dancer_passive_4"
    ],
    "unlockedActiveSkillIds": [
      "oni_dancer_active_3",
      "oni_dancer_active_2",
      "oni_dancer_active_6",
      "oni_dancer_active_5"
    ],
    "unlockedUltimateSkillIds": [],
    "creatureSkillPools": true
  },
  {
    "id": "oni_hornguard",
    "name": "Horned Guard",
    "rank": "C",
    "role": "tank",
    "race": "oni",
    "raceSummonRequirement": "oni",
    "creationRankRequirement": "C",
    "baseXP": 383,
    "bp": 160,
    "ap": 160,
    "hp": 106,
    "damage": 18,
    "size": 2.4,
    "icon": "🛡️",
    "elementalAffinity": "fire",
    "attackElement": "fire",
    "description": "C-rank horned guard bound to the oni lineage.",
    "baseStats": {
      "hp": 106,
      "damage": 18,
      "defense": 29,
      "magic": 4,
      "speed": 34,
      "accuracy": 63,
      "evasion": 29,
      "size": 2.4,
      "physicalResistance": 0.16,
      "magicalResistance": 0.08,
      "crafting": 0.2
    },
    "skills": [],
    "skillList": [
      "Infernal Guard",
      "Gore"
    ],
    "playstyleTemplate": "orc",
    "physicalResistance": 0.16,
    "magicalResistance": 0.08,
    "crafting": 0.2,
    "skillPools": {
      "passive": [
        {
          "id": "oni_hornguard_passive_1",
          "name": "Fire Affinity",
          "type": "passive"
        },
        {
          "id": "oni_hornguard_passive_2",
          "name": "Horned Guard Constitution",
          "type": "passive"
        },
        {
          "id": "oni_hornguard_passive_3",
          "name": "Battle Instinct",
          "type": "passive"
        },
        {
          "id": "oni_hornguard_passive_4",
          "name": "Keen Awareness",
          "type": "passive"
        },
        {
          "id": "oni_hornguard_passive_5",
          "name": "Relentless Resolve",
          "type": "passive"
        }
      ],
      "active": [
        {
          "id": "oni_hornguard_active_1",
          "name": "Infernal Guard",
          "type": "active"
        },
        {
          "id": "oni_hornguard_active_2",
          "name": "Gore",
          "type": "active"
        },
        {
          "id": "oni_hornguard_active_3",
          "name": "Shield Bash",
          "type": "active"
        },
        {
          "id": "oni_hornguard_active_4",
          "name": "Iron Guard",
          "type": "active"
        },
        {
          "id": "oni_hornguard_active_5",
          "name": "Taunting Roar",
          "type": "active"
        },
        {
          "id": "oni_hornguard_active_6",
          "name": "Bulwark Stance",
          "type": "active"
        },
        {
          "id": "oni_hornguard_active_7",
          "name": "Counter Slam",
          "type": "active"
        },
        {
          "id": "oni_hornguard_active_8",
          "name": "Fortify",
          "type": "active"
        },
        {
          "id": "oni_hornguard_active_9",
          "name": "Intercept",
          "type": "active"
        },
        {
          "id": "oni_hornguard_active_10",
          "name": "Earthshaker",
          "type": "active"
        }
      ],
      "ultimate": [
        {
          "id": "oni_hornguard_ultimate_1",
          "name": "Horned Guard: Unbreakable Citadel",
          "type": "ultimate"
        },
        {
          "id": "oni_hornguard_ultimate_2",
          "name": "Mountain's Wrath",
          "type": "ultimate"
        },
        {
          "id": "oni_hornguard_ultimate_3",
          "name": "Eternal Aegis",
          "type": "ultimate"
        },
        {
          "id": "oni_hornguard_ultimate_4",
          "name": "Titan's Reprisal",
          "type": "ultimate"
        },
        {
          "id": "oni_hornguard_ultimate_5",
          "name": "Last Bastion",
          "type": "ultimate"
        }
      ]
    },
    "unlockedPassiveSkillIds": [
      "oni_hornguard_passive_5"
    ],
    "unlockedActiveSkillIds": [
      "oni_hornguard_active_10",
      "oni_hornguard_active_4",
      "oni_hornguard_active_3",
      "oni_hornguard_active_6"
    ],
    "unlockedUltimateSkillIds": [],
    "creatureSkillPools": true
  },
  {
    "id": "oni_champion",
    "name": "Oni Champion",
    "rank": "B",
    "role": "melee",
    "race": "oni",
    "raceSummonRequirement": "oni",
    "creationRankRequirement": "B",
    "baseXP": 711,
    "bp": 240,
    "ap": 240,
    "hp": 102,
    "damage": 31,
    "size": 2.5,
    "icon": "⚔️",
    "elementalAffinity": "fire",
    "attackElement": "fire",
    "description": "B-rank oni champion bound to the oni lineage.",
    "baseStats": {
      "hp": 102,
      "damage": 31,
      "defense": 20,
      "magic": 3,
      "speed": 58,
      "accuracy": 72,
      "evasion": 57,
      "size": 2.5,
      "physicalResistance": 0.16,
      "magicalResistance": 0.08,
      "crafting": 0.2
    },
    "skills": [],
    "skillList": [
      "Molten Cleave",
      "War Cry"
    ],
    "playstyleTemplate": "rat",
    "physicalResistance": 0.16,
    "magicalResistance": 0.08,
    "crafting": 0.2,
    "skillPools": {
      "passive": [
        {
          "id": "oni_champion_passive_1",
          "name": "Fire Affinity",
          "type": "passive"
        },
        {
          "id": "oni_champion_passive_2",
          "name": "Oni Champion Constitution",
          "type": "passive"
        },
        {
          "id": "oni_champion_passive_3",
          "name": "Battle Instinct",
          "type": "passive"
        },
        {
          "id": "oni_champion_passive_4",
          "name": "Keen Awareness",
          "type": "passive"
        },
        {
          "id": "oni_champion_passive_5",
          "name": "Relentless Resolve",
          "type": "passive"
        }
      ],
      "active": [
        {
          "id": "oni_champion_active_1",
          "name": "Molten Cleave",
          "type": "active"
        },
        {
          "id": "oni_champion_active_2",
          "name": "War Cry",
          "type": "active"
        },
        {
          "id": "oni_champion_active_3",
          "name": "Rending Strike",
          "type": "active"
        },
        {
          "id": "oni_champion_active_4",
          "name": "Crushing Blow",
          "type": "active"
        },
        {
          "id": "oni_champion_active_5",
          "name": "Driving Assault",
          "type": "active"
        },
        {
          "id": "oni_champion_active_6",
          "name": "Sweeping Cleave",
          "type": "active"
        },
        {
          "id": "oni_champion_active_7",
          "name": "Relentless Rush",
          "type": "active"
        },
        {
          "id": "oni_champion_active_8",
          "name": "Guardbreaker",
          "type": "active"
        },
        {
          "id": "oni_champion_active_9",
          "name": "Savage Combo",
          "type": "active"
        },
        {
          "id": "oni_champion_active_10",
          "name": "Counterattack",
          "type": "active"
        }
      ],
      "ultimate": [
        {
          "id": "oni_champion_ultimate_1",
          "name": "Oni Champion: Worldsplitter",
          "type": "ultimate"
        },
        {
          "id": "oni_champion_ultimate_2",
          "name": "Apocalyptic Charge",
          "type": "ultimate"
        },
        {
          "id": "oni_champion_ultimate_3",
          "name": "Sovereign Execution",
          "type": "ultimate"
        },
        {
          "id": "oni_champion_ultimate_4",
          "name": "Cataclysmic Assault",
          "type": "ultimate"
        },
        {
          "id": "oni_champion_ultimate_5",
          "name": "Endless Onslaught",
          "type": "ultimate"
        }
      ]
    },
    "unlockedPassiveSkillIds": [
      "oni_champion_passive_1"
    ],
    "unlockedActiveSkillIds": [
      "oni_champion_active_1",
      "oni_champion_active_5",
      "oni_champion_active_2",
      "oni_champion_active_10"
    ],
    "unlockedUltimateSkillIds": [],
    "creatureSkillPools": true
  },
  {
    "id": "oni_magi",
    "name": "Magma Magus",
    "rank": "B",
    "role": "ranged",
    "race": "oni",
    "raceSummonRequirement": "oni",
    "creationRankRequirement": "B",
    "baseXP": 613,
    "bp": 280,
    "ap": 280,
    "hp": 72,
    "damage": 38,
    "size": 1.1,
    "icon": "🏹",
    "elementalAffinity": "fire",
    "attackElement": "fire",
    "description": "B-rank magma magus bound to the oni lineage.",
    "baseStats": {
      "hp": 72,
      "damage": 38,
      "defense": 10,
      "magic": 12,
      "speed": 66,
      "accuracy": 84,
      "evasion": 64,
      "size": 1.1,
      "physicalResistance": 0.16,
      "magicalResistance": 0.08,
      "crafting": 0.2
    },
    "skills": [],
    "skillList": [
      "Magma Lance",
      "Flame Burst"
    ],
    "playstyleTemplate": "bat",
    "physicalResistance": 0.16,
    "magicalResistance": 0.08,
    "crafting": 0.2,
    "skillPools": {
      "passive": [
        {
          "id": "oni_magi_passive_1",
          "name": "Fire Affinity",
          "type": "passive"
        },
        {
          "id": "oni_magi_passive_2",
          "name": "Magma Magus Constitution",
          "type": "passive"
        },
        {
          "id": "oni_magi_passive_3",
          "name": "Battle Instinct",
          "type": "passive"
        },
        {
          "id": "oni_magi_passive_4",
          "name": "Keen Awareness",
          "type": "passive"
        },
        {
          "id": "oni_magi_passive_5",
          "name": "Relentless Resolve",
          "type": "passive"
        }
      ],
      "active": [
        {
          "id": "oni_magi_active_1",
          "name": "Magma Lance",
          "type": "active"
        },
        {
          "id": "oni_magi_active_2",
          "name": "Flame Burst",
          "type": "active"
        },
        {
          "id": "oni_magi_active_3",
          "name": "Piercing Shot",
          "type": "active"
        },
        {
          "id": "oni_magi_active_4",
          "name": "Rapid Volley",
          "type": "active"
        },
        {
          "id": "oni_magi_active_5",
          "name": "Marked Target",
          "type": "active"
        },
        {
          "id": "oni_magi_active_6",
          "name": "Suppressing Fire",
          "type": "active"
        },
        {
          "id": "oni_magi_active_7",
          "name": "Focused Aim",
          "type": "active"
        },
        {
          "id": "oni_magi_active_8",
          "name": "Elemental Bolt",
          "type": "active"
        },
        {
          "id": "oni_magi_active_9",
          "name": "Scattershot",
          "type": "active"
        },
        {
          "id": "oni_magi_active_10",
          "name": "Pinning Strike",
          "type": "active"
        }
      ],
      "ultimate": [
        {
          "id": "oni_magi_ultimate_1",
          "name": "Magma Magus: Starfall Barrage",
          "type": "ultimate"
        },
        {
          "id": "oni_magi_ultimate_2",
          "name": "Horizon Piercer",
          "type": "ultimate"
        },
        {
          "id": "oni_magi_ultimate_3",
          "name": "Tempest of Arrows",
          "type": "ultimate"
        },
        {
          "id": "oni_magi_ultimate_4",
          "name": "Annihilation Volley",
          "type": "ultimate"
        },
        {
          "id": "oni_magi_ultimate_5",
          "name": "Final Judgement",
          "type": "ultimate"
        }
      ]
    },
    "unlockedPassiveSkillIds": [
      "oni_magi_passive_3"
    ],
    "unlockedActiveSkillIds": [
      "oni_magi_active_8",
      "oni_magi_active_1",
      "oni_magi_active_9",
      "oni_magi_active_4"
    ],
    "unlockedUltimateSkillIds": [],
    "creatureSkillPools": true
  },
  {
    "id": "oni_tyrant",
    "name": "Flame Tyrant",
    "rank": "A",
    "role": "tank",
    "race": "oni",
    "raceSummonRequirement": "oni",
    "creationRankRequirement": "A",
    "baseXP": 1394,
    "bp": 400,
    "ap": 400,
    "hp": 227,
    "damage": 38,
    "size": 4.5,
    "icon": "🛡️",
    "elementalAffinity": "fire",
    "attackElement": "fire",
    "description": "A-rank flame tyrant bound to the oni lineage.",
    "baseStats": {
      "hp": 227,
      "damage": 38,
      "defense": 59,
      "magic": 8,
      "speed": 39,
      "accuracy": 66,
      "evasion": 32,
      "size": 4.5,
      "physicalResistance": 0.16,
      "magicalResistance": 0.08,
      "crafting": 0.2
    },
    "skills": [],
    "skillList": [
      "Lava Armor",
      "Tyrant's Roar"
    ],
    "playstyleTemplate": "orc",
    "physicalResistance": 0.16,
    "magicalResistance": 0.08,
    "crafting": 0.2,
    "skillPools": {
      "passive": [
        {
          "id": "oni_tyrant_passive_1",
          "name": "Fire Affinity",
          "type": "passive"
        },
        {
          "id": "oni_tyrant_passive_2",
          "name": "Flame Tyrant Constitution",
          "type": "passive"
        },
        {
          "id": "oni_tyrant_passive_3",
          "name": "Battle Instinct",
          "type": "passive"
        },
        {
          "id": "oni_tyrant_passive_4",
          "name": "Keen Awareness",
          "type": "passive"
        },
        {
          "id": "oni_tyrant_passive_5",
          "name": "Relentless Resolve",
          "type": "passive"
        }
      ],
      "active": [
        {
          "id": "oni_tyrant_active_1",
          "name": "Lava Armor",
          "type": "active"
        },
        {
          "id": "oni_tyrant_active_2",
          "name": "Tyrant's Roar",
          "type": "active"
        },
        {
          "id": "oni_tyrant_active_3",
          "name": "Shield Bash",
          "type": "active"
        },
        {
          "id": "oni_tyrant_active_4",
          "name": "Iron Guard",
          "type": "active"
        },
        {
          "id": "oni_tyrant_active_5",
          "name": "Taunting Roar",
          "type": "active"
        },
        {
          "id": "oni_tyrant_active_6",
          "name": "Bulwark Stance",
          "type": "active"
        },
        {
          "id": "oni_tyrant_active_7",
          "name": "Counter Slam",
          "type": "active"
        },
        {
          "id": "oni_tyrant_active_8",
          "name": "Fortify",
          "type": "active"
        },
        {
          "id": "oni_tyrant_active_9",
          "name": "Intercept",
          "type": "active"
        },
        {
          "id": "oni_tyrant_active_10",
          "name": "Earthshaker",
          "type": "active"
        }
      ],
      "ultimate": [
        {
          "id": "oni_tyrant_ultimate_1",
          "name": "Flame Tyrant: Unbreakable Citadel",
          "type": "ultimate"
        },
        {
          "id": "oni_tyrant_ultimate_2",
          "name": "Mountain's Wrath",
          "type": "ultimate"
        },
        {
          "id": "oni_tyrant_ultimate_3",
          "name": "Eternal Aegis",
          "type": "ultimate"
        },
        {
          "id": "oni_tyrant_ultimate_4",
          "name": "Titan's Reprisal",
          "type": "ultimate"
        },
        {
          "id": "oni_tyrant_ultimate_5",
          "name": "Last Bastion",
          "type": "ultimate"
        }
      ]
    },
    "unlockedPassiveSkillIds": [
      "oni_tyrant_passive_1"
    ],
    "unlockedActiveSkillIds": [
      "oni_tyrant_active_10",
      "oni_tyrant_active_6",
      "oni_tyrant_active_2",
      "oni_tyrant_active_8"
    ],
    "unlockedUltimateSkillIds": [],
    "creatureSkillPools": true
  },
  {
    "id": "oni_warlord",
    "name": "Oni Warlord",
    "rank": "A",
    "role": "melee",
    "race": "oni",
    "raceSummonRequirement": "oni",
    "creationRankRequirement": "A",
    "baseXP": 1255,
    "bp": 480,
    "ap": 480,
    "hp": 149,
    "damage": 46,
    "size": 2.8,
    "icon": "⚔️",
    "elementalAffinity": "fire",
    "attackElement": "fire",
    "description": "A-rank oni warlord bound to the oni lineage.",
    "baseStats": {
      "hp": 149,
      "damage": 46,
      "defense": 29,
      "magic": 5,
      "speed": 61,
      "accuracy": 74,
      "evasion": 59,
      "size": 2.8,
      "physicalResistance": 0.16,
      "magicalResistance": 0.08,
      "crafting": 0.2
    },
    "skills": [],
    "skillList": [
      "Earthshatter",
      "Relentless Assault"
    ],
    "playstyleTemplate": "rat",
    "physicalResistance": 0.16,
    "magicalResistance": 0.08,
    "crafting": 0.2,
    "skillPools": {
      "passive": [
        {
          "id": "oni_warlord_passive_1",
          "name": "Fire Affinity",
          "type": "passive"
        },
        {
          "id": "oni_warlord_passive_2",
          "name": "Oni Warlord Constitution",
          "type": "passive"
        },
        {
          "id": "oni_warlord_passive_3",
          "name": "Battle Instinct",
          "type": "passive"
        },
        {
          "id": "oni_warlord_passive_4",
          "name": "Keen Awareness",
          "type": "passive"
        },
        {
          "id": "oni_warlord_passive_5",
          "name": "Relentless Resolve",
          "type": "passive"
        }
      ],
      "active": [
        {
          "id": "oni_warlord_active_1",
          "name": "Earthshatter",
          "type": "active"
        },
        {
          "id": "oni_warlord_active_2",
          "name": "Relentless Assault",
          "type": "active"
        },
        {
          "id": "oni_warlord_active_3",
          "name": "Rending Strike",
          "type": "active"
        },
        {
          "id": "oni_warlord_active_4",
          "name": "Crushing Blow",
          "type": "active"
        },
        {
          "id": "oni_warlord_active_5",
          "name": "Driving Assault",
          "type": "active"
        },
        {
          "id": "oni_warlord_active_6",
          "name": "Sweeping Cleave",
          "type": "active"
        },
        {
          "id": "oni_warlord_active_7",
          "name": "Relentless Rush",
          "type": "active"
        },
        {
          "id": "oni_warlord_active_8",
          "name": "Guardbreaker",
          "type": "active"
        },
        {
          "id": "oni_warlord_active_9",
          "name": "Savage Combo",
          "type": "active"
        },
        {
          "id": "oni_warlord_active_10",
          "name": "Counterattack",
          "type": "active"
        }
      ],
      "ultimate": [
        {
          "id": "oni_warlord_ultimate_1",
          "name": "Oni Warlord: Worldsplitter",
          "type": "ultimate"
        },
        {
          "id": "oni_warlord_ultimate_2",
          "name": "Apocalyptic Charge",
          "type": "ultimate"
        },
        {
          "id": "oni_warlord_ultimate_3",
          "name": "Sovereign Execution",
          "type": "ultimate"
        },
        {
          "id": "oni_warlord_ultimate_4",
          "name": "Cataclysmic Assault",
          "type": "ultimate"
        },
        {
          "id": "oni_warlord_ultimate_5",
          "name": "Endless Onslaught",
          "type": "ultimate"
        }
      ]
    },
    "unlockedPassiveSkillIds": [
      "oni_warlord_passive_4"
    ],
    "unlockedActiveSkillIds": [
      "oni_warlord_active_3",
      "oni_warlord_active_8",
      "oni_warlord_active_1",
      "oni_warlord_active_6"
    ],
    "unlockedUltimateSkillIds": [],
    "creatureSkillPools": true
  },
  {
    "id": "oni_calamity",
    "name": "Calamity Oni",
    "rank": "S",
    "role": "melee",
    "race": "oni",
    "raceSummonRequirement": "oni",
    "creationRankRequirement": "S",
    "baseXP": 2055,
    "bp": 700,
    "ap": 700,
    "hp": 209,
    "damage": 65,
    "size": 5.5,
    "icon": "⚔️",
    "elementalAffinity": "fire",
    "attackElement": "fire",
    "description": "S-rank calamity oni bound to the oni lineage.",
    "baseStats": {
      "hp": 209,
      "damage": 65,
      "defense": 40,
      "magic": 7,
      "speed": 65,
      "accuracy": 77,
      "evasion": 62,
      "size": 5.5,
      "physicalResistance": 0.16,
      "magicalResistance": 0.08,
      "crafting": 0.2
    },
    "skills": [],
    "skillList": [
      "Cataclysm Fist",
      "Worldfire"
    ],
    "playstyleTemplate": "rat",
    "physicalResistance": 0.16,
    "magicalResistance": 0.08,
    "crafting": 0.2,
    "skillPools": {
      "passive": [
        {
          "id": "oni_calamity_passive_1",
          "name": "Fire Affinity",
          "type": "passive"
        },
        {
          "id": "oni_calamity_passive_2",
          "name": "Calamity Oni Constitution",
          "type": "passive"
        },
        {
          "id": "oni_calamity_passive_3",
          "name": "Battle Instinct",
          "type": "passive"
        },
        {
          "id": "oni_calamity_passive_4",
          "name": "Keen Awareness",
          "type": "passive"
        },
        {
          "id": "oni_calamity_passive_5",
          "name": "Relentless Resolve",
          "type": "passive"
        }
      ],
      "active": [
        {
          "id": "oni_calamity_active_1",
          "name": "Cataclysm Fist",
          "type": "active"
        },
        {
          "id": "oni_calamity_active_2",
          "name": "Worldfire",
          "type": "active"
        },
        {
          "id": "oni_calamity_active_3",
          "name": "Rending Strike",
          "type": "active"
        },
        {
          "id": "oni_calamity_active_4",
          "name": "Crushing Blow",
          "type": "active"
        },
        {
          "id": "oni_calamity_active_5",
          "name": "Driving Assault",
          "type": "active"
        },
        {
          "id": "oni_calamity_active_6",
          "name": "Sweeping Cleave",
          "type": "active"
        },
        {
          "id": "oni_calamity_active_7",
          "name": "Relentless Rush",
          "type": "active"
        },
        {
          "id": "oni_calamity_active_8",
          "name": "Guardbreaker",
          "type": "active"
        },
        {
          "id": "oni_calamity_active_9",
          "name": "Savage Combo",
          "type": "active"
        },
        {
          "id": "oni_calamity_active_10",
          "name": "Counterattack",
          "type": "active"
        }
      ],
      "ultimate": [
        {
          "id": "oni_calamity_ultimate_1",
          "name": "Calamity Oni: Worldsplitter",
          "type": "ultimate"
        },
        {
          "id": "oni_calamity_ultimate_2",
          "name": "Apocalyptic Charge",
          "type": "ultimate"
        },
        {
          "id": "oni_calamity_ultimate_3",
          "name": "Sovereign Execution",
          "type": "ultimate"
        },
        {
          "id": "oni_calamity_ultimate_4",
          "name": "Cataclysmic Assault",
          "type": "ultimate"
        },
        {
          "id": "oni_calamity_ultimate_5",
          "name": "Endless Onslaught",
          "type": "ultimate"
        }
      ]
    },
    "unlockedPassiveSkillIds": [
      "oni_calamity_passive_5"
    ],
    "unlockedActiveSkillIds": [
      "oni_calamity_active_2",
      "oni_calamity_active_3",
      "oni_calamity_active_1",
      "oni_calamity_active_8"
    ],
    "unlockedUltimateSkillIds": [],
    "creatureSkillPools": true
  },
  {
    "id": "oni_demonking",
    "name": "Demon King of Embers",
    "rank": "S",
    "role": "support",
    "race": "oni",
    "raceSummonRequirement": "oni",
    "creationRankRequirement": "S",
    "baseXP": 2098,
    "bp": 850,
    "ap": 850,
    "hp": 171,
    "damage": 35,
    "size": 4.8,
    "icon": "✨",
    "elementalAffinity": "fire",
    "attackElement": "fire",
    "description": "S-rank demon king of embers bound to the oni lineage.",
    "baseStats": {
      "hp": 171,
      "damage": 35,
      "defense": 30,
      "magic": 46,
      "speed": 54,
      "accuracy": 83,
      "evasion": 49,
      "size": 4.8,
      "physicalResistance": 0.16,
      "magicalResistance": 0.08,
      "crafting": 0.2
    },
    "skills": [],
    "skillList": [
      "Inferno Dominion",
      "Ashen Rebirth"
    ],
    "playstyleTemplate": "slime",
    "physicalResistance": 0.16,
    "magicalResistance": 0.08,
    "crafting": 0.2,
    "skillPools": {
      "passive": [
        {
          "id": "oni_demonking_passive_1",
          "name": "Fire Affinity",
          "type": "passive"
        },
        {
          "id": "oni_demonking_passive_2",
          "name": "Demon King of Embers Constitution",
          "type": "passive"
        },
        {
          "id": "oni_demonking_passive_3",
          "name": "Battle Instinct",
          "type": "passive"
        },
        {
          "id": "oni_demonking_passive_4",
          "name": "Keen Awareness",
          "type": "passive"
        },
        {
          "id": "oni_demonking_passive_5",
          "name": "Relentless Resolve",
          "type": "passive"
        }
      ],
      "active": [
        {
          "id": "oni_demonking_active_1",
          "name": "Inferno Dominion",
          "type": "active"
        },
        {
          "id": "oni_demonking_active_2",
          "name": "Ashen Rebirth",
          "type": "active"
        },
        {
          "id": "oni_demonking_active_3",
          "name": "Mending Pulse",
          "type": "active"
        },
        {
          "id": "oni_demonking_active_4",
          "name": "Protective Ward",
          "type": "active"
        },
        {
          "id": "oni_demonking_active_5",
          "name": "Battle Hymn",
          "type": "active"
        },
        {
          "id": "oni_demonking_active_6",
          "name": "Cleansing Light",
          "type": "active"
        },
        {
          "id": "oni_demonking_active_7",
          "name": "Empower Ally",
          "type": "active"
        },
        {
          "id": "oni_demonking_active_8",
          "name": "Restorative Wave",
          "type": "active"
        },
        {
          "id": "oni_demonking_active_9",
          "name": "Spirit Link",
          "type": "active"
        },
        {
          "id": "oni_demonking_active_10",
          "name": "Sanctuary",
          "type": "active"
        }
      ],
      "ultimate": [
        {
          "id": "oni_demonking_ultimate_1",
          "name": "Demon King of Embers: Miracle of the Ages",
          "type": "ultimate"
        },
        {
          "id": "oni_demonking_ultimate_2",
          "name": "Ascendant Benediction",
          "type": "ultimate"
        },
        {
          "id": "oni_demonking_ultimate_3",
          "name": "Celestial Renewal",
          "type": "ultimate"
        },
        {
          "id": "oni_demonking_ultimate_4",
          "name": "Grand Communion",
          "type": "ultimate"
        },
        {
          "id": "oni_demonking_ultimate_5",
          "name": "Worldward Sanctuary",
          "type": "ultimate"
        }
      ]
    },
    "unlockedPassiveSkillIds": [
      "oni_demonking_passive_2"
    ],
    "unlockedActiveSkillIds": [
      "oni_demonking_active_1",
      "oni_demonking_active_10",
      "oni_demonking_active_8",
      "oni_demonking_active_9"
    ],
    "unlockedUltimateSkillIds": [],
    "creatureSkillPools": true
  },
  {
    "id": "demonic_fiendling",
    "name": "Imp",
    "rank": "E",
    "role": "melee",
    "race": "demon",
    "raceSummonRequirement": "demonic",
    "creationRankRequirement": "E",
    "baseXP": 50,
    "bp": 5,
    "ap": 5,
    "hp": 37,
    "damage": 11,
    "size": 0.7,
    "icon": "⚔️",
    "elementalAffinity": "dark",
    "attackElement": "dark",
    "description": "E-rank imp, a fast lesser demon bound to the Demonic lineage.",
    "baseStats": {
      "hp": 37,
      "damage": 11,
      "defense": 7,
      "magic": 4,
      "speed": 59,
      "accuracy": 70,
      "evasion": 55,
      "size": 0.7,
      "physicalResistance": 0.2,
      "magicalResistance": 0.12,
      "crafting": 0.15
    },
    "skills": [],
    "skillList": [
      "Rend",
      "Skulk"
    ],
    "playstyleTemplate": "rat",
    "physicalResistance": 0.2,
    "magicalResistance": 0.12,
    "crafting": 0.15,
    "magicAttackMultiplier": 1.15,
    "racialCombatTraits": [
      "high_health",
      "high_physical_defense",
      "powerful_magic_attacks"
    ],
    "skillPools": {
      "passive": [
        {
          "id": "demonic_fiendling_passive_1",
          "name": "Dark Affinity",
          "type": "passive"
        },
        {
          "id": "demonic_fiendling_passive_2",
          "name": "Imp Constitution",
          "type": "passive"
        },
        {
          "id": "demonic_fiendling_passive_3",
          "name": "Battle Instinct",
          "type": "passive"
        },
        {
          "id": "demonic_fiendling_passive_4",
          "name": "Keen Awareness",
          "type": "passive"
        },
        {
          "id": "demonic_fiendling_passive_5",
          "name": "Relentless Resolve",
          "type": "passive"
        }
      ],
      "active": [
        {
          "id": "demonic_fiendling_active_1",
          "name": "Rend",
          "type": "active"
        },
        {
          "id": "demonic_fiendling_active_2",
          "name": "Skulk",
          "type": "active"
        },
        {
          "id": "demonic_fiendling_active_3",
          "name": "Rending Strike",
          "type": "active"
        },
        {
          "id": "demonic_fiendling_active_4",
          "name": "Crushing Blow",
          "type": "active"
        },
        {
          "id": "demonic_fiendling_active_5",
          "name": "Driving Assault",
          "type": "active"
        },
        {
          "id": "demonic_fiendling_active_6",
          "name": "Sweeping Cleave",
          "type": "active"
        },
        {
          "id": "demonic_fiendling_active_7",
          "name": "Relentless Rush",
          "type": "active"
        },
        {
          "id": "demonic_fiendling_active_8",
          "name": "Guardbreaker",
          "type": "active"
        },
        {
          "id": "demonic_fiendling_active_9",
          "name": "Savage Combo",
          "type": "active"
        },
        {
          "id": "demonic_fiendling_active_10",
          "name": "Counterattack",
          "type": "active"
        }
      ],
      "ultimate": [
        {
          "id": "demonic_fiendling_ultimate_1",
          "name": "Imp: Worldsplitter",
          "type": "ultimate"
        },
        {
          "id": "demonic_fiendling_ultimate_2",
          "name": "Apocalyptic Charge",
          "type": "ultimate"
        },
        {
          "id": "demonic_fiendling_ultimate_3",
          "name": "Sovereign Execution",
          "type": "ultimate"
        },
        {
          "id": "demonic_fiendling_ultimate_4",
          "name": "Cataclysmic Assault",
          "type": "ultimate"
        },
        {
          "id": "demonic_fiendling_ultimate_5",
          "name": "Endless Onslaught",
          "type": "ultimate"
        }
      ]
    },
    "unlockedPassiveSkillIds": [
      "demonic_fiendling_passive_2"
    ],
    "unlockedActiveSkillIds": [
      "demonic_fiendling_active_10",
      "demonic_fiendling_active_6",
      "demonic_fiendling_active_2",
      "demonic_fiendling_active_9"
    ],
    "unlockedUltimateSkillIds": [],
    "creatureSkillPools": true
  },
  {
    "id": "demonic_hellhound",
    "name": "Cerberus",
    "rank": "D",
    "role": "melee",
    "race": "demon",
    "raceSummonRequirement": "demonic",
    "creationRankRequirement": "D",
    "baseXP": 165,
    "bp": 20,
    "ap": 20,
    "hp": 47,
    "damage": 13,
    "size": 1.8,
    "icon": "⚔️",
    "elementalAffinity": "fire",
    "attackElement": "fire",
    "description": "D-rank three-headed hound of the Demonic lineage, a brutal close-range guardian.",
    "baseStats": {
      "hp": 47,
      "damage": 13,
      "defense": 8,
      "magic": 4,
      "speed": 60,
      "accuracy": 70,
      "evasion": 55,
      "size": 1.8,
      "physicalResistance": 0.22,
      "magicalResistance": 0.13,
      "crafting": 0.15
    },
    "skills": [],
    "skillList": [
      "Flame Bite",
      "Blood Scent"
    ],
    "playstyleTemplate": "rat",
    "physicalResistance": 0.22,
    "magicalResistance": 0.13,
    "crafting": 0.15,
    "magicAttackMultiplier": 1.22,
    "racialCombatTraits": [
      "high_health",
      "high_physical_defense",
      "powerful_magic_attacks"
    ],
    "skillPools": {
      "passive": [
        {
          "id": "demonic_hellhound_passive_1",
          "name": "Fire Affinity",
          "type": "passive"
        },
        {
          "id": "demonic_hellhound_passive_2",
          "name": "Cerberus Constitution",
          "type": "passive"
        },
        {
          "id": "demonic_hellhound_passive_3",
          "name": "Battle Instinct",
          "type": "passive"
        },
        {
          "id": "demonic_hellhound_passive_4",
          "name": "Keen Awareness",
          "type": "passive"
        },
        {
          "id": "demonic_hellhound_passive_5",
          "name": "Relentless Resolve",
          "type": "passive"
        }
      ],
      "active": [
        {
          "id": "demonic_hellhound_active_1",
          "name": "Flame Bite",
          "type": "active"
        },
        {
          "id": "demonic_hellhound_active_2",
          "name": "Blood Scent",
          "type": "active"
        },
        {
          "id": "demonic_hellhound_active_3",
          "name": "Rending Strike",
          "type": "active"
        },
        {
          "id": "demonic_hellhound_active_4",
          "name": "Crushing Blow",
          "type": "active"
        },
        {
          "id": "demonic_hellhound_active_5",
          "name": "Driving Assault",
          "type": "active"
        },
        {
          "id": "demonic_hellhound_active_6",
          "name": "Sweeping Cleave",
          "type": "active"
        },
        {
          "id": "demonic_hellhound_active_7",
          "name": "Relentless Rush",
          "type": "active"
        },
        {
          "id": "demonic_hellhound_active_8",
          "name": "Guardbreaker",
          "type": "active"
        },
        {
          "id": "demonic_hellhound_active_9",
          "name": "Savage Combo",
          "type": "active"
        },
        {
          "id": "demonic_hellhound_active_10",
          "name": "Counterattack",
          "type": "active"
        }
      ],
      "ultimate": [
        {
          "id": "demonic_hellhound_ultimate_1",
          "name": "Cerberus: Worldsplitter",
          "type": "ultimate"
        },
        {
          "id": "demonic_hellhound_ultimate_2",
          "name": "Apocalyptic Charge",
          "type": "ultimate"
        },
        {
          "id": "demonic_hellhound_ultimate_3",
          "name": "Sovereign Execution",
          "type": "ultimate"
        },
        {
          "id": "demonic_hellhound_ultimate_4",
          "name": "Cataclysmic Assault",
          "type": "ultimate"
        },
        {
          "id": "demonic_hellhound_ultimate_5",
          "name": "Endless Onslaught",
          "type": "ultimate"
        }
      ]
    },
    "unlockedPassiveSkillIds": [
      "demonic_hellhound_passive_3"
    ],
    "unlockedActiveSkillIds": [
      "demonic_hellhound_active_6",
      "demonic_hellhound_active_5",
      "demonic_hellhound_active_4",
      "demonic_hellhound_active_1"
    ],
    "unlockedUltimateSkillIds": [],
    "creatureSkillPools": true
  },
  {
    "id": "demonic_screecher",
    "name": "Abyss Screecher",
    "rank": "D",
    "role": "ranged",
    "race": "demon",
    "raceSummonRequirement": "demonic",
    "creationRankRequirement": "D",
    "baseXP": 158,
    "bp": 60,
    "ap": 60,
    "hp": 34,
    "damage": 15,
    "size": 1,
    "icon": "🏹",
    "elementalAffinity": "dark",
    "attackElement": "dark",
    "description": "D-rank abyss screecher bound to the demonic lineage.",
    "baseStats": {
      "hp": 34,
      "damage": 15,
      "defense": 5,
      "magic": 13,
      "speed": 68,
      "accuracy": 82,
      "evasion": 62,
      "size": 1,
      "physicalResistance": 0.22,
      "magicalResistance": 0.13,
      "crafting": 0.15
    },
    "skills": [],
    "skillList": [
      "Dread Shriek",
      "Shadow Spit"
    ],
    "playstyleTemplate": "bat",
    "physicalResistance": 0.22,
    "magicalResistance": 0.13,
    "crafting": 0.15,
    "magicAttackMultiplier": 1.22,
    "racialCombatTraits": [
      "high_health",
      "high_physical_defense",
      "powerful_magic_attacks"
    ],
    "skillPools": {
      "passive": [
        {
          "id": "demonic_screecher_passive_1",
          "name": "Dark Affinity",
          "type": "passive"
        },
        {
          "id": "demonic_screecher_passive_2",
          "name": "Abyss Screecher Constitution",
          "type": "passive"
        },
        {
          "id": "demonic_screecher_passive_3",
          "name": "Battle Instinct",
          "type": "passive"
        },
        {
          "id": "demonic_screecher_passive_4",
          "name": "Keen Awareness",
          "type": "passive"
        },
        {
          "id": "demonic_screecher_passive_5",
          "name": "Relentless Resolve",
          "type": "passive"
        }
      ],
      "active": [
        {
          "id": "demonic_screecher_active_1",
          "name": "Dread Shriek",
          "type": "active"
        },
        {
          "id": "demonic_screecher_active_2",
          "name": "Shadow Spit",
          "type": "active"
        },
        {
          "id": "demonic_screecher_active_3",
          "name": "Piercing Shot",
          "type": "active"
        },
        {
          "id": "demonic_screecher_active_4",
          "name": "Rapid Volley",
          "type": "active"
        },
        {
          "id": "demonic_screecher_active_5",
          "name": "Marked Target",
          "type": "active"
        },
        {
          "id": "demonic_screecher_active_6",
          "name": "Suppressing Fire",
          "type": "active"
        },
        {
          "id": "demonic_screecher_active_7",
          "name": "Focused Aim",
          "type": "active"
        },
        {
          "id": "demonic_screecher_active_8",
          "name": "Elemental Bolt",
          "type": "active"
        },
        {
          "id": "demonic_screecher_active_9",
          "name": "Scattershot",
          "type": "active"
        },
        {
          "id": "demonic_screecher_active_10",
          "name": "Pinning Strike",
          "type": "active"
        }
      ],
      "ultimate": [
        {
          "id": "demonic_screecher_ultimate_1",
          "name": "Abyss Screecher: Starfall Barrage",
          "type": "ultimate"
        },
        {
          "id": "demonic_screecher_ultimate_2",
          "name": "Horizon Piercer",
          "type": "ultimate"
        },
        {
          "id": "demonic_screecher_ultimate_3",
          "name": "Tempest of Arrows",
          "type": "ultimate"
        },
        {
          "id": "demonic_screecher_ultimate_4",
          "name": "Annihilation Volley",
          "type": "ultimate"
        },
        {
          "id": "demonic_screecher_ultimate_5",
          "name": "Final Judgement",
          "type": "ultimate"
        }
      ]
    },
    "unlockedPassiveSkillIds": [
      "demonic_screecher_passive_2"
    ],
    "unlockedActiveSkillIds": [
      "demonic_screecher_active_3",
      "demonic_screecher_active_1",
      "demonic_screecher_active_6",
      "demonic_screecher_active_5"
    ],
    "unlockedUltimateSkillIds": [],
    "creatureSkillPools": true
  },
  {
    "id": "demonic_succubus",
    "name": "Succubus",
    "rank": "C",
    "role": "support",
    "race": "demon",
    "raceSummonRequirement": "demonic",
    "creationRankRequirement": "C",
    "baseXP": 362,
    "bp": 100,
    "ap": 100,
    "hp": 58,
    "damage": 11,
    "size": 1.7,
    "icon": "✨",
    "elementalAffinity": "dark",
    "attackElement": "dark",
    "description": "C-rank succubus bound to the demonic lineage.",
    "baseStats": {
      "hp": 58,
      "damage": 11,
      "defense": 10,
      "magic": 41,
      "speed": 49,
      "accuracy": 77,
      "evasion": 43,
      "size": 1.7,
      "physicalResistance": 0.24,
      "magicalResistance": 0.14,
      "crafting": 0.15
    },
    "skills": [],
    "skillList": [
      "Bewitch",
      "Siphon"
    ],
    "playstyleTemplate": "slime",
    "physicalResistance": 0.24,
    "magicalResistance": 0.14,
    "crafting": 0.15,
    "magicAttackMultiplier": 1.29,
    "racialCombatTraits": [
      "high_health",
      "high_physical_defense",
      "powerful_magic_attacks"
    ],
    "skillPools": {
      "passive": [
        {
          "id": "demonic_succubus_passive_1",
          "name": "Dark Affinity",
          "type": "passive"
        },
        {
          "id": "demonic_succubus_passive_2",
          "name": "Succubus Constitution",
          "type": "passive"
        },
        {
          "id": "demonic_succubus_passive_3",
          "name": "Battle Instinct",
          "type": "passive"
        },
        {
          "id": "demonic_succubus_passive_4",
          "name": "Keen Awareness",
          "type": "passive"
        },
        {
          "id": "demonic_succubus_passive_5",
          "name": "Relentless Resolve",
          "type": "passive"
        }
      ],
      "active": [
        {
          "id": "demonic_succubus_active_1",
          "name": "Bewitch",
          "type": "active"
        },
        {
          "id": "demonic_succubus_active_2",
          "name": "Siphon",
          "type": "active"
        },
        {
          "id": "demonic_succubus_active_3",
          "name": "Mending Pulse",
          "type": "active"
        },
        {
          "id": "demonic_succubus_active_4",
          "name": "Protective Ward",
          "type": "active"
        },
        {
          "id": "demonic_succubus_active_5",
          "name": "Battle Hymn",
          "type": "active"
        },
        {
          "id": "demonic_succubus_active_6",
          "name": "Cleansing Light",
          "type": "active"
        },
        {
          "id": "demonic_succubus_active_7",
          "name": "Empower Ally",
          "type": "active"
        },
        {
          "id": "demonic_succubus_active_8",
          "name": "Restorative Wave",
          "type": "active"
        },
        {
          "id": "demonic_succubus_active_9",
          "name": "Spirit Link",
          "type": "active"
        },
        {
          "id": "demonic_succubus_active_10",
          "name": "Sanctuary",
          "type": "active"
        }
      ],
      "ultimate": [
        {
          "id": "demonic_succubus_ultimate_1",
          "name": "Succubus: Miracle of the Ages",
          "type": "ultimate"
        },
        {
          "id": "demonic_succubus_ultimate_2",
          "name": "Ascendant Benediction",
          "type": "ultimate"
        },
        {
          "id": "demonic_succubus_ultimate_3",
          "name": "Celestial Renewal",
          "type": "ultimate"
        },
        {
          "id": "demonic_succubus_ultimate_4",
          "name": "Grand Communion",
          "type": "ultimate"
        },
        {
          "id": "demonic_succubus_ultimate_5",
          "name": "Worldward Sanctuary",
          "type": "ultimate"
        }
      ]
    },
    "unlockedPassiveSkillIds": [
      "demonic_succubus_passive_2"
    ],
    "unlockedActiveSkillIds": [
      "demonic_succubus_active_10",
      "demonic_succubus_active_3",
      "demonic_succubus_active_4",
      "demonic_succubus_active_9"
    ],
    "unlockedUltimateSkillIds": [],
    "creatureSkillPools": true
  },
  {
    "id": "demonic_hellknight",
    "name": "Hellknight",
    "rank": "C",
    "role": "tank",
    "race": "demon",
    "raceSummonRequirement": "demonic",
    "creationRankRequirement": "C",
    "baseXP": 400,
    "bp": 120,
    "ap": 120,
    "hp": 107,
    "damage": 16,
    "size": 2.2,
    "icon": "🛡️",
    "elementalAffinity": "fire",
    "attackElement": "fire",
    "description": "C-rank hellknight bound to the demonic lineage.",
    "baseStats": {
      "hp": 107,
      "damage": 16,
      "defense": 29,
      "magic": 10,
      "speed": 37,
      "accuracy": 63,
      "evasion": 29,
      "size": 2.2,
      "physicalResistance": 0.24,
      "magicalResistance": 0.14,
      "crafting": 0.15
    },
    "skills": [],
    "skillList": [
      "Demonic Guard",
      "Hellfire Slash"
    ],
    "playstyleTemplate": "orc",
    "physicalResistance": 0.24,
    "magicalResistance": 0.14,
    "crafting": 0.15,
    "magicAttackMultiplier": 1.29,
    "racialCombatTraits": [
      "high_health",
      "high_physical_defense",
      "powerful_magic_attacks"
    ],
    "skillPools": {
      "passive": [
        {
          "id": "demonic_hellknight_passive_1",
          "name": "Fire Affinity",
          "type": "passive"
        },
        {
          "id": "demonic_hellknight_passive_2",
          "name": "Hellknight Constitution",
          "type": "passive"
        },
        {
          "id": "demonic_hellknight_passive_3",
          "name": "Battle Instinct",
          "type": "passive"
        },
        {
          "id": "demonic_hellknight_passive_4",
          "name": "Keen Awareness",
          "type": "passive"
        },
        {
          "id": "demonic_hellknight_passive_5",
          "name": "Relentless Resolve",
          "type": "passive"
        }
      ],
      "active": [
        {
          "id": "demonic_hellknight_active_1",
          "name": "Demonic Guard",
          "type": "active"
        },
        {
          "id": "demonic_hellknight_active_2",
          "name": "Hellfire Slash",
          "type": "active"
        },
        {
          "id": "demonic_hellknight_active_3",
          "name": "Shield Bash",
          "type": "active"
        },
        {
          "id": "demonic_hellknight_active_4",
          "name": "Iron Guard",
          "type": "active"
        },
        {
          "id": "demonic_hellknight_active_5",
          "name": "Taunting Roar",
          "type": "active"
        },
        {
          "id": "demonic_hellknight_active_6",
          "name": "Bulwark Stance",
          "type": "active"
        },
        {
          "id": "demonic_hellknight_active_7",
          "name": "Counter Slam",
          "type": "active"
        },
        {
          "id": "demonic_hellknight_active_8",
          "name": "Fortify",
          "type": "active"
        },
        {
          "id": "demonic_hellknight_active_9",
          "name": "Intercept",
          "type": "active"
        },
        {
          "id": "demonic_hellknight_active_10",
          "name": "Earthshaker",
          "type": "active"
        }
      ],
      "ultimate": [
        {
          "id": "demonic_hellknight_ultimate_1",
          "name": "Hellknight: Unbreakable Citadel",
          "type": "ultimate"
        },
        {
          "id": "demonic_hellknight_ultimate_2",
          "name": "Mountain's Wrath",
          "type": "ultimate"
        },
        {
          "id": "demonic_hellknight_ultimate_3",
          "name": "Eternal Aegis",
          "type": "ultimate"
        },
        {
          "id": "demonic_hellknight_ultimate_4",
          "name": "Titan's Reprisal",
          "type": "ultimate"
        },
        {
          "id": "demonic_hellknight_ultimate_5",
          "name": "Last Bastion",
          "type": "ultimate"
        }
      ]
    },
    "unlockedPassiveSkillIds": [
      "demonic_hellknight_passive_1"
    ],
    "unlockedActiveSkillIds": [
      "demonic_hellknight_active_4",
      "demonic_hellknight_active_3",
      "demonic_hellknight_active_8",
      "demonic_hellknight_active_10"
    ],
    "unlockedUltimateSkillIds": [],
    "creatureSkillPools": true
  },
  {
    "id": "demonic_dreadstalker",
    "name": "Dreadstalker",
    "rank": "C",
    "role": "melee",
    "race": "demon",
    "raceSummonRequirement": "demonic",
    "creationRankRequirement": "C",
    "baseXP": 333,
    "bp": 160,
    "ap": 160,
    "hp": 70,
    "damage": 19,
    "size": 1,
    "icon": "⚔️",
    "elementalAffinity": "dark",
    "attackElement": "dark",
    "description": "C-rank dreadstalker bound to the demonic lineage.",
    "baseStats": {
      "hp": 70,
      "damage": 19,
      "defense": 13,
      "magic": 5,
      "speed": 62,
      "accuracy": 71,
      "evasion": 56,
      "size": 1,
      "physicalResistance": 0.24,
      "magicalResistance": 0.14,
      "crafting": 0.15
    },
    "skills": [],
    "skillList": [
      "Shadow Pounce",
      "Fear Mark"
    ],
    "playstyleTemplate": "rat",
    "physicalResistance": 0.24,
    "magicalResistance": 0.14,
    "crafting": 0.15,
    "magicAttackMultiplier": 1.29,
    "racialCombatTraits": [
      "high_health",
      "high_physical_defense",
      "powerful_magic_attacks"
    ],
    "skillPools": {
      "passive": [
        {
          "id": "demonic_dreadstalker_passive_1",
          "name": "Dark Affinity",
          "type": "passive"
        },
        {
          "id": "demonic_dreadstalker_passive_2",
          "name": "Dreadstalker Constitution",
          "type": "passive"
        },
        {
          "id": "demonic_dreadstalker_passive_3",
          "name": "Battle Instinct",
          "type": "passive"
        },
        {
          "id": "demonic_dreadstalker_passive_4",
          "name": "Keen Awareness",
          "type": "passive"
        },
        {
          "id": "demonic_dreadstalker_passive_5",
          "name": "Relentless Resolve",
          "type": "passive"
        }
      ],
      "active": [
        {
          "id": "demonic_dreadstalker_active_1",
          "name": "Shadow Pounce",
          "type": "active"
        },
        {
          "id": "demonic_dreadstalker_active_2",
          "name": "Fear Mark",
          "type": "active"
        },
        {
          "id": "demonic_dreadstalker_active_3",
          "name": "Rending Strike",
          "type": "active"
        },
        {
          "id": "demonic_dreadstalker_active_4",
          "name": "Crushing Blow",
          "type": "active"
        },
        {
          "id": "demonic_dreadstalker_active_5",
          "name": "Driving Assault",
          "type": "active"
        },
        {
          "id": "demonic_dreadstalker_active_6",
          "name": "Sweeping Cleave",
          "type": "active"
        },
        {
          "id": "demonic_dreadstalker_active_7",
          "name": "Relentless Rush",
          "type": "active"
        },
        {
          "id": "demonic_dreadstalker_active_8",
          "name": "Guardbreaker",
          "type": "active"
        },
        {
          "id": "demonic_dreadstalker_active_9",
          "name": "Savage Combo",
          "type": "active"
        },
        {
          "id": "demonic_dreadstalker_active_10",
          "name": "Counterattack",
          "type": "active"
        }
      ],
      "ultimate": [
        {
          "id": "demonic_dreadstalker_ultimate_1",
          "name": "Dreadstalker: Worldsplitter",
          "type": "ultimate"
        },
        {
          "id": "demonic_dreadstalker_ultimate_2",
          "name": "Apocalyptic Charge",
          "type": "ultimate"
        },
        {
          "id": "demonic_dreadstalker_ultimate_3",
          "name": "Sovereign Execution",
          "type": "ultimate"
        },
        {
          "id": "demonic_dreadstalker_ultimate_4",
          "name": "Cataclysmic Assault",
          "type": "ultimate"
        },
        {
          "id": "demonic_dreadstalker_ultimate_5",
          "name": "Endless Onslaught",
          "type": "ultimate"
        }
      ]
    },
    "unlockedPassiveSkillIds": [
      "demonic_dreadstalker_passive_2"
    ],
    "unlockedActiveSkillIds": [
      "demonic_dreadstalker_active_3",
      "demonic_dreadstalker_active_1",
      "demonic_dreadstalker_active_10",
      "demonic_dreadstalker_active_5"
    ],
    "unlockedUltimateSkillIds": [],
    "creatureSkillPools": true
  },
  {
    "id": "demonic_abomination",
    "name": "Abyssal Abomination",
    "rank": "B",
    "role": "tank",
    "race": "demon",
    "raceSummonRequirement": "demonic",
    "creationRankRequirement": "B",
    "baseXP": 955,
    "bp": 240,
    "ap": 240,
    "hp": 157,
    "damage": 24,
    "size": 5.5,
    "icon": "🛡️",
    "elementalAffinity": "dark",
    "attackElement": "dark",
    "description": "B-rank abyssal abomination bound to the demonic lineage.",
    "baseStats": {
      "hp": 157,
      "damage": 24,
      "defense": 41,
      "magic": 14,
      "speed": 39,
      "accuracy": 64,
      "evasion": 30,
      "size": 5.5,
      "physicalResistance": 0.26,
      "magicalResistance": 0.16,
      "crafting": 0.15
    },
    "skills": [],
    "skillList": [
      "Ruinous Slam",
      "Unnatural Regeneration",
      "Abyssal Rupture"
    ],
    "playstyleTemplate": "orc",
    "physicalResistance": 0.26,
    "magicalResistance": 0.16,
    "crafting": 0.15,
    "magicAttackMultiplier": 1.36,
    "racialCombatTraits": [
      "high_health",
      "high_physical_defense",
      "powerful_magic_attacks"
    ],
    "skillPools": {
      "passive": [
        {
          "id": "demonic_abomination_passive_1",
          "name": "Dark Affinity",
          "type": "passive"
        },
        {
          "id": "demonic_abomination_passive_2",
          "name": "Abyssal Abomination Constitution",
          "type": "passive"
        },
        {
          "id": "demonic_abomination_passive_3",
          "name": "Battle Instinct",
          "type": "passive"
        },
        {
          "id": "demonic_abomination_passive_4",
          "name": "Keen Awareness",
          "type": "passive"
        },
        {
          "id": "demonic_abomination_passive_5",
          "name": "Relentless Resolve",
          "type": "passive"
        }
      ],
      "active": [
        {
          "id": "demonic_abomination_active_1",
          "name": "Ruinous Slam",
          "type": "active"
        },
        {
          "id": "demonic_abomination_active_2",
          "name": "Unnatural Regeneration",
          "type": "active"
        },
        {
          "id": "demonic_abomination_active_3",
          "name": "Abyssal Rupture",
          "type": "active"
        },
        {
          "id": "demonic_abomination_active_4",
          "name": "Shield Bash",
          "type": "active"
        },
        {
          "id": "demonic_abomination_active_5",
          "name": "Iron Guard",
          "type": "active"
        },
        {
          "id": "demonic_abomination_active_6",
          "name": "Taunting Roar",
          "type": "active"
        },
        {
          "id": "demonic_abomination_active_7",
          "name": "Bulwark Stance",
          "type": "active"
        },
        {
          "id": "demonic_abomination_active_8",
          "name": "Counter Slam",
          "type": "active"
        },
        {
          "id": "demonic_abomination_active_9",
          "name": "Fortify",
          "type": "active"
        },
        {
          "id": "demonic_abomination_active_10",
          "name": "Intercept",
          "type": "active"
        }
      ],
      "ultimate": [
        {
          "id": "demonic_abomination_ultimate_1",
          "name": "Abyssal Abomination: Unbreakable Citadel",
          "type": "ultimate"
        },
        {
          "id": "demonic_abomination_ultimate_2",
          "name": "Mountain's Wrath",
          "type": "ultimate"
        },
        {
          "id": "demonic_abomination_ultimate_3",
          "name": "Eternal Aegis",
          "type": "ultimate"
        },
        {
          "id": "demonic_abomination_ultimate_4",
          "name": "Titan's Reprisal",
          "type": "ultimate"
        },
        {
          "id": "demonic_abomination_ultimate_5",
          "name": "Last Bastion",
          "type": "ultimate"
        }
      ]
    },
    "unlockedPassiveSkillIds": [
      "demonic_abomination_passive_5"
    ],
    "unlockedActiveSkillIds": [
      "demonic_abomination_active_10",
      "demonic_abomination_active_6",
      "demonic_abomination_active_4",
      "demonic_abomination_active_1"
    ],
    "unlockedUltimateSkillIds": [],
    "creatureSkillPools": true
  },
  {
    "id": "demonic_doomcaster",
    "name": "Doomcaster",
    "rank": "B",
    "role": "ranged",
    "race": "demon",
    "raceSummonRequirement": "demonic",
    "creationRankRequirement": "B",
    "baseXP": 726,
    "bp": 280,
    "ap": 280,
    "hp": 72,
    "damage": 33,
    "size": 1.3,
    "icon": "🏹",
    "elementalAffinity": "dark",
    "attackElement": "dark",
    "description": "B-rank doomcaster bound to the demonic lineage.",
    "baseStats": {
      "hp": 72,
      "damage": 33,
      "defense": 10,
      "magic": 31,
      "speed": 72,
      "accuracy": 84,
      "evasion": 64,
      "size": 1.3,
      "physicalResistance": 0.26,
      "magicalResistance": 0.16,
      "crafting": 0.15
    },
    "skills": [],
    "skillList": [
      "Doom Bolt",
      "Soul Flare",
      "Abyssal Rupture"
    ],
    "playstyleTemplate": "bat",
    "physicalResistance": 0.26,
    "magicalResistance": 0.16,
    "crafting": 0.15,
    "magicAttackMultiplier": 1.36,
    "racialCombatTraits": [
      "high_health",
      "high_physical_defense",
      "powerful_magic_attacks"
    ],
    "skillPools": {
      "passive": [
        {
          "id": "demonic_doomcaster_passive_1",
          "name": "Dark Affinity",
          "type": "passive"
        },
        {
          "id": "demonic_doomcaster_passive_2",
          "name": "Doomcaster Constitution",
          "type": "passive"
        },
        {
          "id": "demonic_doomcaster_passive_3",
          "name": "Battle Instinct",
          "type": "passive"
        },
        {
          "id": "demonic_doomcaster_passive_4",
          "name": "Keen Awareness",
          "type": "passive"
        },
        {
          "id": "demonic_doomcaster_passive_5",
          "name": "Relentless Resolve",
          "type": "passive"
        }
      ],
      "active": [
        {
          "id": "demonic_doomcaster_active_1",
          "name": "Doom Bolt",
          "type": "active"
        },
        {
          "id": "demonic_doomcaster_active_2",
          "name": "Soul Flare",
          "type": "active"
        },
        {
          "id": "demonic_doomcaster_active_3",
          "name": "Abyssal Rupture",
          "type": "active"
        },
        {
          "id": "demonic_doomcaster_active_4",
          "name": "Piercing Shot",
          "type": "active"
        },
        {
          "id": "demonic_doomcaster_active_5",
          "name": "Rapid Volley",
          "type": "active"
        },
        {
          "id": "demonic_doomcaster_active_6",
          "name": "Marked Target",
          "type": "active"
        },
        {
          "id": "demonic_doomcaster_active_7",
          "name": "Suppressing Fire",
          "type": "active"
        },
        {
          "id": "demonic_doomcaster_active_8",
          "name": "Focused Aim",
          "type": "active"
        },
        {
          "id": "demonic_doomcaster_active_9",
          "name": "Elemental Bolt",
          "type": "active"
        },
        {
          "id": "demonic_doomcaster_active_10",
          "name": "Scattershot",
          "type": "active"
        }
      ],
      "ultimate": [
        {
          "id": "demonic_doomcaster_ultimate_1",
          "name": "Doomcaster: Starfall Barrage",
          "type": "ultimate"
        },
        {
          "id": "demonic_doomcaster_ultimate_2",
          "name": "Horizon Piercer",
          "type": "ultimate"
        },
        {
          "id": "demonic_doomcaster_ultimate_3",
          "name": "Tempest of Arrows",
          "type": "ultimate"
        },
        {
          "id": "demonic_doomcaster_ultimate_4",
          "name": "Annihilation Volley",
          "type": "ultimate"
        },
        {
          "id": "demonic_doomcaster_ultimate_5",
          "name": "Final Judgement",
          "type": "ultimate"
        }
      ]
    },
    "unlockedPassiveSkillIds": [
      "demonic_doomcaster_passive_4"
    ],
    "unlockedActiveSkillIds": [
      "demonic_doomcaster_active_5",
      "demonic_doomcaster_active_10",
      "demonic_doomcaster_active_1",
      "demonic_doomcaster_active_2"
    ],
    "unlockedUltimateSkillIds": [],
    "creatureSkillPools": true
  },
  {
    "id": "demonic_overlord",
    "name": "Dread Overlord",
    "rank": "A",
    "role": "tank",
    "race": "demon",
    "raceSummonRequirement": "demonic",
    "creationRankRequirement": "A",
    "baseXP": 1461,
    "bp": 400,
    "ap": 400,
    "hp": 228,
    "damage": 33,
    "size": 6.5,
    "icon": "🛡️",
    "elementalAffinity": "dark",
    "attackElement": "dark",
    "description": "A-rank dread overlord bound to the demonic lineage.",
    "baseStats": {
      "hp": 228,
      "damage": 33,
      "defense": 60,
      "magic": 22,
      "speed": 42,
      "accuracy": 66,
      "evasion": 32,
      "size": 6.5,
      "physicalResistance": 0.28,
      "magicalResistance": 0.17,
      "crafting": 0.15
    },
    "skills": [],
    "skillList": [
      "Command the Damned",
      "Void Bastion",
      "Abyssal Rupture"
    ],
    "playstyleTemplate": "orc",
    "physicalResistance": 0.28,
    "magicalResistance": 0.17,
    "crafting": 0.15,
    "magicAttackMultiplier": 1.43,
    "racialCombatTraits": [
      "high_health",
      "high_physical_defense",
      "powerful_magic_attacks"
    ],
    "skillPools": {
      "passive": [
        {
          "id": "demonic_overlord_passive_1",
          "name": "Dark Affinity",
          "type": "passive"
        },
        {
          "id": "demonic_overlord_passive_2",
          "name": "Dread Overlord Constitution",
          "type": "passive"
        },
        {
          "id": "demonic_overlord_passive_3",
          "name": "Battle Instinct",
          "type": "passive"
        },
        {
          "id": "demonic_overlord_passive_4",
          "name": "Keen Awareness",
          "type": "passive"
        },
        {
          "id": "demonic_overlord_passive_5",
          "name": "Relentless Resolve",
          "type": "passive"
        }
      ],
      "active": [
        {
          "id": "demonic_overlord_active_1",
          "name": "Command the Damned",
          "type": "active"
        },
        {
          "id": "demonic_overlord_active_2",
          "name": "Void Bastion",
          "type": "active"
        },
        {
          "id": "demonic_overlord_active_3",
          "name": "Abyssal Rupture",
          "type": "active"
        },
        {
          "id": "demonic_overlord_active_4",
          "name": "Shield Bash",
          "type": "active"
        },
        {
          "id": "demonic_overlord_active_5",
          "name": "Iron Guard",
          "type": "active"
        },
        {
          "id": "demonic_overlord_active_6",
          "name": "Taunting Roar",
          "type": "active"
        },
        {
          "id": "demonic_overlord_active_7",
          "name": "Bulwark Stance",
          "type": "active"
        },
        {
          "id": "demonic_overlord_active_8",
          "name": "Counter Slam",
          "type": "active"
        },
        {
          "id": "demonic_overlord_active_9",
          "name": "Fortify",
          "type": "active"
        },
        {
          "id": "demonic_overlord_active_10",
          "name": "Intercept",
          "type": "active"
        }
      ],
      "ultimate": [
        {
          "id": "demonic_overlord_ultimate_1",
          "name": "Dread Overlord: Unbreakable Citadel",
          "type": "ultimate"
        },
        {
          "id": "demonic_overlord_ultimate_2",
          "name": "Mountain's Wrath",
          "type": "ultimate"
        },
        {
          "id": "demonic_overlord_ultimate_3",
          "name": "Eternal Aegis",
          "type": "ultimate"
        },
        {
          "id": "demonic_overlord_ultimate_4",
          "name": "Titan's Reprisal",
          "type": "ultimate"
        },
        {
          "id": "demonic_overlord_ultimate_5",
          "name": "Last Bastion",
          "type": "ultimate"
        }
      ]
    },
    "unlockedPassiveSkillIds": [
      "demonic_overlord_passive_1"
    ],
    "unlockedActiveSkillIds": [
      "demonic_overlord_active_4",
      "demonic_overlord_active_7",
      "demonic_overlord_active_9",
      "demonic_overlord_active_10"
    ],
    "unlockedUltimateSkillIds": [],
    "creatureSkillPools": true
  },
  {
    "id": "demonic_soulreaper",
    "name": "Soul Reaper",
    "rank": "A",
    "role": "melee",
    "race": "demon",
    "raceSummonRequirement": "demonic",
    "creationRankRequirement": "A",
    "baseXP": 982,
    "bp": 480,
    "ap": 480,
    "hp": 149,
    "damage": 41,
    "size": 1.2,
    "icon": "⚔️",
    "elementalAffinity": "dark",
    "attackElement": "dark",
    "description": "A-rank soul reaper bound to the demonic lineage.",
    "baseStats": {
      "hp": 149,
      "damage": 41,
      "defense": 29,
      "magic": 13,
      "speed": 67,
      "accuracy": 74,
      "evasion": 59,
      "size": 1.2,
      "physicalResistance": 0.28,
      "magicalResistance": 0.17,
      "crafting": 0.15
    },
    "skills": [],
    "skillList": [
      "Soul Rend",
      "Harvest",
      "Abyssal Rupture"
    ],
    "playstyleTemplate": "rat",
    "physicalResistance": 0.28,
    "magicalResistance": 0.17,
    "crafting": 0.15,
    "magicAttackMultiplier": 1.43,
    "racialCombatTraits": [
      "high_health",
      "high_physical_defense",
      "powerful_magic_attacks"
    ],
    "skillPools": {
      "passive": [
        {
          "id": "demonic_soulreaper_passive_1",
          "name": "Dark Affinity",
          "type": "passive"
        },
        {
          "id": "demonic_soulreaper_passive_2",
          "name": "Soul Reaper Constitution",
          "type": "passive"
        },
        {
          "id": "demonic_soulreaper_passive_3",
          "name": "Battle Instinct",
          "type": "passive"
        },
        {
          "id": "demonic_soulreaper_passive_4",
          "name": "Keen Awareness",
          "type": "passive"
        },
        {
          "id": "demonic_soulreaper_passive_5",
          "name": "Relentless Resolve",
          "type": "passive"
        }
      ],
      "active": [
        {
          "id": "demonic_soulreaper_active_1",
          "name": "Soul Rend",
          "type": "active"
        },
        {
          "id": "demonic_soulreaper_active_2",
          "name": "Harvest",
          "type": "active"
        },
        {
          "id": "demonic_soulreaper_active_3",
          "name": "Abyssal Rupture",
          "type": "active"
        },
        {
          "id": "demonic_soulreaper_active_4",
          "name": "Rending Strike",
          "type": "active"
        },
        {
          "id": "demonic_soulreaper_active_5",
          "name": "Crushing Blow",
          "type": "active"
        },
        {
          "id": "demonic_soulreaper_active_6",
          "name": "Driving Assault",
          "type": "active"
        },
        {
          "id": "demonic_soulreaper_active_7",
          "name": "Sweeping Cleave",
          "type": "active"
        },
        {
          "id": "demonic_soulreaper_active_8",
          "name": "Relentless Rush",
          "type": "active"
        },
        {
          "id": "demonic_soulreaper_active_9",
          "name": "Guardbreaker",
          "type": "active"
        },
        {
          "id": "demonic_soulreaper_active_10",
          "name": "Savage Combo",
          "type": "active"
        }
      ],
      "ultimate": [
        {
          "id": "demonic_soulreaper_ultimate_1",
          "name": "Soul Reaper: Worldsplitter",
          "type": "ultimate"
        },
        {
          "id": "demonic_soulreaper_ultimate_2",
          "name": "Apocalyptic Charge",
          "type": "ultimate"
        },
        {
          "id": "demonic_soulreaper_ultimate_3",
          "name": "Sovereign Execution",
          "type": "ultimate"
        },
        {
          "id": "demonic_soulreaper_ultimate_4",
          "name": "Cataclysmic Assault",
          "type": "ultimate"
        },
        {
          "id": "demonic_soulreaper_ultimate_5",
          "name": "Endless Onslaught",
          "type": "ultimate"
        }
      ]
    },
    "unlockedPassiveSkillIds": [
      "demonic_soulreaper_passive_3"
    ],
    "unlockedActiveSkillIds": [
      "demonic_soulreaper_active_7",
      "demonic_soulreaper_active_1",
      "demonic_soulreaper_active_3",
      "demonic_soulreaper_active_5"
    ],
    "unlockedUltimateSkillIds": [],
    "creatureSkillPools": true
  },
  {
    "id": "demonic_archfiend",
    "name": "Archfiend",
    "rank": "S",
    "role": "melee",
    "race": "demon",
    "raceSummonRequirement": "demonic",
    "creationRankRequirement": "S",
    "baseXP": 2216,
    "bp": 700,
    "ap": 700,
    "hp": 209,
    "damage": 58,
    "size": 7.5,
    "icon": "⚔️",
    "elementalAffinity": "dark",
    "attackElement": "dark",
    "description": "S-rank archfiend bound to the demonic lineage.",
    "baseStats": {
      "hp": 209,
      "damage": 58,
      "defense": 40,
      "magic": 20,
      "speed": 71,
      "accuracy": 77,
      "evasion": 62,
      "size": 7.5,
      "physicalResistance": 0.3,
      "magicalResistance": 0.18,
      "crafting": 0.15
    },
    "skills": [],
    "skillList": [
      "Abyssal Rupture",
      "Devour Soul"
    ],
    "playstyleTemplate": "rat",
    "physicalResistance": 0.3,
    "magicalResistance": 0.18,
    "crafting": 0.15,
    "magicAttackMultiplier": 1.5,
    "racialCombatTraits": [
      "high_health",
      "high_physical_defense",
      "powerful_magic_attacks"
    ],
    "skillPools": {
      "passive": [
        {
          "id": "demonic_archfiend_passive_1",
          "name": "Dark Affinity",
          "type": "passive"
        },
        {
          "id": "demonic_archfiend_passive_2",
          "name": "Archfiend Constitution",
          "type": "passive"
        },
        {
          "id": "demonic_archfiend_passive_3",
          "name": "Battle Instinct",
          "type": "passive"
        },
        {
          "id": "demonic_archfiend_passive_4",
          "name": "Keen Awareness",
          "type": "passive"
        },
        {
          "id": "demonic_archfiend_passive_5",
          "name": "Relentless Resolve",
          "type": "passive"
        }
      ],
      "active": [
        {
          "id": "demonic_archfiend_active_1",
          "name": "Abyssal Rupture",
          "type": "active"
        },
        {
          "id": "demonic_archfiend_active_2",
          "name": "Devour Soul",
          "type": "active"
        },
        {
          "id": "demonic_archfiend_active_3",
          "name": "Rending Strike",
          "type": "active"
        },
        {
          "id": "demonic_archfiend_active_4",
          "name": "Crushing Blow",
          "type": "active"
        },
        {
          "id": "demonic_archfiend_active_5",
          "name": "Driving Assault",
          "type": "active"
        },
        {
          "id": "demonic_archfiend_active_6",
          "name": "Sweeping Cleave",
          "type": "active"
        },
        {
          "id": "demonic_archfiend_active_7",
          "name": "Relentless Rush",
          "type": "active"
        },
        {
          "id": "demonic_archfiend_active_8",
          "name": "Guardbreaker",
          "type": "active"
        },
        {
          "id": "demonic_archfiend_active_9",
          "name": "Savage Combo",
          "type": "active"
        },
        {
          "id": "demonic_archfiend_active_10",
          "name": "Counterattack",
          "type": "active"
        }
      ],
      "ultimate": [
        {
          "id": "demonic_archfiend_ultimate_1",
          "name": "Archfiend: Worldsplitter",
          "type": "ultimate"
        },
        {
          "id": "demonic_archfiend_ultimate_2",
          "name": "Apocalyptic Charge",
          "type": "ultimate"
        },
        {
          "id": "demonic_archfiend_ultimate_3",
          "name": "Sovereign Execution",
          "type": "ultimate"
        },
        {
          "id": "demonic_archfiend_ultimate_4",
          "name": "Cataclysmic Assault",
          "type": "ultimate"
        },
        {
          "id": "demonic_archfiend_ultimate_5",
          "name": "Endless Onslaught",
          "type": "ultimate"
        }
      ]
    },
    "unlockedPassiveSkillIds": [
      "demonic_archfiend_passive_5"
    ],
    "unlockedActiveSkillIds": [
      "demonic_archfiend_active_5",
      "demonic_archfiend_active_1",
      "demonic_archfiend_active_9",
      "demonic_archfiend_active_6"
    ],
    "unlockedUltimateSkillIds": [],
    "creatureSkillPools": true
  },
  {
    "id": "demonic_pitlord",
    "name": "Pit Lord",
    "rank": "S",
    "role": "tank",
    "race": "demon",
    "raceSummonRequirement": "demonic",
    "creationRankRequirement": "S",
    "baseXP": 2594,
    "bp": 850,
    "ap": 850,
    "hp": 319,
    "damage": 48,
    "size": 8.5,
    "icon": "🛡️",
    "elementalAffinity": "fire",
    "attackElement": "fire",
    "description": "S-rank pit lord bound to the demonic lineage.",
    "baseStats": {
      "hp": 319,
      "damage": 48,
      "defense": 85,
      "magic": 32,
      "speed": 46,
      "accuracy": 69,
      "evasion": 35,
      "size": 8.5,
      "physicalResistance": 0.3,
      "magicalResistance": 0.18,
      "crafting": 0.15
    },
    "skills": [],
    "skillList": [
      "Infernal Dominion",
      "Apocalypse",
      "Abyssal Rupture"
    ],
    "playstyleTemplate": "orc",
    "physicalResistance": 0.3,
    "magicalResistance": 0.18,
    "crafting": 0.15,
    "magicAttackMultiplier": 1.5,
    "racialCombatTraits": [
      "high_health",
      "high_physical_defense",
      "powerful_magic_attacks"
    ],
    "skillPools": {
      "passive": [
        {
          "id": "demonic_pitlord_passive_1",
          "name": "Fire Affinity",
          "type": "passive"
        },
        {
          "id": "demonic_pitlord_passive_2",
          "name": "Pit Lord Constitution",
          "type": "passive"
        },
        {
          "id": "demonic_pitlord_passive_3",
          "name": "Battle Instinct",
          "type": "passive"
        },
        {
          "id": "demonic_pitlord_passive_4",
          "name": "Keen Awareness",
          "type": "passive"
        },
        {
          "id": "demonic_pitlord_passive_5",
          "name": "Relentless Resolve",
          "type": "passive"
        }
      ],
      "active": [
        {
          "id": "demonic_pitlord_active_1",
          "name": "Infernal Dominion",
          "type": "active"
        },
        {
          "id": "demonic_pitlord_active_2",
          "name": "Apocalypse",
          "type": "active"
        },
        {
          "id": "demonic_pitlord_active_3",
          "name": "Abyssal Rupture",
          "type": "active"
        },
        {
          "id": "demonic_pitlord_active_4",
          "name": "Shield Bash",
          "type": "active"
        },
        {
          "id": "demonic_pitlord_active_5",
          "name": "Iron Guard",
          "type": "active"
        },
        {
          "id": "demonic_pitlord_active_6",
          "name": "Taunting Roar",
          "type": "active"
        },
        {
          "id": "demonic_pitlord_active_7",
          "name": "Bulwark Stance",
          "type": "active"
        },
        {
          "id": "demonic_pitlord_active_8",
          "name": "Counter Slam",
          "type": "active"
        },
        {
          "id": "demonic_pitlord_active_9",
          "name": "Fortify",
          "type": "active"
        },
        {
          "id": "demonic_pitlord_active_10",
          "name": "Intercept",
          "type": "active"
        }
      ],
      "ultimate": [
        {
          "id": "demonic_pitlord_ultimate_1",
          "name": "Pit Lord: Unbreakable Citadel",
          "type": "ultimate"
        },
        {
          "id": "demonic_pitlord_ultimate_2",
          "name": "Mountain's Wrath",
          "type": "ultimate"
        },
        {
          "id": "demonic_pitlord_ultimate_3",
          "name": "Eternal Aegis",
          "type": "ultimate"
        },
        {
          "id": "demonic_pitlord_ultimate_4",
          "name": "Titan's Reprisal",
          "type": "ultimate"
        },
        {
          "id": "demonic_pitlord_ultimate_5",
          "name": "Last Bastion",
          "type": "ultimate"
        }
      ]
    },
    "unlockedPassiveSkillIds": [
      "demonic_pitlord_passive_2"
    ],
    "unlockedActiveSkillIds": [
      "demonic_pitlord_active_3",
      "demonic_pitlord_active_7",
      "demonic_pitlord_active_6",
      "demonic_pitlord_active_2"
    ],
    "unlockedUltimateSkillIds": [],
    "creatureSkillPools": true
  },
  {
    "id": "elf_glimmer",
    "name": "Glimmer Archer",
    "rank": "E",
    "role": "ranged",
    "race": "elvish",
    "raceSummonRequirement": "elf",
    "creationRankRequirement": "E",
    "baseXP": 48,
    "bp": 5,
    "ap": 5,
    "hp": 20,
    "damage": 10,
    "size": 0.8,
    "icon": "🏹",
    "elementalAffinity": "air",
    "attackElement": "air",
    "description": "E-rank glimmer archer bound to the elf lineage.",
    "baseStats": {
      "hp": 20,
      "damage": 10,
      "defense": 3,
      "magic": 9,
      "speed": 70,
      "accuracy": 82,
      "evasion": 62,
      "size": 0.8,
      "physicalResistance": 0.07,
      "magicalResistance": 0.18,
      "crafting": 0.35
    },
    "skills": [],
    "skillList": [
      "Glimmer Shot",
      "Fade"
    ],
    "playstyleTemplate": "bat",
    "physicalResistance": 0.07,
    "magicalResistance": 0.18,
    "crafting": 0.35,
    "skillPools": {
      "passive": [
        {
          "id": "elf_glimmer_passive_1",
          "name": "Air Affinity",
          "type": "passive"
        },
        {
          "id": "elf_glimmer_passive_2",
          "name": "Glimmer Archer Constitution",
          "type": "passive"
        },
        {
          "id": "elf_glimmer_passive_3",
          "name": "Battle Instinct",
          "type": "passive"
        },
        {
          "id": "elf_glimmer_passive_4",
          "name": "Keen Awareness",
          "type": "passive"
        },
        {
          "id": "elf_glimmer_passive_5",
          "name": "Relentless Resolve",
          "type": "passive"
        }
      ],
      "active": [
        {
          "id": "elf_glimmer_active_1",
          "name": "Glimmer Shot",
          "type": "active"
        },
        {
          "id": "elf_glimmer_active_2",
          "name": "Fade",
          "type": "active"
        },
        {
          "id": "elf_glimmer_active_3",
          "name": "Piercing Shot",
          "type": "active"
        },
        {
          "id": "elf_glimmer_active_4",
          "name": "Rapid Volley",
          "type": "active"
        },
        {
          "id": "elf_glimmer_active_5",
          "name": "Marked Target",
          "type": "active"
        },
        {
          "id": "elf_glimmer_active_6",
          "name": "Suppressing Fire",
          "type": "active"
        },
        {
          "id": "elf_glimmer_active_7",
          "name": "Focused Aim",
          "type": "active"
        },
        {
          "id": "elf_glimmer_active_8",
          "name": "Elemental Bolt",
          "type": "active"
        },
        {
          "id": "elf_glimmer_active_9",
          "name": "Scattershot",
          "type": "active"
        },
        {
          "id": "elf_glimmer_active_10",
          "name": "Pinning Strike",
          "type": "active"
        }
      ],
      "ultimate": [
        {
          "id": "elf_glimmer_ultimate_1",
          "name": "Glimmer Archer: Starfall Barrage",
          "type": "ultimate"
        },
        {
          "id": "elf_glimmer_ultimate_2",
          "name": "Horizon Piercer",
          "type": "ultimate"
        },
        {
          "id": "elf_glimmer_ultimate_3",
          "name": "Tempest of Arrows",
          "type": "ultimate"
        },
        {
          "id": "elf_glimmer_ultimate_4",
          "name": "Annihilation Volley",
          "type": "ultimate"
        },
        {
          "id": "elf_glimmer_ultimate_5",
          "name": "Final Judgement",
          "type": "ultimate"
        }
      ]
    },
    "unlockedPassiveSkillIds": [
      "elf_glimmer_passive_5"
    ],
    "unlockedActiveSkillIds": [
      "elf_glimmer_active_3",
      "elf_glimmer_active_4",
      "elf_glimmer_active_7",
      "elf_glimmer_active_2"
    ],
    "unlockedUltimateSkillIds": [],
    "creatureSkillPools": true
  },
  {
    "id": "elf_woodguard",
    "name": "Barkbound Dryad",
    "rank": "D",
    "role": "melee",
    "race": "dryad",
    "raceSummonRequirement": "elf",
    "creationRankRequirement": "D",
    "baseXP": 150,
    "bp": 20,
    "ap": 20,
    "hp": 34,
    "damage": 11,
    "size": 1.8,
    "icon": "⚔️",
    "elementalAffinity": "earth",
    "attackElement": "earth",
    "description": "D-rank tree-born dryad that protects ancient groves.",
    "baseStats": {
      "hp": 34,
      "damage": 11,
      "defense": 7,
      "magic": 3,
      "speed": 63,
      "accuracy": 70,
      "evasion": 55,
      "size": 1.8,
      "physicalResistance": 0.07,
      "magicalResistance": 0.18,
      "crafting": 0.35
    },
    "skills": [],
    "skillList": [
      "Thorn Cut",
      "Barkskin"
    ],
    "playstyleTemplate": "rat",
    "physicalResistance": 0.07,
    "magicalResistance": 0.18,
    "crafting": 0.35,
    "skillPools": {
      "passive": [
        {
          "id": "elf_woodguard_passive_1",
          "name": "Earth Affinity",
          "type": "passive"
        },
        {
          "id": "elf_woodguard_passive_2",
          "name": "Barkbound Dryad Constitution",
          "type": "passive"
        },
        {
          "id": "elf_woodguard_passive_3",
          "name": "Battle Instinct",
          "type": "passive"
        },
        {
          "id": "elf_woodguard_passive_4",
          "name": "Keen Awareness",
          "type": "passive"
        },
        {
          "id": "elf_woodguard_passive_5",
          "name": "Relentless Resolve",
          "type": "passive"
        }
      ],
      "active": [
        {
          "id": "elf_woodguard_active_1",
          "name": "Thorn Cut",
          "type": "active"
        },
        {
          "id": "elf_woodguard_active_2",
          "name": "Barkskin",
          "type": "active"
        },
        {
          "id": "elf_woodguard_active_3",
          "name": "Rending Strike",
          "type": "active"
        },
        {
          "id": "elf_woodguard_active_4",
          "name": "Crushing Blow",
          "type": "active"
        },
        {
          "id": "elf_woodguard_active_5",
          "name": "Driving Assault",
          "type": "active"
        },
        {
          "id": "elf_woodguard_active_6",
          "name": "Sweeping Cleave",
          "type": "active"
        },
        {
          "id": "elf_woodguard_active_7",
          "name": "Relentless Rush",
          "type": "active"
        },
        {
          "id": "elf_woodguard_active_8",
          "name": "Guardbreaker",
          "type": "active"
        },
        {
          "id": "elf_woodguard_active_9",
          "name": "Savage Combo",
          "type": "active"
        },
        {
          "id": "elf_woodguard_active_10",
          "name": "Counterattack",
          "type": "active"
        }
      ],
      "ultimate": [
        {
          "id": "elf_woodguard_ultimate_1",
          "name": "Barkbound Dryad: Worldsplitter",
          "type": "ultimate"
        },
        {
          "id": "elf_woodguard_ultimate_2",
          "name": "Apocalyptic Charge",
          "type": "ultimate"
        },
        {
          "id": "elf_woodguard_ultimate_3",
          "name": "Sovereign Execution",
          "type": "ultimate"
        },
        {
          "id": "elf_woodguard_ultimate_4",
          "name": "Cataclysmic Assault",
          "type": "ultimate"
        },
        {
          "id": "elf_woodguard_ultimate_5",
          "name": "Endless Onslaught",
          "type": "ultimate"
        }
      ]
    },
    "unlockedPassiveSkillIds": [
      "elf_woodguard_passive_3"
    ],
    "unlockedActiveSkillIds": [
      "elf_woodguard_active_5",
      "elf_woodguard_active_9",
      "elf_woodguard_active_4",
      "elf_woodguard_active_8"
    ],
    "unlockedUltimateSkillIds": [],
    "creatureSkillPools": true
  },
  {
    "id": "elf_moonbow",
    "name": "Moonbow Scout",
    "rank": "D",
    "role": "ranged",
    "race": "elvish",
    "raceSummonRequirement": "elf",
    "creationRankRequirement": "D",
    "baseXP": 122,
    "bp": 60,
    "ap": 60,
    "hp": 24,
    "damage": 13,
    "size": 0.6,
    "icon": "🏹",
    "elementalAffinity": "air",
    "attackElement": "air",
    "description": "D-rank moonbow scout bound to the elf lineage.",
    "baseStats": {
      "hp": 24,
      "damage": 13,
      "defense": 4,
      "magic": 10,
      "speed": 71,
      "accuracy": 82,
      "evasion": 62,
      "size": 0.6,
      "physicalResistance": 0.07,
      "magicalResistance": 0.18,
      "crafting": 0.35
    },
    "skills": [],
    "skillList": [
      "Moon Arrow",
      "Quickstep"
    ],
    "playstyleTemplate": "bat",
    "physicalResistance": 0.07,
    "magicalResistance": 0.18,
    "crafting": 0.35,
    "skillPools": {
      "passive": [
        {
          "id": "elf_moonbow_passive_1",
          "name": "Air Affinity",
          "type": "passive"
        },
        {
          "id": "elf_moonbow_passive_2",
          "name": "Moonbow Scout Constitution",
          "type": "passive"
        },
        {
          "id": "elf_moonbow_passive_3",
          "name": "Battle Instinct",
          "type": "passive"
        },
        {
          "id": "elf_moonbow_passive_4",
          "name": "Keen Awareness",
          "type": "passive"
        },
        {
          "id": "elf_moonbow_passive_5",
          "name": "Relentless Resolve",
          "type": "passive"
        }
      ],
      "active": [
        {
          "id": "elf_moonbow_active_1",
          "name": "Moon Arrow",
          "type": "active"
        },
        {
          "id": "elf_moonbow_active_2",
          "name": "Quickstep",
          "type": "active"
        },
        {
          "id": "elf_moonbow_active_3",
          "name": "Piercing Shot",
          "type": "active"
        },
        {
          "id": "elf_moonbow_active_4",
          "name": "Rapid Volley",
          "type": "active"
        },
        {
          "id": "elf_moonbow_active_5",
          "name": "Marked Target",
          "type": "active"
        },
        {
          "id": "elf_moonbow_active_6",
          "name": "Suppressing Fire",
          "type": "active"
        },
        {
          "id": "elf_moonbow_active_7",
          "name": "Focused Aim",
          "type": "active"
        },
        {
          "id": "elf_moonbow_active_8",
          "name": "Elemental Bolt",
          "type": "active"
        },
        {
          "id": "elf_moonbow_active_9",
          "name": "Scattershot",
          "type": "active"
        },
        {
          "id": "elf_moonbow_active_10",
          "name": "Pinning Strike",
          "type": "active"
        }
      ],
      "ultimate": [
        {
          "id": "elf_moonbow_ultimate_1",
          "name": "Moonbow Scout: Starfall Barrage",
          "type": "ultimate"
        },
        {
          "id": "elf_moonbow_ultimate_2",
          "name": "Horizon Piercer",
          "type": "ultimate"
        },
        {
          "id": "elf_moonbow_ultimate_3",
          "name": "Tempest of Arrows",
          "type": "ultimate"
        },
        {
          "id": "elf_moonbow_ultimate_4",
          "name": "Annihilation Volley",
          "type": "ultimate"
        },
        {
          "id": "elf_moonbow_ultimate_5",
          "name": "Final Judgement",
          "type": "ultimate"
        }
      ]
    },
    "unlockedPassiveSkillIds": [
      "elf_moonbow_passive_1"
    ],
    "unlockedActiveSkillIds": [
      "elf_moonbow_active_4",
      "elf_moonbow_active_5",
      "elf_moonbow_active_10",
      "elf_moonbow_active_7"
    ],
    "unlockedUltimateSkillIds": [],
    "creatureSkillPools": true
  },
  {
    "id": "elf_dryad",
    "name": "Dryad",
    "rank": "C",
    "role": "support",
    "race": "dryad",
    "raceSummonRequirement": "elf",
    "creationRankRequirement": "C",
    "baseXP": 336,
    "bp": 100,
    "ap": 100,
    "hp": 42,
    "damage": 9,
    "size": 1.6,
    "icon": "✨",
    "elementalAffinity": "earth",
    "attackElement": "earth",
    "description": "C-rank dryad bound to the elf lineage.",
    "baseStats": {
      "hp": 42,
      "damage": 9,
      "defense": 8,
      "magic": 29,
      "speed": 52,
      "accuracy": 77,
      "evasion": 43,
      "size": 1.6,
      "physicalResistance": 0.07,
      "magicalResistance": 0.18,
      "crafting": 0.35
    },
    "skills": [],
    "skillList": [
      "Verdant Mend",
      "Entangling Roots"
    ],
    "playstyleTemplate": "slime",
    "physicalResistance": 0.07,
    "magicalResistance": 0.18,
    "crafting": 0.35,
    "skillPools": {
      "passive": [
        {
          "id": "elf_dryad_passive_1",
          "name": "Earth Affinity",
          "type": "passive"
        },
        {
          "id": "elf_dryad_passive_2",
          "name": "Dryad Constitution",
          "type": "passive"
        },
        {
          "id": "elf_dryad_passive_3",
          "name": "Battle Instinct",
          "type": "passive"
        },
        {
          "id": "elf_dryad_passive_4",
          "name": "Keen Awareness",
          "type": "passive"
        },
        {
          "id": "elf_dryad_passive_5",
          "name": "Relentless Resolve",
          "type": "passive"
        }
      ],
      "active": [
        {
          "id": "elf_dryad_active_1",
          "name": "Verdant Mend",
          "type": "active"
        },
        {
          "id": "elf_dryad_active_2",
          "name": "Entangling Roots",
          "type": "active"
        },
        {
          "id": "elf_dryad_active_3",
          "name": "Mending Pulse",
          "type": "active"
        },
        {
          "id": "elf_dryad_active_4",
          "name": "Protective Ward",
          "type": "active"
        },
        {
          "id": "elf_dryad_active_5",
          "name": "Battle Hymn",
          "type": "active"
        },
        {
          "id": "elf_dryad_active_6",
          "name": "Cleansing Light",
          "type": "active"
        },
        {
          "id": "elf_dryad_active_7",
          "name": "Empower Ally",
          "type": "active"
        },
        {
          "id": "elf_dryad_active_8",
          "name": "Restorative Wave",
          "type": "active"
        },
        {
          "id": "elf_dryad_active_9",
          "name": "Spirit Link",
          "type": "active"
        },
        {
          "id": "elf_dryad_active_10",
          "name": "Sanctuary",
          "type": "active"
        }
      ],
      "ultimate": [
        {
          "id": "elf_dryad_ultimate_1",
          "name": "Dryad: Miracle of the Ages",
          "type": "ultimate"
        },
        {
          "id": "elf_dryad_ultimate_2",
          "name": "Ascendant Benediction",
          "type": "ultimate"
        },
        {
          "id": "elf_dryad_ultimate_3",
          "name": "Celestial Renewal",
          "type": "ultimate"
        },
        {
          "id": "elf_dryad_ultimate_4",
          "name": "Grand Communion",
          "type": "ultimate"
        },
        {
          "id": "elf_dryad_ultimate_5",
          "name": "Worldward Sanctuary",
          "type": "ultimate"
        }
      ]
    },
    "unlockedPassiveSkillIds": [
      "elf_dryad_passive_4"
    ],
    "unlockedActiveSkillIds": [
      "elf_dryad_active_1",
      "elf_dryad_active_8",
      "elf_dryad_active_4",
      "elf_dryad_active_3"
    ],
    "unlockedUltimateSkillIds": [],
    "creatureSkillPools": true
  },
  {
    "id": "elf_spellweaver",
    "name": "Spellweaver",
    "rank": "C",
    "role": "ranged",
    "race": "elvish",
    "raceSummonRequirement": "elf",
    "creationRankRequirement": "C",
    "baseXP": 346,
    "bp": 120,
    "ap": 120,
    "hp": 37,
    "damage": 20,
    "size": 1.8,
    "icon": "🏹",
    "elementalAffinity": "air",
    "attackElement": "air",
    "description": "C-rank spellweaver bound to the elf lineage.",
    "baseStats": {
      "hp": 37,
      "damage": 20,
      "defense": 5,
      "magic": 16,
      "speed": 73,
      "accuracy": 83,
      "evasion": 63,
      "size": 1.8,
      "physicalResistance": 0.07,
      "magicalResistance": 0.18,
      "crafting": 0.35
    },
    "skills": [],
    "skillList": [
      "Gale Needle",
      "Mana Thread"
    ],
    "playstyleTemplate": "bat",
    "physicalResistance": 0.07,
    "magicalResistance": 0.18,
    "crafting": 0.35,
    "skillPools": {
      "passive": [
        {
          "id": "elf_spellweaver_passive_1",
          "name": "Air Affinity",
          "type": "passive"
        },
        {
          "id": "elf_spellweaver_passive_2",
          "name": "Spellweaver Constitution",
          "type": "passive"
        },
        {
          "id": "elf_spellweaver_passive_3",
          "name": "Battle Instinct",
          "type": "passive"
        },
        {
          "id": "elf_spellweaver_passive_4",
          "name": "Keen Awareness",
          "type": "passive"
        },
        {
          "id": "elf_spellweaver_passive_5",
          "name": "Relentless Resolve",
          "type": "passive"
        }
      ],
      "active": [
        {
          "id": "elf_spellweaver_active_1",
          "name": "Gale Needle",
          "type": "active"
        },
        {
          "id": "elf_spellweaver_active_2",
          "name": "Mana Thread",
          "type": "active"
        },
        {
          "id": "elf_spellweaver_active_3",
          "name": "Piercing Shot",
          "type": "active"
        },
        {
          "id": "elf_spellweaver_active_4",
          "name": "Rapid Volley",
          "type": "active"
        },
        {
          "id": "elf_spellweaver_active_5",
          "name": "Marked Target",
          "type": "active"
        },
        {
          "id": "elf_spellweaver_active_6",
          "name": "Suppressing Fire",
          "type": "active"
        },
        {
          "id": "elf_spellweaver_active_7",
          "name": "Focused Aim",
          "type": "active"
        },
        {
          "id": "elf_spellweaver_active_8",
          "name": "Elemental Bolt",
          "type": "active"
        },
        {
          "id": "elf_spellweaver_active_9",
          "name": "Scattershot",
          "type": "active"
        },
        {
          "id": "elf_spellweaver_active_10",
          "name": "Pinning Strike",
          "type": "active"
        }
      ],
      "ultimate": [
        {
          "id": "elf_spellweaver_ultimate_1",
          "name": "Spellweaver: Starfall Barrage",
          "type": "ultimate"
        },
        {
          "id": "elf_spellweaver_ultimate_2",
          "name": "Horizon Piercer",
          "type": "ultimate"
        },
        {
          "id": "elf_spellweaver_ultimate_3",
          "name": "Tempest of Arrows",
          "type": "ultimate"
        },
        {
          "id": "elf_spellweaver_ultimate_4",
          "name": "Annihilation Volley",
          "type": "ultimate"
        },
        {
          "id": "elf_spellweaver_ultimate_5",
          "name": "Final Judgement",
          "type": "ultimate"
        }
      ]
    },
    "unlockedPassiveSkillIds": [
      "elf_spellweaver_passive_2"
    ],
    "unlockedActiveSkillIds": [
      "elf_spellweaver_active_3",
      "elf_spellweaver_active_7",
      "elf_spellweaver_active_5",
      "elf_spellweaver_active_8"
    ],
    "unlockedUltimateSkillIds": [],
    "creatureSkillPools": true
  },
  {
    "id": "elf_grovewarden",
    "name": "Grove Warden",
    "rank": "C",
    "role": "tank",
    "race": "dryad",
    "raceSummonRequirement": "elf",
    "creationRankRequirement": "C",
    "baseXP": 346,
    "bp": 160,
    "ap": 160,
    "hp": 78,
    "damage": 14,
    "size": 2.2,
    "icon": "🛡️",
    "elementalAffinity": "earth",
    "attackElement": "earth",
    "description": "C-rank grove warden bound to the elf lineage.",
    "baseStats": {
      "hp": 78,
      "damage": 14,
      "defense": 23,
      "magic": 7,
      "speed": 39,
      "accuracy": 63,
      "evasion": 29,
      "size": 2.2,
      "physicalResistance": 0.07,
      "magicalResistance": 0.18,
      "crafting": 0.35
    },
    "skills": [],
    "skillList": [
      "Living Bark",
      "Vine Snare"
    ],
    "playstyleTemplate": "orc",
    "physicalResistance": 0.07,
    "magicalResistance": 0.18,
    "crafting": 0.35,
    "skillPools": {
      "passive": [
        {
          "id": "elf_grovewarden_passive_1",
          "name": "Earth Affinity",
          "type": "passive"
        },
        {
          "id": "elf_grovewarden_passive_2",
          "name": "Grove Warden Constitution",
          "type": "passive"
        },
        {
          "id": "elf_grovewarden_passive_3",
          "name": "Battle Instinct",
          "type": "passive"
        },
        {
          "id": "elf_grovewarden_passive_4",
          "name": "Keen Awareness",
          "type": "passive"
        },
        {
          "id": "elf_grovewarden_passive_5",
          "name": "Relentless Resolve",
          "type": "passive"
        }
      ],
      "active": [
        {
          "id": "elf_grovewarden_active_1",
          "name": "Living Bark",
          "type": "active"
        },
        {
          "id": "elf_grovewarden_active_2",
          "name": "Vine Snare",
          "type": "active"
        },
        {
          "id": "elf_grovewarden_active_3",
          "name": "Shield Bash",
          "type": "active"
        },
        {
          "id": "elf_grovewarden_active_4",
          "name": "Iron Guard",
          "type": "active"
        },
        {
          "id": "elf_grovewarden_active_5",
          "name": "Taunting Roar",
          "type": "active"
        },
        {
          "id": "elf_grovewarden_active_6",
          "name": "Bulwark Stance",
          "type": "active"
        },
        {
          "id": "elf_grovewarden_active_7",
          "name": "Counter Slam",
          "type": "active"
        },
        {
          "id": "elf_grovewarden_active_8",
          "name": "Fortify",
          "type": "active"
        },
        {
          "id": "elf_grovewarden_active_9",
          "name": "Intercept",
          "type": "active"
        },
        {
          "id": "elf_grovewarden_active_10",
          "name": "Earthshaker",
          "type": "active"
        }
      ],
      "ultimate": [
        {
          "id": "elf_grovewarden_ultimate_1",
          "name": "Grove Warden: Unbreakable Citadel",
          "type": "ultimate"
        },
        {
          "id": "elf_grovewarden_ultimate_2",
          "name": "Mountain's Wrath",
          "type": "ultimate"
        },
        {
          "id": "elf_grovewarden_ultimate_3",
          "name": "Eternal Aegis",
          "type": "ultimate"
        },
        {
          "id": "elf_grovewarden_ultimate_4",
          "name": "Titan's Reprisal",
          "type": "ultimate"
        },
        {
          "id": "elf_grovewarden_ultimate_5",
          "name": "Last Bastion",
          "type": "ultimate"
        }
      ]
    },
    "unlockedPassiveSkillIds": [
      "elf_grovewarden_passive_2"
    ],
    "unlockedActiveSkillIds": [
      "elf_grovewarden_active_6",
      "elf_grovewarden_active_1",
      "elf_grovewarden_active_2",
      "elf_grovewarden_active_8"
    ],
    "unlockedUltimateSkillIds": [],
    "creatureSkillPools": true
  },
  {
    "id": "elf_silverknight",
    "name": "Silverleaf Knight",
    "rank": "B",
    "role": "melee",
    "race": "elvish",
    "raceSummonRequirement": "elf",
    "creationRankRequirement": "B",
    "baseXP": 665,
    "bp": 240,
    "ap": 240,
    "hp": 76,
    "damage": 24,
    "size": 2.1,
    "icon": "⚔️",
    "elementalAffinity": "light",
    "attackElement": "light",
    "description": "B-rank silverleaf knight bound to the elf lineage.",
    "baseStats": {
      "hp": 76,
      "damage": 24,
      "defense": 16,
      "magic": 6,
      "speed": 67,
      "accuracy": 72,
      "evasion": 57,
      "size": 2.1,
      "physicalResistance": 0.07,
      "magicalResistance": 0.18,
      "crafting": 0.35
    },
    "skills": [],
    "skillList": [
      "Silverleaf Edge",
      "Grove Guard"
    ],
    "playstyleTemplate": "rat",
    "physicalResistance": 0.07,
    "magicalResistance": 0.18,
    "crafting": 0.35,
    "skillPools": {
      "passive": [
        {
          "id": "elf_silverknight_passive_1",
          "name": "Light Affinity",
          "type": "passive"
        },
        {
          "id": "elf_silverknight_passive_2",
          "name": "Silverleaf Knight Constitution",
          "type": "passive"
        },
        {
          "id": "elf_silverknight_passive_3",
          "name": "Battle Instinct",
          "type": "passive"
        },
        {
          "id": "elf_silverknight_passive_4",
          "name": "Keen Awareness",
          "type": "passive"
        },
        {
          "id": "elf_silverknight_passive_5",
          "name": "Relentless Resolve",
          "type": "passive"
        }
      ],
      "active": [
        {
          "id": "elf_silverknight_active_1",
          "name": "Silverleaf Edge",
          "type": "active"
        },
        {
          "id": "elf_silverknight_active_2",
          "name": "Grove Guard",
          "type": "active"
        },
        {
          "id": "elf_silverknight_active_3",
          "name": "Rending Strike",
          "type": "active"
        },
        {
          "id": "elf_silverknight_active_4",
          "name": "Crushing Blow",
          "type": "active"
        },
        {
          "id": "elf_silverknight_active_5",
          "name": "Driving Assault",
          "type": "active"
        },
        {
          "id": "elf_silverknight_active_6",
          "name": "Sweeping Cleave",
          "type": "active"
        },
        {
          "id": "elf_silverknight_active_7",
          "name": "Relentless Rush",
          "type": "active"
        },
        {
          "id": "elf_silverknight_active_8",
          "name": "Guardbreaker",
          "type": "active"
        },
        {
          "id": "elf_silverknight_active_9",
          "name": "Savage Combo",
          "type": "active"
        },
        {
          "id": "elf_silverknight_active_10",
          "name": "Counterattack",
          "type": "active"
        }
      ],
      "ultimate": [
        {
          "id": "elf_silverknight_ultimate_1",
          "name": "Silverleaf Knight: Worldsplitter",
          "type": "ultimate"
        },
        {
          "id": "elf_silverknight_ultimate_2",
          "name": "Apocalyptic Charge",
          "type": "ultimate"
        },
        {
          "id": "elf_silverknight_ultimate_3",
          "name": "Sovereign Execution",
          "type": "ultimate"
        },
        {
          "id": "elf_silverknight_ultimate_4",
          "name": "Cataclysmic Assault",
          "type": "ultimate"
        },
        {
          "id": "elf_silverknight_ultimate_5",
          "name": "Endless Onslaught",
          "type": "ultimate"
        }
      ]
    },
    "unlockedPassiveSkillIds": [
      "elf_silverknight_passive_5"
    ],
    "unlockedActiveSkillIds": [
      "elf_silverknight_active_7",
      "elf_silverknight_active_4",
      "elf_silverknight_active_9",
      "elf_silverknight_active_3"
    ],
    "unlockedUltimateSkillIds": [],
    "creatureSkillPools": true
  },
  {
    "id": "elf_starseer",
    "name": "Starseer",
    "rank": "B",
    "role": "support",
    "race": "elvish",
    "raceSummonRequirement": "elf",
    "creationRankRequirement": "B",
    "baseXP": 592,
    "bp": 280,
    "ap": 280,
    "hp": 61,
    "damage": 13,
    "size": 1.3,
    "icon": "✨",
    "elementalAffinity": "air",
    "attackElement": "air",
    "description": "B-rank starseer bound to the elf lineage.",
    "baseStats": {
      "hp": 61,
      "damage": 13,
      "defense": 11,
      "magic": 42,
      "speed": 54,
      "accuracy": 78,
      "evasion": 44,
      "size": 1.3,
      "physicalResistance": 0.07,
      "magicalResistance": 0.18,
      "crafting": 0.35
    },
    "skills": [],
    "skillList": [
      "Starfall",
      "Foresight"
    ],
    "playstyleTemplate": "slime",
    "physicalResistance": 0.07,
    "magicalResistance": 0.18,
    "crafting": 0.35,
    "skillPools": {
      "passive": [
        {
          "id": "elf_starseer_passive_1",
          "name": "Air Affinity",
          "type": "passive"
        },
        {
          "id": "elf_starseer_passive_2",
          "name": "Starseer Constitution",
          "type": "passive"
        },
        {
          "id": "elf_starseer_passive_3",
          "name": "Battle Instinct",
          "type": "passive"
        },
        {
          "id": "elf_starseer_passive_4",
          "name": "Keen Awareness",
          "type": "passive"
        },
        {
          "id": "elf_starseer_passive_5",
          "name": "Relentless Resolve",
          "type": "passive"
        }
      ],
      "active": [
        {
          "id": "elf_starseer_active_1",
          "name": "Starfall",
          "type": "active"
        },
        {
          "id": "elf_starseer_active_2",
          "name": "Foresight",
          "type": "active"
        },
        {
          "id": "elf_starseer_active_3",
          "name": "Mending Pulse",
          "type": "active"
        },
        {
          "id": "elf_starseer_active_4",
          "name": "Protective Ward",
          "type": "active"
        },
        {
          "id": "elf_starseer_active_5",
          "name": "Battle Hymn",
          "type": "active"
        },
        {
          "id": "elf_starseer_active_6",
          "name": "Cleansing Light",
          "type": "active"
        },
        {
          "id": "elf_starseer_active_7",
          "name": "Empower Ally",
          "type": "active"
        },
        {
          "id": "elf_starseer_active_8",
          "name": "Restorative Wave",
          "type": "active"
        },
        {
          "id": "elf_starseer_active_9",
          "name": "Spirit Link",
          "type": "active"
        },
        {
          "id": "elf_starseer_active_10",
          "name": "Sanctuary",
          "type": "active"
        }
      ],
      "ultimate": [
        {
          "id": "elf_starseer_ultimate_1",
          "name": "Starseer: Miracle of the Ages",
          "type": "ultimate"
        },
        {
          "id": "elf_starseer_ultimate_2",
          "name": "Ascendant Benediction",
          "type": "ultimate"
        },
        {
          "id": "elf_starseer_ultimate_3",
          "name": "Celestial Renewal",
          "type": "ultimate"
        },
        {
          "id": "elf_starseer_ultimate_4",
          "name": "Grand Communion",
          "type": "ultimate"
        },
        {
          "id": "elf_starseer_ultimate_5",
          "name": "Worldward Sanctuary",
          "type": "ultimate"
        }
      ]
    },
    "unlockedPassiveSkillIds": [
      "elf_starseer_passive_4"
    ],
    "unlockedActiveSkillIds": [
      "elf_starseer_active_3",
      "elf_starseer_active_9",
      "elf_starseer_active_5",
      "elf_starseer_active_7"
    ],
    "unlockedUltimateSkillIds": [],
    "creatureSkillPools": true
  },
  {
    "id": "elf_eldersentinel",
    "name": "Elder Sentinel",
    "rank": "A",
    "role": "tank",
    "race": "elvish",
    "raceSummonRequirement": "elf",
    "creationRankRequirement": "A",
    "baseXP": 1109,
    "bp": 400,
    "ap": 400,
    "hp": 167,
    "damage": 28,
    "size": 1.8,
    "icon": "🛡️",
    "elementalAffinity": "earth",
    "attackElement": "earth",
    "description": "A-rank elder sentinel bound to the elf lineage.",
    "baseStats": {
      "hp": 167,
      "damage": 28,
      "defense": 48,
      "magic": 15,
      "speed": 44,
      "accuracy": 66,
      "evasion": 32,
      "size": 1.8,
      "physicalResistance": 0.07,
      "magicalResistance": 0.18,
      "crafting": 0.35
    },
    "skills": [],
    "skillList": [
      "Ancient Ward",
      "Worldroot Grasp"
    ],
    "playstyleTemplate": "orc",
    "physicalResistance": 0.07,
    "magicalResistance": 0.18,
    "crafting": 0.35,
    "skillPools": {
      "passive": [
        {
          "id": "elf_eldersentinel_passive_1",
          "name": "Earth Affinity",
          "type": "passive"
        },
        {
          "id": "elf_eldersentinel_passive_2",
          "name": "Elder Sentinel Constitution",
          "type": "passive"
        },
        {
          "id": "elf_eldersentinel_passive_3",
          "name": "Battle Instinct",
          "type": "passive"
        },
        {
          "id": "elf_eldersentinel_passive_4",
          "name": "Keen Awareness",
          "type": "passive"
        },
        {
          "id": "elf_eldersentinel_passive_5",
          "name": "Relentless Resolve",
          "type": "passive"
        }
      ],
      "active": [
        {
          "id": "elf_eldersentinel_active_1",
          "name": "Ancient Ward",
          "type": "active"
        },
        {
          "id": "elf_eldersentinel_active_2",
          "name": "Worldroot Grasp",
          "type": "active"
        },
        {
          "id": "elf_eldersentinel_active_3",
          "name": "Shield Bash",
          "type": "active"
        },
        {
          "id": "elf_eldersentinel_active_4",
          "name": "Iron Guard",
          "type": "active"
        },
        {
          "id": "elf_eldersentinel_active_5",
          "name": "Taunting Roar",
          "type": "active"
        },
        {
          "id": "elf_eldersentinel_active_6",
          "name": "Bulwark Stance",
          "type": "active"
        },
        {
          "id": "elf_eldersentinel_active_7",
          "name": "Counter Slam",
          "type": "active"
        },
        {
          "id": "elf_eldersentinel_active_8",
          "name": "Fortify",
          "type": "active"
        },
        {
          "id": "elf_eldersentinel_active_9",
          "name": "Intercept",
          "type": "active"
        },
        {
          "id": "elf_eldersentinel_active_10",
          "name": "Earthshaker",
          "type": "active"
        }
      ],
      "ultimate": [
        {
          "id": "elf_eldersentinel_ultimate_1",
          "name": "Elder Sentinel: Unbreakable Citadel",
          "type": "ultimate"
        },
        {
          "id": "elf_eldersentinel_ultimate_2",
          "name": "Mountain's Wrath",
          "type": "ultimate"
        },
        {
          "id": "elf_eldersentinel_ultimate_3",
          "name": "Eternal Aegis",
          "type": "ultimate"
        },
        {
          "id": "elf_eldersentinel_ultimate_4",
          "name": "Titan's Reprisal",
          "type": "ultimate"
        },
        {
          "id": "elf_eldersentinel_ultimate_5",
          "name": "Last Bastion",
          "type": "ultimate"
        }
      ]
    },
    "unlockedPassiveSkillIds": [
      "elf_eldersentinel_passive_4"
    ],
    "unlockedActiveSkillIds": [
      "elf_eldersentinel_active_3",
      "elf_eldersentinel_active_10",
      "elf_eldersentinel_active_1",
      "elf_eldersentinel_active_2"
    ],
    "unlockedUltimateSkillIds": [],
    "creatureSkillPools": true
  },
  {
    "id": "elf_windcaller",
    "name": "High Windcaller",
    "rank": "A",
    "role": "ranged",
    "race": "elvish",
    "raceSummonRequirement": "elf",
    "creationRankRequirement": "A",
    "baseXP": 954,
    "bp": 480,
    "ap": 480,
    "hp": 77,
    "damage": 41,
    "size": 1.5,
    "icon": "🏹",
    "elementalAffinity": "air",
    "attackElement": "air",
    "description": "A-rank high windcaller bound to the elf lineage.",
    "baseStats": {
      "hp": 77,
      "damage": 41,
      "defense": 11,
      "magic": 32,
      "speed": 79,
      "accuracy": 86,
      "evasion": 66,
      "size": 1.5,
      "physicalResistance": 0.07,
      "magicalResistance": 0.18,
      "crafting": 0.35
    },
    "skills": [],
    "skillList": [
      "Tempest Volley",
      "Sky Step"
    ],
    "playstyleTemplate": "bat",
    "physicalResistance": 0.07,
    "magicalResistance": 0.18,
    "crafting": 0.35,
    "skillPools": {
      "passive": [
        {
          "id": "elf_windcaller_passive_1",
          "name": "Air Affinity",
          "type": "passive"
        },
        {
          "id": "elf_windcaller_passive_2",
          "name": "High Windcaller Constitution",
          "type": "passive"
        },
        {
          "id": "elf_windcaller_passive_3",
          "name": "Battle Instinct",
          "type": "passive"
        },
        {
          "id": "elf_windcaller_passive_4",
          "name": "Keen Awareness",
          "type": "passive"
        },
        {
          "id": "elf_windcaller_passive_5",
          "name": "Relentless Resolve",
          "type": "passive"
        }
      ],
      "active": [
        {
          "id": "elf_windcaller_active_1",
          "name": "Tempest Volley",
          "type": "active"
        },
        {
          "id": "elf_windcaller_active_2",
          "name": "Sky Step",
          "type": "active"
        },
        {
          "id": "elf_windcaller_active_3",
          "name": "Piercing Shot",
          "type": "active"
        },
        {
          "id": "elf_windcaller_active_4",
          "name": "Rapid Volley",
          "type": "active"
        },
        {
          "id": "elf_windcaller_active_5",
          "name": "Marked Target",
          "type": "active"
        },
        {
          "id": "elf_windcaller_active_6",
          "name": "Suppressing Fire",
          "type": "active"
        },
        {
          "id": "elf_windcaller_active_7",
          "name": "Focused Aim",
          "type": "active"
        },
        {
          "id": "elf_windcaller_active_8",
          "name": "Elemental Bolt",
          "type": "active"
        },
        {
          "id": "elf_windcaller_active_9",
          "name": "Scattershot",
          "type": "active"
        },
        {
          "id": "elf_windcaller_active_10",
          "name": "Pinning Strike",
          "type": "active"
        }
      ],
      "ultimate": [
        {
          "id": "elf_windcaller_ultimate_1",
          "name": "High Windcaller: Starfall Barrage",
          "type": "ultimate"
        },
        {
          "id": "elf_windcaller_ultimate_2",
          "name": "Horizon Piercer",
          "type": "ultimate"
        },
        {
          "id": "elf_windcaller_ultimate_3",
          "name": "Tempest of Arrows",
          "type": "ultimate"
        },
        {
          "id": "elf_windcaller_ultimate_4",
          "name": "Annihilation Volley",
          "type": "ultimate"
        },
        {
          "id": "elf_windcaller_ultimate_5",
          "name": "Final Judgement",
          "type": "ultimate"
        }
      ]
    },
    "unlockedPassiveSkillIds": [
      "elf_windcaller_passive_1"
    ],
    "unlockedActiveSkillIds": [
      "elf_windcaller_active_6",
      "elf_windcaller_active_2",
      "elf_windcaller_active_8",
      "elf_windcaller_active_9"
    ],
    "unlockedUltimateSkillIds": [],
    "creatureSkillPools": true
  },
  {
    "id": "elf_everqueen",
    "name": "Evergreen Avatar",
    "rank": "S",
    "role": "support",
    "race": "elvish",
    "raceSummonRequirement": "elf",
    "creationRankRequirement": "S",
    "baseXP": 1610,
    "bp": 700,
    "ap": 700,
    "hp": 126,
    "damage": 26,
    "size": 1.8,
    "icon": "✨",
    "elementalAffinity": "earth",
    "attackElement": "earth",
    "description": "S-rank evergreen avatar bound to the elf lineage.",
    "baseStats": {
      "hp": 126,
      "damage": 26,
      "defense": 24,
      "magic": 86,
      "speed": 62,
      "accuracy": 83,
      "evasion": 49,
      "size": 1.8,
      "physicalResistance": 0.07,
      "magicalResistance": 0.18,
      "crafting": 0.35
    },
    "skills": [],
    "skillList": [
      "Heart of the Forest",
      "Rebirth Bloom"
    ],
    "playstyleTemplate": "slime",
    "physicalResistance": 0.07,
    "magicalResistance": 0.18,
    "crafting": 0.35,
    "skillPools": {
      "passive": [
        {
          "id": "elf_everqueen_passive_1",
          "name": "Earth Affinity",
          "type": "passive"
        },
        {
          "id": "elf_everqueen_passive_2",
          "name": "Evergreen Avatar Constitution",
          "type": "passive"
        },
        {
          "id": "elf_everqueen_passive_3",
          "name": "Battle Instinct",
          "type": "passive"
        },
        {
          "id": "elf_everqueen_passive_4",
          "name": "Keen Awareness",
          "type": "passive"
        },
        {
          "id": "elf_everqueen_passive_5",
          "name": "Relentless Resolve",
          "type": "passive"
        }
      ],
      "active": [
        {
          "id": "elf_everqueen_active_1",
          "name": "Heart of the Forest",
          "type": "active"
        },
        {
          "id": "elf_everqueen_active_2",
          "name": "Rebirth Bloom",
          "type": "active"
        },
        {
          "id": "elf_everqueen_active_3",
          "name": "Mending Pulse",
          "type": "active"
        },
        {
          "id": "elf_everqueen_active_4",
          "name": "Protective Ward",
          "type": "active"
        },
        {
          "id": "elf_everqueen_active_5",
          "name": "Battle Hymn",
          "type": "active"
        },
        {
          "id": "elf_everqueen_active_6",
          "name": "Cleansing Light",
          "type": "active"
        },
        {
          "id": "elf_everqueen_active_7",
          "name": "Empower Ally",
          "type": "active"
        },
        {
          "id": "elf_everqueen_active_8",
          "name": "Restorative Wave",
          "type": "active"
        },
        {
          "id": "elf_everqueen_active_9",
          "name": "Spirit Link",
          "type": "active"
        },
        {
          "id": "elf_everqueen_active_10",
          "name": "Sanctuary",
          "type": "active"
        }
      ],
      "ultimate": [
        {
          "id": "elf_everqueen_ultimate_1",
          "name": "Evergreen Avatar: Miracle of the Ages",
          "type": "ultimate"
        },
        {
          "id": "elf_everqueen_ultimate_2",
          "name": "Ascendant Benediction",
          "type": "ultimate"
        },
        {
          "id": "elf_everqueen_ultimate_3",
          "name": "Celestial Renewal",
          "type": "ultimate"
        },
        {
          "id": "elf_everqueen_ultimate_4",
          "name": "Grand Communion",
          "type": "ultimate"
        },
        {
          "id": "elf_everqueen_ultimate_5",
          "name": "Worldward Sanctuary",
          "type": "ultimate"
        }
      ]
    },
    "unlockedPassiveSkillIds": [
      "elf_everqueen_passive_5"
    ],
    "unlockedActiveSkillIds": [
      "elf_everqueen_active_9",
      "elf_everqueen_active_3",
      "elf_everqueen_active_8",
      "elf_everqueen_active_7"
    ],
    "unlockedUltimateSkillIds": [],
    "creatureSkillPools": true
  },
  {
    "id": "elf_stormlord",
    "name": "Storm Sovereign",
    "rank": "S",
    "role": "ranged",
    "race": "elvish",
    "raceSummonRequirement": "elf",
    "creationRankRequirement": "S",
    "baseXP": 1440,
    "bp": 850,
    "ap": 850,
    "hp": 110,
    "damage": 58,
    "size": 1,
    "icon": "🏹",
    "elementalAffinity": "air",
    "attackElement": "air",
    "description": "S-rank storm sovereign bound to the elf lineage.",
    "baseStats": {
      "hp": 110,
      "damage": 58,
      "defense": 16,
      "magic": 46,
      "speed": 83,
      "accuracy": 89,
      "evasion": 69,
      "size": 1,
      "physicalResistance": 0.07,
      "magicalResistance": 0.18,
      "crafting": 0.35
    },
    "skills": [],
    "skillList": [
      "Heaven's Gale",
      "Astral Tempest"
    ],
    "playstyleTemplate": "bat",
    "physicalResistance": 0.07,
    "magicalResistance": 0.18,
    "crafting": 0.35,
    "skillPools": {
      "passive": [
        {
          "id": "elf_stormlord_passive_1",
          "name": "Air Affinity",
          "type": "passive"
        },
        {
          "id": "elf_stormlord_passive_2",
          "name": "Storm Sovereign Constitution",
          "type": "passive"
        },
        {
          "id": "elf_stormlord_passive_3",
          "name": "Battle Instinct",
          "type": "passive"
        },
        {
          "id": "elf_stormlord_passive_4",
          "name": "Keen Awareness",
          "type": "passive"
        },
        {
          "id": "elf_stormlord_passive_5",
          "name": "Relentless Resolve",
          "type": "passive"
        }
      ],
      "active": [
        {
          "id": "elf_stormlord_active_1",
          "name": "Heaven's Gale",
          "type": "active"
        },
        {
          "id": "elf_stormlord_active_2",
          "name": "Astral Tempest",
          "type": "active"
        },
        {
          "id": "elf_stormlord_active_3",
          "name": "Piercing Shot",
          "type": "active"
        },
        {
          "id": "elf_stormlord_active_4",
          "name": "Rapid Volley",
          "type": "active"
        },
        {
          "id": "elf_stormlord_active_5",
          "name": "Marked Target",
          "type": "active"
        },
        {
          "id": "elf_stormlord_active_6",
          "name": "Suppressing Fire",
          "type": "active"
        },
        {
          "id": "elf_stormlord_active_7",
          "name": "Focused Aim",
          "type": "active"
        },
        {
          "id": "elf_stormlord_active_8",
          "name": "Elemental Bolt",
          "type": "active"
        },
        {
          "id": "elf_stormlord_active_9",
          "name": "Scattershot",
          "type": "active"
        },
        {
          "id": "elf_stormlord_active_10",
          "name": "Pinning Strike",
          "type": "active"
        }
      ],
      "ultimate": [
        {
          "id": "elf_stormlord_ultimate_1",
          "name": "Storm Sovereign: Starfall Barrage",
          "type": "ultimate"
        },
        {
          "id": "elf_stormlord_ultimate_2",
          "name": "Horizon Piercer",
          "type": "ultimate"
        },
        {
          "id": "elf_stormlord_ultimate_3",
          "name": "Tempest of Arrows",
          "type": "ultimate"
        },
        {
          "id": "elf_stormlord_ultimate_4",
          "name": "Annihilation Volley",
          "type": "ultimate"
        },
        {
          "id": "elf_stormlord_ultimate_5",
          "name": "Final Judgement",
          "type": "ultimate"
        }
      ]
    },
    "unlockedPassiveSkillIds": [
      "elf_stormlord_passive_3"
    ],
    "unlockedActiveSkillIds": [
      "elf_stormlord_active_9",
      "elf_stormlord_active_4",
      "elf_stormlord_active_2",
      "elf_stormlord_active_8"
    ],
    "unlockedUltimateSkillIds": [],
    "creatureSkillPools": true
  },
  {
    "id": "dwarf_prospector",
    "name": "Prospector",
    "rank": "E",
    "role": "ranged",
    "race": "dwarf",
    "raceSummonRequirement": "dwarf",
    "creationRankRequirement": "E",
    "baseXP": 52,
    "bp": 5,
    "ap": 5,
    "hp": 26,
    "damage": 12,
    "size": 0.7,
    "icon": "🏹",
    "elementalAffinity": "earth",
    "attackElement": "earth",
    "description": "E-rank prospector bound to the dwarf lineage.",
    "baseStats": {
      "hp": 26,
      "damage": 12,
      "defense": 4,
      "magic": 5,
      "speed": 51,
      "accuracy": 82,
      "evasion": 62,
      "size": 0.7,
      "physicalResistance": 0.25,
      "magicalResistance": 0.18,
      "crafting": 1.5
    },
    "skills": [],
    "skillList": [
      "Pickaxe Toss",
      "Find Weakness"
    ],
    "playstyleTemplate": "bat",
    "physicalResistance": 0.25,
    "magicalResistance": 0.18,
    "crafting": 1.5,
    "skillPools": {
      "passive": [
        {
          "id": "dwarf_prospector_passive_1",
          "name": "Earth Affinity",
          "type": "passive"
        },
        {
          "id": "dwarf_prospector_passive_2",
          "name": "Prospector Constitution",
          "type": "passive"
        },
        {
          "id": "dwarf_prospector_passive_3",
          "name": "Battle Instinct",
          "type": "passive"
        },
        {
          "id": "dwarf_prospector_passive_4",
          "name": "Keen Awareness",
          "type": "passive"
        },
        {
          "id": "dwarf_prospector_passive_5",
          "name": "Relentless Resolve",
          "type": "passive"
        }
      ],
      "active": [
        {
          "id": "dwarf_prospector_active_1",
          "name": "Pickaxe Toss",
          "type": "active"
        },
        {
          "id": "dwarf_prospector_active_2",
          "name": "Find Weakness",
          "type": "active"
        },
        {
          "id": "dwarf_prospector_active_3",
          "name": "Piercing Shot",
          "type": "active"
        },
        {
          "id": "dwarf_prospector_active_4",
          "name": "Rapid Volley",
          "type": "active"
        },
        {
          "id": "dwarf_prospector_active_5",
          "name": "Marked Target",
          "type": "active"
        },
        {
          "id": "dwarf_prospector_active_6",
          "name": "Suppressing Fire",
          "type": "active"
        },
        {
          "id": "dwarf_prospector_active_7",
          "name": "Focused Aim",
          "type": "active"
        },
        {
          "id": "dwarf_prospector_active_8",
          "name": "Elemental Bolt",
          "type": "active"
        },
        {
          "id": "dwarf_prospector_active_9",
          "name": "Scattershot",
          "type": "active"
        },
        {
          "id": "dwarf_prospector_active_10",
          "name": "Pinning Strike",
          "type": "active"
        }
      ],
      "ultimate": [
        {
          "id": "dwarf_prospector_ultimate_1",
          "name": "Prospector: Starfall Barrage",
          "type": "ultimate"
        },
        {
          "id": "dwarf_prospector_ultimate_2",
          "name": "Horizon Piercer",
          "type": "ultimate"
        },
        {
          "id": "dwarf_prospector_ultimate_3",
          "name": "Tempest of Arrows",
          "type": "ultimate"
        },
        {
          "id": "dwarf_prospector_ultimate_4",
          "name": "Annihilation Volley",
          "type": "ultimate"
        },
        {
          "id": "dwarf_prospector_ultimate_5",
          "name": "Final Judgement",
          "type": "ultimate"
        }
      ]
    },
    "unlockedPassiveSkillIds": [
      "dwarf_prospector_passive_3"
    ],
    "unlockedActiveSkillIds": [
      "dwarf_prospector_active_6",
      "dwarf_prospector_active_8",
      "dwarf_prospector_active_9",
      "dwarf_prospector_active_3"
    ],
    "unlockedUltimateSkillIds": [],
    "creatureSkillPools": true
  },
  {
    "id": "dwarf_miner",
    "name": "Deep Miner",
    "rank": "D",
    "role": "melee",
    "race": "dwarf",
    "raceSummonRequirement": "dwarf",
    "creationRankRequirement": "D",
    "baseXP": 149,
    "bp": 20,
    "ap": 20,
    "hp": 45,
    "damage": 13,
    "size": 0.7,
    "icon": "⚔️",
    "elementalAffinity": "earth",
    "attackElement": "earth",
    "description": "D-rank deep miner bound to the dwarf lineage.",
    "baseStats": {
      "hp": 45,
      "damage": 13,
      "defense": 11,
      "magic": 2,
      "speed": 45,
      "accuracy": 70,
      "evasion": 55,
      "size": 0.7,
      "physicalResistance": 0.25,
      "magicalResistance": 0.18,
      "crafting": 1.5
    },
    "skills": [],
    "skillList": [
      "Tunnel Strike",
      "Hard Hat"
    ],
    "playstyleTemplate": "rat",
    "physicalResistance": 0.25,
    "magicalResistance": 0.18,
    "crafting": 1.5,
    "skillPools": {
      "passive": [
        {
          "id": "dwarf_miner_passive_1",
          "name": "Earth Affinity",
          "type": "passive"
        },
        {
          "id": "dwarf_miner_passive_2",
          "name": "Deep Miner Constitution",
          "type": "passive"
        },
        {
          "id": "dwarf_miner_passive_3",
          "name": "Battle Instinct",
          "type": "passive"
        },
        {
          "id": "dwarf_miner_passive_4",
          "name": "Keen Awareness",
          "type": "passive"
        },
        {
          "id": "dwarf_miner_passive_5",
          "name": "Relentless Resolve",
          "type": "passive"
        }
      ],
      "active": [
        {
          "id": "dwarf_miner_active_1",
          "name": "Tunnel Strike",
          "type": "active"
        },
        {
          "id": "dwarf_miner_active_2",
          "name": "Hard Hat",
          "type": "active"
        },
        {
          "id": "dwarf_miner_active_3",
          "name": "Rending Strike",
          "type": "active"
        },
        {
          "id": "dwarf_miner_active_4",
          "name": "Crushing Blow",
          "type": "active"
        },
        {
          "id": "dwarf_miner_active_5",
          "name": "Driving Assault",
          "type": "active"
        },
        {
          "id": "dwarf_miner_active_6",
          "name": "Sweeping Cleave",
          "type": "active"
        },
        {
          "id": "dwarf_miner_active_7",
          "name": "Relentless Rush",
          "type": "active"
        },
        {
          "id": "dwarf_miner_active_8",
          "name": "Guardbreaker",
          "type": "active"
        },
        {
          "id": "dwarf_miner_active_9",
          "name": "Savage Combo",
          "type": "active"
        },
        {
          "id": "dwarf_miner_active_10",
          "name": "Counterattack",
          "type": "active"
        }
      ],
      "ultimate": [
        {
          "id": "dwarf_miner_ultimate_1",
          "name": "Deep Miner: Worldsplitter",
          "type": "ultimate"
        },
        {
          "id": "dwarf_miner_ultimate_2",
          "name": "Apocalyptic Charge",
          "type": "ultimate"
        },
        {
          "id": "dwarf_miner_ultimate_3",
          "name": "Sovereign Execution",
          "type": "ultimate"
        },
        {
          "id": "dwarf_miner_ultimate_4",
          "name": "Cataclysmic Assault",
          "type": "ultimate"
        },
        {
          "id": "dwarf_miner_ultimate_5",
          "name": "Endless Onslaught",
          "type": "ultimate"
        }
      ]
    },
    "unlockedPassiveSkillIds": [
      "dwarf_miner_passive_2"
    ],
    "unlockedActiveSkillIds": [
      "dwarf_miner_active_3",
      "dwarf_miner_active_10",
      "dwarf_miner_active_5",
      "dwarf_miner_active_4"
    ],
    "unlockedUltimateSkillIds": [],
    "creatureSkillPools": true
  },
  {
    "id": "dwarf_crossbow",
    "name": "Tunnel Crossbowman",
    "rank": "D",
    "role": "ranged",
    "race": "dwarf",
    "raceSummonRequirement": "dwarf",
    "creationRankRequirement": "D",
    "baseXP": 145,
    "bp": 60,
    "ap": 60,
    "hp": 32,
    "damage": 16,
    "size": 0.8,
    "icon": "🏹",
    "elementalAffinity": "earth",
    "attackElement": "earth",
    "description": "D-rank tunnel crossbowman bound to the dwarf lineage.",
    "baseStats": {
      "hp": 32,
      "damage": 16,
      "defense": 6,
      "magic": 6,
      "speed": 51,
      "accuracy": 82,
      "evasion": 62,
      "size": 0.8,
      "physicalResistance": 0.25,
      "magicalResistance": 0.18,
      "crafting": 1.5
    },
    "skills": [],
    "skillList": [
      "Bolt Volley",
      "Set Position"
    ],
    "playstyleTemplate": "bat",
    "physicalResistance": 0.25,
    "magicalResistance": 0.18,
    "crafting": 1.5,
    "skillPools": {
      "passive": [
        {
          "id": "dwarf_crossbow_passive_1",
          "name": "Earth Affinity",
          "type": "passive"
        },
        {
          "id": "dwarf_crossbow_passive_2",
          "name": "Tunnel Crossbowman Constitution",
          "type": "passive"
        },
        {
          "id": "dwarf_crossbow_passive_3",
          "name": "Battle Instinct",
          "type": "passive"
        },
        {
          "id": "dwarf_crossbow_passive_4",
          "name": "Keen Awareness",
          "type": "passive"
        },
        {
          "id": "dwarf_crossbow_passive_5",
          "name": "Relentless Resolve",
          "type": "passive"
        }
      ],
      "active": [
        {
          "id": "dwarf_crossbow_active_1",
          "name": "Bolt Volley",
          "type": "active"
        },
        {
          "id": "dwarf_crossbow_active_2",
          "name": "Set Position",
          "type": "active"
        },
        {
          "id": "dwarf_crossbow_active_3",
          "name": "Piercing Shot",
          "type": "active"
        },
        {
          "id": "dwarf_crossbow_active_4",
          "name": "Rapid Volley",
          "type": "active"
        },
        {
          "id": "dwarf_crossbow_active_5",
          "name": "Marked Target",
          "type": "active"
        },
        {
          "id": "dwarf_crossbow_active_6",
          "name": "Suppressing Fire",
          "type": "active"
        },
        {
          "id": "dwarf_crossbow_active_7",
          "name": "Focused Aim",
          "type": "active"
        },
        {
          "id": "dwarf_crossbow_active_8",
          "name": "Elemental Bolt",
          "type": "active"
        },
        {
          "id": "dwarf_crossbow_active_9",
          "name": "Scattershot",
          "type": "active"
        },
        {
          "id": "dwarf_crossbow_active_10",
          "name": "Pinning Strike",
          "type": "active"
        }
      ],
      "ultimate": [
        {
          "id": "dwarf_crossbow_ultimate_1",
          "name": "Tunnel Crossbowman: Starfall Barrage",
          "type": "ultimate"
        },
        {
          "id": "dwarf_crossbow_ultimate_2",
          "name": "Horizon Piercer",
          "type": "ultimate"
        },
        {
          "id": "dwarf_crossbow_ultimate_3",
          "name": "Tempest of Arrows",
          "type": "ultimate"
        },
        {
          "id": "dwarf_crossbow_ultimate_4",
          "name": "Annihilation Volley",
          "type": "ultimate"
        },
        {
          "id": "dwarf_crossbow_ultimate_5",
          "name": "Final Judgement",
          "type": "ultimate"
        }
      ]
    },
    "unlockedPassiveSkillIds": [
      "dwarf_crossbow_passive_1"
    ],
    "unlockedActiveSkillIds": [
      "dwarf_crossbow_active_2",
      "dwarf_crossbow_active_7",
      "dwarf_crossbow_active_6",
      "dwarf_crossbow_active_4"
    ],
    "unlockedUltimateSkillIds": [],
    "creatureSkillPools": true
  },
  {
    "id": "dwarf_shieldbearer",
    "name": "Shieldbearer",
    "rank": "C",
    "role": "tank",
    "race": "dwarf",
    "raceSummonRequirement": "dwarf",
    "creationRankRequirement": "C",
    "baseXP": 405,
    "bp": 100,
    "ap": 100,
    "hp": 103,
    "damage": 17,
    "size": 1.3,
    "icon": "🛡️",
    "elementalAffinity": "earth",
    "attackElement": "earth",
    "description": "C-rank shieldbearer bound to the dwarf lineage.",
    "baseStats": {
      "hp": 103,
      "damage": 17,
      "defense": 37,
      "magic": 5,
      "speed": 28,
      "accuracy": 63,
      "evasion": 29,
      "size": 1.3,
      "physicalResistance": 0.25,
      "magicalResistance": 0.18,
      "crafting": 1.5
    },
    "skills": [],
    "skillList": [
      "Aegis Brace",
      "Shield Ram"
    ],
    "playstyleTemplate": "orc",
    "physicalResistance": 0.25,
    "magicalResistance": 0.18,
    "crafting": 1.5,
    "skillPools": {
      "passive": [
        {
          "id": "dwarf_shieldbearer_passive_1",
          "name": "Earth Affinity",
          "type": "passive"
        },
        {
          "id": "dwarf_shieldbearer_passive_2",
          "name": "Shieldbearer Constitution",
          "type": "passive"
        },
        {
          "id": "dwarf_shieldbearer_passive_3",
          "name": "Battle Instinct",
          "type": "passive"
        },
        {
          "id": "dwarf_shieldbearer_passive_4",
          "name": "Keen Awareness",
          "type": "passive"
        },
        {
          "id": "dwarf_shieldbearer_passive_5",
          "name": "Relentless Resolve",
          "type": "passive"
        }
      ],
      "active": [
        {
          "id": "dwarf_shieldbearer_active_1",
          "name": "Aegis Brace",
          "type": "active"
        },
        {
          "id": "dwarf_shieldbearer_active_2",
          "name": "Shield Ram",
          "type": "active"
        },
        {
          "id": "dwarf_shieldbearer_active_3",
          "name": "Shield Bash",
          "type": "active"
        },
        {
          "id": "dwarf_shieldbearer_active_4",
          "name": "Iron Guard",
          "type": "active"
        },
        {
          "id": "dwarf_shieldbearer_active_5",
          "name": "Taunting Roar",
          "type": "active"
        },
        {
          "id": "dwarf_shieldbearer_active_6",
          "name": "Bulwark Stance",
          "type": "active"
        },
        {
          "id": "dwarf_shieldbearer_active_7",
          "name": "Counter Slam",
          "type": "active"
        },
        {
          "id": "dwarf_shieldbearer_active_8",
          "name": "Fortify",
          "type": "active"
        },
        {
          "id": "dwarf_shieldbearer_active_9",
          "name": "Intercept",
          "type": "active"
        },
        {
          "id": "dwarf_shieldbearer_active_10",
          "name": "Earthshaker",
          "type": "active"
        }
      ],
      "ultimate": [
        {
          "id": "dwarf_shieldbearer_ultimate_1",
          "name": "Shieldbearer: Unbreakable Citadel",
          "type": "ultimate"
        },
        {
          "id": "dwarf_shieldbearer_ultimate_2",
          "name": "Mountain's Wrath",
          "type": "ultimate"
        },
        {
          "id": "dwarf_shieldbearer_ultimate_3",
          "name": "Eternal Aegis",
          "type": "ultimate"
        },
        {
          "id": "dwarf_shieldbearer_ultimate_4",
          "name": "Titan's Reprisal",
          "type": "ultimate"
        },
        {
          "id": "dwarf_shieldbearer_ultimate_5",
          "name": "Last Bastion",
          "type": "ultimate"
        }
      ]
    },
    "unlockedPassiveSkillIds": [
      "dwarf_shieldbearer_passive_2"
    ],
    "unlockedActiveSkillIds": [
      "dwarf_shieldbearer_active_5",
      "dwarf_shieldbearer_active_4",
      "dwarf_shieldbearer_active_1",
      "dwarf_shieldbearer_active_9"
    ],
    "unlockedUltimateSkillIds": [],
    "creatureSkillPools": true
  },
  {
    "id": "dwarf_runesmith",
    "name": "Runesmith",
    "rank": "C",
    "role": "support",
    "race": "dwarf",
    "raceSummonRequirement": "dwarf",
    "creationRankRequirement": "C",
    "baseXP": 356,
    "bp": 120,
    "ap": 120,
    "hp": 55,
    "damage": 11,
    "size": 1.6,
    "icon": "✨",
    "elementalAffinity": "fire",
    "attackElement": "fire",
    "description": "C-rank runesmith bound to the dwarf lineage.",
    "baseStats": {
      "hp": 55,
      "damage": 11,
      "defense": 13,
      "magic": 18,
      "speed": 37,
      "accuracy": 77,
      "evasion": 43,
      "size": 1.6,
      "physicalResistance": 0.25,
      "magicalResistance": 0.18,
      "crafting": 1.5
    },
    "skills": [],
    "skillList": [
      "Rune Ward",
      "Forge Mend"
    ],
    "playstyleTemplate": "slime",
    "physicalResistance": 0.25,
    "magicalResistance": 0.18,
    "crafting": 1.5,
    "skillPools": {
      "passive": [
        {
          "id": "dwarf_runesmith_passive_1",
          "name": "Fire Affinity",
          "type": "passive"
        },
        {
          "id": "dwarf_runesmith_passive_2",
          "name": "Runesmith Constitution",
          "type": "passive"
        },
        {
          "id": "dwarf_runesmith_passive_3",
          "name": "Battle Instinct",
          "type": "passive"
        },
        {
          "id": "dwarf_runesmith_passive_4",
          "name": "Keen Awareness",
          "type": "passive"
        },
        {
          "id": "dwarf_runesmith_passive_5",
          "name": "Relentless Resolve",
          "type": "passive"
        }
      ],
      "active": [
        {
          "id": "dwarf_runesmith_active_1",
          "name": "Rune Ward",
          "type": "active"
        },
        {
          "id": "dwarf_runesmith_active_2",
          "name": "Forge Mend",
          "type": "active"
        },
        {
          "id": "dwarf_runesmith_active_3",
          "name": "Mending Pulse",
          "type": "active"
        },
        {
          "id": "dwarf_runesmith_active_4",
          "name": "Protective Ward",
          "type": "active"
        },
        {
          "id": "dwarf_runesmith_active_5",
          "name": "Battle Hymn",
          "type": "active"
        },
        {
          "id": "dwarf_runesmith_active_6",
          "name": "Cleansing Light",
          "type": "active"
        },
        {
          "id": "dwarf_runesmith_active_7",
          "name": "Empower Ally",
          "type": "active"
        },
        {
          "id": "dwarf_runesmith_active_8",
          "name": "Restorative Wave",
          "type": "active"
        },
        {
          "id": "dwarf_runesmith_active_9",
          "name": "Spirit Link",
          "type": "active"
        },
        {
          "id": "dwarf_runesmith_active_10",
          "name": "Sanctuary",
          "type": "active"
        }
      ],
      "ultimate": [
        {
          "id": "dwarf_runesmith_ultimate_1",
          "name": "Runesmith: Miracle of the Ages",
          "type": "ultimate"
        },
        {
          "id": "dwarf_runesmith_ultimate_2",
          "name": "Ascendant Benediction",
          "type": "ultimate"
        },
        {
          "id": "dwarf_runesmith_ultimate_3",
          "name": "Celestial Renewal",
          "type": "ultimate"
        },
        {
          "id": "dwarf_runesmith_ultimate_4",
          "name": "Grand Communion",
          "type": "ultimate"
        },
        {
          "id": "dwarf_runesmith_ultimate_5",
          "name": "Worldward Sanctuary",
          "type": "ultimate"
        }
      ]
    },
    "unlockedPassiveSkillIds": [
      "dwarf_runesmith_passive_4"
    ],
    "unlockedActiveSkillIds": [
      "dwarf_runesmith_active_8",
      "dwarf_runesmith_active_2",
      "dwarf_runesmith_active_1",
      "dwarf_runesmith_active_9"
    ],
    "unlockedUltimateSkillIds": [],
    "creatureSkillPools": true
  },
  {
    "id": "dwarf_berserker",
    "name": "Mountain Berserker",
    "rank": "C",
    "role": "melee",
    "race": "dwarf",
    "raceSummonRequirement": "dwarf",
    "creationRankRequirement": "C",
    "baseXP": 368,
    "bp": 160,
    "ap": 160,
    "hp": 67,
    "damage": 21,
    "size": 1.8,
    "icon": "⚔️",
    "elementalAffinity": "fire",
    "attackElement": "fire",
    "description": "C-rank mountain berserker bound to the dwarf lineage.",
    "baseStats": {
      "hp": 67,
      "damage": 21,
      "defense": 17,
      "magic": 3,
      "speed": 47,
      "accuracy": 71,
      "evasion": 56,
      "size": 1.8,
      "physicalResistance": 0.25,
      "magicalResistance": 0.18,
      "crafting": 1.5
    },
    "skills": [],
    "skillList": [
      "Fury Swing",
      "Stoneblood"
    ],
    "playstyleTemplate": "rat",
    "physicalResistance": 0.25,
    "magicalResistance": 0.18,
    "crafting": 1.5,
    "skillPools": {
      "passive": [
        {
          "id": "dwarf_berserker_passive_1",
          "name": "Fire Affinity",
          "type": "passive"
        },
        {
          "id": "dwarf_berserker_passive_2",
          "name": "Mountain Berserker Constitution",
          "type": "passive"
        },
        {
          "id": "dwarf_berserker_passive_3",
          "name": "Battle Instinct",
          "type": "passive"
        },
        {
          "id": "dwarf_berserker_passive_4",
          "name": "Keen Awareness",
          "type": "passive"
        },
        {
          "id": "dwarf_berserker_passive_5",
          "name": "Relentless Resolve",
          "type": "passive"
        }
      ],
      "active": [
        {
          "id": "dwarf_berserker_active_1",
          "name": "Fury Swing",
          "type": "active"
        },
        {
          "id": "dwarf_berserker_active_2",
          "name": "Stoneblood",
          "type": "active"
        },
        {
          "id": "dwarf_berserker_active_3",
          "name": "Rending Strike",
          "type": "active"
        },
        {
          "id": "dwarf_berserker_active_4",
          "name": "Crushing Blow",
          "type": "active"
        },
        {
          "id": "dwarf_berserker_active_5",
          "name": "Driving Assault",
          "type": "active"
        },
        {
          "id": "dwarf_berserker_active_6",
          "name": "Sweeping Cleave",
          "type": "active"
        },
        {
          "id": "dwarf_berserker_active_7",
          "name": "Relentless Rush",
          "type": "active"
        },
        {
          "id": "dwarf_berserker_active_8",
          "name": "Guardbreaker",
          "type": "active"
        },
        {
          "id": "dwarf_berserker_active_9",
          "name": "Savage Combo",
          "type": "active"
        },
        {
          "id": "dwarf_berserker_active_10",
          "name": "Counterattack",
          "type": "active"
        }
      ],
      "ultimate": [
        {
          "id": "dwarf_berserker_ultimate_1",
          "name": "Mountain Berserker: Worldsplitter",
          "type": "ultimate"
        },
        {
          "id": "dwarf_berserker_ultimate_2",
          "name": "Apocalyptic Charge",
          "type": "ultimate"
        },
        {
          "id": "dwarf_berserker_ultimate_3",
          "name": "Sovereign Execution",
          "type": "ultimate"
        },
        {
          "id": "dwarf_berserker_ultimate_4",
          "name": "Cataclysmic Assault",
          "type": "ultimate"
        },
        {
          "id": "dwarf_berserker_ultimate_5",
          "name": "Endless Onslaught",
          "type": "ultimate"
        }
      ]
    },
    "unlockedPassiveSkillIds": [
      "dwarf_berserker_passive_1"
    ],
    "unlockedActiveSkillIds": [
      "dwarf_berserker_active_5",
      "dwarf_berserker_active_8",
      "dwarf_berserker_active_2",
      "dwarf_berserker_active_7"
    ],
    "unlockedUltimateSkillIds": [],
    "creatureSkillPools": true
  },
  {
    "id": "dwarf_ironbreaker",
    "name": "Ironbreaker",
    "rank": "B",
    "role": "tank",
    "race": "dwarf",
    "raceSummonRequirement": "dwarf",
    "creationRankRequirement": "B",
    "baseXP": 671,
    "bp": 240,
    "ap": 240,
    "hp": 151,
    "damage": 24,
    "size": 0.9,
    "icon": "🛡️",
    "elementalAffinity": "earth",
    "attackElement": "earth",
    "description": "B-rank ironbreaker bound to the dwarf lineage.",
    "baseStats": {
      "hp": 151,
      "damage": 24,
      "defense": 53,
      "magic": 6,
      "speed": 30,
      "accuracy": 64,
      "evasion": 30,
      "size": 0.9,
      "physicalResistance": 0.25,
      "magicalResistance": 0.18,
      "crafting": 1.5
    },
    "skills": [],
    "skillList": [
      "Iron Fortress",
      "Armor Crush"
    ],
    "playstyleTemplate": "orc",
    "physicalResistance": 0.25,
    "magicalResistance": 0.18,
    "crafting": 1.5,
    "skillPools": {
      "passive": [
        {
          "id": "dwarf_ironbreaker_passive_1",
          "name": "Earth Affinity",
          "type": "passive"
        },
        {
          "id": "dwarf_ironbreaker_passive_2",
          "name": "Ironbreaker Constitution",
          "type": "passive"
        },
        {
          "id": "dwarf_ironbreaker_passive_3",
          "name": "Battle Instinct",
          "type": "passive"
        },
        {
          "id": "dwarf_ironbreaker_passive_4",
          "name": "Keen Awareness",
          "type": "passive"
        },
        {
          "id": "dwarf_ironbreaker_passive_5",
          "name": "Relentless Resolve",
          "type": "passive"
        }
      ],
      "active": [
        {
          "id": "dwarf_ironbreaker_active_1",
          "name": "Iron Fortress",
          "type": "active"
        },
        {
          "id": "dwarf_ironbreaker_active_2",
          "name": "Armor Crush",
          "type": "active"
        },
        {
          "id": "dwarf_ironbreaker_active_3",
          "name": "Shield Bash",
          "type": "active"
        },
        {
          "id": "dwarf_ironbreaker_active_4",
          "name": "Iron Guard",
          "type": "active"
        },
        {
          "id": "dwarf_ironbreaker_active_5",
          "name": "Taunting Roar",
          "type": "active"
        },
        {
          "id": "dwarf_ironbreaker_active_6",
          "name": "Bulwark Stance",
          "type": "active"
        },
        {
          "id": "dwarf_ironbreaker_active_7",
          "name": "Counter Slam",
          "type": "active"
        },
        {
          "id": "dwarf_ironbreaker_active_8",
          "name": "Fortify",
          "type": "active"
        },
        {
          "id": "dwarf_ironbreaker_active_9",
          "name": "Intercept",
          "type": "active"
        },
        {
          "id": "dwarf_ironbreaker_active_10",
          "name": "Earthshaker",
          "type": "active"
        }
      ],
      "ultimate": [
        {
          "id": "dwarf_ironbreaker_ultimate_1",
          "name": "Ironbreaker: Unbreakable Citadel",
          "type": "ultimate"
        },
        {
          "id": "dwarf_ironbreaker_ultimate_2",
          "name": "Mountain's Wrath",
          "type": "ultimate"
        },
        {
          "id": "dwarf_ironbreaker_ultimate_3",
          "name": "Eternal Aegis",
          "type": "ultimate"
        },
        {
          "id": "dwarf_ironbreaker_ultimate_4",
          "name": "Titan's Reprisal",
          "type": "ultimate"
        },
        {
          "id": "dwarf_ironbreaker_ultimate_5",
          "name": "Last Bastion",
          "type": "ultimate"
        }
      ]
    },
    "unlockedPassiveSkillIds": [
      "dwarf_ironbreaker_passive_3"
    ],
    "unlockedActiveSkillIds": [
      "dwarf_ironbreaker_active_3",
      "dwarf_ironbreaker_active_7",
      "dwarf_ironbreaker_active_6",
      "dwarf_ironbreaker_active_8"
    ],
    "unlockedUltimateSkillIds": [],
    "creatureSkillPools": true
  },
  {
    "id": "dwarf_artillerist",
    "name": "Siege Artillerist",
    "rank": "B",
    "role": "ranged",
    "race": "dwarf",
    "raceSummonRequirement": "dwarf",
    "creationRankRequirement": "B",
    "baseXP": 673,
    "bp": 280,
    "ap": 280,
    "hp": 70,
    "damage": 35,
    "size": 1.2,
    "icon": "🏹",
    "elementalAffinity": "fire",
    "attackElement": "fire",
    "description": "B-rank siege artillerist bound to the dwarf lineage.",
    "baseStats": {
      "hp": 70,
      "damage": 35,
      "defense": 13,
      "magic": 14,
      "speed": 55,
      "accuracy": 84,
      "evasion": 64,
      "size": 1.2,
      "physicalResistance": 0.25,
      "magicalResistance": 0.18,
      "crafting": 1.5
    },
    "skills": [],
    "skillList": [
      "Siege Shot",
      "Shrapnel Burst"
    ],
    "playstyleTemplate": "bat",
    "physicalResistance": 0.25,
    "magicalResistance": 0.18,
    "crafting": 1.5,
    "skillPools": {
      "passive": [
        {
          "id": "dwarf_artillerist_passive_1",
          "name": "Fire Affinity",
          "type": "passive"
        },
        {
          "id": "dwarf_artillerist_passive_2",
          "name": "Siege Artillerist Constitution",
          "type": "passive"
        },
        {
          "id": "dwarf_artillerist_passive_3",
          "name": "Battle Instinct",
          "type": "passive"
        },
        {
          "id": "dwarf_artillerist_passive_4",
          "name": "Keen Awareness",
          "type": "passive"
        },
        {
          "id": "dwarf_artillerist_passive_5",
          "name": "Relentless Resolve",
          "type": "passive"
        }
      ],
      "active": [
        {
          "id": "dwarf_artillerist_active_1",
          "name": "Siege Shot",
          "type": "active"
        },
        {
          "id": "dwarf_artillerist_active_2",
          "name": "Shrapnel Burst",
          "type": "active"
        },
        {
          "id": "dwarf_artillerist_active_3",
          "name": "Piercing Shot",
          "type": "active"
        },
        {
          "id": "dwarf_artillerist_active_4",
          "name": "Rapid Volley",
          "type": "active"
        },
        {
          "id": "dwarf_artillerist_active_5",
          "name": "Marked Target",
          "type": "active"
        },
        {
          "id": "dwarf_artillerist_active_6",
          "name": "Suppressing Fire",
          "type": "active"
        },
        {
          "id": "dwarf_artillerist_active_7",
          "name": "Focused Aim",
          "type": "active"
        },
        {
          "id": "dwarf_artillerist_active_8",
          "name": "Elemental Bolt",
          "type": "active"
        },
        {
          "id": "dwarf_artillerist_active_9",
          "name": "Scattershot",
          "type": "active"
        },
        {
          "id": "dwarf_artillerist_active_10",
          "name": "Pinning Strike",
          "type": "active"
        }
      ],
      "ultimate": [
        {
          "id": "dwarf_artillerist_ultimate_1",
          "name": "Siege Artillerist: Starfall Barrage",
          "type": "ultimate"
        },
        {
          "id": "dwarf_artillerist_ultimate_2",
          "name": "Horizon Piercer",
          "type": "ultimate"
        },
        {
          "id": "dwarf_artillerist_ultimate_3",
          "name": "Tempest of Arrows",
          "type": "ultimate"
        },
        {
          "id": "dwarf_artillerist_ultimate_4",
          "name": "Annihilation Volley",
          "type": "ultimate"
        },
        {
          "id": "dwarf_artillerist_ultimate_5",
          "name": "Final Judgement",
          "type": "ultimate"
        }
      ]
    },
    "unlockedPassiveSkillIds": [
      "dwarf_artillerist_passive_1"
    ],
    "unlockedActiveSkillIds": [
      "dwarf_artillerist_active_4",
      "dwarf_artillerist_active_2",
      "dwarf_artillerist_active_8",
      "dwarf_artillerist_active_10"
    ],
    "unlockedUltimateSkillIds": [],
    "creatureSkillPools": true
  },
  {
    "id": "dwarf_thane",
    "name": "Runic Thane",
    "rank": "A",
    "role": "tank",
    "race": "dwarf",
    "raceSummonRequirement": "dwarf",
    "creationRankRequirement": "A",
    "baseXP": 1045,
    "bp": 400,
    "ap": 400,
    "hp": 219,
    "damage": 35,
    "size": 1.3,
    "icon": "🛡️",
    "elementalAffinity": "earth",
    "attackElement": "earth",
    "description": "A-rank runic thane bound to the dwarf lineage.",
    "baseStats": {
      "hp": 219,
      "damage": 35,
      "defense": 77,
      "magic": 9,
      "speed": 32,
      "accuracy": 66,
      "evasion": 32,
      "size": 1.3,
      "physicalResistance": 0.25,
      "magicalResistance": 0.18,
      "crafting": 1.5
    },
    "skills": [],
    "skillList": [
      "Thane's Oath",
      "Runic Aegis"
    ],
    "playstyleTemplate": "orc",
    "physicalResistance": 0.25,
    "magicalResistance": 0.18,
    "crafting": 1.5,
    "skillPools": {
      "passive": [
        {
          "id": "dwarf_thane_passive_1",
          "name": "Earth Affinity",
          "type": "passive"
        },
        {
          "id": "dwarf_thane_passive_2",
          "name": "Runic Thane Constitution",
          "type": "passive"
        },
        {
          "id": "dwarf_thane_passive_3",
          "name": "Battle Instinct",
          "type": "passive"
        },
        {
          "id": "dwarf_thane_passive_4",
          "name": "Keen Awareness",
          "type": "passive"
        },
        {
          "id": "dwarf_thane_passive_5",
          "name": "Relentless Resolve",
          "type": "passive"
        }
      ],
      "active": [
        {
          "id": "dwarf_thane_active_1",
          "name": "Thane's Oath",
          "type": "active"
        },
        {
          "id": "dwarf_thane_active_2",
          "name": "Runic Aegis",
          "type": "active"
        },
        {
          "id": "dwarf_thane_active_3",
          "name": "Shield Bash",
          "type": "active"
        },
        {
          "id": "dwarf_thane_active_4",
          "name": "Iron Guard",
          "type": "active"
        },
        {
          "id": "dwarf_thane_active_5",
          "name": "Taunting Roar",
          "type": "active"
        },
        {
          "id": "dwarf_thane_active_6",
          "name": "Bulwark Stance",
          "type": "active"
        },
        {
          "id": "dwarf_thane_active_7",
          "name": "Counter Slam",
          "type": "active"
        },
        {
          "id": "dwarf_thane_active_8",
          "name": "Fortify",
          "type": "active"
        },
        {
          "id": "dwarf_thane_active_9",
          "name": "Intercept",
          "type": "active"
        },
        {
          "id": "dwarf_thane_active_10",
          "name": "Earthshaker",
          "type": "active"
        }
      ],
      "ultimate": [
        {
          "id": "dwarf_thane_ultimate_1",
          "name": "Runic Thane: Unbreakable Citadel",
          "type": "ultimate"
        },
        {
          "id": "dwarf_thane_ultimate_2",
          "name": "Mountain's Wrath",
          "type": "ultimate"
        },
        {
          "id": "dwarf_thane_ultimate_3",
          "name": "Eternal Aegis",
          "type": "ultimate"
        },
        {
          "id": "dwarf_thane_ultimate_4",
          "name": "Titan's Reprisal",
          "type": "ultimate"
        },
        {
          "id": "dwarf_thane_ultimate_5",
          "name": "Last Bastion",
          "type": "ultimate"
        }
      ]
    },
    "unlockedPassiveSkillIds": [
      "dwarf_thane_passive_4"
    ],
    "unlockedActiveSkillIds": [
      "dwarf_thane_active_2",
      "dwarf_thane_active_4",
      "dwarf_thane_active_10",
      "dwarf_thane_active_6"
    ],
    "unlockedUltimateSkillIds": [],
    "creatureSkillPools": true
  },
  {
    "id": "dwarf_forgepriest",
    "name": "Forge High Priest",
    "rank": "A",
    "role": "support",
    "race": "dwarf",
    "raceSummonRequirement": "dwarf",
    "creationRankRequirement": "A",
    "baseXP": 1019,
    "bp": 480,
    "ap": 480,
    "hp": 117,
    "damage": 23,
    "size": 1.5,
    "icon": "✨",
    "elementalAffinity": "fire",
    "attackElement": "fire",
    "description": "A-rank forge high priest bound to the dwarf lineage.",
    "baseStats": {
      "hp": 117,
      "damage": 23,
      "defense": 27,
      "magic": 38,
      "speed": 41,
      "accuracy": 80,
      "evasion": 46,
      "size": 1.5,
      "physicalResistance": 0.25,
      "magicalResistance": 0.18,
      "crafting": 1.5
    },
    "skills": [],
    "skillList": [
      "Anvil Blessing",
      "Living Flame"
    ],
    "playstyleTemplate": "slime",
    "physicalResistance": 0.25,
    "magicalResistance": 0.18,
    "crafting": 1.5,
    "skillPools": {
      "passive": [
        {
          "id": "dwarf_forgepriest_passive_1",
          "name": "Fire Affinity",
          "type": "passive"
        },
        {
          "id": "dwarf_forgepriest_passive_2",
          "name": "Forge High Priest Constitution",
          "type": "passive"
        },
        {
          "id": "dwarf_forgepriest_passive_3",
          "name": "Battle Instinct",
          "type": "passive"
        },
        {
          "id": "dwarf_forgepriest_passive_4",
          "name": "Keen Awareness",
          "type": "passive"
        },
        {
          "id": "dwarf_forgepriest_passive_5",
          "name": "Relentless Resolve",
          "type": "passive"
        }
      ],
      "active": [
        {
          "id": "dwarf_forgepriest_active_1",
          "name": "Anvil Blessing",
          "type": "active"
        },
        {
          "id": "dwarf_forgepriest_active_2",
          "name": "Living Flame",
          "type": "active"
        },
        {
          "id": "dwarf_forgepriest_active_3",
          "name": "Mending Pulse",
          "type": "active"
        },
        {
          "id": "dwarf_forgepriest_active_4",
          "name": "Protective Ward",
          "type": "active"
        },
        {
          "id": "dwarf_forgepriest_active_5",
          "name": "Battle Hymn",
          "type": "active"
        },
        {
          "id": "dwarf_forgepriest_active_6",
          "name": "Cleansing Light",
          "type": "active"
        },
        {
          "id": "dwarf_forgepriest_active_7",
          "name": "Empower Ally",
          "type": "active"
        },
        {
          "id": "dwarf_forgepriest_active_8",
          "name": "Restorative Wave",
          "type": "active"
        },
        {
          "id": "dwarf_forgepriest_active_9",
          "name": "Spirit Link",
          "type": "active"
        },
        {
          "id": "dwarf_forgepriest_active_10",
          "name": "Sanctuary",
          "type": "active"
        }
      ],
      "ultimate": [
        {
          "id": "dwarf_forgepriest_ultimate_1",
          "name": "Forge High Priest: Miracle of the Ages",
          "type": "ultimate"
        },
        {
          "id": "dwarf_forgepriest_ultimate_2",
          "name": "Ascendant Benediction",
          "type": "ultimate"
        },
        {
          "id": "dwarf_forgepriest_ultimate_3",
          "name": "Celestial Renewal",
          "type": "ultimate"
        },
        {
          "id": "dwarf_forgepriest_ultimate_4",
          "name": "Grand Communion",
          "type": "ultimate"
        },
        {
          "id": "dwarf_forgepriest_ultimate_5",
          "name": "Worldward Sanctuary",
          "type": "ultimate"
        }
      ]
    },
    "unlockedPassiveSkillIds": [
      "dwarf_forgepriest_passive_4"
    ],
    "unlockedActiveSkillIds": [
      "dwarf_forgepriest_active_5",
      "dwarf_forgepriest_active_10",
      "dwarf_forgepriest_active_9",
      "dwarf_forgepriest_active_3"
    ],
    "unlockedUltimateSkillIds": [],
    "creatureSkillPools": true
  },
  {
    "id": "dwarf_titan",
    "name": "Earth Golem",
    "rank": "S",
    "role": "tank",
    "race": "construct",
    "raceSummonRequirement": "dwarf",
    "creationRankRequirement": "S",
    "baseXP": 2409,
    "bp": 700,
    "ap": 700,
    "hp": 308,
    "damage": 50,
    "size": 10,
    "icon": "🛡️",
    "elementalAffinity": "earth",
    "attackElement": "earth",
    "description": "S-rank earth golem forged and directed by the Dwarven clans.",
    "baseStats": {
      "hp": 308,
      "damage": 50,
      "defense": 109,
      "magic": 13,
      "speed": 35,
      "accuracy": 69,
      "evasion": 35,
      "size": 10,
      "physicalResistance": 0.25,
      "magicalResistance": 0.18,
      "crafting": 1.5
    },
    "skills": [],
    "skillList": [
      "Continental Slam",
      "Unbreakable"
    ],
    "playstyleTemplate": "orc",
    "physicalResistance": 0.25,
    "magicalResistance": 0.18,
    "crafting": 1.5,
    "skillPools": {
      "passive": [
        {
          "id": "dwarf_titan_passive_1",
          "name": "Earth Affinity",
          "type": "passive"
        },
        {
          "id": "dwarf_titan_passive_2",
          "name": "Earth Golem Constitution",
          "type": "passive"
        },
        {
          "id": "dwarf_titan_passive_3",
          "name": "Battle Instinct",
          "type": "passive"
        },
        {
          "id": "dwarf_titan_passive_4",
          "name": "Keen Awareness",
          "type": "passive"
        },
        {
          "id": "dwarf_titan_passive_5",
          "name": "Relentless Resolve",
          "type": "passive"
        }
      ],
      "active": [
        {
          "id": "dwarf_titan_active_1",
          "name": "Continental Slam",
          "type": "active"
        },
        {
          "id": "dwarf_titan_active_2",
          "name": "Unbreakable",
          "type": "active"
        },
        {
          "id": "dwarf_titan_active_3",
          "name": "Shield Bash",
          "type": "active"
        },
        {
          "id": "dwarf_titan_active_4",
          "name": "Iron Guard",
          "type": "active"
        },
        {
          "id": "dwarf_titan_active_5",
          "name": "Taunting Roar",
          "type": "active"
        },
        {
          "id": "dwarf_titan_active_6",
          "name": "Bulwark Stance",
          "type": "active"
        },
        {
          "id": "dwarf_titan_active_7",
          "name": "Counter Slam",
          "type": "active"
        },
        {
          "id": "dwarf_titan_active_8",
          "name": "Fortify",
          "type": "active"
        },
        {
          "id": "dwarf_titan_active_9",
          "name": "Intercept",
          "type": "active"
        },
        {
          "id": "dwarf_titan_active_10",
          "name": "Earthshaker",
          "type": "active"
        }
      ],
      "ultimate": [
        {
          "id": "dwarf_titan_ultimate_1",
          "name": "Earth Golem: Unbreakable Citadel",
          "type": "ultimate"
        },
        {
          "id": "dwarf_titan_ultimate_2",
          "name": "Mountain's Wrath",
          "type": "ultimate"
        },
        {
          "id": "dwarf_titan_ultimate_3",
          "name": "Eternal Aegis",
          "type": "ultimate"
        },
        {
          "id": "dwarf_titan_ultimate_4",
          "name": "Titan's Reprisal",
          "type": "ultimate"
        },
        {
          "id": "dwarf_titan_ultimate_5",
          "name": "Last Bastion",
          "type": "ultimate"
        }
      ]
    },
    "unlockedPassiveSkillIds": [
      "dwarf_titan_passive_3"
    ],
    "unlockedActiveSkillIds": [
      "dwarf_titan_active_6",
      "dwarf_titan_active_8",
      "dwarf_titan_active_5",
      "dwarf_titan_active_10"
    ],
    "unlockedUltimateSkillIds": [],
    "creatureSkillPools": true
  },
  {
    "id": "dwarf_ancientking",
    "name": "Ancient Forge King",
    "rank": "S",
    "role": "melee",
    "race": "dwarf",
    "raceSummonRequirement": "dwarf",
    "creationRankRequirement": "S",
    "baseXP": 1875,
    "bp": 850,
    "ap": 850,
    "hp": 202,
    "damage": 61,
    "size": 1.8,
    "icon": "⚔️",
    "elementalAffinity": "fire",
    "attackElement": "fire",
    "description": "S-rank ancient forge king bound to the dwarf lineage.",
    "baseStats": {
      "hp": 202,
      "damage": 61,
      "defense": 51,
      "magic": 8,
      "speed": 54,
      "accuracy": 77,
      "evasion": 62,
      "size": 1.8,
      "physicalResistance": 0.25,
      "magicalResistance": 0.18,
      "crafting": 1.5
    },
    "skills": [],
    "skillList": [
      "Worldforge Hammer",
      "King's Command"
    ],
    "playstyleTemplate": "rat",
    "physicalResistance": 0.25,
    "magicalResistance": 0.18,
    "crafting": 1.5,
    "skillPools": {
      "passive": [
        {
          "id": "dwarf_ancientking_passive_1",
          "name": "Fire Affinity",
          "type": "passive"
        },
        {
          "id": "dwarf_ancientking_passive_2",
          "name": "Ancient Forge King Constitution",
          "type": "passive"
        },
        {
          "id": "dwarf_ancientking_passive_3",
          "name": "Battle Instinct",
          "type": "passive"
        },
        {
          "id": "dwarf_ancientking_passive_4",
          "name": "Keen Awareness",
          "type": "passive"
        },
        {
          "id": "dwarf_ancientking_passive_5",
          "name": "Relentless Resolve",
          "type": "passive"
        }
      ],
      "active": [
        {
          "id": "dwarf_ancientking_active_1",
          "name": "Worldforge Hammer",
          "type": "active"
        },
        {
          "id": "dwarf_ancientking_active_2",
          "name": "King's Command",
          "type": "active"
        },
        {
          "id": "dwarf_ancientking_active_3",
          "name": "Rending Strike",
          "type": "active"
        },
        {
          "id": "dwarf_ancientking_active_4",
          "name": "Crushing Blow",
          "type": "active"
        },
        {
          "id": "dwarf_ancientking_active_5",
          "name": "Driving Assault",
          "type": "active"
        },
        {
          "id": "dwarf_ancientking_active_6",
          "name": "Sweeping Cleave",
          "type": "active"
        },
        {
          "id": "dwarf_ancientking_active_7",
          "name": "Relentless Rush",
          "type": "active"
        },
        {
          "id": "dwarf_ancientking_active_8",
          "name": "Guardbreaker",
          "type": "active"
        },
        {
          "id": "dwarf_ancientking_active_9",
          "name": "Savage Combo",
          "type": "active"
        },
        {
          "id": "dwarf_ancientking_active_10",
          "name": "Counterattack",
          "type": "active"
        }
      ],
      "ultimate": [
        {
          "id": "dwarf_ancientking_ultimate_1",
          "name": "Ancient Forge King: Worldsplitter",
          "type": "ultimate"
        },
        {
          "id": "dwarf_ancientking_ultimate_2",
          "name": "Apocalyptic Charge",
          "type": "ultimate"
        },
        {
          "id": "dwarf_ancientking_ultimate_3",
          "name": "Sovereign Execution",
          "type": "ultimate"
        },
        {
          "id": "dwarf_ancientking_ultimate_4",
          "name": "Cataclysmic Assault",
          "type": "ultimate"
        },
        {
          "id": "dwarf_ancientking_ultimate_5",
          "name": "Endless Onslaught",
          "type": "ultimate"
        }
      ]
    },
    "unlockedPassiveSkillIds": [
      "dwarf_ancientking_passive_1"
    ],
    "unlockedActiveSkillIds": [
      "dwarf_ancientking_active_2",
      "dwarf_ancientking_active_8",
      "dwarf_ancientking_active_7",
      "dwarf_ancientking_active_1"
    ],
    "unlockedUltimateSkillIds": [],
    "creatureSkillPools": true
  },
  {
    "id": "slime_glob",
    "name": "Bouncing Glob",
    "rank": "E",
    "role": "melee",
    "race": "slime",
    "raceSummonRequirement": "slime",
    "creationRankRequirement": "E",
    "baseXP": 39,
    "bp": 5,
    "ap": 5,
    "hp": 47,
    "damage": 7,
    "size": 0.1,
    "icon": "⚔️",
    "elementalAffinity": "water",
    "attackElement": "water",
    "description": "E-rank bouncing glob bound to the slime lineage.",
    "baseStats": {
      "hp": 47,
      "damage": 7,
      "defense": 7,
      "magic": 2,
      "speed": 47,
      "accuracy": 70,
      "evasion": 55,
      "size": 0.1,
      "physicalResistance": 0.18,
      "magicalResistance": 0.2,
      "crafting": 0.1
    },
    "skills": [],
    "skillList": [
      "Body Slam",
      "Elastic Leap"
    ],
    "playstyleTemplate": "rat",
    "physicalResistance": 0.18,
    "magicalResistance": 0.2,
    "crafting": 0.1,
    "skillPools": {
      "passive": [
        {
          "id": "slime_glob_passive_1",
          "name": "Water Affinity",
          "type": "passive"
        },
        {
          "id": "slime_glob_passive_2",
          "name": "Bouncing Glob Constitution",
          "type": "passive"
        },
        {
          "id": "slime_glob_passive_3",
          "name": "Battle Instinct",
          "type": "passive"
        },
        {
          "id": "slime_glob_passive_4",
          "name": "Keen Awareness",
          "type": "passive"
        },
        {
          "id": "slime_glob_passive_5",
          "name": "Relentless Resolve",
          "type": "passive"
        }
      ],
      "active": [
        {
          "id": "slime_glob_active_1",
          "name": "Body Slam",
          "type": "active"
        },
        {
          "id": "slime_glob_active_2",
          "name": "Elastic Leap",
          "type": "active"
        },
        {
          "id": "slime_glob_active_3",
          "name": "Rending Strike",
          "type": "active"
        },
        {
          "id": "slime_glob_active_4",
          "name": "Crushing Blow",
          "type": "active"
        },
        {
          "id": "slime_glob_active_5",
          "name": "Driving Assault",
          "type": "active"
        },
        {
          "id": "slime_glob_active_6",
          "name": "Sweeping Cleave",
          "type": "active"
        },
        {
          "id": "slime_glob_active_7",
          "name": "Relentless Rush",
          "type": "active"
        },
        {
          "id": "slime_glob_active_8",
          "name": "Guardbreaker",
          "type": "active"
        },
        {
          "id": "slime_glob_active_9",
          "name": "Savage Combo",
          "type": "active"
        },
        {
          "id": "slime_glob_active_10",
          "name": "Counterattack",
          "type": "active"
        }
      ],
      "ultimate": [
        {
          "id": "slime_glob_ultimate_1",
          "name": "Bouncing Glob: Worldsplitter",
          "type": "ultimate"
        },
        {
          "id": "slime_glob_ultimate_2",
          "name": "Apocalyptic Charge",
          "type": "ultimate"
        },
        {
          "id": "slime_glob_ultimate_3",
          "name": "Sovereign Execution",
          "type": "ultimate"
        },
        {
          "id": "slime_glob_ultimate_4",
          "name": "Cataclysmic Assault",
          "type": "ultimate"
        },
        {
          "id": "slime_glob_ultimate_5",
          "name": "Endless Onslaught",
          "type": "ultimate"
        }
      ]
    },
    "unlockedPassiveSkillIds": [
      "slime_glob_passive_4"
    ],
    "unlockedActiveSkillIds": [
      "slime_glob_active_10",
      "slime_glob_active_2",
      "slime_glob_active_4",
      "slime_glob_active_1"
    ],
    "unlockedUltimateSkillIds": [],
    "creatureSkillPools": true
  },
  {
    "id": "slime_acid",
    "name": "Acid Slime",
    "rank": "D",
    "role": "ranged",
    "race": "slime",
    "raceSummonRequirement": "slime",
    "creationRankRequirement": "D",
    "baseXP": 138,
    "bp": 20,
    "ap": 20,
    "hp": 42,
    "damage": 10,
    "size": 0.4,
    "icon": "🏹",
    "elementalAffinity": "water",
    "attackElement": "water",
    "description": "D-rank acid slime bound to the slime lineage.",
    "baseStats": {
      "hp": 42,
      "damage": 10,
      "defense": 4,
      "magic": 8,
      "speed": 54,
      "accuracy": 82,
      "evasion": 62,
      "size": 0.4,
      "physicalResistance": 0.18,
      "magicalResistance": 0.2,
      "crafting": 0.1
    },
    "skills": [],
    "skillList": [
      "Acid Spit",
      "Corrode"
    ],
    "playstyleTemplate": "bat",
    "physicalResistance": 0.18,
    "magicalResistance": 0.2,
    "crafting": 0.1,
    "skillPools": {
      "passive": [
        {
          "id": "slime_acid_passive_1",
          "name": "Water Affinity",
          "type": "passive"
        },
        {
          "id": "slime_acid_passive_2",
          "name": "Acid Slime Constitution",
          "type": "passive"
        },
        {
          "id": "slime_acid_passive_3",
          "name": "Battle Instinct",
          "type": "passive"
        },
        {
          "id": "slime_acid_passive_4",
          "name": "Keen Awareness",
          "type": "passive"
        },
        {
          "id": "slime_acid_passive_5",
          "name": "Relentless Resolve",
          "type": "passive"
        }
      ],
      "active": [
        {
          "id": "slime_acid_active_1",
          "name": "Acid Spit",
          "type": "active"
        },
        {
          "id": "slime_acid_active_2",
          "name": "Corrode",
          "type": "active"
        },
        {
          "id": "slime_acid_active_3",
          "name": "Piercing Shot",
          "type": "active"
        },
        {
          "id": "slime_acid_active_4",
          "name": "Rapid Volley",
          "type": "active"
        },
        {
          "id": "slime_acid_active_5",
          "name": "Marked Target",
          "type": "active"
        },
        {
          "id": "slime_acid_active_6",
          "name": "Suppressing Fire",
          "type": "active"
        },
        {
          "id": "slime_acid_active_7",
          "name": "Focused Aim",
          "type": "active"
        },
        {
          "id": "slime_acid_active_8",
          "name": "Elemental Bolt",
          "type": "active"
        },
        {
          "id": "slime_acid_active_9",
          "name": "Scattershot",
          "type": "active"
        },
        {
          "id": "slime_acid_active_10",
          "name": "Pinning Strike",
          "type": "active"
        }
      ],
      "ultimate": [
        {
          "id": "slime_acid_ultimate_1",
          "name": "Acid Slime: Starfall Barrage",
          "type": "ultimate"
        },
        {
          "id": "slime_acid_ultimate_2",
          "name": "Horizon Piercer",
          "type": "ultimate"
        },
        {
          "id": "slime_acid_ultimate_3",
          "name": "Tempest of Arrows",
          "type": "ultimate"
        },
        {
          "id": "slime_acid_ultimate_4",
          "name": "Annihilation Volley",
          "type": "ultimate"
        },
        {
          "id": "slime_acid_ultimate_5",
          "name": "Final Judgement",
          "type": "ultimate"
        }
      ]
    },
    "unlockedPassiveSkillIds": [
      "slime_acid_passive_4"
    ],
    "unlockedActiveSkillIds": [
      "slime_acid_active_8",
      "slime_acid_active_4",
      "slime_acid_active_5",
      "slime_acid_active_10"
    ],
    "unlockedUltimateSkillIds": [],
    "creatureSkillPools": true
  },
  {
    "id": "slime_mimic",
    "name": "Mimic Slime",
    "rank": "D",
    "role": "support",
    "race": "slime",
    "raceSummonRequirement": "slime",
    "creationRankRequirement": "D",
    "baseXP": 120,
    "bp": 60,
    "ap": 60,
    "hp": 48,
    "damage": 5,
    "size": 0.5,
    "icon": "✨",
    "elementalAffinity": "earth",
    "attackElement": "earth",
    "description": "D-rank mimic slime bound to the slime lineage.",
    "baseStats": {
      "hp": 48,
      "damage": 5,
      "defense": 7,
      "magic": 15,
      "speed": 38,
      "accuracy": 76,
      "evasion": 42,
      "size": 0.5,
      "physicalResistance": 0.18,
      "magicalResistance": 0.2,
      "crafting": 0.1
    },
    "skills": [],
    "skillList": [
      "Shape Shift",
      "Sticky Trap"
    ],
    "playstyleTemplate": "slime",
    "physicalResistance": 0.18,
    "magicalResistance": 0.2,
    "crafting": 0.1,
    "skillPools": {
      "passive": [
        {
          "id": "slime_mimic_passive_1",
          "name": "Earth Affinity",
          "type": "passive"
        },
        {
          "id": "slime_mimic_passive_2",
          "name": "Mimic Slime Constitution",
          "type": "passive"
        },
        {
          "id": "slime_mimic_passive_3",
          "name": "Battle Instinct",
          "type": "passive"
        },
        {
          "id": "slime_mimic_passive_4",
          "name": "Keen Awareness",
          "type": "passive"
        },
        {
          "id": "slime_mimic_passive_5",
          "name": "Relentless Resolve",
          "type": "passive"
        }
      ],
      "active": [
        {
          "id": "slime_mimic_active_1",
          "name": "Shape Shift",
          "type": "active"
        },
        {
          "id": "slime_mimic_active_2",
          "name": "Sticky Trap",
          "type": "active"
        },
        {
          "id": "slime_mimic_active_3",
          "name": "Mending Pulse",
          "type": "active"
        },
        {
          "id": "slime_mimic_active_4",
          "name": "Protective Ward",
          "type": "active"
        },
        {
          "id": "slime_mimic_active_5",
          "name": "Battle Hymn",
          "type": "active"
        },
        {
          "id": "slime_mimic_active_6",
          "name": "Cleansing Light",
          "type": "active"
        },
        {
          "id": "slime_mimic_active_7",
          "name": "Empower Ally",
          "type": "active"
        },
        {
          "id": "slime_mimic_active_8",
          "name": "Restorative Wave",
          "type": "active"
        },
        {
          "id": "slime_mimic_active_9",
          "name": "Spirit Link",
          "type": "active"
        },
        {
          "id": "slime_mimic_active_10",
          "name": "Sanctuary",
          "type": "active"
        }
      ],
      "ultimate": [
        {
          "id": "slime_mimic_ultimate_1",
          "name": "Mimic Slime: Miracle of the Ages",
          "type": "ultimate"
        },
        {
          "id": "slime_mimic_ultimate_2",
          "name": "Ascendant Benediction",
          "type": "ultimate"
        },
        {
          "id": "slime_mimic_ultimate_3",
          "name": "Celestial Renewal",
          "type": "ultimate"
        },
        {
          "id": "slime_mimic_ultimate_4",
          "name": "Grand Communion",
          "type": "ultimate"
        },
        {
          "id": "slime_mimic_ultimate_5",
          "name": "Worldward Sanctuary",
          "type": "ultimate"
        }
      ]
    },
    "unlockedPassiveSkillIds": [
      "slime_mimic_passive_3"
    ],
    "unlockedActiveSkillIds": [
      "slime_mimic_active_7",
      "slime_mimic_active_3",
      "slime_mimic_active_10",
      "slime_mimic_active_2"
    ],
    "unlockedUltimateSkillIds": [],
    "creatureSkillPools": true
  },
  {
    "id": "slime_iron",
    "name": "Iron Slime",
    "rank": "C",
    "role": "tank",
    "race": "slime",
    "raceSummonRequirement": "slime",
    "creationRankRequirement": "C",
    "baseXP": 357,
    "bp": 100,
    "ap": 100,
    "hp": 135,
    "damage": 11,
    "size": 1.6,
    "icon": "🛡️",
    "elementalAffinity": "earth",
    "attackElement": "earth",
    "description": "C-rank iron slime bound to the slime lineage.",
    "baseStats": {
      "hp": 135,
      "damage": 11,
      "defense": 29,
      "magic": 6,
      "speed": 30,
      "accuracy": 63,
      "evasion": 29,
      "size": 1.6,
      "physicalResistance": 0.18,
      "magicalResistance": 0.2,
      "crafting": 0.1
    },
    "skills": [],
    "skillList": [
      "Metal Shell",
      "Crushing Roll"
    ],
    "playstyleTemplate": "orc",
    "physicalResistance": 0.18,
    "magicalResistance": 0.2,
    "crafting": 0.1,
    "skillPools": {
      "passive": [
        {
          "id": "slime_iron_passive_1",
          "name": "Earth Affinity",
          "type": "passive"
        },
        {
          "id": "slime_iron_passive_2",
          "name": "Iron Slime Constitution",
          "type": "passive"
        },
        {
          "id": "slime_iron_passive_3",
          "name": "Battle Instinct",
          "type": "passive"
        },
        {
          "id": "slime_iron_passive_4",
          "name": "Keen Awareness",
          "type": "passive"
        },
        {
          "id": "slime_iron_passive_5",
          "name": "Relentless Resolve",
          "type": "passive"
        }
      ],
      "active": [
        {
          "id": "slime_iron_active_1",
          "name": "Metal Shell",
          "type": "active"
        },
        {
          "id": "slime_iron_active_2",
          "name": "Crushing Roll",
          "type": "active"
        },
        {
          "id": "slime_iron_active_3",
          "name": "Shield Bash",
          "type": "active"
        },
        {
          "id": "slime_iron_active_4",
          "name": "Iron Guard",
          "type": "active"
        },
        {
          "id": "slime_iron_active_5",
          "name": "Taunting Roar",
          "type": "active"
        },
        {
          "id": "slime_iron_active_6",
          "name": "Bulwark Stance",
          "type": "active"
        },
        {
          "id": "slime_iron_active_7",
          "name": "Counter Slam",
          "type": "active"
        },
        {
          "id": "slime_iron_active_8",
          "name": "Fortify",
          "type": "active"
        },
        {
          "id": "slime_iron_active_9",
          "name": "Intercept",
          "type": "active"
        },
        {
          "id": "slime_iron_active_10",
          "name": "Earthshaker",
          "type": "active"
        }
      ],
      "ultimate": [
        {
          "id": "slime_iron_ultimate_1",
          "name": "Iron Slime: Unbreakable Citadel",
          "type": "ultimate"
        },
        {
          "id": "slime_iron_ultimate_2",
          "name": "Mountain's Wrath",
          "type": "ultimate"
        },
        {
          "id": "slime_iron_ultimate_3",
          "name": "Eternal Aegis",
          "type": "ultimate"
        },
        {
          "id": "slime_iron_ultimate_4",
          "name": "Titan's Reprisal",
          "type": "ultimate"
        },
        {
          "id": "slime_iron_ultimate_5",
          "name": "Last Bastion",
          "type": "ultimate"
        }
      ]
    },
    "unlockedPassiveSkillIds": [
      "slime_iron_passive_3"
    ],
    "unlockedActiveSkillIds": [
      "slime_iron_active_3",
      "slime_iron_active_5",
      "slime_iron_active_7",
      "slime_iron_active_10"
    ],
    "unlockedUltimateSkillIds": [],
    "creatureSkillPools": true
  },
  {
    "id": "slime_frost",
    "name": "Frost Slime",
    "rank": "C",
    "role": "ranged",
    "race": "slime",
    "raceSummonRequirement": "slime",
    "creationRankRequirement": "C",
    "baseXP": 310,
    "bp": 120,
    "ap": 120,
    "hp": 64,
    "damage": 16,
    "size": 0.7,
    "icon": "🏹",
    "elementalAffinity": "water",
    "attackElement": "water",
    "description": "C-rank frost slime bound to the slime lineage.",
    "baseStats": {
      "hp": 64,
      "damage": 16,
      "defense": 7,
      "magic": 12,
      "speed": 56,
      "accuracy": 83,
      "evasion": 63,
      "size": 0.7,
      "physicalResistance": 0.18,
      "magicalResistance": 0.2,
      "crafting": 0.1
    },
    "skills": [],
    "skillList": [
      "Frost Glob",
      "Chill Field"
    ],
    "playstyleTemplate": "bat",
    "physicalResistance": 0.18,
    "magicalResistance": 0.2,
    "crafting": 0.1,
    "skillPools": {
      "passive": [
        {
          "id": "slime_frost_passive_1",
          "name": "Water Affinity",
          "type": "passive"
        },
        {
          "id": "slime_frost_passive_2",
          "name": "Frost Slime Constitution",
          "type": "passive"
        },
        {
          "id": "slime_frost_passive_3",
          "name": "Battle Instinct",
          "type": "passive"
        },
        {
          "id": "slime_frost_passive_4",
          "name": "Keen Awareness",
          "type": "passive"
        },
        {
          "id": "slime_frost_passive_5",
          "name": "Relentless Resolve",
          "type": "passive"
        }
      ],
      "active": [
        {
          "id": "slime_frost_active_1",
          "name": "Frost Glob",
          "type": "active"
        },
        {
          "id": "slime_frost_active_2",
          "name": "Chill Field",
          "type": "active"
        },
        {
          "id": "slime_frost_active_3",
          "name": "Piercing Shot",
          "type": "active"
        },
        {
          "id": "slime_frost_active_4",
          "name": "Rapid Volley",
          "type": "active"
        },
        {
          "id": "slime_frost_active_5",
          "name": "Marked Target",
          "type": "active"
        },
        {
          "id": "slime_frost_active_6",
          "name": "Suppressing Fire",
          "type": "active"
        },
        {
          "id": "slime_frost_active_7",
          "name": "Focused Aim",
          "type": "active"
        },
        {
          "id": "slime_frost_active_8",
          "name": "Elemental Bolt",
          "type": "active"
        },
        {
          "id": "slime_frost_active_9",
          "name": "Scattershot",
          "type": "active"
        },
        {
          "id": "slime_frost_active_10",
          "name": "Pinning Strike",
          "type": "active"
        }
      ],
      "ultimate": [
        {
          "id": "slime_frost_ultimate_1",
          "name": "Frost Slime: Starfall Barrage",
          "type": "ultimate"
        },
        {
          "id": "slime_frost_ultimate_2",
          "name": "Horizon Piercer",
          "type": "ultimate"
        },
        {
          "id": "slime_frost_ultimate_3",
          "name": "Tempest of Arrows",
          "type": "ultimate"
        },
        {
          "id": "slime_frost_ultimate_4",
          "name": "Annihilation Volley",
          "type": "ultimate"
        },
        {
          "id": "slime_frost_ultimate_5",
          "name": "Final Judgement",
          "type": "ultimate"
        }
      ]
    },
    "unlockedPassiveSkillIds": [
      "slime_frost_passive_2"
    ],
    "unlockedActiveSkillIds": [
      "slime_frost_active_10",
      "slime_frost_active_8",
      "slime_frost_active_5",
      "slime_frost_active_4"
    ],
    "unlockedUltimateSkillIds": [],
    "creatureSkillPools": true
  },
  {
    "id": "slime_healer",
    "name": "Bloom Slime",
    "rank": "C",
    "role": "support",
    "race": "slime",
    "raceSummonRequirement": "slime",
    "creationRankRequirement": "C",
    "baseXP": 318,
    "bp": 160,
    "ap": 160,
    "hp": 73,
    "damage": 7,
    "size": 0.7,
    "icon": "✨",
    "elementalAffinity": "water",
    "attackElement": "water",
    "description": "C-rank bloom slime bound to the slime lineage.",
    "baseStats": {
      "hp": 73,
      "damage": 7,
      "defense": 10,
      "magic": 22,
      "speed": 39,
      "accuracy": 77,
      "evasion": 43,
      "size": 0.7,
      "physicalResistance": 0.18,
      "magicalResistance": 0.2,
      "crafting": 0.1
    },
    "skills": [],
    "skillList": [
      "Healing Gel",
      "Regrowth"
    ],
    "playstyleTemplate": "slime",
    "physicalResistance": 0.18,
    "magicalResistance": 0.2,
    "crafting": 0.1,
    "skillPools": {
      "passive": [
        {
          "id": "slime_healer_passive_1",
          "name": "Water Affinity",
          "type": "passive"
        },
        {
          "id": "slime_healer_passive_2",
          "name": "Bloom Slime Constitution",
          "type": "passive"
        },
        {
          "id": "slime_healer_passive_3",
          "name": "Battle Instinct",
          "type": "passive"
        },
        {
          "id": "slime_healer_passive_4",
          "name": "Keen Awareness",
          "type": "passive"
        },
        {
          "id": "slime_healer_passive_5",
          "name": "Relentless Resolve",
          "type": "passive"
        }
      ],
      "active": [
        {
          "id": "slime_healer_active_1",
          "name": "Healing Gel",
          "type": "active"
        },
        {
          "id": "slime_healer_active_2",
          "name": "Regrowth",
          "type": "active"
        },
        {
          "id": "slime_healer_active_3",
          "name": "Mending Pulse",
          "type": "active"
        },
        {
          "id": "slime_healer_active_4",
          "name": "Protective Ward",
          "type": "active"
        },
        {
          "id": "slime_healer_active_5",
          "name": "Battle Hymn",
          "type": "active"
        },
        {
          "id": "slime_healer_active_6",
          "name": "Cleansing Light",
          "type": "active"
        },
        {
          "id": "slime_healer_active_7",
          "name": "Empower Ally",
          "type": "active"
        },
        {
          "id": "slime_healer_active_8",
          "name": "Restorative Wave",
          "type": "active"
        },
        {
          "id": "slime_healer_active_9",
          "name": "Spirit Link",
          "type": "active"
        },
        {
          "id": "slime_healer_active_10",
          "name": "Sanctuary",
          "type": "active"
        }
      ],
      "ultimate": [
        {
          "id": "slime_healer_ultimate_1",
          "name": "Bloom Slime: Miracle of the Ages",
          "type": "ultimate"
        },
        {
          "id": "slime_healer_ultimate_2",
          "name": "Ascendant Benediction",
          "type": "ultimate"
        },
        {
          "id": "slime_healer_ultimate_3",
          "name": "Celestial Renewal",
          "type": "ultimate"
        },
        {
          "id": "slime_healer_ultimate_4",
          "name": "Grand Communion",
          "type": "ultimate"
        },
        {
          "id": "slime_healer_ultimate_5",
          "name": "Worldward Sanctuary",
          "type": "ultimate"
        }
      ]
    },
    "unlockedPassiveSkillIds": [
      "slime_healer_passive_1"
    ],
    "unlockedActiveSkillIds": [
      "slime_healer_active_3",
      "slime_healer_active_10",
      "slime_healer_active_8",
      "slime_healer_active_5"
    ],
    "unlockedUltimateSkillIds": [],
    "creatureSkillPools": true
  },
  {
    "id": "slime_prism",
    "name": "Prism Slime",
    "rank": "B",
    "role": "ranged",
    "race": "slime",
    "raceSummonRequirement": "slime",
    "creationRankRequirement": "B",
    "baseXP": 681,
    "bp": 240,
    "ap": 240,
    "hp": 91,
    "damage": 23,
    "size": 1.5,
    "icon": "🏹",
    "elementalAffinity": "light",
    "attackElement": "light",
    "description": "B-rank prism slime bound to the slime lineage.",
    "baseStats": {
      "hp": 91,
      "damage": 23,
      "defense": 10,
      "magic": 17,
      "speed": 57,
      "accuracy": 84,
      "evasion": 64,
      "size": 1.5,
      "physicalResistance": 0.18,
      "magicalResistance": 0.2,
      "crafting": 0.1
    },
    "skills": [],
    "skillList": [
      "Prismatic Ray",
      "Refraction"
    ],
    "playstyleTemplate": "bat",
    "physicalResistance": 0.18,
    "magicalResistance": 0.2,
    "crafting": 0.1,
    "skillPools": {
      "passive": [
        {
          "id": "slime_prism_passive_1",
          "name": "Light Affinity",
          "type": "passive"
        },
        {
          "id": "slime_prism_passive_2",
          "name": "Prism Slime Constitution",
          "type": "passive"
        },
        {
          "id": "slime_prism_passive_3",
          "name": "Battle Instinct",
          "type": "passive"
        },
        {
          "id": "slime_prism_passive_4",
          "name": "Keen Awareness",
          "type": "passive"
        },
        {
          "id": "slime_prism_passive_5",
          "name": "Relentless Resolve",
          "type": "passive"
        }
      ],
      "active": [
        {
          "id": "slime_prism_active_1",
          "name": "Prismatic Ray",
          "type": "active"
        },
        {
          "id": "slime_prism_active_2",
          "name": "Refraction",
          "type": "active"
        },
        {
          "id": "slime_prism_active_3",
          "name": "Piercing Shot",
          "type": "active"
        },
        {
          "id": "slime_prism_active_4",
          "name": "Rapid Volley",
          "type": "active"
        },
        {
          "id": "slime_prism_active_5",
          "name": "Marked Target",
          "type": "active"
        },
        {
          "id": "slime_prism_active_6",
          "name": "Suppressing Fire",
          "type": "active"
        },
        {
          "id": "slime_prism_active_7",
          "name": "Focused Aim",
          "type": "active"
        },
        {
          "id": "slime_prism_active_8",
          "name": "Elemental Bolt",
          "type": "active"
        },
        {
          "id": "slime_prism_active_9",
          "name": "Scattershot",
          "type": "active"
        },
        {
          "id": "slime_prism_active_10",
          "name": "Pinning Strike",
          "type": "active"
        }
      ],
      "ultimate": [
        {
          "id": "slime_prism_ultimate_1",
          "name": "Prism Slime: Starfall Barrage",
          "type": "ultimate"
        },
        {
          "id": "slime_prism_ultimate_2",
          "name": "Horizon Piercer",
          "type": "ultimate"
        },
        {
          "id": "slime_prism_ultimate_3",
          "name": "Tempest of Arrows",
          "type": "ultimate"
        },
        {
          "id": "slime_prism_ultimate_4",
          "name": "Annihilation Volley",
          "type": "ultimate"
        },
        {
          "id": "slime_prism_ultimate_5",
          "name": "Final Judgement",
          "type": "ultimate"
        }
      ]
    },
    "unlockedPassiveSkillIds": [
      "slime_prism_passive_2"
    ],
    "unlockedActiveSkillIds": [
      "slime_prism_active_6",
      "slime_prism_active_2",
      "slime_prism_active_8",
      "slime_prism_active_4"
    ],
    "unlockedUltimateSkillIds": [],
    "creatureSkillPools": true
  },
  {
    "id": "slime_void",
    "name": "Void Slime",
    "rank": "B",
    "role": "support",
    "race": "slime",
    "raceSummonRequirement": "slime",
    "creationRankRequirement": "B",
    "baseXP": 650,
    "bp": 280,
    "ap": 280,
    "hp": 105,
    "damage": 10,
    "size": 2.4,
    "icon": "✨",
    "elementalAffinity": "dark",
    "attackElement": "dark",
    "description": "B-rank void slime bound to the slime lineage.",
    "baseStats": {
      "hp": 105,
      "damage": 10,
      "defense": 15,
      "magic": 32,
      "speed": 41,
      "accuracy": 78,
      "evasion": 44,
      "size": 2.4,
      "physicalResistance": 0.18,
      "magicalResistance": 0.2,
      "crafting": 0.1
    },
    "skills": [],
    "skillList": [
      "Null Pulse",
      "Devour Magic"
    ],
    "playstyleTemplate": "slime",
    "physicalResistance": 0.18,
    "magicalResistance": 0.2,
    "crafting": 0.1,
    "skillPools": {
      "passive": [
        {
          "id": "slime_void_passive_1",
          "name": "Dark Affinity",
          "type": "passive"
        },
        {
          "id": "slime_void_passive_2",
          "name": "Void Slime Constitution",
          "type": "passive"
        },
        {
          "id": "slime_void_passive_3",
          "name": "Battle Instinct",
          "type": "passive"
        },
        {
          "id": "slime_void_passive_4",
          "name": "Keen Awareness",
          "type": "passive"
        },
        {
          "id": "slime_void_passive_5",
          "name": "Relentless Resolve",
          "type": "passive"
        }
      ],
      "active": [
        {
          "id": "slime_void_active_1",
          "name": "Null Pulse",
          "type": "active"
        },
        {
          "id": "slime_void_active_2",
          "name": "Devour Magic",
          "type": "active"
        },
        {
          "id": "slime_void_active_3",
          "name": "Mending Pulse",
          "type": "active"
        },
        {
          "id": "slime_void_active_4",
          "name": "Protective Ward",
          "type": "active"
        },
        {
          "id": "slime_void_active_5",
          "name": "Battle Hymn",
          "type": "active"
        },
        {
          "id": "slime_void_active_6",
          "name": "Cleansing Light",
          "type": "active"
        },
        {
          "id": "slime_void_active_7",
          "name": "Empower Ally",
          "type": "active"
        },
        {
          "id": "slime_void_active_8",
          "name": "Restorative Wave",
          "type": "active"
        },
        {
          "id": "slime_void_active_9",
          "name": "Spirit Link",
          "type": "active"
        },
        {
          "id": "slime_void_active_10",
          "name": "Sanctuary",
          "type": "active"
        }
      ],
      "ultimate": [
        {
          "id": "slime_void_ultimate_1",
          "name": "Void Slime: Miracle of the Ages",
          "type": "ultimate"
        },
        {
          "id": "slime_void_ultimate_2",
          "name": "Ascendant Benediction",
          "type": "ultimate"
        },
        {
          "id": "slime_void_ultimate_3",
          "name": "Celestial Renewal",
          "type": "ultimate"
        },
        {
          "id": "slime_void_ultimate_4",
          "name": "Grand Communion",
          "type": "ultimate"
        },
        {
          "id": "slime_void_ultimate_5",
          "name": "Worldward Sanctuary",
          "type": "ultimate"
        }
      ]
    },
    "unlockedPassiveSkillIds": [
      "slime_void_passive_5"
    ],
    "unlockedActiveSkillIds": [
      "slime_void_active_9",
      "slime_void_active_5",
      "slime_void_active_3",
      "slime_void_active_8"
    ],
    "unlockedUltimateSkillIds": [],
    "creatureSkillPools": true
  },
  {
    "id": "slime_colossus",
    "name": "Slime Colossus",
    "rank": "A",
    "role": "tank",
    "race": "slime",
    "raceSummonRequirement": "slime",
    "creationRankRequirement": "A",
    "baseXP": 1330,
    "bp": 400,
    "ap": 400,
    "hp": 288,
    "damage": 23,
    "size": 6,
    "icon": "🛡️",
    "elementalAffinity": "earth",
    "attackElement": "earth",
    "description": "A-rank slime colossus bound to the slime lineage.",
    "baseStats": {
      "hp": 288,
      "damage": 23,
      "defense": 60,
      "magic": 11,
      "speed": 34,
      "accuracy": 66,
      "evasion": 32,
      "size": 6,
      "physicalResistance": 0.18,
      "magicalResistance": 0.2,
      "crafting": 0.1
    },
    "skills": [],
    "skillList": [
      "Massive Quake",
      "Adaptive Armor"
    ],
    "playstyleTemplate": "orc",
    "physicalResistance": 0.18,
    "magicalResistance": 0.2,
    "crafting": 0.1,
    "skillPools": {
      "passive": [
        {
          "id": "slime_colossus_passive_1",
          "name": "Earth Affinity",
          "type": "passive"
        },
        {
          "id": "slime_colossus_passive_2",
          "name": "Slime Colossus Constitution",
          "type": "passive"
        },
        {
          "id": "slime_colossus_passive_3",
          "name": "Battle Instinct",
          "type": "passive"
        },
        {
          "id": "slime_colossus_passive_4",
          "name": "Keen Awareness",
          "type": "passive"
        },
        {
          "id": "slime_colossus_passive_5",
          "name": "Relentless Resolve",
          "type": "passive"
        }
      ],
      "active": [
        {
          "id": "slime_colossus_active_1",
          "name": "Massive Quake",
          "type": "active"
        },
        {
          "id": "slime_colossus_active_2",
          "name": "Adaptive Armor",
          "type": "active"
        },
        {
          "id": "slime_colossus_active_3",
          "name": "Shield Bash",
          "type": "active"
        },
        {
          "id": "slime_colossus_active_4",
          "name": "Iron Guard",
          "type": "active"
        },
        {
          "id": "slime_colossus_active_5",
          "name": "Taunting Roar",
          "type": "active"
        },
        {
          "id": "slime_colossus_active_6",
          "name": "Bulwark Stance",
          "type": "active"
        },
        {
          "id": "slime_colossus_active_7",
          "name": "Counter Slam",
          "type": "active"
        },
        {
          "id": "slime_colossus_active_8",
          "name": "Fortify",
          "type": "active"
        },
        {
          "id": "slime_colossus_active_9",
          "name": "Intercept",
          "type": "active"
        },
        {
          "id": "slime_colossus_active_10",
          "name": "Earthshaker",
          "type": "active"
        }
      ],
      "ultimate": [
        {
          "id": "slime_colossus_ultimate_1",
          "name": "Slime Colossus: Unbreakable Citadel",
          "type": "ultimate"
        },
        {
          "id": "slime_colossus_ultimate_2",
          "name": "Mountain's Wrath",
          "type": "ultimate"
        },
        {
          "id": "slime_colossus_ultimate_3",
          "name": "Eternal Aegis",
          "type": "ultimate"
        },
        {
          "id": "slime_colossus_ultimate_4",
          "name": "Titan's Reprisal",
          "type": "ultimate"
        },
        {
          "id": "slime_colossus_ultimate_5",
          "name": "Last Bastion",
          "type": "ultimate"
        }
      ]
    },
    "unlockedPassiveSkillIds": [
      "slime_colossus_passive_2"
    ],
    "unlockedActiveSkillIds": [
      "slime_colossus_active_9",
      "slime_colossus_active_1",
      "slime_colossus_active_6",
      "slime_colossus_active_7"
    ],
    "unlockedUltimateSkillIds": [],
    "creatureSkillPools": true
  },
  {
    "id": "slime_queen",
    "name": "Slime Queen",
    "rank": "A",
    "role": "support",
    "race": "slime",
    "raceSummonRequirement": "slime",
    "creationRankRequirement": "A",
    "baseXP": 1213,
    "bp": 480,
    "ap": 480,
    "hp": 153,
    "damage": 15,
    "size": 2.2,
    "icon": "✨",
    "elementalAffinity": "water",
    "attackElement": "water",
    "description": "A-rank slime queen bound to the slime lineage.",
    "baseStats": {
      "hp": 153,
      "damage": 15,
      "defense": 21,
      "magic": 47,
      "speed": 43,
      "accuracy": 80,
      "evasion": 46,
      "size": 2.2,
      "physicalResistance": 0.18,
      "magicalResistance": 0.2,
      "crafting": 0.1
    },
    "skills": [],
    "skillList": [
      "Royal Jelly",
      "Mass Split"
    ],
    "playstyleTemplate": "slime",
    "physicalResistance": 0.18,
    "magicalResistance": 0.2,
    "crafting": 0.1,
    "skillPools": {
      "passive": [
        {
          "id": "slime_queen_passive_1",
          "name": "Water Affinity",
          "type": "passive"
        },
        {
          "id": "slime_queen_passive_2",
          "name": "Slime Queen Constitution",
          "type": "passive"
        },
        {
          "id": "slime_queen_passive_3",
          "name": "Battle Instinct",
          "type": "passive"
        },
        {
          "id": "slime_queen_passive_4",
          "name": "Keen Awareness",
          "type": "passive"
        },
        {
          "id": "slime_queen_passive_5",
          "name": "Relentless Resolve",
          "type": "passive"
        }
      ],
      "active": [
        {
          "id": "slime_queen_active_1",
          "name": "Royal Jelly",
          "type": "active"
        },
        {
          "id": "slime_queen_active_2",
          "name": "Mass Split",
          "type": "active"
        },
        {
          "id": "slime_queen_active_3",
          "name": "Mending Pulse",
          "type": "active"
        },
        {
          "id": "slime_queen_active_4",
          "name": "Protective Ward",
          "type": "active"
        },
        {
          "id": "slime_queen_active_5",
          "name": "Battle Hymn",
          "type": "active"
        },
        {
          "id": "slime_queen_active_6",
          "name": "Cleansing Light",
          "type": "active"
        },
        {
          "id": "slime_queen_active_7",
          "name": "Empower Ally",
          "type": "active"
        },
        {
          "id": "slime_queen_active_8",
          "name": "Restorative Wave",
          "type": "active"
        },
        {
          "id": "slime_queen_active_9",
          "name": "Spirit Link",
          "type": "active"
        },
        {
          "id": "slime_queen_active_10",
          "name": "Sanctuary",
          "type": "active"
        }
      ],
      "ultimate": [
        {
          "id": "slime_queen_ultimate_1",
          "name": "Slime Queen: Miracle of the Ages",
          "type": "ultimate"
        },
        {
          "id": "slime_queen_ultimate_2",
          "name": "Ascendant Benediction",
          "type": "ultimate"
        },
        {
          "id": "slime_queen_ultimate_3",
          "name": "Celestial Renewal",
          "type": "ultimate"
        },
        {
          "id": "slime_queen_ultimate_4",
          "name": "Grand Communion",
          "type": "ultimate"
        },
        {
          "id": "slime_queen_ultimate_5",
          "name": "Worldward Sanctuary",
          "type": "ultimate"
        }
      ]
    },
    "unlockedPassiveSkillIds": [
      "slime_queen_passive_4"
    ],
    "unlockedActiveSkillIds": [
      "slime_queen_active_1",
      "slime_queen_active_7",
      "slime_queen_active_10",
      "slime_queen_active_8"
    ],
    "unlockedUltimateSkillIds": [],
    "creatureSkillPools": true
  },
  {
    "id": "slime_primordial",
    "name": "Primordial Ooze",
    "rank": "S",
    "role": "tank",
    "race": "slime",
    "raceSummonRequirement": "slime",
    "creationRankRequirement": "S",
    "baseXP": 2224,
    "bp": 700,
    "ap": 700,
    "hp": 405,
    "damage": 32,
    "size": 9,
    "icon": "🛡️",
    "elementalAffinity": "water",
    "attackElement": "water",
    "description": "S-rank primordial ooze bound to the slime lineage.",
    "baseStats": {
      "hp": 405,
      "damage": 32,
      "defense": 86,
      "magic": 16,
      "speed": 37,
      "accuracy": 69,
      "evasion": 35,
      "size": 9,
      "physicalResistance": 0.18,
      "magicalResistance": 0.2,
      "crafting": 0.1
    },
    "skills": [],
    "skillList": [
      "Primeval Surge",
      "Endless Assimilation"
    ],
    "playstyleTemplate": "orc",
    "physicalResistance": 0.18,
    "magicalResistance": 0.2,
    "crafting": 0.1,
    "skillPools": {
      "passive": [
        {
          "id": "slime_primordial_passive_1",
          "name": "Water Affinity",
          "type": "passive"
        },
        {
          "id": "slime_primordial_passive_2",
          "name": "Primordial Ooze Constitution",
          "type": "passive"
        },
        {
          "id": "slime_primordial_passive_3",
          "name": "Battle Instinct",
          "type": "passive"
        },
        {
          "id": "slime_primordial_passive_4",
          "name": "Keen Awareness",
          "type": "passive"
        },
        {
          "id": "slime_primordial_passive_5",
          "name": "Relentless Resolve",
          "type": "passive"
        }
      ],
      "active": [
        {
          "id": "slime_primordial_active_1",
          "name": "Primeval Surge",
          "type": "active"
        },
        {
          "id": "slime_primordial_active_2",
          "name": "Endless Assimilation",
          "type": "active"
        },
        {
          "id": "slime_primordial_active_3",
          "name": "Shield Bash",
          "type": "active"
        },
        {
          "id": "slime_primordial_active_4",
          "name": "Iron Guard",
          "type": "active"
        },
        {
          "id": "slime_primordial_active_5",
          "name": "Taunting Roar",
          "type": "active"
        },
        {
          "id": "slime_primordial_active_6",
          "name": "Bulwark Stance",
          "type": "active"
        },
        {
          "id": "slime_primordial_active_7",
          "name": "Counter Slam",
          "type": "active"
        },
        {
          "id": "slime_primordial_active_8",
          "name": "Fortify",
          "type": "active"
        },
        {
          "id": "slime_primordial_active_9",
          "name": "Intercept",
          "type": "active"
        },
        {
          "id": "slime_primordial_active_10",
          "name": "Earthshaker",
          "type": "active"
        }
      ],
      "ultimate": [
        {
          "id": "slime_primordial_ultimate_1",
          "name": "Primordial Ooze: Unbreakable Citadel",
          "type": "ultimate"
        },
        {
          "id": "slime_primordial_ultimate_2",
          "name": "Mountain's Wrath",
          "type": "ultimate"
        },
        {
          "id": "slime_primordial_ultimate_3",
          "name": "Eternal Aegis",
          "type": "ultimate"
        },
        {
          "id": "slime_primordial_ultimate_4",
          "name": "Titan's Reprisal",
          "type": "ultimate"
        },
        {
          "id": "slime_primordial_ultimate_5",
          "name": "Last Bastion",
          "type": "ultimate"
        }
      ]
    },
    "unlockedPassiveSkillIds": [
      "slime_primordial_passive_4"
    ],
    "unlockedActiveSkillIds": [
      "slime_primordial_active_9",
      "slime_primordial_active_3",
      "slime_primordial_active_2",
      "slime_primordial_active_8"
    ],
    "unlockedUltimateSkillIds": [],
    "creatureSkillPools": true
  },
  {
    "id": "slime_worldeater",
    "name": "Worldeater Slime",
    "rank": "S",
    "role": "melee",
    "race": "slime",
    "raceSummonRequirement": "slime",
    "creationRankRequirement": "S",
    "baseXP": 2541,
    "bp": 850,
    "ap": 850,
    "hp": 265,
    "damage": 39,
    "size": 10,
    "icon": "⚔️",
    "elementalAffinity": "dark",
    "attackElement": "dark",
    "description": "S-rank worldeater slime bound to the slime lineage.",
    "baseStats": {
      "hp": 265,
      "damage": 39,
      "defense": 40,
      "magic": 10,
      "speed": 57,
      "accuracy": 77,
      "evasion": 62,
      "size": 10,
      "physicalResistance": 0.18,
      "magicalResistance": 0.2,
      "crafting": 0.1
    },
    "skills": [],
    "skillList": [
      "Consume Terrain",
      "Devouring Tide"
    ],
    "playstyleTemplate": "rat",
    "physicalResistance": 0.18,
    "magicalResistance": 0.2,
    "crafting": 0.1,
    "skillPools": {
      "passive": [
        {
          "id": "slime_worldeater_passive_1",
          "name": "Dark Affinity",
          "type": "passive"
        },
        {
          "id": "slime_worldeater_passive_2",
          "name": "Worldeater Slime Constitution",
          "type": "passive"
        },
        {
          "id": "slime_worldeater_passive_3",
          "name": "Battle Instinct",
          "type": "passive"
        },
        {
          "id": "slime_worldeater_passive_4",
          "name": "Keen Awareness",
          "type": "passive"
        },
        {
          "id": "slime_worldeater_passive_5",
          "name": "Relentless Resolve",
          "type": "passive"
        }
      ],
      "active": [
        {
          "id": "slime_worldeater_active_1",
          "name": "Consume Terrain",
          "type": "active"
        },
        {
          "id": "slime_worldeater_active_2",
          "name": "Devouring Tide",
          "type": "active"
        },
        {
          "id": "slime_worldeater_active_3",
          "name": "Rending Strike",
          "type": "active"
        },
        {
          "id": "slime_worldeater_active_4",
          "name": "Crushing Blow",
          "type": "active"
        },
        {
          "id": "slime_worldeater_active_5",
          "name": "Driving Assault",
          "type": "active"
        },
        {
          "id": "slime_worldeater_active_6",
          "name": "Sweeping Cleave",
          "type": "active"
        },
        {
          "id": "slime_worldeater_active_7",
          "name": "Relentless Rush",
          "type": "active"
        },
        {
          "id": "slime_worldeater_active_8",
          "name": "Guardbreaker",
          "type": "active"
        },
        {
          "id": "slime_worldeater_active_9",
          "name": "Savage Combo",
          "type": "active"
        },
        {
          "id": "slime_worldeater_active_10",
          "name": "Counterattack",
          "type": "active"
        }
      ],
      "ultimate": [
        {
          "id": "slime_worldeater_ultimate_1",
          "name": "Worldeater Slime: Worldsplitter",
          "type": "ultimate"
        },
        {
          "id": "slime_worldeater_ultimate_2",
          "name": "Apocalyptic Charge",
          "type": "ultimate"
        },
        {
          "id": "slime_worldeater_ultimate_3",
          "name": "Sovereign Execution",
          "type": "ultimate"
        },
        {
          "id": "slime_worldeater_ultimate_4",
          "name": "Cataclysmic Assault",
          "type": "ultimate"
        },
        {
          "id": "slime_worldeater_ultimate_5",
          "name": "Endless Onslaught",
          "type": "ultimate"
        }
      ]
    },
    "unlockedPassiveSkillIds": [
      "slime_worldeater_passive_3"
    ],
    "unlockedActiveSkillIds": [
      "slime_worldeater_active_1",
      "slime_worldeater_active_3",
      "slime_worldeater_active_2",
      "slime_worldeater_active_7"
    ],
    "unlockedUltimateSkillIds": [],
    "creatureSkillPools": true
  },
  {
    "id": "beast_hawk",
    "name": "Hunting Hawk",
    "rank": "E",
    "role": "ranged",
    "race": "beast",
    "raceSummonRequirement": "beast",
    "creationRankRequirement": "E",
    "baseXP": 61,
    "bp": 5,
    "ap": 5,
    "hp": 23,
    "damage": 13,
    "size": 3.9,
    "icon": "🏹",
    "elementalAffinity": "air",
    "attackElement": "air",
    "description": "E-rank hunting hawk bound to the beast lineage.",
    "baseStats": {
      "hp": 23,
      "damage": 13,
      "defense": 3,
      "magic": 4,
      "speed": 90,
      "accuracy": 82,
      "evasion": 62,
      "size": 3.9,
      "physicalResistance": 0.12,
      "magicalResistance": 0.07,
      "crafting": 0.1
    },
    "skills": [],
    "skillList": [
      "Dive",
      "Keen Sight"
    ],
    "playstyleTemplate": "bat",
    "physicalResistance": 0.12,
    "magicalResistance": 0.07,
    "crafting": 0.1,
    "skillPools": {
      "passive": [
        {
          "id": "beast_hawk_passive_1",
          "name": "Air Affinity",
          "type": "passive"
        },
        {
          "id": "beast_hawk_passive_2",
          "name": "Hunting Hawk Constitution",
          "type": "passive"
        },
        {
          "id": "beast_hawk_passive_3",
          "name": "Battle Instinct",
          "type": "passive"
        },
        {
          "id": "beast_hawk_passive_4",
          "name": "Keen Awareness",
          "type": "passive"
        },
        {
          "id": "beast_hawk_passive_5",
          "name": "Relentless Resolve",
          "type": "passive"
        }
      ],
      "active": [
        {
          "id": "beast_hawk_active_1",
          "name": "Dive",
          "type": "active"
        },
        {
          "id": "beast_hawk_active_2",
          "name": "Keen Sight",
          "type": "active"
        },
        {
          "id": "beast_hawk_active_3",
          "name": "Piercing Shot",
          "type": "active"
        },
        {
          "id": "beast_hawk_active_4",
          "name": "Rapid Volley",
          "type": "active"
        },
        {
          "id": "beast_hawk_active_5",
          "name": "Marked Target",
          "type": "active"
        },
        {
          "id": "beast_hawk_active_6",
          "name": "Suppressing Fire",
          "type": "active"
        },
        {
          "id": "beast_hawk_active_7",
          "name": "Focused Aim",
          "type": "active"
        },
        {
          "id": "beast_hawk_active_8",
          "name": "Elemental Bolt",
          "type": "active"
        },
        {
          "id": "beast_hawk_active_9",
          "name": "Scattershot",
          "type": "active"
        },
        {
          "id": "beast_hawk_active_10",
          "name": "Pinning Strike",
          "type": "active"
        }
      ],
      "ultimate": [
        {
          "id": "beast_hawk_ultimate_1",
          "name": "Hunting Hawk: Starfall Barrage",
          "type": "ultimate"
        },
        {
          "id": "beast_hawk_ultimate_2",
          "name": "Horizon Piercer",
          "type": "ultimate"
        },
        {
          "id": "beast_hawk_ultimate_3",
          "name": "Tempest of Arrows",
          "type": "ultimate"
        },
        {
          "id": "beast_hawk_ultimate_4",
          "name": "Annihilation Volley",
          "type": "ultimate"
        },
        {
          "id": "beast_hawk_ultimate_5",
          "name": "Final Judgement",
          "type": "ultimate"
        }
      ]
    },
    "unlockedPassiveSkillIds": [
      "beast_hawk_passive_4"
    ],
    "unlockedActiveSkillIds": [
      "beast_hawk_active_1",
      "beast_hawk_active_5",
      "beast_hawk_active_6",
      "beast_hawk_active_9"
    ],
    "unlockedUltimateSkillIds": [],
    "creatureSkillPools": true
  },
  {
    "id": "beast_direwolf",
    "name": "Direwolf",
    "rank": "D",
    "role": "melee",
    "race": "beast",
    "raceSummonRequirement": "beast",
    "creationRankRequirement": "D",
    "baseXP": 164,
    "bp": 20,
    "ap": 20,
    "hp": 40,
    "damage": 14,
    "size": 1.6,
    "icon": "⚔️",
    "elementalAffinity": "earth",
    "attackElement": "earth",
    "description": "D-rank direwolf bound to the beast lineage.",
    "baseStats": {
      "hp": 40,
      "damage": 14,
      "defense": 7,
      "magic": 1,
      "speed": 80,
      "accuracy": 70,
      "evasion": 55,
      "size": 1.6,
      "physicalResistance": 0.12,
      "magicalResistance": 0.07,
      "crafting": 0.1
    },
    "skills": [],
    "skillList": [
      "Rending Bite",
      "Pack Hunt"
    ],
    "playstyleTemplate": "rat",
    "physicalResistance": 0.12,
    "magicalResistance": 0.07,
    "crafting": 0.1,
    "skillPools": {
      "passive": [
        {
          "id": "beast_direwolf_passive_1",
          "name": "Earth Affinity",
          "type": "passive"
        },
        {
          "id": "beast_direwolf_passive_2",
          "name": "Direwolf Constitution",
          "type": "passive"
        },
        {
          "id": "beast_direwolf_passive_3",
          "name": "Battle Instinct",
          "type": "passive"
        },
        {
          "id": "beast_direwolf_passive_4",
          "name": "Keen Awareness",
          "type": "passive"
        },
        {
          "id": "beast_direwolf_passive_5",
          "name": "Relentless Resolve",
          "type": "passive"
        }
      ],
      "active": [
        {
          "id": "beast_direwolf_active_1",
          "name": "Rending Bite",
          "type": "active"
        },
        {
          "id": "beast_direwolf_active_2",
          "name": "Pack Hunt",
          "type": "active"
        },
        {
          "id": "beast_direwolf_active_3",
          "name": "Rending Strike",
          "type": "active"
        },
        {
          "id": "beast_direwolf_active_4",
          "name": "Crushing Blow",
          "type": "active"
        },
        {
          "id": "beast_direwolf_active_5",
          "name": "Driving Assault",
          "type": "active"
        },
        {
          "id": "beast_direwolf_active_6",
          "name": "Sweeping Cleave",
          "type": "active"
        },
        {
          "id": "beast_direwolf_active_7",
          "name": "Relentless Rush",
          "type": "active"
        },
        {
          "id": "beast_direwolf_active_8",
          "name": "Guardbreaker",
          "type": "active"
        },
        {
          "id": "beast_direwolf_active_9",
          "name": "Savage Combo",
          "type": "active"
        },
        {
          "id": "beast_direwolf_active_10",
          "name": "Counterattack",
          "type": "active"
        }
      ],
      "ultimate": [
        {
          "id": "beast_direwolf_ultimate_1",
          "name": "Direwolf: Worldsplitter",
          "type": "ultimate"
        },
        {
          "id": "beast_direwolf_ultimate_2",
          "name": "Apocalyptic Charge",
          "type": "ultimate"
        },
        {
          "id": "beast_direwolf_ultimate_3",
          "name": "Sovereign Execution",
          "type": "ultimate"
        },
        {
          "id": "beast_direwolf_ultimate_4",
          "name": "Cataclysmic Assault",
          "type": "ultimate"
        },
        {
          "id": "beast_direwolf_ultimate_5",
          "name": "Endless Onslaught",
          "type": "ultimate"
        }
      ]
    },
    "unlockedPassiveSkillIds": [
      "beast_direwolf_passive_2"
    ],
    "unlockedActiveSkillIds": [
      "beast_direwolf_active_6",
      "beast_direwolf_active_8",
      "beast_direwolf_active_9",
      "beast_direwolf_active_3"
    ],
    "unlockedUltimateSkillIds": [],
    "creatureSkillPools": true
  },
  {
    "id": "beast_boar",
    "name": "War Boar",
    "rank": "D",
    "role": "tank",
    "race": "beast",
    "raceSummonRequirement": "beast",
    "creationRankRequirement": "D",
    "baseXP": 183,
    "bp": 60,
    "ap": 60,
    "hp": 61,
    "damage": 12,
    "size": 2.6,
    "icon": "🛡️",
    "elementalAffinity": "earth",
    "attackElement": "earth",
    "description": "D-rank war boar bound to the beast lineage.",
    "baseStats": {
      "hp": 61,
      "damage": 12,
      "defense": 16,
      "magic": 2,
      "speed": 47,
      "accuracy": 62,
      "evasion": 28,
      "size": 2.6,
      "physicalResistance": 0.12,
      "magicalResistance": 0.07,
      "crafting": 0.1
    },
    "skills": [],
    "skillList": [
      "Tusk Charge",
      "Thick Hide"
    ],
    "playstyleTemplate": "orc",
    "physicalResistance": 0.12,
    "magicalResistance": 0.07,
    "crafting": 0.1,
    "skillPools": {
      "passive": [
        {
          "id": "beast_boar_passive_1",
          "name": "Earth Affinity",
          "type": "passive"
        },
        {
          "id": "beast_boar_passive_2",
          "name": "War Boar Constitution",
          "type": "passive"
        },
        {
          "id": "beast_boar_passive_3",
          "name": "Battle Instinct",
          "type": "passive"
        },
        {
          "id": "beast_boar_passive_4",
          "name": "Keen Awareness",
          "type": "passive"
        },
        {
          "id": "beast_boar_passive_5",
          "name": "Relentless Resolve",
          "type": "passive"
        }
      ],
      "active": [
        {
          "id": "beast_boar_active_1",
          "name": "Tusk Charge",
          "type": "active"
        },
        {
          "id": "beast_boar_active_2",
          "name": "Thick Hide",
          "type": "active"
        },
        {
          "id": "beast_boar_active_3",
          "name": "Shield Bash",
          "type": "active"
        },
        {
          "id": "beast_boar_active_4",
          "name": "Iron Guard",
          "type": "active"
        },
        {
          "id": "beast_boar_active_5",
          "name": "Taunting Roar",
          "type": "active"
        },
        {
          "id": "beast_boar_active_6",
          "name": "Bulwark Stance",
          "type": "active"
        },
        {
          "id": "beast_boar_active_7",
          "name": "Counter Slam",
          "type": "active"
        },
        {
          "id": "beast_boar_active_8",
          "name": "Fortify",
          "type": "active"
        },
        {
          "id": "beast_boar_active_9",
          "name": "Intercept",
          "type": "active"
        },
        {
          "id": "beast_boar_active_10",
          "name": "Earthshaker",
          "type": "active"
        }
      ],
      "ultimate": [
        {
          "id": "beast_boar_ultimate_1",
          "name": "War Boar: Unbreakable Citadel",
          "type": "ultimate"
        },
        {
          "id": "beast_boar_ultimate_2",
          "name": "Mountain's Wrath",
          "type": "ultimate"
        },
        {
          "id": "beast_boar_ultimate_3",
          "name": "Eternal Aegis",
          "type": "ultimate"
        },
        {
          "id": "beast_boar_ultimate_4",
          "name": "Titan's Reprisal",
          "type": "ultimate"
        },
        {
          "id": "beast_boar_ultimate_5",
          "name": "Last Bastion",
          "type": "ultimate"
        }
      ]
    },
    "unlockedPassiveSkillIds": [
      "beast_boar_passive_2"
    ],
    "unlockedActiveSkillIds": [
      "beast_boar_active_8",
      "beast_boar_active_7",
      "beast_boar_active_1",
      "beast_boar_active_10"
    ],
    "unlockedUltimateSkillIds": [],
    "creatureSkillPools": true
  },
  {
    "id": "beast_griffin",
    "name": "Griffin",
    "rank": "C",
    "role": "melee",
    "race": "beast",
    "raceSummonRequirement": "beast",
    "creationRankRequirement": "C",
    "baseXP": 336,
    "bp": 100,
    "ap": 100,
    "hp": 60,
    "damage": 22,
    "size": 2.8,
    "icon": "⚔️",
    "elementalAffinity": "air",
    "attackElement": "air",
    "description": "C-rank griffin bound to the beast lineage.",
    "baseStats": {
      "hp": 60,
      "damage": 22,
      "defense": 11,
      "magic": 2,
      "speed": 83,
      "accuracy": 71,
      "evasion": 56,
      "size": 2.8,
      "physicalResistance": 0.12,
      "magicalResistance": 0.07,
      "crafting": 0.1
    },
    "skills": [],
    "skillList": [
      "Swooping Strike",
      "Gale Wing"
    ],
    "playstyleTemplate": "rat",
    "physicalResistance": 0.12,
    "magicalResistance": 0.07,
    "crafting": 0.1,
    "skillPools": {
      "passive": [
        {
          "id": "beast_griffin_passive_1",
          "name": "Air Affinity",
          "type": "passive"
        },
        {
          "id": "beast_griffin_passive_2",
          "name": "Griffin Constitution",
          "type": "passive"
        },
        {
          "id": "beast_griffin_passive_3",
          "name": "Battle Instinct",
          "type": "passive"
        },
        {
          "id": "beast_griffin_passive_4",
          "name": "Keen Awareness",
          "type": "passive"
        },
        {
          "id": "beast_griffin_passive_5",
          "name": "Relentless Resolve",
          "type": "passive"
        }
      ],
      "active": [
        {
          "id": "beast_griffin_active_1",
          "name": "Swooping Strike",
          "type": "active"
        },
        {
          "id": "beast_griffin_active_2",
          "name": "Gale Wing",
          "type": "active"
        },
        {
          "id": "beast_griffin_active_3",
          "name": "Rending Strike",
          "type": "active"
        },
        {
          "id": "beast_griffin_active_4",
          "name": "Crushing Blow",
          "type": "active"
        },
        {
          "id": "beast_griffin_active_5",
          "name": "Driving Assault",
          "type": "active"
        },
        {
          "id": "beast_griffin_active_6",
          "name": "Sweeping Cleave",
          "type": "active"
        },
        {
          "id": "beast_griffin_active_7",
          "name": "Relentless Rush",
          "type": "active"
        },
        {
          "id": "beast_griffin_active_8",
          "name": "Guardbreaker",
          "type": "active"
        },
        {
          "id": "beast_griffin_active_9",
          "name": "Savage Combo",
          "type": "active"
        },
        {
          "id": "beast_griffin_active_10",
          "name": "Counterattack",
          "type": "active"
        }
      ],
      "ultimate": [
        {
          "id": "beast_griffin_ultimate_1",
          "name": "Griffin: Worldsplitter",
          "type": "ultimate"
        },
        {
          "id": "beast_griffin_ultimate_2",
          "name": "Apocalyptic Charge",
          "type": "ultimate"
        },
        {
          "id": "beast_griffin_ultimate_3",
          "name": "Sovereign Execution",
          "type": "ultimate"
        },
        {
          "id": "beast_griffin_ultimate_4",
          "name": "Cataclysmic Assault",
          "type": "ultimate"
        },
        {
          "id": "beast_griffin_ultimate_5",
          "name": "Endless Onslaught",
          "type": "ultimate"
        }
      ]
    },
    "unlockedPassiveSkillIds": [
      "beast_griffin_passive_3"
    ],
    "unlockedActiveSkillIds": [
      "beast_griffin_active_9",
      "beast_griffin_active_2",
      "beast_griffin_active_4",
      "beast_griffin_active_5"
    ],
    "unlockedUltimateSkillIds": [],
    "creatureSkillPools": true
  },
  {
    "id": "beast_basilisk",
    "name": "Basilisk",
    "rank": "C",
    "role": "ranged",
    "race": "beast",
    "raceSummonRequirement": "beast",
    "creationRankRequirement": "C",
    "baseXP": 372,
    "bp": 120,
    "ap": 120,
    "hp": 43,
    "damage": 26,
    "size": 2.6,
    "icon": "🏹",
    "elementalAffinity": "earth",
    "attackElement": "earth",
    "description": "C-rank basilisk bound to the beast lineage.",
    "baseStats": {
      "hp": 43,
      "damage": 26,
      "defense": 6,
      "magic": 8,
      "speed": 94,
      "accuracy": 83,
      "evasion": 63,
      "size": 2.6,
      "physicalResistance": 0.12,
      "magicalResistance": 0.07,
      "crafting": 0.1
    },
    "skills": [],
    "skillList": [
      "Petrifying Gaze",
      "Venom Bite"
    ],
    "playstyleTemplate": "bat",
    "physicalResistance": 0.12,
    "magicalResistance": 0.07,
    "crafting": 0.1,
    "skillPools": {
      "passive": [
        {
          "id": "beast_basilisk_passive_1",
          "name": "Earth Affinity",
          "type": "passive"
        },
        {
          "id": "beast_basilisk_passive_2",
          "name": "Basilisk Constitution",
          "type": "passive"
        },
        {
          "id": "beast_basilisk_passive_3",
          "name": "Battle Instinct",
          "type": "passive"
        },
        {
          "id": "beast_basilisk_passive_4",
          "name": "Keen Awareness",
          "type": "passive"
        },
        {
          "id": "beast_basilisk_passive_5",
          "name": "Relentless Resolve",
          "type": "passive"
        }
      ],
      "active": [
        {
          "id": "beast_basilisk_active_1",
          "name": "Petrifying Gaze",
          "type": "active"
        },
        {
          "id": "beast_basilisk_active_2",
          "name": "Venom Bite",
          "type": "active"
        },
        {
          "id": "beast_basilisk_active_3",
          "name": "Piercing Shot",
          "type": "active"
        },
        {
          "id": "beast_basilisk_active_4",
          "name": "Rapid Volley",
          "type": "active"
        },
        {
          "id": "beast_basilisk_active_5",
          "name": "Marked Target",
          "type": "active"
        },
        {
          "id": "beast_basilisk_active_6",
          "name": "Suppressing Fire",
          "type": "active"
        },
        {
          "id": "beast_basilisk_active_7",
          "name": "Focused Aim",
          "type": "active"
        },
        {
          "id": "beast_basilisk_active_8",
          "name": "Elemental Bolt",
          "type": "active"
        },
        {
          "id": "beast_basilisk_active_9",
          "name": "Scattershot",
          "type": "active"
        },
        {
          "id": "beast_basilisk_active_10",
          "name": "Pinning Strike",
          "type": "active"
        }
      ],
      "ultimate": [
        {
          "id": "beast_basilisk_ultimate_1",
          "name": "Basilisk: Starfall Barrage",
          "type": "ultimate"
        },
        {
          "id": "beast_basilisk_ultimate_2",
          "name": "Horizon Piercer",
          "type": "ultimate"
        },
        {
          "id": "beast_basilisk_ultimate_3",
          "name": "Tempest of Arrows",
          "type": "ultimate"
        },
        {
          "id": "beast_basilisk_ultimate_4",
          "name": "Annihilation Volley",
          "type": "ultimate"
        },
        {
          "id": "beast_basilisk_ultimate_5",
          "name": "Final Judgement",
          "type": "ultimate"
        }
      ]
    },
    "unlockedPassiveSkillIds": [
      "beast_basilisk_passive_2"
    ],
    "unlockedActiveSkillIds": [
      "beast_basilisk_active_7",
      "beast_basilisk_active_9",
      "beast_basilisk_active_1",
      "beast_basilisk_active_4"
    ],
    "unlockedUltimateSkillIds": [],
    "creatureSkillPools": true
  },
  {
    "id": "beast_manticore",
    "name": "Manticore",
    "rank": "C",
    "role": "ranged",
    "race": "beast",
    "raceSummonRequirement": "beast",
    "creationRankRequirement": "C",
    "baseXP": 386,
    "bp": 160,
    "ap": 160,
    "hp": 43,
    "damage": 26,
    "size": 2.8,
    "icon": "🏹",
    "elementalAffinity": "fire",
    "attackElement": "fire",
    "description": "C-rank manticore bound to the beast lineage.",
    "baseStats": {
      "hp": 43,
      "damage": 26,
      "defense": 6,
      "magic": 8,
      "speed": 94,
      "accuracy": 83,
      "evasion": 63,
      "size": 2.8,
      "physicalResistance": 0.12,
      "magicalResistance": 0.07,
      "crafting": 0.1
    },
    "skills": [],
    "skillList": [
      "Barbed Volley",
      "Savage Pounce"
    ],
    "playstyleTemplate": "bat",
    "physicalResistance": 0.12,
    "magicalResistance": 0.07,
    "crafting": 0.1,
    "skillPools": {
      "passive": [
        {
          "id": "beast_manticore_passive_1",
          "name": "Fire Affinity",
          "type": "passive"
        },
        {
          "id": "beast_manticore_passive_2",
          "name": "Manticore Constitution",
          "type": "passive"
        },
        {
          "id": "beast_manticore_passive_3",
          "name": "Battle Instinct",
          "type": "passive"
        },
        {
          "id": "beast_manticore_passive_4",
          "name": "Keen Awareness",
          "type": "passive"
        },
        {
          "id": "beast_manticore_passive_5",
          "name": "Relentless Resolve",
          "type": "passive"
        }
      ],
      "active": [
        {
          "id": "beast_manticore_active_1",
          "name": "Barbed Volley",
          "type": "active"
        },
        {
          "id": "beast_manticore_active_2",
          "name": "Savage Pounce",
          "type": "active"
        },
        {
          "id": "beast_manticore_active_3",
          "name": "Piercing Shot",
          "type": "active"
        },
        {
          "id": "beast_manticore_active_4",
          "name": "Rapid Volley",
          "type": "active"
        },
        {
          "id": "beast_manticore_active_5",
          "name": "Marked Target",
          "type": "active"
        },
        {
          "id": "beast_manticore_active_6",
          "name": "Suppressing Fire",
          "type": "active"
        },
        {
          "id": "beast_manticore_active_7",
          "name": "Focused Aim",
          "type": "active"
        },
        {
          "id": "beast_manticore_active_8",
          "name": "Elemental Bolt",
          "type": "active"
        },
        {
          "id": "beast_manticore_active_9",
          "name": "Scattershot",
          "type": "active"
        },
        {
          "id": "beast_manticore_active_10",
          "name": "Pinning Strike",
          "type": "active"
        }
      ],
      "ultimate": [
        {
          "id": "beast_manticore_ultimate_1",
          "name": "Manticore: Starfall Barrage",
          "type": "ultimate"
        },
        {
          "id": "beast_manticore_ultimate_2",
          "name": "Horizon Piercer",
          "type": "ultimate"
        },
        {
          "id": "beast_manticore_ultimate_3",
          "name": "Tempest of Arrows",
          "type": "ultimate"
        },
        {
          "id": "beast_manticore_ultimate_4",
          "name": "Annihilation Volley",
          "type": "ultimate"
        },
        {
          "id": "beast_manticore_ultimate_5",
          "name": "Final Judgement",
          "type": "ultimate"
        }
      ]
    },
    "unlockedPassiveSkillIds": [
      "beast_manticore_passive_1"
    ],
    "unlockedActiveSkillIds": [
      "beast_manticore_active_7",
      "beast_manticore_active_4",
      "beast_manticore_active_10",
      "beast_manticore_active_9"
    ],
    "unlockedUltimateSkillIds": [],
    "creatureSkillPools": true
  },
  {
    "id": "beast_warbeast",
    "name": "War Beast",
    "rank": "B",
    "role": "tank",
    "race": "beast",
    "raceSummonRequirement": "beast",
    "creationRankRequirement": "B",
    "baseXP": 762,
    "bp": 240,
    "ap": 240,
    "hp": 134,
    "damage": 26,
    "size": 2.3,
    "icon": "🛡️",
    "elementalAffinity": "earth",
    "attackElement": "earth",
    "description": "B-rank war beast bound to the beast lineage.",
    "baseStats": {
      "hp": 134,
      "damage": 26,
      "defense": 34,
      "magic": 5,
      "speed": 52,
      "accuracy": 64,
      "evasion": 30,
      "size": 2.3,
      "physicalResistance": 0.12,
      "magicalResistance": 0.07,
      "crafting": 0.1
    },
    "skills": [],
    "skillList": [
      "Rampage",
      "Ironhide"
    ],
    "playstyleTemplate": "orc",
    "physicalResistance": 0.12,
    "magicalResistance": 0.07,
    "crafting": 0.1,
    "skillPools": {
      "passive": [
        {
          "id": "beast_warbeast_passive_1",
          "name": "Earth Affinity",
          "type": "passive"
        },
        {
          "id": "beast_warbeast_passive_2",
          "name": "War Beast Constitution",
          "type": "passive"
        },
        {
          "id": "beast_warbeast_passive_3",
          "name": "Battle Instinct",
          "type": "passive"
        },
        {
          "id": "beast_warbeast_passive_4",
          "name": "Keen Awareness",
          "type": "passive"
        },
        {
          "id": "beast_warbeast_passive_5",
          "name": "Relentless Resolve",
          "type": "passive"
        }
      ],
      "active": [
        {
          "id": "beast_warbeast_active_1",
          "name": "Rampage",
          "type": "active"
        },
        {
          "id": "beast_warbeast_active_2",
          "name": "Ironhide",
          "type": "active"
        },
        {
          "id": "beast_warbeast_active_3",
          "name": "Shield Bash",
          "type": "active"
        },
        {
          "id": "beast_warbeast_active_4",
          "name": "Iron Guard",
          "type": "active"
        },
        {
          "id": "beast_warbeast_active_5",
          "name": "Taunting Roar",
          "type": "active"
        },
        {
          "id": "beast_warbeast_active_6",
          "name": "Bulwark Stance",
          "type": "active"
        },
        {
          "id": "beast_warbeast_active_7",
          "name": "Counter Slam",
          "type": "active"
        },
        {
          "id": "beast_warbeast_active_8",
          "name": "Fortify",
          "type": "active"
        },
        {
          "id": "beast_warbeast_active_9",
          "name": "Intercept",
          "type": "active"
        },
        {
          "id": "beast_warbeast_active_10",
          "name": "Earthshaker",
          "type": "active"
        }
      ],
      "ultimate": [
        {
          "id": "beast_warbeast_ultimate_1",
          "name": "War Beast: Unbreakable Citadel",
          "type": "ultimate"
        },
        {
          "id": "beast_warbeast_ultimate_2",
          "name": "Mountain's Wrath",
          "type": "ultimate"
        },
        {
          "id": "beast_warbeast_ultimate_3",
          "name": "Eternal Aegis",
          "type": "ultimate"
        },
        {
          "id": "beast_warbeast_ultimate_4",
          "name": "Titan's Reprisal",
          "type": "ultimate"
        },
        {
          "id": "beast_warbeast_ultimate_5",
          "name": "Last Bastion",
          "type": "ultimate"
        }
      ]
    },
    "unlockedPassiveSkillIds": [
      "beast_warbeast_passive_5"
    ],
    "unlockedActiveSkillIds": [
      "beast_warbeast_active_5",
      "beast_warbeast_active_7",
      "beast_warbeast_active_8",
      "beast_warbeast_active_6"
    ],
    "unlockedUltimateSkillIds": [],
    "creatureSkillPools": true
  },
  {
    "id": "beast_thunderbird",
    "name": "Thunderbird",
    "rank": "B",
    "role": "ranged",
    "race": "beast",
    "raceSummonRequirement": "beast",
    "creationRankRequirement": "B",
    "baseXP": 557,
    "bp": 280,
    "ap": 280,
    "hp": 62,
    "damage": 37,
    "size": 1.1,
    "icon": "🏹",
    "elementalAffinity": "air",
    "attackElement": "air",
    "description": "B-rank thunderbird bound to the beast lineage.",
    "baseStats": {
      "hp": 62,
      "damage": 37,
      "defense": 8,
      "magic": 11,
      "speed": 97,
      "accuracy": 84,
      "evasion": 64,
      "size": 1.1,
      "physicalResistance": 0.12,
      "magicalResistance": 0.07,
      "crafting": 0.1
    },
    "skills": [],
    "skillList": [
      "Thunder Dive",
      "Storm Call"
    ],
    "playstyleTemplate": "bat",
    "physicalResistance": 0.12,
    "magicalResistance": 0.07,
    "crafting": 0.1,
    "skillPools": {
      "passive": [
        {
          "id": "beast_thunderbird_passive_1",
          "name": "Air Affinity",
          "type": "passive"
        },
        {
          "id": "beast_thunderbird_passive_2",
          "name": "Thunderbird Constitution",
          "type": "passive"
        },
        {
          "id": "beast_thunderbird_passive_3",
          "name": "Battle Instinct",
          "type": "passive"
        },
        {
          "id": "beast_thunderbird_passive_4",
          "name": "Keen Awareness",
          "type": "passive"
        },
        {
          "id": "beast_thunderbird_passive_5",
          "name": "Relentless Resolve",
          "type": "passive"
        }
      ],
      "active": [
        {
          "id": "beast_thunderbird_active_1",
          "name": "Thunder Dive",
          "type": "active"
        },
        {
          "id": "beast_thunderbird_active_2",
          "name": "Storm Call",
          "type": "active"
        },
        {
          "id": "beast_thunderbird_active_3",
          "name": "Piercing Shot",
          "type": "active"
        },
        {
          "id": "beast_thunderbird_active_4",
          "name": "Rapid Volley",
          "type": "active"
        },
        {
          "id": "beast_thunderbird_active_5",
          "name": "Marked Target",
          "type": "active"
        },
        {
          "id": "beast_thunderbird_active_6",
          "name": "Suppressing Fire",
          "type": "active"
        },
        {
          "id": "beast_thunderbird_active_7",
          "name": "Focused Aim",
          "type": "active"
        },
        {
          "id": "beast_thunderbird_active_8",
          "name": "Elemental Bolt",
          "type": "active"
        },
        {
          "id": "beast_thunderbird_active_9",
          "name": "Scattershot",
          "type": "active"
        },
        {
          "id": "beast_thunderbird_active_10",
          "name": "Pinning Strike",
          "type": "active"
        }
      ],
      "ultimate": [
        {
          "id": "beast_thunderbird_ultimate_1",
          "name": "Thunderbird: Starfall Barrage",
          "type": "ultimate"
        },
        {
          "id": "beast_thunderbird_ultimate_2",
          "name": "Horizon Piercer",
          "type": "ultimate"
        },
        {
          "id": "beast_thunderbird_ultimate_3",
          "name": "Tempest of Arrows",
          "type": "ultimate"
        },
        {
          "id": "beast_thunderbird_ultimate_4",
          "name": "Annihilation Volley",
          "type": "ultimate"
        },
        {
          "id": "beast_thunderbird_ultimate_5",
          "name": "Final Judgement",
          "type": "ultimate"
        }
      ]
    },
    "unlockedPassiveSkillIds": [
      "beast_thunderbird_passive_2"
    ],
    "unlockedActiveSkillIds": [
      "beast_thunderbird_active_4",
      "beast_thunderbird_active_7",
      "beast_thunderbird_active_9",
      "beast_thunderbird_active_5"
    ],
    "unlockedUltimateSkillIds": [],
    "creatureSkillPools": true
  },
  {
    "id": "beast_chimera",
    "name": "Chimera",
    "rank": "A",
    "role": "melee",
    "race": "beast",
    "raceSummonRequirement": "beast",
    "creationRankRequirement": "A",
    "baseXP": 1110,
    "bp": 400,
    "ap": 400,
    "hp": 128,
    "damage": 45,
    "size": 3.8,
    "icon": "⚔️",
    "elementalAffinity": "fire",
    "attackElement": "fire",
    "description": "A-rank chimera bound to the beast lineage.",
    "baseStats": {
      "hp": 128,
      "damage": 45,
      "defense": 24,
      "magic": 4,
      "speed": 90,
      "accuracy": 74,
      "evasion": 59,
      "size": 3.8,
      "physicalResistance": 0.12,
      "magicalResistance": 0.07,
      "crafting": 0.1
    },
    "skills": [],
    "skillList": [
      "Triune Assault",
      "Flame Breath"
    ],
    "playstyleTemplate": "rat",
    "physicalResistance": 0.12,
    "magicalResistance": 0.07,
    "crafting": 0.1,
    "skillPools": {
      "passive": [
        {
          "id": "beast_chimera_passive_1",
          "name": "Fire Affinity",
          "type": "passive"
        },
        {
          "id": "beast_chimera_passive_2",
          "name": "Chimera Constitution",
          "type": "passive"
        },
        {
          "id": "beast_chimera_passive_3",
          "name": "Battle Instinct",
          "type": "passive"
        },
        {
          "id": "beast_chimera_passive_4",
          "name": "Keen Awareness",
          "type": "passive"
        },
        {
          "id": "beast_chimera_passive_5",
          "name": "Relentless Resolve",
          "type": "passive"
        }
      ],
      "active": [
        {
          "id": "beast_chimera_active_1",
          "name": "Triune Assault",
          "type": "active"
        },
        {
          "id": "beast_chimera_active_2",
          "name": "Flame Breath",
          "type": "active"
        },
        {
          "id": "beast_chimera_active_3",
          "name": "Rending Strike",
          "type": "active"
        },
        {
          "id": "beast_chimera_active_4",
          "name": "Crushing Blow",
          "type": "active"
        },
        {
          "id": "beast_chimera_active_5",
          "name": "Driving Assault",
          "type": "active"
        },
        {
          "id": "beast_chimera_active_6",
          "name": "Sweeping Cleave",
          "type": "active"
        },
        {
          "id": "beast_chimera_active_7",
          "name": "Relentless Rush",
          "type": "active"
        },
        {
          "id": "beast_chimera_active_8",
          "name": "Guardbreaker",
          "type": "active"
        },
        {
          "id": "beast_chimera_active_9",
          "name": "Savage Combo",
          "type": "active"
        },
        {
          "id": "beast_chimera_active_10",
          "name": "Counterattack",
          "type": "active"
        }
      ],
      "ultimate": [
        {
          "id": "beast_chimera_ultimate_1",
          "name": "Chimera: Worldsplitter",
          "type": "ultimate"
        },
        {
          "id": "beast_chimera_ultimate_2",
          "name": "Apocalyptic Charge",
          "type": "ultimate"
        },
        {
          "id": "beast_chimera_ultimate_3",
          "name": "Sovereign Execution",
          "type": "ultimate"
        },
        {
          "id": "beast_chimera_ultimate_4",
          "name": "Cataclysmic Assault",
          "type": "ultimate"
        },
        {
          "id": "beast_chimera_ultimate_5",
          "name": "Endless Onslaught",
          "type": "ultimate"
        }
      ]
    },
    "unlockedPassiveSkillIds": [
      "beast_chimera_passive_4"
    ],
    "unlockedActiveSkillIds": [
      "beast_chimera_active_1",
      "beast_chimera_active_10",
      "beast_chimera_active_9",
      "beast_chimera_active_5"
    ],
    "unlockedUltimateSkillIds": [],
    "creatureSkillPools": true
  },
  {
    "id": "beast_ancientwyrm",
    "name": "Minotaur",
    "rank": "A",
    "role": "tank",
    "race": "beast",
    "raceSummonRequirement": "beast",
    "creationRankRequirement": "A",
    "baseXP": 1324,
    "bp": 480,
    "ap": 480,
    "hp": 195,
    "damage": 37,
    "size": 3.2,
    "icon": "🛡️",
    "elementalAffinity": "earth",
    "attackElement": "earth",
    "description": "A-rank minotaur, a fast and powerful shock fighter.",
    "baseStats": {
      "hp": 195,
      "damage": 37,
      "defense": 50,
      "magic": 7,
      "speed": 57,
      "accuracy": 66,
      "evasion": 32,
      "size": 3.2,
      "physicalResistance": 0.12,
      "magicalResistance": 0.07,
      "crafting": 0.1
    },
    "skills": [],
    "skillList": [
      "Mountain Breaker",
      "Scale Guard"
    ],
    "playstyleTemplate": "orc",
    "physicalResistance": 0.12,
    "magicalResistance": 0.07,
    "crafting": 0.1,
    "skillPools": {
      "passive": [
        {
          "id": "beast_ancientwyrm_passive_1",
          "name": "Earth Affinity",
          "type": "passive"
        },
        {
          "id": "beast_ancientwyrm_passive_2",
          "name": "Minotaur Constitution",
          "type": "passive"
        },
        {
          "id": "beast_ancientwyrm_passive_3",
          "name": "Battle Instinct",
          "type": "passive"
        },
        {
          "id": "beast_ancientwyrm_passive_4",
          "name": "Keen Awareness",
          "type": "passive"
        },
        {
          "id": "beast_ancientwyrm_passive_5",
          "name": "Relentless Resolve",
          "type": "passive"
        }
      ],
      "active": [
        {
          "id": "beast_ancientwyrm_active_1",
          "name": "Mountain Breaker",
          "type": "active"
        },
        {
          "id": "beast_ancientwyrm_active_2",
          "name": "Scale Guard",
          "type": "active"
        },
        {
          "id": "beast_ancientwyrm_active_3",
          "name": "Shield Bash",
          "type": "active"
        },
        {
          "id": "beast_ancientwyrm_active_4",
          "name": "Iron Guard",
          "type": "active"
        },
        {
          "id": "beast_ancientwyrm_active_5",
          "name": "Taunting Roar",
          "type": "active"
        },
        {
          "id": "beast_ancientwyrm_active_6",
          "name": "Bulwark Stance",
          "type": "active"
        },
        {
          "id": "beast_ancientwyrm_active_7",
          "name": "Counter Slam",
          "type": "active"
        },
        {
          "id": "beast_ancientwyrm_active_8",
          "name": "Fortify",
          "type": "active"
        },
        {
          "id": "beast_ancientwyrm_active_9",
          "name": "Intercept",
          "type": "active"
        },
        {
          "id": "beast_ancientwyrm_active_10",
          "name": "Earthshaker",
          "type": "active"
        }
      ],
      "ultimate": [
        {
          "id": "beast_ancientwyrm_ultimate_1",
          "name": "Minotaur: Unbreakable Citadel",
          "type": "ultimate"
        },
        {
          "id": "beast_ancientwyrm_ultimate_2",
          "name": "Mountain's Wrath",
          "type": "ultimate"
        },
        {
          "id": "beast_ancientwyrm_ultimate_3",
          "name": "Eternal Aegis",
          "type": "ultimate"
        },
        {
          "id": "beast_ancientwyrm_ultimate_4",
          "name": "Titan's Reprisal",
          "type": "ultimate"
        },
        {
          "id": "beast_ancientwyrm_ultimate_5",
          "name": "Last Bastion",
          "type": "ultimate"
        }
      ]
    },
    "unlockedPassiveSkillIds": [
      "beast_ancientwyrm_passive_1"
    ],
    "unlockedActiveSkillIds": [
      "beast_ancientwyrm_active_6",
      "beast_ancientwyrm_active_1",
      "beast_ancientwyrm_active_4",
      "beast_ancientwyrm_active_7"
    ],
    "unlockedUltimateSkillIds": [],
    "creatureSkillPools": true
  },
  {
    "id": "beast_phoenix",
    "name": "Phoenix",
    "rank": "S",
    "role": "support",
    "race": "beast",
    "raceSummonRequirement": "beast",
    "creationRankRequirement": "S",
    "baseXP": 1629,
    "bp": 700,
    "ap": 700,
    "hp": 147,
    "damage": 35,
    "size": 2.5,
    "icon": "✨",
    "elementalAffinity": "fire",
    "attackElement": "fire",
    "description": "S-rank phoenix bound to the beast lineage.",
    "baseStats": {
      "hp": 147,
      "damage": 35,
      "defense": 25,
      "magic": 42,
      "speed": 79,
      "accuracy": 83,
      "evasion": 49,
      "size": 2.5,
      "physicalResistance": 0.12,
      "magicalResistance": 0.07,
      "crafting": 0.1
    },
    "skills": [],
    "skillList": [
      "Rebirth Flame",
      "Solar Plume"
    ],
    "playstyleTemplate": "slime",
    "physicalResistance": 0.12,
    "magicalResistance": 0.07,
    "crafting": 0.1,
    "skillPools": {
      "passive": [
        {
          "id": "beast_phoenix_passive_1",
          "name": "Fire Affinity",
          "type": "passive"
        },
        {
          "id": "beast_phoenix_passive_2",
          "name": "Phoenix Constitution",
          "type": "passive"
        },
        {
          "id": "beast_phoenix_passive_3",
          "name": "Battle Instinct",
          "type": "passive"
        },
        {
          "id": "beast_phoenix_passive_4",
          "name": "Keen Awareness",
          "type": "passive"
        },
        {
          "id": "beast_phoenix_passive_5",
          "name": "Relentless Resolve",
          "type": "passive"
        }
      ],
      "active": [
        {
          "id": "beast_phoenix_active_1",
          "name": "Rebirth Flame",
          "type": "active"
        },
        {
          "id": "beast_phoenix_active_2",
          "name": "Solar Plume",
          "type": "active"
        },
        {
          "id": "beast_phoenix_active_3",
          "name": "Mending Pulse",
          "type": "active"
        },
        {
          "id": "beast_phoenix_active_4",
          "name": "Protective Ward",
          "type": "active"
        },
        {
          "id": "beast_phoenix_active_5",
          "name": "Battle Hymn",
          "type": "active"
        },
        {
          "id": "beast_phoenix_active_6",
          "name": "Cleansing Light",
          "type": "active"
        },
        {
          "id": "beast_phoenix_active_7",
          "name": "Empower Ally",
          "type": "active"
        },
        {
          "id": "beast_phoenix_active_8",
          "name": "Restorative Wave",
          "type": "active"
        },
        {
          "id": "beast_phoenix_active_9",
          "name": "Spirit Link",
          "type": "active"
        },
        {
          "id": "beast_phoenix_active_10",
          "name": "Sanctuary",
          "type": "active"
        }
      ],
      "ultimate": [
        {
          "id": "beast_phoenix_ultimate_1",
          "name": "Phoenix: Miracle of the Ages",
          "type": "ultimate"
        },
        {
          "id": "beast_phoenix_ultimate_2",
          "name": "Ascendant Benediction",
          "type": "ultimate"
        },
        {
          "id": "beast_phoenix_ultimate_3",
          "name": "Celestial Renewal",
          "type": "ultimate"
        },
        {
          "id": "beast_phoenix_ultimate_4",
          "name": "Grand Communion",
          "type": "ultimate"
        },
        {
          "id": "beast_phoenix_ultimate_5",
          "name": "Worldward Sanctuary",
          "type": "ultimate"
        }
      ]
    },
    "unlockedPassiveSkillIds": [
      "beast_phoenix_passive_5"
    ],
    "unlockedActiveSkillIds": [
      "beast_phoenix_active_6",
      "beast_phoenix_active_5",
      "beast_phoenix_active_1",
      "beast_phoenix_active_4"
    ],
    "unlockedUltimateSkillIds": [],
    "creatureSkillPools": true
  },
  {
    "id": "beast_behemoth",
    "name": "Behemoth",
    "rank": "S",
    "role": "tank",
    "race": "beast",
    "raceSummonRequirement": "beast",
    "creationRankRequirement": "S",
    "baseXP": 2097,
    "bp": 850,
    "ap": 850,
    "hp": 274,
    "damage": 52,
    "size": 8.5,
    "icon": "🛡️",
    "elementalAffinity": "earth",
    "attackElement": "earth",
    "description": "S-rank behemoth bound to the beast lineage.",
    "baseStats": {
      "hp": 274,
      "damage": 52,
      "defense": 71,
      "magic": 10,
      "speed": 62,
      "accuracy": 69,
      "evasion": 35,
      "size": 8.5,
      "physicalResistance": 0.12,
      "magicalResistance": 0.07,
      "crafting": 0.1
    },
    "skills": [],
    "skillList": [
      "Worldquake",
      "Unstoppable March"
    ],
    "playstyleTemplate": "orc",
    "physicalResistance": 0.12,
    "magicalResistance": 0.07,
    "crafting": 0.1,
    "skillPools": {
      "passive": [
        {
          "id": "beast_behemoth_passive_1",
          "name": "Earth Affinity",
          "type": "passive"
        },
        {
          "id": "beast_behemoth_passive_2",
          "name": "Behemoth Constitution",
          "type": "passive"
        },
        {
          "id": "beast_behemoth_passive_3",
          "name": "Battle Instinct",
          "type": "passive"
        },
        {
          "id": "beast_behemoth_passive_4",
          "name": "Keen Awareness",
          "type": "passive"
        },
        {
          "id": "beast_behemoth_passive_5",
          "name": "Relentless Resolve",
          "type": "passive"
        }
      ],
      "active": [
        {
          "id": "beast_behemoth_active_1",
          "name": "Worldquake",
          "type": "active"
        },
        {
          "id": "beast_behemoth_active_2",
          "name": "Unstoppable March",
          "type": "active"
        },
        {
          "id": "beast_behemoth_active_3",
          "name": "Shield Bash",
          "type": "active"
        },
        {
          "id": "beast_behemoth_active_4",
          "name": "Iron Guard",
          "type": "active"
        },
        {
          "id": "beast_behemoth_active_5",
          "name": "Taunting Roar",
          "type": "active"
        },
        {
          "id": "beast_behemoth_active_6",
          "name": "Bulwark Stance",
          "type": "active"
        },
        {
          "id": "beast_behemoth_active_7",
          "name": "Counter Slam",
          "type": "active"
        },
        {
          "id": "beast_behemoth_active_8",
          "name": "Fortify",
          "type": "active"
        },
        {
          "id": "beast_behemoth_active_9",
          "name": "Intercept",
          "type": "active"
        },
        {
          "id": "beast_behemoth_active_10",
          "name": "Earthshaker",
          "type": "active"
        }
      ],
      "ultimate": [
        {
          "id": "beast_behemoth_ultimate_1",
          "name": "Behemoth: Unbreakable Citadel",
          "type": "ultimate"
        },
        {
          "id": "beast_behemoth_ultimate_2",
          "name": "Mountain's Wrath",
          "type": "ultimate"
        },
        {
          "id": "beast_behemoth_ultimate_3",
          "name": "Eternal Aegis",
          "type": "ultimate"
        },
        {
          "id": "beast_behemoth_ultimate_4",
          "name": "Titan's Reprisal",
          "type": "ultimate"
        },
        {
          "id": "beast_behemoth_ultimate_5",
          "name": "Last Bastion",
          "type": "ultimate"
        }
      ]
    },
    "unlockedPassiveSkillIds": [
      "beast_behemoth_passive_3"
    ],
    "unlockedActiveSkillIds": [
      "beast_behemoth_active_3",
      "beast_behemoth_active_2",
      "beast_behemoth_active_10",
      "beast_behemoth_active_1"
    ],
    "unlockedUltimateSkillIds": [],
    "creatureSkillPools": true
  },
  {
    "id": "fairy_sprite",
    "name": "Sprite",
    "rank": "E",
    "role": "ranged",
    "race": "fairy",
    "raceSummonRequirement": "fairy",
    "creationRankRequirement": "E",
    "baseXP": 42,
    "bp": 5,
    "ap": 5,
    "hp": 17,
    "damage": 9,
    "size": 0.5,
    "icon": "🏹",
    "elementalAffinity": "air",
    "attackElement": "air",
    "description": "E-rank sprite bound to the fairy lineage.",
    "baseStats": {
      "hp": 17,
      "damage": 9,
      "defense": 2,
      "magic": 7,
      "speed": 99,
      "accuracy": 82,
      "evasion": 62,
      "size": 0.5,
      "physicalResistance": 0.04,
      "magicalResistance": 0.12,
      "crafting": 0.2
    },
    "skills": [],
    "skillList": [
      "Pixie Dart",
      "Flutter"
    ],
    "playstyleTemplate": "bat",
    "physicalResistance": 0.04,
    "magicalResistance": 0.12,
    "crafting": 0.2,
    "skillPools": {
      "passive": [
        {
          "id": "fairy_sprite_passive_1",
          "name": "Air Affinity",
          "type": "passive"
        },
        {
          "id": "fairy_sprite_passive_2",
          "name": "Sprite Constitution",
          "type": "passive"
        },
        {
          "id": "fairy_sprite_passive_3",
          "name": "Battle Instinct",
          "type": "passive"
        },
        {
          "id": "fairy_sprite_passive_4",
          "name": "Keen Awareness",
          "type": "passive"
        },
        {
          "id": "fairy_sprite_passive_5",
          "name": "Relentless Resolve",
          "type": "passive"
        }
      ],
      "active": [
        {
          "id": "fairy_sprite_active_1",
          "name": "Pixie Dart",
          "type": "active"
        },
        {
          "id": "fairy_sprite_active_2",
          "name": "Flutter",
          "type": "active"
        },
        {
          "id": "fairy_sprite_active_3",
          "name": "Piercing Shot",
          "type": "active"
        },
        {
          "id": "fairy_sprite_active_4",
          "name": "Rapid Volley",
          "type": "active"
        },
        {
          "id": "fairy_sprite_active_5",
          "name": "Marked Target",
          "type": "active"
        },
        {
          "id": "fairy_sprite_active_6",
          "name": "Suppressing Fire",
          "type": "active"
        },
        {
          "id": "fairy_sprite_active_7",
          "name": "Focused Aim",
          "type": "active"
        },
        {
          "id": "fairy_sprite_active_8",
          "name": "Elemental Bolt",
          "type": "active"
        },
        {
          "id": "fairy_sprite_active_9",
          "name": "Scattershot",
          "type": "active"
        },
        {
          "id": "fairy_sprite_active_10",
          "name": "Pinning Strike",
          "type": "active"
        }
      ],
      "ultimate": [
        {
          "id": "fairy_sprite_ultimate_1",
          "name": "Sprite: Starfall Barrage",
          "type": "ultimate"
        },
        {
          "id": "fairy_sprite_ultimate_2",
          "name": "Horizon Piercer",
          "type": "ultimate"
        },
        {
          "id": "fairy_sprite_ultimate_3",
          "name": "Tempest of Arrows",
          "type": "ultimate"
        },
        {
          "id": "fairy_sprite_ultimate_4",
          "name": "Annihilation Volley",
          "type": "ultimate"
        },
        {
          "id": "fairy_sprite_ultimate_5",
          "name": "Final Judgement",
          "type": "ultimate"
        }
      ]
    },
    "unlockedPassiveSkillIds": [
      "fairy_sprite_passive_3"
    ],
    "unlockedActiveSkillIds": [
      "fairy_sprite_active_5",
      "fairy_sprite_active_9",
      "fairy_sprite_active_1",
      "fairy_sprite_active_8"
    ],
    "unlockedUltimateSkillIds": [],
    "creatureSkillPools": true
  },
  {
    "id": "fairy_pollen",
    "name": "Pollen Wisp",
    "rank": "D",
    "role": "support",
    "race": "fairy",
    "raceSummonRequirement": "fairy",
    "creationRankRequirement": "D",
    "baseXP": 137,
    "bp": 20,
    "ap": 20,
    "hp": 24,
    "damage": 6,
    "size": 0.8,
    "icon": "✨",
    "elementalAffinity": "air",
    "attackElement": "air",
    "description": "D-rank pollen wisp bound to the fairy lineage.",
    "baseStats": {
      "hp": 24,
      "damage": 6,
      "defense": 4,
      "magic": 15,
      "speed": 70,
      "accuracy": 76,
      "evasion": 42,
      "size": 0.8,
      "physicalResistance": 0.04,
      "magicalResistance": 0.12,
      "crafting": 0.2
    },
    "skills": [],
    "skillList": [
      "Sleep Dust",
      "Pollen Mend"
    ],
    "playstyleTemplate": "slime",
    "physicalResistance": 0.04,
    "magicalResistance": 0.12,
    "crafting": 0.2,
    "skillPools": {
      "passive": [
        {
          "id": "fairy_pollen_passive_1",
          "name": "Air Affinity",
          "type": "passive"
        },
        {
          "id": "fairy_pollen_passive_2",
          "name": "Pollen Wisp Constitution",
          "type": "passive"
        },
        {
          "id": "fairy_pollen_passive_3",
          "name": "Battle Instinct",
          "type": "passive"
        },
        {
          "id": "fairy_pollen_passive_4",
          "name": "Keen Awareness",
          "type": "passive"
        },
        {
          "id": "fairy_pollen_passive_5",
          "name": "Relentless Resolve",
          "type": "passive"
        }
      ],
      "active": [
        {
          "id": "fairy_pollen_active_1",
          "name": "Sleep Dust",
          "type": "active"
        },
        {
          "id": "fairy_pollen_active_2",
          "name": "Pollen Mend",
          "type": "active"
        },
        {
          "id": "fairy_pollen_active_3",
          "name": "Mending Pulse",
          "type": "active"
        },
        {
          "id": "fairy_pollen_active_4",
          "name": "Protective Ward",
          "type": "active"
        },
        {
          "id": "fairy_pollen_active_5",
          "name": "Battle Hymn",
          "type": "active"
        },
        {
          "id": "fairy_pollen_active_6",
          "name": "Cleansing Light",
          "type": "active"
        },
        {
          "id": "fairy_pollen_active_7",
          "name": "Empower Ally",
          "type": "active"
        },
        {
          "id": "fairy_pollen_active_8",
          "name": "Restorative Wave",
          "type": "active"
        },
        {
          "id": "fairy_pollen_active_9",
          "name": "Spirit Link",
          "type": "active"
        },
        {
          "id": "fairy_pollen_active_10",
          "name": "Sanctuary",
          "type": "active"
        }
      ],
      "ultimate": [
        {
          "id": "fairy_pollen_ultimate_1",
          "name": "Pollen Wisp: Miracle of the Ages",
          "type": "ultimate"
        },
        {
          "id": "fairy_pollen_ultimate_2",
          "name": "Ascendant Benediction",
          "type": "ultimate"
        },
        {
          "id": "fairy_pollen_ultimate_3",
          "name": "Celestial Renewal",
          "type": "ultimate"
        },
        {
          "id": "fairy_pollen_ultimate_4",
          "name": "Grand Communion",
          "type": "ultimate"
        },
        {
          "id": "fairy_pollen_ultimate_5",
          "name": "Worldward Sanctuary",
          "type": "ultimate"
        }
      ]
    },
    "unlockedPassiveSkillIds": [
      "fairy_pollen_passive_4"
    ],
    "unlockedActiveSkillIds": [
      "fairy_pollen_active_7",
      "fairy_pollen_active_9",
      "fairy_pollen_active_4",
      "fairy_pollen_active_8"
    ],
    "unlockedUltimateSkillIds": [],
    "creatureSkillPools": true
  },
  {
    "id": "fairy_thornling",
    "name": "Goblin",
    "rank": "D",
    "role": "melee",
    "race": "goblin",
    "raceSummonRequirement": "fairy",
    "creationRankRequirement": "D",
    "baseXP": 144,
    "bp": 60,
    "ap": 60,
    "hp": 29,
    "damage": 10,
    "size": 1.1,
    "icon": "⚔️",
    "elementalAffinity": "earth",
    "attackElement": "earth",
    "description": "D-rank goblin skirmisher of the Fairy lineage.",
    "baseStats": {
      "hp": 29,
      "damage": 10,
      "defense": 6,
      "magic": 2,
      "speed": 88,
      "accuracy": 70,
      "evasion": 55,
      "size": 1.1,
      "physicalResistance": 0.04,
      "magicalResistance": 0.12,
      "crafting": 0.2
    },
    "skills": [],
    "skillList": [
      "Briar Lash",
      "Thorn Coat"
    ],
    "playstyleTemplate": "rat",
    "physicalResistance": 0.04,
    "magicalResistance": 0.12,
    "crafting": 0.2,
    "skillPools": {
      "passive": [
        {
          "id": "fairy_thornling_passive_1",
          "name": "Earth Affinity",
          "type": "passive"
        },
        {
          "id": "fairy_thornling_passive_2",
          "name": "Goblin Constitution",
          "type": "passive"
        },
        {
          "id": "fairy_thornling_passive_3",
          "name": "Battle Instinct",
          "type": "passive"
        },
        {
          "id": "fairy_thornling_passive_4",
          "name": "Keen Awareness",
          "type": "passive"
        },
        {
          "id": "fairy_thornling_passive_5",
          "name": "Relentless Resolve",
          "type": "passive"
        }
      ],
      "active": [
        {
          "id": "fairy_thornling_active_1",
          "name": "Briar Lash",
          "type": "active"
        },
        {
          "id": "fairy_thornling_active_2",
          "name": "Thorn Coat",
          "type": "active"
        },
        {
          "id": "fairy_thornling_active_3",
          "name": "Rending Strike",
          "type": "active"
        },
        {
          "id": "fairy_thornling_active_4",
          "name": "Crushing Blow",
          "type": "active"
        },
        {
          "id": "fairy_thornling_active_5",
          "name": "Driving Assault",
          "type": "active"
        },
        {
          "id": "fairy_thornling_active_6",
          "name": "Sweeping Cleave",
          "type": "active"
        },
        {
          "id": "fairy_thornling_active_7",
          "name": "Relentless Rush",
          "type": "active"
        },
        {
          "id": "fairy_thornling_active_8",
          "name": "Guardbreaker",
          "type": "active"
        },
        {
          "id": "fairy_thornling_active_9",
          "name": "Savage Combo",
          "type": "active"
        },
        {
          "id": "fairy_thornling_active_10",
          "name": "Counterattack",
          "type": "active"
        }
      ],
      "ultimate": [
        {
          "id": "fairy_thornling_ultimate_1",
          "name": "Goblin: Worldsplitter",
          "type": "ultimate"
        },
        {
          "id": "fairy_thornling_ultimate_2",
          "name": "Apocalyptic Charge",
          "type": "ultimate"
        },
        {
          "id": "fairy_thornling_ultimate_3",
          "name": "Sovereign Execution",
          "type": "ultimate"
        },
        {
          "id": "fairy_thornling_ultimate_4",
          "name": "Cataclysmic Assault",
          "type": "ultimate"
        },
        {
          "id": "fairy_thornling_ultimate_5",
          "name": "Endless Onslaught",
          "type": "ultimate"
        }
      ]
    },
    "unlockedPassiveSkillIds": [
      "fairy_thornling_passive_1"
    ],
    "unlockedActiveSkillIds": [
      "fairy_thornling_active_7",
      "fairy_thornling_active_4",
      "fairy_thornling_active_1",
      "fairy_thornling_active_5"
    ],
    "unlockedUltimateSkillIds": [],
    "creatureSkillPools": true
  },
  {
    "id": "fairy_nymph",
    "name": "Nymph",
    "rank": "C",
    "role": "support",
    "race": "fairy",
    "raceSummonRequirement": "fairy",
    "creationRankRequirement": "C",
    "baseXP": 286,
    "bp": 100,
    "ap": 100,
    "hp": 36,
    "damage": 8,
    "size": 1.6,
    "icon": "✨",
    "elementalAffinity": "water",
    "attackElement": "water",
    "description": "C-rank nymph bound to the fairy lineage.",
    "baseStats": {
      "hp": 36,
      "damage": 8,
      "defense": 6,
      "magic": 22,
      "speed": 73,
      "accuracy": 77,
      "evasion": 43,
      "size": 1.6,
      "physicalResistance": 0.04,
      "magicalResistance": 0.12,
      "crafting": 0.2
    },
    "skills": [],
    "skillList": [
      "Tidal Grace",
      "Soothing Rain"
    ],
    "playstyleTemplate": "slime",
    "physicalResistance": 0.04,
    "magicalResistance": 0.12,
    "crafting": 0.2,
    "skillPools": {
      "passive": [
        {
          "id": "fairy_nymph_passive_1",
          "name": "Water Affinity",
          "type": "passive"
        },
        {
          "id": "fairy_nymph_passive_2",
          "name": "Nymph Constitution",
          "type": "passive"
        },
        {
          "id": "fairy_nymph_passive_3",
          "name": "Battle Instinct",
          "type": "passive"
        },
        {
          "id": "fairy_nymph_passive_4",
          "name": "Keen Awareness",
          "type": "passive"
        },
        {
          "id": "fairy_nymph_passive_5",
          "name": "Relentless Resolve",
          "type": "passive"
        }
      ],
      "active": [
        {
          "id": "fairy_nymph_active_1",
          "name": "Tidal Grace",
          "type": "active"
        },
        {
          "id": "fairy_nymph_active_2",
          "name": "Soothing Rain",
          "type": "active"
        },
        {
          "id": "fairy_nymph_active_3",
          "name": "Mending Pulse",
          "type": "active"
        },
        {
          "id": "fairy_nymph_active_4",
          "name": "Protective Ward",
          "type": "active"
        },
        {
          "id": "fairy_nymph_active_5",
          "name": "Battle Hymn",
          "type": "active"
        },
        {
          "id": "fairy_nymph_active_6",
          "name": "Cleansing Light",
          "type": "active"
        },
        {
          "id": "fairy_nymph_active_7",
          "name": "Empower Ally",
          "type": "active"
        },
        {
          "id": "fairy_nymph_active_8",
          "name": "Restorative Wave",
          "type": "active"
        },
        {
          "id": "fairy_nymph_active_9",
          "name": "Spirit Link",
          "type": "active"
        },
        {
          "id": "fairy_nymph_active_10",
          "name": "Sanctuary",
          "type": "active"
        }
      ],
      "ultimate": [
        {
          "id": "fairy_nymph_ultimate_1",
          "name": "Nymph: Miracle of the Ages",
          "type": "ultimate"
        },
        {
          "id": "fairy_nymph_ultimate_2",
          "name": "Ascendant Benediction",
          "type": "ultimate"
        },
        {
          "id": "fairy_nymph_ultimate_3",
          "name": "Celestial Renewal",
          "type": "ultimate"
        },
        {
          "id": "fairy_nymph_ultimate_4",
          "name": "Grand Communion",
          "type": "ultimate"
        },
        {
          "id": "fairy_nymph_ultimate_5",
          "name": "Worldward Sanctuary",
          "type": "ultimate"
        }
      ]
    },
    "unlockedPassiveSkillIds": [
      "fairy_nymph_passive_2"
    ],
    "unlockedActiveSkillIds": [
      "fairy_nymph_active_3",
      "fairy_nymph_active_7",
      "fairy_nymph_active_10",
      "fairy_nymph_active_6"
    ],
    "unlockedUltimateSkillIds": [],
    "creatureSkillPools": true
  },
  {
    "id": "fairy_gladeblade",
    "name": "Gladeblade",
    "rank": "C",
    "role": "melee",
    "race": "fairy",
    "raceSummonRequirement": "fairy",
    "creationRankRequirement": "C",
    "baseXP": 316,
    "bp": 120,
    "ap": 120,
    "hp": 43,
    "damage": 16,
    "size": 0.9,
    "icon": "⚔️",
    "elementalAffinity": "earth",
    "attackElement": "earth",
    "description": "C-rank gladeblade bound to the fairy lineage.",
    "baseStats": {
      "hp": 43,
      "damage": 16,
      "defense": 9,
      "magic": 3,
      "speed": 91,
      "accuracy": 71,
      "evasion": 56,
      "size": 0.9,
      "physicalResistance": 0.04,
      "magicalResistance": 0.12,
      "crafting": 0.2
    },
    "skills": [],
    "skillList": [
      "Petal Cut",
      "Dancing Step"
    ],
    "playstyleTemplate": "rat",
    "physicalResistance": 0.04,
    "magicalResistance": 0.12,
    "crafting": 0.2,
    "skillPools": {
      "passive": [
        {
          "id": "fairy_gladeblade_passive_1",
          "name": "Earth Affinity",
          "type": "passive"
        },
        {
          "id": "fairy_gladeblade_passive_2",
          "name": "Gladeblade Constitution",
          "type": "passive"
        },
        {
          "id": "fairy_gladeblade_passive_3",
          "name": "Battle Instinct",
          "type": "passive"
        },
        {
          "id": "fairy_gladeblade_passive_4",
          "name": "Keen Awareness",
          "type": "passive"
        },
        {
          "id": "fairy_gladeblade_passive_5",
          "name": "Relentless Resolve",
          "type": "passive"
        }
      ],
      "active": [
        {
          "id": "fairy_gladeblade_active_1",
          "name": "Petal Cut",
          "type": "active"
        },
        {
          "id": "fairy_gladeblade_active_2",
          "name": "Dancing Step",
          "type": "active"
        },
        {
          "id": "fairy_gladeblade_active_3",
          "name": "Rending Strike",
          "type": "active"
        },
        {
          "id": "fairy_gladeblade_active_4",
          "name": "Crushing Blow",
          "type": "active"
        },
        {
          "id": "fairy_gladeblade_active_5",
          "name": "Driving Assault",
          "type": "active"
        },
        {
          "id": "fairy_gladeblade_active_6",
          "name": "Sweeping Cleave",
          "type": "active"
        },
        {
          "id": "fairy_gladeblade_active_7",
          "name": "Relentless Rush",
          "type": "active"
        },
        {
          "id": "fairy_gladeblade_active_8",
          "name": "Guardbreaker",
          "type": "active"
        },
        {
          "id": "fairy_gladeblade_active_9",
          "name": "Savage Combo",
          "type": "active"
        },
        {
          "id": "fairy_gladeblade_active_10",
          "name": "Counterattack",
          "type": "active"
        }
      ],
      "ultimate": [
        {
          "id": "fairy_gladeblade_ultimate_1",
          "name": "Gladeblade: Worldsplitter",
          "type": "ultimate"
        },
        {
          "id": "fairy_gladeblade_ultimate_2",
          "name": "Apocalyptic Charge",
          "type": "ultimate"
        },
        {
          "id": "fairy_gladeblade_ultimate_3",
          "name": "Sovereign Execution",
          "type": "ultimate"
        },
        {
          "id": "fairy_gladeblade_ultimate_4",
          "name": "Cataclysmic Assault",
          "type": "ultimate"
        },
        {
          "id": "fairy_gladeblade_ultimate_5",
          "name": "Endless Onslaught",
          "type": "ultimate"
        }
      ]
    },
    "unlockedPassiveSkillIds": [
      "fairy_gladeblade_passive_2"
    ],
    "unlockedActiveSkillIds": [
      "fairy_gladeblade_active_3",
      "fairy_gladeblade_active_7",
      "fairy_gladeblade_active_6",
      "fairy_gladeblade_active_10"
    ],
    "unlockedUltimateSkillIds": [],
    "creatureSkillPools": true
  },
  {
    "id": "fairy_pixiearcher",
    "name": "Pixie Archer",
    "rank": "C",
    "role": "ranged",
    "race": "fairy",
    "raceSummonRequirement": "fairy",
    "creationRankRequirement": "C",
    "baseXP": 276,
    "bp": 160,
    "ap": 160,
    "hp": 31,
    "damage": 18,
    "size": 0.5,
    "icon": "🏹",
    "elementalAffinity": "air",
    "attackElement": "air",
    "description": "C-rank pixie archer bound to the fairy lineage.",
    "baseStats": {
      "hp": 31,
      "damage": 18,
      "defense": 4,
      "magic": 12,
      "speed": 103,
      "accuracy": 83,
      "evasion": 63,
      "size": 0.5,
      "physicalResistance": 0.04,
      "magicalResistance": 0.12,
      "crafting": 0.2
    },
    "skills": [],
    "skillList": [
      "Enchanted Arrow",
      "Gust Veil"
    ],
    "playstyleTemplate": "bat",
    "physicalResistance": 0.04,
    "magicalResistance": 0.12,
    "crafting": 0.2,
    "skillPools": {
      "passive": [
        {
          "id": "fairy_pixiearcher_passive_1",
          "name": "Air Affinity",
          "type": "passive"
        },
        {
          "id": "fairy_pixiearcher_passive_2",
          "name": "Pixie Archer Constitution",
          "type": "passive"
        },
        {
          "id": "fairy_pixiearcher_passive_3",
          "name": "Battle Instinct",
          "type": "passive"
        },
        {
          "id": "fairy_pixiearcher_passive_4",
          "name": "Keen Awareness",
          "type": "passive"
        },
        {
          "id": "fairy_pixiearcher_passive_5",
          "name": "Relentless Resolve",
          "type": "passive"
        }
      ],
      "active": [
        {
          "id": "fairy_pixiearcher_active_1",
          "name": "Enchanted Arrow",
          "type": "active"
        },
        {
          "id": "fairy_pixiearcher_active_2",
          "name": "Gust Veil",
          "type": "active"
        },
        {
          "id": "fairy_pixiearcher_active_3",
          "name": "Piercing Shot",
          "type": "active"
        },
        {
          "id": "fairy_pixiearcher_active_4",
          "name": "Rapid Volley",
          "type": "active"
        },
        {
          "id": "fairy_pixiearcher_active_5",
          "name": "Marked Target",
          "type": "active"
        },
        {
          "id": "fairy_pixiearcher_active_6",
          "name": "Suppressing Fire",
          "type": "active"
        },
        {
          "id": "fairy_pixiearcher_active_7",
          "name": "Focused Aim",
          "type": "active"
        },
        {
          "id": "fairy_pixiearcher_active_8",
          "name": "Elemental Bolt",
          "type": "active"
        },
        {
          "id": "fairy_pixiearcher_active_9",
          "name": "Scattershot",
          "type": "active"
        },
        {
          "id": "fairy_pixiearcher_active_10",
          "name": "Pinning Strike",
          "type": "active"
        }
      ],
      "ultimate": [
        {
          "id": "fairy_pixiearcher_ultimate_1",
          "name": "Pixie Archer: Starfall Barrage",
          "type": "ultimate"
        },
        {
          "id": "fairy_pixiearcher_ultimate_2",
          "name": "Horizon Piercer",
          "type": "ultimate"
        },
        {
          "id": "fairy_pixiearcher_ultimate_3",
          "name": "Tempest of Arrows",
          "type": "ultimate"
        },
        {
          "id": "fairy_pixiearcher_ultimate_4",
          "name": "Annihilation Volley",
          "type": "ultimate"
        },
        {
          "id": "fairy_pixiearcher_ultimate_5",
          "name": "Final Judgement",
          "type": "ultimate"
        }
      ]
    },
    "unlockedPassiveSkillIds": [
      "fairy_pixiearcher_passive_1"
    ],
    "unlockedActiveSkillIds": [
      "fairy_pixiearcher_active_10",
      "fairy_pixiearcher_active_9",
      "fairy_pixiearcher_active_7",
      "fairy_pixiearcher_active_3"
    ],
    "unlockedUltimateSkillIds": [],
    "creatureSkillPools": true
  },
  {
    "id": "fairy_guardian",
    "name": "Fae Guardian",
    "rank": "B",
    "role": "tank",
    "race": "fairy",
    "raceSummonRequirement": "fairy",
    "creationRankRequirement": "B",
    "baseXP": 615,
    "bp": 240,
    "ap": 240,
    "hp": 97,
    "damage": 18,
    "size": 1.8,
    "icon": "🛡️",
    "elementalAffinity": "light",
    "attackElement": "light",
    "description": "B-rank fae guardian bound to the fairy lineage.",
    "baseStats": {
      "hp": 97,
      "damage": 18,
      "defense": 27,
      "magic": 8,
      "speed": 58,
      "accuracy": 64,
      "evasion": 30,
      "size": 1.8,
      "physicalResistance": 0.04,
      "magicalResistance": 0.12,
      "crafting": 0.2
    },
    "skills": [],
    "skillList": [
      "Gossamer Aegis",
      "Radiant Bind"
    ],
    "playstyleTemplate": "orc",
    "physicalResistance": 0.04,
    "magicalResistance": 0.12,
    "crafting": 0.2,
    "skillPools": {
      "passive": [
        {
          "id": "fairy_guardian_passive_1",
          "name": "Light Affinity",
          "type": "passive"
        },
        {
          "id": "fairy_guardian_passive_2",
          "name": "Fae Guardian Constitution",
          "type": "passive"
        },
        {
          "id": "fairy_guardian_passive_3",
          "name": "Battle Instinct",
          "type": "passive"
        },
        {
          "id": "fairy_guardian_passive_4",
          "name": "Keen Awareness",
          "type": "passive"
        },
        {
          "id": "fairy_guardian_passive_5",
          "name": "Relentless Resolve",
          "type": "passive"
        }
      ],
      "active": [
        {
          "id": "fairy_guardian_active_1",
          "name": "Gossamer Aegis",
          "type": "active"
        },
        {
          "id": "fairy_guardian_active_2",
          "name": "Radiant Bind",
          "type": "active"
        },
        {
          "id": "fairy_guardian_active_3",
          "name": "Shield Bash",
          "type": "active"
        },
        {
          "id": "fairy_guardian_active_4",
          "name": "Iron Guard",
          "type": "active"
        },
        {
          "id": "fairy_guardian_active_5",
          "name": "Taunting Roar",
          "type": "active"
        },
        {
          "id": "fairy_guardian_active_6",
          "name": "Bulwark Stance",
          "type": "active"
        },
        {
          "id": "fairy_guardian_active_7",
          "name": "Counter Slam",
          "type": "active"
        },
        {
          "id": "fairy_guardian_active_8",
          "name": "Fortify",
          "type": "active"
        },
        {
          "id": "fairy_guardian_active_9",
          "name": "Intercept",
          "type": "active"
        },
        {
          "id": "fairy_guardian_active_10",
          "name": "Earthshaker",
          "type": "active"
        }
      ],
      "ultimate": [
        {
          "id": "fairy_guardian_ultimate_1",
          "name": "Fae Guardian: Unbreakable Citadel",
          "type": "ultimate"
        },
        {
          "id": "fairy_guardian_ultimate_2",
          "name": "Mountain's Wrath",
          "type": "ultimate"
        },
        {
          "id": "fairy_guardian_ultimate_3",
          "name": "Eternal Aegis",
          "type": "ultimate"
        },
        {
          "id": "fairy_guardian_ultimate_4",
          "name": "Titan's Reprisal",
          "type": "ultimate"
        },
        {
          "id": "fairy_guardian_ultimate_5",
          "name": "Last Bastion",
          "type": "ultimate"
        }
      ]
    },
    "unlockedPassiveSkillIds": [
      "fairy_guardian_passive_5"
    ],
    "unlockedActiveSkillIds": [
      "fairy_guardian_active_4",
      "fairy_guardian_active_5",
      "fairy_guardian_active_9",
      "fairy_guardian_active_3"
    ],
    "unlockedUltimateSkillIds": [],
    "creatureSkillPools": true
  },
  {
    "id": "fairy_hexer",
    "name": "Hollow Hexer",
    "rank": "B",
    "role": "ranged",
    "race": "fairy",
    "raceSummonRequirement": "fairy",
    "creationRankRequirement": "B",
    "baseXP": 577,
    "bp": 280,
    "ap": 280,
    "hp": 45,
    "damage": 27,
    "size": 1.6,
    "icon": "🏹",
    "elementalAffinity": "dark",
    "attackElement": "dark",
    "description": "B-rank hollow hexer bound to the fairy lineage.",
    "baseStats": {
      "hp": 45,
      "damage": 27,
      "defense": 6,
      "magic": 17,
      "speed": 106,
      "accuracy": 84,
      "evasion": 64,
      "size": 1.6,
      "physicalResistance": 0.04,
      "magicalResistance": 0.12,
      "crafting": 0.2
    },
    "skills": [],
    "skillList": [
      "Hex Bolt",
      "Nightmare Dust"
    ],
    "playstyleTemplate": "bat",
    "physicalResistance": 0.04,
    "magicalResistance": 0.12,
    "crafting": 0.2,
    "skillPools": {
      "passive": [
        {
          "id": "fairy_hexer_passive_1",
          "name": "Dark Affinity",
          "type": "passive"
        },
        {
          "id": "fairy_hexer_passive_2",
          "name": "Hollow Hexer Constitution",
          "type": "passive"
        },
        {
          "id": "fairy_hexer_passive_3",
          "name": "Battle Instinct",
          "type": "passive"
        },
        {
          "id": "fairy_hexer_passive_4",
          "name": "Keen Awareness",
          "type": "passive"
        },
        {
          "id": "fairy_hexer_passive_5",
          "name": "Relentless Resolve",
          "type": "passive"
        }
      ],
      "active": [
        {
          "id": "fairy_hexer_active_1",
          "name": "Hex Bolt",
          "type": "active"
        },
        {
          "id": "fairy_hexer_active_2",
          "name": "Nightmare Dust",
          "type": "active"
        },
        {
          "id": "fairy_hexer_active_3",
          "name": "Piercing Shot",
          "type": "active"
        },
        {
          "id": "fairy_hexer_active_4",
          "name": "Rapid Volley",
          "type": "active"
        },
        {
          "id": "fairy_hexer_active_5",
          "name": "Marked Target",
          "type": "active"
        },
        {
          "id": "fairy_hexer_active_6",
          "name": "Suppressing Fire",
          "type": "active"
        },
        {
          "id": "fairy_hexer_active_7",
          "name": "Focused Aim",
          "type": "active"
        },
        {
          "id": "fairy_hexer_active_8",
          "name": "Elemental Bolt",
          "type": "active"
        },
        {
          "id": "fairy_hexer_active_9",
          "name": "Scattershot",
          "type": "active"
        },
        {
          "id": "fairy_hexer_active_10",
          "name": "Pinning Strike",
          "type": "active"
        }
      ],
      "ultimate": [
        {
          "id": "fairy_hexer_ultimate_1",
          "name": "Hollow Hexer: Starfall Barrage",
          "type": "ultimate"
        },
        {
          "id": "fairy_hexer_ultimate_2",
          "name": "Horizon Piercer",
          "type": "ultimate"
        },
        {
          "id": "fairy_hexer_ultimate_3",
          "name": "Tempest of Arrows",
          "type": "ultimate"
        },
        {
          "id": "fairy_hexer_ultimate_4",
          "name": "Annihilation Volley",
          "type": "ultimate"
        },
        {
          "id": "fairy_hexer_ultimate_5",
          "name": "Final Judgement",
          "type": "ultimate"
        }
      ]
    },
    "unlockedPassiveSkillIds": [
      "fairy_hexer_passive_4"
    ],
    "unlockedActiveSkillIds": [
      "fairy_hexer_active_7",
      "fairy_hexer_active_1",
      "fairy_hexer_active_9",
      "fairy_hexer_active_4"
    ],
    "unlockedUltimateSkillIds": [],
    "creatureSkillPools": true
  },
  {
    "id": "fairy_queenknight",
    "name": "Queen's Knight",
    "rank": "A",
    "role": "melee",
    "race": "fairy",
    "raceSummonRequirement": "fairy",
    "creationRankRequirement": "A",
    "baseXP": 1046,
    "bp": 400,
    "ap": 400,
    "hp": 93,
    "damage": 32,
    "size": 2,
    "icon": "⚔️",
    "elementalAffinity": "light",
    "attackElement": "light",
    "description": "A-rank queen's knight bound to the fairy lineage.",
    "baseStats": {
      "hp": 93,
      "damage": 32,
      "defense": 19,
      "magic": 7,
      "speed": 99,
      "accuracy": 74,
      "evasion": 59,
      "size": 2,
      "physicalResistance": 0.04,
      "magicalResistance": 0.12,
      "crafting": 0.2
    },
    "skills": [],
    "skillList": [
      "Courtly Challenge",
      "Dawnblade"
    ],
    "playstyleTemplate": "rat",
    "physicalResistance": 0.04,
    "magicalResistance": 0.12,
    "crafting": 0.2,
    "skillPools": {
      "passive": [
        {
          "id": "fairy_queenknight_passive_1",
          "name": "Light Affinity",
          "type": "passive"
        },
        {
          "id": "fairy_queenknight_passive_2",
          "name": "Queen's Knight Constitution",
          "type": "passive"
        },
        {
          "id": "fairy_queenknight_passive_3",
          "name": "Battle Instinct",
          "type": "passive"
        },
        {
          "id": "fairy_queenknight_passive_4",
          "name": "Keen Awareness",
          "type": "passive"
        },
        {
          "id": "fairy_queenknight_passive_5",
          "name": "Relentless Resolve",
          "type": "passive"
        }
      ],
      "active": [
        {
          "id": "fairy_queenknight_active_1",
          "name": "Courtly Challenge",
          "type": "active"
        },
        {
          "id": "fairy_queenknight_active_2",
          "name": "Dawnblade",
          "type": "active"
        },
        {
          "id": "fairy_queenknight_active_3",
          "name": "Rending Strike",
          "type": "active"
        },
        {
          "id": "fairy_queenknight_active_4",
          "name": "Crushing Blow",
          "type": "active"
        },
        {
          "id": "fairy_queenknight_active_5",
          "name": "Driving Assault",
          "type": "active"
        },
        {
          "id": "fairy_queenknight_active_6",
          "name": "Sweeping Cleave",
          "type": "active"
        },
        {
          "id": "fairy_queenknight_active_7",
          "name": "Relentless Rush",
          "type": "active"
        },
        {
          "id": "fairy_queenknight_active_8",
          "name": "Guardbreaker",
          "type": "active"
        },
        {
          "id": "fairy_queenknight_active_9",
          "name": "Savage Combo",
          "type": "active"
        },
        {
          "id": "fairy_queenknight_active_10",
          "name": "Counterattack",
          "type": "active"
        }
      ],
      "ultimate": [
        {
          "id": "fairy_queenknight_ultimate_1",
          "name": "Queen's Knight: Worldsplitter",
          "type": "ultimate"
        },
        {
          "id": "fairy_queenknight_ultimate_2",
          "name": "Apocalyptic Charge",
          "type": "ultimate"
        },
        {
          "id": "fairy_queenknight_ultimate_3",
          "name": "Sovereign Execution",
          "type": "ultimate"
        },
        {
          "id": "fairy_queenknight_ultimate_4",
          "name": "Cataclysmic Assault",
          "type": "ultimate"
        },
        {
          "id": "fairy_queenknight_ultimate_5",
          "name": "Endless Onslaught",
          "type": "ultimate"
        }
      ]
    },
    "unlockedPassiveSkillIds": [
      "fairy_queenknight_passive_1"
    ],
    "unlockedActiveSkillIds": [
      "fairy_queenknight_active_3",
      "fairy_queenknight_active_2",
      "fairy_queenknight_active_7",
      "fairy_queenknight_active_5"
    ],
    "unlockedUltimateSkillIds": [],
    "creatureSkillPools": true
  },
  {
    "id": "fairy_archdruid",
    "name": "Archdruid",
    "rank": "A",
    "role": "support",
    "race": "fairy",
    "raceSummonRequirement": "fairy",
    "creationRankRequirement": "A",
    "baseXP": 855,
    "bp": 480,
    "ap": 480,
    "hp": 75,
    "damage": 17,
    "size": 1.4,
    "icon": "✨",
    "elementalAffinity": "earth",
    "attackElement": "earth",
    "description": "A-rank archdruid bound to the fairy lineage.",
    "baseStats": {
      "hp": 75,
      "damage": 17,
      "defense": 14,
      "magic": 47,
      "speed": 81,
      "accuracy": 80,
      "evasion": 46,
      "size": 1.4,
      "physicalResistance": 0.04,
      "magicalResistance": 0.12,
      "crafting": 0.2
    },
    "skills": [],
    "skillList": [
      "Wildheart Renewal",
      "Verdant Prison"
    ],
    "playstyleTemplate": "slime",
    "physicalResistance": 0.04,
    "magicalResistance": 0.12,
    "crafting": 0.2,
    "skillPools": {
      "passive": [
        {
          "id": "fairy_archdruid_passive_1",
          "name": "Earth Affinity",
          "type": "passive"
        },
        {
          "id": "fairy_archdruid_passive_2",
          "name": "Archdruid Constitution",
          "type": "passive"
        },
        {
          "id": "fairy_archdruid_passive_3",
          "name": "Battle Instinct",
          "type": "passive"
        },
        {
          "id": "fairy_archdruid_passive_4",
          "name": "Keen Awareness",
          "type": "passive"
        },
        {
          "id": "fairy_archdruid_passive_5",
          "name": "Relentless Resolve",
          "type": "passive"
        }
      ],
      "active": [
        {
          "id": "fairy_archdruid_active_1",
          "name": "Wildheart Renewal",
          "type": "active"
        },
        {
          "id": "fairy_archdruid_active_2",
          "name": "Verdant Prison",
          "type": "active"
        },
        {
          "id": "fairy_archdruid_active_3",
          "name": "Mending Pulse",
          "type": "active"
        },
        {
          "id": "fairy_archdruid_active_4",
          "name": "Protective Ward",
          "type": "active"
        },
        {
          "id": "fairy_archdruid_active_5",
          "name": "Battle Hymn",
          "type": "active"
        },
        {
          "id": "fairy_archdruid_active_6",
          "name": "Cleansing Light",
          "type": "active"
        },
        {
          "id": "fairy_archdruid_active_7",
          "name": "Empower Ally",
          "type": "active"
        },
        {
          "id": "fairy_archdruid_active_8",
          "name": "Restorative Wave",
          "type": "active"
        },
        {
          "id": "fairy_archdruid_active_9",
          "name": "Spirit Link",
          "type": "active"
        },
        {
          "id": "fairy_archdruid_active_10",
          "name": "Sanctuary",
          "type": "active"
        }
      ],
      "ultimate": [
        {
          "id": "fairy_archdruid_ultimate_1",
          "name": "Archdruid: Miracle of the Ages",
          "type": "ultimate"
        },
        {
          "id": "fairy_archdruid_ultimate_2",
          "name": "Ascendant Benediction",
          "type": "ultimate"
        },
        {
          "id": "fairy_archdruid_ultimate_3",
          "name": "Celestial Renewal",
          "type": "ultimate"
        },
        {
          "id": "fairy_archdruid_ultimate_4",
          "name": "Grand Communion",
          "type": "ultimate"
        },
        {
          "id": "fairy_archdruid_ultimate_5",
          "name": "Worldward Sanctuary",
          "type": "ultimate"
        }
      ]
    },
    "unlockedPassiveSkillIds": [
      "fairy_archdruid_passive_5"
    ],
    "unlockedActiveSkillIds": [
      "fairy_archdruid_active_9",
      "fairy_archdruid_active_4",
      "fairy_archdruid_active_8",
      "fairy_archdruid_active_5"
    ],
    "unlockedUltimateSkillIds": [],
    "creatureSkillPools": true
  },
  {
    "id": "fairy_highqueen",
    "name": "High Fae Queen",
    "rank": "S",
    "role": "support",
    "race": "fairy",
    "raceSummonRequirement": "fairy",
    "creationRankRequirement": "S",
    "baseXP": 1442,
    "bp": 700,
    "ap": 700,
    "hp": 106,
    "damage": 25,
    "size": 2.1,
    "icon": "✨",
    "elementalAffinity": "light",
    "attackElement": "light",
    "description": "S-rank high fae queen bound to the fairy lineage.",
    "baseStats": {
      "hp": 106,
      "damage": 25,
      "defense": 19,
      "magic": 66,
      "speed": 87,
      "accuracy": 83,
      "evasion": 49,
      "size": 2.1,
      "physicalResistance": 0.04,
      "magicalResistance": 0.12,
      "crafting": 0.2
    },
    "skills": [],
    "skillList": [
      "Sovereign Glamour",
      "Eternal Spring"
    ],
    "playstyleTemplate": "slime",
    "physicalResistance": 0.04,
    "magicalResistance": 0.12,
    "crafting": 0.2,
    "skillPools": {
      "passive": [
        {
          "id": "fairy_highqueen_passive_1",
          "name": "Light Affinity",
          "type": "passive"
        },
        {
          "id": "fairy_highqueen_passive_2",
          "name": "High Fae Queen Constitution",
          "type": "passive"
        },
        {
          "id": "fairy_highqueen_passive_3",
          "name": "Battle Instinct",
          "type": "passive"
        },
        {
          "id": "fairy_highqueen_passive_4",
          "name": "Keen Awareness",
          "type": "passive"
        },
        {
          "id": "fairy_highqueen_passive_5",
          "name": "Relentless Resolve",
          "type": "passive"
        }
      ],
      "active": [
        {
          "id": "fairy_highqueen_active_1",
          "name": "Sovereign Glamour",
          "type": "active"
        },
        {
          "id": "fairy_highqueen_active_2",
          "name": "Eternal Spring",
          "type": "active"
        },
        {
          "id": "fairy_highqueen_active_3",
          "name": "Mending Pulse",
          "type": "active"
        },
        {
          "id": "fairy_highqueen_active_4",
          "name": "Protective Ward",
          "type": "active"
        },
        {
          "id": "fairy_highqueen_active_5",
          "name": "Battle Hymn",
          "type": "active"
        },
        {
          "id": "fairy_highqueen_active_6",
          "name": "Cleansing Light",
          "type": "active"
        },
        {
          "id": "fairy_highqueen_active_7",
          "name": "Empower Ally",
          "type": "active"
        },
        {
          "id": "fairy_highqueen_active_8",
          "name": "Restorative Wave",
          "type": "active"
        },
        {
          "id": "fairy_highqueen_active_9",
          "name": "Spirit Link",
          "type": "active"
        },
        {
          "id": "fairy_highqueen_active_10",
          "name": "Sanctuary",
          "type": "active"
        }
      ],
      "ultimate": [
        {
          "id": "fairy_highqueen_ultimate_1",
          "name": "High Fae Queen: Miracle of the Ages",
          "type": "ultimate"
        },
        {
          "id": "fairy_highqueen_ultimate_2",
          "name": "Ascendant Benediction",
          "type": "ultimate"
        },
        {
          "id": "fairy_highqueen_ultimate_3",
          "name": "Celestial Renewal",
          "type": "ultimate"
        },
        {
          "id": "fairy_highqueen_ultimate_4",
          "name": "Grand Communion",
          "type": "ultimate"
        },
        {
          "id": "fairy_highqueen_ultimate_5",
          "name": "Worldward Sanctuary",
          "type": "ultimate"
        }
      ]
    },
    "unlockedPassiveSkillIds": [
      "fairy_highqueen_passive_5"
    ],
    "unlockedActiveSkillIds": [
      "fairy_highqueen_active_1",
      "fairy_highqueen_active_9",
      "fairy_highqueen_active_5",
      "fairy_highqueen_active_10"
    ],
    "unlockedUltimateSkillIds": [],
    "creatureSkillPools": true
  },
  {
    "id": "fairy_wildhunt",
    "name": "Wild Hunt Sovereign",
    "rank": "S",
    "role": "melee",
    "race": "fairy",
    "raceSummonRequirement": "fairy",
    "creationRankRequirement": "S",
    "baseXP": 1827,
    "bp": 850,
    "ap": 850,
    "hp": 130,
    "damage": 46,
    "size": 3.8,
    "icon": "⚔️",
    "elementalAffinity": "air",
    "attackElement": "air",
    "description": "S-rank wild hunt sovereign bound to the fairy lineage.",
    "baseStats": {
      "hp": 130,
      "damage": 46,
      "defense": 26,
      "magic": 10,
      "speed": 105,
      "accuracy": 77,
      "evasion": 62,
      "size": 3.8,
      "physicalResistance": 0.04,
      "magicalResistance": 0.12,
      "crafting": 0.2
    },
    "skills": [],
    "skillList": [
      "Hunt of a Thousand Wings",
      "Tempest Crown"
    ],
    "playstyleTemplate": "rat",
    "physicalResistance": 0.04,
    "magicalResistance": 0.12,
    "crafting": 0.2,
    "skillPools": {
      "passive": [
        {
          "id": "fairy_wildhunt_passive_1",
          "name": "Air Affinity",
          "type": "passive"
        },
        {
          "id": "fairy_wildhunt_passive_2",
          "name": "Wild Hunt Sovereign Constitution",
          "type": "passive"
        },
        {
          "id": "fairy_wildhunt_passive_3",
          "name": "Battle Instinct",
          "type": "passive"
        },
        {
          "id": "fairy_wildhunt_passive_4",
          "name": "Keen Awareness",
          "type": "passive"
        },
        {
          "id": "fairy_wildhunt_passive_5",
          "name": "Relentless Resolve",
          "type": "passive"
        }
      ],
      "active": [
        {
          "id": "fairy_wildhunt_active_1",
          "name": "Hunt of a Thousand Wings",
          "type": "active"
        },
        {
          "id": "fairy_wildhunt_active_2",
          "name": "Tempest Crown",
          "type": "active"
        },
        {
          "id": "fairy_wildhunt_active_3",
          "name": "Rending Strike",
          "type": "active"
        },
        {
          "id": "fairy_wildhunt_active_4",
          "name": "Crushing Blow",
          "type": "active"
        },
        {
          "id": "fairy_wildhunt_active_5",
          "name": "Driving Assault",
          "type": "active"
        },
        {
          "id": "fairy_wildhunt_active_6",
          "name": "Sweeping Cleave",
          "type": "active"
        },
        {
          "id": "fairy_wildhunt_active_7",
          "name": "Relentless Rush",
          "type": "active"
        },
        {
          "id": "fairy_wildhunt_active_8",
          "name": "Guardbreaker",
          "type": "active"
        },
        {
          "id": "fairy_wildhunt_active_9",
          "name": "Savage Combo",
          "type": "active"
        },
        {
          "id": "fairy_wildhunt_active_10",
          "name": "Counterattack",
          "type": "active"
        }
      ],
      "ultimate": [
        {
          "id": "fairy_wildhunt_ultimate_1",
          "name": "Wild Hunt Sovereign: Worldsplitter",
          "type": "ultimate"
        },
        {
          "id": "fairy_wildhunt_ultimate_2",
          "name": "Apocalyptic Charge",
          "type": "ultimate"
        },
        {
          "id": "fairy_wildhunt_ultimate_3",
          "name": "Sovereign Execution",
          "type": "ultimate"
        },
        {
          "id": "fairy_wildhunt_ultimate_4",
          "name": "Cataclysmic Assault",
          "type": "ultimate"
        },
        {
          "id": "fairy_wildhunt_ultimate_5",
          "name": "Endless Onslaught",
          "type": "ultimate"
        }
      ]
    },
    "unlockedPassiveSkillIds": [
      "fairy_wildhunt_passive_2"
    ],
    "unlockedActiveSkillIds": [
      "fairy_wildhunt_active_6",
      "fairy_wildhunt_active_2",
      "fairy_wildhunt_active_9",
      "fairy_wildhunt_active_3"
    ],
    "unlockedUltimateSkillIds": [],
    "creatureSkillPools": true
  },
  {
    "id": "vampiric_bat",
    "name": "Giant Bat",
    "rank": "E",
    "role": "ranged",
    "race": "beast",
    "raceSummonRequirement": "vampiric",
    "creationRankRequirement": "E",
    "baseXP": 47,
    "bp": 10,
    "ap": 10,
    "hp": 23,
    "damage": 10,
    "size": 1.1,
    "icon": "🏹",
    "elementalAffinity": "dark",
    "attackElement": "dark",
    "description": "E-rank giant bat bound to the vampiric lineage.",
    "baseStats": {
      "hp": 23,
      "damage": 10,
      "defense": 3,
      "magic": 6,
      "speed": 68,
      "accuracy": 82,
      "evasion": 62,
      "size": 1.1,
      "physicalResistance": 0.12,
      "magicalResistance": 0.12,
      "crafting": 0.25
    },
    "skills": [],
    "skillList": [
      "Blood Dart",
      "Night Flight"
    ],
    "playstyleTemplate": "bat",
    "physicalResistance": 0.12,
    "magicalResistance": 0.12,
    "crafting": 0.25,
    "skillPools": {
      "passive": [
        {
          "id": "vampiric_bat_passive_1",
          "name": "Dark Affinity",
          "type": "passive"
        },
        {
          "id": "vampiric_bat_passive_2",
          "name": "Giant Bat Constitution",
          "type": "passive"
        },
        {
          "id": "vampiric_bat_passive_3",
          "name": "Battle Instinct",
          "type": "passive"
        },
        {
          "id": "vampiric_bat_passive_4",
          "name": "Keen Awareness",
          "type": "passive"
        },
        {
          "id": "vampiric_bat_passive_5",
          "name": "Relentless Resolve",
          "type": "passive"
        }
      ],
      "active": [
        {
          "id": "vampiric_bat_active_1",
          "name": "Blood Dart",
          "type": "active"
        },
        {
          "id": "vampiric_bat_active_2",
          "name": "Night Flight",
          "type": "active"
        },
        {
          "id": "vampiric_bat_active_3",
          "name": "Piercing Shot",
          "type": "active"
        },
        {
          "id": "vampiric_bat_active_4",
          "name": "Rapid Volley",
          "type": "active"
        },
        {
          "id": "vampiric_bat_active_5",
          "name": "Marked Target",
          "type": "active"
        },
        {
          "id": "vampiric_bat_active_6",
          "name": "Suppressing Fire",
          "type": "active"
        },
        {
          "id": "vampiric_bat_active_7",
          "name": "Focused Aim",
          "type": "active"
        },
        {
          "id": "vampiric_bat_active_8",
          "name": "Elemental Bolt",
          "type": "active"
        },
        {
          "id": "vampiric_bat_active_9",
          "name": "Scattershot",
          "type": "active"
        },
        {
          "id": "vampiric_bat_active_10",
          "name": "Pinning Strike",
          "type": "active"
        }
      ],
      "ultimate": [
        {
          "id": "vampiric_bat_ultimate_1",
          "name": "Giant Bat: Starfall Barrage",
          "type": "ultimate"
        },
        {
          "id": "vampiric_bat_ultimate_2",
          "name": "Horizon Piercer",
          "type": "ultimate"
        },
        {
          "id": "vampiric_bat_ultimate_3",
          "name": "Tempest of Arrows",
          "type": "ultimate"
        },
        {
          "id": "vampiric_bat_ultimate_4",
          "name": "Annihilation Volley",
          "type": "ultimate"
        },
        {
          "id": "vampiric_bat_ultimate_5",
          "name": "Final Judgement",
          "type": "ultimate"
        }
      ]
    },
    "unlockedPassiveSkillIds": [
      "vampiric_bat_passive_3"
    ],
    "unlockedActiveSkillIds": [
      "vampiric_bat_active_4",
      "vampiric_bat_active_6",
      "vampiric_bat_active_3",
      "vampiric_bat_active_10"
    ],
    "unlockedUltimateSkillIds": [],
    "creatureSkillPools": true
  },
  {
    "id": "vampiric_ghoul",
    "name": "Ghoul",
    "rank": "D",
    "role": "melee",
    "race": "undead",
    "raceSummonRequirement": "vampiric",
    "creationRankRequirement": "D",
    "baseXP": 150,
    "bp": 20,
    "ap": 20,
    "hp": 40,
    "damage": 11,
    "size": 1.7,
    "icon": "⚔️",
    "elementalAffinity": "dark",
    "attackElement": "dark",
    "description": "D-rank ghoul bound to the vampiric lineage.",
    "baseStats": {
      "hp": 40,
      "damage": 11,
      "defense": 8,
      "magic": 2,
      "speed": 60,
      "accuracy": 70,
      "evasion": 55,
      "size": 1.7,
      "physicalResistance": 0.12,
      "magicalResistance": 0.12,
      "crafting": 0.25
    },
    "skills": [],
    "skillList": [
      "Grave Claw",
      "Consume Flesh"
    ],
    "playstyleTemplate": "rat",
    "physicalResistance": 0.12,
    "magicalResistance": 0.12,
    "crafting": 0.25,
    "skillPools": {
      "passive": [
        {
          "id": "vampiric_ghoul_passive_1",
          "name": "Dark Affinity",
          "type": "passive"
        },
        {
          "id": "vampiric_ghoul_passive_2",
          "name": "Ghoul Constitution",
          "type": "passive"
        },
        {
          "id": "vampiric_ghoul_passive_3",
          "name": "Battle Instinct",
          "type": "passive"
        },
        {
          "id": "vampiric_ghoul_passive_4",
          "name": "Keen Awareness",
          "type": "passive"
        },
        {
          "id": "vampiric_ghoul_passive_5",
          "name": "Relentless Resolve",
          "type": "passive"
        }
      ],
      "active": [
        {
          "id": "vampiric_ghoul_active_1",
          "name": "Grave Claw",
          "type": "active"
        },
        {
          "id": "vampiric_ghoul_active_2",
          "name": "Consume Flesh",
          "type": "active"
        },
        {
          "id": "vampiric_ghoul_active_3",
          "name": "Rending Strike",
          "type": "active"
        },
        {
          "id": "vampiric_ghoul_active_4",
          "name": "Crushing Blow",
          "type": "active"
        },
        {
          "id": "vampiric_ghoul_active_5",
          "name": "Driving Assault",
          "type": "active"
        },
        {
          "id": "vampiric_ghoul_active_6",
          "name": "Sweeping Cleave",
          "type": "active"
        },
        {
          "id": "vampiric_ghoul_active_7",
          "name": "Relentless Rush",
          "type": "active"
        },
        {
          "id": "vampiric_ghoul_active_8",
          "name": "Guardbreaker",
          "type": "active"
        },
        {
          "id": "vampiric_ghoul_active_9",
          "name": "Savage Combo",
          "type": "active"
        },
        {
          "id": "vampiric_ghoul_active_10",
          "name": "Counterattack",
          "type": "active"
        }
      ],
      "ultimate": [
        {
          "id": "vampiric_ghoul_ultimate_1",
          "name": "Ghoul: Worldsplitter",
          "type": "ultimate"
        },
        {
          "id": "vampiric_ghoul_ultimate_2",
          "name": "Apocalyptic Charge",
          "type": "ultimate"
        },
        {
          "id": "vampiric_ghoul_ultimate_3",
          "name": "Sovereign Execution",
          "type": "ultimate"
        },
        {
          "id": "vampiric_ghoul_ultimate_4",
          "name": "Cataclysmic Assault",
          "type": "ultimate"
        },
        {
          "id": "vampiric_ghoul_ultimate_5",
          "name": "Endless Onslaught",
          "type": "ultimate"
        }
      ]
    },
    "unlockedPassiveSkillIds": [
      "vampiric_ghoul_passive_3"
    ],
    "unlockedActiveSkillIds": [
      "vampiric_ghoul_active_8",
      "vampiric_ghoul_active_5",
      "vampiric_ghoul_active_4",
      "vampiric_ghoul_active_7"
    ],
    "unlockedUltimateSkillIds": [],
    "creatureSkillPools": true
  },
  {
    "id": "vampiric_lycanthrope",
    "name": "Lycanthrope",
    "rank": "D",
    "role": "melee",
    "race": "ancient_human",
    "raceSummonRequirement": "vampiric",
    "creationRankRequirement": "D",
    "baseXP": 155,
    "bp": 60,
    "ap": 60,
    "hp": 40,
    "damage": 11,
    "size": 2.1,
    "icon": "⚔️",
    "elementalAffinity": "dark",
    "attackElement": "dark",
    "description": "D-rank lycanthrope bound to the vampiric lineage.",
    "baseStats": {
      "hp": 40,
      "damage": 11,
      "defense": 8,
      "magic": 2,
      "speed": 60,
      "accuracy": 70,
      "evasion": 55,
      "size": 2.1,
      "physicalResistance": 0.12,
      "magicalResistance": 0.12,
      "crafting": 0.25
    },
    "skills": [],
    "skillList": [
      "Lunar Rend",
      "Predator's Leap"
    ],
    "playstyleTemplate": "rat",
    "physicalResistance": 0.12,
    "magicalResistance": 0.12,
    "crafting": 0.25,
    "skillPools": {
      "passive": [
        {
          "id": "vampiric_lycanthrope_passive_1",
          "name": "Dark Affinity",
          "type": "passive"
        },
        {
          "id": "vampiric_lycanthrope_passive_2",
          "name": "Lycanthrope Constitution",
          "type": "passive"
        },
        {
          "id": "vampiric_lycanthrope_passive_3",
          "name": "Battle Instinct",
          "type": "passive"
        },
        {
          "id": "vampiric_lycanthrope_passive_4",
          "name": "Keen Awareness",
          "type": "passive"
        },
        {
          "id": "vampiric_lycanthrope_passive_5",
          "name": "Relentless Resolve",
          "type": "passive"
        }
      ],
      "active": [
        {
          "id": "vampiric_lycanthrope_active_1",
          "name": "Lunar Rend",
          "type": "active"
        },
        {
          "id": "vampiric_lycanthrope_active_2",
          "name": "Predator's Leap",
          "type": "active"
        },
        {
          "id": "vampiric_lycanthrope_active_3",
          "name": "Rending Strike",
          "type": "active"
        },
        {
          "id": "vampiric_lycanthrope_active_4",
          "name": "Crushing Blow",
          "type": "active"
        },
        {
          "id": "vampiric_lycanthrope_active_5",
          "name": "Driving Assault",
          "type": "active"
        },
        {
          "id": "vampiric_lycanthrope_active_6",
          "name": "Sweeping Cleave",
          "type": "active"
        },
        {
          "id": "vampiric_lycanthrope_active_7",
          "name": "Relentless Rush",
          "type": "active"
        },
        {
          "id": "vampiric_lycanthrope_active_8",
          "name": "Guardbreaker",
          "type": "active"
        },
        {
          "id": "vampiric_lycanthrope_active_9",
          "name": "Savage Combo",
          "type": "active"
        },
        {
          "id": "vampiric_lycanthrope_active_10",
          "name": "Counterattack",
          "type": "active"
        }
      ],
      "ultimate": [
        {
          "id": "vampiric_lycanthrope_ultimate_1",
          "name": "Lycanthrope: Worldsplitter",
          "type": "ultimate"
        },
        {
          "id": "vampiric_lycanthrope_ultimate_2",
          "name": "Apocalyptic Charge",
          "type": "ultimate"
        },
        {
          "id": "vampiric_lycanthrope_ultimate_3",
          "name": "Sovereign Execution",
          "type": "ultimate"
        },
        {
          "id": "vampiric_lycanthrope_ultimate_4",
          "name": "Cataclysmic Assault",
          "type": "ultimate"
        },
        {
          "id": "vampiric_lycanthrope_ultimate_5",
          "name": "Endless Onslaught",
          "type": "ultimate"
        }
      ]
    },
    "unlockedPassiveSkillIds": [
      "vampiric_lycanthrope_passive_5"
    ],
    "unlockedActiveSkillIds": [
      "vampiric_lycanthrope_active_1",
      "vampiric_lycanthrope_active_3",
      "vampiric_lycanthrope_active_2",
      "vampiric_lycanthrope_active_7"
    ],
    "unlockedUltimateSkillIds": [],
    "creatureSkillPools": true
  },
  {
    "id": "vampiric_lilim",
    "name": "Lilim",
    "rank": "C",
    "role": "support",
    "race": "demon",
    "raceSummonRequirement": "vampiric",
    "creationRankRequirement": "C",
    "baseXP": 303,
    "bp": 100,
    "ap": 100,
    "hp": 49,
    "damage": 9,
    "size": 1.1,
    "icon": "✨",
    "elementalAffinity": "dark",
    "attackElement": "dark",
    "description": "C-rank lilim bound to the vampiric lineage.",
    "baseStats": {
      "hp": 49,
      "damage": 9,
      "defense": 9,
      "magic": 20,
      "speed": 50,
      "accuracy": 77,
      "evasion": 43,
      "size": 1.1,
      "physicalResistance": 0.12,
      "magicalResistance": 0.12,
      "crafting": 0.25
    },
    "skills": [],
    "skillList": [
      "Mesmeric Gaze",
      "Blood Kiss"
    ],
    "playstyleTemplate": "slime",
    "physicalResistance": 0.12,
    "magicalResistance": 0.12,
    "crafting": 0.25,
    "skillPools": {
      "passive": [
        {
          "id": "vampiric_lilim_passive_1",
          "name": "Dark Affinity",
          "type": "passive"
        },
        {
          "id": "vampiric_lilim_passive_2",
          "name": "Lilim Constitution",
          "type": "passive"
        },
        {
          "id": "vampiric_lilim_passive_3",
          "name": "Battle Instinct",
          "type": "passive"
        },
        {
          "id": "vampiric_lilim_passive_4",
          "name": "Keen Awareness",
          "type": "passive"
        },
        {
          "id": "vampiric_lilim_passive_5",
          "name": "Relentless Resolve",
          "type": "passive"
        }
      ],
      "active": [
        {
          "id": "vampiric_lilim_active_1",
          "name": "Mesmeric Gaze",
          "type": "active"
        },
        {
          "id": "vampiric_lilim_active_2",
          "name": "Blood Kiss",
          "type": "active"
        },
        {
          "id": "vampiric_lilim_active_3",
          "name": "Mending Pulse",
          "type": "active"
        },
        {
          "id": "vampiric_lilim_active_4",
          "name": "Protective Ward",
          "type": "active"
        },
        {
          "id": "vampiric_lilim_active_5",
          "name": "Battle Hymn",
          "type": "active"
        },
        {
          "id": "vampiric_lilim_active_6",
          "name": "Cleansing Light",
          "type": "active"
        },
        {
          "id": "vampiric_lilim_active_7",
          "name": "Empower Ally",
          "type": "active"
        },
        {
          "id": "vampiric_lilim_active_8",
          "name": "Restorative Wave",
          "type": "active"
        },
        {
          "id": "vampiric_lilim_active_9",
          "name": "Spirit Link",
          "type": "active"
        },
        {
          "id": "vampiric_lilim_active_10",
          "name": "Sanctuary",
          "type": "active"
        }
      ],
      "ultimate": [
        {
          "id": "vampiric_lilim_ultimate_1",
          "name": "Lilim: Miracle of the Ages",
          "type": "ultimate"
        },
        {
          "id": "vampiric_lilim_ultimate_2",
          "name": "Ascendant Benediction",
          "type": "ultimate"
        },
        {
          "id": "vampiric_lilim_ultimate_3",
          "name": "Celestial Renewal",
          "type": "ultimate"
        },
        {
          "id": "vampiric_lilim_ultimate_4",
          "name": "Grand Communion",
          "type": "ultimate"
        },
        {
          "id": "vampiric_lilim_ultimate_5",
          "name": "Worldward Sanctuary",
          "type": "ultimate"
        }
      ]
    },
    "unlockedPassiveSkillIds": [
      "vampiric_lilim_passive_5"
    ],
    "unlockedActiveSkillIds": [
      "vampiric_lilim_active_3",
      "vampiric_lilim_active_10",
      "vampiric_lilim_active_5",
      "vampiric_lilim_active_4"
    ],
    "unlockedUltimateSkillIds": [],
    "creatureSkillPools": true
  },
  {
    "id": "vampiric_living_mail",
    "name": "Living Mail",
    "rank": "C",
    "role": "tank",
    "race": "construct",
    "raceSummonRequirement": "vampiric",
    "creationRankRequirement": "C",
    "baseXP": 357,
    "bp": 120,
    "ap": 120,
    "hp": 90,
    "damage": 14,
    "size": 2.1,
    "icon": "🛡️",
    "elementalAffinity": "dark",
    "attackElement": "dark",
    "description": "C-rank living mail bound to the vampiric lineage.",
    "baseStats": {
      "hp": 90,
      "damage": 14,
      "defense": 26,
      "magic": 5,
      "speed": 37,
      "accuracy": 63,
      "evasion": 29,
      "size": 2.1,
      "physicalResistance": 0.12,
      "magicalResistance": 0.12,
      "crafting": 0.25
    },
    "skills": [],
    "skillList": [
      "Graveplate Guard",
      "Soulsteel Bash"
    ],
    "playstyleTemplate": "orc",
    "physicalResistance": 0.12,
    "magicalResistance": 0.12,
    "crafting": 0.25,
    "skillPools": {
      "passive": [
        {
          "id": "vampiric_living_mail_passive_1",
          "name": "Dark Affinity",
          "type": "passive"
        },
        {
          "id": "vampiric_living_mail_passive_2",
          "name": "Living Mail Constitution",
          "type": "passive"
        },
        {
          "id": "vampiric_living_mail_passive_3",
          "name": "Battle Instinct",
          "type": "passive"
        },
        {
          "id": "vampiric_living_mail_passive_4",
          "name": "Keen Awareness",
          "type": "passive"
        },
        {
          "id": "vampiric_living_mail_passive_5",
          "name": "Relentless Resolve",
          "type": "passive"
        }
      ],
      "active": [
        {
          "id": "vampiric_living_mail_active_1",
          "name": "Graveplate Guard",
          "type": "active"
        },
        {
          "id": "vampiric_living_mail_active_2",
          "name": "Soulsteel Bash",
          "type": "active"
        },
        {
          "id": "vampiric_living_mail_active_3",
          "name": "Shield Bash",
          "type": "active"
        },
        {
          "id": "vampiric_living_mail_active_4",
          "name": "Iron Guard",
          "type": "active"
        },
        {
          "id": "vampiric_living_mail_active_5",
          "name": "Taunting Roar",
          "type": "active"
        },
        {
          "id": "vampiric_living_mail_active_6",
          "name": "Bulwark Stance",
          "type": "active"
        },
        {
          "id": "vampiric_living_mail_active_7",
          "name": "Counter Slam",
          "type": "active"
        },
        {
          "id": "vampiric_living_mail_active_8",
          "name": "Fortify",
          "type": "active"
        },
        {
          "id": "vampiric_living_mail_active_9",
          "name": "Intercept",
          "type": "active"
        },
        {
          "id": "vampiric_living_mail_active_10",
          "name": "Earthshaker",
          "type": "active"
        }
      ],
      "ultimate": [
        {
          "id": "vampiric_living_mail_ultimate_1",
          "name": "Living Mail: Unbreakable Citadel",
          "type": "ultimate"
        },
        {
          "id": "vampiric_living_mail_ultimate_2",
          "name": "Mountain's Wrath",
          "type": "ultimate"
        },
        {
          "id": "vampiric_living_mail_ultimate_3",
          "name": "Eternal Aegis",
          "type": "ultimate"
        },
        {
          "id": "vampiric_living_mail_ultimate_4",
          "name": "Titan's Reprisal",
          "type": "ultimate"
        },
        {
          "id": "vampiric_living_mail_ultimate_5",
          "name": "Last Bastion",
          "type": "ultimate"
        }
      ]
    },
    "unlockedPassiveSkillIds": [
      "vampiric_living_mail_passive_2"
    ],
    "unlockedActiveSkillIds": [
      "vampiric_living_mail_active_6",
      "vampiric_living_mail_active_8",
      "vampiric_living_mail_active_9",
      "vampiric_living_mail_active_1"
    ],
    "unlockedUltimateSkillIds": [],
    "creatureSkillPools": true
  },
  {
    "id": "vampiric_werewolf",
    "name": "Werewolf",
    "rank": "C",
    "role": "melee",
    "race": "beast",
    "raceSummonRequirement": "vampiric",
    "creationRankRequirement": "C",
    "baseXP": 383,
    "bp": 160,
    "ap": 160,
    "hp": 59,
    "damage": 17,
    "size": 2.3,
    "icon": "⚔️",
    "elementalAffinity": "dark",
    "attackElement": "dark",
    "description": "C-rank werewolf bound to the vampiric lineage.",
    "baseStats": {
      "hp": 59,
      "damage": 17,
      "defense": 12,
      "magic": 3,
      "speed": 62,
      "accuracy": 71,
      "evasion": 56,
      "size": 2.3,
      "physicalResistance": 0.12,
      "magicalResistance": 0.12,
      "crafting": 0.25
    },
    "skills": [],
    "skillList": [
      "Savage Maul",
      "Moonrage"
    ],
    "playstyleTemplate": "rat",
    "physicalResistance": 0.12,
    "magicalResistance": 0.12,
    "crafting": 0.25,
    "skillPools": {
      "passive": [
        {
          "id": "vampiric_werewolf_passive_1",
          "name": "Dark Affinity",
          "type": "passive"
        },
        {
          "id": "vampiric_werewolf_passive_2",
          "name": "Werewolf Constitution",
          "type": "passive"
        },
        {
          "id": "vampiric_werewolf_passive_3",
          "name": "Battle Instinct",
          "type": "passive"
        },
        {
          "id": "vampiric_werewolf_passive_4",
          "name": "Keen Awareness",
          "type": "passive"
        },
        {
          "id": "vampiric_werewolf_passive_5",
          "name": "Relentless Resolve",
          "type": "passive"
        }
      ],
      "active": [
        {
          "id": "vampiric_werewolf_active_1",
          "name": "Savage Maul",
          "type": "active"
        },
        {
          "id": "vampiric_werewolf_active_2",
          "name": "Moonrage",
          "type": "active"
        },
        {
          "id": "vampiric_werewolf_active_3",
          "name": "Rending Strike",
          "type": "active"
        },
        {
          "id": "vampiric_werewolf_active_4",
          "name": "Crushing Blow",
          "type": "active"
        },
        {
          "id": "vampiric_werewolf_active_5",
          "name": "Driving Assault",
          "type": "active"
        },
        {
          "id": "vampiric_werewolf_active_6",
          "name": "Sweeping Cleave",
          "type": "active"
        },
        {
          "id": "vampiric_werewolf_active_7",
          "name": "Relentless Rush",
          "type": "active"
        },
        {
          "id": "vampiric_werewolf_active_8",
          "name": "Guardbreaker",
          "type": "active"
        },
        {
          "id": "vampiric_werewolf_active_9",
          "name": "Savage Combo",
          "type": "active"
        },
        {
          "id": "vampiric_werewolf_active_10",
          "name": "Counterattack",
          "type": "active"
        }
      ],
      "ultimate": [
        {
          "id": "vampiric_werewolf_ultimate_1",
          "name": "Werewolf: Worldsplitter",
          "type": "ultimate"
        },
        {
          "id": "vampiric_werewolf_ultimate_2",
          "name": "Apocalyptic Charge",
          "type": "ultimate"
        },
        {
          "id": "vampiric_werewolf_ultimate_3",
          "name": "Sovereign Execution",
          "type": "ultimate"
        },
        {
          "id": "vampiric_werewolf_ultimate_4",
          "name": "Cataclysmic Assault",
          "type": "ultimate"
        },
        {
          "id": "vampiric_werewolf_ultimate_5",
          "name": "Endless Onslaught",
          "type": "ultimate"
        }
      ]
    },
    "unlockedPassiveSkillIds": [
      "vampiric_werewolf_passive_5"
    ],
    "unlockedActiveSkillIds": [
      "vampiric_werewolf_active_7",
      "vampiric_werewolf_active_1",
      "vampiric_werewolf_active_2",
      "vampiric_werewolf_active_9"
    ],
    "unlockedUltimateSkillIds": [],
    "creatureSkillPools": true
  },
  {
    "id": "vampiric_dhampir",
    "name": "Dhampir",
    "rank": "B",
    "role": "melee",
    "race": "vampire",
    "raceSummonRequirement": "vampiric",
    "creationRankRequirement": "B",
    "baseXP": 596,
    "bp": 240,
    "ap": 240,
    "hp": 87,
    "damage": 24,
    "size": 1.1,
    "icon": "⚔️",
    "elementalAffinity": "dark",
    "attackElement": "dark",
    "description": "B-rank dhampir bound to the vampiric lineage.",
    "baseStats": {
      "hp": 87,
      "damage": 24,
      "defense": 18,
      "magic": 4,
      "speed": 64,
      "accuracy": 72,
      "evasion": 57,
      "size": 1.1,
      "physicalResistance": 0.12,
      "magicalResistance": 0.12,
      "crafting": 0.25
    },
    "skills": [],
    "skillList": [
      "Bloodline Strike",
      "Sanguine Recovery",
      "Blood Drain"
    ],
    "playstyleTemplate": "rat",
    "physicalResistance": 0.12,
    "magicalResistance": 0.12,
    "crafting": 0.25,
    "lifestealPercent": 8,
    "attackEffects": [
      {
        "type": "lifesteal",
        "percent": 8
      }
    ],
    "racialCombatTraits": [
      "lifesteal"
    ],
    "skillPools": {
      "passive": [
        {
          "id": "vampiric_dhampir_passive_1",
          "name": "Dark Affinity",
          "type": "passive"
        },
        {
          "id": "vampiric_dhampir_passive_2",
          "name": "Dhampir Constitution",
          "type": "passive"
        },
        {
          "id": "vampiric_dhampir_passive_3",
          "name": "Battle Instinct",
          "type": "passive"
        },
        {
          "id": "vampiric_dhampir_passive_4",
          "name": "Keen Awareness",
          "type": "passive"
        },
        {
          "id": "vampiric_dhampir_passive_5",
          "name": "Relentless Resolve",
          "type": "passive"
        }
      ],
      "active": [
        {
          "id": "vampiric_dhampir_active_1",
          "name": "Bloodline Strike",
          "type": "active"
        },
        {
          "id": "vampiric_dhampir_active_2",
          "name": "Sanguine Recovery",
          "type": "active"
        },
        {
          "id": "vampiric_dhampir_active_3",
          "name": "Blood Drain",
          "type": "active"
        },
        {
          "id": "vampiric_dhampir_active_4",
          "name": "Rending Strike",
          "type": "active"
        },
        {
          "id": "vampiric_dhampir_active_5",
          "name": "Crushing Blow",
          "type": "active"
        },
        {
          "id": "vampiric_dhampir_active_6",
          "name": "Driving Assault",
          "type": "active"
        },
        {
          "id": "vampiric_dhampir_active_7",
          "name": "Sweeping Cleave",
          "type": "active"
        },
        {
          "id": "vampiric_dhampir_active_8",
          "name": "Relentless Rush",
          "type": "active"
        },
        {
          "id": "vampiric_dhampir_active_9",
          "name": "Guardbreaker",
          "type": "active"
        },
        {
          "id": "vampiric_dhampir_active_10",
          "name": "Savage Combo",
          "type": "active"
        }
      ],
      "ultimate": [
        {
          "id": "vampiric_dhampir_ultimate_1",
          "name": "Dhampir: Worldsplitter",
          "type": "ultimate"
        },
        {
          "id": "vampiric_dhampir_ultimate_2",
          "name": "Apocalyptic Charge",
          "type": "ultimate"
        },
        {
          "id": "vampiric_dhampir_ultimate_3",
          "name": "Sovereign Execution",
          "type": "ultimate"
        },
        {
          "id": "vampiric_dhampir_ultimate_4",
          "name": "Cataclysmic Assault",
          "type": "ultimate"
        },
        {
          "id": "vampiric_dhampir_ultimate_5",
          "name": "Endless Onslaught",
          "type": "ultimate"
        }
      ]
    },
    "unlockedPassiveSkillIds": [
      "vampiric_dhampir_passive_5"
    ],
    "unlockedActiveSkillIds": [
      "vampiric_dhampir_active_9",
      "vampiric_dhampir_active_1",
      "vampiric_dhampir_active_4",
      "vampiric_dhampir_active_7"
    ],
    "unlockedUltimateSkillIds": [],
    "creatureSkillPools": true
  },
  {
    "id": "vampiric_bloodknight",
    "name": "Blood Knight",
    "rank": "B",
    "role": "tank",
    "race": "undead",
    "raceSummonRequirement": "vampiric",
    "creationRankRequirement": "B",
    "baseXP": 667,
    "bp": 280,
    "ap": 280,
    "hp": 133,
    "damage": 20,
    "size": 2.2,
    "icon": "🛡️",
    "elementalAffinity": "dark",
    "attackElement": "dark",
    "description": "B-rank blood knight bound to the vampiric lineage.",
    "baseStats": {
      "hp": 133,
      "damage": 20,
      "defense": 37,
      "magic": 7,
      "speed": 40,
      "accuracy": 64,
      "evasion": 30,
      "size": 2.2,
      "physicalResistance": 0.12,
      "magicalResistance": 0.12,
      "crafting": 0.25
    },
    "skills": [],
    "skillList": [
      "Crimson Aegis",
      "Hemorrhage",
      "Blood Drain"
    ],
    "playstyleTemplate": "orc",
    "physicalResistance": 0.12,
    "magicalResistance": 0.12,
    "crafting": 0.25,
    "lifestealPercent": 8,
    "attackEffects": [
      {
        "type": "lifesteal",
        "percent": 8
      }
    ],
    "racialCombatTraits": [
      "lifesteal"
    ],
    "skillPools": {
      "passive": [
        {
          "id": "vampiric_bloodknight_passive_1",
          "name": "Dark Affinity",
          "type": "passive"
        },
        {
          "id": "vampiric_bloodknight_passive_2",
          "name": "Blood Knight Constitution",
          "type": "passive"
        },
        {
          "id": "vampiric_bloodknight_passive_3",
          "name": "Battle Instinct",
          "type": "passive"
        },
        {
          "id": "vampiric_bloodknight_passive_4",
          "name": "Keen Awareness",
          "type": "passive"
        },
        {
          "id": "vampiric_bloodknight_passive_5",
          "name": "Relentless Resolve",
          "type": "passive"
        }
      ],
      "active": [
        {
          "id": "vampiric_bloodknight_active_1",
          "name": "Crimson Aegis",
          "type": "active"
        },
        {
          "id": "vampiric_bloodknight_active_2",
          "name": "Hemorrhage",
          "type": "active"
        },
        {
          "id": "vampiric_bloodknight_active_3",
          "name": "Blood Drain",
          "type": "active"
        },
        {
          "id": "vampiric_bloodknight_active_4",
          "name": "Shield Bash",
          "type": "active"
        },
        {
          "id": "vampiric_bloodknight_active_5",
          "name": "Iron Guard",
          "type": "active"
        },
        {
          "id": "vampiric_bloodknight_active_6",
          "name": "Taunting Roar",
          "type": "active"
        },
        {
          "id": "vampiric_bloodknight_active_7",
          "name": "Bulwark Stance",
          "type": "active"
        },
        {
          "id": "vampiric_bloodknight_active_8",
          "name": "Counter Slam",
          "type": "active"
        },
        {
          "id": "vampiric_bloodknight_active_9",
          "name": "Fortify",
          "type": "active"
        },
        {
          "id": "vampiric_bloodknight_active_10",
          "name": "Intercept",
          "type": "active"
        }
      ],
      "ultimate": [
        {
          "id": "vampiric_bloodknight_ultimate_1",
          "name": "Blood Knight: Unbreakable Citadel",
          "type": "ultimate"
        },
        {
          "id": "vampiric_bloodknight_ultimate_2",
          "name": "Mountain's Wrath",
          "type": "ultimate"
        },
        {
          "id": "vampiric_bloodknight_ultimate_3",
          "name": "Eternal Aegis",
          "type": "ultimate"
        },
        {
          "id": "vampiric_bloodknight_ultimate_4",
          "name": "Titan's Reprisal",
          "type": "ultimate"
        },
        {
          "id": "vampiric_bloodknight_ultimate_5",
          "name": "Last Bastion",
          "type": "ultimate"
        }
      ]
    },
    "unlockedPassiveSkillIds": [
      "vampiric_bloodknight_passive_3"
    ],
    "unlockedActiveSkillIds": [
      "vampiric_bloodknight_active_1",
      "vampiric_bloodknight_active_10",
      "vampiric_bloodknight_active_7",
      "vampiric_bloodknight_active_5"
    ],
    "unlockedUltimateSkillIds": [],
    "creatureSkillPools": true
  },
  {
    "id": "vampiric_nosferatu",
    "name": "Nosferatu",
    "rank": "A",
    "role": "ranged",
    "race": "vampire",
    "raceSummonRequirement": "vampiric",
    "creationRankRequirement": "A",
    "baseXP": 1086,
    "bp": 400,
    "ap": 400,
    "hp": 89,
    "damage": 43,
    "size": 1.9,
    "icon": "🏹",
    "elementalAffinity": "dark",
    "attackElement": "dark",
    "description": "A-rank nosferatu bound to the vampiric lineage.",
    "baseStats": {
      "hp": 89,
      "damage": 43,
      "defense": 13,
      "magic": 22,
      "speed": 76,
      "accuracy": 86,
      "evasion": 66,
      "size": 1.9,
      "physicalResistance": 0.12,
      "magicalResistance": 0.12,
      "crafting": 0.25
    },
    "skills": [],
    "skillList": [
      "Night Lance",
      "Mist Form",
      "Sanguine Devour"
    ],
    "playstyleTemplate": "bat",
    "physicalResistance": 0.12,
    "magicalResistance": 0.12,
    "crafting": 0.25,
    "lifestealPercent": 12,
    "attackEffects": [
      {
        "type": "lifesteal",
        "percent": 12
      }
    ],
    "racialCombatTraits": [
      "lifesteal"
    ],
    "skillPools": {
      "passive": [
        {
          "id": "vampiric_nosferatu_passive_1",
          "name": "Dark Affinity",
          "type": "passive"
        },
        {
          "id": "vampiric_nosferatu_passive_2",
          "name": "Nosferatu Constitution",
          "type": "passive"
        },
        {
          "id": "vampiric_nosferatu_passive_3",
          "name": "Battle Instinct",
          "type": "passive"
        },
        {
          "id": "vampiric_nosferatu_passive_4",
          "name": "Keen Awareness",
          "type": "passive"
        },
        {
          "id": "vampiric_nosferatu_passive_5",
          "name": "Relentless Resolve",
          "type": "passive"
        }
      ],
      "active": [
        {
          "id": "vampiric_nosferatu_active_1",
          "name": "Night Lance",
          "type": "active"
        },
        {
          "id": "vampiric_nosferatu_active_2",
          "name": "Mist Form",
          "type": "active"
        },
        {
          "id": "vampiric_nosferatu_active_3",
          "name": "Sanguine Devour",
          "type": "active"
        },
        {
          "id": "vampiric_nosferatu_active_4",
          "name": "Piercing Shot",
          "type": "active"
        },
        {
          "id": "vampiric_nosferatu_active_5",
          "name": "Rapid Volley",
          "type": "active"
        },
        {
          "id": "vampiric_nosferatu_active_6",
          "name": "Marked Target",
          "type": "active"
        },
        {
          "id": "vampiric_nosferatu_active_7",
          "name": "Suppressing Fire",
          "type": "active"
        },
        {
          "id": "vampiric_nosferatu_active_8",
          "name": "Focused Aim",
          "type": "active"
        },
        {
          "id": "vampiric_nosferatu_active_9",
          "name": "Elemental Bolt",
          "type": "active"
        },
        {
          "id": "vampiric_nosferatu_active_10",
          "name": "Scattershot",
          "type": "active"
        }
      ],
      "ultimate": [
        {
          "id": "vampiric_nosferatu_ultimate_1",
          "name": "Nosferatu: Starfall Barrage",
          "type": "ultimate"
        },
        {
          "id": "vampiric_nosferatu_ultimate_2",
          "name": "Horizon Piercer",
          "type": "ultimate"
        },
        {
          "id": "vampiric_nosferatu_ultimate_3",
          "name": "Tempest of Arrows",
          "type": "ultimate"
        },
        {
          "id": "vampiric_nosferatu_ultimate_4",
          "name": "Annihilation Volley",
          "type": "ultimate"
        },
        {
          "id": "vampiric_nosferatu_ultimate_5",
          "name": "Final Judgement",
          "type": "ultimate"
        }
      ]
    },
    "unlockedPassiveSkillIds": [
      "vampiric_nosferatu_passive_2"
    ],
    "unlockedActiveSkillIds": [
      "vampiric_nosferatu_active_7",
      "vampiric_nosferatu_active_2",
      "vampiric_nosferatu_active_5",
      "vampiric_nosferatu_active_9"
    ],
    "unlockedUltimateSkillIds": [],
    "creatureSkillPools": true
  },
  {
    "id": "vampiric_bloodlord",
    "name": "Blood Lord",
    "rank": "A",
    "role": "support",
    "race": "vampire",
    "raceSummonRequirement": "vampiric",
    "creationRankRequirement": "A",
    "baseXP": 1057,
    "bp": 480,
    "ap": 480,
    "hp": 103,
    "damage": 19,
    "size": 2.2,
    "icon": "✨",
    "elementalAffinity": "dark",
    "attackElement": "dark",
    "description": "A-rank blood lord bound to the vampiric lineage.",
    "baseStats": {
      "hp": 103,
      "damage": 19,
      "defense": 19,
      "magic": 43,
      "speed": 55,
      "accuracy": 80,
      "evasion": 46,
      "size": 2.2,
      "physicalResistance": 0.12,
      "magicalResistance": 0.12,
      "crafting": 0.25
    },
    "skills": [],
    "skillList": [
      "Royal Blood",
      "Mass Siphon",
      "Sanguine Devour"
    ],
    "playstyleTemplate": "slime",
    "physicalResistance": 0.12,
    "magicalResistance": 0.12,
    "crafting": 0.25,
    "lifestealPercent": 12,
    "attackEffects": [
      {
        "type": "lifesteal",
        "percent": 12
      }
    ],
    "racialCombatTraits": [
      "lifesteal"
    ],
    "skillPools": {
      "passive": [
        {
          "id": "vampiric_bloodlord_passive_1",
          "name": "Dark Affinity",
          "type": "passive"
        },
        {
          "id": "vampiric_bloodlord_passive_2",
          "name": "Blood Lord Constitution",
          "type": "passive"
        },
        {
          "id": "vampiric_bloodlord_passive_3",
          "name": "Battle Instinct",
          "type": "passive"
        },
        {
          "id": "vampiric_bloodlord_passive_4",
          "name": "Keen Awareness",
          "type": "passive"
        },
        {
          "id": "vampiric_bloodlord_passive_5",
          "name": "Relentless Resolve",
          "type": "passive"
        }
      ],
      "active": [
        {
          "id": "vampiric_bloodlord_active_1",
          "name": "Royal Blood",
          "type": "active"
        },
        {
          "id": "vampiric_bloodlord_active_2",
          "name": "Mass Siphon",
          "type": "active"
        },
        {
          "id": "vampiric_bloodlord_active_3",
          "name": "Sanguine Devour",
          "type": "active"
        },
        {
          "id": "vampiric_bloodlord_active_4",
          "name": "Mending Pulse",
          "type": "active"
        },
        {
          "id": "vampiric_bloodlord_active_5",
          "name": "Protective Ward",
          "type": "active"
        },
        {
          "id": "vampiric_bloodlord_active_6",
          "name": "Battle Hymn",
          "type": "active"
        },
        {
          "id": "vampiric_bloodlord_active_7",
          "name": "Cleansing Light",
          "type": "active"
        },
        {
          "id": "vampiric_bloodlord_active_8",
          "name": "Empower Ally",
          "type": "active"
        },
        {
          "id": "vampiric_bloodlord_active_9",
          "name": "Restorative Wave",
          "type": "active"
        },
        {
          "id": "vampiric_bloodlord_active_10",
          "name": "Spirit Link",
          "type": "active"
        }
      ],
      "ultimate": [
        {
          "id": "vampiric_bloodlord_ultimate_1",
          "name": "Blood Lord: Miracle of the Ages",
          "type": "ultimate"
        },
        {
          "id": "vampiric_bloodlord_ultimate_2",
          "name": "Ascendant Benediction",
          "type": "ultimate"
        },
        {
          "id": "vampiric_bloodlord_ultimate_3",
          "name": "Celestial Renewal",
          "type": "ultimate"
        },
        {
          "id": "vampiric_bloodlord_ultimate_4",
          "name": "Grand Communion",
          "type": "ultimate"
        },
        {
          "id": "vampiric_bloodlord_ultimate_5",
          "name": "Worldward Sanctuary",
          "type": "ultimate"
        }
      ]
    },
    "unlockedPassiveSkillIds": [
      "vampiric_bloodlord_passive_2"
    ],
    "unlockedActiveSkillIds": [
      "vampiric_bloodlord_active_3",
      "vampiric_bloodlord_active_5",
      "vampiric_bloodlord_active_6",
      "vampiric_bloodlord_active_2"
    ],
    "unlockedUltimateSkillIds": [],
    "creatureSkillPools": true
  },
  {
    "id": "vampiric_ancient",
    "name": "Progenitor Vampire",
    "rank": "S",
    "role": "melee",
    "race": "vampire",
    "raceSummonRequirement": "vampiric",
    "creationRankRequirement": "S",
    "baseXP": 1894,
    "bp": 700,
    "ap": 700,
    "hp": 178,
    "damage": 51,
    "size": 2.3,
    "icon": "⚔️",
    "elementalAffinity": "dark",
    "attackElement": "dark",
    "description": "S-rank progenitor vampire, the origin of an ancient bloodline.",
    "baseStats": {
      "hp": 178,
      "damage": 51,
      "defense": 36,
      "magic": 9,
      "speed": 72,
      "accuracy": 77,
      "evasion": 62,
      "size": 2.3,
      "physicalResistance": 0.12,
      "magicalResistance": 0.12,
      "crafting": 0.25
    },
    "skills": [],
    "skillList": [
      "Eternal Thirst",
      "Bat Swarm",
      "Progenitor's Feast"
    ],
    "playstyleTemplate": "rat",
    "physicalResistance": 0.12,
    "magicalResistance": 0.12,
    "crafting": 0.25,
    "lifestealPercent": 16,
    "attackEffects": [
      {
        "type": "lifesteal",
        "percent": 16
      }
    ],
    "racialCombatTraits": [
      "lifesteal"
    ],
    "skillPools": {
      "passive": [
        {
          "id": "vampiric_ancient_passive_1",
          "name": "Dark Affinity",
          "type": "passive"
        },
        {
          "id": "vampiric_ancient_passive_2",
          "name": "Progenitor Vampire Constitution",
          "type": "passive"
        },
        {
          "id": "vampiric_ancient_passive_3",
          "name": "Battle Instinct",
          "type": "passive"
        },
        {
          "id": "vampiric_ancient_passive_4",
          "name": "Keen Awareness",
          "type": "passive"
        },
        {
          "id": "vampiric_ancient_passive_5",
          "name": "Relentless Resolve",
          "type": "passive"
        }
      ],
      "active": [
        {
          "id": "vampiric_ancient_active_1",
          "name": "Eternal Thirst",
          "type": "active"
        },
        {
          "id": "vampiric_ancient_active_2",
          "name": "Bat Swarm",
          "type": "active"
        },
        {
          "id": "vampiric_ancient_active_3",
          "name": "Progenitor's Feast",
          "type": "active"
        },
        {
          "id": "vampiric_ancient_active_4",
          "name": "Rending Strike",
          "type": "active"
        },
        {
          "id": "vampiric_ancient_active_5",
          "name": "Crushing Blow",
          "type": "active"
        },
        {
          "id": "vampiric_ancient_active_6",
          "name": "Driving Assault",
          "type": "active"
        },
        {
          "id": "vampiric_ancient_active_7",
          "name": "Sweeping Cleave",
          "type": "active"
        },
        {
          "id": "vampiric_ancient_active_8",
          "name": "Relentless Rush",
          "type": "active"
        },
        {
          "id": "vampiric_ancient_active_9",
          "name": "Guardbreaker",
          "type": "active"
        },
        {
          "id": "vampiric_ancient_active_10",
          "name": "Savage Combo",
          "type": "active"
        }
      ],
      "ultimate": [
        {
          "id": "vampiric_ancient_ultimate_1",
          "name": "Progenitor Vampire: Worldsplitter",
          "type": "ultimate"
        },
        {
          "id": "vampiric_ancient_ultimate_2",
          "name": "Apocalyptic Charge",
          "type": "ultimate"
        },
        {
          "id": "vampiric_ancient_ultimate_3",
          "name": "Sovereign Execution",
          "type": "ultimate"
        },
        {
          "id": "vampiric_ancient_ultimate_4",
          "name": "Cataclysmic Assault",
          "type": "ultimate"
        },
        {
          "id": "vampiric_ancient_ultimate_5",
          "name": "Endless Onslaught",
          "type": "ultimate"
        }
      ]
    },
    "unlockedPassiveSkillIds": [
      "vampiric_ancient_passive_3"
    ],
    "unlockedActiveSkillIds": [
      "vampiric_ancient_active_3",
      "vampiric_ancient_active_5",
      "vampiric_ancient_active_8",
      "vampiric_ancient_active_4"
    ],
    "unlockedUltimateSkillIds": [],
    "creatureSkillPools": true
  },
  {
    "id": "vampiric_firstborn",
    "name": "Firstborn of Night",
    "rank": "S",
    "role": "support",
    "race": "vampire",
    "raceSummonRequirement": "vampiric",
    "creationRankRequirement": "S",
    "baseXP": 1861,
    "bp": 850,
    "ap": 850,
    "hp": 146,
    "damage": 28,
    "size": 2.5,
    "icon": "✨",
    "elementalAffinity": "dark",
    "attackElement": "dark",
    "description": "S-rank firstborn of night bound to the vampiric lineage.",
    "baseStats": {
      "hp": 146,
      "damage": 28,
      "defense": 27,
      "magic": 60,
      "speed": 59,
      "accuracy": 83,
      "evasion": 49,
      "size": 2.5,
      "physicalResistance": 0.12,
      "magicalResistance": 0.12,
      "crafting": 0.25
    },
    "skills": [],
    "skillList": [
      "Blood Moon",
      "Sovereign Dominion",
      "Progenitor's Feast"
    ],
    "playstyleTemplate": "slime",
    "physicalResistance": 0.12,
    "magicalResistance": 0.12,
    "crafting": 0.25,
    "lifestealPercent": 16,
    "attackEffects": [
      {
        "type": "lifesteal",
        "percent": 16
      }
    ],
    "racialCombatTraits": [
      "lifesteal"
    ],
    "skillPools": {
      "passive": [
        {
          "id": "vampiric_firstborn_passive_1",
          "name": "Dark Affinity",
          "type": "passive"
        },
        {
          "id": "vampiric_firstborn_passive_2",
          "name": "Firstborn of Night Constitution",
          "type": "passive"
        },
        {
          "id": "vampiric_firstborn_passive_3",
          "name": "Battle Instinct",
          "type": "passive"
        },
        {
          "id": "vampiric_firstborn_passive_4",
          "name": "Keen Awareness",
          "type": "passive"
        },
        {
          "id": "vampiric_firstborn_passive_5",
          "name": "Relentless Resolve",
          "type": "passive"
        }
      ],
      "active": [
        {
          "id": "vampiric_firstborn_active_1",
          "name": "Blood Moon",
          "type": "active"
        },
        {
          "id": "vampiric_firstborn_active_2",
          "name": "Sovereign Dominion",
          "type": "active"
        },
        {
          "id": "vampiric_firstborn_active_3",
          "name": "Progenitor's Feast",
          "type": "active"
        },
        {
          "id": "vampiric_firstborn_active_4",
          "name": "Mending Pulse",
          "type": "active"
        },
        {
          "id": "vampiric_firstborn_active_5",
          "name": "Protective Ward",
          "type": "active"
        },
        {
          "id": "vampiric_firstborn_active_6",
          "name": "Battle Hymn",
          "type": "active"
        },
        {
          "id": "vampiric_firstborn_active_7",
          "name": "Cleansing Light",
          "type": "active"
        },
        {
          "id": "vampiric_firstborn_active_8",
          "name": "Empower Ally",
          "type": "active"
        },
        {
          "id": "vampiric_firstborn_active_9",
          "name": "Restorative Wave",
          "type": "active"
        },
        {
          "id": "vampiric_firstborn_active_10",
          "name": "Spirit Link",
          "type": "active"
        }
      ],
      "ultimate": [
        {
          "id": "vampiric_firstborn_ultimate_1",
          "name": "Firstborn of Night: Miracle of the Ages",
          "type": "ultimate"
        },
        {
          "id": "vampiric_firstborn_ultimate_2",
          "name": "Ascendant Benediction",
          "type": "ultimate"
        },
        {
          "id": "vampiric_firstborn_ultimate_3",
          "name": "Celestial Renewal",
          "type": "ultimate"
        },
        {
          "id": "vampiric_firstborn_ultimate_4",
          "name": "Grand Communion",
          "type": "ultimate"
        },
        {
          "id": "vampiric_firstborn_ultimate_5",
          "name": "Worldward Sanctuary",
          "type": "ultimate"
        }
      ]
    },
    "unlockedPassiveSkillIds": [
      "vampiric_firstborn_passive_4"
    ],
    "unlockedActiveSkillIds": [
      "vampiric_firstborn_active_2",
      "vampiric_firstborn_active_10",
      "vampiric_firstborn_active_3",
      "vampiric_firstborn_active_6"
    ],
    "unlockedUltimateSkillIds": [],
    "creatureSkillPools": true
  },
  {
    "id": "dragon_glider",
    "name": "Draconid Scout",
    "rank": "E",
    "role": "ranged",
    "race": "draconic",
    "raceSummonRequirement": "dragon",
    "creationRankRequirement": "E",
    "baseXP": 64,
    "bp": 5,
    "ap": 5,
    "hp": 36,
    "damage": 14,
    "size": 1.5,
    "icon": "🏹",
    "elementalAffinity": "air",
    "attackElement": "air",
    "description": "A swift, humanlike dragon-kind scout.",
    "baseStats": {
      "hp": 36,
      "damage": 14,
      "defense": 5,
      "magic": 8,
      "speed": 51,
      "accuracy": 82,
      "evasion": 62,
      "size": 1.5,
      "physicalResistance": 0.32,
      "magicalResistance": 0.32,
      "crafting": 0.3
    },
    "skills": [],
    "skillList": [
      "Wing Gust",
      "Keen Eye"
    ],
    "playstyleTemplate": "bat",
    "physicalResistance": 0.32,
    "magicalResistance": 0.32,
    "crafting": 0.3,
    "skillPools": {
      "passive": [
        {
          "id": "dragon_glider_passive_1",
          "name": "Air Affinity",
          "type": "passive"
        },
        {
          "id": "dragon_glider_passive_2",
          "name": "Draconid Scout Constitution",
          "type": "passive"
        },
        {
          "id": "dragon_glider_passive_3",
          "name": "Battle Instinct",
          "type": "passive"
        },
        {
          "id": "dragon_glider_passive_4",
          "name": "Keen Awareness",
          "type": "passive"
        },
        {
          "id": "dragon_glider_passive_5",
          "name": "Relentless Resolve",
          "type": "passive"
        }
      ],
      "active": [
        {
          "id": "dragon_glider_active_1",
          "name": "Wing Gust",
          "type": "active"
        },
        {
          "id": "dragon_glider_active_2",
          "name": "Keen Eye",
          "type": "active"
        },
        {
          "id": "dragon_glider_active_3",
          "name": "Piercing Shot",
          "type": "active"
        },
        {
          "id": "dragon_glider_active_4",
          "name": "Rapid Volley",
          "type": "active"
        },
        {
          "id": "dragon_glider_active_5",
          "name": "Marked Target",
          "type": "active"
        },
        {
          "id": "dragon_glider_active_6",
          "name": "Suppressing Fire",
          "type": "active"
        },
        {
          "id": "dragon_glider_active_7",
          "name": "Focused Aim",
          "type": "active"
        },
        {
          "id": "dragon_glider_active_8",
          "name": "Elemental Bolt",
          "type": "active"
        },
        {
          "id": "dragon_glider_active_9",
          "name": "Scattershot",
          "type": "active"
        },
        {
          "id": "dragon_glider_active_10",
          "name": "Pinning Strike",
          "type": "active"
        }
      ],
      "ultimate": [
        {
          "id": "dragon_glider_ultimate_1",
          "name": "Draconid Scout: Starfall Barrage",
          "type": "ultimate"
        },
        {
          "id": "dragon_glider_ultimate_2",
          "name": "Horizon Piercer",
          "type": "ultimate"
        },
        {
          "id": "dragon_glider_ultimate_3",
          "name": "Tempest of Arrows",
          "type": "ultimate"
        },
        {
          "id": "dragon_glider_ultimate_4",
          "name": "Annihilation Volley",
          "type": "ultimate"
        },
        {
          "id": "dragon_glider_ultimate_5",
          "name": "Final Judgement",
          "type": "ultimate"
        }
      ]
    },
    "unlockedPassiveSkillIds": [
      "dragon_glider_passive_4"
    ],
    "unlockedActiveSkillIds": [
      "dragon_glider_active_5",
      "dragon_glider_active_8",
      "dragon_glider_active_10",
      "dragon_glider_active_1"
    ],
    "unlockedUltimateSkillIds": [],
    "creatureSkillPools": true
  },
  {
    "id": "dragon_fang",
    "name": "Serpent",
    "rank": "D",
    "role": "melee",
    "race": "draconic",
    "raceSummonRequirement": "dragon",
    "creationRankRequirement": "D",
    "baseXP": 200,
    "bp": 20,
    "ap": 20,
    "hp": 63,
    "damage": 15,
    "size": 3.5,
    "icon": "⚔️",
    "elementalAffinity": "fire",
    "attackElement": "fire",
    "description": "A long-bodied draconic serpent that strikes with crushing force.",
    "baseStats": {
      "hp": 63,
      "damage": 15,
      "defense": 12,
      "magic": 3,
      "speed": 45,
      "accuracy": 70,
      "evasion": 55,
      "size": 3.5,
      "physicalResistance": 0.32,
      "magicalResistance": 0.32,
      "crafting": 0.3
    },
    "skills": [],
    "skillList": [
      "Flame Bite",
      "Pounce"
    ],
    "playstyleTemplate": "rat",
    "physicalResistance": 0.32,
    "magicalResistance": 0.32,
    "crafting": 0.3,
    "skillPools": {
      "passive": [
        {
          "id": "dragon_fang_passive_1",
          "name": "Fire Affinity",
          "type": "passive"
        },
        {
          "id": "dragon_fang_passive_2",
          "name": "Serpent Constitution",
          "type": "passive"
        },
        {
          "id": "dragon_fang_passive_3",
          "name": "Battle Instinct",
          "type": "passive"
        },
        {
          "id": "dragon_fang_passive_4",
          "name": "Keen Awareness",
          "type": "passive"
        },
        {
          "id": "dragon_fang_passive_5",
          "name": "Relentless Resolve",
          "type": "passive"
        }
      ],
      "active": [
        {
          "id": "dragon_fang_active_1",
          "name": "Flame Bite",
          "type": "active"
        },
        {
          "id": "dragon_fang_active_2",
          "name": "Pounce",
          "type": "active"
        },
        {
          "id": "dragon_fang_active_3",
          "name": "Rending Strike",
          "type": "active"
        },
        {
          "id": "dragon_fang_active_4",
          "name": "Crushing Blow",
          "type": "active"
        },
        {
          "id": "dragon_fang_active_5",
          "name": "Driving Assault",
          "type": "active"
        },
        {
          "id": "dragon_fang_active_6",
          "name": "Sweeping Cleave",
          "type": "active"
        },
        {
          "id": "dragon_fang_active_7",
          "name": "Relentless Rush",
          "type": "active"
        },
        {
          "id": "dragon_fang_active_8",
          "name": "Guardbreaker",
          "type": "active"
        },
        {
          "id": "dragon_fang_active_9",
          "name": "Savage Combo",
          "type": "active"
        },
        {
          "id": "dragon_fang_active_10",
          "name": "Counterattack",
          "type": "active"
        }
      ],
      "ultimate": [
        {
          "id": "dragon_fang_ultimate_1",
          "name": "Serpent: Worldsplitter",
          "type": "ultimate"
        },
        {
          "id": "dragon_fang_ultimate_2",
          "name": "Apocalyptic Charge",
          "type": "ultimate"
        },
        {
          "id": "dragon_fang_ultimate_3",
          "name": "Sovereign Execution",
          "type": "ultimate"
        },
        {
          "id": "dragon_fang_ultimate_4",
          "name": "Cataclysmic Assault",
          "type": "ultimate"
        },
        {
          "id": "dragon_fang_ultimate_5",
          "name": "Endless Onslaught",
          "type": "ultimate"
        }
      ]
    },
    "unlockedPassiveSkillIds": [
      "dragon_fang_passive_1"
    ],
    "unlockedActiveSkillIds": [
      "dragon_fang_active_8",
      "dragon_fang_active_3",
      "dragon_fang_active_5",
      "dragon_fang_active_7"
    ],
    "unlockedUltimateSkillIds": [],
    "creatureSkillPools": true
  },
  {
    "id": "dragon_spitter",
    "name": "Basilisk",
    "rank": "D",
    "role": "ranged",
    "race": "draconic",
    "raceSummonRequirement": "dragon",
    "creationRankRequirement": "D",
    "baseXP": 186,
    "bp": 60,
    "ap": 60,
    "hp": 45,
    "damage": 18,
    "size": 2.4,
    "icon": "🏹",
    "elementalAffinity": "fire",
    "attackElement": "fire",
    "description": "A heavily scaled draconic basilisk with a devastating gaze.",
    "baseStats": {
      "hp": 45,
      "damage": 18,
      "defense": 6,
      "magic": 9,
      "speed": 51,
      "accuracy": 82,
      "evasion": 62,
      "size": 2.4,
      "physicalResistance": 0.32,
      "magicalResistance": 0.32,
      "crafting": 0.3
    },
    "skills": [],
    "skillList": [
      "Venom Spit",
      "Tail Sweep"
    ],
    "playstyleTemplate": "bat",
    "physicalResistance": 0.32,
    "magicalResistance": 0.32,
    "crafting": 0.3,
    "skillPools": {
      "passive": [
        {
          "id": "dragon_spitter_passive_1",
          "name": "Fire Affinity",
          "type": "passive"
        },
        {
          "id": "dragon_spitter_passive_2",
          "name": "Basilisk Constitution",
          "type": "passive"
        },
        {
          "id": "dragon_spitter_passive_3",
          "name": "Battle Instinct",
          "type": "passive"
        },
        {
          "id": "dragon_spitter_passive_4",
          "name": "Keen Awareness",
          "type": "passive"
        },
        {
          "id": "dragon_spitter_passive_5",
          "name": "Relentless Resolve",
          "type": "passive"
        }
      ],
      "active": [
        {
          "id": "dragon_spitter_active_1",
          "name": "Venom Spit",
          "type": "active"
        },
        {
          "id": "dragon_spitter_active_2",
          "name": "Tail Sweep",
          "type": "active"
        },
        {
          "id": "dragon_spitter_active_3",
          "name": "Piercing Shot",
          "type": "active"
        },
        {
          "id": "dragon_spitter_active_4",
          "name": "Rapid Volley",
          "type": "active"
        },
        {
          "id": "dragon_spitter_active_5",
          "name": "Marked Target",
          "type": "active"
        },
        {
          "id": "dragon_spitter_active_6",
          "name": "Suppressing Fire",
          "type": "active"
        },
        {
          "id": "dragon_spitter_active_7",
          "name": "Focused Aim",
          "type": "active"
        },
        {
          "id": "dragon_spitter_active_8",
          "name": "Elemental Bolt",
          "type": "active"
        },
        {
          "id": "dragon_spitter_active_9",
          "name": "Scattershot",
          "type": "active"
        },
        {
          "id": "dragon_spitter_active_10",
          "name": "Pinning Strike",
          "type": "active"
        }
      ],
      "ultimate": [
        {
          "id": "dragon_spitter_ultimate_1",
          "name": "Basilisk: Starfall Barrage",
          "type": "ultimate"
        },
        {
          "id": "dragon_spitter_ultimate_2",
          "name": "Horizon Piercer",
          "type": "ultimate"
        },
        {
          "id": "dragon_spitter_ultimate_3",
          "name": "Tempest of Arrows",
          "type": "ultimate"
        },
        {
          "id": "dragon_spitter_ultimate_4",
          "name": "Annihilation Volley",
          "type": "ultimate"
        },
        {
          "id": "dragon_spitter_ultimate_5",
          "name": "Final Judgement",
          "type": "ultimate"
        }
      ]
    },
    "unlockedPassiveSkillIds": [
      "dragon_spitter_passive_2"
    ],
    "unlockedActiveSkillIds": [
      "dragon_spitter_active_7",
      "dragon_spitter_active_10",
      "dragon_spitter_active_4",
      "dragon_spitter_active_8"
    ],
    "unlockedUltimateSkillIds": [],
    "creatureSkillPools": true
  },
  {
    "id": "dragon_guard",
    "name": "Draconid Guardian",
    "rank": "C",
    "role": "tank",
    "race": "draconic",
    "raceSummonRequirement": "dragon",
    "creationRankRequirement": "C",
    "baseXP": 449,
    "bp": 100,
    "ap": 100,
    "hp": 144,
    "damage": 19,
    "size": 3.8,
    "icon": "🛡️",
    "elementalAffinity": "fire",
    "attackElement": "fire",
    "description": "A broad-built, humanlike draconid defender.",
    "baseStats": {
      "hp": 144,
      "damage": 19,
      "defense": 40,
      "magic": 6,
      "speed": 28,
      "accuracy": 63,
      "evasion": 29,
      "size": 3.8,
      "physicalResistance": 0.32,
      "magicalResistance": 0.32,
      "crafting": 0.3
    },
    "skills": [],
    "skillList": [
      "Hardened Scales",
      "Crushing Tail"
    ],
    "playstyleTemplate": "orc",
    "physicalResistance": 0.32,
    "magicalResistance": 0.32,
    "crafting": 0.3,
    "skillPools": {
      "passive": [
        {
          "id": "dragon_guard_passive_1",
          "name": "Fire Affinity",
          "type": "passive"
        },
        {
          "id": "dragon_guard_passive_2",
          "name": "Draconid Guardian Constitution",
          "type": "passive"
        },
        {
          "id": "dragon_guard_passive_3",
          "name": "Battle Instinct",
          "type": "passive"
        },
        {
          "id": "dragon_guard_passive_4",
          "name": "Keen Awareness",
          "type": "passive"
        },
        {
          "id": "dragon_guard_passive_5",
          "name": "Relentless Resolve",
          "type": "passive"
        }
      ],
      "active": [
        {
          "id": "dragon_guard_active_1",
          "name": "Hardened Scales",
          "type": "active"
        },
        {
          "id": "dragon_guard_active_2",
          "name": "Crushing Tail",
          "type": "active"
        },
        {
          "id": "dragon_guard_active_3",
          "name": "Shield Bash",
          "type": "active"
        },
        {
          "id": "dragon_guard_active_4",
          "name": "Iron Guard",
          "type": "active"
        },
        {
          "id": "dragon_guard_active_5",
          "name": "Taunting Roar",
          "type": "active"
        },
        {
          "id": "dragon_guard_active_6",
          "name": "Bulwark Stance",
          "type": "active"
        },
        {
          "id": "dragon_guard_active_7",
          "name": "Counter Slam",
          "type": "active"
        },
        {
          "id": "dragon_guard_active_8",
          "name": "Fortify",
          "type": "active"
        },
        {
          "id": "dragon_guard_active_9",
          "name": "Intercept",
          "type": "active"
        },
        {
          "id": "dragon_guard_active_10",
          "name": "Earthshaker",
          "type": "active"
        }
      ],
      "ultimate": [
        {
          "id": "dragon_guard_ultimate_1",
          "name": "Draconid Guardian: Unbreakable Citadel",
          "type": "ultimate"
        },
        {
          "id": "dragon_guard_ultimate_2",
          "name": "Mountain's Wrath",
          "type": "ultimate"
        },
        {
          "id": "dragon_guard_ultimate_3",
          "name": "Eternal Aegis",
          "type": "ultimate"
        },
        {
          "id": "dragon_guard_ultimate_4",
          "name": "Titan's Reprisal",
          "type": "ultimate"
        },
        {
          "id": "dragon_guard_ultimate_5",
          "name": "Last Bastion",
          "type": "ultimate"
        }
      ]
    },
    "unlockedPassiveSkillIds": [
      "dragon_guard_passive_1"
    ],
    "unlockedActiveSkillIds": [
      "dragon_guard_active_10",
      "dragon_guard_active_6",
      "dragon_guard_active_2",
      "dragon_guard_active_1"
    ],
    "unlockedUltimateSkillIds": [],
    "creatureSkillPools": true
  },
  {
    "id": "dragon_frost",
    "name": "Wyvern",
    "rank": "C",
    "role": "ranged",
    "race": "draconic",
    "raceSummonRequirement": "dragon",
    "creationRankRequirement": "C",
    "baseXP": 408,
    "bp": 120,
    "ap": 120,
    "hp": 68,
    "damage": 27,
    "size": 5.2,
    "icon": "🏹",
    "elementalAffinity": "fire",
    "attackElement": "fire",
    "description": "A powerful winged wyvern built for high-speed melee dives.",
    "baseStats": {
      "hp": 68,
      "damage": 27,
      "defense": 9,
      "magic": 14,
      "speed": 53,
      "accuracy": 83,
      "evasion": 63,
      "size": 5.2,
      "physicalResistance": 0.32,
      "magicalResistance": 0.32,
      "crafting": 0.3
    },
    "skills": [],
    "skillList": [
      "Frost Breath",
      "Ice Shards"
    ],
    "playstyleTemplate": "bat",
    "physicalResistance": 0.32,
    "magicalResistance": 0.32,
    "crafting": 0.3,
    "skillPools": {
      "passive": [
        {
          "id": "dragon_frost_passive_1",
          "name": "Fire Affinity",
          "type": "passive"
        },
        {
          "id": "dragon_frost_passive_2",
          "name": "Wyvern Constitution",
          "type": "passive"
        },
        {
          "id": "dragon_frost_passive_3",
          "name": "Battle Instinct",
          "type": "passive"
        },
        {
          "id": "dragon_frost_passive_4",
          "name": "Keen Awareness",
          "type": "passive"
        },
        {
          "id": "dragon_frost_passive_5",
          "name": "Relentless Resolve",
          "type": "passive"
        }
      ],
      "active": [
        {
          "id": "dragon_frost_active_1",
          "name": "Frost Breath",
          "type": "active"
        },
        {
          "id": "dragon_frost_active_2",
          "name": "Ice Shards",
          "type": "active"
        },
        {
          "id": "dragon_frost_active_3",
          "name": "Piercing Shot",
          "type": "active"
        },
        {
          "id": "dragon_frost_active_4",
          "name": "Rapid Volley",
          "type": "active"
        },
        {
          "id": "dragon_frost_active_5",
          "name": "Marked Target",
          "type": "active"
        },
        {
          "id": "dragon_frost_active_6",
          "name": "Suppressing Fire",
          "type": "active"
        },
        {
          "id": "dragon_frost_active_7",
          "name": "Focused Aim",
          "type": "active"
        },
        {
          "id": "dragon_frost_active_8",
          "name": "Elemental Bolt",
          "type": "active"
        },
        {
          "id": "dragon_frost_active_9",
          "name": "Scattershot",
          "type": "active"
        },
        {
          "id": "dragon_frost_active_10",
          "name": "Pinning Strike",
          "type": "active"
        }
      ],
      "ultimate": [
        {
          "id": "dragon_frost_ultimate_1",
          "name": "Wyvern: Starfall Barrage",
          "type": "ultimate"
        },
        {
          "id": "dragon_frost_ultimate_2",
          "name": "Horizon Piercer",
          "type": "ultimate"
        },
        {
          "id": "dragon_frost_ultimate_3",
          "name": "Tempest of Arrows",
          "type": "ultimate"
        },
        {
          "id": "dragon_frost_ultimate_4",
          "name": "Annihilation Volley",
          "type": "ultimate"
        },
        {
          "id": "dragon_frost_ultimate_5",
          "name": "Final Judgement",
          "type": "ultimate"
        }
      ]
    },
    "unlockedPassiveSkillIds": [
      "dragon_frost_passive_1"
    ],
    "unlockedActiveSkillIds": [
      "dragon_frost_active_1",
      "dragon_frost_active_7",
      "dragon_frost_active_4",
      "dragon_frost_active_10"
    ],
    "unlockedUltimateSkillIds": [],
    "creatureSkillPools": true
  },
  {
    "id": "dragon_storm",
    "name": "Salamander",
    "rank": "C",
    "role": "ranged",
    "race": "draconic",
    "raceSummonRequirement": "dragon",
    "creationRankRequirement": "C",
    "baseXP": 422,
    "bp": 160,
    "ap": 160,
    "hp": 68,
    "damage": 27,
    "size": 2.2,
    "icon": "🏹",
    "elementalAffinity": "fire",
    "attackElement": "fire",
    "description": "A fire-born salamander with resilient scales and forceful attacks.",
    "baseStats": {
      "hp": 68,
      "damage": 27,
      "defense": 9,
      "magic": 14,
      "speed": 53,
      "accuracy": 83,
      "evasion": 63,
      "size": 2.2,
      "physicalResistance": 0.32,
      "magicalResistance": 0.32,
      "crafting": 0.3
    },
    "skills": [],
    "skillList": [
      "Lightning Breath",
      "Divebomb"
    ],
    "playstyleTemplate": "bat",
    "physicalResistance": 0.32,
    "magicalResistance": 0.32,
    "crafting": 0.3,
    "skillPools": {
      "passive": [
        {
          "id": "dragon_storm_passive_1",
          "name": "Fire Affinity",
          "type": "passive"
        },
        {
          "id": "dragon_storm_passive_2",
          "name": "Salamander Constitution",
          "type": "passive"
        },
        {
          "id": "dragon_storm_passive_3",
          "name": "Battle Instinct",
          "type": "passive"
        },
        {
          "id": "dragon_storm_passive_4",
          "name": "Keen Awareness",
          "type": "passive"
        },
        {
          "id": "dragon_storm_passive_5",
          "name": "Relentless Resolve",
          "type": "passive"
        }
      ],
      "active": [
        {
          "id": "dragon_storm_active_1",
          "name": "Lightning Breath",
          "type": "active"
        },
        {
          "id": "dragon_storm_active_2",
          "name": "Divebomb",
          "type": "active"
        },
        {
          "id": "dragon_storm_active_3",
          "name": "Piercing Shot",
          "type": "active"
        },
        {
          "id": "dragon_storm_active_4",
          "name": "Rapid Volley",
          "type": "active"
        },
        {
          "id": "dragon_storm_active_5",
          "name": "Marked Target",
          "type": "active"
        },
        {
          "id": "dragon_storm_active_6",
          "name": "Suppressing Fire",
          "type": "active"
        },
        {
          "id": "dragon_storm_active_7",
          "name": "Focused Aim",
          "type": "active"
        },
        {
          "id": "dragon_storm_active_8",
          "name": "Elemental Bolt",
          "type": "active"
        },
        {
          "id": "dragon_storm_active_9",
          "name": "Scattershot",
          "type": "active"
        },
        {
          "id": "dragon_storm_active_10",
          "name": "Pinning Strike",
          "type": "active"
        }
      ],
      "ultimate": [
        {
          "id": "dragon_storm_ultimate_1",
          "name": "Salamander: Starfall Barrage",
          "type": "ultimate"
        },
        {
          "id": "dragon_storm_ultimate_2",
          "name": "Horizon Piercer",
          "type": "ultimate"
        },
        {
          "id": "dragon_storm_ultimate_3",
          "name": "Tempest of Arrows",
          "type": "ultimate"
        },
        {
          "id": "dragon_storm_ultimate_4",
          "name": "Annihilation Volley",
          "type": "ultimate"
        },
        {
          "id": "dragon_storm_ultimate_5",
          "name": "Final Judgement",
          "type": "ultimate"
        }
      ]
    },
    "unlockedPassiveSkillIds": [
      "dragon_storm_passive_5"
    ],
    "unlockedActiveSkillIds": [
      "dragon_storm_active_10",
      "dragon_storm_active_9",
      "dragon_storm_active_1",
      "dragon_storm_active_8"
    ],
    "unlockedUltimateSkillIds": [],
    "creatureSkillPools": true
  },
  {
    "id": "dragon_flameknight",
    "name": "Lava Golem",
    "rank": "B",
    "role": "melee",
    "race": "construct",
    "raceSummonRequirement": "dragon",
    "creationRankRequirement": "B",
    "baseXP": 905,
    "bp": 240,
    "ap": 240,
    "hp": 139,
    "damage": 32,
    "size": 7,
    "icon": "⚔️",
    "elementalAffinity": "fire",
    "attackElement": "fire",
    "description": "A massive lava-forged golem with immense durability.",
    "baseStats": {
      "hp": 139,
      "damage": 32,
      "defense": 28,
      "magic": 5,
      "speed": 48,
      "accuracy": 72,
      "evasion": 57,
      "size": 7,
      "physicalResistance": 0.32,
      "magicalResistance": 0.32,
      "crafting": 0.3
    },
    "skills": [],
    "skillList": [
      "Dragonfire Blade",
      "Wing Guard"
    ],
    "playstyleTemplate": "rat",
    "physicalResistance": 0.32,
    "magicalResistance": 0.32,
    "crafting": 0.3,
    "skillPools": {
      "passive": [
        {
          "id": "dragon_flameknight_passive_1",
          "name": "Fire Affinity",
          "type": "passive"
        },
        {
          "id": "dragon_flameknight_passive_2",
          "name": "Lava Golem Constitution",
          "type": "passive"
        },
        {
          "id": "dragon_flameknight_passive_3",
          "name": "Battle Instinct",
          "type": "passive"
        },
        {
          "id": "dragon_flameknight_passive_4",
          "name": "Keen Awareness",
          "type": "passive"
        },
        {
          "id": "dragon_flameknight_passive_5",
          "name": "Relentless Resolve",
          "type": "passive"
        }
      ],
      "active": [
        {
          "id": "dragon_flameknight_active_1",
          "name": "Dragonfire Blade",
          "type": "active"
        },
        {
          "id": "dragon_flameknight_active_2",
          "name": "Wing Guard",
          "type": "active"
        },
        {
          "id": "dragon_flameknight_active_3",
          "name": "Rending Strike",
          "type": "active"
        },
        {
          "id": "dragon_flameknight_active_4",
          "name": "Crushing Blow",
          "type": "active"
        },
        {
          "id": "dragon_flameknight_active_5",
          "name": "Driving Assault",
          "type": "active"
        },
        {
          "id": "dragon_flameknight_active_6",
          "name": "Sweeping Cleave",
          "type": "active"
        },
        {
          "id": "dragon_flameknight_active_7",
          "name": "Relentless Rush",
          "type": "active"
        },
        {
          "id": "dragon_flameknight_active_8",
          "name": "Guardbreaker",
          "type": "active"
        },
        {
          "id": "dragon_flameknight_active_9",
          "name": "Savage Combo",
          "type": "active"
        },
        {
          "id": "dragon_flameknight_active_10",
          "name": "Counterattack",
          "type": "active"
        }
      ],
      "ultimate": [
        {
          "id": "dragon_flameknight_ultimate_1",
          "name": "Lava Golem: Worldsplitter",
          "type": "ultimate"
        },
        {
          "id": "dragon_flameknight_ultimate_2",
          "name": "Apocalyptic Charge",
          "type": "ultimate"
        },
        {
          "id": "dragon_flameknight_ultimate_3",
          "name": "Sovereign Execution",
          "type": "ultimate"
        },
        {
          "id": "dragon_flameknight_ultimate_4",
          "name": "Cataclysmic Assault",
          "type": "ultimate"
        },
        {
          "id": "dragon_flameknight_ultimate_5",
          "name": "Endless Onslaught",
          "type": "ultimate"
        }
      ]
    },
    "unlockedPassiveSkillIds": [
      "dragon_flameknight_passive_3"
    ],
    "unlockedActiveSkillIds": [
      "dragon_flameknight_active_2",
      "dragon_flameknight_active_10",
      "dragon_flameknight_active_1",
      "dragon_flameknight_active_4"
    ],
    "unlockedUltimateSkillIds": [],
    "creatureSkillPools": true
  },
  {
    "id": "dragon_warden",
    "name": "Draconic Warden",
    "rank": "B",
    "role": "tank",
    "race": "draconic",
    "raceSummonRequirement": "dragon",
    "creationRankRequirement": "B",
    "baseXP": 860,
    "bp": 280,
    "ap": 280,
    "hp": 211,
    "damage": 27,
    "size": 5.5,
    "icon": "🛡️",
    "elementalAffinity": "fire",
    "attackElement": "fire",
    "description": "A heavily armored dragon-kind guardian.",
    "baseStats": {
      "hp": 211,
      "damage": 27,
      "defense": 57,
      "magic": 9,
      "speed": 30,
      "accuracy": 64,
      "evasion": 30,
      "size": 5.5,
      "physicalResistance": 0.32,
      "magicalResistance": 0.32,
      "crafting": 0.3
    },
    "skills": [],
    "skillList": [
      "Ancient Scales",
      "Quake Stomp"
    ],
    "playstyleTemplate": "orc",
    "physicalResistance": 0.32,
    "magicalResistance": 0.32,
    "crafting": 0.3,
    "skillPools": {
      "passive": [
        {
          "id": "dragon_warden_passive_1",
          "name": "Fire Affinity",
          "type": "passive"
        },
        {
          "id": "dragon_warden_passive_2",
          "name": "Draconic Warden Constitution",
          "type": "passive"
        },
        {
          "id": "dragon_warden_passive_3",
          "name": "Battle Instinct",
          "type": "passive"
        },
        {
          "id": "dragon_warden_passive_4",
          "name": "Keen Awareness",
          "type": "passive"
        },
        {
          "id": "dragon_warden_passive_5",
          "name": "Relentless Resolve",
          "type": "passive"
        }
      ],
      "active": [
        {
          "id": "dragon_warden_active_1",
          "name": "Ancient Scales",
          "type": "active"
        },
        {
          "id": "dragon_warden_active_2",
          "name": "Quake Stomp",
          "type": "active"
        },
        {
          "id": "dragon_warden_active_3",
          "name": "Shield Bash",
          "type": "active"
        },
        {
          "id": "dragon_warden_active_4",
          "name": "Iron Guard",
          "type": "active"
        },
        {
          "id": "dragon_warden_active_5",
          "name": "Taunting Roar",
          "type": "active"
        },
        {
          "id": "dragon_warden_active_6",
          "name": "Bulwark Stance",
          "type": "active"
        },
        {
          "id": "dragon_warden_active_7",
          "name": "Counter Slam",
          "type": "active"
        },
        {
          "id": "dragon_warden_active_8",
          "name": "Fortify",
          "type": "active"
        },
        {
          "id": "dragon_warden_active_9",
          "name": "Intercept",
          "type": "active"
        },
        {
          "id": "dragon_warden_active_10",
          "name": "Earthshaker",
          "type": "active"
        }
      ],
      "ultimate": [
        {
          "id": "dragon_warden_ultimate_1",
          "name": "Draconic Warden: Unbreakable Citadel",
          "type": "ultimate"
        },
        {
          "id": "dragon_warden_ultimate_2",
          "name": "Mountain's Wrath",
          "type": "ultimate"
        },
        {
          "id": "dragon_warden_ultimate_3",
          "name": "Eternal Aegis",
          "type": "ultimate"
        },
        {
          "id": "dragon_warden_ultimate_4",
          "name": "Titan's Reprisal",
          "type": "ultimate"
        },
        {
          "id": "dragon_warden_ultimate_5",
          "name": "Last Bastion",
          "type": "ultimate"
        }
      ]
    },
    "unlockedPassiveSkillIds": [
      "dragon_warden_passive_3"
    ],
    "unlockedActiveSkillIds": [
      "dragon_warden_active_2",
      "dragon_warden_active_10",
      "dragon_warden_active_6",
      "dragon_warden_active_4"
    ],
    "unlockedUltimateSkillIds": [],
    "creatureSkillPools": true
  },
  {
    "id": "dragon_eldersage",
    "name": "Elder Serpent",
    "rank": "A",
    "role": "support",
    "race": "draconic",
    "raceSummonRequirement": "dragon",
    "creationRankRequirement": "A",
    "baseXP": 1607,
    "bp": 400,
    "ap": 400,
    "hp": 163,
    "damage": 26,
    "size": 8,
    "icon": "✨",
    "elementalAffinity": "fire",
    "attackElement": "fire",
    "description": "An ancient serpent that channels slow, overwhelming magic.",
    "baseStats": {
      "hp": 163,
      "damage": 26,
      "defense": 29,
      "magic": 53,
      "speed": 41,
      "accuracy": 80,
      "evasion": 46,
      "size": 8,
      "physicalResistance": 0.32,
      "magicalResistance": 0.32,
      "crafting": 0.3
    },
    "skills": [],
    "skillList": [
      "Draconic Ward",
      "Breath of Renewal"
    ],
    "playstyleTemplate": "slime",
    "physicalResistance": 0.32,
    "magicalResistance": 0.32,
    "crafting": 0.3,
    "skillPools": {
      "passive": [
        {
          "id": "dragon_eldersage_passive_1",
          "name": "Fire Affinity",
          "type": "passive"
        },
        {
          "id": "dragon_eldersage_passive_2",
          "name": "Elder Serpent Constitution",
          "type": "passive"
        },
        {
          "id": "dragon_eldersage_passive_3",
          "name": "Battle Instinct",
          "type": "passive"
        },
        {
          "id": "dragon_eldersage_passive_4",
          "name": "Keen Awareness",
          "type": "passive"
        },
        {
          "id": "dragon_eldersage_passive_5",
          "name": "Relentless Resolve",
          "type": "passive"
        }
      ],
      "active": [
        {
          "id": "dragon_eldersage_active_1",
          "name": "Draconic Ward",
          "type": "active"
        },
        {
          "id": "dragon_eldersage_active_2",
          "name": "Breath of Renewal",
          "type": "active"
        },
        {
          "id": "dragon_eldersage_active_3",
          "name": "Mending Pulse",
          "type": "active"
        },
        {
          "id": "dragon_eldersage_active_4",
          "name": "Protective Ward",
          "type": "active"
        },
        {
          "id": "dragon_eldersage_active_5",
          "name": "Battle Hymn",
          "type": "active"
        },
        {
          "id": "dragon_eldersage_active_6",
          "name": "Cleansing Light",
          "type": "active"
        },
        {
          "id": "dragon_eldersage_active_7",
          "name": "Empower Ally",
          "type": "active"
        },
        {
          "id": "dragon_eldersage_active_8",
          "name": "Restorative Wave",
          "type": "active"
        },
        {
          "id": "dragon_eldersage_active_9",
          "name": "Spirit Link",
          "type": "active"
        },
        {
          "id": "dragon_eldersage_active_10",
          "name": "Sanctuary",
          "type": "active"
        }
      ],
      "ultimate": [
        {
          "id": "dragon_eldersage_ultimate_1",
          "name": "Elder Serpent: Miracle of the Ages",
          "type": "ultimate"
        },
        {
          "id": "dragon_eldersage_ultimate_2",
          "name": "Ascendant Benediction",
          "type": "ultimate"
        },
        {
          "id": "dragon_eldersage_ultimate_3",
          "name": "Celestial Renewal",
          "type": "ultimate"
        },
        {
          "id": "dragon_eldersage_ultimate_4",
          "name": "Grand Communion",
          "type": "ultimate"
        },
        {
          "id": "dragon_eldersage_ultimate_5",
          "name": "Worldward Sanctuary",
          "type": "ultimate"
        }
      ]
    },
    "unlockedPassiveSkillIds": [
      "dragon_eldersage_passive_1"
    ],
    "unlockedActiveSkillIds": [
      "dragon_eldersage_active_3",
      "dragon_eldersage_active_2",
      "dragon_eldersage_active_8",
      "dragon_eldersage_active_4"
    ],
    "unlockedUltimateSkillIds": [],
    "creatureSkillPools": true
  },
  {
    "id": "dragon_skyterror",
    "name": "Great Wyvern",
    "rank": "A",
    "role": "ranged",
    "race": "draconic",
    "raceSummonRequirement": "dragon",
    "creationRankRequirement": "A",
    "baseXP": 1553,
    "bp": 480,
    "ap": 480,
    "hp": 142,
    "damage": 57,
    "size": 8.5,
    "icon": "🏹",
    "elementalAffinity": "air",
    "attackElement": "air",
    "description": "A massive wyvern whose high-speed strikes carry immense force.",
    "baseStats": {
      "hp": 142,
      "damage": 57,
      "defense": 20,
      "magic": 28,
      "speed": 57,
      "accuracy": 86,
      "evasion": 66,
      "size": 8.5,
      "physicalResistance": 0.32,
      "magicalResistance": 0.32,
      "crafting": 0.3
    },
    "skills": [],
    "skillList": [
      "Tempest Breath",
      "Sonic Dive"
    ],
    "playstyleTemplate": "bat",
    "physicalResistance": 0.32,
    "magicalResistance": 0.32,
    "crafting": 0.3,
    "skillPools": {
      "passive": [
        {
          "id": "dragon_skyterror_passive_1",
          "name": "Air Affinity",
          "type": "passive"
        },
        {
          "id": "dragon_skyterror_passive_2",
          "name": "Great Wyvern Constitution",
          "type": "passive"
        },
        {
          "id": "dragon_skyterror_passive_3",
          "name": "Battle Instinct",
          "type": "passive"
        },
        {
          "id": "dragon_skyterror_passive_4",
          "name": "Keen Awareness",
          "type": "passive"
        },
        {
          "id": "dragon_skyterror_passive_5",
          "name": "Relentless Resolve",
          "type": "passive"
        }
      ],
      "active": [
        {
          "id": "dragon_skyterror_active_1",
          "name": "Tempest Breath",
          "type": "active"
        },
        {
          "id": "dragon_skyterror_active_2",
          "name": "Sonic Dive",
          "type": "active"
        },
        {
          "id": "dragon_skyterror_active_3",
          "name": "Piercing Shot",
          "type": "active"
        },
        {
          "id": "dragon_skyterror_active_4",
          "name": "Rapid Volley",
          "type": "active"
        },
        {
          "id": "dragon_skyterror_active_5",
          "name": "Marked Target",
          "type": "active"
        },
        {
          "id": "dragon_skyterror_active_6",
          "name": "Suppressing Fire",
          "type": "active"
        },
        {
          "id": "dragon_skyterror_active_7",
          "name": "Focused Aim",
          "type": "active"
        },
        {
          "id": "dragon_skyterror_active_8",
          "name": "Elemental Bolt",
          "type": "active"
        },
        {
          "id": "dragon_skyterror_active_9",
          "name": "Scattershot",
          "type": "active"
        },
        {
          "id": "dragon_skyterror_active_10",
          "name": "Pinning Strike",
          "type": "active"
        }
      ],
      "ultimate": [
        {
          "id": "dragon_skyterror_ultimate_1",
          "name": "Great Wyvern: Starfall Barrage",
          "type": "ultimate"
        },
        {
          "id": "dragon_skyterror_ultimate_2",
          "name": "Horizon Piercer",
          "type": "ultimate"
        },
        {
          "id": "dragon_skyterror_ultimate_3",
          "name": "Tempest of Arrows",
          "type": "ultimate"
        },
        {
          "id": "dragon_skyterror_ultimate_4",
          "name": "Annihilation Volley",
          "type": "ultimate"
        },
        {
          "id": "dragon_skyterror_ultimate_5",
          "name": "Final Judgement",
          "type": "ultimate"
        }
      ]
    },
    "unlockedPassiveSkillIds": [
      "dragon_skyterror_passive_4"
    ],
    "unlockedActiveSkillIds": [
      "dragon_skyterror_active_10",
      "dragon_skyterror_active_2",
      "dragon_skyterror_active_3",
      "dragon_skyterror_active_1"
    ],
    "unlockedUltimateSkillIds": [],
    "creatureSkillPools": true
  },
  {
    "id": "dragon_ancient",
    "name": "Ancient Dragon",
    "rank": "S",
    "role": "tank",
    "race": "draconic",
    "raceSummonRequirement": "dragon",
    "creationRankRequirement": "S",
    "baseXP": 2407,
    "bp": 700,
    "ap": 700,
    "hp": 431,
    "damage": 55,
    "size": 10,
    "icon": "🛡️",
    "elementalAffinity": "fire",
    "attackElement": "fire",
    "description": "An ancient dragon with immense health and formidable resistances.",
    "baseStats": {
      "hp": 431,
      "damage": 55,
      "defense": 119,
      "magic": 18,
      "speed": 35,
      "accuracy": 69,
      "evasion": 35,
      "size": 10,
      "physicalResistance": 0.32,
      "magicalResistance": 0.32,
      "crafting": 0.3
    },
    "skills": [],
    "skillList": [
      "Cataclysm Breath",
      "Worldscale"
    ],
    "playstyleTemplate": "orc",
    "physicalResistance": 0.32,
    "magicalResistance": 0.32,
    "crafting": 0.3,
    "skillPools": {
      "passive": [
        {
          "id": "dragon_ancient_passive_1",
          "name": "Fire Affinity",
          "type": "passive"
        },
        {
          "id": "dragon_ancient_passive_2",
          "name": "Ancient Dragon Constitution",
          "type": "passive"
        },
        {
          "id": "dragon_ancient_passive_3",
          "name": "Battle Instinct",
          "type": "passive"
        },
        {
          "id": "dragon_ancient_passive_4",
          "name": "Keen Awareness",
          "type": "passive"
        },
        {
          "id": "dragon_ancient_passive_5",
          "name": "Relentless Resolve",
          "type": "passive"
        }
      ],
      "active": [
        {
          "id": "dragon_ancient_active_1",
          "name": "Cataclysm Breath",
          "type": "active"
        },
        {
          "id": "dragon_ancient_active_2",
          "name": "Worldscale",
          "type": "active"
        },
        {
          "id": "dragon_ancient_active_3",
          "name": "Shield Bash",
          "type": "active"
        },
        {
          "id": "dragon_ancient_active_4",
          "name": "Iron Guard",
          "type": "active"
        },
        {
          "id": "dragon_ancient_active_5",
          "name": "Taunting Roar",
          "type": "active"
        },
        {
          "id": "dragon_ancient_active_6",
          "name": "Bulwark Stance",
          "type": "active"
        },
        {
          "id": "dragon_ancient_active_7",
          "name": "Counter Slam",
          "type": "active"
        },
        {
          "id": "dragon_ancient_active_8",
          "name": "Fortify",
          "type": "active"
        },
        {
          "id": "dragon_ancient_active_9",
          "name": "Intercept",
          "type": "active"
        },
        {
          "id": "dragon_ancient_active_10",
          "name": "Earthshaker",
          "type": "active"
        }
      ],
      "ultimate": [
        {
          "id": "dragon_ancient_ultimate_1",
          "name": "Ancient Dragon: Unbreakable Citadel",
          "type": "ultimate"
        },
        {
          "id": "dragon_ancient_ultimate_2",
          "name": "Mountain's Wrath",
          "type": "ultimate"
        },
        {
          "id": "dragon_ancient_ultimate_3",
          "name": "Eternal Aegis",
          "type": "ultimate"
        },
        {
          "id": "dragon_ancient_ultimate_4",
          "name": "Titan's Reprisal",
          "type": "ultimate"
        },
        {
          "id": "dragon_ancient_ultimate_5",
          "name": "Last Bastion",
          "type": "ultimate"
        }
      ]
    },
    "unlockedPassiveSkillIds": [
      "dragon_ancient_passive_4"
    ],
    "unlockedActiveSkillIds": [
      "dragon_ancient_active_2",
      "dragon_ancient_active_6",
      "dragon_ancient_active_7",
      "dragon_ancient_active_10"
    ],
    "unlockedUltimateSkillIds": [],
    "creatureSkillPools": true
  },
  {
    "id": "dragon_primordial",
    "name": "Primordial Dragon",
    "rank": "S",
    "role": "melee",
    "race": "draconic",
    "raceSummonRequirement": "dragon",
    "creationRankRequirement": "S",
    "baseXP": 2374,
    "bp": 850,
    "ap": 850,
    "hp": 282,
    "damage": 68,
    "size": 10,
    "icon": "⚔️",
    "elementalAffinity": "fire",
    "attackElement": "fire",
    "description": "A primordial dragon-kind sovereign wielding devastating magic.",
    "baseStats": {
      "hp": 282,
      "damage": 68,
      "defense": 56,
      "magic": 11,
      "speed": 54,
      "accuracy": 77,
      "evasion": 62,
      "size": 10,
      "physicalResistance": 0.32,
      "magicalResistance": 0.32,
      "crafting": 0.3
    },
    "skills": [],
    "skillList": [
      "Primordial Flame",
      "Continental Ruin"
    ],
    "playstyleTemplate": "rat",
    "physicalResistance": 0.32,
    "magicalResistance": 0.32,
    "crafting": 0.3,
    "skillPools": {
      "passive": [
        {
          "id": "dragon_primordial_passive_1",
          "name": "Fire Affinity",
          "type": "passive"
        },
        {
          "id": "dragon_primordial_passive_2",
          "name": "Primordial Dragon Constitution",
          "type": "passive"
        },
        {
          "id": "dragon_primordial_passive_3",
          "name": "Battle Instinct",
          "type": "passive"
        },
        {
          "id": "dragon_primordial_passive_4",
          "name": "Keen Awareness",
          "type": "passive"
        },
        {
          "id": "dragon_primordial_passive_5",
          "name": "Relentless Resolve",
          "type": "passive"
        }
      ],
      "active": [
        {
          "id": "dragon_primordial_active_1",
          "name": "Primordial Flame",
          "type": "active"
        },
        {
          "id": "dragon_primordial_active_2",
          "name": "Continental Ruin",
          "type": "active"
        },
        {
          "id": "dragon_primordial_active_3",
          "name": "Rending Strike",
          "type": "active"
        },
        {
          "id": "dragon_primordial_active_4",
          "name": "Crushing Blow",
          "type": "active"
        },
        {
          "id": "dragon_primordial_active_5",
          "name": "Driving Assault",
          "type": "active"
        },
        {
          "id": "dragon_primordial_active_6",
          "name": "Sweeping Cleave",
          "type": "active"
        },
        {
          "id": "dragon_primordial_active_7",
          "name": "Relentless Rush",
          "type": "active"
        },
        {
          "id": "dragon_primordial_active_8",
          "name": "Guardbreaker",
          "type": "active"
        },
        {
          "id": "dragon_primordial_active_9",
          "name": "Savage Combo",
          "type": "active"
        },
        {
          "id": "dragon_primordial_active_10",
          "name": "Counterattack",
          "type": "active"
        }
      ],
      "ultimate": [
        {
          "id": "dragon_primordial_ultimate_1",
          "name": "Primordial Dragon: Worldsplitter",
          "type": "ultimate"
        },
        {
          "id": "dragon_primordial_ultimate_2",
          "name": "Apocalyptic Charge",
          "type": "ultimate"
        },
        {
          "id": "dragon_primordial_ultimate_3",
          "name": "Sovereign Execution",
          "type": "ultimate"
        },
        {
          "id": "dragon_primordial_ultimate_4",
          "name": "Cataclysmic Assault",
          "type": "ultimate"
        },
        {
          "id": "dragon_primordial_ultimate_5",
          "name": "Endless Onslaught",
          "type": "ultimate"
        }
      ]
    },
    "unlockedPassiveSkillIds": [
      "dragon_primordial_passive_4"
    ],
    "unlockedActiveSkillIds": [
      "dragon_primordial_active_9",
      "dragon_primordial_active_6",
      "dragon_primordial_active_5",
      "dragon_primordial_active_8"
    ],
    "unlockedUltimateSkillIds": [],
    "creatureSkillPools": true
  },
  {
    "id": "fallen_angel_watcher",
    "name": "Exiled Watcher",
    "rank": "E",
    "role": "ranged",
    "race": "angel",
    "raceSummonRequirement": "fallen_angel",
    "creationRankRequirement": "E",
    "baseXP": 49,
    "bp": 5,
    "ap": 5,
    "hp": 22,
    "damage": 10,
    "size": 0.5,
    "icon": "🏹",
    "elementalAffinity": "light",
    "attackElement": "light",
    "description": "E-rank exiled watcher bound to the fallen angel lineage.",
    "baseStats": {
      "hp": 22,
      "damage": 10,
      "defense": 3,
      "magic": 11,
      "speed": 66,
      "accuracy": 82,
      "evasion": 62,
      "size": 0.5,
      "physicalResistance": 0.1,
      "magicalResistance": 0.24,
      "crafting": 0.25
    },
    "skills": [],
    "skillList": [
      "Judging Ray",
      "Wing Step"
    ],
    "playstyleTemplate": "bat",
    "physicalResistance": 0.1,
    "magicalResistance": 0.24,
    "crafting": 0.25,
    "magicAttackMultiplier": 1.2,
    "racialCombatTraits": [
      "exceptional_magic_attacks",
      "high_magical_defense"
    ],
    "skillPools": {
      "passive": [
        {
          "id": "fallen_angel_watcher_passive_1",
          "name": "Light Affinity",
          "type": "passive"
        },
        {
          "id": "fallen_angel_watcher_passive_2",
          "name": "Exiled Watcher Constitution",
          "type": "passive"
        },
        {
          "id": "fallen_angel_watcher_passive_3",
          "name": "Battle Instinct",
          "type": "passive"
        },
        {
          "id": "fallen_angel_watcher_passive_4",
          "name": "Keen Awareness",
          "type": "passive"
        },
        {
          "id": "fallen_angel_watcher_passive_5",
          "name": "Relentless Resolve",
          "type": "passive"
        }
      ],
      "active": [
        {
          "id": "fallen_angel_watcher_active_1",
          "name": "Judging Ray",
          "type": "active"
        },
        {
          "id": "fallen_angel_watcher_active_2",
          "name": "Wing Step",
          "type": "active"
        },
        {
          "id": "fallen_angel_watcher_active_3",
          "name": "Piercing Shot",
          "type": "active"
        },
        {
          "id": "fallen_angel_watcher_active_4",
          "name": "Rapid Volley",
          "type": "active"
        },
        {
          "id": "fallen_angel_watcher_active_5",
          "name": "Marked Target",
          "type": "active"
        },
        {
          "id": "fallen_angel_watcher_active_6",
          "name": "Suppressing Fire",
          "type": "active"
        },
        {
          "id": "fallen_angel_watcher_active_7",
          "name": "Focused Aim",
          "type": "active"
        },
        {
          "id": "fallen_angel_watcher_active_8",
          "name": "Elemental Bolt",
          "type": "active"
        },
        {
          "id": "fallen_angel_watcher_active_9",
          "name": "Scattershot",
          "type": "active"
        },
        {
          "id": "fallen_angel_watcher_active_10",
          "name": "Pinning Strike",
          "type": "active"
        }
      ],
      "ultimate": [
        {
          "id": "fallen_angel_watcher_ultimate_1",
          "name": "Exiled Watcher: Starfall Barrage",
          "type": "ultimate"
        },
        {
          "id": "fallen_angel_watcher_ultimate_2",
          "name": "Horizon Piercer",
          "type": "ultimate"
        },
        {
          "id": "fallen_angel_watcher_ultimate_3",
          "name": "Tempest of Arrows",
          "type": "ultimate"
        },
        {
          "id": "fallen_angel_watcher_ultimate_4",
          "name": "Annihilation Volley",
          "type": "ultimate"
        },
        {
          "id": "fallen_angel_watcher_ultimate_5",
          "name": "Final Judgement",
          "type": "ultimate"
        }
      ]
    },
    "unlockedPassiveSkillIds": [
      "fallen_angel_watcher_passive_5"
    ],
    "unlockedActiveSkillIds": [
      "fallen_angel_watcher_active_3",
      "fallen_angel_watcher_active_7",
      "fallen_angel_watcher_active_8",
      "fallen_angel_watcher_active_5"
    ],
    "unlockedUltimateSkillIds": [],
    "creatureSkillPools": true
  },
  {
    "id": "fallen_angel_penitent",
    "name": "Penitent",
    "rank": "D",
    "role": "melee",
    "race": "angel",
    "raceSummonRequirement": "fallen_angel",
    "creationRankRequirement": "D",
    "baseXP": 142,
    "bp": 20,
    "ap": 20,
    "hp": 37,
    "damage": 11,
    "size": 1,
    "icon": "⚔️",
    "elementalAffinity": "light",
    "attackElement": "light",
    "description": "D-rank penitent bound to the fallen angel lineage.",
    "baseStats": {
      "hp": 37,
      "damage": 11,
      "defense": 7,
      "magic": 4,
      "speed": 59,
      "accuracy": 70,
      "evasion": 55,
      "size": 1,
      "physicalResistance": 0.11,
      "magicalResistance": 0.27,
      "crafting": 0.25
    },
    "skills": [],
    "skillList": [
      "Sunder Sin",
      "Last Prayer"
    ],
    "playstyleTemplate": "rat",
    "physicalResistance": 0.11,
    "magicalResistance": 0.27,
    "crafting": 0.25,
    "magicAttackMultiplier": 1.3,
    "racialCombatTraits": [
      "exceptional_magic_attacks",
      "high_magical_defense"
    ],
    "skillPools": {
      "passive": [
        {
          "id": "fallen_angel_penitent_passive_1",
          "name": "Light Affinity",
          "type": "passive"
        },
        {
          "id": "fallen_angel_penitent_passive_2",
          "name": "Penitent Constitution",
          "type": "passive"
        },
        {
          "id": "fallen_angel_penitent_passive_3",
          "name": "Battle Instinct",
          "type": "passive"
        },
        {
          "id": "fallen_angel_penitent_passive_4",
          "name": "Keen Awareness",
          "type": "passive"
        },
        {
          "id": "fallen_angel_penitent_passive_5",
          "name": "Relentless Resolve",
          "type": "passive"
        }
      ],
      "active": [
        {
          "id": "fallen_angel_penitent_active_1",
          "name": "Sunder Sin",
          "type": "active"
        },
        {
          "id": "fallen_angel_penitent_active_2",
          "name": "Last Prayer",
          "type": "active"
        },
        {
          "id": "fallen_angel_penitent_active_3",
          "name": "Rending Strike",
          "type": "active"
        },
        {
          "id": "fallen_angel_penitent_active_4",
          "name": "Crushing Blow",
          "type": "active"
        },
        {
          "id": "fallen_angel_penitent_active_5",
          "name": "Driving Assault",
          "type": "active"
        },
        {
          "id": "fallen_angel_penitent_active_6",
          "name": "Sweeping Cleave",
          "type": "active"
        },
        {
          "id": "fallen_angel_penitent_active_7",
          "name": "Relentless Rush",
          "type": "active"
        },
        {
          "id": "fallen_angel_penitent_active_8",
          "name": "Guardbreaker",
          "type": "active"
        },
        {
          "id": "fallen_angel_penitent_active_9",
          "name": "Savage Combo",
          "type": "active"
        },
        {
          "id": "fallen_angel_penitent_active_10",
          "name": "Counterattack",
          "type": "active"
        }
      ],
      "ultimate": [
        {
          "id": "fallen_angel_penitent_ultimate_1",
          "name": "Penitent: Worldsplitter",
          "type": "ultimate"
        },
        {
          "id": "fallen_angel_penitent_ultimate_2",
          "name": "Apocalyptic Charge",
          "type": "ultimate"
        },
        {
          "id": "fallen_angel_penitent_ultimate_3",
          "name": "Sovereign Execution",
          "type": "ultimate"
        },
        {
          "id": "fallen_angel_penitent_ultimate_4",
          "name": "Cataclysmic Assault",
          "type": "ultimate"
        },
        {
          "id": "fallen_angel_penitent_ultimate_5",
          "name": "Endless Onslaught",
          "type": "ultimate"
        }
      ]
    },
    "unlockedPassiveSkillIds": [
      "fallen_angel_penitent_passive_3"
    ],
    "unlockedActiveSkillIds": [
      "fallen_angel_penitent_active_3",
      "fallen_angel_penitent_active_2",
      "fallen_angel_penitent_active_7",
      "fallen_angel_penitent_active_9"
    ],
    "unlockedUltimateSkillIds": [],
    "creatureSkillPools": true
  },
  {
    "id": "fallen_angel_cherub",
    "name": "Fallen Cherub",
    "rank": "D",
    "role": "support",
    "race": "angel",
    "raceSummonRequirement": "fallen_angel",
    "creationRankRequirement": "D",
    "baseXP": 119,
    "bp": 60,
    "ap": 60,
    "hp": 30,
    "damage": 6,
    "size": 0.5,
    "icon": "✨",
    "elementalAffinity": "light",
    "attackElement": "light",
    "description": "D-rank fallen cherub bound to the fallen angel lineage.",
    "baseStats": {
      "hp": 30,
      "damage": 6,
      "defense": 5,
      "magic": 26,
      "speed": 47,
      "accuracy": 76,
      "evasion": 42,
      "size": 0.5,
      "physicalResistance": 0.11,
      "magicalResistance": 0.27,
      "crafting": 0.25
    },
    "skills": [],
    "skillList": [
      "Dimmed Blessing",
      "Wing Shield"
    ],
    "playstyleTemplate": "slime",
    "physicalResistance": 0.11,
    "magicalResistance": 0.27,
    "crafting": 0.25,
    "magicAttackMultiplier": 1.3,
    "racialCombatTraits": [
      "exceptional_magic_attacks",
      "high_magical_defense"
    ],
    "skillPools": {
      "passive": [
        {
          "id": "fallen_angel_cherub_passive_1",
          "name": "Light Affinity",
          "type": "passive"
        },
        {
          "id": "fallen_angel_cherub_passive_2",
          "name": "Fallen Cherub Constitution",
          "type": "passive"
        },
        {
          "id": "fallen_angel_cherub_passive_3",
          "name": "Battle Instinct",
          "type": "passive"
        },
        {
          "id": "fallen_angel_cherub_passive_4",
          "name": "Keen Awareness",
          "type": "passive"
        },
        {
          "id": "fallen_angel_cherub_passive_5",
          "name": "Relentless Resolve",
          "type": "passive"
        }
      ],
      "active": [
        {
          "id": "fallen_angel_cherub_active_1",
          "name": "Dimmed Blessing",
          "type": "active"
        },
        {
          "id": "fallen_angel_cherub_active_2",
          "name": "Wing Shield",
          "type": "active"
        },
        {
          "id": "fallen_angel_cherub_active_3",
          "name": "Mending Pulse",
          "type": "active"
        },
        {
          "id": "fallen_angel_cherub_active_4",
          "name": "Protective Ward",
          "type": "active"
        },
        {
          "id": "fallen_angel_cherub_active_5",
          "name": "Battle Hymn",
          "type": "active"
        },
        {
          "id": "fallen_angel_cherub_active_6",
          "name": "Cleansing Light",
          "type": "active"
        },
        {
          "id": "fallen_angel_cherub_active_7",
          "name": "Empower Ally",
          "type": "active"
        },
        {
          "id": "fallen_angel_cherub_active_8",
          "name": "Restorative Wave",
          "type": "active"
        },
        {
          "id": "fallen_angel_cherub_active_9",
          "name": "Spirit Link",
          "type": "active"
        },
        {
          "id": "fallen_angel_cherub_active_10",
          "name": "Sanctuary",
          "type": "active"
        }
      ],
      "ultimate": [
        {
          "id": "fallen_angel_cherub_ultimate_1",
          "name": "Fallen Cherub: Miracle of the Ages",
          "type": "ultimate"
        },
        {
          "id": "fallen_angel_cherub_ultimate_2",
          "name": "Ascendant Benediction",
          "type": "ultimate"
        },
        {
          "id": "fallen_angel_cherub_ultimate_3",
          "name": "Celestial Renewal",
          "type": "ultimate"
        },
        {
          "id": "fallen_angel_cherub_ultimate_4",
          "name": "Grand Communion",
          "type": "ultimate"
        },
        {
          "id": "fallen_angel_cherub_ultimate_5",
          "name": "Worldward Sanctuary",
          "type": "ultimate"
        }
      ]
    },
    "unlockedPassiveSkillIds": [
      "fallen_angel_cherub_passive_5"
    ],
    "unlockedActiveSkillIds": [
      "fallen_angel_cherub_active_9",
      "fallen_angel_cherub_active_4",
      "fallen_angel_cherub_active_2",
      "fallen_angel_cherub_active_10"
    ],
    "unlockedUltimateSkillIds": [],
    "creatureSkillPools": true
  },
  {
    "id": "fallen_angel_justicar",
    "name": "Fallen Justicar",
    "rank": "C",
    "role": "tank",
    "race": "angel",
    "raceSummonRequirement": "fallen_angel",
    "creationRankRequirement": "C",
    "baseXP": 412,
    "bp": 100,
    "ap": 100,
    "hp": 85,
    "damage": 14,
    "size": 1.6,
    "icon": "🛡️",
    "elementalAffinity": "light",
    "attackElement": "light",
    "description": "C-rank fallen justicar bound to the fallen angel lineage.",
    "baseStats": {
      "hp": 85,
      "damage": 14,
      "defense": 24,
      "magic": 11,
      "speed": 37,
      "accuracy": 63,
      "evasion": 29,
      "size": 1.6,
      "physicalResistance": 0.12,
      "magicalResistance": 0.3,
      "crafting": 0.25
    },
    "skills": [],
    "skillList": [
      "Judgment Guard",
      "Radiant Spear"
    ],
    "playstyleTemplate": "orc",
    "physicalResistance": 0.12,
    "magicalResistance": 0.3,
    "crafting": 0.25,
    "magicAttackMultiplier": 1.4,
    "racialCombatTraits": [
      "exceptional_magic_attacks",
      "high_magical_defense"
    ],
    "skillPools": {
      "passive": [
        {
          "id": "fallen_angel_justicar_passive_1",
          "name": "Light Affinity",
          "type": "passive"
        },
        {
          "id": "fallen_angel_justicar_passive_2",
          "name": "Fallen Justicar Constitution",
          "type": "passive"
        },
        {
          "id": "fallen_angel_justicar_passive_3",
          "name": "Battle Instinct",
          "type": "passive"
        },
        {
          "id": "fallen_angel_justicar_passive_4",
          "name": "Keen Awareness",
          "type": "passive"
        },
        {
          "id": "fallen_angel_justicar_passive_5",
          "name": "Relentless Resolve",
          "type": "passive"
        }
      ],
      "active": [
        {
          "id": "fallen_angel_justicar_active_1",
          "name": "Judgment Guard",
          "type": "active"
        },
        {
          "id": "fallen_angel_justicar_active_2",
          "name": "Radiant Spear",
          "type": "active"
        },
        {
          "id": "fallen_angel_justicar_active_3",
          "name": "Shield Bash",
          "type": "active"
        },
        {
          "id": "fallen_angel_justicar_active_4",
          "name": "Iron Guard",
          "type": "active"
        },
        {
          "id": "fallen_angel_justicar_active_5",
          "name": "Taunting Roar",
          "type": "active"
        },
        {
          "id": "fallen_angel_justicar_active_6",
          "name": "Bulwark Stance",
          "type": "active"
        },
        {
          "id": "fallen_angel_justicar_active_7",
          "name": "Counter Slam",
          "type": "active"
        },
        {
          "id": "fallen_angel_justicar_active_8",
          "name": "Fortify",
          "type": "active"
        },
        {
          "id": "fallen_angel_justicar_active_9",
          "name": "Intercept",
          "type": "active"
        },
        {
          "id": "fallen_angel_justicar_active_10",
          "name": "Earthshaker",
          "type": "active"
        }
      ],
      "ultimate": [
        {
          "id": "fallen_angel_justicar_ultimate_1",
          "name": "Fallen Justicar: Unbreakable Citadel",
          "type": "ultimate"
        },
        {
          "id": "fallen_angel_justicar_ultimate_2",
          "name": "Mountain's Wrath",
          "type": "ultimate"
        },
        {
          "id": "fallen_angel_justicar_ultimate_3",
          "name": "Eternal Aegis",
          "type": "ultimate"
        },
        {
          "id": "fallen_angel_justicar_ultimate_4",
          "name": "Titan's Reprisal",
          "type": "ultimate"
        },
        {
          "id": "fallen_angel_justicar_ultimate_5",
          "name": "Last Bastion",
          "type": "ultimate"
        }
      ]
    },
    "unlockedPassiveSkillIds": [
      "fallen_angel_justicar_passive_2"
    ],
    "unlockedActiveSkillIds": [
      "fallen_angel_justicar_active_1",
      "fallen_angel_justicar_active_4",
      "fallen_angel_justicar_active_10",
      "fallen_angel_justicar_active_7"
    ],
    "unlockedUltimateSkillIds": [],
    "creatureSkillPools": true
  },
  {
    "id": "fallen_angel_oracle",
    "name": "Ashen Oracle",
    "rank": "C",
    "role": "support",
    "race": "angel",
    "raceSummonRequirement": "fallen_angel",
    "creationRankRequirement": "C",
    "baseXP": 310,
    "bp": 120,
    "ap": 120,
    "hp": 46,
    "damage": 9,
    "size": 1.1,
    "icon": "✨",
    "elementalAffinity": "dark",
    "attackElement": "dark",
    "description": "C-rank ashen oracle bound to the fallen angel lineage.",
    "baseStats": {
      "hp": 46,
      "damage": 9,
      "defense": 8,
      "magic": 41,
      "speed": 49,
      "accuracy": 77,
      "evasion": 43,
      "size": 1.1,
      "physicalResistance": 0.12,
      "magicalResistance": 0.3,
      "crafting": 0.25
    },
    "skills": [],
    "skillList": [
      "Omen of Ruin",
      "Prophecy"
    ],
    "playstyleTemplate": "slime",
    "physicalResistance": 0.12,
    "magicalResistance": 0.3,
    "crafting": 0.25,
    "magicAttackMultiplier": 1.4,
    "racialCombatTraits": [
      "exceptional_magic_attacks",
      "high_magical_defense"
    ],
    "skillPools": {
      "passive": [
        {
          "id": "fallen_angel_oracle_passive_1",
          "name": "Dark Affinity",
          "type": "passive"
        },
        {
          "id": "fallen_angel_oracle_passive_2",
          "name": "Ashen Oracle Constitution",
          "type": "passive"
        },
        {
          "id": "fallen_angel_oracle_passive_3",
          "name": "Battle Instinct",
          "type": "passive"
        },
        {
          "id": "fallen_angel_oracle_passive_4",
          "name": "Keen Awareness",
          "type": "passive"
        },
        {
          "id": "fallen_angel_oracle_passive_5",
          "name": "Relentless Resolve",
          "type": "passive"
        }
      ],
      "active": [
        {
          "id": "fallen_angel_oracle_active_1",
          "name": "Omen of Ruin",
          "type": "active"
        },
        {
          "id": "fallen_angel_oracle_active_2",
          "name": "Prophecy",
          "type": "active"
        },
        {
          "id": "fallen_angel_oracle_active_3",
          "name": "Mending Pulse",
          "type": "active"
        },
        {
          "id": "fallen_angel_oracle_active_4",
          "name": "Protective Ward",
          "type": "active"
        },
        {
          "id": "fallen_angel_oracle_active_5",
          "name": "Battle Hymn",
          "type": "active"
        },
        {
          "id": "fallen_angel_oracle_active_6",
          "name": "Cleansing Light",
          "type": "active"
        },
        {
          "id": "fallen_angel_oracle_active_7",
          "name": "Empower Ally",
          "type": "active"
        },
        {
          "id": "fallen_angel_oracle_active_8",
          "name": "Restorative Wave",
          "type": "active"
        },
        {
          "id": "fallen_angel_oracle_active_9",
          "name": "Spirit Link",
          "type": "active"
        },
        {
          "id": "fallen_angel_oracle_active_10",
          "name": "Sanctuary",
          "type": "active"
        }
      ],
      "ultimate": [
        {
          "id": "fallen_angel_oracle_ultimate_1",
          "name": "Ashen Oracle: Miracle of the Ages",
          "type": "ultimate"
        },
        {
          "id": "fallen_angel_oracle_ultimate_2",
          "name": "Ascendant Benediction",
          "type": "ultimate"
        },
        {
          "id": "fallen_angel_oracle_ultimate_3",
          "name": "Celestial Renewal",
          "type": "ultimate"
        },
        {
          "id": "fallen_angel_oracle_ultimate_4",
          "name": "Grand Communion",
          "type": "ultimate"
        },
        {
          "id": "fallen_angel_oracle_ultimate_5",
          "name": "Worldward Sanctuary",
          "type": "ultimate"
        }
      ]
    },
    "unlockedPassiveSkillIds": [
      "fallen_angel_oracle_passive_2"
    ],
    "unlockedActiveSkillIds": [
      "fallen_angel_oracle_active_9",
      "fallen_angel_oracle_active_2",
      "fallen_angel_oracle_active_5",
      "fallen_angel_oracle_active_6"
    ],
    "unlockedUltimateSkillIds": [],
    "creatureSkillPools": true
  },
  {
    "id": "fallen_angel_serapharcher",
    "name": "Seraph Archer",
    "rank": "C",
    "role": "ranged",
    "race": "angel",
    "raceSummonRequirement": "fallen_angel",
    "creationRankRequirement": "C",
    "baseXP": 295,
    "bp": 160,
    "ap": 160,
    "hp": 40,
    "damage": 20,
    "size": 0.6,
    "icon": "🏹",
    "elementalAffinity": "light",
    "attackElement": "light",
    "description": "C-rank seraph archer bound to the fallen angel lineage.",
    "baseStats": {
      "hp": 40,
      "damage": 20,
      "defense": 5,
      "magic": 23,
      "speed": 69,
      "accuracy": 83,
      "evasion": 63,
      "size": 0.6,
      "physicalResistance": 0.12,
      "magicalResistance": 0.3,
      "crafting": 0.25
    },
    "skills": [],
    "skillList": [
      "Piercing Halo",
      "Sevenfold Shot"
    ],
    "playstyleTemplate": "bat",
    "physicalResistance": 0.12,
    "magicalResistance": 0.3,
    "crafting": 0.25,
    "magicAttackMultiplier": 1.4,
    "racialCombatTraits": [
      "exceptional_magic_attacks",
      "high_magical_defense"
    ],
    "skillPools": {
      "passive": [
        {
          "id": "fallen_angel_serapharcher_passive_1",
          "name": "Light Affinity",
          "type": "passive"
        },
        {
          "id": "fallen_angel_serapharcher_passive_2",
          "name": "Seraph Archer Constitution",
          "type": "passive"
        },
        {
          "id": "fallen_angel_serapharcher_passive_3",
          "name": "Battle Instinct",
          "type": "passive"
        },
        {
          "id": "fallen_angel_serapharcher_passive_4",
          "name": "Keen Awareness",
          "type": "passive"
        },
        {
          "id": "fallen_angel_serapharcher_passive_5",
          "name": "Relentless Resolve",
          "type": "passive"
        }
      ],
      "active": [
        {
          "id": "fallen_angel_serapharcher_active_1",
          "name": "Piercing Halo",
          "type": "active"
        },
        {
          "id": "fallen_angel_serapharcher_active_2",
          "name": "Sevenfold Shot",
          "type": "active"
        },
        {
          "id": "fallen_angel_serapharcher_active_3",
          "name": "Piercing Shot",
          "type": "active"
        },
        {
          "id": "fallen_angel_serapharcher_active_4",
          "name": "Rapid Volley",
          "type": "active"
        },
        {
          "id": "fallen_angel_serapharcher_active_5",
          "name": "Marked Target",
          "type": "active"
        },
        {
          "id": "fallen_angel_serapharcher_active_6",
          "name": "Suppressing Fire",
          "type": "active"
        },
        {
          "id": "fallen_angel_serapharcher_active_7",
          "name": "Focused Aim",
          "type": "active"
        },
        {
          "id": "fallen_angel_serapharcher_active_8",
          "name": "Elemental Bolt",
          "type": "active"
        },
        {
          "id": "fallen_angel_serapharcher_active_9",
          "name": "Scattershot",
          "type": "active"
        },
        {
          "id": "fallen_angel_serapharcher_active_10",
          "name": "Pinning Strike",
          "type": "active"
        }
      ],
      "ultimate": [
        {
          "id": "fallen_angel_serapharcher_ultimate_1",
          "name": "Seraph Archer: Starfall Barrage",
          "type": "ultimate"
        },
        {
          "id": "fallen_angel_serapharcher_ultimate_2",
          "name": "Horizon Piercer",
          "type": "ultimate"
        },
        {
          "id": "fallen_angel_serapharcher_ultimate_3",
          "name": "Tempest of Arrows",
          "type": "ultimate"
        },
        {
          "id": "fallen_angel_serapharcher_ultimate_4",
          "name": "Annihilation Volley",
          "type": "ultimate"
        },
        {
          "id": "fallen_angel_serapharcher_ultimate_5",
          "name": "Final Judgement",
          "type": "ultimate"
        }
      ]
    },
    "unlockedPassiveSkillIds": [
      "fallen_angel_serapharcher_passive_2"
    ],
    "unlockedActiveSkillIds": [
      "fallen_angel_serapharcher_active_4",
      "fallen_angel_serapharcher_active_8",
      "fallen_angel_serapharcher_active_1",
      "fallen_angel_serapharcher_active_6"
    ],
    "unlockedUltimateSkillIds": [],
    "creatureSkillPools": true
  },
  {
    "id": "fallen_angel_vengeance",
    "name": "Vengeance Knight",
    "rank": "B",
    "role": "melee",
    "race": "angel",
    "raceSummonRequirement": "fallen_angel",
    "creationRankRequirement": "B",
    "baseXP": 745,
    "bp": 240,
    "ap": 240,
    "hp": 82,
    "damage": 24,
    "size": 1.8,
    "icon": "⚔️",
    "elementalAffinity": "light",
    "attackElement": "light",
    "description": "B-rank vengeance knight bound to the fallen angel lineage.",
    "baseStats": {
      "hp": 82,
      "damage": 24,
      "defense": 17,
      "magic": 9,
      "speed": 63,
      "accuracy": 72,
      "evasion": 57,
      "size": 1.8,
      "physicalResistance": 0.14,
      "magicalResistance": 0.34,
      "crafting": 0.25
    },
    "skills": [],
    "skillList": [
      "Retribution",
      "Winged Charge",
      "Cataclysmic Smite"
    ],
    "playstyleTemplate": "rat",
    "physicalResistance": 0.14,
    "magicalResistance": 0.34,
    "crafting": 0.25,
    "magicAttackMultiplier": 1.5,
    "racialCombatTraits": [
      "exceptional_magic_attacks",
      "high_magical_defense"
    ],
    "skillPools": {
      "passive": [
        {
          "id": "fallen_angel_vengeance_passive_1",
          "name": "Light Affinity",
          "type": "passive"
        },
        {
          "id": "fallen_angel_vengeance_passive_2",
          "name": "Vengeance Knight Constitution",
          "type": "passive"
        },
        {
          "id": "fallen_angel_vengeance_passive_3",
          "name": "Battle Instinct",
          "type": "passive"
        },
        {
          "id": "fallen_angel_vengeance_passive_4",
          "name": "Keen Awareness",
          "type": "passive"
        },
        {
          "id": "fallen_angel_vengeance_passive_5",
          "name": "Relentless Resolve",
          "type": "passive"
        }
      ],
      "active": [
        {
          "id": "fallen_angel_vengeance_active_1",
          "name": "Retribution",
          "type": "active"
        },
        {
          "id": "fallen_angel_vengeance_active_2",
          "name": "Winged Charge",
          "type": "active"
        },
        {
          "id": "fallen_angel_vengeance_active_3",
          "name": "Cataclysmic Smite",
          "type": "active"
        },
        {
          "id": "fallen_angel_vengeance_active_4",
          "name": "Rending Strike",
          "type": "active"
        },
        {
          "id": "fallen_angel_vengeance_active_5",
          "name": "Crushing Blow",
          "type": "active"
        },
        {
          "id": "fallen_angel_vengeance_active_6",
          "name": "Driving Assault",
          "type": "active"
        },
        {
          "id": "fallen_angel_vengeance_active_7",
          "name": "Sweeping Cleave",
          "type": "active"
        },
        {
          "id": "fallen_angel_vengeance_active_8",
          "name": "Relentless Rush",
          "type": "active"
        },
        {
          "id": "fallen_angel_vengeance_active_9",
          "name": "Guardbreaker",
          "type": "active"
        },
        {
          "id": "fallen_angel_vengeance_active_10",
          "name": "Savage Combo",
          "type": "active"
        }
      ],
      "ultimate": [
        {
          "id": "fallen_angel_vengeance_ultimate_1",
          "name": "Vengeance Knight: Worldsplitter",
          "type": "ultimate"
        },
        {
          "id": "fallen_angel_vengeance_ultimate_2",
          "name": "Apocalyptic Charge",
          "type": "ultimate"
        },
        {
          "id": "fallen_angel_vengeance_ultimate_3",
          "name": "Sovereign Execution",
          "type": "ultimate"
        },
        {
          "id": "fallen_angel_vengeance_ultimate_4",
          "name": "Cataclysmic Assault",
          "type": "ultimate"
        },
        {
          "id": "fallen_angel_vengeance_ultimate_5",
          "name": "Endless Onslaught",
          "type": "ultimate"
        }
      ]
    },
    "unlockedPassiveSkillIds": [
      "fallen_angel_vengeance_passive_5"
    ],
    "unlockedActiveSkillIds": [
      "fallen_angel_vengeance_active_3",
      "fallen_angel_vengeance_active_9",
      "fallen_angel_vengeance_active_7",
      "fallen_angel_vengeance_active_6"
    ],
    "unlockedUltimateSkillIds": [],
    "creatureSkillPools": true
  },
  {
    "id": "fallen_angel_reaper",
    "name": "Halo Reaper",
    "rank": "B",
    "role": "melee",
    "race": "angel",
    "raceSummonRequirement": "fallen_angel",
    "creationRankRequirement": "B",
    "baseXP": 705,
    "bp": 280,
    "ap": 280,
    "hp": 82,
    "damage": 24,
    "size": 1.6,
    "icon": "⚔️",
    "elementalAffinity": "dark",
    "attackElement": "dark",
    "description": "B-rank halo reaper bound to the fallen angel lineage.",
    "baseStats": {
      "hp": 82,
      "damage": 24,
      "defense": 17,
      "magic": 9,
      "speed": 63,
      "accuracy": 72,
      "evasion": 57,
      "size": 1.6,
      "physicalResistance": 0.14,
      "magicalResistance": 0.34,
      "crafting": 0.25
    },
    "skills": [],
    "skillList": [
      "Black Halo",
      "Soul Sever",
      "Cataclysmic Smite"
    ],
    "playstyleTemplate": "rat",
    "physicalResistance": 0.14,
    "magicalResistance": 0.34,
    "crafting": 0.25,
    "magicAttackMultiplier": 1.5,
    "racialCombatTraits": [
      "exceptional_magic_attacks",
      "high_magical_defense"
    ],
    "skillPools": {
      "passive": [
        {
          "id": "fallen_angel_reaper_passive_1",
          "name": "Dark Affinity",
          "type": "passive"
        },
        {
          "id": "fallen_angel_reaper_passive_2",
          "name": "Halo Reaper Constitution",
          "type": "passive"
        },
        {
          "id": "fallen_angel_reaper_passive_3",
          "name": "Battle Instinct",
          "type": "passive"
        },
        {
          "id": "fallen_angel_reaper_passive_4",
          "name": "Keen Awareness",
          "type": "passive"
        },
        {
          "id": "fallen_angel_reaper_passive_5",
          "name": "Relentless Resolve",
          "type": "passive"
        }
      ],
      "active": [
        {
          "id": "fallen_angel_reaper_active_1",
          "name": "Black Halo",
          "type": "active"
        },
        {
          "id": "fallen_angel_reaper_active_2",
          "name": "Soul Sever",
          "type": "active"
        },
        {
          "id": "fallen_angel_reaper_active_3",
          "name": "Cataclysmic Smite",
          "type": "active"
        },
        {
          "id": "fallen_angel_reaper_active_4",
          "name": "Rending Strike",
          "type": "active"
        },
        {
          "id": "fallen_angel_reaper_active_5",
          "name": "Crushing Blow",
          "type": "active"
        },
        {
          "id": "fallen_angel_reaper_active_6",
          "name": "Driving Assault",
          "type": "active"
        },
        {
          "id": "fallen_angel_reaper_active_7",
          "name": "Sweeping Cleave",
          "type": "active"
        },
        {
          "id": "fallen_angel_reaper_active_8",
          "name": "Relentless Rush",
          "type": "active"
        },
        {
          "id": "fallen_angel_reaper_active_9",
          "name": "Guardbreaker",
          "type": "active"
        },
        {
          "id": "fallen_angel_reaper_active_10",
          "name": "Savage Combo",
          "type": "active"
        }
      ],
      "ultimate": [
        {
          "id": "fallen_angel_reaper_ultimate_1",
          "name": "Halo Reaper: Worldsplitter",
          "type": "ultimate"
        },
        {
          "id": "fallen_angel_reaper_ultimate_2",
          "name": "Apocalyptic Charge",
          "type": "ultimate"
        },
        {
          "id": "fallen_angel_reaper_ultimate_3",
          "name": "Sovereign Execution",
          "type": "ultimate"
        },
        {
          "id": "fallen_angel_reaper_ultimate_4",
          "name": "Cataclysmic Assault",
          "type": "ultimate"
        },
        {
          "id": "fallen_angel_reaper_ultimate_5",
          "name": "Endless Onslaught",
          "type": "ultimate"
        }
      ]
    },
    "unlockedPassiveSkillIds": [
      "fallen_angel_reaper_passive_3"
    ],
    "unlockedActiveSkillIds": [
      "fallen_angel_reaper_active_8",
      "fallen_angel_reaper_active_4",
      "fallen_angel_reaper_active_1",
      "fallen_angel_reaper_active_9"
    ],
    "unlockedUltimateSkillIds": [],
    "creatureSkillPools": true
  },
  {
    "id": "fallen_angel_inquisitor",
    "name": "Grand Inquisitor",
    "rank": "A",
    "role": "tank",
    "race": "angel",
    "raceSummonRequirement": "fallen_angel",
    "creationRankRequirement": "A",
    "baseXP": 1381,
    "bp": 400,
    "ap": 400,
    "hp": 182,
    "damage": 28,
    "size": 2.1,
    "icon": "🛡️",
    "elementalAffinity": "light",
    "attackElement": "light",
    "description": "A-rank grand inquisitor bound to the fallen angel lineage.",
    "baseStats": {
      "hp": 182,
      "damage": 28,
      "defense": 51,
      "magic": 23,
      "speed": 42,
      "accuracy": 66,
      "evasion": 32,
      "size": 2.1,
      "physicalResistance": 0.15,
      "magicalResistance": 0.37,
      "crafting": 0.25
    },
    "skills": [],
    "skillList": [
      "Edict of Silence",
      "Sanctified Chains",
      "Cataclysmic Smite"
    ],
    "playstyleTemplate": "orc",
    "physicalResistance": 0.15,
    "magicalResistance": 0.37,
    "crafting": 0.25,
    "magicAttackMultiplier": 1.6,
    "racialCombatTraits": [
      "exceptional_magic_attacks",
      "high_magical_defense"
    ],
    "skillPools": {
      "passive": [
        {
          "id": "fallen_angel_inquisitor_passive_1",
          "name": "Light Affinity",
          "type": "passive"
        },
        {
          "id": "fallen_angel_inquisitor_passive_2",
          "name": "Grand Inquisitor Constitution",
          "type": "passive"
        },
        {
          "id": "fallen_angel_inquisitor_passive_3",
          "name": "Battle Instinct",
          "type": "passive"
        },
        {
          "id": "fallen_angel_inquisitor_passive_4",
          "name": "Keen Awareness",
          "type": "passive"
        },
        {
          "id": "fallen_angel_inquisitor_passive_5",
          "name": "Relentless Resolve",
          "type": "passive"
        }
      ],
      "active": [
        {
          "id": "fallen_angel_inquisitor_active_1",
          "name": "Edict of Silence",
          "type": "active"
        },
        {
          "id": "fallen_angel_inquisitor_active_2",
          "name": "Sanctified Chains",
          "type": "active"
        },
        {
          "id": "fallen_angel_inquisitor_active_3",
          "name": "Cataclysmic Smite",
          "type": "active"
        },
        {
          "id": "fallen_angel_inquisitor_active_4",
          "name": "Shield Bash",
          "type": "active"
        },
        {
          "id": "fallen_angel_inquisitor_active_5",
          "name": "Iron Guard",
          "type": "active"
        },
        {
          "id": "fallen_angel_inquisitor_active_6",
          "name": "Taunting Roar",
          "type": "active"
        },
        {
          "id": "fallen_angel_inquisitor_active_7",
          "name": "Bulwark Stance",
          "type": "active"
        },
        {
          "id": "fallen_angel_inquisitor_active_8",
          "name": "Counter Slam",
          "type": "active"
        },
        {
          "id": "fallen_angel_inquisitor_active_9",
          "name": "Fortify",
          "type": "active"
        },
        {
          "id": "fallen_angel_inquisitor_active_10",
          "name": "Intercept",
          "type": "active"
        }
      ],
      "ultimate": [
        {
          "id": "fallen_angel_inquisitor_ultimate_1",
          "name": "Grand Inquisitor: Unbreakable Citadel",
          "type": "ultimate"
        },
        {
          "id": "fallen_angel_inquisitor_ultimate_2",
          "name": "Mountain's Wrath",
          "type": "ultimate"
        },
        {
          "id": "fallen_angel_inquisitor_ultimate_3",
          "name": "Eternal Aegis",
          "type": "ultimate"
        },
        {
          "id": "fallen_angel_inquisitor_ultimate_4",
          "name": "Titan's Reprisal",
          "type": "ultimate"
        },
        {
          "id": "fallen_angel_inquisitor_ultimate_5",
          "name": "Last Bastion",
          "type": "ultimate"
        }
      ]
    },
    "unlockedPassiveSkillIds": [
      "fallen_angel_inquisitor_passive_4"
    ],
    "unlockedActiveSkillIds": [
      "fallen_angel_inquisitor_active_6",
      "fallen_angel_inquisitor_active_10",
      "fallen_angel_inquisitor_active_3",
      "fallen_angel_inquisitor_active_7"
    ],
    "unlockedUltimateSkillIds": [],
    "creatureSkillPools": true
  },
  {
    "id": "fallen_angel_harbinger",
    "name": "Doom Harbinger",
    "rank": "A",
    "role": "ranged",
    "race": "angel",
    "raceSummonRequirement": "fallen_angel",
    "creationRankRequirement": "A",
    "baseXP": 1276,
    "bp": 480,
    "ap": 480,
    "hp": 84,
    "damage": 41,
    "size": 2.5,
    "icon": "🏹",
    "elementalAffinity": "dark",
    "attackElement": "dark",
    "description": "A-rank doom harbinger bound to the fallen angel lineage.",
    "baseStats": {
      "hp": 84,
      "damage": 41,
      "defense": 13,
      "magic": 51,
      "speed": 74,
      "accuracy": 86,
      "evasion": 66,
      "size": 2.5,
      "physicalResistance": 0.15,
      "magicalResistance": 0.37,
      "crafting": 0.25
    },
    "skills": [],
    "skillList": [
      "Fallen Star",
      "Dread Decree",
      "Cataclysmic Smite"
    ],
    "playstyleTemplate": "bat",
    "physicalResistance": 0.15,
    "magicalResistance": 0.37,
    "crafting": 0.25,
    "magicAttackMultiplier": 1.6,
    "racialCombatTraits": [
      "exceptional_magic_attacks",
      "high_magical_defense"
    ],
    "skillPools": {
      "passive": [
        {
          "id": "fallen_angel_harbinger_passive_1",
          "name": "Dark Affinity",
          "type": "passive"
        },
        {
          "id": "fallen_angel_harbinger_passive_2",
          "name": "Doom Harbinger Constitution",
          "type": "passive"
        },
        {
          "id": "fallen_angel_harbinger_passive_3",
          "name": "Battle Instinct",
          "type": "passive"
        },
        {
          "id": "fallen_angel_harbinger_passive_4",
          "name": "Keen Awareness",
          "type": "passive"
        },
        {
          "id": "fallen_angel_harbinger_passive_5",
          "name": "Relentless Resolve",
          "type": "passive"
        }
      ],
      "active": [
        {
          "id": "fallen_angel_harbinger_active_1",
          "name": "Fallen Star",
          "type": "active"
        },
        {
          "id": "fallen_angel_harbinger_active_2",
          "name": "Dread Decree",
          "type": "active"
        },
        {
          "id": "fallen_angel_harbinger_active_3",
          "name": "Cataclysmic Smite",
          "type": "active"
        },
        {
          "id": "fallen_angel_harbinger_active_4",
          "name": "Piercing Shot",
          "type": "active"
        },
        {
          "id": "fallen_angel_harbinger_active_5",
          "name": "Rapid Volley",
          "type": "active"
        },
        {
          "id": "fallen_angel_harbinger_active_6",
          "name": "Marked Target",
          "type": "active"
        },
        {
          "id": "fallen_angel_harbinger_active_7",
          "name": "Suppressing Fire",
          "type": "active"
        },
        {
          "id": "fallen_angel_harbinger_active_8",
          "name": "Focused Aim",
          "type": "active"
        },
        {
          "id": "fallen_angel_harbinger_active_9",
          "name": "Elemental Bolt",
          "type": "active"
        },
        {
          "id": "fallen_angel_harbinger_active_10",
          "name": "Scattershot",
          "type": "active"
        }
      ],
      "ultimate": [
        {
          "id": "fallen_angel_harbinger_ultimate_1",
          "name": "Doom Harbinger: Starfall Barrage",
          "type": "ultimate"
        },
        {
          "id": "fallen_angel_harbinger_ultimate_2",
          "name": "Horizon Piercer",
          "type": "ultimate"
        },
        {
          "id": "fallen_angel_harbinger_ultimate_3",
          "name": "Tempest of Arrows",
          "type": "ultimate"
        },
        {
          "id": "fallen_angel_harbinger_ultimate_4",
          "name": "Annihilation Volley",
          "type": "ultimate"
        },
        {
          "id": "fallen_angel_harbinger_ultimate_5",
          "name": "Final Judgement",
          "type": "ultimate"
        }
      ]
    },
    "unlockedPassiveSkillIds": [
      "fallen_angel_harbinger_passive_3"
    ],
    "unlockedActiveSkillIds": [
      "fallen_angel_harbinger_active_8",
      "fallen_angel_harbinger_active_6",
      "fallen_angel_harbinger_active_5",
      "fallen_angel_harbinger_active_3"
    ],
    "unlockedUltimateSkillIds": [],
    "creatureSkillPools": true
  },
  {
    "id": "fallen_angel_archseraph",
    "name": "Archseraph of Ruin",
    "rank": "S",
    "role": "support",
    "race": "angel",
    "raceSummonRequirement": "fallen_angel",
    "creationRankRequirement": "S",
    "baseXP": 2114,
    "bp": 700,
    "ap": 700,
    "hp": 137,
    "damage": 26,
    "size": 2.8,
    "icon": "✨",
    "elementalAffinity": "light",
    "attackElement": "light",
    "description": "S-rank archseraph of ruin bound to the fallen angel lineage.",
    "baseStats": {
      "hp": 137,
      "damage": 26,
      "defense": 25,
      "magic": 149,
      "speed": 58,
      "accuracy": 83,
      "evasion": 49,
      "size": 2.8,
      "physicalResistance": 0.16,
      "magicalResistance": 0.4,
      "crafting": 0.25
    },
    "skills": [],
    "skillList": [
      "Broken Heaven",
      "Last Benediction",
      "Cataclysmic Smite"
    ],
    "playstyleTemplate": "slime",
    "physicalResistance": 0.16,
    "magicalResistance": 0.4,
    "crafting": 0.25,
    "magicAttackMultiplier": 1.7,
    "racialCombatTraits": [
      "exceptional_magic_attacks",
      "high_magical_defense"
    ],
    "skillPools": {
      "passive": [
        {
          "id": "fallen_angel_archseraph_passive_1",
          "name": "Light Affinity",
          "type": "passive"
        },
        {
          "id": "fallen_angel_archseraph_passive_2",
          "name": "Archseraph of Ruin Constitution",
          "type": "passive"
        },
        {
          "id": "fallen_angel_archseraph_passive_3",
          "name": "Battle Instinct",
          "type": "passive"
        },
        {
          "id": "fallen_angel_archseraph_passive_4",
          "name": "Keen Awareness",
          "type": "passive"
        },
        {
          "id": "fallen_angel_archseraph_passive_5",
          "name": "Relentless Resolve",
          "type": "passive"
        }
      ],
      "active": [
        {
          "id": "fallen_angel_archseraph_active_1",
          "name": "Broken Heaven",
          "type": "active"
        },
        {
          "id": "fallen_angel_archseraph_active_2",
          "name": "Last Benediction",
          "type": "active"
        },
        {
          "id": "fallen_angel_archseraph_active_3",
          "name": "Cataclysmic Smite",
          "type": "active"
        },
        {
          "id": "fallen_angel_archseraph_active_4",
          "name": "Mending Pulse",
          "type": "active"
        },
        {
          "id": "fallen_angel_archseraph_active_5",
          "name": "Protective Ward",
          "type": "active"
        },
        {
          "id": "fallen_angel_archseraph_active_6",
          "name": "Battle Hymn",
          "type": "active"
        },
        {
          "id": "fallen_angel_archseraph_active_7",
          "name": "Cleansing Light",
          "type": "active"
        },
        {
          "id": "fallen_angel_archseraph_active_8",
          "name": "Empower Ally",
          "type": "active"
        },
        {
          "id": "fallen_angel_archseraph_active_9",
          "name": "Restorative Wave",
          "type": "active"
        },
        {
          "id": "fallen_angel_archseraph_active_10",
          "name": "Spirit Link",
          "type": "active"
        }
      ],
      "ultimate": [
        {
          "id": "fallen_angel_archseraph_ultimate_1",
          "name": "Archseraph of Ruin: Miracle of the Ages",
          "type": "ultimate"
        },
        {
          "id": "fallen_angel_archseraph_ultimate_2",
          "name": "Ascendant Benediction",
          "type": "ultimate"
        },
        {
          "id": "fallen_angel_archseraph_ultimate_3",
          "name": "Celestial Renewal",
          "type": "ultimate"
        },
        {
          "id": "fallen_angel_archseraph_ultimate_4",
          "name": "Grand Communion",
          "type": "ultimate"
        },
        {
          "id": "fallen_angel_archseraph_ultimate_5",
          "name": "Worldward Sanctuary",
          "type": "ultimate"
        }
      ]
    },
    "unlockedPassiveSkillIds": [
      "fallen_angel_archseraph_passive_2"
    ],
    "unlockedActiveSkillIds": [
      "fallen_angel_archseraph_active_9",
      "fallen_angel_archseraph_active_10",
      "fallen_angel_archseraph_active_6",
      "fallen_angel_archseraph_active_1"
    ],
    "unlockedUltimateSkillIds": [],
    "creatureSkillPools": true
  },
  {
    "id": "fallen_angel_abyssal",
    "name": "Abyssal Seraph",
    "rank": "S",
    "role": "melee",
    "race": "angel",
    "raceSummonRequirement": "fallen_angel",
    "creationRankRequirement": "S",
    "baseXP": 2046,
    "bp": 850,
    "ap": 850,
    "hp": 168,
    "damage": 49,
    "size": 3.2,
    "icon": "⚔️",
    "elementalAffinity": "dark",
    "attackElement": "dark",
    "description": "S-rank abyssal seraph bound to the fallen angel lineage.",
    "baseStats": {
      "hp": 168,
      "damage": 49,
      "defense": 34,
      "magic": 23,
      "speed": 70,
      "accuracy": 77,
      "evasion": 62,
      "size": 3.2,
      "physicalResistance": 0.16,
      "magicalResistance": 0.4,
      "crafting": 0.25
    },
    "skills": [],
    "skillList": [
      "Eclipse Wings",
      "Heavenfall",
      "Cataclysmic Smite"
    ],
    "playstyleTemplate": "rat",
    "physicalResistance": 0.16,
    "magicalResistance": 0.4,
    "crafting": 0.25,
    "magicAttackMultiplier": 1.7,
    "racialCombatTraits": [
      "exceptional_magic_attacks",
      "high_magical_defense"
    ],
    "skillPools": {
      "passive": [
        {
          "id": "fallen_angel_abyssal_passive_1",
          "name": "Dark Affinity",
          "type": "passive"
        },
        {
          "id": "fallen_angel_abyssal_passive_2",
          "name": "Abyssal Seraph Constitution",
          "type": "passive"
        },
        {
          "id": "fallen_angel_abyssal_passive_3",
          "name": "Battle Instinct",
          "type": "passive"
        },
        {
          "id": "fallen_angel_abyssal_passive_4",
          "name": "Keen Awareness",
          "type": "passive"
        },
        {
          "id": "fallen_angel_abyssal_passive_5",
          "name": "Relentless Resolve",
          "type": "passive"
        }
      ],
      "active": [
        {
          "id": "fallen_angel_abyssal_active_1",
          "name": "Eclipse Wings",
          "type": "active"
        },
        {
          "id": "fallen_angel_abyssal_active_2",
          "name": "Heavenfall",
          "type": "active"
        },
        {
          "id": "fallen_angel_abyssal_active_3",
          "name": "Cataclysmic Smite",
          "type": "active"
        },
        {
          "id": "fallen_angel_abyssal_active_4",
          "name": "Rending Strike",
          "type": "active"
        },
        {
          "id": "fallen_angel_abyssal_active_5",
          "name": "Crushing Blow",
          "type": "active"
        },
        {
          "id": "fallen_angel_abyssal_active_6",
          "name": "Driving Assault",
          "type": "active"
        },
        {
          "id": "fallen_angel_abyssal_active_7",
          "name": "Sweeping Cleave",
          "type": "active"
        },
        {
          "id": "fallen_angel_abyssal_active_8",
          "name": "Relentless Rush",
          "type": "active"
        },
        {
          "id": "fallen_angel_abyssal_active_9",
          "name": "Guardbreaker",
          "type": "active"
        },
        {
          "id": "fallen_angel_abyssal_active_10",
          "name": "Savage Combo",
          "type": "active"
        }
      ],
      "ultimate": [
        {
          "id": "fallen_angel_abyssal_ultimate_1",
          "name": "Abyssal Seraph: Worldsplitter",
          "type": "ultimate"
        },
        {
          "id": "fallen_angel_abyssal_ultimate_2",
          "name": "Apocalyptic Charge",
          "type": "ultimate"
        },
        {
          "id": "fallen_angel_abyssal_ultimate_3",
          "name": "Sovereign Execution",
          "type": "ultimate"
        },
        {
          "id": "fallen_angel_abyssal_ultimate_4",
          "name": "Cataclysmic Assault",
          "type": "ultimate"
        },
        {
          "id": "fallen_angel_abyssal_ultimate_5",
          "name": "Endless Onslaught",
          "type": "ultimate"
        }
      ]
    },
    "unlockedPassiveSkillIds": [
      "fallen_angel_abyssal_passive_4"
    ],
    "unlockedActiveSkillIds": [
      "fallen_angel_abyssal_active_2",
      "fallen_angel_abyssal_active_9",
      "fallen_angel_abyssal_active_3",
      "fallen_angel_abyssal_active_1"
    ],
    "unlockedUltimateSkillIds": [],
    "creatureSkillPools": true
  }
];
  // Anatomy and equipment capability is explicit on each race's base summonable.
  // Evolved forms clone these fields from the root, so the rule persists through
  // every evolution and veterancy-derived profile.
  const humanoidBaseSummons = new Set([
    "human_scout","human_footman","human_crossbow","human_knight","human_priest","human_ranger",
    "human_paladin","human_battlemage","human_saint","human_warcaptain","human_hero","human_archon",
    "oni_imp","oni_brute","oni_shaman","oni_ogrekin","oni_dancer","oni_hornguard","oni_champion",
    "oni_magi","oni_tyrant","oni_warlord","oni_calamity","oni_demonking",
    "demonic_fiendling",
    "demonic_fiendling","demonic_succubus","demonic_hellknight","demonic_doomcaster",
    "demonic_overlord","demonic_soulreaper","demonic_archfiend","demonic_pitlord",
    "elf_glimmer","elf_woodguard","elf_moonbow","elf_dryad","elf_spellweaver","elf_grovewarden",
    "elf_silverknight","elf_starseer","elf_eldersentinel","elf_windcaller","elf_everqueen","elf_stormlord",
    "dwarf_prospector","dwarf_miner","dwarf_crossbow","dwarf_shieldbearer","dwarf_runesmith",
    "dwarf_berserker","dwarf_ironbreaker","dwarf_titan","dwarf_artillerist","dwarf_thane","dwarf_forgepriest","dwarf_ancientking",
    "beast_ancientwyrm",
    "fairy_sprite","fairy_thornling","fairy_nymph","fairy_gladeblade","fairy_pixiearcher","fairy_guardian",
    "fairy_hexer","fairy_queenknight","fairy_archdruid","fairy_highqueen","fairy_wildhunt",
    "vampiric_ghoul","vampiric_lycanthrope","vampiric_lilim","vampiric_dhampir","vampiric_bloodknight",
    "vampiric_nosferatu","vampiric_bloodlord","vampiric_ancient","vampiric_firstborn",
    "dragon_flameknight","dragon_glider","dragon_guard","dragon_warden",
    "fallen_angel_watcher","fallen_angel_penitent","fallen_angel_cherub","fallen_angel_justicar",
    "fallen_angel_oracle","fallen_angel_serapharcher","fallen_angel_vengeance","fallen_angel_reaper",
    "fallen_angel_inquisitor","fallen_angel_harbinger","fallen_angel_archseraph","fallen_angel_abyssal"
  ]);
  // Humanoid anatomy permits weapons; non-humanoid natural damage remains authored per species.
  for (const entry of entries) {
    entry.isHumanoid = humanoidBaseSummons.has(entry.id);
    entry.canUseWeapons = entry.isHumanoid;
    if (entry.isHumanoid) {
      entry.damage = 1;
      if (entry.baseStats && typeof entry.baseStats === "object") entry.baseStats.damage = 1;
    }
  }

  for (const entry of entries) {
    const {playstyleTemplate,...unit} = entry;
    unit.evolution = 0;
    unit.evolvesFrom = null;
    unit.evolvesTo = null;
    unit.evolutionRootId = unit.id;
    unit.playstyle = JSON.parse(JSON.stringify(roleTemplates[playstyleTemplate] || roleTemplates.rat));
    const p = unit.playstyle;
    const add = (group, values) => {
      if (!p[group]) return;
      for (const [key, value] of Object.entries(values)) {
        if (key in p[group]) p[group][key] = Math.max(0, Math.min(100, p[group][key] + value));
      }
    };
    const lineage = unit.raceSummonRequirement;
    unit.raceFamily=String(unit.raceFamily||lineage||unit.race||"");
    // Race-specific combat identity metadata. These values are stored on the
    // catalogue unit; lifesteal and resistance multipliers still need combat
    // resolution hooks before they become active combat effects.
    if (lineage === "fairy") {
      add("movement",{close_distance:20,pursue:25,flank:30,disengage:-25});
      add("formation",{flanker:30,backstab:25,frontline:-20});
      add("action_preferences",{attack:10,charge:20,retreat:-20,use_skill:10});
      add("teamwork",{coordinate_attacks:25,surround_enemy:35,stay_with_stack:15});
      add("survival",{risk_tolerance:25,fight_to_death:20,critical_health_retreat:-20});
      add("party_leadership",{aggressiveness:20,recklessness:20});
    } else if (lineage === "demonic" || lineage === "fallen_angel") {
      add("action_preferences",{use_spell:35,use_skill:20,attack:-10});
      add("skill_preferences",{spell:45,offensive:20,control:15,physical_fighter:-20});
      add("target_preferences",{enemy_mage:20,enemy_support:20,highest_threat:10});
      add("party_leadership",{tactical_intelligence:15});
    } else if (lineage === "elf") {
      add("formation",{backline:20,midline:10,frontline:-25});
      add("action_preferences",{use_spell:30,use_skill:20});
      add("skill_preferences",{spell:30,ranged:35,ranged_fighter:25,physical_fighter:-20});
      add("target_preferences",{enemy_mage:20,enemy_ranged:20,enemy_healer:15});
    } else if (lineage === "dwarf") {
      add("formation",{frontline:20,backline:-15});
      add("action_preferences",{block:25,guard:25,counterattack:20,attack:10});
      add("skill_preferences",{tank:25,physical_fighter:20,physical:15,defensive:20});
      add("survival",{self_preservation:15,protect_allies:10});
    } else if (lineage === "oni") {
      add("formation",{frontline:20,backline:-20});
      add("movement",{close_distance:20,pursue:20});
      add("action_preferences",{attack:25,charge:25,counterattack:15,use_spell:-20});
      add("skill_preferences",{physical_fighter:30,physical:30,offensive:20,spell:-25});
      add("survival",{risk_tolerance:15,fight_to_death:15});
    } else if (lineage === "slime") {
      add("action_preferences",{use_skill:25,use_spell:15,guard:10});
      add("skill_preferences",{support:40,healing:35,shielding:35,buff:30,defensive:20});
      add("teamwork",{heal_ally:35,revive_ally:20,protect_allies:25,assist_ally:20});
      add("survival",{ally_preservation:25,self_preservation:15});
    } else if (lineage === "beast") {
      add("movement",{close_distance:20,pursue:30,flank:20,disengage:10});
      add("action_preferences",{charge:30,attack:20,dodge:10});
      add("skill_preferences",{physical_fighter:25,physical:25,offensive:20});
      add("survival",{risk_tolerance:15});
    } else if (lineage === "dragon") {
      add("formation",{frontline:20,backline:-10});
      add("action_preferences",{guard:20,block:20,use_spell:20,charge:10});
      add("skill_preferences",{tank:25,physical:15,spell:20,defensive:20});
      add("survival",{self_preservation:15,fight_to_death:10});
    } else if (lineage === "vampiric") {
      add("skill_preferences",{physical:5,spell:5,support:5});
    }
    catalog.units[unit.id] = unit;
  }


  // Default creatures use the ultimate pool of the closest existing race lineage.
  // Their active/passive pools are still unique to the default creature.
  const defaultCreatureSkillPools = Object.freeze({
    slime: {
      ultimateSource: "slime_glob",
      passives: ["Water Affinity","Adaptive Membrane","Split Core","Regenerative Gel","Corrosive Body","Fluid Form","Impact Absorption","Acidic Secretion","Elastic Frame","Primordial Ooze"],
      actives: ["Split","Acid Spit","Gelatinous Lash","Absorb","Regenerate","Corrosive Wave","Suffocate","Mimic Form","Caustic Burst","Devour"]
    },
    rat: {
      ultimateSource: "beast_direwolf",
      passives: ["Earth Affinity","Rat Constitution","Scavenger's Instinct","Plague Carrier","Keen Nose","Tunnel Runner","Survivor's Tenacity","Pack Instinct","Quick Reflexes","Burrower"],
      actives: ["Bite","Scrabble","Tail Whip","Disease Bite","Scurry","Gnaw Armor","Pack Rush","Burrow","Frenzied Gnash","Sewer Ambush"]
    },
    bat: {
      ultimateSource: "vampiric_bat",
      passives: ["Air Affinity","Bat Constitution","Echolocation","Night Vision","Winged Agility","Sonic Resonance","Blood Sense","Evasive Flight","Hollow Bones","Nocturnal Predator"],
      actives: ["Sonic Screech","Wing Buffet","Blood Drain","Divebomb","Echolocation","Night Flurry","Shadow Glide","Razor Wing","Blood Siphon","Dread Shriek"]
    },
    wolf: {
      ultimateSource: "beast_direwolf",
      passives: ["Earth Affinity","Wolf Constitution","Pack Instinct","Keen Senses","Predator's Drive","Fleet Footed","Iron Jaw","Territorial Resolve","Blood Scent","Alpha's Presence"],
      actives: ["Feral Bite","Howl","Pounce","Rend","Pack Tactics","Savage Rush","Maul","Territorial Roar","Crippling Snap","Alpha's Assault"]
    },
    goblin: {
      ultimateSource: "fairy_thornling",
      passives: ["Earth Affinity","Goblin Constitution","Scavenger's Cunning","Mob Mentality","Dirty Fighter","Quick Hands","Trap Sense","Opportunist","Scrappy Survivor","Cunning Escape"],
      actives: ["Rusty Slash","Dirty Trick","Quick Stab","Smoke Bomb","Poisoned Dagger","Mob Rush","Tripwire","Ambush","Scavenged Bomb","Goblin Swarm"]
    },
    kobold: {
      ultimateSource: "dragon_fang",
      passives: ["Fire Affinity","Kobold Constitution","Tunnel Instinct","Dragon Blood","Scale Guard","Pack Tactics","Trap Maker","Cautious Skirmisher","Draconic Resistance","Wyrm Scent"],
      actives: ["Spear Jab","Burrow Trap","Sling Stone","Pack Skirmish","Scale Guard","Dragon's Breath","Tail Sweep","Tunnel Ambush","Drakefire Trap","Wyrmfang Lunge"]
    },
    orc: {
      ultimateSource: "oni_brute",
      passives: ["Fire Affinity","Orc Constitution","Battle Instinct","Keen Awareness","Relentless Resolve","Blood Fury","Warrior's Endurance","Brutal Strength","Intimidating Presence","Iron Will"],
      actives: ["Heavy Cleave","War Cry","Brutal Smash","Shoulder Charge","Blood Frenzy","Axe Sweep","Execution Strike","Rending Chop","Fury Rush","Warlord's Challenge"]
    },
    dark_elf: {
      ultimateSource: "elf_spellweaver",
      passives: ["Dark Affinity","Dark Elf Constitution","Shadow Affinity","Night Vision","Keen Awareness","Silent Footfall","Toxic Blood","Umbral Resilience","Spell Resistance","Predatory Patience"],
      actives: ["Shadow Bolt","Nightblade Slash","Veil Step","Poisoned Arrow","Dark Bind","Umbral Burst","Silent Kill","Soul Snare","Void Daggers","Dread Eclipse"]
    }
  });

  for (const [baseId, skillSet] of Object.entries(defaultCreatureSkillPools)) {
    const unit = catalog.units[baseId];
    const ultimateSource = catalog.units[skillSet.ultimateSource];
    if (!unit || !ultimateSource?.skillPools?.ultimate?.length) {
      throw new Error("Missing default creature or ultimate skill source for " + baseId);
    }
    unit.skillPools = {
      passive: skillSet.passives.map((name,index)=>({
        id: baseId + "_passive_" + (index+1), name, type:"passive",
        description: name + " is an innate trait of " + unit.name + "."
      })),
      active: skillSet.actives.map((name,index)=>({
        id: baseId + "_active_" + (index+1), name, type:"active",
        description: unit.name + " uses " + name.toLowerCase() + " in combat."
      })),
      ultimate: JSON.parse(JSON.stringify(ultimateSource.skillPools.ultimate))
    };
    unit.ultimateSkillSourceId = skillSet.ultimateSource;
    unit.creatureSkillPools = true;
  }

  // Every base creature has ten passive choices. The original five are kept;
  // the additional options are creature-specific and remain available to all
  // of that creature's evolution stages.
  const passivePoolAdditions = [
    ["Adaptive Physiology","Hardened Vitality","Battle Readiness","Elemental Resilience","Veteran's Resolve"],
    ["Predatory Instinct","Natural Endurance","Keen Reflexes","Lineage Resilience","Ancient Vitality"]
  ];
  for (const [baseId,unit] of Object.entries(catalog.units)) {
    if(unit.isBaseCharacterTemplate===true)continue;
    unit.skillPools = unit.skillPools && typeof unit.skillPools === "object" ? unit.skillPools : {};
    unit.skillPools.passive = Array.isArray(unit.skillPools.passive) ? unit.skillPools.passive : [];
    unit.skillPools.active = Array.isArray(unit.skillPools.active) ? unit.skillPools.active : [];
    unit.skillPools.ultimate = Array.isArray(unit.skillPools.ultimate) ? unit.skillPools.ultimate : [];
    const additions = [...passivePoolAdditions[0],...passivePoolAdditions[1]];
    for (const name of additions) {
      if (unit.skillPools.passive.length >= 10) break;
      const index = unit.skillPools.passive.length + 1;
      unit.skillPools.passive.push({
        id: baseId + "_passive_" + index,
        name: unit.name + " " + name,
        type: "passive",
        description: name + " is part of the " + unit.name + " lineage."
      });
    }
    if (unit.skillPools.passive.length !== 10) {
      throw new Error("Creature " + baseId + " must have exactly ten passive choices.");
    }
    if (unit.skillPools.active.length !== 10) {
      throw new Error("Creature " + baseId + " must have exactly ten base active choices.");
    }
    if (!unit.skillPools.ultimate.length) {
      throw new Error("Creature " + baseId + " is missing its base ultimate pool.");
    }
    unit.creatureSkillPools = true;
  }

  // Evolution chains are data-linked. Every existing catalogue creature is a
  // stage-0 root and receives exactly three descendants (stages 1, 2, and 3).
  const evolutionNames = Object.freeze({
    slime: ["Gelatinous Mass", "Gluttonous Ooze", "Apex Ooze"],
    rat: ["Dire Rat", "Plague Rat", "Rat King"],
    bat: ["Cave Stalker Bat", "Crimson Nightwing", "Night Terror Lord"],
    wolf: ["Tundra Direwolf", "Moonfang Alpha", "Fenrir"],
    goblin: ["Hobgoblin", "Goblin Warlord", "Goblin King"],
    kobold: ["Drake-Kobold", "Wyrmguard Kobold", "Kobold Dragonlord"],
    orc: ["Orc Warrior", "Orc General", "Orc Warlord"],
    dark_elf: ["Nightblade", "Shadow Assassin", "Dread Matriarch"],

    human_scout: ["Veteran Border Scout", "Pathfinder Captain", "Horizon Pathfinder"],
    human_footman: ["Armsman", "Shield Veteran", "War Marshal"],
    human_crossbow: ["Marksman", "Master Crossbowman", "Royal Ballista Captain"],
    human_knight: ["Knight Banneret", "Oathbound Paladin", "Radiant Justicar"],
    human_priest: ["Battle Cleric", "High Priest", "Archbishop of Dawn"],
    human_ranger: ["Deepwood Ranger", "Wild Hunt Warden", "Starfall Pathfinder"],
    human_paladin: ["Grand Paladin", "Dawn Champion", "Celestial Paragon"],
    human_battlemage: ["War Arcanist", "Archmagus", "Starfire Archmage"],
    human_saint: ["Exalted Saint Knight", "Seraphic Justicar", "Ascendant Paragon"],
    human_warcaptain: ["High Commander", "Lord Marshal", "Conqueror General"],
    human_hero: ["Mythic Hero", "Ascendant Hero", "Godslayer Champion"],
    human_archon: ["High Archon", "Celestial Archon", "Empyrean Sovereign"],

    oni_imp: ["Cinder Fiend", "Ashen Oni", "Inferno Demon"],
    oni_brute: ["Orc Marauder", "Ogre Berserker", "Oni Warbrute"],
    oni_shaman: ["Magma Shaman", "Caldera Oracle", "Primordial Pyromancer"],
    oni_ogrekin: ["Ogre Warrior", "Ogre General", "Ogre Warlord"],
    oni_dancer: ["Blazing Blade Dancer", "Inferno Duelist", "Phoenix Dancer"],
    oni_hornguard: ["Horned Bulwark", "Molten Guardian", "Calamity Bastion"],
    oni_champion: ["Oni Vanguard", "Oni Paragon", "Oni Warbringer"],
    oni_magi: ["Cinder Archmage", "Volcanic Sovereign", "Worldfire Magus"],
    oni_tyrant: ["Ashen Tyrant", "Caldera King", "Primordial Tyrant"],
    oni_warlord: ["Dread Emperor", "Cataclysm Marshal", "Infernal Shogun"],
    oni_calamity: ["Worldfire Oni", "Calamity Avatar", "Cataclysm Incarnate"],
    oni_demonking: ["Infernal Demon King", "Primordial Oni Emperor", "Lord of the First Flame"],

    demonic_fiendling: ["Hell Imp", "Greater Fiend", "Dread Archdemon"],
    demonic_hellhound: ["Cerberus Alpha", "Infernal Cerberus", "Hound of Apocalypse"],
    demonic_screecher: ["Void Harrier", "Soul Banshee", "Abyssal Dreadwing"],
    demonic_succubus: ["Abyssal Enchantress", "Night Temptress", "Queen of Ruin"],
    demonic_hellknight: ["Dread Paladin", "Abyssal Dreadknight", "Infernal Executioner"],
    demonic_dreadstalker: ["Soulstalker", "Night Terror", "Oblivion Hunter"],
    demonic_abomination: ["Dread Abomination", "Worldrot Behemoth", "Primordial Horror"],
    demonic_doomcaster: ["Ruin Caster", "Cataclysm Archmage", "Endbringer"],
    demonic_overlord: ["Abyssal Overlord", "Demon Prince", "Hell Sovereign"],
    demonic_soulreaper: ["Grim Reaper", "Death Incarnate", "Soul Harvester Supreme"],
    demonic_archfiend: ["Greater Archfiend", "Demon Monarch", "Abyssal Godfiend"],
    demonic_pitlord: ["Hell Tyrant", "Abyssal Warlord", "Infernal Godking"],

    elf_glimmer: ["Moonlight Archer", "Starfall Ranger", "Astral Huntress"],
    elf_woodguard: ["Elder Barkbound", "Grove Matriarch", "Worldroot Avatar"],
    elf_moonbow: ["Lunar Marksman", "Moonwarden", "Celestial Sharpshooter"],
    elf_dryad: ["Elder Dryad", "Grove Queen", "Verdant Dryad Ascendant"],
    elf_spellweaver: ["High Spellweaver", "Arcane Sage", "Astral Archmage"],
    elf_grovewarden: ["Ancient Grove Warden", "Worldroot Guardian", "Verdant Colossus"],
    elf_silverknight: ["Moonsteel Knight", "Starfall Templar", "Eternal Sentinel"],
    elf_starseer: ["Oracle of Stars", "Celestial Seer", "Astral Oracle"],
    elf_eldersentinel: ["Ancient Sentinel", "Eternal Warden", "Worldtree Guardian"],
    elf_windcaller: ["Tempest Caller", "Storm Archon", "Sky Sovereign"],
    elf_everqueen: ["Worldtree Avatar", "Verdant Goddess", "Everqueen Ascendant"],
    elf_stormlord: ["Tempest Sovereign", "Storm Titan", "Skyfather Dragon"],

    dwarf_prospector: ["Deep Delver", "Rune Seeker", "Worldforger"],
    dwarf_miner: ["Tunnel Breaker", "Stonebreaker", "Mountain King"],
    dwarf_crossbow: ["Rune Marksman", "Siege Sniper", "Thunderbolt Artillerist"],
    dwarf_shieldbearer: ["Ironwall Guardian", "Adamant Bastion", "Mountain Bulwark"],
    dwarf_runesmith: ["Master Runesmith", "Forge Arcanist", "Runelord"],
    dwarf_berserker: ["Iron Berserker", "Rune Berserker", "Worldbreaker"],
    dwarf_ironbreaker: ["Adamantine Breaker", "Titanbreaker", "Forge Colossus"],
    dwarf_artillerist: ["Master Artillerist", "Runic Bombardier", "Dragonfire Siege Master"],
    dwarf_thane: ["Forge Thane", "High Thane", "Ancestor King"],
    dwarf_forgepriest: ["High Runeseer", "Anvil Prophet", "Deep Forge Hierophant"],
    dwarf_titan: ["Granite Titan", "Adamant Colossus", "Worldforge Titan"],
    dwarf_ancientking: ["Rune Emperor", "Anvil Sovereign", "Primordial Forge King"],

    slime_glob: ["Splitter Glob", "Acid Glob", "Blight Slime"],
    slime_acid: ["Corrosive Slime", "Caustic Ooze", "Worldmelt Slime"],
    slime_mimic: ["Treasure Mimic", "Mimic Lord", "Devourer Mimic"],
    slime_iron: ["Steel Slime", "Adamant Slime", "Fortress Ooze"],
    slime_frost: ["Glacier Slime", "Absolute Zero Slime", "Everfrost Monarch"],
    slime_healer: ["Verdant Slime", "Lifeweaver Slime", "Genesis Slime"],
    slime_prism: ["Spectrum Slime", "Aurora Slime", "Prismatic Sovereign"],
    slime_void: ["Abyss Slime", "Null Slime", "Void Eater"],
    slime_colossus: ["Slime Titan", "Primordial Colossus", "Worldslime"],
    slime_queen: ["Slime Empress", "Matriarch of Ooze", "Primordial Mother"],
    slime_primordial: ["Genesis Ooze", "Worldroot Slime", "Cosmic Primordial"],
    slime_worldeater: ["World Devourer", "Star Eater", "Entropy Slime"],

    beast_hawk: ["Warhawk", "Stormhawk", "Thunder Roc"],
    beast_direwolf: ["Alpha Direwolf", "Fenrir Wolf", "Worldfang Fenrir"],
    beast_boar: ["Ironhide Boar", "Dread Boar", "Mountainbreaker Boar"],
    beast_griffin: ["Royal Griffin", "Sunwing Griffin", "Celestial Gryphon"],
    beast_basilisk: ["Greater Basilisk", "King Basilisk", "Petrifying Tyrant"],
    beast_manticore: ["Dread Manticore", "Royal Manticore", "Chimera King"],
    beast_warbeast: ["Juggernaut Beast", "Dread Behemoth", "Apex Behemoth"],
    beast_thunderbird: ["Storm Roc", "Tempest Phoenix", "Skyfire Sovereign"],
    beast_chimera: ["Ancient Chimera", "Prime Chimera", "Cataclysm Chimera"],
    beast_ancientwyrm: ["Labyrinth Warlord", "Minotaur King", "Asterion the Eternal"],
    beast_phoenix: ["Elder Phoenix", "Solar Phoenix", "Eternal Phoenix"],
    beast_behemoth: ["Ancient Behemoth", "Worldbreaker Behemoth", "Titan of the Deep"],

    fairy_sprite: ["Pixie", "High Pixie", "Fae Luminary"],
    fairy_pollen: ["Bloom Wisp", "Petal Spirit", "Springheart"],
    fairy_thornling: ["Thorn Goblin", "Briarblade Hobgoblin", "Verdant Goblin King"],
    fairy_nymph: ["Grove Nymph", "Dryad Queen", "Worldtree Nymph"],
    fairy_gladeblade: ["Thorn Duelist", "Briarblade Captain", "Wildwood Champion"],
    fairy_pixiearcher: ["Moonwing Archer", "Starlight Huntress", "Astral Fae Archer"],
    fairy_guardian: ["Grove Protector", "Elder Fae Guardian", "Guardian of the First Glade"],
    fairy_hexer: ["Briar Hexer", "Hollow Witch", "Queen of Thorns"],
    fairy_queenknight: ["Thornbound Champion", "Fae High Knight", "Crownless Paragon"],
    fairy_archdruid: ["Elder Archdruid", "Verdant Archsage", "Worldroot Druid"],
    fairy_highqueen: ["Queen of Seasons", "Fae Empress", "Sovereign of the First Court"],
    fairy_wildhunt: ["Wild Hunt King", "Eternal Huntsman", "King of the Unseelie"],

    vampiric_bat: ["Bloodwing Bat", "Night Terror Bat", "Crimson Dreadwing"],
    vampiric_ghoul: ["Grave Ghoul", "Ghoul Stalker", "Corpse King"],
    vampiric_lycanthrope: ["Beastborn Lycanthrope", "Moonfang Werewolf", "Fenrir Revenant"],
    vampiric_lilim: ["Blood Lilim", "Night Enchantress", "Queen of Sanguine"],
    vampiric_living_mail: ["Bloodsteel Armor", "Crimson Dreadplate", "Deathless Aegis"],
    vampiric_werewolf: ["Bloodfang Werewolf", "Dire Lycanthrope", "Moonlit Ravager"],
    vampiric_dhampir: ["Elder Dhampir", "Blood Prince", "Progenitor Scion"],
    vampiric_bloodknight: ["Crimson Templar", "Death Knight", "Bloodbound Dreadlord"],
    vampiric_nosferatu: ["Ancient Nosferatu", "Night Sovereign", "Lord of the Eclipse"],
    vampiric_bloodlord: ["High Blood Lord", "Sanguine Monarch", "First Vampire Lord"],
    vampiric_ancient: ["Ancient Progenitor", "Bloodline Primarch", "First of All Night"],
    vampiric_firstborn: ["Firstborn Ascendant", "Elder of Eternity", "Night's Origin"],

    dragon_glider: ["Draconid Stalker", "Draconid Skyguard", "Draconic Starcaller"],
    dragon_fang: ["Drake", "Wyrm", "Crowned Wyvern"],
    dragon_spitter: ["Elder Basilisk", "Draconic Basilisk Lord", "Primordial Basilisk"],
    dragon_guard: ["Drake Guardian", "Wyrm Guardian", "Ancient Draconic Warden"],
    dragon_frost: ["Stormcrest Wyvern", "Elder Wyvern", "Stormwing Dragon"],
    dragon_storm: ["Flame Drake", "Magma Wyrm", "Worldfire Dragon"],
    dragon_flameknight: ["Molten Golem", "Volcanic Colossus", "Magma Titan"],
    dragon_warden: ["Dragonlord Warden", "Elder Dragon Sentinel", "Primordial Dragon Warden"],
    dragon_eldersage: ["Ancient Wyrm", "Celestial Wyrm", "World Serpent"],
    dragon_skyterror: ["Tempest Wyvern", "Skybreaker Dragon", "Sky Tyrant"],
    dragon_ancient: ["Dragon Monarch", "Dragon Emperor", "World Dragon"],
    dragon_primordial: ["Cosmic Dragon", "Dragon God", "Creator Dragon"],

    fallen_angel_watcher: ["Fallen Sentinel", "Ashen Vanguard", "Harbinger of Ruin"],
    fallen_angel_penitent: ["Fallen Zealot", "Vengeful Justicar", "Ashen Executioner"],
    fallen_angel_cherub: ["Fallen Seraph", "Black Seraph", "Abyssal Cherubim"],
    fallen_angel_justicar: ["Dread Justicar", "Inquisitor of Ash", "Archon of Vengeance"],
    fallen_angel_oracle: ["Oracle of Ruin", "Prophecy Reaper", "Endtime Seer"],
    fallen_angel_serapharcher: ["Blackwing Marksman", "Void Seraph Archer", "Starless Executioner"],
    fallen_angel_vengeance: ["Avenging Templar", "Dread Vengeance Paladin", "Wrath Archon"],
    fallen_angel_reaper: ["Black Halo Reaper", "Soul Harvester Seraph", "Death Seraph"],
    fallen_angel_inquisitor: ["Supreme Inquisitor", "Dread Inquisitor", "Judge of the Abyss"],
    fallen_angel_harbinger: ["Ruin Harbinger", "Apocalypse Herald", "Endbringer Seraph"],
    fallen_angel_archseraph: ["Fallen Archseraph", "Seraphic Tyrant", "Sovereign of the Abyss"],
    fallen_angel_abyssal: ["Abyssal Archseraph", "Void Seraph King", "Fallen God Seraph"]
  });

  const characterTemplateIds = Object.keys(catalog.characterTemplates);
  const baseCreatureIds = Object.keys(catalog.units);
  const missingEvolutionNames = baseCreatureIds.filter(id => !Object.prototype.hasOwnProperty.call(evolutionNames, id));
  const unknownEvolutionNames = Object.keys(evolutionNames).filter(id => !catalog.units[id]);
  if (missingEvolutionNames.length || unknownEvolutionNames.length) {
    throw new Error("Evolution name map mismatch. Missing: " + missingEvolutionNames.join(", ") +
      ". Unknown: " + unknownEvolutionNames.join(", "));
  }

  // Creature HP is calibrated against the shared combat engine's real same-rank
  // physical and magical attack formulas. Damage is deliberately not altered here.
  const HEALTH_RANKS = ["F", "E", "D", "C", "B", "A", "S"];
  const HEALTH_RANK_INDEX = Object.freeze({F:0,E:1,D:2,C:3,B:4,A:5,S:6});
  const HEALTH_STAT_RANK_MULTIPLIERS = Object.freeze({F:.75,E:1,D:1.25,C:1.6,B:2.1,A:2.8,S:3.8});
  const HEALTH_FALLBACK_EQUIPMENT_RATINGS = Object.freeze({F:1000,E:2000,D:3500,C:6000,B:10000,A:16000,S:24000});
  const HEALTH_STANDARD_PHYSICAL_SKILL_COEFFICIENT = 1.5;
  const HEALTH_STANDARD_SPELL_BASE_DAMAGE = 40;
  const HEALTH_STANDARD_HIT_BUDGET = 2.0;
  const HEALTH_SIZE_FACTOR_BASE = .85;
  const HEALTH_SIZE_FACTOR_PER_SIZE = .065;
  const HEALTH_SIZE_FACTOR_MAX_BONUS = .65;
  const HEALTH_DEFENSE_FACTOR_PER_POINT = 1/600;
  const HEALTH_DEFENSE_FACTOR_MAX_BONUS = .20;
  const HEALTH_S_RANK_DRAGON_GOLEM_MULTIPLIER = 1.35;
  const median = values => {
    const sorted=values.filter(value=>Number.isFinite(value)&&value>0).sort((a,b)=>a-b);
    if(!sorted.length)return null;
    const middle=Math.floor(sorted.length/2);
    return sorted.length%2?sorted[middle]:(sorted[middle-1]+sorted[middle])/2;
  };
  const rankEquipmentRatings = Object.freeze(Object.fromEntries(HEALTH_RANKS.map(rank=>{
    const weaponRatings=(window.GameItemCatalog?.list?.({kind:"weapon",rank})||[]).map(item=>Number(item.rating));
    const staffRatings=(window.GameItemCatalog?.list?.({kind:"staff",rank})||[]).map(item=>Number(item.rating));
    return [rank,{
      weapon:median(weaponRatings)??HEALTH_FALLBACK_EQUIPMENT_RATINGS[rank],
      staff:median(staffRatings)??HEALTH_FALLBACK_EQUIPMENT_RATINGS[rank]
    }];
  })));
  const boundedResistance = value => Math.max(0,Math.min(.85,Number.isFinite(Number(value))?Number(value):0));
  const healthReferenceFor = unit => {
    const rank=String(unit?.rank||"E").toUpperCase();
    const rankIndex=HEALTH_RANK_INDEX[rank]??1;
    const overallMultiplier=1+(rankIndex-1)*.12;
    // Creature root rank profiles follow the engine's CHARACTER_STAT_NAMES
    // order: Magic, Mana, Body, Power, Knowledge. S-rank roots therefore use
    // S Magic and A Power, not S for both attack lanes.
    const powerStatRank=rank==="S"?"A":rank;
    const magicStatRank=rank==="S"?"S":rank;
    const powerMultiplier=(HEALTH_STAT_RANK_MULTIPLIERS[powerStatRank]??1)*overallMultiplier;
    const magicMultiplier=(HEALTH_STAT_RANK_MULTIPLIERS[magicStatRank]??1)*overallMultiplier;
    const ratings=rankEquipmentRatings[rank]||rankEquipmentRatings.E;
    // Human base damage is 1. Weapon rating is flat damage (rating / 100),
    // while spell damage uses the staff's existing percentage multiplier.
    const physical=Math.round((1+ratings.weapon/100)*powerMultiplier*HEALTH_STANDARD_PHYSICAL_SKILL_COEFFICIENT);
    const magical=Math.round(HEALTH_STANDARD_SPELL_BASE_DAMAGE*magicMultiplier*(1+ratings.staff/10000));
    const physicalResistance=boundedResistance(unit?.physicalResistance??unit?.baseStats?.physicalResistance);
    const magicalResistance=boundedResistance(unit?.magicalResistance??unit?.baseStats?.magicalResistance);
    return Math.max(1,physical*(1-physicalResistance),magical*(1-magicalResistance));
  };
  for(const unit of Object.values(catalog.units)){
    const size=Math.max(.1,Math.min(10,Number(unit.size)||1));
    const defense=Math.max(0,Number(unit.baseStats?.defense??unit.defense)||0);
    const sizeFactor=HEALTH_SIZE_FACTOR_BASE+Math.min(HEALTH_SIZE_FACTOR_MAX_BONUS,size*HEALTH_SIZE_FACTOR_PER_SIZE);
    const defenseFactor=1+Math.min(HEALTH_DEFENSE_FACTOR_MAX_BONUS,defense*HEALTH_DEFENSE_FACTOR_PER_POINT);
    const raceFamily=String(unit.raceFamily||unit.raceSummonRequirement||unit.race||"").toLowerCase();
    const eliteSDragonOrGolem=String(unit.rank||"").toUpperCase()==="S"&&
      (raceFamily==="dragon"||/golem/i.test(String(unit.name||"")));
    const eliteFactor=eliteSDragonOrGolem?HEALTH_S_RANK_DRAGON_GOLEM_MULTIPLIER:1;
    const authoredOverride=Math.max(0,Number(unit.healthCalibrationOverride)||0);
    const hp=authoredOverride>0?Math.round(authoredOverride):Math.max(1,Math.round(healthReferenceFor(unit)*HEALTH_STANDARD_HIT_BUDGET*sizeFactor*defenseFactor*eliteFactor));
    unit.hp=hp;
    unit.baseStats=unit.baseStats&&typeof unit.baseStats==="object"?unit.baseStats:{};
    unit.baseStats.hp=hp;
  }
  const CREATURE_HEALTH_CALIBRATION = Object.freeze({
    standardPhysicalSkillCoefficient:HEALTH_STANDARD_PHYSICAL_SKILL_COEFFICIENT,
    standardSpellBaseDamage:HEALTH_STANDARD_SPELL_BASE_DAMAGE,
    standardHitBudget:HEALTH_STANDARD_HIT_BUDGET,
    authoredHealthOverrides:Object.freeze(Object.fromEntries(Object.values(catalog.units).filter(unit=>Number(unit.healthCalibrationOverride)>0).map(unit=>[unit.id,Number(unit.healthCalibrationOverride)]))),
    sizeFactorBase:HEALTH_SIZE_FACTOR_BASE,
    sizeFactorPerSize:HEALTH_SIZE_FACTOR_PER_SIZE,
    sizeFactorMaxBonus:HEALTH_SIZE_FACTOR_MAX_BONUS,
    defenseFactorPerPoint:HEALTH_DEFENSE_FACTOR_PER_POINT,
    defenseFactorMaxBonus:HEALTH_DEFENSE_FACTOR_MAX_BONUS,
    sRankDragonGolemMultiplier:HEALTH_S_RANK_DRAGON_GOLEM_MULTIPLIER,
    rankEquipmentRatings
  });

  // Explicit race identities for named evolved forms. Their original summon
  // lineage fields remain inherited from the root creature.
  const evolutionRaceOverrides = Object.freeze({
    elf_grovewarden_evo3: "construct",
    elf_stormlord_evo2: "construct",
    dwarf_ironbreaker_evo3: "construct"
  });
  const rankProgression = ["F", "E", "D", "C", "B", "A", "S"];
  const stageMultipliers = [1, 1.35, 1.8, 2.4];
  const generatedEvolutionIds = [];
  for (const baseId of baseCreatureIds) {
    const base = catalog.units[baseId];
    const names = evolutionNames[baseId];
    const baseRankIndex = Math.max(0, rankProgression.indexOf(base.rank));
    base.evolution = 0;
    base.evolvesFrom = null;
    base.evolutionRootId = baseId;
    base.evolutionSStatCount = baseRankIndex === 6 ? 2 : 0;
    base.evolvesTo = `${baseId}_evo1`;
    let previousId = baseId;

    for (let stage = 1; stage <= 3; stage++) {
      const id = `${baseId}_evo${stage}`;
      if (catalog.units[id]) throw new Error("Duplicate evolution unit id: " + id);
      const evolved = JSON.parse(JSON.stringify(base));
      const multiplier = stageMultipliers[stage];
      const targetRankIndex = Math.min(rankProgression.length - 1, baseRankIndex + stage);
      const firstStageAtS = rankProgression.length - 1 - baseRankIndex;
      const requiredSStatCount = targetRankIndex === rankProgression.length - 1
        ? Math.min(5, 2 + stage - firstStageAtS)
        : 0;
      const evolvedRank = targetRankIndex < rankProgression.length - 1
        ? rankProgression[targetRankIndex]
        : requiredSStatCount >= 5 ? "SSR"
          : requiredSStatCount === 4 ? "SS"
            : requiredSStatCount === 3 ? "S+" : "S";
      evolved.id = id;
      evolved.name = names[stage - 1];
      evolved.rank = evolvedRank;
      evolved.creationRankRequirement = targetRankIndex === rankProgression.length - 1 ? "S" : evolvedRank;
      evolved.evolutionSStatCount = requiredSStatCount;
      evolved.evolution = stage;
      evolved.evolvesFrom = previousId;
      evolved.evolvesTo = stage < 3 ? `${baseId}_evo${stage + 1}` : null;
      evolved.evolutionRootId = baseId;
      if (evolutionRaceOverrides[id]) evolved.race = evolutionRaceOverrides[id];
      evolved.hp = Math.max(1, Math.round((Number(base.hp) || 1) * multiplier));
      evolved.damage = Number(base.damage) === 0 ? 0 : Math.max(1, Math.round(Number(base.damage) * multiplier));
      evolved.baseXP = Math.max(1, Math.round((Number(base.baseXP) || 1) * Math.pow(1.18, stage)));
      if (Number.isFinite(Number(base.size))) {
        evolved.size = Math.round(Number(base.size) * (1 + stage * 0.04) * 100) / 100;
      }
      if (base.baseStats && typeof base.baseStats === "object") {
        evolved.baseStats = JSON.parse(JSON.stringify(base.baseStats));
        for (const stat of ["hp", "damage", "defense", "magic"]) {
          if (Number.isFinite(Number(evolved.baseStats[stat]))) {
            evolved.baseStats[stat] = stat === "damage" && Number(evolved.baseStats[stat]) === 0
              ? 0 : Math.max(1, Math.round(Number(evolved.baseStats[stat]) * multiplier));
          }
        }
        if (Number.isFinite(Number(evolved.baseStats.size))) {
          evolved.baseStats.size = evolved.size;
        }
        for (const resistance of ["physicalResistance", "magicalResistance"]) {
          if (Number.isFinite(Number(evolved.baseStats[resistance]))) {
            evolved.baseStats[resistance] = Math.min(0.85, Math.round((Number(evolved.baseStats[resistance]) + stage * 0.025) * 1000) / 1000);
          }
        }
      }
      if (evolved.isHumanoid === true) {
        evolved.damage = 1;
        if (evolved.baseStats && typeof evolved.baseStats === "object") evolved.baseStats.damage = 1;
      }
      evolved.description = `Evolution ${stage} of ${base.name}. ${base.description || "A stronger form of the original creature."}`;
      const basePassivePool = base.skillPools.passive;
      const baseUltimatePool = base.skillPools.ultimate;
      evolved.skillPools = {
        passive: JSON.parse(JSON.stringify(basePassivePool)),
        active: base.skillPools.active.map((sourceSkill,index)=>({
          id: `${id}_form_active_${index+1}`,
          name: `${evolved.name} — ${sourceSkill.name}`,
          type: "active",
          evolutionStage: stage,
          sourceSkillId: sourceSkill.id,
          description: `${evolved.name} uses an evolved form of ${sourceSkill.name}.`
        })),
        ultimate: JSON.parse(JSON.stringify(baseUltimatePool))
      };
      evolved.ultimateSkillSourceId = base.ultimateSkillSourceId || baseId;
      evolved.creatureSkillPools = true;
      delete evolved.unlockedPassiveSkillIds;
      delete evolved.unlockedActiveSkillIds;
      delete evolved.unlockedUltimateSkillIds;
      delete evolved.selectedUltimateSkillId;
      catalog.units[id] = evolved;
      generatedEvolutionIds.push(id);
      previousId = id;
    }
  }

  // All creature forms use the same complete playstyle/personality schema as classes
  // and adventurers. Evolution forms retain their lineage while developing distinct
  // tactical preferences, and all creature skills are hydrated into executable actions.
  const PLAYSTYLE_SCHEMA = {
    formation:["frontline","midline","backline","flanker","backstab"],
    movement:["close_distance","maintain_distance","create_distance","split_from_stack","flank","backstab","pursue","disengage","return_to_formation","protect_position"],
    action_preferences:["attack","use_skill","use_spell","dodge","block","parry","counterattack","shove","charge","guard","intercept","retreat","recover"],
    target_preferences:["nearest_enemy","lowest_health","highest_threat","enemy_healer","enemy_mage","enemy_ranged","enemy_leader","enemy_support","isolated_enemy","attacking_ally","vulnerable_enemy"],
    survival:["risk_tolerance","self_preservation","ally_preservation","resource_conservation","critical_health_retreat","fight_to_death","protect_leader","protect_healer"],
    teamwork:["stay_with_stack","assist_ally","protect_allies","heal_ally","revive_ally","follow_leader","coordinate_attacks","surround_enemy","avoid_friendly_fire"],
    tactical:["stealth_preference","ambush_preference","enemy_formation_disruption","prisoner_protection_no_capture","prisoner_rescue","objective_priority","reinforcement_preference"]
  };
  const SKILL_PREFERENCE_KEYS = ["tank","physical_fighter","ranged_fighter","physical","ranged","spell","support","offensive","defensive","control","healing","shielding","buff"];
  const LEADERSHIP_PREFERENCE_KEYS = ["raid_leadership","aggressiveness","caution","tactical_intelligence","recklessness","formation_adaptation","stealth_preference","ambush_preference","enemy_formation_disruption","prisoner_protection_no_capture","prisoner_rescue","objective_priority","reinforcement_preference"];
  const PERSONALITY_ARCHETYPES = Object.freeze(["brave","cowardly","greedy","smart","dumb","graceful","clumsy","loyal","bloodthirsty","cautious","protective","proud","curious","explosive","reservist","simple","uncaring"]);
  const ROLE_PERSONALITIES = {
    tank:["brave","protective","loyal","proud","cautious"],
    melee:["brave","bloodthirsty","loyal","proud","greedy"],
    rogue:["graceful","curious","greedy","cautious","cowardly"],
    ranged:["smart","cautious","proud","curious","reservist"],
    mage:["smart","curious","explosive","proud","cautious"],
    healer:["protective","loyal","cautious","smart","reservist"],
    support:["protective","loyal","smart","cautious","simple"]
  };
  function creatureHash(value) {
    let hash = 2166136261;
    for (const char of String(value)) { hash ^= char.charCodeAt(0); hash = Math.imul(hash,16777619); }
    return hash >>> 0;
  }
  function normalizeCreaturePlaystyle(source={}) {
    const input=source&&typeof source==="object"?source:{},out={};
    for(const [group,keys] of Object.entries(PLAYSTYLE_SCHEMA)){
      const values=input[group]&&typeof input[group]==="object"?input[group]:{};
      out[group]=Object.fromEntries(keys.map(key=>[key,Math.max(0,Math.min(100,Number.isFinite(Number(values[key]))?Number(values[key]):50))]));
    }
    const skillValues=input.skill_preferences&&typeof input.skill_preferences==="object"?input.skill_preferences:{};
    out.skill_preferences=Object.fromEntries(SKILL_PREFERENCE_KEYS.map(key=>[key,Math.max(0,Math.min(100,Number.isFinite(Number(skillValues[key]))?Number(skillValues[key]):50))]));
    const leadership=input.party_leadership&&typeof input.party_leadership==="object"?input.party_leadership:{};
    out.party_leadership=Object.fromEntries(LEADERSHIP_PREFERENCE_KEYS.map(key=>[key,Math.max(0,Math.min(100,Number.isFinite(Number(leadership[key]??input[key]))?Number(leadership[key]??input[key]):50))]));
    return out;
  }
  function evolveCreaturePlaystyle(source,id,stage) {
    const profile=normalizeCreaturePlaystyle(source);
    const intensity=stage===0?3:stage===1?5:stage===2?8:11;
    for(const [group,values] of Object.entries(profile)){
      for(const [key,value] of Object.entries(values)){
        const hash=creatureHash(id+":"+group+":"+key);
        let delta=(hash%(intensity*2+1))-intensity;
        if(delta===0)delta=(hash&1)?1:-1;
        values[key]=Math.max(0,Math.min(100,value+delta));
      }
    }
    return profile;
  }
  function assignCreaturePersonality(unit) {
    const stage=Math.max(0,Math.min(3,Math.floor(Number(unit.evolution)||0)));
    const rootId=String(unit.evolutionRootId||unit.id).replace(/_evo[123]$/,"");
    const isSlime=rootId==="slime"||String(unit.race||"").toLowerCase()==="slime"||String(unit.raceSummonRequirement||"").toLowerCase()==="slime";
    const base=unit.playstyle||roleTemplates[unit.playstyleTemplate]||roleTemplates[unit.role==="support"?"slime":unit.role==="mage"?"bat":unit.role==="ranged"?"bat":"rat"];
    unit.playstyle=evolveCreaturePlaystyle(base,unit.id,stage);
    const role=String(unit.role||"melee").toLowerCase(),choices=ROLE_PERSONALITIES[role]||PERSONALITY_ARCHETYPES;
    unit.personality=isSlime?"uncaring":choices[creatureHash(unit.id+":personality")%choices.length];
    if(isSlime){
      // Slimes have no fear, social instincts, tactical caution, or protective drive.
      // In combat they simply drift toward the nearest potential prey.
      Object.assign(unit.playstyle.formation,{frontline:100,midline:15+stage*3,backline:0,flanker:0,backstab:0});
      Object.assign(unit.playstyle.movement,{close_distance:100,maintain_distance:0,create_distance:0,split_from_stack:0,flank:0,backstab:0,pursue:100,disengage:0,return_to_formation:0,protect_position:0});
      Object.assign(unit.playstyle.action_preferences,{attack:100,use_skill:100,use_spell:0,dodge:0,block:0,parry:0,counterattack:0,shove:0,charge:0,guard:0,intercept:0,retreat:0,recover:0});
      Object.assign(unit.playstyle.target_preferences,{nearest_enemy:100,lowest_health:0,highest_threat:stage*4,enemy_healer:0,enemy_mage:0,enemy_ranged:0,enemy_leader:0,enemy_support:0,isolated_enemy:0,attacking_ally:0,vulnerable_enemy:0});
      Object.assign(unit.playstyle.survival,{risk_tolerance:100,self_preservation:0,ally_preservation:0,resource_conservation:0,critical_health_retreat:0,fight_to_death:100,protect_leader:0,protect_healer:0});
      Object.assign(unit.playstyle.teamwork,{stay_with_stack:0,assist_ally:0,protect_allies:0,heal_ally:0,revive_ally:0,follow_leader:0,coordinate_attacks:0,surround_enemy:0,avoid_friendly_fire:100});
      Object.assign(unit.playstyle.tactical,{stealth_preference:0,ambush_preference:0,enemy_formation_disruption:0,prisoner_protection_no_capture:0,prisoner_rescue:0,objective_priority:0,reinforcement_preference:0});
      Object.assign(unit.playstyle.skill_preferences,{tank:0,physical_fighter:100,ranged_fighter:0,physical:100,ranged:0,spell:0,support:0,offensive:100,defensive:0,control:0,healing:0,shielding:0,buff:0});
      Object.assign(unit.playstyle.party_leadership,{raid_leadership:0,aggressiveness:100,caution:0,tactical_intelligence:0,recklessness:100,formation_adaptation:0,stealth_preference:0,ambush_preference:0,enemy_formation_disruption:0,prisoner_protection_no_capture:0,prisoner_rescue:0,objective_priority:0,reinforcement_preference:0});
    }
    unit.personalityProfileVersion=1;
    unit.personalitySeed=creatureHash(unit.id+":profile");
    delete unit.playstyleTemplate;
  }
  function creatureStatusEffect(name,unit,kind) {
    const value=String(name||"").toLowerCase(),effects=[];
    const add=(key,options={})=>effects.push({key,chance:options.chance??0.55,...options});
    if(/poison|venom|plague|toxin|blight|disease/.test(value))add("poisoned",{amount:24,duration:2,chance:0.62});
    if(/burn|flame|fire|ember|magma|inferno|scorch/.test(value))add("burning",{amount:22,duration:2,chance:0.58});
    if(/bleed|rend|rending|slash|gash|wound/.test(value))add("bleeding",{amount:20,duration:2,chance:0.5});
    if(/root|bind|snare|entangle|trap|pinning|pin /.test(value))add("rooted",{duration:2,chance:0.68});
    if(/freeze|frost|ice|glacial/.test(value))add("frozen",{duration:1,chance:0.48});
    if(/stun|shock|thunder|crush|slam|impact/.test(value))add("stunned",{duration:1,chance:0.34});
    if(/slow|chill|cripple/.test(value))add("slowed",{duration:2,chance:0.58});
    if(/weaken|curse|hex|shadow|void|dread|acid|corrosive/.test(value))add("weakened",{amount:22,duration:2,chance:0.52});
    if(/mark|expose|reveal|focused aim/.test(value))add("marked",{amount:24,duration:2,chance:0.7});
    if(/taunt|provok|challenge/.test(value))add("taunted",{duration:2,chance:0.78});
    if(/cleanse|purif|dispel/.test(value))add("cleansed",{duration:1,chance:1});
    if(/regenerat|renew|restor|mend|heal/.test(value)&&kind!=="passive")add("regenerating",{amount:25,duration:2,chance:0.72});
    if(/rally|inspir|war cry|battle hymn|command|howl/.test(value))add("inspired",{duration:2,chance:1});
    if(/ward|barrier|shield|protect|guard|aegis|fortif/.test(value))add("resistant",{amount:22,duration:2,chance:1});
    if(kind==="active"&&effects.length===0&&/scout|recon|focus|aim|stance|stance/.test(value))add("marked",{amount:16,duration:1,chance:0.65});
    return effects;
  }
  function hydrateCreatureSkill(skill,unit,index,kind) {
    const name=String(skill.name||"Creature Skill"),stage=Math.max(0,Number(unit.evolution)||0),ultimate=kind==="ultimate";
    const rootId=String(unit.evolutionRootId||unit.id||"");
    const rootDefinition=catalog.units[rootId]||unit;
    const rootActiveIndex=Math.max(0,Math.floor(Number(index)||0));
    const rootSourceSkill=kind==="active"?(rootDefinition.skillPools?.active||[])[rootActiveIndex]:null;
    // Evolved display names include creature titles (e.g. "Wyrmguard"), which
    // must never change how the original ability itself is classified.
    const value=String(rootSourceSkill?.name||name).toLowerCase();
    skill.type=kind;skill.kind=kind;skill.effectSchemaVersion=1;
    if(kind==="passive"){
      const modifiers={damageMultiplier:0,physicalDamageMultiplier:0,magicDamageMultiplier:0,elementalDamageMultiplier:0,damageReduction:0,accuracy:0,evasion:0,healingMultiplier:0,healingReceivedMultiplier:0,staminaCostMultiplier:0,manaCostMultiplier:0,statusResistance:0};
      if(/affinity|elemental|attunement|aspect/.test(value))modifiers.elementalDamageMultiplier=0.08;
      if(/constitution|vitality|hardened|armor|armou?r|hide|resilience|endurance|tough|fortitude/.test(value))modifiers.damageReduction=0.045;
      if(/instinct|awareness|keen|reflex|senses|perception/.test(value)){modifiers.accuracy=4;modifiers.evasion=3;}
      if(/agility|swift|speed|wing|quick|nimble/.test(value)){modifiers.evasion+=4;modifiers.staminaCostMultiplier=-0.05;}
      if(/mana|arcane|sorcery|spell|wisdom|mystic/.test(value)){modifiers.magicDamageMultiplier=0.08;modifiers.manaCostMultiplier=-0.05;}
      if(/regenerat|recovery|healing|renew|life/.test(value)){modifiers.healingMultiplier=0.1;modifiers.healingReceivedMultiplier=0.08;}
      if(/fury|rage|ferocity|killer|power|strength|predator|battle|war|might/.test(value))modifiers.physicalDamageMultiplier=0.075;
      if(!Object.values(modifiers).some(number=>number!==0))modifiers.damageMultiplier=0.045;
      skill.modifiers=modifiers;
      skill.tags=["passive",...(/affinity|elemental/.test(value)?["spell"]:[]),...(/healing|regenerat/.test(value)?["healing","support"]:[]),...(/armor|armou?r|hide|constitution|resilience/.test(value)?["tank","defensive"]:[])];
      skill.description=skill.description||name+" improves the creature's combat performance while unlocked.";
      return skill;
    }
    const heal=/heal|mend|restore|renew|regenerat|rejuvenat|absorb/.test(value);
    const shield=/ward|barrier|shield|protect|guard|aegis|fortif|bulwark|stance|mimic/.test(value)&&!/shield bash|guard break/.test(value);
    const buff=/rally|inspir|bless|war cry|battle hymn|command|howl|sanctuary|cleanse|purif|dispel|scout|stance|bulwark|mimic/.test(value);
    const support=heal||shield||buff||String(unit.role)==="support"&&/pulse|song|chorus|hymn/.test(value);
    const control=/root|bind|snare|entangle|trap|pinning|stun|freeze|frost|slow|cripple|suppress|fear|taunt|mark|weaken|curse|hex|disorient|silence|suffocate|challenge/.test(value);
    const spell=/bolt|blast|arcane|magic|elemental|fire|flame|frost|ice|lightning|storm|void|shadow|nova|meteor|spirit|soul|curse|hex|breath|beam|wave|eruption|acid|spit|venom|corrosive/.test(value)||unit.role==="mage";
    const ranged=!support&&!spell&&(unit.role==="ranged"||/shot|arrow|volley|bow|spear throw|scattershot|projectile/.test(value));
    const inferredActionType=support?"support":control&&!spell&&!ranged?"control":spell?"spell":ranged?"ranged":"physical";
    const actionType=rootSourceSkill?.actionType||inferredActionType;
    const basePower=Math.max(8,Number(unit.damage)||Number(unit.baseStats?.magic)||12);
    const rankBonus=Math.max(0,["F","E","D","C","B","A","S"].indexOf(String(unit.rank||"F").toUpperCase()))*0.025;
    const scale=(ultimate?2.05:1)+(stage*0.12);
    const effectTags=actionType==="support"
      ?["support","defensive",...(heal?["healing"]:[]),...(shield?["shielding"]:[]),...(buff?["buff"]:[])]
      :[actionType==="spell"?"spell":actionType==="ranged"?"ranged":"physical",actionType==="ranged"?"ranged_fighter":actionType==="physical"?"physical_fighter":"offensive",...(control?["control"]:[]),"offensive"];
    skill.actionType=actionType;
    skill.range=actionType==="physical"?1:actionType==="ranged"?4:actionType==="control"?3:4;
    if(actionType==="support")skill.range=3;
    skill.accuracy=control?-2:3;
    skill.affinity=unit.attackElement||unit.elementalAffinity||null;
    skill.resource=actionType==="physical"||actionType==="ranged"?"stamina":"mana";
    skill.staminaCost=skill.resource==="stamina"?Math.round((7+index*0.65+stage*1.5)*(ultimate?1.5:1)):0;
    skill.manaCost=skill.resource==="mana"?Math.round((8+index*0.8+stage*1.5)*(ultimate?1.6:1)):0;
    skill.bpCost=ultimate?4:2+(index%3===2?1:0);
    skill.statusEffects=creatureStatusEffect(rootSourceSkill?.name||name,unit,kind);
    skill.tags=[...new Set(effectTags)];
    skill.damageMultiplier=null;skill.baseDamage=0;skill.baseHealing=0;skill.baseShield=0;
    if(actionType==="physical"||actionType==="ranged"){
      skill.damageMultiplier=Math.round((1.18+((index%5)*0.1)+rankBonus+(stage*0.12))*(ultimate?1.5:1)*100)/100;
    }else if(actionType==="spell"||actionType==="control"){
      skill.baseDamage=Math.max(1,Math.round(basePower*(1.28+((index%4)*0.17)+rankBonus)*scale));
    }
    if(actionType==="support"){
      if(heal)skill.baseHealing=Math.max(1,Math.round((Number(unit.hp)||basePower*5)*(0.14+(stage*0.025))*(ultimate?1.8:1)));
      if(shield)skill.baseShield=Math.max(1,Math.round((Number(unit.hp)||basePower*5)*(0.11+(stage*0.02))*(ultimate?1.7:1)));
      if(!skill.statusEffects.length){
        const status=/cleanse|purif|dispel/.test(value)?"cleansed":/ward|barrier|shield|protect|guard|aegis|fortif|bulwark|stance|mimic/.test(value)?"resistant":/scout/.test(value)?"marked":/howl|command|rally/.test(value)?"rallied":"inspired";
        skill.statusEffects=[{key:status,chance:1,amount:status==="resistant"?20:undefined,duration:2}];
      }
      if(skill.baseHealing>0)skill.tags.push("healing");
      if(skill.baseShield>0)skill.tags.push("shielding");
      skill.tags=[...new Set(skill.tags)];
    }
    if(/drain|devour|vampir|siphon|lifesteal/.test(value))skill.lifestealPercent=ultimate?0.3:0.16;
    skill.description=skill.description||name+" deals "+(actionType==="support"?"supporting effects":actionType==="physical"||actionType==="ranged"?"a focused physical strike":"elemental or control damage")+" and applies its listed status effects when successful.";
    return skill;
  }
  for(const unit of Object.values(catalog.units)){
    if(unit.isBaseCharacterTemplate===true)continue;
    assignCreaturePersonality(unit);
    const pools=unit.skillPools||{};
    for(const [kind,list] of Object.entries({passive:pools.passive||[],active:pools.active||[],ultimate:pools.ultimate||[]})){
      list.forEach((skill,index)=>hydrateCreatureSkill(skill,unit,index,kind));
    }
    unit.creatureSkillPools=true;
  }

  // Veterancy upgrades are derived from the creature's own active skills at each
  // evolution stage. They retain the source action, affinity, range, resources and
  // tactical identity; only the original effect is strengthened.
  const VETERANCY_UPGRADE_TIERS = Object.freeze([
    {tier:1,key:"tier1",roman:"I",multiplier:1.2},
    {tier:2,key:"tier2",roman:"II",multiplier:1.4},
    {tier:3,key:"tier3",roman:"III",multiplier:1.6}
  ]);
  for(const baseId of baseCreatureIds){
    const root=catalog.units[baseId];
    if(!root?.creatureSkillPools)continue;
    const sourceForms=[root,catalog.units[baseId+"_evo1"],catalog.units[baseId+"_evo2"]];
    root.skillPools.veteran=[];
    for(const tier of VETERANCY_UPGRADE_TIERS){
      const sourceForm=sourceForms[tier.tier-1];
      const sources=Array.isArray(sourceForm?.skillPools?.active)?sourceForm.skillPools.active:[];
      if(sources.length!==10)throw new Error("Creature "+baseId+" is missing its ten source active skills for Veterancy Tier "+tier.tier+".");
      const tierSkills=sources.map((source,index)=>{
        const skill=JSON.parse(JSON.stringify(source));
        const id=baseId+"_veteran_t"+tier.tier+"_"+(index+1);
        skill.id=id;
        skill.name=source.name+" · Veteran "+tier.roman;
        skill.type="active";
        skill.kind="active";
        skill.veterancyUpgrade=true;
        skill.veterancyTier=tier.tier;
        skill.upgradeOfSkillId=source.id;
        skill.sourceSkillId=source.id;
        skill.baseSkillId=root.skillPools.active[index]?.id||source.sourceSkillId||source.id;
        skill.upgradeMultiplier=tier.multiplier;
        for(const field of ["damageMultiplier","baseDamage","baseHealing","baseShield","lifestealPercent"]){
          const amount=Number(source[field]);
          if(Number.isFinite(amount)&&amount>0){
            const scaled=amount*tier.multiplier;
            skill[field]=["baseDamage","baseHealing","baseShield"].includes(field)
              ?Math.max(Math.ceil(amount)+1,Math.round(scaled))
              :Math.round(scaled*100)/100;
          }
        }
        skill.statusEffects=(Array.isArray(source.statusEffects)?source.statusEffects:[]).map(effect=>{
          const upgraded={...effect};
          if(Number(effect.amount)>0)upgraded.amount=Math.max(Math.ceil(Number(effect.amount))+1,Math.round(Number(effect.amount)*tier.multiplier));
          if(Number(effect.duration)>0)upgraded.duration=Number(effect.duration)+tier.tier;
          if(Number(effect.chance)>0&&Number(effect.chance)<1)upgraded.chance=Math.min(1,Math.round((Number(effect.chance)+tier.tier*0.04)*100)/100);
          return upgraded;
        });
        skill.affinity=source.affinity??null;
        skill.actionType=source.actionType;
        skill.range=source.range;
        skill.resource=source.resource;
        skill.staminaCost=source.staminaCost;
        skill.manaCost=source.manaCost;
        skill.bpCost=source.bpCost;
        skill.accuracy=Math.min(100,(Number(source.accuracy)||0)+tier.tier*2);
        skill.tags=[...new Set([...(Array.isArray(source.tags)?source.tags:[]),"veterancy_upgrade"])];
        skill.description="Veteran "+tier.roman+" upgrade of "+source.name+". Preserves its original "+(source.affinity?source.affinity+" affinity ":"")+"combat action while strengthening its effects.";
        const previous=root.skillPools.veteran.find(existing=>
          existing.veterancyTier===tier.tier-1&&existing.baseSkillId===skill.baseSkillId
        );
        if(previous){
          const outputFields=source.actionType==="support"?["baseHealing","baseShield"]:["damageMultiplier","baseDamage"];
          const priorOutput=Math.max(...outputFields.map(field=>Number(previous[field])||0));
          const currentOutput=Math.max(...outputFields.map(field=>Number(skill[field])||0));
          if(priorOutput>0&&currentOutput<=priorOutput){
            const field=outputFields.slice().sort((a,b)=>(Number(skill[b])||0)-(Number(skill[a])||0))[0];
            skill[field]=field==="damageMultiplier"
              ?Math.round((priorOutput+Math.max(0.05,priorOutput*0.05))*100)/100
              :Math.max(Math.ceil(priorOutput)+1,Math.round(priorOutput*1.05));
            skill.upgradeMultiplier=Math.max(tier.multiplier,Number(previous.upgradeMultiplier||0)*1.05);
          }
          skill.statusEffects=skill.statusEffects.map((effect,effectIndex)=>{
            const prior=previous.statusEffects?.[effectIndex];
            if(!prior)return effect;
            const upgraded={...effect};
            if(Number(prior.amount)>0&&Number(upgraded.amount)<=Number(prior.amount))
              upgraded.amount=Math.max(Math.ceil(Number(prior.amount))+1,Math.round(Number(prior.amount)*1.05));
            if(Number(prior.duration)>0&&Number(upgraded.duration)<=Number(prior.duration))
              upgraded.duration=Number(prior.duration)+1;
            if(Number(prior.chance)>0&&Number(upgraded.chance)<Number(prior.chance))
              upgraded.chance=Number(prior.chance);
            return upgraded;
          });
        }
        return skill;
      });
      root.skillPools.veteran.push(...tierSkills);
    }
  }

  // Validate every chain: 0 -> 1 -> 2 -> 3, with no successor after stage 3.
  for (const baseId of baseCreatureIds) {
    let expectedParent = baseId;
    for (let stage = 1; stage <= 3; stage++) {
      const id = `${baseId}_evo${stage}`;
      const unit = catalog.units[id];
      if (!unit || unit.evolution !== stage || unit.evolvesFrom !== expectedParent) {
        throw new Error("Invalid evolution link for " + id);
      }
      const expectedNext = stage < 3 ? `${baseId}_evo${stage + 1}` : null;
      if (unit.evolvesTo !== expectedNext) throw new Error("Invalid evolution successor for " + id);
      expectedParent = id;
    }
    if (catalog.units[baseId].evolution !== 0 || catalog.units[baseId].evolvesFrom !== null) {
      throw new Error("Invalid stage-0 root for " + baseId);
    }
  }
  const isRaceFamilyCreature = unit => !!unit && String(unit.raceFamily || unit.raceSummonRequirement || "always") !== "always";
  const raceBaseIds = baseCreatureIds.filter(id => isRaceFamilyCreature(catalog.units[id]));
  const raceEvolutionIds = generatedEvolutionIds.filter(id => isRaceFamilyCreature(catalog.units[id]));
  window.GameRaceMonsterCatalog = Object.freeze({
    races:Object.freeze(characterTemplateIds.map(id=>catalog.characterTemplates[id]).filter(unit=>unit?.isDemonLordRaceTemplate===true).sort((a,b)=>Number(a.demonLordRaceOrder)-Number(b.demonLordRaceOrder)).map(unit=>unit.demonLordRace)),
    creatureIds:Object.freeze([...raceBaseIds, ...raceEvolutionIds]),
    characterTemplateIds:Object.freeze(characterTemplateIds),
    count:raceBaseIds.length + raceEvolutionIds.length,
    baseCreatureCount:raceBaseIds.length,
    evolutionCount:raceEvolutionIds.length,
    characterTemplateCount:characterTemplateIds.length,
    healthCalibration:CREATURE_HEALTH_CALIBRATION
  });
})();