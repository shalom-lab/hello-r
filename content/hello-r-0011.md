# HelloR 第011期｜泳道图、冲积图与偏倚风险图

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

1、[ggswim](https://github.com/CHOP-CGTInformatics/ggswim)：用 ggplot2 画泳道图，把每位患者的随访过程画成一条横线。每个患者占一条泳道，横轴是时间；`geom_swim_lane()` 按时间段给泳道分段上色，例如不同的疾病评估结果，`geom_swim_marker()` 在时间点上标出再次输注、死亡、完成随访等事件，`geom_swim_arrow()` 用箭头表示仍在随访中。各层可以用各自的数据，共用同一套坐标轴，样式沿用 ggplot2 的 scales 和 themes。它在 2026-12-11 首次发布到 CRAN，版本为 0.1.0。

[仓库](https://github.com/CHOP-CGTInformatics/ggswim) · [文档](https://chop-cgtinformatics.github.io/ggswim/)

![ggswim](../images/0011/ggswim.png)

2、[ggalluvial](https://github.com/corybrunson/ggalluvial)：用冲积图画多个分类变量之间的人员流向。横轴依次排开几个分类变量，每个变量上的方块（stratum）表示该类别的人数；连接方块的色带（alluvium）表示同一组人在各变量上的组合，色带越宽，人数越多。示例用泰坦尼克号乘客数据，依次展示舱位、性别、年龄与是否生还的关系。画图时用 `geom_alluvium()` 画色带，用 `geom_stratum()` 画方块。除了几个分类变量的交叉分布，它也能画同一批人在多次调查中回答的变化。

[仓库](https://github.com/corybrunson/ggalluvial) · [文档](https://corybrunson.github.io/ggalluvial/)

![ggalluvial](../images/0011/ggalluvial.png)

### 统计与建模

3、[ggstatsplot](https://github.com/IndrajeetPatil/ggstatsplot)：画图的同时把统计检验结果直接标在图上。以 `ggbetweenstats()` 为例，比较几组的连续变量时，图上会画出各组的分布、箱线图和均值，并在标题下方写出检验统计量、p 值、效应量和置信区间，组间两两比较的结果也用括号标出。检验类型可以用 `type` 参数切换，支持参数、非参数、稳健和贝叶斯几类。平时要先画图、再单独跑检验、最后把数字抄进图注，用这个包一步就能完成；它是 ggplot2 的扩展，返回的图仍可以用 ggplot2 的函数继续调整。

[仓库](https://github.com/IndrajeetPatil/ggstatsplot) · [文档](https://www.indrapatil.com/ggstatsplot/)

![ggstatsplot](../images/0011/ggstatsplot.png)

4、[robvis](https://github.com/mcguinlu/robvis)：把系统评价里的偏倚风险评估结果画成规范的图。把每个研究在各领域的评估结果整理成表格，`rob_traffic_light()` 画出交通灯图，每个研究一行、每个领域一列，用绿色加号、黄色减号、红色叉号表示低风险、有一定顾虑和高风险；`rob_summary()` 画出汇总条形图，显示各领域中各类判断所占的比例。支持 RoB 2、ROBINS-I、ROBINS-E、QUADAS-2、QUIPS 等评估工具，图的格式按所用工具来排。第009期的 metafor 负责合并效应量和画森林图，robvis 补上的是偏倚风险这一部分。不熟悉 R 的话，也可以先用作者提供的网页版试一下。

[仓库](https://github.com/mcguinlu/robvis) · [文档](https://mcguinlu.github.io/robvis/)

![robvis](../images/0011/robvis.png)

### 表格与报告

5、[tinytable](https://github.com/vincentarelbundock/tinytable)：用少量函数画出可以输出到多种格式的表格。作者也是第006期 modelsummary 的维护者，这个包不依赖其他 R 包。`tt()` 把数据框变成表格，`style_tt()` 调整字体、颜色、对齐和边框，也能只给指定的单元格上色，`group_tt()` 给行或列加上分组标题。同一张表可以输出为 HTML、LaTeX、Word、PDF、PNG、Markdown 和 Typst。前面几期介绍过 gt 和 flextable，需要一张样式能细调、又能同时交给网页和 Word 的表时，可以试试它。

[仓库](https://github.com/vincentarelbundock/tinytable) · [文档](https://vincentarelbundock.github.io/tinytable/)

![tinytable](../images/0011/tinytable.png)

---

**下期预告**：继续分享实用的 R 语言包、教程、博文；欢迎自荐（需自带可预览图或官网截图）。

欢迎关注公众号「**R语言与可视化**」，订阅后每期都能收到新一期 HelloR。我们下期见。
