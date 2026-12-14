# HelloR 第010期｜CONSORT流程图、交互图与决策曲线

> 欢迎来到「**R语言与可视化**」的系列栏目 **HelloR**。
>
> 很多知识和技能，不必在遇见时就学会，用到时再深入学习也不迟。但前提是，你知道它的存在。`只有先看见一种可能，才会在遇到问题时想到这种可能。`
>
> 每期 **HelloR** 都会分享一些值得了解的 R 语言工具、教程与优质博文。不求当下掌握，但求拓宽认知，`让今天的偶然遇见，成为日后解决问题的灵感。`

## 目录

- [可视化](#可视化)
- [统计与建模](#统计与建模)
- [交互 / Shiny](#交互--shiny)
- [实战案例](#实战案例)
- [开源书](#开源书)

## 内容

### 可视化

1、[consort](https://github.com/adayim/consort)：从受试者的流转记录直接画出 CONSORT 流程图。把每个受试者在筛查、排除、分组、随访各阶段的记录整理成一张表，交给 `consort_plot()`，各节点的人数和排除、失访原因会自动统计并填进方框；左侧还能标出 Screening、Randomization 等阶段。随机对照试验投稿时通常要附这张流程图，用代码生成，数据更新后重跑一遍即可。

[仓库](https://github.com/adayim/consort) · [文档](https://adayim.github.io/consort/)

![consort](../images/0010/consort.png)

### 统计与建模

2、[dcurves](https://github.com/ddsjoberg/dcurves)：用决策曲线评估预测模型在临床上是否值得用。`dca()` 在一系列阈值概率上计算净获益，再用 `plot()` 画出决策曲线，同时给出 Treat All（全部治疗）和 Treat None（全部不治疗）两条参考线，方便比较几个模型。第006期的 pROC 看的是模型区分病人的能力；决策曲线进一步考虑漏诊和过度治疗的取舍。支持二分类结局、生存结局，以及病例对照研究的情形。

[仓库](https://github.com/ddsjoberg/dcurves) · [文档](https://www.danieldsjoberg.com/dcurves/)

![dcurves](../images/0010/dcurves.png)

### 交互 / Shiny

3、[plotly](https://github.com/plotly/plotly.R)：把 ggplot 变成能悬停查看数值、能缩放的网页图。已有的 ggplot 对象交给 `ggplotly()`，就会得到一张交互图：鼠标移到点或区域上会显示对应数值，右上角的工具栏可以框选放大、平移，点图例可以隐藏或只看某一组。导出成 HTML 后用浏览器就能打开，上课演示或放进网页报告时，读者可以自己查看感兴趣的点。

[仓库](https://github.com/plotly/plotly.R) · [文档](https://plotly.com/r/) · [在线书](https://plotly-r.com/)

![plotly](../images/0010/plotly.png)

### 实战案例

4、[quarto-live](https://github.com/r-wasm/quarto-live)：让 Quarto 网页里的 R 代码可以直接运行。装上这个扩展后，把文档设为 `live-html` 格式，代码块就会变成可编辑的编辑器，读者点 Run Code 就能在浏览器里运行 R，改了代码还能再跑；它靠 webR 在浏览器中执行 R，所以发布时只需要静态网站托管。还可以做带提示、参考答案和自动评分的练习，适合做课程讲义或教程。

[仓库](https://github.com/r-wasm/quarto-live) · [文档](https://r-wasm.github.io/quarto-live/)

![quarto-live](../images/0010/quarto-live.png)

### 开源书

5、[ModernDive_book](https://github.com/moderndive/ModernDive_book)：《Statistical Inference via Data Science: A ModernDive into R and the Tidyverse》第二版。作者是 Chester Ismay、Albert Y. Kim 和 Arturo Valdivia，在线免费阅读。全书从 ggplot2 可视化和数据整理讲起，接着是回归，再到抽样、置信区间、假设检验和回归推断。前言写明不要求先学过代数、微积分或编程，适合统计入门课配合使用。在线版已改用 Quarto 构建，章节中有可以在浏览器里直接运行的 R 代码单元；第二版还新增了 500 多道章末练习，按难度分了三档。

[仓库](https://github.com/moderndive/ModernDive_book) · [在线书](https://moderndive.com/v2/)

![ModernDive_book](../images/0010/moderndive.png)

---

**下期预告**：继续分享实用的 R 语言包、教程、博文；欢迎自荐（需自带可预览图或官网截图）。

欢迎关注公众号「**R语言与可视化**」，订阅后每期都能收到新一期 HelloR。我们下期见。
