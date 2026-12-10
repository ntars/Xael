/**
 * src/core/taiyi-bamen/index.js —— 黄帝太乙八门入式（§26 反推）
 *
 * 规则 ID：08-taiyi-001（阳卦顺行 / 阴卦逆行起式）
 * 原句：《黄帝太乙八门入式诀》「阳卦顺行门则逆干：甲子甲辰常起一，甲寅甲戌三宫出，甲申六宫甲午八，得之顺行无不吉。」
 *       「阴卦逆行门则顺干：甲子甲辰离九宫，甲寅甲戌兑七首，甲申四宫甲午二，从九至一名逆行。」
 * 抽取：
 *   · 以日干入式。五个「甲」日（甲子/甲戌/甲申/甲午/甲辰）各有固定起始宫：
 *     阳卦（顺行）：甲子·甲辰→1 宫（坎），甲寅·甲戌→3 宫（震），甲申→6 宫（乾），甲午→8 宫（艮）；
 *     阴卦（逆行）：甲子·甲辰→9 宫（离），甲寅·甲戌→7 宫（兑），甲申→4 宫（巽），甲午→2 宫（坤）。
 *   · 非甲日：干序推进，阳日顺行、阴日逆行，逐宫落八门。
 *   · 洛书九宫配八门：1坎休 / 8艮伤 / 3震生 / 4巽杜 / 5中 / 6乾开 / 2坤死 / 7兑惊 / 9离景。
 *   · 三奇合门：所落门若值三奇（乙丙丁）则吉（「合乙丙丁便是吉，门值三奇宜出行」）。
 * 证据档：B（道藏洞玄部原文入式歌，宫位与顺逆皆明文；具体「合三奇」的逐日配干需互参，列 B）
 */
import { GAN, ZHI, SEXAGENARY } from '../common/constants.js';

/** 洛书九宫 → 八门 + 八卦（5 中宫不立门） */
export const GONG_DOOR = {
  1: { door: '休', gua: '坎' },
  2: { door: '死', gua: '坤' },
  3: { door: '生', gua: '震' },
  4: { door: '杜', gua: '巽' },
  5: { door: null, gua: '中' },
  6: { door: '开', gua: '乾' },
  7: { door: '惊', gua: '兑' },
  8: { door: '伤', gua: '艮' },
  9: { door: '景', gua: '离' },
};

/** 八门 → 宫位（反向） */
export const DOOR_GONG = Object.fromEntries(
  Object.entries(GONG_DOOR).map(([g, v]) => [v.door, Number(g)]).filter(([d]) => d)
);

/** 三奇（乙丙丁） */
export const SAN_QI = ['乙', '丙', '丁'];

/**
 * 五个「甲」日的起始宫（歌诀明文）。
 * 阳卦顺行：甲子/甲辰→1，甲寅/甲戌→3，甲申→6，甲午→8。
 * 阴卦逆行：甲子/甲辰→9，甲寅/甲戌→7，甲申→4，甲午→2。
 */
const START_YANG = { 甲子: 1, 甲辰: 1, 甲寅: 3, 甲戌: 3, 甲申: 6, 甲午: 8 };
const START_YIN = { 甲子: 9, 甲辰: 9, 甲寅: 7, 甲戌: 7, 甲申: 4, 甲午: 2 };

/** 六十甲子序号（0-59） */
function gzIndex(gan, zhi) {
  const i = SEXAGENARY.findIndex(([g, z]) => g === gan && z === zhi);
  return i < 0 ? null : i;
}

/** 天干阴阳（0=阳,1=阴） */
function ganYin(gan) {
  const i = GAN.indexOf(gan);
  return i < 0 ? null : (i % 2 === 0 ? 0 : 1);
}

/** 九宫线性循环推进（1-9，顺 dir=+1 / 逆 dir=-1，1 与 9 相邻回卷） */
function advancePalace(p, dir, steps) {
  let cur = p;
  for (let k = 0; k < steps; k++) {
    cur = dir > 0 ? (cur % 9) + 1 : (cur <= 1 ? 9 : cur - 1);
  }
  return cur;
}

/**
 * 日干支 → 八门入式。
 * 口径（依歌诀）：以「甲日」定起始宫，本干从甲推进 steps = 干序(0-9)；甲日 steps=0 直接用起始宫。
 * 阳日顺行、阴日逆行；九宫按 1-9 线性回卷（中宫 5 不参与顺逆，落 5 记中宫不立门）。
 * @param {string} gan 日干（甲-癸）
 * @param {string} zhi 日支（子-亥）
 */
export function taiyiBamenChart(gan, zhi) {
  const yi = ganYin(gan);
  if (yi === null || !ZHI.includes(zhi)) return null;
  const yinYang = yi === 0 ? '阳' : '阴';
  const yin = yi === 1; // 阴卦逆行
  const startTable = yin ? START_YIN : START_YANG;
  // 起始宫：取本支对应的「甲支日」起始宫（甲子/甲辰/甲寅/甲戌/甲申/甲午），缺省甲支回退
  const start = startTable['甲' + zhi] ?? (yin ? 9 : 1);
  // 推进步数 = 干序（甲=0，乙=1，…癸=9）
  const steps = GAN.indexOf(gan);
  const dir = yin ? -1 : 1;
  const palace = advancePalace(start, dir, steps);
  const gd = GONG_DOOR[palace] || { door: null, gua: '中' };
  const sanQi = SAN_QI.includes(gan);
  // 路径：从起始宫逐步推到落宫（记录各宫门）
  const path = [start];
  let cur = start;
  for (let k = 0; k < steps; k++) {
    cur = advancePalace(cur, dir, 1);
    path.push(cur);
  }
  return {
    palace,
    door: gd.door,
    gua: gd.gua,
    sanQi,
    sanQiText: sanQi ? `门值${gan}（三奇），宜出行` : '门不值三奇',
    yinYang,
    start,
    path,
    pathDoors: path.map((p) => GONG_DOOR[p]?.door || '中'),
  };
}

export const taiyiBamen = {
  taiyiBamenChart,
  GONG_DOOR,
  DOOR_GONG,
  SAN_QI,
  START_YANG,
  START_YIN,
};
