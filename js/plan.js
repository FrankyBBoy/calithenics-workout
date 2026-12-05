// Onglet « Ma séance » : composer, remplacer, sauvegarder et copier une séance.
import { esc, copyText } from "./util.js";
import { data, LEVELS, byName, displayName } from "./data.js";
import { exerciseCard } from "./card.js";
import { generate, replaceAt } from "./generator.js";
import { loadSessions, saveSessions } from "./storage.js";

const planEl = document.getElementById("plan");
let ses = null;
let level = 2;
let type = "Full body";

function regenerate(avoid) { ses = generate(type, level, avoid); }

export function hasSession() { return !!ses; }
export function newSession() { regenerate(); }

function sessionText() {
  let t = "Séance " + type + " – " + LEVELS[level] + "\n";
  data.generator.sections.forEach((sec) => {
    const rows = ses.filter((it) => sec.pools.indexOf(it.p) >= 0);
    if (!rows.length) return;
    t += "\n" + sec.title + "\n";
    rows.forEach((it) => {
      const e = byName(it.n);
      const rx = e ? e.prescription : "";
      t += "- " + displayName(it.n) + (rx ? " : " + rx : "") + "\n";
    });
  });
  return t;
}

function sessionHTML() {
  let h = "";
  data.generator.sections.forEach((sec) => {
    let any = false;
    ses.forEach((it, i) => {
      if (sec.pools.indexOf(it.p) < 0) return;
      const e = byName(it.n);
      if (!e) return;
      if (!any) { h += "<h2>" + sec.title + "</h2>"; any = true; }
      h += exerciseCard(e, ' <button class="btn" data-i="' + i + '" aria-label="Remplacer ' + esc(e.name) + '">↻ Remplacer</button>');
    });
  });
  return h;
}

export function renderPlan(msg) {
  let h = '<h2>Composer ma séance</h2><p class="muted">À 2 séances par semaine, un type Full body avec 2 jours de repos entre les deux est un bon point de départ. Le générateur garde l’équilibre : autant de tirage que de poussée, un tirage vertical et un horizontal, un squat et un exercice de chaîne postérieure, et au plus un exercice très sollicitant pour les épaules (dips, poirier, skills, leviers, pompes à un bras) par séance. Les séances de haut du corps incluent 2 exercices de santé des épaules.</p>';
  h += '<div class="form"><label>Type <select id="pt">' +
    Object.keys(data.generator.sessionTypes).map((k) => "<option" + (k === type ? " selected" : "") + ">" + k + "</option>").join("") +
    "</select></label>";
  h += '<label>Niveau <select id="pl">' +
    [1, 2, 3].map((i) => '<option value="' + i + '"' + (i === level ? " selected" : "") + ">" + LEVELS[i] + "</option>").join("") +
    "</select></label>";
  h += '<button class="btn" id="pg"><span aria-hidden="true">🎲 </span>Générer</button></div>';
  if (ses) {
    h += sessionHTML() +
      '<div class="form"><button class="btn" id="pb"><span aria-hidden="true">🔀 </span>Séance B différente</button><button class="btn" id="ps"><span aria-hidden="true">💾 </span>Sauvegarder</button><button class="btn" id="pc"><span aria-hidden="true">📋 </span>Copier</button></div>' +
      '<p class="muted" role="status">' + (msg || "") + "</p>";
  }
  const saved = loadSessions();
  h += "<h2>Mes séances sauvegardées</h2>" + (saved.length
    ? saved.map((x) => '<div class="saved"><span>' + esc(x.d) + " · " + esc(x.t) + " · " + LEVELS[x.l] +
        '</span><span><button class="btn" data-o="' + x.id + '" aria-label="Ouvrir la séance du ' + esc(x.d) + '">Ouvrir</button> <button class="btn" data-x="' + x.id + '" aria-label="Supprimer la séance du ' + esc(x.d) + '">Supprimer</button></span></div>').join("")
    : '<p class="empty">Aucune séance sauvegardée.</p>');
  planEl.innerHTML = h;
}

export function initPlan() {
  planEl.onchange = (ev) => {
    if (ev.target.id === "pt") type = ev.target.value;
    if (ev.target.id === "pl") level = +ev.target.value;
  };
  planEl.onclick = (ev) => {
    const b = ev.target.closest("button");
    if (!b) return;
    if (b.id === "pg") {
      regenerate();
      renderPlan();
    } else if (b.id === "ps") {
      const a = loadSessions();
      a.unshift({ id: Date.now(), d: new Date().toLocaleDateString("fr-CA"), t: type, l: level, it: ses });
      renderPlan(saveSessions(a) ? "Séance sauvegardée ✓" : "Sauvegarde impossible dans ce navigateur (navigation privée ?). Utilise « Copier ».");
    } else if (b.id === "pb") {
      regenerate(ses.map((x) => x.n));
      renderPlan("Séance B générée : elle évite les exercices de la séance A. Sauvegarde la A avant si tu veux la garder.");
    } else if (b.id === "pc") {
      copyText(sessionText(), b, () => {
        const st = planEl.querySelector('[role="status"]');
        if (st) st.textContent = "Séance copiée dans le presse-papier.";
      });
    } else if (b.dataset.i) {
      if (replaceAt(ses, +b.dataset.i, level)) renderPlan();
      else b.textContent = "Aucune alternative";
    } else if (b.dataset.o) {
      const f = loadSessions().filter((x) => String(x.id) === b.dataset.o)[0];
      if (f) {
        type = f.t;
        level = f.l;
        ses = f.it.filter((it) => byName(it.n));
        renderPlan();
      }
    } else if (b.dataset.x) {
      saveSessions(loadSessions().filter((x) => String(x.id) !== b.dataset.x));
      renderPlan();
    }
  };
}
