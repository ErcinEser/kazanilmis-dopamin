// Saf hesaplamalar: DOM/depolama yok. Tarihler her zaman yerel saat.

const pad = (n) => String(n).padStart(2, "0");

export function todayKey(date = new Date()) {
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

export function emekResult(answers) {
  const yes = answers.filter(Boolean).length;
  if (yes >= 3) return "devam";
  if (yes === 2) return "azalt";
  return "birak";
}

export function isDayComplete(day, needsBoredom = true) {
  if (!day) return false;
  return !!(day.move && day.chore && (day.boredom || !needsBoredom));
}

export function lastNDays(today, n) {
  const out = [];
  for (let i = 0; i < n; i++) {
    out.push(todayKey(new Date(today.getFullYear(), today.getMonth(), today.getDate() - i)));
  }
  return out;
}

export function streak(days, today, needsBoredom = true) {
  const y = today.getFullYear(), m = today.getMonth(), d = today.getDate();
  let offset = isDayComplete(days[todayKey(today)], needsBoredom) ? 0 : 1;
  let count = 0;
  while (isDayComplete(days[todayKey(new Date(y, m, d - offset))], needsBoredom)) {
    count++;
    offset++;
  }
  return count;
}

export function weekStart(date) {
  const back = (date.getDay() + 6) % 7; // Pazartesi = 0
  return new Date(date.getFullYear(), date.getMonth(), date.getDate() - back);
}

export function weeklySessions(sessions, today, sessionMinutes) {
  const from = weekStart(today);
  const to = new Date(from.getFullYear(), from.getMonth(), from.getDate() + 7);
  let count = 0, minutes = 0;
  for (const s of sessions) {
    const t = new Date(s.start);
    if (Number.isNaN(t.getTime()) || t < from || t >= to) continue;
    minutes += s.minutes;
    if (s.minutes >= sessionMinutes / 2) count++;
  }
  return { count, minutes };
}

export function boredomTaskFor(dateKey, tasks) {
  if (!tasks || tasks.length === 0) return null;
  let sum = 0;
  for (const ch of dateKey) if (ch >= "0" && ch <= "9") sum += Number(ch);
  return tasks[sum % tasks.length];
}

export function normalizeWhat(s) {
  return s.trim().toLocaleLowerCase("tr");
}

// Gruplama anahtarı: tr küçük harf "I" -> "ı" yaptığından "Instagram" ile
// "instagram" ayrışırdı; ı -> i katlanarak aynı grupta sayılır.
// Ödünleşim: ı->i katlaması "ırmak" ile "irmak"ı da aynı sayar; bozuk (string olmayan) `what` boş kabul edilir.
const str = (s) => (typeof s === "string" ? s : "");
const groupKey = (s) => normalizeWhat(str(s)).replaceAll("ı", "i");

export function topBirak(emek, n = 3) {
  const groups = new Map();
  for (const e of emek) {
    if (e.result !== "birak") continue;
    const key = groupKey(e.what);
    if (!key) continue;
    const g = groups.get(key);
    if (g) g.count++;
    else groups.set(key, { what: str(e.what).trim(), count: 1 });
  }
  return [...groups.values()].sort((a, b) => b.count - a.count).slice(0, n);
}

export function recentWhats(emek, n = 5) {
  const seen = new Set();
  const out = [];
  for (let i = emek.length - 1; i >= 0 && out.length < n; i--) {
    const w = str(emek[i].what).trim();
    const k = groupKey(w);
    if (!k || seen.has(k)) continue;
    seen.add(k);
    out.push(w);
  }
  return out;
}

// ---- Bahane Yakalayıcı: zihnin öne sürdüğü sebepler (emek kaydındaki `reason`) ----

// Son `days` günde (bugün dahil) aynı sebebin kaç kez yazıldığı.
export function reasonCount(emek, reason, today, days = 7) {
  const key = groupKey(reason);
  if (!key) return 0;
  const inRange = new Set(lastNDays(today, days));
  let count = 0;
  for (const e of emek) {
    if (groupKey(e.reason) !== key) continue;
    const t = new Date(e.at);
    if (!Number.isNaN(t.getTime()) && inRange.has(todayKey(t))) count++;
  }
  return count;
}

export function topReasons(emek, n = 3) {
  const groups = new Map();
  for (const e of emek) {
    const key = groupKey(e.reason);
    if (!key) continue;
    const g = groups.get(key);
    if (g) g.count++;
    else groups.set(key, { reason: str(e.reason).trim(), count: 1 });
  }
  return [...groups.values()].sort((a, b) => b.count - a.count).slice(0, n);
}

// Önce son yazılanlar, yer kalırsa hazır örnekler (tekrarsız).
export function reasonSuggestions(emek, defaults = [], n = 5) {
  const seen = new Set();
  const out = [];
  const add = (r) => {
    const w = str(r).trim();
    const k = groupKey(w);
    if (!k || seen.has(k) || out.length >= n) return;
    seen.add(k);
    out.push(w);
  };
  for (let i = emek.length - 1; i >= 0 && out.length < n; i--) add(emek[i].reason);
  for (const d of defaults) add(d);
  return out;
}

export function elapsedMinutes(active, now) {
  if (!active) return 0;
  const ms = now.getTime() - new Date(active.start).getTime();
  return Number.isNaN(ms) ? 0 : Math.max(0, Math.floor(ms / 60000));
}
