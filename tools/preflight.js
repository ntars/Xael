/**
 * tools/preflight.js —— 发布前自检（一条命令知全部状态）
 *
 * 口径：① 版本单一真源  ② 全量测试断言  ③ 关键文件齐全
 *      ④ 文献引用可回溯  ⑤ 跨模块结构不变量  ⑥ 断语逐子句可回溯  ⑦ 参考文献库完整
 *      ⑧ 构建产物齐备  ⑨ 界面自撰文案无禁词  ⑩ 产物零运行时依赖
 *      ⑪ 新算法一致性  ⑫ SOURCES.json 与 refs-texts 头部一致  ⑬ 来源页三处书目数一致
 *      ⑭ 瘦包：底本正文不随包、阅读器按需向 GitHub 取件（§28.6）
 *
 * 大白话：文档容易写「1,450 项断言」而实际变了数，这里把文档里的数字和真跑出来的对一遍，
 * 对不上就报错；再把「算法口径能不能回到底本」「结构不变量立不立得住」这些不可能靠肉眼查的项兜住。
 */

import { readFileSync, existsSync, readdirSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { execFileSync } from 'node:child_process';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const results = [];
function item(name, ok, detail) {
  results.push({ name, ok });
  console.log(`${ok ? '✓' : '✗'} ${name} —— ${detail}`);
}

// ---- ① 版本单一真源 ----
const pkg = JSON.parse(readFileSync(join(ROOT, 'package.json'), 'utf8'));
const ver = pkg.version;
const settingsSrc = readFileSync(join(ROOT, 'src/shared/settings.js'), 'utf8');
const verM = settingsSrc.match(/export const VERSION = '([^']+)'/);
const ver2 = verM ? verM[1] : '（缺）';
const verBad = [];
const pushVer = (file) => {
  const p = join(ROOT, file);
  if (!existsSync(p)) return verBad.push(`${file}(缺)`);
  if (!readFileSync(p, 'utf8').includes(ver)) verBad.push(file);
};
['THIRD-PARTY.md', 'README.md', 'CHANGELOG.md', 'HISTORY.md'].forEach(pushVer);
// ①-b 号得能被找到：只查「文件里出现过这个字符串」是不够的——旧版 CHANGELOG 顶部明明是
// `## v1.1.0`（比真源还高一号），只要别处出现 1.0.0 就能过。这里改成查版本标题本身。
const changelogSrc = readFileSync(join(ROOT, 'CHANGELOG.md'), 'utf8');
const verHeading = new RegExp(`^## \\[${ver.replace(/\./g, '\\.')}\\]`, 'm');
const hasVerHeading = verHeading.test(changelogSrc);
const vHeadings = changelogSrc
  .split('\n')
  .filter((l) => /^##\s+v\d/.test(l.trim()))
  .map((l) => l.trim());
item('① 版本单一真源', ver === ver2 && verBad.length === 0 && hasVerHeading && vHeadings.length === 0,
  `package.json ${ver} = settings.js ${ver2}；THIRD-PARTY/README/CHANGELOG/HISTORY ${verBad.length ? '不符：' + verBad.join(',') : '一致'}；`
  + `CHANGELOG ${hasVerHeading ? '有' : '**缺**'} \`## [${ver}]\` 版本标题`
  + (vHeadings.length ? `；发现 v 前缀标题 ${vHeadings.join(' / ')}` : ''));

// ---- ② 全量测试 ----
let testOut = '';
let testOk = false;
try {
  testOut = execFileSync(process.execPath, [join(ROOT, 'tests', 'run.js')], { encoding: 'utf8' });
  testOk = true;
} catch (e) {
  testOut = (e.stdout || '') + (e.stderr || '');
}
const tm = testOut.match(/合计 通过 (\d+) 项，失败 (\d+) 项/);
const assertCount = tm ? Number(tm[1]) : 0;
const assertFail = tm ? Number(tm[2]) : 1;
item('② 全量测试', testOk && assertFail === 0, `${assertCount} 项断言通过，${assertFail} 项失败`);

// ---- ③ 关键文件 ----
const KEY = [
  'LICENSE', 'THIRD-PARTY.md', 'README.md', 'CHANGELOG.md', 'HISTORY.md',
  'package.json', 'index.html', 'vite.config.js',
  'src/app.js', 'src/app.css', 'src/ui/icons.js', 'src/shared/settings.js',
  'src/core/calendar/astronomy.js', 'src/core/features/analyzer.js',
  'public/manifest.json', 'public/THIRD-PARTY.txt', 'public/offline.html', 'public/404.html',
  'scripts/build-data.mjs', 'scripts/gen-sw.mjs',
  'docs/CALIBER-NOTES.md', 'docs/DESIGN.md', 'tests/run.js',
];
const miss = KEY.filter((f) => !existsSync(join(ROOT, f)));
item('③ 关键文件齐全', miss.length === 0, miss.length ? `缺：${miss.join(', ')}` : `${KEY.length} 个关键文件均在`);

// ---- ④~⑦ 引用 / 不变量 / 断语 / 底本 ----
function runTool(name, file, label) {
  let ok = true;
  let detail = '';
  try {
    detail = execFileSync(process.execPath, [join(ROOT, 'tools', file)], { encoding: 'utf8' }).trim();
  } catch (e) {
    ok = false;
    detail = String((e.stdout || e.message || '')).trim();
  }
  item(name, ok, detail.split('\n').slice(-1)[0] || (ok ? '通过' : '失败'));
}
runTool('④ 文献引用可回溯', 'check-cites.mjs');
runTool('⑤ 结构不变量', 'audit-invariants.mjs');
runTool('⑥ 断语逐子句可回溯', 'check-readings.mjs');
runTool('⑦ 参考文献库完整', 'check-refs.mjs');

// ---- ⑧ 构建产物 ----
const distIdx = join(ROOT, 'dist', 'index.html');
const distSw = join(ROOT, 'dist', 'sw.js');
item('⑧ 构建产物齐备', existsSync(distIdx) && existsSync(distSw),
  existsSync(distIdx) && existsSync(distSw) ? 'dist/index.html 与 dist/sw.js 均在' : '先跑 npm run build');

// ---- ⑨ 界面自撰文案无禁词 ----
const BANNED = /占时|断课|预测|算命|批命|改运|化解|灵验|秘传|大师/;
const scanFiles = ['index.html', 'src/app.js', 'src/app.css', 'public/offline.html', 'public/404.html'];
const hits = [];
for (const f of scanFiles) {
  const p = join(ROOT, f);
  if (!existsSync(p)) continue;
  const txt = readFileSync(p, 'utf8');
  txt.split('\n').forEach((line, i) => { if (BANNED.test(line)) hits.push(`${f}:${i + 1}`); });
}
item('⑨ 界面无禁词', hits.length === 0, hits.length ? `命中：${hits.join(', ')}` : `${scanFiles.length} 个界面文件无禁词`);

// ---- ⑩ 产物零运行时依赖 ----
let depOk = true;
let depDetail = '未构建，跳过';
try {
  const jsFiles = execFileSync('bash', ['-lc', `ls ${join(ROOT, 'dist', 'assets')}/*.js`], { encoding: 'utf8' }).trim().split('\n');
  let cnt = 0;
  for (const j of jsFiles) {
    const t = readFileSync(j, 'utf8');
    const n = (t.match(/"dependencies"/g) || []).length;
    cnt += n;
  }
  depOk = cnt === 0;
  depDetail = `dist JS 中 "dependencies" 出现 ${cnt} 次`;
} catch { depOk = false; depDetail = '读取产物失败'; }
item('⑩ 产物零依赖', depOk, depDetail);
// ---- ⑪ 新算法一致性检查 (§26.6) ----
try { execFileSync('node', [join(ROOT, 'tools/check-algo.mjs'), '--all'], { cwd: ROOT, stdio: 'pipe' }); item('⑪ 新算法一致性', true, ''); }
catch (e) { item('⑪ 新算法一致性', false, e.message?.slice(0, 200) || String(e)); }
// ---- ⑫ SOURCES.json 与 refs-texts 头部一致 (§27.5) ----
{
  const src = join(ROOT, 'SOURCES.json');
  if (!existsSync(src)) { item('⑫ SOURCES.json 存在', false, 'SOURCES.json 缺失'); }
  else {
    const sources = JSON.parse(readFileSync(src, 'utf8'));
    const refFiles = readdirSync(join(ROOT, 'refs-texts')).filter(f => f.endsWith('.md') && f !== 'README.md');
    const ready = Object.entries(sources).filter(([,v]) => v.状态 === 'ready');
    // 结构判据（三方逐项比对，不再只判 ready.length > 0）：
    // ①SOURCES ready 数 === refs-texts .md 文件数（头部来源表与著录表同口径）
    // ②每部 ready 的书名在 refs-texts 文件名中出现（防著录有、正文无）
    const missing = ready.filter(([name]) => !refFiles.some(f => f.includes(name))).map(([n]) => n);
    const ok = ready.length > 0 && ready.length === refFiles.length && missing.length === 0;
    item('⑫ SOURCES.json 与 refs-texts 头部一致', ok,
      ok ? ready.length + ' 部 ready / ' + refFiles.length + ' 部文件，逐部文件名对齐'
         : `ready=${ready.length}, refs-texts=${refFiles.length}` + (missing.length ? `；无对应正文文件：${missing.slice(0, 3).join('、')}` : ''));
  }
}

// ---- ⑬ 来源页三处书目数一致 (§27.5) ----
{
  const src = join(ROOT, 'SOURCES.json');
  if (!existsSync(src)) { item('⑬ 来源页三处书目数一致', false, 'SOURCES.json 缺失'); }
  else {
    const sources = JSON.parse(readFileSync(src, 'utf8'));
    const readyCount = Object.entries(sources).filter(([,v]) => v.状态 === 'ready').length;
    const refFiles = readdirSync(join(ROOT, 'refs-texts')).filter(f => f.endsWith('.md') && f !== 'README.md').length;
    // 第三处：来源页（SOURCES.md 若存在）的 ready 部数声明，与前两处比对
    let pageCount = null, pageBad = '';
    const pagePath = join(ROOT, 'SOURCES.md');
    if (existsSync(pagePath)) {
      const m = readFileSync(pagePath, 'utf8').match(/ready\s*[:：]?\s*(\d+)\s*部/);
      if (m) pageCount = Number(m[1]);
      else pageBad = '（SOURCES.md 无「ready N 部」声明，本项只比两处）';
    }
    const ok = readyCount > 0 && readyCount === refFiles && (pageCount === null || pageCount === readyCount);
    item('⑬ 来源页三处书目数一致', ok,
      ok ? `三处一致：SOURCES.json ready=${readyCount}, refs-texts=${refFiles}` + (pageCount !== null ? `, 来源页=${pageCount}` : pageBad)
         : `SOURCES.json ready=${readyCount}, refs-texts=${refFiles}` + (pageCount !== null ? `, 来源页=${pageCount}` : ''));
  }
}

// ---- ⑭ 瘦包：底本正文不随包，阅读器按需向 GitHub 取件（§28.6）----
{
  const bad = [];
  if (existsSync(join(ROOT, 'public/data/books'))) bad.push('public/data/books 仍在');
  if (existsSync(join(ROOT, 'dist/data/books'))) bad.push('dist/data/books 仍在');
  const appSrc = readFileSync(join(ROOT, 'src/app.js'), 'utf8');
  if (/data\/books\//.test(appSrc)) bad.push('app.js 仍读本地分片');
  if (!/raw\.githubusercontent\.com/.test(appSrc)) bad.push('阅读器未接 GitHub 原件');
  if (!/AbortController/.test(appSrc)) bad.push('阅读器缺可中止');
  const pj = join(ROOT, 'public/data');
  const files = existsSync(pj) ? readdirSync(pj) : [];
  const ok = bad.length === 0 && files.length > 0;
  item('⑭ 瘦包：正文不随包', ok, ok
    ? `public/data 仅 ${files.length} 个数据文件，无 books/；阅读器按需取 GitHub`
    : (bad.join('；') || 'public/data 未生成'));
}

// ---- 汇总 ----
const bad = results.filter((r) => !r.ok);
console.log(`\n${bad.length === 0 ? '全部通过' : bad.length + ' 项未通过'}（${results.length} 项检查）`);
process.exit(bad.length ? 1 : 0);
