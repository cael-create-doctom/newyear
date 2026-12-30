/* Christmas Games — исправленная полная версия */
"use strict";

const IMG = "images/";
const SND = "sounds/";
const stage = document.getElementById("stage");
const scene = document.getElementById("scene");
const layer = document.getElementById("layer");

const assets = {
  menu: "main_menu-bg.png",
  characters: "characters_on_the_main_menu.png",
  lose: "loss_window.png",
  win: "winning_window.png",
  snow: ["snowflake1.png", "snowflake2.png", "snowflake3.png"],
  letters: ["letter1.png", "letter2.png", "letter3.png", "letter4.png"],
  penguins: [
    ["chef", "penguin_chef.png"],
    ["fisherman", "penguin_fisherman.png"],
    ["athlete", "penguin_athlete.png"],
    ["scientist", "penguin_scientist.png"],
    ["musician", "penguin_musician.png"],
    ["artist", "penguin_artist.png"],
    ["sleepyhead", "penguin_sleepyhead.png"],
    ["dreamer", "penguin_dreamer.png"]
  ],
  fish: [
    ["chef", "pizza_fish.png"],
    ["fisherman", "hooked_fish.png"],
    ["athlete", "medal_fish.png"],
    ["scientist", "flask_fish.png"],
    ["musician", "note_fish.png"],
    ["artist", "palette_fish.png"],
    ["sleepyhead", "moon_fish.png"],
    // Имя проверено в репозитории: именно goldfish.png, строчными буквами.
    ["dreamer", "goldfish.png"]
  ],
  cardBack: "card_shirt.png",
  heart: "heart-life.png",
  gift: "gift.png",
  game1: "game_cover1.png",
  game2: "game_cover2.png",
  envelope: "envelope.png",
  bomb: "bomb.png",
  charactersReward: ["character1.png", "character2.png", "character3.png", "character4.png"]
};

const audio = {
  music: new Audio(SND + "jingle_bells.mp3"),
  click: new Audio(SND + "click.mp3"),
  jump: new Audio(SND + "jump.mp3"),
  lost: new Audio(SND + "lost.mp3"),
  won: new Audio(SND + "won.mp3")
};
audio.music.loop = true;
audio.music.volume = 0.45;

let soundOn = false;
let currentScreen = "menu";
let timers = [];
let game = {};
let pendingLetter = null;

const levelNames = ["ЛЁГКИЙ", "СРЕДНИЙ", "СЛОЖНЫЙ"];

function play(name) {
  if (!soundOn) return;
  const sound = audio[name];
  if (!sound) return;
  if (name !== "music") sound.currentTime = 0;
  sound.play().catch(() => {});
}

function clearTimers() {
  timers.forEach(timer => {
    clearTimeout(timer);
    clearInterval(timer);
  });
  timers = [];
}
function later(fn, ms) {
  const timer = setTimeout(fn, ms);
  timers.push(timer);
  return timer;
}
function image(file) {
  return IMG + file;
}
function setImage(element, file, alt = "") {
  element.alt = alt;
  element.onerror = () => {
    element.classList.add("asset-error");
    console.error("Не удалось загрузить файл:", image(file));
  };
  element.onload = () => element.classList.remove("asset-error");
  element.src = image(file);
}
function updateStageMetrics() {
  const height = stage.clientHeight || 600;
  stage.style.setProperty("--fall-distance", `${height * 1.24}px`);
}
window.addEventListener("resize", updateStageMetrics, { passive: true });

function setScene(file) {
  scene.onload = () => {
    if (scene.naturalWidth && scene.naturalHeight) {
      stage.style.aspectRatio = `${scene.naturalWidth} / ${scene.naturalHeight}`;
    }
    updateStageMetrics();
  };
  setImage(scene, file, "");
  updateStageMetrics();
}
function clearLayer() {
  layer.innerHTML = "";
}
function el(tag, className, parent = layer) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  parent.appendChild(node);
  return node;
}
function hotspot(label, x, y, width, height, callback) {
  const button = el("button", "hotspot");
  button.type = "button";
  button.setAttribute("aria-label", label);
  Object.assign(button.style, {
    left: `${x}%`, top: `${y}%`, width: `${width}%`, height: `${height}%`
  });
  button.addEventListener("click", () => {
    play("click");
    callback();
  });
  return button;
}
function soundControl() {
  const button = el("button", "sound-toggle");
  button.type = "button";
  button.textContent = soundOn ? "♫ ЗВУК" : "♫ ВЫКЛ";
  button.setAttribute("aria-label", "Включить или выключить звук");
  button.onclick = () => {
    soundOn = !soundOn;
    button.textContent = soundOn ? "♫ ЗВУК" : "♫ ВЫКЛ";
    if (soundOn) audio.music.play().catch(() => {});
    else audio.music.pause();
  };
}
function gameControls() {
  soundControl();
  const button = el("button", "menu-toggle");
  button.type = "button";
  button.textContent = "⌂ МЕНЮ";
  button.onclick = () => {
    play("click");
    showMenu();
  };
}
function addSnow(count, className = "snow") {
  for (let i = 0; i < count; i++) {
    const flake = el("img", className);
    setImage(flake, assets.snow[i % assets.snow.length], "Снежинка");
    const size = className.includes("menu-snow")
      ? 2.8 + Math.random() * 2.8
      : 2.2 + Math.random() * 2.4;
    flake.style.setProperty("--size", `${size}%`);
    flake.style.left = `${Math.random() * 96}%`;
    flake.style.setProperty(
      "--duration",
      `${className.includes("menu-snow") ? 9 + Math.random() * 9 : 10 + Math.random() * 10}s`
    );
    flake.style.setProperty("--delay", `${-Math.random() * 12}s`);
    flake.style.setProperty("--drift", `${Math.random() * 14 - 7}%`);
  }
}

function showMenu() {
  clearTimers();
  clearLayer();
  currentScreen = "menu";
  setScene(assets.menu);

  const characters = el("img", "main-characters");
  setImage(characters, assets.characters, "Новогодние персонажи");
  addSnow(28, "snow menu-snow");
  soundControl();

  hotspot("Первая игра", 9, 78, 35, 18, () => startCatch(0));
  hotspot("Вторая игра", 57, 78, 35, 18, () => startMemory(0));
  if (soundOn) audio.music.play().catch(() => {});
}

/* Игра 1 — ловим снежинки и подарки, избегаем бомб. */
const catchLevels = [
  { goal: 20, seconds: 40, delay: 900, bomb: 0.13 },
  { goal: 30, seconds: 45, delay: 800, bomb: 0.22 },
  { goal: 40, seconds: 55, delay: 700, bomb: 0.30 }
];

function startCatch(level) {
  clearTimers();
  clearLayer();
  currentScreen = "catch";
  game = { level, score: 0, time: catchLevels[level].seconds, ended: false };
  setScene(assets.game1);
  gameControls();
  el("div", "hud").id = "catchHud";
  updateCatchHud();
  spawnCatchObject();

  const tick = setInterval(() => {
    if (game.ended) {
      clearInterval(tick);
      return;
    }
    game.time--;
    updateCatchHud();
    if (game.time <= 0) endCatch(false);
  }, 1000);
  timers.push(tick);
}
function updateCatchHud() {
  const hud = document.getElementById("catchHud");
  if (!hud) return;
  hud.innerHTML =
    `ПОДАРКИ: ${game.score}/${catchLevels[game.level].goal}<br>` +
    `ВРЕМЯ: ${game.time} сек<br>УРОВЕНЬ: ${levelNames[game.level]}`;
}
function spawnCatchObject() {
  if (game.ended || currentScreen !== "catch") return;
  const config = catchLevels[game.level];
  const isBomb = Math.random() < config.bomb;
  const file = isBomb ? assets.bomb : assets.snow[Math.floor(Math.random() * assets.snow.length)];
  const object = el("img", `falling${isBomb ? " bomb" : ""}`);
  setImage(object, file, isBomb ? "Бомба" : "Снежинка");
  object.style.left = `${5 + Math.random() * 84}%`;
  object.style.top = "-12%";

  const duration = 13.5 - game.level * 0.8;
  object.style.transition = `transform ${duration}s linear`;
  object.onclick = () => {
    if (game.ended) return;
    play(isBomb ? "lost" : "jump");
    object.remove();
    if (isBomb) {
      endCatch(false);
      return;
    }
    game.score++;
    updateCatchHud();
    if (game.score >= config.goal) endCatch(true);
  };

  requestAnimationFrame(() => requestAnimationFrame(() => {
    object.style.transform = "translate3d(0, var(--fall-distance), 0)";
  }));
  later(() => object.remove(), duration * 1000 + 100);
  later(spawnCatchObject, config.delay);
}
function endCatch(won) {
  if (game.ended) return;
  game.ended = true;
  clearTimers();
  if (won) {
    play("won");
    if (game.level < 2) showLevelAdvance("catch", game.level + 1);
    else showWin();
  } else {
    play("lost");
    showLose("catch");
  }
}
function showLevelAdvance(type, nextLevel) {
  clearLayer();
  const message = el("div", "message");
  message.textContent = "УРОВЕНЬ ПРОЙДЕН! Нажми, чтобы продолжить.";
  hotspot("Продолжить", 20, 35, 60, 35, () => {
    if (type === "catch") startCatch(nextLevel);
    else startMemory(nextLevel);
  });
}
function showLose(from) {
  clearTimers();
  clearLayer();
  currentScreen = "lose";
  setScene(assets.lose);
  hotspot("В меню", 20, 76, 34, 19, showMenu);
  hotspot("Заново", 55, 76, 34, 19, () => {
    if (from === "catch") startCatch(0);
    else startMemory(0);
  });
}
function showWin() {
  clearTimers();
  clearLayer();
  currentScreen = "win";
  setScene(assets.win);
  hotspot("В меню", 10, 77, 26, 18, showMenu);
  hotspot("Начать снова", 37, 77, 27, 18, () => startCatch(0));
  hotspot("Подарок", 66, 77, 25, 18, showGift);
}
function showGift() {
  clearLayer();
  currentScreen = "gift";
  pendingLetter = Math.floor(Math.random() * assets.letters.length);
  const gift = el("img", "game-object gift-present");
  setImage(gift, assets.gift, "Подарок — нажми, чтобы открыть");
  Object.assign(gift.style, { left: "28.4%", top: "14%", width: "43.2%" });
  hotspot("Открыть подарок", 25, 12, 50, 76, showEnvelope);
}
function showEnvelope() {
  clearLayer();
  currentScreen = "envelope";
  const envelope = el("img", "game-object envelope-stage");
  setImage(envelope, assets.envelope, "Конверт — нажми, чтобы прочитать письмо");
  Object.assign(envelope.style, {
    left: "21.2%", top: "3.2%", width: "57.6%", height: "93.6%"
  });
  hotspot("Открыть конверт", 18, 2, 64, 96, () => showLetter(pendingLetter));
}
function showLetter(index) {
  clearLayer();
  currentScreen = "letter";
  const letter = el("img", "letter");
  setImage(letter, assets.letters[index], "Новогоднее письмо");
  const character = el("img", "reward-character");
  setImage(character, assets.charactersReward[index], "Персонаж к новогоднему письму");

  const close = el("button", "letter-close");
  close.type = "button";
  close.textContent = "×";
  close.setAttribute("aria-label", "Закрыть письмо");
  close.title = "Закрыть письмо";
  close.addEventListener("click", () => {
    play("click");
    showWin();
  });
}

/* Игра 2 — пары «пингвин + его рыбка». У каждой пары единый pairId. */
const memoryLevels = [
  { pairs: 4, time: 110, shuffle: false, bonus: false, missLimit: 3 },
  { pairs: 6, time: 90, shuffle: false, bonus: false, missLimit: 5 },
  { pairs: 8, time: 70, shuffle: true, bonus: true, missLimit: 5 }
];

function shuffled(items) {
  const result = items.slice();
  for (let i = result.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [result[i], result[j]] = [result[j], result[i]];
  }
  return result;
}
function makeMemoryCards(pairCount) {
  const penguins = assets.penguins.slice(0, pairCount);
  const cards = [];
  penguins.forEach(([pairId, penguinFile]) => {
    const fishEntry = assets.fish.find(entry => entry[0] === pairId);
    if (!fishEntry) throw new Error(`Не найдена рыбка для пары: ${pairId}`);
    const fishFile = fishEntry[1];
    cards.push(
      { pairId, type: "penguin", file: penguinFile, key: `${pairId}-penguin` },
      { pairId, type: "fish", file: fishFile, key: `${pairId}-fish` }
    );
  });
  return cards;
}
function startMemory(level) {
  clearTimers();
  clearLayer();
  currentScreen = "memory";
  const config = memoryLevels[level];

  game = {
    level,
    cfg: config,
    cards: shuffled(makeMemoryCards(config.pairs)),
    opened: [],
    matched: new Set(),
    misses: 0,
    moves: 0,
    time: config.time,
    locked: false,
    ended: false
  };

  setScene(assets.game2);
  gameControls();

  const hud = el("div", "hud");
  hud.id = "memoryHud";
  const grid = el("div", "card-grid");
  grid.id = "cardGrid";
  renderCards();
  updateMemoryHud();

  const tick = setInterval(() => {
    if (game.ended) {
      clearInterval(tick);
      return;
    }
    game.time--;
    updateMemoryHud();
    if (game.time <= 0) endMemory(false, "Время вышло");
  }, 1000);
  timers.push(tick);
}
function updateMemoryHud() {
  const hud = document.getElementById("memoryHud");
  if (!hud) return;
  hud.innerHTML =
    `ПАРЫ: ${game.matched.size / 2}/${game.cfg.pairs}<br>` +
    `ВРЕМЯ: ${game.time} сек<br>` +
    `ПРОМАХИ: ${game.misses}/${game.cfg.missLimit}<br>` +
    `УРОВЕНЬ: ${levelNames[game.level]}`;
}
function renderCards() {
  const grid = document.getElementById("cardGrid");
  if (!grid) return;

  grid.style.gridTemplateColumns = "repeat(4, minmax(0, 1fr))";
  grid.style.gridTemplateRows = `repeat(${Math.ceil(game.cards.length / 4)}, minmax(0, 1fr))`;

  // Карточки создаются один раз. После перемешивания фронт каждой карточки
  // обязательно обновляется из game.cards[index], не из старого DOM-содержимого.
  if (grid.children.length !== game.cards.length) {
    grid.innerHTML = "";
    game.cards.forEach((card, index) => {
      const button = document.createElement("button");
      button.type = "button";
      button.className = "memory-card";
      button.setAttribute("aria-label", `Карточка ${index + 1}`);

      const inner = document.createElement("span");
      inner.className = "memory-card-inner";

      const back = document.createElement("img");
      back.className = "back";
      setImage(back, assets.cardBack, "Рубашка карты");

      const front = document.createElement("img");
      front.className = "front";
      setImage(front, card.file, `${card.pairId} — ${card.type}`);

      inner.append(back, front);
      button.append(inner);
      button.addEventListener("click", () => flipCard(Number(button.dataset.index)));
      grid.append(button);
    });
  }

  Array.from(grid.children).forEach((button, index) => {
    const card = game.cards[index];
    button.dataset.index = String(index);
    button.dataset.pairId = card.pairId;
    button.dataset.type = card.type;

    const front = button.querySelector(".front");
    // Принудительная синхронизация картинки, alt и логического ID.
    if (front.dataset.file !== card.file) {
      setImage(front, card.file, `${card.pairId} — ${card.type}`);
      front.dataset.file = card.file;
    }
    front.alt = `${card.pairId} — ${card.type}`;

    const isOpen = game.opened.includes(index) || game.matched.has(index);
    button.classList.toggle("open", isOpen);
    button.classList.toggle("matched", game.matched.has(index));
    button.classList.remove("wrong");
    button.disabled = game.matched.has(index);
    button.setAttribute("aria-label", isOpen
      ? `${card.type === "penguin" ? "Пингвин" : "Рыбка"}: ${card.pairId}`
      : `Закрытая карточка ${index + 1}`);
  });
}
function flipCard(index) {
  if (game.ended || game.locked || game.matched.has(index) || game.opened.includes(index)) return;

  play("click");
  game.opened.push(index);
  renderCards();
  if (game.opened.length < 2) return;

  game.moves++;
  game.locked = true;
  const [firstIndex, secondIndex] = game.opened;
  const first = game.cards[firstIndex];
  const second = game.cards[secondIndex];

  // Совпадение возможно только для разных типов одной и той же пары.
  const isMatch = first.pairId === second.pairId && first.type !== second.type;

  if (isMatch) {
    game.matched.add(firstIndex);
    game.matched.add(secondIndex);

    // Бонус сложного уровня за пару Dreamer / Goldfish.
    if (game.level === 2 && first.pairId === "dreamer") {
      game.time = Math.min(99, game.time + 10);
    }

    game.opened = [];
    game.locked = false;
    renderCards();
    updateMemoryHud();

    if (game.matched.size === game.cards.length) {
      if (game.level < 2) showLevelAdvance("memory", game.level + 1);
      else endMemory(true);
      return;
    }

    if (game.cfg.shuffle) maybeShuffle();
    return;
  }

  game.misses++;
  if (game.level === 2 && (first.pairId === "dreamer" || second.pairId === "dreamer")) {
    game.time = Math.max(0, game.time - 5);
  }
  updateMemoryHud();

  const buttons = Array.from(document.querySelectorAll(".memory-card"));
  buttons[firstIndex]?.classList.add("wrong");
  buttons[secondIndex]?.classList.add("wrong");

  if (game.misses >= game.cfg.missLimit || game.time <= 0) {
    later(() => endMemory(false,
      game.misses >= game.cfg.missLimit ? "Слишком много промахов" : "Время вышло"
    ), 450);
    return;
  }

  later(() => {
    if (game.ended) return;
    game.opened = [];
    game.locked = false;
    renderCards();
    updateMemoryHud();
  }, 1200);
}
function maybeShuffle() {
  if (!game.cfg.shuffle || game.moves % 4 !== 0) return;

  // Уже найденные пары остаются на месте и не перемешиваются.
  // Все остальные карточки перемешиваются как объекты целиком (pairId + type + file).
  const freePositions = [];
  const freeCards = [];
  game.cards.forEach((card, index) => {
    if (!game.matched.has(index)) {
      freePositions.push(index);
      freeCards.push(card);
    }
  });

  const mixed = shuffled(freeCards);
  freePositions.forEach((position, index) => {
    game.cards[position] = mixed[index];
  });

  // Сразу синхронизируем DOM с новым порядком; изображения и логика
  // теперь всегда берутся из одного и того же объекта карточки.
  game.opened = [];
  game.locked = false;
  renderCards();
  updateMemoryHud();
}
function endMemory(won, reason = "") {
  if (game.ended) return;
  game.ended = true;
  clearTimers();
  if (won) {
    play("won");
    showWin();
  } else {
    play("lost");
    showLose("memory");
  }
}

/* Предварительная проверка: все пары должны иметь ровно одного пингвина и рыбку. */
(function validateMemoryPairs() {
  const penguinIds = assets.penguins.map(entry => entry[0]);
  const fishIds = assets.fish.map(entry => entry[0]);
  const valid = penguinIds.length === fishIds.length &&
    penguinIds.every(id => fishIds.filter(fishId => fishId === id).length === 1);
  if (!valid) console.error("Ошибка в таблице соответствия пингвинов и рыбок.");
})();

showMenu();