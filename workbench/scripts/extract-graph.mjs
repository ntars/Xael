#!/usr/bin/env node
/**
 * workbench/scripts/extract-graph.mjs —— 文献⇄算法引用图谱提取（数据管线尖峰）
 *
 * 目标：验证「每项功能的《书·篇》出处 → 定位到 refs-texts 底本原文 → 摘出该段」
 *   能否在真实、结构异构的四库照录文本上跑通。这是本次作品命脉功能的地基。
 *
 * 复用 tools/check-cites.mjs 的同款归一逻辑（norm / uni / ALIAS），保证口径一致。
 * 只读：不联网、不改内核、不写底本。
 */

import { readFileSync, readdirSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..', '..');

/* ---- 归一与异体字（与 check-cites 逐字一致） ---- */
const norm = (s) => s.replace(/[\s\u3000\u00a0]+/g, '');
const VARIANT = {
  嵗: '岁', 歲: '岁', 巻: '卷', 艶: '艳', 艷: '艳', 徳: '德', 黒: '黑', 剋: '克',
  隂: '阴', 陽: '阳', 録: '录', 錄: '录', 祿: '禄',
  為: '为', 與: '与', 萬: '万', 門: '门', 寶: '宝', 鑒: '鉴',
  經: '经', 論: '论', 書: '书', 時: '时', 傳: '传', 註: '注', 釋: '释',
  總: '总', 統: '统', 紀: '纪', 協: '协', 卷: '卷', 第: '第',
};
const uni = (s) => s.replace(/[\u3400-\u9fff]/g, (c) => VARIANT[c] || c);
const ALIAS = {
  协纪辨方书: '钦定协纪辨方书', 协纪: '钦定协纪辨方书',
  統宗: '奇门遁甲统宗', 统宗: '奇门遁甲统宗', 奇門遁甲統宗: '奇门遁甲统宗',
  奇門寶鑑: '奇门宝鉴', 指南: '大六壬指南', 增删: '增删卜易', 卜筮: '卜筮正宗',
};

/* ---- 载入底本：书名 -> { file, raw }，并预建「去空白字符→原始偏移」索引 ---- */
function loadBooks() {
  const dir = join(ROOT, 'refs-texts');
  const books = {};
  for (const f of readdirSync(dir)) {
    if (!f.endsWith('.md') || f.startsWith('README')) continue;
    const m = f.match(/《([^》]+)》/);
    if (!m) continue;
    const raw = readFileSync(join(dir, f), 'utf8');
    // 去空白 + 异体归一后的字符序列，同时记录每个字符在原串中的偏移
    const chars = [];
    const offs = [];
    for (let i = 0; i < raw.length; i++) {
      const ch = raw[i];
      if (/[\s\u3000\u00a0]/.test(ch)) continue;
      chars.push(uni(ch));
      offs.push(i);
    }
    books[m[1]] = { file: f, raw, seq: chars.join(''), offs };
  }
  return books;
}

/* 在去空白序列里查找 needle（也去空白+归一），命中则返回原文起始偏移 */
function locate(book, needleRaw) {
  const needle = uni(norm(needleRaw));
  if (!needle) return -1;
  const at = book.seq.indexOf(needle);
  return at < 0 ? -1 : book.offs[at];
}

/* 摘出该处附近原文段（向后取到自然句号，最多 maxLen；前扩 lead） */
function excerpt(book, offset, lead = 12, maxLen = 240) {
  const start = Math.max(0, offset - lead);
  let end = Math.min(book.raw.length, offset + maxLen);
  const win = book.raw.slice(start, end);
  // 在窗口里找第一个明显句读边界收尾
  const cut = win.indexOf('。', maxLen - 120 > 0 ? 40 : 20);
  const text = (cut > 0 ? win.slice(0, cut + 1) : win).replace(/\s+/g, ' ').trim();
  return { offset, start, text };
}

/* 引用写法「《书名·篇名A/篇名B》」→ 展开成多条 {book, chap} */
function expandCites(sourceStr) {
  const out = [];
  const re = /《([^》]{2,60})》/g;
  let m;
  while ((m = re.exec(sourceStr))) {
    const before = sourceStr.slice(Math.max(0, m.index - 6), m.index);
    if (before.includes('库外')) { out.push({ raw: m[1], 库外: true }); continue; }
    const parts = m[1].split('·');
    const book = ALIAS[parts[0]] || parts[0];
    const rest = parts.slice(1).join('·');
    if (!rest) { out.push({ raw: m[1], book, chap: null }); continue; }
    // rest 里可能用 / 并列多篇
    for (const c of rest.split('/')) out.push({ raw: m[1], book, chap: c.trim() });
  }
  return out;
}

/* 篇名候选（去掉卷前缀、括号、序号后逐层放宽） */
function chapCandidates(chap) {
  const stripVol = (x) => x.replace(/^卷[一二三四五六七八九十百]+(之[一二三四五六七八九十]+)?[（(]?[^·）)]*[）)]?·?/, '');
  const stripParen = (x) => x.replace(/[（(][^）)]*[）)]/g, '');
  const arr = [chap, stripVol(chap), stripParen(chap), stripParen(stripVol(chap))];
  const lastSeg = chap.split('·').pop().replace(/[一二三四五六七八九十]+$/, '');
  arr.push(lastSeg);
  return [...new Set(arr.map((x) => x.trim()).filter((x) => x.length >= 2))];
}

const books = loadBooks();
const { FEATURES } = await import(join(ROOT, 'src/core/features/registry.js'));

let stats = { total: 0, ok: 0, 库外: 0, noBook: 0, noChap: 0 };
const graph = [];

for (const f of FEATURES) {
  const cites = expandCites(f.source || '');
  const edges = [];
  for (const c of cites) {
    stats.total++;
    if (c.库外) { stats.库外++; edges.push({ ...c, status: '库外' }); continue; }
    if (!books[c.book]) { stats.noBook++; edges.push({ ...c, status: '书名不在库内' }); continue; }
    const b = books[c.book];
    if (!c.chap) {
      // 整书级依据：直接摘该书正文首个非元信息段
      const firstBody = locate(b, f.name) >= 0 ? locate(b, f.name) : b.raw.indexOf('---') + 3;
      edges.push({ ...c, status: '整书', excerpt: excerpt(b, firstBody).text.slice(0, 120) });
      stats.ok++; continue;
    }
    let hit = null;
    for (const cand of chapCandidates(c.chap)) {
      const off = locate(b, cand);
      if (off >= 0) { hit = { cand, ...excerpt(b, off) }; break; }
    }
    if (hit) { edges.push({ ...c, status: '原文命中', ...hit }); stats.ok++; }
    else { edges.push({ ...c, status: '篇名未命中' }); stats.noChap++; }
  }
  graph.push({ key: f.key, name: f.name, shortName: f.shortName, cites: edges });
}

/* ---- 报告 ---- */
console.log('=== 引用图谱尖峰：覆盖率 ===');
console.log(stats);
console.log(`\n覆盖率 ok/total = ${stats.ok}/${stats.total} (${(100 * stats.ok / stats.total).toFixed(0)}%)`);

console.log('\n=== 抽样：前 3 项功能的原文命中 ===');
for (const g of graph.slice(0, 3)) {
  console.log(`\n【${g.name}】${g.shortName}`);
  for (const e of g.cites) {
    console.log(`  - ${e.raw} → ${e.status}${e.excerpt ? `  ||「${String(e.excerpt).slice(0, 60)}…」` : ''}`);
  }
}

console.log('\n=== 未命中清单（需人工核对篇名写法） ===');
for (const g of graph) {
  for (const e of g.cites) {
    if (e.status === '篇名未命中' || e.status === '书名不在库内') {
      console.log(`  [${e.status}] ${g.shortName}: 《${e.raw}》`);
    }
  }
}
