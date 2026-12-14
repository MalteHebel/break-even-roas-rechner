# Break-even-ROAS-Rechner

Eigenständiger Rechner für Deckungsbeiträge (DB1/DB2/DB3), Break-even-ROAS/-CPA und Ziel-ROAS/-CPA, mit Retouren und Ist-ROAS-Auswertung. Zwei Ebenen, über die Seitenleiste umschaltbar: pro Produkt (VK und EK in €) und pro Warenkorb (Ø Bestellwert/AOV, Wareneinsatz in % vom Netto-Umsatz).
Herausgelöst aus Produkt- und AOV-Rechner der großen App `../ROAS-Rechner` (Margenkompass), ohne Supabase, Produktauswahl, Speichern und Versandprofile.

## Technik
Statische Seiten: HTML/CSS/Vanilla-JS, kein Build, keine Abhängigkeiten. Eingaben bleiben je Seite im localStorage (`break-even-roas-rechner-v1` bzw. `break-even-roas-warenkorb-v1`). Schrift Inter liegt in `fonts/` (bewusst nicht von Google laden, DSGVO). Design im Look der Fulfillment-App (`../Fulfillment App/hebel-fulfillment/app/styles/packen.css`), nur hell.

## Befehle
- Lokal starten: `python3 server.py` im Projektordner → http://localhost:8090 (Port als Argument änderbar)
- Veröffentlichen: Push auf `main` → GitHub Actions (`.github/workflows/pages.yml`) → GitHub Pages. Repo `MalteHebel/break-even-roas-rechner` ist öffentlich (Pages geht im Gratis-Tarif nur so). Live: https://maltehebel.github.io/break-even-roas-rechner/
- Formel kurz prüfen: `node -e 'global.window=global;require("./js/kalkulation.js");console.log(Kalkulation.berechnen({vk:49.9,ust:19,ek:12,versand:4.5,verpackung:0.8,payPct:2.9,payFix:0.35,retQuote:10,retKosten:5,zielDb3:5}))'` → umsatz ≈ 37,74, db1 ≈ 25,74, db2 ≈ 18,14, beRoas ≈ 2,75, zielCpa ≈ 13,14

## Aufbau
- `index.html`: Rechner pro Produkt; `warenkorb.html`: Rechner pro Warenkorb (beide: Seitenleiste mit Navigation, Eingaben links, Ergebnisse rechts; gleicher Rahmen in beiden Dateien von Hand gepflegt)
- `js/kalkulation.js`: die Formel (`Kalkulation.berechnen`), Startwerte `SHOP_STANDARD`
- `js/rechner.js`: Oberfläche für beide Seiten (Eingaben lesen/prüfen, Kennzahlen, Balken mit Tooltip, Rechenweg, Ist-ROAS, Kennzahlen-Leiste)
- `js/produkt.js` / `js/warenkorb.js`: Konfiguration je Seite (Felder, Prozentfelder, Wareneinsatz-Formel, Texte, Speicher-Schlüssel)
- `js/zahlen.js`: deutsches Zahlenformat lesen/ausgeben; `js/infos.js`: Hinweistexte als ⓘ-Knöpfe
- `css/basis.css`: Farben, Seitenleiste, Karten, Formulare; `css/rechner.css`: Rechner-Layout (Kennzahlen, Balken, Rechenweg, Ist-ROAS, Kennzahlen-Leiste)
- `fonts/inter-latin.woff2`: Inter (variabel 400–700, Latin)
- `server.py`: lokaler Server ohne Browser-Cache
- `.github/workflows/pages.yml`: kopiert nur `index.html`, `warenkorb.html`, `css/`, `js/`, `fonts/` nach GitHub Pages. Neue Seitendateien dort ergänzen, sonst fehlen sie online. Alles andere (CLAUDE.md, server.py) kommt nicht auf die Website, ist im öffentlichen Repo aber lesbar: nichts Vertrauliches hineinschreiben.

## Rechnung (DB-Staffel)
- Umsatz = VK netto − erstattete Retouren (Quote × VK netto)
- DB1 = Umsatz − Wareneinsatz/COGS (Produkt: EK; Warenkorb: % × AOV netto)
- DB2 = DB1 − variable Abwicklungskosten: Versand, Versandverpackung, Pick & Pack, Payment (% vom VK brutto + fix), Quote × Kosten pro Retoure. DB2 = Break-even-CPA.
- DB3 = DB2 − Marketing. Ziel-Gewinn = Ziel-DB3 (`zielDb3`); Ziel-CPA = DB2 − Ziel-DB3.
- Break-even-ROAS = VK brutto / DB2 · Ziel-ROAS = VK brutto / Ziel-CPA. `kalkulation.js` liefert auch Margen von DB1/DB2 (in der Oberfläche nicht angezeigt).
- Ist-ROAS: Werbekosten pro Bestellung = VK brutto / Ist-ROAS; Gewinn (DB3) = DB2 − diese Kosten.

## Regeln und Stolperfallen
- ROAS immer auf VK **brutto vor Retouren** (so melden Meta/Google die Conversion in der Regel, hängt vom Tracking ab); alle Kosten **netto**.
- Jedes Eingabefeld sagt, ob brutto oder netto. Keine Schieberegler, nur Zahlenfelder.
- Retournierte Ware zählt immer als voller Verlust (EK wird nicht gutgeschrieben).
- Nicht mehr deckungsgleich mit der großen App: Dort heißt „DB1“ noch der Betrag vor Werbung (= hier DB2) und der Ziel-Gewinn `zielDb2`. Hier `kalkulation.js` und `rechner.js` auf die DB-Staffel umgebaut (`fuerEintrag` und `Rechner.einstellungen` entfernt); `rechner.js` übernimmt alte gespeicherte `zielDb2`-Werte. `zahlen.js` und `infos.js` sind unverändert; `basis.css` ist hier neu (Fulfillment-Look). Änderungen aus der großen App nur von Hand übertragen.
- Keine kleinen Erklärtexte unter Überschriften, Kennzahlen oder Rechenweg-Zeilen (Nutzerwunsch). Zahlen-Aufschlüsselungen dürfen bleiben; Erklärungen gehören in ⓘ (`p.hint` ohne id) oder in „So wird gerechnet“.
- Ohne `server.py` (z. B. `python3 -m http.server`) nimmt der Browser nach Änderungen teils alte JS-Dateien aus dem Cache → Seite kaputt. Bei altem Cache einmal Cmd+Shift+R.
- Die Versandgebühr, die der Kunde zahlt, wird bewusst nicht gerechnet (Nutzerentscheidung, Hinweis in „So wird gerechnet“). Offene Punkte und Entscheidungen stehen im Projekt-Memory (`projekt-stand`).
