# The Shredder

Interactive guitar fretboard to master scales, positions and chords through scale degrees. Jazz, blues, R&B, soul and more.

## Fonctionnalités (V1)

- Manche complet 0–15 cases, accordage standard.
- 13 gammes : modes majeurs, mineures harmonique / mélodique, pentatoniques, blues.
- Affichage en **degrés**, **intervalles** (♭3, ♭7, 9…) ou **noms de notes**.
- Couleurs par fonction : fondamentale, tierce, quinte, septième, extensions.
- Positions CAGED (5 formes) et 3 notes par corde (gammes à 7 notes).
- Accords de la gamme (triades → 11e) avec chiffrage romain ; un clic allume l'accord et montre les tensions disponibles.
- Mémo des formules d'accords, avec le « pourquoi » de chaque accord.
- Presets de styles (blues, jazz, pop, R&B, soul, trap soul, rock) avec progression jouable.
- Formes d'accords jouables avec doigtés (P, 1–4) et progressions d'accords par style de jeu.
- Export MIDI des progressions (fichier .mid, un accord par mesure, à glisser dans Ableton ou Logic).
- Son de guitare synthétisé au clic (aucun sample).
- Accordeur par le micro (bouton « Accordeur ») : accordage standard et 11 accordages alternatifs (½ ton et 1 ton plus bas, Drop D, Double Drop D, Drop C, DADGAD, Open D, Open D mineur, Open G, Open E, Open C), note de référence au toucher de chaque corde. Fonctionne sur Safari iOS (HTTPS requis pour le micro).

## Lancer en local

Aucune dépendance ni build : c'est du HTML, CSS et JavaScript (modules ES).

```sh
python3 -m http.server 5173
# puis ouvrir http://localhost:5173
```

(Un serveur est nécessaire car les navigateurs bloquent les modules ES ouverts en `file://`.)

## Tests

```sh
npm test
```

## Structure

```
index.html            page
styles/main.css       thème
src/theory/           théorie pure (notes, gammes, accords, positions) — testée
src/audio/guitar.js   son (Karplus-Strong)
src/audio/pitch.js    micro + détection de hauteur (méthode McLeod) — testée
src/theory/tunings.js accordages — testés
src/ui/tuner.js       panneau accordeur
src/export/midi.js    export .mid (écrit à la main, sans librairie)
src/data/styles.js    presets de styles
src/ui/fretboard.js   dessin du manche (SVG)
src/app.js            état + interface
```

## Déploiement

Le workflow `.github/workflows/pages.yml` publie le site sur GitHub Pages à chaque push sur `main`
(à activer une fois : Settings → Pages → Source : GitHub Actions).
