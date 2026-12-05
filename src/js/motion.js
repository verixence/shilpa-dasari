// Motion layer: Lenis smooth scroll, GSAP ScrollTrigger choreography, kinetic type, cursor, magnetics.
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import Lenis from "lenis";
gsap.registerPlugin(ScrollTrigger);

const $ = (s, el = document) => el.querySelector(s);
const $$ = (s, el = document) => Array.from(el.querySelectorAll(s));

export function createMotion({ fine, mobile }) {
  const root = document.documentElement;
  root.classList.add("has-motion");
  let lenis = null, velocity = 0;
  if (fine) {
    lenis = new Lenis({ lerp: 0.085, wheelMultiplier: 0.95, smoothWheel: true });
    window.__lenis = lenis;
    lenis.on("scroll", (e) => { velocity = e.velocity || 0; ScrollTrigger.update(); });
    gsap.ticker.add((t) => lenis.raf(t * 1000));
    gsap.ticker.lagSmoothing(0);
  } else {
    let last = scrollY, lt = performance.now();
    addEventListener("scroll", () => { const n = performance.now(); velocity = ((scrollY - last) / Math.max(16, n - lt)) * 16; last = scrollY; lt = n; }, { passive: true });
  }
  window.__velocity = () => velocity;

  // ---- custom cursor (pointer:fine only)
  if (fine) {
    const cur = document.createElement("div"); cur.className = "cur"; cur.setAttribute("aria-hidden", "true");
    cur.innerHTML = '<span class="cur__ring"></span><span class="cur__dot"></span><span class="cur__lbl"></span>';
    document.body.appendChild(cur);
    const ring = $(".cur__ring", cur), dot = $(".cur__dot", cur), lbl = $(".cur__lbl", cur);
    const rx = gsap.quickTo(ring, "x", { duration: 0.45, ease: "power3" }), ry = gsap.quickTo(ring, "y", { duration: 0.45, ease: "power3" });
    const lx = gsap.quickTo(lbl, "x", { duration: 0.45, ease: "power3" }), ly = gsap.quickTo(lbl, "y", { duration: 0.45, ease: "power3" });
    addEventListener("pointermove", (e) => { cur.classList.add("on"); gsap.set(dot, { x: e.clientX, y: e.clientY }); rx(e.clientX); ry(e.clientY); lx(e.clientX); ly(e.clientY); }, { passive: true });
    document.addEventListener("pointerleave", () => cur.classList.remove("on"));
    document.addEventListener("pointerover", (e) => {
      const t = e.target.closest ? e.target.closest("[data-cursor],a,button,input,select,textarea,label") : null;
      const label = t && t.closest("[data-cursor]") ? t.closest("[data-cursor]").dataset.cursor : "";
      cur.classList.toggle("label", !!label); cur.classList.toggle("hover", !!t && !label); lbl.textContent = label;
    }, { passive: true });
    // magnetic
    document.addEventListener("pointermove", (e) => {
      const m = e.target.closest && e.target.closest("[data-magnetic]"); if (!m) return;
      const r = m.getBoundingClientRect(); gsap.to(m, { x: (e.clientX - r.left - r.width / 2) * 0.28, y: (e.clientY - r.top - r.height / 2) * 0.35, duration: 0.6, ease: "power3" });
    }, { passive: true });
    document.addEventListener("pointerout", (e) => { const m = e.target.closest && e.target.closest("[data-magnetic]"); if (m && !m.contains(e.relatedTarget)) gsap.to(m, { x: 0, y: 0, duration: 0.9, ease: "elastic.out(1,.4)" }); }, { passive: true });
    // hover-image follower for category lists
    const hov = document.createElement("div"); hov.className = "hoverimg"; hov.setAttribute("aria-hidden", "true"); hov.innerHTML = "<img alt=''>"; document.body.appendChild(hov);
    const hx = gsap.quickTo(hov, "x", { duration: 0.6, ease: "power3" }), hy = gsap.quickTo(hov, "y", { duration: 0.6, ease: "power3" });
    document.addEventListener("pointermove", (e) => {
      const li = e.target.closest && e.target.closest("[data-hoverimg] [data-img]");
      if (li) { const src = li.dataset.img; const im = hov.firstChild; if (im.getAttribute("src") !== src) im.src = src; hov.classList.add("on"); hx(e.clientX); hy(e.clientY); gsap.to(hov, { rotate: gsap.utils.clamp(-12, 12, e.movementX * 0.8), duration: 0.6 }); }
      else hov.classList.remove("on");
    }, { passive: true });
  }

  // ---- marquee (velocity reactive), lives across pages
  const marquees = new Set();
  gsap.ticker.add(() => {
    for (const m of marquees) {
      if (!m.el.isConnected) { marquees.delete(m); continue; }
      if (!m.vis) continue;
      const boost = 1 + Math.min(6, Math.abs(velocity) * 0.25);
      m.x -= m.dir * 0.045 * boost * (velocity < -0.5 ? -1 : 1);
      if (m.x <= -50) m.x += 50; if (m.x > 0) m.x -= 50;
      m.el.style.transform = `translate3d(${m.x}%,0,0) skewX(${gsap.utils.clamp(-8, 8, -velocity * 0.4)}deg)`;
    }
  });

  let ctx = null;
  const heroBind = { el: null, hero: null };

  function page(main, { first } = {}) {
    if (main.__motioned) return; main.__motioned = true;
    if (ctx) ctx.revert();
    ctx = gsap.context(() => {
      bindHeroScroll(main);
      const pre = window.__preDone || Promise.resolve();
      // hero kinetic intro
      const hh = $(".hero__h, .phero h1", main);
      if (hh) {
        let chars = $$(".ch", hh); if (!chars.length) chars = $$(".l", hh).length ? $$(".l", hh) : [hh];
        gsap.set(chars, { yPercent: 115, rotate: 6, opacity: 0 });
        const other = $$(".hero__copy > :not(h1), .phero__t > :not(h1), .hero__meta", main);
        if (other.length) gsap.set(other, { y: 24, opacity: 0 });
        pre.then(() => {
          gsap.to(chars, { yPercent: 0, rotate: 0, opacity: 1, duration: 1.25, ease: "expo.out", stagger: { each: 0.018 }, delay: first ? 0.15 : 0.05, clearProps: "transform" });
          if (other.length) gsap.to(other, { y: 0, opacity: 1, duration: 1.2, ease: "expo.out", stagger: 0.08, delay: 0.55 });
        });
      }
      // section titles: char reveals on scroll
      $$("[data-chars]", main).filter((el) => el !== hh).forEach((el) => {
        const ch = $$(".ch", el); if (!ch.length) return gsap.from(el, { y: 50, opacity: 0, duration: 1.2, ease: "expo.out", scrollTrigger: { trigger: el, start: "top 90%", once: true } });
        gsap.from(ch, { yPercent: 110, opacity: 0, rotate: 4, duration: 1.1, ease: "expo.out", stagger: 0.014, scrollTrigger: { trigger: el, start: "top 88%", once: true } });
      });
      // manifesto words scrub
      $$("[data-words]", main).forEach((p) => {
        const w = $$(".wd", p);
        ScrollTrigger.create({ trigger: p, start: "top 80%", end: "bottom 40%", scrub: true, onUpdate: (s) => { const n = Math.round(s.progress * w.length); w.forEach((x, i) => x.classList.toggle("on", i < n)); } });
      });
      // depth parallax
      $$("[data-depth]", main).forEach((el) => {
        const d = parseFloat(el.dataset.depth) || 10;
        gsap.fromTo(el, { yPercent: -d }, { yPercent: d, ease: "none", scrollTrigger: { trigger: el, start: "top bottom", end: "bottom top", scrub: true } });
      });
      $$(".phero__img", main).forEach((el) => {
        gsap.fromTo(el, { clipPath: "inset(18% 12% 18% 12% round 2px)" }, { clipPath: "inset(0% 0% 0% 0% round 0px)", duration: 1.6, ease: "expo.inOut", delay: 0.2 });
        const fig = $(".phero__fig", el);
        if (fig) gsap.to(fig, { yPercent: 18, scale: 1.08, ease: "none", scrollTrigger: { trigger: el, start: "top top", end: "bottom top", scrub: true } });
      });
      // marquee
      $$("[data-marquee]", main).forEach((row) => {
        const t = $(".kin__t", row) || row.firstElementChild; const m = { el: t, x: row.dataset.marquee === "-1" ? -25 : 0, dir: parseFloat(row.dataset.marquee) || 1, vis: false };
        marquees.add(m); const io = new IntersectionObserver(([e]) => (m.vis = e.isIntersecting)); io.observe(row);
      });
      // pinned horizontal services
      const hs = $("[data-hs]", main);
      if (hs && !mobile && innerWidth >= 900) {
        const track = $(".hs__track", hs);
        const dist = () => Math.max(0, track.scrollWidth - innerWidth);
        const tw = gsap.to(track, { x: () => -dist(), ease: "none", scrollTrigger: { trigger: hs, start: "top top", end: () => "+=" + dist(), pin: true, scrub: 0.8, invalidateOnRefresh: true, anticipatePin: 1 } });
        $$(".hs__svc", hs).forEach((p) => {
          const img = $(".hs__img", p);
          gsap.fromTo(img, { rotateY: -18, scale: 0.86, opacity: 0.4 }, { rotateY: 0, scale: 1, opacity: 1, ease: "none", scrollTrigger: { trigger: p, containerAnimation: tw, start: "left right", end: "center center", scrub: true } });
          gsap.from($$(".hs__txt > *", p), { y: 40, opacity: 0, stagger: 0.06, ease: "none", scrollTrigger: { trigger: p, containerAnimation: tw, start: "left 85%", end: "left 35%", scrub: true } });
        });
      }
      // steps gold line
      $$(".steps", main).forEach((s) => {
        let line = $(".steps__line", s); if (!line) { line = document.createElement("span"); line.className = "steps__line"; line.setAttribute("aria-hidden", "true"); s.prepend(line); }
        gsap.to(line, { scaleY: 1, ease: "none", scrollTrigger: { trigger: s, start: "top 70%", end: "bottom 60%", scrub: true } });
      });
      // 3D cylinder scroll coupling
      $$("[data-cyl]", main).forEach((c) => ScrollTrigger.create({ trigger: c, start: "top bottom", end: "bottom top", onUpdate: (s) => c.__setScroll && c.__setScroll(s.progress) }));
      // work grid: staggered rise + skew on velocity
      $$(".witem, .pcard, .card, .rcard", main).forEach((el, i) => {
        gsap.from(el, { y: 90, opacity: 0, duration: 1.3, ease: "expo.out", delay: (i % 3) * 0.07, scrollTrigger: { trigger: el, start: "top 92%", once: true } });
      });
      // finale: scale-in dark panel
      $$(".finale", main).forEach((f) => gsap.fromTo(f, { clipPath: "inset(8% 6% 0% 6% round 28px)" }, { clipPath: "inset(0% 0% 0% 0% round 0px)", ease: "none", scrollTrigger: { trigger: f, start: "top bottom", end: "top 25%", scrub: true } }));
      // tilt
      if (fine) $$("[data-tilt]", main).forEach((el) => {
        el.addEventListener("pointermove", (e) => { const r = el.getBoundingClientRect(); gsap.to(el, { rotateY: ((e.clientX - r.left) / r.width - 0.5) * 10, rotateX: -((e.clientY - r.top) / r.height - 0.5) * 10, transformPerspective: 900, duration: 0.6 }); });
        el.addEventListener("pointerleave", () => gsap.to(el, { rotateX: 0, rotateY: 0, duration: 1, ease: "elastic.out(1,.5)" }));
      });
    }, main);
    ScrollTrigger.sort(); requestAnimationFrame(() => ScrollTrigger.refresh());
    setTimeout(() => ScrollTrigger.refresh(), 900);
  }

  function bindHeroScroll(main) {
    const sec = $(".hero[data-hero]", main); if (!sec) return;
    const copy = $(".hero__copy", sec), idx = $("[data-hero-idx]", sec);
    const pinIt = !mobile && innerWidth >= 900;
    ScrollTrigger.create({
      trigger: sec, start: "top top", end: pinIt ? "+=160%" : "bottom top", pin: pinIt, scrub: true,
      onUpdate: (s) => {
        const p = s.progress;
        if (heroBind.hero) heroBind.hero.setProgress(p);
        if (idx) idx.textContent = String(Math.min(9, 1 + Math.floor(p * 6))).padStart(2, "0");
        if (copy) { copy.style.opacity = String(Math.max(0, 1 - p * 2.2)); copy.style.transform = `translate3d(0,${-p * 120}px,0) scale(${1 - p * 0.06})`; }
      },
    });
  }
  function bindHero(main, hero) { heroBind.hero = hero; }
  function leave() { if (ctx) { ctx.revert(); ctx = null; } marquees.clear(); heroBind.hero = null; ScrollTrigger.getAll().forEach((t) => t.kill()); }
  return { page, bindHero, leave };
}
