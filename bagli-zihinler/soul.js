// Ruhun canlı görüntüsü: düz canvas 2D, dış kütüphane yok.
// Beden ışık noktalarından, yüz üst üste binip değişen çizgilerden oluşur.
// Gözler hiç değişmez. Sol avuçta (izleyene göre sağda) kapanmayan bir boşluk vardır.

const HEAD = { x: 500, y: 400 };
const EYE = { dx: 66, y: 392 };
const NECK = { top: 580, bottom: 705, hw: 58 };
const TORSO = { top: 690, height: 610, hw: 335 };
const HAND = { x: 735, y: 1012 };
const PALM = { rx: 62, ry: 72 };
const WOUND_R = 30;
const VIEW_FULL = { x0: 120, x1: 880, y0: 150, y1: 1300 };
const VIEW_HEAD = { x: 500, y: 405, size: 480 };

const COOL = [140, 190, 255];
const MID = [236, 232, 222];
const WARM = [255, 200, 130];
const BUCKETS = 10;

const TAU = Math.PI * 2;
const clamp = (n, lo, hi) => Math.min(hi, Math.max(lo, n));
const lerp = (a, b, t) => a + (b - a) * t;
const smooth = (lo, hi, x) => { const t = clamp((x - lo) / (hi - lo), 0, 1); return t * t * (3 - 2 * t); };

function mulberry32(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function toneColor(t) {
  t = clamp(t, 0, 1);
  const [a, b, k] = t < 0.5 ? [COOL, MID, t * 2] : [MID, WARM, (t - 0.5) * 2];
  return [lerp(a[0], b[0], k) | 0, lerp(a[1], b[1], k) | 0, lerp(a[2], b[2], k) | 0];
}

// --- Şekil ---

function headPoint(theta, r, shape) {
  const s = Math.sin(theta), c = Math.cos(theta);
  const narrow = s > 0 ? 1 - shape.jaw * Math.pow(s, 1.7) : 1;
  return [HEAD.x + c * shape.w * narrow * r, HEAD.y + s * shape.h * (s < 0 ? 0.95 : 1) * r];
}

function torsoHalfWidth(v) {
  // Omuz: boyundan dışa doğru eğimle iner, ucunda yuvarlanır.
  if (v < 0.26) return lerp(NECK.hw, TORSO.hw, Math.pow(1 - Math.pow(1 - v / 0.26, 2.3), 1 / 2.3));
  return TORSO.hw - 30 * ((v - 0.26) / 0.74);
}

// Parmaklar ve ön kol: avuç merkezine göre kapsüller. Baş parmak gövdeye (izleyenin soluna) bakar.
const deg = (d) => (d * Math.PI) / 180;
const finger = (bx, by, angle, len, width) => ({ bx, by, dx: Math.sin(deg(angle)), dy: -Math.cos(deg(angle)), len, width });
const FINGERS = [
  finger(-40, -54, -14, 112, 22),
  finger(-13, -68, -4, 134, 23),
  finger(15, -66, 6, 124, 21),
  finger(40, -52, 17, 94, 18),
  finger(-52, 6, -62, 86, 24),
];
const FOREARM = { bx: 2, by: 58, dx: 0.1, dy: 0.995, len: 250, width: 92 };

function capsuleDistance(px, py, c) {
  const t = clamp((px - c.bx) * c.dx + (py - c.by) * c.dy, 0, c.len);
  return Math.hypot(px - (c.bx + c.dx * t), py - (c.by + c.dy * t)) - c.width / 2;
}

// Bir noktanın ele uzaklığı (elin içindeyse eksi).
function handDistance(x, y) {
  const px = x - HAND.x, py = y - HAND.y;
  let d = (Math.hypot(px / PALM.rx, py / PALM.ry) - 1) * PALM.rx;
  for (const f of FINGERS) d = Math.min(d, capsuleDistance(px, py, f));
  return Math.min(d, capsuleDistance(px, py, FOREARM));
}

// --- Parçacıklar ---
const K_HEAD = 0, K_NECK = 1, K_TORSO = 2, K_PALM = 3, K_LIMB = 4;

function buildParticles(rand) {
  const list = [];
  const add = (kind, a, b, extra = {}) => {
    const edge = extra.edge ?? 0;
    list.push({
      kind, a, b,
      limb: extra.limb ?? null,
      ph1: rand() * TAU, ph2: rand() * TAU,
      sp: 0.35 + rand() * 0.9,
      amp: 2.5 + rand() * 5 + edge * 9,
      size: 1.3 + rand() * 1.9,
      alpha: (0.3 + rand() * 0.55) * (extra.alpha ?? 1),
      bucket: clamp(Math.floor(rand() * BUCKETS), 0, BUCKETS - 1),
      ox: 0, oy: 0, vx: 0, vy: 0, glow: 0,
    });
  };

  for (let i = 0; i < 950; i++) {
    const r = Math.pow(rand(), 0.32);
    add(K_HEAD, rand() * TAU, r * (1 + (rand() < 0.08 ? rand() * 0.1 : 0)), { edge: r > 0.93 ? 1 : 0 });
  }
  for (let i = 0; i < 110; i++) add(K_NECK, rand() * 2 - 1, rand(), { alpha: 0.8 });
  for (let i = 0; i < 2100; i++) {
    const v = Math.pow(rand(), 1.25);
    const u = (rand() < 0.5 ? -1 : 1) * Math.pow(rand(), 0.45);
    const x = HEAD.x + u * torsoHalfWidth(v), y = TORSO.top + v * TORSO.height;
    const behindHand = smooth(6, 34, handDistance(x, y));
    const fade = 1 - smooth(0.5, 1, v);
    add(K_TORSO, u, v, { alpha: fade * lerp(0.1, 1, behindHand), edge: Math.abs(u) > 0.9 ? 1 : 0 });
  }
  for (let i = 0; i < 300; i++) {
    const r = Math.pow(rand(), 0.42);
    add(K_PALM, rand() * TAU, r, { alpha: 1.25, edge: r > 0.92 ? 0.5 : 0 });
  }
  FINGERS.forEach((f, limb) => {
    for (let i = 0; i < 80; i++) add(K_LIMB, rand(), (rand() < 0.5 ? -1 : 1) * Math.pow(rand(), 0.5), { limb, alpha: 1.2 });
  });
  for (let i = 0; i < 220; i++) {
    const t = rand();
    add(K_LIMB, t, (rand() < 0.5 ? -1 : 1) * Math.pow(rand(), 0.5), { limb: -1, alpha: 1.1 * (1 - smooth(0.45, 1, t)) });
  }
  list.sort((p, q) => p.bucket - q.bucket);
  return list;
}

// --- Yüzler ---

function randomFace() {
  const r = Math.random;
  const age = r();
  const child = age < 0.2;
  return {
    age,
    w: 150 + r() * 30,
    h: (child ? 192 : 204) + r() * 26,
    jaw: child ? 0.1 + r() * 0.1 : 0.16 + r() * 0.26,
    browGap: 22 + r() * 18,
    browLen: 24 + r() * 12,
    browTilt: -0.9 + r() * 1.6,
    browArc: r() * 14,
    noseLen: 58 + r() * 36,
    noseW: 9 + r() * 12,
    noseSide: r() < 0.5 ? -1 : 1,
    mouthY: 98 + r() * 26,
    mouthW: 30 + r() * 26,
    smile: -0.5 + r() * 1.3,
    lip: r(),
  };
}

// Herkesin yüzü tek yüze dönünce kalan sakin, kimseye ait olmayan yüz.
const ONE_FACE = {
  age: 0.35, w: 164, h: 216, jaw: 0.27, browGap: 30, browLen: 31, browTilt: 0, browArc: 7,
  noseLen: 76, noseW: 14, noseSide: 1, mouthY: 110, mouthW: 42, smile: 0.12, lip: 0.5,
};
const SHAPE_KEYS = ["w", "h", "jaw"];

const GLYPHS = ["candle", "rain", "house", "bird", "wave", "moon", "window", "star"];

export function createSoul(canvas, { onTouch } = {}) {
  const ctx = canvas.getContext("2d");
  const reducedMotion = typeof matchMedia === "function" && matchMedia("(prefers-reduced-motion: reduce)").matches;
  const rand = mulberry32(20910314);
  const particles = buildParticles(rand);

  const target = { warmth: 0, woundR: WOUND_R, door: 0, unify: 0, cracks: 0 };
  const cur = { ...target };
  let mode = "full";
  let interactive = true;
  let width = 0, height = 0, dpr = 1, scale = 1, tx = 0, ty = 0;
  let raf = 0, last = 0, time = 0, running = false;

  const faces = [0, 1, 2].map((i) => ({ f: randomFace(), dur: 7 + i * 1.7, phase: i / 3 }));
  const shape = { w: 165, h: 215, jaw: 0.28 };

  const pulses = [];
  while (pulses.length < 96) {
    const u = (rand() * 2 - 1) * 0.82, v = 0.07 + rand() * 0.58;
    const x = HEAD.x + u * torsoHalfWidth(v), y = TORSO.top + v * TORSO.height;
    if (handDistance(x, y) < 40) continue;
    pulses.push({ x, y, period: 0.72 + rand() * 0.6, phase: rand(), life: 1, dying: false });
  }
  let nextDeath = 9 + rand() * 5;
  let stumble = 0, excite = 0, hush = 0;

  const glyphs = GLYPHS.map((type, i) => ({ type, t: -i * 1.3, dur: 9 + rand() * 6, x: 0, y: 0, vx: 0, vy: 0, size: 1 }));
  const placeGlyph = (g) => {
    for (let tries = 0; tries < 20; tries++) {
      g.x = 250 + rand() * 440; g.y = 770 + rand() * 330;
      if (handDistance(g.x, g.y) > 50) break;
    }
    g.vx = (rand() - 0.5) * 14; g.vy = -4 - rand() * 8; g.size = 0.8 + rand() * 0.5;
  };
  glyphs.forEach(placeGlyph);

  const crackRand = mulberry32(77);
  const cracks = [[430, 215, 1.9], [612, 300, 1.2], [300, 800, 0.9], [560, 745, 1.7], [420, 1000, 2.2], [640, 560, 2.6]]
    .map(([x, y, dir]) => {
      const pts = [[x, y]];
      for (let i = 0; i < 7; i++) {
        dir += (crackRand() - 0.5) * 1.5;
        const len = 26 + crackRand() * 22;
        x += Math.cos(dir) * len; y += Math.sin(dir) * len;
        pts.push([x, y]);
      }
      return pts;
    });

  const sparks = Array.from({ length: 12 }, () => ({ angle: rand() * TAU, s: rand() * 2 - 1, speed: (0.18 + rand() * 0.25) * (rand() < 0.5 ? -1 : 1) }));
  const ripples = [];
  const pointer = { x: 0, y: 0, active: false };
  const look = { x: 0, y: 0 };
  let blink = 0, nextBlink = 3;

  // --- Boyut ve bakış ---
  function resize() {
    const w = canvas.clientWidth, h = canvas.clientHeight;
    if (!w || !h) return;
    dpr = Math.min(globalThis.devicePixelRatio || 1, 2);
    width = Math.round(w * dpr); height = Math.round(h * dpr);
    if (canvas.width !== width || canvas.height !== height) { canvas.width = width; canvas.height = height; }
    if (mode === "head") {
      scale = Math.min(width, height) / VIEW_HEAD.size;
      tx = width / 2 - VIEW_HEAD.x * scale; ty = height / 2 - VIEW_HEAD.y * scale;
    } else {
      const vw = VIEW_FULL.x1 - VIEW_FULL.x0, vh = VIEW_FULL.y1 - VIEW_FULL.y0;
      scale = Math.min(width / vw, height / vh);
      tx = width / 2 - ((VIEW_FULL.x0 + VIEW_FULL.x1) / 2) * scale;
      // Fazla yükseklik varsa beden ortanın biraz üstünde durur; yoksa alt kenara yaslanır.
      ty = Math.max(0, height - vh * scale) * 0.4 - VIEW_FULL.y0 * scale;
    }
    if (!running) draw(0);
  }

  const toVirtual = (clientX, clientY) => {
    const rect = canvas.getBoundingClientRect();
    return [((clientX - rect.left) * dpr - tx) / scale, ((clientY - rect.top) * dpr - ty) / scale];
  };

  const woundCenter = () => [HAND.x + Math.sin(time * 0.5) * 5, HAND.y + Math.cos(time * 0.4) * 6];

  function regionAt(x, y) {
    const [wx, wy] = woundCenter();
    if (Math.hypot(x - wx, y - wy) < Math.max(cur.woundR, 14) + 30) return cur.unify > 0.5 ? "palm" : "wound";
    if (handDistance(x, y) < 12) return "palm";
    if (Math.hypot((x - HEAD.x) / shape.w, (y - HEAD.y) / shape.h) < 1.05) return "face";
    const v = (y - TORSO.top) / TORSO.height;
    if (v > 0 && v < 0.75 && Math.abs(x - HEAD.x) < torsoHalfWidth(v)) return "chest";
    return null;
  }

  // --- Dokunma ---
  function onDown(e) {
    if (!interactive) return;
    const [x, y] = toVirtual(e.clientX, e.clientY);
    pointer.x = x; pointer.y = y; pointer.active = true;
    const region = regionAt(x, y);
    if (region !== "wound") ripples.push({ x, y, t0: time });
    if (region === "chest") excite = 1;
    onTouch?.(region);
  }
  function onMove(e) {
    if (!interactive) return;
    const [x, y] = toVirtual(e.clientX, e.clientY);
    pointer.x = x; pointer.y = y; pointer.active = true;
  }
  function onLeave() { pointer.active = false; }
  canvas.addEventListener("pointerdown", onDown);
  canvas.addEventListener("pointermove", onMove);
  canvas.addEventListener("pointerup", (e) => { if (e.pointerType !== "mouse") onLeave(); });
  canvas.addEventListener("pointerleave", onLeave);
  canvas.addEventListener("pointercancel", onLeave);

  // --- Çizim yardımcıları ---
  const lineWidth = (w) => Math.max(w, 1.1 / scale * dpr);

  function strokeGlow(alpha, build) {
    if (alpha <= 0.004) return;
    ctx.beginPath(); build();
    ctx.strokeStyle = `rgba(255,246,230,${alpha * 0.2})`; ctx.lineWidth = lineWidth(6.5); ctx.stroke();
    ctx.strokeStyle = `rgba(255,248,236,${alpha})`; ctx.lineWidth = lineWidth(1.7); ctx.stroke();
  }

  function drawFace(f, alpha) {
    const cx = HEAD.x, cy = HEAD.y;
    strokeGlow(alpha * 0.55, () => {
      for (let i = 0; i <= 48; i++) {
        const [x, y] = headPoint((i / 48) * TAU, 1, f);
        if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
      }
    });
    strokeGlow(alpha, () => {
      for (const side of [-1, 1]) {
        const bx = cx + side * EYE.dx, by = EYE.y - f.browGap;
        ctx.moveTo(bx - side * f.browLen, by + f.browTilt * 9);
        ctx.quadraticCurveTo(bx, by - f.browArc, bx + side * f.browLen, by - f.browTilt * 5 + 4);
      }
      const ny = EYE.y + f.noseLen, ns = f.noseSide;
      ctx.moveTo(cx + ns * 5, EYE.y + 12);
      ctx.quadraticCurveTo(cx + ns * (f.noseW + 4), ny - 14, cx + ns * f.noseW, ny);
      ctx.quadraticCurveTo(cx, ny + 9, cx - ns * f.noseW * 0.8, ny + 1);
      const my = cy + f.mouthY, mw = f.mouthW;
      ctx.moveTo(cx - mw, my - f.smile * 9);
      ctx.quadraticCurveTo(cx, my + f.smile * 15, cx + mw, my - f.smile * 9);
      if (f.lip > 0.45) {
        ctx.moveTo(cx - mw * 0.45, my + 13);
        ctx.quadraticCurveTo(cx, my + 19 + f.smile * 5, cx + mw * 0.45, my + 13);
      }
    });
    const old = smooth(0.55, 0.95, f.age);
    strokeGlow(alpha * old * 0.5, () => {
      for (let i = 0; i < 2; i++) {
        const y = EYE.y - f.browGap - 34 - i * 19, half = 58 - i * 10;
        ctx.moveTo(cx - half, y); ctx.quadraticCurveTo(cx, y - 5 + i * 2, cx + half, y);
      }
      for (const side of [-1, 1]) {
        ctx.moveTo(cx + side * (f.noseW + 12), EYE.y + f.noseLen - 8);
        ctx.quadraticCurveTo(cx + side * (f.mouthW + 20), cy + f.mouthY - 22, cx + side * (f.mouthW + 12), cy + f.mouthY + 12);
        ctx.moveTo(cx + side * (EYE.dx - 22), EYE.y + 21);
        ctx.quadraticCurveTo(cx + side * EYE.dx, EYE.y + 28, cx + side * (EYE.dx + 22), EYE.y + 20);
      }
    });
  }

  // Omuzların ve elin ince ışık çizgileri: noktalar dağınık kalsa da biçim okunur.
  function drawBodyLines(dim, hx, hy, breath) {
    const fade = ctx.createLinearGradient(0, NECK.top, 0, 1170);
    fade.addColorStop(0, `rgba(255,248,236,${0.42 * dim})`);
    fade.addColorStop(1, "rgba(255,248,236,0)");
    ctx.strokeStyle = fade; ctx.lineWidth = lineWidth(1.6);
    for (const side of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(HEAD.x + side * NECK.hw * 0.92, NECK.top + 28);
      let pen = true;
      for (let v = 0; v <= 0.82; v += 0.01) {
        const x = HEAD.x + side * torsoHalfWidth(v), y = TORSO.top + v * TORSO.height + breath * (1 - v);
        if (handDistance(x - hx, y - hy) < 16) { pen = false; continue; }
        if (pen) ctx.lineTo(x, y); else { ctx.moveTo(x, y); pen = true; }
      }
      ctx.stroke();
    }

    const ox = HAND.x + hx, oy = HAND.y + hy;
    const [r, g, b] = toneColor(0.5 + 0.45 * cur.warmth);
    ctx.fillStyle = `rgba(${r},${g},${b},${0.07 * dim})`;
    ctx.beginPath(); ctx.ellipse(ox, oy, PALM.rx, PALM.ry, 0, 0, TAU); ctx.fill();
    ctx.strokeStyle = `rgba(255,248,236,${0.4 * dim})`; ctx.lineWidth = lineWidth(1.5);
    ctx.beginPath();
    for (const f of FINGERS) {
      const h = f.width / 2, px = -f.dy, py = f.dx;
      const bx = ox + f.bx, by = oy + f.by, tipX = bx + f.dx * f.len, tipY = by + f.dy * f.len;
      const a0 = Math.atan2(py, px);
      ctx.moveTo(bx + px * h, by + py * h);
      ctx.lineTo(tipX + px * h * 0.8, tipY + py * h * 0.8);
      ctx.arc(tipX, tipY, h * 0.8, a0, a0 - Math.PI, true);
      ctx.lineTo(bx - px * h, by - py * h);
    }
    // Avucun alt yayı ve bilek
    ctx.moveTo(ox + PALM.rx * Math.cos(-0.15), oy + PALM.ry * Math.sin(-0.15));
    ctx.ellipse(ox, oy, PALM.rx, PALM.ry, 0, -0.15, Math.PI * 0.86);
    ctx.stroke();
    const wrist = ctx.createLinearGradient(0, oy + 50, 0, oy + 250);
    wrist.addColorStop(0, `rgba(255,248,236,${0.34 * dim})`);
    wrist.addColorStop(1, "rgba(255,248,236,0)");
    ctx.strokeStyle = wrist;
    ctx.beginPath();
    for (const side of [-1, 1]) {
      const h = (FOREARM.width / 2) * side;
      ctx.moveTo(ox + FOREARM.bx - FOREARM.dy * h * 0.86, oy + FOREARM.by + 4 + FOREARM.dx * h);
      ctx.lineTo(ox + FOREARM.bx + FOREARM.dx * 230 - FOREARM.dy * h, oy + FOREARM.by + FOREARM.dy * 230 + FOREARM.dx * h);
    }
    ctx.stroke();
  }

  function drawEyes(dim) {
    const open = 1 - blink;
    for (const side of [-1, 1]) {
      const x = HEAD.x + side * EYE.dx, y = EYE.y;
      strokeGlow(0.95 * dim, () => {
        ctx.moveTo(x - 25, y + 2);
        ctx.quadraticCurveTo(x, y - 15 * open, x + 25, y + 2);
        ctx.quadraticCurveTo(x, y + 11 * open, x - 25, y + 2);
      });
      if (open < 0.3) continue;
      const ix = x + look.x, iy = y + look.y;
      const g = ctx.createRadialGradient(ix, iy, 0, ix, iy, 24);
      g.addColorStop(0, `rgba(255,252,244,${0.95 * dim * open})`);
      g.addColorStop(0.22, `rgba(255,238,205,${0.5 * dim * open})`);
      g.addColorStop(1, "rgba(255,238,205,0)");
      ctx.fillStyle = g;
      ctx.beginPath(); ctx.arc(ix, iy, 24, 0, TAU); ctx.fill();
    }
  }

  function drawGlyph(g, alpha) {
    ctx.save();
    ctx.translate(g.x, g.y); ctx.scale(g.size, g.size);
    strokeGlow(alpha, () => {
      switch (g.type) {
        case "candle":
          ctx.moveTo(0, 12); ctx.lineTo(0, -4);
          ctx.moveTo(0, -8); ctx.quadraticCurveTo(5, -13, 0, -19); ctx.quadraticCurveTo(-5, -13, 0, -8);
          ctx.moveTo(-10, 12); ctx.lineTo(10, 12);
          break;
        case "rain":
          for (let i = -1; i <= 1; i++) { ctx.moveTo(i * 9 + 3, -10 + Math.abs(i) * 4); ctx.lineTo(i * 9 - 3, 6 + Math.abs(i) * 4); }
          break;
        case "house":
          ctx.moveTo(-11, 12); ctx.lineTo(-11, -2); ctx.lineTo(0, -13); ctx.lineTo(11, -2); ctx.lineTo(11, 12); ctx.closePath();
          break;
        case "bird":
          ctx.moveTo(-14, -2); ctx.quadraticCurveTo(-6, -11, 0, 0); ctx.quadraticCurveTo(6, -11, 14, -2);
          break;
        case "wave":
          ctx.moveTo(-16, 0); ctx.bezierCurveTo(-9, -12, -5, 12, 0, 0); ctx.bezierCurveTo(5, -12, 9, 12, 16, 0);
          break;
        case "moon":
          ctx.arc(0, 0, 11, 0.6, TAU - 1.2); ctx.quadraticCurveTo(-3, 1, 9, 6.2);
          break;
        case "window":
          ctx.rect(-10, -11, 20, 22); ctx.moveTo(0, -11); ctx.lineTo(0, 11); ctx.moveTo(-10, 0); ctx.lineTo(10, 0);
          break;
        default:
          for (let i = 0; i < 4; i++) {
            const a = (i / 4) * Math.PI;
            ctx.moveTo(Math.cos(a) * 11, Math.sin(a) * 11); ctx.lineTo(-Math.cos(a) * 11, -Math.sin(a) * 11);
          }
      }
    });
    ctx.restore();
  }

  // --- Bir kare ---
  function draw(dt) {
    if (!width) return;
    const calm = reducedMotion ? 0.35 : 1;
    time += dt * calm;
    const ease = 1 - Math.exp(-dt * 1.3);
    for (const k of Object.keys(cur)) cur[k] += (target[k] - cur[k]) * (dt ? ease : 1);

    // Yüzler: üçü birden görünür, biri solarken yenisi doğar.
    const sum = { w: 0, h: 0, jaw: 0 };
    let weight = 0;
    for (const layer of faces) {
      layer.phase += dt * calm / layer.dur;
      if (layer.phase >= 1) { layer.phase -= 1; layer.f = randomFace(); }
      layer.alpha = Math.pow(Math.sin(layer.phase * Math.PI), 1.3) * (1 - cur.unify);
      weight += layer.alpha;
      for (const k of SHAPE_KEYS) sum[k] += layer.f[k] * layer.alpha;
    }
    weight += cur.unify * 1.5 + 0.001;
    for (const k of SHAPE_KEYS) shape[k] = (sum[k] + ONE_FACE[k] * (cur.unify * 1.5 + 0.001)) / weight;

    // Boşluğa dokununca her şey susar.
    const [wx, wy] = woundCenter();
    const onWound = pointer.active && cur.unify < 0.5 && Math.hypot(pointer.x - wx, pointer.y - wy) < Math.max(cur.woundR, 14) + 30;
    hush += ((onWound ? 1 : 0) - hush) * (1 - Math.exp(-dt * 4));
    excite *= Math.exp(-dt * 0.9);
    stumble *= Math.exp(-dt * 3.2);

    nextBlink -= dt;
    if (nextBlink < 0) { blink = 1; nextBlink = 3.5 + Math.random() * 5; }
    blink = Math.max(0, blink - dt * 7);
    const lookX = pointer.active ? clamp((pointer.x - HEAD.x) / 70, -5, 5) : 0;
    const lookY = pointer.active ? clamp((pointer.y - EYE.y) / 110, -3, 4) : 0;
    look.x += (lookX - look.x) * 0.12; look.y += (lookY - look.y) * 0.12;

    const sway = reducedMotion ? 0 : Math.sin(time * 31) * 5 * stumble;
    const breath = Math.sin(time * 0.9) * 4;
    const dim = (0.86 + 0.2 * cur.warmth) * (1 - 0.62 * hush) * (1 - 0.18 * stumble);
    const base = 0.5 + 0.45 * cur.warmth;
    const jitter = 0.34 * (1 - 0.8 * cur.unify);
    const drift = (1 - 0.8 * hush) * (1 - 0.55 * cur.unify);
    const colors = Array.from({ length: BUCKETS }, (_, b) => toneColor(base + ((b / (BUCKETS - 1)) * 2 - 1) * jitter));

    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, width, height);
    ctx.setTransform(scale, 0, 0, scale, tx + sway * scale, ty);
    ctx.lineCap = "round"; ctx.lineJoin = "round";
    ctx.globalCompositeOperation = "lighter";

    // Hale
    const [ar, ag, ab] = toneColor(base);
    for (const [x, y, r, a] of [[HEAD.x, HEAD.y, 380, 0.2], [HEAD.x, 900, 520, 0.13]]) {
      const g = ctx.createRadialGradient(x, y, 0, x, y, r);
      g.addColorStop(0, `rgba(${ar},${ag},${ab},${a * dim})`);
      g.addColorStop(1, `rgba(${ar},${ag},${ab},0)`);
      ctx.fillStyle = g;
      ctx.fillRect(x - r, y - r, r * 2, r * 2);
    }

    // Parçacıklar
    const compact = mode === "head";
    const step = compact ? 2 : 1;
    const hx = wx - HAND.x, hy = wy - HAND.y;
    const k60 = Math.min(dt * 60, 3);
    const woundR = cur.woundR;
    let bucket = -1;
    for (let i = 0; i < particles.length; i += step) {
      const p = particles[i];
      if (compact && p.kind > K_NECK) continue;
      let x, y, a = p.alpha;
      if (p.kind === K_HEAD) {
        [x, y] = headPoint(p.a, p.b, shape);
      } else if (p.kind === K_NECK) {
        x = HEAD.x + p.a * NECK.hw * (1 + 0.25 * p.b * p.b);
        y = lerp(NECK.top, NECK.bottom, p.b);
      } else if (p.kind === K_TORSO) {
        x = HEAD.x + p.a * torsoHalfWidth(p.b);
        y = TORSO.top + p.b * TORSO.height + breath * (1 - p.b);
      } else if (p.kind === K_PALM) {
        let px = Math.cos(p.a) * PALM.rx * p.b, py = Math.sin(p.a) * PALM.ry * p.b;
        const d = Math.hypot(px, py);
        if (woundR > 1 && d < woundR * 1.3) {
          // Boşluğun içine ışık düşmez; noktalar kenarında birikir.
          const push = (woundR * (1.08 + 0.22 * (d / (woundR * 1.3)))) / (d || 1);
          px *= push; py *= push;
          a *= 1.25;
        }
        x = HAND.x + hx + px; y = HAND.y + hy + py;
      } else {
        const c = p.limb < 0 ? FOREARM : FINGERS[p.limb];
        const half = (c.width / 2) * (1 - 0.22 * p.a) * p.b;
        x = HAND.x + hx + c.bx + c.dx * c.len * p.a - c.dy * half;
        y = HAND.y + hy + c.by + c.dy * c.len * p.a + c.dx * half;
      }
      x += Math.sin(time * p.sp + p.ph1) * p.amp * drift;
      y += Math.cos(time * p.sp * 0.8 + p.ph2) * p.amp * drift;

      if (pointer.active && !onWound) {
        const dx = x + p.ox - pointer.x, dy = y + p.oy - pointer.y;
        const d = Math.hypot(dx, dy);
        if (d < 95 && d > 0.01) {
          const f = (1 - d / 95) ** 2;
          p.vx += (dx / d) * f * 2.4 * k60; p.vy += (dy / d) * f * 2.4 * k60;
          p.glow = Math.min(1.5, p.glow + f * 0.25);
        }
      }
      for (const rp of ripples) {
        const dx = x - rp.x, dy = y - rp.y;
        const d = Math.hypot(dx, dy);
        const age = (time - rp.t0) / 1.4;
        const off = Math.abs(d - age * 720);
        if (off < 50 && d > 0.01) {
          const f = (1 - off / 50) * (1 - age);
          if (!reducedMotion) { p.vx += (dx / d) * f * 1.7 * k60; p.vy += (dy / d) * f * 1.7 * k60; }
          p.glow = Math.min(1.5, p.glow + f * 0.5);
        }
      }
      p.vx += -p.ox * 0.05 * k60; p.vy += -p.oy * 0.05 * k60;
      const damp = Math.pow(0.88, k60);
      p.vx *= damp; p.vy *= damp;
      p.ox += p.vx * k60; p.oy += p.vy * k60;
      p.glow *= Math.pow(0.93, k60);

      if (p.bucket !== bucket) {
        bucket = p.bucket;
        const [r, g, b] = colors[bucket];
        ctx.fillStyle = `rgb(${r},${g},${b})`;
      }
      const s = p.size * (1 + p.glow * 0.7) * (compact ? 2.4 : 1);
      ctx.globalAlpha = clamp(a * dim * (1 + p.glow * 1.6), 0, 1);
      ctx.fillRect(x + p.ox - s / 2, y + p.oy - s / 2, s, s);
    }
    ctx.globalAlpha = 1;

    if (!compact) {
      drawBodyLines(dim, hx, hy, breath);
      // Tenin üzerinde kayan küçük anılar
      for (const g of glyphs) {
        g.t += dt * calm;
        if (g.t > g.dur) { g.t = 0; placeGlyph(g); }
        if (g.t < 0) continue;
        g.x += g.vx * dt * calm; g.y += g.vy * dt * calm;
        drawGlyph(g, Math.sin((g.t / g.dur) * Math.PI) * 0.5 * dim * (1 - 0.5 * cur.unify));
      }

      // Binlerce küçük nabız. Biri durunca ruh bir an sendeler.
      nextDeath -= dt * calm;
      if (nextDeath < 0 && cur.unify < 0.5) {
        nextDeath = 9 + Math.random() * 6;
        const alive = pulses.filter((q) => !q.dying);
        alive[Math.floor(Math.random() * alive.length)].dying = true;
        stumble = 1;
      }
      const [pr, pg, pb] = toneColor(base + 0.25);
      for (const q of pulses) {
        if (q.dying) {
          q.life -= dt * 0.9;
          if (q.life <= -0.8) { q.dying = false; q.phase = Math.random(); }
        } else if (q.life < 1) q.life = Math.min(1, q.life + dt * 0.5);
        const period = lerp(q.period, 1.05, cur.unify) / (1 + 1.3 * excite);
        q.phase = (q.phase + dt * calm / period) % 1;
        // Tam birlikte bütün nabızlar aynı anda atar.
        const ph = lerp(q.phase, (time / 1.05) % 1, smooth(0.6, 1, cur.unify));
        const beat = Math.pow(Math.max(0, Math.sin(ph * TAU)), 10) + 0.5 * Math.pow(Math.max(0, Math.sin((ph - 0.17) * TAU)), 12);
        const a = (0.2 + 0.8 * beat) * Math.max(0, q.life) * dim * (1 - hush);
        if (a < 0.01) continue;
        const r = 1.5 + beat * (2.2 + 0.9 * cur.unify);
        const py = q.y + breath * 0.5;
        ctx.fillStyle = `rgba(${pr},${pg},${pb},${a * 0.1})`;
        ctx.beginPath(); ctx.arc(q.x, py, r * 4.5, 0, TAU); ctx.fill();
        ctx.fillStyle = `rgba(${pr},${pg},${pb},${a * 0.22})`;
        ctx.beginPath(); ctx.arc(q.x, py, r * 2.2, 0, TAU); ctx.fill();
        ctx.fillStyle = `rgba(255,250,240,${a})`;
        ctx.beginPath(); ctx.arc(q.x, py, r, 0, TAU); ctx.fill();
      }
    }

    // Yüzler ve hiç değişmeyen gözler
    for (const layer of faces) drawFace(layer.f, layer.alpha * 0.5 * dim);
    drawFace(ONE_FACE, cur.unify * 0.8 * dim);
    drawEyes(dim);

    for (let i = ripples.length - 1; i >= 0; i--) {
      const age = (time - ripples[i].t0) / 1.4;
      if (age >= 1) { ripples.splice(i, 1); continue; }
      ctx.strokeStyle = `rgba(255,246,230,${0.28 * (1 - age)})`;
      ctx.lineWidth = lineWidth(2);
      ctx.beginPath(); ctx.arc(ripples[i].x, ripples[i].y, age * 720, 0, TAU); ctx.stroke();
    }

    if (compact) return;

    // Çatlaklar: ruh soğudukça belirir.
    const crackAmount = cur.cracks * (1 - cur.unify) * cracks.length;
    for (let i = 0; i < cracks.length; i++) {
      const a = clamp(crackAmount - i, 0, 1);
      if (a < 0.02) continue;
      const path = () => { ctx.beginPath(); cracks[i].forEach(([x, y], n) => (n ? ctx.lineTo(x, y) : ctx.moveTo(x, y))); };
      ctx.globalCompositeOperation = "destination-out";
      ctx.strokeStyle = `rgba(0,0,0,${a})`; ctx.lineWidth = lineWidth(7); path(); ctx.stroke();
      ctx.globalCompositeOperation = "lighter";
      ctx.strokeStyle = `rgba(200,225,255,${a * 0.35})`; ctx.lineWidth = lineWidth(1); path(); ctx.stroke();
    }

    // Sol avuçtaki boşluk
    if (woundR > 1) {
      ctx.globalCompositeOperation = "destination-out";
      const hole = ctx.createRadialGradient(wx, wy, woundR * 0.55, wx, wy, woundR * 1.12);
      hole.addColorStop(0, "rgba(0,0,0,1)");
      hole.addColorStop(1, "rgba(0,0,0,0)");
      ctx.fillStyle = hole;
      ctx.beginPath(); ctx.arc(wx, wy, woundR * 1.12, 0, TAU); ctx.fill();
      ctx.globalCompositeOperation = "lighter";

      const door = cur.door;
      ctx.strokeStyle = `rgba(255,236,200,${lerp(0.16, 0.85, door) * dim})`;
      ctx.lineWidth = lineWidth(lerp(1.2, 2.4, door));
      ctx.beginPath(); ctx.arc(wx, wy, woundR * 1.02, 0, TAU); ctx.stroke();
      if (door > 0.02) {
        // Kapı: içinden ışık girer, isteyen girer, isteyen çıkar.
        const glow = ctx.createRadialGradient(wx, wy, woundR * 0.8, wx, wy, woundR * 2.4);
        glow.addColorStop(0, `rgba(255,214,150,${0.4 * door * dim})`);
        glow.addColorStop(1, "rgba(255,214,150,0)");
        ctx.fillStyle = glow;
        ctx.beginPath(); ctx.arc(wx, wy, woundR * 2.4, 0, TAU); ctx.fill();
        const inner = ctx.createRadialGradient(wx, wy, 0, wx, wy, woundR);
        inner.addColorStop(0, `rgba(255,232,190,${0.2 * door})`);
        inner.addColorStop(1, "rgba(255,232,190,0)");
        ctx.fillStyle = inner;
        ctx.beginPath(); ctx.arc(wx, wy, woundR, 0, TAU); ctx.fill();
        for (const sp of sparks) {
          sp.s += sp.speed * dt * calm;
          if (sp.s > 1) { sp.s = -1; sp.angle = Math.random() * TAU; }
          if (sp.s < -1) { sp.s = 1; sp.angle = Math.random() * TAU; }
          const reach = woundR * 3.4 * sp.s;
          ctx.fillStyle = `rgba(255,244,220,${(1 - Math.abs(sp.s)) * 0.9 * door})`;
          ctx.beginPath(); ctx.arc(wx + Math.cos(sp.angle) * reach, wy + Math.sin(sp.angle) * reach, 2.6, 0, TAU); ctx.fill();
        }
      }
    }
    if (cur.unify > 0.02 && woundR < 12) {
      // Kapanan yaradan kalan ince, gümüş çizgi
      ctx.strokeStyle = `rgba(225,235,255,${0.3 * cur.unify * (1 - woundR / 12)})`;
      ctx.lineWidth = lineWidth(1.4);
      ctx.beginPath(); ctx.moveTo(wx - 15, wy - 7); ctx.quadraticCurveTo(wx, wy + 3, wx + 15, wy + 8); ctx.stroke();
    }
  }

  // --- Döngü ---
  function frame(now) {
    raf = requestAnimationFrame(frame);
    const minGap = mode === "head" ? 1000 / 24 : 0;
    if (now - last < minGap) return;
    const dt = Math.min((now - last) / 1000, 0.05);
    last = now;
    draw(dt);
  }
  function start() {
    if (running || document.hidden) return;
    running = true; last = performance.now();
    raf = requestAnimationFrame(frame);
  }
  function stop() { running = false; cancelAnimationFrame(raf); }
  const onVisibility = () => (document.hidden ? stop() : start());
  document.addEventListener("visibilitychange", onVisibility);
  const observer = new ResizeObserver(resize);
  observer.observe(canvas);
  resize();
  start();

  return {
    // traits: state.js'teki soulTraits çıktısı
    setTraits(traits, { immediate = false } = {}) {
      const closed = traits.wound === "closed";
      target.warmth = traits.warmth;
      target.unify = closed ? 1 : 0;
      target.door = traits.wound === "door" ? 1 : 0;
      target.woundR = closed ? 0 : traits.wound === "door" ? 38 : WOUND_R * (1 - 0.3 * traits.bond);
      target.cracks = clamp(-traits.warmth * 1.5, 0, 1);
      if (immediate) Object.assign(cur, target);
    },
    // Göğüsten yayılan bir dalga: bir seçim ruhu değiştirdiğinde.
    ripple() { ripples.push({ x: HEAD.x, y: 820, t0: time }); excite = 1; },
    setMode(next) { if (next !== mode) { mode = next; resize(); } },
    setInteractive(on) { interactive = on; if (!on) pointer.active = false; },
    destroy() { stop(); observer.disconnect(); document.removeEventListener("visibilitychange", onVisibility); },
  };
}
