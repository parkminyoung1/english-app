// 오프라인에서도 앱이 열리도록 화면 파일을 기기에 저장해 두는 서비스 워커.
// 진도 데이터(IndexedDB)는 건드리지 않는다.
const CACHE = 'english-app-v1';
const INDEX = './';
const FONT_FILE = /\.woff2?$/;
const STATIC_FILES = [
  './manifest.webmanifest',
  './favicon.svg',
  './icon-192.png',
  './icon-512.png',
  './apple-touch-icon.png',
];

/** index.html이 불러오는 빌드 결과물(./assets/...) 주소를 뽑는다 */
function assetUrls(html) {
  return [...html.matchAll(/(?:src|href)="(\.\/assets\/[^"]+)"/g)].map((match) => match[1]);
}

/** 최신 index.html과 그에 필요한 파일을 저장하고, 더 이상 쓰지 않는 파일은 지운다 */
async function refresh() {
  const response = await fetch(INDEX, { cache: 'no-store' });
  if (!response.ok) throw new Error(`index ${response.status}`);

  const html = await response.clone().text();
  const urls = [...STATIC_FILES, ...assetUrls(html)];
  const cache = await caches.open(CACHE);

  await Promise.all(
    urls.map(async (url) => {
      if (!(await cache.match(url))) await cache.add(url);
    }),
  );
  // 필요한 파일을 모두 받은 뒤에 index를 바꿔야 오프라인에서 화면이 깨지지 않는다
  await cache.put(INDEX, response.clone());

  const keep = new Set([INDEX, ...urls].map((url) => new URL(url, self.registration.scope).href));
  const stored = await cache.keys();
  // 글꼴은 스타일 파일 안에서 불러와 위 목록에 없으므로 지우지 않는다
  const stale = stored.filter((request) => !keep.has(request.url) && !FONT_FILE.test(request.url));
  await Promise.all(stale.map((request) => cache.delete(request)));

  return response;
}

self.addEventListener('install', (event) => {
  event.waitUntil(refresh().then(() => self.skipWaiting()));
});

self.addEventListener('activate', (event) => {
  event.waitUntil(self.clients.claim());
});

self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET' || new URL(request.url).origin !== self.location.origin) return;

  if (request.mode === 'navigate') {
    // 온라인이면 최신 화면을 받고, 오프라인이면 저장해 둔 화면을 보여준다
    event.respondWith(refresh().catch(() => caches.match(INDEX)));
    return;
  }

  event.respondWith(
    caches.match(request).then(async (hit) => {
      if (hit) return hit;
      const response = await fetch(request);
      // 글꼴은 처음 받을 때 저장해 두어 오프라인에서도 같은 글씨로 보이게 한다
      if (response.ok && FONT_FILE.test(request.url)) {
        const cache = await caches.open(CACHE);
        await cache.put(request, response.clone());
      }
      return response;
    }),
  );
});
