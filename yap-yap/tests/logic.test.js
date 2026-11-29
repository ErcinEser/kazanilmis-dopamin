import test from "node:test";
import assert from "node:assert/strict";
import {
  newGame, step, tap, spawn, difficulty, multiplier, resultKey, drainEvents,
  DURATION, METER_MAX, BALLOON_W,
} from "../logic.js";

function seq(...vals) { let i = 0; return () => vals[i++ % vals.length]; }
function fakeStorage() { const m = new Map(); return { getItem: (k) => m.get(k) ?? null, setItem: (k, v) => m.set(k, v) }; }

test("oyun 60 saniyede süre dolunca biter", () => {
  const g = newGame();
  // Her balonu anında patlat ki gösterge dolmasın.
  for (let i = 0; i < DURATION * 20 + 5 && !g.over; i++) {
    step(g, 0.05);
    for (const b of [...g.balloons]) { tap(g, b.id); tap(g, b.id); }
  }
  assert.equal(g.over, true);
  assert.equal(g.reason, "time");
  assert.ok(g.score > 0);
});

test("hiç dokunmazsan gevezelik dolar ve oyun erken biter", () => {
  const g = newGame();
  while (!g.over) step(g, 0.05);
  assert.equal(g.reason, "meter");
  assert.equal(g.meter, METER_MAX);
  assert.ok(g.t < DURATION);
  assert.equal(resultKey(g), "resLost");
});

test("laf balonu 1 puan, iş balonu 3 puan ve seri katlar", () => {
  const g = newGame();
  const laf = spawn(g, seq(0.9, 0.5, 0.9, 0.5));
  assert.equal(laf.kind, "laf");
  assert.equal(laf.hp, 1);
  assert.equal(tap(g, laf.id), 1);
  const pts = [];
  for (let i = 0; i < 7; i++) { const b = spawn(g, seq(0.1, 0.5, 0.5)); assert.equal(b.kind, "is"); pts.push(tap(g, b.id)); }
  assert.deepEqual(pts, [3, 3, 3, 6, 6, 6, 9]);
  assert.equal(g.score, 1 + 36);
  assert.equal(g.bestStreak, 7);
});

test("uzun laf iki dokunuş ister", () => {
  const g = newGame();
  const b = spawn(g, seq(0.9, 0.5, 0.1, 0.5));
  assert.equal(b.hp, 2);
  assert.equal(tap(g, b.id), 0);
  assert.equal(g.balloons.length, 1);
  assert.equal(tap(g, b.id), 1);
  assert.equal(g.balloons.length, 0);
});

test("kaçan iş seriyi sıfırlar ve göstergeyi doldurur", () => {
  const g = newGame();
  const a = spawn(g, seq(0.1, 0.5, 0.5)); tap(g, a.id);
  assert.equal(g.streak, 1);
  g.spawnIn = 999;
  const b = spawn(g, seq(0.1, 0.5, 0.5));
  b.y = 0.999;
  step(g, 0.05);
  assert.equal(g.streak, 0);
  assert.equal(g.missed, 1);
  assert.ok(g.meter > 0);
  assert.ok(drainEvents(g).some((e) => e.type === "miss"));
});

test("yapılan iş göstergeyi biraz boşaltır, sıfırın altına inmez", () => {
  const g = newGame();
  g.meter = 3;
  const b = spawn(g, seq(0.1, 0.5, 0.5)); tap(g, b.id);
  assert.equal(g.meter, 0);
});

test("zorluk zamanla artar, sınırlar içinde kalır", () => {
  const a = difficulty(0), z = difficulty(DURATION), x = difficulty(DURATION * 3);
  assert.ok(z.interval < a.interval);
  assert.ok(z.speed > a.speed);
  assert.deepEqual(x, z);
  assert.equal(multiplier(0), 1);
  assert.equal(multiplier(100), 4);
});

test("balonlar alanın dışına taşmaz", () => {
  const g = newGame();
  for (let i = 0; i < 500; i++) {
    const b = spawn(g);
    assert.ok(b.x >= 0 && b.x + BALLOON_W <= 1 + 1e-9, `x=${b.x}`);
  }
});

test("bitmiş oyunda dokunmak bir şey değiştirmez", () => {
  const g = newGame();
  const b = spawn(g);
  g.over = true;
  assert.equal(tap(g, b.id), 0);
  assert.equal(tap(g, 9999), 0);
});

test("sahte iş: dokununca ceza, kaçınca sorun yok", () => {
  const g = newGame({ fake: ["Logoyu baştan çiz"], fakeChance: 1 });
  const b = spawn(g, seq(0.9, 0.0, 0.5, 0.5, 0.5));
  assert.equal(b.kind, "fake");
  assert.equal(b.text, "Logoyu baştan çiz");
  g.streak = 5;
  assert.equal(tap(g, b.id), 0);
  assert.equal(g.streak, 0);
  assert.equal(g.fooled, 1);
  assert.equal(g.meter, 10);
  g.spawnIn = 999;
  const c = spawn(g, seq(0.9, 0.0, 0.5, 0.5, 0.5));
  c.y = 0.999;
  step(g, 0.05);
  assert.equal(g.dodged, 1);
  assert.equal(g.meter, 10);
});

test("sahte iş listesi yoksa sahte balon çıkmaz", () => {
  const g = newGame({ fakeChance: 1 });
  for (let i = 0; i < 200; i++) assert.notEqual(spawn(g).kind, "fake");
});

test("bölüm kuralları: hız çarpanı ve uzun laf oranı", () => {
  const a = newGame(), b = newGame({ speedMul: 2 });
  const r = seq(0.9, 0.5, 0.9, 0.5, 0.5);
  const sa = spawn(a, r), sb = spawn(b, seq(0.9, 0.5, 0.9, 0.5, 0.5));
  assert.ok(Math.abs(sb.speed - sa.speed * 2) < 1e-9);
  const h = newGame({ heavyChance: 1 });
  assert.equal(spawn(h, seq(0.9, 0.5, 0.5, 0.5, 0.5)).hp, 2);
});

test("savrulan balonlar alanın içinde kalır", () => {
  const g = newGame({ sway: 0.3 });
  for (let i = 0; i < 1200 && !g.over; i++) {
    step(g, 0.05);
    for (const b of g.balloons) assert.ok(b.x >= 0 && b.x <= 1 - BALLOON_W + 1e-9);
    for (const b of [...g.balloons]) { tap(g, b.id); tap(g, b.id); }
  }
});
