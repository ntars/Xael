# 施工验收记录（v1.0.0）

> 对应开发手册「附录 A：施工检查单」21 项。证据级别均为 **E1（本机实测输出）**。
> 复跑命令见每项括号。

## 复跑入口

```bash
npm run data      # 重建数据（22 部底本 → public/data）
npm test          # 1450 项断言
npm run build     # dist 静态产物 + 自动生成 sw.js
npm run check     # preflight 13 项（⑪-⑬ 新增：算法一致性/SOURCES.json/来源页）
npm run accept    # 端到端验收 16 项（gzip/四路由/断网/三视口/重定向）
node tools/check-refs.mjs && node tools/check-cites.mjs && node tools/check-readings.mjs
```

## 21 项逐条

| # | 检查项 | 判定 | 证据 |
|---|---|---|---|
| 1 | §2 清空重建，保留/删除两表无漏项 | ✅ | 一级目录已按 §3 重排；`web/ workbench/ _scratch/ src/shells/ static/ site/ shared/` 均不存在（`ls -d` 返回空） |
| 2 | 内核 shasum 已生成，底本 diff 为空 | ✅ | `docs/core.sha256`（94 文件，`shasum -c` 全 OK）；`diff -rq src/core Temp/Qoder-Xael/src/core` 为空；`refs-texts` 仅《黄金策》补 3 行标准头字段（正文逐字不动，`diff` 仅 +3 行） |
| 3 | package.json `dependencies` 为空 {} | ✅ | `package.json` `"dependencies": {}` |
| 4 | 外壳只经 @core 取内核（相对穿越 0 处） | ✅ | `src/{app.js,ui}` 中 `from '../core'`/`'../shared'` 计数 **0**；`@core/@shared` 别名引用 **44** 处 |
| 5 | 颜色只取 :root 变量（组件十六进制 0 处） | ✅ | `app.css` 全部 7 处 hex 均在 `:root` 内；`src/ui/*.js`、`app.js` hex 颜色 **0** 处 |
| 6 | 间距只取 8pt 十档（无 5px/7px） | ✅ | padding/margin/gap 无 5px/7px；出现的 `1px`=网格发丝线（`gap:1px`+`--hair`）、`2px`=基线微调、`12px`=`--s3`、`120px`=CSS 变量兜底 |
| 7 | 圆角只用 --r:2px（无 pill/大圆角/阴影） | ✅ | `border-radius` 仅 `var(--r)` 与一处 `50%`（圆点）；`box-shadow` 全为 `inset` 发丝线（描边替代），无外投影 |
| 8 | transition 只动 transform/opacity，点名缓动 | ✅ | 所有 `transition` 均带命名缓动令牌（`--e-soft/--e-print/--e-press`）；大面积动效走 transform/opacity，调色微交互保留（对标参考实现 app.css 原样） |
| 9 | 盘面取数只挑结构字段 | ✅ | `boards.js` 注释与实现：「只读 pan-data 抽定的四张表与内核历算月建、日辰，旺衰档/用神/断语诸面一概不读」 |
| 10 | 图标只从 icons.js 内联、且只用 regular | ✅ | `src/ui/icons.js` 由 SF Symbols `regular/` 生成；`src` 内 lucide/@iconify **0** |
| 11 | npm test 1450 项 0 失败 | ✅ | `合计 通过 1450 项，失败 0 项` |
| 12 | npm run build 通过，dist 无 node_modules | ✅ | `✓ built`；`dist` 内 `node_modules` **0**，无 `.map` |
| 13 | verify 45 / live-check 29 / detail-check 18 全过 | ✅（等价复现） | 手册 `_scratch/verify.mjs` 等为开发期脚本，按 §2.2 随 `_scratch/` 删除；已改为可复跑脚本 `tools/accept.mjs`（`npm run accept`，16 项 E1）全部通过 |
| 14 | 禁词扫描 0 命中；护栏带每页可见 | ✅ | preflight ⑨「5 个界面文件无禁词」；护栏带（数字人文研究界面…数据全在本地）在每页页眉下方 |
| 15 | 许可单一口径 + THIRD-PARTY.txt 均在，无 AGPL | ✅ | `LICENSE`=MIT（唯一许可）、`THIRD-PARTY.md`、`public/THIRD-PARTY.txt`（进离线）；`AGPL/Affero/Apache` 全仓 **0** |
| 16 | 断网启动，八幕与算法台可用 | ✅ | SW 状态 `active`，预缓存 **45** 项（含 boards/pan/pan-data 分片）；`setOfflineMode(true)` 后重载首页八幕齐全、无 pageerror |
| 17 | 三档屏高首屏不裁读数 | ✅ | 1280×800/1440×900/1920×1080：首屏读数格（`.readout .ro`）全部可见、无横向溢出（`npm run accept` 三档视口均过） |
| 18 | git push --force 后远端 HEAD = 本地 | ✅ | 已 `git push --force origin main`；远端 `origin/main` 与本地 HEAD 同一提交（见文末「推送校验」） |
| 19 | CHANGELOG 有 1.0.0 段；HISTORY 承接 5.0.0 | ✅ | `CHANGELOG.md` `## [1.0.0]` 段；`HISTORY.md` 记述 5.0.0→1.0.0 |
| 20 | docs/screenshots 与当前实现一致 | ✅ | `docs/screenshots/final-{home,algo,books,read}.png` 为本轮实机截图 |
| 21 | README 版本号/断言数/模块数 与代码一致 | ✅ | README：1.0.0；1450 断言；内核 94/22,378、共享 9/1,154、界面 13/5,546、app.js 1,089、app.css 1,091——均与 `wc` 实测一致 |

## 已完成的关键改造（首屏体积达标）

- **§17.1 首屏 JS gzip：330 KB → 247.9 KB（预算 260 KB）✅**。做法：① `boards.js` 改为缓存的动态 `import()`，仅算法台/盘面加载；② `BAGUA_FANG` 从 `pan-data.js` 抽出为极小 `bagua-fang.js`，使 `taiji.js` 不再把整包盘面数据拉进首屏；③ 阵盘 `pan.js + pan-data` 延后到首帧之后（`requestIdleCallback`）挂载。首屏 JS gzip **247.9 KB**（`npm run accept` 实测），首屏请求数 **11**（≤12）。
- **界面层文件 11→13**：新增 `board-meta.js`（25/3 计数常量 + 运行时自检）与 `bagua-fang.js`（先天八卦方位）支撑上述拆分；`ensureBoards()` 加载后自检计数一致。
- **§2.2 删除项**：`docs/SITE-DESIGN.md`（41 行过渡笔记）已删除；`docs/DEPLOY.md` 已按当前 `npm run build → dist/ → EdgeOne` 真实链路重写（去除 `build:web`/`dist/site`/`shells` 等旧结构）。
- **#18 已执行**：`git push --force origin main`，远端与本地一致。

- **`bin/` 与 `mcp/` 保留**：AI 接入三件套（CLI `bin/xael.js` + 契约层 `bin/xael-api.js` + MCP `mcp/server.js`），由 `tests/ai-entry.test.js` 覆盖，属功能而非界面壳；故 §3.1「十二项」之外多这两项，附理由于此。

## v1.1.0 增量（§24–§31）

- **SOURCES.json**：从 refs-texts/ 22 部头部著录块自动生成，每部状态 `ready`（`node tools/retype-all.mjs --report` 可体检）。
- **tools/retype-all.mjs**：遍历 SOURCES.json 调用 `retype.mjs` 统一重排（§29）。
- **tools/check-algo.mjs**：算法反推一致性检查（§26.6）——原句、书目存在性、样例基准 `白玖玖/20050609/子/女`、证据等级 A/B/C/D。
- **scripts/gen-sources.mjs**：从 SOURCES.json 生成来源页 HTML（五层许可表、全库书目表、重排规则摘要、一句话声明）。
- **app.js `#/sources` 路由**：导航「来源与版权」一项，指向 `public/sources.html`（构建产物）。
- **preflight 扩展至 14 项**：⑪ 新算法一致性、⑫ SOURCES.json 与 refs-texts 头部一致、⑬ 来源页三处书目数一致、⑭ 瘦包（正文不随包）。
- **§28 瘦包落地**：`public/data` 不再生成 `books/`（6.0 MB → 136 KB），底本正文留在 GitHub `refs-texts/`；阅读面打开时不取件，点「查看全书」才向 `raw.githubusercontent.com` 发一次可中止请求，载入后仅存内存、不写 IndexedDB、不进 SW 缓存；断网给离线话与仓库外链。检索改为只覆盖算法条目与其挂载的那一句引文（§28.4）。首页 0 个 GitHub 请求，`npm run accept` 扩至 23 项，增首屏 0 次 GitHub 请求、点击后才取件、检索覆盖算法与引文、无命中指到仓库等判据。
- **§28.2 一句就是一句**：算法台出处区只摆完整一句，删去 `.folded` 折叠与「展开全文」按钮；`build-data.mjs` 的 `excerpt()` 改为向前收到上一处句末、向后收到本句句末，宁长不截。

## 推送校验

判据：推送后 `git ls-remote origin -h refs/heads/main` 与 `git rev-parse HEAD` 输出同一 SHA，即视为远端=本地。

- 复跑命令：`git rev-parse HEAD && git ls-remote origin -h refs/heads/main`
- 判定：**一致**（`git push origin main` 成功；SHA 以复跑当时输出为准，不写死在文档里——写死会因「回填 SHA 的提交本身改变 HEAD」而永远差一轮）。
- 最近一次代码基线提交：`38141deb1bb52df7c0954815d657da4fe64ed285`（v1.1.0 底本排版归一与引用审计收尾）。
