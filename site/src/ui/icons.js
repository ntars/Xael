/* 图标：按 lucide 图形语义手写的静态路径，运行时零依赖、零请求。
 * 与历算文献官网的 ic() 接口一致，报头与轨道里同一枚图形永远画得一模一样。 */
const PATH = {
  study: ['M16 3a2 2 0 0 0-2 2v6.5a1 1 0 0 0 2 0V7h1a2 2 0 0 0 2-2V5a2 2 0 0 0-2-2h-1Z', 'M8 3a2 2 0 0 0-2 2v6.5a1 1 0 0 0 2 0V7h1a2 2 0 0 0 2-2V5a2 2 0 0 0-2-2H8Z', 'M12 3v18', 'M8 15c-3 0-5 1.5-5 3.5 0 .8.7 1.5 1.5 1.5h4', 'M16 15c3 0 5 1.5 5 3.5 0 .8-.7 1.5-1.5 1.5h-4'],
  library: ['M4 19.5A2.5 2.5 0 0 1 6.5 17H20', 'M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2Z', 'M9 7h7'],
  reader: ['M4 19.5A2.5 2.5 0 0 1 6.5 17H20', 'M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2Z', 'M8 7h8M8 11h8M8 15h5'],
  algo: ['M4 19V9M10 19V5M16 19v-7M22 19H2', 'M4 6h4M2 12h4'],
  calendar: ['M2 12h20', 'M12 2a10 10 0 1 0 10 10', 'M12 2a10 10 0 0 0-10 10', 'M12 2v20'],
  evidence: ['M12 3v18', 'M5 7h14M7 7l-4 6h8L7 7ZM17 7l-4 6h8l-4-6Z', 'M5 17h14'],
  about: ['M12 22a10 10 0 1 0 0-20 10 10 0 0 0 0 20Z', 'M12 16v-4M12 8h.01'],
  back: ['m15 18-6-6 6-6'],
  next: ['m9 18 6-6-6-6'],
  run: ['m5 3 14 9-14 9V3Z'],
  reset: ['M3 12a9 9 0 1 0 3-6.7L3 8', 'M3 3v5h5'],
  search: ['M11 19a8 8 0 1 0 0-16 8 8 0 0 0 0 16Z', 'm21 21-4.3-4.3'],
  layers: ['m12 2 9 5-9 5-9-5 9-5Z', 'm3 12 9 5 9-5', 'm3 17 9 5 9-5'],
  compass: ['M12 22a10 10 0 1 0 0-20 10 10 0 0 0 0 20Z', 'm16 8-2 6-6 2 2-6 6-2Z'],
  table: ['M3 3h18v18H3z', 'M3 9h18M3 15h18M9 3v18'],
  spark: ['M12 3v4M12 17v4M3 12h4M17 12h4M6 6l3 3M15 15l3 3M18 6l-3 3M9 15l-3 3'],
};

export const GLYPH = {
  study: PATH.study, library: PATH.library, reader: PATH.reader, algo: PATH.algo,
  calendar: PATH.calendar, evidence: PATH.evidence, about: PATH.about,
};
export const ICON = {
  back: PATH.back, next: PATH.next, run: PATH.run, reset: PATH.reset,
  search: PATH.search, layers: PATH.layers, compass: PATH.compass, table: PATH.table, spark: PATH.spark,
};

const q = (v) => String(v).replace(/"/g, '&quot;');

/** 静态路径 → 内联 SVG 标记 */
export function ic(node, { size = 20, sw = 1.75, cls = '', label = '' } = {}) {
  if (!node) return '';
  const inner = node.map((d) => `<path d="${q(d)}"/>`).join('');
  const name = label ? ` role="img" aria-label="${q(label)}"` : ' aria-hidden="true"';
  return `<svg class="ic ${cls}" viewBox="0 0 24 24" width="${size}" height="${size}" fill="none"`
    + ` stroke="currentColor" stroke-width="${sw}" stroke-linecap="round" stroke-linejoin="round"${name}>${inner}</svg>`;
}
