import"./chunk-QH5LKW32.js";var C="attribute vec2 p;void main(){gl_Position=vec4(p,0.,1.);}",N=`precision mediump float;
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
}`,U=`attribute vec3 a;uniform float t;uniform vec2 m;uniform float ar;uniform float d;uniform float s;varying float al;
void main(){
  float z=a.z;float sp=.012+.02*(1.-z);
  vec2 pos=vec2(a.x+sin(t*.18+a.y*6.)*.03,mod(a.y+t*sp+s*.25*(1.2-z)+1.,2.2)-1.1);
  pos+=m*(.035*(1.2-z));
  pos.x/=ar>1.?1.:1.;
  gl_Position=vec4(pos,0.,1.);
  gl_PointSize=(1.4+6.*(1.-z)*(1.-z))*d;
  al=(.25+.6*(1.-z))*(.6+.4*sin(t*.9+a.x*40.));
}`,I=`precision mediump float;varying float al;
void main(){vec2 c=gl_PointCoord-.5;float r=length(c);float a=smoothstep(.5,.05,r)*al;gl_FragColor=vec4(vec3(.72,.57,.31)*a,a);}`;function D(c,{mobile:y=!1}={}){let e=c.getContext("webgl",{antialias:!1,alpha:!1,premultipliedAlpha:!0,powerPreference:"low-power"});if(!e)return null;let E=(t,a)=>{let o=e.createShader(t);return e.shaderSource(o,a),e.compileShader(o),o},S=(t,a)=>{let o=e.createProgram();return e.attachShader(o,E(e.VERTEX_SHADER,t)),e.attachShader(o,E(e.FRAGMENT_SHADER,a)),e.linkProgram(o),e.getProgramParameter(o,e.LINK_STATUS)?o:null},f=S(C,N),i=S(U,I);if(!f||!i)return null;let P=e.createBuffer();e.bindBuffer(e.ARRAY_BUFFER,P),e.bufferData(e.ARRAY_BUFFER,new Float32Array([-1,-1,1,-1,-1,1,1,1]),e.STATIC_DRAW);let b=y?140:360,d=new Float32Array(b*3);for(let t=0;t<b;t++)d[t*3]=Math.random()*2.2-1.1,d[t*3+1]=Math.random()*2.2-1.1,d[t*3+2]=Math.random();let B=e.createBuffer();e.bindBuffer(e.ARRAY_BUFFER,B),e.bufferData(e.ARRAY_BUFFER,d,e.STATIC_DRAW);let r=(t,a)=>e.getUniformLocation(t,a),v={r:r(f,"r"),t:r(f,"t"),m:r(f,"m"),s:r(f,"s")},s={t:r(i,"t"),m:r(i,"m"),ar:r(i,"ar"),d:r(i,"d"),s:r(i,"s")},R=e.getAttribLocation(f,"p"),w=e.getAttribLocation(i,"a"),x=Math.min(window.devicePixelRatio||1,y?1.25:1.5),l=0,m=0;function _(){let t=c.getBoundingClientRect();l=Math.max(1,Math.round(t.width*x*.75)),m=Math.max(1,Math.round(t.height*x*.75)),c.width=l,c.height=m,e.viewport(0,0,l,m)}_();let u="ResizeObserver"in window?new ResizeObserver(_):null;u?u.observe(c):window.addEventListener("resize",_);let n=[0,0],p=[0,0],L=t=>{p[0]=t.clientX/innerWidth*2-1,p[1]=-(t.clientY/innerHeight*2-1)};window.addEventListener("pointermove",L,{passive:!0});let F=!0,h=0,T=performance.now(),g=0,z=new IntersectionObserver(([t])=>{F=t.isIntersecting,A()},{threshold:0});z.observe(c),document.addEventListener("visibilitychange",A);function M(t){if(h=0,!F||document.hidden)return;let a=(t-T)/1e3;n[0]+=(p[0]-n[0])*.04,n[1]+=(p[1]-n[1])*.04,g+=(window.scrollY/innerHeight-g)*.1,e.disable(e.BLEND),e.useProgram(f),e.bindBuffer(e.ARRAY_BUFFER,P),e.enableVertexAttribArray(R),e.vertexAttribPointer(R,2,e.FLOAT,!1,0,0),e.uniform2f(v.r,l,m),e.uniform1f(v.t,a),e.uniform2f(v.m,n[0],n[1]),e.uniform1f(v.s,g),e.drawArrays(e.TRIANGLE_STRIP,0,4),e.disableVertexAttribArray(R),e.enable(e.BLEND),e.blendFunc(e.ONE,e.ONE_MINUS_SRC_ALPHA),e.useProgram(i),e.bindBuffer(e.ARRAY_BUFFER,B),e.enableVertexAttribArray(w),e.vertexAttribPointer(w,3,e.FLOAT,!1,0,0),e.uniform1f(s.t,a),e.uniform2f(s.m,n[0],n[1]),e.uniform1f(s.ar,l/m),e.uniform1f(s.d,x*.75),e.uniform1f(s.s,g),e.drawArrays(e.POINTS,0,b),e.disableVertexAttribArray(w),A()}function A(){!h&&F&&!document.hidden&&(h=requestAnimationFrame(M))}return A(),c.classList.add("on"),()=>{cancelAnimationFrame(h),z.disconnect(),u&&u.disconnect(),window.removeEventListener("pointermove",L)}}export{D as startHero};
