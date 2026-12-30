(function (root, factory) {
  const api = factory();
  if (typeof module === "object" && module.exports) module.exports = api;
  if (root) root.GameNamedStoryCharacterRoster = api;
})(typeof window !== "undefined" ? window : globalThis, function () {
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

  function createRaidSnapshots(registry, level) {
    const chosenLevel = Math.max(1, Math.floor(Number(level) || 1));
    return getStoryCharacterRoster(registry).map(character => {
      const copy = JSON.parse(JSON.stringify(character));
      const hp = Number(character.maxHp) || Number(character.hp) || 65;
      return {
        ...copy,
        status: "active",
        level: chosenLevel,
        characterLevel: chosenLevel,
        hp,
        maxHp: hp,
        position: undefined,
        partyId: character.partyId || "named-character-test-raid",
        isAdventurer: true
      };
    });
  }

  return Object.freeze({ getStoryCharacterRoster, createRaidSnapshots });
});
