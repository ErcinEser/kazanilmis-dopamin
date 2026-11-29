import {
  DURATION, METER_MAX, BALLOON_W, newGame, step, tap, drainEvents, multiplier,
  title, todayTask, loadBest, saveBest,
} from "./logic.js";
import { createFx, createSound } from "./fx.js";
import { characterSVG } from "./char.js";

const $ = (id) => document.getElementById(id);
const field = $("field");
const store = (() => { try { return window.localStorage; } catch { return null; } })();
const fx = createFx($("fx"), field);
const sound = createSound(store);

$("stage").innerHTML = characterSVG();
$("start-char").innerHTML = characterSVG();
$("end-char").innerHTML = characterSVG();
const hero = $("stage").querySelector(".char");
$("start-char").querySelector(".char").dataset.mood = "happy";

let game = null;
let last = 0;
let raf = 0;
let happyUntil = 0;
let mood = "";
const nodes = new Map(); // balon id → düğme

const COLORS = { is: "#ffb547", laf: "#9d8cff", bad: "#ff5a7a", cyan: "#5ee7ff" };

function setScreen(s) { document.body.dataset.screen = s; }

function showBest() {
  const b = loadBest(store);
  $("best-start").textContent = b;
  $("best-end").textContent = b;
}

function makeBalloon(b) {
  const el = document.createElement("button");
  el.type = "button";
  el.className = `balloon ${b.kind}${b.hp > 1 ? " heavy" : ""}`;
  el.style.left = `${b.x * 100}%`;
  el.style.width = `${BALLOON_W * 100}%`;
  el.setAttribute("aria-label", `${b.kind === "is" ? "İş" : "Laf"}: ${b.text}`);
  el.innerHTML = `<span class="bubble"><span class="tag">${b.kind === "is" ? "İŞ" : "LAF"}</span><span class="txt"></span></span>`;
  el.querySelector(".txt").textContent = b.text;
  // Her balon kendi hızında sallansın, hepsi aynı anda sallanmasın.
  el.querySelector(".bubble").style.animationDelay = `${-Math.random() * 1.6}s`;
  // pointerdown: parmak değer değmez sayılsın, "click"in gecikmesini bekleme.
  el.addEventListener("pointerdown", (e) => { e.preventDefault(); hit(b.id); });
  el.addEventListener("keydown", (e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); hit(b.id); } });
  field.appendChild(el);
  nodes.set(b.id, el);
  return el;
}

// Balonun ortasının efekt katmanındaki konumu (piksel).
function center(x, y) {
  return [(x + BALLOON_W / 2) * field.clientWidth, Math.max(0, y) * field.clientHeight + 33];
}

function float(text, x, y, cls) {
  const el = document.createElement("span");
  el.className = `float ${cls}`;
  el.textContent = text;
  el.style.left = `${(x + BALLOON_W / 2) * 100}%`;
  el.style.top = `${Math.max(0, y) * 100}%`;
  field.appendChild(el);
  setTimeout(() => el.remove(), 800);
}

function shake() {
  field.classList.remove("shake");
  void field.offsetWidth;
  field.classList.add("shake");
}

function jump() {
  hero.classList.remove("jump");
  void hero.getBBox?.();
  requestAnimationFrame(() => hero.classList.add("jump"));
}

function buzz(ms) { try { navigator.vibrate?.(ms); } catch {} }

function hit(id) {
  if (!game || game.over) return;
  tap(game, id);
  handleEvents();
  renderHud();
}

function removeNode(id, cls) {
  const el = nodes.get(id);
  if (!el) return;
  nodes.delete(id);
  el.classList.add(cls);
  el.disabled = true;
  setTimeout(() => el.remove(), 260);
}

function handleEvents() {
  for (const ev of drainEvents(game)) {
    if (ev.type === "pop") {
      removeNode(ev.id, "popped");
      float(`+${ev.points}`, ev.x, ev.y, "laf");
      fx.burst(...center(ev.x, ev.y), COLORS.laf, 12, 0.8);
      sound.play("pop");
    } else if (ev.type === "do") {
      removeNode(ev.id, "done");
      float(ev.mult > 1 ? `+${ev.points} ×${ev.mult}` : `+${ev.points}`, ev.x, ev.y, "is");
      const [px, py] = center(ev.x, ev.y);
      fx.ring(px, py, COLORS.is);
      fx.burst(px, py, COLORS.is, 14 + ev.mult * 6, 1 + ev.mult * 0.15);
      if (ev.mult > 1) fx.burst(px, py, COLORS.cyan, ev.mult * 4, 1.2);
      sound.play("do", ev.mult);
      happyUntil = performance.now() + 700;
      jump();
      buzz(15);
    } else if (ev.type === "crack") {
      nodes.get(ev.id)?.classList.add("cracked");
      sound.play("crack");
    } else if (ev.type === "miss") {
      removeNode(ev.id, "gone");
      float("İş kaçtı", ev.x, 0.88, "bad");
      fx.burst(...center(ev.x, 0.95), COLORS.bad, 10, 0.6);
      shake(); sound.play("miss"); buzz(60);
    } else if (ev.type === "escape") {
      removeNode(ev.id, "gone");
      float("Laf birikti", ev.x, 0.88, "bad");
      shake(); sound.play("escape");
    } else if (ev.type === "over") end();
  }
}

function setMood(m) {
  if (m === mood) return;
  mood = m;
  hero.dataset.mood = m;
  document.body.dataset.moodBg = m;
}

function renderHud() {
  $("score").textContent = game.score;
  $("time").textContent = Math.max(0, Math.ceil(DURATION - game.t));
  $("mult").textContent = `×${multiplier(game.streak)}`;
  const k = game.meter / METER_MAX;
  const pct = Math.round(k * 100);
  $("meter-fill").style.width = `${pct}%`;
  $("meter").setAttribute("aria-valuenow", pct);
  $("meter").classList.toggle("danger", pct >= 70);
  document.documentElement.style.setProperty("--danger", k.toFixed(2));
  setMood(performance.now() < happyUntil ? "happy" : pct >= 60 ? "sad" : "neutral");
}

function frame(now) {
  const dt = (now - last) / 1000;
  last = now;
  const before = game.nextId;
  step(game, dt);
  for (let id = before; id < game.nextId; id++) {
    const b = game.balloons.find((x) => x.id === id);
    if (b) makeBalloon(b);
  }
  const h = field.clientHeight;
  for (const b of game.balloons) {
    const el = nodes.get(b.id);
    if (el) el.style.transform = `translateY(${b.y * h}px)`;
  }
  handleEvents();
  if (!game.over) { renderHud(); raf = requestAnimationFrame(frame); }
}

function start() {
  sound.unlock();
  sound.play("start");
  cancelAnimationFrame(raf);
  field.replaceChildren();
  nodes.clear();
  fx.clear();
  game = newGame();
  happyUntil = 0;
  setScreen("play");
  fx.resize();
  renderHud();
  last = performance.now();
  raf = requestAnimationFrame(frame);
}

function end() {
  cancelAnimationFrame(raf);
  const prev = loadBest(store);
  const best = saveBest(store, game.score);
  const lost = game.reason === "meter";
  sound.play(lost ? "lose" : "win");
  $("end-char").querySelector(".char").dataset.mood = lost ? "sad" : game.done >= 10 ? "happy" : "neutral";
  $("end-title").textContent = title(game);
  $("final").textContent = game.score;
  $("new-best").hidden = !(game.score > prev && game.score > 0);
  $("s-done").textContent = game.done;
  $("s-popped").textContent = game.popped;
  $("s-missed").textContent = game.missed;
  $("s-streak").textContent = game.bestStreak;
  $("today").textContent = todayTask();
  $("best-end").textContent = best;
  $("best-start").textContent = best;
  document.documentElement.style.setProperty("--danger", "0");
  setTimeout(() => { field.replaceChildren(); nodes.clear(); fx.clear(); }, 300);
  setScreen("end");
  $("again").focus({ preventScroll: true });
}

function renderSound() { $("sound").setAttribute("aria-pressed", String(sound.on)); }
$("sound").addEventListener("click", () => { sound.toggle(); renderSound(); sound.play("pop"); });
renderSound();

// Uygulama arkaya atılınca oyun dursun, dönünce kaldığı yerden devam etsin.
document.addEventListener("visibilitychange", () => {
  if (!game || game.over) return;
  if (document.hidden) cancelAnimationFrame(raf);
  else { last = performance.now(); raf = requestAnimationFrame(frame); }
});

$("play").addEventListener("click", start);
$("again").addEventListener("click", start);
showBest();

if ("serviceWorker" in navigator && location.protocol !== "file:") {
  navigator.serviceWorker.register("./sw.js").catch(() => {});
}
