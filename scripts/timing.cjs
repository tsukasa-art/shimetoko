const { chromium, webkit } = require("playwright");
const assert = require("node:assert/strict");

async function measure(engine) {
  const browser = await engine.launch();
  try {
    const page = await browser.newPage({
      viewport: { width: 382, height: 580 }, isMobile: true, hasTouch: true,
    });
    await page.goto(process.env.SALON_WEB_URL);
    await page.evaluate(() => document.fonts.ready);
    // clickの開始からDOM更新とレイアウト計算まで。タッチの待ち時間や描画は含めない。
    const times = await page.evaluate(async () => {
      const results = {};
      async function run(name, selector, expected) {
        await new Promise(requestAnimationFrame);
        const button = document.querySelector(selector);
        if (button.disabled || !button.offsetWidth) throw Error(selector);
        const start = performance.now();
        button.click();
        await Promise.resolve();
        const target = document.querySelector(expected);
        if (!target?.offsetHeight) throw Error(expected);
        (results[name] ??= []).push(performance.now() - start);
      }
      document.querySelector("nav button:last-child").click();
      for (let i = 0; i < 23; i++) {
        await run("商品追加", '#menu button[data-id="12"]', '#menu .chosen .units');
        document.querySelector("#undo").click();
        await run("明細表示", "#preview", "#guest[open] #due");
        document.querySelector("#back").click();
        document.querySelector("#open").click();
        await Promise.resolve();
        await run("預かり金", '[data-yen="10000"]', "#confirm:enabled");
        await run("会計確定", "#confirm", "#done #returned");
        if (document.querySelector("#returned").textContent !== "¥600") throw Error("お釣り");
        document.querySelector("#correct").click();
        await Promise.resolve();
        document.querySelector("#close").click();
      }
      return results;
    });
    for (const [action, samples] of Object.entries(times)) {
      const sorted = samples.slice(3).sort((a, b) => a - b);
      assert.equal(sorted.length, 20);
      console.log(engine.name(), action, "中央値", ((sorted[9] + sorted[10]) / 2).toFixed(1), "p95", sorted[18].toFixed(1), "ms");
    }
  } finally {
    await browser.close();
  }
}
(async () => {
  for (const engine of [chromium, webkit]) await measure(engine);
})().catch(error => { console.error(error); process.exitCode = 1; });
