// Arayüz metinleri: Türkçe ve İngilizce.

export const LANG_KEY = "yapyap-lang";
export const LANGS = ["tr", "en"];

export const STR = {
  tr: {
    tagline: "Çok konuşma, yap.",
    channel: "Kanalım",
    subs: "abone",
    nextGoal: "Sonraki hedef: {n} abone",
    allGoals: "Bütün hedefler tamam!",
    chapters: "Bölümler",
    lockedAt: "{n} abonede açılır",
    gainInfo: "Her puan = {n} abone",
    best: "En iyi",
    play: "Oyna",
    howTo: "Nasıl oynanır?",
    ruleLaf: "Dokun, patlat. Kaçarsa gevezelik artar.",
    ruleIs: "Dokun, yap. Seri yaparsan puan katlanır.",
    ruleBad: "İş kaçmasın. Gevezelik dolarsa oyun biter.",
    ruleFake: "Sahte iş: iş gibi görünür, aslında erteleme. Dokunma.",
    rulePad: "Kumanda veya ok tuşları: nişangahı gezdir, A ya da Boşluk ile vur.",
    score: "Puan", time: "Süre", streak: "Seri", meter: "Gevezelik",
    tagLaf: "LAF", tagIs: "İŞ", twoTaps: " · 2 DOKUN", oneMore: " · 1 DAHA",
    lafLabel: "Laf", isLabel: "İş",
    missFloat: "İş kaçtı", escapeFloat: "Laf birikti", fakeFloat: "Sahte iş!", dodgeFloat: "Kandırmadı",
    resLost: "Laf kazandı", resGreat: "Konuşmadın, yaptın", resGood: "İşe geçtin", resTime: "Süre bitti",
    points: "puan",
    newBest: "Yeni rekor!",
    gained: "+{n} abone",
    unlockedCh: "Yeni bölüm açıldı: {name}",
    plaque: "Plaket kazandın: {n} abone!",
    sDone: "Yapılan iş", sPopped: "Kesilen laf", sMissed: "Kaçan iş", sStreak: "En uzun seri", sFooled: "Kandıran sahte iş",
    today: "Bugün yapacağın tek iş",
    again: "Tekrar oyna",
    back: "Kanala dön",
    sound: "Ses",
    lang: "Dil",
    character: "Kanal sahibi karakter",
    achvTitle: "Başarımlar ({n}/{total})",
    newAchv: "Başarım: {name}",
  },
  en: {
    tagline: "Less talk, more do.",
    channel: "My channel",
    subs: "subscribers",
    nextGoal: "Next goal: {n} subscribers",
    allGoals: "Every goal reached!",
    chapters: "Chapters",
    lockedAt: "Unlocks at {n} subscribers",
    gainInfo: "Each point = {n} subscribers",
    best: "Best",
    play: "Play",
    howTo: "How to play",
    ruleLaf: "Tap to pop. If it escapes, chatter grows.",
    ruleIs: "Tap to do it. Streaks multiply your points.",
    ruleBad: "Don't miss work. If chatter fills up, it's over.",
    ruleFake: "Fake work looks like work but it's stalling. Don't tap.",
    rulePad: "Gamepad or arrow keys: move the crosshair, hit with A or Space.",
    score: "Score", time: "Time", streak: "Streak", meter: "Chatter",
    tagLaf: "TALK", tagIs: "DO", twoTaps: " · 2 TAPS", oneMore: " · 1 MORE",
    lafLabel: "Talk", isLabel: "Do",
    missFloat: "Work missed", escapeFloat: "Talk piled up", fakeFloat: "Fake work!", dodgeFloat: "Not fooled",
    resLost: "Talk won", resGreat: "You didn't talk, you did", resGood: "You got to work", resTime: "Time's up",
    points: "points",
    newBest: "New best!",
    gained: "+{n} subscribers",
    unlockedCh: "New chapter unlocked: {name}",
    plaque: "Plaque earned: {n} subscribers!",
    sDone: "Work done", sPopped: "Talk popped", sMissed: "Work missed", sStreak: "Best streak", sFooled: "Fake work tapped",
    today: "Your one task for today",
    again: "Play again",
    back: "Back to channel",
    sound: "Sound",
    lang: "Language",
    character: "Channel owner character",
    achvTitle: "Achievements ({n}/{total})",
    newAchv: "Achievement: {name}",
  },
};

export function detectLang(storage, navLang = "") {
  try {
    const saved = storage?.getItem(LANG_KEY);
    if (LANGS.includes(saved)) return saved;
  } catch {}
  return String(navLang).toLowerCase().startsWith("tr") ? "tr" : "en";
}

export function saveLang(storage, lang) {
  try { storage?.setItem(LANG_KEY, lang); } catch {}
}

export function makeT(lang) {
  const dict = STR[lang] || STR.en;
  return (key, vars = {}) => {
    const s = dict[key] ?? STR.en[key] ?? key;
    return s.replace(/\{(\w+)\}/g, (_, k) => (vars[k] ?? `{${k}}`));
  };
}

export function formatNum(n, lang) {
  try { return new Intl.NumberFormat(lang === "tr" ? "tr-TR" : "en-US").format(n); } catch { return String(n); }
}
