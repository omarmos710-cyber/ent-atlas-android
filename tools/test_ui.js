#!/usr/bin/env node
/* Smoke test of the real app in a headless browser.
   Serves app/src/main/assets/www (with web/ on top, as the website does) with the site's own security headers,
   opens every main screen, every anatomy region, the imaging, clinical and theatre sections, a mind map and a
   summary board, and fails on any script error, console error, failed or missing request, or blocked
   (Content-Security-Policy) resource. The offline worker is switched off so nothing is cached.
   Needs Playwright with Chromium (CI: npm install playwright; npx playwright install --with-deps chromium).
   Run: node tools/test_ui.js   (exit code 1 if anything fails) */
const http = require("http"), fs = require("fs"), path = require("path");
const { chromium } = require("playwright");

const ROOT = path.join(__dirname, "..");
const WWW = path.join(ROOT, "app/src/main/assets/www"), WEB = path.join(ROOT, "web");
const headers = {};   // "/*" rules of web/_headers
{
  let on = false;
  for (const line of fs.readFileSync(path.join(WEB, "_headers"), "utf8").split("\n")) {
    if (/^\S/.test(line)) on = line.trim() === "/*";
    else if (on && line.includes(":")) { const i = line.indexOf(":"); headers[line.slice(0, i).trim()] = line.slice(i + 1).trim() }
  }
}
const TYPES = { ".html": "text/html", ".js": "text/javascript", ".mjs": "text/javascript", ".css": "text/css", ".json": "application/json",
  ".webp": "image/webp", ".jpg": "image/jpeg", ".png": "image/png", ".svg": "image/svg+xml", ".woff2": "font/woff2",
  ".wasm": "application/wasm", ".txt": "text/plain", ".pdf": "application/pdf" };

const server = http.createServer((req, res) => {
  let u = decodeURIComponent(new URL(req.url, "http://x").pathname);
  if (u.endsWith("/")) u += "index.html";
  for (const base of [WEB, WWW]) {
    const f = path.join(base, path.normalize(u));
    if (f.startsWith(base) && fs.existsSync(f) && fs.statSync(f).isFile() && !/\/(sw\.js|_headers)$/.test(u)) {
      res.writeHead(200, Object.assign({ "Content-Type": TYPES[path.extname(f)] || "application/octet-stream" }, headers));
      return fs.createReadStream(f).pipe(res);
    }
  }
  res.writeHead(404); res.end();
});

(async () => {
  await new Promise(r => server.listen(0, "127.0.0.1", r));
  const base = `http://127.0.0.1:${server.address().port}`;
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: 420, height: 860 } });
  const problems = [];
  let where = "start";
  const add = m => problems.push(`[${where}] ${m}`);
  page.on("pageerror", e => add("script error: " + String(e).slice(0, 300)));
  page.on("console", m => { if (m.type() === "error") add("console error: " + m.text().slice(0, 300)) });
  page.on("requestfailed", r => { if (!r.url().startsWith("data:")) add("request failed: " + r.url().replace(base, "") + " " + (r.failure() || {}).errorText) });
  page.on("response", r => { if (r.status() >= 400 && r.url().startsWith(base)) add(`HTTP ${r.status()}: ${r.url().replace(base, "")}`) });
  await page.addInitScript(() => {
    Object.defineProperty(navigator, "serviceWorker", { get: () => undefined });
    document.addEventListener("securitypolicyviolation", e => console.error("CSP blocked " + e.violatedDirective + " " + e.blockedURI));
  });

  const open = async (name, fn, arg) => {
    where = name;
    try { await page.evaluate(fn, arg); await page.waitForTimeout(500); await page.evaluate(() => window.scrollTo(0, 1e6)); await page.waitForTimeout(250);
      const failed = await page.evaluate(() => /could not load/.test((document.getElementById("view") || {}).textContent || ""));
      if (failed) add("the screen says it could not load") }
    catch (e) { add("could not open: " + String(e).slice(0, 200)) }
  };

  where = "load";
  await page.goto(base + "/index.html");
  await page.waitForTimeout(2500);
  const views = await page.evaluate(() => Object.keys(VIEWS_FN()));
  const regions = await page.evaluate(() => REGIONS.map(r => r.id));
  for (const v of [...views, "imaging", "theatre", "more", "study"]) await open(v, v => go(v), v);
  for (const r of regions) await open("region:" + r, r => go("region:" + r), r);
  for (const t of ["cl:t-tonsil", "cl:t-lxanat", "cl:t-im_tb"]) await open(t, t => go(t), t);
  // every clinical topic opens as an article without an error (a topic whose data breaks the page shows "could not load")
  const topics = await page.evaluate(() => (window.CLINIC_DATA ? CLINIC_DATA.t.map(t => t.id) : []));
  if (!topics.length) add("clinical topic list did not load");
  for (const t of topics) await open("cl:t-" + t, t => go(t), "cl:t-" + t);
  // the curriculum: the map, every syllabus topic page, and one topic's tabs with a line opened on each
  await open("map", () => go("map"));
  await open("ctopic:0", () => go("ctopic:0")); await page.waitForTimeout(800);
  const nCurr = await page.evaluate(() => (window.CURR || []).length);
  if (!nCurr) add("curriculum topics (hub/curr.js) did not load");
  for (let i = 1; i < nCurr; i++) await open("ctopic:" + i, i => go("ctopic:" + i), i);
  where = "exam plan and line marks";
  await page.evaluate(() => { const d = new Date(Date.now() + 120 * 864e5); ST.plan = { exam: d.toISOString().slice(0, 10) }; ST.cur = { "0": { k2: 2, k3: 1 } }; save() });
  await open("map (plan)", () => go("map"));
  await open("home (plan)", () => go("home"));
  await open("ctrev", () => go("ctrev"));
  if (!(await page.locator(".ctr-l").count())) add("the lines to revise list is empty");
  await page.evaluate(() => { delete ST.plan; delete ST.cur; save() });
  where = "ctopic tabs";
  await page.evaluate(() => go("ctopic:4")); await page.waitForTimeout(600);
  for (let tb = 0; tb < 3; tb++) {
    const t = page.locator(`[data-cttab="${tb}"]`);
    if (!(await t.count())) { add("topic tab " + tb + " missing"); continue }
    await t.click(); await page.waitForTimeout(250);
    const ln = page.locator("[data-ctl]").first();
    if (await ln.count()) { await ln.click(); await page.waitForTimeout(250); if (!(await page.locator(".ct-a").count())) add("a syllabus line did not open (tab " + tb + ")") }
  }
  // the clinical case bank: a topic's case list, its coverage map, and a case played through every decision
  const caseTopic = await page.evaluate(() => Object.keys(window.CASEIDX || {})[0] || "");
  if (!caseTopic) throw new Error("case bank index (hub/cases/index.js) did not load");
  let caseScreens = 0;
  if (caseTopic) {
    for (const t of ["hub:case", "hub:kt-" + caseTopic, "hub:kc-" + caseTopic]) await open(t, t => go(t), t);
    await open("case run", t => go("hub:kt-" + t), caseTopic);
    where = "case run";
    await page.click("[data-kone]"); await page.waitForTimeout(800);
    for (let i = 0; i < 12; i++) {
      const opt = page.locator("[data-hcase]:not([disabled])").first();
      if (!(await opt.count())) break;
      await opt.click(); await page.waitForTimeout(400);
      await page.locator("[data-hcnext]").click(); await page.waitForTimeout(500);
      if (await page.locator(".k-top").count()) break;
    }
    if (!(await page.locator(".k-top").count())) add("a finished case did not return to its topic list");
    caseScreens = 4;
  }
  // search, including the reranker that runs in a worker with WebAssembly
  await open("search", () => go("search"));
  where = "search: hoarse voice";
  const q = page.locator("#view input[type=search], #view input").first();
  if (await q.count()) { await q.fill("hoarse voice"); await q.press("Enter"); await page.waitForTimeout(4000) }
  else add("no search box");

  // stand-alone pages shown inside the app
  const firstMap = fs.readdirSync(path.join(WWW, "clinic/map")).find(f => f.endsWith(".html") && f !== "all.html");
  const firstBoard = fs.readdirSync(path.join(WWW, "clinic/board")).find(f => f.endsWith(".html"));
  for (const p of ["clinic/map/all.html", "clinic/map/" + firstMap, "clinic/board/" + firstBoard]) {
    where = p; await page.goto(base + "/" + p); await page.waitForTimeout(1500);
  }

  await browser.close(); server.close();
  const shown = [...new Set(problems)];
  const screens = views.length + 4 + regions.length + 3 + topics.length + caseScreens + 1 + 3;
  if (shown.length) { console.log(`ui: ${shown.length} problem(s) over ${screens} screens\n  ` + shown.join("\n  ")); process.exit(1) }
  console.log(`ui: ${screens} screens opened, no errors, no failed requests, no blocked resources`);
})().catch(e => { console.error(e); process.exit(1) });
