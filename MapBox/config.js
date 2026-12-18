// Réglages par défaut de Ma Rennes.
// La clé PUBLIQUE OpenAgenda (préfixe oa_pk_) peut figurer ici. Jamais la clé secrète.
// Chaque utilisateur peut les remplacer dans l'appli (bouton réglages).
// mapboxToken : jeton PUBLIC Mapbox (pk.…), à restreindre par URL dans le tableau de bord Mapbox.
// Sans jeton, la carte est remplacée par un message et la liste reste utilisable.
window.MA_RENNES_CONFIG = {
  cle: "oa_pk_ppetFJHlyxzYkzxjhSdHEgwWkWQznxSRWGeaABNVbDkzvzKbYpIbJNabPZoLRWTf",
  agendas: ["20500020", "85912354", "70212900", "43630168"],
  ville: "",
  mapboxToken: "pk.eyJ1Ijoib2xlZ3JhbmQtYXBwcyIsImEiOiJjbXhuMm92bnQwMGVuMnpxeHpmcDNsM3J1In0.1oMggK77TVggHtwsaArxeA",
  // Style de la carte. Standard (défaut) : "mapbox://styles/mapbox/standard".
  // Style créé dans Mapbox Studio : "mapbox://styles/VOTRE_COMPTE/ID_DU_STYLE" (le style doit être PUBLIÉ dans Studio).
  mapboxStyle: "mapbox://styles/mapbox/standard",

  // ---------------------------------------------------------------------------
  // Réglages de la carte (style Mapbox Standard). Modifiez les valeurs à la main.
  // ---------------------------------------------------------------------------
  carteReglages: {
    lightPreset: "auto",          // "auto" (selon l'heure à Rennes), "dawn", "day", "dusk" ou "night". Pour des couleurs stables : "day".
    theme: "default",             // "default", "faded" ou "monochrome"
    show3dObjects: true,          // bâtiments 3D, arbres, ombres
    showPointOfInterestLabels: true,
    showTransitLabels: true,
    showPedestrianRoads: true,
    showRoadLabels: true,
    showPlaceLabels: true
  },

  // Couleurs de la carte. "" = couleur d'origine du style. Format : "#rrggbb", "rgb(…)" ou "rgba(…)".
  // Exemple de palette : colorWater "#9cc9e3", colorGreenspace "#bfd9a3", colorLand "#f4f0e8", colorRoads "#ffffff", colorBuildings "#e8dcc8".

  carteCouleurs: {
    colorLand: "#d1cca8",                // terrains
    colorWater: "#445f5c",               // eau (Vilaine, canal…)
    colorGreenspace: "#657e63",          // parcs, forêts, jardins
    colorRoads: "#58616f",               // rues
    colorTrunks: "",              // routes principales
    colorMotorways: "",           // rocades, autoroutes
    colorBuildings: "#f9f3e6",           // bâtiments (le canal alpha règle l'opacité)
    colorCommercial: "#a9a29e",          // zones commerciales
    colorEducation: "",           // écoles, universités
    colorMedical: "",             // hôpitaux
    colorIndustrial: "#969696",          // zones industrielles
    colorPlaceLabels: "",         // noms de quartiers et de villes
    colorRoadLabels: "#ffffff",          // noms de rues
    colorPointOfInterestLabels: "", // commerces et lieux d'intérêt de Mapbox (une seule couleur)
    colorAdminBoundaries: ""      // limites administratives
  },

  // Lumière et ombres (avancé, EXPÉRIMENTAL). "activer: false" = lumière d'origine du style Standard.
  // Les ombres se voient surtout en inclinant la carte (bouton 3D), avec show3dObjects: true et un éclairage de jour.
  // Intensités et force des ombres : de 0 à 1. Couleurs : "#rrggbb".
  carteLumiere: {
    activer: false,
    ambiante: { couleur: "#ffffff", intensite: 0.4 },
    directionnelle: {
      couleur: "#ffffff",
      intensite: 0.95,
      azimut: 210,       // direction d'où vient le soleil, de 0 à 360 (0 = nord, 90 = est, 180 = sud, 270 = ouest)
      hauteur: 30,       // 0 = soleil à la verticale, 90 = au ras de l'horizon (ombres plus longues)
      ombres: true,      // projeter des ombres
      forceOmbres: 1.0   // 0 = ombres très légères, 1 = ombres marquées
    }
  },

  // Couleurs des épingles de Ma Rennes (une par thème, en "#rrggbb"). Patrimoine et Lecture, Spectacle et Gastronomie partagent la même couleur à l'origine.
  couleursPins: {
    "Musique": "#d6456b",
    "Cinéma": "#6a58a8",
    "Enfants": "#e0a021",
    "Spectacle": "#c8453b",
    "Expo": "#2f6fb0",
    "Patrimoine": "#8a6a3b",
    "Sport": "#2e9e5b",
    "Lecture": "#8a6a3b",
    "Rencontre": "#3c7c86",
    "Gastronomie": "#c8453b",
    "Fête": "#e8702a",
    "Nature": "#5e8c2f",
    "Autre": "#6b7683",
    "Salle": "#1A365D"            // salles de cinéma
  }
};
