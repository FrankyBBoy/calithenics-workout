// Point d'entrée : charge les données puis branche les onglets.
import { loadData } from "./data.js";
import { initLibrary } from "./library.js";
import { initPlan, renderPlan, hasSession, newSession } from "./plan.js";
import { renderGuide } from "./guide.js";

const TABS = ["t1", "t2", "t3"];

function tab(n) {
  TABS.forEach((id, i) => {
    const el = document.getElementById(id);
    const on = n === i + 1;
    el.className = "tab" + (on ? " on" : "");
    el.setAttribute("aria-selected", String(on));
    el.tabIndex = on ? 0 : -1;
  });
  document.getElementById("bar").hidden = n !== 1;
  document.getElementById("list").hidden = n !== 1;
  document.getElementById("plan").hidden = n !== 2;
  document.getElementById("guide").hidden = n !== 3;
  if (n === 2) {
    if (!hasSession()) newSession();
    renderPlan();
  }
  if (n === 3) renderGuide();
}

/** Flèches gauche/droite, Début et Fin pour passer d'un onglet à l'autre (motif ARIA « tabs »). */
function onTabKey(ev) {
  const i = TABS.indexOf(ev.target.id);
  if (i < 0) return;
  let j = null;
  if (ev.key === "ArrowRight") j = (i + 1) % TABS.length;
  else if (ev.key === "ArrowLeft") j = (i - 1 + TABS.length) % TABS.length;
  else if (ev.key === "Home") j = 0;
  else if (ev.key === "End") j = TABS.length - 1;
  if (j === null) return;
  ev.preventDefault();
  tab(j + 1);
  document.getElementById(TABS[j]).focus();
}

async function start() {
  try {
    await loadData();
  } catch (err) {
    document.getElementById("list").innerHTML = '<p class="empty">Impossible de charger les exercices. Recharge la page.</p>';
    console.error(err);
    return;
  }
  initLibrary();
  initPlan();
  TABS.forEach((id, i) => { document.getElementById(id).onclick = () => tab(i + 1); });
  document.querySelector(".tabs").addEventListener("keydown", onTabKey);
}

start();
