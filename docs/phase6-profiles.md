# Phase 6 · 百科与证据补录（49–52）

基线为第 72 版。第 73 版增加 25 个来源、16 个事件和 14 个地点对象，不增加新闻或流片批次。498 个事件中，37 个早于 2018 年，64 个有地点。114 个项目均有关联事件。来源没有发布日期的两篇报道继续保留空值。

## 49　功能筛选与百科模板

[功能清单](../data/profiles.yaml)为 34 个已有条目提供可叠加的功能标签。保留原实体类型和路径。功能筛选覆盖 PDK、EDA、处理器与 IP、SoC、流片平台、模拟与混合信号、HDL、AI 与芯片设计。未标注的项目仍可在全部条目中浏览。

- `zh/wiki/?role=ip,soc` 取交集，定位 TinyQV。英文链接沿用相同参数。可叠加原项目、年份和主题筛选。
- `en/wiki/?role=eda,analog` 返回 Xschem、ngspice 和 AnalogCoder。
- 首轮双语视图抽查涵盖四个工艺套件、Tiny Tapeout、OpenLane、TinyQV、Greyhound、一生一芯、AnalogCoder、Verilator 和香山。
- 角色、工具说明与实例选择随界面签核。公开构建按当期有效实体、来源、批次和事件解析链接。草稿校验拒绝缺少出处或找不到实例的配置。部分撤回时隐藏失效关联。现有七类档案和 v1 接口格式保持不变。

## 50　工艺、工具和设计互查

配置依据和设计证据分别列示。批次名与工艺字段精确匹配，按第 73 版计算共 32 条，TT10 未列工艺，TTIHP27a 使用单独的 [SG13CMOS5L 配置](https://github.com/TinyTapeout/tinytapeout-ihp-27a/blob/75dae81c17b5afe16bd8c8676a4dec9cbaa7a9fa/config.yaml)。

| 百科 ID | 工具配置 | 设计实例 | 匹配批次 |
| --- | --- | --- | ---: |
| sky130 | [OpenLane 2 的 A、B 变体](https://openlane2.readthedocs.io/en/latest/usage/about_pdks.html) | [DTU 使用 LibreLane 的课程项目](https://wiki.f-si.org/images/6/65/Student-tapeout-fsic2026.pdf) | 16 |
| gf180mcu | [OpenLane 2 的变体限制](https://openlane2.readthedocs.io/en/latest/usage/about_pdks.html) | [GF 0.2 的 TinyQV 版图](https://wafer.space/tinytapeouts/ttgf0p2/ws-run1-ttp2/projects/039.html) | 10 |
| sg13g2 | [IHP 的 ngspice 和 Xschem 配置](https://github.com/IHP-GmbH/IHP-Open-PDK/tree/e73adb4045731ddec21634146d536380057f6a26/ihp-sg13g2/libs.tech) | [Greyhound](https://wiki.f-si.org/index.php?title=Greyhound:_A_RISC-V_SoC_with_tightly_coupled_eFPGA_on_IHP_SG13G2) | 5 |
| ics55 | [ECC 的工具链安装选项](https://github.com/openecos-projects/ecc/blob/b6e94aaa06895a6f43058357c6dfa6fecdf52a87/README.md) | [YSYX-8 的测试结果](https://openecos.com/en/news/20260922_1st_55nm_tapeout_results) | 1 |

SKY130、GF180MCU 采用公开合作方和版本范围，当前维护者分工保留待核。[ICS55 文档](https://icsproutpdk.openecos.com/zh-cn/latest/)所述商用限制不因一次测试报告解除。联装 Yosys 不能证明某设计由它综合。工艺页的配置说明不参与同版本技术关系求交。

## 51　批次阶段和技术层

核对 12 个非母批次。按 [Tiny Tapeout 总表的 Shipped 标记](https://tinytapeout.com/chips/)逐项记录 TT04（2024-05-24）、TT05（2024-07-05）、TT06（2024-12-07）、TT07（2025-01-15）、TT08（2025-12-01）。[TT09 报告](https://zerotoasiccourse.com/post/tinytapeout09/)截至 2024-11-15 只确认 369 项投稿。TTIHP0p2、TTGF0p2 是测试批次，未列实际发货证据。TTIHP25a、TTIHP25b、TTSKY25a、TTSKY25b 的预计日期不证明发货。阶段覆盖由 6/34 增至 12/34，原有 31 个投稿指标与 5,568 项合计不变。

核对 12 个项目，8 个新增可定位的技术层。技术层覆盖由 46/114 增至 54/114。版本后的短码标识引用的源代码快照，不代表制造使用了该次提交。技术层描述仅覆盖表中列出的材料。引用的仓库授权范围以对应版本文件为准。

| 项目 | 核对版本 | 层与范围 | 证据日期及定位 |
| --- | --- | --- | --- |
| xiangshan | YQH / Gen 1 · f633dc23 | rtl · open | 2025-12-18 · [xiangshan-layer](https://github.com/OpenXiangShan/XiangShan/blob/f633dc23114ade05a22afe9cfff151e413b15bed/src/main/scala/xiangshan/XSCore.scala) |
| tinyqv | TinyQV / TTGF0p2 · 82c1b8df | rtl · open | 2026-07-01 · [tinyqv-layer](https://github.com/MichaelBell/ttgf0p2-tinyQV/blob/82c1b8df96ec1c668742e5d74623431432bbd9cd/src/project.v) |
| rtllm | RTLLM / accu · 51ed553d | rtl · open / verification · open | 2026-08-15 · [rtllm-layer](https://github.com/hkust-zhiyao/RTLLM/tree/51ed553d0ffd32797a1a0a13e051656bf302c81f/Arithmetic/Accumulator/accu) |
| autochip-flow | AutoChip / generate_verilog · 3abe0b60 | tools · partial | 2025-03-10 · [autochip-flow-layer](https://github.com/shailja-thakur/AutoChip/blob/3abe0b606d8819dfe548661b0245b55a1ebab40b/autochip_scripts/generate_verilog.py) |
| analogcoder | AnalogCoder / Amplifier · 591a8654 | verification · open | 2026-09-12 · [analogcoder-layer](https://github.com/laiyao1/AnalogCoder/blob/591a865427bc1e271c8b1f3c88d8be13c350df4f/problem_check/Amplifier.py) |
| chateda | ChatEDAv1 / OpenROAD API · a4e7249f | tools · partial | 2024-07-11 · [chateda-layer](https://github.com/zewei/ChatEDAv1/blob/a4e7249fa2395331e909c820f208ee8ce49eaa10/api_doc/openroad_api_impl.py) |
| chip-chat | QTcore-C1 · 1608f36d | verification · open | 2023-06-04 · [chip-chat-layer](https://github.com/kiwih/qtcore-C1/blob/1608f36d1ad1efd5b1f63922a629169bad680f26/verilog/rtl/qtcore_c1_4baddr_scan_test.v) |
| openllm-rtl | OpenLLM-RTL / AssertEval · arXiv 2503.15112 | verification · open | 2025-03-19 · [openllm-rtl-study](https://arxiv.org/abs/2503.15112) |

- AutoChip 仅核到公开脚本，未据此推断完整再利用许可。ChatEDA 仅核到接口模块。OpenLLM-RTL 采用论文摘要中对 AssertEval 的说明。
- 其余四项保留缺口。[IRIS-LV 芯片页](https://shakti.org.in/tapeout.html)给出结构和指令集，没有给出对应芯片的完整 RTL。[UMSA 课程](https://events.vtools.ieee.org/m/573960)未证明学生设计开放。[1291 名录](https://github.com/The-OpenROAD-Project/OpenLane-MPW-CI/blob/007b83e9c75875f21eeaec0b4d999ae596bbe3c4/designs/README.md)未证明版图开放。[TT10](https://tinytapeout.com/chips/)已取消，未将 retroSoC 主线版本套用到投稿计划。

## 52　历史与地理证据

前 12 行复核 RISC-V 早期文献、产业活动及研讨会，采用来源支持的日期精度。另复核 2015 年基金会成立的[回顾](https://riscv.org/blog/14-years-of-risc-v-a-journey-of-innovation-and-firsts/)，仅有年份且未核定具体注册节点，暂不单列。第 4 届采用会务笔记和周年回顾的月份，第 7 届不以首日博客推定完整会期。第 8 届取参展方的公告日。

| 日期 | 事件 | 地区与角色 | 证据 |
| --- | --- | --- | --- |
| 2011-05-13 | 伯克利发布 RISC-V 用户级指令集手册 | US · institution | [rv-manual-2011](https://www2.eecs.berkeley.edu/Pubs/TechRpts/2011/EECS-2011-62.html) |
| 2014-05-06 | RISC-V 用户级指令集手册更新至 2.0 | US · institution | [rv-manual-2014](https://www2.eecs.berkeley.edu/Pubs/TechRpts/2014/EECS-2014-54.html) |
| 2014-08-06 | 伯克利研究者论述开放指令集的意义 | US · institution | [rv-case-2014](https://www2.eecs.berkeley.edu/Pubs/TechRpts/2014/EECS-2014-146.html) |
| 2014-08-10 – 2014-08-12 | RISC-V 团队参加 Hot Chips 26 | US · venue | [rv-fifteen](https://riscv.org/blog/risc-v-15-years/) · [rv-ten-photos](https://riscv.org/blog/happy-10th-birthday-risc-v/) |
| 2015-01 | 首届 RISC-V 研讨会在蒙特雷举行 | US · venue | [rv-ten-photos](https://riscv.org/blog/happy-10th-birthday-risc-v/) · [rv-fifteen](https://riscv.org/blog/risc-v-15-years/) |
| 2015-06 | 第二届 RISC-V 研讨会来到伯克利 | US · venue | [rv-ten-photos](https://riscv.org/blog/happy-10th-birthday-risc-v/) |
| 2016-01 | 甲骨文总部举办第三届 RISC-V 研讨会 | US · venue | [rv-ten-photos](https://riscv.org/blog/happy-10th-birthday-risc-v/) |
| 2016-07 | 第四届 RISC-V 研讨会讨论产业应用 | US · venue | [rv-w4-notes](https://lowrisc.org/news/notes-from-the-fourth-risc-v-workshop/) · [rv-fifteen](https://riscv.org/blog/risc-v-15-years/) |
| 2016-11-29 – 2016-11-30 | 谷歌园区举办第五届 RISC-V 研讨会 | US · venue | [rv-w5-notes](https://lowrisc.org/news/fifth-risc-v-workshop-day-one/) · [rv-w4-notes](https://lowrisc.org/news/notes-from-the-fourth-risc-v-workshop/) |
| 2017-05-08 – 2017-05-11 | 第六届 RISC-V 研讨会在上海举行 | CN · venue | [rv-w6-record](https://www.esperanto.ai/events/6th-risc-v-workshop-proceedings/) |
| 2017-11 | 西部数据在米尔皮塔斯举办第七届 RISC-V 研讨会 | US · venue | [rv-w7-notes](https://lowrisc.org/news/seventh-risc-v-workshop-day-one/) · [rv-w6-record](https://www.esperanto.ai/events/6th-risc-v-workshop-proceedings/) |
| 2018-05-08 | Antmicro 与 Thales 公布 RISC-V 合作 | ES · venue | [rv-bcn-demo](https://antmicro.com/blog/2018/05/antmicro-reveals-partnership-with-thales-on-risc-v) |
| 2025-02-11 | 印度理工学院马德拉斯分校报告 IRIS 成功启动 | IN · institution | [iris-boot-report](https://www.iitm.ac.in/happenings/press-releases-and-coverages/iit-madras-isro-jointly-developed-and-successfully-booted) · [iitm-address](https://www.iitm.ac.in/contact) · [shakti-chips](https://shakti.org.in/tapeout.html) |
| 2026-09-02 – 2026-09-09 | 拉巴斯举办 Tiny Tapeout 混合式训练营 | BO · venue | [bolivia-bootcamp](https://events.vtools.ieee.org/m/573960) |
| 2026-12-22 | Coriolis 增加时序表和时钟树测试 | 未定 | [coriolis-test-change](https://github.com/lip6/coriolis/commit/03d27aef89e68ebc25a71994f0c5a0a00faaa52e) |
| 2023-02-21 | OpenLane MPW 名录收录测试项目 1291 | 未定 | [mpw-register-2023](https://github.com/The-OpenROAD-Project/OpenLane-MPW-CI/blob/007b83e9c75875f21eeaec0b4d999ae596bbe3c4/designs/README.md) · [mpw-ci-list](https://github.com/The-OpenROAD-Project/OpenLane-MPW-CI/blob/main/designs/README.md) |

地理核对共 20 项。表中 14 项入图，Coriolis 的测试提交和 1291 的名录快照没有明确活动场地。另四项未用作地理依据。[雁栖湖](https://docs.xiangshan.cc/zh-cn/latest/tapeout/)存在多个合作机构，[ICS55](https://icsproutpdk.openecos.com/zh-cn/latest/)区分研发与维护，[TinyQV](https://wafer.space/tinytapeouts/ttgf0p2/ws-run1-ttp2/projects/039.html)只有版图档案，[ECOS 首轮](https://openecos.com/en/news/20260922_1st_55nm_tapeout_results)有多方测试。未据此推断晶圆厂位置。

UMSA 的 IEEE 页面正文列出四个日期，日历链接的 dates 字段为 20260902T130000Z / 20260909T160000Z。只将线下会场计入玻利维亚，线上参与国不重复计数。原始素材中的年份争议继续保存在迁移档案中。两份持续更新的文档仍未核得报道发布日期，yanqihu-silicon 与 ics55-news 不借用芯片回片月或套件发布月。

第 74 版仅区分活动开始和开放投稿的界面标签。第 73 版数据不变。2026 年 9 月的专题统计计入新补录的 UMSA 训练营，累计 11 个事件和 4 篇报道。

## Reproduction

Run `pnpm evidence:report 72` and `pnpm evidence:report 73` to compare signed editions. Run `pnpm check` to exercise the bilingual views and the published archive. Role filters are intersections. A process configuration describes tool support and a dated design record documents actual use. Only explicit shipment evidence counts as shipping. No scheduled collection is required.
