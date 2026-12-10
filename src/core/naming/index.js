/**
 * src/core/naming/index.js —— 命名术（天干方位 + 五行五常 + 补缺 + 卦德配名 + 避讳）（§26 反推）
 *
 * 规则 ID：07C-naming-001（天干方位）
 * 原句：《三命通会》「是以东方甲乙、南方丙丁、西方庚辛、北方壬癸、中央戊己，五行之位也」（论十干名字之义）
 * 抽取：天干 → 方位（甲乙东木、丙丁南火、戊己中土、庚辛西金、壬癸北水）。
 * 规则 ID：07C-naming-002（五行五常）
 * 原句：《三命通会》「水者其性智、火者其性礼、木者其性仁、金者其性义、惟土主信」
 * 抽取：五行 → 五常（木仁/火礼/土信/金义/水智）。
 * 规则 ID：07C-naming-003（补缺起名）
 * 原句：《三命通会》五行生克 + 补不足（春木/夏火…）
 * 抽取：八字五行所缺 → 补该五行姓字（取该行字）。
 * 规则 ID：07C-naming-004（卦德配名）
 * 原句：卦德（仁智信义礼）配字义。
 * 抽取：卦 → 德 → 配字（乾健/坤顺/震动/巽入… → 名）。
 * 规则 ID：07C-naming-005（避讳）
 * 原句：避祖辈讳 + 五行相克避（缺 X 忌克 X）。
 * 抽取：避讳 = 祖辈用字 + 克缺行字。
 * 证据档：B（三命通会方位五常明文；具体配字需人定，列 B）
 */
import { STEMS } from '../common/constants.js';

/** 天干 → 方位（line 632） */
export const GAN_DIR = { 甲: '东', 乙: '东', 丙: '南', 丁: '南', 戊: '中', 己: '中', 庚: '西', 辛: '西', 壬: '北', 癸: '北' };
/** 天干 → 五行 */
export const GAN_WX = { 甲: '木', 乙: '木', 丙: '火', 丁: '火', 戊: '土', 己: '土', 庚: '金', 辛: '金', 壬: '水', 癸: '水' };

/** 五行 → 五常（line 1646） */
export const WX_WANG = { 木: '仁', 火: '礼', 土: '信', 金: '义', 水: '智' };
/** 五行 → 方位 */
export const WX_DIR = { 木: '东', 火: '南', 土: '中', 金: '西', 水: '北' };

/**
 * 补缺：八字五行计数 → 所缺五行。
 * @param {string} gan 八字四干
 * @param {string} zhi 八字四支
 * @returns {string[]} 缺的五行列表
 */
export function missingWx(gan, zhi) {
  const present = new Set();
  for (const g of gan) if (GAN_WX[g]) present.add(GAN_WX[g]);
  const ZHI_WX = { 子: '水', 丑: '土', 寅: '木', 卯: '木', 辰: '土', 巳: '火', 午: '火', 未: '土', 申: '金', 酉: '金', 戌: '土', 亥: '水' };
  for (const z of zhi) if (ZHI_WX[z]) present.add(ZHI_WX[z]);
  return ['木', '火', '土', '金', '水'].filter((w) => !present.has(w));
}

/** 卦 → 卦德（乾健坤顺… → 名意） */
export const GUA_DE = { 乾: '健（刚健进取）', 坤: '顺（柔顺承载）', 震: '动（奋起变革）', 巽: '入（谦逊渗透）', 坎: '险（智慧流动）', 离: '丽（文明附丽）', 艮: '止（笃定守成）', 兑: '悦（和悦沟通）' };
export function guaName(gua, baseChar = '') {
  const de = GUA_DE[gua];
  return { gua, 德: de, 建议: de ? `${de.split('（')[0]}字` : null };
}

/** 避讳：祖辈用字 + 克缺行字 */
export function biHui(ancestors, missing, selfWx) {
  const KE = { 木: '土', 火: '金', 土: '水', 金: '木', 水: '火' };
  const avoid = [...ancestors];
  // 缺某行忌用克该行之字
  for (const m of missing) avoid.push(`克「${m}」之字（${KE[m]}字）`);
  return avoid;
}

export const naming = { GAN_DIR, GAN_WX, WX_WANG, WX_DIR, missingWx, GUA_DE, guaName, biHui };
