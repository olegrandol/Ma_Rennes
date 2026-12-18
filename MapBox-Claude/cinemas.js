// Salles de cinéma affichées sur la carte / liste quand la pastille « Cinéma » est active.
// Aucun horaire n'est repris : chaque salle renvoie vers sa page Cine35.com et vers son site.
// Coordonnées : TNB (Wikipédia), Arvor (Wikimedia via Around Us), Pathé (annuaire tiers, à ±50 m) ; les autres sont à vérifier.
// À compléter : les liens cine35.com/salles/1/ sont génériques (Grand Huit, Bruz, Betton, Chartres, Vern).
window.MA_RENNES_CINEMAS = [
  // --- Rennes ---
  {
    id: "arvor", nom: "Cinéma Arvor", ville: "Rennes", adresse: "11 rue de Châtillon",
    lat: 48.10227, lon: -1.67439,
    cine35: "http://www.cine35.com/salle/3/cinema-arvor",
    site: "https://www.cinema-arvor.fr/",
  },
  {
    id: "pathe", nom: "Pathé Rennes", ville: "Rennes", adresse: "12 rue Yvonne Jean-Haffen",
    lat: 48.10611, lon: -1.67572,
    cine35: "http://www.cine35.com/salle/1/pathe-rennes",
    site: "https://www.pathe.fr/cinemas/cinema-pathe-rennes",
  },
  {
    id: "tnb", nom: "Cinéma du TNB", ville: "Rennes", adresse: "1 rue Saint-Hélier",
    lat: 48.10806, lon: -1.6725,
    cine35: "http://www.cine35.com/salle/4/cinema-du-tnb",
    site: "https://www.t-n-b.fr/",
  },
  {
    id: "diapason", nom: "Ciné-Club Le Diapason", ville: "Rennes", adresse: "Allée Jules Noël, Campus de Beaulieu",
    lat: 48.11802, lon: -1.6437,
    cine35: "http://www.cine35.com/salle/52/cine-club-le-diapason",
    site: "https://www.univ-rennes.fr/le-diapason-la-salle-de-spectacle-de-luniversite-de-rennes",
  },
  {
    id: "cine-tambour", nom: "Ciné-Tambour", ville: "Rennes", adresse: "Place du Recteur Henri Le Moal",
    lat: 48.12144, lon: -1.7040,
    cine35: "http://www.cine35.com/salle/40/cine-tambour",
    site: "https://www.univ-rennes2.fr/",
  },
  {
    id: "grand-huit", nom: "Le Grand Huit", ville: "Rennes", adresse: "20 rue Pierre Martin",
    lat: 48.10206, lon: -1.6700,
    cine35: "http://www.cine35.com/salles/1/",
    site: "https://legrandhuit-rennes.fr/",
  },

  // --- Autour de Rennes ---
  {
    id: "sevigne-cesson", nom: "Le Sévigné", ville: "Cesson-Sévigné", adresse: "43 Rue du Muguet",
    lat: 48.11843, lon: -1.6102,
    cine35: "http://www.cine35.com/salle/9/cinema-le-sevigne",
    site: "",
  },
  {
    id: "cineville-bruz", nom: "Cinéville Bruz", ville: "Bruz", adresse: "5 Av. de Cezembre",
    lat: 48.02889, lon: -1.7534,
    cine35: "http://www.cine35.com/salles/1/",
    site: "https://bruz.cineville.fr/",
  },
  {
    id: "triskell-betton", nom: "Cinéma Le Triskel", ville: "Betton", adresse: "7 Rue du Trégor",
    lat: 48.18294, lon: -1.6465,
    cine35: "http://www.cine35.com/salles/1/",
    site: "",
  },
  {
    id: "esperance-chartres", nom: "Cinéma Espérance", ville: "Chartres-de-Bretagne", adresse: "Rue Antoine Châtel",
    lat: 48.04134, lon: -1.6935,
    cine35: "http://www.cine35.com/salles/1/",
    site: "",
  },
  {
    id: "cineville-vern", nom: "Cinéville Vern-sur-Seiche", ville: "Vern-sur-Seiche", adresse: "ZAC du Val d'Orson, 3 Rue Charles Vanel",
    lat: 48.06578, lon: -1.6260,
    cine35: "http://www.cine35.com/salles/1/",
    site: "",
  },
];
