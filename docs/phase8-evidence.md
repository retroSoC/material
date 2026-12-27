# 任务 72–74 · 资料复核与取舍

## 72　项目功能、开放层与维护者

按 v82 未分类项目选取 24 个候选，逐个查阅可定位的仓库、官方介绍、论文或公告。项目分类只表达用途。技术层按具体版本及文件分别核对。文档没有直接说明的维护责任和权利范围保持未知。

| 项目 | 功能 ID | 核对依据 |
| --- | --- | --- |
| retrosoc | soc | [retrosoc-files-p8](https://github.com/retroSoC/retroSoC/blob/707d40eecab0285dbc16f49299b53e887f45b9fc/rtl/ip/core/mgmt_core_wrapper.sv) |
| ysyx | ip | [ysyx-intro](https://ysyx.oscc.cc/project/intro.html) |
| ieda | eda | [ieda-preprint](https://arxiv.org/abs/2308.01857) |
| qflow | eda | [qflow-versions](https://github.com/RTimothyEdwards/qflow) |
| cocotb | eda | [cocotb-code](https://github.com/cocotb/cocotb) |
| openram | eda | [openram-project](https://openram.org/) |
| opensta | eda | [opensta-guide](https://github.com/parallaxsw/OpenSTA) |
| dreamplace | eda | [dreamplace-repo](https://github.com/limbo018/DREAMPlace) |
| chipyard | soc | [chipyard-paper](https://people.eecs.berkeley.edu/~ysshao/assets/papers/chipyard2020-ieeemicro.pdf) |
| surelog | eda + hdl | [sv-ecosystem](https://opensource.googleblog.com/2021/09/open-source-systemverilog-tools-in-asic-design.html) |
| iic-osic-tools | eda + analog | [iic-tools-repo](https://github.com/iic-jku/IIC-OSIC-TOOLS) |
| fabulous | eda | [fabulous-docs](https://fabulous.readthedocs.io/en/latest/) |
| glayout | eda + analog | [glayout-repo](https://github.com/idea-fasoc/OpenFASOC/tree/main/openfasoc/generators/glayout) |
| ciel | eda | [ciel-code](https://github.com/fossi-foundation/ciel) |
| chipalooza | analog | [chipalooza-site](https://opencircuitdesign.com/chipalooza/) |
| ihp-free-mpw | shuttle | [ihp-mpw-intake](https://ihp-open-ip.readthedocs.io/) |
| opensusi | shuttle | [opensusi-service](https://www.opensusi.org/mpw-application) |
| kianv | ip | [kianv-tt06](https://tinytapeout.com/chips/tt06/tt_um_kianV_rv32ima_uLinux_SoC) |
| tmrx | eda | [tmrx-paper](https://arxiv.org/abs/2612.24570) |
| as2650 | ip | [as2650-feature](https://wafer.space/news/tholin-feature) |
| analog-design-bench | ai + analog | [analog-bench-docs](https://github.com/MiniMax-AI/Chip-First-Exam) |
| agent-ic-flow | ai + eda | [codex-ic-flow](https://github.com/TwilightXQY/agent-based-ic-flow) |
| npu-array | ai + ip | [npu-conversation](https://arxiv.org/abs/2612.36377) |
| montebianco | ai + hdl | [montebianco-paper](https://arxiv.org/abs/2612.04389) |

与项目分类分开，核对以下代码和版图。下表记录根目录许可文件所列范围，保留文件级例外与第三方权利。Tiny Tapeout 的集成工具和 JKU 公开版图库作为补证样本另计。retroSoC 的现有代码不能把已取消的 TT10 计划变成成功流片。

| 对象 | 固定版本与文件 | 技术层 | 仓库所列条款 |
| --- | --- | --- | --- |
| retrosoc | [retroSoC/retroSoC · 707d40eeca](https://github.com/retroSoC/retroSoC/blob/707d40eecab0285dbc16f49299b53e887f45b9fc/rtl/ip/core/mgmt_core_wrapper.sv) | rtl | [MulanPSL-2.0](https://github.com/retroSoC/retroSoC/blob/707d40eecab0285dbc16f49299b53e887f45b9fc/LICENSE) |
| tiny-platform | [TinyTapeout/tt-support-tools · 18d837117b](https://github.com/TinyTapeout/tt-support-tools/blob/18d837117bb87eb958fb0bd8702b498aed1652f7/tt_tool.py) | tools | [Apache-2.0](https://github.com/TinyTapeout/tt-support-tools/blob/18d837117bb87eb958fb0bd8702b498aed1652f7/LICENSE) |
| tmrx | [Xelef2000/TMRX · 438484b6b9](https://github.com/Xelef2000/TMRX/blob/438484b6b922bfc99e412d861c773455509b66ef/src/tmrx.cc) | tools | [Apache-2.0](https://github.com/Xelef2000/TMRX/blob/438484b6b922bfc99e412d861c773455509b66ef/LICENSE) |
| kianv | [splinedrive/KianV-RV32IMA-RISC-V-uLinux-SoC · e6f0d3f5a9](https://github.com/splinedrive/KianV-RV32IMA-RISC-V-uLinux-SoC/blob/e6f0d3f5a993a98d58ac7218903bd57402c3b31f/src/alu.v) | rtl | [Apache-2.0](https://github.com/splinedrive/KianV-RV32IMA-RISC-V-uLinux-SoC/blob/e6f0d3f5a993a98d58ac7218903bd57402c3b31f/LICENSE) |
| as2650 | [AvalonSemiconductors/AS2650 · 24ec9dd956](https://github.com/AvalonSemiconductors/AS2650/blob/24ec9dd95697673f914f2aa230d992afeb634d65/verilog/rtl/IO_Block/gpios.v) | rtl | [Apache-2.0](https://github.com/AvalonSemiconductors/AS2650/blob/24ec9dd95697673f914f2aa230d992afeb634d65/LICENSE) |
| npu-array | [AnonymousR2021/chip-design-by-conversation · 4cfd8883ac](https://github.com/AnonymousR2021/chip-design-by-conversation/blob/4cfd8883ac70bc4e0271b6ce88d1e8d5b99661ef/L0_rtl/chip/npu_chip.v) | rtl | [Apache-2.0](https://github.com/AnonymousR2021/chip-design-by-conversation/blob/4cfd8883ac70bc4e0271b6ce88d1e8d5b99661ef/LICENSE) |
| analog-design-bench | [MiniMax-AI/Chip-First-Exam · 6c6e2c2ce8](https://github.com/MiniMax-AI/Chip-First-Exam/blob/6c6e2c2ce8e755e1c7c7d630aba15302fcfa5e37/analog/tasks/2608/sky130-analog-input-mux-8to1-pvt/tests/verify.py) | verification | [Apache-2.0 (software) / CC BY-NC 4.0 (benchmark content)](https://github.com/MiniMax-AI/Chip-First-Exam/blob/6c6e2c2ce8e755e1c7c7d630aba15302fcfa5e37/LICENSE) |
| agent-ic-flow | [TwilightXQY/agent-based-ic-flow · 5a9a7ba902](https://github.com/TwilightXQY/agent-based-ic-flow/blob/5a9a7ba90271d654400b2a551d3be2e31472d598/subskills/LDO/scripts/ngspice_common.py) | 未判定 | 未核实 |
| jku-gallery-project | [iic-jku/open-source-chip-gallery · ff5c1a5644](https://github.com/iic-jku/open-source-chip-gallery/blob/ff5c1a5644382de01253145f490a0342780f9bc0/sky130A-iqmod-ttsky25b/sky130A-iqmod-ttsky25b_top.gds) | gds | [Apache-2.0](https://github.com/iic-jku/open-source-chip-gallery/blob/ff5c1a5644382de01253145f490a0342780f9bc0/LICENSE) |

- [openram-project](https://openram.org/) 明示由 VLSIDA 维护。[cocotb-maintainers](https://docs.cocotb.org/en/stable/contributors.html) 采用分工维护，按文档列示六名维护者，FOSSi 提供组织支持。
- 额外检查 IHP 共享设计库的子项目引用。仅凭集合仓库的许可不为各设计增加统一开放层。Analog Design Bench 的评测脚本和基准内容分开列示。Agent-Based IC Flow 可见脚本，未核实许可，保留未知。

### 八个原有关系缺口

| 候选 | 结论及依据 |
| --- | --- |
| konrad-beckmann | [flame-demo](https://tinytapeout.com/chips/ttihp0p2/tt_um_kbeckmann_flame) 直接列出 TTIHP0p2 第 107 号设计的两位作者。增加与该批次的贡献关联，不推算个人交稿日 |
| cnx-software | [cnx-about](https://www.cnx-software.com/about/) 能证明媒体身份，没有新证据确认原帖分工 |
| junichi-okamura | [okamura-aist](https://www.aist.go.jp/aist_j/information/research_bases/kyushu/news/announce/20250514OpenSUSI) 确认 OpenSUSI 职务，不能证明其参与某批次征集 |
| johan-euphrosine | [proppy-xls](https://wiki.f-si.org/index.php?title=Porting_software_to_hardware_using_XLS_and_open_source_PDKs) 确认讲者。缺活动日期，页面编辑日不可代替 |
| vsd-training | [vsd-program](https://www.vlsisystemdesign.com/) 课程目录尚不能定位具体一期 |
| zero-asic、andreas-olofsson | [zero-history](https://www.zeroasic.com/history) 和 [zero-team](https://www.zeroasic.com/about) 只足以确认组织背景与团队关系，未用旧社交帖增加角色 |
| parallax-software | [opensta-guide](https://github.com/parallaxsw/OpenSTA) 仓库归属不足以证明某一次发布由其负责 |

## 73　流片批次与技术关系

逐批查阅 Tiny Tapeout 目录和可用的晶圆服务记录。每批已有的项目数保持原值。19 个候选中 4 个批次新增阶段证据，覆盖批次数净增 2 个。

| 候选 | 证据与决定 |
| --- | --- |
| TTGF26a、TTGF26b | [ttgf26a-transfer](https://wafer.space/tinytapeouts/ttgf26a/ws-run2-t26a/)、[ttgf26b-transfer](https://wafer.space/tinytapeouts/ttgf26b/ws-run2-t26b/) 各自指明 2026-07-04 版图交给 wafer.space。保留两份独立设计，母批次的回片和发货不能自动赋给子批次 |
| TTSKY26b、TTSKY26c、TTSKY26d、TTSKY26e | 目录、开放征集或构建记录未直接确认送往代工方的时间，暂留空 |
| TTIHP26b | 送制准备仓库不能证明实际交接 |
| TTGF26c、TTGF26d、TTGF26e、TTGF26f、TTGF26g、TTBOAT26 | 目录或计划日期不足以证明该批实际制造或寄送，留空 |
| TTIHP25a | [ttihp25a-packaged](https://tinytapeout.com/news/ttihp25a-name/) 在 2026-02-26 确认制造与封装。该日为报道上界 |
| TTSKY25b | [ttsky25b-handoff](https://tinytapeout.com/news/ttsky25b-submitted/) 收紧送制证据上界。[uoft-simproc](https://uoftasic.com/blog/simproc-silicon-back/) 在 2026-12-04 报告 SimProc 演示板到手，只计该项目回片，不外推整批交付 |
| TT09、TTIHP25b、TTSKY25a、TTGF0p2 | 缺少同等强度的后续批次证据。预计寄送、母批次出货以及版图可见均不作为子批次交付 |

| 技术候选 | 核验结果 |
| --- | --- |
| NPU v1.1 × Yosys、OpenROAD、ASAP7 | [npu-flow-p8](https://github.com/AnonymousR2021/chip-design-by-conversation/blob/4cfd8883ac70bc4e0271b6ce88d1e8d5b99661ef/README.md) 确认 3 条直接使用关系。ASAP7 为预测工艺，未推断实物 |
| TMRX × Yosys、OpenROAD | [tmrx-paper](https://arxiv.org/abs/2612.24570) 确认插件及实现成本评估工具，限该论文范围 |
| MonteBianco × Yosys | [montebianco-checks](https://arxiv.org/pdf/2612.04389) 确认逻辑等价性核对，不能据此认定原 CPU 采用同一综合流程 |
| Agent-Based IC Flow × ngspice、Magic | [codex-ic-flow](https://github.com/TwilightXQY/agent-based-ic-flow) 提供指南，缺同一具体设计和版本的实际使用记录 |
| AS2650 × LibreLane | [as2650-feature](https://wafer.space/news/tholin-feature) 记载开发者使用经验，未据此指向某一版本 |
| retroSoC TT10 × LibreLane | [retrosoc-files-p8](https://github.com/retroSoC/retroSoC/blob/707d40eecab0285dbc16f49299b53e887f45b9fc/rtl/ip/core/mgmt_core_wrapper.sv) 为另一版 RTL，不能作为原投稿计划的工具依据 |

## 74　地点、历史和报道

以下 12 个事件逐项复核。7 个新增地点全部为机构所在地。跨国合作只在有明确主体及角色时才定位。保留现有地域模型，不能推断作者常住地、制造地或生态排名。

- magic-start · 美国 · [magic-berkeley](https://www2.eecs.berkeley.edu/Pubs/TechRpts/1983/5295.html)
- openroad-darpa · 美国 · [openroad-grant](https://jacobsschool.ucsd.edu/news/release/2605?id=2605)
- chipyard-micro · 美国 · [chipyard-paper](https://people.eecs.berkeley.edu/~ysshao/assets/papers/chipyard2020-ieeemicro.pdf)
- qtcore-announcement · 美国 · [qtcore-nyu](https://engineering.nyu.edu/news/chip-chat-chip-hand-nyu-tandon-researchers-fabricate-worlds-first-chip-designed-through)
- aion-preprint · 瑞士 · [aion-paper](https://arxiv.org/pdf/2612.07261)
- ieda-paper · 中国 · [ieda-author-list](https://arxiv.org/pdf/2308.01857)
- rptu-teaching · 德国 · [rptu-vga-paper](https://arxiv.org/pdf/2601.13815)

- basilisk-release、croc-release 的国际合作研究不压缩为一个单一国家，agent-ppa 存在多个研究单位。
- ghazi-announcement 的庆祝报道和 munich-submission 的课程说明不能确定相应送制事件发生地。

六条内容线索按报道 ID 处理。国内核对香山主仓库千次派生、双周报 118 和 ECOS 巴基斯坦峰会回顾。前者新增一个事件和一篇报道，双周报原文留作后续复核，峰会已有记录。海外核对 TTSKY25b 送制、TTIHP25a 封装和 SimProc 回片。送制公告关联既有截止事件，另两条补强阶段证据。两篇新稿均有中英文文本，分别引用 [xiangshan-forks-report](https://docs.xiangshan.cc/zh-cn/latest/blog/2026/12/14/news-xiangshan-1000forks/) 和 [ttsky25b-handoff](https://tinytapeout.com/news/ttsky25b-submitted/)。本轮不启动运营排程。

## Evidence summary

All 24 reviewed projects now carry sourced function labels. Eight more projects have a documented layer. A repository identity is distinct from its maintainers. The review adds four stage observations across 19 candidates and six direct links from ten candidates. Seven of twelve geographic checks support institutional attribution. Two reports come from six leads, with one new event. Unknowns remain unclassified, including predicted shipping and unsupported manufacturing claims.
