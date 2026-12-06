// Générateur de séance : choisit des exercices au hasard en respectant
// les règles d'équilibre définies dans data/generator.json.
//
// Une séance est une liste d'éléments { n, p, t, s } :
//   n = identifiant de l'exercice, p = « pool » (famille),
//   t = cible haut/bas (mobilité, étirements), s = sous-type imposé.
// Ce format est celui des séances sauvegardées : ne pas le changer.
import { data, byName } from "./data.js";
import { preferMine } from "./progress.js";

const cfg = () => data.generator;

/** Exercice très sollicitant pour les épaules (au plus un par séance). */
export function isHeavy(id) {
  const e = byName(id);
  const h = cfg().heavy;
  return !!e && h.exceptions.indexOf(id) < 0 && (h.categories.indexOf(e.category) >= 0 || h.exercises.indexOf(id) >= 0);
}

function heavyNames() {
  return data.exercises.map((e) => e.id).filter(isHeavy);
}

/** Liste des exercices autorisés pour un sous-type (ou null si aucune restriction). */
function subOnly(pool, sub) {
  const c = cfg();
  if (pool === "sht") return sub === "a" ? c.shoulder.strength : c.shoulder.activation;
  const all = (f) => data.exercises.filter((e) => c.pools[pool].indexOf(e.category) >= 0 && f(e.id)).map((e) => e.id);
  if (pool === "dos") {
    if (sub === "h") return c.pull.horizontal;
    if (sub === "v") return all((n) => c.pull.horizontal.indexOf(n) < 0 && c.pull.passive.indexOf(n) < 0);
  }
  if (pool === "jam") {
    if (sub === "q") return c.legs.squat;
    if (sub === "c") return c.legs.hinge;
    if (sub === "m") return c.legs.calf;
  }
  if (pool === "push" && sub === "b") return all((n) => !isHeavy(n));
  return null;
}

/** Tire au hasard un exercice du pool, de niveau ≤ level, hors `used` et `exclude`. */
function pick(pool, level, used, only, exclude) {
  const c = data.exercises.filter((e) =>
    cfg().pools[pool].indexOf(e.category) >= 0 &&
    e.level <= level &&
    used.indexOf(e.id) < 0 &&
    (!only || only.indexOf(e.id) >= 0) &&
    (!exclude || exclude.indexOf(e.id) < 0));
  return c.length ? c[Math.floor(Math.random() * c.length)].id : null;
}

/**
 * Remplace l'exercice tiré par ta variante retenue de la même progression,
 * si elle respecte les règles de la place (famille, sous-type, pas de doublon, épaules).
 */
function withMine(n, pool, only, used, blockHeavy) {
  return preferMine(n, (m) => {
    const e = byName(m);
    return cfg().pools[pool].indexOf(e.category) >= 0 &&
      (!only || only.indexOf(m) >= 0) &&
      used.indexOf(m) < 0 &&
      !(blockHeavy && isHeavy(m));
  });
}

/**
 * Génère une séance.
 * @param type  clé de sessionTypes (« Full body », « Haut du corps », « Bas du corps »)
 * @param level niveau max (1 à 3)
 * @param avoid exercices à éviter si possible (séance B)
 */
export function generate(type, level, avoid) {
  const c = cfg();
  const used = avoid ? avoid.slice() : [];
  const targets = c.typeTargets[type];
  const k = { mob: 0, etr: 0 };
  const count = {};
  let heavy = 0;
  const ses = [];
  c.warmup.concat(c.sessionTypes[type], c.cooldown).forEach((p) => {
    let t = null, s = null, only = null, ex = [];
    if (p === "mob" || p === "etr") {
      t = targets[k[p]++ % targets.length];
      only = c.targets[t][p];
    } else if (c.slotPatterns[p]) {
      count[p] = count[p] || 0;
      s = c.slotPatterns[p][count[p]++] || "x";
      only = subOnly(p, s);
    }
    if (p === "push" && heavy > 0) ex = heavyNames();
    const inSession = ses.map((x) => x.n);
    let n = pick(p, level, used, only, ex) || pick(p, level, inSession, only, ex);
    if (!n && p !== "sht") n = pick(p, level, used, null, ex) || pick(p, level, used, null, []);
    // Ta variante peut revenir en séance B : on évite seulement les doublons dans la séance.
    if (n) n = withMine(n, p, only, ses.map((x) => x.n), heavy > 0 && !isHeavy(n));
    if (n) {
      used.push(n);
      ses.push({ n, p, t, s });
      if (isHeavy(n)) heavy++;
    }
  });
  return ses;
}

/** Remplace l'exercice i par un autre qui respecte les mêmes règles. Renvoie false si aucun. */
export function replaceAt(ses, i, level) {
  const it = ses[i];
  const inSession = ses.map((x) => x.n);
  const otherHeavy = ses.some((x, j) => j !== i && isHeavy(x.n));
  const only = it.s ? subOnly(it.p, it.s) : (it.t ? cfg().targets[it.t][it.p] : null);
  let n = pick(it.p, level, inSession, only, it.p === "push" && otherHeavy ? heavyNames() : []);
  if (!n) return false;
  n = withMine(n, it.p, only, inSession, otherHeavy && !isHeavy(n));
  ses[i].n = n;
  return true;
}
