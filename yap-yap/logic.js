// Yap Yap: oyunun kuralları. Ekrandan bağımsız, test edilebilir saf kod.
// Konumlar oran olarak tutulur: x ve y 0..1 arası (alanın genişliği / yüksekliği).

export const DURATION = 60;          // saniye
export const METER_MAX = 100;        // gevezelik göstergesi dolunca oyun biter
export const BALLOON_W = 0.46;       // balonun alan genişliğine oranı

// Lafa düşen balonlar: kanalda "konuşup yapmamak".
export const LAF = [
  "Yarın başlarım",
  "Önce bir video daha izleyeyim",
  "Aslında şöyle düşünüyorum…",
  "Kamera iyi değil ki",
  "Konu tam oturmadı",
  "Kimse izlemez zaten",
  "Önce logoyu yapayım",
  "Mükemmel olunca yüklerim",
  "Bir de şu kanala bakayım",
  "Pazartesi sıfırdan başlarım",
  "Algoritma bozuk",
  "Ses biraz kötü çıktı",
  "Fikrim çalınır mı acaba",
  "Bir ekipman daha alayım",
  "Önce herkese anlatayım",
  "Moodum yok bugün",
];

// İş balonları: kanalı gerçekten büyüten küçük adımlar.
export const IS = [
  "10 dakika senaryo yaz",
  "Kamerayı aç",
  "İlk cümleyi kaydet",
  "30 saniyelik kısa çek",
  "Başlığı yaz",
  "Kapak fotoğrafı çek",
  "Videoyu kes, bitir",
  "Yükle butonuna bas",
  "Bir yoruma cevap ver",
  "Yarının konusunu not al",
  "Girişi baştan çek",
  "Açıklamayı yaz",
  "Ses kaydını yap",
  "Tek sahneyi kurgula",
];

// Oyun bitince "bugün yapacağın tek iş" olarak verilen gerçek öneriler.
export const TODAY = [
  "Telefonu yatay tut, 30 saniye kendini anlat ve kaydet.",
  "Bir sonraki videonun başlığını şimdi yaz, değiştirme.",
  "En eski taslağını aç, sadece ilk sahneyi bitir.",
  "Kanalındaki son yoruma cevap ver.",
  "10 dakikalık sayaç kur, sadece senaryo yaz.",
  "Bugün bir kısa video yükle, mükemmel olmasın.",
  "Yarın çekeceğin konuyu bir cümleyle not al.",
];

const HIT = { laf: 1, is: 3 };
const METER = { lafEscaped: 12, isMissed: 20, isDone: -6 };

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

export function newGame() {
  return {
    t: 0, score: 0, meter: 0, streak: 0, bestStreak: 0,
    done: 0, popped: 0, missed: 0, escaped: 0,
    balloons: [], nextId: 1, spawnIn: 0.4, lastX: -1,
    over: false, reason: null, events: [],
  };
}

function pick(list, rand) { return list[Math.floor(rand() * list.length) % list.length]; }

export function spawn(g, rand = Math.random) {
  const d = difficulty(g.t);
  const kind = rand() < d.isChance ? "is" : "laf";
  // Bir önceki balonun üstüne binmesin diye diğer yarıya kaydır.
  let x = rand() * (1 - BALLOON_W);
  if (g.lastX >= 0 && Math.abs(x - g.lastX) < BALLOON_W * 0.7) {
    x = g.lastX < (1 - BALLOON_W) / 2 ? (1 - BALLOON_W) - rand() * 0.08 : rand() * 0.08;
  }
  g.lastX = x;
  const heavy = kind === "laf" && rand() < 0.25; // uzun laf: iki dokunuş ister
  const b = {
    id: g.nextId++, kind, text: pick(kind === "is" ? IS : LAF, rand),
    x, y: -0.12, hp: heavy ? 2 : 1, speed: d.speed * (0.85 + rand() * 0.3),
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
    if (b.y < 1) { keep.push(b); continue; }
    if (b.kind === "is") {
      g.missed++; g.streak = 0; addMeter(g, METER.isMissed);
      g.events.push({ type: "miss", id: b.id, x: b.x });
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

// Balona dokun. Kazanılan puanı döndürür (0 = bir şey olmadı).
export function tap(g, id) {
  if (g.over) return 0;
  const i = g.balloons.findIndex((b) => b.id === id);
  if (i < 0) return 0;
  const b = g.balloons[i];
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

export function title(g) {
  if (g.reason === "meter") return "Laf kazandı";
  if (g.done >= 20) return "Konuşmadın, yaptın";
  if (g.done >= 10) return "İşe geçtin";
  return "Süre bitti";
}

export function todayTask(rand = Math.random) { return pick(TODAY, rand); }

export const BEST_KEY = "yapyap-best";
export function loadBest(storage) {
  try { const n = Number(storage?.getItem(BEST_KEY)); return Number.isFinite(n) && n > 0 ? Math.floor(n) : 0; }
  catch { return 0; }
}
export function saveBest(storage, score) {
  const best = Math.max(loadBest(storage), score);
  try { storage?.setItem(BEST_KEY, String(best)); } catch {}
  return best;
}
