# 设计实例与批次互查 · v103

[任务 96 的基线和复算命令](phase11-audit.md)保留 v102 原有的主体事件、技术关系及投稿指标。任务 97–98 在事件中增加可选 `designLinks`，用于说明哪项设计与哪个批次有关，以及来源能证明的范围。

## 阅读与追溯

- 在 `/{lang}/wiki/tinyqv/#designs` 选择 TTGF0p2 第 039 项。批次页可沿原事件和百科链接返回同一实例。点开版本可核对完整提交号。简中、台湾繁中和英文使用相同锚点。
- 以 `/{lang}/tapeouts/ecos-55-first/#designs` 核对第一轮报告中的 C1、C2、C3、T1 和 T2。编号来自原报告，出现测试记录不说明所有测试通过。
- `/{lang}/wiki/tt-sdr/#designs` 展示两个演示部件。两个设计来自不同批次，不能将组合演示计为第三次流片。

在三語頁面展開「核對原文」即可查看支持該項判斷的資料。目錄收錄、投稿意向、送件、收到樣片與實測各自採用原始證據。事件日期不代表樣片實際抵達日。

Open **Check sources** for the citations behind an individual observation. Project, event and run pages share the same design anchor. An entry in a directory does not prove fabrication. A sample report applies only to the named hardware.

## 实例与观察记录

| 字段 | 编辑规则 |
| --- | --- |
| `id` | 设计实例的稳定 ID，独立于语言和事件。单次观察以事件 ID 与实例 ID 共同定位，同一事件不能重复写入同一实例 |
| `project`、`run` | 引用参与该事件的项目和一个非母批次。仅在主体事件中出现的工具、地点或组织不自动继承关系 |
| `entry`、`revision` | 可选的目录编号字符串和完整 40 位设计提交号。保留前导零。没有可靠依据时省略。不要使用批次仓库本身的提交号替代设计提交号 |
| `role` | `design` 设计、`component` 模块、`demonstration` 演示所用部件、`intent` 投稿意向 |
| `stage` | `planned` 仅限意向，不能提供收录编号或代码版本。其余阶段分别为目录收录、已提交、已制造、收到样片、有实测记录。非计划记录须关联状态为 submitted 的批次 |
| `name`、`note` | 简中、台湾繁中、英文分别复核。写清具体模块、样品范围、日期语义和未验证部分。编辑校样按实例 ID 区分名称和说明 |
| `sources` | 逐条引用可支持该项结论的出处，须列入该事件及其所属审核批次。例示、目录、代码、提交与测试往往需要不同材料 |

同一实例可在不同事件中保留多条观察。实例 ID 对应同一项目、批次、编号和提交版本。补全此前缺失的身份字段时，一并更新该实例的所有引用。双向索引按实例去重，并列出各次观察的角色、事件日期和限定，不选择所谓最高阶段。实际批次的时间窗、年份、投稿指标仍从原字段计算。新增关联不写入旧 `event.shuttle` 或 `projects.runs`。

## 首批复核范围

| 项目 | 关联及限定 |
| --- | --- |
| TinyQV | [GF 0.2 第 039 项](https://wafer.space/tinytapeouts/ttgf0p2/ws-run1-ttp2/projects/039.html)，目录月份与代码版本分别核对 |
| Mini MOSBius | [第 490 项](https://tinytapeout.com/chips/ttsky25a/tt_um_mosbius)与教程互链，测试波形未标明受测样品批次，仅记收录 |
| UofT ASIC | [SimProc 样片](https://uoftasic.com/blog/simproc-silicon-back/)与另批的 tinyCGRA、PCS Lite 分列，后两者只记提交 |
| IIT Delhi | [四个模块](https://arxiv.org/abs/2606.22635)分别列出收录版本，实验室整体进度未扩大到具体提交 |
| VCO ADC、AION | 两项分别记录提交。VCO 的 79.5 dB 是版图后仿真，AION 仅指相应运算单元 |
| TT-SDR | TT06 第 231 项与 TT07 第 233 项仅指组合演示。视频日期沿用 v102 已核记录 |
| retroSoC | TT10 意向与取消分列。未重新读取原 X 帖，沿用已签核的原始归因 |
| 一生一芯、ECOS Factory | [首轮测试](https://openecos.com/en/news/20260922_1st_55nm_tapeout_results)按原编号区分 3 颗处理器和 2 项锁相环测试。SoC2 与 SoC4 不混用 |

首批包含 10 个项目、11 个关联事件和 11 个非母批次。19 条记录含 1 条意向、2 条目录收录、8 条提交、1 条样品收到、7 条限定范围内的测试记录。后续补证独立计数。原 22 个有硅进度而无主体事件批次的项目中，首批涉及 6 个。其他项目仍待逐项核查。
