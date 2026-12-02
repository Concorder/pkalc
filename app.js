export const TYPES = ["Normal", "Fire", "Water", "Grass", "Electric", "Ice", "Fighting", "Poison", "Ground", "Flying", "Psychic", "Bug", "Rock", "Ghost", "Dragon", "Dark", "Steel", "Fairy"];

// Each entry lists the defending types that take 2×, ½×, or 0× damage.
const MATCHUPS = {
  Normal:   {strong: [], weak: ["Rock", "Steel"], immune: ["Ghost"]},
  Fire:     {strong: ["Grass", "Ice", "Bug", "Steel"], weak: ["Fire", "Water", "Rock", "Dragon"], immune: []},
  Water:    {strong: ["Fire", "Ground", "Rock"], weak: ["Water", "Grass", "Dragon"], immune: []},
  Grass:    {strong: ["Water", "Ground", "Rock"], weak: ["Fire", "Grass", "Poison", "Flying", "Bug", "Dragon", "Steel"], immune: []},
  Electric: {strong: ["Water", "Flying"], weak: ["Grass", "Electric", "Dragon"], immune: ["Ground"]},
  Ice:      {strong: ["Grass", "Ground", "Flying", "Dragon"], weak: ["Fire", "Water", "Ice", "Steel"], immune: []},
  Fighting: {strong: ["Normal", "Ice", "Rock", "Dark", "Steel"], weak: ["Poison", "Flying", "Psychic", "Bug", "Fairy"], immune: ["Ghost"]},
  Poison:   {strong: ["Grass", "Fairy"], weak: ["Poison", "Ground", "Rock", "Ghost"], immune: ["Steel"]},
  Ground:   {strong: ["Fire", "Electric", "Poison", "Rock", "Steel"], weak: ["Grass", "Bug"], immune: ["Flying"]},
  Flying:   {strong: ["Grass", "Fighting", "Bug"], weak: ["Electric", "Rock", "Steel"], immune: []},
  Psychic:  {strong: ["Fighting", "Poison"], weak: ["Psychic", "Steel"], immune: ["Dark"]},
  Bug:      {strong: ["Grass", "Psychic", "Dark"], weak: ["Fire", "Fighting", "Poison", "Flying", "Ghost", "Steel", "Fairy"], immune: []},
  Rock:     {strong: ["Fire", "Ice", "Flying", "Bug"], weak: ["Fighting", "Ground", "Steel"], immune: []},
  Ghost:    {strong: ["Psychic", "Ghost"], weak: ["Dark"], immune: ["Normal"]},
  Dragon:   {strong: ["Dragon"], weak: ["Steel"], immune: ["Fairy"]},
  Dark:     {strong: ["Psychic", "Ghost"], weak: ["Fighting", "Dark", "Fairy"], immune: []},
  Steel:    {strong: ["Ice", "Rock", "Fairy"], weak: ["Fire", "Water", "Electric", "Steel"], immune: []},
  Fairy:    {strong: ["Fighting", "Dragon", "Dark"], weak: ["Fire", "Poison", "Steel"], immune: []}
};

export function effectiveness(attacker, defenders) {
  if (!TYPES.includes(attacker) || defenders.some(type => !TYPES.includes(type))) throw new Error("Unknown type");
  return defenders.reduce((value, defender) => {
    const {strong, weak, immune} = MATCHUPS[attacker];
    return value * (immune.includes(defender) ? 0 : strong.includes(defender) ? 2 : weak.includes(defender) ? 0.5 : 1);
  }, 1);
}

const state = {mode: "attack", selected: []};
const $ = id => document.getElementById(id);
const format = value => `${({0.5:"½",0.25:"¼",0.125:"⅛",0.0625:"1/16"})[value] ?? value}×`;
const typeClass = type => `type-${type.toLowerCase()}`;
const TYPE_ICONS = {Normal:"●",Fire:"♨",Water:"💧",Grass:"❀",Electric:"⚡",Ice:"❄",Fighting:"✊",Poison:"☠",Ground:"◭",Flying:"✧",Psychic:"◉",Bug:"✿",Rock:"◆",Ghost:"◕",Dragon:"♜",Dark:"☾",Steel:"⚙",Fairy:"✦"};

// When facing two attack types, a defender must survive the stronger hit.
export function incomingDamage(attackers, defender) {
  if (!attackers.length) return 1;
  return Math.max(...attackers.map(attacker => effectiveness(attacker, [defender])));
}

export function coveredTypes(attackers) {
  return TYPES.filter(defender => attackers.some(attacker => effectiveness(attacker, [defender]) > 1));
}

export function coverageGain(attackers, candidate) {
  const covered = new Set(coveredTypes(attackers));
  return coveredTypes([...attackers, candidate]).filter(type => !covered.has(type)).length;
}

export function resistedTargets(attackers) {
  return attackers.length ? TYPES.filter(defender => incomingDamage(attackers, defender) < 1) : [];
}

export function resistanceCoverage(attackers, candidate) {
  return resistedTargets(attackers).filter(defender => effectiveness(candidate, [defender]) > 1).length;
}

export function coverageSuggestions(attackers) {
  return TYPES.filter(type => !attackers.includes(type)).sort((a, b) =>
    resistanceCoverage(attackers, b) - resistanceCoverage(attackers, a) ||
    coverageGain(attackers, b) - coverageGain(attackers, a) ||
    TYPES.indexOf(a) - TYPES.indexOf(b));
}

function choose(type) {
  if (state.selected.includes(type)) state.selected = state.selected.filter(item => item !== type);
  else if (state.selected.length === (state.mode === "defence" ? 2 : 4)) state.selected = [...state.selected.slice(1), type];
  else state.selected = [...state.selected, type];
  render();
  $("type-chart").parentElement.scrollLeft = 0;
}

function renderShortcuts() {
  const group = $("type-shortcuts");
  group.setAttribute("aria-label", state.mode === "attack" ? "Select defending types" : "Select attacking types");
  group.replaceChildren();
  for (const type of TYPES) {
    const button = document.createElement("button");
    button.type = "button";
    button.className = `type-shortcut ${typeClass(type)}${state.selected.includes(type) ? " selected" : ""}`;
    button.setAttribute("aria-label", type);
    button.setAttribute("aria-pressed", String(state.selected.includes(type)));
    button.title = type;
    const icon = document.createElement("span");
    icon.className = "shortcut-icon";
    icon.setAttribute("aria-hidden", "true");
    icon.textContent = TYPE_ICONS[type];
    const name = document.createElement("span");
    name.className = "shortcut-name";
    name.textContent = type;
    button.append(icon, name);
    button.addEventListener("click", () => choose(type));
    group.append(button);
  }
}

function createCell(className, text, role, label) {
  const cell = document.createElement("div");
  cell.className = className;
  cell.setAttribute("role", role);
  if (label) cell.setAttribute("aria-label", label);
  if (text) cell.textContent = text;
  return cell;
}

function renderChart() {
  const chart = $("type-chart");
  chart.replaceChildren();
  const chosen = state.selected;
  const attackMode = state.mode === "attack";
  const coverageMode = state.mode === "coverage";
  const covered = coverageMode ? new Set(coveredTypes(chosen)) : null;
  const resisted = coverageMode ? new Set(resistedTargets(chosen)) : null;
  const defenders = [...TYPES].sort((a, b) => chosen.length
    ? attackMode ? Number(chosen.includes(b)) - Number(chosen.includes(a)) || TYPES.indexOf(a) - TYPES.indexOf(b)
      : coverageMode ? Number(resisted.has(b)) - Number(resisted.has(a)) || Number(covered.has(a)) - Number(covered.has(b)) || TYPES.indexOf(a) - TYPES.indexOf(b)
        : incomingDamage(chosen, a) - incomingDamage(chosen, b) || TYPES.indexOf(a) - TYPES.indexOf(b)
    : TYPES.indexOf(a) - TYPES.indexOf(b));
  const attackers = coverageMode ? [...chosen, ...coverageSuggestions(chosen)] : [...TYPES].sort((a, b) => chosen.length
    ? attackMode ? effectiveness(b, chosen) - effectiveness(a, chosen) || TYPES.indexOf(a) - TYPES.indexOf(b)
      : Number(chosen.includes(b)) - Number(chosen.includes(a)) || TYPES.indexOf(a) - TYPES.indexOf(b)
    : TYPES.indexOf(a) - TYPES.indexOf(b));
  const corner = createCell("corner", "", "columnheader", "Attacker rows, defender columns");
  corner.innerHTML = '<span class="corner-defender">DEFENCE →</span><span class="corner-attacker">↓ ATTACK</span>';
  chart.append(corner);
  for (const defender of defenders) {
    const score = !attackMode && !coverageMode && chosen.length ? incomingDamage(chosen, defender) : null;
    const cell = createCell(`column-header ${typeClass(defender)}${attackMode && chosen.includes(defender) ? " chosen" : ""}${score !== null && score > 1 || coverageMode && covered.has(defender) ? " faded" : ""}`, "", "columnheader", `${defender} defender${score === null ? "" : `, takes up to ${format(score)}`}${coverageMode && covered.has(defender) ? ", already covered" : ""}`);
    const button = document.createElement("button");
    button.type = "button";
    button.className = "header-button";
    button.textContent = defender;
    button.disabled = !attackMode;
    button.setAttribute("aria-label", `${defender} defender${attackMode ? chosen.includes(defender) ? ", selected" : ", select" : ""}`);
    if (attackMode) button.addEventListener("click", () => choose(defender));
    cell.append(button);
    chart.append(cell);
  }
  for (const attacker of attackers) {
    const score = attackMode && chosen.length ? effectiveness(attacker, chosen) : null;
    const gain = coverageMode && !chosen.includes(attacker) ? coverageGain(chosen, attacker) : null;
    const priority = gain === null ? null : resistanceCoverage(chosen, attacker);
    const faded = attackMode && chosen.length && score < 1;
    const row = createCell(`chart-row${faded ? " faded" : ""}`, "", "row");
    const label = createCell(`row-header ${typeClass(attacker)}${!attackMode && chosen.includes(attacker) ? " chosen" : ""}`, "", "rowheader", `${attacker} attack${score === null ? "" : `, ${format(score)} against selected types`}${gain === null ? "" : `, covers ${priority} resisted and ${gain} new types`}`);
    const button = document.createElement("button");
    button.type = "button";
    button.className = "header-button";
    button.textContent = attacker;
    button.disabled = attackMode;
    button.setAttribute("aria-label", `${attacker} attack${!attackMode ? chosen.includes(attacker) ? ", selected" : ", select" : ""}`);
    if (!attackMode) button.addEventListener("click", () => choose(attacker));
    label.append(button);
    if (score !== null || coverageMode) {
      const scoreBadge = document.createElement("span");
      scoreBadge.className = "score-badge";
      scoreBadge.textContent = coverageMode ? gain === null ? "✓" : priority ? `R${priority}` : `+${gain}` : format(score);
      label.append(scoreBadge);
    }
    row.append(label);
    for (const defender of defenders) {
      const value = effectiveness(attacker, [defender]);
      const shown = value === 1 ? "" : value === 0 ? "0" : value === 0.5 ? "½" : "2";
      const tone = value === 2 ? "super" : value === 0.5 ? "resisted" : value === 0 ? "immune" : "neutral";
      row.append(createCell(`matchup ${tone}${attackMode && chosen.includes(defender) ? " focus-column" : ""}${!attackMode && !coverageMode && chosen.length && incomingDamage(chosen, defender) > 1 || coverageMode && covered.has(defender) ? " faded" : ""}`, shown, "cell", `${attacker} against ${defender}: ${format(value)}`));
    }
    chart.append(row);
  }
  const ranked = attackMode ? attackers : coverageMode ? coverageSuggestions(chosen) : defenders;
  const strip = $("result-strip");
  strip.replaceChildren();
  if (coverageMode) {
    const total = document.createElement("span");
    total.className = "coverage-total";
    total.textContent = `${resisted.size} resisted · ${covered.size}/18 covered`;
    strip.append(total);
  }
  if (chosen.length || coverageMode) for (const type of ranked.slice(0, coverageMode ? ranked.length : 6)) {
    const chip = document.createElement(coverageMode ? "button" : "span");
    chip.className = `result-chip ${typeClass(type)}`;
    chip.textContent = coverageMode ? `${type} ${resistanceCoverage(chosen, type) ? `R${resistanceCoverage(chosen, type)} · ` : ""}+${coverageGain(chosen, type)}` : `${type} ${format(attackMode ? effectiveness(type, chosen) : incomingDamage(chosen, type))}`;
    if (coverageMode) {
      chip.type = "button";
      chip.setAttribute("aria-label", `Add ${type}, covers ${resistanceCoverage(chosen, type)} resisted and ${coverageGain(chosen, type)} new types`);
      chip.addEventListener("click", () => choose(type));
    }
    strip.append(chip);
  }
}

function render() {
  const attack = state.mode === "attack";
  const coverage = state.mode === "coverage";
  for (const tab of document.querySelectorAll(".tab")) {
    const active = tab.dataset.mode === state.mode;
    tab.classList.toggle("active", active);
    tab.setAttribute("aria-selected", String(active));
  }
  $("chart-title").textContent = attack ? "Attack" : coverage ? "Coverage" : "Defence";
  $("chart-description").textContent = attack ? "Pick defending types · up to 4" : coverage ? "Pick attack types · up to 4 · R = resisted" : "Pick attack types · up to 2";
  renderShortcuts();
  renderChart();
}

if (typeof document !== "undefined") {
  document.querySelectorAll(".tab").forEach(tab => tab.addEventListener("click", () => {
    state.mode = tab.dataset.mode;
    state.selected = [];
    render();
  }));
  $("clear-button").addEventListener("click", () => { state.selected = []; render(); });
  render();
}
