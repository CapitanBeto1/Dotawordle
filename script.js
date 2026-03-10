// ─── STATE ───────────────────────────────────────────────────────────────────
const MAX_GUESSES = 8;

let targetHero = null;
let guessedHeroes = [];   // names already guessed (to avoid repeats)
let gameOver = false;
let selectedIndex = -1;   // for keyboard navigation in autocomplete

// ─── INIT ────────────────────────────────────────────────────────────────────
function init() {
  targetHero = HEROES[Math.floor(Math.random() * HEROES.length)];
  // DEV: uncomment to see answer in console
  console.log("🎯 Target:", targetHero.name);
}

// ─── AUTOCOMPLETE ────────────────────────────────────────────────────────────
const heroInput = document.getElementById("heroInput");
const autocompleteList = document.getElementById("autocompleteList");

heroInput.addEventListener("input", () => {
  const query = heroInput.value.trim().toLowerCase();
  selectedIndex = -1;

  if (!query) {
    hideAutocomplete();
    return;
  }

  const matches = HEROES.filter(h =>
    h.name.toLowerCase().includes(query) && !guessedHeroes.includes(h.name)
  );

  if (matches.length === 0) {
    hideAutocomplete();
    return;
  }

  autocompleteList.innerHTML = "";
  matches.forEach((hero, i) => {
    const li = document.createElement("li");
    li.innerHTML = `<img src="${hero.image}" alt="${hero.name}" /><span>${hero.name}</span>`;
    li.addEventListener("mousedown", () => selectHero(hero.name));
    autocompleteList.appendChild(li);
  });

  autocompleteList.classList.remove("hidden");
});

heroInput.addEventListener("keydown", (e) => {
  const items = autocompleteList.querySelectorAll("li");
  if (!items.length) return;

  if (e.key === "ArrowDown") {
    e.preventDefault();
    selectedIndex = Math.min(selectedIndex + 1, items.length - 1);
    updateActiveItem(items);
  } else if (e.key === "ArrowUp") {
    e.preventDefault();
    selectedIndex = Math.max(selectedIndex - 1, 0);
    updateActiveItem(items);
  } else if (e.key === "Enter") {
    e.preventDefault();
    if (selectedIndex >= 0) {
      items[selectedIndex].dispatchEvent(new Event("mousedown"));
    } else {
      submitGuess();
    }
  }
});

function updateActiveItem(items) {
  items.forEach((li, i) => li.classList.toggle("active", i === selectedIndex));
}

function selectHero(name) {
  heroInput.value = name;
  hideAutocomplete();
}

function hideAutocomplete() {
  autocompleteList.innerHTML = "";
  autocompleteList.classList.add("hidden");
}

document.addEventListener("click", (e) => {
  if (!e.target.closest("#searchBox") && !e.target.closest("#autocompleteList")) {
    hideAutocomplete();
  }
});

// ─── GUESS ───────────────────────────────────────────────────────────────────
document.getElementById("guessBtn").addEventListener("click", submitGuess);

function submitGuess() {
  if (gameOver) return;

  const input = heroInput.value.trim();
  const hero = HEROES.find(h => h.name.toLowerCase() === input.toLowerCase());

  if (!hero) {
    shakeInput();
    return;
  }

  if (guessedHeroes.includes(hero.name)) {
    shakeInput();
    return;
  }

  guessedHeroes.push(hero.name);
  heroInput.value = "";
  hideAutocomplete();

  renderGuessRow(hero);

  if (hero.name === targetHero.name) {
    endGame(true);
  } else if (guessedHeroes.length >= MAX_GUESSES) {
    endGame(false);
  }
}

function shakeInput() {
  heroInput.classList.add("shake");
  heroInput.addEventListener("animationend", () => heroInput.classList.remove("shake"), { once: true });
}

// ─── RENDER ROW ──────────────────────────────────────────────────────────────
function renderGuessRow(hero) {
  const grid = document.getElementById("guessGrid");
  const row = document.createElement("div");
  row.classList.add("grid-row");

  const cols = [
    buildHeroCell(hero),
    buildCell(hero.attribute,   compareSimple(hero.attribute,   targetHero.attribute)),
    buildCell(hero.attackType,  compareSimple(hero.attackType,  targetHero.attackType)),
    buildCell(hero.gender,      compareSimple(hero.gender,      targetHero.gender)),
    buildRolesCell(hero.roles,  targetHero.roles),
    buildComplexityCell(hero.complexity, targetHero.complexity),
  ];

  cols.forEach(col => row.appendChild(col));
  grid.prepend(row);       // newest guess at top

  // stagger animation
  cols.forEach((col, i) => {
    col.style.animationDelay = `${i * 80}ms`;
    col.classList.add("flip-in");
  });
}

// "correct" | "wrong"
function compareSimple(guessVal, targetVal) {
  return guessVal === targetVal ? "correct" : "wrong";
}

function buildHeroCell(hero) {
  const cell = document.createElement("div");
  cell.classList.add("cell", "col-hero");
  cell.innerHTML = `<img src="${hero.image}" alt="${hero.name}" /><span>${hero.name}</span>`;
  return cell;
}

function buildCell(value, result) {
  const cell = document.createElement("div");
  cell.classList.add("cell", result);

  // attribute icons
  const attrIcons = {
    "Strength": "💪", "Agility": "🐾", "Intelligence": "🧠", "Universal": "🌀"
  };
  const icon = attrIcons[value] || "";
  cell.innerHTML = `${icon ? `<span class="icon">${icon}</span>` : ""}<span>${value}</span>`;
  return cell;
}

function buildRolesCell(guessRoles, targetRoles) {
  const cell = document.createElement("div");
  cell.classList.add("cell");

  const matching = guessRoles.filter(r => targetRoles.includes(r));
  const allMatch = matching.length === targetRoles.length && guessRoles.length === targetRoles.length;

  if (allMatch) {
    cell.classList.add("correct");
  } else if (matching.length > 0) {
    cell.classList.add("partial");
  } else {
    cell.classList.add("wrong");
  }

  cell.innerHTML = guessRoles.map(r => {
    const hit = targetRoles.includes(r);
    return `<span class="role-tag ${hit ? "role-hit" : ""}">${r}</span>`;
  }).join("");

  return cell;
}

function buildComplexityCell(guessVal, targetVal) {
  const cell = document.createElement("div");
  cell.classList.add("cell");

  if (guessVal === targetVal) {
    cell.classList.add("correct");
  } else {
    cell.classList.add("wrong");
    // arrow hint: higher or lower
    const arrow = guessVal < targetVal ? "▲" : "▼";
    const stars = "★".repeat(guessVal) + "☆".repeat(3 - guessVal);
    cell.innerHTML = `<span class="complexity-stars">${stars}</span><span class="arrow">${arrow}</span>`;
    return cell;
  }

  const stars = "★".repeat(guessVal) + "☆".repeat(3 - guessVal);
  cell.innerHTML = `<span class="complexity-stars">${stars}</span>`;
  return cell;
}

// ─── END GAME ────────────────────────────────────────────────────────────────
function endGame(won) {
  gameOver = true;
  heroInput.disabled = true;
  document.getElementById("guessBtn").disabled = true;

  const msg = document.getElementById("resultMsg");
  msg.classList.remove("hidden");

  if (won) {
    msg.classList.add("win");
    msg.innerHTML = `
      <p>¡Lo adivinaste! 🎉</p>
      <p>Era <strong>${targetHero.name}</strong> en ${guessedHeroes.length} intento${guessedHeroes.length > 1 ? "s" : ""}.</p>
      <button onclick="location.reload()">Jugar de nuevo</button>
    `;
  } else {
    msg.classList.add("lose");
    msg.innerHTML = `
      <p>Sin intentos 😞</p>
      <p>Era <strong>${targetHero.name}</strong>.</p>
      <img src="${targetHero.image}" alt="${targetHero.name}" />
      <button onclick="location.reload()">Intentar de nuevo</button>
    `;
  }
}

// ─── START ───────────────────────────────────────────────────────────────────
init();
