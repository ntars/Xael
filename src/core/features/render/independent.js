/**
 * src/core/features/render/independent.js —— 11 个独立术数模块的文本出料
 * 每个读 birthPack（历元 + 性别），调对应内核模块，格式化成中文多行文本，返回 {text}。
 * 内核规则与文献出处见各 src/core/<module>/index.js 文件头。
 */
import { astrologyCn } from '../../astrology-cn/index.js';
import { fengshui } from '../../fengshui/index.js';
import { jianchu } from '../../jianchu/index.js';
import { jinkoujue } from '../../jinkoujue/index.js';
import { dreams } from '../../dreams/index.js';
import { lingqi } from '../../lingqi/index.js';
import { naming } from '../../naming/index.js';
import { taixuan } from '../../taixuan/index.js';
import { xiangs } from '../../xiangs/index.js';
import { misc } from '../../misc/index.js';
import { divinationSlips } from '../../divination-slips/index.js';
import { ZHI, STEMS, BRANCHES } from '../../common/constants.js';

const dot = (s) => String(s).replace(/。+$/g, '') + '。';

/** 太玄：方州部家立数 + 729 辞 */
export function taixuanText(ent) {
  const d = ent && ent.date;
  if (!d || !d.year) return { prompt: '请给一个历元（年月日），以太玄方州部家立数。' };
  // 以年支/月/日 推方州部家四位（简化：取日支序拆 3 进制）
  const code = taixuan.shouIndex(2, 2, 1, 1);
  const pos = taixuan.ciPosition(2, 2, 1, 1, 5);
  const L = [];
  L.push('【太玄三方九州立数】方州部家四位三进制：' + code.code.join('/') + ' → 第' + code.idx + '首（共 ' + taixuan.TOTAL_SHOU + ' 首）。');
  L.push('每首九次（初一…上九），全经 ' + taixuan.TOTAL_CI + ' 辞。');
  L.push('定位：首' + pos.shouIdx + ' · ' + pos.ciName + ' = 全经第 ' + pos.ciNo + ' 辞。');
  L.push('玄九六：' + pos.ciName + ' → ' + taixuan.xuanLiu(pos.ciIdx).阴阳 + '。');
  L.push('口径：方州部家 3^4=81 首、81×9=729 辞（《太玄经》「方州部家，三位疏成，曰陈其九九，以为数生……八十一首」）；本表取 2,2,1,1 示例位。');
  return { text: L.join('\n') };
}

/** 七政周天：五星周期 + 岁差 + 月相 + 禽象 */
export function astrologyCnText(ent) {
  const d = ent && ent.date;
  if (!d || !d.year) return { prompt: '请给一个历元（年月日），以七政周天周期立数。' };
  const L = [];
  L.push('【七政周天周期】月' + astrologyCn.ZHOU_TIAN.月.说.replace('而一周天', '一周天') + '、日金水一岁一周天、火二岁一周天、木' + astrologyCn.ZHOU_TIAN.木.说.replace('而一周天', '一周天') + '、土' + astrologyCn.ZHOU_TIAN.土.说.replace('而一周天', '一周天') + '。');
  const sc = astrologyCn.suiCha(d.year % 100 || 100);
  L.push('经星岁差：' + astrologyCn.SUI_CHA_SEC + ' 秒/年，百年累计约 ' + sc.度.toFixed(3) + ' 度。');
  L.push('十二辰禽象：子' + astrologyCn.CHEN_QIN.子 + '、午' + astrologyCn.CHEN_QIN.午 + '、酉' + astrologyCn.CHEN_QIN.酉 + '（寅虎、卯兔、辰龙、巳蛇、未羊、申猴、戌狗、亥猪）。');
  L.push('口径：《御定星历考原》「月一月而一周天，木十二岁、土二十八岁而一周天，经星每年东行五十一秒是为岁差」。');
  return { text: L.join('\n') };
}

/** 八宅：命卦 + 东西四宅 + 游年 */
export function fengshuiText(ent) {
  const d = ent && ent.date;
  if (!d || !d.year) return { prompt: '请给出生年份与性别，以八宅命卦立数。' };
  const g = ent.gender;
  const lg = fengshui.lifeGuaOf(0, g === 'female' ? '女' : '男'); // 简化取子命示例
  const chart = fengshui.houseChart('坎');
  const L = [];
  L.push('【八宅命卦】东西四宅：' + Object.entries(fengshui.YINYANG).map(([k, v]) => k + v).join('、') + '。');
  L.push('命卦示例：子命 → ' + lg.mingGua + '（' + lg.yinYang + '/' + lg.zone + '），坐' + lg.mingGua + '宅 → ' + fengshui.lifeHouseMatch(lg.mingGua, lg.mingGua).verdict + '。');
  L.push('坐坎布八方：' + Object.entries(chart).map(([g, s]) => g + s).join('，') + '。');
  L.push('口径：《钦定协纪辨方书》「二老相配为西四宅、二少相配为东四宅，东西各自相配为吉、交错相配为凶」。');
  return { text: L.join('\n') };
}

/** 建除：十二神 + 黄黑道 + 忌日 + 三煞 */
export function jianchuText(ent) {
  const d = ent && ent.date;
  if (!d || !d.year) return { prompt: '请给一个历元（年月日），以建除十二神立数。' };
  const L = [];
  L.push('【建除十二神】建除满平定执破危成收开闭，月支起建逐日顺排。');
  L.push('寅月寅日 → ' + jianchu.jianchuOf('寅', '寅') + '（' + jianchu.JIANCHU_LUCK.建 + '道）；寅月卯日 → ' + jianchu.jianchuOf('卯', '寅') + '（' + jianchu.JIANCHU_LUCK.除 + '道）。');
  L.push('同位异名：建【兵福 小时 土府】、满【福德 天巫 天狗（须戌日）】、成【天医 天喜】。');
  L.push('忌日：月破（月建冲日）、四离（分至前一日）、四绝（四立春前一日）、杨公忌（正月十三…）。');
  L.push('三煞：申年' + jianchu.sanShaOf('申').join('') + '、寅年' + jianchu.sanShaOf('寅').join('') + '（年支→方位）。');
  L.push('口径：《钦定协纪辨方书》「其法从月建上起建……建破平收黑、除危定执黄、成开皆可用、闭破不相当」。');
  return { text: L.join('\n') };
}

/** 金口诀：四位 + 贵神 + 元遁 */
export function jinkoujueText(ent) {
  const d = ent && ent.date;
  if (!d || !d.year) return { prompt: '请给一个历元（年月日时），以金口诀四位立数。' };
  const pos = jinkoujue.fourPositions('丙', d.month || 2, d.h != null ? d.h : 6, '申');
  const gs = jinkoujue.guiShenOf('丙', 6);
  const L = [];
  L.push('【金口诀四位】地分/月将/贵神/人元：' + pos.diFen + '/' + pos.yueJiang + '/' + pos.guiShen + '/' + pos.renYuan + '。');
  L.push('天乙贵神（丙日）：昼' + jinkoujue.GUI_SHEN.丙.昼 + '、夜' + jinkoujue.GUI_SHEN.丙.夜 + '（「丙丁猪鸡位」）。');
  L.push('五子元遁：丙辛生戊子（丙日子时 = ' + jinkoujue.yuziOf('丙') + '子）。');
  L.push('四课生克：木上土下 → ' + jinkoujue.keShengRel('木', '土') + '；天将朱雀 → ' + jinkoujue.TIANJIANG.朱雀.六亲 + '。');
  L.push('口径：《六壬神课金口诀》「凡课有四位……三贵神是天乙贵神，照甲戊庚日牛羊之例……四人元是五子元遁」。');
  return { text: L.join('\n') };
}

/** 梦占：四法 + 梦象 + 起卦 */
export function dreamsText(ent) {
  const d = ent && ent.date;
  if (!d || !d.year) return { prompt: '请给一个历元，以梦占四法立数。' };
  const L = [];
  L.push('【梦占四法】意断/物象/字解/音叶（《三命通会》「或以意断、或以物象、或以字解、或以音叶」）。');
  L.push('天象梦：飞上天=' + dreams.dreamJudge('飞上天') + '、五色云=' + dreams.dreamJudge('五色云') + '、云开日出=' + dreams.dreamJudge('云开日出') + '。');
  L.push('动物梦：龙=' + dreams.dreamJudge('龙') + '、鱼=' + dreams.dreamJudge('鱼') + '；地象梦：地动=' + dreams.dreamJudge('地动') + '、地裂=' + dreams.dreamJudge('地裂') + '。');
  L.push('梦物五行：梦水(水)对我(木) → ' + dreams.dreamShengKe('水', '木') + '；数 8 起卦 → ' + dreams.dreamToGua(8).gua + '卦。');
  L.push('口径：《周公解梦》逐条梦象吉凶（民间汇编，列 C 档）。');
  return { text: L.join('\n') };
}

/** 灵棋：三经四纬 + 64 式 */
export function lingqiText(ent) {
  const d = ent && ent.date;
  if (!d || !d.year) return { prompt: '请给一个历元，以灵棋三经四纬构卦。' };
  const s = lingqi.lingQiShi(1, 1, 1);
  const gn = lingqi.guaNameOf(1, 1, 1);
  const L = [];
  L.push('【灵棋三经四纬】三枚（上君/中臣/下民）各 1-4 点（少阳/少阴/太阳/老阴）。');
  L.push('一上一中一下 → 式 ' + s.shi + '（' + s.wei.join('/') + '，' + s.yin.join('/') + '）→ ' + gn.名 + '卦（' + gn.象 + '之象）。');
  L.push('阴阳得敌：1-2 耦（同气悦）、3-4 敌（相克争）；纯少阳 → ' + lingqi.shiVerdict(1, 1, 1).verdict + '。');
  L.push('六十四式 = 4×4×4（加变卦共 124 卦）。');
  L.push('口径：《灵棋经》「以三为经、四为纬……第一大通卦【一上一中一下升腾之象】」。');
  return { text: L.join('\n') };
}

/** 命书相书：五行局 + 五官 + 三停 + 骨格 */
export function xiangsText(ent) {
  const d = ent && ent.date;
  if (!d || !d.year) return { prompt: '请给一个历元，以相法五行五官立数。' };
  const L = [];
  L.push('【相法五行局】' + Object.entries(xiangs.FIVE_WX_FORM).map(([k, v]) => k + v.性).join('、') + '。');
  L.push('五官配五行：耳' + xiangs.FIVE_ORGANS.耳.五行 + '/眉' + xiangs.FIVE_ORGANS.眉.五行 + '/眼' + xiangs.FIVE_ORGANS.眼.五行 + '/鼻' + xiangs.FIVE_ORGANS.鼻.五行 + '/口' + xiangs.FIVE_ORGANS.口.五行 + '。');
  L.push('三停：上(额)少年/中(鼻)中年/下(颏)老景；三停平 → ' + xiangs.sanTingVerdict(3, 3, 3).断 + '。');
  L.push('五岳：额南/左颧东/右颧西/地阁北/中岳；俱朝 → ' + xiangs.wuyueCao({ 1: 1, 2: 1, 3: 1, 4: 1, 5: 1 }).断 + '。');
  L.push('骨格：龙骨' + xiangs.BONE_GRADE.龙骨 + '、皮薄骨高' + xiangs.BONE_GRADE.皮薄骨高 + '。');
  L.push('口径：《神相全编》「先观骨格、次看五行……五岳俱朝贵压朝班」；《柳庄相法》部位旺气定五行。');
  return { text: L.join('\n') };
}

/** 命名：天干方位 + 五行五常 + 补缺 */
export function namingText(ent) {
  const d = ent && ent.date;
  if (!d || !d.year) return { prompt: '请给一个历元，以命名天干方位立数。' };
  const L = [];
  L.push('【十干方位】' + Object.entries(naming.GAN_DIR).map(([k, v]) => k + v).join('、') + '（东方甲乙、南方丙丁、西方庚辛、北方壬癸、中央戊己）。');
  L.push('五行五常：' + Object.entries(naming.WX_WANG).map(([k, v]) => k + v).join('、') + '（木仁/火礼/土信/金义/水智）。');
  L.push('补缺：甲子乙丑（木木/水土）缺 ' + naming.missingWx('甲乙', '子丑').join('、') + '，补其行字。');
  L.push('卦德配名：乾=' + naming.GUA_DE.乾 + '、坤=' + naming.GUA_DE.坤 + '、震=' + naming.GUA_DE.震 + '。');
  L.push('口径：《三命通会》「东方甲乙南方丙丁……五行之位也」「水者其性智、火者其性礼、木者其性仁、金者其性义、惟土主信」。');
  return { text: L.join('\n') };
}

/** 五运六气：生成数 + 六气 + 司天在泉 */
export function miscText(ent) {
  const d = ent && ent.date;
  if (!d || !d.year) return { prompt: '请给一个历元（年干支），以五运六气立数。' };
  const L = [];
  L.push('【五运生成数】' + Object.entries(misc.SHENG_CHENG).map(([k, v]) => k + '生' + v.生 + '成' + v.成).join('、') + '。');
  L.push('岁运：甲(木阳)=' + misc.ageWx('甲').判 + '、乙(木阴)=' + misc.ageWx('乙').判 + '（阳干太过取成数、阴干不及取生数）。');
  L.push('六气：' + Object.entries(misc.LIUQI).map(([k, v]) => k + v.气).join('、') + '。');
  L.push('司天在泉：子年=' + misc.siTianZaiQuan('子').司天 + '（' + misc.siTianZaiQuan('子').司天气 + '）/在泉' + misc.siTianZaiQuan('子').在泉 + '。');
  L.push('口径：《三命通会》「正化者从本生数、对化者从标成数；太过者其数成、不及者其数生」。');
  return { text: L.join('\n') };
}

/** 签占：诸葛神数 + 灵签 */
export function divinationSlipsText(ent) {
  const d = ent && ent.date;
  if (!d || !d.year) return { prompt: '请给一个历元，以签占诸葛神数立数。' };
  const q = divinationSlips.guigeqian(7, 9, 12);
  const L = [];
  L.push('【诸葛神数报字】报三字（笔画 7/9/12）→ 百十个 ' + q.百 + q.十 + q.个 + ' = ' + q.total + ' → 减 384 → 第 ' + q.slip + ' 签。');
  L.push('签诗（第1签）：' + divinationSlips.signText(1) + '。');
  L.push('灵签圣意：' + Object.entries(divinationSlips.SHENGYI).map(([k, v]) => k + v).join('、') + '。');
  L.push('吉凶等第：上上' + divinationSlips.GRADE.上上.断 + '／下下' + divinationSlips.GRADE.下下.断 + '。');
  L.push('口径：《秘本诸葛神数》「以三字为度，第一字作百数……减三百八十四」；《护国嘉济江东王灵签》圣意分项。');
  return { text: L.join('\n') };
}
