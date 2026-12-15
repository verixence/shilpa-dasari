// Core: SPA router with shader wipe, preloader, data rendering, forms, portfolio, 3D carousel, reels.
const $ = (s, el = document) => el.querySelector(s);
const $$ = (s, el = document) => Array.from(el.querySelectorAll(s));
const esc = (s) => String(s == null ? "" : s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const CAT = { "brand-campaigns": "Brand campaigns", "ugc-videos": "UGC videos", "fashion-lifestyle": "Fashion & lifestyle", "beauty-wellness": "Beauty & wellness", "food-hospitality": "Food & hospitality", "product-photography": "Product photography", travel: "Travel experiences", "cinematic-reels": "Cinematic reels" };
const REDUCED = matchMedia("(prefers-reduced-motion: reduce)").matches;
// low-power / constrained devices get the lightweight experience (no WebGL scenes, CSS transitions)
const conn = navigator.connection || {};
const LOW = (navigator.deviceMemory && navigator.deviceMemory <= 2) || (navigator.hardwareConcurrency && navigator.hardwareConcurrency <= 2) || conn.saveData === true || /(^|-)2g$/.test(conn.effectiveType || "");
const FINE = matchMedia("(pointer: fine)").matches && matchMedia("(hover: hover)").matches;
const MOBILE = !FINE || innerWidth < 900;
const mobileNow = () => !FINE || innerWidth < 900;
const root = document.documentElement;
if (!REDUCED) root.classList.add("js-motion");

let DATA = null, MANI = null, MEDIA = [], REELS = [], ALLIG = [], FEATURED = [];
let GL = null, wipe = null, motion = null, hero = null, pageCleanup = [];

// ---------------------------------------------------------------- data
const dataReady = Promise.all([
  fetch("/api/site").then((r) => (r.ok ? r.json() : Promise.reject())).catch(() => ({ settings: { instagram: "https://www.instagram.com/shilpa_dasari/" }, portfolio: [], collaborations: [], testimonials: [] })),
  fetch("/media/manifest.json").then((r) => r.json()).catch(() => ({ items: [], profile: {} })),
]).then(([d, m]) => { DATA = d; MANI = m; buildMedia(); return d; });

const isVideo = (m) => m && /^video\//.test(m.type || "");
function buildMedia() {
  const real = [], igAll = [];
  for (const p of DATA.portfolio || []) {
    const img = (p.media || []).find((m) => !isVideo(m)), vid = (p.media || []).find(isVideo);
    if (!img && !vid && !p.reelUrl) continue;
    real.push({ id: p.id, pid: p.id, title: p.title || p.brand || "", brand: p.brand || "", category: p.category, img: img ? img.url : "", video: vid ? { mp4: vid.url, type: vid.type } : null, reelUrl: p.reelUrl || "", placeholder: false });
  }
  const ph = [];
  for (const it of MANI.items || []) {
    const e = { id: it.id, title: it.title || it.caption || "", caption: it.caption || "", alt: it.alt || "", category: it.category || "", permalink: it.permalink || "", placeholder: !!it.placeholder, reel: !!it.reel, primary: !!it.primary, heroRank: it.heroRank || 0, fy: it.fy || 0.3, place: it.place || "", brands: it.brands || [],
      w: it.image ? it.image.w : 0, h: it.image ? it.image.h : 0,
      img: it.image ? it.image.webp[0] : it.video ? it.video.poster : "", imgL: it.image ? it.image.webp[1] : "", avif: it.image ? it.image.avif : null, video: it.video ? { mp4: it.video.mp4, webm: it.video.webm, poster: it.video.poster } : null };
    (it.placeholder ? ph : igAll).push(e);
  }
  const prim = igAll.filter((x) => x.primary);
  ALLIG = igAll;
  FEATURED = igAll.filter((x) => x.heroRank).sort((a, b) => a.heroRank - b.heroRank);
  MEDIA = [...real, ...(prim.length ? prim : igAll), ...(real.length + igAll.length ? [] : ph)];
  REELS = real.filter((x) => x.video || x.reelUrl); // admin-managed reels only; the self-hosted reels are rendered at build time
}

// ---------------------------------------------------------------- helpers
function waLink(num, text) { const n = String(num || "").replace(/\D/g, ""); return n ? `https://wa.me/${n}${text ? `?text=${encodeURIComponent(text)}` : ""}` : ""; }
const mediaTag = (m, eager) => isVideo(m) ? `<video src="${esc(m.url)}#t=0.1" muted playsinline loop preload="metadata"></video>` : `<img src="${esc(m.url)}" alt="${esc(m.name || "")}" loading="${eager ? "eager" : "lazy"}" decoding="async">`;
const empty = (t, p) => `<div class="empty"><span class="orn">✦</span><h3 aria-level="2">${t}</h3><p>${p}</p></div>`;
const dim = (e) => (e.w && e.h ? ` width="${e.w}" height="${e.h}"` : "");
const imgOf = (e, sizes = "(max-width:760px) 90vw, 40vw") => e.avif ? `<picture><source type="image/avif" srcset="${e.avif[0]} ${Math.min(720, e.w)}w, ${e.avif[1]} ${Math.min(1440, e.w)}w" sizes="${sizes}"><img src="${e.img}" srcset="${e.img} ${Math.min(720, e.w)}w, ${e.imgL} ${Math.min(1440, e.w)}w" sizes="${sizes}" alt="${esc(e.alt || e.title)}"${dim(e)} loading="lazy" decoding="async"></picture>` : `<img src="${esc(e.img)}" alt="${esc(e.alt || e.title)}" loading="lazy" decoding="async">`;
const gfig = (e, sizes) => `<figure class="gimg">${e.img ? imgOf(e, sizes) : '<span class="card__ph">✦</span>'}${e.placeholder ? '<span class="pv">Preview imagery</span>' : ""}</figure>`;

// ---------------------------------------------------------------- global chrome
const menuBtn = $("#menuBtn");
const menuEl = $("#menu");
const menuFocusables = () => [$(".mark"), $(".hdr__cta"), menuBtn, ...$$("a[href]", menuEl)].filter((e) => e && e.offsetParent !== null || e === menuBtn);
function setMenu(open) {
  const was = root.classList.contains("menu-open"); if (was === open) return;
  ["main", ".ftr", ".skip", "#wa"].forEach((s) => { const e = $(s); if (e) e.inert = open; });
  if (open) setTimeout(() => { const f = $("a[href]", menuEl); f && f.focus({ preventScroll: true }); }, 50);
  else if (was && menuEl.contains(document.activeElement)) menuBtn.focus({ preventScroll: true });
  root.classList.toggle("menu-open", open); menuBtn.setAttribute("aria-expanded", String(open)); $(".menu-btn__t", menuBtn).textContent = open ? "Close" : "Menu";
  document.body.classList.toggle("lock", open); if (window.__lenis) open ? window.__lenis.stop() : window.__lenis.start();
}
menuBtn.addEventListener("click", () => setMenu(!root.classList.contains("menu-open")));
$$(".menu__list li").forEach((li, i) => li.firstElementChild.style.setProperty("--i", i));
$$(".menu__list a").forEach((a) => a.addEventListener("mouseenter", () => { const im = $(".menu__img img"); if (im && a.dataset.img) im.src = a.dataset.img; }));
document.addEventListener("keydown", (e) => {
  if (e.key === "Escape") { const wasOpen = root.classList.contains("menu-open"); setMenu(false); closeModal(); if (wasOpen) menuBtn.focus({ preventScroll: true }); }
  if (e.key === "Tab" && root.classList.contains("menu-open")) {
    const f = menuFocusables(); if (!f.length) return; const i = f.indexOf(document.activeElement);
    if (e.shiftKey && (i <= 0)) { e.preventDefault(); f[f.length - 1].focus(); } else if (!e.shiftKey && (i === f.length - 1 || i < 0)) { e.preventDefault(); f[0].focus(); }
  }
});

function applySettings() {
  const s = DATA.settings || {};
  if (s.ga4Id && /^G-[A-Z0-9]+$/i.test(s.ga4Id) && !window.gtag) {
    const sc = document.createElement("script"); sc.async = true; sc.src = `https://www.googletagmanager.com/gtag/js?id=${s.ga4Id}`; document.head.appendChild(sc);
    window.dataLayer = window.dataLayer || []; window.gtag = function () { window.dataLayer.push(arguments); }; window.gtag("js", new Date()); window.gtag("config", s.ga4Id);
  }
  const wa = $("#wa"); if (wa && s.whatsapp) { wa.href = waLink(s.whatsapp, "Hello Shilpa, I'd like to discuss a brand collaboration."); wa.classList.add("show"); }
  const socials = [["facebook", "Facebook"], ["youtube", "YouTube"], ["linkedin", "LinkedIn"], ["threads", "Threads"], ["x", "X"], ["pinterest", "Pinterest"]].filter(([k]) => s[k] && /^https?:\/\//.test(s[k]));
  const extra = [];
  if (s.email) extra.push(`<li><a href="mailto:${esc(s.email)}">${esc(s.email)}</a></li>`);
  if (s.whatsapp) extra.push(`<li><a href="${waLink(s.whatsapp)}" target="_blank" rel="noopener">WhatsApp</a></li>`);
  socials.forEach(([k, l]) => extra.push(`<li><a href="${esc(s[k])}" target="_blank" rel="noopener">${l}</a></li>`));
  const fc = $("#ftr-connect"); if (fc && !fc.dataset.done) { fc.dataset.done = 1; fc.insertAdjacentHTML("beforeend", extra.join("")); }
  const mc = $("[data-menu-contact]"); if (mc) mc.innerHTML = [s.email && `<a href="mailto:${esc(s.email)}">${esc(s.email)}</a>`, s.whatsapp && `<a href="${waLink(s.whatsapp)}" target="_blank" rel="noopener">WhatsApp</a>`].filter(Boolean).join("<br>");
  applySettings.socials = socials;
}

// ---------------------------------------------------------------- page renderers
function renderPage(main) {
  const s = DATA.settings || {};
  const cl = $("[data-contact]", main);
  if (cl) {
    const rows = [];
    if (s.whatsapp) rows.push(`<a href="${waLink(s.whatsapp, "Hello Shilpa, I'd like to discuss a brand collaboration.")}" target="_blank" rel="noopener"><small>WhatsApp</small><span>Chat on WhatsApp</span></a>`);
    if (s.email) rows.push(`<a href="mailto:${esc(s.email)}"><small>Email</small><span>${esc(s.email)}</span></a>`);
    (applySettings.socials || []).forEach(([k, l]) => rows.push(`<a href="${esc(s[k])}" target="_blank" rel="noopener"><small>${l}</small><span>${l} profile</span></a>`));
    cl.insertAdjacentHTML("beforeend", rows.join(""));
  }
  const por = $('[data-slot="portrait"]', main);
  const portrait = s.portrait || s.heroImage;
  if (por && portrait) por.innerHTML = `<figure class="gimg"><img src="${esc(portrait.url)}" alt="Portrait of Shilpa Dasari" loading="lazy"></figure>`;
  const bio = $("[data-bio]", main);
  const bioText = s.aboutBio || (MANI.profile && MANI.profile.bio) || "";
  if (bio && bioText) bio.innerHTML = bioText.split(/\n{2,}/).map((p, i) => `<p class="${i ? "" : "lead"}">${esc(p)}</p>`).join("");
  const mki = $("[data-mk-intro]", main);
  if (mki && s.mediaKitIntro) mki.innerHTML = s.mediaKitIntro.split(/\n{2,}/).map((p, i) => `<p class="${i ? "" : "lead"}">${esc(p)}</p>`).join("");
  const st = $("[data-stats]", main);
  if (st) {
    const x = s.stats || {}, P = (MANI.profile && MANI.profile.stats) || {};
    const items = [["Instagram posts", x.posts || P.posts], ["Instagram followers", x.followers || P.followers], ["Average reach", x.avgReach], ["Engagement", x.engagement]].filter(([, v]) => v);
    const asOf = x.followers || x.avgReach || x.engagement ? x.asOf : P.asOf;
    st.innerHTML = items.length
      ? `<div class="stats">${items.map(([l, v]) => `<div class="stat"><b>${esc(v)}</b><span>${l}</span></div>`).join("")}</div>${x.demographics ? `<p class="notice" style="white-space:pre-line"><strong>Audience demographics</strong><br>${esc(x.demographics)}</p>` : ""}${asOf ? `<p class="muted" style="font-size:13px;margin-top:12px">Figures from her public Instagram profile, as of ${esc(asOf)}. Reach, engagement and audience demographics are shared in the full media kit.</p>` : ""}`
      : empty("Shared in the full media kit", "Follower count, average reach, engagement and audience demographics are included in the media kit and published here once verified.");
  }
  const ph = $("[data-photos]", main);
  if (ph) ph.innerHTML = (s.photos || []).length ? `<div class="photos">${s.photos.map((m) => `<figure class="gimg">${mediaTag(m)}</figure>`).join("")}</div>` : `<div class="photos">${[...FEATURED.slice(1, 5)].map((e) => gfig(e, "25vw")).join("")}</div><p class="muted" style="margin-top:16px;font-size:14px">Photographs from her <a href="https://www.instagram.com/shilpa_dasari/" target="_blank" rel="noopener">Instagram</a>. Professional media-kit photography is shared in the full kit.</p>`;
  renderWork(main); renderPortfolio(main); renderCollabs(main); renderCylinder(main); renderReelRow(main);
}

function renderWork(main) {
  const host = $("[data-work]", main); if (!host) return;
  host.innerHTML = [...MEDIA.filter((m) => m.pid && m.img), ...(FEATURED.length ? FEATURED : MEDIA)].filter((m) => m.img).slice(0, 6).map((e) => `<button type="button" class="witem" data-media="${esc(e.id)}"><span class="witem__m"><span>${esc(CAT[e.category] || "Portfolio")}</span><span>${e.placeholder ? "Preview" : esc(e.brand || e.place || "")}</span></span>${gfig(e)}<span class="witem__t">${esc(e.title)}</span></button>`).join("");
  $$(".witem", host).forEach((b) => b.addEventListener("click", () => openMedia(b.dataset.media)));
}

let filter = (location.hash.match(/^#cat=([\w-]+)/) || [])[1] || "all";
function card(p) {
  const m = (p.media || [])[0];
  const vid = (p.media || []).some(isVideo) || p.reelUrl || p.videoUrl;
  const src = m && !isVideo(m) ? m.url : "";
  return `<button type="button" class="card" data-id="${esc(p.id)}" aria-label="${esc(p.title || p.brand || "Portfolio item")}"><span class="card__media gimg">${m ? mediaTag(m) : '<span class="card__ph">✦</span>'}${vid ? '<span class="card__play" aria-hidden="true">▶</span>' : ""}</span><span class="card__meta"><small>${esc(CAT[p.category] || "")}${p.brand ? ` · ${esc(p.brand)}` : ""}</small><h3>${esc(p.title || p.brand || "")}</h3></span></button>`;
}
function renderPortfolio(main) {
  const host = $("[data-portfolio]", main); if (!host) return;
  $$(".filters button", main).forEach((b) => { b.setAttribute("aria-pressed", String(b.dataset.filter === filter)); b.onclick = () => { filter = b.dataset.filter; history.replaceState(history.state, "", filter === "all" ? location.pathname : `#cat=${filter}`); renderPortfolio(main); }; });
  const list = (DATA.portfolio || []).filter((p) => filter === "all" || p.category === filter);
  const igs = MEDIA.filter((m) => !m.pid && m.permalink && m.img && !m.placeholder && (filter === "all" || m.category === filter));
  const phs = MEDIA.filter((m) => m.placeholder && m.img && (filter === "all" || m.category === filter));
  const mcard = (e) => `<a class="mcard" href="${esc(e.permalink)}" target="_blank" rel="noopener"><span class="card__media gimg" style="--fy:${e.fy}">${imgOf(e)}${e.reel ? '<span class="card__play" aria-hidden="true">▶</span>' : ""}</span><span class="card__meta"><small>${esc(CAT[e.category] || "")}${e.place ? ` · ${esc(e.place)}` : e.brands && e.brands.length ? ` · @${esc(e.brands[0])}` : ""}</small><h3>${esc(e.title)}</h3><span class="mcard__go">${e.reel ? "Watch reel on Instagram" : "View on Instagram"} ↗</span></span></a>`;
  const all = list.map(card).join("") + igs.map(mcard).join("");
  host.innerHTML = all ? `<div class="grid">${all}</div>`
    : (DATA.portfolio || []).length || MEDIA.some((m) => !m.placeholder) ? empty("Nothing here yet", "New work in this category will appear soon. Explore another category or view all work.")
    : `<div class="grid">${phs.map((e) => `<div class="pcard" data-media="${esc(e.id)}">${gfig(e)}<span class="card__meta"><small>${esc(CAT[e.category] || "")}</small><h3>${esc(e.title)}</h3></span></div>`).join("")}</div>${empty("The portfolio is being curated", "Selected campaigns, UGC and cinematic reels will be published here soon.")}`;
  $$(".card", host).forEach((c) => c.addEventListener("click", () => openItem(c.dataset.id)));
 
}

function renderCollabs(main) {
  const host = $("[data-collabs]", main);
  if (host) {
    const list = DATA.collaborations || [];
    const logos = list.filter((c) => c.logo);
    const lh = $("[data-logos]", main);
    if (lh) lh.innerHTML = logos.length ? `<div class="logos">${logos.map((c) => `<div><img src="${esc(c.logo.url)}" alt="${esc(c.brand)} logo" loading="lazy"></div>`).join("")}</div>` : "";
    host.innerHTML = list.length ? list.map((c) => `<article class="collab" data-fade><div>${c.photos && c.photos.length ? `<div class="collab__ph">${c.photos.slice(0, 4).map((m) => mediaTag(m)).join("")}</div>` : ""}${videoEmbed(c.videoUrl) || igEmbed(c.videoUrl)}</div>
      <div><span class="eyebrow">${esc(c.category || "Collaboration")}</span><h3 style="font-size:40px;margin:14px 0 18px">${esc(c.brand)}</h3>${c.highlights ? `<p style="white-space:pre-line">${esc(c.highlights)}</p>` : ""}${c.verifiedStats ? `<p class="notice" style="white-space:pre-line"><strong>Verified results</strong><br>${esc(c.verifiedStats)}</p>` : ""}</div></article>`).join("")
      : empty("Collaborations are published once confirmed", "Only collaborations confirmed and approved by the brands are showcased here. Interested in becoming one of them?") + `<div class="btns" style="justify-content:center;margin-top:24px"><a class="btn btn--solid" href="/work-with-me#enquiry">Collaborate With Me</a></div>`;
  }
  const th = $("[data-testimonials]", main);
  if (th) th.innerHTML = (DATA.testimonials || []).length ? `<div class="testis">${DATA.testimonials.map((t) => `<figure class="testi"><blockquote>“${esc(t.quote)}”</blockquote><cite>${esc(t.author)}${t.role ? `, ${esc(t.role)}` : ""}${t.brand ? ` · ${esc(t.brand)}` : ""}</cite></figure>`).join("")}</div>`
    : empty("Testimonials coming soon", "Brand testimonials are published here only after they are confirmed and approved.");
}

// 3D curved carousel (CSS 3D cylinder, drag + scroll + keys)
function renderCylinder(main) {
  const host = $("[data-cyl]", main); if (!host) return;
  const ring = $(".cyl__ring", host);
  let items = MEDIA.filter((m) => m.img); while (items.length && items.length < 12) items = items.concat(items);
  items = items.slice(0, MOBILE ? 16 : 24);
  const n = items.length; if (!n) return;
  const cw = Math.max(150, Math.min(330, innerWidth * (MOBILE ? 0.42 : 0.21)));
  const R = Math.round((cw * 1.12) / (2 * Math.tan(Math.PI / n)));
  host.style.setProperty("--cw", cw + "px");
  ring.innerHTML = items.map((e, i) => `<button type="button" class="cyl__it" data-media="${esc(e.id)}" style="transform:rotateY(${(360 / n) * i}deg) translateZ(${R}px)" tabindex="-1" aria-label="${esc(e.title || "Post")}"><img src="${esc(e.img)}" alt=""${dim(e)} loading="lazy" decoding="async"><span class="cyl__cap">${esc(e.placeholder ? "Preview · " + (e.title || "") : e.title || "")}</span></button>`).join("");
  let rot = 0, target = 0, vel = 0, drag = null, raf = 0, vis = false, scrollRot = 0, dead = false;
  const apply = () => { ring.style.transform = `translateZ(${-R}px) rotateX(-6deg) rotateY(${rot + scrollRot}deg)`; };
  const tick = () => { raf = 0; if (dead) return; if (!drag && !REDUCED) target -= 0.06; rot += (target - rot) * 0.08; apply(); if (vis && !document.hidden) raf = requestAnimationFrame(tick); };
  const io = new IntersectionObserver(([e]) => { vis = e.isIntersecting; if (vis && !raf) raf = requestAnimationFrame(tick); }); io.observe(host);
  host.onpointerdown = (e) => { drag = { x: e.clientX, t: target, moved: false }; host.setPointerCapture && host.setPointerCapture(e.pointerId); };
  host.onpointermove = (e) => { if (!drag) return; const dx = e.clientX - drag.x; if (Math.abs(dx) > 4) drag.moved = true; target = drag.t + dx * 0.25; };
  host.onpointerup = (e) => { const d = drag; drag = null; if (d && !d.moved) { const el = document.elementFromPoint(e.clientX, e.clientY); const it = el && el.closest(".cyl__it"); if (it) openMedia(it.dataset.media); } };
  host.onpointercancel = () => (drag = null);
  host.onkeydown = (e) => { if (e.key === "ArrowLeft") target += 360 / n; if (e.key === "ArrowRight") target -= 360 / n; };
  host.__setScroll = (p) => { scrollRot = p * -120; if (!raf) apply(); };
  apply();
  pageCleanup.push(() => { dead = true; io.disconnect(); cancelAnimationFrame(raf); });
}

// Self-hosted reels: the cards are static HTML (poster + dimensions, no layout shift). Video files are only requested
// when a card is near the viewport, play muted only while >=55% visible, and stay on the poster in lite / reduced-motion / save-data modes.
const SAFARI = /^((?!chrome|android|crios|fxios).)*safari/i.test(navigator.userAgent);
const SVG_PLAY = '<svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><path fill="currentColor" d="M8 5v14l11-7z"/></svg>';
const SVG_PAUSE = '<svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><path fill="currentColor" d="M7 5h4v14H7zm6 0h4v14h-4z"/></svg>';
const SVG_MUTE = '<svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><path fill="currentColor" d="M3 9v6h4l5 4V5L7 9z"/><path d="M16 9l5 6m0-6l-5 6" stroke="currentColor" stroke-width="1.8" fill="none"/></svg>';
const SVG_SND = '<svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><path fill="currentColor" d="M3 9v6h4l5 4V5L7 9z"/><path d="M15.5 8.5a5 5 0 010 7M18 6a8.5 8.5 0 010 12" stroke="currentColor" stroke-width="1.8" fill="none" stroke-linecap="round"/></svg>';
const lite = LOW || REDUCED;
function initReel(card, all) {
  const v = $("video", card), pp = $("[data-pp]", card), snd = $("[data-snd]", card);
  if (!v) return () => {};
  let loaded = false, vis = false, userPaused = lite; // lite: never autoplay; the visitor can still press play
  const setPP = () => { const playing = !v.paused; pp.innerHTML = playing ? SVG_PAUSE : SVG_PLAY; pp.setAttribute("aria-label", `${playing ? "Pause" : "Play"} reel`); pp.setAttribute("aria-pressed", String(playing)); };
  const load = () => {
    if (loaded) return; loaded = true;
    const mk = (src, type) => { const so = document.createElement("source"); so.src = src; so.type = type; v.appendChild(so); };
    if (v.dataset.webm && !SAFARI) mk(v.dataset.webm, "video/webm");
    mk(v.dataset.mp4, "video/mp4"); v.preload = "metadata"; v.load();
  };
  const play = () => { load(); const p = v.play(); if (p && p.catch) p.catch(() => {}); };
  const mute = () => { v.muted = true; if (snd) { snd.innerHTML = SVG_MUTE; snd.setAttribute("aria-pressed", "false"); snd.setAttribute("aria-label", "Unmute reel"); } };
  v.addEventListener("playing", () => { card.classList.add("is-on"); setPP(); }); v.addEventListener("pause", setPP);
  pp.addEventListener("click", () => { if (v.paused) { userPaused = false; play(); } else { userPaused = true; v.pause(); } });
  if (snd) snd.addEventListener("click", () => {
    const on = v.muted; all.forEach((o) => o.mute && o.mute());
    if (on) { load(); v.muted = false; snd.innerHTML = SVG_SND; snd.setAttribute("aria-pressed", "true"); snd.setAttribute("aria-label", "Mute reel"); if (v.paused) { userPaused = false; play(); } }
  });
  const near = new IntersectionObserver(([e]) => { if (e.isIntersecting && !lite) { load(); near.disconnect(); } }, { rootMargin: "500px 0px 500px 0px" });
  near.observe(card);
  const see = new IntersectionObserver(([e]) => {
    vis = e.isIntersecting;
    if (vis && !userPaused && !document.hidden) play(); else if (!vis) { if (!v.paused) v.pause(); mute(); }
  }, { threshold: 0.55 });
  see.observe(card);
  const vc = () => { if (document.hidden) v.pause(); else if (vis && !userPaused) play(); };
  document.addEventListener("visibilitychange", vc);
  setPP();
  const api = { mute: () => { if (snd && !v.muted) mute(); }, stop: () => { near.disconnect(); see.disconnect(); document.removeEventListener("visibilitychange", vc); v.pause(); } };
  return api;
}
function renderReelRow(main) {
  $$("[data-reelrow]", main).forEach((row) => {
    const apis = []; $$(".reel", row).forEach((c) => apis.push(initReel(c, apis)));
    pageCleanup.push(() => apis.forEach((a) => a.stop && a.stop()));
    // admin-managed reels (uploaded video or Instagram link) are appended after the self-hosted ones
    if (REELS.length) row.insertAdjacentHTML("beforeend", REELS.map((e, i) => `<button type="button" class="rcard" data-reel="${i}">${e.video ? `<video muted playsinline loop preload="none" poster="${esc(e.video.poster || e.img)}"><source src="${esc(e.video.mp4)}" type="${esc(e.video.type || "video/mp4")}"></video>` : `<img src="${esc(e.img)}" alt="" loading="lazy">`}<span class="rcard__p" aria-hidden="true">▶</span><span class="rcard__c"><small>${esc(e.brand || CAT[e.category] || "Reel")}</small>${esc(e.title)}</span></button>`).join(""));
    $$(".rcard", row).forEach((c) => c.addEventListener("click", () => openPlayer(+c.dataset.reel)));
  });
  $$("[data-play-reels]", main).forEach((b) => b.addEventListener("click", () => openPlayer(0)));
}
function openPlayer(i) { import("./player.js").then((m) => m.openPlayer(REELS, i)); }
function openMedia(id) {
  const e = MEDIA.find((x) => x.id === id); if (!e) return;
  if (e.pid && $("#modal")) return openItem(e.pid);
  const ri = REELS.findIndex((x) => x.id === id);
  if (ri >= 0) return openPlayer(ri);
  import("./player.js").then((m) => m.openPlayer([e], 0));
}

// modal (portfolio detail)
let lastFocus = null;
function igEmbed(url) { const m = String(url || "").match(/instagram\.com\/(?:[\w.]+\/)?(reel|p|tv)\/([\w-]+)/); return m ? `<iframe src="https://www.instagram.com/${m[1]}/${m[2]}/embed" title="Instagram post" loading="lazy" style="width:100%;min-height:620px;border:0;background:#fff" allowfullscreen></iframe>` : ""; }
function videoEmbed(url) {
  const yt = String(url || "").match(/(?:youtu\.be\/|youtube\.com\/(?:watch\?v=|shorts\/|embed\/))([\w-]{6,})/);
  if (yt) return `<iframe src="https://www.youtube-nocookie.com/embed/${yt[1]}" title="Video" loading="lazy" style="width:100%;aspect-ratio:16/9;border:0" allowfullscreen></iframe>`;
  const vm = String(url || "").match(/vimeo\.com\/(\d+)/); if (vm) return `<iframe src="https://player.vimeo.com/video/${vm[1]}" title="Video" loading="lazy" style="width:100%;aspect-ratio:16/9;border:0" allowfullscreen></iframe>`;
  return "";
}
function openItem(id) {
  const modal = $("#modal"); const p = (DATA.portfolio || []).find((x) => x.id === id); if (!p || !modal) return;
  lastFocus = document.activeElement;
  const media = (p.media || []).map((m) => isVideo(m) ? `<video src="${esc(m.url)}" controls playsinline preload="metadata"></video>` : `<img src="${esc(m.url)}" alt="${esc(p.title || "")}">`).join("") + videoEmbed(p.videoUrl) + igEmbed(p.reelUrl);
  const url = `${location.origin}/portfolio#cat=${p.category || "all"}`, text = `${p.title || p.brand || "Portfolio"} — Shilpa Dasari`;
  $(".modal__body", modal).innerHTML = `<div class="modal__media">${media || '<div class="card__ph" style="position:relative;aspect-ratio:4/5">✦</div>'}</div><div class="modal__info"><span class="eyebrow">${esc(CAT[p.category] || "Portfolio")}</span><h3 style="font-size:36px">${esc(p.title || p.brand || "")}</h3><dl>${p.brand ? `<div><dt>Brand</dt><dd>${esc(p.brand)}</dd></div>` : ""}${p.objective ? `<div><dt>Campaign objective</dt><dd>${esc(p.objective)}</dd></div>` : ""}${p.description ? `<div><dt>About</dt><dd>${esc(p.description)}</dd></div>` : ""}${p.results ? `<div><dt>Campaign results</dt><dd>${esc(p.results)}</dd></div>` : ""}</dl>
  <div class="share"><button type="button" data-share>Share</button><a href="https://wa.me/?text=${encodeURIComponent(text + " " + url)}" target="_blank" rel="noopener">WhatsApp</a><a href="https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent(url)}" target="_blank" rel="noopener">LinkedIn</a><a href="https://twitter.com/intent/tweet?text=${encodeURIComponent(text)}&url=${encodeURIComponent(url)}" target="_blank" rel="noopener">X</a></div></div>`;
  const sb = $("[data-share]", modal);
  sb.addEventListener("click", async () => { try { if (navigator.share) await navigator.share({ title: text, url }); else { await navigator.clipboard.writeText(url); sb.textContent = "Link copied"; } } catch {} });
  modal.classList.add("open"); document.body.classList.add("lock"); window.__lenis && window.__lenis.stop(); $(".modal__x", modal).focus();
}
function closeModal() {
  const modal = $("#modal"); if (!modal || !modal.classList.contains("open")) return;
  modal.classList.remove("open"); document.body.classList.remove("lock"); window.__lenis && window.__lenis.start(); $$("video", modal).forEach((v) => v.pause()); $(".modal__body", modal).innerHTML = ""; lastFocus && lastFocus.focus();
}
function bindModal(main) { const modal = $("#modal", main); if (!modal) return; $(".modal__x", modal).addEventListener("click", closeModal); modal.addEventListener("click", (e) => { if (e.target === modal) closeModal(); }); }

// forms
function collect(form) {
  const fields = {}; const fd = new FormData(form);
  for (const [k, v] of fd.entries()) { if (k === "upload" || k === "company_url") continue; if (fields[k] !== undefined) fields[k] = [].concat(fields[k], v); else fields[k] = v; }
  $$("input[type=checkbox]", form).forEach((c) => { if (fields[c.name] !== undefined && !Array.isArray(fields[c.name])) fields[c.name] = [fields[c.name]]; });
  return fields;
}
// ---- Blob-outage fallback for enquiry forms ----
// Posts JSON with an ~8s timeout. Validation errors (4xx except 403/408/429) keep the form's normal message.
// Any other failure shows a polite fallback. Shilpa has no published WhatsApp/phone in the site code, so when the
// stored contact details can't be loaded the fallback offers her Instagram (published on the site) instead.
const FB_TEXT = "We couldn't save your enquiry online right now. Please send it on WhatsApp or call us; your details are filled in.";
const FB_TEXT_IG = "We couldn't save your enquiry online right now. Your details are filled in below; please send them to us on Instagram so nothing is lost.";
async function fbPost(url, data) {
  const ctl = typeof AbortController === "function" ? new AbortController() : null; const t = ctl && setTimeout(() => ctl.abort(), 8000);
  try { const r = await fetch(url, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(data), signal: ctl ? ctl.signal : undefined }); const j = await r.json().catch(() => ({})); return { ok: r.ok, status: r.status, j }; }
  finally { if (t) clearTimeout(t); }
}
const fbIsValidation = (res) => res && res.status >= 400 && res.status < 500 && ![403, 408, 429].includes(res.status);
function fbShow(anchor, lines) {
  if (!anchor) return;
  const s = (DATA && DATA.settings) || {};
  const wa = String(s.whatsapp || "").replace(/\D/g, "");
  let box = anchor.nextElementSibling && anchor.nextElementSibling.classList.contains("lead-fallback") ? anchor.nextElementSibling : null;
  if (!box) { box = document.createElement("div"); box.className = "lead-fallback"; box.setAttribute("role", "alert"); box.style.cssText = "margin-top:.9rem;padding:.95rem 1.05rem;border:1px solid currentColor;border-radius:12px;font-size:.95rem;line-height:1.5"; anchor.after(box); }
  box.textContent = ""; const p = document.createElement("p"); p.style.margin = "0 0 .7rem"; p.textContent = wa || s.phone ? FB_TEXT : FB_TEXT_IG; box.appendChild(p);
  const row = document.createElement("div"); row.style.cssText = "display:flex;flex-wrap:wrap;gap:.55rem";
  const text = lines.filter(Boolean).join("\n");
  const mk = (label, href, cls) => { const el = document.createElement("a"); el.className = cls; el.href = href; if (href.startsWith("https://")) { el.target = "_blank"; el.rel = "noopener noreferrer"; } el.textContent = label; row.appendChild(el); };
  if (wa) mk("Send on WhatsApp", "https://wa.me/" + wa + "?text=" + encodeURIComponent(text), "btn btn--solid");
  if (s.phone) mk("Call us", "tel:" + String(s.phone).replace(/[^\d+]/g, ""), "btn btn--line");
  if (!wa && !s.phone) {
    mk("Message on Instagram", s.instagram || "https://www.instagram.com/shilpa_dasari/", "btn btn--solid");
    const cp = document.createElement("button"); cp.type = "button"; cp.className = "btn btn--line"; cp.textContent = "Copy my details";
    cp.addEventListener("click", async () => { try { await navigator.clipboard.writeText(text); cp.textContent = "Copied"; } catch { cp.textContent = "Please copy the details from the form"; } });
    row.appendChild(cp);
  }
  box.appendChild(row); box.scrollIntoView({ block: "nearest", behavior: "smooth" });
}
function fbHide(anchor) { const n = anchor && anchor.nextElementSibling; if (n && n.classList.contains("lead-fallback")) n.remove(); }
function fbLines(form, fields, file) {
  const out = ["Hello Shilpa, I would like to send my enquiry from your website. It could not be saved online, so I am sending it here."];
  const seen = new Set();
  for (const el of form.elements) { const k = el.name; if (!k || seen.has(k) || el.type === "file" || el.type === "submit" || el.type === "hidden" || k === "company_url") continue; seen.add(k);
    if (el.type === "checkbox" && !el.checked) continue;
    let v = fields[k]; if (Array.isArray(v)) v = v.join(", "); v = String(v ?? "").trim(); if (!v) continue;
    let lab = (el.labels && el.labels[0] ? el.labels[0].textContent : "") || k; lab = lab.replace(/\*/g, "").replace(/\s+/g, " ").trim().slice(0, 60) || k;
    out.push(lab.charAt(0).toUpperCase() + lab.slice(1) + ": " + v); }
  if (file) out.push("Attachment: " + file.name + " (please attach it again)");
  return out;
}

function bindForms(main) {
  $$("input[type=file]", main).forEach((inp) => inp.addEventListener("change", () => { const t = inp.parentElement.querySelector(".file__txt"); if (t && inp.files[0]) t.innerHTML = `<b>${esc(inp.files[0].name)}</b><br><small>${(inp.files[0].size / 1048576).toFixed(1)} MB · ready to upload</small>`; }));
  $$("form.form", main).forEach((form) => form.addEventListener("submit", async (e) => {
    e.preventDefault();
    const status = $(".form__status", form), btn = $("button[type=submit]", form); status.className = "form__status";
    const bad = $$("[required]", form).find((el) => !String(el.value).trim());
    if (bad) { status.textContent = "Please fill in the required fields."; status.classList.add("err"); bad.focus(); return; }
    const em = $("input[type=email]", form);
    if (em && em.value && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(em.value)) { status.textContent = "Please check the email address."; status.classList.add("err"); em.focus(); return; }
    btn.disabled = true; const label = btn.textContent;
    try {
      const uploads = []; const fi = $("input[type=file]", form);
      if (fi && fi.files[0]) {
        const file = fi.files[0];
        if (file.size > 15 * 1024 * 1024) throw new Error("The file is larger than 15 MB. Please upload a smaller file or share a link instead.");
        btn.textContent = "Uploading…";
        const safe = file.name.replace(/[^\w.\-]+/g, "-").slice(-80) || "brief";
        const { upload } = await import("@vercel/blob/client");
        const b = await upload(`sd/inbox/${safe}`, file, { access: "private", handleUploadUrl: "/api/upload", contentType: file.type || undefined });
        uploads.push({ pathname: b.pathname, name: file.name, type: file.type });
      }
      btn.textContent = "Sending…";
      fbHide(status); form.__fb = collect(form);
      const res = await fbPost("/api/enquiry", { kind: form.dataset.kind, fields: form.__fb, uploads, company_url: form.company_url ? form.company_url.value : "" });
      const j = res.j;
      if (!res.ok) { const e = new Error(j.error || "Something went wrong. Please try again."); e.res = res; throw e; }
      const s = (DATA && DATA.settings) || {}; let extra = "";
      if (form.dataset.kind === "mediakit") extra = j.download ? `<a class="btn btn--solid" href="${esc(j.download)}" data-mk-download data-no-route>Download Media Kit</a>` : `<p class="muted">Shilpa's team will share the media kit with you shortly.</p>`;
      if (s.whatsapp && form.dataset.kind !== "mediakit") extra += `<a class="btn btn--line" href="${waLink(s.whatsapp, `Hello Shilpa, I just sent an enquiry (ref ${j.id}).`)}" target="_blank" rel="noopener">Continue on WhatsApp</a>`;
      form.innerHTML = `<div class="thanks"><span class="eyebrow">Reference ${esc(j.id)}</span><h3>Thank you.</h3><p class="muted">${esc(form.dataset.success)}</p><div class="btns" style="justify-content:center">${extra}</div></div>`;
      if (window.gtag) window.gtag("event", "generate_lead", { form: form.dataset.kind });
    } catch (err) {
      const fi2 = $("input[type=file]", form);
      if (form.__fb && (!err.res || !fbIsValidation(err.res)) && !/larger than 15 MB/.test(err.message || "")) { status.textContent = ""; status.classList.remove("err"); fbShow(status, fbLines(form, form.__fb, fi2 && fi2.files[0])); }
      else { status.textContent = err.message || "Something went wrong. Please try again."; status.classList.add("err"); }
      btn.disabled = false; btn.textContent = label; }
  }));
}

// split text (chars & words) for kinetic type — runs once per element
function splitChars(el) {
  if (el.dataset.split || MOBILE || REDUCED) return; el.dataset.split = "1";
  el.setAttribute("aria-label", el.textContent.replace(/\s+/g, " ").trim());
  const walk = (node) => Array.from(node.childNodes).forEach((c) => {
    if (c.nodeType === 3) {
      const frag = document.createDocumentFragment();
      c.textContent.split(/(\s+)/).forEach((w) => {
        if (!w) return; if (/^\s+$/.test(w)) { frag.appendChild(document.createTextNode(" ")); return; }
        const wd = document.createElement("span"); wd.className = "wd"; wd.setAttribute("aria-hidden", "true");
        for (const ch of w) { const s = document.createElement("span"); s.className = "ch"; s.textContent = ch; wd.appendChild(s); }
        frag.appendChild(wd);
      });
      c.replaceWith(frag);
    } else if (c.nodeType === 1) walk(c);
  });
  walk(el);
}
function splitWords(el) {
  if (el.dataset.split) return; el.dataset.split = "1";
  el.innerHTML = el.textContent.split(/\s+/).map((w) => `<span class="wd">${esc(w)}</span>`).join(" ");
}

// fallback reveal (before/without GSAP)
let fadeIO = null;
function observeFades(main) {
  fadeIO = fadeIO || new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { e.target.classList.add("in"); fadeIO.unobserve(e.target); } }), { rootMargin: "0px 0px -8% 0px" });
  $$("[data-fade]:not(.in)", main).forEach((el) => fadeIO.observe(el));
}

// ---------------------------------------------------------------- page lifecycle
function initPage(first) {
  const main = $("#main");
  pageCleanup.forEach((f) => { try { f(); } catch {} }); pageCleanup = [];
  $$("[data-chars]", main).forEach(splitChars);
  $$("[data-words]", main).forEach(splitWords);
  observeFades(main);
  bindForms(main); bindModal(main);
  dataReady.then(() => { applySettings(); renderPage(main); observeFades(main); if (motion) motion.page(main, { first }); startHero(main); });
  $$(".menu__list a").forEach((a) => a.removeAttribute("aria-current"));
  $$(".menu__list a").forEach((a) => { if (a.getAttribute("href") === location.pathname) a.setAttribute("aria-current", "page"); });
  if (location.hash && !location.hash.startsWith("#cat")) { const t = document.getElementById(location.hash.slice(1)); if (t) setTimeout(() => (window.__lenis ? window.__lenis.scrollTo(t, { offset: -80, immediate: true }) : t.scrollIntoView()), 50); }
}

function startHero(main) {
  let c = $(".hero__gl", main);
  if (hero) { hero.destroy(); hero = null; if (c) { const nc = c.cloneNode(false); nc.classList.remove("on"); c.replaceWith(nc); c = nc; } } // a destroyed WebGL context can't be reused
  if (!c || !GL || REDUCED) return;
  const s = DATA.settings || {};
  const mob = mobileNow();
  const urls = [...(s.heroImage ? [s.heroImage.url] : []), ...(FEATURED.length ? FEATURED : MEDIA.filter((m) => m.img)).map((m) => (mob ? m.img : m.imgL || m.img))].slice(0, mob ? 6 : 9);
  hero = GL.createHero(c, urls, { mobile: mob, onReady: () => { c.classList.add("on"); root.classList.add("gl-hero"); } });
  if (hero && motion) motion.bindHero(main, hero);
  const idx = $("[data-hero-idx]", main); if (idx) idx.textContent = "01";
}

// ---------------------------------------------------------------- router (SPA, never hard reload)
let busy = false;
const cache = new Map();
const fetchPage = (url) => { if (!cache.has(url)) cache.set(url, fetch(url, { headers: { "X-Requested-With": "sd-router" } }).then((r) => { if (!r.ok) throw new Error(r.status); return r.text(); })); return cache.get(url); };
async function wipeCover() { if (REDUCED) return; if (wipe && !wipe.lost) return wipe.cover(); const w = $(".wipe-css"); root.classList.add("wiping"); w.classList.remove("out"); w.classList.add("on"); await new Promise((r) => setTimeout(r, 700)); }
async function wipeReveal() { if (REDUCED) return; if (wipe && !wipe.lost) return wipe.reveal(); const w = $(".wipe-css"); w.classList.add("out"); await new Promise((r) => setTimeout(r, 820)); w.classList.remove("on", "out"); root.classList.remove("wiping"); }
async function navigate(url, { push = true } = {}) {
  if (busy) return; busy = true;
  const u = new URL(url, location.href);
  try {
    setMenu(false);
    const [html] = await Promise.all([fetchPage(u.pathname), wipeCover()]);
    const doc = new DOMParser().parseFromString(html, "text/html");
    const next = doc.getElementById("main"); if (!next) throw new Error("no main");
    if (motion) motion.leave(); if (hero) { hero.destroy(); hero = null; }
    root.classList.remove("gl-hero");
    $("#main").replaceWith(document.adoptNode(next));
    document.title = doc.title;
    for (const sel of ['meta[name="description"]', 'link[rel="canonical"]', 'meta[property="og:title"]', 'meta[property="og:url"]', 'meta[property="og:description"]']) { const a = $(sel), b = doc.querySelector(sel); if (a && b) a.replaceWith(b.cloneNode()); }
    if (push) history.pushState({ sd: 1 }, "", u.pathname + u.search + u.hash);
    filter = (u.hash.match(/^#cat=([\w-]+)/) || [])[1] || "all";
    window.__lenis ? window.__lenis.scrollTo(0, { immediate: true }) : window.scrollTo(0, 0);
    initPage(false);
    { const m = $("#main"); m.setAttribute("tabindex", "-1"); m.focus({ preventScroll: true }); }
    if (window.gtag) window.gtag("event", "page_view", { page_path: u.pathname });
    await wipeReveal();
  } catch (e) { location.href = u.href; }
  busy = false;
}
document.addEventListener("click", (e) => {
  const a = e.target.closest("a[href]");
  if (!a || e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || a.target === "_blank" || a.hasAttribute("download") || a.hasAttribute("data-no-route")) return;
  const u = new URL(a.href, location.href);
  if (u.origin !== location.origin || /^\/(api|admin|media|assets)/.test(u.pathname) || /\.\w+$/.test(u.pathname)) return;
  if (u.pathname === location.pathname) {
    if (u.hash) { const t = document.getElementById(u.hash.slice(1)); if (t) { e.preventDefault(); setMenu(false); window.__lenis ? window.__lenis.scrollTo(t, { offset: -80 }) : t.scrollIntoView({ behavior: REDUCED ? "auto" : "smooth" }); } }
    else { e.preventDefault(); setMenu(false); }
    return;
  }
  e.preventDefault(); navigate(u.href);
});
document.addEventListener("pointerover", (e) => { const a = e.target.closest && e.target.closest("a[href^='/']"); if (a && !a.dataset.pf) { a.dataset.pf = 1; const p = new URL(a.href).pathname; if (!/^\/(api|admin|media|assets)/.test(p)) fetchPage(p).catch(() => cache.delete(p)); } }, { passive: true });
history.replaceState({ sd: 1 }, "", location.href);
addEventListener("popstate", () => navigate(location.href, { push: false }));

// ---------------------------------------------------------------- preloader + boot
async function preloader() {
  if (!root.classList.contains("pre-on")) return;
  const pre = $("#pre"), count = $(".pre__count", pre), bar = $(".pre__bar", pre);
  const t0 = performance.now(); let shown = 0, target = 0;
  const done = Promise.race([Promise.all([document.fonts ? document.fonts.ready : 0, dataReady]), new Promise((r) => setTimeout(r, 2200))]).then(() => (target = 100));
  const tick = () => { const el = performance.now() - t0; const soft = Math.min(90, el / 14); shown += ((target === 100 ? 100 : soft) - shown) * 0.18; count.textContent = String(Math.round(shown)).padStart(3, "0"); bar.style.transform = `scaleX(${shown / 100})`; if (shown < 99.5) requestAnimationFrame(tick); else count.textContent = "100"; };
  tick(); await done; await new Promise((r) => setTimeout(r, Math.max(0, 1100 - (performance.now() - t0))));
  try { sessionStorage.setItem("sd-pre", "1"); } catch {}
  pre.animate([{ clipPath: "inset(0 0 0 0)" }, { clipPath: "inset(0 0 100% 0)" }], { duration: 1000, easing: "cubic-bezier(.76,0,.24,1)", fill: "forwards" }).finished.then(() => root.classList.remove("pre-on"));
}

function idle(fn) { ("requestIdleCallback" in window) ? requestIdleCallback(fn, { timeout: 1500 }) : setTimeout(fn, 500); }
initPage(true);
window.__preDone = preloader();
if (!REDUCED) {
  const boot = () => Promise.all([LOW ? null : import("./gl.js").catch(() => null), import("./motion.js").catch(() => null)]).then(([g, m]) => {
    if (g) {
      GL = g;
      wipe = g.createWipe($("#wipe")); if (wipe) { wipe.onLost = () => { wipe = null; }; }
    }
    if (m) { motion = m.createMotion({ fine: FINE && innerWidth >= 900 && !LOW, mobile: MOBILE || LOW }); dataReady.then(() => { motion.page($("#main"), { first: true }); startHero($("#main")); }); }
    else dataReady.then(() => startHero($("#main")));
  });
  if (root.classList.contains("pre-on")) boot(); else if (document.readyState === "complete") idle(boot); else addEventListener("load", () => idle(boot), { once: true });
} else { root.classList.add("static"); }

// crossing the 900px breakpoint (resize / rotate): rebuild pins and hero so nothing stays pinned in the wrong layout
{
  const mq = matchMedia("(max-width: 899px)"); let t = 0;
  mq.addEventListener("change", () => { clearTimeout(t); t = setTimeout(() => { if (!motion || busy) return; const main = $("#main"); main.__motioned = false; motion.leave(); motion.page(main, { first: false }); startHero(main); if (window.__lenis) window.__lenis.resize && window.__lenis.resize(); }, 250); });
}
