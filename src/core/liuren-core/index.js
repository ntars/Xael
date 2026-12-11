/**
 * src/core/liuren-core/index.js —— 大六壬（四课装法 + 取用初传 + 课体判定）（§26 反推）
 *
 * 规则 ID：08-liuren-001（四课装法）
 * 原句：《六壬断案》「盖庚生于巳，寅生于亥……此课支来就干为干所制，名曰赘婿」；
 *   《六壬神课金口诀》四课装法：以日干、日支各上下相临为四课（干上神/干/支上神/支）。
 * 抽取：四课 = 干上神 + 日干（一、二课）、支上神 + 日支（三、四课）；上神由天盘加临地盘查得。
 * 规则 ID：08-liuren-002（取用初传）
 * 原句：《六壬断案》「术人多以第四课发用为元首……当以日遥克为用，卦名弹射」「今第一课卯加辰……不克，第二课寅加卯……不克，第三课辰加巳俱不克……是支课不足用也，当以日遥克为用」
 * 抽取：取用优先级 贼克（克我）> 重审（我克，取上克下）> 涉害 > 遥克（弹射）> 八专 > 伏吟 > 返吟；初传定后中末顺/逆推。
 * 规则 ID：08-liuren-003（课体判定）
 * 原句：《六壬断案》「润下课」「伏吟」「稼穑」「铸印」「赘婿」「斩关」「励德」诸课体。
 * 抽取：三传五行顺同（润下/炎上/从革/从革/稼穑）、干支相同（伏吟）、干支对冲（返吟）等课体标志。
 * 证据档：B（六壬断案取传/课体条文皆明文；逐式发用细则需互参全书，列 B）
 */
import { STEMS, BRANCHES, SEXAGENARY, GAN_WX_MAP, ZHI_WX_MAP } from '../common/constants.js';

const SHENG = { 木: '火', 火: '土', 土: '金', 金: '水', 水: '木' };
const KE = { 木: '土', 火: '金', 土: '水', 金: '木', 水: '火' };
function ke(a, b) { return KE[a] === b; } // a 克 b

/** 天盘加临：将某神将加于地盘，回推全周天（日干起，如「子将申」= 子加申） */
/** 上神：地盘某支上临的天盘支（天盘 = 将支 + 偏移，偏移 = 将支在地盘位置 - 子位，简化：上神 = (将支序 + 地盘支序) mod 12 的加临口径见 README） */
function upperOf(dayBranch, jiangBranch) {
  // 六壬天盘：将「将支」加于「日支」，则地盘支 X 上的天盘支 = X 顺移 (将支序 - 日支序) 位
  const b = BRANCHES.map((x) => x.z);
  const off = (b.indexOf(jiangBranch) - b.indexOf(dayBranch) + 12) % 12;
  return (zhi) => b[(b.indexOf(zhi) + off) % 12];
}

/**
 * 四课装法。
 * @param {string} dayGan 日干
 * @param {string} dayBranch 日支
 * @param {string} jiangBranch 将支（时辰所加之神，如「子将申」取申）
 * @returns {{ke1:string, ke2:string, ke3:string, ke4:string, upGan:string, upZhi:string}}
 */
export function fourLessons(dayGan, dayBranch, jiangBranch) {
  const b = BRANCHES.map((x) => x.z);
  const g = STEMS.map((x) => x.z);
  if (!g.includes(dayGan) || !b.includes(dayBranch) || !b.includes(jiangBranch)) return null;
  const off = (b.indexOf(jiangBranch) - b.indexOf(dayBranch) + 12) % 12;
  // 干上神：日干寄宫（《六壬大全》卷一·入手法「甲课寅兮乙课辰，丙戊课巳不须论，丁己课未庚申上，辛戌壬亥是其真，癸课原来丑宫坐」）上临地盘
  const ganHost = { 甲: '寅', 乙: '辰', 丙: '巳', 丁: '未', 戊: '巳', 己: '未', 庚: '申', 辛: '戌', 壬: '亥', 癸: '丑' }[dayGan];
  const upGan = b[(b.indexOf(ganHost) + off) % 12]; // 干上神（天盘）
  const upZhi = b[(b.indexOf(dayBranch) + off) % 12]; // 支上神（天盘）
  return {
    ke1: upGan, ke2: dayGan, // 一、二课（干上神/日干）
    ke3: upZhi, ke4: dayBranch, // 三、四课（支上神/日支）
    upGan, upZhi,
  };
}

/**
 * 取用初传（贼克/重审/遥克 优先级）。
 * @param {{ke1:string,ke2:string,ke3:string,ke4:string}} lessons 四课
 * @param {string} dayGan 日干
 * @returns {{chu:string, fa:'贼克'|'重审'|'遥克'|'伏吟'|'返吟', ke:string}}
 */
export function takeInitial(lessons, dayGan) {
  if (!lessons) return null;
  const gWx = GAN_WX_MAP[dayGan];
  const zWx = (z) => ZHI_WX_MAP[z];
  const { ke1, ke2, ke3, ke4 } = lessons;
  // 贼克：上神克干/支（课神克日干、支上神克支 → 克我者为贼）
  if (ke(zWx(ke1), gWx)) return { chu: ke1, fa: '贼克', ke: ke1 };
  if (ke(zWx(ke3), zWx(ke4))) return { chu: ke3, fa: '贼克', ke: ke3 };
  // 重审：干/支克上神（我克者为审，取上克下…此处我克上神）
  if (ke(gWx, zWx(ke1))) return { chu: ke1, fa: '重审', ke: ke1 };
  if (ke(zWx(ke4), zWx(ke3))) return { chu: ke3, fa: '重审', ke: ke3 };
  // 遥克（弹射）：日干遥克传神
  const b = BRANCHES.map((x) => x.z);
  for (const z of b) if (ke(gWx, zWx(z))) return { chu: z, fa: '遥克', ke: z };
  // 伏吟/返吟
  if (ke1 === ke2 && ke3 === ke4) return { chu: ke1, fa: '伏吟', ke: ke1 };
  return { chu: ke3, fa: '返吟', ke: ke3 };
}

/** 三传（初传定后顺/逆推，阳日顺阴日逆） */
export function threeTransmissions(chu, yang = true) {
  const b = BRANCHES.map((x) => x.z);
  const i0 = b.indexOf(chu);
  const dir = yang ? 1 : -1;
  return {
    chu,
    zhong: b[(i0 + dir + 12) % 12],
    mo: b[(i0 + 2 * dir + 24) % 12],
  };
}

/**
 * 课体判定（润下/炎上/从革/稼穑/伏吟/返吟）。
 * @param {{chu:string,zhong:string,mo:string}} t 三传
 * @returns {string[]} 课体标志列表
 */
export function keTi(t) {
  if (!t) return [];
  const wx = t.chu && ZHI_WX_MAP[t.chu];
  const seq = [t.chu, t.zhong, t.mo].map((z) => (z ? ZHI_WX_MAP[z] : null));
  const tags = [];
  // 三传同五行顺生 = 五行局（润下水/炎上火/从革金/从革土稼穑/曲直木）
  if (seq.every((w) => w === seq[0])) {
    tags.push({ 水: '润下', 火: '炎上', 金: '从革', 土: '稼穑', 木: '曲直' }[seq[0]] || '');
  }
  // 三传顺行同宫 = 伏吟，对冲 = 返吟
  if (t.chu === t.mo) tags.push('伏吟');
  if (t.chu !== t.mo && BRANCHES.indexOf(BRANCHES.find((x) => x.z === t.chu).z + 6) >= 0) {
    const i0 = BRANCHES.findIndex((x) => x.z === t.chu);
    if (BRANCHES[(i0 + 6) % 12].z === t.mo) tags.push('返吟');
  }
  return tags.filter(Boolean);
}

export const liurenCore = { fourLessons, takeInitial, threeTransmissions, keTi };
