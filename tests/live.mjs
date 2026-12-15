// Live end-to-end test. Reads the PIN from the credential file (never printed). Cleans up everything it creates.
import { webkit, chromium, devices, request as pwRequest } from "playwright";
import fs from "node:fs";
// Safety: write tests refuse to run against a non-local (production) deployment unless ALLOW_PROD_WRITES=1 is set explicitly.
{ const __b = String(process.env.BASE || "https://shilpa-dasari.vercel.app" || ""); let __h = ""; try { __h = new URL(__b).hostname; } catch {} if (__b && !/^(localhost|127\.0\.0\.1|\[::1\]|0\.0\.0\.0)$/.test(__h) && process.env.ALLOW_PROD_WRITES !== "1") { console.error("Refusing to run write tests against " + __b + ". Set ALLOW_PROD_WRITES=1 to override, or run against a local server."); process.exit(2); } }
const BASE = process.env.BASE || "https://shilpa-dasari.vercel.app";
const CRED = process.env.CRED || "/workspace/clients/shilpa-dasari/ADMIN-CREDENTIAL.txt";
const PIN = (fs.readFileSync(CRED, "utf8").match(/^PIN: (\d+)/m) || [])[1];
const results = []; const ok = (name, pass, info = "") => { results.push({ name, pass: !!pass, info }); console.log(`${pass ? "PASS" : "FAIL"} ${name}${info ? " — " + info : ""}`); };
fs.mkdirSync("tests/out", { recursive: true });
const pdf = "tests/out/test-brief.pdf";
fs.writeFileSync(pdf, "%PDF-1.4\n1 0 obj<</Type/Catalog/Pages 2 0 R>>endobj 2 0 obj<</Type/Pages/Kids[3 0 R]/Count 1>>endobj 3 0 obj<</Type/Page/Parent 2 0 R/MediaBox[0 0 200 200]>>endobj\ntrailer<</Root 1 0 R>>\n%%EOF\n");
const img = "og-image.png";
const PAGES = ["/", "/about", "/services", "/portfolio", "/ugc-studio", "/brand-collaborations", "/media-kit", "/work-with-me", "/contact", "/admin"];

// ---- 1. unauthenticated API ----
const anon = await pwRequest.newContext({ baseURL: BASE, extraHTTPHeaders: { origin: BASE } });
for (const [m, u, d] of [["get", "/api/admin/data"], ["post", "/api/admin/portfolio", { title: "x" }], ["put", "/api/admin/settings", { whatsapp: "1" }], ["delete", "/api/admin/portfolio/PO-1"], ["get", "/api/admin/file?id=F-1"], ["post", "/api/admin/upload", { type: "blob.generate-client-token", payload: { pathname: "sd/media/x.png" } }], ["post", "/api/admin/file", { pathname: "sd/media/x" }]]) {
  const r = await anon[m](u, d ? { data: d } : {});
  ok(`unauth ${m.toUpperCase()} ${u} rejected`, r.status() === 401, String(r.status()));
}
const cross = await (await pwRequest.newContext({ baseURL: BASE, extraHTTPHeaders: { origin: "https://evil.example" } })).post("/api/auth/login", { data: { pin: PIN } });
ok("cross-origin login rejected", cross.status() === 403, String(cross.status()));
const mk = await anon.get("/api/mediakit?t=forged.token");
ok("forged media kit link rejected", mk.status() === 403, String(mk.status()));

// ---- 2. desktop admin ----
const dB = await chromium.launch();
const dctx = await dB.newContext({ viewport: { width: 1440, height: 900 } });
const d = await dctx.newPage();
const derr = []; d.on("pageerror", (e) => derr.push(e.message));
await d.goto(BASE + "/admin");
await d.fill("#pin", "11112222"); await d.click("#loginForm button");
await d.waitForFunction(() => document.querySelector("#loginMsg").textContent.length > 0);
ok("wrong PIN rejected", (await d.textContent("#loginMsg")).includes("Incorrect") && !(await d.isVisible("#app")));
await d.fill("#pin", PIN); await d.click("#loginForm button");
await d.waitForSelector("#app:not([hidden])", { timeout: 15000 });
ok("admin login works", await d.isVisible("#app"));
const cookies = await dctx.cookies();
const sc = cookies.find((c) => c.name === "sd_admin");
ok("session cookie httpOnly+secure", sc && sc.httpOnly && sc.secure, sc ? `${sc.sameSite}` : "missing");

// portfolio upload
await d.click('#side button[data-v=portfolio]'); await d.click("[data-act=new]");
await d.fill("#fld-title", "E2E Test Item"); await d.fill("#fld-brand", "E2E Brand"); await d.selectOption("#fld-category", "travel");
await d.setInputFiles('input[data-up=media]', img);
await d.waitForFunction(() => /Uploaded/.test(document.querySelector('[data-upnote=media]').textContent) || /failed/.test(document.querySelector('[data-upnote=media]').textContent), null, { timeout: 60000 });
ok("admin portfolio image upload", /Uploaded/.test(await d.textContent("[data-upnote=media]")), await d.textContent("[data-upnote=media]"));
await d.check("[name=published]"); await d.click("#edForm button[type=submit]");
await d.waitForSelector("#drawer[hidden]", { state: "attached" }); await d.waitForTimeout(500);
// media kit upload
await d.click('#side button[data-v=mediakit]');
await d.setInputFiles('input[data-up=mediaKitFile]', pdf);
await d.waitForFunction(() => /Uploaded|failed/.test(document.querySelector('[data-upnote=mediaKitFile]').textContent), null, { timeout: 60000 });
ok("admin media kit upload", /Uploaded/.test(await d.textContent("[data-upnote=mediaKitFile]")));
await d.click("#mkForm button[type=submit]"); await d.waitForTimeout(1500);

// ---- 3. iPhone WebKit public ----
const mB = await webkit.launch();
const mctx = await mB.newContext({ ...devices["iPhone 14"], viewport: { width: 375, height: 812 }, acceptDownloads: true });
const p = await mctx.newPage();
const perr = []; p.on("pageerror", (e) => perr.push(e.message));
for (const u of PAGES) {
  await p.goto(BASE + u, { waitUntil: "networkidle" });
  const sw = await p.evaluate(() => document.documentElement.scrollWidth);
  ok(`375px no overflow ${u}`, sw <= 375, `scrollWidth ${sw}`);
}
await p.goto(BASE + "/", { waitUntil: "networkidle" });
const hero = await p.evaluate(() => ({ h1: document.querySelector("h1").innerText.replace(/\s+/g, " ").trim(), ctas: [...document.querySelectorAll(".hero .btn")].map((a) => a.textContent.trim()), tag: document.querySelector(".hero__tag").textContent.trim() }));
ok("hero copy + CTAs exact", hero.h1 === "Creating Stories That Make Brands Unforgettable." && hero.ctas.join("|") === "Explore My Work|Collaborate With Me|Request Media Kit" && hero.tag === "Where Creativity Meets Brand Identity.", JSON.stringify(hero));
await p.goto(BASE + "/portfolio", { waitUntil: "networkidle" });
await p.waitForSelector(".card", { timeout: 15000 }).catch(() => {});
const cardsAll = await p.locator(".card").count();
await p.evaluate(() => document.querySelector(".card")?.scrollIntoView({ block: "center" }));
const imgOk = await p.waitForFunction(() => { const i = document.querySelector(".card img"); return i && i.complete && i.naturalWidth > 0; }, null, { timeout: 15000 }).then(() => true).catch(() => false);
await p.evaluate(() => scrollTo(0, 0));
await p.click("[data-filter=beauty-wellness]"); const cardsBeauty = await p.locator(".card").count();
await p.click("[data-filter=travel]"); const cardsTravel = await p.locator(".card").count();
ok("admin upload appears on public portfolio", cardsAll >= 1 && imgOk, `cards ${cardsAll}, image loaded ${imgOk}`);
ok("portfolio filter works", cardsBeauty === 0 && cardsTravel >= 1, `beauty ${cardsBeauty}, travel ${cardsTravel}`);
await p.click(".card"); ok("portfolio item opens", await p.isVisible("#modal"));

async function submitForm(path, kind, fill, withFile) {
  await p.goto(BASE + path, { waitUntil: "networkidle" });
  const f = `form[data-kind=${kind}]`;
  for (const [n, v] of Object.entries(fill)) {
    const el = p.locator(`${f} [name=${n}]`).first();
    const tag = await el.evaluate((e) => e.tagName + (e.type || ""));
    if (tag.startsWith("SELECT")) await el.selectOption({ index: 1 }); else if (tag === "INPUTcheckbox") await el.check({ force: true }); else await el.fill(v);
  }
  if (withFile) await p.setInputFiles(`${f} input[type=file]`, pdf);
  await p.click(`${f} button[type=submit]`);
  await p.waitForSelector(`${f} .thanks, ${f} .form__status.err`, { timeout: 60000 });
  const txt = await p.textContent(f);
  const ref = (txt.match(/Reference ([A-Z]+-\d{8}-[0-9A-F]{6})/) || [])[1];
  return { ref, txt };
}
const c1 = await submitForm("/work-with-me", "collab", { contactPerson: "E2E Tester", brand: "E2E Brand Co", website: "https://example.com", instagram: "@e2e", phone: "9000000000", email: "e2e@example.com", industry: "x", collabType: "x", product: "Test product", videosRequired: "3", usage: "Website, 6 months", contentMode: "x", exclusivity: "None", budget: "Test", deliveryDate: "2027-01-15", additional: "Automated test — delete" }, true);
ok("brand collaboration form + brief upload", !!c1.ref, c1.ref || c1.txt.slice(-120));
const c2 = await submitForm("/ugc-studio", "ugc", { name: "E2E Tester", brand: "E2E UGC", email: "e2e@example.com", phone: "9000000000", product: "Test", contentTypes: "x", videosRequired: "2" }, true);
ok("UGC form + upload", !!c2.ref, c2.ref || c2.txt.slice(-120));
const c3 = await submitForm("/contact", "contact", { name: "E2E Tester", email: "e2e@example.com", message: "Automated test" }, false);
ok("contact form", !!c3.ref, c3.ref || "");
const c4 = await submitForm("/media-kit", "mediakit", { name: "E2E Tester", brand: "E2E Media", email: "e2e@example.com" }, false);
ok("media kit request", !!c4.ref, c4.ref || "");
const dl = await p.getAttribute("[data-mk-download]", "href").catch(() => null);
let dlOk = false;
if (dl) { const r = await mctx.request.get(BASE + dl); dlOk = r.status() === 200 && /pdf/.test(r.headers()["content-type"] || "") && (await r.body()).slice(0, 5).toString() === "%PDF-"; }
ok("media kit download", dlOk, dl ? "link issued" : "no link");
ok("no JS errors (iPhone)", perr.length === 0, perr.join(" | "));

// ---- 4. admin sees enquiries + attachment download ----
const data = await (await dctx.request.get(BASE + "/api/admin/data")).json();
const refs = [c1.ref, c2.ref, c3.ref, c4.ref].filter(Boolean);
const enq = data.enquiries.filter((x) => refs.includes(x.id));
ok("enquiries recorded in admin", enq.length === refs.length && refs.length === 4, `${enq.length}/4`);
const att = enq.find((x) => x.id === c1.ref)?.attachments?.[0];
let attOk = false;
if (att) { const r = await dctx.request.get(`${BASE}/api/admin/file?id=${att.id}`); attOk = r.status() === 200 && (await r.body()).slice(0, 5).toString() === "%PDF-"; }
ok("campaign brief downloadable in admin", attOk, att ? att.name : "no attachment");
ok("collab fields stored", enq.find((x) => x.id === c1.ref)?.fields?.exclusivity === "None");
const anonFile = att ? (await anon.get(`/api/media?id=${att.id}`)).status() : 0;
ok("private brief not served publicly", anonFile === 404, String(anonFile));
await d.reload(); await d.waitForSelector("#app:not([hidden])");
await d.click('#side button[data-v=enquiries]');
ok("admin UI lists enquiries", (await d.locator(".row").count()) >= 4);
ok("no JS errors (desktop)", derr.length === 0, derr.join(" | "));

// ---- 5. cleanup ----
const H = { origin: BASE };
for (const x of data.enquiries.filter((e) => refs.includes(e.id) || /e2e@example\.com/.test(e.fields?.email || ""))) await dctx.request.delete(`${BASE}/api/admin/enquiries/${x.id}`, { headers: H });
for (const x of data.portfolio.filter((e) => e.title === "E2E Test Item")) await dctx.request.delete(`${BASE}/api/admin/portfolio/${x.id}`, { headers: H });
if (data.settings.mediaKitFile) await dctx.request.delete(`${BASE}/api/admin/file?id=${data.settings.mediaKitFile}`, { headers: H });
await dctx.request.put(`${BASE}/api/admin/settings`, { headers: H, data: { mediaKitFile: "" } });
const after = await (await dctx.request.get(BASE + "/api/admin/data")).json();
ok("cleanup: no test records left", after.enquiries.length === 0 && after.portfolio.length === 0 && after.files.length === 0 && !after.settings.mediaKitFile, `enq ${after.enquiries.length}, portfolio ${after.portfolio.length}, files ${after.files.length}`);
await d.click("#logout"); await d.waitForTimeout(800);
ok("logout clears session", (await dctx.request.get(BASE + "/api/admin/data")).status() === 401);
await dB.close(); await mB.close();
fs.writeFileSync("tests/out/results.json", JSON.stringify(results, null, 2));
const failed = results.filter((r) => !r.pass);
console.log(`\n${results.length - failed.length}/${results.length} passed`);
process.exit(failed.length ? 1 : 0);
