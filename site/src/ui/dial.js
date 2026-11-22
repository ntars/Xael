/* 仪表：封面唯一的图形，全部量由内核当场算出，不画一根没有出处的线。
 *
 * 外环＝回归年定气环。二十四气按内核节气表的真实交节时刻排在环上，
 *   所以冬至前后的格子明显比夏至前后的窄——这是一回归年里的真事，不需要编。
 * 内环＝朔望月龄环。白弧从真朔起算走到今天，望位在第十四又四分之三日处。
 * 白针＝历元在这一年里的位置；中心的六个数是内核的读数，每分钟随本机时钟重算。
 *
 * 环的骨架角度取自时间，不取自黄经：黄经只作为读数出现，两者不混用同一根轴。
 * 中宫＝太极八卦（与阵盘同一手共件）：两仪之转即此年之分，与白针同一读法；
 *   卦位依底本先天之学，随盘面之定轴而不随时刻。 */
import { solarToJdn } from '../../core/calendar/julian.js';
import { sunLon } from '../../core/calendar/astronomy.js';
import { solarTermsTable } from '../../core/calendar/solar-terms.js';
import { daySexagenary } from '../../core/calendar/sexagenary.js';
import { taiji } from './taiji.js';
import { moonAge, SYNODIC as SYN } from './moon.js';

const C = 200, R_YEAR = 168, R_TICK = 150, R_LBL = 186, R_MOON = 118;
const MAJOR = ['立春', '春分', '立夏', '夏至', '立秋', '秋分', '立冬', '冬至'];
const pad = (n) => String(n).padStart(2, '0');
const num = (v, fb) => (Number.isFinite(+v) ? +v : fb);

const stampOf = (t) => solarToJdn(t.y, t.m, t.d) * 1440 + num(t.hh, 12) * 60 + num(t.mm, 0);
const pt = (r, deg) => {
  const a = (deg - 90) * Math.PI / 180;
  return [(C + r * Math.cos(a)).toFixed(2), (C + r * Math.sin(a)).toFixed(2)];
};
/* 0 度在正上方（环的原点），顺时针 */
function arcPath(r, from, to) {
  const [x0, y0] = pt(r, from), [x1, y1] = pt(r, to);
  const large = to - from > 180 ? 1 : 0;
  return `M${x0} ${y0}A${r} ${r} 0 ${large} 1 ${x1} ${y1}`;
}

/* 历元所在的那个「年」：以立春为界，节气取前后三年表拼齐 */
function yearFrame(y, m, d, hh, mi) {
  const now = solarToJdn(y, m, d) * 1440 + hh * 60 + mi;
  const tabs = { [y - 1]: solarTermsTable(y - 1), [y]: solarTermsTable(y), [y + 1]: solarTermsTable(y + 1) };
  const lichun = (yy) => tabs[yy] && tabs[yy]['立春'];
  let a = lichun(y), b = lichun(y + 1);
  if (a && stampOf(a) > now) { a = lichun(y - 1); b = lichun(y); }
  if (!a || !b) return null;
  const s0 = stampOf(a), s1 = stampOf(b);
  const all = [];
  for (const yy of [y - 1, y, y + 1]) for (const k of Object.keys(tabs[yy] || {})) {
    const t = tabs[yy][k], s = stampOf(t);
    if (s >= s0 && s < s1) all.push({ name: k, s, t });
  }
  all.sort((p, q) => p.s - q.s);
  if (all.length < 24) return null;
  const span = s1 - s0;
  return { s0, s1, span, terms: all, frac: Math.min(1, Math.max(0, (now - s0) / span)), now };
}

/* 此刻所居与下一气：环上的提白、读数与重绘之凭都从这一处数，不各数各的。 */
function momentOf(fr) {
  return {
    cur: [...fr.terms].reverse().find((t) => t.s <= fr.now),
    nxt: fr.terms.find((t) => t.s > fr.now),
  };
}

function svgInner(fr, age, e) {
  const ang = (s) => (s - fr.s0) / fr.span * 360;
  const { cur, nxt } = momentOf(fr);
  const ticks = [], labels = [];
  for (const t of fr.terms) {
    const a = ang(t.s);
    const [x0, y0] = pt(R_TICK, a), [x1, y1] = pt(R_YEAR, a);
    const cls = t === cur ? 'tk tk-now' : t === nxt ? 'tk tk-nx' : MAJOR.includes(t.name) ? 'tk tk-maj' : 'tk';
    ticks.push(`<line class="${cls}" x1="${x0}" y1="${y0}" x2="${x1}" y2="${y1}"/>`);
    if (!MAJOR.includes(t.name)) continue;
    const [lx, ly] = pt(R_LBL, a);
    const anchor = a < 20 || a > 340 || (a > 160 && a < 200) ? 'middle' : a < 160 ? 'start' : 'end';
    const lcls = t === cur ? 'lb lb-now' : t === nxt ? 'lb lb-nx' : 'lb';
    labels.push(`<text class="${lcls}" x="${lx}" y="${(+ly + 4).toFixed(2)}" text-anchor="${anchor}">${t.name}</text>`);
  }
  /* 内环按朔望月分三十格：一格一日，望落在第十四格之后 */
  const jz = [];
  for (let i = 0; i < 30; i++) {
    const a = i * 12;
    const [x0, y0] = pt(R_MOON - (i % 5 ? 4 : 8), a), [x1, y1] = pt(R_MOON, a);
    jz.push(`<line class="jz${i === 15 ? ' tk-nx' : ''}" x1="${x0}" y1="${y0}" x2="${x1}" y2="${y1}"/>`);
  }
  const moonDeg = age ? Math.min(359.9, age.k / SYN * 360) : 0;
  const circ = (2 * Math.PI * R_YEAR).toFixed(1);
  const [mx, my] = pt(R_MOON, moonDeg);
  return `<circle class="ring" cx="${C}" cy="${C}" r="${R_YEAR}"/>
    <circle class="ring-in" cx="${C}" cy="${C}" r="${R_MOON}"/>
    <g class="fade">${ticks.join('')}${jz.join('')}</g>
    <path class="sweeparc" style="--circ:${circ}px" d="${arcPath(R_YEAR, 0, 359.9)}"/>
    ${age && moonDeg > 0.5 ? `<path class="arm" d="${arcPath(R_MOON, 0, moonDeg)}"/>` : ''}
    ${age && moonDeg > 0.5 ? `<circle class="arm-dot" cx="${mx}" cy="${my}" r="3"/>` : ''}
    ${taiji({ cx: C, cy: C, r: 40, yao0: 54, yaoStep: 10, yaoLen: 32, deg: fr.frac * 360 })}
    <g class="g-turn" style="--to:${(fr.frac * 360).toFixed(2)}deg">
      <line class="arm" x1="${C}" y1="${C - R_MOON - 10}" x2="${C}" y2="${C - R_YEAR + 18}"/>
      <circle class="arm-dot" cx="${C}" cy="${C - R_YEAR + 12}" r="4"/>
    </g>
    <g class="fade">${labels.join('')}</g>`;
}

function ariaText(fr, age, e) {
  const { cur, nxt } = momentOf(fr);
  const left = nxt ? Math.max(0, Math.round((nxt.s - fr.now) / 1440)) : null;
  return `${e.y}年${e.m}月${e.d}日历元，现居${cur ? cur.name : '节气区间之外'}`
    + `${nxt ? '，距' + nxt.name + '约' + left + '日' : ''}${age ? '，本月朔后第' + age.k + '日' : ''}。`;
}

function readoutMarkup(fr, age, e) {
  const jdn = solarToJdn(e.y, e.m, e.d);
  const { cur, nxt } = momentOf(fr);
  const cell = (k, v, em) => `<div class="ro"><p class="rk">${k}</p><p class="rv${em ? ' em' : ''}">${v}</p></div>`;
  const left = nxt ? Math.max(0, Math.round((nxt.s - fr.now) / 1440)) : null;
  const clock = `<div class="ro ro-live"><p class="rk">历元（本机此刻）</p>`
    + `<p class="rv" data-clock data-tick>${e.y}-${pad(e.m)}-${pad(e.d)} ${pad(e.h)}:${pad(e.mi)}</p></div>`;
  const rows = [
    clock,
    cell('干支纪日', daySexagenary(e.y, e.m, e.d), true),
    cell('太阳视黄经', `${sunLon(jdn).toFixed(3)}°`),
    cell('现居节气', cur ? cur.name : '节气表可依区间之外', true),
    cell('下一节气', nxt ? `${nxt.name}，约 ${left} 日之后` : '—'),
    age ? cell('月龄（真朔起算）', `${age.k} 日，本朔 ${age.date.y}-${pad(age.date.m)}-${pad(age.date.d)}`) : '',
  ];
  return `<div class="readout">${rows.join('')}</div>`;
}

/** 挂载仪表；epoch 为 {y,m,d,h,mi}。go 为「点开看大阵盘」的去处。返回卸载函数。 */
export function mountDial(box, epochOf, go) {
  /* 根子在这一条：整张画不是每分钟都该重铺一次。
   * 一分钟里环上的刻、气界、月弧都不动，动的只有读数那一个分钟位；
   * 所以画按签名换（针位到 0.01 度、所居之气、朔后之日一变才重铺），读数照每分钟换。
   * 外壳与画身都保住不重建，入场动画自然无从重播——is-still 只是补的一道保险。 */
  let sig = null;
  const paint = () => {
    const e = epochOf();
    let fr = null, age = null;
    try {
      fr = yearFrame(e.y, e.m, e.d, e.h, e.mi);
      age = moonAge(e.y, e.m, e.d);
    } catch { fr = null; }
    if (!fr) { box.innerHTML = '<p class="hint">该历元在内核节气表可依区间之外，仪表暂不推算。</p>'; sig = null; return; }
    const m = momentOf(fr);
    const sg = `${Math.round(fr.frac * 36000)}|${m.cur ? m.cur.name : ''}|${m.nxt ? m.nxt.name : ''}|${age ? age.k : ''}`;
    const svg = box.querySelector('.dial');
    if (!svg) {
      box.innerHTML = `<svg class="dial" viewBox="-52 -52 504 504" role="img" aria-label="${ariaText(fr, age, e)}">`
        + svgInner(fr, age, e) + '</svg>'
        + '<button class="dial-go" type="button">看下方大阵盘</button>'
        + readoutMarkup(fr, age, e);
    } else {
      if (sg !== sig) {
        svg.classList.add('is-still');
        svg.innerHTML = svgInner(fr, age, e);
        svg.setAttribute('aria-label', ariaText(fr, age, e));
      }
      const ro = box.querySelector('.readout');
      if (ro) ro.outerHTML = readoutMarkup(fr, age, e);
    }
    sig = sg;
  };
  const hit = (ev) => { if (ev.target.closest('.dial,.dial-go') && go) go(); };
  box.addEventListener('click', hit);
  paint();
  let minute = Math.floor(Date.now() / 60000);
  const timer = setInterval(() => {
    const m = Math.floor(Date.now() / 60000);
    if (m !== minute) { minute = m; paint(); }
  }, 15000);
  return () => { clearInterval(timer); box.removeEventListener('click', hit); };
}
