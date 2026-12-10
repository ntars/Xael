/**
 * src/core/xiangs/index.js —— 五行配五常（§26 反推）
 *
 * 规则 ID：05-001
 * 原句：《三命通会》「甲乙木主仁丙丁火主礼戊己土主信庚辛金主义壬癸木主智木盛则仁昌金□则义寡余皆象事知器占事知来此以五行配五常定人之器量也」
 * 抽取：天干 → 五常；原文「壬癸木主智」照录不改（§26.2）。
 * 证据档：A（原书明文，照文可实现）
 */
const STEM_VIRTUE = { '甲':'仁','乙':'仁','丙':'礼','丁':'礼','戊':'信','己':'信','庚':'义','辛':'义','壬':'智','癸':'智' };
export function virtueOfStem(stem) { return STEM_VIRTUE[stem] ?? null; }
export function virtueOfElement(element) {
  return { '木':'仁','火':'礼','土':'信','金':'义','水':'智' }[element] ?? null;
}
export const xiangs = { virtueOfStem, virtueOfElement, STEM_VIRTUE };
