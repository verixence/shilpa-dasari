// Builds media/manifest.json + self-hosted AVIF/WebP from Shilpa's public Instagram photos
// (collected from public embed pages; credit: the photos belong to her @shilpa_dasari posts).
//   node scripts/build-shilpa-media.mjs ../instagram
// Curation (titles, alt text, categories, tags) lives in CUR below — captions are quoted from the post.
import fs from "node:fs";
import path from "node:path";
import sharp from "sharp";
import { execFileSync } from "node:child_process";

const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), "..");
const SRC = path.resolve(process.argv[2] || path.join(root, "../instagram"));
const OUT = path.join(root, "media");
const P = (c) => `https://www.instagram.com/p/${c}/`, R = (c) => `https://www.instagram.com/reel/${c}/`;
const W = [720, 1440];
const fashion = "fashion-lifestyle";
// n: file number, post: shortcode, primary: shown in portfolio/carousel (array order = display order),
// hero: hero-corridor rank, fy: face position (0 top..1 bottom) so wide crops keep the face, wm: visible photographer mark
const CUR = [
  // ---- portfolio / carousel (24 posts, in display order)
  { n: "28", post: "DGN-kiCTRTo", primary: 1, hero: 1, fy: 0.24, cat: fashion, title: "Tradition never goes out of style", caption: "Tradition never goes out of style", alt: "Shilpa Dasari smiling in a pink silk saree with a ruby-and-diamond necklace in front of a wall of red flowers" },
  { n: "31", post: "DFhWvqKJiCv", primary: 1, hero: 4, fy: 0.36, cat: "travel", title: "Sacred waters, ancient whispers", caption: "Sacred waters, ancient whispers—Kashi’s ghats", place: "Kashi ghats", alt: "Shilpa Dasari seated on a boat in a red embroidered suit with the river ghats behind her" },
  { n: "64", post: "DZR70VAiY6L", primary: 1, hero: 3, fy: 0.26, cat: "travel", title: "From ancient caves to endless skies", caption: "From ancient caves to endless skies, Cappadocia felt like stepping into another world ✨", place: "Cappadocia", alt: "Shilpa Dasari in a lavender tulle gown against a sandstone cave wall" },
  { n: "01", post: "DfPJAYgibRa", primary: 1, hero: 6, fy: 0.12, cat: fashion, title: "Some evenings deserve a little extra elegance.", caption: "Some evenings deserve a little extra elegance. ✨ Draped in burgundy, embracing the art of understated glamour.", alt: "Shilpa Dasari in a burgundy satin halter gown leaning on a glass balustrade in a luxury lobby" },
  { n: "36", post: "DMqYUapTzki", primary: 1, fy: 0.28, wm: 1, cat: fashion, title: "తెలుగు అమ్మాయి", caption: "తెలుగు అమ్మాయి 🪞🪷✨ 📍HOME", alt: "Shilpa Dasari in a teal and purple Kanchi silk saree with gold temple jewellery on a wooden staircase" },
  { n: "55", post: "DUiexoHkkp3", primary: 1, fy: 0.03, cat: fashion, title: "Proof that calm is beautiful", caption: "Proof that calm is beautiful ✨", brands: ["cords_theory"], alt: "Shilpa Dasari in a peach sleeveless dress beside a glass wall and a woven rope hanging" },
  { n: "53", post: "DUIpuAcEvRB", primary: 1, hero: 7, fy: 0.33, cat: "food-hospitality", title: "Soft glam, strong presence", caption: "Soft glam, strong presence 💫", alt: "Shilpa Dasari smiling over a sunset-coloured drink at an elegant restaurant table" },
  { n: "38", post: "DNnfV19JZp9", primary: 1, fy: 0.45, wm: 1, cat: fashion, title: "REGAL AT HOME", caption: "REGAL AT HOME — a living room, a vintage saree, and a queen’s aura ✨", alt: "Shilpa Dasari in a purple silk saree seated beside a vintage telephone in a living room" },
  { n: "13", post: "DgaNl3NEpwr", primary: 1, hero: 8, fy: 0.04, cat: fashion, title: "December, but make it RED.", caption: "December, but make it RED. ❤️", alt: "Shilpa Dasari in a red off-shoulder dress against a white lattice wall" },
  { n: "19", post: "DXi_bKviS2T", primary: 1, hero: 2, fy: 0.4, cat: "travel", title: "Nobody told me India had places this beautiful", caption: "Nobody told me India had places this beautiful 🤩 Taj Lake Palace, Udaipur 🤍", place: "Taj Lake Palace, Udaipur", alt: "Shilpa Dasari in a black dress beside a turquoise pool with white palace architecture behind" },
  { n: "40", post: "DOdhbuYEj0D", primary: 1, fy: 0.3, cat: "travel", title: "Godavari + Sri Rama = Pure Bliss", caption: "Godavari + Sri Rama = Pure Bliss 🌊 Bhadrachalam tells it all", place: "Bhadrachalam", alt: "Shilpa Dasari in a pink saree seated on green and red painted steps" },
  { n: "03", post: "DF8GFFtzKML", primary: 1, hero: 5, fy: 0.12, cat: fashion, title: "Saree story", alt: "Shilpa Dasari smiling in a gold silk saree against a gold lattice wall" },
  { n: "21", post: "DXVsbd2ifc9", primary: 1, fy: 0.4, cat: "travel", title: "This place doesn’t feel real.", caption: "📍 Taj Lake Palace, Udaipur. This place doesn’t feel real. 🏰", place: "Taj Lake Palace, Udaipur", alt: "Shilpa Dasari seated on a four-poster bed in a heritage-style hotel suite" },
  { n: "50", post: "DSAe0RjkrqZ", primary: 1, fy: 0.25, cat: "travel", title: "Self-love looks good on me", caption: "Self-love looks good on me ✨", place: "Taj Skyline, Ahmedabad", alt: "Shilpa Dasari in a champagne-toned outfit in front of a round mirror in a hotel bathroom" },
  { n: "51", post: "DTqWT7REhr-", primary: 1, fy: 0.5, cat: "travel", title: "She chose calm over chaos", caption: "She chose calm over chaos ✨", place: "St. Regis Goa", alt: "Shilpa Dasari in a red dress beside an illuminated pool under palm trees at night" },
  { n: "57", post: "DVOimBoEtWj", primary: 1, fy: 0.3, cat: "food-hospitality", title: "Main Character Energy", caption: "Main Character Energy ✨", place: "Bastian Riviera", alt: "Shilpa Dasari in a red halter dress in a softly lit golden restaurant" },
  { n: "69", post: "DYuIB8nCYao", primary: 1, fy: 0.35, cat: "food-hospitality", title: "Serving blush tones, desserts & main character vibes", caption: "Serving blush tones, desserts & main character vibes 💕🌸", place: "PS Cheese Cafe", alt: "Shilpa Dasari in a blush tulle dress with a pink handbag in front of a dessert counter" },
  { n: "67", post: "Davdnr7D8-T", primary: 1, fy: 0.25, cat: "travel", title: "Sometimes, the best plans are the ones where you simply pause.", caption: "Sometimes, the best plans are the ones where you simply pause. 🤍", place: "Novotel Vijayawada", alt: "Shilpa Dasari in a white robe holding a glass beside a bath scattered with rose petals" },
  { n: "23", post: "DTuFV3CkkVf", primary: 1, hero: 0, fy: 0.3, cat: fashion, title: "Dressed in sunshine, rooted in grace", caption: "Dressed in sunshine, rooted in grace 🌼💛", brands: ["cords_theory"], alt: "Shilpa Dasari in a mustard-yellow dress among potted plants on a sunny terrace" },
  { n: "15", post: "DW1Jco9CX9i", primary: 1, fy: 0.3, cat: fashion, title: "Let the main character era begin", caption: "It’s my birthday, let the main character era begin ✨", brands: ["as.label"], alt: "Shilpa Dasari in a yellow embroidered dress holding a small birthday cake" },
  { n: "11", post: "DbSvb3wiamG", primary: 1, fy: 0.3, cat: fashion, title: "Serving winter elegance in the middle of every season.", caption: "Serving winter elegance in the middle of every season. ❄️🤍 Timeless always wins.", alt: "Shilpa Dasari in a white faux-fur coat and white dress against blush-pink steps" },
  { n: "17", post: "DLTrrMopaz1", primary: 1, fy: 0.3, cat: "travel", title: "Caught a vibe, might delete later", caption: "Caught a vibe, might delete later", place: "Tajpuri Resort & Spa", alt: "Shilpa Dasari in a blue gingham top looking out from a balcony" },
  { n: "25", post: "DYSFIHnpqKi", reel: 1, primary: 1, fy: 0.3, cat: "beauty-wellness", title: "Starting your skin or hair care journey", caption: "If you’ve been thinking about starting your skin or hair care journey — this might be your sign ✨", alt: "Reel cover: Shilpa Dasari in a soft pink dress holding a handbag in front of a wall sign" },
  { n: "56", post: "DV8_SKeDwSD", reel: 1, primary: 1, fy: 0.5, cat: "beauty-wellness", title: "New hair energy unlocked 🔓", caption: "New hair energy unlocked 🔓", alt: "Reel cover: Shilpa Dasari smiling with a salon hood dryer above her hair" },
  // ---- supporting images (hero corridor, panels, page bands, reel posters)
  { n: "29", post: "DCrbHiLTh9a", hero: 9, fy: 0.35, cat: fashion, title: "Memories like these are meant to be cherished forever.", alt: "Shilpa Dasari in an orange halter top, smiling, with a woven rattan chair behind her" },
  { n: "09", post: "Dej8dZPiU6J", fy: 0.4, cat: "food-hospitality", title: "Quiet luxury, unforgettable presence.", caption: "Quiet luxury, unforgettable presence. 🖤", alt: "Shilpa Dasari at a dinner table with a glass of wine and a platter, city lights glowing behind" },
  { n: "20", post: "DXi_bKviS2T", fy: 0.4, cat: "travel", title: "Nobody told me India had places this beautiful", place: "Taj Lake Palace, Udaipur", alt: "Shilpa Dasari in a long navy dress at the end of a white palace corridor" },
  { n: "58", post: "DVlVOPOD1YW", fy: 0.3, cat: "travel", title: "Sun on my skin, sand beneath my feet", caption: "Sun on my skin, sand beneath my feet, and peace in my heart. 🌊💛", alt: "Shilpa Dasari in a yellow dress on a beach seat under a white canopy" },
  { n: "27", post: "De584NyS9XG", reel: 1, fy: 0.4, cat: "travel", title: "A little Delhi nostalgia", caption: "A little Delhi nostalgia 🏛️🤍 Just vibes and flashbacks", alt: "Reel cover: Shilpa Dasari in an orange outfit on a terrace overlooking a city skyline and monument" },
  { n: "72", post: "DgcbMgwo7Nm", reel: 1, fy: 0.5, cat: "beauty-wellness", title: "A little more care, from the scalp to the final finish.", alt: "Reel cover: Shilpa Dasari in a black dress beside a large Kérastase hair-care pump bottle" },
  { n: "73", post: "DfzrFybyReZ", reel: 1, fy: 0.4, cat: "beauty-wellness", title: "Post-Diwali indulgence calls for a little self-care.", alt: "Reel cover: Shilpa Dasari in a floral maxi dress beside a flower arrangement in a hotel lobby" },
  { n: "74", post: "DgKfKI6SqCL", reel: 1, fy: 0.5, cat: "food-hospitality", title: "Some experiences are not just about dining", alt: "Reel cover: Shilpa Dasari seated at a table of thali dishes behind a carved screen" },
  { n: "75", post: "DeMc-fYpxGO", reel: 1, fy: 0.5, cat: "travel", title: "Some stays are luxurious. Some make you feel like royalty.", alt: "Reel cover: Shilpa Dasari in a pink floral dress beside a turquoise pool at a palace hotel" },
];
const REELCUR = [ // video reels first; posterFrame = seconds into the source video (overrides the still)
  { code: "DgKfKI6SqCL", poster: "ig-74", audio: true, title: "Some experiences are not just about dining; they’re about the art of indulging. ✨", tag: "Hosted · Adi, The Leela Hyderabad", sec: 36.5 },
  { code: "DfzrFybyReZ", poster: "ig-73", audio: true, title: "Post-Diwali indulgence calls for a little self-care. ✨", tag: "Tattva Wellness Spa, Le Méridien Hyderabad", sec: 56.4 },
  { code: "DeMc-fYpxGO", poster: "ig-75", audio: true, title: "Some stays are luxurious. Some make you feel like royalty. 👑✨", tag: "Taj Lake Palace, Udaipur", sec: 27.9 },
  { code: "De584NyS9XG", poster: "ig-27", posterFrame: 3.55, audio: true, title: "A little Delhi nostalgia 🏛️🤍", tag: "Reel", sec: 4.3, posterAlt: "Shilpa Dasari in a blue dress and sunglasses, with India Gate behind her" },
  { code: "DgcbMgwo7Nm", poster: "ig-72", audio: true, title: "A little more care, from the scalp to the final finish.", tag: "Kérastase · collab post owned by @gotomirrors", sec: 15.3 },
];
// story-highlight frames: small circular chips only (square crops, 240px = 2x of 120px). rect = left/top/size in the 582x874 frame
const HL = [
  ["Hospitality", "highlight-Hospitality-2.jpg", { l: 60, t: 250, s: 470 }],
  ["HOME", "highlight-HOME-1.jpg", { l: 0, t: 292, s: 582 }],
  ["FAM BAM", "highlight-FAM-BAM-1.jpg", { l: 40, t: 0, s: 400 }],
  ["Spiritual", "highlight-Spiritual-1.jpg", { l: 0, t: 90, s: 582 }],
  ["Fitness 2026", "highlight-Fitness-2026-1.jpg", { l: 0, t: 190, s: 582 }],
  ["UJJAIN", "highlight-UJJAIN-1.jpg", { l: 0, t: 60, s: 582 }],
  ["Fitness", "highlight-Fitness-1.jpg", { l: 0, t: 190, s: 582 }],
  ["Udaipur", "highlight-Udaipur-1.jpg", { l: 0, t: 292, s: 582 }],
  ["Gujarat", "highlight-Gujarat-1.jpg", { l: 0, t: 30, s: 582 }],
];

// remove blank edges (some Instagram exports carry a white strip)
async function autoCrop(file) {
  const img = sharp(file).rotate();
  const { data, info } = await img.clone().resize({ width: 300 }).removeAlpha().raw().toBuffer({ resolveWithObject: true });
  const { width: w, height: h, channels: c } = info;
  const white = (x, y) => { const i = (y * w + x) * c; return data[i] > 247 && data[i + 1] > 247 && data[i + 2] > 247; };
  const rowWhite = (y) => { let n = 0; for (let x = 0; x < w; x++) if (white(x, y)) n++; return n / w > 0.985; };
  const colWhite = (x) => { let n = 0; for (let y = 0; y < h; y++) if (white(x, y)) n++; return n / h > 0.985; };
  let t = 0, b = h - 1, l = 0, r = w - 1;
  while (t < b && rowWhite(t)) t++; while (b > t && rowWhite(b)) b--; while (l < r && colWhite(l)) l++; while (r > l && colWhite(r)) r--;
  const meta = await img.metadata(); const sx = (meta.orientation >= 5 ? meta.height : meta.width) / w;
  const rect = { left: Math.round(l * sx), top: Math.round(t * sx), width: Math.round((r - l + 1) * sx), height: Math.round((b - t + 1) * sx) };
  const cropped = rect.left > 2 || rect.top > 2 || rect.width < (meta.width - 4) || rect.height < (meta.height - 4);
  return { rect, cropped };
}

const keep = new Set(); const FORCE = !!process.env.FORCE;
const items = [];
for (const c of CUR) {
  const file = fs.readdirSync(SRC).find((f) => f.startsWith(c.n + "-"));
  if (!file) { console.warn("missing", c.n); continue; }
  const src = path.join(SRC, file); const id = `ig-${c.n}`;
  const { rect, cropped } = await autoCrop(src);
  let base = sharp(src).rotate(); if (cropped) base = base.extract(rect);
  const buf = await base.toBuffer(); const meta = await sharp(buf).metadata();
  for (const w of W) {
    ["avif", "webp"].forEach((x) => keep.add(`${id}-${w}.${x}`));
    if (!FORCE && fs.existsSync(path.join(OUT, `${id}-${w}.webp`)) && fs.existsSync(path.join(OUT, `${id}-${w}.avif`))) continue;
    const p = sharp(buf).resize({ width: Math.min(w, meta.width), withoutEnlargement: true });
    await p.clone().avif({ quality: 50, effort: 5 }).toFile(path.join(OUT, `${id}-${w}.avif`));
    await p.clone().webp({ quality: 72 }).toFile(path.join(OUT, `${id}-${w}.webp`));
  }
  const sw = Math.min(W[0], meta.width), lw = Math.min(W[1], meta.width);
  const h1 = Math.round(meta.height * sw / meta.width);
  items.push({ id, kind: "image", placeholder: false, source: "instagram", post: c.post, primary: !!c.primary, ...(c.hero ? { heroRank: c.hero } : {}), fy: c.fy || 0.3, ...(c.wm ? { watermark: true } : {}), ...(c.reel ? { reel: true } : {}),
    category: c.cat, title: c.title, caption: c.caption || "", alt: c.alt, permalink: c.reel ? R(c.post) : P(c.post), brands: c.brands || [], ...(c.place ? { place: c.place } : {}), paidPartnership: false,
    image: { w: meta.width, h: meta.height, avif: W.map((w) => `/media/${id}-${w}.avif`), webp: W.map((w) => `/media/${id}-${w}.webp`) } });
  console.log("✓", id, `${meta.width}x${meta.height}`, cropped ? "(cropped blank edges)" : "");
}
// highlight chips
const highlights = [];
for (const [title, file, r] of HL) {
  const id = "hl-" + title.toLowerCase().replace(/[^a-z0-9]+/g, "-");
  const src = path.join(SRC, file); if (!fs.existsSync(src)) { console.warn("missing highlight", file); continue; }
  keep.add(`${id}.avif`); keep.add(`${id}.webp`);
  const p = sharp(src).extract({ left: r.l, top: r.t, width: r.s, height: r.s }).resize(240, 240);
  await p.clone().avif({ quality: 50, effort: 5 }).toFile(path.join(OUT, `${id}.avif`));
  await p.clone().webp({ quality: 74 }).toFile(path.join(OUT, `${id}.webp`));
  highlights.push({ title, avif: `/media/${id}.avif`, webp: `/media/${id}.webp` });
}
// reels: a video is shipped only if the encoded file exists (encode after a frame-by-frame check against the post).
const reels = [];
for (const r of REELCUR) {
  const mp4 = path.join(OUT, "reels", `reel-${r.code}.mp4`), webm = path.join(OUT, "reels", `reel-${r.code}.webm`);
  const has = fs.existsSync(mp4);
  const poster = items.find((i) => i.id === r.poster);
  let posterPaths = poster ? { avif: poster.image.avif[0], webp: poster.image.webp[0] } : null;
  let posterAlt = r.posterAlt || (poster ? poster.alt : r.title);
  if (r.posterFrame != null) {
    const srcVid = path.join(SRC, `reel-${r.code}.mp4`);
    const raw = path.join(OUT, `reel-${r.code}-poster-src.jpg`);
    const pid = `reel-${r.code}-poster`;
    execFileSync("ffmpeg", ["-hide_banner", "-loglevel", "error", "-y", "-ss", String(r.posterFrame), "-i", srcVid, "-frames:v", "1", raw]);
    const meta = await sharp(raw).metadata();
    const buf = await sharp(raw).rotate().toBuffer();
    for (const w of W) {
      keep.add(`${pid}-${w}.avif`); keep.add(`${pid}-${w}.webp`);
      const p = sharp(buf).resize({ width: Math.min(w, meta.width), withoutEnlargement: true });
      await p.clone().avif({ quality: 50, effort: 5 }).toFile(path.join(OUT, `${pid}-${w}.avif`));
      await p.clone().webp({ quality: 74 }).toFile(path.join(OUT, `${pid}-${w}.webp`));
    }
    fs.unlinkSync(raw);
    posterPaths = { avif: `/media/${pid}-${W[0]}.avif`, webp: `/media/${pid}-${W[0]}.webp` };
  }
  reels.push({ id: `reel-${r.code}`, code: r.code, title: r.title, tag: r.tag, audio: !!(r.audio && has), seconds: r.sec, permalink: R(r.code), alt: posterAlt, w: 720, h: 1280,
    poster: posterPaths,
    ...(has ? { mp4: `/media/reels/reel-${r.code}.mp4`, mp4Bytes: fs.statSync(mp4).size, ...(fs.existsSync(webm) ? { webm: `/media/reels/reel-${r.code}.webm`, webmBytes: fs.statSync(webm).size } : {}) } : {}) });
}
for (const f of fs.readdirSync(OUT)) if (/^(ph-|ig-|hl-)/.test(f) && !keep.has(f)) { fs.unlinkSync(path.join(OUT, f)); console.log("removed", f); }
const manifest = {
  version: 3,
  profile: { handle: "shilpa_dasari", url: "https://www.instagram.com/shilpa_dasari/", name: "Shilpa Dasari", title: "Digital creator", verified: true,
    bioLines: ["Fashion • Travel • Lifestyle ✨", "HODOPHILE 💫"], highlights,
    stats: { posts: "178", followers: "10.1K", asOf: "Dec 2026" } },
  items, reels, updatedAt: new Date().toISOString(),
};
fs.writeFileSync(path.join(OUT, "manifest.json"), JSON.stringify(manifest, null, 2));
console.log("manifest:", items.length, "items;", reels.length, "reels;", highlights.length, "highlights;", Math.round(fs.readdirSync(OUT).reduce((s, f) => s + (fs.statSync(path.join(OUT, f)).isFile() ? fs.statSync(path.join(OUT, f)).size : 0), 0) / 1024), "KB images+manifest");
