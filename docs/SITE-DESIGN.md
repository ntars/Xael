---
name: 玄玖灵犀 · 历算文献官网
description: 以 Qoder 工作台为版式与交互依据、由 Xael 本地内核直接驱动的静态官网
colors:
  night: "#0a0d12"
  night-2: "#0d1219"
  night-3: "#131a25"
  wash: "#101722"
  fg: "#e9edf4"
  fg-2: "#a9b4c4"
  fg-3: "#8b96aa"
  yang: "#f5f7fa"
  hui: "#b8c3d2"
  on-yang: "#0a0d12"
  warn: "#c3ccd8"
typography:
  song: "Songti SC, 宋体, SimSun, Source Han Serif SC, Noto Serif CJK SC, serif"
  ui: "-apple-system, BlinkMacSystemFont, PingFang SC, Hiragino Sans GB, Microsoft YaHei, sans-serif"
---

# 官网设计规范（迁移自 Qoder 工作台）

官网只采用「夜刻 · 黑白」一相：深墨为底，白标记内核当场算出的量，灰承担次级信息。
界面文案只用中文规范标点，解释口径为「数字人文研究界面，非占卜服务」。

## 页面

- `#/home`：总览。大字标题、节气仪表、太极中宫、真实计数、七类算法长廊、书脊、证据三档。
- `#/algo`：算法台。22 条规则按七类分组；`?k=` 选规则，`?v=calendar|evidence` 看换算与证据总表，`?p=hetu|bagua|fenye` 看三幅不依算法的图。
- `#/books`：文献馆。22 部公版底本全文检索与书目。
- `#/read?book=bNN`：阅读器。44em 正文 + 248px 著录栏；窄屏塌为单列。

## 门禁

1. 首页与算法台在 1280×800、1440×900、1920×1080 的折叠线内。
2. 390px 首屏整盘入屏，可点「看清」回到原大横滑。
3. 键盘可达：导航、规则、书脊、图格均可聚焦。
4. 逐元素色相极差为 0；无 emoji、箭头、间隔号作装饰。
5. 22 条规则逐条运行无异常；点击出处能跳到原文偏移。
6. 22 部底本标题、著录、目录、正文四段完整；阅读器展示的分段与标点均标为整理者所加、非底本原有；重排前后去标点字序守恒，引文锚点不依赖新增标点。
7. 上述门禁以 `node tools/build-site.js`、`node tools/preflight.js` 与专项审计的程序化结果为当前证据；浏览器实测、真机与公网发布须另行登记，未执行时不得宣称完成。
