# Ma Rennes

Que se passe-t-il autour de moi, maintenant, à Rennes ? Une carte des sorties du jour, du soir, de la semaine ou du mois, avec itinéraire en un geste.

Prototype v0.11 (charte graphique, disposition PC) : application web installable (PWA), sans compte, sans publicité, sans suivi.

## Charte graphique

![Bandeau Ma Rennes](img/bandeau-ma-rennes.png)

| Rôle | Couleur | Variable CSS |
|---|---|---|
| Structure (titres, bouton actif, filets) | `#1A365D` bleu marine | `--marine` |
| Action et temps fort (« Ce soir », boutons principaux) | `#C53030` rouge brique | `--brique` |
| Soutien (boutons secondaires, métadonnées) | `#4A6B82` bleu ardoise | `--ardoise` |
| Surfaces | `#F7F4EF` / `#FFFFFF` | `--creme`, `--blanc` |

Les couleurs sont définies une fois, en tête de `style.css`. Les pastilles de thèmes gardent leur code couleur (défini dans `app.js`).
Images : `img/logo-ma-rennes.png` et `img/silhouette-rennes.png` sont découpées dans le bandeau d'origine ; les icônes `icon-192.png` et `icon-512.png` reprennent le « MA » du logo.

## Version PC

À partir de 960 px de large, l'écran change de disposition (même code, même adresse) :

- bandeau pleine largeur en haut (logo avec sous-titre à gauche, silhouette de Rennes à droite) ;
- colonne de gauche : période, thèmes, tri et liste des sorties ;
- carte sur tout le reste, avec boutons de zoom.

Sous 960 px, c'est la disposition téléphone (carte plein écran et panneau qui coulisse). Les réglages se trouvent dans `@media (min-width: 960px)` à la fin de `style.css`.

## Sources

- Données : OpenAgenda. Pour ajouter l'agenda de Sortir ! Rennes Métropole : Réglages, chercher « Sortir », Ajouter.
- Autres sites (office de tourisme, Wik, LiveTonight, Infolocale, Sortir.eu) : liens seulement, dans « Autres agendas de Rennes ». Aucun contenu n'est repris.

## Lancer en local (Windows)

Double-cliquer sur `lancer-ma-rennes.bat` (à placer à côté de ce dossier), ou :

    python -m http.server 8000

puis ouvrir http://localhost:8000/

## Configurer

Éditer `config.js` : coller la clé **publique** OpenAgenda (préfixe `oa_pk_`) et la liste des agendas.
Ne jamais mettre la clé secrète dans ce dossier.

## Mettre en ligne

Tout le dossier est statique : le déposer tel quel sur un hébergeur de pages statiques (GitHub Pages, Netlify, Cloudflare Pages).

## Installer sur un téléphone

- Android (Chrome) : menu ⋮ puis « Installer l'application ».
- iPhone (Safari) : bouton Partager puis « Sur l'écran d'accueil ».

## Vie privée

- Aucune donnée personnelle n'est collectée ni envoyée à un serveur du projet.
- La position reste dans le téléphone : elle sert seulement à afficher les distances.
- Le navigateur garde en mémoire locale les réglages et la dernière liste d'événements (lecture hors ligne).
- Seuls deux services sont contactés : l'API OpenAgenda (événements) et les tuiles OpenStreetMap (fond de carte). Polices et bibliothèque de carte sont hébergées avec l'appli.

## Sources et licences

- Événements : OpenAgenda, agendas publiés sous Licence Ouverte 2.0 (Etalab). Crédit affiché dans l'appli.
- Fond de carte : © les contributeurs d'OpenStreetMap (ODbL).
- Carte : Leaflet 1.9.4, licence BSD-2 (`vendor/leaflet/LICENSE`).
- Polices : Bricolage Grotesque et Instrument Sans, licence SIL OFL (`fonts/`).
- Développé avec l'aide d'une IA (Claude, Anthropic), à titre de prototype.
