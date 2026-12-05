// Point d'entrée : charge les données puis branche les onglets.
import { loadData } from "./data.js";
import { initLibrary } from "./library.js";
import { initPlan, renderPlan, hasSession, newSession } from "./plan.js";
import { renderGuide } from "./guide.js";

const TABS = ["t1", "t2", "t3"];

function tab(n) {
  TABS.forEach((id, i) => { document.getElementById(id).className = "tab" + (n === i + 1 ? " on" : ""); });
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
}

start();
