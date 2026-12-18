const CACHE = "ma-rennes-v0-24";
const SHELL = [
  "./", "./index.html", "./style.css", "./app.js", "./config.js", "./cinemas.js", "./manifest.webmanifest",
  "./icon-192.png", "./icon-512.png",
  "./img/logo-ma-rennes.png", "./img/silhouette-rennes.png", "./img/logo-complet.png", "./img/silhouette-rennes-xl.webp",
  "./img/icons/musique.webp", "./img/icons/cinema.webp", "./img/icons/spectacle.webp", "./img/icons/expo.webp", "./img/icons/enfants.webp", "./img/icons/sport.webp", "./img/icons/lecture.webp", "./img/icons/rencontres.webp", "./img/icons/fete.webp", "./img/icons/nature.webp", "./img/icons/gastronomie.webp", "./img/icons/patrimoine.webp", "./img/icons/infos.webp", "./img/icons/gratuit.webp", "./img/icons/partager.webp", "./img/icons/aujourdhui.webp", "./img/icons/choisir-jour.webp", "./img/icons/proche-de-moi.webp",
  "./img/icons/musique.svg", "./img/icons/cinema.svg", "./img/icons/spectacle.svg", "./img/icons/expo.svg", "./img/icons/enfants.svg", "./img/icons/sport.svg", "./img/icons/lecture.svg", "./img/icons/rencontre.svg", "./img/icons/fete.svg", "./img/icons/nature.svg", "./img/icons/gastronomie.svg", "./img/icons/patrimoine.svg", "./img/icons/gratuit.svg", "./img/icons/transport.svg", "./img/icons/velo.svg", "./img/icons/abri.svg", "./img/icons/aujourdhui.svg", "./img/icons/cesoir.svg", "./img/icons/coupdecoeur.svg", "./img/icons/encours.svg",
  "./fonts/bricolage-grotesque-latin-wght-normal.woff2",
  "./fonts/instrument-sans-latin-400-normal.woff2",
  "./fonts/instrument-sans-latin-500-normal.woff2",
  "./fonts/instrument-sans-latin-600-normal.woff2",
];
const MAPBOX_GL = "https://api.mapbox.com/mapbox-gl-js/";   // script et feuille de style versionnés : on les garde pour le hors ligne
const DELAI_RESEAU = 4000;

// Mise en cache tolérante : un fichier manquant ne fait plus échouer toute l'installation.
self.addEventListener("install", (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => Promise.allSettled(SHELL.map((u) => c.add(u)))));
  self.skipWaiting();
});

self.addEventListener("activate", (e) => {
  e.waitUntil(
    caches.keys().then((ks) => Promise.all(ks.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
  );
  self.clients.claim();
});

const copiable = (r) => r && (r.status === 200 || r.type === "opaque");

// Code et pages : réseau d'abord (toujours la dernière version), copie en cache si le réseau tarde ou tombe.
async function reseauPuisCache(req, ms) {
  const cache = await caches.open(CACHE);
  const reseau = fetch(req).then((r) => { if (copiable(r)) cache.put(req, r.clone()); return r; });
  try {
    return await Promise.race([reseau, new Promise((_, rejeter) => setTimeout(rejeter, ms))]);
  } catch (err) {
    const copie = await cache.match(req, { ignoreSearch: true });
    if (copie) { reseau.catch(() => {}); return copie; }
    return reseau;   // pas de copie : on attend le réseau
  }
}

// Images, polices, Mapbox GL : copie en cache tout de suite, mise à jour en arrière-plan.
async function cacheEtRevalide(e) {
  const cache = await caches.open(CACHE);
  const copie = await cache.match(e.request);
  const maj = fetch(e.request).then((r) => { if (copiable(r)) cache.put(e.request, r.clone()); return r; }).catch(() => null);
  if (copie) { e.waitUntil(maj); return copie; }
  return (await maj) || Response.error();
}

// Les requêtes vers les API (OpenAgenda, météo, adresses, tuiles Mapbox) ne passent pas ici.
self.addEventListener("fetch", (e) => {
  const req = e.request;
  if (req.method !== "GET" || req.headers.has("range")) return;
  const url = new URL(req.url);
  if (url.origin === location.origin) {
    const statique = /\.(png|webp|jpe?g|svg|woff2?)$/i.test(url.pathname);
    e.respondWith(statique ? cacheEtRevalide(e) : reseauPuisCache(req, DELAI_RESEAU));
  } else if (req.url.startsWith(MAPBOX_GL)) {
    e.respondWith(cacheEtRevalide(e));
  }
});
