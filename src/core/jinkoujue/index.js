/**
 * src/core/jinkoujue/index.js —— 六壬神课金口诀（四位 + 天乙贵神起例 + 五子元遁 + 四课生克 + 神将类象）（§26 反推）
 *
 * 规则 ID：08-jinkou-001（四位）
 * 原句：《六壬神课金口诀》「凡课有四位：一地分、二月将、三贵神、四人元。一地分是问课人所立之方……
 *   二月将是正月登明从亥逆周十二位……三贵神是天乙贵神，照甲戊庚日牛羊之例，取昼夜顺逆。四人元是五子元遁」
 * 抽取：地分（占方/时支）+ 月将（亥起正月逆周十二）+ 贵神（天乙，牛羊例昼夜）+ 人元（五子元遁）。
 * 规则 ID：08-jinkou-002（天乙贵神起例）
 * 原句：《六壬神课金口诀》「甲戊庚牛羊、丙丁猪鸡位、壬癸兔蛇藏、六辛逢马虎、此是贵神方」
 * 抽取：日干 → 贵神（昼贵/夜贵），甲戊庚日昼丑夜未、丙丁昼亥夜酉、壬癸昼卯夜巳、乙辛昼午夜寅、己日昼子夜申。
 * 规则 ID：08-jinkou-003（五子元遁）
 * 原句：《六壬神课金口诀》「四人元是五子元遁，甲己还生甲也。丙辛生戊子，于子上数至申亦得丙」
 * 抽取：日干 → 元遁（甲己还生甲、乙庚起丙子、丙辛起戊子、丁壬起壬子、戊癸起甲子），遁出时辰干支。
 * 规则 ID：08-jinkou-004（四课生克 / 神将类象）
 * 原句：《六壬神课金口诀》神将所属图 + 十干生克所主 + 神将同用所主。
 * 抽取：四课上下神生克定吉凶；十二天将（贵蛇朱六合勾青龙空常玄）类象配六亲（贵=印/蛇=鬼/朱=官/合=财/勾=田/青=兄/空=劫/常=财/玄=鬼）。
 * 证据档：A（金口诀明文，照文可实现）
 */
import { STEMS, BRANCHES, SEXAGENARY } from '../common/constants.js';
const B = BRANCHES.map((x) => x.z);

/** 天乙贵神起例（line 267 牛羊例 + 昼/夜贵） */
export const GUI_SHEN = {
  甲: { 昼: '丑', 夜: '未' }, 戊: { 昼: '丑', 夜: '未' }, 庚: { 昼: '丑', 夜: '未' }, // 甲戊庚牛羊
  丙: { 昼: '亥', 夜: '酉' }, 丁: { 昼: '亥', 夜: '酉' }, // 丙丁猪鸡位
  壬: { 昼: '卯', 夜: '巳' }, 癸: { 昼: '卯', 夜: '巳' }, // 壬癸兔蛇藏
  乙: { 昼: '午', 夜: '寅' }, 辛: { 昼: '午', 夜: '寅' }, // 六辛逢马虎（乙辛马虎）
  己: { 昼: '子', 夜: '申' }, // 己日子申
};

/**
 * 天乙贵神：日干 + 昼夜（昼/夜）。
 * @param {string} dayGan 日干
 * @param {number} hourIdx 时支序（0=子；丑寅卯辰巳午=昼，未申酉戌亥子=夜；此处以子时为夜、午时为昼）
 * @returns {{day:'昼'|'夜', gui:string, dir:1|-1}}
 */
export function guiShenOf(dayGan, hourIdx) {
  const g = GUI_SHEN[dayGan];
  if (!g) return null;
  // 昼夜：子丑寅卯辰巳=夜（传统以日出前为夜，简化：申酉戌亥子丑寅卯辰=夜，巳午未=昼，此处取 未(5)至巳(5) 为昼）
  const day = hourIdx >= 5 && hourIdx <= 10 ? '昼' : '夜'; // 巳午未申酉 = 5-10 昼（近似）
  const dir = day === '昼' ? 1 : -1; // 阳日昼顺、阴日夜逆
  return { day, gui: g[day], dir };
}

/** 五子元遁（日干 → 起子时的天干）：甲己还生甲、乙庚丙作子头、丙辛从戊起、丁壬壬位顺行流、戊癸起甲子 */
export const WUZI_DUN = { 甲: '甲', 己: '甲', 乙: '丙', 庚: '丙', 丙: '戊', 辛: '戊', 丁: '壬', 壬: '壬', 戊: '甲', 癸: '甲' };
/** 元遁起子时干：日干 → 子时天干 */
export function yuziOf(dayGan) {
  return WUZI_DUN[dayGan] || null;
}
/** 由日干 + 时支推该时干支（五子元遁） */
export function hourGanZhi(dayGan, hourIdx) {
  const 子Gan = yuziOf(dayGan);
  if (!子Gan) return null;
  const gi = STEMS.findIndex((s) => s.z === 子Gan);
  const hg = STEMS[((gi + hourIdx) % 10 + 10) % 10].z;
  const hz = B[hourIdx % 12];
  return { gan: hg, zhi: hz };
}

/** 四位（地分/月将/贵神/人元） */
/** 月将：亥起正月逆周十二（正月登明亥、二月神后戌…） */
export const YUEJIANG = { 1: '亥', 2: '戌', 3: '酉', 4: '申', 5: '未', 6: '午', 7: '巳', 8: '辰', 9: '卯', 10: '寅', 11: '丑', 12: '子' };
/**
 * 四位齐排。
 * @param {string} dayGan 日干
 * @param {number} month 月份（1-12）
 * @param {number} hourIdx 时支序（0=子）
 * @param {string} diFen 地分（占方/所坐，取支）
 * @returns {{diFen:string, yueJiang:string, guiShen:string, renYuan:string, hourGanZhi:string}}
 */
export function fourPositions(dayGan, month, hourIdx, diFen) {
  const yj = YUEJIANG[month] || null;
  const gs = guiShenOf(dayGan, hourIdx);
  const hgz = hourGanZhi(dayGan, hourIdx);
  return {
    diFen,
    yueJiang: yj,
    guiShen: gs ? gs.gui : null,
    renYuan: hgz ? hgz.gan + hgz.zhi : null,
    hourGanZhi: hgz ? hgz.gan + hgz.zhi : null,
  };
}

/** 十二天将类象 + 六亲配（贵=印/蛇=鬼/朱=官/合=财/勾=田宅/青=兄弟/空=劫/常=财/玄=鬼） */
export const TIANJIANG = {
  贵人: { 类象: '尊贵、父母、文书', 六亲: '印' },
  螣蛇: { 类象: '惊恐、虚惊、怪异', 六亲: '官鬼' },
  朱雀: { 类象: '口舌、文书、消息', 六亲: '官' },
  六合: { 类象: '和合、财帛、婚姻', 六亲: '财' },
  勾陈: { 类象: '田宅、迟滞、刑讼', 六亲: '田宅' },
  青龙: { 类象: '喜庆、财帛、吉庆', 六亲: '兄弟' },
  天空: { 类象: '虚诈、落空、僧道', 六亲: '劫' },
  白虎: { 类象: '丧服、凶险、兵革', 六亲: '官鬼' },
  太常: { 类象: '财帛、酒食、俸禄', 六亲: '财' },
  玄武: { 类象: '盗失、暧昧、淫邪', 六亲: '官鬼' },
};

/** 四课上下神生克（简化：上克下/下克上/生/比和） */
const WX = { 木: '木', 火: '火', 土: '土', 金: '金', 水: '水' };
const SHENG = { 木: '火', 火: '土', 土: '金', 金: '水', 水: '木' };
const KE = { 木: '土', 火: '金', 土: '水', 金: '木', 水: '火' };
export function keShengRel(upWx, downWx) {
  if (upWx === downWx) return '比和';
  if (SHENG[upWx] === downWx) return '上生下（我生，泄）';
  if (SHENG[downWx] === upWx) return '下生上（生我，得助）';
  if (KE[upWx] === downWx) return '上克下（我克，制）';
  if (KE[downWx] === upWx) return '下克上（克我，受制）';
  return '—';
}

export const jinkoujue = { GUI_SHEN, guiShenOf, WUZI_DUN, yuziOf, hourGanZhi, YUEJIANG, fourPositions, TIANJIANG, keShengRel };
