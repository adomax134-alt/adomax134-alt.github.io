/* Smart Teacher service worker: التطبيق يشتغل أوفلاين بعد أول فتح */
const CACHE = "smart-teacher-v6";
const CORE = [
  "./",
  "./index.html",
  "./download.html",
  "./manifest.webmanifest",
  "../../logo.png",
  "../../favicon.png"
];
self.addEventListener("install", (e) => {
  e.waitUntil(
    caches.open(CACHE)
      .then((c) => c.addAll(CORE))
      .then(() => self.skipWaiting())
  );
});
self.addEventListener("activate", (e) => {
  e.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});
self.addEventListener("fetch", (e) => {
  if (e.request.method !== "GET") return;
  const url = new URL(e.request.url);
  // مكتبات خارجية (Excel للاستيراد وOCR): تتخزن أول مرة وتشتغل أوفلاين بعدها
  const isLib = /cdn\.sheetjs\.com|jsdelivr\.net|unpkg\.com|cdnjs\.cloudflare\.com|tessdata\.projectnaptha\.com/.test(url.hostname);
  if (url.origin !== self.location.origin && !isLib) return;
  e.respondWith(
    caches.match(e.request, { ignoreSearch: url.origin === self.location.origin }).then((hit) => {
      const net = fetch(e.request).then((res) => {
        if (res && (res.ok || res.type === "opaque")) {
          const copy = res.clone();
          caches.open(CACHE).then((c) => c.put(e.request, copy));
        }
        return res;
      }).catch(() => hit);
      // الصفحة نفسها: الشبكة أولًا عشان التحديثات توصل، والكاش بديل أوفلاين
      if (e.request.mode === "navigate") return net.then((r) => r || hit);
      return hit || net;
    })
  );
});
