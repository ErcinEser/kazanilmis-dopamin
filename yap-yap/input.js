// Oyun kumandası (Steam Deck dahil) ve klavye ile oynama.
// Oyunda: nişangahı gezdir, A / Boşluk ile vur. Menüde: yön tuşlarıyla düğmeler arasında gez, A ile seç.

const DEAD = 0.25;
const SPEED = 1.5; // saniyede alanın kaçta kaçı

export function createInput({ cursor, area, isPlaying, onHit, onStart }) {
  let cx = 0.5, cy = 0.6;
  let active = false;
  let raf = 0;
  let last = 0;
  const keys = new Set();
  let prevPad = [];
  let navLock = 0;

  function setActive(v) {
    active = v;
    document.body.classList.toggle("pad", v);
  }

  function render() {
    const r = area.getBoundingClientRect();
    cursor.style.left = `${r.left + cx * r.width}px`;
    cursor.style.top = `${r.top + cy * r.height}px`;
  }

  function focusables() {
    const screen = document.body.dataset.screen;
    const panel = document.getElementById(screen);
    if (!panel) return [];
    return [...panel.querySelectorAll("button:not([disabled]), summary")]
      .filter((el) => el.offsetParent !== null);
  }

  function moveFocus(dir) {
    const list = focusables();
    if (!list.length) return;
    const i = list.indexOf(document.activeElement);
    const next = i < 0 ? 0 : (i + dir + list.length) % list.length;
    list[next].focus();
    list[next].scrollIntoView?.({ block: "nearest" });
  }

  function press() {
    if (isPlaying()) onHit(cx, cy);
    else (document.activeElement && document.activeElement !== document.body
      ? document.activeElement : focusables()[0])?.click();
  }

  function poll(dt) {
    let dx = 0, dy = 0;
    if (keys.has("ArrowLeft")) dx -= 1;
    if (keys.has("ArrowRight")) dx += 1;
    if (keys.has("ArrowUp")) dy -= 1;
    if (keys.has("ArrowDown")) dy += 1;
    const pads = navigator.getGamepads ? [...navigator.getGamepads()].filter(Boolean) : [];
    const pad = pads[0];
    const btn = (i) => !!pad?.buttons?.[i]?.pressed;
    const edge = (i) => btn(i) && !prevPad[i];
    if (pad) {
      const ax = pad.axes?.[0] || 0, ay = pad.axes?.[1] || 0;
      if (Math.abs(ax) > DEAD) dx += ax;
      if (Math.abs(ay) > DEAD) dy += ay;
      if (btn(14)) dx -= 1;
      if (btn(15)) dx += 1;
      if (btn(12)) dy -= 1;
      if (btn(13)) dy += 1;
      if (dx || dy || pad.buttons.some((b) => b.pressed)) setActive(true);
    }
    if (isPlaying()) {
      cx = Math.min(1, Math.max(0, cx + dx * SPEED * dt));
      cy = Math.min(1, Math.max(0, cy + dy * SPEED * dt));
      render();
    } else if (pad) {
      // Menüde: yön tutulursa düğmeler arasında adım adım gez.
      navLock -= dt;
      const dir = dy > 0.5 || dx > 0.5 ? 1 : dy < -0.5 || dx < -0.5 ? -1 : 0;
      if (dir && navLock <= 0) { moveFocus(dir); navLock = 0.22; }
      if (!dir) navLock = 0;
    }
    if (pad) {
      if (edge(0)) press();
      if (edge(9)) onStart();
      prevPad = pad.buttons.map((b) => b.pressed);
    }
  }

  function loop(now) {
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    poll(dt);
    const pads = navigator.getGamepads ? [...navigator.getGamepads()].filter(Boolean) : [];
    raf = pads.length || keys.size ? requestAnimationFrame(loop) : 0;
  }

  function kick() {
    if (raf) return;
    last = performance.now();
    raf = requestAnimationFrame(loop);
  }

  addEventListener("gamepadconnected", () => { setActive(true); kick(); });

  addEventListener("keydown", (e) => {
    if (!isPlaying()) return;
    if (e.key.startsWith("Arrow")) {
      e.preventDefault();
      keys.add(e.key);
      setActive(true);
      render();
      kick();
    } else if ((e.key === " " || e.key === "Enter") && !e.target.closest?.(".balloon")) {
      e.preventDefault();
      setActive(true);
      onHit(cx, cy);
    }
  });
  addEventListener("keyup", (e) => keys.delete(e.key));
  // Dokunmatik ekrana dönülünce nişangah gizlensin.
  addEventListener("pointerdown", (e) => { if (e.pointerType === "touch") setActive(false); });

  return {
    reset() { cx = 0.5; cy = 0.6; render(); if (active) kick(); },
    get active() { return active; },
  };
}
