const { chromium, webkit } = require("playwright");
const assert = require("node:assert/strict");
async function test(engine) {
  const browser = await engine.launch();
  try {
    const page = await browser.newPage({
      viewport: { width: 382, height: 580 },
      isMobile: true,
      hasTouch: true,
    });
    page.setDefaultTimeout(5000);
    const errors = [];
    page.on("pageerror", (e) => errors.push(e.message));
    const wasm = [];
    page.on("response", (r) => {
      if (r.status() >= 400) errors.push(r.url());
      // Viteの開発用URLモジュールはJS。読取バイナリの応答だけを数える。
      if (r.headers()["content-type"]?.startsWith("application/wasm")) {
        wasm.push(r.url());
      }
    });
    const tap = (s) => page.tap(s);
    await page.goto(process.env.SALON_WEB_URL);
    await page.locator("#open").waitFor();
    assert.equal(wasm.length, 0);
    await tap("#scale");
    const headerHeight = async () =>
      (await page.locator("header").boundingBox()).height;
    const height = await headerHeight();
    await tap("nav button:last-child");
    const manifestURL = await page.locator('link[rel="manifest"]').evaluate(el => el.href);
    const manifest = await page.request.get(manifestURL);
    assert.equal(manifest.status(), 200);
    const config = await manifest.json();
    assert.equal(config.display, "standalone");
    assert.equal(config.name, "しめとこ。");
    assert.equal(config.short_name, config.name);
    assert((await page.title()).startsWith(config.name));
    assert.equal(await page.locator('meta[name="apple-mobile-web-app-title"]').getAttribute("content"), config.name);
    assert.equal(await page.getByRole("heading", { name: config.name, exact: true }).count(), 1);
    for (const location of ["header", "#guest"]) {
      const logo = page.locator(location).getByAltText(config.name, { exact: true });
      await logo.evaluate(img => img.decode());
    }
    const apple = await page.locator('link[rel="apple-touch-icon"]').evaluate(el => el.href);
    for (const src of [apple, ...config.icons.map(icon => icon.src)]) {
      const response = await page.request.get(new URL(src, manifestURL).href);
      assert.equal(response.status(), 200);
      assert.match(response.headers()["content-type"], /^image\/png/);
    }
    await tap("#scan");
    await page.setInputFiles("#photo", {
      name: "blank.png", mimeType: "image/png",
      buffer: await page.locator("#sample").screenshot(),
    });
    await page.locator("#result").getByText(/読み取れませんでした/).waitFor();
    assert.equal(await page.locator("#insert").count(), 0);
    await tap("#sample");
    await page.locator("#insert").waitFor();
    assert.match(await page.innerText("#result"), /シャンプー/);
    assert.equal(wasm.length, 1);
    await tap("#insert");
    assert.equal(await page.textContent("#mobileTotal"), "¥10,400");
    await tap("#undo");
    await tap("#open");
    await page.fill("#cash", "①0000");
    assert(await page.isDisabled("#confirm"));
    await page.fill("#cash", "１０，０００");
    assert(await page.isEnabled("#confirm"));
    await tap("#all");
    assert.equal(await page.inputValue("#cash"), "");
    assert(await page.isDisabled("#confirm"));
    await tap("#one");
    await tap('[data-yen="10000"]');
    await tap("#confirm");
    assert.equal(await page.textContent("#returned"), "¥600");
    await page.press("#correct", "Enter");
    assert.equal(await page.locator("#history").count(), 0);
    assert.equal(await page.inputValue("#cash"), "");
    await tap('[data-yen="10000"]');
    await tap("#confirm");
    await page.press("#next", "Enter");
    assert.equal(await headerHeight(), height);
    await tap("#history");
    await tap("#records summary");
    const record = await page.innerText("#records");
    assert.match(record, /カラーセット割引/);
    assert.match(record, /売上合計\s*¥9,400/);
    assert.match(record, /お釣り\s*¥600/);
    assert.equal(await page.locator("#records details").count(), 1);
    await tap("#records button");
    assert.equal(await page.textContent("#mobileTotal"), "¥1,000");
    await tap("#undo");
    assert(await page.isVisible("#confirmation[open]"));
    assert.match(await page.innerText("#confirmation"), /お客様 1/);
    assert.match(await page.innerText("#confirmation"), /¥9,400/);
    assert(await page.isVisible("#confirmation [data-dismiss]:focus"));
    await tap("#confirmation [data-dismiss]");
    assert(await page.isVisible("#undo:focus"));
    assert.equal(await page.locator("#history").count(), 1);
    assert.equal(await page.textContent("#mobileTotal"), "¥1,000");
    await tap("#undo");
    await tap("#confirmation [data-accept]");
    assert.equal(await page.textContent("#mobileTotal"), "¥9,400");
    assert.equal(await page.locator("#history").count(), 0);
    await tap("#add");
    assert.equal(await page.textContent("#count"), "お客様 3");
    await tap("#list");
    await tap('[data-switch="1"]');
    await tap("#remove-current");
    assert(await page.isVisible("#confirmation[open]"));
    assert.match(await page.innerText("#confirmation"), /お客様 1/);
    assert.match(await page.innerText("#confirmation"), /¥9,400/);
    assert(await page.isVisible("#confirmation [data-dismiss]:focus"));
    await tap("#confirmation [data-dismiss]");
    assert(await page.isVisible("#remove-current:focus"));
    assert.equal(await page.textContent("#count"), "お客様 1");
    await tap("#remove-current");
    await tap("#confirmation [data-accept]");
    assert.equal(await page.textContent("#count"), "お客様 2");
    await tap("#undo");
    assert.equal(await page.textContent("#count"), "お客様 1");
    await page.setViewportSize({ width: 320, height: 568 });
    await tap("#list");
    await tap('[data-remove="2"]');
    assert.match(await page.innerText("#confirmation"), /お客様 2/);
    assert.match(await page.innerText("#confirmation"), /¥1,000/);
    assert(await page.locator("#confirmation").evaluate(
      (el) => el.scrollWidth <= el.clientWidth,
    ));
    await page.keyboard.press("Escape");
    await page.locator('[data-remove="2"]:focus').waitFor();
    assert(await page.isVisible("#roster[open]"));
    await tap('[data-remove="2"]');
    await tap("#confirmation [data-accept]");
    assert.equal(await page.locator("dialog[open]").count(), 0);
    assert.equal(await page.locator('[data-person="2"]').count(), 0);
    await tap("#undo");
    assert.equal(await page.locator('[data-person="2"]').count(), 1);
    await page.addStyleTag({
      content: ":root { --system-body: 53px !important; }",
    });
    await tap("#remove-current");
    const confirmation = page.locator("#confirmation[open]");
    assert(await confirmation.evaluate((el) =>
      el.scrollTop === 0 && [el, ...el.querySelectorAll("h2,p,button")].every(
        (child) => child.scrollWidth <= child.clientWidth + 1,
      ),
    ));
    await tap("#confirmation [data-dismiss]");
    await page.locator("#remove-current:focus").waitFor();
    await testDesktop(browser, errors);
    assert.deepEqual(errors, []);
    console.log(
      engine.name(),
      "barcode, receipt, history, correction, removal and checkout transitions OK",
    );
  } finally {
    await browser.close();
  }
}
async function testDesktop(browser, errors) {
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
  page.setDefaultTimeout(5000);
  page.on("pageerror", (error) => errors.push(error.message));
  try {
    await page.goto(process.env.SALON_WEB_URL);
    assert(await page.evaluate(() => matchMedia("(hover: hover)").matches));
    const products = page.locator("nav button:last-child");
    await products.click();
    await products.hover();
    const tabColors = () => products.evaluate((el) => {
      const style = getComputedStyle(el);
      return [style.backgroundColor, style.color];
    });
    const hovered = await tabColors();
    await page.mouse.move(0, 0);
    assert.deepEqual(hovered, await tabColors());

    await page.fill("#query", "シャンプー");
    const disabled = page.locator('#quick [data-yen="5000"]');
    assert(await disabled.isDisabled());
    assert(await disabled.evaluate((el) => {
      const style = getComputedStyle(el);
      return [style.backgroundColor, style.borderColor].every(
        (color) => color !== "rgba(0, 0, 0, 0)",
      );
    }));
    await page.click("#all");
    await page.click('[data-yen="11000"]');
    assert.equal(await page.textContent("#value"), "¥600");
    await page.click("#confirm");
    const desk = page.locator(".desk");
    assert(await desk.evaluate((el) =>
      el.inert && Number(getComputedStyle(el).opacity) < 1,
    ));
    await page.press("#correct", "Enter");
    assert.equal(await page.inputValue("#query"), "シャンプー");
    assert(await desk.evaluate((el) =>
      !el.inert && getComputedStyle(el).opacity === "1",
    ));
    await page.click('[data-yen="15000"]');
    await page.click("#confirm");
    assert.equal(await page.textContent("#returned"), "¥4,600");
    await page.press("#next", "Enter");
    await products.click();
    assert.equal(await page.inputValue("#query"), "");
    await page.click("#undo");
    assert.match(await page.innerText("#confirmation"), /2名まとめて（¥10,400）/);
    await page.keyboard.press("Escape");
    await page.locator("#undo:focus").waitFor();
    await page.click("#undo");
    await page.click("#confirmation [data-accept]");
    assert.equal(await page.textContent("#total"), "¥10,400");
    assert.equal(await page.locator("#history").count(), 0);
  } finally {
    await page.close();
  }
}

(async () => {
  for (const e of [chromium, webkit]) await test(e);
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
