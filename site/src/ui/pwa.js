/* PWA 外壳：注册离线 SW，并把「可安装 / 已缓存 / 有新版本」三态如实报给界面。
 * 计算与数据本来就全在本地包内，SW 只是让首屏与 22 部底本断网可开；不新增任何第三方请求。 */

const HINT_OFF = 'xael.ios-hint-off';
const standalone = () => matchMedia('(display-mode: standalone)').matches || window.navigator.standalone === true;
const canRegister = 'serviceWorker' in navigator
  && (location.protocol === 'https:' || ['localhost', '127.0.0.1'].includes(location.hostname));

export function initPwa() {
  /* 页脚里的状态条槽位在 index.html 已预留，此处只填内容：注入时不再改变文档高度 */
  const bar = document.querySelector('.sysbar');
  if (!bar) return;
  document.documentElement.dataset.display = standalone() ? 'standalone' : 'browser';

  const state = el('span', 'chip sys', '');
  const install = el('button', 'btn ghost install', '安装为应用', true);
  const update = el('button', 'chip plain update', '刷新到新版本', true);
  const hint = el('button', 'chip plain ios', 'iOS 请在 Safari 分享菜单中选择添加到主屏幕', true);
  install.hidden = update.hidden = hint.hidden = true;
  bar.append(state, install, update);

  let deferred = null;
  let reg = null;
  let takeOver = false;

  addEventListener('beforeinstallprompt', (e) => { e.preventDefault(); deferred = e; paint(); });
  addEventListener('appinstalled', () => { deferred = null; paint(); });
  addEventListener('online', paint);
  addEventListener('offline', paint);
  /* 只有用户点了「刷新」才接管：正在通读一部底本时，不被新版悄悄打断 */
  navigator.serviceWorker?.addEventListener('controllerchange', () => { if (takeOver) location.reload(); });

  install.onclick = async () => {
    if (!deferred) return;
    deferred.prompt();
    await deferred.userChoice.catch(() => {});
    deferred = null;
    paint();
  };
  update.onclick = () => { takeOver = true; reg?.waiting?.postMessage({ t: 'SKIP' }); };

  if (standalone()) { paint(); return; }
  if (/iPhone|iPad|iPod/.test(navigator.userAgent) && !localStorage.getItem(HINT_OFF)) {
    hint.hidden = false;
    bar.append(hint);
    hint.onclick = () => { localStorage.setItem(HINT_OFF, '1'); hint.remove(); };
  }
  if (!canRegister) { paint(); return; }

  navigator.serviceWorker.register('./sw.js', { scope: './' }).then((r) => {
    reg = r;
    watch(r.waiting);
    r.addEventListener('updatefound', () => watch(r.installing));
    paint();
  }).catch(() => paint());

  function watch(sw) {
    if (!sw) return;
    sw.addEventListener('statechange', () => {
      /* 旧版仍在控制本页、新版只在等待：才提示刷新；首装自动激活时不打扰 */
      update.hidden = !(reg?.waiting && navigator.serviceWorker.controller);
      paint();
    });
  }

  function paint() {
    const offline = !navigator.onLine;
    state.className = 'chip sys' + (offline ? ' off' : '');
    if (!canRegister) { state.textContent = '离线缓存需以 https 地址打开'; return; }
    const cached = !!navigator.serviceWorker?.controller;
    state.textContent = offline
      ? '离线中，可用缓存继续阅读'
      : (cached ? '已缓存，断网可开' : '在线，首次载入后断网可开');
    if (standalone()) { install.hidden = true; hint.hidden = true; return; }
    install.hidden = !deferred;
  }
}

function el(tag, cls, text, isButton) {
  const n = document.createElement(tag);
  n.className = cls;
  if (isButton) n.type = 'button';
  n.textContent = text;
  return n;
}
