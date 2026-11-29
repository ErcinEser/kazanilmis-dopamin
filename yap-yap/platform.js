// Platform köprüsü: aynı oyun kodu web, Android (Capacitor) ve Steam (Electron) üzerinde çalışır.
// Platforma özel her şey burada; yoksa sessizce web davranışına düşer.

import { PROGRESS_KEY } from "./progress.js";

const native = typeof window !== "undefined" ? window.yapyapNative : undefined; // Electron preload
const cap = typeof window !== "undefined" ? window.Capacitor : undefined;
const plugins = cap?.Plugins || {};

export const platform = native ? "steam" : cap?.isNativePlatform?.() ? cap.getPlatform() : "web";

// Kayıt: Steam'de ilerleme ayrıca bir dosyaya yazılır, Steam Bulut onu eşitler.
export function makeStorage(base) {
  if (!native?.readSave) return base;
  return {
    getItem(k) {
      if (k === PROGRESS_KEY) {
        try { const s = native.readSave(); if (s) return s; } catch {}
      }
      return base?.getItem(k) ?? null;
    },
    setItem(k, v) {
      try { base?.setItem(k, v); } catch {}
      if (k === PROGRESS_KEY) native.writeSave(String(v));
    },
  };
}

export function unlockAchievement(id) {
  try { native?.unlockAchievement?.(id); } catch {}
}

export function haptic(ms) {
  try {
    if (plugins.Haptics) plugins.Haptics.impact({ style: ms > 30 ? "HEAVY" : "LIGHT" });
    else navigator.vibrate?.(ms);
  } catch {}
}

// Android geri tuşu.
export function onBack(handler) {
  try { plugins.App?.addListener("backButton", handler); } catch {}
}

export function exitApp() {
  try { if (plugins.App) plugins.App.exitApp(); else native?.quit?.(); } catch {}
}

export function setupScreen() {
  try { plugins.StatusBar?.hide(); } catch {}
  document.documentElement.dataset.platform = platform;
}
