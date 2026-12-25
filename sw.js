// Bộ nhớ đệm offline cho app XSMB iPhone (V2.1 — Tích hợp Động cơ Đề V5 15 Thuật toán & Giải mã giấc mơ AI Gemini).
// Vỏ app & mã nguồn: ưu tiên mạng khi trực tuyến để luôn nhận bản cập nhật giao diện mới nhất từ GitHub Pages ngay lần mở đầu tiên, tự chuyển sang bộ nhớ đệm khi mất mạng.
const VERSION = "xsmb-iphone-v2.4.0";
const SHELL = [
  "./",
  "./index.html",
  "./css/app.css",
  "./js/engine.js",
  "./js/special_and_xien.js",
  "./js/dream_decoder.js",
  "./js/app.js",
  "./manifest.webmanifest",
  "./icons/apple-touch-icon.png",
  "./icons/icon-192.png",
  "./icons/icon-512.png",
  "./data/xsmb.json",
];

self.addEventListener("install", (e) => {
  e.waitUntil(caches.open(VERSION).then((c) => c.addAll(SHELL)));
  self.skipWaiting();
});

self.addEventListener("activate", (e) => {
  e.waitUntil(
    caches.keys().then((keys) => Promise.all(keys.filter((k) => k !== VERSION).map((k) => caches.delete(k))))
  );
  self.clients.claim();
});

self.addEventListener("fetch", (e) => {
  const req = e.request;
  if (req.method !== "GET") return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;

  if (url.pathname.endsWith("/data/xsmb.json")) {
    e.respondWith(
      fetch(req, { cache: "no-store" })
        .then((res) => {
          if (res.ok) {
            const copy = res.clone();
            caches.open(VERSION).then((c) => c.put("./data/xsmb.json", copy));
          }
          return res;
        })
        .catch(() => caches.match("./data/xsmb.json"))
    );
    return;
  }

  // Network-first cho HTML/JS/CSS để iPhone PWA nhận tính năng mới ngay lập tức khi có mạng, Offline fallback tức thì khi mất mạng
  const isCodeOrDoc =
    req.mode === "navigate" ||
    url.pathname.endsWith("/") ||
    url.pathname.endsWith(".html") ||
    url.pathname.endsWith(".js") ||
    url.pathname.endsWith(".css");

  if (isCodeOrDoc) {
    e.respondWith(
      fetch(req)
        .then((res) => {
          if (res.ok) {
            const copy = res.clone();
            caches.open(VERSION).then((c) => c.put(req, copy));
          }
          return res;
        })
        .catch(() => caches.match(req, { ignoreSearch: true }))
    );
    return;
  }

  e.respondWith(
    caches.match(req, { ignoreSearch: true }).then(
      (hit) =>
        hit ||
        fetch(req).then((res) => {
          if (res.ok) {
            const copy = res.clone();
            caches.open(VERSION).then((c) => c.put(req, copy));
          }
          return res;
        })
    )
  );
});
