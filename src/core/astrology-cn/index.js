/**
 * src/core/astrology-cn/index.js —— 七政周天周期（§26 反推）
 *
 * 规则 ID：01-001
 * 原句：《御定星历考原》「月一月而一周天金水与日，皆一嵗而一周天火二嵗而一周天木十二嵗而一周天土二十八嵗而一周天经星每年东行五十一秒是为嵗差」
 * 抽取：星名 → 周天周期；经星东行 51 秒/年即岁差。
 * 证据档：A（原书明文，照文可实现）
 */
const ZHOU_TIAN = {
  '月': { period: '1月', seconds: null },
  '金': { period: '1岁', seconds: null }, '水': { period: '1岁', seconds: null }, '日': { period: '1岁', seconds: null },
  '火': { period: '2岁', seconds: null },
  '木': { period: '12岁', seconds: null },
  '土': { period: '28岁', seconds: null },
  '经星': { period: '每年东行51秒', seconds: 51 },
};

export function sevenGovernorsPeriod(name) {
  return ZHOU_TIAN[name] ?? null;
}
export function precessionPerYear() {
  return ZHOU_TIAN['经星'].seconds;
}
export const astrology_cn = { sevenGovernorsPeriod, precessionPerYear, ZHOU_TIAN };
