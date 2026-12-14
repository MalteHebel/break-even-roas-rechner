// Rechner pro Produkt: fester Verkaufspreis und EK in Euro (Produkt-Rechner aus dem Margenkompass).
Rechner.start({
  speicherKey: "break-even-roas-rechner-v1",
  felder: ["vk", "ek", "versand", "verpackung", "pickPack", "payPct", "payFix", "retQuote", "retKosten", "zielDb3", "istRoas"],
  prozentFelder: { payPct: 100, retQuote: 100 },
  // Payment, Retouren und Ziel-Gewinn starten mit Kalkulation.SHOP_STANDARD
  defaults: Object.assign({ vk: 0, ust: 19, ek: 0, versand: 0, verpackung: 0, pickPack: 0, istRoas: 0 }, Kalkulation.SHOP_STANDARD),
  wareneinsatz: function (v) { return v.ek; },
  wareneinsatzHinweis: function () { return ""; },
  texte: {
    basis: "VK",
    wert: "Verkaufspreis",
    leerFeld: "deinen Verkaufspreis",
    verlustSubjekt: "Dieses Produkt"
  }
});
