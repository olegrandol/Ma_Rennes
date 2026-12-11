# Ma Rennes

Que se passe-t-il autour de moi, maintenant, à Rennes ? Une carte des sorties du jour, du soir, de la semaine ou du mois, avec itinéraire en un geste.

Prototype v0.15 : application web installable (PWA), sans compte, sans publicité, sans suivi.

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

## Icônes

La collection officielle (fournie avec la charte) est découpée en 36 fichiers WebP transparents dans `img/icons/` : 12 thèmes de sorties, 8 marqueurs de carte, 8 icônes « vie pratique » et 8 icônes d'agenda et de navigation.
Utilisées dans l'appli : badges de thèmes (pastilles, repères de carte, listes), repère des salles de cinéma, pastille « Gratuit », boutons Partager, Agenda, Proches et « Choisir un jour ». Les autres (métro, vélo STAR, accessibilité, restauration, infos, coup de cœur, etc.) sont prêtes pour les futures fonctions.
Association thème → fichier : constante `ICONES` dans `app.js` ; un thème sans entrée garde son emoji. Pour ajouter un thème : une ligne dans `THEMES` et une dans `ICONES`. Deux thèmes ont été ajoutés avec la collection : **Patrimoine** et **Gastronomie** (la « visite » passe de Expo à Patrimoine).

## Version PC

À partir de 960 px de large, l'écran change de disposition (même code, même adresse) :

- bandeau pleine largeur en haut (logo avec sous-titre à gauche, silhouette de Rennes à droite) ;
- colonne de gauche : période, thèmes, tri et liste des sorties ;
- carte sur tout le reste, avec boutons de zoom.

Sous 960 px, c'est la disposition téléphone (carte plein écran et panneau qui coulisse). Les réglages se trouvent dans `@media (min-width: 960px)` à la fin de `style.css`.

## Fonctions

- **Périodes :** Aujourd'hui, Ce soir, Week-end (samedi et dimanche, ou ce qu'il en reste), 7 jours, Mois, ou un jour au choix.
- **Pastilles « En cours » et « Dans 45 min »** sur les sorties imminentes (mises à jour chaque minute).
- **Salles de cinéma :** quand la pastille « Cinéma » est active, le Cinéma Arvor, Pathé Rennes et le Cinéma du TNB apparaissent sur la carte (repère popcorn) et en tête de liste, avec un lien vers leur page Ciné35 et leur site. Aucun horaire n'est repris. Les données sont dans `cinemas.js` (adresse, coordonnées, liens) : pour ajouter une salle, copier un bloc.
- **Aperçu du lien** (titre, description, image `img/og-ma-rennes.png`) quand l'adresse est collée dans un message ou un e-mail. Les balises `og:` sont dans `index.html` et contiennent l'adresse du site : à changer si le site déménage.
- **Page « À propos »** (réglages ou bas de liste) : crédits, vie privée, signalement d'un problème (Issues GitHub).
- **Pilule temps réel** (date · heure · position · météo) : en haut à droite de la carte sur PC, sous le logo sur mobile. Météo : Open-Meteo.com (sans clé), pour Rennes ou pour la position de l'utilisateur.
- **Position « douce »** : aucune demande au chargement. Une bannière en haut de la liste propose « Activer / Plus tard » (`localStorage` : clé `marennes_geo_consent`, valeurs `granted` ou `denied`). Le clic sur « 📍 Rennes » ou sur le bouton de position fait la même chose. À l'acceptation : la commune est cherchée sur api-adresse.data.gouv.fr, la carte se recentre, le tri « Proches » s'active et l'événement `marennes:location` (`detail : { lat, lon, label }`) est émis.
- **Filtres :** « Ce soir » en rouge brique avec compteur ; recherche libre (titre, lieu, thème) ; pastille « 🆓 Gratuit » (détection par mots-clés dans les conditions ou la description : à vérifier, ce n'est pas une donnée officielle).
- **Cartes d'événements** (fond blanc sur fond crème) : bordure rouge brique au survol ou à la sélection, avec surbrillance du repère sur la carte ; boutons Partager (partage du téléphone, sinon copie du lien) et Agenda (fichier .ics).
- **Smartphone en paysage** (hauteur ≤ 520 px) : en-tête de 44 px (logo, périodes, pilule), catégories sur une ligne, liste étroite à gauche et repliable (bouton « Masquer la liste » / « Voir les N sorties »), carte sur le reste. La recherche y est masquée pour gagner de la place.
- **Fond de carte :** filtre SVG `#mr-carto` (dans `index.html`) : terre crème, eau bleu-gris, routes claires, **espaces verts en vert foncé** (masque calculé sur les couleurs vertes d'OpenStreetMap). Les couleurs se règlent dans les matrices du filtre.

## Services externes contactés

OpenAgenda (sorties), OpenStreetMap (tuiles de carte), Open-Meteo (météo) et, seulement si la position est acceptée, api-adresse.data.gouv.fr (nom de la commune). Ces adresses sont listées dans la politique de sécurité (`connect-src` et `img-src`) de `index.html` : toute nouvelle source doit y être ajoutée.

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

Site actuel : GitHub Pages, dépôt `olegrandol/Ma_Rennes`, adresse https://olegrandol.github.io/Ma_Rennes/

### Mettre à jour le site

1. Dans le dépôt GitHub : Add file, puis Upload files, et glisser les fichiers de la mise à jour (même nom = remplacement, les dossiers `img/` etc. sont respectés).
2. **Ne pas remplacer `config.js` du dépôt** : il contient la clé publique OpenAgenda, alors que celui du zip contient une valeur factice.
3. Commit changes, attendre une à deux minutes, puis Ctrl+F5 sur le site (le cache hors ligne garde l'ancienne version tant que la page n'est pas rechargée).
4. Si un fichier est ajouté ou renommé, l'ajouter aussi à la liste `SHELL` de `sw.js` et changer le numéro de `CACHE` pour que les téléphones se mettent à jour.

Le site est pour l'instant masqué des moteurs de recherche (`noindex` dans `index.html`). Retirer cette ligne pour le rendre trouvable.

## Installer sur un téléphone

- Android (Chrome) : menu ⋮ puis « Installer l'application ».
- iPhone (Safari) : bouton Partager puis « Sur l'écran d'accueil ».

## Vie privée

- Aucune donnée personnelle n'est collectée ni envoyée à un serveur du projet.
- Le navigateur garde en mémoire locale les réglages et la dernière liste d'événements (lecture hors ligne).
- Services contactés : l'API OpenAgenda (événements), les tuiles OpenStreetMap (fond de carte), Open-Meteo (météo, coordonnées arrondies) et, seulement si la position est acceptée, api-adresse.data.gouv.fr (nom de la commune). Polices, icônes et bibliothèque de carte sont hébergées avec l'appli.
- La position précise n'est jamais enregistrée ; elle sert aux distances et à recentrer la carte.

## Sources et licences

- Événements : OpenAgenda, agendas publiés sous Licence Ouverte 2.0 (Etalab). Crédit affiché dans l'appli.
- Fond de carte : © les contributeurs d'OpenStreetMap (ODbL).
- Carte : Leaflet 1.9.4, licence BSD-2 (`vendor/leaflet/LICENSE`).
- Polices : Bricolage Grotesque et Instrument Sans, licence SIL OFL (`fonts/`).
- Développé avec l'aide d'une IA (Claude, Anthropic), à titre de prototype.

*: Contact : olegrand.apps@gmail.com
