/* =========================================================
   BibleTalk Arena — préparer sa session
   - filtre des questions : partie de la Bible, livres, périodes, thèmes, passages
     (seules les questions qui correspondent sont posées)
   - préparation : choisir ses questions, ses sujets (débats, dilemmes, tribunal, conseil) et ses versets
   - sessions enregistrées et programmées (date et heure)
   ========================================================= */

/* ---------- Périodes de l'histoire biblique (numéros de livres 1 à 66) ---------- */
const PERIODS = [
  { id: 'origines',    icon: '🌍', name: 'Origines', desc: 'Création, Adam et Ève, Noé, Babel (Genèse 1-11)', test: (b, c) => b === 1 && c <= 11 },
  { id: 'patriarches', icon: '⛺', name: 'Patriarches', desc: 'Abraham, Isaac, Jacob, Joseph, Job', test: (b, c) => (b === 1 && c >= 12) || b === 18 },
  { id: 'exode',       icon: '🏜️', name: 'Sortie d’Égypte & désert', desc: 'Moïse, les plaies, la mer Rouge, le Sinaï (Exode → Deutéronome)', test: b => b >= 2 && b <= 5 },
  { id: 'conquete',    icon: '🛡️', name: 'Conquête & Juges', desc: 'Josué, Jéricho, Débora, Gédéon, Samson, Ruth', test: b => b >= 6 && b <= 8 },
  { id: 'royaume',     icon: '👑', name: 'Royaume uni', desc: 'Samuel, Saül, David, Salomon, Psaumes, Proverbes', test: (b, c) => b === 9 || b === 10 || (b === 11 && c <= 11) || b === 13 || (b === 14 && c <= 9) || (b >= 19 && b <= 22) },
  { id: 'divise',      icon: '⚔️', name: 'Royaumes divisés & prophètes', desc: 'Élie, Élisée, Ésaïe, Jérémie, Jonas…', test: (b, c) => (b === 11 && c >= 12) || b === 12 || (b === 14 && c >= 10) || b === 23 || b === 24 || b === 25 || (b >= 28 && b <= 36) },
  { id: 'exil',        icon: '🧱', name: 'Exil & retour', desc: 'Daniel, Ézéchiel, Esther, Esdras, Néhémie', test: b => [15, 16, 17, 26, 27, 37, 38, 39].includes(b) },
  { id: 'jesus',       icon: '✝️', name: 'Vie de Jésus', desc: 'Les quatre Évangiles', test: b => b >= 40 && b <= 43 },
  { id: 'eglise',      icon: '🕊️', name: 'Église primitive', desc: 'Actes des apôtres et lettres', test: b => b >= 44 && b <= 65 },
  { id: 'fin',         icon: '🌅', name: 'Fin des temps', desc: 'Apocalypse', test: b => b === 66 },
];
const PARTS = [['all', '📖 Toute la Bible'], ['at', '📜 Ancien Testament'], ['nt', '✝️ Nouveau Testament']];
const emptyQF = () => ({ part: 'all', books: [], periods: [], themes: [], passages: '' });

// Référence de chaque question (livre, chapitre, versets), calculée une fois
function qRef(q) { if (q._p === undefined) q._p = parseRef(q.r) || null; return q._p; }
// « Genèse 1-11 ; Jean 3 ; Psaume 23:1-4 » → plages de passages
function parsePassages(str) {
  return String(str || '').split(/[;\n]+/).map(x => x.trim()).filter(Boolean).map(x => {
    const m = x.match(/^((?:[1-3]\s*)?[^\d]+?)\.?(?:\s+(\d+)(?:\s*[:.]\s*(\d+))?(?:\s*[-–]\s*(\d+)(?:\s*[:.]\s*(\d+))?)?)?$/);
    if (!m) return null;
    const b = BOOK_INDEX[norm(m[1].replace(/^([1-3])\s*/, '$1 '))]; if (!b) return null;
    const c1 = m[2] ? Number(m[2]) : 1, v1 = m[3] ? Number(m[3]) : null;
    let c2 = c1, v2 = v1;
    if (m[4]) { if (m[5]) { c2 = Number(m[4]); v2 = Number(m[5]); } else if (v1 != null) v2 = Number(m[4]); else c2 = Number(m[4]); }
    if (!m[2]) c2 = 999;
    return { b, c1, v1, c2, v2, label: x };
  }).filter(Boolean);
}
function inPassage(p, g) {
  if (!p || p.b !== g.b || p.c < g.c1 || p.c > g.c2) return false;
  if (g.v1 == null) return true;
  const qv1 = p.v1 || 1, qv2 = p.v2 || p.v1 || 999;
  if (g.c1 === g.c2) return qv2 >= g.v1 && qv1 <= g.v2;
  if (p.c === g.c1) return qv2 >= g.v1;
  if (p.c === g.c2) return qv1 <= (g.v2 || 999);
  return true;
}
// Une question correspond-elle au filtre ? (ET entre les groupes, OU à l'intérieur d'un groupe)
function qMatch(q, f) {
  if (!f) return true;
  const p = qRef(q);
  if (f.part === 'at' && !(p ? p.b <= 39 : CATS.at.worlds.includes(q.w))) return false;
  if (f.part === 'nt' && !(p ? p.b >= 40 : CATS.nt.worlds.includes(q.w))) return false;
  if (f.books && f.books.length && !(p && f.books.includes(p.b))) return false;
  if (f.periods && f.periods.length && !(p && f.periods.some(id => { const x = PERIODS.find(y => y.id === id); return x && x.test(p.b, p.c); }))) return false;
  if (f.themes && f.themes.length && !f.themes.some(t => q.th.includes(t))) return false;
  if (f.passages && f.passages.trim()) { const gs = parsePassages(f.passages); if (gs.length && !gs.some(g => inPassage(p, g))) return false; }
  return true;
}
const sensOk = (q, age) => ageAllowsSensitive(age) || !isSensitiveQ(q);
const matchingQuestions = (f, age) => QUESTIONS.filter(q => qMatch(q, f) && sensOk(q, age));
const qfIsEmpty = f => !f || (!f.books.length && !f.periods.length && !f.themes.length && !(f.passages || '').trim());
function qfSummary(f) {
  if (!f) return 'Toute la Bible';
  const parts = [(PARTS.find(p => p[0] === f.part) || PARTS[0])[1]];
  if (f.books.length) parts.push(f.books.map(b => BOOKS_FR[b - 1]).join(', '));
  if (f.periods.length) parts.push(f.periods.map(id => (PERIODS.find(p => p.id === id) || {}).name).join(', '));
  if (f.themes.length) parts.push(f.themes.map(id => { const t = qthemeOf(id); return t ? t.icon + ' ' + t.name : id; }).join(', '));
  if ((f.passages || '').trim()) parts.push('📍 ' + f.passages.trim());
  return parts.join(' · ');
}
// Livres qui ont au moins une question
function booksWithQuestions() {
  const n = {}; QUESTIONS.forEach(q => { const p = qRef(q); if (p) n[p.b] = (n[p.b] || 0) + 1; });
  return n;
}

/* ---------- Champ « Questions » de la création de salle ---------- */
function qfFieldHTML(d) {
  const f = d.qf, n = matchingQuestions(f, d.age).length, need = d.rounds.filter(r => r === 'quiz').length * d.nq;
  const chip = (g, v, label) => `<button class="chip on" data-act="qfDel" data-g="${g}" data-v="${esc(String(v))}" title="Retirer">${esc(label)} ✕</button>`;
  const sel = [
    ...f.books.map(b => chip('books', b, '📖 ' + BOOKS_FR[b - 1])),
    ...f.periods.map(id => { const p = PERIODS.find(x => x.id === id); return p ? chip('periods', id, p.icon + ' ' + p.name) : ''; }),
    ...f.themes.map(id => { const t = qthemeOf(id); return t ? chip('themes', id, t.icon + ' ' + t.name) : ''; }),
    ...((f.passages || '').trim() ? [chip('passages', '', '📍 ' + f.passages.trim())] : []),
  ].join('');
  return `<div class="field"><span class="lbl">📚 Questions du quiz</span>
    <div class="chips">${PARTS.map(([k, l]) => `<button class="chip ${f.part === k ? 'on' : ''}" data-act="qfPart" data-v="${k}">${l}</button>`).join('')}</div>
    <span class="soft sub-lbl">Affiner (facultatif) — seules les questions qui correspondent seront posées</span>
    <div class="chips"><button class="chip" data-act="qfPick" data-g="books">📖 Livres${f.books.length ? ' · ' + f.books.length : ''}</button><button class="chip" data-act="qfPick" data-g="periods">🕰️ Périodes${f.periods.length ? ' · ' + f.periods.length : ''}</button><button class="chip" data-act="qfPick" data-g="themes">🎯 Thèmes${f.themes.length ? ' · ' + f.themes.length : ''}</button><button class="chip" data-act="qfPick" data-g="passages">📍 Chapitres / versets</button>${qfIsEmpty(f) ? '' : '<button class="chip" data-act="qfClear">Tout effacer</button>'}</div>
    ${sel ? `<div class="chips" style="margin-top:8px">${sel}</div>` : ''}
    <p class="${n && n >= need ? 'soft' : 'warn-line'}" style="margin:8px 0 0">${n ? `✅ ${n} question${n > 1 ? 's' : ''} correspondent (pour cet âge)${need && n < need ? ` — moins que les ${need} prévues : certaines seront reposées` : ''}` : '⚠️ Aucune question ne correspond : élargissez le choix.'}</p></div>`;
}
function qfPickerHTML(g) {
  const f = draft.qf;
  if (g === 'books') {
    const counts = booksWithQuestions(), row = (from, to) => BOOKS_FR.slice(from, to).map((name, i) => { const b = from + i + 1; return counts[b] ? `<button class="chip ${f.books.includes(b) ? 'on' : ''}" data-act="qfToggle" data-g="books" data-v="${b}">${esc(name)} <small>${counts[b]}</small></button>` : ''; }).join('');
    return `<h2 style="margin-top:0">📖 Livres</h2><p class="soft">Les questions viendront seulement des livres choisis (le nombre indique les questions disponibles).</p><h3>Ancien Testament</h3><div class="chips">${row(0, 39)}</div><h3>Nouveau Testament</h3><div class="chips">${row(39, 66)}</div>`;
  }
  if (g === 'periods') return `<h2 style="margin-top:0">🕰️ Périodes</h2><p class="soft">Les grandes étapes de l’histoire biblique.</p><div class="pick-list">${PERIODS.map(p => `<button class="pick ${f.periods.includes(p.id) ? 'on' : ''}" data-act="qfToggle" data-g="periods" data-v="${p.id}"><b>${p.icon} ${p.name}</b><small>${esc(p.desc)} · ${QUESTIONS.filter(q => { const r = qRef(q); return r && p.test(r.b, r.c); }).length} questions</small></button>`).join('')}</div>`;
  if (g === 'themes') return `<h2 style="margin-top:0">🎯 Thèmes</h2><p class="soft">Seules les questions qui parlent vraiment du thème sont posées.</p><div class="pick-list">${QTHEMES.map(t => `<button class="pick ${f.themes.includes(t.id) ? 'on' : ''}" data-act="qfToggle" data-g="themes" data-v="${t.id}"><b>${t.icon} ${t.name}</b><small>${esc(QTHEME_DESC[t.id] || '')} · ${questionsOfTheme(t.id).length} questions</small></button>`).join('')}</div>`;
  return `<h2 style="margin-top:0">📍 Chapitres et versets</h2><p class="soft">Écrivez un ou plusieurs passages séparés par « ; ». Exemples : <code>Genèse 1-11</code> · <code>Daniel</code> · <code>Jean 3</code> · <code>Matthieu 5:1-12</code></p><input id="qf-pass" class="input" value="${esc(f.passages || '')}" placeholder="Genèse 37-50 ; Exode 14"><div class="row" style="margin-top:12px;justify-content:flex-end"><button class="btn gold" data-act="qfPassOk">Appliquer</button></div>`;
}
function openQfPicker(g) {
  openModal(`<div class="row"><span class="sp"></span><button class="icon-btn" data-act="qfDone" aria-label="Fermer">✕</button></div>${qfPickerHTML(g)}${g === 'passages' ? '' : `<div class="row" style="margin-top:14px"><span class="soft" id="qf-count">${matchingQuestions(draft.qf, draft.age).length} questions correspondent</span><span class="sp"></span><button class="btn gold" data-act="qfDone">Valider</button></div>`}`);
  $('#modal .card').classList.add('wide');
}

/* ---------- Contextes des cas ---------- */
const ctxFieldHTML = d => `<div class="field"><span class="lbl">🧭 Contextes des cas <small>— débats, dilemmes et conseil des sages</small></span><div class="chips"><button class="chip ${!d.ctx.length ? 'on' : ''}" data-act="ctxAll">Tous</button>${CONTEXTS.map(c => `<button class="chip ${d.ctx.includes(c.id) ? 'on' : ''}" data-act="ctxToggle" data-v="${c.id}">${c.icon} ${c.name}</button>`).join('')}</div></div>`;

/* ---------- Préparer la session : questions, sujets, versets choisis à l'avance ---------- */
const PLAN_TYPES = { quiz: '🔔 Questions', debat: '🎤 Débats', dilemme: '⚖️ Dilemmes', tribunal: '🏛️ Affaires du tribunal', conseil: '📜 Situations du conseil', verset: '🔍 Versets mystère' };
const planOf = (d, t) => (d.plan && d.plan[t]) || [];
function planFieldHTML(d) {
  const types = Object.keys(PLAN_TYPES).filter(t => d.rounds.includes(t));
  return `<div class="field"><span class="lbl">🗓️ Préparer la session <small>— facultatif : sinon tout est tiré au hasard</small></span>
    <div class="chips">${types.map(t => `<button class="chip ${planOf(d, t).length ? 'on' : ''}" data-act="planOpen" data-t="${t}">${PLAN_TYPES[t]}${planOf(d, t).length ? ' · ' + planOf(d, t).length : ''}</button>`).join('') || '<span class="soft">Choisissez d’abord des manches.</span>'}</div>
    <div class="row" style="margin-top:10px"><label class="soft" for="f-when">📅 Date et heure :</label><input id="f-when" class="input" type="datetime-local" data-draft="when" value="${esc(d.when || '')}" style="max-width:230px"><button class="btn small" data-act="sessionSave">💾 Enregistrer la session</button></div></div>`;
}
const subjectTitle = (t, it) => t === 'tribunal' ? `${it.who} — ${it.title}` : t === 'dilemme' ? `${it.title} — ${it.s}` : t === 'verset' ? `« ${it.t} » (${it.r})` : (it.q || it.s);
const ageTag = it => { if (!it.ages) return ''; const names = Object.keys(AGE_RANK); return `${ageOf(names[it.ages[0]]).short} → ${ageOf(names[it.ages[1]]).short}`; };
let planShowAll = false;
function planPickerHTML(t) {
  const sel = planOf(draft, t);
  let rows;
  if (t === 'quiz') {
    const list = planShowAll ? QUESTIONS.filter(q => sensOk(q, draft.age)) : matchingQuestions(draft.qf, draft.age);
    rows = list.map(q => `<button class="pick ${sel.includes(q.id) ? 'on' : ''}" data-act="planToggle" data-t="quiz" data-id="${q.id}" data-s="${esc(norm(q.q + ' ' + q.a[0] + ' ' + q.r))}"><b>${esc(q.q)}</b><small>✅ ${esc(q.a[0])} · ${esc(q.r)} · ${levelLabel(q.d)}</small></button>`).join('');
  } else {
    rows = poolOf(t).map(it => `<button class="pick ${sel.includes(it.id) ? 'on' : ''}" data-act="planToggle" data-t="${t}" data-id="${it.id}" data-s="${esc(norm(subjectTitle(t, it)))}"><b>${esc(subjectTitle(t, it))}</b><small>${[fitsAge(it, draft.age) ? '' : '⚠️ pas prévu pour cet âge', ageTag(it), ctxLabel(it), it.custom ? 'Perso' : ''].filter(Boolean).join(' · ')}</small></button>`).join('');
  }
  return `<div class="row"><h2 style="margin:0">${PLAN_TYPES[t]}</h2><span class="sp"></span><button class="icon-btn" data-act="planDone" aria-label="Fermer">✕</button></div>
    <p class="soft">Touchez pour choisir, dans l’ordre où ils seront joués. <b id="plan-n">${sel.length}</b> choisi(s).${t === 'quiz' ? ` Le reste des questions est tiré au hasard dans le filtre.` : ''}</p>
    <div class="row"><input class="input" data-planfilter placeholder="🔎 Rechercher…" style="flex:1">${t === 'quiz' ? `<button class="chip ${planShowAll ? 'on' : ''}" data-act="planAll">Toutes les questions</button>` : ''}${sel.length ? `<button class="chip" data-act="planClear" data-t="${t}">Tout désélectionner</button>` : ''}</div>
    ${t === 'verset' ? customVerseForm() : ''}
    <div class="pick-list scroll">${rows || '<p class="soft">Rien à afficher.</p>'}</div>
    <div class="row" style="margin-top:12px"><span class="sp"></span><button class="btn gold" data-act="planDone">Valider</button></div>`;
}
const customVerseForm = () => `<details class="card" style="margin:10px 0"><summary style="cursor:pointer;font-weight:700">➕ Ajouter mon propre verset</summary>
  <div class="grid2" style="margin-top:10px"><div class="field"><label for="cv-ref">Référence</label><input id="cv-ref" class="input" placeholder="Jean 14:27"></div><div class="field"><label for="cv-ctx">Contexte (pour la réponse)</label><input id="cv-ctx" class="input" placeholder="Jésus parle à ses disciples avant sa mort"></div></div>
  <div class="field"><label for="cv-t">Texte du verset</label><textarea id="cv-t" class="input" rows="3" placeholder="Collez le texte ou cliquez sur « Chercher le texte »"></textarea></div>
  <div class="row"><button class="btn small" data-act="cvFetch">📖 Chercher le texte</button><span class="sp"></span><button class="btn small gold" data-act="cvAdd">➕ Ajouter</button></div></details>`;
function openPlanPicker(t) { openModal(planPickerHTML(t)); $('#modal .card').classList.add('wide'); }

/* ---------- Sessions enregistrées ---------- */
let sessions = store.get('sessions', []);
const saveSessions = () => store.set('sessions', sessions);
const fmtWhen = w => { if (!w) return 'Sans date'; const d = new Date(w); return isNaN(d) ? w : d.toLocaleString('fr-FR', { weekday: 'short', day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }); };
function sessionsHTML() {
  if (!sessions.length) return '';
  const list = [...sessions].sort((a, b) => (a.when || '9999').localeCompare(b.when || '9999'));
  return `<div class="card" style="margin-bottom:16px"><h3 style="margin-top:0">🗓️ Mes sessions préparées</h3>${list.map(x => `<div class="sess-row"><div><b>${esc(x.name)}</b><small class="soft">${esc(fmtWhen(x.when))} · ${x.draft.rounds.map(r => TYPES[r] ? TYPES[r].icon : '').join(' ')} · ${esc(qfSummary(x.draft.qf))}</small></div><span class="sp"></span><button class="btn small gold" data-act="sessionLoad" data-id="${x.id}">Charger</button><button class="icon-btn" data-act="sessionDel" data-id="${x.id}" title="Supprimer">🗑</button></div>`).join('')}</div>`;
}

Object.assign(ACT, {
  qfPart: d => { draft.qf.part = d.v; saveDraft(); render(); },
  qfPick: d => openQfPicker(d.g),
  qfToggle: d => {
    const g = d.g, v = g === 'books' ? Number(d.v) : d.v, arr = draft.qf[g], i = arr.indexOf(v);
    if (i >= 0) arr.splice(i, 1); else arr.push(v);
    saveDraft(); openQfPicker(g); render();
  },
  qfDel: d => { if (d.g === 'passages') draft.qf.passages = ''; else { const v = d.g === 'books' ? Number(d.v) : d.v; draft.qf[d.g] = draft.qf[d.g].filter(x => x !== v); } saveDraft(); render(); },
  qfClear: () => { draft.qf = { ...emptyQF(), part: draft.qf.part }; saveDraft(); render(); },
  qfPassOk: () => {
    const v = ($('#qf-pass') || {}).value || '', ok = parsePassages(v);
    if (v.trim() && !ok.length) return toast('Passage non reconnu (ex. : Genèse 1-11)');
    draft.qf.passages = ok.map(g => g.label).join(' ; '); saveDraft(); closeModal(); render();
  },
  qfDone: () => { closeModal(); render(); },
  ctxAll: () => { draft.ctx = []; saveDraft(); render(); },
  ctxToggle: d => { const i = draft.ctx.indexOf(d.v); if (i >= 0) draft.ctx.splice(i, 1); else draft.ctx.push(d.v); saveDraft(); render(); },
  planOpen: d => openPlanPicker(d.t),
  planToggle: (d, el) => {
    const arr = (draft.plan[d.t] = draft.plan[d.t] || []), i = arr.indexOf(d.id);
    if (i >= 0) arr.splice(i, 1); else arr.push(d.id);
    saveDraft();
    const b = el || $(`#modal [data-act="planToggle"][data-id="${d.id}"]`); if (b) b.classList.toggle('on', i < 0);
    const n = $('#plan-n'); if (n) n.textContent = arr.length;
  },
  planAll: () => { planShowAll = !planShowAll; openPlanPicker('quiz'); },
  planClear: d => { draft.plan[d.t] = []; saveDraft(); openPlanPicker(d.t); },
  planDone: () => { closeModal(); render(); },
  cvFetch: async () => {
    const ref = ($('#cv-ref') || {}).value || '', p = parseRef(ref);
    if (!p || !p.v1) return toast('Indiquez une référence avec verset, ex. : Jean 14:27');
    try {
      const j = await BIBLE.chapter(settings.version || 'ls1910', p.b, p.c);
      const vs = j.verses.filter(v => v.verse >= p.v1 && v.verse <= (p.v2 || p.v1));
      if (!vs.length) throw new Error('vide');
      $('#cv-t').value = vs.map(v => v.text.trim()).join(' ');
    } catch (e) { toast('Texte introuvable (hors ligne ?) : collez-le à la main'); }
  },
  cvAdd: () => {
    const r = ($('#cv-ref').value || '').trim(), t = ($('#cv-t').value || '').trim(), ctx = ($('#cv-ctx').value || '').trim();
    if (!parseRef(r)) return toast('Référence non reconnue');
    if (!t) return toast('Ajoutez le texte du verset');
    const it = { id: 'cv' + Date.now().toString(36), t, r, ctx: ctx || 'Verset ajouté par l’animateur', custom: true };
    custom.verset = custom.verset || []; custom.verset.push(it); store.set('custom', custom);
    (draft.plan.verset = draft.plan.verset || []).push(it.id); saveDraft();
    toast('➕ Verset ajouté et choisi'); openPlanPicker('verset');
  },
  sessionSave: () => askText('Nom de la session', draft.name || 'Ma session', 60, name => {
    const id = draft.sessionId && sessions.some(x => x.id === draft.sessionId) ? draft.sessionId : 's' + Date.now().toString(36);
    draft.sessionId = id; saveDraft();
    const snap = JSON.parse(JSON.stringify(draft));
    const x = { id, name, when: draft.when || '', draft: snap, saved: Date.now() };
    sessions = sessions.filter(s => s.id !== id).concat(x); saveSessions(); closeModal(); toast('💾 Session enregistrée'); render();
  }),
  sessionLoad: d => { const x = sessions.find(s => s.id === d.id); if (!x) return; draft = Object.assign(defDraft(), JSON.parse(JSON.stringify(x.draft))); draft.sessionId = x.id; saveDraft(); toast(`🗓️ Session « ${x.name} » chargée`); render(); },
  sessionDel: d => { const x = sessions.find(s => s.id === d.id); if (!x) return; if (!confirm(`Supprimer la session « ${x.name} » ?`)) return; sessions = sessions.filter(s => s.id !== d.id); saveSessions(); render(); },
});
document.addEventListener('input', e => {
  const t = e.target;
  if (t.hasAttribute && t.hasAttribute('data-planfilter')) {
    const v = norm(t.value);
    $$('#modal .pick-list .pick').forEach(b => { b.style.display = !v || (b.dataset.s || '').includes(v) ? '' : 'none'; });
  }
});

// Section « Personnaliser » repliable : on mémorise si elle est ouverte
document.addEventListener('toggle', e => { if (e.target.classList && e.target.classList.contains('adv') && typeof draft !== 'undefined') { draft.adv = e.target.open; saveDraft(); } }, true);
