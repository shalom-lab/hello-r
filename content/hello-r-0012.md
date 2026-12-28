# HelloR 第012期｜山脊图、UpSet图与再生数估计

> 欢迎来到「**R语言与可视化**」的系列栏目 **HelloR**。
>
> 很多知识和技能，不必在遇见时就学会，用到时再深入学习也不迟。但前提是，你知道它的存在。`只有先看见一种可能，才会在遇到问题时想到这种可能。`
>
> 每期 **HelloR** 都会分享一些值得了解的 R 语言工具、教程与优质博文。不求当下掌握，但求拓宽认知，`让今天的偶然遇见，成为日后解决问题的灵感。`

## 目录

- [可视化](#可视化)
- [统计与建模](#统计与建模)
- [表格与报告](#表格与报告)

## 内容

### 可视化

1、[ggridges](https://github.com/wilkelab/ggridges)：用山脊图把多组分布上下排开，比较它们的形状。山脊图是一组部分重叠的密度曲线，看起来像连绵的山脊，适合看分布随时间、空间或分组的变化。`geom_density_ridges()` 先估计密度再画成山脊；已经有高度值时，可以用 `geom_ridgeline()` 直接画。文档示例用 diamonds 数据，按切工（cut）比较价格分布：每条山脊对应一种切工，横轴是价格。

[仓库](https://github.com/wilkelab/ggridges) · [文档](https://wilkelab.org/ggridges/)

![ggridges](../images/0012/ggridges.png)

2、[ComplexUpset](https://github.com/krassowski/complex-upset)：用 UpSet 图展示多个集合的交集，集合一多时比韦恩图更容易读。图的下方用圆点和连线标出每个交集包含哪些集合，上方的柱子表示这个交集有多大。它沿用 ggplot2 的图层，可以在交集柱上方再叠加箱线图、小提琴图等。文档示例用电影数据，看动作、动画、喜剧、剧情、纪录、爱情这些类型如何重叠，并在上方画出各交集的片长和评分。

[仓库](https://github.com/krassowski/complex-upset) · [文档](https://krassowski.github.io/complex-upset/)

![ComplexUpset](../images/0012/complexupset.png)

### 统计与建模

3、[cobalt](https://github.com/ngreifer/cobalt)：检查匹配、加权或分层之后，协变量在组间是否平衡。第007期的 MatchIt 用来做匹配；cobalt 不负责匹配本身，而是评估调整前后的平衡。`bal.tab()` 给出平衡表，`love.plot()` 画出 Love 图，把调整前后的标准化均值差等指标放在一起比较，并可以加上阈值线。它能读入 MatchIt、WeightIt、twang、Matching 等包的结果，也可以直接用自己整理好的数据。

[仓库](https://github.com/ngreifer/cobalt) · [文档](https://ngreifer.github.io/cobalt/)

![cobalt](../images/0012/cobalt.png)

4、[EpiEstim](https://github.com/mrc-ide/EpiEstim)：根据发病时间序列，估计随时间变化的再生数 R。`estimate_R()` 需要发病数据和代际间隔（serial interval）的信息；默认在按周滑动的时间窗上估计 R。代际间隔可以只给出均值和标准差，也可以使用分布或区间删失的传播对数据。结果图会画出 R 的均值和 95% 可信区间，并用一条横线标出 R = 1。文档示例用的是 2009 年 H1N1 流感期间，宾夕法尼亚一所学校儿童的急性呼吸道疾病发病数据。

[仓库](https://github.com/mrc-ide/EpiEstim) · [文档](https://mrc-ide.github.io/EpiEstim/)

![EpiEstim](../images/0012/epiestim.png)

### 表格与报告

5、[kableExtra](https://github.com/haozhu233/kableExtra)：在 knitr 生成的表格上继续加样式，输出 HTML 或 LaTeX 表。`kbl()` 把数据框变成表格，再用管道接上 `kable_styling()`、`add_header_above()` 等函数，设置条纹、宽度和跨列的分组表头。写法接近给图加图层，适合在 R Markdown 或 Quarto 里排表。前面几期介绍过 gt、flextable 和 tinytable；如果文稿已经在用 `knitr::kable()`，可以在原有表格上接着调整。

[仓库](https://github.com/haozhu233/kableExtra) · [文档](https://haozhu233.github.io/kableExtra/)

![kableExtra](../images/0012/kableextra.png)

---

**下期预告**：继续分享实用的 R 语言包、教程、博文；欢迎自荐（需自带可预览图或官网截图）。

欢迎关注公众号「**R语言与可视化**」，订阅后每期都能收到新一期 HelloR。我们下期见。
