/* Loads the compressed class catalogue before raid combat and starting-skill selection. */
(() => {
  "use strict";

  const CATALOGUE_URL = "data/class_catalogue.json.gz.b64";
  const REMOTE_ATTEMPTS = 3;
  const RETRY_DELAY_MS = 150;
  // Self-contained copy of the current compressed 185-class catalogue. This
  // keeps character creation usable when the static asset host is unavailable.
  const BUNDLED_CATALOGUE_GZIP_BASE64 = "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";

  async function fetchRemoteCatalogue() {
    let lastError = null;
    for (let attempt = 1; attempt <= REMOTE_ATTEMPTS; attempt++) {
      try {
        const response = await fetch(CATALOGUE_URL, { cache: "no-store" });
        if (!response.ok) {
          lastError = new Error("Class catalogue request failed: " + response.status);
          const retryable = response.status >= 500 || response.status === 408 || response.status === 429;
          if (!retryable) break;
        } else {
          const encoded = (await response.text()).trim();
          if (encoded) return encoded;
          lastError = new Error("Class catalogue response was empty.");
        }
      } catch (error) {
        lastError = error;
      }
      if (attempt < REMOTE_ATTEMPTS) {
        await new Promise(resolve => setTimeout(resolve, RETRY_DELAY_MS * attempt));
      }
    }
    throw lastError || new Error("Class catalogue request failed.");
  }

  async function decodeCatalogue(encoded) {
    const binary = atob(String(encoded || "").trim());
    const bytes = Uint8Array.from(binary, character => character.charCodeAt(0));
    if (typeof DecompressionStream !== "function") {
      throw new Error("This browser does not support gzip decompression.");
    }
    const stream = new Blob([bytes]).stream().pipeThrough(new DecompressionStream("gzip"));
    const catalogue = JSON.parse(await new Response(stream).text());
    if (!Array.isArray(catalogue.classes) || catalogue.classes.length !== 185) {
      throw new Error("The class catalogue is incomplete or has an unexpected class count.");
    }
    return catalogue;
  }

  window.GameClassCatalogLoaded = false;
  window.GameClassCatalogReady = (async () => {
    try {
      let catalogue;
      let source = "remote";
      let remoteError = null;
      try {
        catalogue = await decodeCatalogue(await fetchRemoteCatalogue());
      } catch (error) {
        remoteError = error;
        catalogue = await decodeCatalogue(BUNDLED_CATALOGUE_GZIP_BASE64);
        source = "bundled-fallback";
        window.GameClassCatalogFallbackReason = String(remoteError?.message || remoteError);
        console.warn("Class catalogue remote request failed; using bundled catalogue fallback.", remoteError);
      }

      window.GameClassCatalog = catalogue;
      window.GameSkillCatalogue = window.GameSkillSystem ? window.GameSkillSystem.build(catalogue) : null;
      window.GameClassCatalogSource = source;
      if (source === "remote") window.GameClassCatalogFallbackReason = null;
      window.GameClassCatalogLoaded = true;
      return catalogue;
    } catch (error) {
      window.GameClassCatalogLoaded = false;
      console.error("Class playstyle catalogue could not be loaded.", error);
      throw error;
    }
  })();
})();
