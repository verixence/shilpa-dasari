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

function layout({ path: p, title, description, body, jsonld = [] }) {
  const url = SITE + (p === "/" ? "/" : p);
  const person = {
    "@context": "https://schema.org", "@type": "Person", name: "Shilpa Dasari", url: SITE + "/",
    jobTitle: "Premium Content Creator, UGC Creator and Brand Collaborator",
    description: "Digital content creator, UGC creator, brand storyteller, creative collaborator and lifestyle content creator.",
    sameAs: [IG], knowsAbout: ["Content creation", "User-generated content", "Brand storytelling", "Brand collaborations", "Lifestyle content"],
  };
  const ld = [person, { "@context": "https://schema.org", "@type": "WebPage", name: title, url, description, isPartOf: { "@type": "WebSite", name: "Shilpa Dasari", url: SITE + "/" } }, ...jsonld];
  const nav = NAV.map(([h, l]) => `<a href="${h}"${h === p ? ' aria-current="page"' : ""}>${l}</a>`).join("");
  const mnav = NAV.map(([h, l], i) => `<a href="${h}"${h === p ? ' aria-current="page"' : ""}>${l}<small>0${i + 1}</small></a>`).join("");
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
<link rel="preload" href="/assets/fonts/jost-latin-wght-normal.woff2" as="font" type="font/woff2" crossorigin>
<link rel="stylesheet" href="/assets/css/site.css?v=${V}">
<script>document.documentElement.classList.remove("no-js");try{if(sessionStorage.getItem("sd-tr")){document.documentElement.classList.add("is-arriving");sessionStorage.removeItem("sd-tr")}}catch(e){}</script>
<script type="application/ld+json">${JSON.stringify(ld.length === 1 ? ld[0] : ld)}</script>
</head>
<body data-page="${p}">
<a class="skip" href="#main">Skip to content</a>
<div class="curtain" aria-hidden="true"><span class="curtain__mark">Shilpa Dasari</span><span class="curtain__line"></span></div>
<header class="hdr" id="hdr">
  <div class="wrap hdr__in">
    <a class="mark" href="/" aria-label="Shilpa Dasari, home"><span class="mark__name">Shilpa Dasari</span><span class="mark__sub">Content · UGC · Collaborations</span></a>
    <nav class="nav" aria-label="Main">${nav}</nav>
    <button class="burger" id="burger" aria-label="Open menu" aria-expanded="false" aria-controls="mnav"><span></span><span></span></button>
  </div>
</header>
<nav class="mnav" id="mnav" aria-label="Mobile">${mnav}<a class="btn btn--solid" href="/work-with-me#enquiry">Collaborate With Me</a></nav>
<main id="main">
${body}
</main>
<footer class="ftr">
  <div class="wrap">
    <div class="ftr__top">
      <div>
        <div class="mark"><span class="mark__name">Shilpa Dasari</span></div>
        <p style="margin-top:18px;max-width:38ch">Premium Content Creator | UGC Creator | Brand Collaborator</p>
        <p class="it" style="color:var(--champagne);font-family:var(--serif)">Where Creativity Meets Brand Identity.</p>
      </div>
      <div><h4>Explore</h4><ul>${NAV.slice(1, 6).map(([h, l]) => `<li><a href="${h}">${l}</a></li>`).join("")}</ul></div>
      <div><h4>Connect</h4><ul id="ftr-connect">
        <li><a href="${IG}" target="_blank" rel="noopener">Instagram · @shilpa_dasari</a></li>
        <li><a href="/media-kit">Media Kit</a></li><li><a href="/work-with-me">Work With Me</a></li><li><a href="/contact">Contact</a></li>
      </ul></div>
    </div>
    <div class="ftr__bot">
      <span>© ${new Date().getFullYear()} Shilpa Dasari. All rights reserved.</span>
      <span>Website Development &amp; Business Support by <a href="${AMERSPHERE}" target="_blank" rel="noopener">Amersphere</a></span>
    </div>
  </div>
</footer>
<a class="wa" id="wa" href="#" target="_blank" rel="noopener" aria-label="Chat on WhatsApp"><svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M12 2a10 10 0 0 0-8.6 15.1L2 22l5-1.3A10 10 0 1 0 12 2Zm0 18.2a8.2 8.2 0 0 1-4.2-1.1l-.3-.2-3 .8.8-2.9-.2-.3A8.2 8.2 0 1 1 12 20.2Zm4.5-6.1c-.2-.1-1.5-.7-1.7-.8-.2-.1-.4-.1-.6.1l-.8 1c-.1.2-.3.2-.5.1a6.7 6.7 0 0 1-3.3-2.9c-.2-.4.2-.4.7-1.3.1-.2 0-.3 0-.4l-.8-1.8c-.2-.5-.4-.4-.6-.4h-.5a1 1 0 0 0-.7.3 3 3 0 0 0-.9 2.2 5.2 5.2 0 0 0 1.1 2.8 11.9 11.9 0 0 0 4.6 4c1.7.7 2.4.8 3.2.7a2.8 2.8 0 0 0 1.8-1.3 2.3 2.3 0 0 0 .2-1.3c-.1-.1-.3-.2-.5-.3Z"/></svg></a>
<script type="module" src="/assets/js/site.js?v=${V}"></script>
</body>
</html>`;
}

const reelsHtml = (onPortfolio = false) => `<section class="section reels-sec${onPortfolio ? "" : " section--ink"}" aria-label="Reels"><div class="wrap"><div class="head${onPortfolio ? "" : ""}"><span class="eyebrow rv">Reels &amp; cinematic stories</span><h2 class="rv" data-split>The <em>film strip</em></h2></div></div>
<div class="reels" data-reels tabindex="0" aria-roledescription="carousel" aria-label="Reels carousel"><div class="reels__stage"></div></div>
<div class="wrap reels__ctl"><button type="button" class="reels__btn" data-reel-prev aria-label="Previous reel">←</button><span class="reels__count" aria-live="polite"></span><button type="button" class="reels__btn" data-reel-next aria-label="Next reel">→</button></div></section>`;
const pageHero = (eyebrow, title, lead) => `<section class="phero"><div class="wrap"><span class="eyebrow rv">${eyebrow}</span><h1 class="rv" data-split>${title}</h1>${lead ? `<p class="lead rv">${lead}</p>` : ""}</div></section>`;
const pillarsHtml = (list = SERVICES) => `<div class="pillars">${list.map(([t, d, items], i) => `<article class="pillar rv"><span class="pillar__n">0${i + 1}</span><h3>${t}</h3><p class="muted" style="margin:0">${d}</p><ul>${items.map((x) => `<li>${x}</li>`).join("")}</ul></article>`).join("")}</div>`;
const stepsHtml = (full = true) => `<div class="steps">${STEPS.map(([t, d], i) => `<div class="step rv"><span class="step__n">0${i + 1}</span><div><h3>Step ${i + 1}: ${t}</h3>${full ? `<p class="muted" style="margin:0">${d}</p>` : ""}</div></div>`).join("")}</div>`;
const catsHtml = () => `<div class="cats">${CATEGORIES.map((c) => `<span class="rv">${c}</span>`).join("")}</div>`;
const ctaBand = (h, p) => `<section class="section section--ink"><div class="wrap cta-band"><span class="eyebrow rv">Let's create together</span><h2 class="rv" data-split>${h}</h2><p class="lead rv" style="color:#CFC5B6">${p}</p><div class="btns rv" style="justify-content:center"><a class="btn btn--line" href="/work-with-me#enquiry">Collaborate With Me</a><a class="btn btn--line" href="/media-kit#request">Request Media Kit</a></div></div></section>`;
const igCard = () => `<div class="ig-card rv"><span class="ring">SD</span><div><span class="eyebrow">On Instagram</span><h3 style="margin-top:8px">@shilpa_dasari</h3><p class="muted" style="margin:6px 0 0">Follow the latest stories, reels and collaborations on Instagram.</p></div><a class="btn btn--line" href="${IG}" target="_blank" rel="noopener">${igIcon} View Profile</a></div>`;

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
  body: `<section class="hero" data-tilt-host>
  <div class="hero__silk" aria-hidden="true"></div>
  <canvas class="hero__gl" aria-hidden="true"></canvas>
  <div class="wrap hero__grid">
  <div class="hero__copy">
    <span class="eyebrow fade-in">Shilpa Dasari · Content Creator &amp; Brand Collaborator</span>
    <h1><span class="ln"><span>Creating Stories</span></span><span class="ln"><span>That Make Brands</span></span><span class="ln"><span><em>Unforgettable.</em></span></span></h1>
    <p class="lead fade-in">Premium content creation, authentic storytelling and meaningful brand collaborations designed to connect, inspire and elevate.</p>
    <div class="btns fade-in"><a class="btn btn--solid" href="/portfolio">Explore My Work</a><a class="btn btn--line" href="/work-with-me#enquiry">Collaborate With Me</a><a class="btn btn--gold" href="/media-kit#request">Request Media Kit</a></div>
    <p class="hero__tag fade-in">Where Creativity Meets Brand Identity.</p>
  </div>
  <div class="hero__visual">
    <div class="stage" data-tilt="7">
      <div class="layer layer--plate" aria-hidden="true"></div>
      <div class="layer layer--line" aria-hidden="true"></div>
      <div class="frame layer layer--img" data-slot="hero"><div class="frame__ph"><div><span class="mono">SD</span><small>Portrait · coming soon</small></div></div><div class="frame__cap"><span>Shilpa Dasari</span><span>Content Creator</span></div></div>
      <div class="hero__badge layer layer--float"><small>Focus</small>Premium &amp; niche brands</div>
      <svg class="seal layer layer--seal" viewBox="0 0 200 200" aria-hidden="true"><defs><path id="sealc" d="M100,100 m-74,0 a74,74 0 1,1 148,0 a74,74 0 1,1 -148,0"/></defs><circle cx="100" cy="100" r="96" fill="#141210"/><circle cx="100" cy="100" r="88" fill="none" stroke="#A3844F" stroke-width=".8"/><text font-family="Jost,sans-serif" font-size="13.2" letter-spacing="3.1" fill="#E8D9C0"><textPath href="#sealc">WHERE CREATIVITY MEETS BRAND IDENTITY ✦ </textPath></text><text x="100" y="112" text-anchor="middle" font-family="Playfair,Georgia,serif" font-style="italic" font-size="34" fill="#E8D9C0">SD</text></svg>
    </div>
  </div>
</div>
<a class="hero__scroll" href="#intro" aria-label="Scroll to content"><span></span>Scroll</a>
</section>
<div class="marq" aria-label="Professional identity"><div class="marq__track">${[...IDENTITY, ...IDENTITY].map((x) => `<span>${x}</span>`).join("")}</div></div>
<section class="section" id="intro"><div class="wrap split">
  <div><span class="eyebrow rv">The approach</span><h2 class="rv" data-split style="margin-top:22px">Quality over quantity. <em>Meaningful</em> over ordinary.</h2></div>
  <div class="rv"><p class="lead">Every collaboration is approached as a story worth telling — crafted with elegance, creativity and authenticity for premium and niche brands rather than mass-market promotions.</p><p class="muted">Creativity over conventional advertising. Meaningful partnerships over ordinary promotions. Content that feels personal, considered and unmistakably on-brand.</p><a class="link" href="/about">About Shilpa</a></div>
</div></section>
<section class="section section--tint"><div class="wrap"><div class="head"><span class="eyebrow rv">Services</span><h2 class="rv" data-split>Content crafted to <em>elevate</em> your brand.</h2></div>${pillarsHtml(SERVICES.slice(0, 3))}<div style="margin-top:40px" class="rv"><a class="link" href="/services">All services</a></div></div></section>
<section class="section"><div class="wrap"><div class="head"><span class="eyebrow rv">Portfolio</span><h2 class="rv" data-split>Selected <em>work</em></h2></div><div data-featured class="rv"></div><div style="margin-top:40px" class="rv"><a class="btn btn--line" href="/portfolio">Explore My Work</a></div></div></section>
${reelsHtml()}
<section class="section section--ink"><div class="wrap split">
  <div><span class="eyebrow rv">UGC Studio</span><h2 class="rv" data-split style="margin-top:22px">Authentic Content. <em>Premium Execution.</em></h2></div>
  <div class="rv"><p class="lead" style="color:#E6DCCB">Engage Shilpa for content made for your own channels — ads, product pages, e-commerce and launches — without it needing to be published on her personal Instagram.</p><a class="btn btn--line" href="/ugc-studio">Discover UGC Studio</a></div>
</div></section>
<section class="section"><div class="wrap"><div class="head"><span class="eyebrow rv">Brands we create for</span><h2 class="rv" data-split>Premium &amp; niche, <em>by design.</em></h2></div>${catsHtml()}</div></section>
<section class="section section--tint"><div class="wrap split"><div><span class="eyebrow rv">Work With Me</span><h2 class="rv" data-split style="margin-top:22px">A considered, <em>five-step</em> process.</h2><p class="muted rv" style="margin-top:20px">Every collaboration is shaped around the brand, scope, deliverables, usage rights and campaign requirements.</p><a class="btn btn--solid rv" href="/work-with-me#enquiry" style="margin-top:14px">Collaborate With Me</a></div>${stepsHtml(false)}</div></section>
<section class="section"><div class="wrap">${igCard()}</div></section>
${ctaBand("Let's make your brand <em>unforgettable.</em>", "Share your brand and campaign goals — every collaboration begins with a conversation.")}`,
});

pages.push({ file: "about.html", path: "/about", title: "About Shilpa Dasari — Content Creator & Brand Storyteller",
  description: "Meet Shilpa Dasari: digital content creator, UGC creator, brand storyteller, creative collaborator and lifestyle content creator.",
  body: `${pageHero("About Shilpa", "Elegance, creativity &amp; <em>authenticity.</em>", "Shilpa Dasari is a digital content creator and brand collaborator building stories for premium and niche brands.")}
<section class="section"><div class="wrap split">
  <div class="rv"><div class="frame" data-slot="portrait" data-reveal-frame><div class="frame__ph"><div><span class="mono">SD</span><small>Portrait · coming soon</small></div></div></div></div>
  <div>
    <span class="eyebrow rv">The creator</span>
    <div class="rv" data-bio style="margin-top:22px"><p class="lead">Shilpa creates content that brings brands to life through creative storytelling, refined visuals and genuine experiences — designed to connect with audiences and leave a lasting impression.</p><p class="muted">Her work spans premium content creation, UGC, brand awareness campaigns, exclusive collaborations and creative campaign development, with a focus on brands that value quality, craft and distinctiveness.</p></div>
    <h3 class="rv" style="margin:36px 0 16px">Professional identity</h3>
    <div class="cats rv">${IDENTITY.map((x) => `<span>${x}</span>`).join("")}</div>
  </div>
</div></section>
<section class="section section--tint"><div class="wrap"><div class="head"><span class="eyebrow rv">Values</span><h2 class="rv" data-split>What every collaboration <em>stands for.</em></h2></div>
<div class="pillars">${[["Quality over quantity", "Fewer, more meaningful collaborations — each given the attention it deserves."], ["Creativity over convention", "Storytelling and creative direction in place of conventional advertising."], ["Meaningful partnerships", "Partnerships with brands whose values and aesthetics genuinely align."]].map(([t, d], i) => `<article class="pillar rv"><span class="pillar__n">0${i + 1}</span><h3>${t}</h3><p class="muted" style="margin:0">${d}</p></article>`).join("")}</div></div></section>
<section class="section"><div class="wrap">${igCard()}</div></section>
${ctaBand("Where creativity meets <em>brand identity.</em>", "Let's explore what we can create together.")}`,
});

pages.push({ file: "services.html", path: "/services", title: "Services — Content Creation, UGC & Brand Collaborations | Shilpa Dasari",
  description: "Premium content creation, UGC, brand awareness, exclusive brand collaborations and creative campaign development by Shilpa Dasari.",
  body: `${pageHero("Services", "Creative services for <em>premium</em> brands.", "From cinematic reels to advertising-ready UGC and long-term partnerships — every service is tailored to the brand, scope and campaign.")}
<section class="section"><div class="wrap">${pillarsHtml()}<p class="notice rv" style="margin-top:40px">Fixed pricing is not displayed. Every collaboration is based on the brand, scope, deliverables, usage rights and campaign requirements.</p></div></section>
<section class="section section--tint"><div class="wrap"><div class="head"><span class="eyebrow rv">Target brand categories</span><h2 class="rv" data-split>Focused on <em>premium &amp; niche</em> businesses.</h2></div>${catsHtml()}</div></section>
${ctaBand("Have a campaign in mind?", "Tell us about your brand and the story you want to tell.")}`,
});

pages.push({ file: "portfolio.html", path: "/portfolio", title: "Portfolio — Campaigns, UGC & Reels | Shilpa Dasari",
  description: "An editorial portfolio of brand campaigns, UGC videos, fashion, beauty, food, travel, product photography and cinematic reels by Shilpa Dasari.",
  body: `${pageHero("Portfolio", "Stories, <em>beautifully</em> told.", "Brand campaigns, UGC, lifestyle and cinematic work — filter by category.")}
${reelsHtml(true)}
<section class="section" style="padding-top:60px"><div class="wrap">
  <div class="filters" role="group" aria-label="Filter portfolio"><button type="button" aria-pressed="true" data-filter="all">All</button>${PCATS.map(([k, l]) => `<button type="button" aria-pressed="false" data-filter="${k}">${l}</button>`).join("")}</div>
  <div data-portfolio aria-live="polite"><p class="muted">Loading portfolio…</p></div>
  <div style="margin-top:60px">${igCard()}</div>
</div></section>
<div class="modal" id="modal" role="dialog" aria-modal="true" aria-label="Portfolio item"><div class="modal__box"><button class="modal__x" type="button" aria-label="Close">×</button><div class="modal__body"></div></div></div>
${ctaBand("Imagine your brand <em>here.</em>", "Let's create something unforgettable together.")}`,
});

pages.push({ file: "ugc-studio.html", path: "/ugc-studio", title: "UGC Studio — Authentic Content, Premium Execution | Shilpa Dasari",
  description: "Professionally created UGC for brand social accounts, Instagram and Facebook ads, product pages, e-commerce and launches — no posting on a personal account required.",
  body: `${pageHero("UGC Studio", "Authentic Content. <em>Premium Execution.</em>", "Brands can engage Shilpa for content creation without necessarily requiring the content to be published on her personal Instagram account.")}
<section class="section"><div class="wrap split">
  <div><span class="eyebrow rv">Why UGC</span><h2 class="rv" data-split style="margin-top:22px">Content that feels <em>real</em> — and performs like it.</h2></div>
  <div class="rv"><p class="lead">User-generated content brings an authentic, relatable voice to your brand. Created with a premium eye, it builds trust and gives your campaigns ready-to-use assets for every channel.</p><p class="muted">You receive professionally produced content for your own channels, shaped around your product, audience and usage requirements.</p></div>
</div></section>
<section class="section section--tint"><div class="wrap"><div class="head"><span class="eyebrow rv">Created for</span><h2 class="rv" data-split>Wherever your brand <em>lives.</em></h2></div>
<div class="pillars">${UGC_USES.map((u, i) => `<article class="pillar rv"><span class="pillar__n">0${i + 1}</span><h3>${u}</h3></article>`).join("")}</div></div></section>
<section class="section"><div class="wrap"><div class="head"><span class="eyebrow rv">What's included</span><h2 class="rv" data-split>UGC <em>formats</em></h2></div>${pillarsHtml([SERVICES[1]])}</div></section>
<section class="section section--tint" id="ugc-enquiry"><div class="wrap"><div class="head"><span class="eyebrow rv">UGC enquiry</span><h2 class="rv" data-split>Tell us about your <em>product.</em></h2><p class="muted rv">No fixed pricing — every UGC project is scoped around deliverables and usage rights.</p></div><div class="form-card rv">${UGC_FORM}</div></div></section>`,
});

pages.push({ file: "brand-collaborations.html", path: "/brand-collaborations", title: "Brand Collaborations | Shilpa Dasari",
  description: "Confirmed and approved brand collaborations, campaign highlights and testimonials from Shilpa Dasari's partnerships.",
  body: `${pageHero("Brand Collaborations", "Partnerships built on <em>shared values.</em>", "A curated showcase of confirmed and approved collaborations.")}
<section class="section"><div class="wrap">
  <div data-logos></div>
  <div data-collabs><p class="muted">Loading collaborations…</p></div>
</div></section>
<section class="section section--tint"><div class="wrap"><div class="head"><span class="eyebrow rv">Testimonials</span><h2 class="rv" data-split>In their <em>words.</em></h2></div><div data-testimonials></div></div></section>
${ctaBand("Become the next <em>story.</em>", "Exclusive collaborations for premium and niche brands.")}`,
});

pages.push({ file: "media-kit.html", path: "/media-kit", title: "Media Kit — Shilpa Dasari",
  description: "Request Shilpa Dasari's media kit: creator introduction, content categories, audience insights, services and partnership opportunities.",
  body: `${pageHero("Media Kit", "Everything a brand needs to <em>know.</em>", "An overview of the creator, content, audience and partnership opportunities. Request the full media kit below.")}
<section class="section"><div class="wrap split">
  <div><span class="eyebrow rv">Creator introduction</span><h2 class="rv" data-split style="margin-top:22px">Shilpa <em>Dasari</em></h2><p class="muted rv" style="margin-top:14px">Premium Content Creator | UGC Creator | Brand Collaborator</p></div>
  <div class="rv" data-mk-intro><p class="lead">A digital content creator and brand storyteller focused on premium and niche brands — creating elegant, authentic content and meaningful collaborations.</p></div>
</div></section>
<section class="section section--tint"><div class="wrap"><div class="head"><span class="eyebrow rv">Audience &amp; reach</span><h2 class="rv" data-split>Audience <em>insights</em></h2></div><div data-stats class="rv"></div></div></section>
<section class="section"><div class="wrap"><div class="head"><span class="eyebrow rv">Professional photographs</span><h2 class="rv" data-split>The <em>look</em></h2></div><div data-photos class="rv"></div></div></section>
<section class="section section--tint"><div class="wrap"><div class="head"><span class="eyebrow rv">Inside the media kit</span><h2 class="rv" data-split>What's <em>included</em></h2></div>
<div class="kit">${[["Creator introduction", "Who Shilpa is and the stories she tells."], ["Professional photographs", "Editorial portraits and lifestyle imagery."], ["Content categories", "Fashion, beauty, lifestyle, food, travel and more."], ["Audience demographics", "Who the content reaches."], ["Instagram follower count", "Current, verified figures."], ["Average reach", "Typical reach across content formats."], ["Engagement statistics", "How the audience interacts."], ["Previous collaborations", "Confirmed and approved partnerships."], ["Available services", "Content, UGC, awareness and collaborations."], ["Partnership opportunities", "Campaigns, ambassadorships and experiences."]].map(([t, d]) => `<div class="kit__item rv"><h3>${t}</h3><p>${d}</p></div>`).join("")}</div></div></section>
<section class="section"><div class="wrap"><div class="head"><span class="eyebrow rv">Content categories</span><h2 class="rv" data-split>Content <em>categories</em></h2></div><div class="cats">${PCATS.map(([, l]) => `<span class="rv">${l}</span>`).join("")}</div></div></section>
<section class="section section--tint" id="request"><div class="wrap split">
  <div><span class="eyebrow rv">Request or download</span><h2 class="rv" data-split style="margin-top:22px">Request the <em>media kit.</em></h2><p class="muted rv" style="margin-top:18px">Share a few details and the media kit will be available to download right away when it's published — otherwise Shilpa's team will share it with you directly.</p></div>
  <div class="form-card rv">${MK_FORM}</div>
</div></section>`,
});

pages.push({ file: "work-with-me.html", path: "/work-with-me", title: "Work With Me — Collaboration Process | Shilpa Dasari",
  description: "How brand collaborations with Shilpa Dasari work: a five-step process from requirements to delivery, tailored to every brand. Submit a collaboration enquiry.",
  body: `${pageHero("Work With Me", "The collaboration <em>process.</em>", "Five considered steps, from your first brief to final, approved content.")}
<section class="section"><div class="wrap">${stepsHtml(true)}<p class="notice rv" style="margin-top:44px">There is no fixed pricing. Every collaboration is based on the brand, scope, deliverables, usage rights and campaign requirements, and you receive a customised proposal.</p></div></section>
<section class="section section--tint" id="enquiry"><div class="wrap"><div class="head"><span class="eyebrow rv">Step 1</span><h2 class="rv" data-split>Brand collaboration <em>enquiry</em></h2><p class="muted rv">Share your brand requirements — the more detail, the more tailored the proposal.</p></div><div class="form-card rv">${COLLAB_FORM}</div></div></section>`,
});

pages.push({ file: "contact.html", path: "/contact", title: "Contact Shilpa Dasari — Brand Enquiries",
  description: "Contact Shilpa Dasari for brand collaborations, UGC and content creation enquiries.",
  body: `${pageHero("Contact", "Let's <em>connect.</em>", "For collaborations, UGC and content enquiries.")}
<section class="section"><div class="wrap split">
  <div>
    <span class="eyebrow rv">Shilpa Dasari</span>
    <p class="rv" style="margin:16px 0 30px">Premium Content Creator | UGC Creator | Brand Collaborator</p>
    <div class="contact-list rv" data-contact>
      <a href="${IG}" target="_blank" rel="noopener"><small>Instagram</small><span>@shilpa_dasari</span></a>
    </div>
    <div class="btns rv" style="margin-top:30px"><a class="btn btn--solid" href="/work-with-me#enquiry">Collaborate With Me</a><a class="btn btn--line" href="/media-kit#request">Request Media Kit</a></div>
  </div>
  <div class="form-card rv"><h3 style="margin-bottom:18px">Send a message</h3>${CONTACT_FORM}</div>
</div></section>`,
});

pages.push({ file: "404.html", path: "/404", title: "Page not found — Shilpa Dasari", description: "This page could not be found.",
  body: `${pageHero("404", "This page has <em>moved on.</em>", "The page you were looking for isn't here.")}<section class="section"><div class="wrap"><a class="btn btn--solid" href="/">Return home</a></div></section>` });

for (const pg of pages) out(pg.file, layout(pg));

// sitemap / robots
const today = new Date().toISOString().slice(0, 10);
out("sitemap.xml", `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${NAV.map(([h]) => `  <url><loc>${SITE}${h === "/" ? "/" : h}</loc><lastmod>${today}</lastmod><priority>${h === "/" ? "1.0" : "0.8"}</priority></url>`).join("\n")}\n</urlset>\n`);
out("robots.txt", `User-agent: *\nAllow: /\nDisallow: /admin\nDisallow: /api/\n\nSitemap: ${SITE}/sitemap.xml\n`);
out("favicon.svg", `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><rect width="64" height="64" fill="#141210"/><rect x="4" y="4" width="56" height="56" fill="none" stroke="#A3844F" stroke-width="1"/><text x="32" y="42" text-anchor="middle" font-family="Georgia,serif" font-style="italic" font-size="28" fill="#E8D9C0">SD</text></svg>`);

// fonts + css + js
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
const adminHtml = fs.readFileSync(path.join(root, "src/admin.html"), "utf8").replaceAll("__V__", V);
out("admin/index.html", adminHtml);
console.log("built", pages.length, "pages");
