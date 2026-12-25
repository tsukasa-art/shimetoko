const { chromium, webkit } = require("playwright");
const assert = require("node:assert/strict");
const url = process.env.SALON_WEB_URL;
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
    // 音声そのものは実機で確認する。ここでは操作名、状態、復帰位置を検査。
    const focused = async (selector) =>
      page.locator(selector + ":focus").waitFor();
    const button = (name) => page.getByRole("button", { name, exact: true });
    const titleOutline = () =>
      page.locator("#title").evaluate((el) => getComputedStyle(el).outlineStyle);
    await tap("#preview");
    await focused("#title");
    assert.equal(await titleOutline(), "none");
    await tap("#back");
    await focused("#preview");
    await page.keyboard.press("Enter");
    await focused("#title");
    assert.notEqual(await titleOutline(), "none");
    await page.keyboard.press("Escape");
    await focused("#preview");
    await tap("#open");
    await button("この方だけ、お客様 1、¥9,400").waitFor();
    const allCustomers = button("2名まとめて、¥10,400");
    await allCustomers.tap();
    assert.equal(await allCustomers.getAttribute("aria-pressed"), "true");
    for (const id of [1, 2]) {
      assert.equal(await button(`お客様 ${id} の明細を修正`).count(), 1);
    }
    await tap("#show");
    await focused("#title");
    await tap("#back");
    await focused("#show");
    await page.fill("#cash", "10000");
    const status = page.locator("#pay").getByRole("status");
    assert.match(await status.ariaSnapshot(), /不足額[\s\S]*¥400/);
    assert(await page.isDisabled("#confirm"));
    await tap("#clear-cash");
    await focused("#cash");
    assert.equal(await page.inputValue("#cash"), "");
    await tap("#close");
    await focused("#open");
    await tap("#list");
    await tap("#roster [data-dismiss]");
    await focused("#list");
    await tap("nav button:last-child");
    await tap("#scan");
    await tap("#reader [data-dismiss]");
    await focused("#scan");
    await reset();
    // 手入力・クリア・候補切替でもお釣りの位置と注文を維持する。
    await page.setViewportSize({ width: 390, height: 844 });
    await tap("#open");
    await page.locator("#checkout").evaluate(el =>
      Promise.all(el.getAnimations().map(animation => animation.finished)));
    const balanceY = (await box("#balance")).y;
    await page.fill("#cash", "10000");
    await check("#value", "¥600");
    assert.equal((await box("#balance")).y, balanceY);
    await tap("#clear-cash");
    assert(await page.isVisible("#quick"));
    assert.equal((await box("#balance")).y, balanceY);
    await tap('[data-yen="10000"]');
    await check("#value", "¥600");
    await tap("#close");
    const crossBoundary = async () => {
      await page.setViewportSize({ width: 961, height: 844 });
      await page.locator("#host #cash").waitFor();
      await page.setViewportSize({ width: 960, height: 844 });
      await page.locator("#checkout").waitFor({ state: "attached" });
    };
    await crossBoundary();
    assert(!(await page.isVisible("#checkout")));
    await tap("#open");
    assert.equal(await page.inputValue("#cash"), "10,000");
    await crossBoundary();
    await page.locator("#checkout[open]").waitFor();
    await tap("#close");
    await focused("#open");
    await reset();
    // iPhone 13・14相当。下部バー展開時も支払い操作は明細の外に保つ。
    await page.setViewportSize({ width: 390, height: 640 });
    await tap("#scale");
    await tap("#open");
    const checkPaymentVisible = async () => {
      for (const selector of ["#cash", "#balance", "#confirm"]) {
        const rect = await box(selector);
        assert(rect.y >= 0 && rect.y + rect.height <= 640, selector);
        await visibleIn(selector, "#checkout");
      }
    };
    await checkPaymentVisible();
    await tap('[data-yen="10000"]');
    await check("#value", "¥600");
    await checkPaymentVisible();
    await tap("#all");
    const sub = '#bill [data-customer="1"] .sub';
    const clearButton = await box("#clear-bill");
    const subtotal = await box(sub + " b");
    assert(subtotal.y >= clearButton.y && subtotal.y < clearButton.y + clearButton.height);
    await tap('[data-yen="11000"]');
    await check("#value", "¥600");
    const presetLines = await page.locator('#quick [data-yen="11000"]').evaluate((el) => {
      const range = document.createRange();
      range.selectNodeContents(el);
      return range.getClientRects().length;
    });
    assert.equal(presetLines, 1, "預かり候補の円だけが折り返されない");
    const confirmBeforeScroll = await box("#confirm");
    const billRegion = page.locator("#bill");
    assert(await billRegion.evaluate((el) => el.scrollHeight > el.clientHeight));
    await billRegion.evaluate((el) => { el.scrollTop = el.scrollHeight; });
    await visibleIn('#bill [data-customer="2"] .line', "#bill");
    assert.deepEqual(await box("#confirm"), confirmBeforeScroll);
    await checkPaymentVisible();
    await tap("#confirm");
    await check("#returned", "¥600");
    await page.setViewportSize({ width: 393, height: 852 });
    await reset();
    // バーの伸縮・端末回転・2列への切替を、同じ注文のまま順に試す。
    await tap("#open");
    await tap('[data-yen="10000"]');
    for (const [width, height] of [
      [430, 932], [430, 760], [932, 430], [844, 320],
      [820, 1180], [1180, 820], [768, 1024], [1024, 768], [393, 852],
    ]) {
      await page.setViewportSize({ width, height });
      await page.locator(width > 960 ? "#host #cash" : "#checkout[open] #cash").waitFor();
      assert.equal(await page.inputValue("#cash"), "10,000");
      await check("#value", "¥600");
      assert(await page.isVisible('[data-yen="10000"][aria-current="true"]'));
      if (width <= 960) {
        const selection = await box("#selection");
        assert(selection.y + selection.height <= (await box("footer")).y + 1);
      }
    }
    await tap("#all");
    assert.equal(await page.inputValue("#cash"), "");
    assert(await page.isDisabled("#confirm"));
    await tap("#close");
    for (const width of [667, 844, 932]) {
      await page.setViewportSize({ width, height: 320 });
      await tap("#open");
      await check("#total", "¥10,400");
      await tap("#close");
      assert(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
    }
    // 確定後の同じ座標には、画面の高さによって「修正」か「次へ」が現れる。
    for (const [width, height] of [[393, 852], [320, 568], [382, 580]]) {
      await page.setViewportSize({ width, height });
      await reset();
      if (width === 382) {
        await tap("#scale");
        await combine();
        await tap("#show");
        await check("#title", "2名様のお会計");
        const lastItem = await box("#detail section:last-child .line");
        assert(lastItem.y + lastItem.height <= (await box("#back")).y);
        await tap("#back");
        await tap("#one");
        await check("#title", "本日のお会計");
      } else await tap("#open");
      const currentKey = page.locator("#quick [aria-current]");
      await tap('[data-yen="10000"]');
      assert.equal(await currentKey.getAttribute("data-yen"), "10000");
      for (const id of ["#cash", "#clear-cash", "#confirm"]) {
        const rect = await box(id);
        assert(rect.width >= 44 && rect.height >= 44, id);
      }
      await tap("#clear-cash");
      assert.equal(await currentKey.count(), 0);
      assert(await page.isDisabled("#confirm"));
      await tap('[data-yen="exact"]');
      assert.equal(await currentKey.getAttribute("data-yen"), "exact");
      await page.fill("#cash", "12000");
      assert.equal(await currentKey.count(), 0);
      await page.press("#cash", "Enter");
      await tap('[data-yen="10000"]');
      const rect = await box("#confirm");
      const x = rect.x + rect.width / 2;
      const y = rect.y + rect.height / 2;
      await page.touchscreen.tap(x, y);
      await page.touchscreen.tap(x, y);
      assert(await page.isVisible("#done"), "連打で完了画面を離れた");
      await check("#returned", "¥600");
      // 読み終えてからの操作は同じ場所でも受け付ける。
      await page.waitForTimeout(500);
      await tap("#next");
      await total("¥1,000");
    }
    // 短い画面でも、商品一覧を開いたまま初期明細と合計を確認できる。
    for (const [width, height, large] of [
      [320, 568, false],
      [360, 640, false],
      [382, 580, true],
      [382, 580, "safari"],
      [393, 852, false],
      [768, 1024, true],
      [960, 844, true],
      [820, 1180, false],
    ]) {
      await page.setViewportSize({ width, height });
      await reset();
      if (large === "safari") {
        await page.addStyleTag({
          content: ":root { --system-body: 17px !important; }",
        });
      }
      if (large) await tap("#scale");
      if (width >= 640) {
        const menu = await box("nav");
        for (const part of ["header", "#selection", "footer"]) {
          const bounds = await box(part);
          assert.equal(bounds.x, menu.x, part);
          assert.equal(bounds.width, menu.width, part);
        }
        await tap("#preview");
        await check("#due", "¥9,400");
        await visibleIn("#detail", "#guest");
        await tap("#back");
      }
      await check("#who", "明細 2件");
      const lines = await page.locator("#preview").evaluate((button) => {
        const text = document.createRange();
        text.selectNodeContents(button.lastChild);
        return text.getClientRects().length;
      });
      assert.equal(lines, 1, "明細を見せるの改行");
      await tap("nav button:last-child");
      await visibleIn(".picked:last-child", "#chosen");
      await visibleIn("#menu .product-row:first-child", "#catalog");
      const checkout = await box("#open");
      assert(checkout.y + checkout.height <= height, "商品表示中の会計ボタン");
      await combine();
      await tap("#close");
      await check("#who", "お客様別の明細");
      await check("#count", "2名まとめて");
      await visibleIn('[data-target="2"]', "#chosen");
      const target = await box("#count");
      const amount = await box("#mobileTotal");
      assert(amount.y < target.y + target.height, "合算金額だけ次の行に落ちた");
      await page.fill("#query", "該当しない商品");
      assert.match(await page.innerText("#results"), /見つかりません/);
      assert((await box("#results")).width > 100);
    }
    // OS相当の最大文字とアプリの拡大を併用しても、長い明細を覆わない。
    for (const [width, height] of [[768, 1024], [960, 844]]) {
      await page.setViewportSize({ width, height });
      await reset();
      await page.addStyleTag({ content: ":root { --system-body: 53px !important; }" });
      await tap("#scale");
      await tap("nav button:last-child");
      await tap(plus(12));
      await tap(plus(13));
      const chosen = await box("#chosen");
      const footer = await box("footer");
      assert(chosen.y + chosen.height <= footer.y + 1);
      await visibleIn(".picked:last-child", "#chosen");
      assert(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
    }
    // 別カテゴリのまま、下の明細だけで数量を訂正する。
    const increase = '[data-increase="12"]';
    const decrease = '[data-reduce="12"]';
    for (const [width, height] of [[320, 568], [382, 580], [393, 852]]) {
      await page.setViewportSize({ width, height });
      await reset();
      if (width === 382) await tap("#scale");
      await tap("nav button:last-child");
      await tap(plus(12));
      await tap("nav button:nth-child(4)");
      assert.equal(await page.locator("#chosen [data-increase]").count(), 1);
      const key = await box(increase);
      for (const s of [increase, decrease]) {
        const rect = await box(s);
        assert(rect.width >= 44 && rect.height >= 44);
        await visibleIn(s, "#chosen");
        assert(rect.y >= height / 2 && rect.y + rect.height <= height);
        assert(await page.locator(s).evaluate((el) => {
          const r = el.getBoundingClientRect();
          return el === document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2);
        }), "明細の増減ボタンが隠れている");
      }
      const checkout = await box("#open");
      for (const amount of ["¥11,400", "¥12,400"]) {
        await page.touchscreen.tap(key.x + key.width / 2, key.y + key.height / 2);
        await total(amount);
        await focused(increase);
        assert.deepEqual(await box(increase), key);
      }
      await check('nav [aria-pressed="true"]', "パーマ");
      await check("#who", "明細 3件");
      await check("#chosen .quantity", "3");
      await check("#chosen .picked-product b", "¥3,000");
      assert.deepEqual(await box("#open"), checkout);
      await tap(decrease);
      await total("¥11,400");
      await focused(decrease);
      await tap("#preview");
      assert.match(await page.innerText("#detail"), /シャンプー × 2/);
      assert.equal(await page.locator("#detail button").count(), 0);
      await tap("#back");
      await tap("#undo");
      await total("¥12,400");
      await tap("#open");
      await tap('[data-yen="exact"]');
      await tap("#close");
      await tap(increase);
      await tap("#open");
      await check("#total", "¥13,400");
      assert.equal(await page.inputValue("#cash"), "");
      assert(await page.isDisabled("#confirm"));
    }
    await page.setViewportSize({ width: 393, height: 852 });
    await reset();
    await tap("nav button:last-child");
    const position = await box(plus(12));
    await tap(plus(12));
    await total("¥10,400");
    assert.deepEqual(await box(plus(12)), position);
    await tap(plus(12));
    await total("¥11,400");
    await check("#notice", "お客様 1 シャンプー 2点。お客様 1 合計11400円");
    await tap("#open");
    await tap('[data-yen="exact"]');
    assert(await page.isEnabled("#confirm"));
    await tap("#confirm");
    await page.press("#next", "Enter");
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
      await page.waitForTimeout(500);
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
    for (const [width, height, size] of [
      [382, 580, 125],
      [320, 568, 200],
      [393, 852, 200],
      [320, 568, "system"],
      [382, 572, "system"],
      [382, 572, "system+large"],
    ]) {
      await page.setViewportSize({ width, height });
      await reset();
      if (size === 125) await tap("#scale");
      else if (typeof size === "string") {
        // Safariで計測した最大の本文サイズを両エンジンで再現する。
        // WebKitのResizeObserverがあとから端末の値を通知しても条件を固定する。
        await page.addStyleTag({
          content: ":root { --system-body: 53px !important; }",
        });
        if (size === "system+large") await tap("#scale");
        assert.equal(
          await page.evaluate(() => getComputedStyle(document.documentElement).fontSize),
          size === "system" ? "53px" : "57px",
        );
      } else
        await page.addStyleTag({
          content: "html:root {font-size:200%!important}",
        });
      const fit = async (selector) => {
        const errors = await page.evaluate((selector) => {
          const bad = [];
          if (document.documentElement.scrollWidth > innerWidth)
            bad.push("page");
          for (const el of document.querySelectorAll(selector)) {
            if (!el.clientWidth) continue;
            if (el.scrollWidth > el.clientWidth + 1)
              bad.push(el.id || el.className);
            if (el.matches("#mobileTotal,#total,#due,#value,#returned,#given")) {
              const range = document.createRange();
              range.selectNodeContents(el);
              if (
                range.getBoundingClientRect().height >
                1.5 * parseFloat(getComputedStyle(el).fontSize)
              )
                bad.push(el.id + " wrapped");
            }
          }
          return bad;
        }, selector);
        assert.deepEqual(errors, [], width + "px " + size + " " + errors);
      };
      await fit("header,#people,nav,.choice,#mobileTotal,footer");
      if (size !== 125) {
        await tap("#to-selection");
        assert(await page.locator("#to-menu:focus").count());
        await tap("#to-menu");
        assert(await page.locator('nav [aria-pressed="true"]:focus').count());
      }
      await tap("nav button:last-child");
      await page.fill("#query", "2000000000015");
      await page.press("#query", "Enter");
      assert(!(await page.locator("#query:focus").count()));
      await tap(plus(12));
      await total("¥10,400");
      await fit("#catalog,.product-row,#mobileTotal,#chosen,.picked-product");
      await tap(increase);
      await total("¥11,400");
      await fit("#chosen,.picked-product");
      await tap(decrease);
      await total("¥10,400");
      await tap("#preview");
      await fit("#guest,#due,#detail,.line");
      await tap("#back");
      await tap("#open");
      await tap("#all");
      await check("#total", "¥11,400");
      await page.fill("#cash", "12000");
      assert(await page.isHidden("#confirm"));
      assert(await page.isHidden("#quick"));
      await tap("#finish-input");
      assert(await page.isVisible("#confirm"));
      assert(await page.isVisible("#quick"));
      await check("#value", "¥600");
      await focused("#balance");
      assert.match(await status.ariaSnapshot(), /お釣り[\s\S]*¥600/);
      await fit(".ticket,#bill,.sub,#cash,#scope,#total,#quick,#value");
      await page.fill("#cash", "13000");
      await page.press("#cash", "Enter");
      await check("#value", "¥1,600");
      assert(await page.isVisible("#confirm"));
      await tap("#confirm");
      await focused("#done h2");
      await check("#given", "¥13,000");
      await check("#returned", "¥1,600");
      await fit("#done,#given,#returned");
      await page.waitForTimeout(500);
      await tap("#next");
      await total("¥0");
    }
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
