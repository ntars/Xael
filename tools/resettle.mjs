#!/usr/bin/env node
/*
  resettle.mjs —— 残段归位：旧刻摊平的表册、分栏与卷内目录放回行界
  统一重排之后，库里还剩几段四十汉字以上一贯无点。认的是「内部无点」：旧刻常在行末留一句号，
  中间照样是一贯到底的墙。它们多半不是散文无点，而是旧刻的表册、分栏与卷内目录被摊平成一行；
  只有少数确实是连写的正文。分三种归法，共同的前提是原书文字照录不动：
  一个字不改、不删、不换序，只动字与字之间的空白与行。
  通篇无点的三部也入此门，但只认铁定的栅格——干支、月名、地支串、制表符撑着的，且行格须齐整（三分之二的行在十六字以内）才算表册；
  它们的句子仍归 retype 的引擎管，不在自家补的点上再断一遍，散文样的长行一律原样留着。

    表册   栏与栏之间的对齐空白读作换行，整块围进三反引号，阅读器按表册原样排印，一字一符不加。
    条目   空格里挨个站着的篇题名目，逐条分行，加行首记号，读作目录而不混进正文。
    连写   真的没有分隔线索的正文，交回 retype 的句读引擎补读点，并在著录里写明补了几段。

  --report 只打印改写，不写文件（默认）；--apply 落盘。--book=书名 只处理某一部。
  落盘前逐部比对改写前后的汉字序列：多一字少一字错一字都不写。
  著录的段数按部累计：分批再跑只把新数并进那一句，不另叠一句。
*/
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { punctuate, units } from './retype.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const DIR = path.join(ROOT, 'refs-texts');
const argv = process.argv.slice(2);
const APPLY = argv.includes('--apply');
const only = (argv.find((a) => a.startsWith('--book=')) || '').slice(7);

const HAN = /[㐀-䶿一-鿿豈-﫿]/g;
const MARK = /[，。、；：？！]/;
const WS = /[ \t\u3000]+/;
const DZ = '子丑寅卯辰巳午未申酉戌亥';
const GZS = '甲乙丙丁戊己庚辛壬癸';
const GZ = `[${GZS}][${DZ}]`;
/* 六爻卦册的栏目：每个卦块必经的字段名 */
const FIELD = ['占事', '卦名', '卦宫', '空亡', '缺爻'];

const hanSeq = (s) => (s.match(HAN) || []).join('');
/* 内部无点才算残段：旧刻常在行末留一句号，中间一贯到底，这种墙一样要归位 */
const internalMark = (s) => /[，。、；：？！]/.test(s.replace(/[，。、；：？！]+$/, ''));
const isBare = (s) => [...s.match(HAN) || ''].length > 40 && !internalMark(s) && !/^(#|\||-|\s*$|>|```)/.test(s);
const toks = (s) => s.split(WS).filter(Boolean);
const fence = (rows) => ['```', ...rows, '```'];

/* ---- 表册归法 ---- */
/* 卦册：两个以上字段名一起才认（单是篇题里带「空亡」二字不算），字段名处换行，字段间的对齐空白收成一格 */
function byFields(line) {
  const hit = FIELD.filter((f) => line.includes(f));
  if (hit.length < 2) return null;
  const rows = line.replace(new RegExp(`(?=${hit.join('|')})`, 'g'), '\n')
    .split('\n').map((s) => s.replace(WS, ' ').trim()).filter(Boolean);
  return rows.length > 2 ? fence(rows) : null;
}
/* 卦爻表：栏间用两个以上制表符隔开，栏内空格原样留着 */
function byColumns(line) {
  if (!/\t\t/.test(line)) return null;
  const rows = line.split(/\t{2,}/).map((s) => s.replace(/^[ \t\u3000]+|[ \t\u3000]+$/g, '')).filter(Boolean);
  return rows.length >= 3 ? fence(rows) : null;
}
/* 月表：地支或月名领起一段，段内条目一格一个，每行排四条，栏内不加一符 */
function byMonthGrid(line) {
  const lead = new RegExp(`[${DZ}]\t`, 'g');
  if ((line.match(lead) || []).length < 1) return null;
  const rows = [];
  for (const seg of line.replace(new RegExp(`(?=[${DZ}]\t|十[一二月]|[正二三四五六七八九]月)`, 'g'), '\n').split('\n')) {
    const ts = toks(seg);
    if (!ts.length) continue;
    rows.push(ts[0]);
    for (let i = 1; i < ts.length; i += 4) rows.push(ts.slice(i, i + 4).join('　'));
  }
  return rows.length >= 3 ? fence(rows) : null;
}
/* 月将：一行里挨着站的正月二月……按月名断行，月名与它领的干支不许拆开 */
function byMonths(line) {
  const t = line.trim();
  if (!/(正月|二月)/.test(t)) return null;
  const cuts = [0];
  const rx = /(?:十[一二]|正|[一二三四五六七八九])月/g;
  let m;
  while ((m = rx.exec(t))) cuts.push(m.index);
  cuts.push(t.length);
  const rows = [];
  for (let i = 0; i + 1 < cuts.length; i++) {
    const s = t.slice(cuts[i], cuts[i + 1]).trim();
    if (s) rows.push(s);
  }
  return rows.length >= 6 ? fence(rows) : null;
}
/* 神煞值日表：一连地支是值，值尽处即一行将尽，下一行的名目从值后第一个非地支字起 */
const BZ = '子丑寅卯辰巳午未申酉戌亥';
function byBranchRows(line) {
  const t = line.trim();
  const cuts = [];
  let run = 0, peak = 0;
  for (let i = 0; i < t.length; i++) {
    const c = t[i];
    if (BZ.indexOf(c) >= 0) { run++; if (run > peak) peak = run; continue; }
    if (/[ \t\u3000]/.test(c)) continue;
    if (run >= 4) cuts.push(i);
    run = 0;
  }
  if (peak < 6 || cuts.length < 2) return null;
  const rows = [t.slice(0, cuts[0])];
  for (let i = 0; i + 1 < cuts.length; i++) rows.push(t.slice(cuts[i], cuts[i + 1]));
  rows.push(t.slice(cuts[cuts.length - 1]));
  const out = rows.map((s) => s.replace(WS, ' ').trim()).filter(Boolean);
  return out.length >= 3 ? fence(out) : null;
}
/* 旬空表：甲X旬中是一组的起头，挨着站也要分开 */
function byXun(line) {
  const t = line.trim();
  const rx = new RegExp(`[${GZS}][${BZ}]旬`, 'g');
  const cuts = [];
  let m;
  while ((m = rx.exec(t)) && m.index < t.length) cuts.push(m.index);
  if (cuts.length < 3) return null;
  const rows = [];
  let from = 0;
  for (const c of cuts) { rows.push(t.slice(from, c)); from = c; }
  rows.push(t.slice(from));
  const out = rows.map((s) => s.replace(WS, ' ').trim()).filter(Boolean);
  return out.length >= 3 ? fence(out) : null;
}
/* 六十甲子密排表：一格干支一格星名 */
function byGanzhi(line) {
  const rows = line.split(new RegExp(`(?=${GZ})`)).map((s) => s.trim()).filter(Boolean);
  return rows.length >= 10 && rows.every((r) => r.length <= 12) ? fence(rows) : null;
}
/* 方位表：领词一带就是数格地支，纯汉字连排无空白可依据，只在领词前分行 */
const LEADW = ['皇恩', '圣心', '进爵'];
function byLeadWords(line) {
  if (/[\s\t]/.test(line.trim())) return null;
  const n = LEADW.reduce((a, w) => a + (line.split(w).length - 1), 0);
  if (n < 2) return null;
  const rows = line.replace(new RegExp(`(?=${LEADW.join('|')})`, 'g'), '\n').split('\n').map((s) => s.trim()).filter(Boolean);
  return rows.length >= 2 ? fence(rows) : null;
}
/* 行名对串值的密排表（年运／年孤／月位一类）：一名一值配成一行 */
function byPairGrid(line) {
  const ts = toks(line);
  if (ts.length < 6 || ts.length % 2) return null;
  const V = /^[东南西北子丑寅卯辰巳午未申酉戌亥甲乙丙丁戊己庚辛壬癸]+$/;
  const rows = [];
  for (let i = 0; i + 1 < ts.length; i += 2) {
    if (!/^[一-鿿]{2,3}$/.test(ts[i]) || !V.test(ts[i + 1])) return null;
    rows.push(`${ts[i]}　${ts[i + 1]}`);
  }
  return rows.length >= 3 ? fence(rows) : null;
}
/* 年月日时运转表：行名是「年运／月虚」一类两字格，栏界在原文里丢了，按行名找回 */
function byRingTable(line) {
  const t = line.trim();
  const cuts = [];
  const rx = /(?:年|月|日|时)(?:运|孤|虚|位|德|合)/g;
  let m;
  while ((m = rx.exec(t))) cuts.push(m.index);
  if (cuts.length < 3) return null;
  const rows = [];
  let from = 0;
  for (const c of cuts) { rows.push(t.slice(from, c)); from = c; }
  rows.push(t.slice(from));
  const out = rows.map((s) => s.replace(WS, ' ').trim()).filter(Boolean);
  return out.length >= 3 ? fence(out) : null;
}
/* 篇题带序数：「第X问」在前还是在后，分法不同，认出来才断得准 */
function byOrdinal(line) {
  const pre = (line.match(/第[一二三四五六七八九十]+问/g) || []).length;
  const post = (line.match(/第[一二三四五六七八九十]+/g) || []).length;
  if (!pre && post < 3) return null;
  let rows;
  if (pre >= 2) rows = line.split(/(?=第[一二三四五六七八九十]+问|计答)/);
  else {                                    /* 序数缀在篇题之后：取每个序数的收笔处断行，别让「第十一」断在「第十」后面 */
    const cuts = [0];
    const rx = /第[一二三四五六七八九十]+/g;
    let m;
    while ((m = rx.exec(line))) cuts.push(m.index + m[0].length);
    rows = [];
    for (let i = 0; i + 1 < cuts.length; i++) rows.push(line.slice(cuts[i], cuts[i + 1]));
    rows.push(line.slice(cuts[cuts.length - 1]));
  }
  rows = rows.map((s) => s.replace(WS, ' ').trim()).filter(Boolean);
  return rows.length >= 3 ? rows.map((t) => `- ${t}`) : null;
}
/* 方位盘：一行里数段，每段以干支或六神领起 */
function byPlate(line) {
  if ((line.match(/\t/g) || []).length < 4) return null;
  const rows = line.split(/[\t\u3000]{2,}|[ ]{3,}/).map((s) => s.trim()).filter(Boolean);
  return rows.length >= 4 ? fence(rows) : null;
}
/* 紫微诸星：属某五行、化某星、为某宫主，一条一星 */
const ZWSTAR = ['紫微', '天机', '太阳', '武曲', '天同', '廉贞', '廉真', '天府', '太阴', '贪狼', '巨门', '天相', '天梁', '七杀', '破军', '文昌', '文曲', '左辅', '右弼', '天魁', '天钺', '禄存', '擎羊', '陀罗', '火星', '铃星', '地空', '地劫', '天马'];
function byStar(line) {
  const t = line.trim();
  const cuts = [];
  const rx = new RegExp(`(?:${ZWSTAR.join('|')})(?=属)`, 'g');   /* 只认「某星属某五行」的起式：星名在句中作宾语的断不得 */
  let m;
  while ((m = rx.exec(t))) cuts.push(m.index);
  if (cuts.length < 2) return null;
  const rows = [];
  let from = 0;
  for (const c of cuts) { rows.push(t.slice(from, c).trim()); from = c; }
  rows.push(t.slice(from).trim());
  return rows.filter(Boolean).length >= 2 ? fence(rows.filter(Boolean)) : null;
}
/* 十等论一类：一条一个「如……主……」，只在「如」起句处分 */
function byRu(line) {
  const t = line.trim();
  const cuts = [];
  const rx = /如/g;
  let m;
  while ((m = rx.exec(t))) if (m.index > 0 && !/\s/.test(t[m.index - 1])) cuts.push(m.index);
  if (cuts.length < 3) return null;
  const rows = [];
  let from = 0;
  for (const c of cuts) { rows.push(t.slice(from, c)); from = c; }
  rows.push(t.slice(from));
  return fence(rows.map((s) => s.replace(WS, ' ').trim()).filter(Boolean));
}
/* 十等论一类：底本把条题挤在上条正文的尾巴上，行界仍在，照「论」与「如」分行即可，不补一符 */
function byTenLei(line) {
  const t = line.trim();
  if ((t.match(/论\s+/g) || []).length < 2) return null;
  const rows = t.replace(/论\s+/g, '论\n').replace(/(?=如)/g, '\n').split('\n').map((s) => s.trim()).filter(Boolean);
  return rows.length >= 4 ? rows.map((s) => `- ${s}`) : null;
}
/* ---- 条目归法：空格里挨个站着的短名目 ---- */
const YAO = /[′″]|(兄弟|妻财|官鬼|父母|子孙)[金木水火土]/;
function byItems(line) {
  const ts = toks(line);
  if (ts.length < 6) return null;
  const long = ts.filter((t) => [...t].length > 12).length;
  const short = ts.filter((t) => [...t].length < 3).length;
  if (ts.some((t) => YAO.test(t))) return null;            /* 卦爻纳甲是表册，不是名目 */
  if (ts.some((t) => [...t].length > 16)) return null;      /* 名目里混进一条长文，就不是目录，交回后面的归法 */
  if (long * 4 > ts.length || short * 2 > ts.length) return null;
  return ts.map((t) => `- ${t}`);
}
/* 兜底分行：空格分得开、每格又不长的，照格分行围进表册，一格一符不加 */
function byRows(line) {
  const ts = toks(line);
  if (ts.length < 4 || ts.some((t) => [...t].length > 32)) return null;
  /* 长格至多一处：那是注文或篇题挨着栅格站着；多过一处便是一段散文，围进表册反成硬行 */
  if (ts.filter((t) => [...t].length > 16).length > 1) return null;
  return fence(ts);
}
/* ---- 连写归法：交回句读引擎；栏界空白读作停顿，与无点本同一口径 ---- */
function byPunctuate(line) {
  const ps = units(punctuate(line.trim().replace(/[ \t\u3000]{2,}/g, '　')), 160).filter(Boolean);
  return ps.length ? { kind: 'p', lines: ps } : null;
}

/* 无点本只认铁定的栅格：栏界靠干支、月名、地支串或制表符撑着的才算；
   「如……」一类的注文与目录是散文，围进表册反成假栅格，句读仍交 retype 补 */
const GRID = [byMonths, byGanzhi, byBranchRows, byXun, byRingTable, byPairGrid, byLeadWords, byColumns, byMonthGrid, byPlate];
/* 栅格该行格齐整：三分之二的行在十六字以内才算表册。无点本的散文里地支自成一串，
   照栏界一断就把句子切断了，行格长短不一即是散文，不收进门 */
const gridLike = (lines) => {
  const rows = lines.filter((l) => l !== '```');
  return rows.length >= 3 && rows.filter((r) => [...r].length <= 16).length * 3 >= rows.length * 2;
};
function settle(line, tablesOnly) {
  const t = line.trim();
  const tries = tablesOnly ? GRID : [byMonths, byGanzhi, byBranchRows, byXun, byRingTable, byPairGrid, byOrdinal, byStar, byRu, byTenLei, byFields, byItems, byColumns, byMonthGrid, byLeadWords, byPlate, byRows, byPunctuate];
  for (const fn of tries) {
    const r = fn(t);
    if (r && tablesOnly && Array.isArray(r) && r[0] === '```' && !gridLike(r)) continue;
    if (r) return r;
  }
  return null;
}

/* ---- 著录：补读点的部要把口径写准，只归位表册的部记一句 ---- */
const CN = '零一二三四五六七八九';
/* 著录是文言口径，数目也照汉字写 */
function cn(n) {
  if (n < 10) return CN[n];
  if (n < 20) return '十' + (n % 10 ? CN[n % 10] : '');
  return CN[Math.floor(n / 10)] + '十' + (n % 10 ? CN[n % 10] : '');
}
function num(s) {
  if (!s) return 0;
  const i = s.indexOf('十');
  if (i < 0) return CN.indexOf(s[0]);
  const tens = i === 0 ? 1 : CN.indexOf(s[i - 1]);
  return tens * 10 + (i + 1 < s.length ? CN.indexOf(s[i + 1]) : 0);
}
function amendHead(src, stat) {
  const cut = src.indexOf('\n---\n');
  let head = src.slice(0, cut);
  const rest = src.slice(cut);
  const how = '本版标点系整理者按虚词、干支、表册与篇题线索补入';
  /* 归位可以分批跑：先取回上一批的数目，与本次并进同一句著录，不叠两句 */
  const was = head.match(/残段归位([零一二三四五六七八九十]+)段（([^）]*)）/);
  const prev = { n: was ? num(was[1]) : 0, t: 0, i: 0, p: 0 };
  if (was) {
    const g = (k) => num((was[2].match(new RegExp(k + '([零一二三四五六七八九十]+)')) || [])[1]);
    prev.t = g('表册'); prev.i = g('条目'); prev.p = g('连写补读');
  }
  const sum = { n: prev.n + stat.n, t: prev.t + stat.t, i: prev.i + stat.i, p: prev.p + stat.p };
  if (sum.p) {
    head = head.replace(/^- 底本句读：(.+)$/m, (m, v) =>
      `- 底本句读：底本通篇带旧点，惟${cn(sum.p)}段歌诀正文旧刻无点（整理者按虚词、干支与篇题线索补入句读，详见整理说明），${v.includes('未增改一标点') || v.includes('馀皆照旧') ? '除上述无点段外' : ''}馀皆照旧，本版未增改一标点。`);
  }
  if (sum.n) {
    const parts = [];
    if (sum.t) parts.push(`表册${cn(sum.t)}`);
    if (sum.i) parts.push(`条目${cn(sum.i)}`);
    if (sum.p) parts.push(`连写补读${cn(sum.p)}`);
    head = head.replace(/^- 整理说明：(.+)$/m, (m, v) => {
      let t = v.replace(/残段归位[\s\S]*$/, '').replace(/惟[零一二三四五六七八九十]+段旧刻无点系整理者补读/, '本版未增改一标点');
      if (sum.p) t = t.replace('底本自带句读，本版未增改一标点', `底本自带句读，惟${cn(sum.p)}段旧刻无点系整理者补读`);
      return `- 整理说明：${t.replace(/\s+$/, '')}残段归位${cn(sum.n)}段（${parts.join('、')}）：表册按栏界分行、卷内目录逐条分行，都只动行与空白，字与序未改${sum.p ? `；补读之处与无点本同例，${how}` : ''}。`;
    });
  }
  return head + rest;
}

/* ---- 主循环 ---- */
const report = [];
const bare = [];
let bad = 0;
for (const f of fs.readdirSync(DIR).filter((n) => n.endsWith('.md') && n !== 'README.md').sort()) {
  const book = f.replace(/^《/, '').replace(/》.*$/, '');
  if (only && !book.includes(only)) continue;
  const raw = fs.readFileSync(path.join(DIR, f), 'utf8');
  const cut = raw.indexOf('\n---\n');
  /* 无点本的句读出自 retype 的引擎，此门不再替它补点；只把它丢了栏界的栅格找回来 */
  const tablesOnly = /^- 底本句读：底本通篇无点/m.test(raw.slice(0, cut));
  if (tablesOnly) bare.push(book);
  const pre = raw.slice(0, cut + 5);
  const bodyLines = raw.slice(cut + 5).split('\n');
  const stat = { n: 0, t: 0, i: 0, p: 0 };
  const out = [];
  let inFence = false;
  for (const line of bodyLines) {
    if (/^```/.test(line)) { inFence = !inFence; out.push(line); continue; }
    if (inFence || !isBare(line)) { out.push(line); continue; }
    const r = settle(line, tablesOnly);
    if (!r) { out.push(line); report.push({ book, keep: line }); continue; }
    const lines = r.lines || r;
    stat.n++;
    if (r.kind === 'p') stat.p++;
    else if (lines[0] === '```') stat.t++;
    else stat.i++;
    out.push(...lines);
    report.push({ book, from: line, to: lines, punct: r.kind === 'p' });
  }
  const before = hanSeq(bodyLines.join('\n'));
  const after = hanSeq(out.join('\n'));
  if (before !== after) {
    let i = 0;
    while (i < before.length && before[i] === after[i]) i++;
    console.log(`!! ${book} 汉字序列不合于第 ${i} 字：前「${before.slice(Math.max(0, i - 12), i + 12)}」后「${after.slice(Math.max(0, i - 12), i + 12)}」，本部落盘中止`);
    bad++;
    continue;
  }
  if (APPLY && stat.n) fs.writeFileSync(path.join(DIR, f), amendHead(pre + out.join('\n'), stat));
  if (stat.n) report.push({ book, stat, applied: !!APPLY });
}

/* ---- 打印 ---- */
if (bare.length) console.log(`无点本只归栅格，不替它补点，句读仍归 retype 管：${bare.join('、')}`);
let last = '';
for (const r of report) {
  if (r.stat) { console.log(`\n== ${r.book}：归位 ${r.stat.n}（表册 ${r.stat.t}，条目 ${r.stat.i}，补读 ${r.stat.p}）${r.applied ? '已落盘' : '仅报告'}`); continue; }
  if (r.keep) { console.log(`\n-- ${r.book} 未归类，原样留着：${r.keep.slice(0, 60)}`); continue; }
  if (r.book !== last) { console.log(`\n### ${r.book}`); last = r.book; }
  console.log(`\n[改] ${r.from.slice(0, 70)}${r.from.length > 70 ? ' …' : ''}`);
  for (const l of r.to.slice(0, 10)) console.log(`    ${l.slice(0, 80)}${l.length > 80 ? ' …' : ''}`);
  if (r.to.length > 10) console.log(`    …共 ${r.to.length} 行`);
}
if (bad) process.exitCode = 1;
