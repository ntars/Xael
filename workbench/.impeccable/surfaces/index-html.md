---
version: 1
slug: "index-html"
primary_target: "index.html"
related_targets: []
---

# Surface brief — 历算文献工作台 (workbench)

Mode: Persuade (总览) + Operate (算法台 / 文献馆 / 底本阅读). Route: `#/home`、`#/algo`、`#/books`、`#/read?book=`；旧门牌 study / library / reader / calendar / evidence / about 一律重定向。

## Direction contract

THESIS: 一页夜刻的历书 —— 深墨为底，内核算出的量以第二色朱套印上去。拒绝类目默认的「左侧树 + 右侧文本 + 单一蓝色强调」文献台，也拒绝「被包装成首页的查阅页」：总览是宣传幕，算法台与文献馆才是干活的地方。

OWN-WORLD: 夜底 `#0A0D12`（默认相）与纸地 `#F2F3F5`（可切的那一版）是同一套令牌的两组取值。`朱 #E2593C`（纸色 `#C2402A`）只标记引擎算出来的量与算法指认的原文，永不作为装饰强调；`青 #5FB3C9`（纸色 `#0F5A6E`）专职交互与选中。字族两副分工：宋体（`--f-song`）说文献的话（大字、正文、底本原文、输出全文），系统黑（`--f-ui`）说界面的话（导航、芯片、标签、表头、按钮）。零纹理、零渐变文字、零投影，层级只有底色退档、发丝线与留白；`--r:2px` 一枚走全站，无 pill、无卡内卡。界面文案只用中文规范标点，不出现特殊符号与 emoji（底本原文与书名篇名属原样引述）。

STORY: 来访者 3 秒内确认这是历算文献研究而非占卜服务（护栏带常驻）；看得懂 22 套规则各自依据哪部文献；能给任一规则一个显式历元并当场复算；每条断语能点回原句的就点回去并看到走线，点不动的就说明为什么。主操作：「运行这一规则」。

FIRST VIEWPORT: 报头 = 品牌标识 + 三项导航 + 主题开关；其下护栏带（数字人文研究界面｜面向科技史与古籍文献研究｜结果均为古典文本原样引述｜非占卜服务｜数据全在本地）；首幕左列大字「历算千载 / 字字有据」+ 导语 + 两枚行动 + 诚实小字，右列招牌仪表 `#dial`（24 节气环按真实交节时刻定疏密、内环朔望 30 格、朱针指向现居节气、六格读数全部由内核历算函数算出）。1280×800 内标题与主行动都在折叠线上。首幕之下五幕（真实计数、边界、七类算法长廊、22 部书脊、三档证据与署名）常驻可见，不做滚动门控。

FORM: 夜刻 · 朱墨。招牌动效三件：朱墨套准（墨先落、朱后半拍归位并停在偏心处）、节气环自转与扫弧（`turnto` / `sweep`）、溯源之路（出处起笔画一条朱线连到标亮的原文）。动效令牌四时长三缓动，只动 transform 与 opacity。

FINISH: unreviewed and undocumented is unfinished; this build ends with the gate sweep, DESIGN.md, and the verification evidence in `_scratch/verify.mjs`.

## Finish review — 2026-11-15

Disposition: **ship**. Reviewer: main thread (the `impeccable_finish_reviewer` / `impeccable_documenter` agent types are not registered in this host, so the review and the documentation were performed in-thread against the same inputs).

Evidence reviewed: 13 captures in `.impeccable/review/` — 7 routes at 1440×1100 and 6 routes at a true 390×844 (headless Chrome clamps `--window-size` to 500 CSS px, so the mobile set is rendered inside a 390px iframe and cropped, not scaled).

Detector: `impeccable detect` over all six routes at 1280×800 and 390×844 → 0 findings (was 4: nested-cards ×2, skipped-heading ×3 routes).

Fixes applied this pass, in order of impact:
1. 全站统一为底本同款宋体/明体单一字族（`--f-ui` = `--f-read`），删除 Archivo webfont、`--f-mono` 与 preload；层级改由字重 400/700、micro 正字距与留白承担；标题负字距归零，正文行距 1.65。
2. 卡内不套卡：`.cite` 改为发丝上分隔线、`.mech`/`.excerpt` 改为 2px 左规则线。
3. 标题层级不再跳级（h1→h2→h3），`.out-hd`/`.about` 选择器同步。
4. 历头在 ≤560 改为两栏，首屏不再被四栏堆叠吃掉；`.page-h` 度量由 `26ch` 改 `24em`（宋体下 ch 过窄导致断行）。
5. 定位与边界改两栏网格，长块跨列、块内文字上限 44em。
6. 导语 `strong` 不换行断开；复现台导语压缩至两行。
7. 阅读器回链芯片的兜底标签也走 `neutralize()`（此前直接回落到内核 `shortName`）。

Accepted, not changed: 底本正文里的 `---` 分隔符与「开运/趋吉避凶」等字样属原文照录的研究对象，带未精校与原样引述护栏；改动会与引用锚点偏移争夺同一段字符串，风险大于收益。库外依据书名《奇门遁甲预测学试行教材》为真实出处，按 PRODUCT.md 记录保留。

Documentation: `DESIGN.md`（frontmatter tokens + 8 节）与 `.impeccable/design.json`（schemaVersion 2，21 色含 OKLCH 规范化值与 8 级色阶、8 个可渲染组件片段、motion/breakpoints/measure、narrative 规则）均自已交付产物反推。


## Finish review — 2026-11-15（PWA 与手机端适配）

Disposition: **ship**. Reviewer: main thread（本机仍未注册 `impeccable_finish_reviewer` / `impeccable_documenter` 代理类型，评审与文档在同一输入上就地完成）。

新增能力：`public/manifest.json`（standalone、zh-CN、三枚快捷方式、any + maskable 双图标）、`scripts/gen-sw.mjs`（构建期扫描 `dist/` 生成内容哈希清单与 `dist/sw.js`）、`src/ui/pwa.js`（注册、离线/更新/安装三态、iOS 手动提示）。

Evidence reviewed：
- 溢出扫描：390px 下 7 条路由 `documentElement.scrollWidth === 390`，无页面级横向溢出（仅 `.tabs` 自身滚动容器内的页签，属设计）。
- 生命周期实测（http://127.0.0.1:8099，全新 profile）：首装 39 条全部入缓存 → 改版后旧版仍控制、新版待命、`.chip.update` 出现 → 点刷新后 `skipWaiting` 接管、旧缓存删除、提示消失。
- 断网实测：停掉静态服务器后重新导航，外壳与 22 部底本仍从缓存渲染（阅读器取到 477,756 字正文），无 `boot-err`。
- 22/22 算法运行 `err=0`；措辞扫描沿用上一轮结论。
- 截图：`screenshots/{study,algo}.png`（1440×900）与 `screenshots/mobile.png`（真 390×844，iframe + 裁剪）。

Fixes applied this pass：
1. `[hidden]` 被 `.chip/.btn` 的 `display:inline-flex` 覆盖，导致「安装为应用」与「新版本已就绪」常驻 → 加 `[hidden]{display:none!important}`，并把更新提示条件收紧为「旧版仍在控制本页且新版待命」。
2. 证据表在手机上靠 `min-width:600px` 横向滑动，序号与算法名被推出屏幕 → 改为按行拆成三行的网格布局，去掉滑动依赖与临时提示句。
3. 阅读器手机上双层滚动（页面 + 正文框）吃掉整屏 → ≤560 且 `data-tab=reader` 时隐藏历头、正文框改 `calc(100dvh - 300px)`。
4. 反向索引与出处芯片在 390px 被卡片裁切（`white-space:nowrap`）→ ≤560 允许折行。
5. 安全区落地：合规带顶部、脚注底部、五个通栏容器左右内距取 `max(--gutter, env(safe-area-inset-*))`；`viewport-fit=cover` 原已在。
6. 图标补 maskable 版（满幅白底，图形对角半径 198/256，收在 80% 安全圆内）；manifest 用 `.json` 扩展名以保证 `application/json` MIME。

Accepted, not changed：`em-dash-overuse` 一条 advisory 落在奇门刻家输出的古籍原文里（原样引述，不改）；`预测` 仅存在于库外真实书名《奇门遁甲预测学试行教材》与内核注释中，按 PRODUCT.md 保留。

Documentation：`DESIGN.md` 补 Layout（安全区、手机阅读器、证据表折行）与 Components（`.sysbar` 三态）与 Do's/Don'ts（状态灯不用朱、系统文案只说做得到的事）。

Post-publication check（同一 action 发布后补验，2026-11-15）：
- 线上产物核对：`index.html` 引用 `assets/index-CN3-5_Um.js` / `assets/index-DKUEfNiR.css`，`sw.js` 版本 `xael-workbench-va9fcad74ec64`（39 条清单与构建产物逐项对齐）；`manifest.json` 返回 `application/json`、`sw.js` 与 `assets/*.js` 返回 `application/javascript`，故可安装与离线抓取在本机站上真正生效。线上包体内可见 `serviceWorker` 注册与 manifest 链接。
- 检测器重跑（`detect --json src/styles.css src/main.js index.html src/ui/pwa.js`）：15 条，14 条 advisory、0 条失败。唯一非 advisory 是 `cramped-padding` 指向合规带；按 390px 实屏逐行取样（中心列）：色带 0–75px，文字墨迹上缘约 12px、下缘距边框亦 ≥8px，即 `--s2` 8px 内距加半行距后的实际留白，没有真正贴边，故保持 8pt 栅格现值不改。advisory 同前（破折号与库外书名）。

## 图标占比 + 深浅双主题（2026-11-15，action 5ece50c7-323d-4955-a56a-fc4c8374bb1c）

- 标识改为「每遮罩一个主体占比」的光学系统：macOS 式 824 瓦片 k=0.4962（70%，rx 185 不再啃笔画）、满幅圆角方 k=0.6342（72%，rx 224）、iOS 满幅不透明 k=0.5814（66%）、maskable k=0.5114（受 80% 安全圆约束，半径 198/256 ≤ 205）。基准：主体包围盒 1039.23×1162.5、中心 (1000, 981.25)、描边 ≈130 单位。
- 两用版：`favicon.svg` / `xael-appicon-1024.svg` 内嵌 `@media (prefers-color-scheme)` 自动反相；`scripts/gen-icons.mjs` 先剥媒体块再截图，PNG 与系统外观解耦（曾因此产出全深色位图，已修）。报头标识改内联 SVG（`.mk-tile`/`.mk-glyph` 走令牌），随主题反转。
- 深色主题：单块 `[data-theme=dark]` 令牌覆盖 + `color-scheme`；`<head>` 内联脚本在首帧前把 `auto` 解析成 light/dark，避免闪色，CSS 不需要第二份媒体查询副本。报头 `.theme-btn` 三态循环 跟随系统→纸→墨，`localStorage['xael.theme']` 持久化，跟随态用 1px 发丝边框标示，显式态去掉边框；`aria-label` 播报当前观感与下一档。对比度按 WCAG 预算：正文 ≥7:1、次级/朱/青 ≥4.5:1、门类标记 ≥3:1。
- 验收：390px × 7 路由 × 纸/墨 = 14 组 `documentElement.scrollWidth-390` 全为 0（页签条本身设计为横向可滑，不算页面溢出）；深态卡片实测 `rgb(22,27,34)`、页面 `rgb(16,20,25)`。三态循环与同 profile 重载持久化实测通过（含「显式墨 → 重载仍墨 → 再点回跟随」）。22/22 算法 `run=1` 全跑：err=0，最短输出 276 字。措辞扫描：chrome 侧命中仅为否定式免责声明，算法术语名（装卦/起卦）沿用上一版发布口径未动。
- 线上复核：`index.html` 引用 `assets/index-Dz-Hjbjw.js` + `assets/index-DDVXObYN.css`，含 `data-theme` 内联脚本与双 `theme-color` 媒体查询；`manifest.json` → `application/json`，`sw.js` → `application/javascript` 且 precache 为 `xael-workbench-v532ed7211c95`（40 条，含 `xael-ios-1024.svg`，无临时 harness）；`favicon.svg` 线上仍带 `prefers-color-scheme: dark`。

## Hallmark 修正「AI 味」：polish sweep（2026-11-15，scope app / depth polish）

用户点名 Hallmark（`audit` 后按「修正」意图就地打磨，不动结构、不换系统）。基线 `.hallmark/before.json`：**15 FAIL + 4 REFLEX** → 收尾 **0 FAIL、0 REFLEX**，`sloplint index.html --genre editorial --scope app --render --kept --url …#/study --url …#/algo --url …#/evidence` = `0 FAIL, 1 WARN(记账), 4 WAIVED, 1 ANSWERED, 1 DISMISSED`。

改掉的（只动表现层，文案与引用锚点零改动）：
1. **标签去字距、去大写**（gate 54/67）：`.alm-k`、`.grp-h`、`.sec-h`、`.params label/.field`、`.matter`、`.tbl th`、`.grade`、`.brand .bs` 全部 `letter-spacing:0` 并删 `text-transform`；宋体拉开字距＋全大写是最典型的机器指纹。品牌副标题的拉丁大写靠类名 `wordmark` 走 67 的豁免，不改文案。
2. **中点串改发丝线**（63）：合规带五条并列文案、报头副标题改用 1px×12px 朱/墨发丝竖线分隔（≤900 隐藏竖线、`row-gap` 换行）。文案一字未动。
3. **吸顶表头复活**（56）：实测 `afterScroll:-318` 证明 `.tbl th{top:0}` 一直是死的——`.tbl-wrap{overflow:auto}` 自己成了滚动容器。改为 `--mast-h:72px` + `top:var(--mast-h)` + ≥901px `overflow:visible`（901/1180/1440 实测横向溢出 0）。
4. **字段边框 ≥3:1**（40）：新增 `--field-edge`（纸 #8a94a1 ≈3.07:1、墨 #6d7887 ≈3.9:1），input/select 不再用 1.15:1 的发丝线当边界证据。
5. **禁用态不是半透明**（39a）：`.btn:disabled` 与 `.params select:disabled` 同时换底/字色/边线 + `cursor:not-allowed`。
6. **出处篇名改成真链接**（49a）：`featDetail()` 的《篇名》由假可点芯片改为 `<a href="#/reader?book=…&fs=…&fe=…&jump=…">`，库外依据退成 `.cite-name.plain`；`bindCites()` 收窄到 `.cite-name.chip`，避免双重绑定。
7. **横向溢出**（34）：`html`/`body` 用 `overflow-x:clip`；**间距回 4px 栅格**（24b）：`.chip/.params label/.matter` 的 gap、`.kbd` 内距；**标题 `text-wrap:balance`**（F3）：`.page-h`、`.detail h2`、`.about h2/h3`。

记录在案的不改（拒绝为过 lint 而撒谎）：
- `waive 39b`：历头 `.alm-link` 83px 高是「标签＋数值＋附注」的信息堆叠，不是按钮；把它压到 40px 会砍掉历头的可读性。
- `waive 49b`：《三命通会·论人元司事/论年月日时》这类篇名是原文，320px 折两行是唯一选择——缩写会伪造引用。
- `dismissed 41`：墨态 `.card` 不设文字色，随 `body` 的 `--ink` 在同块令牌里反相，深底实测正文 13.6:1。
- `answered F7`：复现台七个选择器共用同一份控件配方（height/padding/border），这是「控件可互换」的要求，不是偷懒。

验收（改动后重跑）：390px × 7 路由 × 纸/墨 = 14 组 `scrollWidth-390` 全 0；22/22 算法 `run=1` err=0；措辞扫描 chrome 侧仅命中否定式「非占卜服务」，`趋吉避凶/大师/转运` 只存在于阅读器公版原文里；impeccable `detect` 对 `http://` 的 study/evidence/about 与 study/algo 均 0 findings；纸态 1440×900 与墨态 375 全页截图目视复核通过。

## 布局 · 规则 · 交互全面审计与修正（2026-11-15，scope app，非 Hallmark 轮）

用户要求「全面检查界面布局问题，以及是否符合大赛规定，是否交互不合理」，随后选定「全修（高+中+低）」＋「提交到本地仓库」。改动只落在 `src/main.js` 与 `src/styles.css` 局部，内核数据、引用偏移与文献原文一字未动。

**布局矩阵**：9 档宽度（1920/1440/1280/1024/900/768/560/390/320）× 7 路由 × 纸/墨 = 126 组，`overflow 0`、`clip 0`、`.mech/.excerpt` 行长超 44 字 0 处、390px 小标签实测 13px。报头吸顶 `top:0`、表头吸顶 `top:72px` 复核通过。

**修掉的交互缺陷（高）**：
1. 手机上 22 项轨道把明细推到 y=2194（墨态 2286）→ ≤900 轨道隐藏、改原生 `<select>`（7 个 `optgroup`、22 项）；明细回到 y=952，选「梅花易数起卦」即时生效。
2. `?k=` 传不存在的规则编号 → 原来抛未捕获异常、整页变「载入失败」；现在回退到首项并用 `.param-warn` 说明编号不在 22 项之内、去哪里找清单。
3. 阅读器检索静默失败 → 现在 `第 n / N 处`＋上一处/下一处（实测 670 处可逐处走），未命中直说「本书内未找到「…」」；`<mark>` 从浏览器默认荧光黄改为 `--zhu-wash`/`--zhu-deep` 令牌（套印纪律：高亮是算法指认的原文，属朱）。

**修掉的（中）**：年/月/日/时/分越界与留空不再静默取默认（`9999 → 2100` 并说明「需取 1900–2100 的整数」，留空说明「本次按 2100 计」）；`?book=` 不存在时给解释卡与两条去处；古籍底本新增跨 22 部原文检索（状态写进 `?q=`，每部最多 3 条、上限 24 条，命中为真链接＋朱砂底高亮，无命中有明确空态）；页签选中项加 `aria-current="page"`；`#/reader` 返回优先 `history.back()`，无历史时才落回底本库；反向索引 >16 处先折叠、给「展开全部 N 处」；启动失败文案区分「数据文件缺失」与「这一步没跑成」。

**修掉的（低）**：≤600 页签条两端 `mask-image` 渐隐提示可横滑（端点用不透明 `--ink`，只取 alpha，避免第二个色值字面量）；`@media(hover:none)` 把 28px 芯片/出处篇名/返回链接命中区外扩 9px（用 `primaryHoverType=1,primaryPointerType=2` 真实触摸仿真验证 ±10px 仍命中芯片）；`.chip.ghost`、`.lib-*`、`.param-warn` 全部走令牌；`::placeholder` 显式取 `--ink-3`（浏览器默认 #757575 在墨底只有 3.8:1）。

**验收**：`sloplint index.html --genre editorial --scope app --render --kept` = `0 FAIL, 1 WARN(记账), 4 WAIVED, 1 ANSWERED, 1 DISMISSED`（本轮新增的 48 号 FAIL「mask 里的 #000」已改为令牌端点）；impeccable `detect` 对 7 条 `http://` 路由 0 findings、0 advisory；22/22 算法 `run=1` err=0；措辞扫描 chrome 侧仅命中否定式「非占卜服务／不是占卜服务」，`趋吉避凶/大师/转运` 经 `grep src/` 为 0，只存在于 `dist/data/books/*.txt` 公版原文。

**方法上的两条教训（已写进 DESIGN.md）**：`html`/`body` 的 `overflow-x:clip` 会把 `scrollWidth` 钉在视口宽度上，只读 `scrollWidth` 的溢出探针恒报 0，必须逐元素量 `getBoundingClientRect().right`；headless Chrome 的 `--window-size` 有最小窗宽钳制，390px 截图会拿到「被裁切的宽版布局」，看起来像溢出其实不是，精确视口要走 puppeteer `setViewport`。

截图现由 `_scratch/shots.mjs`（puppeteer-core + 系统 Chrome，`setViewport` 精确到 390×844、`evaluateOnNewDocument` 先写 `xael.theme` 再加载）成套产出：`screenshots/{study,algo,evidence,library}-{light,dark}.png` 1440×900 与 `screenshots/mobile-{study,algo,library,reader}-{light,dark}.png` 390×844@2x，共 16 张；早先无后缀的 `study/algo/mobile.png` 是被裁切口径下的旧图，已删。

## 报头去边框（2026-11-15，用户指认「这三处边框拉低整个页面质量」）

截图圈定的是报头三枚「盒子」：品牌标识瓦片的 1px 发丝线、选中页签的 Wash 底色块（圆角底被读成边框）、主题按钮在「跟随系统」态的 1px 发丝边框。三处全部去掉，选中与状态改由字重、朱线和图标形状承担：

- `.brand .mark`：删掉 `border:1px solid var(--hair)` 与 `background:var(--surface)`，并移除内联 SVG 里的 `<rect class="mk-tile">`（瓦片填色与报头同色，本来就只靠那条线才成立）。裸主体比例由 k=0.6342 提到 **k=0.74**，去掉瓦片后才有与 17px 粗体品牌字相称的重量。
- `.tab.on`：不再铺 Wash 底；选中＝`font-weight:700`＋转墨＋`.tab.on::after` 的 2px 朱直线（`left/right:var(--s3)`，与文字同宽）。原先的 `box-shadow:inset 0 -2px 0` 会沿 12px 圆角弯起来，一旦没有底色就变成一撇多余的笔触，故改为直线。底色只留给悬停这一瞬时状态。
- `.theme-btn`：`border:0`，删掉 `[data-pref=auto]{border-color:var(--hair)}`。三态各一枚图标：跟随系统＝lucide `contrast`（半月环）、纸＝日、墨＝月；`aria-label`/`title` 仍播报当前观感与下一档。

验收：126 组布局矩阵 0 溢出 0 裁切、22/22 算法 err=0、`sloplint … --kept` 仍 0 FAIL 0 REFLEX、detector 0 findings 0 advisory；纸/墨两态报头目视复核（`/tmp/m2-light.png`、`/tmp/m2-dark.png`）确认无盒子、朱线为直。成套截图已重拍，`sw` 与资源哈希随之更新。

## 再次全部优化 UI 与操作逻辑 ＋ 界面无特殊符号（2026-11-15，scope app）

用户连着下两道令：「再次全部优化UI与操作逻辑」，随后「尤其是不要出现特殊符号和emoji」；选择仍是「全修（高+中+低）」＋「提交到本地仓库」。

**符号这条线怎么划**：把「界面自撰文案」与「原样引述」分开处理，是唯一能同时满足用户与文献完整性的切法。前者只用中文规范标点（、，。：；「」《》），于是 `⇄ → ｜ · …` 与装饰性省略号、状态灯、正文装饰图标全部退出；后者（底本原文、书名篇名、内核证据文档）一字不改，`°`、`%` 作为单位保留。品牌名的间隔号换成一个空格：「玄玖灵犀 历算文献工作台」，`index.html`、`public/manifest.json`、关于页、页脚同步。展开／收起这类状态改由原生 `summary` 的 7px 折角承担（`.alm-fold`、`.verbatim`、`.excerpt`），既有语义又不是符号。`_scratch/scan.mjs` 按这套边界遍历 7 条路由的全部文本节点，跳过 `.verbatim-body/.excerpt/.textpane/.mech/.cite-name/td.basis/.alm-v/.boot-err/.libcard/.rt/.idx-chap/td.note-src` 这些引述容器，并跳过可滚动祖先内的溢出误报 → 七条路由全部「无符号」。

**操作逻辑（高）**：22 部分片不再启动时全取，改 `ensureBody/ensureAll` 按需载入并回报进度（每两部让出一帧），某部读不到就停下说明「检索结果可能不完整」，不出一个悄悄缺料的命中列表；阅读器跳转与逐处走改用 `scrollInPane()` 在本框内居中（`scrollIntoView` 会把整页推走、阅读条滚出屏幕）；输入法组合态的回车不再提交（`isComposing`/`keyCode===229` 挂在事件上而不是元素上——探针第一版挂错了地方，测出的是伪 FAIL）；轨道/下拉选择后焦点回到选中项，从阅读器返回时焦点与选区还给检索框；`navDepth` 只在真实地址变化时递增，「返回」不会把用户推出应用；跳过链接只移动焦点，不写 hash。

**操作逻辑（中）**：历元六字段统一走 `clampNum`＋`epochFromQuery`/`readEpochFromDom`，1901–2100 一个口径，URL 与表单两条路都夹同一份边界并把改动念出来（`.param-warn` 去框去底，只是正文里的一句交代）；结果框定在 `algo.last`，切算法不串结果；未知页签与 `#任意串` 都有 `renderUnknown()` 落地页；`?book=`／`?k=` 坏值给去处；引用按可跳转性分三档（真链接、可点但有 `title` 说明、`.plain` 点不动），证据表档位写成中文（「库外通行」）；超过 400 处命中不逐处高亮而请用户加长检索词；输出区与检索区加 `aria-live`。

**视觉细节**：芯片全面去边框（静态透明底、可点入 Wash、悬停转青底青字），证据档改为门类色字色（深底 4.93–7.46:1），`.feat.on` 靠字重＋朱标尺而不是又一条发丝框；历头 ≤560 折进 `<details>` 保住首屏；`.verbatim-body` 拆掉嵌套盒子改成批注线；`°` 与 `%` 归单位；日历视图图标换成 `Telescope`（不再与主题开关的太阳重复）。

验收：`node _scratch/audit.mjs`（浅/深 × 1440/390 × 7 路由 ＋ 22/22 算法 ＋ 越界历元 ＋ 属性注入 ＋ IME ＋ 未知路由 ＋ 焦点）无 FAIL；`_scratch/scan.mjs` 七条路由「无符号」；`sloplint index.html --genre editorial --scope app --render --kept --url …#/study --url …#/algo --url …#/evidence` = `0 FAIL, 1 WARN(记账), 2 WAIVED(39b 芯片 28px、49b 长篇名), 1 ANSWERED F7, 1 DISMISSED 41`；impeccable `detect` 对 7 条 `http://` 路由 0 findings；成套截图（1440 与 390、纸/墨）目视复核通过。

方法上又多记一条：溢出探针必须跳过可滚动祖先里的元素，`.tabs` 的横滑是设计而非 bug（602 vs 358，`scrollLeft` 会跟着选中项走），否则每轮都要重新误报一次「页签溢出」。

## 排版收口：界面栅格与古籍阅读体验（2026-11-15，Read/Operate）

用户的令直指要害：「现在最大的问题就是排版，无论是整个界面还是古籍文字，排版乱七八糟，尤其是古籍原文更是连标点符号和段落都没有，这个低级错误不解决吗」。先量后改：22 部底本的 CJK 标点密度实测 b01/b11/b21 为 0.00%–0.01%，其余 8.5%–18.6%；b01 单行最长 3437 字。也就是说「没有段落」是渲染器把整篇正文塞进 `white-space:pre-wrap` 的框，「没有标点」是三部底本本身就没有旧式句读。两件事分开处理，才有下面这套切法。用户随后选定：断句辅助做成可开的一档（推荐），段落按段首缩进两字排（推荐）。

**显示层分段（`src/ui/segments.js`）**：底本 `.txt` 与全部引用偏移一字未动，分段、块型、清洗全在显示层。六块型（`p`/`h`/`q`/`l`/`t`/`m`）与判定口径写进 DESIGN.md 的表格，可复述、全库一致。`normText` 用 `\u2029` 连块，`normToRaw` 反查原始偏移，`blocksHtml` 在展示文本上打 `\u0000/\u0001` 记号再转义落 `<mark>`。对拍 `_scratch/segtest.mjs` 三重守住：内容守恒（去空白后与原文逐字一致）、每部 400 点随机偏移可逆、`graph.json` 里 73 条真实「原文命中」区间逐条重渲染——`命中高亮 73，不一致 0，全部通过`。

**排印**：`.tp` 19px/2.05、段首缩进 2em、`text-align:justify` + `line-break:strict` 避头点、`max-width:38em`、段间不空行、`text-wrap:pretty` 收孤行（`.lead/.note/.excerpt/.verbatim-warn` 同批加上）。标题行升到 Headline 20px/700 并把四库本「提    要」的占位空格并掉。`---` 与空行是分节，但起首那条不再占位——它是文件头分隔，上面没有正文，原先 48px 内距再加 32px 空档就是阅读区那道莫名的白带。

**记号清洗**：`<nowiki>`、`**粗**`、行首 `>`、列表符、维基定义项 `;` `:` 全部只在显示层去掉（清洗前全库残留 73 处，其中 b04 的 64 行「白话注」与 b19 的 4 行 front-matter 最扎眼）。`>` 与列表符各立块型：`q` 用左侧 2px 墨线把白话注/编辑注与经文分开，`l` 不缩进左移一档。表行判定只看行首不看行内含不含竖线——b19「底本来源」那行的 URL 路径里就有「卷一|卷二|卷三」，被误判成表格行后整段变等宽负字距，detector 的 `extreme-negative-tracking` 报的就是这一处。

**命盘图的栅格**：b19 的 ASCII 命盘图（10 个 `t` 块，最大 3605 字）原先被逐行拆进齐行段落里彻底排散。合并连续表线行之后仍不对齐，量本机 16 枚字体的半角:全角步距，没有一枚是 1:2（SF Mono/Menlo/Monaco/Courier New 皆 0.6:1.0，Songti 18.76:40 且空格只有 10）。于是加 `--f-chart`（唯一等宽例外，只给 `.tp-tab`），半角段 `letter-spacing:-0.1em` 把 0.6em 折成 0.5em、全角段用 `.fw` 保持 0，栅格复原，一字未增删。

**断句辅助**：不替古人加标点。开关只在句末虚词（也矣焉哉耳已乎欤）后插一个 0.5em 的空 `<span class="ju">`，阅读条「标点 x%」芯片如实报出该底本自身句读密度，标点密度 <5% 时主动提示可开启，开启后说明「由本工作台按句末虚词生成」。实测 b11 开关前后 54605 → 54605 字不变、1225 个呼吸位，偏好存 `xael.judu`。

**去掉第二层滚动条**：`.textpane` 原有 `max-height:72dvh;overflow-y:auto`，sloplint 的 Floor 73「文字被压在别的元素之下」与 REFLEX 72 都是它引出来的（b01 未裁剪文本盒 66 万像素）。73 属 Floor 不可豁免，就把阅读面改成随文档流、`.reader-bar` 用 `position:sticky;top:var(--mast-h)` 吸顶，顺带修掉手机上双层滚动的真实毛病。两处坑记下来：`.reader{overflow:hidden}` 会让吸顶失效（圆角改由阅读条自己上缘承担）；`--mast-h` 实测 73px 而非 72px，≤900 页签折两行是 129px。`scrollInPane()` 换成 `scrollToHit()` 走 `window.scrollTo`，且首处定位必须排在路由那句 `scrollTo(0,0)` 之后（`requestAnimationFrame`），否则回车检索后第一处命中停在屏外 4743px 处。

**界面栅格**：`.feat .tick` 由 1.5px 空心框改成门类色实心方块（空心框在 12px 上看着像缺字）；证据页导语与图例去重，改成三栏 `<dl class="ev-key">` 定义行；文献库「公版依据」用 `padding-left:5em;text-indent:-5em` 做悬挂缩进；导语改写以避免「作为」被拆到次行。历头与内容的左边缘实测同为 96px、区块间距 40–66px，本就齐整，不为此造补丁。

验收：`segtest` 全部通过（73 条引用零不一致）；`sloplint … --scope app --render --kept` 覆盖 study/library/reader?book=b19/evidence/lab 五条路由 = `0 FAIL, 1 WARN(记账), 4 WAIVED(39b), 2 ANSWERED(F7、F22), 1 DISMISSED(41)`；impeccable `detect` 对 study/library/graph/evidence/lab 与 b19/b01/b16 三部底本全部 0 findings 0 advisory；`audit.mjs` 无 FAIL；`scan.mjs` 七条路由「无符号」；`reader.mjs` 逐部复核 `indent:38px`（390 为 34px）、`align:justify`、`over:0`、`html:false`、控制台无报错，引用跳转 `hitTop 398`、逐处导航「第 1/45 处」`top 518`、手机 390 `inView:true`。F22（齐行不加连字符）与 41 一并记为 answered/dismissed：中文不断词，`hyphens:auto` 对汉字无作用。

## 动效方言、套准与溯源之路（2026-11-15，Operate）

用户的令是三条：「图标引擎这个东西本来用不上就不需要生搬硬套」「我们做出来的这个只是雏形，谁都能做，没有竞争力」「全局动画动效非常重要……让人看得出来很高级，很神秘很玄幻莫测，但是在我们的设计之下，又让人容易理解」。追问氛围落点时用户又纠偏一次：「氛围靠元素与组件还有动画与特效，并非是简单的主题」——所以这一轮没有加夜色皮肤，全部落在组件与时间上。

**图标引擎先量后砍。** 全站只有报头一枚图标随路由更换（1 个元素、7 个状态），MorphIcons 是唯一的运行时依赖，且它会把多图形图标压平成一枚路径——报头那几扇图形因此永远画不齐。`ic()` 一条路径统一渲染后，包体 696,776 → 约 673KB，切换时以 `rise` 重放入场代替形变；`package.json` 的 `dependencies` 键随之清空。

**动效方言（`:root`）。** 三种缓动（`--e-print` 落纸 / `--e-thread` 走线 / `--e-soft` 只换色）、四种时长（120/200/340/560ms）、`--t-stagger:36ms`，关键帧五枚（`rise`/`register`/`layline`/`laytick`/`draw`），只动 `transform` 与 `opacity`。原先 11 处散写的 `transition` 全部换成令牌；`.skip` 原来动 `top`，改成 `translateY(-220%)`。两处细节：`.feat.on::after` 已占用 `translateY(-50%)`，标尺动效必须把这条位移一起写进关键帧（`laytick`），单写 `scaleX` 会把它顶掉；页签朱线同理（`layline`）。

**朱墨套准。** 墨层先落，内核算出的朱层晚半拍以 2px 错位归位（`register`）。稀缺性守住：只有引擎的量享受第二遍。重复运行同一历元加 `.snap` 直接落定——第二次不该再演一遍第一次。

**推演条 `.ladder`。** 「谁都能做」的真解不是加皮肤，是把可证的东西摆出来：复现台每次运行所依据的儒略日数、干支纪日、太阳视黄经、最近节气，全部走历头同一套内核实现（`solarToJdn`/`daySexagenary`/`sunLon`/`termAround`），不是第二份口径。

**溯源之路 `src/ui/trace.js`（全站主交互）。** `position:fixed` 覆盖层上画一条朱色二次曲线，把「当场算出的量」连到「算法指认的原文」，收尾落 6px 准星。起点在跳转前记下（元素会被路由换掉），终点在跳转后量出。三处诚实的收手都写在代码里：两端不同屏不画线（`vis()`，一条从屏幕外飞进来的线说明不了任何关系）、`prefers-reduced-motion` 不画只点亮、走了线就不再平滑滚（页面一边滚一边画会连到空处，`scrollToHit(el, true)`）。时长与缓动从 `:root` 读，不在模块里写死第二份。星图节点跳明细时，落点在屏外改走 `flash()` 一记朱底点亮。

**引用星图 `src/ui/atlas.js`。** 22 规则 ⇄ 22 底本的 35 条连线（实线＝正文逐字命中，虚线＝出自整部书），确定性贝塞尔束、悬停点亮、≤900px 不出图。三个坑：节点标签一度取内核的 `f.shortName`，界面上就冒出「排八字」——那是算法自述措辞，合规名必须走 `labelOf()`，措辞门禁为此专门加了星图一项；`--len` 初值让虚线在 `animation:none` 下永远看不见，`.ae.whole` 要单独给 `stroke-dasharray:3 4`；图按 `viewBox` 760 被 CSS 拉到 1110，12.5px 标签变成 18px、1px 发丝变成 1.5px，全站字阶散了，于是 `resizeAtlas()` 在卡片进栅格后按实测宽度 1:1 重画一次，标签再贴着内容边排，卡片两侧 120px 的死白也没了。

**一次选择不是重新打开这一屏。** `renderStudy()` 原先整块重排，选一条规则会把 h1、星图、工作区全部重演一遍 `rise`。改成换规则只重落明细那一张（`.detail.reprint`，`patch` 走局部路径且不抢焦点），星图连线只在首落时 `draw`（`.settled`，离开这一屏再回来才重画）。顺带修掉一处真实状态错误：`#/reader` 不是页签，路由高亮曾因此整排失去 `aria-current`——阅读是「古籍底本」里的一层，`here` 映射回去。

验收：`segtest` 73 条引用零不一致；`sloplint … --scope app --render --kept` 覆盖 study/algo/library/evidence/about = `0 FAIL, 1 WARN(记账), 3 WAIVED(39b×2、49b), 2 ANSWERED, 1 DISMISSED`，`before 15 FAIL, 4 REFLEX, now 0 FAIL, 0 REFLEX`；impeccable `detect` 七条路由全部 exit=0；`audit.mjs` 无 FAIL；`scan.mjs` 七条路由「无符号」；`wording.mjs` 含星图全部通过；`atlassettle/patch2` 证明 settled、flash、焦点与返回重演都按预期；`tracepic3` 量到线在画（`M237.0 176.9 Q404.3 470.7 678.6 668.4`、`rgb(194,64,42)`、准星在落点）。截图另记一条方法：`p.screenshot({clip})` 用页面绝对坐标，`element.screenshot()` 对 `position:fixed` 覆盖层不可信——星图一度被读成「空白」，其实是裁错了地方。

## 长行分行、删星图与宽屏留白（2026-11-15，Read/Operate）

用户三条令：「文章还是一大段，没办法正常阅读，必须全部重新排版，至于断句辅助排版后自然不需要」「这个星图有什么实际意义吗？不要生搬硬套一些东西」「整个网页在电脑横屏浏览器下，右边一大段空白这些你都没有解决」。

**先量再排。** b01 三命通会最长一行 3437 字、b05 增删卜易 124 千字里最长行 1180 字；全库 22 部逐行统计之后确认：问题不是「缺段落」而是「一行即一段」。分行只许发生在显示层，`graph.json` 的 73 条真实引用偏移与 22 份 `.txt` 一字不能动，于是 `segments.js` 在既有块型之下加第 6 条规则：`SUB_MIN=96` 触发、`SUB_MAX=86` 兜底，取断档距按线索强弱分四档（句末 26、成对虚词 34、独立发语词 44、读点与虚词 58，整行无句末点时放宽到 40），`【】`／`**…**`／`<nowiki>` 保护区内不断，尾段不足 6 字并回前段，续排段 `tp-c` 不缩进。两轮迭代：第一轮把 3437 字切成 42 段但虚词后把「。」甩到下段行首（`skipParticle` 补吃后续标点与右引号）；第二轮无标点目录行（b01/b11/b21）被 86 字硬切拦腰截断，改成「取不到强线索就回看最近一个被档距跳过的弱线索」，硬切比例降到 6.0%。`segcheck.mjs` 逐块验 `raw.slice(start+lead,+len)===text`、行内字序、`normToRaw` 逆、`normText` 块数：不变量违规 0；`segtest` 73/73 引用区间重渲染一致。断句辅助开关、`.ju`、「标点 x%」芯片与 `xael.judu` 偏好全删——分行之后，在虚词后插空位既多余又等于替古人加标点。

**星图先证明它没用，再删。** 数了一遍边：35 条连线里 7 部书度数 1、5 部书零连线，44 个节点在 1110px 容器上是一堆散点，而它想说的「规则⇄底本」关系左轨、明细页与阅读面反向索引各自已经说清。`src/ui/atlas.js` 删除，`draw` 关键帧与 `.cite-name.landed`/`@keyframes landmark`、`trace.js` 的 `flash()`（只有星图跳明细用得上）一并回收；关键帧从五枚减到四枚。它剩下的唯一实话——哪些底本构成依据、哪些只是随包收录——改由 `coverageNote()` 现算：「逐条核对过的出处连到 17 部底本，另外 5 部随包收录供通读、不构成依据；朔望节气换算不依赖古籍文本构造。」

**宽屏右侧空白按路由逐条量。** 早先探针报的「右侧空 407px」是假路由 `#/compute` 落到 `renderUnknown` 卡片的读数，真实路由是 study/library/reader/algo/calendar/evidence/about。量完三处真问题：① 阅读面正文 `max-width:38em` 之后整片留白，1440 下正文右缘到卡片内边距空 532px；② 出处行 `.cite` 用 flex，书名与引文挤在左侧、行尾空 40%；③ 文献页导语与依据说明各占一行宽度不一。解法：`.reader-grid{minmax(0,44em) minmax(240px,20em)}`＋右栏 `position:sticky` 放此书著录（`dl.side-kv`）、排印方式、底本声明与反向索引（`.reader-side .backidx` 改纵向、去通栏底）；≥1180 的 `.cite` 改 `grid-template-columns:236px minmax(0,1fr)`，实测行宽填满 886px、行尾空段 ≤42px；容器仍按 Hallmark 44d 锁 1320px，1920 下两侧对称长 gutter——这一条不是缺陷，是「measure 不随屏长」的纪律。

**窄屏著录栏不能藏在书末。** 分行之后 b01 正文 9550 块、文档高 939,271px，右栏若照旧排在正文之后，手机上「此书／排印方式／底本声明」要滚过九十四万像素才见得到。≤1180 改 `order:-1` 并把 `<aside>` 换成原生 `<details>`（摘要行一枚 `ChevronRight` 转 90°，收合 58px、展开 733px），底本声明从卡片末尾挪进栏内；跨断点由 `matchMedia('(min-width:1181px)')` 的 `change` 原地重渲染阅读面，正文走 `b._body` 缓存，滚动位置与块数都不丢（实测切回 1440：`ASIDE`/`sticky`/`order:0`/9550 块）。摘要文案一度写成「此书 · 排印与支撑的规则」——间隔号是界面自撰文案，白文无饰与 Hallmark 63 都不许，改成「此书著录、排印与支撑的规则」。

验收：`segtest` 全部通过、`segcheck` 不变量违规 0（硬切 6.0%）；`sloplint index.html --genre editorial --scope app --render --kept` = `0 FAIL, 1 WARN(kept 记账), 2 WAIVED(39b 芯片高、49b 320px 篇名折两行), 2 ANSWERED(F7、F22), 1 DISMISSED(41)`，`before 15 FAIL, 4 REFLEX, now 0 FAIL, 0 REFLEX`；impeccable `detect` 七条路由全部静默；`audit.mjs` 无 FAIL 且「22 项算法全部运行且有输出」；`scan.mjs` 七条路由无符号、390 溢出全落在可横滑容器内；`wording.mjs` 含依据覆盖说明与阅读面著录栏全部通过。截图：1920 的 library/algo/study 与 1440/1920 阅读面、390 收合与展开态，控制台零报错。

## 发版后两处收口：栏宽与成串空白（2026-11-15，Read/Operate）

发版实测暴露两条上一节没量到的问题，都只在真实渲染里看得见。

**著录栏封在 20em 里，空白只是从正文右侧挪到两栏之间。** 发布版 1440 下 `ASIDE` 宽 340、正文右缘到卡片内边距仍空 507px，中间栏距 167px。`.reader-grid` 改成 `minmax(0,44em) minmax(240px,1fr)`、栏距走 `--s6`：1280／1440／1920 三点栏距恒 48px，卡片右余量 1px／1px／32px，容器仍封顶 1320。

**375px 出血：`REFLEX 72 text runs to the edge of the screen (p.tp)`。** 元素盒都在画内（`.tp` 宽 309、父 341），出血在行墨上：Range 扫到 794 处行矩形越过视口右边，最深 238px，全部集中在含成串 `　` 的表册行（`【庚子樊继祖尚书谪戌　戊子行人…】`）。逐一注入 CSS 对照：`text-align:left`、`line-break:normal`、`text-wrap:normal`、`white-space:pre-wrap`、`word-break:break-all`、`overflow-wrap:anywhere` 六种取值都只把 794 降到 108（最深仍 150px）——Chrome 把一串全角空白当作断不开的一整块，任何换行策略都拦不住；`line-break:anywhere` 同样无效。孤立复现（341px 盒、20px 宋体）：原串 `maxRight 553`、换成半角空格 `343`、删掉空白 `333`、收成 `inline-block` 空档 `373`。解法落在显示层：`collapseSpaces()` 在非 `t` 块转义之后、落 `mark` 之前把 2 个以上连续空白收成**一格**全角空距，引用高亮圈住的那一段原样跳过；`t` 版式块的串状空白保留，命盘图列位靠它。结果 375／390 出血 0 处，`sloplint … --url '#/reader?book=b01'` = `0 FAIL, 0 WARN, 1 WAIVED(39b), 2 ANSWERED(F7、F22), 1 DISMISSED(41)`；`segtest` 全部通过、`segcheck` 不变量违规 0、73/73 引用区间一致；impeccable `detect` 七条路由静默；`audit` 无 FAIL、`scan` 无符号、`wording` 全部通过。著录栏「排印方式」一句同步写明空白收口这件事，DESIGN.md 新增 **The 成串空白收口 Rule**。

## 以用户身份把整站走一遍（2026-11-15，Read/Operate）

线上版逐屏操作（1440 与 390，控制台零报错），量出来的好与坏都记在这里。探针：`_scratch/ux1.mjs`～`ux4.mjs`（首访、馆卡片、算法台、检索、Tab 序列、触控、深色、减弱动效、证据表、跨库检索、返回路径）。

**过关的：** 首访 1272ms、零请求失败；22 个 Tab 全部 `focus:可见`、控件高 44px；越界与留空参数都有如实回话（「年」超出 1901 至 2100，按端点 2100 计／「年」留空，按 2100 计）；跨库检索 26 处命中并如实说明「最多显示 24 处，每部至多 3 处」，无命中给可操作的建议；系统深色下底 16,20,25／字 232,236,242；`prefers-reduced-motion` 下 22 张卡片全部可见；证据表 22 行、表头 `sticky top:73px`；b05 4755 块、文档 259,683px，六屏滚动 176ms。

**四处失礼，全部改掉：**
1. **死按钮。** 书内检索命中超过 `MARK_CAP=400` 时旧写法整批不高亮（实测「五行」666 处：提示写「过多，不逐处高亮；请加长检索词」，但上一处／下一处两枚按钮照旧亮着，点了 `scrollY` 一动不动）。改为只标前 400 处、翻检照旧，计数写「第 3 处，可翻检前 400 处，全篇 666 处」；无命中时收起两枚按钮。`blocksHtml` 加 `cap` 参数（数到上限就不再插占位符，字与偏移仍不动）。
2. **同一个词再回车没反应。** `onEnter` 每次都 `nav('reader', …)`，hash 相同则 `hashchange` 根本不触发。加 `hitStep()`：同词回车就是下一处（实测第 2→3→4 处，焦点始终留在检索框）。
3. **跳转没有落点。** 「查这一规则的出处」与著录栏反向索引都只做 `state.feat = key; nav('study')`，到页后 `scrollY=0`、焦点在 `BODY`，明细在 558px（桌面）／709px（手机）之下要人自己找。加 `landOn='#detail'`：`route()` 滚到明细并把焦点移过去（`tabindex=-1`），实测到页后 `y=474`、`detail` 顶 84px、`activeElement=detail`。
4. **返回被丢回页首。** `route()` 末尾无条件 `scrollTo(0, 0)`。改为 `scrollMemo` 记住每屏的 `scrollY`，回到同一地址就恢复；带 `fs`/`fe`/`jump`/`q` 的深链接除外，落点归高亮逻辑。实测 study→底本→返回回到 1435px，页签之间往返恢复 1200px，浏览器后退按各自记录走。

另补一处触屏：脚注里的内核链接正文高 18px 是全页最小点击区（芯片与篇名早有 `::before{inset:-9px -4px}` 扩到 46px，它没有），一并纳入 `@media(hover:none)` 扩展，实测命中区 36px。

假警报两条，记下免得再查：`#/reader` 检索「课式」零命中是真的没有（`grep -o 课式 public/data/books/*.txt` 全库 0 处），提示文案是对的；`ziwei-sihua` 这类猜的 key 会静默落回第一条规则，真实 key 是 `transformations`（`graph.json` 的 `features[].key`）。

验收（改后）：`segtest` 全部通过、`segcheck` 不变量违规 0、73/73 引用区间一致；`sloplint index.html --scope app --render --url '#/reader?book=b01'` = `0 FAIL, 0 WARN, 1 WAIVED(39b), 2 ANSWERED(F7、F22), 1 DISMISSED(41)`；impeccable `detect` 七条路由静默；`wording` 全部通过；`audit` 无 FAIL；`scan` 无符号。

## Finish review — 2026-11-15（全面改造：夜刻 · 朱墨，替换旧世界）

Disposition: **ship**. Reviewer: main thread（本机仍未注册 `impeccable_finish_reviewer` / `impeccable_documenter` 代理类型）。

本轮是 replacement，不是 refinement：`src/main.js`（895 行）与 `src/styles.css`（472 行）连同「历头 · 朱墨套印」世界整体删除，新壳为 `index.html` + `src/app.css` + `src/app.js` + `src/ui/dial.js`。旧界面从未被作为改底，六页签收为三张面孔（`#/home` 总览、`#/algo` 算法台、`#/books` 文献馆 + `#/read` 阅读），旧门牌一律重定向。

世界：深墨 `#0A0D12` 为默认相，纸色 `#F2F3F5` 一键可切（`xael.theme` 两态循环，不再有「跟随系统」——以夜刻为身份的门面不该被系统设置随时翻面）。字族两副分工（宋体说文献、系统黑说界面），`--r:2px` 一枚走全站，零投影零渐变。招牌动效三件：朱墨套准、节气环自转与扫弧、溯源之路。入场只在首幕，首幕之下各幕常驻可见（滚动门控会让整页截图与爬虫看到空白页，已禁用）。

首幕仪表 `#dial` 的每一个量都由内核历算函数当场算出：24 气按真实交节时刻定疏密（冬至前后格子明显比夏至前后窄）、内环朔望 30 格、朱针指向现居节气、六格读数＝历元／干支纪日／太阳视黄经／现居节气／下一节气／月龄（真朔起算），每 15 秒随分钟重算。没有一处写死，也没有星点、符箓或紫色渐变。

本轮修掉的实质缺陷（按影响排序）：
1. 首幕大字 `.zhu` 补 `aria-hidden`，读屏不再把标题念两遍；第二幕补 `<h2>`，标题层级不再从 h1 跳到 h3。
2. 主按钮由「朱底白字 3.67:1」改为朱底 `--on-zhu` 墨字（深墨 5.1:1、纸色 4.9:1）；`#fff` 字面量全部退令牌。
3. 书脊竖排书名与横排款识不再同处 `writing-mode:vertical-rl` 容器（此前 `a.spine` 与「N 处依据」叠字），改为竖题块 + 底部横款块。
4. 字段描边新开 `--edge` 令牌（深墨 .46、纸色 .60），实测 ≥3:1；发丝线不足以证明「这里能填」。
5. 反向索引由「芯片」改为单行网格行：规则名不截、长款识省略号收尾、全称进 `title`，行高 37px 落回 32–40px 一档。
6. 篇内检索计数芯片压缩为「第 N／X 处，全篇 Y」并 `white-space:nowrap`，不再在窄列里折成 62px。
7. 窄屏阅读正文两侧留白提到 24px（`--s5`），375px 下 `p.tp-c` 不再贴边。
8. 间距全部落回 4px 栅格（护栏带、门类行、证据档、按钮、芯片、字段、侧栏项）；补 `:active` 与 `:disabled` 两态；表头字色转 `--fg-2`。
9. `?v=` 只认 calendar / evidence 两个视图，其余回落到规则本体；历法换算进面即算，不必再点一次运行。

证据（改后，本机 `python3 -m http.server 8099 --directory dist`）：
- `_scratch/verify.mjs` 45 项全过：默认深墨、三张面孔、320/375/390/768/1280/1440/1920 七档零横向溢出、1280×800 首屏标题与主行动都在折叠线上、仪表 24/24/8 与 30 格与六格实算值、六条旧门牌重定向、22 条规则逐条运行均有输出、越界历元当场提示、证据总表 22 行、错门牌不打挂、全库检索与篇内检索、检索与反向索引控件 32–40px、窄屏留白 ≥24px、出处点开后原文标亮且溯源之路画出 14 帧、主题两态与落盘、护栏带在位、页脚四段署名、控制台零报错。
- `_scratch/wording.mjs` 九条路由 + 两处自撰文案全部通过：界面自撰文案无占卜措辞（原样引述区按选择器排除）。
- `_scratch/scan.mjs` 九条路由零装饰性符号（底本款识、著录元数据与内核证据文档按数据口径排除）。
- `_scratch/segcheck.mjs` 排版不变量违规 0；73/73 引用区间一致。
- sloplint 四张面孔：0 FAIL；唯一 REFLEX 为 49b 长款篇名在 320px 折两行，已在样式表首 40 行内记为 waive。
- impeccable detect：home 余两条 text-occlusion，即套准装置本身——`.zhu` 与 `.ink` 位置重合是这版的效果，落定后停在偏心处以 .5 透明度常驻，已 `aria-hidden` 并记为 answered；其余三张面孔静默。

文档：`DESIGN.md` 整体替换为「夜刻 · 朱墨」（frontmatter 令牌 + 8 节，全部由已交付产物反推），本契约同步替换，历史两轮评审保留在下文。
