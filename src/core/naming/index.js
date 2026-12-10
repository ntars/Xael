/**
 * src/core/naming/index.js —— 十干方位与名字之义（§26 反推）
 *
 * 规则 ID：07C-001
 * 原句：《三命通会》「是以东方甲乙南方丙丁西方庚辛北方壬癸中央戊巳五行之位也」
 * 抽取：天干 → 方位（节取底本「论十干名字之义」一节明文）。
 * 证据档：A（原书明文，照文可实现）
 */
const STEM_DIRECTION = { '甲':'东','乙':'东','丙':'南','丁':'南','庚':'西','辛':'西','壬':'北','癸':'北','戊':'中','己':'中' };
export function directionOfStem(stem) { return STEM_DIRECTION[stem] ?? null; }
export const naming = { directionOfStem, STEM_DIRECTION };
