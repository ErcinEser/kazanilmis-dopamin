// Yap Yap oyununun kendi önbelleği; kapsamı sadece bu klasördür.
const CACHE = "yy-v4";
// Yeni statik dosya eklenirse buraya ekleyin.
const FILES = [
  "./", "./index.html", "./styles.css", "./app.js", "./logic.js", "./fx.js", "./char.js", "./content.js", "./progress.js", "./i18n.js", "./input.js", "./achievements.js", "./platform.js",
  "./manifest.webmanifest", "./icons/icon-192.png", "./icons/icon-512.png", "./icons/icon-maskable-512.png",
];

self.addEventListener("install", (e) => {
  e.waitUntil(
    caches.open(CACHE)
      .then((c) => c.addAll(FILES.map((u) => new Request(u, { cache: "reload" }))))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener("activate", (e) => {
  e.waitUntil(
    caches.keys()
      // Sadece kendi eski sürümlerimizi sil; aynı sitedeki öbür uygulamanın önbelleğine dokunma.
      .then((keys) => Promise.all(keys.filter((k) => k.startsWith("yy-") && k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

// Önce ağ, olmazsa önbellek: internet varken güncel sürüm, yokken son oynanan sürüm.
self.addEventListener("fetch", (e) => {
  const req = e.request;
  if (req.method !== "GET" || new URL(req.url).origin !== self.location.origin) return;
  e.respondWith((async () => {
    try {
      const res = await fetch(req);
      if (res.ok) {
        const copy = res.clone();
        e.waitUntil(caches.open(CACHE).then((c) => c.put(req, copy)).catch(() => {}));
      }
      return res;
    } catch {
      const hit = await caches.match(req, { cacheName: CACHE });
      if (hit) return hit;
      if (req.mode === "navigate") {
        const idx = await caches.match("./index.html", { cacheName: CACHE });
        if (idx) return idx;
      }
      return new Response("Çevrimdışı", { status: 503 });
    }
  })());
});
