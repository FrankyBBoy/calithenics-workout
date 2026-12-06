// Chaînes de progression : variantes d'un exercice, de la plus facile à la plus difficile.
// Les chaînes sont dans data/progressions.json et ne font que pointer vers les `id` d'exercices.
// Une étape est soit un id, soit { main, alts } : `alts` = variantes de même niveau.
import { esc } from "./util.js";
import { data, byName, LEVELS } from "./data.js";

let index = null; // id -> [{ chain, pos, alt }]

/** Étapes normalisées d'une chaîne : [{ main, alts }]. */
function stepsOf(chain) {
  return chain.steps.map((s) => (typeof s === "string" ? { main: s, alts: [] } : { main: s.main, alts: s.alts || [] }));
}

function build() {
  index = new Map();
  (data.progressions || []).forEach((chain) => {
    const steps = stepsOf(chain);
    // Une chaîne d'une seule étape n'a rien à montrer.
    if (steps.length < 2) return;
    const c = { id: chain.id, name: chain.name, steps };
    steps.forEach((st, pos) => {
      [st.main].concat(st.alts).forEach((id, k) => {
        if (!byName(id)) { console.warn("Progression « " + chain.name + " » : exercice inconnu « " + id + " »"); return; }
        if (!index.has(id)) index.set(id, []);
        index.get(id).push({ chain: c, pos, alt: k > 0 });
      });
    });
  });
}

/** Chaînes auxquelles appartient l'exercice. */
export function placesOf(id) {
  if (!index) build();
  return index.get(id) || [];
}

/** Toutes les chaînes affichables (au moins 2 étapes). */
export function allChains() {
  if (!index) build();
  const seen = new Map();
  index.forEach((places) => places.forEach((p) => seen.set(p.chain.id, p.chain)));
  return (data.progressions || []).map((c) => seen.get(c.id)).filter(Boolean);
}

/** Variante voisine dans une chaîne : dir = -1 (plus facile) ou +1 (plus difficile). */
export function neighbor(place, dir) {
  const st = place.chain.steps[place.pos + dir];
  return st ? st.main : null;
}

function stepLabel(id, current, linkable) {
  const e = byName(id);
  if (!e) return "";
  const name = esc(e.name);
  if (current || !linkable) return '<span class="pg-name">' + name + "</span>";
  return '<button type="button" class="pg-link" data-go="' + esc(id) + '">' + name + "</button>";
}

function stepHTML(st, pos, place, cur, linkable) {
  const here = pos === place.pos;
  const shown = here ? cur : st.main; // pour une variante, la marche affiche l'exercice ouvert
  const e = byName(shown);
  let h = '<li class="pg-step' + (here ? " cur" : "") + '" value="' + (pos + 1) + '"' + (here ? ' aria-current="step"' : "") + ">" +
    '<span class="pg-row">' + stepLabel(shown, here, linkable) +
    (e ? '<span class="lvl l' + e.level + '">' + LEVELS[e.level] + "</span>" : "") + "</span>";
  if (here) {
    const others = [st.main].concat(st.alts).filter((id) => id !== cur && byName(id));
    if (others.length) {
      h += '<span class="pg-alts">' + (place.alt ? "Même niveau que : " : "Autres variantes : ") +
        others.map((id) => stepLabel(id, false, linkable)).join(", ") + "</span>";
    }
  }
  return h + "</li>";
}

function panelHTML(place, cur, linkable, hidden) {
  const steps = place.chain.steps;
  const n = steps.length;
  const from = Math.max(0, place.pos - 1);
  const to = Math.min(n - 1, place.pos + 1);
  const near = steps.slice(from, to + 1).map((st, k) => stepHTML(st, from + k, place, cur, linkable)).join("");
  let h = '<div class="pg" data-pg="' + esc(place.chain.id) + '"' + (hidden ? " hidden" : "") + ">" +
    '<p class="pg-head"><b>Progression : ' + esc(place.chain.name) + "</b> · étape " + (place.pos + 1) + " sur " + n + "</p>" +
    '<ol class="pg-steps">' + near + "</ol>";
  if (linkable) {
    const easier = neighbor(place, -1);
    const harder = neighbor(place, 1);
    const btn = (id, label, arrow, before) => id
      ? '<button type="button" class="btn pg-nav" data-go="' + esc(id) + '" aria-label="Variante ' + label.toLowerCase() + " : " + esc(byName(id).name) + '">' +
        (before ? '<span aria-hidden="true">' + arrow + " </span>" + label : label + '<span aria-hidden="true"> ' + arrow + "</span>") + "</button>"
      : '<button type="button" class="btn pg-nav" disabled>' + (before ? '<span aria-hidden="true">' + arrow + " </span>" + label : label + '<span aria-hidden="true"> ' + arrow + "</span>") + "</button>";
    h += '<div class="pg-navs">' + btn(easier, "Plus facile", "▼", true) + btn(harder, "Plus difficile", "▲", false) + "</div>";
  }
  if (n > to - from + 1) {
    h += '<details class="pg-all"><summary><span>Voir les ' + n + " étapes</span></summary>" +
      '<ol class="pg-steps">' + steps.map((st, pos) => stepHTML(st, pos, place, cur, linkable)).join("") + "</ol></details>";
  }
  return h + "</div>";
}

/**
 * Bloc « Progression » d'une fiche, ou "" si l'exercice n'est dans aucune chaîne.
 * @param linkable true : les étapes et les boutons ouvrent la fiche visée (data-go).
 */
export function ladderHTML(e, linkable) {
  const places = placesOf(e.id);
  if (!places.length) return "";
  let h = '<div class="pgs">';
  if (places.length > 1) {
    h += '<div class="pg-tabs" role="group" aria-label="Choisir la progression">' +
      places.map((p, i) => '<button type="button" class="chip' + (i ? "" : " on") + '" aria-pressed="' + (i === 0) +
        '" data-pgtab="' + esc(p.chain.id) + '">' + esc(p.chain.name) + "</button>").join("") + "</div>";
  }
  h += places.map((p, i) => panelHTML(p, e.id, linkable, i > 0)).join("");
  return h + "</div>";
}

/** Bascule entre les progressions d'un même exercice (fiches dans deux chaînes ou plus). */
export function initLadderTabs() {
  document.addEventListener("click", (ev) => {
    const b = ev.target.closest("[data-pgtab]");
    if (!b) return;
    const box = b.closest(".pgs");
    box.querySelectorAll("[data-pgtab]").forEach((x) => {
      const on = x === b;
      x.classList.toggle("on", on);
      x.setAttribute("aria-pressed", String(on));
    });
    box.querySelectorAll(".pg").forEach((p) => { p.hidden = p.dataset.pg !== b.dataset.pgtab; });
  });
}

/** Liste HTML de toutes les chaînes, pour le Guide. */
export function chainsListHTML() {
  return "<ul>" + allChains().map((c) =>
    "<li><b>" + esc(c.name) + " :</b> " + c.steps.map((st) => esc(byName(st.main).name)).join(" → ") + "</li>").join("") + "</ul>";
}
