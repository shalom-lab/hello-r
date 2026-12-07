# HelloR 第009期｜人口金字塔、Meta分析与Word输出

> 欢迎来到「**R语言与可视化**」的系列栏目 **HelloR**。
>
> 很多知识和技能，不必在遇见时就学会，用到时再深入学习也不迟。但前提是，你知道它的存在。`只有先看见一种可能，才会在遇到问题时想到这种可能。`
>
> 每期 **HelloR** 都会分享一些值得了解的 R 语言工具、教程与优质博文。不求当下掌握，但求拓宽认知，`让今天的偶然遇见，成为日后解决问题的灵感。`

## 目录

- [可视化](#可视化)
- [统计与建模](#统计与建模)
- [表格与报告](#表格与报告)
- [开源书](#开源书)

## 内容

### 可视化

1、[ggpyramid](https://github.com/matanhakim/ggpyramid)：用 ggplot2 图层直接画出人口金字塔。`geom_pyramid()` 画出按年龄和性别左右对称的条形，`coord_pyramid()` 把年龄轴放在中间或两侧，并让左右共用同一套刻度，左边不会出现负号。已汇总的年龄–性别表，或一条一行的个体记录，都可以直接画；`geom_pyramid_outline()` 还能把另一组人口描成轮廓，用来对照两个年份，或把样本和总体叠在一起看。人口学和公共卫生里常用这种图（需要 ggplot2 4.0 及以上）。

[仓库](https://github.com/matanhakim/ggpyramid) · [文档](https://matanhakim.github.io/ggpyramid/)

![ggpyramid](../images/0009/ggpyramid.png)

2、[ggrepel](https://github.com/slowkow/ggrepel)：让图上的文字标签自动错开，不再互相挡住。在熟悉的 ggplot2 语法里，把 `geom_text()` 换成 `geom_text_repel()`，或用 `geom_label_repel()` 加上背景框，标签会彼此推开，也会避开数据点和绘图区边缘。散点图要标样本编号、基因名或国家名时，就不必再逐个挪位置。

[仓库](https://github.com/slowkow/ggrepel) · [文档](https://ggrepel.slowkow.com/)

![ggrepel](../images/0009/ggrepel.png)

### 统计与建模

3、[metafor](https://github.com/wviechtb/metafor)：在 R 里做 Meta 分析，并画出森林图和漏斗图。先用 `escalc()` 计算效应量（如风险比、优势比、均值差），再用 `rma()` 拟合固定效应或随机效应模型，也可以做亚组分析和 Meta 回归。`forest()`、`funnel()` 把合并结果画出来；还支持 Mantel-Haenszel、Peto 以及多层/网络 Meta 等方法。第006期的 forestploter 主要是按已有的效应量和置信区间出图；要先合并再出图，可以用 metafor。

[仓库](https://github.com/wviechtb/metafor) · [文档](https://www.metafor-project.org/)

![metafor](../images/0009/metafor.png)

### 表格与报告

4、[officer](https://github.com/davidgohel/officer)：用 R 把文字、表和图写进 Word 和 PPT。`read_docx()` 或 `read_pptx()` 可以打开空白文档，也可以套用单位里现成的模板，再用 `body_add_par()`、`body_add_table()`、`body_add_gg()` 往里追加内容，最后 `print()` 写出文件。和第005期介绍的 flextable 搭配，表格能直接嵌进文档。要按模板写临床报告、交作业附件或更新幻灯时，就不必再复制粘贴。

[仓库](https://github.com/davidgohel/officer) · [文档](https://davidgohel.github.io/officer/) · [在线书](https://ardata-fr.github.io/officeverse/)

![officer](../images/0009/officer.png)

### 开源书

5、[mswr-book](https://github.com/mthulin/mswr-book)：《Modern Statistics with R》。Måns Thulin 所著，第二版在线阅读完全免费，网站标注为 2.0.5 版（2026-06-10）。内容覆盖数据整理、探索性分析、统计推断、预测建模和模拟，也写到统计伦理和 R 编程；书中有 200 多道带解答的练习。纸质书由 Chapman & Hall / CRC Press 出版。读过《R for Data Science》之后，想把常用统计方法在 R 里系统走一遍，可以接着看这本书。

[仓库](https://github.com/mthulin/mswr-book) · [在线书](https://www.modernstatisticswithr.com/)

![mswr-book](../images/0009/mswr.png)

---

**下期预告**：继续分享实用的 R 语言包、教程、博文；欢迎自荐（需自带可预览图或官网截图）。

欢迎关注公众号「**R语言与可视化**」，订阅后每期都能收到新一期 HelloR。我们下期见。
