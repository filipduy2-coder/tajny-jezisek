(function () {
  "use strict";
  var K = { p: "tj_ucastnici", e: "tj_vyjimky", d: "tj_losovani", r: "tj_odhaleno" };
  function load(k, def) { try { var v = localStorage.getItem(k); return v ? JSON.parse(v) : def } catch (e) { return def } }
  function save(k, v) { try { localStorage.setItem(k, JSON.stringify(v)) } catch (e) { } }
  function $(id) { return document.getElementById(id) }
  var people = load(K.p, []), ex = load(K.e, []), draw = load(K.d, null), revealed = load(K.r, []);

  /* Odpočet */
  var target = new Date(2026, 11, 24, 18, 0, 0).getTime();
  function pad(n) { return n < 10 ? "0" + n : "" + n }
  function tick() {
    var t = target - Date.now();
    if (t <= 0) { $("count").style.display = "none"; $("done").style.display = "block"; return }
    var s = Math.floor(t / 1000);
    $("d").textContent = Math.floor(s / 86400);
    $("h").textContent = pad(Math.floor(s % 86400 / 3600));
    $("m").textContent = pad(Math.floor(s % 3600 / 60));
    $("s").textContent = pad(s % 60);
  }
  tick(); setInterval(tick, 1000);


  function msg(id, text, type) { var el = $(id); el.textContent = text; el.className = "msg " + (type || "") }
  function mk(tag, text, cls) { var e = document.createElement(tag); if (text != null) e.textContent = text; if (cls) e.className = cls; return e }

  /* Účastníci */
  function removeBtn(label, fn) { var b = mk("button", "×"); b.type = "button"; b.setAttribute("aria-label", label); b.onclick = fn; return b }
  function renderPeople() {
    var ul = $("people"); ul.textContent = "";
    if (!people.length) { ul.parentNode.appendChild(ul); var p = $("emptyP"); if (!p) { p = mk("p", "Zatím tu nikdo není. Přidejte první jméno.", "empty"); p.id = "emptyP"; ul.parentNode.appendChild(p) } }
    else { var q = $("emptyP"); if (q) q.remove() }
    people.forEach(function (n, i) {
      var li = mk("li"); li.appendChild(mk("span", n));
      li.appendChild(removeBtn("Odebrat jméno " + n, function () { removePerson(i) })); ul.appendChild(li)
    });
    fillSelects();
  }
  function resetDraw() { draw = null; revealed = []; save(K.d, null); save(K.r, []); hideCard(); renderDraw() }
  function removePerson(i) {
    var n = people[i]; people.splice(i, 1);
    ex = ex.filter(function (x) { return x[0] !== n && x[1] !== n });
    save(K.p, people); save(K.e, ex);
    if (draw) { resetDraw(); msg("msgDraw", "Seznam se změnil, proto bylo losování zrušeno. Vylosujte znovu.", "err") }
    renderPeople(); renderEx();
  }
  $("fPeople").onsubmit = function (e) {
    e.preventDefault();
    var n = $("name").value.replace(/\s+/g, " ").trim();
    if (!n) { msg("msgPeople", "Napište jméno účastníka.", "err"); return }
    if (people.some(function (x) { return x.toLowerCase() === n.toLowerCase() })) { msg("msgPeople", "Toto jméno už v seznamu je. Použijte např. příjmení nebo přezdívku.", "err"); return }
    people.push(n); save(K.p, people); $("name").value = "";
    if (draw) { resetDraw(); msg("msgPeople", "Přidáno. Původní losování bylo zrušeno, vylosujte znovu.", "ok") } else msg("msgPeople", "Přidáno: " + n, "ok");
    renderPeople(); $("name").focus();
  };

  /* Výjimky */
  function fillSelects() {
    ["exA", "exB"].forEach(function (id) {
      var s = $(id), old = s.value; s.textContent = "";
      var o = mk("option", id === "exA" ? "Kdo…" : "Nesmí vylosovat…"); o.value = ""; s.appendChild(o);
      people.forEach(function (n) { var o = mk("option", n); o.value = n; s.appendChild(o) });
      s.value = old; if (s.value !== old) s.value = "";
    });
  }
  function renderEx() {
    var ul = $("exList"); ul.textContent = "";
    var q = $("emptyE"); if (q) q.remove();
    if (!ex.length) { var p = mk("p", "Žádné výjimky. Každý může vylosovat kohokoli kromě sebe.", "empty"); p.id = "emptyE"; ul.parentNode.appendChild(p) }
    ex.forEach(function (x, i) {
      var li = mk("li", null, "pair"); li.appendChild(mk("span", x[0] + " nesmí vylosovat " + x[1]));
      li.appendChild(removeBtn("Smazat výjimku " + x[0] + " – " + x[1], function () { ex.splice(i, 1); save(K.e, ex); renderEx(); if (draw) { resetDraw(); msg("msgDraw", "Výjimky se změnily, losování bylo zrušeno.", "err") } }));
      ul.appendChild(li)
    });
  }
  function hasEx(a, b) { return ex.some(function (x) { return x[0] === a && x[1] === b }) }
  $("fEx").onsubmit = function (e) {
    e.preventDefault();
    var a = $("exA").value, b = $("exB").value;
    if (!a || !b) { msg("msgEx", "Vyberte obě jména.", "err"); return }
    if (a === b) { msg("msgEx", "Sám sebe nikdo nevylosuje, výjimka není potřeba.", "err"); return }
    var added = 0;
    if (!hasEx(a, b)) { ex.push([a, b]); added++ }
    if ($("exBoth").checked && !hasEx(b, a)) { ex.push([b, a]); added++ }
    if (!added) { msg("msgEx", "Taková výjimka už existuje.", "err"); return }
    save(K.e, ex); renderEx(); msg("msgEx", "Výjimka přidána.", "ok");
    if (draw) { resetDraw(); msg("msgDraw", "Výjimky se změnily, losování bylo zrušeno.", "err") }
  };

  /* Losování: zpětné prohledávání s náhodným pořadím */
  function shuffle(a) { a = a.slice(); for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)), t = a[i]; a[i] = a[j]; a[j] = t } return a }
  function solve() {
    var givers = shuffle(people), used = {}, res = {};
    function go(i) {
      if (i === givers.length) return true;
      var g = givers[i], c = shuffle(people);
      for (var k = 0; k < c.length; k++) {
        var r = c[k];
        if (r === g || used[r] || hasEx(g, r)) continue;
        used[r] = 1; res[g] = r;
        if (go(i + 1)) return true;
        delete used[r]; delete res[g];
      }
      return false;
    }
    return go(0) ? res : null;
  }
  function renderDraw() {
    $("btnReset").disabled = !draw;
    $("btnShow").disabled = !draw;
    var s = $("who"); s.textContent = "";
    var o = mk("option", draw ? "Vyberte své jméno…" : "Nejdřív proveďte losování"); o.value = ""; s.appendChild(o);
    if (draw) people.forEach(function (n) {
      var o = mk("option", revealed.indexOf(n) > -1 ? n + " (už odhaleno)" : n); o.value = n; if (revealed.indexOf(n) > -1) o.disabled = true; s.appendChild(o)
    });
    $("revCount").textContent = draw ? revealed.length : 0;
    $("revTotal").textContent = draw ? people.length : 0;
    $("btnRevReset").disabled = !draw || !revealed.length;
  }
  $("btnDraw").onclick = function () {
    if (people.length < 3) { msg("msgDraw", "Pro losování jsou potřeba alespoň tři účastníci.", "err"); return }
    if (draw && !confirm("Losování už proběhlo. Opravdu ho chcete provést znovu? Původní výsledky se ztratí.")) return;
    var r = solve();
    if (!r) { msg("msgDraw", "S těmito výjimkami se losovat nedá. Zkuste některé výjimky smazat.", "err"); return }
    draw = r; revealed = []; save(K.d, draw); save(K.r, revealed); hideCard(); renderDraw();
    msg("msgDraw", "Hotovo! Každý má přiděleného člověka. Přejděte na odhalení.", "ok");
  };
  $("btnReset").onclick = function () {
    if (!draw || !confirm("Opravdu zrušit losování?")) return;
    resetDraw(); msg("msgDraw", "Losování bylo zrušeno.", "ok");
  };

  /* Odhalení */
  var current = null;
  function hideCard() { current = null; $("card").style.display = "none"; $("cardWho").textContent = ""; $("cardFor").textContent = "" }
  $("btnShow").onclick = function () {
    var n = $("who").value;
    if (!n) { msg("msgReveal", "Nejdřív vyberte své jméno.", "err"); return }
    if (!draw || !draw[n]) { msg("msgReveal", "Pro toto jméno není žádný výsledek. Proveďte losování znovu.", "err"); return }
    msg("msgReveal", "");
    current = n;
    $("cardFor").textContent = n + ", letos obdarováváte:";
    $("cardWho").textContent = draw[n];
    $("card").style.display = "block";
  };
  $("btnHide").onclick = function () {
    if (current && revealed.indexOf(current) < 0) { revealed.push(current); save(K.r, revealed) }
    hideCard(); renderDraw(); $("who").value = "";
    msg("msgReveal", "Výsledek je skrytý. Předejte zařízení dalšímu účastníkovi.", "ok");
  };
  $("btnCopy").onclick = function () {
    if (!current) return;
    var t = "Tajný Ježíšek 2026: " + current + ", letos kupuješ dárek pro " + draw[current] + ". Je to tajemství! 🎄";
    function ok() { msg("msgReveal", "Vzkaz je zkopírovaný.", "ok") }
    function fb() { var a = document.createElement("textarea"); a.value = t; document.body.appendChild(a); a.select(); try { document.execCommand("copy") ? ok() : msg("msgReveal", "Kopírování se nepovedlo.", "err") } catch (e) { msg("msgReveal", "Kopírování se nepovedlo.", "err") } a.remove() }
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(t).then(ok, fb); else fb();
  };
  $("btnRevReset").onclick = function () {
    if (!confirm("Obnovit odhalování? Všichni si budou moci výsledek znovu zobrazit.")) return;
    revealed = []; save(K.r, revealed); hideCard(); renderDraw(); msg("msgReveal", "Odhalování bylo obnoveno.", "ok");
  };

  /* Ověření uložených dat */
  if (!Array.isArray(people)) people = []; if (!Array.isArray(ex)) ex = []; if (!Array.isArray(revealed)) revealed = [];
  if (draw && (typeof draw !== "object" || people.some(function (n) { return !draw[n] }))) draw = null;
  renderPeople(); renderEx(); renderDraw();
})();
