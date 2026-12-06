// Onglet « Arbre » : arbre de compétences façon jeu vidéo.
// Chaque famille (data/progressions.json → families) regroupe des chaînes de progression.
// Une chaîne qui commence par une étape déjà placée devient une branche de cette étape.
// L'état des nœuds vient de « ma variante » (clé `calis_progression`).
import { esc } from "./util.js";
import { data, byName, LEVELS } from "./data.js";
import { loadMine, saveMine } from "./storage.js";
import { openExercise, render as renderLibrary } from "./library.js";

const panel = document.getElementById("arbre");
let family = 0;
const opened = new Set(); // branches dépliées (id de chaîne), pour la durée de la visite
let sheet = null;         // <dialog> du nœud touché
let sheetKey = null;      // { chain, pos, id } affiché dans le panneau

const ICONS = {
  done: '<svg viewBox="0 0 24 24"><path d="M5 12l5 5 9-10"/></svg>',
  mine: '<svg viewBox="0 0 24 24" class="fill"><path d="M12 3l2.7 5.6 6.1.8-4.5 4.2 1.1 6.1L12 16.8 6.6 19.7l1.1-6.1L3.2 9.4l6.1-.8z"/></svg>',
  locked: '<svg viewBox="0 0 24 24"><rect x="5" y="11" width="14" height="9" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/></svg>',
};
const STATE_TEXT = { done: "franchi", mine: "ma variante", next: "prochain objectif", locked: "à venir" };

/** Chaînes de la famille, normalisées, avec leur point d'attache. */
function buildFamily(f) {
  const placed = new Map(); // id d'exercice -> { chain, pos } où le nœud est dessiné
  const chains = [];
  f.chains.forEach((cid) => {
    const raw = data.progressions.find((c) => c.id === cid);
    if (!raw) return;
    const steps = raw.steps
      .map((s) => (typeof s === "string" ? { main: s, alts: [] } : { main: s.main, alts: s.alts || [] }))
      .filter((s) => byName(s.main));
    // Dernière étape déjà dessinée : la chaîne en part comme une branche.
    let k = -1;
    steps.forEach((s, i) => { if (placed.has(s.main)) k = i; });
    if (k === steps.length - 1) return; // rien de nouveau à montrer
    const c = { id: raw.id, name: raw.name, steps, start: k + 1, parent: k >= 0 ? placed.get(steps[k].main) : null, branches: new Map() };
    if (c.parent) {
      const at = c.parent.chain.branches;
      if (!at.has(c.parent.pos)) at.set(c.parent.pos, []);
      at.get(c.parent.pos).push(c);
    }
    for (let i = c.start; i < steps.length; i++) if (!placed.has(steps[i].main)) placed.set(steps[i].main, { chain: c, pos: i });
    chains.push(c);
  });
  // Position atteinte dans chaque chaîne, d'après « ma variante ».
  // Une étape franchie dans n'importe quelle chaîne (même d'une autre famille) compte partout :
  // plus loin dans une branche = point d'attache franchi, et inversement.
  const mine = loadMine();
  const reached = new Set();
  data.progressions.forEach((raw) => {
    const m = mine[raw.id];
    if (!m) return;
    for (const s of raw.steps) {
      const main = typeof s === "string" ? s : s.main;
      reached.add(main);
      if (main === m || (s.alts || []).indexOf(m) >= 0) break;
    }
  });
  chains.forEach((c) => {
    const m = mine[c.id];
    c.own = m ? c.steps.findIndex((s) => s.main === m || s.alts.indexOf(m) >= 0) : -1;
    c.mineId = c.own >= 0 ? m : null;
    c.eff = c.own;
    c.steps.forEach((s, i) => { if (reached.has(s.main)) c.eff = Math.max(c.eff, i); });
  });
  return chains;
}

function stateOf(c, i) {
  if (i === c.own) return "mine";
  if (i <= c.eff) return "done";
  if (i === c.eff + 1) return "next";
  return "locked";
}

function nodeHTML(c, i) {
  const st = c.steps[i];
  const e = byName(st.main);
  const s = stateOf(c, i);
  let tag = "";
  if (s === "mine") tag = "★ Ma variante" + (c.mineId !== st.main ? " : " + esc(byName(c.mineId).name) : "");
  else if (s === "next") tag = "Prochain objectif";
  const dot = ICONS[s] || '<span class="tn-target"></span>';
  return '<li class="tn s-' + s + '"><button type="button" class="tn-btn" data-node="' + esc(c.id) + '" data-pos="' + i + '">' +
    '<span class="tn-dot" aria-hidden="true">' + dot + "</span>" +
    '<span class="tn-txt"><span class="tn-name">' + esc(e.name) + "</span>" +
    '<span class="tn-meta"><span class="lvl l' + e.level + '">' + LEVELS[e.level] + "</span>" +
    (tag ? '<span class="tn-tag">' + tag + "</span>" : '<span class="sr-only">' + STATE_TEXT[s] + "</span>") +
    "</span></span></button></li>" + (c.branches.get(i) || []).map(branchHTML).join("");
}

function nodesHTML(c) {
  let h = "";
  for (let i = c.start; i < c.steps.length; i++) h += nodeHTML(c, i);
  return h;
}

/** Résumé d'une branche repliée : où tu en es. */
function branchHint(c) {
  if (c.own >= c.start) return "★ " + byName(c.mineId).name;
  if (c.eff >= c.steps.length - 1) return "Terminée";
  if (c.eff + 1 >= c.start) return "Prochain : " + byName(c.steps[c.eff + 1].main).name;
  return "Part de : " + byName(c.steps[c.start - 1].main).name;
}

function branchHTML(c) {
  const open = opened.has(c.id);
  const n = c.steps.length - c.start;
  const reached = c.eff >= c.start - 1;
  return '<li class="tb' + (reached ? " reached" : "") + '"><button type="button" class="tb-head" data-branch="' + esc(c.id) + '" aria-expanded="' + open + '">' +
    '<span class="tb-title">Branche · ' + esc(c.name) + '<small>' + n + (n > 1 ? " étapes" : " étape") + "</small></span>" +
    '<span class="tb-hint">' + esc(branchHint(c)) + "</span>" +
    '<span class="tb-chev" aria-hidden="true"></span></button>' +
    '<ol class="tree"' + (open ? "" : " hidden") + ">" + nodesHTML(c) + "</ol></li>";
}

export function renderTree() {
  const fams = data.families;
  if (!fams.length) { panel.innerHTML = '<p class="empty">Aucune progression.</p>'; return; }
  const chains = buildFamily(fams[family]);
  let total = 0, done = 0;
  chains.forEach((c) => {
    for (let i = c.start; i < c.steps.length; i++) {
      total++;
      const s = stateOf(c, i);
      if (s === "done" || s === "mine") done++;
    }
  });
  const pct = total ? Math.round((done * 100) / total) : 0;
  let h = '<div class="chips tr-fams" role="group" aria-label="Famille">' +
    fams.map((f, i) => '<button type="button" class="chip' + (i === family ? " on" : "") + '" aria-pressed="' + (i === family) + '" data-fam="' + i + '">' + esc(f.name) + "</button>").join("") + "</div>" +
    '<div class="tr-sum"><p><b>' + esc(fams[family].name) + " : " + done + " étape" + (done > 1 ? "s" : "") + " franchie" + (done > 1 ? "s" : "") + " sur " + total + "</b><span>" + pct + " %</span></p>" +
    '<div class="tr-bar" role="progressbar" aria-label="Étapes franchies" aria-valuemin="0" aria-valuemax="' + total + '" aria-valuenow="' + done + '"><span style="width:' + pct + '%"></span></div>' +
    '<p class="tr-legend" aria-hidden="true"><span class="lg-done">Franchi</span><span class="lg-mine">Ma variante</span><span class="lg-next">Prochain objectif</span><span class="lg-locked">À venir</span></p></div>' +
    '<p class="muted">Du plus facile (en haut) au plus difficile. Touche une étape pour la voir ou la choisir comme ta variante.</p>';
  chains.filter((c) => !c.parent).forEach((c) => {
    h += "<h2>" + esc(c.name) + '</h2><ol class="tree">' + nodesHTML(c) + "</ol>";
  });
  panel.innerHTML = h;
  panel._chains = chains;
}

/* ---------- Panneau d'un nœud ---------- */

function chainById(id) {
  return (panel._chains || []).find((c) => c.id === id) || null;
}

function linkBtn(c, pos) {
  const e = byName(c.steps[pos].main);
  return '<button type="button" class="pg-link" data-node="' + esc(c.id) + '" data-pos="' + pos + '">' + esc(e.name) + "</button>";
}

function sheetHTML() {
  const c = chainById(sheetKey.chain);
  const pos = sheetKey.pos;
  const st = c.steps[pos];
  const id = sheetKey.id;
  const e = byName(id);
  const s = c.mineId === id ? "mine" : stateOf(c, pos);
  const pinned = c.mineId === id;
  const after = [];
  if (pos + 1 < c.steps.length) after.push(linkBtn(c, pos + 1));
  (c.branches.get(pos) || []).forEach((b) => after.push(linkBtn(b, b.start)));
  const same = [st.main].concat(st.alts).filter((x) => x !== id && byName(x));
  const row = (label, body) => body ? "<div><dt>" + label + "</dt><dd>" + body + "</dd></div>" : "";
  return '<div class="sh-grip" aria-hidden="true"></div>' +
    '<div class="sh-top"><div><h2 id="sh-title">' + esc(e.name) + "</h2>" +
    (e.nameEn ? '<p class="sh-en" lang="en">' + esc(e.nameEn) + "</p>" : "") +
    '<p class="sh-pos">' + esc(c.name) + " · étape " + (pos + 1) + " sur " + c.steps.length + "</p></div>" +
    '<span class="lvl l' + e.level + '">' + LEVELS[e.level] + "</span></div>" +
    '<p class="sh-state s-' + s + '">' + (s === "mine" ? "★ C’est ta variante actuelle" : s === "done" ? "✓ Étape franchie" : s === "next" ? "Prochain objectif" : "À venir") + "</p>" +
    '<dl class="sh-info">' +
    row("Vient après", pos > 0 ? linkBtn(c, pos - 1) : "") +
    row("Débloque", after.join(" · ")) +
    row("Même niveau", same.map((x) => '<button type="button" class="pg-link" data-alt="' + esc(x) + '">' + esc(byName(x).name) + "</button>").join(", ")) +
    row("Séries suggérées", e.prescription ? esc(e.prescription) : "") +
    "</dl>" +
    '<div class="sh-actions">' +
    '<button type="button" class="btn sh-main" data-fiche="' + esc(id) + '">Voir la fiche complète</button>' +
    '<button type="button" class="btn pg-pin" data-mine aria-pressed="' + pinned + '">' + (pinned ? "★ C’est ma variante actuelle" : "☆ C’est ma variante actuelle") + "</button>" +
    '<button type="button" class="btn" data-close>Fermer</button></div>';
}

function showSheet(chain, pos, id) {
  sheetKey = { chain, pos, id };
  sheet.innerHTML = sheetHTML();
  if (!sheet.open) sheet.showModal();
  sheet.scrollTop = 0;
  sheet.querySelector("h2").focus();
}

function focusNode(key) {
  const b = panel.querySelector('[data-node="' + CSS.escape(key.chain) + '"][data-pos="' + key.pos + '"]');
  if (b) b.focus();
}

export function initTree() {
  sheet = document.createElement("dialog");
  sheet.className = "sheet";
  sheet.setAttribute("aria-labelledby", "sh-title");
  document.body.appendChild(sheet);

  panel.addEventListener("click", (ev) => {
    const fam = ev.target.closest("[data-fam]");
    if (fam) { family = +fam.dataset.fam; renderTree(); panel.querySelector('[data-fam="' + family + '"]').focus(); return; }
    const br = ev.target.closest("[data-branch]");
    if (br) {
      const open = br.getAttribute("aria-expanded") !== "true";
      if (open) opened.add(br.dataset.branch); else opened.delete(br.dataset.branch);
      br.setAttribute("aria-expanded", String(open));
      br.nextElementSibling.hidden = !open;
      return;
    }
    const node = ev.target.closest("[data-node]");
    if (node) {
      const c = chainById(node.dataset.node);
      const pos = +node.dataset.pos;
      showSheet(c.id, pos, c.mineId && c.own === pos ? c.mineId : c.steps[pos].main);
    }
  });

  sheet.addEventListener("click", (ev) => {
    if (ev.target === sheet) { sheet.close(); return; } // toucher le fond assombri
    if (ev.target.closest("[data-close]")) { sheet.close(); return; }
    const node = ev.target.closest("[data-node]");
    if (node) {
      const c = chainById(node.dataset.node);
      const pos = +node.dataset.pos;
      // Ouvre la branche qui contient ce nœud pour le retrouver à la fermeture.
      if (c.parent) opened.add(c.id);
      showSheet(c.id, pos, c.steps[pos].main);
      return;
    }
    const alt = ev.target.closest("[data-alt]");
    if (alt) { showSheet(sheetKey.chain, sheetKey.pos, alt.dataset.alt); return; }
    if (ev.target.closest("[data-mine]")) {
      const c = chainById(sheetKey.chain);
      saveMine(c.id, c.mineId === sheetKey.id ? null : sheetKey.id);
      renderTree();
      renderLibrary(); // met à jour « Ma variante » dans les fiches
      sheet.innerHTML = sheetHTML();
      sheet.querySelector("[data-mine]").focus();
      return;
    }
    const fiche = ev.target.closest("[data-fiche]");
    if (fiche) {
      const id = fiche.dataset.fiche;
      sheet.close();
      window.addEventListener("hashchange", () => openExercise(id), { once: true });
      location.hash = "exercices";
    }
  });

  sheet.addEventListener("close", () => {
    if (location.hash !== "#arbre" || !sheetKey) return;
    renderTree();
    focusNode(sheetKey);
  });
}
