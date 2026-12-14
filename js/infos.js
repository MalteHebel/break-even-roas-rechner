// Erklärtexte als ⓘ statt als Text unter jedem Feld.
// Feste Hinweise (p.hint in einer .row, p.group-hint in einem fieldset) ohne id werden versteckt und
// über ein ⓘ neben der Feld- bzw. Gruppenbezeichnung gezeigt: beim Überfahren, bei Tastatur-Fokus und
// per Antippen (Handy). Hinweise mit id ändert das Programm selbst (Status, Warnungen); die bleiben sichtbar.
(function () {
  var blase = null, offenBei = null, zaehler = 0;

  function blaseHolen() {
    if (blase) return blase;
    blase = document.createElement("div");
    blase.className = "info-blase";
    blase.id = "info-blase";
    blase.setAttribute("role", "tooltip");
    blase.hidden = true;
    document.body.append(blase);
    return blase;
  }

  function zeigen(knopf) {
    var b = blaseHolen();
    b.innerHTML = knopf._hinweis.innerHTML;   // eigener, fester Text aus der Seite (fett gesetzte Teile bleiben)
    b.hidden = false;
    if (offenBei !== knopf) knopf._geoeffnet = Date.now();
    offenBei = knopf;
    knopf.setAttribute("aria-expanded", "true");
    knopf.setAttribute("aria-describedby", "info-blase");
    // Unter dem ⓘ, bei zu wenig Platz darüber; seitlich im sichtbaren Bereich halten
    var r = knopf.getBoundingClientRect(), breite = b.offsetWidth, hoehe = b.offsetHeight;
    var links = Math.min(Math.max(8, r.left + r.width / 2 - breite / 2), document.documentElement.clientWidth - breite - 8);
    var oben = r.bottom + 8;
    if (oben + hoehe > window.innerHeight - 8 && r.top - hoehe - 8 > 8) oben = r.top - hoehe - 8;
    b.style.left = (links + window.scrollX) + "px";
    b.style.top = (oben + window.scrollY) + "px";
  }
  function verbergen() {
    if (!blase || !offenBei) return;
    blase.hidden = true;
    offenBei.setAttribute("aria-expanded", "false");
    offenBei.removeAttribute("aria-describedby");
    offenBei = null;
  }

  function knopfFuer(hinweis, bezeichnung) {
    var k = document.createElement("button");
    k.type = "button";
    k.className = "info-knopf";
    // Kurzer Name: der Knopf steckt in der Feldbezeichnung und wäre sonst Teil des Feldnamens
    k.setAttribute("aria-label", "Info");
    k.title = bezeichnung ? "Info zu " + bezeichnung : "Info";
    k.setAttribute("aria-expanded", "false");
    k.innerHTML = '<svg viewBox="0 0 16 16" aria-hidden="true"><circle cx="8" cy="8" r="7" fill="none" stroke="currentColor" stroke-width="1.4"/>' +
      '<path d="M8 7.2v4" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/><circle cx="8" cy="4.9" r="1" fill="currentColor"/></svg>';
    k._hinweis = hinweis;
    k.id = "info-" + (++zaehler);
    k.addEventListener("mouseenter", function () { zeigen(k); });
    k.addEventListener("mouseleave", function () { if (document.activeElement !== k) verbergen(); });
    k.addEventListener("focus", function () { zeigen(k); });
    k.addEventListener("blur", verbergen);
    k.addEventListener("click", function (e) {
      // Im label: nicht das Eingabefeld aktivieren; Antippen öffnet/schließt (Handy)
      e.preventDefault();
      e.stopPropagation();
      // Beim Antippen kommen „Überfahren“ und Klick direkt nacheinander: dann offen lassen
      if (offenBei === k && Date.now() - (k._geoeffnet || 0) > 400) verbergen(); else zeigen(k);
    });
    return k;
  }

  function umwandeln(wurzel) {
    // Hinweise unter einzelnen Feldern
    [].forEach.call(wurzel.querySelectorAll(".row > p.hint:not([id])"), function (hinweis) {
      var row = hinweis.parentNode;
      var bez = row.querySelector("label:not(.switch), .lbl-text");
      if (!bez || bez.querySelector(".info-knopf")) return;
      bez.append(knopfFuer(hinweis, bez.textContent.trim()));
      hinweis.hidden = true;
    });
    // Hinweise für eine ganze Gruppe (z. B. „Kosten immer netto“): ⓘ neben der Gruppenüberschrift
    [].forEach.call(wurzel.querySelectorAll("fieldset > p.group-hint:not([id])"), function (hinweis) {
      var legend = hinweis.parentNode.querySelector("legend");
      if (!legend || legend.querySelector(".info-knopf")) return;
      legend.append(knopfFuer(hinweis, legend.textContent.trim()));
      hinweis.hidden = true;
    });
  }

  document.addEventListener("keydown", function (e) { if (e.key === "Escape") verbergen(); });
  document.addEventListener("click", function (e) { if (offenBei && !e.target.closest(".info-knopf")) verbergen(); });
  window.addEventListener("scroll", verbergen, true);
  window.addEventListener("resize", verbergen);

  window.Infos = { umwandeln: umwandeln };
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", function () { umwandeln(document); });
  else umwandeln(document);
})();
