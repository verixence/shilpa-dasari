import { chromium, webkit, devices } from "playwright";
const BASE = process.env.BASE || "http://localhost:4180";
const PAGES = ["/", "/about", "/portfolio", "/ugc-studio", "/brand-collaborations", "/work-with-me", "/media-kit", "/services", "/contact"];
const out = [];
async function run(name, browserType, ctxOpts, extra = {}) {
  const b = await browserType.launch();
  const ctx = await b.newContext({ ...ctxOpts, ...extra });
  const pg = await ctx.newPage();
  const errs = [];
  pg.on("response", (r) => { if (r.status() >= 400) errs.push(r.status() + " " + r.url()); });
  pg.on("pageerror", (e) => errs.push("pageerror " + e.message));
  pg.on("console", (m) => { if (m.type() === "error") errs.push("console " + m.text()); });
  for (const p of PAGES) {
    await pg.goto(BASE + p, { waitUntil: "load" });
    await pg.waitForTimeout(p === "/" ? 3500 : 1200);
    for (let y = 0; y < 6; y++) { await pg.evaluate(() => scrollBy(0, innerHeight * 0.9)); await pg.waitForTimeout(250); }
    const r = await pg.evaluate(() => ({ sw: document.documentElement.scrollWidth, w: innerWidth, h1: document.querySelector("h1")?.innerText.replace(/\s+/g, " ").trim(), pre: document.documentElement.classList.contains("pre-on"), gl: document.querySelectorAll(".gl-ready").length, wide: [...document.querySelectorAll("body *")].filter((e) => { const r = e.getBoundingClientRect(); return r.right > innerWidth + 1 && getComputedStyle(e).position !== "fixed" && !e.closest(".hs__track,.kin,.cyl,.reelrow,.menu,.player,.hoverimg,.cur"); }).slice(0, 3).map((e) => e.className || e.tagName) }));
    out.push(`${name} ${p} overflow=${r.sw > r.w} sw=${r.sw}/${r.w} pre=${r.pre} gl=${r.gl} h1="${r.h1}" wide=${JSON.stringify(r.wide)}`);
  }
  // SPA navigation check
  await pg.goto(BASE + "/", { waitUntil: "load" }); await pg.waitForTimeout(2500);
  await pg.evaluate(() => (window.__navmark = 1));
  await pg.evaluate(() => document.querySelector('footer a[href="/about"], a[href="/about"]').click());
  await pg.waitForTimeout(2500);
  const spa = await pg.evaluate(() => ({ mark: window.__navmark, path: location.pathname, title: document.title, h1: document.querySelector("h1")?.innerText.replace(/\s+/g, " ") }));
  await pg.goBack(); await pg.waitForTimeout(2500);
  const back = await pg.evaluate(() => ({ mark: window.__navmark, path: location.pathname }));
  out.push(`${name} SPA ${JSON.stringify(spa)} back=${JSON.stringify(back)}`);
  // form submit after SPA nav
  await pg.evaluate(() => document.querySelector('a[href="/contact"]').click()); await pg.waitForTimeout(2500);
  const f = pg.locator("form[data-kind=contact]");
  await f.locator("[name=name]").fill("Smoke Test"); await f.locator("[name=email]").fill("smoke@example.com");
  for (const n of ["subject", "message"]) { const l = f.locator(`[name=${n}]`); if (await l.count()) await l.fill("smoke"); }
  await f.locator("button[type=submit]").click(); await pg.waitForTimeout(1500);
  out.push(`${name} form ${await pg.evaluate(() => document.querySelector(".thanks")?.innerText.split("\n")[0] || document.querySelector(".form__status")?.innerText)} mark=${await pg.evaluate(() => window.__navmark)}`);
  out.push(`${name} errors ${JSON.stringify([...new Set(errs)].slice(0, 8))}`);
  await b.close();
}
await run("desktop", chromium, { viewport: { width: 1440, height: 900 } });
await run("iphone", webkit, devices["iPhone 14"]);
await run("reduced", chromium, { viewport: { width: 1280, height: 800 }, reducedMotion: "reduce" });
console.log(out.join("\n"));
