process.env.TZ = "Europe/Istanbul";
import test from "node:test";
import assert from "node:assert/strict";
import {
  todayKey, emekResult, isDayComplete, streak, weekStart, weeklySessions,
  boredomTaskFor, normalizeWhat, topBirak, recentWhats, elapsedMinutes, lastNDays,
  reasonCount, topReasons, reasonSuggestions,
} from "../logic.js";

const full = { move: true, chore: true, noPhone: false, boredom: true };

test("todayKey yerel tarih", () => {
  assert.equal(todayKey(new Date(2026, 10, 10, 2, 0)), "2026-11-10");
});

test("emekResult", () => {
  assert.equal(emekResult([1, 1, 1, 0].map(Boolean)), "devam");
  assert.equal(emekResult([true, true, true, true]), "devam");
  assert.equal(emekResult([true, true, false, false]), "azalt");
  assert.equal(emekResult([true, false, false, false]), "birak");
  assert.equal(emekResult([false, false, false, false]), "birak");
});

test("isDayComplete", () => {
  assert.equal(isDayComplete({ move: true, chore: true, boredom: false }), false);
  assert.equal(isDayComplete({ move: true, chore: true, boredom: false }, false), true);
  assert.equal(isDayComplete(undefined), false);
  assert.equal(isDayComplete(full), true);
});

test("streak", () => {
  const days = { "2026-11-09": full, "2026-11-10": full };
  assert.equal(streak(days, new Date(2026, 10, 11)), 2);
  assert.equal(streak({ ...days, "2026-11-11": full }, new Date(2026, 10, 11)), 3);
  assert.equal(streak({ "2026-11-08": full, "2026-11-09": { move: true }, "2026-11-10": full }, new Date(2026, 10, 10)), 1);
  assert.equal(streak({ "2025-12-31": full, "2026-01-01": full }, new Date(2026, 0, 1)), 2);
  assert.equal(streak({}, new Date(2026, 0, 1)), 0);
});

test("weekStart", () => {
  const w = weekStart(new Date(2026, 10, 15, 13, 5));
  assert.deepEqual([w.getFullYear(), w.getMonth(), w.getDate(), w.getHours()], [2026, 10, 9, 0]);
  const m = weekStart(new Date(2026, 10, 9, 8));
  assert.equal(m.getTime(), new Date(2026, 10, 9).getTime());
});

test("weeklySessions", () => {
  const today = new Date(2026, 10, 12);
  const s = (d, h, min, minutes) => ({ start: new Date(2026, 10, d, h, min).toISOString(), minutes, note: "" });
  assert.deepEqual(weeklySessions([s(10, 9, 0, 30), s(11, 9, 0, 10), s(8, 9, 0, 30)], today, 30), { count: 1, minutes: 40 });
  assert.deepEqual(weeklySessions([s(10, 9, 0, 15)], today, 30), { count: 1, minutes: 15 });
  assert.deepEqual(weeklySessions([s(15, 23, 50, 30)], today, 30), { count: 1, minutes: 30 });
  assert.deepEqual(weeklySessions([s(16, 0, 0, 30)], today, 30), { count: 0, minutes: 0 });
  // Pazartesi 00:30 yerel (UTC olarak Pazar 21:30) bu haftaya sayılır
  assert.deepEqual(weeklySessions([s(9, 0, 30, 30)], today, 30), { count: 1, minutes: 30 });
  // bozuk start atlanır
  assert.deepEqual(weeklySessions([{ start: "bozuk", minutes: 30, note: "" }], today, 30), { count: 0, minutes: 0 });
});

test("boredomTaskFor", () => {
  const t = ["a", "b", "c"];
  assert.equal(boredomTaskFor("2026-11-10", t), boredomTaskFor("2026-11-10", t));
  assert.ok(t.includes(boredomTaskFor("2026-11-10", t)));
  assert.equal(boredomTaskFor("2026-11-10", []), null);
});

test("normalizeWhat", () => {
  assert.equal(normalizeWhat("  IRMAK "), "ırmak");
  assert.equal(normalizeWhat("İstanbul"), "istanbul");
});

test("topBirak", () => {
  const e = (what, result) => ({ at: "x", what, answers: [], result });
  const r = topBirak([e("Instagram", "birak"), e("instagram ", "birak"), e("YouTube", "birak"), e("Sosyal", "devam")]);
  assert.deepEqual(r, [{ what: "Instagram", count: 2 }, { what: "YouTube", count: 1 }]);
  assert.equal(topBirak([e("a", "birak"), e("b", "birak"), e("c", "birak"), e("d", "birak")]).length, 3);
});

test("recentWhats", () => {
  const e = (what) => ({ at: "x", what, answers: [], result: "devam" });
  assert.deepEqual(recentWhats([e("a"), e(""), e("B"), e("b "), e("c")]), ["c", "b", "a"]);
  assert.equal(recentWhats([e("a"), e("b"), e("c")], 2).length, 2);
  assert.deepEqual(recentWhats([e("Instagram"), e(""), e("instagram "), e("YouTube")]), ["YouTube", "instagram"]);
  assert.deepEqual(recentWhats([e(undefined), e(5), e("x")]), ["x"]);
});

test("elapsedMinutes", () => {
  const start = new Date(2026, 10, 10, 10, 0).toISOString();
  assert.equal(elapsedMinutes({ start }, new Date(2026, 10, 10, 10, 31, 59)), 31);
  assert.equal(elapsedMinutes(null, new Date()), 0);
  assert.equal(elapsedMinutes({ start: "bozuk" }, new Date()), 0);
});

test("lastNDays", () => {
  assert.deepEqual(lastNDays(new Date(2026, 0, 2), 3), ["2026-01-02", "2026-01-01", "2025-12-31"]);
});

test("reasonCount: son 7 gün, harf/boşluk farkı aynı sayılır", () => {
  const today = new Date(2026, 10, 29, 12);
  const at = (d) => new Date(2026, 10, d, 10).toISOString();
  const emek = [
    { at: at(29), what: "x", reason: "Bu fikir daha önemli" },
    { at: at(25), what: "x", reason: " bu fikir daha ÖNEMLİ " },
    { at: at(23), what: "x", reason: "Bu fikir daha önemli" }, // 7 günün ilk günü
    { at: at(22), what: "x", reason: "Bu fikir daha önemli" }, // dışarıda
    { at: at(29), what: "x", reason: "Bugün hak ettim" },
    { at: at(29), what: "x" },
    { at: "bozuk", what: "x", reason: "Bu fikir daha önemli" },
  ];
  assert.equal(reasonCount(emek, "Bu fikir daha önemli", today), 3);
  assert.equal(reasonCount(emek, "hiç yazılmadı", today), 0);
  assert.equal(reasonCount(emek, "  ", today), 0);
});

test("topReasons", () => {
  const emek = [
    { reason: "A" }, { reason: "b" }, { reason: "B" }, { reason: "c" }, { reason: "B " }, { reason: "a" },
    { reason: "d" }, {}, { reason: 5 },
  ];
  assert.deepEqual(topReasons(emek), [{ reason: "b", count: 3 }, { reason: "A", count: 2 }, { reason: "c", count: 1 }]);
  assert.deepEqual(topReasons([]), []);
});

test("reasonSuggestions: önce son yazılanlar, sonra hazır örnekler, tekrarsız", () => {
  const emek = [{ reason: "eski" }, { what: "x" }, { reason: "Yeni" }, { reason: "yeni" }];
  assert.deepEqual(reasonSuggestions(emek, ["Eski", "hazır 1", "hazır 2"], 3), ["yeni", "eski", "hazır 1"]);
  assert.deepEqual(reasonSuggestions([], ["a", "b"]), ["a", "b"]);
});
