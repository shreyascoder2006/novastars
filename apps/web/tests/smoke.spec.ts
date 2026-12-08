import { test, expect, type Page } from "@playwright/test";

/* Smoke tests for the primary demo workflow. Run after `next build`: npx playwright test */

test.beforeEach(async ({ request }) => {
  await request.post("/api/sync", { data: { ops: [{ kind: "reset" }] } });
});

async function errorsOn(page: Page) {
  const errs: string[] = [];
  page.on("pageerror", (e) => errs.push(e.message));
  return errs;
}

test("every workspace loads without runtime errors", async ({ page }) => {
  const errs = await errorsOn(page);
  for (const path of ["/floor", "/live", "/twins/cnc-04", "/inspect", "/signals", "/diagnosis", "/maintenance", "/flow", "/growth", "/energy", "/onboard", "/data", "/vision", "/deploy"]) {
    await page.goto(path);
    await expect(page.getByRole("link", { name: /Noonshift, home/i })).toBeVisible();
  }
  await page.goto("/");
  await expect(page.getByRole("heading", { level: 1 })).toContainText("Know what your factory wastes");
  await page.goto("/owner");
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  expect(errs).toEqual([]);
});

test("diagnosis responds to the scenario", async ({ page }) => {
  await page.goto("/diagnosis");
  await expect(page.getByRole("heading", { level: 1 })).toContainText("spindle-bearing degradation");
  await page.getByRole("button", { name: "normal", exact: true }).click();
  await expect(page.getByRole("heading", { level: 1 })).toContainText("No fault hypothesis");
  await page.getByRole("button", { name: "degraded", exact: true }).click();
  await expect(page.getByRole("heading", { level: 1 })).toContainText("spindle-bearing degradation");
});

test("cost model recalculates and approval creates a work order", async ({ page }) => {
  await page.goto("/maintenance");
  const saving = page.getByText(/Planning saves/);
  await expect(saving).toBeVisible();
  const before = await saving.textContent();
  const slider = page.getByLabel("Unplanned downtime");
  await slider.fill("60");
  await expect(saving).not.toHaveText(before ?? "");
  await page.getByRole("button", { name: "Approve plan" }).click();
  await expect(page.getByText("Approved", { exact: true })).toBeVisible();
  await expect(page.getByText("Scheduled", { exact: true }).first()).toBeVisible();
  // reset for repeatability
  page.once("dialog", (d) => d.accept());
  await page.getByRole("button", { name: "Reset plant demo" }).click();
});

test("signal workbench selects a peak and associates a component", async ({ page }) => {
  await page.goto("/signals");
  await expect(page.getByRole("heading", { name: "Features" })).toBeVisible();
  const env = page.getByRole("img", { name: /Envelope spectrum/ });
  await env.click({ position: { x: 190, y: 90 } });
  await expect(page.getByText("Selected peak")).toBeVisible();
});

test("import workbench validates the sample dataset", async ({ page }) => {
  await page.goto("/data");
  await page.getByRole("button", { name: /Messy logger export/ }).click();
  await page.getByRole("button", { name: "Validate" }).click();
  await expect(page.getByText(/duplicate timestamps dropped/)).toBeVisible();
  await expect(page.getByText(/7 missing values/)).toBeVisible();
  await expect(page.getByText("12004.8 Hz")).toBeVisible();
});

test("vision inspection flags the drawn defect", async ({ page }) => {
  await page.goto("/vision");
  await page.getByRole("button", { name: "Inspect", exact: true }).click();
  await expect(page.getByText(/Review|Reject/).first()).toBeVisible();
});

test("PVGIS route validates input", async ({ request }) => {
  const bad = await request.get("/api/pvgis?lat=999&lon=0");
  expect(bad.status()).toBe(400);
});

test("landing runs the engine live and links into the plant", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("heading", { level: 1 })).toContainText("Know what your factory wastes");
  await expect(page.getByText("PIB MSME factsheet, 2026")).toBeAttached();
  const wear = page.getByLabel("Outer-race wear");
  await wear.scrollIntoViewIfNeeded();
  await wear.fill("0");
  await expect(page.getByText("Inside its own baseline")).toBeVisible({ timeout: 15000 });
  await wear.fill("0.95");
  await expect(page.getByText("Bearing hypothesis raised")).toBeVisible({ timeout: 15000 });
  await page.getByRole("navigation", { name: "Main" }).getByRole("button", { name: "Open the digital twin" }).click();
  await page.getByRole("dialog", { name: "Choose who you are" }).getByRole("button", { name: "Enter as Supervisor" }).click();
  await expect(page).toHaveURL(/\/floor$/, { timeout: 30000 });
  await expect(page.getByRole("link", { name: "Signed in as Supervisor" })).toBeVisible();
});

test("every twin loads and its scenario timeline plays", async ({ page }) => {
  const errs: string[] = [];
  page.on("pageerror", (e) => errs.push(e.message));
  for (const id of ["cnc-04", "lathe-05", "comp-06", "pv-roof"]) {
    await page.goto(`/twins/${id}`);
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible({ timeout: 20000 });
    await expect(page.getByRole("slider", { name: "Scenario time" })).toBeVisible();
  }
  await page.goto("/twins/cnc-04?scenario=bearing-spall");
  await page.getByRole("button", { name: "Pause the scenario" }).click();
  await page.getByRole("button", { name: "Fault", exact: true }).click();
  await expect(page.getByText(/^Fault · Day/)).toBeVisible({ timeout: 10000 });
  await expect(page.getByText(/SPINDLE VIBRATION HIGH|SPINDLE STOPPED/).first()).toBeVisible();
  await page.getByRole("button", { name: "X-ray" }).click();
  expect(errs).toEqual([]);
});

test("diagnosis shows an experimental time-to-alarm band only when there is a trend", async ({ page }) => {
  await page.goto("/diagnosis");
  await expect(page.getByRole("heading", { name: "Time to alarm level" })).toBeVisible();
  await expect(page.getByText(/reaches the simulated end-of-wear level in/)).toBeVisible();
  await page.getByRole("button", { name: "normal", exact: true }).click();
  await expect(page.getByText(/No estimate\./)).toBeVisible();
  await page.getByRole("button", { name: "degraded", exact: true }).click();
});

test("owner phone approval reaches the desk in another tab", async ({ context }) => {
  const desk = await context.newPage();
  await desk.goto("/maintenance");
  await desk.evaluate(() => localStorage.clear());
  await desk.reload();
  await expect(desk.getByRole("button", { name: "Approve plan" })).toBeVisible();

  const phone = await context.newPage();
  await phone.setViewportSize({ width: 390, height: 844 });
  await phone.goto("/owner");
  await expect(phone.getByRole("heading", { name: "Waiting for you" })).toBeVisible();
  await phone.getByRole("button", { name: /^Approve/ }).click();
  await expect(phone.getByRole("heading", { name: "Repair scheduled" })).toBeVisible();

  await expect(desk.getByText("Approved", { exact: true })).toBeVisible();
  await expect(desk.getByText(/from the phone view/).first()).toBeVisible();
  await desk.evaluate(() => localStorage.clear());
});

test("phone sensor reports when the device has no motion events", async ({ page }) => {
  await page.goto("/signals");
  await page.getByRole("button", { name: "Record" }).click();
  await expect(page.getByText(/No motion events arrived|no motion sensor API|Motion access was not granted|could not be requested/)).toBeVisible({ timeout: 8000 });
});

test("approval on one device reaches another through the server", async ({ browser }) => {
  const desk = await (await browser.newContext()).newPage();
  const phoneCtx = await browser.newContext({ viewport: { width: 390, height: 844 } });
  const phone = await phoneCtx.newPage();
  await desk.goto("/maintenance");
  await expect(desk.getByRole("button", { name: "Approve plan" })).toBeVisible();
  await expect(desk.getByRole("status", { includeHidden: true }).filter({ hasText: /Synced/ }).first()).toBeAttached({ timeout: 10000 });
  await phone.goto("/owner");
  await phone.getByRole("button", { name: /^Approve/ }).click();
  await expect(phone.getByRole("heading", { name: "Repair scheduled" })).toBeVisible();
  // a separate browser context shares no storage: only the server can carry this
  await expect(desk.getByText("Approved", { exact: true }).first()).toBeVisible({ timeout: 10000 });
});

test("telemetry API validates, analyses and lists packets", async ({ request }) => {
  const bad = await request.post("/api/telemetry", { data: { machineId: "CNC 04", channel: "x", fs: 100, samples: [1, 2] } });
  expect(bad.status()).toBe(400);
  const fs = 12800;
  const samples = Array.from({ length: 4096 }, (_, i) => 0.2 * Math.sin((2 * Math.PI * 100 * i) / fs));
  const ok = await request.post("/api/telemetry", { data: { machineId: "cnc-04", channel: "vib_x", fs, samples, source: "test" } });
  expect(ok.status()).toBe(200);
  const body = await ok.json();
  expect(Math.abs(body.summary.peaks[0].hz - 100)).toBeLessThan(4);
  const list = await (await request.get("/api/telemetry")).json();
  expect(list.items.some((t: { channel: string }) => t.channel === "vib_x")).toBe(true);
  const health = await (await request.get("/api/health")).json();
  expect(health.ok).toBe(true);
});

test("live console sends a packet that the server analyses", async ({ page }) => {
  await page.goto("/live");
  await page.getByRole("button", { name: "Send a test packet" }).click();
  await expect(page.getByText(/Server analysed 8,192 samples/)).toBeVisible({ timeout: 15000 });
  await expect(page.getByText("cnc-04 · vib_x")).toBeVisible();
});

test("command palette navigates", async ({ page }) => {
  await page.goto("/diagnosis");
  await expect(page.getByRole("status", { includeHidden: true }).filter({ hasText: /Synced/ }).first()).toBeAttached({ timeout: 10000 });
  await page.keyboard.press("Control+k");
  await page.getByLabel("Search commands").fill("line flow");
  await page.keyboard.press("Enter");
  await expect(page).toHaveURL(/\/flow$/);
});

test("line flow finds the bottleneck and prices the breakdown", async ({ page }) => {
  await page.goto("/flow");
  await expect(page.getByText(/Face mill on CNC-04 sets the pace/)).toBeVisible({ timeout: 15000 });
  await expect(page.getByText(/\d+ parts$/).first()).toBeVisible();
});

test("agents report live values and the feed opens", async ({ page }) => {
  await page.goto("/diagnosis");
  await page.getByRole("button", { name: "Agent activity" }).click();
  const feed = page.getByRole("complementary", { name: "Agent activity" });
  await expect(feed).toBeVisible();
  await expect(feed.getByText(/Envelope at BPFO \d/)).toBeVisible({ timeout: 10000 });
  await feed.getByRole("tab", { name: "Plant timeline" }).click();
  await expect(feed.getByText(/Inspection tag hung/)).toBeVisible();
});

test("incident walkthrough steps from tag to approval", async ({ page }) => {
  await page.goto("/diagnosis");
  await page.getByRole("button", { name: "Walk me through it" }).click();
  const dlg = page.getByRole("dialog", { name: "Incident walkthrough" });
  await expect(dlg.getByText(/1 \/ 6 · What happened/)).toBeVisible();
  for (let i = 0; i < 5; i++) await dlg.getByRole("button", { name: "Next" }).click();
  await expect(dlg.getByText(/6 \/ 6 · What to do/)).toBeVisible();
  await dlg.getByRole("button", { name: "Done" }).click();
  await expect(dlg).toBeHidden();
});

test("grouped navigation opens and routes", async ({ page }) => {
  await page.goto("/signals");
  await page.getByRole("button", { name: "Plant", exact: true }).click();
  await page.getByRole("menuitem", { name: /Digital twins/ }).click();
  await expect(page).toHaveURL(/\/twins\/cnc-04$/);
});

test("shift briefing writes English and Hindi from live values", async ({ page }) => {
  await page.goto("/diagnosis");
  await page.getByRole("button", { name: "Agent activity" }).click();
  await page.getByRole("button", { name: "Play the shift briefing" }).click();
  await expect(page.getByText(/Here is the shift briefing for Demo Plant 01/)).toBeVisible();
  await expect(page.getByText(/compressor is loaded \d+ percent/)).toBeVisible();
  await page.getByRole("button", { name: "Stop the briefing" }).click().catch(() => undefined);
  await page.getByRole("button", { name: "हिं" }).click();
  await page.getByRole("button", { name: "Play the shift briefing" }).click();
  await expect(page.getByText(/डेमो प्लांट 01 की शिफ्ट रिपोर्ट/)).toBeVisible();
});

test("diagnosis shows the 3D spectral waterfall and energy flows animate", async ({ page }) => {
  await page.goto("/diagnosis");
  await expect(page.getByRole("img", { name: /3D waterfall of envelope spectra/ })).toBeVisible({ timeout: 30000 });
  await page.goto("/energy");
  const particles = page.locator("svg[aria-label^='Energy flow'] animateMotion");
  await expect(particles.nth(10)).toBeAttached({ timeout: 15000 });
});

test("OEE is computed from current and can be checked against truth", async ({ page }) => {
  await page.goto("/oee");
  await expect(page.getByRole("heading", { level: 1 })).toContainText(/Plant OEE today: \d+%/);
  await page.getByRole("button", { name: /CNC-04 \d+ good/ }).click();
  await expect(page.getByText(/classifier agrees with the simulated ground truth for \d+%/)).toBeVisible();
  await page.getByRole("button", { name: "Check against truth" }).click();
  await expect(page.getByText("top: seen from current · bottom: ground truth")).toBeVisible();
});

test("demand guard: staggering restarts lowers the billed peak", async ({ page }) => {
  await page.goto("/energy");
  const staggered = page.getByText(/Peak, staggered/).locator("..").locator("dd").first();
  await page.getByLabel("Stagger between machine restarts").fill("0");
  const atZero = await staggered.textContent();
  await page.getByLabel("Stagger between machine restarts").fill("6");
  await expect(staggered).not.toHaveText(atZero ?? "");
});

test("carbon ledger exports a fingerprinted statement", async ({ page }) => {
  await page.goto("/carbon");
  await expect(page.getByRole("heading", { level: 1 })).toContainText(/g CO₂e per bracket/);
  const dl = page.waitForEvent("download");
  await page.getByRole("button", { name: "Export the statement" }).click();
  const file = await dl;
  expect(file.suggestedFilename()).toMatch(/carbon-statement/);
});

test("health record issues, verifies and catches tampering", async ({ page }, info) => {
  await page.goto("/record");
  const dl = page.waitForEvent("download");
  await page.getByRole("button", { name: "Issue and download the record" }).click();
  const file = await dl;
  const path = info.outputPath("record.json");
  await file.saveAs(path);
  const fs = await import("node:fs");
  await page.getByLabel("Record file to check").setInputFiles(path);
  await expect(page.getByText(/is intact/)).toBeVisible();
  const doc = JSON.parse(fs.readFileSync(path, "utf8"));
  doc.body.machine = "CNC-99";
  const bad = info.outputPath("tampered.json");
  fs.writeFileSync(bad, JSON.stringify(doc));
  await page.getByLabel("Record file to check").setInputFiles(bad);
  await expect(page.getByText(/does not match its fingerprint/)).toBeVisible();
});

test("andon board and new controls render", async ({ page }) => {
  await page.goto("/andon");
  await expect(page.getByText("Demo Plant 01")).toBeVisible();
  await expect(page.getByText(/RUNNING|ATTENTION|INSPECT/).first()).toBeVisible();
  await page.goto("/signals");
  await expect(page.getByRole("button", { name: "Stethoscope" })).toBeVisible();
  await page.goto("/floor");
  await expect(page.getByRole("button", { name: "Follow alerts" })).toBeVisible();
});

test("noon dial lowers the day's cost when it places the jobs", async ({ page }) => {
  await page.goto("/noon");
  await page.getByRole("button", { name: "Shift it for me" }).click();
  await expect(page.getByText("You save")).toBeVisible();
  await page.getByRole("button", { name: "Old habit" }).click();
  await expect(page.getByText("running the usual routine")).toBeVisible();
});

test("sunscan labels can be drawn, approved and exported", async ({ page }) => {
  await page.goto("/sunscan");
  const photo = page.getByRole("application");
  await expect(photo).toBeVisible({ timeout: 20000 });
  await photo.scrollIntoViewIfNeeded();
  const before = Number((await photo.getAttribute("aria-label"))!.match(/with (\d+)/)![1]);
  const b = (await photo.boundingBox())!;
  await page.mouse.move(b.x + b.width * 0.95, b.y + b.height * 0.06);
  await page.mouse.down();
  await page.mouse.move(b.x + b.width * 0.85, b.y + b.height * 0.16, { steps: 4 });
  await page.mouse.up();
  await expect(photo).toHaveAttribute("aria-label", new RegExp(`with ${before + 1} `));
  await page.keyboard.press("Delete");
  await page.getByRole("button", { name: "Approve labels" }).click();
  await expect(page.getByText(/^1 of 24 photos approved/)).toBeVisible();
  const [file] = await Promise.all([page.waitForEvent("download"), page.getByRole("button", { name: "Export" }).click()]);
  expect(file.suggestedFilename()).toBe("sunscan-dataset.zip");
});

test("bill to plan compares systems and reports a saving", async ({ page }) => {
  await page.goto("/bill");
  await expect(page.getByTestId("bill-saving")).toContainText("₹", { timeout: 30000 });
  await page.getByRole("button", { name: /Small solar/ }).click();
  await expect(page.getByText(/You picked/)).toBeVisible();
});

test("noon wave cuts the cluster peak more than rushing does", async ({ page }) => {
  await page.goto("/wave");
  const peak = page.getByTestId("wave-peak");
  await expect(peak).toContainText("MW", { timeout: 20000 });
  const value = async (name: RegExp) => {
    await page.getByRole("button", { name }).click();
    await expect(peak).toContainText("%");
    return Number((await peak.innerText()).replace("−", "-").replace("%", ""));
  };
  const rush = await value(/Everyone rushes/);
  const wave = await value(/Noon Wave/);
  expect(wave).toBeLessThan(0);
  expect(wave).toBeLessThan(rush);
});

test("today gives advice in Hindi and answers a typed question", async ({ page }) => {
  await page.goto("/today");
  await expect(page.getByTestId("today-light")).toContainText("Power is");
  await page.getByRole("textbox", { name: "Ask Noonshift" }).fill("furnace kab chalau");
  await page.keyboard.press("Enter");
  await expect(page.getByText(/^Run the furnace from/)).toBeVisible();
  await page.getByRole("button", { name: "हिंदी" }).click();
  await expect(page.getByTestId("today-light")).toContainText("बिजली");
});

test("bill x-ray shows a saving when a fix is switched on", async ({ page }) => {
  await page.goto("/xray");
  await expect(page.getByTestId("xray-note")).toContainText("monthly bill");
  await page.getByRole("switch", { name: /capacitor/i }).click();
  await expect(page.getByTestId("xray-note")).toContainText("You keep ₹");
  await page.getByRole("button", { name: "Half-empty plant" }).click();
  await page.getByRole("switch", { name: /Right-size/ }).click();
  await expect(page.getByTestId("xray-note")).toContainText("You keep ₹");
});

test("blackout warns about overload and runs on battery", async ({ page }) => {
  test.setTimeout(90000);
  await page.goto("/blackout");
  const promise = page.getByTestId("blackout-promise");
  await expect(promise).toContainText("Lasts");
  await page.getByRole("button", { name: /Furnace/ }).click();
  await expect(promise).toContainText("Too much at once");
  await page.getByRole("button", { name: /Furnace/ }).click();
  await page.getByRole("button", { name: "Cut the power" }).click();
  await expect(page.getByTestId("blackout-head")).toContainText("still running", { timeout: 20000 });
  await page.getByRole("button", { name: "Bring it back" }).click();
  await expect(page.getByTestId("blackout-result")).toContainText("kWh");
});

test("autopilot runs a day and asks before acting", async ({ page }) => {
  test.setTimeout(90000);
  const errs = await errorsOn(page);
  await page.goto("/autopilot");
  await expect(page.getByTestId("autopilot-head")).toContainText("on autopilot");
  await page.getByRole("button", { name: "Ask me first" }).click();
  await page.getByRole("button", { name: "Run the day" }).click();
  const ask = page.getByRole("group", { name: "Autopilot asks" });
  await expect(ask).toBeVisible({ timeout: 20000 });
  await ask.getByRole("button", { name: "No", exact: true }).click();
  await expect(page.getByTestId("autopilot-act").first()).toContainText("You said no");
  await page.getByRole("button", { name: "Do it for me" }).click();
  await expect(ask).toContainText("CNC-04 needs a repair slot", { timeout: 30000 });
  await ask.getByRole("button", { name: "Yes, do it" }).click();
  await page.getByRole("button", { name: "Take over" }).click();
  await expect(page.getByRole("button", { name: "Carry on" })).toBeVisible();
  expect(errs).toEqual([]);
});

test("the phone menu reaches the main pages", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/today");
  const bar = page.getByRole("navigation", { name: "Main" });
  await bar.getByRole("link", { name: "Bill" }).click();
  await expect(page).toHaveURL(/xray/, { timeout: 20000 });
  await bar.getByRole("button", { name: "More" }).click();
  await page.getByRole("link", { name: "Consent ledger" }).click();
  await expect(page).toHaveURL(/consent/, { timeout: 20000 });
});
