/* Lumi – đường bay ánh sáng.
   Game từ vựng phản xạ: đốm sáng Lumi bay qua rừng theo ba làn, mỗi cổng mang ba từ,
   người chơi lái sang làn có từ đúng với thẻ ở trên. Vẽ giả 3D bằng canvas 2D, không cần thư viện. */
(function () {
  "use strict";

  var TOPICS = window.TOPICS || [];
  var $ = function (id) { return document.getElementById(id); };
  // Robot Mai Ca: khi game chạy trong app "Bạn Robot", báo sự kiện để robot khen, động viên, cử động. Chạy riêng thì bỏ qua.
  function maiCa(k, tu) { try { if (window.MaiCa) window.MaiCa.suKien(k, tu || ""); } catch (e) {} }

  // ================= Lưu tiến độ và cài đặt =================
  var Store = {
    key: "lumi.v1", d: null,
    load: function () {
      try { this.d = JSON.parse(localStorage.getItem(this.key)) || {}; } catch (e) { this.d = {}; }
      var d = this.d, def = { music: true, sfx: true, voice: true, chips: true, slow: false, mode: "journey", dir: "vi2en" };
      d.stars = d.stars || {}; d.best = d.best || {}; d.set = d.set || {};
      for (var k in def) if (d.set[k] === undefined) d.set[k] = def[k];
    },
    save: function () { try { localStorage.setItem(this.key, JSON.stringify(this.d)); } catch (e) {} },
    totalStars: function () { var s = 0; for (var k in this.d.stars) s += this.d.stars[k]; return s; },
    bestEndless: function () { var b = 0; for (var k in this.d.best) b = Math.max(b, this.d.best[k]); return b; }
  };
  Store.load();
  var SET = Store.d.set;

  // ================= Âm thanh (WebAudio, tự tổng hợp) =================
  var Snd = {
    ctx: null, master: null, music: null, sfx: null, echo: null, timer: null, chordIx: 0,
    init: function () {
      if (this.ctx) { if (this.ctx.state === "suspended") this.ctx.resume(); return; }
      var AC = window.AudioContext || window.webkitAudioContext; if (!AC) return;
      var c = this.ctx = new AC();
      this.master = c.createGain(); this.master.gain.value = 0.9; this.master.connect(c.destination);
      this.music = c.createGain(); this.music.gain.value = 0; this.music.connect(this.master);
      this.sfx = c.createGain(); this.sfx.gain.value = 0.8; this.sfx.connect(this.master);
      // tiếng vang nhẹ cho chuông
      var d = c.createDelay(1); d.delayTime.value = 0.27;
      var fb = c.createGain(); fb.gain.value = 0.38;
      var lp = c.createBiquadFilter(); lp.type = "lowpass"; lp.frequency.value = 2600;
      d.connect(lp); lp.connect(fb); fb.connect(d); lp.connect(this.master);
      this.echo = c.createGain(); this.echo.gain.value = 0.45; this.echo.connect(d);
      this.applyMusic();
    },
    applyMusic: function () {
      if (!this.ctx) return;
      var on = SET.music, t = this.ctx.currentTime;
      this.music.gain.cancelScheduledValues(t);
      this.music.gain.setTargetAtTime(on ? 0.16 : 0, t, 0.8);
      if (on && !this.timer) { this.chord(); var self = this; this.timer = setInterval(function () { self.chord(); }, 6000); }
      if (!on && this.timer) { clearInterval(this.timer); this.timer = null; }
    },
    // nhạc nền: hợp âm đệm chậm, vòng Am – F – C – G
    chord: function () {
      var c = this.ctx; if (!c) return;
      var CH = [[57, 60, 64, 71], [53, 57, 60, 67], [48, 55, 60, 64], [55, 59, 62, 66]];
      var notes = CH[this.chordIx++ % CH.length], t = c.currentTime;
      var lp = c.createBiquadFilter(); lp.type = "lowpass"; lp.frequency.value = 900; lp.Q.value = 0.4; lp.connect(this.music);
      notes.forEach(function (m, i) {
        [0, 7].forEach(function (det) {
          var o = c.createOscillator(), g = c.createGain();
          o.type = i === 3 ? "sine" : "triangle";
          o.frequency.value = 440 * Math.pow(2, (m - 69) / 12); o.detune.value = det - 3.5;
          g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(i === 3 ? 0.05 : 0.11, t + 2.2);
          g.gain.linearRampToValueAtTime(0.0001, t + 7.6);
          o.connect(g); g.connect(lp); o.start(t); o.stop(t + 7.8);
        });
      });
      // lấp lánh ngẫu nhiên phía trên
      if (Math.random() < 0.7) {
        var hi = [76, 79, 81, 83, 86][Math.floor(Math.random() * 5)];
        this.bell(440 * Math.pow(2, (hi - 69) / 12), 0.025, t + 1 + Math.random() * 3, this.music);
      }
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
    good: function (streak) {
      if (!SET.sfx || !this.ctx) return;
      var sc = [0, 2, 4, 7, 9, 12, 14, 16, 19, 21, 24], k = Math.min(streak, sc.length - 1), t = this.ctx.currentTime;
      var base = 523.25 * Math.pow(2, sc[k] / 12);
      this.bell(base, 0.22, t); this.bell(base * 1.5, 0.12, t + 0.09);
    },
    bad: function () {
      if (!SET.sfx || !this.ctx) return;
      var c = this.ctx, t = c.currentTime, o = c.createOscillator(), g = c.createGain();
      o.type = "sine"; o.frequency.setValueAtTime(180, t); o.frequency.exponentialRampToValueAtTime(55, t + 0.5);
      g.gain.setValueAtTime(0.35, t); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.6);
      o.connect(g); g.connect(this.sfx); o.start(t); o.stop(t + 0.65);
      this.bell(233, 0.06, t + 0.05);
    },
    swish: function () {
      if (!SET.sfx || !this.ctx) return;
      var c = this.ctx, t = c.currentTime, len = 0.18, buf = c.createBuffer(1, c.sampleRate * len, c.sampleRate), ch = buf.getChannelData(0);
      for (var i = 0; i < ch.length; i++) ch[i] = (Math.random() * 2 - 1) * Math.sin(Math.PI * i / ch.length);
      var s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain();
      s.buffer = buf; f.type = "bandpass"; f.frequency.setValueAtTime(900, t); f.frequency.linearRampToValueAtTime(2400, t + len); f.Q.value = 1.2;
      g.gain.value = 0.09; s.connect(f); f.connect(g); g.connect(this.sfx); s.start(t);
    },
    finish: function () {
      if (!SET.sfx || !this.ctx) return;
      var t = this.ctx.currentTime, self = this;
      [0, 4, 7, 12, 16].forEach(function (s, i) { self.bell(523.25 * Math.pow(2, s / 12), 0.16, t + i * 0.12); });
    }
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
      if (window.AndroidTTS && AndroidTTS.speak) { try { AndroidTTS.speak(text, "en-US", 0.85); return; } catch (e) {} }
      if (!("speechSynthesis" in window)) return;
      speechSynthesis.cancel();
      var u = new SpeechSynthesisUtterance(text); u.lang = "en-US"; u.rate = 0.85;
      if (this.voice) u.voice = this.voice;
      speechSynthesis.speak(u);
    }
  };
  if ("speechSynthesis" in window) { Voice.pick(); speechSynthesis.onvoiceschanged = function () { Voice.pick(); }; }

  // ================= Tiện ích =================
  function rnd(a, b) { return a + Math.random() * (b - a); }
  function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
  function shuffle(a) { for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)), t = a[i]; a[i] = a[j]; a[j] = t; } return a; }
  function hex(h) { h = h.replace("#", ""); return [parseInt(h.slice(0, 2), 16), parseInt(h.slice(2, 4), 16), parseInt(h.slice(4, 6), 16)]; }
  function mix(a, b, t) { return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t]; }
  function rgba(c, a) { return "rgba(" + (c[0] | 0) + "," + (c[1] | 0) + "," + (c[2] | 0) + "," + (a === undefined ? 1 : a) + ")"; }
  function seeded(s) { return function () { s |= 0; s = s + 0x6D2B79F5 | 0; var t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }

  // ================= Các vùng rừng (bảng màu) =================
  var BIOMES = [
    { name: "Rừng hoàng hôn", skyTop: "#2a1a4c", skyMid: "#b5526c", skyLow: "#ffb26e", sun: "#ffe0a8", fog: "#e98a7c", hill: "#a24f72", far: "#5e2c5c", near: "#30173f",
      ground: "#1a0f2c", tree: "#170b25", rim: "#ffc38c", glow: "#ffe3a6", path: "#ffd593", accent: "#ff9d7c", stars: 0.15 },
    { name: "Rừng đêm lam", skyTop: "#020818", skyMid: "#0b2a58", skyLow: "#2c7ca8", sun: "#d2f1ff", fog: "#2b6c95", hill: "#1f5a86", far: "#123962", near: "#0a2344",
      ground: "#040f20", tree: "#020913", rim: "#80e4ff", glow: "#a4f4ff", path: "#7fe8ff", accent: "#5fd3ff", stars: 1 },
    { name: "Thung lũng tím", skyTop: "#0d0522", skyMid: "#3b1a70", skyLow: "#a15bd9", sun: "#f4d8ff", fog: "#6c40a8", hill: "#583394", far: "#361c6b", near: "#1f1048",
      ground: "#0b0520", tree: "#08031a", rim: "#d8a8ff", glow: "#ecccff", path: "#c99eff", accent: "#ff7de0", stars: 0.8 },
    { name: "Suối ngọc", skyTop: "#021612", skyMid: "#0c4a45", skyLow: "#43b79d", sun: "#e2fff3", fog: "#2b8b79", hill: "#1f7464", far: "#114c43", near: "#08302b",
      ground: "#03140f", tree: "#010b08", rim: "#8cffd8", glow: "#bcffe8", path: "#80ffd2", accent: "#ffe27c", stars: 0.55 }
  ];
  BIOMES.forEach(function (b) { for (var k in b) if (typeof b[k] === "string" && b[k][0] === "#") b[k] = hex(b[k]); });
  var P = {}; // bảng màu đang hòa trộn

  // ================= Hằng số thế giới =================
  var LANE = 2.2, LANES = [-LANE, 0, LANE];
  var Z_PLAYER = 4.2, CAM_H = 3.0, FAR = 72, PATH_HALF = 3.5;
  var PLATE_Y = 1.3, PLATE_W = 1.95, PLATE_H = 0.78, PLAYER_Y = 0.95;
  var JOURNEY_GATES = 15, LIVES = 4;

  var cv = $("world"), ctx = cv.getContext("2d");
  var S = {
    W: 0, H: 0, dpr: 1, f: 1, vy: 1, hz: 0, t: 0, dist: 0, speed: 3, targetSpeed: 3,
    px: 0, lane: 1, camX: 0, curve: 0, turn: 0, shake: 0, bob: 0,
    bio: 0, bioTarget: 0, decor: [], nextDecor: 0, motes: [], trail: [], bursts: [], rings: [], gates: [],
    state: "menu", layers: [], vignette: null
  };

  // ---------- Ảnh đốm sáng (cache theo màu) ----------
  var glowCache = {}, glowCount = 0;
  function glow(c) {
    var key = ((c[0] >> 3) << 10) | ((c[1] >> 3) << 5) | (c[2] >> 3);
    var g = glowCache[key];
    if (g) return g;
    if (glowCount > 160) { glowCache = {}; glowCount = 0; }
    g = document.createElement("canvas"); g.width = g.height = 64;
    var x = g.getContext("2d"), gr = x.createRadialGradient(32, 32, 0, 32, 32, 32);
    gr.addColorStop(0, rgba(mix(c, [255, 255, 255], 0.6), 1)); gr.addColorStop(0.18, rgba(c, 0.85));
    gr.addColorStop(0.45, rgba(c, 0.25)); gr.addColorStop(1, rgba(c, 0));
    x.fillStyle = gr; x.fillRect(0, 0, 64, 64);
    glowCache[key] = g; glowCount++;
    return g;
  }
  function drawGlow(c, x, y, r, a) {
    if (r < 0.5) return;
    ctx.globalAlpha = a === undefined ? 1 : a;
    ctx.drawImage(glow(c), x - r, y - r, r * 2, r * 2);
    ctx.globalAlpha = 1;
  }

  // ---------- Kích thước ----------
  function resize() {
    S.dpr = Math.min(window.devicePixelRatio || 1, 2);
    S.W = window.innerWidth; S.H = window.innerHeight;
    cv.width = Math.round(S.W * S.dpr); cv.height = Math.round(S.H * S.dpr);
    var portrait = S.W < S.H * 0.9;
    S.f = portrait ? S.W * 0.72 : Math.min(S.W * 0.55, S.H * 1.0);
    S.vy = portrait ? clamp(S.H / S.W * 0.75, 1, 1.8) : 1; // màn dọc: kéo giãn chiều sâu theo chiều đứng
    S.hz = S.H * (portrait ? 0.33 : 0.37);
    buildLayers();
    var v = ctx.createRadialGradient(S.W / 2, S.H * 0.48, Math.min(S.W, S.H) * 0.35, S.W / 2, S.H * 0.5, Math.max(S.W, S.H) * 0.78);
    v.addColorStop(0, "rgba(0,0,0,0)"); v.addColorStop(1, "rgba(2,0,10,0.62)");
    S.vignette = v;
  }

  // Các lớp rừng xa vẽ sẵn dạng điểm, cuộn ngang theo thị sai
  function buildLayers() {
    var r = seeded(7), L = [];
    var specs = [
      { key: "hill", tile: 1.9, h: 0.16, kind: "hill", par: 0.010 },
      { key: "far", tile: 1.6, h: 0.13, kind: "trees", par: 0.022, count: 26, rmin: 0.018, rmax: 0.04 },
      { key: "near", tile: 1.4, h: 0.07, kind: "trees", par: 0.04, count: 22, rmin: 0.03, rmax: 0.06 }
    ];
    specs.forEach(function (sp) {
      var tw = S.W * sp.tile, ly = { key: sp.key, tw: tw, par: sp.par, kind: sp.kind, pts: [], blobs: [] };
      if (sp.kind === "hill") {
        var ph = r() * 9;
        for (var x = 0; x <= tw; x += 10) {
          var u = x / tw * Math.PI * 2;
          ly.pts.push([x, S.H * sp.h * (0.55 + 0.25 * Math.sin(u * 2 + ph) + 0.15 * Math.sin(u * 5 + ph * 2) + 0.05 * Math.sin(u * 13))]);
        }
      } else {
        for (var i = 0; i < sp.count; i++) {
          var bx = (i + r() * 0.8) / sp.count * tw, br = S.H * (sp.rmin + r() * (sp.rmax - sp.rmin));
          ly.blobs.push([bx, S.H * sp.h * (0.4 + r() * 0.7), br]);
        }
      }
      L.push(ly);
    });
    S.layers = L;
  }

  function drawLayer(ly, baseY) {
    var off = -(S.camX * S.W * ly.par) - S.turn * S.W * ly.par * 6;
    off = ((off % ly.tw) + ly.tw) % ly.tw - ly.tw;
    ctx.fillStyle = rgba(P[ly.key]);
    for (var rep = 0; rep < 3; rep++) {
      var ox = off + rep * ly.tw;
      if (ox > S.W || ox + ly.tw < 0) continue;
      ctx.beginPath();
      if (ly.kind === "hill") {
        ctx.moveTo(ox, baseY + 40);
        for (var i = 0; i < ly.pts.length; i++) ctx.lineTo(ox + ly.pts[i][0], baseY - ly.pts[i][1]);
        ctx.lineTo(ox + ly.tw, baseY + 40); ctx.closePath();
      } else {
        ctx.rect(ox, baseY - 2, ly.tw, 60);
        for (var j = 0; j < ly.blobs.length; j++) {
          var b = ly.blobs[j], cx = ox + b[0], cy = baseY - b[1];
          ctx.moveTo(cx + b[2], cy); ctx.arc(cx, cy, b[2], 0, Math.PI * 2);
          ctx.moveTo(cx + b[2] * 1.5, cy + b[2] * 0.5); ctx.arc(cx + b[2] * 0.8, cy + b[2] * 0.5, b[2] * 0.75, 0, Math.PI * 2);
          ctx.rect(cx - b[2] * 0.12, cy, b[2] * 0.24, b[1] + 4);
        }
      }
      ctx.fill();
    }
  }

  // Cây thiêng ở chân trời: thân to, tán tròn, quả cầu sáng đập nhịp
  function drawSpiritTree() {
    var x = S.W * 0.7 - S.camX * S.W * 0.016 - S.turn * S.W * 0.1, by = S.hz + 2, h = S.H * 0.3, w = h * 0.12;
    x = ((x % (S.W * 1.6)) + S.W * 1.6) % (S.W * 1.6) - S.W * 0.3;
    var c = mix(P.far, P.near, 0.5);
    ctx.fillStyle = rgba(c);
    ctx.beginPath();
    ctx.moveTo(x - w * 1.4, by); ctx.quadraticCurveTo(x - w * 0.4, by - h * 0.3, x - w * 0.5, by - h * 0.7);
    ctx.lineTo(x + w * 0.5, by - h * 0.7); ctx.quadraticCurveTo(x + w * 0.4, by - h * 0.3, x + w * 1.4, by); ctx.closePath(); ctx.fill();
    ctx.beginPath();
    var cl = [[0, -0.86, 0.3], [-0.32, -0.74, 0.22], [0.33, -0.76, 0.24], [-0.15, -1.02, 0.2], [0.2, -1.0, 0.19], [-0.5, -0.66, 0.13], [0.52, -0.68, 0.14]];
    cl.forEach(function (k) { var cx = x + k[0] * h, cy = by + k[1] * h, rr = k[2] * h; ctx.moveTo(cx + rr, cy); ctx.arc(cx, cy, rr, 0, Math.PI * 2); });
    ctx.fill();
    var pulse = 0.8 + 0.2 * Math.sin(S.t * 1.6);
    ctx.globalCompositeOperation = "lighter";
    drawGlow(P.glow, x + h * 0.04, by - h * 0.8, h * 0.28 * pulse, 0.55);
    drawGlow([255, 255, 255], x + h * 0.04, by - h * 0.8, h * 0.06, 0.9);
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

  // ---------- Đồ trang trí hai bên đường ----------
  function spawnDecor(d) {
    var side = Math.random() < 0.5 ? -1 : 1;
    if (Math.random() < 0.62) S.decor.push({ type: "tree", d: d, x: side * (PATH_HALF + 2 + Math.random() * Math.random() * 10), h: rnd(5, 10), seed: Math.random() * 1000, pods: Math.random() < 0.6 });
    if (Math.random() < 0.55) S.decor.push({ type: "shroom", d: d + rnd(0, 1), x: (Math.random() < 0.5 ? -1 : 1) * (PATH_HALF + rnd(0.25, 1.6)), h: rnd(0.25, 0.6), seed: Math.random() * 1000 });
    if (Math.random() < 0.7) S.decor.push({ type: "grass", d: d + rnd(0, 1), x: (Math.random() < 0.5 ? -1 : 1) * (PATH_HALF + rnd(0.05, 0.5)), h: rnd(0.3, 0.7), seed: Math.random() * 1000 });
  }
  function updateDecor() {
    while (S.nextDecor < S.dist + FAR) { spawnDecor(S.nextDecor); S.nextDecor += rnd(1.0, 2.4); }
    for (var i = S.decor.length - 1; i >= 0; i--) if (S.decor[i].d - S.dist < 0.4) S.decor.splice(i, 1);
    while (S.motes.length < 70) S.motes.push({ x: rnd(-14, 14), y: rnd(0.3, 6), d: S.dist + rnd(2, FAR), ph: Math.random() * 6.3, sp: rnd(0.4, 1.2) });
    for (var j = S.motes.length - 1; j >= 0; j--) {
      var m = S.motes[j];
      if (m.d - S.dist < 0.5) { m.d = S.dist + FAR - rnd(0, 6); m.x = rnd(-14, 14); m.y = rnd(0.3, 6); }
    }
  }

  function drawTree(o, z) {
    var fa = fogAmt(z), col = mix(P.tree, P.fog, fa * 0.85), a = fadeIn(z) * clamp((z - 2.2) / 5, 0, 1);
    var b = proj(o.x, 0, z), bx = b.x, by = b.y, s = b.s;
    var h = o.h * s * S.vy, w = 0.32 * s, sway = Math.sin(S.t * 0.7 + o.seed) * 0.04 * h;
    ctx.globalAlpha = a;
    ctx.fillStyle = rgba(col);
    ctx.beginPath();
    ctx.moveTo(bx - w * 1.5, by); ctx.quadraticCurveTo(bx - w * 0.3, by - h * 0.35, bx - w * 0.45 + sway, by - h * 0.78);
    ctx.lineTo(bx + w * 0.45 + sway, by - h * 0.78); ctx.quadraticCurveTo(bx + w * 0.3, by - h * 0.35, bx + w * 1.5, by); ctx.closePath();
    var r = seeded(o.seed | 0), cx = bx + sway, cy = by - h * 0.82, n = 5;
    var blobs = [];
    for (var i = 0; i < n; i++) {
      var bxx = cx + (r() - 0.5) * h * 0.42, byy = cy + (r() - 0.6) * h * 0.25, rr = h * (0.11 + r() * 0.1);
      blobs.push([bxx, byy, rr]);
      ctx.moveTo(bxx + rr, byy); ctx.arc(bxx, byy, rr, 0, Math.PI * 2);
    }
    ctx.fill();
    // viền sáng phía đường bay
    var toward = o.x < 0 ? 1 : -1;
    ctx.strokeStyle = rgba(P.rim, 0.5 * (1 - fa) * a);
    ctx.lineWidth = Math.max(1, s * 0.05);
    ctx.beginPath();
    blobs.forEach(function (k) {
      var a0 = toward > 0 ? -1.2 : Math.PI + 0.2, a1 = toward > 0 ? -0.2 : Math.PI + 1.2;
      ctx.moveTo(k[0] + Math.cos(a0) * k[2], k[1] + Math.sin(a0) * k[2]); ctx.arc(k[0], k[1], k[2], a0, a1);
    });
    ctx.stroke();
    ctx.globalAlpha = 1;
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
    ctx.globalAlpha = a;
    ctx.fillStyle = rgba(mix(P.tree, P.fog, fa * 0.6));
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
    ctx.strokeStyle = rgba(mix(P.path, P.rim, 0.5), 0.55 * a);
    ctx.lineWidth = Math.max(1, s * 0.025);
    ctx.beginPath();
    for (var i = -2; i <= 2; i++) {
      var sw = Math.sin(S.t * 1.8 + o.seed + i) * h * 0.12;
      ctx.moveTo(bx + i * s * 0.05, by);
      ctx.quadraticCurveTo(bx + i * s * 0.09, by - h * 0.6, bx + i * s * 0.16 + sw, by - h * (0.75 + 0.07 * Math.abs(i % 2)));
    }
    ctx.stroke();
  }

  // ---------- Đường bay ánh sáng ----------
  function drawPath() {
    var zs = [], z, step;
    for (z = FAR; z > 1.2; z -= step) { zs.push(z); step = z > 30 ? 4 : z > 12 ? 2 : 1; }
    zs.push(1.2);
    // nền đường
    ctx.beginPath();
    zs.forEach(function (zz, i) { var p = proj(-PATH_HALF, 0, zz); if (i) ctx.lineTo(p.x, p.y); else ctx.moveTo(p.x, p.y); });
    for (var i = zs.length - 1; i >= 0; i--) { var p = proj(PATH_HALF, 0, zs[i]); ctx.lineTo(p.x, p.y); }
    ctx.closePath();
    var g = ctx.createLinearGradient(0, S.hz, 0, S.H);
    g.addColorStop(0, rgba(P.path, 0.0)); g.addColorStop(0.1, rgba(P.path, 0.07)); g.addColorStop(1, rgba(P.path, 0.13));
    ctx.fillStyle = g; ctx.fill();
    // viền dây leo phát sáng
    ctx.globalCompositeOperation = "lighter";
    [-PATH_HALF, PATH_HALF].forEach(function (ex) {
      for (var pass = 0; pass < 2; pass++) {
        ctx.beginPath();
        zs.forEach(function (zz, i) { var p = proj(ex + Math.sin((S.dist + zz) * 0.6) * 0.06, 0.02, zz); if (i) ctx.lineTo(p.x, p.y); else ctx.moveTo(p.x, p.y); });
        ctx.strokeStyle = rgba(P.path, pass ? 0.7 : 0.16);
        ctx.lineWidth = pass ? 1.5 : 7;
        ctx.stroke();
      }
    });
    // chấm sáng chia làn, trôi theo quãng bay
    var start = Math.ceil((S.dist + 1.5) / 1.6) * 1.6;
    for (var d = start; d < S.dist + FAR * 0.8; d += 1.6) {
      var zz = d - S.dist, fa = fogAmt(zz);
      for (var k = -1; k <= 1; k += 2) {
        var q = proj(k * LANE / 2, 0.02, zz);
        drawGlow(P.path, q.x, q.y, q.s * 0.22, (1 - fa) * 0.75);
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
  function drawGate(g, z) {
    var a = fadeIn(z) * clamp((z - 2.4) / (Z_PLAYER - 2.4), 0, 1), fa = fogAmt(z), W = PATH_HALF - 0.15, i, p;
    if (a < 0.02) return;
    var col = g.result === "ok" ? [255, 226, 150] : g.result === "bad" ? [255, 140, 170] : P.rim;
    ctx.globalCompositeOperation = "lighter";
    // hai trụ và vòm
    for (var pass = 0; pass < 2; pass++) {
      ctx.beginPath();
      for (i = 0; i <= 24; i++) {
        var u = i / 24 * 2 - 1, x = u * W, y = 3.9 + 0.9 * (1 - u * u);
        if (i === 0) { p = proj(-W, 0, z); ctx.moveTo(p.x, p.y); }
        p = proj(x, y, z); ctx.lineTo(p.x, p.y);
      }
      p = proj(W, 0, z); ctx.lineTo(p.x, p.y);
      ctx.strokeStyle = rgba(col, (pass ? 0.85 : 0.18) * a * (1 - fa * 0.6));
      ctx.lineWidth = pass ? Math.max(1.2, proj(0, 0, z).s * 0.05) : Math.max(4, proj(0, 0, z).s * 0.22);
      ctx.stroke();
    }
    // nụ sáng trên vòm
    for (i = 0; i < 7; i++) {
      var uu = i / 6 * 2 - 1, q = proj(uu * W, 3.9 + 0.9 * (1 - uu * uu), z);
      drawGlow(i % 3 === 1 ? P.accent : col, q.x, q.y, q.s * 0.35, a * (0.6 + 0.4 * Math.sin(S.t * 3 + i)));
    }
    ctx.globalCompositeOperation = "source-over";
    // ba tấm chữ
    for (i = 0; i < 3; i++) {
      var c = proj(LANES[i], PLATE_Y, z), s = c.s, w = PLATE_W * s, h = PLATE_H * s;
      var top = proj(LANES[i], 3.9 + 0.9 * (1 - Math.pow(LANES[i] / W, 2)), z);
      var state = g.result ? (i === g.correct ? "ok" : i === g.chosen ? "bad" : "dim") : "idle";
      var pc = state === "ok" ? [255, 226, 150] : state === "bad" ? [255, 130, 160] : P.rim;
      var al = a * (state === "dim" ? 0.35 : 1);
      // dây treo
      ctx.strokeStyle = rgba(pc, 0.35 * al); ctx.lineWidth = 1;
      ctx.beginPath(); ctx.moveTo(c.x - w * 0.3, top.y); ctx.lineTo(c.x - w * 0.3, c.y - h / 2); ctx.moveTo(c.x + w * 0.3, top.y); ctx.lineTo(c.x + w * 0.3, c.y - h / 2); ctx.stroke();
      roundRect(c.x - w / 2, c.y - h / 2, w, h, h * 0.45);
      ctx.fillStyle = state === "ok" ? "rgba(70,45,10," + (0.72 * al) + ")" : "rgba(6,12,30," + (0.66 * al) + ")";
      ctx.fill();
      ctx.strokeStyle = rgba(pc, 0.95 * al); ctx.lineWidth = Math.max(1, s * 0.035); ctx.stroke();
      if (state !== "idle" || g.hot === i) {
        ctx.globalCompositeOperation = "lighter";
        drawGlow(pc, c.x, c.y, w * 0.7, (state === "ok" ? 0.45 : 0.22) * al);
        ctx.globalCompositeOperation = "source-over";
      }
      // chữ
      var txt = g.labels[i], fs = PLATE_H * 0.5 * s;
      ctx.font = "700 " + fs.toFixed(1) + "px Quicksand, 'Segoe UI', sans-serif";
      var tw = ctx.measureText(txt).width;
      if (tw > w * 0.88) { fs *= w * 0.88 / tw; ctx.font = "700 " + fs.toFixed(1) + "px Quicksand, 'Segoe UI', sans-serif"; }
      if (fs < 4) continue;
      ctx.fillStyle = state === "ok" ? "rgba(255,240,200," + al + ")" : "rgba(240,250,255," + al + ")";
      ctx.textAlign = "center"; ctx.textBaseline = "middle";
      ctx.fillText(txt, c.x, c.y + fs * 0.04);
    }
  }

  // ---------- Lumi ----------
  function drawPlayer() {
    var z = Z_PLAYER, y = PLAYER_Y + Math.sin(S.t * 3.2) * 0.07, p = proj(S.px, y, z), s = p.s, x = p.x, py = p.y;
    var tilt = clamp((LANES[S.lane] - S.px) * 0.25, -0.6, 0.6), r = s * 0.2;
    // bóng sáng dưới mặt đường
    var gp = proj(S.px, 0, z);
    ctx.globalCompositeOperation = "lighter";
    ctx.save(); ctx.translate(gp.x, gp.y); ctx.scale(1, 0.25);
    drawGlow(P.glow, 0, 0, s * 0.9, 0.35);
    ctx.restore();
    // vệt đuôi (hạt trong thế giới)
    for (var i = 0; i < S.trail.length; i++) {
      var t = S.trail[i], tz = t.d - S.dist;
      if (tz < 0.6) continue;
      var q = proj(t.x, t.y, tz);
      drawGlow(i % 4 ? P.glow : P.accent, q.x, q.y, q.s * 0.16 * t.life, t.life * 0.8);
    }
    drawGlow(P.glow, x, py, r * 4.2, 0.55);
    // hai cánh lá
    var flap = Math.sin(S.t * 14) * 0.35;
    ctx.globalCompositeOperation = "source-over";
    ctx.save(); ctx.translate(x, py); ctx.rotate(tilt);
    [-1, 1].forEach(function (side) {
      [[1.25, 1.0, 0.5], [2.15, 0.62, 0.34]].forEach(function (wv, n) {
        ctx.save(); ctx.rotate(side * (wv[0] + flap * (n ? -0.5 : 1)));
        ctx.beginPath(); ctx.ellipse(0, -r * (0.5 + wv[1]), r * wv[2], r * wv[1], 0, 0, Math.PI * 2);
        var wg = ctx.createLinearGradient(0, 0, 0, -r * 2.2);
        wg.addColorStop(0, rgba(P.glow, 0.75)); wg.addColorStop(1, rgba(P.glow, 0.08));
        ctx.fillStyle = wg; ctx.fill();
        ctx.strokeStyle = "rgba(255,255,255,0.55)"; ctx.lineWidth = Math.max(1, r * 0.05);
        ctx.stroke();
        ctx.restore();
      });
    });
    // mầm lá trên đỉnh
    ctx.save(); ctx.rotate(Math.sin(S.t * 2.4) * 0.15);
    ctx.strokeStyle = rgba(mix(P.glow, [120, 255, 170], 0.5), 0.95); ctx.lineWidth = Math.max(1, r * 0.09);
    ctx.beginPath(); ctx.moveTo(0, -r * 0.55); ctx.quadraticCurveTo(r * 0.05, -r * 0.95, r * 0.25, -r * 1.1); ctx.stroke();
    ctx.fillStyle = rgba(mix(P.glow, [120, 255, 170], 0.55), 0.95);
    ctx.beginPath(); ctx.ellipse(r * 0.42, -r * 1.12, r * 0.26, r * 0.12, -0.35, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
    // lõi sáng
    ctx.globalCompositeOperation = "lighter";
    drawGlow([255, 255, 255], 0, 0, r * 1.7, 1);
    drawGlow(P.glow, 0, 0, r * 2.4, 0.8);
    ctx.globalCompositeOperation = "source-over";
    ctx.fillStyle = "#fff"; ctx.beginPath(); ctx.arc(0, 0, r * 0.62, 0, Math.PI * 2); ctx.fill();
    // hai mắt nhỏ
    ctx.fillStyle = rgba(mix(P.tree, [20, 40, 80], 0.5), 0.9);
    ctx.beginPath(); ctx.ellipse(-r * 0.22, -r * 0.05, r * 0.08, r * 0.13, 0, 0, Math.PI * 2); ctx.ellipse(r * 0.22, -r * 0.05, r * 0.08, r * 0.13, 0, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
    S.playerScreen = { x: x, y: py, r: r };
  }

  // ---------- Hạt bùng sáng ----------
  function burst(x, y, c, n, spd) {
    for (var i = 0; i < n; i++) {
      var a = Math.random() * Math.PI * 2, v = rnd(0.3, 1) * spd;
      S.bursts.push({ x: x, y: y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - spd * 0.2, life: 1, dec: rnd(0.8, 1.6), c: c, r: rnd(4, 11) });
    }
    S.rings.push({ x: x, y: y, r: 10, life: 1, c: c });
  }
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
  }

  // ================= Vẽ một khung hình =================
  var STARS = (function () { var r = seeded(3), a = []; for (var i = 0; i < 120; i++) a.push([r(), r(), r() * 1.3 + 0.3, r() * 6]); return a; })();
  function blendPalette() {
    var n = BIOMES.length, fl = Math.floor(S.bio), A = BIOMES[((fl % n) + n) % n], B = BIOMES[(((fl + 1) % n) + n) % n];
    var t = S.bio - fl; t = t * t * (3 - 2 * t);
    for (var k in A) if (Array.isArray(A[k])) P[k] = mix(A[k], B[k], t);
    P.stars = A.stars + (B.stars - A.stars) * t;
  }

  function render(dt) {
    blendPalette();
    var W = S.W, H = S.H;
    ctx.setTransform(S.dpr, 0, 0, S.dpr, 0, 0);
    if (S.shake > 0) ctx.translate(rnd(-1, 1) * S.shake * 14, rnd(-1, 1) * S.shake * 10);
    // bầu trời
    var g = ctx.createLinearGradient(0, 0, 0, S.hz);
    g.addColorStop(0, rgba(P.skyTop)); g.addColorStop(0.6, rgba(P.skyMid)); g.addColorStop(1, rgba(P.skyLow));
    ctx.fillStyle = g; ctx.fillRect(-20, -20, W + 40, S.hz + 22);
    // sao
    if (P.stars > 0.05) {
      ctx.fillStyle = "#fff";
      for (var i = 0; i < STARS.length; i++) {
        var st = STARS[i], sy = st[1] * S.hz * 0.8;
        ctx.globalAlpha = P.stars * (0.35 + 0.65 * Math.abs(Math.sin(S.t * 0.8 + st[3]))) * (1 - sy / (S.hz * 0.9));
        ctx.fillRect(st[0] * W, sy, st[2], st[2]);
      }
      ctx.globalAlpha = 1;
    }
    // mặt trời / trăng
    ctx.globalCompositeOperation = "lighter";
    var sx = W * 0.36 - S.camX * W * 0.006 - S.turn * W * 0.03, sy2 = S.hz - H * 0.14;
    drawGlow(P.sun, sx, sy2, H * 0.42, 0.55);
    drawGlow(P.sun, sx, sy2, H * 0.07, 0.9);
    // tia sáng
    for (var rI = 0; rI < 4; rI++) {
      var rx = W * (0.15 + rI * 0.24) + Math.sin(S.t * 0.15 + rI) * 30, rw = W * 0.05 + rI * 12;
      var rg = ctx.createLinearGradient(0, 0, 0, S.hz + H * 0.2);
      rg.addColorStop(0, rgba(P.sun, 0.07)); rg.addColorStop(1, rgba(P.sun, 0));
      ctx.fillStyle = rg; ctx.beginPath();
      ctx.moveTo(rx, -10); ctx.lineTo(rx + rw, -10); ctx.lineTo(rx + rw * 2.6 + 120, S.hz + H * 0.2); ctx.lineTo(rx + 120, S.hz + H * 0.2); ctx.closePath(); ctx.fill();
    }
    ctx.globalCompositeOperation = "source-over";
    // lớp rừng xa
    drawLayer(S.layers[0], S.hz + 6);
    drawLayer(S.layers[1], S.hz + 4);
    drawSpiritTree();
    // sương ở chân trời
    var mg = ctx.createLinearGradient(0, S.hz - H * 0.1, 0, S.hz + H * 0.08);
    mg.addColorStop(0, rgba(P.fog, 0)); mg.addColorStop(0.6, rgba(P.fog, 0.55)); mg.addColorStop(1, rgba(P.fog, 0.15));
    ctx.fillStyle = mg; ctx.fillRect(-20, S.hz - H * 0.1, W + 40, H * 0.18);
    drawLayer(S.layers[2], S.hz + 3);
    // mặt đất
    var gg = ctx.createLinearGradient(0, S.hz, 0, H);
    gg.addColorStop(0, rgba(mix(P.fog, P.ground, 0.55))); gg.addColorStop(0.12, rgba(P.ground)); gg.addColorStop(1, rgba(mix(P.ground, [0, 0, 0], 0.55)));
    ctx.fillStyle = gg; ctx.fillRect(-20, S.hz, W + 40, H - S.hz + 20);
    // dải rêu sáng trôi qua: cảm giác tốc độ
    for (var sd = Math.floor(S.dist / 4) * 4 + 4; sd < S.dist + FAR * 0.7; sd += 4) {
      var z1 = sd - S.dist, z2 = z1 + 2;
      if (z1 < 1.2) continue;
      var y1 = proj(0, 0, z1).y, y2 = proj(0, 0, z2).y;
      ctx.fillStyle = rgba(P.rim, 0.045 * (1 - fogAmt(z1)));
      ctx.fillRect(-20, y2, W + 40, y1 - y2);
    }
    drawPath();

    // vật thể sắp theo chiều sâu
    var items = [], k;
    for (k = 0; k < S.decor.length; k++) { var o = S.decor[k], z = o.d - S.dist; if (z > 0.8 && z < FAR) items.push([z, o]); }
    for (k = 0; k < S.gates.length; k++) { var gt = S.gates[k], gz = gt.d - S.dist; if (gz > 0.9 && gz < FAR) items.push([gz, gt]); }
    items.sort(function (a, b) { return b[0] - a[0]; });
    var playerDrawn = false;
    for (k = 0; k < items.length; k++) {
      var it = items[k];
      if (!playerDrawn && it[0] < Z_PLAYER && S.showPlayer) { drawPlayer(); playerDrawn = true; }
      var ob = it[1];
      if (ob.labels) drawGate(ob, it[0]);
      else if (ob.type === "tree") drawTree(ob, it[0]);
      else if (ob.type === "shroom") drawShroom(ob, it[0]);
      else drawGrass(ob, it[0]);
    }
    if (!playerDrawn && S.showPlayer) drawPlayer();

    // đom đóm
    ctx.globalCompositeOperation = "lighter";
    for (k = 0; k < S.motes.length; k++) {
      var m = S.motes[k], mz = m.d - S.dist;
      if (mz < 0.6 || mz > FAR) continue;
      var mp = proj(m.x + Math.sin(S.t * m.sp + m.ph) * 0.4, m.y + Math.sin(S.t * m.sp * 1.3 + m.ph) * 0.3, mz);
      drawGlow(k % 5 ? P.glow : P.accent, mp.x, mp.y, mp.s * 0.12 + 1.5, (1 - fogAmt(mz)) * (0.5 + 0.5 * Math.sin(S.t * 2.5 + m.ph)) * fadeIn(mz));
    }
    ctx.globalCompositeOperation = "source-over";
    drawBursts(dt);
    // tối góc
    ctx.setTransform(S.dpr, 0, 0, S.dpr, 0, 0);
    ctx.fillStyle = S.vignette; ctx.fillRect(0, 0, W, H);
  }

  // ================= Luật chơi =================
  var G = null; // ván đang chơi
  function topicById(id) { for (var i = 0; i < TOPICS.length; i++) if (TOPICS[i].id === id) return TOPICS[i]; return null; }
  function wordObj(t, w) { return { en: w[0], vi: w[1], icon: w[2], topic: t }; }

  function newGame(topicId) {
    lastTopic = topicId;
    var pool = [], topics = topicId === "all" ? TOPICS : [topicById(topicId)];
    topics.forEach(function (t) { t.words.forEach(function (w) { pool.push(wordObj(t, w)); }); });
    G = {
      topicId: topicId, mode: SET.mode, dir: SET.dir, pool: pool, deck: shuffle(pool.slice()), lives: LIVES,
      score: 0, streak: 0, bestStreak: 0, correct: 0, asked: 0, missed: [], cur: null, ended: false, endTimer: 0, last: null
    };
    S.state = "play"; S.gates = []; S.trail = []; S.bursts = []; S.rings = [];
    maiCa("bat_dau", topicId);
    S.lane = 1; S.speed = Math.min(S.speed, 4);
    S.targetSpeed = baseSpeed();
    S.bioTarget = Math.ceil(S.bio);
    S.showPlayer = true;
    spawnGate(true);
    hudInit();
  }
  function baseSpeed() { return SET.slow ? 5.2 : 7; }
  function maxSpeed() { return G && G.mode === "endless" ? 19 : 15.5; }

  function nextWord() {
    if (!G.deck.length) G.deck = shuffle(G.pool.slice());
    var w = G.deck.pop();
    if (G.last && w.en === G.last.en && G.deck.length) { G.deck.unshift(w); w = G.deck.pop(); }
    G.last = w;
    return w;
  }
  function distractors(w) {
    var same = w.topic.words.map(function (x) { return wordObj(w.topic, x); }).filter(function (x) { return x.en !== w.en && x.vi !== w.vi; });
    if (same.length < 2) same = G.pool.filter(function (x) { return x.en !== w.en && x.vi !== w.vi; });
    shuffle(same);
    var out = [];
    for (var i = 0; i < same.length && out.length < 2; i++) {
      if (out.some(function (o) { return o.en === same[i].en || o.vi === same[i].vi; })) continue;
      out.push(same[i]);
    }
    return out;
  }
  function spawnGate(first) {
    var w = nextWord(), opts = shuffle([w].concat(distractors(w)));
    var lead = first ? 46 : clamp(40 + (S.targetSpeed - 7) * 1.2, 40, 54);
    var g = {
      d: S.dist + Z_PLAYER + lead, word: w, opts: opts, correct: opts.indexOf(w), chosen: -1, result: null, hot: S.lane,
      labels: opts.map(function (o) { return G.dir === "en2vi" ? o.vi : o.en; })
    };
    S.gates.push(g);
    G.cur = g;
    showQuestion(g);
  }

  function resolveGate(g) {
    g.chosen = S.lane;
    G.asked++;
    var ok = g.chosen === g.correct, ps = S.playerScreen || { x: S.W / 2, y: S.H * 0.6 };
    if (ok) {
      g.result = "ok"; G.correct++; G.streak++; G.bestStreak = Math.max(G.bestStreak, G.streak);
      G.score += 10 + 2 * Math.min(G.streak, 15);
      S.targetSpeed = Math.min(maxSpeed(), S.targetSpeed + 0.45);
      burst(ps.x, ps.y, [255, 226, 150], 34, 340); burst(ps.x, ps.y, P.glow, 18, 220);
      Snd.good(G.streak - 1);
      Voice.say(g.word.en);
      maiCa("dung", g.word.en);
      toast(g.word.en + " · " + g.word.vi, false);
    } else {
      g.result = "bad"; G.lives--; G.streak = 0;
      if (!G.missed.some(function (m) { return m.en === g.word.en; })) G.missed.push(g.word);
      S.targetSpeed = Math.max(baseSpeed(), S.targetSpeed * 0.82); S.speed *= 0.7;
      S.shake = 1; flash("rgba(255,60,110,0.28)");
      burst(ps.x, ps.y, [255, 120, 160], 22, 260);
      Snd.bad();
      Voice.say(g.word.en);
      if (G.lives > 0) maiCa("sai", g.word.en);
      toast("Đúng là: " + g.word.en + " · " + g.word.vi, true);
    }
    revealCard(g, ok);
    hudUpdate();
    var passed = G.asked;
    if (G.lives <= 0) { endGame(false); return; }
    if (G.mode === "journey" && passed >= JOURNEY_GATES) { endGame(true); return; }
    if (passed % 5 === 0) { S.bioTarget += 1; showBiome(); }
    spawnGate(false);
  }

  function endGame(win) {
    G.ended = true; G.win = win; G.endTimer = 1.6;
    // Hành trình đủ 15 cổng: thắng; hết cánh sáng: Bay mãi thì là hết lượt (vẫn khen), Hành trình thì động viên chơi lại
    maiCa(win ? "thang" : G.mode === "endless" && G.correct >= 10 ? "xong" : "thua");
    S.targetSpeed = win ? 4 : 0.6;
    if (win) { Snd.finish(); var ps = S.playerScreen; if (ps) { burst(ps.x, ps.y, [255, 230, 160], 60, 420); } }
    $("chips").classList.add("off");
  }

  function update(dt) {
    S.t += dt;
    S.speed += (S.targetSpeed - S.speed) * Math.min(1, dt * 1.6);
    S.dist += S.speed * dt;
    S.bio += (S.bioTarget - S.bio) * Math.min(1, dt * 0.45);
    if (Math.abs(S.bioTarget - S.bio) < 0.001) S.bio = S.bioTarget;
    var ct = Math.sin(S.dist * 0.011) * 0.9 + Math.sin(S.dist * 0.029 + 1) * 0.45;
    S.curve += (ct - S.curve) * Math.min(1, dt * 0.8);
    S.turn += S.curve * S.speed * dt * 0.01;
    S.px += (LANES[S.lane] - S.px) * Math.min(1, dt * 11);
    S.camX += (S.px * 0.35 - S.camX) * Math.min(1, dt * 4);
    S.shake = Math.max(0, S.shake - dt * 2.5);
    updateDecor();
    // vệt đuôi
    if (S.showPlayer) {
      S.trail.push({ x: S.px + rnd(-0.08, 0.08), y: PLAYER_Y + Math.sin(S.t * 3.2) * 0.07 + rnd(-0.08, 0.08), d: S.dist + Z_PLAYER - 0.15, life: 1 });
      for (var i = S.trail.length - 1; i >= 0; i--) { var t = S.trail[i]; t.life -= dt * 1.4; t.y += dt * 0.15; if (t.life <= 0 || t.d - S.dist < 0.6) S.trail.splice(i, 1); }
    }
    if (S.state === "play" && G) {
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
    requestAnimationFrame(frame);
  }

  // ================= HUD và màn hình =================
  function show(id) {
    ["scr-home", "scr-topics", "scr-result"].forEach(function (s) { $(s).classList.toggle("active", s === id); });
    $("hud").classList.toggle("hidden", id !== "hud");
  }
  function hudInit() {
    show("hud");
    var lv = $("lives"); lv.innerHTML = "";
    for (var i = 0; i < LIVES; i++) lv.appendChild(document.createElement("i"));
    $("prog").style.display = G.mode === "journey" ? "" : "none";
    $("chips").classList.toggle("off", !SET.chips);
    hudUpdate();
  }
  function hudUpdate() {
    var lv = $("lives").children;
    for (var i = 0; i < lv.length; i++) lv[i].classList.toggle("off", i >= G.lives);
    $("score").textContent = G.score;
    var st = $("streak"); st.textContent = "chuỗi ×" + G.streak; st.classList.toggle("hot", G.streak >= 3);
    $("prog-text").textContent = G.asked + "/" + JOURNEY_GATES;
    $("prog-fill").style.width = (G.asked / JOURNEY_GATES * 100) + "%";
  }
  function showQuestion(g) {
    var card = $("card"), w = g.word;
    card.className = "card pop" + (G.dir === "listen" ? " listen" : "");
    void card.offsetWidth;
    if (G.dir === "vi2en") {
      $("card-ask").textContent = "Chọn từ tiếng Anh";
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
    var chips = $("chips").children;
    for (var i = 0; i < 3; i++) { chips[i].textContent = g.labels[i]; chips[i].className = "chip" + (i === S.lane ? " cur" : ""); }
  }
  function revealCard(g, ok) {
    var card = $("card");
    card.className = "card " + (ok ? "good" : "bad");
    $("card-emoji").textContent = g.word.icon;
    $("card-word").textContent = G.dir === "en2vi" ? g.word.vi : g.word.en;
    $("card-sub").textContent = G.dir === "en2vi" ? g.word.en : g.word.vi;
    var chips = $("chips").children;
    for (var i = 0; i < 3; i++) chips[i].className = "chip" + (i === g.correct ? " ok" : i === g.chosen ? " no" : "");
  }
  function syncChips() {
    if (!G || !G.cur || G.cur.result) return;
    var chips = $("chips").children;
    for (var i = 0; i < 3; i++) chips[i].classList.toggle("cur", i === S.lane);
  }
  function toast(text, bad) {
    var t = $("toast"); t.textContent = text; t.className = "toast";
    void t.offsetWidth; t.className = "toast show" + (bad ? " bad" : "");
  }
  function showBiome() {
    var b = BIOMES[S.bioTarget % BIOMES.length], el = $("biome");
    el.textContent = b.name; el.className = "biome"; void el.offsetWidth; el.className = "biome show";
  }
  function flash(c) { var f = $("flash"); f.style.transition = "none"; f.style.background = c; f.style.opacity = 1; void f.offsetWidth; f.style.transition = "opacity .6s"; f.style.opacity = 0; }

  function showResult() {
    S.state = "result";
    var t = G.topicId === "all" ? { vi: "Mọi khu rừng" } : topicById(G.topicId), stars = 0, key = G.topicId + ":" + G.dir;
    if (G.mode === "journey" && G.win) {
      var miss = G.asked - G.correct; stars = miss === 0 ? 3 : miss <= 2 ? 2 : 1;
      if (stars > (Store.d.stars[key] || 0)) Store.d.stars[key] = stars;
    }
    var newBest = false;
    if (G.mode === "endless" && G.score > (Store.d.best[key] || 0)) { Store.d.best[key] = G.score; newBest = true; }
    Store.save();
    $("res-kicker").textContent = (G.mode === "journey" ? "Hành trình" : "Bay mãi") + " · " + t.vi + " · " + dirName(G.dir);
    $("res-title").textContent = G.mode === "journey"
      ? (G.win ? (stars === 3 ? "Ánh sáng rực rỡ!" : "Lumi đã tới Cây Thiêng") : "Ánh sáng tạm tắt")
      : (newBest ? "Kỷ lục mới!" : "Kết thúc chuyến bay");
    var sh = "";
    if (G.mode === "journey") for (var i = 0; i < 3; i++) sh += '<span class="' + (i < stars ? "on" : "") + '">✦</span>';
    $("res-stars").innerHTML = sh;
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
    if (!G.missed.length) $("res-words-wrap").querySelector("h3").textContent = "Không sai từ nào. Tuyệt vời!";
    else $("res-words-wrap").querySelector("h3").textContent = "Từ cần ôn lại";
    show("scr-result");
    toMenuWorld(false);
  }
  function dirName(d) { return d === "vi2en" ? "Nghĩa → Từ" : d === "en2vi" ? "Từ → Nghĩa" : "Nghe → Từ"; }

  function toMenuWorld(showP) {
    S.gates = []; S.targetSpeed = 3; S.lane = 1; S.showPlayer = showP;
  }
  function goHome() {
    G = null; S.state = "menu"; toMenuWorld(true); S.bioTarget = Math.ceil(S.bio / BIOMES.length - 0.001) * BIOMES.length;
    show("scr-home"); refreshHome(); hideOv();
  }
  function goTopics() {
    G = null; S.state = "menu"; toMenuWorld(false);
    show("scr-topics"); buildTopics(); hideOv();
  }
  function refreshHome() {
    $("home-stars").textContent = "✦ " + Store.totalStars();
    $("home-best").textContent = "Kỷ lục bay mãi: " + Store.bestEndless();
  }

  // ---------- Lưới chủ đề ----------
  function buildTopics() {
    segSet("seg-mode", SET.mode); segSet("seg-dir", SET.dir);
    $("topic-stars").textContent = "✦ " + Store.totalStars();
    var grid = $("topic-grid"); grid.innerHTML = "";
    var list = [{ id: "all", vi: "Mọi khu rừng", en: "All topics", icon: "🌳", words: { length: TOPICS.reduce(function (a, t) { return a + t.words.length; }, 0) } }].concat(TOPICS);
    list.forEach(function (t) {
      var b = document.createElement("button"), key = t.id + ":" + SET.dir;
      b.className = "node" + (t.id === "all" ? " all" : "");
      var info;
      if (SET.mode === "journey") { var s = Store.d.stars[key] || 0, h = ""; for (var i = 0; i < 3; i++) h += '<span class="' + (i < s ? "on" : "") + '">✦</span>'; info = h; }
      else info = Store.d.best[key] ? "<span class='on'>" + Store.d.best[key] + "</span>" : "";
      b.innerHTML = '<div class="ring"></div><b></b><small></small><div class="st">' + info + "</div>";
      b.querySelector(".ring").textContent = t.icon;
      b.querySelector("b").textContent = t.vi;
      b.querySelector("small").textContent = t.en + " · " + t.words.length + " từ";
      b.onclick = function () { Snd.init(); Snd.applyMusic(); newGame(t.id); };
      grid.appendChild(b);
    });
  }
  function segSet(id, v) { var bs = $(id).children; for (var i = 0; i < bs.length; i++) bs[i].classList.toggle("on", bs[i].dataset.v === v); }
  $("seg-mode").onclick = function (e) { var b = e.target.closest("button"); if (!b) return; SET.mode = b.dataset.v; Store.save(); buildTopics(); };
  $("seg-dir").onclick = function (e) { var b = e.target.closest("button"); if (!b) return; SET.dir = b.dataset.v; Store.save(); buildTopics(); };

  // ---------- Lớp phủ ----------
  function showOv(id) { hideOv(); $(id).classList.add("show"); }
  function hideOv() { var o = document.querySelectorAll(".overlay.show"); for (var i = 0; i < o.length; i++) o[i].classList.remove("show"); }
  function pause() { if (S.state !== "play" || (G && G.ended)) return; S.state = "paused"; showOv("ov-pause"); if ("speechSynthesis" in window) speechSynthesis.cancel(); }
  function resume() { if (S.state !== "paused") return; hideOv(); S.state = "play"; lastT = 0; }
  function again() { var id = G ? G.topicId : lastTopic; hideOv(); newGame(id); }
  var lastTopic = "fruits";

  document.addEventListener("click", function (e) {
    var b = e.target.closest("[data-act]"); if (!b) return;
    Snd.init(); Snd.applyMusic();
    var a = b.dataset.act;
    if (a === "start") goTopics();
    else if (a === "help") showOv("ov-help");
    else if (a === "settings") { syncToggles(); showOv("ov-settings"); }
    else if (a === "close") { hideOv(); refreshHome(); }
    else if (a === "home") goHome();
    else if (a === "topics") goTopics();
    else if (a === "resume") resume();
    else if (a === "again") again();
    else if (a === "reset") { if (confirm("Xóa hết sao và kỷ lục đã lưu?")) { Store.d.stars = {}; Store.d.best = {}; Store.save(); refreshHome(); } }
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
    l = clamp(l, 0, 2);
    if (l !== S.lane) { S.lane = l; Snd.swish(); syncChips(); }
  }
  document.addEventListener("keydown", function (e) {
    var k = e.key;
    if (S.state === "play") {
      if (k === "ArrowLeft" || k === "a" || k === "A") { setLane(S.lane - 1); e.preventDefault(); }
      else if (k === "ArrowRight" || k === "d" || k === "D") { setLane(S.lane + 1); e.preventDefault(); }
      else if (k === "1" || k === "2" || k === "3") setLane(+k - 1);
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
  // vuốt hoặc chạm trên màn chơi
  var touch = null;
  cv.addEventListener("pointerdown", function (e) { touch = { x: e.clientX, y: e.clientY, t: performance.now() }; });
  cv.addEventListener("pointerup", function (e) {
    if (!touch || S.state !== "play") { touch = null; return; }
    var dx = e.clientX - touch.x, dy = e.clientY - touch.y;
    if (Math.abs(dx) > 30 && Math.abs(dx) > Math.abs(dy)) setLane(S.lane + (dx > 0 ? 1 : -1));
    else if (Math.abs(dx) < 12 && Math.abs(dy) < 12) setLane(e.clientX < S.W / 3 ? 0 : e.clientX > S.W * 2 / 3 ? 2 : 1);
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
  for (var w = 0; w < 50; w++) updateDecor();
  requestAnimationFrame(frame);
  // cho kiểm thử
  window.__lumi = { S: S, get G() { return G; }, setLane: setLane, newGame: function (id) { newGame(id); },
    step: function (sec, auto) { for (var i = 0; i < sec * 30; i++) { if (auto && G && G.cur && !G.cur.result) setLane(auto(G)); update(1 / 30); } render(0); } };
})();
