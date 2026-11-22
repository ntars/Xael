/* 盘局馆：一盘一页，盘上只画内核当场算出的结构量。
 * 取数是白名单式的：每个 build 只挑它要画的那几个字段，内核返回里的判语、等第、宜忌一类
 * 字段在本文件里既不解包也不落地——不是过滤掉，是根本没去读。
 * 同一历元必得同一盘；起盘口径原样交回页面，由 .verbatim 引述器照录，一字不改。 */
import { mysticGatesHourChart, GONG_DIR } from '../../core/mystic-gates/hour-chart.js';
import { mysticGatesDayChart } from '../../core/mystic-gates/day-chart.js';
import { mysticGatesYearChart, mysticGatesMonthChart } from '../../core/mystic-gates/year-month-chart.js';
import { mysticGatesQuarterChart } from '../../core/mystic-gates/quarter-chart.js';
import { mysticGatesFlyingChart } from '../../core/mystic-gates/flying-chart.js';
import { mysticGatesMirrorChart } from '../../core/mystic-gates/mirror-chart.js';
import { sixRenChart } from '../../core/six-ren/chart.js';
import { sixRenBifaOf } from '../../core/six-ren/bifa.js';
import { purpleStarChart } from '../../core/purple-star/chart.js';
import { transformationsOf } from '../../core/purple-star/transformations.js';
import { flyingStarsChart } from '../../core/geomancy/flying-stars.js';
import { lifeGua, lifeGuaSanYuan, eightMansionsStars, GONG, DAYOU_NIAN_GE } from '../../core/geomancy/eight-mansions.js';
import { sixLinesCast, timeBacks } from '../../core/six-lines/cast.js';
import { plumBlossomChart } from '../../core/plum-blossom/chart.js';
import { fourPillarsChart } from '../../core/four-pillars/chart.js';
import { chartPatternsOf } from '../../core/four-pillars/patterns.js';
import { luckCyclesOf } from '../../core/four-pillars/luck-cycles.js';
import { dayNo, fromDayNo, solarToJdn, jdnToSolar } from '../../core/calendar/julian.js';
import { daySexagenary, daySexagenaryIndex, monthBranchIndex } from '../../core/calendar/sexagenary.js';
import { solarTermsTable, JIE_ONLY, QI_ONLY, JIE_OF_MONTH } from '../../core/calendar/solar-terms.js';
import { lunarYearStructure, lunarYearDays, leapMonth, solarToLunisolar, LUNAR_MONTH_NAMES } from '../../core/calendar/lunisolar.js';
import { jianchuOf, jianchuStackOf } from '../../core/almanac/twelve-officers.js';
import { BRANCHES } from '../../core/common/constants.js';
import { sunLon } from '../../core/calendar/astronomy.js';
import { BAGUA } from '../../core/common/hexagrams.js';
import {
  CITE, XIU, XIU_SUM, XIU_FIRST, HETU, SHENG_XU, KE_XU, LUO9, XIAN_XU, SI_XIANG, LIANGYI,
  PEI_XIAN, PEI_HOU, HOU_FANG, BAGUA_FANG, FENYE, FENYE_DUP, FENYE_NOTE,
  RICHAO_DIFF, MEIHUA_SHENG, MEIHUA_SHUAI, JIANCHU_XU, JIANCHU_GE,
  STAGE12, SHENG_WEI, SAN_HE_GE, SISHI,
  SS_QIN, SS_GUI_REN, SS_TAIJI, SS_WENCHANG, SS_LU, SS_YANGREN, SS_JINYU, SS_HONGYAN,
  SS_JU, SS_YUE, SS_TIANXI, SS_NIAN, SS_QUE,
  JZ60, JZ_XUN, JZ_GE, JZ_SHE, JZ_FEI, JZ_BAI, JZ_CUO, JZ_GUI, JZ_LUAN, JZ_HE,
  GY81, GY_LABEL, GY_BU, GY_TONG, GY_MING, GY_JIAO, GY_MAO, GY_DIFF,
  SH10, SH_CL, SH_EX, SH_ZHU,
  GE_TAB, GE_PRO, GE_SUM, GE_BAD, GE_TU, GE_YJ, GE_YJ_SUM, GE_YJ_SAY, GE_ZX, GE_PRO_EQ,
  GE120, GE_WAI, GE_BA, GE_CAI, GE_MID, GE_CASES,
  LL_BEN, LL_FA, LL_MEAS, LL_ZHANG, LL_YI,
  BF_BIAN, BF_YW, BF_KN, BF_QUE, BF_YI,
} from './pan-data.js';

const esc = (s) => String(s ?? '').replace(/[&<>]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' }[c]));
const RAD = Math.PI / 180;
const W = 640, CC = W / 2;
/* 盘面角：自正上方顺时针量。南上北下、左东右西——与首页阵盘同一根轴，故北在盘底。 */
const px = (r, deg) => [CC + r * Math.sin(deg * RAD), CC - r * Math.cos(deg * RAD)];
const fp = (r, deg) => { const [x, y] = px(r, deg); return `${x.toFixed(1)} ${y.toFixed(1)}`; };
function wedge(r0, r1, a0, a1) {
  const big = a1 - a0 > 180 ? 1 : 0;
  return `M${fp(r1, a0)}A${r1} ${r1} 0 ${big} 1 ${fp(r1, a1)}L${fp(r0, a1)}A${r0} ${r0} 0 ${big} 0 ${fp(r0, a0)}Z`;
}
const wedgePath = (r0, r1, a0, a1) => `<path class="wsec" d="${wedge(r0, r1, a0, a1)}"/>`;
function wtext(r, deg, s, cls) {
  const [x, y] = px(r, deg);
  return `<text class="${cls}" x="${x.toFixed(1)}" y="${y.toFixed(1)}" text-anchor="middle" dominant-baseline="central">${esc(s)}</text>`;
}
/* 一环 n 格：lines 自外缘向圆心均分排布；start 为第 0 格的角度（支环与八方环皆以北为底） */
function ring(n, r0, r1, items, start = 0) {
  const step = 360 / n, T = r1 - r0;
  return items.map((it, k) => {
    const a0 = start + k * step, am = a0 + step / 2;
    const L = it.lines;
    return `<g class="band" style="--i:${k}">${wedgePath(r0, r1, a0, a0 + step)}`
      + (it.on ? `<path class="wsec-now" d="${wedge(r0, r1, a0, a0 + step)}"/>` : '')
      + L.map((ln, i) => wtext(r1 - T * ((2 * i + 1) / (2 * L.length)), am, ln[0],
        `lb lb-${ln[1] || 'md'}${i === 0 && it.on ? ' lb-now' : i === 0 ? ' lb-key' : ''}`)).join('')
      + '</g>';
  }).join('');
}
/* 中注：lines 为 [文字, 字号档]，居中竖排成组。行距取 40，窄屏缩到五成后仍留得住最大一档的字 */
function wheelSvg(rings, label, mid) {
  const gap = 40, y0 = CC - ((mid.length - 1) * gap) / 2;
  return `<div class="pt-wheel"><svg class="wheel" viewBox="0 0 ${W} ${W}" role="img" aria-label="${esc(label)}">`
    + `<circle class="frame" cx="${CC}" cy="${CC}" r="300"/>${rings}`
    + mid.map((m, i) => `<text class="wt wt-${m[1]}" x="${CC}" y="${(y0 + i * gap).toFixed(1)}" text-anchor="middle" dominant-baseline="central">${esc(m[0])}</text>`).join('')
    + '</svg></div>';
}

/* 洛书九宫（南上）：巽4 离9 坤2／震3 中5 兑7／艮8 坎1 乾6 —— 与内核紫白盘布宫之序同一 */
const GRID9 = [4, 9, 2, 3, 5, 7, 8, 1, 6];
const pt9 = (cells) => `<div class="pt9">${cells.map((c, i) => `<div class="pc${c.on ? ' is-on' : ''}${c.shi ? ' is-shi' : ''}" style="--i:${i}">`
  + `<p class="pc-h"><i>${c.g}</i><span>${esc(c.dir)}</span></p>${c.body}</div>`).join('')}</div>`;

const ke = (e) => ({ y: e.y, m: e.m, d: e.d, h: e.h, minute: e.mi, gender: e.g === 'female' ? '女' : '男' });
const CN4 = ['一', '二', '三', '四'];

/* ══════ 奇门诸家盘 ══════ */
/* 一格只画内核给了的那几行：神、星、门、干四行，缺哪一行就不落哪一行——
 * 原文未载之事项（如日支定局式的八神与天盘三奇六仪）宁缺不补，也不借他家之法凑满。
 * 门名一律补「门」字：日支定局式内核省作单字，界面上各家盘同名同写。 */
const cellsOf = (q) => q.cells || [1, 2, 3, 4, 5, 6, 7, 8, 9].map((g) => ({
  宫: g, 神: q.八神 && q.八神[g], 星: (q.天盘 && q.天盘[g]) || (q.九星 && q.九星[g]),
  门: q.八门 && q.八门[g], 天盘干: q.天盘干 && q.天盘干[g], 地盘干: q.地盘 && q.地盘[g],
}));
function qimenGrid(q, fu, shi, wu) {
  const by = Object.fromEntries(cellsOf(q).map((c) => [c.宫, c]));
  return pt9(GRID9.map((g) => {
    const c = by[g];
    const L = [];
    if (c.神) L.push(`<p class="pc-god">${esc(c.神)}</p>`);
    if (c.星) L.push(`<p class="pc-star">${esc(c.星)}</p>`);
    if (c.门 && c.门 !== '中宫无门') L.push(`<p class="pc-gate">${esc(c.门.length > 1 ? c.门 : c.门 + '门')}</p>`);
    if (c.天盘干 || c.地盘干) L.push(`<p class="pc-gan">${c.天盘干 ? `<b>${esc(c.天盘干)}</b>` : ''}<i>${esc(c.地盘干 || '')}</i></p>`);
    /* 转盘时家与刻家：九星八门八神三环皆不含中五，唯地盘之仪照排于五宫，
     * 故此格仍画内核给的那一行仪，只在下面补一句寄坤二——不拿注语盖掉盘上实有之字。 */
    return { g, dir: GONG_DIR[g], on: fu === g, shi: shi === g,
      body: L.join('') + (g === 5 && wu ? `<p class="pc-x">${wu}</p>` : '') };
  }));
}
const WU_JI = '寄坤二';
const KEY_QM = '<p class="pt-key"><span class="kb is-on">白框</span>值符之宫<i></i><span class="kb is-shi">白门</span>值使之宫<i></i>每宫自上而下为八神、九星、八门、天盘干（大字）与地盘干（小字）；天禽随天芮同宫，中五不布星、门、神，唯地盘之仪照排，落宫取值则寄坤二</p>';

function qimenBoard(e) {
  const q = mysticGatesHourChart(ke(e));
  return {
    board: qimenGrid(q, q.值符宫, q.值使落宫, WU_JI) + KEY_QM,
    read: [['四柱', `${q.四柱.年} ${q.四柱.月} ${q.四柱.日} ${q.四柱.时}`],
      ['节气与遁', `${q.节气}，${q.遁}`], ['局', q.局], ['旬首', q.旬首],
      ['值符', `${q.值符}，落${q.值符宫}宫（${GONG_DIR[q.值符宫]}）`],
      ['值使', `${q.值使}，落${q.值使落宫}宫（${GONG_DIR[q.值使落宫]}）`]],
    src: [q.口径],
  };
}

function qimenDayBoard(e) {
  const q = mysticGatesDayChart(ke(e));
  return {
    board: qimenGrid(q, q.日干宫, q.值使落宫, null)
      + '<p class="pt-key"><span class="kb is-on">白框</span>日干所落之宫<i></i><span class="kb is-shi">白门</span>值使之宫<i></i>日家不以时辰起局，一局管十日，故盘上没有旬首随时辰移转之事。中五一格：星作天禽，地盘之仪存于本宫，八门不入中五，值使数至中五则寄坤二</p>',
    read: [['日期', q.日期], ['日干支', q.日干支], ['遁与局', `${q.遁}，${q.元}，${q.局}`],
      ['定元所据', `${q.段起点}起算，距起算甲子日 ${q.距起算天数} 日`],
      ['旬首', `${q.旬首}，其仪${q.旬首仪}在地盘${q.旬首宫}宫`],
      ['值符', `${q.值符}，随日干${q.日干}落${q.日干宫}宫（${GONG_DIR[q.日干宫]}）`],
      ['值使', `${q.值使}，本宫${q.值使本宫}，落${q.值使落宫}宫（${GONG_DIR[q.值使落宫]}）`]],
    src: q.口径,
  };
}

function qimenYmBoard(e) {
  const a = mysticGatesYearChart(ke(e)), b = mysticGatesMonthChart(ke(e));
  const one = (nm, q) => `<figure class="pt-unit"><figcaption>${esc(nm)}<span>${esc(q.干支)}，${esc(q.遁)}${esc(q.局数)}局</span></figcaption>`
    + qimenGrid(q, q.干宫, q.支宫, null) + '</figure>';
  return {
    board: `<div class="pt-pair">${one('年家', a)}${one('月家', b)}</div>`
      + '<p class="pt-key"><span class="kb is-on">白框</span>干所落之宫<i></i><span class="kb is-shi">白门</span>支所落之宫<i></i>年家与月家一律阴遁，八神逆排；值符随其干、值使随其支，支不在盘上，故自旬首仪所在宫按该干支在本旬中的位次逆数九宫。两盘同出一历元，只因取年柱与取月柱而异</p>',
    read: [['年干支', `${a.年干支}（${a.干支年}年），${a.元}，${a.局}，距上元 ${a.距上元}年`],
      ['月干支', `${b.月干支}，${b.月序}，${b.元}，${b.局}`],
      ['年家', `值符${a.值符星}随${a.干}落${a.干宫}宫，值使${a.值使门}随${a.支}落${a.支宫}宫`],
      ['月家', `值符${b.值符星}随${b.干}落${b.干宫}宫，值使${b.值使门}随${b.支}落${b.支宫}宫`],
      ['两家同法', '同一套排盘之法，年取年柱、月取月柱；此处并置，非另起一式']],
    src: [a.口径, b.口径],
  };
}

function qimenKeBoard(e) {
  const q = mysticGatesQuarterChart(ke(e));
  if (q.err) throw new Error(q.err);
  const rows = q.十刻一览.map((k, i) => `<tr${k.当前 ? ' class="is-move"' : ''} style="--i:${i}">`
    + `<td class="k">第${k.刻}刻</td><td>${esc(k.刻柱)}</td><td>${esc(k.局数)}局</td></tr>`).join('');
  return {
    board: qimenGrid(q, q.刻干宫, q.值使落宫, WU_JI)
      + '<p class="pt-key"><span class="kb is-on">白框</span>刻干所落之宫<i></i><span class="kb is-shi">白门</span>值使所落之宫<i></i>刻家以本时辰的时家局为初刻之局，此后阳遁一局一局加、阴遁一局一局减；八神随小值符，八门之顺逆随刻干之阴阳。星、门、神三环皆不出中五，唯地盘之仪照排五宫，故中五之仪寄于坤二</p>'
      + `<div class="pt-side"><div class="pt-blk"><p class="blk-h">本时辰十刻</p>`
      + `<div class="tbl-wrap"><table class="tbl pt6"><thead><tr><th>刻</th><th>刻柱</th><th>局数</th></tr></thead><tbody>${rows}</tbody></table></div>`
      + '<p class="blk-note">白底一行为历元所在之刻。一时辰十刻，刻局递迁，故同一时辰之内盘随刻而变。</p></div></div>',
    read: [['四柱', `${q.四柱.年} ${q.四柱.月} ${q.四柱.日} ${q.四柱.时}`],
      ['刻柱', `${q.刻干支[0]}${q.刻干支[1]}，本时辰第${q.刻序}刻`],
      ['局数递迁', `时家${q.时家局数}局，移${q.移宫}宫得${q.刻局数}局（${q.遁}）`],
      ['旬首', `${q.旬首}，其仪${q.旬首仪}在地盘${q.旬首宫}宫`],
      ['值符', `${q.值符}，随刻干落${q.刻干宫}宫（${GONG_DIR[q.刻干宫]}）`],
      ['值使', `${q.值使}，落${q.值使落宫}宫（${GONG_DIR[q.值使落宫]}）`],
      ['八门顺逆', q.八门逆行 ? '逆布' : '顺布']],
    src: q.缺口,
  };
}

function qimenFlyBoard(e) {
  const q = mysticGatesFlyingChart(ke(e));
  return {
    board: qimenGrid(q, q.时干宫, q.值使落宫, null)
      + '<p class="pt-key"><span class="kb is-on">白框</span>值符之宫<i></i><span class="kb is-shi">白门</span>值使之宫<i></i>飞盘一派：九星按洛书数序逐宫飞布，八门按本位飞布，神盘用九神而非转盘八神（阴遁为白虎、玄武，阳遁为勾陈、朱雀）。中五在飞盘自成一格，九神与当值之星皆飞入本宫，故与转盘诸家不同，本式不寄坤二</p>',
    read: [['时刻', q.时刻], ['干支', `${q.干支.年} ${q.干支.月} ${q.干支.日} ${q.干支.时}`],
      ['遁与局', `${q.遁}，${q.局}`], ['定局来源', q.定局来源],
      ['旬首', `${q.旬首}，在地盘${q.旬首宫}宫`],
      ['值符', `${q.值符}，随${q.值符星}落${q.时干宫}宫（${GONG_DIR[q.时干宫]}）`],
      ['值使', `${q.值使}，落${q.值使落宫}宫（${GONG_DIR[q.值使落宫]}）`]],
    src: q.口径,
  };
}

function qimenMirrorBoard(e) {
  const q = mysticGatesMirrorChart(ke(e));
  return {
    board: qimenGrid(q, null, null, null)
      + '<p class="pt-key">每宫自上而下为九星与地盘干（小字），八门不入中五<i></i>本式原文只给定局、九星、八门三事，故盘上只画此三行；八神排法、天盘三奇六仪、值符值使皆原文未载，一概不画，也无格作白标</p>',
    read: [['日干支', q.日干支], ['阴阳遁', q.阴阳遁], ['局数', `${q.局数}局`],
      ['日差', `距最近甲子日 ${q.日差} 日`],
      ['定局', `以日支取局，${q.日干支.slice(1)}为支`]],
    src: [q.name, ...q.缺口],
  };
}

/* ══════ 玄空紫白盘 ══════ */
function starsBoard(e) {
  const f = flyingStarsChart(ke(e));
  const one = (name, o) => {
    const stars = String(o.盘).split(' | ');
    return `<figure class="pt-unit"><figcaption>${esc(name)}<span>入中${esc(o.入中)}${o.顺 === false ? '，逆飞' : o.顺 === true ? '，顺飞' : ''}</span></figcaption>`
      + pt9(GRID9.map((g, i) => ({ g, dir: GONG_DIR[g], on: g === 5, body: `<p class="pc-star">${esc(stars[i])}</p>` })))
      + '</figure>';
  };
  return {
    board: `<div class="pt-quad">${one('年紫白', f.年紫白)}${one('月紫白', f.月紫白)}${one('日紫白', f.日紫白)}${one('时紫白', f.时紫白)}</div>`
      + '<p class="pt-key"><span class="kb is-on">白底</span>入中之宫<i></i>四盘同以洛书九宫布之，只入中之星与顺逆各异；「五」居中宫之日如实照录，不作另派</p>',
    read: [['三元九运', `第${f.三元九运.运}运，${f.三元九运.星}当令${f.三元九运.年份 ? `（${f.三元九运.年份}）` : ''}`],
      ['月紫白', `节气月第${f.月紫白.月序}月，${f.月紫白.入中}入中`],
      ['日紫白', `${f.日紫白.段落}一段，${f.日紫白.入中}入中，${f.日紫白.顺 ? '顺飞' : '逆飞'}`],
      ['时紫白', `${f.时紫白.入中}入中，${f.时紫白.顺 ? '顺飞' : '逆飞'}`]],
    src: [f.口径],
  };
}

/* ══════ 八宅游年盘 ══════ */
const GONG_NUM = Object.fromEntries(Object.entries(GONG).map(([n, g]) => [g.卦, Number(n)]));
function bazhaiBoard(e) {
  const g = ke(e), a = lifeGua(e.y, g.gender), b = lifeGuaSanYuan(e.y, g.gender);
  const starOf = Object.fromEntries(Object.entries(eightMansionsStars(a.卦) || {}).map(([s, n]) => [n, s]));
  const items = ['坎', '艮', '震', '巽', '离', '坤', '兑', '乾'].map((gua) => {
    const n = GONG_NUM[gua];
    return { on: a.命卦数 === n, lines: [[GONG[n].方位, 'lg'], [gua, 'sm'], [starOf[n] || '', 'md']] };
  });
  return {
    board: wheelSvg(ring(8, 150, 300, items, 180),
      `八宅游年盘，命卦${a.卦}，八方游年星${items.map((x, i) => ['坎', '艮', '震', '巽', '离', '坤', '兑', '乾'][i] + x.lines[2][0]).join('，')}`,
      [[`${a.卦}卦`, 1], [a.方位, 2], [a.东西命 === '东' ? '东四命' : '西四命', 2]])
      + '<p class="pt-key"><span class="kb is-on">白格</span>本命卦所居之方<i></i>一环八方，自外而内为方位、卦名、该方游年星。星名是底本术语，本盘不载等第之说</p>',
    read: [['命卦（年算法）', `${a.卦}（${a.方位}），取${e.y}年末二位得${a.年数字}`],
      ['命卦（三元九宫法）', `${b.卦}（${b.方位}），${b.元}第${b.步数 + 1}步`],
      ['两法并存', '年算法取近世通行，三元九宫法出《钦定协纪辨方书》卷三十四引《三元经》。同一年两说各得其一，此处并列，不强行统一']],
    src: [`大游年歌${a.卦}：${DAYOU_NIAN_GE[a.卦] || '底本未出'}`, b.说明].filter(Boolean),
  };
}

/* ══════ 六壬天地盘 ══════ */
function liurenBoard(e) {
  const r = sixRenChart(ke(e));
  const chuan = Object.fromEntries(r.三传.map((c, i) => [c.支, ['初', '中', '末'][i]]));
  const keAt = {};
  r.四课.forEach((k) => { if (!keAt[k.位]) keAt[k.位] = k.课; });
  const rings = `<circle class="frame-in" cx="${CC}" cy="${CC}" r="228"/><circle class="frame-in" cx="${CC}" cy="${CC}" r="150"/>`
    + ring(12, 228, 300, r.天地盘.map((t) => ({ lines: [[t.天盘, 'lg'], [r.十二天将.将[t.天盘] || '', 'sm']] })), 180)
    + ring(12, 150, 226, r.天地盘.map((t) => ({
      on: !!chuan[t.地盘],
      lines: [[t.地盘, 'lg'], [chuan[t.地盘] ? `${chuan[t.地盘]}传` : keAt[t.地盘] ? `${CN4[keAt[t.地盘] - 1]}课` : '', 'sm']],
    })), 180);
  return {
    board: wheelSvg(rings, `六壬天地盘，${r.月将.name}加${r.干支.时}之时，外环天盘与其天将、内环地盘`,
      [[r.月将.name, 1], [`${r.昼夜}${r.贵人}贵人${r.十二天将.顺逆}行`, 2], [`${r.课体}课`, 3], [`${r.旬首}旬，空${r.旬空.join('')}`, 3]])
      + '<p class="pt-key"><span class="kb is-on">白格</span>三传所临地盘之位<i></i>地盘十二支定位不动，天盘以月将加时旋转，外环天将随天盘之支；小字为四课与三传落位</p>'
      + `<div class="pt-side"><div class="pt-blk"><p class="blk-h">四课</p><ul class="ke4">`
      + r.四课.map((k) => `<li><span>课${CN4[k.课 - 1]}</span><b>${esc(k.上)}</b><em>加</em><i>${esc(k.位)}</i><u>${esc(k.课位五行)}</u></li>`).join('')
      + '</ul></div>'
      + `<div class="pt-blk"><p class="blk-h">三传</p><ul class="sc3">`
      + r.三传.map((c) => `<li><span>${esc(c.传)}传</span><b>${esc(c.支)}</b><em>${esc(c.天将)}</em>${c.遁干 ? `<i>遁${esc(c.遁干)}</i>` : ''}</li>`).join('')
      + '</ul><p class="blk-note">发用' + esc(String(r.发用).split('·').join('、')) + '。三传之支白标于地盘环，天将见于外环同支之位。</p></div></div>',
    read: [['月将', `${r.月将.name}，序第${r.月将.序}`], ['干支', r.干支], ['昼夜', r.昼夜],
      ['贵人', `${r.贵人}，${r.十二天将.顺逆}行`], ['旬空', r.旬空.join('、')],
      ['驿马', `日马${r.驿马}，月马${r.月驿马}${r.天马 ? `，天马${r.天马}` : ''}`]],
    src: [r.口径],
  };
}

/* ══════ 紫微十二宫盘 ══════ */
const ZW_POS = { 子: [4, 3], 丑: [4, 2], 寅: [4, 1], 卯: [3, 1], 辰: [2, 1], 巳: [1, 1], 午: [1, 2], 未: [1, 3], 申: [1, 4], 酉: [2, 4], 戌: [3, 4], 亥: [4, 4] };
const HUA = ['禄', '权', '科', '忌'];
function ziweiBoard(e) {
  const z = purpleStarChart(ke(e));
  const dax = Object.fromEntries((z.大限 || []).map((d) => [d.宫, d.大限]));
  const cells = z.cells.map((c) => {
    const [row, col] = ZW_POS[c.支];
    const hua = c.四化 || [];
    const mark = (s) => `<b${hua.some((x) => x.startsWith(s)) ? ' class="is-hua"' : ''}>${esc(s)}</b>`;
    /* 无星之注只在一宫主辅皆空时才落笔：有主星而无辅星，本宫并非无星 */
    const stars = (c.主星 || []).map(mark).join('')
      + (c.辅星 || []).map((s) => `<i${hua.some((x) => x.startsWith(s)) ? ' class="is-hua"' : ''}>${esc(s)}</i>`).join('');
    return `<div class="zc${c.是命宫 ? ' is-ming' : ''}${c.是身宫 ? ' is-shen' : ''}" style="grid-area:${row}/${col}">`
      + `<p class="zc-n">${esc(c.宫)}${c.是身宫 ? '<em>身</em>' : ''}</p>`
      + `<p class="zc-s">${stars || '<u>本宫无星</u>'}</p>`
      + `<p class="zc-f">${hua.map(esc).join('、')}</p>`
      + `<p class="zc-m">${esc(c.干支)}<span>${esc(dax[c.宫] || '')}</span></p></div>`;
  }).join('');
  const ming = z.cells.find((c) => c.是命宫);
  return {
    board: `<div class="pt12">${cells}<div class="zt" style="grid-area:2/2/span 2/span 2">`
      + '<p class="zt-t">十二宫盘</p>'
      + [['农历', z.lunar], ['阴阳', z.阴阳], ['五行局', z.五行局], ['命主', z.命主星], ['身主', z.身主星],
        ['生年四化', HUA.filter((k) => z.四化[k]).map((k) => `${z.四化[k]}化${k}`).join('，')]]
        .map(([k, v]) => `<p class="zt-r"><span>${esc(k)}</span>${esc(v)}</p>`).join('')
      + '<p class="zt-b">宫位以地支定位，南上北下、左东右西。宫内诸星、生年四化与大限起数皆安星规则之所得。</p></div></div>'
      + '<p class="pt-key"><span class="kb is-on">白框</span>命宫<i></i>一宫四行：宫名、宫内诸星（大字主星、小字辅星）、生年四化、宫干支与大限。本宫无星者如实留空，不借对宫补写</p>',
    read: [['命宫', `${ming ? ming.支 : z.命宫.位}（${z.命宫.干支}），主星${(z.命宫.主星 || []).join('、') || '无'}`],
      ['身宫', `${z.身宫.宫}（${z.身宫.位}）`], ['五行局', z.五行局], ['阴阳', z.阴阳]],
    src: [z.四化.依据, z.口径].filter(Boolean),
  };
}

/* ══════ 六爻纳甲盘 ══════ */
const YAO_W = ['初', '二', '三', '四', '五', '上'];
function liuyaoBoard(e) {
  const backs = timeBacks(ke(e));
  const l = sixLinesCast({ ...ke(e), backs });
  if (l.错误) throw new Error(l.错误);
  const rows = l.爻线.slice().reverse().map((y, ri) => {
    const i = 5 - ri;
    const fh = (l.伏飞神 || [])[i];
    const hid = fh && fh.飞神.干支 !== fh.伏神.干支 ? fh.伏神 : null;
    return `<tr${y.动静 !== '静' ? ' class="is-move"' : ''} style="--i:${ri}">`
      + `<td class="y-i">${YAO_W[i]}${y.阴阳 === '阳' ? '九' : '六'}</td>`
      + `<td class="y-bar">${y.阴阳 === '阳' ? '<i></i>' : '<i></i><b></b><i></i>'}</td>`
      + `<td class="y-h">${hid ? `${esc(hid.干支)} ${esc(hid.六亲)}` : '<span class="y-none">本宫见之</span>'}</td>`
      + `<td class="y-g">${esc(y.干支)}</td><td>${esc(y.六亲)}</td><td>${esc(y.五行)}</td>`
      + `<td>${esc(y.六神)}</td><td class="y-e">${esc(y.世应)}</td>`
      + `<td class="y-t">${esc(y.动静 === '静' ? '静' : y.动静.startsWith('老阳') ? '老阳变阴' : '老阴变阳')}</td>`
      + `<td>${esc(y.标记)}</td><td>${esc(l.变卦纳甲 ? l.变卦纳甲[i] : '')}</td></tr>`;
  }).join('');
  return {
    board: `<div class="tbl-wrap"><table class="tbl pt6"><thead><tr>`
      + ['位', '卦体', '伏神', '本卦纳甲', '六亲', '五行', '六神', '世应', '动静', '标记', '变卦纳甲']
        .map((x) => `<th>${esc(x)}</th>`).join('') + `</tr></thead><tbody>${rows}</tbody></table></div>`
      + '<p class="pt-key"><span class="kb is-move">白底</span>动爻一行<i></i>上爻居首。卦体一整段为阳爻、中拆为阴爻；伏神只在本宫卦内不载此六亲时另注</p>',
    read: [['本卦', `${l.本卦}，${l.宫}`], ['变卦', l.变卦 ? `${l.变卦}，${l.变卦宫}` : '六爻皆静，无变卦'],
      ['动爻', (l.动爻 || []).length ? l.动爻.map((n) => YAO_W[n - 1] + '爻').join('、') : '无'],
      ['上下卦', l.上下卦], ['世应', `世在${YAO_W[l.世 - 1]}爻，应在${YAO_W[l.应 - 1]}爻`],
      ['月建日辰', `月建${l.月建}，日辰${l.日辰}`], ['旬空', (l.旬空 || []).join('、')],
      ['起卦所据', `以历元时刻定六爻背数，自初爻至上位为${backs.join(' ')}`]],
    src: [],
  };
}

/* ══════ 四柱干支盘 ══════ */
function sizhuBoard(e) {
  const c = fourPillarsChart(ke(e));
  const d = luckCyclesOf(ke(e), 8);
  const mc = c.月令司令, steps = d.大运;
  const wheel = wheelSvg(ring(steps.length, 196, 300, steps.map((s) => ({ lines: [[s.干支, 'lg'], [s.起始年份, 'sm']] }))),
    `大运环，${d.顺逆}，${steps.length}步，自${steps[0].起始年份}年至${steps[steps.length - 1].结束年份}年`,
    [[d.顺逆, 1], [d.起运.文本, 2], [`${d.起运.落地}入运`, 3]]);
  return {
    board: `<div class="pt4">${['年', '月', '日', '时'].map((k, i) => {
      const p = c.pillars[k];
      return `<div class="pz-c${k === '日' ? ' is-on' : ''}" style="--i:${i}">`
        + `<p class="pz-k">${k}柱</p><p class="pz-gz"><b>${esc(p.干)}</b><b>${esc(p.支)}</b></p>`
        + `<p class="pz-l"><span>十神</span>${esc(p.十神)}</p>`
        + `<p class="pz-l"><span>纳音</span>${esc(p.纳音)}</p>`
        + `<p class="pz-cg"><span>支藏</span>${p.藏干.map((g, gi) => `<i>${esc(g)}<em>${esc(p.藏干十神[gi])}</em></i>`).join('') || '<i>—</i>'}</p>`
        + `<p class="pz-l"><span>旬空</span>${esc((p.旬空 || []).join('、'))}</p>`
        + `<p class="pz-l"><span>星运</span>${esc(p.星运)}，自坐${esc(p.自坐)}</p></div>`;
    }).join('')}</div>`
      + '<p class="pt-key"><span class="kb is-on">白框</span>日柱<i></i>每柱自上而下：干支、十神、纳音、支藏人元及其十神、旬空、日主在该支的十二长生与自坐</p>'
      + `<div class="pt-side"><div class="pt-blk"><p class="blk-h">月令司令</p>`
      + `<p class="mc1">月支${esc(mc.月支)}，${esc(mc.节)}后第${mc.节后天数}日，第${mc.段}段<b class="is-now">${esc(mc.司令)}</b>用事（${mc.段日数}日段之内）。</p></div>`
      + `<div class="pt-blk"><p class="blk-h">大运环</p>${wheel}<p class="blk-note">${esc(d.note)}</p></div></div>`,
    read: [['公历', c.solar], ['农历', c.lunar], ['生肖', c.shengxiao],
      ['日主', `${c.日主.干}，${c.日主.阴阳}${c.日主.五行}`],
      ['八字五行', Object.entries(c.五行.统计).map(([k, v]) => `${k}${v}`).join('，') + `，${c.五行.缺文本}`],
      ['胎元', c.胎元], ['换日口径', c.换日口径], ['排运', d.排法依据]],
    src: [d.起运.note, mc.口径, d.排法依据],
  };
}

/* ══════ 数图三盘：河图洛书、先后天八卦方位、十二宫分野 ══════ */
/* 此三盘不取内核判语之面，只取两类数：底本数表，与内核当场算出的太阳视黄经。
 * 底本数表由 scripts/pan-gen.mjs 从随包 txt 机器抽取，抽取时即与原文互校、与内核既有表互校，
 * 对不上便不写文件；故盘上每一个数都能回到底本的字符偏移上复核。
 * 数图依套印纪律不施白，唯分野盘的今宿今宫是引擎读数，提白。 */
const GU = 365.25;                       /* 周天古度，出底本「三百六十五度四分度之一」，只作换算分母 */
const BOOK_T = { b01: '三命通会', b02: '六壬大全', b03: '卜筮正宗', b05: '增删卜易', b11: '御定星历考原', b12: '梅花易数', b21: '钦定协纪辨方书' };
const CN_D = '〇一二三四五六七八九';
const cn = (n) => {
  n = Math.floor(n);
  if (n < 10) return CN_D[n];
  if (n < 20) return '十' + (n % 10 ? CN_D[n % 10] : '');
  if (n < 100) return CN_D[Math.floor(n / 10)] + '十' + (n % 10 ? CN_D[n % 10] : '');
  if (n < 1000) { const r = n % 100; return CN_D[Math.floor(n / 100)] + '百' + (r ? (r < 10 ? '零' : '') + cn(r) : ''); }
  const q = Math.floor(n / 1000), r = n % 1000;
  return CN_D[q] + '千' + (r ? (r < 100 ? '零' : '') + cn(r) : '');
};
/* 底本原作「隂」，图内名位从今字，引文与原样照录之处仍从其旧 */
const zh = (s) => String(s).replaceAll('隂', '阴');
/* 底本引文原样收录，一字不改；链接回阅读器按字符偏移高亮。
 * 引文须落在 out.board 内：盘的「起盘口径」一节由页面转义，容不下链接。 */
const citeFig = (k) => {
  const c = CITE[k];
  if (!c) return '';
  return `<figure class="pan-cite"><blockquote>${esc(c.quote)}</blockquote>`
    + `<figcaption><a class="arrow" href="#/read?book=${c.book}&amp;fs=${c.start}&amp;fe=${c.end}">`
    + `看《${BOOK_T[c.book] || '底本'}》原文</a>（底本偏移 ${c.start} 至 ${c.end}）</figcaption></figure>`;
};
/* 洛书九宫的视觉位次：南上北下、左东右西，与盘局馆诸九宫同一根轴 */
const CELL_DIR = ['东南', '南', '西南', '东', '中', '西', '东北', '北', '西北'];
const DIR_CELL = Object.fromEntries(CELL_DIR.map((d, i) => [d, i]));
const DEG_CELL = { 0: 1, 45: 2, 90: 5, 135: 8, 180: 7, 225: 6, 270: 3, 315: 0 };
const FLAT9 = LUO9.flat();
const cellOfNum = (n) => FLAT9.indexOf(n);
const yaoLine = (g) => BAGUA[g].爻.slice().reverse().map((y) => `<i class="${y ? 'yy' : 'yn'}"></i>`).join('');

/* ---- 河图点阵：生数内、成数外，奇实偶虚 ---- */
function dots(n, cx, cy, r) {
  const rows = Math.ceil(n / 2), y0 = cy - ((rows - 1) * 13) / 2, a = [];
  for (let i = 0; i < n; i++) {
    const ri = Math.floor(i / 2), last = n % 2 === 1 && ri === rows - 1;
    const dx = last ? 0 : (i % 2 ? 6.5 : -6.5);
    a.push(`<circle class="${n % 2 ? 'dt dt-yang' : 'dt dt-yin'}" cx="${(cx + dx).toFixed(1)}" `
      + `cy="${(y0 + ri * 13).toFixed(1)}" r="${r}"/>`);
  }
  return a.join('');
}
const htx = (x, y, s, cls) => `<text class="${cls}" x="${x.toFixed(1)}" y="${y.toFixed(1)}" `
  + `text-anchor="middle" dominant-baseline="central">${esc(s)}</text>`;
function hetuSvg() {
  const HT_DEG = { 北: 180, 南: 0, 东: 270, 西: 90 };
  const p = [`<circle class="frame-in" cx="${CC}" cy="${CC}" r="88"/>`,
    `<circle class="frame-in" cx="${CC}" cy="${CC}" r="152"/>`,
    `<circle class="frame-in" cx="${CC}" cy="${CC}" r="226"/>`];
  HETU.forEach((g, gi) => {
    if (g.fang === '中') {
      p.push(`<g class="band" style="--i:${gi}">`, dots(g.sheng, CC - 58, CC, 4.5), dots(g.cheng, CC + 58, CC, 5.5),
        htx(CC - 58, CC - 54, cn(g.sheng), 'lb lb-sm'), htx(CC + 58, CC - 54, cn(g.cheng), 'lb lb-sm'),
        htx(CC, CC, g.xing, 'lb lb-name'), '</g>');
      return;
    }
    const deg = HT_DEG[g.fang];
    const [ox, oy] = deg % 180 === 0 ? [40, 0] : [0, -40];   /* 竖轴之组数字列在右，横轴之组列在上 */
    const [sx, sy] = px(118, deg), [mx, my] = px(180, deg), [cx2, cy2] = px(250, deg), [fx, fy] = px(292, deg);
    p.push(`<g class="band" style="--i:${gi}">`,
      dots(g.sheng, sx, sy, 4.5), htx(sx + ox, sy + oy, cn(g.sheng), 'lb lb-sm'),
      htx(mx, my, g.xing, 'lb lb-name'),
      dots(g.cheng, cx2, cy2, 5.5), htx(cx2 + ox, cy2 + oy, cn(g.cheng), 'lb lb-sm'),
      htx(fx, fy, g.fang, 'lb lb-name2') + '</g>');
  });
  return `<div class="pt-wheel"><svg class="wheel" viewBox="0 0 ${W} ${W}" role="img" `
    + `aria-label="河图点阵图，一六为水居北，二七为火居南，三八为木居东，四九为金居西，五十为土居中">`
    + `<circle class="frame" cx="${CC}" cy="${CC}" r="300"/>` + p.join('') + '</svg></div>';
}
/* ---- 五行环：相生比邻而及，相尅隔一位而及 ---- */
function wuxingSvg() {
  const R = 112, S = 160;
  const P = (i, rr) => [S + rr * Math.sin(i * 72 * RAD), S - rr * Math.cos(i * 72 * RAD)];
  const ln = (i, j, cls) => {
    const [x1, y1] = P(i, R), [x2, y2] = P(j, R);
    return `<line class="${cls}" x1="${x1.toFixed(1)}" y1="${y1.toFixed(1)}" x2="${x2.toFixed(1)}" y2="${y2.toFixed(1)}"/>`;
  };
  let s = `<circle class="frame-in" cx="${S}" cy="${S}" r="${R}"/>`;
  for (let i = 0; i < 5; i++) s += ln(i, (i + 1) % 5, 'wx-se');
  for (let i = 0; i < 5; i++) s += ln(i, (i + 2) % 5, 'wx-ke');
  SHENG_XU.forEach((x, i) => {
    const [nx, ny] = P(i, R), [tx, ty] = P(i, R + 38);
    s += `<g class="band" style="--i:${i}"><circle class="wxn" cx="${nx.toFixed(1)}" cy="${ny.toFixed(1)}" r="22"/>`
      + htx(nx, ny, x, 'wxn-t') + htx(tx, ty, cn(i + 1), 'lb lb-sm') + '</g>';
  });
  return `<div class="pt-wheel pt-wheel-sm"><svg class="wheel" viewBox="0 0 320 320" role="img" `
    + `aria-label="五行环，相生之序${SHENG_XU.join('')}，相尅之序${KE_XU.join('')}">` + s + '</svg></div>';
}
/* ---- 洛书点阵与纵横斜十五的当场复算 ---- */
function luoshuHtml() {
  const cells = FLAT9.map((n, i) => `<div class="lc" style="--i:${i}"><p class="lc-n">${cn(n)}</p>`
    + `<div class="dots${n % 2 ? ' is-ji' : ''}">${Array.from({ length: n }, () => '<i></i>').join('')}</div>`
    + `<p class="lc-f">${CELL_DIR[i]}</p></div>`).join('');
  return `<div class="lu9">${cells}</div>`;
}
function luoshuLines() {
  const lines = [];
  ['上横', '中横', '下横'].forEach((k, r) => lines.push([k, LUO9[r]]));
  ['左直', '中直', '右直'].forEach((k, c) => lines.push([k, [LUO9[0][c], LUO9[1][c], LUO9[2][c]]]));
  lines.push(['东南至西北', [LUO9[0][0], LUO9[1][1], LUO9[2][2]]]);
  lines.push(['西南至东北', [LUO9[0][2], LUO9[1][1], LUO9[2][0]]]);
  const all15 = lines.every(([, t]) => t.reduce((a, b) => a + b, 0) === 15);
  return `<ul class="lu15">`
    + lines.map(([k, t]) => `<li><span>${esc(k)}</span><b>${t.map((n) => cn(n)).join('、')}</b>`
      + `<em>${cn(t.reduce((a, b) => a + b, 0))}</em></li>`).join('')
    + `</ul><p class="blk-note">八线各就此盘上的三个数相加。${all15 ? '纵横斜皆成十五。' : '今有不合十五者，此盘即不当出。'}</p>`;
}
function hetuBoard() {
  const tian = HETU.reduce((a, x) => a + x.sheng + x.cheng, 0);
  const jiu = FLAT9.reduce((a, n) => a + n, 0);
  const chain = (xu, word) => xu.map((x, i) => `${x}${word}${xu[(i + 1) % xu.length]}`).join('、');
  return {
    board: `<div class="fig-pair"><figure class="fig"><figcaption>河图<span>生数在内、成数在外</span></figcaption>${hetuSvg()}</figure>`
      + `<figure class="fig"><figcaption>洛书<span>戴九履一、左三右七</span></figcaption>${luoshuHtml()}</figure></div>`
      + '<p class="fig-note">数图不施白：点与字尽属墨版。奇为阳、作实点，偶为阴、作空点。河图以五组分居四方与中央，生数一至五环内而成数六至十环外；洛书以九数布九宫，五居中央。</p>'
      + `<div class="pt-side"><div class="pt-blk"><p class="blk-h">纵横十五</p>${luoshuLines()}</div>`
      + `<div class="pt-blk"><p class="blk-h">五行之序</p>${wuxingSvg()}`
      + `<p class="blk-note">环上一二三四五即底本所记相生之次。实线比邻而及，是为相生（${chain(SHENG_XU, '生')}）；`
      + `虚线隔一位而及，是为相尅（${chain(KE_XU, '尅')}）。二序同在一环之上，只隔一位之差。</p></div>`
      + `<div class="pt-blk"><p class="blk-h">生成之数</p><ul class="wx-tot">`
      + HETU.map((x) => `<li><span>${esc(x.fang)}方${esc(x.xing)}</span><b>${esc(x.shu)}</b><em>生${cn(x.sheng)}、成${cn(x.cheng)}</em></li>`).join('')
      + `<li class="is-tot"><span>天地之数</span><b>${cn(tian)}</b><em>自一至十并计</em></li>`
      + `<li class="is-tot"><span>洛书九数</span><b>${cn(jiu)}</b><em>自一至九并计</em></li></ul>`
      + '<p class="blk-note">生数五、成数五。表中每行记一方：合数居左，生与成分记于右。五行生成之数、相生与相尅二序，皆出《钦定协纪辨方书》数本原一门。</p></div></div>'
      + `<div class="pt-blk"><p class="blk-h">底本原文</p>${['hetu', 'shengshu', 'luoshu', 'luoshu15', 'tiandishu'].map(citeFig).join('')}</div>`,
    read: [['河图五组', HETU.map((x) => `${x.shu}${x.xing}居${x.fang}`).join('，')],
      ['相生之序', chain(SHENG_XU, '生')],
      ['相尅之序', chain(KE_XU, '尅')],
      ['洛书九数', LUO9.map((r) => r.map((n) => cn(n)).join(' ')).join(' ／ ') + `，并计${cn(jiu)}`],
      ['纵横斜', '八线各取三数相加，皆成十五'],
      ['天地之数', `自一至十并计${cn(tian)}，其中生数${cn(HETU.reduce((a, x) => a + x.sheng, 0))}、成数${cn(HETU.reduce((a, x) => a + x.cheng, 0))}`],
      ['取数', '生成数与相生相尅二序出《钦定协纪辨方书》，生数成数之说出《三命通会》，纵横斜皆十五与天地数出《御定星历考原》，四部当场互校']],
    src: [],
  };
}

/* ---- 先后天八卦方位：九宫一格不移动，只换一副名 ---- */
function guaGrid(cells, center, sixiang) {
  return `<div class="pt9 gua9">` + cells.map((g, i) => {
    const body = !g ? `<p class="gg-none">${esc(center)}</p>`
      : `<p class="gg-n">${esc(g)}</p><p class="gg-y">${yaoLine(g)}</p>`
        + (sixiang && sixiang[g] ? `<p class="gg-x">${esc(zh(sixiang[g]))}</p>` : '');
    return `<div class="pc" style="--i:${i}"><p class="pc-h"><i>${cn(FLAT9[i])}</i><span>${CELL_DIR[i]}</span></p>${body}</div>`;
  }).join('') + '</div>';
}
function baguaBoard() {
  /* 两路取法必相符：方位（何卦居何方）与配数（何卦配洛书几数）各走一条路，落到同一格才算成图 */
  const xian = new Array(9).fill(null), hou = new Array(9).fill(null);
  Object.entries(BAGUA_FANG).forEach(([g, f]) => { xian[DEG_CELL[f.deg]] = g; });
  Object.entries(PEI_XIAN).forEach(([g, n]) => { if (xian[cellOfNum(n)] !== g) throw new Error('先天方位与先天配数不合'); });
  Object.entries(HOU_FANG).forEach(([g, d]) => { hou[DIR_CELL[d]] = g; });
  Object.entries(PEI_HOU).forEach(([g, n]) => {
    if (g === '中') { if (cellOfNum(n) !== 4 || hou[4]) throw new Error('后天中五不合'); return; }
    if (hou[cellOfNum(n)] !== g) throw new Error('后天方位与后天配数不合');
  });
  const sixiang = {};
  Object.entries(SI_XIANG).forEach(([s, gs]) => gs.forEach((g) => { sixiang[g] = s; }));
  /* 加爻次序树：太极→两仪→四象→八卦，左右之序即邵子所记之数 */
  const order = Object.keys(XIAN_XU).slice().sort((a, b) => XIAN_XU[a] - XIAN_XU[b]);
  const sxKeys = Object.keys(SI_XIANG);
  sxKeys.forEach((s, k) => {
    if (SI_XIANG[s].join('') !== order.slice(k * 2, k * 2 + 2).join('')) throw new Error('四象配卦与卦次不合');
  });
  ['阳', '阴'].forEach((k, i) => {
    if (LIANGYI[k].join('') !== order.slice(i * 4, i * 4 + 4).join('')) throw new Error('两仪配卦与卦次不合');
  });
  const lx = (i) => 34 + i * 81, mid2 = (a, b) => (a + b) / 2;
  const Y_TJ = 26, Y_LY = 104, Y_SX = 186, Y_GUA = 272;
  const seg = (x1, y1, x2, y2) => `<line class="trunk" x1="${x1.toFixed(1)}" y1="${y1.toFixed(1)}" x2="${x2.toFixed(1)}" y2="${y2.toFixed(1)}"/>`;
  const node = (x, y, s, cls) => `<text class="${cls}" x="${x.toFixed(1)}" y="${y.toFixed(1)}" text-anchor="middle" dominant-baseline="central">${esc(s)}</text>`;
  let tr = '';
  for (let i = 0; i < 2; i++) {
    const lyp = mid2(lx(i * 4), lx(i * 4 + 3));
    tr += seg(317.5, Y_TJ + 14, lyp, Y_LY - 14);
    for (let m = 0; m < 2; m++) {
      const syp = mid2(lx(i * 4 + m * 2), lx(i * 4 + m * 2 + 1));
      tr += seg(lyp, Y_LY + 14, syp, Y_SX - 14);
      for (let j = 0; j < 2; j++) tr += seg(syp, Y_SX + 14, lx(i * 4 + m * 2 + j), Y_GUA - 16);
    }
  }
  sxKeys.forEach((s, k) => { tr += node(mid2(lx(k * 2), lx(k * 2 + 1)), Y_SX, zh(s), 'lb lb-sx'); });
  ['阳仪', '阴仪'].forEach((s, i) => { tr += node(mid2(lx(i * 4), lx(i * 4 + 3)), Y_LY, s, 'lb lb-ly'); });
  tr += node(317.5, Y_TJ, '太极', 'lb lb-tj');
  order.forEach((g, i) => {
    const x = lx(i);
    tr += `<g class="band" style="--i:${i}">` + node(x, Y_GUA, `${g}${cn(XIAN_XU[g])}`, 'lb lb-gua')
      + BAGUA[g].爻.slice().reverse().map((yv, r) => {
        const y = Y_GUA + 26 + r * 15;
        return yv ? `<line class="yao" x1="${x - 21}" y1="${y}" x2="${x + 21}" y2="${y}"/>`
          : `<line class="yao" x1="${x - 21}" y1="${y}" x2="${x - 4}" y2="${y}"/>`
            + `<line class="yao" x1="${x + 4}" y1="${y}" x2="${x + 21}" y2="${y}"/>`;
      }).join('') + '</g>';
  });
  const tree = `<div class="pt-wheel"><svg class="wheel wheel-tree" viewBox="0 0 ${W} 380" role="img" `
    + `aria-label="先天八卦次序图，太极生两仪，两仪生四象，四象生八卦">` + tr + '</svg></div>';
  return {
    board: `<div class="pt-pair pt-pair-2"><figure class="pt-unit"><figcaption>先天八卦方位<span>乾南坤北、离东坎西</span></figcaption>`
      + guaGrid(xian, '虚中五', sixiang) + '</figure>'
      + `<figure class="pt-unit"><figcaption>后天八卦方位<span>离南坎北、震东兑西</span></figcaption>`
      + guaGrid(hou, '中五不用卦', null) + '</figure></div>'
      + '<p class="fig-note">九宫之位不动，先后天只换八卦之名。格头小字是洛书之数与其方位，格中大字是卦，卦下三画即其爻：上画为上位，中断者属阴。先天一盘虚中五，后天一盘以五寄中央。两图各由方位与配数两条路各走一遍，同一格才落笔。</p>'
      + `<div class="pt-blk"><p class="blk-h">先天八卦次序</p>${tree}`
      + '<p class="blk-note">太极分阴阳，阴阳各生二象，四象各生二卦。卦下一二三四五六七八即邵子所记加爻之次；卦下三画自上而下为上位至初爻，与内核爻表同一。四象之名从其下二卦，皆出底本原文。</p></div>'
      + `<div class="pt-blk"><p class="blk-h">底本原文</p>${['houfang', 'xianxu', 'xianpei', 'houpei'].map(citeFig).join('')}</div>`,
    read: [['先天方位', Object.entries(BAGUA_FANG).map(([g, f]) => `${g}${f.fang}`).join('、')],
      ['后天方位', Object.entries(HOU_FANG).map(([g, d]) => `${g}${d}`).join('、') + '，中央五'],
      ['先天配数', Object.entries(PEI_XIAN).map(([g, n]) => `${g}${cn(n)}`).join('、')],
      ['后天配数', Object.entries(PEI_HOU).map(([g, n]) => `${g}${cn(n)}`).join('、')],
      ['卦次', order.map((g) => `${g}${cn(XIAN_XU[g])}`).join('、')],
      ['四象', sxKeys.map((s) => `${zh(s)}为${SI_XIANG[s].join('')}`).join('、')],
      ['两仪', `阳仪${LIANGYI.阳.join('')}，阴仪${LIANGYI.阴.join('')}`],
      ['爻画', order.map((g) => `${g}${BAGUA[g].爻.join('')}`).join('，') + '（自初爻至上位，与卦象同出内核）']],
    src: [],
  };
}

/* ---- 十二宫分野：不等分之弧，起讫度出底本，今宿今宫出内核 ---- */
const slotDeg = (slot) => (((slot % 365) + 365) % 365) * 360 / GU;
/* 不等分之环上的字须沿弧切向排：横排的字在窄弧上会径向溢出，压到邻位与邻环。
 * 下半周翻转取正，读来仍自左而右。 */
function wtan(r, deg, s, cls) {
  const [x, y] = px(r, deg);
  const a = deg > 90 && deg < 270 ? deg + 180 : deg;
  return `<text class="${cls}" x="${x.toFixed(1)}" y="${y.toFixed(1)}" text-anchor="middle" `
    + `dominant-baseline="central" transform="rotate(${a.toFixed(1)} ${x.toFixed(1)} ${y.toFixed(1)})">${esc(s)}</text>`;
}
/* 底本纪宿度每宿俱有初度，初度者即该宿起算之刻，不作〇度 */
const duText = (n) => (n ? `${cn(n)}度` : '初度');
function fenyeBoard(e) {
  const jdn = solarToJdn(e.y, e.m, e.d);
  const lam = sunLon(jdn);
  const gu = ((((lam - 315) % 360) + 360) % 360) * GU / 360;   /* 宿度：自立春日始虚初度，日行一度 */
  const widths = XIU.map((x) => x.du + (x.du ? 1 : 0));
  const edge = [0];
  for (const w of widths) edge.push(edge[edge.length - 1] + w);
  let xi = widths.length - 1;
  for (let i = 0; i < widths.length; i++) if (gu < edge[i + 1]) { xi = i; break; }
  const inXiu = Math.floor(gu - edge[xi]);
  let row = -1;
  FENYE.forEach((r, i) => { if (((gu - r.s) % 365 + 365) % 365 < r.span) row = i; });
  if (row < 0) throw new Error('十二宫区间未包住今日宿度，此盘不当出');
  const cur = FENYE[row];
  const arc = (r0, r1, s0, s1) => `<path class="fy-arc" d="${wedge(r0, r1, slotDeg(s0), slotDeg(s1))}"/>`;
  let R = `<circle class="frame-in" cx="${CC}" cy="${CC}" r="242"/><circle class="frame-in" cx="${CC}" cy="${CC}" r="150"/>`;
  XIU.forEach((x, i) => {
    const now = i === xi, a0 = slotDeg(edge[i]), a1 = slotDeg(edge[i + 1]);
    /* 女宿跨虚初度：角度须取宿度之中再换算，取两角度之中会翻到盘的对面去 */
    const am = slotDeg(edge[i] + widths[i] / 2), sw = widths[i] * 360 / GU;
    /* 弧长者字居环外，弧短者内移：邻位弧不同半径，窄弧上的名与度才压不着旁人。
     * 度字按弧宽分三档，同档之邻必皆宽弧，故相邻二度字之距恒过其字宽 */
    const off = Math.min(1, Math.max(-1, (sw - 8) / 6)) * 6;
    R += `<g class="band" style="--i:${i}">${arc(242, 298, edge[i], edge[i + 1])}`
      + (now ? `<path class="wsec-now" d="${wedge(242, 298, a0, a1)}"/>` : '')
      + wtan(286 + off, am, x.n, `lb lb-xiu${now ? ' lb-now' : ''}`)
      + (x.du ? wtan(sw < 6 ? 246 : sw < 10 ? 259 : 272, am, cn(x.du) + '度', 'lb lb-sm lb-du') : '') + '</g>';
  });
  FENYE.forEach((r, i) => {
    const s1 = r.s + ((((r.e - r.s) % 365) + 365) % 365) + 1;   /* 跨虚初度者补足一周 */
    const now = i === row, am = slotDeg(r.s + (s1 - r.s) / 2);
    R += `<g class="band" style="--i:${i + 28}">${arc(150, 238, r.s, s1)}`
      + (now ? `<path class="wsec-now" d="${wedge(150, 238, slotDeg(r.s), slotDeg(s1))}"/>` : '')
      + wtan(214, am, r.zhi, `lb lb-lg${now ? ' lb-now' : ''}`)
      + wtan(188, am, r.guo, 'lb lb-md')
      + wtan(164, am, cn(r.span) + '度', 'lb lb-sm lb-du') + '</g>';
  });
  const nd = slotDeg(gu), [nx, ny] = px(150, nd);
  R += `<line class="fy-needle" x1="${CC}" y1="${CC}" x2="${nx.toFixed(1)}" y2="${ny.toFixed(1)}"/>`
    + `<circle class="fy-dot" cx="${nx.toFixed(1)}" cy="${ny.toFixed(1)}" r="4"/>`;
  const wheel = wheelSvg(R, `十二宫分野盘，外环二十八宿不等分，内环十二国分野，今日日躔${XIU[xi].n}宿，在${cur.zhi}宫${cur.guo}`,
    [[`${XIU[xi].n}宿${duText(inXiu)}`, 1], [`${cur.zhi}宫${cur.guo}`, 2],
      [`自${cur.from}至${cur.to}`, 3], ['虚初度起算', 3]]);
  const rows = FENYE.map((r, i) => `<tr${i === row ? ' class="is-on"' : ''}>`
    + `<td>${esc(r.zhi)}</td><td>${esc(r.xiu)}</td><td>${esc(r.guo)}</td>`
    + `<td>${esc(r.from)}至${esc(r.to)}</td><td class="fy-n">${r.span}</td>`
    + `<td><a class="cite-name" href="${`#/read?book=${r.book}&fs=${r.start}&fe=${r.end}`}">原文</a></td></tr>`).join('');
  const spanSum = FENYE.reduce((a, r) => a + r.span, 0);
  const zheng = XIU.filter((x) => x.du).length;
  return {
    board: wheel
      + '<p class="pt-key"><span class="kb is-on">白格</span>今日所躔之宿与其宫<i></i>白针指内核当场算出的日躔宿度。外环以古度长短不齐，内环十二宫以起讫度宽窄不一；宫环小字是该宫度广，国名与起讫度皆出底本。底本以觜宿附参、不与初度，故外环只有二十七段弧。</p>'
      + `<div class="tbl-wrap mt-5"><table class="tbl fy-tbl"><thead><tr>`
      + ['宫', '宿', '国', '起讫度', '度广', '底本'].map((x) => `<th>${esc(x)}</th>`).join('')
      + `</tr></thead><tbody>${rows}</tbody></table></div>`
      + `<div class="pt-side"><div class="pt-blk"><p class="blk-h">底本自载三种口径</p>`
      + '<p class="mc1">分野界画在底本里有三处：散文的起讫度、七言歌诀、日躔过宫。本盘之弧从散文起讫度画出，余二者原样照录于下，不强行为之统一。</p>'
      + `<ul class="fy-var">`
      + `<li>日躔过宫之起度与此处不合者：${Object.entries(RICHAO_DIFF).map(([z, d]) => `${z}宫差${cn(d)}度`).join('、')}。</li>`
      + FENYE_DUP.map((d) => `<li>一度两属：${esc(d.at)}，即${esc(d.deg)}并出。</li>`).join('')
      + `<li>十二宫并计${cn(spanSum)}度，周天${cn(XIU_FIRST)}度，所差${cn(spanSum - XIU_FIRST)}度即上条并出之数。</li>`
      + Object.entries(FENYE_NOTE).map(([z, s]) => `<li>${esc(z)}宫：${esc(s)}。</li>`).join('') + '</ul></div>'
      + `<div class="pt-blk"><p class="blk-h">底本原文</p>${['tiyao', 'fenyeVerse', 'richao', 'fenyeZhou'].map(citeFig).join('')}</div></div>`,
    read: [['历元', `${e.y}-${e.m}-${e.d}`],
      ['太阳视黄经', `${lam.toFixed(1)} 度`],
      ['日躔宿度', `自虚初度起${gu.toFixed(1)} 度（底本以立春为日躔之始）`],
      ['今宿', `${XIU[xi].n}宿${duText(inXiu)}`],
      ['今宫', `${cur.zhi}宫${cur.guo}分野，${cur.xiu}，自${cur.from}至${cur.to}`],
      ['周天', `二十七个初度并${XIU_SUM}个正度，合${cn(XIU_FIRST)}度`],
      ['宫环', `十二宫并计${cn(spanSum)}度，多出一度即底本「毕六度」并出`],
      ['起算', '二十八宿度数，自立春日始虚初度（底本原文）']],
    src: [],
  };
}
/* ---- 梅花体用互变：本·互·变三柱，动爻白底，体用为内核所指 ---- */
/* 三柱皆由内核爻表当场画，UI 另按底本起例重排一遍互、变与体用，两路不合即不出盘。
 * 取数只到结构为止：爻、卦名、体用与五行、月建与盛衰；判语之面一概不读。 */
const HU_SRC = ['二', '三', '四', '三', '四', '五'];   /* 互卦某爻所本之内卦爻位（二三四为下、三四五为上） */
/* 底本逐条抄录时为春、秋、夏、冬；盘面之序按注文的月建之序（寅卯春、巳午夏、申酉秋、亥子冬、余为四季）重排，表文不动。 */
const SEASON_MH = ['春', '夏', '秋', '冬', '四季之月'];
function plumBoard(e) {
  const r = plumBlossomChart({ y: e.y, m: e.m, d: e.d, h: e.h });
  const bits = r.本卦.爻, dy = r.动爻;
  if (!Array.isArray(bits) || bits.length !== 6 || dy < 1 || dy > 6) throw new Error('内核未给出六爻与动爻');
  const bian = bits.slice();
  bian[dy - 1] = bian[dy - 1] ? 0 : 1;
  let hu = [bits[1], bits[2], bits[3], bits[2], bits[3], bits[4]];
  if (hu.join('') === bits.join('')) hu = bian.slice();   /* 乾坤无互，互其变卦 */
  if (hu.join('') !== r.互卦.爻.join('')) throw new Error('互卦与底本起例不合');
  if (bian.join('') !== r.变卦.爻.join('')) throw new Error('变卦与底本起例不合');
  const ti = r.体用.体卦, yong = r.体用.用卦;
  if ((dy <= 3 ? r.本卦.下卦 : r.本卦.上卦) !== yong || (dy <= 3 ? r.本卦.上卦 : r.本卦.下卦) !== ti)
    throw new Error('体用与动爻所在不合');
  const q = r.体气;
  if (Object.keys(MEIHUA_SHENG).sort().join() !== [...SEASON_MH].sort().join()) throw new Error('卦气之序与底本季节不合');
  let qi = '';
  if (q && q.季节) {
    const key = q.季节 === '四季' ? '四季之月' : q.季节;
    qi = MEIHUA_SHENG[key].includes(ti) ? '盛' : MEIHUA_SHUAI[key].includes(ti) ? '衰' : '平';
    if (qi !== q.盛衰) throw new Error('卦气盛衰与底本不合');
  }
  const col = (label, name, up, dn, b, mk = {}) => {
    const line = (i) => `<p class="mh-r${mk.dong === i ? ' is-dong' : ''}${mk.bian === i ? ' is-bian' : ''}">`
      + `<span class="mh-p">${YAO_W[i - 1]}</span><span class="mh-bar ${b[i - 1] ? 'yy' : 'yn'}"></span>`
      + (mk.src ? `<span class="mh-s">本${mk.src[i - 1]}</span>` : '') + '</p>';
    const tag = (w) => (mk.ti === w || mk.yong === w
      ? `<b class="mh-ty">${mk.ti === w ? '体' : '用'}</b><span class="mh-wx">${esc(mk.ti === w ? r.体用.体五行 : r.体用.用五行)}</span>` : '');
    return `<figure class="mh-col"><figcaption>${esc(label)}<i>${esc(name)}</i></figcaption><div class="mh-g">`
      + `<p class="mh-t">上卦 ${esc(up)}${tag('上')}</p>` + line(6) + line(5) + line(4)
      + `<p class="mh-t">下卦 ${esc(dn)}${tag('下')}</p>` + line(3) + line(2) + line(1)
      + '</div></figure>';
  };
  const noHu = r.互卦.爻.join('') === r.变卦.爻.join('') && r.互卦.爻.join('') !== r.本卦.爻.join('');
  return {
    board: `<div class="pt-mh">`
      + col('本卦', r.本卦.name, r.本卦.上卦, r.本卦.下卦, bits, { dong: dy, ti: dy <= 3 ? '上' : '下', yong: dy <= 3 ? '下' : '上' })
      + col('互卦', r.互卦.name, r.互卦.上卦, r.互卦.下卦, r.互卦.爻, { src: HU_SRC })
      + col('变卦', r.变卦.name, r.变卦.上卦, r.变卦.下卦, r.变卦.爻, { bian: dy })
      + '</div>'
      + '<p class="pt-key"><span class="kb is-dong">白底</span>本卦动爻一行<i></i>变卦所易之爻以白画；'
      + '体用二字为内核所指，亦提白。上卦三爻居上、下卦三爻居下，自上位读至初爻；'
      + '互卦一柱各爻旁注所本之本卦爻位，即「中间四爻分作两卦」的出处</p>'
      + `<div class="pt-side"><div class="pt-blk"><p class="blk-h">底本原文</p>`
      + `${['meihuaQi', 'meihuaYao', 'meihuaHu', 'meihuaTi'].map(citeFig).join('')}</div>`
      + `<div class="pt-blk"><p class="blk-h">卦气之序</p><ul class="wx-tot">`
      + SEASON_MH.map((s) => `<li${q && (q.季节 === '四季' ? '四季之月' : q.季节) === s ? ' class="is-tot"' : ''}>`
        + `<span>${esc(s)}</span><b>盛${esc(MEIHUA_SHENG[s].join('、'))}</b><em>衰${esc(MEIHUA_SHUAI[s].join('、'))}</em></li>`).join('')
      + '</ul><p class="note">季以月建定：寅卯春、巳午夏、申酉秋、亥子冬，余为四季之月。'
      + `今历元月建${esc(q && q.月建 || '未判')}，体卦${esc(ti)}，其气为${esc(qi || '未判')}。</p></div></div>`,
    read: [['本卦', `${r.本卦.name}，上${r.本卦.上卦}下${r.本卦.下卦}`],
      ['互卦', `${r.互卦.name}，上${r.互卦.上卦}下${r.互卦.下卦}${noHu ? '（乾坤无互，互其变卦）' : ''}`],
      ['变卦', `${r.变卦.name}，上${r.变卦.上卦}下${r.变卦.下卦}`],
      ['动爻', `${YAO_W[dy - 1]}爻，${bits[dy - 1] ? '阳变阴' : '阴变阳'}`],
      ['体用', `体${ti}（${r.体用.体五行}）、用${yong}（${r.体用.用五行}），${r.体用.关系}`],
      ['卦气', q && q.季节 ? `月建${q.月建}，${q.季节}之月，体卦${ti}为${qi}` : '数字起卦不涉月建'],
      ['生体之卦', (r.互变合参.生体卦 || []).length ? r.互变合参.生体卦.join('、') : '无'],
      ['克体之卦', (r.互变合参.克体卦 || []).length ? r.互变合参.克体卦.join('、') : '无'],
      ['起卦所据', `以历元之年支、农历月日与时辰取数，年月日并除八定上卦，加时数除八定下卦、除六定动爻`]],
    src: [],
  };
}

/* ══════ 建除十二值日环 ══════ */
/* 值星只取决于两事：当下司月的月建在哪一支、日支排在月建之后第几位。
 * 底本另给了两条各自独立的话：《历书》出十二字之序与「从月建上起建，顺行十二辰」之法，《淮南子》出正月建寅时十二支各自的值。
 * 序与例各排一遍十二支，再与内核当场所校；三路有一字不合即不出盘。
 * 取数止于结构：只调 jianchuOf 与 jianchuStackOf，其余诸面（义理、别名、宜忌、黄黑道）一概不去读。 */
function jianchuBoard(e) {
  const zhi = (i) => BRANCHES[((i % 12) + 12) % 12].z;
  const at = (j) => jdnToSolar(j);
  const mzOf = (t) => monthBranchIndex(t.y, t.m, t.d);
  const jdn = solarToJdn(e.y, e.m, e.d);
  const mz = mzOf(at(jdn));
  const dz = daySexagenaryIndex(e.y, e.m, e.d) % 12;
  const byXu = (z, jian) => JIANCHU_XU[(((z - jian) % 12) + 12) % 12];   /* 历书字序，自月建起数 */
  const byGe = (z, jian) => JIANCHU_GE[zhi(z + 2 - jian)];               /* 淮南子支表，旋到当下月建 */
  if (JIANCHU_XU.length !== 12 || Object.keys(JIANCHU_GE).length !== 12) throw new Error('底本建除之表不全');
  /* 交节之日：月建变位的第一天。旧月建取交节前一日所司之支。 */
  let back = 1;
  while (back <= 45 && mzOf(at(jdn - back)) === mz) back++;
  if (back > 45) throw new Error('四十五日之内未见交节');
  const jieJdn = jdn - back + 1, jt = at(jieJdn), mzPrev = mzOf(at(jieJdn - 1));
  if (((mz - mzPrev + 12) % 12) !== 1) throw new Error('月建不随交节顺行一位');
  const jieName = JIE_OF_MONTH[jt.m];
  const st0 = solarTermsTable(jt.y)[jieName];
  if (!st0 || st0.m !== jt.m || st0.d !== jt.d) throw new Error('交节之日与节气表不合');
  let fwd = 1;
  while (fwd <= 45 && mzOf(at(jdn + fwd)) === mz) fwd++;
  if (fwd > 45) throw new Error('四十五日之内未遇下一次交节');
  const nt = at(jdn + fwd);
  if (mzOf(nt) !== (mz + 1) % 12) throw new Error('下次交节之月建不进一位');
  const jc = jianchuOf(e.y, e.m, e.d);
  for (let k = 0; k < 12; k++) {
    if (byXu(k, mz) !== byGe(k, mz)) throw new Error('历书字序与淮南子支表不合');
    if (byXu(k, mzPrev) !== byGe(k, mzPrev)) throw new Error('历书字序与交节前之表不合');
  }
  if (byXu(dz, mz) !== jc) throw new Error('底本起例与内核所值不合');
  const zOf = (j) => daySexagenaryIndex(at(j).y, at(j).m, at(j).d) % 12;
  const cells = [];
  for (let j = jieJdn - 3; j <= jieJdn + 4; j++) {
    const t = at(j), zz = zOf(j);
    const stack = jianchuStackOf(t.y, t.m, t.d);
    const ours = (j === jieJdn ? [byXu(zz, mzPrev)] : []).concat([byXu(zz, mzOf(t))]);
    if (stack.join('') !== ours.join('')) throw new Error('交节并值与内核所并不合');
    cells.push({ t, z: zhi(zz), v: ours.join(''), jie: j === jieJdn });
  }
  const showM = cells.map((c, i) => i === 0 || cells[i - 1].t.m !== c.t.m);
  const ringOf = (jian) => BRANCHES.slice(0, 12).map((b, k) => ({
    on: k === dz, lines: [[b.z, 'lg'], [byXu(k, jian), 'md'], [k === jian ? '月建' : '', 'sm']],
  }));
  const strip = `<div class="jc-strip">` + cells.map((c, i) => `<div class="jc-d${c.jie ? ' is-jie' : ''}${c.t.y === e.y && c.t.m === e.m && c.t.d === e.d ? ' is-now' : ''}" style="--i:${i}">`
    + `<p class="jc-m${showM[i] ? '' : ' is-void'}">${c.t.m}月</p><p class="jc-dd">${c.t.d}</p><p class="jc-z">${esc(c.z)}</p><p class="jc-v">${esc(c.v)}</p>`
    + '</div>').join('') + '</div>';
  return {
    board: wheelSvg(`<circle class="frame-in" cx="${CC}" cy="${CC}" r="228"/><circle class="frame-in" cx="${CC}" cy="${CC}" r="150"/>`
      + ring(12, 228, 300, ringOf(mz), 180) + ring(12, 150, 226, ringOf(mzPrev), 180),
      `建除十二值日环，月建${zhi(mz)}，历元${zhi(dz)}日值${jc}，外环为当令月建所定之值，内环为交节前月建所定之值`,
      [[jc, 1], [`月建${zhi(mz)}`, 2], [`日支${zhi(dz)}`, 2], [`交节前月建${zhi(mzPrev)}`, 3]])
      + '<p class="pt-key"><span class="kb is-on">白格</span>历元日支所居之位<i></i>外环两字为支与该支当值之星，第三行小字标出月建之支；内环同十二支，换作交节之前那一月月建所定之值。同一支在两环各得一字，两字只隔一位——叠两值日就看白格这一支</p>'
      + `<div class="pt-side"><div class="pt-blk"><p class="blk-h">交节叠值</p>${strip}`
      + `<p class="note">自${jieName}前三日至交节后四日，一日一格。月建随交节顺行一位，日支同日亦进一位，两差相抵，`
      + '故交节之日与前一日同值。白框一格并出两字：前一字是旧月建所定，正是次日当值之字；后一字是新月建所定，仍与前一日同。</p></div>'
      + `<div class="pt-blk"><p class="blk-h">三路互校</p><ul class="wx-tot">`
      + [['历书字序', byXu(dz, mz)], ['淮南子支表', byGe(dz, mz)], ['内核所值', jc]]
        .map((r) => `<li><span>${esc(r[0])}</span><b>${esc(r[1])}</b></li>`).join('')
      + '</ul><p class="note">十二支逐位相校，历元之日同得一字，故落盘。</p></div>'
      + `<div class="pt-blk"><p class="blk-h">底本原文</p>${['jianchuLi', 'jianchuHuai'].map(citeFig).join('')}</div></div>`,
    read: [['历元', `${e.y}年${e.m}月${e.d}日`],
      ['节气月', `${jieName}（${jt.y}年${jt.m}月${jt.d}日交）起，至${JIE_OF_MONTH[nt.m]}（${nt.y}年${nt.m}月${nt.d}日交）止`],
      ['月建', `在${zhi(mz)}，故${zhi(mz)}日起建，顺行十二辰`],
      ['日支', `${zhi(dz)}，自${zhi(mz)}顺行第${cn(((dz - mz) % 12 + 12) % 12 + 1)}位`],
      ['当值', jc],
      ['前一日', `${zhi((dz + 11) % 12)}日值${byXu((dz + 11) % 12, mzOf(at(jdn - 1)))}`],
      ['叠值', `交节之${zhi(zOf(jieJdn))}日并出两值，旧月建得${byXu(zOf(jieJdn), mzPrev)}、新月建得${byXu(zOf(jieJdn), mz)}，后一字仍与前一日同`],
      ['三路之校', '历书字序、淮南子支表、内核十二值各排十二支一遍，逐位同字']],
    src: [],
  };
}

/* ══════ 五行生旺墓绝盘 ══════ */
/* 一张表，两条独立的路：《增删卜易·生旺墓绝章》出长生、帝旺、墓、绝四位，并自注「只验生旺墓绝，其馀不验」；
 * 《卜筮正宗·长生掌诀》出十二位之名与「依次顺行」之法。余八位只依顺行排入，别无可校之文，故暗其色。
 * 三合又是第三条路：会局歌的三支必即顺行所推之生旺墓，五虚句的四时当令必即生克之理推得之旺。
 * 取数止于结构：只读 pan-data 抽定的四张表与内核历算的月建、日辰，旺衰档、用神、断语诸面一概不去读。 */
const SEASON_OF = ['冬', '春', '春', '春', '夏', '夏', '夏', '秋', '秋', '秋', '冬', '冬'];   /* 月建之支 → 四时 */
const WX_RUN = ['木', '火', '土', '金', '水'];
const SI_WEI = ['长生', '帝旺', '墓', '绝'];
function sheng12Board(e) {
  const Z12 = BRANCHES.slice(0, 12).map((b) => b.z);
  const zhi = (i) => Z12[((i % 12) + 12) % 12];
  if (STAGE12.length !== 12 || WX_RUN.some((w) => (SHENG_WEI[w] || []).length !== 12)) throw new Error('底本十二位之表不全');
  const mz = monthBranchIndex(e.y, e.m, e.d);
  const dz = daySexagenaryIndex(e.y, e.m, e.d) % 12;
  /* 盘面自校：会局歌之三支即顺行所推之长生、帝旺、墓，十二支恰入四局；土水同宫。 */
  const ju = {};
  Object.entries(SAN_HE_GE).forEach(([w, zs]) => {
    ['长生', '帝旺', '墓'].forEach((n, i) => {
      if (zs[i] !== Z12[SHENG_WEI[w].indexOf(n)]) throw new Error(w + ' 局之三支与顺行所推不合');
    });
    zs.forEach((z, i) => {
      if (ju[z]) throw new Error('一支不入两局：' + z);
      ju[z] = [w, ['生', '旺', '墓'][i]];
    });
  });
  if (Object.keys(ju).length !== 12) throw new Error('三合只覆盖 ' + Object.keys(ju).length + ' 支');
  if (Z12[SHENG_WEI.土.indexOf('长生')] !== Z12[SHENG_WEI.水.indexOf('长生')]) throw new Error('底本「土水长生在申」而同宫，所推不合');
  const shi = SEASON_OF[mz];
  const dang = WX_RUN.find((w) => (SISHI[shi] || {})[w] === '旺');
  if (!dang) throw new Error('底本五虚句无' + shi + '时之旺');
  const COLS = [2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 0, 1];   /* 自寅起，顺行一周至丑 */
  /* 历元所临的两列：月建一列通身白洗，日辰一列通身白框。框要上下封口，故按行首、行中、行末分施 */
  const now = (z, cap) => `${z === mz ? ' is-mz' : ''}${z === dz ? ` is-dz${cap}` : ''}`;
  const head = `<p class="sw-lb"></p>`
    + ['春', '夏', '秋', '冬'].map((s) => `<p class="sw-ss${s === shi ? ' is-dang' : ''}">${s}</p>`).join('');
  const rowZ = `<p class="sw-lb">支</p>`
    + COLS.map((z, i) => `<p class="sw-h${now(z, ' is-cap')}" style="--i:${i}">${esc(zhi(z))}</p>`).join('');
  const rowJ = `<p class="sw-lb">三合</p>`
    + COLS.map((z, i) => `<p class="sw-j${now(z, ' is-mid')}" style="--i:${i}"><b>${esc(ju[zhi(z)][0])}</b><i>${esc(ju[zhi(z)][1])}</i></p>`).join('');
  const rowW = (w) => `<p class="sw-lb sw-r${w === dang ? ' is-dang' : ''}">${w}</p>`
    + COLS.map((z, i) => `<p class="sw-c${SI_WEI.includes(SHENG_WEI[w][z]) ? ' is-4' : ''}`
      + `${now(z, w === WX_RUN[WX_RUN.length - 1] ? ' is-foot' : ' is-mid')}" style="--i:${i}">`
      + `${esc(SHENG_WEI[w][z])}</p>`).join('');
  const sishi = `<div class="sw-s4">` + ['春', '夏', '秋', '冬'].map((j) => `<p class="sw-t4${j === shi ? ' is-on' : ''}">`
    + `<b>${j}</b>` + WX_RUN.map((w) => `<i${j === shi && SISHI[j][w] === '旺' ? ' class="is-wang"' : ''}>${w}${esc(SISHI[j][w])}</i>`).join('')
    + '</p>').join('') + '</div>';
  const juList = `<ul class="wx-tot">` + WX_RUN.filter((w) => SAN_HE_GE[w]).map((w) => `<li><span>${w}局</span>`
    + `<b>${esc(SAN_HE_GE[w].join('、'))}</b><em>即生旺墓之三位</em></li>`).join('') + '</ul>';
  return {
    board: `<div class="sw-wrap"><div class="sw" role="img" `
      + `aria-label="五行生旺墓绝表，横列十二支自寅起，木火土金水各一重，月建${esc(zhi(mz))}、日辰${esc(zhi(dz))}两列为历元所临">`
      + head + rowZ + rowJ + WX_RUN.map(rowW).join('') + '</div></div>'
      + '<p class="pt-key"><span class="kb">白洗</span>月建所在之支一列<i></i><span class="kb">白框</span>日辰所在之支一列'
      + '<i></i>两列的支字是历元当场推得的读数，位名仍依底本之色。横列自寅起、顺行至丑，上以四季分之，春寅卯辰、夏巳午未、秋申酉戌、冬亥子丑。'
      + '三合一行出底本会局歌，其三支即本行五行的长生、帝旺、墓；十二位只四位有据，余八位依「依次顺行」排入，故暗其色</p>'
      + `<div class="pt-side"><div class="pt-blk"><p class="blk-h">四时旺相休囚死</p>${sishi}`
      + `<p class="note">当令者旺、我生者相、生我者休、克我者囚、我克者死。四时之旺出《考原》引曹震圭，`
      + `春木、夏火、秋金、冬水；今历元月建${esc(zhi(mz))}，属${shi}时，故${dang}旺。土水同宫，土无专时，底本但言四时。</p></div>`
      + `<div class="pt-blk"><p class="blk-h">三合即生旺墓</p>${juList}`
      + '<p class="note">四局十二支，恰一周而无重叠；土随水宫，故申子辰亦是土之生旺墓。</p></div>'
      + `<div class="pt-blk"><p class="blk-h">十二位之名</p><ul class="sw-st">`
      + STAGE12.map((n) => `<li${SI_WEI.includes(n) ? ' class="is-4"' : ''}>${esc(n)}</li>`).join('')
      + '</ul><p class="note">两书次序一字不差（底本异文「官带」归作「冠带」）。明其色的四位是底本自注所用之数：'
      + '「余得验者，只验生旺墓绝，其馀不验，不必用之。」</p></div>'
      + `<div class="pt-blk"><p class="blk-h">底本原文</p>`
      + `${['sheng12Zhang', 'sheng12Table', 'changshengJue', 'sanheGe', 'sishiChun', 'wuxu'].map(citeFig).join('')}</div></div>`,
    read: [['历元', `${e.y}年${e.m}月${e.d}日`],
      ['月建', `在${zhi(mz)}，${shi}时之支`],
      ['日辰', `${zhi(dz)}`],
      ['月建所临', WX_RUN.map((w) => `${w}${SHENG_WEI[w][mz]}`).join('，')],
      ['日辰所临', WX_RUN.map((w) => `${w}${SHENG_WEI[w][dz]}`).join('，')],
      ['四时', `${shi}时${dang}旺，${WX_RUN.filter((w) => w !== dang).map((w) => w + SISHI[shi][w]).join('，')}`],
      ['三合', '会局歌四局之三支，逐局即顺行所推之长生、帝旺、墓'],
      ['两路之校', '增删卜易所出四位、掌诀顺行所推十二位、内核生旺墓绝之表逐行相校，一字不合即不出盘']],
    src: [],
  };
}

/* 第十九盘：神煞查法表。四表之数由 pan-gen 从三书机器抽取，抽取时与内核既有神煞表逐条互校，
 * 一字不合即不写文件。盘上另做一件事：历元四柱的干支落在哪一格，那一格便提白——只是字面相等，
 * 不相等的格子照旧画出，表还是那张表。 */
const SS_G10 = ['甲', '乙', '丙', '丁', '戊', '己', '庚', '辛', '壬', '癸'];
const SS_Z12 = ['子', '丑', '寅', '卯', '辰', '巳', '午', '未', '申', '酉', '戌', '亥'];
const SS_JU_W = ['木', '火', '金', '水'];
const SS_SEASON_Z = { 春: '寅卯辰', 夏: '巳午未', 秋: '申酉戌', 冬: '亥子丑' };
const SS_XIANG = Object.fromEntries(Object.entries(SS_QIN).map(([k, v]) => [v, k]));  /* 禽→支，改作支→禽；卯下底本阙 */

/* 一格之白：支值落四柱之支、干值落四柱之干。 */
const ssHit = (v, G, Z) => (SS_Z12.includes(v) ? Z.has(v) : G.has(v));

function ssTable(lb, cols, rows, say) {
  const head = `<p class="ss-lb">${esc(lb)}</p>` + cols.map((c, i) =>
    `<p class="ss-h${c.on ? ' is-on' : ''}" style="--i:${i}"><b>${esc(c.t)}</b>${c.s ? `<i>${esc(c.s)}</i>` : ''}</p>`).join('');
  const body = rows.map((r) => `<p class="ss-lb ss-r${r.on ? ' is-on' : ''}"><b>${esc(r.k)}</b>${r.i ? `<i>${esc(r.i)}</i>` : ''}</p>`
    + r.cs.map((v, i) => {
      const o = typeof v === 'string' ? { t: v } : v;
      return `<p class="ss-c${o.on ? ' is-hit' : ''}${o.dim ? ' is-dim' : ''}${o.que ? ' is-que' : ''}${o.many ? ' is-many' : ''}${o.same ? ' is-same' : ''}`
        + `${o.yang ? ' is-yang' : ''}${o.wg ? ' is-wg' : ''}" style="--i:${i}">`
        + `<b>${esc(o.t)}</b>${o.s ? `<i>${esc(o.s)}</i>` : ''}</p>`;
    }).join('')).join('');
  return `<div class="ss-wrap"><div class="ss" style="--n:${cols.length}" role="img" aria-label="${esc(say)}">${head}${body}</div></div>`;
}

function shenshaBoard(e) {
  const c = fourPillarsChart(ke(e));
  const P = ['年', '月', '日', '时'].map((k) => c.pillars[k]);
  const G = new Set(P.map((p) => p.干)), Z = new Set(P.map((p) => p.支));
  const mz = P[1].支, nz = P[0].支, dg = P[2].干;
  /* 盘面自校：四表之数须齐，缺一目即不出盘。 */
  if (SS_G10.some((g) => !(SS_GUI_REN[g] && SS_TAIJI[g] && SS_WENCHANG[g] && SS_LU[g] && SS_YANGREN[g] && SS_JINYU[g] && SS_HONGYAN[g]))) throw new Error('以干查之表不全');
  if (SS_JU_W.some((w) => !(SS_JU[w] && SAN_HE_GE[w] && SAN_HE_GE[w].length === 3))) throw new Error('三合局查法之表不全');
  if (SS_Z12.some((z) => !(SS_YUE[z] && SS_YUE[z].de && SS_NIAN[z]))) throw new Error('以支查之表不全');
  const gCols = SS_G10.map((g) => ({ t: g, on: G.has(g) }));
  const zCols = SS_Z12.map((z) => ({ t: z, s: SS_XIANG[z] || '阙', on: z === mz }));
  const nCols = SS_Z12.map((z) => ({ t: z, s: SS_XIANG[z] || '阙', on: z === nz }));
  const jCols = SS_JU_W.map((w) => ({ t: w + '局', s: SAN_HE_GE[w].join(''), on: SAN_HE_GE[w].some((z) => Z.has(z)) }));
  const shi = SEASON_OF[SS_Z12.indexOf(mz)];
  const tCols = ['春', '夏', '秋', '冬'].map((j) => ({ t: j, s: SS_SEASON_Z[j], on: j === shi }));
  const gzCell = (v) => ({ t: v, on: Z.has(v) });
  const t1 = ssTable('干', gCols, [
    { k: '天乙昼', i: '加丑逆行', cs: SS_G10.map((g) => gzCell(SS_GUI_REN[g][0])) },
    { k: '天乙夜', i: '加未顺行', cs: SS_G10.map((g) => gzCell(SS_GUI_REN[g][1])) },
    { k: '太极', i: '始终归库', cs: SS_G10.map((g) => ({ t: SS_TAIJI[g].join(''), many: true, on: SS_TAIJI[g].some((z) => Z.has(z)) })) },
    { k: '文昌', i: '歌以禽象', cs: SS_G10.map((g) => gzCell(SS_WENCHANG[g])) },
    { k: '禄', i: '十干就支', cs: SS_G10.map((g) => gzCell(SS_LU[g])) },
    { k: '羊刃', i: '禄前一辰', cs: SS_G10.map((g) => gzCell(SS_YANGREN[g])) },
    { k: '金舆', i: '禄前二辰', cs: SS_G10.map((g) => gzCell(SS_JINYU[g])) },
    { k: '红艳', cs: SS_G10.map((g) => gzCell(SS_HONGYAN[g])) },
  ], '天干查法八事之表，十干各一列');
  const t2 = ssTable('局', jCols, [
      { k: '驿马', i: '五行将病', cs: SS_JU_W.map((w) => gzCell(SS_JU[w].马)) },
      { k: '咸池', i: '沐浴之宫', cs: SS_JU_W.map((w) => gzCell(SS_JU[w].池)) },
      { k: '华盖', i: '张乎库土', cs: SS_JU_W.map((w) => gzCell(SS_JU[w].盖)) },
      { k: '将星', i: '处乎中军', cs: SS_JU_W.map((w) => gzCell(SS_JU[w].将)) },
      { k: '劫煞', i: '局之絶位', cs: SS_JU_W.map((w) => gzCell(SS_JU[w].劫)) },
      { k: '灾煞', i: '冲其将星', cs: SS_JU_W.map((w) => gzCell(SS_JU[w].灾)) },
      { k: '亡神', i: '临官泄气', cs: SS_JU_W.map((w) => gzCell(SS_JU[w].亡)) },
    ], '三合局查法七事之表，四局各一列');
  const t3 = ssTable('月支', zCols, [
    { k: '天德', i: '干卦支三式', cs: SS_Z12.map((z) => {
      const d = SS_YUE[z].de;
      return { t: d.can, s: d.can === d.txt ? '' : d.txt, on: ssHit(d.can, G, Z) };
    }) },
    { k: '月德', i: '厯例', cs: SS_Z12.map((z) => ({ t: SS_YUE[z].yd, on: G.has(SS_YUE[z].yd) })) },
    { k: '天医', i: '三合后辰', cs: SS_Z12.map((z) => gzCell(SS_YUE[z].yi)) },
    { k: '天喜', i: '月建三合', cs: SS_Z12.map((z) => ({ t: SS_YUE[z].xi, on: Z.has(SS_YUE[z].xi), same: SS_YUE[z].xi === SS_YUE[z].yi })) },
  ], '月支查法四事之表，十二支各一列，支上系禽象，天喜一行与天医一行全同');
  const t4 = ssTable('年支', nCols, [
    { k: '孤辰', i: '进前一辰', cs: SS_Z12.map((z) => gzCell(SS_NIAN[z].gu)) },
    { k: '寡宿', i: '退后一辰', cs: SS_Z12.map((z) => gzCell(SS_NIAN[z].gua)) },
    { k: '元辰', i: '冲前一位', cs: SS_Z12.map((z) => gzCell(SS_NIAN[z].yq)) },
    { k: '元辰', i: '冲后一位', cs: SS_Z12.map((z) => gzCell(SS_NIAN[z].yh)) },
  ], '年支查法四事之表，十二支各一列');
  const t5 = ssTable('四时', tCols, [
    { k: '天喜', i: '通书', cs: ['春', '夏', '秋', '冬'].map((j) => gzCell(SS_TIANXI.通书[j])) },
    { k: '天喜', i: '厯例', cs: ['春', '夏', '秋', '冬'].map((j) => gzCell(SS_TIANXI.历例[j])) },
  ], '四时天喜两派之表');
  const juNow = SS_JU_W.filter((w) => SAN_HE_GE[w].some((z) => Z.has(z)));
  const gNow = SS_G10.filter((g) => G.has(g));
  const read = (w) => SS_JU[w];
  const figs = ['ssQin', 'ssGuiQi', 'ssGuiGe', 'ssGuiJiao', 'ssGuiZhu', 'ssTaiji', 'ssWenchang', 'ssLu',
    'ssRenZheng', 'ssRenLi', 'ssJinyu', 'ssHongyan', 'ssYima', 'ssYimaShu', 'ssYimaLi', 'ssXichi', 'ssTaohua',
    'ssJiangGai', 'ssJie', 'ssZai', 'ssWang', 'ssTiande', 'ssTiandeLi', 'ssTiandeYin', 'ssYuede', 'ssTianyiYue',
    'ssTianyiLi', 'ssTianxiTong', 'ssTianxiLi', 'ssTianxiCao', 'ssTianxiZong', 'ssGuchen', 'ssYuan', 'ssFuxing'];
  return {
    board: `<div class="ss-bd">
      <div class="ss-sec"><p class="ss-tt">表一 以干查八事</p>${t1}</div>
      <div class="ss-sec"><p class="ss-tt">表二 以三合局查七事</p>${t2}</div>
      <div class="ss-sec"><p class="ss-tt">表三 以月支查三事</p>${t3}</div>
      <div class="ss-sec"><p class="ss-tt">表四 以年支查四事</p>${t4}
        <p class="ss-sub">元辰一行两列：底本以阳男阴女取冲前一位、阴男阳女取冲后一位，本盘两式并列，不代历元择其一。</p></div>
      <div class="ss-sec"><p class="ss-tt">表五 四时天喜两派</p>${t5}
        <p class="ss-sub">通书与厯例唯春不同：一取火墓之戌、一取火王之午。协纪别出折中之说，本盘不取。</p></div>
      <p class="pt-key"><span class="kb">白洗</span>历元四柱有此干（局、支）之一列<i></i><span class="kb">提白</span>查得之支（干）恰与四柱同字`
      + `<i></i>提白与白洗皆当场比对而得，非底本所有。表上不着色的格子仍是全表之文，古今查法不因历元而废一字。`
      + `天德一格上下两行：上为所取之干支，下为底本原出之卦。表三之天喜一行即宗镜之派，与天医一行全同，故暗其色以示相因。`
      + `禽象一行出底本：卯下元阙一字，与天乙之歌「壬是□」同一处，两阙相校而夜贵壬得卯</p>
      <div class="pt-side">
        <div class="pt-blk"><p class="blk-h">校记：三书与内核不合之处</p><ul class="ss-jj">
          <li><b>天乙</b>考原起例以甲加丑逆行者为昼贵、以甲加未顺行者为暮夜之贵。其图后之歌「庚戊见牛甲在羊」以下十支，与起例之暮夜一列全同，而歌末自署为阳，昼夜之名正与起例相反。三命通会之自注别以禄位起昼夜，且斥「甲戊庚牛羊」之通行为泥而不通。本盘昼夜各行一重，从起例不从歌，两列不相易。</li>
          <li><b>羊刃</b>底本十干各有一位，阴干亦不阙（乙辰、丁未、己未、辛戌、癸丑），其位常居禄前一辰；内核惟于五阳干言之。本盘依底本十干全出，内核所无之五干照画不阙，不合处即如此记。</li>
          <li><b>天德</b>堪舆经之文干、卦、支三式杂出：四孟月出阴干、四季月出阳干、四仲月出四维之卦。卦之所取即其所括两支中的长生之支，坤括未申而长生在申、艮括丑寅而在寅、巽括辰巳而在巳、乾括戌亥而在亥，故四仲之德皆居四孟。三命通会印绶篇于此三式皆有明文，午月更两见，一作亥、一作乾，适证支式与卦式之通。表上行为所取，下行为底本原式。</li>
          <li><b>天医与天喜</b>厯例言天医正月起戌顺行十二辰，曹震圭言三合后辰，两说周回一环而无所差。协纪又引选择宗镜别出一派天喜，亦正月起戌顺轮十二月，其理为日支与月建三合，与天医十二辰一字不差，故表三并列两行为验。天喜之四时一派则有通书、厯例两说，唯春不同，具于表五。</li>
          <li><b>元辰</b>内核无此表，故无由相校，只出底本之冲前冲后二式。</li>
        </ul></div>
        <div class="pt-blk"><p class="blk-h">查法之阙</p><ul class="ss-que">
          ${SS_QUE.map((n) => `<li>${esc(n)}</li>`).join('')}
        </ul><p class="note">底本但举一二例而云「余例推」「余皆准此」者，全表无由而得，本盘不补数。`
        + `福星贵人底本有甲乙两干之文，与内核所配相符，然八干不可推，故阙之。红鸾之名三书凡三见，`
        + `一在大运流年三合财乡之文、一在「红鸾天印」之格，皆无年支查法之表，故亦阙之。`
        + `底本于天狗之象自辨其硬配之非，其文全条不入盘。阙之有证：生成器逐书查此三名之起例文，一见即止而不写表。</p></div>
        <div class="pt-blk"><p class="blk-h">两路之校</p><p class="note">五表凡二十五目，每目皆由底本字面取出，`
        + `再依三合之局、十二位之长生帝旺墓、二十四位之括支当场推出；内核既有神煞表者二十目，`
        + `逐条相校后方写此表，一有不合生成器即止而不写。余五目（天医、宗镜天喜、元辰二式、厯例天喜）内核无表，`
        + `只由底本之文与推导两路取实；羊刃一目内核惟五阳干，阴干五位无从相校，具于校记。`
        + `故盘的读法一节只说查得某支，更不别出一语。</p></div>
      </div>
      <div class="pt-blk ss-figs"><p class="blk-h">底本原文</p>${figs.map(citeFig).join('')}</div>
    </div>`,
    read: [['历元', `${c.solar}`],
      ['四柱', ['年', '月', '日', '时'].map((k, i) => `${k} ${P[i].干}${P[i].支}`).join('，')],
      ['四柱之干', `所值之列：${gNow.join('、')}`],
      ['四柱之支', [...Z].join('、')],
      ['日干所查', `天乙昼${SS_GUI_REN[dg][0]}、夜${SS_GUI_REN[dg][1]}，太极${SS_TAIJI[dg].join('')}，`
        + `文昌${SS_WENCHANG[dg]}，禄${SS_LU[dg]}，羊刃${SS_YANGREN[dg]}，金舆${SS_JINYU[dg]}，红艳${SS_HONGYAN[dg]}`],
      ['三合之局', juNow.length ? juNow.map((w) => `${w}局（${SAN_HE_GE[w].join('')}）：马${read(w).马}、池${read(w).池}、`
        + `盖${read(w).盖}、将${read(w).将}、劫${read(w).劫}、灾${read(w).灾}、亡${read(w).亡}`).join('；') : '四柱之支未成三合之局，表二无白洗之列'],
      ['月支所查', `${mz}：天德${SS_YUE[mz].de.txt}${SS_YUE[mz].de.can === SS_YUE[mz].de.txt ? '' : '（取' + SS_YUE[mz].de.can + '）'}、`
        + `月德${SS_YUE[mz].yd}、天医${SS_YUE[mz].yi}、宗镜天喜${SS_YUE[mz].xi}`],
      ['年支所查', `${nz}：孤辰${SS_NIAN[nz].gu}、寡宿${SS_NIAN[nz].gua}、元辰冲前${SS_NIAN[nz].yq}、冲后${SS_NIAN[nz].yh}`],
      ['四时天喜', `${shi}：通书作${SS_TIANXI.通书[shi]}、厯例作${SS_TIANXI.历例[shi]}`],
      ['合于内核', '二十目逐条与内核神煞之表相校方写此表；天医、宗镜天喜、元辰二式、厯例天喜五目内核无表，只出底本之文与三合十二位之推']],
    src: [c.换日口径],
  };
}

/* ══════ 第二十盘：六十甲子日柱八格 ══════ */
const JZ_MING = [['she', '天赦', '赦'], ['fei', '四废', '废'], ['bai', '十恶大败', '败'], ['cuo', '阴阳差错', '错'],
  ['gang', '魁罡', '罡'], ['de', '日德', '德'], ['gui', '日贵', '贵'], ['luan', '孤鸾', '鸾']];

function jzBoard(e) {
  const c = fourPillarsChart(ke(e));
  const P = ['年', '月', '日', '时'].map((k) => c.pillars[k]);
  /* 盘面自校：表数不周即不出盘。 */
  if (JZ60.length !== 60 || new Set(JZ60).size !== 60) throw new Error('六十甲子之表不全');
  if (JZ_XUN.length !== 6) throw new Error('六旬之表不全');
  JZ_MING.forEach(([k, n]) => { if (!JZ_GE[k] || !JZ_GE[k].length) throw new Error(n + '之表不全'); });
  Object.values(JZ_GE).flat().forEach((x) => { if (JZ60.indexOf(x) < 0) throw new Error('格中所值不成六十甲子：' + x); });
  const geOf = (x) => JZ_MING.filter(([k]) => JZ_GE[k].includes(x)).map(([, n, t]) => ({ n, t }));
  const day = P[2].干 + P[2].支;
  const at = JZ60.indexOf(day);
  if (at < 0) throw new Error('历元日柱不成六十甲子');
  const row = Math.floor(at / 10), col = at % 10;
  const gan10 = JZ60.slice(0, 10).map((x) => x[0]);
  const kong = JZ_XUN[row].kong, lu = SS_LU[day[0]];
  const you = [...new Set(Object.values(JZ_GE).flat())].length, wu = 60 - you;
  const cols = gan10.map((g) => ({ t: g, s: '禄' + SS_LU[g], on: g === day[0] }));
  const rows = JZ_XUN.map((x, i) => ({
    k: x.head + '旬', i: '空' + x.kong.join(''),
    cs: gan10.map((g, j) => {
      const d = JZ60[i * 10 + j];
      return { t: d, s: geOf(d).map((v) => v.t).join(''), on: d === day };
    }),
  }));
  const li = [
    ['天赦', JZ_GE.she, `甲戊配四时当王之阳支，八候之中去其干克支者（所去${JZ_SHE.ke.join('')}），四时各留一日。曹氏别为一派，见校记。`],
    ['四废', JZ_GE.fei, '四时囚死之行，取其同五行同阴阳之支，底本谓之支干连见。盘上所值从三命添日之式，与内核同。'],
    ['十恶大败', JZ_GE.bai, '日干之禄落在本旬空亡。列首出禄、行首出空亡，两支相遇之格即是，故十日皆可在盘上读。'],
    ['阴阳差错', JZ_GE.cuo, `六干自子至巳各居一位，后六日即前六日之对冲：${JZ_CUO.dui.map((d) => d.gan + d.a + '对' + d.gan + d.b).join('、')}。`],
    ['魁罡', JZ_GE.gang, '阳干居辰戌二库，底本谓辰为水库属天罡、戌为火库属地魁。'],
    ['日德', JZ_GE.de, '五阳干各居一位，支惟寅辰戌：寅为三阳之首，辰戌为魁罡之地。'],
    ['日贵', JZ_GE.gui, `干自坐其所值之天乙。阳干居阳支而天乙在阴支，故惟二阴干得四日，昼夜各一：${Object.entries(JZ_GUI.zhou).map(([g, v]) => g + v.join('、')).join('；')}。`],
    ['孤鸾', JZ_GE.luan, `底本列八日：五日为古歌以五行禽象所藏（${JZ_LUAN.song.join('')}），三日别出（${JZ_LUAN.bie.join('')}）。`],
  ];
  if (li.reduce((n, r) => n + r[1].length, 0) !== JZ_MING.reduce((n, [k]) => n + JZ_GE[k].length, 0)) throw new Error('八目之日与表不合');
  const figs = ['jzXun', 'jzShe', 'jzSheLi', 'jzSheLiPei', 'jzSheLiJu', 'jzSheCao', 'jzFei', 'jzFeiLi', 'jzFeiTong', 'jzFeiCao',
    'jzBai', 'jzBaiYuan', 'jzBaiRen', 'jzBaiTong', 'jzCuo', 'jzGang', 'jzGangMing', 'jzGangJiao', 'jzDe', 'jzDePing',
    'jzGui', 'jzGuiShi', 'jzLuan', 'jzLuanMing'];
  return {
    board: `<div class="ss-bd">
      <div class="ss-sec"><p class="ss-tt">六十甲子盘：六旬为行，十干为列，一格一日</p>${ssTable('旬 干', cols, rows,
        '六十甲子盘，六旬为行、十干为列，一格一日；列首小字为该干之禄，行首小字为本旬空亡，格下小字为所值之格')}</div>
      <p class="pt-key"><span class="kb is-on">白洗</span>历元日干所在之列<i></i><span class="kb">提白</span>历元日柱当格`
      + `<i></i>列首之禄、行首之空亡皆当场依表配列，格下之字则底本明列之日；洗、字、墨三事不同源，故只提白历元落点，格字与禄空皆墨。`
      + `盘上有格${you}日、无格${wu}日，一日两格者${JZ_HE.length}处，两字并注。八格不因历元而废一字。</p>
      <div class="pt-side">
        <div class="pt-blk"><p class="blk-h">八目</p><ul class="jz-list">`
        + li.map(([n, ds, s]) => `<li><b>${esc(n)}</b><i>${ds.length}日</i>`
          + `<p class="jz-ds">${ds.map((x) => esc(x)).join('　')}</p><p class="note">${esc(s)}</p></li>`).join('')
        + `</ul></div>
        <div class="pt-blk"><p class="blk-h">校记：底本自异、底本与内核相异之处</p><ul class="ss-jj">
          <li><b>四废</b>三命通会添日作${JZ_FEI.yi.b01}，御定星历考原厯例与支干连见之推皆作${JZ_FEI.yi.b11}。`
            + '正句四日两书全同，所差惟冬一位。本盘八日从三命与内核之式，异文记于此，不改一字。</li>'
          + `<li><b>十恶大败</b>三命散文举十日而其一作${JZ_BAI.yi}；元白经、六壬大全、协纪辨方书引通书皆作己丑，`
            + '禄入旬空之推亦得己丑。本盘从四书与推导之同者，乙丑为三命一处之异文。</li>'
          + `<li><b>天赦</b>曹震圭别为一派：${Object.entries(JZ_SHE.bie).map(([j, x]) => j + '起' + x).join('、')}，`
            + '皆四时长生前一辰顺数至当王之阳辰；与正派四日不重出。本盘注正派，别派具于此。</li>'
          + '<li><b>孤鸾</b>古歌以五行禽象藏五日之名，其词有断语，故本盘只取所藏之日、不录其文；所藏五日与底本另列者全同。</li>'
          + '<li><b>日贵</b>诗诀以禽象藏支，兔下一位底本禽象表元阙，取内核生肖表补之，与第十九盘卯下之阙同一处。'
            + `渊海子平、三命通会两书诗句不同卷而同字（彼作兔、此作兎），所藏之支校两天乙之表全合。</li>`
          + '<li><b>魁罡</b>庚辰一日兼日德，底本自明「既曰日德又曰魁罡」；盘上两字并注，不复择一。</li>'
          + '<li><b>两路之校</b>八格之日皆底本明列，抽取止于列日与定名之句，判语之句不入抽取、不入引文；'
            + '每格另由旬空、禄位、五行生克、禽象、天乙当场推出，再与内核神煞之表逐日相校，一有不合生成器即不写文件。</li>'
        + `</ul></div>
        <div class="pt-blk"><p class="blk-h">读盘一节</p><p class="note">此盘不按历元择日，只把六十日排回它自己的骨架上：`
          + '行是旬，旬首甲某，一旬十日，余下二支即其空亡；列是干，十干各有一位之禄。'
          + '于是十恶大败十日不必另记，只找列首之禄与行首之空亡同支的那一格；阴阳差错十二日亦不必另记，六干自子至巳各居一位，其对冲六位自然成行。'
          + '本盘只画结构，更不别出一语。</p></div>'
        + `</div>
      </div>
      <div class="pt-blk ss-figs"><p class="blk-h">底本原文</p>${figs.map(citeFig).join('')}</div>
    </div>`,
    read: [['历元', `${c.solar}`],
      ['日柱', `${day}，居${JZ_XUN[row].head}旬第${col + 1}位`],
      ['本旬空亡', `${kong.join('、')}（旬首之后二支）`],
      ['日干之禄', `${lu}（${day[0]}禄在${lu}）`],
      ['禄与空亡', kong.includes(lu) ? `${lu}正在本旬空亡之中，当格注「败」` : `${lu}不在本旬空亡之中，当格无「败」字`],
      ['日柱所值', geOf(day).length ? geOf(day).map((v) => `「${v.n}」`).join('、') : `八格皆无所值（盘上无格之日${wu}日）`],
      ['四柱余柱', `年${P[0].干}${P[0].支}、月${P[1].干}${P[1].支}、时${P[3].干}${P[3].支}。底本八格皆论日柱，余三柱只具其在盘之位。`],
      ['一日两格', JZ_HE.length ? `${JZ_HE.length}处：${JZ_HE.map((x) => x.day).join('、')}` : '无'],
      ['合于内核', `八格共${you}日，皆与内核神煞之表逐日相校方写此盘`]],
    src: [c.换日口径],
  };
}

/* ══════ 第二十一盘：奇门十干克应八十一格 ══════ */
/* 底本《奇门宝鉴·混合百神》八十一条，条首之名今入盘；名下一句断语在生成器里即不取，
 * 内核克应之表另出一派，此处只取其名目与别名相校，等第与象意二字不去读。 */
const GY_QI9 = ['乙', '丙', '丁', '戊', '己', '庚', '辛', '壬', '癸'];

function gyBoard(e) {
  const q = mysticGatesHourChart(ke(e));
  const cells = cellsOf(q).filter((c) => c.宫 !== 5);
  /* 盘面自校：表不周、名不四字、寄戊之格不周、两派校数不周，皆不出盘。 */
  if (GY81.length !== 81 || new Set(GY81.map((x) => x.t + x.d)).size !== 81) throw new Error('克应八十一格之表不周');
  const g = Object.fromEntries(GY81.map((x) => [x.t + x.d, x]));
  if (GY81.some((x) => x.n.length !== 4 || x.t === '甲' || x.d === '甲' || !GY_QI9.includes(x.t) || !GY_QI9.includes(x.d))) throw new Error('克应格名不皆四字，或甲未寄于戊');
  const wu = GY_QI9.map((d) => '戊' + d).concat(GY_QI9.filter((t) => t !== '戊').map((t) => t + '戊'));
  if (GY81.filter((x) => x.jia).length !== 17) throw new Error('寄戊之甲格不十有七');
  if (GY81.filter((x) => x.jia).map((x) => x.t + x.d).sort().join('') !== wu.slice().sort().join('')) throw new Error('寄戊之格不在戊之行列');
  if (!GY_QI9.every((d) => g['戊' + d].n.slice(0, 2) === '青龙')) throw new Error('甲（寄戊）之一行不皆冠青龙');
  if (GY_TONG.length + GY_MING.length + GY_DIFF.length !== 81) throw new Error('两派名目之校数不周');
  const relOf = (r) => GY81.filter((x) => x.rel === r);
  if (relOf('同').length !== GY_TONG.length || relOf('名').length !== GY_MING.length || relOf('异').length !== GY_DIFF.length) throw new Error('两派名目之校与表不合');
  if (GY_MING.length !== 2 || !GY_MING.includes('戊丙') || !GY_MING.includes('丙己')) throw new Error('合于内核别名之格不复预期');
  if (GY_JIAO.length !== 3 || GY_MAO.length !== 1 || GY_MAO[0] !== '癸癸') throw new Error('底本「加作交」与冒号发端之条不复预期');
  if (Object.keys(GY_LABEL).length !== 9 || GY_LABEL['戊'] !== '甲子') throw new Error('三奇六仪之名不周');
  if (GY_BU.length !== 9 || GY_BU.some((x, i) => x.g !== i + 1)) throw new Error('阳遁一局布宫之次不复预期');
  cells.forEach((c) => { if (!g[c.天盘干 + c.地盘干]) throw new Error('历元盘上一格无名目：' + c.天盘干 + '加' + c.地盘干); });
  const now = {};
  cells.forEach((c) => { now[c.天盘干 + c.地盘干] = c; });
  const cols = GY_QI9.map((d) => ({ t: d, s: GY_LABEL[d] }));
  const rows = GY_QI9.map((t) => ({
    k: t, i: GY_LABEL[t],
    cs: GY_QI9.map((d) => {
      const x = g[t + d];
      return { t: x.n, s: x.rel === '异' ? x.kn : '', on: !!now[t + d] };
    }),
  }));
  const li = cells.slice().sort((a, b) => a.宫 - b.宫).map((c) => {
    const x = g[c.天盘干 + c.地盘干];
    const say = x.rel === '同' ? '内核名目全同'
      : x.rel === '名' ? `内核别名作${x.kn}` : `内核作${x.kn}，两派异名`;
    return { 宫: c.宫, 方位: c.方位, pair: c.天盘干 + '加' + c.地盘干, jia: x.jia, n: x.n, rel: x.rel, say };
  });
  const nowRel = ['同', '名', '异'].map((r) => `${r === '同' ? '全同' : r === '名' ? '合于别名' : '异名'}${li.filter((x) => x.rel === r).length}格`);
  const buLine = GY_BU.map((x) => `${cn(x.g)}宫起${x.jia ? '甲' + x.jia + x.gan : x.gan + '奇'}`).join('、');
  const mingLine = ['乙', '丙', '丁'].map((t) => `${t}为${GY_LABEL[t]}`).join('、')
    + '；' + GY_QI9.filter((t) => !['乙', '丙', '丁'].includes(t)).map((t) => `${GY_LABEL[t]}遁${t}`).join('、');
  const figs = ['gyHead', 'gyJi', 'gyYi', 'gySanqi', 'gyBu', 'gyLong', 'gyF1', 'gyF2', 'gyF3', 'gyF4', 'gyF5',
    'gyF6', 'gyF7', 'gyF8', 'gyR1', 'gyR2', 'gyR3', 'gyR4'];
  return {
    board: `<div class="ss-bd">
      <div class="ss-sec"><p class="ss-tt">混合百神：行为天盘之干，列为地盘之干，一格一名</p>
        <div class="gy-sec">${ssTable('天 地', cols, rows,
          '奇门十干克应八十一格：行为天盘之干、列为地盘之干，格内上行为底本名目、下行为内核名目，两派同名者不重出')}</div>
        <p class="ss-sub">一格读作「某加某」：行之干加于列之干。格内上行为底本名目，下行为内核名目，两派同名者不重出下行。
        列首与行首的小字是三奇六仪之名：乙日奇、丙月奇、丁星奇，六仪各遁其旬首之甲，故戊下注甲子。
        甲不显于盘，底本凡「六甲加某」「某加甲」一十七格皆依其自注寄戊，所以戊之一行、戊之一列即甲之所值，其格名仍从底本之旧。</p></div>
      <p class="pt-key"><span class="kb">提白</span>历元时家盘八宫所值之格<i></i>所值者八格，皆盘中当场排定的天地二干相合之处；
      八十一格之名不因历元而废一字，余七十三格仍是底本全文。格内下行别出者，是与底本异名的内核名目，两派皆存其字，不强为之统一。</p>
      <div class="pt-side">
        <div class="pt-blk"><p class="blk-h">历元八宫所值</p><ul class="jz-list">`
        + li.map((x) => `<li><b>${cn(x.宫)}宫 ${esc(x.方位)}</b><i>${esc(x.pair)}${x.jia ? '（底本作甲）' : ''}</i>`
          + `<p class="jz-ds">${esc(x.n)}</p><p class="note">${esc(x.say)}</p></li>`).join('')
        + `</ul><p class="note">中五宫不排天地相加之格，故所值止于八宫。此八格之名即盘上提白之字。</p></div>
        <div class="pt-blk"><p class="blk-h">名目与布宫</p><p class="jz-ds">${esc(mingLine)}</p>
          <p class="note">阳遁一局布宫之次第：${esc(buLine)}。六仪之序与三奇之位，同书两处之文互校而合，具于「起甲子戊」一条。</p></div>
        <div class="pt-blk"><p class="blk-h">校记：底本自异、底本与内核相异之处</p><ul class="ss-jj">
          <li><b>讹字</b>底本「六辛加卒」，卒乃辛之写讹：其条在六辛加庚与六辛加壬之间，以行次定其当为辛。归辛之后八十一条不重不缺，「辛辛」一格亦他无所出，故从之，引文照录不改其字。</li>
          <li><b>甲寄戊</b>底本八十一条中甲条十有七（九行加八列），全表无戊条。本书自注「留甲十干寄戊同安」，故甲之所加与所临皆归戊位；归后恰成九奇仪之九行九列，一格不犯、一格不缺。甲为青龙，故戊之一行九格皆冠青龙，盘上可验。</li>
          <li><b>加作交</b>三条作「交」不作「加」：六丁交辛、六丁交壬、六丁交癸。二字同义，盘上一律以「加」读之，引文照录其旧。</li>
          <li><b>发端之点</b>八十一条皆以分号发端，唯「六癸加癸」一条作冒号。抽取因此兼认两式，名目与格数不稍变。</li>
          <li><b>朱雀一格</b>丁癸之格，底本条首作「朱雀沉江」，本书七言歌与内核皆作「朱雀投江」。盘上从条首之字，异文记于此，两书之歌亦并引。</li>
          <li><b>两派名目</b>底本名目与内核全同者${GY_TONG.length}格，合于内核别名者${GY_MING.length}格（青龙返首、火孛入刑），异名者${GY_DIFF.length}格。内核名目所出之传与底本非一派，故一格两行、两派皆存其字。七言歌所举五格（返首、跌穴、逃走、猖狂、夭矫）或两派全同或合于别名，是名目之校有歌可验之处。</li>
          <li><b>取数之止</b>八十一条名下一句断语，在生成器里即不入抽取、不入引文；内核此格之等第与象意二字亦不去读。此盘只列名目、寄戊之格与历元落点，更不别出一语。</li>
        </ul></div>
        <div class="pt-blk"><p class="blk-h">读盘一节</p><p class="note">此盘是一部名目的对照表，不是一副历元之盘：九干相加本有八十一格，而底本只有九奇仪之名、无甲之位——甲十干皆寄于戊，故八十一条归拢来恰成九行九列。读法只两问：这一格在底本叫什么，在自研内核又叫什么。历元时家盘上排定的天地二干，把这八十一格里指出八格来，所指之处提白，是此盘与历元唯一的交涉；八格的两派同异亦具于历元八宫所值一条，不合者仍各存其字。</p></div>
      </div>
      <div class="pt-blk ss-figs"><p class="blk-h">底本原文</p>${figs.map(citeFig).join('')}</div>
    </div>`,
    read: [['历元', `${q.四柱.年} ${q.四柱.月} ${q.四柱.日} ${q.四柱.时}`],
      ['时家盘', `${q.节气}，${q.遁}${q.局}，旬首${q.旬首.join('')}`],
      ['八宫所值', li.map((x) => `${cn(x.宫)}宫${x.pair}作「${x.n}」`).join('、')],
      ['所值同异', `${nowRel.join('、')}（八格之中）`],
      ['底本全表', `八十一条；甲条十有七皆依「留甲十干寄戊同安」归戊，归后一格不重不缺`],
      ['两派名目', `全同${GY_TONG.length}格、合于内核别名${GY_MING.length}格、异名${GY_DIFF.length}格；格内两行者即两派并书`],
      ['名与布宫', `${mingLine}。阳遁一局：${buLine}`],
      ['文字之异', `讹字一处（卒作辛）、「加」作「交」三条、冒号发端一条、朱雀一格沉江与投江两书自异`],
      ['取数之止', '底本只取条首之名，断语不入抽取、不入引文；内核只取格名与别名，等第与象意不去读']],
    src: [q.口径],
  };
}

/* ══════ 第二十二盘：紫微十干四化与禄存三星 ══════ */
const SH_KW = ['化禄', '化权', '化科', '化忌'];
function sihuaBoard(e) {
  const z = purpleStarChart(ke(e));
  const t = transformationsOf(ke(e));
  /* 年干以安星当场依历元所定者为准（内核四化输出之依据一行照录其干），反查全表之说不用。 */
  const gm = /^年干([甲乙丙丁戊己庚辛壬癸])/.exec((z['四化'] || {})['依据'] || '');
  const g = gm ? gm[1] : t['年干'];
  const row = SH10.find((r) => r.gan === g);
  if (!row) throw new Error('历元生年干不在十干表中');
  if (t['年干'] === g && t['全表'] && HUA.some((k, j) => t['全表'][k] !== row.stars[j])) throw new Error('内核全表与底本诀中所解不合');
  /* 自校一：内核当场之四化，须与底本十句所解逐字相同。 */
  HUA.forEach((k, j) => {
    if (t['四化'][k] !== row.stars[j]) throw new Error(`内核「${g}」干化${k}作「${t['四化'][k]}」，底本诀中所解作「${row.stars[j]}」`);
  });
  /* 自校二：寻星落宫两路（盘面自寻与内核所出），必合一宫。 */
  const at = (s) => z.cells.find((c) => (c['主星'] || []).includes(s) || (c['辅星'] || []).includes(s)) || null;
  const lands = HUA.map((k, j) => {
    const star = row.stars[j], cell = at(star), kn = t['落宫'][k];
    const mine = cell ? cell['宫'] : null, his = kn ? kn['palaceName'] : null;
    if (mine !== his) throw new Error(`${star}化${k} 落宫两路不合`);
    return { k, star, cell };
  });
  /* 自校三：禄存、擎羊、陀罗所居，须合于底本诀、前后一辰之推与历元盘上安星。 */
  const san = [['禄存', row.lu, '诀中所居'], ['擎羊', row.yang, '禄前一辰'], ['陀罗', row.tuo, '禄后一辰']]
    .map(([s, zs, why]) => {
      const cell = at(s);
      if (!cell) throw new Error('历元盘上不载' + s);
      if (cell['支'] !== zs) throw new Error(`${s}居${cell['支']}，与底本诀所取${zs}不合`);
      return { s, zs, why, cell };
    });
  const iLu = SS_Z12.indexOf(row.lu);
  if (SS_Z12[(iLu + 1) % 12] !== row.yang || SS_Z12[(iLu + 11) % 12] !== row.tuo) throw new Error('羊陀不与禄存作前后一辰');
  if (SH_EX.lu !== (SH10.find((r) => r.gan === SH_EX.gan) || {}).lu) throw new Error('底本自注之例与诀中所取不合');
  if (SH_ZHU.map((x) => x.s).join('') !== SH10[0].stars.join('')) throw new Error('底本自注甲干与诀文所解不合');
  const on = (r) => r.gan === g;
  const cols = SH10.map((r) => ({ t: r.gan, on: on(r) }));
  const qRows = SH_KW.map((lb, j) => ({
    k: lb, i: '诀第' + ['一', '二', '三', '四'][j] + '字',
    cs: SH10.map((r) => ({ t: r.stars[j], s: r.toks[j], on: on(r) })),
  })).concat([
    { k: '禄存', i: '诀中所居', cs: SH10.map((r) => ({ t: r.lu, on: on(r) })) },
    { k: '擎羊', i: '禄前一辰', cs: SH10.map((r) => ({ t: r.yang, on: on(r) })) },
    { k: '陀罗', i: '禄后一辰', cs: SH10.map((r) => ({ t: r.tuo, on: on(r) })) },
  ]);
  const jueSay = '紫微十干四化与禄存三星之表：行为化禄化权化科化忌与禄存、擎羊、陀罗七事，列为十干。'
    + '格内上行为所值之星名或地支，下行为底本诀中所约之字。';
  const verseLi = SH10.map((r) => `<li${on(r) ? ' class="is-now"' : ''}><b>${esc(r.verse)}</b>`
    + `<i>${esc(r.gan + '干，馀「' + r.tail + '」为韵脚')}</i>`
    + `<p class="jz-ds">${HUA.map((k, j) => `${esc(r.stars[j])}化${esc(k)}`).join('、')}</p></li>`).join('');
  const luLi = SH_CL.map((c) => `<li${c.gan.includes(g) ? ' class="is-now"' : ''}>`
    + `<b>${esc(c.txt)}</b><i>${esc(c.gan.length === 1 ? '一句一干' : c.zhi.length === c.gan.length ? '一句两干各得一支' : '一句之中两干同所居')}</i>`
    + `<p class="jz-ds">${esc(c.gan.map((x) => `${x}居${(SH10.find((r) => r.gan === x) || {}).lu || ''}`).join('、'))}</p></li>`).join('');
  const luSame = SH_CL.filter((c) => c.gan.length > c.zhi.length).map((c) => {
    const grp = {};
    c.gan.forEach((x) => {
      const zs = (SH10.find((r) => r.gan === x) || {}).lu;
      if (!zs) throw new Error('禄存句中有一干不入表');
      (grp[zs] = grp[zs] || []).push(x);
    });
    return Object.keys(grp).filter((zs) => grp[zs].length > 1).map((zs) => `${grp[zs].join('')}同${zs}`).join('、');
  }).filter(Boolean);
  if (luSame.length !== 2) throw new Error('两干同支之处当有二');
  const luClause = (SH_CL.find((c) => c.gan.includes(g)) || {}).txt || '';
  if (!luClause) throw new Error('历元之干不在禄存五句之中');
  return {
    board: `<div class="ss-bd">
      <div class="ss-sec"><p class="ss-tt">以生年干查七事：列为十干，行为四化与禄存三星</p>
        ${ssTable('事 干', cols, qRows, jueSay)}
        <p class="ss-sub">四化之诀十句七言，一句以单字约四颗星名，依禄、权、科、忌之序而读，解得四星即止，所馀一字或二字是韵脚；
        廉贞、巨门、贪狼三者在诀中或约或全写，两式并存。安禄存星诀五句之中，两句以两干共指一支，故丙戊同居巳、丁己同居午。
        擎羊、陀罗不入诀，其位依底本自注之法：随禄存而安，前一位擎羊、后一位陀罗；底本又自举一例「癸禄在子，丑宫安擎羊，亥宫安陀罗」，
        前后一辰之推即于此例上验过，再与历元盘上所安之星相合，方才落笔。格内下行之字即诀中所约之字，一格两路，合而后书。</p></div>
      <p class="pt-key"><span class="kb is-on">白洗</span>历元生年干之一列<i></i><span class="kb">提白</span>此列七事，诀文与禄存诸句中历元所值之句亦提白</p>
      <div class="pt-side">
        <div class="pt-blk"><p class="blk-h">历元所值</p><ul class="jz-list">`
        + lands.map((x, j) => `<li><b>${esc(x.star)}化${esc(x.k)}</b><i>${esc(x.cell ? x.cell['宫'] + '宫（' + x.cell['干支'] + '）' : '不在十二宫')}</i>`
          + `<p class="jz-ds">诀「${esc(row.verse)}」第${esc(['一', '二', '三', '四'][j])}字作${esc(row.toks[j])}`
          + `${x.cell && x.cell['是命宫'] ? '，所居即命宫' : x.cell && x.cell['是身宫'] ? '，所居即身宫' : ''}</p></li>`).join('')
        + san.map((x) => `<li><b>${esc(x.s)}</b><i>${esc(x.cell['宫'] + '宫（' + x.cell['干支'] + '）')}</i>`
          + `<p class="jz-ds">${esc(x.why === '诀中所居' ? '禄存诀「' + luClause + '」取' + x.zs : '自禄存' + row.lu + (x.why === '禄前一辰' ? '顺数一辰得' : '逆数一辰得') + x.zs)}；本宫${(x.cell['主星'] || []).length + (x.cell['辅星'] || []).length > 1 ? '并载诸星' : '只此一曜'}</p></li>`).join('')
        + `</ul><p class="note">生年干依紫微安星之历元口径定；四化所落之宫以星名入十二宫求之，与内核所出之宫两路不合即不出盘。</p></div>
        <div class="pt-blk"><p class="blk-h">十干诀文</p><ul class="jz-list">${verseLi}</ul>
          <p class="note">十句皆录其旧，一字不改；每句所解四化具于句下，历元一干之句提白。</p></div>
        <div class="pt-blk"><p class="blk-h">安禄存星诀五句</p><ul class="jz-list">${luLi}</ul>
          <p class="note">两干同支之处：${esc(luSame.join('、'))}。一句之中支少于干者，以末支共享；五句合得十干，逐干可覆验。</p></div>
        <div class="pt-blk"><p class="blk-h">校记：底本自注、诸家异说与取数之止</p><ul class="ss-jj">
          <li><b>单字之约</b>诀以一字约星名，廉即廉贞、武即武曲、弼即右弼、曲即文曲；三奇四煞之类皆然。解码以每句得四星即止，所馀为韵脚；十句不解、四星不备、韵脚复含星名之字者，皆不入表。</li>
          <li><b>自注为验</b>本书自注举甲干一例：廉贞化禄、破军化权、武曲化科、太阳化忌。此例与甲句所解合，故单字之约不是后人之猜。</li>
          <li><b>两干同句</b>安禄存星诀五句之中，丙戊共一「巳」、丁己共一「午」，故十干得十二支之半而不是一一对偶；句中干多于支者，即以末支共享，数足十干方止。</li>
          <li><b>羊陀随禄</b>二曜不入诀，底本自注其法并举一例，本盘以诀中禄存所居之支前后一辰推得，再与历元盘上安星相验；推得不合即不出盘。</li>
          <li><b>科星一位有异说</b>底本诀与自研内核本表十干全合。内核注释另举三说：壬干科星原书作天府（本表从之）而中州通行作左辅；戊干科星主流作右弼而另有作太阳之说；庚干通行另有科星作天府一说。诸家所异皆在科星一位，禄、权、忌三事所举皆同。异说各记于此，不强为之统一，本盘所值不改一字。</li>
          <li><b>换年之别</b>紫微安星以农历正月初一换年，四柱干支以立春换年。生于正旦与立春之间者，此盘所定之年干与四柱盘之年干或不同；两盘各从其口径，不相移易，具于起盘口径一条。</li>
          <li><b>取数之止</b>此盘只取四化之星名、禄存羊陀所居之支与落宫三事。内核此路所出之四化断语、大限流年诸论与一宫庙旺亮度，在盘面与读法栏里既不解包也不落地；底本诀下之诸论一字不入抽取、不入引文。</li>
        </ul></div>
        <div class="pt-blk"><p class="blk-h">读盘一节</p><p class="note">此盘是一部十干查七事之表，表不因历元而废一格。读法只两问：这一干化哪四颗星、禄存在哪一支。
        历元之所值占一列，列首提白洗，列中七格提白；四星又各有所落之宫，宫名与宫之干支具于历元所值一条，与紫微十二宫盘所标同一事、同一宫。
        诀文十句、禄存五句皆照底本录其旧，格内下行之字即自句中摘出，两路之合可以逐格覆验。</p></div>
      </div>
      <div class="pt-blk ss-figs"><p class="blk-h">底本原文</p>${['shuaTi', 'shuaJue', 'shuaZhu', 'lucunTi', 'lucunJue', 'lucunYang'].map(citeFig).join('')}</div>
    </div>`,
    read: [['历元', `${z.lunar}`],
      ['生年干', `${g}（紫微安星以农历正月初一换年）`],
      ['四化', SH_KW.map((lb, j) => `${row.stars[j]}${lb}`).join('、')],
      ['落宫', lands.map((x) => `${x.star}入${x.cell ? x.cell['宫'] : '无'}（${x.cell ? x.cell['干支'] : ''}）`).join('、')],
      ['禄存三星', `禄存居${row.lu}、擎羊居${row.yang}、陀罗居${row.tuo}，羊陀随禄之前后一辰`],
      ['表之所自', '七言十句，一句四星、单字约之；自注甲干一例合于甲句，故解码有据'],
      ['禄存五句', `五句取十干，两干同支之处作${luSame.join('、')}`],
      ['异说', '皆在科星一位：壬天府（通行左辅）、戊右弼（一说太阳）、庚太阴（一说天府）；禄、权、忌三事诸家所举皆同'],
      ['取数之止', '四化断语、大限流年诸论、庙旺亮度皆不去读，盘面与图例无一字判语']],
    src: [t['口径'], z['四化'] ? z['四化']['依据'] : '', z['口径']].filter(Boolean),
  };
}

/* ══════ 月令取格（第二十三盘）══════ */
/* 底本取格之则与内核皆不透之取格逐格相较过的百二十格，在此排成一张表。
 * 取数止于结构：内核此路只读格局之名、格之类别、所透之干、禄刃之位与司令六事，
 * 成败、喜忌、身强弱、用神、调候、通关一类的判语面在本函数里不解包，也不落地。 */
const GE_JIAN = { 建禄: '禄', 阳刃: '刃', 月劫: '劫' };
const geMon = (m) => (m === '正' ? '正月' : m + '月');
const geYY = (g) => (['甲', '丙', '戊', '庚', '壬'].includes(g) ? '阳' : '阴');
const gePath = (x) => (x.k === '本' ? '本气' + x.v : x.k === '次' ? '改取' + x.v
  : x.k === '禄' ? '禄居' + x.v : x.k === '刃' ? '刃居' + x.v : '劫居' + x.v);
function qugeBoard(e) {
  const c = fourPillarsChart(ke(e));
  const P = ['年', '月', '日', '时'].map((k) => c.pillars[k]);
  const dg = P[2].干, mz = P[1].支, cang = P[1].藏干;
  const cmd = c.月令司令;
  const pat = chartPatternsOf(ke(e));
  const ge = pat.格局;
  const gm = String(ge.name).replace(/格$/, '');
  /* 盘面自校：表须百二十格全、十二支备；表上禄位须与底本十干禄同一；格之类别须有名目。 */
  if (GE120.length !== 120 || GE_TAB.length !== 12) throw new Error('取格之表不周');
  if (!cmd) throw new Error('月令司令不可得');
  if (!['八格', '外格'].includes(ge.类别)) throw new Error('内核格之类别有名目之外');
  const at = (m, g) => {
    const x = GE120.find((y) => y.m === m && y.g === g);
    if (!x) throw new Error('表上无' + m + '月' + g + '日一格');
    return x;
  };
  const mon = (m) => {
    const r = GE_TAB.find((x) => x.zhi === m);
    if (!r) throw new Error('人元司事无' + m + '支');
    return r;
  };
  const bq = mon(mz).rows.slice().sort((a, b) => b.n - a.n)[0].gan;   /* 本气：日数最多之气 */
  if (cang[0] !== bq) throw new Error('底本日数最多之气与内核月令本气不合');
  const base = at(mz, dg);
  const same = gm === base.n;
  const wei = {};                                                     /* 禄刃劫三位，自百二十格中收 */
  GE120.forEach((x) => {
    const w = x.k === '禄' || x.lu === '建禄' ? 'lu' : x.k === '刃' || x.lu === '阳刃' ? 'ren'
      : x.k === '劫' || x.lu === '月劫' ? 'jie' : '';
    if (!w) return;
    const pos = (wei[w] = wei[w] || {});
    if (pos[x.g] && pos[x.g] !== x.m) throw new Error('一干之位两见 ' + x.g);
    pos[x.g] = x.m;
  });
  if (SS_G10.some((g) => !wei.lu[g] || SS_LU[g] !== wei.lu[g])) throw new Error('表上禄位与底本十干禄不合');
  if (['甲', '丙', '戊', '庚', '壬'].some((g) => !wei.ren[g]) || ['乙', '丁', '己', '辛', '癸'].some((g) => !wei.jie[g])) throw new Error('刃位劫位不备');
  const nxt = (z, k) => SS_Z12[(SS_Z12.indexOf(z) + k + 12) % 12];
  if (['甲', '丙', '戊', '庚', '壬'].some((g) => nxt(wei.lu[g], 1) !== wei.ren[g])) throw new Error('刃位不在禄前一位');
  if (['乙', '丁', '己', '辛', '癸'].some((g) => nxt(wei.lu[g], -1) !== wei.jie[g])) throw new Error('劫位不在禄后一位');
  const proEq = GE_PRO.filter((p) => {
    const q = mon(p.zhi);
    return q.rows.length === p.rows.length && q.rows.every((r, i) => r.gan === p.rows[i].gan && r.n === p.rows[i].n);
  }).length;                                                            /* 散行与列谱全同之支，校记所据 */
  if (proEq !== GE_PRO_EQ) throw new Error('散行与列谱全同之支数与抽取不合');

  /* 表一：十二月支 × 十干。下行小字记所据之气与所值之位。 */
  const t1cols = SS_G10.map((g) => ({ t: g, s: geYY(g), on: g === dg }));
  const t1rows = GE_TAB.map((r) => {
    const m = r.zhi;
    return {
      k: m, i: geMon(r.mon), on: m === mz,
      cs: SS_G10.map((g) => {
        const x = at(m, g), jian = x.lu && (x.k === '本' || x.k === '次');
        const now = m === mz && g === dg;
        return {
          t: x.n, s: (x.k === '本' ? '本' + x.v : x.k === '次' ? '次' + x.v : x.k + x.v)
            + (jian ? '兼' + GE_JIAN[x.lu] : ''),
          many: Boolean(jian), wg: !jian && Boolean(x.lu), on: now, yang: now,
        };
      }),
    };
  });
  const t1Say = '月令十二支取格之表：行为十二月建，列为十干。格内上行为格名，下行为所据之气或所值之位。'
    + '白洗在历元之干一列与历元月支一行，相交一格提白描框，即历元皆不透时之格；一角提白者十六格，是建禄、阳刃、月劫三外格。';
  /* 表二：人元司事之日数，照录底本轮值次第。 */
  const t2cols = ['一', '二', '三', '四'].map((n) => ({ t: '第' + n + '段' })).concat([{ t: '合计' }]);
  const t2rows = GE_TAB.map((r) => {
    const sum = GE_SUM.find((x) => x.zhi === r.zhi).n;
    return {
      k: r.zhi, i: geMon(r.mon), on: r.zhi === mz,
      cs: [0, 1, 2, 3].map((i) => {
        const x = r.rows[i];
        if (!x) return { t: '无', same: true };
        const now = r.zhi === mz && cmd.段 === i + 1;
        return { t: x.gan, s: cn(x.n) + '日', on: now, yang: now };
      }).concat([{ t: cn(sum), same: sum !== 30 }]),
    };
  });
  const t2Say = '人元司事表：行为十二月建，列为底本轮值之四段与合计一段。格内上行为当段用事之干，下行为其日数。'
    + '历元月支一行提白洗，其中司令当值一格提白描框；合计不合三十日者淡墨。';
  /* 表三：禄刃劫三位。 */
  const t3rows = [{ k: '建禄', i: '禄在本支', w: 'lu' }, { k: '阳刃', i: '禄顺一辰', w: 'ren' }, { k: '月劫', i: '禄逆一辰', w: 'jie' }]
    .map((r) => ({
      k: r.k, i: r.i,
      cs: SS_G10.map((g) => {
        const v = (wei[r.w] || {})[g];
        if (!v) return { t: '无', same: true };
        const now = g === dg && v === mz;
        return { t: v, on: v === mz, yang: now };
      }),
    }));
  const t3Say = '十干禄刃劫三位表：列为十干，行为建禄、阳刃、月劫。格内是各位所居之支，无位者作无。'
    + '历元之干一列提白洗，其位恰在历元月支者提白描框。';

  /* 当场与表上两路之别，只用结构量说清：透干、司令、本气。 */
  const tou = ge.透干 || '';
  const where = [['年', P[0].干], ['月', P[1].干], ['时', P[3].干]].filter(([, g]) => g === tou).map(([k]) => k).join('、');
  const inCang = cang.includes(cmd.司令);
  const why = tou ? `月令所藏之「${tou}」透于${where}干，透则即所透取格，故当场名${gm}；`
    + (same ? `表上以本气「${bq}」取格，恰亦此名。` : `表上以本气「${bq}」取${base.n}，是不透时的基线。`)
    : inCang && cmd.司令 !== bq ? `天干无透出，司令「${cmd.司令}」当在所藏之内，当场所据即司令；表上本气「${bq}」，${same ? '两名适同' : '两名遂殊'}。`
      : `天干无透出，司令「${cmd.司令}」${inCang ? '即是本气' : '不在所藏之中'}，当场所据与表上同一，故${same ? '两名相合' : '两名不合'}。`;
  if (!same && !tou && (!inCang || cmd.司令 === bq)) throw new Error('当场之格与表上之格不合，透干与司令两路皆不足以解');
  const caseLi = GE_CASES.map((x) => {
    const now = x.mz === mz && x.dm === dg;
    return `<li${now ? ' class="is-now" aria-current="step"' : ''}><b>${esc(x.txt)}</b>`
      + `<i>${esc(x.dm)}日${esc(x.mz)}月，所取${esc(x.g)}（${esc(x.pos)}）</i>`
      + `<p class="jz-ds">底本名作${esc(x.name)}，依底本自设之则推之为${esc(x.ss)}${esc(x.rel === '合' ? '，两名相合。' : '，底本但举其类，表上具言十神之名。')}`
      + `${x.hui ? '所会三支' + esc(x.hui) + '即三合水局。' : ''}</p></li>`;
  }).join('');
  const midLi = GE_MID.map((x) => x.zhi + '：列谱次多为' + x.tab + (x.kn === '阙' ? '，内核但列本气' : '，内核中气为' + x.kn)).join('；');
  const posTxt = ['lu', 'ren', 'jie'].map((w, i) => ['禄', '刃', '劫'][i]
    + (wei[w][dg] ? '居' + wei[w][dg] : '位无')).join('、');
  const zhiNow = [['lu', '建禄'], ['ren', '阳刃'], ['jie', '月劫']]
    .filter(([w]) => wei[w][dg] === mz).map(([, n]) => n);
  const luTxt = ge.禄刃 && !(ge.类别 === '外格' && ge.name.includes(ge.禄刃)) ? (ge.类别 === '外格' ? '，格即' + ge.禄刃 : '，兼' + ge.禄刃) : '';
  const sanNow = zhiNow.length
    ? `月支${mz}恰值日主${dg}之${zhiNow.join('、')}位，${base.lu && (base.k === '本' || base.k === '次')
      ? '本气自可取格，故格名之下注「兼' + GE_JIAN[base.lu] + '」，格名不改。'
      : '不入八格，表上即名' + base.n + '。'}`
    : `月支${mz}不与日主${dg}的禄刃劫三位相值，故表上此格不与禄刃并临。`;

  return {
    board: `<div class="ss-bd">
      <div class="ss-sec ge-mx"><p class="ss-tt">取格：十二月建为行，十干为列，百二十格</p>
        ${ssTable('月 干', t1cols, t1rows, t1Say)}
        <p class="ss-sub">此表不由历元而变，是一部查格之表。表上每一格皆以底本取格之则自立一算，再与内核「藏干皆不透」时之取格逐格相较，
        名目与禄刃两位一百二十格全同，方才落笔；一处不合即不出盘。格内下行之字，「本甲」是月令本气甲、「次乙」是本气比劫而改取次多日数之气、
        「禄寅」「刃卯」「劫亥」是月支恰值日干之禄、之刃、之劫；并临者注「兼禄」之类，格名不改。</p>
        <p class="pt-key"><span class="kb">白洗</span>历元之干一列与历元月支一行<i></i><span class="kb">提白描框</span>两行相遇那一格<i></i><span class="kb">一角提白</span>建禄、阳刃、月劫十六格<i></i>格名下小字：所据之气或所值之位</p></div>
      <div class="ss-sec"><p class="ss-tt">人元司事：底本逐月轮值之日数，照录其旧</p>
        ${ssTable('月 段', t2cols, t2rows, t2Say)}
        <p class="ss-sub">十二支各依底本轮值之次第横排，段次与内核司令之段一一对应；一格之日数即其用事之数，故本气者日数最多之气也。
        申支四段，馀支三段，第四段之处作「无」。末列合计：十二支之中${cn(12 - GE_BAD.length)}支合三十，
        所不齐者${esc(GE_BAD.map((x) => x.zhi + cn(x.n)).join('、'))}，底本传抄之差，照录不改，只以淡墨标出。
        底本「已土」当作「己土」，四月之支亦作「已」，表内并从归一之字，原字具于文末引文。</p>
        <p class="pt-key"><span class="kb">白洗</span>历元月支一行<i></i><span class="kb">提白描框</span>其月当值之司令<i></i><span class="kb">淡墨</span>日数不齐三十之合计与无位之格</p></div>
      <div class="ss-sec"><p class="ss-tt">禄刃劫三位：十干各查其位</p>
        ${ssTable('位 干', t1cols, t3rows, t3Say)}
        <p class="ss-sub">三位皆自百二十格中收来，非另立一表：表上名建禄者即禄位逢月支，刃、劫亦然。禄位十干皆备，与底本十干禄逐干相校而合；
        刃位惟五阳有之，劫位惟五阴有之，各得五。阳刃所在即底本「禄前一位，惟五阳有之」之文，逐干与内核神煞之刃相校而合；
        月劫所在，底本未尝定其一辰，本盘以禄位相较，验得阳刃在禄前一位、月劫在禄后一位，十干逐一验过，顺逆之名由此而立。
        至底本论建禄则谓「禄即是劫」，又谓「故建禄与月劫，可同一格」，乃以禄堂通摄月劫，与内核分建禄、阳刃、月劫为三名者广狭不同。</p>
        <p class="pt-key"><span class="kb">白洗</span>历元之干一列<i></i><span class="kb">提白</span>其位恰值历元月支之格<i></i><span class="kb">提白描框</span>历元之干所值那位<i></i><span class="kb">淡墨</span>无位之格<i></i>三位皆自表上收来，与底本十干禄逐干相校而合</p></div>
      <div class="pt-side">
        <div class="pt-blk"><p class="blk-h">历元所值</p><ul class="jz-list">
          <li class="is-now" aria-current="step"><b>${esc(ge.name)}</b><i>${esc(ge.类别)}${esc(tou ? '，透干' + tou : '')}${esc(luTxt)}</i>
            <p class="jz-ds">${esc(why)}</p></li>
          <li><b>表上之格：${esc(base.n)}格</b><i>${esc(gePath(base))}</i>
            <p class="jz-ds">日主${esc(dg)}生于${esc(mz)}月（${esc(geMon(mon(mz).mon))}之节${esc(mon(mz).jie)}），本气${esc(bq)}。四柱${esc(P.map((p) => p.干支).join(' '))}，
            司令${esc(cmd.司令)}居第${esc(cmd.段)}段，${esc(cmd.节)}后第${esc(cmd.节后天数)}日。</p></li>
          <li><b>三位</b><i>${esc(posTxt)}，皆约指历元之干${esc(dg)}</i>
            <p class="jz-ds">${esc(sanNow)}
            刃位惟五阳有之，劫位惟五阴有之，无位者表上作「无」。</p></li>
        </ul><p class="note">当场之格由内核就历元四柱定，表上之格是不透时的基线；两者或同名或殊名，殊名之故必在透干、司令两事之中，具于上三句，不另出一语。</p></div>
        <div class="pt-blk"><p class="blk-h">取格之序</p><ul class="ss-jj">
          <li><b>一 透干</b>月令所藏之干透出年、月、时干者，即就所透之字取格。内核于既透之字以司令当值者为先，馀依本气、中气、余气之次；月令藏干之外，天干别出之字不取。</li>
          <li><b>二 本气</b>藏干皆不透，则以月令本气取格；本气者，底本逐月轮值日数最多之气也。内核于司令在所藏之内时从司令，此表则以本气立基线，故表与当场之名或殊。</li>
          <li><b>三 归禄刃</b>所据之气与日主作比肩、劫财，不入八格：月支恰是日干之禄则名建禄，恰是禄顺一辰则名阳刃，恰是禄逆一辰则名月劫。刃惟五阳、劫惟五阴，顺逆两位本盘逐干验过，说见三位表下。</li>
          <li><b>四 改取</b>比劫居本气而禄刃别在者（辰未戌丑之戊己是也），改取日数次多之气。此路八格在表，两式于此四支之日数降序与内核藏干次第全同。</li>
        </ul></div>
        <div class="pt-blk"><p class="blk-h">底本自举之例</p><ul class="jz-list">${caseLi}</ul>
          <p class="note">七例皆底本自设之句，照录其旧；每例以自立之则推其十神之名，与底本之名相校而后载。会局一例，三支即三合水局。</p></div>
        <div class="pt-blk"><p class="blk-h">校记</p><ul class="ss-jj">
          <li><b>两路全合</b>底本之则自成一算，与内核皆不透时之取格相较，百二十格之名目、禄刃两位全同；表之百二十格由十二月建与十干相乘而得，缺一即不出盘。</li>
          <li><b>位十而格八</b>十干各有禄位，表上名建禄者八格：戊禄在巳、己禄在午，此两处本气乃丙丁，印格与禄位并见，故只注「兼禄」，不改格名。刃位五而名阳刃者四（戊刃在午，午本气丁于戊为正印），劫位五而名月劫者四（己劫在巳，巳本气丙于己为正印）。</li>
          <li><b>建禄月劫</b>底本论建禄，以「禄即是劫」相目，又谓「故建禄与月劫，可同一格，不必加分」，是把禄堂与月劫通作一事；论阳刃则别出「禄前一位，惟五阳有之」之文。内核名目分建禄、阳刃、月劫为三格。本盘格名从内核，三格所据之位百二十格中一一可查，一位不移，通别之别记此。</li>
          <li><b>两式并存</b>同一篇中散行与列谱两说并载，两式相较，十二支无一支全同：散行各支皆合三十日，列谱则有${esc(GE_BAD.map((x) => x.zhi).join('、'))}二支多寡不齐。散行又于寅言艮土、于申言坤土（${esc(GE_TU.join('、'))}），但象其行而不名以干。本盘取列谱，因其段次即内核司令之段；列谱有差之处照录淡墨，不改数、不摊平。</li>
          <li><b>次气之异</b>列谱次多日数之干与内核支藏人元之中气异者七支（${esc(midLi)}）。然改取之行只在本气为比劫之处，八处全在辰未戌丑，此四支降序与内核藏干次第全同，故其异不出表。</li>
          <li><b>日数之阙</b>${esc(GE_BAD.map((x) => x.zhi + cn(x.n)).join('、'))}，底本传抄之差。内核以累计日数定段，越过其上限即归末段，不按比例匀平，此盘亦不为之匀平。</li>
          <li><b>玉井与醉醒子</b>篇末另载两说：玉井以甲丙庚壬、乙丁辛癸、戊己三组各若干日，相加得${esc(cn(GE_YJ_SUM))}日，而其自计${esc(cn(GE_YJ_SAY))}日；醉醒子以金木水火各${esc(cn(GE_ZX.wx))}日、土各${esc(cn(GE_ZX.tu))}日，相加即合${esc(cn(GE_ZX.say))}日。底本并存，本盘不为之校改。</li>
          <li><b>透干与司令</b>内核于透干之中以司令为先，乃《三命通会》人元司事之说；《子平真诠》论透干但言透则取之。两说之别只于「历元所值」一句可见，表上格名不因历元而改。</li>
          <li><b>取数之止</b>此盘只取格名、格之类别、所透之干、禄刃之位与司令六事。内核此路所出之成败、喜忌、身强弱、用神、调候、通关诸判语面，在盘面与读法栏里既不解包也不落地；底本此篇论运论忌之文一字不入抽取、不入引文。</li>
        </ul></div>
        <div class="pt-blk"><p class="blk-h">读盘一节</p><p class="note">三张表各查一事：取格之表查何格，人元司事查何气当值，禄刃劫三位查禄在哪支。
        历元只占表上一格，读法是先按日干寻列、再按月支寻行，两行相遇即表上之格；再看司事表该月一行，日数最多者为表上所据之本气，描框者为当场司令；
        两位所殊之故，只在透干、司令两事之中。格名之外此盘不问一字，表上无宜无忌，亦无等第。</p></div>
      </div>
      <div class="pt-blk ss-figs"><p class="blk-h">底本原文</p>${['geYong', 'geMing', 'geRen', 'geTab', 'gePro', 'geYj', 'geZx', 'geBiLing', 'geZaQi', 'geTou', 'geTouQing', 'geYangren', 'geJianlu'].map(citeFig).join('')}</div>
    </div>`,
    read: [['公历', c.solar], ['农历', c.lunar],
      ['四柱', ['年', '月', '日', '时'].map((k, i) => c.pillars[k].干支).join(' ')],
      ['日主', `${dg}，${c.日主.阴阳}${c.日主.五行}`],
      ['月令', `${mz}（${geMon(mon(mz).mon)}），本气${bq}，司令${cmd.司令}当第${cmd.段}段`],
      ['表上之格', `${base.n}格，${gePath(base)}`],
      ['当场之格', `${ge.name}，${ge.类别}${tou ? '，透干' + tou : ''}${luTxt}`],
      ['两路之别', why],
      ['外格之数', GE_WAI.map((x) => x.n + cn(x.c)).join('、') + '，合一十六格'],
      ['八格之名', GE_BA.join('、') + '，每格十三'],
      ['改取之处', GE_CAI.map((x) => x.m + x.g).join('、') + '，八处'],
      ['取数之止', '格名、类别、透干、禄刃与司令之外，成败、喜忌、身强弱、用神、调候、通关诸判语皆不去读，盘面与图例无一字判语']],
    src: [c.换日口径, cmd.口径],
  };
}

/* 第二十四盘：定朔定气历日对照。岁表由内核当场排，节气由内核当场解，底本之数由 pan-gen 通分互校。
 * 盘上只有朔、中气、月之长短、置闰四事；底本此篇别有所谓朔晦弦望之禁者，不入抽取，亦不入引文。 */
const ymd = (s) => `${s.y}-${String(s.m).padStart(2, '0')}-${String(s.d).padStart(2, '0')}`;
const dec6 = (v) => v.toFixed(6);
const cmp6 = (ben, shn) => (shn >= ben ? '内核多' : '内核少') + dec6(Math.abs(shn - ben));

function lifariBoard(e) {
  const L = solarToLunisolar(e.y, e.m, e.d);
  if (!L) throw new Error('历元之农历不可得');
  const ly = L.y;
  const st = lunarYearStructure(ly);
  const nf = lunarYearStructure(ly + 1).firstDayNo;
  const lm = leapMonth(ly);
  const days = st.months.reduce((a, m) => a + m.days, 0);
  const dn0 = dayNo(e.y, e.m, e.d);
  /* 盘面自校：岁表须连、岁长须合次年初一、历元须在岁内、冬至须在十一月。 */
  if (st.months.length !== 12 + (lm ? 1 : 0)) throw new Error('岁表月数不合');
  if (days !== nf - st.firstDayNo || days !== lunarYearDays(ly)) throw new Error('岁长与次年初一不合');
  if (st.months.some((m, i) => i && m.startDayNo !== st.months[i - 1].startDayNo + st.months[i - 1].days)) throw new Error('月段不相连');
  if (dn0 < st.firstDayNo || dn0 >= nf) throw new Error('历元不在所排之岁内');
  if (st.months.some((m) => m.m > 12 || m.startDayNo >= nf)) throw new Error('岁表有越界之月');

  const TT = [];
  for (let y = ly - 1; y <= ly + 1; y++) {
    const t = solarTermsTable(y);
    for (const n of JIE_ONLY) TT.push({ n, 类: '节', dn: dayNo(t[n].y, t[n].m, t[n].d), at: `${t[n].text} ${t[n].time}` });
    for (const n of QI_ONLY) TT.push({ n, 类: '气', dn: dayNo(t[n].y, t[n].m, t[n].d), at: `${t[n].text} ${t[n].time}` });
  }
  TT.sort((a, b) => a.dn - b.dn);
  const segOf = (mo) => TT.filter((x) => x.dn >= mo.startDayNo && x.dn < mo.startDayNo + mo.days);
  const qiAt = (dn) => st.months.find((m) => dn >= m.startDayNo && dn < m.startDayNo + m.days);
  const monthName = (mo) => (mo.isLeap ? '闰' : '') + LUNAR_MONTH_NAMES[mo.m - 1] + '月';
  /* 冬至须落在十一月：定气之纲。 */
  const dzz = TT.find((x) => x.类 === '气' && x.n === '冬至' && x.dn >= st.firstDayNo && x.dn < nf);
  if (!dzz) throw new Error('岁内无冬至');
  const dzMo = qiAt(dzz.dn);
  if (!dzMo || dzMo.m !== 11) throw new Error('冬至不在十一月');

  /* 表一：本年十二月（有闰则十三）之朔。 */
  const t1cols = ['朔日', '朔日干支', '长短', '所函之节', '所函之中气', '置闰'].map((t) => ({ t }));
  const t1rows = st.months.map((mo) => {
    const now = dn0 >= mo.startDayNo && dn0 < mo.startDayNo + mo.days;
    const sg = segOf(mo), jie = sg.filter((x) => x.类 === '节'), qi = sg.filter((x) => x.类 === '气');
    const sd = fromDayNo(mo.startDayNo);
    return {
      k: monthName(mo), i: cn(mo.days) + '日', on: now,
      cs: [
        { t: ymd(sd), s: '月首' },
        { t: daySexagenary(sd.y, sd.m, sd.d) },
        { t: mo.days === 30 ? '大' : '小', s: String(mo.days) },
        { t: jie.length ? jie.map((x) => x.n).join('、') : '无', dim: jie.length !== 1, many: jie.length > 1 },
        { t: qi.length ? qi.map((x) => x.n).join('、') : '无', dim: qi.length !== 1, many: qi.length > 1 },
        { t: mo.isLeap ? '闰' : '平', yang: mo.isLeap },
      ],
    };
  });
  const t1Say = '定朔定气历日对照表：行为本年十二月（有闰则十三），列为朔日之公历、朔日之日柱干支、月之长短、'
    + '所函之节、所函之中气与置闰。凡非一月中气或一月两中气者淡墨，两气以上兼注；闰月一格提白。历元所值之月整行提白洗。';

  /* 表二：岁内诸中气与前后朔之距。 */
  const qiIn = TT.filter((x) => x.类 === '气' && x.dn >= st.firstDayNo && x.dn < nf);
  const leapIdx = st.months.findIndex((m) => m.isLeap);
  const huiDn = leapIdx > 0 ? st.months[leapIdx - 1].startDayNo + st.months[leapIdx - 1].days - 1 : null;
  const shuoDn = leapIdx >= 0 && st.months[leapIdx + 1] ? st.months[leapIdx + 1].startDayNo : null;
  const t2cols = ['交气', '所函之月', '入月几日', '距前朔', '距后朔', '朔晦之判'].map((t) => ({ t }));
  const t2rows = qiIn.map((q, i) => {
    const mo = qiAt(q.dn);
    const zaiShuo = q.dn === mo.startDayNo, zaiHui = q.dn === mo.startDayNo + mo.days - 1;
    const now = q.n === dzz.n && q.dn === dzz.dn;
    const pair = (huiDn != null && q.dn === huiDn) || (shuoDn != null && q.dn === shuoDn);
    const [qd, qt] = q.at.split(' ');
    return {
      k: q.n, i: '第' + cn(i + 1) + '气', on: now,
      cs: [
        { t: qd, s: qt },
        { t: monthName(mo), s: ymd(fromDayNo(mo.startDayNo)), on: leapIdx >= 0 && (mo === st.months[leapIdx - 1] || mo === st.months[leapIdx + 1]) },
        { t: String(q.dn - mo.startDayNo + 1) + '日' },
        { t: String(q.dn - mo.startDayNo) + '日' },
        { t: String(mo.startDayNo + mo.days - q.dn) + '日' },
        { t: zaiShuo ? '在朔' : zaiHui ? '在晦' : '非朔非晦', dim: !zaiShuo && !zaiHui, yang: pair },
      ],
    };
  });
  const t2Say = '中气与朔之距表：行为本年岁内诸中气（次第自岁内第一气起数），列为交气之北京日期与时刻、所函之月及其月首、'
    + '入月几日、距前朔与距后朔之日、朔晦之判。凡中气恰在月首者判「在朔」，恰在月尽者判「在晦」，馀皆淡墨。'
    + '闰月之前一月中气在晦、闰月之后一月中气在朔，此两格提白描框；闰前闰后之月中气不如此者，其月提白而判不描框。冬至一格描边，是十一月之纲。';

  /* 表三：底本闰余之数与内核实测。底本之数由${LL_BEN.分母}分通分，内核之数由逐年排月与交节之刻而得。 */
  const D = LL_BEN.分母;
  const CS = LL_BEN.常数.月 * LL_BEN.常数.日;                        /* 底本「三百六十者一嵗之常数」 */
  const B = {
    岁实: LL_BEN.岁实F / D, 朔实: LL_BEN.朔实F / D,
    气盈: LL_BEN.气盈.g + LL_BEN.气盈.s / D, 朔虚: LL_BEN.朔虚.g + LL_BEN.朔虚.s / D,
    岁闰: LL_BEN.岁闰.g + LL_BEN.岁闰.s / D, 三闰: LL_BEN.三闰.g + LL_BEN.三闰.s / D,
    五闰: LL_BEN.五闰.g + LL_BEN.五闰.s / D,
  };
  const K = {
    岁实: LL_MEAS.岁实, 朔实: LL_MEAS.朔实,
    气盈: LL_MEAS.岁实 - CS, 朔虚: CS - LL_BEN.常数.月 * LL_MEAS.朔实,
    岁闰: LL_MEAS.岁闰, 三闰: 3 * LL_MEAS.岁闰, 五闰: 5 * LL_MEAS.岁闰,
  };
  /* 抽取时通分互校过的四条恒等式，当场再校一遍；不合即不出盘。 */
  if (B.岁实 !== CS + B.气盈 || B.朔实 !== LL_BEN.常数.日 - B.朔虚 / LL_BEN.常数.月) throw new Error('底本母数与气盈朔虚不合');
  if (Math.abs(B.气盈 + B.朔虚 - B.岁闰) > 1e-12) throw new Error('底本气盈朔虚不合岁闰');
  if (3 * B.岁闰 !== B.三闰 || 5 * B.岁闰 !== B.五闰) throw new Error('底本三岁五岁之积不合');
  if (19 * LL_BEN.岁实F !== 235 * LL_BEN.朔实F) throw new Error('底本十九岁之实与二百三十五朔之实不齐');
  if (Math.abs(K.气盈 + K.朔虚 - K.岁闰) > 1e-4) throw new Error('内核气盈朔虚不合岁闰');
  const zhangBen = 19 * B.岁实, zhangSum = LL_ZHANG.reduce((a, z) => a + z.日数, 0);
  const dSet = [...new Set(LL_ZHANG.map((z) => z.日数))].sort((a, b) => a - b);
  if (LL_ZHANG.length !== 10 || LL_ZHANG.some((z) => z.月 !== 235 || z.闰 !== 7)) throw new Error('章法之验不周');
  const t3rows = [
    { k: '岁实', i: '一嵗之日', v: B.岁实, m: K.岁实, o: `${cn(CS)}日并气盈` },
    { k: '朔实', i: '一月之日', v: B.朔实, m: K.朔实, o: `${cn(LL_BEN.常数.日)}日减朔虚十二分之一` },
    { k: '气盈', i: '岁实多于常数', v: B.气盈, m: K.气盈, o: LL_BEN.气盈.raw },
    { k: '朔虚', i: '十二朔少于常数', v: B.朔虚, m: K.朔虚, o: LL_BEN.朔虚.raw },
    { k: '岁闰', i: '气盈朔虚并得', v: B.岁闰, m: K.岁闰, o: LL_BEN.岁闰.raw },
    { k: '三闰', i: '三岁一闰', v: B.三闰, m: K.三闰, o: LL_BEN.三闰.raw },
    { k: '五闰', i: '五岁再闰', v: B.五闰, m: K.五闰, o: LL_BEN.五闰.raw },
    { k: '一章', i: '十九岁七闰', v: zhangBen, m: zhangSum / LL_ZHANG.length, o: '十有九嵗七闰则气朔分齐' },
  ];
  const t3tbl = `<div class="ll-t3">${ssTable('名目 校', ['底本原式', '底本之数', '内核实测', '差'].map((t) => ({ t })), t3rows.map((r) => ({
    k: r.k, i: r.i,
    cs: [
      { t: r.o, many: true },
      { t: dec6(r.v) },
      { t: dec6(r.m) },
      { t: cmp6(r.v, r.m), dim: Math.abs(r.v - r.m) < 0.001 },
    ],
  })), '闰余之数表：行为岁实、朔实、气盈、朔虚、岁闰、三闰、五闰与一章，列为底本原式、底本之数、内核实测与差。'
    + '底本之数依九百四十分通分为小数，内核实测自一九〇二至二〇九八逐年排月与逐年冬至交刻而得；差不足千分之一日者淡墨。')}</div>`;
  const t3Say = '八行皆以底本原式与内核实测并立：岁实、朔实是母数，气盈、朔虚是其与三百六十日之馀不足，岁闰即两事相加，三闰五闰是其三岁五岁之积，一章是十九岁七闰之总。';

  /* 表四：章法之验，十九章为一章，凡十章。 */
  const t4rows = LL_ZHANG.map((z, i) => ({
    k: '第' + cn(i + 1) + '章', i: z.月 + '月' + cn(z.闰) + '闰',
    cs: [
      { t: String(z.起) },
      { t: String(z.尽) },
      { t: String(z.日数), s: '较底本' + (z.日数 >= zhangBen ? '多' : '少') + Math.abs(z.日数 - zhangBen).toFixed(2) + '日' },
      { t: String(z.月) },
      { t: String(z.闰) },
    ],
  }));
  const t4Say = '章法之验表：行是十章，列是章首之年、章末之年、章内之日数、月段与闰月之数。'
    + '内核逐年排月，十章皆得二百三十五月七闰；日数或六千九百四十或六千九百三十九，与底本六千九百三十九又四分之三相较，各章之差注于格下。';

  const nearLi = [];
  for (let y = ly - 5; y <= ly + 5; y++) nearLi.push({ y, lm: leapMonth(y), d: lunarYearDays(y) });
  const zheng = fromDayNo(st.firstDayNo), chu = fromDayNo(nf - 1), li = solarTermsTable(ly).立春;
  const liDn = dayNo(li.y, li.m, li.d);
  const curMo = st.months.find((m) => dn0 >= m.startDayNo && dn0 < m.startDayNo + m.days);
  if (!curMo) throw new Error('历元之月不可得');
  const big = st.months.filter((m) => m.days === 30).length;
  const noQi = st.months.filter((m) => !segOf(m).some((x) => x.类 === '气'));
  const gap = (a, b) => { const n = b - a; return (n >= 0 ? '后' : '前') + Math.abs(n) + '日'; };

  return {
    board: `<div class="ss-bd">
      <div class="ss-sec"><p class="ss-tt">历日对照：本年之朔、节、中气与置闰</p>
        ${ssTable('月 项', t1cols, t1rows, t1Say)}
        <p class="ss-sub">此表依内核历表当场排岁：每月初一即定朔之日，长短即两朔之差，所函之节与中气依交节之北京日归月。
        ${cn(st.months.length)}段之中，大月${cn(big)}、小月${cn(st.months.length - big)}；
        ${lm ? '闰' + LUNAR_MONTH_NAMES[lm - 1] + '月一段无中气，故置闰。' : '本年无闰月，十二月皆有中气。'}
        岁内${cn(qiIn.length)}中气，${noQi.length ? '无中气者' + cn(noQi.length) + '段（皆闰月之位）；' : '无月无中气；'}
        非一月中气者淡墨，不为之匀平。</p>
        <p class="pt-key"><span class="kb">白洗</span>历元所值之月一行<i></i><span class="kb">提白</span>闰月一格<i></i><span class="kb">淡墨</span>一月中气不成一气之格<i></i>行首小字：其月之日数</p></div>
      <div class="ss-sec"><p class="ss-tt">中气与朔：距前朔距后朔之日</p>
        ${ssTable('气 距', t2cols, t2rows, t2Say)}
        <p class="ss-sub">底本引《时宪历》置闰之则，谓闰月之前一月中气在晦、闰月之后一月中气在朔。
        ${lm ? '本年闰' + LUNAR_MONTH_NAMES[lm - 1] + '月，两格并试于表上：'
          + (huiDn != null && qiIn.some((q) => q.dn === huiDn) ? '闰前之中气' + qiIn.filter((q) => q.dn === huiDn).map((q) => q.n).join('、') + '在晦；' : '闰前之中气不在晦；')
          + (shuoDn != null && qiIn.some((q) => q.dn === shuoDn) ? '闰后之中气' + qiIn.filter((q) => q.dn === shuoDn).map((q) => q.n).join('、') + '在朔。' : '闰后之中气不在朔。')
          : '本年无闰月，此律无所试；两格之数具于校记，逐年之验在表三表四。'}</p>
        <p class="pt-key"><span class="kb">提白描框</span>闰前在晦与闰后在朔两格<i></i><span class="kb">白洗</span>闰前闰后之月一列<i></i><span class="kb">描边</span>冬至一格（十一月之纲）<i></i><span class="kb">淡墨</span>非朔非晦之中气</p></div>
      <div class="ss-sec"><p class="ss-tt">闰余之数：底本原式与内核实测</p>
        ${t3tbl}
        <p class="ss-sub">${t3Say}
        底本之数皆出平气平朔：岁实即三百六十并气盈，得三百六十五又四分度之一；朔实乃三十日减朔虚十二分之一，推为二十九又九百四十分日之四百九十九。
        内核以定朔定气当场推步，两路之差在末列，合四事观之不过千分之一日。底本五组之数自校：气盈加朔虚适得岁闰，三岁五岁之积不相背，十九岁之日与二百三十五朔之日齐。
        分母九百四十分是底本自设之数，本盘不改其分母，只以十进小数列于格中。</p>
        <p class="pt-key"><span class="kb">淡墨</span>差不足千分之一日之格<i></i>原式一列照录底本元文，不改字、不删注<i></i>底本之数由${D}分通分而得</p></div>
      <div class="ss-sec"><p class="ss-tt">章法之验：十九章为一章，凡十章</p>
        ${ssTable('章 校', ['章首', '章末', '日数', '月段', '闰月'].map((t) => ({ t })), t4rows, t4Say)}
        <p class="ss-sub">十章皆得二百三十五月、七闰，与底本「十九岁七闰」之数逐章相校而合；日数在${dSet.map(cn).join('与')}之间往来，
        十章合计${zhangSum}日，底本十章当作${dec6(zhangBen * LL_ZHANG.length)}日，差${cmp6(zhangBen * LL_ZHANG.length, zhangSum)}。
        底本又载章蔀纪元之法：章${cn(LL_FA.章)}、蔀${cn(LL_FA.蔀)}、纪${cn(LL_FA.纪)}、元${cn(LL_FA.元)}，
        四章一蔀、二十蔀一纪、三纪一元，当场相乘而合。</p>
        <p class="pt-key"><span class="kb">小字</span>该章日数与底本十九岁之差<i></i>章法不以历元而变，是一部逐年排月之验</p></div>
      <div class="pt-side">
        <div class="pt-blk"><p class="blk-h">历元所值</p><ul class="jz-list">
          <li class="is-now" aria-current="step"><b>${esc(monthName(curMo))}${esc(L.dayName)}</b>
            <i>去月首${esc(dn0 - curMo.startDayNo)}日</i>
            <p class="jz-ds">历元${esc(e.y)}年${esc(e.m)}月${esc(e.d)}日，其日${esc(daySexagenary(e.y, e.m, e.d))}，在${esc(ly)}岁${esc(monthName(curMo))}之内；
            是月月首${esc(ymd(fromDayNo(curMo.startDayNo)))}，${cn(curMo.days)}日。岁自${esc(ymd(zheng))}正月初一起，至${esc(ymd(chu))}除夕尽，
            合${esc(days)}日、${cn(st.months.length)}段，${esc(lm ? '闰' + LUNAR_MONTH_NAMES[lm - 1] + '月' : '无闰月')}。</p></li>
          <li><b>两界</b><i>立春在正月初一${esc(gap(st.firstDayNo, liDn))}</i>
            <p class="jz-ds">正月初一在${esc(ymd(zheng))}，立春在${esc(li.text)} ${esc(li.time)}，冬至在${esc(dzz.at)}。
            年之两界于此岁中不相合：内核年柱从立春之节，岁表从正月初一，本盘但纪其距，不辨其名。</p></li>
          <li><b>冬至为纲</b><i>${esc(monthName(dzMo))}含冬至</i>
            <p class="jz-ds">冬至${esc(dzz.at)}在${esc(monthName(dzMo))}之内，去月首${esc(dzz.dn - dzMo.startDayNo)}日。
            含冬至之月定为十一月，是定气排岁之纲；正、二、三之次由此顺数，闰月之名亦由此而得。</p></li>
        </ul><p class="note">岁表随历元之年而换，然一月之朔不改：同一历元必得同一表，表上不因起盘之法而异一画。</p></div>
        <div class="pt-blk"><p class="blk-h">推步之序</p><ul class="ss-jj">
          <li><b>一 定朔</b>朔者日月同经之辰，其刻之北京日即为月首。内核求朔分两口径：一九八五年以前从精密朔表取日，以后以级数解刻定日；两口径相接，一段月不假借表外之数。</li>
          <li><b>二 定气</b>中气者太阳黄经每三十度之一辰，自雨水至大寒十二气。内核以牛顿法解其交刻，时刻到分；交刻之北京日即归何月所函。</li>
          <li><b>三 立纲</b>含冬至之月为十一月，自十一月顺数至次年腊月，其中第一个正月即岁首。故岁长不是十二个整月之常数，而是两正月初一之日序差。</li>
          <li><b>四 置闰</b>两冬至之间得十三朔则置闰，闰在其间第一个无中气之月；得十二朔则不闰。一年不置二闰，闰月不别立月号，挂在本月之后。</li>
        </ul></div>
        <div class="pt-blk"><p class="blk-h">前后十年之闰</p><ul class="jz-list">
          ${nearLi.map((x) => `<li${x.y === ly ? ' class="is-now" aria-current="step"' : ''}><b>${x.y}</b><i>${x.lm ? '闰' + LUNAR_MONTH_NAMES[x.lm - 1] + '月' : '无闰月'}，${x.d}日</i></li>`).join('')}
        </ul><p class="note">十一年之闰月与岁长皆当场取于内核，逐年可观：十三段之年必三百八十四日前后，十二段之年必三百五十四日前后。</p></div>
        <div class="pt-blk"><p class="blk-h">校记</p><ul class="ss-jj">
          <li><b>平定两路</b>底本五组之数出平气平朔，内核出定朔定气，两路相较：气盈${esc(cmp6(B.气盈, K.气盈))}，朔虚${esc(cmp6(B.朔虚, K.朔虚))}，岁闰${esc(cmp6(B.岁闰, K.岁闰))}。
            皆不足千分之一日，然一岁之差积至一章则可见，表四十章之日数是也。</li>
          <li><b>章法十章</b>${LL_MEAS.起}至${LL_MEAS.尽}凡${cn(LL_MEAS.年)}年，内核排月得${LL_MEAS.月段}段，分作十章，每章二百三十五月、七闰，与底本「十有九嵗七闰」逐章相校而合。
            章内日数或${dSet.map(cn).join('或')}，合计${zhangSum}日。</li>
          <li><b>闰前闰后之验</b>${LL_MEAS.起}至${LL_MEAS.尽}凡${cn(LL_MEAS.年)}年，其中闰年${cn(LL_MEAS.闰年)}：闰前一月之中气恰在晦日者${cn(LL_MEAS.闰前在晦)}，不在者${cn(LL_MEAS.闰前不合)}；
            闰后一月之中气恰在朔日者${cn(LL_MEAS.闰后在朔)}，不在者${cn(LL_MEAS.闰后不合)}。底本此律出平朔之时，定朔之后月有长短、气有先后，故不必定合；
            本盘照实记数，不为之弥缝，亦不删其律。</li>
          <li><b>例外${cn(LL_YI.length)}段</b>${LL_YI.map((x) => `${x.起}之${LUNAR_MONTH_NAMES[x.m - 1]}月（${x.why}${x.qi ? '，' + x.qi : ''}）`).join('、')}。
            此${cn(LL_YI.length)}段或无中气而不闰、或一月而函两中气，其故在置闰以两冬至为纲：十一月与正月既立，则纲外之月虽有馀日亦不得置闰，
            内核守此，一段不闰。底本但言「中气以着时应闰」，未尝别立救闰之法，此段之异遂不可掩。</li>
          <li><b>岁表之验</b>本盘当场排岁，先自校四事：月段相连不断，岁长等于次年初一减本年初一，月号不逾十二且月首不逾岁界，冬至必在十一月之内。一处不合即不出盘。
            内核于岁尾归正月一节曾有未定之处，今依「第二个正月属次年」之则定之，${cn(LL_MEAS.年)}年逐年普查无越界之月。</li>
          <li><b>取数之止</b>此盘只取朔、中气、月之长短与置闰四事，并日柱干支一日之数。底本此篇于朔晦弦望之下别系禁避之文，
            一字不入抽取、一字不入引文；文末所引十一段，皆是定名、置闰与章法之数。</li>
        </ul></div>
        <div class="pt-blk"><p class="blk-h">读盘一节</p><p class="note">四表各查一事：历日对照查某月初一是公历几日、日柱何干支、其月含何节含何气；
        中气与朔查每气离前后朔几日，在朔在晦者提白；闰余之数查底本平定之数与实测之差；章法之验查十九年一章在实测里是否立得住。
        历元只提白一行，四表皆不以历元而改一画。读法是先看历元提白之月，回表一得其月首，再回表二数其去前朔几日；
        闰年则就表一看无中气之段，就表二寻闰前闰后两格描框之处，两格不合之年即在校记与例外之数里，盘上不为之内补。</p></div>
      </div>
      <div class="pt-blk ss-figs"><p class="blk-h">底本原文</p>${['liShuo', 'liXian', 'liWang', 'liHui', 'liLunYue', 'liQiYing', 'liHanZhi', 'liZhangFa', 'liQiRun', 'liJianZi', 'liYueJian'].map(citeFig).join('')}</div>
    </div>`,
    read: [['农历', `${L.monthName}${L.dayName}`],
      ['岁首', `${ymd(zheng)} 正月初一`],
      ['岁尾', `${ymd(chu)} 除夕`],
      ['岁长', `${days}日 ${st.months.length}段`],
      ['置闰', lm ? `闰${LUNAR_MONTH_NAMES[lm - 1]}月` : '本年无闰月'],
      ['大月小月', `大${big} 小${st.months.length - big}`],
      ['中气', `岁内${qiIn.length}气，冬至在${monthName(dzMo)}去月首${dzz.dn - dzMo.startDayNo}日`],
      ['立春之距', `距正月初一${Math.abs(liDn - st.firstDayNo)}日，${gap(st.firstDayNo, liDn)}`],
      ['底本之数', `岁实${dec6(B.岁实)} 朔实${dec6(B.朔实)} 岁闰${dec6(B.岁闰)}`],
      ['内核实测', `岁实${dec6(K.岁实)} 朔实${dec6(K.朔实)} 岁闰${dec6(K.岁闰)}`],
      ['章法之验', `十章皆235月7闰，合计${zhangSum}日`],
      ['闰前闰后', `凡闰年${LL_MEAS.闰年}：在晦${LL_MEAS.闰前在晦}、不合${LL_MEAS.闰前不合}；在朔${LL_MEAS.闰后在朔}、不合${LL_MEAS.闰后不合}`],
      ['例外', `${LL_YI.length}段，皆纲外之月，具于校记`],
      ['取数之止', '只取朔、中气、月之长短、置闰与日柱干支；底本禁避之文不入抽取、不入引文']],
    src: [],
  };
}

/* ══════ 第二十五盘：毕法赋一百法判据盘 ══════ */
/* 内核把《毕法赋》一百法中可结构化的件逐条检出，此盘只把「检到哪一条」画成方阵：
 * 条名七言、百条七百字，不上盘；件之所依之类以小字记在格内，件句与逐条古籍出处归算法台。 */
const BF_DAI = 56;   /* 须占人本命一条：本命不在此盘历元之内，故恒不检，非漏判 */

function bifaBoard(e) {
  const q = sixRenChart(ke(e));
  const d = sixRenBifaOf(q);
  /* 盘面自校：目录不周、卷次不分、检出之条越过不判之目或落进表外之类，皆不出盘。 */
  if (d.err) throw new Error(d.err);
  if (d.目录.length !== 100 || d.目录.some((x, i) => x[0] !== i + 1)) throw new Error('内核目录之序不周');
  if (d.目录.filter((x) => x[2] === '上').length !== 50 || d.目录[50][2] !== '下') throw new Error('内核目录卷次不分上下');
  if (BF_BIAN.缺.join() !== '52' || BF_BIAN.重.join() !== '53' || BF_BIAN.无第.join() !== '100') throw new Error('底本两通编号之缺重不复预期');
  if (BF_QUE.join() !== '93,97,98,99,100' || BF_YI.length !== 15 || BF_YW.length !== 5 || BF_KN.length !== 4) throw new Error('不判之条、依类与校勘之数不周');
  const hits = d.判据;
  const at = Object.fromEntries(hits.map((x) => [x.序, x]));
  if (hits.some((x) => x.序 < 1 || x.序 > 100) || new Set(hits.map((x) => x.序)).size !== hits.length) throw new Error('检出之条越界或重出');
  if (hits.some((x) => BF_QUE.includes(x.序) || !BF_YI.includes(x.依))) throw new Error('不判之条被检出，或检出之条落进表外之类');
  if (hits.some((x) => x.卷 !== d.目录[x.序 - 1][2])) throw new Error('检出之条与其卷次不合');
  if (at[BF_DAI]) throw new Error('待本命之条在历元盘上被检出');
  const cols = ['一', '二', '三', '四', '五', '六', '七', '八', '九', '十'].map((t) => ({ t }));
  const rows = Array.from({ length: 10 }, (_, i) => {
    const seg = hits.filter((x) => x.序 > i * 10 && x.序 <= i * 10 + 10);
    return {
      k: cn(i * 10 + 10), i: i < 5 ? '上卷' : '下卷', on: !!seg.length,
      cs: Array.from({ length: 10 }, (_, j) => {
        const no = i * 10 + j + 1, x = at[no];
        return { t: String(no), s: x ? x.依 : '', on: !!x, que: BF_QUE.includes(no), dim: no === BF_DAI };
      }),
    };
  });
  const yi = BF_YI.map((y) => ({ y, n: hits.filter((x) => x.依 === y).length }));
  const shang = hits.filter((x) => x.卷 === '上').length, xia = hits.length - shang;
  const figs = ['bfTitle', 'bfOpen', 'bfGap', 'bfEnd', 'bfZhu51', 'bfZhu52', 'bfV12', 'bfZhu100'];
  return {
    board: `<div class="ss-bd">
      <div class="ss-sec bf-mx"><p class="ss-tt">毕法赋一百法：行首记其满十之数，列为个位，一格一法</p>
        ${ssTable('十位 个位', cols, rows,
          `一百法方阵：行是十位、列是个位，一格一法，自第一法尽第一百法；今盘当场检得其件者${cn(hits.length)}条，提白并在格下记其所依之类`)}
        <p class="ss-sub">上卷五十法出《六壬大全》卷十一，下卷五十法出卷十二，行首小字标其卷次。
        格内数字是此法之次，格下小字是内核检出其件时所据之面。此盘不问条名，条名与注文在底本原文与阅读面。</p></div>
      <p class="pt-key"><span class="kb">提白</span>今盘检得其件之法<i></i><span class="kb">提白行首</span>其旬之内有检得者<i></i>
      <span class="kb">虚线</span>内核不判之五条（九十三、九十七、九十八、九十九、一百）<i></i>
      <span class="kb">淡墨</span>第五十六法须待占人本命，历元不携本命，故恒不检<i></i>余格仍是底本全文之次，不因历元而废一字</p>
      <div class="pt-side">
        <div class="pt-blk"><p class="blk-h">今盘所检</p>
          <p class="jz-ds">共${cn(hits.length)}条：上卷${cn(shang)}条、下卷${cn(xia)}条。其序为${hits.map((x) => cn(x.序)).join('、')}。</p>
          <p class="note">条次记在方阵的白格里，件句与逐条出处在算法台此条规则之下。</p></div>
        <div class="pt-blk"><p class="blk-h">依类之目</p><ul class="ss-que">
          ${yi.map((x) => `<li${x.n ? ' class="is-hit"' : ''}><b>${esc(x.y)}</b>${x.n ? cn(x.n) : ''}</li>`).join('')}
        </ul><p class="note">内核按件之所依归类：或据四课之上神，或据三传之次序，或据干上支上、天将乘临、旬空禄马、遁丁生克、刑害神煞、本命行年、阴阳长生之数，通例殿后。
        类名只说此件据课式哪一面而立，不涉判语；提白之类为今盘所值。</p></div>
        <div class="pt-blk"><p class="blk-h">校记：底本自异、底本与内核相异之处</p><ul class="ss-jj">
          <li><b>编号之缺</b>正文自「第五十一法」径书「第五十三法」，五十二不见于编号而五十三两见，条名之次则百条不缺不重；
            注文有「罡塞鬼户任谋为第五二」，与「魁度天门关隔定第五一」「两蛇夹墓凶难免第五三」相对，
            故知失在编号不在条次。本盘按实次记数，与内核目录同一序。</li>
          <li><b>注文之式</b>注文百条之头皆作「条名加编号」，其编号作「五一」「九七」之省；独第一百「已灾凶逃返无疑」作「一百」而无「第」字。
            抽取因此兼认两式，百头不缺其一。</li>
          <li><b>两通异文</b>正文与注文条名一字之异共${BF_YW.length}处：${BF_YW.map((x) => `${cn(x.no)}「${esc(x.z)}」作「${esc(x.n)}」`).join('、')}。
            两通皆存其字，不择一、不改一字。</li>
          <li><b>内核之字</b>自研内核目录与底本正文小异共${BF_KN.length}处：${BF_KN.map((x) => `${cn(x.no)}底本作「${esc(x.z)}」、内核作「${esc(x.k)}」`).join('、')}。
            内核成在底本既刊之后，所据别本，此处只记其异，不改其文。</li>
          <li><b>取数之止</b>此盘只取内核所出之法次与其依类两类结构量；条名、注文、件句一字不上盘，判语之面亦不去读。</li>
        </ul></div>
        <div class="pt-blk"><p class="blk-h">读盘一节</p><p class="note">此盘是一部书的目录，加一副课的落点：一百法各就其位，历元起课之后，
          内核把其中可凭盘面结构检出的件逐条比出，比中哪一条、哪一格便提白，比中的面记在格下。
          不判之五条不是缺数，是原文自陈方法之限，虚线框只把这道界限画出来；五十六法须待本命，本命须由问句显式给出，历元里没有它。
          行、列之数不因历元而变，变的只有白格之多寡与其所在。</p></div>
        <div class="pt-blk"><p class="blk-h">判定之覆与缺</p>
          <details class="verbatim"><summary>内核自述判定之覆盖与缺口原文，其中符号未改</summary>
            <div class="verbatim-body">${esc(d.判定覆盖)}\n\n${esc(d.缺口)}</div></details></div>
      </div>
      <div class="pt-blk ss-figs"><p class="blk-h">底本原文</p>${figs.map(citeFig).join('')}</div>
    </div>`,
    read: [['历元', `日${q.干支.日.join('')}、时${q.干支.时}。六壬起课只凭日辰与时辰，年月二柱不入此盘。`],
      ['起课', `${q.月将.name}加${q.干支.时}，三传${q.三传.map((c) => c.支).join('、')}，旬空${q.旬空.join('、')}`],
      ['检得之法', `${cn(hits.length)}条：${hits.map((x) => `${cn(x.序)}（${x.依}）`).join('、')}`],
      ['依类所值', yi.filter((x) => x.n).map((x) => `${x.y}${cn(x.n)}`).join('、') || '一概未检'],
      ['不判之条', '九十三、九十七、九十八、九十九、一百，原文自陈方法之限，内核只列目录'],
      ['待本命', '五十六法须占人本命与干上墓神同支，历元不携本命，故恒不检'],
      ['底本编号', '正文编号缺五十二、五十三两见；注文编号不缺，唯第一百之头无「第」字'],
      ['文字之异', `两通条名异文${BF_YW.length}处、内核与底本小异${BF_KN.length}处，具于校记`],
      ['取数之止', '盘上只取法次与依类；条名、注文、件句不上盘，判语之面不去读']],
    src: [q.口径],
  };
}

/* 一盘一条构造规则：feat 是在算法台的登记号，与规则的键一一对应，不许多不许缺。
 * epoch 只在不依历元的图上标 false：数图尽出底本数表与内核爻表，历元改不动它。 */
export const BOARDS = [
  {
    id: 'qimen', name: '奇门时家式盘', grp: '奇门式盘', feat: 'mystic-gates-hour',
    lead: '九宫之上叠四盘：八神、九星、八门、天地盘干。局数、旬首与值符值使，皆由内核就历元推步而得。',
    build: qimenBoard,
  },
  {
    id: 'qimen-day', name: '奇门日家式盘', grp: '奇门式盘', feat: 'mystic-gates-day',
    lead: '六十日一局、一百八十日三元：定元取甲子日数一派，值符随日干、值使按日干旬内位次数九宫。',
    build: qimenDayBoard,
  },
  {
    id: 'qimen-ke', name: '奇门刻家式盘', grp: '奇门式盘', feat: 'mystic-gates-quarter',
    lead: '一时辰十刻，刻局递迁：初刻之局恒等于本时辰的时家局，此后阳遁一加、阴遁一减，八门顺逆随刻干之阴阳。',
    build: qimenKeBoard,
  },
  {
    id: 'qimen-ym', name: '奇门年月式盘', grp: '奇门式盘', feat: 'mystic-gates-year-month',
    lead: '年家一年一局、月家一月一局，一律阴遁：同一套排盘之法，年取年柱、月取月柱，两盘并置看其递迁。',
    build: qimenYmBoard,
  },
  {
    id: 'qimen-fly', name: '奇门飞盘式盘', grp: '奇门式盘', feat: 'mystic-gates-flying',
    lead: '转盘之外另有一派：九星按洛书数序逐宫飞布，神盘用九神而非八神，地盘中五保留不寄坤二。',
    build: qimenFlyBoard,
  },
  {
    id: 'qimen-mirror', name: '奇门宝鉴日奇', grp: '奇门式盘', feat: 'mystic-gates-mirror',
    lead: '以日支定局的一种日奇门：原文只给定局、九星、八门三事，故盘上只画此三行，原文未载者一概不补。',
    build: qimenMirrorBoard,
  },
  {
    id: 'keying', name: '奇门十干克应八十一格', grp: '奇门式盘', feat: 'mystic-gates-patterns',
    lead: '九干相加八十一格，一格一名：格内上行为底本《奇门宝鉴》「混合百神」之名，下行为自研内核之名；甲十七格依其自注寄戊。此盘只列名目，不取断语。',
    build: gyBoard,
  },
  {
    id: 'feixing', name: '玄空紫白盘', grp: '堪舆方位', feat: 'flying-stars',
    lead: '年、月、日、时四张九宫盘并置：同出一套飞宫之法，只因入中之星与顺逆不同而成四盘。',
    build: starsBoard,
  },
  {
    id: 'bazhai', name: '八宅游年盘', grp: '堪舆方位', feat: 'eight-mansions',
    lead: '一环八方：命卦定位，游年九星布于八方。两种命卦取法各得其一，故并列于盘侧而不强行统一。',
    build: bazhaiBoard,
  },
  {
    id: 'liuren', name: '六壬天地盘', grp: '六壬课式', feat: 'six-ren',
    lead: '地盘十二支定位不动，天盘以月将加时旋转，外环十二天将随天盘之支。四课与三传即从此盘上取出。',
    build: liurenBoard,
  },
  {
    id: 'bifa', name: '毕法赋一百法判据盘', grp: '六壬课式', feat: 'six-ren-bifa',
    lead: '《毕法赋》一百法排成十行十列：行首记其满十之数、列为个位，一格一法。内核就历元之课当场检出可结构之件，'
      + '检中哪一条、哪一格便提白，格下小字记其所依之类。条名与注文不上盘；正文与注文两套编号的出入、两通条名的异文、内核与底本的一字之差，一并记在校记。',
    build: bifaBoard,
  },
  {
    id: 'ziwei', name: '紫微十二宫盘', grp: '紫微安星', feat: 'purple-star',
    lead: '以地支定十二宫之位，安星规则把诸星派入各宫；生年四化与大限起数一并落格。',
    build: ziweiBoard,
  },
  {
    id: 'sihua', name: '紫微十干四化与禄存', grp: '紫微安星', feat: 'transformations',
    lead: '十句七言把十干各约四颗星，五句再把禄存派入十二支，擎羊陀罗随禄之前后一辰。表上七行十列之星与支，皆自底本诀中逐句解出，再与历元安星当场相校；诀下诸论一字不取。',
    build: sihuaBoard,
  },
  {
    id: 'liuyao', name: '六爻纳甲盘', grp: '易与卦变', feat: 'six-lines',
    lead: '一爻一行：爻画、纳甲干支、六亲、六神、世应与动变。京房八宫之序与伏飞之神俱出内核。',
    build: liuyaoBoard,
  },
  {
    id: 'meihua', name: '梅花体用互变盘', grp: '易与卦变', feat: 'plum-blossom',
    lead: '年月日时之数除八除六，定上卦、下卦与动爻；本卦之中间四爻为互卦，动爻一反为变卦。三柱并列，体用与卦气同出此刻的历元。',
    build: plumBoard,
  },
  {
    id: 'shengwang', name: '五行生旺墓绝盘', grp: '易与卦变', feat: 'six-lines-strength',
    lead: '长生至养十二位依次顺行，五行各成一重；月建与日辰所临的两列，是历元当场推得的读数。底本只用生旺墓绝四位，三合会局与四时旺相休囚死另成两路旁证，一字不合即不出盘。',
    build: sheng12Board,
  },
  {
    id: 'hetu', name: '河图洛书', grp: '易与卦变', epoch: false,
    lead: '一部数本原，两幅数图：河图以五组十二数定五行生成，洛书以九数布九宫而五居中央。相生相尅之序、纵横斜十五，都就此盘上的数当场相加。',
    build: hetuBoard,
  },
  {
    id: 'bagua', name: '先后天八卦方位', grp: '易与卦变', epoch: false,
    lead: '同一副九宫，两副卦名。方位与配数各走一条路，落到同一格才落笔；加爻之次自太极而至八卦，爻画出内核爻表。',
    build: baguaBoard,
  },
  {
    id: 'fenye', name: '十二宫分野', grp: '历法与天文',
    lead: '外环二十八宿以古度长短不齐，内环十二国分野以起讫度宽窄不一。白针所指是内核当场算出的今日日躔，底本自载的三种口径不合处一并列出。',
    build: fenyeBoard,
  },
  {
    id: 'jianchu', name: '建除十二值日环', grp: '历法与天文', feat: 'almanac',
    lead: '月建所在之支起建，顺行十二辰，得十二支各自的值星。日支逐日进一位、月建逐节进一位，故交节之日与前一日同值，即底本所谓的叠两值日。',
    build: jianchuBoard,
  },
  {
    id: 'sizhu', name: '四柱干支盘', grp: '干支与子平', feat: 'four-pillars', gender: 1,
    lead: '年月日时四柱，各系支藏人元、纳音与旬空；月令之下何干用事、大运十年一易，同出一历元。',
    build: sizhuBoard,
  },
  {
    id: 'shensha', name: '神煞查法表', grp: '干支与子平', feat: 'symbolic-stars',
    lead: '贵人文昌、驿马华盖，古人查之有表。三书所见的查法在此排成五表：以干查者八事、以三合局查者七事、以月支与年支查者七事、四时天喜两派出入一说。'
      + '历元四柱的干支落在哪一格，那一格便提白，此外不别出一语；底本只有例而无全表者，明记为阙，不补数。',
    build: shenshaBoard,
  },
  {
    id: 'jiazi-ge', name: '六十甲子日柱八格', grp: '干支与子平', feat: 'symbolic-stars',
    lead: '六十个日柱排回它自己的骨架：六旬为行、十干为列，一格一日。底本明列的八格之日注在本字之下，'
      + '历元日柱落在哪一格，那一格便提白。旬空写在行首、干禄写在列首，两行相遇之处就是十恶大败十日，不必另记。'
      + '此盘只画结构，不论宜忌。',
    build: jzBoard,
  },
  {
    id: 'quge', name: '月令十二支取格表', grp: '干支与子平', feat: 'chart-patterns',
    lead: '十二月建为行、十干为列，百二十格排成一张取格之表：本格所据何气、禄刃劫何位，一格可见。'
      + '表下又附两张底本原表：人元司事逐月轮值之日数、十干禄刃劫三位。'
      + '每一格先按底本取格之则自立一算，再与内核皆不透时的取格逐格相较，一百二十格两路全同方才落笔；'
      + '历元所值的那一格提白描框。格名之外，成败、喜忌一类的判语面上不上盘。',
    build: qugeBoard,
  },
  {
    id: 'lunli', name: '定朔定气历日对照', grp: '历法与天文', feat: 'lunisolar-convert',
    lead: '一年之月排成四表：历日对照查每月初一是公历几日、其日何干支、其月含何节含何气；'
      + '中气与朔查每气离前后朔几日、何气在朔、何气在晦；闰余之数把底本平气平朔的五组之数与内核定朔定气的实测并立一处；'
      + '章法之验把十九年一章摊在逐年排月上，看二百三十五月七闰立得住立不住。'
      + '底本之文但引定名、置闰与章法之数，他类一字不取。',
    build: lifariBoard,
  },
];
export const boardById = (id) => BOARDS.find((b) => b.id === id);
