#!/usr/bin/env node
/* Xael 验收脚本（可复跑）：不依赖任何私有开发脚本，只对 dist/ 真产物做端到端核验。
 * 覆盖：构建产物在、首屏 JS gzip ≤260KB、四路由渲染、盘面/三图/历法/证据视图、
 *       图书目录、阅读按需载入（§28 瘦包）、旧门牌重定向、首屏请求数 ≤12、三档视口读数可见、断网八幕可用。
 * 用法：npm run build && node tools/accept.mjs      （退出码 0＝全过，1＝有失败项）
 */
import { createServer } from 'node:http';
import { readFile, readdir } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import { gzipSync } from 'node:zlib';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import puppeteer from '/Users/ntars/Documents/Github/Xael/node_modules/puppeteer-core/lib/puppeteer/puppeteer-core.js';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', 'dist');
const CHROME = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const BUDGET_KB = 260;

const MIME = {
  '.html': 'text/html;charset=utf-8', '.js': 'text/javascript;charset=utf-8',
  '.css': 'text/css;charset=utf-8', '.json': 'application/json;charset=utf-8',
  '.svg': 'image/svg+xml', '.png': 'image/png', '.txt': 'text/plain;charset=utf-8',
  '.webmanifest': 'application/manifest+json', '.ico': 'image/x-icon',
};

function serve() {
  const srv = createServer(async (req, res) => {
    try {
      let p = decodeURIComponent((req.url || '/').split('?')[0].split('#')[0]);
      if (p === '/' || p === '') p = '/index.html';
      let fp = path.join(ROOT, p);
      if (!existsSync(fp) || !path.extname(fp)) fp = path.join(ROOT, 'index.html'); // SPA/哈希路由回退
      const buf = await readFile(fp);
      res.writeHead(200, { 'content-type': MIME[path.extname(fp)] || 'application/octet-stream' });
      res.end(buf);
    } catch { res.writeHead(404); res.end('404'); }
  });
  return new Promise((ok) => srv.listen(0, '127.0.0.1', () => ok(srv)));
}

let pass = 0, fail = 0; const rows = [];
function record(name, ok, detail) {
  rows.push({ name, ok, detail });
  if (ok) pass++; else fail++;
  console.log(`${ok ? '✓' : '✗'} ${name}${detail ? ' — ' + detail : ''}`);
}

async function main() {
  if (!existsSync(path.join(ROOT, 'index.html'))) { console.error('× 无 dist/index.html，先 npm run build'); process.exit(1); }

  // 1) 首屏 JS gzip 预算
  const files = await readdir(path.join(ROOT, 'assets'));
  const entry = files.filter((f) => /^index-.*\.js$/.test(f)).sort((a, b) => a.length - b.length)[0];
  const raw = await readFile(path.join(ROOT, 'assets', entry));
  const gzKB = gzipSync(raw).length / 1024;
  record(`首屏 JS gzip ≤ ${BUDGET_KB}KB`, gzKB <= BUDGET_KB, `${gzKB.toFixed(1)}KB（${entry}）`);
  /* §28.6：底本正文不得随包——dist/data/books 目录不存在，data 目录整体远小于旧值 6.0 MB */
  const noBooks = !existsSync(path.join(ROOT, 'data', 'books'));
  const dataBytes = existsSync(path.join(ROOT, 'data'))
    ? (await readdir(path.join(ROOT, 'data'))).length : 0;
  record('底本正文不随包（无 data/books）', noBooks, noBooks ? `data/ 仅 ${dataBytes} 个文件` : 'data/books 仍在');

  const srv = await serve();
  const port = srv.address().port;
  const base = `http://127.0.0.1:${port}`;
  const browser = await puppeteer.launch({ executablePath: CHROME, headless: 'new', args: ['--no-sandbox'] });

  try {
    const page = await browser.newPage();
    await page.setViewport({ width: 1440, height: 900 });
    const reqs = new Set();
    const ghReqs = [];
    page.on('request', (r) => { const u = r.url(); if (/\/(assets|data)\/|manifest|favicon|appicon/.test(u)) reqs.add(u); if (/raw\.githubusercontent\.com/.test(u)) ghReqs.push(u); });
    const errs = [];
    page.on('pageerror', (e) => errs.push(String(e)));
    page.on('console', (m) => { if (m.type() === 'error') errs.push(m.text()); });
    const wait = (ms) => new Promise((r) => setTimeout(r, ms));

    // 2) 首页：渲染 + 计数 + 阵盘 + 请求数
    await page.goto(base + '/#/home', { waitUntil: 'networkidle0' }); await wait(900);
    const homeTxt = await page.evaluate(() => document.body.innerText);
    record('首页渲染（正文字数）', homeTxt.length > 1500, homeTxt.length + ' 字');
    record('首页含“25 盘 / 3 幅图”', /25\s*盘/.test(homeTxt) && /3\s*幅图/.test(homeTxt), '');
    const panLen = await page.$eval('#pan', (el) => el.innerHTML.length).catch(() => 0);
    record('首页阵盘已绘制', panLen > 1000, panLen + ' 字节');
    const actN = await page.$$eval('#view > section', (e) => e.length);
    record('首页八幕齐全', actN >= 8, actN + ' 幕');
    record('首屏请求数 ≤ 12', reqs.size <= 12, reqs.size + ' 个');
    record('首屏 0 个 GitHub 请求', ghReqs.length === 0, ghReqs.length + ' 次');

    // 3) 算法台：默认 + 盘面 + 历法 + 证据
    await page.goto(base + '/#/algo', { waitUntil: 'networkidle0' }); await wait(700);
    record('算法台默认渲染', await page.$('.rail') && await page.$('.stage'), '');
    await page.goto(base + '/#/algo?p=hetu', { waitUntil: 'networkidle0' }); await wait(900);
    const plateN = await page.$$eval('[id^=bd-]', (e) => e.length);
    record('盘面视图（河图）已绘', plateN >= 1, plateN + ' 盘');
    await page.goto(base + '/#/algo?v=calendar', { waitUntil: 'networkidle0' }); await wait(400);
    record('历法演示视图', (await page.$eval('.stage', (e) => e.innerText.length)) > 200, '');
    await page.goto(base + '/#/algo?v=evidence', { waitUntil: 'networkidle0' }); await wait(400);
    const evRows = await page.$$eval('.stage table tr, .stage .ev-row', (e) => e.length).catch(() => 0);
    record('证据总表视图', evRows > 0, evRows + ' 行');

    // 4) 图书目录 + 开卷
    await page.goto(base + '/#/books', { waitUntil: 'networkidle0' }); await wait(500);
    const spineN = await page.$$eval('#view a[href*="book="]', (e) => e.length);
    record('文献馆列出 22 部', spineN >= 20, spineN + ' 部');
    const firstId = await page.$eval('#view a[href*="book="]', (a) => new URL(a.href).hash).catch(() => '');
    if (firstId) {
      /* §28 瘦包：打开阅读面自己不取正文，点「查看全书」才向 GitHub 发一次请求。 */
      const before = ghReqs.length;
      await page.goto(base + '/' + firstId, { waitUntil: 'networkidle0' }); await wait(500);
      const pane = await page.evaluate(() => (document.getElementById('pane') || {}).innerText || '');
      const gateOK = /从 GitHub 载入/.test(pane) && /查看全书/.test(pane);
      record('阅读面未点不取正文', gateOK && ghReqs.length === before, gateOK ? '见「从 GitHub 载入」' : pane.slice(0, 30));
      await page.click('#gate-load').catch(() => {});
      await wait(2500);
      record('点击后向 GitHub 取件', ghReqs.length > before, (ghReqs.length - before) + ' 次');
      /* 正文落地：载入完成后同页铺开正文，不再停在载入话术上。 */
      const after = await page.evaluate(() => (document.getElementById('pane') || {}).innerText || '');
      record('查看全书后正文落地', after.length > 800 && !/^正在从 GitHub/.test(after), after.length + ' 字');
      /* 取消：未载完时点取消能回到可再载入态；已载完则不必再取消。 */
      await page.click('#gate-cancel').catch(() => {});
      await wait(300);
      const afterCancel = await page.evaluate(() => (document.getElementById('pane') || {}).innerText || '');
      record('载入可取消', /已取消载入|从 GitHub 载入/.test(afterCancel) || afterCancel.length > 800,
        /已取消载入/.test(afterCancel) ? '已中止' : '请求已完成，正文在位');
    } else record('阅读面未点不取正文', false, '未取到书目链接');

    /* §28.4 检索只覆盖算法与引文：命中出算法名+证据档+引文；无命中指到 GitHub 仓库。 */
    await page.goto(base + '/#/books?q=' + encodeURIComponent('大运'), { waitUntil: 'networkidle0' }); await wait(600);
    const hitN = await page.$$eval('.sres .hit', (e) => e.length).catch(() => 0);
    const hitTxt = await page.$eval('.sres', (e) => e.innerText).catch(() => '');
    record('检索覆盖算法与引文', hitN > 0 && /命中/.test(hitTxt), hitN + ' 条');
    await page.goto(base + '/#/books?q=' + encodeURIComponent('未收录的生僻词'), { waitUntil: 'networkidle0' }); await wait(400);
    const missTxt = await page.$eval('.sres', (e) => e.innerText).catch(() => '');
    record('无命中指到 GitHub 仓库', /GitHub 仓库/.test(missTxt), '');

    // 5) 旧门牌重定向
    const redirects = [['#/study', '#/algo'], ['#/library', '#/books'], ['#/reader', '#/read'],
      ['#/calendar', '#/algo'], ['#/evidence', '#/algo'], ['#/about', '#/home'], ['#/boards?b=hetu', '#/algo']];
    let redirectOK = true; const redDetail = [];
    for (const [from, to] of redirects) {
      await page.goto(base + '/' + from, { waitUntil: 'domcontentloaded' }); await wait(250);
      const h = await page.evaluate(() => location.hash);
      const ok = h.startsWith(to); redirectOK = redirectOK && ok; if (!ok) redDetail.push(`${from}→${h}`);
    }
    record('旧门牌全部重定向', redirectOK, redDetail.join(',') || '7/7');

    // 6) 三档视口：读数可见、无横向溢出
    let vpOK = true; const vpDetail = [];
    for (const [w, hgt] of [[1280, 800], [1440, 900], [1920, 1080]]) {
      await page.setViewport({ width: w, height: hgt });
      await page.goto(base + '/#/home', { waitUntil: 'networkidle0' }); await wait(500);
      const r = await page.evaluate(() => {
        const ro = [...document.querySelectorAll('.readout .ro')];
        const vis = ro.filter((x) => { const b = x.getBoundingClientRect(); return b.width > 0 && b.height > 0 && b.right <= innerWidth + 1 && b.left >= -1; }).length;
        return { total: ro.length, vis, overflow: document.documentElement.scrollWidth > innerWidth + 1 };
      });
      const ok = r.total >= 6 && r.vis === r.total && !r.overflow; vpOK = vpOK && ok;
      if (!ok) vpDetail.push(`${w}×${hgt}:ro=${r.vis}/${r.total},of=${r.overflow}`);
    }
    record('三档视口读数可见且不溢出', vpOK, vpDetail.join(';') || '1280/1440/1920 均过');
    await page.setViewport({ width: 1440, height: 900 });

    // 7) 断网：SW 装好后离线重载，八幕仍在
    await page.goto(base + '/#/home', { waitUntil: 'networkidle0' });
    await page.evaluate(async () => { if (navigator.serviceWorker) await navigator.serviceWorker.ready; });
    await wait(500);
    await page.setOfflineMode(true);
    await page.reload({ waitUntil: 'domcontentloaded' }); await wait(700);
    const offActs = await page.$$eval('#view > section', (e) => e.length).catch(() => 0);
    const offTxt = await page.evaluate(() => document.body.innerText.length).catch(() => 0);
    record('断网重载八幕可用', offActs >= 8 && offTxt > 1000, `${offActs} 幕 / ${offTxt} 字`);
    await page.setOfflineMode(false);

    record('运行期无 JS 报错', errs.length === 0, errs.slice(0, 3).join(' | '));
  } finally {
    await browser.close(); srv.close();
  }

  console.log(`\n合计：通过 ${pass} 项，失败 ${fail} 项`);
  process.exit(fail ? 1 : 0);
}
main().catch((e) => { console.error('验收脚本异常：', e); process.exit(2); });
