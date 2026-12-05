# 📖 BibleTalk Arena

Quiz au buzzer, débats, dilemmes, tribunal biblique, conseil des sages et versets mystère pour les groupes de jeunes.
**La foi se réfléchit, se partage et se défend.**

- **Multijoueur** sur un écran projeté, **par équipes** ou **en individuel**.
- Les jeunes rejoignent la salle **avec leur téléphone (QR code)** : buzzer, votes, placement **au hasard** dans une équipe (ou au choix).
- Un **co-animateur** peut piloter la partie depuis son téléphone (QR code + code secret).
- **Aventure solo**, badges, classements.
- **Bibliothèque** : 10 références par sujet, 10 fiches thématiques, lecteur biblique multi-versions (français, anglais, etc.).
- **Fonctionne hors connexion** une fois ouverte une première fois.

## Publier sur Netlify (le plus simple)

1. Aller sur <https://app.netlify.com/drop>.
2. Glisser-déposer **le dossier entier** `BibleTalk Arena`.
3. Netlify donne une adresse en `https://….netlify.app` : c'est elle qu'il faut ouvrir sur l'écran de l'animateur.

Le fichier `netlify.toml` est déjà prêt (aucun build).

## Publier sur GitHub Pages

Version en ligne : **https://bibletalk-arena.github.io/** (dépôt `BibleTalk-Arena/bibletalk-arena.github.io`).

Pour une nouvelle installation :

1. Créer un dépôt (par exemple `bibletalk-arena`) et y envoyer le contenu du dossier.
2. Dans le dépôt : **Settings → Pages → Build and deployment → Deploy from a branch**, branche `main`, dossier `/ (root)`.
3. L'application sera en ligne sur `https://<compte>.github.io/bibletalk-arena/`.

Le fichier `.nojekyll` évite tout traitement par Jekyll.

## Hors connexion

- À la première ouverture (en https), l'application, ses bibliothèques et ses icônes sont mises en cache : elle s'ouvre ensuite **sans Internet**, et peut s'installer (« Ajouter à l'écran d'accueil »).
- Les passages bibliques cités dans l'application sont téléchargés en arrière-plan pour la version par défaut. On peut aussi le faire à la main dans **⚙️ Réglages → Lecture hors ligne**, pour n'importe quelle version.
- Sans Internet, tout le jeu reste utilisable avec les **buzzers au clavier** (touches 1 à 9). Seule la connexion des **téléphones par QR code** demande Internet, sur l'écran de l'animateur comme sur les téléphones.

## Conseil avant un camp

Ouvrir l'application une fois en ligne sur l'ordinateur de l'animateur, attendre la fin du téléchargement des passages (⚙️ Réglages), puis tester en coupant le Wi-Fi.

## Technique

Site statique (HTML, CSS, JavaScript, sans build) :

- connexion des téléphones : PeerJS (WebRTC) ;
- textes bibliques : API getBible ;
- versions sous droits : liens vers BibleGateway.
