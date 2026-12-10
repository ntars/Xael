/**
 * src/core/dreams/index.js —— 梦占四法（§26 反推）
 *
 * 规则 ID：07-001
 * 原句：《三命通会》「又人之精神梦寐预兆吉凶占之者，或以意断或以物象，或以字解或以音叶，皆人为之也，而吉凶不能外焉」
 * 抽取：占梦法 → 四法分类（意断/物象/字解/音叶）。
 * 证据档：A（原书明文，照文可实现）
 */
const DREAM_METHODS = ['意断','物象','字解','音叶'];
export function isDreamMethod(method) { return DREAM_METHODS.includes(method); }
export function allDreamMethods() { return [...DREAM_METHODS]; }
export const dreams = { isDreamMethod, allDreamMethods, DREAM_METHODS };
