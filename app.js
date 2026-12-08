"use strict";
const API = "https://api.openagenda.com/v2";
const RENNES = [48.1173, -1.6778];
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
const marqueurs = new Map();  // clé -> marqueur

const LIBELLE = { jour: "Aujourd'hui", soir: "Ce soir", "7j": "Cette semaine", mois: "Ce mois" };
let jourChoisi = null;          // "AAAA-MM-JJ" quand la période est « date »
const HORIZON_JOURS = 180;

// ---------- Carte ----------
const PC = matchMedia("(min-width: 960px)");   // disposition « ordinateur » : colonne à gauche + carte
const map = L.map("map", { zoomControl: false }).setView(RENNES, 13);
L.control.zoom({ position: "topright", zoomInTitle: "Zoom avant", zoomOutTitle: "Zoom arrière" }).addTo(map);   // visible sur PC seulement (CSS)
L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", {
  maxZoom: 19, attribution: "© les contributeurs d'OpenStreetMap"
}).addTo(map);
const couche = L.layerGroup().addTo(map);
let marqueurPos = null;

// ---------- Thèmes ----------
const THEMES = [
  ["🎵", "Musique",   "#d6456b", /concert|musique|musical|jazz|\brock\b|\brap\b|chorale|orchestre|\bdj\b|\blive\b|fest-noz|chanson|opera/],
  ["🎬", "Cinéma",    "#6a58a8", /cinema|film|projection|court[- ]metrage|documentaire/],
  ["🧸", "Enfants",   "#e0a021", /enfant|jeune public|famille|bebe|\bados?\b|jeunesse|junior/],
  ["🎭", "Spectacle", "#c8453b", /spectacle|theatre|danse|cirque|humour|marionnette|conte|impro|clown|one[- ]man/],
  ["🖼️", "Expo",      "#2f6fb0", /expo|musee|vernissage|galerie|photograph|peinture|sculpture|visite/],
  ["🏃", "Sport",     "#2e9e5b", /sport|match|course|randonn|football|rugby|handball|basket|volley|natation|yoga|marche nordique|velo|escalade/],
  ["📚", "Lecture",   "#8a6a3b", /biblioth|mediath|lecture|livre|litterature|poesie|ecriture/],
  ["🗣️", "Rencontre", "#3c7c86", /conference|atelier|rencontre|debat|table ronde|formation|stage|cafe|forum|colloque|soutenance/],
  ["🎉", "Fête",      "#e8702a", /fete|festival|marche|foire|salon|brocante|soiree|\bbal\b|carnaval|animation/],
  ["🌳", "Nature",    "#5e8c2f", /nature|balade|jardin|environnement|biodiversit|plantes|potager|oiseaux/],
];
const AUTRE = { ico: "📍", nom: "Autre", col: "#6b7683" };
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
function setCran(nom) { cran = nom; panneau.classList.remove("glisse"); appliquer(px()[nom]); }
(function () {
  const tete = $("tete");
  let y0 = 0, v0 = 0, bouge = false, actif = false;
  tete.addEventListener("pointerdown", (e) => {
    if (e.target.closest("button")) return;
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
  u.searchParams.set("key", reg.cle);   // clé publique : requête simple, sans préalable CORS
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
// Cache : on garde une version allégée de la dernière liste pour l'ouvrir sans réseau.
const empreinte = () => reg.uids.join(",") + "|" + reg.ville;
function allege(ev) {
  const deb = Date.now() - 864e5, fin = Date.now() + HORIZON_JOURS * 864e5;
  const loc = ev.location || {};
  return {
    uid: ev.uid, slug: ev.slug, _agenda: ev._agenda, canonicalUrl: ev.canonicalUrl,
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
function construire() {
  const fen = fenetre(periode), vus = new Set(), items = [];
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
  const tous = construire();

  // pastilles de thèmes (comptes avant filtre)
  const comptes = new Map();
  tous.forEach(i => comptes.set(i.th.nom, (comptes.get(i.th.nom) || 0) + 1));
  [...themesActifs].forEach(n => { if (!comptes.has(n)) themesActifs.delete(n); });
  const chips = $("chips"); chips.innerHTML = "";
  [...THEMES.map(([ico, nom, col]) => ({ ico, nom, col })), AUTRE].forEach(th => {
    const n = comptes.get(th.nom); if (!n) return;
    const b = el("button", "chip" + (themesActifs.has(th.nom) ? " actif" : ""), `<i style="--c:${th.col}"></i>${th.ico} ${th.nom} <b>${n}</b>`);
    b.onclick = () => { themesActifs.has(th.nom) ? themesActifs.delete(th.nom) : themesActifs.add(th.nom); afficher(); };
    chips.appendChild(b);
  });

  let items = themesActifs.size ? tous.filter(i => themesActifs.has(i.th.nom)) : tous;
  const parHeure = (a, b) => dt(a.t.begin) - dt(b.t.begin);
  items.sort((a, b) => (triDistance && pos) ? (a.dist ?? 1e9) - (b.dist ?? 1e9) : parHeure(a, b));
  const ponctuels = items.filter(i => !i.continu), continus = items.filter(i => i.continu);
  courants = (triDistance && pos) ? items : [...ponctuels, ...continus];

  $("titre").textContent = titreDe(periode);
  $("compte").textContent = courants.length + (courants.length > 1 ? " sorties" : " sortie") + (note ? " · " + note : "");

  // marqueurs
  couche.clearLayers(); marqueurs.clear();
  const pts = [];
  courants.forEach(i => {
    const { lieu, th } = i;
    if (typeof lieu.latitude !== "number" || typeof lieu.longitude !== "number") return;
    const m = L.marker([lieu.latitude, lieu.longitude], {
      icon: L.divIcon({ className: "", iconSize: [34, 34], iconAnchor: [17, 34],
        html: `<div class="pin${i.cle === selection ? " sel" : ""}" style="--c:${th.col}"><span>${th.ico}</span></div>` }),
    }).addTo(couche);
    m.on("click", () => choisir(i.cle, { liste: true }));
    marqueurs.set(i.cle, m);
    pts.push([lieu.latitude, lieu.longitude]);
  });
  if (pts.length && !pos && !selection) map.fitBounds(pts, { padding: [60, 40], maxZoom: 15 });

  // liste
  const liste = $("liste"); liste.innerHTML = "";
  if (!reg.cle || !reg.uids.length) {
    const v = el("div", "vide", "<b>Bienvenue</b>Ajoute ta clé OpenAgenda pour voir les sorties de Rennes.");
    const b = el("button", null, "Ouvrir les réglages"); b.onclick = ouvrirReg; v.appendChild(b); liste.appendChild(v);
    return;
  }
  if (!courants.length) {
    liste.appendChild(el("div", "vide", "<b>Rien de prévu ici</b>Essaie « 7 jours » ou retire un thème."));
    return;
  }
  let sepMis = false, dernierJour = "";
  const parJour = (periode === "7j" || periode === "mois") && !(triDistance && pos);
  courants.forEach(i => {
    if (i.continu && !(triDistance && pos) && !sepMis) { liste.appendChild(el("div", "sep", "En continu")); sepMis = true; }
    if (parJour && !i.continu) {
      const j = dt(i.t.begin).toLocaleDateString("fr-FR", { timeZone: TZ });
      if (j !== dernierJour) { dernierJour = j; liste.appendChild(el("div", "sep", esc(jourEntete(i.t.begin)))); }
    }
    liste.appendChild(ligne(i));
  });
  const cr = el("div", "credit", "Données : OpenAgenda (Licence Ouverte 2.0) · Fond de carte : © les contributeurs d'OpenStreetMap ");
  const bAutres = el("button", "lienbtn", "Autres agendas de Rennes"); bAutres.onclick = () => $("dAutres").showModal();
  cr.appendChild(bAutres); liste.appendChild(cr);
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
    : `<div class="quand"><b>${esc(heure(t.begin))}</b></div>`;
  const go = itineraire(lieu, "transit");
  const resa = reservation(ev);
  r.innerHTML = quand +
    `<div class="quoi"><h3>${esc(titre)}</h3>` +
    `<p><i style="--c:${th.col}"></i>${esc(th.nom)}${lieu.name ? " · " + esc(lieu.name) : ""}${dist != null ? " · " + fmtDist(dist) : ""}</p>` +
    `<div class="actions"><div class="boutons">` +
    (go ? `<a class="go" href="${go}" target="_blank" rel="noopener">Y aller</a><a href="${itineraire(lieu, "walking")}" target="_blank" rel="noopener">À pied</a><a href="${itineraire(lieu, "bicycling")}" target="_blank" rel="noopener">À vélo</a>` : "") +
    (resa ? `<a href="${esc(resa.href)}" target="_blank" rel="noopener">${resa.txt}</a>` : "") +
    (url ? `<a href="${esc(url)}" target="_blank" rel="noopener">Fiche</a>` : "") +
    `</div><div class="source">Source : OpenAgenda · ${esc(licence)}</div></div></div>`;
  r.addEventListener("click", (e) => { if (e.target.closest("a")) return; choisir(i.cle, { vol: true }); });
  return r;
}

function choisir(cle, opt = {}) {
  if (selection && marqueurs.has(selection)) marqueurs.get(selection).getElement()?.firstChild?.classList.remove("sel");
  selection = selection === cle && opt.vol ? null : cle;
  document.querySelectorAll(".ligne").forEach(r => r.classList.toggle("sel", r.dataset.cle === selection));
  if (!selection) return;
  const m = marqueurs.get(selection);
  if (m) {
    m.getElement()?.firstChild?.classList.add("sel");
    const z = Math.max(map.getZoom(), 15);
    if (PC.matches) {
      map.setView(m.getLatLng(), z, { animate: true });   // la carte occupe déjà toute la zone libre
    } else {
      if (cran === "peek" || opt.vol) setCran("half");
      const vis = px()[cran];
      const haut = $("chips").getBoundingClientRect().bottom;   // zone libre = entre les pastilles et le panneau
      const cible = map.unproject(map.project(m.getLatLng(), z).add([0, (vis - haut) / 2]), z);
      map.setView(cible, z, { animate: true });
    }
  }
  if (opt.liste) {
    if (!PC.matches && cran === "peek") setCran("half");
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
function ouvrirReg() { $("cle").value = reg.cle; $("uids").value = reg.uids.join(","); $("ville").value = reg.ville; $("dReg").showModal(); }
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
$("btnAutres").onclick = () => { $("dReg").close(); $("dAutres").showModal(); };
$("btnDiag").onclick = diagnostic;
$("btnOk").onclick = () => {
  stock.ecrire("mr_cle", $("cle").value.trim());
  stock.ecrire("mr_uids", $("uids").value);
  stock.ecrire("mr_ville", $("ville").value.trim());
  evenements = []; $("dReg").close(); charger();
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
function localiser(silencieux) {
  if (!navigator.geolocation) return;
  navigator.geolocation.getCurrentPosition(p => {
    pos = [p.coords.latitude, p.coords.longitude];
    if (marqueurPos) map.removeLayer(marqueurPos);
    marqueurPos = L.circleMarker(pos, { radius: 8, color: "#fff", weight: 3, fillColor: "#1a73e8", fillOpacity: 1 }).addTo(map);
    map.setView(pos, 15);
    $("btnPos").classList.add("actif");
    afficher();
  }, () => { if (!silencieux) alert("Position indisponible : vérifie l'autorisation de localisation du navigateur."); },
  { enableHighAccuracy: true, timeout: 10000 });
}
$("btnPos").onclick = () => localiser(false);
if (navigator.permissions) navigator.permissions.query({ name: "geolocation" })
  .then(r => { if (r.state === "granted") localiser(true); }).catch(() => {});

if ("serviceWorker" in navigator) navigator.serviceWorker.register("sw.js").catch(() => {});
setCran("peek");
charger();
