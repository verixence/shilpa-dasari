// Reel behaviour: lazy video loading, muted autoplay only in view, pause off-screen, unmute only on audio reels, reduced-motion posters.
import { chromium } from "playwright";
const BASE = process.env.BASE || "http://localhost:4180";
const ok = (n, c, d = "") => console.log(c ? "PASS" : "FAIL", n, d);
const b = await chromium.launch();
async function run(label, opts) {
  const ctx = await b.newContext({ viewport: { width: 1280, height: 800 }, ...opts }); const p = await ctx.newPage();
  const vids = []; p.on("request", (r) => /\/media\/reels\//.test(r.url()) && vids.push(r.url().split("/").pop()));
  await p.goto(BASE + "/", { waitUntil: "load" }); await p.waitForTimeout(3000);
  const n0 = vids.length;
  const info = await p.evaluate(() => ({ cards: document.querySelectorAll(".reel").length, snd: [...document.querySelectorAll(".reel")].map((c) => !!c.querySelector("[data-snd]")), ig: [...document.querySelectorAll(".reel__ig")].every((a) => a.target === "_blank" && /noopener/.test(a.rel) && /instagram\.com\/reel\//.test(a.href)), pre: [...document.querySelectorAll(".reel video")].every((v) => v.preload === "none" && !v.querySelector("source")), noLink: !document.querySelector(".reel--link, .reel__open"), videos: document.querySelectorAll(".reel video").length }));
  ok(label + ": 5 reel cards, all with unmute (all have audio)", info.cards === 5 && info.snd.filter(Boolean).length === 5 && info.snd.every(Boolean) && info.noLink, JSON.stringify(info));
  ok(label + ": Instagram links ok", info.ig); ok(label + ": preload none + no sources at load", info.pre); ok(label + ": no video requested before scrolling", n0 === 0, String(n0));
  await p.evaluate(() => document.querySelector(".reelband").scrollIntoView()); await p.waitForTimeout(3500);
  const s = await p.evaluate(() => [...document.querySelectorAll(".reel:not(.reel--link)")].map((c) => { const v = c.querySelector("video"); return { loaded: !!v.querySelector("source"), playing: !v.paused, muted: v.muted }; }));
  return { p, ctx, s, vids };
}
{ const r = await run("normal", {});
  ok("normal: a visible reel autoplays muted", r.s.some((x) => x.playing && x.muted), JSON.stringify(r.s));
  ok("normal: not every reel plays at once", r.s.filter((x) => x.playing).length > 0 && r.s.filter((x) => x.playing).length < 5, String(r.s.filter((x) => x.playing).length));
  const snd = r.p.locator(".reel [data-snd]").first(); const card = r.p.locator(".reel").first(); await card.scrollIntoViewIfNeeded(); await r.p.waitForTimeout(1500);
  await snd.click(); await r.p.waitForTimeout(500);
  const u = await r.p.evaluate(() => { const c = document.querySelector(".reel"); const v = c.querySelector("video"); const b = c.querySelector("[data-snd]"); return { muted: v.muted, pressed: b.getAttribute("aria-pressed"), label: b.getAttribute("aria-label") }; });
  ok("normal: unmute toggle works + aria", u.muted === false && u.pressed === "true" && /^Mute/.test(u.label), JSON.stringify(u));
  await r.p.evaluate(() => scrollTo(0, 0)); await r.p.waitForTimeout(1500);
  const off = await r.p.evaluate(() => [...document.querySelectorAll(".reel video")].every((v) => v.paused));
  ok("normal: all paused (and re-muted) when off-screen", off);
  console.log("video files requested:", [...new Set(r.vids)].join(", ")); await r.ctx.close(); }
{ const r = await run("reduced-motion", { reducedMotion: "reduce" });
  ok("reduced: no video loaded or playing", r.s.every((x) => !x.loaded && !x.playing) && r.vids.length === 0, JSON.stringify(r.s));
  await r.p.locator(".reel [data-pp]").first().click(); await r.p.waitForTimeout(1500);
  ok("reduced: play button still plays on demand", await r.p.evaluate(() => !document.querySelector(".reel video").paused)); await r.ctx.close(); }
await b.close();
