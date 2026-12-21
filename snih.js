/* Sněžení: čtyři typy vloček, sníh na zemi a buldozer */
(function () {
  "use strict";
  var cv = document.getElementById("snih");
  if (!cv || !cv.getContext) return;
  var stav = document.querySelector(".snih-stav");
  if (window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches) { cv.style.display = "none"; return }
  if (stav) stav.style.display = "flex";
  var ctx = cv.getContext("2d"), txt = document.getElementById("snihTxt"), btn = document.getElementById("snihBtn");
  var COL = 4, PRAH = 0.14, MAXV = 0.22, W = 0, VH = 0, dpr = 1, H = [], N = 0;
  var casSnezeni = 0, flakes = [], zbytek = 0, dz = null, carry = 0, clearedTo = 0, posledniTxt = 0;

  /* Vločky podle předlohy: 1 větvičky s kuličkami, 2 lístky, 3 šestiúhelník s vidlicemi, 4 peříčko */
  function pvetev(g, y, len, ang) {
    [-1, 1].forEach(function (s) { g.moveTo(0, y); g.lineTo(s * len * Math.sin(ang), y - len * Math.cos(ang)) });
  }
  function rameno(g, t) {
    g.beginPath();
    if (t === 0) {
      g.moveTo(0, -6); g.lineTo(0, -44); pvetev(g, -20, 17, .8); pvetev(g, -33, 14, .8);
      g.stroke();
      [[0, -44], [-12, -32], [12, -32], [-10, -45], [10, -45]].forEach(function (p, i) { if (i === 0 || i > 2) { g.beginPath(); g.arc(p[0], p[1], 3.5, 0, 6.3); g.fill(); g.stroke() } });
      return;
    }
    if (t === 1) {
      g.moveTo(0, -6); g.lineTo(0, -38); g.stroke();
      [-14, -27].forEach(function (y) {
        [-1, 1].forEach(function (s) {
          g.beginPath(); g.moveTo(0, y); g.quadraticCurveTo(s * 16, y - 2, s * 13, y - 20); g.quadraticCurveTo(s * 2, y - 12, 0, y); g.fill(); g.stroke()
        })
      });
      g.beginPath(); g.moveTo(0, -34); g.quadraticCurveTo(10, -42, 0, -54); g.quadraticCurveTo(-10, -42, 0, -34); g.fill(); g.stroke();
      return;
    }
    if (t === 2) {
      g.moveTo(0, -17); g.lineTo(0, -36); pvetev(g, -36, 13, .6); pvetev(g, -27, 10, .7);
      g.stroke(); return;
    }
    g.moveTo(0, 0); g.lineTo(0, -50);
    [[-10, 12], [-18, 12], [-26, 12], [-34, 10], [-42, 8]].forEach(function (b) { pvetev(g, b[0], b[1], .9) });
    g.stroke();
  }
  function sprite(t) {
    var S = 110, o = document.createElement("canvas"); o.width = o.height = S;
    var g = o.getContext("2d");
    g.translate(S / 2, S / 2); g.strokeStyle = "#fff"; g.fillStyle = "rgba(255,255,255,.25)"; g.lineWidth = 5.5; g.lineCap = g.lineJoin = "round";
    if (t === 2) { g.beginPath(); for (var k = 0; k < 6; k++) { var a = -Math.PI / 2 + k * Math.PI / 3; g[k ? "lineTo" : "moveTo"](16 * Math.cos(a), 16 * Math.sin(a)) } g.closePath(); g.stroke() }
    if (t === 0) { g.beginPath(); g.arc(0, 0, 5, 0, 6.3); g.stroke() }
    for (var i = 0; i < 6; i++) { g.save(); g.rotate(i * Math.PI / 3); rameno(g, t); g.restore() }
    return o;
  }
  var spr = [0, 1, 2, 3].map(sprite);

  /* Velikost plátna a výška sněhu */
  function resize() {
    var oldN = N, old = H;
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    W = window.innerWidth; VH = window.innerHeight;
    cv.width = Math.round(W * dpr); cv.height = Math.round(VH * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    N = Math.ceil(W / COL) + 1; H = [];
    for (var i = 0; i < N; i++)H.push(oldN ? old[Math.min(oldN - 1, Math.floor(i * oldN / N))] : 0);
  }
  window.addEventListener("resize", resize); resize();

  function pridat(x, plocha, rpx) {
    /* čím déle sněží, tím širší je loužička sněhu */
    var r = Math.max(4, Math.round((30 + Math.min(220, casSnezeni * 2.5)) / COL));
    if (rpx) r = Math.max(2, Math.round(rpx / COL));
    var c = Math.round(x / COL), peak = plocha / (r * COL);
    for (var i = -r; i <= r; i++) { var k = c + i; if (k >= 0 && k < N) H[k] += peak * (1 - Math.abs(i) / r) }
    omezit(c - r - 10, c + r + 10);
  }
  /* Nejvyšší možná výška závěje: přebytek se rozlije do okolí */
  function omezit(a, b) {
    var mx = MAXV * VH; a = Math.max(0, a); b = Math.min(N - 1, b);
    for (var p = 0; p < 6; p++) {
      for (var k = a; k <= b; k++) {
        if (H[k] > mx) {
          var e = H[k] - mx; H[k] = mx;
          if (k > 0 && k < N - 1) { H[k - 1] += e / 2; H[k + 1] += e / 2 } else if (k > 0) H[k - 1] += e; else if (N > 1) H[k + 1] += e
        }
      }
    }
    for (var j = a; j <= b; j++)if (H[j] > mx) H[j] = mx;
  }
  /* Myš: bez kliknutí rozvíří závěj, sníh se rozlétá doleva a doprava */
  var mys = { x: -999, y: -999, t: -9999, vx: 0, pool: 0 }, puffs = [];
  window.addEventListener("pointermove", function (e) { mys.vx = e.clientX - (mys.x > -900 ? mys.x : e.clientX); mys.x = e.clientX; mys.y = e.clientY; mys.t = performance.now() });
  document.documentElement.addEventListener("pointerleave", function () { mys.x = -999; mys.y = -999 });
  function rozvirit(dt) {
    mys.vx *= .9;
    if (dz || performance.now() - mys.t > 120 || mys.x < -900) return;
    var c = Math.round(mys.x / COL);
    if (c < 0 || c >= N || mys.y < VH - H[c] - 25) return;
    if (puffs.length >= 400) return;
    for (var k = Math.max(0, c - 12); k <= Math.min(N - 1, c + 12); k++) {
      if (H[k] <= 0 || Math.random() > .35) continue;
      var take = Math.min(H[k], 70 * (1 - Math.abs(k - c) / 13) * dt / .35);
      H[k] -= take;
      var dir = k > c ? 1 : k < c ? -1 : (Math.random() < .5 ? -1 : 1), ar = take * COL;
      puffs.push({ x: k * COL, y: VH - H[k] - 2, vx: dir * (40 + Math.random() * 100) + mys.vx * 8, vy: -(20 + Math.random() * 70), r: 1 + Math.sqrt(ar) * .45, a: ar });
    }
  }
  function kresliPuffy(dt) {
    ctx.fillStyle = "rgba(255,255,255,.85)";
    for (var i = puffs.length - 1; i >= 0; i--) {
      var p = puffs[i];
      p.vy += 140 * dt; p.vx *= 1 - 1.2 * dt; p.x += p.vx * dt; p.y += p.vy * dt;
      var c = Math.max(0, Math.min(N - 1, Math.round(p.x / COL)));
      if ((p.vy > 0 && p.y >= VH - H[c]) || p.x < -20 || p.x > W + 20) {
        pridat(Math.max(0, Math.min(W, p.x)), p.a, 22);
        puffs.splice(i, 1); continue;
      }
      ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, 6.3); ctx.fill();
    }
  }
  function prumer() { var s = 0; for (var i = 0; i < N; i++)s += H[i]; return s / N }

  function novaVlocka() {
    var size = 16 + Math.random() * 18;
    flakes.push({ x: Math.random() * (W + 80) - 40, y: -40, size: size, vy: 40 + size * 1.8 + Math.random() * 25, rot: Math.random() * 6.3, vr: (Math.random() - .5) * 1.4, ox: 0, oy: 0, t: Math.floor(Math.random() * 4), ph: Math.random() * 6.3, sw: 10 + Math.random() * 25 });
  }

  /* Buldozer */
  var DW = 150, BL = 16;
  function spustitBuldozer() { if (dz) return; dz = { x: -DW - BL - 40 }; carry = 0; clearedTo = 0; if (btn) btn.disabled = true }
  if (btn) btn.addEventListener("click", spustitBuldozer);
  function posunBuldozer(dt) {
    dz.x += 230 * dt;
    var fx = dz.x + DW + BL, to = Math.min(N - 1, Math.floor(fx / COL));
    for (; clearedTo <= to; clearedTo++) { if (clearedTo >= 0) { carry += H[clearedTo] * COL; H[clearedTo] = 0 } }
    if (fx > W + 130) { dz = null; carry = 0; casSnezeni = 0; if (btn) btn.disabled = false }
  }
  function kresliBuldozer(t) {
    var y = VH - 4 + Math.sin(t * 40) * .8;
    ctx.save(); ctx.globalAlpha = 1; ctx.translate(dz.x, y);
    ctx.fillStyle = "#222"; ctx.fillRect(6, -26, 124, 22);
    ctx.fillStyle = "#555";[24, 48, 72, 96, 118].forEach(function (x) { ctx.beginPath(); ctx.arc(x, -15, 8, 0, 6.3); ctx.fill() });
    ctx.fillStyle = "#f2b705"; ctx.fillRect(20, -52, 92, 26); ctx.fillRect(80, -44, 52, 18); ctx.fillRect(28, -84, 50, 32);
    ctx.fillStyle = "#333"; ctx.fillRect(24, -88, 58, 6); ctx.fillRect(112, -62, 6, 20);
    ctx.fillStyle = "#bfe3f0"; ctx.fillRect(36, -78, 34, 20);
    ctx.fillStyle = Math.floor(t * 4) % 2 ? "#ff8a1f" : "#7a4510"; ctx.beginPath(); ctx.arc(53, -93, 4, 0, 6.3); ctx.fill();
    ctx.fillStyle = "#fff3a0"; ctx.beginPath(); ctx.arc(127, -36, 4, 0, 6.3); ctx.fill();
    ctx.strokeStyle = "#555"; ctx.lineWidth = 6; ctx.beginPath(); ctx.moveTo(110, -30); ctx.lineTo(DW, -24); ctx.stroke();
    ctx.fillStyle = "#8b8f93"; ctx.fillRect(DW, -62, BL, 60);
    ctx.fillStyle = "#b9bdc1"; ctx.fillRect(DW + BL - 4, -62, 4, 60);
    ctx.restore();
    /* hromada sněhu před radlicí */
    if (carry > 50) {
      var hh = Math.min(VH * .3, Math.sqrt(carry) * .6), hw = Math.min(240, 50 + hh * 1.4), x0 = dz.x + DW + BL;
      ctx.fillStyle = "#eef6fb"; ctx.beginPath(); ctx.moveTo(x0 - 2, VH); ctx.lineTo(x0 - 2, VH - hh * .75);
      ctx.quadraticCurveTo(x0 + hw * .25, VH - hh * 1.1, x0 + hw * .5, VH - hh * .6); ctx.quadraticCurveTo(x0 + hw * .8, VH - hh * .15, x0 + hw, VH); ctx.closePath(); ctx.fill();
    }
  }

  function kresliZem() {
    ctx.beginPath(); ctx.moveTo(0, VH);
    for (var i = 0; i < N; i++)ctx.lineTo(i * COL, VH - H[i]);
    ctx.lineTo(W, VH); ctx.closePath();
    var g = ctx.createLinearGradient(0, VH - Math.max(30, prumer() * 2), 0, VH);
    g.addColorStop(0, "#ffffff"); g.addColorStop(1, "#c9dff0");
    ctx.fillStyle = g; ctx.fill();
    ctx.beginPath(); ctx.moveTo(0, VH - H[0]);
    for (var j = 1; j < N; j++)ctx.lineTo(j * COL, VH - H[j]);
    ctx.strokeStyle = "rgba(120,160,205,.55)"; ctx.lineWidth = 1.5; ctx.stroke();
  }

  var last = 0;
  function smycka(ts) {
    var dt = Math.min(.05, (ts - last) / 1000 || 0); last = ts; var t = ts / 1000;
    casSnezeni += dt;
    zbytek += dt * 8;
    while (zbytek >= 1) { zbytek--; novaVlocka() }
    ctx.clearRect(0, 0, W, VH);
    ctx.globalAlpha = .8;
    for (var i = flakes.length - 1; i >= 0; i--) {
      var f = flakes[i];
      f.y += f.vy * dt; f.x += Math.sin(t * .8 + f.ph) * f.sw * dt + 6 * dt; f.rot += f.vr * dt;
      if (mys.x > -900) { var dx = f.x - mys.x, dy = f.y - mys.y, d = Math.sqrt(dx * dx + dy * dy); if (d < 110 && d > .1) { var q = 1 - d / 110; f.x += dx / d * q * 220 * dt; f.y += dy / d * q * 80 * dt } }
      var c = Math.max(0, Math.min(N - 1, Math.round(f.x / COL)));
      if (f.y + f.size * .25 >= VH - H[c]) {
        var vDozeru = dz && f.x > dz.x && f.x < dz.x + DW + BL;
        if (!vDozeru && f.x >= 0 && f.x <= W) pridat(f.x, f.size * 13);
        flakes.splice(i, 1); continue;
      }
      ctx.save(); ctx.translate(f.x, f.y); ctx.rotate(f.rot);
      ctx.drawImage(spr[f.t], -f.size / 2, -f.size / 2, f.size, f.size); ctx.restore();
    }
    rozvirit(dt);
    kresliZem();
    kresliPuffy(dt);
    if (dz) { posunBuldozer(dt); if (dz) kresliBuldozer(t) }
    else if (prumer() >= PRAH * VH) spustitBuldozer();
    if (t - posledniTxt > .25 && txt) {
      posledniTxt = t;
      txt.textContent = dz ? "Buldozer odklízí sníh…" : "Sníh na zemi: " + Math.min(100, Math.round(prumer() / (PRAH * VH) * 100)) + " %";
    }
    requestAnimationFrame(smycka);
  }
  requestAnimationFrame(smycka);
})();
