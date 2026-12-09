#!/usr/bin/env node
/**
 * scripts/gen-sources.mjs —— 来源与版权页面生成器（§27.2）
 * 
 * 干什么：从 SOURCES.json + refs-texts/* 头部著录块生成来源页 HTML，
 *   写入 public/sources.html（构建产物）。
 * 
 * 页面内容：五层许可表、全库书目表（书名/朝代作者/版本/来源链接/许可/校勘等级）、
 *   重排规则摘要、一句话声明。
 * 
 * 生成方式：从 refs-texts/* 头部著录块 + SOURCES.json 自动生成，不许手改页面。
 * 
 * 用法：node scripts/gen-sources.mjs [--all]
 */

import { readFileSync, writeFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const SRC = join(ROOT, 'refs-texts');

function parseHeader(content) {
  const lines = content.split('\n').slice(0, 30);
  const meta = {};
  for (const l of lines) {
    const m = l.match(/^- (\S+)[：:](.*)$/);
    if (m) meta[m[1]] = m[2].trim();
  }
  return meta;
}

function escapeHtml(s) {
  return String(s).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
}

function main() {
  let sources = {};
  try { sources = JSON.parse(readFileSync(join(ROOT, 'SOURCES.json'), 'utf8')); }
  catch { console.error('× SOURCES.json 不存在'); process.exit(1); }

  const entries = Object.entries(sources).filter(([,v]) => v.状态 === 'ready');
  const books = [];

  for (const [name, meta] of entries) {
    try {
      const content = readFileSync(join(SRC, name + '.md'), 'utf8');
      const header = parseHeader(content);
      books.push({
        title: name,
        author: header['朝代作者'] || meta.书名 || '待核实',
        version: header['公版依据'] || '待核实',
        source: header['底本来源'] || meta.底本来源 || '待核实',
        sourceLink: (header['底本来源'] || '').match(/https?:\/\/[^\s,;)]+/)?.[0] || '',
        license: 'MIT',
        grade: header['查证状态'] || '未精校',
      });
    } catch {}
  }

  // Generate HTML
  const bookRows = books.map(b => 
    `<tr><td>${escapeHtml(b.title)}</td><td>${escapeHtml(b.author)}</td>` +
    `<td>${escapeHtml(b.version)}</td><td>${b.sourceLink ? '<a href="' + escapeHtml(b.sourceLink) + '">' + escapeHtml(b.source).slice(0, 60) + '…</a>' : escapeHtml(b.source)}</td>` +
    `<td>${escapeHtml(b.grade)}</td></tr>`
  ).join('\n');

  const html = `<!DOCTYPE html>
<html lang="zh-CN">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>来源与版权 · Xael</title>
<style>
body{font-family:system-ui,sans-serif;background:#0a0d12;color:#e9edf4;margin:0;padding:2rem;max-width:800px;margin-inline:auto}
h1{font-size:1.5rem;border-bottom:1px solid #333;padding-bottom:.5rem}
h2{font-size:1.1rem;margin-top:2rem;color:#a0b0c0}
table{width:100%;border-collapse:collapse;font-size:.85rem;margin-top:.5rem}
th,td{text-align:left;padding:4px 8px;border-bottom:1px solid #222}
th{color:#a0b0c0;font-weight:normal}
a{color:#8ab4f8;text-decoration:none}
.fine{font-size:.75rem;color:#666;margin-top:2rem;line-height:1.6}
</style>
</head>
<body>
<h1>来源与版权</h1>

<h2>五层许可表</h2>
<table>
<tr><th>层</th><th>内容</th><th>许可</th></tr>
<tr><td>内核</td><td><code>src/core</code>, <code>src/shared</code></td><td>MIT</td></tr>
<tr><td>外壳</td><td><code>src/app.js</code>, <code>src/ui</code></td><td>MIT</td></tr>
<tr><td>底本原文</td><td><code>refs-texts/</code> 正文</td><td>公有领域（逐部判定）</td></tr>
<tr><td>校勘与重排</td><td>标点、分段、校勘记、重排格式</td><td>星玖工作室保留</td></tr>
<tr><td>算法新编</td><td>v1.1.0 新增规则与样例</td><td>随全仓 MIT</td></tr>
</table>

<h2>全库书目表（${books.length} 部）</h2>
<table><tr><th>书名</th><th>朝代作者</th><th>版本</th><th>来源</th><th>校勘等级</th></tr>
${bookRows}
</table>

<h2>重排规则摘要</h2>
<p>每部底本经 <code>tools/retype-all.mjs</code> 统一重排：标题三级齐备（# 卷 / ## 篇 / ### 章）、逐句分段、无点本补入机器句读（按虚词/干支/表册线索），缺字统一为 <code>□</code>。重排仅加标点与换行，不改一字、不删一字、不换序。</p>

<p class="fine">玄玖灵犀 Xael 只做学术研究与历算复现，措辞不涉及算命；功能不因此删减。所有数据在本地处理，不联网运算、不调第三方 API、不上传生辰。</p>
</body>
</html>`;

  const out = join(ROOT, 'public', 'sources.html');
  writeFileSync(out, html, 'utf8');
  console.log(`[gen-sources] 生成 ${out}（${books.length} 部）`);
}

if (process.argv[1].includes('gen-sources')) { main(); }
