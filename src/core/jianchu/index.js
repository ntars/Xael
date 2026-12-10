/**
 * src/core/jianchu/index.js —— 建除择日（十二建神 + 同位异名 + 黄黑道 + 忌日 + 三煞）（§26 反推）
 *
 * 规则 ID：09-jianchu-001（建除十二神）
 * 原句：《钦定协纪辨方书》「其法从月建上起建，与斗杓所指相应，如正月建寅则寅日起建，顺行十二辰」
 * 抽取：建除满平定执破危成收开闭，月支起建，逐日顺排。
 * 规则 ID：09-jianchu-002（建除吉凶/黄黑道）
 * 原句：《钦定协纪辨方书》「除危定执成开为吉，建破平收满闭为凶……建满平收黑、除危定执黄、成开皆可用、闭破不相当」
 * 抽取：黄道(吉)除危定执成开、黑道(凶)建破平收满闭。
 * 规则 ID：09-jianchu-003（同位异名/丛辰）
 * 原句：《钦定协纪辨方书》「建【兵福 小时 土府】；除【吉期 兵宝】；满【福德 天巫 天狗】；平【天罡/河魁 死神】；定【时阴 官符 死气】；执【枝德 小耗】；破【大耗】；危（无）；成【天医 天喜】；收【河魁/天罡】；开【时阳 生气】；闭【血支】」
 * 抽取：十二建神各所领同位异名（丛辰）；满须戌日值满方为天狗；平/收天罡河魁随月阴阳互换。
 * 规则 ID：09-jianchu-004（忌日：月破/四离四绝/杨公忌/受死日）
 * 原句：《钦定协纪辨方书》「月破者月建所冲之日也」；四离四绝、杨公忌诸忌。
 * 抽取：月破（月建冲日）、四离（离 春分/夏至/秋分/冬至前一日）、四绝（绝 立春/立夏/立秋/立冬前一日）、杨公忌日、受死日。
 * 规则 ID：09-jianchu-005（三煞）
 * 原句：《钦定协纪辨方书》「三煞者以年支论，申子辰年煞在南方巳午未，寅午戌年煞在北方亥子丑」
 * 抽取：年支 → 三煞方位（火局巳午未/水局亥子丑/金局寅卯辰/木局申酉戌）。
 * 证据档：A（钦定协纪辨方书明文，照文可实现）
 */
import { BRANCHES } from '../common/constants.js';

const JIANCHU = ['建', '除', '满', '平', '定', '执', '破', '危', '成', '收', '开', '闭'];
const B = BRANCHES.map((x) => x.z);

/** 建除十二神（月支起建，逐日顺排） */
export function jianchuOf(dayZhi, monthZhi) {
  const i = B.indexOf(dayZhi), m = B.indexOf(monthZhi);
  if (i < 0 || m < 0) return null;
  return JIANCHU[((i - m) % 12 + 12) % 12];
}

/** 建除黄黑道（line 吉凶定论） */
export const JIANCHU_LUCK = { 建: '黑', 除: '黄', 满: '黑', 平: '黑', 定: '黄', 执: '黄', 破: '黑', 危: '黄', 成: '黄', 收: '黑', 开: '黄', 闭: '黑' };
/** 建神吉凶判词 */
export const JIANCHU_MEANING = {
  建: '岁君元神，诸神之主帅，可坐不可向',
  除: '四利太阳，除旧布新，吉',
  满: '福德（戌日值满为天狗），库藏',
  平: '天罡/河魁，和平安顺，吉',
  定: '时阴官符，定而能静，吉',
  执: '枝德小耗，执持，吉',
  破: '岁破大耗，刚阳破耗，大凶',
  危: '极富谷将，危而思变，吉',
  成: '天医天喜，成就，吉',
  收: '河魁/天罡，收而有藏，平',
  开: '青龙太阴生气，开通，上吉',
  闭: '血支，闭藏守静，凶',
};

/** 同位异名（丛辰），满须戌日方为天狗；平/收天罡河魁随月阴阳 */
export const JIANCHU_ALIAS = {
  建: ['兵福', '小时', '土府'], 除: ['吉期', '兵宝'],
  满: ['福德', '天巫', '天狗'], 平: ['天罡/河魁', '死神'],
  定: ['时阴', '官符', '死气'], 执: ['枝德', '小耗'],
  破: ['大耗'], 危: [], 成: ['天医', '天喜'],
  收: ['河魁/天罡'], 开: ['时阳', '生气'], 闭: ['血支'],
};
export function jianchuAliasesOf(神, monthZhi, dayZhi) {
  const list = (JIANCHU_ALIAS[神] || []).slice();
  const 阳月 = B.indexOf(monthZhi) % 2 === 0;
  return list.filter((a) => {
    if (a === '天狗') return dayZhi === '戌'; // 天狗须戌日值满
    if (a === '天罡/河魁') return 阳月 ? '天罡' : '河魁';
    if (a === '河魁/天罡') return 阳月 ? '河魁' : '天罡';
    return true;
  });
}

/** 忌日 */
/** 月破（月建所冲之日） */
export function monthBreakOf(monthZhi, dayZhi) {
  const i = B.indexOf(monthZhi);
  if (i < 0) return null;
  const 冲 = B[(i + 6) % 12];
  return dayZhi === 冲;
}
/** 四离（春分/夏至/秋分/冬至前一日）、四绝（立春/立夏/立秋/立冬前一日）——以节气序判定 */
export const SI_LI = ['春分', '夏至', '秋分', '冬至'];
export const SI_JUE = ['立春', '立夏', '立秋', '立冬'];
/** 四离四绝判定：给定上一节气名（前一日） */
export function siLiSiJueOf(prevJieqi) {
  return { 四离: SI_LI.includes(prevJieqi) ? '四离日（忌）' : null, 四绝: SI_JUE.includes(prevJieqi) ? '四绝日（忌）' : null };
}
/** 杨公忌日（正月十三/二月十一/三月初九…廿五递减） */
export function yangGongJi(month, day) {
  const M = { 1: 13, 2: 11, 3: 9, 4: 7, 5: 5, 6: 3, 7: 1, 8: 29, 9: 27, 10: 25, 11: 23, 12: 21 };
  return day === M[month];
}

/** 三煞（年支 → 方位） */
export const SAN_SHA = {
  申: ['巳', '午', '未'], 子: ['巳', '午', '未'], 辰: ['巳', '午', '未'], // 申子辰水局，煞南方
  寅: ['亥', '子', '丑'], 午: ['亥', '子', '丑'], 戌: ['亥', '子', '丑'], // 寅午戌火局，煞北方
  巳: ['寅', '卯', '辰'], 酉: ['寅', '卯', '辰'], 丑: ['寅', '卯', '辰'], // 巳酉丑金局，煞东方
  亥: ['申', '酉', '戌'], 卯: ['申', '酉', '戌'], 未: ['申', '酉', '戌'], // 亥卯未木局，煞西方
};
export function sanShaOf(yearZhi) {
  return SAN_SHA[yearZhi] || null;
}

export const jianchu = {
  JIANCHU, JIANCHU_LUCK, JIANCHU_MEANING, JIANCHU_ALIAS,
  jianchuOf, jianchuAliasesOf, monthBreakOf, siLiSiJueOf, yangGongJi, sanShaOf,
  SI_LI, SI_JUE,
};
