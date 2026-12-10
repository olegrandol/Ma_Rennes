// Salles de cinéma affichées sur la carte / liste quand la pastille « Cinéma » est active.
// Aucun horaire n'est repris : chaque salle renvoie vers sa page Cine35.com et vers son site.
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
    lat: null, lon: null,
    cine35: "http://www.cine35.com/salle/52/cine-club-le-diapason",
    site: "https://www.univ-rennes.fr/le-diapason-la-salle-de-spectacle-de-luniversite-de-rennes",
  },
  {
    id: "cine-tambour", nom: "Ciné-Tambour", ville: "Rennes", adresse: "Place du Recteur Henri Le Moal",
    lat: null, lon: null,
    cine35: "http://www.cine35.com/salle/40/cine-tambour",
    site: "https://www.univ-rennes2.fr/",
  },
  {
    id: "grand-huit", nom: "Le Grand Huit", ville: "Rennes", adresse: "20 rue Pierre Martin",
    lat: null, lon: null,
    cine35: "http://www.cine35.com/salles/1/",
    site: "https://legrandhuit-rennes.fr/",
  },

  // --- Autour de Rennes ---
  {
    id: "sevigne-cesson", nom: "Le Sévigné", ville: "Cesson-Sévigné", adresse: "43 Rue du Muguet",
    lat: null, lon: null,
    cine35: "http://www.cine35.com/salle/9/cinema-le-sevigne",
    site: "",
  },
  {
    id: "cineville-bruz", nom: "Cinéville Bruz", ville: "Bruz", adresse: "5 Av. de Cezembre",
    lat: null, lon: null,
    cine35: "http://www.cine35.com/salles/1/",
    site: "https://bruz.cineville.fr/",
  },
  {
    id: "triskell-betton", nom: "Cinéma Le Triskel", ville: "Betton", adresse: "7 Rue du Trégor",
    lat: null, lon: null,
    cine35: "http://www.cine35.com/salles/1/",
    site: "",
  },
  {
    id: "esperance-chartres", nom: "Cinéma Espérance", ville: "Chartres-de-Bretagne", adresse: "Rue Antoine Châtel",
    lat: 48.041256, lon: null,
    cine35: "http://www.cine35.com/salles/1/",
    site: "",
  },
  {
    id: "cineville-vern", nom: "Cinéville Vern-sur-Seiche", ville: "Vern-sur-Seiche", adresse: "ZAC du Val d'Orson, 3 Rue Charles Vanel",
    lat: null, lon: null,
    cine35: "http://www.cine35.com/salles/1/",
    site: "",
  },
];
