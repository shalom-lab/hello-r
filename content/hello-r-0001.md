# HelloR 第001期｜拖拽作图与动画

> 欢迎来到「**R语言与可视化**」的系列栏目 **HelloR**。
>
> 很多知识和技能，不必在遇见时就学会，用到时再深入学习也不迟。但前提是，你知道它的存在。`只有先看见一种可能，才会在遇到问题时想到这种可能。`
>
> 每期 **HelloR** 都会分享一些值得了解的 R 语言工具、教程与优质博文。不求当下掌握，但求拓宽认知，`让今天的偶然遇见，成为日后解决问题的灵感。`

## 目录

- [可视化](#可视化)

## 内容

### 可视化

1、[esquisse](https://github.com/dreamRs/esquisse)：拖拽就能出 ggplot。这是 RStudio / Positron 里的可视化插件，用鼠标选变量、图表类型和配色，背后自动生成可复制的 `ggplot2` 代码。适合刚学作图、想先「看见结果再回头改代码」的同学。

[仓库](https://github.com/dreamRs/esquisse) · [文档](https://dreamrs.github.io/esquisse)

![esquisse](../images/0001/esquisse.png)

2、[gganimate](https://github.com/thomasp85/gganimate)：让静态图动起来。在 `ggplot2` 语法上加几行，就能把时间、组别做成帧动画，导出 GIF 或视频。课堂演示、公众号封面动效都很常用。

[仓库](https://github.com/thomasp85/gganimate) · [文档](https://gganimate.com/)

![gganimate](../images/0001/gganimate.gif)

3、[tidyplots](https://github.com/jbengler/tidyplots)：少写样板，直接出期刊常见图。管道式 API 可快速做出点图、箱线图、均值误差棒等科研里常见的图型，适合写论文、交作业时先出图再微调。

[仓库](https://github.com/jbengler/tidyplots) · [文档](https://jbengler.github.io/tidyplots/)

![tidyplots](../images/0001/tidyplots.png)

4、[patchwork](https://github.com/thomasp85/patchwork)：像拼乐高一样拼图。用 `+`、`|`、`/` 把多张 `ggplot` 合成一页，控制比例和标签，比手调 `par`/`grid` 轻松很多。

[仓库](https://github.com/thomasp85/patchwork) · [文档](https://patchwork.data-imaginist.com/)

![patchwork](../images/0001/patchwork.png)

5、[r-color-palettes](https://github.com/EmilHvitfeldt/r-color-palettes)：R 配色大全。一张清单汇总多个 R 包里的调色板，挑期刊友好或课堂演示用的配色时很省事。

[仓库](https://github.com/EmilHvitfeldt/r-color-palettes)

![r-color-palettes](../images/0001/r-color-palettes.png)

---

**下期预告**：HelloR 第002期｜Table1与模型检查——gtsummary、vitae、easystats、ggalign。

欢迎关注公众号「**R语言与可视化**」，订阅后每期都能收到新一期 HelloR。我们下期见。
