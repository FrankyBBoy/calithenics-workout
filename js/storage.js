// Séances sauvegardées dans le navigateur.
// La clé « calis_seances » ne doit pas changer : elle contient les séances existantes.
const KEY = "calis_seances";

export function loadSessions() {
  try { return JSON.parse(localStorage.getItem(KEY) || "[]"); } catch (x) { return []; }
}

/** Enregistre la liste ; renvoie false si le navigateur refuse (navigation privée…). */
export function saveSessions(list) {
  try { localStorage.setItem(KEY, JSON.stringify(list)); return true; } catch (x) { return false; }
}

// Séance en cours (exercices + cases cochées), pour la retrouver après un rechargement
// de la page au milieu de l'entraînement. Clé séparée : n'affecte pas les séances sauvegardées.
const CURRENT_KEY = "calis_seance_courante";

export function loadCurrent() {
  try { return JSON.parse(localStorage.getItem(CURRENT_KEY) || "null"); } catch (x) { return null; }
}

export function saveCurrent(cur) {
  try { localStorage.setItem(CURRENT_KEY, JSON.stringify(cur)); } catch (x) { /* navigation privée */ }
}
