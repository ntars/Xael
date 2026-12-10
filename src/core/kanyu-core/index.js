/**
 * src/core/kanyu-core/index.js —— 堪舆峦头（撼龙经九星配五行 + 峰形吉凶 + 青乌纲领）（§26 反推）
 *
 * 规则 ID：03-kanyu-001（撼龙九星配五行/形态）
 * 原句：《撼龙经》「贪狼一木势尖强……巨门一土少人知，端正秀丽如蛾眉……武曲……圆方……破军……廉贞……」
 * 抽取：九星（贪狼/巨门/禄存/文曲/廉贞/武曲/破军/左辅/右弼）各配五行与峰形（贪狼尖/巨门方正/禄存水/文曲木/廉贞火/武曲圆/破军崩/辅弼水）。
 * 规则 ID：03-kanyu-002（九星吉凶）
 * 原句：《撼龙经》「九星行龙皆要禄……三吉之形……吉星之下无不吉凶星之下凶所存……凶星到此亦消磨」
 * 抽取：三吉（贪狼/巨门/禄存）主富贵；破军/廉贞为凶星（作罗星关水）；辅弼随龙生贵。
 * 规则 ID：03-kanyu-003（青乌纲领）
 * 原句：《青乌经》「大水洋朝，无极之贵。空阔平夷，生气秀丽」
 * 抽取：峦头纲领——空阔平夷、生气秀丽、水朝为贵（形势派总纲）。
 * 证据档：B（撼龙经九星配五行与吉凶条文皆明文；逐峰形态细辨需互参，列 B）
 */

/** 九星 → 五行 + 峰形 + 吉凶（line 69-70 + 九星说） */
export const JIUXING = {
  贪狼: { wx: '木', shape: '尖秀（丫角/笔阵/品字）', ji: '吉', note: '主文章、魁选、文武官' },
  巨门: { wx: '土', shape: '方正（蛾眉/顿笏/覆月）', ji: '吉', note: '主忠良、声闻、富贵兼全' },
  禄存: { wx: '水', shape: '圆秀（如珠/有脚）', ji: '吉', note: '三吉之一，主富贵' },
  文曲: { wx: '木', shape: '梭飞（曲曲飞梭/草藏迹）', ji: '吉', note: '主文章、秀气' },
  廉贞: { wx: '火', shape: '高崔嵬（如幞头/尖杂）', ji: '凶', note: '作罗星关水；孤高不为穴' },
  武曲: { wx: '金', shape: '圆方（如覆月/圆峰）', ji: '吉', note: '主武职、方圆' },
  破军: { wx: '金', shape: '崩裂（如破柜/鸡伸颈）', ji: '凶', note: '作关锁；不为正龙' },
  左辅: { wx: '水', shape: '幞头（次第生峰/无杂）', ji: '吉', note: '随龙富贵，上有相' },
  右弼: { wx: '水', shape: '隐曜（无形随龙）', ji: '吉', note: '隐曜随龙，本无形' },
};

/** 三吉（贪狼/巨门/禄存） */
export const SANJI = ['贪狼', '巨门', '禄存'];

/**
 * 峰形判读：九星 → 五行/形态/吉凶/断语。
 * @param {string} star 九星名
 * @returns {{wx:string, shape:string, ji:string, note:string, sanji:boolean}}
 */
export function fengXing(star) {
  const s = JIUXING[star];
  if (!s) return null;
  return { ...s, sanji: SANJI.includes(star) };
}

/**
 * 九星生克（峦头九星间五行生克，用于朝山/朝水吉凶）。
 * @param {string} a 主星（坐山）
 * @param {string} b 对星（朝山/水口）
 * @returns {{relation:'生'|'克'|'被生'|'被克'|'比和'|null, verdict:string}}
 */
export function jiuXingShengKe(a, b) {
  const A = JIUXING[a], B = JIUXING[b];
  if (!A || !B) return { relation: null, verdict: '未知星' };
  const SHENG = { 木: '火', 火: '土', 土: '金', 金: '水', 水: '木' };
  const KE = { 木: '土', 火: '金', 土: '水', 金: '木', 水: '火' };
  if (A.wx === B.wx) return { relation: '比和', verdict: '比和，平平' };
  if (SHENG[A.wx] === B.wx) return { relation: '生', verdict: `主${a}生对${b}，主泄气` };
  if (SHENG[B.wx] === A.wx) return { relation: '被生', verdict: `对${b}生主${a}，主得助` };
  if (KE[A.wx] === B.wx) return { relation: '克', verdict: `主${a}克对${b}，主受制` };
  if (KE[B.wx] === A.wx) return { relation: '被克', verdict: `对${b}克主${a}，主受克为凶` };
  return { relation: null, verdict: '—' };
}

export const kanyuCore = { JIUXING, SANJI, fengXing, jiuXingShengKe };
