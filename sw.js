// NOVA AI Türkiye — uygulama önbelleği (çevrimdışı açılış + hızlı yükleme)
const CACHE = "nova-v24";
const SHELL = ["/", "/favicon.svg", "/manifest.webmanifest", "/icon-192.png", "/icon-512.png"];

self.addEventListener("install", e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(SHELL)).then(() => self.skipWaiting()));
});
self.addEventListener("activate", e => {
  e.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener("fetch", e => {
  const url = new URL(e.request.url);
  if (e.request.method !== "GET" || url.origin !== location.origin || url.pathname.startsWith("/api/") || url.pathname.endsWith(".js") || url.searchParams.has("surum")) return; // sürüm kontrolü hep canlı, önbelleğe girmez // beyin istekleri hep canlı
  if (e.request.mode === "navigate") {
    // sayfa: önce internet (hep güncel sürüm), yoksa önbellek
    e.respondWith(fetch(e.request).then(r => {
      if (r.ok && url.pathname === "/") { const copy = r.clone(); caches.open(CACHE).then(c => c.put("/", copy)); }
      return r;
    }).catch(() => caches.match(url.pathname === "/" ? "/" : e.request).then(hit => hit || caches.match("/"))));
    return;
  }
  e.respondWith(caches.match(e.request).then(hit => hit || fetch(e.request).then(r => {
    if (r.ok) { const copy = r.clone(); caches.open(CACHE).then(c => c.put(e.request, copy)); }
    return r;
  })));
});
