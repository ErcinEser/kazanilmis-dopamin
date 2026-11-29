process.env.TZ = "Europe/Istanbul";
import test from "node:test";
import assert from "node:assert/strict";
import { defaultData, validate, createStore } from "../store.js";

function fakeStorage(initial = {}) {
  const m = new Map(Object.entries(initial));
  return {
    m,
    getItem: (k) => (m.has(k) ? m.get(k) : null),
    setItem: (k, v) => { m.set(k, String(v)); },
    removeItem: (k) => { m.delete(k); },
  };
}
const fixedNow = (iso) => () => new Date(iso);

test("boş storage -> varsayılan veri", () => {
  const s = createStore(fakeStorage(), fixedNow("2026-11-10T10:00:00+03:00"));
  assert.deepEqual(s.get(), defaultData());
  assert.equal(s.corrupt, null);
  assert.equal(s.saveError, false);
  assert.deepEqual(s.get().settings, {
    skill: "", weeklyTarget: 3, sessionMinutes: 30,
    boredomTasks: ["Ekransız yemek", "10 saniye hiçbir şey yapmamak", "Teknolojisiz 20 dk yürüyüş", "Sırada telefona bakmamak", "Müziksiz yolculuk"],
  });
});

test("bozuk veri yedeklenir, varsayılanla açılır", () => {
  const st = fakeStorage({ "kd-data": "{bozuk" });
  const s = createStore(st, fixedNow("2026-11-10T10:00:00Z"));
  assert.ok(s.corrupt.startsWith("kd-data-bozuk-"));
  assert.equal(st.getItem(s.corrupt), "{bozuk");
  assert.deepEqual(s.get(), defaultData());
});

test("geçerli ama şema dışı veri de yedeklenir", () => {
  const raw = '{"days":[],"emek":[],"sessions":[]}';
  const st = fakeStorage({ "kd-data": raw });
  const s = createStore(st);
  assert.ok(s.corrupt);
  assert.equal(st.getItem(s.corrupt), raw);
});

test("varsayılan ayar dizisi mağazalar arası paylaşılmaz", () => {
  const a = createStore(fakeStorage());
  a.get().settings.boredomTasks.push("x");
  const b = createStore(fakeStorage());
  assert.equal(b.get().settings.boredomTasks.length, 5);
  assert.equal(defaultData().settings.boredomTasks.length, 5);
});

test("validate: eksikler doldurulur, activeSession eksikse null", () => {
  const r = validate({ days: {}, emek: [], sessions: [], settings: { weeklyTarget: 5 } });
  assert.equal(r.ok, true);
  assert.equal(r.data.version, 1);
  assert.equal(r.data.activeSession, null);
  assert.equal(r.data.settings.weeklyTarget, 5);
  assert.equal(r.data.settings.sessionMinutes, 30);
  assert.equal(r.data.settings.boredomTasks.length, 5);
  assert.equal(validate(null).ok, false);
  assert.equal(validate({ days: {}, emek: {}, sessions: [] }).ok, false);
});

test("setDay birleştirir ve kaydeder", () => {
  const st = fakeStorage();
  const s = createStore(st);
  s.setDay("2026-11-10", { move: true });
  s.setDay("2026-11-10", { chore: true });
  assert.deepEqual(s.get().days["2026-11-10"], { move: true, chore: true });
  assert.deepEqual(JSON.parse(st.getItem("kd-data")).days["2026-11-10"], { move: true, chore: true });
});

test("addEmek: boş -> null; 'Instagram' -> birak; sona eklenir, now ISO", () => {
  const s = createStore(fakeStorage(), fixedNow("2026-11-10T10:00:00Z"));
  assert.equal(s.addEmek("  ", [true, true, true, true]), null);
  assert.equal(s.get().emek.length, 0);
  const e = s.addEmek("  Instagram ", [false, false, false, true]);
  assert.equal(e.result, "birak");
  assert.equal(e.what, "Instagram");
  assert.equal(e.at, "2026-11-10T10:00:00.000Z");
  s.addEmek("Kitap", [true, true, true, true]);
  assert.deepEqual(s.get().emek.map((x) => x.what), ["Instagram", "Kitap"]);
});

test("oturum: start iki kez true/false; finish 31 dk -> minutes 30 (üst sınır)", () => {
  let t = new Date("2026-11-10T10:00:00Z");
  const s = createStore(fakeStorage(), () => t);
  assert.equal(s.finishSession("x"), null);
  assert.equal(s.startSession(), true);
  assert.equal(s.startSession(), false);
  assert.deepEqual(s.get().activeSession, { start: "2026-11-10T10:00:00.000Z" });
  t = new Date("2026-11-10T10:31:20Z");
  const sess = s.finishSession("  not ");
  assert.deepEqual(sess, { start: "2026-11-10T10:00:00.000Z", minutes: 30, note: "not" });
  assert.equal(s.get().activeSession, null);
  assert.deepEqual(s.get().sessions, [sess]);
});

test("cancelSession aktif oturumu siler, kayıt eklemez", () => {
  const s = createStore(fakeStorage());
  s.startSession();
  s.cancelSession();
  assert.equal(s.get().activeSession, null);
  assert.equal(s.get().sessions.length, 0);
});

test("updateSettings", () => {
  const s = createStore(fakeStorage());
  s.updateSettings({ skill: "Gitar", weeklyTarget: 4 });
  assert.equal(s.get().settings.skill, "Gitar");
  assert.equal(s.get().settings.weeklyTarget, 4);
  assert.equal(s.get().settings.sessionMinutes, 30);
});

test("importJSON: eksik alanlar doldurulur", () => {
  const s = createStore(fakeStorage());
  const r = s.importJSON('{"days":{},"emek":[],"sessions":[]}');
  assert.equal(r.ok, true);
  assert.equal(s.get().settings.weeklyTarget, 3);
});

test("importJSON geçersizse mevcut veri aynen kalır", () => {
  const s = createStore(fakeStorage());
  s.setDay("2026-11-10", { move: true });
  const before = JSON.stringify(s.get());
  const r1 = s.importJSON('{"days":[],"emek":[],"sessions":[]}');
  assert.equal(r1.ok, false);
  assert.ok(r1.error);
  const r2 = s.importJSON("çöp");
  assert.equal(r2.ok, false);
  assert.equal(JSON.stringify(s.get()), before);
});

test("setItem hata fırlatırsa saveError, bellek güncel", () => {
  const st = fakeStorage();
  st.setItem = () => { throw new Error("quota"); };
  const s = createStore(st);
  s.setDay("2026-11-10", { move: true });
  assert.equal(s.saveError, true);
  assert.equal(s.get().days["2026-11-10"].move, true);
});

test("exportJSON -> importJSON gidiş-dönüş", () => {
  const a = createStore(fakeStorage(), fixedNow("2026-11-10T10:00:00Z"));
  a.setDay("2026-11-10", { move: true, boredomTask: "Müziksiz yolculuk" });
  a.addEmek("Instagram", [false, false, true, false]);
  a.startSession();
  a.finishSession("n");
  a.startSession();
  const text = a.exportJSON();
  assert.ok(text.includes("\n  "));
  const b = createStore(fakeStorage());
  assert.equal(b.importJSON(text).ok, true);
  assert.deepEqual(b.get(), a.get());
});

test("finishSession: erken bitiş gerçek süre, geç bitiş sessionMinutes ile sınırlı", () => {
  let t = new Date("2026-11-10T10:00:00Z");
  const s = createStore(fakeStorage(), () => t);
  s.startSession();
  t = new Date("2026-11-10T10:20:00Z");
  assert.equal(s.finishSession("").minutes, 20);
  s.startSession();
  t = new Date("2026-11-10T12:20:00Z");
  assert.equal(s.finishSession("").minutes, 30);
});

test("validate: bozuk elemanlar süzülür", () => {
  const good = { at: "2026-11-10T10:00:00.000Z", what: "x", answers: [1, 0, true, false], result: "devam" };
  const r = validate({
    days: { a: { move: true }, b: null, c: 5 },
    emek: [null, { ...good, result: "toString" }, good, { ...good, answers: "x" }],
    sessions: [null, { start: "x", minutes: "abc" }, { start: "2026-11-10T10:00:00.000Z", minutes: 20, note: 5 }],
    settings: { skill: 5, weeklyTarget: 99, sessionMinutes: "abc", boredomTasks: ["a", "", 3, "b"] },
    activeSession: { start: 5 },
  });
  assert.equal(r.ok, true);
  assert.deepEqual(Object.keys(r.data.days), ["a"]);
  assert.equal(r.data.emek.length, 2);
  assert.deepEqual(r.data.emek[0].answers, [true, false, true, false]);
  assert.deepEqual(r.data.emek[1].answers, []);
  assert.deepEqual(r.data.sessions, [{ start: "2026-11-10T10:00:00.000Z", minutes: 20, note: "" }]);
  assert.equal(r.data.settings.skill, "");
  assert.equal(r.data.settings.weeklyTarget, 7);
  assert.equal(r.data.settings.sessionMinutes, 30);
  assert.deepEqual(r.data.settings.boredomTasks, ["a", "b"]);
  assert.equal(r.data.activeSession, null);
  assert.equal(validate({ days: {}, emek: [], sessions: [], settings: { weeklyTarget: "x", boredomTasks: "y" } }).data.settings.weeklyTarget, 3);
  assert.equal(validate({ days: {}, emek: [], sessions: [], settings: { boredomTasks: "y" } }).data.settings.boredomTasks.length, 5);
});

test("validate: geçerli veri değişmeden kalır", () => {
  const d = defaultData();
  d.days["2026-11-10"] = { move: true };
  d.emek.push({ at: "2026-11-10T10:00:00.000Z", what: "x", answers: [true, false, true, false], result: "azalt" });
  d.sessions.push({ start: "2026-11-10T10:00:00.000Z", minutes: 25, note: "n" });
  d.activeSession = { start: "2026-11-10T11:00:00.000Z" };
  assert.deepEqual(validate(JSON.parse(JSON.stringify(d))).data, d);
});

test("importJSON başarılıysa corrupt temizlenir", () => {
  const s = createStore(fakeStorage({ "kd-data": "{bozuk" }));
  assert.ok(s.corrupt);
  assert.equal(s.importJSON('{"days":{},"emek":[],"sessions":[]}').ok, true);
  assert.equal(s.corrupt, null);
});

test("addEmek: sebep (bahane) isteğe bağlı kaydedilir", () => {
  const s = createStore(fakeStorage(), fixedNow("2026-11-10T10:00:00+03:00"));
  const a = s.addEmek("Yeni proje", [false, false, false, false], "  Bu fikir daha önemli ");
  assert.equal(a.reason, "Bu fikir daha önemli");
  const b = s.addEmek("Kitap", [true, true, true, true]);
  assert.equal("reason" in b, false);
  const c = s.addEmek("Kitap", [true, true, true, true], "   ");
  assert.equal("reason" in c, false);
});

test("validate: eski kayıtlar (sebepsiz) korunur, bozuk sebep atılır", () => {
  const good = { at: "2026-11-10T10:00:00.000Z", what: "x", answers: [true, false, true, false], result: "azalt" };
  const r = validate({ days: {}, sessions: [], emek: [good, { ...good, reason: "hak ettim" }, { ...good, reason: 7 }, { ...good, reason: " " }] });
  assert.equal(r.ok, true);
  assert.equal(r.data.emek.length, 4);
  assert.deepEqual(r.data.emek[0], good);
  assert.equal(r.data.emek[1].reason, "hak ettim");
  assert.equal("reason" in r.data.emek[2], false);
  assert.equal("reason" in r.data.emek[3], false);
});
