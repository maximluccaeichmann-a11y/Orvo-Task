// Oberfläche: rendert aus dem Zustand und leitet Klicks an den Store weiter.
(() => {
  const root = document.getElementById('app');
  const session = {
    get() { try { return JSON.parse(sessionStorage.getItem('orvo-session')); } catch (e) { return null; } },
    set() { try { sessionStorage.setItem('orvo-session', JSON.stringify({ me: ui.me, view: ui.view })); } catch (e) { /* egal */ } }
  };
  const ui = { me: null, view: { name: 'feed' }, sort: 'foryou', field: '', query: '', forms: {}, file: null, media: [], reelPos: {}, showFilters: false, people: { query: '', role: '' }, scout: { query: '', field: '', type: '', rating: '', saved: false, sort: 'level' }, shareOpen: null, toast: '' };
  Object.assign(ui, session.get() || {});
  let toastTimer;
  // Adresse, unter der die App öffentlich erreichbar ist. Vor dem echten Teilen hier eintragen.
  const SHARE_BASE = 'https://orvo-task.example/';
  // Wer über einen geteilten Link kommt, landet nach der Anmeldung bei dieser Aufgabe.
  const linked = location.hash.match(/^#aufgabe=([\w-]+)$/)?.[1];
  if (linked && Store.task(linked)) { if (ui.me && Store.user(ui.me)) ui.view = { name: 'task', id: linked }; else ui.pendingTask = linked; }

  // Alle Nutzereingaben laufen durch esc(), bevor sie ins HTML gelangen.
  const esc = v => String(v ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const date = v => new Date(v).toLocaleDateString('de-DE', { day: '2-digit', month: '2-digit', year: 'numeric' });
  const me = () => Store.user(ui.me);
  const isStudent = () => me().role === 'student';
  const isRecruiter = () => me().role === 'recruiter';
  const ROLES = { student: 'Studierende', company: 'Unternehmen', recruiter: 'Recruiter' };
  const initials = name => name.split(/\s+/).filter(w => /^[\p{L}\p{N}]/u.test(w)).map(w => w[0]).slice(0, 2).join('').toUpperCase();
  const rewardLabel = t => REWARDS[t.reward] + (t.rewardText ? ': ' + t.rewardText : '');
  const btn = (label, action, arg = '', cls = '', extra = '') => `<button type="button" class="${cls}" data-action="${action}" data-arg="${esc(arg)}" ${extra}>${label}</button>`;
  const val = (key, fallback = '') => ui.forms[key] ?? fallback;
  const input = (label, key, attrs = '', fallback = '') => `<label>${label}<input data-bind="${key}" value="${esc(val(key, fallback))}" ${attrs}></label>`;
  const area = (label, key, attrs = '', fallback = '') => `<label>${label}<textarea data-bind="${key}" rows="4" ${attrs}>${esc(val(key, fallback))}</textarea></label>`;
  const select = (label, key, options, fallback) => `<label>${label}<select data-bind="${key}">${Object.entries(options).map(([v, l]) => `<option value="${esc(v)}" ${val(key, fallback) === v ? 'selected' : ''}>${esc(l)}</option>`).join('')}</select></label>`;
  const thumb = '<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round" aria-hidden="true"><path d="M7 10v11H3V10h4zm0 0 4-7c2 0 3 1 3 3l-1 3h6c1.500 0 2.300 1 2 2.500l-1.600 7c-.3 1.500-1.400 2.500-3 2.500H7"/></svg>';

  // ---------- Anmeldung ----------
  function loginView() {
    const column = (role, title) => `<section class="card"><h2>${title}</h2>${role === 'student' ? btn('Neu hier? In 4 Schritten starten', 'onboardStart', '', 'primary') : btn('Neues Profil anlegen', 'register', role, 'primary')}<div class="picks">${Object.values(Store.db.users).filter(u => u.role === role).map(u => btn(esc(u.name), 'login', u.id)).join('')}</div></section>`;
    const reg = ui.view.name === 'register' ? profileForm(ui.view.role, null) : '';
    return `<main class="wrap stack"><div class="stack tight"><span class="logo">Orvo Task</span><h1>Echte Aufgaben für MINT-Studierende</h1><p class="mut">Prototyp mit Beispieldaten. Wähle ein Profil; es gibt noch keine Passwörter.</p></div>${ui.pendingTask && Store.task(ui.pendingTask) ? `<p class="card">Für dich geteilt: <strong>${esc(Store.task(ui.pendingTask).title)}</strong>. Wähle ein Profil oder starte neu, dann öffnet sich die Aufgabe.</p>` : ''}${reg || `<div class="grid">${column('student', 'Ich studiere')}${column('company', 'Wir sind ein Unternehmen')}${column('recruiter', 'Ich bin Recruiter')}</div>`}</main>`;
  }
  function profileForm(role, u) {
    const s = role === 'student', r = role === 'recruiter';
    return `<form class="card" data-form="profile" data-role="${role}"><h2>${u ? 'Profil bearbeiten' : s ? 'Neues Studierendenprofil' : r ? 'Neues Recruiterprofil' : 'Neues Unternehmensprofil'}</h2>
      ${input(s || r ? 'Name' : 'Unternehmensname', 'p.name', 'maxlength="60"', u?.name)}
      ${input(s ? 'Studienfach · Semester · Hochschule' : r ? 'Agentur · Ort' : 'Branche · Ort · Größe', 'p.sub', 'maxlength="120"', u?.sub)}
      ${area('Über ' + (s || r ? 'mich' : 'uns'), 'p.about', 'maxlength="600"', u?.about)}
      ${input('Schlagworte, durch Komma getrennt', 'p.tags', 'maxlength="150"', u?.tags)}
      ${u && s ? photoField(u) : ''}
      <div class="row"><button class="primary">Speichern</button>${btn('Abbrechen', 'cancelProfile')}</div></form>`;
  }

  // ---------- Farben und Beispielbilder ----------
  // Beispielbilder sind eigene Illustrationen in assets/. Hochgeladene Medien haben Vorrang.
  const FIELD_STYLE = { Informatik: ['f-info', 't3'], Mathematik: ['f-math', 't4'], Ingenieurwesen: ['f-eng', 't2'], Naturwissenschaften: ['f-nat', 't6'] };
  const SAMPLES = Array.from({ length: 16 }, (_, i) => 't' + (i + 1)).concat('t-porsche');
  const PEOPLE_ART = { nord: 't1', kern: 't2', data: 't3', lena: 't5', jonas: 't6', amira: 't4', havel: 't7', bruecke: 't9', quant: 't11', puls: 't13', noah: 't16', sofia: 't15', emre: 't14', clara: 't12', david: 't10', mei: 't8', porsche: 't-porsche', tilian: 't2' };
  const fieldClass = field => FIELD_STYLE[field]?.[0] || 'f-info';
  const artFor = t => `assets/${SAMPLES.includes(t.id) ? t.id : FIELD_STYLE[t.field]?.[1] || 't3'}.svg`;
  const sample = (src, cls = 'media art') => `<img class="${cls}" src="${src}" alt="">`;
  const hue = id => 'c' + ([...id].reduce((n, ch) => n + ch.charCodeAt(0), 0) % 5);
  const avatar = u => u.photo?.startsWith('data:image/jpeg;base64,') ? `<img class="avatar" src="${esc(u.photo)}" alt="">` : `<div class="avatar ${hue(u.id)}" aria-hidden="true">${esc(initials(u.name))}</div>`;
  const banner = u => PEOPLE_ART[u.id] ? sample(`assets/${PEOPLE_ART[u.id]}.svg`, 'banner') : `<div class="banner ${hue(u.id)}" aria-hidden="true"></div>`;

  // ---------- Level ----------
  const levelTag = id => { const l = Store.level(id); return l ? `<span class="tag level" title="${l.points} XP">Level ${l.level}</span>` : ''; };
  function levelBox(id) {
    const l = Store.level(id);
    return `<section class="card"><div class="row between"><h2>Level ${l.level}</h2><span class="mut">${l.points} XP</span></div>
      <progress max="${l.perLevel}" value="${l.progress}" aria-label="Fortschritt zum nächsten Level"></progress>
      <span class="mut">Noch ${l.perLevel - l.progress} XP bis Level ${l.level + 1}</span>
      ${l.parts.map(([label, count, value]) => `<div class="row between"><span>${label}</span><span class="mut">${count} × ${value} = ${count * value}</span></div>`).join('')}</section>`;
  }

  // ---------- Profilbild ----------
  const photoHint = u => u?.photo
    ? `<p class="hint done" role="status">&#10003; Profilbild ist da: Du wirst öfter oben angezeigt und hast +${Store.POINTS.photo} XP erhalten.</p>`
    : `<p class="hint">&#128247; Mit Profilbild wirst du öfter angezeigt, und deine XP steigen (+${Store.POINTS.photo} XP).</p>`;
  const photoField = u => `<div class="row person">${avatar(u)}<label class="grow">${u.photo ? 'Anderes Bild wählen' : 'Profilbild hochladen'}<input type="file" accept="image/jpeg,image/png,image/webp" data-photo></label>${u.photo ? btn('Bild entfernen', 'removePhoto') : ''}</div>`;
  // Quadratisch zuschneiden und verkleinern, damit das Bild in den Browserspeicher passt.
  async function squarePhoto(file) {
    if (!/^image\/(jpeg|png|webp)$/.test(file.type) || file.size > 10 * 1024 * 1024) throw new Error('Bitte ein Foto (JPG, PNG oder WebP) bis 10 MB wählen.');
    const img = await createImageBitmap(file).catch(() => { throw new Error('Dieses Bild kann nicht gelesen werden.'); });
    const side = Math.min(img.width, img.height), canvas = Object.assign(document.createElement('canvas'), { width: 320, height: 320 });
    canvas.getContext('2d').drawImage(img, (img.width - side) / 2, (img.height - side) / 2, side, side, 0, 0, 320, 320);
    return canvas.toDataURL('image/jpeg', .82);
  }

  // ---------- Kennenlernen ----------
  const STEPS = 4;
  const SEMESTERS = ['1.–2. Semester', '3.–4. Semester', '5.–6. Semester', 'ab 7. Semester', 'Master'];
  const SKILLS = ['Python', 'Java', 'C++', 'SQL', 'Machine Learning', 'Web', 'Statistik', 'CAD', 'Elektronik', 'Laborarbeit'];
  const GOALS = ['Werkstudentenjob', 'Praktikum', 'Abschlussarbeit', 'Preisgelder', 'Zertifikate', 'Dazulernen'];
  const onboardStep = () => ui.me ? Math.min(STEPS, Math.max(1, ui.view.step || 1)) : 1;
  function onboardView() {
    const u = ui.me ? me() : null, step = onboardStep(), left = STEPS - step;
    const chips = (key, options) => `<div class="row">${options.map(v => { const on = u[key]?.includes(v); return btn(esc(v), 'choose', key + ':' + v, 'chip' + (on ? ' on' : ''), `aria-pressed="${Boolean(on)}"`); }).join('')}</div>`;
    const first = u ? u.name.split(' ')[0] : '';
    const title = ['Hallo! Wer bist du?', `Schön, ${esc(first)}! Was interessiert dich?`, 'Was suchst du gerade?', 'Zum Schluss: Zeig dich'][step - 1];
    let body;
    if (step === 1) body = `${input('Dein Name', 'o.name', 'maxlength="60" autocomplete="name"', u?.name)}
      ${input('Studienfach', 'o.subject', 'maxlength="60" placeholder="z. B. Informatik"', u?.study?.subject)}
      ${select('Semester', 'o.semester', Object.fromEntries(SEMESTERS.map(s => [s, s])), u?.study?.semester || SEMESTERS[0])}
      ${input('Hochschule (freiwillig)', 'o.school', 'maxlength="60"', u?.study?.school)}`;
    else if (step === 2) body = `<p class="mut">Passende Aufgaben rücken in deinem Feed nach oben.</p>${chips('interests', FIELDS)}<h2>Was kannst du schon?</h2>${chips('skills', SKILLS)}`;
    else if (step === 3) body = `<p class="mut">Mehrere sind möglich. Das steht dann in deinem Profil.</p>${chips('goals', GOALS)}`;
    else body = `${photoField(u)}<label class="check"><input type="checkbox" data-visible ${u.visible ? 'checked' : ''}> Recruiter dürfen mein Profil und meine Abgaben sehen</label>`;
    const next = step < STEPS ? 'Weiter' : u?.photo ? 'Fertig, zum Feed' : 'Ohne Bild fertig';
    return `<main class="wrap stack onboard"><div class="stack tight"><div class="row between"><span class="logo">Orvo Task</span>${u ? `<span class="tag level" role="status">${Store.level(u.id).points} XP gesammelt</span>` : ''}</div>
      <progress max="${STEPS}" value="${step - .5}" aria-label="Fortschritt: Schritt ${step} von ${STEPS}"></progress>
      <span class="mut">Schritt ${step} von ${STEPS} · ${left ? `danach noch ${left} ${left === 1 ? 'Schritt' : 'Schritte'}` : 'letzter Schritt'}</span></div>
      <form class="card" data-form="onboard"><h1>${title}</h1>${photoHint(u)}${body}
        <button class="${step === STEPS && !u.photo ? '' : 'primary'} wide">${next}</button>
        <div class="row between">${step === 1 ? btn('Abbrechen', u ? 'finishOnboard' : 'logout', '', 'link') : btn('Zurück', 'onboardBack', '', 'link')}${step > 1 && step < STEPS ? btn('Überspringen', 'onboardSkip', '', 'link') : ''}</div></form></main>`;
  }
  function finishOnboard() {
    const target = ui.pendingTask; ui.pendingTask = null; ui.forms = {}; restartFeed();
    if (target && Store.task(target)) go('task', { id: target }); else go('feed');
  }

  // ---------- Teilen ----------
  const shareData = t => ({ url: SHARE_BASE + '#aufgabe=' + t.id, title: 'Orvo Task', text: `Spannende Aufgabe auf Orvo Task: „${t.title}“ von ${Store.user(t.companyId).name} (${rewardLabel(t)})` });
  function shareSheet() {
    const t = ui.me && Store.task(ui.shareOpen); if (!t) return '';
    const d = shareData(t), e = encodeURIComponent, both = e(d.text + ' ' + d.url);
    const targets = [['WhatsApp', `https://wa.me/?text=${both}`], ['Telegram', `https://t.me/share/url?url=${e(d.url)}&text=${e(d.text)}`],
      ['E-Mail', `mailto:?subject=${e(t.title)}&body=${both}`], ['SMS', `sms:?&body=${both}`], ['LinkedIn', `https://www.linkedin.com/sharing/share-offsite/?url=${e(d.url)}`]];
    const others = Object.values(Store.db.users).filter(u => u.role === 'student' && u.id !== ui.me);
    return `<div class="backdrop" data-action="shareClose"></div><div class="sheet card" role="dialog" aria-modal="true" aria-label="Aufgabe teilen">
      <div class="row between"><h2>Aufgabe teilen</h2>${btn('Schließen', 'shareClose')}</div><p class="mut">${esc(t.title)}</p>
      <div class="targets">${targets.map(([name, href]) => `<a class="target t-${name.toLowerCase().replace(/\W/g, '')}" href="${esc(href)}" target="_blank" rel="noopener noreferrer">${name}</a>`).join('')}${navigator.share ? btn('Weitere Apps', 'shareNative', t.id, 'target') : ''}</div>
      <div class="row link-row"><input class="grow" readonly value="${esc(d.url)}" aria-label="Link zur Aufgabe" data-link>${btn('Link kopieren', 'shareCopy', t.id, 'primary')}</div>
      ${isStudent() && others.length ? `<h3>In Orvo Task weiterleiten</h3><div class="row">${others.map(u => btn(esc(u.name), 'share', t.id + ',' + u.id)).join('')}</div>` : ''}</div>`;
  }

  // ---------- Fotos und Videos ----------
  const urls = new Map(); // Datei-ID -> Blob-URL, null = nicht vorhanden, undefined = wird geladen
  function mediaTag(m) {
    if (!urls.has(m.id)) {
      urls.set(m.id, undefined);
      Files.get(m.id).then(blob => { urls.set(m.id, blob ? URL.createObjectURL(blob) : null); render(); });
    }
    const url = urls.get(m.id);
    if (!url) return `<div class="media missing">${url === null ? 'Datei in diesem Browser nicht vorhanden' : 'Wird geladen …'}</div>`;
    return m.kind === 'video'
      ? `<video class="media" data-media="${esc(m.id)}" src="${url}" controls preload="metadata" aria-label="Video: ${esc(m.name)}"></video>`
      : `<img class="media" src="${url}" alt="${esc(m.name)}">`;
  }
  const mediaPicker = (label, attr) => `<label>${label}<input type="file" multiple accept="${Store.MEDIA.types.join(',')}" ${attr}></label>
    <p class="mut">Bis zu ${Store.MEDIA.max} Dateien. Fotos bis ${Store.MEDIA.imageMb} MB, Videos (MP4, WebM) bis ${Store.MEDIA.videoMb} MB.</p>`;
  async function storeMedia(files) {
    const items = [];
    for (const file of files) {
      const id = 'm' + Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
      await Files.put(id, file);
      items.push({ id, name: file.name, kind: file.type.startsWith('video/') ? 'video' : 'image' });
    }
    return items;
  }

  // ---------- Feeds: eine große Karte pro Bildschirm, senkrecht scrollen ----------
  function reel(name, label, items, empty) {
    const slides = items.map(([id, html], i) => `<div class="slide" data-id="${esc(id)}">${html.replace('<!--pos-->', `<span class="mut pos">${i + 1} von ${items.length}</span>`)}</div>`).join('');
    return `<div class="stage"><div class="reel" data-reel="${name}" tabindex="0" role="region" aria-label="${label}">${slides || `<div class="slide"><div class="card"><p>${empty}</p></div></div>`}</div>
      ${items.length > 1 ? `<div class="arrows">${btn('&#8593;', 'step', '-1', '', 'aria-label="Vorheriger Eintrag"')}${btn('&#8595;', 'step', '1', '', 'aria-label="Nächster Eintrag"')}</div>` : ''}</div>`;
  }

  // ---------- Feed ----------
  function taskCard(t, popular) {
    const co = Store.user(t.companyId), voted = (Store.db.votes[t.id] || []).includes(ui.me);
    const from = Store.db.shares.filter(s => s.to === ui.me && s.taskId === t.id).map(s => Store.user(s.from).name);
    return `<article class="card task ${fieldClass(t.field)} ${popular ? 'hot' : ''}">
      <div class="row"><!--pos-->${popular ? '<span class="tag blue">Beliebt</span>' : ''}${Date.now() - t.createdAt < 3 * 86400000 ? '<span class="tag blue">Neu</span>' : ''}${from.length ? `<span class="tag">Weitergeleitet von ${esc(from.join(', '))}</span>` : ''}</div>
      <div class="row between"><div class="row">${btn(esc(co.name), 'profile', co.id, 'link')}${levelTag(co.id)}</div><span class="tag field">${esc(t.field)}</span></div>
      <div class="cover">${t.media?.length ? mediaTag(t.media[0]) : sample(artFor(t))}${t.media?.length > 1 ? `<span class="mut">+ ${t.media.length - 1} weitere in der Aufgabe</span>` : ''}</div>
      <h2>${esc(t.title)}</h2><p class="grow">${esc(t.desc)}</p>
      <div class="row"><span class="tag reward">${esc(rewardLabel(t))}</span><span class="tag">${FORMATS[t.format]}</span><span class="tag">${Store.isExpired(t) ? 'Frist abgelaufen' : 'bis ' + date(t.deadline)}</span></div>
      <div class="row">${btn('Ansehen', 'task', t.id, 'primary')}
      ${isStudent() ? btn(`${thumb} ${Store.votes(t)}`, 'vote', t.id, voted ? 'on' : '', `aria-pressed="${voted}" aria-label="Daumen hoch, ${Store.votes(t)}"`)  : `<span class="row mut">${thumb} ${Store.votes(t)}</span>`}${btn('Teilen', 'shareOpen', t.id)}</div>
    </article>`;
  }
  function feedView() {
    const sort = ui.sort, list = Store.feed({ viewerId: ui.me, sort, field: ui.field, query: ui.query }), popular = isStudent() ? Store.popularIds() : [];
    return `<h1 class="sr">Aufgaben</h1>
      <div class="row bar">${btn(isStudent() ? 'Für dich' : 'Beliebt', 'sort', 'foryou', sort === 'foryou' ? 'on' : '')}${btn('Neu', 'sort', 'new', sort === 'new' ? 'on' : '')}<span class="grow"></span>${['', ...FIELDS].map(f => btn(f || 'Alle Fächer', 'field', f, ui.field === f ? 'on' : '')).join('')}</div>
      <input type="search" data-search="feed" aria-label="Aufgaben durchsuchen" placeholder="Aufgaben oder Unternehmen suchen" value="${esc(ui.query)}">
      ${reel('feed', 'Aufgaben-Feed', list.map(t => [t.id, taskCard(t, popular.includes(t.id))]), 'Keine passende Aufgabe gefunden.')}`;
  }

  // ---------- Aufgabe ----------
  function questionBox(companyId) {
    const c = Store.findChat(ui.me, companyId);
    if (c?.status === 'open') return btn('Zum Chat', 'chat', c.id);
    if (c?.status === 'pending') return '<p class="mut">Deine Anfrage wartet auf die Annahme durch das Unternehmen.</p>';
    return `<form class="stack tight" data-form="question" data-id="${esc(companyId)}">${c?.status === 'declined' ? '<p class="mut">Deine letzte Anfrage wurde abgelehnt. Du kannst erneut fragen.</p>' : ''}${area('Frage an das Unternehmen', 'q.' + companyId, 'maxlength="800"')}<button>Anfrage senden</button></form>`;
  }
  function taskView() {
    const t = Store.task(ui.view.id); if (!t) return feedView();
    const co = Store.user(t.companyId), mine = Store.db.submissions.find(s => s.taskId === t.id && s.studentId === ui.me);
    const type = t.format === 'both' ? val('s.type', 'github') : t.format;
    let side;
    if (isStudent()) {
      side = (mine ? `<section class="card"><h2>Deine Abgabe</h2>${fileLink(mine)}<div class="row">${statusTags(mine)}</div></section>`
        : Store.isExpired(t) ? '<section class="card"><h2>Frist abgelaufen</h2></section>'
        : `<form class="card" data-form="submit" data-id="${t.id}"><h2>Lösung einreichen</h2>
          ${t.format === 'both' ? select('Format', 's.type', { github: 'GitHub-Repo', pdf: 'PDF' }, 'github') : ''}
          ${type === 'github' ? input('Link zum GitHub-Repo', 's.ref', 'placeholder="https://github.com/name/projekt"') : `<label>PDF auswählen (max. 5 MB)<input type="file" accept="application/pdf,.pdf" data-file></label>${ui.file ? `<p class="mut">Ausgewählt: ${esc(ui.file.name)}</p>` : ''}`}
          ${area('Kurze Erläuterung', 's.note', 'maxlength="800"')}<button class="primary">Lösung senden</button></form>`)
        + `<section class="card"><h2>Frage zur Aufgabe?</h2>${questionBox(co.id)}</section>`;
    } else if (t.companyId === ui.me) {
      side = `<section class="card"><h2>Eure Aufgabe</h2><p>${Store.db.submissions.filter(s => s.taskId === t.id).length} Lösung(en) eingegangen.</p>${btn('Lösungen ansehen', 'nav', 'subs', 'primary')}${mediaPicker('Fotos oder Videos hinzufügen', `data-task-media="${t.id}"`)}</section>`;
    } else if (isRecruiter()) side = `<section class="card"><h2>Talente finden</h2><p class="mut">Abgaben freigeschalteter Studierender findet ihr in der Talentsuche.</p>${btn('Zur Talentsuche', 'nav', 'scout', 'primary')}</section>`;
    else side = '<section class="card"><h2>Aufgabe eines anderen Unternehmens</h2><p class="mut">Lösungen sieht nur das ausschreibende Unternehmen.</p></section>';
    return `<div class="row">${btn('Zurück zum Feed', 'nav', 'feed')}</div><div class="cols"><article class="card main task ${fieldClass(t.field)}">${t.media?.length ? '' : sample(artFor(t), 'banner')}<div class="row">${btn(esc(co.name), 'profile', co.id, 'link')}${levelTag(co.id)}</div><h1>${esc(t.title)}</h1><p>${esc(t.desc)}</p>
      ${t.media?.length ? `<div class="gallery">${t.media.map(m => `<figure>${mediaTag(m)}<figcaption class="row between mut"><span>${esc(m.name)}</span>${t.companyId === ui.me ? btn('Entfernen', 'removeMedia', t.id + ',' + m.id) : ''}</figcaption></figure>`).join('')}</div>` : ''}
      <div class="row"><span class="tag reward">${esc(rewardLabel(t))}</span><span class="tag field">${esc(t.field)}</span><span class="tag">${FORMATS[t.format]}</span><span class="tag">bis ${date(t.deadline)}</span>${t.effort ? `<span class="tag">Aufwand: ${esc(t.effort)}</span>` : ''}</div>
      <div class="row">${isStudent() ? btn(`${thumb} ${Store.votes(t)}`, 'vote', t.id, (Store.db.votes[t.id] || []).includes(ui.me) ? 'on' : '', 'aria-label="Daumen hoch"') : `<span class="row mut">${thumb} ${Store.votes(t)}</span>`}${btn('Teilen', 'shareOpen', t.id)}</div></article><div class="side stack">${side}</div></div>`;
  }

  // ---------- Abgaben ----------
  const statusTags = s => (s.likedAt ? '<span class="tag blue">Geliked</span>' : '<span class="tag">Noch nicht bewertet</span>') + s.awards.map(a => `<span class="tag reward">${REWARDS[a.type]} erhalten</span>`).join('');
  const fileLink = s => s.type === 'github'
    ? (s.ref.startsWith('https://github.com/') ? `<a href="${esc(s.ref)}" target="_blank" rel="noopener noreferrer">${esc(s.ref)}</a>` : esc(s.ref))
    : `<div class="row"><span>${esc(s.ref)}</span>${s.fileId ? btn('PDF herunterladen', 'download', s.id) : '<span class="mut">(Beispiel ohne Datei)</span>'}</div>`;
  function subsView() {
    const list = Store.db.submissions.filter(s => isStudent() ? s.studentId === ui.me : Store.task(s.taskId).companyId === ui.me).sort((a, b) => b.at - a.at);
    return `<div class="stack tight"><h1>${isStudent() ? 'Meine Abgaben' : 'Eingegangene Lösungen'}</h1><p class="mut">${isStudent() ? 'Bei einem Like öffnet sich ein Chat mit dem Unternehmen.' : 'Ein Like öffnet den Chat. Belohnungen vergebt ihr getrennt davon.'}</p></div>
    ${list.map(s => {
      const t = Store.task(s.taskId), other = Store.user(isStudent() ? t.companyId : s.studentId), chat = Store.findChat(s.studentId, t.companyId);
      const has = type => s.awards.some(a => a.type === type);
      const actions = isStudent() ? '' : `${s.likedAt ? '<span class="tag blue">Geliked</span>' : btn(thumb + ' Liken', 'like', s.id, 'primary')}
        ${has('certificate') ? '<span class="tag reward">Zertifikat vergeben</span>' : btn('Zertifikat vergeben', 'award', s.id + ',certificate')}
        ${t.reward === 'certificate' ? '' : has(t.reward) ? `<span class="tag reward">${REWARDS[t.reward]} vergeben</span>` : btn(REWARDS[t.reward] + ' vergeben', 'award', s.id + ',' + t.reward)}`;
      return `<article class="card"><div class="row between"><h2>${esc(t.title)}</h2><span class="mut">${date(s.at)}</span></div>
        <div class="row"><span class="mut">${isStudent() ? 'An' : 'Von'}</span>${btn(esc(other.name), 'profile', other.id, 'link')}</div>${fileLink(s)}<p>${esc(s.note)}</p>
        <div class="row">${isStudent() ? statusTags(s) : actions}${chat?.status === 'open' ? btn('Zum Chat', 'chat', chat.id) : ''}${btn('Zur Aufgabe', 'task', t.id)}</div></article>`;
    }).join('') || '<div class="card"><p>Noch keine Abgaben.</p></div>'}`;
  }

  // ---------- Talentsuche ----------
  const scoutSub = s => { const t = Store.task(s.taskId); return `<div class="stack tight entry">
    <div class="row between">${btn(esc(t.title), 'task', t.id, 'link')}<span class="mut">${esc(Store.user(t.companyId).name)} · ${date(s.at)}</span></div>
    ${fileLink(s)}${s.note ? `<p class="mut">${esc(s.note)}</p>` : ''}<div class="row"><span class="tag">${esc(t.field)}</span>${statusTags(s)}</div></div>`; };
  const saveButton = id => { const on = Store.isShortlisted(ui.me, id); return btn(on ? 'Gemerkt' : 'Merken', 'shortlist', id, on ? 'on' : '', `aria-pressed="${on}"`); };
  function scoutView() {
    const f = ui.scout, list = Store.scout(ui.me, f);
    const group = (label, key, options) => `<div class="row"><span class="mut label">${label}</span>${options.map(([v, l]) => btn(l, 'scoutSet', key + ':' + v, f[key] === v ? 'on' : '', `aria-pressed="${f[key] === v}"`)).join('')}</div>`;
    const active = [f.field, f.type, f.rating, f.saved].filter(Boolean).length;
    return `<h1 class="sr">Talentsuche</h1>
      <div class="row search"><input type="search" data-search="scout" aria-label="Talente durchsuchen" placeholder="Name, Studienfach, Semester, Skill oder Aufgabe" value="${esc(f.query)}">${btn('Filter' + (active ? ` (${active})` : ''), 'filters', '', ui.showFilters ? 'on' : '', `aria-expanded="${ui.showFilters}"`)}</div>
      ${ui.showFilters ? `<section class="card filters">${group('Fach', 'field', [['', 'Alle'], ...FIELDS.map(x => [x, x])])}${group('Format', 'type', [['', 'Alle'], ['github', 'GitHub'], ['pdf', 'PDF']])}
      ${group('Bewertung', 'rating', [['', 'Alle'], ['liked', 'Geliked'], ['awarded', 'Ausgezeichnet']])}${group('Sortierung', 'sort', [['level', 'Level'], ['awards', 'Auszeichnungen'], ['new', 'Neueste Abgabe']])}
      <div class="row">${btn(f.saved ? 'Nur Merkliste: an' : 'Nur Merkliste: aus', 'scoutSaved', '', f.saved ? 'on' : '')}${btn('Filter zurücksetzen', 'scoutReset')}</div></section>` : ''}
      <p class="mut" role="status"><strong>${list.length}</strong> Treffer · nur freigeschaltete Studierende</p>
      ${reel('scout', 'Talent-Feed', list.map(r => [r.student.id, `<article class="card talent"><!--pos--><div class="row between"><div class="row person">${r.student.photo ? avatar(r.student) : ''}<div>${btn(esc(r.student.name), 'profile', r.student.id, 'link')} ${levelTag(r.student.id)}<div class="mut">${esc(r.student.sub)}</div></div></div>
        <div class="row">${saveButton(r.student.id)}${btn('Nachricht schreiben', 'startChat', r.student.id, 'primary')}</div></div>
        <div class="row">${r.student.tags.split(',').filter(x => x.trim()).map(x => `<span class="tag">${esc(x.trim())}</span>`).join('')}</div>
        <span class="mut">${r.subs.length} passende Abgabe(n) · ${r.likes} geliked · ${r.awards} Auszeichnung(en)</span>${r.subs.map(scoutSub).join('')}</article>`]), 'Niemand passt zu diesen Filtern.')}`;
  }

  // ---------- Profil-Feed ----------
  function peopleView() {
    const f = ui.people, list = Store.profiles({ viewerId: ui.me, ...f });
    const card = u => `<article class="card"><!--pos-->${banner(u)}<div class="row person">${avatar(u)}<div class="grow">${btn(esc(u.name), 'profile', u.id, 'link')}<div class="mut">${esc(u.sub)}</div></div></div>
      <div class="row"><span class="tag blue">${u.role === 'student' ? 'Studierende' : 'Unternehmen'}</span>${levelTag(u.id)}${Store.isFollowing(u.id, ui.me) ? '<span class="tag">Folgt dir</span>' : ''}</div>
      <p>${esc(u.about)}</p>
      <div class="row">${u.tags.split(',').filter(x => x.trim()).map(x => `<span class="tag">${esc(x.trim())}</span>`).join('')}</div>
      <span class="mut">${u.role === 'student' ? Store.db.submissions.filter(s => s.studentId === u.id).reduce((n, s) => n + s.awards.length, 0) + ' Auszeichnung(en)' : Store.db.tasks.filter(t => t.companyId === u.id && !Store.isExpired(t)).length + ' offene Aufgabe(n)'} · ${Store.followers(u.id).length} Follower</span>
      <div class="row">${btn('Profil ansehen', 'profile', u.id, 'primary')}${canFollow(u) ? followButton(u.id) : ''}</div></article>`;
    return `<h1 class="sr">Profile entdecken</h1>
      <div class="row bar">${[['', 'Alle'], ['student', 'Studierende'], ['company', 'Unternehmen']].map(([v, l]) => btn(l, 'peopleRole', v, f.role === v ? 'on' : '', `aria-pressed="${f.role === v}"`)).join('')}</div>
      <input type="search" data-search="people" aria-label="Profile durchsuchen" placeholder="Name, Studienfach, Branche, Ort oder Skill" value="${esc(f.query)}">
      <p class="mut" role="status"><strong>${list.length}</strong> Profile${isRecruiter() ? ' · Studierende nur mit Freischaltung' : ''}</p>
      ${reel('people', 'Profil-Feed', list.map(u => [u.id, card(u)]), 'Kein passendes Profil gefunden.')}`;
  }

  // ---------- Profil ----------
  const followButton = id => {
    const on = Store.isFollowing(ui.me, id);
    return btn(on ? 'Entfolgen' : 'Folgen', 'follow', id, on ? '' : 'primary', `aria-label="${esc((on ? 'Entfolgen: ' : 'Folgen: ') + Store.user(id).name)}"`);
  };
  const canFollow = o => [me().role, o.role].sort().join() === 'company,student';
  function followLists(u) {
    const own = u.id === ui.me, kind = u.role === 'student' ? 'Unternehmen' : 'Studierende';
    const column = (title, list, empty) => `<section class="card"><h2>${title} <span class="mut">(${list.length})</span></h2>${list.map(o => `<div class="row between">
      <div class="row">${btn(esc(o.name), 'profile', o.id, 'link')}${own && Store.isFollowing(o.id, ui.me) && Store.isFollowing(ui.me, o.id) ? '<span class="tag blue">Gegenseitig</span>' : ''}</div>
      ${canFollow(o) ? followButton(o.id) : ''}</div>`).join('') || `<p class="mut">${empty}</p>`}</section>`;
    return `<div class="grid">${column(own ? kind + ', die dir folgen' : 'Follower', Store.followers(u.id), 'Noch keine Follower.')}${column(own ? kind + ', denen du folgst' : 'Folgt', Store.following(u.id), own ? 'Du folgst noch niemandem.' : 'Folgt noch niemandem.')}</div>`;
  }
  function profileView() {
    const u = Store.user(ui.view.id || ui.me), own = u.id === ui.me;
    if (ui.view.edit && own) return profileForm(u.role, u);
    let contact = '';
    if (!own && isStudent() && u.role !== 'student') contact = questionBox(u.id);
    else if (!own && u.role === 'student' && !isStudent()) {
      const allowed = !isRecruiter() || u.visible || Store.findChat(u.id, ui.me);
      contact = allowed ? btn('Nachricht schreiben', 'startChat', u.id, 'primary', 'style="align-self:flex-start"') : '<p class="mut">Nicht für Recruiter freigeschaltet.</p>';
      if (isRecruiter() && u.visible) contact += `<div class="row">${saveButton(u.id)}</div>`;
    }
    const recruiter = u.role === 'recruiter';
    const visibility = own && u.role === 'student' ? `<section class="card"><h2>Sichtbarkeit für Recruiter</h2><p class="mut">${u.visible ? 'Recruiter finden dein Profil und sehen deine Abgaben.' : 'Recruiter finden dich nicht und sehen deine Abgaben nicht.'}</p>${btn(u.visible ? 'Sichtbarkeit ausschalten' : 'Für Recruiter freischalten', 'visible', u.visible ? '' : '1', u.visible ? '' : 'primary', 'style="align-self:flex-start"')}</section>` : '';
    const shared = isRecruiter() && u.role === 'student' && u.visible ? Store.db.submissions.filter(s => s.studentId === u.id) : null;
    const items = u.role === 'student'
      ? Store.db.submissions.filter(s => s.studentId === u.id).flatMap(s => s.awards.map(a => ({ s, a }))).sort((x, y) => y.a.at - x.a.at).map(({ s, a }) => {
        const t = Store.task(s.taskId), co = Store.user(t.companyId);
        return `<div class="card"><div class="cert"><span class="tag reward" style="align-self:center">${REWARDS[a.type]}</span><h3>${esc(u.name)}</h3><p>${esc(t.title)}${a.type !== 'certificate' ? '\n' + esc(t.rewardText) : ''}</p><p class="mut">${esc(co.name)} · ${date(a.at)}</p>${co.demo ? `<p class="mut">${esc(co.demo)}</p>` : ''}</div>${btn('Zur Aufgabe', 'task', t.id)}</div>`;
      })
      : Store.db.tasks.filter(t => t.companyId === u.id).map(t => taskCard(t, false));
    const abgaben = shared ? `<h2>Abgaben</h2><section class="card">${shared.map(scoutSub).join('') || '<p class="mut">Noch keine Abgaben.</p>'}</section>` : '';
    return `<section class="card">${banner(u)}<div class="row">${avatar(u)}<div><h1>${esc(u.name)}</h1><span class="mut">${esc(u.sub)}</span></div></div><p>${esc(u.about)}</p>
      ${recruiter ? '' : `<div class="row"><span><strong>${Store.followers(u.id).length}</strong> Follower</span><span><strong>${Store.following(u.id).length}</strong> gefolgt</span>${!own && Store.isFollowing(u.id, ui.me) ? '<span class="tag blue">Folgt dir</span>' : ''}</div>`}
      ${!own && canFollow(u) ? `<div class="row">${followButton(u.id)}</div>` : ''}
      <div class="row">${u.tags.split(',').filter(x => x.trim()).map(x => `<span class="tag">${esc(x.trim())}</span>`).join('')}</div>
      ${u.interests?.length ? `<p class="mut">Interessiert an: ${esc(u.interests.join(', '))}</p>` : ''}${u.goals?.length ? `<p class="mut">Sucht: ${esc(u.goals.join(', '))}</p>` : ''}${own ? btn('Profil bearbeiten', 'editProfile', '', '', 'style="align-self:flex-start"') : contact}</section>
      ${own && u.role === 'student' && !u.photo ? `<section class="card">${photoHint(u)}${photoField(u)}</section>` : ''}
      ${recruiter ? '' : levelBox(u.id)}${visibility}${recruiter ? '' : followLists(u)}${abgaben}
      ${recruiter ? '' : `<h2>${u.role === 'student' ? 'Zertifikate, Preise und Jobangebote' : 'Ausgeschriebene Aufgaben'}</h2><div class="grid">${items.join('') || '<p class="mut">Noch keine Einträge.</p>'}</div>`}`;
  }

  // ---------- Aufgabe erstellen ----------
  function createView() {
    const reward = val('t.reward', 'certificate');
    return `<form class="card" data-form="task" style="max-width:720px"><h1>Neue Aufgabe</h1>${input('Titel', 't.title', 'maxlength="100"')}${area('Beschreibung: Ausgangslage, Ziel, erwartetes Ergebnis', 't.desc', 'maxlength="2000"')}
      ${select('Fach', 't.field', Object.fromEntries(FIELDS.map(f => [f, f])), FIELDS[0])}${select('Abgabeformat', 't.format', FORMATS, 'github')}${select('Belohnung', 't.reward', REWARDS, 'certificate')}
      ${reward === 'certificate' ? '' : input(reward === 'prize' ? 'Welcher Preis?' : 'Welches Jobangebot?', 't.rewardText', 'maxlength="100"')}
      ${input('Frist', 't.deadline', 'type="date"')}${input('Geschätzter Aufwand', 't.effort', 'maxlength="40" placeholder="ca. 10 Stunden"')}
      ${mediaPicker('Fotos oder Videos (optional)', 'data-new-media')}${ui.media.map((f, i) => `<div class="row between"><span>${esc(f.name)}</span>${btn('Entfernen', 'dropMedia', i)}</div>`).join('')}<button class="primary">Veröffentlichen</button></form>`;
  }

  // ---------- Nachrichten ----------
  function chatView() {
    // Matches stehen oben in der Liste.
    const all = Store.chatsOf(ui.me).slice().sort((a, b) => Boolean(b.match) - Boolean(a.match)), partner = c => Store.user(isStudent() ? c.companyId : c.studentId);
    const current = all.find(c => c.id === ui.view.id);
    if (current) Store.markRead(current, ui.me);
    const label = { pending: isStudent() ? 'Angefragt' : 'Neue Anfrage', declined: 'Abgelehnt' };
    const list = all.map(c => btn(`<span class="grow" style="text-align:left">${esc(partner(c).name)}</span>${c.match ? '<span class="tag match-tag">&#10022; Match</span>' : ''}${label[c.status] ? `<span class="tag ${c.status === 'pending' ? 'reward' : ''}">${label[c.status]}</span>` : ''}${Store.unread(c, ui.me) ? `<span class="badge">${Store.unread(c, ui.me)}</span>` : ''}`, 'chat', c.id, [c.match ? 'match' : '', c === current ? 'on' : ''].join(' ').trim())).join('');
    let body = '<p class="mut">Wähle eine Unterhaltung aus.</p>';
    if (current) {
      const p = partner(current);
      let foot;
      if (current.status === 'open') foot = `<form class="row" data-form="message" data-id="${esc(current.id)}"><input class="grow" style="flex:1 1 200px;width:auto" data-bind="m.${esc(current.id)}" value="${esc(val('m.' + current.id))}" aria-label="Nachricht" placeholder="Nachricht schreiben" autocomplete="off"><button class="primary">Senden</button></form>`;
      else if (current.status === 'pending') foot = isStudent() ? '<p class="mut">Du kannst schreiben, sobald das Unternehmen deine Anfrage annimmt.</p>' : `<div class="row">${btn('Anfrage annehmen', 'answer', current.id + ',yes', 'primary')}${btn('Ablehnen', 'answer', current.id + ',no')}</div>`;
      else foot = isStudent() ? questionBox(current.companyId) : btn('Chat doch eröffnen', 'startChat', current.studentId);
      const banner = current.match ? `<div class="match-banner"><div class="match-pair">${avatar(me())}${avatar(p)}</div><div><strong>&#10022; Es ist ein Match!</strong><p>Du und ${esc(p.name)} passt zusammen.</p></div></div>` : '';
      body = `<div class="row between">${btn(esc(p.name), 'profile', p.id, 'link')}</div>${banner}<div class="log">${current.messages.map(m => `<div class="msg ${m.by === ui.me ? 'me' : m.by === 'system' ? 'system' : ''}">${esc(m.text)}</div>`).join('') || '<p class="mut">Noch keine Nachrichten.</p>'}</div>${foot}`;
    }
    return `<h1>Nachrichten</h1><div class="cols"><nav class="card side" aria-label="Unterhaltungen">${list || '<p class="mut">Noch keine Unterhaltungen. ' + (isStudent() ? 'Frag ein Unternehmen über eine Aufgabe oder sein Profil an.' : 'Öffne ein Studierendenprofil, um zu schreiben.') + '</p>'}</nav><section class="card main">${body}</section></div>`;
  }

  // ---------- Rahmen ----------
  function render() {
    const active = document.activeElement, focusKey = active?.dataset?.bind ?? (active?.dataset?.search ? '__' + active.dataset.search : null), caret = active?.selectionStart;
    if (ui.me && !me()) ui.me = null;
    let html;
    if (ui.view.name === 'onboard' && (!ui.me || me().role === 'student')) html = onboardView();
    else if (!ui.me) html = loginView();
    else {
      const allowed = { subs: !isRecruiter(), create: me().role === 'company', scout: isRecruiter() };
      if (allowed[ui.view.name] === false) ui.view = { name: 'feed' };
      const view = { people: peopleView, scout: scoutView, feed: feedView, task: taskView, subs: subsView, profile: profileView, create: createView, chat: chatView }[ui.view.name] || feedView;
      const body = view(); // zuerst rendern: der Chat markiert dabei Nachrichten als gelesen
      const chats = Store.chatsOf(ui.me);
      const messages = chats.reduce((n, c) => n + (!isStudent() && c.status === 'pending' ? 1 : Store.unread(c, ui.me)), 0);
      const open = me().role !== 'company' ? 0 : Store.db.submissions.filter(s => !s.likedAt && Store.task(s.taskId).companyId === ui.me).length;
      const nav = [...(isRecruiter() ? [['scout', 'Talentsuche'], ['feed', 'Aufgaben']] : [['feed', 'Feed'], ['subs', isStudent() ? 'Meine Abgaben' : 'Lösungen', open]]), ...(me().role === 'company' ? [['create', 'Aufgabe erstellen']] : []), ['people', 'Profile'], ['chat', 'Nachrichten', messages], ['profile', 'Mein Profil']];
      html = `<header><div class="wrap stack tight"><div class="row between"><span class="logo">Orvo Task</span><div class="row"><span class="mut">${ROLES[me().role]}: <strong>${esc(me().name)}</strong></span>${levelTag(ui.me)}${btn('Profil wechseln', 'logout')}${btn('Daten zurücksetzen', 'reset', '', '', '')}</div></div>
        <nav class="row" aria-label="Hauptmenü">${nav.map(([n, l, count]) => btn(l + (count ? ` <span class="badge">${count}</span>` : ''), 'nav', n, ui.view.name === n && (!ui.view.id || n !== 'profile') ? 'on' : '')).join('')}</nav></div></header><main class="wrap stack">${body}</main>`;
    }
    const videos = new Map([...root.querySelectorAll('video[data-media]')].map(v => [v.dataset.media, v]));
    rememberPosition();
    const barLeft = root.querySelector('.bar')?.scrollLeft || 0, barName = root.querySelector('.reel')?.dataset.reel;
    root.classList.toggle('feedmode', Boolean(ui.me) && ['feed', 'people', 'scout'].includes(ui.view.name));
    root.innerHTML = html + (ui.view.name === 'onboard' ? '' : shareSheet()) + (ui.toast ? `<div class="toast" role="status">${esc(ui.toast)}</div>` : '');
    root.querySelectorAll('video[data-media]').forEach(v => { const old = videos.get(v.dataset.media); if (old) v.replaceWith(old); });
    const feed = root.querySelector('.reel');
    if (feed) {
      const slide = feed.querySelector(`.slide[data-id="${CSS.escape(ui.reelPos[feed.dataset.reel] || '')}"]`);
      if (slide) feed.scrollTop = slide.offsetTop;
      if (barName === feed.dataset.reel) root.querySelector('.bar')?.scrollTo({ left: barLeft });
    }
    if (focusKey) {
      const el = focusKey.startsWith('__') ? root.querySelector(`[data-search="${focusKey.slice(2)}"]`) : root.querySelector(`[data-bind="${CSS.escape(focusKey)}"]`);
      if (el) { el.focus({ preventScroll: true }); try { el.setSelectionRange(caret, caret); } catch (e) { /* Feld ohne Cursor */ } }
    }
    const log = root.querySelector('.log'); if (log) log.scrollTop = log.scrollHeight;
    session.set();
  }
  function rememberPosition() {
    const feed = root.querySelector('.reel');
    if (!feed || ui.resetReel) { ui.resetReel = false; return; }
    const slides = [...feed.querySelectorAll('.slide[data-id]')];
    const nearest = slides.sort((a, b) => Math.abs(a.offsetTop - feed.scrollTop) - Math.abs(b.offsetTop - feed.scrollTop))[0];
    if (nearest) ui.reelPos[feed.dataset.reel] = nearest.dataset.id;
  }
  // Nach neuer Suche oder neuem Filter beginnt der Feed wieder oben.
  function restartFeed() { ui.reelPos = {}; ui.resetReel = true; }
  function toast(text) { ui.toast = text; clearTimeout(toastTimer); toastTimer = setTimeout(() => { ui.toast = ''; render(); }, 3500); }
  function go(name, extra = {}) { ui.view = { name, ...extra }; ui.shareOpen = null; ui.file = null; Object.keys(ui.forms).filter(k => k[0] === 's' || k[0] === 'p').forEach(k => delete ui.forms[k]); if (ui.view.name === 'onboard') ui.toast = ''; window.scrollTo(0, 0); }

  async function download(s) {
    const blob = await Files.get(s.fileId);
    if (!blob) return toast('Die Datei liegt nur in dem Browser, in dem sie hochgeladen wurde.');
    const hosted = window.claude?.use ? await window.claude.use('downloads') : null;
    if (hosted) { try { await hosted.save({ filename: s.ref, data: blob }); } catch (e) { toast('Download nicht ausgeführt.'); } return; }
    const a = Object.assign(document.createElement('a'), { href: URL.createObjectURL(blob), download: s.ref });
    a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  }

  const home = () => isRecruiter() ? 'scout' : 'feed';
  const resetScout = () => { ui.people = { query: '', role: '' }; ui.scout = { query: '', field: '', type: '', rating: '', saved: false, sort: 'level' }; };
  const actions = {
    peopleRole: v => { ui.people.role = v; restartFeed(); },
    scoutSet: arg => { const i = arg.indexOf(':'); ui.scout[arg.slice(0, i)] = arg.slice(i + 1); restartFeed(); },
    scoutSaved: () => { ui.scout.saved = !ui.scout.saved; restartFeed(); },
    scoutReset: () => { resetScout(); restartFeed(); },
    shortlist: id => Store.toggleShortlist(ui.me, id),
    visible: v => Store.setVisible(ui.me, Boolean(v)),
    login: id => { restartFeed(); ui.me = id; ui.forms = {}; ui.media = []; resetScout(); const target = ui.pendingTask; ui.pendingTask = null; if (target && Store.task(target)) go('task', { id: target }); else go(home()); },
    onboardStart: () => { ui.me = null; ui.forms = {}; go('onboard', { step: 1 }); },
    onboardBack: () => go('onboard', { step: onboardStep() - 1 }),
    onboardSkip: () => go('onboard', { step: onboardStep() + 1 }),
    finishOnboard: () => finishOnboard(),
    choose: arg => { const i = arg.indexOf(':'); Store.toggleChoice(ui.me, arg.slice(0, i), arg.slice(i + 1)); },
    removePhoto: () => Store.setPhoto(ui.me, null),
    shareClose: () => { ui.shareOpen = null; },
    shareCopy: async id => {
      const url = shareData(Store.task(id)).url;
      try { await navigator.clipboard.writeText(url); toast('Link kopiert.'); }
      catch (e) { const field = root.querySelector('[data-link]'); field.select(); toast(document.execCommand('copy') ? 'Link kopiert.' : 'Bitte den markierten Link von Hand kopieren.'); }
    },
    shareNative: async id => { try { await navigator.share(shareData(Store.task(id))); ui.shareOpen = null; } catch (e) { if (e.name !== 'AbortError') toast('Teilen ist hier nicht möglich. Nutze „Link kopieren“.'); } },
    logout: () => { ui.me = null; ui.forms = {}; ui.media = []; go('feed'); },
    register: role => { ui.forms = {}; ui.view = { name: 'register', role }; },
    cancelProfile: () => { go(ui.me ? 'profile' : 'feed'); },
    editProfile: () => go('profile', { edit: true }),
    nav: name => go(name), task: id => go('task', { id }), profile: id => go('profile', { id }), chat: id => go('chat', { id }),
    sort: v => { ui.sort = v; restartFeed(); }, field: v => { ui.field = v; restartFeed(); },
    filters: () => { ui.showFilters = !ui.showFilters; },
    step: d => { const feed = root.querySelector('.reel'); feed.scrollBy({ top: Number(d) * feed.clientHeight, behavior: 'smooth' }); },
    vote: id => Store.toggleVote(id, ui.me),
    follow: id => Store.toggleFollow(ui.me, id),
    dropMedia: i => { ui.media.splice(Number(i), 1); },
    removeMedia: arg => { const [t, m] = arg.split(','); Store.removeMedia(t, ui.me, m); },
    shareOpen: id => { ui.shareOpen = ui.shareOpen === id ? null : id; },
    share: arg => { const [t, to] = arg.split(','); Store.share(t, ui.me, to); ui.shareOpen = null; toast('Weitergeleitet an ' + Store.user(to).name + '.'); },
    like: id => { const c = Store.likeSubmission(id, ui.me); go('chat', { id: c.id }); toast('Geliked. Ihr könnt jetzt schreiben.'); },
    award: arg => { const [id, type] = arg.split(','); Store.award(id, ui.me, type); toast(REWARDS[type] + ' vergeben.'); },
    startChat: id => { const c = Store.openChat(id, ui.me); go('chat', { id: c.id }); },
    answer: arg => { const [id, yes] = arg.split(','); Store.answerRequest(id, ui.me, yes === 'yes'); },
    download: id => download(Store.db.submissions.find(s => s.id === id)),
    // Eigene Rückfrage statt confirm(), das in eingebetteten Ansichten blockiert ist.
    reset: () => { if (ui.confirmReset && Date.now() - ui.confirmReset < 3500) { ui.confirmReset = 0; Store.reset(); ui.me = null; ui.forms = {}; ui.media = []; go('feed'); toast('Beispieldaten wiederhergestellt.'); } else { ui.confirmReset = Date.now(); toast('Zum Zurücksetzen noch einmal klicken.'); } }
  };

  const forms = {
    onboard: () => {
      const step = onboardStep();
      if (step === 1) {
        const u = ui.me ? me() : null;
        const u2 = Store.saveBasics(ui.me, { name: val('o.name', u?.name || ''), subject: val('o.subject', u?.study?.subject || ''), semester: val('o.semester', u?.study?.semester || SEMESTERS[0]), school: val('o.school', u?.study?.school || '') });
        ui.me = u2.id; resetScout();
      }
      if (step < STEPS) go('onboard', { step: step + 1 });
      else { finishOnboard(); toast(`Willkommen! Du startest mit ${Store.level(ui.me).points} XP auf Level ${Store.level(ui.me).level}.`); }
    },
    profile: form => {
      const f = Object.fromEntries(['name', 'sub', 'about', 'tags'].map(k => [k, form.querySelector(`[data-bind="p.${k}"]`).value]));
      const u = Store.saveProfile(ui.me, form.dataset.role, f); if (!ui.me) resetScout(); ui.me = u.id; go('profile'); toast('Profil gespeichert.');
    },
    task: async form => {
      const f = Object.fromEntries(['title', 'desc', 'field', 'format', 'reward', 'rewardText', 'deadline', 'effort'].map(k => [k, form.querySelector(`[data-bind="t.${k}"]`)?.value ?? '']));
      Store.checkMedia(ui.media);
      f.media = await storeMedia(ui.media);
      const t = Store.createTask(ui.me, f); ui.forms = {}; ui.media = []; go('task', { id: t.id }); toast('Aufgabe veröffentlicht.');
    },
    submit: async form => {
      const id = form.dataset.id, t = Store.task(id), type = t.format === 'both' ? val('s.type', 'github') : t.format;
      let ref = val('s.ref').trim(), fileId = null;
      if (type === 'pdf') {
        const file = ui.file;
        if (file && (!/\.pdf$/i.test(file.name) || file.size > 5 * 1024 * 1024)) throw new Error('Bitte eine PDF bis 5 MB wählen.');
        ref = file ? file.name : '';
        if (file) { fileId = 'f' + Date.now(); await Files.put(fileId, file); }
      }
      Store.submit(id, ui.me, { type, ref, note: val('s.note'), fileId }); go('task', { id }); toast('Lösung gesendet.');
    },
    question: form => { const id = form.dataset.id; Store.requestChat(ui.me, id, val('q.' + id)); delete ui.forms['q.' + id]; toast('Anfrage gesendet.'); },
    message: form => { const id = form.dataset.id; Store.send(id, ui.me, val('m.' + id)); delete ui.forms['m.' + id]; }
  };

  // Schritt-Pfeile scrollen nur; ein Neuzeichnen würde die Bewegung abbrechen.
  async function handle(fn, redraw = true) { try { await fn(); } catch (e) { toast(e.message); } if (redraw) render(); }
  root.addEventListener('click', e => { const el = e.target.closest('[data-action]'); if (el) handle(() => actions[el.dataset.action](el.dataset.arg), el.dataset.action !== 'step'); });
  document.addEventListener('keydown', e => { if (e.key === 'Escape' && ui.shareOpen) { ui.shareOpen = null; render(); } });
  root.addEventListener('submit', e => { e.preventDefault(); handle(() => forms[e.target.dataset.form](e.target)); });
  root.addEventListener('input', e => {
    if (e.target.dataset.search) {
      const key = e.target.dataset.search;
      restartFeed();
      if (key === 'feed') ui.query = e.target.value; else ui[key].query = e.target.value;
      render();
    }
    else if (e.target.dataset.bind) ui.forms[e.target.dataset.bind] = e.target.value;
  });
  root.addEventListener('change', e => {
    if (e.target.matches('[data-photo]')) {
      const file = e.target.files[0];
      if (file) handle(async () => { Store.setPhoto(ui.me, await squarePhoto(file)); if (ui.view.name !== 'onboard') toast('Profilbild gespeichert. Du wirst jetzt öfter angezeigt.'); });
    } else if (e.target.matches('[data-visible]')) handle(() => Store.setVisible(ui.me, e.target.checked));
    else if (e.target.matches('[data-new-media]')) {
      const files = [...e.target.files];
      handle(() => { Store.checkMedia(files, ui.media.length); ui.media.push(...files); });
    } else if (e.target.matches('[data-task-media]')) {
      const id = e.target.dataset.taskMedia, files = [...e.target.files];
      handle(async () => {
        Store.checkMedia(files, Store.task(id).media?.length || 0);
        Store.addMedia(id, ui.me, await storeMedia(files)); toast('Hinzugefügt.');
      });
    } else if (e.target.matches('[data-file]')) { ui.file = e.target.files[0] || null; render(); }
    else if (e.target.tagName === 'SELECT') render();
  });
  // Änderungen aus einem zweiten Tab sofort übernehmen.
  window.addEventListener('storage', e => { if (e.key === Store.KEY) { Store.reload(); urls.forEach((url, id) => { if (url === null) urls.delete(id); }); render(); } });
  render();
})();
