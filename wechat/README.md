# HelloR 微信图文

把 `content/hello-r-XXXX.md` 发到公众号「R语言与可视化」（中控名 `epi-stats`）的**图文**草稿，需要时再**群发**。不是 daily-r 那种贴图（`newspic`）。

排版与 RPost **同款**：`markmuse-wechat`（内部 Playwright/Chromium）+ `wechat/themes` 轮换。草稿/预览经 `markmuse-wechat` 排版，需要 Playwright Chromium（draft workflow 会安装；本机先 `npx playwright install chromium`）。**群发**只调中转 API，不排版、不启动浏览器。

```bash
npm test
npm ci
npx playwright install chromium   # 本机 preview/draft 需要
node scripts/wechat.mjs preview 0008
node scripts/wechat.mjs preview 0008 ink
node scripts/wechat.mjs draft 0008
node scripts/wechat.mjs mass 0008
```

不写期号时：`draft` 取尚未存草稿的最早一期；`mass` 取已有草稿、尚未群发的最早一期。

## 微信公众号草稿与群发排期

每周五运行两次独立任务，按北京时间排期（cron 写成 UTC，避免时区字段兼容问题）。

### 03:00 上传一篇草稿（`0 19 * * 4` UTC）

- **定时选稿**：取 `content/` 中尚未写入 `wechat/state.json` 草稿（无 `media_id`）的最早一期。没有待上传期号就跳过。
- **手动选稿**：在 GitHub Actions 的 [Upload WeChat draft](../.github/workflows/wechat-draft.yml) 中 Run workflow，填写 `issue_id`。可指定 `theme_id`，留空则正文主题、宽图模板、方图主题按序轮换（也可用环境变量强制指定）。
- **上传成功后**：在 `wechat/state.json` 记录 `media_id`、`drafted_at`（UTC）、正文主题、封面宽图/方图搭配，并更新 `_meta.lastTheme` / `lastCoverTemplate` / `lastSquareTheme`。

### 11:30 群发一篇（`30 3 * * 5` UTC）

- 从台账选已有 `media_id`、尚未 `msg_id` 的草稿，按期号从早到晚取一篇。
- 即使当天凌晨没有上传成功，中午仍可发送以前的待发草稿。没有待发草稿就跳过。
- 在 [群发工作流](../.github/workflows/wechat-mass.yml) 中也可手动运行。填写 `issue_id` 可指定一篇，留空沿用上述顺序。
- 微信接受群发请求后，台账写入 `msg_id` / `msg_data_id`、`mass_sent_at`。

仓库 Secrets：`TOKEN_CENTER_URL`、`TOKEN_CENTER_API_KEY`；群发另需 `RELAY_URL`、`RELAY_API_KEY`。成功后会回写并提交 `wechat/state.json`。

## 排版与链接

- 正文经 `markmuse-wechat` 转成带内联样式的微信 HTML
- 主题 CSS 在 `wechat/themes/`，按文件名**轮换**；上次主题记在 `wechat/state.json` 的 `_meta.lastTheme`
- 外链：包名加粗；`仓库`/`文档`/`在线书` 为「标签：下一行 \`URL\`」（微信外链不可点，方便复制）
- 转微信时去掉文首「## 目录」、去掉「## 内容」并把其下栏目升为二级标题；砍掉 `---` 及之后原文
- 文末顺序：正文 → `toc/混合-for图文.html` → 固定关注语引用块

## 往期 TOC

统一维护仓库根目录 [`toc/`](../toc/)：

- `toc/混合-for图文.html`：公众号往期链接 HTML 片段
- 发草稿时原样拼到正文末尾；脚本不自动生成该文件

## 配置

本地把 `wechat/.env.example` 复制为 `wechat/.env` 并填写。密钥不要进仓库。`draft` 需要本机 IP 在微信白名单内（或走 Actions），并配置 `TOKEN_CENTER_URL`、`TOKEN_CENTER_API_KEY`。`mass` 另需 `RELAY_URL`、`RELAY_API_KEY`。

封面由 [`scripts/cover-maker.mjs`](../scripts/cover-maker.mjs) 生成：左 **900×383** 宽图 + 右 **383×383** 方图拼成一张上传，草稿带 `pic_crop_235_1` / `pic_crop_1_1`。

- 宽图模板：`photocard` / `swiss` / `signal` / `cobalt` / `paper` / `minimal` / `spectrum`
- 方图主题：`dusk` / `gold` / `sky` / `mint` / `coral` / `paper`（仅 HelloR / 第N期）
- 搭配：默认按列表**顺序轮换**（`_meta.lastCoverTemplate` / `lastSquareTheme`）；`HELLO_R_COVER_PICK=random` 改为随机；也可用 `HELLO_R_COVER_TEMPLATE` / `HELLO_R_SQUARE_THEME` 强制指定
- 正文排版主题仍按 `wechat/themes/` 文件名顺序轮换（`_meta.lastTheme`）

```bash
npm run cover:list
npm run cover:preview-all   # 宽图板 + 方图主题板 + _pair → wechat/_cover-maker-out/
npm run cover:stress
```

公众号标题去掉 `HelloR` 前缀，形如 `第008期｜看点`。`wechat/state.json` 记录草稿 ID、群发 ID、主题；请求前会写 `pending`，失败时先核对公众号后台再改状态。
