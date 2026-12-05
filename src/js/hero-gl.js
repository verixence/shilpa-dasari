// Silk-light shader + drifting champagne/gold dust, raw WebGL (no framework). Lazy-loaded.
const VS_Q = `attribute vec2 p;void main(){gl_Position=vec4(p,0.,1.);}`;
const FS_Q = `precision mediump float;
uniform vec2 r;uniform float t;uniform vec2 m;uniform float s;
float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
float fbm(vec2 p){float v=0.,a=.5;for(int i=0;i<4;i++){v+=a*n(p);p=p*2.03+vec2(1.7,9.2);a*=.5;}return v;}
void main(){
  vec2 uv=gl_FragCoord.xy/r;vec2 p=uv;p.x*=r.x/r.y;
  float tt=t*.045;
  vec2 q=vec2(fbm(p*1.1+vec2(tt,-tt*.6)+m*.15),fbm(p*1.3-vec2(tt*.7,tt)+3.1));
  float w=fbm(p*1.6+q*1.8+vec2(0.,s*.6));
  float fold=sin((p.x*1.4+p.y*2.2+w*4.2+tt*3.)*2.2);
  float sheen=pow(max(fold,0.),6.)*.9;
  float shade=smoothstep(-1.,1.,fold);
  vec3 ivory=vec3(.973,.957,.925),champ=vec3(.91,.851,.753),beige=vec3(.84,.765,.647),gold=vec3(.80,.66,.40);
  vec3 c=mix(beige,champ,shade);
  c=mix(c,ivory,smoothstep(.15,.95,w)*.75);
  c+=gold*sheen*.22+vec3(1.,.97,.9)*sheen*.18;
  float vig=smoothstep(1.25,.2,length(uv-vec2(.62,.45)));
  c=mix(ivory,c,.55+.45*vig);
  c=mix(c,ivory,smoothstep(.55,0.,uv.x)*.55);
  c+= (h(gl_FragCoord.xy+t)-.5)*.018;
  gl_FragColor=vec4(c,1.);
}`;
const VS_P = `attribute vec3 a;uniform float t;uniform vec2 m;uniform float ar;uniform float d;uniform float s;varying float al;
void main(){
  float z=a.z;float sp=.012+.02*(1.-z);
  vec2 pos=vec2(a.x+sin(t*.18+a.y*6.)*.03,mod(a.y+t*sp+s*.25*(1.2-z)+1.,2.2)-1.1);
  pos+=m*(.035*(1.2-z));
  pos.x/=ar>1.?1.:1.;
  gl_Position=vec4(pos,0.,1.);
  gl_PointSize=(1.4+6.*(1.-z)*(1.-z))*d;
  al=(.25+.6*(1.-z))*(.6+.4*sin(t*.9+a.x*40.));
}`;
const FS_P = `precision mediump float;varying float al;
void main(){vec2 c=gl_PointCoord-.5;float r=length(c);float a=smoothstep(.5,.05,r)*al;gl_FragColor=vec4(vec3(.72,.57,.31)*a,a);}`;

export function startHero(canvas, { mobile = false } = {}) {
  const gl = canvas.getContext("webgl", { antialias: false, alpha: false, premultipliedAlpha: true, powerPreference: "low-power" });
  if (!gl) return null;
  const sh = (type, src) => { const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); return s; };
  const prog = (vs, fs) => { const p = gl.createProgram(); gl.attachShader(p, sh(gl.VERTEX_SHADER, vs)); gl.attachShader(p, sh(gl.FRAGMENT_SHADER, fs)); gl.linkProgram(p); return gl.getProgramParameter(p, gl.LINK_STATUS) ? p : null; };
  const pq = prog(VS_Q, FS_Q), pp = prog(VS_P, FS_P);
  if (!pq || !pp) return null;
  const qb = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, qb); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
  const N = mobile ? 140 : 360, arr = new Float32Array(N * 3);
  for (let i = 0; i < N; i++) { arr[i * 3] = Math.random() * 2.2 - 1.1; arr[i * 3 + 1] = Math.random() * 2.2 - 1.1; arr[i * 3 + 2] = Math.random(); }
  const pb = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, pb); gl.bufferData(gl.ARRAY_BUFFER, arr, gl.STATIC_DRAW);
  const U = (p, n) => gl.getUniformLocation(p, n);
  const uq = { r: U(pq, "r"), t: U(pq, "t"), m: U(pq, "m"), s: U(pq, "s") }, up = { t: U(pp, "t"), m: U(pp, "m"), ar: U(pp, "ar"), d: U(pp, "d"), s: U(pp, "s") };
  const aq = gl.getAttribLocation(pq, "p"), ap = gl.getAttribLocation(pp, "a");
  // render the silk at reduced resolution (it is soft by nature) and particles at capped DPR
  const dpr = Math.min(window.devicePixelRatio || 1, mobile ? 1.25 : 1.5);
  let W = 0, H = 0;
  function resize() { const b = canvas.getBoundingClientRect(); W = Math.max(1, Math.round(b.width * dpr * .75)); H = Math.max(1, Math.round(b.height * dpr * .75)); canvas.width = W; canvas.height = H; gl.viewport(0, 0, W, H); }
  resize();
  const ro = "ResizeObserver" in window ? new ResizeObserver(resize) : null; ro ? ro.observe(canvas) : window.addEventListener("resize", resize);
  const mouse = [0, 0], target = [0, 0];
  const onMove = (e) => { target[0] = (e.clientX / innerWidth) * 2 - 1; target[1] = -((e.clientY / innerHeight) * 2 - 1); };
  window.addEventListener("pointermove", onMove, { passive: true });
  let visible = true, raf = 0, t0 = performance.now(), scroll = 0;
  const io = new IntersectionObserver(([e]) => { visible = e.isIntersecting; loop(); }, { threshold: 0 }); io.observe(canvas);
  document.addEventListener("visibilitychange", loop);
  function frame(now) {
    raf = 0;
    if (!visible || document.hidden) return;
    const t = (now - t0) / 1000;
    mouse[0] += (target[0] - mouse[0]) * .04; mouse[1] += (target[1] - mouse[1]) * .04;
    scroll += ((window.scrollY / innerHeight) - scroll) * .1;
    gl.disable(gl.BLEND);
    gl.useProgram(pq); gl.bindBuffer(gl.ARRAY_BUFFER, qb); gl.enableVertexAttribArray(aq); gl.vertexAttribPointer(aq, 2, gl.FLOAT, false, 0, 0);
    gl.uniform2f(uq.r, W, H); gl.uniform1f(uq.t, t); gl.uniform2f(uq.m, mouse[0], mouse[1]); gl.uniform1f(uq.s, scroll);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    gl.disableVertexAttribArray(aq);
    gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    gl.useProgram(pp); gl.bindBuffer(gl.ARRAY_BUFFER, pb); gl.enableVertexAttribArray(ap); gl.vertexAttribPointer(ap, 3, gl.FLOAT, false, 0, 0);
    gl.uniform1f(up.t, t); gl.uniform2f(up.m, mouse[0], mouse[1]); gl.uniform1f(up.ar, W / H); gl.uniform1f(up.d, dpr * .75); gl.uniform1f(up.s, scroll);
    gl.drawArrays(gl.POINTS, 0, N);
    gl.disableVertexAttribArray(ap);
    loop();
  }
  function loop() { if (!raf && visible && !document.hidden) raf = requestAnimationFrame(frame); }
  loop();
  canvas.classList.add("on");
  return () => { cancelAnimationFrame(raf); io.disconnect(); ro && ro.disconnect(); window.removeEventListener("pointermove", onMove); };
}
