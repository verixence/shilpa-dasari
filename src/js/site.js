
const $ = (s, el = document) => el.querySelector(s);
const $$ = (s, el = document) => Array.from(el.querySelectorAll(s));
const esc = (s) => String(s == null ? "" : s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const CAT = { "brand-campaigns": "Brand campaigns", "ugc-videos": "UGC videos", "fashion-lifestyle": "Fashion & lifestyle", "beauty-wellness": "Beauty & wellness", "food-hospitality": "Food & hospitality", "product-photography": "Product photography", travel: "Travel experiences", "cinematic-reels": "Cinematic reels" };

// header + menu
const hdr = $("#hdr");
const onScroll = () => hdr && hdr.classList.toggle("is-solid", window.scrollY > 20);
onScroll(); window.addEventListener("scroll", onScroll, { passive: true });
const burger = $("#burger"), mnav = $("#mnav");
function setMenu(open) {
  burger.setAttribute("aria-expanded", String(open)); burger.setAttribute("aria-label", open ? "Close menu" : "Open menu");
  mnav.classList.toggle("open", open); document.body.classList.toggle("lock", open); hdr.classList.toggle("is-solid", open || window.scrollY > 20);
}
burger && burger.addEventListener("click", () => setMenu(burger.getAttribute("aria-expanded") !== "true"));
mnav && mnav.addEventListener("click", (e) => { if (e.target.closest("a")) setMenu(false); });
document.addEventListener("keydown", (e) => { if (e.key === "Escape") { setMenu(false); closeModal(); } });

// reveal
const io = "IntersectionObserver" in window ? new IntersectionObserver((es) => es.forEach((en) => { if (en.isIntersecting) { en.target.classList.add("in"); io.unobserve(en.target); } }), { rootMargin: "0px 0px -8% 0px" }) : null;
const observe = (root = document) => $$(".rv:not(.in)", root).forEach((el) => (io ? io.observe(el) : el.classList.add("in")));
observe();

// media helpers
const isVideo = (m) => m && /^video\//.test(m.type || "");
const mediaTag = (m, cls = "", eager = false) => isVideo(m)
  ? `<video class="${cls}" src="${esc(m.url)}#t=0.1" muted playsinline loop preload="metadata" aria-label="${esc(m.name || "Video")}"></video>`
  : `<img class="${cls}" src="${esc(m.url)}" alt="${esc(m.name || "")}" loading="${eager ? "eager" : "lazy"}" decoding="async">`;
const empty = (title, text) => `<div class="empty"><span class="orn">✦</span><h3>${title}</h3><p>${text}</p></div>`;

let DATA = null;
async function load() {
  try {
    const r = await fetch("/api/site", { headers: { accept: "application/json" } });
    if (!r.ok) throw new Error();
    DATA = await r.json();
  } catch { DATA = { settings: { instagram: "https://www.instagram.com/shilpa_dasari/" }, portfolio: [], collaborations: [], testimonials: [], offline: true }; }
  render();
}

function waLink(num, text) {
  const n = String(num || "").replace(/\D/g, "");
  return n ? `https://wa.me/${n}${text ? `?text=${encodeURIComponent(text)}` : ""}` : "";
}

function render() {
  const s = DATA.settings || {};
  // GA4 (only when configured in admin or GA4_ID env)
  if (s.ga4Id && /^G-[A-Z0-9]+$/i.test(s.ga4Id) && !window.gtag) {
    const sc = document.createElement("script"); sc.async = true; sc.src = `https://www.googletagmanager.com/gtag/js?id=${s.ga4Id}`; document.head.appendChild(sc);
    window.dataLayer = window.dataLayer || []; window.gtag = function () { window.dataLayer.push(arguments); }; window.gtag("js", new Date()); window.gtag("config", s.ga4Id);
  }
  // WhatsApp
  const wa = $("#wa");
  if (wa && s.whatsapp) { wa.href = waLink(s.whatsapp, "Hello Shilpa, I'd like to discuss a brand collaboration."); wa.classList.add("show"); }
  // footer + contact socials
  const socials = [["instagram", "Instagram"], ["facebook", "Facebook"], ["youtube", "YouTube"], ["linkedin", "LinkedIn"], ["threads", "Threads"], ["x", "X"], ["pinterest", "Pinterest"]].filter(([k]) => s[k] && /^https?:\/\//.test(s[k]));
  const fc = $("#ftr-connect");
  if (fc) {
    const extra = [];
    if (s.email) extra.push(`<li><a href="mailto:${esc(s.email)}">${esc(s.email)}</a></li>`);
    if (s.whatsapp) extra.push(`<li><a href="${waLink(s.whatsapp)}" target="_blank" rel="noopener">WhatsApp</a></li>`);
    socials.filter(([k]) => k !== "instagram").forEach(([k, l]) => extra.push(`<li><a href="${esc(s[k])}" target="_blank" rel="noopener">${l}</a></li>`));
    fc.insertAdjacentHTML("afterbegin", extra.join(""));
  }
  const cl = $("[data-contact]");
  if (cl) {
    const rows = [];
    if (s.whatsapp) rows.push(`<a href="${waLink(s.whatsapp, "Hello Shilpa, I'd like to discuss a brand collaboration.")}" target="_blank" rel="noopener"><small>WhatsApp</small><span>Chat on WhatsApp</span></a>`);
    if (s.email) rows.push(`<a href="mailto:${esc(s.email)}"><small>Email</small><span>${esc(s.email)}</span></a>`);
    socials.filter(([k]) => k !== "instagram").forEach(([k, l]) => rows.push(`<a href="${esc(s[k])}" target="_blank" rel="noopener"><small>${l}</small><span>${l} profile</span></a>`));
    cl.insertAdjacentHTML("beforeend", rows.join(""));
  }
  // hero + portrait
  const hero = $('[data-slot="hero"]');
  if (hero && (s.heroVideo || s.heroImage)) {
    const ph = $(".frame__ph", hero); if (ph) ph.remove();
    hero.insertAdjacentHTML("afterbegin", s.heroVideo ? `<video src="${esc(s.heroVideo.url)}" autoplay muted loop playsinline ${s.heroImage ? `poster="${esc(s.heroImage.url)}"` : ""} aria-label="Shilpa Dasari introduction video"></video>` : `<img src="${esc(s.heroImage.url)}" alt="Shilpa Dasari" fetchpriority="high">`);
  }
  const por = $('[data-slot="portrait"]');
  const portrait = s.portrait || s.heroImage;
  if (por && portrait) { const ph = $(".frame__ph", por); if (ph) ph.remove(); por.insertAdjacentHTML("afterbegin", `<img src="${esc(portrait.url)}" alt="Portrait of Shilpa Dasari" loading="lazy">`); }
  const bio = $("[data-bio]");
  if (bio && s.aboutBio) bio.innerHTML = s.aboutBio.split(/\n{2,}/).map((p, i) => `<p class="${i ? "muted" : "lead"}">${esc(p)}</p>`).join("");
  const mki = $("[data-mk-intro]");
  if (mki && s.mediaKitIntro) mki.innerHTML = s.mediaKitIntro.split(/\n{2,}/).map((p, i) => `<p class="${i ? "muted" : "lead"}">${esc(p)}</p>`).join("");
  // stats (only verified, admin-entered)
  const st = $("[data-stats]");
  if (st) {
    const x = s.stats;
    const items = x ? [["Instagram followers", x.followers], ["Average reach", x.avgReach], ["Engagement", x.engagement]].filter(([, v]) => v) : [];
    st.innerHTML = items.length || (x && x.demographics)
      ? `${items.length ? `<div class="stats">${items.map(([l, v]) => `<div class="stat"><b>${esc(v)}</b><span>${l}</span></div>`).join("")}</div>` : ""}${x.demographics ? `<p class="notice" style="margin-top:22px;white-space:pre-line"><strong>Audience demographics</strong><br>${esc(x.demographics)}</p>` : ""}${x.asOf ? `<p class="muted" style="font-size:13px;margin-top:12px">Figures as of ${esc(x.asOf)}.</p>` : ""}`
      : empty("Shared in the full media kit", "Follower count, average reach, engagement and audience demographics are included in the media kit and published here once verified.");
  }
  const ph = $("[data-photos]");
  if (ph) ph.innerHTML = (s.photos || []).length ? `<div class="photos">${s.photos.map((m) => mediaTag(m)).join("")}</div>` : `<div class="photos">${'<div class="ph"></div>'.repeat(4)}</div><p class="muted" style="margin-top:16px;font-size:14px">Professional photographs will appear here once published.</p>`;
  renderPortfolio(); renderFeatured(); renderCollabs(); renderReels();
  observe();
  window.dispatchEvent(new Event("sd:content"));
}

function card(p) {
  const m = (p.media || [])[0];
  const thumb = m ? mediaTag(m) : `<span class="card__ph">✦</span>`;
  const vid = (p.media || []).some(isVideo) || p.reelUrl || p.videoUrl;
  return `<button type="button" class="card rv" data-id="${esc(p.id)}" data-cursor="View" data-tilt-host aria-label="${esc(p.title || p.brand || "Portfolio item")}"><span class="card__3d" data-tilt="6"><span class="card__plate" aria-hidden="true"></span><span class="card__in">${thumb}</span>${vid ? '<span class="card__play" aria-hidden="true">▶</span>' : ""}<span class="card__meta"><small>${esc(CAT[p.category] || "")}${p.brand ? ` · ${esc(p.brand)}` : ""}</small><h3>${esc(p.title || p.brand || "")}</h3></span></span></button>`;
}
const PH_SET = [["Brand campaigns", "tall"], ["Cinematic reels", ""], ["Fashion & lifestyle", "wide"], ["Beauty & wellness", ""], ["Food & hospitality", "tall"], ["Travel experiences", ""]];
const placeholders = (title, text) => `<div class="pgal" aria-hidden="true">${PH_SET.map(([l, k], i) => `<div class="pframe pframe--${k || "std"} rv" style="--i:${i}" data-tilt-host><div class="pframe__3d" data-tilt="5"><span class="pframe__plate"></span><span class="pframe__in"><span class="pframe__n">0${i + 1}</span><span class="pframe__l">${l}</span><span class="pframe__s">Coming soon</span></span></div></div>`).join("")}</div>${empty(title, text)}`;

let filter = (location.hash.match(/^#cat=([\w-]+)/) || [])[1] || "all";
function renderPortfolio() {
  const host = $("[data-portfolio]");
  if (!host) return;
  $$(".filters button").forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.filter === filter)));
  const list = DATA.portfolio.filter((p) => filter === "all" || p.category === filter);
  host.innerHTML = list.length ? `<div class="grid">${list.map(card).join("")}</div>`
    : DATA.portfolio.length ? empty("Nothing here yet", "New work in this category will appear soon. Explore another category or view all work.")
    : placeholders("The portfolio is being curated", "Selected campaigns, UGC and cinematic reels will be published here soon. Meanwhile, explore the latest content on Instagram.");
  bindCards(host); observe(host);
  window.dispatchEvent(new Event("sd:content"));
}
function renderFeatured() {
  const host = $("[data-featured]");
  if (!host) return;
  const list = DATA.portfolio.slice(0, 6);
  host.innerHTML = list.length ? `<div class="grid">${list.map(card).join("")}</div>` : placeholders("Selected work, coming soon", "Brand campaigns, UGC and cinematic reels will be showcased here as they're published.");
  bindCards(host);
}
$$(".filters button").forEach((b) => b.addEventListener("click", () => {
  filter = b.dataset.filter; history.replaceState(null, "", filter === "all" ? location.pathname : `#cat=${filter}`); renderPortfolio();
}));
function bindCards(host) {
  $$(".card", host).forEach((c) => c.addEventListener("click", () => openItem(c.dataset.id)));
  $$(".card video", host).forEach((v) => { const c = v.closest(".card"); c.addEventListener("mouseenter", () => v.play().catch(() => {})); c.addEventListener("mouseleave", () => v.pause()); });
}

// modal
const modal = $("#modal");
let lastFocus = null;
function igEmbed(url) {
  const m = String(url || "").match(/instagram\.com\/(?:[\w.]+\/)?(reel|p|tv)\/([\w-]+)/);
  return m ? `<div class="ig-embed"><iframe src="https://www.instagram.com/${m[1]}/${m[2]}/embed" title="Instagram post" loading="lazy" style="width:100%;min-height:620px;border:0;background:#fff" allowfullscreen></iframe></div>` : "";
}
function videoEmbed(url) {
  const yt = String(url || "").match(/(?:youtu\.be\/|youtube\.com\/(?:watch\?v=|shorts\/|embed\/))([\w-]{6,})/);
  if (yt) return `<iframe src="https://www.youtube-nocookie.com/embed/${yt[1]}" title="Video" loading="lazy" style="width:100%;aspect-ratio:16/9;border:0" allow="autoplay; encrypted-media; picture-in-picture" allowfullscreen></iframe>`;
  const vm = String(url || "").match(/vimeo\.com\/(\d+)/);
  if (vm) return `<iframe src="https://player.vimeo.com/video/${vm[1]}" title="Video" loading="lazy" style="width:100%;aspect-ratio:16/9;border:0" allowfullscreen></iframe>`;
  return "";
}
function openItem(id) {
  const p = DATA.portfolio.find((x) => x.id === id);
  if (!p || !modal) return;
  lastFocus = document.activeElement;
  const media = (p.media || []).map((m) => isVideo(m) ? `<video src="${esc(m.url)}" controls playsinline preload="metadata"></video>` : `<img src="${esc(m.url)}" alt="${esc(p.title || "")}">`).join("") + videoEmbed(p.videoUrl) + igEmbed(p.reelUrl);
  const url = `${location.origin}/portfolio#cat=${p.category || "all"}`;
  const text = `${p.title || p.brand || "Portfolio"} — Shilpa Dasari`;
  $(".modal__body", modal).innerHTML = `<div class="modal__media">${media || '<div class="card__ph" style="position:relative;aspect-ratio:4/5">✦</div>'}</div>
  <div class="modal__info"><span class="eyebrow">${esc(CAT[p.category] || "Portfolio")}</span><h3 style="font-size:34px">${esc(p.title || p.brand || "")}</h3>
  <dl>${p.brand ? `<div><dt>Brand</dt><dd>${esc(p.brand)}</dd></div>` : ""}${p.objective ? `<div><dt>Campaign objective</dt><dd>${esc(p.objective)}</dd></div>` : ""}${p.description ? `<div><dt>About</dt><dd>${esc(p.description)}</dd></div>` : ""}${p.results ? `<div><dt>Campaign results</dt><dd>${esc(p.results)}</dd></div>` : ""}</dl>
  <div class="share"><button type="button" data-share>Share</button><a href="https://wa.me/?text=${encodeURIComponent(text + " " + url)}" target="_blank" rel="noopener">WhatsApp</a><a href="https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent(url)}" target="_blank" rel="noopener">LinkedIn</a><a href="https://twitter.com/intent/tweet?text=${encodeURIComponent(text)}&url=${encodeURIComponent(url)}" target="_blank" rel="noopener">X</a></div></div>`;
  const sb = $("[data-share]", modal);
  sb.addEventListener("click", async () => { try { if (navigator.share) await navigator.share({ title: text, url }); else { await navigator.clipboard.writeText(url); sb.textContent = "Link copied"; } } catch {} });
  modal.classList.add("open"); document.body.classList.add("lock"); $(".modal__x", modal).focus();
}
function closeModal() {
  if (!modal || !modal.classList.contains("open")) return;
  modal.classList.remove("open"); document.body.classList.remove("lock"); $$("video", modal).forEach((v) => v.pause());
  $(".modal__body", modal).innerHTML = ""; lastFocus && lastFocus.focus();
}
if (modal) { $(".modal__x", modal).addEventListener("click", closeModal); modal.addEventListener("click", (e) => { if (e.target === modal) closeModal(); }); }

function renderCollabs() {
  const host = $("[data-collabs]");
  if (host) {
    const list = DATA.collaborations || [];
    const logos = list.filter((c) => c.logo);
    const lh = $("[data-logos]");
    if (lh) lh.innerHTML = logos.length ? `<div class="logos" style="margin-bottom:50px">${logos.map((c) => `<div><img src="${esc(c.logo.url)}" alt="${esc(c.brand)} logo" loading="lazy"></div>`).join("")}</div>` : "";
    host.innerHTML = list.length ? list.map((c) => `<article class="collab rv"><div>${c.photos && c.photos.length ? `<div class="collab__ph">${c.photos.slice(0, 4).map((m) => mediaTag(m)).join("")}</div>` : ""}${videoEmbed(c.videoUrl) || igEmbed(c.videoUrl)}</div>
      <div><span class="eyebrow">${esc(c.category || "Collaboration")}</span><h3 style="font-size:36px;margin:14px 0 18px">${esc(c.brand)}</h3>${c.highlights ? `<p style="white-space:pre-line">${esc(c.highlights)}</p>` : ""}${c.verifiedStats ? `<p class="notice" style="white-space:pre-line"><strong>Verified results</strong><br>${esc(c.verifiedStats)}</p>` : ""}</div></article>`).join("")
      : empty("Collaborations are published once confirmed", "Only collaborations confirmed and approved by the brands are showcased here. Interested in becoming one of them?") + `<div class="btns" style="justify-content:center;margin-top:24px"><a class="btn btn--solid" href="/work-with-me#enquiry">Collaborate With Me</a></div>`;
  }
  const th = $("[data-testimonials]");
  if (th) th.innerHTML = (DATA.testimonials || []).length ? `<div class="testis">${DATA.testimonials.map((t) => `<figure class="testi rv" style="margin:0"><blockquote>“${esc(t.quote)}”</blockquote><cite>${esc(t.author)}${t.role ? `, ${esc(t.role)}` : ""}${t.brand ? ` · ${esc(t.brand)}` : ""}</cite></figure>`).join("")}</div>`
    : empty("Testimonials coming soon", "Brand testimonials are published here only after they are confirmed and approved.");
}

// forms
function collect(form) {
  const fields = {};
  const fd = new FormData(form);
  for (const [k, v] of fd.entries()) {
    if (k === "upload" || k === "company_url") continue;
    if (fields[k] !== undefined) fields[k] = [].concat(fields[k], v); else fields[k] = v;
  }
  $$('input[type=checkbox]', form).forEach((c) => { if (fields[c.name] !== undefined && !Array.isArray(fields[c.name])) fields[c.name] = [fields[c.name]]; });
  return fields;
}
$$("input[type=file]").forEach((inp) => inp.addEventListener("change", () => {
  const t = inp.parentElement.querySelector(".file__txt");
  if (t && inp.files[0]) t.innerHTML = `<b>${esc(inp.files[0].name)}</b><br><small>${(inp.files[0].size / 1048576).toFixed(1)} MB · ready to upload</small>`;
}));
$$("form.form").forEach((form) => form.addEventListener("submit", async (e) => {
  e.preventDefault();
  const status = $(".form__status", form), btn = $("button[type=submit]", form);
  status.className = "form__status";
  const bad = $$("[required]", form).find((el) => !String(el.value).trim());
  if (bad) { status.textContent = "Please fill in the required fields."; status.classList.add("err"); bad.focus(); return; }
  const em = $("input[type=email]", form);
  if (em && em.value && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(em.value)) { status.textContent = "Please check the email address."; status.classList.add("err"); em.focus(); return; }
  btn.disabled = true; const label = btn.textContent;
  try {
    const uploads = [];
    const fi = $("input[type=file]", form);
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
    const r = await fetch("/api/enquiry", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ kind: form.dataset.kind, fields: collect(form), uploads, company_url: form.company_url ? form.company_url.value : "" }) });
    const j = await r.json().catch(() => ({}));
    if (!r.ok) throw new Error(j.error || "Something went wrong. Please try again.");
    const s = (DATA && DATA.settings) || {};
    let extra = "";
    if (form.dataset.kind === "mediakit") extra = j.download ? `<a class="btn btn--solid" href="${esc(j.download)}" data-mk-download>Download Media Kit</a>` : `<p class="muted">Shilpa's team will share the media kit with you shortly.</p>`;
    if (s.whatsapp && form.dataset.kind !== "mediakit") extra += `<a class="btn btn--line" href="${waLink(s.whatsapp, `Hello Shilpa, I just sent an enquiry (ref ${j.id}).`)}" target="_blank" rel="noopener">Continue on WhatsApp</a>`;
    form.innerHTML = `<div class="thanks"><span class="eyebrow">Reference ${esc(j.id)}</span><h3>Thank you.</h3><p class="muted">${esc(form.dataset.success)}</p><div class="btns" style="justify-content:center">${extra}</div></div>`;
    if (window.gtag) window.gtag("event", "generate_lead", { form: form.dataset.kind });
  } catch (err) {
    status.textContent = err.message || "Something went wrong. Please try again."; status.classList.add("err");
    btn.disabled = false; btn.textContent = label;
  }
}));

// ---------- reels: 3D film strip ----------
function renderReels() {
  const host = $("[data-reels]");
  if (!host) return;
  const stage = $(".reels__stage", host);
  const real = (DATA.portfolio || []).filter((p) => p.reelUrl || (p.media || []).some(isVideo) || ["cinematic-reels", "ugc-videos"].includes(p.category));
  const items = real.length >= 3 ? real : [...real, ...Array.from({ length: 7 - real.length }, (_, i) => null)];
  stage.innerHTML = items.map((p, i) => {
    if (!p) return `<div class="reel reel--ph" style="--h:${i}"><span class="reel__perf" aria-hidden="true"></span><span class="reel__ring" aria-hidden="true">▶</span><span class="reel__cap"><small>Reel ${String(i + 1).padStart(2, "0")}</small>Coming soon</span></div>`;
    const v = (p.media || []).find(isVideo), m = (p.media || [])[0];
    const vis = v ? `<video src="${esc(v.url)}#t=0.1" muted playsinline loop preload="metadata"></video>` : m ? mediaTag(m) : "";
    return `<button type="button" class="reel" data-id="${esc(p.id)}" data-cursor="Play" aria-label="${esc(p.title || p.brand || "Reel")}">${vis}<span class="reel__perf" aria-hidden="true"></span><span class="reel__ring" aria-hidden="true">▶</span><span class="reel__cap"><small>${esc(p.brand || CAT[p.category] || "Reel")}</small>${esc(p.title || "")}</span></button>`;
  }).join("");
  const cards = $$(".reel", stage), n = cards.length;
  let i = Math.min(2, n - 1), timer = 0, hover = false;
  const narrow = () => innerWidth < 700;
  function layout() {
    cards.forEach((c, k) => {
      let o = k - i; if (o > n / 2) o -= n; if (o < -n / 2) o += n;
      const a = Math.abs(o);
      c.style.transform = `translate(-50%,-50%) translateX(${o * (narrow() ? 64 : 70)}%) translateZ(${-a * 170}px) rotateY(${-o * 26}deg)`;
      c.style.zIndex = String(50 - a); c.style.opacity = a > 3 ? "0" : String(1 - a * 0.2);
      c.classList.toggle("is-active", a === 0); c.setAttribute("aria-hidden", String(a !== 0)); c.tabIndex = a === 0 ? 0 : -1;
      const vid = $("video", c); if (vid) a === 0 ? vid.play().catch(() => {}) : vid.pause();
    });
    const cnt = $(".reels__count", host.parentElement); if (cnt) cnt.textContent = `${String(i + 1).padStart(2, "0")} / ${String(n).padStart(2, "0")}`;
  }
  const go = (d) => { i = (i + d + n) % n; layout(); };
  layout();
  const sec = host.closest("section");
  $("[data-reel-prev]", sec).onclick = () => go(-1); $("[data-reel-next]", sec).onclick = () => go(1);
  host.onkeydown = (e) => { if (e.key === "ArrowLeft") go(-1); if (e.key === "ArrowRight") go(1); };
  stage.onclick = (e) => {
    const c = e.target.closest(".reel"); if (!c) return;
    const k = cards.indexOf(c);
    if (k !== i) { i = k; layout(); return; }
    if (c.dataset.id) { if ($("#modal")) openItem(c.dataset.id); else location.href = "/portfolio#cat=cinematic-reels"; }
  };
  let sx = null;
  host.onpointerdown = (e) => { sx = e.clientX; };
  host.onpointerup = (e) => { if (sx !== null && Math.abs(e.clientX - sx) > 40) go(e.clientX < sx ? 1 : -1); sx = null; };
  host.onmouseenter = () => (hover = true); host.onmouseleave = () => (hover = false);
  if (!REDUCED) {
    let vis = false;
    new IntersectionObserver(([en]) => { vis = en.isIntersecting; }).observe(host);
    clearInterval(timer); timer = setInterval(() => { if (vis && !hover && !document.hidden) go(1); }, 3800);
  }
  window.addEventListener("resize", layout, { passive: true });
}

// ---------- page transitions ----------
const REDUCED = matchMedia("(prefers-reduced-motion: reduce)").matches;
const FINE = matchMedia("(pointer: fine)").matches;
if (document.documentElement.classList.contains("is-arriving")) requestAnimationFrame(() => setTimeout(() => document.documentElement.classList.remove("is-arriving"), 60));
window.addEventListener("pageshow", (e) => { if (e.persisted) document.documentElement.classList.remove("is-leaving", "is-arriving"); });
document.addEventListener("click", (e) => {
  const a = e.target.closest("a[href]");
  if (!a || REDUCED || e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || a.target === "_blank" || a.hasAttribute("download")) return;
  const url = new URL(a.href, location.href);
  if (url.origin !== location.origin || /^\/(api|admin)/.test(url.pathname) || (url.pathname === location.pathname && url.hash)) return;
  e.preventDefault();
  try { sessionStorage.setItem("sd-tr", "1"); } catch {}
  document.documentElement.classList.add("is-leaving");
  setTimeout(() => { location.href = url.href; }, 620);
});

// ---------- lazy cinematic layer ----------
function idle(fn) { ("requestIdleCallback" in window) ? requestIdleCallback(fn, { timeout: 1800 }) : setTimeout(fn, 600); }
function startCinematic() {
  if (REDUCED) return;
  const canvas = $(".hero__gl");
  const mobile = !FINE || innerWidth < 760;
  if (canvas) import("./hero-gl.js").then((m) => m.startHero(canvas, { mobile })).catch(() => {});
  import("./motion.js").then((m) => m.startMotion({ fine: FINE && innerWidth > 900 })).catch(() => {});
}
if (document.readyState === "complete") idle(startCinematic); else window.addEventListener("load", () => idle(startCinematic), { once: true });

load();
