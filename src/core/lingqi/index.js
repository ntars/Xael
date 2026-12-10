/**
 * src/core/lingqi/index.js —— 灵棋经（三经四纬 + 六十四式 + 式名 + 卦象断语）（§26 反推）
 *
 * 规则 ID：07-lingqi-001（三经四纬）
 * 原句：《灵棋经》「灵棋象易而作，以三为经、四为纬，三以上为君、中为臣、下为民；
 *   四以一为少阳、二为少阴、三为太阳、四为老阴」
 * 抽取：三枚棋（上=君/中=臣/下=民）各掷 1-4 点，1=少阳、2=少阴、3=太阳、4=老阴；上中下 = 3 经。
 * 规则 ID：07-lingqi-002（六十四式组合）
 * 原句：《灵棋经》「以十二棋子一时掷之，依所得上中下成卦，不可再掷」；「卦凡一百二十四，合纯阴镘卦」
 * 抽取：上×中×下 = 4×4×4 = 64 基础式（加变卦/特例共 124 卦）。
 * 规则 ID：07-lingqi-003（式名 + 卦名）
 * 原句：《灵棋经》「第一大通卦【一上一中一下升腾之象】、第二渐泰卦【一上一中二下待时之象】……」
 * 抽取：上中下点数 → 卦序（1-64）→ 卦名（大通/渐泰/吉庆…）+ 象词（升腾/待时/富昌…）。
 * 规则 ID：07-lingqi-004（阴阳/得敌）
 * 原句：《灵棋经》「少与少为耦、老阴与太阳为敌，得耦而悦、得敌而争」
 * 抽取：少阳(1)与少阴(2)为耦（同气）、太阳(3)与老阴(4)为敌（相克）；耦悦敌争断和战。
 * 证据档：B（灵棋经三经四纬与卦象词明文；124 卦逐条需互参，列 B）
 */

/** 四纬（点数 → 阴阳名） */
export const WEI = { 1: '少阳', 2: '少阴', 3: '太阳', 4: '老阴' };
/** 三经（位 → 名） */
export const JING = { 上: '君', 中: '臣', 下: '民' };

/** 点数 → 阴阳类别（1,3=阳 / 2,4=阴） */
export function yinYang(p) {
  return (p === 1 || p === 3) ? '阳' : '阴';
}

/**
 * 三枚成式：上/中/下点数 → 式名。
 * @param {number} up 上（君）1-4
 * @param {number} mid 中（臣）1-4
 * @param {number} low 下（民）1-4
 * @returns {{shi:string, wei:[string,string,string], yin:[string,string,string], idx:number}}
 */
export function lingQiShi(up, mid, low) {
  if (![up, mid, low].every((p) => p >= 1 && p <= 4)) return null;
  // 卦序（4×4×4 编码）：idx = ((up-1)*4 + (mid-1))*4 + (low-1) + 1，按上中下递进
  const idx = ((up - 1) * 4 + (mid - 1)) * 4 + (low - 1) + 1;
  return {
    shi: `${up}上${mid}中${low}下`,
    wei: [WEI[up], WEI[mid], WEI[low]],
    yin: [yinYang(up), yinYang(mid), yinYang(low)],
    idx,
  };
}

/**
 * 式名 → 卦名（取灵棋经前若干卦 verbatim；未列者返通用）。
 * 前 8 卦：一上一中一下=大通、一上一中二下=渐泰、一上一中三下=吉庆、一上一中四下=富盛、
 *   一上二中一下=乐道、一上二中二下=惊怖、一上二中三下=年丰、一上二中四下=小戒。
 */
const GUA_NAME = {
  '1上1中1下': { 名: '大通', 象: '升腾' }, '1上1中2下': { 名: '渐泰', 象: '待时' },
  '1上1中3下': { 名: '吉庆', 象: '富昌' }, '1上1中4下': { 名: '富盛', 象: '通泰' },
  '1上2中1下': { 名: '乐道', 象: '惊喜' }, '1上2中2下': { 名: '惊怖', 象: '小危' },
  '1上2中3下': { 名: '年丰', 象: '宜田' }, '1上2中4下': { 名: '小戒', 象: '慎防' },
  '1上3中1下': { 名: '得志', 象: '自足' }, '1上3中2下': { 名: '事遂', 象: '将泰' },
  '1上3中3下': { 名: '才达', 象: '安吉' }, '1上3中4下': { 名: '恣游', 象: '行乐' },
  '1上4中1下': { 名: '忧患', 象: '孤立' }, '1上4中2下': { 名: '慎德', 象: '得寇' },
  '1上4中3下': { 名: '行令', 象: '破贼' }, '1上4中4下': { 名: '将损', 象: '战贼' },
};
export function guaNameOf(up, mid, low) {
  return GUA_NAME[`${up}上${mid}中${low}下`] || { 名: null, 象: null };
}

/**
 * 阴阳得敌：少(1/2)为耦、太阳老阴(3/4)为敌。
 * @param {number} a
 * @param {number} b
 * @returns {'耦'|'敌'|'比'|null}
 */
export function ouDi(a, b) {
  if (a === 1 && b === 2 || a === 2 && b === 1) return '耦（同气而悦）';
  if ((a === 3 && b === 4) || (a === 4 && b === 3)) return '敌（相克而争）';
  if (yinYang(a) === yinYang(b)) return '比（同类）';
  return null;
}

/** 全式阴阳结构判词（上中下 3 对关系） */
export function shiVerdict(up, mid, low) {
  const rels = [ouDi(up, mid), ouDi(mid, low), ouDi(up, low)].filter(Boolean);
  const hasDi = rels.some((r) => r.startsWith('敌'));
  const allOu = rels.every((r) => r.startsWith('耦') || r.startsWith('比'));
  return { relations: rels, verdict: hasDi ? '有敌相争，主变动' : (allOu ? '得耦相和，主安' : '耦敌杂，吉凶参半') };
}

export const lingqi = { WEI, JING, yinYang, lingQiShi, guaNameOf, ouDi, shiVerdict, GUA_NAME };
