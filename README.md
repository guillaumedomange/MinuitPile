# Minuit Pile ✨

Jeu Disney & Pixar à jouer seul ou entre amis : **Quiz**, **Tu préfères**, **Mort subite**, **L'Imposteur** et **Devine-tête**.

> Jeu de fans non officiel, non affilié à Disney.

## Lancer le jeu

**Le plus simple : double-clic sur `lancer.bat`.** Une fenêtre noire s'ouvre (laisse-la ouverte) et le jeu s'affiche dans le navigateur sur http://localhost:8000.

### Depuis VS Code

Le jeu charge `data/questions.json` : il doit donc tourner sur un petit serveur local
(un double-clic sur `index.html` ne suffit pas, le navigateur bloque le chargement du fichier).

**Option 1 : Live Server**
1. Ouvre le dossier `DisneyQuiz` dans VS Code.
2. Installe l'extension **Live Server** (onglet Extensions, recherche « Live Server » de Ritwick Dey).
3. Clic droit sur `index.html` → **Open with Live Server**.

**Option 2 : Python**
```powershell
cd C:\Users\guifl\Documents\DisneyQuiz
python -m http.server 8000
```
Puis ouvre http://localhost:8000 dans le navigateur.

## Structure du projet

```
DisneyQuiz/
├── index.html              Page unique : tous les écrans du jeu
├── lancer.bat              Double-clic pour lancer le jeu en local
├── manifest.webmanifest    Fiche de l'appli (nom, icônes, couleurs) pour l'installer
├── sw.js                   Service worker : jeu en cache, marche sans connexion
├── css/
│   └── style.css           Tous les styles (couleurs, mise en page, animations)
├── js/                     Scripts, chargés dans cet ordre par index.html
│   ├── vendor/             Bibliothèques : confettis, MQTT (relais de la partie en ligne), QR codes
│   ├── config.js           Niveaux, catégories, couleurs des joueurs, petits outils
│   ├── effets.js           Confettis, paillettes, secousses
│   ├── audio.js            Musique de fond et bruitages
│   ├── etat.js             Sauvegarde locale et état de la partie
│   ├── quiz-logique.js     Règles du Quiz, du Tu préfères et de la Mort subite
│   ├── affichage.js        Affichage des écrans (accueil, joueurs, menu, partie, résultats)
│   ├── imposteur.js        Jeu de l'Imposteur
│   ├── devine-tete.js      Jeu Devine-tête (équipes, inclinaison du téléphone)
│   ├── en-ligne.js         Partie en ligne : QR code, chacun joue sur son téléphone
│   ├── appli.js            Bouton « Installer l'appli » et enregistrement du service worker
│   ├── navigation.js       Bouton Retour et confirmation
│   ├── evenements.js       Clics, clavier, boutons
│   └── main.js             Démarrage du jeu
├── data/
│   └── questions.json      Toutes les questions et listes de mots
└── assets/
    ├── audio/              bonne.mp3, mauvaise.mp3, musique.mp3
    ├── icons/              Logo DQ : icônes de l'appli et favicon
    └── images/chateau.svg  Château en fond
```

Les fichiers JS ne sont pas des modules : ils partagent les mêmes variables
et **l'ordre des balises `<script>` dans `index.html` compte**.

## Partie en ligne (QR code)

Sur l'écran des modes, « Chacun sur son téléphone » → « Créer une partie » crée un salon avec un QR code.
Les autres le scannent (ou tapent l'adresse avec `?salle=CODE`) et jouent depuis leur propre téléphone
au **Quiz**, à la **Mort subite** (niveau « Mort subite » du salon) ou à **l'Imposteur**.

- Le téléphone de l'hôte garde la partie : il doit rester allumé et sur la page du jeu.
- Les messages passent par un relais public gratuit (MQTT sur WebSocket : broker.emqx.io, avec HiveMQ et Mosquitto en secours). Ça marche même si les joueurs sont sur des réseaux différents (4G, Wi-Fi…).
- Si un téléphone perd la connexion quelques secondes (appli en arrière-plan, métro…), il se reconnecte tout seul et retrouve la partie.
- Les messages passent par un serveur public : n'y mets rien de secret (ce ne sont que des prénoms et des réponses de jeu).
- Ça marche sur le site en ligne (github.io) ; pas dans l'aperçu de Claude.
- L'hôte peut partager le lien (📤 Partager / 🔗 Copier le lien) ou dicter le code à 5 lettres (« Rejoindre une partie avec un code » sur l'accueil, ou « J'ai un code » sur l'écran des modes).

## Appli installable (PWA)

Sur le site en ligne, le jeu peut être ajouté à l'écran d'accueil :
- **Android / Chrome** : bouton « 📲 Installer l'appli » sur l'écran d'accueil du jeu (ou menu ⋮ → Installer l'application).
- **iPhone / Safari** : bouton Partager → « Sur l'écran d'accueil ».

À chaque mise à jour, augmente le numéro de `CACHE` dans `sw.js` (`"dq-v7"` → `"dq-v8"`) : les téléphones passent à la nouvelle version quelques secondes après l'ouverture.
Si tu ajoutes un fichier au jeu, ajoute-le aussi à la liste `FILES` de `sw.js`.

## Variété

Le jeu retient (sur chaque téléphone) les questions, dilemmes, paires de l'Imposteur et mots du Devine-tête déjà joués : ce qui a été vu récemment ne revient qu'une fois tout le reste joué.

## Ajouter des questions (`data/questions.json`)

| Clé | Contenu | Exemple |
|---|---|---|
| `qz` | Quiz | `{"c":"pixar","l":1,"t":"qcm","q":"…","a":"bonne réponse","w":["faux 1","faux 2","faux 3"]}` |
| `tp` | Tu préfères | `{"c":"heros","a":"choix A","b":"choix B"}` |
| `imp` | Imposteur | `"films": [["La Reine des neiges","Raiponce"], …]` |
| `dt` | Devine-tête | `"persos": ["Olaf", "Stitch", …]` |

Pour le quiz :
- `c` = catégorie : `heros`, `mechants`, `pixar`, `classiques`, `acolytes`, `musique`, `lieux`, `coulisses`, `annees90`, `recents`, `objets`, `parcs`
- `l` = niveau : 1 Débutant, 2 Medium, 3 Pro, 4 Expert
- `t` = type :
  - `qcm`, `emoji` (q = émojis), `perso` (q = description) → `a` + 3 mauvaises réponses dans `w`
  - `vf` → `"a": true` ou `false`
  - `ordre` → `"items": [{"n":"Toy Story","y":1995}, …]` (4 éléments, du plus ancien au plus récent)

## Prochaines étapes
1. Mettre en ligne (Netlify : glisser-déposer le dossier).
2. Version installable sur téléphone (PWA).
3. Version Django : base de données, page admin, classement partagé.
