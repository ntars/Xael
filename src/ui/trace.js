/* 溯源之路：一条白线把「引擎当场算出的量」与「算法指认的原文」连起来。
 *
 * 端点一律取视口坐标，覆盖层是 position:fixed——所以起点在跳转前那一屏、终点在跳转后那一屏，
 * 线照样连得上：用户的视线从哪里离开，线就从哪里起笔。
 * 时长与缓动不写死在这里，从 :root 的 --t-4 / --e-thread 读，界面与动效同一份取值。
 * prefers-reduced-motion 下不画线，跳转与高亮照常发生（线只是说明，不是承载信息）。 */
const NS = 'http://www.w3.org/2000/svg';
let layer = null;

const num = (v, fb) => { const n = parseFloat(v); return Number.isFinite(n) ? n : fb; };

export function centerOf(el) {
  const r = el.getBoundingClientRect();
  return { x: r.left + r.width / 2, y: r.top + r.height / 2 };
}
/* 落点取段落左缘的白规则线处：线收尾的那一竖，就是原文自己身上标出的引用位 */
export function landOf(el) {
  const r = el.getBoundingClientRect();
  return { x: Math.max(8, r.left + 6), y: r.top + Math.min(r.height / 2, 44) };
}

function ensureLayer() {
  if (layer && layer.isConnected) return layer;
  layer = document.createElementNS(NS, 'svg');
  layer.setAttribute('class', 'x-thread');
  layer.setAttribute('aria-hidden', 'true');
  layer.setAttribute('focusable', 'false');
  document.body.appendChild(layer);
  return layer;
}

/** 从 from 点画到 to 点；线走到位后调用 onLand（落点高亮接在它后面，读起来才是「走到那里、点亮那里」）。 */
export function trace(from, to, { onLand } = {}) {
  if (!from || !to || matchMedia('(prefers-reduced-motion:reduce)').matches) { if (onLand) onLand(); return false; }
  /* 两端都必须在当前视口内：起点在屏外（程序触发的点击、键盘跳转）就只跳转，
     一条从屏幕外飞进来的线说明不了任何关系，那是动效在自说自话。 */
  const vis = (pt) => pt.x >= 0 && pt.y >= 0 && pt.x <= innerWidth && pt.y <= innerHeight;
  if (!vis(from) || !vis(to)) { if (onLand) onLand(); return false; }
  const cs = getComputedStyle(document.documentElement);
  const dur = num(cs.getPropertyValue('--t-4'), 560);
  const ease = (cs.getPropertyValue('--e-thread') || 'ease-out').trim();
  const svg = ensureLayer();

  const dx = to.x - from.x, dy = to.y - from.y, dist = Math.hypot(dx, dy) || 1;
  const bow = Math.min(72, dist * 0.17);
  const cx = (from.x + to.x) / 2 - (dy / dist) * bow;
  const cy = (from.y + to.y) / 2 + (dx / dist) * bow;
  const path = document.createElementNS(NS, 'path');
  path.setAttribute('d', `M${from.x.toFixed(1)} ${from.y.toFixed(1)} Q${cx.toFixed(1)} ${cy.toFixed(1)} ${to.x.toFixed(1)} ${to.y.toFixed(1)}`);
  svg.appendChild(path);

  /* 准星：线到即落，两笔发丝交在引用位上 */
  const mark = document.createElementNS(NS, 'g');
  mark.setAttribute('class', 'x-mark');
  for (const [x1, y1, x2, y2] of [[to.x - 6, to.y, to.x + 6, to.y], [to.x, to.y - 6, to.x, to.y + 6]]) {
    const l = document.createElementNS(NS, 'line');
    l.setAttribute('x1', x1.toFixed(1)); l.setAttribute('y1', y1.toFixed(1));
    l.setAttribute('x2', x2.toFixed(1)); l.setAttribute('y2', y2.toFixed(1));
    mark.appendChild(l);
  }
  svg.appendChild(mark);
  mark.animate([{ opacity: 0, transform: 'scale(.4)' }, { opacity: 1, transform: 'scale(1)' }],
    { duration: num(cs.getPropertyValue('--t-2'), 200), delay: Math.round(dur * 0.82), easing: ease, fill: 'backwards' });

  const len = path.getTotalLength();
  const draw = path.animate([{ strokeDashoffset: len }, { strokeDashoffset: 0 }], { duration: dur, easing: ease, fill: 'backwards' });
  path.style.strokeDasharray = String(len);
  draw.onfinish = () => {
    if (onLand) onLand();
    for (const el of [path, mark]) {
      el.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 260, delay: 420, easing: 'linear', fill: 'forwards' })
        .onfinish = () => {
          el.remove();
          if (!svg.childNodes.length) { svg.remove(); layer = null; }
        };
    }
  };
  return true;
}


/** 元素到元素；任一端不在屏幕上（已被路由换掉、或在视口外）就不画，跳转照常。 */
export function traceEls(fromEl, toEl, opts = {}) {
  if (!fromEl || !toEl) { if (opts.onLand) opts.onLand(); return false; }
  const a = centerOf(fromEl), b = opts.land === 'center' ? centerOf(toEl) : landOf(toEl);
  return trace(a, b, opts);
}
