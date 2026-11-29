// Görsel efektler (kıvılcım, ışık halkası) ve dosyasız, tarayıcıda üretilen sesler.

const MAX_PARTICLES = 160;

export function createFx(canvas, ref = canvas) {
  const ctx = canvas.getContext("2d");
  let parts = [];
  let raf = 0;
  let last = 0;
  let w = 0, h = 0;
  const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;

  function resize() {
    const r = ref.getBoundingClientRect();
    canvas.style.width = `${r.width}px`;
    canvas.style.height = `${r.height}px`;
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    w = r.width; h = r.height;
    canvas.width = Math.round(w * dpr);
    canvas.height = Math.round(h * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  function add(p) {
    if (parts.length >= MAX_PARTICLES) parts.shift();
    parts.push(p);
  }

  function burst(x, y, color, n = 16, power = 1) {
    if (calm) n = Math.ceil(n / 3);
    for (let i = 0; i < n; i++) {
      const a = Math.random() * Math.PI * 2;
      const s = (80 + Math.random() * 220) * power;
      add({ kind: "spark", x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s - 60, life: 0, max: 0.45 + Math.random() * 0.35, color, size: 1.5 + Math.random() * 2.5 });
    }
    kick();
  }

  function ring(x, y, color) {
    add({ kind: "ring", x, y, vx: 0, vy: 0, life: 0, max: 0.5, color, size: 10 });
    kick();
  }

  function frame(now) {
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    ctx.clearRect(0, 0, w, h);
    ctx.globalCompositeOperation = "lighter";
    const keep = [];
    for (const p of parts) {
      p.life += dt;
      if (p.life >= p.max) continue;
      const k = 1 - p.life / p.max;
      if (p.kind === "spark") {
        p.vy += 520 * dt;
        p.vx *= 0.985;
        p.x += p.vx * dt; p.y += p.vy * dt;
        ctx.globalAlpha = k;
        ctx.fillStyle = p.color;
        ctx.beginPath(); ctx.arc(p.x, p.y, p.size * (0.6 + k * 0.4), 0, Math.PI * 2); ctx.fill();
      } else {
        const r = p.size + (1 - k) * 70;
        ctx.globalAlpha = k * 0.9;
        ctx.strokeStyle = p.color;
        ctx.lineWidth = 3 * k + 1;
        ctx.beginPath(); ctx.arc(p.x, p.y, r, 0, Math.PI * 2); ctx.stroke();
      }
      keep.push(p);
    }
    ctx.globalAlpha = 1;
    ctx.globalCompositeOperation = "source-over";
    parts = keep;
    raf = parts.length ? requestAnimationFrame(frame) : 0;
  }

  // Çizim döngüsü sadece ekranda efekt varken çalışır, boşta pil yemez.
  function kick() {
    if (raf) return;
    last = performance.now();
    raf = requestAnimationFrame(frame);
  }

  function clear() { parts = []; ctx.clearRect(0, 0, w, h); }

  resize();
  addEventListener("resize", resize);
  return { burst, ring, clear, resize };
}

export const SOUND_KEY = "yapyap-sound";

export function createSound(storage) {
  let ac = null;
  let on = true;
  try { on = storage?.getItem(SOUND_KEY) !== "off"; } catch {}

  // Tarayıcılar sesi ancak bir dokunuştan sonra açar; ilk dokunuşta çağrılır.
  function unlock() {
    if (!on) return;
    try {
      ac ??= new (window.AudioContext || window.webkitAudioContext)();
      if (ac.state === "suspended") ac.resume();
    } catch { ac = null; }
  }

  function tone(freq, dur, { type = "sine", vol = 0.18, to = null, delay = 0 } = {}) {
    if (!on || !ac) return;
    const t = ac.currentTime + delay;
    const o = ac.createOscillator();
    const g = ac.createGain();
    o.type = type;
    o.frequency.setValueAtTime(freq, t);
    if (to) o.frequency.exponentialRampToValueAtTime(to, t + dur);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(vol, t + 0.01);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g).connect(ac.destination);
    o.start(t);
    o.stop(t + dur + 0.02);
  }

  const SOUNDS = {
    pop: () => tone(520, 0.08, { type: "triangle", to: 260, vol: 0.12 }),
    crack: () => tone(300, 0.06, { type: "square", to: 200, vol: 0.06 }),
    do: (mult = 1) => {
      const base = 520 * Math.pow(1.122, mult - 1);
      tone(base, 0.09, { type: "triangle", vol: 0.14 });
      tone(base * 1.5, 0.14, { type: "triangle", vol: 0.14, delay: 0.07 });
    },
    miss: () => tone(160, 0.25, { type: "sawtooth", to: 90, vol: 0.08 }),
    escape: () => tone(220, 0.15, { type: "sawtooth", to: 150, vol: 0.05 }),
    start: () => [392, 523, 659].forEach((f, i) => tone(f, 0.12, { type: "triangle", delay: i * 0.08 })),
    win: () => [523, 659, 784, 1046].forEach((f, i) => tone(f, 0.18, { type: "triangle", delay: i * 0.1 })),
    lose: () => [392, 330, 262].forEach((f, i) => tone(f, 0.22, { type: "sawtooth", vol: 0.07, delay: i * 0.14 })),
  };

  return {
    unlock,
    play(name, arg) { try { SOUNDS[name]?.(arg); } catch {} },
    get on() { return on; },
    toggle() {
      on = !on;
      try { storage?.setItem(SOUND_KEY, on ? "on" : "off"); } catch {}
      if (on) unlock();
      return on;
    },
  };
}
