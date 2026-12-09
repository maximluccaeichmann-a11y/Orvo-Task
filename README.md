# Orvo Task

> **Eine fiktive Geschichte.** Orvo Task ist ein ausgedachtes Konzept: kein echtes Unternehmen, kein echtes Produkt, keine echten Nutzer.

Unternehmen stellen MINT-Studierenden **echte Aufgaben** statt Stellenanzeigen. Studierende reichen Lösungen ein (GitHub-Repo oder PDF), Unternehmen liken, chatten und vergeben Zertifikat, Preis oder Jobangebot. Das Prinzip: **Entdecken → Beweisen → Matchen**. Rollen im Prototyp: Studierende, Unternehmen, Recruiter.

## Ein Teamprojekt

Entstanden im Rahmen der **Hack WG** am HPI (Wintersemester 2026/27), gemeinsam in fünf Köpfen, von der Recherche über Problemdefinition, Prototyp und Lean Canvas bis zum Go-to-Market. Dieses Repo enthält den Prototyp (Phase 3) und die Präsentationsfolien.

**Team:** Maxim Eichmann · Junxiang Huang · Johannes Golde · Leonard Kagerer · Joline Boldt

## Vibe-coded

Der Prototyp wurde **gevibecoded**: Das Team beschrieb, was die App können soll, eine KI (Claude) schrieb den Code, wir probierten aus und schärften in vielen kleinen Runden nach. Der Code ist nicht von Hand geschrieben und nicht systematisch geprüft. Es gibt kein Backend und keine echte Anmeldung, alle Daten liegen im `localStorage` des Browsers. Ein Demo-Prototyp, keine Produktgrundlage.

## Die Demo-Geschichte

Die Folien erzählen die Idee an der erfundenen Figur **Tilian** (Maschinenbau, 4. Semester): Er findet die Aufgabe „Montagestation automatisieren“, löst sie, bekommt ein Zertifikat, ein Zoom-Treffen und am Ende einen Job. Alle Personen, Profile, Aufgaben und Firmen der Beispieldaten sind erfunden.

*Markenhinweis:* „Porsche (Beispiel)“ dient nur der Veranschaulichung und steht in keiner Verbindung zur Porsche AG, die nichts freigegeben hat. Vor öffentlicher Nutzung durch eine erfundene Firma ersetzen (`js/data.js`, `js/ui.js`, `assets/t-porsche.svg`).

## Starten

`index.html` im Browser öffnen (Handy-Ansicht: `handy.html`), keine Installation. Optional: `python3 -m http.server 8000`. Für die Demo zwei Tabs öffnen, einmal als Studierende, einmal als Unternehmen. Alle Funktionen und Regeln: [`docs/FUNKTIONEN.md`](docs/FUNKTIONEN.md).
