/* Lumi – nhạc nền tự tổng hợp bằng WebAudio, không dùng tệp âm thanh nên chạy được khi không có mạng.
   Sáu bản nhạc tự soạn, nhịp vui, mỗi bản hợp một cảnh. Giai điệu ghi theo bậc âm của giọng:
   1–7 là bậc, ' lên một quãng tám, , xuống một quãng tám, - ngân tiếp, . nghỉ; mỗi ký hiệu dài một móc đơn. */
(function () {
  "use strict";
  var MAJOR = [0, 2, 4, 5, 7, 9, 11], MIXO = [0, 2, 4, 5, 7, 9, 10];

  var TRACKS = [
    { name: "Nắng sớm", root: 48, mo: 24, scale: MAJOR, bpm: 118, lead: "marimba", chords: [1, 5, 6, 4, 1, 5, 4, 5],
      mel: "5 . 3 5 6 5 3 . | 2 . 7, 2 5 . 4 . | 3 . 1 3 6 5 3 . | 4 3 4 6 5 - - . | 1' . 7 6 5 . 3 . | 2 3 4 5 7 - 5 . | 6 5 4 6 5 4 3 2 | 2 . 5, 7, 1 - - .",
      kick: "x.......x.......", snare: "....x.......x...", hat: "..x...x...x...x.", bass: "R.....F.R...F...", stab: "..x...x...x...x." },
    { name: "Mây bông", root: 53, mo: 12, scale: MAJOR, bpm: 104, lead: "flute", chords: [1, 6, 4, 5, 1, 6, 2, 5],
      mel: "1 - 3 5 6 - 5 . | 6 - 5 3 2 - . . | 4 - 6 1' 6 - 4 . | 5 - - 3 2 - - . | 3 4 5 . 5 6 5 . | 6 1' 6 5 3 - . . | 2 3 4 2 6 5 4 2 | 5 - 7, - 1 - - .",
      kick: "x.......x.......", snare: "....x.......x...", snareVol: 0.55, shaker: "x.xxx.xxx.xxx.xx", bass: "R.....R.F.....F.", stab: "x.......x.......", stabKind: "pad" },
    { name: "Sóng vui", root: 55, mo: 12, scale: MAJOR, bpm: 124, lead: "steel", chords: [1, 4, 5, 1, 1, 4, 5, 1],
      mel: "1 . 3 . 5 3 . 5 | 6 . 4 . 6 1' . 6 | 5 . 4 . 2 7, . 2 | 3 . 1 . 1 - . . | 5 5 . 3 5 6 5 3 | 4 6 . 4 6 1' 6 4 | 5 . 2' . 1' 7 6 5 | 1' . 5 . 1' - . .",
      kick: "x.....x.x.....x.", snare: "....x.......x...", shaker: "x.x.x.x.x.x.x.x.", bass: "R..F..R.O..F..R.", stab: "..x..x....x..x.." },
    { name: "Cát vàng", root: 50, mo: 12, scale: MIXO, bpm: 110, lead: "pluck", chords: [1, 7, 4, 1, 1, 7, 4, 5],
      mel: "1 2 3 5 3 2 1 . | 7, 1 2 4 2 1 7, . | 4 5 6 1' 6 5 4 . | 3 - 2 - 1 - . . | 5 . 5 6 5 3 . 1 | 2 . 2 4 2 7, . 5, | 4 5 6 5 4 3 2 4 | 3 - 2 - 5, - . .",
      kick: "x...x...x...x...", tom: "......x.......x.", snare: "....x.......x...", snareVol: 0.5, shaker: "..x...x...x...x.", bass: "R.R...F.R.R...F." },
    { name: "Tuyết lấp lánh", root: 57, mo: 12, scale: MAJOR, bpm: 120, lead: "glock", chords: [1, 5, 6, 3, 4, 1, 4, 5],
      mel: "3 . 5 . 1' . 5 . | 7 . 5 . 2' . 7 . | 1' . 6 . 3 . 6 . | 5 . 3 . 7, . 3 . | 4 6 1' 6 4 6 1' . | 3 5 1' 5 3 5 1' . | 6 5 4 3 2 4 6 1' | 7 - 5 - 2' - - .",
      kick: "x.......x.......", snare: "....x.......x...", snareVol: 0.5, shaker: "x.x.x.x.x.x.x.x.", bass: "R...R...F...F...", stab: "x...x...x...x..." },
    { name: "Đốm sáng nhỏ", root: 51, mo: 24, scale: MAJOR, bpm: 96, lead: "box", chords: [1, 4, 1, 5, 6, 4, 5, 1],
      mel: "1 . 5, . 1 3 5 . | 6 . 4 . 6 1' 6 . | 5 . 3 . 1 3 5 . | 2 - 5, - 7, - . . | 1 . 3 . 6 5 3 . | 4 . 6 . 1' 6 4 . | 5 4 3 2 5 - 7, . | 1 - - . . . . .",
      kick: "x...........x...", shaker: "..x...x...x...x.", bass: "R.......F.......", stab: "x.......x.......", stabKind: "pad" }
  ];
  TRACKS.forEach(function (tr) { tr.notes = tr.mel.replace(/\|/g, " ").trim().split(/\s+/); });

  function midiF(m) { return 440 * Math.pow(2, (m - 69) / 12); }
  function deg(tr, k) { k -= 1; var o = Math.floor(k / 7), i = ((k % 7) + 7) % 7; return tr.root + tr.scale[i] + 12 * o; }

  function Music(ctx, dest) {
    this.c = ctx;
    this.out = ctx.createGain(); this.out.gain.value = 1; this.out.connect(dest);
    this.track = -1; this.want = -1; this.step = 0; this.next = 0; this.timer = null;
    var len = Math.floor(ctx.sampleRate * 0.6), b = ctx.createBuffer(1, len, ctx.sampleRate), d = b.getChannelData(0);
    for (var i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
    this.noise = b;
  }
  Music.TRACKS = TRACKS;
  var M = Music.prototype;

  M.play = function (ix) {
    ix = Math.max(0, Math.min(TRACKS.length - 1, ix | 0));
    this.want = ix;
    if (!this.timer) { this.track = ix; this.step = 0; this.next = this.c.currentTime + 0.08; var self = this; this.timer = setInterval(function () { self.tick(); }, 40); }
  };
  M.stop = function () { if (this.timer) clearInterval(this.timer); this.timer = null; this.track = -1; };
  M.tick = function () {
    var c = this.c;
    if (c.state !== "running") return;
    if (this.next < c.currentTime - 0.2) this.next = c.currentTime + 0.05; // vừa bị tạm dừng: bắt nhịp lại
    var guard = 0;
    while (this.next < c.currentTime + 0.25 && guard++ < 64) {
      if (this.want !== this.track && this.step % 16 === 0) { this.track = this.want; this.step = 0; } // đổi bản ở đầu ô nhịp
      var tr = TRACKS[this.track]; if (!tr) return;
      this.playStep(tr, this.step, this.next);
      this.next += 60 / tr.bpm / 4; this.step++;
    }
  };
  M.playStep = function (tr, s, t) {
    var st = 60 / tr.bpm / 4, pos = s % 16, bar = Math.floor(s / 16) % tr.chords.length, cd = tr.chords[bar], root = deg(tr, cd);
    if (tr.kick && tr.kick[pos] === "x") this.kick(t);
    if (tr.snare && tr.snare[pos] === "x") this.snare(t, tr.snareVol || 1);
    if (tr.hat && tr.hat[pos] === "x") this.hat(t);
    if (tr.shaker && tr.shaker[pos] === "x") this.shaker(t);
    if (tr.tom && tr.tom[pos] === "x") this.tom(t);
    var bc = tr.bass && tr.bass[pos];
    if (bc && bc !== ".") {
      var bm = root + (bc === "F" ? deg(tr, cd + 4) - root : bc === "T" ? deg(tr, cd + 2) - root : bc === "O" ? 12 : 0);
      while (bm > 52) bm -= 12; while (bm < 36) bm += 12;
      this.bass(midiF(bm), t, st * 1.8);
    }
    if (tr.stab && tr.stab[pos] === "x") this.stab([deg(tr, cd) + 12, deg(tr, cd + 2) + 12, deg(tr, cd + 4) + 12], t, tr.stabKind === "pad" ? st * 7 : st * 1.5, tr.stabKind);
    if (pos % 2 === 0) {
      var ti = Math.floor(s / 2) % tr.notes.length, m = tr.notes[ti].match(/^([1-7])([',]*)$/);
      if (m) {
        var n = 1; while (n < 8 && tr.notes[(ti + n) % tr.notes.length] === "-") n++;
        var mid = deg(tr, +m[1]) + tr.mo;
        for (var k = 0; k < m[2].length; k++) mid += m[2][k] === "'" ? 12 : -12;
        this.lead(tr.lead, midiF(mid), t, st * 2 * n);
      }
    }
  };

  // ---------- Nhạc cụ ----------
  M.env = function (g, t, a, peak, dur) {
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(peak, t + a); g.gain.exponentialRampToValueAtTime(0.0001, t + Math.max(dur, a + 0.02));
  };
  M.osc = function (type, f, t, dur, peak, a, dest) {
    var c = this.c, o = c.createOscillator(), g = c.createGain();
    o.type = type; o.frequency.value = f; this.env(g, t, a || 0.005, peak, dur);
    o.connect(g); g.connect(dest || this.out); o.start(t); o.stop(t + dur + 0.05);
    return o;
  };
  M.lead = function (kind, f, t, dur) {
    if (kind === "marimba") { this.osc("sine", f, t, Math.min(dur, 0.45) + 0.15, 0.16); this.osc("sine", f * 4, t, 0.1, 0.03); }
    else if (kind === "flute") { this.osc("triangle", f, t, dur + 0.08, 0.12, 0.04); this.osc("sine", f * 2, t, dur * 0.6 + 0.05, 0.02, 0.05); }
    else if (kind === "steel") {
      var o = this.osc("sine", f, t, 0.55, 0.15); o.frequency.setValueAtTime(f * 1.015, t); o.frequency.exponentialRampToValueAtTime(f, t + 0.05);
      this.osc("sine", f * 2, t, 0.3, 0.05); this.osc("sine", f * 3.01, t, 0.15, 0.022);
    } else if (kind === "pluck") {
      var c = this.c, p = c.createOscillator(), lp = c.createBiquadFilter(), g = c.createGain();
      p.type = "sawtooth"; p.frequency.value = f; lp.type = "lowpass"; lp.Q.value = 2;
      lp.frequency.setValueAtTime(f * 6, t); lp.frequency.exponentialRampToValueAtTime(f * 1.2, t + 0.25);
      this.env(g, t, 0.004, 0.08, Math.min(dur, 0.45) + 0.1);
      p.connect(lp); lp.connect(g); g.connect(this.out); p.start(t); p.stop(t + 0.7);
    } else if (kind === "glock") { this.osc("sine", f, t, 0.9, 0.12); this.osc("sine", f * 2.76, t, 0.22, 0.03); }
    else { this.osc("sine", f, t, 1.1, 0.12); this.osc("sine", f * 3, t, 0.3, 0.024); } // hộp nhạc
  };
  M.bass = function (f, t, dur) {
    var c = this.c, o = c.createOscillator(), lp = c.createBiquadFilter(), g = c.createGain();
    o.type = "triangle"; o.frequency.value = f; lp.type = "lowpass"; lp.frequency.value = 650;
    this.env(g, t, 0.01, 0.22, dur);
    o.connect(lp); lp.connect(g); g.connect(this.out); o.start(t); o.stop(t + dur + 0.05);
  };
  M.stab = function (notes, t, dur, kind) {
    var self = this;
    notes.forEach(function (m, i) { self.osc(kind === "pad" ? "sine" : "triangle", midiF(m), t + i * 0.012, dur, kind === "pad" ? 0.028 : 0.035, kind === "pad" ? 0.12 : 0.004); });
  };
  M.noiseHit = function (t, type, freq, q, peak, dur) {
    var c = this.c, s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain();
    s.buffer = this.noise; f.type = type; f.frequency.value = freq; f.Q.value = q; this.env(g, t, 0.002, peak, dur);
    s.connect(f); f.connect(g); g.connect(this.out); s.start(t, Math.random() * 0.4); s.stop(t + dur + 0.02);
  };
  M.kick = function (t) {
    var c = this.c, o = c.createOscillator(), g = c.createGain();
    o.type = "sine"; o.frequency.setValueAtTime(140, t); o.frequency.exponentialRampToValueAtTime(48, t + 0.12);
    this.env(g, t, 0.003, 0.36, 0.22); o.connect(g); g.connect(this.out); o.start(t); o.stop(t + 0.26);
  };
  M.tom = function (t) {
    var c = this.c, o = c.createOscillator(), g = c.createGain();
    o.type = "sine"; o.frequency.setValueAtTime(200, t); o.frequency.exponentialRampToValueAtTime(115, t + 0.18);
    this.env(g, t, 0.003, 0.2, 0.25); o.connect(g); g.connect(this.out); o.start(t); o.stop(t + 0.28);
  };
  M.snare = function (t, v) { this.noiseHit(t, "bandpass", 1800, 0.8, 0.15 * v, 0.13); };
  M.hat = function (t) { this.noiseHit(t, "highpass", 7500, 0.7, 0.045, 0.04); };
  M.shaker = function (t) { this.noiseHit(t, "bandpass", 5200, 1.5, 0.032, 0.06); };

  window.LumiMusic = Music;
})();
