# 40–42 历史、流片与关系补证 · Evidence review

与第 66 版比较，第 67 版新收 29 个事件、2 个项目、40 个出处、1 个批次和 24 个地点对象。历史事件现有 482 条，2018 年以前的事件从 13 条增至 26 条。报道仍为 196 篇。档案按证据精度记录，历史补录不计作当天新闻。

Edition 67 adds 29 events, two projects, 40 sources, one shuttle record and 24 location records. The archive now contains 482 events, including 26 before 2018. Historical additions do not inflate the 196 news reports.

第 68 版仅改进流片阶段日期的英文提示，保留第 67 版数据与审核记录。第 66→67 版的差异可通过本地 pnpm dataset replay 查阅，当前相邻版本差异为 67→68。

Revision 68 clarifies the evidence date caption. It has the same facts as revision 67. Use the private replay report to inspect the 66→67 change set.

## 40　历史节点复核 · History decisions

| 候选 | 结论 | 依据 |
| --- | --- | --- |
| OpenRISC 1000 | 2001-04-07 为手册首次公开日期。处理器制造日另查 | [修订表](https://opencores.org/websvn/filedetails?path=%2Fopenrisc%2Ftrunk%2Fdocs%2Fopenrisc-arch-1.0-rev0.pdf&repname=openrisc#page=11) |
| OpenSPARC T1 | 采用 2006-03，设计包包含 Verilog RTL | [Oracle](https://www.oracle.com/servers/technologies/opensparc-t1-page.html) |
| OpenSPARC T2 | 同一概述出现 2007 年和 2008 年初两种表述，不指定首次开放时间 | [概述](https://www.oracle.com/servers/technologies/opensparc.html) |
| Linux 3.1 | 2011-10-24 发布，纳入 OpenRISC 支持 | [版本记录](https://kernelnewbies.org/Linux_3.1) |
| ORConf | 2012 年首次会议，2013–2014 年有 mor1kx 议题 | [首届议程](https://archive.orconf.org/2012/) |
| PULP | 2013 年联合启动，保留年份，未把 2023 年的回顾发布日期当作起点 | [项目沿革](https://www.pulp-platform.org/projectinfo.html) |
| FOSSi | 2015-10-10 启动公告，当时法律设立仍在进行中 | [原公告](https://fossi-foundation.org/blog/2015-10-10-welcome) |
| PULPino | 2016-03-30 为校方报道日，采用报道所述 RISC-V 实现，未推断精确首发日 | [ETH Zurich](https://ethz.ch/en/news-and-events/eth-news/news/2016/03/open-source-microprocessor.html) |
| 一生一芯 | 补第二、三期节点。第三期 760 为报名人数 | [往期回顾](https://ysyx.oscc.cc/project/intro-past.html) |
| iEDA | 两次早期设计按项目列出的 2022-02-02、2022-08-12 收录，不把流片日当实测日 | [001](https://ieda.oscc.cc/en/activities/tape-out/iEDA-Chip-001.html) · [002](https://ieda.oscc.cc/en/activities/tape-out/iEDA-Chip-002.html) |
| ICS55 | 复用 2025-10；独立公告的日精度不替代原事件 | [PDK 文档](https://icsproutpdk.openecos.com/zh-cn/latest/) |
| ECOS | 关联首轮征集、版图提交及测试结果，保留 C2、C3 的异常 | [测试报告](https://openecos.com/en/news/20260922_1st_55nm_tapeout_results) |

The two bilingual timeline paths link to event records and inherit their dates. They disappear from a partial edition if a required step is missing. The OpenSPARC T2 date is unresolved. The Latch-Up 2025 archive ends on May 3 while the [event page](https://fossi-foundation.org/latch-up/2025) lists May 4. Only May 2 is used as the opening date.

## 41　15 个原工艺缺口 · Process audit

逐项核对配置的 id 与 pdk，证据固定到具体提交。配置描述设计所用的工艺套件，不能由此断定加工完成。TTGF26b 和 TTBOAT26 的配置截止字段与批次表不同，本次只取工艺。TT10 已取消，没有据此补写工艺。TTIHP27a 使用 ihp-sg13cmos5l，不能沿用 TTIHP26b 的 ihp-sg13g2。

| 批次 | pdk 原值 | 官方 config.yaml |
| --- | --- | --- |
| TTIHP27A | ihp-sg13cmos5l | [75dae81c](https://github.com/TinyTapeout/tinytapeout-ihp-27a/blob/75dae81c17b5afe16bd8c8676a4dec9cbaa7a9fa/config.yaml) |
| TTSKY26B | sky130A | [c075dd1b](https://github.com/TinyTapeout/tinytapeout-sky-26b/blob/c075dd1b812306e35ef3cfba648749cd7ed95d62/config.yaml) |
| TTGF26A | gf180mcuD | [54f1b1c5](https://github.com/TinyTapeout/tinytapeout-gf-26a/blob/54f1b1c583cdfefc0ef5a4b8a446a14d0aa12c7e/config.yaml) |
| TTGF26B | gf180mcuD | [5ac6c663](https://github.com/TinyTapeout/tinytapeout-gf-26b/blob/5ac6c66398e8dd1f80135dbf18060ab44f504ae5/config.yaml) |
| TTSKY26C | sky130A | [ce7a1b2a](https://github.com/TinyTapeout/tinytapeout-sky-26c/blob/ce7a1b2adcba3dc92c5c41676573393a46ac0d08/config.yaml) |
| TTIHP26B | ihp-sg13g2 | [28094c5d](https://github.com/TinyTapeout/tinytapeout-ihp-26b/blob/28094c5d5b02f7719f4d56d134729448725c6020/config.yaml) |
| TTSKY26D | sky130A | [f8eec323](https://github.com/TinyTapeout/tinytapeout-sky-26d/blob/f8eec323d271365fd41ab5fde21331254c493b8c/config.yaml) |
| TTSKY26E | sky130A | [c341c75d](https://github.com/TinyTapeout/tinytapeout-sky-26e/blob/c341c75dc7c59e3403025e70dd4d33c5fc9cc3b1/config.yaml) |
| TTGF26C | gf180mcuD | [053f950f](https://github.com/TinyTapeout/tinytapeout-gf-26c/blob/053f950fbf73d4c75c5c97174bd7360115573048/config.yaml) |
| TTGF26D | gf180mcuD | [b49cc4c7](https://github.com/TinyTapeout/tinytapeout-gf-26d/blob/b49cc4c7fb6043c681bb3062d5982589f9321446/config.yaml) |
| TTGF26E | gf180mcuD | [fd5b4893](https://github.com/TinyTapeout/tinytapeout-gf-26e/blob/fd5b48931376d9d02019fd9f0bc3d8670c6eab6e/config.yaml) |
| TTGF26F | gf180mcuD | [c6f276a4](https://github.com/TinyTapeout/tinytapeout-gf-26f/blob/c6f276a4541d3ba4d2cb13af91e76f0fa5557888/config.yaml) |
| TTBOAT26 | gf180mcuD | [05059435](https://github.com/TinyTapeout/tinytapeout-boat-26/blob/050594350566486df0e52ca6c511a4a3f5a08bb0/config.yaml) |
| TTGF26G | gf180mcuD | [d08a3d52](https://github.com/TinyTapeout/tinytapeout-gf-26g/blob/d08a3d524020eaa0a5eef6d11306e658633f43d3/config.yaml) |
| TT10 | 未确认 / unknown | [取消记录](https://tinytapeout.com/chips/) |

新增的 ECOS 首轮批次独立计数。现有 56 条批次记录，其中 22 条为母批次。33/34 个非母批次有工艺字段。ECOS 未给出与现有 Tiny Tapeout 投稿统计可比的总数，保留空值。

- [TT01](https://tinytapeout.com/news/tt01-launch/) 只给出已提交阶段。152 为投稿项目数。
- [TT02](https://zerotoasiccourse.com/post/tinytapeout02/) 区分 165 份投稿与送制造版图中的 164 项设计。[扫描链测试](https://tinytapeout.com/news/tt02-silicon-bringup/)不能证明全部用户设计可用。按报告日给出回片上界。
- [TT03](https://tinytapeout.com/news/tt03-closes/) 的 100 份新投稿与 149 个复用设计分列。发货与验证分开。
- TT10 保留个人意向与取消两条证据。TTIHP27a 只列日程。ECOS 在 2026 年 7 月已有封装芯片，9 月报告板级测试结果，UART1 和 I2C 的限制随结论列出。

A run's optional progress list uses stage, asOf, source and bilingual note. Treat asOf as the latest date by which the claim holds, not an inferred day of manufacture. Keep status for the call or submission. processSource points to the cited configuration. Missing measurements stay unknown. A status of submitted never implies tested.

## 42　地点、开放范围和技术关系 · Atlas and relationships

已审 40 个地理候选。下列 24 项采用，包含 23 个活动地点、1 个机构所在地。累计 50/482 个事件有国家记录，分属 20 个国家或地区。其余 432 个事件保留未知。地图数值表示收录量，样本偏向有公开会务记录的会议。

| 事件 ID | 地区 | 角色 | 来源 |
| --- | --- | --- | --- |
| orconf-2012 | SE | venue | [fossi-venues](https://fossi-foundation.org/events/archive) |
| orconf-2013 | GB | venue | [fossi-venues](https://fossi-foundation.org/events/archive) |
| orconf-2014 | DE | venue | [fossi-venues](https://fossi-foundation.org/events/archive) |
| orconf-2016 | IT | venue | [fossi-venues](https://fossi-foundation.org/events/archive) |
| orconf-2017 | GB | venue | [fossi-venues](https://fossi-foundation.org/events/archive) |
| orconf-2018 | PL | venue | [fossi-venues](https://fossi-foundation.org/events/archive) |
| orconf-2019 | FR | venue | [fossi-venues](https://fossi-foundation.org/events/archive) |
| orconf-2023 | DE | venue | [fossi-venues](https://fossi-foundation.org/events/archive) |
| orconf-2024 | SE | venue | [fossi-venues](https://fossi-foundation.org/events/archive) |
| orconf-2025 | ES | venue | [fossi-venues](https://fossi-foundation.org/events/archive) |
| latch-up-2019 | US | venue | [fossi-venues](https://fossi-foundation.org/events/archive) |
| latch-up-2023 | US | venue | [fossi-venues](https://fossi-foundation.org/events/archive) |
| latch-up-2024 | US | venue | [fossi-venues](https://fossi-foundation.org/events/archive) |
| latch-up-2025 | US | venue | [fossi-venues](https://fossi-foundation.org/events/archive) |
| fossi-wosh-2019 | CH | venue | [fossi-venues](https://fossi-foundation.org/events/archive) |
| fossi-fiesta-2018 | US | venue | [fossi-venues](https://fossi-foundation.org/events/archive) |
| fossi-riscv-2017 | DE | venue | [fossi-venues](https://fossi-foundation.org/events/archive) |
| fossi-kickoff | CH | venue | [fossi-launch](https://fossi-foundation.org/blog/2015-10-10-welcome) |
| latchup-2026 | CA | venue | [fossi-venues](https://fossi-foundation.org/events/archive) |
| shenzhen-meetup | CN | venue | [ecos-meetup](https://openecos.com/en/news/20261209_szoss_2026) |
| fsic-2022 | FR | venue | [fsic-2022-program](https://wiki.f-si.org/index.php?title=FSiC2022) |
| tt-usa-2024 | US | venue | [tt-usa-report](https://tinytapeout.com/news/usa-events/) |
| ecos-pakistan-robot | PK | venue | [ecos-pakistan-recap](https://openecos.com/news/20260403_osoc_pss_2026/) |
| tampere-chip-course | FI | institution | [tampere-course](https://www.tuni.fi/en/tau/news-and-events/tampere-university-trains-future-system-chip-experts-through-new-chip) |

另 16 项未填地点。下列决策仅涉及地域归因，原事实仍可查。

| 候选 ID | 证据限制 |
| --- | --- |
| pulp-start, pulpino-eth-report, ieda-paper, croc-release | 合作方或论文署名不能唯一指向事件发生地 |
| tt01-opens, tt02-closes, tt03-closes, ttihp-call | 线上征集与截止时间不能作为制造地依据 |
| pico-workshop, tt-online-plan, retrosoc-plan, openlane2-announcement | 线上活动、个人计划或公告无独立线下地点依据 |
| basilisk-release, librelane-3, ics55-release, ecos-first-results | 项目发布或测试报道不能仅按工艺或团队名称定位 |

**12 个开放范围候选。** OpenRISC 依据[项目说明](https://openrisc.io/)记录开放 ISA，OpenSPARC T1 依据 Oracle 资料记录 RTL。复核下表 10 个已有声明，不从一项开放推断整套链路。全库 114 个项目中有 50 个提供开放范围或硅状态说明，46 个有至少一项技术层证据。

| 项目 | 本次采用的范围 | 证据 |
| --- | --- | --- |
| Tiny Tapeout 01 | MPW7 的 PDK | [项目报告](https://tinytapeout.com/news/tt01-launch/) |
| OpenLane | 工具 | [公开征集公告](https://www.skywatertechnology.com/google-partners-with-skywater-and-efabless-to-enable-open-source-manufacturing-of-custom-asics/) |
| iEDA | 工具 | [论文](https://arxiv.org/abs/2308.01857) |
| Verilator | 工具 | [项目页](https://www.veripool.org/verilator/) |
| Yosys | 工具 | [手册](https://yosyshq.readthedocs.io/projects/yosys/en/latest/) |
| OpenROAD | 工具 | [手册](https://openroad.readthedocs.io/en/latest/) |
| OpenSTA | 工具 | [仓库](https://github.com/parallaxsw/OpenSTA) |
| LibreLane | 工具 | [仓库](https://github.com/librelane/librelane) |
| Basilisk | RTL、工具与 PDK | [实现](https://github.com/pulp-platform/cheshire-ihp130-o) · [论文](https://arxiv.org/abs/2406.15107) |
| Coriolis | Hurricane 工具源码 | [快照](https://github.com/lip6/coriolis/tree/03d27aef89e68ebc25a71994f0c5a0a00faaa52e/hurricane/src) |

**8 个原缺事件项目。** BSC、KIT 和 Down Underflow 复用活动记录。坦佩雷大学补课程发布日。SHAKTI IRIS-LV 不借用同页其他芯片的发货日，Coriolis 的源码快照未证明首发日，UMSA 活动原页未能核验，Jaramillo 的设计清单未证明制造日期。后四者保留项目入口，等待更明确的事件证据。

**10 条有向技术关系。** 以事件主体为起点，target 必须出现在该事件 related 中，source 必须是该事件引用的出处。版本由 version 限定，日期沿用事件 on。仅同场出现不生成技术关系。

- [LibreLane 3.0.0 Classic](https://github.com/librelane/librelane/blob/3.0.0/librelane/flows/classic.py) → Verilator、Yosys、OpenROAD、Magic。
- [Basilisk](https://arxiv.org/abs/2406.15107) → Yosys、OpenROAD、RISC-V。
- [Croc](https://arxiv.org/abs/2502.05090) 和 [PULPino](https://ethz.ch/en/news-and-events/eth-news/news/2016/03/open-source-microprocessor.html) 各自实现 RISC-V。
- [一生一芯 YSYX-8-C1 至 C3](https://openecos.com/en/news/20260922_1st_55nm_tapeout_results) 使用 ICsprout 55 nm PDK。

The optional technologyLinks array distinguishes uses-tool, uses-pdk and implements-isa. The graphic shows one dated case at a time and links each edge to its original evidence. Shared-event browsing remains separate. Atlas counts unique event IDs and keeps institutional locations distinct from venues. Unplaced events do not appear as map pins.
