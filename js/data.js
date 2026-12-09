// Beispieldaten. Alle Personen und Unternehmen sind erfunden.
const FIELDS = ['Informatik', 'Mathematik', 'Ingenieurwesen', 'Naturwissenschaften'];
const REWARDS = { certificate: 'Zertifikat', prize: 'Preis', job: 'Jobangebot' };
const FORMATS = { github: 'GitHub-Repo', pdf: 'PDF', both: 'GitHub oder PDF' };

function createSeedData() {
  const DAY = 86400000, now = Date.now();
  const ago = d => now - d * DAY;
  const day = d => new Date(now + d * DAY).toISOString().slice(0, 10);
  const user = (id, role, name, sub, about, tags) => ({ id, role, name, sub, about, tags });
  const task = (id, companyId, title, field, format, reward, rewardText, age, due, effort, baseVotes, desc) =>
    ({ id, companyId, title, field, format, reward, rewardText, createdAt: ago(age), deadline: day(due), effort, baseVotes, desc });
  const users = [
    user('lena', 'student', 'Lena Hoffmann', 'Informatik B.Sc. · 3. Semester · Beispiel-Uni Potsdam', 'Interessiert an Machine Learning und sauberem Backend-Code.', 'Python, SQL, Machine Learning'),
    user('jonas', 'student', 'Jonas Weber', 'Maschinenbau B.Sc. · 5. Semester · Beispiel-TU Berlin', 'Baut gern Dinge, die sich bewegen.', 'CAD, MATLAB, Regelungstechnik'),
    user('amira', 'student', 'Amira Yildiz', 'Mathematik M.Sc. · 1. Semester · Beispiel-Uni Leipzig', 'Schwerpunkt Optimierung und Statistik.', 'Statistik, Optimierung, R'),
    user('nord', 'company', 'Nordlicht Energie', 'Energie · Hamburg · 250 Mitarbeitende', 'Fiktives Beispielunternehmen. Betreibt Wind- und Solarparks.', 'Erneuerbare, Daten, Werkstudium'),
    user('kern', 'company', 'Kernwerk Robotics', 'Robotik · Berlin · 40 Mitarbeitende', 'Fiktives Beispielunternehmen. Entwickelt Roboter für die Lagerlogistik.', 'Robotik, C++, Hardware'),
    user('data', 'company', 'Datafjord', 'Software · Potsdam · 15 Mitarbeitende', 'Fiktives Beispielunternehmen. Baut Werkzeuge für Datenpipelines.', 'Open Source, Go, Datenbanken')
  ];
  users.push(
    user('sara', 'recruiter', 'Sara Brandt', 'Talentwerk Personalberatung · Berlin', 'Fiktive Beispielperson. Sucht Nachwuchs für Daten- und Softwarestellen.', 'Data Science, Software'),
    user('tom', 'recruiter', 'Tom Richter', 'Nordstern Headhunting · Hamburg', 'Fiktive Beispielperson. Vermittelt Ingenieurtalente.', 'Robotik, Maschinenbau')
  );
  // Studierende entscheiden selbst, ob Recruiter sie finden.
  users.filter(u => u.id === 'lena' || u.id === 'jonas').forEach(u => { u.visible = true; });
  return addDemoFollows(addDemoPin(addDemoMatch(addDemoChat(addDemoData(addMoreSeedData({
    version: 1,
    shortlist: {},
    sampleChats: 1,
    users: Object.fromEntries(users.map(u => [u.id, u])),
    tasks: [
      task('t1', 'nord', 'Windleistung für 24 Stunden vorhersagen', 'Informatik', 'github', 'job', 'Interview für eine Werkstudentenstelle', 12, 45, 'ca. 12 Stunden', 23, 'Erstellt aus einem Beispieldatensatz ein Prognosemodell und vergleicht es mit einer einfachen Baseline.'),
      task('t2', 'kern', 'Pfadplanung um bewegliche Hindernisse', 'Ingenieurwesen', 'github', 'prize', '300 €', 9, 60, 'ca. 20 Stunden', 41, 'Entwerft ein Verfahren, mit dem ein Lagerroboter Personen ausweicht. Eine Simulation genügt.'),
      task('t3', 'data', 'Langsame SQL-Abfragen analysieren', 'Informatik', 'both', 'certificate', '', 20, 25, 'ca. 6 Stunden', 12, 'Untersucht drei langsame Abfragen, begründet eure Verbesserungen und messt den Effekt.'),
      task('t4', 'nord', 'Wartungstouren optimal planen', 'Mathematik', 'pdf', 'certificate', '', 15, 40, 'ca. 8 Stunden', 7, 'Formuliert die Tourenplanung als Optimierungsproblem und skizziert ein Lösungsverfahren.'),
      task('t5', 'data', 'Kommandozeilen-Tool für Datenprüfung', 'Informatik', 'github', 'certificate', '', 1, 50, 'ca. 10 Stunden', 3, 'Baut ein kleines Werkzeug, das CSV-Dateien auf fehlende und widersprüchliche Werte prüft.'),
      task('t6', 'kern', 'Materialwahl für einen Greiferfinger', 'Naturwissenschaften', 'pdf', 'prize', '150 €', 6, 30, 'ca. 5 Stunden', 5, 'Vergleicht drei Materialien nach Steifigkeit, Verschleiß und Kosten und gebt eine begründete Empfehlung.')
    ],
    votes: { t2: ['lena'] },
    shares: [{ from: 'amira', to: 'lena', taskId: 't4', at: ago(1) }],
    submissions: [
      { id: 's1', taskId: 't1', studentId: 'lena', type: 'github', ref: 'https://github.com/beispiel-lena/windprognose', note: 'Gradient Boosting mit Wetterdaten. Der Vergleich zur Baseline steht im README.', at: ago(2), likedAt: null, awards: [] },
      { id: 's2', taskId: 't4', studentId: 'amira', type: 'pdf', ref: 'tourenplanung_yildiz.pdf', note: 'Gemischt-ganzzahliges Modell und eine Heuristik.', at: ago(3), likedAt: null, awards: [] },
      { id: 's4', taskId: 't2', studentId: 'jonas', type: 'github', ref: 'https://github.com/beispiel-jonas/pfadplanung', note: 'Dynamic-Window-Ansatz mit Simulation.', at: ago(4), likedAt: null, awards: [] },
      { id: 's3', taskId: 't3', studentId: 'lena', type: 'pdf', ref: 'sql_analyse_hoffmann.pdf', note: 'Zwei fehlende Indizes und eine unnötige Unterabfrage.', at: ago(10), likedAt: ago(8), awards: [{ type: 'certificate', at: ago(8) }] }
    ],
    follows: [
      { from: 'lena', to: 'nord' }, { from: 'lena', to: 'data' }, { from: 'data', to: 'lena' },
      { from: 'kern', to: 'lena' }, { from: 'jonas', to: 'kern' }, { from: 'kern', to: 'jonas' }, { from: 'amira', to: 'nord' }
    ],
    chats: [
      { id: 'lena|data', studentId: 'lena', companyId: 'data', status: 'open', read: { lena: 4, data: 5 }, messages: [
        { by: 'data', text: 'Hallo Lena, starke Analyse. Hast du Lust auf ein kurzes Gespräch?', at: ago(8) },
        { by: 'lena', text: 'Sehr gern! Nächste Woche passt mir Dienstag oder Donnerstag.', at: ago(7.8) },
        { by: 'data', text: 'Donnerstag um 14 Uhr? Wir schicken dir einen Link.', at: ago(7.5) },
        { by: 'lena', text: 'Passt, ich freue mich.', at: ago(7.4) },
        { by: 'data', text: 'Magst du uns vorab zeigen, wie du die Laufzeiten gemessen hast?', at: ago(0.2) }
      ] },
      { id: 'lena|nord', studentId: 'lena', companyId: 'nord', status: 'open', read: { lena: 4, nord: 4 }, messages: [
        { by: 'nord', text: 'Hallo Lena, wir haben deine Windprognose erhalten und schauen sie uns an.', at: ago(1.8) },
        { by: 'lena', text: 'Danke! Das README erklärt, wie ihr das Modell nachtrainieren könnt.', at: ago(1.7) },
        { by: 'nord', text: 'Hilfreich. Welche Wetterdaten hast du verwendet?', at: ago(1.1) },
        { by: 'lena', text: 'Den Beispieldatensatz aus der Aufgabe, ergänzt um Windrichtung und Luftdruck.', at: ago(1.0) }
      ] },
      { id: 'lena|sara', studentId: 'lena', companyId: 'sara', status: 'open', read: { lena: 2, sara: 3 }, messages: [
        { by: 'sara', text: 'Hallo Lena, dein Profil passt zu einer Werkstudentenstelle im Data-Bereich. Darf ich dir mehr erzählen?', at: ago(3) },
        { by: 'lena', text: 'Gern. Wie viele Stunden pro Woche wären das?', at: ago(2.8) },
        { by: 'sara', text: 'Geplant sind 15 bis 20 Stunden, im Semester flexibel.', at: ago(0.4) }
      ] },
      { id: 'jonas|nord', studentId: 'jonas', companyId: 'nord', status: 'pending', read: { jonas: 1 }, messages: [
        { by: 'jonas', text: 'Darf ich für die Windprognose auch eigene Wetterdaten nutzen?', at: ago(1) }
      ] },
      { id: 'jonas|kern', studentId: 'jonas', companyId: 'kern', status: 'open', read: { jonas: 4, kern: 3 }, messages: [
        { by: 'kern', text: 'Hallo Jonas, danke für deine Pfadplanung. Läuft die Simulation auch mit mehreren Personen?', at: ago(3.5) },
        { by: 'jonas', text: 'Ja, getestet habe ich bis zu fünf bewegliche Hindernisse.', at: ago(3.2) },
        { by: 'kern', text: 'Gut zu wissen. Kannst du ein kurzes Video davon ergänzen?', at: ago(3.0) },
        { by: 'jonas', text: 'Ist im Repo, im Ordner demo.', at: ago(0.3) }
      ] },
      { id: 'jonas|data', studentId: 'jonas', companyId: 'data', status: 'declined', read: { jonas: 2, data: 2 }, messages: [
        { by: 'jonas', text: 'Sucht ihr auch Praktikanten aus dem Maschinenbau?', at: ago(5) },
        { by: 'system', text: 'Anfrage abgelehnt.', at: ago(4.6) }
      ] },
      { id: 'jonas|tom', studentId: 'jonas', companyId: 'tom', status: 'open', read: { jonas: 2, tom: 3 }, messages: [
        { by: 'tom', text: 'Moin Jonas, ich vermittle Stellen in der Robotik. Ab wann hättest du Zeit für ein Praktikum?', at: ago(2) },
        { by: 'jonas', text: 'Ab März, in den Semesterferien.', at: ago(1.9) },
        { by: 'tom', text: 'Perfekt. Schickst du mir noch deine CAD-Erfahrungen in Stichpunkten?', at: ago(0.5) }
      ] },
      { id: 'jonas|sara', studentId: 'jonas', companyId: 'sara', status: 'pending', read: { jonas: 1 }, messages: [
        { by: 'jonas', text: 'Vermitteln Sie auch Stellen im Bereich Regelungstechnik?', at: ago(0.8) }
      ] },
      { id: 'amira|nord', studentId: 'amira', companyId: 'nord', status: 'open', read: { amira: 4, nord: 3 }, messages: [
        { by: 'nord', text: 'Hallo Amira, dein Modell zur Tourenplanung ist bei uns angekommen.', at: ago(2.5) },
        { by: 'amira', text: 'Super. Die Heuristik ist deutlich schneller, das exakte Modell eher für kleine Fälle.', at: ago(2.4) },
        { by: 'nord', text: 'Wie viele Standorte schafft die Heuristik?', at: ago(2.1) },
        { by: 'amira', text: 'In meinen Tests etwa 200 in unter einer Minute.', at: ago(0.6) }
      ] },
      { id: 'amira|data', studentId: 'amira', companyId: 'data', status: 'pending', read: { amira: 1 }, messages: [
        { by: 'amira', text: 'Darf man bei der SQL-Aufgabe auch ein anderes Datenbanksystem verwenden?', at: ago(0.7) }
      ] },
      { id: 'amira|kern', studentId: 'amira', companyId: 'kern', status: 'open', read: { amira: 3, kern: 4 }, messages: [
        { by: 'amira', text: 'Gibt es zur Materialwahl feste Lastangaben?', at: ago(6) },
        { by: 'system', text: 'Anfrage angenommen. Der Chat ist offen.', at: ago(5.8) },
        { by: 'kern', text: 'Rechne mit 20 Newton Greifkraft und etwa 100.000 Zyklen.', at: ago(5.7) },
        { by: 'kern', text: 'Wir haben die Angaben noch um die Umgebungstemperatur ergänzt: 5 bis 40 Grad.', at: ago(0.1) }
      ] },
      { id: 'lena|tom', studentId: 'lena', companyId: 'tom', status: 'open', read: { lena: 3, tom: 3 }, messages: [
        { by: 'tom', text: 'Hallo Lena, hast du auch Interesse an Stellen in Hamburg?', at: ago(9) },
        { by: 'lena', text: 'Im Moment suche ich eher in Potsdam und Berlin.', at: ago(8.7) },
        { by: 'tom', text: 'Alles klar, ich melde mich, wenn dort etwas passt.', at: ago(8.5) }
      ] }
    ]
  }))))));
}

// Weitere Beispielprofile und Aufgaben. Sie werden auch in bereits gespeicherte Stände übernommen.
function createMoreSeedData() {
  const DAY = 86400000, now = Date.now();
  const ago = d => now - d * DAY;
  const day = d => new Date(now + d * DAY).toISOString().slice(0, 10);
  const user = (id, role, name, sub, about, tags, visible) => ({ id, role, name, sub, about, tags, ...(visible ? { visible } : {}) });
  const task = (id, companyId, title, field, format, reward, rewardText, age, due, effort, baseVotes, desc) =>
    ({ id, companyId, title, field, format, reward, rewardText, createdAt: ago(age), deadline: day(due), effort, baseVotes, desc });
  const sub = (id, taskId, studentId, type, ref, note, age, liked, award) =>
    ({ id, taskId, studentId, type, ref, note, at: ago(age), likedAt: liked ? ago(liked) : null, awards: award ? [{ type: award, at: ago(liked) }] : [] });
  const chat = (studentId, companyId, status, messages) => ({ id: studentId + '|' + companyId, studentId, companyId, status,
    read: { [studentId]: messages.length, [companyId]: messages.length },
    messages: messages.map(([by, text, age]) => ({ by, text, at: ago(age) })) });
  return {
    users: [
      user('noah', 'student', 'Noah Schulz', 'Informatik M.Sc. · 2. Semester · Beispiel-Uni Hamburg', 'Mag verteilte Systeme und gute Dokumentation.', 'Java, Go, Cloud', true),
      user('sofia', 'student', 'Sofia Rossi', 'Biotechnologie B.Sc. · 5. Semester · Beispiel-Uni Jena', 'Arbeitet gern im Labor und wertet Messdaten aus.', 'Laborarbeit, Python, Mikroskopie', true),
      user('emre', 'student', 'Emre Kaya', 'Elektrotechnik B.Sc. · 3. Semester · Beispiel-TU Dresden', 'Lötet und programmiert Mikrocontroller.', 'Elektronik, C, Messtechnik'),
      user('clara', 'student', 'Clara Neumann', 'Wirtschaftsmathematik M.Sc. · 3. Semester · Beispiel-Uni Mannheim', 'Interessiert an Zeitreihen und Risikomodellen.', 'Statistik, Python, R', true),
      user('david', 'student', 'David Okafor', 'Bauingenieurwesen B.Sc. · 6. Semester · Beispiel-HS Köln', 'Begeistert von Brücken und nachhaltigen Baustoffen.', 'CAD, Statik, BIM'),
      user('mei', 'student', 'Mei Tanaka', 'Medizintechnik M.Sc. · 1. Semester · Beispiel-Uni Erlangen', 'Verbindet Signalverarbeitung mit Medizin.', 'MATLAB, Signalverarbeitung, Python', true),
      user('paul', 'student', 'Paul Becker', 'Physik B.Sc. · 4. Semester · Beispiel-Uni Göttingen', 'Simuliert gern, was sich schwer messen lässt.', 'Simulation, Python, C++'),
      user('havel', 'company', 'Havelbio Labs', 'Biotechnologie · Potsdam · 60 Mitarbeitende', 'Fiktives Beispielunternehmen. Entwickelt Verfahren zur Wasseranalyse.', 'Biotech, Labor, Daten'),
      user('bruecke', 'company', 'Brückenwerk Ingenieure', 'Bauwesen · Dresden · 120 Mitarbeitende', 'Fiktives Beispielunternehmen. Plant und prüft Brücken.', 'Statik, BIM, Sensorik'),
      user('quant', 'company', 'Quantwerk Analytics', 'Datenanalyse · Frankfurt · 30 Mitarbeitende', 'Fiktives Beispielunternehmen. Baut Prognosen für den Handel.', 'Statistik, Python, Prognosen'),
      user('puls', 'company', 'Pulsraum Medtech', 'Medizintechnik · Leipzig · 85 Mitarbeitende', 'Fiktives Beispielunternehmen. Entwickelt tragbare Messgeräte.', 'Medizintechnik, Signale, Embedded'),
      user('nina', 'recruiter', 'Nina Vogel', 'Laborkarriere Vermittlung · Leipzig', 'Fiktive Beispielperson. Vermittelt Talente in Life Science und Medizintechnik.', 'Biotech, Medizintechnik')
    ],
    tasks: [
      task('t7', 'havel', 'Bakterienwachstum modellieren', 'Naturwissenschaften', 'pdf', 'job', 'Praktikum im Labor', 4, 35, 'ca. 8 Stunden', 18, 'Passt ein Wachstumsmodell an Messreihen an und erklärt die Abweichungen.'),
      task('t8', 'havel', 'Zellen auf Bildern zählen', 'Informatik', 'github', 'prize', '250 €', 11, 28, 'ca. 14 Stunden', 16, 'Entwickelt ein Verfahren, das Zellen auf Mikroskopbildern findet und zählt.'),
      task('t9', 'bruecke', 'Schwingungen einer Fußgängerbrücke', 'Ingenieurwesen', 'pdf', 'certificate', '', 8, 42, 'ca. 12 Stunden', 9, 'Schätzt die Eigenfrequenz eines einfachen Brückenmodells und bewertet das Risiko.'),
      task('t10', 'bruecke', 'Rissbilder automatisch erkennen', 'Informatik', 'both', 'job', 'Interview für eine Werkstudentenstelle', 18, 33, 'ca. 16 Stunden', 14, 'Klassifiziert Fotos von Betonflächen nach Rissen und beschreibt die Grenzen.'),
      task('t11', 'quant', 'Nachfrage im Handel prognostizieren', 'Mathematik', 'github', 'prize', '400 €', 5, 55, 'ca. 15 Stunden', 19, 'Sagt den Wochenabsatz voraus und gebt an, wie sicher die Prognose ist.'),
      task('t12', 'quant', 'A/B-Test richtig auswerten', 'Mathematik', 'pdf', 'certificate', '', 22, 20, 'ca. 4 Stunden', 8, 'Wertet einen Beispieltest aus und begründet, ob der Unterschied belastbar ist.'),
      task('t13', 'puls', 'EKG-Signal entstören', 'Ingenieurwesen', 'github', 'certificate', '', 3, 48, 'ca. 10 Stunden', 11, 'Filtert Störungen aus einem Beispielsignal, ohne die Herzschläge zu verfälschen.'),
      task('t14', 'puls', 'Akkulaufzeit eines Sensors schätzen', 'Ingenieurwesen', 'pdf', 'prize', '100 €', 13, 26, 'ca. 5 Stunden', 4, 'Erstellt ein Energiebudget und schlagt zwei Wege vor, die Laufzeit zu verlängern.'),
      task('t15', 'havel', 'Messfehler in der Wasseranalyse', 'Naturwissenschaften', 'pdf', 'certificate', '', 25, 18, 'ca. 6 Stunden', 6, 'Bestimmt Fehlerquellen einer Messreihe und rechnet die Unsicherheit durch.'),
      task('t16', 'quant', 'Dashboard für Verkaufszahlen', 'Informatik', 'github', 'certificate', '', 2, 38, 'ca. 9 Stunden', 5, 'Baut eine kleine Oberfläche, die Verkaufsdaten verständlich darstellt.')
    ],
    submissions: [
      sub('s5', 't7', 'sofia', 'pdf', 'wachstum_rossi.pdf', 'Logistisches Modell mit Vergleich zweier Messreihen.', 2, 1, 'certificate'),
      sub('s6', 't8', 'noah', 'github', 'https://github.com/beispiel-noah/zellzaehler', 'Klassische Bildverarbeitung, kein Training nötig.', 6, 4),
      sub('s7', 't8', 'mei', 'github', 'https://github.com/beispiel-mei/zellen', 'Segmentierung mit Fehleranalyse im README.', 5),
      sub('s8', 't11', 'clara', 'github', 'https://github.com/beispiel-clara/nachfrage', 'Saisonales Modell mit Vorhersageintervallen.', 3, 2, 'prize'),
      sub('s9', 't9', 'david', 'pdf', 'schwingung_okafor.pdf', 'Handrechnung und Vergleich mit einer kleinen Simulation.', 5, 3),
      sub('s10', 't13', 'mei', 'github', 'https://github.com/beispiel-mei/ekg-filter', 'Bandpass und Notchfilter, mit Grafiken zum Vergleich.', 1),
      sub('s11', 't10', 'paul', 'github', 'https://github.com/beispiel-paul/risse', 'Einfaches Netz und eine ehrliche Liste der Fehlerfälle.', 9),
      sub('s12', 't14', 'emre', 'pdf', 'akku_kaya.pdf', 'Energiebudget mit Messwerten aus dem Datenblatt.', 4),
      sub('s13', 't12', 'clara', 'pdf', 'abtest_neumann.pdf', 'Signifikanz, Effektgröße und nötige Stichprobe.', 12, 10, 'certificate')
    ],
    follows: [
      ['sofia', 'havel'], ['havel', 'sofia'], ['noah', 'havel'], ['clara', 'quant'], ['quant', 'clara'], ['david', 'bruecke'], ['bruecke', 'david'],
      ['mei', 'puls'], ['puls', 'mei'], ['emre', 'puls'], ['paul', 'bruecke'], ['mei', 'havel']
    ].map(([from, to]) => ({ from, to })),
    chats: [
      chat('sofia', 'havel', 'open', [['system', 'Havelbio Labs gefällt die Lösung zu „Bakterienwachstum modellieren“. Der Chat ist offen.', 1], ['havel', 'Hallo Sofia, hättest du im Frühjahr Zeit für ein Praktikum?', 0.9], ['sofia', 'Ja, ab April passt es gut.', 0.7]]),
      chat('noah', 'havel', 'open', [['system', 'Havelbio Labs gefällt die Lösung zu „Zellen auf Bildern zählen“. Der Chat ist offen.', 4], ['havel', 'Wie gut klappt dein Verfahren bei überlappenden Zellen?', 3.8], ['noah', 'Bei starker Überlappung zählt es noch zu wenig. Ich habe Beispiele im README.', 3.5]]),
      chat('clara', 'quant', 'open', [['system', 'Quantwerk Analytics gefällt die Lösung zu „Nachfrage im Handel prognostizieren“. Der Chat ist offen.', 2], ['quant', 'Glückwunsch, Clara. Wie hast du die Feiertage berücksichtigt?', 1.8], ['clara', 'Als eigene Merkmale, das hat den Fehler deutlich gesenkt.', 1.5]]),
      chat('david', 'bruecke', 'open', [['system', 'Brückenwerk Ingenieure gefällt die Lösung zu „Schwingungen einer Fußgängerbrücke“. Der Chat ist offen.', 3], ['bruecke', 'Schöne Herleitung. Magst du uns zeigen, welche Dämpfung du angenommen hast?', 2.6]]),
      chat('emre', 'puls', 'pending', [['emre', 'Gibt es ein bestimmtes Datenblatt, das wir verwenden sollen?', 3]]),
      chat('mei', 'nina', 'open', [['nina', 'Hallo Mei, deine Signalverarbeitung passt zu einer offenen Stelle. Interesse?', 1.2], ['mei', 'Gern, worum geht es genau?', 1.0]])
    ]
  };
}

// Übernimmt nur, was noch fehlt. Eigene Eingaben bleiben unverändert.
function addMoreSeedData(d) {
  const more = createMoreSeedData();
  more.users.forEach(u => { d.users[u.id] ||= u; });
  ['tasks', 'submissions', 'chats'].forEach(key => more[key].forEach(item => { if (!d[key].some(x => x.id === item.id)) d[key].push(item); }));
  more.follows.forEach(f => { if (!d.follows.some(x => x.from === f.from && x.to === f.to)) d.follows.push(f); });
  d.sampleData = 2;
  return d;
}

// Demo für die Vorstellung. „Porsche“ ist ein echtes Unternehmen: Profil und Aufgabe sind erfunden
// und nicht von der Porsche AG erstellt oder freigegeben. Vor einer Veröffentlichung klären oder ersetzen.
function addDemoData(d) {
  const DAY = 86400000, now = Date.now();
  d.users.porsche ||= { id: 'porsche', role: 'company', name: 'Porsche (Beispiel)', sub: 'Automobilindustrie · Beispielprofil',
    about: 'Fiktives Demoprofil für diesen Prototyp. Nicht von der Porsche AG erstellt oder freigegeben, alle Inhalte sind erfunden.', tags: 'Automatisierung, Produktion, Robotik' };
  d.users.tilian ||= { id: 'tilian', role: 'student', name: 'Tilian', sub: 'Maschinenbau · 4. Semester · TU Berlin',
    about: 'Interessiert sich für Automatisierung.', tags: 'Automatisierung', interests: ['Ingenieurwesen'] };
  if (!d.tasks.some(t => t.id === 't-porsche')) d.tasks.push({ id: 't-porsche', companyId: 'porsche', title: 'Montagestation automatisieren',
    field: 'Ingenieurwesen', format: 'pdf', reward: 'certificate', rewardText: '', createdAt: now - .2 * DAY,
    deadline: new Date(now + 42 * DAY).toISOString().slice(0, 10), effort: 'ca. 10 Stunden', baseVotes: 10,
    desc: 'Beispielaufgabe (erfunden): Entwerft ein Konzept, wie eine manuelle Station zum Verschrauben eines Bauteils teilautomatisiert werden kann. Beschreibt Ablauf, Sensorik, Sicherheit für Mitarbeitende und eine grobe Abschätzung der Taktzeit.' });
  d.sampleData = 3;
  return d;
}

// Demo-Verlauf: Tilians Lösung bekommt ein Zertifikat, danach folgt ein Vorschlag für ein Zoom-Meeting.
function addDemoChat(d) {
  const HOUR = 3600000, now = Date.now(), ago = h => now - h * HOUR;
  // Erscheint auf dem Zertifikat.
  d.users.porsche.demo = 'Demo-Zertifikat, nicht von der Porsche AG ausgestellt';
  if (!d.submissions.some(s => s.taskId === 't-porsche' && s.studentId === 'tilian')) d.submissions.push({ id: 's-tilian', taskId: 't-porsche', studentId: 'tilian', type: 'pdf',
    ref: 'montagestation_tilian.pdf', note: 'Konzept mit kollaborativem Roboter, Kraftüberwachung und Abschätzung der Taktzeit.', at: ago(4), likedAt: ago(2), awards: [{ type: 'certificate', at: ago(1.5) }] });
  // Nächster Donnerstag, der mindestens drei Tage entfernt ist.
  const meet = new Date(now + 3 * 24 * HOUR);
  while (meet.getDay() !== 4) meet.setDate(meet.getDate() + 1);
  const when = meet.toLocaleDateString('de-DE', { day: 'numeric', month: 'long' });
  let chat = d.chats.find(c => c.id === 'tilian|porsche');
  if (!chat) d.chats.push(chat = { id: 'tilian|porsche', studentId: 'tilian', companyId: 'porsche', status: 'open', messages: [], read: {} });
  chat.status = 'open';
  chat.messages.push(
    { by: 'system', text: 'Demo-Chat: Porsche (Beispiel) hat dir für „Montagestation automatisieren“ ein Zertifikat vergeben. Du findest es in deinem Profil.', at: ago(1.5) },
    { by: 'porsche', text: 'Hallo Tilian, herzlichen Glückwunsch! Dein Konzept hat uns überzeugt, deshalb bekommst du das Zertifikat.', at: ago(1.4) },
    { by: 'porsche', text: `Hättest du Lust auf ein Zoom-Meeting, um deine Lösung zu besprechen? Unser Vorschlag: Donnerstag, ${when}, um 15 Uhr. Den Link schicken wir nach deiner Zusage.`, at: ago(1.3) }
  );
  chat.read.porsche = chat.messages.length;
  chat.read.tilian ||= 0;
  d.sampleData = 4;
  return d;
}

// Tilian und Porsche (Beispiel) haben ein Match, es wird in den Nachrichten hervorgehoben.
function addDemoMatch(d) {
  const chat = d.chats.find(c => c.id === 'tilian|porsche');
  if (chat) chat.match = true;
  d.sampleData = 5;
  return d;
}

// Die Porsche-Aufgabe steht bei Tilian ganz oben im Feed.
function addDemoPin(d) {
  if (d.users.tilian) d.users.tilian.pinned = 't-porsche';
  d.sampleData = 6;
  return d;
}

// Tilians Netzwerk. Gefolgt wird nur zwischen Studierenden und Unternehmen.
function addDemoFollows(d) {
  const add = (from, to) => { if (d.users[from] && d.users[to] && !d.follows.some(f => f.from === from && f.to === to)) d.follows.push({ from, to }); };
  ['porsche', 'kern', 'nord', 'data'].forEach(c => add('tilian', c));
  ['porsche', 'kern', 'bruecke', 'puls'].forEach(c => add(c, 'tilian'));
  d.sampleData = 7;
  return d;
}
