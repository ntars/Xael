/**
 * src/core/misc/index.js —— 五运六气（五运生成数 + 六气配五行 + 正化对化 + 司天在泉）（§26 反推）
 *
 * 规则 ID：12-misc-001（五运五行）
 * 原句：《三命通会》「五行相生相克，其理昭然，十干十二支，五运六气岁月日时，皆自此立，更相为用；
 *   在天则为气寒暑燥湿风，在地则成形金木水火土」
 * 抽取：五运（木火土金水）配天干（甲乙木/丙丁火/戊己土/庚辛金/壬癸水）→ 岁运。
 * 规则 ID：12-misc-002（太过/不及 = 生成数）
 * 原句：《三命通会》「三阴三阳正化者从本生数、对化者从标成数；五运之纪则太过者其数成、不及者其数生」
 * 抽取：五行生数（3/2/5/4/1）成数（8/7/10/9/6）；阳干=太过（成数）、阴干=不及（生数）。
 * 规则 ID：12-misc-003（六气配五行）
 * 原句：《三命通会》「火为太阳性炎上、水为太阴性润下、木为少阳性腾上、金为少阴性沈下、土无常性视四时所乘」
 * 抽取：六气（厥阴风木/少阴君火/太阴湿土/少阳相火/阳明燥金/太阳寒水）配五行 + 主气。
 * 规则 ID：12-misc-004（司天在泉）
 * 原句：《三命通会》司天在泉（岁支 → 司天六气/在泉对冲）。
 * 抽取：岁支 → 司天（该支所主六气）+ 在泉（对冲位）。
 * 证据档：B（三命通会五运六气条文明文；逐岁推步需互参，列 B）
 */
import { STEMS, BRANCHES } from '../common/constants.js';

/** 五运配天干（line 508 十干 → 五运） */
export const GAN_WX = { 甲: '木', 乙: '木', 丙: '火', 丁: '火', 戊: '土', 己: '土', 庚: '金', 辛: '金', 壬: '水', 癸: '水' };

/** 五行生数/成数（line 454） */
export const SHENG_CHENG = { 木: { 生: 3, 成: 8 }, 火: { 生: 2, 成: 7 }, 土: { 生: 5, 成: 10 }, 金: { 生: 4, 成: 9 }, 水: { 生: 1, 成: 6 } };

/** 岁运（天干 → 五运 + 太过/不及 + 生成数）：阳干太过取成数、阴干不及取生数 */
export function ageWx(yearGan) {
  const wx = GAN_WX[yearGan];
  if (!wx) return null;
  const 阳 = STEMS.findIndex((s) => s.z === yearGan) % 2 === 0; // 甲丙戊庚壬=阳
  const t = 阳 ? '太过' : '不及';
  const num = 阳 ? SHENG_CHENG[wx].成 : SHENG_CHENG[wx].生;
  return { 运: wx + '运', 太过: 阳, 数: num, 判: `${wx}${t}（${num}）` };
}

/** 六气配五行 + 主气（line 1644） */
export const LIUQI = {
  厥阴: { 五行: '木', 气: '风', 性: '风木' },
  少阴: { 五行: '火', 气: '君火', 性: '君火' },
  太阴: { 五行: '土', 气: '湿', 性: '湿土' },
  少阳: { 五行: '火', 气: '相火', 性: '相火' },
  阳明: { 五行: '金', 气: '燥', 性: '燥金' },
  太阳: { 五行: '水', 气: '寒', 性: '寒水' },
};

/** 司天在泉（岁支 → 司天六气 + 在泉对冲） */
const B = BRANCHES.map((x) => x.z);
const SI_TIAN = { 子: '少阴', 午: '少阴', 丑: '太阴', 未: '太阴', 寅: '少阳', 申: '少阳', 卯: '阳明', 酉: '阳明', 辰: '太阳', 戌: '太阳', 巳: '厥阴', 亥: '厥阴' };
export function siTianZaiQuan(yearZhi) {
  const st = SI_TIAN[yearZhi];
  if (!st) return null;
  const i = B.indexOf(yearZhi);
  const zq = SI_TIAN[B[(i + 6) % 12]]; // 在泉 = 对冲位司天
  return { 司天: st, 在泉: zq, 司天气: LIUQI[st].气, 在泉气: LIUQI[zq].气 };
}

/** 正化/对化（line 454） */
export function zhengDui(gan) {
  // 甲己化土、乙庚化金、丙辛化水、丁壬化木、戊癸化火
  const HUA = { 甲: '土', 己: '土', 乙: '金', 庚: '金', 丙: '水', 辛: '水', 丁: '木', 壬: '木', 戊: '火', 癸: '火' };
  const wx = HUA[gan];
  return { 化: wx, 正化: SHENG_CHENG[wx].生, 对化: SHENG_CHENG[wx].成 };
}

export const misc = { GAN_WX, SHENG_CHENG, ageWx, LIUQI, siTianZaiQuan, zhengDui };
