# Comparateur taxi / VTC – Lyon

Outil web de l'ACIL : pour un trajet, une date et une heure, il compare quatre itinéraires dans Lyon (Taxi 1 et VTC 1 les plus courts, Taxi 2 le plus court sans la rue Grenette, VTC 2 le plus rapide) et affiche l'écart (minutes, kilomètres, CO2 estimé). Il applique l'arrêté rue Grenette n° 47000-2026-07 (9/12/2026 – 2/1/2027) et la ZTL de la Presqu'île (arrêté n° 2026-ZTL-003, périmètre officiel de la Métropole de Lyon).

En ligne : https://studioacil.github.io/comparateur-taxi-vtc-lyon/

## Utilisation
Onglets « Trajet » (avec impression PDF et image PNG) et « Méthode ». Le seul choix laissé à l'utilisateur est le calcul du temps : circulation moyenne TomTom (par défaut) ou trafic prévu par Google.

## Fichiers
- `index.html` : l'outil prêt à l'emploi (généré).
- `app.html` + `build.py` : la source ; `build.py` y intègre Leaflet 1.9.4, Turf 6.5.0 et html2canvas 1.4.1 (installés avec `npm i leaflet@1.9.4 @turf/turf@6.5.0 html2canvas@1.4.1` dans `vendor/`), puis on renomme la sortie en `index.html`.
- `config.js` : clé Google partagée (limitée au site studioacil.github.io et à Routes API). Vide = option Google désactivée.
- `methode.html` : la note « Méthode et limites ».

## Notes techniques
- Trajets : Valhalla (FOSSGIS) ; rues de la ZTL via OSRM (FOSSGIS) puis temps Valhalla sur ce chemin (trace_route), car OpenStreetMap marque encore ces rues motor_vehicle=permit.
- Valhalla public refuse plus de 100 sommets de zones exclues : le polygone ZTL est simplifié si besoin.
- Temps : rues dégagées × circulation moyenne TomTom Traffic Index 2025 (grille Lyon 24 h × 7 j), ou × rapport trafic / sans trafic de Google Routes pour une date à venir.
