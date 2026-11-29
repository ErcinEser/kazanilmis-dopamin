// Başarımlar. Kimlikler (id) Steam'deki başarım adlarıyla birebir aynı olmalı.

import { CHAPTERS } from "./content.js";

export const ACHIEVEMENTS = [
  { id: "FIRST_VIDEO", name: { tr: "İlk video", en: "First video" },
    desc: { tr: "İlk oyununu bitir.", en: "Finish your first game." },
    test: () => true },
  { id: "STREAK_10", name: { tr: "Durmak yok", en: "Unstoppable" },
    desc: { tr: "Üst üste 10 iş yap.", en: "Do 10 tasks in a row." },
    test: ({ game }) => game.bestStreak >= 10 },
  { id: "SCORE_100", name: { tr: "Yüzlük", en: "Century" },
    desc: { tr: "Tek oyunda 100 puan al.", en: "Score 100 in one game." },
    test: ({ game }) => game.score >= 100 },
  { id: "NO_MISS", name: { tr: "Hiçbir iş kaçmadı", en: "Nothing slipped" },
    desc: { tr: "Hiç iş kaçırmadan süreyi bitir.", en: "Reach the end without missing any work." },
    test: ({ game }) => game.reason === "time" && game.missed === 0 },
  { id: "NO_TALK", name: { tr: "Laf yok", en: "No small talk" },
    desc: { tr: "Hiç laf kaçırmadan süreyi bitir.", en: "Reach the end without letting any talk escape." },
    test: ({ game }) => game.reason === "time" && game.escaped === 0 },
  { id: "NOT_FOOLED", name: { tr: "Kandırılamaz", en: "Can't fool me" },
    desc: { tr: "Teknoloji bölümünü hiç sahte işe dokunmadan bitir.", en: "Finish Tech without tapping any fake work." },
    test: ({ game, chapterId }) => chapterId === "tech" && game.reason === "time" && game.fooled === 0 },
  { id: "SUBS_1K", name: { tr: "1 bin abone", en: "1K subscribers" },
    desc: { tr: "1.000 aboneye ulaş.", en: "Reach 1,000 subscribers." },
    test: ({ progress }) => progress.subs >= 1000 },
  { id: "SUBS_100K", name: { tr: "Gümüş plaket", en: "Silver plaque" },
    desc: { tr: "100.000 aboneye ulaş.", en: "Reach 100,000 subscribers." },
    test: ({ progress }) => progress.subs >= 100000 },
  { id: "SUBS_1M", name: { tr: "Altın plaket", en: "Gold plaque" },
    desc: { tr: "1.000.000 aboneye ulaş.", en: "Reach 1,000,000 subscribers." },
    test: ({ progress }) => progress.subs >= 1000000 },
  { id: "ALL_CHAPTERS", name: { tr: "Her telden", en: "Jack of all trades" },
    desc: { tr: "Beş bölümün hepsinde puan al.", en: "Score in all five chapters." },
    test: ({ progress }) => CHAPTERS.every((c) => (progress.best[c.id] || 0) > 0) },
];

export const ACHIEVEMENT_IDS = ACHIEVEMENTS.map((a) => a.id);

// Bu oyunla yeni kazanılan başarımlar (daha önce alınanlar hariç).
export function newlyEarned(have, ctx) {
  return ACHIEVEMENTS.filter((a) => !have.includes(a.id) && a.test(ctx)).map((a) => a.id);
}

export function achievementById(id) { return ACHIEVEMENTS.find((a) => a.id === id); }
