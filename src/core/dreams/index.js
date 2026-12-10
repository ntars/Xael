/**
 * src/core/dreams/index.js —— 梦占（梦象吉凶 + 梦物五行 + 梦占四法 + 起数成卦）（§26 反推）
 *
 * 规则 ID：07-dream-001（梦占四法）
 * 原句：《三命通会》「人之精神梦寐预兆吉凶，占之者或以意断、或以物象、或以字解、或以音叶，皆人为之也」
 * 抽取：梦占四法 = 意断（梦意）、物象（梦物）、字解（梦字）、音叶（梦音）。
 * 规则 ID：07-dream-002（天象梦）
 * 原句：《周公解梦》「飞上天富贵大吉、日初出无云大吉、云开日出凶事散、五色云主大吉昌、云赤白吉青黑凶、雷霆作声官位至、电光照身有吉庆」
 * 抽取：天日星月云雷风雷电 等天象 → 吉凶断语。
 * 规则 ID：07-dream-003（地象/物象梦）
 * 原句：《周公解梦》「地动主迁官位吉、地裂主疾病大凶、运石入家主富贵、石上得利禄大吉、身入土中百事吉」
 * 抽取：地石土木 等地象 → 吉凶。
 * 规则 ID：07-dream-004（动物梦）
 * 原句：《周公解梦》「乘龙上天主大贵、吕望兆飞熊、龙虎蛇等动物兆」
 * 抽取：龙虎蛇马牛犬鱼 等动物 → 吉凶（龙=大贵/虎=威/蛇=变动/马=行/熊=将相）。
 * 规则 ID：07-dream-005（梦物五行生克 + 起数成卦）
 * 原句：《三命通会》梦物象 + 以物数/笔画起卦。
 * 抽取：梦物 → 五行（水/火/木/金/土）→ 生克命主；梦物数/笔画 → 卦（梅花取象）。
 * 证据档：C（周公解梦为民间汇编，逐条吉凶可信但非统一理法，列 C）
 */
import { STEMS, BRANCHES } from '../common/constants.js';

/** 梦占四法（三命通会） */
export const DREAM_METHODS = { 意断: '以梦之意义断', 物象: '以梦之物体断', 字解: '以梦之文字断', 音叶: '以梦之音声断' };

/** 天象梦（line 27-42） */
export const SKY_DREAMS = {
  飞上天: '富贵大吉', 日初出: '大吉', 云开日出: '凶事散', 五色云: '大吉昌',
  赤云: '吉', 青云: '凶', 雷霆: '官位至', 电光: '吉庆',
  日初出无云: '大吉', 日月照身: '得重位', 身被霹雳: '富贵', 乘龙上天: '大贵',
  云赤白: '吉', 云青黑: '凶', 狂风大雨: '人死亡', 霞满天: '百事欢悦',
};

/** 地象/物象梦（line 45-47） */
export const EARTH_DREAMS = {
  地动: '迁官位吉', 地裂: '疾病大凶', 运石入家: '富贵', 石上得利: '禄大吉',
  身入土中: '百事吉', 修平田地: '大吉昌', 登岩抱石: '官职迁', 卧于石上: '大吉',
};

/** 动物梦（line 23/28 + 通例） */
export const BEAST_DREAMS = {
  龙: '大贵', 虎: '威猛/官', 蛇: '变动/心腹', 马: '远行', 牛: '勤劳得财',
  犬: '信使', 鱼: '禄/子', 熊: '将相', 鸡: '消息', 猪: '富', 蛙: '财喜', 鸟: '音信',
};

/** 梦象查吉凶（三表合并） */
export function dreamJudge(dreamKey) {
  return SKY_DREAMS[dreamKey] || EARTH_DREAMS[dreamKey] || BEAST_DREAMS[dreamKey] || null;
}

/** 梦物五行（水/火/木/金/土） */
export const DREAM_WX = {
  水: '水', 火: '火', 木: '木', 金: '金', 土: '土',
  龙: '水', 虎: '木', 蛇: '木', 马: '火', 牛: '土', 犬: '土', 鸡: '金', 鱼: '水', 石: '土', 雷: '水', 电: '火', 云: '水',
};

/** 梦物生克命主（生我=助/克我=阻） */
const SHENG = { 木: '火', 火: '土', 土: '金', 金: '水', 水: '木' };
const KE = { 木: '土', 火: '金', 土: '水', 金: '木', 水: '火' };
export function dreamShengKe(objectWx, selfWx) {
  if (objectWx === selfWx) return '比和，平平';
  if (SHENG[objectWx] === selfWx) return '梦物生我，得助吉';
  if (SHENG[selfWx] === objectWx) return '我生梦物，泄气';
  if (KE[objectWx] === selfWx) return '梦物克我，受阻凶';
  if (KE[selfWx] === objectWx) return '我克梦物，能制吉';
  return '—';
}

/** 起数成卦（梦物数/笔画 → 本卦，梅花取象：总数除以 8 取上卦、除以 6 取动爻） */
const GUA8 = { 1: '乾', 2: '兑', 3: '离', 4: '震', 5: '巽', 6: '坎', 7: '艮', 8: '坤' };
export function dreamToGua(num) {
  const upper = GUA8[((num - 1) % 8) + 1];
  const moving = ((num - 1) % 6) + 1;
  return { gua: upper, 动爻: moving };
}

export const dreams = { DREAM_METHODS, SKY_DREAMS, EARTH_DREAMS, BEAST_DREAMS, dreamJudge, DREAM_WX, dreamShengKe, dreamToGua };
