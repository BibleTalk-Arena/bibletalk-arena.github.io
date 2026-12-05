/* =========================================================
   BibleTalk Arena — contenus (retours après utilisation en groupe)
   - sujets sensibles réservés aux 16 ans et plus
   - contextes des cas : école, travail, réseaux sociaux, famille, amis, Église
   - nouveaux sujets, nouveaux thèmes de questions, nouvelles fiches de la Bibliothèque
   - rangement strict des questions par thème, livres et périodes
   ========================================================= */

/* ---------- Sujets sensibles : jamais avant 16 ans (ni en « tous âges ») ---------- */
// rang 3 = 16-18 ans (voir AGE_RANK)
['d11', 'd18', 'd22', 'dl8', 't1', 't4', 't7'].forEach(id => {
  [DEBATS, DILEMMES, TRIBUNAL, CONSEIL].forEach(l => l.forEach(it => { if (it.id === id) it.ages = [3, Math.max(5, (it.ages || [0, 6])[1])]; }));
});
// Questions sensibles (violence, adultère…) : écartées pour les moins de 16 ans et en « tous âges »
const SENSITIVE_Q = /Bath-Schéba|Sisera|Delila|Dalila|adultère|prostitu|décapit|Hérodias|concubine/i;
const isSensitiveQ = q => SENSITIVE_Q.test(q.q) || SENSITIVE_Q.test(q.a[0]);
const ageAllowsSensitive = age => !!age && age !== 'mix' && AGE_RANK[age] >= 3;

/* ---------- Contextes des cas (débats, dilemmes, conseil des sages) ---------- */
const CONTEXTS = [
  { id: 'ecole',   icon: '🎒', name: 'École & études' },
  { id: 'travail', icon: '💼', name: 'Travail' },
  { id: 'reseaux', icon: '📱', name: 'Réseaux sociaux & écrans' },
  { id: 'famille', icon: '🏡', name: 'Famille' },
  { id: 'amis',    icon: '🤝', name: 'Amis & relations' },
  { id: 'eglise',  icon: '⛪', name: 'Église' },
];
const CTX_TAGS = {
  d6: ['reseaux'], d7: ['reseaux'], d8: ['reseaux'], d16: ['reseaux'], d15: ['reseaux'], d13: ['eglise'], d14: ['eglise'], d21: ['travail'], d12: ['travail'],
  d20: ['amis'], d11: ['amis'], d1: ['amis', 'famille'], d3: ['amis', 'ecole'], d19: ['amis'],
  dk1: ['ecole'], dk2: ['ecole'], dk5: ['reseaux'], dk6: ['famille'], da1: ['famille'], da2: ['famille'], da3: ['travail'], da5: ['eglise'], da6: ['famille'],
  dl2: ['travail'], dl3: ['amis', 'famille'], dl4: ['ecole'], dl5: ['reseaux', 'ecole'], dl6: ['amis'], dl7: ['travail'], dl8: ['amis'],
  dlk1: ['ecole'], dlk2: ['famille'], dlk3: ['ecole'], dlk4: ['famille'],
  c1: ['ecole'], c2: ['reseaux'], c3: ['amis'], c4: ['eglise', 'travail'], c5: ['amis', 'famille'], c6: ['ecole', 'travail'], c7: ['amis', 'ecole'], c8: ['eglise'],
};
[DEBATS, DILEMMES, CONSEIL].forEach(l => l.forEach(it => { if (CTX_TAGS[it.id]) it.ctx = CTX_TAGS[it.id]; }));
const ctxLabel = it => (Array.isArray(it.ctx) ? it.ctx : []).map(c => { const x = CONTEXTS.find(k => k.id === c); return x ? x.icon + ' ' + x.name : ''; }).join(' · ');

/* ---------- Nouveaux sujets : école, travail, réseaux sociaux ---------- */
DEBATE_THEMES.push('École', 'Travail');
DEBATS.push(
  { id: 'dn1', ages: [2, 4], ctx: ['ecole'], theme: 'École', q: 'Faut-il dire au professeur qu’un camarade triche ?', refs: [['Lévitique 5:1', 'Celui qui sait et se tait porte une faute'], ['Matthieu 18:15', 'Parler d’abord à la personne seul à seul'], ['Proverbes 12:22', 'L’Éternel aime ceux qui agissent avec vérité'], ['Éphésiens 4:15', 'Dire la vérité avec amour']], qs: ['Dénoncer ou protéger ?', 'Et si c’est ton meilleur ami ?', 'Y a-t-il une autre solution ?'] },
  { id: 'dn2', ages: [1, 3], ctx: ['ecole'], theme: 'École', q: 'Les bonnes notes sont-elles ce qui compte le plus à l’école ?', refs: [['Colossiens 3:23', 'Faire tout de bon cœur'], ['Proverbes 4:7', 'Acquiers la sagesse'], ['Daniel 1:17-20', 'Dieu donne l’intelligence à Daniel et ses amis'], ['1 Corinthiens 13:2', 'Sans l’amour, je ne suis rien']], qs: ['Qu’est-ce qu’on apprend d’autre à l’école ?', 'Comment réagir à une mauvaise note ?'] },
  { id: 'dn3', ages: [4, 6], ctx: ['travail'], theme: 'Travail', q: 'Peut-on être chrétien et ambitieux au travail ?', refs: [['Proverbes 22:29', 'L’homme habile se tient auprès des rois'], ['Genèse 39:2-4', 'Joseph réussit chez Potiphar'], ['Marc 10:43-44', 'Celui qui veut être grand sera serviteur'], ['Colossiens 3:23', 'Travailler comme pour le Seigneur']], qs: ['Où est la limite entre ambition et orgueil ?', 'Peut-on viser une promotion pour mieux servir ?'] },
  { id: 'dn4', ages: [3, 6], ctx: ['travail', 'ecole'], theme: 'Travail', q: 'Faut-il parler de sa foi au travail ou à l’école ?', refs: [['Matthieu 5:16', 'Que votre lumière luise devant les hommes'], ['1 Pierre 3:15', 'Toujours prêts à rendre compte de l’espérance'], ['Daniel 6:4-5', 'On ne trouve rien à reprocher à Daniel… sauf sa foi'], ['Colossiens 4:5-6', 'Une parole toujours aimable']], qs: ['Parler ou vivre sa foi ?', 'Comment respecter ceux qui ne croient pas ?'] },
  { id: 'dn5', ages: [1, 4], ctx: ['reseaux', 'famille'], theme: 'Réseaux sociaux', q: 'Faut-il attendre 15 ans pour avoir des réseaux sociaux ?', refs: [['1 Corinthiens 6:12', 'Tout est permis, mais tout n’est pas utile'], ['Proverbes 4:23', 'Garde ton cœur plus que toute autre chose'], ['Éphésiens 6:1', 'Enfants, obéissez à vos parents'], ['Ecclésiaste 3:1', 'Un temps pour chaque chose']], qs: ['Qu’est-ce qui est bien sur les réseaux ?', 'Quels dangers ?', 'Quelles règles se donner ?'] },
  { id: 'dn6', ages: [2, 4], ctx: ['reseaux'], theme: 'Réseaux sociaux', q: 'Le nombre de likes dit-il ce qu’on vaut ?', refs: [['1 Samuel 16:7', 'L’Éternel regarde au cœur'], ['Ésaïe 43:4', 'Tu as du prix à mes yeux'], ['Galates 1:10', 'Plaire à Dieu plutôt qu’aux hommes'], ['Psaume 139:14', 'Je suis une créature si merveilleuse']], qs: ['Pourquoi a-t-on envie d’être aimé en ligne ?', 'Où trouver sa vraie valeur ?'] },
  { id: 'dn7', ages: [3, 6], ctx: ['travail'], theme: 'Travail', q: 'Un chrétien doit-il accepter n’importe quel travail pour gagner sa vie ?', refs: [['2 Thessaloniciens 3:10', 'Si quelqu’un ne veut pas travailler…'], ['Proverbes 11:1', 'La balance fausse est en horreur à l’Éternel'], ['Éphésiens 4:28', 'Travailler honnêtement de ses mains'], ['Matthieu 6:24', 'Nul ne peut servir deux maîtres']], qs: ['Quels métiers poseraient problème ?', 'Et si on n’a pas le choix ?'] },
  { id: 'dn8', ages: [2, 5], ctx: ['reseaux', 'amis'], theme: 'Réseaux sociaux', q: 'Peut-on être vraiment ami avec quelqu’un qu’on ne connaît qu’en ligne ?', refs: [['Proverbes 18:24', 'Un ami plus attaché qu’un frère'], ['Proverbes 22:3', 'L’homme prudent voit le mal et se cache'], ['1 Jean 4:1', 'Éprouvez les esprits'], ['Jean 15:13', 'Donner sa vie pour ses amis']], qs: ['Quelles précautions ?', 'Qu’est-ce qu’un vrai ami ?'] },
);
DILEMMES.push(
  { id: 'dlc1', ages: [1, 3], ctx: ['ecole'], title: 'Le devoir partagé', s: 'Un camarade te demande de lui envoyer ton devoir maison pour le recopier.', o: ['Je l’aide à comprendre, mais je ne donne pas ma copie', 'Je lui envoie, c’est un ami', 'Je refuse sans rien expliquer'], refs: [['Proverbes 12:22', 'L’Éternel aime ceux qui agissent avec fidélité'], ['Galates 6:2', 'Portez les fardeaux les uns des autres'], ['Colossiens 3:23', 'Faites tout de bon cœur']], piste: 'Aider vraiment, c’est donner à l’autre les moyens de réussir, pas faire à sa place.' },
  { id: 'dlc2', ages: [2, 4], ctx: ['ecole'], title: 'Le professeur injuste', s: 'Un professeur te met une note que tu trouves injuste et se moque de toi devant la classe.', o: ['Je vais lui parler calmement après le cours', 'Je le critique sur les réseaux', 'Je ne dis rien et je laisse tomber sa matière'], refs: [['Matthieu 18:15', 'Va et parle-lui seul à seul'], ['Proverbes 15:1', 'Une réponse douce calme la fureur'], ['Romains 12:17-19', 'Ne rendez à personne le mal pour le mal']], piste: 'On peut défendre ses droits sans perdre son calme. Si le problème continue, en parler à un adulte de confiance ou au CPE.' },
  { id: 'dlc3', ages: [2, 4], ctx: ['ecole'], title: 'L’exposé de groupe', s: 'Dans ton groupe d’exposé, un élève ne fait rien mais aura la même note que vous.', o: ['On en parle ensemble et on lui confie une tâche précise', 'Je préviens le professeur sans en parler au groupe', 'Je fais tout à sa place pour avoir une bonne note'], refs: [['2 Thessaloniciens 3:10', 'Chacun doit prendre sa part'], ['Ecclésiaste 4:9-10', 'Deux valent mieux qu’un'], ['Matthieu 18:15', 'Parler d’abord à la personne']], piste: 'Avant de juger, demander : est-ce de la paresse, de la timidité ou une difficulté qu’il n’ose pas dire ?' },
  { id: 'dlw1', ages: [4, 6], ctx: ['travail'], title: 'Les heures en trop', s: 'Ton responsable te demande de noter des heures que tu n’as pas faites pour « arranger » le planning.', o: ['Je refuse poliment et j’explique pourquoi', 'J’accepte, c’est lui le chef', 'Je demande conseil à quelqu’un de confiance avant de répondre'], refs: [['Proverbes 11:1', 'La balance fausse est en horreur à l’Éternel'], ['Colossiens 3:22-23', 'Travaillez comme pour le Seigneur'], ['Actes 5:29', 'Obéir à Dieu plutôt qu’aux hommes']], piste: 'L’intégrité au travail coûte parfois, mais elle construit la confiance. Proposer une autre solution aide à dire non sans conflit.' },
  { id: 'dlw2', ages: [4, 6], ctx: ['travail'], title: 'Le collègue moqué', s: 'À la pause, tes collègues se moquent d’un collègue absent et attendent que tu rigoles avec eux.', o: ['Je change de sujet ou je prends sa défense', 'Je rigole pour ne pas être mis à l’écart', 'Je m’en vais sans rien dire'], refs: [['Proverbes 31:8', 'Ouvre ta bouche pour celui qui ne peut parler'], ['Éphésiens 4:29', 'Qu’aucune parole mauvaise ne sorte de votre bouche'], ['Jacques 4:11', 'Ne parlez point mal les uns des autres']], piste: 'Une simple phrase (« il n’est pas là pour se défendre ») suffit souvent à changer l’ambiance.' },
  { id: 'dlw3', ages: [4, 6], ctx: ['travail'], title: 'Le poste rêvé', s: 'On te propose le poste que tu attendais depuis longtemps, mais il faut travailler un samedi sur deux.', o: ['Je propose un autre jour avant de signer', 'Je refuse le poste', 'J’accepte, je verrai plus tard'], refs: [['Exode 20:8-10', 'Souviens-toi du jour du repos'], ['Daniel 1:8-12', 'Daniel propose une solution au lieu de se braquer'], ['Matthieu 6:33', 'Cherchez premièrement le royaume']], piste: 'Beaucoup d’employeurs acceptent un arrangement quand on le demande avant de signer, avec respect et des solutions concrètes.' },
  { id: 'dlr1', ages: [2, 4], ctx: ['reseaux'], title: 'La photo parfaite', s: 'Tu passes des heures à retoucher tes photos pour avoir plus de likes, et tu te sens mal quand il y en a peu.', o: ['Je fais une pause des réseaux', 'Je continue, tout le monde fait pareil', 'J’en parle à quelqu’un de confiance'], refs: [['1 Samuel 16:7', 'L’Éternel regarde au cœur'], ['Galates 1:10', 'Plaire aux hommes ou à Dieu ?'], ['Psaume 139:14', 'Je suis une créature si merveilleuse']], piste: 'Ta valeur ne dépend pas d’un compteur. Les options se combinent : une pause et une discussion font souvent du bien.' },
  { id: 'dlr2', ages: [2, 6], ctx: ['reseaux'], title: 'La vidéo choquante', s: 'Une vidéo choquante circule ; tes amis la partagent, mais tu doutes qu’elle soit vraie.', o: ['Je vérifie avant de partager', 'Je la partage, on verra bien', 'Je la partage en écrivant « à vérifier »'], refs: [['Proverbes 14:15', 'L’homme simple croit tout ce qu’on dit'], ['Exode 23:1', 'Tu ne répandras point de faux bruit'], ['Philippiens 4:8', 'Tout ce qui est vrai… soit l’objet de vos pensées']], piste: 'Partager une fausse information, même « pour voir », c’est la répandre. Dans le doute, on ne partage pas.' },
  { id: 'dlr3', ages: [3, 5], ctx: ['reseaux'], title: 'Le message privé', s: 'Une personne que tu ne connais pas te complimente en message privé et te demande des photos.', o: ['Je bloque, je ne réponds pas et j’en parle à un adulte de confiance', 'Je réponds, c’est flatteur', 'J’envoie une photo sans mon visage'], refs: [['Proverbes 22:3', 'L’homme prudent voit le mal et se cache'], ['Matthieu 10:16', 'Prudents comme les serpents'], ['1 Corinthiens 6:19-20', 'Votre corps est le temple du Saint-Esprit']], piste: 'Ce n’est jamais de ta faute si quelqu’un te met mal à l’aise en ligne. Bloquer et en parler est la bonne réaction. En France : 3018 (harcèlement en ligne).' },
  { id: 'dlf1', ages: [1, 6], ctx: ['famille', 'reseaux'], title: 'Les téléphones à table', s: 'Pendant le repas de famille, tout le monde est sur son téléphone, toi aussi.', o: ['Je propose qu’on pose tous les téléphones', 'Je continue, ce n’est pas grave', 'Je quitte la table'], refs: [['Ecclésiaste 3:1', 'Un temps pour chaque chose'], ['Psaume 133:1', 'Qu’il est doux pour des frères de demeurer ensemble'], ['Éphésiens 5:15-16', 'Rachetez le temps']], piste: 'Montrer l’exemple marche mieux que faire la morale : poser son téléphone en premier.' },
);
CONSEIL.push(
  { id: 'cw1', ages: [4, 6], ctx: ['travail'], s: 'Ton responsable te met la pression pour finir un projet en travaillant tout le week-end.', refs: [['Exode 18:17-18', 'Jéthro : tu t’épuiseras'], ['Marc 6:31', 'Venez à l’écart et reposez-vous un peu']] },
  { id: 'cs1', ages: [1, 3], ctx: ['ecole', 'famille'], s: 'Tu as raté un contrôle important et tu as peur de le dire à tes parents.', refs: [['Proverbes 28:13', 'Celui qui avoue trouve miséricorde'], ['Ésaïe 41:10', 'Ne crains rien, car je suis avec toi']] },
  { id: 'cr1', ages: [2, 5], ctx: ['reseaux', 'amis'], s: 'Un ami publie des messages tristes et semble aller mal.', refs: [['Galates 6:2', 'Portez les fardeaux les uns des autres'], ['Proverbes 17:17', 'L’ami aime en tout temps']] },
  { id: 'cs2', ages: [2, 4], ctx: ['ecole'], s: 'On te propose d’être délégué de classe, mais tu as peur de ne pas être à la hauteur.', refs: [['Jérémie 1:6-8', 'Ne dis pas : je suis un enfant'], ['1 Timothée 4:12', 'Que personne ne méprise ta jeunesse']] },
  { id: 'cw2', ages: [4, 6], ctx: ['travail'], s: 'Un collègue s’attribue le mérite de ton travail devant le patron.', refs: [['Proverbes 27:2', 'Qu’un autre te loue, et non ta bouche'], ['Matthieu 18:15', 'Va et parle-lui seul à seul']] },
  { id: 'cr2', ages: [2, 4], ctx: ['reseaux'], s: 'Tes amis créent un compte anonyme pour se moquer d’élèves de ton collège.', refs: [['Proverbes 1:10', 'Si des pécheurs veulent te séduire, ne te laisse pas gagner'], ['Matthieu 7:12', 'Faites aux autres ce que vous voudriez qu’on vous fasse']] },
);
// Contexte d'un cas : retenu si aucun contexte n'est choisi, ou s'il en partage un
const fitsCtx = (it, ctx) => !ctx || !ctx.length || (Array.isArray(it.ctx) && it.ctx.some(c => ctx.includes(c)));

/* ---------- Nouvelles fiches de la Bibliothèque (10 textes chacune) ---------- */
THEMES.push(
  { id: 'th11', icon: '🎒', name: 'École & études', refs: [['Daniel 1:17', 'Dieu donne connaissance et intelligence'], ['Proverbes 1:7', 'La crainte de l’Éternel est le commencement de la science'], ['Colossiens 3:23', 'Faites tout de bon cœur'], ['Jacques 1:5', 'Demandez la sagesse à Dieu'], ['Proverbes 4:7', 'Acquiers la sagesse'], ['Ecclésiaste 9:10', 'Tout ce que ta main trouve à faire, fais-le'], ['Philippiens 4:6-7', 'Ne vous inquiétez de rien'], ['2 Timothée 2:15', 'Un ouvrier qui n’a pas à rougir'], ['Proverbes 16:3', 'Recommande tes œuvres à l’Éternel'], ['1 Timothée 4:12', 'Que personne ne méprise ta jeunesse']] },
  { id: 'th12', icon: '💼', name: 'Travail', refs: [['Genèse 2:15', 'Dieu place l’homme dans le jardin pour le cultiver'], ['Colossiens 3:23-24', 'Travaillez comme pour le Seigneur'], ['Proverbes 22:29', 'L’homme habile dans son ouvrage'], ['Genèse 39:2-4', 'Joseph réussit chez Potiphar'], ['Proverbes 6:6-8', 'Va vers la fourmi, paresseux'], ['Exode 20:9-10', 'Six jours de travail, un jour de repos'], ['Éphésiens 4:28', 'Travailler honnêtement'], ['Proverbes 11:1', 'La balance fausse est en horreur à l’Éternel'], ['Néhémie 4:6', 'Le peuple prit à cœur ce travail'], ['Matthieu 25:21', 'Bon et fidèle serviteur']] },
  { id: 'th13', icon: '📱', name: 'Réseaux sociaux & écrans', refs: [['Philippiens 4:8', 'Ce qui est vrai, honorable, juste…'], ['Éphésiens 4:29', 'Seulement des paroles qui édifient'], ['Proverbes 4:23', 'Garde ton cœur'], ['Psaume 101:3', 'Je ne mettrai rien de mauvais devant mes yeux'], ['1 Corinthiens 6:12', 'Je ne me laisserai asservir par rien'], ['Galates 1:10', 'Plaire à Dieu ou aux hommes ?'], ['Proverbes 18:21', 'La mort et la vie sont au pouvoir de la langue'], ['Jacques 1:19', 'Prompt à écouter, lent à parler'], ['Éphésiens 5:15-16', 'Rachetez le temps'], ['Matthieu 5:16', 'Que votre lumière luise']] },
  { id: 'th14', icon: '🔥', name: 'Colère & maîtrise de soi', refs: [['Éphésiens 4:26', 'Ne péchez point dans votre colère'], ['Proverbes 15:1', 'Une réponse douce calme la fureur'], ['Jacques 1:19-20', 'Lent à la colère'], ['Proverbes 16:32', 'Celui qui est maître de lui-même'], ['Galates 5:22-23', 'Le fruit de l’Esprit : la maîtrise de soi'], ['Proverbes 29:11', 'L’insensé met en dehors toute sa passion'], ['Romains 12:19', 'Ne vous vengez point'], ['Colossiens 3:8', 'Renoncez à la colère'], ['Psaume 4:5', 'Tremblez, et ne péchez point'], ['Proverbes 14:29', 'Celui qui est lent à la colère a une grande intelligence']] },
  { id: 'th15', icon: '👨‍👩‍👧', name: 'Famille & parents', refs: [['Exode 20:12', 'Honore ton père et ta mère'], ['Éphésiens 6:1-4', 'Enfants et parents'], ['Proverbes 22:6', 'Instruis l’enfant'], ['Deutéronome 6:6-7', 'Tu les inculqueras à tes enfants'], ['Josué 24:15', 'Moi et ma maison, nous servirons l’Éternel'], ['Psaume 127:3', 'Les enfants sont un héritage de l’Éternel'], ['Luc 15:20', 'Le père court vers son fils'], ['Ruth 1:16', 'Ton peuple sera mon peuple'], ['Colossiens 3:13', 'Supportez-vous les uns les autres'], ['Proverbes 17:6', 'Les enfants des enfants sont la couronne des vieillards']] },
  { id: 'th16', icon: '😟', name: 'Tristesse & consolation', refs: [['Psaume 34:19', 'L’Éternel est près de ceux qui ont le cœur brisé'], ['Matthieu 11:28', 'Venez à moi, vous tous qui êtes fatigués'], ['Jean 11:35', 'Jésus pleura'], ['Psaume 42:6', 'Pourquoi t’abats-tu, mon âme ?'], ['2 Corinthiens 1:3-4', 'Le Dieu de toute consolation'], ['Apocalypse 21:4', 'Il essuiera toute larme'], ['Ésaïe 41:10', 'Ne crains rien'], ['1 Pierre 5:7', 'Déchargez-vous sur lui de tous vos soucis'], ['Psaume 23:4', 'Quand je marche dans la vallée de l’ombre'], ['Romains 8:28', 'Toutes choses concourent au bien']] },
);

/* ---------- Nouveaux thèmes de questions ---------- */
QTHEMES.push(
  { id: 'anges', icon: '👼', name: 'Anges', boss: 'L’Ange déchu', bossIcon: '🌑' },
  { id: 'reves', icon: '💭', name: 'Rêves & visions', boss: 'Le Brouillard', bossIcon: '🌫️' },
  { id: 'loi',   icon: '📜', name: 'Commandements & loi', boss: 'Le Désordre', bossIcon: '🌀' },
  { id: 'repas', icon: '🍞', name: 'Nourriture & repas', boss: 'La Famine', bossIcon: '🏜️' },
  { id: 'eau',   icon: '🌊', name: 'Eaux, mers & fleuves', boss: 'Le Léviathan', bossIcon: '🐉' },
);
// Descriptions courtes : ce que contient chaque thème
const QTHEME_DESC = {
  personnages: 'Questions « Qui… ? » : retrouver le bon personnage', jesus: 'Naissance, vie, enseignement, mort et résurrection de Jésus', miracles: 'Les miracles des deux Testaments',
  paraboles: 'Les histoires racontées par Jésus', prophetes: 'Les prophètes et leurs messages', rois: 'Rois, reines et royaumes', femmes: 'Les femmes de la Bible',
  apotres: 'Les apôtres, Paul et l’Église des débuts', lieux: 'Villes, montagnes, fleuves et pays', nombres: 'Combien ? Quel âge ? Les chiffres de la Bible',
  animaux: 'Les animaux des récits bibliques', objets: 'Objets et symboles : bâton, tunique, arche…', famille: 'Frères, sœurs, parents et enfants',
  priere: 'Prières, chants et louange', sagesse: 'Psaumes, Proverbes, Job, Ecclésiaste', fetes: 'Le sabbat et les fêtes bibliques', creation: 'La création et la nature',
  anges: 'Les anges et leurs messages', reves: 'Les rêves et les visions', loi: 'Les dix commandements et la loi', repas: 'Repas, pains, manne et festins', eau: 'Mers, fleuves, puits et tempêtes',
};
[
  // Anges
  ['anges', 'evangiles', 1, 'Quel ange a annoncé à Marie qu’elle serait la mère de Jésus ?', ['Gabriel', 'Michel', 'Raphaël', 'Uriel'], 'Luc 1:26-31'],
  ['anges', 'genese', 2, 'Qu’est-ce qui gardait le chemin de l’arbre de vie après la chute ?', ['Des chérubins avec une épée flamboyante', 'Un lion', 'Un mur de pierre', 'Un fleuve'], 'Genèse 3:24'],
  ['anges', 'actes', 2, 'Qui a été libéré de prison par un ange pendant la nuit ?', ['Pierre', 'Paul', 'Jean', 'Silas'], 'Actes 12:6-7'],
  ['anges', 'evangiles', 2, 'Qu’ont chanté les anges aux bergers ?', ['« Gloire à Dieu dans les lieux très hauts »', '« Alléluia, amen »', '« Hosanna au Fils de David »', '« Saint, saint, saint »'], 'Luc 2:13-14'],
  ['anges', 'epitres', 3, 'Quel ange est appelé « archange » dans l’épître de Jude ?', ['Michel', 'Gabriel', 'Raphaël', 'Uriel'], 'Jude 1:9'],
  ['anges', 'prophetes', 3, 'Quels êtres à six ailes Ésaïe a-t-il vus autour du trône de Dieu ?', ['Des séraphins', 'Des chérubins', 'Des aigles', 'Des lions'], 'Ésaïe 6:1-2'],
  ['anges', 'genese', 2, 'Qui a vu en rêve des anges monter et descendre sur une échelle ?', ['Jacob', 'Joseph', 'Daniel', 'Salomon'], 'Genèse 28:12'],
  ['anges', 'evangiles', 2, 'Qui a dit aux femmes, au tombeau vide : « Il n’est point ici, il est ressuscité » ?', ['Un ange', 'Pierre', 'Jean', 'Le jardinier'], 'Matthieu 28:5-6'],
  // Rêves & visions
  ['reves', 'genese', 2, 'Qu’a vu Pharaon dans son rêve, sortant du Nil ?', ['Sept vaches grasses puis sept vaches maigres', 'Sept serpents', 'Sept poissons', 'Sept chars'], 'Genèse 41:1-4'],
  ['reves', 'prophetes', 2, 'Qui a expliqué au roi Nebucadnetsar son rêve de la grande statue ?', ['Daniel', 'Joseph', 'Esdras', 'Jérémie'], 'Daniel 2:31-36'],
  ['reves', 'genese', 2, 'Dans un rêve de Joseph, qu’est-ce qui se prosternait devant lui ?', ['Le soleil, la lune et onze étoiles', 'Douze lions', 'Sept épis', 'Des anges'], 'Genèse 37:9'],
  ['reves', 'evangiles', 2, 'Comment Joseph, le mari de Marie, a-t-il été averti de fuir en Égypte ?', ['Par un ange, en songe', 'Par une lettre', 'Par les bergers', 'Par une voix dans le temple'], 'Matthieu 2:13'],
  ['reves', 'actes', 3, 'Qui a vu en vision une grande nappe remplie d’animaux descendre du ciel ?', ['Pierre', 'Paul', 'Jean', 'Philippe'], 'Actes 10:9-12'],
  ['reves', 'actes', 2, 'Sur quelle île Jean a-t-il reçu les visions de l’Apocalypse ?', ['Patmos', 'Chypre', 'Malte', 'Crète'], 'Apocalypse 1:9'],
  ['reves', 'exil', 3, 'Qu’a vu Ézéchiel dans la vallée de sa vision ?', ['Des ossements desséchés', 'Un buisson ardent', 'Une échelle', 'Une tour'], 'Ézéchiel 37:1-2'],
  ['reves', 'actes', 3, 'Qui Paul a-t-il vu en vision à Troas, l’appelant à l’aide ?', ['Un Macédonien', 'Un ange avec une épée', 'Pierre', 'Un centenier romain'], 'Actes 16:9'],
  // Commandements & loi
  ['loi', 'exode', 1, 'Quel est le premier des dix commandements ?', ['Tu n’auras pas d’autres dieux devant ma face', 'Tu ne tueras point', 'Honore ton père et ta mère', 'Tu ne voleras point'], 'Exode 20:3'],
  ['loi', 'epitres', 3, 'Selon Paul, quel commandement est accompagné d’une promesse ?', ['Honore ton père et ta mère', 'Tu ne voleras point', 'Souviens-toi du jour du repos', 'Tu ne mentiras point'], 'Éphésiens 6:2-3'],
  ['loi', 'evangiles', 1, 'Selon Jésus, quel est le plus grand commandement ?', ['Aimer Dieu de tout son cœur', 'Ne pas tuer', 'Respecter le sabbat', 'Donner la dîme'], 'Matthieu 22:36-38'],
  ['loi', 'evangiles', 2, 'Selon Jésus, quel est le second commandement, semblable au premier ?', ['Aimer son prochain comme soi-même', 'Ne pas mentir', 'Prier sans cesse', 'Honorer ses parents'], 'Matthieu 22:39'],
  ['loi', 'exode', 1, 'Sur quoi les dix commandements ont-ils été écrits ?', ['Deux tables de pierre', 'Un rouleau de papyrus', 'Une tablette d’argile', 'Une peau de mouton'], 'Exode 31:18'],
  ['loi', 'exode', 2, 'Qu’a fait Moïse en voyant le peuple danser autour du veau d’or ?', ['Il a brisé les tables de la loi', 'Il a prié en silence', 'Il est remonté sur la montagne', 'Il a offert un sacrifice'], 'Exode 32:19'],
  ['loi', 'epitres', 3, 'Selon Romains 13, l’amour est…', ['L’accomplissement de la loi', 'Plus fort que la mort', 'Patient et plein de bonté', 'La plus grande des vertus'], 'Romains 13:10'],
  ['loi', 'exode', 3, 'Quel commandement interdit de désirer ce qui appartient aux autres ?', ['Le dixième', 'Le premier', 'Le cinquième', 'Le huitième'], 'Exode 20:17'],
  // Nourriture & repas
  ['repas', 'genese', 2, 'Qu’est-ce que Joseph a fait mettre en réserve pendant les sept années d’abondance ?', ['Du blé', 'De l’or', 'Du vin', 'Des armes'], 'Genèse 41:47-49'],
  ['repas', 'evangiles', 1, 'Que mangeait Jean-Baptiste dans le désert ?', ['Des sauterelles et du miel sauvage', 'Du pain et du poisson', 'De la manne', 'Des dattes'], 'Matthieu 3:4'],
  ['repas', 'prophetes', 1, 'Qu’est-ce que Daniel a refusé de manger à Babylone ?', ['Les mets du roi', 'Les légumes', 'Le pain', 'Les fruits'], 'Daniel 1:8'],
  ['repas', 'prophetes', 2, 'Que Daniel et ses amis ont-ils demandé à manger à la place ?', ['Des légumes, et de l’eau à boire', 'Du pain et du vin', 'Des fruits et du lait', 'Du poisson'], 'Daniel 1:12'],
  ['repas', 'evangiles', 3, 'Qu’a préparé Jésus ressuscité pour ses disciples au bord du lac ?', ['Du poisson grillé et du pain', 'Un agneau', 'Des figues', 'Du miel'], 'Jean 21:9-13'],
  ['repas', 'genese', 2, 'Quel fruit Adam et Ève ont-ils mangé, selon la Bible ?', ['Le fruit de l’arbre de la connaissance du bien et du mal', 'Une pomme', 'Une figue', 'Une grenade'], 'Genèse 3:6'],
  ['repas', 'miracles', 2, 'Avec quoi la veuve de Sarepta a-t-elle nourri Élie ?', ['Un peu de farine et d’huile', 'Du poisson', 'Des dattes', 'Du lait et du miel'], '1 Rois 17:12-16'],
  ['repas', 'evangiles', 2, 'Qu’a partagé Jésus avec ses disciples pendant le dernier repas ?', ['Le pain et la coupe', 'Du poisson et du miel', 'Un agneau rôti seulement', 'Des figues et des dattes'], 'Luc 22:19-20'],
  // Eaux, mers & fleuves
  ['eau', 'exode', 2, 'Qu’a fait Moïse pour que l’eau sorte du rocher à Horeb ?', ['Il a frappé le rocher', 'Il a chanté', 'Il a creusé un puits', 'Il a prié trois jours'], 'Exode 17:6'],
  ['eau', 'evangiles', 1, 'Près de quoi Jésus a-t-il parlé avec la femme samaritaine ?', ['Un puits', 'Une rivière', 'La mer', 'Une fontaine du temple'], 'Jean 4:6-7'],
  ['eau', 'miracles', 3, 'Comment s’appelait la piscine où Jésus a guéri un homme malade depuis 38 ans ?', ['Béthesda', 'Siloé', 'Gihon', 'Hébron'], 'Jean 5:2-9'],
  ['eau', 'miracles', 3, 'Où Jésus a-t-il envoyé l’aveugle-né se laver ?', ['À la piscine de Siloé', 'Au Jourdain', 'À la mer de Galilée', 'Au puits de Jacob'], 'Jean 9:7'],
  ['eau', 'exode', 2, 'Quel fleuve s’est arrêté de couler pour laisser passer Israël avec Josué ?', ['Le Jourdain', 'Le Nil', 'L’Euphrate', 'Le Tigre'], 'Josué 3:15-17'],
  ['eau', 'exode', 1, 'En quoi l’eau du Nil a-t-elle été changée lors de la première plaie ?', ['En sang', 'En vin', 'En lait', 'En glace'], 'Exode 7:20'],
  ['eau', 'miracles', 2, 'Sur quel lac Jésus a-t-il calmé la tempête ?', ['Le lac de Galilée (Tibériade)', 'La mer Rouge', 'La mer Morte', 'Le Jourdain'], 'Luc 8:22-25'],
  ['eau', 'actes', 2, 'Qu’a demandé l’eunuque éthiopien en voyant de l’eau sur la route ?', ['À être baptisé', 'À boire', 'À se laver', 'À traverser'], 'Actes 8:36'],
].forEach((x, i) => QUESTIONS.push({ id: 'qn' + i, th0: x[0], w: x[1], d: x[2], q: x[3], a: x[4], r: x[5] }));

tagQuestions();
