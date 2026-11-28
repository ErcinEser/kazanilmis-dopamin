import {
  DURATION, METER_MAX, BALLOON_W, newGame, step, tap, drainEvents, multiplier,
  title, todayTask, loadBest, saveBest,
} from "./logic.js";

const $ = (id) => document.getElementById(id);
const field = $("field");
const store = (() => { try { return window.localStorage; } catch { return null; } })();

let game = null;
let last = 0;
let raf = 0;
const nodes = new Map(); // balon id → düğme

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
  el.innerHTML = `<span class="tag">${b.kind === "is" ? "İŞ" : "LAF"}</span><span class="txt"></span>`;
  el.querySelector(".txt").textContent = b.text;
  // pointerdown: parmak değer değmez sayılsın, "click"in gecikmesini bekleme.
  el.addEventListener("pointerdown", (e) => { e.preventDefault(); hit(b.id); });
  el.addEventListener("keydown", (e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); hit(b.id); } });
  field.appendChild(el);
  nodes.set(b.id, el);
  return el;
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

function flash(cls) {
  field.classList.remove("hurt", "good");
  void field.offsetWidth;
  field.classList.add(cls);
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
    if (ev.type === "pop") { removeNode(ev.id, "popped"); float(`+${ev.points}`, ev.x, ev.y, "laf"); }
    else if (ev.type === "do") {
      removeNode(ev.id, "done");
      float(ev.mult > 1 ? `+${ev.points} ×${ev.mult}` : `+${ev.points}`, ev.x, ev.y, "is");
      buzz(15);
    } else if (ev.type === "crack") nodes.get(ev.id)?.classList.add("cracked");
    else if (ev.type === "miss") { removeNode(ev.id, "gone"); float("İş kaçtı", ev.x, 0.9, "bad"); flash("hurt"); buzz(60); }
    else if (ev.type === "escape") { removeNode(ev.id, "gone"); float("Laf birikti", ev.x, 0.9, "bad"); flash("hurt"); }
    else if (ev.type === "over") end();
  }
}

function renderHud() {
  $("score").textContent = game.score;
  $("time").textContent = Math.max(0, Math.ceil(DURATION - game.t));
  $("mult").textContent = `×${multiplier(game.streak)}`;
  const pct = Math.round((game.meter / METER_MAX) * 100);
  $("meter-fill").style.width = `${pct}%`;
  $("meter").setAttribute("aria-valuenow", pct);
  $("meter").classList.toggle("danger", pct >= 70);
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
  for (const b of game.balloons) {
    const el = nodes.get(b.id);
    if (el) el.style.transform = `translateY(${b.y * field.clientHeight}px)`;
  }
  handleEvents();
  renderHud();
  if (!game.over) raf = requestAnimationFrame(frame);
}

function start() {
  cancelAnimationFrame(raf);
  field.replaceChildren();
  nodes.clear();
  game = newGame();
  renderHud();
  setScreen("play");
  last = performance.now();
  raf = requestAnimationFrame(frame);
}

function end() {
  cancelAnimationFrame(raf);
  const prev = loadBest(store);
  const best = saveBest(store, game.score);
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
  setTimeout(() => { field.replaceChildren(); nodes.clear(); }, 300);
  setScreen("end");
  $("again").focus({ preventScroll: true });
}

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
