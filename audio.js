// 소리: 전부 그 자리에서 만들어 낸다(녹음 파일 없음).
// world = 바깥 소음(도시), music = 헤드폰 안에서 나는 음악. nc 값이 world 를 깎는다.
window.Sound = (() => {
  let ac = null, on = false;
  let worldGain, worldLP, worldHP, musicGain, musicLP, panner, dry, wet, master, noiseBuf;
  const st = { noise: 0, nc: 0, music: 0, spatial: 0, yaw: 0, pitch: 0 };

  function makeNoise() {
    const len = ac.sampleRate * 4, b = ac.createBuffer(2, len, ac.sampleRate);
    for (let c = 0; c < 2; c++) {
      const d = b.getChannelData(c); let last = 0;
      for (let i = 0; i < len; i++) { const w = Math.random() * 2 - 1; last = (last + 0.03 * w) / 1.03; d[i] = last * 2.6 + w * 0.12; }
    }
    return b;
  }
  const noiseSrc = () => { const s = ac.createBufferSource(); s.buffer = noiseBuf; s.loop = true; s.loopStart = Math.random() * 2; return s; };

  // ── 도시 소음: 낮게 깔리는 웅웅거림 + 지나가는 차 + 웅성거림 + 가끔 경적·쇠 긁는 소리
  function buildWorld() {
    worldGain = ac.createGain(); worldGain.gain.value = 0;
    worldLP = ac.createBiquadFilter(); worldLP.type = 'lowpass'; worldLP.frequency.value = 18000; worldLP.Q.value = 0.3;
    worldHP = ac.createBiquadFilter(); worldHP.type = 'highpass'; worldHP.frequency.value = 20;
    worldGain.connect(worldLP); worldLP.connect(worldHP); worldHP.connect(master);

    const rumble = noiseSrc(), rf = ac.createBiquadFilter(), rg = ac.createGain();
    rf.type = 'lowpass'; rf.frequency.value = 220; rg.gain.value = 0.9;
    rumble.connect(rf); rf.connect(rg); rg.connect(worldGain); rumble.start();

    const hiss = noiseSrc(), hf = ac.createBiquadFilter(), hg = ac.createGain();
    hf.type = 'bandpass'; hf.frequency.value = 2400; hf.Q.value = 0.4; hg.gain.value = 0.16;
    hiss.connect(hf); hf.connect(hg); hg.connect(worldGain); hiss.start();

    // 웅성거림: 사람 목소리 대역을 불규칙하게 흔든다
    for (let i = 0; i < 3; i++) {
      const s = noiseSrc(), f = ac.createBiquadFilter(), g = ac.createGain(), l = ac.createOscillator(), lg = ac.createGain(), p = ac.createStereoPanner();
      f.type = 'bandpass'; f.frequency.value = 420 + i * 380; f.Q.value = 3.5; g.gain.value = 0.22;
      l.frequency.value = 2.3 + i * 1.7; lg.gain.value = 0.2; l.connect(lg); lg.connect(g.gain); l.start();
      p.pan.value = [-0.6, 0.5, 0][i];
      s.connect(f); f.connect(g); g.connect(p); p.connect(worldGain); s.start();
    }
    (function car() { // 지나가는 차
      if (!ac) return;
      const t = ac.currentTime, dur = 2.2 + Math.random() * 2.5, dir = Math.random() < 0.5 ? 1 : -1;
      const s = noiseSrc(), f = ac.createBiquadFilter(), g = ac.createGain(), p = ac.createStereoPanner();
      f.type = 'bandpass'; f.Q.value = 0.9; f.frequency.setValueAtTime(900, t); f.frequency.linearRampToValueAtTime(380, t + dur);
      g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(0.55, t + dur * 0.45); g.gain.linearRampToValueAtTime(0, t + dur);
      p.pan.setValueAtTime(-dir, t); p.pan.linearRampToValueAtTime(dir, t + dur);
      s.connect(f); f.connect(g); g.connect(p); p.connect(worldGain); s.start(t); s.stop(t + dur + 0.1);
      setTimeout(car, 700 + Math.random() * 2200);
    })();
    (function horn() { // 경적
      if (!ac) return;
      const t = ac.currentTime, g = ac.createGain(), p = ac.createStereoPanner(), f = ac.createBiquadFilter();
      f.type = 'lowpass'; f.frequency.value = 2600; p.pan.value = Math.random() * 1.6 - 0.8;
      const len = 0.18 + Math.random() * 0.5;
      [392, 494].forEach((hz) => { const o = ac.createOscillator(); o.type = 'sawtooth'; o.frequency.value = hz * (0.96 + Math.random() * 0.08); o.connect(g); o.start(t); o.stop(t + len + 0.05); });
      g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(0.09, t + 0.02); g.gain.setValueAtTime(0.09, t + len); g.gain.linearRampToValueAtTime(0, t + len + 0.04);
      g.connect(f); f.connect(p); p.connect(worldGain);
      setTimeout(horn, 2600 + Math.random() * 6000);
    })();
    (function screech() { // 열차 쇠 긁는 소리
      if (!ac) return;
      const t = ac.currentTime, o = ac.createOscillator(), g = ac.createGain(), p = ac.createStereoPanner();
      o.type = 'sawtooth'; o.frequency.setValueAtTime(2900, t); o.frequency.exponentialRampToValueAtTime(2100, t + 1.6);
      g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(0.02, t + 0.3); g.gain.linearRampToValueAtTime(0, t + 1.6);
      p.pan.value = -0.7; o.connect(g); g.connect(p); p.connect(worldGain); o.start(t); o.stop(t + 1.7);
      setTimeout(screech, 7000 + Math.random() * 9000);
    })();
  }

  // ── 음악: 느린 화음 네 개 위에 맑은 음이 하나씩 떨어진다
  const CH = [[220, 261.63, 329.63, 392], [174.61, 220, 261.63, 349.23], [196, 246.94, 293.66, 392], [164.81, 207.65, 246.94, 329.63]];
  function buildMusic() {
    musicGain = ac.createGain(); musicGain.gain.value = 0;
    musicLP = ac.createBiquadFilter(); musicLP.type = 'lowpass'; musicLP.frequency.value = 5200;
    panner = ac.createPanner(); panner.panningModel = 'HRTF'; panner.distanceModel = 'inverse'; panner.refDistance = 1.6; panner.rolloffFactor = 0.5;
    panner.positionX.value = 0; panner.positionY.value = 0; panner.positionZ.value = -1.8;
    dry = ac.createGain(); wet = ac.createGain(); dry.gain.value = 1; wet.gain.value = 0;
    musicGain.connect(musicLP); musicLP.connect(dry); musicLP.connect(panner); panner.connect(wet); dry.connect(master); wet.connect(master);
    // 잔향 느낌의 되울림
    const dl = ac.createDelay(1), fb = ac.createGain(), dlp = ac.createBiquadFilter();
    dl.delayTime.value = 0.42; fb.gain.value = 0.42; dlp.type = 'lowpass'; dlp.frequency.value = 2400;
    musicGain.connect(dl); dl.connect(dlp); dlp.connect(fb); fb.connect(dl); dlp.connect(musicLP);

    const BAR = 3.6; let bar = 0, next = ac.currentTime + 0.1;
    function pad(t, chord) {
      chord.forEach((hz, i) => {
        [-5, 6].forEach((det) => {
          const o = ac.createOscillator(), g = ac.createGain(), f = ac.createBiquadFilter();
          o.type = i === 0 ? 'triangle' : 'sawtooth'; o.frequency.value = hz / (i === 0 ? 2 : 1); o.detune.value = det;
          f.type = 'lowpass'; f.frequency.setValueAtTime(500, t); f.frequency.linearRampToValueAtTime(1500, t + BAR * 0.5); f.frequency.linearRampToValueAtTime(600, t + BAR + 0.8);
          g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(i === 0 ? 0.11 : 0.035, t + 0.9); g.gain.setValueAtTime(i === 0 ? 0.11 : 0.035, t + BAR - 0.3); g.gain.linearRampToValueAtTime(0, t + BAR + 0.9);
          o.connect(f); f.connect(g); g.connect(musicGain); o.start(t); o.stop(t + BAR + 1);
        });
      });
    }
    function pluck(t, hz, vel) {
      const o = ac.createOscillator(), o2 = ac.createOscillator(), g = ac.createGain();
      o.type = 'sine'; o.frequency.value = hz; o2.type = 'sine'; o2.frequency.value = hz * 2.01;
      const g2 = ac.createGain(); g2.gain.value = 0.25; o2.connect(g2); g2.connect(g);
      g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vel, t + 0.008); g.gain.exponentialRampToValueAtTime(0.0005, t + 1.5);
      o.connect(g); g.connect(musicGain); o.start(t); o2.start(t); o.stop(t + 1.6); o2.stop(t + 1.6);
    }
    function kick(t) {
      const o = ac.createOscillator(), g = ac.createGain();
      o.frequency.setValueAtTime(110, t); o.frequency.exponentialRampToValueAtTime(42, t + 0.16);
      g.gain.setValueAtTime(0.32, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.34);
      o.connect(g); g.connect(musicGain); o.start(t); o.stop(t + 0.4);
    }
    const PAT = [0, 2, 3, 1, 2, 3, 1, 2];
    (function sched() {
      if (!ac) return;
      while (next < ac.currentTime + 0.6) {
        const ch = CH[bar % 4]; pad(next, ch);
        for (let s = 0; s < 8; s++) { const tt = next + s * BAR / 8; if ((bar + s) % 5 !== 4) pluck(tt, ch[PAT[(s + bar) % 8]] * 2, 0.05 + (s % 4 === 0 ? 0.03 : 0)); }
        kick(next); kick(next + BAR / 2);
        next += BAR; bar++;
      }
      setTimeout(sched, 200);
    })();
  }

  function start() {
    if (ac) { ac.resume(); on = true; apply(0.4); return; }
    try { ac = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { return; }
    master = ac.createGain(); master.gain.value = 0;
    const comp = ac.createDynamicsCompressor(); comp.threshold.value = -14; comp.ratio.value = 4;
    master.connect(comp); comp.connect(ac.destination);
    noiseBuf = makeNoise(); buildWorld(); buildMusic();
    on = true; apply(0.8);
  }
  function stop() { on = false; if (ac) master.gain.setTargetAtTime(0, ac.currentTime, 0.15); }
  function apply(tc = 0.12) {
    if (!ac) return;
    const t = ac.currentTime, set = (p, v, k = tc) => p.setTargetAtTime(v, t, k);
    set(master.gain, on ? 0.9 : 0, 0.15);
    // 노이즈 캔슬링: 낮은 소리부터 눌리고 전체가 줄어든다
    const nc = st.nc;
    set(worldGain.gain, st.noise * (1 - nc * 0.94));
    set(worldLP.frequency, 18000 * Math.pow(0.03, nc) + 260 * nc);
    set(worldHP.frequency, 20 + nc * 420);
    set(musicGain.gain, st.music);
    set(dry.gain, 1 - st.spatial); set(wet.gain, st.spatial * 1.5);
    // 머리를 돌려도 소리는 제자리에: 듣는 사람의 방향만 바꾼다
    const L = ac.listener, y = st.yaw, p = st.pitch;
    const fx = Math.sin(y) * Math.cos(p), fy = Math.sin(p), fz = -Math.cos(y) * Math.cos(p);
    if (L.forwardX) { set(L.forwardX, fx, 0.04); set(L.forwardY, fy, 0.04); set(L.forwardZ, fz, 0.04); }
    else if (L.setOrientation) L.setOrientation(fx, fy, fz, 0, 1, 0);
  }
  function set(o) { let ch = false; for (const k in o) if (Math.abs(st[k] - o[k]) > 0.002) { st[k] = o[k]; ch = true; } if (ch) apply(); }
  function tick(hz = 1200, vol = 0.05) {
    if (!ac || !on) return;
    const t = ac.currentTime, o = ac.createOscillator(), g = ac.createGain();
    o.type = 'sine'; o.frequency.setValueAtTime(hz, t); o.frequency.exponentialRampToValueAtTime(hz * 0.6, t + 0.06);
    g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0005, t + 0.09);
    o.connect(g); g.connect(master); o.start(t); o.stop(t + 0.1);
  }
  function whoosh(vol = 0.3) {
    if (!ac || !on) return;
    const t = ac.currentTime, s = noiseSrc(), f = ac.createBiquadFilter(), g = ac.createGain();
    f.type = 'bandpass'; f.Q.value = 1.2; f.frequency.setValueAtTime(300, t); f.frequency.exponentialRampToValueAtTime(3200, t + 0.7);
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + 0.35); g.gain.linearRampToValueAtTime(0, t + 0.9);
    s.connect(f); f.connect(g); g.connect(master); s.start(t); s.stop(t + 1);
  }
  return { start, stop, set, tick, whoosh, get on() { return on; }, get state() { return st; } };
})();
