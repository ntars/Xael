/**
 * src/core/divination-slips/index.js —— 签占（诸葛神数报字起卦 + 384 查签 + 灵签圣意 + 吉凶）（§26.7 反推落地）
 *
 * 规则 ID：07C-slip-001（诸葛神数报字起卦）
 * 原句：《秘本诸葛神数》「凡占卦者必先报字，必先以三字为度……第一字作百数、第二字作十数、第三字作个数……
 *   凡字笔画在九笔以内者照算，在十笔以外者减十笔算，恰在十笔或二十笔俱照零笔计算」
 * 抽取：报三字 → 各数笔画（>9 减 10，10/20 计 0）→ 百十个位 → 384 取模 → 签号。
 * 规则 ID：07C-slip-002（384 查签）
 * 原句：《秘本诸葛神数》「此书照大易三百八十四爻，作为三百八十四签，所报字数以三百八十四为度，过则减之」
 * 抽取：总数减 384 至 1-384 → 查对应签诗。
 * 规则 ID：07C-slip-003（灵签圣意）
 * 原句：《护国嘉济江东王灵签》「圣意：讼宜和、病宜祷、功名有、迟莫躁、求财平、问婚好」
 * 抽取：圣意分项（讼/病/功名/求财/婚）各给吉凶断。
 * 规则 ID：07C-slip-004（吉凶分级）
 * 原句：《护国嘉济江东王灵签》解曰「万事乘除、随时而处，否往泰来……若保终吉」
 * 抽取：签分上上/上吉/中吉/中平/下吉/下下六等；解曰判终局吉凶。
 * 证据档：C（签占为民间/道藏汇编，圣意可信但非统一理法，列 C）
 */

/** 单字笔画 → 个位数（>9 减 10，10/20 计 0；line 31） */
export function strokeDigit(n) {
  if (n < 0) return 0;
  const m = n % 10;
  return m; // 恰 10/20 → 0；其余取个位
}

/**
 * 诸葛神数起卦（报三字）。
 * @param {number} b1 第一字笔画（百位）
 * @param {number} b2 第二字笔画（十位）
 * @param {number} b3 第三字笔画（个位）
 * @returns {{total:number, slip:number, 百:number, 十:number, 个:number}}
 */
export function guigeqian(b1, b2, b3) {
  const bai = strokeDigit(b1), shi = strokeDigit(b2), ge = strokeDigit(b3);
  const total = bai * 100 + shi * 10 + ge;
  // 384 取模（line 41）：减 384 至 1-384
  const slip = ((total - 1) % 384) + 1;
  return { total, slip, 百: bai, 十: shi, 个: ge };
}

/** 前 6 签签诗（line 48-53 verbatim） */
export const SIGNS = {
  1: '天门一挂榜，预定夺标人；马嘶芳草地，秋高听鹿鸣',
  2: '地有神，甚威灵，兴邦辅国，尊主庇民',
  3: '长安花，不可及，春风中，马蹄疾，急早加鞭，骤然生色',
  4: '春花娇媚，不禁雨打风飘；秋菊幽芳，反耐霜凌雪傲',
  5: '春雷震，夏风巽，卧龙起，猛虎惊，风云会合，救济苍生',
  6: '非玄非奥，非浅非深，一个妙道，着意搜寻',
};
export function signText(n) {
  return SIGNS[n] || null;
}

/** 灵签圣意（line 32 分项） */
export const SHENGYI = { 讼: '和吉', 病: '瘥迟', 功名: '有', 求财: '平', 婚: '好' };

/** 吉凶六等 + 终局判（line 32 解曰） */
export const GRADE = {
  上上: { 级: 6, 断: '大吉，否往泰来' },
  上吉: { 级: 5, 断: '吉，万福来宜' },
  中吉: { 级: 4, 断: '中吉，更宜修为' },
  中平: { 级: 3, 断: '平平，随时而处' },
  下吉: { 级: 2, 断: '小吉，切勿妄动' },
  下下: { 级: 1, 断: '凶，务宜守静' },
};
export function gradeOf(grade) {
  return GRADE[grade] || null;
}

export const divinationSlips = { strokeDigit, guigeqian, SIGNS, signText, SHENGYI, GRADE, gradeOf };
