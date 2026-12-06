// Fullscreen vertical reel player: story-style progress bars, swipe / wheel / keys, autoplay muted.
const esc = (s) => String(s == null ? "" : s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
let el = null, list = [], idx = 0, timer = 0, muted = true, last = null;
function igId(u) { const m = String(u || "").match(/instagram\.com\/(?:[\w.]+\/)?(reel|p|tv)\/([\w-]+)/); return m ? m : null; }
function build() {
  el = document.createElement("div"); el.className = "player"; el.setAttribute("role", "dialog"); el.setAttribute("aria-modal", "true"); el.setAttribute("aria-label", "Reel player");
  el.innerHTML = `<div class="player__stage"><div class="player__bars"></div></div><div class="player__ui"><button type="button" data-mute aria-label="Unmute">🔇</button><button type="button" data-x aria-label="Close player">✕</button></div><div class="player__nav"><button type="button" data-prev aria-label="Previous reel">↑</button><button type="button" data-next aria-label="Next reel">↓</button></div>`;
  document.body.appendChild(el);
  el.querySelector("[data-x]").onclick = close;
  el.querySelector("[data-prev]").onclick = () => go(idx - 1);
  el.querySelector("[data-next]").onclick = () => go(idx + 1);
  el.querySelector("[data-mute]").onclick = (e) => { muted = !muted; e.currentTarget.textContent = muted ? "🔇" : "🔊"; e.currentTarget.setAttribute("aria-label", muted ? "Unmute" : "Mute"); el.querySelectorAll("video").forEach((v) => (v.muted = muted)); };
  let wl = 0; el.addEventListener("wheel", (e) => { e.preventDefault(); const n = Date.now(); if (n - wl < 700 || Math.abs(e.deltaY) < 12) return; wl = n; go(idx + (e.deltaY > 0 ? 1 : -1)); }, { passive: false });
  let sy = null; el.addEventListener("touchstart", (e) => (sy = e.touches[0].clientY), { passive: true });
  el.addEventListener("touchend", (e) => { if (sy == null) return; const d = sy - e.changedTouches[0].clientY; if (Math.abs(d) > 50) go(idx + (d > 0 ? 1 : -1)); sy = null; }, { passive: true });
  el.querySelector(".player__stage").addEventListener("click", (e) => { if (e.target.closest("a,iframe,button")) return; const r = e.currentTarget.getBoundingClientRect(); go(idx + (e.clientX - r.left > r.width / 3 ? 1 : -1)); });
  document.addEventListener("keydown", (e) => { if (!el.classList.contains("open")) return; if (e.key === "Escape") close(); if (e.key === "ArrowDown" || e.key === "ArrowRight") go(idx + 1); if (e.key === "ArrowUp" || e.key === "ArrowLeft") go(idx - 1); });
}
function slide(e) {
  const ig = !e.video && igId(e.reelUrl);
  const media = e.video ? `<video playsinline ${muted ? "muted" : ""} preload="auto" poster="${esc(e.video.poster || e.img || "")}">${e.video.webm ? `<source src="${esc(e.video.webm)}" type="video/webm">` : ""}<source src="${esc(e.video.mp4)}" type="${esc(e.video.type || "video/mp4")}"></video>`
    : ig ? `<iframe src="https://www.instagram.com/${ig[1]}/${ig[2]}/embed" title="Instagram reel" allowfullscreen style="background:#fff"></iframe>` : `<img src="${esc(e.imgL || e.img)}" alt="${esc(e.alt || e.title || "")}">`;
  const kind = e.video || ig ? "Reel" : e.reel ? "Reel · opens on Instagram" : e.placeholder ? "Preview" : esc(e.place || e.brand || "Instagram post");
  const cta = e.permalink ? `<a class="player__go" href="${esc(e.permalink)}" target="_blank" rel="noopener">${e.reel ? "Watch reel on Instagram" : "View on Instagram"} ↗</a>` : "";
  return `<div class="player__slide">${media}<div class="player__cap"><small>${kind}</small>${esc(e.title || "")}${cta}</div></div>`;
}
function go(i) {
  if (!list.length) return; const dir = i > idx ? 1 : -1; idx = (i + list.length) % list.length;
  const stage = el.querySelector(".player__stage"); const old = stage.querySelector(".player__slide");
  stage.insertAdjacentHTML("beforeend", slide(list[idx])); const s = stage.lastElementChild;
  if (old) { s.style.transform = `translateY(${dir * 100}%) scale(.9)`; s.style.filter = "blur(8px)"; requestAnimationFrame(() => requestAnimationFrame(() => { s.style.transform = ""; s.style.filter = ""; old.style.transform = `translateY(${-dir * 40}%) scale(.86)`; old.style.opacity = "0"; old.style.filter = "blur(10px)"; })); setTimeout(() => old.remove(), 850); }
  const bars = el.querySelector(".player__bars"); bars.innerHTML = list.map((_, k) => `<i><b style="transform:scaleX(${k < idx ? 1 : 0})"></b></i>`).join("");
  const bar = bars.children[idx].firstChild; clearInterval(timer);
  const v = s.querySelector("video");
  if (v) {
    v.play().catch(() => {});
    v.onended = () => go(idx + 1); v.loop = false;
    timer = setInterval(() => { if (v.duration) bar.style.transform = `scaleX(${v.currentTime / v.duration})`; }, 80);
  } else if (!s.querySelector("iframe")) { const t0 = Date.now(); timer = setInterval(() => { const p = (Date.now() - t0) / 9000; bar.style.transform = `scaleX(${Math.min(1, p)})`; if (p >= 1) go(idx + 1); }, 80); }
}
export function openPlayer(items, start = 0) {
  if (!items || !items.length) return; if (!el) build();
  list = items; idx = start; last = document.activeElement;
  el.querySelector(".player__stage").querySelectorAll(".player__slide").forEach((n) => n.remove());
  el.classList.add("open"); document.body.classList.add("lock"); window.__lenis && window.__lenis.stop();
  idx = start; go(start); el.querySelector("[data-x]").focus();
}
function close() {
  clearInterval(timer); el.classList.remove("open"); document.body.classList.remove("lock"); window.__lenis && window.__lenis.start();
  el.querySelectorAll("video").forEach((v) => v.pause()); setTimeout(() => el.querySelectorAll(".player__slide").forEach((n) => n.remove()), 500); last && last.focus();
}
