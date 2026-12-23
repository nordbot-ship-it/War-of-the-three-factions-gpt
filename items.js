/* Central item source for World of Three Factions.
   Permanent catalogue additions belong in this file.
   Runtime registrations are browser-local overlays until committed here. */
(() => {
  "use strict";
  const clone = value => JSON.parse(JSON.stringify(value));
  const RANKS = Object.freeze(["F","E","D","C","B","A","S"]);
  const RANK_MULTIPLIERS = Object.freeze({F:1,E:1.15,D:1.35,C:1.65,B:2,A:2.5,S:3.25});
  const WEAPON_TYPES = Object.freeze([
    "Dagger","Short Sword","Long Sword","Great Sword","Spear","Javelin",
    "Short Bow","Recurve Bow","Great Bow","Halberd","Katana","Axe",
    "Great Axe","Mace","War Hammer","Wand","Staff","Pistol","Rifle"
  ]);
  const ARMOR_SLOTS = Object.freeze(["Helmet","Cuirass","Greaves"]);

  // Existing crafting definitions moved here so the engine has one item source.
  const recipes = {
    minor_potion:{name:"Minor Recovery Potion",ap:12,materials:{herb:2,essence:1},kind:"consumable",description:"A basic restorative item."},
    bandage:{name:"Bandage",ap:8,materials:{herb:2},kind:"consumable",description:"Treats all wounds, halving their penalties without removing them and clearing status effects."},
    stamina_potion:{name:"Stamina Potion",ap:14,materials:{herb:3,essence:1},kind:"consumable",description:"Restores 50% of maximum stamina. Limited to three per character between rests."},
    mana_potion:{name:"Mana Potion",ap:14,materials:{herb:2,essence:2},kind:"consumable",description:"Restores 50% of maximum mana. Limited to three per character between rests."},
    iron_blade:{name:"Iron Blade",ap:20,materials:{iron:3},kind:"weapon",rank:"E"},
    leather_armor:{name:"Leather Armor",ap:18,materials:{hide:3},kind:"armor",rank:"E"},
    basic_trap:{name:"Basic Snare",ap:15,materials:{wood:2,essence:1},kind:"trap",rank:"F"},
    gold_bundle:{name:"Gold Bundle",ap:25,materials:{essence:2},kind:"currency",amount:100}
  };

  // Gear definitions are keyed by stable IDs. Add permanent equipment records here.
  const items = {
    "minor-recovery-potion":{id:"minor-recovery-potion",name:"Minor Recovery Potion",kind:"consumable",recipeId:"minor_potion",description:"A basic restorative item."},
    "bandage":{id:"bandage",name:"Bandage",kind:"consumable",recipeId:"bandage",description:"Treats wounds and clears status effects according to the existing bandage rules."},
    "stamina-potion":{id:"stamina-potion",name:"Stamina Potion",kind:"consumable",recipeId:"stamina_potion",description:"Restores 50% of maximum stamina."},
    "mana-potion":{id:"mana-potion",name:"Mana Potion",kind:"consumable",recipeId:"mana_potion",description:"Restores 50% of maximum mana."},
    "iron-blade":{id:"iron-blade",name:"Iron Blade",kind:"weapon",rank:"E",recipeId:"iron_blade"},
    "leather-armor":{id:"leather-armor",name:"Leather Armor",kind:"armor",rank:"E",recipeId:"leather_armor",slot:"Cuirass",physicalRating:100,magicRating:50},
    "basic-snare":{id:"basic-snare",name:"Basic Snare",kind:"trap",rank:"F",recipeId:"basic_trap"},
    "gold-bundle":{id:"gold-bundle",name:"Gold Bundle",kind:"currency",recipeId:"gold_bundle",amount:100},
    "material-herb":{id:"material-herb",name:"Herb",kind:"material"},
    "material-essence":{id:"material-essence",name:"Essence",kind:"material"},
    "material-iron":{id:"material-iron",name:"Iron",kind:"material"},
    "material-hide":{id:"material-hide",name:"Hide",kind:"material"},
    "material-wood":{id:"material-wood",name:"Wood",kind:"material"}
  };
  const runtimeItems = Object.create(null);
  try {
    const saved = JSON.parse(localStorage.getItem("wotf.runtimeItems.v1") || "{}");
    if (saved && typeof saved === "object" && !Array.isArray(saved)) {
      for (const [id, item] of Object.entries(saved)) {
        if (item && item.id === id && typeof item.name === "string") runtimeItems[id] = item;
      }
    }
  } catch (_) {}

  function validate(item) {
    if (!item || typeof item !== "object" || Array.isArray(item)) throw new Error("Item definition must be an object.");
    if (!/^[a-z0-9][a-z0-9._-]{1,95}$/i.test(String(item.id || ""))) throw new Error("Item needs a stable id (2–96 letters, numbers, dots, underscores, or hyphens).");
    if (!String(item.name || "").trim()) throw new Error("Item needs a name.");
    if (!["weapon","staff","armor","consumable","material","quest","misc","trap","currency"].includes(item.kind)) throw new Error("Item kind is not supported.");
    if (item.rank != null && !RANKS.includes(String(item.rank).toUpperCase())) throw new Error("Item rank must be F–S.");
    if (["weapon","staff"].includes(item.kind) && (!(Number(item.rating) > 0) || !Number.isFinite(Number(item.rating)))) throw new Error("Weapons and staffs need a positive rating.");
    if (item.kind === "armor") {
      if (!ARMOR_SLOTS.includes(item.slot)) throw new Error("Armor needs a Helmet, Cuirass, or Greaves slot.");
      if (!(Number(item.physicalRating) > 0) || !(Number(item.magicRating) > 0)) throw new Error("Armor needs positive physical and magic ratings.");
    }
    return clone(item);
  }
  function get(id) {
    const item = runtimeItems[id] || items[id];
    return item ? clone(item) : null;
  }
  function list(filters = {}) {
    const all = {...items,...runtimeItems};
    return Object.values(all).filter(item =>
      (!filters.kind || item.kind === filters.kind) &&
      (!filters.rank || item.rank === String(filters.rank).toUpperCase()) &&
      (!filters.material || item.material === filters.material) &&
      (!filters.slot || item.slot === filters.slot)
    ).map(clone);
  }
  function register(item, options = {}) {
    const clean = validate(item);
    if ((items[clean.id] || runtimeItems[clean.id]) && options.replace !== true) throw new Error("An item with this id already exists: " + clean.id);
    runtimeItems[clean.id] = clean;
    try { localStorage.setItem("wotf.runtimeItems.v1", JSON.stringify(runtimeItems)); }
    catch (_) { /* The current session still has the registered item. */ }
    return clone(clean);
  }
  function createInstance(id) {
    const definition = get(id);
    if (!definition) throw new Error("Unknown catalogue item: " + id);
    const instance = clone(definition);
    instance.instanceId = "item-" + Math.random().toString(36).slice(2,10) + "-" + Date.now().toString(36);
    if (instance.kind === "armor") {
      const durability = Number(instance.durability) || Math.round((instance.physicalRating + instance.magicRating * .5) * (RANK_MULTIPLIERS[instance.rank] || 1) * 2);
      instance.maxDurability = durability;
      instance.durability = durability;
    }
    return instance;
  }
  window.GameItemCatalog = Object.freeze({
    schemaVersion:1,
    catalogueVersion:"2026-12-22",
    rankMaterials:Object.freeze({
      F:["Bronze","Obsidian","Monster Bone","Chitin","Petrified Wood"],
      E:["Carmot","Prometheum","Aredrite","Rubracium"],
      D:["Iron","Cold Iron","Blood Iron","Meteoric Iron"],
      C:["Blacksteel","Voidsteel","Haderoth","Celenegil","Sanguinite"],
      B:["Enchanted Silver","Astral Silver","Electrum","Quicksilver","Moon Silver"],
      A:["Orichalcum","Adamantine","Star Metal","Scarletite","Soulstone"],
      S:["Mithril","Arcanum","Tartarite","Abyssal Mithril","Einherjarium","Dragon Scales"]
    }),
    ranks:RANKS,
    rankMultipliers:RANK_MULTIPLIERS,
    weaponTypes:WEAPON_TYPES,
    armorSlots:ARMOR_SLOTS,
    recipes:Object.freeze(recipes),
    get, list, register, createInstance
  });
})();
