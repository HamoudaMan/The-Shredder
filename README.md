# The Shredder

Interactive guitar fretboard to master scales, positions and chords through scale degrees. Jazz, blues, R&B, soul and more.

## Fonctionnalités (V1)

- Manche complet 0–15 cases, accordage standard.
- 13 gammes : modes majeurs, mineures harmonique / mélodique, pentatoniques, blues.
- Affichage en **degrés**, **intervalles** (♭3, ♭7, 9…) ou **noms de notes**, en anglais (C D E) ou en français (Do Ré Mi).
- Couleurs par fonction : fondamentale, tierce, quinte, septième, extensions.
- Trois styles au choix, mémorisés : Épuré (par défaut), Papier (fond crème, manche en bois, notes pastel) et Néon (le look d'origine).
- Interface épurée : le manche au centre, réglages secondaires repliés dans « Options d’affichage ».
- Accès direct aux gammes majeure et mineure, et choix de la shape à afficher : shapes 1 à 5 (shape 1 = fondamentale la plus grave sur la corde de Mi grave) ou 3 notes par corde (gammes à 7 notes).
- Entraînement au métronome (40–240 bpm, mesures 2/4 à 12/8 avec accents, 1 à 3 notes par clic) : une mesure de décompte, puis la shape monte et redescend en boucle, note par note sur le manche. Sans shape, métronome seul.
- Accords de la gamme (triades → 11e) avec chiffrage romain ; un clic allume l'accord et montre les tensions disponibles.
- Mémo des formules d'accords, avec le « pourquoi » de chaque accord.
- Presets de styles (blues, jazz, pop, R&B, soul, trap soul, rock) avec progression jouable.
- Formes d'accords jouables avec doigtés (P, 1–4) et progressions d'accords par style de jeu.
- Export MIDI des progressions (fichier .mid, un accord par mesure, à glisser dans Ableton ou Logic).
- Entraînement main droite : 8 rythmes de strumming en flèches (accents, coups étouffés) calés sur le métronome, joués sur l'accord choisi, et « Mon rythme » à écrire soi-même. Les flèches peuvent être masquées pour jouer de mémoire.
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
styles/main.css       mise en page et style Épuré
styles/themes.css     styles Papier et Néon (surtout des variables)
src/theory/           théorie pure (notes, gammes, accords, positions) — testée
src/audio/guitar.js   son (Karplus-Strong)
src/audio/metronome.js  horloge du métronome
src/audio/pitch.js    micro + détection de hauteur (méthode McLeod) — testée
src/theory/tunings.js accordages — testés
src/ui/tuner.js       panneau accordeur
src/export/midi.js    export .mid (écrit à la main, sans librairie)
src/data/styles.js    presets de styles
src/data/rhythm.js    mesures et rythmes de strumming — testés
src/ui/fretboard.js   dessin du manche (SVG)
src/app.js            état + interface
```

## Déploiement

Le workflow `.github/workflows/pages.yml` publie le site sur GitHub Pages à chaque push sur `main`
(à activer une fois : Settings → Pages → Source : GitHub Actions).
