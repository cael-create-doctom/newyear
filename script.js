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
    ["chef","penguin_chef.png"], ["fisherman","penguin_fisherman.png"],
    ["athlete","penguin_athlete.png"], ["scientist","penguin_scientist.png"],
    ["musician","penguin_musician.png"], ["artist","penguin_artist.png"],
    ["sleepyhead","penguin_sleepyhead.png"], ["dreamer","penguin_dreamer.png"]
  ],
  fish: [
    ["chef","pizza_fish.png"], ["fisherman","hooked_fish.png"],
    ["athlete","medal_fish.png"], ["scientist","flask_fish.png"],
    ["musician","note_fish.png"], ["artist","palette_fish.png"],
    ["sleepyhead","moon_fish.png"], ["dreamer","goldfish.png"]
  ],
  cardBack: "card_shirt.png",
  heart: "heart-life.png", gift: "gift.png", game1: "game_cover1.png",
  game2: "game_cover2.png", envelope: "envelope.png", bomb: "bomb.png",
  charactersReward: ["character1.png","character2.png","character3.png","character4.png"]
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

function play(name) {
  if (!soundOn) return;
  const a = audio[name];
  if (!a) return;
  if (name !== "music") a.currentTime = 0;
  a.play().catch(() => {});
}
function clearTimers() { timers.forEach(clearTimeout); timers = []; }
function later(fn, ms) { const t = setTimeout(fn, ms); timers.push(t); return t; }
function image(file) { return IMG + file; }
function updateStageMetrics() {
  // One measured distance is shared by snow and falling objects.
  // Transform-based movement avoids recalculating layout on every animation frame.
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
function clearLayer() { layer.innerHTML = ""; }
function el(tag, cls, parent = layer) {
  const node = document.createElement(tag);
  if (cls) node.className = cls;
  parent.appendChild(node);
  return node;
}
function hotspot(label, x, y, w, h, fn) {
  const b = el("button", "hotspot");
  b.type = "button"; b.setAttribute("aria-label", label);
  Object.assign(b.style, {left:x+"%", top:y+"%", width:w+"%", height:h+"%"});
  b.addEventListener("click", () => { play("click"); fn(); });
  return b;
}
function soundControl() {
  const b = el("button", "sound-toggle");
  b.textContent = soundOn ? "♫ ЗВУК" : "♫ ВЫКЛ";
  b.setAttribute("aria-label", "Включить или выключить звук");
  b.onclick = () => {
    soundOn = !soundOn;
    b.textContent = soundOn ? "♫ ЗВУК" : "♫ ВЫКЛ";
    if (soundOn) { audio.music.play().catch(()=>{}); } else { audio.music.pause(); }
  };
}
function gameControls() {
  soundControl();
  const b = el("button", "menu-toggle");
  b.textContent = "⌂ МЕНЮ";
  b.onclick = () => { play("click"); showMenu(); };
}
function addSnow(count, className="snow") {
  for (let i=0;i<count;i++) {
    const s = el("img", className);
    s.src = image(assets.snow[i % assets.snow.length]);
    const size = className.includes("menu-snow") ? 2.8 + Math.random()*2.8 : 2.2 + Math.random()*2.4;
    s.style.setProperty("--size", size+"%");
    s.style.left = Math.random()*96+"%";
    s.style.setProperty("--duration", (className.includes("menu-snow") ? 9+Math.random()*9 : 10+Math.random()*10)+"s");
    s.style.setProperty("--delay", (-Math.random()*12)+"s");
    s.style.setProperty("--drift", (Math.random()*14-7)+"%");
  }
}
function showMenu() {
  clearTimers(); clearLayer(); currentScreen = "menu";
  setScene(assets.menu);
  const chars = el("img", "main-characters"); chars.src = image(assets.characters);
  addSnow(28, "snow menu-snow");
  soundControl();
  // Нажимаются только две нарисованные игровые кнопки на исходном фоне.
  hotspot("Первая игра", 9, 78, 35, 18, () => startCatch(0));
  hotspot("Вторая игра", 57, 78, 35, 18, () => startMemory(0));
  if (soundOn) audio.music.play().catch(()=>{});
}
const catchLevels = [
  {goal:20, seconds:40, delay:900, bomb:0.13},
  {goal:30, seconds:45, delay:800, bomb:0.22},
  {goal:40, seconds:55, delay:700, bomb:0.30}
];
function startCatch(level) {
  clearTimers(); clearLayer(); currentScreen="catch";
  game = {level, score:0, time:catchLevels[level].seconds, ended:false};
  setScene(assets.game1); gameControls(); addCatchHud();
  spawnCatchObject();
  const tick = setInterval(() => {
    if (game.ended) { clearInterval(tick); return; }
    game.time--; updateCatchHud();
    if (game.time <= 0) endCatch(false);
  },1000);
  timers.push(tick);
}
function addCatchHud() {
  const h=el("div","hud"); h.id="catchHud";
  updateCatchHud();
}
function updateCatchHud() {
  const h=document.getElementById("catchHud"); if(!h) return;
  h.innerHTML=`ПОДАРКИ: ${game.score}/${catchLevels[game.level].goal}<br>ВРЕМЯ: ${game.time} сек<br>УРОВЕНЬ: ${["ЛЁГКИЙ","СРЕДНИЙ","СЛОЖНЫЙ"][game.level]}`;
}
function spawnCatchObject() {
  if (game.ended || currentScreen!=="catch") return;
  const cfg=catchLevels[game.level];
  const isBomb=Math.random()<cfg.bomb;
  const file=isBomb?assets.bomb:assets.snow[Math.floor(Math.random()*3)];
  const obj=el("img","falling"+(isBomb?" bomb":""));
  obj.src=image(file); obj.alt=isBomb?"Бомба":"Снежинка";
  const startX=5+Math.random()*84;
  obj.style.left=startX+"%"; obj.style.top="-12%";
  const duration=13.5-(game.level*0.8);
  obj.style.transition=`transform ${duration}s linear`;
  const remove=()=>obj.remove();
  obj.onclick=()=>{
    if(game.ended) return;
    play(isBomb?"lost":"jump");
    obj.remove();
    if(isBomb) endCatch(false);
    else {
      game.score++; updateCatchHud();
      if(game.score>=cfg.goal) endCatch(true);
    }
  };
  requestAnimationFrame(()=>requestAnimationFrame(()=>obj.style.transform="translate3d(0, var(--fall-distance), 0)"));
  later(remove,duration*1000+100);
  later(spawnCatchObject,cfg.delay);
}
function endCatch(won) {
  if(game.ended) return;
  game.ended=true; clearTimers();
  if(won) {
    play("won");
    if(game.level<2) showLevelAdvance("catch",game.level+1);
    else showWin();
  } else { play("lost"); showLose("catch"); }
}
function showLevelAdvance(type,next) {
  clearLayer();
  const m=el("div","message");
  m.textContent="УРОВЕНЬ ПРОЙДЕН! Нажми, чтобы продолжить.";
  hotspot("Продолжить",20,35,60,35,()=>type==="catch"?startCatch(next):startMemory(next));
}
function showLose(from) {
  clearTimers(); clearLayer(); currentScreen="lose"; setScene(assets.lose);
  // Координаты двух кнопок на картинке GAME OVER.
  hotspot("В меню",20,76,34,19,showMenu);
  hotspot("Заново",55,76,34,19,()=>from==="catch"?startCatch(0):startMemory(0));
}
function showWin() {
  clearTimers(); clearLayer(); currentScreen="win"; setScene(assets.win);
  // Кнопки меню / заново / подарок находятся на готовом фоне.
  hotspot("В меню",10,77,26,18,showMenu);
  hotspot("Начать снова",37,77,27,18,()=>startCatch(0));
  hotspot("Подарок",66,77,25,18,showGift);
}
function showGift() {
  clearLayer();
  currentScreen = "gift";
  // Для каждой победы заранее выбирается одно из четырёх писем;
  // персонаж с тем же индексом появится только вместе с этим письмом.
  pendingLetter = Math.floor(Math.random() * assets.letters.length);
  const gift = el("img", "game-object gift-present");
  gift.src = image(assets.gift);
  gift.alt = "Подарок — нажми, чтобы открыть";
  Object.assign(gift.style, {left:"28.4%", top:"14%", width:"43.2%"});
  hotspot("Открыть подарок", 25, 12, 50, 76, () => showEnvelope());
}
function showEnvelope() {
  clearLayer();
  currentScreen = "envelope";
  const env = el("img", "game-object envelope-stage");
  env.src = image(assets.envelope);
  env.alt = "Конверт — нажми, чтобы прочитать письмо";
  Object.assign(env.style, {left:"21.2%", top:"3.2%", width:"57.6%", height:"93.6%"});
  hotspot("Открыть конверт", 18, 2, 64, 96, () => showLetter(pendingLetter));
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
  close.addEventListener("click", () => { play("click"); showWin(); });
}

/* MEMORY: каждая пара связывается одним pairId — профессия пингвина и его рыбка. */
const memoryLevels=[
  {pairs:4,time:110,shuffle:false,bonus:false,missLimit:3},
  {pairs:6,time:90,shuffle:false,bonus:false,missLimit:5},
  {pairs:8,time:70,shuffle:true,bonus:true,missLimit:5}
];
function shuffled(a) {
  const b=a.slice();
  for(let i=b.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[b[i],b[j]]=[b[j],b[i]];}
  return b;
}
function startMemory(level) {
  clearTimers(); clearLayer(); currentScreen="memory";
  const cfg=memoryLevels[level];
  const chosen=assets.penguins.slice(0,cfg.pairs);
  let cards=[];
  chosen.forEach(([id,penguin])=>{
    const fish=assets.fish.find(x=>x[0]===id)[1];
    cards.push({id,type:"penguin",file:penguin},{id,type:"fish",file:fish});
  });
  game={level,cfg,cards:shuffled(cards),opened:[],matched:new Set(),misses:0,moves:0,time:cfg.time,locked:false,ended:false};
  setScene(assets.game2); gameControls();
  const hud=el("div","hud"); hud.id="memoryHud";
  const grid=el("div","card-grid"); grid.id="cardGrid";
  renderCards(); updateMemoryHud();
  const tick=setInterval(()=>{
    if(game.ended){clearInterval(tick);return;}
    game.time--; updateMemoryHud();
    if(game.time<=0) endMemory(false,"Время вышло");
  },1000); timers.push(tick);
}
function updateMemoryHud() {
  const h=document.getElementById("memoryHud"); if(!h)return;
  h.innerHTML=`ПАРЫ: ${game.matched.size/2}/${game.cfg.pairs}<br>ВРЕМЯ: ${game.time} сек<br>ПРОМАХИ: ${game.misses}/${game.cfg.missLimit}<br>УРОВЕНЬ: ${["ЛЁГКИЙ","СРЕДНИЙ","СЛОЖНЫЙ"][game.level]}`;
}
function renderCards() {
  const grid=document.getElementById("cardGrid"); if(!grid)return;
  grid.style.gridTemplateColumns=`repeat(4, minmax(0, 1fr))`;
  grid.style.gridTemplateRows=`repeat(${Math.ceil(game.cards.length/4)}, minmax(0, 1fr))`;

  // Создаём карточки только один раз. При выборе меняем классы у тех же
  // элементов — поэтому карта переворачивается на своём месте, а не исчезает.
  if(grid.children.length !== game.cards.length) {
    grid.innerHTML="";
    game.cards.forEach((card,index)=>{
      const b=document.createElement("button");
      b.type="button"; b.className="memory-card";
      b.setAttribute("aria-label","Карточка "+(index+1));
      const inner=document.createElement("span");
      inner.className="memory-card-inner";
      const back=document.createElement("img");
      back.className="back";
      back.src=image(assets.cardBack); back.alt="Рубашка карты";
      const front=document.createElement("img");
      front.className="front"; front.src=image(card.file); front.alt=card.id;
      inner.append(back,front);
      b.append(inner);
      b.dataset.cardIndex = String(index);
      b.addEventListener("click",()=>flipCard(Number(b.dataset.cardIndex)));
      grid.appendChild(b);
    });
  }

  [...grid.children].forEach((b,index)=>{
    // После перемешивания синхронизируем лицевую сторону с новым элементом game.cards.
    // Сами кнопки остаются на месте, поэтому анимация переворота не сбивается.
    b.dataset.cardIndex = String(index);
    const card = game.cards[index];
    const front = b.querySelector(".front");
    // Всегда синхронизируем картинку и подпись с текущими данными карты.
    // Это важно на сложном уровне: после перемешивания карточка может
    // оказаться на другом месте, а её изображение должно обновиться сразу.
    if (card && front) {
      front.src = image(card.file);
      front.alt = `${card.id} — ${card.type === "penguin" ? "пингвин" : "рыбка"}`;
      b.dataset.cardId = card.id;
      b.dataset.cardType = card.type;
    }
    b.classList.toggle("open",game.opened.includes(index)||game.matched.has(index));
    b.classList.toggle("matched",game.matched.has(index));
    b.classList.remove("wrong");
    b.disabled=game.matched.has(index);
  });
}

function flipCard(index) {
  if(game.ended||game.locked||game.matched.has(index)||game.opened.includes(index))return;
  play("click"); game.opened.push(index); renderCards();
  if(game.opened.length<2)return;
  game.moves++; game.locked=true;
  const [a,b]=game.opened;
  const ca=game.cards[a], cb=game.cards[b];
  const match=ca.id===cb.id && ca.type!==cb.type;
  if(match) {
    game.matched.add(a); game.matched.add(b);
    if(game.level===2 && ca.id==="dreamer"){game.time=Math.min(99,game.time+10);}
    game.opened=[]; game.locked=false; renderCards(); updateMemoryHud();
    if(game.matched.size===game.cards.length) {
      if(game.level<2) showLevelAdvance("memory",game.level+1);
      else endMemory(true);
      return;
    }
    if(game.cfg.shuffle) maybeShuffle();
  } else {
    game.misses++; updateMemoryHud();
    const cards=[...document.querySelectorAll(".memory-card")];
    cards[a]?.classList.add("wrong"); cards[b]?.classList.add("wrong");
    if(game.level===2 && (ca.file==="goldfish.png"||cb.file==="goldfish.png")) game.time=Math.max(0,game.time-5);
    if(game.misses>=game.cfg.missLimit||game.time<=0){later(()=>endMemory(false,game.misses>=game.cfg.missLimit?"Слишком много промахов":"Время вышло"),450);return;}
    later(()=>{
      game.opened=[]; game.locked=false; renderCards(); updateMemoryHud();
    },1200);
  }
}
function maybeShuffle() {
  if(game.moves%4!==0)return;
  const closed=[];
  game.cards.forEach((c,i)=>{if(!game.matched.has(i))closed.push(c);});
  const mixed=shuffled(closed);
  let k=0;
  game.cards=game.cards.map((c,i)=>game.matched.has(i)?c:mixed[k++]);
  game.opened=[]; game.locked=false; renderCards();
}
function endMemory(won,reason="") {
  if(game.ended)return;
  game.ended=true; clearTimers();
  if(won){play("won");showWin();}
  else {play("lost");showLose("memory");}
}
showMenu();