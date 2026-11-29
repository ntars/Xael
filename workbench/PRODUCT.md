# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Stack

Vite 5 static build (`base: './'`, hash routing so the site needs no SPA fallback), vanilla ES modules, zero runtime dependencies. Kernel is imported directly from the author's own project `ntars/Xael` (computational core Apache-2.0, shells and tooling MIT; the 22 classical texts are public domain while the edition's collation and punctuation stay all-rights-reserved), from `src/core/calendar/*` and `src/core/features/render/index.js`. Content pipeline: `scripts/build-data.mjs` emits `public/data/{books,graph,reverse,evidence}.json` plus per-book text shards. Hosted on Qoder Sites as a static artifact.

## Users

Primary: 科技史 / 古籍文献方向的研究者与研究生, opening the workbench to read a specific classical passage and verify the rule that generated a quotation, in a desktop browser during desk work.

Secondary: 2026 Qoder 高校创造力大赛 (StudyHack) 评委 — they evaluate in one sitting, from a public URL, and need to see the mechanism working rather than described.

Inferred from the user's brief rather than an interview round (the user instructed the agent to proceed without further questions); re-confirm before changing a product decision.

## Product Purpose

展示 22 部公版中华历算 / 术数古籍,并把每一部对应的自研算法挂在原文上:既能纯阅读,也能用结构化历元入参复算出结果,并逐条回溯到出处。成功 = 读者能在几分钟内自己完成「读原文 → 复算 → 核出处」这个闭环。

## Positioning

每条断语都可点击回到底本原句,每个结果都由确定性规则从历元入参直接复算 —— 「可溯源 + 可复算」是同类在线排盘工具无法照抄的机制,因为它们的算法与文本是黑箱。

## Operating Context

桌面浏览器为主,单页 6 个视图:文献 ⇄ 算法、古籍底本、算法复现、历法演示、证据分级、定位与边界。数据全部在本地,无登录、无后端、无埋点。引用索引由离线管线生成 (`tools/check-cites.mjs` 同一套归一化 / 异体字 / 别名规则)。

## Capabilities and Constraints

- 22 项算法全部可运行,入口统一为结构化历元表单(年月日时分 + 乾/坤 + 可选事类参数),不使用自然语言指令输入。
- 硬性合规约束(用户原话:「必须要全方位避免」歪到算命):界面不得出现占卜类操作词;结果一律框定为「古典文本引述 + 确定性规则复现」。`main.js` 的 `neutralize()` 只做显示层替换,内核文本与引用完整性不动(含真实书名《奇门遁甲预测学试行教材》)。
- 交付物不得引入外部字体 / 图片 CDN;需自托管或内联。
- 内核、22 部底本全文、证据分级表为既有事实,不得改写或夸大;底本未精校需保留核影印本提示。
- 已发布站点复用同一 projectId `01a1dacc-e0fb-7469-83dd-8c6980f0bb5d`,公开访问模式保持;每次内容变更用新 action,不新建站点。
- 大赛提交截止 2026-11-30 18:00(UTC+8)。
- 开放决定:本次重设计的视觉世界尚未记录在 DESIGN.md(将在构建完成后由 documenter 生成)。

## Brand Commitments

- 用户明确绑定且必须保留:「排版等问题还是有很多」需修复;扁平、未来科技感的视觉;大胆留白;Apple HIG 作为最后的细节数值收口;MorphIcons 作为图标引擎。
- 署名要求(用户原话):「标注清楚是本人的开源项目,只是在大赛之前就发布到 github 了」—— 页脚必须保留 ntars/Xael 内核出处与「界面与文献数据管线本次大赛期内以 Qoder 新建」。
- 名称:玄玖灵犀 · 历算文献工作台 (Xael Workbench)。

## Evidence on Hand

- 22 部底本全文:`workbench/public/data/books/b01..b22.txt`(随包发布,共约 7.2 MB,作者明确授权覆盖 refs-texts 的「不入发布包」铁律)。
- 引用图谱:`workbench/public/data/graph.json` —— 83 条边 = 78 命中 + 5 整书引用 + 4 库外 + 1 未命中(100% 已归类)。
- 证据分级:`docs/EVIDENCE-MAP.md` 的 A(原书直证)/ B(结构自洽)/ C(库外通行)三级,22/22 已对齐。
- 已发布公网地址 https://xael-workbench-x5j5qi7w8ur.qoder.zone;`workbench/screenshots/{study,algo}.png` 为上一版截图,重设计后需重拍。
- 不存在、不得虚构:用户量、引用量、学术背书、精校版本、第三方评测。

## Product Principles

- 可复算优先:任何结论都必须能从同一入参重新得到,否则不进界面。
- 出处即交互:引用不是脚注,是可点击回到原句的对象。
- 中性表述是产品边界,不是装饰:措辞决定这个工具是研究工具还是别的什么。
- 保留内核真相:显示层可以做语言中性化,算法与文本事实不改。
- 一屏能说清机制,就不加第二层说明。

## Accessibility & Inclusion

中文长文阅读场景:正文可读字号与行高、稳定行宽、正文对比度 ≥4.5:1、键盘可达与可见焦点、动效需尊重 `prefers-reduced-motion`。无既有 WCAG 合同要求,以上按研究工具应有的水平执行。
