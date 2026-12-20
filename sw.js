// 一念成卦 — Service Worker v5
// 策略：强制即时激活 + 清除所有旧缓存 + HTML 网络优先
const CACHE_NAME = "mhys-v19";
const PRECACHE = [
  "./",
  "./index.html",
  "./manifest.json",
  "./css/app.css",
  "./js/data.js",
  "./js/profile-data.js",
  "./js/app.js",
  "./scr/logo-compressed.png",
  "./scr/decor_plum_blossom.svg",
  "./scr/decor_moon_glow.svg",

  "./scr/decor_lotus_corner.svg"
];

// 安装：立即接管
self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(PRECACHE))
  );
  self.skipWaiting(); // 强制立即激活，不等旧 tab 关闭
});

// 激活：清除所有旧版本缓存，立即控制所有页面
self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k)))
    ).then(() => self.clients.claim()) // 立即接管所有客户端
  );
});

// 请求拦截
self.addEventListener("fetch", (event) => {
  const url = new URL(event.request.url);

  // API 请求：直接放行，不缓存
  if (url.pathname.startsWith("/api/")) return;

  // 只处理 GET
  if (event.request.method !== "GET") return;

  // HTML 文件：网络优先（确保用户总看到最新版本）
  if (event.request.mode === "navigate" || url.pathname.endsWith(".html") || url.pathname === "/" || url.pathname.endsWith("/")) {
    event.respondWith(networkFirst(event.request));
    return;
  }

  // 静态资源：网络优先（确保用户总是拿到最新版本）
  event.respondWith(networkFirst(event.request));
});

// 网络优先：先尝试网络，失败时回退缓存
async function networkFirst(request) {
  try {
    const response = await fetch(request);
    if (response && response.status === 200) {
      const cache = await caches.open(CACHE_NAME);
      cache.put(request, response.clone());
    }
    return response;
  } catch {
    const cached = await caches.match(request);
    return cached || new Response("Offline", { status: 503 });
  }
}

// 缓存优先 + 后台更新
async function staleWhileRevalidate(request) {
  const cache = await caches.open(CACHE_NAME);
  const cached = await cache.match(request);

  const fetchPromise = fetch(request).then((response) => {
    if (response && response.status === 200) {
      cache.put(request, response.clone());
    }
    return response;
  }).catch(() => cached);

  return cached || fetchPromise;
}

// 响应客户端消息（允许页面主动触发 SW 更新）
self.addEventListener("message", (event) => {
  if (event.data === "SKIP_WAITING") {
    self.skipWaiting();
  }
});
