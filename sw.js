// sw.js — Service worker : garde le jeu en mémoire pour qu'il s'ouvre vite et marche sans connexion.
// À CHAQUE publication, change CACHE (dq-v7 → dq-v8…) : les téléphones passent alors tout de suite à la nouvelle version.
const CACHE = "dq-v11";
const FILES = [
  "./",
  "assets/icons/apple-touch-icon.png",
  "assets/icons/favicon-32.png",
  "assets/icons/icon-192.png",
  "assets/icons/icon-512.png",
  "assets/icons/icon-maskable-192.png",
  "assets/icons/icon-maskable-512.png",
  "assets/images/chateau.svg",
  "css/style.css",
  "data/questions.json",
  "index.html",
  "js/affichage.js",
  "js/appli.js",
  "js/audio.js",
  "js/avatars.js",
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
  // cache: "reload" = toujours les fichiers du site, jamais une vieille copie du navigateur
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES.map(f => new Request(f, { cache: "reload" })))).then(() => self.skipWaiting()));
});

self.addEventListener("activate", e => {
  e.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k)));
    await self.clients.claim();
    // Jusqu'à dq-v6, la page ne savait pas se recharger seule (js/appli.js s'en charge maintenant).
    if (keys.some(k => /^dq-v[1-6]$/.test(k)))
      (await self.clients.matchAll({ type: "window" })).forEach(c => c.navigate(c.url).catch(() => {}));
  })());
});

// Réponse immédiate depuis le cache, puis mise à jour en arrière-plan. Les connexions de la partie en ligne ne passent pas par ici.
self.addEventListener("fetch", e => {
  const req = e.request;
  const url = new URL(req.url);
  // Les sons sont lus en streaming (requêtes partielles) : on les laisse passer directement.
  if (req.method !== "GET" || url.origin !== location.origin || url.pathname.endsWith(".mp3")) return;
  const key = req.mode === "navigate" ? "./" : req;
  e.respondWith(caches.open(CACHE).then(async cache => {
    const hit = await cache.match(key, { ignoreSearch: req.mode === "navigate" });
    const net = fetch(req.mode === "navigate" ? req : new Request(req, { cache: "no-cache" })).then(res => {
      if (res.status === 200) cache.put(key, res.clone());
      return res;
    }).catch(() => hit);
    return hit || net;
  }));
});
