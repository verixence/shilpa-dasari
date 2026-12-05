import crypto from "node:crypto";

const COOKIE = "sd_admin";
const SESSION_MS = 12 * 60 * 60 * 1000;

export function send(res, status, body, extraHeaders = {}) {
  res.statusCode = status;
  res.setHeader("Content-Type", "application/json; charset=utf-8");
  res.setHeader("Cache-Control", "no-store");
  for (const [k, v] of Object.entries(extraHeaders)) res.setHeader(k, v);
  res.end(JSON.stringify(body));
}

export async function readBody(req, limit = 1_000_000) {
  if (req.body !== undefined && req.body !== null && req.body !== "") {
    const b = req.body;
    if (typeof b === "object" && !Buffer.isBuffer(b)) return b;
    try { return JSON.parse(Buffer.isBuffer(b) ? b.toString("utf8") : b); } catch { return {}; }
  }
  const chunks = [];
  let size = 0;
  for await (const c of req) {
    size += c.length;
    if (size > limit) throw Object.assign(new Error("Body too large"), { status: 413 });
    chunks.push(c);
  }
  if (!chunks.length) return {};
  try { return JSON.parse(Buffer.concat(chunks).toString("utf8")); } catch { return {}; }
}

export function safeEqual(a, b) {
  const x = Buffer.from(String(a));
  const y = Buffer.from(String(b));
  return x.length === y.length && crypto.timingSafeEqual(x, y);
}

function secret() {
  const s = process.env.SESSION_SECRET;
  if (!s || s.length < 32) throw Object.assign(new Error("Server not configured"), { status: 503 });
  return s;
}

export function hmac(data) {
  return crypto.createHmac("sha256", secret()).update(data).digest("base64url");
}

export function signToken(obj) {
  const payload = Buffer.from(JSON.stringify(obj)).toString("base64url");
  return `${payload}.${hmac(payload)}`;
}

export function verifyToken(token) {
  const [payload, sig] = String(token || "").split(".");
  if (!payload || !sig || !safeEqual(sig, hmac(payload))) return null;
  try {
    const data = JSON.parse(Buffer.from(payload, "base64url").toString("utf8"));
    if (!data || !data.exp || data.exp < Date.now()) return null;
    return data;
  } catch { return null; }
}

export function verifyPin(pin) {
  const salt = process.env.ADMIN_PIN_SALT;
  const hash = process.env.ADMIN_PIN_HASH;
  if (!salt || !hash) throw Object.assign(new Error("Server not configured"), { status: 503 });
  if (typeof pin !== "string" || pin.length < 4 || pin.length > 64) return false;
  const computed = crypto.scryptSync(pin, Buffer.from(salt, "hex"), 32).toString("hex");
  return safeEqual(computed, hash);
}

function cookies(req) {
  const out = {};
  String(req.headers.cookie || "").split(";").forEach((p) => {
    const i = p.indexOf("=");
    if (i > 0) out[p.slice(0, i).trim()] = decodeURIComponent(p.slice(i + 1).trim());
  });
  return out;
}

const secure = () => (process.env.VERCEL ? "; Secure" : "");

export function setSession(res) {
  const token = signToken({ v: 1, role: "admin", exp: Date.now() + SESSION_MS });
  res.setHeader("Set-Cookie", `${COOKIE}=${token}; HttpOnly; SameSite=Strict; Path=/; Max-Age=${SESSION_MS / 1000}${secure()}`);
}

export function clearSession(res) {
  res.setHeader("Set-Cookie", `${COOKIE}=; HttpOnly; SameSite=Strict; Path=/; Max-Age=0${secure()}`);
}

export function isAdmin(req) {
  const t = cookies(req)[COOKIE];
  const d = t && verifyToken(t);
  return !!(d && d.role === "admin");
}

export function originOk(req) {
  const host = req.headers["x-forwarded-host"] || req.headers.host;
  const o = req.headers.origin || req.headers.referer;
  if (!o) return false;
  try { return new URL(o).host === host; } catch { return false; }
}

export function newId(prefix) {
  const ist = new Date(Date.now() + 5.5 * 3600 * 1000).toISOString().slice(0, 10).replace(/-/g, "");
  return `${prefix}-${ist}-${crypto.randomBytes(3).toString("hex").toUpperCase()}`;
}

export function clean(v, max = 2000) {
  if (v === undefined || v === null) return "";
  if (Array.isArray(v)) return v.slice(0, 30).map((x) => clean(x, 200)).filter(Boolean);
  if (typeof v === "boolean") return v;
  if (typeof v === "number") return Number.isFinite(v) ? v : "";
  return String(v).replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g, "").trim().slice(0, max);
}

export function httpErr(status, message) {
  return Object.assign(new Error(message), { status });
}
