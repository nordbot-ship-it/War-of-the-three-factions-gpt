# Central Item Catalogue

The game's item definitions live in `items.js`. Load order matters: `dev.html` loads `items.js` before `engine.js`.

## Read items

```js
// Find one item definition by stable ID.
const item = GameEngine.getCatalogItem("minor-recovery-potion");

// List/filter definitions.
const weapons = GameEngine.listCatalogItems({ kind: "weapon", rank: "C" });

// The complete registry is also exposed through:
const catalogue = GameEngine.catalogs.items;
```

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

Runtime registrations are stored in the current browser's local storage and are available to that browser after refresh. They do not write to GitHub or synchronize to other players.

## Make an item permanent

Add the definition to the `items` object in `items.js`, using a unique stable `id`, then commit and publish the change. Permanent definitions in this file are the shared source of truth. Do not duplicate item definitions in UI code or individual game systems.

## Supported item fields

- All items: `id`, `name`, `kind`; optional `rank`, `material`, `description`, `apCost`.
- Weapon/staff: positive `rating`; optional `weaponType`.
- Armor: `slot` must be `Helmet`, `Cuirass`, or `Greaves`; positive `physicalRating` and `magicRating`; optional `durability`.
- Other supported kinds: `consumable`, `material`, `quest`, `misc`, `trap`, and `currency`.

The existing crafting recipes have also been moved into `items.js`; the engine now reads them from there.
