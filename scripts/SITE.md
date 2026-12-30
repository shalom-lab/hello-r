# HelloR 往期档案站

把 `content/hello-r-XXXX.md` 和 `images/` 生成一个静态的往期档案站，输出到 `site/`。
`site/` 是生成结果，已加入 `.gitignore`，不需要手工修改。

## 生成

```bash
npm ci                      # 首次需要，安装 sharp
node scripts/build-site.mjs # 或 npm run site:build
```

生成内容：

```text
site/
├── index.html              往期封面墙，按月份分组
├── issues/XXXX/index.html  各期阅读页
├── covers/XXXX.jpg         各期竖版封面（800×1120）
├── images/                 各期配图（从 images/ 复制）
├── assets/site.css         样式（源文件是 scripts/site.css）
├── assets/theme.js         主题切换（源文件是 scripts/site-theme.js）
├── assets/wordmark-dark.png 深色主题的顶栏字标
├── assets/wordmark.png     从 images/banner.png 裁出的 HelloR 字标
└── .nojekyll
```

## 本地预览

```bash
python3 -m http.server 8765 --directory site
```

然后打开 http://localhost:8765/ 。页面全部使用相对路径，部署在
https://shalom-lab.github.io/hello-r/ 这样的子路径下也能正常访问。

## 页面配色

首页和阅读页顶栏都可以切换配色，共四套：暖灰褐（#d5c6af）、亚麻色（#e3d9c7）、深暖灰（#39332d）和浅灰蓝（默认，#cbd5de）。
选择保存在浏览器 localStorage 的 `hellor-theme` 中。主题只改变页面，封面始终使用同一套纸色版式。

## 新出一期之后

周一新一期写进 `content/` 并放好 `images/XXXX/` 后，重新运行生成命令即可，
首页、封面和阅读页都会自动加上这一期。不需要按期号登记封面图或裁切框。
日期取该文件在 git 中首次加入的日期，所以要在提交之后再生成，并保证有完整的 git 历史。
如果拿不到可靠的 git 历史，日期退回固定的 1970-01-01，构建不会失败。

封面版式每期相同：纸色底、左上 HelloR 字标、右上期号、双横线、中间配图、下方看点、底部日期。

封面图从该期正文引用、并且位于 `images/XXXX/` 的配图里自动挑选：
1. 优先横向图。
2. 去掉图片自身四周的大块纯色留白，不裁掉图的内容，也不拉伸。
3. 在去留白后的比例里，优先选放进封面图框后占用面积更大的图。
4. 缩小后碎色块特别多的界面截图或密表会降低优先级，避免封面上看不清。
5. 分数接近时，取正文中更靠前的配图。

封面用 SVG 排字，再由 sharp 合成，需要系统装有中文字体（本机为 Noto Sans CJK SC
和 Noto Serif CJK SC）。

## 发布

`.github/workflows/pages.yml` 会在推送到 master 后重新生成并发布到 GitHub Pages。
它不会自动开启 Pages：需要先在仓库 Settings → Pages 把 Source 设为 GitHub Actions。
