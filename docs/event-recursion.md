# 非会议条目与逐步查证 · 任务 129–130

这批草稿在原有五个父事件下增加 36 条记录，复用事件、人物、设计与来源 ID。四语详情页按 `details/<id>/` 寻址，返回链接指向父事件的 `#session-<id>`。同一条目可以出现在多个百科页，唯一标识不随入口改变。正式发布仍以编辑签核和历史记录为准。

## 五组样本

在四语任一语言的 `program/` 后附表中的查询串，可复查组合检索。每行都应只有一个结果。

| 父事件 | 独立条目 | 检索示例 | 回查重点 |
| --- | ---: | --- | --- |
| ECOS 首轮测试 | 5 | `?edition=ecos-first-results&year=2026&topic=Ana1+PLL` | 返回 T2，送件入口指向整批事件 |
| LibreLane 3.0 | 1 | `?edition=librelane-3&project=sg13cmos5l&year=2026` | 版本、Chip 流程与工艺模板 |
| Yosys 本科论文 | 1 | `?year=2013&org=fsic-org-tu-wien&project=yosys&q=Wolf` | 原署名、学校、项目与年份 |
| Chipathon 2022 | 24 | `?edition=chipathon-2022&year=2022&topic=54+22+8` | 统计口径、22 个目录编号和一份团队报告分别建档 |
| CMU 18-224 | 5 | `?edition=cmu-course&year=2023&project=cocotb` | 只返回第 5 讲的协同仿真实验 |

### 送件与测试

[首轮结果 §02](https://openecos.com/en/news/20260922_1st_55nm_tapeout_results)给出编号及测试范围。以下日期统一按 2026 年 9 月 22 日的报告登记。现有 [ECOS 回顾](https://x.com/openecos/status/2059598128500920524)仅供追溯整批送件，此次未能重新打开原帖。保留原档的 2026 年 1 月批次精度，不推算每片的交接日、实测日，也不据此解决处理器核数量差异。

| 标识 | 送件编号 | 报告中的测试范围 |
| --- | --- | --- |
| YSYX-8-C1 | SoC3 | 通过列出的板级测试 |
| YSYX-8-C2 | SoC1 | UART1 和 I²C 异常，报告展示 QSPI 屏幕 |
| YSYX-8-C3 | SoC2 | UART1 和 I²C 异常，另有社区 ECOS C3（SoC4） |
| ECOS T1 | SoC6 | PLL、JTAG 和其他片上模块 |
| ECOS T2 | Ana1 | 仅测独立 PLL |

原有 T1、T2 的 PLL 设计记录仍只描述部件。继续按批次查找逐片交接清单、带日期的测量记录及其他社区设计的实测范围。

### 论文和版本

[Yosys 书目 Wol13](https://yosyshq.readthedocs.io/projects/yosys/en/latest/bib.html)将论文归在 2013 年，署名 C. Wolf。保留 Vienna University of Technology 原文与 TU Wien 百科链接，作者缩写进入消歧页，等待全文或校方记录。后续版本需分别核对相应的发行说明。

[2025 年 LibreLane 报告](https://wiki.f-si.org/index.php?title=LibreLane:_Looking_to_the_future)同时讨论现状与规划。只有 [3.0 公告](https://fossi-foundation.org/librelane/blog/2026-03-25-website_release_3-0)的 Chip 流程条目声明 SG13G2、SG13CMOS5L 和 GF180MCU 的模板支持。沿版本记录追查后续变动，不能据模板断言已送件。

### 竞赛和课程

[IEEE SSCS 时间线](https://sscs.ieee.org/technical-committees/tc-ose/sscs-pico-program/)分别给出投稿数、入选团队数和 12 月名额数。每个数都有单位和出处。[Efabless 第 32 页](https://riscv.or.jp/wp-content/uploads/efabless_riscv-japan-spring-2022_c-36-71.pdf#page=32)的 22 项均标为仅见于目录。公开总数不足以逐项认定入选、团队或生产状态。[CubeSat 团队材料第 7–9 页](https://wiki.f-si.org/images/4/4f/Marin_Rojas.pdf)可单独追查送件和交付，尚不能仅凭题名合并到 881。优先补历届名册和名额分配表。

[课程仓库](https://github.com/asinghani/open-eda-course)合列 2022 年秋季试验工作坊和 2023 年春季课程的作品。[CMU 报道](https://www.ece.cmu.edu/news-and-events/story/2023/08/introducing-students-to-open-source-chip-design.html)核对讲师及正式课的 27 名学生。第 2、5、6 讲分别追到综合、协同仿真和版图练习。继续追溯各学期教材、独立作品归属和完成记录。

## 路径、证据与续查

- 从 [Greyhound 报告摘要](https://wiki.f-si.org/index.php?title=Greyhound:_A_RISC-V_SoC_with_tightly_coupled_eFPGA_on_IHP_SG13G2)到 Greyhound，再到用于生成用户比特流的 Yosys，反查以 Yosys 为主题的论文。最后一步不产生论文作者参与芯片设计的断言。
- 从 LibreLane 报告到项目，反查版本，再按该版本的独立支持关系查工艺。页面仅在全部必要边都存在时展示路径。每一步可沿链接返回，用户始终能打开该步的证据。
- `pnpm events trace` 只读本地编目数据。首次默认从这两场报告出发，按双向邻接查三层，起点深度为零。只有具名且有证据的关系进入图，未核身份保留为问题。目录归属、父子关系和跨事件引用也可用于导航。边保留原方向、出处条目、关系类型、来源和定位信息。
- `pnpm events trace --root cmu-course --depth 2 --limit 1` 从新范围开始，最多展开一个新版本。重复运行 `pnpm events trace` 沿上次范围续查。可重复传入 `--root`，例如 `pnpm events trace --root fsic-2025-s014 --root fsic-2025-s057 --depth 3` 恢复默认范围。
- 本地文件 `.cache/event-catalog/trace.json` 记录范围、版本、已查记录、待展开对象、逐项问题与边。每 16 个新版本原子保存进度，正常结束写完整清单。中断后从当前根重建队列，跳过指纹一致的记录，重新展开证据变化的对象。移除旧关系后不可达的条目不会从旧清单带回。技术扫描不会改变编辑状态。
- `pnpm events audit` 仍只核六届 FSiC。回归用例见 [数据与队列测试](../tests/event-recursion.test.ts)和[四语浏览器测试](../tests/e2e/event-recursion.spec.ts)。
