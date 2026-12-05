import { chromium, webkit } from "playwright";
const BASE = process.env.BASE || "https://shilpa-dasari.vercel.app";
const PAGES = ["/", "/about", "/services", "/portfolio", "/ugc-studio", "/brand-collaborations", "/media-kit", "/work-with-me", "/contact", "/admin", "/nope-404"];
const WIDTHS = [360, 375, 390, 414, 768, 1024, 1280, 1440, 1920];
const out = [];
const probe = () => {
  const vw = innerWidth, res = { sw: document.documentElement.scrollWidth, bw: document.body.scrollWidth, wide: [], small: [], neg: [], clipped: [], imgs: [], contrast: [] };
  const vis = (e) => { const r = e.getBoundingClientRect(); const cs = getComputedStyle(e); return r.width > 0 && r.height > 0 && cs.visibility !== "hidden" && cs.display !== "none" && cs.opacity !== "0"; };
  const skip = ".hs__track,.kin,.cyl,.reelrow,.menu,.player,.hoverimg,.cur,.pre,.glx,.wipe,.wipe-css,.hero__fallback,.hero__gl,.filters,[data-gl-hidden]";
  document.querySelectorAll("body *").forEach((e) => {
    if (e.closest(skip)) return; if (!vis(e)) return;
    const r = e.getBoundingClientRect(), cs = getComputedStyle(e);
    if (cs.position !== "fixed" && (r.right > vw + 1 || r.left < -1) && r.width < vw * 3) res.wide.push((e.tagName + "." + String(e.className).slice(0, 40)) + ` ${r.left | 0}..${r.right | 0}`);
    if (r.left < -500 || r.right < -50) res.neg.push(e.tagName + "." + String(e.className).slice(0, 30));
    if (/^(A|BUTTON|INPUT|SELECT|TEXTAREA)$/.test(e.tagName) || e.getAttribute("role") === "button") {
      if (e.type === "hidden" || e.closest(".wd,.roll>span+span")) return;
      const lbl = e.closest("label"); const box = lbl && e.type === "checkbox" ? lbl.getBoundingClientRect() : r;
      if ((box.height < 44 || box.width < 44) && !(e.tagName === "A" && cs.display === "inline" && e.closest("p,li,.tags") ) ) res.small.push(`${e.tagName}.${String(e.className).slice(0, 25)}"${(e.innerText || e.getAttribute("aria-label") || e.name || "").slice(0, 20)}" ${r.width | 0}x${r.height | 0}`);
    }
  });
  document.querySelectorAll("img").forEach((i) => { if (i.complete && i.naturalWidth === 0 && i.src && !i.closest("[hidden]") && i.loading !== "lazy") res.imgs.push(i.src); });
  res.wide = [...new Set(res.wide)].slice(0, 6); res.small = [...new Set(res.small)].slice(0, 12);
  return res;
};
async function run(name, bt, w, h, mobile) {
  const b = await bt.launch();
  const ctx = await b.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: mobile ? 3 : 1, isMobile: mobile && bt === chromium, hasTouch: mobile });
  const pg = await ctx.newPage(); const errs = [];
  pg.on("pageerror", (e) => errs.push("pageerror " + e.message)); pg.on("console", (m) => { if (m.type() === "error") errs.push("console " + m.text().slice(0, 120)); });
  pg.on("response", (r) => { if (r.status() >= 400 && !/nope-404/.test(r.url())) errs.push(r.status() + " " + r.url().replace(BASE, "")); });
  for (const p of PAGES) {
    await pg.goto(BASE + p, { waitUntil: "load" }); await pg.waitForTimeout(p === "/" ? 3200 : 1200);
    const full = await pg.evaluate(() => document.documentElement.scrollHeight);
    for (let y = 0; y < Math.min(full, 30000); y += h * 0.8) { await pg.evaluate((y) => scrollTo(0, y), y); await pg.waitForTimeout(110); }
    await pg.evaluate(() => scrollTo(0, 0)); await pg.waitForTimeout(400);
    const r = await pg.evaluate(probe);
    const bad = r.sw > w || r.bw > w || r.wide.length || r.neg.length || r.small.length || r.imgs.length;
    if (bad) out.push(`${name}@${w} ${p}: sw=${r.sw} wide=${JSON.stringify(r.wide)} neg=${JSON.stringify(r.neg)} small=${JSON.stringify(r.small)} imgs=${JSON.stringify(r.imgs)}`);
  }
  if (errs.length) out.push(`${name}@${w} ERRORS ${JSON.stringify([...new Set(errs)].slice(0, 6))}`);
  await b.close();
}
const only = process.argv[2];
for (const w of WIDTHS) {
  if (only && +only !== w) continue;
  const mobile = w <= 768;
  await run("chromium", chromium, w, mobile ? 800 : 900, mobile);
  if (w === 375) await run("webkit", webkit, 375, 812, true);
}
console.log(out.join("\n") || "clean");
