/* Tmavý a světlý režim: Měsíc a Slunce jedou po jednom společném oblouku */
(function () {
  "use strict";
  var h = document.documentElement, b = document.getElementById("rezim");
  function q(s) { return document.querySelector(s) }
  var mesic = q(".mesic"), slunce = q(".slunce"), nebeDen = q(".nebe-den"), krajDen = q(".krajina-den"), svit = q(".svit");
  var KLIC = "tj_rezim", reduce = window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches;
  function ulozit(v) { try { localStorage.setItem(KLIC, v) } catch (e) { } }
  function popis() { var s = h.classList.contains("svetly"); b.textContent = s ? "🌙 Tmavý režim" : "☀ Světlý režim"; b.setAttribute("aria-pressed", s ? "true" : "false") }

  /* Poloha na oblouku: s=0 východ (vlevo), s=1 západ (vpravo); mimo 0 až 1 je těleso za okrajem */
  var MESIC_NOC = .768, SLUNCE_DEN = .768, VLEVO = -.14, VPRAVO = 1.14;
  var st = { m: MESIC_NOC, s: VLEVO };
  function pol(el, s) {
    var w = window.innerWidth, v = window.innerHeight;
    var x = -100 + (w + 200) * s, y = v * (.96 - .86 * Math.pow(Math.max(0, Math.sin(Math.PI * s)), .65));
    el.style.transform = "translate3d(" + x.toFixed(1) + "px," + y.toFixed(1) + "px,0) translate(-50%,-50%)";
  }
  function hladce(x) { x = Math.max(0, Math.min(1, x)); return x * x * (3 - 2 * x) }
  function vykreslit() {
    pol(mesic, st.m); pol(slunce, st.s);
    /* jas oblohy podle výšky Slunce */
    var d = hladce(Math.max(0, Math.sin(Math.PI * st.s)) / .6);
    nebeDen.style.opacity = d.toFixed(3); krajDen.style.opacity = d.toFixed(3);
    svit.style.opacity = (Math.sin(Math.PI * d) * .9).toFixed(3);
  }
  function easeIO(t) { return .5 - .5 * Math.cos(Math.PI * t) }
  function easeOut(t) { return 1 - Math.pow(1 - t, 3) }

  var raf = 0;
  function jed(plan) {
    cancelAnimationFrame(raf);
    if (reduce) { st.m = plan.m.to; st.s = plan.s.to; vykreslit(); return }
    var od = { m: st.m, s: st.s }, t0 = performance.now();
    function krok(now) {
      var hotovo = true;
      ["m", "s"].forEach(function (k) {
        var p = plan[k], t = (now - t0 - p.delay) / p.dur;
        if (t < 1) hotovo = false;
        t = Math.max(0, Math.min(1, t));
        st[k] = od[k] + (p.to - od[k]) * p.ease(t);
      });
      vykreslit();
      if (!hotovo) raf = requestAnimationFrame(krok);
    }
    raf = requestAnimationFrame(krok);
  }

  /* Měsíc zapadá vpravo, vlevo vychází Slunce, přejde oblouk zleva doprava a zůstane vpravo */
  function svetly() {
    if (h.classList.contains("svetly")) return;
    h.classList.add("svetly"); popis();
    if (st.s > 1) st.s = VLEVO; /* Slunce vychází vždy zleva, ne zprava */
    jed({ m: { to: VPRAVO, dur: 3600, delay: 0, ease: easeIO }, s: { to: SLUNCE_DEN, dur: 4400, delay: 900, ease: easeOut } });
  }
  /* Slunce zapadá vpravo, vlevo vychází Měsíc a dojede na své místo vpravo */
  function tmavy() {
    if (!h.classList.contains("svetly")) return;
    h.classList.remove("svetly", "po"); popis();
    if (st.m > 1) st.m = VLEVO; /* Měsíc vychází vždy zleva, ne zprava */
    jed({ s: { to: VPRAVO, dur: 2600, delay: 0, ease: easeIO }, m: { to: MESIC_NOC, dur: 3200, delay: 600, ease: easeOut } });
  }

  if (h.classList.contains("svetly")) { st.m = VPRAVO; st.s = SLUNCE_DEN }
  popis(); vykreslit();
  window.addEventListener("resize", vykreslit);
  b.addEventListener("click", function () {
    if (h.classList.contains("svetly")) { tmavy(); ulozit("tmavy") } else { svetly(); ulozit("svetly") }
  });
  /* Změna nastavení systému (i emulace v DevTools: Rendering, prefers-color-scheme) */
  if (window.matchMedia) {
    var mq = matchMedia("(prefers-color-scheme: light)");
    var zmena = function (e) { if (e.matches) { svetly(); ulozit("svetly") } else { tmavy(); ulozit("tmavy") } };
    if (mq.addEventListener) mq.addEventListener("change", zmena); else if (mq.addListener) mq.addListener(zmena);
  }
})();
