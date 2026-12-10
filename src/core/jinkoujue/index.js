/**
 * src/core/jinkoujue/index.js —— 金口诀十干所属（§26 反推）
 *
 * 规则 ID：08-001
 * 原句：《六壬神课金口诀》「入式歌解 十干所属」
 * 抽取：十干配五行（甲乙木、丙丁火、戊己土、庚辛金、壬癸水），为金口诀起课基础。
 * 证据档：B（目录条文，具体起式需互参全书，故列 B）
 */
const STEM_ELEMENT = { '甲':'木','乙':'木','丙':'火','丁':'火','戊':'土','己':'土','庚':'金','辛':'金','壬':'水','癸':'水' };
export function elementOfStem(stem) { return STEM_ELEMENT[stem] ?? null; }
export const jinkoujue = { elementOfStem, STEM_ELEMENT };
