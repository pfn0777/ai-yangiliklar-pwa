// AI yangiliklari service worker
const VERSION = "v2-2026-12-24";
const SHELL = `shell-${VERSION}`;
const DATA = "data";
const IMAGES = "images";
const SHELL_FILES = [
  "./", "index.html", "styles.css", "app.js", "manifest.webmanifest",
  "icons/icon-192.png", "icons/icon-512.png", "icons/maskable-192.png", "icons/maskable-512.png",
  "icons/apple-touch-icon.png", "icons/favicon-64.png"
];

self.addEventListener("install", e => {
  e.waitUntil(caches.open(SHELL).then(c => c.addAll(SHELL_FILES)).then(() => self.skipWaiting()));
});

self.addEventListener("activate", e => {
  e.waitUntil(
    caches.keys()
      .then(keys => Promise.all(keys.filter(k => k.startsWith("shell-") && k !== SHELL).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

const fromCacheResponse = async res => {
  const headers = new Headers(res.headers);
  headers.set("x-from-cache", "1");
  return new Response(await res.blob(), { status: res.status, statusText: res.statusText, headers });
};

// keep the pictures of the current news ready for offline use
const warmImages = async res => {
  try {
    const data = await res.json();
    const cache = await caches.open(IMAGES);
    const wanted = (data.items || []).map(i => i.img).filter(u => /^img\/[\w.\-]+$/.test(u || ""));
    for (const u of wanted) {
      const req = new Request(new URL(u, self.registration.scope));
      if (!(await cache.match(req))) {
        try { const r = await fetch(req); if (r.ok) await cache.put(req, r); } catch (_) {}
      }
    }
    // drop pictures of news that are no longer in the feed
    const keep = new Set(wanted.map(u => new URL(u, self.registration.scope).href));
    for (const k of await cache.keys()) if (!keep.has(k.url)) await cache.delete(k);
  } catch (_) {}
};

self.addEventListener("fetch", e => {
  const req = e.request;
  if (req.method !== "GET") return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;
  const path = url.pathname;

  // news.json: network first, cached copy when offline
  if (path.endsWith("/news.json")) {
    e.respondWith((async () => {
      const cache = await caches.open(DATA);
      try {
        const res = await fetch(req, { cache: "no-store" });
        if (res.ok) {
          await cache.put("news.json", res.clone());
          e.waitUntil(warmImages(res.clone()));
        }
        return res;
      } catch (_) {
        const cached = await cache.match("news.json");
        if (cached) return fromCacheResponse(cached);
        throw _;
      }
    })());
    return;
  }

  // images: cache first (each news image has a unique name)
  if (path.includes("/img/")) {
    e.respondWith((async () => {
      const cache = await caches.open(IMAGES);
      const cached = await cache.match(req);
      if (cached) return cached;
      const res = await fetch(req);
      if (res.ok) cache.put(req, res.clone());
      return res;
    })());
    return;
  }

  // app shell: cache first, refresh in background
  e.respondWith((async () => {
    const cache = await caches.open(SHELL);
    const scopePath = new URL(self.registration.scope).pathname;
    const isPage = req.mode === "navigate" && (path === scopePath || path === scopePath + "index.html");
    const key = isPage ? "index.html" : req;
    const cached = await cache.match(key, { ignoreSearch: isPage });
    const network = fetch(req).then(res => { if (res.ok) cache.put(key, res.clone()); return res; }).catch(() => null);
    if (cached) { e.waitUntil(network); return cached; }
    const res = await network;
    return res || (isPage ? await cache.match("index.html") : null) || Response.error();
  })());
});
