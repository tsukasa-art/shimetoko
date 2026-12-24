// Run with Node and Playwright available on the module search path.
const { chromium, webkit } = require("playwright");
const assert = require("node:assert/strict");
const { pathToFileURL } = require("node:url");
const path = require("node:path");
const url = pathToFileURL(path.join(__dirname, "index.html")).href;
async function verify(engine) {
  const browser = await engine.launch();
  try {
    const page = await browser.newPage({
      viewport: { width: 393, height: 852 },
      isMobile: true,
      hasTouch: true,
    });
    page.setDefaultTimeout(3500);
    const reset = async () => {
      await page.goto(url);
      await page.evaluate(() => document.fonts.ready);
    };
    const tap = (s) => page.tap(s);
    const check = async (s, v) => assert.equal(await page.textContent(s), v, s);
    const total = (v) => check("#mobileTotal", v);
    const combine = async () => {
      await tap("#open");
      await tap("#all");
      await check("#total", "¥10,400");
    };
    const add = (i) => '#menu button[data-id="' + i + '"]:not(.minus)';
    const plus = (i) => add(i) + " .mark";
    const minus = (i) => '.minus[data-id="' + i + '"]';
    const box = (s) => page.locator(s).boundingBox();
    const visibleIn = async (s, container) => {
      const item = await box(s),
        pane = await box(container);
      assert(
        item.y >= pane.y - 1 &&
          item.y + item.height <= pane.y + pane.height + 1,
        s + " outside " + container,
      );
    };
    for (const legacy of ["colors.html", "compare.html"]) {
      await page.goto(new URL(legacy, url).href);
      await page.waitForURL(url);
    }
    for (const link of ["?trial&palette=berry", "#bold", "?square", ""]) {
      await page.goto(url + link);
      assert.equal(await page.locator("header button").count(), 1);
      assert(await page.isVisible("#scale"));
      assert.equal(
        await page
          .locator("#open")
          .evaluate((el) => getComputedStyle(el).backgroundColor),
        "rgb(0, 102, 94)",
      );
    }
    await page.evaluate(() => document.fonts.ready);
    await tap("nav button:last-child");
    const position = await box(plus(12));
    await tap(plus(12));
    await total("¥10,400");
    assert.deepEqual(await box(plus(12)), position);
    await tap(plus(12));
    await total("¥11,400");
    await tap("#open");
    await tap('[data-yen="exact"]');
    assert(await page.isEnabled("#confirm"));
    await tap("#confirm");
    await tap("#next");
    await total("¥1,000");
    await reset();
    await page.setViewportSize({ width: 320, height: 568 });
    await tap("#scale");
    assert(
      await page
        .locator("header")
        .evaluate((el) => el.scrollWidth <= el.clientWidth),
    );
    await tap("#preview");
    await check("#due", "¥9,400");
    assert.equal(await page.locator("#detail button").count(), 0);
    assert(
      await page
        .locator("#guest")
        .evaluate((el) => el.scrollWidth <= el.clientWidth),
    );
    await tap("#back");
    const firstRow = await box("#chosen .picked:first-child");
    assert(firstRow.y + firstRow.height <= (await box("footer")).y + 1);
    const clear = await box("#clear-selection");
    const undo = await box("#undo");
    assert(Math.abs(clear.y - undo.y) < 3);
    assert(undo.y + undo.height <= (await box("footer")).y);
    await tap("#clear-selection");
    await total("¥0");
    assert(await page.isDisabled("#clear-selection"));
    await tap("#undo");
    await total("¥9,400");
    await tap("#scale");
    await page.setViewportSize({ width: 393, height: 852 });
    await combine();
    await tap("#close");
    await tap('[data-person="2"]');
    await tap("#clear-selection");
    await total("¥9,400");
    await check("#count", "お客様 1");
    await tap("#undo");
    await total("¥10,400");
    await check("#count", "2名まとめて");
    for (const route of ["bill", "summary", "tab"]) {
      await reset();
      await combine();
      await tap('[data-yen="exact"]');
      if (route === "bill") await tap('[data-edit="2"]');
      else {
        await tap("#close");
        await tap(
          route === "summary" ? '[data-target="2"]' : '[data-person="2"]',
        );
      }
      const editing = page.locator('[data-target="2"]');
      assert(await editing.isDisabled());
      assert.match(await editing.innerText(), /編集中/);
      assert(await page.locator('[data-target="1"]').isEnabled());
      await tap(add(12));
      await total("¥11,400");
      await tap("#open");
      await check("#total", "¥11,400");
      assert.equal(await page.inputValue("#cash"), "");
      await tap("#one");
      await check("#total", "¥2,000");
      await tap("#show");
      assert(!(await page.innerText("#detail")).includes("カット"));
      await tap("#back");
      await tap('[data-yen="exact"]');
      await tap("#confirm");
      await tap("#next");
      await total("¥9,400");
    }
    await reset();
    await combine();
    await tap('[data-edit="2"]');
    await tap(minus(12));
    await total("¥9,400");
    await check("#count", "お客様 1");
    await tap("#undo");
    await total("¥10,400");
    await reset();
    await tap("nav button:last-child");
    const before = await box(plus(12));
    const touch = () =>
      page.touchscreen.tap(
        before.x + before.width / 2,
        before.y + before.height / 2,
      );
    await touch();
    await total("¥10,400");
    await touch();
    await total("¥11,400");
    await check(add(12) + " .units", "2");
    await tap("#undo");
    await total("¥10,400");
    await tap(minus(12));
    await total("¥9,400");
    for (let i = 12; i < 18; i++) await tap(add(i));
    await total("¥34,300");
    await visibleIn('[data-reduce="17"]', "#chosen");
    const summary = await box("#selection");
    assert(summary.y + summary.height <= (await box("footer")).y + 1);
    const checkout = await box("#open");
    assert(checkout.y + checkout.height <= page.viewportSize().height);
    await tap("#preview");
    await check("#due", "¥34,300");
    await tap("#back");
    await reset();
    await tap("nav button:nth-child(4)");
    await tap('[data-reduce="6"]');
    await total("¥4,800");
    await tap("#undo");
    await total("¥9,400");
    const tops = [];
    for (const height of [731, 730, 670, 568]) {
      await page.setViewportSize({ width: 393, height });
      tops.push((await box("#selection")).y);
      await visibleIn("#open", "footer");
    }
    assert(Math.abs(tops[0] - tops[1]) <= 2, JSON.stringify(tops));
    await tap("#open");
    await tap('[data-yen="10000"]');
    await check("#value", "¥600");
    await page.setViewportSize({ width: 1512, height: 852 });
    await reset();
    await tap('[data-person="2"]');
    await tap("nav button:last-child");
    for (const id of [12, 13, 13, 13, 17, 17]) await tap(add(id));
    await check("#total", "¥15,700");
    const bill = await page.innerText("#bill");
    await tap('[data-yen="exact"]');
    await tap("#clear-bill");
    await check("#total", "¥0");
    assert.equal(await page.inputValue("#cash"), "");
    assert(await page.isDisabled("#confirm"));
    assert(await page.isDisabled("#clear-bill"));
    assert(await page.isVisible('[data-person="2"][aria-pressed="true"]'));
    await tap('[data-person="1"]');
    await check("#total", "¥9,400");
    await tap("#undo");
    await check("#total", "¥15,700");
    assert.equal(await page.innerText("#bill"), bill);
    await tap("#show");
    assert(!(await page.innerText("#detail")).includes("クリア"));
    await tap("#back");
    console.log(engine.name(), "OK", tops);
  } finally {
    await browser.close();
  }
}
(async () => {
  for (const engine of [chromium, webkit]) await verify(engine);
})().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
