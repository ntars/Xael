/* 构建后执行：扫描 dist/，把每个文件的 sha256 汇成缓存版本号与清单，生成 dist/sw.js。
 * 清单必须来自真实产物：文件名带 Vite 哈希、每次构建都变，写死会让离线版本对不上。 */
import { createHash } from 'node:crypto';
import { readdir, readFile, writeFile, stat } from 'node:fs/promises';
import path from 'node:path';

const OUT = path.resolve(import.meta.dirname, '..', 'dist');
const NAME = 'xael-workbench';

async function walk(dir, rel = '') {
  const files = [];
  for (const entry of await readdir(dir, { withFileTypes: true })) {
    if (entry.name.startsWith('.') || entry.name === 'sw.js') continue;
    const r = rel ? `${rel}/${entry.name}` : entry.name;
    if (entry.isDirectory()) files.push(...await walk(path.join(dir, entry.name), r));
    else files.push(r);
  }
  return files;
}

const files = (await walk(OUT)).sort();
const urls = [];
const digests = [];
let bytes = 0;
for (const f of files) {
  const buf = await readFile(path.join(OUT, f));
  bytes += buf.length;
  digests.push(f + ':' + createHash('sha256').update(buf).digest('hex').slice(0, 10));
  urls.push('./' + f.split('/').map(encodeURIComponent).join('/'));
}
const version = `${NAME}-v${createHash('sha256').update(digests.join('\n')).digest('hex').slice(0, 12)}`;

await writeFile(path.join(OUT, 'sw.js'), `/* ${NAME} 离线缓存 · 由 scripts/gen-sw.mjs 于构建期生成，请勿手工编辑 */
const VERSION = ${JSON.stringify(version)};
const PRECACHE = [
${urls.map((u) => `  ${JSON.stringify(u)}`).join(',\n')}
];
const SHELL = './index.html';

self.addEventListener('install', (e) => { e.waitUntil(install()); });
self.addEventListener('activate', (e) => { e.waitUntil(activate()); });
self.addEventListener('message', (e) => { if (e.data && e.data.t === 'SKIP') self.skipWaiting(); });

async function install() {
  const cache = await caches.open(VERSION);
  await Promise.all(PRECACHE.map(async (url) => {
    if (await cache.match(url, { ignoreSearch: true })) return;
    const res = await fetch(url, { cache: 'reload' });
    if (res.ok) await cache.put(url, res);
  }));
}

async function activate() {
  for (const key of await caches.keys()) if (key !== VERSION) await caches.delete(key);
  await self.clients.claim();
}

self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;
  e.respondWith(handle(req, url, e));
});

/* 页面：联网取最新，断网回落缓存外壳。其余资源：先给缓存，后台静默更新，
 * 这样第二次打开即是新版；新版 SW 就位后由界面提示手动刷新，不打断正在读的书。 */
async function handle(req, url, evt) {
  const cache = await caches.open(VERSION);
  if (req.mode === 'navigate' || req.destination === 'document') {
    try {
      const net = await fetch(req, { cache: 'no-store' });
      if (net.ok) await cache.put(SHELL, net.clone());
      return net;
    } catch {
      return (await cache.match(SHELL, { ignoreSearch: true }))
        || (await cache.match('./', { ignoreSearch: true }))
        || dead();
    }
  }
  const hit = await cache.match(req, { ignoreSearch: true });
  if (hit) {
    const known = PRECACHE.some((u) => new URL(u, self.location).pathname === url.pathname);
    if (known) evt.waitUntil(fetch(req).then((r) => r.ok && cache.put(req, r)).catch(() => {}));
    return hit;
  }
  const net = await fetch(req).catch(() => null);
  if (net && net.ok) { await cache.put(req, net.clone()); return net; }
  if (/\\.(json|txt)$/.test(url.pathname)) return dead(JSON.stringify({ offline: true }), 'application/json;charset=utf-8');
  return dead('离线，且该资源未缓存。', 'text/plain;charset=utf-8');
}

function dead(body, type) {
  return new Response(body, { status: 504, headers: { 'content-type': type || 'text/html;charset=utf-8' } });
}
`, 'utf8');

console.log(`sw.js：${urls.length} 个条目 / ${(bytes / 1048576).toFixed(1)} MB · ${version}`);
