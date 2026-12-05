// BibleTalk Arena — application (hors ligne, sans dépendance)
'use strict';

/* ================= Utilitaires ================= */
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const shuffle = a => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const rand = a => a[Math.floor(Math.random() * a.length)];
const todayKey = () => { const d = new Date(); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); };
const dayIndex = () => Math.floor((Date.now() - new Date().getTimezoneOffset() * 60000) / 86400000);
const fmtTime = s => { s = Math.max(0, Math.ceil(s)); return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'); };
const store = {
  get(k, d) { try { const v = localStorage.getItem('bta_' + k); return v ? JSON.parse(v) : d; } catch (e) { return d; } },
  set(k, v) { try { localStorage.setItem('bta_' + k, JSON.stringify(v)); } catch (e) { /* stockage plein ou indisponible */ } },
  del(k) { try { localStorage.removeItem('bta_' + k); } catch (e) { } },
};
const QBYID = Object.fromEntries(QUESTIONS.map(q => [q.id, q]));

/* ================= État ================= */
const defProfile = () => ({ age: 'mix', name: 'Joueur', avatar: '🦁', owned: ['🦁', '📖', '🕊️'], xp: 0, gold: 0, correct: 0, answered: 0, wins: 0, battles: 0, perfect: 0, worlds: {}, badges: [], daily: { date: '', count: 0, done: false }, dailyDone: 0, dotd: { date: '', vote: null }, reflections: 0 });
let P = Object.assign(defProfile(), store.get('profile', {}));
const saveP = () => store.set('profile', P);
let settings = Object.assign({ sound: true }, store.get('settings', {}));
const saveSettings = () => store.set('settings', settings);
let history = store.get('history', []);
let custom = Object.assign({ debat: [], dilemme: [], verset: [] }, store.get('custom', {}));
const saveCustom = () => store.set('custom', custom);
let game = store.get('game', null);
let battle = null;
let view = 'home';
let libTab = 'debat', libAge = 'all', libQBy = 'theme';
let customKind = 'debat';
const defDraft = () => ({ name: 'Soirée Jeunesse', host: '', cat: 'all', diff: 'inter', time: 30, teams: ['daniel', 'esther', 'joseph', 'paul'], rounds: ['quiz', 'debat', 'tribunal', 'verset'], nq: 8, nv: 3, max: 0, maxV: 2, mode: 'team', age: 'mix', opts: { live: true, speed: true, cards: true, choose: false, hints: true, read: 'auto' } });
let draft = Object.assign(defDraft(), store.get('draft', {}));
draft.teams = (draft.teams || []).filter(id => TEAMS.some(t => t.id === id));
draft.opts = Object.assign(defDraft().opts, draft.opts);
if (draft.maxV !== 2) { draft.max = 0; draft.maxV = 2; } // joueurs illimités par défaut
// Filtre des questions (remplace l'ancienne « catégorie »), préparation et contextes
if (!draft.qf) { const c = draft.cat || 'all'; draft.qf = { part: c === 'at' || c === 'nt' ? c : 'all', books: [], periods: [], themes: c.startsWith('th:') ? [c.slice(3)] : [], passages: '' }; }
draft.plan = draft.plan || {}; draft.ctx = draft.ctx || [];
// Capacité : 0 = illimitée
const isFull = n => game.max > 0 && n >= game.max;
const capLabel = m => m > 0 ? m + ' joueurs' : '♾️ Illimité';
const saveDraft = () => store.set('draft', draft);

/* ================= Définitions de jeu ================= */
const TYPES = {
  quiz:     { name: 'Quiz Buzzer',       icon: '🔔', color: '#4C7DFF', desc: 'Questions chronométrées : la première équipe qui buzze prend la main.', est: g => Math.round(g.nq * (g.time + 25) / 60), crit: [] },
  debat:    { name: 'Débat Flash',       icon: '🎤', color: '#F4B400', desc: 'Une affirmation, 60 s de préparation, argumentation et vote de la salle.', est: () => 8,
              crit: [{ name: 'Participation', short: 'Particip.', pts: 10, stat: 'part' }, { name: 'Référence biblique', short: 'Réf.', pts: 20, stat: 'ref' }, { name: 'Argument pertinent', short: 'Argument', pts: 30, stat: 'arg' }, { name: 'Respect du contradicteur', short: 'Respect', pts: 15, stat: 'respect' }] },
  dilemme:  { name: 'Dilemme moderne',   icon: '⚖️', color: '#22B07D', desc: 'Une situation concrète, trois choix, des arguments bibliques.', est: () => 10,
              crit: [{ name: 'Référence biblique', short: 'Réf.', pts: 50, stat: 'ref' }, { name: 'Argument cohérent', short: 'Argument', pts: 30, stat: 'arg' }, { name: 'Participation collective', short: 'Collectif', pts: 20, stat: 'part' }] },
  tribunal: { name: 'Tribunal biblique', icon: '🏛️', color: '#E0559B', desc: 'Accusation, défense et jury autour d’un personnage biblique.', est: () => 12,
              crit: [{ name: 'Référence biblique', short: 'Réf.', pts: 20, stat: 'ref' }, { name: 'Argument', short: 'Argument', pts: 30, stat: 'arg' }, { name: 'Réfutation', short: 'Réfutation', pts: 25, stat: 'refut' }, { name: 'Respect', short: 'Respect', pts: 15, stat: 'respect' }] },
  conseil:  { name: 'Conseil des sages', icon: '📜', color: '#9B6BFF', desc: 'Chaque équipe répond comme Daniel, Esther, Joseph ou Paul.', est: g => 6 + g.teams.length * 2,
              crit: [{ name: 'Fidèle au personnage', short: 'Personnage', pts: 30, stat: 'char' }, { name: 'Référence biblique', short: 'Réf.', pts: 20, stat: 'ref' }, { name: 'Sagesse', short: 'Sagesse', pts: 30, stat: 'arg' }] },
  verset:   { name: 'Verset mystère',    icon: '🔍', color: '#F2643A', desc: 'Retrouver la référence, le contexte et l’application.', est: g => g.nv * 2,
              crit: [] },
};
// Nombre maximum d'équipes selon la manche (temps de parole de chaque équipe, rôles, touches buzzer 1 à 9)
const TEAM_MAX = { quiz: 9, verset: 9, dilemme: 8, debat: 6, conseil: 6, tribunal: 4 };
const maxTeams = rounds => Math.min(9, ...rounds.map(r => TEAM_MAX[r] || 9));
function fitTeams(quiet) {
  const m = maxTeams(draft.rounds);
  if (draft.teams.length > m) { draft.teams = draft.teams.slice(0, m); if (!quiet) toast(`👥 Équipes réduites à ${m} pour les manches choisies`); }
}
const VERSE_CRIT = [{ k: 'ref', name: 'Référence', pts: 20 }, { k: 'ctx', name: 'Contexte', pts: 10 }, { k: 'arg', name: 'Application', pts: 10 }];
const PHASES = {
  debat: () => [{ k: 'intro', label: 'Question & vote d’ouverture' }, { k: 'prep', label: 'Préparation en équipe', dur: 60 }, { k: 'argue', label: 'Argumentation', dur: 60, each: true }, { k: 'vote', label: 'Vote de la salle' }, { k: 'enrich', label: 'Pour aller plus loin' }],
  dilemme: () => [{ k: 'intro', label: 'La situation' }, { k: 'prep', label: 'Réflexion en équipe', dur: 120 }, { k: 'choose', label: 'Choix des équipes' }, { k: 'argue', label: 'Présentation', dur: 60, each: true }, { k: 'enrich', label: 'Pour aller plus loin' }],
  tribunal: () => [{ k: 'intro', label: 'L’affaire' }, { k: 'prep', label: 'Préparation des plaidoiries', dur: 120 }, { k: 'plead', label: 'Réquisitoire de l’accusation', dur: 120, role: 'acc' }, { k: 'plead', label: 'Plaidoirie de la défense', dur: 120, role: 'def' }, { k: 'plead', label: 'Réplique de l’accusation', dur: 60, role: 'acc' }, { k: 'plead', label: 'Réplique de la défense', dur: 60, role: 'def' }, { k: 'verdict', label: 'Délibération du jury' }, { k: 'enrich', label: 'Leçon de l’affaire' }],
  conseil: () => [{ k: 'intro', label: 'La situation & les sages' }, { k: 'prep', label: 'Préparation', dur: 120 }, { k: 'argue', label: 'Réponse des sages', dur: 90, each: true }, { k: 'enrich', label: 'Pour aller plus loin' }],
};
const CARDS = {
  salomon: { name: 'Salomon', icon: '⚖️', desc: 'Double argument : la prochaine attribution de points de l’équipe compte double.' },
  paul:    { name: 'Paul',    icon: '✉️', desc: 'Contre-argument : l’équipe obtient 30 secondes de réplique supplémentaire.' },
  esther:  { name: 'Esther',  icon: '👑', desc: 'Bonus courage : +25 points immédiats.' },
  daniel:  { name: 'Daniel',  icon: '🦁', desc: 'Défi : une équipe adverse devra citer une référence biblique pour valider sa prochaine réponse.' },
};
const AWARDS = [
  { stat: 'ref', icon: '🔎', name: 'Le Béréen', desc: 'Le plus de références bibliques' },
  { stat: 'arg', icon: '🗣️', name: 'Voix de Nathan', desc: 'Les arguments les plus solides' },
  { stat: 'respect', icon: '🤝', name: 'Cœur de Barnabas', desc: 'Le plus grand respect des autres' },
  { stat: 'buzz', icon: '⚡', name: 'Réponse éclair', desc: 'Le plus de bonnes réponses au buzzer' },
  { stat: 'char', icon: '🎭', name: 'Sagesse de Salomon', desc: 'Les sages les plus fidèles' },
  { stat: 'refut', icon: '⚔️', name: 'Défenseur de la foi', desc: 'Les meilleures réfutations' },
];
const RANKS = [{ xp: 0, name: 'Disciple', icon: '🌱' }, { xp: 200, name: 'Étudiant des Écritures', icon: '📖' }, { xp: 600, name: 'Défenseur de la Foi', icon: '⚔️' }, { xp: 1200, name: 'Apologète', icon: '🏛️' }, { xp: 2000, name: 'Sage d’Israël', icon: '👑' }];
const rankOf = xp => RANKS.filter(r => xp >= r.xp).pop();
const BADGES = [
  { id: 'first', icon: '🌟', name: 'Premier pas', desc: 'Remporter un premier combat', test: p => p.wins >= 1 },
  { id: 'genese', icon: '🌍', name: 'Expert Genèse', desc: 'Vaincre le monde Genèse', test: p => p.worlds.genese?.won },
  { id: 'exode', icon: '🏜️', name: 'Libérateur', desc: 'Vaincre Exode & Conquête', test: p => p.worlds.exode?.won },
  { id: 'rois', icon: '🪨', name: 'Tombeur de géants', desc: 'Vaincre Juges & Rois', test: p => p.worlds.rois?.won },
  { id: 'prophetes', icon: '🦁', name: 'Maître des Prophètes', desc: 'Vaincre le monde des Prophètes', test: p => p.worlds.prophetes?.won },
  { id: 'evangiles', icon: '✝️', name: 'Connaisseur des Évangiles', desc: 'Vaincre Vie de Jésus', test: p => p.worlds.evangiles?.won },
  { id: 'actes', icon: '🕊️', name: 'Témoin fidèle', desc: 'Vaincre Actes & Apocalypse', test: p => p.worlds.actes?.won },
  { id: 'champion', icon: '🏆', name: 'Champion Biblique', desc: 'Vaincre tous les mondes de l’aventure', test: p => WORLDS.every(w => p.worlds[w.id]?.won) },
  { id: 'perfect', icon: '💎', name: 'Sans faute', desc: 'Gagner un combat sans perdre de PV', test: p => p.perfect >= 1 },
  { id: 'lion', icon: '🦁', name: 'Lion de Juda', desc: '10 combats remportés', test: p => p.wins >= 10 },
  { id: 'berean', icon: '🔎', name: 'Le Béréen', desc: '100 bonnes réponses', test: p => p.correct >= 100 },
  { id: 'daily', icon: '🔥', name: 'Fidèle au poste', desc: 'Réussir 3 défis du jour', test: p => p.dailyDone >= 3 },
  { id: 'thinker', icon: '💭', name: 'Penseur', desc: 'Répondre à 5 débats du jour', test: p => p.reflections >= 5 },
];
const SHOP = [['🦁', 0], ['📖', 0], ['🕊️', 0], ['👑', 50], ['🐑', 50], ['🌾', 80], ['🔥', 80], ['⚔️', 100], ['🏛️', 120], ['🌈', 150], ['🎺', 180], ['🛡️', 250], ['⛵', 250], ['🌟', 300]];

/* ================= Sons (Web Audio, sans fichier) ================= */
let actx = null;
function tone(freq, dur, type = 'sine', vol = .14, delay = 0) {
  if (!settings.sound) return;
  try {
    actx = actx || new (window.AudioContext || window.webkitAudioContext)();
    const t = actx.currentTime + delay, o = actx.createOscillator(), g = actx.createGain();
    o.type = type; o.frequency.setValueAtTime(freq, t);
    g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.001, t + dur);
    o.connect(g).connect(actx.destination); o.start(t); o.stop(t + dur + .02);
  } catch (e) { }
}
const SFX = {
  buzz() { tone(330, .12, 'square', .12); tone(660, .3, 'square', .1, .1); },
  good() { [523, 659, 784, 1047].forEach((f, i) => tone(f, .2, 'triangle', .15, i * .08)); },
  bad() { tone(220, .3, 'sawtooth', .1); tone(150, .45, 'sawtooth', .08, .15); },
  tick() { tone(880, .05, 'sine', .07); },
  end() { tone(392, .25, 'square', .1); tone(262, .5, 'square', .1, .22); },
  coin() { tone(988, .08, 'square', .06); tone(1319, .22, 'square', .06, .08); },
  fanfare() { [523, 523, 523, 659, 784, 659, 784, 1047].forEach((f, i) => tone(f, .24, 'triangle', .14, i * .15)); },
};

/* ================= Chronomètre ================= */
const timer = {
  total: 0, left: 0, running: false, label: '', id: null, last: 0, onEnd: null,
  set(sec, label = '', onEnd = null) { this.stop(); this.total = sec; this.left = sec; this.label = label; this.onEnd = onEnd; this.paint(); if (typeof NET !== 'undefined') NET.sync(); },
  start() { if (this.left <= 0 || this.running) return; this.running = true; this.last = performance.now(); this.id = setInterval(() => this.tick(), 100); this.paint(); if (typeof NET !== 'undefined') NET.sync(); },
  stop() { const was = this.running; clearInterval(this.id); this.id = null; this.running = false; this.paint(); if (was) { if (typeof NET !== 'undefined') NET.sync(); } },
  toggle() { this.running ? this.stop() : this.start(); },
  add(s) { this.left += s; this.total = Math.max(this.total, this.left); this.paint(); if (typeof NET !== 'undefined') NET.sync(); },
  reset() { this.stop(); this.left = this.total; this.paint(); if (typeof NET !== 'undefined') NET.sync(); },
  tick() {
    const now = performance.now(), prev = Math.ceil(this.left);
    this.left = Math.max(0, this.left - (now - this.last) / 1000); this.last = now;
    const s = Math.ceil(this.left);
    if (s !== prev && s <= 5 && s > 0) SFX.tick();
    if (this.left <= 0) { this.stop(); SFX.end(); const cb = this.onEnd; if (cb) cb(); }
    this.paint();
  },
  paint() {
    $$('[data-timer]').forEach(el => {
      el.classList.toggle('idle', this.total <= 0);
      el.classList.toggle('warn', this.running && this.left <= 10);
      el.classList.toggle('done', this.total > 0 && this.left <= 0);
      const v = $('.t-val', el); if (v) v.textContent = fmtTime(this.left);
      const l = $('.t-label', el); if (l) l.textContent = this.label;
      const b = $('.t-bar i', el); if (b) b.style.width = (this.total ? this.left / this.total * 100 : 0) + '%';
      const t = $('[data-act="tToggle"]', el); if (t) t.textContent = this.running ? '⏸' : '▶';
    });
  },
};
const timerHTML = (btns = true) => `<div class="timer idle" data-timer><div class="t-row"><span class="t-label"></span><span class="t-val">0:00</span>${btns ? `<div class="t-btns"><button data-act="tToggle" title="Démarrer / pause (Espace)">▶</button><button data-act="tAdd" title="Ajouter 30 secondes">+30 s</button><button data-act="tReset" title="Recommencer">↺</button></div>` : ''}</div><div class="t-bar"><i></i></div></div>`;

/* ================= UI : toast, modale, confettis ================= */
function toast(msg) { const t = $('#toast'); t.textContent = msg; t.classList.add('show'); clearTimeout(t._h); t._h = setTimeout(() => t.classList.remove('show'), 2800); }
function openModal(html) { const m = $('#modal'); m.innerHTML = `<div class="card">${html}</div>`; m.hidden = false; }
// Saisie dans une fenêtre intégrée (prompt() est bloqué dans certains navigateurs et applications)
function askText(title, value, max, cb, opts = {}) {
  openModal(`<h2 style="margin-top:0">${esc(title)}</h2><input id="ask-in" class="input" value="${esc(value || '')}" maxlength="${max}" ${opts.numeric ? 'inputmode="numeric"' : ''} placeholder="${esc(opts.ph || '')}"><div class="row" style="margin-top:14px;justify-content:flex-end"><button class="btn ghost" data-act="closeModal">Annuler</button><button class="btn gold" data-act="askOk">Valider</button></div>`);
  askText.cb = cb; const el = $('#ask-in'); el.focus(); el.select();
}
function closeModal() { const m = $('#modal'); m.hidden = true; m.innerHTML = ''; }
const confetti = {
  parts: [], run: false,
  start(n = 200) {
    const c = $('#confetti'); c.width = innerWidth; c.height = innerHeight;
    const cols = ['#F4B400', '#FFD15C', '#2F5BEA', '#ffffff', '#22B07D', '#E0559B', '#F2643A'];
    for (let i = 0; i < n; i++) this.parts.push({ x: Math.random() * c.width, y: -20 - Math.random() * c.height * .6, vx: (Math.random() - .5) * 4, vy: 2 + Math.random() * 4, r: 5 + Math.random() * 7, a: Math.random() * 6, va: (Math.random() - .5) * .3, c: cols[i % cols.length] });
    if (!this.run) { this.run = true; this.loop(); }
  },
  loop() {
    const c = $('#confetti'), x = c.getContext('2d');
    x.clearRect(0, 0, c.width, c.height);
    this.parts = this.parts.filter(p => p.y < c.height + 20);
    for (const p of this.parts) { p.x += p.vx; p.y += p.vy; p.vy += .03; p.a += p.va; x.save(); x.translate(p.x, p.y); x.rotate(p.a); x.fillStyle = p.c; x.fillRect(-p.r / 2, -p.r / 4, p.r, p.r / 2); x.restore(); }
    if (this.parts.length) requestAnimationFrame(() => this.loop()); else { this.run = false; x.clearRect(0, 0, c.width, c.height); }
  },
};

/* ================= Contenus ================= */
const poolOf = type => ({ debat: DEBATS.concat(custom.debat), dilemme: DILEMMES.concat(custom.dilemme), tribunal: TRIBUNAL, conseil: CONSEIL, verset: VERSETS.concat(custom.verset || []) }[type] || []);
const getItem = (type, id) => poolOf(type).find(x => x.id === id) || poolOf(type)[0];
const teamColor = i => game.teams[i].color;

function pickItem(type) {
  if (game.forced && game.forced.type === type && !game.used.includes(game.forced.id) && poolOf(type).some(x => x.id === game.forced.id)) {
    game.used.push(game.forced.id); return game.forced.id;
  }
  // Sujets préparés par l'animateur, dans l'ordre choisi
  const planned = ((game.plan || {})[type] || []).find(id => !game.used.includes(id) && poolOf(type).some(x => x.id === id));
  if (planned) { game.used.push(planned); return planned; }
  // Sinon : sujets adaptés à la tranche d'âge, puis aux contextes choisis (école, travail, réseaux…)
  const fitA = poolOf(type).filter(x => fitsAge(x, game.age)), fitC = fitA.filter(x => fitsCtx(x, game.ctx));
  const all = fitC.length ? fitC : fitA.length ? fitA : poolOf(type), fresh = all.filter(x => !game.used.includes(x.id));
  const it = rand(fresh.length ? fresh : all); game.used.push(it.id); return it.id;
}
function pickVerses(n) { const ids = []; for (let i = 0; i < n; i++) ids.push(pickItem('verset')); return ids; }
function pickQuestions(n, exclude = []) {
  // 1) questions préparées par l'animateur, dans l'ordre
  const planned = ((game.plan || {}).quiz || []).map(id => QBYID[id]).filter(q => q && !game.used.includes(q.id) && !exclude.includes(q.id));
  const picked = planned.slice(0, n);
  // 2) puis UNIQUEMENT les questions du filtre (partie, livres, périodes, thèmes, passages), adaptées à l'âge
  let base = QUESTIONS.filter(q => qMatch(q, game.qf) && sensOk(q, game.age) && !picked.includes(q));
  if (!base.length && !picked.length) { base = QUESTIONS.filter(q => sensOk(q, game.age)); toast('⚠️ Aucune question ne correspond au filtre : questions de toute la Bible'); }
  const lv = ageLevels(game.age, game.diff), okDiff = q => lv.includes(q.d), dist = q => Math.min(...lv.map(l => Math.abs(l - q.d)));
  const notUsed = q => !game.used.includes(q.id) && !exclude.includes(q.id);
  let pool = shuffle(base.filter(q => okDiff(q) && notUsed(q)));
  if (picked.length + pool.length < n) pool = pool.concat(shuffle(base.filter(q => !okDiff(q) && notUsed(q))).sort((a, b) => dist(a) - dist(b)));
  if (picked.length + pool.length < n) pool = pool.concat(shuffle(base.filter(q => !pool.includes(q) && !exclude.includes(q.id))));
  const out = picked.concat(pool.slice(0, n - picked.length)); out.forEach(q => game.used.push(q.id)); return out;
}

/* ================= Partie multijoueur ================= */
const SOLO_EMOJI = ['🦁', '👑', '🌾', '🔥', '⚔️', '🐑', '🕊️', '📖', '⭐', '🌈', '🛡️', '🎺', '⛵', '🌿', '💎', '🏹', '🗝️', '🍇', '🐟', '🌻'];
const SOLO_COLORS = ['#F4B400', '#E0559B', '#22B07D', '#F2643A', '#4C7DFF', '#9B6BFF', '#14B8C4', '#E85D75', '#8BC34A', '#FF9F1C', '#5C7CFA', '#C084FC'];
const isSolo = () => !!game && game.mode === 'solo';
const who = t => (isSolo() ? '' : 'Équipe ') + t.name;
function newEntry(id, name, emoji, color) { return { id, name, emoji, color, score: 0, players: [], cards: { salomon: true, paul: true, esther: true, daniel: true }, double: false, stats: {} }; }
// Mode individuel : chaque joueur est une « entrée » du classement (comme une équipe d'une personne)
function addSoloPlayer(name) {
  name = String(name || '').trim().slice(0, 30); if (!name) return -1;
  if (isFull(game.teams.length)) { toast('Nombre maximum de joueurs atteint'); return -1; }
  let nm = name, k = 2; while (game.teams.some(t => t.name === nm)) nm = name + ' ' + (k++);
  const i = game.teams.length, e = newEntry('p' + Date.now().toString(36) + i, nm, SOLO_EMOJI[i % SOLO_EMOJI.length], SOLO_COLORS[i % SOLO_COLORS.length]);
  e.players = [nm]; game.teams.push(e); return i;
}
const charOf = (r, i) => r.chars[i] || (r.chars[i] = rand(CHARACTERS).id);
function newGame(d, forced = null) {
  return {
    name: d.name.trim() || 'Salle BibleTalk', host: d.host.trim(), code: String(Math.floor(100000 + Math.random() * 900000)),
    age: d.age || 'mix', cat: d.cat, qf: JSON.parse(JSON.stringify(d.qf || { part: 'all', books: [], periods: [], themes: [], passages: '' })), plan: JSON.parse(JSON.stringify(d.plan || {})), ctx: [...(d.ctx || [])], diff: d.diff, time: d.time, nq: d.nq, nv: d.nv, max: d.max, opts: { ...d.opts },
    mode: d.mode === 'solo' ? 'solo' : 'team',
    teams: d.mode === 'solo' ? [] : d.teams.slice(0, maxTeams(d.rounds)).map(id => { const T = TEAMS.find(t => t.id === id); return newEntry(id, T.name, T.emoji, T.color); }),
    rounds: [...d.rounds], forced, members: {}, ri: -1, round: null, used: [], undo: [], log: [], banner: '', over: false, saved: false, created: Date.now(),
  };
}
function makeRound(type) {
  const n = game.teams.length;
  const r = { type, p: 0, sub: 0, state: 'ready', locked: [], buzz: null, buzzLeft: 0, votes: {}, choices: {}, given: {}, crit: {} };
  if (type === 'quiz') { r.qs = pickQuestions(game.nq).map(q => ({ id: q.id, order: qOrder(game.age) })); r.qi = 0; }
  else if (type === 'verset') { r.vs = pickVerses(game.nv); r.qi = 0; }
  else r.item = pickItem(type);
  if (type === 'tribunal') {
    if (isSolo()) { const idx = shuffle(game.teams.map((t, i) => i)); r.acc = idx[0]; r.def = idx[1]; }
    else { const k = game.rounds.slice(0, game.ri).filter(t => t === 'tribunal').length; r.acc = k % n; r.def = (k + 1) % n; }
  }
  if (type === 'conseil') { const ch = shuffle(CHARACTERS.map(c => c.id)); r.chars = game.teams.map((t, i) => ch[i % ch.length]); }
  if (PHASES[type]) r.phases = PHASES[type]();
  // En individuel, pas de tour de parole par joueur : prises de parole libres
  if (r.phases && isSolo()) r.phases = r.phases.map(ph => ph.each ? { k: ph.k, label: ph.label + ' — prises de parole libres', dur: 180 } : ph);
  return r;
}
function phaseTeam(r, ph) { if (ph.each) return r.sub; if (ph.role) return r[ph.role]; return null; }
function enterPhase() {
  const r = game.round;
  if (!r.phases) { timer.set(0); return; }
  const ph = r.phases[r.p], ti = phaseTeam(r, ph);
  if (ph.dur) { timer.set(ph.dur, ph.label + (ti != null ? ' — ' + game.teams[ti].name : '')); timer.start(); }
  else timer.set(0);
}
function startGame() {
  game.ri = 0; game.round = makeRound(game.rounds[0]); game.started = true;
  go('game'); enterPhase(); render();
}
function nextRound() {
  timer.stop();
  if (game.ri < game.rounds.length - 1) { game.ri++; game.round = makeRound(game.rounds[game.ri]); game.banner = ''; enterPhase(); render(); }
  else endGame();
}
function endGame() {
  timer.set(0); game.over = true;
  if (!game.saved) {
    game.saved = true;
    const ranked = [...game.teams].sort((a, b) => b.score - a.score);
    history.unshift({ date: Date.now(), name: game.name, teams: ranked.map(t => ({ id: t.id, name: t.name, emoji: t.emoji, score: t.score })) });
    history = history.slice(0, 60); store.set('history', history);
  }
  go('end'); SFX.fanfare(); confetti.start(260);
}
function award(ti, pts, stat, label) {
  const t = game.teams[ti]; let p = pts, dbl = false;
  if (p > 0 && t.double) { p *= 2; t.double = false; dbl = true; }
  t.score += p;
  if (stat) t.stats[stat] = (t.stats[stat] || 0) + 1;
  game.undo.push({ ti, p, stat, dbl });
  game.log.unshift(`${t.emoji} ${t.name} ${p >= 0 ? '+' : ''}${p} · ${label}${dbl ? ' (×2 Salomon)' : ''}`);
  game.log = game.log.slice(0, 30);
  game.flash = { ti, p };
  if (p > 0) SFX.coin();
  render();
}
function undo() {
  const u = game.undo.pop(); if (!u) return;
  const t = game.teams[u.ti]; t.score -= u.p;
  if (u.stat && t.stats[u.stat]) t.stats[u.stat]--;
  if (u.dbl) t.double = true;
  game.log.unshift(`↶ Annulé : ${t.name} ${u.p >= 0 ? '−' : '+'}${Math.abs(u.p)}`);
  render();
}

/* --- Quiz & verset (buzzer) --- */
// Temps de réponse adapté à l'âge (plus long pour les enfants)
const qTime = () => Math.round(game.time * ageOf(game.age).time);
// Points du quiz (plus modestes, comparables aux autres manches)
const QPTS = { classic: 20, ranks: [20, 15, 10, 5] };
const HINT_COST = [0, 5, 10];   // indices en partie : le 1er est gratuit, puis −5 et −10 points (3 maximum)
const isRace = () => !!(game && game.opts.speed); // « rapidité » : tout le monde peut répondre, points selon l'ordre
const ordLabel = i => i === 0 ? '1re' : (i + 1) + 'e';
// Temps de lecture avant l'ouverture des buzzers (évite de buzzer sans avoir lu)
function readSeconds(r) {
  const o = game.opts.read == null ? 'auto' : game.opts.read;
  if (o !== 'auto') return Number(o) || 0;
  let words;
  if (r.type === 'quiz') { const cur = r.qs[r.qi], q = QBYID[cur.id]; words = (q.q + ' ' + cur.order.map(i => q.a[i]).join(' ')).split(/\s+/).length; }
  else words = getItem('verset', r.vs[r.qi]).t.split(/\s+/).length;
  return Math.min(15, Math.max(3, Math.round((2 + words / 4) * ageOf(game.age).time)));
}
function resetQ(r) { r.locked = []; r.buzz = null; r.wrong = []; r.answers = {}; r.order = []; r.results = null; r.hint = { n: 0, ref: false, elim: [] }; r.crit = {}; }
function launchQ() {
  const r = game.round; resetQ(r);
  const rs = readSeconds(r);
  if (rs > 0) { r.state = 'reading'; timer.set(rs, '📖 Lecture — buzzers fermés', () => { if (game.round === r && r.state === 'reading') openBuzzers(); }); timer.start(); render(); }
  else openBuzzers();
}
function openBuzzers() {
  const r = game.round; if (!r || (r.state !== 'reading' && r.state !== 'ready')) return;
  r.state = 'open';
  const dur = r.type === 'verset' ? Math.max(45, qTime()) : qTime();
  timer.set(dur, r.type === 'verset' ? 'Trouvez la référence' : 'Temps de réponse', () => { if (game.round === r && r.state === 'open') endQuestion(); });
  timer.start(); render();
}
function endQuestion() { const r = game.round; if (r.type === 'quiz' && isRace()) return revealRace(); r.state = 'timeout'; render(); }
function buzz(ti, who = null) {
  const r = game.round;
  if (!r || r.state !== 'open' || r.locked.includes(ti)) return;
  r.state = 'buzzed'; r.buzz = ti; r.buzzName = who; r.buzzLeft = timer.left; timer.stop(); SFX.buzz(); render();
}
// Après avoir buzzé, le joueur choisit sa réponse (écran, touches A à D ou téléphone)
function pickAnswer(k, ti = null) {
  const r = game.round; if (!r || r.type !== 'quiz' || r.state !== 'buzzed') return;
  if (ti != null && ti !== r.buzz) return;
  const cur = r.qs[r.qi], h = r.hint || { elim: [] };
  if (!(k >= 0 && k < cur.order.length) || r.wrong.includes(k) || h.elim.includes(k)) return;
  const ok = cur.order[k] === 0;
  if (isRace()) return recordRace(r.buzz, { k, ok });
  if (!ok) { r.wrong.push(k); toast(`✖ ${'ABCD'[k]} — ${QBYID[cur.id].a[cur.order[k]]} : mauvaise réponse`); }
  judge(ok);
}
// Mode rapidité : chaque équipe répond à son tour, la réponse reste secrète jusqu'à la fin
function recordRace(ti, ans) {
  const r = game.round, t = game.teams[ti];
  r.answers[ti] = ans; r.order.push(ti); r.locked.push(ti); r.buzz = null;
  game.log.unshift(`${t.emoji} ${t.name} · réponse enregistrée`);
  if (r.locked.length >= game.teams.length || timer.left <= 0) revealRace();
  else { r.state = 'open'; timer.start(); render(); }
}
function revealRace() {
  const r = game.round; timer.stop();
  let rank = 0;
  r.results = r.order.map(ti => { const a = r.answers[ti]; let pts = 0, pos = null; if (a.ok) { pos = rank; pts = QPTS.ranks[Math.min(rank, QPTS.ranks.length - 1)]; rank++; } return { ti, k: a.k, ok: a.ok, pts, pos }; });
  r.state = 'revealed'; r.buzz = null;
  if (rank) SFX.good(); else SFX.bad();
  r.results.forEach(x => { if (x.pts) award(x.ti, x.pts, 'buzz', `Bonne réponse (${ordLabel(x.pos)})`); });
  render();
}
function judge(ok) {
  const r = game.round, ti = r.buzz; if (ti == null) return;
  if (r.type === 'quiz' && isRace()) return recordRace(ti, { k: null, ok, oral: true });
  if (ok) {
    SFX.good(); r.state = 'revealed';
    award(ti, QPTS.classic, 'buzz', 'Bonne réponse');
  } else {
    SFX.bad(); r.locked.push(ti); r.buzz = null;
    game.log.unshift(`${game.teams[ti].emoji} ${game.teams[ti].name} · mauvaise réponse`);
    if (r.locked.length >= game.teams.length || timer.left <= 0) endQuestion();
    else { r.state = 'open'; timer.start(); render(); }
  }
}
// Indices : 1) le livre et le chapitre, 2) et 3) une mauvaise réponse retirée — le 1er est gratuit
const hintRefText = q => { const p = parseRef(q.r); return p ? `Cherche dans ${BOOKS_FR[p.b - 1]}, chapitre ${p.c}` : ''; };
function hintInfo(cur, h, wrong = []) {
  const q = QBYID[cur.id], wrongLeft = cur.order.map((_, k) => k).filter(k => cur.order[k] !== 0 && !h.elim.includes(k) && !wrong.includes(k));
  const canRef = !h.ref && !!parseRef(q.r), canElim = wrongLeft.length > 1;
  return { avail: h.n < 3 && (canRef || canElim), canRef, wrongLeft };
}
function applyHint(cur, h, wrong) {
  const hi = hintInfo(cur, h, wrong); if (!hi.avail) return false;
  if (hi.canRef) h.ref = true; else h.elim.push(rand(hi.wrongLeft));
  h.n++; return true;
}
function useHint(ti = null) {
  const r = game.round; if (!r || r.type !== 'quiz' || r.state !== 'buzzed' || game.opts.hints === false) return;
  if (ti != null && ti !== r.buzz) return;
  const cur = r.qs[r.qi], cost = HINT_COST[r.hint.n] || 0;
  if (!hintInfo(cur, r.hint, r.wrong).avail) return toast('Plus d’indice possible pour cette question');
  applyHint(cur, r.hint, r.wrong);
  if (cost) award(r.buzz, -cost, null, `Indice n°${r.hint.n}`); else { toast('💡 Indice gratuit'); render(); }
}
const hintBtn = (r) => { if (game.opts.hints === false || r.type !== 'quiz') return ''; const h = r.hint, ok = hintInfo(r.qs[r.qi], h, r.wrong).avail, c = HINT_COST[h.n] || 0; return `<button class="btn ghost" data-act="hint" ${ok ? '' : 'disabled'}>💡 Indice ${ok ? (c ? `(−${c} pts)` : '(gratuit)') : ''} <small>${h.n}/3</small></button>`; };
function nextQ() {
  const r = game.round, len = r.type === 'quiz' ? r.qs.length : r.vs.length;
  if (r.qi < len - 1) { r.qi++; r.state = 'ready'; resetQ(r); timer.set(0); render(); }
  else nextRound();
}
function swapItem() {
  const r = game.round;
  if (r.type === 'quiz') { const q = pickQuestions(1, r.qs.map(x => x.id))[0]; if (q) r.qs[r.qi] = { id: q.id, order: qOrder(game.age) }; r.state = 'ready'; timer.set(0); }
  else if (r.type === 'verset') { r.vs[r.qi] = pickItem('verset'); r.state = 'ready'; timer.set(0); }
  else { r.item = pickItem(r.type); r.p = 0; r.sub = 0; r.votes = {}; r.choices = {}; r.given = {}; enterPhase(); }
  toast('🔀 Nouveau sujet tiré'); render();
}
function stepPhase(dir) {
  const r = game.round, ph = r.phases[r.p], n = game.teams.length;
  if (dir > 0) {
    if (ph.each && r.sub < n - 1) r.sub++;
    else if (r.p < r.phases.length - 1) { r.p++; r.sub = 0; }
    else return nextRound();
  } else {
    if (ph.each && r.sub > 0) r.sub--;
    else if (r.p > 0) { r.p--; r.sub = r.phases[r.p].each ? n - 1 : 0; }
  }
  enterPhase(); render();
}

/* ================= Vues ================= */
const VIEWS = {};

VIEWS.home = () => {
  const rk = rankOf(P.xp), lvl = Math.floor(P.xp / 100) + 1, dw = dailyWorld(), dl = dailyState();
  const dd = DEBATS.filter(x => fitsAge(x, P.age)), dpool = dd.length ? dd : DEBATS, d = dpool[dayIndex() % dpool.length], voted = P.dotd.date === todayKey() ? P.dotd.vote : null;
  return `
  ${game && game.started && !game.over ? `<div class="card resume"><span style="font-size:26px">🎮</span><div><b>Partie en cours : ${esc(game.name)}</b><div class="soft">Manche ${game.ri + 1} / ${game.rounds.length} · ${TYPES[game.round.type].name}</div></div><span class="sp"></span><button class="btn gold" data-act="go" data-v="game">Reprendre</button></div>` : ''}
  <section class="hero">
    <div class="hero-text">
      <span class="eyebrow">BibleTalk Arena</span>
      <h1>La foi se <em>réfléchit</em>, se <em>partage</em> et se <em>défend</em>.</h1>
      <p>Quiz au buzzer, débats, dilemmes et versets mystère pour animer votre groupe de jeunes. Choisissez une partie toute prête et c’est parti.</p>
      <div class="row" style="margin-top:18px">
        <button class="btn gold big" data-act="go" data-v="create">⚡ Partie de groupe</button>
        <button class="btn big" data-act="go" data-v="map">🗺️ Aventure solo</button>
        <button class="btn big ghost" data-act="joinPrompt">📱 Rejoindre une salle</button>
      </div>
    </div>
    <div class="card player-card">
      <div class="pc-top"><div class="avatar">${P.avatar}</div><div><b>${esc(P.name)}</b><span class="tag">${rk.icon} ${rk.name}</span></div><span class="sp"></span><button class="icon-btn" data-act="go" data-v="profile" title="Profil">✏️</button></div>
      <div><div class="row" style="justify-content:space-between;margin-bottom:6px"><b>Niveau ${lvl}</b><span class="soft">${P.xp % 100} / 100 XP</span></div><div class="xp"><i style="width:${P.xp % 100}%"></i></div></div>
      <div class="stats"><div class="stat"><b>${P.xp}</b><span>XP</span></div><div class="stat"><b>🪙 ${P.gold}</b><span>Pièces d’or</span></div><div class="stat"><b>${P.badges.length}</b><span>Badges</span></div></div>
    </div>
  </section>

  <div class="grid2" style="margin-top:20px">
    <div class="card daily">
      <h3>🎯 Défi du jour</h3>
      <p style="margin:0">Réussis <b>5 bonnes réponses</b> dans le monde <b>${dw.icon} ${dw.name}</b>.</p>
      <div class="progress-line">${[0, 1, 2, 3, 4].map(i => `<i class="${i < dl.count ? 'on' : ''}"></i>`).join('')}</div>
      <div class="row">${dl.done ? '<span class="tag">✅ Défi réussi · +50 XP</span>' : `<button class="btn blue" data-act="battle" data-w="${dw.id}">⚔️ Relever le défi</button><span class="soft">Récompense : ⭐ 50 XP</span>`}</div>
    </div>
    <div class="card dotd">
      <h3>🎤 Débat du jour <span class="tag" style="margin-left:auto">${esc(d.theme)}</span></h3>
      <div class="q">${esc(d.q)}</div>
      <div class="vote3">${['Oui', 'Non', 'Cela dépend'].map((l, i) => `<button class="${voted === i ? 'on' : ''}" data-act="dotd" data-i="${i}">${['✅', '❌', '🤔'][i]} ${l}</button>`).join('')}</div>
      ${voted != null ? `<div style="margin-top:14px"><p class="soft" style="margin:0 0 8px">Pas de bonne ou mauvaise réponse : voici des textes pour enrichir ta réflexion.</p>${d.refs.map(([r, n]) => `<div style="margin:4px 0">${refLink(r)} — <span class="soft">${esc(n)}</span></div>`).join('')}</div>` : ''}
    </div>
  </div>`;
};

const PRESETS = [
  { id: 'soiree', icon: '🎉', name: 'Soirée jeunesse', desc: 'Quiz, débat et versets mystère', rounds: ['quiz', 'debat', 'verset'], nq: 8, nv: 3 },
  { id: 'express', icon: '⚡', name: 'Quiz express', desc: '10 questions au buzzer', rounds: ['quiz'], nq: 10 },
  { id: 'reflexion', icon: '💬', name: 'Débats & réflexion', desc: 'Débat, dilemme et conseil des sages', rounds: ['debat', 'dilemme', 'conseil'] },
  { id: 'camp', icon: '🏕️', name: 'Grand jeu', desc: 'Les 6 manches, pour un camp ou une longue soirée', rounds: ['quiz', 'debat', 'dilemme', 'tribunal', 'conseil', 'verset'], nq: 8, nv: 3 },
];
const presetMinutes = p => { const g = { ...draft, nq: p.nq || draft.nq, nv: p.nv || draft.nv }; return p.rounds.reduce((s, t) => s + TYPES[t].est(g), 0); };
const quickStartHTML = d => `<div class="card quick">
    <h3 style="margin-top:0">⚡ Démarrage rapide <small class="soft" style="font-weight:400">— 1 clic et la salle est prête</small></h3>
    <div class="field" style="margin-bottom:12px"><span class="lbl">🎂 Pour qui ?</span><div class="chips">${AGES.map(a => `<button class="chip ${d.age === a.id ? 'on' : ''}" data-act="draft" data-k="age" data-val="${a.id}">${a.icon} ${a.name}</button>`).join('')}</div></div>
    <div class="presets">${PRESETS.map(p => `<button class="preset" data-act="preset" data-id="${p.id}"><span class="p-icon">${p.icon}</span><b>${p.name}</b><span class="soft">${p.desc}</span><small>${p.rounds.map(t => TYPES[t].icon).join(' ')} · ≈ ${presetMinutes(p)} min</small></button>`).join('')}</div>
  </div>`;

VIEWS.create = () => {
  const d = draft, est = d.rounds.reduce((s, t) => s + TYPES[t].est(d), 0);
  return `
  <div class="page-head"><span class="eyebrow">Multijoueur local</span><h1>⚔️ Création de salle</h1><p>Un seul écran projeté, des équipes qui buzzent au clavier ou à l’écran, et vous aux commandes. Aucune connexion Internet nécessaire.</p></div>
  ${game && game.started && !game.over ? `<div class="card resume"><span>⚠️</span><div class="soft">Une partie est en cours (<b>${esc(game.name)}</b>). Créer une nouvelle salle la remplacera.</div><span class="sp"></span><button class="btn small" data-act="go" data-v="game">Reprendre</button></div>` : ''}
  ${quickStartHTML(d)}
  ${sessionsHTML()}
  <div class="create">
    <div class="card">
      <div class="grid2">
        <div class="field"><label for="f-name">Nom de la salle</label><input id="f-name" class="input" data-draft="name" value="${esc(d.name)}" maxlength="60" placeholder="Tournoi Jeunesse"></div>
        <div class="field"><label for="f-host">👤 Animateur</label><input id="f-host" class="input" data-draft="host" value="${esc(d.host)}" maxlength="40" placeholder="Votre prénom"></div>
      </div>
      <details class="adv"${d.adv ? ' open' : ''}><summary>⚙️ Personnaliser la partie <small>— manches, âge, questions, équipes, options…</small></summary>
      <div class="field"><span class="lbl">🔥 Manches <small>— cliquez dans l’ordre souhaité</small></span>
        <div class="mode-pick">${Object.entries(TYPES).map(([k, t]) => { const i = d.rounds.indexOf(k); return `<button class="${i >= 0 ? 'on' : ''}" data-act="draftRound" data-t="${k}">${i >= 0 ? `<span class="ord">${i + 1}</span>` : ''}<span style="font-size:22px">${t.icon}</span><b>${t.name}</b><small>≈ ${t.est({ ...d })} min · 👥 max ${TEAM_MAX[k]} équipes</small></button>`; }).join('')}</div>
      </div>
      <div class="field"><span class="lbl">🎂 Tranche d’âge <small>— les questions, les sujets et le temps de réponse s’adaptent</small></span><div class="chips">${AGES.map(a => `<button class="chip ${d.age === a.id ? 'on' : ''}" data-act="draft" data-k="age" data-val="${a.id}">${a.icon} ${a.name}</button>`).join('')}</div><p class="soft" style="margin:8px 0 0">${esc(ageOf(d.age).desc)}</p></div>
      ${qfFieldHTML(d)}
      <div class="field"><span class="lbl">🎯 Difficulté</span><div class="chips">${[['debutant', '🟢 Débutant'], ['inter', '🟡 Intermédiaire'], ['expert', '🔴 Expert']].map(([k, l]) => `<button class="chip ${d.diff === k ? 'on' : ''}" data-act="draft" data-k="diff" data-val="${k}">${l}</button>`).join('')}</div></div>
      <div class="grid2">
        <div class="field"><span class="lbl">⏱ Temps par question</span><div class="chips">${[15, 30, 45, 60].map(s => `<button class="chip ${d.time === s ? 'on' : ''}" data-act="draft" data-k="time" data-val="${s}" data-num="1">${s} s</button>`).join('')}</div></div>
        <div class="field"><span class="lbl">❓ Questions par quiz</span><div class="chips">${[5, 8, 10, 15].map(s => `<button class="chip ${d.nq === s ? 'on' : ''}" data-act="draft" data-k="nq" data-val="${s}" data-num="1">${s}</button>`).join('')}</div></div>
      </div>
      <div class="field"><span class="lbl">🎮 Mode de jeu</span><div class="chips"><button class="chip ${d.mode !== 'solo' ? 'on' : ''}" data-act="draft" data-k="mode" data-val="team">👥 Par équipes</button><button class="chip ${d.mode === 'solo' ? 'on' : ''}" data-act="draft" data-k="mode" data-val="solo">🙋 Individuel</button></div>
        <p class="soft" style="margin:8px 0 0">${d.mode === 'solo' ? 'Chaque joueur joue pour lui-même et a son propre score. Les joueurs rejoignent avec le QR code ou sont ajoutés à la main dans la salle.' : 'Les joueurs sont regroupés en équipes. Avec le QR code, ils sont répartis au hasard automatiquement.'}</p></div>
      ${d.mode === 'solo' ? '' : `<div class="field"><span class="lbl">👥 Équipes <small>— ${d.teams.length} choisies · de 2 à ${maxTeams(d.rounds)} avec ces manches${(() => { const m = maxTeams(d.rounds), lim = d.rounds.filter(r => TEAM_MAX[r] === m).map(r => TYPES[r].name); return lim.length && m < 9 ? ' (limite : ' + lim.join(', ') + ')' : ''; })()}</small></span>
        <div class="row" style="margin-bottom:8px"><span class="soft">Nombre d’équipes :</span>${Array.from({ length: maxTeams(d.rounds) - 1 }, (_, i) => i + 2).map(n => `<button class="chip ${d.teams.length === n ? 'on' : ''}" data-act="teamCount" data-n="${n}">${n}</button>`).join('')}<button class="chip" data-act="teamShuffle">🎲 Noms au hasard</button></div>
        <div class="chips">${TEAMS.map(t => { const i = d.teams.indexOf(t.id); return `<button class="chip team ${i >= 0 ? 'on' : ''}" style="--c:${t.color}" data-act="draftTeam" data-id="${t.id}">${t.emoji} ${t.name}${i >= 0 ? ` <kbd>${i + 1}</kbd>` : ''}</button>`; }).join('')}</div>
        <button class="toggle ${d.opts.choose ? 'on' : ''}" data-act="draftOpt" data-k="choose" style="margin-top:10px"><span class="sw"></span>Laisser les joueurs choisir leur équipe (sinon : répartition au hasard via QR code)</button></div>`}
      ${ctxFieldHTML(d)}
      ${planFieldHTML(d)}
      <div class="grid2">
        <div class="field"><span class="lbl">🔍 Versets mystère <small>— retrouver la référence d’un verset</small></span><div class="chips">${[3, 5].map(s => `<button class="chip ${d.nv === s ? 'on' : ''}" data-act="draft" data-k="nv" data-val="${s}" data-num="1">${s} versets</button>`).join('')}</div></div>
        <div class="field"><span class="lbl">👤 Nombre de joueurs</span><div class="chips">${[0, 20, 50, 100, 200].map(m => `<button class="chip ${d.max === m ? 'on' : ''}" data-act="draft" data-k="max" data-val="${m}" data-num="1">${m ? 'max ' + m : '♾️ Illimité'}</button>`).join('')}</div></div>
      </div>
      <div class="field"><span class="lbl">⚙️ Options</span>
        <div class="row" style="margin:4px 0 10px"><span class="soft">📖 Temps de lecture avant le buzzer :</span>${[['auto', 'Auto'], [0, 'Aucun'], [3, '3 s'], [5, '5 s'], [8, '8 s'], [12, '12 s']].map(([v, l]) => `<button class="chip ${String(d.opts.read == null ? 'auto' : d.opts.read) === String(v) ? 'on' : ''}" data-act="draftRead" data-v="${v}">${l}</button>`).join('')}</div>
        ${[['live', 'Classement en direct (les équipes se réordonnent)'], ['speed', 'Rapidité : après un buzz, les autres peuvent aussi buzzer et répondre (réponses secrètes ; points selon l’ordre des bonnes réponses : 20, 15, 10, 5)'], ['hints', 'Indices au quiz : le 1er gratuit, puis −5 et −10 points (3 maximum)'], ['cards', 'Cartes spéciales : Salomon, Paul, Esther, Daniel']].map(([k, l]) => `<button class="toggle ${d.opts[k] ? 'on' : ''}" data-act="draftOpt" data-k="${k}"><span class="sw"></span>${l}</button>`).join('')}
        <button class="toggle ${settings.sound ? 'on' : ''}" data-act="sound"><span class="sw"></span>Effets sonores</button>
      </div>
      </details>
    </div>
    <div class="card summary">
      <span class="eyebrow">Aperçu de la partie</span>
      <h2>${esc(d.name || 'Salle BibleTalk')}</h2>
      <ul>
        <li><span>Manches</span><b>${d.rounds.map(t => TYPES[t].icon).join(' ') || '—'}</b></li>
        <li><span>Durée estimée</span><b>≈ ${est} min</b></li>
        <li><span>Âge</span><b>${ageOf(d.age).icon} ${ageOf(d.age).short}</b></li>
        <li><span>Questions</span><b>${esc(qfSummary(d.qf))}</b></li>
        ${d.ctx.length ? `<li><span>Contextes</span><b>${d.ctx.map(c => (CONTEXTS.find(x => x.id === c) || {}).icon).join(' ')}</b></li>` : ''}
        ${Object.values(d.plan || {}).some(a => a && a.length) ? `<li><span>Préparé</span><b>${Object.keys(PLAN_TYPES).filter(t => planOf(d, t).length && d.rounds.includes(t)).map(t => PLAN_TYPES[t].split(' ')[0] + ' ' + planOf(d, t).length).join(' · ') || '—'}</b></li>` : ''}
        ${d.when ? `<li><span>Date</span><b>${esc(fmtWhen(d.when))}</b></li>` : ''}
        <li><span>Mode</span><b>${d.mode === 'solo' ? '🙋 Individuel' : '👥 ' + d.teams.map(id => TEAMS.find(t => t.id === id).emoji).join(' ')}</b></li>
        <li><span>Capacité</span><b>${capLabel(d.max)}</b></li>
      </ul>
      <button class="btn gold big" style="width:100%" data-act="createRoom">🚀 Créer la salle</button>
      <p class="soft" style="margin-bottom:0">Astuce : branchez l’ordinateur au vidéoprojecteur et activez le mode projection ⛶ pendant la partie.</p>
    </div>
  </div>`;
};

VIEWS.lobby = () => {
  if (!game) return VIEWS.create();
  const total = isSolo() ? game.teams.length : game.teams.reduce((s, t) => s + t.players.length, 0);
  return `
  <div class="lobby">
    <div class="lobby-left">
    <div class="card code-card">
      <span class="eyebrow">✨ Salle active</span>
      <h1>${esc(game.name)}</h1>
      <div class="code">${game.code.split('').map(c => `<span>${c}</span>`).join('')}</div>
      <div class="soft">Code de la salle${game.host ? ` · animée par ${esc(game.host)}` : ''}</div>
      <div class="local-note">${isSolo() ? `🙋 <b>Mode individuel.</b> Chaque joueur a son propre score. Avec le QR code, chacun buzze et vote depuis son téléphone ; sans téléphone, les 9 premiers joueurs ont une touche <kbd>1</kbd>…<kbd>9</kbd>.` : `📡 <b>Un seul écran est projeté.</b> Chaque équipe buzze avec sa touche <kbd>1</kbd> à <kbd>${game.teams.length}</kbd> du clavier, avec son bouton à l’écran ou depuis les téléphones (QR code). Essayez les touches maintenant !`}</div>
      <div class="tag" style="margin:10px 0 0">${ageOf(game.age).icon} ${ageOf(game.age).name}</div>
      <div class="rounds-list">${game.rounds.map((t, i) => `<span class="pill" style="--c:${TYPES[t].color}">${i + 1}. ${TYPES[t].icon} ${TYPES[t].name}</span>`).join('')}</div>
      <div class="row" style="justify-content:center">
        <button class="btn gold big" data-act="startGame">🚀 Lancer la partie</button>
        <button class="btn ghost" data-act="go" data-v="create">⚙️ Réglages</button>
      </div>
    </div>
    ${typeof NET !== 'undefined' ? NET.lobbyCard() : ''}
    </div>
    ${isSolo() ? soloPlayersHTML(total) : `<div class="card">
      <div class="row"><h3 style="margin:0">Joueurs connectés (${total}${game.max ? ' / ' + game.max : ''})</h3><span class="sp"></span><span class="soft">Facultatif</span></div>
      <textarea id="bulk" class="input" style="margin-top:12px" placeholder="Collez les prénoms des joueurs, un par ligne…"></textarea>
      <div class="row" style="margin-top:8px"><button class="btn small blue" data-act="distribute">🎲 Répartir au hasard dans les équipes</button><button class="btn small ghost" data-act="clearPlayers">Vider</button></div>
      <div class="teams-grid">${game.teams.map((t, i) => `
        <div class="lteam" data-lteam="${i}" style="--c:${t.color}">
          <header><span style="font-size:22px">${t.emoji}</span><b>${esc(t.name)}</b><button class="mini" data-act="renameTeam" data-ti="${i}" title="Renommer">✏️</button><kbd>${i + 1}</kbd></header>
          <div class="members">${t.players.map((p, j) => `<span class="mchip">${typeof NET !== 'undefined' && NET.isPhone(i, p) ? '📱' : '✅'} ${esc(p)}<button data-act="rmPlayer" data-ti="${i}" data-j="${j}" aria-label="Retirer">×</button></span>`).join('') || '<span class="soft">Aucun joueur</span>'}</div>
          <input class="input" data-addplayer="${i}" placeholder="Ajouter un joueur + Entrée" maxlength="30">
        </div>`).join('')}
      </div>
    </div>`}
  </div>`;
};
function soloPlayersHTML(total) {
  return `<div class="card">
    <div class="row"><h3 style="margin:0">Joueurs (${total}${game.max ? ' / ' + game.max : ''})</h3><span class="sp"></span><span class="soft">${total < 2 ? 'Au moins 2 joueurs' : ''}</span></div>
    <textarea id="bulk" class="input" style="margin-top:12px" placeholder="Collez les prénoms des joueurs, un par ligne…"></textarea>
    <div class="row" style="margin-top:8px"><button class="btn small blue" data-act="distribute">➕ Ajouter ces joueurs</button><button class="btn small ghost" data-act="clearPlayers">Vider</button></div>
    <input class="input" style="margin-top:10px" data-addplayer="solo" placeholder="Ajouter un joueur + Entrée" maxlength="30">
    <div class="solo-grid">${game.teams.map((t, i) => `<span class="mchip" style="--c:${t.color}">${t.emoji} ${esc(t.name)}${typeof NET !== 'undefined' && NET.isPhone(i, t.name) ? ' 📱' : ''}${i < 9 ? ` <kbd>${i + 1}</kbd>` : ''}<button data-act="rmPlayer" data-ti="${i}" data-j="0" aria-label="Retirer">×</button></span>`).join('') || '<p class="soft">Aucun joueur pour l’instant : scannez le QR code ou ajoutez des prénoms.</p>'}</div>
  </div>`;
}

VIEWS.game = () => {
  if (!game || !game.round) return VIEWS.home();
  const r = game.round, T = TYPES[r.type];
  let steps = '';
  if (r.phases) {
    const ph = r.phases[r.p], ti = phaseTeam(r, ph);
    steps = `<div class="steps">${r.phases.map((x, i) => `<i class="${i < r.p ? 'done' : i === r.p ? 'cur' : ''}"></i>`).join('')}<span>${esc(ph.label)}${ti != null ? ' — ' + esc(game.teams[ti].name) : ''}</span></div>`;
  } else {
    const len = r.type === 'quiz' ? r.qs.length : r.vs.length;
    steps = `<div class="steps">${Array.from({ length: len }, (_, i) => `<i class="${i < r.qi ? 'done' : i === r.qi ? 'cur' : ''}"></i>`).join('')}<span>${r.type === 'quiz' ? 'Question' : 'Verset'} ${r.qi + 1} / ${len}</span></div>`;
  }
  return `
  <div class="game">
    <header class="g-top">
      <div class="g-room"><b>${esc(game.name)}</b><span>SALLE ${game.code}</span></div>
      <div class="g-rounds">${game.rounds.map((t, i) => `<span class="rd ${i < game.ri ? 'done' : ''} ${i === game.ri ? 'cur' : ''}" title="${i + 1}. ${TYPES[t].name}">${TYPES[t].icon}</span>`).join('')}</div>
      <div class="g-tools">
        ${typeof NET !== 'undefined' ? NET.topButton() : ''}
        <button class="icon-btn" data-act="sound" title="Son">${settings.sound ? '🔊' : '🔇'}</button>
        <button class="icon-btn" data-act="proj" title="Mode projection plein écran">⛶</button>
        <button class="icon-btn" data-act="addRound" title="Ajouter une manche bonus">＋</button>
        <button class="btn small ghost" data-act="endGame">🏁 Terminer</button>
      </div>
    </header>
    <section class="stage">
      <div class="stage-head"><span class="pill" style="--c:${T.color}">${T.icon} Manche ${game.ri + 1} · ${T.name}</span>${steps}</div>
      ${game.banner ? `<div class="banner">${esc(game.banner)}<button data-act="banner" aria-label="Fermer">✕</button></div>` : ''}
      ${timerHTML()}
      <div class="stage-body">${STAGE[r.type](r)}</div>
      <div class="stage-ctrl">${controls(r)}</div>
    </section>
    <aside class="board ${isSolo() ? 'compact' : ''}">${boardHTML(r)}</aside>
  </div>`;
};

function boardHTML(r) {
  const crit = TYPES[r.type].crit, solo = isSolo(), spk = r.phases ? phaseTeam(r, r.phases[r.p]) : null;
  const order = game.teams.map((t, i) => i);
  if (game.opts.live) order.sort((a, b) => game.teams[b].score - game.teams[a].score);
  return `<div class="board-head"><h3>🏆 Classement</h3><button class="link" data-act="undo" ${game.undo.length ? '' : 'disabled'}>↶ Annuler</button></div>` +
    order.map((i, rank) => {
      const t = game.teams[i], fl = game.flash && game.flash.ti === i, open = !solo || game.sel === i || r.buzz === i || spk === i;
      return `<div class="team ${open ? '' : 'mini-row'} ${fl ? 'flash' : ''} ${r.buzz === i ? 'buzzing' : ''} ${r.locked && r.locked.includes(i) && r.state !== 'ready' ? 'locked' : ''}" style="--c:${t.color}">
        <div class="t-head">${game.opts.live ? `<span class="t-rank">${rank + 1}</span>` : ''}<span class="t-emo">${t.emoji}</span>
          <div class="t-name"><b data-act="${solo ? 'sel' : 'renameTeam'}" data-ti="${i}" title="${solo ? 'Afficher les boutons de points' : 'Renommer'}">${esc(t.name)}</b><small>${solo ? (typeof NET !== 'undefined' && NET.isPhone(i, t.name) ? '📱 ' : '') + (open ? '' : 'Cliquez pour noter') : t.players.length ? esc(t.players.slice(0, 3).join(', ')) + (t.players.length > 3 ? '…' : '') : 'Buzzer : touche ' + (i + 1)}</small></div>
          ${i < 9 ? `<kbd>${i + 1}</kbd>` : ''}<span class="t-score">${t.score}</span>${fl ? `<span class="float">${game.flash.p > 0 ? '+' : ''}${game.flash.p}</span>` : ''}</div>
        ${!open ? '' : crit.length ? `<div class="t-crit">${crit.map(c => `<button data-act="award" data-ti="${i}" data-pts="${c.pts}" data-stat="${c.stat}" data-label="${esc(c.name)}" title="${esc(c.name)}">+${c.pts} ${c.short}</button>`).join('')}</div>` : ''}
        ${!open ? '' : `<div class="t-foot">${game.opts.cards ? Object.entries(CARDS).map(([k, c]) => `<button class="card-chip ${t.cards[k] ? '' : 'used'}" data-act="card" data-ti="${i}" data-k="${k}" title="Carte ${c.name}${t.cards[k] ? '' : ' (utilisée)'}" ${t.cards[k] ? '' : 'disabled'}>${c.icon}</button>`).join('') : ''}${t.double ? '<span class="dbl">×2</span>' : ''}<span class="sp"></span><button class="mini" data-act="adj" data-ti="${i}" data-pts="-10">−10</button><button class="mini" data-act="adj" data-ti="${i}" data-pts="10">+10</button></div>`}
      </div>`;
    }).join('') + `<div class="log">${game.log.slice(0, 8).map(l => `<div>${esc(l)}</div>`).join('')}</div>`;
}

/* --- Rendu des manches --- */
const voteBar = (label, n, total, act, c = '') => `<div class="vrow"><span class="vlabel">${label}</span><div class="vbar" ${c ? `style="--c:${c}"` : ''}><i style="width:${total ? n / total * 100 : 0}%"></i><span>${n} voix${total ? ` · ${Math.round(n / total * 100)} %` : ''}</span></div><div class="vctl"><button data-act="vote" ${act} data-d="-1">−</button><button data-act="vote" ${act} data-d="1">+</button></div></div>`;
const FREE_TALK = `<div class="phase-note">🎙️ <b>Prises de parole libres</b> : chacun lève la main et argumente. Cliquez sur un joueur dans le classement pour lui donner des points.</div>`;
const enrichHTML = (refs, qs, extra = '') => `<div class="enrich"><h3>📖 Pour enrichir la réflexion</h3><p class="soft" style="margin:0">Pas de verdict : voici des textes et des questions pour aller plus loin ensemble.</p>${extra}<ul class="refs">${refs.map(([r, n]) => `<li>${refLink(r)}<span>${esc(n)}</span></li>`).join('')}</ul>${qs && qs.length ? `<h4>💬 Questions pour poursuivre</h4><ul class="qs">${qs.map(q => `<li>${esc(q)}</li>`).join('')}</ul>` : ''}</div>`;
function speakerHTML(r, ti, sub = '') {
  const t = game.teams[ti];
  return `<div class="speaker" style="--c:${t.color}"><span class="big-emo">${t.emoji}</span><div><small>🎙️ A la parole</small><b>${esc(who(t))}</b>${sub ? `<small>${sub}</small>` : ''}</div></div>`;
}
function queueHTML(r) { return `<div class="queue">${game.teams.map((t, i) => `<span class="${i < r.sub ? 'done' : ''}" style="${i === r.sub ? 'background:' + t.color + ';color:#111;font-weight:700' : ''}">${t.emoji} ${esc(t.name)}</span>`).join('')}</div>`; }
function teamVoteHTML(r, key, winLabel, pts) {
  const v = r.votes[key] || (r.votes[key] = []); while (v.length < game.teams.length) v.push(0);
  const total = v.reduce((a, b) => a + b, 0);
  return `<div class="votes">${game.teams.map((t, i) => voteBar(`${t.emoji} ${esc(t.name)}`, v[i], total, `data-key="${key}" data-i="${i}"`, t.color)).join('')}</div>
  <div class="row">${r.given[key] ? `<span class="tag">✅ Points attribués</span>` : `<button class="btn gold" data-act="voteWin" data-key="${key}" data-pts="${pts}" ${total ? '' : 'disabled'}>🏆 ${winLabel}</button>`}<span class="soft">Vote à main levée : comptez les voix.</span></div>`;
}
const STAGE = {
  quiz(r) {
    const cur = r.qs[r.qi], q = QBYID[cur.id], w = WORLDS.find(x => x.id === q.w), show = r.state === 'revealed' || r.state === 'timeout';
    if (r.state === 'ready') return `<div class="waiting"><div><b>Question ${r.qi + 1} / ${r.qs.length}</b>${w.icon} ${w.name} · ${levelLabel(q.d)}<br><br>Appuyez sur <kbd>Espace</kbd> ou « Lancer la question »</div></div>`;
    const h = r.hint || { n: 0, ref: false, elim: [] }, res = r.results || [];
    const pickedBy = k => res.filter(x => x.k === k).map(x => game.teams[x.ti].emoji).join('');
    return `<div class="q-meta">${w.icon} ${w.name} · ${levelLabel(q.d)}${isRace() ? ' · ⚡ tout le monde peut répondre' : ''}</div>
      <h2 class="q-big">${esc(q.q)}</h2>
      <div class="opts">${cur.order.map((oi, k) => { const bad = (r.wrong || []).includes(k), el = h.elim.includes(k), cls = show ? (oi === 0 ? 'good' : 'dim') : bad ? 'bad' : el ? 'dim' : '', tag = show && pickedBy(k) ? `<em class="picked">${pickedBy(k)}</em>` : ''; return r.state === 'buzzed' && !bad && !el ? `<button class="opt" data-act="pick" data-k="${k}"><span>${'ABCD'[k]}</span>${esc(q.a[oi])}</button>` : `<div class="opt ${cls}"><span>${'ABCD'[k]}</span>${esc(q.a[oi])}${tag}</div>`; }).join('')}</div>
      ${h.ref && !show ? `<div class="hint-box">💡 ${esc(hintRefText(q))}</div>` : ''}
      ${r.state === 'reading' ? `<p class="hint read-hint">📖 Lisez bien la question et les réponses… les buzzers s’ouvrent à la fin du compte à rebours.</p>` : ''}
      ${isRace() && !show && r.order && r.order.length ? `<div class="race-status">🔒 Ont répondu : ${r.order.map(ti => `${game.teams[ti].emoji} ${esc(game.teams[ti].name)}`).join(' · ')}</div>` : ''}
      ${buzzZone(r)}
      ${show ? `<div class="answer">✅ ${esc(q.a[0])} ${refLink(q.r)}</div>` : ''}
      ${show && r.results ? `<div class="race-res">${r.results.length ? r.results.map(x => { const t = game.teams[x.ti]; return `<span class="${x.ok ? 'ok' : 'ko'}">${t.emoji} ${esc(t.name)} : ${x.k != null ? 'ABCD'[x.k] : 'à l’oral'} ${x.ok ? `✅ ${ordLabel(x.pos)} · +${x.pts}` : '❌'}</span>`; }).join('') : '<span class="soft">Personne n’a répondu.</span>'}</div>` : ''}`;
  },
  verset(r) {
    const v = getItem('verset', r.vs[r.qi]), show = r.state === 'revealed';
    if (r.state === 'ready') return `<div class="waiting"><div><b>Verset mystère ${r.qi + 1} / ${r.vs.length}</b>Un verset s’affiche <b>sans sa référence</b>. Buzzez pour dire <b>où il se trouve</b> (livre et chapitre, +20), <b>dans quel contexte</b> il a été dit (+10) et <b>ce qu’il veut dire pour nous aujourd’hui</b> (+10).<br><br>Appuyez sur <kbd>Espace</kbd> ou « Afficher le verset »</div></div>`;
    return `<div class="verse">« ${esc(v.t)} »</div>${buzzZone(r)}
      ${show ? `<div class="answer">${refLink(v.r)} <span class="ref" style="color:#C9D3F0">${esc(v.ctx)}</span></div>` : ''}`;
  },
  debat(r) {
    const d = getItem('debat', r.item), ph = r.phases[r.p];
    let h = `<span class="pill theme" style="--c:#F4B400">${esc(d.theme)}</span><h2 class="q-big">${esc(d.q)}</h2>`;
    if (ph.k === 'intro') { const v = r.votes.open || (r.votes.open = [0, 0, 0]), tot = v.reduce((a, b) => a + b, 0); h += `<h4 style="margin:0">Vote d’ouverture de la salle</h4><div class="votes">${['✅ Oui', '❌ Non', '🤔 Cela dépend'].map((l, i) => voteBar(l, v[i], tot, `data-key="open" data-i="${i}"`, ['#22B07D', '#EF4B5A', '#F4B400'][i])).join('')}</div>`; }
    if (ph.k === 'prep') h += `<div class="phase-note">🧠 Chaque équipe prépare sa position et cherche <b>au moins un texte biblique</b>. Désignez un porte-parole !</div>`;
    if (ph.k === 'argue') h += ph.each ? speakerHTML(r, r.sub, '60 secondes pour convaincre') + queueHTML(r) : FREE_TALK;
    if (ph.k === 'vote') h += `<h4 style="margin:0">${isSolo() ? 'Qui a été le plus convaincant ?' : 'Quelle équipe a été la plus convaincante ?'}</h4>` + teamVoteHTML(r, 'final', 'Attribuer +25 au vote remporté', 25);
    if (ph.k === 'enrich') {
      const v = r.votes.open; h += enrichHTML(d.refs, d.qs, v && v.some(Boolean) ? `<p class="soft">Vote d’ouverture : ✅ ${v[0]} · ❌ ${v[1]} · 🤔 ${v[2]} — les avis ont-ils évolué ?</p>` : '');
    }
    return h;
  },
  dilemme(r) {
    const d = getItem('dilemme', r.item), ph = r.phases[r.p];
    const optsHTML = `<div class="dl-opts">${d.o.map((o, k) => `<div class="dl-opt"><span class="letter">${'ABC'[k]}</span><p>${esc(o)}</p><div class="who">${game.teams.map((t, i) => r.choices[i] === k ? `<span class="pill" style="--c:${t.color}">${t.emoji} ${esc(t.name)}</span>` : '').join('')}</div></div>`).join('')}</div>`;
    let h = `<span class="pill theme" style="--c:#22B07D">⚖️ ${esc(d.title)}</span><h2 class="q-big">${esc(d.s)}</h2>`;
    if (ph.k === 'intro' || ph.k === 'prep') h += optsHTML;
    if (ph.k === 'prep') h += `<div class="phase-note">🧠 Choisissez une réponse, trouvez <b>au moins un texte biblique</b> et préparez votre raisonnement. Plusieurs joueurs doivent participer !</div>`;
    if (ph.k === 'choose') h += `<div>${game.teams.map((t, i) => `<div class="choose-row"><b>${t.emoji} ${esc(t.name)}</b>${['A', 'B', 'C'].map((l, k) => `<button class="chip ${r.choices[i] === k ? 'on' : ''}" data-act="choose" data-ti="${i}" data-k="${k}">${l}</button>`).join('')}</div>`).join('')}</div>` + optsHTML;
    if (ph.k === 'argue' && !ph.each) h += optsHTML + FREE_TALK;
    if (ph.k === 'argue' && ph.each) { const c = r.choices[r.sub]; h += speakerHTML(r, r.sub, c != null ? `Choix ${'ABC'[c]} : ${esc(d.o[c])}` : 'Présente ton choix et ta référence') + queueHTML(r); }
    if (ph.k === 'enrich') h += enrichHTML(d.refs, [], `<p style="margin:10px 0 0">💡 ${esc(d.piste)}</p>`);
    return h;
  },
  tribunal(r) {
    const t = getItem('tribunal', r.item), ph = r.phases[r.p], n = game.teams.length, num = TRIBUNAL.indexOf(t) + 1;
    const acc = game.teams[r.acc], def = game.teams[r.def], jury = game.teams.filter((x, i) => i !== r.acc && i !== r.def);
    let h = `<span class="pill theme" style="--c:#E0559B">📜 Affaire n°${num} · ${esc(t.who)}</span><h2 class="q-big">${esc(t.title)}</h2>`;
    if (ph.k === 'intro' || ph.k === 'prep') {
      h += `<ul class="qlist">${t.qs.map(q => `<li>${esc(q)}</li>`).join('')}</ul>
      <div class="roles"><div class="role" style="border-color:${acc.color}"><span class="r-t">⚖️ Accusation</span><b>${acc.emoji} ${esc(acc.name)}</b></div><div class="role" style="border-color:${def.color}"><span class="r-t">🛡️ Défense</span><b>${def.emoji} ${esc(def.name)}</b></div><div class="role"><span class="r-t">👥 Jury</span><b>${jury.length ? jury.map(x => x.emoji + ' ' + esc(x.name)).join(', ') : 'Toute la salle'}</b></div></div>`;
      if (ph.k === 'intro') h += `<details class="hints"><summary>📋 Pistes pour l’animateur</summary><div class="hints-grid"><div><b>Accusation</b><ul>${t.acc.map(a => `<li>${esc(a)}</li>`).join('')}</ul></div><div><b>Défense</b><ul>${t.def.map(a => `<li>${esc(a)}</li>`).join('')}</ul></div></div></details>`;
      if (ph.k === 'prep') h += `<div class="phase-note">🧠 Les arguments doivent s’appuyer sur les Écritures. Le jury prépare ses questions.</div>`;
    }
    if (ph.k === 'plead') h += speakerHTML(r, r[ph.role], ph.label);
    if (ph.k === 'verdict') {
      const v = r.votes.verdict || (r.votes.verdict = [0, 0]), tot = v[0] + v[1];
      h += `<h4 style="margin:0">Le jury délibère : quel camp a été le plus convaincant ?</h4><div class="votes">${voteBar(`⚖️ ${esc(acc.name)}`, v[0], tot, 'data-key="verdict" data-i="0"', acc.color)}${voteBar(`🛡️ ${esc(def.name)}`, v[1], tot, 'data-key="verdict" data-i="1"', def.color)}</div>
      <div class="row">${r.given.verdict ? '<span class="tag">✅ Verdict rendu</span>' : `<button class="btn gold" data-act="verdict" ${tot ? '' : 'disabled'}>🏛️ Rendre le verdict (+100)</button>`}</div>`;
    }
    if (ph.k === 'enrich') h += enrichHTML(t.refs, [], `<p style="margin:10px 0 0">💡 ${esc(t.lecon)}</p><div class="hints-grid"><div><b>Ce que l’accusation pouvait dire</b><ul>${t.acc.map(a => `<li>${esc(a)}</li>`).join('')}</ul></div><div><b>Ce que la défense pouvait dire</b><ul>${t.def.map(a => `<li>${esc(a)}</li>`).join('')}</ul></div></div>`);
    return h;
  },
  conseil(r) {
    const c = getItem('conseil', r.item), ph = r.phases[r.p], CH = id => CHARACTERS.find(x => x.id === id);
    let h = `<span class="pill theme" style="--c:#9B6BFF">📜 Le Conseil des sages</span><h2 class="q-big">${esc(c.s)}</h2>`;
    const charCard = i => { const t = game.teams[i], ch = CH(charOf(r, i)); return `<div class="char" style="--c:${t.color}"><div class="ch-top"><span>${ch.icon}</span><div><b>${ch.name}</b><small>${t.emoji} ${esc(who(t))}</small></div></div><div class="soft">${esc(ch.traits)}</div><q>${esc(ch.quote)}</q><p>${refLink(ch.qref, 'small')} · ${esc(ch.ctx)}</p>${charStoryHTML(ch)}</div>`; };
    const charsAll = () => game.teams.length > 8 ? `<div class="queue">${game.teams.map((t, i) => { const ch = CH(charOf(r, i)); return `<span>${t.emoji} ${esc(t.name)} → ${ch.icon} ${ch.name}</span>`; }).join('')}</div>` : `<div class="chars">${game.teams.map((t, i) => charCard(i)).join('')}</div>`;
    if (ph.k === 'intro' || ph.k === 'prep' || (ph.k === 'argue' && !ph.each)) h += charsAll();
    if (ph.k === 'argue' && !ph.each) h += FREE_TALK;
    if (ph.k === 'prep') h += `<div class="phase-note">🎭 Répondez <b>comme votre personnage</b> : son histoire, ses valeurs, ses paroles.</div>`;
    if (ph.k === 'argue' && ph.each) { const ch = CH(charOf(r, r.sub)); h += speakerHTML(r, r.sub, `parle comme ${ch.icon} ${ch.name}`) + `<div class="chars">${charCard(r.sub)}</div>` + queueHTML(r); }
    if (ph.k === 'enrich') h += enrichHTML(c.refs.concat(game.teams.map((t, i) => { const ch = CH(charOf(r, i)); return [ch.qref, `${ch.name} : « ${ch.quote} »`]; }).filter((x, i, a) => a.findIndex(y => y[0] === x[0]) === i)), ['Quel sage vous a le plus convaincus ?', 'Que feriez-vous concrètement cette semaine ?']);
    return h;
  },
};
function buzzZone(r) {
  if (r.state === 'open') return `<div class="buzzers">${game.teams.map((t, i) => `<button class="buzzer" style="--c:${t.color}" data-act="buzz" data-ti="${i}" ${r.locked.includes(i) ? 'disabled' : ''}>${t.emoji}<b>${esc(t.name)}</b>${i < 9 ? `<kbd>${i + 1}</kbd>` : ''}</button>`).join('')}</div><p class="hint">🔔 Buzzers ouverts : touches <kbd>1</kbd> à <kbd>${Math.min(9, game.teams.length)}</kbd>, boutons ci-dessus ou téléphones</p>`;
  if (r.state === 'buzzed') {
    const t = game.teams[r.buzz];
    if (r.type === 'verset') return `<div class="buzzed" style="--c:${t.color}">🔔 ${t.emoji} ${esc(t.name.toUpperCase())} !<small>Référence, contexte, application : validez ce qui est trouvé</small></div><div class="judge">${VERSE_CRIT.map(c => { const k = r.buzz + '_' + c.k; return `<button class="btn ${r.crit[k] ? '' : 'green'}" data-act="vcrit" data-c="${c.k}" ${r.crit[k] ? 'disabled' : ''}>✔ ${c.name} +${c.pts}</button>`; }).join('')}<button class="btn red" data-act="judge" data-ok="0">✖ Rien de juste</button><button class="btn" data-act="reveal">Révéler</button></div>`;
    return `<div class="buzzed" style="--c:${t.color}">🔔 ${t.emoji} ${esc(t.name.toUpperCase())} a la main !<small>${r.buzzName ? `📱 Buzz de ${esc(r.buzzName)} · ` : ''}${isSolo() ? 'Choisis ta réponse' : 'L’équipe choisit sa réponse'} : touche une réponse ci-dessus, touches <kbd>A</kbd> à <kbd>${'ABCD'[game.round.qs[game.round.qi].order.length - 1]}</kbd> ou téléphone${isRace() ? ' — elle reste secrète jusqu’à la fin' : ''}</small></div><div class="judge">${hintBtn(r)}<span class="soft">Réponse donnée à voix haute :</span><button class="btn green" data-act="judge" data-ok="1">✔ Juste</button><button class="btn red" data-act="judge" data-ok="0">✖ Faux</button></div>`;
  }
  if (r.state === 'timeout') return `<p class="hint" style="font-size:18px">⏰ Temps écoulé ou toutes les équipes ont tenté leur chance.</p>`;
  return '';
}
function controls(r) {
  if (r.type === 'quiz' || r.type === 'verset') {
    const len = r.type === 'quiz' ? r.qs.length : r.vs.length, last = r.qi >= len - 1;
    const next = `<button class="btn gold" data-act="nextQ">${last ? (game.ri >= game.rounds.length - 1 ? '🏁 Voir le podium' : 'Manche suivante ▶') : (r.type === 'quiz' ? 'Question suivante ▶' : 'Verset suivant ▶')}</button>`;
    if (r.state === 'ready') return `<button class="btn gold big" data-act="launch">▶ ${r.type === 'quiz' ? 'Lancer la question' : 'Afficher le verset'}</button><button class="btn ghost" data-act="swap">🔀 Changer</button><span class="sp"></span><button class="btn ghost small" data-act="nextQ">Passer</button>`;
    if (r.state === 'revealed') return `<span class="sp"></span>${next}`;
    if (r.state === 'timeout') return (r.type === 'verset' ? `<button class="btn" data-act="reveal">Révéler la référence</button>` : '') + `<span class="sp"></span>${next}`;
    if (r.state === 'reading') return `<button class="btn" data-act="skipRead">⏩ Ouvrir les buzzers</button><span class="sp"></span>`;
    return `<button class="btn ghost" data-act="reveal">${r.type === 'quiz' && isRace() ? '⏹ Arrêter et révéler' : 'Révéler la réponse'}</button><span class="sp"></span>`;
  }
  const ph = r.phases[r.p], isLast = r.p === r.phases.length - 1, n = game.teams.length;
  let nextLabel = 'Étape suivante ▶';
  if (ph.each && r.sub < n - 1) nextLabel = `Équipe suivante : ${game.teams[r.sub + 1].emoji} ${esc(game.teams[r.sub + 1].name)} ▶`;
  else if (isLast) nextLabel = game.ri >= game.rounds.length - 1 ? '🏁 Voir le podium' : 'Manche suivante ▶';
  else nextLabel = `${esc(r.phases[r.p + 1].label)} ▶`;
  return `<button class="btn ghost" data-act="step" data-d="-1" ${r.p === 0 && r.sub === 0 ? 'disabled' : ''}>◀</button>${r.p === 0 ? `<button class="btn ghost" data-act="swap">🔀 Autre sujet</button>` : ''}<span class="sp"></span><button class="btn gold" data-act="step" data-d="1">${nextLabel}</button>`;
}

VIEWS.end = () => {
  if (!game) return VIEWS.home();
  const ranked = [...game.teams].sort((a, b) => b.score - a.score), podium = [ranked[1], ranked[0], ranked[2]].filter(Boolean);
  const h = { [ranked[0].id]: 220, [ranked[1]?.id]: 160, [ranked[2]?.id]: 110 }, place = t => ranked.indexOf(t) + 1;
  const awards = AWARDS.map(a => { let best = null, max = 0; game.teams.forEach(t => { const v = t.stats[a.stat] || 0; if (v > max) { max = v; best = t; } }); return best ? { ...a, team: best, n: max } : null; }).filter(Boolean);
  return `
  <div class="page-head" style="text-align:center"><span class="eyebrow">🎉 Fin de la partie</span><h1>${esc(game.name)}</h1><p style="margin:0 auto">${isSolo() ? 'Bravo à tous les joueurs !' : 'Bravo à toutes les équipes !'} L’important n’est pas d’avoir gagné, mais d’avoir réfléchi, écouté et grandi ensemble.</p></div>
  <div class="podium">${podium.map(t => `<div class="pod" style="--c:${t.color}"><div class="pe">${t.emoji}</div><b>${esc(t.name)}</b><div class="ps">${t.score} pts</div><div class="block" style="height:${h[t.id]}px">${['🥇', '🥈', '🥉'][place(t) - 1]}</div></div>`).join('')}</div>
  ${ranked.length > 3 ? `<div class="card" style="max-width:520px;margin:0 auto 20px">${ranked.slice(3).map((t, i) => `<div class="row" style="padding:6px 0"><b>${i + 4}.</b> ${t.emoji} ${esc(t.name)}<span class="sp"></span><b>${t.score} pts</b></div>`).join('')}</div>` : ''}
  ${awards.length ? `<h2 class="section-title">🎖 Récompenses</h2><div class="awards">${awards.map(a => `<div class="award"><span class="ai">${a.icon}</span><b>${a.name}</b><div>${a.team.emoji} ${esc(a.team.name)}</div><small>${a.desc} (${a.n})</small></div>`).join('')}</div>` : ''}
  <div class="row" style="justify-content:center;margin-top:28px">
    <button class="btn gold big" data-act="replay">🔁 Rejouer avec les mêmes réglages</button>
    <button class="btn" data-act="exportCSV">⬇️ Exporter les résultats</button>
    <button class="btn ghost" data-act="go" data-v="home">🏠 Accueil</button>
  </div>`;
};

/* ================= Solo ================= */
function dailyWorld() { return WORLDS[dayIndex() % WORLDS.length]; }
function dailyState() { if (P.daily.date !== todayKey()) P.daily = { date: todayKey(), count: 0, done: false }; return P.daily; }
const worldOf = id => id === 'mix' ? MIX_WORLD : id.startsWith('th:') ? qthemeOf(id.slice(3)) : WORLDS.find(w => w.id === id);
const BATTLE_HINT_GOLD = [0, 10, 20]; // aventure : 1er indice gratuit, puis 10 et 20 pièces d'or
const starsOf = st => !st?.won ? '' : st.best >= 75 ? '★★★' : st.best >= 40 ? '★★☆' : '★☆☆';

VIEWS.map = () => `
  <div class="page-head"><span class="eyebrow">Mode carrière</span><h1>🗺️ L’aventure biblique</h1><p>Traverse la Bible monde après monde. Chaque bonne réponse inflige un coup critique au boss ; chaque erreur te coûte des points de vie. Gagne de l’XP et des pièces d’or pour monter en grade.</p></div>
  <div class="field" style="margin-bottom:14px"><span class="lbl">🎂 Mon âge <small>— les questions s’adaptent</small></span><div class="chips">${AGES.map(a => `<button class="chip ${P.age === a.id ? 'on' : ''}" data-act="setAge" data-val="${a.id}">${a.icon} ${a.short}</button>`).join('')}</div></div>
  <div class="row" style="margin-bottom:18px"><button class="btn blue" data-act="battle" data-w="mix">⚡ Combat rapide</button><span class="soft">Questions mélangées de toute la Bible</span></div>
  <div class="map">${WORLDS.map((w, i) => { const st = P.worlds[w.id], unlocked = i === 0 || st?.won || P.worlds[WORLDS[i - 1].id]?.won; return `<button class="world ${st?.won ? 'won' : ''} ${unlocked ? '' : 'locked'}" data-act="battle" data-w="${w.id}" ${unlocked ? '' : 'disabled'}><span class="w-num">${unlocked ? i + 1 : '🔒'}</span><span class="w-icon">${w.icon}</span><b>${w.name}</b><small>${w.desc}</small><span class="w-boss">Boss : ${w.bossIcon} ${w.boss}</span><span class="w-stars">${starsOf(st)}</span></button>`; }).join('')}</div>
  <h2 style="margin-top:26px">🎯 Combats par thème</h2><p class="soft">Toujours ouverts : choisis un thème et affronte son boss.</p>
  <div class="map">${QTHEMES.map(t => { const st = P.worlds['th:' + t.id]; return `<button class="world ${st?.won ? 'won' : ''}" data-act="battle" data-w="th:${t.id}"><span class="w-icon">${t.icon}</span><b>${t.name}</b><small>${esc(QTHEME_DESC[t.id] || '')} · ${questionsOfTheme(t.id).length} questions</small><span class="w-boss">Boss : ${t.bossIcon} ${t.boss}</span><span class="w-stars">${starsOf(st)}</span></button>`; }).join('')}</div>`;

function startBattle(wid) {
  // Questions du monde adaptées à l'âge du joueur, complétées par les niveaux les plus proches
  const all = (wid === 'mix' ? QUESTIONS : wid.startsWith('th:') ? questionsOfTheme(wid.slice(3)) : QUESTIONS.filter(q => q.w === wid)).filter(q => sensOk(q, P.age)), lv = ageLevels(P.age), dist = q => Math.min(...lv.map(l => Math.abs(l - q.d)));
  let pool = shuffle(all.filter(q => lv.includes(q.d)));
  if (pool.length < 10) pool = pool.concat(shuffle(all.filter(q => !lv.includes(q.d))).sort((a, b) => dist(a) - dist(b)).slice(0, 10 - pool.length));
  battle = { w: wid, qs: pool.map(q => ({ id: q.id, order: qOrder(P.age) })), hint: { n: 0, ref: false, elim: [] }, i: 0, php: 100, bhp: 100, state: 'q', chosen: null, streak: 0, good: 0, bad: 0, xp: 0, gold: 0, lost: 0, msg: '', hit: '' };
  go('battle'); armBattle();
}
function armBattle() { timer.set(Math.round(20 * ageOf(P.age).time), 'Temps pour répondre', () => { if (battle && battle.state === 'q') answerBattle(-1); }); timer.start(); }
function answerBattle(k) {
  const b = battle; if (!b || b.state !== 'q') return;
  const cur = b.qs[b.i % b.qs.length], w = worldOf(b.w); timer.stop();
  if (k >= 0 && b.hint.elim.includes(k)) return;
  const ok = k >= 0 && cur.order[k] === 0;
  b.chosen = k; b.state = 'a'; P.answered++;
  if (ok) {
    b.streak++; const dmg = b.streak >= 3 ? 30 : 20;
    b.bhp = Math.max(0, b.bhp - dmg); b.good++; b.xp += 10; b.gold += 5; P.correct++; b.hit = 'boss';
    b.msg = `⚔️ ${b.streak >= 3 ? 'Combo ! ' : ''}Coup critique ! −${dmg} PV pour ${w.boss}`; b.ok = true; SFX.good();
    const dl = dailyState();
    if (b.w === dailyWorld().id && !dl.done) { dl.count++; if (dl.count >= 5) { dl.done = true; P.dailyDone++; P.xp += 50; setTimeout(() => toast('🔥 Défi du jour réussi ! +50 XP'), 600); } }
  } else {
    b.streak = 0; b.php = Math.max(0, b.php - 25); b.lost += 25; b.bad++; b.hit = 'me';
    b.msg = k < 0 ? `⏰ Trop tard ! ${w.boss} attaque : −25 PV` : `💥 ${w.boss} attaque ! −25 PV`; b.ok = false; SFX.bad();
  }
  saveP(); render();
}
function battleNext() {
  const b = battle; b.hint = { n: 0, ref: false, elim: [] };
  if (b.bhp <= 0 || b.php <= 0) return finishBattle(b.bhp <= 0);
  b.i++; b.state = 'q'; b.chosen = null; b.hit = ''; render(); armBattle();
}
function finishBattle(win) {
  const b = battle, before = rankOf(P.xp);
  b.state = 'end'; b.win = win; P.battles++;
  if (win) {
    b.xp += 50; b.gold += 25; P.wins++;
    if (b.lost === 0) P.perfect++;
    if (b.w !== 'mix') { const st = P.worlds[b.w] || {}; P.worlds[b.w] = { won: true, best: Math.max(st.best || 0, b.php) }; }
    SFX.fanfare(); confetti.start();
  }
  P.xp += b.xp; P.gold += b.gold; saveP();
  const after = rankOf(P.xp);
  if (after !== before) setTimeout(() => toast(`${after.icon} Nouveau grade : ${after.name} !`), 900);
  checkBadges(); render();
}
function checkBadges() {
  const fresh = BADGES.filter(b => !P.badges.includes(b.id) && b.test(P));
  fresh.forEach(b => P.badges.push(b.id));
  if (fresh.length) { saveP(); fresh.forEach((b, i) => setTimeout(() => toast(`${b.icon} Badge débloqué : ${b.name}`), 1800 + i * 2000)); }
}

VIEWS.battle = () => {
  const b = battle; if (!b) return VIEWS.map();
  const w = worldOf(b.w);
  if (b.state === 'end') return `<div class="arena"><div class="card result"><div class="r-icon">${b.win ? '🏆' : '🕊️'}</div><h1>${b.win ? 'Victoire !' : 'Ce n’est que partie remise'}</h1><p class="muted">${b.win ? `Tu as vaincu ${w.bossIcon} ${w.boss} avec ${b.php} PV restants.` : `${w.boss} l’emporte cette fois. Relis les passages et retente ta chance !`}</p>
    <div class="stats" style="max-width:460px;margin:18px auto"><div class="stat"><b>${b.good}</b><span>Bonnes réponses</span></div><div class="stat"><b>+${b.xp}</b><span>XP</span></div><div class="stat"><b>🪙 +${b.gold}</b><span>Or</span></div></div>
    <div class="row" style="justify-content:center"><button class="btn gold big" data-act="battle" data-w="${b.w}">🔁 Rejouer</button><button class="btn" data-act="go" data-v="map">🗺️ Carte</button><button class="btn ghost" data-act="go" data-v="profile">👤 Profil</button></div></div></div>`;
  const cur = b.qs[b.i % b.qs.length], q = QBYID[cur.id], qw = WORLDS.find(x => x.id === q.w);
  return `<div class="arena">
    <div class="row"><button class="btn small ghost" data-act="go" data-v="map">◀ Carte</button><span class="sp"></span><div class="combat-meta"><span>${w.icon} ${w.name}</span><span>🔥 Série : ${b.streak}</span><span>⭐ +${b.xp} XP</span><span>🪙 +${b.gold}</span></div></div>
    <div class="card fighters">
      <div class="fighter ${b.hit === 'me' ? 'hit' : ''}"><div class="f-av">${P.avatar}</div><b>${esc(P.name)}</b><div class="hp"><i style="width:${b.php}%"></i></div><small>❤️ ${b.php} PV</small></div>
      <div class="vs">VS</div>
      <div class="fighter ${b.hit === 'boss' ? 'hit' : ''}"><div class="f-av">${w.bossIcon}</div><b>${w.boss}</b><div class="hp boss"><i style="width:${b.bhp}%"></i></div><small>❤️ ${b.bhp} PV</small></div>
    </div>
    ${timerHTML(false)}
    <div class="card" style="display:flex;flex-direction:column;gap:16px">
      <div class="q-meta">${qw.icon} ${qw.name} · ${levelLabel(q.d)} · touches <kbd>1</kbd>–<kbd>${cur.order.length}</kbd></div>
      <h2 class="q-big" style="font-size:clamp(22px,2.6vw,32px)">${esc(q.q)}</h2>
      <div class="opts">${cur.order.map((oi, k) => { let cls = ''; const el = b.hint.elim.includes(k); if (b.state === 'a') cls = oi === 0 ? 'good' : (k === b.chosen ? 'bad' : 'dim'); else if (el) cls = 'dim'; return `<button class="opt ${cls}" data-act="answer" data-k="${k}" ${b.state === 'a' || el ? 'disabled' : ''}><span>${k + 1}</span>${esc(q.a[oi])}</button>`; }).join('')}</div>
      ${b.hint.ref && b.state === 'q' ? `<div class="hint-box">💡 ${esc(hintRefText(q))}</div>` : ''}
      ${b.state === 'q' ? (() => { const ok = hintInfo(cur, b.hint).avail, c = BATTLE_HINT_GOLD[b.hint.n] || 0; return `<div class="row"><button class="btn small ghost" data-act="battleHint" ${ok ? '' : 'disabled'}>💡 Indice ${ok ? (c ? `(🪙 ${c})` : '(gratuit)') : ''} <small>${b.hint.n}/3</small></button><span class="soft">Le 1er indice est gratuit, les suivants coûtent des pièces d’or.</span></div>`; })() : ''}
      ${b.state === 'a' ? `<div class="feedback ${b.ok ? '' : 'ko'}">${esc(b.msg)}${refLink(q.r)}</div><div class="row"><span class="sp"></span><button class="btn gold" data-act="battleNext">${b.bhp <= 0 || b.php <= 0 ? 'Voir le résultat' : 'Continuer'} ▶ <kbd>Entrée</kbd></button></div>` : ''}
    </div>
  </div>`;
};

VIEWS.profile = () => {
  const rk = rankOf(P.xp), lvl = Math.floor(P.xp / 100) + 1, acc = P.answered ? Math.round(P.correct / P.answered * 100) : 0;
  return `
  <div class="page-head"><span class="eyebrow">Mon profil</span><h1>👤 ${esc(P.name)}</h1></div>
  <div class="grid2">
    <div class="card">
      <div class="pc-top" style="display:flex;gap:16px;align-items:center"><div class="avatar xl">${P.avatar}</div><div style="flex:1"><label class="soft" for="p-name">Pseudo</label><input id="p-name" class="input" data-pname value="${esc(P.name)}" maxlength="24"><div style="margin-top:8px"><span class="tag">${rk.icon} ${rk.name} · Niveau ${lvl}</span></div></div></div>
      <div class="stats" style="margin-top:16px"><div class="stat"><b>${P.xp}</b><span>XP</span></div><div class="stat"><b>🪙 ${P.gold}</b><span>Or</span></div><div class="stat"><b>${acc} %</b><span>Réussite</span></div><div class="stat"><b>${P.wins}</b><span>Victoires</span></div><div class="stat"><b>${P.correct}</b><span>Bonnes rép.</span></div><div class="stat"><b>${P.dailyDone}</b><span>Défis du jour</span></div></div>
    </div>
    <div class="card"><h3>🪙 Boutique d’avatars</h3><p class="soft" style="margin-top:0">Dépense ton or pour débloquer de nouveaux avatars.</p>
      <div class="shop">${SHOP.map(([e, price]) => { const own = P.owned.includes(e); return `<button class="${P.avatar === e ? 'on' : ''}" data-act="avatar" data-e="${e}"><span>${e}</span><small>${own ? (P.avatar === e ? 'Équipé' : 'Choisir') : '🪙 ' + price}</small></button>`; }).join('')}</div>
    </div>
  </div>
  <h2 class="section-title">🏅 Progression</h2>
  <div class="ranks-path">${RANKS.map(r => `<div class="rk ${r === rk ? 'on' : ''}" style="${P.xp >= r.xp ? '' : 'opacity:.45'}"><span>${r.icon}</span><b>${r.name}</b><br><small>${r.xp} XP</small></div>`).join('')}</div>
  <h2 class="section-title">🎖 Badges (${P.badges.length} / ${BADGES.length})</h2>
  <div class="badges">${BADGES.map(b => `<div class="badge ${P.badges.includes(b.id) ? '' : 'off'}"><div class="bi">${b.icon}</div><b>${b.name}</b><small>${b.desc}</small></div>`).join('')}</div>`;
};

VIEWS.ranks = () => {
  const agg = {};
  history.forEach(h => h.teams.forEach((t, i) => { const a = agg[t.name] || (agg[t.name] = { name: t.name, emoji: t.emoji, games: 0, wins: 0, pts: 0 }); a.games++; a.pts += t.score; if (i === 0) a.wins++; }));
  const rows = Object.values(agg).sort((a, b) => b.wins - a.wins || b.pts - a.pts);
  return `
  <div class="page-head"><span class="eyebrow">Classements</span><h1>🏆 Tableau d’honneur</h1><p>Le classement cumulé des équipes sur toutes les parties jouées sur cet appareil.</p></div>
  <div class="grid2">
    <div class="card"><h3>👥 Équipes</h3>${rows.length ? `<table class="tbl"><thead><tr><th>#</th><th>Équipe</th><th>Victoires</th><th>Parties</th><th>Points</th></tr></thead><tbody>${rows.map((r, i) => `<tr><td>${['🥇', '🥈', '🥉'][i] || i + 1}</td><td>${r.emoji} ${esc(r.name)}</td><td><b>${r.wins}</b></td><td>${r.games}</td><td>${r.pts}</td></tr>`).join('')}</tbody></table>` : '<div class="empty">Aucune partie terminée pour l’instant.</div>'}</div>
    <div class="card"><div class="row"><h3 style="margin:0">📅 Historique</h3><span class="sp"></span>${history.length ? '<button class="btn small ghost" data-act="clearHistory">Effacer</button>' : ''}</div>
      ${history.length ? history.slice(0, 15).map(h => `<div style="padding:10px 0;border-bottom:1px solid var(--line)"><div class="row"><b>${esc(h.name)}</b><span class="sp"></span><span class="soft">${new Date(h.date).toLocaleDateString('fr-FR', { day: 'numeric', month: 'short', year: 'numeric' })}</span></div><div class="soft">${h.teams.map((t, i) => `${i === 0 ? '🥇 ' : ''}${t.emoji} ${esc(t.name)} ${t.score}`).join(' · ')}</div></div>`).join('') : '<div class="empty">L’historique apparaîtra après votre première partie.</div>'}
    </div>
  </div>`;
};

VIEWS.library = () => {
  const tabs = [['debat', '🎤 Débats'], ['dilemme', '⚖️ Dilemmes'], ['tribunal', '🏛️ Tribunal'], ['conseil', '📜 Conseil'], ['themes', '🗂️ Thèmes'], ['verset', '🔍 Versets'], ['quiz', '🔔 Quiz'], ['mine', '➕ Mes sujets']];
  let body = '';
  const play = (t, id) => `<button class="btn small gold" data-act="quickPlay" data-t="${t}" data-id="${id}">▶ Jouer</button>`;
  const fit = it => libAge === 'all' || fitsAge(it, libAge), qfit = q => libAge === 'all' || ageLevels(libAge).includes(q.d);
  const refsList = refs => `<ul>${refs.map(([r, n]) => `<li>${refLink(r)} — ${esc(n)}</li>`).join('')}</ul>`;
  if (libTab === 'debat') body = DEBATE_THEMES.map(th => { const items = poolOf('debat').filter(d => d.theme === th && fit(d)); return items.length ? `<h3 style="margin-top:10px">${th}</h3>` + items.map(d => `<div class="card lib-item"><div class="li-main">${d.custom ? '<span class="tag">Perso</span>' : ''}<h4>${esc(d.q)}</h4><details><summary>Textes et questions (${d.refs.length})</summary>${refsList(d.refs)}${d.qs?.length ? `<ul>${d.qs.map(q => `<li>💬 ${esc(q)}</li>`).join('')}</ul>` : ''}</details></div>${play('debat', d.id)}</div>`).join('') : ''; }).join('');
  if (libTab === 'dilemme') body = poolOf('dilemme').filter(fit).map(d => `<div class="card lib-item"><div class="li-main"><span class="tag">${esc(d.title)}</span><h4>${esc(d.s)}</h4><details><summary>Choix et textes (${d.refs.length})</summary><ul>${d.o.map((o, k) => `<li>${'ABC'[k]}. ${esc(o)}</li>`).join('')}</ul>${refsList(d.refs)}${d.piste ? `<p class="soft">💡 ${esc(d.piste)}</p>` : ''}</details></div>${play('dilemme', d.id)}</div>`).join('');
  if (libTab === 'tribunal') body = TRIBUNAL.filter(fit).map((t) => `<div class="card lib-item"><div class="li-main"><span class="tag">Affaire n°${TRIBUNAL.indexOf(t) + 1} · ${esc(t.who)}</span><h4>${esc(t.title)} — ${esc(t.qs[0])}</h4><details><summary>Dossier complet (${t.refs.length} textes)</summary><div class="hints-grid"><div><b>Accusation</b><ul>${t.acc.map(a => `<li>${esc(a)}</li>`).join('')}</ul></div><div><b>Défense</b><ul>${t.def.map(a => `<li>${esc(a)}</li>`).join('')}</ul></div></div>${refsList(t.refs)}<p class="soft">💡 ${esc(t.lecon)}</p></details></div>${play('tribunal', t.id)}</div>`).join('');
  if (libTab === 'conseil') body = `<div class="chars" style="margin-bottom:16px">${CHARACTERS.map(c => `<div class="char" style="--c:#9B6BFF"><div class="ch-top"><span>${c.icon}</span><div><b>${c.name}</b><small>${esc(c.traits)}</small></div></div><q>${esc(c.quote)}</q><p>${refLink(c.qref, 'small')} · ${esc(c.ctx)}</p>${charStoryHTML(c)}</div>`).join('')}</div>` + CONSEIL.filter(fit).map(c => `<div class="card lib-item"><div class="li-main"><h4>${esc(c.s)}</h4><details><summary>Textes (${c.refs.length})</summary>${refsList(c.refs)}</details></div>${play('conseil', c.id)}</div>`).join('');
  if (libTab === 'verset') body = VERSETS.map(v => `<div class="card lib-item"><div class="li-main"><h4 style="font-family:Georgia,serif;font-style:italic;font-weight:400">« ${esc(v.t)} »</h4><details><summary>Référence</summary><p>${refLink(v.r)} — <span class="soft">${esc(v.ctx)}</span></p></details></div>${play('verset', v.id)}</div>`).join('');
  const qList = qs => `<ol style="line-height:1.7;color:#C9D3F0">${qs.map(q => `<li>${esc(q.q)} <b style="color:var(--green)">${esc(q.a[0])}</b> ${refLink(q.r, 'small')}</li>`).join('')}</ol>`;
  if (libTab === 'quiz') body = `<div class="chips" style="margin-bottom:10px"><span class="soft">Ranger :</span><button class="chip ${libQBy === 'theme' ? 'on' : ''}" data-act="libQBy" data-val="theme">🎯 Par thème</button><button class="chip ${libQBy === 'world' ? 'on' : ''}" data-act="libQBy" data-val="world">📖 Par partie de la Bible</button></div>` + (libQBy === 'theme'
    ? QTHEMES.map(t => { const qs = questionsOfTheme(t.id).filter(qfit); return `<details class="card" style="margin-bottom:10px"><summary style="cursor:pointer;font-weight:700">${t.icon} ${t.name} — ${qs.length} questions</summary>${qList(qs)}</details>`; }).join('') : '');
  if (libTab === 'quiz' && libQBy === 'world') body += WORLDS.map(w => { const qs = QUESTIONS.filter(q => q.w === w.id && qfit(q)); return `<details class="card" style="margin-bottom:10px"><summary style="cursor:pointer;font-weight:700">${w.icon} ${w.name} — ${qs.length} questions</summary><ol style="line-height:1.7;color:#C9D3F0">${qs.map(q => `<li>${esc(q.q)} <b style="color:var(--green)">${esc(q.a[0])}</b> ${refLink(q.r, 'small')}</li>`).join('')}</ol></details>`; }).join('');
  if (libTab === 'themes') body = `<p class="soft" style="margin-top:0">10 textes par thème, pour préparer un débat, une méditation ou répondre à une question. Touchez une référence pour lire le passage.</p>` + THEMES.map(th => `<details class="card" style="margin-bottom:10px"><summary style="cursor:pointer;font-weight:700">${th.icon} ${th.name} — ${th.refs.length} textes</summary>${refsList(th.refs)}</details>`).join('');
  if (libTab === 'mine') body = customHTML();
  return `
  <div class="page-head"><span class="eyebrow">Bibliothèque</span><h1>📚 Sujets & ressources</h1><p>${DEBATS.length} débats, ${DILEMMES.length} dilemmes, ${TRIBUNAL.length} affaires, ${CONSEIL.length} situations, ${THEMES.length} thèmes, ${VERSETS.length} versets et ${QUESTIONS.length} questions de quiz — et vos propres sujets.</p></div>
  <div class="tabs">${tabs.map(([k, l]) => `<button class="chip ${libTab === k ? 'on' : ''}" data-act="libTab" data-t="${k}">${l}</button>`).join('')}</div>
  ${['debat', 'dilemme', 'tribunal', 'conseil', 'quiz'].includes(libTab) ? `<div class="chips age-filter"><span class="soft">🎂 Âge :</span><button class="chip ${libAge === 'all' ? 'on' : ''}" data-act="libAge" data-val="all">Tout voir</button>${AGES.map(a => `<button class="chip ${libAge === a.id ? 'on' : ''}" data-act="libAge" data-val="${a.id}">${a.icon} ${a.short}</button>`).join('')}</div>` : ''}
  <div class="lib-list">${body || '<div class="empty">Rien ici pour l’instant.</div>'}</div>`;
};
function customHTML() {
  const list = [...custom.debat.map(d => ({ ...d, kind: 'debat', label: d.q })), ...custom.dilemme.map(d => ({ ...d, kind: 'dilemme', label: d.s }))];
  return `<div class="card">
    <h3>➕ Créer un sujet</h3>
    <div class="chips" style="margin-bottom:14px">${[['debat', '🎤 Débat'], ['dilemme', '⚖️ Dilemme']].map(([k, l]) => `<button class="chip ${customKind === k ? 'on' : ''}" data-act="customKind" data-k="${k}">${l}</button>`).join('')}</div>
    ${customKind === 'debat' ? `
      <div class="field"><label for="c-theme">Thème</label><select id="c-theme" class="input">${DEBATE_THEMES.map(t => `<option>${t}</option>`).join('')}</select></div>
      <div class="field"><label for="c-q">Question de débat</label><input id="c-q" class="input" maxlength="160" placeholder="Ex. : Un chrétien doit-il voter ?"></div>
      <div class="field"><label for="c-qs">Questions pour poursuivre <small>(une par ligne, facultatif)</small></label><textarea id="c-qs" class="input"></textarea></div>` : `
      <div class="field"><label for="c-title">Titre court</label><input id="c-title" class="input" maxlength="50" placeholder="Ex. : Le stage du samedi"></div>
      <div class="field"><label for="c-s">Situation</label><textarea id="c-s" class="input" maxlength="300"></textarea></div>
      <div class="grid3"><div class="field"><label for="c-a">Choix A</label><input id="c-a" class="input" maxlength="80"></div><div class="field"><label for="c-b">Choix B</label><input id="c-b" class="input" maxlength="80"></div><div class="field"><label for="c-c">Choix C</label><input id="c-c" class="input" maxlength="80"></div></div>
      <div class="field"><label for="c-piste">Piste de réflexion <small>(facultatif)</small></label><input id="c-piste" class="input" maxlength="200"></div>`}
    <div class="field"><label for="c-refs">Textes bibliques <small>— un par ligne, format « Référence — explication »</small></label><textarea id="c-refs" class="input" placeholder="Romains 13:1 — Soumission aux autorités"></textarea></div>
    <button class="btn gold" data-act="saveCustom">💾 Enregistrer le sujet</button>
  </div>
  <h3 style="margin-top:20px">Mes sujets (${list.length})</h3>
  ${list.length ? list.map(d => `<div class="card lib-item"><div class="li-main"><span class="tag">${d.kind === 'debat' ? '🎤 Débat' : '⚖️ Dilemme'}</span><h4>${esc(d.label)}</h4></div><button class="btn small gold" data-act="quickPlay" data-t="${d.kind}" data-id="${d.id}">▶ Jouer</button><button class="btn small ghost" data-act="delCustom" data-kind="${d.kind}" data-id="${d.id}">🗑</button></div>`).join('') : '<div class="empty">Vos sujets apparaîtront ici et seront tirés au sort pendant les parties.</div>'}`;
}

VIEWS.settings = () => (BIBLE.versions || BIBLE.loadVersions().then(() => { if (view === 'settings') render(); }), '') + `
  <div class="page-head"><span class="eyebrow">Réglages</span><h1>⚙️ Paramètres</h1></div>
  <div class="grid2">
    <div class="card"><h3>🔊 Ambiance</h3><button class="toggle ${settings.sound ? 'on' : ''}" data-act="sound"><span class="sw"></span>Effets sonores (buzzer, victoire, chronomètre)</button>
      <h3 style="margin-top:20px">📖 Version biblique par défaut</h3>
      <select class="input" data-defversion aria-label="Version biblique par défaut">${versionOptions(settings.version || 'ls1910')}</select>
      <p class="soft" style="margin:6px 0 0">Cliquez sur une référence 📖 n’importe où dans l’application pour lire le passage dans ${BIBLE.list().length > 20 ? 'plus de ' + Math.floor(BIBLE.list().length / 10) * 10 : 'de nombreuses'} versions libres (français, anglais et ${new Set(BIBLE.list().map(v => v.l)).size > 3 ? 'des dizaines d’autres langues' : 'autres langues'}), comparer deux versions, ou ouvrir Segond 21, Semeur, NIV, ESV… sur BibleGateway. </p>
      ${offlineCard()}
      <h3 style="margin-top:20px">⌨️ Raccourcis animateur</h3>
      <table class="tbl"><tbody>
        <tr><td><kbd>1</kbd> … <kbd>9</kbd></td><td>Buzzer de l’équipe (ou du joueur, en individuel) correspondant(e)</td></tr>
        <tr><td><kbd>Espace</kbd></td><td>Lancer la question / démarrer ou mettre en pause le chrono</td></tr>
        <tr><td><kbd>Échap</kbd></td><td>Fermer une fenêtre / quitter le plein écran</td></tr>
        <tr><td><kbd>1</kbd> … <kbd>4</kbd> · <kbd>Entrée</kbd></td><td>Aventure solo : répondre / continuer</td></tr>
      </tbody></table>
    </div>
    <div class="card"><h3>💾 Données</h3><p class="soft">Tout est enregistré sur cet appareil (profil, historique, sujets personnels). Rien n’est envoyé sur Internet.</p>
      <div class="row"><button class="btn" data-act="exportData">⬇️ Sauvegarder</button><label class="btn" style="cursor:pointer">⬆️ Restaurer<input type="file" accept="application/json" data-import hidden></label></div>
      <div class="row" style="margin-top:14px"><button class="btn red small" data-act="resetProfile">Réinitialiser mon profil solo</button><button class="btn red small" data-act="resetAll">Tout effacer</button></div>
      <h3 style="margin-top:20px">🌐 Adresse publique de l’application</h3>
      <input class="input" data-publicurl value="${esc(settings.publicUrl || '')}" placeholder="https://bibletalk-arena.github.io/" inputmode="url">
      <p class="soft" style="margin:6px 0 0">Utilisée dans le QR code des téléphones. Laissez vide pour utiliser l’adresse actuelle (${esc(location.origin === 'null' ? 'fichier local' : location.origin)}).</p>
      <h3 style="margin-top:20px">📱 Installer l’application</h3><p class="soft" style="margin:0">Hébergée sur un site (https), l’application peut s’installer sur téléphone, tablette ou ordinateur via « Ajouter à l’écran d’accueil » et fonctionne ensuite hors ligne, idéal pour les camps.</p>
    </div>
  </div>
  <p class="soft" style="margin-top:22px">Citations bibliques : Louis Segond 1910 (domaine public). BibleTalk Arena V2 — « La foi se réfléchit, se partage et se défend ».</p>`;

function offlineCard() {
  const v = settings.version || 'ls1910', off = store.get('offline', {})[v], dl = BIBLE.dl;
  return `<div class="offline-box"><h3 style="margin:18px 0 6px">📴 Lecture hors ligne</h3>
    <p class="soft" style="margin:0 0 8px">Jeux, bibliothèque, quiz et buzzers au clavier marchent sans Internet. Pour lire aussi les passages bibliques hors ligne, téléchargez une fois les ${BIBLE.allChapters().length} chapitres cités dans l’application.</p>
    ${dl ? `<div class="row"><span class="spin"></span><span data-dlprog>${dl.done} / ${dl.total} chapitres (${esc(BIBLE.name(dl.abbr))})…</span></div>` :
      `<div class="row"><button class="btn small blue" data-act="offlineDl" ${navigator.onLine === false ? 'disabled' : ''}>⬇️ Télécharger ${esc(BIBLE.name(v))} pour lire hors ligne</button>${off ? `<span class="tag">✅ ${off.n} / ${off.total} chapitres prêts</span>` : ''}</div>`}
    <p class="soft" style="margin:6px 0 0">Les téléphones des joueurs ont besoin d’Internet pour rejoindre une salle par QR code.</p></div>`;
}
async function offlineDownload(abbr, quiet) {
  if (BIBLE.dl) return;
  const p = BIBLE.prefetch(abbr, (d, t) => { const el = $('[data-dlprog]'); if (el) el.textContent = `${d} / ${t} chapitres (${BIBLE.name(abbr)})…`; });
  if (view === 'settings') render();
  const n = await p; if (view === 'settings') render();
  if (!quiet && n !== false) toast(`📴 ${n} chapitres disponibles hors ligne`);
}

/* ================= Rendu & navigation ================= */
const NAVMAP = { lobby: 'create', game: 'create', end: 'create', battle: 'map' };
function render() {
  const fn = VIEWS[view] || VIEWS.home;
  const active = document.activeElement, keepId = active && active.id, selStart = active && active.selectionStart;
  const html = fn(), host = $('#view');
  if (html !== render.last || !host.firstChild) { host.innerHTML = html; render.last = html; }
  document.body.dataset.view = view;
  $$('#nav button').forEach(b => b.classList.toggle('on', b.dataset.v === (NAVMAP[view] || view)));
  if (keepId) { const el = document.getElementById(keepId); if (el) { el.focus(); try { el.setSelectionRange(selStart, selStart); } catch (e) { } } }
  timer.paint();
  if (game) { game.flash = null; store.set('game', game); }
  if (typeof NET !== 'undefined') NET.sync();
}
function go(v) {
  document.body.classList.remove('menu-open');
  if (view === 'battle' && v !== 'battle') battle = battle && battle.state === 'end' ? battle : null;
  const resuming = v === 'game' && view !== 'game' && game && game.round;
  timer.stop();
  if (resuming) {
    // Retour dans une partie : on remet le chrono de l'étape en cours, sans le lancer.
    const r = game.round;
    if (r.phases) { const ph = r.phases[r.p], ti = phaseTeam(r, ph); timer.set(ph.dur || 0, ph.dur ? ph.label + (ti != null ? ' — ' + game.teams[ti].name : '') : ''); }
    else { timer.set(0); if (r.state === 'open' || r.state === 'buzzed') { r.state = 'ready'; r.buzz = null; r.locked = []; } }
  }
  view = v; window.scrollTo(0, 0); render();
}

/* ================= Actions ================= */
const ACT = {
  go: d => go(d.v),
  quickMode: d => { draft.rounds = [d.t]; fitTeams(true); saveDraft(); go('create'); toast(`${TYPES[d.t].icon} ${TYPES[d.t].name} sélectionné — ajoutez d’autres manches si vous le souhaitez`); },
  draft: d => { draft[d.k] = d.num ? Number(d.val) : d.val; saveDraft(); render(); },
  draftTeam: d => { const i = draft.teams.indexOf(d.id); if (i >= 0) { if (draft.teams.length <= 2) return toast('Il faut au moins 2 équipes'); draft.teams.splice(i, 1); } else { const m = maxTeams(draft.rounds); if (draft.teams.length >= m) return toast(`Maximum ${m} équipes avec les manches choisies`); draft.teams.push(d.id); } saveDraft(); render(); },
  teamCount: d => { const n = Number(d.n); if (draft.teams.length > n) draft.teams = draft.teams.slice(0, n); else { const free = shuffle(TEAMS.filter(t => !draft.teams.includes(t.id))); while (draft.teams.length < n && free.length) draft.teams.push(free.pop().id); } saveDraft(); render(); },
  teamShuffle: () => { draft.teams = shuffle(TEAMS.map(t => t.id)).slice(0, draft.teams.length); saveDraft(); render(); },
  draftRound: d => { const i = draft.rounds.indexOf(d.t); if (i >= 0) draft.rounds.splice(i, 1); else draft.rounds.push(d.t); if (draft.mode !== 'solo') fitTeams(); saveDraft(); render(); },
  draftRead: d => { draft.opts.read = d.v === 'auto' ? 'auto' : Number(d.v); saveDraft(); render(); },
  draftOpt: d => { draft.opts[d.k] = !draft.opts[d.k]; saveDraft(); render(); },
  draftMax: d => { draft.max = Math.min(200, Math.max(5, draft.max + Number(d.d))); saveDraft(); render(); },
  preset: d => { const p = PRESETS.find(x => x.id === d.id); if (!p) return; draft.rounds = [...p.rounds]; if (p.nq) draft.nq = p.nq; if (p.nv) draft.nv = p.nv; draft.qf = emptyQF(); draft.plan = {}; draft.ctx = []; draft.name = p.name; fitTeams(true); saveDraft(); ACT.createRoom(); },
  createRoom: () => {
    if (!draft.rounds.length) return toast('Choisissez au moins une manche');
    if (game && game.started && !game.over && !confirm('Remplacer la partie en cours ?')) return;
    if (typeof NET !== 'undefined') NET.close(true);
    game = newGame(draft); go('lobby'); SFX.good(); toast('✨ Salle créée avec succès !');
  },
  askOk: () => { const el = $('#ask-in'), v = el ? el.value.trim() : '', cb = askText.cb; if (!v) return; closeModal(); askText.cb = null; if (cb) cb(v); },
  offlineDl: () => offlineDownload(settings.version || 'ls1910'),
  startGame: () => { if (game.teams.length < 2) return toast(isSolo() ? 'Il faut au moins 2 joueurs' : 'Il faut au moins 2 équipes'); startGame(); },
  sel: d => { const i = Number(d.ti); game.sel = game.sel === i ? null : i; render(); },
  distribute: () => {
    const names = ($('#bulk').value || '').split(/\n|,|;/).map(s => s.trim()).filter(Boolean);
    if (!names.length) return toast('Collez d’abord des prénoms dans la zone de texte');
    if (isSolo()) { let k = 0; names.forEach(x => { if (addSoloPlayer(x) >= 0) k++; }); $('#bulk').value = ''; render(); return toast(`➕ ${k} joueur${k > 1 ? 's' : ''} ajouté${k > 1 ? 's' : ''}`); }
    const all = shuffle(names.concat(game.teams.flatMap(t => t.players))).slice(0, game.max || Infinity);
    game.teams.forEach(t => t.players = []);
    all.forEach((n, i) => game.teams[i % game.teams.length].players.push(n));
    render(); toast(`🎲 ${all.length} joueurs répartis`);
  },
  clearPlayers: () => { if (isSolo()) { if (game.started) return toast('Partie en cours : retirez les joueurs un par un'); game.teams = []; } else game.teams.forEach(t => t.players = []); render(); },
  rmPlayer: d => { if (isSolo()) { if (game.started) return toast('Partie en cours : impossible de retirer un joueur'); game.teams.splice(Number(d.ti), 1); } else game.teams[d.ti].players.splice(Number(d.j), 1); render(); },
  renameTeam: d => askText('Nouveau nom de l’équipe', game.teams[d.ti].name, 24, n => { game.teams[d.ti].name = n; render(); }),
  launch: () => launchQ(),
  buzz: d => buzz(Number(d.ti)),
  judge: d => judge(d.ok === '1'),
  pick: d => pickAnswer(Number(d.k)),
  vcrit: d => { const r = game.round, c = VERSE_CRIT.find(x => x.k === d.c), k = r.buzz + '_' + c.k; if (r.crit[k]) return; r.crit[k] = true; SFX.good(); award(r.buzz, c.pts, c.k === 'ctx' ? 'ref' : c.k, `Verset mystère : ${c.name}`); },
  reveal: () => { const r = game.round; timer.stop(); if (r.type === 'quiz' && isRace() && ['reading', 'open', 'buzzed'].includes(r.state)) return revealRace(); r.state = 'revealed'; render(); },
  skipRead: () => openBuzzers(),
  hint: () => useHint(),
  nextQ: () => nextQ(),
  swap: () => swapItem(),
  step: d => stepPhase(Number(d.d)),
  award: d => award(Number(d.ti), Number(d.pts), d.stat, d.label),
  adj: d => award(Number(d.ti), Number(d.pts), null, 'Ajustement'),
  undo: () => undo(),
  vote: d => { const r = game.round, v = r.votes[d.key]; if (!v) return; v[d.i] = Math.max(0, v[d.i] + Number(d.d)); render(); },
  voteWin: d => {
    const r = game.round, v = r.votes[d.key], max = Math.max(...v); if (!max) return;
    r.given[d.key] = true; v.forEach((n, i) => { if (n === max) award(i, Number(d.pts), 'vote', 'Vote remporté'); }); SFX.good();
  },
  verdict: () => {
    const r = game.round, v = r.votes.verdict; r.given.verdict = true;
    if (v[0] === v[1]) { award(r.acc, 50, 'vote', 'Verdict : égalité'); award(r.def, 50, 'vote', 'Verdict : égalité'); }
    else award(v[0] > v[1] ? r.acc : r.def, 100, 'vote', 'Verdict du jury');
    SFX.good();
  },
  choose: d => { game.round.choices[d.ti] = Number(d.k); render(); },
  banner: () => { game.banner = ''; render(); },
  card: d => {
    const t = game.teams[d.ti], c = CARDS[d.k];
    const targets = d.k === 'daniel' ? `<div class="row" style="margin-top:12px">${game.teams.map((x, i) => i === Number(d.ti) ? '' : `<button class="btn small" style="border-color:${x.color}" data-act="playCard" data-ti="${d.ti}" data-k="daniel" data-target="${i}">${x.emoji} ${esc(x.name)}</button>`).join('')}</div>` : `<div class="row" style="margin-top:16px"><button class="btn gold" data-act="playCard" data-ti="${d.ti}" data-k="${d.k}">Jouer la carte</button><button class="btn ghost" data-act="closeModal">Annuler</button></div>`;
    openModal(`<span class="eyebrow">Carte spéciale</span><h2>${c.icon} Carte ${c.name}</h2><p>${esc(c.desc)}</p><p class="soft">Jouée par ${t.emoji} ${esc(t.name)} · utilisable une seule fois par partie.</p>${d.k === 'daniel' ? '<b>Quelle équipe est défiée ?</b>' : ''}${targets}`);
  },
  playCard: d => {
    const ti = Number(d.ti), t = game.teams[ti], c = CARDS[d.k];
    t.cards[d.k] = false; closeModal();
    game.log.unshift(`🃏 ${t.name} joue la carte ${c.name}`);
    if (d.k === 'salomon') { t.double = true; game.banner = `⚖️ Carte Salomon : la prochaine attribution de ${t.name} compte double !`; render(); }
    if (d.k === 'esther') { game.banner = `👑 Carte Esther : bonus courage pour ${t.name} !`; award(ti, 25, null, 'Carte Esther'); }
    if (d.k === 'paul') { game.banner = `✉️ Carte Paul : ${t.name} a 30 secondes de contre-argument !`; timer.set(30, `Contre-argument — ${t.name}`); timer.start(); render(); }
    if (d.k === 'daniel') { const x = game.teams[Number(d.target)]; game.banner = `🦁 Carte Daniel : ${x.name} doit citer une référence biblique pour valider sa prochaine réponse !`; render(); }
    SFX.buzz();
  },
  closeModal: () => closeModal(),
  addRound: () => openModal(`<span class="eyebrow">Manche bonus</span><h2>＋ Ajouter une manche</h2><p class="soft">Elle sera jouée après les manches prévues.</p><div class="mode-pick">${Object.entries(TYPES).map(([k, t]) => `<button data-act="pushRound" data-t="${k}"><span style="font-size:22px">${t.icon}</span><b>${t.name}</b></button>`).join('')}</div><div class="row" style="margin-top:14px"><button class="btn ghost" data-act="closeModal">Fermer</button></div>`),
  pushRound: d => { game.rounds.push(d.t); closeModal(); render(); toast(`${TYPES[d.t].icon} Manche bonus ajoutée`); },
  endGame: () => { if (confirm('Terminer la partie et afficher le podium ?')) endGame(); },
  replay: () => { const d = { ...draft, mode: game.mode, age: game.age, name: game.name, host: game.host, cat: game.cat, qf: game.qf, plan: game.plan, ctx: game.ctx, diff: game.diff, time: game.time, nq: game.nq, nv: game.nv, max: game.max, opts: game.opts, teams: game.teams.map(t => t.id), rounds: game.rounds }; const old = game; game = newGame(d); game.code = old.code; game.members = old.members || {}; game.netPin = old.netPin; if (old.mode === 'solo') game.teams = old.teams.map(t => Object.assign(newEntry(t.id, t.name, t.emoji, t.color), { players: [...t.players] })); else game.teams.forEach((t, i) => { t.players = [...old.teams[i].players]; t.name = old.teams[i].name; }); go('lobby'); },
  exportCSV: () => {
    const rows = [['Équipe', 'Score', 'Références', 'Arguments', 'Respect', 'Buzzer', 'Joueurs']].concat([...game.teams].sort((a, b) => b.score - a.score).map(t => [t.name, t.score, t.stats.ref || 0, t.stats.arg || 0, t.stats.respect || 0, t.stats.buzz || 0, t.players.join(', ')]));
    download(`resultats-${game.name.replace(/[^\w-]+/g, '_')}.csv`, '﻿' + rows.map(r => r.map(c => `"${String(c).replace(/"/g, '""')}"`).join(';')).join('\n'), 'text/csv');
  },
  proj: () => {
    const on = !document.body.classList.contains('proj');
    document.body.classList.toggle('proj', on);
    if (on && document.documentElement.requestFullscreen) document.documentElement.requestFullscreen().catch(() => { });
    if (!on && document.fullscreenElement) document.exitFullscreen().catch(() => { });
  },
  sound: () => { settings.sound = !settings.sound; saveSettings(); render(); if (settings.sound) SFX.coin(); },
  tToggle: () => timer.toggle(), tAdd: () => { timer.add(30); if (!timer.running) timer.start(); }, tReset: () => timer.reset(),
  // Solo
  battle: d => startBattle(d.w),
  battleHint: () => {
    const b = battle; if (!b || b.state !== 'q') return;
    const cur = b.qs[b.i % b.qs.length], cost = BATTLE_HINT_GOLD[b.hint.n] || 0;
    if (!hintInfo(cur, b.hint).avail) return toast('Plus d’indice pour cette question');
    if (cost > P.gold) return toast(`Il te faut 🪙 ${cost} pièces d’or`);
    P.gold -= cost; applyHint(cur, b.hint, []); saveP(); if (cost) toast(`💡 Indice : −🪙 ${cost}`); render();
  },
  answer: d => answerBattle(Number(d.k)),
  battleNext: () => battleNext(),
  dotd: d => { const first = P.dotd.date !== todayKey(); P.dotd = { date: todayKey(), vote: Number(d.i) }; if (first) { P.reflections++; P.xp += 10; toast('💭 +10 XP pour ta réflexion'); checkBadges(); } saveP(); render(); },
  avatar: d => {
    const item = SHOP.find(s => s[0] === d.e);
    if (!P.owned.includes(d.e)) { if (P.gold < item[1]) return toast(`🪙 Il te manque ${item[1] - P.gold} pièces d’or`); P.gold -= item[1]; P.owned.push(d.e); SFX.coin(); toast(`${d.e} Avatar débloqué !`); }
    P.avatar = d.e; saveP(); render();
  },
  // Bibliothèque
  libTab: d => { libTab = d.t; render(); },
  menu: () => document.body.classList.toggle('menu-open'),
  libQBy: d => { libQBy = d.val; render(); },
  libAge: d => { libAge = d.val; render(); },
  setAge: d => { P.age = d.val; saveP(); render(); toast(`${ageOf(d.val).icon} Questions adaptées : ${ageOf(d.val).name}`); },
  customKind: d => { customKind = d.k; render(); },
  quickPlay: d => {
    if (game && game.started && !game.over && !confirm('Remplacer la partie en cours ?')) return;
    if (typeof NET !== 'undefined') NET.close(true);
    game = newGame({ ...draft, name: 'Partie rapide', rounds: [d.t] }, d.t === 'quiz' ? null : { type: d.t, id: d.id });
    go('lobby');
  },
  saveCustom: () => {
    const refs = ($('#c-refs').value || '').split('\n').map(l => l.trim()).filter(Boolean).map(l => { const [r, ...n] = l.split(/\s+[—–-]\s+/); return [r.trim(), n.join(' — ').trim() || 'À lire ensemble']; });
    if (customKind === 'debat') {
      const q = $('#c-q').value.trim(); if (!q) return toast('Écrivez la question du débat');
      custom.debat.push({ id: 'cd' + Date.now(), theme: $('#c-theme').value, q, refs, qs: $('#c-qs').value.split('\n').map(s => s.trim()).filter(Boolean), custom: true });
    } else {
      const s = $('#c-s').value.trim(), o = ['#c-a', '#c-b', '#c-c'].map(x => $(x).value.trim());
      if (!s || o.some(x => !x)) return toast('Complétez la situation et les trois choix');
      custom.dilemme.push({ id: 'cdl' + Date.now(), title: $('#c-title').value.trim() || 'Dilemme perso', s, o, refs, piste: $('#c-piste').value.trim(), custom: true });
    }
    saveCustom(); render(); toast('💾 Sujet enregistré');
  },
  delCustom: d => { if (!confirm('Supprimer ce sujet ?')) return; custom[d.kind] = custom[d.kind].filter(x => x.id !== d.id); saveCustom(); render(); },
  // Données
  clearHistory: () => { if (confirm('Effacer tout l’historique des parties ?')) { history = []; store.set('history', history); render(); } },
  exportData: () => download('bibletalk-arena-sauvegarde.json', JSON.stringify({ app: 'BibleTalk Arena', v: 2, profile: P, history, custom, settings }, null, 2), 'application/json'),
  resetProfile: () => { if (confirm('Réinitialiser le profil solo (XP, or, badges) ?')) { P = defProfile(); saveP(); render(); } },
  resetAll: () => { if (confirm('Tout effacer sur cet appareil (profil, historique, sujets, partie en cours) ?')) { ['profile', 'history', 'custom', 'game', 'draft', 'settings'].forEach(store.del); location.reload(); } },
};
function download(name, text, type) {
  const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([text], { type })); a.download = name;
  document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 500);
}

/* ================= Événements ================= */
document.addEventListener('click', e => {
  const m = $('#modal'); if (e.target === m) return closeModal();
  const b = e.target.closest('[data-act]'); if (!b || b.disabled) return;
  const fn = ACT[b.dataset.act]; if (!fn) return;
  if (b.tagName === 'BUTTON') b.blur();
  fn({ ...b.dataset }, b, e);
});
document.addEventListener('input', e => {
  const t = e.target;
  if (t.dataset.draft) { draft[t.dataset.draft] = t.value; saveDraft(); const h = $('.summary h2'); if (h && t.dataset.draft === 'name') h.textContent = t.value || 'Salle BibleTalk'; }
  if (t.hasAttribute('data-pname')) { P.name = t.value.slice(0, 24) || 'Joueur'; saveP(); }
  if (t.hasAttribute('data-publicurl')) { settings.publicUrl = t.value.trim(); saveSettings(); }
});
document.addEventListener('change', e => {
  const t = e.target;
  if (t.hasAttribute('data-import') && t.files[0]) {
    t.files[0].text().then(txt => {
      const d = JSON.parse(txt); if (d.app !== 'BibleTalk Arena') throw new Error('format');
      if (d.profile) { P = Object.assign(defProfile(), d.profile); saveP(); }
      if (d.history) { history = d.history; store.set('history', history); }
      if (d.custom) { custom = Object.assign({ debat: [], dilemme: [] }, d.custom); saveCustom(); }
      toast('✅ Sauvegarde restaurée'); render();
    }).catch(() => toast('⚠️ Fichier de sauvegarde invalide'));
  }
});
document.addEventListener('keydown', e => {
  const t = e.target;
  if (t.matches && t.matches('input, textarea, select')) {
    if (e.key === 'Enter' && t.id === 'ask-in') { e.preventDefault(); ACT.askOk(); return; }
    if (e.key === 'Enter' && t.dataset.addplayer != null) {
      const v = t.value.trim(), i = Number(t.dataset.addplayer);
      if (v && t.dataset.addplayer === 'solo') { if (addSoloPlayer(v) >= 0) { render(); const el = $('[data-addplayer="solo"]'); if (el) el.focus(); } return; }
      if (v) { const total = game.teams.reduce((s, x) => s + x.players.length, 0); if (isFull(total)) return toast('Nombre maximum de joueurs atteint'); game.teams[i].players.push(v.slice(0, 30)); render(); const el = $(`[data-addplayer="${i}"]`); if (el) el.focus(); }
    }
    return;
  }
  if (!$('#modal').hidden) { if (e.key === 'Escape') closeModal(); return; }
  const n = parseInt(e.key, 10);
  if (view === 'game' && game && game.round) {
    const r = game.round, buzzRound = r.type === 'quiz' || r.type === 'verset';
    const li = 'abcd'.indexOf((e.key || '').toLowerCase());
    if (r.type === 'quiz' && r.state === 'buzzed' && e.key.length === 1 && li >= 0) { e.preventDefault(); pickAnswer(li); return; }
    if (buzzRound && n >= 1 && n <= Math.min(9, game.teams.length)) { e.preventDefault(); buzz(n - 1); return; }
    if (e.code === 'Space') { e.preventDefault(); if (buzzRound && r.state === 'ready') launchQ(); else if (buzzRound && r.state === 'reading') openBuzzers(); else timer.toggle(); }
    return;
  }
  if (view === 'lobby' && game && n >= 1 && n <= Math.min(9, game.teams.length)) {
    const el = $(`[data-lteam="${n - 1}"]`); if (el) { SFX.buzz(); el.classList.remove('ping'); void el.offsetWidth; el.classList.add('ping'); setTimeout(() => el.classList.remove('ping'), 500); }
    return;
  }
  if (view === 'battle' && battle) {
    if (battle.state === 'q') { const no = battle.qs[battle.i % battle.qs.length].order.length, k = n >= 1 && n <= no ? n - 1 : 'abcd'.slice(0, no).indexOf(e.key.toLowerCase()); if (k >= 0 && e.key.length === 1) { e.preventDefault(); answerBattle(k); } }
    else if (battle.state === 'a' && (e.key === 'Enter' || e.code === 'Space')) { e.preventDefault(); battleNext(); }
  }
});
document.addEventListener('fullscreenchange', () => { if (!document.fullscreenElement) document.body.classList.remove('proj'); });

/* Le démarrage se fait dans net.js (chargé en dernier). */
