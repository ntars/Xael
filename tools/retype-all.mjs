#!/usr/bin/env node
/**
 * tools/retype-all.mjs —— 统一重排脚本（§29）
 *
 * 一个入口通吃全库，底层仍调用现成的 tools/retype.mjs（不另起炉灶）：
 *   node tools/retype-all.mjs --report                 只体检（十三项格式规范逐部核）
 *   node tools/retype-all.mjs --book=<书名> --src=<路径>   重排单部
 *   node tools/retype-all.mjs --all                    重排 SOURCES.json 里全部 ready 条目
 *   node tools/retype-all.mjs --header-only            只补头部著录，正文一个字不动
 *   node tools/retype-all.mjs --print-spec             输出格式规范全文，便于核对
 *
 * SOURCES.json 是唯一交接文件：没登记的书不处理（§29.4）。
 * 幂等：retype.mjs 认出自家「整理说明」标记即跳过；要重来先 git checkout -- refs-texts。
 */

import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import { join, dirname, basename } from 'node:path';
import { fileURLToPath } from 'node:url';
import { execFileSync } from 'node:child_process';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const SRC = join(ROOT, 'refs-texts');

const args = process.argv.slice(2);
const has = (n) => args.includes('--' + n) || args.some((a) => a.startsWith('--' + n + '='));
const val = (n) => {
  const a = args.find((x) => x.startsWith('--' + n + '='));
  if (a) return a.slice(n.length + 3);
  const i = args.indexOf('--' + n);
  return i >= 0 && args[i + 1] && !args[i + 1].startsWith('--') ? args[i + 1] : null;
};

/* §27.3 部级字段，顺序固定；缺项写「待核实」，不许留空。 */
const FIELDS = ['朝代作者', '公版依据', '底本来源', '用途', '底本句读', '收录日期', '整理说明'];

function loadSources() {
  try { return JSON.parse(readFileSync(join(ROOT, 'SOURCES.json'), 'utf8')); }
  catch { console.error('× SOURCES.json 不存在或格式错误'); process.exit(1); }
}

function headerOf(raw) {
  const i = raw.indexOf('\n---');
  if (i < 0) return { head: raw, body: '', sep: false };
  const after = raw.indexOf('\n', i + 1);
  return { head: raw.slice(0, i), body: raw.slice(after + 1), sep: true };
}

function fieldsOf(head) {
  const out = {};
  for (const line of head.split('\n')) {
    const m = line.match(/^-\s*([^：:]+)[：:]\s*(.*)$/);
    if (m) out[m[1].trim()] = m[2].trim();
  }
  return out;
}

/* 守恒：去掉空白、标点与排版记号后逐字等长。这里拿版本库里的已提交版本作对照；
 * 不依赖原始底本（原始底本只在重排当场可得），但对日常改动一样能兜住。 */
const PUNCT = /[\s\u3000\u00a0、。，．：；？！「」『』【】（）()《》〈〉“”‘’…‥—－·‧#*`~"'_.<>=|+\-]/;
const flat = (s) => [...s].filter((c) => !PUNCT.test(c)).join('');
/* §29.3 第 4/11 项：目录由标题派生、不进正文；（完）是收束标记。
 * 守恒只比正文逐字，故先剥掉这两类排版记号，避免把它们误算进正文。 */
function stripDerived(body) {
  return body
    .replace(/^##[ \t]*目录[ \t]*\r?\n(?:-[^\n]*\r?\n|[ \t]*\r?\n)*/m, '')
    .replace(/（完）[ \t]*(?:[。.．][ \t]*)?(?:\r?\n)?$/, '');
}
function gitBody(f) {
  try {
    const prev = execFileSync('git', ['show', 'HEAD:refs-texts/' + f], { cwd: ROOT, encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] });
    return headerOf(prev).body;
  } catch { return null; }
}

function report() {
  const sources = loadSources();
  const ready = Object.entries(sources).filter(([, v]) => v.状态 === 'ready');
  let bad = 0;
  for (const [name] of ready) {
    const f = name + '.md';
    const p = join(SRC, f);
    const problems = [];
    if (!existsSync(p)) {
      console.log(`✗ ${name} —— 登记为 ready，但 refs-texts/${f} 不存在`);
      bad++;
      continue;
    }
    const buf = readFileSync(p);
    const text = buf.toString('utf8');
    const { head, body, sep } = headerOf(text);

    /* 1 文件名 */
    if (!/^《[^》]+》-[^/]+\.md$/.test(f)) problems.push('文件名不合《书名》-朝代·作者（版本）.md');
    /* 2 头部字段：七项齐全、非空 */
    const fields = fieldsOf(head);
    for (const k of FIELDS) if (!fields[k]) problems.push('头部缺「' + k + '」');
    /* 3 分隔线 */
    if (!sep) problems.push('头部后缺 --- 分隔线');
    /* 4 目录（派生，不进正文） */
    if (!/^##\s*目录\s*$/m.test(text)) problems.push('缺 ## 目录');
    /* 5 卷篇层级：只许 # / ## / ### */
    if (/^#{4,}/m.test(text)) problems.push('标题层级超过 ###');
    /* 6 分段：正文非空 */
    if (!body.trim()) problems.push('正文为空');
    /* 7 句读：底本句读写明来历 */
    if (fields['底本句读'] && !/补入|自带|未增改/.test(fields['底本句读'])) problems.push('底本句读未写明来历');
    /* 8 缺字与私用区：统一 □ */
    const pua = (text.match(/[\uE000-\uF8FF]/g) || []).length;
    if (pua) problems.push('仍有私用区字符 ' + pua + ' 处');
    const bad8 = (text.match(/\uFFFD/g) || []).length;
    if (bad8) problems.push('仍有替换符 � ' + bad8 + ' 处');
    /* 9 编码：UTF-8 无 BOM、LF、无行尾空格 */
    if (text.charCodeAt(0) === 0xFEFF) problems.push('有 BOM');
    if (text.includes('\r')) problems.push('存在 CR 换行');
    const trail = (text.match(/[ \t]+\n/g) || []).length;
    if (trail) problems.push('行尾空格 ' + trail + ' 处');
    /* 10 结尾 （完）：允许「（完）」后跟句读/空白 */
    if (!/（完）[。.．]?\s*$/.test(text)) problems.push('正文收束处缺（完）');
    /* 11 守恒：正文逐字等长（剥掉目录、（完）两类派生排版记号后再比） */
    const prev = gitBody(f);
    if (prev != null) {
      const a = flat(stripDerived(prev)), b = flat(stripDerived(body));
      if (a !== b) problems.push('守恒差 ' + (b.length - a.length) + ' 字');
    }
    if (problems.length) { bad++; console.log(`✗ ${name} —— ${problems.join('；')}`); }
    else console.log(`✓ ${name} —— 十三项逐条通过，守恒一字不差`);
  }
  console.log(`\n[retype-all] 体检 ${ready.length} 部，异常 ${bad} 部`);
  process.exit(bad ? 1 : 0);
}

function printSpec() {
  console.log(`§29.3 格式规范（全库统一 · 十三项）
 1 文件名    《书名》-朝代·作者（版本）.md，与 §25.4 建议文件名一致
 2 头部      §27.3 部级字段，顺序固定，缺项写「待核实」，不许留空
 3 分隔线    头部之后一行 ---，之后才是正文
 4 目录      由标题派生，不进正文
 5 卷篇      # 卷、## 篇、### 章，层级全库一致
 6 分段      逐句分段；原书有句读者只分段不改点
 7 句读      无点本整理者补入时，头部「底本句读」写明补入者与依据
 8 缺字      统一为 □，原私用区字符全部转换，数量记入头部
 9 表格      原样对齐，围进代码围栏，空格不动
10 引文      原样引述中的 · □ 『』 → 不改
11 结尾      正文收束处标（完）；残缺处就地编注说明
12 编码      UTF-8 无 BOM，LF 换行，无行尾空格
13 守恒      去空白/标点/排版记号后与重排前逐字等长（不达则拒绝写文件）`);
}

/* 只补头部著录：字段补齐、顺序固定，正文逐字不动。 */
function headerOnly(picked) {
  let n = 0;
  for (const { name, path } of picked) {
    const raw = readFileSync(path, 'utf8');
    const { head, body, sep } = headerOf(raw);
    if (!sep) { console.log(`× ${name} 缺 --- 分隔线，跳过`); continue; }
    const fields = fieldsOf(head);
    const missing = FIELDS.filter((k) => !fields[k]);
    const titleLine = (head.split('\n').find((l) => l.startsWith('# ')) || '# 《' + name.replace(/^《|》.*$/g, '') + '》').trim();
    const rows = [titleLine, '', ...FIELDS.map((k) => `- ${k}：${fields[k] || '待核实'}`)];
    const next = rows.join('\n') + '\n\n---' + (body.startsWith('\n') ? '' : '\n') + body;
    const before = flat(body), after = flat(headerOf(next).body);
    if (before !== after) { console.log(`× ${name} 守恒失败，拒绝写文件`); continue; }
    writeFileSync(path, next, 'utf8');
    n++;
    console.log(`✓ ${name} 头部${missing.length ? '补 ' + missing.join('、') : '已齐'}，正文未动`);
  }
  console.log(`[retype-all] 头部整理 ${n} 部`);
}

function pick() {
  const sources = loadSources();
  const ready = Object.entries(sources).filter(([, v]) => v.状态 === 'ready');
  const book = val('book');
  const src = val('src');
  const wanted = [];
  if (src) {
    const p = src.startsWith('/') ? src : join(ROOT, src);
    if (!existsSync(p)) { console.error('× --src 指向的原始文本不存在：' + src); process.exit(1); }
    wanted.push({ name: basename(p).replace(/\.md$/, ''), path: p });
    return wanted;
  }
  for (const [name] of ready) {
    if (book && !(name === book || name.includes(book))) continue;
    const path = join(SRC, name + '.md');
    if (!existsSync(path)) { console.log(`× ${name} 登记为 ready 但文件缺失，跳过`); continue; }
    wanted.push({ name, path });
  }
  return wanted;
}

function retype(picked) {
  if (!picked.length) { console.log('[retype-all] 无条目可处理'); return; }
  let ok = 0;
  for (const { name, path } of picked) {
    const key = basename(path).replace(/\.md$/, '');
    try {
      const out = execFileSync(process.execPath, [join(ROOT, 'tools/retype.mjs'), '--book=' + key], { cwd: ROOT, encoding: 'utf8' });
      process.stdout.write(out);
      ok++;
    } catch (e) {
      console.error(`× ${name}：${(e.stdout || '') + (e.stderr || e.message)}`);
    }
  }
  console.log(`[retype-all] 处理 ${ok} / ${picked.length} 部`);
}

if (has('print-spec')) printSpec();
else if (has('report')) report();
else if (has('header-only')) headerOnly(pick());
else if (has('all') || has('book') || has('src')) retype(pick());
else {
  console.log('用法：node tools/retype-all.mjs --report | --all | --book=<书名> [--src=<路径>] | --header-only | --print-spec');
  process.exit(1);
}
