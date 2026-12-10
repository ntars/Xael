/* 生成 src/ui/pan-data.js：盘环数据与底本引文偏移一律机器取自随包底本原文。
 * 跑法：node scripts/pan-gen.mjs —— 只读 .work/books/*.txt（构建期中间产物，§28 不随包），只写 src/ui/pan-data.js。
 * 任何一条对不上原文就报错退出，不写文件。 */
import fs from 'node:fs';
/* 卦爻之序、宫数之位，另与自研内核的既有表互校：两处不合即不写文件。 */
import { BAGUA } from '../../src/core/common/hexagrams.js';
import { GONG } from '../../src/core/geomancy/eight-mansions.js';
import { JIANCHU_NAMES } from '../../src/core/almanac/twelve-officers.js';
import { SHENG12, SAN_HE } from '../../src/core/six-lines/strength.js';
import { SHENSHA_TABLES } from '../../src/core/four-pillars/symbolic-stars.js';
import { WX_SHENG, WX_KE } from '../../src/core/six-lines/tables.js';
import { GAN_WX_MAP, ZHI_WX_MAP, STEMS, BRANCHES, CANGGAN, shiShen } from '../../src/core/common/constants.js';
import { keYingOf } from '../../src/core/mystic-gates/patterns.js';
import { purpleStarChart } from '../../src/core/purple-star/chart.js';
import { COMMAND_TABLE, COMMAND_NOTES } from '../../src/core/four-pillars/month-command.js';
import { quge } from '../../src/core/four-pillars/patterns.js';
/* 第二十四盘另取内核历日之表：排月、节气与日序，实测之数以当场生成，不人工填数。 */
import { lunarYearStructure, leapMonth } from '../../src/core/calendar/lunisolar.js';
import { solarTermsTable, QI_ONLY } from '../../src/core/calendar/solar-terms.js';
import { dayNo, fromDayNo } from '../../src/core/calendar/julian.js';
/* 第二十五盘另取内核毕法赋之目录：一百法之名、次、卷次与判定之条，与底本两通条头当场相校。 */
import { BIFA, JUDGED, BIFA_YI_NAMES } from '../../src/core/six-ren/bifa.js';

const BOOK = new URL('../.work/books/', import.meta.url).pathname;
const OUT = new URL('../src/ui/pan-data.js', import.meta.url).pathname;
const T = {};
for (const id of ['b01', 'b02', 'b03', 'b05', 'b08', 'b10', 'b11', 'b12', 'b14', 'b19', 'b20', 'b21']) T[id] = fs.readFileSync(BOOK + id + '.txt', 'utf8');
const flat = (s) => s.replace(/\s+/g, '');
const fail = (m) => { console.error('FAIL ' + m); process.exit(1); };

/* 在书内取一段引文：从 from 起、到 to 末（含），返回 {book,start,end,quote} */
function cite(book, from, to, opts = {}) {
  const t = T[book];
  const s = t.indexOf(from);
  if (s < 0) fail(book + ' 找不到起句 ' + from);
  const e = to === from ? s + to.length : t.indexOf(to, s);
  if (e < s) fail(book + ' 找不到止句 ' + to);
  const end = e + to.length;
  const quote = opts.flat ? flat(t.slice(s, end)) : t.slice(s, end);
  if (!quote.length || quote.length > (opts.max || 900)) fail(book + ' 引文长度异常 ' + quote.length);
  return { book, start: s, end, quote };
}

const CN = { 〇: 0, 零: 0, 一: 1, 二: 2, 三: 3, 四: 4, 五: 5, 六: 6, 七: 7, 八: 8, 九: 9 };
const num = (s) => (s === '十' ? 10 : s.includes('十')
  ? ((s.indexOf('十') === 0 ? 1 : CN[s[0]]) * 10) + (s.length > s.indexOf('十') + 1 ? CN[s.slice(-1)] || 0 : 0) : CN[s]);
const need = (id, s) => { const i = T[id].indexOf(s); if (i < 0) fail(id + ' 找不到 ' + s); return i; };

/* ── 一 二十八宿宿度 ── */
const XIU_T = flat(T.b02.slice(T.b02.indexOf('虚八度'), T.b02.indexOf('以上共三百三十八度')));
const XIU = [...XIU_T.matchAll(/([角亢氐房心尾箕斗牛女虚危室壁奎娄胃昴毕觜参井鬼柳星张翼轸])([一二三四五六七八九十]+)度/g)]
  .map((m) => ({ n: m[1], du: num(m[2]) }));
if (XIU.length !== 27) fail('宿度只取到 ' + XIU.length + ' 宿');
XIU.splice(XIU.findIndex((x) => x.n === '参') + 1, 0, { n: '觜', du: 0, note: '附参' });
const DU_SUM = XIU.reduce((a, x) => a + x.du, 0);
if (DU_SUM !== 338) fail('正度和 ' + DU_SUM + ' 不等于底本所计 338');
if (DU_SUM + XIU.filter((x) => x.du).length !== 365) fail('加初度不等于周天 365');
const ZHOU_TIAN = DU_SUM + XIU.filter((x) => x.du).length;

/* ── 二 七十二候 ── */
const QI24 = ['立春', '雨水', '惊蛰', '春分', '清明', '谷雨', '立夏', '小满', '芒种', '夏至', '小暑', '大暑',
  '立秋', '处暑', '白露', '秋分', '寒露', '霜降', '立冬', '小雪', '大雪', '冬至', '小寒', '大寒'];
const HOU_T = flat(T.b11.slice(T.b11.indexOf('汲冢周书曰立春之日东风解冻'), T.b11.indexOf('是则五日一候'))).replace(/【[^】]*】/g, '');
const HOU = [];
QI24.forEach((qi, i) => {
  const a = HOU_T.indexOf(qi + '之日') + qi.length + 2;
  const b = i + 1 < 24 ? HOU_T.indexOf(QI24[i + 1] + '之日') : HOU_T.length;
  const seg = HOU_T.slice(a, b).split('又五日').filter(Boolean);
  if (seg.length !== 3) fail(qi + ' 取到 ' + seg.length + ' 候');
  seg.forEach((name, k) => HOU.push({ qi, k: k + 1, name }));
});
if (HOU.length !== 72) fail('候数 ' + HOU.length);
/* 底本异文（【今作…】）另存，界面用正文、面板列异文 */
const HOU_ALT = {};
[...flat(T.b11.slice(T.b11.indexOf('汲冢周书曰立春之日东风解冻'), T.b11.indexOf('是则五日一候')))
  .matchAll(/([\u4e00-\u9fa5]{2,7})【今作([\u4e00-\u9fa5]{2,7})】/g)].forEach((m) => { HOU_ALT[m[1]] = m[2]; });

/* ── 三 十二月建·十二次·月将·辟卦 ── */
const BG = flat(T.b11.slice(T.b11.indexOf('十二月辟卦'), T.b11.indexOf('二十四方位')));
const JIANG_OF = {};   /* 支 → 次 */
[...BG.slice(BG.indexOf('其日月所会之宫谓之月将')).matchAll(/([\u4e00-\u9fa5]{2})([子丑寅卯辰巳午未申酉戌亥])也/g)]
  .forEach((m) => { JIANG_OF[m[2]] = m[1]; });
const SHEN_OF = {};    /* 支 → 十二神 */
[...BG.matchAll(/([子丑寅卯辰巳午未申酉戌亥])曰([\u4e00-\u9fa5]{2})/g)].forEach((m) => { SHEN_OF[m[1]] = m[2]; });
if (Object.keys(JIANG_OF).length !== 12 || Object.keys(SHEN_OF).length !== 12) fail('月将或十二神不全');
const MON = ['正月', '二月', '三月', '四月', '五月', '六月', '七月', '八月', '九月', '十月', '十一月', '十二月'];
const YUE = [...BG.matchAll(/月建([\u4e00-\u9fa5])([\u4e00-\u9fa5]{1,3}?)卦/g)].slice(0, 12)
  .map((m, i) => {
    const jian = m[1] === '已' ? '巳' : m[1];
    const inline = new RegExp('日月会于([\\u4e00-\\u9fa5]{2})而斗建' + m[1]).exec(BG);
    const ci = (inline ? inline[1] : '') || JIANG_OF[jian === '巳' ? '申' : jian === '申' ? '巳' : jian];
    return { month: MON[i], jian, gua: m[2] === '干' ? '乾' : m[2], ci };
  });
if (YUE.some((x) => !x.ci || !x.gua)) fail('十二月表不全 ' + JSON.stringify(YUE));

/* ── 四 二十四方位与节气应方位 ── */
const FW = flat(T.b11.slice(T.b11.indexOf('四正四隅分配八卦'), T.b11.indexOf('二十四气应二十四方位')));
const FANG = [...FW.matchAll(/([\u4e00-\u9fa5])([干乾坤艮巽子午卯酉])([\u4e00-\u9fa5])也/g)]
  .map((m) => ({ mid: m[2] === '干' ? '乾' : m[2], trio: m[1] + (m[2] === '干' ? '乾' : m[2]) + m[3] }));
if (FANG.length !== 8 || FANG.reduce((a, x) => a + 3, 0) !== 24) fail('二十四方位分组不全');
const QA = flat(T.b11.slice(T.b11.indexOf('二十四气应二十四方位') + 10, T.b11.indexOf('日岀入昼夜时刻')));
const QIFANG = [...QA.matchAll(new RegExp('(' + QI24.join('|') + ')([\\u4e00-\\u9fa5])', 'g'))]
  .map((m) => ({ qi: m[1], shan: m[2] === '干' ? '乾' : m[2] }));
if (QIFANG.length !== 24) fail('节气应方位 ' + QIFANG.length);
if (QI24.some((q, i) => QIFANG[i] && QIFANG[i].qi !== q)) fail('节气应方位次序与节气表不符');

/* ── 五 十二律吕 ── */
const LV = flat(T.b11.slice(T.b11.indexOf('曹震圭曰'), T.b11.indexOf('汉书律厯志')));
const LU = {};
[...LV.matchAll(/([子丑寅卯辰巳午未申酉戌亥已])为([\u4e00-\u9fa5]{2})/g)].forEach((m) => { LU[m[1] === '已' ? '巳' : m[1]] = m[2]; });
[...LV.matchAll(/([子丑寅卯辰巳午未申酉戌亥])于律为([\u4e00-\u9fa5]{2})/g)].forEach((m) => { LU[m[1]] = m[2]; });
const ZHI = '子丑寅卯辰巳午未申酉戌亥'.split('');
if (ZHI.some((z) => !LU[z])) fail('十二律不全：缺 ' + ZHI.filter((z) => !LU[z]).join(''));

/* ── 六 先天八卦方位（协纪引邵子）── */
const BGW = flat(T.b21.slice(T.b21.indexOf('邵子曰干南坤北'), T.b21.indexOf('邵子曰干南坤北') + 120));
/* 盘面轴向：南上北下、左东右西（中国古式），自南顺时针历西南、西、西北、北、东北、东、东南 */
const FAC = { 南: 0, 西南: 45, 西: 90, 西北: 135, 北: 180, 东北: 225, 东: 270, 东南: 315 };
const BAGUA_FANG = {};
[...BGW.matchAll(/([干乾坤震巽坎离艮兑])(?:居)?([东南西北]{1,2})/g)].forEach((m) => {
  if (FAC[m[2]] == null) return;
  BAGUA_FANG[m[1] === '干' ? '乾' : m[1]] = { fang: m[2], deg: FAC[m[2]] };
});
if (Object.keys(BAGUA_FANG).length !== 8) fail('先天八卦方位取到 ' + Object.keys(BAGUA_FANG).length + ' 卦：' + BGW.slice(0, 60));

/* ── 七 罗经十二层与三针 ── */
const LUOCENG = cite('b21', '罗经体制不一', '皆属缝针所以消砂纳水者也', { flat: true, max: 400 });
const SANREN = cite('b21', '盘针之法汉初只用十二支', '若定方向则用正针消砂纳水则用缝针', { flat: true, max: 520 });
const CITES = {
  xiudu: cite('b02', '二十八宿度数，自立春日始虚初度', '二十八宿度数，自立春日始虚初度'),
  xiuduSum: cite('b02', '以上共三百三十八度', '足周天三百六十五度也。'),
  tiandu: cite('b02', '《历书》曰：', '言每分八。'),
  hou72: cite('b11', '汲冢周书曰立春之日东风解冻', '是则五日一候'),
  hou72end: cite('b11', '一嵗七十二候所以验天地之气', '即尧典分命申命之意也'),
  yongshi: cite('b11', '厯例曰立春木立夏火立秋金立冬水', '总三百有六十而嵗成矣'),
  pigua: cite('b11', '十二月辟卦', '十二月二阳之月临二阳之卦故以配之'),
  yuejiang: cite('b11', '其日月所会之宫谓之月将', '月建运天道而左旋为天关月将禀地道而右转为地轴'),
  fangwei: cite('b11', '四正四隅分配八卦', '庚酉辛'),
  qifang: cite('b11', '立春艮雨水寅惊蛰甲', '大寒丑四'),
  lulv: cite('b11', '曹震圭曰', '皆以隂吕配之故属隂'),
  jiazi: cite('b01', '尝观笔谈论六十甲子纳音', '阴阳相错而生变化'),
  luoceng: LUOCENG,
  sanren: SANREN,
  bagua: cite('b21', '邵子曰干南坤北', '所谓先天之学也'),
  jiugong: cite('b08', '请于京城置九宫坛', '符于遁甲'),
  hetu: cite('b21', '河图一六为水居北', '此五行相生之序也'),
  luoshu: cite('b21', '洛书戴九履一', '此五行相尅之序也'),
  tiandishu: cite('b11', '河图则天一地二', '除十用九之说'),
  shengshu: cite('b01', '天地之数各不过五', '是也'),
  luoshu15: cite('b11', '通书云九宫者', '纵横斜皆成十五'),
  xianxu: cite('b21', '系辞传曰易有太极', '艮坤为太隂'),
  xianpei: cite('b21', '啓□附论曰洛书九数虚中五', '其数偶故为隂'),
  houfang: cite('b11', '干南坤北离东坎西', '是谓后天八卦'),
  houpei: cite('b21', '啓□附论曰火上水下', '则所从来远矣'),
  richao: cite('b02', '太阳过宫', '在斗三度，二十七日满。'),
  fenyeVerse: cite('b02', '角亢氐一总在辰', '轸十还归在于辰。'),
  fenyeZhou: cite('b02', '今钦天监分配州郡', '并从晋志'),
  tiyao: cite('b02', '又所载十二宫分野', '姑仍其旧録之'),
  meihuaQi: cite('b12', '年月日为上卦', '以六除，余数作动爻。'),
  meihuaYao: cite('b12', '凡起动爻，以重卦总数除六', '取爻当以时加之。'),
  meihuaHu: cite('b12', '互卦只用八卦', '互其变卦。'),
  meihuaTi: cite('b12', '体用云者', '四季之月坎是也。'),
  jianchuLi: cite('b21', '厯书曰厯家以建除满平定执破危成收开闭', '顺行十二辰是也'),
  jianchuHuai: cite('b21', '淮南子曰正月建寅则寅为建', '丑为闭主太隂'),
  sheng12Zhang: cite('b05', '长生、沐浴、冠带、临官', '不必用之。'),
  sheng12Table: cite('b05', '金长生在巳', '绝在巳'),
  sheng12Li: cite('b05', '且如主事爻属木', '其馀仿此'),
  changshengJue: cite('b03', '长生，沐浴，官带', '余可类推'),
  sanheGe: cite('b03', '申子辰会成水局', '亥卯未会成木局．'),
  sishiChun: cite('b01', '播于四时如春则木旺火相土死金囚水休', '背之以休废死絶成功者退'),
  wuxu: cite('b11', '曹震圭曰五虚者四时逢絶之辰也', '冬水旺寅午戌火絶也'),
  /* 第十九盘：神煞查法。所引皆起例、得名之理与两派之异，不及任何判语。 */
  ssQin: cite('b11', '十二辰禽象子鼠丑牛', '亥猪'),
  ssGuiQi: cite('b11', '阳贵以甲加丑逆行', '故亦得丑未'),
  ssGuiZhu: cite('b01', '如甲禄寅以寅加寅顺数至丑即为本家', '夜贵以申起一如寅法'),
  ssGuiJiao: cite('b01', '是贵分有定位', '泥而不通矣'),
  ssGuiGe: cite('b11', '歌曰庚戊见牛甲在羊', '六辛逢虎贵为阳'),
  ssTaiji: cite('b01', '太极者太初也始也', '得辰戌丑未为正库'),
  ssWenchang: cite('b01', '有文昌贵甲人蛇口乙猪头', '六壬卯位癸逢牛'),
  ssLu: cite('b01', '便以甲乙配同寅卯居东', '所以四宫无禄'),
  ssRenZheng: cite('b01', '卯者甲之正位', '为阴水之极'),
  ssRenLi: cite('b01', '故羊刃常居禄前一辰', '十干中正处是也'),
  ssJinyu: cite('b01', '故金轝常居禄前二辰', '辰为金轝是也'),
  ssHongyan: cite('b01', '甲乙逢午丙寅丁未戊子己辰庚戌辛酉壬巳癸申', '为红艶煞'),
  ssYima: cite('b01', '寅午戌生人马在申', '而五阳干乘之'),
  ssYimaShu: cite('b01', '火局在申水局在寅金局在亥木局在己', '木局在己'),
  ssYimaLi: cite('b11', '曹震圭曰驿马者五行将病得见妻子', '壬为子也'),
  ssXichi: cite('b01', '万物暗昧之时', '沐浴之宫是也'),
  ssTaohua: cite('b01', '亥卯未在子己酉丑在午', '为桃花煞'),
  ssJiangGai: cite('b01', '将星处乎中军', '华葢张乎库土是也'),
  ssJie: cite('b01', '水絶在巳申子辰以巳为刼煞', '以申为刼煞'),
  ssZai: cite('b01', '如申子辰将星在子', '是灾煞也'),
  ssWang: cite('b01', '水生木申子辰以亥为亡神', '以寅为亡神'),
  ssTiande: cite('b11', '堪舆经曰天德者正月丁', '十二月庚'),
  ssTiandeLi: cite('b11', '曹震圭曰四孟之月以隂干为天徳者', '故以阳干为德也'),
  ssTiandeYin: cite('b01', '子天徳在巽月徳在壬', '亥天徳在乙月徳在甲'),
  ssYuede: cite('b11', '厯例曰月德者正五九月在丙', '四八十二月在庚'),
  ssTianyiYue: cite('b11', '厯例曰天医者正月起戌顺行十二辰', '顺行十二辰'),
  ssTianyiLi: cite('b11', '曹震圭曰天医者三合后辰', '戌为寅之后辰是也'),
  ssTianxiTong: cite('b01', '此外又有天喜神', '春戌夏丑秋辰冬未'),
  ssTianxiLi: cite('b11', '厯例曰春午夏丑秋辰冬未', '夏丑秋辰冬未'),
  ssTianxiCao: cite('b11', '谓春木生火为子', '未以未为天喜也'),
  ssTianxiZong: cite('b21', '选择宗镜曰天喜者正月戌', '故曰天喜'),
  ssGuchen: cite('b01', '如亥子丑逐方三位', '皆依此推'),
  ssYuan: cite('b01', '是以阳男阴女在冲前一位支辰', '余干午未半之'),
  ssFuxing: cite('b01', '乃甲人见丙寅丙子乙人见丁亥丁丑', '遁得本旬中真食神'),
  /* 第二十盘：六十甲子日柱神煞格。所引皆列日、定名与所以然之文，判语之句不入抽取、不入引文。 */
  jzXun: cite('b21', '如甲禄在寅乙禄在夘甲辰旬寅卯空故甲辰乙巳为无禄也', '癸亥为无禄也'),
  jzShe: cite('b01', '有天赦日春戊寅夏甲午秋戊申冬甲子', '乃天四时専气生育万物'),
  jzSheLi: cite('b11', '天寳厯曰天赦者赦过宥罪之辰也', '地之成立子午寅申'),
  jzSheLiPei: cite('b11', '故以甲戊配成天赦', '故以甲戊配成天赦'),
  jzSheLiJu: cite('b11', '厯例曰春戊寅夏甲午秋戊申冬甲子是也', '冬甲子是也'),
  jzSheCao: cite('b11', '曹震圭曰天赦者乃天之赦过宥罪之神也', '若戊子则以土克水'),
  jzFei: cite('b01', '有四废日春庚申夏壬子秋甲寅冬丙午', '废者囚死无用之谓也'),
  jzFeiLi: cite('b11', '厯例曰春庚申辛酉夏壬子癸亥秋甲寅乙卯冬丙午丁巳', '福徳不临之辰'),
  jzFeiTong: cite('b11', '通书云春以庚辛为废', '谓之支干连见'),
  jzFeiCao: cite('b11', '曹震圭曰四废者干支俱絶也', '他仿此'),
  jzBai: cite('b01', '六甲旬中十个日値禄入空亡', '乙丑等日皆仿此'),
  jzBaiYuan: cite('b01', '元白经曰十恶都来十个辰', '丁巳年见癸亥日'),
  jzBaiRen: cite('b02', '十恶大败日乃无禄之日也', '故为无禄之日'),
  jzBaiTong: cite('b21', '通书云甲辰乙巳庚辰辛巳丙申戊戌丁亥己丑壬申癸亥', '故云无禄'),
  jzCuo: cite('b01', '阴阳差错煞', '十二日也'),
  jzGang: cite('b01', '壬辰庚戌与庚辰戊戌魁罡四座神', '魁罡四座神'),
  jzGangMing: cite('b01', '辰是水库属天罡', '天冲地击'),
  jzGangJiao: cite('b01', '按此格俱用辰戌独天干少异', '不必拘论'),
  jzDe: cite('b01', '此格止有五日甲寅丙辰戊辰庚辰壬戌', '故名日德也'),
  jzDePing: cite('b14', '日德有五', '日是也'),
  jzGui: cite('b14', '日贵者何', '癸卯耳'),
  jzGuiShi: cite('b14', '日贵有时法类同', '夜要夜贵矣'),
  jzLuan: cite('b01', '乃乙巳丁巳辛亥戊申甲寅', '壬子等日'),
  jzLuanMing: cite('b01', '孤鸾寡鹄煞', '孤鸾寡鹄煞'),
  /* 第二十一盘：奇门十干克应八十一格。所引皆条首之名与定名之句，名下一句断语不入抽取、不入引文。 */
  gyHead: cite('b08', '天地定位，山泽通气', '混而成之'),
  gyJi: cite('b08', '昔日举要计一百干', '留甲十干寄戊同安'),
  gyYi: cite('b08', '甲子戊、甲戌己', '则仪用即甲用'),
  gySanqi: cite('b08', '乙为日奇、丙为月奇', '故名三奇'),
  gyBu: cite('b08', '一宫起甲子戊', '九宫起乙奇'),
  gyLong: cite('b08', '金为太白，又名：白虎。木为青龙', '木为青龙'),
  gyF1: cite('b08', '丙加甲兮鸟跌穴格', '甲加丙兮龙返首'),
  gyF2: cite('b08', '六乙加辛龙逃走', '六辛加乙虎猖狂'),
  gyF3: cite('b08', '朱雀投江丁向癸', '螣蛇夭矫癸加丁'),
  gyF4: cite('b08', '天甲加地丙，名青龙返首格', '名青龙返首格'),
  gyF5: cite('b08', '天丙加地甲，乃飞鸟跌穴格', '乃飞鸟跌穴格'),
  gyF6: cite('b08', '天癸加地丁，名为螣蛇夭矫格', '名为螣蛇夭矫格'),
  gyF7: cite('b08', '六辛加六乙，名白虎猖狂格', '名白虎猖狂格'),
  gyF8: cite('b08', '盖乙属木为青龙，故乙加辛为青龙逃走', '为青龙逃走'),
  gyR1: cite('b08', '六甲加甲；青龙出地', '青龙出地'),
  gyR2: cite('b08', '六癸加癸：天网高张', '天网高张'),
  gyR3: cite('b08', '六辛加卒；狱入自刑', '狱入自刑'),
  gyR4: cite('b08', '六丁交辛；朱雀入狱', '朱雀入狱'),
  /* 第二十二盘：紫微十干四化与禄存三星。所引皆诀文、题与自注之例，诸星庙旺与断语诸论不入抽取、不入引文。 */
  shuaTi: cite('b19', '安禄权科忌四星变化诀 论生年干', '挟火而化'),
  shuaJue: cite('b19', '甲廉破武阳为伴', '癸破巨阴贪狼停'),
  shuaZhu: cite('b19', '如甲生人廉贞化禄', '太阳化忌是也，余仿此。'),
  lucunTi: cite('b19', '安禄存星诀 论本生年干', '论本生年干'),
  lucunJue: cite('b19', '甲生禄存在寅宫', '壬禄在亥癸禄子。'),
  lucunYang: cite('b19', '此二星随禄存安之', '亥宫安陀罗，余仿此。'),
  /* 第二十三盘：月令十二支取格。所引皆取格之则与名目之定义；底本成败、喜忌、运宜运忌之断不入抽取、不入引文。 */
  geYong: cite('b10', '八字用神，专求月令，以日干配月令地支', '格局分焉。'),
  geMing: cite('b10', '此所以水同生木，而印有偏正', '而局有官煞也。'),
  geBiLing: cite('b10', '然亦有月令无用神者', '非用而即用神也。'),
  geZaQi: cite('b10', '四墓者，杂气也', '杂而不杂也。'),
  geTou: cite('b10', '何谓透干？', '则透与会并用。'),
  geYangren: cite('b10', '阳刃者，劫我正财之神', '故为阳刃。'),
  geJianlu: cite('b10', '建禄者，月建逢禄堂也', '别取财官煞食为用。'),
  geTouQing: cite('b10', '何谓透清？', '之类是也。'),
  geRen: cite('b01', '故支中所藏者主命', '以命术言之为月令用神', { flat: true }),
  gePro: cite('b01', '如正月建寅', '庚金墓库五日巳土一十八日', { flat: true }),
  geTab: cite('b01', '正月寅【立春雨水】', '癸七日辛五日', { flat: true }),
  geYj: cite('b01', '再考玉井则以甲丙庚壬', '共计三百六十日', { flat: true }),
  geZx: cite('b01', '故以金木水火分旺四时', '共三百六十日乃成嵗焉', { flat: true }),
  /* 第二十四盘：定朔定气历日。所引皆朔晦定名、置闰归余与章法之数；底本朔忌、晦忌、弦忌之宜忌不入抽取、不入引文。 */
  liShuo: cite('b11', '按朔者日月交防之辰也', '故日食在朔', { flat: true }),
  liXian: cite('b11', '月犹银丸受光含影', '哉生明也', { flat: true }),
  liWang: cite('b11', '按望日者日月相望之辰也', '故月食在望', { flat: true }),
  liHui: cite('b11', '按晦日者月之尽也', '朔者苏也', { flat: true }),
  liLunYue: cite('b11', '左传曰先王之正时也', '事则不悖', { flat: true }),
  liQiYing: cite('b11', '蔡氏书传曰嵗有十二月', '是为一章也', { flat: true }),
  liHanZhi: cite('b11', '汉志曰至朔同日谓之章', '章法十九', { flat: true }),
  liZhangFa: cite('b11', '故十九年为一章', '三纪为一元', { flat: true }),
  liQiRun: cite('b11', '汲冢周书曰中气以着时应闰', '不越乎此矣', { flat: true }),
  liJianZi: cite('b11', '月令仲冬郑注曰', '故以配之', { flat: true }),
  liYueJian: cite('b21', '月建视节气斗杓也', '月将视中气太阳也', { flat: true }),
  /* 第二十五盘：《毕法赋》一百法。所引皆两卷之题、条头与其编号；注文逐条之断语不入抽取、不入引文。 */
  bfTitle: cite('b02', '六壬大全巻十一 《毕法赋》上', '《六壬毕法》正文'),
  bfOpen: cite('b02', '第一法：前后引从升迁吉', '第二法：首尾相见始终宜。'),
  bfGap: cite('b02', '第五十一法：魁度天门关隔定', '第五十四法：虎视逢虎力难施。'),
  bfEnd: cite('b02', '《毕法》正文终', '《毕法》正文终'),
  bfZhu51: cite('b02', '魁度天门关隔定第五一', '魁度天门关隔定第五一'),
  bfZhu52: cite('b02', '罡塞鬼户任谋为第五二', '罡塞鬼户任谋为第五二'),
  bfV12: cite('b02', '六壬大全巻十二 《毕法赋》下', '《毕法赋》下'),
  bfZhu100: cite('b02', '已灾凶逃返无疑一百', '已灾凶逃返无疑一百'),
};

/* ── 八 九宫戴九履一 ── */
const JG = flat(T.b08.slice(T.b08.indexOf('五数为中'), T.b08.indexOf('五数为中') + 60));
if (!JG.includes('戴九履一') || !JG.includes('左三右七')) fail('九宫原文不含戴九履一左三右七');
const JIU = [['四', '九', '二'], ['三', '五', '七'], ['八', '一', '六']];

/* ── 九 河图五行生成数与相生序（《钦定协纪辨方书·本原》） ── */
const HT = flat(T.b21.slice(need('b21', '河图一六为水居北'), need('b21', '此五行相生之序也') + 9));
const HETU = [...HT.matchAll(/([一二三四五六七八九十]{1,2})为([水火木金土])居([东南西北中])/g)]
  .map((m) => { const [sheng, cheng] = [...m[1]].map(num); return { xing: m[2], shu: m[1], sheng, cheng, fang: m[3] }; });
if (HETU.length !== 5) fail('河图只取到 ' + HETU.length + ' 组');
if (HETU.map((x) => x.sheng).sort((a, b) => a - b).join() !== '1,2,3,4,5') fail('河图生数不是天一至天五');
if (HETU.some((x) => x.cheng !== x.sheng + 5)) fail('河图成数不各超其生数五');
if (new Set(HETU.map((x) => x.xing)).size !== 5 || new Set(HETU.map((x) => x.fang)).size !== 5) fail('河图五行或五方不全');
const WU = Object.fromEntries(HETU.map((x) => [x.xing, x]));
const fangWord = (x) => (WU[x].fang === '中' ? '中央' : WU[x].fang + '方');
/* 顺链走出五行之序：相生、相克两序各成一环，五者皆再交 */
const cycleOf = (links, first, name) => {
  const nx = Object.fromEntries(links);
  if (new Set(links.map((l) => l[0])).size !== 5 || new Set(links.map((l) => l[1])).size !== 5) fail(name + '五者不各一');
  const out = [first];
  while (out.length < 5) { const t = nx[out[out.length - 1]]; if (!t) fail(name + '不成为环'); out.push(t); }
  if (nx[out[4]] !== first) fail(name + '不归本');
  return out;
};
const SHENG_LINKS = [...HT.matchAll(/([水火木金土])(?=生(中央|[东南西北]方)([水火木金土]))/g)]
  .map((m) => {
    const fa = HT.slice(m.index - 2, m.index);
    if (fa !== fangWord(m[1]) || m[2] !== fangWord(m[3])) fail('相生序方位语不合原文 ' + m[1] + '生' + m[3]);
    return [m[1], m[3]];
  });
if (SHENG_LINKS.length !== 5) fail('相生序取到 ' + SHENG_LINKS.length + ' 链');
const SHENG_XU = cycleOf(SHENG_LINKS, '水', '相生序');

/* ── 十 洛书九数与五行相尅序 ── */
const LS = flat(T.b21.slice(need('b21', '洛书戴九履一'), need('b21', '此五行相尅之序也') + 9));
const keWord = (x) => (x === '土' ? '五中' : WU[x].shu);
const KE_LINKS = [...LS.matchAll(/([一二三四五六七八九十中]{1,2})([水火木金土])尅(?=([一二三四五六七八九十中]{1,2})([水火木金土]))/g)]
  .map((m) => {
    if (m[1] !== keWord(m[2]) || m[3] !== keWord(m[4])) fail('相尅序之数不与河图生成数同 ' + m[2] + '尅' + m[4]);
    return [m[2], m[4]];
  });
if (KE_LINKS.length !== 5) fail('相尅序取到 ' + KE_LINKS.length + ' 链');
const KE_XU = cycleOf(KE_LINKS, '水', '相尅序');
/* 底本两序本是一事：相尅即相生序隔一位 */
if (KE_XU.some((x, i) => x !== SHENG_XU[(i * 2) % 5])) fail('相尅序非相生序之隔位：' + KE_XU.join(''));
/* 生数成数之界另见底本问语，与河图五组相校 */
const SC = flat(T.b01.slice(need('b01', '天地之数各不过五'), need('b01', '五位相得而各有合是也')));
if (!SC.includes('上五位为生数下五位为成数')) fail('底本未明生数成数之界');
if (HETU.reduce((a, x) => a + x.sheng + x.cheng, 0) !== 55) fail('天地之数不满五十有五');

/* ── 十一 先天卦次、四象、先后天配洛书数与九宫格三方互校 ── */
const GUA_C = '[干乾坤震巽坎离艮兑]';
const norm = (g) => (g === '干' ? '乾' : g);
const XK = flat(T.b21.slice(need('b21', '邵子曰干一兑二'), need('b21', '艮坤为太隂') + 5));
const XU_SEG = XK.slice(0, XK.indexOf('干兑离震为阳'));
const XIAN_XU = {};
[...XU_SEG.matchAll(new RegExp(GUA_C + '[一二三四五六七八]', 'g'))]
  .forEach((m) => { XIAN_XU[norm(m[0][0])] = num(m[0][1]); });
if (Object.keys(XIAN_XU).length !== 8 || Object.values(XIAN_XU).sort((a, b) => a - b).join() !== '1,2,3,4,5,6,7,8')
  fail('先天八卦次序不全 ' + JSON.stringify(XIAN_XU));
const XIU_ERR = Object.entries(XIAN_XU).filter(([g, n]) => BAGUA[g].先天数 !== n || 8 - (BAGUA[g].爻[0] * 4 + BAGUA[g].爻[1] * 2 + BAGUA[g].爻[2]) !== n);
if (XIU_ERR.length) fail('先天次序与内核爻表不合 ' + XIU_ERR.map(([g]) => g).join(''));
const XY = [...XK.matchAll(new RegExp('(' + GUA_C + '{4})为([阳隂])', 'g'))];
if (XY.length !== 2) fail('两仪分组取到 ' + XY.length + ' 组');
const YANG_ZU = XY.find((m) => m[2] === '阳')[1].split('').map(norm);
const YIN_ZU = XY.find((m) => m[2] === '隂')[1].split('').map(norm);
if (YANG_ZU.some((g) => BAGUA[g].爻[0] !== 1) || YIN_ZU.some((g) => BAGUA[g].爻[0] !== 0)) fail('两仪分组不合一爻之阴阳');
const SI_XIANG = {};
[...XK.matchAll(new RegExp('(' + GUA_C + '{2})为(太阳|少阳|太隂|少隂)', 'g'))]
  .forEach((m) => { SI_XIANG[m[2]] = m[1].split('').map(norm); });
if (Object.keys(SI_XIANG).length !== 4) fail('四象取到 ' + Object.keys(SI_XIANG).length + ' 组');
const SXP = { 太阳: '11', 少隂: '10', 少阳: '01', 太隂: '00' };
Object.entries(SI_XIANG).forEach(([name, gs]) => {
  const keys = gs.map((g) => BAGUA[g].爻.slice(0, 2).join(''));
  if (keys[0] !== keys[1] || keys[0] !== SXP[name]) fail('四象' + name + '与下中二爻不合 ' + keys.join());
});
/* 术家以先后天卦配洛书数：先天虚中五、后天戴九履一之数全用 */
const PX = flat(T.b21.slice(need('b21', '按术家以干配九'), need('b21', '其数偶故为隂') + 6));
const PEI_XIAN = {};
[...PX.matchAll(new RegExp(GUA_C + '配([一二三四五六七八九])', 'g'))].forEach((m) => { PEI_XIAN[norm(m[0][0])] = num(m[1]); });
if (Object.keys(PEI_XIAN).length !== 8) fail('先天配数取到 ' + Object.keys(PEI_XIAN).length + ' 卦');
const QI = PX.slice(0, PX.indexOf('其数奇故为阳')), OU = PX.slice(PX.indexOf('其数奇故为阳'), PX.indexOf('其数偶故为隂'));
const parity = (seg, p, name) => {
  const ns = [...seg.matchAll(new RegExp(GUA_C + '配([一二三四五六七八九])', 'g'))].map((m) => num(m[1]));
  if (ns.length !== 4 || ns.some((n) => n % 2 !== p)) fail(name + '四卦之数不皆' + (p ? '奇' : '偶'));
  return ns.sort((a, b) => a - b).join();
};
if (parity(QI, 1, '奇') !== '1,3,7,9' || parity(OU, 0, '偶') !== '2,4,6,8') fail('先后天配数之奇偶不与底本「其数奇」「其数偶」之文同');
const PH = flat(T.b21.slice(need('b21', '其法以坎一坤二'), need('b21', '离九为序') + 4));
const PEI_HOU = {};
[...PH.matchAll(new RegExp('(' + GUA_C + '|中)([一二三四五六七八九])', 'g'))].forEach((m) => { PEI_HOU[norm(m[1])] = num(m[2]); });
if (Object.keys(PEI_HOU).length !== 9 || Object.values(PEI_HOU).sort((a, b) => a - b).join() !== '1,2,3,4,5,6,7,8,9')
  fail('后天配洛书之数不全 ' + JSON.stringify(PEI_HOU));
if (PEI_HOU.中 !== 5) fail('后天中五不居五数');
const GONG_ERR = Object.entries(PEI_HOU).filter(([g, n]) => g !== '中' && GONG[n] && GONG[n].卦 !== g);
if (GONG_ERR.length) fail('后天配数与内核宫卦不合 ' + GONG_ERR.map(([g]) => g).join(''));
/* 九宫格：以先天方位定舍、以先天配数落数，所成之格须与唐会要九宫、洛书之文、纵横十五三者同一 */
const CELLD = { 0: [0, 1], 45: [0, 2], 90: [1, 2], 135: [2, 2], 180: [2, 1], 225: [2, 0], 270: [1, 0], 315: [0, 0] };
const DEGNAME = Object.fromEntries(Object.entries(FAC).map(([k, v]) => [v, k]));
const LUO9 = [[null, null, null], [null, 5, null], [null, null, null]];
Object.entries(BAGUA_FANG).forEach(([g, x]) => { const [r, c] = CELLD[x.deg]; LUO9[r][c] = PEI_XIAN[g]; });
if (LUO9.flat().some((n) => !n)) fail('九宫格有空位 ' + JSON.stringify(LUO9));
if (LUO9.flat().join() !== JIU.flat().map(num).join()) fail('先天方位配洛书数之格不与《奇门宝鉴》九宫同一');
const SAY9 = [[/戴([一二三四五六七八九])履([一二三四五六七八九])/, [0, 1], [2, 1]],
  [/左([一二三四五六七八九])右([一二三四五六七八九])/, [1, 0], [1, 2]]];
SAY9.forEach(([re, a, b]) => {
  const mm = re.exec(LS);
  if (!mm || num(mm[1]) !== LUO9[a[0]][a[1]] || num(mm[2]) !== LUO9[b[0]][b[1]]) fail('洛书戴履之文与九宫格不合');
});
const jian = /([一二三四五六七八九]{2})为肩/.exec(LS), zu = /([一二三四五六七八九]{2})为足/.exec(LS);
const setEq = (a, b) => a.slice().sort().join() === b.slice().sort().join();
if (!jian || !zu || !setEq([LUO9[0][0], LUO9[0][2]], jian[1].split('').map(num))
  || !setEq([LUO9[2][0], LUO9[2][2]], zu[1].split('').map(num))) fail('洛书二四为肩六八为足与九宫格不合');
if (!LS.includes('五居中央')) fail('洛书五居中央之文不在');
const L15 = [];
for (let i = 0; i < 3; i++) L15.push(LUO9[i][0] + LUO9[i][1] + LUO9[i][2]);
for (let j = 0; j < 3; j++) L15.push(LUO9[0][j] + LUO9[1][j] + LUO9[2][j]);
L15.push(LUO9[0][0] + LUO9[1][1] + LUO9[2][2], LUO9[0][2] + LUO9[1][1] + LUO9[2][0]);
if (L15.some((s) => s !== 15)) fail('九宫纵横斜不皆十五 ' + L15.join());
if (T.b11.indexOf('纵横斜皆成十五') < 0) fail('底本未载纵横斜皆成十五');
/* 后天方位：由九宫格与后天配数反推，须与《御定星历考原》先后天之文及内核宫卦方位同一 */
const cellDeg = (r, c) => Number(Object.entries(CELLD).find(([, rc]) => rc[0] === r && rc[1] === c)[0]);
const GUO_FANG = {};
for (let r = 0; r < 3; r++) for (let c = 0; c < 3; c++) {
  const g = Object.keys(PEI_HOU).find((k) => k !== '中' && PEI_HOU[k] === LUO9[r][c]);
  if (g) GUO_FANG[g] = DEGNAME[cellDeg(r, c)];
}
if (Object.keys(GUO_FANG).length !== 8) fail('后天方位推得 ' + Object.keys(GUO_FANG).length + ' 卦');
if (Object.entries(GUO_FANG).some(([g, f]) => GONG[PEI_HOU[g]].方位 !== '正' + f && GONG[PEI_HOU[g]].方位 !== f))
  fail('后天方位与内核宫卦方位不合 ' + JSON.stringify(GUO_FANG));
const HF = flat(T.b11.slice(need('b11', '干南坤北离东坎西'), need('b11', '是谓后天八卦') + 6));
const XF_TEXT = HF.slice(0, HF.indexOf('是谓先天八卦'));
const XF = {};
[...XF_TEXT.matchAll(new RegExp(GUA_C + '(东南|西南|东北|西北|南|北|东|西)', 'g'))]
  .forEach((m) => { XF[norm(m[0][0])] = m[1]; });
if (Object.keys(XF).length !== 8) fail('《御定星历考原》先天方位不全');
if (Object.entries(XF).some(([g, f]) => BAGUA_FANG[g].fang !== f)) fail('两本先天方位不合 ' + JSON.stringify(XF));
const HF4 = {};
[...HF.slice(HF.indexOf('是谓先天八卦'), HF.indexOf('位以四维')).matchAll(new RegExp(GUA_C + '(东南|西南|东北|西北|南|北|东|西)', 'g'))]
  .forEach((m) => { HF4[norm(m[0][0])] = m[1]; });
if (Object.entries(HF4).some(([g, f]) => GUO_FANG[g] !== f)) fail('后天之文与九宫格不合 ' + JSON.stringify(HF4));
const SIWEI = /([干乾坤艮巽]{4})位以四维/.exec(HF);
if (!SIWEI || SIWEI[1].split('').map(norm).sort().join() !== ['乾', '坤', '艮', '巽'].sort().join()
  || ['乾', '坤', '艮', '巽'].some((g) => !['东南', '西南', '东北', '西北'].includes(GUO_FANG[g]))) fail('乾坤艮巽位以四维不与九宫格合');

/* ── 十二 十二宫分野（《六壬大全·宿度分野》）：区间只取原文起讫度 ── */
const SLOT = {};
{ let acc = 0; for (const x of XIU) { SLOT[x.n] = acc; acc += x.du + (x.du ? 1 : 0); } }
const posOf = (n, d) => {
  if (SLOT[n] == null) fail('分野引到无度之宿 ' + n);
  const v = d === '初' ? 0 : num(d);
  if (v == null) fail('分野度数不可计 ' + d);
  return SLOT[n] + v;
};
const ZHI12 = '子丑寅卯辰巳午未申酉戌亥'.split('');
const XING_ORDER = XIU.map((x) => x.n).filter((n) => n !== '觜');
const XIDX = Object.fromEntries(XING_ORDER.map((n, i) => [n, i]));
const FY_BODY = new RegExp('([\\u4e00-\\u9fa5]{2,3})在([子丑寅卯辰巳午未申酉戌亥戍])，自([\\u4e00-\\u9fa5])(初|[一二三四五六七八九十]{1,3})度至([\\u4e00-\\u9fa5])(初|[一二三四五六七八九十]{1,3})度', 'g');
const FY_ALL = [...T.b02.matchAll(FY_BODY)];
const FENYE = [];
const FY_NOTE = {};
for (const z of ZHI12) {
  const ms = FY_ALL.filter((m) => (m[2] === '戍' ? '戌' : m[2]) === z);
  if (ms.length !== 1) fail(z + ' 宫分野起讫度取到 ' + ms.length + ' 条');
  const m = ms[0];
  const ls = T.b02.lastIndexOf('\n', m.index) + 1;
  let le = T.b02.indexOf('\n', m.index); if (le < 0) le = T.b02.length;
  let s = ls;
  const headHere = new RegExp('^' + z + '宫，').test(T.b02.slice(ls, m.index));
  const headPrevLine = (() => {
    const pe = ls - 1; if (pe < 0) return false;
    const ps = T.b02.lastIndexOf('\n', pe - 1) + 1;
    return new RegExp('^' + z + '宫，').test(T.b02.slice(ps, pe));
  })();
  if (headPrevLine) s = T.b02.lastIndexOf('\n', ls - 2) + 1;
  else if (!headHere && !new RegExp('^' + m[1] + '，[\\u4e00-\\u9fa5]{1,3}分野').test(T.b02.slice(ls, m.index)))
    fail(z + ' 宫分野起句式样不认：' + T.b02.slice(ls, m.index));
  if (m[2] === '戍') FY_NOTE[z] = '底本此行作「戍」';
  const head = T.b02.slice(s, m.index);
  const gm = /，([\u4e00-\u9fa5]{1,3}?)分野/.exec(head);
  if (!gm) fail(z + ' 宫分野之国名不可取：' + head);
  const xiuChars = [...m[1]];
  if (xiuChars.some((c) => !XIU.some((x) => x.n === c))) fail(z + ' 宫宿组有非宿名 ' + m[1]);
  const runIdx = xiuChars.filter((c) => c !== '觜').map((c) => XIDX[c]);
  const N = XING_ORDER.length;
  if (runIdx.some((v, i) => i && v !== (runIdx[i - 1] + 1) % N)) fail(z + ' 宫宿组不联缀 ' + m[1]);
  const fs = posOf(m[3], m[4]), fe = posOf(m[5], m[6]);
  FENYE.push({
    zhi: z, xiu: m[1], guo: gm[1], from: m[3] + m[4] + '度', to: m[5] + m[6] + '度',
    s: fs, e: fe, span: ((fe - fs) % ZHOU_TIAN + ZHOU_TIAN) % ZHOU_TIAN + 1,
    tail: T.b02.slice(m.index + m[0].length, le).replace(/^\s+|\s+$/g, ''),
    book: 'b02', start: s, end: le, quote: T.b02.slice(s, le),
  });
}
const BY = Object.fromEntries(FENYE.map((r) => [r.zhi, r]));
const CHAIN = ['子', '亥', '戌', '酉', '申', '未', '午', '巳', '辰', '卯', '寅', '丑'];
const FY_DUP = [];
CHAIN.forEach((z, i) => {
  const a = BY[z], b = BY[CHAIN[(i + 1) % 12]];
  const gap = (((b.s - a.e - 1) % ZHOU_TIAN) + ZHOU_TIAN) % ZHOU_TIAN;
  if (gap === 0) return;
  if (gap === ZHOU_TIAN - 1) { FY_DUP.push({ at: a.zhi + '止' + a.to + '、' + b.zhi + '起' + b.from, deg: a.to }); return; }
  fail('十二宫分野在' + a.zhi + '、' + b.zhi + '之间断' + gap + '度');
});
if (FENYE.reduce((a, r) => a + r.span, 0) - FY_DUP.length !== ZHOU_TIAN) fail('十二宫区间接不住周天 ' + ZHOU_TIAN);
/* 日躔十二宫起度（同书别本）与分野起度对照：所差只宜在一度、二度之内，多者即非同一事 */
const RC = flat(T.b02.slice(need('b02', '太阳过宫'), need('b02', '在斗三度，二十七日满。') + 11));
const RICHAO = {};
[...RC.matchAll(/日躔([子丑寅卯辰巳午未申酉戌亥])分，在?([\u4e00-\u9fa5])(初|[一二三四五六七八九十]{1,3})度/g)]
  .forEach((m) => { RICHAO[m[1]] = posOf(m[2], m[3]); });
if (Object.keys(RICHAO).length !== 12) fail('日躔十二宫起度取到 ' + Object.keys(RICHAO).length + ' 宫');
const RC_DIFF = {};
ZHI12.forEach((z) => {
  const d = ((BY[z].s - RICHAO[z]) % ZHOU_TIAN + ZHOU_TIAN) % ZHOU_TIAN;
  if (d > 2) fail('日躔起度与分野起度所差 ' + d + ' 度（' + z + '宫），已非同一事');
  if (d) RC_DIFF[z] = d;
});

/* ── 一〇 梅花卦气盛衰（《梅花易数·体用总诀》「应体之卦气宜盛不宜衰」） ── */
const GUA_ZI = '乾坤震巽坎离艮兑';
function seasonList(mark) {
  const i = need('b12', mark);
  const stop = T.b12.indexOf('是也', i);
  if (stop < i) fail('b12 盛衰句缺止语 ' + mark);
  const seg = flat(T.b12.slice(i + mark.length, stop));
  const out = {};
  [...seg.matchAll(/(四季之月|春|夏|秋|冬)([干乾兑离震巽坎艮坤、]+)/g)].forEach((m) => {
    const gs = m[2].replaceAll('、', '').split('').map(norm);
    if (out[m[1]]) fail('梅花盛衰 ' + mark + ' 重出 ' + m[1]);
    if (gs.some((g) => !GUA_ZI.includes(g))) fail('梅花盛衰取到非八卦之字 ' + gs.join(''));
    out[m[1]] = gs;
  });
  if (Object.keys(out).length !== 5) fail('梅花盛衰只取到 ' + Object.keys(out).length + ' 时（' + mark + '）');
  const all = Object.values(out).flat();
  if (all.length !== 8 || new Set(all).size !== 8) fail('梅花盛衰 ' + mark + ' 未遍八卦 ' + all.join(''));
  return out;
}
const MH_SHENG = seasonList('盛者如');
const MH_SHUAI = seasonList('衰者，');
if (Object.keys(MH_SHENG).some((s) => MH_SHENG[s].some((g) => MH_SHUAI[s].includes(g))))
  fail('梅花盛衰同一时而出同一卦');

/* ── 一一 建除十二值（《钦定协纪辨方书》引《历书》与《淮南子》） ── */
/* 序＝十二字轮值之次，例＝正月建寅时十二支各值何字。两句合起来正是「从月建上起建，顺行十二辰」一条规则的全文，
 * 盘面据此旋到当下月建，并与内核 twelve-officers 的字序当场互校。 */
const JC_XU = (() => {
  const i = need('b21', '厯家以建除满平定执破危成收开闭');
  const e = T.b21.indexOf('顺行十二辰是也', i);   /* 此语书中最先用于岁破、吊客诸条，须从本句起找 */
  if (e < i) fail('b21 建除字序句不得其止');
  const seg = flat(T.b21.slice(i, e + 6));
  const m = seg.match(/建除满平定执破危成收开闭/);
  if (!m) fail('b21 未取到建除十二字序');
  return m[0].split('');
})();
const JC_GE = (() => {
  const a = need('b21', '淮南子曰正月建寅则寅为建');
  const seg = flat(T.b21.slice(a, need('b21', '丑为闭主太隂') + 6));
  const out = {};
  [...seg.matchAll(/([子丑寅卯夘辰已巳午未申酉戌亥])为([建除满平定执破危成收开闭])/g)].forEach((m) => {
    const z = { 夘: '卯', 已: '巳' }[m[1]] || m[1];   /* 底本异文：卯作夘、巳作已 */
    if (out[z]) fail('淮南子起例重出 ' + z);
    out[z] = m[2];
  });
  if (Object.keys(out).length !== 12) fail('淮南子起例只取到 ' + Object.keys(out).length + ' 支');
  if (new Set(Object.values(out)).size !== 12) fail('淮南子起例十二值有重出');
  return out;
})();
if (JC_XU.join('') !== JIANCHU_NAMES.join('')) fail('底本建除字序与内核十二值之序不合');
if (ZHI12.some((z, k) => JC_GE[ZHI12[(2 + k) % 12]] !== JC_XU[k])) fail('淮南子正月建寅之例不与历书字序顺行相合');

/* ── 一二 五行生旺墓绝十二位（《增删卜易·生旺墓绝章》《卜筮正宗·长生掌诀／三合会局歌》） ── */
/* 底本支位异文归一：来作未、戍作戌、已作巳、夘作卯，只在支位生效。 */
const ZHI_C = '[子丑寅卯辰巳午未申酉戌亥来戍已夘]';
const zhiOf = (c, where) => {
  const z = { 来: '未', 戍: '戌', 已: '巳', 夘: '卯' }[c] || c;
  if (ZHI12.indexOf(z) < 0) fail(where + ' 非支 ' + c);
  return z;
};
/* 从 from 起、到 to 止（含）的一段底本原文；to 必须落在 from 之后，否则报错。 */
const segOf = (b, from, to, plus) => {
  const i = need(b, from);
  const e = T[b].indexOf(to, i);
  if (e < i) fail(b + '「' + to + '」不得其止');
  return flat(T[b].slice(i, e + plus));
};

const STAGE12 = (() => {
  const zhang = segOf('b05', '长生、沐浴、冠带、临官', '不必用之。', 5);
  const a = (/长生、沐浴、冠带、临官、帝旺、衰、病、死、墓、绝、胎、养/.exec(zhang) || ['', ''])[0].split('、');
  if (a.length !== 12 || a[0] !== '长生') fail('b05 十二位之序不全');
  /* 底本异文：掌诀作「官带」，章句作「冠带」 */
  const jue = segOf('b03', '长生，沐浴，官带', '余可类推', 4);
  const b = (/长生，沐浴，官带，临官，帝旺，衰，病，死，墓，绝，胎，养/.exec(jue) || ['', ''])[0]
    .split('，').map((x) => (x === '官带' ? '冠带' : x));
  if (b.length !== 12) fail('b03 十二位之序不全');
  if (a.join('') !== b.join('')) fail('两书十二位之序不合');
  return a;
})();

/* 四位之所临：《增删卜易》出金、木、土水三行，《卜筮正宗·掌诀》补火之长生并回校木。 */
const WEI4 = (() => {
  const out = {};
  const tbl = segOf('b05', '金长生在巳', '绝在巳', 3);
  const re = new RegExp('([金木水土]{1,2})长生在(' + ZHI_C + ')旺在(' + ZHI_C + ')墓在(' + ZHI_C + ')绝在(' + ZHI_C + ')', 'g');
  const ms = [...tbl.matchAll(re)];
  if (ms.length !== 3) fail('b05 生旺墓绝表只取到 ' + ms.length + ' 行');
  ms.forEach((m) => {
    const ws = m[1].split('');
    if (new Set(ws).size !== ws.length) fail('b05 一行重出 ' + m[1]);
    ws.forEach((w) => {
      if (out[w]) fail('b05 五行重列 ' + w);
      out[w] = { 长生: zhiOf(m[2], 'b05 表'), 帝旺: zhiOf(m[3], 'b05 表'), 墓: zhiOf(m[4], 'b05 表'), 绝: zhiOf(m[5], 'b05 表') };
    });
  });
  const ex = [...segOf('b03', '假如火长生在寅', '余可类推', 4).matchAll(new RegExp('([木火])长生在(' + ZHI_C + ')', 'g'))];
  if (ex.length !== 2) fail('b03 掌诀长生之例取到 ' + ex.length + ' 条');
  ex.forEach((m) => {
    const z = zhiOf(m[2], 'b03 掌诀');
    if (out[m[1]]) { if (out[m[1]].长生 !== z) fail('掌诀与增删不合 ' + m[1]); } else out[m[1]] = { 长生: z };
  });
  if (Object.keys(out).length !== 5) fail('五行不全：' + Object.keys(out).join(''));
  return out;
})();

/* 顺行推满十二位：底本自注「只验生旺墓绝，其馀不验」，故余八位只依掌诀「依次顺行」推出，别无可校之文。 */
const SHENG_WEI = {};
for (const w of ['木', '火', '土', '金', '水']) {
  const L = ZHI12.indexOf(WEI4[w].长生);
  if (L < 0) fail(w + ' 长生之支不认');
  const row = ZHI12.map((z, k) => STAGE12[(((k - L) % 12) + 12) % 12]);
  if (row[L] !== '长生') fail(w + ' 顺行之首不自归长生');
  const at = (n) => {
    const i = row.indexOf(n);
    if (i < 0) fail(w + ' 顺行失位 ' + n);
    return ZHI12[i];
  };
  ['长生', '帝旺', '墓', '绝'].forEach((n) => {
    if (WEI4[w][n] && WEI4[w][n] !== at(n)) fail(w + ' 顺行所推之' + n + '与底本所出不合');
    if (SHENG12[w][n] !== at(n)) fail(w + ' 与内核' + n + '不合：' + at(n) + '／' + SHENG12[w][n]);
  });
  SHENG_WEI[w] = row;
}

const SAN_HE_GE = (() => {
  const out = {};
  const ge = segOf('b03', '申子辰会成水局', '亥卯未会成木局', 8);
  [...ge.matchAll(new RegExp('(' + ZHI_C + ZHI_C + ZHI_C + ')会成([木火金水土])局', 'g'))].forEach((m) => {
    if (out[m[2]]) fail('会局歌重出 ' + m[2]);
    out[m[2]] = m[1].split('').map((z) => zhiOf(z, 'b03 会局歌'));
  });
  if (Object.keys(out).length !== 4) fail('会局歌只取到 ' + Object.keys(out).length + ' 局');
  return out;
})();
const shengWangMu = (w) => ['长生', '帝旺', '墓'].map((n) => ZHI12[SHENG_WEI[w].indexOf(n)]);
/* 三合即长生、帝旺、墓之三位：会局歌、顺行所推、内核三合、五虚句四路必合一。 */
for (const [w, zs] of Object.entries(SAN_HE_GE)) {
  if (zs.join('') !== shengWangMu(w).join('')) fail(w + ' 局之三支与顺行所推生旺墓不合：' + zs.join('') + '／' + shengWangMu(w).join(''));
}
SAN_HE.forEach((x) => {
  if ((SAN_HE_GE[x.局] || []).join('') !== x.支.join('')) fail('会局歌与内核三合不合 ' + x.局);
});
if (SAN_HE_GE.水.join('') !== shengWangMu('土').join('')) fail('底本「土水长生在申」而同宫，土之生旺墓乃与水异');

/* 四时当令（《御定星历考原》引曹震圭五虚句），旺相休囚死依生克之理推出，再回校三处底本。 */
const DANG = (() => {
  const xu = segOf('b11', '曹震圭曰五虚者四时逢絶之辰也', '冬水旺寅午戌火絶也', 9);
  const dang = {}, jue = {};
  [...xu.matchAll(/(春|夏|秋|冬)([木火金水土])旺/g)].forEach((m) => {
    if (dang[m[1]]) fail('五虚句重出 ' + m[1]);
    dang[m[1]] = m[2];
  });
  [...xu.matchAll(new RegExp('(春|夏|秋|冬)([木火金水土])旺(' + ZHI_C + ZHI_C + ZHI_C + ')([木火金水土])絶', 'g'))].forEach((m) => {
    jue[m[1]] = m[3].split('').map((z) => zhiOf(z, 'b11 五虚句'));
    if ((SAN_HE_GE[m[4]] || []).join('') !== jue[m[1]].join('')) fail('五虚句 ' + m[1] + ' 之三支与会局歌不合');
  });
  if (Object.keys(dang).length !== 4 || Object.keys(jue).length !== 4) fail('五虚句四时不全');
  return dang;
})();
const WX5 = ['木', '火', '土', '金', '水'];
const SISHI = {};
for (const [j, w] of Object.entries(DANG)) {
  const row = {};
  WX5.forEach((x) => {
    row[x] = x === w ? '旺' : WX_SHENG[w] === x ? '相' : WX_SHENG[x] === w ? '休' : WX_KE[x] === w ? '囚' : WX_KE[w] === x ? '死' : '未定';
  });
  if (new Set(Object.values(row)).size !== 5) fail(j + ' 之旺相休囚死不齐：' + JSON.stringify(row));
  SISHI[j] = row;
}
{
  const m = /春则((?:[木火土金水][旺相休囚死]){5})/.exec(segOf('b01', '播于四时如春则木旺火相土死金囚水休', '背之以休废死絶成功者退', 12));
  if (!m) fail('b01 春句不认');
  const a = {};
  for (let i = 0; i < m[1].length; i += 2) a[m[1][i]] = m[1][i + 1];
  if (WX5.some((x) => a[x] !== SISHI.春[x])) fail('b01 春句与所推四时不合：' + m[1]);
}
const pairOf = (b, anchor, len) => {
  const m = new RegExp('([木火土金水])(旺|相|休|囚|死)([木火土金水])(旺|相|休|囚|死)')
    .exec(flat(T[b].slice(need(b, anchor), need(b, anchor) + len)));
  if (!m) fail(b + ' 旺相之句不认 ' + anchor);
  return { x: m[1] + m[2], y: m[3] + m[4] };
};
{
  const xia = pairOf('b02', '以火旺土相也', 12);
  if (xia.x !== '火旺' || xia.y !== '土相' || SISHI.夏.火 !== '旺' || SISHI.夏.土 !== '相') fail('b02「火旺土相」与所推夏时不合');
  const qiu = pairOf('b02', '秋占金旺水相', 12);
  if (qiu.x !== '金旺' || qiu.y !== '水相' || SISHI.秋.金 !== '旺' || SISHI.秋.水 !== '相') fail('b02「金旺水相」与所推秋时不合');
}

/* ── 一九 神煞查法四表（《三命通会》诸神煞、《御定星历考原》、《钦定协纪辨方书》） ── */
/* 只取查法之数，不取判语之文：底本出数之句逐条在场，再依已抽之生旺、三合、方位推出，最后与内核神煞表相较。一路不合即不写文件。 */
const SGAN = '甲乙丙丁戊己庚辛壬癸'.split('');
const SZ_C = '[子丑寅卯辰巳午未申酉戌亥戍夘来已己]';   /* 支位异文：戍作戌、夘作卯、来作未、已己同读巳 */
const SG_C = '[甲乙丙丁戊己庚辛壬癸巳]';                /* 干位异文：巳己互讹，同读为本干 */
const SD_C = '[甲乙丙丁庚辛壬癸]';                      /* 天德八干，戊己不司天德 */
const szv = (c, w) => { const z = { 戍: '戌', 夘: '卯', 来: '未', 已: '巳', 己: '巳' }[c] || c; if (ZHI12.indexOf(z) < 0) fail(w + ' 非支 ' + c); return z; };
const sgv = (c, w) => { const g = c === '巳' ? '己' : c; if (SGAN.indexOf(g) < 0) fail(w + ' 非干 ' + c); return g; };
const sgx = (c) => (c === '干' ? '乾' : c);
const ssv = (c, w) => { const x = sgx(c); if (ZHI12.includes(x)) return szv(x, w); if ('坤乾艮巽'.includes(x)) return x; if (SGAN.includes(x)) return x; fail(w + ' 非干非卦非支 ' + c); };
const snn = (z, k) => ZHI12[((ZHI12.indexOf(z) + k) % 12 + 12) % 12];
const schong = (z) => snn(z, 6);
const sat = (w, n) => ZHI12[SHENG_WEI[w].indexOf(n)];
const SJU = SAN_HE_GE, SJU_OF = {};
Object.entries(SJU).forEach(([w, zs]) => zs.forEach((z) => { SJU_OF[z] = w; }));
const SMENG = ['寅', '巳', '申', '亥'], SZHONG = ['卯', '午', '酉', '子'], SJI = ['辰', '未', '戌', '丑'];
const SWX4 = WX5.filter((w) => w !== '土');
const ssort = (a) => a.slice().sort((x, y) => ZHI12.indexOf(x) - ZHI12.indexOf(y));
const seqSet = (a, b) => ssort(a).join('') === ssort(b).join('');
const shas = (b, seg, s, w) => { if (!seg.includes(s)) fail(w + ' 段内无「' + s + '」'); };
const sonly = (seg, re, w) => { const mm = [...seg.matchAll(new RegExp(re, 'g'))]; if (mm.length !== 1) fail(w + '「' + re + '」得 ' + mm.length + ' 条，非一'); return mm[0]; };
const sput = (o, k, v, n) => { if (o[k] && o[k] !== v) fail(n + ' 同一目两出 ' + k + '：' + o[k] + '／' + v); o[k] = v; };
const s4 = (o, n) => { if (Object.keys(o).length !== 4) fail(n + ' 只取到 ' + Object.keys(o).length + ' 局'); };
const sfill = (o, keys, n) => { const miss = keys.filter((k) => !o[k]); if (miss.length) fail(n + ' 不周 ' + miss.join('')); };
const SGAN_WX = { 甲: '木', 乙: '木', 丙: '火', 丁: '火', 戊: '土', 己: '土', 庚: '金', 辛: '金', 壬: '水', 癸: '水' };
const SGAN_OF_WX = { 木: ['甲', '乙'], 火: ['丙', '丁'], 金: ['庚', '辛'], 水: ['壬', '癸'] };
const swxAt = (n, z) => { const a = SWX4.filter((w) => sat(w, n) === z); if (a.length !== 1) fail(n + '之所临不唯一 ' + z + '：' + a.join('')); return a[0]; };

/* 十二辰禽象：生肖配支，两书同表。卯下底本作□，故只十一象；天乙歌「壬是□」之阙正对此位。 */
const S_QIN = (() => {
  const one = (b) => {
    const s = segOf(b, '十二辰禽象子鼠丑牛', '亥猪', 2);
    const out = {}; let hole = 0;
    [...s.matchAll(new RegExp('(' + SZ_C + ')([鼠牛虎龙蛇马羊猴鸡狗猪□])', 'g'))].forEach((m) => {
      if (m[2] === '□') { hole += 1; return; }
      sput(out, m[2], szv(m[1], b + ' 禽象'), b + ' 禽象');
    });
    if (hole !== 1 || Object.keys(out).length !== 11) fail(b + ' 禽象取得 ' + Object.keys(out).length + ' 象、阙 ' + hole);
    if (out.牛 !== '丑' || out.猪 !== '亥' || out.马 !== '午') fail(b + ' 禽象不合');
    return out;
  };
  const a = one('b11');
  if (JSON.stringify(a) !== JSON.stringify(one('b21'))) fail('两书禽象不合');
  return a;
})();
const sqin = (v, w) => { if (!S_QIN[v]) fail(w + ' 之「' + v + '」不在禽象'); return S_QIN[v]; };

/* 天乙贵人：考原起例（昼／夜）、三命通会自注、考原图后之歌、内核昼夜之合，四路取数。 */
const S_TIANYI = (() => {
  const seg = segOf('b11', '阳贵以甲加丑逆行', '此暮夜之贵也', 18);
  const cut = seg.indexOf('此昼日之贵也');
  if (cut < 0) fail('天乙起例无昼止');
  const deOf = (s) => {
    const out = {};
    [...s.matchAll(new RegExp('(' + SG_C + ')得(' + SZ_C + ')', 'g'))].forEach((m) => {
      if (out[sgv(m[1], '天乙起例')]) fail('天乙起例重出 ' + m[1]);
      sput(out, sgv(m[1], '天乙起例'), szv(m[2], '天乙起例'), '天乙起例');
    });
    return out;
  };
  const d = deOf(seg.slice(0, cut)), n = deOf(seg.slice(cut));
  [['昼', d], ['夜', n]].forEach(([k, o]) => { if (Object.keys(o).length !== 9) fail('天乙' + k + '贵取得 ' + Object.keys(o).length); });
  shas('b11', seg, '戊以助甲成功故亦得丑未', '天乙戊');
  SGAN.forEach((g) => { if (!d[g]) { d[g] = d.甲; n[g] = n.甲; } });        /* 戊寄于甲，底本别出明文 */
  SGAN.forEach((g) => {
    if ([d[g], n[g]].includes('辰') || [d[g], n[g]].includes('戌')) fail('辰戌为恶弱而' + g + '得之');
    if (d[g] === n[g]) fail('天乙' + g + '昼夜同位');
  });
  /* 三命通会自注：以禄加寅顺数至丑，逐干出昼贵；辰戌恶弱则进一位。 */
  const zhu = segOf('b01', '如甲禄寅以寅加寅顺数至丑即为本家', '泥而不通矣', 5);
  const z = {};
  [...zhu.matchAll(new RegExp('故(' + SG_C + ')贵在(' + SZ_C + ')', 'g'))].forEach((m) => {
    const g = sgv(m[1], '三命自注');
    if (z[g]) fail('三命自注重出 ' + g);
    sput(z, g, szv(m[2], '三命自注'), '三命自注');
    if (d[g] !== z[g]) fail('三命自注昼贵与考原起例不合 ' + g + '：' + z[g] + '／' + d[g]);
  });
  if (Object.keys(z).length !== 9) fail('三命自注昼贵非九条，实得 ' + Object.keys(z).length);
  shas('b01', zhu, '戌为恶弱之地天乙不临则进一位', '三命恶弱');
  shas('b01', zhu, '戊寄位于艮故戊亦以寅起与甲同', '三命戊寄');
  shas('b01', zhu, '夜贵以申起一如寅法', '三命夜贵');
  shas('b01', zhu, '甲戊庚牛羊之歌则泥而不通矣', '三命校歌');
  /* 考原图后之歌：干配生肖，壬下阙一字，与禽象卯下所阙互证。 */
  const ge = segOf('b11', '歌曰庚戊见牛甲在羊', '六辛逢虎贵为阳', 6);
  [['庚戊见牛', '牛', ['庚']], ['甲在羊', '羊', ['甲']], ['乙猴', '猴', ['乙']], ['巳鼠', '鼠', ['己']],
    ['丙鸡', '鸡', ['丙']], ['丁猪', '猪', ['丁']], ['癸蛇', '蛇', ['癸']], ['六辛逢虎', '虎', ['辛']]]
    .forEach(([frag, v, gs]) => {
      shas('b11', ge, frag, '天乙歌');
      gs.forEach((g) => { if (n[g] !== sqin(v, '天乙歌')) fail('天乙歌与起例夜贵不合 ' + g + '：' + sqin(v, '天乙歌') + '／' + n[g]); });
    });
  shas('b11', ge, '壬是□', '天乙歌阙');
  sonly(seg, '壬得卯', '天乙夜贵壬');
  if (n.壬 !== '卯') fail('夜贵壬不得卯，则歌与禽象两阙无由相校');
  SGAN.forEach((g) => {
    if (!seqSet([d[g], n[g]], SHENSHA_TABLES.GUI_REN[g])) fail('天乙与内核不合 ' + g + '：' + ssort([d[g], n[g]]).join('') + '／' + SHENSHA_TABLES.GUI_REN[g].join(''));
  });
  if (Object.keys(SHENSHA_TABLES.GUI_REN).length !== 10) fail('内核天乙非十干');
  const out = {};
  SGAN.forEach((g) => { out[g] = [d[g], n[g]]; });
  return out;
})();

/* 太极贵人：三命通会五句，逐句取支。 */
const S_TAIJI = (() => {
  const seg = segOf('b01', '太极者太初也始也', '得辰戌丑未为正库', 8);
  const out = {};
  [['甲乙', '甲乙木先造乎子坎水助而生后终乎午离火焚而死', 2],
    ['丙丁', '丙丁火先喜出乎震卯也后喜藏乎兑酉也', 2],
    ['庚辛', '庚辛金得寅乃金生乎艮见亥乃金庙乎干', 2],
    ['壬癸', '壬癸水先得申而生后得巳而纳', 2],
    ['戊己', '戊己土也喜生乎申得辰戌丑未为正库', 5]].forEach(([gs, frag, cnt]) => {
    shas('b01', seg, frag, '太极');
    const zs = [...frag].filter((c) => ZHI12.includes(c));
    if (zs.length !== cnt) fail('太极' + gs + '取得 ' + zs.length + ' 支，应为 ' + cnt);
    [...gs].forEach((g) => { sput(out, g, zs, '太极'); });
  });
  shas('b01', seg, '皆有始有终之意', '太极始终');
  SGAN.forEach((g) => { if (!seqSet(out[g], SHENSHA_TABLES.TAIJI[g])) fail('太极与内核不合 ' + g + '：' + out[g].join('') + '／' + SHENSHA_TABLES.TAIJI[g].join('')); });
  return out;
})();


/* 文昌贵人：三命通会歌，生肖与支杂出。 */
const S_WENCHANG = (() => {
  const seg = segOf('b01', '有文昌贵甲人蛇口乙猪头', '六壬卯位癸逢牛', 7);
  if (seg.length > 40) fail('文昌歌段过长 ' + seg.length);
  const out = {};
  let last = -1;
  [['甲', '甲人蛇口', '蛇'], ['乙', '乙猪头', '猪'], ['丙', '丙狗', '狗'], ['丁', '丁龙', '龙'], ['戊', '戊向猴', '猴'],
    ['己', '己午', '午'], ['庚', '庚寅', '寅'], ['辛', '辛未贵', '未'], ['壬', '六壬卯位', '卯'], ['癸', '癸逢牛', '牛']]
    .forEach(([g, frag, v], i) => {
      const p = seg.indexOf(frag);
      if (p < 0) fail('文昌段内无「' + frag + '」');
      if (i && p < last) fail('文昌之次不合 ' + frag);
      last = p;
      sput(out, g, S_QIN[v] || (ZHI12.includes(v) ? v : fail('文昌之' + v + '不认')), '文昌');
    });
  SGAN.forEach((g) => { if (out[g] !== SHENSHA_TABLES.WENCHANG[g]) fail('文昌与内核不合 ' + g + '：' + out[g] + '／' + SHENSHA_TABLES.WENCHANG[g]); });
  return out;
})();

/* 十干禄：字面八条、戊己之寄、方位之配，再依临官帝旺推出回校。 */
const S_LU = (() => {
  const seg = segOf('b01', '便以甲乙配同寅卯居东', '所以四宫无禄', 6);
  const out = {};
  [['甲', '寅'], ['乙', '卯'], ['庚', '申'], ['辛', '酉'], ['壬', '亥'], ['癸', '子']].forEach(([g, z]) => {
    shas('b01', seg, g + '禄' + z, '十干禄'); sput(out, g, z, '十干禄');
  });
  [['丙', '己'], ['丁', '午']].forEach(([g, z]) => {                      /* 底本丙禄作己午，火土同位之异文 */
    shas('b01', seg, g + '禄' + z, '十干禄'); sput(out, g, szv(z, '十干禄'), '十干禄');
  });
  shas('b01', seg, '戊寄己巳寄午', '十干禄寄');
  shas('b01', seg, '丙丁配同己午居南', '禄之方位火');
  [['甲乙', '寅卯', '甲乙配同寅卯居东'], ['庚辛', '申酉', '庚辛配同申酉居西'], ['壬癸', '亥子', '壬癸配同亥子居北']]
    .forEach(([gs, zs, frag]) => {
      shas('b01', seg, frag, '禄之方位');
      [...gs].forEach((g, i) => { if (out[g] !== zs[i]) fail('禄与方位不合 ' + g + '：' + out[g] + '／' + zs[i]); });
    });
  out.戊 = out.丙; out.己 = out.丁;                                        /* 戊己寄火位，底本别出明文 */
  /* 禄即临官（阳干）帝旺（阴干）之位；土寄火，故戊己之行从丙丁。 */
  SGAN.forEach((g) => {
    const w = ['戊', '己'].includes(g) ? '火' : SGAN_WX[g];
    const z = sat(w, SGAN.indexOf(g) % 2 === 0 ? '临官' : '帝旺');
    if (out[g] !== z) fail('禄与所推不合 ' + g + '：' + out[g] + '／' + z);
  });
  SJI.forEach((z) => { if (SGAN.some((g) => out[g] === z)) fail('四宫无禄而' + z + '见禄'); });
  [['魁罡', '辰戌为魁罡名曰边鄙恶地禄元不寄'], ['贵人', '丑未乃天乙贵人出入之门禄元避之']]
    .forEach(([w, frag]) => shas('b01', seg, frag, '四宫无禄之' + w));
  SGAN.forEach((g) => { if (out[g] !== SHENSHA_TABLES.LU[g]) fail('禄与内核不合 ' + g + '：' + out[g] + '／' + SHENSHA_TABLES.LU[g]); });
  return out;
})();

/* 羊刃：禄前一辰；底本并出八干正位，内核只取五阳干。 */
const S_YANGREN = (() => {
  const seg = segOf('b01', '故羊刃常居禄前一辰', '对冲为飞刃', 5);
  const out = {};
  SGAN.forEach((g) => { out[g] = snn(S_LU[g], 1); });
  [['卯', '甲'], ['辰', '乙'], ['午', '丙'], ['未', '丁'], ['酉', '庚'], ['戌', '辛'], ['子', '壬'], ['丑', '癸']]
    .forEach(([z, g]) => {
      shas('b01', seg, z + '者' + g + '之正位', '羊刃正位');
      if (out[g] !== z) fail('羊刃所推与正位不合 ' + g + '：' + out[g] + '／' + z);
    });
  if (SGAN.filter((g) => seg.includes(g + '之正位')).length !== 8) fail('底本正位非八干');
  SGAN.forEach((g) => { if (SHENSHA_TABLES.YANGREN[g] && out[g] !== SHENSHA_TABLES.YANGREN[g]) fail('羊刃与内核不合 ' + g + '：' + out[g] + '／' + SHENSHA_TABLES.YANGREN[g]); });
  if (Object.keys(SHENSHA_TABLES.YANGREN).length !== 5) fail('内核羊刃非五阳干');
  ['甲', '丙', '戊', '庚', '壬'].forEach((g) => { if (!SHENSHA_TABLES.YANGREN[g]) fail('内核羊刃缺阳干 ' + g); });
  ['乙', '丁', '己', '辛', '癸'].forEach((g) => { if (SHENSHA_TABLES.YANGREN[g]) fail('内核羊刃反有阴干 ' + g); });
  if (out.己 !== out.丁) fail('己刃不与丁刃同位（禄同则刃同）');
  return out;
})();

/* 金舆：禄前二辰，底本出甲子之例。 */
const S_JINYU = (() => {
  const seg = segOf('b01', '故金轝常居禄前二辰', '辰为金轝是也', 6);
  shas('b01', seg, '如甲子人禄在寅辰为金轝是也', '金舆');
  const out = {};
  SGAN.forEach((g) => { out[g] = snn(S_LU[g], 2); });
  if (out.甲 !== '辰') fail('金舆之例不合：甲禄寅，禄前二辰当为辰');
  SGAN.forEach((g) => { if (out[g] !== SHENSHA_TABLES.JINYU[g]) fail('金舆与内核不合 ' + g + '：' + out[g] + '／' + SHENSHA_TABLES.JINYU[g]); });
  return out;
})();

/* 红艳煞：底本一句尽出十干。 */
const S_HONGYAN = (() => {
  const lit = '甲乙逢午丙寅丁未戊子己辰庚戌辛酉壬巳癸申为红艶煞';
  const seg = segOf('b01', lit, '为红艶煞', 5);
  const out = {};
  let last = -1;
  [['甲', '甲乙逢午', '午'], ['乙', '甲乙逢午', '午'], ['丙', '丙寅', '寅'], ['丁', '丁未', '未'],
    ['戊', '戊子', '子'], ['己', '己辰', '辰'], ['庚', '庚戌', '戌'], ['辛', '辛酉', '酉'],
    ['壬', '壬巳', '巳'], ['癸', '癸申', '申']].forEach(([g, frag, z], i) => {
    const p = seg.indexOf(frag);
    if (p < 0) fail('红艳段内无「' + frag + '」');
    if (frag.slice(-1) !== z) fail('红艳' + frag + '之末非' + z);
    if (i && p < last) fail('红艳之次不合 ' + frag);
    last = p;
    sput(out, g, z, '红艳');
  });
  sfill(out, SGAN, '红艳');
  SGAN.forEach((g) => { if (out[g] !== SHENSHA_TABLES.HONG_YAN[g]) fail('红艳与内核不合 ' + g + '：' + out[g] + '／' + SHENSHA_TABLES.HONG_YAN[g]); });
  return out;
})();

/* 三合局所值七事：驿马、咸池（桃花）、华盖、将星、劫煞、灾煞、亡神。 */
const S_YIMA = (() => {
  const seg = segOf('b01', '寅午戌生人马在申', '亥卯未人马在已而五阴干乘之', 13);
  const out = {};
  [...seg.matchAll(new RegExp('(' + SZ_C + SZ_C + SZ_C + ')生?人马?在(' + SZ_C + ')', 'g'))].forEach((m) => {
    const zs = [...m[1]].map((z) => szv(z, '驿马'));
    if (SJU_OF[zs[0]] !== SJU_OF[zs[1]] || SJU_OF[zs[1]] !== SJU_OF[zs[2]]) fail('驿马不成三合：' + zs.join(''));
    sput(out, SJU_OF[zs[0]], szv(m[2], '驿马'), '驿马');
  });
  s4(out, '驿马');
  const mu = segOf('b01', '火局在申水局在寅金局在亥木局在己', '木局在己', 5);   /* 希尹之目 */
  [['火', '申'], ['水', '寅'], ['金', '亥'], ['木', '巳']].forEach(([w, z]) => {
    shas('b01', mu, w + '局在' + (z === '巳' ? '己' : z), '驿马希尹');
    if (out[w] !== z) fail('驿马与希尹之目不合 ' + w + '：' + out[w] + '／' + z);
  });
  const bing = segOf('b11', '曹震圭曰驿马者五行将病得见妻子', '壬为子也', 4);  /* 病位即驿马 */
  SWX4.forEach((w) => {
    if (out[w] !== sat(w, '病')) fail('驿马非病处 ' + w + '：' + out[w] + '／' + sat(w, '病'));
    const mm = bing.match(new RegExp(w + '也病于(' + SZ_C + ')'));
    if (!mm || szv(mm[1], '驿马病处') !== out[w]) fail('驿马病处之文不合 ' + w + '：' + out[w]);
  });
  if (!bing.includes('寅午戌火也病于申')) fail('驿马病处无火局之文');
  return out;
})();
const S_XICHI = (() => {
  const seg = segOf('b01', '万物暗昧之时', '沐浴之宫是也', 7);
  const out = {};
  const stop = seg.indexOf('即长生第二位'); if (stop < 0) fail('咸池无沐浴之注');
  [...seg.slice(0, stop).matchAll(new RegExp('(' + SZ_C + SZ_C + SZ_C + ')(' + SZ_C + ')', 'g'))].forEach((m) => {
    const zs = [...m[1]].map((z) => szv(z, '咸池'));
    if (SJU_OF[zs[0]] !== SJU_OF[zs[1]] || SJU_OF[zs[1]] !== SJU_OF[zs[2]]) fail('咸池不成三合：' + zs.join(''));
    sput(out, SJU_OF[zs[0]], szv(m[2], '咸池'), '咸池');
  });
  s4(out, '咸池');
  const other = segOf('b01', '亥卯未在子己酉丑在午', '为桃花煞', 5);
  [...other.matchAll(new RegExp('(' + SZ_C + SZ_C + SZ_C + ')在(' + SZ_C + ')', 'g'))].forEach((m) => {
    const zs = [...m[1]].map((z) => szv(z, '桃花别出'));
    if (SJU_OF[zs[0]] !== SJU_OF[zs[1]] || SJU_OF[zs[1]] !== SJU_OF[zs[2]]) fail('桃花别出不成三合：' + zs.join(''));
    if (out[SJU_OF[zs[0]]] !== szv(m[2], '桃花别出')) fail('两处桃花不合 ' + SJU_OF[zs[0]]);
  });
  SWX4.forEach((w) => { if (out[w] !== sat(w, '沐浴')) fail('桃花非沐浴之位 ' + w); });
  return out;
})();
const S_JIANGGAI = (() => {
  segOf('b01', '将星处乎中军华葢张乎库土是也', '华葢张乎库土是也', 8);   /* 中军谓中位，库谓墓，底本但出此一句 */
  const jx = {}, hg = {};
  SWX4.forEach((w) => {
    if (SJU[w][1] !== sat(w, '帝旺')) fail('中位非帝旺 ' + w);
    if (SJU[w][2] !== sat(w, '墓')) fail('底处非墓 ' + w);
    jx[w] = SJU[w][1]; hg[w] = sat(w, '墓');
  });
  s4(jx, '将星'); s4(hg, '华盖');
  return { jx, hg };
})();
const S_JIESHA = (() => {
  const seg = segOf('b01', '水絶在巳申子辰以巳为刼煞', '以申为刼煞', 5);
  const out = {};
  [...seg.matchAll(new RegExp('([木火金水])絶在(' + SZ_C + ')(' + SZ_C + SZ_C + SZ_C + ')以(' + SZ_C + ')为刼煞', 'g'))].forEach((m) => {
    const zs = [...m[3]].map((z) => szv(z, '劫煞'));
    if (SJU_OF[zs[0]] !== SJU_OF[zs[1]] || SJU_OF[zs[1]] !== SJU_OF[zs[2]]) fail('劫煞不成三合：' + zs.join(''));
    const w = SJU_OF[zs[0]];
    if (m[1] !== w) fail('劫煞之五行与局不合 ' + m[3]);
    const z = szv(m[4], '劫煞');
    if (szv(m[2], '劫煞') !== z) fail('劫煞绝位与所值不合 ' + w);
    sput(out, w, z, '劫煞');
  });
  s4(out, '劫煞');
  SWX4.forEach((w) => { if (out[w] !== sat(w, '绝')) fail('劫煞非绝位 ' + w); });
  return out;
})();
const S_ZAISHA = (() => {
  const seg = segOf('b01', '如申子辰将星在子午却去冲', '是灾煞也', 4);
  const out = {};
  [...seg.matchAll(new RegExp('(' + SZ_C + SZ_C + SZ_C + ')(?:将星)?在(' + SZ_C + ')(' + SZ_C + ')却去冲', 'g'))].forEach((m) => {
    const zs = [...m[1]].map((z) => szv(z, '灾煞'));
    if (SJU_OF[zs[0]] !== SJU_OF[zs[1]] || SJU_OF[zs[1]] !== SJU_OF[zs[2]]) fail('灾煞不成三合：' + zs.join(''));
    const w = SJU_OF[zs[0]], xing = szv(m[2], '灾煞'), sha = szv(m[3], '灾煞');
    if (S_JIANGGAI.jx[w] !== xing) fail('灾煞条内将星与所推不合 ' + w);
    if (schong(sha) !== xing) fail('灾煞非将星之冲 ' + w + '：' + sha + '冲' + schong(sha) + '／' + xing);
    sput(out, w, sha, '灾煞');
  });
  s4(out, '灾煞');
  SWX4.forEach((w) => { if (out[w] !== schong(SJU[w][1])) fail('灾煞非中位之冲 ' + w); });
  return out;
})();
const S_WANGSHEN = (() => {
  const seg = segOf('b01', '水生木申子辰以亥为亡神', '以寅为亡神', 5);
  const out = {};
  [...seg.matchAll(new RegExp('([金木水火])生([木火土金水])(' + SZ_C + SZ_C + SZ_C + ')以(' + SZ_C + ')为亡神', 'g'))].forEach((m) => {
    const zs = [...m[3]].map((z) => szv(z, '亡神'));
    if (SJU_OF[zs[0]] !== SJU_OF[zs[1]] || SJU_OF[zs[1]] !== SJU_OF[zs[2]]) fail('亡神不成三合：' + zs.join(''));
    const w = SJU_OF[zs[0]];
    if (m[1] !== w) fail('亡神本行与局不合 ' + m[3]);
    if (WX_SHENG[m[1]] !== m[2]) fail('亡神所生不合生序 ' + m[1] + '→' + m[2]);
    sput(out, w, szv(m[4], '亡神'), '亡神');
  });
  s4(out, '亡神');
  SWX4.forEach((w) => { if (out[w] !== sat(w, '临官')) fail('亡神非临官位 ' + w); });
  return out;
})();
const S_JU = {};
SWX4.forEach((w) => { S_JU[w] = { 马: S_YIMA[w], 池: S_XICHI[w], 盖: S_JIANGGAI.hg[w], 将: S_JIANGGAI.jx[w], 劫: S_JIESHA[w], 灾: S_ZAISHA[w], 亡: S_WANGSHEN[w] }; });
[['马', S_YIMA, 'YIMA'], ['池', S_XICHI, 'TAOHUA'], ['盖', S_JIANGGAI.hg, 'HUAGAI'], ['将', S_JIANGGAI.jx, 'JIANGXING'],
  ['劫', S_JIESHA, 'JIESHA'], ['灾', S_ZAISHA, 'ZAISHA'], ['亡', S_WANGSHEN, 'WANGSHEN']].forEach(([n, mine, key]) => {
  ZHI12.forEach((z) => { if (mine[SJU_OF[z]] !== SHENSHA_TABLES[key][z]) fail(n + '与内核不合 支' + z + '：' + mine[SJU_OF[z]] + '／' + SHENSHA_TABLES[key][z]); });
});

/* 月支所查：天德（干、卦、支三式互证）、月德、天医。 */
const S_MENGS = ['正月', '二月', '三月', '四月', '五月', '六月', '七月', '八月', '九月', '十月', '十一月', '十二月'];
const S_MENGSP = (m) => (m.length === 2 ? '(?<!十)' + m : m);      /* 「十二月庚」内含「二月庚」，单字月名须退让 */
const S_TD = (() => {
  const seg = segOf('b11', '堪舆经曰天德者正月丁', '十二月庚', 4);
  const out = {};
  S_MENGS.forEach((m, i) => {
    const mm = sonly(seg, S_MENGSP(m) + '(' + SD_C + '|坤|干|艮|巽)', '天德' + m);
    const v = ssv(mm[1], '天德' + m);
    out[ZHI12[(2 + i) % 12]] = SGAN.includes(v) ? { gan: v } : { gua: v };
  });
  if (Object.keys(out).length !== 12) fail('天德不周六月');
  return out;
})();
const S_GUA2Z = (() => {
  const trio = {}, meng = {};
  FANG.forEach((x) => {
    if (!['乾', '坤', '艮', '巽'].includes(x.mid)) return;
    const fl = [x.trio[0], x.trio[2]];
    trio[x.mid] = fl;
    const m = fl.filter((z) => SMENG.includes(z));
    if (m.length !== 1) fail('四维之卦不括一长生之支 ' + x.mid + '：' + fl.join(''));
    meng[x.mid] = m[0];
  });
  if (Object.keys(trio).length !== 4) fail('四维之卦不备');
  SMENG.forEach((z) => { if (!Object.values(meng).includes(z)) fail('长生之支不在四维卦内 ' + z); });
  return { trio, meng };
})();
const sde = (v) => (ZHI12.includes(v) ? v : S_GUA2Z.meng[v] !== undefined ? S_GUA2Z.meng[v] : SGAN.includes(v) ? v : fail('天德之式不明 ' + v));
{
  const li = segOf('b11', '曹震圭曰四孟之月以隂干为天徳者是天道惠其未生也', '故以阳干为德也', 8);
  SMENG.forEach((z) => {                                                 /* 四孟：长生既见，惠其未生之阴干 */
    const w = swxAt('长生', z), [yg, yin] = SGAN_OF_WX[w];
    shas('b11', li, yg + w + '生而' + yin + w + '未生', '天德四孟');
    if (S_TD[z].gan !== yin) fail('四孟之文与起例不合 ' + z + '：' + yin + '／' + S_TD[z].gan);
    if (SGAN.indexOf(yin) % 2 !== 1) fail('四孟月天德非阴干 ' + z);
  });
  SJI.forEach((z) => {                                                   /* 四季：墓既成，取其阳干 */
    const w = swxAt('墓', z), yg = SGAN_OF_WX[w][0];
    shas('b11', li, yg + w + '墓', '天德四季');
    if (S_TD[z].gan !== yg) fail('四季之文与起例不合 ' + z + '：' + yg + '／' + S_TD[z].gan);
    if (SGAN.indexOf(yg) % 2 !== 0) fail('四季月天德非阳干 ' + z);
  });
  SZHONG.forEach((z) => { if (!S_TD[z].gua) fail('四仲月天德当为卦 ' + z); });
  /* 印绶篇：逐日干出天德月德，干、卦、支三式杂出，午月两见。 */
  const ys = segOf('b01', '子天徳在巽月徳在壬', '天徳在癸月徳在壬', 8);
  const pair = {};
  [...ys.matchAll(new RegExp('([子亥])(?:月)?(?:正印|偏印)?天徳在(' + SD_C + '|坤|干|艮|巽|' + SZ_C + ')月徳在(' + SD_C + ')', 'g'))]
    .concat([...ys.matchAll(new RegExp('([寅卯巳午申酉])月(?:正印|偏印)天徳在(' + SD_C + '|坤|干|艮|巽|' + SZ_C + ')月徳在(' + SD_C + ')', 'g'))])
    .forEach((m) => { (pair[m[1]] = pair[m[1]] || []).push({ d: ssv(m[2], '印绶篇天德'), yd: m[3] }); });
  if (Object.keys(pair).length !== 8) fail('印绶篇取得 ' + Object.keys(pair).length + ' 月');
  if (!pair.午 || pair.午.length !== 2) fail('印绶篇午月当两见（一式以支、一式以卦）');
  const ysAll = Object.entries(pair).flatMap(([z, vs]) => vs.map((v) => z + v.d + v.yd));   /* 以底本字面计，午月支卦两式各为一对 */
  if (new Set(ysAll).size !== 9) fail('印绶篇天德月德之对非九，实得 ' + new Set(ysAll).size);
  Object.entries(pair).forEach(([z, vs]) => {
    const want = sde(S_TD[z].gan || S_TD[z].gua);
    vs.forEach((v) => {
      if (sde(v.d) !== want) fail('印绶篇与起例不合 ' + z + '：' + v.d + '／' + want);
      if (SHENSHA_TABLES.TIANDE[z] !== want) fail('印绶篇与内核不合 ' + z + '：' + want + '／' + SHENSHA_TABLES.TIANDE[z]);
      if (SHENSHA_TABLES.YUEDE[z] !== v.yd) fail('印绶篇月德与内核不合 ' + z + '：' + v.yd + '／' + SHENSHA_TABLES.YUEDE[z]);
    });
    S_TD[z].ys = [...new Set(vs.map((v) => v.d))];
  });
}
const S_DE = {};
ZHI12.forEach((z) => {
  const v = S_TD[z];
  S_DE[z] = { txt: v.gan || v.gua, can: sde(v.gan || v.gua), ys: v.ys || null };
  if (v.gan) { if (SHENSHA_TABLES.TIANDE[z] !== v.gan) fail('天德干与内核不合 ' + z + '：' + v.gan + '／' + SHENSHA_TABLES.TIANDE[z]); }
  else if (SHENSHA_TABLES.TIANDE[z] !== S_GUA2Z.meng[v.gua]) fail('天德卦式所取非长生之支 ' + z + '：' + v.gua + '→' + S_GUA2Z.meng[v.gua] + '／' + SHENSHA_TABLES.TIANDE[z]);
});
const S_YD = (() => {
  const seg = segOf('b11', '厯例曰月德者正五九月在丙', '四八十二月在庚', 7);
  const out = {};
  [['正五九月', '丙', SJU.火], ['二六十月', '甲', SJU.木], ['三七十一月', '壬', SJU.水], ['四八十二月', '庚', SJU.金]]
    .forEach(([ms, g, zs]) => {
      shas('b11', seg, ms + '在' + g, '月德');
      zs.forEach((z) => { if (out[z]) fail('月德重出 ' + z); out[z] = g; });
      if (SGAN.indexOf(g) % 2 !== 0) fail('月德非阳干 ' + g);
      if (SGAN_WX[g] !== SJU_OF[zs[0]]) fail('月德之干不属其局 ' + g + '／' + SJU_OF[zs[0]]);
    });
  if (Object.keys(out).length !== 12) fail('月德不周 ' + Object.keys(out).length);
  ZHI12.forEach((z) => { if (SHENSHA_TABLES.YUEDE[z] !== out[z]) fail('月德与内核不合 ' + z + '：' + out[z] + '／' + SHENSHA_TABLES.YUEDE[z]); });
  return out;
})();
const S_TIANYI_MONTH = (() => {
  segOf('b11', '厯例曰天医者正月起戌顺行十二辰', '顺行十二辰', 5);
  const out = {};
  for (let i = 0; i < 12; i += 1) out[ZHI12[(2 + i) % 12]] = snn('戌', i);   /* 正月建寅起戌，顺行十二辰 */
  if (out.寅 !== '戌' || out.酉 !== '巳' || out.丑 !== '酉') fail('天医顺行之例不合');
  const li = segOf('b11', '曹震圭曰天医者三合后辰能使万物死而复生', '戌为寅之后辰是也', 8);
  shas('b11', li, '如正月建寅三合为寅午戌而戌为寅之后辰是也', '天医三合');
  ZHI12.forEach((z) => {
    const zs = SJU[SJU_OF[z]], before = zs[(zs.indexOf(z) + 2) % 3];
    if (out[z] !== before) fail('天医非三合局中居月建前者 ' + z + '：' + out[z] + '／' + before);
  });
  return out;
})();
/* 宗镜天喜（协纪引选择宗镜）：正月起戌顺轮，与天医之序同环，两事一名而别出，故亦入表以见其同。 */
const S_XI = (() => {
  const seg = segOf('b21', '选择宗镜曰天喜者正月戌', '故曰天喜', 4);
  const out = {};
  ['正月戌', '二月亥', '三月子', '四月丑'].forEach((x, i) => {            /* 底本但出四月，余八阅「顺轮十二月」之文 */
    if (!seg.includes(x)) fail('宗镜天喜段内无「' + x + '」');
    sput(out, ZHI12[(2 + i) % 12], szv(x[2], '宗镜天喜'), '宗镜天喜');
  });
  for (let i = 4; i < 12; i += 1) out[ZHI12[(2 + i) % 12]] = snn('戌', i);
  if (Object.keys(out).length !== 12) fail('宗镜天喜只取到 ' + Object.keys(out).length + ' 月');
  if (seg.includes('五月') || seg.includes('六月')) fail('宗镜天喜段别有月日之文，须复核所取四月之外是否另有明文');
  shas('b21', seg, '顺轮十二月乃日支与月建三合故曰天喜', '宗镜天喜之理');
  ZHI12.forEach((z) => {
    if (out[z] !== S_TIANYI_MONTH[z]) fail('宗镜天喜与天医不同环 ' + z + '：' + out[z] + '／' + S_TIANYI_MONTH[z]);
    if (SJU[SJU_OF[z]][(SJU[SJU_OF[z]].indexOf(z) + 2) % 3] !== out[z]) fail('宗镜天喜不月建三合 ' + z);
  });
  return out;
})();
const S_YUE = {};
ZHI12.forEach((z) => { S_YUE[z] = { de: S_DE[z], yd: S_YD[z], yi: S_TIANYI_MONTH[z], xi: S_XI[z] }; });

/* 四时天喜：通书派与历例派两出，唯春不同；曹震圭以子母之推拉历例一派，通书之春以火墓推。 */
const S_TIANXI = (() => {
  const S_JIE = ['春', '夏', '秋', '冬'];
  const WX_JIE = { 春: '木', 夏: '火', 秋: '金', 冬: '水' };
  const one = (b, anchor, w) => {
    const seg = segOf(b, anchor, anchor, anchor.length);
    const out = {};
    [...seg.matchAll(/(春|夏|秋|冬)([子丑寅卯辰巳午未申酉戌亥戍夘])/g)].forEach((m) => sput(out, m[1], szv(m[2], w), w));
    if (Object.keys(out).length !== 4) fail(w + '不周四时');
    return out;
  };
  const tong = one('b01', '此外又有天喜神春戌夏丑秋辰冬未', '天喜通书');
  const li = one('b11', '厯例曰春午夏丑秋辰冬未', '天喜历例');
  const cao = segOf('b11', '曹震圭曰天喜者四时天道喜爱之辰也', '火墓于戌也', 5);
  [['春', '午', '王'], ['夏', '丑', '墓'], ['秋', '辰', '墓'], ['冬', '未', '墓']].forEach(([j, z, kind]) => {
    const child = j === '夏' ? '金' : WX_SHENG[WX_JIE[j]];
    const at = sat(child, kind === '王' ? '帝旺' : '墓');
    if (li[j] !== z || at !== z) fail('天喜曹氏之推不合 ' + j + '：' + z + '／' + at);
  });
  [['春', '木生火为子以火王于午为天喜也'], ['夏', '故以金为子金之所居者丑以丑为天喜也'],
    ['秋', '秋金生水为子水之所居者辰以辰为天喜也'], ['冬', '冬水生木为子木之所居者未以未为天喜也']]
    .forEach(([j, frag]) => shas('b11', cao, frag, '天喜曹氏' + j));
  shas('b11', cao, '夏火生土土无正位', '天喜夏特例');
  shas('b11', cao, '春气发泄万物始生未成体实而无所居故取王为喜', '天喜春取王');
  shas('b11', cao, '葢春木生火火墓于戌也', '天喜通书之推');
  if (sat(WX_SHENG.木, '墓') !== tong.春) fail('天喜通书派之春不合火墓');
  S_JIE.forEach((j) => { if (SHENSHA_TABLES.TIANXI_SEASON[j] !== tong[j]) fail('天喜与内核不合 ' + j + '：' + tong[j] + '／' + SHENSHA_TABLES.TIANXI_SEASON[j]); });
  if (li.夏 !== tong.夏 || li.秋 !== tong.秋 || li.冬 !== tong.冬) fail('两天喜派唯春当不合');
  return { 通书: tong, 历例: li };
})();

/* 年支所查：孤辰寡宿（一进一退）、元辰（冲前冲后）。 */
const S_FANG4 = [['亥', '子', '丑'], ['寅', '卯', '辰'], ['巳', '午', '未'], ['申', '酉', '戌']];
const S_GUA = (() => {
  const seg = segOf('b01', '如亥子丑逐方三位进前一辰见寅为孤', '皆依此推', 5);
  shas('b01', seg, '进前一辰见寅为孤', '孤辰');
  shas('b01', seg, '退后一辰见戌为寡', '寡宿');
  shas('b01', seg, '其余三方皆依此推', '孤寡余方');
  if (S_FANG4.flat().length !== 12) fail('孤寡不周十二支');
  const gu = {}, gua = {};
  S_FANG4.forEach((zs) => {
    zs.forEach((z) => { gu[z] = snn(zs[2], 1); gua[z] = snn(zs[0], -1); });
  });
  if (new Set(Object.values(gu).concat(Object.values(gua))).size !== 8) fail('孤辰寡宿所值当为八方之支');
  Object.entries(SHENSHA_TABLES.GUCHEN).forEach(([z, v]) => { if (gu[z] !== v) fail('孤辰与内核不合 ' + z + '：' + gu[z] + '／' + v); });
  Object.entries(SHENSHA_TABLES.GUASU).forEach(([z, v]) => { if (gua[z] !== v) fail('寡宿与内核不合 ' + z + '：' + gua[z] + '／' + v); });
  return { gu, gua };
})();
const S_YUAN = (() => {
  const seg = segOf('b01', '是以阳男阴女在冲前一位支辰', '余干午未半之', 6);
  shas('b01', seg, '阳男阴女在冲前一位支辰', '元辰阳');
  shas('b01', seg, '阴男阳女在冲后一位支辰', '元辰阴');
  shas('b01', seg, '甲子生男与甲午对冲即乙未为正', '元辰阳男之例');
  shas('b01', seg, '乙丑生男与乙未对冲即甲午为正', '元辰阴男之例');
  const qian = {}, hou = {};
  ZHI12.forEach((z) => { qian[z] = snn(schong(z), 1); hou[z] = snn(schong(z), -1); });
  if (qian.子 !== '未' || hou.丑 !== '午') fail('元辰不合底本之例：甲子当得未、乙丑当得午');
  if (schong('子') !== '午' || schong('丑') !== '未') fail('对冲之例不合');
  if (SHENSHA_TABLES.YUANCHEN) fail('内核已有元辰表，须改入互校');
  return { qian, hou };
})();

/* 底本无全表可取者，明记为阙，不补数。阙亦须有证：三书既无查法之文，便不得凭空补表。 */
const S_QUE = (() => {
  const seg = segOf('b01', '乃甲人见丙寅丙子乙人见丁亥丁丑', '余例推', 3);
  if (/丙人见|丁人见|戊人见|庚人见/.test(seg)) fail('福星贵人底本已有全表，须改入盘');
  if (!seqSet(['寅', '子'], SHENSHA_TABLES.FU_XING.甲)) fail('福星甲干之文与内核不合');
  const qifA = /(正月|年建|子年|顺行|逆行|十二辰|起)/;
  ['b01', 'b11', 'b21'].forEach((b) => {
    [...flat(T[b]).matchAll(/红鸾|紅鸞/g)].forEach((m) => {
      if (qifA.test(flat(T[b]).slice(m.index, m.index + 14))) fail('红鸾在' + b + '已有查法之文，须改入盘');
    });
  });
  ['b01', 'b11', 'b21'].forEach((b) => {
    [...flat(T[b]).matchAll(/天喜/g)].forEach((m) => {
      const w = flat(T[b]).slice(m.index, m.index + 10);
      if (/年[支辰]|生年/.test(w)) fail('天喜年支之派在' + b + '已有查法之文，须改入盘');
    });
  });
  const names = ['红鸾', '天喜（年支）', '福星贵人'];
  return names;
})();

/* ── 二〇 六十甲子日柱神煞格（《三命通会》《御定星历考原》《钦定协纪辨方书》《渊海子平》《六壬大全》） ──
 * 盘面以六旬为行、十干为列，一格一日；八格各注其所值之日。目目三路取实：底本字面、
 * 依已抽之禽象五行禄位旬空当场推出、与内核 symbolic-stars 逐日相校，一有不合即不写文件。 */
const JZ60 = [];
for (let i = 0; i < 60; i += 1) JZ60.push(SGAN[i % 10] + ZHI12[i % 12]);
if (new Set(JZ60).size !== 60) fail('六十甲子有重出');
const JZ1_C = '(' + SG_C + ')(' + SZ_C + ')';
const SZ_ONE = new RegExp('^' + SZ_C + '$');
const SG_ONE = new RegExp('^' + SG_C + '$');
const jzi = (x, w) => { const i = JZ60.indexOf(x); if (i < 0) fail(w + ' 「' + x + '」不成六十甲子'); return i; };
/* 连写之干支串：逐对取之，字数不敷即止。 */
const jzRun = (s, w, n) => {
  if (s.length !== n * 2) fail(w + ' 之串「' + s + '」长 ' + s.length + '，当为 ' + n * 2 + ' 字');
  const out = [];
  for (let i = 0; i < s.length; i += 2) {
    if (!SG_ONE.test(s[i])) fail(w + ' 「' + s[i] + '」非干');
    if (!SZ_ONE.test(s[i + 1] || '')) fail(w + ' 「' + (s[i + 1] || '') + '」非支');
    out.push(sgv(s[i], w) + szv(s[i + 1], w));
  }
  out.forEach((x) => jzi(x, w));
  return out;
};
const runOf = (seg, pre, n, w) => {
  const m = new RegExp(pre + '((?:' + JZ1_C + '){' + n + '})').exec(seg);
  if (!m) fail(w + ' 段内无「' + pre + '」后连写 ' + n + ' 日之文');
  return jzRun(m[1], w, n);
};
const dsort = (a) => a.slice().sort((x, y) => JZ60.indexOf(x) - JZ60.indexOf(y));
const dset = (a, b) => dsort(a).join('') === dsort(b).join('');
const djz = (m, w) => sgv(m[1], w) + szv(m[2], w);
/* 旬首之目在组一时，干支占组 k、k+1。 */
const djzAt = (m, k, w) => sgv(m[k], w) + szv(m[k + 1], w);
/* 干支之五行与阴阳取内核公共字表，回校本文第十九段之干五行表与禽象表。 */
const SD_WX = Object.assign({}, GAN_WX_MAP, ZHI_WX_MAP);
const SD_YY = Object.fromEntries([].concat(STEMS.map((x) => [x.z, x.yy]), BRANCHES.map((x) => [x.z, x.yy])));
SGAN.forEach((g, i) => {
  if (SD_WX[g] !== SGAN_WX[g]) fail('内核干五行表与本文不合 ' + g + '：' + SD_WX[g] + '／' + SGAN_WX[g]);
  if (SD_YY[g] !== i % 2) fail('干之阴阳不合其序 ' + g);
});
ZHI12.forEach((z, i) => { if (SD_YY[z] !== i % 2) fail('支之阴阳不合其序 ' + z); });
BRANCHES.forEach((b) => { if (S_QIN[b.sx] && S_QIN[b.sx] !== b.z) fail('底本禽象与内核生肖不合 ' + b.sx); });
const S_SHENG = Object.fromEntries(BRANCHES.map((b) => [b.sx, b.z]));
const S_SHENG_QUE = BRANCHES.filter((b) => !S_QIN[b.sx]).map((b) => b.sx + '下' + b.z);
const sqx = (v, w) => { const z = S_QIN[v] || S_SHENG[v]; if (!z) fail(w + ' 「' + v + '」非禽象'); return z; };

/* 六旬与旬空：旬首之后二位即空亡。三命全举两支为的证，通书但举其用者。 */
const XUN6 = [0, 10, 20, 30, 40, 50].map((k) => ({ head: JZ60[k], kong: [ZHI12[(k + 10) % 12], ZHI12[(k + 11) % 12]] }));
if (XUN6.length !== 6 || new Set(XUN6.map((x) => x.head)).size !== 6) fail('六旬不周');
if (XUN6[4].kong.join('') !== '寅卯') fail('旬空与三命「甲辰旬以寅卯为空亡」之例不合');
{
  const tong = segOf('b21', '如甲禄在寅乙禄在夘甲辰旬寅卯空故甲辰乙巳为无禄也', '癸亥为无禄也', 6);
  const ks = [...tong.matchAll(/(甲[子戌申午辰寅])旬([子丑寅卯辰巳午未申酉戌亥]{1,2})空/g)];
  if (ks.length !== 6) fail('通书旬空之句取得 ' + ks.length + ' 条，当为六');
  ks.forEach((m) => {
    const x = XUN6.filter((r) => r.head === m[1]);
    if (x.length !== 1) fail('通书旬首「' + m[1] + '」不在六旬');
    [...m[2]].forEach((z) => { if (!x[0].kong.includes(z)) fail('通书旬空与所推不合 ' + m[1] + '：' + z + '／' + x[0].kong.join('')); });
  });
  const lus = [...tong.matchAll(new RegExp('(' + SG_C + ')禄在(' + SZ_C + ')', 'g'))];
  if (lus.length < 8) fail('通书禄文只取得 ' + lus.length + ' 条');
  lus.forEach((m) => {
    const g = sgv(m[1], '通书禄文'), z = szv(m[2], '通书禄文');
    if (S_LU[g] !== z) fail('通书之禄与第十九盘禄表不合 ' + g + '：' + z + '／' + S_LU[g]);
  });
}
const xunIdx = (x) => Math.floor(jzi(x, '旬') / 10);

/* 天赦：天宝历立干支之目，厯例定四时之日，协纪明干不克支之理，曹氏别为一派。 */
const D_SHE = (() => {
  const b01 = segOf('b01', '有天赦日春戊寅夏甲午秋戊申冬甲子', '乃天四时専气生育万物', 10);
  const b11 = segOf('b11', '天寳厯曰天赦者赦过宥罪之辰也', '故以甲戊配成天赦', 8);
  const cao = segOf('b11', '曹震圭曰天赦者乃天之赦过宥罪之神也', '若戊子则以土克水', 8);
  shas('b11', cao, '乃四时当王之阳辰', '天赦四时');
  shas('b11', cao, '戊子则以土克水', '天赦克支之例');
  const m = /天之生育(.{3})地之成立(.{4})故以/.exec(b11);
  if (!m) fail('天宝历干支之目不认');
  const gan = [...m[1]].filter((c) => SG_ONE.test(c)).map((c) => sgv(c, '天赦干'));
  const zhi = [...m[2]].map((c) => szv(c, '天赦支'));
  if (gan.sort().join('') !== '戊甲' || zhi.length !== 4) fail('天赦干支之目取得 干' + gan.join('') + ' 支' + zhi.join(''));
  /* 四时当王之阳支：其行旺于其时（旺行出考原五虚句），支之五行同而其序皆阳。 */
  const wang = {};
  ['春', '夏', '秋', '冬'].forEach((j) => {
    const z = ZHI12.filter((x) => SD_WX[x] === DANG[j] && SD_YY[x] === 0);
    if (z.length !== 1) fail(j + ' 之旺阳支不唯一：' + z.join(''));
    wang[j] = z[0];
  });
  if (zhi.slice().sort().join('') !== Object.values(wang).sort().join('')) fail('天赦之支与四时旺阳之支不合：' + zhi.join('') + '／' + Object.values(wang).join(''));
  const all = [];
  gan.forEach((g) => zhi.forEach((z) => { if (JZ60.includes(g + z)) all.push(g + z); }));
  if (all.length !== 8) fail('甲戊配寅午申子只成 ' + all.length + ' 日');
  const ke = all.filter((x) => WX_KE[SD_WX[x[0]]] === SD_WX[x[1]]);
  if (ke.join('') !== '戊子') fail('天赦干克支者当惟戊子，实得 ' + ke.join(''));
  const keep = all.filter((x) => !ke.includes(x));
  const mm = [...b01.matchAll(new RegExp('(春|夏|秋|冬)' + JZ1_C, 'g'))];
  if (mm.length !== 4) fail('天赦四时之文取得 ' + mm.length + ' 条');
  const xu = {};
  mm.forEach((x) => {
    const d = djzAt(x, 2, '天赦');
    if (!keep.includes(d)) fail('天赦 ' + x[1] + ' 之' + d + ' 不合干不克支之理');
    if (d[1] !== wang[x[1]]) fail('天赦 ' + x[1] + ' 不取其旺阳之支 ' + d);
    sput(xu, x[1], d, '天赦');
  });
  s4(xu, '天赦');
  const bie = {};
  [...cao.matchAll(new RegExp('(春|夏|秋|冬)起' + JZ1_C, 'g'))].forEach((x) => sput(bie, x[1], djzAt(x, 2, '曹氏天赦'), '曹氏天赦'));
  s4(bie, '曹氏天赦');
  Object.values(bie).forEach((x) => { if (Object.values(xu).includes(x)) fail('曹氏别派与正派重出 ' + x); });
  Object.entries(SHENSHA_TABLES.TIAN_SHE).forEach(([j, x]) => { if (xu[j] !== x) fail('天赦与内核不合 ' + j + '：' + x + '／' + xu[j]); });
  return { xu, keep, ke, bie };
})();

/* 四废：通书出四时之干而以支干连见定其支，考原厯例与之合；三命所添丁未连见不合，记为异文。 */
const D_FEI = (() => {
  const b01 = segOf('b01', '有四废日春庚申夏壬子秋甲寅冬丙午', '废者囚死无用之谓也', 9);
  const li = segOf('b11', '厯例曰春庚申辛酉夏壬子癸亥秋甲寅乙卯冬丙午丁巳', '福徳不临之辰', 6);
  const tong = segOf('b11', '通书云春以庚辛为废', '谓之支干连见', 6);
  const cao = segOf('b11', '曹震圭曰四废者干支俱絶也', '他仿此', 3);
  shas('b11', tong, '春庚辛者而申酉亦属金', '四废连见');
  shas('b11', cao, '庚申辛酉絶于春寅卯辰也', '四废俱絶');
  const SEAS = ['春', '夏', '秋', '冬'];
  const ganBy = {};
  [...tong.matchAll(/(春|夏|秋|冬)以([甲乙丙丁戊己庚辛壬癸]{2})为废/g)].forEach((m) => sput(ganBy, m[1], m[2], '四废干'));
  s4(ganBy, '四废干');
  SEAS.forEach((j) => [...ganBy[j]].forEach((g) => {
    const s = SISHI[j][SD_WX[g]];
    if (s !== '囚' && s !== '死') fail('四废 ' + j + ' 之' + g + '（' + SD_WX[g] + '）于四时不当囚死，作' + s);
  }));
  const tui = {};
  SEAS.forEach((j) => {
    tui[j] = [...ganBy[j]].map((g) => {
      const z = ZHI12.filter((x) => SD_WX[x] === SD_WX[g] && SD_YY[x] === SD_YY[g]);
      if (z.length !== 1) fail(g + ' 同五行同阴阳之支不唯一：' + z.join(''));
      return g + z[0];
    });
  });
  const kaoYuan = {};
  [...li.matchAll(new RegExp('(春|夏|秋|冬)' + JZ1_C + JZ1_C, 'g'))].forEach((m) => {
    sput(kaoYuan, m[1], [djzAt(m, 2, '四废考原'), djzAt(m, 4, '四废考原')], '四废考原');
  });
  s4(kaoYuan, '四废考原');
  SEAS.forEach((j) => {
    if (kaoYuan[j].join('') !== tui[j].join('')) fail('四废考原厯例与支干连见所推不合 ' + j + '：' + kaoYuan[j].join('') + '／' + tui[j].join(''));
  });
  const sm4 = {};
  [...b01.matchAll(new RegExp('(春|夏|秋|冬)' + JZ1_C, 'g'))].forEach((m) => sput(sm4, m[1], djzAt(m, 2, '四废三命'), '四废三命'));
  s4(sm4, '四废三命');
  SEAS.forEach((j) => { if (sm4[j] !== kaoYuan[j][0]) fail('四废三命正句与考原不同 ' + j + '：' + sm4[j] + '／' + kaoYuan[j][0]); });
  const tian = runOf(b01, '又添', 4, '四废三命又添');
  if (tian.map((x) => x[0]).join('') !== '辛癸乙丁') fail('四废又添之干不合：' + tian.join(''));
  const sanming = {};
  SEAS.forEach((j, i) => { sanming[j] = [sm4[j], tian[i]]; });
  const yiA = SEAS.map((j) => sanming[j]).flat().filter((x) => !Object.values(tui).flat().includes(x));
  const yiB = Object.values(tui).flat().filter((x) => !Object.values(sanming).flat().includes(x));
  if (yiA.join('') !== '丁未' || yiB.join('') !== '丁巳') fail('四废两式所差非丁未／丁巳，实得 ' + yiA.join('') + '／' + yiB.join(''));
  const K = SHENSHA_TABLES.SI_FEI;
  SEAS.forEach((j) => {
    if ((K[j] || []).join('') !== sanming[j].join('')) fail('内核四废从三命之式，今与' + j + '不合：' + (K[j] || []).join('') + '／' + sanming[j].join(''));
  });
  return { zheng: kaoYuan, sanming, yi: { b01: '丁未', b11: '丁巳' } };
})();


/* 十恶大败：六甲旬中日干之禄入本旬空亡者。通书全举十日并逐旬出禄空之例，六壬大全、元白经同其文。 */
const D_BAI = (() => {
  const li = segOf('b21', '通书云甲辰乙巳庚辰辛巳丙申戊戌丁亥己丑壬申癸亥', '故云无禄', 4);
  const b01 = segOf('b01', '六甲旬中十个日値禄入空亡', '乙丑等日皆仿此', 7);
  const yuan = segOf('b01', '元白经曰十恶都来十个辰', '丁巳年见癸亥日', 7);
  const ren = segOf('b02', '十恶大败日乃无禄之日也', '故为无禄之日', 6);
  shas('b01', b01, '甲以寅为禄乙以卯为禄甲辰旬以寅卯为空亡', '十恶禄空之例');
  shas('b01', b01, '壬以亥为禄甲子旬以亥为空亡', '十恶禄空之例二');
  shas('b21', li, '此十日禄皆落空', '十恶无禄之理');
  const tong = runOf(li, '通书云', 10, '十恶通书');
  const a2 = runOf(b01, '如', 2, '十恶三命首');
  if (a2.join('') !== '甲辰乙巳') fail('十恶三命首二日不合：' + a2.join(''));
  shas('b01', b01, '壬申者', '十恶三命壬申');
  const b01d = a2.concat(['壬申'], runOf(b01, '余如', 7, '十恶三命余如'));
  const yy = [...yuan.matchAll(new RegExp('年见' + JZ1_C + '日', 'g'))].map((m) => djz(m, '十恶元白经'));
  if (yy.length !== 10) fail('元白经之文取得 ' + yy.length + ' 日，当为十');
  const g02 = /盖((?:[一-龥][、，]?)*)此十日内/.exec(ren);
  if (!g02) fail('六壬大全十恶之文不认');
  const b02d = jzRun(g02[1].replace(/[、，]/g, ''), '十恶六壬', 10);
  const tui = JZ60.filter((x) => XUN6[xunIdx(x)].kong.includes(S_LU[x[0]]));
  if (tui.length !== 10) fail('禄入旬空者取得 ' + tui.length + ' 日，当为十');
  [['通书', tong], ['六壬大全', b02d], ['元白经', yy]].forEach(([n, a]) => {
    if (!dset(tui, a)) fail('十恶大败之推导与' + n + '不合：' + dsort(tui).join(' ') + '／' + dsort(a).join(' '));
  });
  if (b01d.length !== 10) fail('三命散文取得 ' + b01d.length + ' 日，当为十');
  const yi = b01d.filter((x) => !tui.includes(x));
  if (yi.join('') !== '乙丑') fail('三命散文之异文非乙丑，实得 ' + yi.join(''));
  if (!dset(SHENSHA_TABLES.SHI_E, tui)) fail('十恶大败与内核不合：' + dsort(SHENSHA_TABLES.SHI_E).join(' ') + '／' + dsort(tui).join(' '));
  const byXun = XUN6.map((x, i) => ({ head: x.head, kong: x.kong, days: tui.filter((d) => xunIdx(d) === i) }));
  if (byXun.reduce((n, r) => n + r.days.length, 0) !== 10) fail('十恶逐旬之分不周');
  return { days: tui, yi: '乙丑', byXun };
})();

/* 阴阳差错：前六日自子至巳各居一干，后六日即其干而支易其对冲。 */
const D_CUO = (() => {
  const s = segOf('b01', '阴阳差错煞', '十二日也', 4);
  const days = runOf(s, '乃', 12, '阴阳差错');
  const qian = days.slice(0, 6), hou = days.slice(6);
  if (new Set(qian.map((x) => x[0])).size !== 6) fail('阴阳差错前半之干有重：' + qian.map((x) => x[0]).join(''));
  if (qian.map((x) => x[1]).join('') !== '子丑寅卯辰巳') fail('阴阳差错前半之支非自子至巳：' + qian.map((x) => x[1]).join(''));
  const dui = qian.map((x) => x[0] + schong(x[1]));
  if (dui.join('') !== hou.join('')) fail('阴阳差错后半非前半之对冲：' + dui.join('') + '／' + hou.join(''));
  if (!dset(SHENSHA_TABLES.YIN_YANG_CUO, days)) fail('阴阳差错与内核不合：' + dsort(SHENSHA_TABLES.YIN_YANG_CUO).join(' ') + '／' + dsort(days).join(' '));
  return { days, dui: qian.map((x, i) => ({ gan: x[0], a: x[1], b: hou[i][1] })) };
})();

/* 魁罡：四位皆阳干居辰戌。诗定其名，说定其所以名，再与内核四日相较。 */
const D_GANG = (() => {
  const ge = segOf('b01', '壬辰庚戌与庚辰戊戌魁罡四座神', '魁罡四座神', 5);
  const ety = segOf('b01', '辰是水库属天罡', '天冲地击', 4);
  const shuo = segOf('b01', '按此格俱用辰戌独天干少异', '不必拘论', 4);
  shas('b01', ety, '辰是水库属天罡', '魁罡之名');
  shas('b01', ety, '戌是火库属地魁', '魁罡之名');
  shas('b01', shuo, '俱用辰戌', '魁罡同支');
  shas('b01', shuo, '既曰日德又曰魁罡', '魁罡日德相叠');
  const days = jzRun(ge.slice(0, ge.indexOf('魁罡')).replace(/与/g, ''), '魁罡诗', 4);
  if (days.join('') !== '壬辰庚戌庚辰戊戌') fail('魁罡诗之文不合：' + days.join(''));
  days.forEach((x) => {
    if (!'辰戌'.includes(x[1])) fail('魁罡 ' + x + ' 不居辰戌');
    if (SD_YY[x[0]] !== 0) fail('魁罡 ' + x + ' 之干非阳');
  });
  if (!dset(SHENSHA_TABLES.KUI_GANG, days)) fail('魁罡与内核不合：' + dsort(SHENSHA_TABLES.KUI_GANG).join('') + '／' + days.join(''));
  return { days };
})();

/* 日德：五阳干各居一位，支惟寅辰戌。三命出所以名格之理，渊海子平同出其日。 */
const D_DE = (() => {
  const s = segOf('b01', '此格止有五日甲寅丙辰戊辰庚辰壬戌', '故名日德也', 5);
  const b14 = segOf('b14', '日德有五', '日是也', 3).replace(/[、，：；]/g, '');
  const days = runOf(s, '止有五日', 5, '日德三命');
  const d14 = runOf(b14, '日德有五', 5, '日德渊海');
  if (!dset(days, d14)) fail('日德两书之日不合：' + days.join('') + '／' + d14.join(''));
  shas('b01', s, '取甲丙戊庚壬五阳干', '日德五阳');
  shas('b01', s, '甲坐寅得禄', '日德甲例');
  shas('b01', s, '寅为三阳之首', '日德寅');
  shas('b01', s, '辰戍为魁罡之地', '日德辰戌');
  const YANG = SGAN.filter((g) => SD_YY[g] === 0);
  const gs = days.map((x) => x[0]);
  if ([...gs].sort().join('') !== [...YANG].sort().join('')) fail('日德之干非五阳干：' + gs.join(''));
  days.forEach((x) => { if ('寅辰戌'.indexOf(x[1]) < 0) fail('日德 ' + x + ' 之支非寅辰戌'); });
  if (S_LU.甲 !== '寅') fail('日德「甲坐寅得禄」与禄表不合');
  if (!dset(SHENSHA_TABLES.RI_DE, days)) fail('日德与内核不合：' + dsort(SHENSHA_TABLES.RI_DE).join('') + '／' + days.join(''));
  return { days };
})();

/* 日贵：干自坐其所值之天乙。阳干居阳支而天乙在阴支，故惟二阴干得四日，且昼夜各一。 */
const D_GUI = (() => {
  const s = segOf('b14', '日贵者何', '癸卯耳', 3).replace(/[、，：；]/g, '');
  const ye = segOf('b14', '日贵有时法类同', '夜要夜贵矣', 5);
  const shiB14 = segOf('b14', '丁日猪鸡癸兔蛇', '癸兔蛇', 3);
  const shiB01 = segOf('b01', '丁日猪鸡癸兎蛇', '癸兎蛇', 3);
  shas('b14', s, '即甲戊兼牛羊之类', '日贵引贵人之目');
  shas('b14', ye, '须分昼夜贵', '日贵昼夜');
  const days = runOf(s, '止有四日', 4, '日贵渊海');
  const tui = [];
  SGAN.forEach((g) => S_TIANYI[g].forEach((z) => { if (JZ60.includes(g + z)) tui.push(g + z); }));
  if (!dset(tui, days)) fail('日贵与干自坐天乙之推不合：' + dsort(tui).join('') + '／' + dsort(days).join(''));
  if (days.some((x) => SD_YY[x[0]] !== 1)) fail('日贵有阳干之日：' + days.join(''));
  /* 诗诀以禽象藏其支：渊海作兔、三命作兎，兔下一位底本禽象表元阙，取内核生肖表补之。 */
  const QIN_C = '[鼠牛虎兔蛇马羊猴鸡狗猪]';
  const shi = {};
  [shiB14, shiB01].forEach((seg) => {
    const f = seg.replace(/兎/g, '兔');
    const mm = [...f.matchAll(new RegExp('([丁癸])日?(' + QIN_C + ')(' + QIN_C + ')', 'g'))];
    if (mm.length !== 2) fail('日贵诗诀不认，取得 ' + mm.length + ' 句');
    mm.forEach((m) => {
      const g = m[1], zs = [sqx(m[2], '日贵禽象'), sqx(m[3], '日贵禽象')].sort().join('');
      const want = S_TIANYI[g].slice().sort().join('');
      if (zs !== want) fail('日贵禽象与天乙之表不合 ' + g + '：' + zs + '／' + want);
      if (shi[g] && shi[g] !== zs) fail('两书日贵禽象不合 ' + g + '：' + shi[g] + '／' + zs);
      shi[g] = zs;
    });
  });
  if (Object.keys(shi).sort().join('') !== '丁癸') fail('日贵禽象所出之干非丁癸：' + Object.keys(shi).join(''));
  if (S_SHENG_QUE.join('') !== '兔下卯') fail('底本禽象所阙非兔下一位，须复核：' + S_SHENG_QUE.join(''));
  const zhou = {};
  days.forEach((x) => {
    const k = S_TIANYI[x[0]].indexOf(x[1]);
    if (k < 0) fail('日贵 ' + x + ' 不干其干之天乙');
    (zhou[x[0]] = zhou[x[0]] || []).push((k === 0 ? '昼' : '夜') + x[1]);
  });
  Object.entries(zhou).forEach(([g, v]) => {
    if (new Set(v.map((y) => y[0])).size !== 2) fail('日贵' + g + '不备昼夜：' + v.join(''));
  });
  if (!dset(SHENSHA_TABLES.RI_GUI, days)) fail('日贵与内核不合：' + dsort(SHENSHA_TABLES.RI_GUI).join('') + '／' + days.join(''));
  return { days, zhou, shi };
})();

/* 孤鸾：底本列八日，其五为古歌以五行禽象所藏之名，其三别出。歌有断语之词，故惟取所藏之名而不录其文。 */
const D_LUAN = (() => {
  const s = segOf('b01', '乃乙巳丁巳辛亥戊申甲寅', '壬子等日', 4);
  const ge = segOf('b01', '古歌曰木火逢蛇', '时对孤鸾舞一塲', 7);
  const m = /古歌曰([一-龥]{28})/.exec(ge);
  if (!m) fail('孤鸾古歌不认');
  const WX_C = '[木火土金水]', QIN_C = '[鼠牛虎兔蛇马羊猴鸡狗猪]';
  const pairs = [];
  [...m[1]].reduce((acc, c) => {
    if (new RegExp(WX_C).test(c)) return acc + c;
    if (new RegExp(QIN_C).test(c)) { [...acc].forEach((w) => pairs.push([w, c])); return ''; }
    return acc;
  }, '');
  if (pairs.length !== 5) fail('孤鸾歌中所藏五行禽象之对取得 ' + pairs.length + ' 对，当为五');
  const song = pairs.map(([w, v]) => {
    const z = sqx(v, '孤鸾禽象');
    const gs = SGAN.filter((g) => SD_WX[g] === w && SD_YY[g] === SD_YY[z]);
    if (gs.length !== 1) fail('孤鸾歌 ' + w + v + ' 之干不唯一：' + gs.join(''));
    return sgv(gs[0], '孤鸾歌') + z;
  });
  const qian = runOf(s, '乃', 5, '孤鸾五日');
  const houM = new RegExp('又((?:' + JZ1_C + '){3})等日').exec(s);
  if (!houM) fail('孤鸾别出三日之文不认');
  const hou = jzRun(houM[1], '孤鸾别出', 3);
  const days = qian.concat(hou);
  if (!dset(song, qian)) fail('孤鸾歌中所藏与底本所列五日不合：' + dsort(song).join('') + '／' + dsort(qian).join(''));
  if (days.length !== 8 || new Set(days).size !== 8) fail('孤鸾不备八日：' + days.join(''));
  if (!dset(SHENSHA_TABLES.GU_LUAN, days)) fail('孤鸾与内核不合：' + dsort(SHENSHA_TABLES.GU_LUAN).join('') + '／' + days.join(''));
  return { days, song, bie: hou };
})();

/* 八格合于一盘：格之所值、一日两格之处、盘上无格之日。 */
const JZ_GE = {
  she: Object.values(D_SHE.xu),
  fei: Object.values(D_FEI.sanming).flat(),
  bai: D_BAI.days,
  cuo: D_CUO.days,
  gang: D_GANG.days,
  de: D_DE.days,
  gui: D_GUI.days,
  luan: D_LUAN.days,
};
const JZ_GE_SHU = { she: 4, fei: 8, bai: 10, cuo: 12, gang: 4, de: 5, gui: 4, luan: 8 };
Object.entries(JZ_GE).forEach(([k, v]) => {
  if (v.length !== JZ_GE_SHU[k]) fail(k + ' 取得 ' + v.length + ' 日，当为 ' + JZ_GE_SHU[k]);
  if (new Set(v).size !== v.length) fail(k + ' 之日有重出');
  v.forEach((x) => jzi(x, k));
});
const JZ_HE = JZ60
  .filter((x) => Object.values(JZ_GE).filter((v) => v.includes(x)).length > 1)
  .map((x) => ({ day: x, ge: Object.keys(JZ_GE).filter((k) => JZ_GE[k].includes(x)) }));
if (!JZ_HE.some((x) => x.day === '庚辰' && x.ge.includes('de') && x.ge.includes('gang'))) fail('庚辰兼日德魁罡，底本明言而今不备，须复核');
const JZ_you = JZ60.filter((x) => Object.values(JZ_GE).some((v) => v.includes(x)));
const JZ_wu = 60 - JZ_you.length;
console.log('第二十段 六十甲子格：盘上有格', JZ_you.length, '日，无格', JZ_wu, '日，一日两格', JZ_HE.length, '处');

/* ── 二一 奇门十干克应八十一格（《奇门宝鉴·混合百神》） ── */
/* 条式：六某加某；格名，断语……。今只取条首之名，名下一句断语一字不入抽取、不入引文。 */
const GY_QI = ['乙', '丙', '丁', '戊', '己', '庚', '辛', '壬', '癸'];
const GY_G8 = [1, 2, 3, 4, 6, 7, 8, 9];
const gyA = need('b08', '六甲加甲；青龙出地');
const gyZ = need('b08', '留甲十干寄戊同安');
if (gyZ <= gyA) fail('克应段起讫倒置');
const gyRaw = T.b08.slice(gyA, gyZ);
/* 底本讹字：辛作卒（其行在六辛加庚与六辛加壬之间，以位次定其当为辛）。 */
if (gyRaw.split('六辛加卒').length - 1 !== 1) fail('底本讹字「六辛加卒」不在一处，须复核');
const gySeg = gyRaw.split('六辛加卒').join('六辛加辛');
const GY_ROWS = [...gySeg.matchAll(/六([甲乙丙丁戊己庚辛壬癸])(加|交)([甲乙丙丁戊己庚辛壬癸])([；：])([^，；。：\s]{4})/g)]
  .map((m) => ({ a: m[1], sep: m[2], b: m[3], punct: m[4], n: m[5] }));
if (GY_ROWS.length !== 81) fail('克应只取到 ' + GY_ROWS.length + ' 条，当为八十一');
if (new Set(GY_ROWS.map((r) => r.a + r.b)).size !== 81) fail('克应条首有重出');
if (GY_ROWS.some((r) => r.n.length !== 4)) fail('克应之名不皆四字，抽取恐吞断语');
const GY_JIAO = GY_ROWS.filter((r) => r.sep === '交');
if (GY_JIAO.length !== 3) fail('底本「加作交」之条 ' + GY_JIAO.length + ' 条，与预期三条不合');
const GY_MAO = GY_ROWS.filter((r) => r.punct === '：');
if (GY_MAO.length !== 1 || GY_MAO[0].a + GY_MAO[0].b !== '癸癸') fail('底本以冒号发端之条不唯六癸加癸，须复核');
/* 路二之一：底本自注「留甲十干寄戊同安」，故甲之为盘干者皆归戊；归后恰成九奇仪之全表，一格不重不缺。 */
const gyJia = GY_ROWS.filter((r) => r.a === '甲' || r.b === '甲');
if (gyJia.length !== 17) fail('甲之所值 ' + gyJia.length + ' 条，当为十七条（九行加八列）');
if (GY_ROWS.some((r) => r.a === '戊' || r.b === '戊')) fail('底本克应另有戊条，寄戊之说须复核');
const GY = {};
GY_ROWS.forEach((r) => {
  const t = r.a === '甲' ? '戊' : r.a, d = r.b === '甲' ? '戊' : r.b;
  const k = t + d;
  if (GY[k]) fail('寄戊之后两格相犯 ' + k + '：「' + GY[k].n + '」与「' + r.n + '」');
  GY[k] = { n: r.n, jia: r.a === '甲' || r.b === '甲' };
});
const gyWu = GY_QI.map((d) => '戊' + d).concat(GY_QI.filter((t) => t !== '戊').map((t) => t + '戊')).sort();
if (gyJia.map((r) => (r.a === '甲' ? '戊' : r.a) + (r.b === '甲' ? '戊' : r.b)).sort().join('') !== gyWu.join('')) fail('甲条所填与戊之一十七格不合');
GY_QI.forEach((t) => GY_QI.forEach((d) => { if (!GY[t + d]) fail('八十一格缺 ' + t + d); }));
/* 路二之二：甲为青龙，故甲（寄戊）之所值九格皆冠青龙。 */
const GY_LONG = GY_QI.map((d) => GY['戊' + d].n);
if (!GY_LONG.every((n) => n.slice(0, 2) === '青龙')) fail('甲（戊）之九格不皆冠青龙：' + GY_LONG.join('、'));
/* 路二之三：三奇六仪之名与阳遁一局布宫之序，同书两处互校。 */
const gyYiA = need('b08', '甲子戊、甲戌己');
const YI6 = [...T.b08.slice(gyYiA, gyYiA + 40).matchAll(/甲([子戌申午辰寅])([戊己庚辛壬癸])/g)].map((m) => ({ z: m[1], g: m[2] }));
if (YI6.length !== 6) fail('六仪只取到 ' + YI6.length);
const gyBuA = need('b08', '一宫起甲子戊');
const BU9 = [...T.b08.slice(gyBuA, gyBuA + 90).matchAll(/([一二三四五六七八九])宫起(?:甲([子戌申午辰寅])([戊己庚辛壬癸])|([乙丙丁])奇)/g)]
  .map((m) => ({ g: CN[m[1]], gan: m[3] || m[4], jia: m[2] || '' }));
if (BU9.length !== 9) fail('阳遁一局布宫只取到 ' + BU9.length + ' 宫');
if (BU9.slice(0, 6).map((x) => x.jia + x.gan).join('') !== YI6.map((x) => x.z + x.g).join('')) fail('两处六仪之序不合');
if (BU9.slice(6).map((x) => x.gan).join('') !== '丁丙乙') fail('三奇布宫之序与预期不合，须复核');
if (BU9.some((x, i) => x.g !== i + 1)) fail('布宫之次不自一至九');
const GY_LABEL = { 乙: '日奇', 丙: '月奇', 丁: '星奇' };
YI6.forEach((x) => { GY_LABEL[x.g] = '甲' + x.z; });
if (GY_LABEL['戊'] !== '甲子') fail('甲子不遁戊，须复核');
/* 路三：与自研内核克应之表逐格相校。内核所出者只取其名与别名，吉凶与象意二字不去读。 */
const gyCells = [];
let gyI = 0;
GY_QI.forEach((t) => GY_QI.forEach((d) => { gyCells.push({ 宫: GY_G8[gyI % 8], 天盘干: t, 地盘干: d }); gyI += 1; }));
const GY_K = {};
keYingOf({ cells: gyCells }).forEach((r) => {
  if (r.patternName === '（未收录）') fail('内核于 ' + r.天盘干 + r.地盘干 + ' 未出格名');
  GY_K[r.天盘干 + r.地盘干] = { n: r.patternName, al: r.aliasName || '' };
});
if (Object.keys(GY_K).length !== 81) fail('内核克应只出 ' + Object.keys(GY_K).length + ' 格，与底本八十一不合');
const GY_REL = {};
Object.keys(GY).forEach((k) => { GY_REL[k] = GY_K[k].n === GY[k].n ? '同' : (GY_K[k].al === GY[k].n ? '名' : '异'); });
const GY_TONG = Object.keys(GY_REL).filter((k) => GY_REL[k] === '同');
const GY_MING = Object.keys(GY_REL).filter((k) => GY_REL[k] === '名');
const GY_DIFF = Object.keys(GY_REL).filter((k) => GY_REL[k] === '异');
if (GY_TONG.length + GY_MING.length + GY_DIFF.length !== 81) fail('两派名目之校数不周');
[['戊丙', '青龙返首'], ['丙戊', '飞鸟跌穴'], ['乙辛', '青龙逃走'], ['辛乙', '白虎猖狂'], ['癸丁', '螣蛇夭矫']].forEach(([k, n]) => {
  if (GY[k].n !== n || (GY_REL[k] !== '同' && GY_REL[k] !== '名')) fail('歌所举之格 ' + n + ' 两派不合，须复核');
});
if (GY['丁癸'].n !== '朱雀沉江' || GY_K['丁癸'].n !== '朱雀投江') fail('朱雀一格之异文与预期不合，须复核');
const GY81 = [];
GY_QI.forEach((t) => GY_QI.forEach((d) => GY81.push({ t, d, n: GY[t + d].n, jia: GY[t + d].jia, kn: GY_K[t + d].n, rel: GY_REL[t + d] })));
console.log('第二十一段 奇门克应：底本八十一格，甲寄戊所填', gyJia.length, '格；两派同名', GY_TONG.length,
  '合于别名', GY_MING.length, '异名', GY_DIFF.length, '；加作交', GY_JIAO.length, '条');

/* ── 二二 紫微十干四化与禄存三星（《紫微斗數全書》三卷本·安禄权科忌四星变化诀／安禄存星诀） ── */
/* 诀以单字约星名，廉贞、巨门、贪狼间有全写者；解得四星即止，所馀一字或二字为韵脚。 */
const SH_G = ['甲', '乙', '丙', '丁', '戊', '己', '庚', '辛', '壬', '癸'];
const SH_Z = ['子', '丑', '寅', '卯', '辰', '巳', '午', '未', '申', '酉', '戌', '亥'];
const Zre = SH_Z.join('|');
const SH_ONE = {
  廉: '廉贞', 破: '破军', 武: '武曲', 阳: '太阳', 日: '太阳', 机: '天机', 梁: '天梁', 紫: '紫微',
  月: '太阴', 阴: '太阴', 同: '天同', 昌: '文昌', 巨: '巨门', 贪: '贪狼', 弼: '右弼', 曲: '文曲', 府: '天府',
};
const SH_FULL = ['廉贞', '巨门', '贪狼'];
const SHI_S = need('b19', '甲廉破武阳为伴');
const SHI_E = need('b19', '癸破巨阴贪狼停');
if (SHI_E <= SHI_S) fail('四化诀起讫倒置');
const SHI_LINE = flat(T.b19.slice(SHI_S, SHI_E + 7)).split('，');
if (SHI_LINE.length !== 10 || SHI_LINE.some((s) => s.length !== 7)) fail('四化诀不是十句七言：' + SHI_LINE.join('|'));
function shDecode(clause) {
  const g = clause[0];
  let s = clause.slice(1);
  const stars = [], toks = [];
  while (stars.length < 4) {
    const two = s.slice(0, 2);
    if (SH_FULL.includes(two)) { stars.push(two); toks.push(two); s = s.slice(2); } else if (SH_ONE[s[0]]) { stars.push(SH_ONE[s[0]]); toks.push(s[0]); s = s.slice(1); } else fail('四化诀 ' + g + ' 之星名不能续解：' + s);
  }
  if (!s.length) fail('四化诀 ' + g + ' 无韵脚，解码须复核');
  if (/[廉破武阳日机梁紫月阴同昌巨贪弼曲府贞军门狼微]/.test(s)) fail('四化诀 ' + g + ' 韵脚含星名之字，解码须复核：' + s);
  return { g, stars, toks, tail: s };
}
const SHI = SHI_LINE.map(shDecode);
if (SHI.map((x) => x.g).join('') !== SH_G.join('')) fail('四化诀十句之干序不合');
SHI.forEach((x) => { if (new Set(x.stars).size !== 4) fail('四化诀 ' + x.g + ' 四星有重出'); });
/* 路二之一：本书自注举甲干一例，「如甲生人廉贞化禄、破军化权、武曲化科、太阳化忌是也」。 */
const shuaZhuS = need('b19', '如甲生人廉贞化禄');
const shuaZhuRaw = T.b19.slice(shuaZhuS, T.b19.indexOf('，余仿此。', shuaZhuS) + 5);
const SH_ZHU = flat(shuaZhuRaw).slice(flat(shuaZhuRaw).indexOf('如甲生人') + 4).split(/[、，。]/).filter(Boolean).slice(0, 4)
  .map((s) => { const m = s.match(/^(.+?)化([禄权科忌])/); if (!m) fail('自注之句不成星化之式：' + s); return { s: m[1], h: m[2] }; });
if (SH_ZHU.length !== 4 || SH_ZHU.map((x) => x.h).join('') !== '禄权科忌') fail('自注不备四化之序');
if (SH_ZHU.map((x) => x.s).join('') !== SHI[0].stars.join('')) fail('自注甲干四星与诀中所解不合');
/* 路二之二：安禄存星诀五句。一句而两干同所居者（丙戊、丁己），干多于支，即以末支共享。 */
const LU_S = need('b19', '甲生禄存在寅宫');
const LU_E = need('b19', '壬禄在亥癸禄子');
const LU_LINE = flat(T.b19.slice(LU_S, LU_E + 7)).split('，');
if (LU_LINE.length !== 5) fail('安禄存星诀不成五句：' + LU_LINE.join('|'));
const LU_CL = [];
const SH_LU = {};
LU_LINE.forEach((cl) => {
  const gan = [...cl].filter((c) => SH_G.includes(c));
  const zhi = [...cl].filter((c) => SH_Z.includes(c));
  if (!gan.length || !zhi.length) fail('安禄存星诀一句之中干支不备：' + cl);
  let zi = [];
  if (zhi.length === gan.length) zi = zhi;
  else if (zhi.length === gan.length - 1) zi = [zhi[0], ...Array(gan.length - 1).fill(zhi[zhi.length - 1])];
  else { fail('安禄存星诀之干支多寡不合：' + cl); return; }
  gan.forEach((g, i) => { if (SH_LU[g]) fail('禄存所居重出 ' + g); SH_LU[g] = { zhi: zi[i], cl: LU_CL.length }; });
  LU_CL.push({ txt: cl, gan, zhi });
});
if (Object.keys(SH_LU).length !== 10) fail('禄存所居只取到 ' + Object.keys(SH_LU).length + ' 干');
/* 路二之三：底本自注随禄安羊陀之例，其干支即此例之所验。 */
const ytS = need('b19', '此二星随禄存安之');
const ytRaw = flat(T.b19.slice(ytS, T.b19.indexOf('余仿此。', ytS) + 4));
if (!ytRaw.includes('前安擎羊') || !ytRaw.includes('禄后安陀罗')) fail('底本羊陀随禄之文不全');
const ytM = ytRaw.match(new RegExp('假如([' + SH_G.join('') + '])禄在(' + Zre + ')，(' + Zre + ')宫安擎羊，(' + Zre + ')宫安陀罗'));
if (!ytM) fail('底本自注之例不可解：' + ytRaw);
const SH_EX = { gan: ytM[1], lu: ytM[2], yang: ytM[3], tuo: ytM[4] };
if (SH_LU[SH_EX.gan].zhi !== SH_EX.lu) fail('自注之例与诀中所取禄存不合');
if ((SH_Z.indexOf(SH_EX.lu) + 1) % 12 !== SH_Z.indexOf(SH_EX.yang)) fail('自注之例不合禄前一位擎羊');
if ((SH_Z.indexOf(SH_EX.lu) + 11) % 12 !== SH_Z.indexOf(SH_EX.tuo)) fail('自注之例不合禄后一位陀罗');
const YANG = {}, TUO = {};
SH_G.forEach((g) => { const i = SH_Z.indexOf(SH_LU[g].zhi); YANG[g] = SH_Z[(i + 1) % 12]; TUO[g] = SH_Z[(i + 11) % 12]; });
/* 路三：与自研内核安星当场之所出逐干相校。只取四化之名目与禄存羊陀所居之支，四化断语、大限流年诸论不去读。 */
const SH_KN = [];
SH_G.forEach((g, i) => {
  const y = 1904 + i;
  const c = purpleStarChart({ y, m: 3, d: 15, h: 14 });
  const hua = c['四化'] || {};
  if (!(String(hua['依据']) || '').includes('年干' + g)) fail(y + ' 之内核年干非 ' + g + '：' + hua['依据']);
  ['禄', '权', '科', '忌'].forEach((k, j) => {
    if (hua[k] !== SHI[i].stars[j]) fail('内核 ' + g + ' 化' + k + ' 作「' + hua[k] + '」，诀中所解作「' + SHI[i].stars[j] + '」');
  });
  const at = (s) => { const cell = (c.cells || []).find((x) => (x['主星'] || []).includes(s) || (x['辅星'] || []).includes(s)); return cell ? cell['支'] : ''; };
  if (at('禄存') !== SH_LU[g].zhi) fail('内核 ' + g + ' 禄存居' + at('禄存') + '，诀中所取居' + SH_LU[g].zhi);
  if (at('擎羊') !== YANG[g]) fail('内核 ' + g + ' 擎羊居' + at('擎羊') + '，禄前一位之推居' + YANG[g]);
  if (at('陀罗') !== TUO[g]) fail('内核 ' + g + ' 陀罗居' + at('陀罗') + '，禄后一位之推居' + TUO[g]);
  SH_KN.push({ g, y, stars: ['禄', '权', '科', '忌'].map((k) => hua[k]), lu: at('禄存') });
});
const SH10 = SH_G.map((g, i) => ({
  gan: g, verse: SHI_LINE[i], tail: SHI[i].tail, stars: SHI[i].stars, toks: SHI[i].toks,
  lu: SH_LU[g].zhi, cl: SH_LU[g].cl, yang: YANG[g], tuo: TUO[g],
}));
console.log('第二十二段 紫微四化与禄存：底本十句七言，两干同句二处（丙戊巳、丁己午）；自注合于甲干；内核十干四化四十星、禄存羊陀三十支逐格相校而合');

/* ── 二三 月令十二支配日干十干之取格（《三命通会·论人元司事》《子平真诠·用神》诸章） ── */
/* 只取三事：所取之干、格之名目、禄刃所临之位。底本与内核的成败、旺衰、喜忌、用神诸断，
 * 在生成本段的代码里既不解包也不落地；引文同样只取则与名目之句，遇断语即止。 */
const GE_MON = ['正', '二', '三', '四', '五', '六', '七', '八', '九', '十', '十一', '十二'];
const GE_ORD = ['寅', '卯', '辰', '巳', '午', '未', '申', '酉', '戌', '亥', '子', '丑'];
const numG = (s) => {
  const U = { 十: 10, 百: 100, 千: 1000 };
  let v = 0, cur = 0;
  for (const ch of s) {
    if (CN[ch] !== undefined) cur = CN[ch];
    else if (U[ch]) { v += (cur || 1) * U[ch]; cur = 0; } else return NaN;
  }
  return v + cur;
};
const geGan = (c) => (c === '已' ? '己' : c);
const geReMon = /((?:正|[一二三四五六七八九十]+))月([子丑寅卯辰巳午未申酉戌亥已])【([^】]*)】((?:[甲乙丙丁戊己庚辛壬癸已][木火土金水]?[一二三四五六七八九十]+日){2,4})/g;

/* 路一 列谱：底本篇中所列十二行，即内核人元司事表之所照录。底本以「已」代「己」，
 * 「四月已」又係「四月巳」之讹，逐字照录而行文归一，两处异形皆记于盘。 */
const geTabS = need('b01', '正月寅【立春雨水】');
const GE_TAB_TXT = flat(T.b01.slice(geTabS, T.b01.indexOf('醉醒子曰', need('b01', '十二月丑【小寒大寒】'))));
const GE_TAB = [];
let geM;
while ((geM = geReMon.exec(GE_TAB_TXT))) {
  if (geM[1] !== GE_MON[GE_TAB.length]) fail('列谱月名之序不合：' + geM[1]);
  const rows = [...geM[4].matchAll(/([甲乙丙丁戊己庚辛壬癸已])([木火土金水]?)([一二三四五六七八九十]+)日/g)]
    .map((x) => ({ gan: geGan(x[1]), zi: x[1], wx: x[2], n: numG(x[3]) }));
  GE_TAB.push({ mon: geM[1], zhi: geM[2] === '已' ? '巳' : geM[2], zi: geM[2], jie: geM[3], rows });
}
if (GE_TAB.length !== 12) fail('列谱只取到 ' + GE_TAB.length + ' 段');
if (GE_TAB.find((c) => c.mon === '四').zi !== '已') fail('列谱「四月已」之字形不可解');
GE_TAB.forEach((c) => {
  const kn = COMMAND_TABLE[c.zhi] || [];
  if (JSON.stringify(kn) !== JSON.stringify(c.rows.map((r) => [r.gan, r.n]))) fail('列谱与内核人元司事表不合 ' + c.zhi);
  if (c.rows.slice().sort((a, b) => b.n - a.n)[0].gan !== CANGGAN[c.zhi][0]) fail('列谱日数最多之干非内核本气 ' + c.zhi);
});
const GE_SUM = GE_TAB.map((c) => ({ zhi: c.zhi, n: c.rows.reduce((a, r) => a + r.n, 0) }));
const GE_BAD = GE_SUM.filter((x) => x.n !== 30);
if (GE_BAD.map((x) => x.zhi + x.n).join(' ') !== '酉32 子26') fail('列谱不合三十之处与预期不同，须复核');
if (!COMMAND_NOTES.酉 || !COMMAND_NOTES.子 || !COMMAND_NOTES.寅) fail('内核未声明列谱三处之异，声明与抽取须同');
const GE_MID = GE_TAB.map((c) => ({
  zhi: c.zhi, tab: c.rows.slice().sort((a, b) => b.n - a.n)[1].gan, kn: CANGGAN[c.zhi][1] || '阙',
})).filter((x) => x.tab !== x.kn);
['辰', '未', '戌', '丑'].forEach((z) => {
  const c = GE_TAB.find((x) => x.zhi === z);
  const ord = c.rows.slice().sort((a, b) => b.n - a.n).map((r) => r.gan).join('');
  if (ord !== CANGGAN[z].join('')) fail('改取四支之日数降序不合内核藏干次第 ' + z);
});

/* 路二 散行：同篇前列散行，后序列谱，底本自出两式。 */
const GE_PRO_TXT = flat(T.b01.slice(need('b01', '如正月建寅'), need('b01', '此十二支按十二月')));
const geRePro = /((?:正|[一二三四五六七八九十]+))月建([子丑寅卯辰巳午未申酉戌亥])(.*?)(?=(?:正|[一二三四五六七八九十]+)月建|$)/g;
const GE_PRO = [];
let geP;
while ((geP = geRePro.exec(GE_PRO_TXT))) {
  const seg = geP[3].replace(new RegExp('^' + geP[2] + '?(?:中)?(?:有)?'), '');
  const rows = [...seg.matchAll(/(艮土|坤土|巳土|[甲乙丙丁戊己庚辛壬癸])([木火土金水]?)(?:用事|长生|墓库|寄生|分野)?([一二三四五六七八九十]+)日/g)]
    .map((x) => ({
      zi: x[1] + (x[2] || ''),
      gan: x[1] === '艮土' ? '艮' : x[1] === '坤土' ? '坤' : x[1] === '巳土' ? '己' : x[1],
      n: numG(x[3]),
    }));
  if (geP[1] !== GE_MON[GE_PRO.length]) fail('散行月名之序不合：' + geP[1]);
  if (!rows.length || rows.some((r) => !Number.isFinite(r.n))) fail('散行一段之中日数不可解：' + geP[2]);
  GE_PRO.push({ mon: geP[1], zhi: geP[2], rows, sum: rows.reduce((a, r) => a + r.n, 0) });
}
if (GE_PRO.length !== 12) fail('散行只取到 ' + GE_PRO.length + ' 支');
if (GE_PRO.some((c) => c.sum !== 30)) fail('散行有支不合三十：' + JSON.stringify(GE_PRO.filter((c) => c.sum !== 30)));
GE_PRO.forEach((c) => {
  if (c.rows.slice().sort((a, b) => b.n - a.n)[0].gan !== CANGGAN[c.zhi][0]) fail('散行日数最多之干非内核本气 ' + c.zhi);
});
const GE_TU = GE_PRO.flatMap((c) => c.rows.filter((r) => r.gan === '艮' || r.gan === '坤').map((r) => c.zhi + r.zi + r.n + '日'));
const GE_PRO_EQ = GE_PRO.filter((c) => {
  const t = GE_TAB.find((x) => x.zhi === c.zhi);
  return c.rows.map((r) => r.gan + r.n).join('') === t.rows.map((r) => r.gan + r.n).join('');
}).length;

/* 路三 篇末两说：玉井之总计、醉醒子之四时分布，底本并载而不相校。 */
const GE_YJ_TXT = flat(T.b01.slice(need('b01', '再考玉井'), geTabS));
const GE_YJ = [...GE_YJ_TXT.matchAll(/(甲丙庚壬|乙丁辛癸|戊己)各([一二三四五六七八九十]+)日/g)]
  .map((m) => ({ gan: m[1], n: numG(m[2]) }));
if (GE_YJ.length !== 3) fail('玉井三组之干不可得');
const GE_YJ_SUM = GE_YJ.reduce((a, x) => a + x.n * x.gan.length, 0);
const GE_YJ_SAY = numG(/共计([一二三四五六七八九十百千]+)日/.exec(GE_YJ_TXT)[1]);
const geZxS = need('b01', '故以金木水火分旺四时');
const GE_ZX_TXT = flat(T.b01.slice(geZxS, T.b01.indexOf('乃成嵗焉', geZxS) + 4));
const GE_ZX = {
  wx: numG(/各得([一二三四五六七八九十]+)日/.exec(GE_ZX_TXT)[1]),
  tu: numG(/各有([一二三四五六七八九十]+)日/.exec(GE_ZX_TXT)[1]),
  say: numG(/共([一二三四五六七八九十百千]+)日/.exec(GE_ZX_TXT)[1]),
};
if (GE_ZX.wx * 4 + GE_ZX.tu * 4 !== GE_ZX.say || GE_ZX.say !== 360) fail('醉醒子之说相加与自计不合，须复核');

/* 路四 十神之名：依底本「水同生木而印有偏正，金同克木而局有官煞」之定义自立一算，
 * 不假内核函数；先与内核 shiShen 百组相校，合而后用以定格名。 */
const GE_SHENG = { 木: '火', 火: '土', 土: '金', 金: '水', 水: '木' };
const GE_KE = { 木: '土', 土: '水', 水: '火', 火: '金', 金: '木' };
const geSs = (a, b) => {
  const x = SGAN_WX[a], y = SGAN_WX[b];
  const same = (SGAN.indexOf(a) % 2 === 0) === (SGAN.indexOf(b) % 2 === 0);   /* 甲丙戊庚壬为阳，乙丁己辛癸为阴 */
  if (x === y) return same ? '比肩' : '劫财';
  if (GE_SHENG[x] === y) return same ? '食神' : '伤官';
  if (GE_SHENG[y] === x) return same ? '偏印' : '正印';
  if (GE_KE[y] === x) return same ? '七煞' : '正官';
  if (GE_KE[x] === y) return same ? '偏财' : '正财';
  return null;
};
let geSsBad = 0;
SGAN.forEach((a) => SGAN.forEach((b) => {
  if (shiShen(a, b) !== geSs(a, b).replace('煞', '杀')) geSsBad += 1;
}));
if (geSsBad) fail('十神名目自立之推与内核不合 ' + geSsBad + ' 处');

/* 路五 底本自举之例：凡底本自举一句而言某干某月为某名者，皆以路四之推覆验一遍。 */
const gePos = (mz, g) => { const i = CANGGAN[mz].indexOf(g); return i < 0 ? '会局' : ['本气', '中气', '余气'][i]; };
const GE_CASES = [
  { src: 'geTou', txt: '甲生辰月，透戊则用偏财', dm: '甲', mz: '辰', g: '戊', name: '偏财' },
  { src: 'geTou', txt: '透癸则用正印', dm: '甲', mz: '辰', g: '癸', name: '正印' },
  { src: 'geTou', txt: '透乙则用月劫', dm: '甲', mz: '辰', g: '乙', name: '月劫' },
  { src: 'geTou', txt: '逢申与子会局，则用水印', dm: '甲', mz: '辰', g: '壬', name: '水印', hui: '申子辰' },
  { src: 'geTouQing', txt: '甲用酉官', dm: '甲', mz: '酉', g: '辛', name: '正官' },
  { src: 'geTouQing', txt: '逢辰未即为财，而运透戊', dm: '甲', mz: '辰', g: '戊', name: '财' },
  { src: 'geTouQing', txt: '逢午未即为伤，而运透丁', dm: '甲', mz: '午', g: '丁', name: '伤' },
];
const GE_NAME_MAP = { 财: '偏财', 伤: '伤官', 官: '正官', 月劫: '劫财', 水印: '偏印' };
GE_CASES.forEach((x) => {
  const want = GE_NAME_MAP[x.name] || x.name;
  x.ss = geSs(x.dm, x.g);
  if (want !== x.ss) fail('底本例句「' + x.txt + '」之推不合：' + x.dm + ' 见 ' + x.g + ' 作 ' + x.ss + '，底本名作 ' + x.name);
  x.pos = x.hui ? '会局' : gePos(x.mz, x.g);
  x.rel = x.name === x.ss ? '合' : '名异';
  if (x.hui && SAN_HE_GE.水.join('') !== x.hui) fail('会局之三支不合三合水局');
});

/* 路六 底本则之取格（A 路）：本气为主，比劫则归禄刃，禄刃无可名者改取次气。 */
const geLu = S_LU;                                                 /* 底本十干禄（第十九盘所抽取者） */
const geRen = {};                                                  /* 禄前一位，惟五阳有之 */
['甲', '丙', '戊', '庚', '壬'].forEach((g) => { geRen[g] = snn(geLu[g], 1); });
const geDw = {};                                                   /* 阴干之位，即其同五行阳干之禄（底本「禄即是劫」之路） */
['乙', '丁', '己', '辛', '癸'].forEach((g) => { geDw[g] = geLu[SGAN[SGAN.indexOf(g) - 1]]; });
SGAN.forEach((g) => {
  if (geRen[g] && SHENSHA_TABLES.YANGREN[g] !== geRen[g]) fail('五阳之刃与内核神煞之刃不合 ' + g);
});
const GE_SORT = {};
GE_TAB.forEach((c) => { GE_SORT[c.zhi] = c.rows.slice().sort((a, b) => b.n - a.n); });
function geRule(g, mz) {
  const rows = GE_SORT[mz], bq = rows[0], ss = geSs(g, bq.gan);
  if (ss !== '比肩' && ss !== '劫财') {
    return { n: ss, k: '本', v: bq.gan, lu: geLu[g] === mz ? '建禄' : geRen[g] === mz ? '阳刃' : geDw[g] === mz ? '月劫' : '' };
  }
  if (geLu[g] === mz) return { n: '建禄', k: '禄', v: mz, lu: '建禄' };
  if (geRen[g] === mz) return { n: '阳刃', k: '刃', v: mz, lu: '阳刃' };
  if (geDw[g] === mz) return { n: '月劫', k: '劫', v: mz, lu: '月劫' };
  const ci = rows[1], ss2 = geSs(g, ci.gan);
  if (ss2 === '比肩' || ss2 === '劫财') fail('改取次气仍逢比劫 ' + g + mz);
  return { n: ss2, k: '次', v: ci.gan, lu: '' };
}

/* 路七 内核当场之取格（B 路）：合成三干皆不透之局，只读名、类别、禄刃三事。 */
function geKn(g, mz) {
  const avoid = new Set(GE_TAB.find((c) => c.zhi === mz).rows.map((r) => r.gan).concat(CANGGAN[mz]));
  const x = SGAN.find((s) => !avoid.has(s)) || '甲';
  const r = quge({ 年: { 干: x }, 月: { 干: x, 支: mz }, 日: { 干: g }, 时: { 干: x } }, g, null);
  if (r.透干) fail('合成之局「' + x + '」透出月令，基线不纯 ' + g + mz);
  return { n: String(r.name).replace(/格$/, ''), 类别: r.类别, lu: r.禄刃 };
}
const GE120 = [];
GE_ORD.forEach((mz) => SGAN.forEach((g) => {
  const a = geRule(g, mz), b = geKn(g, mz);
  const an = a.n.replace('煞', '杀');                          /* 底本作「七煞」，界面从通行作「七杀」，异文记于此 */
  if (an !== b.n) fail('底本则与内核取格不合 ' + mz + '月 ' + g + '日：' + a.n + '／' + b.n);
  if ((a.lu || '') !== (b.lu || '')) fail('禄刃之位不合 ' + mz + '月 ' + g + '日：' + a.lu + '／' + b.lu);
  if (b.类别 !== (a.k === '本' || a.k === '次' ? '八格' : '外格')) fail('格之类别不合 ' + mz + '月 ' + g + '日');
  GE120.push({ m: mz, g, n: an, k: a.k, v: a.v, lu: a.lu || '' });
}));
if (GE120.length !== 120) fail('取格之表不周：' + GE120.length + ' 格');
const GE_COUNT = {};
GE120.forEach((x) => { GE_COUNT[x.n] = (GE_COUNT[x.n] || 0) + 1; });
const GE_WAI = ['建禄', '阳刃', '月劫'].map((n) => ({ n, c: GE_COUNT[n] || 0 }));
if (GE_WAI.map((x) => x.c).join(' ') !== '8 4 4') fail('外格三格之数与预期不合：' + GE_WAI.map((x) => x.n + x.c).join(' '));
const GE_BA = Object.keys(GE_COUNT).filter((n) => !['建禄', '阳刃', '月劫'].includes(n));
if (GE_BA.length !== 8 || GE_BA.some((n) => GE_COUNT[n] !== 13)) fail('八格之名目不八或每格不十三：' + JSON.stringify(GE_COUNT));
if (['七杀', '正官', '偏印', '正印', '食神', '伤官', '偏财', '正财'].some((n) => !GE_BA.includes(n))) fail('八格之名不出于官煞印食财伤之内');
const GE_CAI = GE120.filter((x) => x.k === '次').map((x) => ({ m: x.m, g: x.g, n: x.n, v: x.v }));
if (GE_CAI.length !== 8 || GE_CAI.some((x) => !['辰', '未', '戌', '丑'].includes(x.m) || !['戊', '己'].includes(x.g))) fail('改取之处非八：' + JSON.stringify(GE_CAI));
const GE_BING = GE120.filter((x) => x.lu && x.k === '本').map((x) => ({ m: x.m, g: x.g, n: x.n, lu: x.lu }));
if (GE_BING.length !== 4) fail('禄刃并列于八格之处非四：' + JSON.stringify(GE_BING));
console.log('第二十三段 月令取格：列谱十二段合于内核，散行十二支各合三十；底本例句 ' + GE_CASES.length + ' 条覆验而合；矩阵百二十格两路全合，外格 '
  + GE_WAI.map((x) => x.n + x.c).join(' ') + '，改取 ' + GE_CAI.length + ' 处，禄刃并列 ' + GE_BING.length
  + ' 处（刃位五而格名刃者四）；次气之异 ' + GE_MID.length + ' 支，列谱不合三十 '
  + GE_BAD.map((x) => x.zhi + x.n).join(' ') + '，玉井相加 ' + GE_YJ_SUM + ' 而自计 ' + GE_YJ_SAY);

/* ── 二十四 定朔定气历日（《御定星历考原·闰月》引蔡氏书传与汉志，实测另取内核逐年排月） ── */
const LL_TXT = flat(T.b11.slice(need('b11', '蔡氏书传曰嵗有十二月'), need('b11', '三纪为一元') + 5));
const LL_U = { 千: 1000, 百: 100, 十: 10 };
const LL_ONE = { 零: 0, 一: 1, 单: 1, 二: 2, 三: 3, 四: 4, 五: 5, 六: 6, 七: 7, 八: 8, 九: 9 };
const cnn = (s) => {
  let n = 0, cur = 0;
  for (const ch of s) {
    if (LL_U[ch]) { n += (cur || 1) * LL_U[ch]; cur = 0; } else if (LL_ONE[ch] != null) cur = LL_ONE[ch]; else fail('汉字数字不认 ' + ch);
  }
  return n + cur;
};
if (cnn('三百七十五') !== 375 || cnn('六百单') !== 601 || cnn('十') !== 10 || cnn('五十四') !== 54 || cnn('四千五百六十') !== 4560) fail('汉字数字之解未备');
if (!/嵗有十二月月有三十日三百六十者一嵗之常数/.test(LL_TXT)) fail('一嵗之常数之文不备');
const LL_D = 940;
const LL_ROWS = [
  ['气盈', '日与天会而多', '为气盈'],
  ['朔虚', '月与日会而少', '为朔虚'],
  ['岁闰', '一嵗闰率则', '三嵗一闰'],
  ['三闰', '三嵗一闰则', '五嵗再闰'],
  ['五闰', '五嵗再闰则', '十有九嵗七闰'],
];
const LL_BEN = { 分母: LL_D, 常数: { 月: 12, 日: 30 } };
for (const [k, head, tail] of LL_ROWS) {
  const re = new RegExp(head + '([零一二三四五六七八九十百千]{1,6})日九百四十分日之([零一二三四五六七八九十百千单]{1,6})' + tail);
  const m = LL_TXT.match(re);
  if (!m) fail('闰余之数取不到' + k);
  const ii = cnn(m[1]), ff = cnn(m[2]);
  LL_BEN[k] = { raw: m[0], g: ii, s: ff, F: ii * LL_D + ff };
}
if (Object.keys(LL_BEN).length !== 7) fail('闰余之数不备');
/* 岁实＝常数加气盈，朔实＝常数减朔虚之十二分一：皆底本自设之算，此处但依其文推算并验其相通。 */
if (LL_BEN.气盈.F + LL_BEN.朔虚.F !== LL_BEN.岁闰.F) fail('合气盈朔虚而不等于岁闰');
if (3 * LL_BEN.岁闰.F !== LL_BEN.三闰.F) fail('三岁之闰余与底本不合');
if (5 * LL_BEN.岁闰.F !== LL_BEN.五闰.F) fail('五岁之闰余与底本不合');
if (LL_BEN.朔虚.F % 12) fail('朔虚不可十二分');
const LL_SUISHI = 360 * LL_D + LL_BEN.气盈.F;
const LL_SHUOSHI = 30 * LL_D - LL_BEN.朔虚.F / 12;
if (19 * LL_SUISHI !== 235 * LL_SHUOSHI) fail('十九岁七闰而气朔不分齐');
if (235 !== 12 * 19 + 7) fail('章月之推不合');
if (!/十有九嵗七闰则气朔分齐/.test(LL_TXT)) fail('章分之文不备');
const LL_FA = {};
for (const k of ['元', '纪', '蔀', '章']) {
  const m = LL_TXT.match(new RegExp(k + '法([零一二三四五六七八九十百千]{1,8})'));
  if (!m) fail('汉志无' + k + '法');
  LL_FA[k] = cnn(m[1]);
}
if (LL_FA.章 * 4 !== LL_FA.蔀 || LL_FA.蔀 * 20 !== LL_FA.纪 || LL_FA.纪 * 3 !== LL_FA.元) fail('章蔀纪元之乘与法数不合');
if (LL_FA.章 !== 19) fail('章法与蔡氏十九章不合');

/* 内核逐年排月之实测：朔望月、岁实、岁闰率与置闰诸验，皆当场算成，不合即不出文件。 */
const LL_Y0 = 1902, LL_Y1 = 2098;
const LL_ST = new Map();
const LL_S = (y) => { if (!LL_ST.has(y)) LL_ST.set(y, lunarYearStructure(y)); return LL_ST.get(y); };
const LL_SEG = [];
for (let y = LL_Y0; y <= LL_Y1; y++) {
  const s = LL_S(y);
  let cur = s.firstDayNo;
  for (const mo of s.months) {
    if (mo.startDayNo !== cur) fail('农历' + y + '年月段不接');
    LL_SEG.push({ yy: y, m: mo.m, isLeap: mo.isLeap, start: cur, end: cur + mo.days, days: mo.days });
    cur += mo.days;
  }
}
const LL_QIS = [];
for (let y = LL_Y0 - 1; y <= LL_Y1 + 1; y++) {
  const t = solarTermsTable(y);
  for (const n of QI_ONLY) LL_QIS.push({ n, dn: dayNo(t[n].y, t[n].m, t[n].d) });
}
LL_QIS.sort((a, b) => a.dn - b.dn);
const LL_inQI = (a, b) => LL_QIS.filter((x) => x.dn >= a && x.dn < b);
const LL_YI = [];
let LL_yn = 0, LL_bad = 0, LL_huiOk = 0, LL_shuoOk = 0;
LL_SEG.forEach((g, i) => {
  const q = LL_inQI(g.start, g.end);
  if (g.isLeap) {
    LL_yn++;
    if (q.length) LL_bad++;
    const prev = LL_SEG[i - 1], nxt = LL_SEG[i + 1];
    const pm = prev ? LL_inQI(prev.start, prev.end) : [], nm = nxt ? LL_inQI(nxt.start, nxt.end) : [];
    if (pm.length && pm[pm.length - 1].dn === prev.end - 1) LL_huiOk++;
    if (nm.length && nm[0].dn === nxt.start) LL_shuoOk++;
  } else if (!q.length || q.length > 1) {
    const sd = fromDayNo(g.start);
    LL_YI.push({ y: g.yy, m: g.m, 起: sd.y + '-' + sd.m + '-' + sd.d, why: q.length ? '两中气' : '无中气', qi: q.map((x) => x.n).join('') });
  }
});
if (LL_bad) fail('内核有闰月含中气 ' + LL_bad + ' 处');
const LL_s0 = LL_SEG[0].start, LL_s1 = LL_SEG[LL_SEG.length - 1].start, LL_t1 = LL_SEG[LL_SEG.length - 1].end;
const LL_dzAll = [];
/* 岁实取冬至交节之刻（内核节气表到分钟），朔望月取排月之整日：历书之月本无半日，岁实则有。 */
for (let y = LL_Y0 - 1; y <= LL_Y1 + 1; y++) { const t = solarTermsTable(y).冬至; LL_dzAll.push(dayNo(t.y, t.m, t.d) + (t.hh * 60 + t.mm) / 1440); }
/* 岁实与朔望月同取自这段历日：朔首至朔尾均以内核之朔为端，冬至只取落在其间的。 */
const LL_dz = LL_dzAll.filter((d) => d >= LL_s0 && d < LL_t1);
if (LL_dz.length < 190) fail('冬至取数不备，只得 ' + LL_dz.length + ' 气');
const LL_mShuo = (LL_s1 - LL_s0) / (LL_SEG.length - 1);
const LL_mYear = (LL_dz[LL_dz.length - 1] - LL_dz[0]) / (LL_dz.length - 1);
const LL_ZHANG = [];
for (let a = LL_Y0; a + 19 <= LL_Y1; a += 19) {
  const s0 = LL_S(a), s1 = LL_S(a + 19);
  const seg = LL_SEG.filter((g) => g.start >= s0.firstDayNo && g.start < s1.firstDayNo);
  const leaps = seg.filter((g) => g.isLeap).length;
  if (seg.length !== 235 || leaps !== 7) fail('章法不合：' + a + ' 年之章内 ' + seg.length + ' 月 ' + leaps + ' 闰');
  LL_ZHANG.push({ 起: a, 尽: a + 18, 日数: s1.firstDayNo - s0.firstDayNo, 月: seg.length, 闰: leaps });
}
if (LL_ZHANG.length !== 10) fail('章法只验得 ' + LL_ZHANG.length + ' 章');
const LL_MEAS = {
  起: LL_Y0, 尽: LL_Y1, 年: LL_Y1 - LL_Y0 + 1, 月段: LL_SEG.length,
  朔首: LL_s0, 朔尾: LL_s1, 朔距: LL_s1 - LL_s0, 朔段: LL_SEG.length - 1,
  至首: LL_dz[0], 至尾: LL_dz[LL_dz.length - 1], 至距: LL_dz[LL_dz.length - 1] - LL_dz[0], 至段: LL_dz.length - 1,
  闰年: LL_yn, 闰前在晦: LL_huiOk, 闰后在朔: LL_shuoOk, 闰前不合: LL_yn - LL_huiOk, 闰后不合: LL_yn - LL_shuoOk,
  朔实: Number(LL_mShuo.toFixed(6)), 岁实: Number(LL_mYear.toFixed(6)), 岁闰: Number((LL_mYear - 12 * LL_mShuo).toFixed(6)),
};
if (Math.abs(LL_MEAS.朔实 * LL_MEAS.朔段 - LL_MEAS.朔距) > 0.5) fail('朔实之乘与朔距不合');
if (Math.abs(LL_MEAS.岁实 * LL_MEAS.至段 - LL_MEAS.至距) > 0.5) fail('岁实之乘与至距不合');

console.log('第二十四段 定朔定气：底本闰余五组通分为', LL_BEN.气盈.F, LL_BEN.朔虚.F, LL_BEN.岁闰.F, LL_BEN.三闰.F, LL_BEN.五闰.F,
  '，章蔀纪元', LL_FA.章, LL_FA.蔀, LL_FA.纪, LL_FA.元, '；内核', LL_MEAS.年, '年', LL_MEAS.月段, '月段实得朔望月', LL_MEAS.朔实,
  '岁实', LL_MEAS.岁实, '岁闰', LL_MEAS.岁闰, '；十章皆二百三十五月七闰；闰月含中气', LL_bad, '处，闰前中气在晦', LL_huiOk,
  '闰后中气在朔', LL_shuoOk, '，例外', LL_YI.length, '段');

/* ── 二十五 《毕法赋》一百法：正文编号、注文编号、两通条名与内核目录 ── */
/* 正文与注文各有一套编号：正文缺一、注文缺一字之式，两通条名又有异文。
 * 此处只抽编号与条名（条名七言，句下注文一字不取），四事皆当场校，不合即不出文件。 */
const bnum = (s) => {
  if (s === '一百') return 100;
  const i = s.indexOf('十');
  /* 注文以「二一」「九五」记廿一、九十五，正文则作「二十一」「九十五」，两式各自成理。 */
  if (i >= 0) return (i === 0 ? 1 : CN[s[0]]) * 10 + (i === s.length - 1 ? 0 : CN[s[s.length - 1]]);
  return s.length > 1 ? CN[s[0]] * 10 + CN[s[1]] : CN[s];
};
const bfAt = (s) => { const i = T.b02.indexOf(s); if (i < 0) fail('b02 找不到 ' + s); return i; };
const BF_POS = bfAt('第一法：前后引从升迁吉');
const BF_END = bfAt('《毕法》正文终');
const BF_ZHU0 = bfAt('前后引从升迁吉第一');
const BF_V11 = bfAt('六壬大全卷十一终');
const BF_V12 = bfAt('六壬大全巻十二 《毕法赋》下');
if (!(BF_POS < BF_END && BF_END < BF_ZHU0 && BF_ZHU0 < BF_V11 && BF_V11 < BF_V12)) fail('毕法赋诸段首尾失序');
const bfM = [...flat(T.b02.slice(BF_POS, BF_END)).matchAll(/第([〇零一二三四五六七八九十百]+)法：([^\s，。：；]{7})/g)];
if (bfM.length !== 100) fail('正文条头 ' + bfM.length + ' 条');
const BF_ZHENG = bfM.map((m, i) => ({ no: i + 1, name: m[2], bian: bnum(m[1]) }));
if (new Set(BF_ZHENG.map((x) => x.name)).size !== 100) fail('正文条名有重出');
if (BF_ZHENG.some((x) => typeof x.bian !== 'number' || Number.isNaN(x.bian))) fail('正文编号有不可解者');
const bfMiss = Array.from({ length: 100 }, (_, i) => i + 1).filter((n) => !BF_ZHENG.some((x) => x.bian === n));
const bfDup = [...new Set(BF_ZHENG.map((x) => x.bian).filter((n, i, a) => a.indexOf(n) !== i))];
if (bfMiss.join() !== '52' || bfDup.join() !== '53') fail('正文编号之缺重在预期之外：缺 ' + bfMiss.join() + ' 重 ' + bfDup.join());
const bfOther = BF_ZHENG.filter((x) => x.bian !== x.no).map((x) => x.no);
if (bfOther.join() !== '52') fail('正文编号错位不止一位：' + bfOther.join());
/* 注文：条头各行独立成行，「条名+第+数字」，末条之头无「第」字。 */
const BFb = T.b02.slice(BF_ZHU0).split('\n').map((L) => /^([^\s，。：；]{7})第?([〇零一二三四五六七八九十百]{1,3})(?=[\s　]|$)/.exec(L))
  .filter(Boolean).map((m) => ({ name: m[1], bian: bnum(m[2]), di: m[0].includes('第') }));
if (BFb.length !== 100) fail('注文条头 ' + BFb.length + ' 条');
if (BFb.some((x, i) => x.bian !== i + 1)) fail('注文编号不连续：' + BFb.map((x, i) => (x.bian === i + 1 ? '' : (i + 1) + '作' + x.bian)).filter(Boolean).join(' '));
const bfNoDi = BFb.filter((x) => !x.di).map((x) => x.bian);
if (bfNoDi.join() !== '100') fail('注文无「第」字之头不唯一：' + bfNoDi.join());
const BF_YW = BFb.filter((z) => z.name !== BF_ZHENG[z.bian - 1].name).map((z) => ({ no: z.bian, z: BF_ZHENG[z.bian - 1].name, n: z.name }));
if (BF_YW.length !== 5) fail('两通条名之异文 ' + BF_YW.length + ' 处');
const BF_KN = BIFA.map((x, i) => ({ no: i + 1, z: BF_ZHENG[i].name, k: x[1] })).filter((x) => x.z !== x.k);
if (BF_KN.length !== 4) fail('内核目录与底本之异 ' + BF_KN.length + ' 处');
if (BIFA.length !== 100 || BIFA.some((x, i) => x[0] !== i + 1)) fail('内核目录之序不周');
if (BIFA.filter((x) => x[2] === '上').length !== 50 || BIFA.findIndex((x) => x[2] === '下') !== 50) fail('内核目录卷次不分上下');
if (JUDGED.some((n) => n < 1 || n > 100) || new Set(JUDGED).size !== JUDGED.length) fail('内核判定之条号越界或重出');
const BF_QUE = Array.from({ length: 100 }, (_, i) => i + 1).filter((n) => !JUDGED.includes(n));
if (BF_QUE.join() !== '93,97,98,99,100') fail('内核不判之条在预期之外：' + BF_QUE.join());
const BF_YI = BIFA_YI_NAMES.slice();
if (BF_YI.length !== 15 || new Set(BF_YI).size !== 15) fail('依类之目不周');
const BF_ZHU_LB = BFb.filter((x) => x.bian <= 50).length;
const bfZheng52 = BF_ZHENG[51];
if (bfZheng52.name !== '罡塞鬼户任谋为' || BF_ZHENG[52].name !== '两蛇夹墓凶难免') fail('两位错位之条名不合预期');

console.log('第二十五段 毕法赋：正文百条而编号缺', bfMiss.join(), '重', bfDup.join(), '；注文百条编号不缺，其末头无「第」字；',
  '两通条名异文', BF_YW.length, '处，内核与底本小异', BF_KN.length, '处；内核判', JUDGED.length, '条、不判', BF_QUE.join(),
  '；依类', BF_YI.length, '目；注文上卷', BF_ZHU_LB, '条');

/* ── 输出 ── */
const banner = `/* 盘环数据表：由 scripts/pan-gen.mjs 从随包底本原文机器抽取并当场校验，请勿手改。
 * 改底本或改取法后重跑生成器；引文的 {book,start,end} 是底本字符偏移，阅读器按它高亮原文。
 * 生成于 ${new Date().toISOString().slice(0, 10)}。
 */`;
const body = `${banner}
/* 底本记法：宿度作小写汉字、异文存原，界面按通行字形显示时一律在本文件注明差异。 */

export const CITE = ${JSON.stringify(CITES, null, 1).replace(/"(\w+)":/g, '$1:')};

/** 二十八宿宿度（《六壬大全·宿度分野》自立春日始虚初度）。du 为正度，觜附参故为零。 */
export const XIU = ${JSON.stringify(XIU).replace(/\},\{/g, '},\n  {')};
export const XIU_SUM = ${DU_SUM};            /* 正度和 */
export const XIU_FIRST = ${DU_SUM + XIU.filter((x) => x.du).length};  /* 加二十七个初度，合周天 365 */

/** 七十二候（《御定星历考原》引汲冢周书），qi 为所系节气。 */
export const HOU = ${JSON.stringify(HOU).replace(/\},\{"qi"/g, '},\n  {"qi"')};
/** 底本自注的今本作某，界面并列显示。 */
export const HOU_ALT = ${JSON.stringify(HOU_ALT, null, 0)};

/** 十二月：月建、十二次（月将宫名）、辟卦。 */
export const YUE = ${JSON.stringify(YUE).replace(/\},\{/g, '},\n  {')};
/** 支→十二神（底本「子曰神后丑曰大吉……」）。 */
export const SHEN = ${JSON.stringify(SHEN_OF, null, 0).replace(/,/g, ', ')};

/** 二十四方位：八卦方各管三字，中为四正四隅。 */
export const FANG = ${JSON.stringify(FANG).replace(/\},\{/g, '},\n  {')};
/** 二十四节气应二十四方位（《御定星历考原》）。 */
export const QIFANG = ${JSON.stringify(QIFANG).replace(/\},\{/g, '},\n  {')};
/** 十二律吕配支（底本「子为黄钟……午为防宾」，防宾通行作蕤宾、太蔟通行作太簇）。 */
export const LU = ${JSON.stringify(ZHI.map((z) => ({ zhi: z, lv: LU[z] }))).replace(/\},\{/g, '},\n  {')};

/** 先天八卦方位（《钦定协纪辨方书》引邵子）。deg 为盘面角：南零、顺时针每四十五度一卦。 */
export const BAGUA_FANG = ${JSON.stringify(BAGUA_FANG, null, 0)};

/** 九宫戴九履一（《奇门宝鉴》引唐会要）。 */
export const JIU9 = ${JSON.stringify(JIU)};

/** 河图五行生成数（《钦定协纪辨方书·本原》）。sheng 为生数、cheng 为成数、fang 为所居之方。 */
export const HETU = ${JSON.stringify(HETU).replace(/\},\{/g, '},\n  {')};
/** 底本自注的五行相生之序、五行相尅之序（尅序即生序隔一位）。 */
export const SHENG_XU = ${JSON.stringify(SHENG_XU)};
export const KE_XU = ${JSON.stringify(KE_XU)};

/** 洛书九宫格：以先天方位定舍、以术家所配洛书数落数，与戴九履一之文、唐会要九宫、纵横皆十五三者同一。 */
export const LUO9 = ${JSON.stringify(LUO9)};
/** 邵子先天八卦次序（与内核爻象二进制互校）、四象与两仪之分组。 */
export const XIAN_XU = ${JSON.stringify(XIAN_XU, null, 0)};
export const SI_XIANG = ${JSON.stringify(SI_XIANG, null, 0)};
export const LIANGYI = { 阳: ${JSON.stringify(YANG_ZU)}, 阴: ${JSON.stringify(YIN_ZU)} };
/** 卦配洛书之数：先天虚中五、后天自坎一至离九（后天方位由此反推，与《御定星历考原》及内核宫卦互校）。 */
export const PEI_XIAN = ${JSON.stringify(PEI_XIAN, null, 0)};
export const PEI_HOU = ${JSON.stringify(PEI_HOU, null, 0)};
export const HOU_FANG = ${JSON.stringify(GUO_FANG, null, 0)};

/** 十二宫分野（《六壬大全·宿度分野》）。s、e 为自立春日始虚初度之宿度累计位，quote 为原文整条。 */
export const FENYE = ${JSON.stringify(FENYE, null, 1).replace(/"(\w+)":/g, '$1:')};
export const FENYE_DUP = ${JSON.stringify(FY_DUP)};
export const FENYE_NOTE = ${JSON.stringify(FY_NOTE, null, 0)};
/** 日躔十二宫起度（同书别本），与分野起度所差之宫见 diff。 */
export const RICHAO = ${JSON.stringify(RICHAO, null, 0)};
export const RICHAO_DIFF = ${JSON.stringify(RC_DIFF)};

/** 梅花卦气盛衰（《梅花易数·体用总诀》，季节以月建定：寅卯春、巳午夏、申酉秋、亥子冬、余四季）。 */
export const MEIHUA_SHENG = ${JSON.stringify(MH_SHENG, null, 0)};
export const MEIHUA_SHUAI = ${JSON.stringify(MH_SHUAI, null, 0)};

/** 建除十二字之序（《钦定协纪辨方书》引《历书》「厯家以建除满平定执破危成收开闭」）。 */
export const JIANCHU_XU = ${JSON.stringify(JC_XU)};
/** 《淮南子》正月建寅之起例：支→值。旋到当下月建即得该月十二支各自的值星。 */
export const JIANCHU_GE = ${JSON.stringify(JC_GE, null, 0)};

/** 十二位之名（《增删卜易·生旺墓绝章》与《卜筮正宗·长生掌诀》两书互校，异文「官带」归作「冠带」）。 */
export const STAGE12 = ${JSON.stringify(STAGE12)};
/** 五行 × 十二支所临之位，按支序（子起）。底本只出长生、帝旺、墓、绝四位，余八位依「依次顺行」推出。 */
export const SHENG_WEI = ${JSON.stringify(SHENG_WEI, null, 0)};
/** 三合之局（《卜筮正宗·三合会局歌》），三支即该行之长生、帝旺、墓。 */
export const SAN_HE_GE = ${JSON.stringify(SAN_HE_GE, null, 0)};
/** 四时旺相休囚死（当令取《御定星历考原》引曹震圭，余依生克之理推出，与《三命通会》春句、《六壬大全》夏秋两句互校）。 */
export const SISHI = ${JSON.stringify(SISHI, null, 0)};

/** 神煞查法四表（《三命通会》《御定星历考原》《钦定协纪辨方书》）。
 *  只取查法：某干某支查得某神，起例与得名之理具在引文。皆与自研内核 symbolic-stars 逐条互校后方写。 */
export const SS_QIN = ${JSON.stringify(S_QIN, null, 0)};
/** 天乙贵人：干→[昼贵,夜贵]。考原起例、三命自注、图后之歌三路取数，内核合昼夜之 pair。 */
export const SS_GUI_REN = ${JSON.stringify(S_TIANYI, null, 0)};
export const SS_TAIJI = ${JSON.stringify(S_TAIJI, null, 0)};
export const SS_WENCHANG = ${JSON.stringify(S_WENCHANG, null, 0)};
export const SS_LU = ${JSON.stringify(S_LU, null, 0)};
export const SS_YANGREN = ${JSON.stringify(S_YANGREN, null, 0)};
export const SS_JINYU = ${JSON.stringify(S_JINYU, null, 0)};
export const SS_HONGYAN = ${JSON.stringify(S_HONGYAN, null, 0)};
/** 三合局所值：局→{马,池,盖,将,劫,灾,亡}。局之三支见 SAN_HE_GE。 */
export const SS_JU = ${JSON.stringify(S_JU, null, 0).replace(/"\w+":\{/g, '$1:{').replace(/(\}),(\{)/g, '$1,\n  $2')};
/** 月支所查：{de:{txt 底本原式,can 所取之干支,ys 印绶篇异式},yd 月德,yi 天医,xi 宗镜天喜}。 */
export const SS_YUE = ${JSON.stringify(S_YUE, null, 0).replace(/\},"/g, '},\n  "')};
/** 四时天喜两派：通书与历例唯春不同。 */
export const SS_TIANXI = ${JSON.stringify(S_TIANXI, null, 0)};
/** 年支所查：孤辰、寡宿、元辰（冲前一位／冲后一位）。 */
export const SS_NIAN = ${JSON.stringify(Object.fromEntries(ZHI12.map((z) => [z, { gu: S_GUA.gu[z], gua: S_GUA.gua[z], yq: S_YUAN.qian[z], yh: S_YUAN.hou[z] }])), null, 0).replace(/\},"/g, '},\n  "')};
/** 查法之阙：底本只有例而无全表者，明记不补数。 */
export const SS_QUE = ${JSON.stringify(S_QUE, null, 0)};


/** 六十甲子之序（自甲子尽癸亥）与六旬旬空：旬首之后二支即空亡，《钦定协纪辨方书》引通书逐旬出之。 */
export const JZ60 = ${JSON.stringify(JZ60)};
export const JZ_XUN = ${JSON.stringify(XUN6, null, 0).replace(/\},\{"head"/g, '},{\n  "head"')};
/** 日柱神煞八格所值之日：皆底本明列之日，当场依旬空、禄位、生克、禽象、天乙推出，再与内核神煞表逐日相较。 */
export const JZ_GE = ${JSON.stringify(JZ_GE, null, 0).replace(/\],"/g, '],\n  "')};
/** 天赦：四时令日、甲戊配四时旺阳支之七候、所去之克支日、曹氏别派。 */
export const JZ_SHE = ${JSON.stringify(D_SHE, null, 0).replace(/\},(\{|")/g, '},\n  $1')};
/** 四废：正派（支干连见之推＝考原厯例）、三命添日之式、两式所差之日。 */
export const JZ_FEI = ${JSON.stringify(D_FEI, null, 0).replace(/\},(\{|")/g, '},\n  $1')};
/** 十恶大败：十日、逐旬之禄空、三命散文之异文（元白经、六壬大全、通书、推导同作己丑）。 */
export const JZ_BAI = ${JSON.stringify(D_BAI, null, 0).replace(/\},(\{"head")/g, '},\n    $1').replace(/\],(\{"|")/g, '],\n  $1')};
/** 阴阳差错：十二日与其对冲之配。 */
export const JZ_CUO = ${JSON.stringify(D_CUO, null, 0).replace(/\},(\{"gan")/g, '},\n    $1').replace(/\],(\{"|")/g, '],\n  $1')};
/** 日贵：四日、干支之昼夜、诗诀所藏之禽象（兔下一位底本禽象表元阙，取内核生肖表补之）。 */
export const JZ_GUI = ${JSON.stringify(D_GUI, null, 0).replace(/\],(\{"|")/g, '],\n  $1')};
/** 孤鸾：八日、古歌所藏之五日、别出之三日。 */
export const JZ_LUAN = ${JSON.stringify(D_LUAN, null, 0).replace(/\],(\{"|")/g, '],\n  $1')};
/** 一日两格之处：day 为其日，ge 为所值之格。 */
export const JZ_HE = ${JSON.stringify(JZ_HE, null, 0).replace(/\},\{"day"/g, '},\n  {"day"')};
/** 奇门十干克应八十一格（《奇门宝鉴·混合百神》）。t 天盘、d 地盘、n 底本名目、jia 谓底本列作六甲而依其自注寄戊、kn 内核所从名、rel 两派之名同异。 */
export const GY81 = ${JSON.stringify(GY81, null, 0).replace(/\},\{"t"/g, '},\n  {"t"')};
/** 三奇六仪之名（乙日奇、丙月奇、丁星奇，六仪各遁其旬首之甲）。 */
export const GY_LABEL = ${JSON.stringify(GY_LABEL, null, 0)};
/** 阳遁一局布宫之次：宫起甲子戊至甲寅癸，七宫起丁奇、八宫丙奇、九宫乙奇。 */
export const GY_BU = ${JSON.stringify(BU9, null, 0).replace(/\},\{"g"/g, '},\n  {"g"')};
/** 两派同名与合于内核别名之格。 */
export const GY_TONG = ${JSON.stringify(GY_TONG)};
export const GY_MING = ${JSON.stringify(GY_MING)};
/** 紫微十干四化与禄存三星（《紫微斗數全書》三卷本）。stars 依禄权科忌之序，toks 为诀中所约之字，tail 为韵脚，lu 为禄存所居，yang/tuo 依禄之前后一辰，cl 为安禄存星诀所据之句。 */
export const SH10 = ${JSON.stringify(SH10, null, 0).replace(/\},\{"gan"/g, '},\n  {"gan"')};
/** 安禄存星诀五句（底本句读为单元）：txt 原句，gan 句中诸干，zhi 句中诸支。 */
export const SH_CL = ${JSON.stringify(LU_CL, null, 0).replace(/\},\{"txt"/g, '},\n  {"txt"')};
/** 底本自注随禄安羊陀之例。 */
export const SH_EX = ${JSON.stringify(SH_EX, null, 0)};
/** 底本自注甲干四化之序。 */
export const SH_ZHU = ${JSON.stringify(SH_ZHU, null, 0).replace(/\},\{"s"/g, '},\n  {"s"')};
/** 月令十二支人元列谱（《三命通会·论人元司事》十二行，照录其次第与日数；底本「已」之两讹已归一，异形记于 zi）。 */
export const GE_TAB = ${JSON.stringify(GE_TAB, null, 0).replace(/\},\{"mon"/g, '},\n  {"mon"').replace(/\},\{"gan"/g, '},\n    {"gan"')};
/** 同篇前列之散行，底本自出之第二式；艮土坤土但言其象，不名以干，故 gan 记作艮坤。 */
export const GE_PRO = ${JSON.stringify(GE_PRO, null, 0).replace(/\},\{"mon"/g, '},\n  {"mon"').replace(/\},\{"zi"/g, '},\n    {"zi"')};
/** 列谱各支日数之合与不合三十之处；散行与列谱全同之支数；散行不名其干之土。 */
export const GE_SUM = ${JSON.stringify(GE_SUM, null, 0).replace(/\},\{"/g, '},\n  {"')};
export const GE_BAD = ${JSON.stringify(GE_BAD)};
export const GE_PRO_EQ = ${GE_PRO_EQ};
export const GE_TU = ${JSON.stringify(GE_TU)};
/** 篇末两说：玉井总计所举之日与其自计，醉醒子四时分布之日与其自计。 */
export const GE_YJ = ${JSON.stringify(GE_YJ, null, 0).replace(/\},\{"/g, '},\n  {"')};
export const GE_YJ_SUM = ${GE_YJ_SUM};
export const GE_YJ_SAY = ${GE_YJ_SAY};
export const GE_ZX = ${JSON.stringify(GE_ZX, null, 0)};
/** 月令支配日干之取格百二十格。n 格名（去「格」字），k 所取之路（本＝本气，次＝本气比劫而改取次气，禄刃劫＝归外格），v 所取之干或所值之位，lu 禄刃并临之位。 */
export const GE120 = ${JSON.stringify(GE120, null, 0).replace(/\},\{"m"/g, '},\n  {"m"')};
/** 外格三格之格数与八格每格之格数，改取八处与禄刃并列四处。 */
export const GE_WAI = ${JSON.stringify(GE_WAI, null, 0).replace(/\},\{"/g, '},\n  {"')};
export const GE_BA = ${JSON.stringify(GE_BA)};
export const GE_CAI = ${JSON.stringify(GE_CAI, null, 0).replace(/\},\{"/g, '},\n  {"')};
export const GE_BING = ${JSON.stringify(GE_BING, null, 0).replace(/\},\{"/g, '},\n  {"')};
/** 次多日数之干与内核中气不合之支（皆不入取格之路，记之以实）。 */
export const GE_MID = ${JSON.stringify(GE_MID, null, 0).replace(/\},\{"/g, '},\n  {"')};
/** 底本自举之例：txt 句式，dm 日干，mz 月支，g 所取之干，name 底本之名，ss 依底本名目之定义所推，pos 其在月令之位，rel 名目之合否。 */
export const GE_CASES = ${JSON.stringify(GE_CASES, null, 0).replace(/\},\{"src"/g, '},\n  {"src"')};
/** 底本「加作交」之条与以冒号发端之条。 */
export const GY_JIAO = ${JSON.stringify(GY_JIAO.map((r) => r.a + r.b))};
export const GY_MAO = ${JSON.stringify(GY_MAO.map((r) => r.a + r.b))};
/** 底本名目之下断语不取；此处只记两派异名之格数。 */
export const GY_DIFF = ${JSON.stringify(GY_DIFF)};
/** 底本闰余之数（《御定星历考原·闰月》引蔡氏书传）。分母九百四十，F 为其通分之数；岁实、朔实乃依一嵗之常数与其文推出者。 */
export const LL_BEN = ${JSON.stringify({ ...LL_BEN, 岁实F: LL_SUISHI, 朔实F: LL_SHUOSHI }, null, 1).replace(/"([^"]+)":/g, '$1:')};
/** 汉志章蔀纪元之法（同篇）：四章一蔀、二十蔀一纪、三纪一元，与法数当场相乘而合。 */
export const LL_FA = ${JSON.stringify(LL_FA, null, 0).replace(/"([^"]+)":/g, '$1:')};
/** 内核 ${LL_Y0} 至 ${LL_Y1} 逐年排月之实测：朔日合为各月日数相加，冬至日合为首末冬至之日序差。 */
export const LL_MEAS = ${JSON.stringify(LL_MEAS, null, 1).replace(/"([^"]+)":/g, '$1:')};
/** 十九年一章之验：章内月数与闰数。 */
export const LL_ZHANG = ${JSON.stringify(LL_ZHANG, null, 0).replace(/\},\{"/g, '},\n  {"').replace(/"([^"]+)":/g, '$1:')};
/** 定朔定气之下仍存之例外：无中气而不闰、一月两中气之处（两冬至与正月既定为纲，闰不得置于此）。 */
export const LL_YI = ${JSON.stringify(LL_YI, null, 0).replace(/\},\{"/g, '},\n  {"').replace(/"([^"]+)":/g, '$1:')};
/** 罗经十二层与三针（《钦定协纪辨方书》）。 */
export const LUOCENG = ${JSON.stringify(LUOCENG.quote)};
export const SANREN = ${JSON.stringify(SANREN.quote)};
/** 《毕法赋》一百法之校勘。正文与注文各有一套编号，两通条名又有异文；
 *  编号之缺、重、错位与注文头缺「第」字之处，皆当场校得，一有出入即不写文件。
 *  一百条之名不入此表：盘上但记其次序，条名与注文归底本阅读面。 */
export const BF_BIAN = ${JSON.stringify({ 缺: bfMiss, 重: bfDup, 错位: bfOther, 无第: bfNoDi, 上卷: BF_ZHU_LB }, null, 0).replace(/"([^"]+)":/g, '$1:')};
/** 两通条名之异文：z 正文之字、n 注文之字。 */
export const BF_YW = ${JSON.stringify(BF_YW, null, 0).replace(/\},\{"/g, '},\n  {"')};
/** 自研内核目录与底本正文之小异：z 底本之字、k 内核之字，皆一字之差，两存不校改。 */
export const BF_KN = ${JSON.stringify(BF_KN, null, 0).replace(/\},\{"/g, '},\n  {"')};
/** 内核不判之条（只列目录）与依类之目；卷次以上卷五十、下卷五十为断。 */
export const BF_QUE = ${JSON.stringify(BF_QUE)};
export const BF_YI = ${JSON.stringify(BF_YI)};
`;
fs.writeFileSync(OUT, body);
console.log('已写 src/ui/pan-data.js：宿度', XIU.length, '候', HOU.length, '月', YUE.length, '方位', FANG.length,
  '节气应方位', QIFANG.length, '律吕', ZHI.length, '八卦', Object.keys(BAGUA_FANG).length, '引文', Object.keys(CITES).length);
console.log('河图', HETU.length, '组', '相生', SHENG_XU.join(''), '相尅', KE_XU.join(''), '九宫格', JSON.stringify(LUO9));
console.log('先天次序', JSON.stringify(XIAN_XU), '先天配数', JSON.stringify(PEI_XIAN), '后天配数', JSON.stringify(PEI_HOU));
console.log('后天方位', JSON.stringify(GUO_FANG));
console.log('分野', FENYE.length, '宫', FENYE.map((r) => r.zhi + r.guo + r.span).join(' '), '并出一度', JSON.stringify(FY_DUP), '日躔所差', JSON.stringify(RC_DIFF), '底本字形', JSON.stringify(FY_NOTE));
console.log('神煞 禽象', Object.keys(S_QIN).length, '象 三合局', Object.keys(S_JU).length, '局 月支', Object.keys(S_YUE).length,
  '阙', S_QUE.join('、'), '引文增', Object.keys(CITES).filter((k) => k.startsWith('ss')).length);
