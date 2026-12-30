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
      const hp = Number(character.maxHp) || Number(character.hp) || 65;
      return {
        ...copy,
        status: "active",
        level: characterLevel,
        characterLevel,
        hp,
        maxHp: hp,
        position: undefined,
        partyId: character.partyId || "named-character-test-raid",
        isAdventurer: true
      };
    });
  }

  return Object.freeze({ getStoryCharacterRoster, applyTestLevel, createRaidSnapshots });
});
