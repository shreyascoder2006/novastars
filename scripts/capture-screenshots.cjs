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

(async () => {
  const browser = await chromium.launch({
    channel: CHANNEL,
    headless: true,
    args: ["--enable-gpu", "--ignore-gpu-blocklist", process.platform === "win32" ? "--use-angle=d3d11" : process.platform === "darwin" ? "--use-angle=metal" : "--use-angle=gl", "--enable-unsafe-webgpu"],
  });
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1, reducedMotion: "no-preference" });
  await ctx.addInitScript(`document.addEventListener("DOMContentLoaded", ${hideDevChrome.toString()})`);
  const page = await ctx.newPage();
  const errors = [];
  page.on("pageerror", (e) => errors.push(`${page.url()}: ${e.message}`));

  const shot = async (name) => {
    const file = path.join(outDir, `${name}.jpg`);
    await page.screenshot({ path: file, type: "jpeg", quality: 84 });
    console.log("saved", name, Math.round(fs.statSync(file).size / 1024) + " KB");
  };
  const go = async (url, wait) => {
    await page.goto(BASE + url, { waitUntil: "domcontentloaded" });
    await sleep(wait);
  };

  // landing: four moments of the scroll shot, then the persona dialog
  await go("/", 11000);
  await shot("landing");
  for (const [i, name] of [[0.34, "landing-noon"], [0.96, "landing-night"]]) {
    const top = await page.evaluate((k) => k * 4.6 * window.innerHeight, i);
    for (let n = 1; n <= 12; n++) {
      await page.evaluate((y) => window.scrollTo(0, y), (top * n) / 12);
      await sleep(160);
    }
    await sleep(3000);
    await shot(name);
  }
  await go("/", 8000);
  await page.getByRole("button", { name: "Open the digital twin" }).first().click();
  await sleep(2500);
  await shot("personas");

  await go("/autopilot", 9000);
  await page.getByRole("button", { name: "Run the day" }).click();
  await page.getByRole("button", { name: "Yes, do it" }).waitFor({ timeout: 60000 });
  await sleep(1200);
  await shot("autopilot");
  await page.evaluate(() => window.scrollTo(0, window.innerHeight - 70));
  await sleep(1500);
  await shot("autopilot-results");

  for (const [url, name, wait] of [
    ["/today", "today", 9000],
    ["/xray", "bill-xray", 8000],
    ["/blackout", "blackout", 10000],
    ["/noon", "noon-dial", 7000],
    ["/wave", "noon-wave", 12000],
    ["/sunscan", "sunscan", 9000],
    ["/city", "city", 14000],
    ["/grid", "grid", 8000],
    ["/ledger", "ledger", 7000],
    ["/hotspots", "hotspots", 14000],
    ["/plan", "action-plan", 9000],
    ["/regulator", "regulator", 10000],
    ["/co2-exchange", "co2-exchange", 9000],
    ["/floor", "plant-floor", 14000],
    ["/twins/cnc-04", "digital-twin", 16000],
    ["/diagnosis", "diagnosis", 8000],
    ["/energy", "energy", 8000],
    ["/growth", "solar-planner", 12000],
    ["/validation", "validation", 8000],
  ]) {
    await go(url, wait);
    await shot(name);
  }
  await go("/grid", 8000);
  await page.evaluate(() => window.scrollTo(0, 620));
  await sleep(2000);
  await shot("grid-dispatch");
  await go("/vision", 9000);
  await page.getByRole("button", { name: "Part 0412" }).click();
  await page.getByRole("button", { name: "Inspect", exact: true }).click().catch(() => {});
  await sleep(5000);
  await shot("vision");

  const mobile = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
  await mobile.addInitScript(`document.addEventListener("DOMContentLoaded", ${hideDevChrome.toString()})`);
  const m = await mobile.newPage();
  for (const [url, name] of [["/", "phone-landing"], ["/today", "phone-today"], ["/autopilot", "phone-autopilot"]]) {
    await m.goto(BASE + url, { waitUntil: "domcontentloaded" });
    await sleep(10000);
    await m.screenshot({ path: path.join(outDir, `${name}.jpg`), type: "jpeg", quality: 82 });
    console.log("saved", name);
  }

  console.log("page errors:", errors.length ? errors.join("\n") : "none");
  await browser.close();
})().catch((e) => {
  console.error(e);
  process.exit(1);
});
