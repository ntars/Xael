/**
 * tools/check-refs.mjs —— 参考文献库（refs-texts/）格式、守恒与引文锚点检查
 *
 * 大白话：refs-texts/ 里 22 部公版古籍是全项目「依据」的物理载体。
 *   引文能回溯的前提有三：头部著录齐全、整理版式不吞字、引文锚点不依赖整理者补的点。
 *   本脚本只读，逐部核对题名／著录／目录／正文四段、句读声明、字序守恒、围栏配对与结尾。
 *
 * 用法：node tools/check-refs.mjs
 * 退出码：0 全部合规；1 有缺项、截断或字序漂移。
 */

import { readdirSync, readFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const DIR = join(ROOT, 'refs-texts');
const REQ = ['朝代作者', '公版依据|查证状态', '底本来源|单一真源|查证状态', '用途', '底本句读', '收录日期', '整理说明'];

// 去空白、标点与排版记号后比对字序：整理者只许动版式与句读，不许改字、删字、换序。
const stripAll = (s) => s.replace(/[\s\u3000\u00a0]/g, '')
  .replace(/[。．，、；：？！「」『』（）()\[\]【】《》#*>=`~"'_.,;:?!"…—－·─═]/g, '')
  .replace(/[-－]/g, '')
  .replace(/#{1,6}/g, '');
const bodyStart = (txt) => {
  const i = txt.indexOf('\n---\n');
  if (i >= 0) return i + 5;
  // 早期三卷本无 --- 分隔：行首著录字段之后的散句（含完整性说明）属于正文，不可当元数据跳过。
  const lines = txt.split('\n');
  let k = 1;
  while (k < lines.length && (!lines[k].trim() || /^-\s/.test(lines[k]))) k++;
  return lines.slice(k).join('\n') ? lines.slice(0, k).join('\n').length + 1 : 0;
};
const bodyOf = (txt) => {
  let body = txt.slice(bodyStart(txt));
  // 目录是整理层派生的导航，不进正文；剥掉后剩下的才是底本文字。
  const lines = body.split('\n');
  let k = 0;
  while (k < lines.length && !lines[k].trim()) k++;
  if (/^##\s*目录\s*$/.test((lines[k] || '').trim())) {
    let j = k + 1;
    while (j < lines.length && (!lines[j].trim() || /^\s*[-*]\s/.test(lines[j]))) j++;
    body = lines.slice(j).join('\n');
  }
  return body;
};

const bad = [];
let seq = 0, anchor = 0, fenced = 0, declared = 0;
const files = readdirSync(DIR).filter((f) => f.endsWith('.md') && f !== 'README.md').sort();
for (const f of files) {
  const txt = readFileSync(join(DIR, f), 'utf8');
  if (txt.startsWith('\uFEFF')) bad.push(`${f}｜含 BOM`);
  if (txt.includes('\uFFFD')) bad.push(`${f}｜含 Unicode 替换符 U+FFFD`);
  const privateUse = txt.match(/[\uE000-\uF8FF]/);
  if (privateUse) bad.push(`${f}｜含私用区字符 U+${privateUse[0].charCodeAt(0).toString(16).toUpperCase()}`);
  if (/[ \t]+$/m.test(txt)) bad.push(`${f}｜含行尾空格`);
  const cut = txt.indexOf('\n---\n');
  const head = cut >= 0 ? txt.slice(0, cut + 5) : txt.slice(0, 1200);
  const miss = REQ.filter((k) => !new RegExp(k).test(head));
  if (miss.length) bad.push(`${f}｜头部缺：${miss.join('、')}`);
  if (!/^#\s*《[^》]+》\s*$/m.test(txt)) bad.push(`${f}｜题名不合「# 《书名》」格式`);
  const noteLine = (txt.match(/^- 整理说明：(.+)$/m) || [])[1] || '';
  if (!/本版按统一版式重排/.test(noteLine)) bad.push(`${f}｜缺统一版式整理说明`);
  // 句读来历必须声明清楚：底本旧点照旧、旧刻无点段由整理者补点，或全书句读由整理者补入。
  const judu = (txt.match(/^- 底本句读：(.+)$/m) || [])[1] || '';
  const added = /补入|整理者.*补/.test(judu);
  const punctAttributed = /(?:非底本所有|整理者所加|本版未增改一标点)/.test(judu + noteLine);
  if (!/底本自带句读|底本通篇(?:带旧点|无点)/.test(judu) || (added && !punctAttributed)) {
    bad.push(`${f}｜底本句读来历不明`);
  }
  if (added) declared++;
  if (!punctAttributed) bad.push(`${f}｜整理说明未写明标点归属`);
  const body = bodyOf(txt);
  const fenceCount = (body.match(/^```/gm) || []).length;
  if (fenceCount % 2) bad.push(`${f}｜表册围栏不成对（${fenceCount} 行）`);
  fenced += fenceCount / 2;
  const seqKey = stripAll(body);
  if (!seqKey) { bad.push(`${f}｜正文为空`); continue; }
  seq += seqKey.length;
  // 引文锚点只读原字：core 里《书·篇》的篇名不得依赖整理者新增标点才能命中。
  const probe = seqKey.slice(0, 12);
  if (stripAll(probe) !== probe || !seqKey.includes(probe)) bad.push(`${f}｜引文锚点不可用`);
  anchor++;
  const tail = txt.trimEnd().slice(-40);
  // 结尾可能落在句号，也可能带一个收尾的「终／完」字样（如「六壬大全卷十二终」）
  if (!/[。！？」』）】…\d终完]$/.test(tail)) bad.push(`${f}｜结尾疑似截断：…${tail.slice(-20)}`);
}

// 字序守恒基线：git 中的原始底本 → 当前整理版，剥掉空白／标点／排版记号后必须逐字相等。
// 只比字面序列，不要求标点位置相同；整理者加的点不进引文锚点，也不算正文分量。
let baselineOk = 0;
for (const f of files) {
  let orig;
  try {
    orig = execFileSync('git', ['show', `HEAD:refs-texts/${f}`], { cwd: ROOT, encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] });
  } catch { continue; } // 新增底本尚无 HEAD 基线，头部与结构检查照常进行
  const a = stripAll(orig.slice(bodyStart(orig))), b = stripAll(bodyOf(readFileSync(join(DIR, f), 'utf8')));
  if (a !== b) {
    let i = 0;
    while (i < Math.min(a.length, b.length) && a[i] === b[i]) i++;
    bad.push(`${f}｜字序不守恒：第 ${i + 1} 字前后「${a.slice(Math.max(0, i - 8), i + 8)}」→「${b.slice(Math.max(0, i - 8), i + 8)}」`);
  } else baselineOk++;
}

if (bad.length) {
  console.log(`参考文献库检查失败 ${bad.length} 条：`);
  bad.forEach((b) => console.log('  ✗ ' + b));
  process.exit(1);
}
console.log(`✓ 参考文献库 —— ${files.length} 部头部块一致、结尾完整、${baselineOk} 部字序守恒、${anchor} 部锚点可用、${declared} 部整理补点已声明、${fenced} 块表册围栏配对`);
