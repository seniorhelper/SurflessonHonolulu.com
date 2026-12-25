/* Hero. The paddle and the pop-up are a short pre-rendered clip. The ride after it is drawn live from two
   renders of the same moment: the sea and shore, and the board on its own. The sea is moved toward you as a
   flat plane in perspective, so it never loops, and leaning the board rolls the horizon and turns the glide. */
(function () {
  "use strict";
  var hero = document.querySelector(".hero"), scene = hero && hero.querySelector(".scene"); if (!scene) { return; }
  var ui = hero.querySelector(".lean"), track = hero.querySelector(".track"), knob = hero.querySelector(".knob"), again = hero.querySelector(".again");
  if (matchMedia("(prefers-reduced-motion: reduce)").matches || (navigator.connection && navigator.connection.saveData)) { return; }
  var A = 4 / 3, FX = 0.60, HZ = 0.56, FL = 0.60, H0 = 1.55;
  var cv = document.createElement("canvas"); cv.setAttribute("aria-hidden", "true");
  var gl = cv.getContext("webgl", { alpha: false, antialias: false, powerPreference: "low-power" }); if (!gl) { return; }
  var VS = "attribute vec2 p;varying vec2 v;void main(){v=p*.5+.5;v.y=1.-v.y;gl_Position=vec4(p,0.,1.);}";
  var FS = [
    "precision highp float;varying vec2 v;uniform sampler2D sea,brd,vid;uniform vec2 crop;uniform float cx,T,L,R,mixv,zoom,turn,vy;",
    "const float A=1.33333333,FX=.60,HZ=.56,FL=.60,H0=1.55;",
    "vec3 at(vec2 q){return texture2D(sea,vec2(clamp(q.x,.001,.999),clamp(q.y,.001,.999))).rgb;}",
    /* one phase of the glide: look up where this patch of water was dt seconds ago */
    "vec3 flow(vec2 q,float d,float x,float dt,float near){float k=mix(1.,.16,near);float D=d+3.6*dt*k;float X=x+turn*1.5*dt*k*(1.-near);return at(vec2(FX+X*FL/(D*A),HZ+H0*FL/D));}",
    "void main(){",
    " vec2 s=(v-.5)*crop;s.x+=cx;s.y+=vy;",
    " vec2 c=vec2(FX,HZ+.10);vec2 r=(s-c)*vec2(A,1.);",
    " vec2 q=r;float cs=cos(R),sn=sin(R);q=vec2(cs*q.x-sn*q.y,sn*q.x+cs*q.y)/zoom;q=q/vec2(A,1.)+c;",
    " vec3 col;",
    " if(mixv>.001){col=texture2D(vid,vec2(clamp(q.x,.001,.999),clamp(q.y,.001,.999))).rgb;}else{col=vec3(0.);}",
    " if(mixv<.999){",
    "  q.x+=turn*.012;vec3 w;float g=q.y-HZ;",
    "  if(g<.012){w=at(q);}else{",
    "   float d=H0*FL/g;float x=(q.x-FX)*A*d/FL;",
    /* slow swell moving under everything */
    "   float sw=sin(d*.9+T*2.1+x*.25)*.5+sin(d*.43-x*.6+T*1.3)*.5;g+=sw*.0075*smoothstep(.012,.2,g);g=max(g,.012);d=H0*FL/g;x=(q.x-FX)*A*d/FL;",
    "   float near=exp(-x*x*2.6)*smoothstep(5.,2.2,d);",
    "   float P=.62,a=fract(T/P),b=fract(T/P+.5),o=.5*smoothstep(2.,7.,d);",
    "   vec3 A1=flow(q,d,x,(a-o)*P,near),B1=flow(q,d,x,(b-o)*P,near);float wa=1.-abs(a*2.-1.);",
    "   w=mix(B1,A1,wa);float wd=wa*wa+(1.-wa)*(1.-wa);vec3 st=at(q);w=st+(w-st)*mix(1.,1./sqrt(wd),.7);",
    "   w=mix(st,w,smoothstep(.012,.05,g));",
    "  }",
    "  float rb=-L*.055;vec2 b=(s-vec2(FX+L*.016,1.02))*vec2(A,1.);b.y-=sin(T*2.1)*.004+sin(T*3.7)*.002;",
    "  float c2=cos(rb),s2=sin(rb);b=vec2(c2*b.x-s2*b.y,s2*b.x+c2*b.y);b=b/vec2(A,1.)+vec2(FX,1.02);",
    /* the board render fills the lower middle of the frame */
    "  vec2 bu=(b-vec2(.35,.5))/vec2(.5,.5);vec4 bd=vec4(0.);if(bu.x>0.&&bu.x<1.&&bu.y>0.&&bu.y<1.){bd=texture2D(brd,bu);}",
    "  w=w*(1.-bd.a)+bd.rgb;col=mix(w,col,mixv);",
    " }",
    " gl_FragColor=vec4(col,1.);}"].join("\n");
  function sh(t, s) { var o = gl.createShader(t); gl.shaderSource(o, s); gl.compileShader(o); if (!gl.getShaderParameter(o, gl.COMPILE_STATUS)) { throw new Error(gl.getShaderInfoLog(o)); } return o; }
  var pr, U = {};
  try {
    pr = gl.createProgram(); gl.attachShader(pr, sh(gl.VERTEX_SHADER, VS)); gl.attachShader(pr, sh(gl.FRAGMENT_SHADER, FS)); gl.linkProgram(pr); gl.useProgram(pr);
  } catch (e) { return; }
  var bf = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, bf); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.bindAttribLocation(pr, 0, "p"); gl.vertexAttribPointer(gl.getAttribLocation(pr, "p"), 2, gl.FLOAT, false, 0, 0);
  ["sea", "brd", "vid", "crop", "T", "L", "R", "mixv", "zoom", "turn", "vy", "cx"].forEach(function (k) { U[k] = gl.getUniformLocation(pr, k); });
  var tex = [0, 1, 2].map(function (i) { var t = gl.createTexture(); gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(gl.TEXTURE_2D, t); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR); return t; });
  gl.uniform1i(U.sea, 0); gl.uniform1i(U.brd, 1); gl.uniform1i(U.vid, 2);
  function up(i, src, pm) { gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(gl.TEXTURE_2D, tex[i]); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, !!pm); gl.texImage2D(gl.TEXTURE_2D, 0, pm ? gl.RGBA : gl.RGB, pm ? gl.RGBA : gl.RGB, gl.UNSIGNED_BYTE, src); }

  var W = 1, H = 1, crop = [1, 1], vy = 0.5, cx = 0.5, seen = true, raf = 0, last = 0, T = 0, mode = "wait", tm = 0, mixv = 1, ready = 0, dead = false;
  var lean = 0, want = 0, turn = 0, hold = null, touched = 0, vid = document.createElement("video");
  function size() {
    W = scene.clientWidth; H = scene.clientHeight; var d = Math.min(1.75, window.devicePixelRatio || 1), v = W / H; if (W * d > 1700) { d = 1700 / W; }
    cv.width = Math.round(W * d); cv.height = Math.round(H * d); gl.viewport(0, 0, cv.width, cv.height);
    crop = v > A ? [1, A / v] : [v / A, 1]; vy = 0.5;
    /* same framing as the still picture in the CSS */
    cx = W <= 700 ? Math.max(crop[0] / 2, Math.min(1 - crop[0] / 2, FX)) : 0.6 * (1 - crop[0]) + crop[0] / 2;
  }
  function draw() {
    var m = Math.min(0.105, 0.035 + 0.07 * W / H), R = lean * m, hw = crop[0] * A / 2, off = Math.abs(FX - 0.5) * A;
    /* zoom in just enough that no corner of the picture shows while it rolls */
    var a = Math.abs(R), z = crop[1] > 0.98 ? 1 + a * hw * 2.1 : Math.max(1, 1 + a * 0.62);
    gl.uniform2f(U.crop, crop[0], crop[1]); gl.uniform1f(U.vy, vy); gl.uniform1f(U.cx, cx); gl.uniform1f(U.T, T); gl.uniform1f(U.L, lean); gl.uniform1f(U.R, R); gl.uniform1f(U.mixv, mixv); gl.uniform1f(U.zoom, z); gl.uniform1f(U.turn, turn);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  }
  function setKnob() { var t = (track.clientWidth - knob.offsetWidth - 8) / 2; knob.style.transform = "translateX(" + (want * t).toFixed(1) + "px)"; knob.setAttribute("aria-valuenow", String(Math.round(want * 100))); knob.setAttribute("aria-valuetext", Math.abs(want) < 0.08 ? "Level" : (want < 0 ? "Leaning left" : "Leaning right")); }
  function frame(t) {
    raf = 0; if (dead || !seen || document.hidden) { if (!vid.paused) { vid.pause(); } return; }
    var dt = Math.max(0, Math.min(0.05, (t - last) / 1000)); last = t; T += dt;
    if (mode === "clip") {
      if (vid.paused && !vid.ended) { vid.play().catch(function () {}); }
      if (vid.readyState >= 2) { up(2, vid); cv.classList.add("on"); }
      if (vid.ended || vid.duration - vid.currentTime < 0.05) { mode = "ride"; tm = 0; ui.classList.add("on"); }
    } else if (mode === "ride") {
      tm += dt; mixv = Math.max(0, 1 - tm / 0.45);
      /* until someone takes over, the surfer trims gently side to side */
      if (!touched) { want = Math.sin(Math.max(0, tm - 0.6) * 0.75) * 0.55 * Math.min(1, tm / 2.5); setKnob(); }
      else if (!hold && touched < 2) { want *= Math.exp(-dt * 1.1); setKnob(); }
    }
    lean += (want - lean) * (1 - Math.exp(-dt * 5)); turn += (lean - turn) * (1 - Math.exp(-dt * 2.4));
    if (mode !== "wait" && ready >= 3) { draw(); }
    raf = requestAnimationFrame(frame);
  }
  function go() { if (!raf && !dead) { last = performance.now(); raf = requestAnimationFrame(frame); } }
  function clamp(x) { return Math.max(-1, Math.min(1, x)); }
  function start() {
    if (++ready !== 3) { return; }
    up(2, vid.readyState >= 2 ? vid : seaImg); scene.appendChild(cv); size(); setKnob(); mode = "clip"; go();
  }
  var seaImg = new Image(), brdImg = new Image(), n = 0;
  function load() {
    seaImg.onload = function () { up(0, seaImg); start(); }; brdImg.onload = function () { up(1, brdImg, true); start(); };
    seaImg.src = "/img/ride-sea.webp"; brdImg.src = "/img/ride-board.webp";
    vid.muted = true; vid.playsInline = true; vid.setAttribute("playsinline", ""); vid.setAttribute("muted", ""); vid.preload = "auto"; vid.disablePictureInPicture = true;
    var once = function () { if (n) { return; } n = 1; start(); }; vid.addEventListener("loadeddata", once);
    /* If the browser will not play the clip, go straight to the ride. */
    vid.addEventListener("error", function () { if (n) { return; } n = 1; mode = "ride"; if (++ready >= 3) { up(2, seaImg); scene.appendChild(cv); size(); cv.classList.add("on"); mixv = 0; tm = 1; ui.classList.add("on"); go(); } });
    vid.src = "/img/first-wave.mp4"; vid.load();
  }
  hero.addEventListener("pointerdown", function (e) {
    if (mode !== "ride" || e.target.closest("a, .again") || e.button) { return; }
    touched = 1; hold = { x: e.clientX, w: want, id: e.pointerId, k: e.target.closest(".track") ? 110 : Math.min(320, W * 0.32) }; hero.classList.add("held");
    if (e.pointerType === "mouse" || e.target.closest(".track")) { try { hero.setPointerCapture(e.pointerId); } catch (z) { /* fine */ } }
  });
  hero.addEventListener("pointermove", function (e) { if (hold && e.pointerId === hold.id) { want = clamp(hold.w + (e.clientX - hold.x) / hold.k); setKnob(); } });
  ["pointerup", "pointercancel"].forEach(function (k) { window.addEventListener(k, function () { hold = null; hero.classList.remove("held"); }); });
  knob.addEventListener("keydown", function (e) {
    var d = { ArrowLeft: -0.2, ArrowDown: -0.2, ArrowRight: 0.2, ArrowUp: 0.2 }[e.key]; if (!d && e.key !== "Home") { return; }
    e.preventDefault(); touched = 2; want = e.key === "Home" ? 0 : clamp(want + d); setKnob();
  });
  again.addEventListener("click", function () { mode = "clip"; mixv = 1; want = 0; touched = 0; setKnob(); ui.classList.remove("on"); vid.currentTime = 0; vid.play().catch(function () {}); go(); });
  window.addEventListener("resize", function () { if (ready >= 3) { size(); setKnob(); } });
  document.addEventListener("visibilitychange", function () { if (!document.hidden) { go(); } });
  cv.addEventListener("webglcontextlost", function (e) { e.preventDefault(); dead = true; cv.remove(); ui.classList.remove("on"); });
  if ("IntersectionObserver" in window) { new IntersectionObserver(function (es) { seen = es[es.length - 1].isIntersecting; if (seen) { go(); } }, { threshold: 0.02 }).observe(hero); }
  if (document.readyState === "complete") { setTimeout(load, 60); } else { window.addEventListener("load", function () { setTimeout(load, 60); }); }
})();
