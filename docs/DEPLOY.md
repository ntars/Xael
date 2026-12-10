# 部署说明

本项目已收敛为**单出口**：仓库根目录的网页版（PWA）。原生 ES2020+，Vite 构建，运行时**零依赖**。
内核在 `src/core/`（与平台无关），外壳只负责交互与渲染。

## 一、构建

```bash
npm install       # 只装开发依赖（Vite 等），运行时零依赖
npm run build     # = prebuild: node scripts/build-data.mjs → vite build → node scripts/gen-sw.mjs
```

产物写入 `dist/`（已在 `.gitignore` 排除，**不入库**，由构建生成）：

```text
dist/index.html          站点入口
dist/assets/             app.js / app.css 及按需分片（boards / pan / pan-data）
dist/data/               books.json / graph.json / reverse.json / evidence.json / books/*.txt
dist/sw.js               构建期生成：文件名哈希作缓存版本，逐文件预缓存
dist/manifest.json  offline.html  404.html  THIRD-PARTY.txt  图标四档（*.png *.svg）
```

## 二、EdgeOne Pages 部署

1. EdgeOne Pages 新建项目，绑定 GitHub 仓库 `ntars/Xael`，**生产分支 `main`**；
2. 构建命令填 **`npm run build`**，**输出目录填 `dist`**；Node 版本 ≥18（见 `package.json` `engines`）；
3. 绑定自定义域名并开启 HTTPS。

向 `main` 推送即触发 EdgeOne 构建。**部署链路不依赖任何 GitHub Actions**：仓库内无 `.github/workflows/`，也不使用 GitHub Pages（不使用 pages 分支、不建 Pages 工作流）。

## 三、推送前自检（可本地复跑，全绿再推）

```bash
npm run data      # 重建数据（22 部底本 → public/data）
npm test          # 1450 项断言，Node 直跑，无测试框架
npm run build     # 产物 + sw.js
npm run check     # preflight 10 项
npm run accept    # 端到端验收：首屏 gzip 预算 / 四路由 / 盘面与视图 / 断网 / 三视口 / 旧门牌重定向
```

## 四、本地预览

```bash
python3 -m http.server -d dist 8080
```

Service Worker 需 `https` 或 `localhost`；用 `file://` 直接打开会跳过离线缓存。
