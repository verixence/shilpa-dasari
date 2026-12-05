// Media drop-in pipeline. Converts photos/videos into self-hosted AVIF/WebP + MP4/WebM loops and
// writes media/manifest.json, which feeds the WebGL hero, gallery, 3D carousel and reel player.
//
//   node scripts/ingest-media.mjs --placeholders ../placeholder-src   (generic preview imagery)
//   node scripts/ingest-media.mjs --instagram ../ig-raw               (her approved Instagram export)
//   node scripts/ingest-media.mjs --dir ./incoming                    (any folder; optional <name>.json sidecars)
//   add --replace-placeholders to drop placeholder items once real media exists.
import fs from "node:fs";
import path from "node:path";
import { execFileSync } from "node:child_process";
import sharp from "sharp";

const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), "..");
const OUT = path.join(root, "media");
const MAN = path.join(OUT, "manifest.json");
const args = process.argv.slice(2);
const opt = (k) => { const i = args.indexOf(k); return i >= 0 ? args[i + 1] : null; };
fs.mkdirSync(OUT, { recursive: true });
const manifest = fs.existsSync(MAN) ? JSON.parse(fs.readFileSync(MAN, "utf8")) : { version: 1, profile: { handle: "shilpa_dasari", url: "https://www.instagram.com/shilpa_dasari/", bio: "", highlights: [] }, items: [] };
const IMG = /\.(jpe?g|png|webp|avif|heic|tiff?)$/i, VID = /\.(mp4|mov|m4v|webm)$/i;
const slug = (s) => String(s).toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 48);

async function image(src, id) {
  const meta = await sharp(src).rotate().metadata();
  const out = { w: meta.width, h: meta.height };
  for (const w of [800, 1600]) {
    const p = sharp(src).rotate().resize({ width: Math.min(w, meta.width), withoutEnlargement: true });
    await p.clone().avif({ quality: 52, effort: 5 }).toFile(path.join(OUT, `${id}-${w}.avif`));
    await p.clone().webp({ quality: 74 }).toFile(path.join(OUT, `${id}-${w}.webp`));
  }
  return { ...out, avif: [`/media/${id}-800.avif`, `/media/${id}-1600.avif`], webp: [`/media/${id}-800.webp`, `/media/${id}-1600.webp`] };
}
function ff(a) { execFileSync("ffmpeg", ["-y", "-loglevel", "error", ...a], { stdio: "inherit" }); }
function video(src, id, { fromStill = false } = {}) {
  const vf = fromStill
    ? "scale=1080:1920:force_original_aspect_ratio=increase,crop=1080:1920,zoompan=z='min(zoom+0.0009,1.12)':d=180:s=720x1280:fps=30,format=yuv420p"
    : "scale=720:1280:force_original_aspect_ratio=increase,crop=720:1280,fps=30,format=yuv420p";
  const inp = fromStill ? ["-loop", "1", "-i", src, "-t", "6"] : ["-i", src, "-t", "20"];
  ff([...inp, "-vf", vf, "-an", "-c:v", "libx264", "-preset", "slow", "-crf", "28", "-movflags", "+faststart", path.join(OUT, `${id}.mp4`)]);
  ff(["-i", path.join(OUT, `${id}.mp4`), "-c:v", "libvpx-vp9", "-b:v", "0", "-crf", "40", "-row-mt", "1", "-an", path.join(OUT, `${id}.webm`)]);
  ff(["-i", path.join(OUT, `${id}.mp4`), "-frames:v", "1", "-vf", "scale=540:-2", path.join(OUT, `${id}-poster.jpg`)]);
  execFileSync("node", ["-e", `require("sharp")("${path.join(OUT, `${id}-poster.jpg`)}").webp({quality:70}).toFile("${path.join(OUT, `${id}-poster.webp`)}").then(()=>require("fs").unlinkSync("${path.join(OUT, `${id}-poster.jpg`)}"))`], { cwd: root });
  return { mp4: `/media/${id}.mp4`, webm: `/media/${id}.webm`, poster: `/media/${id}-poster.webp`, w: 720, h: 1280 };
}
function upsert(item) { manifest.items = manifest.items.filter((x) => x.id !== item.id); manifest.items.push(item); console.log("✓", item.id, item.kind); }

if (opt("--placeholders")) {
  const dir = path.resolve(opt("--placeholders"));
  const meta = JSON.parse(fs.readFileSync(path.join(dir, "meta.json"), "utf8"));
  for (const f of fs.readdirSync(dir).filter((f) => IMG.test(f))) {
    const key = f.replace(/\.[^.]+$/, ""), m = meta[key] || {};
    upsert({ id: `ph-${key}`, kind: "image", placeholder: true, category: m.category || "", alt: m.alt || "", caption: m.caption || "", image: await image(path.join(dir, f), `ph-${key}`) });
  }
  for (const key of meta._loops || []) {
    const f = fs.readdirSync(dir).find((x) => x.startsWith(key + "."));
    upsert({ id: `ph-loop-${key}`, kind: "video", placeholder: true, category: "cinematic-reels", alt: (meta[key] || {}).alt || "", caption: (meta[key] || {}).caption || "", video: video(path.join(dir, f), `ph-loop-${key}`, { fromStill: true }) });
  }
}

if (opt("--instagram") || opt("--dir")) {
  const dir = path.resolve(opt("--instagram") || opt("--dir"));
  const ig = fs.existsSync(path.join(dir, "manifest.json")) ? JSON.parse(fs.readFileSync(path.join(dir, "manifest.json"), "utf8")) : null;
  if (ig && ig.profile) Object.assign(manifest.profile, { bio: ig.profile.bio || ig.bio || manifest.profile.bio, highlights: ig.profile.highlights || ig.highlights || manifest.profile.highlights });
  const posts = ig ? (ig.posts || ig.items || []) : fs.readdirSync(dir).filter((f) => IMG.test(f) || VID.test(f)).map((f) => ({ files: [f], ...(fs.existsSync(path.join(dir, f.replace(/\.[^.]+$/, ".json"))) ? JSON.parse(fs.readFileSync(path.join(dir, f.replace(/\.[^.]+$/, ".json")), "utf8")) : {}) }));
  for (const [i, p] of posts.entries()) {
    const files = (p.files || p.media || []).map((x) => (typeof x === "string" ? x : x.path || x.file)).filter(Boolean).map((x) => path.resolve(dir, x)).filter((x) => fs.existsSync(x));
    if (!files.length) { console.warn("skip (no local media):", p.permalink || p.shortcode || i); continue; }
    const id = "ig-" + slug(p.shortcode || p.id || path.basename(files[0]).replace(/\.[^.]+$/, "") || i);
    const base = { placeholder: false, category: p.category || "", caption: p.caption || "", alt: p.alt || (p.caption || "").slice(0, 120), permalink: p.permalink || p.url || "", date: p.date || p.taken_at || "",
      brands: p.taggedBrands || p.brands || [], paidPartnership: !!(p.paidPartnership || p.paid_partnership), source: "instagram" };
    const v = files.find((f) => VID.test(f));
    if (v) upsert({ id, kind: "video", ...base, video: video(v, id) });
    else upsert({ id, kind: "image", ...base, image: await image(files[0], id) });
  }
}
if (args.includes("--replace-placeholders") && manifest.items.some((x) => !x.placeholder)) manifest.items = manifest.items.filter((x) => !x.placeholder);
manifest.updatedAt = new Date().toISOString();
fs.writeFileSync(MAN, JSON.stringify(manifest, null, 2));
console.log("manifest:", manifest.items.length, "items");
