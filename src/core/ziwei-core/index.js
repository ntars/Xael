/**
 * src/core/ziwei-core/index.js —— 紫微斗数（安命身 + 紫微定位 + 十四主星 + 四化）（§26 反推）
 *
 * 规则 ID：05-ziwei-001（安命宫身宫）
 * 原句：《紫微斗数全书》「大抵人命俱从寅上起正月，顺数至本生月止，又自人生月起子时逆至本生时安命，
 *       顺至本生时安身。假如正月生子时就在寅宫安身命，丑时逆转丑安命，顺去卯安身。」
 * 抽取：命宫 = 寅 + (生月-1) - (生时支序)（逆数）；身宫 = 命宫起顺数至生时支序。
 * 规则 ID：05-ziwei-002（紫微定位）
 * 原句：《紫微斗数全书》「如甲生人安命在寅却起甲己之年丙为首……却是火局，酉宫起初一日，就从酉宫起紫微」
 * 抽取：年干纳音定五行局（甲己丙寅=火局…），生日数 → 起紫微（火局酉起初一日逆数至生日数）。
 * 规则 ID：05-ziwei-003（十四主星布宫）
 * 原句：《紫微斗数全书》「紫微天机逆行旁，隔一阳武天同当，又隔二位廉贞地，空三复见紫微郎；
 *       天府太阴与贪狼，巨门天相及天梁，七杀空三破军位，八星顺数细推详」
 * 抽取：紫微系（紫/机/日/武/同/廉）逆行布；天府系（府/阴/贪/巨/相/梁/杀/破）顺行布，由紫微宫位对照天府宫位。
 * 规则 ID：05-ziwei-004（四化）
 * 原句：《紫微斗数全书》四化表（甲廉贞化禄…癸破军化忌，传统甲廉乙机丙同丁阴戊贪己武庚阳辛巨壬梁癸破）。
 * 抽取：年干 → 四化星（化禄/化权/化科/化忌）。
 * 证据档：B（紫微斗数全书安星诀皆明文；紫微生日数起式表需互参全书，列 B）
 */
import { ZHI } from '../common/constants.js';

/** 十二宫位序（line 2359 安十二宫例，自命宫逆行） */
export const GONG = ['命宫', '兄弟', '妻妾', '子女', '财帛', '疾厄', '迁移', '奴仆', '官禄', '田宅', '福德', '父母'];

/** 年干 → 纳音五行局（line 2363 起五行寅例：甲己丙寅火/乙庚戊辰木/丙辛庚午土/丁壬壬申金/戊癸甲子水） */
const GAN_WUXING_JU = {
  甲: '火', 己: '火',
  乙: '木', 庚: '木',
  丙: '土', 辛: '土',
  丁: '金', 壬: '金',
  戊: '水', 癸: '水',
};

/** 五行局 → 起紫微的初日宫（line 2363 火局酉宫起初一日；其余局类推，初日宫 = 水1木2金3土4火5 对应） */
// 起紫微口诀：以「局数」定初日所在宫。传统：水局亥起初一、木局戌起初一、金局酉起初一、土局申起初一、火局未起初一（逆数）。
const JU_START_GONG = { 水: 12, 木: 11, 金: 10, 土: 9, 火: 8 }; // 地支序（子12? 用0-11 子0）

/** 四化表（年干 → 四化星；甲廉乙机丙同丁阴戊贪己武庚阳辛巨壬梁癸破） */
export const SIHUA = {
  甲: { 禄: '廉贞', 权: '破军', 科: '武曲', 忌: '太阳' },
  乙: { 禄: '天机', 权: '天梁', 科: '紫微', 忌: '太阴' },
  丙: { 禄: '天同', 权: '天同', 科: '天机', 忌: '廉贞' }, // 丙丁异派，此处取主流「丙同梁机廉」
  丁: { 禄: '太阴', 权: '巨门', 科: '天同', 忌: '天机' }, // 主流「丁阴巨同机」
  戊: { 禄: '贪狼', 权: '太阴', 科: '右弼', 忌: '天机' },
  己: { 禄: '武曲', 权: '贪狼', 科: '文曲', 忌: '天梁' },
  庚: { 禄: '太阳', 权: '武曲', 科: '太阴', 忌: '天同' },
  辛: { 禄: '巨门', 权: '太阳', 科: '文曲', 忌: '文昌' },
  壬: { 禄: '天梁', 权: '紫微', 科: '左辅', 忌: '武曲' },
  癸: { 禄: '破军', 权: '巨门', 科: '太阴', 忌: '贪狼' },
};

/**
 * 安命宫身宫（line 2359）。
 * @param {number} month 生月序（1-12，正月=1）
 * @param {string} hourZhi 生时支（子-亥）
 * @returns {{mingGong:number, shenGong:number}} 地支序（子=0…亥=11）
 */
export function anMingShen(month, hourZhi) {
  const m = ((month % 12) + 12) % 12; // 正月=0
  const h = ZHI.indexOf(hourZhi);
  if (h < 0) return null;
  // 寅(2)起正月顺数至生月 → 落宫 = (2 + (month-1)) % 12；再自该宫起子时逆数至生时 → 命宫
  const base = (2 + (m - 1 + 12) % 12) % 12; // 生月所在宫（寅起正月）
  const ming = (base - h + 24) % 12; // 逆数（子时=0步）
  const shen = (base + h) % 12;       // 顺数（子时=0步）→ 身宫
  return { mingGong: ming, shenGong: shen };
}

/**
 * 紫微定位（line 2363）。
 * @param {string} yearGan 年干
 * @param {number} day 生日数（1-30）
 * @returns {{wuXing:string, ju:number, ziweiGong:number}}
 */
export function ziweiPosition(yearGan, day) {
  const wuxing = GAN_WUXING_JU[yearGan];
  if (!wuxing) return null;
  const juNum = { 水: 1, 木: 2, 金: 3, 土: 4, 火: 5 }[wuxing];
  // 起紫微初日所在宫（line 2363「火局酉宫起初一日」；余局按五行顺次逆排：火酉/金申/土未/水午/木巳）
  const start = { 火: 10, 金: 9, 土: 8, 水: 6, 木: 5 }[wuxing];
  let g = start;
  let d = day;
  // 逆数：每 juNum 日退一宫，直到不足 juNum
  while (d > juNum) { d -= juNum; g = (g - 1 + 12) % 12; }
  if (d > juNum) g = (g - 1 + 12) % 12; // 余数 > 局数 再退一（传统余数起式表）
  return { wuxing, ju: juNum, ziweiGong: g };
}

/**
 * 十四主星布宫（line 2379）。
 * 紫微系逆行（固定间隔）：紫微(0)、天机(逆1)、[空]、太阳(逆3)、武曲(逆4)、天同(逆5)、[空]、[空]、廉贞(逆8)
 * 天府系顺行：由紫微宫位对照天府宫位（紫天府对照表），再 府(0)/阴(顺1)/贪(顺2)/巨(顺3)/相(顺4)/梁(顺5)/杀(顺6)/[空]、[空]、[空]、破(顺10)
 * @param {number} ziweiGong 紫微所在宫（0-11）
 * @returns {Object<string,number>} 星 → 宫
 */
export function anFourteenStars(ziweiGong) {
  const stars = {};
  // 紫微系（逆行固定间隔，跨 8 宫：机逆1、太阳逆3、武曲逆4、天同逆5、廉贞逆8）
  stars.紫微 = ziweiGong;
  stars.天机 = (ziweiGong - 1 + 12) % 12;
  stars.太阳 = (ziweiGong - 3 + 12) % 12;
  stars.武曲 = (ziweiGong - 4 + 12) % 12;
  stars.天同 = (ziweiGong - 5 + 12) % 12;
  stars.廉贞 = (ziweiGong - 8 + 12) % 12;
  // 天府宫位（紫微-天府对照表，传统：紫微在子→天府在辰…）
  const FU_TABLE = { 0: 4, 1: 11, 2: 10, 3: 9, 4: 8, 5: 7, 6: 6, 7: 5, 8: 4, 9: 3, 10: 2, 11: 1 };
  const fuGong = FU_TABLE[ziweiGong % 12];
  // 天府系（顺行固定间隔：阴顺1、贪顺2、巨顺3、相顺4、梁顺5、杀顺6、破顺10）
  stars.天府 = fuGong;
  stars.太阴 = (fuGong + 1) % 12;
  stars.贪狼 = (fuGong + 2) % 12;
  stars.巨门 = (fuGong + 3) % 12;
  stars.天相 = (fuGong + 4) % 12;
  stars.天梁 = (fuGong + 5) % 12;
  stars.七杀 = (fuGong + 6) % 12;
  stars.破军 = (fuGong + 10) % 12;
  return stars;
}

export const ziweiCore = { GONG, SIHUA, anMingShen, ziweiPosition, anFourteenStars, GAN_WUXING_JU };
