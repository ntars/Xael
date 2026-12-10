#!/usr/bin/env node
/**
 * workbench/scripts/build-data.mjs —— 文献⇄算法数据管线（正式版）
 *
 * 产出 workbench/data/ 下前端可直接消费的静态数据：
 *   books.json         书目：id/书名/文件名/仓库路径/元信息/正文大小
 *   .work/books/<id>.txt  单书正文（仅构建期工具自用，不进 public、不随包发布，§28）
 *   graph.json         每个功能的出处边 → 原文 excerpt + 正文内偏移（可锚点跳转）
 *   evidence.json      证据强度 A/B/C + 不确定项（读 EVIDENCE-MAP.md，按短名对齐）
 *
 * 归一/异体/简称逻辑与 tools/check-cites 一致，保证「图谱命中的篇名 == 校验器认的篇名」。
 * 只读：不改内核、不改底本。断语分类不在这里做（那是前端呈现层的事）。
 */

import { readFileSync, writeFileSync, readdirSync, mkdirSync, rmSync, existsSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const SRC = join(ROOT, 'refs-texts');
const OUT = join(ROOT, 'public', 'data');
/* §28 瘦包：底本正文不随包发布。正文只落在仓库内的 .work/（不入库、不进 dist），
 * 供 pan-gen 等构建期工具复算；网页一律按需从 GitHub 拉 refs-texts/ 原件。 */
const WORK = join(ROOT, '.work');
const OUTB = join(WORK, 'books');

/* ---- 归一 / 异体字 / 简称（对齐 check-cites）---- */
const VARIANT = {
  嵗: '岁', 歲: '岁', 徳: '德', 黒: '黑', 剋: '克', 隂: '阴', 陽: '阳',
  録: '录', 錄: '录', 祿: '禄', 為: '为', 與: '与', 萬: '万', 門: '门',
  寶: '宝', 鑒: '鉴', 經: '经', 論: '论', 書: '书', 時: '时', 傳: '传',
  註: '注', 釋: '释', 總: '总', 統: '统', 紀: '纪', 協: '协',  巻: '卷',
};
const uni = (s) => s.replace(/[\u3400-\u9fff]/g, (c) => VARIANT[c] || c);
const stripWs = (s) => s.replace(/[\s\u3000\u00a0]+/g, '');
/* 底本重排时给无点本补了句读；标点是整理者所加、非底本所有。
   引文锚点要认的是字与序，不是点：索引与引文两头都去点，正文标点怎么补都不影响命中。 */
const PUNCT = /[\s\u3000\u00a0、。，．：；？！「」『』【】（）()《》〈〉“”‘’…‥—－·‧#*`~"'_.<>=|+\-]/;
const key = (t) => [...uni(t)].filter((ch) => !PUNCT.test(ch)).join('');
const ALIAS = {
  协纪辨方书: '钦定协纪辨方书', 协纪: '钦定协纪辨方书',
  統宗: '奇门遁甲统宗', 统宗: '奇门遁甲统宗', 奇門遁甲統宗: '奇门遁甲统宗',
  奇門寶鑑: '奇门宝鉴', 指南: '大六壬指南', 增删: '增删卜易', 卜筮: '卜筮正宗',
};

/* 目录是重排时派生的导航，不属于底本正文：阅读面、检索与引文锚点一律从正文本体起算，
   否则「卷一」「论日」一类条目名会在检索里成双命中，偏移量也白白多出一段。 */
const TOC_HEAD_RE = /^##\s*目录\s*$/;
function dropToc(body) {
  const lines = body.split('\n');
  let k = 0;
  while (k < lines.length && !lines[k].trim()) k++;
  if (!TOC_HEAD_RE.test((lines[k] || '').trim())) return body;
  let j = k + 1;
  while (j < lines.length && (!lines[j].trim() || /^\s*[-*]\s/.test(lines[j]))) j++;
  return lines.slice(j).join('\n');
}

/* ---- 载入底本：书名 -> {id, file, title, meta{}, body, seq, offs} ---- */
function loadBooks() {
  const list = [];
  const byTitle = {};
  for (const f of readdirSync(SRC).filter((x) => x.endsWith('.md') && !x.startsWith('README')).sort()) {
    const m = f.match(/《([^》]+)》/);
    if (!m) continue;
    const title = m[1];
    const raw = readFileSync(join(SRC, f), 'utf8');
    const hsep = raw.indexOf('\n---');
    const head = hsep > 0 ? raw.slice(0, hsep) : raw.split('\n').slice(0, 8).join('\n');
    const body = dropToc(hsep > 0 ? raw.slice(raw.indexOf('\n', hsep + 1) + 1) : raw);
    const meta = {};
    for (const line of head.split('\n')) {
      const kv = line.match(/^-\s*([^：:]+)[：:]\s*(.+)$/);
      if (kv) meta[kv[1].trim()] = kv[2].trim();
    }
    const id = 'b' + String(list.length + 1).padStart(2, '0');
    const chars = []; const offs = [];
    for (let i = 0; i < body.length; i++) {
      const ch = body[i];
      if (PUNCT.test(ch)) continue;
      chars.push(uni(ch)); offs.push(i);
    }
    const rec = { id, file: f, title, meta, body, seq: chars.join(''), offs };
    list.push(rec); byTitle[title] = rec;
  }
  return { list, byTitle };
}

function locate(book, needleRaw) {
  const needle = key(needleRaw);
  if (needle.length < 2) return -1;
  const at = book.seq.indexOf(needle);
  return at < 0 ? -1 : book.offs[at];
}
/* §28.2：出处只摆「算法直接依据的那一句」——向前收到上一处句末、向后收到本句句末，
 * 取完整一句，宁长不截；不是截到某个字数就断。 */
const SENT_P = '。！？；';
function excerpt(body, off) {
  let start = Math.max(0, off - 240);
  for (let i = off - 1; i >= start; i--) if (SENT_P.includes(body[i])) { start = i + 1; break; }
  let end = Math.min(body.length, off + 400);
  for (let i = off; i < end; i++) if (SENT_P.includes(body[i])) { end = i + 1; break; }
  const text = body.slice(start, end).replace(/\s+/g, ' ').trim();
  return { offset: off, hlStart: start, hlEnd: end, text };
}
function chapCandidates(chap) {
  const sv = (x) => x.replace(/^卷[一二三四五六七八九十百]+(之[一二三四五六七八九十]+)?[（(]?[^·）)]*[）)]?·?/, '');
  const sp = (x) => x.replace(/[（(][^）)]*[）)]/g, '');
  const last = chap.split('·').pop().replace(/[一二三四五六七八九十]+$/, '');
  return [...new Set([chap, sv(chap), sp(chap), sp(sv(chap)), last, sv(last)].map((x) => x.trim()).filter((x) => x.length >= 2))];
}
function expandCites(sourceStr) {
  const out = []; const re = /《([^》]{2,60})》/g; let m;
  while ((m = re.exec(sourceStr))) {
    const before = sourceStr.slice(Math.max(0, m.index - 6), m.index);
    if (before.includes('库外')) { out.push({ raw: m[1], kuWai: true }); continue; }
    const parts = m[1].split('·');
    const book = ALIAS[parts[0]] || parts[0];
    const rest = parts.slice(1).join('·');
    if (!rest) { out.push({ raw: m[1], book, chap: null }); continue; }
    for (const c of rest.split('/')) out.push({ raw: m[1], book, chap: c.trim() });
  }
  return out;
}

/* ---- 证据档：解析 EVIDENCE-MAP.md 表格行，按短名对齐 ---- */
function loadEvidence() {
  const txt = readFileSync(join(ROOT, 'docs/EVIDENCE-MAP.md'), 'utf8');
  const rows = [];
  for (const line of txt.split('\n')) {
    const m = line.match(/^\|\s*(\d+)\s*\|\s*([^|]+?)\s*\|\s*([^|]+?)\s*\|\s*([^|]+?)\s*\|\s*([^|]*?)\s*\|/);
    if (!m) continue;
    const gradeRaw = m[4].trim();
    const grade = (gradeRaw.match(/[ABC]/g) || ['?'])[0];
    rows.push({ no: +m[1], name: m[2].trim(), basis: m[3].trim(), grade, gradeRaw, note: m[5] ? m[5].trim() : '' });
  }
  return rows;
}

/* ================= 主流程 ================= */
const { list: books, byTitle } = loadBooks();
const { FEATURES, catalog } = await import(join(ROOT, 'src/core/features/registry.js'));
const keyGroup = {};
for (const sec of catalog()) for (const it of sec.items) keyGroup[it.key] = sec.section;
const evRows = loadEvidence();
// 证据档按「归一化短名」建索引：去掉括注（如「排奇门（时家）」→「排奇门」）后再对齐内核短名。
const normEv = (s) => String(s || '').replace(/[（(][^）)]*[）)]/g, '').trim();
const evByName = {}; for (const r of evRows) evByName[normEv(r.name)] = r;
// 少数内核短名与 EVIDENCE-MAP 行名不同字但同法（宝鉴日奇＝统宗·附日奇门起例那一行，原表标作「排日家」）。
const EV_ALIAS = { '排宝鉴日奇': '排日家' };
const evFor = (shortName) => evByName[normEv(shortName)] || evByName[EV_ALIAS[shortName] || ''] || null;

/* 幂等：先清掉旧的正文与旧版随包正文目录，防止残留被 vite 拷进 dist */
if (existsSync(join(OUT, 'books'))) rmSync(join(OUT, 'books'), { recursive: true, force: true });
if (existsSync(OUTB)) rmSync(OUTB, { recursive: true, force: true });
mkdirSync(OUTB, { recursive: true });

const graph = [];
let stat = { total: 0, ok: 0, whole: 0, kuWai: 0, miss: 0 };
for (const f of FEATURES) {
  const edges = [];
  for (const c of expandCites(f.source || '')) {
    stat.total++;
    if (c.kuWai) { stat.kuWai++; edges.push({ ...c, status: '库外' }); continue; }
    const b = byTitle[c.book];
    if (!b) { stat.miss++; edges.push({ ...c, status: '书名不在库内' }); continue; }
    if (!c.chap) { // 整书级
      const ex = excerpt(b.body, 0);
      edges.push({ ...c, bookId: b.id, status: '整书', offset: ex.offset, hlStart: ex.hlStart, hlEnd: ex.hlEnd, excerpt: ex.text });
      stat.whole++; continue;
    }
    let hit = null;
    for (const cand of chapCandidates(c.chap)) { const off = locate(b, cand); if (off >= 0) { hit = { cand, ...excerpt(b.body, off) }; break; } }
    if (hit) { edges.push({ ...c, bookId: b.id, status: '原文命中', offset: hit.offset, hlStart: hit.hlStart, hlEnd: hit.hlEnd, excerpt: hit.text }); stat.ok++; }
    else { edges.push({ ...c, bookId: b.id, status: '篇名未命中' }); stat.miss++; }
  }
  graph.push({ key: f.key, name: f.name, shortName: f.shortName, handler: f.handler, group: keyGroup[f.key] || '其他', needsBirth: !!f.needsBirth, triggers: f.triggers, note: f.note, source: f.source, evidence: evFor(f.shortName) || null, cites: edges });
}

/* 反向索引：书 -> 被哪些功能引用 */
const reverse = {};
for (const g of graph) for (const e of g.cites) {
  if (!e.bookId || e.status === '书名不在库内' || e.status === '库外') continue;
  (reverse[e.bookId] ||= []).push({ feature: g.key, shortName: g.shortName, chap: e.raw, status: e.status });
}
const uniqueSeen = {};
for (const id in reverse) {
  const seen = new Set(); reverse[id] = reverse[id].filter((x) => { const k = x.chap + '|' + x.feature; if (seen.has(k)) return false; seen.add(k); return true; });
}

/* 书目 JSON + 单书正文文件
 * 篇幅口径只有一种，就按一种命名：chars 是正文字数，空白与标点都不计——重排版里的标点是整理者补的，算进古籍字数等于本工作台给自己加分量。
 * 界面若把这一串除以 1024 再说成「千字」或「兆字节」，读到的就是凭空多出来的量纲。 */
const booksOut = books.map((b) => ({
  id: b.id, title: b.title, file: b.file, repoPath: 'refs-texts/' + b.file, meta: b.meta,
  chars: [...b.body].filter((ch) => !PUNCT.test(ch)).length,
  citedBy: (reverse[b.id] || []).length,
}));
for (const b of books) writeFileSync(join(OUTB, b.id + '.txt'), b.body, 'utf8');
writeFileSync(join(OUT, 'books.json'), JSON.stringify(booksOut, null, 2));
writeFileSync(join(OUT, 'graph.json'), JSON.stringify({ generated: new Date().toISOString().slice(0, 10), features: graph }, null, 2));
writeFileSync(join(OUT, 'reverse.json'), JSON.stringify(reverse, null, 2));
writeFileSync(join(OUT, 'evidence.json'), JSON.stringify(evRows, null, 2));

console.log('[build-data] 底本', books.length, '部｜功能', graph.length, '项');
/* 命中率按库内引用计：库外四类是有意标出的他书引文，不参与底本命中。 */
console.log('[build-data] 引用 总', stat.total, '｜原文命中', stat.ok, '｜整书', stat.whole, '｜库外', stat.kuWai, '｜未命中', stat.miss,
  `(${(100 * (stat.ok + stat.whole) / (stat.total - stat.kuWai)).toFixed(0)}%)`);
console.log('[build-data] 输出 →', OUT.replace(ROOT + '/', ''), '(books.json / graph.json / reverse.json / evidence.json；正文不进包)');
