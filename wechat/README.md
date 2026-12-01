# HelloR 微信图文

把 `content/hello-r-XXXX.md` 发到公众号「R语言与可视化」（中控名 `epi-stats`）的**图文**草稿，需要时再**群发**。不是 daily-r 那种贴图（`newspic`）。

Node.js 22，无额外 npm 依赖。草稿和群发是两个独立命令，存草稿不会群发。

```bash
npm test
node scripts/wechat.mjs preview 0008    # 只看标题、摘要和 HTML，不调接口
node scripts/wechat.mjs draft 0008      # 上传正文图与封面，写入草稿
node scripts/wechat.mjs mass 0008       # 对已有草稿做全员群发
```

不写期号时：`draft` 取尚未存草稿的最早一期；`mass` 取已有草稿、尚未群发的最早一期。

本地把 `wechat/.env.example` 复制为 `wechat/.env` 并填写。密钥不要进仓库。`draft` 需要本机 IP 在微信白名单内，并配置 `TOKEN_CENTER_URL`、`TOKEN_CENTER_API_KEY`。`mass` 另需 `RELAY_URL`、`RELAY_API_KEY`，经国内中转调用 `message/mass/sendall`。

封面默认用该期第一张 png/jpg（正文里的 GIF 只作插图，不用作封面）。`wechat/state.json` 记录草稿 ID、群发 ID，避免重复提交；请求前会写 `pending`，失败时先核对公众号后台再改状态。
