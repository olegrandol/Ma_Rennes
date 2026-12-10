// Salles de cinéma affichées sur la carte / liste quand la pastille « Cinéma » est active.
// Aucun horaire n'est repris : chaque salle renvoie vers sa page Cine35.com et vers son site.
window.MA_RENNES_CINEMAS = [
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
    id: "diapason", nom: "Ciné-Club Le Diapason", ville: "Rennes", adresse: "Campus de Beaulieu, avenue Charles Foulon",
    lat: null, lon: null,
    cine35: "http://www.cine35.com/salle/52/cine-club-le-diapason",
    site: "https://www.univ-rennes.fr/le-diapason-la-salle-de-spectacle-de-luniversite-de-rennes",
  },
  {
    id: "cine-tambour", nom: "Ciné-Tambour", ville: "Rennes", adresse: "Place du Recteur Henri Le Moal (Université Rennes 2)",
    lat: null, lon: null,
    cine35: "http://www.cine35.com/salle/40/cine-tambour",
    site: "https://www.univ-rennes2.fr/",
  },
  {
    id: "grand-huit", nom: "Le Grand Huit", ville: "Rennes", adresse: "20 rue Pierre Martin",
    lat: null, lon: null,
    cine35: "http://www.cine35.com/",
    site: "https://legrandhuit-rennes.fr/",
  },
  // Autour de Rennes (pistes suggérées par Cine35.com — vérifier les coordonnées GPS avant activation) :
  // { id: "triskell-betton", nom: "Cinéma Le Triskell", ville: "Betton", adresse: "", lat: null, lon: null, cine35: "http://www.cine35.com/salle/6/cinema-le-triskel", site: "" },
  // { id: "esperance-chartres", nom: "Cinéma Espérance", ville: "Chartres-de-Bretagne", adresse: "", lat: null, lon: null, cine35: "http://www.cine35.com/salle/7/cinema-esperance", site: "" },
  // { id: "cineville-bruz", nom: "Cinéville Bruz Vert Buisson", ville: "Bruz", adresse: "15 avenue de Cézembre", lat: null, lon: null, cine35: "http://www.cine35.com/salle/54/cineville-bruz-vert-buisson", site: "https://bruz.cineville.fr/" },
  // { id: "cineville-vern", nom: "Cinéville Vern Val d'Orson", ville: "Vern-sur-Seiche", adresse: "3 rue Charles Vanel, Z.A. Val d'Orson", lat: null, lon: null, cine35: "http://www.cine35.com/salle/55/cineville-vern-val-d'orson", site: "" },
  // { id: "sevigne-cesson", nom: "Cinéma Le Sévigné", ville: "Cesson-Sévigné", adresse: "", lat: null, lon: null, cine35: "http://www.cine35.com/", site: "" },
];
