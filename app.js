(() => {
  'use strict';
  const $ = (s, r = document) => r.querySelector(s);
  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
  const lerp = (a, b, t) => a + (b - a) * t;
  const smooth = (a, b, v) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };
  const now = () => performance.now() / 1000;
  const C = window.CONTENT, reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;

  // ───────── 장면 표: 진행도 하나가 그림·입자·글·소리를 모두 몬다 ─────────
  const SCENES = [
    { id: 'noise', len: 3.2, name: '01 소음' },
    { id: 'hero', len: 1.9, name: '02 정적' },
    { id: 'dive', len: 1.7, name: '03 안으로' },
    { id: 'immersive', len: 2.8, name: '04 공간' },
    { id: 'modes', len: 3.2, name: '05 모드' },
    { id: 'inside', len: 2.6, name: '06 내부' },
    { id: 'specs', len: 2.4, name: '07 숫자' },
    { id: 'colors', len: 3.4, name: '08 색' },
    { id: 'drop', len: 3.4, name: '09 순간' },
    { id: 'end', len: 1.6, name: '10 끝' },
  ];
  let acc = 0; SCENES.forEach((s) => { s.from = acc; acc += s.len; });
  const TOTAL = acc;
  const where = (p) => { const x = clamp(p) * TOTAL; for (let i = SCENES.length - 1; i >= 0; i--) if (x >= SCENES[i].from) return { s: SCENES[i], t: clamp((x - SCENES[i].from) / SCENES[i].len) }; };
  const pOf = (id, t) => { const s = SCENES.find((v) => v.id === id); return (s.from + s.len * t) / TOTAL; };

  // 그림 위 자리(그림 폭·높이에 대한 비율)
  const IW = 1672, IH = 941;
  const G = C.geo;
  const FILES = { hero: 'assets/hero.jpg', cup: 'assets/cup.jpg', side: 'assets/side.jpg', cut: 'assets/cut.jpg', city: 'assets/city.jpg', quiet: 'assets/quiet.jpg' };
  const FIRST = ['hero', 'cup'];
  const IMG = {};

  const stage = $('#stage'), ctx = stage.getContext('2d', { alpha: false });
  const glc = $('#gl');
  let W = 0, H = 0, dpr = 1, target = 0, cur = 0, dirty = true, ready = false, started = false;
  // 체험 구간(.trk)은 여러 토막이고, 그 사이사이에 읽는 면(.doc)이 끼어 있다. 진행도는 지금 화면에 걸린 토막에서 읽는다.
  const TRK = [...document.querySelectorAll('.trk')].map((el) => {
    const sc = el.dataset.scenes.split(',').map((id) => SCENES.find((v) => v.id === id)), len = sc.reduce((a, v) => a + v.len, 0);
    el.style.height = (len + 1) * 100 + 'vh';
    return { el, from: sc[0].from, len };
  });
  const DOCS = [...document.querySelectorAll('.doc')];

  function resize() {
    dpr = Math.min(devicePixelRatio || 1, 2);
    const w = innerWidth, h = innerHeight;
    if (w * dpr > 2200) dpr = 2200 / w;
    W = Math.round(w * dpr); H = Math.round(h * dpr);
    stage.width = W; stage.height = H; glc.width = W; glc.height = H;
    if (gl) gl.viewport(0, 0, W, H);
    dirty = true;
  }
  function fitMap(minW = 0.6, zoom = 1) {
    const S = Math.min(Math.max(W / IW, H / IH), W / (IW * minW)) * zoom;
    return { S, x: (f) => W / 2 + (f - 0.5) * IW * S, y: (f) => H / 2 + (f - 0.5) * IH * S, w: (f) => f * IW * S, h: (f) => f * IH * S };
  }
  const drawFull = (img, m) => { if (img) ctx.drawImage(img, m.x(0), m.y(0), m.w(1), m.h(1)); };
  // 화면 크기로 한 번 줄여 둔 사본(마우스를 따라 매 프레임 그려야 하는 장면용)
  const fitCache = {};
  function fitted(key, minW) {
    const k = key + W + 'x' + H; let c = fitCache[key];
    if ((!c || c.k !== k) && IMG[key]) {
      const m = fitMap(minW); c = document.createElement('canvas'); c.width = W; c.height = H; c.k = k;
      const g = c.getContext('2d'); g.fillStyle = '#0d0d0f'; g.fillRect(0, 0, W, H); g.imageSmoothingQuality = 'high'; g.globalCompositeOperation = 'lighten';
      g.drawImage(IMG[key], m.x(0), m.y(0), m.w(1), m.h(1)); fitCache[key] = c;
    }
    return c && c.k === k ? c : null;
  }

  // ───────── 포인터 ─────────
  const ptr = { x: 0.5, y: 0.5, sx: 0.5, sy: 0.5, mouse: false, down: false, trail: [] };
  addEventListener('pointermove', (e) => {
    ptr.x = e.clientX / innerWidth; ptr.y = e.clientY / innerHeight;
    if (e.pointerType === 'mouse' && !ptr.mouse) { ptr.mouse = true; document.documentElement.classList.add('has-mouse'); }
    if (e.pointerType !== 'mouse') ptr.touch = true;
    dirty = true; trailMove(e.clientX, e.clientY);
  }, { passive: true });
  addEventListener('pointerdown', () => { ptr.down = true; dirty = true; }, { passive: true });
  addEventListener('pointerup', () => { ptr.down = false; dirty = true; }, { passive: true });

  // ───────── 입자(WebGL): 소음 → 헤드폰, 터널, 소리의 고리 ─────────
  let gl = null, prog = null, U = {}, N = 0;
  const VS = `
  attribute vec2 aUV; attribute vec3 aCol; attribute vec4 aSeed;
  uniform float uTime, uForm, uTunnel, uRings, uAspect, uSize, uAlpha, uYaw, uPitch, uChaos, uFly, uBurst;
  uniform vec4 uRect; uniform vec2 uMouse;
  varying vec4 vCol;
  void main() {
    float t = uTime;
    // 소음: 화면 가득 제멋대로 떨리는 점들
    vec2 c = vec2((aSeed.x * 2. - 1.) * uAspect * 1.2, (aSeed.y * 2. - 1.) * 1.2);
    c += 0.2 * vec2(sin(t * (.5 + aSeed.z * 1.6) + aSeed.w * 40.), cos(t * (.4 + aSeed.w * 1.8) + aSeed.z * 40.));
    c += uChaos * (.012 + .05 * aSeed.w * aSeed.w) * vec2(sin(t * (20. + 40. * aSeed.z) + aSeed.x * 90.), cos(t * (17. + 44. * aSeed.w) + aSeed.y * 90.));
    vec2 dm = c - uMouse; float md = length(dm);
    c += normalize(dm + 1e-4) * .16 * exp(-md * md * 9.) * uChaos;
    // 헤드폰 자리
    vec2 f = vec2((uRect.x + aUV.x * uRect.z) * uAspect, uRect.y - aUV.y * uRect.w);
    float k = smoothstep(aSeed.z * .55, aSeed.z * .55 + .45, uForm);
    vec2 p = mix(c, f, k);
    float sw = sin(k * 3.14159);
    float ang = aSeed.w * 6.283 + t * .8 + k * 4.;
    p += sw * (.1 + .5 * aSeed.x) * vec2(cos(ang), sin(ang)) * .45;
    p += normalize(f + 1e-4) * uBurst * (.3 + aSeed.w * 1.4);
    float size = mix(1.6 + aSeed.w * aSeed.w * aSeed.w * 9., .9 + aSeed.x * .9, k);
    vec3 noisy = mix(vec3(1., .28, .22), vec3(.25, .85, 1.), step(.5, fract(aSeed.w * 7.))) * (.5 + .7 * aSeed.z);
    noisy = mix(noisy, vec3(1.), step(.86, aSeed.x) * .8);
    vec3 col = mix(noisy, aCol * 1.5 + .05, k);
    float alpha = mix(.5 + .5 * step(.5, fract(t * (3. + 9. * aSeed.z) + aSeed.x * 7.)) * uChaos, .85, k);
    // 터널: 벽을 이루는 점들이 이쪽으로 날아온다
    float th = aSeed.x * 6.283 + floor(aSeed.y * 28.) * .37;
    float zz = fract(aSeed.y + floor(aSeed.w * 3.) * .011 - uFly);
    float d = mix(.05, 2.4, zz);
    float rr = .62 + .1 * sin(th * 3. + zz * 9.) * step(.7, aSeed.z);
    vec2 tp = vec2(cos(th), sin(th)) * rr / d * .55 + uMouse * (.28 / d - .12);
    float ts = (1.3 + aSeed.w * 2.4) / d * .6;
    float ta = smoothstep(2.4, 1.2, d) * smoothstep(.05, .22, d);
    vec3 tc = mix(vec3(.55, .72, 1.), vec3(1., .86, .7), aSeed.z) * (.6 + .6 * aSeed.w);
    p = mix(p, tp, uTunnel); size = mix(size, ts, uTunnel); alpha = mix(alpha, ta, uTunnel); col = mix(col, tc, uTunnel);
    // 소리의 고리: 한 점에서 바닥으로 퍼지는 물결. 머리를 돌리면 세상이 반대로 돈다.
    vec3 src = vec3(0., .05, -1.9);
    vec3 wp;
    float orb = step(aSeed.z, .16);
    float rad = fract(aSeed.y - t * .07) * 3.4;
    float a2 = aSeed.x * 6.283;
    vec3 ring = src + vec3(cos(a2) * rad, -.62 + .05 * sin(rad * 7. - t * 2.6), sin(a2) * rad);
    float ph = acos(aSeed.y * 2. - 1.);
    float pr = .2 + .035 * sin(t * 3.3 + aSeed.w * 30.) + .05 * aSeed.w;
    vec3 ball = src + pr * vec3(sin(ph) * cos(a2 + t * .3), cos(ph), sin(ph) * sin(a2 + t * .3));
    wp = mix(ring, ball, orb);
    float cy = cos(-uYaw), sy = sin(-uYaw);
    wp = vec3(wp.x * cy - wp.z * sy, wp.y, wp.x * sy + wp.z * cy);
    float cp = cos(uPitch), sp = sin(uPitch);
    wp = vec3(wp.x, wp.y * cp - wp.z * sp, wp.y * sp + wp.z * cp);
    float depth = -wp.z;
    vec2 rp = wp.xy / max(depth, .05) * 1.25;
    float ra = step(.12, depth) * mix(smoothstep(3.4, .3, rad), 1., orb) * smoothstep(5., 1.5, depth);
    float rs = mix(1.9, 2.4, orb) / max(depth, .3) * 1.7;
    vec3 rc = mix(vec3(.6, .74, 1.), vec3(1., .9, .76), orb);
    p = mix(p, rp, uRings); size = mix(size, rs, uRings); alpha = mix(alpha, ra, uRings); col = mix(col, rc, uRings);
    gl_Position = vec4(p.x / uAspect, p.y, 0., 1.);
    gl_PointSize = max(1., size * uSize);
    vCol = vec4(col, alpha * uAlpha);
  }`;
  const FS = `precision mediump float; varying vec4 vCol;
  void main() { float d = length(gl_PointCoord - .5); float a = smoothstep(.5, .08, d); float o = a * vCol.a; gl_FragColor = vec4(min(vCol.rgb, 1.) * o, o); }`; // 색이 알파를 넘지 않게(넘으면 사파리에서는 아무것도 안 보인다)
  function initGL() {
    try { gl = glc.getContext('webgl', { alpha: true, premultipliedAlpha: true, antialias: false, powerPreference: 'high-performance' }); } catch (e) { gl = null; }
    if (!gl) return;
    const sh = (type, src) => { const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) console.error(gl.getShaderInfoLog(s)); return s; };
    prog = gl.createProgram(); gl.attachShader(prog, sh(gl.VERTEX_SHADER, VS)); gl.attachShader(prog, sh(gl.FRAGMENT_SHADER, FS)); gl.linkProgram(prog);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) { console.error(gl.getProgramInfoLog(prog)); gl = null; return; }
    gl.useProgram(prog);
    // points.js: 헤드폰 그림에서 미리 뽑아 둔 점(자리 u,v 16비트 + 색 8비트 ×3)
    const bin = atob(window.POINTS.data), all = window.POINTS.n;
    N = Math.min(all, innerWidth < 700 ? 14000 : all);
    const data = new Float32Array(N * 9);
    let seed = 7; const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
    for (let i = 0; i < N; i++) {
      const o = i * 7, q = i * 9;
      data[q] = (bin.charCodeAt(o) | (bin.charCodeAt(o + 1) << 8)) / 65535; data[q + 1] = (bin.charCodeAt(o + 2) | (bin.charCodeAt(o + 3) << 8)) / 65535;
      data[q + 2] = bin.charCodeAt(o + 4) / 255; data[q + 3] = bin.charCodeAt(o + 5) / 255; data[q + 4] = bin.charCodeAt(o + 6) / 255;
      data[q + 5] = rnd(); data[q + 6] = rnd(); data[q + 7] = rnd(); data[q + 8] = rnd();
    }
    const buf = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, buf); gl.bufferData(gl.ARRAY_BUFFER, data, gl.STATIC_DRAW);
    const at = (name, size, off) => { const l = gl.getAttribLocation(prog, name); gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l, size, gl.FLOAT, false, 36, off); };
    at('aUV', 2, 0); at('aCol', 3, 8); at('aSeed', 4, 20);
    ['uTime', 'uForm', 'uTunnel', 'uRings', 'uAspect', 'uSize', 'uAlpha', 'uYaw', 'uPitch', 'uChaos', 'uFly', 'uBurst', 'uRect', 'uMouse'].forEach((n) => { U[n] = gl.getUniformLocation(prog, n); });
    gl.disable(gl.DEPTH_TEST); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE); gl.clearColor(0, 0, 0, 0);
  }
  const P = { form: 0, tunnel: 0, rings: 0, alpha: 0, chaos: 1, fly: 0, burst: 0, yaw: 0, pitch: 0, rect: [0, 0, 1, 1] };
  let glShown = true;
  function drawGL(time) {
    if (!gl) return;
    const show = P.alpha > 0.003;
    if (show !== glShown) { glShown = show; glc.style.visibility = show ? 'visible' : 'hidden'; }
    if (!show) return;
    gl.clear(gl.COLOR_BUFFER_BIT);
    gl.uniform1f(U.uTime, time); gl.uniform1f(U.uForm, P.form); gl.uniform1f(U.uTunnel, P.tunnel); gl.uniform1f(U.uRings, P.rings);
    gl.uniform1f(U.uAspect, W / H); gl.uniform1f(U.uSize, dpr * Math.min(1.25, Math.max(0.7, H / (900 * dpr)))); gl.uniform1f(U.uAlpha, P.alpha);
    gl.uniform1f(U.uYaw, P.yaw); gl.uniform1f(U.uPitch, P.pitch); gl.uniform1f(U.uChaos, P.chaos); gl.uniform1f(U.uFly, P.fly); gl.uniform1f(U.uBurst, P.burst);
    gl.uniform4f(U.uRect, P.rect[0], P.rect[1], P.rect[2], P.rect[3]);
    gl.uniform2f(U.uMouse, (ptr.sx * 2 - 1) * (W / H), -(ptr.sy * 2 - 1));
    gl.drawArrays(gl.POINTS, 0, N);
  }
  // 그림 맵을 입자 좌표(클립 공간)로
  const rectOf = (m) => [m.x(0) / W * 2 - 1, 1 - m.y(0) / H * 2, m.w(1) / W * 2, m.h(1) / H * 2];

  // ───────── 장면 그리기 ─────────
  const heroMap = () => fitMap(0.5, innerWidth < 700 ? 1.0 : 0.82);
  function drawHeroImg(alpha, zoom = 1, par = 1) {
    if (alpha <= 0 || !IMG.hero) return;
    const m = heroMap(), ox = (ptr.sx - 0.5) * -14 * dpr * par, oy = (ptr.sy - 0.5) * -10 * dpr * par;
    ctx.save(); ctx.globalAlpha = alpha; ctx.globalCompositeOperation = 'lighten';
    const px = m.x(G.heroCup[0]), py = m.y(G.heroCup[1]);
    ctx.translate(px + ox, py + oy); ctx.scale(zoom, zoom); ctx.translate(-px, -py);
    drawFull(IMG.hero, m); ctx.restore();
  }
  function sNoise(t) {
    ctx.fillStyle = '#0d0d0f'; ctx.fillRect(0, 0, W, H);
    const form = smooth(0.3, 0.86, t), photo = smooth(0.84, 0.98, t);
    drawHeroImg(photo, 1, photo);
    Object.assign(P, { form, tunnel: 0, rings: 0, chaos: 1 - smooth(0.3, 0.7, t), alpha: 1 - photo * 0.92, burst: 0, rect: rectOf(heroMap()) });
    return { live: true, noise: 1, nc: smooth(0.32, 0.84, t), music: 0, spatial: 0, shake: (1 - form) };
  }
  function sHero(t) {
    ctx.fillStyle = '#0d0d0f'; ctx.fillRect(0, 0, W, H);
    // 헤드폰으로 다가가다가 이어컵 정면 그림으로 넘어간다
    const z = 1 + 0.9 * Math.pow(smooth(0.45, 1, t), 2), x = smooth(0.72, 0.98, t);
    drawHeroImg(1 - x, z);
    if (x > 0 && IMG.cup) { const m = fitMap(0.62, lerp(0.72, 1, x)); ctx.globalAlpha = x; ctx.globalCompositeOperation = 'lighten'; drawFull(IMG.cup, m); ctx.globalCompositeOperation = 'source-over'; ctx.globalAlpha = 1; }
    Object.assign(P, { form: 1, tunnel: 0, rings: 0, chaos: 0, alpha: 0.08 * (1 - smooth(0, 0.3, t)), burst: 0, rect: rectOf(heroMap()) });
    return { live: P.alpha > 0.003, noise: 1, nc: 1, music: 0.5 * smooth(0.05, 0.5, t), spatial: 0 };
  }
  function sDive(t) {
    ctx.fillStyle = '#08080a'; ctx.fillRect(0, 0, W, H);
    // 이어컵 한가운데로 빨려 들어가고, 그 안에서 터널이 열린다
    const z = Math.pow(22, smooth(0, 0.62, t)), fade = 1 - smooth(0.34, 0.6, t);
    if (fade > 0 && IMG.cup) {
      const m = fitMap(0.62), px = m.x(G.cupC[0]), py = m.y(G.cupC[1]);
      ctx.save(); ctx.globalAlpha = fade; ctx.globalCompositeOperation = 'lighten'; ctx.translate(W / 2 + (px - W / 2) / z, H / 2 + (py - H / 2) / z); ctx.scale(z, z); ctx.translate(-px, -py); drawFull(IMG.cup, m); ctx.restore();
    }
    const tun = smooth(0.26, 0.5, t), out = smooth(0.8, 1, t);
    Object.assign(P, { form: 1, tunnel: 1 - out, rings: out, chaos: 0, alpha: tun, burst: 0, fly: now() * 0.11 + t * 2.2 });
    headTrack(out);
    return { live: true, noise: 1, nc: 1, music: lerp(0.5, 0.62, t), spatial: smooth(0.55, 1, t), whoosh: t > 0.28 && t < 0.5 };
  }
  // 머리 돌리기: 마우스(없으면 천천히 저절로)로 방향을 잡는다
  const head = { yaw: 0, pitch: 0 };
  function headTrack(k) {
    const auto = Math.sin(now() * 0.45) * 0.9 * Math.min(1, W / H);
    const ty = (ptr.mouse || ptr.touch ? (ptr.x - 0.5) * 2.6 : auto) * k, tp = (ptr.mouse || ptr.touch ? (ptr.y - 0.5) * -0.5 : 0) * k;
    head.yaw += (ty - head.yaw) * 0.12; head.pitch += (tp - head.pitch) * 0.12;
    P.yaw = head.yaw; P.pitch = head.pitch;
  }
  function sImmersive(t) {
    ctx.fillStyle = '#08080a'; ctx.fillRect(0, 0, W, H);
    const out = smooth(0.88, 1, t);
    headTrack(1 - out);
    Object.assign(P, { form: 1, tunnel: 0, rings: 1, chaos: 0, alpha: 1 - out, burst: 0 });
    return { live: true, noise: 1, nc: 1 - out, music: lerp(0.62, 0.3, out), spatial: 1 - out, yaw: head.yaw, pitch: head.pitch, compass: 1 - out };
  }
  // 05 모드: 시끄러운 거리 위에 조용한 물방울. 스크롤 끝에서 물방울이 화면 전체로 번진다.
  const blob = { pts: [] };
  function sModes(t) {
    const a = smooth(0, 0.08, t), cover = Math.pow(smooth(0.56, 0.9, t), 1.6);
    const city = fitted('city', 0.3), quiet = fitted('quiet', 0.3), time = now();
    ctx.fillStyle = '#08080a'; ctx.fillRect(0, 0, W, H);
    if (city) { // 소음: 화면이 잘게 떨리고 색이 번진다
      const j = (1 - cover) * dpr * 3;
      const jx = Math.sin(time * 47) * j + Math.sin(time * 13.3) * j * 0.6, jy = Math.cos(time * 39) * j * 0.7;
      ctx.globalAlpha = a; ctx.drawImage(city, jx, jy);
      ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = a * 0.22 * (1 - cover);
      ctx.drawImage(city, jx + j * 3.2, jy - j); ctx.globalCompositeOperation = 'source-over'; ctx.globalAlpha = 1;
    }
    // 물방울 자리
    ptr.sx += (ptr.x - ptr.sx) * 0.35; ptr.sy += (ptr.y - ptr.sy) * 0.35;
    const hasPtr = ptr.mouse || ptr.touch;
    const cx = hasPtr ? ptr.sx * W : W * (0.5 + 0.2 * Math.sin(time * 0.5)), cy = hasPtr ? ptr.sy * H : H * (0.52 + 0.12 * Math.cos(time * 0.7));
    const base = Math.min(W, H) * (0.17 + (ptr.down ? 0.07 : 0)) * a, R = base + cover * Math.hypot(W, H);
    blob.pts.unshift({ x: cx, y: cy, at: time }); if (blob.pts.length > 26) blob.pts.pop();
    if (quiet && R > 1) {
      ctx.save(); ctx.beginPath();
      const wob = (ang, k) => 1 + 0.045 * Math.sin(ang * 3 + time * 2.1 + k) + 0.03 * Math.sin(ang * 5 - time * 2.7 + k * 2);
      const loop = (x, y, r, k) => { for (let i = 0; i <= 40; i++) { const ang = i / 40 * Math.PI * 2, rr = r * wob(ang, k); const X = x + Math.cos(ang) * rr, Y = y + Math.sin(ang) * rr; if (i) ctx.lineTo(X, Y); else ctx.moveTo(X, Y); } ctx.closePath(); };
      loop(cx, cy, R, 0);
      // 지나온 자리에 남는 작은 방울들(끈적하게 따라온다)
      for (let i = 3; i < blob.pts.length; i += 3) { const p = blob.pts[i], age = time - p.at; const r = base * (0.86 - i / blob.pts.length * 0.8) * clamp(1 - age * 1.1); if (r > 2) loop(p.x, p.y, r, i); }
      ctx.clip(); ctx.drawImage(quiet, 0, 0); ctx.restore();
      if (cover < 1) { ctx.save(); ctx.globalAlpha = 0.5 * (1 - cover) * a; ctx.lineWidth = dpr * 1.1; ctx.strokeStyle = '#eef3ff'; ctx.beginPath(); loop(cx, cy, R, 0); ctx.stroke(); ctx.restore(); }
    }
    P.alpha = 0;
    return { live: true, noise: a, nc: Math.max(cover, ptr.down ? 0.75 : 0), music: 0.22 * a, spatial: 0, cover };
  }
  // 06 내부: 마우스를 댄 곳만 속이 비친다
  function sInside(t) {
    ctx.fillStyle = '#0d0d0f'; ctx.fillRect(0, 0, W, H);
    const appear = smooth(0, 0.1, t) * (1 - smooth(0.94, 1, t)), reveal = smooth(0.62, 0.8, t);
    const side = fitted('side', 0.5), cut = fitted('cut', 0.5), m = fitMap(0.5);
    if (side) { ctx.globalAlpha = appear; ctx.drawImage(side, 0, 0); }
    if (cut) {
      if (reveal > 0) { ctx.globalAlpha = appear * reveal; ctx.drawImage(cut, 0, 0); }
      if (reveal < 1) { // 세로 스캔 선: 선이 지나간 쪽만 속이 보인다
        const hasPtr = ptr.mouse || ptr.touch, time = now();
        const x = hasPtr ? ptr.sx * W : m.x(0.5 + 0.13 * Math.sin(time * 0.7)), k = appear * (1 - reveal);
        ctx.save(); ctx.globalAlpha = k; ctx.beginPath(); ctx.rect(0, 0, x, H); ctx.clip(); ctx.drawImage(cut, 0, 0); ctx.restore();
        const g = ctx.createLinearGradient(x - 90 * dpr, 0, x, 0); g.addColorStop(0, 'rgba(150,190,255,0)'); g.addColorStop(1, 'rgba(150,190,255,.22)');
        ctx.globalAlpha = k; ctx.fillStyle = g; ctx.fillRect(x - 90 * dpr, 0, 90 * dpr, H);
        ctx.fillStyle = '#dfe9ff'; ctx.fillRect(x - dpr * 0.75, 0, dpr * 1.5, H);
        ctx.font = `${Math.round(10 * dpr)}px "JetBrains Mono", monospace`; ctx.textAlign = 'left'; ctx.globalAlpha = k * 0.8;
        ctx.fillText('SCAN ' + String(Math.round(clamp(x / W) * 100)).padStart(3, '0'), x + 10 * dpr, H * 0.2);
      }
    }
    ctx.globalAlpha = 1; P.alpha = 0;
    return { live: reveal < 1, noise: 1, nc: 1, music: 0.4, spatial: 0 };
  }
  function sSpecs(t) {
    ctx.fillStyle = '#0d0d0f'; ctx.fillRect(0, 0, W, H);
    if (IMG.cup) { const m = fitMap(0.62, 1.15 + t * 0.12); ctx.globalAlpha = 0.22 * smooth(0, 0.15, t) * (1 - smooth(0.9, 1, t)); ctx.globalCompositeOperation = 'lighten'; drawFull(IMG.cup, m); ctx.globalCompositeOperation = 'source-over'; ctx.globalAlpha = 1; }
    P.alpha = 0;
    return { live: true, noise: 1, nc: 1, music: 0.4, spatial: 0 };
  }
  function sPlain(bg) { return () => { ctx.fillStyle = bg; ctx.fillRect(0, 0, W, H); P.alpha = 0; return { noise: 1, nc: 1, music: 0.4, spatial: 0 }; }; }
  function sEnd(t) {
    ctx.fillStyle = '#0d0d0f'; ctx.fillRect(0, 0, W, H);
    drawHeroImg(smooth(0, 0.35, t) * 0.9, 1 + 0.04 * t);
    Object.assign(P, { form: 1, tunnel: 0, rings: 0, chaos: 0, alpha: 0, burst: 0 });
    return { noise: 1, nc: 1, music: 0.34, spatial: 0 };
  }
  const DRAW = { noise: sNoise, hero: sHero, dive: sDive, immersive: sImmersive, modes: sModes, inside: sInside, specs: sSpecs, colors: sPlain('#0d0d0f'), drop: (t) => { ctx.fillStyle = '#0d0d0f'; ctx.fillRect(0, 0, W, H); P.alpha = 0; return { live: true, noise: 1, nc: 1, music: 0.42, spatial: 0 }; }, end: sEnd };

  // ───────── 글 ─────────
  const copyEl = $('#copy');
  const lines = C.lines.map((l) => {
    const el = document.createElement('section'); el.className = 'line'; el.dataset.pos = l.pos || 'low';
    el.innerHTML = l.html; copyEl.appendChild(el);
    el.querySelectorAll('h1,h2').forEach((h) => { // 제목은 글자 단위로 또렷해진다
      const txt = h.textContent; h.textContent = ''; let i = 0;
      txt.split(' ').forEach((word, wi, arr) => {
        const w = document.createElement('span'); w.className = 'w';
        [...word].forEach((ch) => { const s = document.createElement('span'); s.className = 'ch'; s.textContent = ch; s.style.setProperty('--d', (i++ * 0.028 + Math.random() * 0.05).toFixed(3) + 's'); w.appendChild(s); });
        h.appendChild(w); if (wi < arr.length - 1) h.appendChild(document.createTextNode(' '));
      });
    });
    return { ...l, el, on: false };
  });

  // 숫자: 뒤섞인 글자가 하나씩 제자리를 찾는다
  const specsEl = $('#specs'), GLYPH = '0123456789#%&/<>+=';
  const specs = C.specs.map((s) => {
    const el = document.createElement('div'); el.className = 'spec';
    el.innerHTML = `<b></b><span>${s.label}</span>`; specsEl.appendChild(el);
    return { ...s, el, b: el.firstChild, last: '' };
  });
  function drawSpecs(t, on) {
    specsEl.classList.toggle('on', on && t > 0.04 && t < 0.93);
    if (!on) return;
    specs.forEach((s, i) => {
      const k = clamp((t - 0.07 - i * 0.045) / 0.2); let out = '';
      const solved = Math.floor(k * (s.value.length + 1));
      for (let j = 0; j < s.value.length; j++) { const ch = s.value[j]; out += j < solved || ch === ' ' ? ch : GLYPH[(Math.random() * GLYPH.length) | 0]; }
      if (out !== s.last) { s.b.textContent = out; s.last = out; if (k > 0 && k < 1 && Math.random() < 0.08) Sound.tick(1500 + Math.random() * 900, 0.012); }
      s.el.style.opacity = smooth(0, 0.15, k + 0.001).toFixed(2);
    });
  }

  // 08 색: 가로로 흐른다
  const colorsEl = $('#colors'), cTrack = $('#cTrack');
  C.colors.forEach((c, i) => {
    const f = document.createElement('figure'); f.className = 'c-card';
    f.innerHTML = `<div class="c-img" style="background:rgb(${c.bg.join(',')})"><img data-src="assets/${c.file}" alt=""></div><figcaption><b>${c.name}</b><span>${String(i + 1).padStart(2, '0')} / ${String(C.colors.length).padStart(2, '0')}</span></figcaption>`;
    cTrack.appendChild(f);
  });
  function drawColors(t, on) {
    colorsEl.classList.toggle('on', on);
    if (!on) return;
    const max = Math.max(0, cTrack.scrollWidth - innerWidth), e = smooth(0.06, 0.94, t);
    cTrack.style.transform = `translate3d(${(-max * e).toFixed(1)}px,0,0)`;
  }

  // 09 순간: 사진이 위에서 쏟아져 바닥에 쌓인다. 누르면 튕겨 오른다.
  const dropEl = $('#drop'), bodies = C.moments.map((file, i) => {
    const el = document.createElement('img'); el.alt = ''; el.dataset.src = 'assets/' + file; el.draggable = false; dropEl.appendChild(el);
    const b = { el, i, x: 0, y: -999, vx: 0, vy: 0, a: 0, va: 0, w: 0, r: 0, live: false, k: 0.8 + ((i * 37) % 10) / 22, tilt: (((i * 53) % 17) / 17 - 0.5) * 0.5 };
    el.addEventListener('pointerdown', (e) => { // 튕기기
      const dx = b.x - e.clientX; b.vy = -1250 - Math.random() * 500; b.vx += dx * 9 + (Math.random() - 0.5) * 500; b.va += (Math.random() - 0.5) * 9;
      Sound.tick(520 + Math.random() * 500, 0.06); e.preventDefault();
    });
    return b;
  });
  const dp = { last: 0, key: '' };
  function drawDrop(t, on) {
    dropEl.classList.toggle('on', on);
    if (!on) { dp.last = 0; return; }
    const vw = innerWidth, vh = innerHeight, key = vw + 'x' + vh, time = now();
    if (dp.key !== key) { dp.key = key; const base = clamp(Math.min(vw * 0.2, vh * 0.3), 130, 290); bodies.forEach((b) => { b.w = base * b.k; b.r = b.w * 0.4; b.el.style.width = b.w.toFixed(0) + 'px'; }); }
    const dt = dp.last ? Math.min(0.033, time - dp.last) : 0.016; dp.last = time;
    const floor = vh - 26;
    bodies.forEach((b, i) => {
      const want = t > 0.05 + i * 0.05;
      if (want && !b.live) { b.live = true; b.x = vw * (0.14 + 0.72 * ((i * 0.618) % 1)); b.y = -b.w; b.vx = (Math.random() - 0.5) * 260; b.vy = 200; b.a = (Math.random() - 0.5) * 0.9; b.va = (Math.random() - 0.5) * 5; }
      if (!want && b.live) { b.live = false; b.y = -999; }
    });
    const live = bodies.filter((b) => b.live);
    for (let step = 0; step < 2; step++) {
      const h = dt / 2;
      live.forEach((b) => {
        b.vy += 2600 * h; b.x += b.vx * h; b.y += b.vy * h; b.va -= (b.a - b.tilt) * 9 * h; b.a += b.va * h;
        if (ptr.mouse) { const dx = b.x - ptr.x * vw, dy = b.y - ptr.y * vh, d = Math.hypot(dx, dy); if (d < b.r * 1.5 && d > 1) { const f = (b.r * 1.5 - d) * 26 * h; b.vx += dx / d * f * 8; b.vy += dy / d * f * 8; } }
        if (b.y > floor - b.r) { b.y = floor - b.r; if (b.vy > 0) b.vy *= -0.34; b.vx *= 0.9; b.va = b.va * 0.8 + b.vx / b.r * 0.02; if (Math.abs(b.vy) < 40) b.vy = 0; }
        if (b.x < b.r) { b.x = b.r; b.vx = Math.abs(b.vx) * 0.5; } if (b.x > vw - b.r) { b.x = vw - b.r; b.vx = -Math.abs(b.vx) * 0.5; }
      });
      for (let i = 0; i < live.length; i++) for (let j = i + 1; j < live.length; j++) { // 서로 밀어내기(둥근 몸으로 어림)
        const A = live[i], B = live[j], dx = B.x - A.x, dy = B.y - A.y, d = Math.hypot(dx, dy) || 1, min = A.r + B.r;
        if (d < min) {
          const nx = dx / d, ny = dy / d, push = (min - d) / 2; A.x -= nx * push; A.y -= ny * push; B.x += nx * push; B.y += ny * push;
          const rv = (B.vx - A.vx) * nx + (B.vy - A.vy) * ny;
          if (rv < 0) { const imp = -rv * 0.62; A.vx -= nx * imp; A.vy -= ny * imp; B.vx += nx * imp; B.vy += ny * imp; A.va -= nx * 0.6; B.va += nx * 0.6; }
        }
      }
    }
    bodies.forEach((b) => {
      b.va *= 0.95; b.vx *= 0.998;
      b.el.style.transform = b.live ? `translate3d(${(b.x - b.w / 2).toFixed(1)}px,${(b.y - b.w / 3).toFixed(1)}px,0) rotate(${b.a.toFixed(3)}rad)` : 'translate3d(-999px,-999px,0)';
    });
  }

  // 마우스가 지나간 자리에 남는 사진(끝 장면)
  const trailEl = $('#trail'), tr = { pool: [], i: 0, k: 0, lx: 0, ly: 0, on: false };
  for (let i = 0; i < 9; i++) { const im = document.createElement('img'); im.alt = ''; trailEl.appendChild(im); tr.pool.push(im); }
  function trailMove(x, y) {
    if (!tr.on || !ptr.mouse) return;
    if (Math.hypot(x - tr.lx, y - tr.ly) < 110) return;
    tr.lx = x; tr.ly = y;
    const im = tr.pool[tr.i++ % tr.pool.length]; im.src = 'assets/' + C.moments[tr.k++ % C.moments.length];
    im.style.left = x + 'px'; im.style.top = y + 'px'; im.style.setProperty('--r', ((Math.random() - 0.5) * 14).toFixed(1) + 'deg');
    im.classList.remove('go'); void im.offsetWidth; im.classList.add('go');
  }

  // 화면 밖 그림은 미리 받아 풀어 둔다
  // 장면에 들어설 때 멈칫하지 않도록, 쓸 그림과 화면 크기 사본을 쉬는 틈에 미리 만들어 둔다.
  const FIT = { city: 0.3, quiet: 0.3, side: 0.5, cut: 0.5 };
  function warmStage() {
    const jobs = [...Object.keys(IMG).map((k) => () => ctx.drawImage(IMG[k], 0, 0, 8, 8)), ...Object.keys(FIT).map((k) => () => fitted(k, FIT[k]))];
    (function next() { const j = jobs.shift(); if (!j) { dirty = true; return; } try { j(); } catch (e) {} setTimeout(next, 80); })();
  }
  function warmDom() {
    warmStage();

    const files = [...C.moments, ...C.colors.map((c) => c.file), 'k1.jpg', 'k2.jpg', 'k3.jpg'];
    Promise.all(files.map((f) => { const im = new Image(); im.src = 'assets/' + f; return im.decode ? im.decode().catch(() => {}) : null; })).then(() => {
      document.querySelectorAll('img[data-src]').forEach((i) => { i.src = i.dataset.src; i.removeAttribute('data-src'); });
      dirty = true;
    });
  }

  // ───────── 화면 글·표시 갱신 ─────────
  const hudScene = $('#hudScene'), hudHint = $('#hudHint'), meterEl = $('#meter'), bars = [...document.querySelectorAll('#meter i')], lvl = { v: 0, m: 0 }, modesEl = $('#modes'), modeKnob = $('#modeKnob'), grain = $('#grain');
  const cache = {};
  const setIf = (k, v, fn) => { if (cache[k] !== v) { cache[k] = v; fn(v); } };
  let whooshed = false;
  function updateDom(p, s, t, st) {
    setIf('scene', s.name, (v) => { hudScene.textContent = v; });
    lvl.v = st.noise * (1 - (st.nc || 0) * 0.94); lvl.m = st.music || 0;
    lines.forEach((l) => { const on = l.scene === s.id && t >= l.from && t < l.to; if (on !== l.on) { l.on = on; l.el.classList.toggle('on', on); } });
    const hint = C.hints[s.id] && (ptr.mouse ? C.hints[s.id][0] : C.hints[s.id][1]) || '';
    setIf('hint', hint, (v) => { hudHint.textContent = v; });
    drawSpecs(t, s.id === 'specs'); drawColors(t, s.id === 'colors'); drawDrop(t, s.id === 'drop');
    setIf('modes', s.id === 'modes' && t > 0.06 && t < 0.97, (v) => modesEl.classList.toggle('on', v));
    if (s.id === 'modes') { modeKnob.style.transform = `translateX(${(clamp(st.nc) * 24).toFixed(1)}px)`; setIf('mq', st.nc > 0.5, (v) => modesEl.classList.toggle('quiet', v)); }
    setIf('grain', s.id === 'noise' || s.id === 'modes', (v) => grain.classList.toggle('on', v));
    if (s.id === 'noise') grain.style.opacity = (0.5 * (st.shake || 0)).toFixed(2); else if (s.id === 'modes') grain.style.opacity = (0.3 * (1 - st.cover)).toFixed(2);
    setIf('trail', s.id === 'end' && t > 0.3, (v) => { tr.on = v; });
    setIf('light', s.id === 'colors', (v) => document.documentElement.classList.toggle('on-light', v));
    if (st.whoosh && !whooshed) { whooshed = true; Sound.whoosh(0.28); } else if (!st.whoosh && s.id !== 'dive') whooshed = false;
    Sound.set({ noise: started ? st.noise : 0, nc: st.nc, music: started ? st.music : 0, spatial: st.spatial, yaw: st.yaw || 0, pitch: st.pitch || 0 });
  }

  // ───────── 돌리기 ─────────
  let lastLive = true;
  function readScroll() {
    let act = TRK[0], loc = 0;
    for (const tr of TRK) { const r = tr.el.getBoundingClientRect(); if (r.top <= innerHeight - 1) { act = tr; loc = clamp(-r.top / (r.height - innerHeight)); } }
    target = (act.from + act.len * loc) / TOTAL;
    let cov = false; // 읽는 면이 화면을 덮고 있으면 체험 쪽 표시는 숨긴다
    for (const d of DOCS) { const r = d.getBoundingClientRect(); if (r.top < innerHeight * 0.5 && r.bottom > innerHeight * 0.5) cov = true; }
    document.documentElement.classList.toggle('past', cov);
  }
  function frame() {
    const d = target - cur;
    if (Math.abs(d) > 0.00001) { cur = reduce ? target : cur + d * 0.12; if (Math.abs(target - cur) < 0.00001) cur = target; dirty = true; }
    if (ready && (dirty || lastLive) && !document.documentElement.classList.contains('past')) {
      dirty = false;
      ptr.sx += (ptr.x - ptr.sx) * 0.2; ptr.sy += (ptr.y - ptr.sy) * 0.2;
      const { s, t } = where(cur), st = DRAW[s.id](t) || {};
      drawGL(now()); lastLive = !!st.live;
      updateDom(cur, s, t, st);
    }
    // 소리 눈금: 바깥 소음이 클수록 높이 뛰고, 조용해지면 가라앉는다
    const tm = now(), base = lvl.v * 0.85 + lvl.m * 0.22;
    for (let i = 0; i < bars.length; i++) {
      const n = 0.5 + 0.5 * Math.sin(tm * (5 + (i * 7) % 11) + i * 1.7) * Math.sin(tm * (2.3 + (i % 5)) + i);
      bars[i].style.transform = `scaleX(${(0.06 + base * (0.35 + 0.65 * n) * (0.55 + 0.45 * Math.sin(i / bars.length * Math.PI))).toFixed(3)})`;
    }
    requestAnimationFrame(frame);
  }

  // ───────── 시작 ─────────
  const gate = $('#gate'), gLoad = $('#gLoad'), gWave = $('#gWave'), soundBtn = $('#sound');
  for (let i = 0; i < 48; i++) { const b = document.createElement('i'); b.style.setProperty('--i', i); gWave.appendChild(b); }
  function load(key) {
    return new Promise((res, rej) => { const im = new Image(); im.onload = () => res(im); im.onerror = () => rej(new Error(key)); im.src = FILES[key]; })
      .then((im) => (window.createImageBitmap ? createImageBitmap(im).catch(() => im) : im))
      .then((v) => { IMG[key] = v; dirty = true; return v; });
  }
  function setSound(v) {
    if (v) Sound.start(); else Sound.stop();
    soundBtn.setAttribute('aria-pressed', v); soundBtn.textContent = v ? '소리 끄기' : '소리 켜기';
  }
  function begin(withSound) {
    started = true; setSound(withSound); gate.classList.add('done'); document.documentElement.classList.add('started'); dirty = true;
  }
  $('#goSound').addEventListener('click', () => begin(true));
  $('#goMute').addEventListener('click', () => begin(false));
  soundBtn.addEventListener('click', () => setSound(!Sound.on));
  document.addEventListener('click', (e) => { const a = e.target.closest('[data-top]'); if (a) { e.preventDefault(); scrollTo({ top: 0, behavior: 'smooth' }); } });

  resize(); initGL(); resize();
  addEventListener('resize', () => { resize(); if (ready) setTimeout(warmStage, 300); }); addEventListener('scroll', readScroll, { passive: true }); readScroll(); cur = target;
  let shown = 0, got = 0;
  (function count() { shown += (got - shown) * 0.12; gLoad.textContent = String(Math.round(shown * 100)).padStart(3, '0'); gate.style.setProperty('--p', shown.toFixed(3)); if (shown < 0.995) requestAnimationFrame(count); else { gLoad.textContent = '100'; gate.classList.add('ready'); } })();
  let done = 0;
  Promise.all(FIRST.map((k) => load(k).then(() => { got = ++done / FIRST.length; }))).then(() => {
    ready = true; dirty = true; FIRST.forEach((k) => ctx.drawImage(IMG[k], 0, 0, 8, 8));
    Promise.all(Object.keys(FILES).filter((k) => !FIRST.includes(k)).map((k) => load(k).catch((e) => console.error('그림을 불러오지 못함', k, e && e.message)))).then(warmDom);
  }).catch((e) => { console.error(e); got = 1; ready = true; });
  requestAnimationFrame(frame);

  // 점검용
  window.__seek = (p) => { cur = target = p; dirty = true; };
  window.__begin = begin;
  window.__y = (id, t) => { const sc = SCENES.find((v) => v.id === id), x = sc.from + sc.len * t, tr = TRK.find((v) => x >= v.from - 1e-6 && x <= v.from + v.len + 1e-6); return tr.el.offsetTop + (x - tr.from) / tr.len * (tr.el.offsetHeight - innerHeight); };
  window.__go = (id, t) => { // 장면의 한 지점으로 바로 가기
    const sc = SCENES.find((v) => v.id === id), x = sc.from + sc.len * t, tr = TRK.find((v) => x >= v.from - 1e-6 && x <= v.from + v.len + 1e-6);
    scrollTo(0, tr.el.offsetTop + (x - tr.from) / tr.len * (tr.el.offsetHeight - innerHeight)); readScroll(); cur = target; dirty = true;
  };
})();
