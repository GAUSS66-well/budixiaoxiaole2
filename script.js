const SOURCE_CARDS = [
  { type: "text", key: "extravasation", value: "针头划出血管外" },
  { type: "text", key: "wall", value: "针尖斜面紧贴血管壁" },
  { type: "text", key: "block", value: "针头阻塞" },
  { type: "text", key: "pressure", value: "压力过低" },
  { type: "text", key: "spasm", value: "静脉痉挛" },

  { type: "image", key: "extravasation", value: "images/extravasation.jpg" },
  { type: "image", key: "wall", value: "images/wall.jpg" },
  { type: "image", key: "block", value: "images/block.jpg" },
  { type: "image", key: "pressure", value: "images/pressure.jpg" },
  { type: "image", key: "spasm", value: "images/spasm.jpg" }
];

const COLORS = [
  "#f6d6b8", "#dcebcf", "#cfe5ef", "#f3d5dd", "#ded6ef",
  "#f1e3a8", "#d7e7df", "#efdbc8", "#d8e0f1", "#e8d8bd"
];

let cards = [];
let first = null;
let matched = 0;
let tries = 0;
let started = false;
let locked = false;

const board = document.getElementById("board");
const matchedEl = document.getElementById("matched");
const triesEl = document.getElementById("tries");
const stateEl = document.getElementById("state");
const startBtn = document.getElementById("startBtn");
const overlay = document.getElementById("overlay");
const againBtn = document.getElementById("againBtn");

function shuffle(arr) {
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

function getAudioContext() {
  if (!window.__audioCtx) {
    window.__audioCtx = new (window.AudioContext || window.webkitAudioContext)();
  }
  return window.__audioCtx;
}

function tone(freq, dur = 0.08, type = "sine", gain = 0.05, delay = 0) {
  const ac = getAudioContext();
  const oscillator = ac.createOscillator();
  const gainNode = ac.createGain();

  oscillator.type = type;
  oscillator.frequency.value = freq;
  gainNode.gain.value = gain;

  oscillator.connect(gainNode);
  gainNode.connect(ac.destination);

  const t = ac.currentTime + delay;
  oscillator.start(t);
  gainNode.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  oscillator.stop(t + dur);
}

function soundClick() {
  tone(160, 0.035, "square", 0.035);
  tone(230, 0.045, "square", 0.02, 0.025);
}

function soundCorrect() {
  tone(520, 0.09, "sine", 0.055);
  tone(680, 0.10, "sine", 0.05, 0.08);
  tone(880, 0.13, "sine", 0.045, 0.16);
}

function soundWrong() {
  tone(210, 0.12, "sawtooth", 0.04);
  tone(145, 0.17, "sawtooth", 0.035, 0.10);
}

function soundWin() {
  [523, 659, 784, 1047].forEach((freq, i) => {
    tone(freq, 0.22, "triangle", 0.055, i * 0.12);
  });
  tone(1319, 0.35, "triangle", 0.05, 0.50);
}

function render() {
  board.innerHTML = "";

  cards.forEach((card, index) => {
    const el = document.createElement("div");
    el.className = `card ${card.type === "text" ? "text-card" : "image-card"}`;
    el.dataset.index = index;
    el.style.background = COLORS[index % COLORS.length];

    if (card.type === "text") {
      el.textContent = card.value;
    } else {
      const img = document.createElement("img");
      img.src = card.value;
      img.alt = "溶液不滴情境照片";
      img.draggable = false;
      el.appendChild(img);

      const tag = document.createElement("span");
      tag.className = "tag";
      tag.textContent = "情境图";
      el.appendChild(tag);
    }

    el.addEventListener("click", () => selectCard(index, el));
    board.appendChild(el);
  });
}

function startGame() {
  cards = shuffle(SOURCE_CARDS.map((card, index) => ({ ...card, id: index, done: false })));
  first = null;
  matched = 0;
  tries = 0;
  started = true;
  locked = false;

  matchedEl.textContent = "0";
  triesEl.textContent = "0";
  stateEl.textContent = "进行中";
  startBtn.textContent = "重新开始";
  overlay.classList.remove("show");
  overlay.setAttribute("aria-hidden", "true");

  render();
}

function selectCard(index, el) {
  if (!started || locked || cards[index].done) return;

  soundClick();

  if (!first) {
    first = { index, el, card: cards[index] };
    el.classList.add("first");
    stateEl.textContent = "请选择匹配项";
    return;
  }

  if (first.index === index) return;

  locked = true;
  tries += 1;
  triesEl.textContent = tries;

  const second = { index, el, card: cards[index] };
  const isPair =
    first.card.key === second.card.key &&
    first.card.type !== second.card.type;

  if (isPair) {
    cards[first.index].done = true;
    cards[second.index].done = true;

    first.el.classList.remove("first");
    first.el.classList.add("matched");
    second.el.classList.add("matched");

    soundCorrect();
    matched += 1;
    matchedEl.textContent = matched;
    stateEl.textContent = "匹配正确！";
    first = null;

    setTimeout(() => {
      locked = false;
      if (matched === 5) finishGame();
    }, 420);
  } else {
    first.el.classList.remove("first");
    first.el.classList.add("wrong");
    second.el.classList.add("wrong");

    soundWrong();
    stateEl.textContent = "匹配错误，再试一次";

    const oldFirst = first;
    first = null;

    setTimeout(() => {
      oldFirst.el.classList.remove("wrong");
      second.el.classList.remove("wrong");
      locked = false;
      stateEl.textContent = "进行中";
    }, 520);
  }
}

function finishGame() {
  stateEl.textContent = "挑战成功";
  started = false;
  soundWin();

  setTimeout(() => {
    overlay.classList.add("show");
    overlay.setAttribute("aria-hidden", "false");
  }, 220);
}

startBtn.addEventListener("click", startGame);
againBtn.addEventListener("click", startGame);

// 页面初始展示：随机排列，但开始前不可操作
cards = shuffle(SOURCE_CARDS.map((card, index) => ({ ...card, id: index, done: false })));
render();
