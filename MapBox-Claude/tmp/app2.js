48.06578585853797, -1.6260780487678743"use strict";
const API = "https://api.openagenda.com/v2";
const RENNES = [48.1173, -1.6778];          // [lat, lon] pour calculs de distance & géoloc
const RENNES_LNG_LAT = [-1.6778, 48.1173];  // [lon, lat] pour Mapbox GL JS
const $ = (id) => document.getElementById(id);

// ---------- Réglages ----------
const CONFIG = window.MA_RENNES_CONFIG || {};
const stock = {
  lire(k) { try { return localStorage.getItem(k); } catch (e) { return null; } },
  ecrire(k, v) { try { localStorage.setItem(k, v); return true; } catch (e) { return false; } },
  effacer(k) { try { localStorage.removeItem(k); } catch (e) {} },
};
const cleValide = (c) => /^oa_pk_[A-Za-z0-9]+$/.test(c || "");
const reg = {
  get cle() { const c = stock.lire("mr_cle") || CONFIG.cle || ""; return cleValide(c) ? c : ""; },
  get uids() {
    const u = stock.lire("mr_uids");
    const l = u != null && u !== "" ? u.split(",") : (CONFIG.agendas || []);
    return l.map(x => String(x).trim()).filter(x => /^\d+$/.test(x));
  },
  get ville() { const v = stock.lire("mr_ville"); return v != null ? v : (CONFIG.ville || ""); },
};
let periode = "jour";
let evenements = [];
let pos = null;
let triDistance = false;
let themesActifs = new Set();
let selection = null;         // clé de l'événement sélectionné
let courants = [];            // éléments affichés
const marqueurs = new Map();  // clé -> { marker, lngLat }

const LIBELLE = { jour: "Aujourd'hui", soir: "Ce soir", weekend: "Ce week-end", "7j": "Cette semaine", mois: "Ce mois" };
const CINES = window.MA_RENNES_CINEMAS || [];
const aCoords = (c) => typeof c.lat === "number" && typeof c.lon === "number";
let jourChoisi = null;          // "AAAA-MM-JJ" quand la période est « date »
const HORIZON_JOURS = 180;

// ---------- Carte Mapbox GL JS ----------
const PC = matchMedia("(min-width: 960px)");   // disposition « ordinateur » : colonne à gauche + carte
const LAND = matchMedia("(max-height: 520px) and (orientation: landscape)");   // smartphone en paysage
const colonneFixe = () => PC.matches || LAND.matches;
let recherche = "", gratuitSeul = false;
let vue3D = false;

mapboxgl.accessToken = CONFIG.mapboxToken || "";
const map = new mapboxgl.Map({
  container: "map",
  style: CONFIG.mapboxStyle || "mapbox://styles/mapbox/standard",
  center: RENNES_LNG_LAT,
  zoom: 13,
  pitch: 0,
  bearing: 0,
  attributionControl: true
});
map.addControl(new mapboxgl.NavigationControl({ showCompass: true, showZoom: true }), "top-right");

function ambianceSelonHeure() {
  const parts = new Intl.DateTimeFormat("fr-FR", {
    hour: "numeric",
    hour12: false,
    timeZone: "Europe/Paris"
  }).formatToParts(new Date());
  const hPart = parts.find((p) => p.type === "hour");
  const h = hPart ? Number(hPart.value) % 24 : new Date().getHours();
  if (h >= 6 && h < 9) return "dawn";
  if (h >= 9 && h < 18) return "day";
  if (h >= 18 && h < 21) return "dusk";
  return "night";
}

function appliquerEclairageAuto() {
  const preset = ambianceSelonHeure();
  try {
    if (map.isStyleLoaded()) {
      map.setConfigProperty("basemap", "lightPreset", preset);
    }
  } catch (e) {}
}

map.on("style.load", appliquerEclairageAuto);
map.on("load", appliquerEclairageAuto);
setInterval(appliquerEclairageAuto, 15 * 60000);

let marqueurPos = null;
let derniereEmprisePts = [];

function viderMarqueurs() {
  marqueurs.forEach(({ marker }) => marker.remove());
  marqueurs.clear();
}

function ajouterMarqueur(cle, lat, lon, html, extra = {}) {
  const wrap = document.createElement("div");
  wrap.innerHTML = html;
  const pin = wrap.firstElementChild;
  const lngLat = [lon, lat];
  const marker = new mapboxgl.Marker({ element: pin, anchor: "bottom" }).setLngLat(lngLat).addTo(map);
  if (extra.zIndex != null) marker.getElement().style.zIndex = String(extra.zIndex);
  pin.addEventListener("click", (e) => { e.stopPropagation(); choisir(cle, { liste: true }); });
  pin.addEventListener("mouseenter", () => lueurLigne(cle, true));
  pin.addEventListener("mouseleave", () => lueurLigne(cle, false));
  marqueurs.set(cle, { marker, lngLat });
}

function ajusterEmprise(pts) {
  derniereEmprisePts = pts.slice();
  if (!pts.length) return;
  if (pts.length === 1) {
    map.easeTo({ center: [pts[0][1], pts[0][0]], zoom: Math.min(map.getZoom() || 14, 15), duration: 400 });
    return;
  }
  const bounds = new mapboxgl.LngLatBounds();
  pts.forEach(([lat, lon]) => bounds.extend([lon, lat]));
  map.fitBounds(bounds, { padding: { top: 70, bottom: 50, left: 45, right: 45 }, maxZoom: 15, duration: 400 });
}

function basculer3D(forceEtat) {
  vue3D = typeof forceEtat === "boolean" ? forceEtat : !vue3D;
  const btn = $("btn3d");
  if (btn) btn.classList.toggle("actif", vue3D);
  const bulle = $("bulle3d");
  if (bulle) {
    clearTimeout(window._bulle3dT);
    if (vue3D && PC.matches) {
      bulle.classList.add("visible");
      window._bulle3dT = setTimeout(() => bulle.classList.remove("visible"), 4500);
    } else {
      bulle.classList.remove("visible");
    }
  }
  if (vue3D) {
    map.easeTo({
      zoom: Math.max(map.getZoom(), 15.6),
      pitch: 58,
      bearing: -20,
      duration: 600
    });
  } else {
    map.easeTo({
      pitch: 0,
      bearing: 0,
      duration: 500
    });
  }
}

map.on("pitchstart", () => {
  if (map.getPitch() < 5 && vue3D) {
    vue3D = false;
    if ($("btn3d")) $("btn3d").classList.remove("actif");
    const bulle = $("bulle3d");
    if (bulle) {
      clearTimeout(window._bulle3dT);
      bulle.classList.remove("visible");
    }
  }
});

// ---------- Thèmes ----------
const THEMES = [
  ["🎵", "Musique",   "#d6456b", /concert|musique|musical|jazz|\brock\b|\brap\b|chorale|orchestre|\bdj\b|\blive\b|fest-noz|chanson|opera/],
  ["🎬", "Cinéma",    "#6a58a8", /cinema|film|projection|court[- ]metrage|documentaire/],
  ["🧸", "Enfants",   "#e0a021", /enfant|jeune public|famille|bebe|\bados?\b|jeunesse|junior/],
  ["🎭", "Spectacle", "#c8453b", /spectacle|theatre|danse|cirque|humour|marionnette|conte|impro|clown|one[- ]man/],
  ["🖼️", "Expo",      "#2f6fb0", /expo|musee|vernissage|galerie|photograph|peinture|sculpture/],
  ["🏛️", "Patrimoine","#8a6a3b", /patrimoine|histoire|historique|monument|architectur|archeolog|chateau|cathedrale|visite guidee|\bvisites?\b/],
  ["🏃", "Sport",     "#2e9e5b", /sport|match|course|randonn|football|rugby|handball|basket|volley|natation|yoga|marche nordique|velo|escalade/],
  ["📚", "Lecture",   "#8a6a3b", /biblioth|mediath|lecture|livre|litterature|poesie|ecriture/],
  ["🗣️", "Rencontre", "#3c7c86", /conference|atelier|rencontre|debat|table ronde|formation|stage|cafe|forum|colloque|soutenance/],
  ["🍽️", "Gastronomie","#c8453b", /gastronom|degustation|restaurant|cuisine|brunch|food[- ]?truck|marche (de producteurs|paysan|couvert|bio)|\bvins?\b|\bbiere|cidre|oenolog|fromage|chocolat/],
  ["🎉", "Fête",      "#e8702a", /fete|festival|marche|foire|salon|brocante|soiree|\bbal\b|carnaval|animation/],
  ["🌳", "Nature",    "#5e8c2f", /nature|balade|jardin|environnement|biodiversit|plantes|potager|oiseaux/],
];
const AUTRE = { ico: "📍", nom: "Autre", col: "#6b7683" };
const ICONES = { "Musique": "musique", "Cinéma": "cinema", "Spectacle": "spectacle", "Expo": "expo", "Enfants": "enfants", "Sport": "sport",
  "Lecture": "lecture", "Rencontre": "rencontres", "Fête": "fete", "Nature": "nature", "Gastronomie": "gastronomie", "Patrimoine": "patrimoine", "Autre": "infos" };
function icone(nom, cls) {
  const f = ICONES[nom] || nom;
  return `<img class="${cls || "ic"}" src="img/icons/${f}.webp" alt="" width="96" height="96" decoding="async">`;
}
function theme(ev) {
  const kw = Array.isArray(ev.keywords) ? ev.keywords.join(" ") : texte(ev.keywords);
  const base = norm(texte(ev.title) + " " + kw + " " + texte(ev.description));
  for (const [ico, nom, col, re] of THEMES) if (re.test(base)) return { ico, nom, col };
  return AUTRE;
}

// ---------- Utilitaires ----------
function texte(v) {
  if (v && typeof v === "object") return v.fr || Object.values(v)[0] || "";
  return v || "";
}
function norm(s) {
  return String(s || "").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/\s+/g, " ").trim();
}
const TZ = "Europe/Paris";
function dt(iso) { return new Date(String(iso || "").replace(/([+-]\d{2})(\d{2})$/, "$1:$2")); }
function urlSure(u) {
  try { const x = new URL(String(u)); return x.protocol === "https:" || x.protocol === "http:" ? x.href : null; } catch (e) { return null; }
}
const heure = (iso) => dt(iso).toLocaleTimeString("fr-FR", { hour: "2-digit", minute: "2-digit", timeZone: TZ });
const jourCourt = (iso) => dt(iso).toLocaleDateString("fr-FR", { weekday: "short", day: "numeric", timeZone: TZ });
const jourLong = (iso) => dt(iso).toLocaleDateString("fr-FR", { day: "numeric", month: "short", timeZone: TZ });
function fenetre(p) {
  const now = new Date();
  const debut = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const fin = new Date(debut.getTime() + 24 * 3600e3 - 1);
  if (p === "jour") return [now, fin];
  if (p === "soir") { const s = new Date(debut.getTime() + 18 * 3600e3); return [now > s ? now : s, fin]; }
  if (p === "weekend") {
    const j = debut.getDay(), versSam = j === 6 ? 0 : j === 0 ? -1 : 6 - j;
    const sam = new Date(debut.getFullYear(), debut.getMonth(), debut.getDate() + versSam);
    const finDim = new Date(sam.getFullYear(), sam.getMonth(), sam.getDate() + 2) - 1;
    return [now > sam ? now : sam, new Date(finDim)];
  }
  if (p === "mois") return [now, new Date(debut.getTime() + 30 * 24 * 3600e3 - 1)];
  if (p === "date" && jourChoisi) {
    const [y, m, d] = jourChoisi.split("-").map(Number);
    const a = new Date(y, m - 1, d);
    return [a < now ? now : a, new Date(a.getTime() + 24 * 3600e3 - 1)];
  }
  return [now, new Date(debut.getTime() + 7 * 24 * 3600e3 - 1)];
}
function titreDe(p) {
  if (p === "date" && jourChoisi) {
    const [y, m, d] = jourChoisi.split("-").map(Number);
    return "Le " + new Date(y, m - 1, d).toLocaleDateString("fr-FR", { weekday: "short", day: "numeric", month: "short" }) + " à Rennes";
  }
  return LIBELLE[p] + " à Rennes";
}
const maj1 = (t) => t.charAt(0).toUpperCase() + t.slice(1);
const jourEntete = (iso) => maj1(dt(iso).toLocaleDateString("fr-FR", { weekday: "long", day: "numeric", month: "long", timeZone: TZ }));
function reservation(ev) {
  const r = ev.registration;
  if (!Array.isArray(r)) return null;
  for (const x of r) {
    const v = String((x && x.value) || x || "").trim();
    if (!v) continue;
    const type = (x && x.type) || "";
    if ((type === "email" || (!type && v.includes("@") && !v.startsWith("http"))) && /^[^\s@<>"]+@[^\s@<>"]+$/.test(v)) return { href: "mailto:" + v, txt: "Réserver" };
    if (type === "phone" || (!type && /^[+\d][\d .-]{6,}$/.test(v))) return { href: "tel:" + v.replace(/[^+\d]/g, ""), txt: "Appeler" };
    const u = urlSure(v);
    if (u) return { href: u, txt: "Réserver" };
  }
  return null;
}
function creneau(ev, [a, b]) {
  for (const t of ev.timings || []) {
    const d = dt(t.begin), f = dt(t.end || t.begin);
    if (isNaN(d)) continue;
    if (d <= b && f >= a) return t;
  }
  return null;
}
function itineraire(lieu, mode) {
  if (typeof lieu.latitude !== "number" || typeof lieu.longitude !== "number") return null;
  return `https://www.google.com/maps/dir/?api=1&destination=${lieu.latitude},${lieu.longitude}&travelmode=${mode}`;
}
function lien(ev) {
  const direct = urlSure(ev.canonicalUrl);
  if (direct) return direct;
  const slug = ev.originAgenda && ev.originAgenda.slug;
  return slug && ev.slug ? urlSure(`https://openagenda.com/${encodeURIComponent(slug)}/events/${encodeURIComponent(ev.slug)}`) : null;
}
function distKm(a, b) {
  const R = 6371, r = Math.PI / 180;
  const dLat = (b[0] - a[0]) * r, dLng = (b[1] - a[1]) * r;
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(a[0] * r) * Math.cos(b[0] * r) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(h));
}
const fmtDist = (k) => k < 1 ? Math.round(k * 10) * 100 + " m" : k.toFixed(1).replace(".", ",") + " km";
function el(tag, cls, html) { const e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; }
const esc = (s) => { const d = document.createElement("div"); d.textContent = s; return d.innerHTML; };

// ---------- Panneau coulissant ----------
const panneau = $("panneau");
const px = () => ({ peek: 168, half: Math.round(innerHeight * 0.55), full: Math.round(innerHeight * 0.9) });
let cran = "peek";
function appliquer(v) { document.documentElement.style.setProperty("--vis", v + "px"); panneau.style.height = v + "px"; }
function setCran(nom) { cran = nom; panneau.dataset.cran = nom; panneau.classList.remove("glisse"); appliquer(px()[nom]); }
(function () {
  const tete = $("tete");
  let y0 = 0, v0 = 0, bouge = false, actif = false;
  tete.addEventListener("pointerdown", (e) => {
    if (e.target.closest("button, input")) return;
    actif = true; bouge = false; y0 = e.clientY; v0 = panneau.getBoundingClientRect().height;
    tete.setPointerCapture(e.pointerId); panneau.classList.add("glisse");
  });
  tete.addEventListener("pointermove", (e) => {
    if (!actif) return;
    const dy = y0 - e.clientY;
    if (Math.abs(dy) > 4) bouge = true;
    const p = px();
    appliquer(Math.max(120, Math.min(p.full, v0 + dy)));
  });
  const fin = (e) => {
    if (!actif) return; actif = false; panneau.classList.remove("glisse");
    const p = px(), ordre = ["peek", "half", "full"];
    if (!bouge) { setCran(cran === "peek" ? "half" : cran === "half" ? "peek" : "half"); return; }
    const v = panneau.getBoundingClientRect().height;
    setCran(ordre.reduce((m, n) => Math.abs(p[n] - v) < Math.abs(p[m] - v) ? n : m, "peek"));
  };
  tete.addEventListener("pointerup", fin);
  tete.addEventListener("pointercancel", fin);
  addEventListener("resize", () => setCran(cran));
})();

// ---------- API ----------
async function appel(chemin, params) {
  const u = new URL(API + chemin);
  for (const [k, v] of Object.entries(params || {})) {
    if (Array.isArray(v)) v.forEach(x => u.searchParams.append(k, x)); else u.searchParams.set(k, v);
  }
  u.searchParams.set("key", reg.cle);
  const ctl = new AbortController(), minuteur = setTimeout(() => ctl.abort(), 20000);
  let r;
  try { r = await fetch(u, { signal: ctl.signal }); }
  catch (e) { throw new Error(e.name === "AbortError" ? "Le serveur met trop de temps à répondre" : "Pas de connexion"); }
  finally { clearTimeout(minuteur); }
  if (r.status === 401 || r.status === 403) throw new Error("Clé OpenAgenda refusée");
  if (r.status === 429) throw new Error("Trop de requêtes, réessaie dans une minute");
  if (!r.ok) throw new Error("Erreur du service (" + r.status + ")");
  return r.json();
}
async function lireAgenda(uid) {
  const params = {
    "relative[]": ["current", "upcoming"],
    "timings[lte]": new Date(Date.now() + HORIZON_JOURS * 24 * 3600e3).toISOString(),
    detailed: 1, monolingual: "fr", size: 300,
  };
  if (reg.ville) params["adminLevel4[]"] = [reg.ville];
  const tous = [];
  for (let i = 0; i < 20; i++) {
    const d = await appel(`/agendas/${uid}/events`, params);
    tous.push(...(d.events || []));
    if (!d.after || !(d.events || []).length) break;
    params["after[]"] = d.after;
  }
  tous.forEach(e => { e._agenda = uid; });
  return tous;
}
const empreinte = () => reg.uids.join(",") + "|" + reg.ville;
function allege(ev) {
  const deb = Date.now() - 864e5, fin = Date.now() + HORIZON_JOURS * 864e5;
  const loc = ev.location || {};
  return {
    uid: ev.uid, slug: ev.slug, _agenda: ev._agenda, canonicalUrl: ev.canonicalUrl, gratuit: detecteGratuit(ev),
    title: texte(ev.title), description: texte(ev.description).slice(0, 300),
    keywords: Array.isArray(ev.keywords) ? ev.keywords.slice(0, 12) : [],
    location: { name: loc.name, city: loc.city, latitude: loc.latitude, longitude: loc.longitude },
    timings: (ev.timings || []).filter(t => { const b = dt(t.begin), e = dt(t.end || t.begin); return e >= deb && b <= fin; })
      .slice(0, 200).map(t => ({ begin: t.begin, end: t.end })),
    rights: { license: { id: (((ev.rights || {}).license || {}).id) } },
    registration: Array.isArray(ev.registration) ? ev.registration.slice(0, 3) : undefined,
    originAgenda: { slug: ev.originAgenda && ev.originAgenda.slug },
  };
}
function sauverCache() {
  const ok = stock.ecrire("mr_cache", JSON.stringify({ t: Date.now(), cle: empreinte(), events: evenements.map(allege) }));
  if (!ok) stock.effacer("mr_cache");
}
function lireCache() {
  try {
    const c = JSON.parse(stock.lire("mr_cache") || "null");
    return c && c.cle === empreinte() && Array.isArray(c.events) ? c : null;
  } catch (e) { return null; }
}
let note = "";
const quand = (t) => new Date(t).toLocaleString("fr-FR", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" });

async function charger() {
  if (!reg.cle || !reg.uids.length) { evenements = []; note = ""; afficher(); return; }
  const cache = lireCache();
  if (cache && !evenements.length) { evenements = cache.events; note = "mise à jour…"; afficher(); }
  else if (!evenements.length) $("compte").textContent = "Chargement…";
  try {
    evenements = (await Promise.all(reg.uids.map(lireAgenda))).flat();
    note = ""; sauverCache(); afficher();
  } catch (e) {
    if (evenements.length) { note = "hors ligne · données du " + quand((cache && cache.t) || Date.now()); afficher(); return; }
    $("liste").innerHTML = "";
    $("liste").appendChild(el("div", "vide", `<b>Chargement impossible</b>${esc(e.message)}.`));
    const b = el("button", null, "Réessayer"); b.onclick = charger; $("liste").lastChild.appendChild(b);
    $("compte").textContent = "";
  }
}

// ---------- Affichage ----------
function construire(p = periode) {
  const fen = fenetre(p), vus = new Set(), items = [];
  for (const ev of evenements) {
    const t = creneau(ev, fen);
    if (!t) continue;
    const lieu = ev.location || {};
    const k = norm(texte(ev.title)) + "|" + t.begin.slice(0, 10) + "|" + norm(lieu.name);
    if (vus.has(k)) continue;
    vus.add(k);
    const ok = typeof lieu.latitude === "number" && typeof lieu.longitude === "number";
    const tms = ev.timings || [];
    const dernier = tms.length ? (tms[tms.length - 1].end || tms[tms.length - 1].begin) : t.end;
    const continu = (dt(t.end || t.begin) - dt(t.begin)) >= 8 * 3600e3;
    items.push({
      ev, t, lieu, th: theme(ev), continu, jusqua: dernier,
      cle: ev._agenda + ":" + (ev.uid || k),
      dist: pos && ok ? distKm(pos, [lieu.latitude, lieu.longitude]) : null,
    });
  }
  return items;
}

function afficher() {
  const base = construire().filter(passeRecherche);
  const nbGratuit = base.filter(estGratuit).length;
  if (!nbGratuit && gratuitSeul) gratuitSeul = false;
  const tous = gratuitSeul ? base.filter(estGratuit) : base;
  majCompteurSoir();

  const comptes = new Map();
  tous.forEach(i => comptes.set(i.th.nom, (comptes.get(i.th.nom) || 0) + 1));
  [...themesActifs].forEach(n => { if (!comptes.has(n) && !(n === "Cinéma" && CINES.length)) themesActifs.delete(n); });
  const chips = $("chips"); chips.innerHTML = "";
  if (nbGratuit) {
    const g = el("button", "chip gratuit" + (gratuitSeul ? " actif" : ""), `${icone("gratuit", "ic ic-tag")} Gratuit <b>${nbGratuit}</b>`);
    g.title = "Sorties annoncées gratuites ou en entrée libre";
    g.onclick = () => { gratuitSeul = !gratuitSeul; afficher(); };
    chips.appendChild(g);
  }
  [...THEMES.map(([ico, nom, col]) => ({ ico, nom, col })), AUTRE].forEach(th => {
    const n = comptes.get(th.nom), salles = th.nom === "Cinéma" && CINES.length;
    if (!n && !salles) return;
    const b = el("button", "chip" + (themesActifs.has(th.nom) ? " actif" : ""), `${icone(th.nom)} ${th.nom} <b>${n || CINES.length + " salles"}</b>`);
    b.onclick = () => { themesActifs.has(th.nom) ? themesActifs.delete(th.nom) : themesActifs.add(th.nom); afficher(); };
    chips.appendChild(b);
  });

  let items = themesActifs.size ? tous.filter(i => themesActifs.has(i.th.nom)) : tous;
  const parHeure = (a, b) => dt(a.t.begin) - dt(b.t.begin);
  items.sort((a, b) => (triDistance && pos) ? (a.dist ?? 1e9) - (b.dist ?? 1e9) : parHeure(a, b));
  const ponctuels = items.filter(i => !i.continu), continus = items.filter(i => i.continu);
  courants = (triDistance && pos) ? items : [...ponctuels, ...continus];

  $("titre").textContent = titreDe(periode);
  const salles = themesActifs.has("Cinéma") ? CINES : [];
  $("compte").textContent = courants.length + (courants.length > 1 ? " sorties" : " sortie") + (salles.length ? " · " + salles.length + " salles" : "") + (note ? " · " + note : "");
  majBoutonListe();

  viderMarqueurs();
  const pts = [];
  courants.forEach(i => {
    const { lieu, th } = i;
    if (typeof lieu.latitude !== "number" || typeof lieu.longitude !== "number") return;
    ajouterMarqueur(
      i.cle,
      lieu.latitude,
      lieu.longitude,
      `<div class="pin${i.cle === selection ? " sel" : ""}" style="--c:${th.col}"><span>${icone(th.nom, "ic-pin")}</span></div>`
    );
    pts.push([lieu.latitude, lieu.longitude]);
  });
  salles.forEach(c => {
    if (!aCoords(c)) return;
    const cle = "salle:" + c.id;
    ajouterMarqueur(
      cle,
      c.lat,
      c.lon,
      `<div class="pin salle${cle === selection ? " sel" : ""}" style="--c:#1A365D"><span>${icone("cinema", "ic-pin")}</span></div>`,
      { zIndex: 4 }
    );
    pts.push([c.lat, c.lon]);
  });
  if (pts.length && !pos && !selection) ajusterEmprise(pts);

  const liste = $("liste"); liste.innerHTML = "";
  if (!reg.cle || !reg.uids.length) {
    const v = el("div", "vide", "<b>Bienvenue</b>Ajoute ta clé OpenAgenda pour voir les sorties de Rennes.");
    const b = el("button", null, "Ouvrir les réglages"); b.onclick = ouvrirReg; v.appendChild(b); liste.appendChild(v);
    return;
  }
  if (salles.length) {
    liste.appendChild(el("div", "sep", "Salles de cinéma"));
    const ordre = salles.slice();
    if (pos) ordre.sort((a, b) => (aCoords(a) ? distKm(pos, [a.lat, a.lon]) : 1e9) - (aCoords(b) ? distKm(pos, [b.lat, b.lon]) : 1e9));
    ordre.forEach(c => liste.appendChild(ligneSalle(c)));
  }
  if (!courants.length) {
    liste.appendChild(el("div", "vide", salles.length
      ? "<b>Pas d'événement cinéma</b>Aucune séance spéciale dans les agendas pour cette période. Les horaires des salles sont sur Cine35.com."
      : `<img class="vide-ville" src="img/silhouette-rennes.png" alt="" width="260"><b>${accueil()}</b>Rien de prévu pour cette sélection. Essaie « Week-end », « 7 jours » ou retire un filtre.`));
    liste.appendChild(creditLigne());
    return;
  }
  if (salles.length) liste.appendChild(el("div", "sep", "Événements"));
  let sepMis = false, dernierJour = "";
  const parJour = (periode === "7j" || periode === "mois" || periode === "weekend") && !(triDistance && pos);
  courants.forEach(i => {
    if (i.continu && !(triDistance && pos) && !sepMis) { liste.appendChild(el("div", "sep", "En continu")); sepMis = true; }
    if (parJour && !i.continu) {
      const j = dt(i.t.begin).toLocaleDateString("fr-FR", { timeZone: TZ });
      if (j !== dernierJour) { dernierJour = j; liste.appendChild(el("div", "sep", esc(jourEntete(i.t.begin)))); }
    }
    liste.appendChild(ligne(i));
  });
  liste.appendChild(creditLigne());
}
function creditLigne() {
  const cr = el("div", "credit", "Données : OpenAgenda (Licence Ouverte 2.0) · Fond de carte : Mapbox / © les contributeurs d'OpenStreetMap · Météo : Open-Meteo.com<br>");
  const bAutres = el("button", "lienbtn", "Autres agendas de Rennes"); bAutres.onclick = () => $("dAutres").showModal();
  const bApropos = el("button", "lienbtn", "À propos"); bApropos.onclick = () => $("dApropos").showModal();
  cr.append(bAutres, " · ", bApropos);
  return cr;
}

function badge(begin, end) {
  const maintenant = Date.now(), d = dt(begin).getTime();
  if (isNaN(d)) return null;
  const f = end ? dt(end).getTime() : d + 2 * 3600e3;
  if (maintenant >= d && maintenant <= f) return "En cours";
  const min = Math.ceil((d - maintenant) / 60e3);
  if (min <= 0 || min > 180) return null;
  if (min < 60) return "Dans " + min + " min";
  const h = Math.floor(min / 60), m = min % 60;
  return "Dans " + h + " h" + (m ? " " + String(m).padStart(2, "0") : "");
}
function majBadges() {
  document.querySelectorAll(".ligne[data-d]").forEach(r => {
    const b = badge(r.dataset.d, r.dataset.f), q = r.querySelector(".quand");
    let s = q.querySelector(".badge");
    if (!b) { if (s) s.remove(); return; }
    if (!s) { s = el("span", "badge"); q.appendChild(s); }
    s.textContent = b; s.classList.toggle("now", b === "En cours");
  });
}
setInterval(majBadges, 60000);

function ligneSalle(c) {
  const cle = "salle:" + c.id;
  const ok = aCoords(c);
  const lieu = ok ? { latitude: c.lat, longitude: c.lon } : null;
  const dist = pos && ok ? distKm(pos, [c.lat, c.lon]) : null;
  const r = el("article", "ligne salle" + (cle === selection ? " sel" : ""));
  r.dataset.cle = cle;
  const c35 = urlSure(c.cine35), site = urlSure(c.site);
  const goTransit = lieu ? itineraire(lieu, "transit") : null;
  const goWalk = lieu ? itineraire(lieu, "walking") : null;
  const lieuTxt = [c.adresse, c.ville || "Rennes"].filter(Boolean).join(", ");
  r.innerHTML = `<div class="quand long"><b>Salle</b></div>` +
    `<div class="quoi"><h3>${esc(c.nom)}</h3>` +
    `<p>${icone("cinema", "ic ic-s")}${esc(lieuTxt)}${dist != null ? " · " + fmtDist(dist) : ""}</p>` +
    `<div class="actions"><div class="boutons">` +
    (c35 ? `<a class="go" href="${esc(c35)}" target="_blank" rel="noopener">Séances sur Cine35.com</a>` : "") +
    (site ? `<a href="${esc(site)}" target="_blank" rel="noopener">Site</a>` : "") +
    (goTransit ? `<a href="${goTransit}" target="_blank" rel="noopener">Y aller</a>` : "") +
    (goWalk ? `<a href="${goWalk}" target="_blank" rel="noopener">À pied</a>` : "") +
    `</div><div class="source">Horaires : Cine35.com (site externe, contenu non repris)</div></div></div>`;
  r.addEventListener("click", (e) => { if (e.target.closest("a")) return; choisir(cle, { vol: true }); });
  r.addEventListener("mouseenter", () => lueurPin(cle, true));
  r.addEventListener("mouseleave", () => lueurPin(cle, false));
  return r;
}

function ligne(i) {
  const { ev, t, lieu, th, dist } = i;
  const titre = texte(ev.title) || "(sans titre)";
  const licence = (((ev.rights || {}).license || {}).id) || "licence ?";
  const url = lien(ev);
  const r = el("article", "ligne" + (i.cle === selection ? " sel" : ""));
  r.dataset.cle = i.cle;
  const quand = i.continu
    ? `<div class="quand long"><b>En cours</b><span>jusqu'au ${esc(jourLong(i.jusqua))}</span></div>`
    : `<div class="quand"><b>${esc(heure(t.begin))}</b>${(() => { const bd = badge(t.begin, t.end); return bd ? `<span class="badge${bd === "En cours" ? " now" : ""}">${bd}</span>` : ""; })()}</div>`;
  if (!i.continu) { r.dataset.d = t.begin; r.dataset.f = t.end || ""; }
  const go = itineraire(lieu, "transit");
  const resa = reservation(ev);
  r.innerHTML = quand +
    `<div class="quoi"><h3>${esc(titre)}</h3>` +
    `<p>${icone(th.nom, "ic ic-s")}${esc(th.nom)}${lieu.name ? " · " + esc(lieu.name) : ""}${dist != null ? " · " + fmtDist(dist) : ""}</p>` +
    `<div class="actions"><div class="boutons">` +
    (go ? `<a class="go" href="${go}" target="_blank" rel="noopener">Y aller</a><a href="${itineraire(lieu, "walking")}" target="_blank" rel="noopener">À pied</a><a href="${itineraire(lieu, "bicycling")}" target="_blank" rel="noopener">À vélo</a>` : "") +
    (resa ? `<a href="${esc(resa.href)}" target="_blank" rel="noopener">${resa.txt}</a>` : "") +
    (url ? `<a href="${esc(url)}" target="_blank" rel="noopener">Fiche</a>` : "") +
    `<button type="button" data-act="share"><img class="ic ic-b" src="img/icons/partager.webp" alt="" width="64" height="64"> Partager</button><button type="button" data-act="ics" title="Ajouter à mon agenda (fichier .ics)"><img class="ic ic-b" src="img/icons/aujourdhui.webp" alt="" width="64" height="64"> Agenda</button>` +
    `</div><div class="source">Source : OpenAgenda · ${esc(licence)}</div></div></div>`;
  r.addEventListener("click", (e) => {
    const b = e.target.closest("button[data-act]");
    if (b) { b.dataset.act === "share" ? partager(i) : exporterIcs(i); return; }
    if (e.target.closest("a")) return;
    choisir(i.cle, { vol: true });
  });
  r.addEventListener("mouseenter", () => lueurPin(i.cle, true));
  r.addEventListener("mouseleave", () => lueurPin(i.cle, false));
  return r;
}

function choisir(cle, opt = {}) {
  if (selection && marqueurs.has(selection)) marqueurs.get(selection).marker.getElement()?.firstElementChild?.classList.remove("sel");
  selection = selection === cle && opt.vol ? null : cle;
  document.querySelectorAll(".ligne").forEach(r => r.classList.toggle("sel", r.dataset.cle === selection));
  if (!selection) return;
  const entry = marqueurs.get(selection);
  if (entry) {
    entry.marker.getElement()?.firstElementChild?.classList.add("sel");
    const z = Math.max(map.getZoom() || 13, 15);
    if (colonneFixe()) {
      map.easeTo({ center: entry.lngLat, zoom: z, duration: 400 });
    } else {
      if (cran === "peek" || opt.vol) setCran("half");
      const vis = px()[cran];
      const haut = $("chips").getBoundingClientRect().bottom;
      const pt = map.project(entry.lngLat);
      const cible = map.unproject([pt.x, pt.y + (vis - haut) / 2]);
      map.easeTo({ center: cible, zoom: z, duration: 400 });
    }
  }
  if (opt.liste) {
    if (!colonneFixe() && cran === "peek") setCran("half");
    const r = document.querySelector(`.ligne[data-cle="${CSS.escape(selection)}"]`);
    r && r.scrollIntoView({ block: "nearest", behavior: "smooth" });
  }
}

// ---------- Diagnostic ----------
function diagnostic() {
  const maintenant = new Date(), sept = new Date(maintenant.getTime() + 7 * 24 * 3600e3);
  const villes = {}, licences = {}, cles = {}, themes = {}, motsAutre = {};
  let septJ = 0, avecResa = 0;
  for (const ev of evenements) {
    if (reservation(ev)) avecResa++;
    const lieu = ev.location || {};
    villes[lieu.city || "?"] = (villes[lieu.city || "?"] || 0) + 1;
    const l = (((ev.rights || {}).license || {}).id) || "?";
    licences[l] = (licences[l] || 0) + 1;
    const premier = ((ev.timings || [])[0] || {}).begin || "";
    const k = norm(texte(ev.title)) + "|" + premier.slice(0, 10) + "|" + norm(lieu.name);
    cles[k] = (cles[k] || 0) + 1;
    if ((ev.timings || []).some(t => { const d = dt(t.begin); return d >= maintenant && d <= sept; })) septJ++;
    const th = theme(ev);
    themes[th.ico + " " + th.nom] = (themes[th.ico + " " + th.nom] || 0) + 1;
    if (th.nom === "Autre") (Array.isArray(ev.keywords) ? ev.keywords : []).forEach(k2 => { motsAutre[k2] = (motsAutre[k2] || 0) + 1; });
  }
  const dbl = Object.values(cles).reduce((s, n) => s + (n > 1 ? n - 1 : 0), 0);
  const top = (o, n) => Object.entries(o).sort((a, b) => b[1] - a[1]).slice(0, n).map(([k, v]) => `  ${v}\t${k}`).join("\n");
  $("diagTxt").textContent =
    `Total chargé : ${evenements.length}\nDans les 7 jours : ${septJ}\nDoublons probables : ${dbl}\nAvec lien de réservation : ${avecResa}\n\n` +
    `Villes :\n${top(villes, 10)}\n\nLicences :\n${top(licences, 10)}\n\nThèmes :\n${top(themes, 12)}\n\nMots-clés des « Autre » :\n${top(motsAutre, 15)}`;
  $("dReg").close(); $("dDiag").showModal();
}

// ---------- Interface ----------
function ouvrirReg() {
  const clePerso = stock.lire("mr_cle") || "";
  $("cle").value = clePerso === CONFIG.cle ? "" : clePerso;
  $("uids").value = reg.uids.join(",");
  $("ville").value = reg.ville;
  $("dReg").showModal();
}
if ($("btn3d")) $("btn3d").onclick = () => basculer3D();
document.querySelectorAll(".periodes button").forEach(b => b.addEventListener("click", () => {
  document.querySelectorAll(".periodes button, .periodes .cal").forEach(x => x.classList.remove("actif"));
  b.classList.add("actif"); periode = b.dataset.p; selection = null; afficher();
}));
$("jourChoisi").min = new Date().toISOString().slice(0, 10);
$("jourChoisi").addEventListener("click", () => { try { $("jourChoisi").showPicker(); } catch (e) {} });
$("jourChoisi").addEventListener("change", () => {
  if (!$("jourChoisi").value) return;
  jourChoisi = $("jourChoisi").value; periode = "date"; selection = null;
  document.querySelectorAll(".periodes button").forEach(x => x.classList.remove("actif"));
  $("cal").classList.add("actif"); afficher();
});
function majTri() { $("triHeure").classList.toggle("actif", !triDistance); $("triProche").classList.toggle("actif", triDistance); }
$("triHeure").onclick = () => { triDistance = false; majTri(); afficher(); };
$("triProche").onclick = () => {
  triDistance = true; majTri();
  if (!pos) localiser(false); else afficher();
};
$("btnReg").onclick = ouvrirReg;
$("btnFermeReg").onclick = () => $("dReg").close();
$("btnFermeDiag").onclick = () => $("dDiag").close();
$("btnFermeAutres").onclick = () => $("dAutres").close();
$("btnFermeApropos").onclick = () => $("dApropos").close();
$("btnApropos").onclick = () => { $("dReg").close(); $("dApropos").showModal(); };
$("btnAutres").onclick = () => { $("dReg").close(); $("dAutres").showModal(); };
$("btnDiag").onclick = diagnostic;
$("btnOk").onclick = () => {
  const saisieCle = $("cle").value.trim();
  if (saisieCle) stock.ecrire("mr_cle", saisieCle);
  else stock.effacer("mr_cle");
  stock.ecrire("mr_uids", $("uids").value);
  stock.ecrire("mr_ville", $("ville").value.trim());
  evenements = [];
  $("dReg").close();
  charger();
};

$("btnDefaut").onclick = () => {
  ["mr_cle", "mr_uids", "mr_ville", "mr_cache"].forEach(stock.effacer);
  evenements = []; $("dReg").close(); charger();
};
$("btnCherche").onclick = async () => {
  stock.ecrire("mr_cle", $("cle").value.trim());
  $("resAg").textContent = "Recherche…";
  try {
    const d = await appel("/agendas", { search: $("termeAg").value.trim() || "Rennes", size: 20 });
    const ags = d.agendas || [];
    $("resAg").innerHTML = ags.length ? "" : "Aucun agenda trouvé.";
    ags.forEach(a => {
      const div = el("div", "ag", `<span><b>${esc(texte(a.title))}</b><br>${esc(String(a.uid))}</span>`);
      const bt = el("button", null, "Ajouter");
      bt.onclick = () => {
        const cur = $("uids").value.split(",").map(s => s.trim()).filter(Boolean);
        if (!cur.includes(String(a.uid))) cur.push(String(a.uid));
        $("uids").value = cur.join(",");
        bt.textContent = "Ajouté";
      };
      div.appendChild(bt); $("resAg").appendChild(div);
    });
  } catch (e) { $("resAg").textContent = "Erreur : " + e.message; }
};

// ---------- Position, météo et pilule « temps réel » ----------
const CLE_GEO = "marennes_geo_consent";
const geo = { label: "Rennes", lat: RENNES[0], lon: RENNES[1], meteo: null };
function iconeMeteo(c) {
  if (c === 0) return "☀️"; if (c <= 2) return "⛅"; if (c === 3) return "☁️"; if (c === 45 || c === 48) return "🌫️";
  if (c >= 51 && c <= 57) return "🌦️"; if (c >= 61 && c <= 67) return "🌧️"; if (c >= 71 && c <= 77) return "❄️";
  if (c >= 80 && c <= 82) return "🌦️"; if (c === 85 || c === 86) return "🌨️"; if (c >= 95) return "⛈️"; return "🌡️";
}
function majPilule() {
  const d = new Date();
  const date = maj1(d.toLocaleDateString("fr-FR", { weekday: "short", day: "numeric", month: "short", timeZone: TZ }));
  const h = d.toLocaleTimeString("fr-FR", { hour: "2-digit", minute: "2-digit", timeZone: TZ });
  const m = geo.meteo ? ` · <span class="live-meteo">${geo.meteo.ico} ${geo.meteo.t}°C</span>` : "";
  $("pilule").innerHTML = `<span class="live-date">${esc(date)} · </span><span>${h}</span> · <button type="button" id="pGeo" title="Utiliser ma position">📍 ${esc(geo.label)}</button>${m}`;
}
async function chargerMeteo() {
  try {
    const r = await fetch(`https://api.open-meteo.com/v1/forecast?latitude=${geo.lat.toFixed(2)}&longitude=${geo.lon.toFixed(2)}&current=temperature_2m,weather_code&timezone=Europe%2FParis`);
    if (!r.ok) throw new Error(r.status);
    const c = (await r.json()).current;
    geo.meteo = c && typeof c.temperature_2m === "number" ? { t: Math.round(c.temperature_2m), ico: iconeMeteo(c.weather_code) } : null;
  } catch (e) { geo.meteo = null; }
  majPilule();
}
async function nomLieu(lat, lon) {
  const r = await fetch(`https://api-adresse.data.gouv.fr/reverse/?lon=${lon}&lat=${lat}`);
  const f = (await r.json()).features;
  const p = f && f[0] && f[0].properties;
  return (p && (p.district || p.city)) || "Ma position";
}
function cacherBanniere() { $("geoBanniere").hidden = true; }
function localiser(silencieux) {
  if (!navigator.geolocation) { if (!silencieux) toast("La géolocalisation n'est pas disponible ici."); return; }
  navigator.geolocation.getCurrentPosition(async (p) => {
    pos = [p.coords.latitude, p.coords.longitude];
    stock.ecrire(CLE_GEO, "granted"); cacherBanniere();
    if (marqueurPos) { marqueurPos.remove(); marqueurPos = null; }
    const dot = document.createElement("div");
    dot.className = "pos-dot";
    marqueurPos = new mapboxgl.Marker({ element: dot, anchor: "center" }).setLngLat([pos[1], pos[0]]).addTo(map);
    $("btnPos").classList.add("actif");
    let label = "Ma position";
    try { label = await nomLieu(pos[0], pos[1]); } catch (e) {}
    geo.label = label; geo.lat = pos[0]; geo.lon = pos[1]; majPilule(); chargerMeteo();
    window.dispatchEvent(new CustomEvent("marennes:location", { detail: { lat: pos[0], lon: pos[1], label, auto: !!silencieux } }));
  }, (err) => {
    if (err && err.code === 1) stock.ecrire(CLE_GEO, "denied");
    cacherBanniere();
    if (!silencieux) toast("Position indisponible : vérifiez l'autorisation de localisation du navigateur.");
  }, { enableHighAccuracy: true, timeout: 10000 });
}
window.addEventListener("marennes:location", (e) => {
  if (!e.detail.auto) { triDistance = true; majTri(); }
  map.easeTo({ center: [e.detail.lon, e.detail.lat], zoom: 15, duration: 400 });
  afficher();
});
$("btnPos").onclick = () => localiser(false);
$("pilule").addEventListener("click", (e) => { if (e.target.closest("#pGeo")) localiser(false); });
$("geoOui").onclick = () => localiser(false);
$("geoPlusTard").onclick = () => { try { sessionStorage.setItem("marennes_geo_later", "1"); } catch (e) {} cacherBanniere(); };
(function () {
  let deja = stock.lire(CLE_GEO);
  try { deja = deja || sessionStorage.getItem("marennes_geo_later"); } catch (e) {}
  $("geoBanniere").hidden = !!deja;
})();
if (navigator.permissions) navigator.permissions.query({ name: "geolocation" })
  .then(r => { if (r.state === "granted") localiser(true); }).catch(() => {});
majPilule(); chargerMeteo();
setInterval(majPilule, 30000);
setInterval(chargerMeteo, 15 * 60000);

// ---------- Recherche, gratuit, « Ce soir », accueil ----------
function passeRecherche(i) {
  if (!recherche) return true;
  const hay = norm([texte(i.ev.title), i.lieu.name, i.th.nom, texte(i.ev.description)].join(" "));
  return recherche.split(" ").every(m => hay.includes(m));
}
function detecteGratuit(ev) {
  const cond = norm(texte(ev.conditions));
  const src = cond || norm(texte(ev.title) + " " + texte(ev.description).slice(0, 300));
  return /\b(gratuit|gratuite|gratuits|entree libre|acces libre)\b/.test(src) && !/\d\s?(€|eur)/.test(src);
}
const estGratuit = (i) => i.ev.gratuit === undefined ? detecteGratuit(i.ev) : !!i.ev.gratuit;
$("recherche").addEventListener("input", (e) => { recherche = norm(e.target.value); afficher(); });
function majCompteurSoir() {
  const b = document.querySelector('.periodes button[data-p="soir"]'); if (!b) return;
  const n = construire("soir").length;
  b.innerHTML = "Ce soir" + (n ? ` <span class="n">${n}</span>` : "");
}
function accueil() {
  const parts = new Intl.DateTimeFormat("fr-FR", { hour: "numeric", hour12: false, timeZone: TZ }).formatToParts(new Date());
  const hPart = parts.find((p) => p.type === "hour");
  const h = hPart ? Number(hPart.value) % 24 : new Date().getHours();
  return h < 6 ? "Une nuit tranquille à Rennes ?" : h < 12 ? "Que faire ce matin à Rennes ?" : h < 18 ? "Que faire cet après-midi à Rennes ?" : "Que faire ce soir à Rennes ?";
}

// ---------- Survol carte <-> liste, partage, agenda, toast ----------
function lueurPin(cle, on) { const entry = marqueurs.get(cle); const elPin = entry && entry.marker.getElement()?.firstElementChild; if (elPin) elPin.classList.toggle("hov", on); }
function lueurLigne(cle, on) { const r = document.querySelector(`.ligne[data-cle="${CSS.escape(cle)}"]`); r && r.classList.toggle("hov", on); }
let toastT;
function toast(msg) { const t = $("toast"); t.textContent = msg; t.hidden = false; clearTimeout(toastT); toastT = setTimeout(() => { t.hidden = true; }, 2800); }
async function partager(i) {
  const { ev, t, lieu } = i, titre = texte(ev.title) || "Sortie à Rennes";
  const url = lien(ev) || (location.origin + location.pathname);
  const txt = `${titre} · ${jourLong(t.begin)} à ${heure(t.begin)}${lieu.name ? " · " + lieu.name : ""}`;
  try {
    if (navigator.share) { await navigator.share({ title: titre, text: txt, url }); return; }
    await navigator.clipboard.writeText(txt + "\n" + url); toast("Lien copié");
  } catch (e) { if (!e || e.name !== "AbortError") toast("Partage impossible sur cet appareil"); }
}
function exporterIcs(i) {
  const { ev, t, lieu } = i, titre = texte(ev.title) || "Sortie à Rennes", url = lien(ev);
  const d1 = dt(t.begin), d2 = t.end ? dt(t.end) : new Date(d1.getTime() + 2 * 3600e3);
  const z = (d) => d.toISOString().replace(/[-:]/g, "").replace(/\.\d{3}/, "");
  const e = (x) => String(x || "").replace(/\\/g, "\\\\").replace(/;/g, "\\;").replace(/,/g, "\\,").replace(/\r?\n/g, "\\n");
  const l = ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//Ma Rennes//FR", "CALSCALE:GREGORIAN", "BEGIN:VEVENT",
    "UID:" + i.cle.replace(/[^\w:.-]/g, "") + "@ma-rennes", "DTSTAMP:" + z(new Date()), "DTSTART:" + z(d1), "DTEND:" + z(d2),
    "SUMMARY:" + e(titre),
    lieu.name ? "LOCATION:" + e([lieu.name, lieu.city].filter(Boolean).join(", ")) : null,
    url ? "URL:" + url : null,
    "DESCRIPTION:" + e("Trouvé sur Ma Rennes" + (url ? " : " + url : "")),
    "END:VEVENT", "END:VCALENDAR"].filter(Boolean);
  const a = document.createElement("a");
  a.href = URL.createObjectURL(new Blob([l.join("\r\n") + "\r\n"], { type: "text/calendar;charset=utf-8" }));
  a.download = "sortie-ma-rennes.ics"; document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 4000);
  toast("Fichier agenda téléchargé");
}

// ---------- Paysage smartphone : liste repliable ----------
function majBoutonListe() {
  const repliee = document.body.classList.contains("liste-repliee");
  $("btnListe").textContent = repliee ? `Voir les ${courants.length} sorties` : "Masquer la liste";
}
$("btnListe").onclick = () => {
  document.body.classList.toggle("liste-repliee");
  $("colonne").classList.toggle("is-collapsed", document.body.classList.contains("liste-repliee"));
  majBoutonListe();
  setTimeout(() => map.resize(), 260);
};
LAND.addEventListener && LAND.addEventListener("change", () => setTimeout(() => map.resize(), 260));

if ("serviceWorker" in navigator) navigator.serviceWorker.register("sw.js").catch(() => {});
setCran("peek");
charger();

if (new URLSearchParams(window.location.search).get("admin") === "1") { const b = document.getElementById("btnReg"); if (b) b.hidden = false; }