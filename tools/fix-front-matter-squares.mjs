#!/usr/bin/env node
/**
 * 修复 16 个文件 front-matter 里用 □ 方点代替中文标点的格式不一致。
 * 只动头部 7 字段（- 开头的 metadata 行）；正文里的 □（缺字占位）一律保留。
 * 规则：对照同模板正常文件（如《秘本诸葛神数》）逐位把 □ 归一为对应中文标点。
 * 幂等：无 □ 的 front-matter 不改；改完可重跑（无 □ 即跳过）。
 */
import { readFileSync, writeFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';

const SRC = 'refs-texts';
const files = readdirSync(SRC).filter((f) => f.endsWith('.md'));

// 有序替换：先处理 □□（双）再处理单 □，避免单规则误伤双位的半边。
// 每条 = [精确上下文（含 □）, 替换串]，只在 front-matter 行内匹配。
const RULES = [
  // 公版依据：...为古籍刻本/传抄本，无现代版权，公有领域；引用请核对影印本。
  ['传抄本□无', '传抄本，无'],
  ['版权□公有', '版权，公有'],
  ['领域□引用', '领域；引用'],
  // 底本来源：殆知阁电子文本（GitHub daizhigev20，.../xxx.txt，raw：https://...），**未精校**——引用请核对影印本
  ['文本□GitHub', '文本（GitHub'],
  ['daizhigev20□', 'daizhigev20，'],
  ['.txt□raw', '.txt，raw'],
  ['raw□https', 'raw：https'],
  ['raw□', 'raw，'],
  ['txt□□**未精校', 'txt），**未精校'],
  // 用途内分隔（对照正常版「诸葛神数；本文件…」：书名后接；，其余用，）
  ['首书□本文件', '首书；本文件'],
  ['卦变□数学', '卦变，数学'],
  ['之属□本文件', '之属；本文件'],
  // 用途：...□...□本文件为算法与引文的原文查证（用途内多段用；分隔）
  // 用途段之间：用「；」（与正常版「诸葛神数；本文件…」一致）
  ['；本文件为算法与引文的原文查证', '；本文件为算法与引文的原文查证'], // 已是；的不动（占位防误判）
  // 底本句读：底本自带句读（殆知阁转录），本版未增改标点；标点随底本而来，非整理所加
  ['句读□殆知', '句读（殆知'],
  ['转录□□本版', '转录），本版'],
  ['转录□本版', '转录），本版'],
  ['未增改标点□标点', '未增改标点；标点'],
  ['而来□非', '而来，非'],
  // 整理说明：本版为节录本（前 12000 字正文），完整全文见 GitHub...。文字...照录不改，版式...所加，标点随底本；未精校。
  ['节录本□前', '节录本（前'],
  ['字正文□□完整', '字正文），完整'],
  ['字正文□完整', '字正文），完整'],
  ['照录不改□版式', '照录不改，版式'],
  ['所加□标点', '所加，标点'],
  ['随底本□未精校', '随底本；未精校'],
  ['随底本，未精校', '随底本；未精校'], // 已是，的归一为；（与正常版一致）
  // 朝代作者括号：X□题□ → X（题）
  ['□题□', '（题）'],
  ['柳庄□', '柳庄（'],
  // 用途内分隔
  ['总论□阴阳', '总论，阴阳'],
  ['详断□命书', '详断，命书'],
  ['参同□内丹', '参同，内丹'],
  ['目录□道教', '目录，道教'],
];
// 兜底规则单列最后：front-matter 里仍残留的孤 □ 视为缺位标点 → 中文逗号
// 合法「□ 标记 / 缺字符号 □」等符号引用句不会误伤（那些 □ 前后是空白，但兜底会把它们也变逗号——
// 故主循环只对「含标点型 □」的文件应用兜底，符号引用文件靠 hasPunctSquare 识别并跳过兜底）。
const FALLBACK = [['□', '，']];

let changed = 0;
const report = [];
for (const f of files) {
  const p = join(SRC, f);
  const text = readFileSync(p, 'utf8');
  // 拆分 front-matter（- 开头的头部字段行）与正文
  const lines = text.split('\n');
  let fmEnd = 0;
  for (let i = 0; i < lines.length; i++) {
    if (/^- /.test(lines[i])) fmEnd = i + 1;
    else if (lines[i] === '---') { fmEnd = i; break; }
  }
  let fm = lines.slice(0, fmEnd).join('\n');
  if (!fm.includes('□')) continue; // 该文件 front-matter 无方点，跳过
  const before = fm;
  for (const [from, to] of RULES) fm = fm.split(from).join(to);
  // 剩余 □ 是否「符号引用型」（前后带空白/数字，如「□ 标记」「符号 □」）→ 合法保留，跳过兜底
  const legalSquare = /□[ \u3000]|[ \u3000]□|\d\s*处|符号|标记/.test(fm.replace(/，/g, ''));
  if (fm !== before && !fm.includes('□')) { /* 全清 */ }
  else if (fm.includes('□') && legalSquare) { report.push(`⚠ ${f}：front-matter 残留 ${ (fm.match(/□/g) || []).length } 个符号引用 □（合法保留）`); }
  else { for (const [from, to] of FALLBACK) fm = fm.split(from).join(to); } // 标点型兜底→逗号
  if (fm === before) { report.push(`⚠ ${f}：front-matter 仍有 □ 未规则覆盖（${(fm.match(/□/g) || []).length} 个）`); continue; }
  const newText = fm + '\n' + lines.slice(fmEnd).join('\n');
  // 守恒保护：front-matter 替换不应改变"去标点后的汉字数"
  const hp = /[\s\u3000、。，．：；？！「」『』【】（）()《》〈〉“”‘’…‥—－·‧#*`~"'_.<>=|+\-]/;
  const flat = (s) => [...s].filter((c) => !hp.test(c) && c !== '□').join('');
  if (flat(before) !== flat(fm)) {
    report.push(`✗ ${f}：守恒破坏，跳过（回滚）`);
    continue;
  }
  writeFileSync(p, newText, 'utf8');
  changed++;
  report.push(`✓ ${f}`);
}
console.log(report.join('\n'));
console.log(`\n[fix-front-matter-squares] 修复 ${changed} 个文件`);
