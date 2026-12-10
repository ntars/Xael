#!/usr/bin/env node
/**
 * tools/check-algo.mjs —— 算法反推一致性检查（§26.6）
 * 
 * 干什么：每批入库后跑一次，确保新增算法与底本、样例、证据的一致性。
 * 
 * 用法：
 *   node tools/check-algo.mjs --require-quote      期望 0 例外（D 档另计）
 *   node tools/check-algo.mjs --book-exists        期望 0 缺失
 *   node tools/check-algo.mjs --sample-baseline    期望 白玖玖/20050609/子/女 全命中
 *   node tools/check-algo.mjs --grade-enum         期望 0 越界
 *   node tools/check-algo.mjs --all                  全部检查
 */

import { readFileSync, readdirSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const CORE = join(ROOT, 'src/core');

function main() {
  const args = process.argv.slice(2);
  const mode = (() => {
    for (const m of ['--require-quote','--book-exists','--sample-baseline','--grade-enum']) {
      if (args.includes(m)) return m.slice(2);
    }
    return args.includes('--all') ? 'all' : null;
  })();

  if (!mode) { console.log('[check-algo] 用法：--require-quote | --book-exists | --sample-baseline | --grade-enum | --all'); return; }

  // Scan core for algorithm directories (each with index.js + sample.json)
  const dirs = readdirSync(CORE).filter(d => {
    try { return readFileSync(join(CORE, d, 'index.js')).toString().includes('export'); } catch { return false; }
  });

  /* §26.7：「待反推」是允许状态，但空壳不是实质算法，不能靠注释里的「原句」二字蒙过检查。
   * 判据：显式标注待反推/TODO，且 export 的对象体剔掉注释后为空。 */
  function isStub(content) {
    if (!/待反推|TODO/.test(content)) return false;
    const m = content.match(/export\s+(?:const|let|var)\s+\w+\s*=\s*\{([\s\S]*?)\};/);
    if (!m) return false;
    const body = m[1].replace(/\/\*[\s\S]*?\*\//g, '').replace(/\/\/[^\n]*/g, '').trim();
    return body === '';
  }

  let pass = 0, fail = 0; const rows = [];
  let realCount = 0, stubCount = 0;
  function record(name, ok, detail) {
    rows.push({ name, ok, detail });
    if (ok) pass++; else fail++;
    console.log(`${ok ? '✓' : '✗'} ${name}${detail ? ' — ' + detail : ''}`);
  }

  for (const dir of dirs) {
    const indexPath = join(CORE, dir, 'index.js');
    let content; try { content = readFileSync(indexPath, 'utf8'); } catch { continue; }

    if (isStub(content)) {
      stubCount++;
      record(`算法 ${dir} 待反推（§26.7，不计入 A/B 级）`, true, '空壳，未实现算法');
      continue;
    }
    realCount++;
    
    // --require-quote: 每条算法必须有原句（D 档除外）
    if (mode === 'require-quote' || mode === 'all') {
      const hasQuote = content.includes('原句') || content.match(/[""「『].{10,}[""」』]/);
      const isD = content.includes('证据档：D') || content.includes('grade: "D"');
      record(`算法 ${dir} 有原句`, hasQuote || isD, (hasQuote ? '有' : (isD ? 'D 档豁免' : '缺原句')));
    }

    // --book-exists: 引文里的书名必须在总目里
    if (mode === 'book-exists' || mode === 'all') {
      try {
        const books = JSON.parse(readFileSync(join(ROOT, 'public/data/books.json'), 'utf8'));
        const bookIds = Array.isArray(books) ? books.map(b => b.id) : (books.books || []).map(b => b.id);
        const refs = content.match(/《[^》]+》/g) || [];
        let allExist = true; const missing = [];
        for (const ref of refs) {
          // Check if this book is in the total catalog
          const found = books.find(b => b.title && b.title.includes(ref.replace(/《|》/g, '')));
          if (!found) { allExist = false; missing.push(ref); }
        }
        record(`算法 ${dir} 引文书名在总目`, allExist || refs.length === 0, missing.length ? `缺失：${missing.join(', ')}` : '全部存在');
      } catch { record(`算法 ${dir} 引文书名在总目`, false, 'books.json 不可读'); }
    }

    // --sample-baseline: 样例必须挂到固定基准 白玖玖/20050609/子/女
    if (mode === 'sample-baseline' || mode === 'all') {
      try {
        const samplePath = join(CORE, dir, 'sample.json');
        const sample = JSON.parse(readFileSync(samplePath, 'utf8'));
        const hasBaseline = (sample.input && sample.input.date === '2005-06-09' 
          && sample.input.hour === '子' && (sample.input.sex === '女'));
        record(`算法 ${dir} 样例挂基准`, hasBaseline, 
          (hasBaseline ? '2005-06-09/子/女' : `输入: ${JSON.stringify(sample.input || {})}`));
      } catch { record(`算法 ${dir} 样例挂基准`, false, 'sample.json 不可读或缺失'); }
    }

    // --grade-enum: 输出中的证据档只允许 A/B/C/D
    if (mode === 'grade-enum' || mode === 'all') {
      const grades = content.match(/["']([A-Da-d])["']/g) || [];
      const valid = grades.every(g => /^[A-Da-d]$/.test(g));
      record(`算法 ${dir} 证据档等级合法`, valid, 
        (valid ? 'A/B/C/D' : `越界: ${grades.join(', ')}`));
    }
  }

  console.log(`\n合计：通过 ${pass} 项，失败 ${fail} 项｜实质算法 ${realCount} 条，待反推空壳 ${stubCount} 条`);
  process.exit(fail ? 1 : 0);
}

if (process.argv[1].includes('check-algo')) { main(); }
