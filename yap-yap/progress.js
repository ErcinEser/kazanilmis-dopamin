// Kanal ilerlemesi: kazanılan aboneler, bölüm kilitleri, rekorlar ve plaketler.
// Veri sadece cihazda saklanır.

import { ACHIEVEMENT_IDS } from "./achievements.js";

export const PROGRESS_KEY = "yapyap-progress";
export const OLD_BEST_KEY = "yapyap-best"; // ilk sürümün tek rekoru

export const MILESTONES = [100, 1000, 10000, 100000, 1000000];

export function newProgress() {
  return { subs: 0, best: {}, plaques: [], chapter: "vlog", achievements: [] };
}

const num = (v) => (Number.isFinite(v) && v > 0 ? Math.floor(v) : 0);

export function sanitize(raw) {
  const p = newProgress();
  if (!raw || typeof raw !== "object") return p;
  p.subs = num(raw.subs);
  if (raw.best && typeof raw.best === "object") {
    for (const [k, v] of Object.entries(raw.best)) if (num(v)) p.best[k] = num(v);
  }
  if (Array.isArray(raw.plaques)) p.plaques = MILESTONES.filter((m) => raw.plaques.includes(m));
  if (typeof raw.chapter === "string") p.chapter = raw.chapter;
  if (Array.isArray(raw.achievements)) p.achievements = ACHIEVEMENT_IDS.filter((a) => raw.achievements.includes(a));
  return p;
}

export function loadProgress(storage) {
  let p = newProgress();
  try {
    const s = storage?.getItem(PROGRESS_KEY);
    if (s) p = sanitize(JSON.parse(s));
    else {
      // İlk sürümden kalan rekoru Vlog bölümüne taşı.
      const old = num(Number(storage?.getItem(OLD_BEST_KEY)));
      if (old) p.best.vlog = old;
    }
  } catch { p = newProgress(); }
  return p;
}

export function saveProgress(storage, p) {
  try { storage?.setItem(PROGRESS_KEY, JSON.stringify(p)); return true; } catch { return false; }
}

export function isUnlocked(p, ch) { return p.subs >= ch.unlockAt; }

export function nextMilestone(subs) { return MILESTONES.find((m) => m > subs) ?? null; }
export function prevMilestone(subs) { return [...MILESTONES].reverse().find((m) => m <= subs) ?? 0; }

// Bir sonraki hedefe ne kadar kaldı: 0..1
export function milestoneProgress(subs) {
  const next = nextMilestone(subs);
  if (next === null) return 1;
  const prev = prevMilestone(subs);
  return (subs - prev) / (next - prev);
}

// Oyun sonucunu ilerlemeye işler; yeni bir nesne döndürür, eskisini değiştirmez.
export function applyResult(p, ch, score, chapters) {
  const gained = Math.max(0, Math.floor(score)) * ch.gain;
  const before = p.subs;
  const after = before + gained;
  const prevBest = p.best[ch.id] || 0;
  const next = {
    ...p,
    subs: after,
    best: { ...p.best, [ch.id]: Math.max(prevBest, Math.floor(score)) },
    plaques: MILESTONES.filter((m) => m <= after),
  };
  return {
    progress: next,
    gained,
    newBest: score > prevBest && score > 0,
    prevBest,
    unlocked: chapters.filter((c) => c.unlockAt > before && c.unlockAt <= after).map((c) => c.id),
    plaques: MILESTONES.filter((m) => m > before && m <= after),
  };
}
