# Comparateur taxi / VTC – Lyon

Outil web qui compare, pour un trajet et une date/heure donnés, l'itinéraire d'un **taxi** et celui d'un **VTC** dans Lyon, et affiche les écarts (distance, temps, %, CO2 estimé). Il applique l'arrêté sur la rue Grenette (9/12/2026 – 2/1/2027) et la ZTL de la Presqu'île.

## Utilisation
En ligne : https://studioacil.github.io/comparateur-taxi-vtc-lyon/ . On peut aussi télécharger `index.html` et l'ouvrir dans Chrome, Firefox ou Edge. Tout est dans ce fichier (carte, calculs) ; il interroge les serveurs publics OpenStreetMap (fond de carte, Nominatim, Overpass, Valhalla), et HERE si une clé est saisie.

Onglets : Trajet (avec impression PDF / image), Liste (CSV), Méthode, Réglages (clé HERE avec bouton de test, facteur CO2, périmètre ZTL, données OSM de la rue Grenette).

Notes techniques : Valhalla public refuse plus de 100 sommets de zones exclues, l'outil simplifie donc le polygone ZTL si besoin. HERE limite chaque zone à 20 points. Un relevé OSM de la rue Grenette (18/12/2026) est intégré si Overpass ne répond pas.

## Fichiers
- `index.html` : l'outil prêt à l'emploi.
- `methode.html` : la note « Méthode et limites ».
- `app.html` + `build.py` : la source ; `build.py` y intègre Leaflet 1.9.4, Turf 6.5.0 et html2canvas 1.4.1 (installés avec `npm i leaflet@1.9.4 @turf/turf@6.5.0 html2canvas@1.4.1` dans `vendor/`).

## Limites
Temps calculés sans trafic (sauf avec HERE). Le périmètre de la ZTL est le tracé officiel de la Métropole de Lyon (data.grandlyon.com, jeu de données du 22/01/2025), conforme à l'annexe 1 de l'arrêté n° 2026-ZTL-003. Voir `methode.html`.
