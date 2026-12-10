/**
 * src/core/qimen-core/index.js —— 奇门遁甲起局（三元三候 + 八节配卦 + 值符值使）（§26 反推）
 *
 * 规则 ID：08-qimen-001（节气起局）
 * 原句：《奇门法窍》「冬至主坎、立春主艮、春分主震、立夏主巽、夏至主离、立秋主坤、秋分主兑、立冬主乾……
 *       冬至一七四、小寒二八五、大寒三九六、立春八五二、雨水九六三、惊蛰一七四、春分三九六、清明四一七、谷雨五二八、
 *       立夏四一七、小满五二八、芒种六三九，此为阳遁上中下三元三候起局之法也；
 *       夏至九三六、小暑八二五、大暑七一四、立秋二五八、处暑一四七、白露九三六、秋分七一四、寒露六九三、
 *       霜降五八二、立冬六九三、小雪五八二、大雪四七一，此阴遁……起局之法也。」
 * 抽取：
 *   · 八节（八节）配八卦（冬至坎/立春艮/春分震/立夏巽/夏至离/立秋坤/秋分兑/立冬乾）。
 *   · 二十四节气各分上中下三元（三候），每候配一个遁局（1-9 局），歌诀以三数字明列。
 *   · 冬至后（春）用阳遁顺行，夏至后（秋）用阴遁逆行。
 * 规则 ID：08-qimen-002（值符值使落宫）
 * 原句：《奇门法窍》「直符者系用时之旬甲乃六仪也……假如一局甲子旬直符在坎一宫则直使应在休门；
 *       占时得甲子时则甲子直符加甲干应到一宫，直使即在一宫；如乙丑时直符加乙应到九宫则直使应在二宫；
 *       丙寅时直符加丙应到八宫则直使应在三宫。是直使分顺逆随宫而行，直符随时干而行。」
 * 抽取：值符随时干（加时干落宫）、值使随宫（阳遁顺/阴遁逆逐宫行），门逐符行。
 * 证据档：B（道藏/易藏起局歌与值符值使条文皆明文；逐时排盘全图需互参，列 B）
 */

/** 八节 → 八卦 + 主宫（歌诀：冬至坎/立春艮/春分震/立夏巽/夏至离/立秋坤/秋分兑/立冬乾） */
export const JIE_GUA = {
  冬至: { gua: '坎', gong: 1, dun: '阳' },
  小寒: { gua: '坎', gong: 1, dun: '阳' },
  大寒: { gua: '坎', gong: 1, dun: '阳' },
  立春: { gua: '艮', gong: 8, dun: '阳' },
  雨水: { gua: '艮', gong: 8, dun: '阳' },
  惊蛰: { gua: '艮', gong: 8, dun: '元' === '元' ? 8 : 8 },
  春分: { gua: '震', gong: 3, dun: '阳' },
  清明: { gua: '震', gong: 3, dun: '阳' },
  谷雨: { gua: '震', gong: 3, dun: '阳' },
  立夏: { gua: '巽', gong: 4, dun: '阳' },
  小满: { gua: '巽', gong: 4, dun: '阳' },
  芒种: { gua: '巽', gong: 4, dun: '阳' },
  夏至: { gua: '离', gong: 9, dun: '阴' },
  小暑: { gua: '离', gong: 9, dun: '阴' },
  大暑: { gua: '离', gong: 9, dun: '阴' },
  立秋: { gua: '坤', gong: 2, dun: '阴' },
  处暑: { gua: '坤', gong: 2, dun: '阴' },
  白露: { gua: '坤', gong: 2, dun: '阴' },
  秋分: { gua: '兑', gong: 7, dun: '阴' },
  寒露: { gua: '兑', gong: 7, dun: '阴' },
  霜降: { gua: '兑', gong: 7, dun: '阴' },
  立冬: { gua: '乾', gong: 6, dun: '阴' },
  小雪: { gua: '乾', gong: 6, dun: '阴' },
  大雪: { gua: '乾', gong: 6, dun: '阴' },
};
// 修正惊蛰
JIE_GUA.惊蛰 = { gua: '艮', gong: 8, dun: '阳' };

/**
 * 三元三候起局表（歌诀明文，上中下三元各一局）。
 * 阳遁（冬至后春）：冬至 174 / 小寒 285 / 大寒 396 / 立春 852 / 雨水 963 / 惊蛰 174 /
 *   春分 396 / 清明 417 / 谷雨 528 / 立夏 417 / 小满 528 / 芒种 639。
 * 阴遁（夏至后秋）：夏至 936 / 小暑 825 / 大暑 714 / 立秋 258 / 处暑 147 / 白露 936 /
 *   秋分 714 / 寒露 693 / 霜降 582 / 立冬 693 / 小雪 582 / 大雪 471。
 * 三元序：上元 / 中元 / 下元 → 取三位数字的上/中/下。
 */
const QI_JU = {
  冬至: [1, 7, 4], 小寒: [2, 8, 5], 大寒: [3, 9, 6],
  立春: [8, 5, 2], 雨水: [9, 6, 3], 惊蛰: [1, 7, 4],
  春分: [3, 9, 6], 清明: [4, 1, 7], 谷雨: [5, 2, 8],
  立夏: [4, 1, 7], 小满: [5, 2, 8], 芒种: [6, 3, 9],
  夏至: [9, 3, 6], 小暑: [8, 2, 5], 大暑: [7, 1, 4],
  立秋: [2, 5, 8], 处暑: [1, 4, 7], 白露: [9, 3, 6],
  秋分: [7, 1, 4], 寒露: [6, 9, 3], 霜降: [5, 8, 2],
  立冬: [6, 9, 3], 小雪: [5, 8, 2], 大雪: [4, 7, 1],
};

/** 九宫 → 八门（值使落宫用） */
const GONG_DOOR = { 1: '休', 2: '死', 3: '生', 4: '杜', 5: null, 6: '开', 7: '惊', 8: '伤', 9: '景' };

/** 值使自休门起逐宫（阳遁顺/阴遁逆）：起宫=值符宫，推 steps 到落宫 */
function advancePalace(p, dir, steps) {
  let cur = p;
  for (let k = 0; k < steps; k++) cur = dir > 0 ? (cur % 9) + 1 : (cur <= 1 ? 9 : cur - 1);
  return cur;
}

/**
 * 节气 → 遁局。
 * @param {string} jie 节气名（24 节气之一）
 * @param {'上'|'中'|'下'}[number] yuan 三元序（0=上,1=中,2=下）
 * @returns {{dun:'阳'|'阴', ju:number, gua:string, gong:number}}
 */
export function qimenJuOf(jie, yuan = 0) {
  const info = JIE_GUA[jie];
  const arr = QI_JU[jie];
  if (!info || !arr) return null;
  return { dun: info.dun, ju: arr[yuan] ?? arr[0], gua: info.gua, gong: info.gong };
}

/**
 * 值符值使落宫（直符随时干而行、直使分顺逆随宫而行，门逐符行）。
 * 原句：甲子旬直符坎一（甲子戊，时甲→1）；乙丑时直符加乙→9，直使→2；丙寅时直符加丙→8，直使→3。
 * 口径：时支序 i（子0…亥11）→ 时干 = 甲(i) 推得（甲子旬甲乙丙丁…），
 *   阳遁时干落宫 = 顺仪逆奇序 戊1己2庚3辛4壬5癸6丁7丙8乙9（甲→戊→1）；
 *   阴遁时干落宫 = 逆仪顺奇序 戊9己8庚7辛6壬5癸4丁3丙2乙1（甲→戊→9）。
 *   直符落该宫；直使自该宫按遁序（阳顺/阴逆）推 1 步（门逐符行）。
 * @param {number} hourBranchIdx 时支序（0=子…11=亥）
 * @param {boolean} yang 是否阳遁
 * @returns {{hourGan:string, fuGong:number, fuDoor:string, shiGong:number, shiDoor:string}}
 */
export function zhiFuZhiShi(hourBranchIdx, yang = true) {
  const i = ((hourBranchIdx % 12) + 12) % 12;
  // 甲子旬：时支 i → 干序 i（甲0乙1丙2丁3戊4己5庚6辛7壬8癸9，回卷）
  const ganIdx = i % 10;
  const hourGan = '甲乙丙丁戊己庚辛壬癸'[ganIdx];
  // 时干落宫（阳遁顺仪逆奇 / 阴遁逆仪顺奇）：甲→戊位，余按 戊己庚辛壬癸丁丙乙 序
  const GAN_PALACE_YANG = { 甲: 1, 乙: 9, 丙: 8, 丁: 7, 戊: 1, 己: 2, 庚: 3, 辛: 4, 壬: 5, 癸: 6 };
  const GAN_PALACE_YIN = { 甲: 9, 乙: 1, 丙: 2, 丁: 3, 戊: 9, 己: 8, 庚: 7, 辛: 6, 壬: 5, 癸: 4 };
  const table = yang ? GAN_PALACE_YANG : GAN_PALACE_YIN;
  const fuGong = table[hourGan];
  const dir = yang ? 1 : -1;
  // 直使自值符起点宫（甲子旬坎一/休门）推 i 步（门逐符行，阳顺/阴逆）
  const base = yang ? 1 : 9; // 甲子旬值符起点（阳遁坎一/阴遁离九）
  const shiGong = advancePalace(base, dir, i);
  return {
    hourGan,
    fuGong, fuDoor: GONG_DOOR[fuGong] ?? null,
    shiGong, shiDoor: GONG_DOOR[shiGong] ?? null,
  };
}

export const qimenCore = { qimenJuOf, zhiFuZhiShi, JIE_GUA, QI_JU, GONG_DOOR };
