// Onglet « Ma séance » : composer, remplacer, cocher, sauvegarder et copier une séance.
import { esc, copyText } from "./util.js";
import { data, LEVELS, byName, displayName } from "./data.js";
import { exerciseCard } from "./card.js";
import { generate, replaceAt } from "./generator.js";
import { loadSessions, saveSessions, loadCurrent, saveCurrent } from "./storage.js";
import { timerHTML, handleTimerClick } from "./timer.js";
import { placesOf, neighbor, setMine } from "./progress.js";

const planEl = document.getElementById("plan");
let ses = null;
let level = 2;
let type = "Full body";
let done = []; // index des exercices cochés

/** Mémorise la séance en cours pour la retrouver après un rechargement. */
function persist() { saveCurrent({ t: type, l: level, it: ses, done }); }

function regenerate(avoid) {
  ses = generate(type, level, avoid);
  done = [];
  persist();
}

/** Reprend la séance en cours si elle existe. */
function restore() {
  const cur = loadCurrent();
  if (!cur || !Array.isArray(cur.it) || !data.generator.sessionTypes[cur.t]) return false;
  const it = cur.it.filter((x) => byName(x.n));
  if (!it.length) return false;
  type = cur.t;
  level = cur.l;
  ses = it;
  done = Array.isArray(cur.done) ? cur.done.filter((i) => i < it.length) : [];
  return true;
}

export function hasSession() { return !!ses || restore(); }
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
      const isDone = done.indexOf(i) >= 0;
      h += '<div class="item' + (isDone ? " fait" : "") + '">' +
        '<label class="check-zone"><input type="checkbox" class="check" data-d="' + i + '"' + (isDone ? " checked" : "") +
        ' aria-label="Fait : ' + esc(e.name) + '"></label>' +
        exerciseCard(e, swapHTML(e, i), true) +
        "</div>";
    });
  });
  return h;
}

/** Boutons « Plus facile / Remplacer / Plus difficile » d'un exercice de la séance. */
function swapHTML(e, i) {
  const place = placesOf(e.id)[0];
  const replace = '<button class="btn" data-i="' + i + '" aria-label="Remplacer ' + esc(e.name) + '">↻ Remplacer</button>';
  if (!place) return '<div class="swap">' + replace + "</div>";
  const btn = (dir, label, short, arrow) => {
    const id = neighbor(place, dir);
    const t = id ? byName(id) : null;
    const text = dir < 0 ? '<span aria-hidden="true">' + arrow + " </span>" + short : short + '<span aria-hidden="true"> ' + arrow + "</span>";
    return t
      ? '<button class="btn" data-sw="' + i + '" data-to="' + esc(id) + '" data-chain="' + esc(place.chain.id) + '" aria-label="' + label + " : remplacer par " + esc(t.name) + '">' + text + "</button>"
      : '<button class="btn" disabled aria-label="' + label + ' : aucune">' + text + "</button>";
  };
  return '<div class="swap">' + btn(-1, "Plus facile", "Facile", "▼") + replace + btn(1, "Plus difficile", "Difficile", "▲") + "</div>";
}

function progressText() {
  return done.length + "/" + ses.length + " fait" + (done.length > 1 ? "s" : "");
}

export function renderPlan(msg) {
  let h = '<h2>Composer ma séance</h2>';
  h += '<details class="info"><summary><span>Comment le générateur compose la séance</span></summary><div class="body"><p>À 2 séances par semaine, un type Full body avec 2 jours de repos entre les deux est un bon point de départ. Le générateur garde l’équilibre : autant de tirage que de poussée, un tirage vertical et un horizontal, un squat et un exercice de chaîne postérieure, et au plus un exercice très sollicitant pour les épaules (dips, poirier, skills, leviers, pompes à un bras) par séance. Les séances de haut du corps incluent 2 exercices de santé des épaules.</p><p>Coche chaque exercice une fois terminé : la séance en cours et tes cases restent en mémoire si tu fermes la page.</p><p>Les boutons Facile et Difficile changent de variante et la retiennent comme « ma variante » : le générateur la proposera ensuite à la place des autres étapes de la même progression. Tu peux aussi la choisir dans la fiche avec « C’est ma variante actuelle ».</p></div></details>';
  h += '<div class="form"><label>Type <select id="pt">' +
    Object.keys(data.generator.sessionTypes).map((k) => "<option" + (k === type ? " selected" : "") + ">" + k + "</option>").join("") +
    "</select></label>";
  h += '<label>Niveau <select id="pl">' +
    [1, 2, 3].map((i) => '<option value="' + i + '"' + (i === level ? " selected" : "") + ">" + LEVELS[i] + "</option>").join("") +
    "</select></label>";
  h += '<button class="btn" id="pg"><span aria-hidden="true">🎲 </span>Générer</button></div>';
  if (ses) {
    h += sessionHTML() +
      '<div class="actions">' + timerHTML() + '<p class="sr-only" id="timer-status" role="status"></p>' +
      '<div class="actions-row"><span class="progress" id="prog">' + progressText() + '</span>' +
      '<button class="btn" id="ps">Sauvegarder</button>' +
      '<button class="btn" id="pc">Copier</button>' +
      '<button class="btn" id="pb" aria-label="Générer une séance B différente">Séance B</button></div></div>' +
      '<p class="muted" role="status">' + (msg || "") + "</p>";
  }
  const saved = loadSessions();
  h += "<h2>Mes séances sauvegardées</h2>" + (saved.length
    ? saved.map((x) => '<div class="saved"><span>' + esc(x.d) + " · " + esc(x.t) + " · " + LEVELS[x.l] +
        '</span><span><button class="btn" data-o="' + x.id + '" aria-label="Ouvrir la séance du ' + esc(x.d) + '">Ouvrir</button> <button class="btn" data-x="' + x.id + '" aria-label="Supprimer la séance du ' + esc(x.d) + '">Supprimer</button></span></div>').join("")
    : '<p class="empty">Aucune séance sauvegardée.</p>');
  planEl.innerHTML = h;
}

function cardAt(i) {
  const box = planEl.querySelector('.check[data-d="' + i + '"]');
  return box ? box.closest(".item").querySelector("details[data-ex]") : null;
}

/**
 * Redessine la séance après un changement d'exercice sans faire sauter l'écran :
 * les fiches ouvertes le restent et la rangée de boutons touchée reste à la même hauteur.
 */
function rerenderInPlace(btn, i) {
  const row = btn.closest(".swap") || btn;
  const y = row.getBoundingClientRect().top;
  const opened = [...planEl.querySelectorAll(".check")].filter((c) => {
    const d = c.closest(".item").querySelector("details[data-ex]");
    return d && d.open;
  }).map((c) => +c.dataset.d);
  const key = Math.max(0, [...row.children].indexOf(btn)); // même bouton après le changement
  renderPlan();
  opened.concat([i]).forEach((k) => { const d = cardAt(k); if (d) d.open = true; });
  const card = cardAt(i);
  const newRow = card && card.querySelector(".swap");
  if (!newRow) return;
  window.scrollBy(0, newRow.getBoundingClientRect().top - y);
  const same = newRow.children[key];
  (same && !same.disabled ? same : card.querySelector("summary")).focus({ preventScroll: true });
}

export function initPlan() {
  planEl.onchange = (ev) => {
    const t = ev.target;
    if (t.id === "pt") type = t.value;
    if (t.id === "pl") level = +t.value;
    if (t.classList.contains("check")) {
      const i = +t.dataset.d;
      done = done.filter((x) => x !== i);
      if (t.checked) done.push(i);
      t.closest(".item").classList.toggle("fait", t.checked);
      document.getElementById("prog").textContent = progressText();
      persist();
    }
  };
  planEl.onclick = (ev) => {
    const b = ev.target.closest("button");
    if (!b) return;
    if (handleTimerClick(b)) return;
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
    } else if (b.dataset.sw) {
      // Variante voisine dans la progression : seul le nom change, la place dans la séance reste.
      const i = +b.dataset.sw;
      ses[i].n = b.dataset.to;
      // Le générateur proposera cette variante la prochaine fois (pas pour les exercices de santé des épaules).
      if (ses[i].p !== "sht") setMine(b.dataset.chain, b.dataset.to);
      done = done.filter((x) => x !== i);
      persist();
      rerenderInPlace(b, i);
    } else if (b.dataset.i) {
      const i = +b.dataset.i;
      if (replaceAt(ses, i, level)) {
        done = done.filter((x) => x !== i);
        persist();
        rerenderInPlace(b, i);
      } else b.textContent = "Aucune alternative";
    } else if (b.dataset.o) {
      const f = loadSessions().filter((x) => String(x.id) === b.dataset.o)[0];
      if (f) {
        type = f.t;
        level = f.l;
        ses = f.it.filter((it) => byName(it.n));
        done = [];
        persist();
        renderPlan();
        window.scrollTo(0, 0);
      }
    } else if (b.dataset.x) {
      saveSessions(loadSessions().filter((x) => String(x.id) !== b.dataset.x));
      renderPlan();
    }
  };
}
