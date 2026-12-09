// Datenhaltung und Spielregeln. Die Oberfläche ändert Daten nur über diese Funktionen.
// Prototyp: gespeichert wird im Browser. Ein echtes Backend würde genau diese Datei ersetzen.
const Store = (() => {
  const KEY = 'orvo-task-v1';
  const DAY = 86400000;
  // Ältere gespeicherte Stände ergänzen, ohne eigene Eingaben zu verlieren.
  const upgrade = d => {
    const seed = createSeedData();
    d.follows ||= seed.follows;
    if (!d.shortlist) {
      d.shortlist = {};
      Object.values(seed.users).forEach(u => {
        if (u.role === 'recruiter') d.users[u.id] ||= u;
        else if (u.visible && d.users[u.id]) d.users[u.id].visible = true;
      });
    }
    // Neue Beispielchats einmalig ergänzen; vorhandene Unterhaltungen bleiben unverändert.
    if (!d.sampleChats) {
      seed.chats.forEach(c => { if (d.users[c.studentId] && d.users[c.companyId] && !d.chats.some(x => x.id === c.id)) d.chats.push(c); });
      d.sampleChats = 1;
    }
    if (!(d.sampleData >= 2)) addMoreSeedData(d);
    if (d.sampleData < 3) addDemoData(d);
    if (d.sampleData < 4) addDemoChat(d);
    if (d.sampleData < 5) addDemoMatch(d);
    if (d.sampleData < 6) addDemoPin(d);
    if (d.sampleData < 7) addDemoFollows(d);
    return d;
  };
  const load = () => {
    try { const d = JSON.parse(localStorage.getItem(KEY)); if (d && d.version === 1) { return upgrade(d); } } catch (e) { /* Speicher nicht verfügbar */ }
    return createSeedData();
  };
  let db = load();
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify(db)); } catch (e) { /* nur im Arbeitsspeicher */ } };
  const uid = p => p + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);

  const user = id => db.users[id];
  const task = id => db.tasks.find(t => t.id === id);
  const submission = id => db.submissions.find(s => s.id === id);
  const need = (ok, message) => { if (!ok) throw new Error(message); };
  const isExpired = t => t.deadline < new Date().toISOString().slice(0, 10);

  // ---------- Level ----------
  // Punkte werden aus den Daten berechnet, nicht gespeichert. Hier lassen sie sich einstellen.
  const POINTS = { vote: 2, submission: 10, liked: 20, studentAward: 30, posting: 20, companyAward: 15, profileStep: 10, photo: 20 };
  // Ein Profilbild zählt in der Reihenfolge der Profile zusätzlich so viel wie ein ganzes Level.
  const PHOTO_BOOST = 50;
  const PER_LEVEL = 50;
  const LEVEL_BONUS = { perLevel: 2, max: 10 };
  function level(id) {
    const u = user(id);
    if (!u || u.role === 'recruiter') return null;
    let parts;
    if (u.role === 'student') {
      const own = db.submissions.filter(s => s.studentId === id);
      parts = [
        ['Daumen für Aufgaben', db.tasks.filter(t => (db.votes[t.id] || []).includes(id)).length, POINTS.vote],
        ['Eingereichte Lösungen', own.length, POINTS.submission],
        ['Erhaltene Likes', own.filter(s => s.likedAt).length, POINTS.liked],
        ['Auszeichnungen', own.reduce((n, s) => n + s.awards.length, 0), POINTS.studentAward],
        ['Profilbild', u.photo ? 1 : 0, POINTS.photo]
      ];
      if (u.onboarded) parts.push(['Angaben beim Kennenlernen', [u.study, u.interests?.length, u.goals?.length].filter(Boolean).length, POINTS.profileStep]);
    } else {
      const own = db.tasks.filter(t => t.companyId === id), ids = new Set(own.map(t => t.id));
      parts = [
        ['Ausgeschriebene Aufgaben', own.length, POINTS.posting],
        ['Vergebene Zertifikate, Preise und Jobs', db.submissions.filter(s => ids.has(s.taskId)).reduce((n, s) => n + s.awards.length, 0), POINTS.companyAward]
      ];
    }
    const points = parts.reduce((n, [, count, value]) => n + count * value, 0);
    return { level: Math.floor(points / PER_LEVEL) + 1, points, progress: points % PER_LEVEL, perLevel: PER_LEVEL, parts };
  }
  const levelOf = id => level(id)?.level || 0;
  // Reihenfolge in Profil-Feed und Talentsuche: XP, mit Profilbild weiter oben.
  const rank = id => (level(id)?.points || 0) + (user(id).photo ? PHOTO_BOOST : 0);

  // ---------- Feed ----------
  const votes = t => t.baseVotes + (db.votes[t.id] || []).length;
  // Daumen zählen am meisten, verlieren mit dem Alter an Gewicht. Neue Aufgaben
  // bekommen eine Woche lang einen Bonus, damit sie überhaupt entdeckt werden.
  function score(t, studentId) {
    const age = (Date.now() - t.createdAt) / DAY;
    const popularity = votes(t) / (1 + age / 30);
    const fresh = 10 * Math.max(0, 1 - age / 7);
    const shared = db.shares.some(s => s.to === studentId && s.taskId === t.id) ? 8 : 0;
    // Aktive Unternehmen rücken etwas höher. Gedeckelt, damit Daumen das Wichtigste bleiben.
    const company = Math.min(LEVEL_BONUS.max, (levelOf(t.companyId) - 1) * LEVEL_BONUS.perLevel);
    // Aufgaben aus Fächern, die beim Kennenlernen gewählt wurden.
    const interest = user(studentId)?.interests?.includes(t.field) ? 6 : 0;
    // Eine für dieses Profil angeheftete Aufgabe steht immer zuerst.
    const pinned = user(studentId)?.pinned === t.id ? 1e6 : 0;
    return popularity + fresh + shared + company + interest + pinned;
  }
  function feed({ viewerId, sort, field, query }) {
    const q = (query || '').trim().toLowerCase();
    return db.tasks
      .filter(t => (!field || t.field === field) && (!q || (t.title + ' ' + t.desc + ' ' + user(t.companyId).name).toLowerCase().includes(q)))
      .sort((a, b) => (isExpired(a) - isExpired(b)) || (sort === 'new' ? b.createdAt - a.createdAt : score(b, viewerId) - score(a, viewerId)));
  }
  const popularIds = () => db.tasks.filter(t => !isExpired(t) && votes(t) >= 10).sort((a, b) => votes(b) - votes(a)).slice(0, 2).map(t => t.id);

  function toggleVote(taskId, studentId) {
    need(user(studentId).role === 'student', 'Nur Studierende können Aufgaben bewerten.');
    const list = db.votes[taskId] || [];
    db.votes[taskId] = list.includes(studentId) ? list.filter(i => i !== studentId) : list.concat(studentId);
    save();
  }
  function share(taskId, from, to) {
    if (!db.shares.some(s => s.taskId === taskId && s.from === from && s.to === to)) db.shares.push({ taskId, from, to, at: Date.now() });
    save();
  }

  // ---------- Aufgaben und Abgaben ----------
  // Fotos und Videos: hier stehen nur die Angaben, die Dateien selbst liegen in IndexedDB.
  const MEDIA = { types: ['image/jpeg', 'image/png', 'image/gif', 'image/webp', 'video/mp4', 'video/webm'], max: 6, imageMb: 10, videoMb: 50 };
  function checkMedia(files, existing = 0) {
    need(existing + files.length <= MEDIA.max, `Höchstens ${MEDIA.max} Fotos oder Videos pro Aufgabe.`);
    files.forEach(f => {
      need(MEDIA.types.includes(f.type), `„${f.name}“: Erlaubt sind JPG, PNG, GIF, WebP, MP4 und WebM.`);
      const limit = f.type.startsWith('video/') ? MEDIA.videoMb : MEDIA.imageMb;
      need(f.size <= limit * 1024 * 1024, `„${f.name}“ ist größer als ${limit} MB.`);
    });
  }
  const ownTask = (id, companyId) => { const t = task(id); need(t && t.companyId === companyId, 'Nur das ausschreibende Unternehmen darf das.'); return t; };
  function addMedia(taskId, companyId, items) {
    const t = ownTask(taskId, companyId), media = t.media || [];
    need(media.length + items.length <= MEDIA.max, `Höchstens ${MEDIA.max} Fotos oder Videos pro Aufgabe.`);
    t.media = media.concat(items); save();
  }
  function removeMedia(taskId, companyId, mediaId) {
    const t = ownTask(taskId, companyId);
    t.media = (t.media || []).filter(m => m.id !== mediaId); save();
  }

  function createTask(companyId, f) {
    need(user(companyId).role === 'company', 'Nur Unternehmen können Aufgaben erstellen.');
    need(f.title.trim() && f.desc.trim(), 'Titel und Beschreibung fehlen noch.');
    need(f.deadline && f.deadline >= new Date().toISOString().slice(0, 10), 'Bitte eine Frist ab heute wählen.');
    need(f.reward === 'certificate' || f.rewardText.trim(), 'Bitte den Preis oder das Jobangebot beschreiben.');
    const t = { id: uid('t'), companyId, title: f.title.trim(), desc: f.desc.trim(), field: f.field, format: f.format, reward: f.reward, rewardText: f.reward === 'certificate' ? '' : f.rewardText.trim(), deadline: f.deadline, effort: f.effort.trim(), createdAt: Date.now(), baseVotes: 0, media: f.media || [] };
    db.tasks.push(t); save(); return t;
  }
  function submit(taskId, studentId, { type, ref, note, fileId }) {
    const t = task(taskId);
    need(!isExpired(t), 'Die Frist ist abgelaufen.');
    need(!db.submissions.some(s => s.taskId === taskId && s.studentId === studentId), 'Du hast bereits eine Lösung eingereicht.');
    need(t.format === 'both' || t.format === type, 'Dieses Format ist nicht erlaubt.');
    if (type === 'github') need(/^https:\/\/github\.com\/[\w.-]+\/[\w.-]+\/?$/.test(ref), 'Bitte einen Link wie https://github.com/name/projekt eingeben.');
    else need(ref, 'Bitte zuerst eine PDF auswählen.');
    db.submissions.push({ id: uid('s'), taskId, studentId, type, ref, note: note.trim(), fileId: fileId || null, at: Date.now(), likedAt: null, awards: [] });
    save();
  }

  // ---------- Likes und Belohnungen ----------
  const ownSubmission = (id, companyId) => {
    const s = submission(id);
    need(s && task(s.taskId).companyId === companyId, 'Nur das ausschreibende Unternehmen darf das.');
    return s;
  };
  // Ein Like öffnet immer den Chat. Eine Belohnung ist davon getrennt.
  function likeSubmission(id, companyId) {
    const s = ownSubmission(id, companyId);
    const chat = openChat(s.studentId, companyId);
    if (!s.likedAt) {
      s.likedAt = Date.now();
      addSystem(chat, `${user(companyId).name} gefällt die Lösung zu „${task(s.taskId).title}“. Der Chat ist offen.`);
    }
    save(); return chat;
  }
  function award(id, companyId, type) {
    const s = ownSubmission(id, companyId), t = task(s.taskId);
    need(type === 'certificate' || type === t.reward, 'Diese Belohnung wurde nicht ausgeschrieben.');
    need(!s.awards.some(a => a.type === type), 'Bereits vergeben.');
    const chat = likeSubmission(id, companyId);
    s.awards.push({ type, at: Date.now() });
    addSystem(chat, `${REWARDS[type]} vergeben für „${t.title}“.`);
    save(); return chat;
  }

  // ---------- Chats ----------
  const chatId = (s, c) => s + '|' + c;
  const findChat = (s, c) => db.chats.find(x => x.id === chatId(s, c));
  const addSystem = (chat, text) => chat.messages.push({ by: 'system', text, at: Date.now() });
  const ensureChat = (studentId, companyId) => {
    let c = findChat(studentId, companyId);
    if (!c) db.chats.push(c = { id: chatId(studentId, companyId), studentId, companyId, status: 'new', messages: [], read: {} });
    return c;
  };
  // Wird von Unternehmensaktionen genutzt: Unternehmen dürfen jederzeit eröffnen.
  function openChat(studentId, companyId) {
    need(user(companyId).role !== 'recruiter' || user(studentId).visible || findChat(studentId, companyId), 'Dieses Profil ist nicht für Recruiter freigeschaltet.');
    const c = ensureChat(studentId, companyId);
    c.status = 'open'; save(); return c;
  }
  // Studierende dürfen nur anfragen; das Unternehmen entscheidet.
  function requestChat(studentId, companyId, text) {
    need(text.trim(), 'Bitte schreib deine Frage.');
    const c = ensureChat(studentId, companyId);
    need(c.status !== 'open', 'Der Chat ist bereits offen.');
    need(c.status !== 'pending', 'Deine Anfrage wartet noch auf Antwort.');
    c.status = 'pending'; c.messages.push({ by: studentId, text: text.trim(), at: Date.now() });
    save(); return c;
  }
  function answerRequest(id, companyId, accept) {
    const c = db.chats.find(x => x.id === id);
    need(c && c.companyId === companyId && c.status === 'pending', 'Keine offene Anfrage.');
    c.status = accept ? 'open' : 'declined';
    addSystem(c, accept ? 'Anfrage angenommen. Der Chat ist offen.' : 'Anfrage abgelehnt.');
    save(); return c;
  }
  function send(id, userId, text) {
    const c = db.chats.find(x => x.id === id);
    need(c && [c.studentId, c.companyId].includes(userId), 'Kein Zugriff.');
    need(c.status === 'open', 'Der Chat ist nicht offen.');
    if (!text.trim()) return;
    c.messages.push({ by: userId, text: text.trim(), at: Date.now() });
    c.read[userId] = c.messages.length; save();
  }
  const unread = (c, userId) => c.messages.slice(c.read[userId] || 0).filter(m => m.by !== userId).length;
  function markRead(c, userId) { if (c.read[userId] !== c.messages.length) { c.read[userId] = c.messages.length; save(); } }
  const chatsOf = id => db.chats.filter(c => c.studentId === id || c.companyId === id)
    .sort((a, b) => (b.messages.at(-1)?.at || 0) - (a.messages.at(-1)?.at || 0));

  // ---------- Folgen ----------
  // Gefolgt wird nur zwischen Studierenden und Unternehmen, ohne Bestätigung.
  const isFollowing = (from, to) => db.follows.some(f => f.from === from && f.to === to);
  const followers = id => db.follows.filter(f => f.to === id).map(f => user(f.from));
  const following = id => db.follows.filter(f => f.from === id).map(f => user(f.to));
  function toggleFollow(from, to) {
    need(user(from) && user(to) && [user(from).role, user(to).role].sort().join() === 'company,student', 'Folgen geht nur zwischen Studierenden und Unternehmen.');
    if (isFollowing(from, to)) db.follows = db.follows.filter(f => !(f.from === from && f.to === to));
    else db.follows.push({ from, to });
    save();
  }

  // ---------- Recruiting ----------
  const asRecruiter = id => need(user(id)?.role === 'recruiter', 'Nur für Recruiter.');
  function setVisible(studentId, visible) {
    need(user(studentId).role === 'student', 'Nur für Studierende.');
    user(studentId).visible = visible; save();
  }
  const isShortlisted = (recruiterId, studentId) => (db.shortlist[recruiterId] || []).includes(studentId);
  function toggleShortlist(recruiterId, studentId) {
    asRecruiter(recruiterId);
    const list = db.shortlist[recruiterId] || [];
    db.shortlist[recruiterId] = list.includes(studentId) ? list.filter(i => i !== studentId) : list.concat(studentId);
    save();
  }
  // Fach, Format und Bewertung filtern die Abgaben; die Suche prüft Profil und Aufgabentitel.
  function scout(recruiterId, { query = '', field = '', type = '', rating = '', saved = false, sort = 'level' } = {}) {
    asRecruiter(recruiterId);
    const words = query.trim().toLowerCase().split(/\s+/).filter(Boolean);
    const filtered = field || type || rating;
    return Object.values(db.users)
      .filter(u => u.role === 'student' && u.visible && (!saved || isShortlisted(recruiterId, u.id)))
      .map(student => {
        const all = db.submissions.filter(s => s.studentId === student.id);
        const subs = all.filter(s => (!field || task(s.taskId).field === field) && (!type || s.type === type)
          && (rating !== 'liked' || s.likedAt) && (rating !== 'awarded' || s.awards.length)).sort((a, b) => b.at - a.at);
        const text = [student.name, student.sub, student.about, student.tags, ...all.map(s => task(s.taskId).title)].join(' ').toLowerCase();
        return { student, subs, text, likes: subs.filter(s => s.likedAt).length, awards: subs.reduce((n, s) => n + s.awards.length, 0), latest: subs[0]?.at || 0 };
      })
      .filter(r => (!filtered || r.subs.length) && words.every(w => r.text.includes(w)))
      .sort((a, b) => sort === 'new' ? b.latest - a.latest
        : (sort === 'level' && rank(b.student.id) - rank(a.student.id)) || (b.awards - a.awards) || (b.likes - a.likes) || (b.subs.length - a.subs.length));
  }

  // ---------- Profil-Feed ----------
  // Recruiter finden auch hier nur freigeschaltete Studierende.
  function profiles({ viewerId, role = '', query = '' }) {
    const words = query.trim().toLowerCase().split(/\s+/).filter(Boolean);
    const recruiter = user(viewerId).role === 'recruiter';
    return Object.values(db.users)
      .filter(u => u.id !== viewerId && (role ? u.role === role : u.role !== 'recruiter') && !(recruiter && u.role === 'student' && !u.visible))
      .filter(u => { const text = [u.name, u.sub, u.about, u.tags].join(' ').toLowerCase(); return words.every(w => text.includes(w)); })
      .sort((a, b) => (levelOf(b.id) + (b.photo ? 1 : 0) - levelOf(a.id) - (a.photo ? 1 : 0)) || (Boolean(b.photo) - Boolean(a.photo)) || a.name.localeCompare(b.name, 'de'));
  }

  // ---------- Profile ----------
  function saveProfile(id, role, f) {
    need(f.name.trim() && f.sub.trim(), 'Name und Kurzangabe fehlen noch.');
    const u = { id: id || uid('u'), role, name: f.name.trim(), sub: f.sub.trim(), about: f.about.trim(), tags: f.tags.trim() };
    db.users[u.id] = { ...db.users[u.id], ...u }; save(); return db.users[u.id];
  }

  // ---------- Kennenlernen (Onboarding) ----------
  const asStudent = id => { need(user(id)?.role === 'student', 'Nur für Studierende.'); return user(id); };
  function saveBasics(id, { name, subject, semester, school }) {
    need(name.trim(), 'Wie heißt du?');
    need(subject.trim(), 'Was studierst du?');
    if (id) asStudent(id);
    const sub = [subject, semester, school].map(x => x.trim()).filter(Boolean).join(' · ');
    const u = saveProfile(id, 'student', { name, sub, about: user(id)?.about || '', tags: user(id)?.tags || '' });
    Object.assign(u, { study: { subject: subject.trim(), semester, school: school.trim() }, onboarded: true });
    u.interests ||= []; u.goals ||= []; u.skills ||= []; save(); return u;
  }
  // key: interests, skills oder goals
  function toggleChoice(id, key, value) {
    const u = asStudent(id), list = u[key] || [];
    u[key] = list.includes(value) ? list.filter(v => v !== value) : list.concat(value);
    if (key === 'skills') u.tags = u.skills.join(', ');
    save();
  }
  function setPhoto(id, photo) {
    const u = asStudent(id);
    need(!photo || /^data:image\/jpeg;base64,/.test(photo), 'Dieses Bild kann nicht verwendet werden.');
    if (photo) u.photo = photo; else delete u.photo;
    save();
  }

  return {
    get db() { return db; }, KEY, user, task, isExpired, votes, feed, popularIds, toggleVote, share, createTask, submit,
    likeSubmission, award, findChat, openChat, requestChat, answerRequest, send, unread, markRead, chatsOf, saveProfile,
    isFollowing, followers, following, toggleFollow,
    MEDIA, checkMedia, addMedia, removeMedia,
    level, POINTS, saveBasics, toggleChoice, setPhoto, setVisible, isShortlisted, toggleShortlist, scout, profiles,
    reload: () => { db = load(); }, reset: () => { db = createSeedData(); save(); }
  };
})();

// PDFs, Fotos und Videos liegen getrennt in IndexedDB, mit Arbeitsspeicher als Rückfall.
const Files = (() => {
  const memory = new Map();
  const run = (mode, fn) => new Promise((resolve, reject) => {
    const open = indexedDB.open('orvo-files', 1);
    open.onupgradeneeded = () => open.result.createObjectStore('f');
    open.onerror = () => reject(open.error);
    open.onsuccess = () => {
      const tx = open.result.transaction('f', mode), req = fn(tx.objectStore('f'));
      tx.oncomplete = () => resolve(req.result); tx.onerror = () => reject(tx.error);
    };
  });
  return {
    async put(id, blob) { memory.set(id, blob); try { await run('readwrite', s => s.put(blob, id)); } catch (e) { /* Rückfall */ } },
    async get(id) { if (memory.has(id)) return memory.get(id); try { return await run('readonly', s => s.get(id)); } catch (e) { return null; } }
  };
})();
