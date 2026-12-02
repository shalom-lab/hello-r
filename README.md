# HelloR

<div align="center">

[![GitHub](https://img.shields.io/badge/GitHub-shalom--lab%2Fhello--r-181717?logo=github)](https://github.com/shalom-lab/hello-r)
[![R](https://img.shields.io/badge/R-language-276DC3?logo=r)](https://www.r-project.org/)
[![WeChat](https://img.shields.io/badge/公众号-R语言与可视化-07C160?logo=wechat&logoColor=white)](wechat/README.md)

</div>

> 分享实用的 R 语言包、教程、博文等，记得收藏，用到再翻看。  
> 兴趣是最好的老师，**HelloR** 帮你更快摸到 R 的乐趣！

灵感来自 [HelloGitHub](https://github.com/521xueweihan/HelloGitHub)。英文社区已有 [R Weekly](https://rweekly.org/)（偏博客）；**HelloR** 专挑可点仓库，中文短介绍。

## ✨ 硬规矩

每条条目必须满足：

1. **可点链接**：仓库主页必给；有文档站再加「文档」链接
2. **配图**：须体现产品特殊界面/输出的截图或文档示例图；禁止 GitHub Open Graph / social preview 那种仓库名片图。图片放在 `images/期号/`
3. **文风**：`编号、[仓库名](url)：一句话钩子。` + 两三句说明
4. **每期标题**：形如 `# HelloR 第001期｜……`（要有「第」；期号三位；后接概括看点）。**微信公众号标题硬上限 64 字**；建议 **≤28 字**。README 目录表需同步更新
5. **公众号开场/落款**：开场统一三段（欢迎语 +「先看见一种可能」理念 + 本期定位）；落款欢迎关注「R语言与可视化」。微信脚本也会强制套用同一开场

没有图或没有链接的条目，不进当期。条目以实用的 R 包、教程、博文为主，不绑死 GitHub 或某一周刊/榜单。

## 🗓️ 更新节奏

- **持续更新**（不绑死某一固定星期写稿）
- 每期约 **5** 条，宁缺毋滥
- 栏目：可视化 · 表格与报告 · 统计与建模 · 交互 / Shiny · 实战案例 · 开源书
- **公众号发布**：每周五自动草稿 / 群发，见 [wechat/README.md](wechat/README.md)

## 📚 内容

| 期号 | 看点 |
|------|------|
| [HelloR 第001期｜拖拽作图与动画](content/hello-r-0001.md) | 5 条：拖拽作图、动画与拼图配色 |
| [HelloR 第002期｜Table1与模型检查](content/hello-r-0002.md) | 4 条：Table1、简历、模型检查与拼图 |
| [HelloR 第003期｜Shiny与地图实战](content/hello-r-0003.md) | 4 条：Shiny、顶刊复刻与地理计算 |
| [HelloR 第004期｜表格、缺测与Shiny主题](content/hello-r-0004.md) | 5 条：gt、交互 ggplot、缺测图、边际效应与 bslib |
| [HelloR 第005期｜生存曲线、填补与中文作图](content/hello-r-0005.md) | 5 条：生存曲线、中文作图、Word 表格、多重填补与 R4DS |
| [HelloR 第006期｜出版图、ROC与数据清理](content/hello-r-0006.md) | 5 条：出版图、森林图、模型表、ROC 与 Excel 清理 |
| [HelloR 第007期｜期刊配色、热图与匹配](content/hello-r-0007.md) | 5 条：期刊配色、复杂热图、交互表、匹配与因果图 |
| [HelloR 第008期｜Prism作图、相关图与流行病手册](content/hello-r-0008.md) | 5 条：Prism 作图、相关图、不确定度、数据探查与流行病学手册 |

新增一期时：写好 `content/hello-r-XXXX.md` + `images/XXXX/`，并在上表补一行（目前无 Action 自动改 README）。

## 📱 微信图文

公众号图文流水线见 [wechat/README.md](wechat/README.md)：

- 排版：`markmuse-wechat` + `wechat/themes` 轮换
- 封面：`cover-maker` 宽图 + 方图拼接
- 发布：GitHub Actions 每周五 **03:00** 草稿、**11:30** 群发（也可手动 dispatch）
- 往期 TOC：[`toc/`](toc/)

## 🗂️ 目录结构

```text
hello-r/
├── content/hello-r-XXXX.md   # 各期正文
├── images/XXXX/              # 当期配图
├── toc/                      # 公众号往期链接片段
├── wechat/themes/            # 微信正文主题 CSS
├── scripts/wechat.mjs        # 草稿 / 群发
└── scripts/cover-maker.mjs   # 封面生成
```

---

<div align="center">

**如果这个项目对您有帮助，请给个 ⭐ Star！**

Made with ❤️ for R learners

</div>
