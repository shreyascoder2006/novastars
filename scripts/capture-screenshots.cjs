// Captures the README screenshots (docs/screenshots) from a running Noonshift (API on 8811, web on 3100).
//
//   node scripts/capture-screenshots.cjs [output dir]
//
// Uses the Playwright that apps/web already installs. BASE_URL overrides http://localhost:3100.
// CHANNEL picks an installed browser (default: msedge on Windows, Playwright's Chromium elsewhere);
// a real GPU makes the 3D scenes render as they do for a user.
const path = require("path");
const fs = require("fs");

const ROOT = path.resolve(__dirname, "..");
const outDir = path.resolve(process.argv[2] || path.join(ROOT, "docs", "screenshots"));
const { chromium } = require(path.join(ROOT, "apps", "web", "node_modules", "playwright"));
const BASE = process.env.BASE_URL || "http://localhost:3100";
const CHANNEL = process.env.CHANNEL || (process.platform === "win32" ? "msedge" : undefined);
fs.mkdirSync(outDir, { recursive: true });

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const hideDevChrome = () => {
  const s = document.createElement("style");
  s.textContent = "nextjs-portal{display:none!important}";
  (document.head || document.documentElement).appendChild(s);
};

// The cluster pages pick a factory from a React-controlled <select>.
async function selectFactory(page, id) {
  await page.evaluate((v) => {
    const sel = document.querySelector("select");
    Object.getOwnPropertyDescriptor(HTMLSelectElement.prototype, "value").set.call(sel, v);
    sel.dispatchEvent(new Event("change", { bubbles: true }));
  }, id);
}

(async () => {
  const browser = await chromium.launch({
    channel: CHANNEL,
    headless: true,
    args: ["--enable-gpu", "--ignore-gpu-blocklist", "--use-angle=d3d11", "--enable-unsafe-webgpu"],
  });
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1, reducedMotion: "no-preference" });
  await ctx.addInitScript(`document.addEventListener("DOMContentLoaded", ${hideDevChrome.toString()})`);
  const page = await ctx.newPage();
  const errors = [];
  page.on("pageerror", (e) => errors.push(`${page.url()}: ${e.message}`));

  const shot = async (name) => {
    const file = path.join(outDir, `${name}.jpg`);
    await page.screenshot({ path: file, type: "jpeg", quality: 88 });
    console.log("saved", name, Math.round(fs.statSync(file).size / 1024) + " KB");
  };
  const go = async (url, wait) => {
    await page.goto(BASE + url, { waitUntil: "domcontentloaded" });
    await sleep(wait);
  };

  await go("/", 10500);
  await shot("01-landing");
  await page.evaluate(() => window.scrollTo(0, window.innerHeight));
  await sleep(2500);
  await shot("02-landing-scales");
  await page.evaluate(() => window.scrollTo(0, window.innerHeight * 2.05));
  await sleep(2500);
  await shot("03-landing-flow");

  await go("/city", 8000);
  await shot("04-city");
  await go("/grid", 8000);
  await shot("05-grid");
  await page.evaluate(() => window.scrollTo(0, 620));
  await sleep(2000);
  await shot("06-grid-dispatch");
  await go("/ledger", 7000);
  await shot("07-ledger");

  await go("/hotspots", 14000);
  await shot("08-hotspots-ceramics");
  for (const [id, name] of [
    ["vapi-chemicals-01", "09-hotspots-chemicals"],
    ["surat-textiles-01", "10-hotspots-textiles"],
    ["rajkot-engineering-01", "11-hotspots-engineering"],
  ]) {
    await selectFactory(page, id);
    await sleep(6000);
    await shot(name);
  }

  await go("/plan", 9000);
  await shot("12-action-plan");
  await go("/regulator", 10000);
  await shot("13-regulator");
  await go("/co2-exchange", 9000);
  await shot("14-co2-exchange");

  await go("/floor", 14000);
  await shot("15-plant-floor");
  await go("/twins/cnc-04", 16000);
  await shot("16-digital-twin");
  await go("/diagnosis", 8000);
  await shot("17-diagnosis");
  await go("/energy", 8000);
  await shot("18-energy");

  await go("/city", 6000);
  await page.keyboard.press("Control+K");
  await sleep(600);
  await page.keyboard.type("carbon");
  await sleep(900);
  await shot("19-command-palette");

  const mobile = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
  await mobile.addInitScript(`document.addEventListener("DOMContentLoaded", ${hideDevChrome.toString()})`);
  const m = await mobile.newPage();
  await m.goto(BASE + "/", { waitUntil: "domcontentloaded" });
  await sleep(10000);
  await m.screenshot({ path: path.join(outDir, "20-mobile-landing.jpg"), type: "jpeg", quality: 85 });
  console.log("saved 20-mobile-landing");

  console.log("page errors:", errors.length ? errors.join("\n") : "none");
  await browser.close();
})().catch((e) => {
  console.error(e);
  process.exit(1);
});
