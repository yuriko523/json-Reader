/* ==========================================================
   JSON 阅读器 — Service Worker
   网络优先 + 版本化缓存离线兜底；发版只换程序外壳，不动用户数据。
   ========================================================== */

// 发版纪律：此处的 VERSION 必须与 app.js 的 APP_VERSION 完全一致。
const VERSION = '1.4.2-beta.1';
const SHELL_CACHE_PREFIX = 'json-reader-shell-';
const CACHE_NAME = `${SHELL_CACHE_PREFIX}${VERSION}`;
// 旧版阅读器的程序外壳缓存。数据缓存 jrDataCache 绝不在此列。
const LEGACY_SHELL_PREFIXES = ['json-reader-v'];
// 用户的大数据可能由 Cache API 存在这里，更新/激活时永远不能删除。
const PROTECTED_DATA_CACHES = new Set(['jrDataCache']);

const BASE = new URL('./', self.location.href);
const INDEX_URL = new URL('./index.html', BASE).href;
const APP_SHELL = [
  './',
  './index.html',
  './style.css',
  './app.js',
  './grouping-core.js',
  './grouping-worker.js',
  './manifest.json',
  './icon.svg',
  './icon-180.png',
  './icon-192.png',
  './icon-512.png',
  './icon-maskable-512.png',
].map(path => new URL(path, BASE).href);

// ---------- 安装：所有运行时文件都成功后才接管 ----------
self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then(cache => cache.addAll(APP_SHELL))
      .then(() => self.skipWaiting())
  );
});

// ---------- 激活：只清理本应用的旧程序外壳 ----------
self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then(keys => Promise.all(
        keys
          .filter(key => {
            if (key === CACHE_NAME || PROTECTED_DATA_CACHES.has(key)) return false;
            return key.startsWith(SHELL_CACHE_PREFIX) ||
              LEGACY_SHELL_PREFIXES.some(prefix => key.startsWith(prefix));
          })
          .map(key => caches.delete(key))
      ))
      .then(() => self.clients.claim())
  );
});

// ---------- 页面通过 MessageChannel 查询当前 controller 的版本 ----------
self.addEventListener('message', (event) => {
  if (event.data && event.data.type === 'GET_VERSION') {
    const port = event.ports && event.ports[0];
    if (port) {
      port.postMessage({ version: VERSION });
      // 回完版本后主动断开这一对临时端口，不让它成为旧 worker 的长期引用。
      try { port.close(); } catch (_) {}
    }
  }
});

// ---------- 请求拦截：网络优先（强制重新验证 HTTP 缓存），失败回退离线缓存 ----------
self.addEventListener('fetch', (event) => {
  const request = event.request;
  if (request.method !== 'GET') return;

  const url = new URL(request.url);
  if (url.origin !== BASE.origin) return;

  // 导航请求：GitHub Pages 子路径下也能用同一份离线 index.html 回退。
  if (request.mode === 'navigate') {
    event.respondWith((async () => {
      const cache = await caches.open(CACHE_NAME);
      try {
        const response = await fetch(request, { cache: 'no-cache' });
        if (response && response.ok) {
          await cache.put(INDEX_URL, response.clone()).catch(() => {});
        }
        return response;
      } catch (_) {
        return (await cache.match(INDEX_URL)) ||
          (await cache.match(BASE.href)) ||
          Response.error();
      }
    })());
    return;
  }

  // 同源静态资源：在线拿最新版并刷新缓存，离线取本版本缓存。
  event.respondWith((async () => {
    const cache = await caches.open(CACHE_NAME);
    try {
      const response = await fetch(request, { cache: 'no-cache' });
      if (response && response.ok && response.type === 'basic') {
        await cache.put(request, response.clone()).catch(() => {});
      }
      return response;
    } catch (_) {
      let cached = await cache.match(request);
      if (!cached) cached = await cache.match(request, { ignoreSearch: true });
      return cached || Response.error();
    }
  })());
});
