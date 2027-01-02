(function (root, factory) {
  const api = factory(root);
  if (typeof module === "object" && module.exports) module.exports = api;
  if (root) root.GameNamedStoryCharacterRoster = api;
})(typeof window !== "undefined" ? window : globalThis, function (root) {
  "use strict";

  function getStoryCharacterRoster(registry) {
    if (!registry || !registry.storyCharacters || typeof registry.storyCharacters !== "object" ||
        Array.isArray(registry.storyCharacters)) return [];

    const roster = [];
    const seenIds = new Set();
    for (const [storyCharacterKey, mappedId] of Object.entries(registry.storyCharacters)) {
      if (!storyCharacterKey || mappedId === null || mappedId === undefined) continue;
      const id = String(mappedId).trim();
      if (!id || seenIds.has(id)) continue;

      const candidates = [
        registry.adventurers && registry.adventurers[id],
        registry.governmentHeads && registry.governmentHeads[id]
      ];
      const character = candidates.find(candidate =>
        candidate &&
        String(candidate.id || "") === id &&
        String(candidate.storyCharacterKey || "") === storyCharacterKey
      );
      if (!character) continue;

      seenIds.add(id);
      roster.push(character);
    }
    return roster;
  }

  const ACTIVE_COMBAT_PROGRESSION_FIELDS = Object.freeze([
    "level", "characterLevel", "rank", "overallRank", "classRank",
    "classId", "className", "classCategory", "classProgression",
    "skills", "unlockedSkills", "unlockedSkillIds", "activeSkills", "passiveSkills",
    "startingSkill", "unlockedActiveSkillIds", "unlockedPassiveSkillIds", "unlockedUltimateSkillIds",
    "behaviors", "veterancyRecord", "veterancyRank", "veterancyLevel", "veterancyStars", "veterancyTitle", "veterancyBadge",
    "veterancyXP", "veterancySP", "statRanks", "statInvestment", "statProgress",
    "hp", "maxHp", "baseMaxHp"
  ]);

  function syncActiveCombatProgression(registry, combat) {
    if (!registry || typeof registry !== "object" || !combat || combat.active !== true ||
        !Array.isArray(combat.enemies)) return { updated: 0 };

    const sourceById = new Map();
    for (const records of [registry.adventurers, registry.governmentHeads]) {
      for (const [recordId, character] of Object.entries(records || {})) {
        if (!character || typeof character !== "object") continue;
        const id = String(character.id || "").trim();
        if (!id || id !== String(recordId || "").trim() ||
            !(character.isNamedAdventurer === true || !!character.storyCharacterKey)) continue;
        sourceById.set(id, character);
      }
    }

    let updated = 0;
    for (const combatant of combat.enemies) {
      if (!combatant || typeof combatant !== "object") continue;
      const id = String(combatant.id || "").trim();
      const character = sourceById.get(id);
      if (!id || !character || String(character.id || "").trim() !== id) continue;

      for (const field of ACTIVE_COMBAT_PROGRESSION_FIELDS) {
        if (!Object.prototype.hasOwnProperty.call(character, field) || character[field] === undefined) continue;
        combatant[field] = JSON.parse(JSON.stringify(character[field]));
      }
      root.GameEngine?.refreshHumanDerivedHp?.(combatant);
      updated += 1;
    }
    return { updated };
  }

  function applyTestLevel(character, level, options = {}) {
    if (!character || typeof character !== "object") throw new Error("A named character is required.");
    const chosenLevel = Math.max(1, Math.min(100, Math.floor(Number(level) || 1)));
    const catalogue = options.catalogue || root.GameSkillCatalogue;
    const skillSystem = options.skillSystem || root.GameSkillSystem;
    const progression = character.classProgression && typeof character.classProgression === "object"
      ? character.classProgression : null;
    const classId = String(progression?.currentClassId || character.classId || "");
    const initialClass = catalogue?.classes?.[classId] || null;
    const isPersistentAdventurer = character.isAdventurer === true || character.isNamedAdventurer === true;
    const canAdvance = !!initialClass && typeof skillSystem?.advance === "function";
    const missingClassRank = String(character.classRank || "F").toUpperCase();
    const limitedCatalogueGovernmentHead = character.governmentHead === true && missingClassRank === "S";
    if (isPersistentAdventurer && !canAdvance && missingClassRank !== "F" && !limitedCatalogueGovernmentHead) {
      throw new Error("Named Adventurer " + String(character.name || character.id || "") +
        " cannot be set to a test level because its current class is missing from the loaded skill catalogue.");
    }
    character.level = chosenLevel;
    character.characterLevel = chosenLevel;
    if (canAdvance) {
      skillSystem.advance(character, chosenLevel, catalogue, initialClass);
    } else if (progression) {
      progression.characterLevel = chosenLevel;
      const specialized = Array.isArray(progression.previousClasses) && progression.previousClasses.length > 0;
      progression.currentClassLevel = specialized
        ? Math.max(1, chosenLevel - 50)
        : Math.min(50, chosenLevel);
    }
    root.GameEngine?.refreshHumanDerivedHp?.(character);
    return character;
  }
  function createRaidSnapshots(registry, level, options = {}) {
    const hasLevelOverride = level !== null && level !== undefined;
    const chosenLevel = hasLevelOverride
      ? Math.max(1, Math.min(100, Math.floor(Number(level) || 1)))
      : null;
    return getStoryCharacterRoster(registry).map(character => {
      const copy = JSON.parse(JSON.stringify(character));
      const characterLevel = chosenLevel ?? Math.max(1, Math.min(100,
        Math.floor(Number(character.level ?? character.characterLevel) || 1)));
      applyTestLevel(copy, characterLevel, options);
      const maxHp = Math.max(1, Number(copy.maxHp) || Number(copy.baseMaxHp) || 45);
      const hp = Number.isFinite(Number(copy.hp)) ? Math.min(maxHp, Math.max(0, Number(copy.hp))) : maxHp;
      return {
        ...copy,
        status: "active",
        level: characterLevel,
        characterLevel,
        hp,
        maxHp,
        position: undefined,
        partyId: character.partyId || "named-character-test-raid",
        isAdventurer: true
      };
    });
  }

  return Object.freeze({ getStoryCharacterRoster, applyTestLevel, createRaidSnapshots, syncActiveCombatProgression });
});
