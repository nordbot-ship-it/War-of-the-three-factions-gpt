/* Loads the compressed class catalogue before raid combat begins. */
(() => {
  "use strict";
  window.GameClassCatalogReady = (async () => {
    try {
      const response = await fetch("data/class_catalogue.json.gz.b64", { cache: "no-store" });
      if (!response.ok) throw new Error("Class catalogue request failed: " + response.status);
      const encoded = (await response.text()).trim();
      const binary = atob(encoded);
      const bytes = Uint8Array.from(binary, character => character.charCodeAt(0));
      if (typeof DecompressionStream !== "function") throw new Error("This browser does not support gzip decompression.");
      const stream = new Blob([bytes]).stream().pipeThrough(new DecompressionStream("gzip"));
      const catalogue = JSON.parse(await new Response(stream).text());
      if (!Array.isArray(catalogue.classes) || catalogue.classes.length !== 185) {
        throw new Error("The class catalogue is incomplete or has an unexpected class count.");
      }
      window.GameClassCatalog = catalogue;
      window.GameSkillCatalogue = window.GameSkillSystem ? window.GameSkillSystem.build(catalogue) : null;
      window.GameClassCatalogLoaded = true;
      return catalogue;
    } catch (error) {
      window.GameClassCatalogLoaded = false;
      console.error("Class playstyle catalogue could not be loaded.", error);
      throw error;
    }
  })();
})();
