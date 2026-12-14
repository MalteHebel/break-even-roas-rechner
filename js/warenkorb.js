// Rechner pro Warenkorb: Ø Bestellwert (AOV) und Wareneinsatz in % vom Netto-Umsatz (AOV-Rechner aus dem Margenkompass).
Rechner.start({
  speicherKey: "break-even-roas-warenkorb-v1",
  felder: ["vk", "ekPct", "versand", "verpackung", "pickPack", "payPct", "payFix", "retQuote", "retKosten", "zielDb3", "istRoas"],
  prozentFelder: { ekPct: 100, payPct: 100, retQuote: 100 },
  // Payment, Retouren und Ziel-Gewinn starten mit Kalkulation.SHOP_STANDARD
  defaults: Object.assign({ vk: 0, ust: 19, ekPct: 0, versand: 0, verpackung: 0, pickPack: 0, istRoas: 0 }, Kalkulation.SHOP_STANDARD),
  // EK ist netto, also bezieht sich der Prozentsatz auf den Netto-Bestellwert
  wareneinsatz: function (v, aovNetto) { return aovNetto * v.ekPct / 100; },
  wareneinsatzHinweis: function (v, fmt) { return fmt.num2.format(v.ekPct) + " % vom AOV netto"; },
  texte: {
    basis: "AOV",
    wert: "Bestellwert",
    leerFeld: "deinen Ø Bestellwert",
    verlustSubjekt: "Eine durchschnittliche Bestellung"
  }
});
