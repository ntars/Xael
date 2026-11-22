/* 中宫太极八卦：封面仪表之心与阵盘之心共用一手，两处只换尺寸，不换画法。
 *
 * 两仪用分层作图，不用弧线碰运气：白盘为底，右半着墨，上加一小墨盘、下压一小白盘，
 *   S 界自成；两点鱼眼一白一墨，正合黑中有白、白中有黑。
 * 八卦爻画取内核 hexagrams 表，方位取底本引邵子「干南坤北离东坎西」之先天之学，
 *   与阵盘第二环同一手数据，不另立一说。卦位随盘之定轴，不随时刻而转。
 * 只转两仪：零位在正上，故一度与白针同一读法——调用方给针之所指，墨仪之首即向其处。
 * 全组不吃指针：点中心仍算点天池一环，事在调用方的 hit 上。 */
import { BAGUA } from '../../core/common/hexagrams.js';
import { BAGUA_FANG } from './pan-data.js';

const RAD = Math.PI / 180;
const f2 = (n) => n.toFixed(2);
/* 零度在正上方，顺时针（与阵盘、仪表同规） */
const pt = (cx, cy, r, deg) => [cx + r * Math.sin(deg * RAD), cy - r * Math.cos(deg * RAD)];

function yaoRing(cx, cy, r0, step, len) {
  const a = [];
  for (const n of Object.keys(BAGUA_FANG)) {
    const deg = BAGUA_FANG[n].deg;
    BAGUA[n].爻.forEach((b, i) => {
      const r = r0 + i * step, half = (len / 2) / r / RAD;
      if (b) {
        const [x0, y0] = pt(cx, cy, r, deg - half), [x1, y1] = pt(cx, cy, r, deg + half);
        a.push(`<line class="tj-ya" x1="${f2(x0)}" y1="${f2(y0)}" x2="${f2(x1)}" y2="${f2(y1)}"/>`);
      } else {
        const g = half * 0.32;
        for (const [d0, d1] of [[deg - half, deg - g], [deg + g, deg + half]]) {
          const [x0, y0] = pt(cx, cy, r, d0), [x1, y1] = pt(cx, cy, r, d1);
          a.push(`<line class="tj-ya" x1="${f2(x0)}" y1="${f2(y0)}" x2="${f2(x1)}" y2="${f2(y1)}"/>`);
        }
      }
    });
  }
  return a.join('');
}

/** 太极八卦一组。r 为两仪半径；给了 yao0 才画外圈八卦。deg 为针之所指。 */
export function taiji({ cx, cy, r, yao0 = 0, yaoStep = 0, yaoLen = 0, deg = 0 }) {
  const half = r / 2, eye = r * 0.17;
  const fish = [
    `<circle class="tj-w" cx="${f2(cx)}" cy="${f2(cy)}" r="${f2(r)}"/>`,
    `<path class="tj-d" d="M${f2(cx)} ${f2(cy - r)}A${f2(r)} ${f2(r)} 0 0 1 ${f2(cx)} ${f2(cy + r)}Z"/>`,
    `<circle class="tj-d" cx="${f2(cx)}" cy="${f2(cy - half)}" r="${f2(half)}"/>`,
    `<circle class="tj-w" cx="${f2(cx)}" cy="${f2(cy + half)}" r="${f2(half)}"/>`,
    `<circle class="tj-e tj-e-w" cx="${f2(cx)}" cy="${f2(cy - half)}" r="${f2(eye)}"/>`,
    `<circle class="tj-e tj-e-d" cx="${f2(cx)}" cy="${f2(cy + half)}" r="${f2(eye)}"/>`,
    `<circle class="tj-o" cx="${f2(cx)}" cy="${f2(cy)}" r="${f2(r)}"/>`,
  ].join('');
  return `<g class="tj" style="--tj-ox:${f2(cx)}px;--tj-oy:${f2(cy)}px;--to:${f2(deg)}deg">`
    + `<g class="tj-turn">${fish}</g>`
    + (yao0 ? `<g class="tj-gua">${yaoRing(cx, cy, yao0, yaoStep, yaoLen)}</g>` : '')
    + '</g>';
}
