// Logik des Rechners: Eingaben lesen und prüfen, speichern,
// rechnen, Ergebnisse, Balken mit Tooltip und Rechenweg anzeigen.
// Was sich je Tool unterscheidet, kommt über die Konfiguration in Rechner.start().
window.Rechner = {
  start: function (cfg) {
    var DEFAULTS = cfg.defaults;
    var FIELDS = cfg.felder;
    var PCT_MAX = cfg.prozentFelder;
    var STORE = cfg.speicherKey;
    var T = cfg.texte;

    var eur = Zahlen.eur, num2 = Zahlen.num2, pct1 = Zahlen.pct1;
    var parse = Zahlen.parse, fmtInput = Zahlen.fmtInput;
    function $(id) { return document.getElementById(id); }
    function isValid(k, n) {
      return !isNaN(n) && n >= 0 && !(PCT_MAX[k] && n > PCT_MAX[k]);
    }
    function roas(x) { return num2.format(x) + "x"; }
    function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); }
    var versandProfil = "";   // Name des gewählten Versandprofils für die Aufschlüsselung
    var fmt = { eur: eur, num2: num2, pct1: pct1 };

    // Fulfillment-Dienstleister: Schalter klappt „Pick & Pack“ auf; aus = selbst versendet (0 €)
    var MIT_PICKPACK = !!$("pickPackAn");
    function pickPackSchalten(an) {
      if (!MIT_PICKPACK) return;
      $("pickPackAn").checked = an;
      $("pickPackFelder").hidden = !an;
    }

    // Retouren: Schalter klappt Quote und Kosten auf; aus = keine Retouren (0), die eingetragenen Werte bleiben stehen
    var MIT_RET_SCHALTER = !!$("retAn");
    function retSchalten(an) {
      if (!MIT_RET_SCHALTER) return;
      $("retAn").checked = an;
      $("retFelder").hidden = !an;
    }

    function load() {
      var saved = null;
      try { saved = JSON.parse(localStorage.getItem(STORE)); } catch (e) {}
      // Früher hieß der Ziel-Gewinn zielDb2; gespeicherten Wert übernehmen
      if (saved && saved.zielDb3 === undefined && saved.zielDb2 !== undefined) saved.zielDb3 = saved.zielDb2;
      var v = Object.assign({}, DEFAULTS, saved || {});
      lastValid = {};
      FIELDS.forEach(function (k) { $(k).value = fmtInput(v[k] || 0, !!PCT_MAX[k]); $(k).classList.remove("invalid"); });
      (v.ust === 7 ? $("ust7") : $("ust19")).checked = true;
      pickPackSchalten(v.pickPackAn === true || v.pickPack > 0);
      retSchalten(v.retAn !== undefined ? v.retAn === true : v.retQuote > 0 || v.retKosten > 0);
    }
    function save(v) {
      try { localStorage.setItem(STORE, JSON.stringify(v)); } catch (e) {}
    }

    // Letzter gültiger Wert je Feld: Beim Tippen rechnen wir damit weiter,
    // statt das Feld sofort rot zu markieren.
    var lastValid = {};
    function read() {
      var v = {};
      FIELDS.forEach(function (k) {
        var n = parse($(k).value);
        if (isValid(k, n)) lastValid[k] = n;
        v[k] = k in lastValid ? lastValid[k] : DEFAULTS[k];
      });
      v.ust = $("ust7").checked ? 7 : 19;
      if (MIT_PICKPACK) {
        v.pickPackAn = $("pickPackAn").checked;
        if (!v.pickPackAn) v.pickPack = 0;
      }
      if (MIT_RET_SCHALTER) {
        v.retAn = $("retAn").checked;
        if (!v.retAn) { v.retQuote = 0; v.retKosten = 0; }
      }
      return v;
    }

    function calc(v, withReturns) {
      // Wareneinsatz je Tool (Produkt: EK in €, AOV: % vom Netto-Bestellwert), Rest ist die gemeinsame Rechnung
      var ek = cfg.wareneinsatz(v, v.vk / (1 + v.ust / 100));
      return Kalkulation.berechnen(Object.assign({}, v, { ek: ek, retQuote: withReturns ? v.retQuote : 0 }));
    }

    function render() {
      var v = read();
      save(v);
      var c = calc(v, true);
      var c0 = calc(v, false);

      // Warnungen
      var alert = "";
      var leer = v.vk <= 0;
      if (leer) {
        // Noch kein Preis eingetragen: keine Warnung, nur Hinweis beim Balken
      } else if (c.db2 <= 0) {
        alert = T.verlustSubjekt + " macht schon vor Werbung " + eur.format(-c.db2) + " Verlust pro Bestellung (DB2). Kein ROAS reicht, um profitabel zu werden.";
      } else if (c.zielCpa <= 0) {
        alert = "Dein Gewinnziel von " + eur.format(v.zielDb3) + " ist höher als der DB2 (" + eur.format(c.db2) + "), also das, was vor Werbung übrig bleibt. Mit Werbung ist das nicht erreichbar.";
      }
      $("alert").textContent = alert;
      $("alert").classList.toggle("show", !!alert);

      $("beRoas").textContent = c.db2 > 0 ? roas(c.beRoas) : "–";
      $("zielRoas").textContent = c.zielCpa > 0 ? roas(c.zielRoas) : "–";
      $("beCpa").textContent = c.db2 > 0 ? eur.format(c.beCpa) : "–";
      $("zielCpa").textContent = c.zielCpa > 0 ? eur.format(c.zielCpa) : "–";

      // Ist-ROAS: Was bringt die aktuelle Performance?
      istZeigen(v, c, leer);
      leisteAktualisieren(v, leer);

      // Retouren-Effekt
      var imp = $("impact");
      if (!leer && v.retQuote > 0 && c.db2 > 0 && c0.db2 > 0) {
        imp.innerHTML = 'Retouren kosten dich <b>' + eur.format(c0.db2 - c.db2) +
          '</b> pro Bestellung. Ohne Retouren läge dein Break-even-ROAS bei <b>' + roas(c0.beRoas) + '</b>' +
          (c0.zielCpa > 0 ? ', dein Ziel-ROAS bei <b>' + roas(c0.zielRoas) + '</b>' : '') + '.';
        imp.hidden = false;
      } else {
        imp.hidden = true;
      }

      // Balken: Aufteilung des Brutto-Werts
      // Marketing = Ziel-CPA (nie unter 0); DB3 = DB2 − Marketing
      var ads = Math.max(0, Math.min(c.db2, c.zielCpa));
      var db3 = c.db2 - ads;
      var profit = Math.max(0, db3);
      var segs = [
        { k: "USt", v: c.ust, c: "--seg-ust" },
        { k: "Ware", v: c.ekEff, c: "--seg-ware" },
        { k: c.pickPack > 0 ? "Versand, Verpackung & Pick & Pack" : "Versand & Versandverpackung", v: v.versand + v.verpackung + c.pickPack, c: "--seg-versand" },
        { k: "Payment", v: c.payment, c: "--seg-payment" },
        { k: "Retouren", v: c.erstattung + c.retKosten, c: "--seg-retoure" },
        { k: "Marketing (Ziel-CPA)", v: ads, c: "--seg-ads" },
        { k: "Gewinn (DB3)", v: profit, c: "--seg-profit" }
      ].filter(function (s) { return s.v > 0.004; });
      var total = segs.reduce(function (a, s) { return a + s.v; }, 0);
      SEGS = segs;
      VK = v.vk;
      hideTip();
      if (leer) {
        $("bar").innerHTML = "";
        $("legend").innerHTML = "";
        $("barCap").textContent = "Trag " + T.leerFeld + " ein, dann siehst du hier, wie er sich aufteilt.";
        $("barCap").hidden = false;
      } else {
        $("bar").innerHTML = segs.map(function (s, i) {
          return '<span data-i="' + i + '" style="flex:' + s.v + ' 1 0;background:var(' + s.c + ')"></span>';
        }).join("");
        $("bar").setAttribute("aria-label", segs.map(function (s) { return s.k + " " + eur.format(s.v); }).join(", "));
        $("legend").innerHTML = segs.map(function (s, i) {
          return '<span data-i="' + i + '"><i style="background:var(' + s.c + ')"></i>' + s.k + '<b>' + eur.format(s.v) + '</b></span>';
        }).join("");
        var ueber = total > v.vk + 0.005;
        $("barCap").textContent = ueber ? "Die Kosten übersteigen den " + T.wert + " um " + eur.format(total - v.vk) + "." : "";
        $("barCap").hidden = !ueber;
      }

      // Rechenweg: Umsatz → DB1 (− Wareneinsatz) → DB2 (− Abwicklung) → DB3 (− Marketing)
      // Spalten: Zeichen, Bezeichnung, Aufschlüsselung (nur Zahlen, keine Erklärsätze), Betrag, CSS-Klasse, "ret" = nur mit Retouren
      var rq = pct1.format(v.retQuote / 100);
      var mitRet = v.retQuote > 0;
      var rows = [
        ["", T.basis + " brutto", "", v.vk, "first"],
        ["−", "USt " + v.ust + " %", "", -c.ust, "minus"],
        ["=", T.basis + " netto" + (mitRet ? "" : " (Umsatz)"), "", c.vkNetto, "sum"],
        ["−", "Erstattete Retouren", rq + " × " + T.basis + " netto", -c.erstattung, "minus", "ret"],
        ["=", "Umsatz (netto, nach Retouren)", "", c.umsatz, "sum", "ret"],
        ["−", "Wareneinsatz (COGS)", cfg.wareneinsatzHinweis(v, fmt), -c.ekEff, "minus"],
        ["=", "DB1", "", c.db1, "sum db" + (c.db1 > 0 ? "" : " neg")],
        // Eine Zeile „Versand“, darunter die Aufteilung (wie im Versandprofil)
        ["−", "Versand", "Versand & Versandverpackung: " + eur.format(v.versand) + " + " + eur.format(v.verpackung) +
          (c.pickPack > 0 ? " + Pick & Pack " + eur.format(c.pickPack) : "") +
          (versandProfil ? " · Profil „" + esc(versandProfil) + "“" : ""), -(v.versand + v.verpackung + c.pickPack), "minus"],
        ["−", "Payment", num2.format(v.payPct) + " % vom " + T.basis + " brutto + " + eur.format(v.payFix), -c.payment, "minus"],
        ["−", "Rücksendekosten", rq + " × " + eur.format(v.retKosten), -c.retKosten, "minus", "ret"],
        ["=", "DB2 (vor Marketing)", "", c.db2, "sum db " + (c.db2 > 0 ? "good" : "neg")],
        ["−", "Marketing (Ziel-CPA)", "", 0 - ads, "minus"],   // 0 − ads: kein „-0,00 €“
        ["=", "DB3 (nach Marketing)", "", db3, "sum db " + (db3 > 0 ? "good" : db3 < 0 ? "neg" : "")]
      ];
      if (!mitRet) rows = rows.filter(function (r) { return r[5] !== "ret"; });
      $("calc").innerHTML = leer ? "" : rows.map(function (r) {
        return '<tr class="' + r[4] + '"><td>' + (r[0] ? r[0] + " " : "") + r[1] + (r[2] ? "<small>" + r[2] + "</small>" : "") +
          '</td><td class="num">' + eur.format(r[3]) + "</td></tr>";
      }).join("");
    }

    // ---------- Kennzahlen-Leiste beim Scrollen ----------
    // Erscheint oben, sobald die vier Kennzahlen aus dem Bild gescrollt sind.
    var leiste = null;
    function leisteAnlegen() {
      var kpis = document.querySelector(".kpis");
      if (!kpis || !("IntersectionObserver" in window)) return;
      leiste = document.createElement("div");
      leiste.className = "kennzahlen-leiste";
      leiste.setAttribute("aria-hidden", "true");   // Zahlen stehen schon in den Kennzahlen
      [["beRoas", "Break-even-ROAS"], ["zielRoas", "Ziel-ROAS"], ["zielCpa", "Ziel-CPA"], ["istGewinn", "Gewinn/Bestellung (Ist)"]]
        .forEach(function (x) {
          var d = document.createElement("div");
          d.dataset.quelle = x[0];
          var l = document.createElement("span");
          l.className = "lbl";
          l.textContent = x[1];
          var w = document.createElement("b");
          d.append(l, w);
          leiste.append(d);
        });
      document.body.append(leiste);
      new IntersectionObserver(function (eintraege) {
        leiste.classList.toggle("sichtbar", !eintraege[0].isIntersecting && eintraege[0].boundingClientRect.top < 0);
      }).observe(kpis);
    }
    function leisteAktualisieren(v, leer) {
      if (!leiste) return;
      [].forEach.call(leiste.children, function (d) {
        var q = d.dataset.quelle, quelle = $(q);
        var aus = leer || (q === "istGewinn" && $("istErgebnis").hidden);
        d.hidden = aus;
        d.querySelector("b").textContent = quelle ? quelle.textContent : "–";
        d.querySelector("b").className = q === "istGewinn" ? quelle.className.replace("wert", "").trim() : "";
      });
    }

    // ---------- Ist-ROAS ----------
    // Meta/Google melden den Brutto-Umsatz vor Retouren; der DB2 enthält die Retouren schon.
    function istZeigen(v, c, leer) {
      var R = v.istRoas;
      var zeigen = !leer && R > 0;
      $("istErgebnis").hidden = !zeigen;
      $("istStatus").hidden = !zeigen;
      if (!zeigen) return;

      var cpa = v.vk / R;                       // Werbekosten pro Bestellung
      var gewinn = c.db2 - cpa;                 // DB3 pro Bestellung (Ist)
      var bestellungen = 1000 * R / v.vk;       // Bestellungen pro 1.000 € Budget
      var tausend = bestellungen * gewinn;      // Gewinn pro 1.000 € Budget

      $("istCpa").textContent = eur.format(cpa);
      $("istGewinn").textContent = eur.format(gewinn);
      $("istTausend").textContent = eur.format(tausend);
      $("istGewinn").className = "wert " + (gewinn >= 0 ? "plus" : "minus");
      $("istTausend").className = "wert " + (tausend >= 0 ? "plus" : "minus");

      var status = $("istStatus");
      if (gewinn < 0) {
        status.textContent = "Verlust";
        status.className = "status minus";
      } else if (c.zielCpa > 0 && cpa <= c.zielCpa) {
        status.textContent = "Ziel erreicht";
        status.className = "status plus";
      } else {
        status.textContent = "Gewinn unter Ziel";
        status.className = "status mittel";
      }

      var text = "1.000 € Werbebudget bringen " + eur.format(1000 * R) + " Umsatz (brutto), das sind rund " +
        num1(bestellungen) + " Bestellungen. ";
      if (gewinn < 0) {
        text += c.db2 > 0
          ? "Für Break-even brauchst du mindestens " + roas(c.beRoas) + "."
          : "Das Produkt macht schon vor Werbung Verlust, kein ROAS reicht.";
      } else if (c.zielCpa > 0 && cpa > c.zielCpa) {
        text += "Für dein Gewinnziel brauchst du " + roas(c.zielRoas) + ".";
      } else if (c.zielCpa > 0) {
        text += "Du liegst " + pct1.format(R / c.zielRoas - 1) + " über deinem Ziel-ROAS von " + roas(c.zielRoas) + ".";
      }
      $("istText").textContent = text;
    }
    var num1f = new Intl.NumberFormat("de-DE", { maximumFractionDigits: 1 });
    function num1(x) { return num1f.format(x); }

    // ---------- Tooltip am Balken ----------
    var SEGS = [], VK = 0;
    function showTip(i, x) {
      var s = SEGS[i]; if (!s) return;
      var bar = $("bar"), tip = $("tip");
      tip.innerHTML = "<b>" + s.k + "</b><span>" + eur.format(s.v) + " · " + pct1.format(s.v / VK) + " vom " + T.basis + " brutto</span>";
      tip.hidden = false;
      var w = bar.clientWidth, half = tip.offsetWidth / 2;
      tip.style.left = Math.max(half, Math.min(w - half, x)) + "px";
      bar.classList.add("focus");
      [].forEach.call(document.querySelectorAll("#bar span, #legend span"), function (el) {
        el.classList.toggle("on", +el.dataset.i === i);
      });
    }
    function hideTip() {
      $("tip").hidden = true;
      $("bar").classList.remove("focus");
      [].forEach.call(document.querySelectorAll("#bar .on, #legend .on"), function (el) { el.classList.remove("on"); });
    }
    function segCenter(i) {
      var el = $("bar").querySelector('span[data-i="' + i + '"]');
      return el ? el.offsetLeft + el.offsetWidth / 2 : 0;
    }
    function onBar(e) {
      var t = e.target.closest("span[data-i]"); if (!t) return;
      showTip(+t.dataset.i, e.clientX - $("bar").getBoundingClientRect().left);
    }
    $("bar").addEventListener("pointermove", onBar);
    $("bar").addEventListener("click", onBar);
    $("bar").addEventListener("pointerleave", function (e) { if (e.pointerType === "mouse") hideTip(); });
    $("legend").addEventListener("pointerover", function (e) {
      var t = e.target.closest("span[data-i]"); if (t) showTip(+t.dataset.i, segCenter(+t.dataset.i));
    });
    $("legend").addEventListener("pointerleave", hideTip);
    document.addEventListener("click", function (e) { if (!e.target.closest("#bar, #legend")) hideTip(); });

    leisteAnlegen();
    load();
    render();
    $("form").addEventListener("input", render);
    if (MIT_RET_SCHALTER) $("retAn").addEventListener("change", function () {
      retSchalten(this.checked);
      if (this.checked && !(parse($("retQuote").value) > 0)) $("retQuote").focus();
      render();
    });
    if (MIT_PICKPACK) $("pickPackAn").addEventListener("change", function () {
      pickPackSchalten(this.checked);
      if (this.checked && !(parse($("pickPack").value) > 0)) $("pickPack").focus();
      render();
    });
    // Felder außerhalb des Formulars (z. B. Ist-ROAS in der Ergebnis-Kachel)
    FIELDS.forEach(function (k) { if (!$("form").contains($(k))) $(k).addEventListener("input", render); });
    $("form").addEventListener("submit", function (e) { e.preventDefault(); });
    FIELDS.forEach(function (k) {
      $(k).addEventListener("blur", function () {
        var raw = this.value.trim();
        var n = raw === "" ? 0 : parse(raw);   // leeres Feld = 0
        var ok = isValid(k, n);
        this.classList.toggle("invalid", !ok);
        this.title = ok ? "" : (PCT_MAX[k] ? "Bitte eine Zahl zwischen 0 und 100 eintragen." : "Bitte eine Zahl ab 0 eintragen.");
        if (ok) { this.value = fmtInput(n, !!PCT_MAX[k]); lastValid[k] = n; render(); }
      });
      $(k).addEventListener("focus", function () { this.classList.remove("invalid"); this.select(); });
    });
    $("reset").addEventListener("click", function () {
      try { localStorage.removeItem(STORE); } catch (e) {}
      load();
      render();
    });

    // Schnittstelle für das Tool, z. B. um Werte eines gespeicherten Produkts einzutragen
    return {
      setzeWerte: function (w) {
        Object.keys(w).forEach(function (k) {
          if (FIELDS.indexOf(k) === -1 || !isValid(k, w[k])) return;
          $(k).value = fmtInput(w[k], !!PCT_MAX[k]);
          $(k).classList.remove("invalid");
          lastValid[k] = w[k];
        });
        if (w.ust === 7 || w.ust === 19) (w.ust === 7 ? $("ust7") : $("ust19")).checked = true;
        if (w.pickPack !== undefined) pickPackSchalten(w.pickPack > 0);
        // Retourenwerte gesetzt (Produkt, Shop-Werte): Schalter an, sobald eine Quote oder Kosten dastehen
        if (w.retQuote !== undefined || w.retKosten !== undefined) {
          retSchalten(parse($("retQuote").value) > 0 || parse($("retKosten").value) > 0);
        }
        render();
      },
      // Gewähltes Versandprofil (Name oder "") für die Aufschlüsselung
      versandProfil: function (name) {
        if (name === versandProfil) return;
        versandProfil = name;
        render();
      },
      werte: read
    };
  }
};

