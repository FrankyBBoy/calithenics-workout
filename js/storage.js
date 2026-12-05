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
