// Raw WebGL engine (no framework): 3D hero camera-path through image planes, DOM-synced image planes with
// liquid hover distortion + RGB shift, and a full-screen shader wipe for page transitions.
const NOISE = `
float h21(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h21(i),h21(i+vec2(1,0)),f.x),mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x),f.y);}
float fbm(vec2 p){float v=0.,a=.5;for(int i=0;i<4;i++){v+=a*vn(p);p=p*2.02+vec2(3.1,1.7);a*=.5;}return v;}`;

function ctx(canvas, opts = {}) {
  const gl = canvas.getContext("webgl", { antialias: false, alpha: true, premultipliedAlpha: true, powerPreference: "high-performance", ...opts });
  if (!gl) return null;
  const sh = (t, s) => { const o = gl.createShader(t); gl.shaderSource(o, s); gl.compileShader(o); if (!gl.getShaderParameter(o, gl.COMPILE_STATUS)) console.warn(gl.getShaderInfoLog(o)); return o; };
  gl.prog = (vs, fs) => { const p = gl.createProgram(); gl.attachShader(p, sh(gl.VERTEX_SHADER, vs)); gl.attachShader(p, sh(gl.FRAGMENT_SHADER, fs)); gl.linkProgram(p); const u = {}; const n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); for (let i = 0; i < n; i++) { const k = gl.getActiveUniform(p, i).name; u[k] = gl.getUniformLocation(p, k); } p.u = u; p.a = (k) => gl.getAttribLocation(p, k); return p; };
  return gl;
}
function grid(gl, seg) {
  const v = [], idx = [];
  for (let y = 0; y <= seg; y++) for (let x = 0; x <= seg; x++) v.push(x / seg, y / seg);
  for (let y = 0; y < seg; y++) for (let x = 0; x < seg; x++) { const a = y * (seg + 1) + x, b = a + 1, c = a + seg + 1, d = c + 1; idx.push(a, c, b, b, c, d); }
  const vb = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, vb); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(v), gl.STATIC_DRAW);
  const ib = gl.createBuffer(); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, ib); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(idx), gl.STATIC_DRAW);
  return { vb, ib, count: idx.length };
}
const texCache = new Map();
function loadTex(gl, url) {
  const key = url;
  if (texCache.has(key) && texCache.get(key).gl === gl) return texCache.get(key).p;
  const p = new Promise((res, rej) => {
    const img = new Image(); img.decoding = "async"; img.crossOrigin = "anonymous";
    img.onload = () => {
      const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t);
      gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, img);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      res({ t, w: img.naturalWidth, h: img.naturalHeight });
    };
    img.onerror = rej; img.src = url;
  });
  texCache.set(key, { gl, p });
  return p;
}
function persp(fov, asp, n, f) { const t = 1 / Math.tan(fov / 2), nf = 1 / (n - f); return [t / asp, 0, 0, 0, 0, t, 0, 0, 0, 0, (f + n) * nf, -1, 0, 0, 2 * f * n * nf, 0]; }

// ---------------------------------------------------------------- hero corridor
const HERO_VS = `attribute vec2 uv0;uniform mat4 P;uniform vec3 pos;uniform vec2 size;uniform float rot;uniform vec3 cam;uniform float yaw;uniform float bend;uniform float t;
varying vec2 vUv;varying float vD;
void main(){vUv=uv0;vec3 p=vec3((uv0-.5)*size,0.);p.z+=sin(uv0.x*3.1416)*bend+sin(uv0.y*4.+t)*.04;
float c=cos(rot),s=sin(rot);p=vec3(c*p.x+s*p.z,p.y,-s*p.x+c*p.z);p+=pos-cam;
float cy=cos(yaw),sy=sin(yaw);p=vec3(cy*p.x-sy*p.z,p.y,sy*p.x+cy*p.z);vD=-p.z;gl_Position=P*vec4(p,1.);}`;
const HERO_FS = `precision mediump float;uniform sampler2D tex;uniform float vel;uniform float alpha;uniform vec3 fog;varying vec2 vUv;varying float vD;
void main(){vec2 uv=vec2(vUv.x,1.-vUv.y);float s=.004+abs(vel)*.03;
vec3 c=vec3(texture2D(tex,uv+vec2(s,0.)).r,texture2D(tex,uv).g,texture2D(tex,uv-vec2(s,0.)).b);
float f=smoothstep(2.,18.,vD);c=mix(c,fog,f*.92);float e=smoothstep(0.,.012,vUv.x)*smoothstep(0.,.012,vUv.y)*smoothstep(0.,.012,1.-vUv.x)*smoothstep(0.,.012,1.-vUv.y);
float a=alpha*e*smoothstep(.2,1.2,vD);gl_FragColor=vec4(c*a,a);}`;
const BG_VS = `attribute vec2 uv0;varying vec2 vUv;void main(){vUv=uv0;gl_Position=vec4(uv0*2.-1.,0.,1.);}`;
const BG_FS = `precision mediump float;varying vec2 vUv;uniform float t;uniform vec2 m;uniform float k;${NOISE}
void main(){vec2 p=vUv*vec2(1.6,1.)+m*.05;float w=fbm(p*1.4+vec2(t*.03,-t*.02)+fbm(p*2.+t*.02));
vec3 iv=vec3(.973,.957,.925),ch=vec3(.91,.851,.753),gd=vec3(.80,.66,.40);
vec3 c=mix(iv,ch,smoothstep(.35,.85,w)*.55);float sheen=pow(max(sin((p.x+p.y*1.3+w*3.+t*.05)*3.),0.),10.);c+=gd*sheen*.08;
c=mix(c,vec3(.08,.07,.06),k);gl_FragColor=vec4(c,1.);}`;
const DUST_VS = `attribute vec3 a;uniform float t;uniform float pr;uniform vec2 m;uniform float d;varying float al;
void main(){float z=a.z;vec2 p=vec2(a.x+sin(t*.2+a.y*5.)*.02,mod(a.y+t*(.01+.02*(1.-z))+pr*(1.5-z)+1.1,2.2)-1.1)+m*.03*(1.2-z);
gl_Position=vec4(p,0.,1.);gl_PointSize=(1.2+5.*(1.-z)*(1.-z))*d;al=(.25+.55*(1.-z))*(.6+.4*sin(t+a.x*40.));}`;
const DUST_FS = `precision mediump float;varying float al;void main(){float r=length(gl_PointCoord-.5);float a=smoothstep(.5,.05,r)*al;gl_FragColor=vec4(vec3(.72,.57,.31)*a,a);}`;

export function createHero(canvas, urls, { mobile = false, onReady } = {}) {
  const gl = ctx(canvas, { alpha: false });
  if (!gl) return null;
  canvas.addEventListener("webglcontextlost", (e) => { e.preventDefault(); dead = true; canvas.classList.remove("on"); document.documentElement.classList.remove("gl-hero"); });
  const pp = gl.prog(HERO_VS, HERO_FS), pb = gl.prog(BG_VS, BG_FS), pd = gl.prog(DUST_VS, DUST_FS);
  const g = grid(gl, mobile ? 10 : 20);
  const quad = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, quad); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([0, 0, 1, 0, 0, 1, 1, 1]), gl.STATIC_DRAW);
  const N = mobile ? 90 : 260, da = new Float32Array(N * 3); for (let i = 0; i < N * 3; i += 3) { da[i] = Math.random() * 2.2 - 1.1; da[i + 1] = Math.random() * 2.2 - 1.1; da[i + 2] = Math.random(); }
  const db = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, db); gl.bufferData(gl.ARRAY_BUFFER, da, gl.STATIC_DRAW);
  const SP = 3.4;
  const planes = urls.map((u, i) => ({ url: u, tex: null, alpha: 0, x: (i % 2 ? -1 : 1) * (mobile ? 0.55 : 1.05 + (i % 3) * 0.35) + (mobile ? 0 : 0.55), y: ((i * 37) % 5 - 2) * 0.16, z: -i * SP - 1.5, rot: (i % 2 ? 0.32 : -0.32), w: 1, h: 1.4 }));
  planes.forEach((p) => loadTex(gl, p.url).then((t) => { p.tex = t.t; p.h = mobile ? 1.55 : 1.9; p.w = p.h * (t.w / t.h); if (onReady) { onReady(); onReady = null; } }).catch(() => {}));
  const dpr = Math.min(devicePixelRatio || 1, mobile ? 1 : 1.5);
  let W = 1, H = 1; const resize = () => { const r = canvas.getBoundingClientRect(); W = canvas.width = Math.max(1, r.width * dpr | 0); H = canvas.height = Math.max(1, r.height * dpr | 0); gl.viewport(0, 0, W, H); };
  resize(); const ro = new ResizeObserver(resize); ro.observe(canvas);
  let progress = 0, sm = 0, vel = 0, mouse = [0, 0], tm = [0, 0], dark = 0, visible = true, raf = 0, t0 = performance.now(), dead = false;
  const onMove = (e) => { tm = [e.clientX / innerWidth * 2 - 1, -(e.clientY / innerHeight * 2 - 1)]; };
  addEventListener("pointermove", onMove, { passive: true });
  const io = new IntersectionObserver(([e]) => { visible = e.isIntersecting; kick(); }); io.observe(canvas);
  const onVis = () => kick(); document.addEventListener("visibilitychange", onVis);
  const total = (planes.length - 1) * SP;
  function frame(now) {
    raf = 0; if (dead || !visible || document.hidden) return;
    const t = (now - t0) / 1000;
    const target = mobile ? ((t * 0.045) % 1) * 0.85 + progress * 0.15 : progress;
    const prev = sm; sm += (target - sm) * 0.07; vel += ((sm - prev) * 60 - vel) * 0.2;
    mouse[0] += (tm[0] - mouse[0]) * 0.05; mouse[1] += (tm[1] - mouse[1]) * 0.05;
    gl.disable(gl.DEPTH_TEST); gl.disable(gl.BLEND);
    gl.useProgram(pb); gl.bindBuffer(gl.ARRAY_BUFFER, quad); const a0 = pb.a("uv0"); gl.enableVertexAttribArray(a0); gl.vertexAttribPointer(a0, 2, gl.FLOAT, false, 0, 0);
    gl.uniform1f(pb.u.t, t); gl.uniform2f(pb.u.m, mouse[0], mouse[1]); gl.uniform1f(pb.u.k, dark); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    gl.useProgram(pp); gl.bindBuffer(gl.ARRAY_BUFFER, g.vb); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, g.ib); const a1 = pp.a("uv0"); gl.enableVertexAttribArray(a1); gl.vertexAttribPointer(a1, 2, gl.FLOAT, false, 0, 0);
    const camZ = 3.2 - sm * total, cam = [mouse[0] * 0.25 + Math.sin(t * 0.25) * 0.08 - (mobile ? 0 : 0.55 * Math.max(0, 1 - sm * 3)), mouse[1] * 0.15 + Math.cos(t * 0.21) * 0.05, camZ];
    gl.uniformMatrix4fv(pp.u.P, false, persp(mobile ? 0.95 : 0.8, W / H, 0.1, 60)); gl.uniform3f(pp.u.cam, ...cam); gl.uniform1f(pp.u.yaw, mouse[0] * -0.06); gl.uniform1f(pp.u.vel, vel); gl.uniform1f(pp.u.t, t);
    gl.uniform3f(pp.u.fog, ...(dark > 0.5 ? [0.08, 0.07, 0.06] : [0.973, 0.957, 0.925]));
    const order = planes.filter((p) => p.tex && p.z < camZ - 0.3).sort((a, b) => a.z - b.z);
    for (const p of order) {
      p.alpha += (1 - p.alpha) * 0.04;
      gl.bindTexture(gl.TEXTURE_2D, p.tex); gl.uniform3f(pp.u.pos, p.x, p.y, p.z); gl.uniform2f(pp.u.size, p.w, p.h); gl.uniform1f(pp.u.rot, p.rot + Math.sin(t * 0.3 + p.z) * 0.03);
      gl.uniform1f(pp.u.bend, vel * -0.6); gl.uniform1f(pp.u.alpha, p.alpha); gl.drawElements(gl.TRIANGLES, g.count, gl.UNSIGNED_SHORT, 0);
    }
    gl.useProgram(pd); gl.bindBuffer(gl.ARRAY_BUFFER, db); const a2 = pd.a("a"); gl.enableVertexAttribArray(a2); gl.vertexAttribPointer(a2, 3, gl.FLOAT, false, 0, 0);
    gl.uniform1f(pd.u.t, t); gl.uniform1f(pd.u.pr, sm); gl.uniform2f(pd.u.m, mouse[0], mouse[1]); gl.uniform1f(pd.u.d, dpr); gl.drawArrays(gl.POINTS, 0, N);
    kick();
  }
  function kick() { if (!raf && !dead && visible && !document.hidden) raf = requestAnimationFrame(frame); }
  kick();
  return { setProgress(p) { progress = Math.max(0, Math.min(1, p)); }, setDark(v) { dark = v; }, destroy() { dead = true; cancelAnimationFrame(raf); io.disconnect(); ro.disconnect(); removeEventListener("pointermove", onMove); document.removeEventListener("visibilitychange", onVis); const l = gl.getExtension("WEBGL_lose_context"); l && l.loseContext(); } };
}

// ---------------------------------------------------------------- DOM-synced planes
const PL_VS = `attribute vec2 uv0;uniform vec4 rect;uniform vec2 vp;uniform mediump float vel;uniform mediump float hover;uniform mediump vec2 mouse;varying vec2 vUv;varying vec2 sp;
void main(){vUv=uv0;vec2 p=rect.xy+uv0*rect.zw;p.y+=sin(uv0.x*3.1416)*vel*-1.2;
float d=distance(uv0,mouse);p+= (uv0-mouse)*rect.zw*hover*.035*smoothstep(.6,0.,d);
sp=p;vec2 c=p/vp*2.-1.;gl_Position=vec4(c.x,-c.y,0.,1.);}`;
const PL_FS = `precision mediump float;uniform sampler2D tex;uniform vec2 ta;uniform vec2 ra;uniform float hover;uniform vec2 mouse;uniform float t;uniform float vel;uniform float reveal;uniform float fy;uniform vec4 clip;varying vec2 vUv;varying vec2 sp;${NOISE}
void main(){if(sp.x<clip.x||sp.y<clip.y||sp.x>clip.z||sp.y>clip.w)discard;vec2 s=ra.x/ra.y>ta.x/ta.y?vec2(1.,(ta.x/ta.y)/(ra.x/ra.y)):vec2((ra.x/ra.y)/(ta.x/ta.y),1.);
float cy=s.y*.5+fy*(1.-s.y);vec2 uv=(vUv-.5)*s*(1.-.07*hover)+vec2(.5,cy);vec2 asp=vec2(ra.x/ra.y,1.);float d=distance(vUv*asp,mouse*asp);
float inf=hover*smoothstep(.55,0.,d);vec2 n=vec2(vn(vUv*7.+t*.7),vn(vUv*7.+9.-t*.6))-.5;
float ring=sin(d*38.-t*5.)*inf*.006;uv+=n*inf*.07+normalize(vUv-mouse+1e-4)*ring;
float sh=inf*.012+min(abs(vel)*.0012,.02);
vec3 c=vec3(texture2D(tex,uv+vec2(sh,0.)).r,texture2D(tex,uv).g,texture2D(tex,uv-vec2(sh,sh*.3)).b);
c+=vec3(.8,.66,.4)*inf*.06;
float m=smoothstep(reveal-.08,reveal,(1.-vUv.y)*.8+fbm(vUv*3.)*.25);
float a=1.-m;gl_FragColor=vec4(c*a,a);}`;

export function createPlanes(canvas, onLost) {
  const gl = ctx(canvas);
  if (!gl) return null;
  canvas.addEventListener("webglcontextlost", (e) => { e.preventDefault(); dead = true; items.forEach((it) => it.el.classList.remove("gl-ready")); items = []; canvas.style.display = "none"; onLost && onLost(); });
  const pr = gl.prog(PL_VS, PL_FS), g = grid(gl, 24);
  const dpr = Math.min(devicePixelRatio || 1, 1.5);
  let items = [], raf = 0, t0 = performance.now(), lastY = scrollY, vel = 0, mx = -1, my = -1, dead = false;
  const resize = () => { canvas.width = innerWidth * dpr | 0; canvas.height = innerHeight * dpr | 0; gl.viewport(0, 0, canvas.width, canvas.height); };
  resize(); addEventListener("resize", resize);
  addEventListener("pointermove", (e) => { mx = e.clientX; my = e.clientY; }, { passive: true });
  const io = new IntersectionObserver((es) => es.forEach((e) => { const it = items.find((x) => x.el === e.target); if (it) { it.vis = e.isIntersecting; if (e.isIntersecting) it.seen = true; } }), { rootMargin: "120px 0px" });
  function scan(root = document) {
    root.querySelectorAll("[data-gl]").forEach((el) => {
      if (items.some((x) => x.el === el)) return;
      const img = el.querySelector("img"); const url = el.dataset.glSrc || (img && (img.currentSrc || img.src));
      if (!url) return;
      const it = { el, fy: parseFloat(el.dataset.glFocus) || 0.3, tex: null, ta: [1, 1], hover: 0, reveal: el.dataset.glReveal === "0" ? 1.2 : -0.1, vis: false, seen: false };
      items.push(it); io.observe(el);
      loadTex(gl, url).then((t) => { it.tex = t.t; it.ta = [t.w, t.h]; el.classList.add("gl-ready"); kick(); }).catch(() => {});
    });
    kick();
  }
  function clear() { items.forEach((it) => { io.unobserve(it.el); it.el.classList.remove("gl-ready"); }); items = []; }
  function frame(now) {
    raf = 0; if (dead || document.hidden) return;
    const t = (now - t0) / 1000; const dy = scrollY - lastY; lastY = scrollY; vel += (dy - vel) * 0.15;
    gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    gl.useProgram(pr); gl.bindBuffer(gl.ARRAY_BUFFER, g.vb); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, g.ib); const a = pr.a("uv0"); gl.enableVertexAttribArray(a); gl.vertexAttribPointer(a, 2, gl.FLOAT, false, 0, 0);
    gl.uniform2f(pr.u.vp, innerWidth, innerHeight); gl.uniform1f(pr.u.t, t); gl.uniform1f(pr.u.vel, Math.max(-60, Math.min(60, vel)));
    let active = Math.abs(vel) > 0.05;
    for (const it of items) {
      if (!it.tex || !it.vis) continue;
      const r = it.el.getBoundingClientRect();
      if (r.bottom < -50 || r.top > innerHeight + 50 || r.width < 2) continue;
      const cs = it.el.closest("[data-gl-hidden]"); if (cs) continue;
      const ce = it.clipEl || (it.clipEl = it.el.closest("section,footer,[data-gl-clip]") || document.body); const cr = ce.getBoundingClientRect();
      if (cr.bottom <= 0 || cr.top >= innerHeight) continue;
      gl.uniform4f(pr.u.clip, cr.left, cr.top, cr.right, cr.bottom);
      const inside = mx >= r.left && mx <= r.right && my >= r.top && my <= r.bottom;
      it.hover += ((inside ? 1 : 0) - it.hover) * 0.08;
      if (it.seen && it.reveal < 1.2) it.reveal = Math.min(1.2, it.reveal + 0.018);
      if (Math.abs(it.hover - (inside ? 1 : 0)) > 0.002 || it.reveal < 1.2 || inside) active = true;
      gl.bindTexture(gl.TEXTURE_2D, it.tex);
      gl.uniform4f(pr.u.rect, r.left, r.top, r.width, r.height); gl.uniform2f(pr.u.ta, it.ta[0], it.ta[1]); gl.uniform2f(pr.u.ra, r.width, r.height);
      gl.uniform1f(pr.u.fy, it.fy); gl.uniform1f(pr.u.hover, it.hover); gl.uniform2f(pr.u.mouse, (mx - r.left) / r.width, (my - r.top) / r.height); gl.uniform1f(pr.u.reveal, it.reveal);
      gl.drawElements(gl.TRIANGLES, g.count, gl.UNSIGNED_SHORT, 0);
    }
    kick();
  }
  function kick() { if (!raf && !dead) raf = requestAnimationFrame(frame); }
  document.addEventListener("visibilitychange", kick);
  return { scan, clear, destroy() { dead = true; } };
}

// ---------------------------------------------------------------- transition wipe
const WIPE_FS = `precision mediump float;varying vec2 vUv;uniform float p;uniform float t;uniform vec2 r;${NOISE}
void main(){vec2 uv=vUv;float n=fbm(uv*vec2(r.x/r.y,1.)*2.5+t*.3);
float e=uv.x*.3+uv.y*.7+n*.3;float f=p<1.?p*1.7-.35:(p-1.)*1.7-.35;
float cov=p<1.?1.-smoothstep(f-.01,f+.01,e):smoothstep(f-.01,f+.01,e);
float glow=exp(-abs(e-f)*55.);vec3 ink=vec3(.078,.071,.063);vec3 gold=vec3(.85,.69,.42);
vec3 c=ink+vec3(glow*1.1,glow*.85,glow*.5)*gold;
float fr=exp(-abs(e-f-.012)*60.)*.6;c.r+=fr*.25;c.b+=exp(-abs(e-f+.012)*60.)*.15;
float a=clamp(cov+glow*.9,0.,1.);gl_FragColor=vec4(c*a,a);}`;
export function createWipe(canvas) {
  const gl = ctx(canvas);
  if (!gl) return null;
  let lost = false; canvas.addEventListener("webglcontextlost", (e) => { e.preventDefault(); lost = true; canvas.classList.remove("on"); });
  const pr = gl.prog(BG_VS.replace("uv0*2.-1.", "uv0*2.-1."), WIPE_FS);
  const q = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, q); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([0, 0, 1, 0, 0, 1, 1, 1]), gl.STATIC_DRAW);
  const dpr = Math.min(devicePixelRatio || 1, 1.25);
  function draw(p, t) {
    if (canvas.width !== (innerWidth * dpr | 0) || canvas.height !== (innerHeight * dpr | 0)) { canvas.width = innerWidth * dpr | 0; canvas.height = innerHeight * dpr | 0; gl.viewport(0, 0, canvas.width, canvas.height); }
    gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT); gl.useProgram(pr); gl.bindBuffer(gl.ARRAY_BUFFER, q);
    const a = pr.a("uv0"); gl.enableVertexAttribArray(a); gl.vertexAttribPointer(a, 2, gl.FLOAT, false, 0, 0);
    gl.uniform1f(pr.u.p, p); gl.uniform1f(pr.u.t, t); gl.uniform2f(pr.u.r, innerWidth, innerHeight); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
  }
  const run = (from, to, ms) => new Promise((res) => {
    canvas.classList.add("on"); const s = performance.now();
    const ease = (x) => (x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2);
    const step = (now) => { const k = Math.min(1, (now - s) / ms); draw(from + (to - from) * ease(k), now / 1000); if (k < 1) requestAnimationFrame(step); else { if (to >= 2) { canvas.classList.remove("on"); gl.clear(gl.COLOR_BUFFER_BIT); } res(); } };
    requestAnimationFrame(step);
  });
  return { get lost() { return lost; }, cover: () => run(0, 1, 750), reveal: () => run(1, 2, 900) };
}
