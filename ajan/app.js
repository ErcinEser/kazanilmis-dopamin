import { evolveSteps, exam, accuracy, LIMITS, GENERATIONS } from "./logic.js";

const $ = (id) => document.getElementById(id);
const NS = "http://www.w3.org/2000/svg";
const fmt = (n) => Math.round(n).toLocaleString("tr");
const svgEl = (tag, attrs = {}, text) => {
  const n = document.createElementNS(NS, tag);
  for (const [k, v] of Object.entries(attrs)) n.setAttribute(k, v);
  if (text != null) n.textContent = text;
  return n;
};

// Grafik ölçüleri (viewBox birimi).
const W = 600, H = 300, PAD = { l: 50, r: 58, t: 14, b: 34 };
const xOf = (gen) => PAD.l + ((gen - 1) / (GENERATIONS - 1)) * (W - PAD.l - PAD.r);
let yMax = 400;
const yOf = (v) => H - PAD.b - (v / yMax) * (H - PAD.t - PAD.b);

let history = [];
let timer = null;

function drawChart(hover = null) {
  const svg = $("chart");
  svg.setAttribute("viewBox", `0 0 ${W} ${H}`);
  const kids = [];
  for (let v = 0; v <= yMax; v += 100) {
    kids.push(svgEl("line", { class: "grid", x1: PAD.l, x2: W - PAD.r, y1: yOf(v), y2: yOf(v) }));
    kids.push(svgEl("text", { class: "tick", x: PAD.l - 6, y: yOf(v) + 6, "text-anchor": "end" }, v));
  }
  for (const g of [1, 10, 20, 30]) {
    kids.push(svgEl("text", { class: "tick", x: xOf(g), y: H - 8, "text-anchor": "middle" }, `${g}.`));
  }
  if (hover) kids.push(svgEl("line", { class: "cross", x1: xOf(hover.gen), x2: xOf(hover.gen), y1: PAD.t, y2: H - PAD.b }));
  if (history.length) {
    // Basamaklı çizgi: şampiyon bir sonraki kabule kadar aynı kalır.
    let d = `M${xOf(1)},${yOf(history[0].score)}`;
    for (const h of history.slice(1)) d += ` H${xOf(h.gen)} V${yOf(h.score)}`;
    kids.push(svgEl("path", { class: "champ", d }));
    for (const h of history) {
      if (!h.accepted) kids.push(svgEl("circle", { class: "lose", cx: xOf(h.gen), cy: yOf(h.childScore), r: 4 }));
    }
    for (const h of history) {
      if (h.accepted) kids.push(svgEl("circle", { class: "win", cx: xOf(h.gen), cy: yOf(h.score), r: 5 }));
    }
    const last = history.at(-1);
    kids.push(svgEl("text", { class: "end-label", x: xOf(last.gen) + 8, y: yOf(last.score) + 6 }, fmt(last.score)));
  }
  svg.replaceChildren(...kids);
}

function showTip(clientX) {
  const svg = $("chart"), tip = $("tip");
  if (!history.length) return;
  const box = svg.getBoundingClientRect();
  const vx = ((clientX - box.left) / box.width) * W;
  const gen = Math.round(1 + ((vx - PAD.l) / (W - PAD.l - PAD.r)) * (GENERATIONS - 1));
  const h = history[Math.min(history.length, Math.max(1, gen)) - 1];
  drawChart(h);
  const line = h.gen === 1 ? "Başlangıç (acemi)" : h.accepted ? `Çocuk <b>${fmt(h.childScore)}</b> yaptı, yerine geçti` : `Çocuk <b>${fmt(h.childScore)}</b> yaptı, elendi`;
  tip.innerHTML = `<div class="muted">${h.gen}. nesil</div><div>Şampiyon: <b>${fmt(h.score)}</b></div><div>${line}</div>`;
  tip.hidden = false;
  const px = (xOf(h.gen) / W) * box.width;
  const left = Math.min(box.width - tip.offsetWidth, Math.max(0, px + (px > box.width / 2 ? -tip.offsetWidth - 10 : 10)));
  tip.style.left = `${left}px`;
}
function hideTip() { $("tip").hidden = true; drawChart(); }

const GENES = [
  { key: "isBias", name: "İşe öncelik", value: (a) => `%${fmt(a.isBias * 100)}`,
    note: (a) => a.isBias > 0.6 ? "Önce iş balonlarına gidiyor." : a.isBias < 0.4 ? "Önce laf balonlarına gidiyor." : "İş ile lafı neredeyse eşit tutuyor." },
  { key: "speed", name: "Hız", value: (a) => `saniyede ${a.speed.toLocaleString("tr", { maximumFractionDigits: 1 })} dokunuş`,
    note: (a) => `Bu hızda her 100 dokunuşun ${fmt(accuracy(a.speed) * 100)} tanesi isabet ediyor.` },
  { key: "urgency", name: "Aciliyet", value: (a) => `%${fmt((a.urgency / LIMITS.urgency[1]) * 100)}`,
    note: (a) => a.urgency > 1 ? "Kaçmak üzere olan balona öncelik veriyor." : "Balonun ekrandaki yerine az bakıyor." },
];

function drawGenes(agent) {
  const wrap = $("genes");
  wrap.replaceChildren(...GENES.map((g) => {
    const [lo, hi] = LIMITS[g.key];
    const div = document.createElement("div");
    div.className = "gene";
    div.innerHTML = `<div class="gene-head"><span></span><b></b></div><div class="bar"><span></span></div><p></p>`;
    div.querySelector(".gene-head span").textContent = g.name;
    div.querySelector("b").textContent = g.value(agent);
    div.querySelector(".bar span").style.width = `${((agent[g.key] - lo) / (hi - lo)) * 100}%`;
    div.querySelector("p").textContent = g.note(agent);
    return div;
  }));
}

function drawRows() {
  $("rows").replaceChildren(...history.map((h) => {
    const tr = document.createElement("tr");
    const cells = [`${h.gen}.`, fmt(h.childScore), h.gen === 1 ? "başlangıç" : h.accepted ? "geçti" : "elendi", fmt(h.score)];
    for (const c of cells) { const td = document.createElement("td"); td.textContent = c; tr.append(td); }
    return tr;
  }));
}

function drawHero(done) {
  const first = history[0], last = history.at(-1);
  $("first").textContent = fmt(first.score);
  $("now").textContent = fmt(last.score);
  $("now-label").textContent = `${last.gen}. nesil`;
  const wins = history.filter((h) => h.accepted).length - 1;
  $("gain").textContent = done
    ? `${GENERATIONS} nesilde ${wins} çocuk yerine geçti, ${GENERATIONS - 1 - wins} çocuk elendi. Skor ${(last.score / Math.max(1, first.score)).toLocaleString("tr", { maximumFractionDigits: 1 })} katına çıktı.`
    : `${last.gen}. nesil oynuyor…`;
}

function run(seed) {
  clearTimeout(timer);
  history = [];
  $("again").disabled = true;
  $("exam").textContent = "Deney bitince hesaplanır…";
  $("tip").hidden = true;
  const steps = evolveSteps(seed);
  const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const tick = () => {
    const { value, done } = steps.next();
    if (!done) {
      history.push(value);
      yMax = Math.max(400, Math.ceil(Math.max(...history.map((h) => Math.max(h.score, h.childScore))) / 100) * 100);
      drawChart(); drawHero(false); drawGenes(value.agent);
      if (history.length < GENERATIONS) { timer = setTimeout(tick, still ? 0 : 110); return; }
    }
    drawHero(true); drawRows();
    const e = exam(history[0].agent, history.at(-1).agent, seed);
    $("exam").innerHTML = `1. nesil <b>${fmt(e.first)}</b> → ${GENERATIONS}. nesil <b>${fmt(e.last)}</b> puan`;
    $("again").disabled = false;
    document.body.dataset.done = String(seed);
  };
  tick();
}

const chart = $("chart");
chart.addEventListener("pointermove", (e) => showTip(e.clientX));
chart.addEventListener("pointerdown", (e) => showTip(e.clientX));
chart.addEventListener("pointerleave", hideTip);
$("again").addEventListener("click", () => run(Math.floor(Math.random() * 1e9)));

// İlk deney her açılışta aynıdır (tohum 6); "Yeni deney" rastgele bir tohumla başlar.
const fromUrl = Number(new URLSearchParams(location.search).get("tohum"));
run(Number.isInteger(fromUrl) && fromUrl > 0 ? fromUrl : 6);
