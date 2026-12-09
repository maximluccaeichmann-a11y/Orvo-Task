# Orvo Task – Funktionen und Regeln (Prototyp)

Starten: `index.html` im Browser öffnen. Keine Installation, kein Build.
Alternativ mit lokalem Server: `python3 -m http.server 8000`, dann http://localhost:8000

Demo mit beiden Seiten: App in zwei Tabs öffnen, in einem als Studierende, im anderen als Unternehmen anmelden.

## Aufbau
- `js/data.js`  Beispieldaten
- `js/store.js` Datenhaltung, Regeln und Feed-Ranking
- `js/ui.js`    Ansichten und Bedienung
- `styles.css`  Gestaltung

## Regeln
- Ein Like auf eine Lösung öffnet einen Chat. Zertifikat, Preis und Jobangebot werden getrennt vergeben (eine Vergabe setzt auch das Like).
- Unternehmen dürfen Studierende jederzeit anschreiben. Studierende stellen eine Anfrage, die angenommen werden muss.
- Studierende und Unternehmen können einander folgen. Das Profil zeigt Follower und Gefolgte.
- Unternehmen können Aufgaben Fotos und Videos beifügen (max. 6; Fotos 10 MB, Videos 50 MB), auch nachträglich.
- Recruiter haben eine Talentsuche mit Filtern und Merkliste. Sie sehen nur Studierende und deren Abgaben, wenn diese sich im eigenen Profil freigeschaltet haben (Standard: aus; im Beispiel sind Lena und Jonas freigeschaltet).
- Unter „Profile“ lassen sich Studierende und Unternehmen suchen und filtern.
- Aufgaben, Profile und Talentsuche zeigen eine große Karte pro Bildschirm; man scrollt nach unten.
- Level: alle 50 XP ein Level. Studierende: Daumen für eine Aufgabe 2, Abgabe 10, erhaltenes Like 20, Auszeichnung 30, Profilbild 20, je Angabe beim Kennenlernen 10. Unternehmen: Aufgabe 20, vergebene Auszeichnung 15.
- Profil-Feed und Talentsuche sortieren nach Level.
- Die Beispielbilder in `assets/` sind selbst gezeichnete Illustrationen. Eigene Fotos lassen sich bei jeder Aufgabe hochladen.
- Handy-Ansicht: `handy.html` öffnen. Sie zeigt dieselbe App in einem Handy-Rahmen, Änderungen wirken also in beiden.
- Kennenlernen für neue Studierende: 4 Schritte mit Fortschrittsbalken. Angaben und Profilbild bringen XP; ein Profilbild rückt das Profil in Profil-Feed und Talentsuche nach oben, gewählte Fächer wirken auf den Aufgaben-Feed.
- Beispieldaten: 10 Studierende, 7 Unternehmen, 3 Recruiter und 16 Aufgaben (alle erfunden). Neue Beispiele werden in gespeicherte Stände übernommen.
- Demo-Einträge: „Porsche (Beispiel)“ mit einer Aufgabe und das Konto „Tilian“. Porsche ist ein echtes Unternehmen, die Inhalte sind erfunden und nicht freigegeben; nicht veröffentlichen oder vorher ersetzen.
- Teilen: WhatsApp, Telegram, E-Mail, SMS, LinkedIn, Link kopieren. Vor dem echten Einsatz in `js/ui.js` bei `SHARE_BASE` die öffentliche Adresse eintragen, bis dahin ist der Link ein Platzhalter.
- Farbkonzept „Obsidian“: Farben stehen oben in `styles.css`. Violett markiert nur Hauptaktion und Auswahl.
- Feed-Punktzahl: Daumen / (1 + Alter in Tagen / 30) + Neu-Bonus (bis 10, 7 Tage) + 8, wenn an dich weitergeleitet + 2 je Unternehmenslevel über 1 (höchstens 10). Abgelaufene Aufgaben stehen unten.

## Grenzen
Kein Server und keine echte Anmeldung: Daten liegen nur im eigenen Browser, die Regeln werden nur dort geprüft.
