import test from "node:test";
import assert from "node:assert/strict";
import {
  rng, accuracy, randomAgent, noviceAgent, mutate, choose, playGame, evaluate, seedList,
  evolve, exam, LIMITS, GENERATIONS,
} from "../logic.js";

const inLimits = (a) => Object.entries(LIMITS).every(([k, [lo, hi]]) => a[k] >= lo && a[k] <= hi);

test("rng: aynı tohum aynı diziyi verir, 0..1 arası", () => {
  const a = rng(42), b = rng(42), c = rng(43);
  const xs = Array.from({ length: 50 }, () => a());
  assert.deepEqual(xs, Array.from({ length: 50 }, () => b()));
  assert.notDeepEqual(xs, Array.from({ length: 50 }, () => c()));
  assert.ok(xs.every((x) => x >= 0 && x < 1));
});

test("accuracy: hız arttıkça isabet düşer, sınırlar içinde kalır", () => {
  assert.equal(accuracy(0.1), 1);
  assert.ok(accuracy(2) > accuracy(4));
  assert.equal(accuracy(100), 0.2);
});

test("randomAgent, noviceAgent ve mutate sınırların dışına çıkmaz", () => {
  const r = rng(7);
  for (let i = 0; i < 200; i++) {
    const a = randomAgent(r);
    assert.ok(inLimits(a));
    const n = noviceAgent(r);
    assert.ok(inLimits(n) && n.speed <= 1);
    assert.ok(inLimits(mutate(a, r, 1)));
  }
});

test("mutate ebeveyni değiştirmez", () => {
  const parent = { isBias: 0.5, speed: 3, urgency: 1 };
  const child = mutate(parent, rng(1));
  assert.deepEqual(parent, { isBias: 0.5, speed: 3, urgency: 1 });
  assert.notDeepEqual(child, parent);
});

test("choose: önceliğe ve konuma göre seçer, ekrana girmemiş balonu seçmez", () => {
  const bs = [
    { id: 1, kind: "laf", y: 0.9 },
    { id: 2, kind: "is", y: 0.2 },
    { id: 3, kind: "is", y: -0.05 },
  ];
  assert.equal(choose({ isBias: 1, speed: 1, urgency: 0 }, bs).id, 2);
  assert.equal(choose({ isBias: 0, speed: 1, urgency: 0 }, bs).id, 1);
  assert.equal(choose({ isBias: 0.6, speed: 1, urgency: 2 }, bs).id, 1);
  assert.equal(choose({ isBias: 1, speed: 1, urgency: 0 }, [bs[2]]), null);
  assert.equal(choose({ isBias: 1, speed: 1, urgency: 0 }, []), null);
});

test("playGame: aynı ajan ve tohum aynı sonucu verir, oyun biter", () => {
  const a = { isBias: 0.7, speed: 3, urgency: 1 };
  const x = playGame(a, 5), y = playGame(a, 5);
  assert.deepEqual(x, y);
  assert.ok(["time", "meter"].includes(x.reason));
  assert.ok(x.score > 0);
});

test("hiç yetişemeyen ajan, yetişen ajandan düşük skor yapar", () => {
  const seeds = seedList(1, 10);
  const slow = evaluate({ isBias: 0.7, speed: 0.5, urgency: 1 }, seeds);
  const good = evaluate({ isBias: 0.7, speed: 3, urgency: 1 }, seeds);
  assert.ok(good > slow * 2, `${good} vs ${slow}`);
});

test("evolve: skor hiçbir nesilde düşmez, kayıt tutarlı", () => {
  const h = evolve(3, { generations: 12, games: 6 });
  assert.equal(h.length, 12);
  for (let i = 1; i < h.length; i++) {
    assert.ok(h[i].score >= h[i - 1].score);
    assert.equal(h[i].gen, i + 1);
    if (h[i].accepted) assert.equal(h[i].score, h[i].childScore);
    else {
      assert.ok(h[i].childScore <= h[i].score);
      assert.equal(h[i].agent, h[i - 1].agent);
    }
  }
  assert.deepEqual(evolve(3, { generations: 12, games: 6 }).map((x) => x.score), h.map((x) => x.score));
});

test("tam deney: son nesil, görmediği oyunlarda da ilk nesilden iyi", () => {
  for (const seed of [1, 2, 3]) {
    const h = evolve(seed);
    assert.equal(h.length, GENERATIONS);
    const e = exam(h[0].agent, h.at(-1).agent, seed);
    assert.ok(e.last > e.first * 2, `tohum ${seed}: ${e.first} -> ${e.last}`);
  }
});
