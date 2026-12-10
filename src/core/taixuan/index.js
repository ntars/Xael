/**
 * src/core/taixuan/index.js —— 太玄三方九州（§26 反推）
 *
 * 规则 ID：01-002
 * 原句：《太玄经》「方州部家，三位疏成。曰陈其九九，以为数生，赞上群纲，乃综乎名。八十一首，岁事咸贞。」
 * 抽取：三方×九州×部×家 = 81 首；每首 9 次 = 729 辞。
 * 证据档：A（原书明文，照文可实现）
 */
const STRUCTURE = { '三方':3, '九州':3, '部':3, '家':3 };
export function countHeads() { return 3 * 3 * 3 * 3; } // 81
export function countCi() { return 81 * 9; } // 729
export function structure() { return { ...STRUCTURE, 首:81, 每首辞:9, 总辞:729 }; }
export const taixuan = { countHeads, countCi, structure, STRUCTURE };
