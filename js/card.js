// Fiche d'exercice repliable, utilisée par la bibliothèque et par la séance.
import { esc, videoUrl } from "./util.js";
import { LEVELS, nameHTML } from "./data.js";
import { profileHTML } from "./profiles.js";
import { ladderHTML } from "./progress.js";

/**
 * @param extra HTML ajouté après le bouton vidéo (ex. bouton « Remplacer »).
 * @param showRx affiche les séries suggérées sous le nom, sans ouvrir la fiche.
 * @param linkLadder true : les étapes de la progression ouvrent la fiche visée (bibliothèque).
 */
export function exerciseCard(e, extra = "", showRx = false, linkLadder = false) {
  const rxLine = showRx && e.prescription ? '<small class="sum-rx">' + esc(e.prescription) + "</small>" : "";
  const prof = profileHTML(e);
  const suggestion = prof ? "" : (e.prescription ? '<p class="rx"><b>Suggestion :</b> ' + esc(e.prescription) + "</p>" : "");
  return '<details data-ex="' + esc(e.id) + '"><summary><span>' + nameHTML(e.id) + rxLine + '</span><span class="lvl l' + e.level + '">' + LEVELS[e.level] +
    '</span></summary><div class="body"><p>' + esc(e.description) + "</p>" + suggestion + prof + ladderHTML(e, linkLadder) +
    '<a class="vid" href="' + videoUrl(e.video) + '" target="_blank" rel="noopener"><span aria-hidden="true">▶ </span>Voir une vidéo<span class="sr-only"> (YouTube, nouvel onglet)</span></a>' + extra +
    "</div></details>";
}
