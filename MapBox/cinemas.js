// Salles de cinéma de Rennes affichées sur la carte quand la pastille « Cinéma » est active.
// Aucun horaire n'est repris : chaque salle renvoie vers sa page Ciné35 et vers son site.
// Coordonnées : TNB (Wikipédia), Arvor (Wikimedia via Around Us), Pathé (annuaire tiers, à ±50 m).
window.MA_RENNES_CINEMAS = [
  {
    id: "arvor", nom: "Cinéma Arvor", adresse: "11 rue de Châtillon",
    lat: 48.10227, lon: -1.67439,
    cine35: "http://www.cine35.com/salle/3/cinema-arvor",
    site: "https://www.cinema-arvor.fr/",
  },
  {
    id: "pathe", nom: "Pathé Rennes", adresse: "12 rue Yvonne Jean-Haffen",
    lat: 48.10611, lon: -1.67572,
    cine35: "http://www.cine35.com/salle/1/pathe-rennes",
    site: "https://www.pathe.fr/cinemas/cinema-pathe-rennes",
  },
  {
    id: "tnb", nom: "Cinéma du TNB", adresse: "1 rue Saint-Hélier",
    lat: 48.10806, lon: -1.6725,
    cine35: "http://www.cine35.com/salle/4/cinema-du-tnb",
    site: "https://www.t-n-b.fr/",
  },
];
