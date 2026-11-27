/* Lumi – tủ đồ: trang phục và màu ánh sáng cho đốm sáng Lumi. Tất cả tự vẽ bằng canvas theo hình tượng chung
   (siêu anh hùng, công chúa, cô bé thủy thủ…), không dùng tên, trang phục hay biểu tượng của nhân vật có bản quyền.
   Mỗi trang phục có thể vẽ lớp sau (back, sau cánh) và lớp trước (front, trên mặt). Gốc tọa độ ở tâm Lumi, r là bán kính,
   lõi trắng bán kính 0.62r, hai mắt ở (±0.22r, −0.05r). */
(function () {
  "use strict";
  var PI = Math.PI;
  function rgba(c, a) { return "rgba(" + (c[0] | 0) + "," + (c[1] | 0) + "," + (c[2] | 0) + "," + (a === undefined ? 1 : a) + ")"; }
  function line(x, w, col) { x.lineWidth = w; x.strokeStyle = col; x.lineCap = "round"; x.lineJoin = "round"; }
  function star(x, cx, cy, R, rot, n) {
    n = n || 5; x.beginPath();
    for (var i = 0; i < n * 2; i++) { var a = rot + i * PI / n - PI / 2, rr = i % 2 ? R * 0.45 : R; x.lineTo(cx + Math.cos(a) * rr, cy + Math.sin(a) * rr); }
    x.closePath();
  }
  function eyes(x, r, col) {
    x.fillStyle = col || "rgba(28,44,86,0.92)";
    x.beginPath(); x.ellipse(-r * 0.22, -r * 0.05, r * 0.08, r * 0.13, 0, 0, PI * 2); x.ellipse(r * 0.22, -r * 0.05, r * 0.08, r * 0.13, 0, 0, PI * 2); x.fill();
  }

  var AVATARS = [
    { id: "lumi", name: "Đốm sáng Lumi", price: 0,
      front: function (x, r, t, c) { // mầm lá trên đỉnh
        x.save(); x.rotate(Math.sin(t * 2.4) * 0.15);
        line(x, Math.max(1, r * 0.09), "rgba(170,255,190,0.95)");
        x.beginPath(); x.moveTo(0, -r * 0.55); x.quadraticCurveTo(r * 0.05, -r * 0.95, r * 0.25, -r * 1.1); x.stroke();
        x.fillStyle = "rgba(170,255,190,0.95)";
        x.beginPath(); x.ellipse(r * 0.42, -r * 1.12, r * 0.26, r * 0.12, -0.35, 0, PI * 2); x.fill();
        x.restore();
      } },
    { id: "cat", name: "Mèo con", price: 150,
      front: function (x, r) {
        [-1, 1].forEach(function (s) {
          x.fillStyle = "#fff6fb"; x.beginPath(); x.moveTo(s * r * 0.6, -r * 0.28); x.lineTo(s * r * 0.5, -r * 1.0); x.lineTo(s * r * 0.1, -r * 0.58); x.closePath(); x.fill();
          x.fillStyle = "#ffa8c8"; x.beginPath(); x.moveTo(s * r * 0.5, -r * 0.4); x.lineTo(s * r * 0.46, -r * 0.82); x.lineTo(s * r * 0.24, -r * 0.58); x.closePath(); x.fill();
          line(x, Math.max(1, r * 0.035), "rgba(120,130,170,0.8)");
          for (var i = -1; i <= 1; i++) { x.beginPath(); x.moveTo(s * r * 0.3, r * 0.14 + i * r * 0.05); x.lineTo(s * r * 0.86, r * 0.1 + i * r * 0.12); x.stroke(); }
        });
        x.fillStyle = "#ff8fb4"; x.beginPath(); x.moveTo(-r * 0.07, r * 0.08); x.lineTo(r * 0.07, r * 0.08); x.lineTo(0, r * 0.17); x.closePath(); x.fill();
      } },
    { id: "hero", name: "Siêu anh hùng", price: 300,
      back: function (x, r, t) { // áo choàng bay phần phật
        var w = Math.sin(t * 7) * r * 0.12, g = x.createLinearGradient(0, 0, 0, r * 1.7);
        g.addColorStop(0, "#ff5a6a"); g.addColorStop(1, "#b0203a");
        x.fillStyle = g; x.beginPath(); x.moveTo(-r * 0.5, r * 0.05); x.lineTo(r * 0.5, r * 0.05);
        x.quadraticCurveTo(r * 0.95, r * 0.8, r * 0.8 + w, r * 1.65); x.quadraticCurveTo(r * 0.3, r * 1.45 - w, 0, r * 1.7 + w);
        x.quadraticCurveTo(-r * 0.3, r * 1.45 + w, -r * 0.8 - w, r * 1.65); x.quadraticCurveTo(-r * 0.95, r * 0.8, -r * 0.5, r * 0.05); x.fill();
      },
      front: function (x, r) {
        x.fillStyle = "#2a3a8a"; x.beginPath(); x.ellipse(0, -r * 0.06, r * 0.6, r * 0.2, 0, 0, PI * 2); x.fill();
        x.fillStyle = "#fff"; x.beginPath(); x.ellipse(-r * 0.22, -r * 0.06, r * 0.13, r * 0.14, 0, 0, PI * 2); x.ellipse(r * 0.22, -r * 0.06, r * 0.13, r * 0.14, 0, 0, PI * 2); x.fill();
        eyes(x, r);
        x.fillStyle = "#ffd34a"; star(x, 0, r * 0.34, r * 0.15, 0); x.fill();
      } },
    { id: "princess", name: "Công chúa", price: 300,
      front: function (x, r, t) {
        x.fillStyle = "rgba(255,140,180,0.45)"; x.beginPath(); x.arc(-r * 0.36, r * 0.15, r * 0.1, 0, PI * 2); x.arc(r * 0.36, r * 0.15, r * 0.1, 0, PI * 2); x.fill();
        var y = -r * 0.56;
        x.fillStyle = "#ffd65a"; x.beginPath(); x.moveTo(-r * 0.42, y);
        x.lineTo(-r * 0.46, y - r * 0.32); x.lineTo(-r * 0.22, y - r * 0.14); x.lineTo(0, y - r * 0.46); x.lineTo(r * 0.22, y - r * 0.14); x.lineTo(r * 0.46, y - r * 0.32); x.lineTo(r * 0.42, y);
        x.quadraticCurveTo(0, y + r * 0.1, -r * 0.42, y); x.fill();
        line(x, Math.max(1, r * 0.03), "#fff3c0"); x.stroke();
        x.fillStyle = "#ff5a9a"; x.beginPath(); x.arc(0, y - r * 0.1, r * 0.08, 0, PI * 2); x.fill();
        x.fillStyle = "#a8e8ff"; x.beginPath(); x.arc(-r * 0.46, y - r * 0.33, r * 0.05, 0, PI * 2); x.arc(r * 0.46, y - r * 0.33, r * 0.05, 0, PI * 2); x.fill();
        x.fillStyle = "rgba(255,255,255," + (0.6 + 0.4 * Math.sin(t * 5)) + ")"; star(x, r * 0.62, y - r * 0.4, r * 0.1, t, 4); x.fill();
      } },
    { id: "sailor", name: "Thủy thủ Trăng Non", price: 500,
      front: function (x, r) {
        // cổ áo thủy thủ và nơ
        x.fillStyle = "#2f56c8"; x.beginPath(); x.moveTo(-r * 0.56, r * 0.3); x.lineTo(0, r * 0.66); x.lineTo(r * 0.56, r * 0.3); x.lineTo(r * 0.74, r * 0.7); x.lineTo(-r * 0.74, r * 0.7); x.closePath(); x.fill();
        line(x, Math.max(1, r * 0.04), "#fff"); x.beginPath(); x.moveTo(-r * 0.62, r * 0.46); x.lineTo(0, r * 0.76); x.lineTo(r * 0.62, r * 0.46); x.stroke();
        x.fillStyle = "#ff4a6a"; x.beginPath(); x.moveTo(0, r * 0.62); x.lineTo(-r * 0.26, r * 0.5); x.lineTo(-r * 0.24, r * 0.78); x.closePath(); x.moveTo(0, r * 0.62); x.lineTo(r * 0.26, r * 0.5); x.lineTo(r * 0.24, r * 0.78); x.closePath(); x.fill();
        x.beginPath(); x.arc(0, r * 0.62, r * 0.07, 0, PI * 2); x.fill();
        // mũ thủy thủ có huy hiệu trăng non
        x.fillStyle = "#ffffff"; x.beginPath(); x.ellipse(0, -r * 0.58, r * 0.56, r * 0.13, 0, 0, PI * 2); x.fill();
        x.beginPath(); x.moveTo(-r * 0.4, -r * 0.6); x.quadraticCurveTo(0, -r * 1.1, r * 0.4, -r * 0.6); x.closePath(); x.fill();
        x.fillStyle = "#2f56c8"; x.fillRect(-r * 0.4, -r * 0.7, r * 0.8, r * 0.09);
        x.fillStyle = "#ffd65a"; x.beginPath(); x.arc(0, -r * 0.84, r * 0.11, 0, PI * 2); x.fill();
        x.fillStyle = "#ffffff"; x.beginPath(); x.arc(r * 0.05, -r * 0.87, r * 0.09, 0, PI * 2); x.fill();
      } },
    { id: "astro", name: "Phi hành gia", price: 500,
      front: function (x, r, t) {
        x.fillStyle = "rgba(120,170,255,0.18)"; x.beginPath(); x.arc(0, 0, r * 0.95, 0, PI * 2); x.fill();
        line(x, Math.max(1.5, r * 0.13), "rgba(60,90,160,0.9)"); x.stroke();
        line(x, Math.max(1, r * 0.06), "rgba(235,245,255,0.95)"); x.stroke();
        line(x, Math.max(1, r * 0.06), "rgba(255,255,255,0.85)"); x.beginPath(); x.arc(0, 0, r * 0.72, -2.5, -1.7); x.stroke();
        line(x, Math.max(1, r * 0.05), "#dfe8f5"); x.beginPath(); x.moveTo(r * 0.4, -r * 0.84); x.lineTo(r * 0.56, -r * 1.25); x.stroke();
        x.fillStyle = "rgba(255,90,90," + (0.55 + 0.45 * Math.sin(t * 6)) + ")"; x.beginPath(); x.arc(r * 0.56, -r * 1.28, r * 0.1, 0, PI * 2); x.fill();
        x.fillStyle = "#c8d4e8"; x.fillRect(-r * 0.6, r * 0.82, r * 1.2, r * 0.14);
      } },
    { id: "wizard", name: "Phù thủy nhỏ", price: 800,
      front: function (x, r, t) {
        var sw = Math.sin(t * 2) * r * 0.08;
        x.fillStyle = "#6a3ad0"; x.beginPath(); x.ellipse(0, -r * 0.56, r * 0.72, r * 0.14, 0, 0, PI * 2); x.fill();
        x.fillStyle = "#7f50ea"; x.beginPath(); x.moveTo(-r * 0.42, -r * 0.6); x.quadraticCurveTo(-r * 0.1, -r * 1.1, r * 0.28 + sw, -r * 1.6); x.quadraticCurveTo(r * 0.1, -r * 1.0, r * 0.42, -r * 0.6); x.closePath(); x.fill();
        x.fillStyle = "#ffd65a"; x.fillRect(-r * 0.41, -r * 0.72, r * 0.82, r * 0.09);
        star(x, -r * 0.08, -r * 0.92, r * 0.08, 0); x.fill(); star(x, r * 0.14, -r * 1.18, r * 0.06, 0.4); x.fill();
        x.fillStyle = "rgba(255,240,170," + (0.5 + 0.5 * Math.sin(t * 4)) + ")"; star(x, r * 0.28 + sw, -r * 1.62, r * 0.1, t, 4); x.fill();
      } },
    { id: "pirate", name: "Cướp biển tí hon", price: 800,
      front: function (x, r) {
        x.fillStyle = "#e23a44"; x.beginPath(); x.arc(0, -r * 0.12, r * 0.64, PI * 1.05, PI * 1.95); x.closePath(); x.fill();
        x.fillStyle = "#fff"; [[-0.3, -0.42], [0, -0.55], [0.3, -0.42], [-0.12, -0.3], [0.16, -0.32]].forEach(function (p) { x.beginPath(); x.arc(p[0] * r, p[1] * r, r * 0.045, 0, PI * 2); x.fill(); });
        x.fillStyle = "#e23a44"; x.beginPath(); x.moveTo(r * 0.55, -r * 0.3); x.lineTo(r * 0.95, -r * 0.42); x.lineTo(r * 0.85, -r * 0.18); x.closePath(); x.moveTo(r * 0.55, -r * 0.26); x.lineTo(r * 0.9, -r * 0.06); x.lineTo(r * 0.66, r * 0.02); x.closePath(); x.fill();
        line(x, Math.max(1, r * 0.035), "#2a2030"); x.beginPath(); x.moveTo(-r * 0.6, -r * 0.3); x.lineTo(r * 0.6, r * 0.1); x.stroke();
        x.fillStyle = "#2a2030"; x.beginPath(); x.ellipse(r * 0.22, -r * 0.04, r * 0.15, r * 0.16, 0, 0, PI * 2); x.fill();
      } },
    { id: "fairy", name: "Nàng tiên", price: 1200, wings: false,
      back: function (x, r, t) { // cánh bướm lớn
        var f = 0.8 + 0.2 * Math.cos(t * 9);
        [-1, 1].forEach(function (s) {
          x.save(); x.scale(s * f, 1);
          var g = x.createRadialGradient(r * 0.6, -r * 0.4, 0, r * 0.6, -r * 0.4, r * 1.3);
          g.addColorStop(0, "rgba(255,170,235,0.95)"); g.addColorStop(1, "rgba(150,100,255,0.7)");
          x.fillStyle = g; x.beginPath(); x.ellipse(r * 0.95, -r * 0.55, r * 0.75, r * 0.55, -0.5, 0, PI * 2); x.ellipse(r * 0.8, r * 0.4, r * 0.48, r * 0.36, 0.5, 0, PI * 2); x.fill();
          line(x, Math.max(1, r * 0.04), "rgba(120,60,170,0.8)"); x.stroke();
          x.restore();
        });
      },
      front: function (x, r, t) {
        ["#ff9ad0", "#ffe08a", "#a8f0ff", "#c8a8ff", "#ff9ad0"].forEach(function (col, i) {
          var a = PI * (1.15 + i * 0.175); x.fillStyle = col; x.beginPath(); x.arc(Math.cos(a) * r * 0.6, Math.sin(a) * r * 0.6, r * 0.11, 0, PI * 2); x.fill();
        });
        line(x, Math.max(1, r * 0.05), "#f0e0ff"); x.beginPath(); x.moveTo(r * 0.55, r * 0.3); x.lineTo(r * 1.05, -r * 0.3); x.stroke();
        x.fillStyle = "rgba(255,236,150," + (0.7 + 0.3 * Math.sin(t * 6)) + ")"; star(x, r * 1.08, -r * 0.36, r * 0.18, t * 1.5); x.fill();
      } },
    { id: "dragon", name: "Rồng con", price: 1500,
      back: function (x, r, t) {
        var w = Math.sin(t * 4) * r * 0.15;
        x.fillStyle = "#4fc46e"; x.beginPath(); x.moveTo(-r * 0.2, r * 0.45); x.quadraticCurveTo(-r * 0.7, r * 1.2 + w, -r * 1.35, r * 0.85 - w);
        x.quadraticCurveTo(-r * 0.75, r * 0.9, -r * 0.45, r * 0.25); x.closePath(); x.fill();
        x.fillStyle = "#ffd65a"; x.beginPath(); x.moveTo(-r * 1.35, r * 0.85 - w); x.lineTo(-r * 1.55, r * 0.62 - w); x.lineTo(-r * 1.2, r * 0.7 - w); x.closePath(); x.fill();
      },
      front: function (x, r) {
        x.fillStyle = "#fff0b0";
        [-1, 1].forEach(function (s) { x.beginPath(); x.moveTo(s * r * 0.18, -r * 0.55); x.quadraticCurveTo(s * r * 0.5, -r * 0.75, s * r * 0.5, -r * 1.05); x.quadraticCurveTo(s * r * 0.36, -r * 0.72, s * r * 0.4, -r * 0.48); x.closePath(); x.fill(); });
        x.fillStyle = "#4fc46e"; [-0.12, 0.05, 0.22].forEach(function (p, i) { x.beginPath(); x.moveTo(p * r - r * 0.08, -r * 0.6 + i * r * 0.03); x.lineTo(p * r, -r * 0.82 + i * r * 0.05); x.lineTo(p * r + r * 0.08, -r * 0.58 + i * r * 0.03); x.closePath(); x.fill(); });
        x.fillStyle = "rgba(90,200,110,0.5)"; x.beginPath(); x.arc(-r * 0.34, r * 0.16, r * 0.09, 0, PI * 2); x.arc(r * 0.34, r * 0.16, r * 0.09, 0, PI * 2); x.fill();
      } },
    { id: "unicorn", name: "Kỳ lân cầu vồng", price: 2000,
      front: function (x, r, t) {
        ["#ff6a8a", "#ffb35a", "#ffe45a", "#6ae08a", "#6ac8ff", "#a88aff"].forEach(function (col, i) {
          var a = PI * (1.02 + i * 0.1); x.fillStyle = col; x.beginPath(); x.arc(Math.cos(a) * r * 0.62 - r * 0.05, Math.sin(a) * r * 0.62, r * 0.14, 0, PI * 2); x.fill();
        });
        var g = x.createLinearGradient(0, -r * 0.55, 0, -r * 1.35); g.addColorStop(0, "#ffd65a"); g.addColorStop(1, "#fff6c8");
        x.fillStyle = g; x.beginPath(); x.moveTo(-r * 0.13, -r * 0.55); x.lineTo(r * 0.1, -r * 1.38); x.lineTo(r * 0.15, -r * 0.55); x.closePath(); x.fill();
        line(x, Math.max(1, r * 0.03), "rgba(200,140,40,0.7)");
        for (var i = 1; i <= 3; i++) { var yy = -r * (0.55 + i * 0.2); x.beginPath(); x.moveTo(-r * (0.13 - i * 0.03), yy + r * 0.04); x.lineTo(r * (0.15 - i * 0.02), yy - r * 0.04); x.stroke(); }
        x.fillStyle = "rgba(255,255,255," + (0.5 + 0.5 * Math.sin(t * 5)) + ")"; star(x, r * 0.1, -r * 1.42, r * 0.1, t, 4); x.fill();
      } }
  ];

  var COLORS = [
    { id: "scene", name: "Theo cảnh", price: 0, rgb: null },
    { id: "sun", name: "Vàng nắng", price: 100, rgb: [255, 222, 130] },
    { id: "rose", name: "Hồng đào", price: 150, rgb: [255, 160, 205] },
    { id: "mint", name: "Xanh ngọc", price: 150, rgb: [120, 255, 210] },
    { id: "sky", name: "Xanh trời", price: 200, rgb: [130, 200, 255] },
    { id: "lilac", name: "Tím mộng", price: 300, rgb: [200, 160, 255] },
    { id: "fire", name: "Cam lửa", price: 400, rgb: [255, 150, 80] },
    { id: "leaf", name: "Xanh lá", price: 400, rgb: [160, 255, 120] },
    { id: "rainbow", name: "Cầu vồng", price: 1000, rgb: "rainbow" }
  ];

  window.LumiLook = { avatars: AVATARS, colors: COLORS, eyes: eyes, star: star, rgba: rgba };
})();
