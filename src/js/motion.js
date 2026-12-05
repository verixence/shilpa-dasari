// Desktop-grade motion layer: GSAP ScrollTrigger reveals, Lenis smooth scroll, magnetic cursor, 3D tilt. Lazy-loaded.
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import Lenis from "lenis";

export function startMotion({ fine }) {
  gsap.registerPlugin(ScrollTrigger);
  const $$ = (s, el = document) => Array.from(el.querySelectorAll(s));
  let lenis = null;
  if (fine && innerWidth > 1024) {
    lenis = new Lenis({ duration: 1.15, easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)), smoothWheel: true });
    lenis.on("scroll", ScrollTrigger.update);
    gsap.ticker.add((t) => lenis.raf(t * 1000)); gsap.ticker.lagSmoothing(0);
    document.documentElement.classList.add("lenis-on");
    window.__lenis = lenis;
    document.addEventListener("click", (e) => {
      const a = e.target.closest('a[href^="#"]'); if (!a) return;
      const el = document.querySelector(a.getAttribute("href")); if (!el) return;
      e.preventDefault(); lenis.scrollTo(el, { offset: -90 });
    });
    if (location.hash) { const el = document.querySelector(location.hash.split("=")[0].startsWith("#cat") ? "body" : location.hash); if (el) setTimeout(() => lenis.scrollTo(el, { offset: -90, immediate: true }), 60); }
  }

  // split section headings into masked words
  $$("[data-split]").forEach((h) => {
    if (h.dataset.splitDone) return; h.dataset.splitDone = "1";
    const walk = (node) => Array.from(node.childNodes).forEach((c) => {
      if (c.nodeType === 3) {
        const frag = document.createDocumentFragment();
        c.textContent.split(/(\s+)/).forEach((w) => {
          if (!w) return;
          if (/^\s+$/.test(w)) { frag.appendChild(document.createTextNode(w)); return; }
          const o = document.createElement("span"); o.className = "w"; const i = document.createElement("span"); i.className = "wi"; i.textContent = w; o.appendChild(i); frag.appendChild(o);
        });
        c.replaceWith(frag);
      } else if (c.nodeType === 1) walk(c);
    });
    walk(h);
    h.classList.remove("rv"); h.classList.add("in");
    gsap.from($$(".wi", h), { yPercent: 115, rotate: 3, duration: 1.15, ease: "expo.out", stagger: 0.045, scrollTrigger: { trigger: h, start: "top 88%" } });
  });

  // image frames: curtain reveal + inner parallax
  $$("[data-reveal-frame]").forEach((f) => {
    gsap.fromTo(f, { clipPath: "inset(18% 12% 18% 12%)" }, { clipPath: "inset(0% 0% 0% 0%)", duration: 1.5, ease: "expo.out", scrollTrigger: { trigger: f, start: "top 85%" } });
  });
  $$("[data-parallax]").forEach((el) => {
    const amt = parseFloat(el.dataset.parallax) || 10;
    gsap.fromTo(el, { yPercent: -amt }, { yPercent: amt, ease: "none", scrollTrigger: { trigger: el.parentElement, start: "top bottom", end: "bottom top", scrub: true } });
  });
  // hero: depth exit
  const hero = document.querySelector(".hero");
  if (hero) {
    const tl = gsap.timeline({ scrollTrigger: { trigger: hero, start: "top top", end: "bottom top", scrub: true } });
    tl.to(".hero__copy", { yPercent: -18, opacity: 0.25, ease: "none" }, 0).to(".stage", { rotateX: 14, yPercent: 10, scale: 0.94, ease: "none" }, 0);
  }
  // marquee reacts to scroll velocity
  const track = document.querySelector(".marq__track");
  if (track) {
    const skew = gsap.quickTo(track, "skewX", { duration: 0.5, ease: "power3" });
    ScrollTrigger.create({ onUpdate: (s) => skew(gsap.utils.clamp(-8, 8, s.getVelocity() / -260)) });
  }
  // steps: gold progress line
  $$(".steps").forEach((s) => {
    const line = document.createElement("span"); line.className = "steps__line"; s.appendChild(line);
    gsap.fromTo(line, { scaleY: 0 }, { scaleY: 1, ease: "none", scrollTrigger: { trigger: s, start: "top 75%", end: "bottom 60%", scrub: true } });
  });
  // pillars + cats stagger
  $$(".pillars, .cats, .kit").forEach((g) => {
    const items = Array.from(g.children); items.forEach((i) => { i.classList.remove("rv"); i.classList.add("in"); });
    gsap.from(items, { y: 40, opacity: 0, duration: 1, ease: "expo.out", stagger: 0.06, scrollTrigger: { trigger: g, start: "top 85%" } });
  });
  // ink sections: soft scale-in
  $$(".section--ink").forEach((s) => gsap.fromTo(s, { clipPath: "inset(4% 3% 4% 3%)" }, { clipPath: "inset(0% 0% 0% 0%)", ease: "none", scrollTrigger: { trigger: s, start: "top bottom", end: "top 40%", scrub: true } }));

  if (fine) startCursor();
  window.addEventListener("sd:content", () => { ScrollTrigger.refresh(); if (fine) bindTilt(); });
  if (fine) bindTilt();
  setTimeout(() => ScrollTrigger.refresh(), 600);
}

function startCursor() {
  const dot = document.createElement("div"); dot.className = "cur"; dot.innerHTML = '<span class="cur__ring"></span><span class="cur__dot"></span><span class="cur__lbl"></span>';
  document.body.appendChild(dot); document.documentElement.classList.add("has-cursor");
  const ring = dot.querySelector(".cur__ring"), d = dot.querySelector(".cur__dot"), lbl = dot.querySelector(".cur__lbl");
  const rx = gsap.quickTo(ring, "x", { duration: 0.5, ease: "power3" }), ry = gsap.quickTo(ring, "y", { duration: 0.5, ease: "power3" });
  const lx = gsap.quickTo(lbl, "x", { duration: 0.5, ease: "power3" }), ly = gsap.quickTo(lbl, "y", { duration: 0.5, ease: "power3" });
  window.addEventListener("pointermove", (e) => { gsap.set(d, { x: e.clientX, y: e.clientY }); rx(e.clientX); ry(e.clientY); lx(e.clientX); ly(e.clientY); dot.classList.add("on"); }, { passive: true });
  document.addEventListener("pointerleave", () => dot.classList.remove("on"));
  document.addEventListener("pointerover", (e) => {
    const t = e.target.closest("a, button, .card, .reel, input, select, textarea, label");
    dot.classList.toggle("hover", !!t);
    const v = e.target.closest("[data-cursor]");
    lbl.textContent = v ? v.dataset.cursor : ""; dot.classList.toggle("view", !!v);
  });
  // magnetic buttons
  document.querySelectorAll(".btn, [data-magnetic], .burger, .filters button").forEach((b) => {
    const xTo = gsap.quickTo(b, "x", { duration: 0.6, ease: "elastic.out(1,0.4)" }), yTo = gsap.quickTo(b, "y", { duration: 0.6, ease: "elastic.out(1,0.4)" });
    b.addEventListener("pointermove", (e) => { const r = b.getBoundingClientRect(); xTo((e.clientX - r.left - r.width / 2) * 0.28); yTo((e.clientY - r.top - r.height / 2) * 0.35); });
    b.addEventListener("pointerleave", () => { xTo(0); yTo(0); });
  });
}

function bindTilt() {
  document.querySelectorAll("[data-tilt]:not([data-tilt-on])").forEach((el) => {
    el.setAttribute("data-tilt-on", "");
    const max = parseFloat(el.dataset.tilt) || 8;
    const rX = gsap.quickTo(el, "rotateX", { duration: 0.8, ease: "power3" }), rY = gsap.quickTo(el, "rotateY", { duration: 0.8, ease: "power3" });
    const host = el.closest("[data-tilt-host]") || el;
    host.addEventListener("pointermove", (e) => { const r = host.getBoundingClientRect(); rY(((e.clientX - r.left) / r.width - 0.5) * max * 2); rX(-((e.clientY - r.top) / r.height - 0.5) * max * 2); });
    host.addEventListener("pointerleave", () => { rX(0); rY(0); });
  });
}
