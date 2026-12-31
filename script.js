const IMG = "images/";
const SND = "sounds/";

const stage = document.getElementById("stage");
const scene = document.getElementById("scene");
const layer = document.getElementById("layer");

if (!stage || !scene || !layer) {
  throw new Error("Не найдены #stage, #scene или #layer. Проверь HTML-разметку.");
}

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
    ["dreamer", "goldfish.png"]
  ],
  cardBack: "card_shirt.png",
  heart: "heart-life.png",
  gift: "gift.png",
  game1: "game_cover1.png",
  game2: "game_cover2.png",
  envelope: "envelope.png",
  bomb: "bomb.png",
  charactersReward: [
    "character1.png",
    "character2.png",
    "character3.png",
    "character4.png"
  ]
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
let timers = new Set();
let game = {};
let pendingLetter = null;

function play(name) {
  if (!soundOn) return;
  const sound = audio[name];
  if (!sound) return;

  if (name !== "music") sound.currentTime = 0;
  sound.play().catch(() => {});
}

function later(callback, delay) {
  const timer = setTimeout(() => {
    timers.delete(timer);
    callback();
  }, delay);
  timers.add(timer);
  return timer;
}

function every(callback, delay) {
  const timer = setInterval(callback, delay);
  timers.add(timer);
  return timer;
}

function clearTimers() {
  for (const timer of timers) {
    clearTimeout(timer);
    clearInterval(timer);
  }
  timers.clear();
}

function image(file) {
  return IMG + file;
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
  scene.src = image(file);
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
    left: `${x}%`,
    top: `${y}%`,
    width: `${width}%`,
    height: `${height}%`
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

  button.addEventListener("click", () => {
    soundOn = !soundOn;
    button.textContent = soundOn ? "♫ ЗВУК" : "♫ ВЫКЛ";

    if (soundOn) {
      audio.music.play().catch(() => {});
    } else {
      audio.music.pause();
    }
  });
}

function gameControls() {
  soundControl();

  const button = el("button", "menu-toggle");
  button.type = "button";
  button.textContent = "⌂ МЕНЮ";
  button.addEventListener("click", () => {
    play("click");
    showMenu();
  });
}

function addSnow(count, className = "snow") {
  for (let i = 0; i < count; i++) {
    const snow = el("img", className);
    snow.src = image(assets.snow[i % assets.snow.length]);
    snow.alt = "";
    snow.draggable = false;

    const isMenuSnow = className.includes("menu-snow");
    const size = isMenuSnow
      ? 2.8 + Math.random() * 2.8
      : 2.2 + Math.random() * 2.4;

    snow.style.setProperty("--size", `${size}%`);
    snow.style.left = `${Math.random() * 96}%`;
    snow.style.setProperty(
      "--duration",
      `${isMenuSnow ? 9 + Math.random() * 9 : 10 + Math.random() * 10}s`
    );
    snow.style.setProperty("--delay", `${-Math.random() * 12}s`);
    snow.style.setProperty("--drift", `${Math.random() * 14 - 7}%`);
  }
}

function showMenu() {
  clearTimers();
  clearLayer();
  currentScreen = "menu";

  setScene(assets.menu);

  const characters = el("img", "main-characters");
  characters.src = image(assets.characters);
  characters.alt = "";
  characters.draggable = false;

  addSnow(12, "snow menu-snow");
  soundControl();

  hotspot("Первая игра", 9, 78, 35, 18, () => startCatch(0));
  hotspot("Вторая игра", 57, 78, 35, 18, () => startMemory(0));

  if (soundOn) audio.music.play().catch(() => {});
}

/* -------------------- ИГРА 1: ПОЙМАЙ ПОДАРКИ -------------------- */

const catchLevels = [
  { goal: 20, seconds: 40, delay: 900, bomb: 0.13 },
  { goal: 30, seconds: 45, delay: 800, bomb: 0.22 },
  { goal: 40, seconds: 55, delay: 700, bomb: 0.30 }
];

function startCatch(level) {
  clearTimers();
  clearLayer();
  currentScreen = "catch";

  game = {
    level,
    score: 0,
    time: catchLevels[level].seconds,
    ended: false
  };

  setScene(assets.game1);
  gameControls();
  addCatchHud();
  spawnCatchObject();

  every(() => {
    if (game.ended || currentScreen !== "catch") return;

    game.time--;
    updateCatchHud();

    if (game.time <= 0) endCatch(false);
  }, 1000);
}

function addCatchHud() {
  const hud = el("div", "hud");
  hud.id = "catchHud";
  updateCatchHud();
}

function updateCatchHud() {
  const hud = document.getElementById("catchHud");
  if (!hud) return;

  hud.textContent =
    `ПОДАРКИ: ${game.score}/${catchLevels[game.level].goal}\n` +
    `ВРЕМЯ: ${game.time} сек\n` +
    `УРОВЕНЬ: ${["ЛЁГКИЙ", "СРЕДНИЙ", "СЛОЖНЫЙ"][game.level]}`;
}

function spawnCatchObject() {
  if (game.ended || currentScreen !== "catch") return;

  const config = catchLevels[game.level];
  const isBomb = Math.random() < config.bomb;
  const file = isBomb
    ? assets.bomb
    : assets.snow[Math.floor(Math.random() * assets.snow.length)];

  const object = el("img", `falling${isBomb ? " bomb" : ""}`);
  object.src = image(file);
  object.alt = isBomb ? "Бомба" : "Снежинка";

  object.style.left = `${5 + Math.random() * 84}%`;
  object.style.top = "-12%";

  const duration = 13.5 - game.level * 0.8;
  object.style.transition = `transform ${duration}s linear`;

  object.addEventListener("click", () => {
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
  });

  requestAnimationFrame(() => {
    requestAnimationFrame(() => {
      object.style.transform = "translate3d(0, var(--fall-distance), 0)";
    });
  });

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

/* -------------------- ОБЩИЕ ЭКРАНЫ -------------------- */

function showLevelAdvance(type, nextLevel) {
  clearTimers();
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
  clearTimers();
  clearLayer();
  currentScreen = "gift";
  pendingLetter = Math.floor(Math.random() * assets.letters.length);

  const gift = el("img", "game-object gift-present");
  gift.src = image(assets.gift);
  gift.alt = "Подарок — нажми, чтобы открыть";
  Object.assign(gift.style, {
    left: "28.4%",
    top: "14%",
    width: "43.2%"
  });

  hotspot("Открыть подарок", 25, 12, 50, 76, showEnvelope);
}

function showEnvelope() {
  clearLayer();
  currentScreen = "envelope";

  const envelope = el("img", "game-object envelope-stage");
  envelope.src = image(assets.envelope);
  envelope.alt = "Конверт — нажми, чтобы прочитать письмо";

  Object.assign(envelope.style, {
    left: "21.2%",
    top: "3.2%",
    width: "57.6%",
    height: "93.6%"
  });

  hotspot("Открыть конверт", 18, 2, 64, 96, () => {
    showLetter(pendingLetter);
  });
}

function showLetter(index) {
  clearLayer();
  currentScreen = "letter";

  const letter = el("img", "letter");
  letter.src = image(assets.letters[index]);
  letter.alt = "Новогоднее письмо";

  const character = el("img", "reward-character");
  character.src = image(assets.charactersReward[index]);
  character.alt = "Персонаж к новогоднему письму";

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

/* -------------------- ИГРА 2: НАЙДИ ПАРЫ -------------------- */

const memoryLevels = [
  { pairs: 4, time: 110, shuffle: true, bonus: false, missLimit: 3 },
  { pairs: 6, time: 90, shuffle: true, bonus: false, missLimit: 5 },
  { pairs: 8, time: 70, shuffle: true, bonus: true, missLimit: 5 }
];

function shuffleMemoryCards(cards) {
  const result = [...cards];

  // Fisher–Yates: одна равномерная перетасовка без долгого цикла попыток.
  for (let i = result.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [result[i], result[j]] = [result[j], result[i]];
  }

  // Если случайно образовалась соседняя пара, меняем одну карту местами.
  for (let i = 1; i < result.length; i++) {
    if (result[i].id !== result[i - 1].id) continue;

    const swapIndex = result.findIndex((card, j) =>
      j > i &&
      card.id !== result[i].id &&
      card.id !== result[i - 1].id
    );

    if (swapIndex !== -1) {
      [result[i], result[swapIndex]] = [result[swapIndex], result[i]];
    }
  }

  return result;
}

function startMemory(level) {
  clearTimers();
  clearLayer();
  currentScreen = "memory";

  const config = memoryLevels[level];
  const chosen = assets.penguins.slice(0, config.pairs);
  const cards = [];

  chosen.forEach(([id, penguinFile]) => {
    const fishEntry = assets.fish.find(([fishId]) => fishId === id);

    if (!fishEntry) {
      console.error("Для пары не найдена рыбка:", id);
      return;
    }

    cards.push(
      { id, type: "penguin", file: penguinFile },
      { id, type: "fish", file: fishEntry[1] }
    );
  });

  game = {
    level,
    cfg: config,
    cards: shuffleMemoryCards(cards),
    opened: [],
    matched: new Set(),
    misses: 0,
    moves: 0,
    time: config.time,
    locked: false,
    ended: false,
    resolvingPair: false
  };

  setScene(assets.game2);
  gameControls();

  const hud = el("div", "hud");
  hud.id = "memoryHud";

  const grid = el("div", "card-grid");
  grid.id = "cardGrid";

  renderCards();
  updateMemoryHud();

  every(() => {
    if (game.ended || currentScreen !== "memory") return;

    game.time--;
    updateMemoryHud();

    if (game.time <= 0) endMemory(false, "Время вышло");
  }, 1000);
}

function renderCards() {
  const grid = document.getElementById("cardGrid");
  if (!grid) return;

  grid.style.gridTemplateColumns = "repeat(4, minmax(0, 1fr))";
  grid.style.gridTemplateRows =
    `repeat(${Math.ceil(game.cards.length / 4)}, minmax(0, 1fr))`;

  // Создаём кнопки один раз. При следующих обновлениях меняем только классы.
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
      back.src = image(assets.cardBack);
      back.alt = "Рубашка карты";
      back.onerror = () => showCardImageError(back, "Рубашка");

      const front = document.createElement("img");
      front.className = "front";
      front.src = image(card.file);
      front.alt = `${card.id} — ${card.type === "penguin" ? "пингвин" : "рыбка"}`;
      front.onerror = () => {
        showCardImageError(
          front,
          card.type === "penguin" ? "Пингвин" : "Рыбка"
        );
      };

      inner.append(back, front);
      button.append(inner);
      button.dataset.cardIndex = String(index);
      button.addEventListener("click", () => {
        flipCard(Number(button.dataset.cardIndex));
      });

      grid.appendChild(button);
    });
  }

  Array.from(grid.children).forEach((button, index) => {
    const card = game.cards[index];
    const front = button.querySelector(".front");

    if (card && front) {
      const nextSource = image(card.file);
      if (front.getAttribute("src") !== nextSource) front.src = nextSource;
      front.alt = `${card.id} — ${card.type === "penguin" ? "пингвин" : "рыбка"}`;
      button.dataset.cardId = card.id;
      button.dataset.cardType = card.type;
    }

    const isOpen =
      game.opened.includes(index) ||
      game.matched.has(index);

    button.classList.toggle("open", isOpen);
    button.classList.toggle("matched", game.matched.has(index));
    button.classList.toggle("wrong", false);

    const errorNote = button.querySelector(".card-image-error");
    if (errorNote) errorNote.style.display = isOpen ? "flex" : "none";

    // Не блокируем все карточки во время показа ошибки:
    // блокировку проверяет flipCard, а кнопки остаются доступными визуально.
    button.disabled = game.matched.has(index);
  });
}

function showCardImageError(img, label) {
  if (img.dataset.errorShown === "yes") return;

  img.dataset.errorShown = "yes";
  img.style.opacity = "0";

  const card = img.closest(".memory-card");
  if (!card) return;

  let note = card.querySelector(".card-image-error");

  if (!note) {
    note = document.createElement("span");
    note.className = "card-image-error";

    Object.assign(note.style, {
      position: "absolute",
      inset: "8%",
      display: "none",
      alignItems: "center",
      justifyContent: "center",
      textAlign: "center",
      padding: "4px",
      color: "#fff",
      background: "rgba(7,21,45,.92)",
      border: "1px solid #fff",
      borderRadius: "6px",
      font: "bold clamp(9px,1.4vw,15px) 'Courier New', monospace",
      zIndex: "5",
      pointerEvents: "none"
    });

    card.appendChild(note);
  }

  note.textContent = `Не загрузилось: ${label}`;
}

function updateMemoryHud() {
  const hud = document.getElementById("memoryHud");
  if (!hud) return;

  const levelNames = ["ЛЁГКИЙ", "СРЕДНИЙ", "СЛОЖНЫЙ"];

  hud.textContent =
    `ПАРЫ: ${game.matched.size / 2}/${game.cfg.pairs}\n` +
    `ОШИБКИ: ${game.misses}/${game.cfg.missLimit}\n` +
    `ХОДЫ: ${game.moves}\n` +
    `ВРЕМЯ: ${game.time} сек\n` +
    `УРОВЕНЬ: ${levelNames[game.level]}`;
}

function flipCard(index) {
  if (
    currentScreen !== "memory" ||
    game.ended ||
    game.locked ||
    game.matched.has(index) ||
    game.opened.includes(index)
  ) {
    return;
  }

  if (!game.cards[index]) return;

  play("click");

  game.opened.push(index);
  renderCards();

  if (game.opened.length !== 2) return;

  game.moves++;

  const [firstIndex, secondIndex] = game.opened;
  const firstCard = game.cards[firstIndex];
  const secondCard = game.cards[secondIndex];

  const isMatch =
    firstCard.id === secondCard.id &&
    firstCard.type !== secondCard.type;

  // Совпавшая пара остаётся открытой, остальные карточки доступны.
  if (isMatch) {
    game.matched.add(firstIndex);
    game.matched.add(secondIndex);
    game.opened = [];

    if (game.level === 2 && firstCard.id === "dreamer") {
      game.time = Math.min(99, game.time + 10);
    }

    renderCards();
    updateMemoryHud();

    if (game.matched.size === game.cards.length) {
      if (game.level < 2) {
        showLevelAdvance("memory", game.level + 1);
      } else {
        endMemory(true);
      }
    }

    return;
  }

  // Неправильная пара: временно блокируем новые клики,
  // показываем обе карты и подсветку, затем обязательно закрываем их.
  game.locked = true;
  game.misses++;

  const grid = document.getElementById("cardGrid");
  const buttons = grid ? grid.querySelectorAll(".memory-card") : [];

  buttons[firstIndex]?.classList.add("wrong");
  buttons[secondIndex]?.classList.add("wrong");

  if (
    game.level === 2 &&
    (firstCard.file === "goldfish.png" || secondCard.file === "goldfish.png")
  ) {
    game.time = Math.max(0, game.time - 5);
  }

  updateMemoryHud();

  const exceededLimit = game.misses >= game.cfg.missLimit;
  const timeExpired = game.time <= 0;

  // Храним таймер в общем списке, поэтому он будет отменён при смене экрана.
  later(() => {
    if (game.ended || currentScreen !== "memory") return;

    game.opened = [];
    game.locked = false;

    renderCards();
    updateMemoryHud();

    if (exceededLimit) {
      endMemory(false, "Слишком много промахов");
      return;
    }

    if (timeExpired) {
      endMemory(false, "Время вышло");
    }
  }, 1200);
}

function endMemory(won, reason = "") {
  if (game.ended) return;

  game.ended = true;
  game.locked = true;
  clearTimers();

  if (won) {
    play("won");
    showWin();
  } else {
    play("lost");
    showLose("memory");
  }
}

/* Запуск */
showMenu();
