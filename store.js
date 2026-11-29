// Veri katmanı: tek anahtar (kd-data), bozuk veri yedeği, enjekte edilebilir storage/zaman.
import { emekResult, elapsedMinutes } from "./logic.js";

const KEY = "kd-data";

const DEFAULT_SETTINGS = {
  skill: "",
  weeklyTarget: 3,
  sessionMinutes: 30,
  boredomTasks: [
    "Ekransız yemek",
    "10 saniye hiçbir şey yapmamak",
    "Teknolojisiz 20 dk yürüyüş",
    "Sırada telefona bakmamak",
    "Müziksiz yolculuk",
  ],
};

const isObj = (o) => o !== null && typeof o === "object" && !Array.isArray(o);

function defaultSettings() {
  return { ...DEFAULT_SETTINGS, boredomTasks: [...DEFAULT_SETTINGS.boredomTasks] };
}

export function defaultData() {
  return { version: 1, days: {}, emek: [], sessions: [], activeSession: null, settings: defaultSettings() };
}

export function validate(obj) {
  if (!isObj(obj)) return { ok: false, error: "Veri bir nesne olmalı" };
  if (!isObj(obj.days)) return { ok: false, error: "days bir nesne olmalı" };
  if (!Array.isArray(obj.emek)) return { ok: false, error: "emek bir dizi olmalı" };
  if (!Array.isArray(obj.sessions)) return { ok: false, error: "sessions bir dizi olmalı" };
  const raw = isObj(obj.settings) ? obj.settings : {};
  const def = defaultSettings();
  const wt = Number(raw.weeklyTarget);
  const sm = raw.sessionMinutes;
  const settings = {
    ...def,
    ...raw,
    skill: typeof raw.skill === "string" ? raw.skill : "",
    weeklyTarget: typeof raw.weeklyTarget === "number" && Number.isFinite(wt) ? Math.min(7, Math.max(1, Math.round(wt))) : 3,
    sessionMinutes: typeof sm === "number" && Number.isFinite(sm) && sm > 0 ? sm : 30,
    boredomTasks: Array.isArray(raw.boredomTasks)
      ? raw.boredomTasks.filter((t) => typeof t === "string" && t.trim() !== "")
      : def.boredomTasks,
  };
  const a = obj.activeSession;
  const activeSession = isObj(a) && typeof a.start === "string" ? { start: a.start } : null;
  // Elemanlar süzülür (reddedilmez); derin kopya: dışarıdan verilen nesneyle bağ kalmasın.
  const days = {};
  for (const [k, v] of Object.entries(obj.days)) if (isObj(v)) days[k] = v;
  const emek = obj.emek
    .filter((e) => isObj(e) && typeof e.at === "string" && typeof e.what === "string" && ["devam", "azalt", "birak"].includes(e.result))
    .map((e) => {
      const out = { ...e, answers: Array.isArray(e.answers) ? e.answers.map(Boolean) : [] };
      // reason isteğe bağlı: eski kayıtlarda yok; bozuksa atılır, kayıt kalır.
      if (typeof out.reason !== "string" || !out.reason.trim()) delete out.reason;
      return out;
    });
  const sessions = obj.sessions
    .filter((x) => isObj(x) && typeof x.start === "string" && Number.isFinite(x.minutes))
    .map((x) => ({ ...x, note: typeof x.note === "string" ? x.note : "" }));
  const copy = JSON.parse(JSON.stringify({ days, emek, sessions }));
  return {
    ok: true,
    data: { ...copy, version: 1, activeSession, settings },
  };
}

export function createStore(storage = globalThis.localStorage, now = () => new Date()) {
  let data = defaultData();
  const store = { corrupt: null, saveError: false };

  function save() {
    try {
      storage.setItem(KEY, JSON.stringify(data));
      store.saveError = false;
    } catch {
      store.saveError = true;
    }
  }

  // Açılış: oku, doğrula; bozuksa ham metni yedekle ve varsayılanla başla.
  let raw = null;
  try { raw = storage.getItem(KEY); } catch { raw = null; }
  if (raw != null) {
    let res;
    try { res = validate(JSON.parse(raw)); } catch { res = { ok: false }; }
    if (res.ok) data = res.data;
    else {
      const backupKey = `kd-data-bozuk-${now().toISOString()}`;
      try { storage.setItem(backupKey, raw); } catch { store.saveError = true; }
      store.corrupt = backupKey;
    }
  }

  store.get = () => data;

  store.setDay = (key, patch) => {
    data.days[key] = { ...(data.days[key] || {}), ...patch };
    save();
  };

  store.addEmek = (what, answers, reason) => {
    const w = String(what ?? "").trim();
    if (!w) return null;
    const entry = { at: now().toISOString(), what: w, answers: [...answers], result: emekResult(answers) };
    const r = String(reason ?? "").trim();
    if (r) entry.reason = r;
    data.emek.push(entry);
    save();
    return entry;
  };

  store.startSession = () => {
    if (data.activeSession) return false;
    data.activeSession = { start: now().toISOString() };
    save();
    return true;
  };

  store.finishSession = (note) => {
    const active = data.activeSession;
    if (!active) return null;
    const session = {
      start: active.start,
      minutes: Math.min(elapsedMinutes(active, now()), Number(data.settings.sessionMinutes) || 30),
      note: String(note ?? "").trim(),
    };
    data.sessions.push(session);
    data.activeSession = null;
    save();
    return session;
  };

  store.cancelSession = () => {
    data.activeSession = null;
    save();
  };

  store.updateSettings = (patch) => {
    data.settings = { ...data.settings, ...patch };
    save();
  };

  store.exportJSON = () => JSON.stringify(data, null, 2);

  store.importJSON = (text) => {
    let parsed;
    try { parsed = JSON.parse(text); } catch { return { ok: false, error: "Geçerli JSON değil" }; }
    const res = validate(parsed);
    if (!res.ok) return { ok: false, error: res.error };
    data = res.data;
    store.corrupt = null;
    save();
    return { ok: true };
  };

  return store;
}
