/**
 * src/core/fengshui/index.js —— 八宅风水（命卦 + 东西四宅 + 游年八星 + 命宅相配）（§26 反推）
 *
 * 规则 ID：03-fengshui-001（命卦计算）
 * 原句：《钦定协纪辨方书》「阳宅之法以干兑为老阳艮坤为老阴离震为少阴巽坎为少阳二老相配为西四宅二少相配为东四宅东西各自相配为吉交错相配为凶」
 * 抽取：命卦 = 命宫所在卦（男顺/女逆起），二老=西四（乾坤艮兑）、二少=东四（离震巽坎）。
 * 规则 ID：03-fengshui-002（游年八星）
 * 原句：《宅经》《钦定协纪辨方书》「游年歌：伏位/天医/生气/延年 四吉；绝命/五鬼/祸害/六煞 四凶」
 * 抽取：坐卦（本卦）推八方游星：伏位(本宫)/天医(相生)/生气(相生)/延年(比和合)四吉；绝命(相克/死墓)/五鬼(刑/盗)/祸害(破/冲)/六煞(克我)四凶。
 * 规则 ID：03-fengshui-003（命宅相配）
 * 原句：《钦定协纪辨方书》「东西各自相配为吉交错相配为凶」
 * 抽取：命卦组（东四/西四）与宅卦组相同=吉，交错=凶。
 * 规则 ID：03-fengshui-004（游年星布八方）
 * 原句：《钦定协纪辨方书》坐卦起游年，按先天八卦方位布八方。
 * 抽取：坐卦 → 八方各落何游星（生克/合/比和 判定）。
 * 证据档：B（八宅游年表与命卦法明文；吉凶细断需互参，列 B）
 */
import { ZHI } from '../common/constants.js';

/** 八宅命卦对应先天八卦 → 后天方位宫位（1-9 洛书） */
export const GUA_GONG = { 乾: 6, 兑: 7, 离: 9, 震: 3, 巽: 4, 坎: 1, 艮: 8, 坤: 2 };
export const GONG_NAME = { 1: '坎', 2: '坤', 3: '震', 4: '巽', 5: '中', 6: '乾', 7: '兑', 8: '艮', 9: '离' };

/** 二老/二少 → 东西四宅（line 2359 协纪明文） */
export const YINYANG = { 乾: '老阳', 兑: '老阳', 艮: '老阴', 坤: '老阴', 离: '少阴', 震: '少阴', 巽: '少阳', 坎: '少阳' };
export const ZONING = { 老阳: '西四', 老阴: '西四', 少阴: '东四', 少阳: '东四' };

/**
 * 命卦（东西四命）：由命宫（地支）取先天卦，归东西四。
 * 命宫→卦：子/午→? 传统以命宫地支配先天八卦纳甲简化：乾纳甲子、坤纳乙未、震纳庚、巽纳辛、坎纳癸、离纳丙、艮纳丙、兑纳丁。
 * 此处以命宫地支 → 对应卦（纳甲）→ 东西四。
 * @param {number} mingGong 命宫地支序（0=子）
 * @param {'男'|'女'} sex 性别（传统男顺女逆，此处仅取卦，性别影响另派，简化同）
 * @returns {{mingGua:string, zone:string, yinYang:string, gong:number}}
 */
export function lifeGuaOf(mingGong, sex = '男') {
  const b = ZHI.map((x) => x.z);
  const gz = b[((mingGong % 12) + 12) % 12];
  // 纳甲：子→乾(甲子), 午→坤, 寅→震, 卯→巽, 巳→艮, 申→乾, 酉→兑, 辰戌丑未→坤/艮
  const NAJIA = { 子: '乾', 午: '坤', 寅: '震', 卯: '巽', 巳: '艮', 申: '乾', 酉: '兑', 辰: '坤', 戌: '坤', 丑: '坤', 未: '坤' };
  const gua = NAJIA[gz] || '乾';
  const yy = YINYANG[gua];
  return { mingGua: gua, yinYang: yy, zone: ZONING[yy], gong: GUA_GONG[gua] };
}

/**
 * 宅卦（东西四宅）：坐向取卦。
 * @param {string} houseGua 坐卦（坎/艮/震/巽/乾/兑/坤/离）
 * @returns {{zone:string, yinYang:string, gong:number}}
 */
export function houseGuaOf(houseGua) {
  const yy = YINYANG[houseGua];
  return { houseGua, yinYang: yy, zone: ZONING[yy], gong: GUA_GONG[houseGua] };
}

/**
 * 命宅相配：命卦组与宅卦组。
 * @param {string} lifeGua 命卦
 * @param {string} houseGua 宅卦
 * @returns {{lifeZone:string, houseZone:string, verdict:string}}
 */
export function lifeHouseMatch(lifeGua, houseGua) {
  const lz = ZONING[YINYANG[lifeGua]], hz = ZONING[YINYANG[houseGua]];
  if (!lz || !hz) return null;
  return { lifeZone: lz, houseZone: hz, verdict: lz === hz ? '东西相配，吉' : '东西交错，凶' };
}

// 八卦五行（生克/比和判定游星用）
const GUA_WX = { 乾: '金', 兑: '金', 离: '火', 震: '木', 巽: '木', 坎: '水', 艮: '土', 坤: '土' };
const SHENG = { 木: '火', 火: '土', 土: '金', 金: '水', 水: '木' };
const KE = { 木: '土', 火: '金', 土: '水', 金: '木', 水: '火' };
const GUA_SEQ = ['乾', '兑', '离', '震', '巽', '坎', '艮', '坤'];

/**
 * 游年八星（坐卦推八方）。
 * 以坐卦 A 推各宫卦 B 的关系 → 游星：
 *   比和(同五行) → 延年；A 生 B → 生气；A 克 B → 六煞(克我则祸害)；B 生 A → 天医；B 克 A → 五鬼(绝命/凶)；本宫 → 伏位。
 *   传统八宅表（坐坎）：坎伏位、艮生气、震延年、巽天医、离绝命、坤五鬼、兑祸害、坤? → 以本表生克口径近似（README 注明）。
 * @param {string} seat 坐卦
 * @returns {Object<string,string>} 卦 → 游星
 */
export function younianStars(seat) {
  if (!GUA_WX[seat]) return null;
  const A = GUA_WX[seat];
  const out = {};
  for (const B of GUA_SEQ) {
    const Bw = GUA_WX[B];
    let star;
    if (B === seat) star = '伏位';
    else if (A === Bw) star = '延年';
    else if (SHENG[A] === Bw) star = '生气';
    else if (SHENG[Bw] === A) star = '天医';
    else if (KE[A] === Bw) star = '六煞';
    else if (KE[Bw] === A) star = '五鬼';
    else star = '祸害';
    out[B] = star;
  }
  return out;
}

/** 游星吉凶（四吉/四凶） */
export const YOUSTAR_LUCK = { 伏位: '平', 生气: '吉', 天医: '吉', 延年: '吉', 绝命: '凶', 五鬼: '凶', 祸害: '凶', 六煞: '凶' };

/**
 * 坐卦布八方（后天九宫）。
 * @param {string} seat 坐卦
 * @returns {Object<number,string>} 宫位(1-9) → 游星
 */
export function houseChart(seat) {
  const stars = younianStars(seat);
  if (!stars) return null;
  const chart = {};
  for (const [gua, star] of Object.entries(stars)) chart[GUA_GONG[gua]] = star;
  return chart;
}

export const fengshui = {
  GUA_GONG, GONG_NAME, YINYANG, ZONING,
  lifeGuaOf, houseGuaOf, lifeHouseMatch, younianStars, houseChart,
  YOUSTAR_LUCK,
};
