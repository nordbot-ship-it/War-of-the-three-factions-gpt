/* Permanent default monster roster. Loaded before engine.js; add future creature entries here. */
(() => {
  "use strict";
  window.GameMonsterCatalog = Object.freeze({
    schemaVersion: 1,
    defaultRaceRequirement: "always",
    notes: {
      baseXP: "Kill XP awarded by this creature; F-rank monsters award 10 XP and other values are creature-specific.",
      creationRankRequirement: "Preserves the existing Creation-rank summon gate; this is separate from raceSummonRequirement.",
      playstyle: "Uses the same 0-100 preference groups as class combat profiles."
    },
    characterTemplates: {},
    units: {
  "slime": {
    "id": "slime",
    "name": "Slime",
    "rank": "F",
    "role": "support",
    "race": "slime",
    "species": "slime",
    "raceFamily": "slime",
    "raceSummonRequirement": "always",
    "creationRankRequirement": "F",
    "baseXP": 10,
    "bp": 1,
    "ap": 1,
    "hp": 10,
    "damage": 0,
    "size": 0.2,
    "icon": "🟢",
    "elementalAffinity": "water",
    "attackElement": "water",
    "description": "A weak but adaptable general unit.",
    "baseStats": {
      "hp": 10,
      "damage": 0,
      "size": 0.2
    },
    "skills": [],
    "skillList": [],
    "playstyle": {
      "formation": {
        "frontline": 15,
        "midline": 55,
        "backline": 85,
        "flanker": 20,
        "backstab": 10
      },
      "movement": {
        "close_distance": 15,
        "maintain_distance": 70,
        "create_distance": 60,
        "split_from_stack": 15,
        "flank": 15,
        "backstab": 10,
        "pursue": 20,
        "disengage": 65,
        "return_to_formation": 80,
        "protect_position": 85
      },
      "action_preferences": {
        "attack": 20,
        "use_skill": 65,
        "use_spell": 55,
        "dodge": 60,
        "block": 50,
        "parry": 30,
        "counterattack": 20,
        "shove": 10,
        "charge": 5,
        "guard": 65,
        "intercept": 45,
        "retreat": 60,
        "recover": 80
      },
      "target_preferences": {
        "nearest_enemy": 30,
        "lowest_health": 20,
        "highest_threat": 65,
        "enemy_healer": 45,
        "enemy_mage": 45,
        "enemy_ranged": 35,
        "enemy_leader": 40,
        "enemy_support": 50,
        "isolated_enemy": 15,
        "attacking_ally": 80,
        "vulnerable_enemy": 35
      },
      "survival": {
        "risk_tolerance": 20,
        "self_preservation": 85,
        "ally_preservation": 90,
        "resource_conservation": 70,
        "critical_health_retreat": 90,
        "fight_to_death": 5,
        "protect_leader": 60,
        "protect_healer": 80
      },
      "teamwork": {
        "stay_with_stack": 90,
        "assist_ally": 85,
        "protect_allies": 90,
        "heal_ally": 95,
        "revive_ally": 60,
        "follow_leader": 80,
        "coordinate_attacks": 60,
        "surround_enemy": 10,
        "avoid_friendly_fire": 90
      },
      "tactical": {
        "stealth_preference": 20,
        "ambush_preference": 15,
        "enemy_formation_disruption": 20,
        "prisoner_protection_no_capture": 50,
        "prisoner_rescue": 50,
        "objective_priority": 50,
        "reinforcement_preference": 50
      },
      "skill_preferences": {
        "tank": 35,
        "physical_fighter": 15,
        "ranged_fighter": 20,
        "physical": 10,
        "ranged": 25,
        "spell": 55,
        "support": 90,
        "offensive": 15,
        "defensive": 85,
        "control": 40,
        "healing": 90,
        "shielding": 75,
        "buff": 85
      },
      "party_leadership": {
        "raid_leadership": 50,
        "aggressiveness": 25,
        "caution": 80,
        "tactical_intelligence": 55,
        "recklessness": 10,
        "formation_adaptation": 60,
        "stealth_preference": 20,
        "ambush_preference": 15,
        "enemy_formation_disruption": 20,
        "prisoner_protection_no_capture": 50,
        "prisoner_rescue": 65,
        "objective_priority": 50,
        "reinforcement_preference": 50
      }
    }
  },
  "rat": {
    "id": "rat",
    "name": "Rat",
    "rank": "F",
    "role": "melee",
    "race": "beast",
    "species": "rat",
    "raceFamily": "beast",
    "raceSummonRequirement": "always",
    "creationRankRequirement": "F",
    "baseXP": 10,
    "bp": 2,
    "ap": 2,
    "hp": 12,
    "damage": 4,
    "size": 0.2,
    "icon": "🐀",
    "elementalAffinity": "earth",
    "attackElement": "earth",
    "description": "Small, quick, and inexpensive.",
    "baseStats": {
      "hp": 12,
      "damage": 4,
      "size": 0.2
    },
    "skills": [],
    "skillList": [],
    "playstyle": {
      "formation": {
        "frontline": 90,
        "midline": 45,
        "backline": 10,
        "flanker": 50,
        "backstab": 20
      },
      "movement": {
        "close_distance": 90,
        "maintain_distance": 20,
        "create_distance": 10,
        "split_from_stack": 20,
        "flank": 45,
        "backstab": 20,
        "pursue": 80,
        "disengage": 20,
        "return_to_formation": 60,
        "protect_position": 45
      },
      "action_preferences": {
        "attack": 90,
        "use_skill": 55,
        "use_spell": 10,
        "dodge": 35,
        "block": 55,
        "parry": 45,
        "counterattack": 60,
        "shove": 50,
        "charge": 70,
        "guard": 35,
        "intercept": 50,
        "retreat": 15,
        "recover": 35
      },
      "target_preferences": {
        "nearest_enemy": 75,
        "lowest_health": 60,
        "highest_threat": 45,
        "enemy_healer": 30,
        "enemy_mage": 30,
        "enemy_ranged": 35,
        "enemy_leader": 25,
        "enemy_support": 25,
        "isolated_enemy": 55,
        "attacking_ally": 40,
        "vulnerable_enemy": 65
      },
      "survival": {
        "risk_tolerance": 65,
        "self_preservation": 45,
        "ally_preservation": 35,
        "resource_conservation": 40,
        "critical_health_retreat": 35,
        "fight_to_death": 45,
        "protect_leader": 30,
        "protect_healer": 20
      },
      "teamwork": {
        "stay_with_stack": 70,
        "assist_ally": 60,
        "protect_allies": 35,
        "heal_ally": 10,
        "revive_ally": 5,
        "follow_leader": 55,
        "coordinate_attacks": 50,
        "surround_enemy": 55,
        "avoid_friendly_fire": 70
      },
      "tactical": {
        "stealth_preference": 20,
        "ambush_preference": 25,
        "enemy_formation_disruption": 50,
        "prisoner_protection_no_capture": 50,
        "prisoner_rescue": 35,
        "objective_priority": 45,
        "reinforcement_preference": 50
      },
      "skill_preferences": {
        "tank": 35,
        "physical_fighter": 85,
        "ranged_fighter": 15,
        "physical": 90,
        "ranged": 10,
        "spell": 10,
        "support": 15,
        "offensive": 85,
        "defensive": 35,
        "control": 45,
        "healing": 5,
        "shielding": 5,
        "buff": 10
      },
      "party_leadership": {
        "raid_leadership": 45,
        "aggressiveness": 75,
        "caution": 30,
        "tactical_intelligence": 35,
        "recklessness": 65,
        "formation_adaptation": 35,
        "stealth_preference": 20,
        "ambush_preference": 25,
        "enemy_formation_disruption": 50,
        "prisoner_protection_no_capture": 50,
        "prisoner_rescue": 35,
        "objective_priority": 45,
        "reinforcement_preference": 50
      }
    }
  },
  "bat": {
    "id": "bat",
    "name": "Bat",
    "rank": "E",
    "role": "ranged",
    "race": "beast",
    "species": "bat",
    "raceFamily": "beast",
    "raceSummonRequirement": "always",
    "creationRankRequirement": "E",
    "baseXP": 45,
    "bp": 3,
    "ap": 3,
    "hp": 10,
    "damage": 5,
    "size": 0.2,
    "icon": "🦇",
    "elementalAffinity": "air",
    "attackElement": "air",
    "description": "A fragile flying scout.",
    "baseStats": {
      "hp": 10,
      "damage": 5,
      "size": 0.2
    },
    "skills": [],
    "skillList": [],
    "playstyle": {
      "formation": {
        "frontline": 10,
        "midline": 45,
        "backline": 90,
        "flanker": 35,
        "backstab": 25
      },
      "movement": {
        "close_distance": 10,
        "maintain_distance": 85,
        "create_distance": 80,
        "split_from_stack": 25,
        "flank": 35,
        "backstab": 25,
        "pursue": 35,
        "disengage": 75,
        "return_to_formation": 70,
        "protect_position": 80
      },
      "action_preferences": {
        "attack": 65,
        "use_skill": 75,
        "use_spell": 15,
        "dodge": 65,
        "block": 15,
        "parry": 10,
        "counterattack": 30,
        "shove": 5,
        "charge": 5,
        "guard": 20,
        "intercept": 10,
        "retreat": 55,
        "recover": 55
      },
      "target_preferences": {
        "nearest_enemy": 25,
        "lowest_health": 65,
        "highest_threat": 55,
        "enemy_healer": 70,
        "enemy_mage": 80,
        "enemy_ranged": 75,
        "enemy_leader": 55,
        "enemy_support": 65,
        "isolated_enemy": 70,
        "attacking_ally": 25,
        "vulnerable_enemy": 85
      },
      "survival": {
        "risk_tolerance": 35,
        "self_preservation": 75,
        "ally_preservation": 40,
        "resource_conservation": 55,
        "critical_health_retreat": 75,
        "fight_to_death": 10,
        "protect_leader": 25,
        "protect_healer": 30
      },
      "teamwork": {
        "stay_with_stack": 75,
        "assist_ally": 65,
        "protect_allies": 30,
        "heal_ally": 5,
        "revive_ally": 5,
        "follow_leader": 60,
        "coordinate_attacks": 75,
        "surround_enemy": 35,
        "avoid_friendly_fire": 85
      },
      "tactical": {
        "stealth_preference": 55,
        "ambush_preference": 55,
        "enemy_formation_disruption": 65,
        "prisoner_protection_no_capture": 50,
        "prisoner_rescue": 35,
        "objective_priority": 50,
        "reinforcement_preference": 50
      },
      "skill_preferences": {
        "tank": 15,
        "physical_fighter": 35,
        "ranged_fighter": 90,
        "physical": 25,
        "ranged": 95,
        "spell": 15,
        "support": 20,
        "offensive": 80,
        "defensive": 35,
        "control": 70,
        "healing": 5,
        "shielding": 10,
        "buff": 10
      },
      "party_leadership": {
        "raid_leadership": 50,
        "aggressiveness": 60,
        "caution": 65,
        "tactical_intelligence": 60,
        "recklessness": 25,
        "formation_adaptation": 65,
        "stealth_preference": 55,
        "ambush_preference": 55,
        "enemy_formation_disruption": 65,
        "prisoner_protection_no_capture": 50,
        "prisoner_rescue": 35,
        "objective_priority": 50,
        "reinforcement_preference": 50
      }
    }
  },
  "wolf": {
    "id": "wolf",
    "name": "Wolf",
    "rank": "E",
    "role": "melee",
    "race": "beast",
    "species": "wolf",
    "raceFamily": "beast",
    "raceSummonRequirement": "always",
    "creationRankRequirement": "E",
    "baseXP": 52,
    "bp": 3,
    "ap": 3,
    "hp": 24,
    "damage": 7,
    "size": 0.8,
    "icon": "🐺",
    "elementalAffinity": "earth",
    "attackElement": "earth",
    "description": "A fast hunting unit.",
    "baseStats": {
      "hp": 24,
      "damage": 7,
      "size": 0.8
    },
    "skills": [],
    "skillList": [],
    "playstyle": {
      "formation": {
        "frontline": 90,
        "midline": 45,
        "backline": 10,
        "flanker": 50,
        "backstab": 20
      },
      "movement": {
        "close_distance": 90,
        "maintain_distance": 20,
        "create_distance": 10,
        "split_from_stack": 20,
        "flank": 45,
        "backstab": 20,
        "pursue": 80,
        "disengage": 20,
        "return_to_formation": 60,
        "protect_position": 45
      },
      "action_preferences": {
        "attack": 90,
        "use_skill": 55,
        "use_spell": 10,
        "dodge": 35,
        "block": 55,
        "parry": 45,
        "counterattack": 60,
        "shove": 50,
        "charge": 70,
        "guard": 35,
        "intercept": 50,
        "retreat": 15,
        "recover": 35
      },
      "target_preferences": {
        "nearest_enemy": 75,
        "lowest_health": 60,
        "highest_threat": 45,
        "enemy_healer": 30,
        "enemy_mage": 30,
        "enemy_ranged": 35,
        "enemy_leader": 25,
        "enemy_support": 25,
        "isolated_enemy": 55,
        "attacking_ally": 40,
        "vulnerable_enemy": 65
      },
      "survival": {
        "risk_tolerance": 65,
        "self_preservation": 45,
        "ally_preservation": 35,
        "resource_conservation": 40,
        "critical_health_retreat": 35,
        "fight_to_death": 45,
        "protect_leader": 30,
        "protect_healer": 20
      },
      "teamwork": {
        "stay_with_stack": 70,
        "assist_ally": 60,
        "protect_allies": 35,
        "heal_ally": 10,
        "revive_ally": 5,
        "follow_leader": 55,
        "coordinate_attacks": 50,
        "surround_enemy": 55,
        "avoid_friendly_fire": 70
      },
      "tactical": {
        "stealth_preference": 20,
        "ambush_preference": 25,
        "enemy_formation_disruption": 50,
        "prisoner_protection_no_capture": 50,
        "prisoner_rescue": 35,
        "objective_priority": 45,
        "reinforcement_preference": 50
      },
      "skill_preferences": {
        "tank": 35,
        "physical_fighter": 85,
        "ranged_fighter": 15,
        "physical": 90,
        "ranged": 10,
        "spell": 10,
        "support": 15,
        "offensive": 85,
        "defensive": 35,
        "control": 45,
        "healing": 5,
        "shielding": 5,
        "buff": 10
      },
      "party_leadership": {
        "raid_leadership": 45,
        "aggressiveness": 75,
        "caution": 30,
        "tactical_intelligence": 35,
        "recklessness": 65,
        "formation_adaptation": 35,
        "stealth_preference": 20,
        "ambush_preference": 25,
        "enemy_formation_disruption": 50,
        "prisoner_protection_no_capture": 50,
        "prisoner_rescue": 35,
        "objective_priority": 45,
        "reinforcement_preference": 50
      }
    }
  },
  "goblin": {
    "id": "goblin",
    "name": "Goblin",
    "rank": "E",
    "role": "melee",
    "race": "fairy",
    "species": "goblin",
    "raceFamily": "fairy",
    "raceSummonRequirement": "always",
    "creationRankRequirement": "E",
    "baseXP": 53,
    "bp": 5,
    "ap": 5,
    "hp": 34,
    "damage": 8,
    "size": 0.8,
    "icon": "👺",
    "elementalAffinity": "fire",
    "attackElement": "fire",
    "description": "A versatile basic soldier.",
    "baseStats": {
      "hp": 34,
      "damage": 8,
      "size": 0.8
    },
    "skills": [],
    "skillList": [],
    "playstyle": {
      "formation": {
        "frontline": 90,
        "midline": 45,
        "backline": 10,
        "flanker": 50,
        "backstab": 20
      },
      "movement": {
        "close_distance": 90,
        "maintain_distance": 20,
        "create_distance": 10,
        "split_from_stack": 20,
        "flank": 45,
        "backstab": 20,
        "pursue": 80,
        "disengage": 20,
        "return_to_formation": 60,
        "protect_position": 45
      },
      "action_preferences": {
        "attack": 90,
        "use_skill": 55,
        "use_spell": 10,
        "dodge": 35,
        "block": 55,
        "parry": 45,
        "counterattack": 60,
        "shove": 50,
        "charge": 70,
        "guard": 35,
        "intercept": 50,
        "retreat": 15,
        "recover": 35
      },
      "target_preferences": {
        "nearest_enemy": 75,
        "lowest_health": 60,
        "highest_threat": 45,
        "enemy_healer": 30,
        "enemy_mage": 30,
        "enemy_ranged": 35,
        "enemy_leader": 25,
        "enemy_support": 25,
        "isolated_enemy": 55,
        "attacking_ally": 40,
        "vulnerable_enemy": 65
      },
      "survival": {
        "risk_tolerance": 65,
        "self_preservation": 45,
        "ally_preservation": 35,
        "resource_conservation": 40,
        "critical_health_retreat": 35,
        "fight_to_death": 45,
        "protect_leader": 30,
        "protect_healer": 20
      },
      "teamwork": {
        "stay_with_stack": 70,
        "assist_ally": 60,
        "protect_allies": 35,
        "heal_ally": 10,
        "revive_ally": 5,
        "follow_leader": 55,
        "coordinate_attacks": 50,
        "surround_enemy": 55,
        "avoid_friendly_fire": 70
      },
      "tactical": {
        "stealth_preference": 20,
        "ambush_preference": 25,
        "enemy_formation_disruption": 50,
        "prisoner_protection_no_capture": 50,
        "prisoner_rescue": 35,
        "objective_priority": 45,
        "reinforcement_preference": 50
      },
      "skill_preferences": {
        "tank": 35,
        "physical_fighter": 85,
        "ranged_fighter": 15,
        "physical": 90,
        "ranged": 10,
        "spell": 10,
        "support": 15,
        "offensive": 85,
        "defensive": 35,
        "control": 45,
        "healing": 5,
        "shielding": 5,
        "buff": 10
      },
      "party_leadership": {
        "raid_leadership": 45,
        "aggressiveness": 75,
        "caution": 30,
        "tactical_intelligence": 35,
        "recklessness": 65,
        "formation_adaptation": 35,
        "stealth_preference": 20,
        "ambush_preference": 25,
        "enemy_formation_disruption": 50,
        "prisoner_protection_no_capture": 50,
        "prisoner_rescue": 35,
        "objective_priority": 45,
        "reinforcement_preference": 50
      }
    }
  },
  "kobold": {
    "id": "kobold",
    "name": "Kobold",
    "rank": "D",
    "role": "ranged",
    "race": "beast",
    "species": "kobold",
    "raceFamily": "beast",
    "raceSummonRequirement": "always",
    "creationRankRequirement": "D",
    "baseXP": 135,
    "bp": 10,
    "ap": 10,
    "hp": 42,
    "damage": 13,
    "size": 0.5,
    "icon": "🦎",
    "elementalAffinity": "earth",
    "attackElement": "earth",
    "description": "A disciplined skirmisher.",
    "baseStats": {
      "hp": 42,
      "damage": 13,
      "size": 0.5
    },
    "skills": [],
    "skillList": [],
    "playstyle": {
      "formation": {
        "frontline": 10,
        "midline": 45,
        "backline": 90,
        "flanker": 35,
        "backstab": 25
      },
      "movement": {
        "close_distance": 10,
        "maintain_distance": 85,
        "create_distance": 80,
        "split_from_stack": 25,
        "flank": 35,
        "backstab": 25,
        "pursue": 35,
        "disengage": 75,
        "return_to_formation": 70,
        "protect_position": 80
      },
      "action_preferences": {
        "attack": 65,
        "use_skill": 75,
        "use_spell": 15,
        "dodge": 65,
        "block": 15,
        "parry": 10,
        "counterattack": 30,
        "shove": 5,
        "charge": 5,
        "guard": 20,
        "intercept": 10,
        "retreat": 55,
        "recover": 55
      },
      "target_preferences": {
        "nearest_enemy": 25,
        "lowest_health": 65,
        "highest_threat": 55,
        "enemy_healer": 70,
        "enemy_mage": 80,
        "enemy_ranged": 75,
        "enemy_leader": 55,
        "enemy_support": 65,
        "isolated_enemy": 70,
        "attacking_ally": 25,
        "vulnerable_enemy": 85
      },
      "survival": {
        "risk_tolerance": 35,
        "self_preservation": 75,
        "ally_preservation": 40,
        "resource_conservation": 55,
        "critical_health_retreat": 75,
        "fight_to_death": 10,
        "protect_leader": 25,
        "protect_healer": 30
      },
      "teamwork": {
        "stay_with_stack": 75,
        "assist_ally": 65,
        "protect_allies": 30,
        "heal_ally": 5,
        "revive_ally": 5,
        "follow_leader": 60,
        "coordinate_attacks": 75,
        "surround_enemy": 35,
        "avoid_friendly_fire": 85
      },
      "tactical": {
        "stealth_preference": 55,
        "ambush_preference": 55,
        "enemy_formation_disruption": 65,
        "prisoner_protection_no_capture": 50,
        "prisoner_rescue": 35,
        "objective_priority": 50,
        "reinforcement_preference": 50
      },
      "skill_preferences": {
        "tank": 15,
        "physical_fighter": 35,
        "ranged_fighter": 90,
        "physical": 25,
        "ranged": 95,
        "spell": 15,
        "support": 20,
        "offensive": 80,
        "defensive": 35,
        "control": 70,
        "healing": 5,
        "shielding": 10,
        "buff": 10
      },
      "party_leadership": {
        "raid_leadership": 50,
        "aggressiveness": 60,
        "caution": 65,
        "tactical_intelligence": 60,
        "recklessness": 25,
        "formation_adaptation": 65,
        "stealth_preference": 55,
        "ambush_preference": 55,
        "enemy_formation_disruption": 65,
        "prisoner_protection_no_capture": 50,
        "prisoner_rescue": 35,
        "objective_priority": 50,
        "reinforcement_preference": 50
      }
    }
  },
  "orc": {
    "id": "orc",
    "name": "Orc",
    "rank": "D",
    "role": "tank",
    "race": "oni",
    "species": "orc",
    "raceFamily": "oni",
    "raceSummonRequirement": "always",
    "creationRankRequirement": "D",
    "baseXP": 165,
    "bp": 20,
    "ap": 20,
    "hp": 105,
    "damage": 12,
    "size": 1.8,
    "icon": "👹",
    "elementalAffinity": "fire",
    "attackElement": "fire",
    "description": "A durable frontline fighter.",
    "baseStats": {
      "hp": 105,
      "damage": 12,
      "size": 1.8
    },
    "skills": [],
    "skillList": [],
    "playstyle": {
      "formation": {
        "frontline": 95,
        "midline": 50,
        "backline": 5,
        "flanker": 10,
        "backstab": 5
      },
      "movement": {
        "close_distance": 55,
        "maintain_distance": 40,
        "create_distance": 5,
        "split_from_stack": 5,
        "flank": 5,
        "backstab": 5,
        "pursue": 40,
        "disengage": 10,
        "return_to_formation": 85,
        "protect_position": 95
      },
      "action_preferences": {
        "attack": 60,
        "use_skill": 75,
        "use_spell": 10,
        "dodge": 15,
        "block": 95,
        "parry": 60,
        "counterattack": 70,
        "shove": 75,
        "charge": 35,
        "guard": 95,
        "intercept": 95,
        "retreat": 5,
        "recover": 55
      },
      "target_preferences": {
        "nearest_enemy": 55,
        "lowest_health": 15,
        "highest_threat": 85,
        "enemy_healer": 25,
        "enemy_mage": 30,
        "enemy_ranged": 20,
        "enemy_leader": 45,
        "enemy_support": 35,
        "isolated_enemy": 20,
        "attacking_ally": 90,
        "vulnerable_enemy": 20
      },
      "survival": {
        "risk_tolerance": 60,
        "self_preservation": 55,
        "ally_preservation": 95,
        "resource_conservation": 45,
        "critical_health_retreat": 30,
        "fight_to_death": 65,
        "protect_leader": 85,
        "protect_healer": 95
      },
      "teamwork": {
        "stay_with_stack": 90,
        "assist_ally": 80,
        "protect_allies": 100,
        "heal_ally": 10,
        "revive_ally": 10,
        "follow_leader": 80,
        "coordinate_attacks": 70,
        "surround_enemy": 25,
        "avoid_friendly_fire": 90
      },
      "tactical": {
        "stealth_preference": 5,
        "ambush_preference": 10,
        "enemy_formation_disruption": 75,
        "prisoner_protection_no_capture": 65,
        "prisoner_rescue": 60,
        "objective_priority": 50,
        "reinforcement_preference": 50
      },
      "skill_preferences": {
        "tank": 95,
        "physical_fighter": 55,
        "ranged_fighter": 5,
        "physical": 65,
        "ranged": 5,
        "spell": 10,
        "support": 65,
        "offensive": 45,
        "defensive": 95,
        "control": 85,
        "healing": 10,
        "shielding": 75,
        "buff": 35
      },
      "party_leadership": {
        "raid_leadership": 65,
        "aggressiveness": 50,
        "caution": 65,
        "tactical_intelligence": 55,
        "recklessness": 25,
        "formation_adaptation": 60,
        "stealth_preference": 5,
        "ambush_preference": 10,
        "enemy_formation_disruption": 75,
        "prisoner_protection_no_capture": 65,
        "prisoner_rescue": 60,
        "objective_priority": 50,
        "reinforcement_preference": 50
      }
    }
  },
  "dark_elf": {
    "id": "dark_elf",
    "name": "Dark Elf",
    "rank": "C",
    "role": "ranged",
    "race": "elf",
    "species": "dark_elf",
    "raceFamily": "elf",
    "raceSummonRequirement": "always",
    "creationRankRequirement": "C",
    "baseXP": 350,
    "bp": 50,
    "ap": 50,
    "hp": 78,
    "damage": 28,
    "size": 1,
    "icon": "🧝",
    "elementalAffinity": "dark",
    "attackElement": "dark",
    "description": "An elite ranged combatant.",
    "baseStats": {
      "hp": 78,
      "damage": 28,
      "size": 1
    },
    "skills": [],
    "skillList": [],
    "playstyle": {
      "formation": {
        "frontline": 10,
        "midline": 45,
        "backline": 90,
        "flanker": 35,
        "backstab": 25
      },
      "movement": {
        "close_distance": 10,
        "maintain_distance": 85,
        "create_distance": 80,
        "split_from_stack": 25,
        "flank": 35,
        "backstab": 25,
        "pursue": 35,
        "disengage": 75,
        "return_to_formation": 70,
        "protect_position": 80
      },
      "action_preferences": {
        "attack": 65,
        "use_skill": 75,
        "use_spell": 15,
        "dodge": 65,
        "block": 15,
        "parry": 10,
        "counterattack": 30,
        "shove": 5,
        "charge": 5,
        "guard": 20,
        "intercept": 10,
        "retreat": 55,
        "recover": 55
      },
      "target_preferences": {
        "nearest_enemy": 25,
        "lowest_health": 65,
        "highest_threat": 55,
        "enemy_healer": 70,
        "enemy_mage": 80,
        "enemy_ranged": 75,
        "enemy_leader": 55,
        "enemy_support": 65,
        "isolated_enemy": 70,
        "attacking_ally": 25,
        "vulnerable_enemy": 85
      },
      "survival": {
        "risk_tolerance": 35,
        "self_preservation": 75,
        "ally_preservation": 40,
        "resource_conservation": 55,
        "critical_health_retreat": 75,
        "fight_to_death": 10,
        "protect_leader": 25,
        "protect_healer": 30
      },
      "teamwork": {
        "stay_with_stack": 75,
        "assist_ally": 65,
        "protect_allies": 30,
        "heal_ally": 5,
        "revive_ally": 5,
        "follow_leader": 60,
        "coordinate_attacks": 75,
        "surround_enemy": 35,
        "avoid_friendly_fire": 85
      },
      "tactical": {
        "stealth_preference": 55,
        "ambush_preference": 55,
        "enemy_formation_disruption": 65,
        "prisoner_protection_no_capture": 50,
        "prisoner_rescue": 35,
        "objective_priority": 50,
        "reinforcement_preference": 50
      },
      "skill_preferences": {
        "tank": 15,
        "physical_fighter": 35,
        "ranged_fighter": 90,
        "physical": 25,
        "ranged": 95,
        "spell": 15,
        "support": 20,
        "offensive": 80,
        "defensive": 35,
        "control": 70,
        "healing": 5,
        "shielding": 10,
        "buff": 10
      },
      "party_leadership": {
        "raid_leadership": 50,
        "aggressiveness": 60,
        "caution": 65,
        "tactical_intelligence": 60,
        "recklessness": 25,
        "formation_adaptation": 65,
        "stealth_preference": 55,
        "ambush_preference": 55,
        "enemy_formation_disruption": 65,
        "prisoner_protection_no_capture": 50,
        "prisoner_rescue": 35,
        "objective_priority": 50,
        "reinforcement_preference": 50
      }
    }
  }
}
  });

  // Every default creature begins an explicit evolution chain.
  for (const unit of Object.values(window.GameMonsterCatalog.units)) {
    unit.evolution = 0;
    unit.evolvesFrom = null;
    unit.evolvesTo = null;
    unit.evolutionRootId = unit.id;
  }

  // Canonical base-character profiles live beside ordinary creature definitions.
  // These are catalogue records, not summonable dungeon units and do not evolve.
  const demonLordBaseStatRanks = Object.freeze({Body:"E",Magic:"E",Knowledge:"E",Creation:"E",Alchemy:"E"});
  const demonLordHumanStatEquivalencies = Object.freeze({Body:["Body","Power"],Magic:["Magic","Mana"],Knowledge:["Knowledge"]});

  const baseCharacterTemplates = {
    human: {
      id:"human", name:"Human", rank:"E", role:"melee", race:"human", species:"human",
      raceFamily:"human", baseXP:50, hp:65, damage:8, speed:25, range:1, size:1,
      maxStack:1, elementalAffinity:"earth", attackElement:"earth",
      description:"Canonical Human base profile used by human adventurers and their XP rewards.",
      baseStats:{hp:65,damage:8,speed:25,range:1,size:1},
      isBaseCharacterTemplate:true, summonable:false
    },
    demon_lord: {
      id:"demon_lord", name:"Demon Lord", rank:"E", role:"melee", race:"demon_lord",
      species:"demon_lord", raceFamily:"demon_lord", baseXP:3000, hp:100, damage:8,
      speed:10, range:1, size:1, maxStack:1, elementalAffinity:"dark", attackElement:"dark",
      baseResources:{hp:100,stamina:100,mana:100},
      baseStatRanks:{...demonLordBaseStatRanks},humanStatEquivalencies:demonLordHumanStatEquivalencies,
      baseStats:{hp:100,damage:8,speed:10,range:1,stamina:100,mana:100,size:1},
      isBaseCharacterTemplate:true, isDemonLord:true, summonable:false
    }
  };

  const demonLordRaceProfiles = [
    {race:"human",name:"Human Demon Lord",species:"human",size:1,speed:25,affinity:"earth",bonuses:{}},
    {race:"oni",name:"Oni Demon Lord",species:"orc",size:1.2,speed:22,affinity:"fire",bonuses:{Body:1}},
    {race:"demonic",name:"Demonic Demon Lord",species:"demon",size:1,speed:10,affinity:"dark",bonuses:{Magic:1}},
    {race:"elf",name:"Elf Demon Lord",species:"elf",size:1,speed:42,affinity:"air",bonuses:{Knowledge:1}},
    {race:"dwarf",name:"Dwarf Demon Lord",species:"dwarf",size:1.1,speed:18,affinity:"earth",bonuses:{Alchemy:1}},
    {race:"slime",name:"Slime Demon Lord",species:"slime",size:1,speed:10,affinity:"water",bonuses:{}},
    {race:"beast",name:"Beast Demon Lord",species:"wolf",size:1,speed:25,affinity:"earth",bonuses:{}},
    {race:"fairy",name:"Fairy Demon Lord",species:"fairy",size:.6,speed:52,affinity:"air",bonuses:{}},
    {race:"vampiric",name:"Vampiric Demon Lord",species:"vampire",size:1,speed:36,affinity:"dark",bonuses:{Body:"environmental",Magic:"environmental"}},
    {race:"dragon",name:"Dragon Demon Lord",species:"dragon",size:2,speed:35,affinity:"fire",bonuses:{Body:"environmental",Magic:"environmental"}},
    {race:"fallen_angel",name:"Fallen Angel Demon Lord",species:"fallen_angel",size:1,speed:32,affinity:"light",bonuses:{Magic:"environmental",Knowledge:"environmental"}}
  ];

  for (let index=0;index<demonLordRaceProfiles.length;index++) {
    const profile=demonLordRaceProfiles[index],id="demon_lord_"+profile.race;
    baseCharacterTemplates[id]={
      id,name:profile.name,rank:"E",role:"melee",race:profile.race,species:profile.species,
      raceFamily:"demon_lord",demonLordRace:profile.race,demonLordRaceOrder:index,
      demonLordStatBonuses:{...profile.bonuses},baseXP:3000,hp:100,damage:8,
      speed:profile.speed,range:1,size:profile.size,maxStack:1,
      elementalAffinity:profile.affinity,attackElement:profile.affinity,
      baseResources:{hp:100,stamina:100,mana:100},
      baseStatRanks:{...demonLordBaseStatRanks},humanStatEquivalencies:demonLordHumanStatEquivalencies,
      baseStats:{hp:100,damage:8,speed:profile.speed,range:1,stamina:100,mana:100,size:profile.size},
      isBaseCharacterTemplate:true,isDemonLord:true,isDemonLordRaceTemplate:true,
      summonable:false,
      description:"Canonical Demon Lord base profile for the "+profile.race.replace(/_/g," ")+" race."
    };
  }

  for (const [id,definition] of Object.entries(baseCharacterTemplates)) {
    if (window.GameMonsterCatalog.units[id]||window.GameMonsterCatalog.characterTemplates[id]) throw new Error("Duplicate base-character creature definition: "+id);
    window.GameMonsterCatalog.characterTemplates[id]={
      evolution:null,evolvesFrom:null,evolvesTo:null,evolutionRootId:null,
      ...definition
    };
  }

  const TRAP_DETECTION_RANK_BONUS=Object.freeze({F:0,E:5,D:12,C:20,B:30,A:40,S:55,"S+":58,SS:60,SSR:62});
  function calculateCreatureTrapDetection(definition={}){
    const rank=String(definition.rank||"E").toUpperCase();
    const role=String(definition.role||"").toLowerCase();
    const name=String(definition.name||definition.id||"").toLowerCase();
    const skillText=[...(definition.skills||[]),...(definition.skillList||[])]
      .map(skill=>typeof skill==="string"?skill:skill?.name||skill?.id||"").join(" ").toLowerCase();
    const identity=name+" "+skillText;
    let value=10;
    if(["rogue","assassin","thief","ninja","shadow","stalker","trapper","saboteur","scout","tracker","ranger","infiltrator","ambusher"].includes(role)||
      /rogue|assassin|thief|ninja|shadow|stalker|trapper|saboteur|scout|tracker|ranger|infiltrat|cutpurse|burglar|spy|sniper|sneak|stealth/.test(identity))value+=36;
    else if(["trickster","crafty","engineer","alchemist","tinkerer"].includes(role)||
      /craft|engineer|artific|alchem|tinker|mechan|demolition|locksmith|poison|schemer|trickster|survivalist|hunter/.test(identity))value+=26;
    else if(role==="ranged"||role==="support")value+=6;
    else if(role==="melee")value+=3;
    const playstyle=definition.playstyle||{};
    const tactical=playstyle.tactical||{},movement=playstyle.movement||{},formation=playstyle.formation||{},leadership=playstyle.party_leadership||{};
    const stealth=Math.max(Number(tactical.stealth_preference)||0,Number(leadership.stealth_preference)||0,Number(movement.backstab)||0,Number(formation.backstab)||0);
    const ambush=Math.max(Number(tactical.ambush_preference)||0,Number(leadership.ambush_preference)||0,Number(movement.flank)||0);
    value+=Math.round(Math.max(0,stealth+ambush-100)*0.18);
    if(/trap|snare|disarm|detect|perception|keen eye/.test(identity))value+=12;
    value+=TRAP_DETECTION_RANK_BONUS[rank]||0;
    return Math.max(10,Math.min(98,Math.round(value)));
  }
  function applyCreatureTrapDetection(definition){
    if(!definition||typeof definition!=="object")return 10;
    const value=calculateCreatureTrapDetection(definition);
    definition.trapDetection=value;
    definition.baseStats={...(definition.baseStats||{}),trapDetection:value};
    return value;
  }
  window.GameTrapDetectionStats=Object.freeze({
    rankBonus:TRAP_DETECTION_RANK_BONUS,
    calculate:calculateCreatureTrapDetection,
    apply:applyCreatureTrapDetection
  });
  for(const definition of Object.values(window.GameMonsterCatalog.units||{}))applyCreatureTrapDetection(definition);
  for(const definition of Object.values(window.GameMonsterCatalog.characterTemplates||{}))applyCreatureTrapDetection(definition);
})();
