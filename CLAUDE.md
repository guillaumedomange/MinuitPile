# Minuit Pile (ex-DisneyQuiz) — notes pour Claude Code

Le jeu s'appelle « Minuit Pile » à l'écran. Le dossier sur l'ordinateur, le sujet MQTT `disneyquiz/…` et les clés `dq-*`
gardent l'ancien nom : les changer casserait les parties en ligne et les scores déjà enregistrés.

Jeu de fans Disney & Pixar (non officiel, non affilié à Disney), en français, à jouer seul ou entre amis.
Site en ligne : https://guillaumedomange.github.io/MinuitPile/ (GitHub Pages, branche `main`, dossier racine).
Dépôt : https://github.com/guillaumedomange/MinuitPile

## À savoir sur l'utilisateur
- Réponds **en français**. L'utilisateur est étudiant ; il connaît un peu le web (cours de dev web, Django)
  mais débute avec Git et GitHub : explique les étapes simplement, sans jargon inutile.
- Il travaille sur Windows (PowerShell), dans VS Code.
- Il teste surtout sur téléphone, avec des amis : pense mobile d'abord (écran ~375 px, doigts, 4G).

## Lancer le jeu en local
Le jeu charge `data/questions.json` avec `fetch()` : il faut un petit serveur, un double-clic sur `index.html` ne suffit pas.
- `lancer.bat` (double-clic) → serveur Python sur http://localhost:8000 et ouverture du navigateur.
- ou `python -m http.server 8000` à la racine du projet.
Le dossier `.venv/` n'est pas utilisé par le jeu (ignoré par Git).

## Mettre en ligne
Il n'y a **aucune étape de build** : les fichiers du dépôt sont servis tels quels.
1. Commit (messages en français, courts et clairs).
2. `git push` → GitHub Pages republie le site en 1 à 2 minutes.
3. Les téléphones passent seuls à la nouvelle version quelques secondes après l'ouverture, si `CACHE` a été incrémenté (voir « Appli installable »).
Demande avant de pousser si l'utilisateur ne l'a pas demandé : le push publie le site pour tout le monde.

## Organisation du code
```
index.html          Une seule page : tous les écrans (sections masquées/affichées)
css/style.css       Tous les styles
js/                 Scripts classiques (PAS des modules ES), chargés dans cet ordre par index.html :
  vendor/confetti.js   canvas-confetti
  vendor/mqtt.min.js   client MQTT (relais de la partie en ligne)
  vendor/qrcode.js     qrcode-generator (QR code du salon)
  config.js        LV (niveaux), CATS (catégories), CATC (couleurs des catégories), KIND, COL (couleurs joueurs), $, esc, shuffle
  effets.js        confettis (boom), paillettes (sparkle), anim()
  audio.js         musique de fond + bruitages, boutons 🎵 / 🔊
  etat.js          LS (localStorage), DATA, S (état global), variété (fresh/markSeen/pickPair)
  avatars.js       dessins des avatars (AVA), avatar + couleur de chaque joueur (S.looks), fenêtre de choix
  quiz-logique.js  Quiz, Tu préfères, Mort subite : tirage (deal, sdPick), chrono, réponses
  affichage.js     draw() + écrans : accueil, joueurs, modes, menu, partie, résultats
  decor.js         décor de l'accueil : étoiles dorées et lanternes volantes autour du titre
  imposteur.js     L'Imposteur (même téléphone)
  devine-tete.js   Devine-tête (équipes, inclinaison du téléphone)
  en-ligne.js      Partie en ligne : salon, QR code, chacun sur son téléphone (Quiz, Mort subite, Imposteur)
  appli.js         bouton « Installer l'appli » + enregistrement du service worker
  navigation.js    bouton ← Retour, fenêtre de confirmation, touche Échap
  evenements.js    écouteurs de clics et clavier
  main.js          démarrage : charge questions.json puis premier affichage (gère ?salle=CODE)
data/questions.json Toutes les questions et listes de mots (format dans README.md)
assets/             audio/ (bonne, mauvaise, musique .mp3), icons/ (logo château + pleine lune : logo.svg est la source, les .png en sont tirés), images/chateau.svg
manifest.webmanifest, sw.js   appli installable (PWA)
lancer.bat          lancement local sous Windows
```
Règles importantes :
- Les fichiers JS **partagent leurs variables globales** (`const`/`let` au niveau racine). L'ordre des
  `<script>` dans `index.html` compte. Un nouveau fichier JS doit être ajouté à `index.html` au bon endroit
  **et** à la liste `FILES` de `sw.js`.
- Pas de framework, pas de bundler : garde du JS « vanilla » lisible.
- Écrans : `S.scr` vaut `splash | hello | modes | menu | play | recap | imp | dt | online | scores`.
  `draw()` choisit l'écran, `show(id)` affiche la bonne section, `go(scr)` change d'écran.
  Pense à gérer le nouvel écran dans `back()` (navigation.js) si tu en ajoutes un.
- Tout texte venant des données ou des joueurs passe par `esc()` avant d'aller dans du HTML.
- Textes d'interface en français, écriture inclusive légère déjà utilisée (« trop lent·e », « Expert(e) »).
- Respecte `prefers-reduced-motion` (déjà géré par `calm` et le CSS) pour toute nouvelle animation.
- Pas d'images, logos, musiques ou personnages dessinés appartenant à Disney (droits d'auteur / marque) :
  uniquement des dessins originaux (comme le château et le logo) et des sons libres de droits.

## Données (data/questions.json)
- `qz` : quiz `{c, l, t, q, a, w}` ; `t` = `qcm | emoji | perso | vf | ordre` (détails dans README.md).
  Garder au moins 40 questions par catégorie et par niveau. Vérifier chaque fait avant d'ajouter une question.
- `tp` : Tu préfères `{c, a, b}`.
- `imp` : paires de l'Imposteur `films` et `persos` (deux éléments proches mais différents).
- `dt` : mots du Devine-tête (`films` = tous les films des paires de l'Imposteur, `persos`).

## Variété
`fresh()` / `markSeen()` (etat.js) mémorisent dans le localStorage (`dq-seen-*`) ce qui a déjà été joué
sur l'appareil : le moins récemment vu passe en premier. Les clés sont un hash du texte (`hid`),
donc modifier le texte d'une question la fait considérer comme nouvelle.

## Devine-tête (inclinaison)
`devicemotion` → angle de l'écran, lissé, calibré au début de chaque passage. Tête vers le bas = trouvé,
vers le haut = passer (seuil 35°, tenu ~160 ms, re-armement en revenant droit, 900 ms minimum entre
deux mots, un mot doit rester affiché 600 ms). Le signe est inversé sur iOS, + option « Inversé ».
Ne fonctionne qu'en HTTPS (le site github.io) ; sur iPhone une autorisation est demandée au premier passage.

## Partie en ligne (en-ligne.js)
- Transport : **MQTT sur WebSocket via des relais publics gratuits** (`BROKERS` : emqx, hivemq, mosquitto
  en secours). Pas de serveur à nous. La 1re lettre du code de salle indique le relais choisi par l'hôte
  (`brokerOf`), pour que les invités aillent au même.
- Sujets : `disneyquiz/v2/<CODE>/h` (invités → hôte), `disneyquiz/v2/<CODE>/p/<pid>` (hôte → un invité).
- L'**hôte est l'autorité** : il garde tout l'état (`ON.H`), calcule la vue de chaque joueur (`viewFor(i)`)
  et la lui envoie (`sendView`). Les invités envoient seulement des actions (`gSend` → `onAct`).
- Robustesse : les invités envoient un `ping` toutes les 2,5 s avec le numéro de la dernière vue reçue ;
  l'hôte renvoie la vue si elle a changé. Reconnexion automatique (appli en arrière-plan, métro…).
- Chrono : l'hôte envoie le temps restant (`ms`) ; chaque téléphone en déduit une heure de fin (`ON.end`, dans `onView`).
  Ne jamais repartir de `v.left` en redessinant : le chrono se relancerait à chaque clic.
- Mort subite : `g.sd` + `g.alive` ; question → `sdEnd` (écran `sdshow`, 5 s) → `sdGo` (question suivante ou résultats).
- Les messages sont publics sur le relais : ne jamais y faire passer de donnée sensible (prénoms + réponses seulement).
- Ne marche pas dans l'aperçu Claude (WebSocket bloqués), seulement sur le vrai site.
- Pour tester sans les relais publics : un broker MQTT local en WebSocket, puis dans la console du navigateur
  `localStorage.setItem("dq-broker", JSON.stringify("ws://127.0.0.1:8888"))` (à retirer ensuite).

## Appli installable (PWA)
- `sw.js` met le jeu en cache (réponse immédiate depuis le cache, mise à jour en arrière-plan).
  Les `.mp3` ne passent pas par le cache.
- Tout nouveau fichier du jeu → l'ajouter à `FILES` dans `sw.js`.
- **À chaque publication, incrémenter `CACHE`** (`"dq-v10"` → `"dq-v11"`…) : le nouveau service worker télécharge tout,
  puis la page se recharge seule si elle est sur l'accueil (js/appli.js), sinon au retour sur l'accueil.

## Avant de dire « c'est fait »
- Ouvrir le jeu en local et essayer le parcours modifié (au moins : accueil → joueurs → mode → partie → résultats).
- Vérifier la console du navigateur : aucune erreur.
- Penser au téléphone (petit écran) et au bouton Retour.

## Idées en attente (demandées par l'utilisateur)
- Plus tard : base de données + page admin pour gérer les questions, bouton « partager mon score ».
- Idées de jeux de groupe non faites : Qui me connaît le mieux ?, La majorité gagne, Duel éclair, Mime, Time's Up, mode équipes, blind test.
- Sons encore à fournir par l'utilisateur : son de victoire, son de clic.
