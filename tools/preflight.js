/**
 * tools/preflight.js —— 发布前十项自检（一条命令知全部状态）
 *
 * 九项：① 版本号单一真源一致 ② 网页版产物与源一致 ③ 全量测试断言通过
 *      ④ 关键文件齐全 ⑤ 文档里的数字与实测一致
 *      ⑥ 文献引用可回溯（《书名·篇名》能在 refs-texts/ 底本里查到）
 *      ⑦ 跨模块结构不变量（星门神不重复、值符落值符宫、五行百分比合计 100 等）
 *      ⑧ 断语数据表逐子句可回溯 ⑨ 参考文献库头部块与结尾完整
 *
 * 大白话：文档最容易写「66 项断言」而实际变 98 项，所以这里把文档里的数字
 * 和真实跑出来的数字对一遍，对不上就报错。
 */

import { readFileSync, existsSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { execFileSync } from 'node:child_process';
import { build as buildWeb } from './build-web.js';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const results = [];
function item(name, ok, detail) {
  results.push({ name, ok, detail });
  console.log(`${ok ? '✓' : '✗'} ${name} —— ${detail}`);
}

// ---- ① 版本 ----
const pkg = JSON.parse(readFileSync(join(ROOT, 'package.json'), 'utf8'));
const ver = pkg.version;
const verSources = [];
const push = (file, needle) => {
  const p = join(ROOT, file);
  if (!existsSync(p)) return verSources.push({ file, ok: false, why: '文件不存在' });
  const txt = readFileSync(p, 'utf8');
  verSources.push({ file, ok: txt.includes(ver), why: txt.includes(ver) ? 'ok' : `未出现 ${ver}` });
};
push('package.json', ver);
push('src/core/common/constants.js', ver);
push('index.html', ver);
push('src/shells/pwa/index.html', ver);
push('manifest.webmanifest', ver);
push('src/shells/pwa/manifest.webmanifest', ver);
push('README.md', ver);
push('NOTICE', ver);
const verBad = verSources.filter((v) => !v.ok);
item('① 版本单一真源', verBad.length === 0, `${ver}，${verSources.length - verBad.length}/${verSources.length} 处一致${verBad.length ? '，异常：' + verBad.map((v) => v.file).join(',') : ''}`);

// ---- ② 产物一致 ----
const web = buildWeb({ check: true });
item('② 产物与源一致', web.ok, `网页版 ${web.ok ? '一致' : '不一致'}`);

// ---- ③ 测试 ----
let testOut = '';
let testOk = false;
try {
  testOut = execFileSync(process.execPath, [join(ROOT, 'tests', 'run.js')], { encoding: 'utf8' });
  testOk = true;
} catch (e) {
  testOut = (e.stdout || '') + (e.stderr || '');
}
const m = testOut.match(/合计 通过 (\d+) 项，失败 (\d+) 项/);
const assertCount = m ? Number(m[1]) : 0;
const assertFail = m ? Number(m[2]) : 1;
item('③ 全量测试', testOk && assertFail === 0, `${assertCount} 项断言通过，${assertFail} 项失败`);

// ---- ④ 关键文件 ----
const KEY = [
  'LICENSE', 'NOTICE', 'README.md', 'README_EN.md', 'package.json',
  'index.html', 'manifest.webmanifest', 'offline.html', '404.html', 'static/sw.js',
  'core/calendar/astronomy.js', 'core/calendar/lunisolar.js', 'core/features/analyzer.js',
    'docs/CALIBER-NOTES.md',
];
const miss = KEY.filter((f) => !existsSync(join(ROOT, f)));
item('④ 关键文件齐全', miss.length === 0, miss.length ? `缺：${miss.join(', ')}` : `${KEY.length} 个关键文件均在`);

// ---- ⑤ 文档数字 = 实测 ----
const docFiles = ['README.md', 'README.en.md', 'docs/CALIBER-NOTES.md', 'NOTICE'];
/* 断言数写成「1,484」是常事：千分位要一起认，否则比的是「484」对「1484」，门禁自己数错。 */
const claimPatterns = [
  /(\d[\d,]*)\s*项断言/g,
  /(\d[\d,]*)\s*assertions/g,
];
const docBad = [];
let claims = 0;
for (const f of docFiles) {
  const p = join(ROOT, f);
  if (!existsSync(p)) continue;
  /* 徽章 URL 里的「%20」是空格的转义，不是「20 assertions」这条断言数：先还原再比数，否则门禁自己看错数 */
  const txt = readFileSync(p, 'utf8').replace(/%20/g, ' ');
  for (const re of claimPatterns) {
    for (const mm of txt.matchAll(re)) {
      claims++;
      if (Number(mm[1].replace(/,/g, '')) !== assertCount) docBad.push(`${f} 写 ${mm[1]} 项`);
    }
  }
}
item('⑤ 文档数字与实测一致', docBad.length === 0, docBad.length ? docBad.join('；') : `${claims} 处断言数字均等于实测 ${assertCount}`);

// ---- ⑥ 文献引用可回溯 ----
// 算法口径必须能回溯到公版底本：这里调 tools/check-cites.mjs，
// 它把 src/core 下每条《书名·篇名》拿到 refs-texts/ 正文里查，查不到即失败。
let citeOk = true;
let citeDetail = '';
try {
  citeDetail = execFileSync(process.execPath, [join(ROOT, 'tools/check-cites.mjs')], { encoding: 'utf8' }).trim();
} catch (e) {
  citeOk = false;
  citeDetail = String((e.stdout || e.message || '')).trim();
}
item('⑥ 文献引用可回溯', citeOk, citeDetail.split('\n')[0]);

// ---- ⑦ 跨模块结构不变量 ----
// 口径对不对靠古籍（⑥ 管这个），但「这张盘立不立得住」可以机器验：
// 九星该一宫一颗、值符该落在值符宫、十二宫名不能重复、五行百分比该合计 100……
// 这类损坏不会让输出变形，只会让它「看着像模像样地错」，所以单独兜一层。
let invOk = true;
let invDetail = '';
try {
  invDetail = execFileSync(process.execPath, [join(ROOT, 'tools/audit-invariants.mjs')], { encoding: 'utf8' }).trim();
} catch (e) {
  invOk = false;
  invDetail = String((e.stdout || e.message || '')).trim();
}
item('⑦ 结构不变量', invOk, invDetail.split('\n')[0]);

// ---- ⑧ 断语逐子句可回溯 ----
// 第 ⑥ 项查「篇名存在」，这一项查「内容原样」：断语数据表（紫微 168 格）每格按标点切子句，
// 逐条到底本正文里找；被润色过的句子仍然通顺、仍然像古文，只有回校能发现。
let rdOk = true;
let rdDetail = '';
try {
  rdDetail = execFileSync(process.execPath, [join(ROOT, 'tools/check-readings.mjs')], { encoding: 'utf8' }).trim();
} catch (e) {
  rdOk = false;
  rdDetail = String((e.stdout || e.message || '')).trim();
}
item('⑧ 断语可回溯', rdOk, rdDetail.split('\n')[0]);

// ---- ⑨ 参考文献库完整 ----
// 引用的前提是底本文件本身没有截断、头部元数据没走样：这里调 tools/check-refs.mjs。
let refsOk = true;
let refsDetail = '';
try {
  refsDetail = execFileSync(process.execPath, [join(ROOT, 'tools/check-refs.mjs')], { encoding: 'utf8' }).trim();
} catch (e) {
  refsOk = false;
  refsDetail = String((e.stdout || e.message || '')).trim();
}
item('⑨ 参考文献库完整', refsOk, refsDetail.split('\n')[0]);

// ---- 汇总 ----
const bad = results.filter((r) => !r.ok);
console.log(`\n${bad.length === 0 ? '全部通过' : bad.length + ' 项未通过'}（${results.length} 项检查）`);
process.exit(bad.length ? 1 : 0);
