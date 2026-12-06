// Tableau « par objectif » affiché dans les fiches d'exercices.

const PROFILES = {
  // exercices dynamiques (répétitions)
  dyn: [["Force", "4–5 × 3–6", "2–3 min"], ["Hypertrophie", "3–4 × 8–12", "60–90 s"], ["Endurance", "2–3 × 15–25", "30–60 s"]],
  // tenues isométriques (secondes)
  iso: [["Force", "4–5 × 5–15 s", "2 min"], ["Hypertrophie", "3–4 × 15–30 s", "60–90 s"], ["Endurance", "2–3 × 30–60 s", "30–60 s"]],
  // skills, leviers, muscle-ups
  sk: [["Force", "5 × 1–3 reps ou 5–10 s", "2–3 min"], ["Hypertrophie", "3–4 × 3–6 reps ou 10–20 s*", "90 s"], ["Endurance", "2–3 × 6–10 reps ou 20–40 s*", "60 s"]],
};

const NO_PROFILE = /^(Échauffement|Mobilité|Étirements|Santé des épaules)$/;
const SKILL_CATEGORIES = ["Skills", "Leviers", "Muscle-ups"];

/** HTML du tableau par objectif, ou "" pour l'échauffement, la mobilité, etc. */
export function profileHTML(e) {
  const c = e.category;
  if (NO_PROFILE.test(c)) return "";
  const rx = e.prescription || "";
  const kind = SKILL_CATEGORIES.includes(c) ? "sk" : (/ s( |$)/.test(rx) ? "iso" : "dyn");
  let unit = (rx.match(/par (jambe|côté)/) || [""])[0];
  unit = unit ? " " + unit : "";
  const rows = PROFILES[kind]
    .map((x) => "<tr><td>" + x[0] + "</td><td>" + x[1] + (kind === "dyn" ? unit : "") + "</td><td>" + x[2] + "</td></tr>")
    .join("");
  const note = kind === "sk"
    ? "* Pour ces deux objectifs, choisis une variante plus facile."
    : "Sous la fourchette 3 séances de suite : variante plus facile. Haut de la fourchette 2 séances de suite : variante plus difficile.";
  return '<div class="tw"><table class="prof"><tr><th scope="col">Objectif</th><th scope="col">Séries × reps</th><th scope="col">Repos</th></tr>' +
    rows + '</table></div><p class="muted">' + note + "</p>";
}
