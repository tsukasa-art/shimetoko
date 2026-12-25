// Run with node scripts/readme-hero.mjs after installing Playwright Chromium.
import { chromium } from "playwright";
import { fileURLToPath } from "node:url";

const root = new URL("../", import.meta.url);
const browser = await chromium.launch();
try {
  const page = await browser.newPage({
    viewport: { width: 1360, height: 650 },
    deviceScaleFactor: 1.5,
  });
  await page.goto(new URL("readme-hero.html", import.meta.url).href);
  for (const lang of ["ja", "en"]) {
    await page.evaluate(async (language) => {
      document.documentElement.lang = language;
      await Promise.all([...document.images].map((img) => img.decode()));
      await document.fonts.ready;
    }, lang);
    const file = lang === "ja" ? "hero.png" : "hero.en.png";
    await page.screenshot({ path: fileURLToPath(new URL("docs/screenshots/" + file, root)) });
  }
} finally {
  await browser.close();
}
