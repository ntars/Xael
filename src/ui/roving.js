/* 一列同类项只占一个 Tab 落点。
 * 22 条规则、25 面盘、17 道环，若每项都是独立焦点，键盘用户要在 Tab 里把它们全走一遍才出得去；
 * roving tabindex 的做法是整列只留一个落点，进列之后改用方向键走位，Home/End 到首尾，
 * Tab 仍然直接出列——不设键盘陷阱。落点取 aria-current 那一项，没有则取第一项。 */
export function roving(root, sel) {
  const items = () => [...root.querySelectorAll(sel)];
  const mark = (active) => {
    for (const el of items()) el.tabIndex = el === active ? 0 : -1;
  };
  /* 重绘会造出新节点：它们默认都在 Tab 上，paint 之后要重新归位。 */
  const refresh = () => {
    const list = items();
    if (!list.length) return;
    mark(list.includes(document.activeElement) ? document.activeElement
      : list.find((el) => el.getAttribute('aria-current')) || list[0]);
  };
  const onKey = (ev) => {
    const list = items();
    const at = list.indexOf(ev.target);
    if (at < 0) return;
    const n = list.length;
    const step = ev.key === 'ArrowRight' || ev.key === 'ArrowDown' ? 1
      : ev.key === 'ArrowLeft' || ev.key === 'ArrowUp' ? -1
        : ev.key === 'Home' ? -at : ev.key === 'End' ? n - 1 - at : null;
    if (step === null) return;
    ev.preventDefault();
    const to = list[(at + step + n) % n];
    mark(to);
    to.focus();
  };
  /* 用鼠标或触摸直接点到某一项时，也要把落点换过去，否则下次 Tab 进来还是旧的那项。 */
  const onFocusIn = (ev) => {
    if (items().includes(ev.target)) mark(ev.target);
  };
  root.addEventListener('keydown', onKey);
  root.addEventListener('focusin', onFocusIn);
  refresh();
  return { refresh, stop: () => { root.removeEventListener('keydown', onKey); root.removeEventListener('focusin', onFocusIn); } };
}
