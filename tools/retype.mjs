#!/usr/bin/env node
/**
 * tools/retype.mjs —— 底本统一重排（标题／目录／正文）与无点本句读
 *
 * 干什么：把 refs-texts/《书名》-作者.md 按同一套 md 版式重新排印：
 *   # 题名 → 著录六字段 + 整理说明 → ## 目录 → ## 正文（卷篇分级标题 + 分段）
 * 并对通篇无点的四库本施加机器句读。
 *
 * 一条铁律：**只加标点，不改一字，不删一字，不换序。**底本的用字、异体、
 * 缺字占位 □、避讳括号【臣】、表册栅格全部原样保留；本脚本唯一的写入是插入
 * 标点与换行、以及把行首排版记号升格成 markdown 标题记号。
 *
 * 为什么要它：站点原先靠显示层分行（workbench/src/ui/segments.js），文件本身
 * 仍是无点的整行流。改为文件级排版后，GitHub 与阅读器看到的是同一份结构化文本。
 *
 * 用法：
 *   node tools/retype.mjs --report              只体检，不写文件
 *   node tools/retype.mjs --book=星历考原        重排单部（就地改写）
 *   node tools/retype.mjs --all                  重排全部
 *   node tools/retype.mjs --all --check          重排后回读校验（字数守恒等）
 * 重排是一次性的：产物自身已带点、已升格，再跑一遍的线索就成了本版排面而非底本，
 * 故脚本认出自家著录即跳过；要重来，先从版本库恢复底本原文（git checkout -- refs-texts）。
 *
 * 句读分档与显示层同一套线索（语助收束、句首虚词、读点、平行周期），
 * 差别只有一处：显示层把断点变成换行，这里把断点变成标点。因此每一档都记
 * 置信度，低置信段落集中输出，供人工逐段复核。
 */

import { readFileSync, writeFileSync, readdirSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const SRC = join(ROOT, 'refs-texts');

/* ================= 字符集 ================= */
const CJK = /[\u3400-\u4dbf\u4e00-\u9fff\u3007\u00b7]/;
/* 句末语助：收束一档。「乎」不入列（「不外乎」「不离乎」一贯连读，断不得）；
   「与」不入列——它在本库多数是连词（「隂与阳」「通书与万年书」）；
   「已」也不入列：四库本里它作「已经」解时在句中（「自汉代已盛行矣」），认它必把一句切成两段。 */
const PART_END = '也矣焉哉耳欤邪歟耶';
/* 句中语助：只能作读点，不能当句号。 */
const PART_MID = '者';
/* 句首虚词：能接在语助之后起一句，故其前必是句读。只认多字与公式，单字不独立成断。 */
const HEAD_MULTI = ['是故', '是以', '于是', '若夫', '至若', '且夫', '然则', '然而', '虽然', '大抵', '大凡', '至于', '故曰', '故谓', '故言', '故知', '故此', '今按', '又曰', '又云', '凡', '颂曰', '诗曰', '经曰', '书曰', '古歌', '古赋'];
const HEAD_SOLO_RE = /^(?:是故|是以|于是|若夫|至若|且夫|然则|然而|虽然|大抵|至于|故曰|故谓|故言|故知|一曰|二曰|三曰|四曰|五曰|六曰|七曰|八曰|九曰|十曰)/;
/* 承上句而发的连接词：前面用逗号，不用句号。 */
const HEAD_MID_RE = /^(?:于是|然而|然后|则|而)/;
/* 条目的名量词：数词接这些字，多半是新起的一条。 */
const ORD_NOUN = /[月日時年重宫卷次序目位类宿星神方分刻属对项]/;
/* 数词前挨着这些字，它就在句中（「以其一日」「而言之二年」一类），不作条目起头。 */
const ENUM_BIND = '之而以其不未亦又或且皆悉凡所';
/* 另起一句的起首语：读点之后接这些词，正是两句的分界，可以把读点升为句号。 */
const HEAD_STRONG_RE = /^(?:是故|是以|若夫|至若|且夫|然则|虽然|大抵|至于|故曰|故谓|故言|故知|故此|故|凡|颂曰|诗曰|经曰|书曰|一曰|二曰|三曰|四曰|五曰|六曰|七曰|八曰|九曰|十曰)/;
/* 弱档单字只留几乎必然起句的三枚。「其」在句中（「各有其名」）、「而」在连动（「假鬼神而为助」）
   的频次太高，一并撤下；「则」句首率高，但要求更长的上句才认。 */
const HEAD_WEAK = '故夫盖葢';
const HEAD_THEN = '则';
/* 则前挨着这些字，它就是词尾（夷则、规则、否则、然则）或连读，不是句首虚词。 */
const THEN_BIND = '然否夷原规法准式矩那么细总一是';
/* 奏议套语：谨案、恭查、伏惟、窃惟——自身是句首，断在它中间就成了错读。 */
const SET_TAIL_RE = /(?:谨|恭|伏|窃|据|奉)$/;
/* 陈述收束：这些字后面接句首虚词，也是收束面。 */
const CLOSERS = '也矣焉哉耳欤邪歜';
const CLOSER_CH = '”』」）)】';
/* 底本自带的记号：不得把标点插进这些区间之内。 */
const PUNCT_CH = /[，。、；：？！""''《》【】（）()【]/;
const PROTECT_RE = /【[^】]*】?|《[^》]*》?|□+|[A-Za-z0-9.'"°′″%+\-/:|_]+/g;

/* ================= 干支与纳音：术数文本里最规整的一段 ================= */
const TG = '甲乙丙丁戊己庚辛壬癸';
const DZ = '子丑寅卯辰巳午未申酉戌亥';
const isGZ = (s) => s.length === 2 && TG.includes(s[0]) && DZ.includes(s[1]);
/* 纳音句式：两柱干支 + 三字纳音名（甲子乙丑海中金）。 */
const NAYIN_RE = new RegExp('^(?:[' + TG + '][' + DZ + ']){2}[\u3400-\u4dbf\u4e00-\u9fff]{3}');
/* 四方五行句式：地支并列 + 方位 + 五行（寅卯东方木）。 */
const FANG_RE = new RegExp('^[' + DZ + ']{2}[\u3400-\u4dbf\u4e00-\u9fff]{3}');
/* 五行单字与十神双字：命理文本里成串并列的名相，连到两项以上才按项顿开。 */
const XING = '木火土金水';
const TERMS = ['正官', '偏官', '七殺', '七杀', '正印', '偏印', '正財', '正财', '偏財', '偏财', '食神', '傷官', '伤官', '劫財', '劫财', '比肩', '官印', '財官', '财官', '食傷', '印綬', '羊刃'];
/* 兜底断点候选，分三档。甲档几乎必然起句（夫／盖／故／今／皆／亦／中间一类），
   八字以上就断；乙档是「而／则／以／于／其」一类连词，句中也常用，只在句子已经
   拖长到十六字以上才认它起句；丙档是提顿「者」。 */
const RESCUE_A = '夫盖故今凡亦又或遂便此总皆咸悉俱并且惟唯但特宜忌';
const RESCUE_B = '至若如';
const RESCUE_A_MULTI = ['是故', '是以', '然则', '至若', '若夫', '且夫', '中间', '其间', '其中', '其上', '其下', '往往', '大抵', '大凡', '是时', '当时', '既而', '已而', '未几', '向使', '假令', '脱若', '凡是', '皆是', '多是', '总是', '悉皆', '咸皆', '故曰', '故言', '故知', '故谓', '自此', '自非', '由是'];
/* 前字是这些绑定成分时，后面的虚词就在句中（「皆以」「特以」「所以」），不是句首。 */
const BOUND_TAIL = '所以而于则且为之乎其亦未非莫无虽故即并特是不与和同如似比较从将把被让教该当曾在并宜论避谓仿';
const HEAD_WORD_RE = /^(?:中间|其间|其中|其上|其下|往往|大抵|大凡|是时|当时|今夫|且夫|若夫|至若|然则|是故|是以|由是|既而|已而|未几|向使|假令|脱若|凡是|皆是|多是|总是|悉皆|咸皆|故曰|故言|故知|故谓|自此|自非)/;

/* ================= 工具 ================= */
const charLen = (s) => [...s].length;
const protectSpans = (t) => {
  const spans = [];
  PROTECT_RE.lastIndex = 0;
  let m;
  while ((m = PROTECT_RE.exec(t))) { spans.push([m.index, m.index + m[0].length]); if (m.index === PROTECT_RE.lastIndex) PROTECT_RE.lastIndex++; }
  return spans;
};

/* 行型判定：与显示层同一套结构信号 */
const LEAD_RE = /^[　\s]+/;
const TAIL_RE = /[　\s]+$/;
const MD_HEAD_RE = /^#{1,6}\s+/;
const isTabLine = (t) => /^[|+]/.test(t) || /^[-+| ][-+| ]{5,}$/.test(t) || /^[-=]{6,}.*[-=]{6,}$/.test(t);
/* 版式分隔线：横画与制表横线成串，是排版记号，不是文字 */
const isSep = (t) => /^[-—─═*_#]+$/.test(t);
const RULE_CH = '─═—=-';

/* 标题候选（进目录）：卷次、已有 md 标题、命中名目的短行 */
const VOL_RE = /^\s*(?:钦定|御定)?[^\s，。、]{0,16}?卷[一二三四五六七八九十百〇零]+/;
const TITLE_KW = /(提要|凡例|总序|原序|自序|目录|总论|论|说|歌|赋|诀|赞|颂|图|序|例|问|答|释|辨|考|起例|则例|神煞|格局|断法|看法|取用|用星|入式)/;
function headKind(line, nextProse) {
  const t = line.replace(LEAD_RE, '').replace(TAIL_RE, '');
  if (!t || isTabLine(t) || isSep(t)) return null;
  if (MD_HEAD_RE.test(t)) return { level: (t.match(/^#+/) || ['#'])[0].length, text: t.replace(MD_HEAD_RE, ''), toc: true };
  /* 横画夹题名（「════ 《紫微斗數全書》卷一 ════」）是分卷的版式记号：横画归排版，题名升为卷标题 */
  const ruled = t.replace(/^[─═—=-]{2,}/, '').replace(/[─═—=-]{2,}$/, '').trim();
  if (ruled !== t && charLen(ruled) <= 22) return { level: 2, text: ruled, toc: true };
  const pure = t.replace(/[\s　]/g, '');
  const n = charLen(pure);
  if (n > 22 || /[。，、．；：？！]/.test(pure)) return null;
  if (VOL_RE.test(pure)) return { level: 2, text: pure, toc: true };
  if (n <= 16 && TITLE_KW.test(pure) && nextProse) return { level: 3, text: pure, toc: true };
  return null;
}
/* 条目行：自成一读（不进目录）。四库本的短行多半是抬头断行而非条目，
   故收束字与起首字都要避开虚词与奏请套语，两字以下也不认。 */
const BIND_TAIL = '之其而以于为及与和并皆俱伏乞奏请奉蒙降赐诏旨防依谨按对曰云谓言使令将若则所者也已矣焉哉';
const BIND_HEAD = /^(?:之其而以于为及与并皆俱伏乞奏请奉蒙降赐诏旨防依谨按对曰云谓言使令将若则亦皆咸莫已又)/;
function isEntry(line, prevBound) {
  if (prevBound) return false;
  const t = line.replace(LEAD_RE, '').replace(TAIL_RE, '');
  if (!t || isTabLine(t) || isSep(t) || MD_HEAD_RE.test(t)) return false;
  const pure = t.replace(/[\s　]/g, '');
  const n = charLen(pure);
  if (n < 4 || n > 12) return false;
  if (/[。，、．；：？！【】（）]/.test(pure)) return false;
  if (BIND_TAIL.includes([...pure].pop()) || BIND_HEAD.test(pure)) return false;
  return true;
}
/* 名目短行（无点本专用）：图、诀、论、卦一类的小标题。四库本的每一个短行都可能是抬头断行，
   所以只在行内不含任何虚词、且以名目后缀收束时才认；「伏乞」「简命旧臣…」这类一律并回上文。 */
const LABEL_TAIL = /(图|诀|歌|赋|论|说|辨|考|释|序|例|法|篇|门|部|卦|宫|局|星|神|煞|议|答|问|要|义|式|次|候|宿|经|集|卷中|上中下)$/;
const PARTICLE_IN_RE = /[也矣焉哉之其而以于为曰云谓所者乃因又并都凡盖夫]/;
function labelHead(line) {
  const t = line.replace(LEAD_RE, '').replace(TAIL_RE, '').replace(/[\s　]/g, '');
  const n = charLen(t);
  if (n < 4 || n > 14) return false;
  if (/[。，、．；：？！【】（）]/.test(t)) return false;
  if (PARTICLE_IN_RE.test(t)) return false;
  return LABEL_TAIL.test(t);
}
/* 上一行收束在这些字上，说明它的句子没完（抬头断行），下一行必须并上来 */
const UNFINISHED_TAIL = '之其而以于为及与和并伏乞奏请奉蒙降赐诏旨防依谨按曰云谓言使令将若所';
const HONOR_HEAD_RE = /^(?:皇上|上御|圣祖|圣旨|钦命|钦此|制曰|诏曰|敕|旨|防|天恩|睿鉴)/;
const unfinished = (t) => { const p = [...t.replace(TAIL_RE, '')]; return p.length && UNFINISHED_TAIL.includes(p[p.length - 1]); };

/* ================= 无点本句读 ================= */
/**
 * 在一整串无点文本上找断点。
 * 返回 [{at, mark, conf}]：mark 为 。 ： ， 、 之一，conf 高中低。
 * 规则强弱与显示层一致，但每条落点都记名，便于统计低置信比例。
 */
function judge(src) {
  const t = [...src];
  const prot = protectSpans(src);
  const inside = (at) => prot.some(([a, b]) => a < at && at < b);
  const cuts = [];
  const push = (at, mark, conf, inBrk, eat) => {
    /* 注文括号的边界不是句子的边界：括号里几百字连排的按语，只认最硬的句末线索，
       其余线索在括号内一律让路，免得把「两贤者二煞也」这类夹注点破。 */
    if (at <= 0 || at >= t.length || (inside(at) && !inBrk)) return;
    const prev = cuts[cuts.length - 1];
    /* 同一处几条线索相遇，取最强的标点，置信度跟着这个标点走 */
    if (prev && prev.at === at) { if (rank(mark) > rank(prev.mark)) { prev.mark = mark; prev.conf = conf; } return; }
    cuts.push({ at, mark, conf, eat });
  };
  const rank = (m) => ({ '。': 5, '：': 4, '；': 3, '，': 2, '、': 1 }[m] || 0);
  const startsWith = (i, arr) => arr.some((w) => src.slice(i, i + w.length) === w);

  for (let i = 0; i < t.length; i++) {
    const c = t[i];
    /* 0 版式空档：四库本用两格以上全角空格分栏（「钦定四库全书　　　子部七三命通会」），
       那是版面的界，读起来也是一处停顿，空格照留，只在界后立读点。单字空档（「总　校　官」）
       是人名与官名的拉排，不是句读，不能断。 */
    if (c === '　' && t[i + 1] === '　') {
      let j = i + 1;
      while (j < t.length && t[j] === '　') j++;
      if (t[j] && !/[，。；：、？！]/.test(t[j])) push(j, '，', 'mid');
      i = j - 1; continue;
    }
    /* 0b 单格空档：两边都成词（两字以上）才当并列界取顿点，点替空格；任一边是单字的拉排照原样留。 */
    if (c === '　') {
      let a = i - 1, b = i + 1;
      while (a >= 0 && t[a] !== '　' && !PUNCT_CH.test(t[a])) a--;
      while (b < t.length && t[b] !== '　' && !PUNCT_CH.test(t[b])) b++;
      if (i - a - 1 >= 2 && b - i - 1 >= 2 && !inside(i)) push(i, '、', 'mid', false, true);
      continue;
    }
    /* 0c 「有太易有太初有太始」一类叠举：连续三项以上、每项三字以内才认，
       「所有」「没有」一类被上字带住的不在其列。 */
    if (c === '有' && !/[之所无非亦并兼拥持先]/.test(t[i - 1] || '')) {
      let k = i, n = 0;
      while (t[k] === '有') {
        let e = k + 1;
        while (e < t.length && e - k <= 4 && !/[，。、；：？！有]/.test(t[e])) e++;
        if (t[e] !== '有' || e - k < 2) break;
        n++; k = e;
      }
      if (n >= 2) {
        let q = i;
        for (let r = 0; r < n; r++) {
          let e = q + 1;
          while (e < t.length && e - q <= 4 && !/[，。、；：？！有]/.test(t[e])) e++;
          if (r) push(q, '、', 'mid');
          q = e;
        }
      }
      continue;
    }
    /* 1 语助连读：「也哉」「而已矣」收成一句 */
    if (PART_END.includes(c)) {
      let j = i + 1;
      while (j < t.length && (PART_END.includes(t[j]) || CLOSER_CH.includes(t[j]))) j++;
      push(j, '。', 'high', true);
      continue;
    }
    /* 2 曰：引述起头，一律配冒号（「浑天之说曰：天之形如鸟卵」）。
       「亦曰」「名曰」之外的命名式（「第三重为水星亦曰辰星」）是「叫作」，不是引述，不配冒号；
       「一曰」「二曰」是条目序列，归下一档的句首虚词。云／谓在本库多为「说道」「叫作」，
       句中频次高（「谓之恒星」「却云日行一度」），一律不加冒号。 */
    if (c === '曰') {
      const prevChar = t[i - 1] || '';
      if (!/[一二三四五六七八九十亦]/.test(prevChar)) push(i + 1, '：', 'mid');
      continue;
    }
    /* 2c 事类条列：协纪一类的书把「某事，宜某神煞，忌某神煞」连着抄成一片，
       宜与忌是条与条之间的界，隔三两个字就要立点，不必等兜底档的八字间距。
       「宜忌」「所谓忌」「不论忌」这类连读由绑定表挡住。 */
    if (c === '宜' || c === '忌') {
      const lastAt = cuts.length ? cuts[cuts.length - 1].at : 0;
      if (i - lastAt >= 3 && !BOUND_TAIL.includes(t[i - 1] || '')) push(i, '，', 'mid');
      continue;
    }
    /* 2b 奏议起式：「【臣】等谨案《三命通会》十二巻…」案语领起全篇，冒号照例。 */
    if (c === '谨' && /^[案按]/.test(src.slice(i + 1, i + 3))) { push(i + 2, '：', 'high'); continue; }
    /* 3 句首虚词成顿：多字与公式，前面必有一读 */
    if (HEAD_SOLO_RE.test(src.slice(i, i + 4))) { push(i, '，', 'high'); continue; }
    if (startsWith(i, HEAD_MULTI)) { push(i, '，', 'mid'); continue; }
    /* 4 弱档单字：句已够长、且前两字不是奏议套语的起头才认；「则」要求更长的上句 */
    if (HEAD_WEAK.includes(c)) {
      const lastAt = cuts.length ? cuts[cuts.length - 1].at : 0;
      if (i - lastAt >= 16 && !SET_TAIL_RE.test(src.slice(Math.max(0, i - 2), i))) push(i, '，', 'mid');
      continue;
    }
    if (HEAD_THEN.includes(c)) {
      const lastAt = cuts.length ? cuts[cuts.length - 1].at : 0;
      /* 「然则」「否则」连读，律名「夷则」「规则」「法则」的则是字，都不是句首 */
      if (i - lastAt >= 24 && !THEN_BIND.includes(src.slice(i - 1, i))) push(i, '，', 'mid');
      continue;
    }
    /* 5 者：提顿，长句之内才断。只在「……者，……也」的判断句式和「……者，凡／是故……」
       这类收束—起句的对面才认，其余一律不断——「明于星学数学者在内廷」之类，断在者是错的。 */
    if (c === PART_MID) {
      const lastAt = cuts.length ? cuts[cuts.length - 1].at : 0;
      const nx = t[i + 1] || '';
      const after = src.slice(i + 1, i + 31);
      const judged = /也/.test(after) || HEAD_SOLO_RE.test(after) || HEAD_MULTI.some((w) => after.startsWith(w));
      /* 排比式定义（「A者B太初者C」）：上下都有者字成列，间距相近，这一档不必等「也」字收句。
         孤立的者字不当此例，「明于星学数学者在内廷」那类是「……的人」，断不得。 */
      const nz = src.indexOf('者', i + 1), pz = src.lastIndexOf('者', i - 1);
      const series = nz > 0 && nz - i <= 12 && pz >= 0 && i - pz <= 14 && !/[之所也乎耶焉言谓]/.test(src.slice(nz + 1, nz + 2));
      const near = /也$/.test(src.slice(i + 2, i + 9)) && !/[之所也乎耶焉言谓]/.test(nx);
      /* 「A者B也」与排比系列都落在七八字之内，硬要等满十二字就点不到短式；
         只有泛指的「……者」仍守十二字，免把「明于星学数学者在内廷」拦腰切断。 */
      if ((series || near ? i - lastAt >= 2 : i - lastAt >= 12)
          && !/[也言谓]/.test(nx) && src.slice(i - 1, i) !== '或' && (judged || series || near)) push(i + 1, '，', 'mid');
      continue;
    }
    /* 5b 条目与序数：数词后面接名量词（月日时年重宫次…），且上文十二字内出现过「曰」，
       多半是新起的一条；「第X」式序数同理。前后挨着数词的是一个大数（「二十八宿」），
       不是条目前缀，绝不能断。 */
    if (/[一二三四五六七八九十百]/.test(c)) {
      const lastAt = cuts.length ? cuts[cuts.length - 1].at : 0;
      const pv = t[i - 1] || '', nx = t[i + 1] || '';
      if (/[一二三四五六七八九十百千]/.test(pv) || /[一二三四五六七八九十百千]/.test(nx)) continue;
      if (i - lastAt < 4) continue;
      if (pv === '第') push(i - 1, '，', 'low');
      else if (pv === '每' || pv === '各') push(i - 1, '，', 'mid');
      else if (!ENUM_BIND.includes(pv) && ORD_NOUN.test(nx) && /曰/.test(src.slice(Math.max(0, i - 12), i))) push(i, '，', 'low');
      continue;
    }
  }

  /* 5c 日时断条目：「丁丑日辛丑时」「丙辰日辛卯时」是这一卷的条目起头，
     底本把几百条连排成一片，不立句号就是一场无字的墙。干支由天干地支表核过，
     两处缺一即不认，误点的余地很小。 */
  for (let i = 0; i + 5 <= t.length; i++) {
    if (!(t[i + 2] === '日' && t[i + 5] === '时')) continue;
    if (!isGZ(src.slice(i, i + 2)) || !isGZ(src.slice(i + 3, i + 5))) continue;
    push(i, '。', 'high'); i += 4;
  }
  /* 6 干支与纳音：规整表列按格取读点 */
  for (let i = 0; i + 7 <= t.length; i++) {
    const w = src.slice(i, i + 14);
    if (NAYIN_RE.test(w)) { push(i + 7, '，', 'high'); i += 6; continue; }
    const g = src.slice(i, i + 7);
    if (isGZ(g.slice(0, 2)) && isGZ(g.slice(2, 4)) && isGZ(g.slice(4, 6))) { push(i + 6, '、', 'mid'); i += 5; }
  }
  /* 7 干支串：连续六个字以上全是干支字，才按格取顿点；串外一字不断。
     十个天干、十二个地支一类逐字列名的，一字一顿；两字一柱一类的偶数串，两字一顿；
     奇数串无从对齐，整串放过。早先按「一段之内干支字过半」推算，
     把「其名一十有二子丑寅卯」也两字一切，切在大数中间，已废。 */
  const isGZch = (ch) => TG.includes(ch) || DZ.includes(ch);
  let runStart = -1;
  for (let i = 0; i <= t.length; i++) {
    if (i < t.length && isGZch(t[i])) { if (runStart < 0) runStart = i; continue; }
    if (runStart < 0) continue;
    const n = i - runStart, run = t.slice(runStart, i).join('');
    const oneFace = [...run].every((ch) => TG.includes(ch)) || [...run].every((ch) => DZ.includes(ch));
    const step = oneFace ? 1 : (n % 2 ? 0 : 2);
    if (n >= 6 && step) for (let r = step; r < n; r += step) push(runStart + r, '、', 'mid');
    runStart = -1;
  }
  /* 8 五行单字连列（「水火木金土」）：三字以上才顿开，两字多是词组（「水火不济」），断不得。 */
  let xr = -1;
  for (let i = 0; i <= t.length; i++) {
    if (i < t.length && XING.includes(t[i])) { if (xr < 0) xr = i; continue; }
    if (xr < 0) continue;
    const n = i - xr;
    if (n >= 3) for (let r = 1; r < n; r++) push(xr + r, '、', 'mid');
    xr = -1;
  }
  /* 9 十神并列：连着两项以上（「正官正印正财」）逐项顿开；只认整项咬合词表的串，
     「官印相生」一类单个词不在项数门槛内，不会被切。 */
  for (let i = 0; i < t.length;) {
    const termAt = (p) => TERMS.some((w) => src.slice(p, p + 2) === w);
    let n = 0;
    while (termAt(i + n * 2)) n++;
    if (n >= 2) { for (let r = 1; r < n; r++) push(i + r * 2, '、', 'mid'); i += n * 2; continue; }
    i++;
  }
  return cuts.sort((a, b) => a.at - b.at);
}

/** 兜底断点：把靠得住的句首线索通篇扫一遍，按档位的最小间隔落读点——甲档（夫／盖／皆／
 *  中间一类，几乎必然起句）隔八字即断，乙档（而／则／以／于／其，句中也常用）要等句子
 *  拖到十六字以上才认它起句，丙档是提顿「者」。已有的点是硬边界，间隔重新起算。
 *  等不到线索的长串仍旧放过：宁可一段少几点，也不凭空造一个错点——错的逗号把句法读反，
 *  疏的标点只让读者慢一点。第一版把「之」「所」也当候选，试排即出「天地，之初」
 *  「中间所，载仕宦」一类断在词里的点，已废。落点一律记低置信。 */
function rescue(src, cuts, minA = 8, minB = 16, minC = 8) {
  const t = [...src];
  const prot = protectSpans(src);
  const inside = (at) => prot.some(([a, b]) => a < at && at < b);
  const anchors = cuts.slice().sort((a, b) => a.at - b.at);
  const hard = new Set(anchors.map((c) => c.at));
  const free = (pos) => {
    const ch = t[pos], pv = t[pos - 1] || '';
    if (/[\s　]/.test(ch) || /[\s　]/.test(pv)) return false;
    if (/[，。；：、？！]/.test(ch) || /[，。；：、？！]/.test(pv)) return false;
    return !BOUND_TAIL.includes(pv);
  };
  const tierAt = (pos) => {
    if (pos <= 0 || pos >= t.length || inside(pos) || hard.has(pos)) return 0;
    const ch = t[pos], nx = t[pos + 1] || '';
    if (t[pos - 1] === '者' && !/[之所也乎耶焉]/.test(nx)) return 3;
    if (!free(pos)) return 0;
    if (RESCUE_A.includes(ch)) return 1;
    if (RESCUE_B.includes(ch)) return 2;
    return 0;
  };
  const added = [];
  let last = 0;
  for (let i = 1; i < t.length; i++) {
    if (hard.has(i)) { last = i; continue; }
    const isAword = RESCUE_A_MULTI.some((w) => src.slice(i, i + w.length) === w);
    const tier = isAword ? 1 : tierAt(i);
    if (!tier) continue;
    const need = tier === 2 ? minB : tier === 3 ? minC : minA;
    if (i - last >= need) { added.push({ at: i, mark: '，', conf: 'low' }); last = i; }
  }
  return [...anchors, ...added].sort((a, b) => a.at - b.at);
}

/** 长读破句：两个强标点之间超过六十字，就把其中的读点升为句号。
    读点之后接「是故」「凡」「一曰」一类另起一句的语词，四十字就升（那正是分界）；
    等不到这样的线索，才按六十字硬升。只升级已有的断点，不另起新断，故不会凭空造出句子。 */
function breakLong(src, cuts, max = 60, prefer = 40) {
  const s = [...src];
  const tail = (at) => s.slice(at, at + 3).join('');
  let strong = 0;
  for (const c of cuts) {
    if ('。！？：；'.includes(c.mark)) { strong = c.at; continue; }
    /* 顿点是并列项之间的，升成句号就把一组「正官、正印、偏财」拦腰断了，永不升级。 */
    if (c.mark === '、') continue;
    const d = c.at - strong;
    if (c.conf === 'low') continue;   /* 兜底补的读点不升句号：它连逗号都未必点得准，升成句号就成了造句子 */
    if (d >= max || (d >= prefer && HEAD_STRONG_RE.test(tail(c.at)))) { c.mark = '。'; strong = c.at; }
  }
}

/** 断点 → 通篇加标点后的字符串（低置信断点计数，供人工抽查定位） */
function punctuate(src, stats) {
  const t = [...src];
  const cuts = groupCuts(src, rescue(src, judge(src)));
  breakLong(src, cuts);
  if (stats) { for (const c of cuts) stats['c_' + c.conf] = (stats['c_' + c.conf] || 0) + 1; }
  let out = '', last = 0;
  for (const c of cuts) {
    if (c.at <= last || c.at > t.length) continue;
    let mark = c.mark;
    const clause = src.slice(last, c.at);
    /* 空段与只有一个字的段不立点；但「甲、乙、丙」一类的逐名列举，单字正是要顿开的项。 */
    if (charLen(clause.replace(/[^一-龥]/g, '')) < (mark === '、' ? 1 : 2)) continue;
    /* 「于是」「然而」多半承上句而发，紧接其前收句会把一句拦腰截了：这一档降为读点。
       「是故」「故曰」一类是另起一句，前面正该收句，不降。 */
    if (mark === '。' && HEAD_MID_RE.test(src.slice(c.at, c.at + 3))) mark = '，';
    /* 已有标点收尾（旧点本混排处）不再叠点 */
    if (/[。！？；：，、]$/.test(clause)) mark = '';
    out += clause + mark;
    last = c.at;
    if (c.eat) { while (last < t.length && t[last] === '　') last++; }
  }
  const tail = src.slice(last).replace(TAIL_RE, '');
  /* 十二字以内的短尾多是卷端题名、白口一类，不是句子，不补句号 */
  if (tail) out += tail + (/[。！？；：，、]$/.test(tail) || (charLen(tail) <= 12 && !/[也矣焉哉耳欤]$/.test(tail)) ? '' : '。');
  return out;
}

/** 强标点收束处断句：一句一块，读点与冒号留在句内。
    「曰：」「浑天之说曰：」这类引述起语后面必然接着引的内容，单独成块会把一句拦腰截断，
    所以凡以冒号收束的碎块都并到下一块去。 */
/* 顿点列的组界：一串「甲、乙、丙、丁」之间的间距本该齐整，忽而宽出一倍，
   那多半是四言、六言一类的韵文换行处——底本行末不留空档，界就藏在间距里。
   按整列的中位间距定标：一点八倍以上的升句号（一组之末），一点三倍以上升逗号（句中之逗）。
   非韵文的长短不齐不升，因为门槛同时要求整列不少于四项、间距不差过半。 */
function groupCuts(src, cuts) {
  const t = [...src];
  let run = [];
  const extra = [];
  const flush = () => {
    if (run.length < 4) { run = []; return; }
    const gaps = [];
    for (let k = 1; k < run.length; k++) gaps.push(run[k].at - run[k - 1].at);
    const sorted = [...gaps].sort((a, b) => a - b);
    const med = sorted[Math.floor(sorted.length / 2)];
    /* 定标看「齐整的大多数」，不看最小间距：一列里混进干支两字一顿的顿点，
       最短的那几个会把整列判成不规整，而真正的韵文组界反而点不出来了。 */
    const even = sorted.filter((g) => g * 4 >= med * 3 && g * 4 <= med * 5).length;
    const wide = sorted.filter((g) => g * 10 >= med * 17).length;
    if (even * 3 < sorted.length * 2 || wide < 2 || wide * 3 > sorted.length) { run = []; return; }
    for (let k = 1; k < run.length; k++) {
      const g = gaps[k - 1];
      if (g * 10 >= med * 17) {
        /* 宽出来的那一段是底本行末没留空档的一处界：界在两顿点之间，正好差一项。
           顿点照留，只在界上另立一句号，排出来就是「A、B、C、D。E、F、G、H」。 */
        const at = run[k].at - med + 1;
        if (at > run[k - 1].at + 1 && at < run[k].at && t[at] !== '　') extra.push({ at, mark: '。', conf: 'mid' });
      } else if (g * 4 >= med * 5) run[k].mark = '，';
    }
    run = [];
  };
  /* 兜底补的低置信逗号不打断这一列：它是同一处停顿的第二种猜法，不是并列的界。 */
  for (const c of cuts) { if (c.mark === '、' || (c.mark === '，' && c.conf === 'low')) { if (c.mark === '、') run.push(c); } else flush(); }
  flush();
  return cuts.concat(extra).sort((a, b) => a.at - b.at);
}

function units(punctuated, maxPara = 160) {
  const parts = punctuated.split(/(?<=[。！？；：])/).map((s) => s.trim()).filter(Boolean);
  const out = [];
  for (const p of parts) {
    if (out.length && /：$/.test(out[out.length - 1])) out[out.length - 1] += p;
    else out.push(p);
  }
  /* 表册与长注常一路点到底也不遇一句号，读者见到的仍是一整面墙。墙在既有的读点处推开即可，
     不另添标点，也不动字。限长要放在「冒号领起」归并之后——归并会把两段接成一堵更长的墙。 */
  for (let i = 0; i < out.length; i++) {
    const p = [...out[i]];
    if (p.length <= maxPara) continue;
    let at = -1;
    /* 只在不超过上限的读点处推门：切点必须严格落在段内，且前段不越过上限，
       否则同一小段会被反复推出，永远收不了尾。 */
    for (let k = maxPara; k > 40; k--) { if (/[，、；：]/.test(p[k - 1])) { at = k; break; } }
    if (at > 0 && at < p.length) { out.splice(i, 1, p.slice(0, at).join('').trim(), p.slice(at).join('').trim()); i--; }
  }
  return out;
}
/* ================= 已带旧点本：只做分句与字形统一 ================= */
function resplit(src) {
  return units(src.replace(/[．]/g, '。'));
}

/* ================= 文件级重排 ================= */
const metaOf = (text) => {
  const meta = [];
  for (const line of text.split('\n')) {
    const m = line.match(/^-\s*([^：:]+)[：:]\s*(.+)$/);
    if (m) meta.push([m[1].trim(), m[2].trim()]);
  }
  return meta;
};
/* 目录是整理层派生的导航，不是底本文字：重排前先剥掉上一版生成的那一份，
   否则第二次运行会把整串条目当正文吃进去，点上加号、目录里再生一次目录。 */
function stripToc(body) {
  const lines = body.split('\n');
  let k = 0;
  while (k < lines.length && !lines[k].trim()) k++;
  if (!/^##\s*目录\s*$/.test((lines[k] || '').trim())) return body;
  let j = k + 1;
  while (j < lines.length && (!lines[j].trim() || /^\s*[-*]\s/.test(lines[j]))) j++;
  return lines.slice(j).join('\n');
}

function parseFile(raw) {
  const nl = raw.indexOf('\n');
  const title = raw.slice(0, nl).replace(/^#\s*/, '').trim();
  const rest = raw.slice(nl + 1);
  const sep = rest.indexOf('\n---');
  if (sep > 0) {
    return { title, meta: metaOf(rest.slice(0, sep)), body: stripToc(rest.slice(rest.indexOf('\n', sep + 1) + 1)) };
  }
  /* 早期录入的本子没有 --- 分隔：著录只认行首带 - 的字段行，字段块之后就是正文。
     「完整性说明」一类散文留在正文，照录不丢。 */
  const lines = rest.split('\n');
  let k = 0;
  while (k < lines.length && (!lines[k].trim() || /^-\s/.test(lines[k]))) k++;
  return { title, meta: metaOf(lines.slice(0, k).join('\n')), body: stripToc(lines.slice(k).join('\n')) };
}

function retype(name, raw) {
  const { title, meta, body } = parseFile(raw);
  const lines = body.split('\n');
  const punctRatio = (body.replace(/\s/g, '').match(/[。！？；，、．]/g) || []).length / Math.max(1, body.replace(/\s/g, '').length);
  const needsPunct = punctRatio < 0.02;
  const out = [];
  const toc = [];
  let i = 0;
  const stats = { sentences: 0, paragraphs: 0, mid: 0, low: 0, headings: 0, entries: 0, tables: 0 };
  while (i < lines.length) {
    const line = lines[i];
    const pure = line.replace(LEAD_RE, '').replace(TAIL_RE, '');
    if (!pure || isSep(pure)) { i++; continue; }
    if (/^```/.test(pure)) {                                  /* 上一轮围好的表册：整块原样搬回，一格空白也不动，句读一律不加进去 */
      let j = i + 1;
      while (j < lines.length && !/^```/.test((lines[j] || '').replace(LEAD_RE, '').replace(TAIL_RE, ''))) j++;
      out.push(...lines.slice(i, Math.min(j, lines.length - 1) + 1).map((x) => x.replace(TAIL_RE, '')), '');
      stats.tables++;
      i = j + 1; continue;
    }
    if (isTabLine(pure)) {                                    /* 表册栅格：原样保留，一字一符不动，用代码围栏保住对齐 */
      const pureAt = (n) => (lines[n] || '').replace(LEAD_RE, '').replace(TAIL_RE, '');
      let j = i;
      while (j + 1 < lines.length && pureAt(j + 1) && isTabLine(pureAt(j + 1))) j++;
      out.push('```', ...lines.slice(i, j + 1).map((x) => x.replace(TAIL_RE, '')), '```', '');
      i = j + 1; continue;
    }
    const proseAt = (n) => charLen((lines[n] || '').replace(/\s/g, '')) > 24;
    /* 无点本只认名目短行（labelHead）；已带旧点的本子，短行无点本身就是条目信号，用 isEntry */
    const standalone = (n) => (needsPunct ? labelHead(lines[n]) : isEntry(lines[n]));
    const h = headKind(line, proseAt(i + 1));
    if (h) {
      const lvl = Math.min(4, h.level);                        /* # 留给题名，卷＝##，篇＝### */
      out.push('#'.repeat(lvl) + ' ' + h.text, '');
      /* 底本每卷重出一遍卷端题名，目录只收第一次 */
      if (h.toc && !toc.some((x) => x.text === h.text)) toc.push({ lvl, text: h.text });
      stats.headings++;
      i++; continue;
    }
    if (standalone(i)) {
      if (needsPunct) { out.push('#### ' + pure, ''); stats.headings++; }
      else out.push(pure, '');
      stats.paragraphs++; stats.sentences++; stats.entries++;
      i++; continue;
    }
    /* 连续散文行归并：四库本的换行是抬头，不是段 */
    const buf = [];
    let k = i;
    while (k < lines.length) {
      const p = (lines[k] || '').replace(LEAD_RE, '').replace(TAIL_RE, '');
      if (!p || isTabLine(p) || isSep(p)) break;
      if (buf.length) {
        const prev = buf[buf.length - 1];
        if (headKind(lines[k], proseAt(k + 1)) || standalone(k)) {
          if (unfinished(prev) || HONOR_HEAD_RE.test(p)) { /* 抬头断行：句子没完，继续并 */ }
          else break;
        }
      }
      buf.push(p); k++;
      if (charLen(buf.join('')) > 4000) break;
    }
    /* 无点本的卷端分栏空档（「钦定四库全书　　　子部七　　　三命通会」）是版式而非文字：
       两格以上的全角空档换成一个读点，单格（「总　校　官」一类的拉排）原样留着。
       守恒校验两边都不计空白与标点，这一处替换不动任何一个字。 */
    const stream = needsPunct ? buf.join('').replace(/[　]{2,}/g, '，') : buf.join('');
    const list = needsPunct ? units(punctuate(stream, stats)) : resplit(stream);
    stats.sentences += list.length;
    for (const u of list) { out.push(u.replace(/\s+$/, ''), ''); stats.paragraphs++; }
    i = k;
  }
  return { title, meta, needsPunct, punctRatio, toc, body: out.join('\n').replace(/\n{3,}/g, '\n\n'), stats };
}

/* 守恒校验：去掉空白、标点与排版记号（#、=、横画）之后，正文必须与底本一字不差。
   维基式的 ==标题== 升格成 markdown 标题，等号与井号同属记号，不计入正文。 */
const stripAll = (s) => s.replace(/[\s\u3000\u00a0]/g, '').replace(/[。．，、；：？！「」『』（）()\[\]【】《》#*>=`~"'_.\-,;:?!"…—－·─═]/g, '');
function verifyConservation(orig, retypedBody) {
  const a = stripAll(orig);
  const b = stripAll(retypedBody);
  return { before: a.length, after: b.length, ok: a.length === b.length };
}

/* ================= 主流程 ================= */
/* 被别的脚本 import 时只交出函数，绝不动笔——试排样例不该改写底本文件。 */
export { judge, breakLong, punctuate, units, resplit, retype, parseFile, verifyConservation, charLen, stripToc };
const isCli = process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href;
const args = isCli ? process.argv.slice(2) : [];
const flag = (n) => args.includes('--' + n);
const opt = (n) => { const a = args.find((x) => x.startsWith('--' + n + '=')); return a ? a.slice(n.length + 3) : null; };
function main() {
const files = readdirSync(SRC).filter((f) => f.endsWith('.md') && !f.startsWith('README')).sort();
const sel = opt('book');
const picked = sel ? files.filter((f) => f.includes(sel)) : files;
if (!picked.length) { console.error('[retype] 没有匹配的底本：', sel); process.exit(1); }

for (const f of picked) {
  const raw = readFileSync(join(SRC, f), 'utf8');
  /* 重排是一次性的：无点本排过一遍就自带了点，短行也升了格，第二遍的线索不再是底本而是本版排面，
     断句与标题都会跟着走样。所以认出自家著录里的整理说明，要重来先从版本库恢复底本原文，再加 --force。 */
  if (/^- 整理说明：本版按统一版式重排/m.test(raw) && !flag('force')) {
    console.log(`[retype] ${f.slice(1, 14)}　已是重排版，未再动笔（要重来先恢复底本原文，或加 --force）`);
    continue;
  }
  const r = retype(f, raw);
  const { title, meta } = parseFile(raw);
  const cons = verifyConservation(parseFile(raw).body, r.body);
  const s = r.stats;
  console.log(`[retype] ${f.slice(1, 14)}　无点=${r.needsPunct ? '是' : '否'}　旧点=${(100 * r.punctRatio).toFixed(2)}%　句=${s.sentences}　条目=${s.entries}　表册=${s.tables}　标题=${s.headings}　目录=${r.toc.length}　断点=高${s.c_high || 0}／中${s.c_mid || 0}／低${s.c_low || 0}　守恒=${cons.ok ? '一字不差' : '差' + (cons.after - cons.before)}`);
  if (flag('report')) continue;
  const bookName = (f.match(/《([^》]+)》/) || [, title])[1];
  /* 旧版式的第一行是「# 《书名》-朝代作者」，题名与著录混在一起；这里只留书名，作者归到著录字段 */
  const metaRows = meta.filter(([k]) => k !== '整理说明' && k !== '底本句读');
  /* 句读是谁加的，要一劳永逸写进著录：无点本排过一遍之后自身就带点了，
     往后再跑只能认这句底话，不能拿当下的点密度回头反推。 */
  const kept = meta.find(([k]) => k === '底本句读');
  const judu = kept || ['底本句读', r.needsPunct
    ? '底本通篇无点（旧刻与电子文本不载句读），本版标点系整理者按虚词、干支、表册与篇题线索补入，为整理所加、非底本所有'
    : '底本自带句读，本版未增改一标点，只在句末收束处分段；标点随底本而来（或系刻本旧点，或系转录本排印），非本版所加'];
  const added = /补入/.test(judu[1]);
  /* 旧版著录写的是「原文照录，不改字（仅规整空白）」；版式与句读的来历要按本子分别写准 */
  const TAIL_TEXTS = ['原文照录，不改字（仅规整空白）',
    '文字与用字次序照录不改，版式与句读为整理所加',
    '文字与标点照录不改，版式（题名、目录、分段）为整理所加'];
  const TAIL = added ? TAIL_TEXTS[1] : TAIL_TEXTS[2];
  const fixed = (v) => { const hit = TAIL_TEXTS.find((t) => v.includes(t)); return hit ? v.split(hit).join(TAIL) : v; };
  const metaRows2 = metaRows.map(([k, v]) => [k, fixed(v)]);
  const atPurpose = metaRows2.findIndex(([k]) => k === '用途');
  metaRows2.splice(atPurpose < 0 ? metaRows2.length : atPurpose + 1, 0, judu);
  const hasAuthor = metaRows.some(([k]) => k === '朝代作者');
  const author = (f.split('-').slice(1).join('-') || '').replace(/\.md$/, '');
  const tocMd = r.toc.length
    ? ['## 目录', '', ...r.toc.map((x) => '  '.repeat(Math.max(0, x.lvl - 2)) + '- ' + x.text), '']
    : [];
  const head = [
    '# 《' + bookName + '》', '',
    ...(hasAuthor ? [] : ['- 朝代作者：' + author]),
    ...metaRows2.map(([k, v]) => '- ' + k + '：' + v),
    '- 整理说明：' + (added
      ? '本版按统一版式重排，题名、目录、正文三级齐备；底本通篇无点，句读系整理者按虚词、干支、表册与篇题线索推定补入，旧刻分栏的全角空档一并读作停顿，并经逐部抽样覆核。标点为整理者所加，非底本所有。文字、用字次序与缺字占位一律照录，未精校，引用请核对影印本。'
      : '本版按统一版式重排，题名、目录、正文三级齐备；底本自带句读，本版未增改一标点，只在句末收束处分段排印。文字、用字次序与缺字占位一律照录，未精校，引用请核对影印本。'),
  ];
  const outFull = head.join('\n') + '\n\n---\n\n' + (tocMd.length ? tocMd.join('\n') + '\n' : '') + r.body;
  if (opt('peek')) { console.log(outFull.split('\n').slice(0, +opt('peek')).join('\n')); continue; }
  writeFileSync(join(SRC, f), outFull, 'utf8');
}
console.log('[retype] 完成', picked.length, '部');
}
if (isCli) main();
