# Central Item Catalogue

The game's central item source is `items.js`. `dev.html` loads it before `engine.js`. Gear, materials, consumables, crafting recipes, and named exclusives are stored here rather than being independently redefined in UI code.

## Current catalogue contents

- 34 crafting materials across ranks F–S.
- 646 standard weapon records across 34 material families, covering all 19 catalogue weapon types.
- 102 standard armor pieces: Helmet, Cuirass, and Greaves for every material.
- 34 complete standard armor-set records, each linked to its three armor-piece IDs.
- 14 named exclusive weapons and armor sets.
- Existing game consumables, crafting definitions, traps, currency, and basic materials.
- Food-category consumables include Beer and the Ration Pack; all Food-category Vault items can satisfy prisoner meals.

Staff records use `kind: "staff"` and `staffEffectRating`; the spell itself retains its separate weapon rating. Wand records remain weapon records. Armor set records use `kind: "armor-set"`; their `pieces` array points to the individual slot records.

## Read and filter items

```js
// One item by stable ID.
const item = GameEngine.getCatalogItem("c-blacksteel-long-sword");

// All C-rank weapons and staffs.
const cRankWeapons = GameEngine.listCatalogItems({ rank: "C" })
  .filter(item => item.kind === "weapon" || item.kind === "staff");

// All armor pieces for a material.
const voidsteelArmor = GameEngine.listCatalogItems({
  kind: "armor",
  material: "Voidsteel"
});

// Complete armor set record.
const voidsteelSet = GameEngine.getCatalogItem("c-voidsteel-armor-set");
```

The complete registry is also exposed as `GameEngine.catalogs.items`.

## Register an item at runtime

```js
GameEngine.registerCatalogItem({
  id: "example-celenegil-spear",
  name: "Celenegil Spear",
  kind: "weapon",
  rank: "C",
  material: "Celenegil",
  weaponType: "Spear",
  rating: 7500,
  apCost: 135
});
```

Use `GameEngine.createCatalogItem(id)` to create an item instance. For convenience, `GameEngine.equipGear(unit, slot, "stable-item-id")` can equip an item directly by catalogue ID. Runtime registrations are saved in the current browser's local storage and remain available in that browser after refresh. This is a local runtime overlay; it does not write to GitHub or synchronize automatically to other players.

## Make an item permanent

Add the definition to the `items` object in `items.js` with a unique stable `id`, then commit and publish the change. Permanent definitions in this file are the shared source of truth.

## Supported item fields

- All items: `id`, `name`, `kind`; optional `rank`, `material`, `description`, `apCost`.
- Weapon: positive `rating`; optional `weaponType`.
- Staff: positive `staffEffectRating`; staff modifiers are not a replacement for a spell's weapon rating.
- Armor piece: `slot` must be `Helmet`, `Cuirass`, or `Greaves`; positive `physicalRating` and `magicRating`; optional `durability`.
- Armor set: positive `physicalRating` and `magicRating`; `pieces` lists its component armor IDs.
- Other supported kinds: `consumable`, `material`, `quest`, `misc`, `trap`, and `currency`.

## Rank data

Rank multipliers and the material roster are exported on `GameItemCatalog`. Equipment AP prices and ratings are catalogue data; balancing can be revised by editing the records without changing the catalogue API.


## Currency recipes and equipment durability

Currency catalogue entries are generated from the `recipes` table in `items.js`; recipe denomination, output amount, description, and AP cost have one source of truth:

| Recipe | Output | AP cost |
|---|---:|---:|
| `gold_bundle` | 1 Gold | 350 |
| `silver_bundle` | 100 Silver | 350 |
| `copper_bundle` | 100,000 Copper | 350 |
| `gold_bundle_200` | 200 Gold | 70,000 |
| `silver_bundle_20000` | 20,000 Silver | 70,000 |
| `copper_bundle_20000000` | 20,000,000 Copper | 70,000 |

New weapon and staff instances use rank-based maximum durability: F 1,000; E 1,150; D 1,350; C 1,650; B 2,000; A 2,500; S 3,250. Weapon/staff use consumes one point per used item per action; block/parry consumes 15 points from each defensive item actually used. A broken weapon/staff contributes zero rating/effect.

Equipment acquisition may add a one-time condition roll (Broken 40%, Heavily damaged 30%, Damaged 25%, Worn 5%). Existing instances retain condition and durability when transferred or loaded. Alchemy rank gates equipment crafting; Creation remains the creature-summoning rank.
