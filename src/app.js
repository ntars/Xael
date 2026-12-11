/* 玄玖灵犀 Xael —— 界面层（以 Qoder 全新重建，不含任何第三方运行时依赖）
 * 三张面孔：总览（宣传）、算法台（复现与依据）、文献（底本与阅读）。
 * 合规基线：这里只呈现「古籍文献的确定性规则复现」与「古典文本原样引述」，不为任何人占卜。
 * 措辞基线：界面自撰文案只用中文规范标点，不用箭头、间隔号、斜杠或 emoji 代替词语；
 *   底本原文、篇名与书名属原样引述，其中符号一字不改。 */
import { solarToJdn, weekday, fromDayNo } from '@core/calendar/julian.js';
import { sunLon, newMoonJDE, jdeToBeijing } from '@core/calendar/astronomy.js';
import { solarTermsTable } from '@core/calendar/solar-terms.js';
import { daySexagenary, yearSexagenary, monthSexagenary, zodiacSign } from '@core/calendar/sexagenary.js';
import { solarToLunisolar } from '@core/calendar/lunisolar.js';
import { ic, ICON } from './ui/icons.js';
import { layoutBlocks, normText, normToRaw, blocksHtml } from './ui/segments.js';
import { trace, centerOf, landOf } from './ui/trace.js';
import { mountDial } from './ui/dial.js';
import { roving } from './ui/roving.js';
import { BOARD_TOTAL, PLATE_TOTAL } from './ui/board-meta.js';
import { initPwa } from './ui/pwa.js';

const D = { graph: [], books: [], reverse: {}, evidence: [], byKey: {}, byId: {}, shortToKey: {} };
const view = document.getElementById('view');
const mast = document.querySelector('.mast');

/* 十二支门类（§24.3 四库七属主干 + 五层补充）—— 侧栏按支分组折叠 */
const SYS = [
  ['1 数学之属', ['taixuan']],
  ['2 占候之属', ['astrology-cn', 'almanac', 'lunisolar-convert']],
  ['3 相宅相墓', ['fengshui', 'flying-stars', 'eight-mansions']],
  ['4 占卜之属', ['lingqi', 'divination-slips']],
  ['5 命书相书', ['xiangs', 'naming', 'four-pillars', 'luck-cycles', 'chart-patterns', 'symbolic-stars', 'purple-star', 'transformations']],
  ['6 阴阳五行', ['misc']],
  ['7 杂技术之属', ['dreams']],
  ['8 三式独立', ['jinkoujue', 'mystic-gates-hour', 'mystic-gates-day', 'mystic-gates-quarter', 'mystic-gates-mirror', 'mystic-gates-year-month', 'mystic-gates-flying', 'mystic-gates-patterns', 'six-ren', 'six-ren-bifa']],
  ['9 民间术数', ['jianchu']],
  ['10 道教术数', []],
  ['11 少数民族术数', ['meizhong']],
  ['12 文献通论', ['shushu']],
];
const sysOf = (k) => (SYS.find(([, a]) => a.includes(k)) || ['其他'])[0];

/* 中性化学术名（只改前端展示，内核一字不动） */
const NEUTRAL = {
  'four-pillars': '四柱干支构造', 'luck-cycles': '大运推步构造', 'chart-patterns': '子平格局规则', 'symbolic-stars': '神煞取法规则',
  'purple-star': '紫微安星规则', 'transformations': '紫微四化规则',
  'mystic-gates-hour': '奇门时家式盘', 'mystic-gates-day': '奇门日家式盘', 'mystic-gates-quarter': '奇门刻家式盘',
  'mystic-gates-mirror': '奇门宝鉴日奇', 'mystic-gates-year-month': '奇门年月式盘', 'mystic-gates-flying': '奇门飞盘式盘', 'mystic-gates-patterns': '奇门格局规则',
  'six-ren': '六壬课式构造', 'six-ren-bifa': '六壬毕法赋条目',
  'six-lines': '六爻纳甲装卦', 'six-lines-strength': '六爻旺衰规则', 'plum-blossom': '梅花易数起卦',
  'flying-stars': '玄空飞星布局', 'eight-mansions': '八宅游年方位',
  'almanac': '传统历书条目', 'lunisolar-convert': '朔望节气换算',
  'taixuan': '太玄三方九州立数', 'lingqi': '灵棋三经四纬构卦', 'jinkoujue': '金口诀十干起式',
  'jianchu': '建除十二值日神', 'shushu': '术数类七属目录', 'meizhong': '少数民族术数（占位）',
  'astrology-cn': '七政周天周期', 'xiangs': '相法五行五官', 'naming': '命名天干方位', 'dreams': '梦占四法',
  'divination-slips': '签占诸葛神数', 'misc': '五运六气', 'fengshui': '八宅命卦游年',
};
/* 问句参数只给内核真会读的规则：六爻两家按事类取用神，六壬只从问句认「本命某支／虚岁N」以推行年。
 * 毕法赋、梅花、奇门时家的出料不读事类（奇门时家只认年家月家等家别字样），给框子等于收一个不用的参数。 */
const QUERY_FIELDS = {
  'six-lines': { label: '事类参数（规则里的取用依据，可留空）', chip: '事类参数' },
  'six-lines-strength': { label: '事类参数（规则里的取用依据，留空则不取用）', chip: '事类参数' },
  'six-ren': { label: '本命与虚岁（行年之据，如「本命子 虚岁35」，可留空）', chip: '本命虚岁注语' },
};
const labelOf = (f) => NEUTRAL[f.key] || neutralize(f.shortName);
/* 展示层中性化：内核按原文计算，这里只把「术数服务」式措辞改写为「历元与规则」式措辞 */
function neutralize(t) {
  return String(t || '')
    .replace(/【八字排盘】/g, '【四柱干支构造】').replace(/八字排盘/g, '四柱干支构造')
    .replace(/【黄历宜忌】/g, '【传统历书条目】').replace(/今日宜忌/g, '当日历书条目')
    .replace(/【毕法赋\u65ad\u8bfe】/g, '【毕法赋规则条目】')
    .replace(/命主（男）/g, '历元（乾）').replace(/命主（女）/g, '历元（坤）')
    .replace(/（男，/g, '（乾，').replace(/（女，/g, '（坤，')
    .replace(/命主/g, '该历元').replace(/这位缘主/g, '该历元').replace(/缘主/g, '该历元')
    .replace(/您/g, '使用者').replace(/你/g, '使用者');
}

const h = (s) => String(s ?? '').replace(/[&<>]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' }[c]));
const at = (s) => h(s).replace(/"/g, '&quot;').replace(/'/g, '&#39;');
const pad = (n) => String(n).padStart(2, '0');
/* 底本篇幅只有一档口径，就照那一档说：build-data 里的 chars 是不计空白的字符数（含标点），不是字节。
 * 除以 1024 再称作「千字」或「兆字节」，等于把同一个数读成两种量纲。 */
const lenCn = (n) => n >= 1e6 ? `${(n / 1e4).toFixed(0)} 万字` : n >= 1e5 ? `${(n / 1e4).toFixed(1)} 万字` : `${Math.round(n / 1e3)} 千字`;
const gradeChip = (g) => (['A', 'B', 'C'].includes(g) ? `<span class="grade grade-${g}">${g}</span>` : '');
const j = (p) => fetch('./data/' + p).then((r) => r.json());
const RNG = { y: [1901, 2100], m: [1, 12], d: [1, 31], h: [0, 23], mi: [0, 59] };
const RNG_TEXT = `${RNG.y[0]} 至 ${RNG.y[1]} 年`;
const FIELD = { y: '年', m: '月', d: '日', h: '时', mi: '分' };
const EKEYS = ['y', 'm', 'd', 'h', 'mi'];

const nowEpoch = () => {
  const t = new Date();
  return { y: t.getFullYear(), m: t.getMonth() + 1, d: t.getDate(), h: t.getHours(), mi: t.getMinutes(), g: 'male' };
};
const state = { epoch: nowEpoch(), feat: SYS[0][1][0], last: null, sig: '' };
const cn = (n) => String(n).replace(/\d/g, (x) => '〇一二三四五六七八'[+x] || x);

/* 输入法回车是确认候选词，不是提交 */
function onEnter(el, fn) {
  el.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' && !e.isComposing && e.keyCode !== 229) { e.preventDefault(); fn(); }
  });
}
/* 越界就夹回来并当场说明，不静替换使用者填的数 */
function clampNum(el, lo, hi, dft, label, warn, echo = true) {
  /* 无框即无输入可校验：静默按上一值计。数图一类不依历元的版面就走这条路。 */
  if (!el) return dft;
  const raw = String(el.value).trim();
  if (raw === '') {
    /* 留空就按上一值计，并把归一后的数回写进框：提示与框内不一致会让人怀疑算的是另一回事 */
    if (echo && el) el.value = dft;
    if (warn) warn.push(`「${label}」留空，按 ${dft} 计`);
    return dft;
  }
  const n = Number(raw);
  if (!Number.isFinite(n) || n % 1) {
    const c = Math.min(hi, Math.max(lo, Number.isFinite(n) ? Math.round(n) : dft));
    if (echo && el) el.value = c;
    if (warn) warn.push(`「${label}」需取 ${lo} 至 ${hi} 的整数，按 ${c} 计`);
    return c;
  }
  if (n < lo || n > hi) {
    const c = Math.min(hi, Math.max(lo, n));
    if (echo && el) el.value = c;
    if (warn) warn.push(`「${label}」超出 ${lo} 至 ${hi}，按端点 ${c} 计`);
    return c;
  }
  return n;
}
const readEpoch = (warn, live) => {
  /* live：输入过程中的即时重算，不改写框内、不出警告——正在打「202」的人不该被拦腰改成 1901 */
  const w = live ? [] : warn;
  const out = {};
  for (const key of EKEYS) out[key] = clampNum(document.getElementById('e' + key), RNG[key][0], RNG[key][1], state.epoch[key], FIELD[key], w, !live);
  const g = document.getElementById('eg');
  out.g = g ? g.value : state.epoch.g;
  return out;
};
/* 日必须真存在。2 月 30 日这类输入会被 Date 顺延成 3 月 2 日，照算等于替人改了一次历元；
 * 这里只拦不改，把该月止于几日说清。 */
function epochIssue(e) {
  const last = new Date(Date.UTC(e.y, e.m, 0)).getUTCDate();
  return e.d > last ? `${e.y} 年 ${e.m} 月只有 ${last} 日，没有 ${e.d} 日。请把「日」改到 1 至 ${last} 再算。` : '';
}
const kernelEpoch = (e) => ({ y: e.y, m: e.m, d: e.d, h: e.h, minute: e.mi, gender: e.g, name: '', yearMonthOnly: false, yearOnly: false });

/* ---- 内核历法中间量：仪表、推演条、历法换算共用同一套实现 ---- */
function termAround(y, m, d, hh, mi) {
  const stamp = (t) => solarToJdn(t.y, t.m, t.d) * 1440 + t.hh * 60 + t.mm;
  const now = solarToJdn(y, m, d) * 1440 + hh * 60 + mi;
  let prev = null, next = null;
  for (const yy of [y - 1, y, y + 1]) {
    const tab = solarTermsTable(yy);
    for (const k of Object.keys(tab)) {
      const s = stamp(tab[k]);
      if (s <= now && (!prev || s > prev.s)) prev = { name: k, s, t: tab[k] };
      if (s > now && (!next || s < next.s)) next = { name: k, s, t: tab[k] };
    }
  }
  return { prev, next };
}
function ladderHtml(e) {
  let rows = [];
  try {
    const jdn = solarToJdn(e.y, e.m, e.d);
    const tt = termAround(e.y, e.m, e.d, e.h, e.mi);
    rows = [['儒略日数', String(jdn)], ['干支纪日', daySexagenary(e.y, e.m, e.d)],
      ['太阳视黄经', sunLon(jdn).toFixed(3) + '°'], ['最近节气', tt.prev ? tt.prev.name : '节气表区间之外']];
  } catch { return ''; }
  return `<ul class="ladder">${rows.map(([k, v]) => `<li><span class="rk">${h(k)}</span><b class="rv">${h(v)}</b></li>`).join('')}</ul>`;
}

/* ---- 来源与版权页 ---- */
function renderSources() {
  view.innerHTML = '<div class="wrap"><h1>来源与版权</h1><p>页面由构建期从 SOURCES.json 自动生成，见 <code>scripts/gen-sources.mjs</code>。'
    + '点击导航「来源与版权」进入 <a href="./sources.html">独立页面</a>，或在此查看书目摘要。</p></div>';
}

/* ---- 路由 ---- */
const ROUTES = ['home', 'algo', 'books', 'read', 'sources'];
let seq = 0, navPending = false, unmountDial = null, unmountPan = null, unmountRead = null, landOn = null, focusSearch = false;
/* 文本出料表（render/index.js）会传递性拉进全部算法内核——含 77KB 金口章句、周易数据、
 * 十个独立术数模块的数据表（D-04）：只在算法台进页时懒载一次，首屏只留计数/名录，不为此拉整包。 */
let TEXT_PACK = null, _textPromise = null;
function ensureTextPack() {
  if (!_textPromise) _textPromise = import('@core/features/render/index.js').then((m) => { TEXT_PACK = m.TEXT_PACK; return m; });
  return _textPromise;
}
/* 盘面（boards.js 169KB + pan-data 103KB + 一批内核算盘模块）只在算法台/盘面需要时加载，
 * 首屏只用到计数常量，不为此拉整包。加载一次后缓存。 */
let BOARDS = [], PLATES = [], boardById = () => null, _boardsPromise = null;
function ensureBoards() {
  if (!_boardsPromise) _boardsPromise = import('./ui/boards.js').then((m) => {
    BOARDS = m.BOARDS; boardById = m.boardById; PLATES = BOARDS.filter((b) => !b.feat);
    if (BOARDS.length !== BOARD_TOTAL || PLATES.length !== PLATE_TOTAL) {
      console.error('[Xael] 盘面计数与 board-meta 不符：BOARDS=' + BOARDS.length + ' PLATES=' + PLATES.length);
    }
    return m;
  });
  return _boardsPromise;
}
/* 兜底不是没有代价的：静默回退会把一个错门牌留在地址栏里，让人以为它指向的正是眼前这页。
 * routeCanon / routeNote 由渲染层在「丢弃了请求参数」时填写，路由收尾统一改牌并说明。 */
let routeCanon = '', routeNote = '', memoTop = 0;
const scrollMemo = {};
let curHash = '';
const nav = (tab, q) => { navPending = true; location.hash = '#/' + tab + (q ? '?' + q : ''); };

function syncMast() {
  /* --mast-h 只量会一直粘住的那一层；合规条随正文滚走，故报头与工具栏之间不留空带。
   * 首屏在位时的总高另记 --chrome-h，只给 .cover 算最小视觉高用。 */
  const h = Math.round(mast.offsetHeight);
  document.documentElement.style.setProperty('--mast-h', h + 'px');
  document.documentElement.style.setProperty('--chrome-h', Math.round(h + document.querySelector('.guard').offsetHeight) + 'px');
  const bar = view.querySelector('.rd-bar');
  document.documentElement.style.setProperty('--rd-bar-h', (bar ? Math.round(bar.offsetHeight) : 0) + 'px');
  const tab = (location.hash || '#/home').slice(2).split('?')[0] || 'home';
  document.querySelectorAll('.nav a').forEach((a) => {
    const on = a.dataset.tab === tab || (tab === 'read' && a.dataset.tab === 'books');
    if (on) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current');
  });
}

/* 窄屏目录是一横条：当前项往往排在组名之后很远处，进面时先把它拨到条的中段，
 * 只改这个容器的 scrollLeft，不动页面滚动。 */
function syncRail() {
  if (!matchMedia('(max-width:900px)').matches) return;
  const rail = view.querySelector('.rail');
  if (!rail) return;
  const cur = rail.querySelector('.rail-i[aria-current]');
  if (!cur) return;
  const rb = rail.getBoundingClientRect(), cb = cur.getBoundingClientRect();
  rail.scrollLeft += cb.left - rb.left - (rb.width - cb.width) / 2;
}

/* 目录列只留一个 Tab 落点：22 条规则、25 面盘各自占一席，键盘用户光是 Tab 出列就要几十次。
 * 列内改用方向键走位，Home/End 到首尾，Tab 照常出列。每次渲染的 .rail 是新节点，重挂一次即可。 */
function rovingRail() {
  const rail = view.querySelector('.rail');
  if (rail) roving(rail, '.rail-i');
}

/* 横滚容器自己说不出「还有内容」：只有真的溢出时才打 data-sx，随滚动位置换遮罩方向。
 * 遮罩本身是七档非线性采样，见 app.css 的 --sx-start／--sx-end/--sx-mid。
 * 窄屏目录条也在内：它平时排得下就不该淡掉右缘，淡了就必须真能滑。 */
const SX = '.tbl-wrap,.pan-stage,.rail';
function sxMark(el) {
  const max = el.scrollWidth - el.clientWidth;
  if (max <= 2) { el.removeAttribute('data-sx'); return; }
  /* 盘比屏宽时第一环贴的是左内边距而非零位：拿 0 当起点会在明明到头时还淡掉左缘。 */
  const at0 = parseFloat(getComputedStyle(el).paddingLeft) || 0;
  el.setAttribute('data-sx', el.scrollLeft <= at0 + 2 ? 'start' : el.scrollLeft >= max - 2 ? 'end' : 'mid');
}
/* 每个容器只挂一份监听：resize 会反复走到这里，同一条箭头函数每次都是新的，
 * 不记档的话一次窗口缩放就给同一容器叠一个 scroll 监听。 */
const sxSeen = new WeakSet();
function markScrollX() {
  for (const el of document.querySelectorAll(SX)) {
    sxMark(el);
    if (sxSeen.has(el)) continue;
    sxSeen.add(el);
    el.addEventListener('scroll', () => sxMark(el), { passive: true });
    /* 容器自己换了宽高（侧栏折行、字体尺寸变化）也要重算，不等窗口 resize。 */
    new ResizeObserver(() => sxMark(el)).observe(el);
  }
}

async function route() {
  routeCanon = ''; routeNote = '';
  const raw = location.hash || '#/home';
  if (raw !== curHash) scrollMemo[curHash] = Math.round(scrollY);
  curHash = raw;
  let body = raw.slice(2);
  const qi = body.indexOf('?');
  let tab = qi < 0 ? body : body.slice(0, qi);
  /* p 用 let：旧门牌换牌时要把整组查询串换掉 */
  let p = new URLSearchParams(qi < 0 ? '' : body.slice(qi + 1));
  /* 旧站链接不改内容，只换门牌 */
  if (tab === 'study') return nav('algo', 'k=' + (state.feat || D.graph[0].key));
  if (tab === 'library') return nav('books', p.toString());
  if (tab === 'reader') return nav('read', p.toString());
  if (tab === 'calendar') return nav('algo', 'v=calendar');
  if (tab === 'evidence') return nav('algo', 'v=evidence');
  if (tab === 'about') return nav('home');
  if (tab === 'boards') {
    /* 盘局并入算法台：老门牌的盘号换到同一页签内的新牌，认不出的才说一句。
     * 换牌后要改写地址本身，否则书签停在 #/boards，下一次进来还是旧门牌。 */
    await ensureBoards();
    const bid = p.get('b');
    const bd = bid ? boardById(bid) : null;
    const qs = !bid ? '' : bd ? (bd.feat ? 'k=' + bd.feat : 'p=' + bd.id) : '';
    tab = 'algo';
    p = new URLSearchParams(qs);
    if (bid && !bd) routeNote = `盘局已并入算法台，「${bid}」不是盘面编号，已打开算法台。`;
    routeCanon = '#/algo' + (qs ? '?' + qs : '');
  }
  if (!ROUTES.includes(tab) || !tab) {
    routeNote = `「${body.split('?')[0] || '空地址'}」不是本站的页签，已打开总览。`;
    routeCanon = '#/home';
    tab = 'home';
  }
  if (unmountDial) { unmountDial(); unmountDial = null; }
  if (unmountPan) { unmountPan(); unmountPan = null; }
  if (unmountRead) { unmountRead(); unmountRead = null; }
  const s = ++seq;
  /* 跨页导航先归零再换内容：内容先到、滚动后到，中间帧是错位的。
   * 归零一律用 instant，CSS 的 smooth 只留给页内落点（landOn）与检索跳转。 */
  const deep = /(^|&)(fs|fe|jump|q)=/.test(p.toString());
  const memo = !deep && scrollMemo[raw];
  memoTop = memo || 0;
  if (!landOn && !memo) window.scrollTo({ top: 0, left: 0, behavior: 'instant' });
  const run = { home: renderHome, algo: renderAlgo, books: renderBooks, read: renderRead, sources: renderSources }[tab](p, s);
  Promise.resolve(run).then(() => {
    if (s !== seq) return;
    syncMast();
    markScrollX();
    rovingRail();
    /* 先改牌再落点：备忘按地址记账，牌与账对不上，返回时就会丢掉滚动位置 */
    if (routeCanon && routeCanon !== location.hash) {
      history.replaceState(null, '', routeCanon);
      delete scrollMemo[raw];
      curHash = routeCanon;
    }
    if (routeNote) view.insertAdjacentHTML('afterbegin', `<p class="wrap route-note note st-miss" role="status">${h(routeNote)}</p>`);
    const land = landOn ? view.querySelector(landOn) : null;
    landOn = null;
    if (land) {
      window.scrollTo(0, Math.max(0, land.getBoundingClientRect().top + scrollY - mast.offsetHeight - 24));
      land.setAttribute('tabindex', '-1');
      land.focus({ preventScroll: true });
    } else if (memo) window.scrollTo({ top: memo, left: 0, behavior: 'instant' });
  });
}

/* ---- 总览 ---- */
/* ---- 总览 ---- */
function counts() {
  const cited = new Set();
  for (const f of D.graph) for (const c of f.cites || []) if (c.bookId && (c.status === '原文命中' || c.status === '整书')) cited.add(c.bookId);
  const grades = { A: 0, B: 0, C: 0 };
  for (const r of D.evidence) if (grades[r.grade] != null) grades[r.grade]++;
  const citeN = D.graph.reduce((n, f) => n + (f.cites || []).length, 0);
  const hit = D.graph.reduce((n, f) => n + (f.cites || []).filter((c) => c.status === '原文命中').length, 0);
  return { cited, grades, citeN, hit };
}

function renderHome() {
  const c = counts();
  const lone = D.graph.filter((f) => !(f.cites || []).some((x) => x.bookId && (x.status === '原文命中' || x.status === '整书'))).map(labelOf);
  const regs = SYS.map(([name, keys], i) => `<div class="reg-row">
      <span class="rn">${h(cn(i + 1))}</span>
      <h3 class="rf">${h(name)}<span>${keys.length} 项构造规则</span></h3>
      <p class="ri">${keys.map((k) => {
    const f = D.byKey[k];
    return f ? `<a href="${at('#/algo?k=' + f.key)}">${h(labelOf(f))}<i>${h(f.evidence?.grade || '')}</i></a>` : '';
  }).join('')}</p>
    </div>`).join('');
  const spines = D.books.map((b) => `<a class="spine" href="${at('#/read?book=' + b.id)}">
      <span class="st">《${h(b.title)}》</span>
      <span class="sf">${h(b.meta['朝代作者'] || '底本未标注')}<b>${b.citedBy ? b.citedBy + ' 处依据' : '通读'}</b></span>
    </a>`).join('');
  /* 场景与路径各说一遍：来的人先要判断「我这件事用得上用不上」，再要知道第一步点哪里。
     步骤里的控件名与台面上的字一字不差，否则照着走会断在半路；数目一律取运行时数据，不写死。 */
  const uses = [
    ['校勘与引注核对', '论文里引了一条古法断语，要回到原书看这一句前后的行文与用字。任一规则下方的「古籍出处」点书名即跳入该部底本并高亮所在段，出处状态与证据档并列在同一处。'],
    ['历日与干支换算', '简牍、墓志、文书上的日期要对上公历，或反过来。清单末的「历法换算」给出儒略日、农历、干支纪日与纪年月、节气交节与真朔时刻；「定朔定气历日对照」把一年的月朔、节气与干支排成表册，可反查每月初一对应公历几日。'],
    ['式盘复原与讲授', '要讲清一面式盘怎样按文献一层层排起来。上方阵盘与算法台内 ' + BOARD_TOTAL + ' 盘皆照底本表册复现：名次出底本，读数出内核，环上任一格可点读全表。'],
  ].map(([t, d]) => `<div class="use"><h3>${h(t)}</h3><p>${h(d)}</p></div>`).join('');
  const steps = [
    ['打开即是总览', '首屏仪表与盘心机枢跟着本机时钟走，不必注册、不必登录；输入只用于本机演算，不上传、不记录。'],
    ['挑一条构造规则', '导航栏进「算法台」，规则按 ' + SYS.length + ' 个门类列出，共 ' + D.graph.length + ' 条与 ' + PLATE_TOTAL + ' 幅图，点任一规则名即上台面。'],
    ['定历元', '台面「历元」栏改年、月、日、时、分，可算范围写在栏题上；需顺逆推步的规则再选乾、坤参数。'],
    ['运行', '点「运行这一规则」，或在任一数字栏按回车。同一历元必得同一结果，结果为古典文本引述，随附免责一句。'],
    ['点出处回原文', '往下到「古籍出处」，点标作「原文命中」的书名即跳入该部底本并高亮所在段；要横向核对就进「证据总表」。'],
  ].map(([t, d], i) => `<li class="st-row"><span class="sn">${h(cn(i + 1))}</span><h3 class="st-t">${h(t)}</h3><p class="st-b">${h(d)}</p></li>`).join('');

  view.innerHTML = `
    <section class="cover">
      <div class="wrap cover-in">
        <div>
          <h1 class="hero"><span class="ln" data-t="历算千载"><span class="ink">历算千载</span></span><span class="ln" data-t="字字有据"><span class="ink">字字有据</span></span></h1>
          <p class="lead">${D.graph.length} 套依古籍自研的历算与式盘构造算法，${D.books.length} 部公版底本存于 GitHub 仓库、按需载入；每条规则都写清出处，可点开原文复核。校勘、换算、复原：三类查核在浏览器里当场做完。</p>
          <p class="cta"><a class="btn primary" href="#/algo?run=1">运行一套算法</a><a class="btn" href="#/books">通读古籍底本</a><a class="btn" href="./docs/manual.html">文档</a></p>
          <p class="fine">算法内核为本人先于本界面发布于 GitHub 的开源项目 <a href="https://github.com/ntars/Xael" target="_blank" rel="noreferrer">ntars/Xael</a>（MIT 许可）；底本原文属公版、存于 GitHub 仓库，其校勘、标点与数字化成果归星玖工作室。本界面与数据管线以 Qoder 全新重建。</p>
        </div>
        <div class="dialbox" id="dial"></div>
      </div>
    </section>

    <section class="act pan-act" id="panAct" tabindex="-1"><div class="wrap">
      <h2 class="act-h">八卦阵盘：一盘一轴十七环</h2>
      <p class="act-note">盘面只有一根黄经轴：由内而外十七环，名次出底本，读数出内核。</p>
      <div class="panbox mt-6" id="pan"></div>
      <p class="pan-tip">整盘缩在屏宽里先看格局；要看清环上的字，点机枢的「看清」回到原大，再左右滑动。点环上的格即读该环全表。</p>
    </div></section>

    <section class="act"><div class="wrap">
      <h2 class="act-h">谁在用它，五步怎么走完</h2>
      <p class="act-note">三类查核各有各的入口，入口之后是同一条路径：选规则、定历元、运行、点出处。</p>
      <div class="uses mt-6">${uses}</div>
      <ol class="steps mt-8">${steps}</ol>
    </div></section>

    <section class="act"><div class="wrap">
      <h2 class="act-h">四个真实计数，与三条边界</h2>
      <p class="act-note">以下每一项都数自随包数据本身，不是宣传口径。</p>
      <div class="figs">
        <div class="fg"><p class="fn">${D.graph.length}<em>套</em></p><p class="fl">历算与式盘构造算法</p><p class="fs">内核登记项全部随包可运行，输入同一历元必得同一输出。</p></div>
        <div class="fg"><p class="fn">${D.books.length}<em>部</em></p><p class="fl">公版古籍底本</p><p class="fs">文字照录存于 GitHub 仓库，共 ${lenCn(D.books.reduce((n, b) => n + b.chars, 0))}，不计空白与标点，未精校；网页按需载入。</p></div>
        <div class="fg"><p class="fn">${c.citeN}<em>条</em></p><p class="fl">逐条核对的规则出处</p><p class="fs">其中 ${c.hit} 条能在底本正文里定位到原始偏移并高亮。</p></div>
        <div class="fg"><p class="fn">0<em>次</em></p><p class="fl">对外数据请求</p><p class="fs">首屏不联网取数、不上传输入、不记录历元，无统计与广告；仅阅读器在点击后按需向 GitHub 取底本。</p></div>
      </div>
      <div class="mt-8 bounds">
        <div class="bd"><h3>是文献与算法工具，不是占卜服务</h3><p>算法只按文献规则对输入的历元做确定性构造；结果文字均为古典文本原样引述，不构成医疗、法律、财务或其他现实决策建议。</p></div>
        <div class="bd"><h3>是本地程序，不是在线接口</h3><p>算法与数据全部打包在本页面，首次打开后整包进入本机缓存，断网可继续查阅，也可装成桌面或手机应用，安装不改变上述任何一条。</p></div>
        <div class="bd"><h3>是可校勘的底本，不是黑箱</h3><p>证据分 A、B、C 三档逐条公开，存疑之处原样声明；任何人都能按自己的口径复核或改派。约五百三十六万例穷举对拍记在内核证据文档里。</p></div>
      </div>
    </div></section>

    <section class="act"><div class="wrap">
      <h2 class="act-h">${D.graph.length} 套算法，按科技史的七个门类摊开</h2>
      <p class="act-note">门类是中性学科归类，不是占卜分科。点任一规则名即进算法台，可当场改历元复算，也可看它指认的古籍原文。</p>
      <div class="mt-6">${regs}</div>
    </div></section>

    <section class="act"><div class="wrap">
      <h2 class="act-h">${D.books.length} 部公版底本，全数排开，点开是全文</h2>
      <p class="act-note">底本取自公版电子文本，未精校，缺字以原书的占位记号照录；来源逐部写在各自著录里，引用研究请核对影印本。全书按统一版式重排，题名、目录、卷篇分级与逐句分段都排进了文件，无点本的标点系整理者按虚词、干支与表册线索补入，来历各书著录可查；文字与用字次序一字未增删。</p>
      <div class="spines mt-6">${spines}</div>
    </div></section>

    <section class="act" id="basis"><div class="wrap">
      <h2 class="act-h">依据分三档，给不出的不生成</h2>
      <div class="mt-6 evkey">
        <div class="ek"><h3><span class="grade grade-A">A</span>原书直证 ${c.grades.A} 项</h3><p>规则能在库内底本正文找到对应句，由引用校验器逐条强制核对偏移与引文。</p></div>
        <div class="ek"><h3><span class="grade grade-B">B</span>结构自洽 ${c.grades.B} 项</h3><p>底本给出结构，绝对起点原书自云不可考，按结构复现并如实存疑。</p></div>
        <div class="ek"><h3><span class="grade grade-C">C</span>库外通行 ${c.grades.C} 项</h3><p>库内无载，取近世整理本并标注来源，不假称出自库内某书。</p></div>
      </div>
      <p class="mt-6 act-note">${h(`逐条核对过的出处连到 ${D.books.filter((b) => c.cited.has(b.id)).length} 部底本，另外 ${D.books.length - c.cited.size} 部存于仓库、供按需通读、不构成依据`)}${lone.length ? h(`；${lone.join('、')}不依赖古籍文本构造`) : ''}。<a class="arrow" href="#/algo?v=evidence">看证据总表</a>。</p>
    </div></section>

    <section class="act"><div class="wrap">
      <h2 class="act-h">来源与署名</h2>
      <ul class="mt-6 src-list">
        <li><span class="sk">算法内核与底本</span><span>本人的开源项目 <a href="https://github.com/ntars/Xael" target="_blank" rel="noreferrer">ntars/Xael</a>（玄玖灵犀），先于本界面发布于 GitHub，全仓库单一 MIT 许可：再分发须保留版权声明与许可全文，修改版不得以原品牌名义发布。底本原文属公有领域并存于 GitHub 仓库，校勘、标点与数字化成果归星玖工作室，不随代码许可授予。界面不含任何第三方运行时依赖；精密朔气与通书神煞两组数据表按 MIT 收录，其版权与许可原文、许可与归属全文均见随包分发的 <a href="THIRD-PARTY.txt" target="_blank" rel="noreferrer">THIRD-PARTY</a>。</span></li>
        <li><span class="sk">界面与数据管线</span><span>以 Qoder 全新重建的研究界面与数据管线：引用图谱提取、篇名到原文偏移的锚定、证据分级对齐、算法复现台、底本阅读器与封面历算仪表。</span></li>
        <li><span class="sk">开发与部署</span><span>底本统一重排、数据管线、界面、动效与验证门禁均在 Qoder 中逐轮完成，公网地址由 Qoder Sites 发布；每一轮先在浏览器门禁上过一遍措辞、配色、盘面几何、可达性与实时性，再行发布。开发记录与提交历史保存在本地仓库，可随源码提供。</span></li>
        <li><span class="sk">文献底本</span><span>公版电子文本（来源逐部著录），未精校；书中一切古法断语均为古典文本原样引述，属历史文化现象的研究对象。</span></li>
        <li><span class="sk">标识与署名</span><span>Xael 矢量标识与英文名属星玖工作室；界面只深墨一相、着色只用黑白灰，正文对比度按 WCAG 校准。</span></li>
        <li><span class="sk">免责</span><span>本站内容仅供学术研究、文化遗产与科技史参考，不构成任何建议或决策依据。</span></li>
      </ul>
    </div></section>`;
  /* 小的点一下就到大的：仪表与阵盘本是同一批内核读数，一个给一年之分，一个给十七环之盘。
   * 落点不是路由而是本页下方，故用 scrollIntoView；顺带回一次焦点，键盘与读屏才知道人到了哪里。
   * is-land 只做一次落定，靠先把类摘掉再强制一次布局来重播，否则第二次点就没了动静。 */
  const goPan = () => {
    const act = document.getElementById('panAct');
    if (!act) return;
    act.scrollIntoView({ block: 'start', behavior: matchMedia('(prefers-reduced-motion:reduce)').matches ? 'auto' : 'smooth' });
    act.classList.remove('is-land');
    void act.offsetWidth;
    act.classList.add('is-land');
    act.focus({ preventScroll: true });
  };
  /* 封面两面只算此刻：state.epoch 是载入时取的一次本机时刻，若两处仍读它，
   * 每分钟的重绘就只是在原地重画同一个旧历元——盘看着不动，是这一处来的。
   * 改历元复算的事在算法台，那里有输入框；封面没有，封面就跟着本机时钟走。 */
  const coverEpoch = () => nowEpoch();
  unmountDial = mountDial(document.getElementById('dial'), coverEpoch, goPan);
  // 阵盘（含 pan-data，约 150KB 源）延后到首帧之后加载：首屏只渲染仪表，空闲/滚动时再挂盘，
  // 使 pan.js 与 pan-data 都不落在首屏 JS 预算内（§17.1）。离线时由 SW 预缓存兜底。
  const mountPanLater = () => import('./ui/pan.js').then(({ mountPan }) => {
    const el = document.getElementById('pan');
    if (el && el.isConnected) {
      unmountPan = mountPan(el, coverEpoch, { bookOf: (id) => D.byId[id], byKey: D.byKey, labelOf });
    }
  });
  if ('requestIdleCallback' in window) requestIdleCallback(mountPanLater, { timeout: 700 });
  else setTimeout(mountPanLater, 1);
}

/* ---- 算法台 ---- */
/* 不依某条构造规则的三幅图：与规则同列于侧栏，各归其门类。 */

function railHtml(active) {
  return SYS.map(([name, keys]) => {
    const items = keys.map((k) => {
      const f = D.byKey[k];
      return f ? `<a class="rail-i" href="${at('#/algo?k=' + f.key)}"${active === f.key ? ' aria-current=true' : ''}>${h(labelOf(f))}<i>${h(f.evidence?.grade || '')}</i></a>` : '';
    }).join('');
    /* 三幅图不依某一条规则，却同属这一门类：排在规则之后，角上标一个「图」字，免得读成第 23 条规则。 */
    const figs = PLATES.filter((b) => b.grp === name).map((b) => `<a class="rail-i" href="${at('#/algo?p=' + b.id)}"${active === b.id ? ' aria-current=true' : ''}>${h(b.name)}<i>图</i></a>`).join('');
    return items || figs ? `<div class="rail-grp"><p class="gh">${h(name)}</p>${items}${figs}</div>` : '';
  }).join('')
    + `<div class="rail-x">
      <a class="rail-i" href="#/algo?v=calendar"${active === 'calendar' ? ' aria-current=true' : ''}>历法换算</a>
      <a class="rail-i" href="#/algo?v=evidence"${active === 'evidence' ? ' aria-current=true' : ''}>证据总表</a>
      <a class="rail-i" href="#/books">古籍底本全库</a>
    </div>`;
}

function citeBlock(c) {
  const st = c.status === '篇名未命中' ? 'st-miss' : c.status === '库外' ? 'st-ku' : '';
  const name = `《${h(c.raw)}》`;
  const jumpable = !!c.bookId && (c.status === '原文命中' || c.status === '整书');
  const why = c.status === '篇名未命中' ? '引用校验器在底本里没有命中这个篇名，因此不给偏移、不做跳转，也不编一段引文。'
    : c.status === '整书' ? '规则出自该书整体，没有逐句锚点；可打开底本通读，但不做段内高亮。'
      : c.status === '库外' ? `库外依据：不在随包 ${D.books.length} 部底本之内，按证据档如实标注来源。` : '';
  /* §28.3 溯源端点：阅读器已载入（本会话内存有正文）就连阅读器，未载入就直接外链 GitHub 书页。 */
  const bk = c.bookId ? D.byId[c.bookId] : null;
  const loaded = !!(bk && bk._body != null);
  const src = !jumpable
    ? `<span class="cite-name plain">${name}</span>`
    : loaded
      ? `<a class="cite-name" href="${at(`#/read?book=${c.bookId}${c.status === '原文命中' ? `&fs=${c.hlStart ?? 0}&fe=${c.hlEnd ?? 0}` : ''}&jump=${encodeURIComponent(c.raw)}`)}">${name}</a>`
      : `<a class="cite-name" href="${ghBlobUrl(bk)}" target="_blank" rel="noopener">${name}</a>`;
  /* §28.2：算法台只摆那一句，不设折叠、不给「展开全文」。 */
  let exc = '';
  if (c.status === '原文命中' && c.excerpt) {
    exc = `<div class="excerpt">${blocksHtml(layoutBlocks(c.excerpt), {})}</div>`;
  }
  return `<div class="cite"><div class="src">${src}<span class="chip ${st}">${h(c.status)}</span>`
    + (c.bookId ? `<span class="chip plain">${h(D.byId[c.bookId]?.title || c.book)}</span>` : '') + '</div>'
    + (why ? `<p class="hint">${h(why)}</p>` : '') + exc + '</div>';
}

function featureStage(f) {
  const cites = (f.cites || []).map(citeBlock).join('');
  const mine = BOARDS.filter((x) => x.feat === f.key);
  return `<header class="stage-hd">
      <h1>${h(labelOf(f))}</h1>
      <div class="stage-meta"><span class="chip plain">${h(sysOf(f.key))}</span>${gradeChip(f.evidence?.grade)}
        <span class="chip plain">内核登记规则，编号 ${h(f.key)}</span>
        ${mine.map((x) => `<span class="chip plain">其盘 ${h(x.name)}</span>`).join('')}</div>
    </header>
    <section class="run">
      <p class="field"><span>历元（${RNG_TEXT}）</span></p>
      <div class="params">
        ${EKEYS.map((k) => `<label class="field"><span>${FIELD[k]}</span><input id="e${k}" type="number" value="${state.epoch[k]}" min="${RNG[k][0]}" max="${RNG[k][1]}"></label>`).join('')}
        <label class="field"><span>性别参数</span><select id="eg"${f.needsBirth ? '' : ' disabled'}>
          <option value="male"${state.epoch.g !== 'female' ? ' selected' : ''}>乾</option><option value="female"${state.epoch.g === 'female' ? ' selected' : ''}>坤</option></select></label>
        ${QUERY_FIELDS[f.handler] ? `<label class="field wide"><span>${h(QUERY_FIELDS[f.handler].label)}</span><input id="iq" type="text" aria-label="${h(QUERY_FIELDS[f.handler].chip)}"></label>` : ''}
      </div>
      <div class="run-btns"><button type="button" class="btn primary" id="go">${ic(ICON.run, { size: 16 })}运行这一规则</button>
        <span class="hint">输入只用于本机演算，不上传、不记录。性别为古法顺逆推步的规则参数，非对个人身份的记录。</span></div>
      <div id="out"></div>
    </section>
    ${mine.map((x) => `<section class="sec" data-plate="${h(x.id)}"><h2 class="sec-h">${h(x.name)}</h2>
      <p class="page-lead">${h(x.lead)}</p><div class="bd-slot" id="bd-${h(x.id)}"></div></section>`).join('')}
    <section class="sec"><h2 class="sec-h">机制：算法如何按文献生成</h2>
      <div class="mech">${h(f.note)}</div>
      ${f.evidence ? `<p class="mt-4 hint">证据档 ${h(f.evidence.grade)}。</p>
        <details class="verbatim"><summary>内核证据文档所声明的不确定处，原文照录</summary>
          <div class="verbatim-body">${h(f.evidence.note || '未声明')}</div></details>` : ''}
    </section>
    <section class="sec"><h2 class="sec-h">古籍出处（${(f.cites || []).length} 条）</h2>
      <div class="cites">${cites || '<p class="hint">这条规则暂无可归位的古籍出处。</p>'}</div>
      ${citeLegend()}
    </section>`;
}
function citeLegend() {
  const n = {};
  for (const f of D.graph) for (const c of f.cites || []) n[c.status] = (n[c.status] || 0) + 1;
  return `<p class="mt-6 hint">出处状态共四类：原文命中 ${n['原文命中'] || 0} 条（可点开并高亮所在段）、整书 ${n['整书'] || 0} 条（可打开通读，不注段落）、库外 ${n['库外'] || 0} 条（不随包）、篇名未命中 ${n['篇名未命中'] || 0} 条（校验器未定位，不给跳转）。</p>`;
}

async function runFeature(f, e, qv) {
  await ensureTextPack();
  const fn = TEXT_PACK[f.handler];
  if (!fn) return { err: '内核未注册该出料函数。' };
  try {
    const r = fn(kernelEpoch(e), f.name + (qv ? ' ' + qv : ''));
    if (r && r.text) return { text: r.text };
    if (r && r.prompt) return { prompt: r.prompt };
    return { err: '该算法无输出。' };
  } catch (err) { return { err: '内核异常：' + err.message }; }
}
function outHtml(f, last) {
  if (!last) return `<div class="ladder-wrap"></div>`;
  const { r, e, qv, warn } = last;
  const head = `<div class="mt-5 out-hd"><h2>运行结果</h2>
      <span class="chip plain">历元 ${e.y}-${pad(e.m)}-${pad(e.d)} ${pad(e.h)}:${pad(e.mi)}，${e.g === 'female' ? '坤' : '乾'}</span>
      ${qv ? `<span class="chip plain">${h((QUERY_FIELDS[f.handler] || {}).chip || '问句参数')}「${h(qv)}」</span>` : ''}${gradeChip(f.evidence?.grade)}</div>`;
  const w = warn && warn.length ? `<p class="mt-4 param-warn" role="status">${h(warn.join('；'))}。</p>` : '';
  let body;
  if (r.err) body = `<p class="mt-4 note st-miss">${h(r.err)}请在 ${RNG_TEXT} 内调整历元后重试；若仍无输出，改选一条构造规则。</p>`;
  else if (r.prompt) body = `<p class="mt-4 note">${h(neutralize(r.prompt))}</p>`;
  else body = `<details class="mt-4 verbatim" open><summary>算法输出全文，古典文本引述</summary>
      <div class="verbatim-body">${h(neutralize(r.text))}</div></details>
      <p class="verbatim-warn">以上为算法按古籍规则构造出的古典文本引述，同一输入必得同一输出，可自行复核，<strong>不构成任何建议或决策依据</strong>。</p>`;
  return `${w}${ladderHtml(e)}${head}${body}`;
}

function calendarStage() {
  return `<header class="stage-hd"><h1>历法换算</h1>
      <div class="stage-meta"><span class="chip plain">纯天文历法层</span><span class="chip plain">无参数，可作算法结果的时间基准</span></div></header>
    <section class="run">
      <p class="field"><span>历元（${RNG_TEXT}）</span></p>
      <div class="params">${EKEYS.map((k) => `<label class="field"><span>${FIELD[k]}</span><input id="e${k}" type="number" value="${state.epoch[k]}" min="${RNG[k][0]}" max="${RNG[k][1]}"></label>`).join('')}</div>
      <div class="run-btns"><button type="button" class="btn primary" id="go">换算</button>
        <span class="hint">平气把回归年十二等分，定气按太阳黄经每十五度取节，内核按定气求解；置闰依冬至所在为十一月、无中气置闰的历法原则。</span></div>
      <div id="out"></div>
    </section>`;
}
function calendarOut(e, warn) {
  const rows = [];
  try {
    const jdn = solarToJdn(e.y, e.m, e.d);
    rows.push(['儒略日数', `${jdn}，每日 12:00 UT 换日`]);
    rows.push(['星期', '日一二三四五六'[weekday(e.y, e.m, e.d)]]);
    rows.push(['太阳视黄经', `${sunLon(jdn).toFixed(3)}°，VSOP87 低阶级数加光行差与章动`]);
    const lu = solarToLunisolar(e.y, e.m, e.d);
    rows.push(['农历', `${lu.y} 年${h(lu.text || '')}${lu.isLeap ? '，闰月' : ''}`]);
    rows.push(['干支纪日', `${h(daySexagenary(e.y, e.m, e.d))}，历书连续坐标，与出土简牍纪日互证`]);
    rows.push(['干支纪年', `${h(yearSexagenary(e.y, e.m, e.d, e.h))}，生肖${h(zodiacSign(e.y, e.m, e.d))}，年界以立春交节为准`]);
    rows.push(['干支纪月', `${h(monthSexagenary(e.y, e.m, e.d, e.h, e.mi))}，月界以十二节为准`]);
    const { prev, next } = termAround(e.y, e.m, e.d, e.h, e.mi);
    if (prev) rows.push(['已过最近节气', `${h(prev.name)}：${h(prev.t.text)} ${h(prev.t.time)}`]);
    if (next) rows.push(['下一节气', `${h(next.name)}：${h(next.t.text)} ${h(next.t.time)}`]);
    if (!prev && !next) rows.push(['节气', `该时刻在内核节气表可依区间（${RNG_TEXT}）之外，暂不推算`]);
    const k = Math.round((jdn - 2451550.1) / 29.530588853);
    const nb = jdeToBeijing(newMoonJDE(k), e.y);
    const nd = fromDayNo(nb.dayNo);
    rows.push(['本朔日（合朔）', `${nd.y}-${pad(nd.m)}-${pad(nd.d)} ${pad(nb.hh)}:${pad(nb.mm)}，真朔，定朔法`]);
  } catch (err) {
    rows.push(['计算异常', `${h(err.message)}，请把历元改回 ${RNG_TEXT} 再换算一次`]);
  }
  return (warn.length ? `<p class="mt-4 param-warn" role="status">${h(warn.join('；'))}。</p>` : '')
    + `<div class="mt-5 tbl-wrap"><table class="tbl"><tbody>`
    + rows.map((r) => `<tr><td class="k">${h(r[0])}</td><td>${r[1]}</td></tr>`).join('')
    + '</tbody></table></div><p class="mt-4 hint">这些量的推导依据逐条列在<a class="arrow" href="#/algo?v=evidence">证据总表</a>。</p>';
}

function evidenceStage() {
  const c = counts();
  return `<header class="stage-hd"><h1>证据总表</h1>
      <div class="stage-meta"><span class="chip plain">A 档 ${c.grades.A} 项</span><span class="chip plain">B 档 ${c.grades.B} 项</span><span class="chip plain">C 档 ${c.grades.C} 项</span></div></header>
    <p class="mt-5 act-note">下表把 ${D.graph.length} 项算法的核心依据、证据档与已声明的不确定处逐条摊开；给不出依据的条目不生成，是本项目的底线。档位与说明照内核证据文档收录，不做修饰。</p>
    <div class="mt-5 tbl-wrap"><table class="tbl"><thead><tr><th>序号</th><th>算法</th><th>核心依据</th><th>档</th><th>已声明的不确定处</th></tr></thead><tbody>
      ${D.evidence.map((r) => {
    const key = D.shortToKey[r.name.replace(/[（(][^）)]*[）)]/g, '').trim()];
    const name = h(NEUTRAL[key] || neutralize(r.name));
    return `<tr><td class="num">${r.no}</td><td>${key ? `<a href="${at('#/algo?k=' + key)}">${name}</a>` : name}</td><td class="basis">${h(neutralize(r.basis))}</td><td>${gradeChip(r.grade)}</td><td class="muted">${h(r.note)}</td></tr>`;
  }).join('')}
    </tbody></table></div>`;
}

async function renderAlgo(p) {
  await ensureBoards();
  await ensureTextPack(); // 文本出料表传递性拉进算法内核（D-04）：进页即载，点击「运行」即刻命中缓存
  const v = p.get('v');
  const wanted = p.get('k');
  const askedP = p.get('p');
  if (wanted && D.byKey[wanted]) state.feat = wanted;
  /* 侧栏有三类独立视图：历法演示、证据总表、不依规则的三幅图；其余的一律回落到规则本体，不让一个错门牌把整页打挂 */
  const VIEW = v === 'calendar' || v === 'evidence' ? v : (!v && askedP ? 'plate' : '');
  const plate = VIEW === 'plate' ? (boardById(askedP) || PLATES[0]) : null;
  const f = VIEW ? null : (D.byKey[state.feat] || D.graph[0]);
  /* 错编号、错视图、错图号都照样给一页，但要讲明给的是哪一页，地址也只留真正生效的那一个参数 */
  const badK = !!wanted && !D.byKey[wanted];
  const badV = !!v && v !== 'calendar' && v !== 'evidence';
  const badP = !!plate && !!askedP && !boardById(askedP);
  if (badK || badV || badP) {
    const shown = VIEW === 'calendar' ? '历法演示' : VIEW === 'evidence' ? '证据总表' : VIEW === 'plate' ? plate.name : labelOf(f);
    const why = badK ? `算法台没有编号「${wanted}」这一项` : badP ? `算法台没有编号「${askedP}」的图` : `算法台没有视图「${v}」`;
    routeNote = `${why}，下面打开的是${shown}。`;
    routeCanon = '#/algo' + (VIEW === 'plate' ? '?p=' + plate.id : VIEW ? '?v=' + VIEW : '?k=' + f.key);
  }
  state.last = null;
  view.innerHTML = `<div class="wrap bench">
    <aside class="rail">${railHtml(VIEW === 'plate' ? plate.id : VIEW || f.key)}</aside>
    <div class="stage" id="stage">${VIEW === 'calendar' ? calendarStage() : VIEW === 'evidence' ? evidenceStage() : VIEW === 'plate' ? plateStage(plate) : featureStage(f)}</div>
  </div>`;
  syncRail();
  if (VIEW === 'evidence') return;

  const stage = document.getElementById('stage');
  const out = document.getElementById('out');
  const plates = VIEW === 'plate' ? [plate] : VIEW ? [] : BOARDS.filter((x) => x.feat === f.key);
  const paintPlates = (live) => {
    for (const x of plates) {
      const host = document.getElementById('bd-' + x.id);
      if (host) boardPaint(host, x, live, VIEW !== 'plate');
    }
  };
  if (VIEW === 'plate') {
    paintPlates();
    bindPlateLive(paintPlates, true);
    armCites(view);
    return;
  }
  const showEpoch = () => {
    const warn = [];
    const e = { ...readEpoch(warn), g: VIEW ? 'male' : readEpoch([]).g };
    Object.assign(state.epoch, e);
    return { e, warn };
  };
  const paint = async () => {
    const { e, warn } = showEpoch();
    if (VIEW === 'calendar') { out.innerHTML = calendarOut(e, warn); return; }
    const issue = epochIssue(e);
    if (issue) { state.last = null; out.innerHTML = `<p class="mt-5 note st-miss" role="status">${h(issue)}</p>`; return; }
    const qv = document.getElementById('iq') ? document.getElementById('iq').value.trim() : '';
    const sig = f.key + '|' + JSON.stringify(e) + '|' + qv;
    const r = await runFeature(f, e, qv); // 文本出料表进页即已懒载（ensureTextPack），此处即刻命中缓存
    state.last = { key: f.key, r, e, qv, warn, snap: sig === state.sig };
    state.sig = sig;
    out.innerHTML = outHtml(f, state.last);
    const lad = out.querySelector('.ladder .rv');
    if (state.last.snap && lad) lad.closest('.ladder').classList.add('snap');
  };
  if (!VIEW) out.innerHTML = `<p class="mt-5 note">尚未运行。填好历元后点「运行这一规则」；输出与下方机制说明、古籍出处逐条对照。盘面不待运行，随历元即算即变。</p>`;
  /* 运行一键两事：文字出料与盘面归位。 */
  document.getElementById('go').onclick = () => { paint(); paintPlates(); };
  EKEYS.forEach((k) => onEnter(document.getElementById('e' + k), () => document.getElementById('go').click()));
  /* 历法换算只吃本机时刻，没有要填的东西：进面即算，别让人再点一次 */
  if (VIEW === 'calendar') paint();
  paintPlates();
  bindPlateLive(paintPlates, false);
  if (p.get('run')) {
    document.getElementById('go').click();
    stage.scrollIntoView({ block: 'start' });
  }
  armCites(view);
}

/* ---- 盘面一节：与规则同页、读同一组历元输入，只画内核当场算出的结构量 ---- */
const epochInputs = () => EKEYS.map((k) => `<label class="field"><span>${FIELD[k]}</span><input id="e${k}" type="number" value="${state.epoch[k]}" min="${RNG[k][0]}" max="${RNG[k][1]}"></label>`).join('');

/* deep：嵌在规则页内，题头降一档，也不再回指其上的同一条规则。 */
function boardBody(b, out, warn, deep) {
  const f = D.byKey[b.feat];
  const srcSet = new Set(out.src);
  const read = out.read.filter(([, v]) => !srcSet.has(v));      /* 口径原文只在下节出现一次，读法栏不再复述 */
  const hh = (t) => `<${deep ? 'h3' : 'h2'} class="sec-h">${t}</${deep ? 'h3' : 'h2'}>`;
  return `<div class="board">${out.board}</div>
    <section class="sec">${hh('盘的读法')}
      ${warn.length ? `<p class="param-warn" role="status">${h(warn.join('；'))}。</p>` : ''}
      <ul class="ladder">${read.map(([k, v]) => `<li><span class="rk">${h(k)}</span><b class="rv">${h(v)}</b></li>`).join('')}</ul>
    </section>
    ${out.src.length ? `<section class="sec">${hh('起盘口径与依据')}
      <details class="verbatim"><summary>内核起盘口径原文，其中符号未改</summary>
        <div class="verbatim-body">${out.src.map((s) => h(s)).join('\n\n')}</div></details></section>` : ''}
    ${f && !deep ? `<p class="mt-6 hint">盘面只画结构，不作判语。同一历元的算法输出全文、机制说明、证据档与逐条古籍出处在这一条规则上方：<a class="cite-name" href="${at('#/algo?k=' + f.key)}">${h(labelOf(f))}</a>。</p>` : ''}`;
}

function boardPaint(host, b, live, deep) {
  const warn = [];
  const e = readEpoch(warn, live);
  Object.assign(state.epoch, e);
  const issue = epochIssue(e);
  if (issue) { host.innerHTML = `<p class="mt-6 note st-miss" role="status">${h(issue)}</p>`; return; }
  let out = null, err = '';
  try { out = b.build(e); } catch (x) { err = x && x.message ? x.message : '内核未返回盘面数据'; }
  if (!out) {
    host.innerHTML = `<p class="mt-6 note st-miss">${h(err)}。请把历元改回 ${RNG_TEXT} 之内再试，或另选一条规则。</p>`;
    return;
  }
  host.innerHTML = boardBody(b, out, warn, deep);
}

/* 不依规则的三幅图自成一页：数图不吃历元，分野随历元即算即变。 */
function plateStage(b) {
  return `<header class="stage-hd"><h1>${h(b.name)}</h1>
      <div class="stage-meta"><span class="chip plain">图</span></div>
      <p class="page-lead">${h(b.lead)}</p>
    </header>
    ${b.epoch === false ? `<p class="hint">此图不随历元变：图上之数尽出底本与内核爻表，无历元可改。</p>` : `<section class="run">
      <p class="field"><span>历元（${RNG_TEXT}）</span></p>
      <div class="params">${epochInputs()}</div>
      <p class="run-btns"><span class="hint">盘面随历元即算即变。输入只用于本机演算，不上传、不记录。</span></p>
    </section>`}
    <div class="bd" id="bd-${h(b.id)}"></div>`;
}

/* 键入过程中防抖重算（不碰框内、不出警告），失焦后再定：
 * 规则页的提交口径只认「运行」一键，失焦时盘面跟着走却不改写框内，
 * 否则「留空按上一值计」这句会被失焦提前吃掉，运行结果里就再也看不到。
 * 图页没有运行钮，失焦就是它的提交，照常归一并说明。
 * change 的回调必须包一层，否则 Event 对象会被当成 live 参数。 */
function bindPlateLive(paintPlates, commit) {
  let liveTimer = null;
  for (const k of EKEYS) {
    const el = document.getElementById('e' + k);
    if (!el) continue;
    el.addEventListener('input', () => { clearTimeout(liveTimer); liveTimer = setTimeout(() => paintPlates(true), 250); });
    el.addEventListener('change', () => paintPlates(!commit));
  }
  const gsel = document.getElementById('eg');
  if (gsel) gsel.addEventListener('change', () => paintPlates(true));
}

/* 只有真会点亮某一段的跳转才起笔：跳整部书没有落点，画线就成了假象 */
function armCites(root) {
  root.querySelectorAll('a.cite-name[href*="fs="]').forEach((el) => { el.onclick = () => { traceFrom = centerOf(el); }; });
}
let traceFrom = null;

/* ---- 文献馆 ---- */
function blocksOf(b) {
  if (b._blocks == null && b._body != null) {
    b._blocks = layoutBlocks(b._body);
    b._norm = normText(b._blocks);
  }
  return b._blocks || null;
}
/* ---- §28 瘦包：底本正文不进包，阅读器按需向 GitHub 仓库取件 ---- */
const REPO = 'ntars/Xael';
const REPO_BRANCH = 'main';
const ghPath = (b) => 'refs-texts/' + String(b.file).split('/').map(encodeURIComponent).join('/');
const ghBlobUrl = (b) => `https://github.com/${REPO}/blob/${REPO_BRANCH}/${ghPath(b)}`;
const ghRawUrl = (b) => `https://raw.githubusercontent.com/${REPO}/${REPO_BRANCH}/${ghPath(b)}`;
/* 备用镜像：`raw.githubusercontent.com` 在国内网络下经常整域不可达（实测超时），
 * jsDelivr 的 gh 通道取同一份仓库内容，先试它再回落官方 raw。
 * 只影响「查看全书」这一次按需请求，不影响随包的任何数据。 */
const ghCdnUrl = (b) => `https://cdn.jsdelivr.net/gh/${REPO}@${REPO_BRANCH}/${ghPath(b)}`;
const ghRepoText = `https://github.com/${REPO}/tree/${REPO_BRANCH}/refs-texts`;

/* 一次取整本；只有点了才发请求，可中止。载入后只存内存，不写 IndexedDB、不进 SW 缓存。 */
function fetchBook(b, signal) {
  const 取 = (url) => fetch(url, { signal, cache: 'no-store' }).then((r) => {
    if (!r.ok) throw new Error('HTTP ' + r.status);
    return r.text();
  });
  /* 先镜像后官方：镜像可达时省掉一次必失败的请求。 */
  return 取(ghCdnUrl(b)).catch(() => 取(ghRawUrl(b)));
}

/* 与 scripts/build-data.mjs 同一条口径：去掉部级著录块与派生命名的目录，
 * 让正文起始偏移与随包的 graph.json / reverse.json 对齐（§28.5 已接受不再给行号）。 */
function bodyOf(raw) {
  const hsep = raw.indexOf('\n---');
  let body = hsep > 0 ? raw.slice(raw.indexOf('\n', hsep + 1) + 1) : raw;
  const lines = body.split('\n');
  let k = 0;
  while (k < lines.length && !lines[k].trim()) k++;
  if (!/^##\s*目录\s*$/.test((lines[k] || '').trim())) return body;
  let j = k + 1;
  while (j < lines.length && (!lines[j].trim() || /^\s*[-*]\s/.test(lines[j]))) j++;
  return lines.slice(j).join('\n');
}

/* §28.4 检索只覆盖算法条目与算法挂载的那一句引文；底本正文不检索。 */
function searchAlgo(q, cap = 24) {
  const hits = [];
  let total = 0;
  const push = (row) => { total++; if (hits.length < cap) hits.push(row); };
  for (const f of D.graph) {
    const name = labelOf(f);
    if ((f.shortName && f.shortName.includes(q)) || name.includes(q)) push({ f, kind: 'name', text: f.source || '' });
    for (const c of f.cites || []) {
      if (c.excerpt && c.excerpt.includes(q)) push({ f, kind: 'quote', text: c.excerpt, cite: c });
    }
  }
  return { hits, total };
}

const snipMark = (s, term) => h(s).replace(new RegExp(term.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'g'), (m) => '<mark>' + m + '</mark>');

function renderBooks(p) {
  const q = (p.get('q') || '').trim();
  view.innerHTML = `<div class="wrap act">
    <h1 class="page-h">古籍底本 ${D.books.length} 部</h1>
    <p class="page-lead">底本正文存于 GitHub 仓库，网页不随包发布（§28 瘦包）：此处只排书目，点开一部才按需载入，读完全在内存、不入缓存。检索只覆盖 ${D.graph.length} 条算法与其挂载的那一句引文；全书检索请到 <a class="arrow" href="${ghRepoText}" target="_blank" rel="noopener">GitHub 仓库</a>。</p>
    <form class="lib-bar" id="lf" role="search">
      <label class="field"><span>算法与引文检索</span><input id="lq" type="search" value="${at(q)}" placeholder="输入二字以上，回车检索" aria-label="算法与引文检索"></label>
      <button type="submit" class="btn ghost go">检索</button>
    </form>
    <div class="sres" id="lres"></div>
    <div class="bookgrid">${D.books.map((b) => `<a class="bookcard" href="${at('#/read?book=' + b.id)}">
        <span class="bt">《${h(b.title)}》</span>
        <span class="bm">${h(b.meta['朝代作者'] || '底本未标注')}</span>
        <span class="bm">${lenCn(b.chars)}</span>
        <span class="bx">${b.citedBy ? `<b>${b.citedBy} 处</b>算法依据指向本书` : '底本在 GitHub 仓库，按需阅读'}</span>
      </a>`).join('')}</div>
    <p class="mt-6 hint">书的年代与公版依据逐部著录在各自阅读面的「此书」栏；引用研究请核对影印本。</p>
  </div>`;
  const lf = document.getElementById('lf'), lq = document.getElementById('lq');
  const doSearch = () => {
    const v = lq.value.trim();
    navPending = true;
    /* 框是空的：清掉了词就当取消检索，本来就还没检索过则要说一声，不然回车像没反应。 */
    if (!v) {
      if (q) { location.hash = '#/books'; return; }
      document.getElementById('lres').innerHTML = '<p class="hint">请先在框里输入要检索的词，二字以上看得准。</p>';
      lq.focus();
      return;
    }
    location.hash = '#/books?q=' + encodeURIComponent(v);
  };
  lf.onsubmit = (e) => { e.preventDefault(); doSearch(); };
  onEnter(lq, doSearch);
  if (!q) return;
  const box = document.getElementById('lres');
  /* 截断必须说清：总数与列示数分开写；查询词整串回显、不截断。 */
  const draw = (cap) => {
    const r = searchAlgo(q, cap);
    if (!r.total) {
      box.innerHTML = `<p class="hint">算法与引文中未找到「${h(q)}」；全书检索请到 <a class="arrow" href="${ghRepoText}" target="_blank" rel="noopener">GitHub 仓库</a>。</p>`;
      return;
    }
    const rows = r.hits.map((x) => {
      const grade = x.f.evidence && x.f.evidence.grade ? x.f.evidence.grade : '?';
      const cite = x.cite;
      const canJump = cite && cite.bookId && (cite.status === '原文命中' || cite.status === '整书');
      const to = canJump
        ? `#/read?book=${cite.bookId}${cite.status === '原文命中' ? `&fs=${cite.hlStart ?? 0}&fe=${cite.hlEnd ?? 0}` : ''}&jump=${encodeURIComponent(q)}`
        : '';
      const head = `<a class="hb cite-name" href="${at('#/algo?k=' + x.f.key)}">${h(labelOf(x.f))}</a>
        <span class="hs">证据档 ${h(grade)}${cite ? ' · 《' + h(cite.raw) + '》' : ' · 规则名命中'}</span>`;
      return `<div class="hit"><div>${head}</div>${to
        ? `<a class="ht" href="${at(to)}">${snipMark(x.text, q)}</a>`
        : `<p class="hs">${snipMark(x.text, q)}</p>`}</div>`;
    }).join('');
    box.innerHTML = `<p class="hint">「${h(q)}」在算法与引文中命中 ${r.total} 处`
      + `${r.total > r.hits.length ? `，此处列 ${r.hits.length} 处` : ''}。底本正文不检索，读全文请开书页。</p>` + rows
      + (r.total > r.hits.length ? `<button type="button" class="chip ghost" id="lmore">继续列 ${Math.min(24, r.total - r.hits.length)} 处</button>` : '');
    const more = document.getElementById('lmore');
    if (more) more.onclick = () => draw(cap + 24);
    armCites(view);
  };
  draw(24);
}

/* ---- 底本阅读 ---- */
const MARK_CAP = 400;
/* 句读的来历写在底本文件的著录里（tools/retype.mjs 落笔时便分作两类），界面照实读出，不再拿点密度反推 */
const juduOf = (b) => b.meta['底本句读'] || '底本著录未标注句读来历，引用前请核对影印本';
let hitStep = null;

/* 加载前：只写「从 GitHub 载入」与来源链接，不放骨架；加载中可取消；失败给离线话与仓库外链。
   §28.3：只在点击时发请求，载入后仅存内存（b._body），不落 IndexedDB、不进 SW 缓存。 */
function renderGate(pane, b) {
  const offline = typeof navigator !== 'undefined' && navigator.onLine === false;
  const idle = (note) => {
    pane.innerHTML = `<p class="note${offline ? ' st-miss' : ''}" id="gate-msg">${note || (offline
      ? '离线时无法读取全书，可打开 GitHub 仓库查看。'
      : `从 GitHub 载入《${h(b.title)}》…`)}</p>
      <p class="run-btns"><button type="button" class="btn" id="gate-load"${offline ? ' disabled' : ''}>查看全书</button>
      <a class="btn ghost" href="${ghBlobUrl(b)}" target="_blank" rel="noopener">在 GitHub 打开书页</a></p>`;
    const btn = document.getElementById('gate-load');
    if (btn && !offline) btn.onclick = () => start();
  };
  const start = () => {
    const ac = new AbortController();
    let cancelled = false;
    pane.innerHTML = `<p class="loading" id="gate-msg">正在从 GitHub 载入《${h(b.title)}》…</p>
      <p class="run-btns"><button type="button" class="btn ghost" id="gate-cancel">取消</button>
      <a class="btn ghost" href="${ghBlobUrl(b)}" target="_blank" rel="noopener">在 GitHub 打开书页</a></p>`;
    document.getElementById('gate-cancel').onclick = () => {
      cancelled = true;
      ac.abort();
      idle(`已取消载入《${h(b.title)}》，底本仍在 GitHub 仓库。`);
    };
    fetchBook(b, ac.signal).then((text) => {
      if (cancelled) return;
      /* 仓库原件带部级著录块与派生命名的目录；阅读面只读正文本体，元信息走侧栏。 */
      b._body = bodyOf(text);
      b._fail = false;
      /* 地址没变，hashchange 不会再来：直接重走一遍路由，让正文落进同一页。 */
      route();
    }).catch(() => {
      if (cancelled) return;
      pane.innerHTML = `<p class="note st-miss">离线时无法读取全书，可打开 <a class="arrow" href="${ghBlobUrl(b)}" target="_blank" rel="noopener">GitHub 仓库</a>查看。</p>
        <p class="run-btns"><button type="button" class="btn ghost" id="gate-retry">重新载入</button></p>`;
      document.getElementById('gate-retry').onclick = () => idle();
    });
  };
  idle();
}

async function renderRead(p, s) {
  const id = p.get('book') || D.books[0].id;
  if (!D.byId[id]) {
    view.innerHTML = `<div class="wrap act"><h1 class="page-h">底本编号不存在</h1>
      <p class="page-lead">编号「${h(String(id))}」不在库内 ${D.books.length} 部公版底本之内，可能是链接被改动。可在<a class="arrow" href="#/books">古籍底本</a>挑一部打开。</p></div>`;
    return;
  }
  const b = D.byId[id];
  const fs = +p.get('fs') || 0, fe = +p.get('fe') || 0;
  const jump = fs || fe ? { start: fs, end: fe } : null;
  /* 落点没落成就是没落，地址栏不留那两个数：留着，读起来像页面确实用了它们。
   * replaceState 不入历史、不触发 hashchange，因此不会再走一遍路由。 */
  if (!jump && (p.has('fs') || p.has('fe'))) {
    const keep = new URLSearchParams(p);
    keep.delete('fs'); keep.delete('fe');
    history.replaceState(history.state, '', '#/read' + (keep.toString() ? '?' + keep : ''));
  }
  const q = (p.get('q') || '').trim();
  const reverse = D.reverse[b.id] || [];
  /* 本页书名已在题头，款识里重复的书名去掉；整行不折，长款识收到省略号里，全貌在 title 与落点处 */
  const chapOf = (c) => { const s = c || '全篇'; return s.startsWith(b.title + '·') ? s.slice(b.title.length + 1) : s; };
  const idxChip = (r) => `<button type="button" class="chip idx" data-fk="${at(r.feature)}" title="${h(r.chap || '全篇')}">`
    + `<span class="idx-rule">${h(NEUTRAL[r.feature] || neutralize(r.shortName))}</span>`
    + `<span class="idx-chap">${h(chapOf(r.chap))}</span></button>`;
  const sideBody = `<dl>
      <dt>年代作者</dt><dd>${h(b.meta['朝代作者'] || '底本未标注')}</dd>
      <dt>公版依据</dt><dd>${h(b.meta['公版依据'] || '底本未标注')}</dd>
      <dt>篇幅</dt><dd>${lenCn(b.chars)}，不计空白与标点</dd>
      <dt>句读</dt><dd>${h(juduOf(b))}</dd>
    </dl>
    <p class="sh">排印方式</p>
    <p>题名、目录、卷篇分级与逐句分段都排进了底本文件，界面不再另起一套分法；无点本的标点系整理者按虚词、干支与表册线索补入，来历见上「句读」。显示层只再收两样：超长行按同一套线索分行，表册转录遗留的成串空白收成一格空距。文字与用字次序一字未增删，每段仍可回到它在本版正文里的原始位置。</p>
    <p class="hint">底本未精校，缺字以原书占位记号照录；引用研究请核对影印本。书中一切古法断语均为古典文本原样引述，非任何现实建议。</p>
    ${reverse.length ? `<p class="sh">支撑的算法规则（${reverse.length} 处）</p><div class="backidx" id="idx-list">${reverse.slice(0, 16).map(idxChip).join('')}</div>
      ${reverse.length > 16 ? '<button type="button" class="chip ghost" id="idx-more" aria-expanded="false">展开全部 ' + reverse.length + ' 处</button>' : ''}` : ''}`;

  view.innerHTML = `<div class="rd">
    <div class="rd-bar"><div class="rd-bar-in">
      <button type="button" class="backlink" id="back">${ic(ICON.back, { size: 16 })}返回</button>
      <span class="rd-title">《${h(b.title)}》</span>
      <input id="q" type="search" placeholder="本书内检索，回车定位下一处" value="${at(q)}" aria-label="本书内检索">
    </div></div>
    <!-- 窄屏工具栏放不下「返回 + 书名 + 命中导航 + 检索框」四件，书名便随正文走：
         栏内只留控件，书名落在版面首行（宽屏仍由栏内题头显示，此处隐藏） -->
    <h2 class="rd-here">《${h(b.title)}》</h2>
    <div class="rd-grid">
      <div class="pane" id="pane">${b._body == null ? '<p class="loading">正在从本机读取本书底本</p>' : ''}</div>
      <aside class="rd-side"><p class="sh">此书</p>${sideBody}</aside>
    </div>
  </div>`;
  document.getElementById('back').onclick = () => { if (history.length > 1) history.back(); else nav('books'); };
  const qi = document.getElementById('q');
  onEnter(qi, () => {
    const v = qi.value.trim();
    if (v === q && hitStep) { hitStep(); return; }
    focusSearch = true;
    nav('read', `book=${b.id}${v ? '&q=' + encodeURIComponent(v) : ''}`);
  });
  const bindIdx = () => view.querySelectorAll('.backidx .chip[data-fk]').forEach((c) => {
    c.onclick = () => { if (D.byKey[c.dataset.fk]) { state.feat = c.dataset.fk; landOn = '#stage'; nav('algo', 'k=' + c.dataset.fk); } };
  });
  bindIdx();
  const more = document.getElementById('idx-more');
  if (more) more.onclick = () => { document.getElementById('idx-list').innerHTML = reverse.map(idxChip).join(''); more.remove(); bindIdx(); };

  const pane = document.getElementById('pane'), bar = view.querySelector('.rd-bar-in');
  if (s !== seq) return;
  if (!pane) return;
  /* §28.3 阅读器独立触发：默认不取正文，点了「查看全书」才向 GitHub 发请求。 */
  if (b._body == null) { renderGate(pane, b); return; }
  const body = b._body;
  const blocks = blocksOf(b);
  const nHit = q ? b._norm.split(q).length - 1 : 0;
  /* 一部九千段的书一次挂完，首屏要等整篇排完才见字。长书改为分批挂载，滚到近底再续下一批；
   * 但检索、引用落点与「回来接着读」的深位置一律整篇挂载——找东西不该只找得到开头。 */
  const opts = { term: q, cite: jump, cap: MARK_CAP };
  const CHUNK = 1200;
  /* 「正在读取」这句话在字落下来之前就得收走：分批挂载是追加，不清场就会让它赖在首段之上，成了假状态 */
  pane.textContent = '';
  let mounted = 0;
  const sent = document.createElement('p');
  sent.className = 'tp-more';
  const flush = (n) => {
    const stop = Math.min(blocks.length, mounted + n);
    if (stop > mounted) pane.insertAdjacentHTML('beforeend', blocksHtml(blocks.slice(mounted, stop), opts));
    mounted = stop;
    if (mounted < blocks.length) pane.appendChild(sent); else sent.remove();
  };
  flush(jump || q ? blocks.length : CHUNK);
  while (mounted < blocks.length && pane.scrollHeight < memoTop + innerHeight) flush(CHUNK);
  if (mounted < blocks.length) {
    const io = new IntersectionObserver((es) => {
      if (es.some((e) => e.isIntersecting)) flush(CHUNK);
      if (mounted >= blocks.length) io.disconnect();
    }, { rootMargin: '2400px 0px' });
    io.observe(sent);
    unmountRead = () => io.disconnect();
  }
  const marks = [...pane.querySelectorAll('mark')];
  let navRow = document.querySelector('.s-nav');
  if (!navRow) {
    navRow = document.createElement('span');
    navRow.className = 's-nav';
    navRow.innerHTML = '<span class="chip plain" id="s-meta" role="status" aria-live="polite"></span><button type="button" class="chip" id="s-prev">上一处</button><button type="button" class="chip" id="s-next">下一处</button>';
    bar.appendChild(navRow);
  }
  const meta = navRow.querySelector('#s-meta'), prev = navRow.querySelector('#s-prev'), next = navRow.querySelector('#s-next');
  hitStep = null;
  const go = (el, instant) => {
    /* 落点只避开真正粘住的两层：报头与检索栏（合规条随正文滚走，不再算进高度） */
    const top = mast.offsetHeight + bar.offsetHeight + 12;
    const y = scrollY + el.getBoundingClientRect().top - top - Math.max(0, (innerHeight - top - el.offsetHeight) / 2);
    const still = instant || matchMedia('(prefers-reduced-motion:reduce)').matches;
    if (!still) { window.scrollTo({ top: Math.max(0, y), behavior: 'smooth' }); return; }
    /* 走线要的是「已经站定」的落点：CSS 的 scroll-behavior 会把 behavior:'auto' 也变成动画，
       所以瞬时滚动期间先把它按住，落定后再放开。 */
    const root = document.documentElement, sb = root.style.scrollBehavior;
    root.style.scrollBehavior = 'auto';
    window.scrollTo(0, Math.max(0, y));
    root.style.scrollBehavior = sb;
  };
  if (q) {
    navRow.hidden = false;
    if (marks.length) {
      const capped = marks.length < nHit;
      let cur = 0;
      const show = (i, scroll = true) => {
        cur = (i + marks.length) % marks.length;
        meta.textContent = capped ? `第 ${cur + 1}／${marks.length} 处，全篇 ${nHit}` : `第 ${cur + 1}／${marks.length} 处`;
        if (scroll) go(marks[cur]);
      };
      prev.hidden = next.hidden = false;
      prev.onclick = () => show(cur - 1);
      next.onclick = () => show(cur + 1);
      hitStep = () => show(cur + 1);
      show(0, false);
      requestAnimationFrame(() => go(marks[0]));
    } else {
      /* 检索框就在同一栏里、词还在框内，落点条不重复一遍：重复就得截断，截断又不能用省略号。 */
      meta.textContent = '本书未找到这个词';
      prev.hidden = next.hidden = true;
    }
  } else navRow.hidden = true;
  if (focusSearch) { focusSearch = false; qi.focus(); qi.select(); }
  if (jump) {
    const from = traceFrom; traceFrom = null;
    requestAnimationFrame(() => {
      const m = pane.querySelector('mark') || pane.querySelector('.tp-cite');
      if (!m) return;
      go(m, true);
      requestAnimationFrame(() => trace(from, landOf(m)));
    });
  }
}

/* ---- 启动 ---- */
(async function boot() {
  document.querySelectorAll('.nav a').forEach((a) => { a.onclick = () => { navPending = true; }; });
  addEventListener('hashchange', () => route());
  addEventListener('resize', syncMast);
  addEventListener('resize', markScrollX);
  document.querySelector('.skip')?.addEventListener('click', (e) => {
    e.preventDefault();
    const v = document.getElementById('view');
    v.setAttribute('tabindex', '-1');
    v.focus();
  });
  /* 滚动位置由本界面按 hash 记账还原，不让浏览器抢着恢复（两者同时做会互相覆盖） */
  if ('scrollRestoration' in history) history.scrollRestoration = 'manual';
  initPwa();
  syncMast();
  view.innerHTML = '<div class="wrap act"><p class="loading">正在读取随包数据</p></div>';
  try {
    const [g, bk, rv, ev] = await Promise.all([j('graph.json'), j('books.json'), j('reverse.json'), j('evidence.json')]);
    D.graph = g.features; D.books = bk; D.reverse = rv; D.evidence = ev;
    for (const f of D.graph) { D.byKey[f.key] = f; D.shortToKey[f.shortName] = f.key; }
    for (const b of D.books) D.byId[b.id] = b;
    if (!location.hash) location.replace('#/home');
    route();
  } catch (e) {
    const msg = String(e && e.message || e);
    const dataErr = /fetch|Network|JSON|Unexpected token|404/i.test(msg);
    view.innerHTML = `<div class="wrap act"><h1 class="page-h">载入失败：${h(msg)}</h1>
      <p class="page-lead">${dataErr ? '数据文件未随包提供或已被移动；重新构建后打开 index.html 即可恢复。' : '这一步未能完成，随包数据本身可能仍然完好；刷新或换一条路径试试。'}</p>
      <p class="hint">若本页以 file:// 协议直接打开，浏览器会禁止读取随包数据；请用本地静态服务器打开 dist 目录。</p></div>`;
  }
})();
