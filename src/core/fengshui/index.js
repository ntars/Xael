/**
 * src/core/fengshui/index.js —— 阳宅东西四宅配法（§26 反推）
 *
 * 规则 ID：03-001
 * 原句：《钦定协纪辨方书》「阳宅之法以干兑为老阳艮坤为老隂离震为少隂巽坎为少阳二老相配为西四宅二少相配为东四宅东西各自相配为吉交错相配为凶」
 * 抽取：宅卦 + 命卦 → 同组（吉）/交错（凶）；二老=西四、二少=东四。
 * 证据档：A（原书明文，照文可实现）
 */
const GROUP = { '干':'老阳','兑':'老阳','艮':'老阴','坤':'老阴','离':'少阴','震':'少阴','巽':'少阳','坎':'少阳' };
const CATEGORY = { '老阳':'西四','老阴':'西四','少阴':'东四','少阳':'东四' };

export function houseGroup(gua) {
  const yinYang = GROUP[gua];
  return yinYang ? CATEGORY[yinYang] : null;
}
export function houseMatch(houseGua, lifeGua) {
  const a = houseGroup(houseGua), b = houseGroup(lifeGua);
  if (!a || !b) return null;
  return a === b ? '吉' : '凶';
}
export const fengshui = { houseGroup, houseMatch, GROUP, CATEGORY };
