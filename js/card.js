// Fiche d'exercice : contenu partagé par le panneau de l'onglet Exercices et par la séance.
import { esc, videoUrl } from "./util.js";
import { LEVELS, nameHTML } from "./data.js";
import { profileHTML } from "./profiles.js";
import { ladderHTML } from "./progress.js";

/**
 * Corps de la fiche : exécution, séries suggérées ou tableau par objectif, vidéo.
 * @param middle HTML inséré avant le bouton vidéo (ex. échelle de progression).
 */
export function ficheBodyHTML(e, middle = "") {
  const prof = profileHTML(e);
  const suggestion = prof ? "" : (e.prescription ? '<p class="rx"><b>Suggestion :</b> ' + esc(e.prescription) + "</p>" : "");
  return "<p>" + esc(e.description) + "</p>" + suggestion + prof + middle +
    '<a class="vid" href="' + videoUrl(e.video) + '" target="_blank" rel="noopener"><span aria-hidden="true">▶ </span>Voir une vidéo<span class="sr-only"> (YouTube, nouvel onglet)</span></a>';
}

/**
 * Fiche repliable (Ma séance).
 * @param extra HTML ajouté après le bouton vidéo (ex. bouton « Remplacer »).
 * @param showRx affiche les séries suggérées sous le nom, sans ouvrir la fiche.
 */
export function exerciseCard(e, extra = "", showRx = false) {
  const rxLine = showRx && e.prescription ? '<small class="sum-rx">' + esc(e.prescription) + "</small>" : "";
  return '<details data-ex="' + esc(e.id) + '"><summary><span>' + nameHTML(e.id) + rxLine + '</span><span class="lvl l' + e.level + '">' + LEVELS[e.level] +
    '</span></summary><div class="body">' + ficheBodyHTML(e, ladderHTML(e, false)) + extra + "</div></details>";
}
