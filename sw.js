// 서비스워커: 인터넷이 되면 최신 파일을 받아 쓰면서 휴대폰에 저장, 안 되면 저장본으로 열기
const CACHE = "trip-v1";
const CORE = [
  "./", "index.html", "style.css", "app.js", "data.js", "manifest.json",
  "icons/icon-192.png", "icons/icon-512.png", "icons/apple-touch-icon.png", "img/sample.svg"
];
const TIMEOUT_MS = 3000;  // 이 시간 안에 응답이 없으면 저장본 사용

self.addEventListener("install", e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(CORE)).then(() => self.skipWaiting()));
});

self.addEventListener("activate", e => {
  e.waitUntil(
    caches.keys()
      .then(keys => Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", e => {
  const req = e.request;
  if (req.method !== "GET" || new URL(req.url).origin !== location.origin) return;  // 이 사이트 파일만
  e.respondWith(networkFirst(req));
});

async function networkFirst(req) {
  const cache = await caches.open(CACHE);
  // 받아오는 대로 저장 (늦게 와도 다음 번을 위해 저장됨)
  const network = fetch(req, { cache: "no-cache" }).then(res => {
    if (res.ok) cache.put(req, res.clone());
    return res;
  });
  const timeout = new Promise(resolve => setTimeout(resolve, TIMEOUT_MS));
  try {
    const res = await Promise.race([network, timeout]);
    if (res) return res;
  } catch { /* 오프라인 */ }
  const saved = await cache.match(req, { ignoreSearch: true }) ||
    (req.mode === "navigate" && await cache.match("index.html"));
  return saved || network;  // 저장본도 없으면 네트워크 결과를 끝까지 기다림
}
