// Arayüz: ana ekran, okuma sayfası, seçimler. Mantık state.js'te, ruhun çizimi soul.js'te.
import { PARTS } from "./story.js";
import {
  CHAPTER_COUNT, FONT_MIN, FONT_MAX, load, save, newState, choose, undoFinalChoice, goTo, setFont,
  getChapter, visibleItems, isChapterDone, isUnlocked, isRead, isFinished, soulTraits, soulSummary, endingInfo,
} from "./state.js";
import { createSoul } from "./soul.js";

const view = document.getElementById("view");
const panel = document.getElementById("soul-panel");
const caption = document.getElementById("soul-caption");
const resetDialog = document.getElementById("reset-dialog");
const wide = matchMedia("(min-width: 900px)");

const storage = (() => { try { return globalThis.localStorage; } catch { return null; } })();
let state = storage ? load(storage) : newState();
const persist = () => { if (storage) save(storage, state); };

// --- Ruh ---
const CAPTIONS = {
  wound: () => "Burada ses yok.",
  palm: (t) => (t.wound === "closed" ? "Pürüzsüz. Artık sızlamıyor." : "Sol avucunun ortasında bir boşluk var."),
  face: (t) => (t.wound === "closed" ? "Tek bir yüz. Kimseye ait değil." : "Sekiz milyar yüz. Gözler hep aynı."),
  chest: (t) => (t.wound === "closed" ? "Tek, büyük bir vuruş." : "Binlerce küçük nabız."),
};
let captionTimer = 0;
function showCaption(text, ms = 3200) {
  clearTimeout(captionTimer);
  caption.textContent = text;
  caption.classList.add("on");
  if (ms) captionTimer = setTimeout(() => caption.classList.remove("on"), ms);
}

const soul = createSoul(document.getElementById("soul"), {
  onTouch(region) {
    const make = CAPTIONS[region];
    if (make) showCaption(make(soulTraits(state)));
    else caption.classList.remove("on");
  },
});
soul.setTraits(soulTraits(state), { immediate: true });
showCaption("Ruha dokun", 0);

// Dar ekranda okurken ruh köşede küçük bir daire olur; dokununca büyür.
function syncSoulMode() {
  const compact = document.body.dataset.view === "read" && !wide.matches && !panel.classList.contains("expanded");
  soul.setMode(compact ? "head" : "full");
  soul.setInteractive(!compact);
}
function setExpanded(on) {
  panel.classList.toggle("expanded", on);
  document.body.classList.toggle("soul-expanded", on);
  syncSoulMode();
  if (on) document.getElementById("soul-close").focus();
}
document.getElementById("soul-open").addEventListener("click", () => setExpanded(true));
document.getElementById("soul-close").addEventListener("click", () => setExpanded(false));
document.addEventListener("keydown", (e) => { if (e.key === "Escape" && panel.classList.contains("expanded")) setExpanded(false); });
wide.addEventListener("change", () => { setExpanded(false); });

// --- DOM yardımcısı ---
function el(tag, props = {}, ...children) {
  const node = document.createElement(tag);
  for (const [key, value] of Object.entries(props)) {
    if (value === false || value == null) continue;
    if (key === "class") node.className = value;
    else if (key === "text") node.textContent = value;
    else if (key.startsWith("on")) node.addEventListener(key.slice(2), value);
    else node.setAttribute(key, value === true ? "" : value);
  }
  for (const child of children.flat(Infinity)) if (child) node.append(child);
  return node;
}

// replaceChildren null'ı "null" yazısına çevirir; boşları ayıklar.
const mount = (...nodes) => view.replaceChildren(...nodes.flat(Infinity).filter(Boolean));

const chapterHref = (no) => `#/bolum/${no}`;

// --- Ana ekran ---
function renderHome() {
  const started = state.reached > 1 || Object.keys(state.choices).length > 0;
  const finished = isFinished(state);
  const end = finished ? endingInfo(state) : null;
  const current = getChapter(state.chapter, state);

  const cta = finished
    ? el("a", { class: "btn", href: chapterHref(CHAPTER_COUNT), text: "Sonu yeniden oku" })
    : el("a", { class: "btn", href: chapterHref(state.chapter) },
        started ? `Devam et · ${state.chapter}. Bölüm` : "Okumaya başla");

  const parts = PARTS.map((part, index) => {
    const rows = [];
    for (let no = 1; no <= CHAPTER_COUNT; no++) {
      const ch = getChapter(no, state);
      if (ch.part !== index) continue;
      const open = isUnlocked(no, state);
      const done = isRead(no, state);
      const status = !open ? "Kilitli" : done ? "Okundu" : no === state.chapter && started ? "Sürüyor" : "Açık";
      // Sona göre değişen bölümlerin adı, okur oraya varana kadar gizli kalır.
      const title = ch.title && (open || !ch.branching) ? ch.title : "Seçimine bağlı";
      const inner = [el("span", { class: "no", text: String(no) }), el("span", { class: "title", text: title }), el("span", { class: "status", text: status })];
      rows.push(el("li", { class: open ? (done ? "done" : "open") : "locked" },
        open ? el("a", { href: chapterHref(no) }, inner) : el("div", { "aria-disabled": "true" }, inner)));
    }
    return el("section", { class: "part" },
      el("h3", {}, el("span", { text: part.label }), ` · ${part.name}`),
      el("ol", {}, rows));
  });

  mount(
    el("header", { class: "cover" },
      el("p", { class: "eyebrow", text: "Bir kitap · Yolunu sen seçersin" }),
      el("h1", { text: "Bağlı Zihinler" }),
      el("p", { class: "lede", text: "Yıl 2091. Bütün insanların zihni birbirine bağlı. Bu birleşmenin içinden bir ruh doğdu. Hikâyeyi o anlatıyor; önemli yerlerde ne yapacağına sen karar veriyorsun ve ruh buna göre değişiyor." }),
      cta,
      !finished && started && current?.title ? el("p", { class: "hint", text: `Kaldığın yer: ${current.title}` }) : null,
    ),
    end ? el("section", { class: "ending-card" },
      el("p", { class: "eyebrow", text: "Ulaştığın son" }),
      el("h2", { text: end.name }),
      el("p", { text: end.line })) : null,
    el("section", { class: "soul-now" },
      el("h2", { text: "Ruh şu an" }),
      el("dl", {}, soulSummary(state).map((row) => el("div", {}, el("dt", { text: row.label }), el("dd", { text: row.value })))),
    ),
    el("section", { class: "chapters" }, el("h2", { text: "Bölümler" }), parts),
    started ? el("footer", { class: "home-foot" },
      el("button", { class: "btn ghost", type: "button", onclick: () => resetDialog.showModal(), text: "Baştan başla" })) : null,
  );
}

// --- Okuma sayfası ---
function renderChoice(item) {
  const answered = item.chosen !== null;
  return el("div", { class: `choice${answered ? " answered" : ""}`, role: "group", "aria-label": "Seçim", "data-choice": item.id },
    el("p", { class: "prompt", text: item.prompt }),
    answered ? null : el("p", { class: "ask", text: "Ne yapsın?" }),
    el("div", { class: "options" }, item.options.map((label, index) => {
      const picked = item.chosen === index;
      return el("button", {
        type: "button",
        class: `option${picked ? " picked" : ""}`,
        disabled: answered,
        "aria-pressed": answered ? String(picked) : null,
        onclick: () => onChoose(item.id, index),
        text: label,
      });
    })),
  );
}

function renderReader(no, freshChoice = null) {
  const ch = getChapter(no, state);
  const { items, done } = visibleItems(no, state);
  document.documentElement.style.setProperty("--font-step", String(state.font));

  const body = [];
  let fresh = false, freshIndex = 0;
  for (const item of items) {
    let node;
    if (item.type === "choice") {
      node = renderChoice(item);
      if (item.id === freshChoice) fresh = true;
    } else {
      node = el("p", { class: item.type === "result" ? "result" : null, text: item.text });
      if (fresh) {
        node.classList.add("fresh");
        node.style.animationDelay = `${Math.min(freshIndex++, 8) * 140}ms`;
      }
    }
    body.push(node);
    if (item.type === "result" && fresh && items[items.indexOf(item) + 1]?.type !== "result") {
      body.push(el("p", { class: "soul-note fresh", style: `animation-delay:${Math.min(freshIndex, 8) * 140}ms` },
        "Seçimin ruhu değiştirdi. ",
        el("button", { type: "button", class: "link", onclick: () => setExpanded(true), text: "Ruha bak" })));
    }
  }

  const foot = [];
  if (done && no < CHAPTER_COUNT) {
    const next = getChapter(no + 1, state);
    foot.push(el("a", { class: "btn next", href: chapterHref(no + 1) },
      el("small", { text: "Sonraki bölüm" }), next.title ?? ""));
  }
  if (done && no === CHAPTER_COUNT) {
    const end = endingInfo(state);
    foot.push(el("section", { class: "ending-card" },
      el("p", { class: "eyebrow", text: "Son" }),
      el("h2", { text: end.name }),
      el("p", { text: end.line }),
      el("div", { class: "actions" },
        el("button", { type: "button", class: "btn mobile-only", onclick: () => setExpanded(true), text: "Ruha bak" }),
        el("button", { type: "button", class: "btn ghost", onclick: onUndoFinal, text: "Son seçimi değiştir, öbür sonu oku" }),
        el("a", { class: "btn ghost", href: "#/", text: "Bölümlere dön" }))));
  }
  if (no > 1) foot.push(el("a", { class: "prev", href: chapterHref(no - 1), text: "‹ Önceki bölüm" }));

  mount(
    el("nav", { class: "reader-bar", "aria-label": "Okuma" },
      el("a", { href: "#/", text: "‹ Bölümler" }),
      el("span", { class: "count", text: `${no} / ${CHAPTER_COUNT}` }),
      el("span", { class: "font" },
        el("button", { type: "button", "aria-label": "Yazıyı küçült", disabled: state.font <= FONT_MIN, onclick: () => onFont(-1), text: "A−" }),
        el("button", { type: "button", "aria-label": "Yazıyı büyüt", disabled: state.font >= FONT_MAX, onclick: () => onFont(1), text: "A+" })),
    ),
    el("div", { class: "progress", role: "presentation" }, el("span", { style: `width:${((no - (done ? 0 : 0.5)) / CHAPTER_COUNT) * 100}%` })),
    el("article", { class: "chapter" },
      el("p", { class: "eyebrow", text: `${ch.partLabel} · ${ch.partName}` }),
      el("h1", {}, el("span", { class: "no", text: `${no}. Bölüm` }), ch.title),
      body,
      el("footer", { class: "chapter-foot" }, foot),
    ),
  );
}

function onChoose(id, index) {
  const next = choose(state, id, index);
  if (next === state) return;
  state = next;
  persist();
  soul.setTraits(soulTraits(state));
  soul.ripple();
  panel.classList.remove("changed");
  void panel.offsetWidth; // animasyonu yeniden başlat
  panel.classList.add("changed");
  renderReader(state.chapter, id);
  const block = view.querySelector(`[data-choice="${id}"]`);
  const first = block?.nextElementSibling;
  if (first) { first.tabIndex = -1; first.focus({ preventScroll: true }); }
  block?.scrollIntoView({ behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth", block: "start" });
}

function onUndoFinal() {
  state = undoFinalChoice(state);
  persist();
  soul.setTraits(soulTraits(state));
  if (location.hash === chapterHref(state.chapter)) route(); else location.hash = chapterHref(state.chapter);
}

function onFont(delta) {
  state = setFont(state, state.font + delta);
  persist();
  renderReader(state.chapter);
}

resetDialog.addEventListener("close", () => {
  if (resetDialog.returnValue !== "reset") return;
  resetDialog.returnValue = "";
  state = { ...newState(), font: state.font };
  persist();
  soul.setTraits(soulTraits(state));
  soul.ripple();
  if (location.hash && location.hash !== "#/") location.hash = "#/"; else route();
});

// --- Yönlendirme ---
function route() {
  const match = location.hash.match(/^#\/bolum\/(\d+)$/);
  const no = match ? Number(match[1]) : 0;
  setExpanded(false);
  if (match && isUnlocked(no, state)) {
    state = goTo(state, no);
    persist();
    document.body.dataset.view = "read";
    renderReader(no);
    document.title = `${no}. ${getChapter(no, state).title} · Bağlı Zihinler`;
  } else {
    if (match) history.replaceState(null, "", "#/");
    document.body.dataset.view = "home";
    renderHome();
    document.title = "Bağlı Zihinler";
  }
  syncSoulMode();
  scrollTo(0, 0);
  view.focus({ preventScroll: true });
}
addEventListener("hashchange", route);
route();

if ("serviceWorker" in navigator && location.protocol === "https:") {
  navigator.serviceWorker.register("./sw.js").catch(() => {});
}
