const { chromium } = require("playwright");
const assert = require("node:assert/strict");

(async () => {
  const browser = await chromium.launch({ headless: true });
  const page = await browser.newPage({ viewport: { width: 1440, height: 1000 } });
  const failures = [];
  page.on("pageerror", error => failures.push("PAGE ERROR: " + error.message));
  page.on("console", message => {
    if (message.type() === "error") failures.push("CONSOLE ERROR: " + message.text());
  });
  try {
    await page.goto("http://127.0.0.1:4173/index.html", { waitUntil: "domcontentloaded" });
    await page.waitForFunction(() => {
      const b = document.querySelector("#chooseChaos");
      return b && !b.disabled;
    }, null, { timeout: 120000 });
    await page.locator("#newGame").click();
    await page.locator("#chooseChaos").click();
    await page.locator("#worldMap").waitFor({ state: "visible" });

    // Find a land tile using the same public canvas interaction a player uses.
    const canvas = await page.locator("#worldMap").boundingBox();
    assert.ok(canvas, "setup map canvas is not visible");
    let selected = false;
    for (let row = 1; row < 24 && !selected; row++) {
      for (let col = 1; col < 36 && !selected; col++) {
        const x = canvas.x + canvas.width * col / 36;
        const y = canvas.y + canvas.height * row / 24;
        await page.mouse.click(x, y);
        selected = await page.locator("#startHere").isEnabled();
      }
    }
    assert.ok(selected, "could not select any land territory on the setup map");
    await page.locator("#startHere").click();
    await page.locator("#game").waitFor({ state: "visible" });

    const dungeon = page.frameLocator("#dungeonFrame");
    await page.locator('[data-main-view="dungeon"]').click();
    await dungeon.locator("#tabs").waitFor({ state: "visible", timeout: 30000 });
    await dungeon.locator("#pageContent").waitFor({ state: "visible" });
    const dungeonText = await dungeon.locator("#pageContent").innerText();
    assert.ok(dungeonText.trim().length > 0, "dungeon loaded but its content is blank");

    await page.locator('[data-main-view="world"]').click();
    const before = await page.locator("#turn").innerText();
    await page.locator("#endTurn").click();
    await page.waitForFunction(previous => {
      const el = document.querySelector("#turn");
      return el && el.textContent !== previous;
    }, before, { timeout: 30000 });
    const after = await page.locator("#turn").innerText();
    assert.notEqual(after, before, "End Turn did not advance the world turn");

    await page.locator('[data-main-view="dungeon"]').click();
    await dungeon.locator("#tabs").waitFor({ state: "visible", timeout: 15000 });
    assert.deepEqual(failures, [], "browser reported JavaScript errors");
    process.stdout.write("PASS: game starts, dungeon opens, dungeon renders, and End Turn advances (" + before + " -> " + after + ").\n");
  } finally {
    await browser.close();
  }
})().catch(error => {
  console.error(error);
  process.exit(1);
});
