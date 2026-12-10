const CACHE = "ma-rennes-v0-15";
const SHELL = [
  "./", "./index.html", "./style.css", "./app.js", "./config.js", "./manifest.webmanifest",
  "./icon-192.png", "./icon-512.png",
  "./img/logo-ma-rennes.png", "./img/silhouette-rennes.png", "./img/logo-complet.png", "./cinemas.js", "./img/silhouette-rennes-xl.webp",
  "./img/icons/musique.webp", "./img/icons/cinema.webp", "./img/icons/spectacle.webp", "./img/icons/expo.webp", "./img/icons/enfants.webp", "./img/icons/sport.webp", "./img/icons/lecture.webp", "./img/icons/rencontres.webp", "./img/icons/fete.webp", "./img/icons/nature.webp", "./img/icons/gastronomie.webp", "./img/icons/patrimoine.webp", "./img/icons/infos.webp", "./img/icons/gratuit.webp", "./img/icons/partager.webp", "./img/icons/aujourdhui.webp", "./img/icons/choisir-jour.webp", "./img/icons/proche-de-moi.webp",
  "./vendor/leaflet/leaflet.js", "./vendor/leaflet/leaflet.css",
  "./fonts/bricolage-grotesque-latin-wght-normal.woff2",
  "./fonts/instrument-sans-latin-400-normal.woff2",
  "./fonts/instrument-sans-latin-500-normal.woff2",
  "./fonts/instrument-sans-latin-600-normal.woff2",
];

self.addEventListener("install", (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(SHELL)));
  self.skipWaiting();
});

self.addEventListener("activate", (e) => {
  e.waitUntil(
    caches.keys().then((ks) => Promise.all(ks.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
  );
  self.clients.claim();
});

// Réseau d'abord (toujours la dernière version), cache en secours hors ligne.
// Les requêtes vers d'autres sites (API, tuiles) ne passent pas par ici.
self.addEventListener("fetch", (e) => {
  const url = new URL(e.request.url);
  if (url.origin !== location.origin || e.request.method !== "GET") return;
  e.respondWith(
    fetch(e.request).then((r) => {
      if (r.ok) { const copie = r.clone(); caches.open(CACHE).then((c) => c.put(e.request, copie)); }
      return r;
    }).catch(() => caches.match(e.request))
  );
});
