import { todayKey, isDayComplete, streak, weeklySessions, boredomTaskFor, recentWhats, emekResult, lastNDays, topBirak, reasonCount, topReasons, reasonSuggestions } from "./logic.js";
import { createStore } from "./store.js";

const store = createStore();
const TABS = ["bugun", "dur", "beceri", "gecmis", "ayarlar"];

function el(tag, props = {}, ...children) {
  const n = document.createElement(tag);
  for (const [k, v] of Object.entries(props)) {
    if (k === "text") n.textContent = v;
    else if (k in n) n[k] = v;
    else n.setAttribute(k, v);
  }
  for (const c of children) if (c) n.append(c);
  return n;
}

function checkbox(label, checked, onChange, field) {
  const input = el("input", { type: "checkbox", checked });
  input.dataset.field = field;
  input.addEventListener("change", () => {
    onChange(input.checked);
    const again = document.querySelector(`#view input[data-field="${field}"]`);
    if (again) again.focus();
  });
  return el("label", { className: "check" }, input, el("span", { text: label }));
}

function bugun(store) {
  const data = store.get();
  const s = data.settings;
  const now = new Date();
  const key = todayKey(now);
  const day = data.days[key] || {};
  const computed = boredomTaskFor(key, s.boredomTasks);
  const task = day.boredomTask ?? computed;
  const needsBoredom = task != null;
  const setField = (field) => (checked) => {
    // Gün değişmiş olabilir: yazma anındaki tarihi kullan.
    const k = todayKey();
    const d = store.get().days[k] || {};
    store.setDay(k, { [field]: checked, boredomTask: d.boredomTask ?? boredomTaskFor(k, store.get().settings.boredomTasks) ?? undefined });
    render();
  };

  const root = el("section", {});
  if (store.saveError) root.append(el("div", { className: "warn", role: "status", text: "Kaydedilemedi — Ayarlar'dan yedek alın" }));
  if (store.corrupt) root.append(el("div", { className: "warn", role: "status", text: "Kayıtlı veri bozuktu, varsayılanlarla açıldı. Ayrıntı: Ayarlar" }));
  root.append(el("h1", { text: "Bugün" }));

  root.append(el("div", { className: "card" }, el("h2", { text: "Sabahın ilk 10 dakikası" }),
    checkbox("2 dakika hareket (şınav, squat vb.)", !!day.move, setField("move"), "move"),
    checkbox("Tek bir ev işi (bulaşık makinesi, tezgah)", !!day.chore, setField("chore"), "chore"),
    checkbox("Telefona bakmadan başladım", !!day.noPhone, setField("noPhone"), "noPhone")));

  const bored = el("div", { className: "card" }, el("h2", { text: "Günün sıkılma antrenmanı" }));
  if (task) {
    bored.append(el("p", { text: task }), checkbox("Yaptım", !!day.boredom, setField("boredom"), "boredom"));
  } else {
    bored.append(el("p", { className: "muted", text: "Ayarlar'dan görev ekleyin" }));
  }
  root.append(bored);

  const w = weeklySessions(data.sessions, now, s.sessionMinutes);
  const running = !!data.activeSession;
  const startBtn = el("button", { type: "button", text: running ? "Seans sürüyor — devam et" : `${s.sessionMinutes} dk başlat` });
  startBtn.addEventListener("click", () => {
    if (!running) store.startSession(); // false ise seans zaten sürüyor; yine de Beceri'ye git
    location.hash = "#beceri";
  });
  root.append(el("div", { className: "card" }, el("h2", { text: "Beceri seansı" }),
    el("p", { className: "muted", text: `Bu hafta: ${w.count}/${s.weeklyTarget}` }), startBtn));

  const n = streak(data.days, now, needsBoredom);
  root.append(el("div", { className: "card" }, el("h2", { text: "Seri" }),
    el("div", { className: "big", text: `${n} gün` }),
    isDayComplete(day, needsBoredom) ? el("p", { className: "muted", text: "Bugün tamam." }) : null));
  return root;
}

const QUESTIONS = [
  "Bu emek istiyor mu?",
  "Ödülü yavaş ve uzak mı?",
  "Yarın sabah bunun için iyi hissedecek miyim?",
  "Bunu kendim için mi yapıyorum?",
];
const RESULTS = {
  devam: { title: "Devam", text: "Bu alışkanlık kalmayı hak ediyor." },
  azalt: { title: "Azalt", text: "Bunu yavaş yavaş azalt." },
  birak: { title: "Bırak", text: "Bunu hayatından çıkar." },
};

// Bahane Yakalayıcı için hazır örnekler; kullanıcı kendi cümlelerini yazdıkça onlar öne geçer.
const DEFAULT_REASONS = [
  "Bu fikir daha önemli",
  "Öncekini sonra bitiririm",
  "Sadece bir bakacağım",
  "Bugün hak ettim",
];
const Q0 = 2; // ilk sorunun adımı
const DONE = Q0 + QUESTIONS.length; // sonuç adımı

function nthText(n) {
  return n <= 1 ? "Bu sebebi son 7 günde ilk kez yazıyorsun." : `Bu sebebi son 7 günde ${n}. kez kullanıyorsun.`;
}

// step 0: ne; 1: sebep (bahane); 2..5: sorular; 6: sonuç. Yeniden çizimde kaybolmasın diye modül düzeyinde.
let durState = freshDur();
let durFocus = false;
let durShownAt = 0;
const durTooSoon = () => performance.now() - durShownAt < 350;

function freshDur() {
  return { step: 0, what: "", reason: "", reasonNth: 0, answers: [], result: null };
}

function durGo(step) {
  durState.step = step;
  durFocus = true;
  render();
}

function durAnswer(value) {
  if (durState.step < Q0 || durState.step >= DONE) return;
  const i = durState.step - Q0;
  durState.answers = durState.answers.slice(0, i);
  durState.answers.push(value);
  if (durState.step < DONE - 1) return durGo(durState.step + 1);
  // Sonuca varıldı: tek seferde kaydet.
  durState.result = emekResult(durState.answers);
  store.addEmek(durState.what, durState.answers, durState.reason);
  durGo(DONE);
}

// Sebep seçildi/yazıldı (boşsa atlandı): kaçıncı kez olduğunu kaydetmeden önce hesapla.
function durReason(reason) {
  const r = String(reason ?? "").trim();
  durState.reason = r;
  durState.reasonNth = r ? reasonCount(store.get().emek, r, new Date()) + 1 : 0;
  durGo(Q0);
}

function reasonNote(st) {
  if (!st.reason) return null;
  return el("div", { className: "bahane", role: "status" },
    el("div", { className: "bahane-text", text: `“${st.reason}”` }),
    el("div", { text: nthText(st.reasonNth) }));
}

function dur(store) {
  const st = durState;
  const root = el("section", {});
  const heading = (text) => el("h1", { text, tabIndex: -1 });
  let h;

  if (st.step === 0) {
    h = heading("Neye uzanıyorum?");
    const input = el("input", { type: "text", className: "what", value: st.what, autocomplete: "off", maxLength: 80 });
    input.setAttribute("aria-label", "Neye uzanıyorum?");
    const next = el("button", { type: "button", text: "Devam", disabled: !st.what.trim() });
    const go = () => { if (st.what.trim()) durGo(1); };
    input.addEventListener("input", () => { st.what = input.value; next.disabled = !st.what.trim(); });
    input.addEventListener("keydown", (e) => { if (e.key === "Enter") { e.preventDefault(); go(); } });
    next.addEventListener("click", go);
    root.append(h, input);
    const recent = recentWhats(store.get().emek);
    if (recent.length) {
      const chips = el("div", { className: "chips" });
      for (const w of recent) {
        const c = el("button", { type: "button", className: "chip", text: w });
        c.addEventListener("click", () => { st.what = w; durGo(1); });
        chips.append(c);
      }
      root.append(el("p", { className: "muted", text: "Son kullanılanlar" }), chips);
    }
    root.append(next);
  } else if (st.step === 1) {
    h = heading("Zihnin şu an hangi sebebi söylüyor?");
    const input = el("input", { type: "text", className: "what", value: st.reason, autocomplete: "off", maxLength: 80, placeholder: "Örn. Sadece 5 dakika" });
    input.setAttribute("aria-label", "Zihnin şu an hangi sebebi söylüyor?");
    const next = el("button", { type: "button", text: "Devam", disabled: !st.reason.trim() });
    const go = () => { if (durTooSoon()) return; if (input.value.trim()) durReason(input.value); };
    input.addEventListener("input", () => { st.reason = input.value; next.disabled = !st.reason.trim(); });
    input.addEventListener("keydown", (e) => { if (e.key === "Enter") { e.preventDefault(); go(); } });
    next.addEventListener("click", go);
    root.append(el("p", { className: "muted", text: st.what }), h, input);
    const chips = el("div", { className: "chips" });
    for (const r of reasonSuggestions(store.get().emek, DEFAULT_REASONS)) {
      const c = el("button", { type: "button", className: "chip", text: r });
      c.addEventListener("click", () => { if (durTooSoon()) return; durReason(r); });
      chips.append(c);
    }
    const skip = el("button", { type: "button", className: "secondary", text: "Sebep yok, geç" });
    skip.addEventListener("click", () => { if (durTooSoon()) return; durReason(""); });
    const back = el("button", { type: "button", className: "secondary", text: "Geri" });
    back.addEventListener("click", () => { if (durTooSoon()) return; durGo(0); });
    root.append(chips, next, el("div", { className: "row gap-top" }, skip, back));
  } else if (st.step < DONE) {
    const n = st.step - Q0 + 1;
    h = heading(QUESTIONS[n - 1]);
    root.append(el("p", { className: "muted", text: `${n}/4 · ${st.what}` }), reasonNote(st), h);
    const yes = el("button", { type: "button", className: "answer", text: "Evet" });
    const no = el("button", { type: "button", className: "answer secondary", text: "Hayır" });
    yes.addEventListener("click", () => { if (durTooSoon()) return; durAnswer(true); });
    no.addEventListener("click", () => { if (durTooSoon()) return; durAnswer(false); });
    const back = el("button", { type: "button", className: "secondary", text: "Geri" });
    back.addEventListener("click", () => { if (durTooSoon()) return; durGo(st.step - 1); });
    root.append(el("div", { className: "answers" }, yes, no), back);
  } else {
    const r = RESULTS[st.result];
    h = el("h1", { className: `result ${st.result}`, text: r.title, tabIndex: -1 });
    root.append(el("p", { className: "muted", text: st.what }), h, el("p", { text: r.text }), reasonNote(st));
    if (st.result === "birak") {
      const data = store.get();
      const day = data.days[todayKey()] || {};
      const task = day.boredomTask ?? boredomTaskFor(todayKey(), data.settings.boredomTasks);
      const start = el("button", { type: "button", text: "Beceri seansı başlat" });
      start.addEventListener("click", () => {
        if (durTooSoon()) return;
        store.startSession(); // false ise seans zaten sürüyor; yine de Beceri'ye git
        location.hash = "#beceri";
      });
      const alt = el("div", { className: "card" }, el("h2", { text: "Bunun yerine" }), start);
      if (task) alt.append(el("p", { text: task }));
      root.append(alt);
    }
    const again = el("button", { type: "button", className: "secondary", text: "Yeni test" });
    again.addEventListener("click", () => { if (durTooSoon()) return; durState = freshDur(); durGo(0); });
    root.append(again);
  }

  if (durFocus) {
    durFocus = false;
    const target = h;
    queueMicrotask(() => target.focus());
  }
  durShownAt = performance.now();
  return root;
}

// ---- Beceri / Geçmiş / Ayarlar ----
const pad2 = (n) => String(n).padStart(2, "0");
function fmtDate(iso) {
  const d = new Date(iso);
  return Number.isNaN(d.getTime()) ? "?" : `${pad2(d.getDate())}.${pad2(d.getMonth() + 1)}.${d.getFullYear()}`;
}
function fmtDateTime(iso) {
  const d = new Date(iso);
  return Number.isNaN(d.getTime()) ? "?" : `${pad2(d.getDate())}.${pad2(d.getMonth() + 1)} ${pad2(d.getHours())}:${pad2(d.getMinutes())}`;
}

// Geri sayım: tek modül düzeyinde zamanlayıcı; her render'da (rota değişimi dahil) temizlenir.
let tickHandle = null;
function stopTick() {
  if (tickHandle !== null) { clearInterval(tickHandle); tickHandle = null; }
}

function remainingText(active, minutes) {
  const startMs = new Date(active.start).getTime();
  const elapsed = Number.isNaN(startMs) ? 0 : Math.max(0, Math.floor((Date.now() - startMs) / 1000));
  const left = minutes * 60 - elapsed;
  if (left <= 0) return null;
  return `${pad2(Math.floor(left / 60))}:${pad2(left % 60)}`;
}

function beceri(store) {
  const data = store.get();
  const s = data.settings;
  const root = el("section", {}, el("h1", { text: "Beceri" }));
  if (s.skill) root.append(el("p", { className: "skill", text: s.skill }));
  else root.append(el("p", {}, el("a", { href: "#ayarlar", text: "Ayarlar'dan becerini seç" })));

  const w = weeklySessions(data.sessions, new Date(), s.sessionMinutes);
  root.append(el("p", { className: "muted", text: `Bu hafta: ${w.count}/${s.weeklyTarget} seans · ${w.minutes} dk` }));

  const active = data.activeSession;
  const card = el("div", { className: "card" });
  if (!active) {
    const start = el("button", { type: "button", text: `${s.sessionMinutes} dk başlat` });
    start.addEventListener("click", () => { store.startSession(); render(); });
    card.append(start);
  } else {
    const timer = el("div", { className: "big timer", role: "timer", text: remainingText(active, s.sessionMinutes) ?? "Süre doldu" });
    const note = el("input", { type: "text", className: "what", autocomplete: "off", maxLength: 140, placeholder: "Bugünkü %1 ilerleme" });
    note.setAttribute("aria-label", "Seans notu");
    const finish = el("button", { type: "button", text: "Bitir" });
    finish.addEventListener("click", () => { store.finishSession(note.value); render(); });
    const cancel = el("button", { type: "button", className: "secondary", text: "İptal" });
    cancel.addEventListener("click", () => {
      if (confirm("Seans iptal edilsin mi?")) { store.cancelSession(); render(); }
    });
    card.append(timer, note, el("div", { className: "row" }, finish, cancel));
    if (timer.textContent !== "Süre doldu") {
      // Yalnızca metin düğümü güncellenir: yazılmakta olan not kaybolmasın.
      tickHandle = setInterval(() => {
        const t = remainingText(active, s.sessionMinutes);
        timer.textContent = t ?? "Süre doldu";
        if (t === null) stopTick();
      }, 1000);
    }
  }
  root.append(card);

  root.append(el("h2", { text: "Seanslar" }));
  if (!data.sessions.length) root.append(el("p", { className: "muted", text: "Henüz seans yok." }));
  const list = el("ul", { className: "list" });
  for (const x of [...data.sessions].reverse()) {
    const li = el("li", {}, el("span", { text: `${fmtDate(x.start)} · ${x.minutes} dk` }));
    if (x.note) li.append(el("div", { className: "muted", text: x.note }));
    list.append(li);
  }
  root.append(list);
  return root;
}

const DAY_LABELS = ["Paz", "Pzt", "Sal", "Çar", "Per", "Cum", "Cmt"];
const RESULT_WORDS = { devam: "Devam", azalt: "Azalt", birak: "Bırak" };

function gecmis(store) {
  const data = store.get();
  const s = data.settings;
  const now = new Date();
  const keys = lastNDays(now, 7); // en yeni önce
  const needsBoredom = s.boredomTasks.length > 0;
  const root = el("section", {}, el("h1", { text: "Geçmiş" }));

  const strip = el("ul", { className: "strip" });
  for (const k of [...keys].reverse()) {
    const [y, m, d] = k.split("-").map(Number);
    const done = isDayComplete(data.days[k], needsBoredom);
    strip.append(el("li", { className: done ? "done" : "" },
      el("span", { text: DAY_LABELS[new Date(y, m - 1, d).getDay()] }),
      el("span", { className: "mark", "aria-hidden": "true", text: done ? "✓" : "–" }),
      el("span", { className: "sr-only", text: done ? "tamam" : "eksik" })));
  }
  root.append(el("div", { className: "card" }, el("h2", { text: "Son 7 gün" }), strip));

  const inWeek = new Set(keys);
  const counts = { devam: 0, azalt: 0, birak: 0 };
  for (const e of data.emek) {
    if (inWeek.has(todayKey(new Date(e.at))) && e.result in counts) counts[e.result]++;
  }
  const mins = data.sessions
    .filter((x) => inWeek.has(todayKey(new Date(x.start))))
    .reduce((t, x) => t + (Number(x.minutes) || 0), 0);
  root.append(el("div", { className: "card" },
    el("h2", { text: "Özet (son 7 gün)" }),
    el("p", { text: `Beceri: ${mins} dk` }),
    el("p", { text: `EMEK: Devam ${counts.devam} · Azalt ${counts.azalt} · Bırak ${counts.birak}` })));

  const top = topBirak(data.emek);
  if (top.length) {
    const ul = el("ul", { className: "list" });
    for (const t of top) ul.append(el("li", { text: `${t.what} · ${t.count}` }));
    root.append(el("div", { className: "card" }, el("h2", { text: "En sık Bırak" }), ul));
  }

  const reasons = topReasons(data.emek);
  if (reasons.length) {
    const ul = el("ul", { className: "list" });
    for (const t of reasons) ul.append(el("li", { text: `“${t.reason}” · ${t.count}` }));
    root.append(el("div", { className: "card" }, el("h2", { text: "En sık bahaneler" }), ul));
  }

  root.append(el("h2", { text: "Son testler" }));
  if (!data.emek.length) root.append(el("p", { className: "muted", text: "Henüz test yok." }));
  const recent = el("ul", { className: "list" });
  for (const e of data.emek.slice(-20).reverse()) {
    const li = el("li", { text: `${fmtDateTime(e.at)} · ${String(e.what)} · ${RESULT_WORDS[e.result] ?? "?"}` });
    if (e.reason) li.append(el("div", { className: "muted", text: `“${e.reason}”` }));
    recent.append(li);
  }
  root.append(recent);
  return root;
}

let settingsMsg = null; // { ok, text } — içe aktarma sonrası yeniden çizimde korunur

function ayarlar(store) {
  const data = store.get();
  const s = data.settings;
  const root = el("section", {}, el("h1", { text: "Ayarlar" }));
  if (store.saveError) root.append(el("div", { className: "warn", role: "status", text: "Kaydedilemedi — aşağıdan yedek alın." }));
  if (store.corrupt) {
    root.append(el("div", { className: "warn", role: "status",
      text: `Kayıtlı veri bozuktu, varsayılanlarla açıldı. Bozuk veri şu anahtarda saklandı: ${store.corrupt}` }));
  }

  const skill = el("input", { type: "text", className: "what", value: s.skill, maxLength: 60, autocomplete: "off" });
  skill.setAttribute("aria-label", "Beceri adı");
  skill.addEventListener("change", () => store.updateSettings({ skill: skill.value.trim() }));
  const target = el("input", { type: "number", className: "what", value: String(s.weeklyTarget), min: 1, max: 7, step: 1, inputMode: "numeric" });
  target.setAttribute("aria-label", "Haftalık seans hedefi");
  target.addEventListener("change", () => {
    const n = Math.round(Number(target.value));
    const v = target.value !== "" && Number.isFinite(n) ? Math.min(7, Math.max(1, n)) : store.get().settings.weeklyTarget;
    target.value = String(v);
    store.updateSettings({ weeklyTarget: v });
  });
  root.append(el("div", { className: "card" }, el("h2", { text: "Beceri" }),
    el("label", {}, el("span", { className: "muted", text: "Beceri adı" }), skill),
    el("label", {}, el("span", { className: "muted", text: "Haftalık seans hedefi (1–7)" }), target)));

  const tasks = el("div", { className: "card" }, el("h2", { text: "Sıkılma görevleri" }));
  const ul = el("ul", { className: "list" });
  s.boredomTasks.forEach((t, i) => {
    const del = el("button", { type: "button", className: "secondary small", text: "Sil" });
    del.setAttribute("aria-label", `Sil: ${t}`);
    del.addEventListener("click", () => {
      store.updateSettings({ boredomTasks: store.get().settings.boredomTasks.filter((_, j) => j !== i) });
      render();
    });
    ul.append(el("li", { className: "between" }, el("span", { text: t }), del));
  });
  const add = el("input", { type: "text", className: "what", maxLength: 80, autocomplete: "off", placeholder: "Yeni görev" });
  add.setAttribute("aria-label", "Yeni sıkılma görevi");
  const addBtn = el("button", { type: "button", text: "Ekle" });
  const doAdd = () => {
    const t = add.value.trim();
    const cur = store.get().settings.boredomTasks;
    if (!t || cur.some((x) => String(x).toLocaleLowerCase("tr") === t.toLocaleLowerCase("tr"))) { add.value = ""; return; }
    store.updateSettings({ boredomTasks: [...cur, t] });
    render();
    document.querySelector('#view input[placeholder="Yeni görev"]')?.focus();
  };
  addBtn.addEventListener("click", doAdd);
  add.addEventListener("keydown", (e) => { if (e.key === "Enter") { e.preventDefault(); doAdd(); } });
  tasks.append(ul, add, addBtn);
  root.append(tasks);

  const backup = el("div", { className: "card" }, el("h2", { text: "Yedek" }));
  const exp = el("button", { type: "button", text: "Yedek al" });
  exp.addEventListener("click", () => {
    const url = URL.createObjectURL(new Blob([store.exportJSON()], { type: "application/json" }));
    const a = el("a", { href: url, download: `kazanilmis-dopamin-${todayKey()}.json` });
    document.body.append(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 60000);
  });
  const file = el("input", { type: "file", accept: "application/json,.json", hidden: true });
  file.addEventListener("change", async () => {
    const f = file.files[0];
    if (!f) return;
    if (!confirm("Mevcut tüm veri yedekteki veriyle değiştirilecek. Devam edilsin mi?")) { file.value = ""; return; }
    let res;
    try { res = store.importJSON(await f.text()); } catch { res = { ok: false, error: "Dosya okunamadı" }; }
    settingsMsg = res.ok
      ? { ok: true, text: "Yedek geri yüklendi." }
      : { ok: false, text: `Geri yükleme başarısız: ${res.error}. Mevcut veri değişmedi.` };
    file.value = "";
    render();
  });
  const imp = el("button", { type: "button", className: "secondary", text: "Yedekten geri yükle" });
  imp.addEventListener("click", () => file.click());
  backup.append(el("div", { className: "row" }, exp, imp), file);
  if (settingsMsg) {
    backup.append(el("p", { role: "status", className: settingsMsg.ok ? "ok" : "err", text: settingsMsg.text }));
    settingsMsg = null;
  }
  root.append(backup);
  return root;
}

const screens = {
  bugun,
  dur,
  beceri,
  gecmis,
  ayarlar,
};

function currentTab() {
  const name = location.hash.replace(/^#/, "");
  return TABS.includes(name) ? name : "bugun";
}

function render() {
  stopTick();
  const tab = currentTab();
  const view = document.getElementById("view");
  view.replaceChildren(screens[tab](store));
  for (const a of document.querySelectorAll("#tabbar a")) {
    if (a.dataset.tab === tab) a.setAttribute("aria-current", "page");
    else a.removeAttribute("aria-current");
  }
}

let lastTab = currentTab();
window.addEventListener("hashchange", () => {
  const tab = currentTab();
  // Başka sekmeden #dur'a girince test baştan başlasın.
  if (tab === "dur" && lastTab !== "dur") durState = freshDur();
  lastTab = tab;
  render();
});
// Yalnızca Bugün yeniden çizilir; diğer ekranlar yazılmış metni / adım durumunu taşıyor.
document.addEventListener("visibilitychange", () => {
  if (document.visibilityState === "visible" && currentTab() === "bugun") render();
});
if (navigator.storage?.persist) navigator.storage.persist().catch(() => {});
if ("serviceWorker" in navigator) {
  navigator.serviceWorker.register("./sw.js").catch(() => {});
}

render();
