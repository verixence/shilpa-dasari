// Private Vercel Blob store as a tiny JSON document database + file storage.
// All blobs are private; public media is streamed through /api/media.
const DATA = "sd/data/";
let mem = null;
const memory = () => process.env.SD_MEMORY === "1";

export const EMPTY = {
  settings: {},
  enquiries: [],
  portfolio: [],
  collaborations: [],
  deliverables: [],
  calendar: [],
  payments: [],
  testimonials: [],
  files: [],
  authMeta: { fails: 0, lockedUntil: 0 },
};

async function sdk() { return import("@vercel/blob"); }

// opts.cache = true allows the Blob CDN cache (public content reads). Default false = strongly consistent (admin read-modify-write).
export async function read(key, opts = {}) {
  if (memory()) { mem ||= structuredClone(EMPTY); return structuredClone(mem[key] ?? EMPTY[key]); }
  const { get } = await sdk();
  try {
    const r = await get(DATA + key + ".json", { access: "private", useCache: !!opts.cache });
    if (!r || r.statusCode !== 200 || !r.stream) return structuredClone(EMPTY[key]);
    const text = await new Response(r.stream).text();
    return text ? JSON.parse(text) : structuredClone(EMPTY[key]);
  } catch (e) {
    if (e && (e.name === "BlobNotFoundError" || e.status === 404 || /not found/i.test(e.message || ""))) return structuredClone(EMPTY[key]);
    throw e;
  }
}

export async function write(key, value) {
  if (memory()) { mem ||= structuredClone(EMPTY); mem[key] = structuredClone(value); return value; }
  const { put } = await sdk();
  await put(DATA + key + ".json", JSON.stringify(value), {
    access: "private", addRandomSuffix: false, allowOverwrite: true, contentType: "application/json", cacheControlMaxAge: 60,
  });
  return value;
}

export async function update(key, fn) {
  const cur = await read(key);
  const next = await fn(cur);
  await write(key, next);
  return next;
}

export async function headBlob(pathname) {
  if (memory()) return { pathname, size: 1, contentType: "application/octet-stream" };
  const { head } = await sdk();
  try { return await head(pathname); } catch { return null; }
}

export async function delBlobs(pathnames) {
  const list = pathnames.filter(Boolean);
  if (!list.length || memory()) return;
  const { del } = await sdk();
  await del(list);
}

export async function getBlob(pathname, headers) {
  const { get } = await sdk();
  return get(pathname, { access: "private", headers });
}
