// Onglet « Exercices » : recherche, filtres par catégorie et par niveau.
import { esc } from "./util.js";
import { data, displayName } from "./data.js";
import { exerciseCard } from "./card.js";
import { showChain } from "./progress.js";

const ALL = "Tout";
let category = ALL;
let level = 0;

const qEl = document.getElementById("q");
const listEl = document.getElementById("list");
const chipsEl = document.getElementById("chips");
const levelsEl = document.getElementById("lv");
const countEl = document.getElementById("count");

const syncs = []; // met à jour l'état des puces (après un changement de filtre par le code)

function makeChips(container, labels, isOn, onPick) {
  const sync = () => [...container.children].forEach((x, j) => {
    const on = isOn(x.textContent, j);
    x.className = "chip" + (on ? " on" : "");
    x.setAttribute("aria-pressed", String(on));
  });
  syncs.push(sync);
  labels.forEach((label, i) => {
    const b = document.createElement("button");
    b.className = "chip" + (isOn(label, i) ? " on" : "");
    b.setAttribute("aria-pressed", String(isOn(label, i)));
    b.textContent = label;
    b.onclick = () => {
      onPick(label, i);
      sync();
      render();
    };
    container.appendChild(b);
  });
}

export function render() {
  const q = qEl.value.trim().toLowerCase();
  let html = "", last = "", n = 0;
  data.exercises.forEach((e) => {
    if (category !== ALL && e.category !== category) return;
    if (level && e.level !== level) return;
    if (q && (e.id + " " + displayName(e.id) + " " + e.description).toLowerCase().indexOf(q) < 0) return;
    if (e.category !== last) { html += "<h2>" + esc(e.category) + "</h2>"; last = e.category; }
    html += exerciseCard(e, "", false, true);
    n++;
  });
  listEl.innerHTML = n ? html : '<p class="empty">Aucun exercice trouvé.</p>';
  countEl.textContent = n ? n + (n > 1 ? " exercices" : " exercice") : "Aucun exercice trouvé";
}

function cardOf(id) {
  return [...listEl.querySelectorAll("details[data-ex]")].filter((d) => d.dataset.ex === id)[0] || null;
}

/**
 * Ouvre la fiche d'un exercice et la fait défiler sous la barre de recherche.
 * Retire les filtres si la fiche est masquée.
 * @param fromId fiche de départ : crée une entrée d'historique pour que Retour y revienne.
 * @param anchor { chain, y, dir } : garde les boutons Plus facile / Plus difficile de cette
 *   progression à la même hauteur d'écran (y), pour enchaîner sans chercher l'exercice.
 */
export function openExercise(id, fromId, anchor) {
  let el = cardOf(id);
  if (!el) {
    category = ALL;
    level = 0;
    qEl.value = "";
    syncs.forEach((f) => f());
    render();
    el = cardOf(id);
  }
  if (!el) return;
  if (fromId) {
    const from = cardOf(fromId);
    if (from) from.open = false;
    history.replaceState({ ex: fromId }, "");
    history.pushState({ ex: id }, "");
  }
  el.open = true;
  const panel = anchor ? el.querySelector('.pg[data-pg="' + CSS.escape(anchor.chain) + '"]') : null;
  const navs = panel && panel.querySelector(".pg-navs");
  if (navs) {
    showChain(panel.closest(".pgs"), anchor.chain);
    window.scrollBy(0, navs.getBoundingClientRect().top - anchor.y);
    const same = navs.children[anchor.dir];
    (same && !same.disabled ? same : el.querySelector("summary")).focus({ preventScroll: true });
    return;
  }
  const top = el.getBoundingClientRect().top + window.scrollY - document.getElementById("bar").offsetHeight - 8;
  window.scrollTo(0, Math.max(0, top));
  el.querySelector("summary").focus({ preventScroll: true });
}

export function initLibrary() {
  // Étapes et boutons « Plus facile / Plus difficile » des progressions.
  listEl.addEventListener("click", (ev) => {
    const b = ev.target.closest("[data-go]");
    if (!b) return;
    const pg = b.closest(".pg");
    const navs = pg && pg.querySelector(".pg-navs");
    const anchor = navs ? { chain: pg.dataset.pg, y: navs.getBoundingClientRect().top, dir: Math.max(0, [...navs.children].indexOf(b)) } : null;
    openExercise(b.dataset.go, b.closest("details[data-ex]").dataset.ex, anchor);
  });
  // Bouton Retour : revient à la fiche précédente.
  window.addEventListener("popstate", (ev) => {
    if (!ev.state || !ev.state.ex || listEl.hidden) return;
    listEl.querySelectorAll("details[data-ex][open]").forEach((d) => { d.open = false; });
    openExercise(ev.state.ex);
  });
  makeChips(chipsEl, [ALL, ...data.categories], (c) => c === category, (c) => { category = c; });
  makeChips(levelsEl, ["Tous niveaux", "Débutant", "Intermédiaire", "Avancé"], (_, i) => i === level, (_, i) => { level = i; });
  qEl.oninput = render;
  render();
}
