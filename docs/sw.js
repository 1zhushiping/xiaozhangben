/* 小账本 PWA Service Worker
 *
 * 作用：让 App 离线可用。所有文件缓存到本地，断网也能记账。
 *
 * 更新策略：
 *  - HTML 走网络优先，保证能拿到新版本
 *  - app.js 等资源走「缓存优先 + 后台更新」，即 stale-while-revalidate
 *  - VERSION 改动后，旧缓存会在 activate 时清掉
 *
 * ⚠️ 改了 app.js 记得把 VERSION 加一，否则老用户会一直用缓存里的旧代码。
 */

const VERSION = 'xzb-v11';
const CACHE = VERSION;

const CORE = [
  './',
  './index.html',
  './app.js',
  './manifest.json',
  './apple-touch-icon.png',
  './icon-192.png',
  './icon-512.png',
  './icon-192-maskable.png',
  './icon-512-maskable.png',
];

self.addEventListener('install', event => {
  event.waitUntil(
    caches.open(CACHE)
      .then(cache => cache.addAll(CORE).catch(() => {
        // 某个文件缺失不要中断安装
        return Promise.all(
          CORE.map(url => cache.add(url).catch(() => null))
        );
      }))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', event => {
  event.waitUntil(
    caches.keys()
      .then(keys => Promise.all(
        keys.filter(k => k !== CACHE).map(k => caches.delete(k))
      ))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', event => {
  const req = event.request;
  if (req.method !== 'GET') return;

  const url = new URL(req.url);
  // 只处理同源请求
  if (url.origin !== location.origin) return;

  // HTML：网络优先，失败回落缓存
  if (req.mode === 'navigate' || url.pathname.endsWith('.html') || url.pathname.endsWith('/')) {
    event.respondWith(
      fetch(req)
        .then(res => {
          const clone = res.clone();
          caches.open(CACHE).then(c => c.put(req, clone)).catch(() => {});
          return res;
        })
        .catch(() => caches.match(req).then(r => r || caches.match('./index.html')))
    );
    return;
  }

  // 静态资源：stale-while-revalidate
  // 先用缓存秒开，同时后台拉一份新的存起来，下次打开就是新版
  event.respondWith(
    caches.match(req).then(cached => {
      const network = fetch(req)
        .then(res => {
          if (res && res.status === 200) {
            const clone = res.clone();
            caches.open(CACHE).then(c => c.put(req, clone)).catch(() => {});
          }
          return res;
        })
        .catch(() => cached);

      // 有缓存就立刻返回，后台继续更新
      return cached || network;
    })
  );
});

// 收到 App 端消息，立即激活新版本
self.addEventListener('message', event => {
  if (event.data === 'skipWaiting') self.skipWaiting();
});