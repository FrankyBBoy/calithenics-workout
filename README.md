# Calisthenics – Exercices

Site statique d'entraînement au poids du corps : bibliothèque d'exercices (noms en français et en anglais), générateur de séances A/B et guide d'entraînement. Contenu inspiré de *Complete Calisthenics* (2ᵉ édition).

Publié avec GitHub Pages depuis la branche `main`, sans étape de build.

## Structure

```
index.html            page unique (en-tête, onglets, conteneurs)
manifest.webmanifest  installation sur l'écran d'accueil
sw.js                 service worker : fonctionne hors ligne
icons/                icônes de l'app
css/styles.css        styles et thèmes clair / sombre
data/
  exercises.json      catégories + tous les exercices
  generator.json      règles du générateur de séance
  guide.json          contenu de l'onglet Guide
  progressions.json   chaînes de progression (variantes de la plus facile à la plus difficile)
js/
  main.js             démarrage et onglets
  data.js             chargement des données, noms affichés
  card.js             contenu d'une fiche d'exercice (panneau et Ma séance)
  profiles.js         tableau par objectif (force / hypertrophie / endurance)
  tree.js             onglet Exercices : arbre, recherche, fiches
  progress.js         progressions : échelle dans les fiches, variantes voisines
  generator.js        génération et remplacement d'exercices
  plan.js             onglet Ma séance
  storage.js          séances sauvegardées (localStorage)
  guide.js            onglet Guide
```

## Ajouter ou modifier un exercice

Ajoute un objet dans `data/exercises.json` :

```json
{"id":"Pompes standard","category":"Poussée","name":"Pompes standard","nameEn":"Push-up","level":2,"prescription":"3 × 8–15 reps","description":"…","video":"push up proper form"}
```

- `id` : identifiant stable. Les séances sauvegardées y font référence : ne le renomme pas, change plutôt `name`.
- `category` : une des valeurs de `categories`.
- `level` : 1 débutant, 2 intermédiaire, 3 avancé.
- `video` : requête de recherche YouTube (« tutorial » est ajouté automatiquement).

## Progressions

`data/progressions.json` range les exercices en chaînes, de la plus facile à la plus difficile. Chaque étape est un `id` d'exercice, ou `{"main": id, "alts": [ids]}` quand plusieurs variantes ont le même niveau. Un exercice peut appartenir à plusieurs chaînes. Un `id` inconnu est signalé dans la console. Les chaînes d'une seule étape ne sont pas affichées.

## Tester en local

Les modules JavaScript et les fichiers JSON ne se chargent pas en ouvrant `index.html` directement (`file://`). Lance un petit serveur :

```sh
python3 -m http.server 8000
```

puis ouvre http://localhost:8000.

## Données du navigateur

Les séances sauvegardées sont dans `localStorage`, clé `calis_seances`. Elles restent liées à l'adresse du site. La séance en cours est dans `calis_seance_courante`, et la variante retenue pour chaque progression (« ma variante ») dans `calis_progression`, sous la forme `{ idDeChaîne: idExercice }`.

## Mode hors ligne

`sw.js` garde une copie des fichiers du site. En ligne, la version la plus récente est toujours chargée ; hors ligne, la dernière copie est utilisée. Si tu ajoutes un nouveau fichier JS ou JSON, ajoute-le aussi à la liste `CORE` de `sw.js` pour qu'il soit disponible hors ligne dès la première visite.
