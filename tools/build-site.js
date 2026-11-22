#!/usr/bin/env node
/**
 * tools/build-site.js —— 零依赖官网构建
 *
 * 把 site/ 的新官网源码与 src/core 内核拼成 dist/site/：
 *   site/index.html → dist/site/index.html
 *   site/src/**      → dist/site/src/**
 *   site/public/**   → dist/site/**（数据、图标、manifest）
 *   src/core/**      → dist/site/core/**
 *
 * 与新官网配套的静态 JSON/TXT 数据来自 Qoder 工作台已验证的管线产物；
 * 本阶段原样随包，后续再改为由本仓库的 refs-texts 重新生成。
 * 不引入 npm 依赖，不覆盖原 PWA 根目录产物。
 */

import { readFileSync, writeFileSync, mkdirSync, rmSync, existsSync, readdirSync, statSync } from 'node:fs';
import { join, dirname, relative, posix } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const SITE = join(ROOT, 'site');
const CORE = join(ROOT, 'src', 'core');
const OUT = join(ROOT, 'dist', 'site');

const TEXT_EXT = ['.html', '.js', '.css', '.json', '.webmanifest', '.txt', '.xml', '.svg', '.md'];
const isText = (p) => TEXT_EXT.some((e) => p.endsWith(e));

function walk(dir, base = dir, acc = []) {
  for (const name of readdirSync(dir)) {
    if (name === '.DS_Store' || name.startsWith('._')) continue;
    const abs = join(dir, name);
    if (statSync(abs).isDirectory()) walk(abs, base, acc);
    else acc.push(relative(base, abs).split('\\').join('/'));
  }
  return acc;
}

/** 导入改写：源码结构在产物中保持不变，但显式的 /core/ 路径仍允许 */
function rewriteImports(code) {
  return code.replace(/(from\s+['"])\/core\//g, '$1./core/');
}

const files = new Map();
for (const rel of walk(SITE)) {
  const abs = join(SITE, rel);
  const target = rel.startsWith('public/') ? rel.slice('public/'.length) : rel;
  if (isText(rel)) {
    let s = readFileSync(abs, 'utf8');
    if (rel.endsWith('.js') || rel.endsWith('.html')) s = rewriteImports(s);
    files.set(target, s);
  } else files.set(target, readFileSync(abs));
}
for (const rel of walk(CORE)) files.set(posix.join('core', rel), readFileSync(join(CORE, rel), 'utf8'));
// 少量内核模块会读共享设置；官网按同一份源码运行，需把 shared/ 一并随包。
for (const rel of walk(join(ROOT, 'src', 'shared'))) files.set(posix.join('shared', rel), readFileSync(join(ROOT, 'src', 'shared', rel), 'utf8'));

// 生成离线清单版本：与 Qoder 的 gen-sw 逻辑等价，但读入内存产物，不依赖 dist 已落盘。
function genSw() {
  const list = [...files.keys()].filter((p) => !p.endsWith('/sw.js') && p !== 'sw.js').sort();
  const version = 'xael-site-v' + Buffer.from(list.join('\n')).toString('base64url').slice(0, 12);
  const urls = list.map((p) => './' + p.split('/').map(encodeURIComponent).join('/'));
  return `/* xael-site 离线缓存 · 构建期生成，请勿手工编辑 */
const VERSION = ${JSON.stringify(version)};
const PRECACHE = [
${urls.map((u) => '  ' + JSON.stringify(u)).join(',\n')}
];
const SHELL = './index.html';

self.addEventListener('install', (e) => { e.waitUntil(caches.open(VERSION).then((c) => Promise.all(PRECACHE.map((u) => c.add(u)).catch(() => {}))).then(() => self.skipWaiting())); });
self.addEventListener('activate', (e) => { e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k !== VERSION).map((k) => caches.delete(k)))).then(() => self.clients.claim())); });
self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;
  e.respondWith(caches.match(req, { ignoreSearch: true }).then((hit) => hit || fetch(req).catch(() => caches.match(SHELL, { ignoreSearch: true }))));
});
`;
}
files.set('sw.js', genSw());

if (existsSync(OUT)) rmSync(OUT, { recursive: true, force: true });
mkdirSync(OUT, { recursive: true });
for (const [rel, content] of files) {
  const p = join(OUT, rel);
  mkdirSync(dirname(p), { recursive: true });
  writeFileSync(p, content);
}
const bytes = [...files.values()].reduce((n, v) => n + (Buffer.isBuffer(v) ? v.length : Buffer.byteLength(v)), 0);
console.log(`✓ 已生成官网到 dist/site：${files.size} 个文件，共 ${(bytes / 1024).toFixed(1)}KB`);
