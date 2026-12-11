/* 构建期：把 docs/site/ 下的三篇用户文档（手册/FAQ/故障排查）转成静态 HTML 片段，
 * 写到 public/docs/。Vite 原样拷进 dist/，gen-sw 自动扫进预缓存——断网也能读，
 * 补上「离线态无正文可读」的缺口（D-03）。
 * 零依赖：只支持本仓库文档用到的最小 markdown 子集（标题、段落、无序/有序列表、表格、粗体、行内代码、链接）。
 * 正文从 md 转，不改字；只加 HTML 结构。 */
import { readFileSync, writeFileSync, mkdirSync, readdirSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const SRC = join(ROOT, 'docs', 'site');
const OUT = join(ROOT, 'public', 'docs');
mkdirSync(OUT, { recursive: true });

const esc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
/* 行内：先转义，再还粗体/行内代码/链接（顺序保证嵌套正确） */
function inline(s) {
  let t = esc(s);
  t = t.replace(/`([^`]+)`/g, '<code>$1</code>');
  t = t.replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>');
  t = t.replace(/\[([^\]]+)\]\(([^)\s]+)\)/g, (m, txt, href) => {
    const safe = /^(https?:|\/|#|\.\/)/.test(href) ? href : '#';
    const ext = /^https?:/.test(safe);
    return `<a href="${safe}"${ext ? ' target="_blank" rel="noreferrer"' : ''}>${txt}</a>`;
  });
  return t;
}

/* 逐块转：标题 / 表格 / 列表 / 段落。够本仓库三篇用。 */
function mdToHtml(md) {
  const lines = md.replace(/\r\n/g, '\n').split('\n');
  const out = [];
  let i = 0;
  const openTag = (t) => { out.push(`<${t}>`); out.push(`</${t}>`); };
  while (i < lines.length) {
    const ln = lines[i];
    if (!ln.trim()) { i++; continue; }
    // 表格：| a | b |
    if (/^\|/.test(ln) && lines[i + 1] && /^\|[\s:|-]+\|/.test(lines[i + 1].trim())) {
      const head = ln.split('|').map((c) => c.trim()).filter((c) => c !== '');
      i += 2; // 跳表头 + 分隔行
      const rows = [];
      while (i < lines.length && /^\|/.test(lines[i])) {
        rows.push(lines[i].split('|').map((c) => c.trim()).filter((c) => c !== ''));
        i++;
      }
      let html = '<div class="tbl-wrap"><table><thead><tr>';
      head.forEach((c) => { html += `<th>${inline(c)}</th>`; });
      html += '</tr></thead><tbody>';
      rows.forEach((r) => { html += '<tr>'; head.forEach((_, c) => { html += `<td>${inline(r[c] ?? '')}</td>`; }); html += '</tr>'; });
      html += '</tbody></table></div>';
      out.push(html);
      continue;
    }
    // 标题 #/##/###
    const h = ln.match(/^(#{1,4})\s+(.*)$/);
    if (h) { const l = h[1].length; out.push(`<h${l}>${inline(h[2])}</h${l}>`); i++; continue; }
    // 引用块 >
    if (/^>\s?/.test(ln)) {
      const items = [];
      while (i < lines.length && /^>\s?/.test(lines[i])) { items.push(inline(lines[i].replace(/^>\s?/, ''))); i++; }
      out.push(`<blockquote>${items.join('<br>')}</blockquote>`);
      continue;
    }
    // 无序列表
    if (/^[-*]\s+/.test(ln)) {
      const items = [];
      while (i < lines.length && /^[-*]\s+/.test(lines[i])) { items.push(`<li>${inline(lines[i].replace(/^[-*]\s+/, ''))}</li>`); i++; }
      out.push(`<ul>${items.join('')}</ul>`);
      continue;
    }
    // 有序列表
    if (/^\d+\.\s+/.test(ln)) {
      const items = [];
      while (i < lines.length && /^\d+\.\s+/.test(lines[i])) { items.push(`<li>${inline(lines[i].replace(/^\d+\.\s+/, ''))}</li>`); i++; }
      out.push(`<ol>${items.join('')}</ol>`);
      continue;
    }
    // 普通段落（合并连续非空行）
    const para = [ln];
    i++;
    while (i < lines.length && lines[i].trim() && !/^(#{1,4}\s|\||[-*]\s|\d+\.\s)/.test(lines[i])) { para.push(lines[i]); i++; }
    out.push(`<p>${inline(para.join(' '))}</p>`);
  }
  return out.join('\n');
}

/* 三页互切导航 + 返回应用：独立静态页（仿 sources.html 模式），不进 app.js 主包，
 * 只进 dist/ 被 gen-sw 预缓存 → 断网可读，且首屏体积零成本（守 D-04 预算）。 */
const PAGES = [['manual', '使用手册'], ['faq', '常见问题'], ['troubleshoot', '故障排查'], ['perf', '性能与离线']];
const backHref = (cur) => cur === 'manual' ? './' : `./docs/${cur}.html`;

let n = 0;
for (const f of readdirSync(SRC).filter((f) => f.endsWith('.md'))) {
  const base = f.replace(/\.md$/, '');
  const md = readFileSync(join(SRC, f), 'utf8');
  const title = (md.match(/^#\s+(.*)$/m) || [ '', base ])[1].trim();
  const nav = PAGES.map(([k, label]) => {
    const on = k === base;
    return `<a href="./docs/${k}.html" class="t${on ? ' on' : ''}"${on ? ' aria-current="page"' : ''}>${esc(label)}</a>`;
  }).join('');
  const html = `<!doctype html><html lang="zh"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${esc(title)} · 夜刻</title>
<style>
:root{--bg:#0a0d12;--fg:#e9edf4;--mut:#8b94a3;--ln:#20262e;--ac:#c9a24b}
*{box-sizing:border-box}body{margin:0;background:var(--bg);color:var(--fg);font-family:Georgia,'Songti SC','SimSun',serif;line-height:1.85}
.top{max-width:46rem;margin-inline:auto;padding:1rem 1.25rem 0;display:flex;align-items:center;gap:1.2rem;border-bottom:1px solid var(--ln)}
.back{color:var(--mut);text-decoration:none;font-size:.92rem}.back:hover{color:var(--fg)}
.tabs{display:flex;gap:1rem;margin-left:auto}.tabs a{color:var(--mut);text-decoration:none;font-size:.95rem;position:relative;padding-bottom:1rem}
.tabs a.on{color:var(--fg)}.tabs a.on::after{content:"";position:absolute;left:0;right:0;bottom:-1px;height:1px;background:var(--ac)}
.tabs a:hover{color:var(--fg)}
.wrap{max-width:46rem;margin-inline:auto;padding:2rem 1.25rem}
h1{font-size:1.7rem;font-weight:600;letter-spacing:.02em;border-bottom:1px solid var(--ln);padding-bottom:.6rem;margin:0 0 1.4rem}
h2{font-size:1.2rem;margin:2rem 0 .8rem;font-weight:600}h3{font-size:1.05rem;margin:1.4rem 0 .6rem}
p{margin:0 0 1rem;color:var(--fg)}a{color:var(--ac);text-underline-offset:2px}code{font-family:ui-monospace,'SF Mono',Menlo,monospace;font-size:.88em;background:#12161d;padding:.1em .35em;border-radius:3px}
ul,ol{padding-left:1.4rem;margin:0 0 1rem}li{margin:.3rem 0}.tbl-wrap{overflow-x:auto;margin:0 0 1.2rem}
table{border-collapse:collapse;width:100%;font-size:.92rem}th,td{border:1px solid var(--ln);padding:.5rem .7rem;text-align:left}th{background:#10141b;font-weight:600}
blockquote{margin:0 0 1.2rem;padding:.4rem 1rem;border-left:2px solid var(--ac);color:var(--mut);font-size:.95rem}
</style></head><body>
<nav class="top"><a class="back" href="./">← 返回应用</a><div class="tabs">${nav}</div></nav>
<div class="wrap"><article>${mdToHtml(md)}</article></div>
</body></html>`;
  writeFileSync(join(OUT, base + '.html'), html, 'utf8');
  n++;
}
console.log(`[build-docs] 转 ${n} 篇用户文档 → public/docs/（手册/FAQ/故障排查，进 dist 即被 gen-sw 预缓存）`);
