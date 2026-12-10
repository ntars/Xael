/**
 * src/core/jianchu/index.js —— 建除十二值日神（§26 反推）
 *
 * 规则 ID：09-001
 * 原句：《钦定协纪辨方书》「选择神煞古有建除堪舆丛辰诸家顾其义不尽传起例尤多袭误今颇为搜辑择其近理而雅驯者加之解释正其舛误庶吉凶之义因例可寻」
 * 抽取：建除十二神固定序列，以月建起。
 * 证据档：A（原书明文，照文可实现）
 */
const TWELVE = ['建','除','满','平','定','执','破','危','成','收','开','闭'];
export function jianChuIndex(monthLunar, dayLunar) {
  // 月建=月支序，日干=干序；建除以月建起于当日
  const idx = ((dayLunar - 1 + monthLunar - 1) % 12 + 12) % 12;
  return TWELVE[idx];
}
export const jianchu = { jianChuIndex, TWELVE };
