/**
 * tools/preflight.js —— 发布前自检（一条命令知全部状态）
 *
 * 九项：① 版本号单一真源一致 ② 网页版/小程序产物与源一致 ③ 小程序包体 ≤2MB
 *      ④ 全量测试断言通过 ⑤ 关键文件齐全 ⑥ 文档里的数字与实测一致 ⑦ 多端 appid/版本配置齐全
 *      ⑧ 三壳引用一致 ⑨ 文献引用可回溯（《书名·篇名》能在 refs-texts/ 底本里查到）
 *      ⑩ 跨模块结构不变量（星门神不重复、值符落值符宫、五行百分比合计 100 等）
 *      ⑪ 断语数据表逐子句可回溯 ⑫ 参考文献库头部块与结尾完整
 *      ⑪ 断语逐子句可回溯（紫微 168 格断语每一句都要在底本里原样查到）
 *      ⑬ 核心数字单一真源（README / EVIDENCE / DEPLOY 的引用、断语、底本与测试断言数必须等于实测）
 *
 * 大白话：文档最容易写「66 项断言」而实际变 98 项，所以这里把文档里的数字
 * 和真实跑出来的数字对一遍，对不上就报错。
 */

import { readFileSync, existsSync, statSync, readdirSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { execFileSync } from 'node:child_process';
import { build as buildMp } from './build-mp.js';
import { build as buildWeb } from './build-web.js';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const results = [];
function item(name, ok, detail) {
  results.push({ name, ok, detail });
  console.log(`${ok ? '✓' : '✗'} ${name} —— ${detail}`);
}

/** 从专项审计脚本的实际输出解析数字，避免文档再写死一份过期快照。 */
function auditNumbers(script) {
  try {
    const out = execFileSync(process.execPath, [join(ROOT, script)], { encoding: 'utf8' });
    return { ok: true, out };
  } catch (e) {
    return { ok: false, out: String((e.stdout || '') + (e.stderr || e.message || '')) };
  }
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
push('src/shells/mp-weixin/app.js', ver);
push('README.md', ver);
push('NOTICE', ver);
const verBad = verSources.filter((v) => !v.ok);
item('① 版本单一真源', verBad.length === 0, `${ver}，${verSources.length - verBad.length}/${verSources.length} 处一致${verBad.length ? '，异常：' + verBad.map((v) => v.file).join(',') : ''}`);

// ---- ② 产物一致 ----
const web = buildWeb({ check: true });
const mp = buildMp({ check: true });
item('② 产物与源一致', web.ok && mp.ok, `网页版 ${web.ok ? '一致' : '不一致'}；小程序 ${mp.ok ? '一致' : '不一致'}`);

// ---- ③ 包体 ----
item('③ 小程序包体', mp.total < 2 * 1024 * 1024, `${(mp.total / 1024).toFixed(1)}KB / 2048KB`);

// ---- ④ 测试 ----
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
item('④ 全量测试', testOk && assertFail === 0, `${assertCount} 项断言通过，${assertFail} 项失败`);

// 复用各专项脚本的真实输出，作为第 ⑬ 项文档数字的单一真源。
const citesAudit = auditNumbers('tools/check-cites.mjs');
const readingsAudit = auditNumbers('tools/check-readings.mjs');
const refsAudit = auditNumbers('tools/check-refs.mjs');
const citesN = citesAudit.out.match(/总引用\s*(\d+)\s*条｜有问题\s*(\d+)\s*条/);
const readingsN = readingsAudit.out.match(/——\s*(\d+)\s*格｜(\d+)\s*子句｜(\d+)\s*条回不到底本/);
const refsN = refsAudit.out.match(/——\s*(\d+)\s*部头部块一致/);
const facts = {
  cites: citesN ? Number(citesN[1]) : 0,
  citesBad: citesN ? Number(citesN[2]) : 1,
  readings: readingsN ? Number(readingsN[1]) : 0,
  clauses: readingsN ? Number(readingsN[2]) : 0,
  refs: refsN ? Number(refsN[1]) : 0,
  assertions: assertCount,
};

// ---- ⑤ 关键文件 ----
const KEY = [
  'LICENSE', 'NOTICE', 'README.md', 'README_EN.md', 'package.json',
  'index.html', 'manifest.webmanifest', 'offline.html', '404.html', 'static/sw.js',
  'core/calendar/astronomy.js', 'core/calendar/lunisolar.js', 'core/features/analyzer.js',
  'src/shells/mp-weixin/pages/index/index.wxml', 'src/shells/uniapp/pages/index/index.vue',
  'docs/CALIBER-NOTES.md', 'dist/mp-weixin/app.json',
  'docs/SITE-DESIGN.md', 'site/index.html', 'site/src/app.js', 'site/src/ui/boards.js',
];
const miss = KEY.filter((f) => !existsSync(join(ROOT, f)));
item('⑤ 关键文件齐全', miss.length === 0, miss.length ? `缺：${miss.join(', ')}` : `${KEY.length} 个关键文件均在`);

// ---- ⑥ 文档数字 = 实测 ----
// 千分位逗号（1,472）与徽章里的 URL 编码（1472%20assertions）都要先归一，
// 否则会把「1,472」读成「472」、把「%20assertions」读成「20 assertions」。
// ai-entry.test.js 是独立于全量测试的另一套计数（14 项），不在本节口径内，
// 因此用「全量」「合计」等限定词区分，只在紧邻这些词时报错。
const docFiles = ['README.md', 'README_EN.md', 'docs/CALIBER-NOTES.md', 'NOTICE'];
const claimPatterns = [
  /([\d,]+)\s*项断言/g,
  /([\d,]+)\s*assertions/g,
];
const docBad = [];
let claims = 0;
for (const f of docFiles) {
  const p = join(ROOT, f);
  if (!existsSync(p)) continue;
  // 去掉徽章行与 URL 编码，避免把 shields.io 的参数当成正文数字
  const txt = readFileSync(p, 'utf8')
    .split('\n')
    .filter((line) => !line.includes('img.shields.io'))
    .join('\n')
    .replace(/%20/g, ' ');
  for (const re of claimPatterns) {
    for (const mm of txt.matchAll(re)) {
      const raw = mm[1].replace(/,/g, '');
      // 前文若限定为某个具体测试文件，则不按全量口径校验
      const before = txt.slice(Math.max(0, mm.index - 60), mm.index);
      if (/test\.js[`)\s]*\(?\s*$/.test(before)) continue;
      claims++;
      if (Number(raw) !== assertCount) docBad.push(`${f} 写 ${mm[1]} 项`);
    }
  }
}
item('⑥ 文档数字与实测一致', docBad.length === 0, docBad.length ? docBad.join('；') : `${claims} 处断言数字均等于实测 ${assertCount}`);

// ---- ⑦ 多端配置 ⑧ 三壳引用 ----
const mpCfg = JSON.parse(readFileSync(join(ROOT, 'src/shells/mp-weixin/project.config.json'), 'utf8'));
const uniCfg = JSON.parse(readFileSync(join(ROOT, 'src/shells/uniapp/manifest.json'), 'utf8'));
const appidOk = /^wx[0-9a-f]{16}$/.test(mpCfg.appid) && uniCfg['mp-weixin'].appid === mpCfg.appid;
item('⑦ 多端配置', appidOk && uniCfg.versionName === ver, `appid ${mpCfg.appid}，小程序与 uni-app 一致；versionName ${uniCfg.versionName}`);

// ---- ⑧ 三壳一致 ----
// 三端共用同一套 core/shared，壳层只是手工写的薄壳：最容易出的事是壳引用了已删除的接口。
const uniCheck = await import('./build-uni.js').then((m) => m.check());
item('⑧ 三壳引用一致', uniCheck.ok, uniCheck.ok ? 'uni-app 壳导入与样式约束全部成立' : (uniCheck.problems || []).join('；'));

// ---- ⑬ 核心数字单一真源 ----
// 第 ⑥ 项只管断言数；这里把文献库规模、引用数、断语数也一并核对。
// 文档写成「255 条引用」「20 部底本」这类过期快照会误导复核者，必须拦住。
const numericDocs = ['README.md', 'README_EN.md', 'CHANGELOG.md', 'docs/DEPLOY.md', 'docs/EVIDENCE-MAP.md'];
const drift = [];
// CHANGELOG 会保留「312→493」这类历史阶段记录；只有没被明确标成旧值的数字才是当前态声明。
const isHistoricalClaim = (line) => /(?:→|->|曾一次查出|历史|旧值|was|previously)/i.test(line);
const expectClaim = (file, re, expected, label, beforeOk = () => true) => {
  const txt = readFileSync(join(ROOT, file), 'utf8')
    .split('\n')
    .filter((line) => !line.includes('img.shields.io')
      && !/^\s*>\s*`?(?:https?:\/\/|仓库描述)/.test(line)
      && !isHistoricalClaim(line))
    .join('\n');
  for (const match of txt.matchAll(re)) {
    const raw = String(match[1] ?? match[0]);
    const number = raw.match(/\d[\d,]*/)?.[0] ?? '0';
    // 用 match.index 取前文，避免被捕获组在整条匹配里的位置干扰。
    const before = txt.slice(Math.max(0, match.index - 80), match.index);
    if (!beforeOk(before)) continue;
    if (Number(number.replace(/,/g, '')) !== expected) drift.push(`${file} ${label} 写 ${number}，实测 ${expected}`);
  }
};
for (const file of numericDocs) {
  if (!existsSync(join(ROOT, file))) continue;
  expectClaim(file, /总引用\s*(\d+)\s*条/g, facts.cites, '引用数');
  expectClaim(file, /(\d+)\s*条引用/g, facts.cites, '引用数', (b) => !/曾一次查出/.test(b));
  expectClaim(file, /(\d+)\s*格\s*\/\s*\d+\s*子句/g, facts.readings, '断语格数');
  expectClaim(file, /(\d+)\s*格\s*\|\s*\d+\s*子句/g, facts.readings, '断语格数');
  expectClaim(file, /\d+\s*格\s*\/\s*(\d+)\s*子句/g, facts.clauses, '断语子句数');
  expectClaim(file, /\d+\s*格\s*\|\s*(\d+)\s*子句/g, facts.clauses, '断语子句数');
  expectClaim(file, /(\d+)\s*部底本/g, facts.refs, '底本数', (b) => !/库内\s*$/.test(b));
  expectClaim(file, /refs-texts\/\s*#\s*(\d+)\s*部/g, facts.refs, '底本数');
  expectClaim(file, /(\d+)\s*部公版古籍底本/g, facts.refs, '底本数');
  // 第 ⑥ 项专门核对断言数，这里不重复匹配千分位写法（1,472 会被上一版正则截成 472）。
  expectClaim(file, /(?<![\d,])\d{3,}\s*项断言/g, facts.assertions, '断言数', (b) => /(?:test|npm|合计|通过|全量|总计|\|\s*tests\/|#\s*)/i.test(b));
  expectClaim(file, /(?<![\d,])\d{3,}\s*assertions/g, facts.assertions, '断言数', (b) => /(?:test|npm|sum|total|full|合计|通过|tests\/)/i.test(b));
}
const auditsOk = citesAudit.ok && readingsAudit.ok && refsAudit.ok
  && facts.citesBad === 0 && facts.readings === 493 && facts.clauses === 791;
item('⑬ 核心数字单一真源', auditsOk && drift.length === 0,
  drift.length ? drift.slice(0, 8).join('；')
    : `引用 ${facts.cites}、断语 ${facts.readings} 格/${facts.clauses} 子句、底本 ${facts.refs} 部、断言 ${facts.assertions}，文档一致`);

// ---- ⑨ 文献引用可回溯 ----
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
item('⑨ 文献引用可回溯', citeOk, citeDetail.split('\n')[0]);

// ---- ⑩ 跨模块结构不变量 ----
// 口径对不对靠古籍（⑨ 管这个），但「这张盘立不立得住」可以机器验：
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
item('⑩ 结构不变量', invOk, invDetail.split('\n')[0]);

// ---- ⑪ 断语逐子句可回溯 ----
// 第 ⑨ 项查「篇名存在」，这一项查「内容原样」：断语数据表（紫微 168 格）每格按标点切子句，
// 逐条到底本正文里找；被润色过的句子仍然通顺、仍然像古文，只有回校能发现。
let rdOk = true;
let rdDetail = '';
try {
  rdDetail = execFileSync(process.execPath, [join(ROOT, 'tools/check-readings.mjs')], { encoding: 'utf8' }).trim();
} catch (e) {
  rdOk = false;
  rdDetail = String((e.stdout || e.message || '')).trim();
}
item('⑪ 断语可回溯', rdOk, rdDetail.split('\n')[0]);

// ---- ⑫ 参考文献库完整 ----
// 引用的前提是底本文件本身没有截断、头部元数据没走样：这里调 tools/check-refs.mjs。
let refsOk = true;
let refsDetail = '';
try {
  refsDetail = execFileSync(process.execPath, [join(ROOT, 'tools/check-refs.mjs')], { encoding: 'utf8' }).trim();
} catch (e) {
  refsOk = false;
  refsDetail = String((e.stdout || e.message || '')).trim();
}
item('⑫ 参考文献库完整', refsOk, refsDetail.split('\n')[0]);

// ---- 汇总 ----
const bad = results.filter((r) => !r.ok);
console.log(`\n${bad.length === 0 ? '全部通过' : bad.length + ' 项未通过'}（${results.length} 项检查）`);
process.exit(bad.length ? 1 : 0);
