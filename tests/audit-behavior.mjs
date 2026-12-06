import { chromium, webkit, devices } from "playwright";
import fs from "fs";
const BASE = process.env.BASE || "http://localhost:4180";
const AXE = fs.readFileSync("/tmp/axe/node_modules/axe-core/axe.min.js", "utf8");
const out = (...a) => console.log(...a);
const glArgs = ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"];

async function mk(bt, opts, launch = {}) { const b = await bt.launch(launch); const c = await b.newContext(opts); const p = await c.newPage(); const errs = []; p.on("pageerror", (e) => errs.push(e.message)); p.on("console", (m) => { if (m.type() === "error" || m.type() === "warning") errs.push(m.text().slice(0, 100)); }); return { b, c, p, errs }; }

const SKIPAXE = process.env.AXE !== "1";
// 1. axe a11y
if (!SKIPAXE) {
  const { b, p, errs } = await mk(chromium, { viewport: { width: 1440, height: 900 } }, { args: glArgs });
  for (const u of ["/", "/about", "/services", "/portfolio", "/ugc-studio", "/brand-collaborations", "/media-kit", "/work-with-me", "/contact", "/admin"]) {
    await p.goto(BASE + u, { waitUntil: "load" }); await p.waitForTimeout(u === "/" ? 3500 : 1500);
    await p.evaluate(AXE);
    const r = await p.evaluate(async () => (await axe.run(document, { runOnly: ["wcag2a", "wcag2aa", "wcag21aa", "best-practice"] })).violations.map((v) => `${v.id}[${v.impact}] x${v.nodes.length} ${v.nodes.slice(0, 2).map((n) => n.target.join(" ").slice(0, 60) + " :: " + (n.any[0]?.message || "").slice(0, 90)).join(" | ")}`));
    out("AXE", u, r.length ? r : "clean");
  }
  await b.close();
}

// 2. menu: open/close/focus trap, Esc, keyboard focus visibility
for (const [name, bt, o] of [["desktop", chromium, { viewport: { width: 1440, height: 900 } }], ["iphone", webkit, devices["iPhone 14"]]]) {
  const { b, p, errs } = await mk(bt, o, bt === chromium ? { args: glArgs } : {});
  await p.goto(BASE + "/about", { waitUntil: "load" }); await p.waitForTimeout(2500);
  await p.click("#menuBtn"); await p.waitForTimeout(1200);
  const st = await p.evaluate(() => ({ exp: document.getElementById("menuBtn").getAttribute("aria-expanded"), focus: document.activeElement.tagName + "." + (document.activeElement.id || document.activeElement.className), inertMain: document.getElementById("main").inert }));
  const seq = [];
  for (let i = 0; i < 16; i++) { await p.keyboard.press("Tab"); seq.push(await p.evaluate(() => { const a = document.activeElement; return (a.closest("#menu") ? "M" : a.closest("#hdr") ? "H" : "X") + ":" + (a.getAttribute("href") || a.id || a.tagName); })); }
  out(name, "menu open state", JSON.stringify(st), "tab seq", seq.join(" "));
  await p.keyboard.press("Escape"); await p.waitForTimeout(900);
  out(name, "after Esc", JSON.stringify(await p.evaluate(() => ({ exp: document.getElementById("menuBtn").getAttribute("aria-expanded"), focus: document.activeElement.id, lock: document.body.classList.contains("lock"), vis: getComputedStyle(document.getElementById("menu")).visibility }))));
  // keyboard focus ring visibility on main page
  await p.goto(BASE + "/contact", { waitUntil: "load" }); await p.waitForTimeout(2500);
  const bad = [];
  for (let i = 0; i < 40; i++) { await p.keyboard.press("Tab"); const r = await p.evaluate(() => { const a = document.activeElement; if (!a || a === document.body) return null; const cs = getComputedStyle(a); const r = a.getBoundingClientRect(); const sib = a.matches("input[type=checkbox],input[type=radio],input[type=file]") ? getComputedStyle(a.nextElementSibling || a.parentElement) : null; return { t: a.tagName + "." + String(a.className).slice(0, 20) + (a.name ? "[" + a.name + "]" : ""), ow: cs.outlineWidth, os: cs.outlineStyle, bs: cs.boxShadow !== "none", bc: cs.borderBottomColor, sib: sib ? sib.outlineStyle : null, w: r.width | 0 }; }); if (r && r.os === "none" && !r.bs && !r.sib) bad.push(r.t + " bc=" + r.bc); }
  out(name, "focus without outline/shadow:", [...new Set(bad)]);
  out(name, "errors", [...new Set(errs)]);
  await b.close();
}

// 3. fallbacks + resize/orientation + CLS + forms validation
async function scenario(label, bt, opts, launch, init) {
  const b = await bt.launch(launch); const c = await b.newContext(opts); if (init) await c.addInitScript(init);
  const p = await c.newPage(); const errs = [];
  p.on("pageerror", (e) => errs.push("PE " + e.message)); p.on("console", (m) => { if (m.type() === "error") errs.push(m.text().slice(0, 100)); });
  await p.addInitScript(() => { window.__cls = 0; new PerformanceObserver((l) => { for (const e of l.getEntries()) if (!e.hadRecentInput) window.__cls += e.value; }).observe({ type: "layout-shift", buffered: true }); });
  await p.goto(BASE + "/", { waitUntil: "load" }); await p.waitForTimeout(4000);
  const home = await p.evaluate(() => ({ gl: document.documentElement.classList.contains("gl-hero"), glready: document.querySelectorAll(".gl-ready").length, fallbackVisible: getComputedStyle(document.querySelector(".hero__fallback")).opacity, h1: document.querySelector("h1").innerText.replace(/\s+/g, " "), pre: document.documentElement.classList.contains("pre-on"), cls: +window.__cls.toFixed(4), lenis: !!window.__lenis, sw: document.documentElement.scrollWidth, w: innerWidth }));
  // navigate via menu (SPA)
  await p.evaluate(() => (window.__m = 1)); await p.click("#menuBtn"); await p.waitForTimeout(900); await p.click('.menu a[href="/portfolio"]'); await p.waitForTimeout(3000);
  const nav = await p.evaluate(() => ({ m: window.__m, path: location.pathname, wiping: document.documentElement.classList.contains("wiping"), wipeOn: document.getElementById("wipe").classList.contains("on"), cssOn: document.querySelector(".wipe-css").classList.contains("on") }));
  // scroll through portfolio/home; open carousel item & player on home
  await p.goto(BASE + "/", { waitUntil: "load" }); await p.waitForTimeout(2500);
  await p.evaluate(() => document.querySelector("[data-cyl]").scrollIntoView()); await p.waitForTimeout(1500);
  const cyl = await p.evaluate(() => ({ items: document.querySelectorAll(".cyl__it").length, tr: getComputedStyle(document.querySelector(".cyl__ring")).transform.slice(0, 40) }));
  await p.evaluate(() => document.querySelector("[data-play-reels]")?.click()); await p.waitForTimeout(1500);
  const pl = await p.evaluate(() => ({ open: document.querySelector(".player")?.classList.contains("open"), media: !!document.querySelector(".player__slide video, .player__slide img"), playing: (() => { const v = document.querySelector(".player__slide video"); return v ? !v.paused : null; })() }));
  await p.keyboard.press("Escape");
  out(label, JSON.stringify({ home, nav, cyl, pl }), "errors:", [...new Set(errs)]);
  await b.close();
}
await scenario("A chromium desktop (normal)", chromium, { viewport: { width: 1440, height: 900 } }, { args: glArgs });
await scenario("B WebGL disabled", chromium, { viewport: { width: 1440, height: 900 } }, { args: ["--disable-webgl", "--disable-3d-apis", "--disable-gpu"] }, () => { const o = HTMLCanvasElement.prototype.getContext; HTMLCanvasElement.prototype.getContext = function (t, ...a) { return /webgl/.test(t) ? null : o.call(this, t, ...a); }; });
await scenario("C reduced motion", chromium, { viewport: { width: 1440, height: 900 }, reducedMotion: "reduce" }, { args: glArgs });
await scenario("D low-power (2 cores/2GB)", chromium, { viewport: { width: 1440, height: 900 } }, { args: glArgs }, () => { Object.defineProperty(navigator, "hardwareConcurrency", { get: () => 2 }); Object.defineProperty(navigator, "deviceMemory", { get: () => 2 }); });
await scenario("E iPhone WebKit", webkit, devices["iPhone 14"], {});
await scenario("F iPhone WebKit WebGL off", webkit, devices["iPhone 14"], {}, () => { const o = HTMLCanvasElement.prototype.getContext; HTMLCanvasElement.prototype.getContext = function (t, ...a) { return /webgl/.test(t) ? null : o.call(this, t, ...a); }; });

// resize / orientation with pins
{
  const { b, p, errs } = await mk(chromium, { viewport: { width: 1440, height: 900 } }, { args: glArgs });
  await p.goto(BASE + "/", { waitUntil: "load" }); await p.waitForTimeout(3500);
  const info = async (l) => out("resize", l, JSON.stringify(await p.evaluate(() => ({ sw: document.documentElement.scrollWidth, w: innerWidth, h: document.documentElement.scrollHeight, spacers: [...document.querySelectorAll(".pin-spacer")].map((e) => e.getBoundingClientRect().height | 0), y: scrollY | 0 }))));
  await p.evaluate(() => window.__lenis.scrollTo(2500, { immediate: true })); await p.waitForTimeout(800); await info("desktop @2500");
  await p.setViewportSize({ width: 820, height: 1180 }); await p.waitForTimeout(1500); await info("tablet portrait");
  await p.setViewportSize({ width: 390, height: 844 }); await p.waitForTimeout(1500); await info("phone portrait");
  await p.setViewportSize({ width: 844, height: 390 }); await p.waitForTimeout(1500); await info("phone landscape");
  await p.setViewportSize({ width: 1440, height: 900 }); await p.waitForTimeout(2000); await info("back to desktop");
  out("resize errors", [...new Set(errs)]);
  await b.close();
}

// forms validation (no submit with bad data), required/email/file size
{
  const { b, p } = await mk(chromium, { viewport: { width: 390, height: 844 } }, { args: glArgs });
  for (const [u, k] of [["/work-with-me", "collab"], ["/ugc-studio", "ugc"], ["/media-kit", "mediakit"], ["/contact", "contact"]]) {
    await p.goto(BASE + u, { waitUntil: "load" }); await p.waitForTimeout(1500);
    const f = p.locator(`form[data-kind=${k}]`); await f.scrollIntoViewIfNeeded();
    await f.locator("button[type=submit]").click(); await p.waitForTimeout(300);
    const s1 = await f.locator(".form__status").innerText();
    const em = f.locator("input[type=email]"); await em.fill("bad"); for (const el of await f.locator("[required]").all()) { if (!(await el.inputValue().catch(() => "x"))) await el.fill("x").catch(() => {}); }
    await em.fill("bad"); await f.locator("button[type=submit]").click(); await p.waitForTimeout(300);
    out("form", k, "empty:", JSON.stringify(s1), "bad email:", JSON.stringify(await f.locator(".form__status").innerText()), "aria-live:", await f.locator(".form__status").getAttribute("aria-live"), await f.locator(".form__status").getAttribute("role"));
  }
  await b.close();
}
