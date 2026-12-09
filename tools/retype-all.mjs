#!/usr/bin/env node
/**
 * tools/retype-all.mjs —— 统一重排脚本（§29）
 * 
 * 干什么：遍历 SOURCES.json 中状态为 "ready" 的全部条目，
 *   调用 retype.mjs 对每部底本执行统一重排（标题/目录/正文三级齐备）。
 * 
 * 用法：
 *   node tools/retype-all.mjs --report              只体检，不写文件
 *   node tools/retype-all.mjs --all                  重排全部 ready 条目
 *   node tools/retype-all.mjs --book=星历考原        重排单部
 * 
 * 幂等：脚本认出自家生成的头部标记即跳过，重复跑不会二次重排。
 * 要重来：先 git checkout -- refs-texts 恢复原始状态，再跑。
 */

import { readFileSync, readdirSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const SRC = join(ROOT, 'refs-texts');

function main() {
  const args = process.argv.slice(2);
  const opt = (k) => { const i = args.indexOf('--' + k); return i >= 0 ? (args[i+1] || true) : undefined; };
  
  // Load SOURCES.json
  let sources = {};
  try {
    sources = JSON.parse(readFileSync(join(ROOT, 'SOURCES.json'), 'utf8'));
  } catch { console.error('× SOURCES.json 不存在或格式错误'); process.exit(1); }
  
  const ready = Object.entries(sources).filter(([,v]) => v.状态 === 'ready');
  if (opt('report')) {
    console.log('[retype-all] 体检模式：');
    for (const [name, meta] of ready) {
      const f = join(SRC, name + '.md');
      let exists = false; try { readFileSync(f); exists = true; } catch {}
      console.log(`  ${exists ? '✓' : '✗'} ${name} — 状态: ${meta.查证状态 || '待核实'}`);
    }
    console.log(`总计 ${ready.length} 部 ready，${Object.keys(sources).length - ready.length} 部待核实`);
    return;
  }
  
  // Import retype.mjs dynamically (it exports main)
  const { default: retypeMain } = await import('./retype.mjs');
  
  let picked = [];
  for (const [name, meta] of ready) {
    const f = join(SRC, name + '.md');
    try { readFileSync(f); } catch { continue; } // skip missing files
    
    if (opt('book')) {
      if (name === opt('book') || name.includes(opt('book'))) {
        picked.push(f);
      }
    } else {
      picked.push(f);
    }
  }
  
  if (picked.length === 0) { console.log('[retype-all] 无条目可处理'); return; }
  
  // Call retype.mjs main for each file
  const origArgv = process.argv.slice(2);
  for (const f of picked) {
    const bookName = f.split('/').pop().replace(/\.md$/, '');
    process.argv = ['node', 'retype.mjs', '--book=' + bookName];
    try { retypeMain(); } catch (e) { console.error(`× ${bookName}: ${e.message}`); }
  }
  
  process.argv = origArgv;
  console.log(`[retype-all] 完成 ${picked.length} 部`);
}

if (process.argv[1].includes('retype-all')) { main(); }
