// Onglet « Exercices » : recherche, filtres par catégorie et par niveau.
import { esc } from "./util.js";
import { data, displayName } from "./data.js";
import { exerciseCard } from "./card.js";

const ALL = "Tout";
let category = ALL;
let level = 0;

const qEl = document.getElementById("q");
const listEl = document.getElementById("list");
const chipsEl = document.getElementById("chips");
const levelsEl = document.getElementById("lv");
const countEl = document.getElementById("count");

function makeChips(container, labels, isOn, onPick) {
  labels.forEach((label, i) => {
    const b = document.createElement("button");
    b.className = "chip" + (isOn(label, i) ? " on" : "");
    b.setAttribute("aria-pressed", String(isOn(label, i)));
    b.textContent = label;
    b.onclick = () => {
      onPick(label, i);
      [...container.children].forEach((x, j) => {
        const on = isOn(x.textContent, j);
        x.className = "chip" + (on ? " on" : "");
        x.setAttribute("aria-pressed", String(on));
      });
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
    html += exerciseCard(e);
    n++;
  });
  listEl.innerHTML = n ? html : '<p class="empty">Aucun exercice trouvé.</p>';
  countEl.textContent = n ? n + (n > 1 ? " exercices" : " exercice") : "Aucun exercice trouvé";
}

export function initLibrary() {
  makeChips(chipsEl, [ALL, ...data.categories], (c) => c === category, (c) => { category = c; });
  makeChips(levelsEl, ["Tous niveaux", "Débutant", "Intermédiaire", "Avancé"], (_, i) => i === level, (_, i) => { level = i; });
  qEl.oninput = render;
  render();
}
