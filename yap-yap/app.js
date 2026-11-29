import {
  DURATION, METER_MAX, BALLOON_W, newGame, step, tap, drainEvents, multiplier, resultKey,
} from "./logic.js";
import { CHAPTERS, TODAY, chapterById, gameOptions } from "./content.js";
import {
  loadProgress, saveProgress, applyResult, isUnlocked, nextMilestone, milestoneProgress, MILESTONES,
} from "./progress.js";
import { detectLang, saveLang, makeT, formatNum } from "./i18n.js";
import { createFx, createSound } from "./fx.js";
import { characterSVG } from "./char.js";
import { createInput } from "./input.js";
import { ACHIEVEMENTS, newlyEarned, achievementById } from "./achievements.js";
import { makeStorage, unlockAchievement, haptic, onBack, exitApp, setupScreen, platform } from "./platform.js";

const $ = (id) => document.getElementById(id);
const field = $("field");
const store = makeStorage((() => { try { return window.localStorage; } catch { return null; } })());
setupScreen();
const fx = createFx($("fx"), field);
const sound = createSound(store);

let lang = detectLang(store, navigator.language);
let t = makeT(lang);
let progress = loadProgress(store);
if (!isUnlocked(progress, chapterById(progress.chapter))) progress.chapter = "vlog";

let game = null;
let chapter = chapterById(progress.chapter);
let last = 0;
let raf = 0;
let happyUntil = 0;
let mood = "";
let hero = null;
const nodes = new Map(); // balon id → düğme

const COLORS = { is: "#ffb547", laf: "#9d8cff", bad: "#ff5a7a", cyan: "#5ee7ff" };

const fmt = (n) => formatNum(n, lang);
const compact = (n) => {
  try { return new Intl.NumberFormat(lang === "tr" ? "tr-TR" : "en-US", { notation: "compact" }).format(n); }
  catch { return String(n); }
};

function setScreen(s) { document.body.dataset.screen = s; }
const playing = () => document.body.dataset.screen === "play" && game && !game.over;

// --- Dil ---
function applyLang() {
  t = makeT(lang);
  document.documentElement.lang = lang;
  for (const el of document.querySelectorAll("[data-i18n]")) el.textContent = t(el.dataset.i18n);
  for (const el of document.querySelectorAll("[data-i18n-aria]")) el.setAttribute("aria-label", t(el.dataset.i18nAria));
  $("lang").textContent = lang === "tr" ? "EN" : "TR";
  for (const id of ["stage", "start-char", "end-char"]) {
    const old = $(id).querySelector(".char")?.dataset.mood;
    $(id).innerHTML = characterSVG(t("character"));
    if (old) $(id).querySelector(".char").dataset.mood = old;
  }
  hero = $("stage").querySelector(".char");
  mood = "";
  $("start-char").querySelector(".char").dataset.mood = "happy";
  renderChannel();
}

$("lang").addEventListener("click", () => {
  lang = lang === "tr" ? "en" : "tr";
  saveLang(store, lang);
  applyLang();
});

// --- Kanal ekranı ---
function renderBar(el, subs) { el.style.width = `${Math.round(milestoneProgress(subs) * 100)}%`; }
function goalText(subs) {
  const n = nextMilestone(subs);
  return n === null ? t("allGoals") : t("nextGoal", { n: fmt(n) });
}

function renderChannel() {
  $("subs").textContent = fmt(progress.subs);
  renderBar($("subs-bar"), progress.subs);
  $("next-goal").textContent = goalText(progress.subs);
  $("plaques").replaceChildren(...MILESTONES.map((m) => {
    const li = document.createElement("li");
    li.className = progress.plaques.includes(m) ? "got" : "";
    li.textContent = compact(m);
    li.title = `${fmt(m)} ${t("subs")}`;
    return li;
  }));
  $("chapters").replaceChildren(...CHAPTERS.map((ch, i) => {
    const open = isUnlocked(progress, ch);
    const b = document.createElement("button");
    b.type = "button";
    b.className = `chapter${ch.id === chapter.id ? " on" : ""}`;
    b.setAttribute("role", "radio");
    b.setAttribute("aria-checked", String(ch.id === chapter.id));
    b.disabled = !open;
    const sub = open
      ? `${t("best")}: ${fmt(progress.best[ch.id] || 0)}`
      : t("lockedAt", { n: compact(ch.unlockAt) });
    b.innerHTML = `<span class="ch-num">${i + 1}</span><span class="ch-name"></span><span class="ch-sub"></span>`;
    b.querySelector(".ch-name").textContent = ch.name[lang];
    b.querySelector(".ch-sub").textContent = sub;
    b.addEventListener("click", () => {
      chapter = ch;
      progress = { ...progress, chapter: ch.id };
      saveProgress(store, progress);
      renderChannel();
      b.isConnected || $("chapters").querySelector(".chapter.on")?.focus();
    });
    return b;
  }));
  $("twist").textContent = `${chapter.twist[lang]} ${t("gainInfo", { n: fmt(chapter.gain) })}`;
  const have = progress.achievements;
  $("achv-summary").textContent = t("achvTitle", { n: have.length, total: ACHIEVEMENTS.length });
  $("achv-list").replaceChildren(...ACHIEVEMENTS.map((a) => {
    const el = document.createElement("li");
    el.className = have.includes(a.id) ? "got" : "";
    el.innerHTML = "<strong></strong><span></span>";
    el.firstChild.textContent = a.name[lang];
    el.lastChild.textContent = a.desc[lang];
    return el;
  }));
}

// --- Balonlar ---
function tagText(b) { return b.kind === "laf" ? t("tagLaf") : t("tagIs"); }

function makeBalloon(b) {
  const el = document.createElement("button");
  el.type = "button";
  // Sahte iş, gerçek iş balonuyla aynı görünür: ayırt etmek için okumak gerekir.
  const look = b.kind === "fake" ? "is" : b.kind;
  el.className = `balloon ${look}${b.hp > 1 ? " heavy" : ""}`;
  el.style.left = `${b.x * 100}%`;
  el.style.width = `${BALLOON_W * 100}%`;
  el.setAttribute("aria-label", `${look === "is" ? t("isLabel") : t("lafLabel")}: ${b.text}`);
  el.innerHTML = `<span class="bubble"><span class="tag"></span><span class="txt"></span></span>`;
  const tag = el.querySelector(".tag");
  tag.textContent = tagText(b);
  if (b.hp > 1) tag.dataset.extra = t("twoTaps");
  el.querySelector(".txt").textContent = b.text;
  el.querySelector(".bubble").style.animationDelay = `${-Math.random() * 1.6}s`;
  el.addEventListener("pointerdown", (e) => { e.preventDefault(); hit(b.id); });
  el.addEventListener("keydown", (e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); hit(b.id); } });
  field.appendChild(el);
  nodes.set(b.id, el);
  return el;
}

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
  requestAnimationFrame(() => hero.classList.add("jump"));
}

function buzz(ms) { haptic(ms); }

function hit(id) {
  if (!playing()) return;
  tap(game, id);
  handleEvents();
  renderHud();
}

// Nişangahla vuruş: nişangahın altındaki (ya da en yakın) balon.
function hitAt(fxr, fyr) {
  const px = fxr * field.clientWidth, py = fyr * field.clientHeight;
  const fr = field.getBoundingClientRect();
  let best = null, bestD = 70;
  for (const [id, el] of nodes) {
    if (el.disabled) continue;
    const r = el.getBoundingClientRect();
    const x0 = r.left - fr.left, y0 = r.top - fr.top;
    const dx = Math.max(x0 - px, 0, px - (x0 + r.width));
    const dy = Math.max(y0 - py, 0, py - (y0 + r.height));
    const d = Math.hypot(dx, dy);
    if (d < bestD) { bestD = d; best = id; }
  }
  if (best !== null) hit(best);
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
      const el = nodes.get(ev.id);
      if (el) { el.classList.add("cracked"); el.querySelector(".tag").dataset.extra = t("oneMore"); }
      sound.play("crack");
    } else if (ev.type === "fake") {
      removeNode(ev.id, "gone");
      float(t("fakeFloat"), ev.x, ev.y, "bad");
      fx.burst(...center(ev.x, ev.y), COLORS.bad, 14, 0.9);
      shake(); sound.play("miss"); buzz(60);
    } else if (ev.type === "dodge") {
      removeNode(ev.id, "gone");
      float(t("dodgeFloat"), ev.x, 0.88, "laf");
    } else if (ev.type === "miss") {
      removeNode(ev.id, "gone");
      float(t("missFloat"), ev.x, 0.88, "bad");
      fx.burst(...center(ev.x, 0.95), COLORS.bad, 10, 0.6);
      shake(); sound.play("miss"); buzz(60);
    } else if (ev.type === "escape") {
      removeNode(ev.id, "gone");
      float(t("escapeFloat"), ev.x, 0.88, "bad");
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
  const sway = game.opt.sway > 0;
  for (const b of game.balloons) {
    const el = nodes.get(b.id);
    if (!el) continue;
    el.style.transform = `translateY(${b.y * h}px)`;
    if (sway) el.style.left = `${b.x * 100}%`;
  }
  handleEvents();
  if (!game.over) { renderHud(); raf = requestAnimationFrame(frame); }
}

function start() {
  if (!isUnlocked(progress, chapter)) chapter = chapterById("vlog");
  sound.unlock();
  sound.play("start");
  cancelAnimationFrame(raf);
  field.replaceChildren();
  nodes.clear();
  fx.clear();
  game = newGame(gameOptions(chapter, lang));
  happyUntil = 0;
  document.body.dataset.chapter = chapter.id;
  setScreen("play");
  fx.resize();
  input.reset();
  renderHud();
  last = performance.now();
  raf = requestAnimationFrame(frame);
}

function end() {
  cancelAnimationFrame(raf);
  const r = applyResult(progress, chapter, game.score, CHAPTERS);
  progress = r.progress;
  const earned = newlyEarned(progress.achievements, { game, chapterId: chapter.id, progress });
  progress = { ...progress, achievements: [...progress.achievements, ...earned] };
  earned.forEach(unlockAchievement);
  saveProgress(store, progress);
  const lost = game.reason === "meter";
  sound.play(lost ? "lose" : "win");
  $("end-char").querySelector(".char").dataset.mood = lost ? "sad" : game.done >= 10 ? "happy" : "neutral";
  $("end-title").textContent = t(resultKey(game));
  $("final").textContent = fmt(game.score);
  $("new-best").hidden = !r.newBest;
  $("gained").textContent = t("gained", { n: fmt(r.gained) });
  renderBar($("end-bar"), progress.subs);
  $("end-goal").textContent = `${fmt(progress.subs)} ${t("subs")} · ${goalText(progress.subs)}`;
  $("news").replaceChildren(
    ...r.plaques.map((m) => li(t("plaque", { n: fmt(m) }), "plaque")),
    ...r.unlocked.map((id) => li(t("unlockedCh", { name: chapterById(id).name[lang] }), "unlock")),
    ...earned.map((id) => li(t("newAchv", { name: achievementById(id).name[lang] }), "achv")),
  );
  if (r.unlocked.length) { chapter = chapterById(r.unlocked.at(-1)); progress.chapter = chapter.id; saveProgress(store, progress); }
  $("s-done").textContent = game.done;
  $("s-popped").textContent = game.popped;
  $("s-missed").textContent = game.missed;
  $("s-streak").textContent = game.bestStreak;
  $("s-fooled").textContent = game.fooled;
  $("s-fooled-row").hidden = !game.opt.fake.length;
  const list = TODAY[lang];
  $("today").textContent = list[Math.floor(Math.random() * list.length)];
  document.documentElement.style.setProperty("--danger", "0");
  setTimeout(() => { field.replaceChildren(); nodes.clear(); fx.clear(); }, 300);
  renderChannel();
  setScreen("end");
  if (r.plaques.length || r.unlocked.length || earned.length) {
    const [px, py] = [innerWidth / 2, innerHeight / 3];
    fx.burst(px, py, COLORS.cyan, 30, 1.4);
  }
  $("again").focus({ preventScroll: true });
}

function li(text, cls) {
  const el = document.createElement("li");
  el.className = cls;
  el.textContent = text;
  return el;
}

function back() {
  renderChannel();
  setScreen("start");
  $("play").focus({ preventScroll: true });
}

const input = createInput({
  cursor: $("cursor"),
  area: field,
  isPlaying: playing,
  onHit: hitAt,
  onStart: () => { if (!playing()) start(); },
});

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
$("back").addEventListener("click", back);
applyLang();

// Steam açık değilken kazanılan başarımlar, Steam açılınca da işlensin.
progress.achievements.forEach(unlockAchievement);

// Android geri tuşu: oyunda kanala dön, sonuçta kanala dön, kanalda uygulamadan çık.
onBack(() => {
  const s = document.body.dataset.screen;
  if (s === "play") { cancelAnimationFrame(raf); game.over = true; field.replaceChildren(); nodes.clear(); fx.clear(); document.documentElement.style.setProperty("--danger", "0"); back(); }
  else if (s === "end") back();
  else exitApp();
});

if ("serviceWorker" in navigator && /^https?:$/.test(location.protocol) && platform === "web") {
  navigator.serviceWorker.register("./sw.js").catch(() => {});
}
