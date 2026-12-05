// BibleTalk Arena — connexion des téléphones par QR code (pair à pair, WebRTC via PeerJS)
// L'écran de l'animateur est l'« hôte » ; joueurs et co-animateurs s'y connectent depuis leur téléphone.
'use strict';

const LIBS = {
  peer: ['https://cdn.jsdelivr.net/npm/peerjs@1.5.4/dist/peerjs.min.js', () => window.Peer],
  qr: ['https://cdn.jsdelivr.net/npm/qrcode-generator@1.4.4/qrcode.js', () => window.qrcode],
};
const libPromises = {};
function loadLib(k) {
  const [src, ready] = LIBS[k];
  if (ready()) return Promise.resolve();
  return libPromises[k] || (libPromises[k] = new Promise((res, rej) => {
    const s = document.createElement('script'); s.src = src; s.async = true;
    s.onload = () => (ready() ? res() : rej(new Error(k)));
    s.onerror = () => { delete libPromises[k]; s.remove(); rej(new Error(k)); };
    document.head.appendChild(s);
  }));
}
const PEER_PREFIX = 'bibletalk-arena-';
const CID = (() => { let c = store.get('cid', null); if (!c) { c = Math.random().toString(36).slice(2) + Date.now().toString(36); store.set('cid', c); } return c; })();
function appURL() {
  const u = (settings.publicUrl || '').trim() || (location.origin + location.pathname);
  return u.replace(/[?#].*$/, '').replace(/index\.html$/, '');
}
const joinURL = mc => appURL() + '?join=' + game.code + (mc ? '&mc=1' : '');
const isLocalURL = u => /^(file:|null|https?:\/\/(localhost|127\.|\[::1\]))/i.test(u);
function qrSVG(text) {
  const q = qrcode(0, 'M'); q.addData(text); q.make();
  return q.createSvgTag(6, 12).replace(/^<svg([^>]*)>/, (m, a) => '<svg' + a.replace(/\s(width|height)="[^"]*"/g, '') + '>');
}

/* ================= Côté animateur (hôte) ================= */
const NET = {
  peer: null, st: 'off', err: '', conns: new Map(), pending: null, tries: 0, beat: null,
  members() { return [...this.conns.values()].filter(r => r.m).map(r => r.m); },
  count() { return this.members().filter(m => m.role === 'player').length; },
  isPhone(ti, name) { return this.members().some(m => m.role === 'player' && m.team === ti && m.name === name); },

  async open() {
    if (!game || (this.peer && !this.peer.destroyed)) return;
    this.st = 'connecting'; this.err = ''; render();
    try { await Promise.all([loadLib('peer'), loadLib('qr')]); }
    catch (e) { this.st = 'error'; this.err = 'Impossible de charger les modules de connexion : Internet est nécessaire sur cet appareil.'; return render(); }
    if (!game.netPin) game.netPin = String(Math.floor(1000 + Math.random() * 9000));
    game.netOn = true;
    const p = this.peer = new Peer(PEER_PREFIX + game.code, { debug: 0 });
    p.on('open', () => { this.st = 'on'; this.tries = 0; render(); });
    p.on('connection', c => this.accept(c));
    p.on('disconnected', () => { if (!p.destroyed) setTimeout(() => { try { p.reconnect(); } catch (e) { } }, 1500); });
    p.on('error', e => {
      if (e.type === 'peer-unavailable') return;
      if (e.type === 'unavailable-id' && this.tries < 6) { this.tries++; try { p.destroy(); } catch (_) { } this.peer = null; setTimeout(() => this.open(), 3000); return; }
      this.st = 'error';
      this.err = e.type === 'unavailable-id' ? 'Ce code de salle est déjà utilisé sur un autre appareil. Recréez une salle.' : ['network', 'server-error', 'socket-error', 'socket-closed'].includes(e.type) ? 'Serveur de connexion injoignable : vérifiez Internet.' : 'Erreur de connexion (' + e.type + ').';
      render();
    });
    clearInterval(this.beat); this.beat = setInterval(() => this.sync(), 4000);
  },
  close(forget = false) {
    this.conns.forEach(r => { try { r.conn.send({ t: 'closed' }); } catch (e) { } });
    const p = this.peer; this.peer = null;
    if (p) setTimeout(() => { try { p.destroy(); } catch (e) { } }, 300);
    this.conns.clear(); this.st = 'off'; clearInterval(this.beat);
    if (forget && game) game.netOn = false;
  },
  accept(c) {
    const rec = { conn: c, m: null };
    this.conns.set(c.peer, rec);
    c.on('open', () => c.send({ t: 'room', name: game.name, code: game.code, mode: game.mode, choose: !!game.opts.choose, teams: game.teams.map(t => ({ name: t.name, emoji: t.emoji, color: t.color, n: t.players.length })) }));
    c.on('data', d => { try { this.onData(rec, d); } catch (e) { console.error(e); } });
    c.on('close', () => { if (this.conns.get(c.peer) === rec) this.conns.delete(c.peer); render(); });
    c.on('error', () => { });
  },
  onData(rec, d) {
    if (!d || typeof d !== 'object' || !game) return;
    if (d.t === 'hello') return this.hello(rec, d);
    const m = rec.m; if (!m) return;
    const r = game.round;
    if (d.t === 'buzz' && m.role === 'player' && view === 'game' && r && (r.type === 'quiz' || r.type === 'verset')) buzz(m.team, m.name);
    if (d.t === 'pick' && m.role === 'player' && view === 'game' && r && r.type === 'quiz') pickAnswer(Number(d.k), m.team);
    if (d.t === 'hint' && m.role === 'player' && view === 'game' && r && r.type === 'quiz') useHint(m.team);
    if (d.t === 'vote' && m.role === 'player') this.vote(m, String(d.key), Number(d.i));
    if (d.t === 'act' && m.role === 'mc') this.remote(String(d.act), d.d || {});
  },
  hello(rec, d) {
    const role = d.role === 'mc' ? 'mc' : 'player', name = String(d.name || '').trim().slice(0, 30), cid = String(d.cid || '').slice(0, 40);
    const fail = msg => rec.conn.send({ t: 'error', msg });
    if (!cid) return fail('Identifiant manquant.');
    if (role === 'mc' && String(d.pin || '') !== game.netPin) return fail('Code co-animateur incorrect.');
    if (role === 'player' && !name) return fail('Indique ton prénom.');
    this.conns.forEach((o, k) => { if (o !== rec && o.m && o.m.cid === cid) { o.m = null; try { o.conn.close(); } catch (e) { } this.conns.delete(k); } });
    let m = game.members[cid];
    if (role === 'player' && isSolo()) {
      // Individuel : une fiche par joueur (retrouvée à la reconnexion)
      let ti = m && m.role === 'player' ? game.teams.findIndex(t => t.players.includes(m.name)) : -1;
      const back = ti >= 0;
      if (!back) { ti = addSoloPlayer(name); if (ti < 0) return fail('La salle est complète.'); }
      const nm = game.teams[ti].name;
      m = game.members[cid] = { cid, name: nm, team: ti, role };
      if (!back) { game.log.unshift(`📱 ${nm} a rejoint la partie`); toast(`📱 ${nm} a rejoint la partie`); }
    } else if (role === 'player') {
      const n = game.teams.length, wanted = game.opts.choose ? Number(d.team) : -1;
      if (m && m.role === 'player') { const pl = game.teams[m.team]?.players, ix = pl ? pl.indexOf(m.name) : -1; if (ix >= 0) pl.splice(ix, 1); }
      else if (isFull(game.teams.reduce((s, t) => s + t.players.length, 0))) return fail('La salle est complète.');
      let team = wanted >= 0 && wanted < n ? wanted : (m && m.role === 'player' && m.team < n ? m.team : this.leastFilled());
      let nm = name, k = 2; while (game.teams.some(t => t.players.includes(nm))) nm = name + ' ' + (k++);
      game.teams[team].players.push(nm);
      const back = m && m.role === 'player' && m.team === team;
      m = game.members[cid] = { cid, name: nm, team, role };
      if (!back) { game.log.unshift(`📱 ${nm} a rejoint ${game.teams[team].emoji} ${game.teams[team].name}`); toast(`📱 ${nm} a rejoint l’équipe ${game.teams[team].name}`); }
    } else {
      m = game.members[cid] = { cid, name: name || 'Co-animateur', team: -1, role };
      game.log.unshift(`🎛️ ${m.name} pilote en co-animateur`); toast(`🎛️ ${m.name} est connecté en co-animateur`);
    }
    rec.m = m; SFX.coin(); render();
  },
  /* Répartition au hasard parmi les équipes les moins remplies (équilibre garanti) */
  leastFilled() { const min = Math.min(...game.teams.map(t => t.players.length)); return rand(game.teams.map((t, i) => i).filter(i => game.teams[i].players.length === min)); },
  kick(cid, msg = true) {
    this.conns.forEach(r => { if (r.m && r.m.cid === cid) { if (msg) try { r.conn.send({ t: 'kicked' }); } catch (e) { } r.m = null; } });
    delete game.members[cid];
  },
  resyncMembers() {
    Object.values(game.members).forEach(m => {
      if (m.role !== 'player') return;
      const ti = game.teams.findIndex(t => t.players.includes(m.name));
      if (ti < 0) this.kick(m.cid); else m.team = ti;
    });
  },
  voteDef(r) {
    if (!r || !r.phases) return null;
    const ph = r.phases[r.p];
    if (r.type === 'debat' && ph.k === 'intro') return { key: 'open', title: 'Ton avis de départ', options: ['✅ Oui', '❌ Non', '🤔 Cela dépend'] };
    if (r.type === 'debat' && ph.k === 'vote') return { key: 'final', title: isSolo() ? 'Qui a été le plus convaincant ?' : 'Quelle équipe a été la plus convaincante ?', options: game.teams.map(t => t.emoji + ' ' + t.name), selfBlock: true };
    if (r.type === 'dilemme' && (ph.k === 'prep' || ph.k === 'choose')) return { key: 'choice', title: isSolo() ? 'Ton choix' : 'Le choix de ton équipe', options: getItem('dilemme', r.item).o.map((o, k) => 'ABC'[k] + '. ' + o), team: true };
    if (r.type === 'tribunal' && ph.k === 'verdict') return { key: 'verdict', title: 'Ton verdict de juré', options: ['⚖️ Accusation', '🛡️ Défense'], exclude: game.teams.length > 2 ? [r.acc, r.def] : [] };
    return null;
  },
  vote(m, key, i) {
    const r = game.round, v = view === 'game' ? this.voteDef(r) : null;
    if (!v || v.key !== key || !(i >= 0 && i < v.options.length)) return;
    if (v.exclude && v.exclude.includes(m.team)) return;
    if (v.team) { r.choices[m.team] = i; return render(); }
    if (v.selfBlock && i === m.team) return;
    const arr = r.votes[key] || (r.votes[key] = v.options.map(() => 0));
    const nv = (r.netVotes = r.netVotes || {})[key] || (r.netVotes[key] = {});
    const prev = nv[m.cid]; if (prev === i) return;
    if (prev != null && arr[prev] > 0) arr[prev]--;
    arr[i]++; nv[m.cid] = i; render();
  },
  remote(act, d) {
    const allowed = ['skipRead', 'hint', 'launch', 'judge', 'reveal', 'nextQ', 'swap', 'step', 'tToggle', 'tAdd', 'tReset', 'award', 'adj', 'vcrit', 'undo', 'voteWin', 'verdict', 'startGame', 'banner'];
    if (!allowed.includes(act) || !ACT[act]) return;
    if (act === 'startGame' ? view !== 'lobby' : view !== 'game') return;
    ACT[act](Object.fromEntries(Object.entries(d).map(([k, v]) => [k, String(v)])));
  },
  mcControls(r) {
    const C = (act, label, d = {}, cls = '') => ({ act, label, d, cls });
    const out = [];
    if (r.type === 'quiz' || r.type === 'verset') {
      if (r.state === 'ready') out.push(C('launch', r.type === 'quiz' ? '▶ Lancer la question' : '▶ Afficher le verset', {}, 'gold'), C('swap', '🔀 Changer'), C('nextQ', 'Passer'));
      if (r.state === 'reading') out.push(C('skipRead', '⏩ Ouvrir les buzzers', {}, 'gold'));
      if (r.state === 'open') out.push(C('reveal', r.type === 'quiz' && isRace() ? '⏹ Arrêter et révéler' : 'Révéler la réponse'));
      if (r.state === 'buzzed') {
        if (r.type === 'quiz') out.push(C('judge', '✔ Bonne réponse (oral)', { ok: 1 }, 'green'), C('judge', '✖ Mauvaise réponse (oral)', { ok: 0 }, 'red'));
        else { VERSE_CRIT.forEach(c => { if (!r.crit[r.buzz + '_' + c.k]) out.push(C('vcrit', `✔ ${c.name} +${c.pts}`, { c: c.k }, 'green')); }); out.push(C('judge', '✖ Rien de juste', { ok: 0 }, 'red'), C('reveal', 'Révéler')); }
      }
      if (r.state === 'timeout' && r.type === 'verset') out.push(C('reveal', 'Révéler la référence'));
      if (r.state === 'revealed' || r.state === 'timeout') out.push(C('nextQ', 'Suivant ▶', {}, 'gold'));
    } else {
      const ph = r.phases[r.p];
      if (ph.k === 'vote' && !r.given.final) out.push(C('voteWin', '🏆 +25 au vote remporté', { key: 'final', pts: 25 }, 'gold'));
      if (ph.k === 'verdict' && !r.given.verdict) out.push(C('verdict', '🏛️ Rendre le verdict', {}, 'gold'));
      out.push(C('step', '◀ Étape précédente', { d: -1 }), C('step', 'Étape suivante ▶', { d: 1 }, 'gold'));
      if (r.p === 0) out.push(C('swap', '🔀 Autre sujet'));
    }
    out.push(C('tToggle', '⏯ Chrono'), C('tAdd', '+30 s'), C('undo', '↶ Annuler'));
    return out;
  },
  snap(m) {
    const inGame = view === 'game' && game.round, mode = game.over ? 'end' : inGame ? 'round' : view === 'lobby' ? 'lobby' : 'pause';
    const s = { name: game.name, code: game.code, mode, solo: isSolo(), banner: game.banner, ri: game.ri, nr: game.rounds.length,
      teams: game.teams.map(t => ({ name: t.name, emoji: t.emoji, color: t.color, score: t.score, n: t.players.length })),
      timer: { left: timer.left, total: timer.total, running: timer.running, label: timer.label } };
    if (mode === 'lobby' && m.role === 'mc') s.controls = [{ act: 'startGame', label: '🚀 Lancer la partie', d: {}, cls: 'gold' }];
    if (mode === 'end') s.ranking = [...game.teams].sort((a, b) => b.score - a.score).map(t => ({ name: t.name, emoji: t.emoji, color: t.color, score: t.score }));
    if (mode !== 'round') return s;
    const r = game.round, T = TYPES[r.type];
    Object.assign(s, { type: r.type, typeName: T.name, icon: T.icon, color: T.color });
    if (r.type === 'quiz' || r.type === 'verset') {
      Object.assign(s, { state: r.state, locked: r.locked, buzz: r.buzz, buzzName: r.buzzName || '', qi: r.qi, qn: (r.qs || r.vs).length, key: game.ri + '-' + r.qi });
      if (r.state !== 'ready') {
        if (r.type === 'quiz') { const cur = r.qs[r.qi], q = QBYID[cur.id]; s.q = q.q; s.opts = cur.order.map(oi => q.a[oi]); s.wrong = r.wrong || []; s.race = isRace(); const h = r.hint || { n: 0, ref: false, elim: [] }; s.hint = { n: h.n, ref: h.ref ? hintRefText(q) : '', elim: h.elim, cost: HINT_COST[h.n] || 0, avail: game.opts.hints !== false && hintInfo(cur, h, r.wrong || []).avail }; if (m && r.answers && r.answers[m.team]) s.mine = r.answers[m.team].k; if (r.results) s.results = r.results; if (r.state === 'revealed' || r.state === 'timeout') { s.answer = q.a[0]; s.ref = q.r; } }
        else { const v = getItem('verset', r.vs[r.qi]); s.q = '« ' + v.t + ' »'; if (r.state === 'revealed') { s.answer = v.ctx; s.ref = v.r; } }
      }
    } else {
      const ph = r.phases[r.p], it = getItem(r.type, r.item);
      Object.assign(s, { phase: ph.k, phaseLabel: ph.label, speaker: phaseTeam(r, ph), key: game.ri + '-' + r.item + '-' + r.p });
      s.title = r.type === 'tribunal' ? `${it.title} — ${it.qs[0]}` : (it.q || it.s);
      if (r.type === 'dilemme') s.options = it.o;
      if (r.type === 'tribunal') s.roles = { acc: r.acc, def: r.def };
      if (r.type === 'conseil' && m.team >= 0 && game.teams[m.team]) { const ch = CHARACTERS.find(c => c.id === charOf(r, m.team)); s.char = { name: ch.name, icon: ch.icon, traits: ch.traits, quote: ch.quote, qref: ch.qref, ctx: ch.ctx, story: ch.story }; }
      if (ph.k === 'enrich') s.refs = it.refs;
      const v = this.voteDef(r);
      if (v) { s.vote = { ...v }; s.myVote = v.team ? r.choices[m.team] : (r.netVotes && r.netVotes[v.key] ? r.netVotes[v.key][m.cid] : undefined); }
    }
    if (m.role === 'mc') { s.controls = this.mcControls(r); s.crit = T.crit; }
    return s;
  },
  sync() {
    if (!this.conns.size || this.pending || !game) return;
    this.pending = setTimeout(() => { this.pending = null; this.broadcast(); }, 120);
  },
  broadcast() {
    if (!game) return;
    this.conns.forEach(rec => {
      if (!rec.m || !rec.conn.open) return;
      try { rec.conn.send({ t: 'state', s: this.snap(rec.m), you: { team: rec.m.team, role: rec.m.role, name: rec.m.name } }); } catch (e) { }
    });
  },

  /* --- Interface hôte --- */
  qrBlock(mc = false) {
    const url = joinURL(mc);
    return `<a class="qr-box" href="${esc(url)}" target="_blank" rel="noopener" title="Ouvrir le lien">${qrSVG(url)}</a><div class="qr-url">${esc(url.replace(/^https?:\/\//, ''))}</div>
      ${isLocalURL(url) ? `<div class="warn-box">⚠️ Cette adresse est locale : les téléphones ne pourront pas l’ouvrir. Publiez l’application en ligne (https) ou indiquez son adresse publique dans ⚙️ Réglages.</div>` : ''}`;
  },
  lobbyCard() {
    let body;
    if (this.st === 'off') body = `<p class="soft" style="margin-top:0">Les jeunes scannent un QR code pour rejoindre leur équipe, <b>buzzer</b> et <b>voter</b> depuis leur téléphone. Un co-animateur peut aussi piloter la partie depuis le sien.</p><button class="btn blue" data-act="netOpen">📱 Activer la connexion par QR code</button><p class="soft" style="margin-bottom:0">Internet nécessaire sur cet écran et sur les téléphones. ${navigator.onLine === false ? '<b>📴 Vous êtes hors ligne :</b> jouez avec les buzzers au clavier.' : 'Sans Internet, jouez avec les buzzers au clavier.'}</p>`;
    else if (this.st === 'connecting') body = `<div class="row"><span class="spin"></span><span>Ouverture de la salle aux téléphones…</span></div>`;
    else if (this.st === 'error') body = `<div class="warn-box">${esc(this.err)}</div><button class="btn" data-act="netOpen">Réessayer</button>`;
    else body = `<div class="net-on"><div>${this.qrBlock(false)}</div><div><b style="font-size:18px">Scannez pour jouer</b><p class="soft">Ou rendez-vous sur l’application et entrez le code <b>${game.code}</b>.</p><div class="tag">📱 ${this.count()} joueur${this.count() > 1 ? 's' : ''} connecté${this.count() > 1 ? 's' : ''}</div>${this.members().some(m => m.role === 'mc') ? '<div class="tag" style="margin-top:6px">🎛️ Co-animateur connecté</div>' : ''}<div class="row" style="margin-top:12px"><button class="btn small" data-act="netMC">🎛️ QR co-animateur</button><button class="btn small ghost" data-act="netPanel">👥 Connectés</button><button class="btn small ghost" data-act="netClose">Couper</button></div></div></div>`;
    return `<div class="card net-card"><h3>📱 Connexion des téléphones</h3>${body}</div>`;
  },
  topButton() {
    const on = this.st === 'on';
    return `<button class="icon-btn net-btn ${on ? 'on' : ''}" data-act="netPanel" title="Téléphones connectés">📱${on ? `<small>${this.count()}</small>` : ''}</button>`;
  },
  panel() {
    if (this.st !== 'on') return openModal(`<span class="eyebrow">Téléphones</span><h2>📱 Connexion par QR code</h2>${this.lobbyCard().replace('class="card net-card"', 'class="net-card"')}<div class="row" style="margin-top:12px"><button class="btn ghost" data-act="closeModal">Fermer</button></div>`);
    const ms = this.members();
    openModal(`<div class="row"><h2 style="margin:0">📱 Rejoindre la partie</h2><span class="sp"></span><button class="icon-btn" data-act="closeModal" aria-label="Fermer">✕</button></div>
      <div class="net-on" style="margin-top:12px"><div>${this.qrBlock(false)}</div><div><p style="margin-top:0">Code de la salle : <b style="font-size:22px;letter-spacing:3px">${game.code}</b></p>
      <h4 style="margin-bottom:6px">Connectés (${ms.length})</h4><div class="net-list">${ms.length ? ms.map(m => `<div class="row">${m.role === 'mc' ? '🎛️' : game.teams[m.team]?.emoji || '📱'} <span>${esc(m.name)}</span><span class="soft">${m.role === 'mc' ? 'co-animateur' : esc(game.teams[m.team]?.name || '')}</span><span class="sp"></span><button class="mini" data-act="netKick" data-cid="${esc(m.cid)}" title="Retirer">✕</button></div>`).join('') : '<span class="soft">Personne pour l’instant.</span>'}</div>
      <div class="row" style="margin-top:12px"><button class="btn small" data-act="netMC">🎛️ QR co-animateur</button><button class="btn small ghost" data-act="netClose">Couper la connexion</button></div></div></div>`);
    $('#modal .card').classList.add('wide');
  },
};

Object.assign(ACT, {
  netOpen: () => { closeModal(); NET.open(); },
  netClose: () => { if (!confirm('Couper la connexion des téléphones ?')) return; closeModal(); NET.close(true); render(); },
  netPanel: () => NET.panel(),
  netMC: () => {
    openModal(`<span class="eyebrow">Co-animateur</span><h2>🎛️ Piloter depuis un téléphone</h2><p class="soft">À ne pas projeter : la personne qui scanne ce QR code et saisit le code secret pourra lancer les questions, valider les réponses, attribuer des points et gérer le chrono.</p>
      <div class="net-on"><div>${NET.qrBlock(true)}</div><div><span class="soft">Code secret co-animateur</span><div class="pin">${esc(game.netPin)}</div></div></div>
      <div class="row" style="margin-top:12px"><button class="btn ghost" data-act="closeModal">Fermer</button></div>`);
    $('#modal .card').classList.add('wide');
  },
  netKick: d => { const m = game.members[d.cid]; if (!m) return; if (m.role === 'player' && isSolo()) { if (!game.started) { const ix = game.teams.findIndex(t => t.players.includes(m.name)); if (ix >= 0) game.teams.splice(ix, 1); } } else if (m.role === 'player') { const pl = game.teams[m.team]?.players, ix = pl ? pl.indexOf(m.name) : -1; if (ix >= 0) pl.splice(ix, 1); } NET.kick(d.cid); render(); NET.panel(); },
});
// Les modifications d'équipes faites par l'animateur se répercutent sur les téléphones
['distribute', 'rmPlayer', 'clearPlayers'].forEach(k => { const f = ACT[k]; ACT[k] = (d, b, e) => { f(d, b, e); if (game) { NET.resyncMembers(); render(); } }; });

/* ================= Côté téléphone (joueur ou co-animateur) ================= */
const JOIN = {
  code: '', peer: null, conn: null, st: 'connecting', room: null, s: null, you: null, err: '', form: null, rt: null, sAt: 0, lastKey: '', registered: false, closed: false,
  init(code, mc) {
    this.code = code;
    const saved = store.get('join_' + code, null);
    this.form = saved || { name: P.name !== 'Joueur' ? P.name : '', team: -1, mc: !!mc, pin: '' };
    if (mc) this.form.mc = true;
    this.registered = !!saved;
    this.start();
    setInterval(() => this.paintTimer(), 250);
  },
  async start() {
    this.closed = false; if (!this.s) this.st = 'connecting'; render();
    try { await loadLib('peer'); } catch (e) { this.st = 'error'; this.err = 'Impossible de charger le module de connexion. Vérifie ta connexion Internet.'; render(); return this.retry(5000); }
    this.connect();
  },
  connect() {
    if (this.closed) return;
    if (!this.peer || this.peer.destroyed) {
      const p = this.peer = new Peer({ debug: 0 });
      p.on('open', () => this.dial());
      p.on('disconnected', () => { if (!p.destroyed) try { p.reconnect(); } catch (_) { } });
      p.on('error', e => {
        if (e.type === 'peer-unavailable') { this.err = 'Salle introuvable : l’animateur doit activer la connexion par QR code (ou la salle est fermée).'; if (!this.s) this.st = 'error'; else this.st = 'lost'; render(); this.retry(4000); }
        else if (['network', 'server-error', 'socket-error', 'socket-closed', 'disconnected'].includes(e.type)) { this.err = 'Serveur de connexion injoignable. Vérifie Internet.'; this.st = this.s ? 'lost' : 'error'; render(); try { p.destroy(); } catch (_) { } this.peer = null; this.retry(4000); }
      });
    } else if (this.peer.open) this.dial();
  },
  dial() {
    if (this.conn) { const old = this.conn; this.conn = null; try { old.close(); } catch (e) { } }
    const c = this.conn = this.peer.connect(PEER_PREFIX + this.code, { reliable: true });
    c.on('data', d => { if (this.conn === c) this.onData(d); });
    c.on('close', () => { if (this.conn !== c || this.closed) return; this.st = this.s ? 'lost' : 'connecting'; render(); this.retry(2500); });
    c.on('error', () => { });
  },
  retry(ms) { clearTimeout(this.rt); this.rt = setTimeout(() => this.connect(), ms); },
  onData(d) {
    if (!d || typeof d !== 'object') return;
    if (d.t === 'room') { this.room = d; this.err = ''; if (this.registered) { this.hello(); if (!this.s) this.st = 'joining'; } else this.st = 'form'; render(); }
    else if (d.t === 'state') {
      this.s = d.s; this.you = d.you; this.sAt = performance.now(); this.st = 'live'; this.err = '';
      if (d.you && d.you.role === 'player') this.form.team = d.you.team;
      store.set('join_' + this.code, this.form);
      const k = (d.s.key || d.s.mode) + '|' + (d.s.state || '') + '|' + d.s.buzz;
      if (k !== this.lastKey) { this.lastKey = k; this.buzzSent = false; this.pickSent = false; if (d.s.state === 'buzzed' && d.s.buzz === d.you.team && navigator.vibrate) navigator.vibrate([120, 60, 120]); }
      render();
    }
    else if (d.t === 'error') { this.err = d.msg; this.registered = false; store.del('join_' + this.code); this.st = 'form'; render(); }
    else if (d.t === 'kicked') { this.registered = false; store.del('join_' + this.code); this.s = null; this.st = 'form'; this.err = 'L’animateur t’a retiré de la salle. Tu peux la rejoindre à nouveau.'; render(); }
    else if (d.t === 'closed') { this.closed = true; this.st = 'closed'; render(); }
  },
  hello() { const f = this.form; this.send({ t: 'hello', cid: CID, name: f.name, team: f.mc ? -1 : f.team, role: f.mc ? 'mc' : 'player', pin: f.pin }); },
  send(m) { if (this.conn && this.conn.open) { this.conn.send(m); return true; } toast('📡 Connexion en cours…'); return false; },
  paintTimer() {
    const s = this.s; if (!s || view !== 'join') return;
    const t = s.timer, left = t.running ? Math.max(0, t.left - (performance.now() - this.sAt) / 1000) : t.left;
    $$('[data-jtimer]').forEach(el => {
      el.classList.toggle('idle', !t.total); el.classList.toggle('warn', t.running && left <= 10);
      $('.t-val', el).textContent = fmtTime(left); $('.t-label', el).textContent = t.label || '';
      $('.t-bar i', el).style.width = (t.total ? left / t.total * 100 : 0) + '%';
    });
  },
};
const jTimerHTML = () => `<div class="timer idle" data-jtimer><div class="t-row"><span class="t-label"></span><span class="t-val">0:00</span></div><div class="t-bar"><i></i></div></div>`;

VIEWS.join = () => {
  const J = JOIN, shell = inner => `<div class="remote-wrap"><div class="remote-brand"><span class="logo">📖</span><b>BibleTalk Arena</b><span class="sp"></span><span class="soft">Salle ${esc(J.code)}</span></div>${inner}</div>`;
  if (J.st === 'connecting' || J.st === 'joining') return shell(`<div class="card center"><span class="spin big"></span><p>${J.st === 'joining' ? 'Connexion à ton équipe…' : 'Connexion à la salle…'}</p>${J.err ? `<p class="soft">${esc(J.err)}</p>` : ''}</div>`);
  if (J.st === 'error') return shell(`<div class="card center"><div style="font-size:44px">📡</div><p>${esc(J.err)}</p><button class="btn gold" data-act="jRetry">Réessayer</button><p class="soft">Nouvelle tentative automatique dans quelques secondes…</p></div>`);
  if (J.st === 'closed') return shell(`<div class="card center"><div style="font-size:44px">🏁</div><h2>La salle est fermée</h2><p class="soft">Merci d’avoir joué ! L’animateur peut la rouvrir à tout moment.</p><button class="btn gold" data-act="jRetry">Se reconnecter</button></div>`);
  if (J.st === 'form') return shell(joinForm());
  return shell((J.st === 'lost' ? `<div class="banner">📡 Connexion perdue — reconnexion en cours…</div>` : '') + joinLive());
};
function joinForm() {
  const J = JOIN, f = J.form, teams = J.room ? J.room.teams : [];
  return `<div class="card">
    <span class="eyebrow">Rejoindre</span><h2>${esc(J.room ? J.room.name : 'La salle')}</h2>
    ${J.err ? `<div class="warn-box">${esc(J.err)}</div>` : ''}
    <div class="chips" style="margin:12px 0 16px"><button class="chip ${f.mc ? '' : 'on'}" data-act="jRole" data-mc="0">🙋 Joueur</button><button class="chip ${f.mc ? 'on' : ''}" data-act="jRole" data-mc="1">🎛️ Co-animateur</button></div>
    <div class="field"><label for="j-name">${f.mc ? 'Ton prénom (facultatif)' : 'Ton prénom'}</label><input id="j-name" class="input" data-jf="name" value="${esc(f.name)}" maxlength="30" autocomplete="given-name"></div>
    ${f.mc ? `<div class="field"><label for="j-pin">Code secret co-animateur</label><input id="j-pin" class="input" data-jf="pin" value="${esc(f.pin)}" inputmode="numeric" maxlength="4" placeholder="4 chiffres affichés chez l’animateur"></div>` :
      J.room && J.room.mode === 'solo' ? `<p class="soft">🙋 Partie en individuel : tu joues pour toi et tu as ton propre score.</p>` :
      J.room && !J.room.choose ? `<p class="soft">🎲 Tu seras placé(e) au hasard dans une équipe.</p>` :
      `<div class="field"><span class="lbl">Ton équipe</span><div class="chips"><button class="chip ${f.team < 0 ? 'on' : ''}" data-act="jTeam" data-i="-1">🎲 Au hasard</button>${teams.map((t, i) => `<button class="chip team ${f.team === i ? 'on' : ''}" style="--c:${t.color}" data-act="jTeam" data-i="${i}">${t.emoji} ${esc(t.name)} <small>(${t.n})</small></button>`).join('')}</div></div>`}
    <button class="btn gold big" style="width:100%" data-act="jGo">C’est parti ! 🚀</button>
  </div>`;
}
function joinLive() {
  const J = JOIN, s = J.s, you = J.you; if (!s || !you) return '';
  const mc = you.role === 'mc', myT = you.team >= 0 ? s.teams[you.team] : null;
  const rank = myT ? s.teams.filter(t => t.score > myT.score).length + 1 : 0;
  let h = `<div class="j-head" style="--c:${myT ? myT.color : '#F4B400'}">${myT ? `<span class="j-emo">${myT.emoji}</span><div><b>${s.solo ? esc(myT.name) : 'Équipe ' + esc(myT.name)}</b><small>${s.solo ? esc(s.name) : esc(you.name)}</small></div><span class="sp"></span><div class="j-score"><b>${myT.score}</b><small>${rank}${rank === 1 ? 'er' : 'e'} / ${s.teams.length}</small></div>` : `<span class="j-emo">🎛️</span><div><b>Co-animateur</b><small>${esc(s.name)}</small></div>`}</div>`;
  if (s.banner) h += `<div class="banner">${esc(s.banner)}</div>`;
  if (s.mode === 'lobby') h += `<div class="card center"><div style="font-size:44px">⏳</div><h2>Tu es dans la salle !</h2>${myT && !s.solo ? `<div class="placed" style="--c:${myT.color}">🎉 Tu joues dans l’équipe <b>${myT.emoji} ${esc(myT.name)}</b></div>` : ''}<p class="soft">La partie va bientôt commencer. Garde ton téléphone allumé : c’est ton buzzer.</p><div class="j-teams">${s.teams.map(t => `<span class="pill" style="--c:${t.color}">${t.emoji} ${esc(t.name)} · ${t.n}</span>`).join('')}</div></div>`;
  if (s.mode === 'pause') h += `<div class="card center"><div style="font-size:44px">⏸</div><p>L’animateur prépare la suite…</p></div>`;
  if (s.mode === 'end') h += `<div class="card"><h2 class="center">🏆 Classement final</h2>${s.ranking.map((t, i) => `<div class="j-rank" style="--c:${t.color}"><b>${['🥇', '🥈', '🥉'][i] || i + 1}</b> ${t.emoji} ${esc(t.name)}<span class="sp"></span><b>${t.score}</b></div>`).join('')}<p class="soft center">Merci d’avoir joué !</p></div>`;
  if (s.mode === 'round') {
    h += `<div class="row j-round"><span class="pill" style="--c:${s.color}">${s.icon} ${esc(s.typeName)}</span><span class="soft">Manche ${s.ri + 1}/${s.nr}</span></div>${jTimerHTML()}`;
    if (s.type === 'quiz' || s.type === 'verset') {
      const lockedMine = myT && s.locked.includes(you.team);
      if (s.state === 'ready') h += `<div class="card center"><div style="font-size:40px">🎯</div><p>${s.type === 'quiz' ? 'Question' : 'Verset'} ${s.qi + 1} / ${s.qn}<br><b>Prépare-toi à buzzer…</b></p></div>`;
      else {
        h += `<div class="card"><div class="j-q ${s.type === 'verset' ? 'verse-sm' : ''}">${esc(s.q)}</div>${s.opts ? `<div class="j-opts">${s.opts.map((o, k) => { const bad = (s.wrong || []).includes(k), el = s.hint && s.hint.elim.includes(k), pick = s.state === 'buzzed' && s.buzz === you.team && !mc && !bad && !el && !J.pickSent; return pick ? `<button data-act="jPick" data-k="${k}"><b>${'ABCD'[k]}</b> ${esc(o)}</button>` : `<div class="${s.answer && o === s.answer ? 'good' : bad || el ? 'bad' : s.mine === k ? 'mine' : ''}"><b>${'ABCD'[k]}</b> ${esc(o)}</div>`; }).join('')}</div>` : ''}${s.hint && s.hint.ref && !s.answer ? `<div class="hint-box">💡 ${esc(s.hint.ref)}</div>` : ''}</div>`;
        if (s.state === 'reading') h += `<div class="card center soft">📖 Lis bien la question… le buzzer s’ouvre dans un instant.</div>`;
        if (s.type === 'quiz' && s.mine !== undefined && !s.results) h += `<div class="card center">🔒 ${s.mine != null ? 'Réponse ' + 'ABCD'[s.mine] + ' enregistrée' : 'Réponse donnée à l’oral'} — résultat à la fin de la question</div>`;
        if (s.results && myT) { const me = s.results.find(x => x.ti === you.team); h += `<div class="card center"><b>${me ? (me.ok ? `✅ Bonne réponse (${me.pos === 0 ? '1re' : me.pos + 1 + 'e'}) · +${me.pts} points` : '❌ Mauvaise réponse') : 'Pas de réponse cette fois'}</b></div>`; }
        if (s.state === 'open' && !mc) h += lockedMine ? `<div class="card center soft">${s.solo ? 'Tu as déjà tenté ta chance' : 'Ton équipe a déjà tenté sa chance'} sur cette question.</div>` : `<button class="j-buzz" style="--c:${myT.color}" data-act="jBuzz" ${J.buzzSent ? 'disabled' : ''}>${J.buzzSent ? '…' : '🔔<br>BUZZ !'}</button>`;
        if (s.state === 'buzzed' && s.type === 'quiz' && s.buzz === you.team && !mc && s.hint && s.hint.avail) h += `<button class="btn ghost" style="width:100%;margin-bottom:8px" data-act="jHint">💡 Indice ${s.hint.cost ? '(−' + s.hint.cost + ' points)' : '(gratuit)'} · ${s.hint.n}/3</button>`;
        if (s.state === 'buzzed') { const bt = s.teams[s.buzz], mine = s.buzz === you.team; h += `<div class="buzzed" style="--c:${bt.color}">${mine ? (s.solo ? '🎤 À toi !' : '🎤 À vous !') : `🔔 ${bt.emoji} ${esc(bt.name)}`}<small>${s.buzzName ? esc(s.buzzName) + ' a buzzé' : ''}${mine ? (s.type === 'quiz' ? (s.solo ? ' · choisis ta réponse ci-dessus' : ' · choisissez votre réponse ci-dessus') : (s.solo ? ' · réponds à voix haute' : ' · répondez à voix haute')) : ''}</small></div>`; }
        if (s.answer || s.ref) h += `<div class="answer">${s.type === 'quiz' ? '✅ ' + esc(s.answer) : ''} ${s.ref ? refLink(s.ref) : ''}${s.type === 'verset' && s.answer ? `<span class="soft">${esc(s.answer)}</span>` : ''}</div>`;
        if (s.state === 'timeout') h += `<p class="hint">⏰ Temps écoulé</p>`;
      }
    } else {
      h += `<div class="card"><div class="soft">${esc(s.phaseLabel)}</div><div class="j-q">${esc(s.title)}</div>`;
      if (s.options && (s.phase === 'intro' || !s.vote)) h += `<ol class="j-list" type="A">${s.options.map(o => `<li>${esc(o)}</li>`).join('')}</ol>`;
      if (s.roles && myT) h += `<div class="tag">${you.team === s.roles.acc ? (s.solo ? '⚖️ Tu accuses' : '⚖️ Ton équipe accuse') : you.team === s.roles.def ? (s.solo ? '🛡️ Tu défends' : '🛡️ Ton équipe défend') : (s.solo ? '👥 Tu fais partie du jury' : '👥 Ton équipe fait partie du jury')}</div>`;
      if (s.char) h += `<div class="char" style="--c:${myT.color};margin-top:12px"><div class="ch-top"><span>${s.char.icon}</span><div><b>Tu parles comme ${esc(s.char.name)}</b><small>${esc(s.char.traits)}</small></div></div><q>${esc(s.char.quote)}</q><p>${refLink(s.char.qref)}${s.char.ctx ? ' · ' + esc(s.char.ctx) : ''}</p>${charStoryHTML(s.char, true)}</div>`;
      h += `</div>`;
      if (s.speaker != null) { const sp = s.teams[s.speaker]; h += `<div class="speaker" style="--c:${sp.color}"><span class="big-emo">${sp.emoji}</span><div><small>🎙️ A la parole</small><b>${s.speaker === you.team ? (s.solo ? 'À toi !' : 'Ton équipe !') : esc(sp.name)}</b></div></div>`; }
      if (s.vote && !mc) {
        const excluded = (s.vote.exclude || []).includes(you.team);
        h += excluded ? `<div class="card center soft">${s.solo ? 'Tu plaides' : 'Ton équipe plaide'} : c’est le jury qui vote.</div>` : `<div class="card"><b>🗳️ ${esc(s.vote.title)}</b>${s.vote.team && !s.solo ? '<div class="soft">Un seul choix par équipe : mettez-vous d’accord !</div>' : ''}<div class="j-votes">${s.vote.options.map((o, i) => `<button class="${s.myVote === i ? 'on' : ''}" data-act="jVote" data-key="${s.vote.key}" data-i="${i}" ${s.vote.selfBlock && i === you.team ? 'disabled' : ''}>${esc(o)}${s.myVote === i ? ' ✔' : ''}</button>`).join('')}</div></div>`;
      }
      if (s.refs) h += `<div class="enrich"><h3>📖 Pour aller plus loin</h3><p class="soft" style="margin:0">Touchez une référence pour lire le passage.</p><ul class="refs">${s.refs.map(([r, n]) => `<li>${refLink(r)}<span>${esc(n)}</span></li>`).join('')}</ul></div>`;
    }
  }
  if (mc) {
    if (s.controls && s.controls.length) h += `<div class="card"><b>🎛️ Commandes</b><div class="j-ctrl">${s.controls.map((c, i) => `<button class="btn ${c.cls || ''}" data-act="jAct" data-i="${i}">${esc(c.label)}</button>`).join('')}</div></div>`;
    if (s.mode === 'round') h += `<div class="card"><b>🏆 Points</b>${s.teams.map((t, i) => `<div class="j-mcteam" style="--c:${t.color}"><div class="row"><b>${t.emoji} ${esc(t.name)}</b><span class="sp"></span><b>${t.score}</b></div><div class="t-crit">${(s.crit || []).map(c => `<button data-act="jAward" data-ti="${i}" data-pts="${c.pts}" data-stat="${c.stat}" data-label="${esc(c.name)}">+${c.pts} ${esc(c.short)}</button>`).join('')}<button data-act="jAward" data-ti="${i}" data-pts="-10" data-label="Ajustement">−10</button><button data-act="jAward" data-ti="${i}" data-pts="10" data-label="Ajustement">+10</button></div></div>`).join('')}</div>`;
  }
  return h;
}
Object.assign(ACT, {
  jRole: d => { JOIN.form.mc = d.mc === '1'; JOIN.err = ''; render(); },
  jTeam: d => { JOIN.form.team = Number(d.i); render(); },
  jGo: () => {
    const f = JOIN.form;
    if (!f.mc && !f.name.trim()) return toast('Indique ton prénom');
    if (f.mc && !/^\d{4}$/.test(f.pin)) return toast('Le code secret fait 4 chiffres');
    JOIN.registered = true; JOIN.err = '';
    if (JOIN.send({ t: 'hello', cid: CID, name: f.name.trim(), team: f.mc ? -1 : f.team, role: f.mc ? 'mc' : 'player', pin: f.pin })) { JOIN.st = 'joining'; render(); }
    if (navigator.wakeLock) navigator.wakeLock.request('screen').catch(() => { });
  },
  jRetry: () => { JOIN.err = ''; JOIN.start(); },
  jBuzz: () => { if (JOIN.buzzSent) return; if (JOIN.send({ t: 'buzz' })) { JOIN.buzzSent = true; if (navigator.vibrate) navigator.vibrate(60); SFX.buzz(); render(); } },
  jPick: d => { if (JOIN.pickSent) return; if (JOIN.send({ t: 'pick', k: Number(d.k) })) { JOIN.pickSent = true; if (navigator.vibrate) navigator.vibrate(40); render(); } },
  jHint: () => { JOIN.send({ t: 'hint' }); },
  jVote: d => { if (JOIN.send({ t: 'vote', key: d.key, i: Number(d.i) })) { JOIN.s.myVote = Number(d.i); render(); } },
  jAct: d => { const c = JOIN.s && JOIN.s.controls && JOIN.s.controls[Number(d.i)]; if (c) JOIN.send({ t: 'act', act: c.act, d: c.d }); },
  jAward: d => JOIN.send({ t: 'act', act: d.stat ? 'award' : 'adj', d: { ti: d.ti, pts: d.pts, stat: d.stat || '', label: d.label } }),
  joinPrompt: () => askText('📱 Code de la salle', '', 6, v => { const c = v.replace(/\D/g, ''); if (c.length === 6) location.href = location.pathname + '?join=' + c; else toast('Le code fait 6 chiffres'); }, { numeric: true, ph: '6 chiffres affichés à l’écran' }),
});
// Buzz dès le contact du doigt (plus réactif qu'un clic)
document.addEventListener('pointerdown', e => { const b = e.target.closest && e.target.closest('[data-act="jBuzz"]'); if (b && !b.disabled) { e.preventDefault(); ACT.jBuzz(); } });
document.addEventListener('input', e => { const k = e.target.dataset && e.target.dataset.jf; if (k && JOIN.form) JOIN.form[k] = e.target.value; });
document.addEventListener('keydown', e => { if (view === 'join' && e.key === 'Enter' && e.target.dataset && e.target.dataset.jf) ACT.jGo(); });

/* ================= Démarrage ================= */
(function boot() {
  const qp = new URLSearchParams(location.search), code = (qp.get('join') || '').replace(/\D/g, '').slice(0, 6);
  if (code.length === 6) { game = null; document.body.classList.add('remote'); view = 'join'; JOIN.init(code, qp.get('mc') === '1'); return; }
  if (game && (!game.teams || !game.rounds)) game = null;
  if (game && !game.members) game.members = {};
  dailyState(); saveP(); render();
  if (game && game.netOn && !game.over) NET.open();
  BIBLE.loadVersions();
  // Hors ligne : service worker (application + bibliothèques), stockage persistant, indicateur réseau
  if ('serviceWorker' in navigator && location.protocol.startsWith('http')) {
    const hadCtrl = !!navigator.serviceWorker.controller;
    navigator.serviceWorker.register('sw.js').catch(() => { });
    navigator.serviceWorker.addEventListener('controllerchange', () => { if (hadCtrl) toast('✨ Nouvelle version installée : elle s’appliquera au prochain chargement'); });
  }
  if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => { });
  const netState = () => { const f = $('.nav-foot'); if (f) f.innerHTML = navigator.onLine ? '🟢 En ligne' : '📴 Hors ligne'; if (view === 'settings' || view === 'lobby') render(); };
  addEventListener('online', netState); addEventListener('offline', netState); netState();
  // Premier lancement en ligne : on prépare la lecture hors ligne de la version par défaut (en arrière-plan)
  const v = settings.version || 'ls1910', conn = navigator.connection;
  if (navigator.onLine && location.protocol.startsWith('http') && !store.get('offline', {})[v] && !(conn && conn.saveData)) setTimeout(() => offlineDownload(v, true), 8000);
})();
