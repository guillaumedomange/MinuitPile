// sw.js — Service worker : garde le jeu en mémoire pour qu'il s'ouvre vite et marche sans connexion.
// Change CACHE (dq-v2, dq-v3…) si tu veux forcer tout le monde à recharger tous les fichiers.
const CACHE = "dq-v5";
const FILES = [
  "./",
  "assets/icons/apple-touch-icon.png",
  "assets/icons/favicon-32.png",
  "assets/icons/icon-192.png",
  "assets/icons/icon-512.png",
  "assets/icons/icon-maskable-192.png",
  "assets/icons/icon-maskable-512.png",
  "assets/images/chateau.svg",
  "assets/images/objets.svg",
  "css/style.css",
  "data/questions.json",
  "index.html",
  "js/affichage.js",
  "js/appli.js",
  "js/audio.js",
  "js/config.js",
  "js/decor.js",
  "js/devine-tete.js",
  "js/effets.js",
  "js/en-ligne.js",
  "js/etat.js",
  "js/evenements.js",
  "js/imposteur.js",
  "js/main.js",
  "js/navigation.js",
  "js/quiz-logique.js",
  "js/vendor/confetti.js",
  "js/vendor/mqtt.min.js",
  "js/vendor/qrcode.js",
  "manifest.webmanifest",
];

self.addEventListener("install", e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES)).then(() => self.skipWaiting()));
});

self.addEventListener("activate", e => {
  e.waitUntil(caches.keys()
    .then(keys => Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});

// Réponse immédiate depuis le cache, puis mise à jour en arrière-plan (la nouvelle version
// s'affiche à l'ouverture suivante). Les connexions de la partie en ligne ne passent pas par ici.
self.addEventListener("fetch", e => {
  const req = e.request;
  const url = new URL(req.url);
  // Les sons sont lus en streaming (requêtes partielles) : on les laisse passer directement.
  if (req.method !== "GET" || url.origin !== location.origin || url.pathname.endsWith(".mp3")) return;
  const key = req.mode === "navigate" ? "./" : req;
  e.respondWith(caches.open(CACHE).then(async cache => {
    const hit = await cache.match(key, { ignoreSearch: req.mode === "navigate" });
    const net = fetch(req).then(res => {
      if (res.status === 200) cache.put(key, res.clone());
      return res;
    }).catch(() => hit);
    return hit || net;
  }));
});
