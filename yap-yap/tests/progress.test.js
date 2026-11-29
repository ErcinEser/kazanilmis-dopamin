import test from "node:test";
import assert from "node:assert/strict";
import {
  newProgress, sanitize, loadProgress, saveProgress, applyResult, isUnlocked,
  nextMilestone, milestoneProgress, PROGRESS_KEY, OLD_BEST_KEY, MILESTONES,
} from "../progress.js";
import { CHAPTERS, TODAY, chapterById, gameOptions } from "../content.js";
import { STR, makeT, detectLang, LANG_KEY } from "../i18n.js";

function fakeStorage(init = {}) {
  const m = new Map(Object.entries(init));
  return { getItem: (k) => m.get(k) ?? null, setItem: (k, v) => m.set(k, String(v)), map: m };
}

test("puan aboneye döner, bölüm çarpanıyla", () => {
  const p = newProgress();
  const r = applyResult(p, chapterById("gaming"), 40, CHAPTERS);
  assert.equal(r.gained, 200);
  assert.equal(r.progress.subs, 200);
  assert.equal(p.subs, 0, "eski ilerleme değişmemeli");
});

test("eşik geçilince bölüm açılır ve plaket gelir", () => {
  let p = newProgress();
  assert.equal(isUnlocked(p, chapterById("gaming")), false);
  const r = applyResult(p, chapterById("vlog"), 120, CHAPTERS);
  assert.deepEqual(r.unlocked, ["gaming"]);
  assert.deepEqual(r.plaques, [100]);
  assert.equal(isUnlocked(r.progress, chapterById("gaming")), true);
  const r2 = applyResult(r.progress, chapterById("vlog"), 5, CHAPTERS);
  assert.deepEqual(r2.unlocked, []);
  assert.deepEqual(r2.plaques, []);
});

test("rekor sadece artar, yeni rekor bilgisi doğru", () => {
  let r = applyResult(newProgress(), chapterById("vlog"), 30, CHAPTERS);
  assert.equal(r.newBest, true);
  r = applyResult(r.progress, chapterById("vlog"), 10, CHAPTERS);
  assert.equal(r.newBest, false);
  assert.equal(r.progress.best.vlog, 30);
  assert.equal(applyResult(newProgress(), chapterById("vlog"), 0, CHAPTERS).newBest, false);
});

test("hedef ilerlemesi ve son hedef", () => {
  assert.equal(nextMilestone(0), 100);
  assert.equal(nextMilestone(100), 1000);
  assert.equal(nextMilestone(2_000_000), null);
  assert.equal(milestoneProgress(550), 0.5);
  assert.equal(milestoneProgress(5_000_000), 1);
});

test("1 milyona ulaşmak makul sayıda oyun sürer", () => {
  // Her oyunda 60 puan alan bir oyuncu, açılan en son bölümü oynarsa.
  let p = newProgress(), games = 0;
  while (p.subs < 1_000_000 && games < 500) {
    const open = CHAPTERS.filter((c) => isUnlocked(p, c));
    p = applyResult(p, open.at(-1), 60, CHAPTERS).progress;
    games++;
  }
  assert.ok(games >= 20 && games <= 80, `oyun sayısı: ${games}`);
});

test("kayıt: saklanır, bozuk veri sıfırlanır, eski rekor taşınır", () => {
  const s = fakeStorage();
  const r = applyResult(newProgress(), chapterById("vlog"), 150, CHAPTERS);
  assert.equal(saveProgress(s, r.progress), true);
  assert.deepEqual(loadProgress(s), r.progress);
  assert.deepEqual(loadProgress(fakeStorage({ [PROGRESS_KEY]: "{bozuk" })), newProgress());
  assert.equal(loadProgress(fakeStorage({ [OLD_BEST_KEY]: "42" })).best.vlog, 42);
  const broken = { getItem() { throw new Error("x"); }, setItem() { throw new Error("x"); } };
  assert.deepEqual(loadProgress(broken), newProgress());
  assert.equal(saveProgress(broken, newProgress()), false);
  const odd = sanitize({ subs: -5, best: { vlog: "x", food: 12 }, plaques: [100, 7], chapter: 3 });
  assert.deepEqual(odd, { subs: 0, best: { food: 12 }, plaques: [100], chapter: "vlog" });
});

test("her bölümün iki dilde de cümleleri var", () => {
  assert.equal(CHAPTERS.length, 5);
  for (const ch of CHAPTERS) {
    for (const lang of ["tr", "en"]) {
      const o = gameOptions(ch, lang);
      assert.ok(o.laf.length >= 8 && o.is.length >= 8, `${ch.id} ${lang}`);
      assert.ok(ch.name[lang] && ch.twist[lang]);
      if (ch.fake) assert.equal(ch.fake.tr.length, ch.fake.en.length);
    }
    assert.equal(ch.laf.tr.length, ch.laf.en.length, ch.id);
    assert.equal(ch.is.tr.length, ch.is.en.length, ch.id);
  }
  assert.equal(TODAY.tr.length, TODAY.en.length);
  const ids = CHAPTERS.map((c) => c.unlockAt);
  assert.deepEqual(ids, [...ids].sort((a, b) => a - b));
  assert.deepEqual(CHAPTERS.slice(1).map((c) => c.unlockAt), MILESTONES.slice(0, 4));
});

test("dil: iki dilde aynı anahtarlar, seçim hatırlanır", () => {
  assert.deepEqual(Object.keys(STR.tr).sort(), Object.keys(STR.en).sort());
  assert.equal(makeT("en")("gained", { n: "1,200" }), "+1,200 subscribers");
  assert.equal(makeT("tr")("lockedAt", { n: "1 B" }), "1 B abonede açılır");
  assert.equal(detectLang(fakeStorage(), "tr-TR"), "tr");
  assert.equal(detectLang(fakeStorage(), "de-DE"), "en");
  assert.equal(detectLang(fakeStorage({ [LANG_KEY]: "en" }), "tr-TR"), "en");
});
