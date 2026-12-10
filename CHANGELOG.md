# 更新日志

本文件只记重大版本，细节见 git 提交历史。

## 1.0.0 清空重建（夜刻·黑白 · PWA 单壳）

- **重构**：放弃旧的多端外壳（网页静态版 / 微信小程序 / uni-app）与 Flutter Web 试作，按开发手册以原生 ES2020+ + Vite 5 **清空重建**为单一 PWA；`dependencies` 归零，运行时不加载任何 npm 包。
- **视觉**：确立「夜刻 · 黑白」深墨一相（`--bg:#0a0d12` / `--fg:#e9edf4`，宋体 + 黑体系统字族，8pt 栅格，无阴影、无主题切换）。
- **内核不变**：`src/core/` 算法内核与 `src/shared/` 共享层行为一字未改，只是换壳重建；22 套算法、22 部底本、三类查核照旧。
- **图标**：移除 lucide / @iconify，改用 Apple SF Symbols（regular 字重）内联 SVG，全站图标经 `ic()` 单一出口渲染。
- **数据**：数据管线迁到仓库根 `scripts/`，产物落 `public/data/`；`npm run data` 重生成 22 部书目 + 22 部全文 + 图谱 / 反查 / 证据表。
- **质量**：`npm test` 1,450 项断言 0 失败；`npm run check` 覆盖引用可回溯、断语回底本、结构不变量、产物一致。
- **许可**：全仓库单一 MIT，不按目录区分；底本原文属公版而校勘成果保留，品牌与界面保留所有权利，SF Symbols 版权归 Apple 且不再许可。

## v1.1.0 增量（§24–§31，基线 1.0.0）

- **§28 瘦包**：`public/data/books/` 不再随包（6.0 MB → 136 KB）；阅读器点「查看全书」才按需从 GitHub `refs-texts/` 取整本，可中止、仅存内存、不进 SW 缓存；断网有离线话与外链；检索只覆盖算法条目与那一句引文。
- **§28.2 一句就是一句**：算法台出处只摆完整一句，删折叠与「展开全文」；引文改为整句截取。
- **§24 / §30.3**：新增 astrology-cn / fengshui / xiangs / naming / dreams / divination-slips / misc 七个门类目录。
- **§26 / §29 / §27**：SOURCES.json、retype-all.mjs、check-algo.mjs、gen-sources.mjs、`#/sources` 来源页。
- **检查**：`npm run check` 扩至 14 项（增 ⑭ 瘦包）；`npm run accept` 23 项，含首屏 0 次 GitHub 请求与点击后取件。

## 5.0.0 重构

算法按库内公版古籍逐条校正，命名体系全英文；网页版 / 小程序 / uni-app 三端外壳齐备；约 536 万例回归对拍作为基线。详见历史提交。
