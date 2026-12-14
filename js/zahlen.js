// Zahlen lesen und formatieren (deutsches Format), für alle Seiten.
window.Zahlen = (function () {
  var eur = new Intl.NumberFormat("de-DE", { style: "currency", currency: "EUR" });
  var num2 = new Intl.NumberFormat("de-DE", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  var pct1 = new Intl.NumberFormat("de-DE", { style: "percent", minimumFractionDigits: 1, maximumFractionDigits: 1 });
  // Euro-Felder immer mit 2 Nachkommastellen (8,70), Prozentfelder so kurz wie möglich (2,9)
  var eingabeEuro = new Intl.NumberFormat("de-DE", { minimumFractionDigits: 2, maximumFractionDigits: 2, useGrouping: false });
  var eingabeProzent = new Intl.NumberFormat("de-DE", { maximumFractionDigits: 2, useGrouping: false });

  function parse(str) {
    var s = String(str).trim().replace(/\s|€|%|x$/gi, "");
    if (s === "") return NaN;
    // "1.234,56" → 1234.56 ; "13,95" → 13.95 ; "13.95" → 13.95
    if (s.indexOf(",") !== -1) s = s.replace(/\./g, "").replace(",", ".");
    // "13," bzw. "13." beim Tippen als 13 werten
    return /^-?(\d+\.?\d*|\.\d+)$/.test(s) ? parseFloat(s) : NaN;
  }

  return {
    eur: eur,
    num2: num2,
    pct1: pct1,
    parse: parse,
    fmtInput: function (v, prozent) { return (prozent ? eingabeProzent : eingabeEuro).format(v); },
    // Ladetext mit Ladekreis davor; der nächste textContent-Wechsel entfernt den Kreis von selbst
    ladeText: function (el, text) {
      var kreis = document.createElement("span");
      kreis.className = "spinner";
      kreis.setAttribute("aria-hidden", "true");
      el.textContent = "";
      el.append(kreis, text);
    }
  };
})();
