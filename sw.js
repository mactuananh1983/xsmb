// Bộ nhớ đệm offline cho app XSMB iPhone.
// Vỏ app: ưu tiên bộ nhớ đệm (mở được khi không có mạng).
// Dữ liệu (data/xsmb.json): ưu tiên mạng để luôn lấy kết quả mới nhất, mất mạng thì dùng bản đã lưu.
const VERSION = "xsmb-iphone-v1.0.0";
const SHELL = [
  "./",
  "./index.html",
  "./css/app.css",
  "./js/engine.js",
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
  if (url.origin !== self.location.origin) return; // nguồn ngoài: để trình duyệt tự xử lý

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
