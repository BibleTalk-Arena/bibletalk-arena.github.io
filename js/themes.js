/* =========================================================
   BibleTalk Arena — thèmes de jeu
   Les questions sont rangées par thème (une question peut appartenir à plusieurs thèmes).
   On peut jouer un thème en salle (catégorie « th:… »), en aventure (combat par thème)
   et parcourir les questions par thème dans la Bibliothèque.
   ========================================================= */
const QTHEMES = [
  { id: 'personnages', icon: '🧑', name: 'Personnages',          boss: 'L’Oubli',            bossIcon: '🌫️' },
  { id: 'jesus',       icon: '✝️', name: 'Jésus',                boss: 'Le Tentateur',       bossIcon: '🐍' },
  { id: 'miracles',    icon: '✨', name: 'Miracles',             boss: 'Le Sceptique',       bossIcon: '🤨' },
  { id: 'paraboles',   icon: '🌱', name: 'Paraboles',            boss: 'Les Ronces',         bossIcon: '🌵' },
  { id: 'prophetes',   icon: '📣', name: 'Prophètes',            boss: 'Le Faux Prophète',   bossIcon: '🎭' },
  { id: 'rois',        icon: '👑', name: 'Rois & reines',        boss: 'Goliath',            bossIcon: '🗿' },
  { id: 'femmes',      icon: '🌸', name: 'Femmes de la Bible',   boss: 'La reine Jézabel',   bossIcon: '🗡️' },
  { id: 'apotres',     icon: '⛵', name: 'Apôtres & Église',     boss: 'La Tempête',         bossIcon: '⛈️' },
  { id: 'lieux',       icon: '🗺️', name: 'Lieux & voyages',      boss: 'Le Labyrinthe',      bossIcon: '🌀' },
  { id: 'nombres',     icon: '🔢', name: 'Nombres & chiffres',   boss: 'Le Grand Calcul',    bossIcon: '🧮' },
  { id: 'animaux',     icon: '🦁', name: 'Animaux',              boss: 'Le Grand Dragon',    bossIcon: '🐉' },
  { id: 'objets',      icon: '🏺', name: 'Objets & symboles',    boss: 'Le Veau d’or',       bossIcon: '🐂' },
  { id: 'famille',     icon: '👪', name: 'Familles & enfants',   boss: 'La Jalousie',        bossIcon: '😠' },
  { id: 'priere',      icon: '🙏', name: 'Prière & louange',     boss: 'Le Découragement',   bossIcon: '🌧️' },
  { id: 'sagesse',     icon: '📜', name: 'Sagesse & Psaumes',    boss: 'L’Orgueil',          bossIcon: '🦚' },
  { id: 'fetes',       icon: '🕯️', name: 'Sabbat & fêtes',       boss: 'L’Agitation',        bossIcon: '⏰' },
  { id: 'creation',    icon: '🌍', name: 'Création & nature',    boss: 'Le Chaos',           bossIcon: '🌪️' },
];
const qthemeOf = id => QTHEMES.find(t => t.id === id);

/* ---------- Nouvelles questions, chacune rangée dans son thème ---------- */
[
  // Animaux
  ['animaux', 'genese', 1, 'Quel animal a parlé à Ève dans le jardin ?', ['Le serpent', 'Le lion', 'La colombe', 'Le chien'], 'Genèse 3:1'],
  ['animaux', 'genese', 2, 'Quel animal Abraham a-t-il offert à la place d’Isaac ?', ['Un bélier', 'Un agneau', 'Un taureau', 'Une colombe'], 'Genèse 22:13'],
  ['animaux', 'exode', 1, 'Lequel de ces animaux faisait partie des plaies d’Égypte ?', ['Les grenouilles', 'Les serpents', 'Les abeilles', 'Les loups'], 'Exode 8:2'],
  ['animaux', 'evangiles', 1, 'Sur quel animal Jésus est-il entré à Jérusalem ?', ['Un ânon', 'Un cheval', 'Un chameau', 'Un bœuf'], 'Jean 12:14'],
  ['animaux', 'evangiles', 1, 'Quel animal a chanté après le reniement de Pierre ?', ['Le coq', 'La colombe', 'Le passereau', 'L’aigle'], 'Matthieu 26:74-75'],
  ['animaux', 'miracles', 2, 'Dans quels animaux Jésus a-t-il envoyé les démons, à Gadara ?', ['Des pourceaux', 'Des chèvres', 'Des moutons', 'Des chiens'], 'Marc 5:12-13'],
  ['animaux', 'rois', 2, 'Quel animal Samson a-t-il déchiré de ses mains ?', ['Un jeune lion', 'Un ours', 'Un loup', 'Un taureau'], 'Juges 14:5-6'],
  ['animaux', 'rois', 2, 'Quels animaux David avait-il tués en gardant les brebis ?', ['Un lion et un ours', 'Un loup et un renard', 'Un serpent et un aigle', 'Un sanglier et un chacal'], '1 Samuel 17:34-36'],
  ['animaux', 'prophetes', 2, 'Ceux qui se confient en l’Éternel prennent leur vol comme…', ['Les aigles', 'Les colombes', 'Les passereaux', 'Les cigognes'], 'Ésaïe 40:31'],
  // Lieux
  ['lieux', 'evangiles', 1, 'Dans quelle ville Jésus a-t-il grandi ?', ['Nazareth', 'Bethléhem', 'Jérusalem', 'Capernaüm'], 'Luc 2:39-40'],
  ['lieux', 'evangiles', 1, 'Dans quel fleuve Jésus a-t-il été baptisé ?', ['Le Jourdain', 'Le Nil', 'L’Euphrate', 'Le Tigre'], 'Marc 1:9'],
  ['lieux', 'genese', 2, 'Sur quelles montagnes l’arche de Noé s’est-elle arrêtée ?', ['Les montagnes d’Ararat', 'Le Sinaï', 'Le Carmel', 'Le mont des Oliviers'], 'Genèse 8:4'],
  ['lieux', 'evangiles', 1, 'Dans quel jardin Jésus a-t-il prié avant son arrestation ?', ['Gethsémané', 'Éden', 'Le jardin du roi', 'Béthanie'], 'Matthieu 26:36'],
  ['lieux', 'prophetes', 1, 'Dans quelle ville Dieu a-t-il envoyé Jonas prêcher ?', ['Ninive', 'Tarsis', 'Babylone', 'Jérusalem'], 'Jonas 1:2'],
  ['lieux', 'genese', 2, 'Dans quel pays la famille de Jacob s’est-elle installée pendant la famine ?', ['L’Égypte', 'Babylone', 'Moab', 'La Perse'], 'Genèse 46:6'],
  ['lieux', 'prophetes', 2, 'Sur quelle montagne Élie a-t-il affronté les prophètes de Baal ?', ['Le Carmel', 'Le Sinaï', 'L’Horeb', 'Le Thabor'], '1 Rois 18:19-20'],
  ['lieux', 'actes', 3, 'De quelle ville l’apôtre Paul était-il originaire ?', ['Tarse', 'Antioche', 'Damas', 'Éphèse'], 'Actes 21:39'],
  ['lieux', 'rois', 1, 'Dans quelle ville Salomon a-t-il bâti le temple ?', ['Jérusalem', 'Béthel', 'Samarie', 'Hébron'], '2 Chroniques 3:1'],
  // Nombres
  ['nombres', 'genese', 1, 'Combien y avait-il de tribus d’Israël ?', ['12', '10', '7', '40'], 'Genèse 49:28'],
  ['nombres', 'exode', 2, 'Combien de fois Israël a-t-il fait le tour de Jéricho le septième jour ?', ['7', '1', '3', '12'], 'Josué 6:15'],
  ['nombres', 'evangiles', 1, 'Combien de jours Jésus a-t-il jeûné dans le désert ?', ['40', '7', '3', '12'], 'Matthieu 4:2'],
  ['nombres', 'rois', 2, 'Combien de pierres David a-t-il prises dans le torrent ?', ['5', '1', '3', '7'], '1 Samuel 17:40'],
  ['nombres', 'rois', 2, 'Avec combien d’hommes Gédéon a-t-il remporté la victoire ?', ['300', '3 000', '12', '10 000'], 'Juges 7:7'],
  ['nombres', 'evangiles', 1, 'Combien de pièces d’argent Judas a-t-il reçues pour livrer Jésus ?', ['30', '10', '50', '100'], 'Matthieu 26:15'],
  ['nombres', 'actes', 2, 'Combien de personnes ont été ajoutées à l’Église le jour de la Pentecôte ?', ['Environ 3 000', '12', '120', 'Environ 500'], 'Actes 2:41'],
  ['nombres', 'genese', 3, 'Quel âge avait Abraham à la naissance d’Isaac ?', ['100 ans', '75 ans', '90 ans', '120 ans'], 'Genèse 21:5'],
  // Objets & symboles
  ['objets', 'exode', 1, 'Quel objet Moïse tenait-il pour accomplir les signes devant Pharaon ?', ['Un bâton', 'Une épée', 'Une couronne', 'Un livre'], 'Exode 4:17'],
  ['objets', 'exode', 2, 'Qu’a-t-on placé dans l’arche de l’alliance ?', ['Les tables de la loi', 'Une couronne d’or', 'Les habits du prêtre', 'Des pièces d’argent'], 'Deutéronome 10:5'],
  ['objets', 'genese', 1, 'Quel vêtement Jacob a-t-il donné à Joseph ?', ['Une tunique de plusieurs couleurs', 'Un manteau royal', 'Une ceinture d’or', 'Des sandales'], 'Genèse 37:3'],
  ['objets', 'evangiles', 1, 'Que les soldats ont-ils mis sur la tête de Jésus ?', ['Une couronne d’épines', 'Une couronne d’or', 'Une couronne de fleurs', 'Un turban'], 'Matthieu 27:29'],
  ['objets', 'epitres', 2, 'Selon Éphésiens 6, qu’est-ce que « l’épée de l’Esprit » ?', ['La parole de Dieu', 'La prière', 'La foi', 'La justice'], 'Éphésiens 6:17'],
  ['objets', 'exode', 1, 'Qu’est-ce qu’Aaron a fabriqué avec l’or du peuple ?', ['Un veau d’or', 'Une arche', 'Un chandelier', 'Une couronne'], 'Exode 32:4'],
  ['objets', 'exode', 3, 'Quel signe Rahab devait-elle attacher à sa fenêtre ?', ['Un cordon de fil écarlate', 'Un drapeau blanc', 'Une lampe allumée', 'Une branche d’olivier'], 'Josué 2:18'],
  ['objets', 'rois', 2, 'Qu’est-ce que Gédéon a posé dehors pour demander un signe à Dieu ?', ['Une toison de laine', 'Une épée', 'Une pierre', 'Une cruche'], 'Juges 6:37'],
  // Sabbat & fêtes
  ['fetes', 'exode', 2, 'Quelle fête rappelait la sortie d’Égypte ?', ['La Pâque', 'Pourim', 'La fête des Trompettes', 'La fête des Lumières'], 'Exode 12:11-14'],
  ['fetes', 'prophetes', 3, 'Quelle fête rappelle qu’Esther a sauvé son peuple ?', ['Pourim', 'La Pâque', 'La Pentecôte', 'Les Tabernacles'], 'Esther 9:26'],
  ['fetes', 'exode', 3, 'Pendant la fête des Tabernacles, où le peuple habitait-il ?', ['Sous des tentes (cabanes)', 'Dans le temple', 'Dans des grottes', 'Sur les toits'], 'Lévitique 23:42'],
  ['fetes', 'paraboles', 2, 'Selon Jésus, pour qui le sabbat a-t-il été fait ?', ['Pour l’homme', 'Pour les prêtres', 'Pour les anges', 'Pour les animaux'], 'Marc 2:27'],
  ['fetes', 'evangiles', 1, 'Où Jésus allait-il le jour du sabbat, selon sa coutume ?', ['À la synagogue', 'À la pêche', 'Au marché', 'À son atelier'], 'Luc 4:16'],
  ['fetes', 'exode', 3, 'Quel est le commandement qui demande de se souvenir du jour du repos ?', ['Le quatrième', 'Le premier', 'Le septième', 'Le dixième'], 'Exode 20:8-11'],
  ['fetes', 'exode', 2, 'Que les Israélites recueillaient-ils en double la veille du sabbat ?', ['La manne', 'Les cailles', 'Le pain d’orge', 'Les figues'], 'Exode 16:22-26'],
  // Prière & louange
  ['priere', 'prophetes', 1, 'Qui a prié dans le ventre du poisson ?', ['Jonas', 'Daniel', 'Élie', 'Paul'], 'Jonas 2:2'],
  ['priere', 'evangiles', 2, 'Que les disciples ont-ils demandé à Jésus en Luc 11 ?', ['« Seigneur, enseigne-nous à prier »', '« Montre-nous le Père »', '« Augmente-nous la foi »', '« Où demeures-tu ? »'], 'Luc 11:1'],
  ['priere', 'rois', 2, 'Qui a dansé de toute sa force devant l’Éternel ?', ['David', 'Salomon', 'Saül', 'Samuel'], '2 Samuel 6:14'],
  ['priere', 'epitres', 1, 'Selon 1 Thessaloniciens 5, comment faut-il prier ?', ['Sans cesse', 'Une fois par semaine', 'Seulement le matin', 'Seulement à l’église'], '1 Thessaloniciens 5:17'],
  ['priere', 'femmes', 3, 'Par quels mots commence le cantique de Marie ?', ['« Mon âme exalte le Seigneur »', '« L’Éternel est mon berger »', '« Notre Père »', '« Saint, saint, saint »'], 'Luc 1:46'],
  ['priere', 'rois', 1, 'Qui a demandé à Dieu la sagesse plutôt que la richesse ?', ['Salomon', 'David', 'Ézéchias', 'Josias'], '1 Rois 3:9-11'],
  // Familles & enfants
  ['famille', 'genese', 1, 'Comment s’appelaient les deux premiers fils d’Adam et Ève ?', ['Caïn et Abel', 'Jacob et Ésaü', 'Isaac et Ismaël', 'Moïse et Aaron'], 'Genèse 4:1-2'],
  ['famille', 'genese', 1, 'Qui était le frère jumeau de Jacob ?', ['Ésaü', 'Joseph', 'Benjamin', 'Laban'], 'Genèse 25:24-26'],
  ['famille', 'genese', 2, 'Comment s’appelait la femme d’Isaac ?', ['Rebecca', 'Rachel', 'Léa', 'Sara'], 'Genèse 24:67'],
  ['famille', 'genese', 2, 'Qui était le plus jeune fils de Jacob ?', ['Benjamin', 'Joseph', 'Ruben', 'Juda'], 'Genèse 35:18'],
  ['famille', 'epitres', 3, 'Comment s’appelait la grand-mère de Timothée, connue pour sa foi ?', ['Loïs', 'Eunice', 'Lydie', 'Priscille'], '2 Timothée 1:5'],
  ['famille', 'evangiles', 2, 'Quel âge avait Jésus quand il est resté au temple avec les docteurs ?', ['12 ans', '7 ans', '30 ans', '3 ans'], 'Luc 2:42-46'],
  ['famille', 'rois', 1, 'Quel petit garçon servait l’Éternel auprès du prêtre Éli ?', ['Samuel', 'David', 'Joseph', 'Josias'], '1 Samuel 2:11'],
  ['famille', 'evangiles', 2, 'Qui était le père de Jean-Baptiste ?', ['Zacharie', 'Joseph', 'Siméon', 'Joachim'], 'Luc 1:13'],
  // Création & nature
  ['creation', 'genese', 2, 'Qu’est-ce que Dieu a créé le quatrième jour ?', ['Le soleil, la lune et les étoiles', 'Les poissons', 'Les plantes', 'L’homme'], 'Genèse 1:14-19'],
  ['creation', 'genese', 1, 'De quoi Dieu a-t-il formé l’homme ?', ['De la poussière de la terre', 'De l’eau', 'D’une étoile', 'D’un arbre'], 'Genèse 2:7'],
  ['creation', 'genese', 1, 'De quel arbre Adam et Ève ne devaient-ils pas manger ?', ['L’arbre de la connaissance du bien et du mal', 'L’olivier', 'Le figuier', 'L’arbre de vie'], 'Genèse 2:17'],
  ['creation', 'sagesse', 2, 'Selon le Psaume 19, que racontent les cieux ?', ['La gloire de Dieu', 'L’avenir', 'Les saisons', 'L’histoire des rois'], 'Psaume 19:2'],
  ['creation', 'genese', 2, 'Quel jour Dieu a-t-il créé les animaux de la terre et l’homme ?', ['Le sixième', 'Le cinquième', 'Le troisième', 'Le septième'], 'Genèse 1:24-31'],
  ['creation', 'paraboles', 2, 'Quelles fleurs sont plus belles que Salomon dans toute sa gloire ?', ['Les lis des champs', 'Les roses', 'Les tulipes', 'Les violettes'], 'Matthieu 6:28-29'],
].forEach((x, i) => QUESTIONS.push({ id: 'qt' + i, th0: x[0], w: x[1], d: x[2], q: x[3], a: x[4], r: x[5] }));

/* ---------- Rangement STRICT des questions par thème ----------
   Une question n'entre dans un thème que si elle en parle vraiment :
   thème donné à l'écriture (th0), monde dédié, ou mot-clé explicite dans la question. */
function tagQuestions() {
  const WOMEN = /^(Marie|Marthe|Ruth|Esther|Sara|Rebecca|Rachel|Léa|Agar|Anne|Élisabeth|Débora|Jaël|Rahab|Myriam|Miriam|Abigaïl|Lydie|Priscille|Tabitha|Rhode|Hulda|Naomi|Ève|Loïs|Eunice|La reine)\b/;
  const WORLD_THEME = { miracles: 'miracles', paraboles: 'paraboles', femmes: 'femmes', evangiles: 'jesus', actes: 'apotres', epitres: 'apotres', prophetes: 'prophetes', sagesse: 'sagesse' };
  // [thème, motif, où chercher : 'q' = question seule, 'qa' = question + bonne réponse]
  const RULES = [
    ['personnages', /^(Qui\b|Quel(le)? (homme|femme|roi|reine|prophète|prophétesse|disciple|apôtre|juge|personnage|ange|aveugle|centenier)\b|Comment s’appel(ait|le)(nt)? (le|la|l’)? ?(homme|femme|roi|reine|prophète|disciple|frère|sœur|père|mère|fils|fille|grand-mère|mari|femme))/i, 'q'],
    ['jesus', /\bJésus\b|\bChrist\b|\bMessie\b/, 'q'],
    ['miracles', /miracle|guéri|ressuscit|multipli|marché sur l’eau|changé l’eau/i, 'q'],
    ['paraboles', /parabole/i, 'q'],
    ['prophetes', /\bprophète|prophétesse/i, 'q'],
    ['rois', /\broi\b|\breine\b|\brois\b|royaume(?! des cieux| de Dieu)|couronné/i, 'q'],
    ['femmes', /quelle femme|prophétesse|la reine|quelle mère|quelle sœur/i, 'q'],
    ['apotres', /apôtre|disciple|\bÉglise\b|Pentecôte/i, 'q'],
    ['lieux', /^(Où\b|Dans quel(le)? (ville|pays|fleuve|jardin|île|mer|désert|montagne|lieu|région)|Sur quel(le)?s? (montagne|île|mont|lac)|De quelle ville|Quelle ville|Vers quelle ville|Près de quoi)|Comment s’appel(ait|le) (la ville|le fleuve|la montagne|le jardin|la piscine)/i, 'q'],
    ['nombres', /combien|quel âge/i, 'q'],
    ['animaux', /animal|animaux|\blions?\b|poisson|colombe|corbeau|ânesse|serpent|brebis|agneau|chameau|fourmi|oiseau|bélier|\bours\b|\bcoq\b|aigle|pourceaux|grenouilles|ânon|bétail|sauterelles|vaches/i, 'qa'],
    ['objets', /quel objet|bâton|fronde|tunique|couronne|veau d’or|toison|cordon|harpe|lampe|chandelier|épée|vêtement|arche de l’alliance|tables de la loi|\barche\b/i, 'qa'],
    ['famille', /\b(frère|frères|sœur|mère|père|fils|fille|mari|grand-mère|jumeau|épous\w*|parents|belle-mère|beau-père|cousin)\b/i, 'q'],
    ['priere', /\bpri(é|è|e)\w*|louange|\bloué|cantique|\bchant\w*|exalte|danse|psaume/i, 'q'],
    ['sagesse', /proverbe|sagesse|\bsage\b|Ecclésiaste/i, 'q'],
    ['fetes', /sabbat|\bfête|Pâque|Pentecôte|jour du repos|Tabernacles|Pourim/i, 'q'],
    ['creation', /\bcréé|\bcréa|création|premier homme|première femme|Éden|déluge|arc-en-ciel|soleil|étoiles|\blune\b/i, 'q'],
    ['anges', /\bange|archange|chérubin|séraphin/i, 'qa'],
    ['reves', /\brêve|songe|vision/i, 'q'],
    ['loi', /commandement|\bloi\b|tables de la loi/i, 'q'],
    ['repas', /\bmang|nourri|\bpains?\b|repas|festin|lentilles|manne|\bmiel\b/i, 'q'],
    ['eau', /\beaux?\b|\bmer\b|fleuve|Jourdain|\bpuits\b|piscine|pluie|déluge|tempête|\blac\b|baptis(é|er|ait|ème)/i, 'qa'],
  ];
  QUESTIONS.forEach(q => {
    const t = new Set(q.th0 ? [q.th0] : []);
    if (WORLD_THEME[q.w]) t.add(WORLD_THEME[q.w]);
    RULES.forEach(([id, re, where]) => { if (re.test(where === 'qa' ? q.q + ' ' + q.a[0] : q.q)) t.add(id); });
    if (WOMEN.test(q.a[0])) t.add('femmes');
    q.th = [...t];
  });
}
const questionsOfTheme = id => QUESTIONS.filter(q => q.th.includes(id));

/* Catégorie de questions d'une salle : une partie de la Bible (CATS) ou un thème (« th:… ») */
const catName = cat => cat && cat.startsWith('th:') ? (qthemeOf(cat.slice(3)) || {}).icon + ' ' + (qthemeOf(cat.slice(3)) || {}).name : (CATS[cat] || CATS.all).name;
const inCat = (q, cat) => cat && cat.startsWith('th:') ? q.th.includes(cat.slice(3)) : (CATS[cat] || CATS.all).worlds.includes(q.w);
