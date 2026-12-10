/**
 * src/core/lingqi/index.js —— 灵棋经三经四纬（§26 反推）
 *
 * 规则 ID：04-001
 * 原句：《灵棋经》「灵棋象易而作以三为经四为纬三以上为君中为臣下为民四以一为少阳二为少阴三为太阳四为老阴」
 * 抽取：三经（君/臣/民）×四纬（少阳/少阴/太阳/老阴）。
 * 证据档：A（原书明文，照文可实现）
 */
const WEI = { 1:'少阳', 2:'少阴', 3:'太阳', 4:'老阴' };
const JING = { 上:'君', 中:'臣', 下:'民' };
export function weiOf(n) { return WEI[n] ?? null; }
export function jingOf(pos) { return JING[pos] ?? null; }
export const lingqi = { weiOf, jingOf, WEI, JING };
