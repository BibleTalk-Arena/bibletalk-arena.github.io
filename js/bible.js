// BibleTalk Arena — lecteur de versets multi-versions
// Texte en ligne : API getBible (versions libres de droits, plus de 100 versions, 60 langues).
// Versions protégées (Segond 21, Semeur, NIV, ESV…) : ouverture sur BibleGateway.
'use strict';

const BOOKS_FR = ['Genèse', 'Exode', 'Lévitique', 'Nombres', 'Deutéronome', 'Josué', 'Juges', 'Ruth', '1 Samuel', '2 Samuel', '1 Rois', '2 Rois', '1 Chroniques', '2 Chroniques', 'Esdras', 'Néhémie', 'Esther', 'Job', 'Psaumes', 'Proverbes', 'Ecclésiaste', 'Cantique des cantiques', 'Ésaïe', 'Jérémie', 'Lamentations', 'Ézéchiel', 'Daniel', 'Osée', 'Joël', 'Amos', 'Abdias', 'Jonas', 'Michée', 'Nahum', 'Habacuc', 'Sophonie', 'Aggée', 'Zacharie', 'Malachie', 'Matthieu', 'Marc', 'Luc', 'Jean', 'Actes', 'Romains', '1 Corinthiens', '2 Corinthiens', 'Galates', 'Éphésiens', 'Philippiens', 'Colossiens', '1 Thessaloniciens', '2 Thessaloniciens', '1 Timothée', '2 Timothée', 'Tite', 'Philémon', 'Hébreux', 'Jacques', '1 Pierre', '2 Pierre', '1 Jean', '2 Jean', '3 Jean', 'Jude', 'Apocalypse'];
const BOOKS_EN = ['Genesis', 'Exodus', 'Leviticus', 'Numbers', 'Deuteronomy', 'Joshua', 'Judges', 'Ruth', '1 Samuel', '2 Samuel', '1 Kings', '2 Kings', '1 Chronicles', '2 Chronicles', 'Ezra', 'Nehemiah', 'Esther', 'Job', 'Psalms', 'Proverbs', 'Ecclesiastes', 'Song of Songs', 'Isaiah', 'Jeremiah', 'Lamentations', 'Ezekiel', 'Daniel', 'Hosea', 'Joel', 'Amos', 'Obadiah', 'Jonah', 'Micah', 'Nahum', 'Habakkuk', 'Zephaniah', 'Haggai', 'Zechariah', 'Malachi', 'Matthew', 'Mark', 'Luke', 'John', 'Acts', 'Romans', '1 Corinthians', '2 Corinthians', 'Galatians', 'Ephesians', 'Philippians', 'Colossians', '1 Thessalonians', '2 Thessalonians', '1 Timothy', '2 Timothy', 'Titus', 'Philemon', 'Hebrews', 'James', '1 Peter', '2 Peter', '1 John', '2 John', '3 John', 'Jude', 'Revelation'];
const norm = s => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/\s+/g, ' ').trim();
const BOOK_INDEX = (() => {
  const m = {};
  BOOKS_FR.forEach((b, i) => { m[norm(b)] = i + 1; });
  BOOKS_EN.forEach((b, i) => { m[norm(b)] = m[norm(b)] || i + 1; });
  Object.assign(m, { psaume: 19, ps: 19, cantique: 22, 'cantique des cantiques': 22, apoc: 66, ac: 44, mt: 40, mc: 41, lc: 42, jn: 43, rm: 45, ep: 49 });
  return m;
})();

// Versions consultables dans l'application (libres de droits) — liste complète chargée en ligne.
const FALLBACK_VERSIONS = [
  { a: 'ls1910', n: 'Louis Segond (1910)', l: 'French' }, { a: 'darby', n: 'Darby', l: 'French' }, { a: 'martin', n: 'Martin (1744)', l: 'French' },
  { a: 'kjv', n: 'King James Version', l: 'English' }, { a: 'web', n: 'World English Bible', l: 'English' }, { a: 'asv', n: 'American Standard Version', l: 'English' },
  { a: 'basicenglish', n: 'Basic English Bible', l: 'English' }, { a: 'ylt', n: 'Young’s Literal Translation', l: 'English' }, { a: 'akjv', n: 'American King James Version', l: 'English' },
];
const LANG_FR = { French: 'Français', English: 'Anglais', Spanish: 'Espagnol', Portuguese: 'Portugais', German: 'Allemand', Italian: 'Italien', Dutch: 'Néerlandais', Arabic: 'Arabe', Hebrew: 'Hébreu', Greek: 'Grec', 'Greek Modern': 'Grec moderne', Latin: 'Latin', Romanian: 'Roumain', Russian: 'Russe', Chinese: 'Chinois', Korean: 'Coréen', Japanese: 'Japonais', Malagasy: 'Malgache', Swahili: 'Swahili', Polish: 'Polonais', Ukrainian: 'Ukrainien', Vietnamese: 'Vietnamien', Turkish: 'Turc' };
// Versions protégées : lecture sur BibleGateway (ouvre un nouvel onglet).
const GATEWAY_VERSIONS = [
  ['SG21', 'Segond 21', 'fr'], ['NEG1979', 'Nouvelle Édition de Genève 1979', 'fr'], ['BDS', 'Bible du Semeur', 'fr'], ['PDV2017', 'Parole de Vie 2017', 'fr'], ['LSG', 'Louis Segond', 'fr'],
  ['NIV', 'New International Version', 'en'], ['ESV', 'English Standard Version', 'en'], ['NLT', 'New Living Translation', 'en'], ['NKJV', 'New King James Version', 'en'], ['CSB', 'Christian Standard Bible', 'en'], ['NASB', 'New American Standard Bible', 'en'], ['MSG', 'The Message', 'en'], ['AMP', 'Amplified Bible', 'en'],
];

const BIBLE = {
  versions: null, loading: null, cache: new Map(),
  async loadVersions() {
    if (this.versions) return this.versions;
    const cached = store.get('versions', null);
    if (cached && cached.at > Date.now() - 7 * 86400000) return (this.versions = cached.list);
    if (!this.loading) this.loading = fetch('https://api.getbible.net/v2/translations.json').then(r => r.json()).then(t => {
      const list = Object.values(t).map(x => ({ a: x.abbreviation, n: x.translation, l: x.language || 'Autres' }));
      store.set('versions', { at: Date.now(), list }); return (this.versions = list);
    }).catch(() => (this.versions = FALLBACK_VERSIONS));
    return this.loading;
  },
  list() { return this.versions || store.get('versions', null)?.list || FALLBACK_VERSIONS; },
  name(a) { return (this.list().find(v => v.a === a) || { n: a }).n; },
  // Réseau d'abord, puis copie hors ligne (Cache API « bta-bible », conservée entre les mises à jour)
  url: (abbr, b, c) => `https://api.getbible.net/v2/${abbr}/${b}/${c}.json`,
  async chapter(abbr, b, c) {
    const k = `${abbr}/${b}/${c}`, url = this.url(abbr, b, c);
    if (this.cache.has(k)) return this.cache.get(k);
    let j;
    try {
      const r = await fetch(url);
      if (!r.ok) throw new Error('absent');
      j = await r.clone().json();
      if (window.caches) caches.open(BIBLE_CACHE).then(cc => cc.put(url, r)).catch(() => { });
    } catch (e) {
      const m = window.caches ? await caches.match(url).catch(() => null) : null;
      if (!m) throw e;
      j = await m.json();
    }
    this.cache.set(k, j); return j;
  },
  /* Tous les chapitres cités dans l'application (bibliothèque, quiz, versets, personnages) */
  allChapters() {
    const set = new Set(), add = ref => { const p = parseRef(ref); if (p && p.b) set.add(p.b + '/' + p.c); };
    [DEBATS, DILEMMES, TRIBUNAL, CONSEIL, THEMES].forEach(l => l.forEach(it => it.refs.forEach(r => add(r[0]))));
    VERSETS.forEach(v => add(v.r)); QUESTIONS.forEach(q => add(q.r)); CHARACTERS.forEach(c => add(c.qref));
    return [...set];
  },
  // Télécharge pour une version tous les chapitres cités, pour lire hors connexion
  async prefetch(abbr, onProgress) {
    if (!window.caches || this.dl) return false;
    const list = this.allChapters(), cc = await caches.open(BIBLE_CACHE);
    let done = 0, ok = 0, i = 0;
    this.dl = { abbr, done: 0, total: list.length };
    const worker = async () => {
      while (i < list.length) {
        const [b, c] = list[i++].split('/'), url = this.url(abbr, b, c);
        try { if (await cc.match(url)) ok++; else { const r = await fetch(url); if (r.ok) { await cc.put(url, r); ok++; } } } catch (e) { }
        this.dl.done = ++done; if (onProgress) onProgress(done, list.length);
      }
    };
    await Promise.all([1, 2, 3, 4].map(worker));
    this.dl = null;
    const off = store.get('offline', {}); off[abbr] = { n: ok, total: list.length, at: Date.now() }; store.set('offline', off);
    return ok;
  },
};
const BIBLE_CACHE = 'bta-bible';

// « Matthieu 18:21-22 », « Genèse 45 et 50:20 », « Exode 7–12 », « Michée 5:1 (5:2 selon…) »
function parseRef(str) {
  const s = String(str).split(/\s\(|\set\s|;|,\s/)[0].trim();
  const m = s.match(/^((?:[1-3]\s*)?[^\d]+?)\.?\s+(\d+)(?:\s*[:.]\s*(\d+)(?:\s*[-–]\s*(\d+))?)?/);
  if (!m) return null;
  const b = BOOK_INDEX[norm(m[1].replace(/^([1-3])\s*/, '$1 '))];
  if (!b) return null;
  return { b, c: Number(m[2]), v1: m[3] ? Number(m[3]) : null, v2: m[4] ? Number(m[4]) : (m[3] ? Number(m[3]) : null) };
}
const refLabel = (p, en = false) => `${(en ? BOOKS_EN : BOOKS_FR)[p.b - 1]} ${p.c}${p.v1 ? ':' + p.v1 + (p.v2 && p.v2 !== p.v1 ? '-' + p.v2 : '') : ''}`;
// Bouton cliquable pour lire un passage (retombe sur du texte simple si la référence n'est pas reconnue)
function refLink(ref, cls = '') {
  return parseRef(ref) ? `<button class="reflink ${cls}" data-act="readRef" data-ref="${esc(ref)}" title="Lire le passage">📖 ${esc(ref)}</button>` : `<span class="ref ${cls}">📖 ${esc(ref)}</span>`;
}
function versionOptions(sel) {
  const groups = {};
  BIBLE.list().forEach(v => (groups[v.l] = groups[v.l] || []).push(v));
  const order = Object.keys(groups).sort((a, b) => (a === 'French' ? -2 : a === 'English' ? -1 : 0) - (b === 'French' ? -2 : b === 'English' ? -1 : 0) || (LANG_FR[a] || a).localeCompare(LANG_FR[b] || b, 'fr'));
  return order.map(l => `<optgroup label="${esc(LANG_FR[l] || l || 'Autres')}">${groups[l].map(v => `<option value="${esc(v.a)}" ${v.a === sel ? 'selected' : ''}>${esc(v.n)}</option>`).join('')}</optgroup>`).join('');
}

const READER = { ref: null, p: null, v1: null, v2: null };
function openReader(ref) {
  const p = parseRef(ref); if (!p) return toast('Référence non reconnue');
  READER.ref = ref; READER.p = p; READER.v1 = settings.version || 'ls1910'; READER.v2 = null;
  drawReader();
  BIBLE.loadVersions().then(() => { if (!$('#modal').hidden && READER.ref === ref) drawReader(); });
}
function drawReader() {
  const p = READER.p, q = encodeURIComponent(refLabel(p, true));
  const col = (abbr, slot) => `<div class="rd-col"><select class="input" data-reader="${slot}" aria-label="Version">${versionOptions(abbr)}</select><div class="rd-text" id="rd-${slot}"><span class="soft">Chargement…</span></div></div>`;
  openModal(`<div class="reader">
    <div class="row"><h2 style="margin:0">📖 ${esc(refLabel(p))}</h2><span class="sp"></span><button class="icon-btn" data-act="closeModal" aria-label="Fermer">✕</button></div>
    ${READER.ref !== refLabel(p) ? `<div class="soft">Référence d’origine : ${esc(READER.ref)}</div>` : ''}
    <div class="rd-cols ${READER.v2 ? 'two' : ''}">${col(READER.v1, 1)}${READER.v2 ? col(READER.v2, 2) : ''}</div>
    <div class="row" style="margin-top:12px">${READER.v2 ? `<button class="btn small ghost" data-act="readerCompare" data-on="0">✕ Fermer la comparaison</button>` : `<button class="btn small" data-act="readerCompare" data-on="1">⇄ Comparer avec une autre version</button>`}<button class="btn small ghost" data-act="readerDefault">⭐ Version par défaut</button></div>
    <details class="gw"><summary>Autres versions (Segond 21, Semeur, NIV, ESV…) — en ligne</summary>
      <p class="soft" style="margin:6px 0">Ces versions sont protégées par le droit d’auteur : elles s’ouvrent sur BibleGateway, dans un nouvel onglet.</p>
      <div class="chips">${GATEWAY_VERSIONS.map(([c, n, l]) => `<a class="chip" target="_blank" rel="noopener" href="https://www.biblegateway.com/passage/?search=${q}&version=${c}" title="${esc(n)}">${l === 'fr' ? '🇫🇷' : '🇬🇧'} ${c}</a>`).join('')}</div>
    </details>
  </div>`);
  $('#modal .card').classList.add('wide');
  fillReader(1, READER.v1); if (READER.v2) fillReader(2, READER.v2);
}
async function fillReader(slot, abbr) {
  const p = READER.p, el = () => $('#rd-' + slot);
  try {
    const j = await BIBLE.chapter(abbr, p.b, p.c);
    let vs = j.verses;
    if (p.v1) vs = vs.filter(v => v.verse >= p.v1 && v.verse <= (p.v2 || p.v1));
    if (!vs.length) throw new Error('vide');
    const ctxLink = p.v1 ? `<button class="link" data-act="readerChapter" style="margin-top:8px">Lire tout le chapitre ${p.c}</button>` : '';
    if (el()) el().innerHTML = `<div class="soft" style="margin-bottom:6px">${esc(j.translation)} — ${esc(j.book_name)} ${p.c}</div>` + vs.map(v => `<p><sup>${v.verse}</sup> ${esc(v.text.trim())}</p>`).join('') + ctxLink;
  } catch (e) {
    if (el()) el().innerHTML = `<p class="soft">${navigator.onLine === false ? '📡 Hors ligne : ce passage n’a pas encore été téléchargé. Dans ⚙️ Réglages, « Télécharger pour lire hors ligne » enregistre tous les passages cités dans l’application.' : 'Ce passage n’est pas disponible dans cette version (certaines ne contiennent que le Nouveau Testament).'}</p>`;
  }
}
Object.assign(ACT, {
  readRef: d => openReader(d.ref),
  readerCompare: d => { READER.v2 = d.on === '1' ? (READER.v1 === 'kjv' ? 'ls1910' : 'kjv') : null; drawReader(); },
  readerDefault: () => { settings.version = READER.v1; saveSettings(); toast(`⭐ Version par défaut : ${BIBLE.name(READER.v1)}`); },
  readerChapter: () => { READER.p = { ...READER.p, v1: null, v2: null }; drawReader(); },
});
document.addEventListener('change', e => {
  const t = e.target;
  if (t.dataset.reader) { const slot = Number(t.dataset.reader); READER['v' + slot] = t.value; const box = $('#rd-' + slot); if (box) box.innerHTML = '<span class="soft">Chargement…</span>'; fillReader(slot, t.value); }
  if (t.hasAttribute('data-defversion')) { settings.version = t.value; saveSettings(); toast(`⭐ Version par défaut : ${BIBLE.name(t.value)}`); }
});
