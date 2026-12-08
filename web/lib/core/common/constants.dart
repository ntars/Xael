/// Xael 5.0.0 —— 公共常量模块（Dart 移植版，自研，零依赖）
///
/// 算法来源：《渊海子平·干支体象》《三命通会·论五行生尅》《六十甲子纳音》
/// 十二长生：《三命通会·论五行旺相休囚死并寄生十二宫》
///
/// 天干地支配五行阴阳、地支藏干（人元司事）、六十甲子与纳音、
/// 十二长生等所有字表只在这里定义一次，其他模块一律从这里 import。

import 'dart:math';

// ───────────────────────── 天干 ─────────────────────────
/// 十天干：字 / 五行 / 阴阳（0=阳, 1=阴）
const List<Map<String, dynamic>> STEMS = [
  {'z': '甲', 'wx': '木', 'yy': 0},
  {'z': '乙', 'wx': '木', 'yy': 1},
  {'z': '丙', 'wx': '火', 'yy': 0},
  {'z': '丁', 'wx': '火', 'yy': 1},
  {'z': '戊', 'wx': '土', 'yy': 0},
  {'z': '己', 'wx': '土', 'yy': 1},
  {'z': '庚', 'wx': '金', 'yy': 0},
  {'z': '辛', 'wx': '金', 'yy': 1},
  {'z': '壬', 'wx': '水', 'yy': 0},
  {'z': '癸', 'wx': '水', 'yy': 1},
];

/// 天干字列表（按序）
const List<String> GAN = ['甲', '乙', '丙', '丁', '戊', '己', '庚', '辛', '壬', '癸'];

/// 五行名序
const List<String> WX = ['木', '火', '土', '金', '水'];

/// 天干 → 五行映射（字→五行名）
const Map<String, String> GAN_WX_MAP = {
  '甲': '木', '乙': '木', '丙': '火', '丁': '火',
  '戊': '土', '己': '土', '庚': '金', '辛': '金',
  '壬': '水', '癸': '水',
};

/// 天干五行序号（0=木…4=水）
const List<int> GAN_WX_INDEX = [0, 0, 1, 1, 2, 2, 3, 3, 4, 4];

// ───────────────────────── 地支 ─────────────────────────
/// 十二地支：字 / 五行（本气）/ 阴阳 / 生肖
const List<Map<String, dynamic>> BRANCHES = [
  {'z': '子', 'wx': '水', 'yy': 0, 'sx': '鼠'},
  {'z': '丑', 'wx': '土', 'yy': 1, 'sx': '牛'},
  {'z': '寅', 'wx': '木', 'yy': 0, 'sx': '虎'},
  {'z': '卯', 'wx': '木', 'yy': 1, 'sx': '兔'},
  {'z': '辰', 'wx': '土', 'yy': 0, 'sx': '龙'},
  {'z': '巳', 'wx': '火', 'yy': 1, 'sx': '蛇'},
  {'z': '午', 'wx': '火', 'yy': 0, 'sx': '马'},
  {'z': '未', 'wx': '土', 'yy': 1, 'sx': '羊'},
  {'z': '申', 'wx': '金', 'yy': 0, 'sx': '猴'},
  {'z': '酉', 'wx': '金', 'yy': 1, 'sx': '鸡'},
  {'z': '戌', 'wx': '土', 'yy': 0, 'sx': '狗'},
  {'z': '亥', 'wx': '水', 'yy': 1, 'sx': '猪'},
];

/// 地支字列表（按序）
const List<String> ZHI = ['子', '丑', '寅', '卯', '辰', '巳', '午', '未', '申', '酉', '戌', '亥'];

/// 地支 → 五行映射（字→五行名）
const Map<String, String> ZHI_WX_MAP = {
  '子': '水', '丑': '土', '寅': '木', '卯': '木',
  '辰': '土', '巳': '火', '午': '火', '未': '土',
  '申': '金', '酉': '金', '戌': '土', '亥': '水',
};

/// 地支五行序号（0=木…4=水）
const List<int> ZHI_WX_INDEX = [4, 2, 0, 0, 2, 1, 1, 2, 3, 3, 2, 4];

// ───────────────────────── 六十甲子 ─────────────────────────
/// 六十甲子（按序生成：干序 = i % 10，支序 = i % 12）。
/// 每项是「[干, 支]」二元列表而不是字符串——内核里大量用 SEXAGENARY[i][0] 取干、
/// SEXAGENARY[i][1] 取支。两字干支可用 sexagenaryText(i) 得到。
const List<List<String>> SEXAGENARY = List.generate(60, (i) {
  return [STEMS[i % 10]['z'] as String, BRANCHES[i % 12]['z'] as String];
});

/// 干支序转字（返回「甲子」这样的字符串）
String sexagenaryText(int idx) {
  final i = ((idx % 60) + 60) % 60;
  return '${STEMS[i % 10]['z']}${BRANCHES[i % 12]['z']}';
}

/// 字转序（「甲子」→ 0）
int sexagenaryIndex(String text) {
  for (int i = 0; i < 60; i++) {
    if (sexagenaryText(i) == text) return i;
  }
  return -1;
}

// ───────────────────────── 地支藏干表 ─────────────────────────
/// 地支藏干表（本气 + 中气 + 余气，传统口诀）
/// 依《三命通会·论人元司事》：巳＝丙十八日→戊七日→庚五日，故序为丙戊庚
const Map<String, List<String>> CANGGAN = {
  '子': ['癸'],
  '丑': ['己', '癸', '辛'],
  '寅': ['甲', '丙', '戊'],
  '卯': ['乙'],
  '辰': ['戊', '乙', '癸'],
  '巳': ['丙', '戊', '庚'],
  '午': ['丁', '己'],
  '未': ['己', '丁', '乙'],
  '申': ['庚', '壬', '戊'],
  '酉': ['辛'],
  '戌': ['戊', '辛', '丁'],
  '亥': ['壬', '甲'],
};

// ───────────────────────── 五行生克 ─────────────────────────
/// 五行相生：A 生 B
const Map<String, String> SHENG = {'木': '火', '火': '土', '土': '金', '金': '水', '水': '木'};

/// 五行相克：A 克 B
const Map<String, String> KE = {'木': '土', '土': '水', '水': '火', '火': '金', '金': '木'};

/// 克我者（官鬼）：由 SHENG / KE 派生
const Map<String, String> KE_ME = {
  '木': KE.entries.firstWhere((e) => e.value == '木').key,
  '火': KE.entries.firstWhere((e) => e.value == '火').key,
  '土': KE.entries.firstWhere((e) => e.value == '土').key,
  '金': KE.entries.firstWhere((e) => e.value == '金').key,
  '水': KE.entries.firstWhere((e) => e.value == '水').key,
};

/// 生我者（印）：由 SHENG / KE 派生
const Map<String, String> SHENG_ME = {
  '木': KE.entries.firstWhere((e) => SHENG[e.key] == '木').key,
  '火': KE.entries.firstWhere((e) => SHENG[e.key] == '火').key,
  '土': KE.entries.firstWhere((e) => SHENG[e.key] == '土').key,
  '金': KE.entries.firstWhere((e) => SHENG[e.key] == '金').key,
  '水': KE.entries.firstWhere((e) => SHENG[e.key] == '水').key,
};

// ───────────────────────── 六十甲子纳音表 ─────────────────────────
/// 六十甲子纳音表（传统口诀，两柱一组共 30 音）
const List<String> NAYIN = [
  '海中金', '炉中火', '大林木', '路旁土', '剑锋金',
  '山头火', '涧下水', '城头土', '白蜡金', '杨柳木',
  '泉中水', '屋上土', '霹雳火', '松柏木', '长流水',
  '沙中金', '山下火', '平地木', '壁上土', '金箔金',
  '覆灯火', '天河水', '大驿土', '钗钏金', '桑柘木',
  '大溪水', '沙中土', '天上火', '石榴木', '大海水',
];

/// 纳音：甲子序 n（0..59）→ 纳音名
String nayinOf(int jiaziIndex) {
  return NAYIN[((((jiaziIndex % 60) + 60) % 60) / 2).floor()];
}

// ───────────────────────── 旬空（空亡） ─────────────────────────
/// 求日柱所在旬的空亡二支。jiaziIndex = 干支序 0..59
List<String> xunkongOf(int jiaziIndex) {
  final xun = (jiaziIndex / 10).floor(); // 0..5
  final kong = [10, 8, 6, 4, 2, 0][xun]; // 空亡起支序
  return [BRANCHES[kong % 12]['z'], BRANCHES[(kong + 1) % 12]['z']];
}

// ───────────────────────── 十二长生 ─────────────────────────
/// 十二长生名（八字用，阴阳干分列口径）
const List<String> CS12_NAMES = [
  '长生', '沐浴', '冠带', '临官', '帝旺', '衰',
  '病', '死', '墓', '绝', '胎', '养',
];

/// 八字十二长生表：日干 → 从某支起的十二状态序列（首项=长生所在支）。
/// 依据《三命通会·论天干隂阳生死》：「阳生阴死，阳死阴生」——故阳干顺行、阴干逆行。
const Map<String, List<String>> CS12_GAN = {
  '甲': ['亥', '子', '丑', '寅', '卯', '辰', '巳', '午', '未', '申', '酉', '戌'],
  '乙': ['午', '巳', '辰', '卯', '寅', '丑', '子', '亥', '戌', '酉', '申', '未'],
  '丙': ['寅', '卯', '辰', '巳', '午', '未', '申', '酉', '戌', '亥', '子', '丑'],
  '丁': ['酉', '申', '未', '午', '巳', '辰', '卯', '寅', '丑', '子', '亥', '戌'],
  '戊': ['寅', '卯', '辰', '巳', '午', '未', '申', '酉', '戌', '亥', '子', '丑'],
  '己': ['酉', '申', '未', '午', '巳', '辰', '卯', '寅', '丑', '子', '亥', '戌'],
  '庚': ['巳', '午', '未', '申', '酉', '戌', '亥', '子', '丑', '寅', '卯', '辰'],
  '辛': ['子', '亥', '戌', '酉', '申', '未', '午', '巳', '辰', '卯', '寅', '丑'],
  '壬': ['申', '酉', '戌', '亥', '子', '丑', '寅', '卯', '辰', '巳', '午', '未'],
  '癸': ['卯', '寅', '丑', '子', '亥', '戌', '酉', '申', '未', '午', '巳', '辰'],
};

/// 求日干在某支的十二长生状态名（八字口径）
String? cs12Of(String gan, String zhi) {
  final seq = CS12_GAN[gan];
  if (seq == null) return null;
  final i = seq.indexOf(zhi);
  return i >= 0 ? CS12_NAMES[i] : null;
}

// ───────────────────────── 十神 ─────────────────────────
/// 十神：以日干为我，求某干与我的关系名。阳阳/阴阴=偏，异性=正
String shiShen(String dayGan, String otherGan) {
  final dg = STEMS.firstWhere((g) => g['z'] == dayGan, orElse: () => {'wx': '', 'yy': 0});
  final og = STEMS.firstWhere((g) => g['z'] == otherGan, orElse: () => {'wx': '', 'yy': 0});
  final dWx = dg['wx'] as String;
  final oWx = og['wx'] as String;
  final sameYY = (dg['yy'] as int) == (og['yy'] as int);

  if (oWx == dWx) return sameYY ? '比肩' : '劫财';
  if (SHENG[dWx] == oWx) return sameYY ? '食神' : '伤官';
  if (SHENG[oWx] == dWx) return sameYY ? '偏印' : '正印';
  if (KE[oWx] == dWx) return sameYY ? '七杀' : '正官';
  if (KE[dWx] == oWx) return sameYY ? '偏财' : '正财';
  return '';
}

// ───────────────────────── 胎元 ─────────────────────────
/// 胎元：月柱干进一位、支进三位
String taiyuanOf(int monthGanIdx, int monthZhiIdx) {
  return '${STEMS[(monthGanIdx + 1) % 10]['z']}${BRANCHES[(monthZhiIdx + 3) % 12]['z']}';
}

// ───────────────────────── 五鼠遁 / 五虎遁 ─────────────────────────
/// 五鼠遁：由日干求时干。时支序 t（0..11），日干序 g（0..9）
int wuShuDun(int g, int t) {
  return (g * 2 + t) % 10;
}

/// 五虎遁：由年干求正月月干。月支序 m（寅=2..丑=1 顺数），年干序 y
int wuHuDun(int y, int monthIdxFromYin) {
  // 正月起丙（甲己年）、戊（乙庚）、庚（丙辛）、壬（丁壬）、甲（戊癸）
  final start = [2, 4, 6, 8, 0][y % 5];
  return (start + monthIdxFromYin) % 10;
}

// ───────────────────────── 地支三合 / 六冲 / 六合 ─────────────────────────
/// 地支三合局（用于旺衰与神煞判断的辅助）
const Map<String, String> SANHE = {
  '申子辰': '水', '亥卯未': '木', '寅午戌': '火', '巳酉丑': '金',
};

/// 地支六冲
const Map<String, String> LIUCHONG = {
  '子': '午', '午': '子', '丑': '未', '未': '丑',
  '寅': '申', '申': '寅', '卯': '酉', '酉': '卯',
  '辰': '戌', '戌': '辰', '巳': '亥', '亥': '巳',
};

/// 地支六合
const Map<String, String> LIUHE = {
  '子': '丑', '丑': '子', '寅': '亥', '亥': '寅',
  '卯': '戌', '戌': '卯', '辰': '酉', '酉': '辰',
  '巳': '申', '申': '巳', '午': '未', '未': '午',
};
