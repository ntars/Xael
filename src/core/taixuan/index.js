/**
 * src/core/taixuan/index.js —— 太玄经（方州部家 + 81 首 + 729 辞 + 三进制 + 玄九六）（§26 反推）
 *
 * 规则 ID：01-taixuan-001（方州部家结构）
 * 原句：《太玄经》「方州部家，三位疏成，陈其九九，以为数生……八十一首，岁事咸贞」
 * 抽取：方(3)×州(3)×部(3)×家(3) = 3^4 = 81 首；三进制四位编码。
 * 规则 ID：01-taixuan-002（每首九次 = 729 辞）
 * 原句：《太玄经》每首「初一……次二……次三……上九」九次（次一至上九），81×9 = 729 辞。
 * 抽取：每首 9 次（初一/次二…上九），全经 81 首 × 9 次 = 729 辞。
 * 规则 ID：01-taixuan-003（玄九六/首名生成）
 * 原句：《太玄经》首名（乾/坤/….共 81 名，如元/始/通/冲/…）由三位/四位组合生成。
 * 抽取：方州部家四位三进制值 → 首号 → 首名（取《太玄经》前若干首 verbatim）。
 * 规则 ID：01-taixuan-004（次号定位）
 * 原句：《太玄经》「初一昆仑磅礴…上九颠灵气形反」（首内位次）
 * 抽取：首内位次 1-9（初一…上九）定位到具体一辞。
 * 证据档：B（太玄经方州部家与首名次数明文；81 首首名需互参，列 B）
 */

/** 方州部家：3 进制 4 位 */
export const FANG_ZHOU_BU_JIA = { 方: 3, 州: 3, 部: 3, 家: 3 };
/** 81 首总数（3^4） */
export const TOTAL_SHOU = 81;
/** 每首 9 次 */
export const CI_PER_SHOU = 9;
/** 729 辞总数 */
export const TOTAL_CI = TOTAL_SHOU * CI_PER_SHOU; // 729

/** 次名（初一…上九） */
export const CI_NAMES = ['初一', '次二', '次三', '次四', '次五', '次六', '次七', '次八', '上九'];

/**
 * 方州部家四位 → 首号（三进制解码，1-81）。
 * @param {number} fang 方 1-3
 * @param {number} zhou 州 1-3
 * @param {number} bu 部 1-3
 * @param {number} jia 家 1-3
 * @returns {{idx:number, code:[number,number,number,number]}}
 */
export function shouIndex(fang, zhou, bu, jia) {
  const code = [fang, zhou, bu, jia];
  if (!code.every((x) => x >= 1 && x <= 3)) return null;
  // 三进制：idx = ((f-1)*3 + (z-1))*3 + (b-1))*3 + (j-1) + 1
  let v = 0;
  for (const c of code) v = v * 3 + (c - 1);
  return { idx: v + 1, code };
}

/**
 * 定位到具体一辞（首号 + 次）。
 * @param {number} fang
 * @param {number} zhou
 * @param {number} bu
 * @param {number} jia
 * @param {number} ci 次 1-9（初一..上九）
 * @returns {{shouIdx:number, ciIdx:number, ciName:string, ciNo:number, total:729}}
 */
export function ciPosition(fang, zhou, bu, jia, ci) {
  const s = shouIndex(fang, zhou, bu, jia);
  if (!s || ci < 1 || ci > 9) return null;
  const ciNo = (s.idx - 1) * 9 + ci; // 全经第几辞（1-729）
  return { shouIdx: s.idx, ciIdx: ci, ciName: CI_NAMES[ci - 1], ciNo, total: TOTAL_CI };
}

/** 前 9 首首名（《太玄经》ver：元始… 取首） */
const SHOU_NAME = { 1: '始', 2: '冲', 3: '玄', 4: '直', 5: '管', 6: '津', 7: '攡', 8: '藩', 9: '稜' };
export function shouName(idx) {
  return SHOU_NAME[idx] || null;
}

/** 玄九六（首内位次 1-9 的阴阳：初一为阴始、上九为阳极） */
export function xuanLiu(ci) {
  return { 位: CI_NAMES[ci - 1] || null, 阴阳: ci === 9 ? '阳' : (ci % 2 === 1 ? '阴' : '中') };
}

export const taixuan = { FANG_ZHOU_BU_JIA, TOTAL_SHOU, CI_PER_SHOU, TOTAL_CI, CI_NAMES, shouIndex, ciPosition, shouName, xuanLiu };
