import test from "node:test";
import assert from "node:assert/strict";
import { CHAPTERS, CHOICES, ENDINGS, PARTS } from "../story.js";
import {
  newState, sanitize, choose, undoFinalChoice, goTo, setFont, ending, endingInfo,
  soulTraits, soulSummary, getChapter, visibleItems, isChapterDone, isUnlocked, isRead, isFinished,
  load, save, STORAGE_KEY, CHAPTER_COUNT, FONT_MAX, FONT_MIN,
} from "../state.js";

const CHOICE_IDS = Object.keys(CHOICES);

function withChoices(picks) {
  let s = newState();
  for (const [id, i] of Object.entries(picks)) s = choose(s, id, i);
  return s;
}

// Kitabı baştan sona okur; her seçimde pick(id) ne derse onu seçer.
function readThrough(pick) {
  let s = newState();
  const texts = [];
  for (let no = 1; no <= CHAPTER_COUNT; no++) {
    assert.ok(isUnlocked(no, s), `${no}. bölüm açık olmalı`);
    s = goTo(s, no);
    let guard = 0;
    while (!isChapterDone(no, s)) {
      const { items } = visibleItems(no, s);
      const last = items.at(-1);
      assert.equal(last.type, "choice");
      assert.equal(last.chosen, null);
      s = choose(s, last.id, pick(last.id));
      assert.ok(++guard < 10, "sonsuz döngü");
    }
    texts.push(...visibleItems(no, s).items.filter((it) => it.type !== "choice").map((it) => it.text));
  }
  return { state: s, texts };
}

test("kitap 12 bölüm, 3 kısım, 6 seçim", () => {
  assert.equal(CHAPTER_COUNT, 12);
  assert.equal(PARTS.length, 3);
  assert.equal(CHOICE_IDS.length, 6);
  assert.deepEqual(CHAPTERS.map((c) => c.part), [0, 0, 0, 0, 1, 1, 1, 1, 2, 2, 2, 2]);
});

test("her seçim tam bir kez kullanılır, iki seçeneği ve sonuç metni vardır", () => {
  const used = [];
  const collect = (blocks) => blocks.forEach((b) => b.choice && used.push(b.choice));
  for (const ch of CHAPTERS) {
    if (ch.variants) Object.values(ch.variants).forEach((v) => collect(v.blocks));
    else collect(ch.blocks);
  }
  assert.deepEqual(used.sort(), [...CHOICE_IDS].sort());
  for (const id of CHOICE_IDS) {
    const c = CHOICES[id];
    assert.ok(c.prompt.length > 0);
    assert.equal(c.options.length, 2);
    for (const o of c.options) {
      assert.ok(o.label.length > 0);
      assert.ok(o.result.length > 0 && o.result.every((t) => t.length > 0));
      assert.ok(Number.isInteger(o.effect.bond) && Number.isInteger(o.effect.warmth));
    }
  }
});

test("koşullu paragraflar geçerli seçimlere bakar ve seçimden sonra gelir", () => {
  const seen = new Set();
  const check = (blocks) => {
    for (const b of blocks) {
      if (typeof b === "string") { assert.ok(b.length > 0); continue; }
      if (b.choice) { seen.add(b.choice); continue; }
      assert.ok(typeof b.text === "string" && b.text.length > 0);
      assert.ok(b.when || b.warm !== undefined, "koşulsuz nesne blok olmamalı");
      for (const [id, i] of Object.entries(b.when ?? {})) {
        assert.ok(CHOICES[id]?.options[i], `geçersiz koşul ${id}:${i}`);
        assert.ok(seen.has(id), `${id} koşulu seçimden önce kullanılmış`);
      }
    }
  };
  for (const ch of CHAPTERS) {
    if (!ch.variants) { check(ch.blocks); continue; }
    assert.deepEqual(Object.keys(ch.variants).sort(), Object.keys(ENDINGS).sort());
    // Her son kendi dalında ilerler; görülen seçimler iki dal için de aynıdır.
    for (const v of Object.values(ch.variants)) check(v.blocks);
  }
});

test("yeni durumda sadece 1. bölüm açıktır ve ilk seçimde durur", () => {
  const s = newState();
  assert.ok(isUnlocked(1, s));
  assert.ok(!isUnlocked(2, s));
  assert.ok(!isUnlocked(0, s) && !isUnlocked(13, s));
  const { items, done } = visibleItems(1, s);
  assert.equal(done, false);
  assert.deepEqual(items.at(-1), {
    type: "choice", id: "c1", prompt: CHOICES.c1.prompt,
    options: CHOICES.c1.options.map((o) => o.label), chosen: null,
  });
  assert.ok(items.slice(0, -1).every((it) => it.type === "p"));
  assert.equal(items[0].text, "Ben bir kahkahadan doğdum.");
});

test("seçimden sonra sonuç ve bölümün devamı görünür", () => {
  const s = choose(newState(), "c1", 1);
  const { items, done } = visibleItems(1, s);
  assert.equal(done, true);
  const at = items.findIndex((it) => it.type === "choice");
  assert.equal(items[at].chosen, 1);
  assert.deepEqual(
    items.slice(at + 1, at + 1 + CHOICES.c1.options[1].result.length).map((it) => it.text),
    CHOICES.c1.options[1].result,
  );
  assert.equal(items.at(-1).type, "p");
});

test("bölümler sırayla açılır; seçimsiz bölüm de atlanamaz", () => {
  let s = newState();
  assert.ok(!isUnlocked(2, s));
  s = choose(s, "c1", 0);
  assert.ok(isUnlocked(2, s) && !isUnlocked(3, s), "2. bölüm açılmadan 3. bölüm açılmaz");
  assert.ok(!isRead(1, s));
  s = goTo(s, 2);
  assert.ok(isRead(1, s) && !isRead(2, s));
  assert.ok(isUnlocked(3, s) && !isUnlocked(4, s));
  s = goTo(s, 3);
  assert.ok(isRead(2, s) && !isUnlocked(4, s), "3. bölümün seçimi yapılmadan 4. bölüm açılmaz");
  assert.ok(!isUnlocked(1.5, s) && !isUnlocked(NaN, s));
});

test("kitap ancak son bölüm açılınca bitmiş sayılır", () => {
  let s = newState();
  for (const id of CHOICE_IDS) s = choose(s, id, 1);
  assert.ok(!isFinished(s) && !isRead(12, s));
  for (let no = 2; no <= 12; no++) s = goTo(s, no);
  assert.equal(s.reached, 12);
  assert.ok(isFinished(s) && isRead(12, s) && isRead(11, s));
});

test("seçim bir kez yapılır; geçersiz seçim durumu değiştirmez", () => {
  const s = choose(newState(), "c1", 0);
  assert.equal(choose(s, "c1", 1), s);
  assert.equal(choose(s, "yok", 0), s);
  assert.equal(choose(s, "c2", 5), s);
});

test("kilitli bölüme gidilmez; gidilen bölüm 'ulaşılan'ı ilerletir", () => {
  const s = newState();
  assert.equal(goTo(s, 2), s);
  const s1 = choose(s, "c1", 0);
  assert.equal(goTo(s1, 3), s1);
  const s2 = goTo(goTo(s1, 2), 3);
  assert.deepEqual([s2.chapter, s2.reached], [3, 3]);
  const s3 = goTo(s2, 1);
  assert.deepEqual([s3.chapter, s3.reached], [1, 3]);
});

test("son belli olmadan 11 ve 12. bölümün başlığı yoktur", () => {
  const s = newState();
  assert.equal(getChapter(11, s).title, null);
  assert.equal(getChapter(12, s).blocks, null);
  assert.deepEqual(visibleItems(11, s), { items: [], done: false });
  assert.equal(getChapter(13, s), null);
  assert.equal(getChapter(5, s).title, "Mira");
  assert.equal(getChapter(5, s).partLabel, "İkinci Kısım");
});

test("64 yolun hepsi kitabı bitirir; son, altıncı seçime bağlıdır", () => {
  for (let mask = 0; mask < 64; mask++) {
    const picks = Object.fromEntries(CHOICE_IDS.map((id, k) => [id, (mask >> k) & 1]));
    const { state, texts } = readThrough((id) => picks[id]);
    assert.ok(isFinished(state));
    assert.deepEqual(state.choices, picks);
    assert.equal(state.reached, 12);
    const end = ending(state);
    assert.equal(end, picks.c6 === 0 ? "birlik" : "kapi");
    assert.equal(getChapter(11, state).title, end === "kapi" ? "Açık Yara" : "Kapalı El");
    assert.equal(getChapter(12, state).title, end === "kapi" ? "İki Kişilik Sessizlik" : "Tek Kişilik Kalabalık");
    assert.deepEqual(endingInfo(state), { key: end, ...ENDINGS[end] });
    assert.equal(new Set(texts).size, texts.length, "aynı paragraf iki kez görünmemeli");
  }
});

test("koşullu paragraflar seçime göre değişir", () => {
  const a = readThrough((id) => (id === "c6" ? 1 : 0)).texts.join("\n");
  const b = readThrough(() => 1).texts.join("\n");
  assert.ok(a.includes("Aklıma Kerem geldi") && !a.includes("Aklıma Yankı geldi"));
  assert.ok(b.includes("Aklıma Yankı geldi") && !b.includes("Aklıma Kerem geldi"));
  assert.ok(a.includes("Bir kez saklamıştım") && !b.includes("Bir kez saklamıştım"));
  assert.ok(b.includes("cebinde katlanmış bir resimle") && !a.includes("cebinde katlanmış bir resimle"));
});

test("12. bölümün kapanışı ruhun ışığına göre değişir", () => {
  const warm = readThrough((id) => ({ c1: 0, c2: 1, c3: 1, c4: 0, c5: 0, c6: 1 })[id]);
  assert.ok(soulTraits(warm.state).warmth > 0);
  assert.ok(warm.texts.some((t) => t.includes("bir şarkıya başladı")));
  assert.ok(!warm.texts.some((t) => t.includes("bir odun daha attı. Benim için mi")));
  const cold = readThrough((id) => ({ c1: 1, c2: 0, c3: 0, c4: 1, c5: 1, c6: 1 })[id]);
  assert.ok(soulTraits(cold.state).warmth < 0);
  assert.ok(cold.texts.some((t) => t.includes("Benim için mi")));
  assert.ok(!cold.texts.some((t) => t.includes("bir şarkıya başladı")));
});

test("ruhun özellikleri seçimlerden hesaplanır", () => {
  assert.deepEqual(soulTraits(newState()), { bond: 0, warmth: 0, wound: "open", ending: null });
  const unity = withChoices({ c1: 0, c2: 1, c3: 0, c4: 1, c5: 0, c6: 0 });
  assert.deepEqual(soulTraits(unity), { bond: 1, warmth: 2 / 3, wound: "closed", ending: "birlik" });
  const silence = withChoices({ c1: 1, c2: 0, c3: 1, c4: 0, c5: 1, c6: 1 });
  assert.deepEqual(soulTraits(silence), { bond: -1, warmth: 1 / 3, wound: "door", ending: "kapi" });
  for (let mask = 0; mask < 64; mask++) {
    const t = soulTraits(withChoices(Object.fromEntries(CHOICE_IDS.map((id, k) => [id, (mask >> k) & 1]))));
    assert.ok(t.bond >= -1 && t.bond <= 1 && t.warmth >= -1 && t.warmth <= 1);
  }
});

test("ruh özeti sade sözlerle söyler", () => {
  assert.deepEqual(soulSummary(newState()).map((r) => r.value),
    ["açık", "ılık", "durmadan değişiyor", "ikisinin arasında"]);
  const unity = withChoices({ c1: 0, c2: 1, c3: 0, c4: 1, c5: 0, c6: 0 });
  assert.deepEqual(soulSummary(unity).map((r) => r.value), ["kapalı", "sıcak", "tek yüz", "birliğe yakın"]);
  const cold = withChoices({ c1: 1, c2: 0, c4: 1 });
  assert.deepEqual(soulSummary(cold).map((r) => r.value),
    ["açık", "soğuk, çatlak", "durmadan değişiyor", "ikisinin arasında"]);
  const door = withChoices({ c1: 1, c5: 1, c6: 1 });
  assert.deepEqual(soulSummary(door).map((r) => r.value),
    ["bir kapı", "ılık", "durmadan değişiyor", "sessizliğe yakın"]);
});

test("son seçim geri alınır, öbürleri kalır", () => {
  const { state } = readThrough(() => 0);
  const back = undoFinalChoice(state);
  assert.equal(ending(back), null);
  assert.deepEqual([back.chapter, back.reached], [10, 10]);
  assert.deepEqual(Object.keys(back.choices).sort(), ["c1", "c2", "c3", "c4", "c5"]);
  assert.ok(!isUnlocked(11, back));
  assert.equal(undoFinalChoice(back), back);
  assert.equal(ending(choose(back, "c6", 1)), "kapi");
});

test("yazı boyutu sınırlar içinde kalır", () => {
  assert.equal(setFont(newState(), 99).font, FONT_MAX);
  assert.equal(setFont(newState(), -99).font, FONT_MIN);
  assert.equal(setFont(newState(), 2).font, 2);
});

test("sanitize bozuk veriyi düzeltir, ilerlemeyi seçimlerle sınırlar", () => {
  assert.deepEqual(sanitize(null), newState());
  assert.deepEqual(sanitize("x"), newState());
  assert.deepEqual(sanitize({ choices: { c1: 7, c2: "a", zz: 0 }, chapter: 9, reached: 12, font: 40 }),
    { v: 1, choices: {}, chapter: 1, reached: 1, font: FONT_MAX });
  // c1 seçilmiş: 2. bölümde seçim yok, 3. bölüm c2'yi bekler → en fazla 3.
  assert.deepEqual(sanitize({ choices: { c1: 1 }, chapter: 8, reached: 11 }),
    { v: 1, choices: { c1: 1 }, chapter: 3, reached: 3, font: 0 });
  assert.deepEqual(sanitize({ choices: { c1: 1 }, chapter: 2, reached: 2 }),
    { v: 1, choices: { c1: 1 }, chapter: 2, reached: 2, font: 0 });
  // İlerleme alanları yoksa seçimlerden çıkarılır.
  assert.deepEqual(sanitize({ choices: { c1: 0, c2: 0 } }),
    { v: 1, choices: { c1: 0, c2: 0 }, chapter: 5, reached: 5, font: 0 });
});

test("load/save: gidiş-dönüş, bozuk JSON ve hata veren depolama", () => {
  const mem = new Map();
  const storage = { getItem: (k) => mem.get(k) ?? null, setItem: (k, v) => mem.set(k, v) };
  assert.deepEqual(load(storage), newState());
  const s = goTo(choose(newState(), "c1", 0), 2);
  assert.equal(save(storage, s), true);
  assert.deepEqual(load(storage), s);
  mem.set(STORAGE_KEY, "{bozuk");
  assert.deepEqual(load(storage), newState());
  const broken = { getItem() { throw new Error("yok"); }, setItem() { throw new Error("dolu"); } };
  assert.deepEqual(load(broken), newState());
  assert.equal(save(broken, s), false);
});
