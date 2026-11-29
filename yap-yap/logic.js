// Yap Yap: oyunun kuralları. Ekrandan bağımsız, test edilebilir saf kod.
// Konumlar oran olarak tutulur: x ve y 0..1 arası (alanın genişliği / yüksekliği).

import { CHAPTERS } from "./content.js";

export const DURATION = 60;          // saniye
export const METER_MAX = 100;        // gevezelik göstergesi dolunca oyun biter
export const BALLOON_W = 0.46;       // balonun alan genişliğine oranı

const HIT = { laf: 1, is: 3 };
const METER = { lafEscaped: 12, isMissed: 20, isDone: -6, fakeTapped: 10 };

// Bölüm verilmezse ilk bölümün Türkçe cümleleri ve temel kurallar kullanılır.
export const DEFAULTS = {
  laf: CHAPTERS[0].laf.tr, is: CHAPTERS[0].is.tr, fake: [],
  speedMul: 1, heavyChance: 0.25, fakeChance: 0, sway: 0,
};

// Zaman geçtikçe balonlar daha sık ve daha hızlı gelir.
export function difficulty(t) {
  const k = Math.min(1, Math.max(0, t / DURATION));
  return {
    interval: 1.1 - 0.62 * k,   // iki balon arası saniye: 1.1 → 0.48
    speed: 0.15 + 0.17 * k,     // saniyede alanın ne kadarı: 0.15 → 0.32
    isChance: 0.42,
  };
}

export function multiplier(streak) {
  return Math.min(4, 1 + Math.floor(streak / 3));
}

export function newGame(options = {}) {
  const opt = { ...DEFAULTS };
  for (const [k, v] of Object.entries(options)) if (v !== undefined) opt[k] = v;
  if (!opt.fake.length) opt.fakeChance = 0;
  return {
    opt,
    t: 0, score: 0, meter: 0, streak: 0, bestStreak: 0,
    done: 0, popped: 0, missed: 0, escaped: 0, fooled: 0, dodged: 0,
    balloons: [], nextId: 1, spawnIn: 0.4, lastX: -1,
    over: false, reason: null, events: [],
  };
}

function pick(list, rand) { return list[Math.floor(rand() * list.length) % list.length]; }
const clampX = (x) => Math.min(1 - BALLOON_W, Math.max(0, x));

export function spawn(g, rand = Math.random) {
  const o = g.opt;
  const d = difficulty(g.t);
  let kind = rand() < d.isChance ? "is" : "laf";
  // Sahte iş: iş gibi görünen erteleme. Sadece bölüm izin verirse zar atılır.
  if (kind === "laf" && o.fakeChance > 0 && rand() < o.fakeChance) kind = "fake";
  // Bir önceki balonun üstüne binmesin diye diğer yarıya kaydır.
  let x = rand() * (1 - BALLOON_W);
  if (g.lastX >= 0 && Math.abs(x - g.lastX) < BALLOON_W * 0.7) {
    x = g.lastX < (1 - BALLOON_W) / 2 ? (1 - BALLOON_W) - rand() * 0.08 : rand() * 0.08;
  }
  g.lastX = x;
  const heavy = kind === "laf" && rand() < o.heavyChance; // uzun laf: iki dokunuş ister
  const list = kind === "is" ? o.is : kind === "fake" ? o.fake : o.laf;
  const b = {
    id: g.nextId++, kind, text: pick(list, rand),
    x, baseX: x, y: -0.12, hp: heavy ? 2 : 1, speed: d.speed * (0.85 + rand() * 0.3) * o.speedMul,
    phase: o.sway > 0 ? rand() * Math.PI * 2 : 0,
  };
  g.balloons.push(b);
  return b;
}

function addMeter(g, v) { g.meter = Math.min(METER_MAX, Math.max(0, g.meter + v)); }

function finish(g, reason) {
  if (g.over) return;
  g.over = true; g.reason = reason; g.balloons = [];
  g.events.push({ type: "over", reason });
}

// dt saniye ilerlet. Ekrandan çıkan balonlar burada cezalandırılır.
export function step(g, dt, rand = Math.random) {
  if (g.over) return g;
  dt = Math.min(dt, 0.1); // sekme arkadayken birikmiş zaman sıçramasın
  g.t += dt;
  g.spawnIn -= dt;
  while (g.spawnIn <= 0) {
    spawn(g, rand);
    g.spawnIn += difficulty(g.t).interval;
  }
  const keep = [];
  for (const b of g.balloons) {
    b.y += b.speed * dt;
    if (g.opt.sway > 0) b.x = clampX(b.baseX + g.opt.sway * Math.sin(g.t * 2.2 + b.phase));
    if (b.y < 1) { keep.push(b); continue; }
    if (b.kind === "is") {
      g.missed++; g.streak = 0; addMeter(g, METER.isMissed);
      g.events.push({ type: "miss", id: b.id, x: b.x });
    } else if (b.kind === "fake") {
      g.dodged++;
      g.events.push({ type: "dodge", id: b.id, x: b.x });
    } else {
      g.escaped++; addMeter(g, METER.lafEscaped);
      g.events.push({ type: "escape", id: b.id, x: b.x });
    }
  }
  g.balloons = keep;
  if (g.meter >= METER_MAX) finish(g, "meter");
  else if (g.t >= DURATION) finish(g, "time");
  return g;
}

// Balona dokun. Kazanılan puanı döndürür (0 = puan yok).
export function tap(g, id) {
  if (g.over) return 0;
  const i = g.balloons.findIndex((b) => b.id === id);
  if (i < 0) return 0;
  const b = g.balloons[i];
  if (b.kind === "fake") {
    g.balloons.splice(i, 1);
    g.fooled++; g.streak = 0; addMeter(g, METER.fakeTapped);
    g.events.push({ type: "fake", id: b.id, x: b.x, y: b.y });
    if (g.meter >= METER_MAX) finish(g, "meter");
    return 0;
  }
  if (b.kind === "laf") {
    b.hp--;
    if (b.hp > 0) { g.events.push({ type: "crack", id: b.id }); return 0; }
    g.balloons.splice(i, 1);
    g.popped++; g.score += HIT.laf;
    g.events.push({ type: "pop", id: b.id, x: b.x, y: b.y, points: HIT.laf });
    return HIT.laf;
  }
  g.balloons.splice(i, 1);
  g.streak++; g.bestStreak = Math.max(g.bestStreak, g.streak);
  const pts = HIT.is * multiplier(g.streak - 1);
  g.done++; g.score += pts; addMeter(g, METER.isDone);
  g.events.push({ type: "do", id: b.id, x: b.x, y: b.y, points: pts, mult: multiplier(g.streak - 1) });
  return pts;
}

export function drainEvents(g) { const e = g.events; g.events = []; return e; }

// Sonuç başlığının anahtarı; metni dil dosyası verir.
export function resultKey(g) {
  if (g.reason === "meter") return "resLost";
  if (g.done >= 20) return "resGreat";
  if (g.done >= 10) return "resGood";
  return "resTime";
}
