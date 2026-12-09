/* 底本正文的显示层分段：只使用数据里已有的结构信号（空行、段首全角缩进、短行、标题记号行、版式表线、表册围栏、
   句末标点与句末语助），不增删一个字符，也不改动任何原始偏移；引用锚点仍按本版正文的原始区间寻址。
   自统一重排版之后，题名、目录、卷篇分级标题与逐句分段都已落在底本文件里（tools/retype.mjs），
   这里的职责随之收窄：把记号读成版式，把长行分行，把表册原样排印。
   分段规则（可复述，全库一致）：
     1 空行与 --- 记号行是分节，单独成块；
     2 竖线表格行与其表线连续合并为一块，按原样对齐排印；反引号围栏之内整块照排，一字一符与句读都不加；
     3 以 # 或 == 记号起的行、以及未缩进且不超过十六字又不以标点收尾的行，是标题或条目行；
     4 以 > 记号起的行是底本自带的白话注或编辑注，单独成引文块，与经文区分；以列表符起的行是条目行，不缩进；
     5 其余每一行是一段：重排后多数已是一句一行，段首缩进只作判定依据，不拼接跨行；
     6 一段满九十六字（底本偶有数十字至数千字一贯到底的长行）就在显示层再分行，按线索强弱分档取断点：
       句末标点满二十六字即可断，语助收束接句首虚词满三十四字可断，句首虚词独立成顿满四十四字可断，
       单个语助与读点满五十八字可断（整行没有句末标记者放到四十字）；等不到线索则八十六字硬切，
       硬切之前先回看四十四字以内最近的一处弱线索。断点不落在校注括号【】、加粗星号与 nowiki 包裹之内。
       分行只在原行内部取位，故每一段仍带自己准确的原始偏移，引用锚点照旧按本版正文寻址。
   行内唯一的改动是把成串的对齐空白（表册转录遗留）在显示层收成一格全角空距；字与序一律不动。 */

const LEAD_RE = /^[　\s]+/;
const TAIL_RE = /[　\s]+$/;
const SEP_RE = /^[-—=*_#]+$/;
const FENCE_RE = /^```/;
const HEAD_MAX = 16;
const SENT_END = /[。！？；：，、）』」]$/;
const MD_HEAD_RE = /^#{1,6}\s+/;
const WIKI_HEAD_RE = /^={2,}(.+?)={2,}$/;
/* 版式表线：以竖线或角标起行的表格行、纯表线行，或两条横线夹着一个栏名（命盘图里的「水二局」这类居中档名）。
   只看行首，不看行内含不含竖线——底本来源那行的 URL 路径里就有「卷一|卷二|卷三」，那是正文不是表。 */
const isTabLine = (t) => /^[|+]/.test(t) || /^[-+| ][-+| ]{5,}$/.test(t) || /^[-=]{6,}.*[-=]{6,}$/.test(t);

/* 转录记号的展示层清洗：维基文库的 nowiki 包裹与加粗星号只是排版记号，字序一字不动 */
const NOWIKI_RE = /<\/?nowiki>/g;
const BOLD_RE = /\*\*(.+?)\*\*/g;
/* 行首排版记号：markdown 引用、无序列表符、维基定义列表项；只去记号本身，正文一字不动 */
const QUOTE_RE = /^(?:>[ \t]*)+/;
const QUOTE_HEAD_RE = /^>/;
const LIST_RE = /^[-*+]\s+/;
const LIST_HEAD_RE = /^[-*+][ \t]+/;
const DEF_RE = /^([;:](?![ ;:]))/;
const stripInline = (t) => t.replace(NOWIKI_RE, '').replace(BOLD_RE, '$1').replace(QUOTE_RE, '').replace(LIST_RE, '').replace(DEF_RE, '');

/* 标题行的展示文本：再去掉记号行的 #、==、列表符，并把四库本标题里的占位空格并掉（「提    要」读作「提要」） */
function dispOf(text, kind) {
  let d = stripInline(text);
  if (kind === 'h') {
    d = d.replace(MD_HEAD_RE, '');
    const wiki = d.match(WIKI_HEAD_RE);
    if (wiki) d = wiki[1];
    d = d.replace(LIST_RE, '');
    d = d.replace(/ {2,}/g, '');
  }
  return d;
}

/* ---- 长行分行：只在原行内部取断点，字不动、序不动，每段各带自己准确的原始偏移 ---- */
const SUB_MIN = 96;      /* 短于此不分行：底本多数行本来就一句一行 */
const SUB_MAX = 86;      /* 什么线索都等不到时的硬切位，绝不让一段超过这么多字 */
const G_END = 26;        /* 句末标点 */
const G_PAIR = 34;       /* 语助收束、又接句首虚词起句：无句读底本最可靠的一档 */
const G_HEAD = 44;       /* 句首虚词独立成顿（是故、于是、一曰、故曰……） */
const G_PART = 58;       /* 单个语助或读点：兜底一档 */
const END_CH = '。！？；';
const READ_CH = '，、：';
const PART_CH = '也矣焉哉耳欤';   /* 「乎」不入列：底本里「不外乎」「不离乎」一贯连读，断不得 */
const CLOSER_CH = '”』」）)】';
const HEAD_PAIR = /^(?:夫|盖|葢|故|是故|是以|于是|若夫|至若|且夫|然则|然而|虽然|大抵|凡|今|如|或|则|其|而|又|至|且|将|本|原|考|按|案|此|是|亦|皆|咸|莫|自|当|虽|岂|一曰|二曰|三曰|四曰|五曰|六曰|七曰|八曰|九曰|十曰)/;   /* 语助之后接得住这些起句语词，就是收束—起句的一对面 */
/* 独立成顿的句首虚词：只认多字与「故曰」式收束公式，单字「夫」「盖」不作独立断点（丈夫、无盖之类会误断） */
const HEAD_SOLO = /^(?:是故|是以|于是|若夫|至若|且夫|然则|然而|虽然|大抵|至于|故曰|故谓|故言|故知|故此|一曰|二曰|三曰|四曰|五曰|六曰|七曰|八曰|九曰|十曰)/;

const skipCloser = (t, j) => { while (j < t.length && CLOSER_CH.indexOf(t[j]) >= 0) j++; return j; };
const skipParticle = (t, i) => {
  let j = i;
  while (j < t.length && PART_CH.indexOf(t[j]) >= 0) j++;
  j = skipCloser(t, j);
  /* 语助之后紧跟句末标点或读点（「…也。」）：那一点属于这一句，不能把它甩到下一段头上 */
  if (j < t.length && (END_CH.indexOf(t[j]) >= 0 || READ_CH.indexOf(t[j]) >= 0)) j = skipCloser(t, j + 1);
  return j;
};
function cueAt(t, i) {
  const c = t[i];
  if (END_CH.indexOf(c) >= 0) return { at: skipCloser(t, i + 1), g: G_END };
  if (PART_CH.indexOf(c) >= 0) {
    const j = skipParticle(t, i);
    return { at: j, g: HEAD_PAIR.test(t.slice(j, j + 4)) ? G_PAIR : G_PART };
  }
  if (READ_CH.indexOf(c) >= 0) return { at: skipCloser(t, i + 1), g: G_PART };
  if (i > 0 && HEAD_SOLO.test(t.slice(i, i + 3))) return { at: i, g: G_HEAD };
  return null;
}
/* 校注括号、加粗星号与 nowiki 包裹是成对记号，断在中间会把记号拆坏 */
function protectedSpans(t) {
  const spans = [];
  for (const rx of [/【[^】]*】?/g, /\*\*[^*]*\*\*?/g, /<\/?nowiki>/g]) {
    let m;
    while ((m = rx.exec(t))) { spans.push([m.index, m.index + m[0].length]); if (m.index === rx.lastIndex) rx.lastIndex++; }
  }
  return spans;
}
function splitLine(text) {
  const prot = protectedSpans(text);
  const inside = (at) => prot.some(([a, b]) => a < at && at < b);
  const cues = [];
  for (let i = 0; i < text.length; i++) {
    const c = cueAt(text, i);
    if (!c || c.at <= i || c.at > text.length) continue;
    const prev = cues[cues.length - 1];
    if (prev && prev.at === c.at) { if (c.g < prev.g) prev.g = c.g; continue; }
    cues.push(c);
  }
  /* 整行没有句末标点时，语助是仅有的线索：兜底一档从五十八字放到四十字，宁可多换几行，不要在名单中间硬切 */
  const partAt = /[。！？；]/.test(text) ? G_PART : 40;
  const gOf = (g) => (g === G_PART ? partAt : g);
  const out = [];
  let start = 0, k = 0;
  while (start < text.length) {
    let cut = -1;
    while (k < cues.length && cues[k].at <= start + SUB_MAX) {
      const c = cues[k++];
      if (c.at - start >= gOf(c.g) && !inside(c.at)) { cut = c.at; break; }
    }
    if (cut < 0) {
      for (let m = k - 1; m >= 0 && cut < 0; m--) {          /* 硬切之前回看：刚跳过的弱线索里挑最靠后的一处 */
        const c = cues[m];
        if (c.at <= start + G_HEAD) break;
        if (!inside(c.at)) cut = c.at;
      }
    }
    if (cut < 0) cut = Math.min(start + SUB_MAX, text.length);
    out.push([start, cut]);
    start = cut;
  }
  /* 尾巴只剩几个字多半是被句首虚词抢断的，并回前一段 */
  if (out.length > 1 && text.slice(out[out.length - 1][0]).trim().length < 6) {
    const prev = out[out.length - 2];
    out[out.length - 2] = [prev[0], out[out.length - 1][1]];
    out.pop();
  }
  return out;
}

export function layoutBlocks(raw) {
  const lines = [];
  let pos = 0;
  for (const line of raw.split('\n')) {
    const lead = (line.match(LEAD_RE) || [''])[0].length;
    const text = line.replace(LEAD_RE, '').replace(TAIL_RE, '');
    lines.push({ start: pos, end: pos + line.length, lead, text, pure: text ? dispOf(text, 'p') : '' });
    pos += line.length + 1;
  }
  const blocks = [];
  const push = (l, kind, a, b, cont) => blocks.push({
    kind, start: l.start, end: a === 0 && b === l.text.length ? l.end : l.start + l.lead + b,
    lead: l.lead + a, text: l.text.slice(a, b), cont: cont ? 1 : 0,
  });
  for (let i = 0; i < lines.length; i++) {
    const l = lines[i];
    if (!l.text) continue;
    if (isTabLine(l.pure)) {                                 /* 连续表格行合成一块，原文原样（含空格与换行） */
      let j = i;
      while (j + 1 < lines.length && lines[j + 1].text && isTabLine(lines[j + 1].pure)) j++;
      const end = lines[j].end;
      blocks.push({ kind: 't', start: l.start, end, lead: 0, text: raw.slice(l.start, end) });
      i = j;
      continue;
    }
    if (FENCE_RE.test(l.pure)) {                               /* 表册围栏：栏内整块原样排印，栏记号本身不占版面 */
      let j = i + 1;
      while (j < lines.length && !FENCE_RE.test(lines[j].pure)) j++;
      if (j > i + 1 && j < lines.length) {
        const s = lines[i + 1].start; const e = lines[j - 1].end;
        blocks.push({ kind: 't', start: s, end: e, lead: 0, text: raw.slice(s, e) });
        i = j;
        continue;
      }
      continue;                                                /* 落单的三反引号：当作记号行，不吞后文 */
    }
    let kind = 'p';
    if (!l.pure || SEP_RE.test(l.pure)) kind = 'm';
    else if (QUOTE_HEAD_RE.test(l.text)) kind = 'q';
    else if (LIST_HEAD_RE.test(l.text)) kind = 'l';
    else if (!l.lead && ([...l.pure].length <= HEAD_MAX && !SENT_END.test(l.pure) || MD_HEAD_RE.test(l.text) || WIKI_HEAD_RE.test(l.pure))) kind = 'h';
    if (kind !== 'm' && kind !== 'h' && kind !== 't' && [...l.text].length > SUB_MIN) {
      const parts = splitLine(l.text);
      if (parts.length > 1) { parts.forEach(([a, b], n) => push(l, kind, a, b, n)); continue; }
    }
    push(l, kind, 0, l.text.length, 0);
  }
  for (const b of blocks) {
    if (b.kind === 'm') b.disp = '';
    else if (b.kind === 't') b.disp = stripInline(b.text);
    else b.disp = dispOf(b.text, b.kind);
  }
  return blocks;
}

/* 规范化文本：块间以段落分隔符相连；检索与高亮都走这一份 */
export function normText(blocks) {
  let s = '';
  for (let i = 0; i < blocks.length; i++) s += (i ? '\u2029' : '') + blocks[i].text;
  return s;
}

/* 规范化偏移 → 原始偏移（先定位块，再跳过该行行首缩进） */
export function normToRaw(blocks, n) {
  let acc = 0;
  for (const b of blocks) {
    if (n <= acc + b.text.length) return b.start + b.lead + (n - acc);
    acc += b.text.length + 1;
  }
  return null;
}

/* 原始区间 [s,e) 落在某块内的那一段，按同一套规则规范化，用于精确高亮 */
function pieceOf(b, s, e) {
  const from = Math.max(s - b.start - b.lead, 0);
  const to = Math.min(e - b.start - b.lead, b.text.length);
  return to > from ? b.text.slice(from, to) : '';
}

const esc = (s) => s.replace(/[&<>]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' }[c]));

/* 版式表线里的半角与全角：底本的命盘图按「一个半角＝半个汉字」栅格排版，
   而本机任何等宽面的半角都是 0.6em、汉字是 1.0em，列位必然错位。
   这里不改一个字，只把半角段的字距收 0.1em（0.6→0.5），全角段保持 1.0em，栅格即复原。 */
const FW_RE = /[　-〿぀-ヿ㐀-䶿一-鿿ꥠ-꥿가-힣豈-﫿︐-﹯＀-｠￠-￦]+/g;
function gridHtml(escaped) {
  return escaped.replace(FW_RE, (m) => `<span class="fw">${m}</span>`);
}

/* 底本的表册转录成纯文本后，单元之间留下成串全角空白；窄屏上一行放不下这么一串空白，
   而浏览器把连续全角空白当作断不开的一整块，只能任它撑出画布。
   显示层把成串空白收成一格全角空距：字不动、序不动、原始偏移也不动，
   引用高亮圈住的那一段原样保留，只在它之外的空白上收口。 */
const SPACE_RUN = /[ 　]{2,}/g;
function collapseSpaces(s) {
  return s.split(/(\u0000[\s\S]*?\u0001)/).map((seg) => (seg.charCodeAt(0) === 0 ? seg : seg.replace(SPACE_RUN, '　'))).join('');
}

/* 渲染：在展示文本上插占位符，转义，最后落 mark 标签；分行而来的后续段同样缩进，一句一段是本版排法 */
export function blocksHtml(blocks, { term = '', cite = null, cap = 0 } = {}) {
  const rx = term ? new RegExp(term.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'g') : null;
  let left = cap > 0 ? cap : Infinity;
  const out = [];
  for (const b of blocks) {
    /* 底本起首的记号行是文件头分隔，上面没有正文，不再占一段空白 */
    if (b.kind === 'm') { if (!out.length) continue; out.push('<p class="tp tp-sep" aria-hidden="true"></p>'); continue; }
    let src = b.disp, cited = false;
    if (cite && b.start < cite.end && b.end > cite.start) {
      const piece = pieceOf(b, cite.start, cite.end);
      if (piece === b.text) src = '\u0000' + src + '\u0001';
      else {
        let at = piece ? src.indexOf(piece) : -1;
        if (at < 0 && piece) { src = b.text; at = src.indexOf(piece); }
        if (at >= 0) src = src.slice(0, at) + '\u0000' + src.slice(at, at + piece.length) + '\u0001' + src.slice(at + piece.length);
      }
      cited = true;
    }
    if (rx) src = src.replace(rx, (m) => (left > 0 ? (left--, '\u0000' + m + '\u0001') : m));
    let html = esc(src);
    if (b.kind === 't') html = gridHtml(html);
    else html = collapseSpaces(html);
    html = html.replace(/\u0000/g, '<mark>').replace(/\u0001/g, '</mark>');
    const cls = b.kind === 'h' ? 'tp tp-h' : b.kind === 't' ? 'tp tp-tab'
      : b.kind === 'q' ? 'tp tp-q' : b.kind === 'l' ? 'tp tp-l' : 'tp';
    const tag = b.kind === 't' ? 'pre' : 'p';
    out.push(`<${tag} class="${cls}${b.cont ? ' tp-c' : ''}${cited ? ' tp-cite' : ''}">${html}</${tag}>`);
  }
  return out.join('');
}

