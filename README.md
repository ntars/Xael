# 玄玖灵犀 Xael

> 玄之又玄，众妙之门。
>
> 演乾坤 · 知天命。

**Xael**（玄玖灵犀）是本地离线的中华文化术数**文献库**，兼作文献整理、校勘与数字化演算工具。它在你的设备上把历法换算、四柱八字、紫微斗数、奇门遁甲、大六壬、六爻、梅花易数、玄空飞星与黄历择吉**从零算一遍**——不查表、不联网、不调用任何第三方术数接口。

[![Version](https://img.shields.io/badge/version-1.1.0-fb8500.svg?style=flat-square)](https://github.com/ntars/Xael/releases)
[![GitHub license](https://img.shields.io/github/license/ntars/Xael?style=flat-square)](./LICENSE)
[![JavaScript](https://img.shields.io/badge/javascript-ES2020%2B-F7DF1E.svg?style=flat-square&logo=javascript&logoColor=black)](https://developer.mozilla.org/docs/Web/JavaScript)
[![Dependencies](https://img.shields.io/badge/dependencies-zero-brightgreen.svg?style=flat-square&color=6da86a)](#)
[![Tests](https://img.shields.io/badge/tests-1450%20assertions-blue.svg?style=flat-square)](#)
[![PWA](https://img.shields.io/badge/PWA-installable-5A0FC8.svg?style=flat-square)](#)
[![Vite](https://img.shields.io/badge/Vite-5-646CFF.svg?style=flat-square&logo=vite&logoColor=white)](https://vitejs.dev/)

| | |
|---|---|
| 产品 | 玄玖灵犀 Xael |
| 版本 | 1.1.0（夜刻·黑白，PWA 单壳） |
| 状态 | 1.1.0：`1.0.0` 的形态与技术不动，`1.1.0` 的出处可查之上再补——十二支门类全部落地 33 项可运行算法（含太玄/七政/八宅/建除/金口/梦/灵棋/相法/命名/五运六气/签占十一独立模块网页接线）、19 条实质算法，并纠正 2 处 `-core` 错表（紫微主星间隔布、六壬十干寄宫）、归一 12 部底本 front-matter 标点；511 部著录，零运行时依赖 |
| 仓库 | <https://github.com/ntars/Xael> |
| 官网 | <https://x.ntars.cn/> |
| 形态 | 浏览器 PWA（可安装、离线可用），单壳；不含小程序 / uni-app |
| 许可 | MIT（全仓库单一许可，不按目录区分；品牌与界面归星玖工作室 Ntarstudio） |
| 运行时依赖 | 零（`package.json` 的 `dependencies` 为空对象，运行时不加载任何 npm 包） |
| 规模 | 内核 114 个模块约 24,191 行（含自研天文数据表）；共享层 9 个模块约 1,154 行；界面层 13 个模块约 5,546 行；外壳 `app.js` 1,146 行、`app.css` 1,089 行 |

---

## 这是什么

一个**数字人文研究界面**：把库内公版古籍（`refs-texts/`）当作单一真源，把其中写明的历算与式盘构造规则用程序复现一遍，并让每条结论都能点回原书原文。它不是占卜服务，不提供预测或建议。

- **19 条实质算法**：历法换算、四柱干支、十神、大运、子平格局、神煞、紫微安星 / 四化、奇门时家 / 日家 / 刻家 / 年月 / 飞盘 / 宝鉴、六壬、六爻、梅花、玄空飞星、黄历择吉等，按十二支分组呈现；每条挂证据档（A/B/C/D），`node tools/check-algo.mjs --all` 输出「实质算法 19 条，待反推空壳 0 条」。
- **511 部底本著录，正文不随包**：每部书著录年代作者、公版依据、篇幅、句读处理；正文留在仓库 `refs-texts/`，阅读器点「查看全书」时按需取回（可中止、不落盘）。首屏因此从 6.0 MB 降到 136 KB。
- **三类查核当场做**：校勘、换算、复原都在浏览器里本地完成，输入不上传、不记录。

## 视觉

「夜刻 · 黑白」深墨一相：`color-scheme: dark`，底色 `--bg:#0a0d12`、前景 `--fg:#e9edf4`，宋体 / 黑体系统字族，8pt 栅格（`--s1…--s10`），无阴影、无主题切换。图标为 Apple **SF Symbols（regular 字重）** 内联 SVG，构建期打进包，运行时不发任何图标请求。

## 快速开始

```bash
node -v            # 需 ≥ 18
npm install        # 仅装开发依赖（Vite 等），运行时零依赖
npm run data       # 由 refs-texts/ 生成 public/data/（books.json / graph.json / reverse.json / evidence.json；正文不产物化）
npm run dev        # 本地开发预览
npm run build      # 产出静态 dist/ 并生成离线 sw.js
npm test           # 单测 1450 项断言，0 失败
npm run check      # 发布前自检 14 项（版本真源 / 断言数 / 引用 / 读法 / 不变量 / 产物 / 瘦包）
npm run accept     # 端到端验收 23 项（与上面的单测断言数是两套口径，不可互相替代）
```

## 数据管线

```
refs-texts/*.md  ──(scripts/build-data.mjs)──▶  public/data/books.json   （511 部书目著录）
                                              public/data/graph.json     （功能⇄底本引用图谱）
                                              public/data/reverse.json   （底本⇄功能反查）
                                              public/data/evidence.json  （出处证据表）
```

正文**不进 `public/`**：`build-data.mjs` 只在构建期把单书正文写到 `.work/books/` 供工具自用，运行期由阅读器按需向 GitHub 取（§28 瘦包）。

`public/data/` 是构建产物，`npm run data` 会从头覆盖，不要手改。构建后 `scripts/gen-sw.mjs` 扫描 `dist/`，按内容哈希生成离线缓存的 `sw.js`。

## 目录结构

```
index.html              入口
vite.config.js          构建配置（@core / @shared 别名）
src/
  core/                 算法内核（纯逻辑，不认识 DOM）
  shared/               共享层（存储 / 设置 / 导出 / 会话）
  app.js  app.css       外壳
  ui/                   界面模块（盘面、仪表、图标、PWA 等）
public/                 静态资源（data / icons / manifest.json / THIRD-PARTY.txt / offline.html / 404.html）
scripts/                数据管线与 SW 生成
tests/                  测试（Node 直跑，零依赖）
tools/                  自检工具（引用 / 读法 / 不变量）
refs-texts/             公版底本（单一真源，只读）
docs/                   设计 / 校勘 / 证据等文档
```

## 许可

全仓库采用 **MIT** 许可，不按目录区分，不存在第二套许可。源码、文档、测试与构建脚本统一适用，全文见 [`LICENSE`](./LICENSE)。

MIT 只给代码权利：底本原文属公版，整理、标点与数字化成果归星玖工作室，不随代码许可授予；品牌与界面设计保留所有权利；图标为 Apple SF Symbols（regular 字重）的轮廓，版权归 Apple Inc.，本项目不因 MIT 而对其再许可。第三方组件与上述归属的逐项披露见 [`THIRD-PARTY.md`](./THIRD-PARTY.md)，随包分发的副本为 [`public/THIRD-PARTY.txt`](./public/THIRD-PARTY.txt)。

## 声明

本项目面向科技史与古籍文献研究，全部输出均为对公版底本的引述与算法复现，**不构成任何建议或决策依据**。
