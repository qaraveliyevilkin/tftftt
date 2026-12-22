const app = document.getElementById("app");
const passageEl = document.getElementById("passage");
const testEl = document.getElementById("test");
const resultsEl = document.getElementById("results");

let data = {};
let difficulty = "medium";
let mode = "timed";
let text = "";
let typed = "";
let state = "idle"; // idle, running, done
let startTime = 0;
let timer = null;
let keystrokes = 0;
let mistakes = 0;

const get = (id) => document.getElementById(id);

function getBest() {
  return Number(localStorage.getItem("best") || 0);
}

function showBest() {
  get("pb").textContent = getBest() + " WPM";
}

function secondsPassed() {
  return (Date.now() - startTime) / 1000;
}

function correctChars() {
  let count = 0;
  for (let i = 0; i < typed.length; i++) {
    if (typed[i] === text[i]) count++;
  }
  return count;
}

function getWpm() {
  const minutes = secondsPassed() / 60;
  if (state === "idle" || minutes === 0) return 0;
  return Math.round(correctChars() / 5 / minutes);
}

function getAccuracy() {
  if (keystrokes === 0) return 100;
  return Math.round(((keystrokes - mistakes) / keystrokes) * 100);
}

function formatTime(sec) {
  const m = Math.floor(sec / 60);
  const s = Math.floor(sec % 60);
  return m + ":" + String(s).padStart(2, "0");
}

function buildPassage() {
  passageEl.innerHTML = "";
  const words = text.split(" ");
  words.forEach((word, w) => {
    const wordEl = document.createElement("span");
    wordEl.className = "word";
    const letters = w < words.length - 1 ? word + " " : word;
    for (const letter of letters) {
      const span = document.createElement("span");
      span.className = "ch";
      span.textContent = letter;
      wordEl.appendChild(span);
    }
    passageEl.appendChild(wordEl);
  });
}

function paint() {
  const letters = passageEl.querySelectorAll(".ch");
  letters.forEach((span, i) => {
    span.className = "ch";
    if (i < typed.length) {
      span.classList.add(typed[i] === text[i] ? "ok" : "bad");
      if (text[i] === " " && typed[i] !== text[i]) span.classList.add("sp");
    } else if (i === typed.length && state === "running") {
      span.classList.add("cur");
    }
  });
}

function updateStats() {
  const acc = getAccuracy();
  get("wpm").textContent = getWpm();
  get("acc").textContent = acc + "%";
  get("acc").className = acc >= 95 ? "green" : "red";
  const sec = secondsPassed();
  get("time").textContent = mode === "timed" ? formatTime(Math.max(60 - sec, 0)) : formatTime(sec);
}

function newTest() {
  clearInterval(timer);
  state = "idle";
  app.dataset.state = "idle";
  typed = "";
  keystrokes = 0;
  mistakes = 0;
  testEl.hidden = false;
  resultsEl.hidden = true;
  get("confetti").hidden = true;

  const list = data[difficulty] || [];
  text = list[Math.floor(Math.random() * list.length)].text;
  buildPassage();
  paint();

  get("wpm").textContent = "0";
  get("acc").textContent = "100%";
  get("acc").className = "red";
  get("time").textContent = mode === "timed" ? "1:00" : "0:00";
}

function startTest() {
  if (state !== "idle") return;
  state = "running";
  app.dataset.state = "running";
  startTime = Date.now();
  passageEl.focus();
  paint();
  timer = setInterval(() => {
    updateStats();
    if (mode === "timed" && secondsPassed() >= 60) finishTest();
  }, 200);
}

function finishTest() {
  clearInterval(timer);
  state = "done";
  app.dataset.state = "done";
  updateStats();

  const wpm = getWpm();
  const acc = getAccuracy();
  const ok = correctChars();
  const err = Math.max(typed.length - ok, 0);
  const prevBest = getBest();
  const isNewBest = wpm > prevBest;

  if (isNewBest) {
    localStorage.setItem("best", String(wpm));
    showBest();
  }

  testEl.hidden = true;
  resultsEl.hidden = false;

  const iconWrap = get("r-icon-wrap");
  const icon = get("r-icon");
  if (prevBest === 0) {
    iconWrap.className = "icon-wrap";
    icon.src = "./assets/images/icon-completed.svg";
    get("r-title").textContent = "Baseline Established!";
    get("r-sub").textContent = "You've set the bar. Now the real challenge begins-time to beat it.";
    get("again").firstChild.textContent = "Beat This Score ";
    get("confetti").hidden = true;
  } else if (isNewBest) {
    iconWrap.className = "icon-wrap pb-badge";
    icon.src = "./assets/images/icon-new-pb.svg";
    get("r-title").textContent = "High Score Smashed!";
    get("r-sub").textContent = "You're getting faster. That was incredible typing.";
    get("again").firstChild.textContent = "Beat This Score ";
    get("confetti").hidden = false;
  } else {
    iconWrap.className = "icon-wrap";
    icon.src = "./assets/images/icon-completed.svg";
    get("r-title").textContent = "Test Complete!";
    get("r-sub").textContent = "Solid run. Keep pushing to beat your high score.";
    get("again").firstChild.textContent = "Go Again ";
    get("confetti").hidden = true;
  }

  get("r-wpm").textContent = String(wpm);
  get("r-acc").textContent = acc + "%";
  get("r-ok").textContent = String(ok);
  get("r-err").textContent = String(err);
}

function handleKey(e) {
  if (state === "done") return;
  if (e.ctrlKey || e.metaKey || e.altKey) return;

  if (state === "idle") {
    if (e.key.length === 1) {
      startTest();
    } else {
      return;
    }
  }

  if (e.key === "Backspace") {
    e.preventDefault();
    typed = typed.slice(0, -1);
    paint();
    updateStats();
    return;
  }

  if (e.key.length === 1 && typed.length < text.length) {
    e.preventDefault();
    keystrokes++;
    if (e.key !== text[typed.length]) mistakes++;
    typed += e.key;
    paint();
    updateStats();
    if (typed.length === text.length) finishTest();
  }
}

document.querySelectorAll("[data-diff]").forEach((btn) => {
  btn.addEventListener("click", () => {
    difficulty = btn.dataset.diff;
    document.querySelectorAll("[data-diff]").forEach((b) => {
      b.setAttribute("aria-pressed", String(b === btn));
    });
    newTest();
  });
});

document.querySelectorAll("[data-mode]").forEach((btn) => {
  btn.addEventListener("click", () => {
    mode = btn.dataset.mode;
    document.querySelectorAll("[data-mode]").forEach((b) => {
      b.setAttribute("aria-pressed", String(b === btn));
    });
    newTest();
  });
});

get("start").addEventListener("click", startTest);
passageEl.addEventListener("click", startTest);
get("restart").addEventListener("click", newTest);
get("again").addEventListener("click", newTest);
document.addEventListener("keydown", handleKey);

fetch("./data.json")
  .then((res) => res.json())
  .then((json) => {
    data = json;
    showBest();
    newTest();
  });
