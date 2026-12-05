/* =========================================================
   BibleTalk Arena — tranches d'âge
   Chaque tranche choisit ses niveaux de questions, son temps de réponse
   et les sujets (débats, dilemmes, tribunal, conseil) qui lui conviennent.
   Niveaux de questions : 0 = tout-petits, 1-3 = facile → difficile, 4 = expert adulte.
   ========================================================= */
const AGES = [
  { id: 'mix',     name: 'Mixte (tous âges)',  short: 'Tous âges',      icon: '👨‍👩‍👧‍👦', levels: [1, 2, 3],    time: 1,   desc: 'Questions de tous niveaux, sujets accessibles à tous.' },
  { id: 'pousses', name: 'Jeunes pousses',     short: 'Jeunes pousses', icon: '🌱', levels: [0],          time: 2,   opts: 3, desc: 'Les tout-petits (moins de 6 ans) : questions très simples, 3 réponses, beaucoup de temps.' },
  { id: '6-11',    name: '6-11 ans',           short: '6-11 ans',       icon: '🧒', levels: [0, 1],       time: 1.5, desc: 'Questions faciles, temps allongé, situations de la vie d’enfant.' },
  { id: '12-15',   name: '12-15 ans',          short: '12-15 ans',      icon: '🎒', levels: [1, 2],       time: 1,   desc: 'Collège : école, amis, réseaux sociaux.' },
  { id: '16-18',   name: '16-18 ans',          short: '16-18 ans',      icon: '🎧', levels: [1, 2, 3],    time: 1,   desc: 'Lycée : choix de vie, foi personnelle, pression du groupe.' },
  { id: '18-25',   name: '18-25 ans',          short: '18-25 ans',      icon: '🎓', levels: [2, 3, 4],    time: 1,   desc: 'Études, premiers emplois, indépendance.' },
  { id: '25-35',   name: '25-35 ans',          short: '25-35 ans',      icon: '💼', levels: [2, 3, 4],    time: 1,   desc: 'Couple, travail, famille, engagement.' },
  { id: '35+',     name: '35 ans et plus',     short: '35 ans et +',    icon: '🏡', levels: [3, 4],       time: 1,   desc: 'Questions pointues, famille, transmission, responsabilités.' },
];
// Rang de chaque tranche (0 = plus jeunes) pour les sujets étiquetés « ages: [de, à] »
const AGE_RANK = { pousses: 0, '6-11': 1, '12-15': 2, '16-18': 3, '18-25': 4, '25-35': 5, '35+': 6 };
const AGE_DEFAULT = [2, 6]; // sujets d'origine : à partir de 12 ans
const ageOf = id => AGES.find(a => a.id === id) || AGES[0];
function fitsAge(it, age) {
  // Mixte : sujets qui parlent aux jeunes comme aux adultes (ni « enfants seulement », ni « adultes seulement »)
  if (!age || age === 'mix') return !it.ages || (it.ages[0] <= 2 && it.ages[1] >= 4);
  if (it.custom && !it.ages) return true;
  const r = AGE_RANK[age], [a, b] = it.ages || AGE_DEFAULT;
  return r >= a && r <= b;
}
// Niveaux autorisés selon la tranche, resserrés par la difficulté choisie (débutant = moitié basse, expert = moitié haute)
function ageLevels(age, diff) {
  const L = ageOf(age).levels;
  if (L.length < 2 || !diff || diff === 'inter') return L;
  return diff === 'debutant' ? L.slice(0, Math.ceil(L.length / 2)) : L.slice(Math.floor(L.length / 2));
}
// Ordre des réponses : 3 réponses pour les tout-petits (la bonne + 2 leurres), sinon 4
const qOrder = age => ageOf(age).opts === 3 ? shuffle([0, ...shuffle([1, 2, 3]).slice(0, 2)]) : shuffle([0, 1, 2, 3]);
const levelLabel = d => d === 0 ? '🌱 Tout-petits' : d === 4 ? '🎓 Expert' : '★'.repeat(d) + '☆'.repeat(3 - d);

/* ---------- Questions pour les tout-petits (niveau 0) et les adultes (niveau 4) ---------- */
[
  // Tout-petits : phrases courtes, réponses évidentes
  ['genese', 0, 'Qui a créé le monde ?', ['Dieu', 'Noé', 'Moïse', 'Un roi'], 'Genèse 1:1'],
  ['genese', 0, 'Comment s’appelait le premier homme ?', ['Adam', 'Abel', 'Noé', 'David'], 'Genèse 2:20'],
  ['genese', 0, 'Dans quel jardin vivaient Adam et Ève ?', ['Le jardin d’Éden', 'Le jardin du roi', 'Le jardin de Babylone', 'Le jardin des oliviers'], 'Genèse 2:8'],
  ['genese', 0, 'Quel oiseau est revenu vers Noé avec une feuille d’olivier ?', ['Une colombe', 'Un corbeau', 'Un aigle', 'Un hibou'], 'Genèse 8:11'],
  ['genese', 0, 'Combien de jours Dieu a-t-il travaillé avant de se reposer ?', ['6', '2', '10', '1'], 'Genèse 2:2'],
  ['exode', 0, 'Quel bébé a été caché dans un panier sur le fleuve ?', ['Moïse', 'Samuel', 'Joseph', 'David'], 'Exode 2:3'],
  ['exode', 0, 'Combien de commandements Dieu a-t-il donnés à Moïse ?', ['10', '3', '7', '100'], 'Exode 34:28'],
  ['exode', 0, 'Que s’est-il passé quand Moïse a levé son bâton sur la mer ?', ['La mer s’est ouverte', 'Il a neigé', 'La mer a gelé', 'Des poissons ont sauté'], 'Exode 14:21'],
  ['exode', 0, 'Qu’est-il arrivé aux murailles de Jéricho ?', ['Elles sont tombées', 'Elles ont grandi', 'Elles ont brûlé', 'Elles ont été peintes'], 'Josué 6:20'],
  ['rois', 0, 'Avec quoi David a-t-il lancé la pierre contre Goliath ?', ['Une fronde', 'Un arc', 'Une épée', 'Un bâton'], '1 Samuel 17:49'],
  ['rois', 0, 'Qui était très, très fort grâce à Dieu ?', ['Samson', 'Jonas', 'Zachée', 'Timothée'], 'Juges 14:6'],
  ['rois', 0, 'Quel métier faisait David quand il était petit ?', ['Berger', 'Pêcheur', 'Boulanger', 'Soldat'], '1 Samuel 16:11'],
  ['prophetes', 0, 'Quel gros animal a avalé Jonas ?', ['Un grand poisson', 'Un lion', 'Un chameau', 'Un ours'], 'Jonas 2:1'],
  ['prophetes', 0, 'Avec quels animaux Daniel a-t-il passé la nuit ?', ['Des lions', 'Des moutons', 'Des chevaux', 'Des oiseaux'], 'Daniel 6:16-22'],
  ['prophetes', 0, 'Qui a fermé la gueule des lions pour protéger Daniel ?', ['Un ange de Dieu', 'Un soldat', 'Le roi', 'Un chien'], 'Daniel 6:22'],
  ['evangiles', 0, 'Où le bébé Jésus a-t-il été couché ?', ['Dans une crèche', 'Dans un palais', 'Dans un bateau', 'Dans un arbre'], 'Luc 2:7'],
  ['evangiles', 0, 'Qui a suivi une étoile pour venir voir Jésus ?', ['Les mages', 'Les soldats', 'Les pêcheurs', 'Les marchands'], 'Matthieu 2:1-2'],
  ['evangiles', 0, 'Qu’a fait Jésus pour les enfants qu’on lui amenait ?', ['Il les a bénis', 'Il les a renvoyés', 'Il les a grondés', 'Il les a ignorés'], 'Marc 10:16'],
  ['evangiles', 0, 'Que s’est-il passé quand Jésus a dit au vent : « Silence, tais-toi ! » ?', ['La tempête s’est calmée', 'Il a plu encore plus', 'Le bateau a coulé', 'Il a neigé'], 'Marc 4:39'],
  ['evangiles', 0, 'Qu’a fait Jésus trois jours après sa mort ?', ['Il est ressuscité', 'Il est parti en voyage', 'Il a dormi', 'Il s’est caché'], 'Luc 24:6-7'],
  ['evangiles', 0, 'Quel oiseau est descendu sur Jésus quand il a été baptisé ?', ['Une colombe', 'Un aigle', 'Un moineau', 'Un corbeau'], 'Matthieu 3:16'],
  ['paraboles', 0, 'Que cherche le bon berger ?', ['Sa brebis perdue', 'Son chapeau', 'Un trésor', 'Son chien'], 'Luc 15:4'],
  ['miracles', 0, 'Qui a donné ses cinq pains et ses deux poissons à Jésus ?', ['Un petit garçon', 'Un roi', 'Un soldat', 'Une reine'], 'Jean 6:9'],
  ['sagesse', 0, 'Qui est mon berger, dit le Psaume 23 ?', ['L’Éternel (Dieu)', 'Le roi', 'Mon voisin', 'Le soleil'], 'Psaume 23:1'],
  ['femmes', 0, 'Qui n’a pas voulu quitter sa belle-maman Naomi ?', ['Ruth', 'Ève', 'Sara', 'Marthe'], 'Ruth 1:16'],
  ['exil', 0, 'Qu’ont reconstruit Néhémie et le peuple autour de Jérusalem ?', ['Une muraille', 'Un bateau', 'Une tour', 'Un pont'], 'Néhémie 2:17'],
  ['actes', 0, 'Qui est venu sur les disciples comme des langues de feu ?', ['Le Saint-Esprit', 'Un ange', 'Un oiseau', 'Un roi'], 'Actes 2:3-4'],
  ['epitres', 0, 'Que demande la Bible aux enfants envers leurs parents ?', ['Leur obéir', 'Les ignorer', 'Se cacher', 'Ne jamais parler'], 'Éphésiens 6:1'],

  // Experts adultes
  ['genese', 4, 'Quel âge avait Mathusalem à sa mort ?', ['969 ans', '930 ans', '777 ans', '1 000 ans'], 'Genèse 5:27'],
  ['genese', 4, 'Quel roi de Salem, sacrificateur du Dieu Très-Haut, a béni Abram ?', ['Melchisédek', 'Abimélec', 'Laban', 'Jéthro'], 'Genèse 14:18-19'],
  ['genese', 4, 'Comment Agar a-t-elle nommé l’Éternel qui lui avait parlé dans le désert ?', ['Le Dieu qui me voit', 'Le Dieu qui pourvoit', 'Le Dieu de paix', 'Le Dieu des armées'], 'Genèse 16:13'],
  ['exode', 4, 'Qui a conseillé à Moïse d’établir des chefs pour juger le peuple avec lui ?', ['Jéthro, son beau-père', 'Aaron, son frère', 'Caleb', 'Koré'], 'Exode 18:13-24'],
  ['exode', 4, 'Quels espions ont rapporté un bon témoignage sur le pays de Canaan ?', ['Josué et Caleb', 'Moïse et Aaron', 'Nadab et Abihu', 'Phinées et Éléazar'], 'Nombres 14:6-9'],
  ['exode', 4, 'Quel artisan Dieu a-t-il rempli de son Esprit pour construire le tabernacle ?', ['Betsaleel', 'Hiram', 'Ithamar', 'Koré'], 'Exode 31:2-3'],
  ['rois', 4, 'Quel fils de David s’est révolté et est resté suspendu à un chêne ?', ['Absalom', 'Adonija', 'Amnon', 'Salomon'], '2 Samuel 18:9'],
  ['rois', 4, 'Sous quel roi le royaume d’Israël s’est-il divisé en deux ?', ['Roboam', 'Salomon', 'Asa', 'Josaphat'], '1 Rois 12:16-20'],
  ['rois', 4, 'Dans la caverne, qu’a fait David au roi Saül qui le poursuivait ?', ['Il a coupé un pan de son manteau', 'Il l’a blessé', 'Il lui a volé sa lance', 'Il l’a fait prisonnier'], '1 Samuel 24:5'],
  ['prophetes', 4, 'Quel prophète a épousé Gomer sur l’ordre de Dieu ?', ['Osée', 'Amos', 'Michée', 'Joël'], 'Osée 1:2-3'],
  ['prophetes', 4, 'Quel prophète a annoncé que le Messie naîtrait à Bethléhem Éphrata ?', ['Michée', 'Ésaïe', 'Jérémie', 'Malachie'], 'Michée 5:1'],
  ['prophetes', 4, 'Combien de soirs et de matins sont annoncés en Daniel 8:14 ?', ['2 300', '1 260', '1 290', '70 semaines'], 'Daniel 8:14'],
  ['evangiles', 4, 'Quel disciple était surnommé Didyme ?', ['Thomas', 'Philippe', 'Nathanaël', 'Jude'], 'Jean 11:16'],
  ['evangiles', 4, 'Près de quel réservoir Jésus a-t-il guéri un homme malade depuis 38 ans ?', ['Béthesda', 'Siloé', 'Le puits de Jacob', 'Gihon'], 'Jean 5:2-9'],
  ['evangiles', 4, 'Quel membre du conseil a demandé le corps de Jésus à Pilate ?', ['Joseph d’Arimathée', 'Nicodème', 'Gamaliel', 'Caïphe'], 'Luc 23:50-52'],
  ['actes', 4, 'Quel docteur de la loi a conseillé au sanhédrin de laisser aller les apôtres ?', ['Gamaliel', 'Anne', 'Caïphe', 'Alexandre'], 'Actes 5:34-39'],
  ['actes', 4, 'Qui Philippe a-t-il baptisé sur la route de Gaza ?', ['Un eunuque éthiopien, ministre de la reine Candace', 'Corneille', 'Simon le magicien', 'Lydie'], 'Actes 8:27-38'],
  ['actes', 4, 'Comment s’appelait le centenier qui a reçu Pierre à Césarée ?', ['Corneille', 'Julius', 'Lysias', 'Félix'], 'Actes 10:1'],
  ['sagesse', 4, 'Quel livre se conclut par « Crains Dieu et observe ses commandements » ?', ['L’Ecclésiaste', 'Les Proverbes', 'Job', 'Le Cantique des cantiques'], 'Ecclésiaste 12:15'],
  ['sagesse', 4, 'À qui sont attribuées les paroles de Proverbes 30 ?', ['Agur', 'Lemuel', 'Salomon', 'Asaph'], 'Proverbes 30:1'],
  ['femmes', 4, 'Quelle prophétesse a été consultée sous Josias, après la découverte du livre de la loi ?', ['Hulda', 'Débora', 'Anne', 'Noadia'], '2 Rois 22:14'],
  ['femmes', 4, 'Quel couple a expliqué plus exactement la voie de Dieu à Apollos ?', ['Priscille et Aquilas', 'Ananias et Saphira', 'Lydie et Jason', 'Andronicus et Junias'], 'Actes 18:26'],
  ['exil', 4, 'Quel roi perse a autorisé Néhémie à rebâtir Jérusalem ?', ['Artaxerxès', 'Cyrus', 'Darius le Mède', 'Nebucadnetsar'], 'Néhémie 2:1-8'],
  ['exil', 4, 'Quel prophète a vu le grand prêtre Josué recevoir des vêtements purs ?', ['Zacharie', 'Aggée', 'Malachie', 'Ézéchiel'], 'Zacharie 3:1-5'],
  ['paraboles', 4, 'Combien le serviteur impitoyable devait-il à son maître ?', ['Dix mille talents', 'Cent deniers', 'Mille talents', 'Cinq cents deniers'], 'Matthieu 18:24'],
  ['miracles', 4, 'Quel prophète a ressuscité le fils de la Sunamite ?', ['Élisée', 'Élie', 'Ésaïe', 'Samuel'], '2 Rois 4:32-35'],
  ['epitres', 4, 'Quelle épître présente Melchisédek comme figure du sacerdoce de Christ ?', ['Hébreux', 'Romains', 'Galates', '1 Pierre'], 'Hébreux 7:1-3'],
  ['epitres', 4, 'À quelle Église Paul écrit-il « Je puis tout par celui qui me fortifie » ?', ['Philippes', 'Éphèse', 'Colosses', 'Thessalonique'], 'Philippiens 4:13'],
].forEach((x, i) => QUESTIONS.push({ id: 'qa' + i, w: x[0], d: x[1], q: x[2], a: x[3], r: x[4] }));

/* ---------- Tranches d'âge des sujets existants ---------- */
const AGE_TAGS = {
  // Débats
  d6: [2, 4], d7: [2, 5], d19: [2, 5],
  // Dilemmes
  dl3: [2, 4], dl4: [2, 4], dl5: [1, 3], dl6: [2, 4], dl7: [3, 6], dl8: [2, 5],
  // Tribunal
  t1: [3, 6], t2: [0, 6], t3: [1, 6], t4: [2, 6], t5: [1, 6], t6: [1, 6], t7: [3, 6], t8: [1, 6], t9: [1, 6],
  // Conseil des sages
  c1: [1, 4], c2: [2, 5], c3: [1, 5], c4: [2, 4], c6: [3, 4], c7: [1, 6],
};
[DEBATS, DILEMMES, TRIBUNAL, CONSEIL].forEach(l => l.forEach(it => { if (AGE_TAGS[it.id]) it.ages = AGE_TAGS[it.id]; }));

/* ---------- Nouveaux sujets : enfants et adultes ---------- */
DEBATE_THEMES.push('Famille');
DEBATS.push(
  // Enfants (jeunes pousses et 6-11 ans)
  { id: 'dk1', ages: [0, 1], theme: 'Vie pratique', q: 'Faut-il toujours partager ses jouets ?', refs: [['Actes 20:35', 'Il y a plus de bonheur à donner'], ['Luc 6:31', 'Faites aux autres ce que vous voudriez qu’on vous fasse'], ['2 Corinthiens 9:7', 'Dieu aime celui qui donne avec joie'], ['Philippiens 2:4', 'Penser aussi aux autres'], ['Proverbes 22:9', 'Celui qui partage son pain sera béni']], qs: ['Est-ce difficile de prêter ce qu’on aime ?', 'Comment Jésus partageait-il ?'] },
  { id: 'dk2', ages: [0, 1], theme: 'Relations', q: 'Doit-on être gentil avec tout le monde à l’école ?', refs: [['Jean 15:12', 'Aimez-vous les uns les autres'], ['Luc 10:36-37', 'Qui a été le prochain ?'], ['Romains 12:16', 'Ne pas se croire supérieur'], ['Éphésiens 4:32', 'Soyez bons les uns envers les autres'], ['Proverbes 13:20', 'Choisir aussi de bons amis']], qs: ['Être gentil, est-ce être ami avec tout le monde ?', 'Que faire si quelqu’un est méchant avec moi ?'] },
  { id: 'dk3', ages: [0, 1], theme: 'Foi et vie', q: 'Dieu écoute-t-il les prières des enfants ?', refs: [['Marc 10:14-16', 'Laissez venir à moi les petits enfants'], ['1 Samuel 3:10', 'Le petit Samuel entend Dieu'], ['Psaume 8:3', 'Par la bouche des enfants'], ['Matthieu 7:7', 'Demandez, et l’on vous donnera'], ['Philippiens 4:6', 'Parlez à Dieu de tout']], qs: ['Pour quoi aimes-tu prier ?', 'Comment Dieu peut-il répondre ?'] },
  { id: 'dk4', ages: [1, 1], theme: 'Vie pratique', q: 'Peut-on dire un petit mensonge pour ne pas faire de peine ?', refs: [['Éphésiens 4:25', 'Dites la vérité'], ['Proverbes 12:22', 'Dieu aime ceux qui disent vrai'], ['Colossiens 3:9', 'Ne mentez pas les uns aux autres'], ['Éphésiens 4:15', 'La vérité avec amour'], ['Proverbes 15:1', 'Une réponse douce']], qs: ['Comment dire la vérité gentiment ?'] },
  { id: 'dk5', ages: [1, 1], theme: 'Vie pratique', q: 'Les écrans et les jeux vidéo, c’est bien ou pas ?', refs: [['Philippiens 4:8', 'Penser à ce qui est beau et bon'], ['Ecclésiaste 3:1', 'Un temps pour chaque chose'], ['Psaume 101:3', 'Ne rien mettre de mauvais devant mes yeux'], ['1 Corinthiens 10:31', 'Tout pour la gloire de Dieu'], ['Éphésiens 5:15-16', 'Bien utiliser son temps']], qs: ['Combien de temps d’écran, c’est raisonnable ?', 'Que faire d’autre ensemble ?'] },
  { id: 'dk6', ages: [1, 1], theme: 'Famille', q: 'Faut-il obéir à ses parents même quand on n’est pas d’accord ?', refs: [['Éphésiens 6:1-3', 'Enfants, obéissez à vos parents'], ['Exode 20:12', 'Honore ton père et ta mère'], ['Luc 2:51', 'Jésus enfant était soumis à ses parents'], ['Colossiens 3:20', 'Cela est agréable au Seigneur'], ['Proverbes 1:8', 'Écoute l’instruction de ton père']], qs: ['Comment dire qu’on n’est pas d’accord, avec respect ?'] },
  // Adultes
  { id: 'da1', ages: [4, 6], theme: 'Famille', q: 'Dans un couple, faut-il tout mettre en commun, même l’argent ?', refs: [['Genèse 2:24', 'Les deux deviendront une seule chair'], ['Éphésiens 5:21-25', 'Soyez soumis les uns aux autres'], ['Ecclésiaste 4:9-12', 'Deux valent mieux qu’un'], ['Amos 3:3', 'Marcher ensemble, d’un commun accord'], ['Proverbes 31:11', 'Le cœur de son mari a confiance en elle'], ['Luc 14:28', 'Calculer ensemble avant de bâtir']], qs: ['Comment décider ensemble des dépenses ?', 'La transparence est-elle une marque d’amour ?'] },
  { id: 'da2', ages: [5, 6], theme: 'Famille', q: 'Faut-il imposer la foi à ses enfants ?', refs: [['Deutéronome 6:6-7', 'Tu les inculqueras à tes enfants'], ['Proverbes 22:6', 'Instruis l’enfant selon la voie qu’il doit suivre'], ['Josué 24:15', 'Moi et ma maison, nous servirons l’Éternel'], ['2 Timothée 1:5', 'La foi de Loïs et d’Eunice'], ['Éphésiens 6:4', 'N’irritez pas vos enfants'], ['Luc 15:11-24', 'Le père laisse partir… et attend']], qs: ['Transmettre ou imposer : où est la limite ?', 'Que dit notre exemple plus que nos paroles ?'] },
  { id: 'da3', ages: [4, 6], theme: 'Vie pratique', q: 'Peut-on refuser une promotion pour garder du temps pour Dieu et sa famille ?', refs: [['Matthieu 6:33', 'Cherchez premièrement le royaume'], ['Marc 8:36', 'Que sert-il de gagner le monde entier ?'], ['Ecclésiaste 4:6', 'Mieux vaut une main pleine avec repos'], ['Exode 20:9-10', 'Six jours de travail, un jour de repos'], ['Psaume 127:2', 'En vain vous levez-vous matin'], ['Colossiens 3:23', 'Travailler de bon cœur']], qs: ['Ambition et foi sont-elles compatibles ?'] },
  { id: 'da4', ages: [4, 6], theme: 'Société', q: 'Un chrétien doit-il s’engager en politique ?', refs: [['Jérémie 29:7', 'Recherchez le bien de la ville'], ['Daniel 2:48-49', 'Daniel au service de Babylone'], ['Genèse 41:41', 'Joseph gouverneur'], ['Néhémie 1:11', 'Néhémie au palais du roi'], ['Matthieu 5:13-14', 'Sel de la terre, lumière du monde'], ['1 Timothée 2:1-2', 'Prier pour ceux qui gouvernent']], qs: ['Quels risques, quelles occasions ?'] },
  { id: 'da5', ages: [5, 6], theme: 'Église', q: 'Les plus anciens doivent-ils laisser les responsabilités aux plus jeunes ?', refs: [['1 Timothée 4:12', 'Que personne ne méprise ta jeunesse'], ['Tite 2:2-6', 'Les âgés et les jeunes, chacun son rôle'], ['1 Rois 12:6-8', 'Roboam rejette le conseil des anciens'], ['Psaume 71:18', 'Annoncer ta force à la génération présente'], ['Actes 2:17', 'Vieillards et jeunes gens'], ['2 Timothée 2:2', 'Confier à des hommes fidèles']], qs: ['Comment transmettre sans s’effacer ni s’accrocher ?'] },
  { id: 'da6', ages: [4, 6], theme: 'Société', q: 'Est-il sage de s’endetter pour une maison ou une voiture ?', refs: [['Proverbes 22:7', 'Celui qui emprunte est l’esclave de celui qui prête'], ['Romains 13:8', 'Ne devez rien à personne, si ce n’est de vous aimer'], ['Luc 14:28-30', 'Calculer la dépense'], ['Proverbes 21:20', 'Le sage a des provisions'], ['Psaume 37:21', 'Le méchant emprunte et ne rend pas'], ['Hébreux 13:5', 'Contentez-vous de ce que vous avez']], qs: ['Toutes les dettes se valent-elles ?'] },
);
DILEMMES.push(
  // Enfants
  { id: 'dlk1', ages: [0, 1], title: 'Le goûter', s: 'À la récré, un camarade n’a pas de goûter. Toi, tu en as un.', o: ['Je partage avec lui', 'Je mange tout seul, c’est à moi', 'Je le dis à la maîtresse'], refs: [['Luc 3:11', 'Que celui qui a de quoi manger partage'], ['Actes 20:35', 'Plus de bonheur à donner'], ['Proverbes 22:9', 'Celui qui partage son pain sera béni']], piste: 'Partager rend heureux, et Jésus nous apprend à penser aux autres.' },
  { id: 'dlk2', ages: [0, 1], title: 'Le vase cassé', s: 'Tu as cassé un vase en jouant au ballon dans la maison.', o: ['Je le dis tout de suite à mes parents', 'Je cache les morceaux', 'Je dis que c’est le chat'], refs: [['Proverbes 28:13', 'Celui qui avoue obtient miséricorde'], ['Éphésiens 4:25', 'Dites la vérité'], ['1 Jean 1:9', 'Dieu pardonne quand on reconnaît']], piste: 'Dire la vérité, c’est courageux. Dieu et les parents savent pardonner.' },
  { id: 'dlk3', ages: [0, 1], title: 'Le nouveau', s: 'Un nouvel élève est tout seul dans la cour.', o: ['Je vais jouer avec lui', 'Je le laisse, je ne le connais pas', 'Je ris de lui avec les autres'], refs: [['Matthieu 7:12', 'Faites aux autres ce que vous voudriez'], ['Romains 15:7', 'Accueillez-vous les uns les autres'], ['Hébreux 13:2', 'N’oubliez pas l’hospitalité']], piste: 'Jésus allait vers ceux qui étaient seuls. Un sourire peut changer la journée de quelqu’un.' },
  { id: 'dlk4', ages: [0, 1], title: 'Le jouet pris', s: 'Ton frère ou ta sœur a pris ton jouet sans demander.', o: ['Je lui demande gentiment de me le rendre', 'Je le tape', 'Je casse son jouet à lui'], refs: [['Proverbes 15:1', 'Une réponse douce calme la colère'], ['Romains 12:21', 'Surmonte le mal par le bien'], ['Matthieu 5:9', 'Heureux ceux qui font la paix']], piste: 'On peut être en colère sans faire de mal : parler calmement, ou demander de l’aide à un adulte.' },
  { id: 'dlk5', ages: [0, 1], title: 'La prière du soir', s: 'Le soir, tu es très fatigué et tu n’as pas envie de prier.', o: ['Je dis une petite prière toute simple', 'Je ne prie pas', 'Je demande à papa ou maman de prier avec moi'], refs: [['Psaume 4:9', 'Je me couche et je m’endors en paix'], ['Philippiens 4:6', 'Parlez à Dieu de tout'], ['1 Thessaloniciens 5:17', 'Priez sans cesse']], piste: 'Dieu aime aussi les prières toutes courtes : un merci suffit !' },
  // Adultes
  { id: 'dla1', ages: [4, 6], title: 'Le samedi au travail', s: 'Ton responsable te demande de travailler un samedi ; ta période d’essai pourrait ne pas être validée si tu refuses.', o: ['Je refuse et j’explique ma conviction avec respect', 'J’accepte cette fois', 'Je propose de rattraper un autre jour'], refs: [['Exode 20:8-11', 'Le jour du repos'], ['Daniel 1:8-16', 'Proposer une alternative avec respect'], ['Daniel 6:10', 'Fidèle comme auparavant'], ['Matthieu 6:33', 'Cherchez premièrement le royaume'], ['Colossiens 3:23', 'Un travail fait de bon cœur']], piste: 'La fidélité s’accompagne souvent d’une proposition concrète et d’un travail exemplaire le reste de la semaine.' },
  { id: 'dla2', ages: [5, 6], title: 'Le parent âgé', s: 'Ton père vieillit et ne peut plus vivre seul, mais ton couple et ton travail sont déjà très chargés.', o: ['Je l’accueille chez moi', 'Je cherche un établissement de qualité', 'Je partage la charge avec la fratrie'], refs: [['Exode 20:12', 'Honore ton père et ta mère'], ['1 Timothée 5:4-8', 'Prendre soin des siens'], ['Ruth 1:16-17', 'La fidélité de Ruth'], ['Jean 19:26-27', 'Jésus confie sa mère à Jean'], ['Galates 6:2', 'Portez les fardeaux les uns des autres']], piste: 'Honorer ses parents peut prendre plusieurs formes : l’essentiel est de ne pas les abandonner et de ne pas porter seul.' },
  { id: 'dla3', ages: [4, 6], title: 'La caisse de l’Église', s: 'Tu es trésorier et tu remarques qu’un responsable respecté a fait des dépenses mal justifiées.', o: ['J’en parle d’abord avec lui en privé', 'J’alerte directement le comité', 'Je ne dis rien pour éviter le conflit'], refs: [['Matthieu 18:15-17', 'D’abord entre toi et lui seul'], ['2 Corinthiens 8:20-21', 'Irréprochables devant Dieu et devant les hommes'], ['Proverbes 27:6', 'Les blessures d’un ami'], ['Luc 16:10', 'Fidèle dans les moindres choses'], ['Galates 6:1', 'Avec un esprit de douceur']], piste: 'Transparence et douceur ne s’opposent pas : la démarche de Matthieu 18 protège à la fois la vérité et la personne.' },
  { id: 'dla4', ages: [5, 6], title: 'L’ado qui doute', s: 'Ton enfant de 16 ans t’annonce qu’il ne croit plus en Dieu et ne veut plus venir à l’Église.', o: ['Je l’oblige à venir', 'Je respecte son choix et garde le dialogue ouvert', 'Je lui propose un autre cadre (groupe de jeunes, mentor)'], refs: [['Luc 15:11-24', 'Le père qui attend'], ['Proverbes 22:6', 'Instruis l’enfant'], ['Colossiens 3:21', 'N’irritez pas vos enfants'], ['Jean 20:24-29', 'Jésus rejoint Thomas dans son doute'], ['1 Pierre 3:15', 'Répondre avec douceur et respect']], piste: 'Le doute peut être une étape. La relation compte plus que la présence imposée.' },
);
CONSEIL.push(
  { id: 'ck1', ages: [0, 1], s: 'Un copain t’invite à jouer, mais tu as promis d’aider à la maison.', refs: [['Matthieu 5:37', 'Que votre oui soit oui'], ['Colossiens 3:20', 'Obéir à ses parents'], ['Proverbes 20:11', 'L’enfant montre par ses actions qui il est']] },
  { id: 'ck2', ages: [0, 1], s: 'Tu as peur du noir le soir.', refs: [['Psaume 4:9', 'Je m’endors en paix'], ['Psaume 56:4', 'Quand j’ai peur, j’ai confiance en toi'], ['Ésaïe 41:10', 'Ne crains rien, je suis avec toi'], ['Josué 1:9', 'L’Éternel est avec toi partout'], ['Psaume 121:3-4', 'Celui qui te garde ne dort pas']] },
  { id: 'ca1', ages: [4, 6], s: 'Ton couple traverse une crise : vous ne vous parlez presque plus.', refs: [['Éphésiens 4:26', 'Que le soleil ne se couche pas sur votre colère'], ['1 Corinthiens 13:4-7', 'L’amour est patient'], ['Colossiens 3:13-14', 'Pardonnez-vous, revêtez-vous de l’amour'], ['Ecclésiaste 4:12', 'La corde à trois fils'], ['Jacques 1:19', 'Prompt à écouter']] },
  { id: 'ca2', ages: [4, 6], s: 'Tu viens de perdre ton emploi et tu as une famille à nourrir.', refs: [['Philippiens 4:19', 'Dieu pourvoira à tous vos besoins'], ['Matthieu 6:31-33', 'Ne vous inquiétez pas'], ['Psaume 37:25', 'Je n’ai point vu le juste abandonné'], ['1 Rois 17:8-16', 'La veuve de Sarepta'], ['Proverbes 16:3', 'Recommande tes œuvres à l’Éternel']] },
);
