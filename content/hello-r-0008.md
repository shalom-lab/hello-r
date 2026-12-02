# HelloR 第008期｜Prism作图、相关图与流行病手册

> 欢迎来到「**R语言与可视化**」的系列栏目 **HelloR**。
>
> 很多知识和技能，不必在遇见时就学会，用到时再深入学习也不迟。但前提是，你知道它的存在。`只有先看见一种可能，才会在遇到问题时想到这种可能。`
>
> 每期 **HelloR** 都会分享一些值得了解的 R 语言工具、教程与优质博文。不求当下掌握，但求拓宽认知，`让今天的偶然遇见，成为日后解决问题的灵感。`

## 目录

- [可视化](#可视化)
- [统计与建模](#统计与建模)
- [实战案例](#实战案例)
- [开源书](#开源书)

## 内容

### 可视化

1、[ggprism](https://github.com/csdaw/ggprism)：把 ggplot 做成 GraphPad Prism 的样子。用 `theme_prism()` 换上 Prism 常见的轴线和刻度，再用 `scale_color_prism()`、`scale_fill_prism()` 配色；`add_pvalue()` 可以在图上加上组间 p 值和连线。实验室里习惯看 Prism 出图的人，用 ggplot 也能画出接近的风格。

[仓库](https://github.com/csdaw/ggprism) · [文档](https://csdaw.github.io/ggprism/)

![ggprism](../images/0008/ggprism.png)

2、[corrplot](https://github.com/taiyun/corrplot)：把相关矩阵画成圆、椭圆或饼图。`corrplot()` 还支持方块和数字等画法，也可以只画上三角或下三角；用 `order` 按聚类或主成分把变量重排，方便看出哪些变量扎成一块。也可以把 p 值和置信区间画上去，便于判断哪些相关靠得住。

[仓库](https://github.com/taiyun/corrplot) · [文档](https://taiyun.github.io/corrplot/)

![corrplot](../images/0008/corrplot.png)

### 统计与建模

3、[ggdist](https://github.com/mjskay/ggdist)：把分布和不确定性画清楚。`stat_slabinterval()` 可以画半眼图、密度条和区间，`stat_dotsinterval()` 可以画点图和雨云图，`stat_lineribbon()` 给拟合线加上多层置信带。报告均值或回归结果时把分布一并画出，比只放一条误差线更完整。

[仓库](https://github.com/mjskay/ggdist) · [文档](https://mjskay.github.io/ggdist/)

![ggdist](../images/0008/ggdist.png)

### 实战案例

4、[DataExplorer](https://github.com/boxuancui/DataExplorer)：一行代码做出数据探查报告。`create_report()` 会把变量类型、缺失情况、直方图、相关和主成分等图汇编成一份 HTML 报告；也可以单独调用 `plot_intro()`、`plot_histogram()`、`plot_bar()`。拿到一份新表，先跑一遍再决定怎么清理。

[仓库](https://github.com/boxuancui/DataExplorer) · [文档](https://boxuancui.github.io/DataExplorer/)

![DataExplorer](../images/0008/DataExplorer.png)

### 开源书

5、[epiRhandbook](https://github.com/appliedepi/epirhandbook)：《流行病学家 R 手册》（The Epidemiologist R Handbook）。按任务分章，共 50 章，覆盖数据清理、描述性表、标化率、流行曲线、调查分析等，例子对着流行病学和公共卫生里的常见问题。在线免费阅读，也提供离线版本；目前有英语及法、西、越、日、葡、土、俄语，还没有中文版。

[仓库](https://github.com/appliedepi/epirhandbook) · [在线书](https://www.epirhandbook.com/en/)

![epiRhandbook](../images/0008/epiRhandbook.jpg)

---

**下期预告**：继续分享实用的 R 语言包、教程、博文；欢迎自荐（需自带可预览图或官网截图）。

欢迎关注公众号「**R语言与可视化**」，订阅后每期都能收到新一期 HelloR。我们下期见。
