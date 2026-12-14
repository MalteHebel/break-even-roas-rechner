// Die eine Rechnung für Deckungsbeiträge, Break-even- und Ziel-Werte. Genutzt von beiden Rechnern.
// Staffel: DB1 = Umsatz − Wareneinsatz; DB2 = DB1 − variable Abwicklungskosten; DB3 = DB2 − Marketing.
window.Kalkulation = {
  // Startwerte für Payment, Ziel-Gewinn (DB3) und Retouren
  SHOP_STANDARD: { payPct: 2.9, payFix: 0.35, zielDb3: 0, retQuote: 0, retKosten: 0 },

  // e: vk (brutto), ust (%), ek (netto, €), versand, verpackung, pickPack (Fulfillment, optional), payPct, payFix,
  //    retQuote (%), retKosten (€ pro Retoure), zielDb3 (€, Gewinn nach Marketing)
  berechnen: function (e) {
    var u = e.ust / 100;
    var r = e.retQuote / 100;
    var vkNetto = e.vk / (1 + u);
    var ust = e.vk - vkNetto;
    var erstattung = r * vkNetto;               // Umsatz, der bei Retouren zurückgezahlt wird
    var umsatz = vkNetto - erstattung;          // Netto-Umsatz nach Retouren

    // DB1: Umsatz − Wareneinsatz (COGS). Retournierte Ware zählt immer als Verlust, der EK bleibt voll.
    var ekEff = e.ek;
    var db1 = umsatz - ekEff;

    // DB2: DB1 − variable Abwicklungskosten (Versand, Verpackung, Pick & Pack, Payment, Rücksendekosten)
    var payment = e.vk * e.payPct / 100 + e.payFix;
    var pickPack = e.pickPack || 0;             // Gebühr des Fulfillment-Dienstleisters pro Bestellung
    var retKosten = r * e.retKosten;
    var abwicklung = e.versand + e.verpackung + pickPack + payment + retKosten;
    var db2 = db1 - abwicklung;

    // DB3 = DB2 − Marketing: Break-even bei DB3 = 0 (CPA = DB2), Ziel bei DB3 = zielDb3
    var zielCpa = db2 - e.zielDb3;
    return {
      vkNetto: vkNetto, ust: ust, erstattung: erstattung, umsatz: umsatz,
      ekEff: ekEff, db1: db1, db1Marge: umsatz > 0 ? db1 / umsatz : 0,
      payment: payment, pickPack: pickPack, retKosten: retKosten, abwicklung: abwicklung,
      db2: db2, db2Marge: umsatz > 0 ? db2 / umsatz : 0,
      beCpa: db2, beRoas: db2 > 0 ? e.vk / db2 : Infinity,
      zielCpa: zielCpa, zielRoas: zielCpa > 0 ? e.vk / zielCpa : Infinity
    };
  }
};
