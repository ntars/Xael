#!/usr/bin/env node
/* 图标栅格出图：改过 public/*.svg 的图形比例后运行 `node scripts/gen-icons.mjs`。
 * 比例规则（图形高 / 所在遮幅边长）：macOS 栅格 70%（824 圆角方形，半径 185 不吃笔画）、
 * 满幅圆角方形（标签页 / 站内记号）72%、iOS 主屏 66%（系统再套一层连续圆角）、
 * maskable 受 80% 安全圆约束（对角半径 ≤205/512）。
 * 位图一律出浅色版：平台不会让应用图标随系统深浅色重绘，反相只发生在 SVG 两用版里。 */
import { execFileSync } from 'node:child_process';
import { mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const CHROME = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const tmp = join(root, '.icons-tmp');

const JOBS = [
  { svg: 'xael-appicon-1024.svg', out: 'xael-appicon-512.png', size: 512, alpha: true },
  { svg: 'xael-ios-1024.svg', out: 'apple-touch-icon.png', size: 180, alpha: false },
  { svg: 'favicon.svg', out: 'favicon-32.png', size: 32, alpha: true },
  { svg: 'favicon.svg', out: 'favicon-16.png', size: 16, alpha: true },
  { svg: 'xael-maskable-1024.svg', out: 'xael-maskable-512.png', size: 512, alpha: false },
];

/* 位图恒出浅色版：本机若处于深色模式，无查询的 media 会跟着反相，出图就不可复现。
 * 因此先剥掉 SVG 里的 prefers-color-scheme 块（含嵌套花括号），再截图。 */
function flatten(svg) {
  let out = '', i = 0;
  for (;;) {
    const start = svg.indexOf('@media', i);
    if (start < 0) { out += svg.slice(i); break; }
    const brace = svg.indexOf('{', start);
    out += svg.slice(i, start);
    let depth = 1, j = brace + 1;
    while (j < svg.length && depth) {
      if (svg[j] === '{') depth++;
      else if (svg[j] === '}') depth--;
      j++;
    }
    i = j;
  }
  return out;
}

const page = (src, size) => `<!doctype html><meta charset="utf-8">
<style>html,body{margin:0;padding:0}img{display:block;width:${size}px;height:${size}px}</style>
<img src="${src}" alt="">`;

rmSync(tmp, { recursive: true, force: true });
mkdirSync(tmp, { recursive: true });
try {
  for (const job of JOBS) {
    const src = join(tmp, job.svg);
    writeFileSync(src, flatten(readFileSync(resolve(root, 'public', job.svg), 'utf8')));
    const html = join(tmp, `${job.out}.html`);
    writeFileSync(html, page(src, job.size));
    execFileSync(CHROME, [
      '--headless=new', '--disable-gpu', '--hide-scrollbars', '--force-device-scale-factor=1',
      `--default-background-color=${job.alpha ? '00000000' : 'ffffffff'}`,
      `--window-size=${job.size},${job.size}`,
      `--user-data-dir=${join(tmp, 'profile')}`,
      `--screenshot=${resolve(root, 'public', job.out)}`,
      `file://${html}`,
    ], { stdio: ['ignore', 'ignore', 'inherit'] });
    console.log(`${job.out}  ${job.size}x${job.size}  <- ${job.svg}`);
  }
} finally {
  rmSync(tmp, { recursive: true, force: true });
}
