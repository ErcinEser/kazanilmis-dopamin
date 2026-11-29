// Ajan: Yap Yap oyununu oynayan ve nesil nesil kendini geliştiren sade ajan.
// Ekrandan bağımsız, test edilebilir saf kod. Oyunun gerçek kurallarını kullanır.
import { newGame, step, tap } from "../yap-yap/logic.js";

export const GAMES = 20;        // her ajanın karnesi: bu kadar oyunun ortalaması
export const GENERATIONS = 30;
export const EXAM_GAMES = 100;  // sınav: evrim sırasında hiç görülmeyen oyunlar
const DT = 0.05;                // oyunun bir adımı (saniye)

// Ajanın 3 ayarı ve sınırları.
export const LIMITS = {
  isBias: [0, 1],    // 0: hep lafa git, 1: hep işe git
  speed: [0.5, 6],   // saniyede dokunuş
  urgency: [0, 2],   // 0: konuma bakma, 2: en alttaki (kaçmak üzere olan) balona git
};
const KEYS = Object.keys(LIMITS);

// Tohumlu rastgele sayı üreteci: aynı tohum her zaman aynı oyunu verir.
export function rng(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const clamp = (v, [lo, hi]) => Math.min(hi, Math.max(lo, v));

// Acele eden ıskalar: hız arttıkça isabet düşer (insandaki gibi).
export function accuracy(speed) {
  return Math.min(1, Math.max(0.2, 1.05 - 0.13 * speed));
}

export function randomAgent(rand) {
  const a = {};
  for (const k of KEYS) { const [lo, hi] = LIMITS[k]; a[k] = lo + rand() * (hi - lo); }
  return a;
}

// 1. nesil bir acemidir: yavaş dokunur, gerisi rastgele. Gelişecek yeri olsun diye.
export function noviceAgent(rand) {
  const a = randomAgent(rand);
  a.speed = 0.5 + rand() * 0.5;
  return a;
}

// Çocuk: ebeveynin ayarları, her biri biraz oynatılmış.
export function mutate(agent, rand, amount = 0.18) {
  const child = {};
  for (const k of KEYS) {
    const [lo, hi] = LIMITS[k];
    const nudge = (rand() + rand() + rand() - 1.5) / 1.5; // -1..1, ortası sık
    child[k] = clamp(agent[k] + nudge * amount * (hi - lo), LIMITS[k]);
  }
  return child;
}

// Ekrandaki balonlardan ajanın seçeceği (yoksa null).
export function choose(agent, balloons) {
  let best = null, bestV = -Infinity;
  for (const b of balloons) {
    if (b.y < 0) continue; // henüz ekrana girmedi
    const v = (b.kind === "is" ? agent.isBias : 1 - agent.isBias) + agent.urgency * b.y;
    if (v > bestV) { bestV = v; best = b; }
  }
  return best;
}

// Tek oyun oynat; skoru döndür.
export function playGame(agent, seed) {
  const world = rng(seed);          // balonların gelişi
  const hand = rng(seed ^ 0x9e3779b9); // ajanın ıskaları
  const g = newGame();
  const wait = 1 / agent.speed;
  const acc = accuracy(agent.speed);
  let ready = wait;
  while (!g.over) {
    step(g, DT, world);
    g.events.length = 0;
    ready -= DT;
    while (ready <= 0 && !g.over) {
      ready += wait;
      const b = choose(agent, g.balloons);
      if (b && hand() < acc) tap(g, b.id);
    }
  }
  return { score: g.score, done: g.done, missed: g.missed, reason: g.reason };
}

// Karne: aynı oyun listesinde ortalama skor (herkes aynı oyunları oynar, kıyas adil olsun).
export function evaluate(agent, seeds) {
  let total = 0;
  for (const s of seeds) total += playGame(agent, s).score;
  return total / seeds.length;
}

export function seedList(base, n) {
  return Array.from({ length: n }, (_, i) => (base + i * 7919) >>> 0);
}

// Evrim: her nesilde bir çocuk; daha iyiyse yerine geçer, değilse elenir.
// Üreteçtir: ekranda nesil nesil göstermek için her nesli tek tek verir.
export function* evolveSteps(seed, { generations = GENERATIONS, games = GAMES } = {}) {
  const rand = rng(seed);
  const seeds = seedList(seed + 1000, games);
  let agent = noviceAgent(rand);
  let score = evaluate(agent, seeds);
  yield { gen: 1, agent, score, childScore: score, accepted: true };
  for (let gen = 2; gen <= generations; gen++) {
    const child = mutate(agent, rand);
    const childScore = evaluate(child, seeds);
    const accepted = childScore > score;
    if (accepted) { agent = child; score = childScore; }
    yield { gen, agent, score, childScore, accepted };
  }
}

export function evolve(seed, opts) { return [...evolveSteps(seed, opts)]; }

// Sınav: ilk ve son ajanı, evrimde hiç kullanılmayan oyunlarda karşılaştır.
export function exam(first, last, seed, n = EXAM_GAMES) {
  const seeds = seedList(seed + 500000, n);
  return { first: evaluate(first, seeds), last: evaluate(last, seeds) };
}
