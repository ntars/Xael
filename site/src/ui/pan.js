/* 阵盘：一盘十七环，环环有底本，针针出内核。不画一根没有出处的线。
 *
 * 轴向：全盘只用一根黄经轴。盘角 φ =（太阳视黄经 − 九十）取正，自正上方顺时针量，
 *   于是夏至午居上、冬至子居下、春分卯居左、秋分酉居右——南上北下、左东右西，
 *   是中国古式方位，不是把北半圆旋到上面的现代地图。
 *   定气以黄经十五度为界，故节气环均匀；二十八宿以赤道古度为段，故长短不齐。
 *   均匀与不齐同在一圈，正是这盘要给人看的那件事。
 * 对位：一盘只一根白针，指历元那一刻（含时刻）的太阳视黄经；凡铺白之格必是此针所穿之格，
 *   格中之字必在格心。不由黄经定的读数（如今日干支之宫）只提白其字、不铺其格，免得多出一块
 *   不在针上的白。针与格界同一时刻由内核反查，故针常在内，不因选格之法与画格之法各走一路而两差。
 *   灰线与灰字是二十八宿的起算点「自立春日始虚初度」，也就是立春之向，周天古度同起于此。
 * 环序：由内而外，先《钦定协纪辨方书》所载罗经层名（天池、八卦、三针二十四山、
 *   穿山七十二龙、六十龙、一百二十分金），再《六壬大全》《御定星历考原》所出历算诸环。
 *   底本但言其名、未列其文者（坐山九星、净阴净阳、二十四天星），本盘不妄填其字。
 * 数据：环上文字由 _scratch/pan-gen.mjs 从随包底本机器抽取并当场校验（pan-data.js）；
 *   黄经、交节时刻、干支、纳音、月将、爻画皆调用内核函数，本文件不自带天文常数。 */
import { solarToJdn, dayNo, fromDayNo } from '../../core/calendar/julian.js';
import { sunLon } from '../../core/calendar/astronomy.js';
import { solarTermsTable, JIEQI_NAMES } from '../../core/calendar/solar-terms.js';
import { daySexagenaryIndex, monthBranchIndex } from '../../core/calendar/sexagenary.js';
import { SEXAGENARY, nayinOf, LIUHE, ZHI } from '../../core/common/constants.js';
import { BAGUA, guaName } from '../../core/common/hexagrams.js';
import { CITE, XIU, HOU, HOU_ALT, YUE, SHEN, FANG, QIFANG, LU, BAGUA_FANG } from './pan-data.js';
import { roving } from './roving.js';
import { taiji } from './taiji.js';
import { moonAge } from './moon.js';

const C = 500, RAD = Math.PI / 180;
const GU = 365.25; /* 周天古度，出于底本「三百六十五度四分度之一」，只作换算分母 */
const pt = (r, deg) => [C + r * Math.sin(deg * RAD), C - r * Math.cos(deg * RAD)];
const f2 = (n) => n.toFixed(2);
const PHI = (lam) => (((lam % 360) + 360) - 90) % 360;
const span = (a0, a1) => ((a1 - a0) % 360 + 360) % 360;
const LAM = (qi) => JIEQI_NAMES.indexOf(qi) * 15;
/* 三根定轴：立春之向即虚初度与周天古度起算之向，冬至之向即子位之初。
 * 一盘只此两根原点，余环皆从这两处量出，不再有第三处凭空的起手。 */
const ANCHOR = PHI(LAM('立春'));   /* 225：自立春日始虚初度 */
const ZI = PHI(LAM('冬至'));       /* 180：子位之初，北方 */
/* 内核的日数以当日 12:00 UT（北京 20:00）为日中之位，故北京刻钟时刻化回日的小数要减 5/6。
 * 针、气界、候界皆由这一式子出，同在一条时间轴上，白格必含针。 */
const JD = (stamp) => stamp / 1440 - 5 / 6;
const pad = (n) => String(n).padStart(2, '0');
const esc = (s) => String(s ?? '').replace(/[&<>]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' }[c]));
const dstr = (t) => `${t.y}-${pad(t.m)}-${pad(t.d)} ${pad(t.hh ?? 0)}:${pad(t.mm ?? 0)}`;
const daystr = (n) => { const d = fromDayNo(n); return `${d.y}-${pad(d.m)}-${pad(d.d)}`; };
const CN_D = '〇一二三四五六七八九';
function cnNum(n) {
  n = Math.floor(n);
  if (n < 10) return CN_D[n];
  if (n < 100) { const t = Math.floor(n / 10), o = n % 10; return (t === 1 ? '十' : CN_D[t] + '十') + (o ? CN_D[o] : ''); }
  const h = Math.floor(n / 100), r = n % 100;
  return CN_D[h] + '百' + (r === 0 ? '' : r < 10 ? '零' + CN_D[r] : cnNum(r));
}

/* ── 几何 ── */
function sector(r0, r1, a0, a1) {
  const large = span(a0, a1) > 180 ? 1 : 0;
  const [x0, y0] = pt(r1, a0), [x1, y1] = pt(r1, a1), [x2, y2] = pt(r0, a1), [x3, y3] = pt(r0, a0);
  return `M${f2(x0)} ${f2(y0)}A${r1} ${r1} 0 ${large} 1 ${f2(x1)} ${f2(y1)}L${f2(x2)} ${f2(y2)}A${r0} ${r0} 0 ${large} 0 ${f2(x3)} ${f2(y3)}Z`;
}
function spoke(r0, r1, deg, cls) {
  const [x0, y0] = pt(r0, deg), [x1, y1] = pt(r1, deg);
  return `<line class="${cls}" x1="${f2(x0)}" y1="${f2(y0)}" x2="${f2(x1)}" y2="${f2(y1)}"/>`;
}
function chord(r, d0, d1, cls) {
  const [x0, y0] = pt(r, d0), [x1, y1] = pt(r, d1);
  return `<line class="${cls}" x1="${f2(x0)}" y1="${f2(y0)}" x2="${f2(x1)}" y2="${f2(y1)}"/>`;
}
function ring(r, cls) { return `<circle class="${cls}" cx="${C}" cy="${C}" r="${r}"/>`; }
/* 今居一格的两侧界画：一道白线，比整环铺色更准 */
function nowEdge(r0, r1, a0, a1) { return spoke(r0, r1, a0, 'now-edge') + spoke(r0, r1, a1, 'now-edge'); }
/* 环上文字：沿切线排；下半环倒转一百八十度，字始终正读。
 * 判窗要用归正后的角：宿环、次环皆自 ANCHOR（立春 225）起算，deg 常过三百六十，
 * 拿原值比窗会把该翻的漏下——本轮线上量得四十二字倒读，全数在此。 */
function label(r, deg, txt, cls) {
  const [x, y] = pt(r, deg), d = ((deg % 360) + 360) % 360, rot = d > 90 && d < 270 ? deg + 180 : deg;
  return `<text class="${cls}" x="${f2(x)}" y="${f2(y)}" transform="rotate(${f2(rot)} ${f2(x)} ${f2(y)})" text-anchor="middle" dominant-baseline="central">${txt}</text>`;
}
/* 爻画：bits 自初爻（近圆心者）而上；阳爻一整段，阴爻中拆。
 * 六爻的疏密由 step 定，笔画粗细随 step 走（见 ya-sm）：带窄而笔画粗者，六爻并作一条墨块。 */
function yaoMark(deg, bits, rBase, step, len, cls = 'ya') {
  let s = '';
  bits.forEach((b, i) => {
    const r = rBase + i * step, half = (len / 2) / r / RAD;
    if (b) s += chord(r, deg - half, deg + half, cls);
    else { const g = half * 0.3; s += chord(r, deg - half, deg - g, cls) + chord(r, deg + g, deg + half, cls); }
  });
  return s;
}

/* 卦名到六爻：由内核 guaName 反查上下卦，爻画全取内核 爻 表 */
const YAO6 = (() => {
  const m = {};
  for (const up of Object.keys(BAGUA)) for (const low of Object.keys(BAGUA)) m[guaName(up, low)] = [...BAGUA[low].爻, ...BAGUA[up].爻];
  return m;
})();

/* 环带半径：次环要与将神各行一线，故向节气环借出六度——节气环只放一行名，容得下。
   半径以 viewBox 单位计，与显示宽窄无关：改的就是字与字在盘上的真实间距。
   度名一格（du）与八卦一格（gua）都是带：带内有界画围之，字不出带，选中时的白界也框得住它。 */
const B = {
  tian: [478, 506], du: [506, 528], xiu: [428, 476], hou: [400, 426], qi: [372, 398], ci: [330, 370],
  wx: [316, 330], jian: [264, 314], lv: [244, 262], jz: [222, 242],
  feng: [202, 220], zhong: [182, 200], zheng: [162, 180],
  long: [150, 160], l60a: [144, 150], l60b: [138, 143], jin: [130, 137],
  gua: [82, 128], guaName: 94, guaYao: 106, pool: 80,
};

/* 十二次：自雨水起，娵訾（亥将）为首；次序与所配月建皆出底本 */
const CI = YUE.map((y) => ({ ci: y.ci, jian: y.jian, gua: y.gua, jiang: LIUHE[y.jian], shen: SHEN[LIUHE[y.jian]] }));
/* 二十四山：山名与其当值之气皆出底本，山中之气即该山之盘角 */
const S24 = QIFANG.map((q) => ({ shan: q.shan, qi: q.qi, phi: PHI(LAM(q.qi)) }));
const LI = ['立春', '立夏', '立秋', '立冬'], XING_OF_LI = { 立春: '木', 立夏: '火', 立秋: '金', 立冬: '水' };

/* ══════════ 内核读数：一次算齐，全盘共用 ══════════ */
function panState(e) {
  const jdn = solarToJdn(e.y, e.m, e.d);
  const now = jdn * 1440 + (e.h ?? 0) * 60 + (e.mi ?? 0);
  const lam = sunLon(JD(now));   /* 针按历元那一刻，不按日中：格界亦按刻求，二者同轴 */
  const phi = PHI(lam);
  const tabs = {};
  for (const yy of [e.y - 1, e.y, e.y + 1]) tabs[yy] = solarTermsTable(yy);
  const st = (t) => solarToJdn(t.y, t.m, t.d) * 1440 + (t.hh ?? 12) * 60 + (t.mm ?? 0);
  const lc = (yy) => tabs[yy] && tabs[yy]['立春'];
  let lcA = lc(e.y), lcB = lc(e.y + 1);
  if (lcA && st(lcA) > now) { lcA = lc(e.y - 1); lcB = lc(e.y); }
  if (!lcA || !lcB) return null;
  const s0 = st(lcA), s1 = st(lcB);
  const terms = [];
  for (const yy of [e.y - 1, e.y, e.y + 1]) {
    for (const k of Object.keys(tabs[yy] || {})) {
      const t = tabs[yy][k], s = st(t), L = LAM(k);
      if (L >= 0 && s >= s0 && s < s1) terms.push({ name: k, s, t, lam: L, phi: PHI(L) });
    }
  }
  terms.sort((a, b) => a.s - b.s);
  if (terms.length < 24) return null;
  /* 候界：五日一候，界在交节后第五日、第十日的那一刻，其黄经由内核反查；
     三候之末即次气之始，仍是黄经十五度。故七十二格随日行迟速微有舒缩，不复每格五度。 */
  for (const t of terms) t.b = [t.phi, PHI(sunLon(JD(t.s) + 5)), PHI(sunLon(JD(t.s) + 10)), t.phi + 15];
  const cur = [...terms].reverse().find((t) => t.s <= now) || terms[0];
  const nxt = terms.find((t) => t.s > now);

  /* 宿度：自立春日始虚初度，日行一度 */
  const guDist = (((lam - 315) % 360) + 360) % 360 * GU / 360;
  const widths = XIU.map((x) => x.du + (x.du ? 1 : 0));
  const edge = [0];
  for (const w of widths) edge.push(edge[edge.length - 1] + w);
  let xiu = widths.length - 1;
  for (let i = 0; i < widths.length; i++) if (guDist < edge[i + 1]) { xiu = i; break; }

  /* 候：五日一候，自交节起算 */
  const houK = Math.min(2, Math.max(0, Math.floor(Math.floor((now - cur.s) / 1440) / 5)));
  const houI = HOU.findIndex((x) => x.qi === cur.name && x.k === houK + 1);

  /* 次与月将：中气换将；月建、辟卦、律吕：内核按节换月 */
  const ciI = Math.floor((((lam - 330) % 360 + 360) % 360) / 30);
  const jianZhi = ZHI[monthBranchIndex(e.y, e.m, e.d, e.h, e.mi)];
  const yueI = Math.max(0, YUE.findIndex((y) => y.jian === jianZhi));
  const lvI = Math.max(0, LU.findIndex((x) => x.zhi === jianZhi));
  const dz = daySexagenaryIndex(e.y, e.m, e.d);

  /* 五行用事：四立为季界，土王取每季前十八日，其界由内核反推黄经 */
  const li = {}, tu = {};
  for (const n of LI) {
    li[n] = terms.find((x) => x.name === n);
    tu[n] = PHI(sunLon(solarToJdn(li[n].t.y, li[n].t.m, li[n].t.d) - 18));
  }
  const wxArcs = LI.map((n) => {
    const nx = LI[(LI.indexOf(n) + 1) % 4];
    return [
      { wx: XING_OF_LI[n], a0: li[n].phi, a1: tu[nx], kind: 'xing' },
      { wx: '土', a0: tu[nx], a1: li[n].phi + 90, kind: 'tu' },
    ];
  }).flat();
  let wxI = 0;
  wxArcs.forEach((a, i) => { if (span(a.a0, phi) <= span(a.a0, a.a1)) wxI = i; });

  return { e, jdn, lam, phi, terms, s0, s1, cur, nxt, guDist, edge, xiu, houK, houI, ciI, jianZhi, yueI, lvI, dz, wxArcs, wxI, li, tu };
}

/* ══════════ 各环 ══════════ */
function bandTian(s) {
  const a = [];
  for (let g = 0; g < 365; g++) {
    const deg = ANCHOR + g * 360 / GU;   /* 一度一划，起于立春之向，与灰线同处 */
    a.push(spoke(B.tian[1] - (g % 30 ? (g % 5 ? 6 : 11) : 18), B.tian[1], deg, g % 30 ? 'tk' : 'tk tk-maj'));
  }
  for (let g = 30; g < 365; g += 30) a.push(label((B.du[0] + B.du[1]) / 2, ANCHOR + g * 360 / GU, cnNum(g) + '度', 'lb lb-fine'));
  a.push(`<path class="hit" data-ring="tian" d="${sector(B.tian[0], B.du[1], 0, 359.9)}"/>`);
  return { id: 'tian', html: ring(B.tian[1], 'frame') + a.join('') + ring(B.du[1], 'frame') };
}
/* 一格容不容得下一行字：汉字按一字一面计，字宽之半除以半径即其张角。
   狭格强注必压邻格，故只画其格、不书其字——名与度数俱在环说一栏，一条也不丢。 */
const FIT_PAD = 0.6;                       /* 界线之半与一线留白 */
const halfOf = (chars, fs, r) => (chars * fs / 2) / r / RAD;
const xiuName = (w, r) => (w / 2 > halfOf(1, 16, r) + FIT_PAD ? 'lb' : w / 2 > halfOf(1, 13.5, r) + FIT_PAD ? 'lb lb-sm' : null);
/* 盘上不书者具名于此，好叫看的人知道是版式让了一步，不是数据少了一条。 */
const XIU_TIGHT = (() => {
  const RN = B.xiu[1] - 15, RD = B.xiu[0] + 14, no = [], noDu = [];
  XIU.forEach((x) => {
    const w = (x.du + (x.du ? 1 : 0)) * 360 / GU;
    if (!xiuName(w, RN)) no.push(x.n + '宿');
    else if (x.du && w / 2 <= halfOf((cnNum(x.du) + '度').length, 13.5, RD) + FIT_PAD) noDu.push(x.n + '宿' + cnNum(x.du) + '度');
  });
  return { no, noDu };
})();
function bandXiu(s) {
  const a = [];
  const RN = B.xiu[1] - 15, RD = B.xiu[0] + 14;
  XIU.forEach((x, i) => {
    const a0 = ANCHOR + s.edge[i] * 360 / GU, a1 = ANCHOR + s.edge[i + 1] * 360 / GU, mid = (a0 + a1) / 2;
    const w = (s.edge[i + 1] - s.edge[i]) * 360 / GU, now = i === s.xiu;
    a.push(`<path class="${now ? 'sec-now' : 'sec'}" data-ring="xiu" data-i="${i}" d="${sector(B.xiu[0], B.xiu[1], a0, a1)}"/>`);
    a.push(spoke(B.xiu[0], B.xiu[1], a0, 'sep'));
    if (now) a.push(nowEdge(B.xiu[0], B.xiu[1], a0, a1));
    const nc = xiuName(w, RN);
    if (nc) a.push(label(RN, mid, x.n, nc + (now ? ' lb-now' : '')));
    /* 觜宿无正度（底本「除觜宿附参」），它这一段本就没有宽度：附参二字画上盘只会压邻格，
       原话已在环说面板的引文与解说里，此处只留宿名。 */
    const txt = cnNum(x.du) + '度';
    if (x.du && w / 2 > halfOf(txt.length, 13.5, RD) + FIT_PAD) a.push(label(RD, mid, txt, 'lb lb-sm' + (now ? ' lb-now' : '')));
  });
  return { id: 'xiu', html: a.join('') };
}
function bandHou(s) {
  const a = [];
  HOU.forEach((x, i) => {
    const term = s.terms.find((q) => q.name === x.qi);
    if (!term) return;
    const a0 = term.b[x.k - 1], a1 = term.b[x.k], now = i === s.houI;
    a.push(`<path class="${now ? 'sec-now' : 'sec'}" data-ring="hou" data-i="${i}" d="${sector(B.hou[0], B.hou[1], a0, a1)}"/>`);
    a.push(spoke(B.hou[0], B.hou[1], a0, now ? 'sep' : 'sep sep-fine'));
    if (now) a.push(nowEdge(B.hou[0], B.hou[1], a0, a1));
    /* 七十二格各当五日而非五度，界在近旁；格窄而名必相叠：此环存刻不存字，三候之名归环说面板 */
  });
  /* 虚初之注标记的是灰线本身：居中排则笔画正压在界线上，故自线下端起，读作「就此起算」。 */
  a.push(label(B.hou[0] + 13, ANCHOR + halfOf(2, 13.5, B.hou[0] + 13) + 0.35, '虚初', 'lb lb-sm lb-nx'));
  return { id: 'hou', html: ring(B.hou[0], 'frame-in') + a.join('') };
}
function bandQi(s) {
  const a = [];
  s.terms.forEach((q) => {
    /* 气是时段不是方位：其格自交节之向起、至次气之向止，恰十五度。
       山环则以所应之气为中，两环之界差半气，各从本义，不相牵合。 */
    const a0 = q.phi, a1 = q.phi + 15, on = q.name === s.cur.name;
    const st = on ? ' lb-now' : s.nxt && q.name === s.nxt.name ? ' lb-nx' : '';
    a.push(`<path class="${on ? 'sec-now' : 'sec'}" data-ring="qi" data-i="${q.name}" d="${sector(B.qi[0], B.qi[1], a0, a1)}"/>`);
    a.push(spoke(B.qi[0], B.qi[1], a0, 'sep'));
    if (on) a.push(nowEdge(B.qi[0], B.qi[1], a0, a1));
    a.push(label((B.qi[0] + B.qi[1]) / 2, a0 + 7.5, q.name, 'lb' + st));
  });
  return { id: 'qi', html: ring(B.qi[0], 'frame') + a.join('') };
}
function bandCi(s) {
  const a = [];
  CI.forEach((c, i) => {
    const a0 = 240 + 30 * i, now = i === s.ciI;
    a.push(`<path class="${now ? 'sec-now' : 'sec'}" data-ring="ci" data-i="${i}" d="${sector(B.ci[0], B.ci[1], a0, a0 + 30)}"/>`);
    a.push(spoke(B.ci[0], B.ci[1], a0, 'sep'));
    if (now) a.push(nowEdge(B.ci[0], B.ci[1], a0, a0 + 30));
    a.push(label(B.ci[1] - 9, a0 + 15, c.ci, 'lb' + (now ? ' lb-now' : '')));
    /* 底本自身作「娵訾亥也」，支与将名连读即可，不必另加间隔号 */
    a.push(label(B.ci[0] + 10, a0 + 15, c.jiang + c.shen, 'lb lb-sm' + (now ? ' lb-now' : '')));
  });
  return { id: 'ci', html: ring(B.ci[0], 'frame-in') + a.join('') };
}
function bandWx(s) {
  const a = [];
  s.wxArcs.forEach((x, i) => {
    const now = i === s.wxI;
    a.push(`<path class="${now ? 'sec-now' : x.kind === 'tu' ? 'sec-tu' : 'sec'}" data-ring="wx" data-i="${i}" d="${sector(B.wx[0], B.wx[1], x.a0, x.a1)}"/>`);
    if (now) a.push(nowEdge(B.wx[0], B.wx[1], x.a0, x.a1));
    a.push(label((B.wx[0] + B.wx[1]) / 2, x.a0 + span(x.a0, x.a1) / 2, x.wx, 'lb lb-sm' + (now ? ' lb-now' : '')));
  });
  return { id: 'wx', html: a.join('') + ring(B.wx[0], 'frame-in') };
}
function bandJian(s) {
  const a = [];
  YUE.forEach((y, i) => {
    const a0 = PHI(LAM(LI_NAME_OF[i])), mid = a0 + 15, now = i === s.yueI;
    a.push(`<path class="${now ? 'sec-now' : 'sec'}" data-ring="jian" data-i="${i}" d="${sector(B.jian[0], B.jian[1], a0, a0 + 30)}"/>`);
    a.push(spoke(B.jian[0], B.jian[1], a0, 'sep'));
    if (now) a.push(nowEdge(B.jian[0], B.jian[1], a0, a0 + 30));
    /* 建除一行、辟卦一行、六爻一摞：一带五十度要容三行墨，故爻画只用细笔画、每爻进二度六，
       卦名贴爻上之空，建除贴带外之缘——三行的字盒各各不相值，字不入爻，爻不压字。 */
    a.push(yaoMark(mid, YAO6[y.gua] || [], B.jian[0] + 2.4, 2.6, 24, 'ya ya-sm'));
    a.push(label(B.jian[1] - 9.5, mid, y.month + '建' + y.jian, 'lb lb-sm' + (now ? ' lb-now' : '')));
    a.push(label(B.jian[0] + 25, mid, y.gua, 'lb lb-sm' + (now ? ' lb-now' : '')));
  });
  return { id: 'jian', html: a.join('') };
}
function bandLv(s) {
  const a = [];
  LU.forEach((x, i) => {
    const a0 = PHI(LAM('冬至')) - 15 + 30 * i, now = i === s.lvI;   /* 黄钟应冬至，居子 */
    a.push(`<path class="${now ? 'sec-now' : 'sec'}" data-ring="lv" data-i="${i}" d="${sector(B.lv[0], B.lv[1], a0, a0 + 30)}"/>`);
    a.push(spoke(B.lv[0], B.lv[1], a0, 'sep'));
    if (now) a.push(nowEdge(B.lv[0], B.lv[1], a0, a0 + 30));
    a.push(label((B.lv[0] + B.lv[1]) / 2, a0 + 15, x.lv, 'lb lb-sm' + (now ? ' lb-now' : '')));
  });
  return { id: 'lv', html: a.join('') };
}
function bandJz(s) {
  const a = [];
  for (let i = 0; i < 60; i++) {
    /* 甲子起于北方子位之初，顺布六十宫。此环纪日不纪度，今柱虽非太阳所临，
       故只提白其字、不铺其格：满盘白格皆在一根针上，见此格即知针指，不相混淆。 */
    const a0 = ZI + 6 * i, now = i === s.dz;
    a.push(`<path class="sec" data-ring="jz" data-i="${i}" d="${sector(B.jz[0], B.jz[1], a0, a0 + 6)}"/>`);
    a.push(spoke(B.jz[0], B.jz[1], a0, now ? 'sep' : 'sep sep-fine'));
    /* 旬首之注与今柱之白同在一行，六度之格只容一个字盒：邻宫有今柱，此宫之注便让开。 */
    const d = Math.min((i - s.dz + 60) % 60, (s.dz - i + 60) % 60);
    if ((i % 5 === 0 && d > 1) || now) a.push(label((B.jz[0] + B.jz[1]) / 2, a0 + 3, SEXAGENARY[i].join(''), 'lb lb-fine' + (now ? ' lb-now' : '')));
  }
  return { id: 'jz', html: a.join('') };
}
function bandZhen(s, id, r0, r1, off) {
  const a = [], sanzheng = off === 0;
  /* 今山各从其针：界既进退半位，所临之山亦随针而换，不能三环共用正针之索引。 */
  const shanNow = shanIdx(s, off);
  S24.forEach((q, i) => {
    const a0 = q.phi - 7.5 + off, now = i === shanNow;
    a.push(`<path class="${now ? 'sec-now' : 'sec'}" data-ring="${id}" data-i="${i}" d="${sector(r0, r1, a0, a0 + 15)}"/>`);
    /* 每三山一卦，四十五度一界：正针界画粗、卦中一字大，中针缝针只存其细 */
    a.push(spoke(r0, r1, a0, sanzheng && i % 3 === 0 ? 'sep' : 'sep sep-fine'));
    if (now) a.push(nowEdge(r0, r1, a0, a0 + 15));
    const mid = FANG.some((g) => g.mid === q.shan);
    a.push(label((r0 + r1) / 2, a0 + 7.5, q.shan,
      'lb' + (sanzheng ? (mid ? ' lb-gua' : ' lb-sm') : ' lb-fine') + (now ? ' lb-now' : '')));
  });
  return { id, html: ring(r0, 'frame-in') + a.join('') };
}
function bandTicks(id, n, r0, r1) {
  const step = 360 / n, a = [];
  for (let i = 0; i < n; i++) a.push(spoke(r0, r1, i * step, i % 5 ? 'tk tk-fine' : 'tk'));
  a.push(`<path class="hit" data-ring="${id}" d="${sector(r0, r1, 0, 359.9)}"/>`);
  return a.join('');
}
function bandGua(s) {
  const names = Object.keys(BAGUA_FANG);
  const near = names.reduce((p, n) => (span(BAGUA_FANG[n].deg, s.phi) < span(BAGUA_FANG[p].deg, s.phi) ? n : p));
  const a = [];
  names.forEach((n) => {
    const deg = BAGUA_FANG[n].deg;
    /* 六爻自带内起算，每爻三度六，上爻止于一百二十四：不出八卦带，故不侵分金与两重六十龙之刻。
       卦名一行在初爻之下、池缘之上，与爻画同属这一带：选中八卦时，两道白界框得住名，也框得住爻。 */
    a.push(yaoMark(deg, BAGUA[n].爻, B.guaYao, 3.6, 30, 'ya ya-sm'));
    a.push(label(B.guaName, deg, n, 'lb lb-sm' + (n === near ? ' lb-now' : '')));
  });
  /* 环上无格可击，故以整圈为击：名与爻画都在带内，点哪一处都是这一环。 */
  a.push(`<path class="hit" data-ring="bagua" d="${sector(B.gua[0], B.gua[1], 0, 359.9)}"/>`);
  return { id: 'bagua', html: a.join('') + ring(B.gua[1], 'frame-in') };
}
function bandPool(s) {
  /* 中央旧作九宫方格，本轮改铺太极八卦：卦位依底本先天之学与第二环同手，两仪之转即白针之向。
     洛书九宫之数不再画在盘心，其原文与读数俱在本环环说，一条不丢。 */
  const a = [];
  a.push(`<circle class="hit" data-ring="pool" cx="${C}" cy="${C}" r="${B.pool}"/>`);
  a.push(taiji({ cx: C, cy: C, r: 24, yao0: 30, yaoStep: 7, yaoLen: 22, deg: s.phi }));
  /* 池缘一线之外不留字：读数四则在八十之内，字盒之半离池缘尚有六度，不压其线。 */
  const inPool = (deg, txt) => label(B.pool - 14, deg, txt, 'lb lb-sm lb-pool');
  return {
    id: 'pool',
    html: ring(B.pool, 'frame') + a.join('')
      + inPool(0, SEXAGENARY[s.dz].join('') + '日')
      + inPool(90, s.jianZhi + '建' + YUE[s.yueI].gua)
      + inPool(180, CI[s.ciI].ci + CI[s.ciI].jiang)
      + inPool(270, XIU[s.xiu].n + cnNum(Math.floor(s.guDist - s.edge[s.xiu]) + 1) + '度'),
  };
}
function needle(s) {
  return `<g class="g-sun" style="--to:${f2(s.phi)}deg">`
    + spoke(B.pool + 6, B.tian[0] - 6, 0, 'arm')
    + `<circle class="arm-dot" cx="${C}" cy="${f2(C - B.tian[0] + 6)}" r="4"/></g>`
    + `<g class="anchor">${spoke(B.hou[0], B.tian[1], ANCHOR, 'tk-nx')}</g>`;
}
/* 某针之下，太阳今在何山：界进退半位，山亦随针而异，一语一环各自数之。 */
const shanIdx = (s, off) => Math.floor((((s.phi - (ANCHOR - 7.5 + off)) % 360 + 360) % 360) / 15);

const BANDS = (s) => [
  bandTian(s), bandXiu(s), bandHou(s), bandQi(s), bandCi(s), bandWx(s), bandJian(s), bandLv(s), bandJz(s),
  { id: 'feng', html: bandZhen(s, 'feng', B.feng[0], B.feng[1], 7.5).html },
  { id: 'zhong', html: bandZhen(s, 'zhong', B.zhong[0], B.zhong[1], -7.5).html },
  { id: 'zheng', html: bandZhen(s, 'zheng', B.zheng[0], B.zheng[1], 0).html },
  { id: 'long', html: ring(B.long[1], 'frame-in') + bandTicks('long', 72, B.long[0], B.long[1]) + ring(B.long[0], 'frame-in') },
  { id: 'liu60', html: bandTicks('liu60', 60, B.l60a[0], B.l60a[1]) + tickRow(60, B.l60b[0], B.l60b[1]) },
  { id: 'jin', html: bandTicks('jin', 120, B.jin[0], B.jin[1]) },
  bandGua(s), bandPool(s),
];
function tickRow(n, r0, r1) {   /* 第二重六十龙：与上环同数，只刻不击，避免一个 band 里两个同名 hit */
  const step = 360 / n, a = [];
  for (let i = 0; i < n; i++) a.push(spoke(r0, r1, i * step, i % 5 ? 'tk tk-fine' : 'tk'));
  return a.join('');
}

/* 选中之环的两道界画与环带缩放同一大序，故一并写在盘心 overlay 里，由 apply() 定其半径。
 * 天池无带可框，取九宫外缘与池缘之间。界画套在和环带同名的 band-zoom 层里，
 * 放大圈与界画圈因此共用一条过渡，外扩时始终压在带缘上，不错位。 */
const SEL_R = {
  tian: [B.tian[0], B.du[1]], xiu: B.xiu, hou: B.hou, qi: B.qi, ci: B.ci, wx: B.wx, jian: B.jian, lv: B.lv, jz: B.jz,
  feng: B.feng, zhong: B.zhong, zheng: B.zheng, long: B.long, liu60: [B.l60b[0], B.l60a[1]], jin: B.jin,
  bagua: B.gua, pool: [56, B.pool],
};
function svgInner(s) {
  return BANDS(s).map((b, i) => `<g class="band band-${b.id}" data-ring="${b.id}" style="--i:${i}"><g class="band-zoom">${b.html}</g></g>`).join('')
    + `<g class="g-sel" aria-hidden="true"><g class="band-zoom"><circle class="sel-o" cx="${C}" cy="${C}" r="0" pathLength="1000"/><circle class="sel-i" cx="${C}" cy="${C}" r="0" pathLength="1000"/></g></g>`
    + needle(s);
}
function svgMarkup(s) {
  return `<svg class="pan" viewBox="-46 -46 1092 1092" role="img" aria-label="${esc(ariaText(s))}">`
    + svgInner(s) + '</svg>';
}
function ariaText(s) {
  return `八卦阵盘，历元${s.e.y}年${s.e.m}月${s.e.d}日。太阳视黄经${s.lam.toFixed(1)}度，`
    + `今居${s.cur.name}、${HOU[s.houI] ? HOU[s.houI].name : '候待定'}、日躔${XIU[s.xiu].n}宿、`
    + `月将${CI[s.ciI].ci}${CI[s.ciI].jiang}、${s.jianZhi}建${YUE[s.yueI].gua}卦、日柱${SEXAGENARY[s.dz].join('')}纳音${nayinOf(s.dz)}。`;
}

/* 月建环每宫起点之气：正月立春、二月惊蛰……按内核节气名顺推二格 */
const LI_NAME_OF = YUE.map((y, i) => JIEQI_NAMES[(JIEQI_NAMES.indexOf('立春') + 2 * i) % 24]);

/* ══════════ 环说：一名一环，一环一段底本原文 ══════════ */
const RINGS = [
  {
    id: 'tian', name: '周天三百六十五度', cites: ['tiandu'], algo: ['lunisolar-convert'],
    say: '最外一圈的密刻是周天古度，一度一划，三十度注一个汉字度数；零度起于盘上的灰线，即立春之向。'
      + '它与黄经的三百六十等分不重合：历家以三百六十五度四分度之一纪日行，定气以黄经十五度为节，两把尺同在一环，长短便差出那四分之一度。',
    read: (s) => [`一度当圆${(360 / GU).toFixed(4)}度，一圈${cnNum(365)}度又四分之一，零度在立春之向。`,
      `太阳距立春已行${s.guDist.toFixed(2)}古度，当环上第${cnNum(Math.floor(s.guDist))}度之刻，白针正穿此刻。`],
  },
  {
    id: 'xiu', name: '二十八宿宿度', cites: ['xiudu', 'xiuduSum'], algo: ['lunisolar-convert'],
    say: '每宿一段，长短不齐，段中注宿名与正度。起算点是底本明文的「自立春日始虚初度」，故虚宿之初正立在灰线上，'
      + '与周天古度同一起手。觜宿附参故无正度，二十八段合三百三十八正度加二十七个初度，恰足周天三百六十五度。',
    read: (s) => [`今躔${XIU[s.xiu].n}宿第${cnNum(Math.floor(s.guDist - s.edge[s.xiu]) + 1)}度（本宿${XIU[s.xiu].du ? cnNum(XIU[s.xiu].du) : '无'}正度），白针正穿此格。`,
      '盘上灰线即虚初度，与立春之向同线；距立春若干古度，即此环上第若干度。',
      (XIU_TIGHT.no.length || XIU_TIGHT.noDu.length)
        ? `狭格不书：${[...XIU_TIGHT.no, ...XIU_TIGHT.noDu].join('、')}。${XIU_TIGHT.no.length ? '其格窄于一字之盒，' : ''}名与度数俱在本栏与底本原文，一条不丢。` : ''].filter(Boolean),
  },
  {
    id: 'hou', name: '七十二候', cites: ['hou72', 'hou72end'], algo: ['lunisolar-convert'],
    say: '一气三候，五日一候，候名全取底本所引汲冢周书。底本自注「今作某」的异文照原样并列，不改一字。'
      + '候界取交节后第五日、第十日的那一刻，其黄经由内核反查，故七十二格不等宽而各得五日：日行疾其格宽，日行迟其格窄。今候之格必为白针所穿。',
    read: (s) => {
      const x = HOU[s.houI];
      if (!x) return ['本候在内核节气表可依区间之外。'];
      const term = s.terms.find((t) => t.name === x.qi);
      const from = daystr(dayNo(term.t.y, term.t.m, term.t.d) + (x.k - 1) * 5);
      return [`今候「${x.name}」，${x.qi}第${cnNum(x.k)}候，自${from}起（五日一候）。`,
        `${x.qi}交节在${dstr(term.t)}；本候之格当盘面${term.b[x.k - 1].toFixed(2)}度至${term.b[x.k].toFixed(2)}度，针在其内。`,
        HOU_ALT[x.name] ? `底本自注今作「${HOU_ALT[x.name]}」。` : '底本于此候无异文注。'].filter(Boolean);
    },
  },
  {
    id: 'qi', name: '二十四节气', cites: ['qifang'], algo: ['lunisolar-convert'],
    say: '二十四格均匀排布，因为定气本就是黄经每十五度一气。每格自本气交节之向起、至次气交节之向止，'
      + '故白针必穿今气之格，次气灰其格。每气又各应一方位，即底本所出「立春艮」「雨水寅」之次；方位之环以气为中，'
      + '与时段之环差半气，一读时段一读方位，各从其义。',
    read: (s) => [`今居${s.cur.name}，${dstr(s.cur.t)}交节。`,
      s.nxt ? `次${s.nxt.name}，${dstr(s.nxt.t)}交节。` : '次气在节气表可依区间之外。'].filter(Boolean),
  },
  {
    id: 'ci', name: '十二次与月将', cites: ['yuejiang'], algo: ['six-ren'],
    say: '次名与所配之支全依底本「其日月所会之宫谓之月将，娵訾亥也……」一节，换将按中气，与内核六壬起例同源。'
      + '本环与月建环旋向恰反，正是底本「月建运天道而左旋为天关，月将禀地道而右转为地轴」所说的事。',
    read: (s) => [`日躔${CI[s.ciI].ci}，月将${CI[s.ciI].jiang}（${CI[s.ciI].shen}）。`,
      `宫界自雨水起顺数，每三十度一换；今太阳黄经${s.lam.toFixed(2)}度。`,
      '六壬起课以此将加于所择之时，可赴算法台大六壬复算。'],
  },
  {
    id: 'wx', name: '五行用事', cites: ['yongshi'], algo: [],
    say: '厯例以四立分季，木火金水各旺七十二日，土于四立之前各旺一十八日。本环以四立真交节定季界，'
      + '土王一格的边界由内核反查交节前十八日的太阳黄经，故四段皆落在每季之末。',
    read: (s) => [`今用事者${s.wxArcs[s.wxI].wx}，居${s.wxArcs[s.wxI].kind === 'tu' ? '季末十八日之格' : '方用事之格'}。`,
      '底本按三百六十日计岁，回归年实长于此，故本环只定其界、不校其日数之余。'],
  },
  {
    id: 'jian', name: '月建与辟卦', cites: ['pigua'], algo: [],
    say: '十二月各以其月建之辰起节，并配一消息卦。卦画由内核六爻表画出：阳爻一整段、阴爻中拆，'
      + '自复卦一阳生历乾卦六阳，再由姤卦一阴生至于坤，盈缩在环上周而复始。',
    read: (s) => [`${YUE[s.yueI].month}建${YUE[s.yueI].jian}，其卦${YUE[s.yueI].gua}，月将${YUE[s.yueI].ci}。`,
      `本环六爻自内而外为初至上，界在四立四节；${LI_NAME_OF[s.yueI]}起本月。`],
  },
  {
    id: 'lv', name: '十二律吕', cites: ['lulv'], algo: [],
    say: '黄钟应冬至之月而居子，大吕次之，自子至亥十二宫各系一律，皆据底本引曹震圭之说。'
      + '底本字形（太蔟、防宾、南吕）照录不改；通行作太簇、蕤宾者，请看原文。',
    read: (s) => [`今月${s.jianZhi}，于律为${LU[s.lvI].lv}。`, '律吕配月不配气，故本环与月建环同宫同界。'],
  },
  {
    id: 'jz', name: '六十甲子环', cites: ['jiazi'], algo: ['four-pillars'],
    say: '此环纪数不纪度：自甲子起于北方子位之初，顺布六十宫，每宫六度，是一圈干支序本身。'
      + '今日之干支在环上第几宫，只提白其字、不铺白格：铺格者唯白针所临，庶几满盘白格都在同一根线上，见格即知针。'
      + '底本有「六十甲子纳音本六十律旋相为宫法」之论，两柱共一音。',
    read: (s) => [`今日${SEXAGENARY[s.dz].join('')}，当环自子初顺数第${cnNum(s.dz + 1)}宫，纳音${nayinOf(s.dz)}，其字已提白。`,
      '干支纪日不关黄经，故今柱之宫不必在针上；若要核今日之柱，请看天池左上所注与算法台四柱之盘。'],
  },
  {
    id: 'zheng', name: '正针二十四山', cites: ['fangwei', 'sanren'], algo: ['eight-mansions'],
    say: '罗经第三层，地盘正针。四正四隅之卦各管三字，一卦三山，合二十四山。'
      + '本环以底本二十四气所应之方位定每山之中（立春艮、夏至午、冬至子、秋分酉），是盘中唯一有明文对位的一圈方位。',
    read: (s) => [`太阳今在${S24[shanIdx(s, 0)].shan}山，应${S24[shanIdx(s, 0)].qi}之向，白针正穿此格。`,
      `八方之卦：${FANG.map((g) => g.trio).join('，')}。`],
  },
  {
    id: 'zhong', name: '中针二十四山', cites: ['sanren'], algo: [],
    say: '罗经第七层。底本谓「中针之子位当壬子之中」，即较正针差半位；本盘取退七度半。'
      + '底本但言其中而未明进退之向，故此处只按通行画法注明偏移，不作新说。地理家用以格龙。',
    read: (s) => [`中针较正针退半位，同一根针在正针为${S24[shanIdx(s, 0)].shan}、在中针为${S24[shanIdx(s, -7.5)].shan}，两环白格之界差七度半。`,
      '三针同盘而不同界，读山必先言所用之针；白格只算本针所临，不借他针之宫。'],
  },
  {
    id: 'feng', name: '缝针二十四山', cites: ['sanren'], algo: ['flying-stars'],
    say: '罗经第十层。底本引通书「以壬子之中为缝针」，即较正针进半位；本盘取进七度半。'
      + '缝针用于消砂纳水，与正针定方向、中针格龙三者并列，是一盘三针的来历。',
    read: (s) => [`缝针较正针进半位，同一根针在正针为${S24[shanIdx(s, 0)].shan}、在缝针为${S24[shanIdx(s, 7.5)].shan}，两环白格之界差七度半。`,
      '九宫飞星以向定盘，其向即从此针读出，可赴算法台复算。'],
  },
  {
    id: 'long', name: '穿山七十二龙', cites: ['luoceng'], algo: [],
    say: '罗经第六层，正针每山三格、合七十二格。底本只列层名与其用——「穿山七十二龙正针分金也」——'
      + '未逐龙出干支之名，故本盘只画其格、不妄填其字。画得出的是名，画不出的不画。',
    read: () => ['格数：二十四山各三，凡七十二，每格当五度。', '此环无底本逐格之名，故盘上不注字。'],
  },
  {
    id: 'liu60', name: '两重六十龙', cites: ['luoceng'], algo: [],
    say: '第九层与第十一层，底本明言「六十龙皆属中针所以格龙者也」，又列缝针六十龙于十一层。'
      + '本盘作两重细刻存其位，各六十格，不另出名目。',
    read: () => ['两环各六十格，每格六度。', '层名与所属之针皆出底本罗经十二层条。'],
  },
  {
    id: 'jin', name: '一百二十分金', cites: ['luoceng'], algo: [],
    say: '第十二层，缝针每山五格、合百二十格，用于消砂纳水。底本有层名而无逐格之文，'
      + '故本盘以百二十细刻存其数。',
    read: () => ['格数一百二十，每格三度。'],
  },
  {
    id: 'bagua', name: '先天八卦方位', cites: ['bagua'], algo: ['plum-blossom'],
    say: '罗经第二层「八卦正方隅」。八卦皆以爻画绘成，爻取内核八卦表；方位依底本引邵子'
      + '「干南坤北离东坎西兑居东南震居东北巽居西南艮居西北」，是先天之学。'
      + '它与节气所应的后天方位同盘并存，正是为了看出一同异。',
    read: (s) => {
      const names = Object.keys(BAGUA_FANG);
      const near = names.reduce((p, n) => (span(BAGUA_FANG[n].deg, s.phi) < span(BAGUA_FANG[p].deg, s.phi) ? n : p));
      return [`太阳之向近先天卦${near}（底本作${near === '乾' ? '干' : near}，居${BAGUA_FANG[near].fang}，当盘面${BAGUA_FANG[near].deg}度）。`,
        `乾一、兑二、离三、震四、巽五、坎六、艮七、坤八，先天之数出内核八卦表。`];
    },
  },
  {
    id: 'pool', name: '天池太极', cites: ['bagua', 'jiugong'], algo: ['flying-stars', 'plum-blossom'],
    say: '罗经第一层天池受指南针，本盘以内核所算太阳黄经为针。池心作太极八卦：两仪之转即白针之向，'
      + '八卦之位依底本引邵子先天之学，与第二环同一手数据。九宫方格旧在池心，本轮不再重画，'
      + '其数仍具于所引原文「五数为中，戴九履一、左三右七、二四为上、六八为下」，其文又云「符于遁甲」，宫数与奇门九星同构。'
      + '池周四字是此刻的四项读数：日柱、月建与卦、月将、日躔之宿。',
    read: (s) => [`${SEXAGENARY[s.dz].join('')}日，${s.jianZhi}建${YUE[s.yueI].gua}，月将${CI[s.ciI].jiang}，日躔${XIU[s.xiu].n}宿。`,
      '池心太极：墨仪之首与白针同向。九宫之数不画于盘心，中宫五、四九二在上、八一六在下（南上故也），俱在所引原文。'],
  },
];
const RING_BY = Object.fromEntries(RINGS.map((r) => [r.id, r]));

/* ══════════ 侧栏 ══════════ */
function railHtml(sel) {
  return `<div class="pan-rail" role="toolbar" aria-label="环表，选一环比照盘面">${RINGS.map((r) =>
    `<button class="pan-rbtn${r.id === sel ? ' is-on' : ''}" data-ring="${r.id}"${r.id === sel ? ' aria-current="true"' : ''} aria-label="${esc(r.name)}环，读该环的底本原文与今日读数">${esc(r.name)}</button>`).join('')}</div>`;
}
function introHtml() {
  return `<div class="pan-say is-intro">
    <h3>一盘一轴十七环</h3>
    <p>盘面只用一根黄经轴，南上北下、左东右西。白针所指是历元那一刻由内核算出的太阳视黄经，含时刻而不只含日。</p>
    <p>读盘只有一条对位规矩：凡铺白之格必是白针穿过的格，格中之字必在格心。见白格即知针在何处，顺针而下亦即知每环今居何宫。不由黄经定的读数（如今日干支所在之宫）只提白其字、不铺其格：它按干支次序排布，另是一路纪数，不与针相混。</p>
    <p>由内而外十七环：罗经诸层出《钦定协纪辨方书》，历算诸环出《六壬大全》与《御定星历考原》。名次、度数、爻画、候应皆取底本原文，底本未出之字一概不填。</p>
    <p>点任一环名看它的底本原文与今日读数，盘上任何一格也可点。</p>
  </div>`;
}
function sayHtml(s, sel, ctx) {
  if (sel === 'intro' || !s) return introHtml();
  const r = RING_BY[sel];
  if (!r) return introHtml();
  const cites = r.cites.map((k) => {
    const c = CITE[k];
    if (!c) return '';
    const b = ctx.bookOf(c.book);
    return `<figure class="pan-cite"><blockquote>${esc(c.quote)}</blockquote>`
      + `<figcaption><a class="arrow" href="#/read?book=${c.book}&amp;fs=${c.start}&amp;fe=${c.end}">看${b ? '《' + b.title + '》' : '底本'}原文</a>`
      + `（底本偏移 ${c.start} 至 ${c.end}）</figcaption></figure>`;
  }).join('');
  const algo = (r.algo || []).map((k) => {
    const f = ctx.byKey[k];
    return f ? `<a class="chip" href="#/algo?k=${f.key}">${esc(ctx.labelOf(f))}</a>` : '';
  }).join('');
  return `<div class="pan-say">
    <h3>${esc(r.name)}</h3>
    <p>${esc(r.say)}</p>
    <ul class="pan-read">${r.read(s).filter(Boolean).map((t) => `<li>${esc(t)}</li>`).join('')}</ul>
    ${cites}${algo ? `<p class="pan-algo">内核以此数据构造的算法：${algo}</p>` : ''}
  </div>`;
}

/* 机枢：盘下居中一条现在时读数。横滚量得再偏，读数的字不跟着走，
 * 因为它不在 .pan-stage 的滚动带里；「居中」与「看全」两把也一并搁在这条上，
 * 前者把画幅滚回盘心，后者临时撤掉 880px 最小画幅，整盘缩进一屏看格局。 */
const du = (v) => {
  /* 分满百则进一度：234 度 99.7 分照直写会印成「234 度 100 分」，那是个不存在的分位。 */
  let d = Math.floor(v), f = Math.round((v - d) * 100);
  if (f === 100) { d += 1; f = 0; }
  return `${d} 度 ${pad(f)} 分`;
};
function hubRead(s) {
  const t = s.e, a = moonAge(t.y, t.m, t.d);
  const item = (k, v, em, tick) => `<span class="hub-i"><span class="hub-k">${k}</span>`
    + `<b class="hub-v${em ? ' em' : ''}"${tick ? ' data-tick' : ''}>${v}</b></span>`;
  return item('此刻（本机）', `${t.y}-${pad(t.m)}-${pad(t.d)} ${pad(t.h)}:${pad(t.mi)}`, true, true)
    + item('太阳黄经', du(s.lam))
    + item('距立春', `${du(s.guDist)}（周天古度）`)
    + item('日躔', `${XIU[s.xiu].n}宿 ${du(s.guDist - s.edge[s.xiu])}`)
    + item('月轮', a ? `朔后 ${a.k} 日` : '—')
    + `<span class="hub-n">月宿不注：内核有朔望而无太阴行度，界面不自造其数。</span>`;
}
function hubHtml(s) {
  return `<div class="pan-hub"><div class="hub-read">${hubRead(s)}</div>
    <div class="hub-act">
      <button class="btn" type="button" data-hub="center">居中</button>
      <button class="btn" type="button" data-hub="fit" aria-pressed="false">看全</button>
    </div></div>`;
}

/** 挂载阵盘。epochOf 给历元，ctx 为 {bookOf, byKey, labelOf}。返回卸载函数。 */
export function mountPan(box, epochOf, ctx) {
  let sel = 'intro', hot = null, st = null, drawn = null;
  const sayBox = () => box.querySelector('.pan-say');
  const hover = () => {
    const svg = box.querySelector('.pan');
    if (!svg) return;
    svg.classList.toggle('is-dim', !!hot);
    svg.querySelectorAll('.band').forEach((g) => g.classList.toggle('is-hot', g.dataset.ring === hot));
  };
  const mark = () => {
    const svg = box.querySelector('.pan');
    if (!svg) return;
    const on = sel !== 'intro' && SEL_R[sel] ? sel : null;
    svg.classList.toggle('is-sel', !!on);
    svg.querySelectorAll('.band').forEach((g) => g.classList.toggle('is-sel', g.dataset.ring === on));
    const g = svg.querySelector('.g-sel');
    if (!g) return;
    const [r0, r1] = on ? SEL_R[on] : [0, 0];
    g.querySelector('.sel-o').setAttribute('r', f2(r1));
    g.querySelector('.sel-i').setAttribute('r', f2(r0));
    /* 圆的描线自正东起，把它转到针位，白界便从针下起手绕环一周。 */
    svg.style.setProperty('--sel-phi', st ? f2(st.phi - 90) : '0');
    /* 换环才重走一遍描线：两道白界自针位起绕环一周，选中之事才在盘上有个着落。
     * 每分钟的重绘会把整张画重建一次，若照旧补上 is-draw，绕环之描就一分钟重播一次——
     * 描线是「选中」这件事的动作，不是「现在」这件事的动作，故只在新环上手。 */
    const redraw = on !== drawn;
    drawn = on;
    g.classList.remove('is-draw');
    if (redraw) {
      void g.getBoundingClientRect();
      if (on) g.classList.add('is-draw');
    }
  };
  const apply = () => {
    /* 选中环的 aria-current 随 sel 走：它只在首绘时落过一次，换环后读屏与 Tab 落点都会停在旧环上。 */
    box.querySelectorAll('.pan-rbtn').forEach((b) => {
      const on = b.dataset.ring === sel;
      b.classList.toggle('is-on', on);
      if (on) b.setAttribute('aria-current', 'true'); else b.removeAttribute('aria-current');
    });
    rings.refresh();
    mark();
    const sb = sayBox();
    if (sb) sb.outerHTML = sayHtml(st, sel, ctx);
  };
  const centerStage = (smooth) => {
    const stage = box.querySelector('.pan-stage');
    if (!stage || stage.scrollWidth <= stage.clientWidth) return;
    const to = Math.max(0, (stage.scrollWidth - stage.clientWidth) / 2);
    if (Math.abs(stage.scrollLeft - to) < 8) return;
    stage.scrollTo({ left: to, behavior: smooth && !matchMedia('(prefers-reduced-motion:reduce)').matches ? 'smooth' : 'instant' });
  };
  /* 根子在这一条：整张画不是每分钟都该重铺一次。一分钟里环上的刻、界、格都不动，
   * 动得的只有读数上的分钟位，故画按签名换（针位与古度量到十分、所居之气与候、今宿之度一变才重铺），
   * 机枢读数照每分钟换。画不重建，入场与描线自然无从重播——is-still 只是补的一道保险。 */
  const sigOf = (s) => [s.e.y, s.e.m, s.e.d, s.dz, s.xiu, s.houI, s.ciI, s.jianZhi, s.lvI, s.wxI,
    s.cur ? s.cur.name : '', s.nxt ? s.nxt.name : '', Math.round(s.phi * 10), Math.round(s.guDist * 10),
    Math.floor(s.guDist - s.edge[s.xiu])].join('|');
  let sig = null;
  const paint = () => {
    const e = epochOf();
    try { st = panState(e); } catch { st = null; }
    if (!st) { box.innerHTML = '<p class="hint">该历元在内核节气表可依区间之外，阵盘暂不推算。</p>'; sig = null; return; }
    const sg = sigOf(st);
    const svg = box.querySelector('.pan');
    if (svg) {
      const read = box.querySelector('.hub-read');
      if (read) read.innerHTML = hubRead(st);
      if (sg !== sig) {
        svg.classList.add('is-still');
        svg.innerHTML = svgInner(st);
        svg.setAttribute('aria-label', ariaText(st));
        hover();
        apply();
      }
    } else {
      box.innerHTML = `${hubHtml(st)}<div class="pan-stage">${svgMarkup(st)}</div>
        <aside class="pan-side">${sayHtml(st, sel, ctx)}${railHtml(sel)}</aside>`;
      /* 窄屏默认整盘入屏：一上来就横滚只剩半环，盘就成了别人家的图；要读小字再去按「看清」。 */
      if (narrowMq.matches) box.classList.add('is-fit');
      syncFitUi();
      centerStage(false);
      apply();
    }
    sig = sg;
  };
  /* 窄屏画幅比屏宽，但一上来只剩一条环带的窗，等于替读者把盘裁掉大半：
     九二零以下默认整盘缩进屏宽（is-fit）先看格局，看清小字才是去按「看清」的决定。
     提示语与按钮名都随这把椅子的状态走，两态各说各的话，不说含糊的那一句。 */
  const narrowMq = matchMedia('(max-width:920px)');
  const fitLabel = (fit) => (narrowMq.matches ? (fit ? '看清' : '看全') : (fit ? '复原' : '看全'));
  const tipText = (fit) => (fit
    ? '整盘缩在屏宽里先看格局；要看清环上的字，点机枢的「看清」回到原大，再左右滑动。点环上的格即读该环全表。'
    : '盘比屏宽：左右滑动可看全每一环；要看整盘格局，点机枢的「看全」。点环上的格即读该环全表。');
  const syncFitUi = () => {
    const fit = box.classList.contains('is-fit');
    const hub = box.querySelector('[data-hub=fit]');
    if (hub) { hub.setAttribute('aria-pressed', String(fit)); hub.textContent = fitLabel(fit); }
    const tip = document.querySelector('.pan-tip');
    if (tip) tip.textContent = tipText(fit);
  };
  box.addEventListener('pointerover', (ev) => {
    const g = ev.target.closest('[data-ring]');
    const id = g ? g.dataset.ring : null;
    if (id !== hot) { hot = id; hover(); }
  });
  box.addEventListener('pointerleave', () => { if (hot) { hot = null; hover(); } });
  box.addEventListener('click', (ev) => {
    const hub = ev.target.closest('[data-hub]');
    if (hub) {
      if (hub.dataset.hub === 'center') centerStage(true);
      else {
        /* 看全只撤最小画幅：八八零换成百分之百，整盘一屏，格局看得见，字也跟着小下去，
           所以它是一把来回的椅子，不是一条单行线，按下去的状态写在 aria-pressed 上。 */
        const fit = box.classList.toggle('is-fit');
        syncFitUi();
        centerStage(fit);
      }
      return;
    }
    const btn = ev.target.closest('.pan-rbtn');
    if (btn) { sel = sel === btn.dataset.ring ? 'intro' : btn.dataset.ring; apply(); centerStage(true); return; }
    const cell = ev.target.closest('.hit, .sec, .sec-now, .sec-tu');
    if (cell && RING_BY[cell.dataset.ring]) { sel = cell.dataset.ring; apply(); centerStage(true); return; }
    /* 落在盘上却不在任何一环里，就是「这一环不读了」：环带收回、界画归零，盘面复原样。 */
    if (sel !== 'intro' && ev.target.closest('.pan-stage')) { sel = 'intro'; apply(); }
  });
  /* 盘的格没有自己的动作：点一格只是选中它所属的那一环。所以键盘的落点是环表，
   * 而不是 266 个格子——给每格一个焦点，只是把两百多次 Tab 压在键盘用户身上。
   * 环表整列只占一个 Tab 落点，列内方向键走位、Home/End 到首尾，Enter 与空格照按钮本分激活。 */
  const rings = roving(box, '.pan-rbtn');
  paint();
  let minute = Math.floor(Date.now() / 60000);
  const timer = setInterval(() => {
    const m = Math.floor(Date.now() / 60000);
    if (m !== minute) { minute = m; paint(); }
  }, 15000);
  return () => { clearInterval(timer); rings.stop(); };
}
