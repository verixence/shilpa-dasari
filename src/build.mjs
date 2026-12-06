import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { build as esbuild } from "esbuild";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const SITE = process.env.SITE_URL || "https://shilpa-dasari.vercel.app";
const IG = "https://www.instagram.com/shilpa_dasari/";
const AMERSPHERE = "https://a-midnight-orbit.vercel.app";
const V = Date.now().toString(36);
const out = (p, s) => { fs.mkdirSync(path.dirname(path.join(root, p)), { recursive: true }); fs.writeFileSync(path.join(root, p), s); };
const esc = (s) => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
const MANIFEST = JSON.parse(fs.readFileSync(path.join(root, "media/manifest.json"), "utf8"));
const IMGS = MANIFEST.items.filter((x) => x.kind === "image");
const PRO = MANIFEST.profile || {};
const pic = (id, alt = "", { eager = false, sizes = "(max-width: 760px) 90vw, 45vw" } = {}) => {
  const m = IMGS.find((x) => x.id === id) || IMGS[0];
  return `<picture><source type="image/avif" srcset="${m.image.avif[0]} ${Math.min(720, m.image.w)}w, ${m.image.avif[1]} ${Math.min(1440, m.image.w)}w" sizes="${sizes}"><img src="${m.image.webp[0]}" srcset="${m.image.webp[0]} ${Math.min(720, m.image.w)}w, ${m.image.webp[1]} ${Math.min(1440, m.image.w)}w" sizes="${sizes}" alt="${esc(alt || m.alt)}" width="${m.image.w}" height="${m.image.h}" ${eager ? 'fetchpriority="high"' : 'loading="lazy"'} decoding="async"></picture>`;
};
const glimg = (id, cls = "", opts = {}) => { const m = IMGS.find((x) => x.id === id) || IMGS[0]; const fy = opts.focus || m.fy || 0.3; return `<figure class="gimg ${cls}" data-gl data-gl-focus="${fy}" style="--fy:${fy}" data-gl-src="${m.image.webp[0]}">${pic(id, "", opts)}${m.placeholder ? '<span class="pv">Preview imagery</span>' : ""}</figure>`; };
const NAV = [
  ["/", "Home"], ["/about", "About Shilpa"], ["/services", "Services"], ["/portfolio", "Portfolio"], ["/ugc-studio", "UGC Studio"],
  ["/brand-collaborations", "Brand Collaborations"], ["/media-kit", "Media Kit"], ["/work-with-me", "Work With Me"], ["/contact", "Contact"],
];
const IDENTITY = ["Digital Content Creator", "UGC Creator", "Brand Storyteller", "Creative Collaborator", "Lifestyle Content Creator"];
const SERVICES = [
  ["Premium Content Creation", "Editorial-quality content crafted for brands that value detail.", ["Instagram Reels", "Cinematic promotional videos", "Lifestyle photography", "Product photography", "Product demonstration videos", "Creative short-form videos", "Social media campaign content"]],
  ["UGC – User-Generated Content", "Authentic, advertising-ready content made for your own channels.", ["Authentic product experiences", "Product unboxing videos", "Product demonstration videos", "Lifestyle-based product videos", "Brand storytelling videos", "Voice-over content", "Aesthetic product visuals", "Advertising-ready UGC", "Organic and paid campaign content"]],
  ["Brand Awareness", "Thoughtful visibility for launches, introductions and positioning.", ["Brand introduction campaigns", "Product launch campaigns", "Brand visibility campaigns", "Lifestyle integrations", "Creative brand positioning", "Premium social media promotions"]],
  ["Exclusive Brand Collaborations", "Selective partnerships built on shared values.", ["Sponsored content", "Brand ambassador partnerships", "Long-term collaborations", "Exclusive product campaigns", "Event appearances", "Premium brand experiences"]],
  ["Creative Campaign Development", "From the first idea to the final frame.", ["Content conceptualization", "Script development", "Creative direction", "Visual storytelling", "Campaign execution"]],
];
const CATEGORIES = ["Luxury fashion", "Designer clothing", "Jewellery", "Beauty and skincare", "Fragrances", "Wellness and lifestyle", "Premium restaurants and cafés", "Luxury hotels and resorts", "Travel and destinations", "Home décor and interiors", "Premium real estate", "Luxury automobiles", "Boutique businesses", "Emerging premium brands"];
const STEPS = [
  ["Submit your brand requirements.", "Share your brand, product and what you hope the campaign will achieve through the enquiry form."],
  ["Discuss campaign objectives and creative direction.", "A conversation about goals, audience, tone and the story your brand wants to tell."],
  ["Receive a customized collaboration proposal.", "A tailored proposal shaped around scope, deliverables, usage rights and timelines."],
  ["Content planning and production.", "Concepts, scripts and shot lists are planned, then produced with care."],
  ["Content review, approval and delivery.", "You review, request refinements and receive final, approved content ready to publish."],
];
const PCATS = [["brand-campaigns", "Brand campaigns"], ["ugc-videos", "UGC videos"], ["fashion-lifestyle", "Fashion & lifestyle"], ["beauty-wellness", "Beauty & wellness"], ["food-hospitality", "Food & hospitality"], ["product-photography", "Product photography"], ["travel", "Travel experiences"], ["cinematic-reels", "Cinematic reels"]];
const UGC_USES = ["Brand social media accounts", "Instagram and Facebook advertisements", "Website product pages", "E-commerce platforms", "Digital marketing campaigns", "Product launch promotions"];

const igIcon = '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.4" aria-hidden="true"><rect x="3" y="3" width="18" height="18" rx="5"/><circle cx="12" cy="12" r="4"/><circle cx="17.5" cy="6.5" r=".8" fill="currentColor"/></svg>';
const MENU_IMG = { "/": "ig-28", "/about": "ig-55", "/services": "ig-50", "/portfolio": "ig-64", "/ugc-studio": "ig-53", "/brand-collaborations": "ig-19", "/media-kit": "ig-01", "/work-with-me": "ig-13", "/contact": "ig-31" };
const chars = (s) => s; // split at runtime (keeps markup readable for crawlers)

function layout({ path: p, title, description, body, theme = "light", jsonld = [] }) {
  const url = SITE + (p === "/" ? "/" : p);
  const person = {
    "@context": "https://schema.org", "@type": "Person", name: "Shilpa Dasari", url: SITE + "/",
    jobTitle: "Digital creator",
    description: "Digital creator sharing fashion, travel and lifestyle stories; UGC creator and brand collaborator.",
    sameAs: [IG], knowsAbout: ["Content creation", "User-generated content", "Brand storytelling", "Brand collaborations", "Lifestyle content"],
  };
  const ld = [person, { "@context": "https://schema.org", "@type": "WebPage", name: title, url, description, isPartOf: { "@type": "WebSite", name: "Shilpa Dasari", url: SITE + "/" } }, ...jsonld];
  const menu = NAV.map(([h, l], i) => `<li><a href="${h}" data-img="${(IMGS.find((x) => x.id === MENU_IMG[h]) || IMGS[0]).image.webp[0]}"${h === p ? ' aria-current="page"' : ""}><small>0${i + 1}</small><span class="roll"><span>${l}</span><span aria-hidden="true">${l}</span></span></a></li>`).join("");
  return `<!doctype html>
<html lang="en-IN" class="no-js">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>${esc(title)}</title>
<meta name="description" content="${esc(description)}">
<link rel="canonical" href="${url}">
<meta name="theme-color" content="#F8F4EC">
<meta property="og:type" content="website">
<meta property="og:site_name" content="Shilpa Dasari">
<meta property="og:title" content="${esc(title)}">
<meta property="og:description" content="${esc(description)}">
<meta property="og:url" content="${url}">
<meta property="og:image" content="${SITE}/og-image.png">
<meta property="og:image:width" content="1200"><meta property="og:image:height" content="630">
<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:title" content="${esc(title)}">
<meta name="twitter:description" content="${esc(description)}">
<meta name="twitter:image" content="${SITE}/og-image.png">
<link rel="icon" href="/favicon.svg" type="image/svg+xml">
<link rel="apple-touch-icon" href="/apple-touch-icon.png">
<link rel="preload" href="/assets/fonts/playfair-latin-wght-normal.woff2" as="font" type="font/woff2" crossorigin>
<link rel="preload" href="/assets/fonts/playfair-latin-wght-italic.woff2" as="font" type="font/woff2" crossorigin>
<link rel="preload" href="/assets/fonts/jost-latin-wght-normal.woff2" as="font" type="font/woff2" crossorigin>
<link rel="stylesheet" href="/assets/css/site.css?v=${V}">
<script>(function(d){d.classList.remove("no-js");try{if(!sessionStorage.getItem("sd-pre")&&!matchMedia("(prefers-reduced-motion: reduce)").matches){d.classList.add("pre-on")}}catch(e){}})(document.documentElement)</script>
<script type="application/ld+json">${JSON.stringify(ld)}</script>
</head>
<body>
<a class="skip" href="#main">Skip to content</a>
<div class="pre" id="pre" aria-hidden="true"><div class="pre__in"><p class="pre__name"><span>Shilpa</span> <em>Dasari</em></p><p class="pre__tag">Where Creativity Meets Brand Identity.</p></div><span class="pre__count">000</span><span class="pre__bar"></span></div>
<canvas class="glx" id="glx" aria-hidden="true"></canvas>
<canvas class="wipe" id="wipe" aria-hidden="true"></canvas>
<div class="wipe-css" aria-hidden="true"></div>
<header class="hdr" id="hdr">
  <a class="mark" href="/" aria-label="Shilpa Dasari, home"><span class="mark__name">Shilpa Dasari</span></a>
  <p class="hdr__mid">Content · UGC · Collaborations</p>
  <div class="hdr__r"><a class="hdr__cta" href="/work-with-me#enquiry">Collaborate</a><button class="menu-btn" id="menuBtn" aria-expanded="false" aria-controls="menu"><span class="menu-btn__dots" aria-hidden="true"><i></i><i></i></span><span class="menu-btn__t">Menu</span></button></div>
</header>
<nav class="menu" id="menu" aria-label="Main">
  <div class="menu__bg" aria-hidden="true"></div>
  <ul class="menu__list">${menu}</ul>
  <div class="menu__side"><figure class="menu__img" aria-hidden="true"><img alt="" src="${IMGS[0].image.webp[0]}" loading="lazy"></figure>
  <div class="menu__info"><p class="it">Where Creativity Meets Brand Identity.</p><a href="${IG}" target="_blank" rel="noopener">Instagram · @shilpa_dasari</a><span data-menu-contact></span></div></div>
</nav>
<main id="main" data-page="${p}" data-theme="${theme}">
${body}
</main>
<footer class="ftr">
  <div class="ftr__big" aria-hidden="true"><span>Shilpa</span> <em>Dasari</em></div>
  <div class="ftr__grid">
    <div><p>Premium Content Creator | UGC Creator | Brand Collaborator</p><p class="it" style="color:var(--champagne)">Where Creativity Meets Brand Identity.</p></div>
    <div><p class="ftr__h">Explore</p><ul>${NAV.slice(0, 5).map(([h, l]) => `<li><a href="${h}">${l}</a></li>`).join("")}</ul></div>
    <div><p class="ftr__h">Collaborate</p><ul>${NAV.slice(5).map(([h, l]) => `<li><a href="${h}">${l}</a></li>`).join("")}</ul></div>
    <div><p class="ftr__h">Connect</p><ul id="ftr-connect"><li><a href="${IG}" target="_blank" rel="noopener">Instagram · @shilpa_dasari</a></li></ul></div>
  </div>
  <div class="ftr__bot">
    <span>© ${new Date().getFullYear()} Shilpa Dasari. All rights reserved.</span>
    <span>Website Development &amp; Business Support by <a href="${AMERSPHERE}" target="_blank" rel="noopener">Amersphere</a></span>
  </div>
</footer>
<a class="wa" id="wa" href="#" target="_blank" rel="noopener" aria-label="Chat on WhatsApp"><svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M12 2a10 10 0 0 0-8.6 15.1L2 22l5-1.3A10 10 0 1 0 12 2Zm0 18.2a8.2 8.2 0 0 1-4.2-1.1l-.3-.2-3 .8.8-2.9-.2-.3A8.2 8.2 0 1 1 12 20.2Zm4.5-6.1c-.2-.1-1.5-.7-1.7-.8-.2-.1-.4-.1-.6.1l-.8 1c-.1.2-.3.2-.5.1a6.7 6.7 0 0 1-3.3-2.9c-.2-.4.2-.4.7-1.3.1-.2 0-.3 0-.4l-.8-1.8c-.2-.5-.4-.4-.6-.4h-.5a1 1 0 0 0-.7.3 3 3 0 0 0-.9 2.2 5.2 5.2 0 0 0 1.1 2.8 11.9 11.9 0 0 0 4.6 4c1.7.7 2.4.8 3.2.7a2.8 2.8 0 0 0 1.8-1.3 2.3 2.3 0 0 0 .2-1.3c-.1-.1-.3-.2-.5-.3Z"/></svg></a>
<script type="module" src="/assets/js/site.js?v=${V}"></script>
</body>
</html>`;
}

const pageHero = (eyebrow, title, lead, img = "ig-28") => `<section class="phero">
  <div class="phero__t"><span class="eyebrow" data-fade>${eyebrow}</span><h1 class="k-title" data-chars>${title}</h1>${lead ? `<p class="lead" data-fade>${lead}</p>` : ""}</div>
  <div class="phero__img" data-parallax-wrap>${glimg(img, "phero__fig", { eager: true, sizes: "100vw" })}</div>
</section>`;
const kicker = (eyebrow, h, extra = "") => `<div class="sh"><span class="eyebrow" data-fade>${eyebrow}</span><h2 class="k-title" data-chars>${h}</h2>${extra}</div>`;
const steps = () => `<ol class="steps">${STEPS.map(([t, d], i) => `<li class="step" data-fade><span class="step__n">0${i + 1}</span><div><h3>Step ${i + 1}: ${t}</h3><p>${d}</p></div></li>`).join("")}</ol>`;
const catList = (list = CATEGORIES) => `<ul class="clist" data-hoverimg>${list.map((c, i) => `<li data-img="${IMGS[i % IMGS.length].image.webp[0]}"><span class="clist__n">${String(i + 1).padStart(2, "0")}</span><span class="clist__t">${c}</span></li>`).join("")}</ul>`;
const serviceCols = (list = SERVICES) => `<div class="svc">${list.map(([t, d, items], i) => `<article class="svc__item" data-fade><span class="svc__n">0${i + 1}</span><h3 aria-level="2">${t}</h3><p>${d}</p><ul>${items.map((x) => `<li>${x}</li>`).join("")}</ul></article>`).join("")}</div>`;
const verified = '<svg class="vbadge" viewBox="0 0 24 24" width="16" height="16" role="img" aria-label="Verified on Instagram"><path fill="#A3844F" d="M12 1.6l2.5 1.9 3.1-.2 1.2 2.9 2.8 1.4-.4 3.1 1.6 2.7-1.9 2.5.2 3.1-3 1-1.7 2.6-3-.8-3 .8-1.7-2.6-3-1 .2-3.1L1.9 13l1.6-2.7-.4-3.1 2.8-1.4 1.2-2.9 3.1.2z"/><path fill="none" stroke="#fff" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" d="M8 12.3l2.7 2.6L16 9.6"/></svg>';
const PS = PRO.stats || {};
const statLine = `${PS.posts} posts · ${PS.followers} followers · as of ${PS.asOf}`;
const igCard = () => `<a class="igc" href="${IG}" target="_blank" rel="noopener" data-cursor="Open"><span class="igc__ring">${igIcon}</span><span class="igc__t"><small>Follow the story · ${esc(PRO.title || "Digital creator")}</small><b>@shilpa_dasari ${verified}</b><em class="igc__m">${statLine}</em></span><span class="igc__go">Instagram ↗</span></a>`;
const IGP = (c) => `https://www.instagram.com/p/${c}/`, IGR = (c) => `https://www.instagram.com/reel/${c}/`;
// Only brands/places confirmed in the post captions or tags (INDEX.md). Text only: no logos, never described as paid.
const HOSTED = [
  ["The Leela Hyderabad", "Hosted stay · #hosted", IGR("DgKfKI6SqCL")],
  ["@adi.hyderabad", "Hosted dining · #hosted", IGR("DgKfKI6SqCL")],
  ["Novotel Vijayawada", "Stay · collaboration post", IGP("Davdnr7D8-T")],
];
const TAGGED = [
  ["Tattva Wellness Spa, Le Méridien", "Spa reel · Hyderabad", IGR("DfzrFybyReZ")],
  ["Taj Lake Palace", "Stay &amp; location tag · Udaipur", IGP("DXi_bKviS2T")],
  ["Taj Skyline", "Location tag · Ahmedabad", IGP("DSAe0RjkrqZ")],
  ["St. Regis Goa", "Location tag", IGP("DTqWT7REhr-")],
  ["J Wellness Circle", "Tagged", IGP("DSAe0RjkrqZ")],
  ["Bastian Riviera", "Location tag", IGP("DVOimBoEtWj")],
  ["PS Cheese Cafe", "Location tag", IGP("DYuIB8nCYao")],
  ["Tajpuri Resort &amp; Spa", "Location tag", IGP("DLTrrMopaz1")],
  ["@cords_theory", "Outfit tag", IGP("DTuFV3CkkVf")],
  ["@as.label", "Outfit tag", IGP("DW1Jco9CX9i")],
  ["Kérastase", "Hair-care reel · collab post by @gotomirrors", IGR("DgcbMgwo7Nm")],
];
const tagUl = (list) => `<ul class="tagged">${list.map(([n, c, href]) => `<li data-fade><a href="${href}" target="_blank" rel="noopener"><b>${n}</b><span>${c} ↗</span></a></li>`).join("")}</ul>`;
const taggedList = () => `<h3 class="tg__h" data-fade>Hosted</h3>${tagUl(HOSTED)}<h3 class="tg__h" data-fade>Featured</h3>${tagUl(TAGGED)}`;
const hlImg = (h) => `<picture><source type="image/avif" srcset="${h.avif}"><img src="${h.webp}" alt="" width="96" height="96" loading="lazy" decoding="async"></picture>`;
const hodo = () => `<section class="hodo" data-theme="dark"><div class="hodo__in">${kicker("Hodophile", "A lover of <em>travel.</em>", '<p class="lead" data-fade>Fashion, travel and lifestyle — told from airports, heritage hotels, rooftop dinners and wherever the next story is. Her Instagram story highlights, by their own titles:</p>')}<ul class="hl" data-fade aria-label="Instagram story highlights">${(PRO.highlights || []).map((h) => `<li><a href="${IG}" target="_blank" rel="noopener" aria-label="${esc(h.title)} story highlight on Instagram"><span class="hl__img">${hlImg(h)}</span><span class="hl__t">${esc(h.title)}</span></a></li>`).join("")}</ul></div></section>`;
const finale = (h = "Let's <em>create.</em>") => `<section class="finale" data-theme="dark"><div class="finale__in"><span class="eyebrow" data-fade>Let's create together</span><h2 class="finale__h" data-chars>${h}</h2><p class="lead" data-fade>Every collaboration begins with a conversation — tailored to your brand, scope, deliverables and usage rights.</p><div class="btns" data-fade><a class="btn btn--light" href="/work-with-me#enquiry" data-magnetic>Collaborate With Me</a><a class="btn btn--ghost-light" href="/media-kit#request" data-magnetic>Request Media Kit</a></div></div></section>`;
const archive = (title = "The <em>archive</em>") => `<section class="archive" data-theme="dark"><div class="archive__head">${kicker("Posts &amp; stories", title, '<p class="muted" data-fade>Drag or scroll to turn the carousel. Select a post to open it — every image links to the original on Instagram.</p>')}</div><div class="cyl" data-cyl data-cursor="Drag" tabindex="0" aria-label="3D carousel of posts. Use arrow keys to rotate."><div class="cyl__ring"></div></div></section>`;
const REELS_M = MANIFEST.reels || [];
const SND_OFF = '<svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><path fill="currentColor" d="M3 9v6h4l5 4V5L7 9z"/><path d="M16 9l5 6m0-6l-5 6" stroke="currentColor" stroke-width="1.8" fill="none"/></svg>';
const reelCard = (r) => `<article class="reel${r.mp4 ? "" : " reel--link"}"><div class="reel__v"><picture><source type="image/avif" srcset="${r.poster.avif}"><img class="reel__poster" src="${r.poster.webp}" alt="${esc(r.alt)}" width="${r.w}" height="${r.h}" loading="lazy" decoding="async"></picture>${r.mp4 ? `<video muted loop playsinline preload="none" disablepictureinpicture aria-label="${esc(r.title)}" tabindex="-1" data-mp4="${r.mp4}"${r.webm ? ` data-webm="${r.webm}"` : ""}></video><div class="reel__ctl"><button type="button" class="reel__b" data-pp aria-label="Play reel" aria-pressed="false"></button>${r.audio ? `<button type="button" class="reel__b" data-snd aria-label="Unmute reel" aria-pressed="false">${SND_OFF}</button>` : ""}</div>` : '<span class="reel__open" aria-hidden="true">Opens on Instagram</span>'}</div><div class="reel__c"><small>${esc(r.tag)}</small><p>${esc(r.title)}</p><a class="reel__ig" href="${r.permalink}" target="_blank" rel="noopener">Watch on Instagram ↗</a></div></article>`;
const reelsBand = () => `<section class="reelband" data-theme="dark" aria-labelledby="reels-h"><div class="reelband__head"><div class="sh"><span class="eyebrow" data-fade>Reels</span><h2 class="k-title" id="reels-h" data-chars>Cinematic <em>stories</em></h2><p class="muted" data-fade>Her reels: two play here silently while in view (with an unmute button), the rest open on Instagram.</p></div></div><div class="reelrow" data-reelrow role="group" aria-label="Reels, scroll sideways">${REELS_M.map(reelCard).join("")}</div></section>`;
// ---------- form helpers ----------
const f = (name, label, { type = "text", req = false, full = false, ph = "", auto = "", opts = null, rows = 0 } = {}) => {
  const id = `f-${name}-${Math.random().toString(36).slice(2, 7)}`;
  const r = req ? " required" : "";
  const star = req ? " <i>*</i>" : "";
  let control;
  if (opts) control = `<select id="${id}" name="${name}"${r}><option value="">Select…</option>${opts.map((o) => `<option>${o}</option>`).join("")}</select>`;
  else if (rows) control = `<textarea id="${id}" name="${name}" rows="${rows}"${r}${ph ? ` placeholder="${esc(ph)}"` : ""}></textarea>`;
  else control = `<input id="${id}" name="${name}" type="${type}"${r}${ph ? ` placeholder="${esc(ph)}"` : ""}${auto ? ` autocomplete="${auto}"` : ""}${type === "tel" ? ' inputmode="tel"' : ""}>`;
  return `<div class="field${full ? " field--full" : ""}"><label for="${id}">${label}${star}</label>${control}</div>`;
};
const chips = (name, legend, opts, full = true) => `<fieldset class="field${full ? " field--full" : ""}"><legend>${legend}</legend><div class="chips">${opts.map((o) => `<label><input type="checkbox" name="${name}" value="${esc(o)}"><span>${o}</span></label>`).join("")}</div></fieldset>`;
const fileField = (label, note) => `<div class="field field--full"><span class="field__l" style="font:500 11px/1.4 var(--sans);letter-spacing:.2em;text-transform:uppercase">${label}</span><label class="file"><input type="file" name="upload" accept=".pdf,.doc,.docx,.ppt,.pptx,.jpg,.jpeg,.png,.webp,.zip,.txt"><span class="file__txt"><b>Choose a file</b> or drop it here<br><small>${note}</small></span></label></div>`;
const formWrap = (kind, inner, submit, success) => `<form class="form" data-kind="${kind}" novalidate data-success="${esc(success)}">
<div class="hp" aria-hidden="true"><label>Company URL<input name="company_url" tabindex="-1" autocomplete="off"></label></div>
${inner}
<p class="muted" style="font-size:13.5px;margin:0">Your details are shared only with Shilpa's team and used to respond to your enquiry.</p>
<div><button class="btn btn--solid" type="submit">${submit}</button></div>
<p class="form__status" role="status" aria-live="polite"></p>
</form>`;

const COLLAB_FORM = formWrap("collab", `<div class="form__grid">
${f("contactPerson", "Contact person", { req: true, auto: "name" })}
${f("brand", "Brand or company name", { req: true, auto: "organization" })}
${f("website", "Website", { type: "url", ph: "https://", auto: "url" })}
${f("instagram", "Instagram profile", { ph: "@yourbrand or link" })}
${f("phone", "Contact number", { type: "tel", req: true, auto: "tel" })}
${f("email", "Email address", { type: "email", req: true, auto: "email" })}
${f("industry", "Industry", { opts: [...CATEGORIES, "Other"] })}
${f("collabType", "Type of collaboration", { opts: ["Premium content creation", "UGC – user-generated content", "Brand awareness campaign", "Sponsored content", "Brand ambassador partnership", "Long-term collaboration", "Exclusive product campaign", "Event appearance", "Creative campaign development", "Other"] })}
${f("product", "Product or service details", { full: true, rows: 3 })}
${f("videosRequired", "Number of videos required", { type: "number" })}
${f("usage", "Content usage requirements", { ph: "e.g. brand pages, website, 6 months" })}
${f("contentMode", "Organic content or paid advertisements", { opts: ["Organic content", "Paid advertisements", "Both", "Not sure yet"] })}
${f("exclusivity", "Exclusivity requirements", { ph: "e.g. category exclusivity for 3 months" })}
${f("budget", "Campaign budget", { ph: "Your budget range" })}
${f("deliveryDate", "Expected delivery date", { type: "date" })}
${f("additional", "Additional information", { full: true, rows: 4 })}
${fileField("Upload campaign brief", "PDF, Word, PowerPoint, image or ZIP · up to 15 MB")}
</div>`, "Send Collaboration Enquiry", "Thank you. Your collaboration enquiry has been received. Shilpa's team will review it and get back to you.");

const UGC_FORM = formWrap("ugc", `<div class="form__grid">
${f("name", "Your name", { req: true, auto: "name" })}
${f("brand", "Brand or company name", { req: true, auto: "organization" })}
${f("email", "Email address", { type: "email", req: true, auto: "email" })}
${f("phone", "Contact number", { type: "tel", auto: "tel" })}
${f("website", "Website or store link", { type: "url", ph: "https://" })}
${f("instagram", "Brand Instagram", { ph: "@yourbrand" })}
${f("product", "Product to feature", { full: true, rows: 3, ph: "What should the content showcase?" })}
${chips("contentTypes", "Content you need", ["Unboxing videos", "Product demonstration", "Lifestyle product videos", "Brand storytelling", "Voice-over content", "Aesthetic product visuals", "Advertising-ready UGC"])}
${chips("usedFor", "Where the content will be used", UGC_USES)}
${f("videosRequired", "Number of videos", { type: "number" })}
${f("contentMode", "Organic or paid usage", { opts: ["Organic content", "Paid advertisements", "Both", "Not sure yet"] })}
${f("deliveryDate", "Preferred delivery date", { type: "date" })}
${f("budget", "Budget range", { ph: "Your budget range" })}
${f("additional", "Anything else", { full: true, rows: 3 })}
${fileField("Product brief (optional)", "PDF, Word, PowerPoint, image or ZIP · up to 15 MB")}
</div>`, "Send UGC Enquiry", "Thank you. Your UGC enquiry has been received and Shilpa's team will be in touch.");

const MK_FORM = formWrap("mediakit", `<div class="form__grid">
${f("name", "Your name", { req: true, auto: "name" })}
${f("brand", "Brand or company", { req: true, auto: "organization" })}
${f("email", "Work email", { type: "email", req: true, auto: "email" })}
${f("phone", "Contact number", { type: "tel", auto: "tel" })}
${f("website", "Website", { type: "url", ph: "https://", full: true })}
${f("message", "What are you planning?", { full: true, rows: 3 })}
</div>`, "Request Media Kit", "Thank you. Your media kit request has been received.");

const CONTACT_FORM = formWrap("contact", `<div class="form__grid">
${f("name", "Your name", { req: true, auto: "name" })}
${f("brand", "Brand or company", { auto: "organization" })}
${f("email", "Email address", { type: "email", auto: "email" })}
${f("phone", "Contact number", { type: "tel", auto: "tel" })}
${f("message", "Message", { full: true, rows: 4, req: true })}
</div>`, "Send Message", "Thank you. Your message has been received.");

// ---------- pages ----------
const pages = [];
pages.push({ file: "index.html", path: "/", title: "Shilpa Dasari — Premium Content Creator, UGC Creator & Brand Collaborator",
  description: "Creating stories that make brands unforgettable. Premium content creation, authentic UGC, storytelling and exclusive brand collaborations by Shilpa Dasari.",
  body: `<section class="hero" data-hero>
  <canvas class="hero__gl" aria-hidden="true"></canvas>
  <div class="hero__fallback" aria-hidden="true">${["ig-28", "ig-19", "ig-64"].map((id, i) => `<div class="hf hf--${i}">${pic(id, "", { eager: i === 0, sizes: "40vw" })}</div>`).join("")}</div>
  <div class="hero__copy">
    <span class="eyebrow" data-fade>Shilpa Dasari · Content Creator &amp; Brand Collaborator</span>
    <h1 class="hero__h" data-chars><span class="l">Creating Stories</span> <span class="l">That Make Brands</span> <span class="l"><em>Unforgettable.</em></span></h1>
    <p class="lead" data-fade>Premium content creation, authentic storytelling and meaningful brand collaborations designed to connect, inspire and elevate.</p>
    <div class="btns" data-fade><a class="btn btn--solid" href="/portfolio" data-magnetic>Explore My Work</a><a class="btn btn--line" href="/work-with-me#enquiry" data-magnetic>Collaborate With Me</a><a class="btn btn--gold" href="/media-kit#request" data-magnetic>Request Media Kit</a></div>
    <p class="hero__tag" data-fade>Where Creativity Meets Brand Identity.</p>
  </div>
  <div class="hero__meta" aria-hidden="true"><span class="hero__idx"><b data-hero-idx>01</b> / 09</span><span class="hero__scroll"><i></i>Scroll to enter</span></div>
</section>
<section class="kin" aria-label="Professional identity"><div class="kin__row" data-marquee="1"><div class="kin__t">${[...IDENTITY.slice(0, 3), ...IDENTITY.slice(0, 3)].map((x) => `<span>${x}</span>`).join("")}</div></div><div class="kin__row kin__row--o" data-marquee="-1"><div class="kin__t">${[...IDENTITY.slice(2), ...IDENTITY.slice(2)].map((x) => `<span>${x}</span>`).join("")}</div></div></section>
<section class="manifesto" id="intro">
  <div class="manifesto__img manifesto__img--a" data-depth="-14">${glimg("ig-23", "", { sizes: "30vw" })}</div>
  <div class="manifesto__img manifesto__img--b" data-depth="18">${glimg("ig-29", "", { sizes: "26vw" })}</div>
  <span class="eyebrow" data-fade>The approach</span>
  <p class="manifesto__p" data-words>Quality over quantity. Creativity over conventional advertising. Meaningful partnerships over ordinary promotions.</p>
  <p class="manifesto__s" data-fade>Content crafted with elegance, creativity and authenticity — for premium and niche brands rather than mass-market promotions.</p>
  <a class="link" href="/about" data-fade>About Shilpa</a>
</section>
<section class="work">${kicker("Selected work", "Stories, <em>beautifully</em> told")}<div class="wgrid" data-work></div><div class="center" data-fade><a class="btn btn--line" href="/portfolio" data-magnetic>Explore My Work</a></div></section>
<section class="hs" data-hs>
  <div class="hs__track">
    <div class="hs__panel hs__intro"><span class="eyebrow">Services</span><h2 class="k-title" data-chars>Content crafted to <em>elevate.</em></h2><p class="lead">Five disciplines, one standard — every collaboration tailored to the brand.</p><span class="hs__hint" aria-hidden="true">Scroll →</span></div>
    ${SERVICES.map(([t, d, items], i) => `<article class="hs__panel hs__svc"><div class="hs__img">${glimg(["ig-09", "ig-23", "ig-21", "ig-15", "ig-01"][i], "", { sizes: "(max-width:760px) 80vw, 34vw" })}</div><div class="hs__txt"><span class="hs__n">0${i + 1}</span><h3>${t}</h3><p>${d}</p><ul>${items.map((x) => `<li>${x}</li>`).join("")}</ul></div></article>`).join("")}
  </div>
</section>
${archive()}
${reelsBand()}
<section class="split split--ugc">
  <div class="split__img" data-depth="-10">${glimg("ig-11", "", { sizes: "(max-width:760px) 90vw, 44vw" })}</div>
  <div class="split__t"><span class="eyebrow" data-fade>UGC Studio</span><h2 class="k-title" data-chars>Authentic Content. <em>Premium Execution.</em></h2><p class="lead" data-fade>Engage Shilpa for content made for your own channels — ads, product pages, e-commerce and launches — without it needing to be published on her personal Instagram.</p><a class="btn btn--line" href="/ugc-studio" data-fade data-magnetic>Discover UGC Studio</a></div>
</section>
<section class="cats">${kicker("Brands we create for", "Premium &amp; niche, <em>by design.</em>")}${catList()}</section>
<section class="process"><div class="process__l">${kicker("Work With Me", "A considered, <em>five-step</em> process.", '<p class="muted" data-fade>Every collaboration is shaped around the brand, scope, deliverables, usage rights and campaign requirements.</p><a class="btn btn--solid" href="/work-with-me#enquiry" data-fade data-magnetic>Collaborate With Me</a>')}</div><div class="process__r">${steps()}</div></section>
<section class="insta">${igCard()}</section>
${finale("Let's make your brand <em>unforgettable.</em>")}`,
});

pages.push({ file: "about.html", path: "/about", title: "About Shilpa Dasari — Content Creator & Brand Storyteller",
  description: "Meet Shilpa Dasari: digital content creator, UGC creator, brand storyteller, creative collaborator and lifestyle content creator.",
  body: `${pageHero("About Shilpa", "Elegance, creativity &amp; <em>authenticity.</em>", "Shilpa Dasari is a digital creator sharing fashion, travel and lifestyle stories — and open to meaningful brand collaborations.", "ig-03")}
<section class="about">
  <div class="about__img" data-depth="-8"><div class="portrait" data-slot="portrait">${glimg("ig-55", "", { sizes: "(max-width:760px) 90vw, 40vw" })}</div></div>
  <div class="about__t"><span class="eyebrow" data-fade>The creator</span>
    <div data-bio><p class="lead" data-fade>Shilpa Dasari is a digital creator sharing fashion, travel and lifestyle stories on Instagram — and a self-declared hodophile, a lover of travel.</p><p data-fade>Her feed moves from festive sarees and evening wear to airport looks, heritage stays and rooftop dinners, with story highlights on Hospitality, Home and Fam Bam. She has tagged brands and places including The Leela Hyderabad, Taj Lake Palace, Tattva Wellness Spa at Le Méridien, Kérastase, As Label and Cords Theory.</p><p data-fade>Brands interested in working together can start with the collaboration enquiry form.</p></div>
    <h3 data-fade aria-level="2">Professional identity</h3><ul class="tags" data-fade>${IDENTITY.map((x) => `<li>${x}</li>`).join("")}</ul></div>
</section>
${hodo()}
<section class="values" data-theme="dark">${kicker("Values", "What every collaboration <em>stands for.</em>")}<div class="vgrid">${[["Quality over quantity", "Fewer, more meaningful collaborations — each given the attention it deserves."], ["Creativity over convention", "Storytelling and creative direction in place of conventional advertising."], ["Meaningful partnerships", "Partnerships with brands whose values and aesthetics genuinely align."]].map(([t, d], i) => `<article class="vcard" data-fade data-tilt><span class="vcard__n">0${i + 1}</span><h3>${t}</h3><p>${d}</p></article>`).join("")}</div></section>
<section class="insta">${igCard()}</section>
${finale("Where creativity meets <em>brand identity.</em>")}`,
});

pages.push({ file: "services.html", path: "/services", title: "Services — Content Creation, UGC & Brand Collaborations | Shilpa Dasari",
  description: "Premium content creation, UGC, brand awareness, exclusive brand collaborations and creative campaign development by Shilpa Dasari.",
  body: `${pageHero("Services", "Creative services for <em>premium</em> brands.", "From cinematic reels to advertising-ready UGC and long-term partnerships — every service is tailored to the brand, scope and campaign.", "ig-19")}
<section class="block">${serviceCols()}<p class="notice" data-fade>Fixed pricing is not displayed. Every collaboration is based on the brand, scope, deliverables, usage rights and campaign requirements.</p></section>
<section class="cats" data-theme="dark">${kicker("Target brand categories", "Focused on <em>premium &amp; niche</em> businesses.")}${catList()}</section>
${finale("Have a campaign <em>in mind?</em>")}`,
});

pages.push({ file: "portfolio.html", path: "/portfolio", title: "Portfolio — Campaigns, UGC & Reels | Shilpa Dasari",
  description: "An editorial portfolio of brand campaigns, UGC videos, fashion, beauty, food, travel, product photography and cinematic reels by Shilpa Dasari.",
  body: `${pageHero("Portfolio", "Stories, <em>beautifully</em> told.", "Brand campaigns, UGC, lifestyle and cinematic work — filter by category.", "ig-28")}
${archive("Turn the <em>archive</em>")}
<section class="block block--pf">
  <div class="filters" role="group" aria-label="Filter portfolio"><button type="button" aria-pressed="true" data-filter="all">All</button>${PCATS.map(([k, l]) => `<button type="button" aria-pressed="false" data-filter="${k}">${l}</button>`).join("")}</div>
  <div data-portfolio aria-live="polite"><p class="muted">Loading portfolio…</p></div>
</section>
${reelsBand()}
<section class="insta">${igCard()}</section>
<div class="modal" id="modal" role="dialog" aria-modal="true" aria-label="Portfolio item"><div class="modal__box"><button class="modal__x" type="button" aria-label="Close">×</button><div class="modal__body"></div></div></div>
${finale("Imagine your brand <em>here.</em>")}`,
});

pages.push({ file: "ugc-studio.html", path: "/ugc-studio", title: "UGC Studio — Authentic Content, Premium Execution | Shilpa Dasari",
  description: "Professionally created UGC for brand social accounts, Instagram and Facebook ads, product pages, e-commerce and launches — no posting on a personal account required.",
  body: `${pageHero("UGC Studio", "Authentic Content. <em>Premium Execution.</em>", "Brands can engage Shilpa for content creation without necessarily requiring the content to be published on her personal Instagram account.", "ig-53")}
<section class="split"><div class="split__img" data-depth="-10">${glimg("ig-58", "", { sizes: "(max-width:760px) 90vw, 44vw" })}</div><div class="split__t"><span class="eyebrow" data-fade>Why UGC</span><h2 class="k-title" data-chars>Content that feels <em>real</em> — and performs like it.</h2><p class="lead" data-fade>User-generated content brings an authentic, relatable voice to your brand. Created with a premium eye, it builds trust and gives your campaigns ready-to-use assets for every channel.</p><p data-fade>You receive professionally produced content for your own channels, shaped around your product, audience and usage requirements.</p></div></section>
<section class="cats" data-theme="dark">${kicker("Created for", "Wherever your brand <em>lives.</em>")}${catList(UGC_USES)}</section>
<section class="block">${kicker("What's included", "UGC <em>formats</em>")}${serviceCols([SERVICES[1]])}</section>
<section class="formsec" id="ugc-enquiry"><div class="formsec__l">${kicker("UGC enquiry", "Tell us about your <em>product.</em>", '<p class="muted" data-fade>No fixed pricing — every UGC project is scoped around deliverables and usage rights.</p>')}</div><div class="form-card">${UGC_FORM}</div></section>`,
});

pages.push({ file: "brand-collaborations.html", path: "/brand-collaborations", title: "Brand Collaborations | Shilpa Dasari",
  description: "Confirmed and approved brand collaborations, campaign highlights and testimonials from Shilpa Dasari's partnerships.",
  body: `${pageHero("Brand Collaborations", "Partnerships built on <em>shared values.</em>", "A curated showcase of confirmed and approved collaborations.", "ig-64")}
<section class="block"><div data-logos></div><div data-collabs><p class="muted">Loading collaborations…</p></div></section>
<section class="block block--tint tagged-sec">${kicker("Hosted &amp; featured", "Brands &amp; places <em>she has tagged</em>", '<p class="muted" data-fade>Brands and places Shilpa has tagged in her Instagram posts; “hosted” is the word she uses on those posts. Tagging is not a statement of a paid partnership or endorsement — confirmed collaborations are listed above once they are approved.</p>')}${taggedList()}</section>
<section class="block">${kicker("Testimonials", "In their <em>words.</em>")}<div data-testimonials></div></section>
${finale("Become the next <em>story.</em>")}`,
});

pages.push({ file: "media-kit.html", path: "/media-kit", title: "Media Kit — Shilpa Dasari",
  description: "Request Shilpa Dasari's media kit: creator introduction, content categories, audience insights, services and partnership opportunities.",
  body: `${pageHero("Media Kit", "Everything a brand needs to <em>know.</em>", "An overview of the creator, content, audience and partnership opportunities. Request the full media kit below.", "ig-01")}
<section class="split"><div class="split__t"><span class="eyebrow" data-fade>Creator introduction</span><h2 class="k-title" data-chars>Shilpa <em>Dasari</em></h2><p class="muted" data-fade>Premium Content Creator | UGC Creator | Brand Collaborator</p><div data-mk-intro><p class="lead" data-fade>A digital creator in fashion, travel and lifestyle — creating elegant, authentic content and meaningful collaborations with premium and niche brands.</p></div></div><div class="split__img" data-depth="10">${glimg("ig-13", "", { sizes: "(max-width:760px) 90vw, 40vw" })}</div></section>
<section class="block block--tint">${kicker("Audience &amp; reach", "Audience <em>insights</em>")}<div data-stats></div></section>
<section class="block">${kicker("Professional photographs", "The <em>look</em>")}<div data-photos></div></section>
<section class="block" data-theme="dark">${kicker("Inside the media kit", "What's <em>included</em>")}<div class="kit">${[["Creator introduction", "Who Shilpa is and the stories she tells."], ["Professional photographs", "Editorial portraits and lifestyle imagery."], ["Content categories", "Fashion, beauty, lifestyle, food, travel and more."], ["Audience demographics", "Who the content reaches."], ["Instagram follower count", "Current, verified figures."], ["Average reach", "Typical reach across content formats."], ["Engagement statistics", "How the audience interacts."], ["Previous collaborations", "Confirmed and approved partnerships."], ["Available services", "Content, UGC, awareness and collaborations."], ["Partnership opportunities", "Campaigns, ambassadorships and experiences."]].map(([t, d], i) => `<div class="kit__item" data-fade><span>${String(i + 1).padStart(2, "0")}</span><h3>${t}</h3><p>${d}</p></div>`).join("")}</div></section>
<section class="block">${kicker("Content categories", "Content <em>categories</em>")}<ul class="tags tags--lg" data-fade>${PCATS.map(([, l]) => `<li>${l}</li>`).join("")}</ul></section>
<section class="formsec" id="request"><div class="formsec__l">${kicker("Request or download", "Request the <em>media kit.</em>", '<p class="muted" data-fade>Share a few details and the media kit will be available to download right away when it\'s published — otherwise Shilpa\'s team will share it with you directly.</p>')}</div><div class="form-card">${MK_FORM}</div></section>`,
});

pages.push({ file: "work-with-me.html", path: "/work-with-me", title: "Work With Me — Collaboration Process | Shilpa Dasari",
  description: "How brand collaborations with Shilpa Dasari work: a five-step process from requirements to delivery, tailored to every brand. Submit a collaboration enquiry.",
  body: `${pageHero("Work With Me", "The collaboration <em>process.</em>", "Five considered steps, from your first brief to final, approved content.", "ig-55")}
<section class="process"><div class="process__l">${kicker("Process", "Five <em>steps.</em>", '<p class="notice" data-fade>There is no fixed pricing. Every collaboration is based on the brand, scope, deliverables, usage rights and campaign requirements, and you receive a customised proposal.</p>')}</div><div class="process__r">${steps()}</div></section>
<section class="formsec formsec--wide" id="enquiry"><div class="formsec__l">${kicker("Step 1", "Brand collaboration <em>enquiry</em>", '<p class="muted" data-fade>Share your brand requirements — the more detail, the more tailored the proposal.</p>')}</div><div class="form-card">${COLLAB_FORM}</div></section>`,
});

pages.push({ file: "contact.html", path: "/contact", title: "Contact Shilpa Dasari — Brand Enquiries",
  description: "Contact Shilpa Dasari for brand collaborations, UGC and content creation enquiries.",
  body: `${pageHero("Contact", "Let's <em>connect.</em>", "For collaborations, UGC and content enquiries.", "ig-31")}
<section class="formsec"><div class="formsec__l"><span class="eyebrow" data-fade>Shilpa Dasari</span><p data-fade style="margin:16px 0 30px">Premium Content Creator | UGC Creator | Brand Collaborator</p>
<div class="contact-list" data-contact data-fade><a href="${IG}" target="_blank" rel="noopener"><small>Instagram</small><span>@shilpa_dasari</span></a></div>
<div class="btns" data-fade style="margin-top:30px"><a class="btn btn--solid" href="/work-with-me#enquiry" data-magnetic>Collaborate With Me</a><a class="btn btn--line" href="/media-kit#request" data-magnetic>Request Media Kit</a></div></div>
<div class="form-card"><h3 style="margin-bottom:18px" aria-level="2">Send a message</h3>${CONTACT_FORM}</div></section>`,
});

pages.push({ file: "404.html", path: "/404", title: "Page not found — Shilpa Dasari", description: "This page could not be found.",
  body: `${pageHero("404", "This page has <em>moved on.</em>", "The page you were looking for isn't here.", "ig-20")}<section class="block"><a class="btn btn--solid" href="/">Return home</a></section>` });

for (const pg of pages) out(pg.file, layout(pg));

// sitemap / robots
const today = new Date().toISOString().slice(0, 10);
out("sitemap.xml", `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${NAV.map(([h]) => `  <url><loc>${SITE}${h === "/" ? "/" : h}</loc><lastmod>${today}</lastmod><priority>${h === "/" ? "1.0" : "0.8"}</priority></url>`).join("\n")}\n</urlset>\n`);
out("robots.txt", `User-agent: *\nAllow: /\nDisallow: /admin\nDisallow: /api/\n\nSitemap: ${SITE}/sitemap.xml\n`);
out("favicon.svg", `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><rect width="64" height="64" fill="#141210"/><rect x="4" y="4" width="56" height="56" fill="none" stroke="#A3844F" stroke-width="1"/><text x="32" y="42" text-anchor="middle" font-family="Georgia,serif" font-style="italic" font-size="28" fill="#E8D9C0">SD</text></svg>`);

const fdir = (pkg) => path.join(root, "node_modules", pkg, "files");
fs.mkdirSync(path.join(root, "assets/fonts"), { recursive: true });
for (const [src, dst] of [["@fontsource-variable/playfair-display", "playfair"], ["@fontsource-variable/jost", "jost"]]) {
  const name = dst === "playfair" ? "playfair-display" : "jost";
  for (const style of dst === "playfair" ? ["normal", "italic"] : ["normal"]) fs.copyFileSync(path.join(fdir(src), `${name}-latin-wght-${style}.woff2`), path.join(root, `assets/fonts/${dst}-latin-wght-${style}.woff2`));
}
fs.mkdirSync(path.join(root, "assets/css"), { recursive: true });
fs.copyFileSync(path.join(root, "src/css/site.css"), path.join(root, "assets/css/site.css"));
fs.copyFileSync(path.join(root, "src/css/admin.css"), path.join(root, "assets/css/admin.css"));
fs.rmSync(path.join(root, "assets/js"), { recursive: true, force: true });
await esbuild({ entryPoints: { site: "src/js/site.js" }, outdir: path.join(root, "assets/js"), bundle: true, splitting: true, minify: true, format: "esm", chunkNames: "chunks/[name]-[hash]", target: ["es2020", "safari15"], platform: "browser", logLevel: "warning" });
await esbuild({ entryPoints: { admin: "src/js/admin.js" }, outdir: path.join(root, "assets/js"), bundle: true, minify: true, format: "iife", target: ["es2020", "safari15"], platform: "browser", logLevel: "warning" });
out("admin/index.html", fs.readFileSync(path.join(root, "src/admin.html"), "utf8").replaceAll("__V__", V));
console.log("built", pages.length, "pages");
