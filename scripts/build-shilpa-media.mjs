// Builds media/manifest.json + self-hosted AVIF/WebP from Shilpa's public Instagram photos
// (collected from public embed pages; credit: the photos belong to her @shilpa_dasari posts).
//   node scripts/build-shilpa-media.mjs ../instagram
// Curation (titles, alt text, categories, tags) lives in CUR below — captions are quoted from the post.
import fs from "node:fs";
import path from "node:path";
import sharp from "sharp";

const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), "..");
const SRC = path.resolve(process.argv[2] || path.join(root, "../instagram"));
const OUT = path.join(root, "media");
const P = (c) => `https://www.instagram.com/p/${c}/`, R = (c) => `https://www.instagram.com/reel/${c}/`;
const W = [720, 1440];
const fashion = "fashion-lifestyle";
// n: file number, post: shortcode, primary: shown in portfolio/carousel, hero: hero-corridor rank
const CUR = [
  { n: "01", post: "DfPJAYgibRa", primary: 1, hero: 3, cat: fashion, title: "Some evenings deserve a little extra elegance.", alt: "Shilpa Dasari in a burgundy satin halter gown leaning on a glass balustrade in a luxury lobby" },
  { n: "02", post: "DfPJAYgibRa", cat: fashion, title: "Some evenings deserve a little extra elegance.", alt: "Shilpa Dasari in a burgundy satin gown in a luxury lobby, full length" },
  { n: "03", post: "DF8GFFtzKML", primary: 1, hero: 5, cat: fashion, title: "Saree story", alt: "Shilpa Dasari smiling in a gold silk saree against a gold lattice wall" },
  { n: "04", post: "DF8GFFtzKML", cat: fashion, title: "Saree story", alt: "Shilpa Dasari in a gold saree standing in a lobby beside fresh flowers" },
  { n: "05", post: "C_yBwPYzGnA", primary: 1, cat: "travel", title: "Airport outfit checklist", caption: "Airport outfit checklist: Stylish ✔️ Comfy ✔️ Fabulous ✔️", alt: "Shilpa Dasari at an airport in sunglasses, a cream jacket, black top and grey cargo trousers" },
  { n: "06", post: "C_yBwPYzGnA", cat: "travel", title: "Airport outfit checklist", alt: "Shilpa Dasari at the airport in a cream jacket and cargo trousers" },
  { n: "07", post: "DNc0MC1Jd3e", primary: 1, hero: 1, cat: fashion, title: "Janmashtami glow", caption: "Janmashtami glow 💫 📍Home", alt: "Shilpa Dasari in a festive silk saree with gold jewellery against a black backdrop" },
  { n: "08", post: "DNc0MC1Jd3e", cat: fashion, title: "Janmashtami glow", alt: "Shilpa Dasari in a festive silk saree and gold jewellery, close portrait" },
  { n: "09", post: "Dej8dZPiU6J", primary: 1, hero: 9, cat: "food-hospitality", title: "Quiet luxury, unforgettable presence.", caption: "Quiet luxury, unforgettable presence. 🖤", alt: "Shilpa Dasari at a dinner table with a glass of wine and a platter, city lights glowing behind" },
  { n: "10", post: "Dej8dZPiU6J", cat: fashion, title: "Quiet luxury, unforgettable presence.", alt: "Shilpa Dasari in an emerald dress on a spiral staircase" },
  { n: "11", post: "DbSvb3wiamG", primary: 1, hero: 6, cat: fashion, title: "Serving winter elegance in the middle of every season.", alt: "Shilpa Dasari in a white faux-fur coat and white dress against blush-pink steps" },
  { n: "12", post: "DbSvb3wiamG", cat: fashion, title: "Serving winter elegance in the middle of every season.", alt: "Shilpa Dasari in a white faux-fur coat, smiling, against blush-pink steps" },
  { n: "13", post: "DgaNl3NEpwr", primary: 1, hero: 4, cat: fashion, title: "December, but make it RED.", caption: "December, but make it RED. ❤️", alt: "Shilpa Dasari in a red off-shoulder dress against a white lattice wall" },
  { n: "14", post: "DgaNl3NEpwr", cat: fashion, title: "December, but make it RED.", alt: "Shilpa Dasari in a red off-shoulder dress on a wooden staircase" },
  { n: "15", post: "DW1Jco9CX9i", primary: 1, cat: fashion, title: "Let the main character era begin", caption: "It’s my birthday, let the main character era begin ✨", brands: ["as.label"], alt: "Shilpa Dasari in a yellow embroidered dress holding a small birthday cake" },
  { n: "16", post: "DW1Jco9CX9i", cat: fashion, title: "Let the main character era begin", brands: ["as.label"], alt: "Shilpa Dasari in a yellow embroidered dress smiling over a birthday cake" },
  { n: "17", post: "DLTrrMopaz1", primary: 1, cat: "travel", title: "Caught a vibe, might delete later", caption: "Caught a vibe, might delete later", place: "Tajpuri Resort & Spa", alt: "Shilpa Dasari in a blue gingham top looking out from a balcony" },
  { n: "19", post: "DXi_bKviS2T", primary: 1, hero: 2, cat: "travel", title: "Nobody told me India had places this beautiful", caption: "Nobody told me India had places this beautiful 🤩 Taj Lake Palace, Udaipur 🤍", place: "Taj Lake Palace, Udaipur", alt: "Shilpa Dasari in a black dress beside a turquoise pool with white palace architecture behind" },
  { n: "20", post: "DXi_bKviS2T", cat: "travel", title: "Nobody told me India had places this beautiful", place: "Taj Lake Palace, Udaipur", alt: "Shilpa Dasari in a long navy dress at the end of a white palace corridor" },
  { n: "21", post: "DXVsbd2ifc9", primary: 1, cat: "travel", title: "This place doesn’t feel real.", caption: "📍 Taj Lake Palace, Udaipur. This place doesn’t feel real. 🏰", place: "Taj Lake Palace, Udaipur", alt: "Shilpa Dasari seated on a four-poster bed in a heritage-style hotel suite" },
  { n: "22", post: "DXVsbd2ifc9", cat: "travel", title: "This place doesn’t feel real.", place: "Taj Lake Palace, Udaipur", alt: "Shilpa Dasari relaxing on a bed in a heritage-style hotel suite" },
  { n: "23", post: "DTuFV3CkkVf", primary: 1, hero: 7, cat: fashion, title: "Dressed in sunshine, rooted in grace", caption: "Dressed in sunshine, rooted in grace 🌼💛", brands: ["cords_theory"], alt: "Shilpa Dasari in a mustard-yellow dress among potted plants on a sunny terrace" },
  { n: "24", post: "DTuFV3CkkVf", cat: fashion, title: "Dressed in sunshine, rooted in grace", brands: ["cords_theory"], alt: "Shilpa Dasari in a yellow summer dress surrounded by greenery" },
  { n: "25", post: "DYSFIHnpqKi", reel: 1, primary: 1, cat: "beauty-wellness", title: "Starting your skin or hair care journey", caption: "If you’ve been thinking about starting your skin or hair care journey — this might be your sign ✨", alt: "Reel cover: Shilpa Dasari in a soft pink dress holding a handbag in front of a wall sign" },
  { n: "26", post: "DJOzsKTJnJA", reel: 1, primary: 1, hero: 8, cat: "cinematic-reels", title: "Googled my symptoms… I just need a beach birthday", caption: "Googled my symptoms...turns out I just need a beach birthday", alt: "Reel cover: Shilpa Dasari in a pink dress on a sunrise beach picnic set-up" },
  { n: "27", post: "De584NyS9XG", reel: 1, primary: 1, cat: "travel", title: "A little Delhi nostalgia", caption: "A little Delhi nostalgia 🏛️🤍 Just vibes and flashbacks", alt: "Reel cover: Shilpa Dasari in an orange outfit on a terrace overlooking a city skyline and monument" },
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

for (const f of fs.readdirSync(OUT)) if (/^(ph-|ig-)/.test(f)) fs.unlinkSync(path.join(OUT, f));
const items = [];
for (const c of CUR) {
  const file = fs.readdirSync(SRC).find((f) => f.startsWith(c.n + "-"));
  if (!file) { console.warn("missing", c.n); continue; }
  const src = path.join(SRC, file); const id = `ig-${c.n}`;
  const { rect, cropped } = await autoCrop(src);
  let base = sharp(src).rotate(); if (cropped) base = base.extract(rect);
  const buf = await base.toBuffer(); const meta = await sharp(buf).metadata();
  for (const w of W) {
    const p = sharp(buf).resize({ width: Math.min(w, meta.width), withoutEnlargement: true });
    await p.clone().avif({ quality: 50, effort: 5 }).toFile(path.join(OUT, `${id}-${w}.avif`));
    await p.clone().webp({ quality: 72 }).toFile(path.join(OUT, `${id}-${w}.webp`));
  }
  const sw = Math.min(W[0], meta.width), lw = Math.min(W[1], meta.width);
  const h1 = Math.round(meta.height * sw / meta.width);
  items.push({ id, kind: "image", placeholder: false, source: "instagram", post: c.post, primary: !!c.primary, ...(c.hero ? { heroRank: c.hero } : {}), ...(c.reel ? { reel: true } : {}),
    category: c.cat, title: c.title, caption: c.caption || "", alt: c.alt, permalink: c.reel ? R(c.post) : P(c.post), brands: c.brands || [], ...(c.place ? { place: c.place } : {}), paidPartnership: false,
    image: { w: meta.width, h: meta.height, avif: W.map((w) => `/media/${id}-${w}.avif`), webp: W.map((w) => `/media/${id}-${w}.webp`) } });
  console.log("✓", id, `${meta.width}x${meta.height}`, cropped ? "(cropped blank edges)" : "");
}
const manifest = {
  version: 2,
  profile: { handle: "shilpa_dasari", url: "https://www.instagram.com/shilpa_dasari/", name: "Shilpa Dasari", title: "Digital creator", verified: true,
    bioLines: ["Fashion • Travel • Lifestyle ✨", "HODOPHILE 💫"], highlights: ["Hospitality", "HOME", "2026", "FAM BAM"],
    stats: { posts: "178", followers: "10.1K", asOf: "Dec 2026" } },
  items, updatedAt: new Date().toISOString(),
};
fs.writeFileSync(path.join(OUT, "manifest.json"), JSON.stringify(manifest, null, 2));
console.log("manifest:", items.length, "items;", Math.round(fs.readdirSync(OUT).reduce((s, f) => s + fs.statSync(path.join(OUT, f)).size, 0) / 1024), "KB");
