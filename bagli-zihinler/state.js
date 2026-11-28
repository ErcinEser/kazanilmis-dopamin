// Saf mantık: DOM/depolama yok. Okurun ilerlemesi, seçimler ve ruhun özellikleri.
import { CHAPTERS, CHOICES, PARTS, ENDINGS } from "./story.js";

export const CHAPTER_COUNT = CHAPTERS.length;
export const FINAL_CHOICE = "c6";
export const FONT_MIN = -1;
export const FONT_MAX = 3;

const BOND_MAX = 6;   // c1 c3 c4 c5 (±1) + c6 (±2)
const WARMTH_SPAN = 3;

const clamp = (n, lo, hi) => Math.min(hi, Math.max(lo, n));
const isObj = (o) => o !== null && typeof o === "object" && !Array.isArray(o);

export function newState() {
  return { v: 1, choices: {}, chapter: 1, reached: 1, font: 0 };
}

// Bozuk ya da eski veriyi güvenli bir duruma çevirir.
export function sanitize(raw) {
  const s = newState();
  if (!isObj(raw)) return s;
  if (isObj(raw.choices)) {
    for (const id of Object.keys(CHOICES)) {
      const i = raw.choices[id];
      if (Number.isInteger(i) && i >= 0 && i < CHOICES[id].options.length) s.choices[id] = i;
    }
  }
  if (Number.isInteger(raw.font)) s.font = clamp(raw.font, FONT_MIN, FONT_MAX);
  // Ulaşılan bölüm, seçimlerin izin verdiğinden ileri olamaz.
  let reached = 1;
  while (reached < CHAPTER_COUNT && isChapterDone(reached, s)) reached++;
  s.reached = Number.isInteger(raw.reached) ? clamp(raw.reached, 1, reached) : reached;
  s.chapter = Number.isInteger(raw.chapter) ? clamp(raw.chapter, 1, s.reached) : s.reached;
  return s;
}

export function ending(state) {
  const i = state.choices[FINAL_CHOICE];
  return i === undefined ? null : CHOICES[FINAL_CHOICE].options[i].ending;
}

function totals(state) {
  let bond = 0, warmth = 0;
  for (const [id, i] of Object.entries(state.choices)) {
    const eff = CHOICES[id]?.options[i]?.effect;
    if (!eff) continue;
    bond += eff.bond;
    warmth += eff.warmth;
  }
  return { bond, warmth };
}

// Ruhun görüntüsünü belirleyen değerler. bond/warmth −1..1 arasındadır.
export function soulTraits(state) {
  const t = totals(state);
  const end = ending(state);
  return {
    bond: clamp(t.bond / BOND_MAX, -1, 1),
    warmth: clamp(t.warmth / WARMTH_SPAN, -1, 1),
    wound: end === "kapi" ? "door" : end === "birlik" ? "closed" : "open",
    ending: end,
  };
}

// Ana ekrandaki "Ruh şu an" satırları: sade Türkçe.
export function soulSummary(state) {
  const t = soulTraits(state);
  const wound = { open: "açık", door: "bir kapı", closed: "kapalı" }[t.wound];
  const light = t.warmth > 0.25 ? "sıcak" : t.warmth < -0.1 ? "soğuk, çatlak" : "ılık";
  const faces = t.wound === "closed" ? "tek yüz" : "durmadan değişiyor";
  const lean = t.bond > 0.2 ? "birliğe yakın" : t.bond < -0.2 ? "sessizliğe yakın" : "ikisinin arasında";
  return [
    { label: "Yara", value: wound },
    { label: "Işık", value: light },
    { label: "Yüzler", value: faces },
    { label: "Eğilim", value: lean },
  ];
}

// Bölümü, sona göre değişen hâliyle döndürür (branching: true). Son henüz belli değilse başlık ve bloklar null olur.
export function getChapter(no, state) {
  const ch = CHAPTERS[no - 1];
  if (!ch) return null;
  const part = PARTS[ch.part];
  const base = { no, part: ch.part, partLabel: part.label, partName: part.name, branching: !!ch.variants };
  if (!ch.variants) return { ...base, title: ch.title, blocks: ch.blocks };
  const variant = ch.variants[ending(state)];
  if (!variant) return { ...base, title: null, blocks: null };
  return { ...base, title: variant.title, blocks: variant.blocks };
}

function blockApplies(block, state, traits) {
  if (block.when) {
    for (const [id, i] of Object.entries(block.when)) {
      if (state.choices[id] !== i) return false;
    }
  }
  if (block.warm !== undefined && (traits.warmth > 0) !== block.warm) return false;
  return true;
}

// Okura şu an gösterilecek parçalar. İlk cevaplanmamış seçimde durur.
// items: { type: "p", text } | { type: "choice", id, prompt, options, chosen } | { type: "result", id, text }
export function visibleItems(no, state) {
  const ch = getChapter(no, state);
  if (!ch || !ch.blocks) return { items: [], done: false };
  const traits = soulTraits(state);
  const items = [];
  for (const block of ch.blocks) {
    if (typeof block === "string") {
      items.push({ type: "p", text: block });
    } else if (block.choice) {
      const choice = CHOICES[block.choice];
      const chosen = state.choices[block.choice];
      items.push({
        type: "choice",
        id: block.choice,
        prompt: choice.prompt,
        options: choice.options.map((o) => o.label),
        chosen: chosen === undefined ? null : chosen,
      });
      if (chosen === undefined) return { items, done: false };
      for (const text of choice.options[chosen].result) items.push({ type: "result", id: block.choice, text });
    } else if (blockApplies(block, state, traits)) {
      items.push({ type: "p", text: block.text });
    }
  }
  return { items, done: true };
}

export function isChapterDone(no, state) {
  return visibleItems(no, state).done;
}

// Bölümler sırayla açılır: okur bir bölümü açıp (varsa) seçimini yapmadan sonrakine geçemez.
export function isUnlocked(no, state) {
  if (!Number.isInteger(no) || no < 1 || no > CHAPTER_COUNT) return false;
  return no <= state.reached || (no === state.reached + 1 && isChapterDone(state.reached, state));
}

// Okundu: okur bu bölümden sonrakine geçmiş, ya da son bölümü bitirmiş.
export function isRead(no, state) {
  return no < state.reached || (no === CHAPTER_COUNT && isFinished(state));
}

export function isFinished(state) {
  return state.reached === CHAPTER_COUNT && isChapterDone(CHAPTER_COUNT, state);
}

// Bir seçim bir kez yapılır; değiştirmek için geri alınması ya da baştan başlanması gerekir.
export function choose(state, id, index) {
  const choice = CHOICES[id];
  if (!choice || !choice.options[index] || state.choices[id] !== undefined) return state;
  return { ...state, choices: { ...state.choices, [id]: index } };
}

// Sadece son seçim geri alınabilir: okur öbür sonu baştan başlamadan görebilsin diye.
export function undoFinalChoice(state) {
  if (state.choices[FINAL_CHOICE] === undefined) return state;
  const choices = { ...state.choices };
  delete choices[FINAL_CHOICE];
  const no = CHAPTERS.findIndex((c) => c.blocks?.some((b) => b.choice === FINAL_CHOICE)) + 1;
  return { ...state, choices, chapter: no, reached: no };
}

export function goTo(state, no) {
  if (!isUnlocked(no, state)) return state;
  return { ...state, chapter: no, reached: Math.max(state.reached, no) };
}

export function setFont(state, step) {
  return { ...state, font: clamp(step, FONT_MIN, FONT_MAX) };
}

export function endingInfo(state) {
  const end = ending(state);
  return end ? { key: end, ...ENDINGS[end] } : null;
}

// --- Depolama (storage dışarıdan verilir; testte sahte kullanılabilir) ---
export const STORAGE_KEY = "bz-state";

export function load(storage) {
  try {
    const raw = storage.getItem(STORAGE_KEY);
    return raw ? sanitize(JSON.parse(raw)) : newState();
  } catch {
    return newState();
  }
}

export function save(storage, state) {
  try {
    storage.setItem(STORAGE_KEY, JSON.stringify(state));
    return true;
  } catch {
    return false;
  }
}
