/* Lumi – đường bay ánh sáng.
   Game từ vựng phản xạ: đốm sáng Lumi bay theo 3–5 làn qua năm vùng cảnh (rừng, biển mây, đại dương, sa mạc, núi tuyết),
   mỗi vùng chuyển dần sáng → trưa → chiều → tối. Mỗi cổng mang 3–5 từ, người chơi lái sang làn có từ đúng với thẻ ở trên.
   Vẽ giả 3D bằng canvas 2D, không cần thư viện, chạy không cần mạng. */
(function () {
  "use strict";

  var TOPICS = window.TOPICS || [], GROUPS = window.GROUPS || [], LOOK = window.LumiLook;
  var $ = function (id) { return document.getElementById(id); };
  // Robot Mai Ca: khi game chạy trong app "Bạn Robot", báo sự kiện để robot khen, động viên, cử động. Chạy riêng thì bỏ qua.
  function maiCa(k, tu) { try { if (window.MaiCa) window.MaiCa.suKien(k, tu || ""); } catch (e) {} }

  // ================= Cấp độ và luật điểm =================
  var TIERS = [
    { id: "easy", vi: "Dễ", lanes: 3, thr: 0.5, penalty: 10, bonus: 50 },
    { id: "mid", vi: "Trung bình", lanes: 4, thr: 0.7, penalty: 20, bonus: 100 },
    { id: "hard", vi: "Khó", lanes: 5, thr: 0.9, penalty: 30, bonus: 150 }
  ];
  var STAGES = [15, 20, 25, 30];          // số câu của 4 bài trong mỗi cấp
  var PTS_OK = 10, PTS_BAD = 5, SCORE_PER_NEED = 8, LIVES = 4;
  function needFor(n, tier) { return Math.ceil(n * tier.thr - 1e-9); }

  // ================= Lưu tiến độ và cài đặt =================
  var Store = {
    key: "lumi.v1", d: null,
    load: function () {
      try { this.d = JSON.parse(localStorage.getItem(this.key)) || {}; } catch (e) { this.d = {}; }
      var d = this.d, def = { music: true, sfx: true, voice: true, chips: true, slow: false, mode: "level", dir: "vi2en", tier: 0, stage: 0, track: -1 };
      d.stars = d.stars || {}; d.best = d.best || {}; d.set = d.set || {}; d.lv = d.lv || {};
      d.bank = d.bank || 0; d.own = d.own || {}; d.own.av = d.own.av || ["lumi"]; d.own.col = d.own.col || ["scene"];
      d.av = d.av || "lumi"; d.col = d.col || "scene";
      if (d.set.mode === "journey") d.set.mode = "level"; // bản 1.0 có chế độ Hành trình, nay là Leo cấp
      for (var k in def) if (d.set[k] === undefined) d.set[k] = def[k];
    },
    save: function () { try { localStorage.setItem(this.key, JSON.stringify(this.d)); } catch (e) {} },
    lvStars: function () { var s = 0; for (var k in this.d.lv) s += this.d.lv[k]; return s; },
    bestEndless: function () { var b = 0; for (var k in this.d.best) b = Math.max(b, this.d.best[k]); return b; }
  };
  Store.load();
  var SET = Store.d.set;
  function stageOpen(ti, si) {
    if (si > 0) return (Store.d.lv[ti + "-" + (si - 1)] || 0) > 0;
    return ti === 0 || (Store.d.lv[(ti - 1) + "-" + (STAGES.length - 1)] || 0) > 0;
  }

  // ================= Tiện ích =================
  function rnd(a, b) { return a + Math.random() * (b - a); }
  function rndInt(n) { return Math.floor(Math.random() * n); }
  function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
  function shuffle(a) { for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)), t = a[i]; a[i] = a[j]; a[j] = t; } return a; }
  function hex(h) { h = h.replace("#", ""); return [parseInt(h.slice(0, 2), 16), parseInt(h.slice(2, 4), 16), parseInt(h.slice(4, 6), 16)]; }
  function mix(a, b, t) { return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t]; }
  function rgba(c, a) { return "rgba(" + (c[0] | 0) + "," + (c[1] | 0) + "," + (c[2] | 0) + "," + (a === undefined ? 1 : a) + ")"; }
  function seeded(s) { return function () { s |= 0; s = s + 0x6D2B79F5 | 0; var t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
  function smooth(t) { return t * t * (3 - 2 * t); }
  function hsl(h, s, l) {
    h = ((h % 1) + 1) % 1; var q = l < 0.5 ? l * (1 + s) : l + s - l * s, p = 2 * l - q;
    function f(t) { t = ((t % 1) + 1) % 1; return t < 1 / 6 ? p + (q - p) * 6 * t : t < 0.5 ? q : t < 2 / 3 ? p + (q - p) * (2 / 3 - t) * 6 : p; }
    return [f(h + 1 / 3) * 255, f(h) * 255, f(h - 1 / 3) * 255];
  }

  // ================= Âm thanh (WebAudio, tự tổng hợp) =================
  var MUSIC_ON = 0.38;
  var Snd = {
    ctx: null, master: null, music: null, sfx: null, echo: null, mus: null, stopTimer: null,
    init: function () {
      if (this.ctx) { if (this.ctx.state === "suspended") this.ctx.resume(); return; }
      var AC = window.AudioContext || window.webkitAudioContext; if (!AC) return;
      var c = this.ctx = new AC();
      this.master = c.createGain(); this.master.gain.value = 0.9; this.master.connect(c.destination);
      this.music = c.createGain(); this.music.gain.value = 0; this.music.connect(this.master);
      this.sfx = c.createGain(); this.sfx.gain.value = 0.8; this.sfx.connect(this.master);
      var d = c.createDelay(1); d.delayTime.value = 0.27;
      var fb = c.createGain(); fb.gain.value = 0.38;
      var lp = c.createBiquadFilter(); lp.type = "lowpass"; lp.frequency.value = 2600;
      d.connect(lp); lp.connect(fb); fb.connect(d); lp.connect(this.master);
      this.echo = c.createGain(); this.echo.gain.value = 0.45; this.echo.connect(d);
      if (window.LumiMusic) this.mus = new window.LumiMusic(c, this.music);
      this.applyMusic();
    },
    trackNow: function () {
      if (SET.track >= 0) return SET.track;
      return S.state === "menu" || S.state === "result" ? 5 : sceneIx(S.bioTarget);
    },
    applyMusic: function () {
      if (!this.ctx) return;
      var on = SET.music, t = this.ctx.currentTime, self = this;
      this.music.gain.cancelScheduledValues(t);
      this.music.gain.setTargetAtTime(on ? MUSIC_ON : 0, t, 0.6);
      clearTimeout(this.stopTimer);
      if (on && this.mus) this.mus.play(this.trackNow());
      if (!on && this.mus) this.stopTimer = setTimeout(function () { if (!SET.music) self.mus.stop(); }, 2500);
    },
    syncTrack: function () { if (this.ctx && SET.music && this.mus) this.mus.play(this.trackNow()); },
    duck: function () { // nhỏ nhạc khi đọc to cho bé nghe rõ
      if (!this.ctx || !SET.music) return;
      var g = this.music.gain, t = this.ctx.currentTime;
      g.cancelScheduledValues(t); g.setTargetAtTime(MUSIC_ON * 0.32, t, 0.05); g.setTargetAtTime(MUSIC_ON, t + 1.2, 0.35);
    },
    bell: function (f, vol, t, dest) {
      var c = this.ctx; if (!c) return;
      t = t || c.currentTime;
      [1, 2.01].forEach(function (mul, i) {
        var o = c.createOscillator(), g = c.createGain();
        o.type = "sine"; o.frequency.value = f * mul;
        g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol / (i ? 3 : 1), t + 0.012);
        g.gain.exponentialRampToValueAtTime(0.0001, t + (i ? 0.6 : 1.4));
        o.connect(g); g.connect(dest || Snd.sfx); if (!dest) g.connect(Snd.echo);
        o.start(t); o.stop(t + 1.5);
      });
    },
    on: function () { return SET.sfx && this.ctx; },
    good: function (streak) {
      if (!this.on()) return;
      var sc = [0, 2, 4, 7, 9, 12, 14, 16, 19, 21, 24], k = Math.min(streak, sc.length - 1), t = this.ctx.currentTime;
      var base = 523.25 * Math.pow(2, sc[k] / 12);
      this.bell(base, 0.22, t); this.bell(base * 1.5, 0.12, t + 0.09);
    },
    bad: function () {
      if (!this.on()) return;
      var c = this.ctx, t = c.currentTime, o = c.createOscillator(), g = c.createGain();
      o.type = "sine"; o.frequency.setValueAtTime(180, t); o.frequency.exponentialRampToValueAtTime(55, t + 0.5);
      g.gain.setValueAtTime(0.35, t); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.6);
      o.connect(g); g.connect(this.sfx); o.start(t); o.stop(t + 0.65);
      this.bell(233, 0.06, t + 0.05);
    },
    noise: function (len, f0, f1, type, vol) {
      var c = this.ctx, t = c.currentTime, buf = c.createBuffer(1, Math.floor(c.sampleRate * len), c.sampleRate), ch = buf.getChannelData(0);
      for (var i = 0; i < ch.length; i++) ch[i] = (Math.random() * 2 - 1) * Math.sin(Math.PI * i / ch.length);
      var s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain();
      s.buffer = buf; f.type = type || "bandpass"; f.frequency.setValueAtTime(f0, t); f.frequency.linearRampToValueAtTime(f1, t + len); f.Q.value = 1.2;
      g.gain.value = vol; s.connect(f); f.connect(g); g.connect(this.sfx); s.start(t);
    },
    swish: function () { if (this.on()) this.noise(0.18, 900, 2400, "bandpass", 0.09); },
    ting: function (k) { if (this.on()) this.bell(1318.5 * Math.pow(2, (k % 5) * 2 / 12), 0.09); },
    gem: function () { if (!this.on()) return; var t = this.ctx.currentTime, self = this; [0, 4, 7, 12].forEach(function (s, i) { self.bell(1046.5 * Math.pow(2, s / 12), 0.1, t + i * 0.05); }); },
    power: function () { if (!this.on()) return; var t = this.ctx.currentTime, self = this; this.noise(0.35, 500, 3000, "bandpass", 0.08); [0, 7, 12, 16].forEach(function (s, i) { self.bell(659.25 * Math.pow(2, s / 12), 0.12, t + 0.05 + i * 0.07); }); },
    thunder: function () {
      if (!this.on()) return;
      this.noise(0.7, 400, 90, "lowpass", 0.5);
      var c = this.ctx, t = c.currentTime, o = c.createOscillator(), g = c.createGain();
      o.type = "triangle"; o.frequency.setValueAtTime(90, t); o.frequency.exponentialRampToValueAtTime(40, t + 0.6);
      g.gain.setValueAtTime(0.25, t); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.7); o.connect(g); g.connect(this.sfx); o.start(t); o.stop(t + 0.75);
    },
    block: function () { if (!this.on()) return; var t = this.ctx.currentTime; this.bell(1200, 0.16, t); this.bell(1800, 0.1, t + 0.04); },
    buy: function () { if (!this.on()) return; var t = this.ctx.currentTime, self = this; [0, 4, 7, 12, 16, 19].forEach(function (s, i) { self.bell(783.99 * Math.pow(2, s / 12), 0.12, t + i * 0.06); }); },
    finish: function () {
      if (!this.on()) return;
      var t = this.ctx.currentTime, self = this;
      [0, 4, 7, 12, 16, 12, 16, 19, 24].forEach(function (s, i) { self.bell(523.25 * Math.pow(2, s / 12), 0.15, t + i * (i < 5 ? 0.12 : 0.1) + (i >= 5 ? 0.15 : 0)); });
    },
    fail: function () { if (!this.on()) return; var t = this.ctx.currentTime, self = this; [7, 4, 0, -5].forEach(function (s, i) { self.bell(523.25 * Math.pow(2, s / 12), 0.11, t + i * 0.18); }); }
  };

  // ================= Đọc to (Web Speech hoặc cầu nối Android) =================
  var Voice = {
    voice: null,
    pick: function () {
      if (!("speechSynthesis" in window)) return;
      var vs = speechSynthesis.getVoices() || [];
      this.voice = vs.filter(function (v) { return /^en[-_]US/i.test(v.lang) && /aria|jenny|zira|samantha|google us/i.test(v.name); })[0]
        || vs.filter(function (v) { return /^en[-_]US/i.test(v.lang); })[0]
        || vs.filter(function (v) { return /^en/i.test(v.lang); })[0] || null;
    },
    say: function (text, force) {
      if (!SET.voice && !force) return;
      Snd.duck();
      if (window.AndroidTTS && AndroidTTS.speak) { try { AndroidTTS.speak(text, "en-US", 0.85); return; } catch (e) {} }
      if (!("speechSynthesis" in window)) return;
      speechSynthesis.cancel();
      var u = new SpeechSynthesisUtterance(text); u.lang = "en-US"; u.rate = 0.85;
      if (this.voice) u.voice = this.voice;
      speechSynthesis.speak(u);
    }
  };
  if ("speechSynthesis" in window) { Voice.pick(); speechSynthesis.onvoiceschanged = function () { Voice.pick(); }; }

  // ================= Năm vùng cảnh, mỗi vùng ba bảng màu sáng / trưa / tối =================
  var PKEYS = ["skyTop", "skyMid", "skyLow", "sun", "fog", "hill", "far", "near", "ground", "tree", "rim", "glow", "path", "accent"];
  function pal(s) { var a = s.split(" "), p = {}; PKEYS.forEach(function (k, i) { p[k] = hex(a[i]); }); p.stars = +a[PKEYS.length]; return p; }
  var SCENES = [
    { id: "forest", name: "Rừng ánh sáng", pals: [
      "#3a4c8a #c890a8 #ffd0a0 #fff0c8 #e0a8a0 #8a5a7a #5a3a62 #3a2448 #22142e #1a0e28 #ffd0a0 #ffeec0 #ffe0a0 #ff9d7c 0.1",
      "#2a6ab8 #6ab0d8 #c8ecd8 #fffbe0 #8cc8b0 #3a8a6a #2a6a50 #1a4a38 #10301f #0c2416 #fff0a0 #fff8c0 #ffeea0 #ffb070 0",
      "#020818 #0b2a58 #2c7ca8 #d2f1ff #2b6c95 #1f5a86 #123962 #0a2344 #040f20 #020913 #80e4ff #a4f4ff #7fe8ff #5fd3ff 1"] },
    { id: "sky", name: "Biển mây", pals: [
      "#4a6fb5 #f0a8b8 #ffe0c0 #fff0d0 #ffd6dc #f6c8d4 #e8b0c8 #d898b8 #b98ab8 #f0c8dc #ffffff #fff4e0 #fff0f8 #ffb0d0 0.1",
      "#1f6fd6 #6fb8ff #d8f0ff #ffffff #e8f6ff #ffffff #eaf4ff #cfe4fa #8fb8e4 #f4faff #ffffff #fffbe0 #fff7c0 #ffc040 0",
      "#050a26 #1a2a66 #3f4f9a #e8f0ff #3a4a8a #2e3c78 #26326a #1c2656 #141c44 #34407a #a8c8ff #d8e8ff #b0d0ff #ffd8a0 1"] },
    { id: "sea", name: "Đại dương", pals: [
      "#3f6aa8 #f4b090 #ffe2b0 #fff0c0 #f0c0a0 #6a7aa0 #4a5a88 #34446e #2a5a8a #1c2a40 #ffd8a0 #fff0c8 #ffe8a0 #ff9f80 0.05",
      "#1a7ad0 #5fc0f0 #c8f0ff #ffffff #b0e8f8 #3aa0a0 #2a8a90 #1f7080 #0f6aa0 #20384a #ffffff #f0ffff #c8ffff #ffd060 0",
      "#020818 #0a2040 #1a4a70 #e0f0ff #1a4060 #10304a #0c2840 #082030 #04182c #020a14 #80d8ff #b0f0ff #80e0ff #ffe080 1"] },
    { id: "desert", name: "Sa mạc", pals: [
      "#5a6aa8 #f0a890 #ffd8a0 #fff0c0 #f0b890 #d89068 #b87050 #985838 #7a4a30 #3a5a30 #ffe0a0 #fff0c0 #ffe0a0 #ff9060 0.05",
      "#2a7ac8 #8ac8f0 #fff0d0 #fffff0 #f8e0b0 #f0c080 #e0a868 #c88850 #a87040 #3f7a3a #fff8d0 #fffbe0 #fff4c0 #ff8050 0",
      "#0a0820 #2a1a48 #5a3a68 #f8ecd0 #4a3058 #3a2848 #2e2040 #221830 #181020 #0c1410 #c8b0ff #e8d8ff #d0c0ff #ffb070 1"] },
    { id: "snow", name: "Núi tuyết", pals: [
      "#4a5ea8 #c8a8d8 #ffd8d0 #fff0e0 #e8d0e0 #b8b8e0 #9090c8 #6a70a8 #8890c0 #2a4060 #ffffff #fff4f0 #ffffff #ffb0c0 0.1",
      "#2a6ad0 #80b8f0 #e8f4ff #ffffff #e0f0ff #e8f0ff #c0d4f0 #98b0d8 #a8c0e0 #1f4a50 #ffffff #ffffff #ffffff #60c0ff 0",
      "#040818 #142450 #3a5a90 #e8f4ff #304a78 #3a5080 #2a3c68 #1e2c50 #24345a #0a1426 #b0e0ff #e0f4ff #c0e8ff #ffe0a0 1"] }
  ];
  var TIMES = ["Buổi sáng", "Buổi trưa", "Buổi chiều", "Buổi tối"];
  // Buổi chiều (hoàng hôn) pha từ trưa và tối rồi nhuộm ấm
  var DUSK = { skyTop: ["#3a2a6a", 0.4], skyMid: ["#d06a7a", 0.55], skyLow: ["#ffa060", 0.65], sun: ["#ffb070", 0.6], fog: ["#e08a7a", 0.5],
    hill: ["#5a2a50", 0.3], far: ["#5a2a50", 0.3], near: ["#4a2040", 0.3], rim: ["#ffc890", 0.45], glow: ["#ffe0b0", 0.3], path: ["#ffd090", 0.4], accent: ["#ff9a70", 0.3] };
  SCENES.forEach(function (sc) {
    var m = pal(sc.pals[0]), n = pal(sc.pals[1]), ni = pal(sc.pals[2]), ev = {};
    PKEYS.forEach(function (k) { var v = mix(n[k], ni[k], 0.35); if (DUSK[k]) v = mix(v, hex(DUSK[k][0]), DUSK[k][1]); ev[k] = v; });
    ev.stars = 0.2;
    sc.K = [m, n, ev, ni];
  });
  function sceneIx(b) { var n = SCENES.length; return ((Math.round(b) % n) + n) % n; }
  function palAt(si, ph) {
    var K = SCENES[si].K, p = ((ph % 4) + 4) % 4, a = Math.floor(p), f = smooth(p - a), A = K[a], B = K[(a + 1) % 4], o = {};
    for (var i = 0; i < PKEYS.length; i++) o[PKEYS[i]] = mix(A[PKEYS[i]], B[PKEYS[i]], f);
    o.stars = A.stars + (B.stars - A.stars) * f;
    return o;
  }
  var P = {}; // bảng màu đang dùng (pha giữa hai cảnh và theo giờ trong ngày)
  var SW = { ia: 0, ib: 0, t: 0 }; // hai cảnh đang pha và tỉ lệ
  function blendPalette() {
    var n = SCENES.length, fl = Math.floor(S.bio), t = smooth(S.bio - fl);
    SW.ia = ((fl % n) + n) % n; SW.ib = (SW.ia + 1) % n; SW.t = t;
    var A = palAt(SW.ia, S.tod), B = t > 0.001 ? palAt(SW.ib, S.tod) : A;
    for (var i = 0; i < PKEYS.length; i++) P[PKEYS[i]] = mix(A[PKEYS[i]], B[PKEYS[i]], t);
    P.stars = A.stars + (B.stars - A.stars) * t;
  }
  function sceneW(id) { var w = 0; if (SCENES[SW.ia].id === id) w += 1 - SW.t; if (SCENES[SW.ib].id === id) w += SW.t; return w; }

  // ================= Hằng số thế giới =================
  var NL = 3, LANE_SP = 2.2, LANES = [-2.2, 0, 2.2], PATH_HALF = 3.5, PLATE_W = 1.95;
  var Z_PLAYER = 4.2, CAM_H = 3.0, FAR = 72;
  var PLATE_Y = 1.3, PLATE_H = 0.78, PLAYER_Y = 0.95;
  function setLanes(n) {
    NL = n; LANE_SP = n === 3 ? 2.2 : n === 4 ? 2.0 : 1.85; LANES = [];
    for (var i = 0; i < n; i++) LANES.push((i - (n - 1) / 2) * LANE_SP);
    PATH_HALF = (n - 1) / 2 * LANE_SP + 1.3; PLATE_W = Math.min(1.95, LANE_SP * 0.9);
    computeView();
    for (var j = S.decor.length - 1; j >= 0; j--) if (Math.abs(S.decor[j].x) < PATH_HALF + 0.2) S.decor.splice(j, 1);
  }

  var cv = $("world"), ctx = cv.getContext("2d");
  var S = {
    W: 0, H: 0, dpr: 1, f: 1, vy: 1, hz: 0, t: 0, dist: 0, speed: 3, targetSpeed: 3,
    px: 0, lane: 1, lift: 1.25, camX: 0, curve: 0, turn: 0, shake: 0,
    bio: 0, bioTarget: 0, tod: 0.3, todT: 0.3, decor: [], nextDecor: 0, motes: [], trail: [], bursts: [], rings: [], gates: [], things: [], pops: [],
    state: "menu", layers: {}, vignette: null, glints: []
  };
  for (var gi = 0; gi < 90; gi++) S.glints.push({ x: rnd(-24, 24), o: rnd(0, 60), ph: rnd(0, 6.3) });

  // ---------- Ảnh đốm sáng (cache theo màu) ----------
  var glowCache = {}, glowCount = 0;
  function glow(c) {
    var key = ((c[0] >> 3) << 10) | ((c[1] >> 3) << 5) | (c[2] >> 3);
    var g = glowCache[key];
    if (g) return g;
    if (glowCount > 200) { glowCache = {}; glowCount = 0; }
    g = document.createElement("canvas"); g.width = g.height = 64;
    var x = g.getContext("2d"), gr = x.createRadialGradient(32, 32, 0, 32, 32, 32);
    gr.addColorStop(0, rgba(mix(c, [255, 255, 255], 0.6), 1)); gr.addColorStop(0.18, rgba(c, 0.85));
    gr.addColorStop(0.45, rgba(c, 0.25)); gr.addColorStop(1, rgba(c, 0));
    x.fillStyle = gr; x.fillRect(0, 0, 64, 64);
    glowCache[key] = g; glowCount++;
    return g;
  }
  function drawGlow(c, x, y, r, a) {
    if (r < 0.5 || a <= 0.003) return;
    ctx.globalAlpha = a === undefined ? 1 : Math.min(1, a);
    ctx.drawImage(glow(c), x - r, y - r, r * 2, r * 2);
    ctx.globalAlpha = 1;
  }

  // ---------- Kích thước ----------
  function computeView() {
    var portrait = S.W < S.H * 0.9, outer = (NL - 1) / 2 * LANE_SP;
    S.f = portrait ? S.W * 0.72 : Math.min(S.W * 0.55, S.H * 1.0);
    if (outer > 2.3) S.f = Math.min(S.f, 2.18 * S.W / outer); // nhiều làn: lùi máy quay cho đủ làn trong màn
    S.vy = portrait ? clamp(S.H / S.W * 0.75, 1, 1.8) : 1;
    S.hz = S.H * (portrait ? 0.33 : 0.37);
    S.camFollow = 0.35 * Math.min(1, 2.2 / Math.max(outer, 2.2));
  }
  function resize() {
    S.dpr = Math.min(window.devicePixelRatio || 1, 2);
    S.W = window.innerWidth; S.H = window.innerHeight;
    cv.width = Math.round(S.W * S.dpr); cv.height = Math.round(S.H * S.dpr);
    computeView();
    buildLayers();
    var v = ctx.createRadialGradient(S.W / 2, S.H * 0.48, Math.min(S.W, S.H) * 0.35, S.W / 2, S.H * 0.5, Math.max(S.W, S.H) * 0.78);
    v.addColorStop(0, "rgba(0,0,0,0)"); v.addColorStop(1, "rgba(2,0,10,0.55)");
    S.vignette = v;
  }

  // ---------- Các lớp cảnh xa (vẽ sẵn dạng điểm, cuộn ngang theo thị sai) ----------
  var LAYER_SPECS = {
    forest: [{ key: "hill", kind: "hill", tile: 1.9, h: 0.16, par: 0.010 }, { key: "far", kind: "trees", tile: 1.6, h: 0.13, par: 0.022, count: 26, rmin: 0.018, rmax: 0.04 },
      { key: "near", kind: "trees", tile: 1.4, h: 0.07, par: 0.04, count: 22, rmin: 0.03, rmax: 0.06 }],
    sky: [{ key: "hill", kind: "hill", tile: 2.2, h: 0.07, par: 0.008 }, { key: "far", kind: "clouds", tile: 1.8, h: 0.05, par: 0.02, count: 12, rmin: 0.03, rmax: 0.07 },
      { key: "near", kind: "clouds", tile: 1.5, h: 0.01, par: 0.04, count: 9, rmin: 0.05, rmax: 0.1 }],
    sea: [{ key: "hill", kind: "islands", tile: 2.4, h: 0.09, par: 0.008 }, { key: "far", kind: "islands", tile: 1.9, h: 0.04, par: 0.018 }, { key: "near", kind: "none" }],
    desert: [{ key: "hill", kind: "mesa", tile: 2.2, h: 0.13, par: 0.009 }, { key: "far", kind: "dune", tile: 1.8, h: 0.08, par: 0.02 }, { key: "near", kind: "dune", tile: 1.5, h: 0.045, par: 0.04 }],
    snow: [{ key: "hill", kind: "peaks", tile: 2.0, h: 0.3, par: 0.008 }, { key: "far", kind: "peaks", tile: 1.7, h: 0.15, par: 0.018 },
      { key: "near", kind: "pines", tile: 1.4, h: 0.06, par: 0.04, count: 34, rmin: 0.02, rmax: 0.045 }]
  };
  function buildLayers() {
    var r = seeded(7);
    SCENES.forEach(function (sc) {
      S.layers[sc.id] = LAYER_SPECS[sc.id].map(function (sp) {
        var tw = S.W * (sp.tile || 1), ly = { key: sp.key, tw: tw, par: sp.par || 0, kind: sp.kind, pts: [], blobs: [] }, x, u, i;
        var ph = r() * 9, ph2 = r() * 9, H = S.H * (sp.h || 0);
        if (sp.kind === "hill") for (x = 0; x <= tw; x += 10) { u = x / tw * Math.PI * 2; ly.pts.push([x, H * (0.55 + 0.25 * Math.sin(u * 2 + ph) + 0.15 * Math.sin(u * 5 + ph2) + 0.05 * Math.sin(u * 13))]); }
        else if (sp.kind === "dune") for (x = 0; x <= tw; x += 10) { u = x / tw * Math.PI * 2; ly.pts.push([x, H * (0.5 + 0.32 * Math.sin(u * 2 + ph) + 0.14 * Math.sin(u * 5 + ph2))]); }
        else if (sp.kind === "islands") for (x = 0; x <= tw; x += 8) { u = x / tw * Math.PI * 2; var v = Math.max(0, 0.6 * Math.sin(u * 3 + ph) + 0.45 * Math.sin(u * 7 + ph2) - 0.25); ly.pts.push([x, H * Math.pow(v, 1.4) * 1.6 + 1]); }
        else if (sp.kind === "peaks") {
          var n = 14, ctrl = [];
          for (i = 0; i < n; i++) ctrl.push(i % 2 ? 0.3 + r() * 0.25 : 0.65 + r() * 0.35);
          for (i = 0; i <= n; i++) { var hh = ctrl[i % n]; ly.pts.push([i / n * tw, H * hh]); if (i < n) ly.pts.push([(i + 0.5) / n * tw, H * (hh + ctrl[(i + 1) % n]) / 2 * (0.85 + r() * 0.2)]); }
        } else if (sp.kind === "mesa") {
          var ms = []; for (i = 0; i < 6; i++) ms.push([(i + r() * 0.6) / 6 * tw, tw * (0.04 + r() * 0.06), 0.45 + r() * 0.55]);
          for (x = 0; x <= tw; x += 6) {
            var best = 0.12;
            ms.forEach(function (m) { var d = Math.abs(x - m[0]); d = Math.min(d, tw - d); var e = d < m[1] ? 1 : d < m[1] * 1.35 ? 1 - (d - m[1]) / (m[1] * 0.35) : 0; best = Math.max(best, m[2] * e); });
            ly.pts.push([x, H * best]);
          }
        } else if (sp.kind === "trees" || sp.kind === "clouds" || sp.kind === "pines") {
          for (i = 0; i < sp.count; i++) {
            var bx = (i + r() * 0.8) / sp.count * tw, br = S.H * (sp.rmin + r() * (sp.rmax - sp.rmin));
            ly.blobs.push([bx, H * (0.4 + r() * 0.7), br]);
          }
        }
        return ly;
      });
    });
  }
  function drawLayer(ly, baseY, alpha) {
    if (ly.kind === "none" || alpha < 0.01) return;
    var off = -(S.camX * S.W * ly.par) - S.turn * S.W * ly.par * 6;
    off = ((off % ly.tw) + ly.tw) % ly.tw - ly.tw;
    var prof = ly.pts.length > 0, i, rep;
    ctx.globalAlpha = alpha;
    ctx.fillStyle = rgba(P[ly.key]);
    for (rep = 0; rep < 3; rep++) {
      var ox = off + rep * ly.tw;
      if (ox > S.W || ox + ly.tw < 0) continue;
      ctx.beginPath();
      if (prof) {
        ctx.moveTo(ox, baseY + 40);
        for (i = 0; i < ly.pts.length; i++) ctx.lineTo(ox + ly.pts[i][0], baseY - ly.pts[i][1]);
        ctx.lineTo(ox + ly.tw, baseY + 40); ctx.closePath();
      } else {
        ctx.rect(ox, baseY - 2, ly.tw, 60);
        for (var j = 0; j < ly.blobs.length; j++) {
          var b = ly.blobs[j], cx = ox + b[0], cy = baseY - b[1];
          if (ly.kind === "pines") {
            ctx.moveTo(cx - b[2] * 0.75, baseY + 2); ctx.lineTo(cx, cy - b[2] * 1.6); ctx.lineTo(cx + b[2] * 0.75, baseY + 2); ctx.closePath();
          } else {
            ctx.moveTo(cx + b[2], cy); ctx.arc(cx, cy, b[2], 0, Math.PI * 2);
            ctx.moveTo(cx + b[2] * 1.5, cy + b[2] * 0.5); ctx.arc(cx + b[2] * 0.8, cy + b[2] * 0.5, b[2] * 0.75, 0, Math.PI * 2);
            if (ly.kind === "clouds") { ctx.moveTo(cx - b[2] * 0.2, cy + b[2] * 0.4); ctx.arc(cx - b[2] * 0.9, cy + b[2] * 0.4, b[2] * 0.7, 0, Math.PI * 2); ctx.rect(cx - b[2] * 1.5, cy + b[2] * 0.4, b[2] * 3, b[1] + 4); }
            else ctx.rect(cx - b[2] * 0.12, cy, b[2] * 0.24, b[1] + 4);
          }
        }
      }
      ctx.fill();
      if (prof) { // viền sáng mảnh dọc sống núi
        ctx.strokeStyle = rgba(P.rim, 0.22); ctx.lineWidth = 1;
        ctx.beginPath(); for (i = 0; i < ly.pts.length; i++) { var px = ox + ly.pts[i][0], py = baseY - ly.pts[i][1]; if (i) ctx.lineTo(px, py); else ctx.moveTo(px, py); } ctx.stroke();
      }
    }
    ctx.globalAlpha = 1;
  }
  function drawLayers(ix) {
    [SW.ia, SW.ib].forEach(function (si, k) {
      var a = k ? SW.t : 1 - SW.t; if (a < 0.01 || (k && SW.ia === SW.ib)) return;
      var L = S.layers[SCENES[si].id]; if (!L) return;
      drawLayer(L[ix], S.hz + [6, 4, 3][ix], a);
    });
  }

  // ---------- Điểm nhấn ở chân trời ----------
  function horizonX(par, base) { var x = S.W * base - S.camX * S.W * par - S.turn * S.W * par * 6; return ((x % (S.W * 1.6)) + S.W * 1.6) % (S.W * 1.6) - S.W * 0.3; }
  function drawSpiritTree(a) { // cây thiêng: thân to, tán tròn, quả cầu sáng đập nhịp
    var x = horizonX(0.016, 0.7), by = S.hz + 2, h = S.H * 0.3, w = h * 0.12;
    ctx.globalAlpha = a; ctx.fillStyle = rgba(mix(P.far, P.near, 0.5));
    ctx.beginPath();
    ctx.moveTo(x - w * 1.4, by); ctx.quadraticCurveTo(x - w * 0.4, by - h * 0.3, x - w * 0.5, by - h * 0.7);
    ctx.lineTo(x + w * 0.5, by - h * 0.7); ctx.quadraticCurveTo(x + w * 0.4, by - h * 0.3, x + w * 1.4, by); ctx.closePath(); ctx.fill();
    ctx.beginPath();
    [[0, -0.86, 0.3], [-0.32, -0.74, 0.22], [0.33, -0.76, 0.24], [-0.15, -1.02, 0.2], [0.2, -1.0, 0.19], [-0.5, -0.66, 0.13], [0.52, -0.68, 0.14]].forEach(function (k) {
      var cx = x + k[0] * h, cy = by + k[1] * h, rr = k[2] * h; ctx.moveTo(cx + rr, cy); ctx.arc(cx, cy, rr, 0, Math.PI * 2);
    });
    ctx.fill(); ctx.globalAlpha = 1;
    var pulse = 0.8 + 0.2 * Math.sin(S.t * 1.6);
    ctx.globalCompositeOperation = "lighter";
    drawGlow(P.glow, x + h * 0.04, by - h * 0.8, h * 0.28 * pulse, 0.55 * a);
    drawGlow([255, 255, 255], x + h * 0.04, by - h * 0.8, h * 0.06, 0.9 * a);
    ctx.globalCompositeOperation = "source-over";
  }
  function drawFloatIsland(a) { // đảo bay giữa biển mây
    var x = horizonX(0.014, 0.68), y = S.hz - S.H * 0.15 + Math.sin(S.t * 0.6) * S.H * 0.01, w = S.H * 0.09;
    ctx.globalAlpha = a; ctx.fillStyle = rgba(mix(P.far, P.near, 0.6));
    ctx.beginPath(); ctx.moveTo(x - w, y); ctx.quadraticCurveTo(x - w * 0.5, y + w * 0.5, x - w * 0.1, y + w * 0.95); ctx.lineTo(x + w * 0.15, y + w * 0.7); ctx.quadraticCurveTo(x + w * 0.6, y + w * 0.45, x + w, y); ctx.closePath(); ctx.fill();
    ctx.fillStyle = rgba(mix(P.near, P.tree, 0.5));
    ctx.beginPath(); ctx.ellipse(x, y, w, w * 0.16, 0, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); [[-0.4, 0.3], [-0.05, 0.42], [0.35, 0.28]].forEach(function (k) { var cx = x + k[0] * w, cy = y - k[1] * w, rr = w * 0.22; ctx.moveTo(cx + rr, cy); ctx.arc(cx, cy, rr, 0, Math.PI * 2); ctx.rect(cx - rr * 0.1, cy, rr * 0.2, k[1] * w); }); ctx.fill();
    ctx.globalAlpha = 1;
    ctx.globalCompositeOperation = "lighter"; drawGlow(P.glow, x, y - w * 0.3, w * 0.8, 0.3 * a); ctx.globalCompositeOperation = "source-over";
  }
  function drawLighthouse(a) { // hải đăng trên đảo xa, đêm thì quét đèn
    var x = horizonX(0.012, 0.75), by = S.hz + 2, h = S.H * 0.14, w = h * 0.12;
    ctx.globalAlpha = a; ctx.fillStyle = rgba(mix(P.far, P.near, 0.4));
    ctx.beginPath(); ctx.ellipse(x, by, w * 4, h * 0.12, 0, Math.PI, 0); ctx.fill();
    ctx.fillStyle = rgba(mix(P.rim, P.far, 0.35));
    ctx.beginPath(); ctx.moveTo(x - w, by - h * 0.05); ctx.lineTo(x - w * 0.6, by - h); ctx.lineTo(x + w * 0.6, by - h); ctx.lineTo(x + w, by - h * 0.05); ctx.closePath(); ctx.fill();
    ctx.fillStyle = rgba(mix(P.accent, P.far, 0.3));
    [0.3, 0.62].forEach(function (k) { ctx.fillRect(x - w * (1 - k * 0.4), by - h * (k + 0.1), w * 2 * (1 - k * 0.4), h * 0.1); });
    ctx.fillRect(x - w * 0.7, by - h * 1.12, w * 1.4, h * 0.12);
    ctx.globalAlpha = 1;
    var night = clamp(P.stars, 0, 1), bx = x, byy = by - h * 1.06;
    ctx.globalCompositeOperation = "lighter";
    drawGlow([255, 240, 190], bx, byy, h * (0.18 + 0.25 * night), (0.4 + 0.6 * night) * a);
    if (night > 0.2) {
      var ang = S.t * 1.2, len = S.W * 0.35, g = ctx.createLinearGradient(bx, byy, bx + Math.cos(ang) * len, byy);
      g.addColorStop(0, "rgba(255,240,190," + (0.28 * night * a) + ")"); g.addColorStop(1, "rgba(255,240,190,0)");
      ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(bx, byy);
      var dir = Math.cos(ang) >= 0 ? 1 : -1, spread = h * 0.25 * (0.4 + Math.abs(Math.sin(ang)));
      ctx.lineTo(bx + dir * len, byy - spread); ctx.lineTo(bx + dir * len, byy + spread); ctx.closePath(); ctx.fill();
    }
    ctx.globalCompositeOperation = "source-over";
  }
  function drawAurora(a) { // cực quang trên núi tuyết về đêm
    if (a < 0.02) return;
    ctx.globalCompositeOperation = "lighter";
    for (var i = 0; i < 2; i++) {
      var col = i ? [170, 120, 255] : [90, 255, 170], top = S.hz * (0.12 + i * 0.12), hb = S.hz * 0.3;
      var g = ctx.createLinearGradient(0, top, 0, top + hb + S.hz * 0.1);
      g.addColorStop(0, rgba(col, 0)); g.addColorStop(0.35, rgba(col, 0.22 * a)); g.addColorStop(1, rgba(col, 0));
      ctx.fillStyle = g; ctx.beginPath();
      var x, pts = [];
      for (x = -20; x <= S.W + 20; x += 24) pts.push([x, top + Math.sin(x * 0.006 + S.t * 0.35 + i * 2) * S.hz * 0.07 + Math.sin(x * 0.017 + S.t * 0.6) * S.hz * 0.025]);
      ctx.moveTo(pts[0][0], pts[0][1]); pts.forEach(function (p) { ctx.lineTo(p[0], p[1]); });
      for (var k = pts.length - 1; k >= 0; k--) ctx.lineTo(pts[k][0], pts[k][1] + hb);
      ctx.closePath(); ctx.fill();
    }
    ctx.globalCompositeOperation = "source-over";
  }

  // ---------- Mặt trời, mặt trăng theo giờ ----------
  function drawSunMoon() {
    var p = ((S.tod % 4) + 4) % 4, W = S.W, H = S.H, sh = -S.camX * W * 0.006 - S.turn * W * 0.03;
    var ps = p > 3.4 ? p - 4 : p, a = (ps + 0.6) / 3.0;
    ctx.globalCompositeOperation = "lighter";
    if (a > 0 && a < 1) { // mặt trời mọc bên trái, đứng bóng giữa trưa, lặn bên phải
      var e = Math.sin(Math.PI * a), vis = clamp(e * 3, 0, 1), sx = W * (0.12 + 0.76 * a) + sh, sy = S.hz - S.hz * 0.82 * e + H * 0.02;
      drawGlow(P.sun, sx, sy, H * 0.42, 0.5 * vis);
      drawGlow(P.sun, sx, sy, H * 0.07, 0.95 * vis);
      for (var rI = 0; rI < 4; rI++) {
        var rx = W * (0.15 + rI * 0.24) + Math.sin(S.t * 0.15 + rI) * 30, rw = W * 0.05 + rI * 12;
        var rg = ctx.createLinearGradient(0, 0, 0, S.hz + H * 0.2);
        rg.addColorStop(0, rgba(P.sun, 0.06 * vis)); rg.addColorStop(1, rgba(P.sun, 0));
        ctx.fillStyle = rg; ctx.beginPath();
        ctx.moveTo(rx, -10); ctx.lineTo(rx + rw, -10); ctx.lineTo(rx + rw * 2.6 + 120, S.hz + H * 0.2); ctx.lineTo(rx + 120, S.hz + H * 0.2); ctx.closePath(); ctx.fill();
      }
    }
    var pm = p < 1 ? p + 4 : p, b = (pm - 2.2) / 2.2;
    if (b > 0 && b < 1) {
      var em = Math.sin(Math.PI * b), mv = clamp(em * 3, 0, 1), mx = W * (0.18 + 0.64 * b) + sh, my = S.hz - S.hz * 0.72 * em + H * 0.03, mr = H * 0.045;
      drawGlow([220, 230, 255], mx, my, H * 0.25, 0.35 * mv);
      ctx.globalCompositeOperation = "source-over";
      ctx.globalAlpha = mv; ctx.fillStyle = "#f4f6ff"; ctx.beginPath(); ctx.arc(mx, my, mr, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = "rgba(180,190,225,0.5)"; ctx.beginPath(); ctx.arc(mx - mr * 0.3, my - mr * 0.2, mr * 0.22, 0, Math.PI * 2); ctx.arc(mx + mr * 0.35, my + mr * 0.25, mr * 0.15, 0, Math.PI * 2); ctx.fill();
      ctx.globalAlpha = 1;
    }
    ctx.globalCompositeOperation = "source-over";
  }

  // ---------- Chiếu 3D ----------
  function curveX(z) { return S.curve * z * z * 0.0022; }
  function proj(x, y, z) {
    var s = S.f / z;
    return { x: S.W / 2 + (x + curveX(z) - S.camX) * s, y: S.hz + (CAM_H - y) * s * S.vy, s: s };
  }
  function fogAmt(z) { return clamp((z - 6) / (FAR - 10), 0, 1); }
  function fadeIn(z) { return clamp((FAR - z) / 14, 0, 1); }

  // ---------- Đồ trang trí hai bên đường (theo cảnh) ----------
  function side() { return Math.random() < 0.5 ? -1 : 1; }
  function spawnDecor(d) {
    var sc = SCENES[sceneIx(S.bioTarget)].id, H = PATH_HALF, push = function (o) { o.d = o.d || d; o.seed = Math.random() * 1000; S.decor.push(o); };
    if (sc === "forest") {
      if (Math.random() < 0.62) push({ type: "tree", x: side() * (H + 2 + Math.random() * Math.random() * 10), h: rnd(5, 10), pods: Math.random() < 0.6 });
      if (Math.random() < 0.55) push({ type: "shroom", d: d + rnd(0, 1), x: side() * (H + rnd(0.25, 1.6)), h: rnd(0.25, 0.6) });
      if (Math.random() < 0.7) push({ type: "grass", d: d + rnd(0, 1), x: side() * (H + rnd(0.05, 0.5)), h: rnd(0.3, 0.7) });
    } else if (sc === "sky") {
      if (Math.random() < 0.75) push({ type: "puff", x: side() * (H + 1.2 + Math.random() * Math.random() * 10), y: rnd(-1.8, 0.3), h: rnd(1.2, 2.6) });
      if (Math.random() < 0.45) push({ type: "puff", d: d + rnd(0, 1), x: side() * (H + rnd(0.3, 1.5)), y: rnd(-0.9, -0.3), h: rnd(0.4, 0.8) });
      if (Math.random() < 0.035) push({ type: "balloon", x: side() * rnd(6, 14), y: rnd(3, 6.5), h: rnd(0.8, 1.2) });
    } else if (sc === "sea") {
      if (Math.random() < 0.35) push({ type: "rock", x: side() * (H + rnd(1, 7)), h: rnd(0.4, 1.4) });
      if (Math.random() < 0.22) push({ type: "buoy", d: d + rnd(0, 1), x: side() * (H + rnd(0.4, 1.2)), h: 0.8 });
      if (Math.random() < 0.1) push({ type: "sail", x: side() * rnd(9, 20), h: rnd(1.5, 2.5) });
    } else if (sc === "desert") {
      if (Math.random() < 0.45) push({ type: "cactus", x: side() * (H + rnd(1, 8)), h: rnd(1.2, 2.6) });
      if (Math.random() < 0.3) push({ type: "rock", d: d + rnd(0, 1), x: side() * (H + rnd(0.6, 5)), h: rnd(0.3, 0.9) });
      if (Math.random() < 0.4) push({ type: "grass", d: d + rnd(0, 1), x: side() * (H + rnd(0.05, 0.6)), h: rnd(0.25, 0.5) });
    } else {
      if (Math.random() < 0.75) push({ type: "pine", x: side() * (H + 1.2 + Math.random() * Math.random() * 10), h: rnd(2.5, 6) });
      if (Math.random() < 0.4) push({ type: "mound", d: d + rnd(0, 1), x: side() * (H + rnd(0.3, 2)), h: rnd(0.3, 0.7) });
      if (Math.random() < 0.25) push({ type: "crystal", d: d + rnd(0, 1), x: side() * (H + rnd(0.3, 1.4)), h: rnd(0.4, 0.8) });
    }
  }
  function updateDecor(dt) {
    while (S.nextDecor < S.dist + FAR) { spawnDecor(S.nextDecor); S.nextDecor += rnd(1.0, 2.4); }
    for (var i = S.decor.length - 1; i >= 0; i--) if (S.decor[i].d - S.dist < 0.4) S.decor.splice(i, 1);
    while (S.motes.length < 70) S.motes.push({ x: rnd(-14, 14), y: rnd(0.3, 6), d: S.dist + rnd(2, FAR), ph: Math.random() * 6.3, sp: rnd(0.4, 1.2) });
    var snow = sceneW("snow") > 0.5, dust = sceneW("desert") > 0.5;
    for (var j = S.motes.length - 1; j >= 0; j--) {
      var m = S.motes[j];
      if (dt) { if (snow) { m.y -= dt * 0.7 * m.sp; if (m.y < 0) m.y = 6; } if (dust) { m.x += dt * 1.4 * m.sp; if (m.x > 14) m.x = -14; } }
      if (m.d - S.dist < 0.5) { m.d = S.dist + FAR - rnd(0, 6); m.x = rnd(-14, 14); m.y = rnd(0.3, 6); }
    }
  }
  function decorAlpha(z) { return fadeIn(z) * clamp((z - 2.2) / 5, 0, 1); }
  function drawTree(o, z) {
    var fa = fogAmt(z), col = mix(P.tree, P.fog, fa * 0.85), a = decorAlpha(z);
    var b = proj(o.x, 0, z), bx = b.x, by = b.y, s = b.s;
    var h = o.h * s * S.vy, w = 0.32 * s, sway = Math.sin(S.t * 0.7 + o.seed) * 0.04 * h;
    ctx.globalAlpha = a; ctx.fillStyle = rgba(col);
    ctx.beginPath();
    ctx.moveTo(bx - w * 1.5, by); ctx.quadraticCurveTo(bx - w * 0.3, by - h * 0.35, bx - w * 0.45 + sway, by - h * 0.78);
    ctx.lineTo(bx + w * 0.45 + sway, by - h * 0.78); ctx.quadraticCurveTo(bx + w * 0.3, by - h * 0.35, bx + w * 1.5, by); ctx.closePath();
    var r = seeded(o.seed | 0), cx = bx + sway, cy = by - h * 0.82, blobs = [];
    for (var i = 0; i < 5; i++) {
      var bxx = cx + (r() - 0.5) * h * 0.42, byy = cy + (r() - 0.6) * h * 0.25, rr = h * (0.11 + r() * 0.1);
      blobs.push([bxx, byy, rr]); ctx.moveTo(bxx + rr, byy); ctx.arc(bxx, byy, rr, 0, Math.PI * 2);
    }
    ctx.fill();
    var toward = o.x < 0 ? 1 : -1;
    ctx.strokeStyle = rgba(P.rim, 0.5 * (1 - fa) * a); ctx.lineWidth = Math.max(1, s * 0.05);
    ctx.beginPath();
    blobs.forEach(function (k) {
      var a0 = toward > 0 ? -1.2 : Math.PI + 0.2, a1 = toward > 0 ? -0.2 : Math.PI + 1.2;
      ctx.moveTo(k[0] + Math.cos(a0) * k[2], k[1] + Math.sin(a0) * k[2]); ctx.arc(k[0], k[1], k[2], a0, a1);
    });
    ctx.stroke(); ctx.globalAlpha = 1;
    if (o.pods && fa < 0.9) {
      ctx.globalCompositeOperation = "lighter";
      for (var p = 0; p < 3; p++) {
        var k = blobs[p], px = k[0] + (p - 1) * k[2] * 0.4, py = k[1] + k[2] * 0.9 + Math.sin(S.t * 2 + o.seed + p) * s * 0.04;
        ctx.strokeStyle = rgba(P.glow, 0.25 * a); ctx.lineWidth = 1;
        ctx.beginPath(); ctx.moveTo(px, k[1] + k[2] * 0.4); ctx.lineTo(px, py); ctx.stroke();
        drawGlow(p === 1 ? P.accent : P.glow, px, py, s * 0.28, (1 - fa) * a * (0.7 + 0.3 * Math.sin(S.t * 3 + p + o.seed)));
      }
      ctx.globalCompositeOperation = "source-over";
    }
  }
  function drawShroom(o, z) {
    var fa = fogAmt(z), a = fadeIn(z), b = proj(o.x, 0, z), s = b.s, h = o.h * s, bx = b.x, by = b.y;
    ctx.globalAlpha = a; ctx.fillStyle = rgba(mix(P.tree, P.fog, fa * 0.6));
    ctx.fillRect(bx - h * 0.08, by - h, h * 0.16, h);
    ctx.fillStyle = rgba(mix(P.glow, P.fog, fa * 0.7), 0.95);
    ctx.beginPath(); ctx.ellipse(bx, by - h, h * 0.42, h * 0.24, 0, Math.PI, 0); ctx.fill();
    ctx.globalAlpha = 1;
    ctx.globalCompositeOperation = "lighter";
    drawGlow(P.glow, bx, by - h * 1.05, h * 1.6, 0.55 * (1 - fa) * a * (0.75 + 0.25 * Math.sin(S.t * 2.2 + o.seed)));
    ctx.globalCompositeOperation = "source-over";
  }
  function drawGrass(o, z) {
    var fa = fogAmt(z), a = fadeIn(z) * (1 - fa), b = proj(o.x, 0, z), s = b.s, h = o.h * s, bx = b.x, by = b.y;
    if (a < 0.02) return;
    ctx.strokeStyle = rgba(mix(P.path, P.rim, 0.5), 0.55 * a); ctx.lineWidth = Math.max(1, s * 0.025);
    ctx.beginPath();
    for (var i = -2; i <= 2; i++) {
      var sw = Math.sin(S.t * 1.8 + o.seed + i) * h * 0.12;
      ctx.moveTo(bx + i * s * 0.05, by);
      ctx.quadraticCurveTo(bx + i * s * 0.09, by - h * 0.6, bx + i * s * 0.16 + sw, by - h * (0.75 + 0.07 * Math.abs(i % 2)));
    }
    ctx.stroke();
  }
  function drawPuff(o, z) { // cụm mây bông
    var fa = fogAmt(z), a = decorAlpha(z), b = proj(o.x, o.y, z), R = o.h * b.s, r = seeded(o.seed | 0);
    if (a < 0.02) return;
    var cc = mix(mix(P.fog, [255, 255, 255], 0.15), P.tree, sceneW("sky")); // ngoài biển mây thì mây lấy màu sương
    ctx.globalAlpha = a * 0.95; ctx.fillStyle = rgba(mix(cc, P.fog, fa * 0.7));
    ctx.beginPath();
    var parts = [[0, 0, 1]];
    for (var i = 0; i < 4; i++) parts.push([(r() - 0.5) * 2.2, (r() - 0.2) * 0.5, 0.45 + r() * 0.4]);
    parts.forEach(function (k) { var cx = b.x + k[0] * R, cy = b.y + k[1] * R, rr = k[2] * R * 0.7; ctx.moveTo(cx + rr, cy); ctx.arc(cx, cy, rr, 0, Math.PI * 2); });
    ctx.fill();
    ctx.strokeStyle = rgba(P.rim, 0.35 * (1 - fa)); ctx.lineWidth = Math.max(1, b.s * 0.04);
    ctx.beginPath(); ctx.arc(b.x, b.y, R * 0.7, -2.6, -0.5); ctx.stroke();
    ctx.globalAlpha = 1;
  }
  var BALLOON_COLS = [[255, 106, 120], [255, 210, 90], [106, 208, 255], [160, 130, 255], [110, 230, 150]];
  function drawBalloon(o, z) { // khinh khí cầu nhiều màu
    var fa = fogAmt(z), a = decorAlpha(z) * (1 - fa * 0.6), b = proj(o.x, o.y + Math.sin(S.t * 0.8 + o.seed) * 0.15, z), R = o.h * b.s;
    if (a < 0.02) return;
    var c1 = BALLOON_COLS[(o.seed | 0) % 5], c2 = BALLOON_COLS[((o.seed | 0) + 2) % 5];
    ctx.globalAlpha = a;
    ctx.fillStyle = rgba(mix(c1, P.fog, fa * 0.6)); ctx.beginPath(); ctx.ellipse(b.x, b.y, R * 0.8, R, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = rgba(mix(c2, P.fog, fa * 0.6)); ctx.beginPath(); ctx.ellipse(b.x, b.y, R * 0.32, R, 0, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = rgba([80, 60, 50], 0.8); ctx.lineWidth = Math.max(1, b.s * 0.02);
    ctx.beginPath(); ctx.moveTo(b.x - R * 0.4, b.y + R * 0.85); ctx.lineTo(b.x - R * 0.18, b.y + R * 1.3); ctx.moveTo(b.x + R * 0.4, b.y + R * 0.85); ctx.lineTo(b.x + R * 0.18, b.y + R * 1.3); ctx.stroke();
    ctx.fillStyle = "#8a5a3a"; ctx.fillRect(b.x - R * 0.2, b.y + R * 1.28, R * 0.4, R * 0.25);
    ctx.globalAlpha = 1;
  }
  function drawRock(o, z) {
    var fa = fogAmt(z), a = decorAlpha(z), b = proj(o.x, 0, z), h = o.h * b.s, r = seeded(o.seed | 0);
    ctx.globalAlpha = a; ctx.fillStyle = rgba(mix(P.tree, P.fog, fa * 0.8));
    ctx.beginPath(); ctx.moveTo(b.x - h, b.y);
    for (var i = 0; i <= 6; i++) { var u = i / 6, ang = Math.PI * (1 - u); ctx.lineTo(b.x + Math.cos(ang) * h * (0.85 + r() * 0.3), b.y - Math.sin(ang) * h * (0.6 + r() * 0.35)); }
    ctx.closePath(); ctx.fill();
    ctx.strokeStyle = rgba(P.rim, 0.35 * (1 - fa) * a); ctx.lineWidth = Math.max(1, b.s * 0.03);
    ctx.beginPath(); ctx.arc(b.x, b.y, h * 0.75, Math.PI * 1.15, Math.PI * 1.6); ctx.stroke();
    ctx.globalAlpha = 1;
  }
  function drawBuoy(o, z) { // phao tiêu phát sáng
    var fa = fogAmt(z), a = decorAlpha(z), bob = Math.sin(S.t * 2 + o.seed) * 0.06, b = proj(o.x, bob, z), t = proj(o.x, 0.8 + bob, z), w = b.s * 0.12;
    ctx.globalAlpha = a;
    ctx.fillStyle = rgba(mix([255, 90, 90], P.fog, fa * 0.6)); ctx.fillRect(b.x - w, t.y, w * 2, b.y - t.y);
    ctx.fillStyle = rgba(mix([255, 255, 255], P.fog, fa * 0.6)); ctx.fillRect(b.x - w, t.y + (b.y - t.y) * 0.4, w * 2, (b.y - t.y) * 0.2);
    ctx.globalAlpha = 1;
    ctx.globalCompositeOperation = "lighter";
    drawGlow(P.accent, t.x, t.y, b.s * 0.5, (1 - fa) * a * (0.5 + 0.5 * Math.sin(S.t * 3 + o.seed)));
    ctx.globalCompositeOperation = "source-over";
  }
  function drawSail(o, z) { // thuyền buồm xa
    var fa = fogAmt(z), a = decorAlpha(z) * (1 - fa * 0.5), b = proj(o.x, Math.sin(S.t + o.seed) * 0.05, z), h = o.h * b.s;
    ctx.globalAlpha = a; ctx.fillStyle = rgba(mix(P.tree, P.fog, fa * 0.6));
    ctx.beginPath(); ctx.moveTo(b.x - h * 0.6, b.y - h * 0.12); ctx.lineTo(b.x + h * 0.6, b.y - h * 0.12); ctx.lineTo(b.x + h * 0.4, b.y); ctx.lineTo(b.x - h * 0.4, b.y); ctx.closePath(); ctx.fill();
    ctx.fillStyle = rgba(mix(P.rim, P.fog, 0.3 + fa * 0.5));
    ctx.beginPath(); ctx.moveTo(b.x, b.y - h * 0.15); ctx.lineTo(b.x, b.y - h * 1.1); ctx.lineTo(b.x + h * 0.5, b.y - h * 0.2); ctx.closePath(); ctx.fill();
    ctx.beginPath(); ctx.moveTo(b.x - h * 0.04, b.y - h * 0.2); ctx.lineTo(b.x - h * 0.04, b.y - h * 0.85); ctx.lineTo(b.x - h * 0.38, b.y - h * 0.2); ctx.closePath(); ctx.fill();
    ctx.globalAlpha = 1;
  }
  function drawCactus(o, z) {
    var fa = fogAmt(z), a = decorAlpha(z), b = proj(o.x, 0, z), s = b.s, h = o.h * s * S.vy, w = 0.18 * s, col = rgba(mix(P.tree, P.fog, fa * 0.8));
    ctx.globalAlpha = a; ctx.strokeStyle = col; ctx.lineCap = "round"; ctx.lineJoin = "round";
    ctx.lineWidth = w * 2; ctx.beginPath(); ctx.moveTo(b.x, b.y); ctx.lineTo(b.x, b.y - h); ctx.stroke();
    ctx.lineWidth = w * 1.3; ctx.beginPath();
    ctx.moveTo(b.x, b.y - h * 0.45); ctx.lineTo(b.x - w * 2.4, b.y - h * 0.45); ctx.lineTo(b.x - w * 2.4, b.y - h * 0.75);
    ctx.moveTo(b.x, b.y - h * 0.6); ctx.lineTo(b.x + w * 2.2, b.y - h * 0.6); ctx.lineTo(b.x + w * 2.2, b.y - h * 0.85); ctx.stroke();
    ctx.strokeStyle = rgba(P.rim, 0.35 * (1 - fa)); ctx.lineWidth = Math.max(1, s * 0.03);
    var sx = o.x < 0 ? w * 0.7 : -w * 0.7; ctx.beginPath(); ctx.moveTo(b.x + sx, b.y - h * 0.05); ctx.lineTo(b.x + sx, b.y - h * 0.95); ctx.stroke();
    ctx.lineCap = "butt"; ctx.globalAlpha = 1;
  }
  function drawPine(o, z) { // thông phủ tuyết
    var fa = fogAmt(z), a = decorAlpha(z), b = proj(o.x, 0, z), s = b.s, h = o.h * s * S.vy, col = mix(P.tree, P.fog, fa * 0.85), snow = mix(mix(P.rim, [255, 255, 255], 0.5), P.fog, fa * 0.6);
    ctx.globalAlpha = a; ctx.fillStyle = rgba(col);
    ctx.fillRect(b.x - s * 0.08, b.y - h * 0.2, s * 0.16, h * 0.2);
    for (var i = 0; i < 3; i++) {
      var yb = b.y - h * (0.15 + i * 0.26), yt = yb - h * 0.42, hw = h * (0.3 - i * 0.07);
      ctx.fillStyle = rgba(col); ctx.beginPath(); ctx.moveTo(b.x - hw, yb); ctx.lineTo(b.x, yt); ctx.lineTo(b.x + hw, yb); ctx.closePath(); ctx.fill();
      ctx.fillStyle = rgba(snow, 0.9); ctx.beginPath(); ctx.moveTo(b.x - hw * 0.35, yt + h * 0.15); ctx.lineTo(b.x, yt); ctx.lineTo(b.x + hw * 0.35, yt + h * 0.15); ctx.closePath(); ctx.fill();
    }
    ctx.globalAlpha = 1;
  }
  function drawMound(o, z) {
    var fa = fogAmt(z), a = decorAlpha(z), b = proj(o.x, 0, z), h = o.h * b.s;
    ctx.globalAlpha = a; ctx.fillStyle = rgba(mix(mix(P.ground, [255, 255, 255], 0.35), P.fog, fa * 0.6));
    ctx.beginPath(); ctx.ellipse(b.x, b.y, h * 1.6, h * 0.7, 0, Math.PI, 0); ctx.fill();
    ctx.strokeStyle = rgba(P.rim, 0.4 * (1 - fa)); ctx.lineWidth = 1; ctx.beginPath(); ctx.ellipse(b.x, b.y, h * 1.6, h * 0.7, 0, Math.PI * 1.1, Math.PI * 1.6); ctx.stroke();
    ctx.globalAlpha = 1;
  }
  function drawCrystal(o, z) { // tinh thể băng phát sáng
    var fa = fogAmt(z), a = decorAlpha(z), b = proj(o.x, 0, z), h = o.h * b.s * S.vy, w = h * 0.25;
    ctx.globalAlpha = a; ctx.fillStyle = rgba(mix(P.glow, P.fog, fa * 0.5), 0.75);
    ctx.beginPath(); ctx.moveTo(b.x, b.y - h); ctx.lineTo(b.x + w, b.y - h * 0.4); ctx.lineTo(b.x + w * 0.5, b.y); ctx.lineTo(b.x - w * 0.5, b.y); ctx.lineTo(b.x - w, b.y - h * 0.4); ctx.closePath(); ctx.fill();
    ctx.globalAlpha = 1;
    ctx.globalCompositeOperation = "lighter";
    drawGlow(P.glow, b.x, b.y - h * 0.5, h * 1.2, 0.5 * (1 - fa) * a * (0.7 + 0.3 * Math.sin(S.t * 2 + o.seed)));
    ctx.globalCompositeOperation = "source-over";
  }
  var DRAW_DECOR = { tree: drawTree, shroom: drawShroom, grass: drawGrass, puff: drawPuff, balloon: drawBalloon, rock: drawRock, buoy: drawBuoy,
    sail: drawSail, cactus: drawCactus, pine: drawPine, mound: drawMound, crystal: drawCrystal };

  // ---------- Đường bay ánh sáng ----------
  function drawPath() {
    var zs = [], z, step;
    for (z = FAR; z > 1.2; z -= step) { zs.push(z); step = z > 30 ? 4 : z > 12 ? 2 : 1; }
    zs.push(1.2);
    ctx.beginPath();
    zs.forEach(function (zz, i) { var p = proj(-PATH_HALF, 0, zz); if (i) ctx.lineTo(p.x, p.y); else ctx.moveTo(p.x, p.y); });
    for (var i = zs.length - 1; i >= 0; i--) { var p = proj(PATH_HALF, 0, zs[i]); ctx.lineTo(p.x, p.y); }
    ctx.closePath();
    var g = ctx.createLinearGradient(0, S.hz, 0, S.H), dark = mix(P.ground, [0, 0, 0], 0.55);
    g.addColorStop(0, rgba(dark, 0)); g.addColorStop(0.15, rgba(dark, 0.12)); g.addColorStop(1, rgba(dark, 0.22));
    ctx.fillStyle = g; ctx.fill();
    g = ctx.createLinearGradient(0, S.hz, 0, S.H);
    g.addColorStop(0, rgba(P.path, 0.0)); g.addColorStop(0.1, rgba(P.path, 0.07)); g.addColorStop(1, rgba(P.path, 0.13));
    ctx.fillStyle = g; ctx.fill();
    [-PATH_HALF, PATH_HALF].forEach(function (ex) {
      for (var pass = 0; pass < 3; pass++) {
        ctx.beginPath();
        zs.forEach(function (zz, k) { var p = proj(ex + Math.sin((S.dist + zz) * 0.6) * 0.06, 0.02, zz); if (k) ctx.lineTo(p.x, p.y); else ctx.moveTo(p.x, p.y); });
        if (pass === 0) { ctx.globalCompositeOperation = "source-over"; ctx.strokeStyle = rgba(dark, 0.35); ctx.lineWidth = 4; }
        else { ctx.globalCompositeOperation = "lighter"; ctx.strokeStyle = rgba(P.path, pass === 2 ? 0.7 : 0.16); ctx.lineWidth = pass === 2 ? 1.5 : 7; }
        ctx.stroke();
      }
    });
    // chấm sáng chia làn, trôi theo quãng bay
    var start = Math.ceil((S.dist + 1.5) / 1.6) * 1.6, dot = mix(P.accent, dark, 0.15);
    for (var d = start; d < S.dist + FAR * 0.8; d += 1.6) {
      var zz = d - S.dist, fa = fogAmt(zz);
      for (var k = 0; k < NL - 1; k++) {
        var q = proj((LANES[k] + LANES[k + 1]) / 2, 0.02, zz);
        ctx.globalCompositeOperation = "source-over"; ctx.fillStyle = rgba(dot, (1 - fa) * 0.45);
        ctx.beginPath(); ctx.arc(q.x, q.y, Math.max(0.8, q.s * 0.05), 0, Math.PI * 2); ctx.fill();
        ctx.globalCompositeOperation = "lighter"; drawGlow(P.path, q.x, q.y, q.s * 0.22, (1 - fa) * 0.6);
      }
    }
    ctx.globalCompositeOperation = "source-over";
  }

  // ---------- Cổng ánh sáng ----------
  function roundRect(x, y, w, h, r) {
    ctx.beginPath(); ctx.moveTo(x + r, y); ctx.lineTo(x + w - r, y); ctx.quadraticCurveTo(x + w, y, x + w, y + r);
    ctx.lineTo(x + w, y + h - r); ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h); ctx.lineTo(x + r, y + h);
    ctx.quadraticCurveTo(x, y + h, x, y + h - r); ctx.lineTo(x, y + r); ctx.quadraticCurveTo(x, y, x + r, y); ctx.closePath();
  }
  var FONT = "Quicksand, 'Segoe UI', sans-serif", EMOJI_FONT = "'Segoe UI Emoji','Apple Color Emoji','Noto Color Emoji',sans-serif";
  function drawGate(g, z) {
    var LN = g.lx || LANES, PW = g.pw || PLATE_W; // mỗi cổng giữ số làn lúc sinh ra (Bay mãi có thể đổi số làn giữa ván)
    var a = fadeIn(z) * clamp((z - 2.4) / (Z_PLAYER - 2.4), 0, 1), fa = fogAmt(z), W = (g.half || PATH_HALF) - 0.15, i, p;
    if (a < 0.02) return;
    var col = g.result === "ok" ? [255, 226, 150] : g.result === "bad" ? [255, 140, 170] : P.rim, s0 = proj(0, 0, z).s;
    for (var pass = 0; pass < 3; pass++) {
      ctx.beginPath();
      for (i = 0; i <= 24; i++) {
        var u = i / 24 * 2 - 1, x = u * W, y = 3.9 + 0.9 * (1 - u * u);
        if (i === 0) { p = proj(-W, 0, z); ctx.moveTo(p.x, p.y); }
        p = proj(x, y, z); ctx.lineTo(p.x, p.y);
      }
      p = proj(W, 0, z); ctx.lineTo(p.x, p.y);
      if (pass === 0) { ctx.globalCompositeOperation = "source-over"; ctx.strokeStyle = "rgba(10,14,40," + (0.25 * a) + ")"; ctx.lineWidth = Math.max(2, s0 * 0.09); }
      else { ctx.globalCompositeOperation = "lighter"; ctx.strokeStyle = rgba(col, (pass === 2 ? 0.85 : 0.18) * a * (1 - fa * 0.6)); ctx.lineWidth = pass === 2 ? Math.max(1.2, s0 * 0.05) : Math.max(4, s0 * 0.22); }
      ctx.stroke();
    }
    for (i = 0; i < 7; i++) {
      var uu = i / 6 * 2 - 1, q = proj(uu * W, 3.9 + 0.9 * (1 - uu * uu), z);
      drawGlow(i % 3 === 1 ? P.accent : col, q.x, q.y, q.s * 0.35, a * (0.6 + 0.4 * Math.sin(S.t * 3 + i)));
    }
    ctx.globalCompositeOperation = "source-over";
    for (i = 0; i < LN.length; i++) {
      var c = proj(LN[i], PLATE_Y, z), s = c.s, w = PW * s, h = PLATE_H * s;
      var top = proj(LN[i], 3.9 + 0.9 * (1 - Math.pow(LN[i] / W, 2)), z), gone = g.off.indexOf(i) >= 0;
      var state = g.result ? (i === g.correct ? "ok" : i === g.chosen ? "bad" : "dim") : gone ? "dim" : "idle";
      var pc = state === "ok" ? [255, 226, 150] : state === "bad" ? [255, 130, 160] : P.rim;
      var al = a * (state === "dim" ? 0.35 : 1);
      ctx.strokeStyle = rgba(pc, 0.35 * al); ctx.lineWidth = 1;
      ctx.beginPath(); ctx.moveTo(c.x - w * 0.3, top.y); ctx.lineTo(c.x - w * 0.3, c.y - h / 2); ctx.moveTo(c.x + w * 0.3, top.y); ctx.lineTo(c.x + w * 0.3, c.y - h / 2); ctx.stroke();
      roundRect(c.x - w / 2, c.y - h / 2, w, h, h * 0.45);
      ctx.fillStyle = state === "ok" ? "rgba(70,45,10," + (0.78 * al) + ")" : "rgba(6,12,30," + (0.72 * al) + ")";
      ctx.fill();
      ctx.strokeStyle = rgba(pc, 0.95 * al); ctx.lineWidth = Math.max(1, s * 0.035); ctx.stroke();
      if (state !== "idle" && state !== "dim" || g.hot === i && !g.result) {
        ctx.globalCompositeOperation = "lighter";
        drawGlow(pc, c.x, c.y, w * 0.7, (state === "ok" ? 0.45 : 0.22) * al);
        ctx.globalCompositeOperation = "source-over";
      }
      // chữ: cụm từ dài thì xuống hai dòng
      var txt = g.labels[i], fs = PLATE_H * 0.5 * s, maxW = w * 0.88, lines = [txt];
      ctx.font = "700 " + fs.toFixed(1) + "px " + FONT;
      var tw = ctx.measureText(txt).width;
      if (tw > maxW && txt.indexOf(" ") > 0) {
        var ws = txt.split(" "), bestI = 1, bestD = 1e9;
        for (var k = 1; k < ws.length; k++) { var d1 = Math.abs(ctx.measureText(ws.slice(0, k).join(" ")).width - ctx.measureText(ws.slice(k).join(" ")).width); if (d1 < bestD) { bestD = d1; bestI = k; } }
        lines = [ws.slice(0, bestI).join(" "), ws.slice(bestI).join(" ")];
        fs = Math.min(fs, PLATE_H * 0.42 * s);
        ctx.font = "700 " + fs.toFixed(1) + "px " + FONT;
        tw = Math.max(ctx.measureText(lines[0]).width, ctx.measureText(lines[1]).width);
      }
      if (tw > maxW) { fs *= maxW / tw; ctx.font = "700 " + fs.toFixed(1) + "px " + FONT; }
      if (fs < 4) continue;
      ctx.fillStyle = state === "ok" ? "rgba(255,240,200," + al + ")" : "rgba(240,250,255," + al + ")";
      ctx.textAlign = "center"; ctx.textBaseline = "middle";
      if (lines.length === 1) ctx.fillText(txt, c.x, c.y + fs * 0.04);
      else { ctx.fillText(lines[0], c.x, c.y - fs * 0.52); ctx.fillText(lines[1], c.x, c.y + fs * 0.6); }
      if (gone && !g.result) { ctx.strokeStyle = "rgba(255,150,170," + (0.8 * a) + ")"; ctx.lineWidth = Math.max(1.5, s * 0.05); ctx.beginPath(); ctx.moveTo(c.x - w * 0.36, c.y - h * 0.28); ctx.lineTo(c.x + w * 0.36, c.y + h * 0.28); ctx.stroke(); }
    }
  }

  // ---------- Vật phẩm và vật cản trên đường bay ----------
  var THINGS = {
    star: { col: [255, 226, 150] }, gem: { col: [140, 225, 255] }, storm: { col: [180, 120, 255] },
    shield: { col: [140, 255, 200], icon: "🛡️", name: "Khiên sáng" }, magnet: { col: [255, 150, 150], icon: "🧲", name: "Nam châm" },
    double: { col: [255, 200, 90], icon: "×2", name: "Nhân đôi điểm" }, clock: { col: [170, 200, 255], icon: "⏳", name: "Bay chậm" },
    hint: { col: [255, 240, 140], icon: "💡", name: "Gợi ý" }, heart: { col: [255, 140, 180], icon: "💖", name: "Thêm cánh sáng" }
  };
  function starPath(cx, cy, R, rot) { ctx.beginPath(); for (var i = 0; i < 10; i++) { var a = rot + i * Math.PI / 5 - Math.PI / 2, rr = i % 2 ? R * 0.45 : R; ctx.lineTo(cx + Math.cos(a) * rr, cy + Math.sin(a) * rr); } ctx.closePath(); }
  function drawThing(o, z) {
    if (o.hit) return;
    var a = fadeIn(z) * clamp(o.age * 3, 0, 1) * clamp((z - 1.6) / 2, 0, 1), fa = fogAmt(z);
    if (a < 0.02) return;
    var p = proj(o.x, 1.0 + Math.sin(S.t * 3 + o.ph) * 0.1, z), s = p.s, R = s * 0.42, def = THINGS[o.kind];
    if (o.kind === "storm") { // mây giông: chạm vào phải trả lời thêm một câu
      var r2 = R * 1.7, fl = Math.random() < 0.08 ? 1 : 0;
      ctx.globalCompositeOperation = "lighter"; drawGlow(def.col, p.x, p.y, r2 * 2, 0.35 * a); ctx.globalCompositeOperation = "source-over";
      ctx.globalAlpha = a; ctx.fillStyle = rgba(mix([60, 50, 100], P.fog, fa * 0.5));
      ctx.beginPath(); [[0, 0, 0.6], [-0.55, 0.15, 0.42], [0.55, 0.12, 0.45], [-0.25, -0.3, 0.42], [0.28, -0.28, 0.4]].forEach(function (k) { var cx = p.x + k[0] * r2, cy = p.y + k[1] * r2, rr = k[2] * r2; ctx.moveTo(cx + rr, cy); ctx.arc(cx, cy, rr, 0, Math.PI * 2); }); ctx.fill();
      ctx.strokeStyle = "rgba(200,170,255,0.7)"; ctx.lineWidth = Math.max(1, s * 0.04); ctx.beginPath(); ctx.arc(p.x - r2 * 0.25, p.y - r2 * 0.3, r2 * 0.42, -2.8, -0.9); ctx.stroke();
      ctx.fillStyle = fl ? "#ffffff" : "#ffe45a"; ctx.beginPath();
      ctx.moveTo(p.x + r2 * 0.1, p.y + r2 * 0.1); ctx.lineTo(p.x - r2 * 0.18, p.y + r2 * 0.55); ctx.lineTo(p.x + r2 * 0.02, p.y + r2 * 0.5); ctx.lineTo(p.x - r2 * 0.1, p.y + r2 * 0.95);
      ctx.lineTo(p.x + r2 * 0.28, p.y + r2 * 0.38); ctx.lineTo(p.x + r2 * 0.06, p.y + r2 * 0.42); ctx.lineTo(p.x + r2 * 0.25, p.y + r2 * 0.1); ctx.closePath(); ctx.fill();
      ctx.globalAlpha = 1;
      return;
    }
    ctx.globalCompositeOperation = "lighter"; drawGlow(def.col, p.x, p.y, R * 2.4, 0.55 * a); ctx.globalCompositeOperation = "source-over";
    ctx.globalAlpha = a;
    if (o.kind === "star") {
      starPath(p.x, p.y, R * 0.85, S.t * 2 + o.ph); ctx.fillStyle = "#ffe08a"; ctx.fill(); ctx.strokeStyle = "#fff8d8"; ctx.lineWidth = Math.max(1, s * 0.03); ctx.stroke();
    } else if (o.kind === "gem") {
      ctx.fillStyle = "#8ae0ff"; ctx.beginPath(); ctx.moveTo(p.x, p.y - R); ctx.lineTo(p.x + R * 0.75, p.y - R * 0.2); ctx.lineTo(p.x, p.y + R); ctx.lineTo(p.x - R * 0.75, p.y - R * 0.2); ctx.closePath(); ctx.fill();
      ctx.fillStyle = "rgba(255,255,255,0.7)"; ctx.beginPath(); ctx.moveTo(p.x, p.y - R); ctx.lineTo(p.x + R * 0.3, p.y - R * 0.2); ctx.lineTo(p.x, p.y + R * 0.2); ctx.lineTo(p.x - R * 0.3, p.y - R * 0.2); ctx.closePath(); ctx.fill();
    } else {
      ctx.fillStyle = rgba(def.col, 0.22); ctx.beginPath(); ctx.arc(p.x, p.y, R * 1.05, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = rgba(mix(def.col, [255, 255, 255], 0.4), 0.95); ctx.lineWidth = Math.max(1.2, s * 0.045); ctx.stroke();
      var fs = R * (def.icon === "×2" ? 0.95 : 1.1);
      ctx.font = "700 " + fs.toFixed(1) + "px " + (def.icon === "×2" ? FONT : EMOJI_FONT); ctx.textAlign = "center"; ctx.textBaseline = "middle";
      if (def.icon === "×2") { ctx.lineWidth = Math.max(2, fs * 0.16); ctx.strokeStyle = "rgba(70,35,0,0.85)"; ctx.strokeText(def.icon, p.x, p.y + fs * 0.06); ctx.fillStyle = "#ffd24a"; }
      else ctx.fillStyle = "#fff8e0";
      ctx.fillText(def.icon, p.x, p.y + fs * 0.06);
    }
    ctx.globalAlpha = 1;
  }

  // ---------- Lumi (có trang phục và màu đổi được) ----------
  var AV_BY_ID = {}, COL_BY_ID = {};
  if (LOOK) { LOOK.avatars.forEach(function (a) { AV_BY_ID[a.id] = a; }); LOOK.colors.forEach(function (c) { COL_BY_ID[c.id] = c; }); }
  function colorRGB(id, t) {
    var c = COL_BY_ID[id];
    if (!c || !c.rgb) return P.glow || [255, 230, 170];
    if (c.rgb === "rainbow") return hsl(t * 0.12, 0.9, 0.72);
    return c.rgb;
  }
  function drawLumi(x, y, r, tilt, avId, col, t) {
    var av = AV_BY_ID[avId] || AV_BY_ID.lumi || {};
    ctx.globalCompositeOperation = "lighter";
    drawGlow(col, x, y, r * 4.2, 0.55);
    ctx.globalCompositeOperation = "source-over";
    ctx.save(); ctx.translate(x, y); ctx.rotate(tilt);
    if (av.back) av.back(ctx, r, t, col);
    var flap = Math.sin(t * 14) * 0.35;
    if (av.wings !== false) [-1, 1].forEach(function (sd) {
      [[1.25, 1.0, 0.5], [2.15, 0.62, 0.34]].forEach(function (wv, n) {
        ctx.save(); ctx.rotate(sd * (wv[0] + flap * (n ? -0.5 : 1)));
        ctx.beginPath(); ctx.ellipse(0, -r * (0.5 + wv[1]), r * wv[2], r * wv[1], 0, 0, Math.PI * 2);
        var wg = ctx.createLinearGradient(0, 0, 0, -r * 2.2);
        wg.addColorStop(0, rgba(col, 0.78)); wg.addColorStop(1, rgba(col, 0.1));
        ctx.fillStyle = wg; ctx.fill();
        ctx.strokeStyle = "rgba(255,255,255,0.6)"; ctx.lineWidth = Math.max(1, r * 0.05); ctx.stroke();
        ctx.restore();
      });
    });
    ctx.globalCompositeOperation = "lighter";
    drawGlow([255, 255, 255], 0, 0, r * 1.7, 1);
    drawGlow(col, 0, 0, r * 2.4, 0.8);
    ctx.globalCompositeOperation = "source-over";
    ctx.fillStyle = "#fff"; ctx.beginPath(); ctx.arc(0, 0, r * 0.62, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = rgba(mix(col, [40, 60, 120], 0.35), 0.55); ctx.lineWidth = Math.max(1, r * 0.04); ctx.stroke();
    if (LOOK) LOOK.eyes(ctx, r);
    if (av.front) av.front(ctx, r, t, col);
    ctx.restore();
  }
  function playerCol() { return colorRGB(Store.d.col, S.t); }
  function drawPlayer() {
    var z = Z_PLAYER, y = PLAYER_Y + S.lift + Math.sin(S.t * 3.2) * 0.07, p = proj(S.px, y, z), s = p.s;
    var tilt = clamp((LANES[S.lane] - S.px) * 0.25, -0.6, 0.6), r = s * 0.2, col = playerCol();
    var gp = proj(S.px, 0, z);
    ctx.globalCompositeOperation = "lighter";
    ctx.save(); ctx.translate(gp.x, gp.y); ctx.scale(1, 0.25); drawGlow(col, 0, 0, s * 0.9, 0.35); ctx.restore();
    for (var i = 0; i < S.trail.length; i++) {
      var tr = S.trail[i], tz = tr.d - S.dist;
      if (tz < 0.6) continue;
      var q = proj(tr.x, tr.y, tz);
      drawGlow(i % 4 ? col : P.accent, q.x, q.y, q.s * 0.16 * tr.life, tr.life * 0.8);
    }
    if (G && G.shield) { drawGlow([140, 255, 200], p.x, p.y, r * 3.2, 0.35 + 0.1 * Math.sin(S.t * 5)); }
    ctx.globalCompositeOperation = "source-over";
    if (G && G.shield) { ctx.strokeStyle = "rgba(170,255,215," + (0.55 + 0.2 * Math.sin(S.t * 5)) + ")"; ctx.lineWidth = Math.max(1.5, r * 0.08); ctx.beginPath(); ctx.arc(p.x, p.y, r * 1.6, 0, Math.PI * 2); ctx.stroke(); }
    drawLumi(p.x, p.y, r, tilt, Store.d.av, col, S.t);
    S.playerScreen = { x: p.x, y: p.y, r: r };
  }

  // ---------- Hạt bùng sáng và chữ nổi ----------
  function burst(x, y, c, n, spd) {
    for (var i = 0; i < n; i++) {
      var a = Math.random() * Math.PI * 2, v = rnd(0.3, 1) * spd;
      S.bursts.push({ x: x, y: y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - spd * 0.2, life: 1, dec: rnd(0.8, 1.6), c: c, r: rnd(4, 11) });
    }
    S.rings.push({ x: x, y: y, r: 10, life: 1, c: c });
  }
  function pop(text, col) { var ps = S.playerScreen || { x: S.W / 2, y: S.H * 0.6, r: 20 }; S.pops.push({ x: ps.x, y: ps.y - ps.r * 2.2, txt: text, c: col || [255, 230, 160], life: 1 }); }
  function drawBursts(dt) {
    ctx.globalCompositeOperation = "lighter";
    for (var i = S.bursts.length - 1; i >= 0; i--) {
      var b = S.bursts[i];
      b.x += b.vx * dt; b.y += b.vy * dt; b.vy += 120 * dt; b.vx *= 0.985; b.life -= b.dec * dt;
      if (b.life <= 0) { S.bursts.splice(i, 1); continue; }
      drawGlow(b.c, b.x, b.y, b.r * (0.5 + b.life), b.life);
    }
    for (var j = S.rings.length - 1; j >= 0; j--) {
      var r = S.rings[j]; r.r += 520 * dt; r.life -= 1.6 * dt;
      if (r.life <= 0) { S.rings.splice(j, 1); continue; }
      ctx.strokeStyle = rgba(r.c, r.life * 0.7); ctx.lineWidth = 3 * r.life + 1;
      ctx.beginPath(); ctx.arc(r.x, r.y, r.r, 0, Math.PI * 2); ctx.stroke();
    }
    ctx.globalCompositeOperation = "source-over";
    ctx.textAlign = "center"; ctx.textBaseline = "middle";
    for (var k = S.pops.length - 1; k >= 0; k--) {
      var p = S.pops[k]; p.life -= dt * 0.8; p.y -= 46 * dt;
      if (p.life <= 0) { S.pops.splice(k, 1); continue; }
      var fs = 15 + 9 * Math.min(1, (1 - p.life) * 6);
      ctx.font = "700 " + fs.toFixed(0) + "px " + FONT;
      ctx.lineWidth = 4; ctx.strokeStyle = "rgba(10,10,30," + (0.6 * p.life) + ")"; ctx.strokeText(p.txt, p.x, p.y);
      ctx.fillStyle = rgba(p.c, Math.min(1, p.life * 1.5)); ctx.fillText(p.txt, p.x, p.y);
    }
  }

  // ================= Vẽ một khung hình =================
  var STARS = (function () { var r = seeded(3), a = []; for (var i = 0; i < 120; i++) a.push([r(), r(), r() * 1.3 + 0.3, r() * 6]); return a; })();
  function render(dt) {
    blendPalette();
    var W = S.W, H = S.H, k;
    ctx.setTransform(S.dpr, 0, 0, S.dpr, 0, 0);
    if (S.shake > 0) ctx.translate(rnd(-1, 1) * S.shake * 14, rnd(-1, 1) * S.shake * 10);
    var g = ctx.createLinearGradient(0, 0, 0, S.hz);
    g.addColorStop(0, rgba(P.skyTop)); g.addColorStop(0.6, rgba(P.skyMid)); g.addColorStop(1, rgba(P.skyLow));
    ctx.fillStyle = g; ctx.fillRect(-20, -20, W + 40, S.hz + 22);
    if (P.stars > 0.05) {
      ctx.fillStyle = "#fff";
      for (var i = 0; i < STARS.length; i++) {
        var st = STARS[i], sy = st[1] * S.hz * 0.8;
        ctx.globalAlpha = P.stars * (0.35 + 0.65 * Math.abs(Math.sin(S.t * 0.8 + st[3]))) * (1 - sy / (S.hz * 0.9));
        ctx.fillRect(st[0] * W, sy, st[2], st[2]);
      }
      ctx.globalAlpha = 1;
    }
    drawAurora(sceneW("snow") * clamp(P.stars * 1.3 - 0.2, 0, 1));
    drawSunMoon();
    drawLayers(0); drawLayers(1);
    var wf = sceneW("forest"), wsk = sceneW("sky"), wse = sceneW("sea");
    if (wf > 0.01) drawSpiritTree(wf);
    if (wsk > 0.01) drawFloatIsland(wsk);
    if (wse > 0.01) drawLighthouse(wse);
    var mg = ctx.createLinearGradient(0, S.hz - H * 0.1, 0, S.hz + H * 0.08);
    mg.addColorStop(0, rgba(P.fog, 0)); mg.addColorStop(0.6, rgba(P.fog, 0.55)); mg.addColorStop(1, rgba(P.fog, 0.15));
    ctx.fillStyle = mg; ctx.fillRect(-20, S.hz - H * 0.1, W + 40, H * 0.18);
    drawLayers(2);
    var gg = ctx.createLinearGradient(0, S.hz, 0, H);
    gg.addColorStop(0, rgba(mix(P.fog, P.ground, 0.55))); gg.addColorStop(0.12, rgba(P.ground)); gg.addColorStop(1, rgba(mix(P.ground, [0, 0, 0], 0.55)));
    ctx.fillStyle = gg; ctx.fillRect(-20, S.hz, W + 40, H - S.hz + 20);
    // ánh nước lấp lánh (biển), tuyết lấp lánh (núi tuyết)
    var wg = wse + sceneW("snow") * 0.7;
    if (wg > 0.02) {
      ctx.globalCompositeOperation = "lighter";
      for (k = 0; k < S.glints.length; k++) {
        var gl = S.glints[k], gz = ((gl.o - S.dist) % 60 + 60) % 60 + 1.5, gp = proj(gl.x, 0, gz), tw = 0.5 + 0.5 * Math.sin(S.t * 3 + gl.ph);
        ctx.strokeStyle = rgba(P.rim, 0.45 * (1 - fogAmt(gz)) * wg * tw); ctx.lineWidth = Math.max(1, gp.s * 0.03);
        ctx.beginPath(); ctx.moveTo(gp.x - gp.s * 0.35, gp.y); ctx.lineTo(gp.x + gp.s * 0.35, gp.y); ctx.stroke();
      }
      ctx.globalCompositeOperation = "source-over";
    }
    for (var sd = Math.floor(S.dist / 4) * 4 + 4; sd < S.dist + FAR * 0.7; sd += 4) { // dải sáng trôi qua: cảm giác tốc độ
      var z1 = sd - S.dist, z2 = z1 + 2;
      if (z1 < 1.2) continue;
      var y1 = proj(0, 0, z1).y, y2 = proj(0, 0, z2).y;
      ctx.fillStyle = rgba(P.rim, 0.045 * (1 - fogAmt(z1)));
      ctx.fillRect(-20, y2, W + 40, y1 - y2);
    }
    drawPath();

    var items = [], z;
    for (k = 0; k < S.decor.length; k++) { var o = S.decor[k]; z = o.d - S.dist; if (z > 0.8 && z < FAR) items.push([z, o, 0]); }
    for (k = 0; k < S.gates.length; k++) { var gt = S.gates[k]; z = gt.d - S.dist; if (z > 0.9 && z < FAR) items.push([z, gt, 1]); }
    for (k = 0; k < S.things.length; k++) { var th = S.things[k]; z = th.d - S.dist; if (z > 0.9 && z < FAR) items.push([z, th, 2]); }
    items.sort(function (a, b) { return b[0] - a[0]; });
    var playerDrawn = false;
    for (k = 0; k < items.length; k++) {
      var it = items[k];
      if (!playerDrawn && it[0] < Z_PLAYER && S.showPlayer) { drawPlayer(); playerDrawn = true; }
      if (it[2] === 1) drawGate(it[1], it[0]);
      else if (it[2] === 2) drawThing(it[1], it[0]);
      else { var fn = DRAW_DECOR[it[1].type]; if (fn) fn(it[1], it[0]); }
    }
    if (!playerDrawn && S.showPlayer) drawPlayer();

    // đom đóm / bụi cát / bông tuyết
    var snowy = sceneW("snow");
    ctx.globalCompositeOperation = "lighter";
    for (k = 0; k < S.motes.length; k++) {
      var m = S.motes[k], mz = m.d - S.dist;
      if (mz < 0.6 || mz > FAR) continue;
      var mp = proj(m.x + Math.sin(S.t * m.sp + m.ph) * 0.4, m.y + Math.sin(S.t * m.sp * 1.3 + m.ph) * 0.3, mz);
      var mc = snowy > 0.5 ? [255, 255, 255] : k % 5 ? P.glow : P.accent;
      drawGlow(mc, mp.x, mp.y, mp.s * 0.12 + 1.5, (1 - fogAmt(mz)) * (0.5 + 0.5 * Math.sin(S.t * 2.5 + m.ph)) * fadeIn(mz));
    }
    ctx.globalCompositeOperation = "source-over";
    drawBursts(dt);
    ctx.setTransform(S.dpr, 0, 0, S.dpr, 0, 0);
    ctx.fillStyle = S.vignette; ctx.fillRect(0, 0, W, H);
  }

  // ================= Luật chơi =================
  var G = null; // ván đang chơi
  function topicById(id) { for (var i = 0; i < TOPICS.length; i++) if (TOPICS[i].id === id) return TOPICS[i]; return null; }
  function wordObj(t, w) { return { en: w[0], vi: w[1], icon: w[2], lv: w[3] || 1, topic: t }; }

  function newGame(topicId) {
    lastTopic = topicId;
    var mode = SET.mode, ti = clamp(SET.tier | 0, 0, TIERS.length - 1), tier = TIERS[ti];
    if (mode === "level" && !stageOpen(ti, SET.stage)) { SET.stage = 0; if (!stageOpen(ti, 0)) { ti = 0; SET.tier = 0; tier = TIERS[0]; } }
    var pool = [], topics = topicId === "all" ? TOPICS : [topicById(topicId)];
    topics.forEach(function (t) { t.words.forEach(function (w) { pool.push(wordObj(t, w)); }); });
    var N = STAGES[SET.stage] || STAGES[0];
    G = {
      topicId: topicId, mode: mode, dir: SET.dir, tierIx: ti, tier: tier, stageIx: SET.stage, N: N,
      total: mode === "level" ? N : 1e9, need: mode === "level" ? needFor(N, tier) : 0, extra: 0,
      pool: pool, byLv: { 1: [], 2: [], 3: [] }, decks: { 1: [], 2: [], 3: [] }, lives: LIVES,
      score: 0, streak: 0, bestStreak: 0, correct: 0, wrong: 0, asked: 0, missed: [], cur: null, ended: false, endTimer: 0, last: null,
      shield: false, magnet: 0, dbl: 0, slowG: 0, starsGot: 0, storms: 0, phase: ti
    };
    pool.forEach(function (w) { G.byLv[w.lv].push(w); });
    setLanes(tier.lanes);
    // mỗi ván vào một vùng cảnh mới, bắt đầu từ buổi sáng
    G.sceneBase = Math.round(S.bio) + 1; S.bio = S.bioTarget = G.sceneBase;
    G.todBase = Math.ceil(S.tod / 4 - 1e-6) * 4; S.tod = S.todT = G.todBase;
    S.decor = []; S.nextDecor = S.dist + 1; updateDecor(0);
    S.state = "play"; S.gates = []; S.things = []; S.trail = []; S.bursts = []; S.rings = []; S.pops = [];
    maiCa("bat_dau", topicId);
    S.lane = Math.floor(NL / 2); S.px = LANES[S.lane]; S.speed = Math.min(S.speed, 4);
    S.targetSpeed = baseSpeed();
    S.showPlayer = true;
    spawnGate(true);
    hudInit();
    Snd.syncTrack();
    setTimeout(function () { if (G && !G.ended) banner(SCENES[sceneIx(S.bioTarget)].name, false); }, 400);
  }
  function baseSpeed() { return SET.slow ? 5.2 : 7; }
  function maxSpeed() { return G && G.mode === "endless" ? 19 : 15.5; }
  function minScore() { return G.need * SCORE_PER_NEED; }

  // độ khó của câu thứ i: 40% đầu dễ, 32% sau trung bình, phần còn lại khó (bài 25 câu: 10 – 8 – 7)
  function levelFor(i) {
    if (G.mode === "level") { var N = G.N; if (i >= N) return 3; return i < Math.round(N * 0.4) ? 1 : i < Math.round(N * 0.72) ? 2 : 3; }
    // Bay mãi: từ khó dần theo cấp đang bay; lên Khó rồi thì lẫn thêm ít từ trung bình cho đỡ nản
    var p = endlessPhase(i);
    return p === 0 ? 1 : p === 1 ? 2 : i >= ENDLESS_UP[1] + 7 && Math.random() < 0.25 ? 2 : 3;
  }
  // Bay mãi tự lên cấp: 10 câu đầu Dễ (3 làn), 8 câu sau Trung bình (4 làn), từ câu 19 Khó (5 làn).
  // Chọn cấp Trung bình hay Khó ở màn chọn chặng thì bắt đầu luôn từ cấp đó.
  var ENDLESS_UP = [10, 18];
  function endlessPhase(i) { return Math.max(G.tierIx, i < ENDLESS_UP[0] ? 0 : i < ENDLESS_UP[1] ? 1 : 2); }
  function changeLanes(n) {
    var rel = NL > 1 ? S.lane / (NL - 1) : 0.5;
    setLanes(n);
    S.lane = clamp(Math.round(rel * (n - 1)), 0, n - 1);
    S.things = S.things.filter(function (o) { return o.lane < n; });
    buildChips();
  }
  function nextWord() {
    var want = levelFor(G.asked), order = want === 1 ? [1, 2, 3] : want === 2 ? [2, 1, 3] : [3, 2, 1], L = 1;
    for (var i = 0; i < 3; i++) if (G.byLv[order[i]].length) { L = order[i]; break; }
    var deck = G.decks[L];
    if (!deck.length) deck = G.decks[L] = shuffle(G.byLv[L].slice());
    var w = deck.pop();
    if (G.last && w.en === G.last.en && deck.length) { deck.unshift(w); w = deck.pop(); }
    G.last = w;
    return w;
  }
  function distractors(w, k) {
    var out = [], t = w.topic, same = t.words.map(function (x) { return wordObj(t, x); });
    function take(list) {
      shuffle(list);
      for (var i = 0; i < list.length && out.length < k; i++) {
        var x = list[i];
        if (x.en === w.en || x.vi === w.vi) continue;
        if (out.some(function (o) { return o.en === x.en || o.vi === x.vi; })) continue;
        out.push(x);
      }
    }
    take(same.filter(function (x) { return x.lv === w.lv; }));
    take(same.filter(function (x) { return x.lv !== w.lv; }));
    if (out.length < k) take(G.pool.slice());
    if (out.length < k) { var all = []; TOPICS.forEach(function (tt) { tt.words.forEach(function (x) { all.push(wordObj(tt, x)); }); }); take(all); }
    return out;
  }
  function spawnGate(first) {
    if (G.mode === "endless" && !first) {
      var ph = endlessPhase(G.asked);
      if (ph !== G.phase) {
        G.phase = ph; changeLanes(TIERS[ph].lanes);
        addScore(TIERS[ph].bonus / 2);
        Snd.power(); flash("rgba(255,226,150,0.22)");
        setTimeout(function () { if (G && !G.ended) banner("Lên cấp " + TIERS[ph].vi + " · " + TIERS[ph].lanes + " làn", false); }, 1500); // để tên vùng, giờ trong ngày hiện trước
        pop("Lên cấp! +" + TIERS[ph].bonus / 2, [255, 226, 150]);
      }
    }
    var w = nextWord(), opts = shuffle([w].concat(distractors(w, NL - 1)));
    var lead = first ? 46 : clamp(40 + (S.targetSpeed - 7) * 1.2, 40, 54);
    var g = {
      d: S.dist + Z_PLAYER + lead, word: w, opts: opts, correct: opts.indexOf(w), chosen: -1, result: null, hot: S.lane, off: [], lx: LANES.slice(), pw: PLATE_W, half: PATH_HALF,
      labels: opts.map(function (o) { return G.dir === "en2vi" ? o.vi : o.en; })
    };
    S.gates.push(g);
    G.cur = g;
    showQuestion(g);
    if (!first) spawnThings(lead);
  }
  function pickPower() {
    var bag = ["shield", "shield", "shield", "magnet", "magnet", "double", "double", "double", "clock", "clock", "hint", "hint", "hint", "gem", "gem"];
    if (G.mode === "endless" && G.lives < LIVES) bag.push("heart", "heart", "heart");
    return bag[rndInt(bag.length)];
  }
  function spawnThings(lead) {
    var base = S.dist + Z_PLAYER, used = [];
    function put(kind, lane, f) { S.things.push({ d: base + lead * f, lane: lane, x: LANES[lane], kind: kind, age: 0, ph: Math.random() * 6, done: false, hit: false }); }
    function freeLane() { var c = []; for (var i = 0; i < NL; i++) if (used.indexOf(i) < 0) c.push(i); return c.length ? c[rndInt(c.length)] : rndInt(NL); }
    var obsP = [0.22, 0.28, 0.34][G.mode === "level" ? G.tierIx : G.phase];
    if (G.asked >= 2 && Math.random() < obsP) { var ol = rndInt(NL); put("storm", ol, rnd(0.5, 0.6)); used.push(ol); }
    if (Math.random() < 0.55) { var sl = freeLane(), n = 3 + rndInt(3); used.push(sl); for (var i = 0; i < n; i++) put(i === n - 1 && Math.random() < 0.3 ? "gem" : "star", sl, 0.62 + i * 0.045); }
    if (Math.random() < 0.4) put(pickPower(), freeLane(), rnd(0.66, 0.8));
  }
  function addScore(n) { G.score = Math.max(0, G.score + n); }
  function applyHint(g) {
    if (!g || g.result) return false;
    var wrong = []; for (var i = 0; i < NL; i++) if (i !== g.correct && g.off.indexOf(i) < 0) wrong.push(i);
    shuffle(wrong); g.off = g.off.concat(wrong.slice(0, NL >= 4 ? 2 : 1));
    showQuestion(g, true);
    return true;
  }
  function hitThing(o) {
    var ps = S.playerScreen || { x: S.W / 2, y: S.H * 0.6 }, def = THINGS[o.kind];
    o.hit = true;
    if (o.kind === "star") { addScore(5); G.starsGot++; Snd.ting(G.starsGot); pop("+5", def.col); burst(ps.x, ps.y, def.col, 8, 160); }
    else if (o.kind === "gem") { addScore(20); Snd.gem(); pop("+20", def.col); burst(ps.x, ps.y, def.col, 18, 240); }
    else if (o.kind === "storm") {
      if (G.shield) { G.shield = false; Snd.block(); pop("Khiên đỡ!", [140, 255, 200]); burst(ps.x, ps.y, [140, 255, 200], 20, 240); }
      else {
        G.storms++; Snd.thunder(); S.shake = 0.8; flash("rgba(150,110,255,0.3)"); S.speed *= 0.75;
        burst(ps.x, ps.y, def.col, 20, 240);
        if (G.mode === "level") { G.extra++; G.total++; G.need++; toast("Mây giông! Phải đúng thêm 1 câu", true); maiCa("sai", ""); }
        else { G.streak = 0; S.targetSpeed = Math.max(baseSpeed(), S.targetSpeed * 0.85); toast("Mây giông! Chuỗi về 0", true); }
      }
    } else {
      Snd.power(); burst(ps.x, ps.y, def.col, 26, 280);
      if (o.kind === "shield") G.shield = true;
      else if (o.kind === "magnet") G.magnet = 3;
      else if (o.kind === "double") G.dbl = 3;
      else if (o.kind === "clock") G.slowG = 2;
      else if (o.kind === "hint") applyHint(G.cur);
      else if (o.kind === "heart") G.lives = Math.min(LIVES, G.lives + 1);
      pop(def.name, def.col);
    }
    hudUpdate();
  }

  function resolveGate(g) {
    g.chosen = S.lane;
    G.asked++;
    var ok = g.chosen === g.correct, ps = S.playerScreen || { x: S.W / 2, y: S.H * 0.6 };
    if (ok) {
      g.result = "ok"; G.correct++; G.streak++; G.bestStreak = Math.max(G.bestStreak, G.streak);
      var gain = PTS_OK + 2 * Math.min(G.streak, 15);
      if (G.dbl > 0) { gain *= 2; G.dbl--; }
      addScore(gain);
      S.targetSpeed = Math.min(maxSpeed(), S.targetSpeed + 0.45);
      burst(ps.x, ps.y, [255, 226, 150], 34, 340); burst(ps.x, ps.y, playerCol(), 18, 220);
      Snd.good(G.streak - 1);
      Voice.say(g.word.en);
      maiCa("dung", g.word.en);
      toast(g.word.en + " · " + g.word.vi, false);
      pop("+" + gain, [255, 230, 160]);
    } else {
      g.result = "bad";
      if (!G.missed.some(function (m) { return m.en === g.word.en; })) G.missed.push(g.word);
      G.wrong++;
      if (G.shield) {
        G.shield = false; Snd.block(); pop("Khiên đỡ!", [140, 255, 200]);
        toast("Đúng là: " + g.word.en + " · " + g.word.vi, true);
      } else {
        G.streak = 0; addScore(-PTS_BAD);
        if (G.mode === "endless") G.lives--;
        S.targetSpeed = Math.max(baseSpeed(), S.targetSpeed * 0.82); S.speed *= 0.7;
        S.shake = 1; flash("rgba(255,60,110,0.28)");
        burst(ps.x, ps.y, [255, 120, 160], 22, 260);
        Snd.bad();
        pop("−" + PTS_BAD, [255, 140, 170]);
        if (G.mode === "level" || G.lives > 0) maiCa("sai", g.word.en);
        toast("Đúng là: " + g.word.en + " · " + g.word.vi, true);
      }
      Voice.say(g.word.en);
    }
    if (G.magnet > 0) G.magnet--;
    if (G.slowG > 0) G.slowG--;
    revealCard(g, ok);
    hudUpdate();
    if (G.mode === "endless") { if (G.lives <= 0) { endGame(false, "lives"); return; } }
    else {
      var left = G.total - G.asked;
      if (G.correct + left < G.need) { endGame(false, "short"); return; }            // không còn đủ câu để đạt
      if (left <= 0) { var pass = G.correct >= G.need && G.score >= minScore(); endGame(pass, pass ? "" : "score"); return; }
    }
    progressWorld();
    spawnGate(false);
  }
  // Mỗi vùng cảnh dài 6 cổng: sáng → trưa → chiều → tối, rồi sang vùng mới vào buổi sáng
  function progressWorld() {
    var k = G.asked, oldT = Math.floor(S.todT + 1e-6);
    S.todT = G.todBase + k * 4 / 6;
    var sc = G.sceneBase + Math.floor(k / 6);
    if (sc !== S.bioTarget) { S.bioTarget = sc; banner(SCENES[sceneIx(sc)].name, false); Snd.syncTrack(); }
    else if (Math.floor(S.todT + 1e-6) !== oldT) banner(TIMES[((Math.floor(S.todT + 1e-6) % 4) + 4) % 4], true);
  }

  function endGame(win, why) {
    G.ended = true; G.win = win; G.why = why || ""; G.endTimer = 1.6;
    maiCa(win ? "thang" : G.mode === "endless" && G.correct >= 10 ? "xong" : "thua");
    S.targetSpeed = win ? 4 : 0.6;
    if (win) { Snd.finish(); var ps = S.playerScreen; if (ps) burst(ps.x, ps.y, [255, 230, 160], 60, 420); }
    else if (G.mode === "level") Snd.fail();
    $("chips").classList.add("off");
  }

  function update(dt) {
    S.t += dt;
    var tgt = S.targetSpeed * (G && G.slowG > 0 && !G.ended ? 0.7 : 1);
    S.speed += (tgt - S.speed) * Math.min(1, dt * 1.6);
    S.dist += S.speed * dt;
    S.bio += (S.bioTarget - S.bio) * Math.min(1, dt * 0.45);
    if (Math.abs(S.bioTarget - S.bio) < 0.001) S.bio = S.bioTarget;
    if (S.state !== "play") S.todT += dt * 0.035; // ở màn chính, ngày đêm trôi chậm
    var dd = S.todT - S.tod;
    S.tod += Math.sign(dd) * Math.min(Math.abs(dd), dt * (0.05 + Math.abs(dd) * 0.6));
    var ct = Math.sin(S.dist * 0.011) * 0.9 + Math.sin(S.dist * 0.029 + 1) * 0.45;
    S.curve += (ct - S.curve) * Math.min(1, dt * 0.8);
    S.turn += S.curve * S.speed * dt * 0.01;
    S.px += (LANES[S.lane] - S.px) * Math.min(1, dt * 11);
    S.camX += (S.px * S.camFollow - S.camX) * Math.min(1, dt * 4);
    S.shake = Math.max(0, S.shake - dt * 2.5);
    S.lift += ((S.state === "menu" ? 1.25 : 0) - S.lift) * Math.min(1, dt * 3); // ở màn chính Lumi bay cao, không che chữ menu
    updateDecor(dt);
    if (S.showPlayer) {
      S.trail.push({ x: S.px + rnd(-0.08, 0.08), y: PLAYER_Y + S.lift + Math.sin(S.t * 3.2) * 0.07 + rnd(-0.08, 0.08), d: S.dist + Z_PLAYER - 0.15, life: 1 });
      for (var i = S.trail.length - 1; i >= 0; i--) { var t = S.trail[i]; t.life -= dt * 1.4; t.y += dt * 0.15; if (t.life <= 0 || t.d - S.dist < 0.6) S.trail.splice(i, 1); }
    }
    if (S.state === "play" && G) {
      for (var k = S.things.length - 1; k >= 0; k--) {
        var o = S.things[k], oz = o.d - S.dist; o.age += dt;
        if (G.magnet > 0 && !o.done && (o.kind === "star" || o.kind === "gem") && oz < 16) o.x += (S.px - o.x) * Math.min(1, dt * 5);
        if (!o.done && !G.ended && oz <= Z_PLAYER) { o.done = true; if (Math.abs(o.x - S.px) < LANE_SP * 0.5) hitThing(o); }
        if (oz < 0.5) S.things.splice(k, 1);
      }
      for (var j = S.gates.length - 1; j >= 0; j--) {
        var g = S.gates[j], z = g.d - S.dist;
        if (!g.result && !G.ended && z <= Z_PLAYER) resolveGate(g);
        if (z < 0.5) S.gates.splice(j, 1);
      }
      if (G.cur) G.cur.hot = S.lane;
      if (G.ended) {
        G.endTimer -= dt;
        if (G.endTimer <= 0 && S.state === "play") showResult();
      }
    }
  }

  // ================= Vòng lặp =================
  var lastT = 0;
  function frame(ts) {
    var dt = lastT ? Math.min(0.05, (ts - lastT) / 1000) : 0.016;
    lastT = ts;
    if (S.state !== "paused") update(dt);
    render(S.state === "paused" ? 0 : dt);
    if ($("scr-shop").classList.contains("active")) drawShopPreview();
    requestAnimationFrame(frame);
  }

  // ================= HUD và màn hình =================
  var SCREENS = ["scr-home", "scr-topics", "scr-result", "scr-shop"];
  function show(id) {
    SCREENS.forEach(function (s) { $(s).classList.toggle("active", s === id); });
    $("hud").classList.toggle("hidden", id !== "hud");
  }
  function hudInit() {
    show("hud");
    var lv = $("lives"); lv.innerHTML = "";
    for (var i = 0; i < LIVES; i++) lv.appendChild(document.createElement("i"));
    var lvl = G.mode === "level";
    lv.style.display = lvl ? "none" : "";
    $("goal").style.display = lvl ? "" : "none";
    $("prog").style.display = lvl ? "" : "none";
    $("score-need").style.display = lvl ? "" : "none";
    buildChips();
    hudUpdate();
    showQuestion(G.cur, true);
  }
  function buildChips() {
    var ch = $("chips"); ch.innerHTML = ""; ch.className = "chips n" + NL;
    for (var c = 0; c < NL; c++) { var b = document.createElement("button"); b.className = "chip"; b.dataset.lane = c; ch.appendChild(b); }
    ch.classList.toggle("off", !SET.chips);
    $("hud").dataset.lanes = NL;
  }
  function hudUpdate() {
    if (!G) return;
    var lv = $("lives").children;
    for (var i = 0; i < lv.length; i++) lv[i].classList.toggle("off", i >= G.lives);
    $("score").textContent = G.score;
    var st = $("streak"); st.textContent = "chuỗi ×" + G.streak; st.classList.toggle("hot", G.streak >= 3);
    if (G.mode === "level") {
      $("goal-ok").textContent = G.correct; $("goal-need").textContent = G.need;
      $("goal").classList.toggle("done", G.correct >= G.need);
      $("prog-text").textContent = "câu " + Math.min(G.asked + (G.ended ? 0 : 1), G.total) + "/" + G.total;
      $("prog-fill").style.width = (G.asked / G.total * 100) + "%";
      var ms = minScore(), sn = $("score-need"); sn.textContent = "cần " + ms; sn.classList.toggle("done", G.score >= ms);
    }
    var pw = [];
    if (G.shield) pw.push("<span title='Khiên sáng'>🛡️</span>");
    if (G.magnet > 0) pw.push("<span title='Nam châm'>🧲" + G.magnet + "</span>");
    if (G.dbl > 0) pw.push("<span class='x2' title='Nhân đôi điểm'>×2·" + G.dbl + "</span>");
    if (G.slowG > 0) pw.push("<span title='Bay chậm'>⏳" + G.slowG + "</span>");
    $("powers").innerHTML = pw.join("");
  }
  function showQuestion(g, keepCard) {
    if (!g) return;
    var card = $("card"), w = g.word;
    if (!keepCard) {
      card.className = "card pop" + (G.dir === "listen" ? " listen" : "");
      void card.offsetWidth;
      if (G.dir === "vi2en") {
        $("card-ask").textContent = w.en.indexOf(" ") > 0 ? "Chọn cụm từ tiếng Anh" : "Chọn từ tiếng Anh";
        $("card-emoji").textContent = w.icon; $("card-word").textContent = w.vi; $("card-sub").textContent = "";
      } else if (G.dir === "en2vi") {
        $("card-ask").textContent = "Chọn nghĩa tiếng Việt";
        $("card-emoji").textContent = ""; $("card-word").textContent = w.en; $("card-sub").textContent = "";
        setTimeout(function () { Voice.say(w.en); }, 250);
      } else {
        $("card-ask").textContent = "Nghe rồi chọn từ";
        $("card-emoji").textContent = "🔊"; $("card-word").textContent = "Nghe lại"; $("card-sub").textContent = "chạm vào thẻ để nghe lại";
        setTimeout(function () { Voice.say(w.en, true); }, 250);
      }
    }
    var chips = $("chips").children;
    for (var i = 0; i < chips.length && i < NL; i++) {
      chips[i].textContent = g.labels[i];
      chips[i].className = "chip" + (i === S.lane ? " cur" : "") + (g.off.indexOf(i) >= 0 ? " gone" : "");
    }
  }
  function revealCard(g, ok) {
    var card = $("card");
    card.className = "card " + (ok ? "good" : "bad");
    $("card-emoji").textContent = g.word.icon;
    $("card-word").textContent = G.dir === "en2vi" ? g.word.vi : g.word.en;
    $("card-sub").textContent = G.dir === "en2vi" ? g.word.en : g.word.vi;
    var chips = $("chips").children;
    for (var i = 0; i < chips.length; i++) chips[i].className = "chip" + (i === g.correct ? " ok" : i === g.chosen ? " no" : "");
  }
  function syncChips() {
    if (!G || !G.cur || G.cur.result) return;
    var chips = $("chips").children;
    for (var i = 0; i < chips.length; i++) chips[i].classList.toggle("cur", i === S.lane);
  }
  function toast(text, bad) {
    var t = $("toast"); t.textContent = text; t.className = "toast";
    void t.offsetWidth; t.className = "toast show" + (bad ? " bad" : "");
  }
  function banner(text, small) {
    var el = $("biome");
    el.textContent = text; el.className = "biome" + (small ? " small" : ""); void el.offsetWidth; el.className = "biome show" + (small ? " small" : "");
  }
  function flash(c) { var f = $("flash"); f.style.transition = "none"; f.style.background = c; f.style.opacity = 1; void f.offsetWidth; f.style.transition = "opacity .6s"; f.style.opacity = 0; }

  function starsHtml(n) { var h = ""; for (var i = 0; i < 3; i++) h += '<span class="' + (i < n ? "on" : "") + '">✦</span>'; return h; }
  function nextStage(ti, si) { return si + 1 < STAGES.length ? [ti, si + 1] : ti + 1 < TIERS.length ? [ti + 1, 0] : null; }
  function showResult() {
    S.state = "result";
    var t = G.topicId === "all" ? { vi: "Mọi chủ đề" } : topicById(G.topicId), stars = 0, d = Store.d, bankMsg = "", cond = [], title;
    var nxt = null;
    if (G.mode === "level") {
      var key = G.tierIx + "-" + G.stageIx, ms = minScore();
      cond.push((G.correct >= G.need ? "✓" : "✗") + " Đúng " + G.correct + "/" + G.total + " câu · cần " + G.need);
      cond.push((G.score >= ms ? "✓" : "✗") + " " + G.score + " điểm · cần " + ms);
      if (G.storms) cond.push("☁ Gặp mây giông " + G.storms + " lần: phải đúng thêm " + G.storms + " câu");
      if (G.win) {
        var acc = G.correct / G.total;
        stars = G.wrong === 0 ? 3 : acc >= (G.tier.thr + 1) / 2 ? 2 : 1;
        var prev = d.lv[key] || 0, gain = G.score + (prev ? 0 : G.tier.bonus);
        if (stars > prev) d.lv[key] = stars;
        d.bank += gain;
        bankMsg = "+" + gain + " ❖ điểm tích lũy" + (prev ? "" : " (có thưởng qua bài lần đầu " + G.tier.bonus + ")");
        title = stars === 3 ? "Ánh sáng rực rỡ!" : "Qua bài rồi!";
        nxt = nextStage(G.tierIx, G.stageIx);
        if (nxt && nxt[0] !== G.tierIx && !prev) bankMsg += " · Đã mở cấp " + TIERS[nxt[0]].vi + "!";
      } else {
        var loss = Math.min(d.bank, G.tier.penalty);
        d.bank -= loss;
        bankMsg = loss ? "−" + loss + " ❖ vì chưa qua bài" : "Chưa qua bài, chưa có điểm tích lũy để trừ";
        title = G.why === "short" ? "Sai hơi nhiều rồi" : G.why === "score" ? "Gần được rồi!" : "Chưa qua bài";
      }
    } else {
      var bkey = G.topicId + ":" + G.dir + ":" + G.tierIx, newBest = G.score > (d.best[bkey] || 0);
      if (newBest) d.best[bkey] = G.score;
      d.bank += G.score;
      bankMsg = "+" + G.score + " ❖ điểm tích lũy";
      cond.push("✈ Bay tới cấp " + TIERS[G.phase].vi + " (" + TIERS[G.phase].lanes + " làn) · " + G.asked + " cổng");
      title = newBest && G.score > 0 ? "Kỷ lục mới!" : "Kết thúc chuyến bay";
    }
    Store.save();
    $("res-kicker").textContent = (G.mode === "level" ? "Cấp " + G.tier.vi + " · Bài " + (G.stageIx + 1) : "Bay mãi · " + (G.phase > G.tierIx ? G.tier.vi + " → " + TIERS[G.phase].vi : G.tier.vi)) + " · " + t.vi + " · " + dirName(G.dir);
    $("res-title").textContent = title;
    $("res-stars").innerHTML = G.mode === "level" ? starsHtml(stars) : "";
    $("res-cond").innerHTML = cond.map(function (c) { return "<div class='" + (c[0] === "✓" ? "ok" : c[0] === "✗" ? "no" : "info") + "'>" + c + "</div>"; }).join("");
    if (G.mode === "level" && !G.win) $("res-cond").innerHTML += "<div class='info'>Bay lại bài này để qua nhé!</div>";
    $("res-bank").textContent = bankMsg + " · Tổng: " + d.bank + " ❖";
    $("res-score").textContent = G.score;
    $("res-acc").textContent = G.correct + "/" + G.asked;
    $("res-streak").textContent = G.bestStreak;
    var ul = $("res-words"); ul.innerHTML = "";
    G.missed.forEach(function (w) {
      var li = document.createElement("li");
      li.innerHTML = "<span>" + w.icon + "</span><b></b><span></span><button aria-label='Nghe'>🔊</button>";
      li.children[1].textContent = w.en; li.children[2].textContent = w.vi;
      li.querySelector("button").onclick = function () { Snd.init(); Voice.say(w.en, true); };
      ul.appendChild(li);
    });
    $("res-words-wrap").classList.toggle("empty", !G.missed.length);
    $("res-words-wrap").querySelector("h3").textContent = G.missed.length ? "Từ cần ôn lại" : "Không sai từ nào. Tuyệt vời!";
    var bn = $("btn-next"), ba = $("btn-again");
    bn.style.display = nxt ? "" : "none";
    bn.dataset.t = nxt ? nxt[0] : ""; bn.dataset.s = nxt ? nxt[1] : "";
    ba.className = nxt ? "btn-line" : "btn-glow";
    ba.textContent = G.mode === "level" && !G.win ? "Chơi lại bài này" : "Bay lại";
    show("scr-result");
    toMenuWorld(false);
    Snd.syncTrack();
  }
  function dirName(d) { return d === "vi2en" ? "Nghĩa → Từ" : d === "en2vi" ? "Từ → Nghĩa" : "Nghe → Từ"; }

  function toMenuWorld(showP) { S.gates = []; S.things = []; S.targetSpeed = 3; S.showPlayer = showP; if (NL !== 3) setLanes(3); S.lane = 1; }
  function goHome() {
    G = null; S.state = "menu"; toMenuWorld(true);
    show("scr-home"); refreshHome(); hideOv(); Snd.syncTrack();
  }
  function goTopics() {
    G = null; S.state = "menu"; toMenuWorld(false);
    show("scr-topics"); buildTopics(); hideOv(); Snd.syncTrack();
  }
  function refreshHome() {
    $("home-stars").textContent = "✦ " + Store.lvStars();
    $("home-bank").textContent = "❖ " + Store.d.bank;
    $("home-best").textContent = "Kỷ lục bay mãi: " + Store.bestEndless();
  }

  // ---------- Chọn chặng và chủ đề ----------
  function buildTopics() {
    var lvl = SET.mode === "level";
    segSet("seg-mode", SET.mode); segSet("seg-dir", SET.dir); segSet("seg-tier", String(SET.tier));
    var tb = $("seg-tier").children;
    for (var i = 0; i < tb.length; i++) {
      tb[i].classList.toggle("locked", lvl && !stageOpen(i, 0));
      tb[i].querySelector("small").textContent = lvl ? TIERS[i].lanes + " làn · đạt " + Math.round(TIERS[i].thr * 100) + "%" : i < 2 ? "bắt đầu " + TIERS[i].lanes + " làn" : "5 làn ngay";
    }
    $("mode-note").style.display = lvl ? "none" : "";
    $("topic-bank").textContent = "❖ " + Store.d.bank;
    // 4 bài của cấp đang chọn
    var st = $("stages"); st.innerHTML = ""; st.style.display = lvl ? "" : "none";
    if (lvl) {
      if (!stageOpen(SET.tier, SET.stage)) SET.stage = 0;
      STAGES.forEach(function (n, si) {
        var b = document.createElement("button"), open = stageOpen(SET.tier, si), s = Store.d.lv[SET.tier + "-" + si] || 0;
        b.className = "stage" + (si === SET.stage ? " on" : "") + (open ? "" : " locked");
        b.innerHTML = "<b>Bài " + (si + 1) + "</b><small>" + n + " câu · cần " + needFor(n, TIERS[SET.tier]) + " đúng</small><span class='st'>" + (open ? starsHtml(s) : "🔒") + "</span>";
        b.onclick = function () { if (!open) { nudge(b); return; } SET.stage = si; Store.save(); buildTopics(); };
        st.appendChild(b);
      });
    }
    var list = $("topic-grid"); list.innerHTML = "";
    var total = TOPICS.reduce(function (a, t) { return a + t.words.length; }, 0);
    var top = document.createElement("div"); top.className = "grid"; list.appendChild(top);
    top.appendChild(topicNode({ id: "all", vi: "Mọi chủ đề", en: "All topics", icon: "🌈", words: { length: total } }, true));
    GROUPS.forEach(function (gr) {
      var ts = TOPICS.filter(function (t) { return t.group === gr.id; }); if (!ts.length) return;
      var h = document.createElement("h3"); h.className = "grp"; h.textContent = gr.vi; list.appendChild(h);
      var grid = document.createElement("div"); grid.className = "grid"; list.appendChild(grid);
      ts.forEach(function (t) { grid.appendChild(topicNode(t, false)); });
    });
  }
  function topicNode(t, all) {
    var b = document.createElement("button"), key = t.id + ":" + SET.dir + ":" + SET.tier;
    b.className = "node" + (all ? " all" : "");
    var info = SET.mode === "endless" && Store.d.best[key] ? "<span class='on'>" + Store.d.best[key] + "</span>" : "";
    b.innerHTML = '<div class="ring"></div><b></b><small></small><div class="st">' + info + "</div>";
    b.querySelector(".ring").textContent = t.icon;
    b.querySelector("b").textContent = t.vi;
    b.querySelector("small").textContent = t.en + " · " + t.words.length + (t.group === "phrases" ? " cụm" : " từ");
    b.onclick = function () {
      if (SET.mode === "level" && !stageOpen(SET.tier, SET.stage)) { nudge($("stages")); return; }
      Snd.init(); Snd.applyMusic(); newGame(t.id);
    };
    return b;
  }
  function nudge(el) { el.classList.remove("nudge"); void el.offsetWidth; el.classList.add("nudge"); Snd.bad(); }
  function segSet(id, v) { var bs = $(id).children; for (var i = 0; i < bs.length; i++) bs[i].classList.toggle("on", bs[i].dataset.v === v); }
  $("seg-mode").onclick = function (e) { var b = e.target.closest("button"); if (!b) return; SET.mode = b.dataset.v; Store.save(); buildTopics(); };
  $("seg-dir").onclick = function (e) { var b = e.target.closest("button"); if (!b) return; SET.dir = b.dataset.v; Store.save(); buildTopics(); };
  $("seg-tier").onclick = function (e) {
    var b = e.target.closest("button"); if (!b) return;
    var ti = +b.dataset.v;
    if (SET.mode === "level" && !stageOpen(ti, 0)) { nudge(b); toastTopics("Qua hết 4 bài cấp " + TIERS[ti - 1].vi + " để mở cấp " + TIERS[ti].vi); return; }
    SET.tier = ti; SET.stage = 0; Store.save(); buildTopics();
  };
  function toastTopics(msg) { var el = $("topic-msg"); el.textContent = msg; el.className = "topic-msg"; void el.offsetWidth; el.className = "topic-msg show"; }

  // ---------- Tủ đồ: đổi điểm lấy trang phục, màu ánh sáng ----------
  var shopTab = "av", shopSel = null;
  function goShop() {
    G = null; S.state = "menu"; toMenuWorld(false);
    shopTab = "av"; shopSel = Store.d.av;
    show("scr-shop"); hideOv(); buildShop();
  }
  function shopList() { return shopTab === "av" ? LOOK.avatars : LOOK.colors; }
  function owned(id) { return (shopTab === "av" ? Store.d.own.av : Store.d.own.col).indexOf(id) >= 0; }
  function inUse(id) { return shopTab === "av" ? Store.d.av === id : Store.d.col === id; }
  function buildShop() {
    $("shop-bank").textContent = "❖ " + Store.d.bank;
    segSet("seg-shop", shopTab);
    var grid = $("shop-grid"); grid.innerHTML = "";
    shopList().forEach(function (it) {
      var b = document.createElement("button"), own = owned(it.id);
      b.className = "item" + (it.id === shopSel ? " sel" : "") + (inUse(it.id) ? " use" : own ? " own" : Store.d.bank >= it.price ? "" : " lock");
      b.innerHTML = "<canvas></canvas><b></b><small></small>";
      b.querySelector("b").textContent = it.name;
      b.querySelector("small").textContent = inUse(it.id) ? "Đang dùng" : own ? "Đã có" : it.price + " ❖";
      b.onclick = function () { shopSel = it.id; buildShop(); };
      grid.appendChild(b);
      var c = b.querySelector("canvas");
      drawLook(c, shopTab === "av" ? it.id : Store.d.av, shopTab === "col" ? it.id : Store.d.col, 1.3);
    });
    shopRefresh();
  }
  function shopItem() { var l = shopList(); for (var i = 0; i < l.length; i++) if (l[i].id === shopSel) return l[i]; return l[0]; }
  function shopRefresh() {
    var it = shopItem(), act = $("shop-act"), note = $("shop-note");
    $("shop-name").textContent = it.name;
    act.disabled = false; note.textContent = "";
    if (inUse(it.id)) { act.textContent = "Đang dùng"; act.disabled = true; }
    else if (owned(it.id)) act.textContent = "Dùng";
    else if (Store.d.bank >= it.price) { act.textContent = "Đổi " + it.price + " ❖"; note.textContent = "Còn lại " + (Store.d.bank - it.price) + " ❖ sau khi đổi"; }
    else { act.textContent = "Cần thêm " + (it.price - Store.d.bank) + " ❖"; act.disabled = true; note.textContent = "Bay để tích điểm: trả lời đúng, nhặt sao và pha lê"; }
  }
  $("shop-act").onclick = function () {
    var it = shopItem(), list = shopTab === "av" ? Store.d.own.av : Store.d.own.col;
    if (!owned(it.id)) { if (Store.d.bank < it.price) return; Store.d.bank -= it.price; list.push(it.id); Snd.buy(); }
    else Snd.ting(2);
    if (shopTab === "av") Store.d.av = it.id; else Store.d.col = it.id;
    Store.save(); buildShop(); refreshHome();
  };
  $("seg-shop").onclick = function (e) { var b = e.target.closest("button"); if (!b) return; shopTab = b.dataset.v; shopSel = shopTab === "av" ? Store.d.av : Store.d.col; buildShop(); };
  function drawLook(cnv, avId, colId, t) {
    var w = cnv.clientWidth || 72, h = cnv.clientHeight || 72, dpr = Math.min(window.devicePixelRatio || 1, 2);
    if (cnv.width !== Math.round(w * dpr) || cnv.height !== Math.round(h * dpr)) { cnv.width = Math.round(w * dpr); cnv.height = Math.round(h * dpr); }
    var saved = ctx; ctx = cnv.getContext("2d");
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0); ctx.clearRect(0, 0, w, h);
    try { drawLumi(w / 2, h * 0.55, Math.min(w, h) * 0.15, 0, avId, colorRGB(colId, t), t); } finally { ctx = saved; }
  }
  function drawShopPreview() {
    var it = shopItem();
    drawLook($("shop-preview"), shopTab === "av" ? it.id : Store.d.av, shopTab === "col" ? it.id : Store.d.col, S.t);
  }

  // ---------- Lớp phủ ----------
  function showOv(id) { hideOv(); $(id).classList.add("show"); }
  function hideOv() { var o = document.querySelectorAll(".overlay.show"); for (var i = 0; i < o.length; i++) o[i].classList.remove("show"); }
  function pause() { if (S.state !== "play" || (G && G.ended)) return; S.state = "paused"; showOv("ov-pause"); if ("speechSynthesis" in window) speechSynthesis.cancel(); }
  function resume() { if (S.state !== "paused") return; hideOv(); S.state = "play"; lastT = 0; }
  function again() { var id = G ? G.topicId : lastTopic; hideOv(); newGame(id); }
  var lastTopic = "all";

  function trackName() { return SET.track < 0 ? "Theo cảnh" : window.LumiMusic ? window.LumiMusic.TRACKS[SET.track].name : "—"; }
  function setTrack(dir) {
    var n = window.LumiMusic ? window.LumiMusic.TRACKS.length : 0;
    SET.track = ((SET.track + 1 + dir) % (n + 1) + n + 1) % (n + 1) - 1; // −1 là "theo cảnh"
    Store.save(); $("trk-name").textContent = trackName();
    if (SET.track >= 0 && Snd.mus && SET.music) Snd.mus.play(SET.track); else Snd.syncTrack();
  }
  $("trk-prev").onclick = function () { Snd.init(); setTrack(-1); };
  $("trk-next").onclick = function () { Snd.init(); setTrack(1); };

  document.addEventListener("click", function (e) {
    var b = e.target.closest("[data-act]"); if (!b) return;
    Snd.init(); Snd.applyMusic();
    var a = b.dataset.act;
    if (a === "start") goTopics();
    else if (a === "shop") goShop();
    else if (a === "help") showOv("ov-help");
    else if (a === "settings") { syncToggles(); $("trk-name").textContent = trackName(); showOv("ov-settings"); }
    else if (a === "close") { hideOv(); refreshHome(); }
    else if (a === "home") goHome();
    else if (a === "topics") goTopics();
    else if (a === "resume") resume();
    else if (a === "again") again();
    else if (a === "next") { if (b.dataset.t !== "") { SET.tier = +b.dataset.t; SET.stage = +b.dataset.s; SET.mode = "level"; Store.save(); } again(); }
    else if (a === "reset") {
      if (confirm("Xóa hết sao, bài đã qua, kỷ lục, điểm tích lũy và đồ đã đổi?")) {
        var d = Store.d; d.stars = {}; d.best = {}; d.lv = {}; d.bank = 0; d.own = { av: ["lumi"], col: ["scene"] }; d.av = "lumi"; d.col = "scene";
        SET.tier = 0; SET.stage = 0; Store.save(); refreshHome();
      }
    }
  });
  function syncToggles() { var t = document.querySelectorAll("[data-set]"); for (var i = 0; i < t.length; i++) t[i].checked = !!SET[t[i].dataset.set]; }
  document.querySelectorAll("[data-set]").forEach(function (inp) {
    inp.onchange = function () {
      SET[inp.dataset.set] = inp.checked; Store.save();
      if (inp.dataset.set === "music") Snd.applyMusic();
      if (inp.dataset.set === "chips" && G) $("chips").classList.toggle("off", !SET.chips);
    };
  });
  $("btn-pause").onclick = function (e) { e.stopPropagation(); pause(); };
  $("card").onclick = function () { if (G && G.cur && G.dir === "listen") Voice.say(G.cur.word.en, true); };
  $("chips").onclick = function (e) { var b = e.target.closest(".chip"); if (b) setLane(+b.dataset.lane); };

  // ================= Điều khiển =================
  function setLane(l) {
    if (S.state !== "play" || !G || G.ended) return;
    l = clamp(l, 0, NL - 1);
    if (l !== S.lane) { S.lane = l; Snd.swish(); syncChips(); }
  }
  document.addEventListener("keydown", function (e) {
    var k = e.key;
    if (S.state === "play") {
      if (k === "ArrowLeft" || k === "a" || k === "A") { setLane(S.lane - 1); e.preventDefault(); }
      else if (k === "ArrowRight" || k === "d" || k === "D") { setLane(S.lane + 1); e.preventDefault(); }
      else if (/^[1-5]$/.test(k)) setLane(+k - 1);
      else if (k === "Escape" || k === "p" || k === "P") pause();
      else if ((k === " " || k === "r" || k === "R") && G && G.dir === "listen" && G.cur) Voice.say(G.cur.word.en, true);
    } else if (S.state === "paused" && (k === "Escape" || k === "p" || k === "P")) resume();
    else if (S.state === "menu" && $("scr-home").classList.contains("active") && !document.querySelector(".overlay.show")) {
      var items = $("home-menu").children, cur = 0;
      for (var i = 0; i < items.length; i++) if (items[i].classList.contains("sel")) cur = i;
      if (k === "ArrowDown" || k === "ArrowUp") {
        cur = (cur + (k === "ArrowDown" ? 1 : items.length - 1)) % items.length;
        for (var j = 0; j < items.length; j++) items[j].classList.toggle("sel", j === cur);
        e.preventDefault();
      } else if (k === "Enter") { items[cur].click(); e.preventDefault(); }
    } else if (k === "Escape" && document.querySelector(".overlay.show")) hideOv();
  });
  $("home-menu").addEventListener("mouseover", function (e) {
    var b = e.target.closest("button"); if (!b) return;
    var items = this.children; for (var j = 0; j < items.length; j++) items[j].classList.toggle("sel", items[j] === b);
  });
  var touch = null;
  cv.addEventListener("pointerdown", function (e) { touch = { x: e.clientX, y: e.clientY, t: performance.now() }; });
  cv.addEventListener("pointerup", function (e) {
    if (!touch || S.state !== "play") { touch = null; return; }
    var dx = e.clientX - touch.x, dy = e.clientY - touch.y;
    if (Math.abs(dx) > 30 && Math.abs(dx) > Math.abs(dy)) setLane(S.lane + (dx > 0 ? 1 : -1));
    else if (Math.abs(dx) < 12 && Math.abs(dy) < 12) setLane(Math.floor(e.clientX / S.W * NL)); // chạm vào một trong NL vùng
    touch = null;
  });
  document.addEventListener("visibilitychange", function () {
    if (document.hidden) { pause(); if (Snd.ctx) Snd.ctx.suspend(); }
    else if (Snd.ctx) Snd.ctx.resume();
  });
  window.addEventListener("resize", resize);
  // nút Quay lại của Android: trả true nếu game tự xử lý, false thì thoát app
  window.__back = function () {
    if (S.state === "paused") { resume(); return true; }
    if (document.querySelector(".overlay.show")) { hideOv(); refreshHome(); return true; }
    if (S.state === "play") { pause(); return true; }
    if (!$("scr-home").classList.contains("active")) { goHome(); return true; }
    return false;
  };

  // ================= Khởi động =================
  resize();
  S.showPlayer = true;
  refreshHome();
  updateDecor(0);
  requestAnimationFrame(frame);
  // cho kiểm thử
  window.__lumi = { S: S, get G() { return G; }, SET: SET, Store: Store, setLane: setLane, newGame: function (id) { newGame(id); }, hitThing: function (o) { hitThing(o); },
    step: function (sec, auto) { for (var i = 0; i < sec * 30; i++) { if (auto && G && G.cur && !G.cur.result) setLane(auto(G)); update(1 / 30); } render(0); },
    setTime: function (tod, bio) { S.tod = S.todT = tod; if (bio !== undefined) S.bio = S.bioTarget = bio; } };
})();
