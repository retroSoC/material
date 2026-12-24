# 增量审核记录

批次按[计划](review-plan.md)顺序排列。原始行只计一次，复用的项目与来源不重复计入增量。「关联」表示素材中有证据支持的内容进入了本批，尚未证实的字段单独列出。每批链接到精确的审核决定和快照。上线版本以[公开清单](https://retrosoc.github.io/material/manifest.json)为准。

| 批次 | 内容版本 | 原始行 | 新增百科 | 新增事件 | 新增报道 | 新增来源 | 队列余量 |
| --- | --- | ---: | ---: | ---: | ---: | ---: | ---: |
| [A01](../editorial/reviews/eda-history.json) | [2](../editorial/history/000002.json) | 15 | 7 | 9 | 4 | 15 | 664 |
| [A02](../editorial/reviews/eda-origins.json) | [3](../editorial/history/000003.json) | 13 | 8 | 11 | 6 | 17 | 651 |

## A01　早期开源 EDA 工具与验证

覆盖 Verilator、Yosys、qflow、cocotb、OpenRAM、OpenROAD 和 OpenSTA。[逐项说明](review-plan.md)区分工具起源、源码公开、打包发布和项目目标。

## A02　综合、实现和仿真工具

校样 `d7901f34` 复用三个项目及其证据，共核对 24 个来源。原始记录全部关联，以下日期和指标保留各自的范围。

- 第 17、267 行。维护者说明[早期软件包](https://ngspice.sourceforge.io/prereleases.html)使用其他名称。[版本记录](https://ngspice.sourceforge.io/relinfo.html)支持 1999 年 12 月 22 日的 ng-spice-rework-4。[第 47 版](https://ngspice.sourceforge.io/news.html)有单独公告。原素材所称 1993 年首次发布仍待核，未据此建立首发事件。
- 第 41、590 行。以[2022.12 标签](https://github.com/iic-jku/IIC-OSIC-TOOLS/tree/2022.12)及其 README 复核 SKY130 环境。原帖本次无法直接读取。仓库另有更早标签，标签指向的提交时间与贴文时间都不足以确定正式发布日。只取版本月份。
- 第 42、789 行。[项目时间线](https://openroad.org/about/timeline.html)支持 2023 年 2 月成立非营利组织。将组织与 2018 年启动的研发项目分别建档。
- 第 215 行。[DAC 论文](https://research.nvidia.com/sites/default/files/pubs/2019-06_DREAMPlace%3A-Deep-Learning/54_1_Lin_DREAMPLACE.pdf)报告超过 30 倍，[研究页面](https://research.nvidia.com/publication/2019-06_dreamplace-deep-learning-toolkit-enabled-gpu-acceleration-modern-vlsi-placement)写约 40 倍。保留两处归因，未计算统一倍数。署名机构按论文首页记录。
- 第 257、600 行。[工具目录](https://hdl.github.io/awesome/items/ghdl/)的 2002 年只表示项目起点。[CAN 控制器案例](https://antmicro.com/blog/2022/12/open-source-can-core-for-a-custom-asic/)按文章日期记录设计集成，未推断流片。
- 第 386 行。[论文首页](https://people.eecs.berkeley.edu/~ysshao/assets/papers/chipyard2020-ieeemicro.pdf)列出 2020 年 5 月 22 日发表。时间线对应 IEEE Micro 七八月合刊。
- 第 400 行。按[开罗美国大学的项目与论文目录](https://www1.aucegypt.edu/faculty/cse/mshalan/auc_oshw_lab.html)记录 OpenLane 论文年份。实验室成立日期未由此推断。
- 第 464、782 行。按 [Google 开源博客](https://opensource.googleblog.com/2021/09/open-source-systemverilog-tools-in-asic-design.html)和 [Antmicro 技术报告](https://antmicro.com/blog/2023/03/adapting-opentitan-for-fpga-prototyping-and-tooling-development)区分工具移交与原型支持进度。
