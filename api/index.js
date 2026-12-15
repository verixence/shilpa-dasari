import { Readable } from "node:stream";
const PUB = { cache: true };
const LOCK_MS = 5 * 60 * 1000;
let AUTH_META = { fails: 0, lockedUntil: 0 };
import { send, readBody, verifyPin, setSession, clearSession, isAdmin, originOk, newId, clean, httpErr, signToken, verifyToken } from "./_lib/core.js";
import { read, write, update, headBlob, delBlobs, getBlob } from "./_lib/store.js";

// One serverless function for every route (keeps the project far below the Hobby function limit).
const COLLECTIONS = ["enquiries", "portfolio", "collaborations", "deliverables", "calendar", "payments", "testimonials"];
const PORTFOLIO_CATS = ["brand-campaigns", "ugc-videos", "fashion-lifestyle", "beauty-wellness", "food-hospitality", "product-photography", "travel", "cinematic-reels"];
const ENQUIRY_KINDS = ["collab", "ugc", "contact", "mediakit"];
const PUBLIC_UPLOAD_TYPES = [
  "application/pdf", "application/msword", "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  "application/vnd.ms-powerpoint", "application/vnd.openxmlformats-officedocument.presentationml.presentation",
  "image/jpeg", "image/png", "image/webp", "application/zip", "text/plain",
];
const SETTINGS_KEYS = ["whatsapp", "email", "instagram", "facebook", "youtube", "linkedin", "threads", "x", "pinterest", "ga4Id",
  "heroImage", "heroVideo", "portrait", "aboutBio", "mediaKitIntro", "mediaKitFile", "mediaKitInstant",
  "followers", "avgReach", "engagement", "demographics", "statsAsOf", "statsVerified", "photos"];

function route(req) {
  const url = new URL(req.url, "http://x");
  let r = url.searchParams.get("r") || url.pathname.replace(/^\/api\/?/, "").replace(/^index\/?/, "");
  r = r.replace(/^\/+|\/+$/g, "");
  return { r, q: Object.fromEntries(url.searchParams) };
}

const fileUrl = (id) => `/api/media?id=${encodeURIComponent(id)}`;

function publicFile(files, id) {
  const f = id && files.find((x) => x.id === id && x.scope === "public");
  return f ? { id: f.id, url: fileUrl(f.id), type: f.type, name: f.name } : null;
}

async function publicSiteDefaults() { return publicSiteFrom([{}, [], [], [], []]); }
async function publicSite() {
  return publicSiteFrom(await Promise.all([
    read("settings", PUB), read("portfolio", PUB), read("collaborations", PUB), read("testimonials", PUB), read("files", PUB),
  ]));
}
function publicSiteFrom([settings, portfolio, collaborations, testimonials, files]) {
  const media = (ids) => (Array.isArray(ids) ? ids : []).map((id) => publicFile(files, id)).filter(Boolean);
  const s = settings || {};
  return {
    settings: {
      whatsapp: s.whatsapp || "", email: s.email || "", instagram: s.instagram || "https://www.instagram.com/shilpa_dasari/",
      facebook: s.facebook || "", youtube: s.youtube || "", linkedin: s.linkedin || "", threads: s.threads || "", x: s.x || "", pinterest: s.pinterest || "",
      ga4Id: s.ga4Id || process.env.GA4_ID || "", aboutBio: s.aboutBio || "", mediaKitIntro: s.mediaKitIntro || "",
      heroImage: publicFile(files, s.heroImage), heroVideo: publicFile(files, s.heroVideo), portrait: publicFile(files, s.portrait),
      photos: media(s.photos),
      stats: s.statsVerified ? { followers: s.followers || "", avgReach: s.avgReach || "", engagement: s.engagement || "", demographics: s.demographics || "", asOf: s.statsAsOf || "" } : null,
      mediaKitAvailable: !!s.mediaKitFile,
    },
    portfolio: portfolio.filter((p) => p.published).sort((a, b) => (Number(b.featured) - Number(a.featured)) || String(b.createdAt).localeCompare(String(a.createdAt))).map((p) => ({
      id: p.id, title: p.title, brand: p.brand, category: p.category, objective: p.objective, description: p.description, results: p.results,
      reelUrl: p.reelUrl, videoUrl: p.videoUrl, featured: !!p.featured, media: media(p.media),
    })),
    collaborations: collaborations.filter((c) => c.showcase).map((c) => ({
      id: c.id, brand: c.brand, category: c.category, highlights: c.highlights, verifiedStats: c.verifiedStats, videoUrl: c.videoUrl,
      logo: publicFile(files, c.logo), photos: media(c.photos),
    })),
    testimonials: testimonials.filter((t) => t.approved).map((t) => ({ id: t.id, quote: t.quote, author: t.author, role: t.role, brand: t.brand })),
  };
}

async function streamMedia(req, res, f, attachment) {
  const range = req.headers.range;
  const r = await getBlob(f.pathname, range ? { range } : undefined);
  if (!r || !r.stream) return send(res, 404, { error: "Not found" });
  const h = r.headers;
  res.statusCode = h.get("content-range") ? 206 : 200;
  res.setHeader("Content-Type", f.type || h.get("content-type") || "application/octet-stream");
  for (const k of ["content-length", "content-range", "etag", "last-modified"]) if (h.get(k)) res.setHeader(k, h.get(k));
  res.setHeader("Accept-Ranges", "bytes");
  res.setHeader("X-Content-Type-Options", "nosniff");
  if (attachment) {
    res.setHeader("Cache-Control", "private, no-store");
    res.setHeader("Content-Disposition", `attachment; filename="${String(f.name || "file").replace(/[^\w.\- ]+/g, "_")}"`);
  } else {
    res.setHeader("Cache-Control", "public, max-age=3600, s-maxage=86400, stale-while-revalidate=604800");
  }
  Readable.fromWeb(r.stream).pipe(res);
}

// Client uploads go straight from the browser to the private Blob store; the function only issues a scoped token.
async function blobUpload(req, res, body, scope) {
  const { handleUpload } = await import("@vercel/blob/client");
  const json = await handleUpload({
    body, request: req,
    onBeforeGenerateToken: async (pathname) => {
      if (scope === "public-inbox") {
        if (!/^sd\/inbox\/[\w.\-]+$/.test(pathname)) throw httpErr(400, "Invalid upload path");
        return { allowedContentTypes: PUBLIC_UPLOAD_TYPES, maximumSizeInBytes: 15 * 1024 * 1024, addRandomSuffix: true, validUntil: Date.now() + 10 * 60 * 1000 };
      }
      if (!/^sd\/(media|private)\/[\w.\-]+$/.test(pathname)) throw httpErr(400, "Invalid upload path");
      return { maximumSizeInBytes: 250 * 1024 * 1024, addRandomSuffix: true, validUntil: Date.now() + 30 * 60 * 1000 };
    },
    onUploadCompleted: async () => {},
  });
  send(res, 200, json);
}

async function registerFile({ pathname, name, type, scope }) {
  pathname = clean(pathname, 400);
  const meta = await headBlob(pathname);
  if (!meta) throw httpErr(400, "Upload not found");
  const f = { id: newId("F"), pathname, name: clean(name, 160) || pathname.split("/").pop(), type: clean(type, 120) || meta.contentType, size: meta.size, scope, createdAt: new Date().toISOString() };
  await update("files", (list) => [f, ...list]);
  return f;
}

function enquiryFrom(body) {
  const kind = ENQUIRY_KINDS.includes(body.kind) ? body.kind : "contact";
  const fields = {};
  for (const [k, v] of Object.entries(body.fields || {})) {
    if (!/^[a-zA-Z][\w]{0,40}$/.test(k)) continue;
    fields[k] = clean(v, k === "details" || k === "message" || k === "additional" || k === "product" ? 4000 : 600);
  }
  const name = fields.contactPerson || fields.name || "";
  const email = fields.email || "";
  const phone = fields.phone || "";
  if (!name) throw httpErr(400, "Please add your name.");
  if (!email && !phone) throw httpErr(400, "Please add an email or contact number.");
  if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) throw httpErr(400, "Please check the email address.");
  return { kind, fields };
}

async function deleteRecordFiles(record) {
  const ids = [];
  const walk = (v) => { if (typeof v === "string" && /^F-\d{8}-[0-9A-F]{6}$/.test(v)) ids.push(v); else if (Array.isArray(v)) v.forEach(walk); else if (v && typeof v === "object") Object.values(v).forEach(walk); };
  walk(record);
  if (!ids.length) return;
  const files = await read("files");
  const gone = files.filter((f) => ids.includes(f.id));
  await delBlobs(gone.map((f) => f.pathname));
  await write("files", files.filter((f) => !ids.includes(f.id)));
}

const NUMERIC = new Set(["amount", "videosRequired"]);
function cleanItem(obj) {
  const out = {};
  for (const [k, v] of Object.entries(obj || {})) {
    if (!/^[a-zA-Z][\w]{0,40}$/.test(k) || ["id", "createdAt"].includes(k)) continue;
    out[k] = NUMERIC.has(k) && v !== "" ? Number(v) || 0 : clean(v, 8000);
  }
  return out;
}

async function handler(req, res) {
  const { r, q } = route(req);
  const m = req.method;

  // ---------- public ----------
  if (r === "site" && m === "GET") {
    try { return send(res, 200, await publicSite(), { "Cache-Control": "public, max-age=0, s-maxage=60, stale-while-revalidate=86400", "CDN-Cache-Control": "public, s-maxage=60, stale-while-revalidate=86400" }); }
    catch (e) {
      console.error("[api/site] storage unavailable, serving built-in defaults:", e?.name || "", e?.message || e);
      return send(res, 200, { ...(await publicSiteDefaults()), degraded: true }, { "Cache-Control": "public, max-age=0, s-maxage=30", "CDN-Cache-Control": "public, s-maxage=30" });
    }
  }
  if (r === "media" && m === "GET") {
    const files = await read("files", PUB);
    const f = files.find((x) => x.id === q.id && x.scope === "public");
    if (!f) return send(res, 404, { error: "Not found" });
    return streamMedia(req, res, f, false);
  }
  if (r === "upload" && m === "POST") {
    const body = await readBody(req);
    if (body.type === "blob.upload-completed") return blobUpload(req, res, body, "public-inbox");
    if (!originOk(req)) return send(res, 403, { error: "Forbidden" });
    return blobUpload(req, res, body, "public-inbox");
  }
  if (r === "enquiry" && m === "POST") {
    if (!originOk(req)) return send(res, 403, { error: "Forbidden" });
    const body = await readBody(req);
    if (body.company_url) return send(res, 200, { ok: true }); // honeypot
    const { kind, fields } = enquiryFrom(body);
    const attachments = [];
    for (const u of (Array.isArray(body.uploads) ? body.uploads : []).slice(0, 3)) {
      if (!/^sd\/inbox\//.test(String(u.pathname || ""))) continue;
      const f = await registerFile({ ...u, scope: "private" });
      attachments.push({ id: f.id, name: f.name, size: f.size });
    }
    const rec = { id: newId(kind === "mediakit" ? "MK" : kind === "ugc" ? "UGC" : kind === "collab" ? "BC" : "CT"), kind, fields, attachments, status: "new", notes: "", createdAt: new Date().toISOString() };
    await update("enquiries", (list) => [rec, ...list]);
    const out = { ok: true, id: rec.id };
    if (kind === "mediakit") {
      const s = await read("settings");
      if (s.mediaKitFile && s.mediaKitInstant !== false) out.download = `/api/mediakit?t=${encodeURIComponent(signToken({ k: "mk", f: s.mediaKitFile, exp: Date.now() + 60 * 60 * 1000 }))}`;
    }
    return send(res, 200, out);
  }
  if (r === "mediakit" && m === "GET") {
    const t = verifyToken(q.t);
    if (!t || t.k !== "mk") return send(res, 403, { error: "This download link has expired. Please request the media kit again." });
    const files = await read("files");
    const f = files.find((x) => x.id === t.f);
    if (!f) return send(res, 404, { error: "Media kit not available" });
    return streamMedia(req, res, f, true);
  }

  // ---------- auth ----------
  if (r === "auth/login" && m === "POST") {
    if (!originOk(req)) return send(res, 403, { error: "Forbidden" });
    const body = await readBody(req, 10_000);
    // Lockout counters are in memory per function instance (best-effort), never in Blob. Trade-off: reset on cold start / not shared across instances;
    // failed attempts also get an exponential delay.
    if (AUTH_META.lockedUntil > Date.now()) return send(res, 429, { error: "Too many attempts. Try again in a few minutes." });
    if (!verifyPin(String(body.pin || ""))) {
      const fails = (AUTH_META.fails || 0) + 1;
      AUTH_META = fails >= 5 ? { fails: 0, lockedUntil: Date.now() + LOCK_MS } : { fails, lockedUntil: 0 };
      await new Promise((ok) => setTimeout(ok, Math.min(4000, 300 * 2 ** Math.max(0, fails - 2))));
      return send(res, 401, { error: "Incorrect PIN." });
    }
    AUTH_META = { fails: 0, lockedUntil: 0 };
    setSession(res);
    return send(res, 200, { ok: true });
  }
  if (r === "auth/logout" && m === "POST") { clearSession(res); return send(res, 200, { ok: true }); }
  if (r === "auth/session" && m === "GET") return send(res, 200, { ok: isAdmin(req) });

  // ---------- admin (session required) ----------
  if (r.startsWith("admin/")) {
    const body = m === "GET" || m === "DELETE" ? {} : await readBody(req);
    if (r === "admin/upload" && m === "POST" && body.type === "blob.upload-completed") return blobUpload(req, res, body, "admin");
    if (!isAdmin(req)) return send(res, 401, { error: "Unauthorized" });
    if (m !== "GET" && !originOk(req)) return send(res, 403, { error: "Forbidden" });
    const sub = r.slice(6);

    if (sub === "data" && m === "GET") {
      const keys = [...COLLECTIONS, "settings", "files"];
      const vals = await Promise.all(keys.map(read));
      return send(res, 200, Object.fromEntries(keys.map((k, i) => [k, vals[i]])));
    }
    if (sub === "upload" && m === "POST") return blobUpload(req, res, body, "admin");
    if (sub === "file" && m === "POST") {
      const scope = body.scope === "public" ? "public" : "private";
      if (scope === "public" && !/^sd\/media\//.test(String(body.pathname))) throw httpErr(400, "Invalid path");
      if (scope === "private" && !/^sd\/private\//.test(String(body.pathname))) throw httpErr(400, "Invalid path");
      return send(res, 200, { ok: true, file: await registerFile({ ...body, scope }) });
    }
    if (sub === "file" && m === "GET") {
      const f = (await read("files")).find((x) => x.id === q.id);
      if (!f) return send(res, 404, { error: "Not found" });
      return streamMedia(req, res, f, true);
    }
    if (sub === "file" && m === "DELETE") {
      await deleteRecordFiles([q.id]);
      return send(res, 200, { ok: true });
    }
    if (sub === "settings" && m === "PUT") {
      const next = await update("settings", (s) => {
        const o = { ...s };
        for (const k of SETTINGS_KEYS) if (k in body) o[k] = typeof body[k] === "boolean" ? body[k] : clean(body[k], 6000);
        return o;
      });
      return send(res, 200, { ok: true, settings: next });
    }
    const [col, id] = sub.split("/");
    if (COLLECTIONS.includes(col)) {
      if (m === "POST") {
        const item = { id: newId(col.slice(0, 2).toUpperCase()), ...cleanItem(body), createdAt: new Date().toISOString() };
        if (col === "portfolio" && item.category && !PORTFOLIO_CATS.includes(item.category)) throw httpErr(400, "Unknown category");
        await update(col, (list) => [item, ...list]);
        return send(res, 200, { ok: true, item });
      }
      if (m === "PUT" && id) {
        let found = null;
        await update(col, (list) => list.map((x) => (x.id === id ? (found = { ...x, ...cleanItem(body), updatedAt: new Date().toISOString() }) : x)));
        if (!found) return send(res, 404, { error: "Not found" });
        return send(res, 200, { ok: true, item: found });
      }
      if (m === "DELETE" && id) {
        const list = await read(col);
        const item = list.find((x) => x.id === id);
        if (!item) return send(res, 404, { error: "Not found" });
        if (q.keepFiles !== "1") await deleteRecordFiles(item);
        await write(col, list.filter((x) => x.id !== id));
        return send(res, 200, { ok: true });
      }
    }
    return send(res, 404, { error: "Not found" });
  }
  return send(res, 404, { error: "Not found" });
}

export default async function (req, res) {
  try {
    await handler(req, res);
  } catch (e) {
    const status = e.status && e.status >= 400 && e.status < 600 ? e.status : 500;
    if (status === 500) console.error(e);
    if (!res.headersSent) send(res, status, { error: status === 500 ? "Something went wrong. Please try again." : e.message });
  }
}
