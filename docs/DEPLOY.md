# 部署说明

本项目一份内核、两个出口：仓库根目录的网页版（PWA）与 `dist/site/` 的历算文献工作台官网。内核在 `src/core/`，与平台无关；外壳只负责交互与渲染。

## 一、网页版（PWA / EdgeOne）

### 1. 构建

```bash
npm run build:web
```

产物直接写到**仓库根目录**：

```
index.html              # 站点入口
static/                 # app.js / theme.css / sw.js / 图标 / 分享图
core/                   # 内核（ESM，原样拷贝）
shared/                 # 共享层（ESM，原样拷贝）
manifest.webmanifest
offline.html  404.html  robots.txt  sitemap.xml
```

之所以放在根目录而不是 `dist/`：EdgeOne 等静态托管平台连接仓库后，默认识别仓库根目录为站点根，**无需配置构建命令与输出目录即可自动部署**，同时满足「源码即站点」的可审查性。生成物已在 `.gitignore` 中排除，不入库。

### 2. EdgeOne 部署

1. 在 EdgeOne Pages 中新建项目，绑定 GitHub 仓库 `ntars/Xael`；
2. 构建命令留空或填 `npm run build:web`，**输出目录填 `/`（仓库根）**；
3. 绑定自定义域名 `x.ntars.cn`，开启 HTTPS；
4. 若构建命令留空，请先在本地执行 `npm run build:web` 并提交生成物（不推荐，易与源码不同步）。

### 3. 产物一致性

`npm run check` 的第 ② 项会逐文件比对 `src/` 与根目录产物，任何一侧手改都会报错。

### 4. 尺寸

源码**只写 px / rem，不写 rpx**。PWA 用一套 CSS 变量与类名，值全部为 px；响应式由媒体查询完成（<360px 满宽 / 360–767 设计稿 / 768–1023 居中 640 / ≥1024 居中 720），字号恒定不缩放。设计值只有一份来源：`src/shells/pwa/static/theme.css` 的变量表。

## 二、官网（历算文献工作台）

```bash
node tools/build-site.js
```

产物写到 `dist/site/`：

```
dist/site/index.html    # 站点入口
dist/site/src/          # 官网界面源码（app.js / ui/*.js）
dist/site/core/         # 内核（ESM，原样拷贝）
dist/site/shared/       # 共享层（ESM，原样拷贝）
dist/site/public/       # NOTICE 等静态件（摊平到根）
dist/site/sw.js         # 离线缓存
```

设计规格与文案口径见 `docs/SITE-DESIGN.md`。该产物与根目录 PWA 并存，互不覆盖；部署时把 `dist/site/` 作为独立站点的输出目录。

## 三、本地开发

```bash
npm test            # 1,449 项断言，Node 直跑，无测试框架
npm run build       # 网页
npm run check       # 九项发布自检
npm run check:cites # 文献引用审计
python3 -m http.server 8080   # 起本地静态服务预览网页版
```

Service Worker 需要 HTTPS 或 `localhost`；直接用 `file://` 打开会跳过离线缓存。
