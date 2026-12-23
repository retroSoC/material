# 开源芯片生态素材库（Open-Source Silicon Ecosystem Material Library）

> 用途：为「按年份 + 大洲巡礼」的开源芯片生态深度文章提供可直接引用的素材。
> 采集方式：X 全库搜索（search_posts_all）+ 关键账号时间线（get_users_posts），辅以官方网站、新闻稿、项目文档等 Web 来源，以及公开 LinkedIn 帖子/文章（标注 [LinkedIn]）。
> 采集时间：2026-12-23（新加坡时间，含 PULP Platform / DTU / JKU 专项补充，以及模拟/数模工具、IEEE SSCS PICO/Chipathon、Agent+IC 早期论文、埃及、拉美、大洋洲与北欧等方向的查漏补缺；含 @splinedrive（显示名 “asic destroyer”）专项调研、LinkedIn 交叉补充，以及 Greyhound/FABulous eFPGA、TinyQV、比利时/法国/印度本土工作与 2026-12 Agent+IC 新进展补充；第五轮补充 OpenRAM、qflow、OpenSTA、DREAMPlace、Chipyard/Hammer、OpenTitan、MOSbius、Spade/Silice、IHP Free MPW（FMD-QNC）等基础工具与项目，以及西班牙、芬兰、荷兰、匈牙利、韩国、印度尼西亚、巴西、哥伦比亚、阿根廷/乌拉圭、危地马拉、玻利维亚、葡萄牙等国家/地区素材）；第六轮补充波兰 Antmicro、捷克 Tropic Square、cocotb/GHDL/Ciel/gLayout 等工具、斯坦福与伯克利流片课程、高中生案例及 AnalogCoder 等 Agent+IC 工作；第七轮补充 wafer.space Run 1/2/3 与 Tiny Tapeout GF180 合作、ChipFoundry 2025 回顾、Chipalooza 模拟 IP 挑战、CMU/Cornell/多伦多大学/慕尼黑等高校课程与团队、Hazard3、AION 等 Agent+IC 工作，以及斯里兰卡 UNIC-CASS 团队）。
> 日期口径：X 帖子日期已由 UTC 换算为**新加坡时间（UTC+8）**的日期；Web 来源日期以页面标注为准。
> 可信度说明：本文所有 X 链接、账号、日期均来自实际检索返回结果；所有数字均出自所列来源原文。未能核实的内容不会写入。凡属主观判断的「热度」均标注为**定性评估**。
> 账号核实备注：任务中列举的部分 handle 在 X 上不存在或并非所指对象，已按实际检索结果更正——FOSSi Foundation 为 **@FossiFoundation**；VLSI System Design 为 **@VLSISystemDes**；@mshalan 的资料显示为 "Marissa Shalan"，与 Mohamed Shalan 无关，故未作为来源使用；@chipfoundry 仅 3 条帖子、1 个关注者，另有 @_chipfoundry（无帖子），均无法确认为官方账号；未找到 librelane、IHP_Microelec、RTimothyEdwards、wafer_space 的账号。

---

## 一、开源芯片生态完整历史时间轴与核心里程碑 (Master Timeline & Milestones)

| 日期 | 里程碑 | 地区 | 来源 |
| --- | --- | --- | --- |
| 1983-02 | UC Berkeley 的 John Ousterhout 团队开始开发 **Magic** VLSI 版图编辑器（以 BSD 许可随 Berkeley VLSI Tools 发布），是最早的开源 EDA 工具之一；现仓库为 github.com/RTimothyEdwards/magic | 美洲·美国 | [Wikipedia: Magic](https://en.wikipedia.org/wiki/Magic_(software)) |
| 1993 | **ngspice** 开源混合信号电路仿真器首次发布（基于 Berkeley SPICE 3f5，以及 Xspice、Cider；BSD-3-Clause），此后成为 SKY130 / GF180MCU / IHP 开源模拟流程的标准仿真器 | 国际开源项目 | [Wikipedia: Ngspice](https://en.wikipedia.org/wiki/Ngspice) |
| 1994 / 1998 | **Verilator** 由 DEC 的 Paul Wasson 于 1994 年创建，1998 年 Digital 同意公开源码；2001 年 Wilson Snyder 发布首个打包的公开版本 Verilator2 | 美洲·美国 | [Verilator Contributors](https://verilator.org/guide/latest/contributors.html) |
| 2013 | **Yosys** 开源综合框架的设计与实现是 Clifford Wolf 在维也纳工业大学的本科论文（Bachelor Thesis）课题 | 欧洲·奥地利 | [Yosys 文献 [Wol13]](https://yosyshq.readthedocs.io/projects/yosys/en/latest/bib.html) |
| 2013-04 | Tim Edwards（Open Circuit Design）发布 **qflow** v1.0：基于 Yosys/Odin-II + ABC、graywolf、qrouter 等全开源软件与开源标准单元库的端到端数字综合与布局布线流程，是 OpenLane 之前个人与教学场景常用的开源 RTL-to-GDS 流程 | 美洲·美国 | [qflow GitHub](https://github.com/RTimothyEdwards/qflow) |
| 2013-06-12 | 基于 Python 的开源 RTL 验证框架 **cocotb** 完成首次公开提交，此后成为 Tiny Tapeout 等开源芯片流程中常用的验证工具 | 国际开源项目 | [cocotb 十周年](https://www.cocotb.org/2023/06/12/10-years-of-cocotb.html) |
| 2016（ICCAD） | UC Santa Cruz 的 Matthew Guthaus 团队（与 James Stine 等）发表 **OpenRAM**：开源 SRAM 编译器，可生成 SRAM 版图、网表与时序/功耗模型；此后成为 SKY130 等开源 PDK 上生成 SRAM 宏的主要开源工具 | 美洲·美国 | [OpenRAM](https://openram.org/) |
| 2018-07 | DARPA 在 ERI Summit 公布 IDEA 计划；UC San Diego（Andrew Kahng 任 PI）牵头 **OpenROAD**，目标是 24 小时内、无人干预地完成 RTL-to-GDSII | 美洲·美国 | [OpenROAD Timeline](https://openroad.org/about/timeline.html) |
| 2018-09-28 | Parallax Software（James Cherry）发布 **OpenSTA** Release 2.0.0，开源门级静态时序分析器，后被 OpenROAD 集成为时序分析核心 | 美洲·美国 | [OpenSTA ChangeLog](https://github.com/parallaxsw/OpenSTA/blob/master/doc/ChangeLog.md) |
| 2019-08 | 国科大与中科院计算所启动「**一生一芯**」（OSOC）计划 | 亚洲·中国 | [一生一芯 项目概述](https://ysyx.oscc.cc/project/intro.html) |
| 2019-08-31 | @OpenROAD_EDA 发布首帖："Hello from the OpenROAD project!" | 美洲·美国 | https://x.com/openroad_eda/status/1167471437042421760 |
| 2019-10-07 | **OpenDB** 以 BSD-3 开源 | 美洲·美国 | https://x.com/openroad_eda/status/1180997221707390976 |
| 2019-11 | Google 与 lowRISC 及合作伙伴宣布 **OpenTitan**，首个透明的开源硅信任根（transparent silicon root of trust）项目 | 美洲·美国 / 欧洲·英国 | [OpenTitan History](https://opentitan.org/history/) |
| 2019-11-18 | Google 与 Tim Ansell 向 UCSD 捐赠 17.5 万美元支持 OpenROAD | 美洲·美国 | https://x.com/openroad_eda/status/1196423316199944192 |
| 2019-12-19 | 一生一芯首期：5 位本科生完成 64 位 RISC-V SoC「果壳」设计并投片（SMIC 110nm） | 亚洲·中国 | [国科大新闻网](https://news.ucas.ac.cn/kyrw/aecc101ef2054a1d849a1d10f479e5e0.htm) |
| 2020-06-30 | Tim Ansell 在首场 FOSSi Dial-Up 上发布 **SkyWater PDK（SKY130）**，首个可制造的开源 PDK；Google 与 Efabless 同时宣布免费 MPW 流片 | 美洲·美国 | [FOSSi blog](https://fossi.foundation/blog/2020-06-30-skywater-pdk) ／ https://x.com/fossifoundation/status/1278026462159876099 |
| 2020-07-25 | 国科大发布一生一芯首期成果：芯片回片后成功运行 Linux | 亚洲·中国 | [国科大新闻网](https://news.ucas.ac.cn/kyrw/aecc101ef2054a1d849a1d10f479e5e0.htm) |
| 2020-11-12 | Google 赞助的 **Open MPW** 班车开始接受投稿；Efabless 发布 Apache 2.0 许可的 **OpenLane** RTL2GDS 流程与 **Caravel** 载具 SoC | 美洲·美国 | [SkyWater 新闻稿](https://www.skywatertechnology.com/google-partners-with-skywater-and-efabless-to-enable-open-source-manufacturing-of-custom-asics/) |
| 2020-12-16 | **ASAP7** 预测性 7nm PDK 以 BSD3 开源（ASU） | 美洲·美国 | https://x.com/openroad_eda/status/1338959037509947393 |
| 2021-04-06 | 首个 Google 赞助的 MPW 班车在 SkyWater 投片：40 个名额全部占满，约 60% 的设计来自非 IC 专业背景的开发者 | 美洲·美国 | [SkyWater 新闻稿](https://www.skywatertechnology.com/first-google-sponsored-mpw-shuttle-launched-at-skywater-with-40-open-source-community-submitted-designs/) |
| 2021-07 | IEEE SSCS 举办首届开源 IC 设计竞赛（后称 **Chipathon**，属 **PICO** 计划）：61 份投稿，选出 9 个国家的 18 支队伍，合并使用 6 个 SSCS 赞助班车席位；此前 2021 年 4 月 “Democratizing IC Design” 线上工作坊超过 970 人参加 | 美洲·美国（SSCS）/ 全球 | [SSCS PICO Program](https://sscs.ieee.org/technical-committees/tc-ose/sscs-pico-program/) |
| 2022-07-07~09 | **Free Silicon Conference（FSiC）2022** 在巴黎索邦大学举行（建立在 2019 年版本之上），面向模拟与数字集成电路的自由/开源 CAD 生态；此后成为欧洲开源芯片年度会议 | 欧洲·法国 | [F-Si wiki: FSiC2022](https://wiki.f-si.org/index.php?title=FSiC2022) |
| 2022-08-03 | Google 与 GlobalFoundries 以 Apache 2.0 发布 **GF180MCU** 开源 PDK | 美洲·美国 | [Google Open Source Blog](https://opensource.googleblog.com/2022/08/GlobalFoundries-joins-Googles-open-source-silicon-initiative.html) |
| 2022-08-17 | **Tiny Tapeout 01** 上线，152 个项目提交至 Google MPW7（SKY130） | 欧洲（TT 团队） | [TT01 launch](https://tinytapeout.com/news/tt01-launch/) |
| 2022-11-09 | **Tiny Tapeout 2** 上线（首个收费批次），165 个项目 | 欧洲 | [TT chips 列表](https://tinytapeout.com/chips/) |
| 2022-12 | 奥地利 JKU（Harald Pretl）发布 Docker 化开源 IC 设计环境 **IIC-OSIC-TOOLS**（`2022.12`），后逐步预装 SKY130、GF180MCU、IHP SG13G2/SG13CMOS5L、ICS55、TR-1um 与 ASAP7，成为社区最常用的一站式开源数模设计容器 | 欧洲·奥地利 | https://x.com/efabless/status/1600995430724423680 ／ [IIC-OSIC-TOOLS](https://github.com/iic-jku/IIC-OSIC-TOOLS) |
| 2023-02 | **OpenROAD Initiative** 以 501(c)(3) 非营利组织形式成立 | 美洲·美国 | [OpenROAD Timeline](https://openroad.org/about/timeline.html) |
| 2023-03 | **IHP SG13G2** 130nm BiCMOS 开源 PDK 首次公开（仓库建于 2022-09） | 欧洲·德国 | X 转发热点：https://x.com/hn_frontpage/status/1634547742189002755 ／ [GitHub IHP-Open-PDK](https://github.com/IHP-GmbH/IHP-Open-PDK) |
| 2023-05 | NYU 团队发表 **Chip-Chat**（与 GPT-4 对话式设计）；2023-06 获得 Efabless AI-Generated Open-Source Silicon Design Challenge 冠军 | 美洲·美国 | [arXiv 2305.13243](https://arxiv.org/abs/2305.13243) ／ https://x.com/efabless/status/1669776227878711298 |
| 2023-08~09 | **Agent+IC 早期基准与 agent 论文集中出现**：iEDA 论文（2023-08-03，开源物理设计基础设施，并报告 110nm/28nm 流片）；RTLLM（港科大，RTL 生成基准）；ChatEDA（港中文等，LLM 自主 agent 驱动 RTL-to-GDSII）；VerilogEval（NVIDIA，156 道 HDLBits 题的 Verilog 生成基准） | 亚洲·中国 / 中国香港；美洲·美国 | [iEDA](https://arxiv.org/abs/2308.01857) ／ [RTLLM](https://arxiv.org/abs/2308.05345) ／ [ChatEDA](https://arxiv.org/abs/2308.10204) ／ [VerilogEval](https://arxiv.org/abs/2309.07544) |
| 2023-10-31（arXiv v1） | NVIDIA 提交 **ChipNeMo**：面向芯片设计的领域自适应 LLM（领域自适应分词、继续预训练、指令对齐、检索模型），评估工程助手、EDA 脚本生成、缺陷摘要三类应用 | 美洲·美国 | [arXiv 2311.00176](https://arxiv.org/abs/2311.00176) |
| 2023-11-08（arXiv） | NYU 等提交 **AutoChip**：反馈驱动、全自动的 LLM Verilog 生成方法，结合编译器与仿真输出迭代改进；HDLBits 测试通过率 89.19%，比 zero-shot 高 24.2% | 美洲·美国（合作者含澳大利亚 UNSW） | [arXiv 2311.04887](https://arxiv.org/abs/2311.04887) |
| 2023-11-08 | Google 宣布 Open MPW 累计：SKY130 8 个班车 + GF180MCU 1 个试运行，600+ 份投稿来自 19 个国家，制造 360 个设计；SKY130/GF180MCU PDK 将移交 CHIPS Alliance | 美洲·美国 | [Google Open Source Blog](https://opensource.googleblog.com/2023/11/open-source-pdks-joining-linux-foundation-chips-alliance.html) |
| 2024-01-26 | NYU 宣布 Chip-Chat 设计的 QTcore-C1 已流片，称为 "world's first chip designed through conversations with an AI" | 美洲·美国 | [NYU Tandon](https://engineering.nyu.edu/news/chip-chat-chip-hand-nyu-tandon-researchers-fabricate-worlds-first-chip-designed-through) |
| 2024-02-02 | **Tiny Tapeout 6** 开放，新增 power gating、mixed signal 支持与 analog pins | 欧洲 | https://x.com/matthewvenn/status/1753403960537309393 |
| 2024-02（soft launch）/ 2024-04-19 | Efabless 发布 **OpenLane 2**（2024 年 2 月软发布，X 官宣于 2024-04-19） | 美洲·美国 / 非洲·埃及团队 | https://x.com/efabless/status/1781000542212493374 ／ [FOSSi LibreLane 公告](https://fossi.foundation/blog/2025-08-17-librelane) |
| 2024-02-13 | lowRISC 与 OpenTitan 联盟宣布 **OpenTitan 达到商业可用**，称为首个拿到已验证芯片、达到商业可用的开源芯片项目（此前 2023-06 Earl Grey RTL 冻结、2023-11 Earl Grey 流片） | 欧洲·英国 | [lowRISC 新闻](https://lowrisc.org/news/opentitan-commercial-availability/) ／ https://x.com/lowRISC/status/1760451591264506041 |
| 2024-05-10 | 德国 IHP 在公共项目 **FMD-QNC** 资助下的 **IHP Free MPW**（面向高校教学科研等非商业设计的免费 IHP SG13G2 流片）首次 Tape-in | 欧洲·德国 | [IHP-Open-DesignLib](https://ihp-open-ip.readthedocs.io/) |
| 2024-06-21 | **PULP Platform（ETH Zürich & University of Bologna）发布 Basilisk**：首个端到端全开源（开源 RTL + Yosys/OpenROAD 开源 EDA + IHP 130nm 开源 PDK）、可运行 Linux 的 64 位 RISC-V SoC，随后获 DAC 2024 SSH-SoC 最佳研究报告 | 欧洲·瑞士 / 意大利 | [arXiv:2406.15107](https://arxiv.org/abs/2406.15107) ／ https://x.com/pulp_platform/status/1805186297641701534 |
| 2024-08-10 | **Tiny Tapeout 首次在 IHP SG13G2 上完成实验性流片**：测试芯片含 24 个 Tiny Tapeout 用户设计（多个 RISC-V 核、USB CDC、VGA 等），整颗芯片以 Apache 2.0 开源；首个公开 IHP 班车定于 2025 年年中 | 欧洲（TT 团队） | [TT news](https://tinytapeout.com/news/ihp-pdk-partnership/) |
| 2024-09-09~11 | 密歇根大学团队在 MLCAD 2024 发表 **GLayout**：把模拟版图转为与工艺无关的紧凑文本表示，用 LLM 从人类语言生成模拟版图；后被 SSCS Chipathon 2025 等采用 | 美洲·美国 | [IEEE 10740211](https://ieeexplore.ieee.org/document/10740211) |
| 2024-11 | **TT09** 截止，369 个设计来自 21 个国家，利用率 95%；**TT10** 后因 Efabless 关停被取消 | 全球 | [Zero to ASIC: TT09](https://zerotoasiccourse.com/post/tinytapeout09/) ／ [TT chips](https://tinytapeout.com/chips/) |
| 2025-02 | **PULP Platform 发布 Croc 教学 RISC-V SoC**，ETH Zürich 动手 IC 设计课程（VLSI2）自 2025 年春季起转向全开源流程（开源 EDA + Croc IP + IHP 130nm 开源 PDK） | 欧洲·瑞士 / 意大利 | [arXiv:2502.05090](https://arxiv.org/abs/2502.05090) ／ https://x.com/pulp_platform/status/1892951137407438861 |
| 2025-03 初 | **Efabless 关停**（"funding challenges"），TT08/TT09 陷入 limbo，TT10 暂停 | 美洲·美国 | [Tom's Hardware 2025-03-02](https://www.tomshardware.com/tech-industry/semiconductors/efabless-shuts-down-fate-of-tiny-tapeout-chip-production-projects-unclear) |
| 2025-03-28 | **TTIHP25a**（Tiny Tapeout 转向 IHP）截止，547 个项目 | 欧洲·德国 | [TT chips](https://tinytapeout.com/chips/) |
| 2025-03 / 2025-05 | **PULP Platform Basilisk 硅片点亮并成功启动 Linux**（IHP 130nm BiCMOS，34 mm²、2.7 MGE，实测 62 MHz@1.2V、最高 102 MHz@1.64V，当时规模最大的全开源 EDA 流片 SoC） | 欧洲·瑞士 / 意大利 | https://x.com/pulp_platform/status/1904808950010126846 ／ https://x.com/pulp_platform/status/1917814959670530058 ／ [arXiv:2505.10060](https://arxiv.org/abs/2505.10060) |
| 2025-04 / 2025-12 | **Greyhound（TU Graz / Leo Moser）**：首个在 **IHP SG13G2** 130nm BiCMOS 上以全开源流程（**LibreLane** + **FABulous** 开源 eFPGA + OpenHW CV32E40X RISC-V）流片的紧耦合 eFPGA SoC（2025-04 经 IHP Free MPW 流片，2025-12 芯片回片，支持上游 Yosys+nextpnr 生成比特流） | 欧洲·奥地利 / 德国 | [F-Si Wiki](https://wiki.f-si.org/index.php?title=Greyhound:_A_RISC-V_SoC_with_tightly_coupled_eFPGA_on_IHP_SG13G2) ／ [LinkedIn](https://www.linkedin.com/posts/leo-moser_opensource-chip-asic-activity-7404459107300249600-kBQ7) |
| 2025-05-01 | @maksyuki 在 Latch-Up 2025 介绍 **retroSoC**，分别用 Yosys+iEDA+SMIC110 与 OpenLane2+SKY130（Tiny Tapeout）两种后端流片 | 亚洲·中国 | https://x.com/maksyuki/status/1917860954454573253 |
| 2025-07-02~04 | **FSiC 2025** 在 IHP（德国 Frankfurt (Oder)）举办，第五届，30+ 场报告 | 欧洲·德国 | [IHP 总结](https://www.ihp-microelectronics.com/news/detail/the-future-of-open-source-silicon-was-widely-debated-at-ihp-summary-of-the-fsic-2025-conference) |
| 2025-07-17（公告） | FOSSi Foundation 发布 **LibreLane**（OpenLane 2 更名后的继任者），作者 Mohamed Gaber | 欧洲 / 非洲·埃及 | [FOSSi blog](https://fossi.foundation/blog/2025-08-17-librelane) |
| 2025-09-03 | **ChipFoundry**（Umbralogic Technologies LLC）收购 Efabless 的 IP 与技术资产（15 项授权专利 + 3 项申请中） | 美洲·美国 | [GlobeNewswire](https://www.globenewswire.com/news-release/2025/09/03/3143962/0/en/chipfoundry-acquires-efabless-assets-to-propel-custom-silicon-innovation.html) |
| 2025-09 | ECOS 团队开放首批 ICS55 流片申请 | 亚洲·中国 | https://x.com/openecos/status/2059598128500920524 |
| 2025-10-02 | **wafer.space GF180MCU Run 1** 在 Crowd Supply 上线：$7k 获得 1,000 颗 die，GDS 提交截止 12 月 3 日 | 大洋洲·澳大利亚创始人 / 新加坡注册地址 | [wafer.space news](https://wafer.space/news/gf180mcu-run1-live) |
| 2025-10 | **ICS55（ICsprout 55nm）** 开源 PDK 首次发布（浙江创芯 + 浙大 IC 研发，ECOS 团队维护） | 亚洲·中国 | [ICS55 文档](https://icsproutpdk.openecos.com/zh-cn/latest/) |
| 2025-10 | OpenSUSI 与东海理化宣布开放 TR-1µm PDK | 亚洲·日本 | [PR TIMES](https://prtimes.jp/main/html/rd/p/000000014.000182004.html) |
| 2025-10-06 | 捷克 Tropic Square 宣布可审计安全芯片 **TROPIC01** 全面量产并全球供货；其 RISC-V 设计的硬件 RTL、固件源码与安全架构开放供审查 | 欧洲·捷克 | [Tropic Square 新闻稿](https://tropicsquare.com/news-and-events/tropic01-the-future-proof-secure-element-now-in-full-production-and-available-worldwide) ／ [GitHub](https://github.com/tropicsquare/tropic01) |
| 2025-11 | Tiny Tapeout 社区芯片搭载进入近地轨道（SpASICs） | 欧洲 | https://x.com/tinytapeout/status/1990430628920074358 |
| 2025 | **IEEE SSCS Chipathon 2025（Blocks & Bots）** 以 “An Open Chip Playground augmented with LLMs” 为主题，将 IIC-OSIC-TOOLS、MOSbius 与 gLayout 模拟自动化同 LLM 结合；2026 年主题延续为 “Build It. Test It. Publish It.”（目标工艺 GF180MCUD） | 全球（IEEE SSCS） | [GitHub](https://github.com/sscs-ose/sscs-chipathon-2025) ／ [IEEE SSCS](https://sscs.ieee.org/about/tc-ose/sscs-pico-design-contest) |
| 2025（Efabless 倒闭后） | Tim 'mithro' Ansell 创立 **wafer.space**（GF180MCU 拼片服务） | 大洋洲·澳大利亚创始人 / 新加坡注册地址 | [wafer.space about](https://wafer.space/about) |
| 2026-01 | ECOS 首批 ICS55 GDSII 提交 ICsprout 制造：26 个 OSOC 核、4 款数字芯片、2 款模拟芯片及若干 PLL/SRAM 测试芯片 | 亚洲·中国 | https://x.com/openecos/status/2059598128500920524 |
| 2026-03-31 | **LibreLane 3.0** 发布，支持 ihp-sg13g2、ihp-sg13cmos5l 等新班车 | 欧洲 | https://x.com/wladek60/status/2038899628943266246 |
| 2026-05-01~03 | **Latch-Up 2026** 在加拿大 University of Waterloo 举办（首次在加拿大） | 美洲·加拿大 | [UWaterloo](https://uwaterloo.ca/electrical-computer-engineering/events/latch-2026-conference-free-and-open-source-silicon) |
| 2026-05 | **DTU（丹麦科技大学）完成首次本科生全开源芯片流片**（`dtu-soc-2026`，也是 DTU Compute 自 2001/2002 年以来的首颗芯片）：大三学生在 13 周内于个人笔记本用 LibreLane + SKY130 完成 RTL-to-GDSII 并通过 ChipFoundry 流片 | 欧洲·丹麦 | [DTU FSiC 2026 演讲](https://wiki.f-si.org/images/6/65/Student-tapeout-fsic2026.pdf) |
| 2026-05-26 | ECOS 宣布首颗全开源 55nm RISC-V 处理器芯片完成流片并上电 | 亚洲·中国 | https://x.com/openecos/status/2059202904884744282 |
| 2026-05-27 | **wafer.space Run 1 晶圆回片**：经 GlobalFoundries 12 周制造后返回，开始切割、分拣并向客户发货裸片与 chip-on-board 部件 | 大洋洲·澳大利亚创始人 / 新加坡注册地址 | [wafer.space news](https://wafer.space/news/run1-wafers-arrived) |
| 2026-06 | 日本 **OpenSUSI-MPW** 开始第一轮募集（TR-1µm） | 亚洲·日本 | [PR TIMES](https://prtimes.jp/main/html/rd/p/000000014.000182004.html) |
| 2026-07-06~08 | **FSiC 2026** 在斯洛文尼亚 University of Ljubljana 举办 | 欧洲·斯洛文尼亚 | [UL FE](https://fe.uni-lj.si/en/news-en/faculty-of-electrical-engineering-hosts-the-international-free-silicon-conference-2026/) |
| 2026-08-01 | **wafer.space Run 3** 开放，1/4 slot 低至 $2,000 / 1,000 dies | 亚洲·新加坡（公司地址） | [wafer.space Run 3](https://wafer.space/news/run3-announcement) |
| 2026-09-18 | OpenSUSI-MPW 第一轮截止，共 49 个 slot | 亚洲·日本 | [PR TIMES](https://prtimes.jp/main/html/rd/p/000000014.000182004.html) |
| 2026-09-22 | ECOS 首轮开源 55nm 班车多颗芯片成功 bring-up | 亚洲·中国 | https://x.com/openecos/status/2102398250636722543 |
| 2026-10-01~02 | Tiny Tapeout 在巴拿马 IEEE LACSS 2026 举办工作坊，41 名来自 8 个拉美国家的参与者完成设计 | 美洲·巴拿马等 | [TT LACSS](https://www.tinytapeout.com/news/ieee-lacss-2026/) |
| 2026-10-15 | 印度 **eChipHub–SCL MPW** 启动（SCL 1.2µm / 0.8µm 开源 PDK） | 亚洲·印度 | [eChipHub FAQ](https://verify.echiphub.in/faq) |
| 2026-10-23 | Matt Venn：用 AI agent 设计模拟/数模混合射频芯片，一周约 700 条 prompt，已提交流片 | 欧洲·西班牙 | https://x.com/matthewvenn/status/2113603474156110086 |
| 2026-11-11 | 深圳首届 Open Source Silicon Meetup（Outerfab 主办，60+ 人报名） | 亚洲·中国 | https://x.com/openecos/status/2130562526501028017 |
| 2026-11~12 | Tiny Tapeout 在新加坡 ArtScience Museum 举办 9 场 "Make Your Own Chip" 工作坊，约 400 名参与者 | 亚洲·新加坡 | https://x.com/tinytapeout/status/2135314405780771105 |
| 2026-12-10 | **TTIHP27a** 开放投稿（截止 2027-03-08） | 欧洲 | [TT chips](https://tinytapeout.com/chips/) |
| 2026-12-15 | **Chipalooza Challenge #3**（GF180MCU，经 Wafer.Space）流片，harness 芯片上有 16 个开源模拟 IP 项目；此前 Challenge #2（IHP SG13CMOS5L）于 2026-11-09 流片，含 18 个模拟 IP | 美洲·美国（Open Circuit Design） | [Chipalooza](https://opencircuitdesign.com/chipalooza/) |
| 2026-12-21 | 南京大学等提交 **arXiv:2612.35488**（*LLM Agents Can Beat Commercial EDA Tool from Scratch*）：LLM agent（GPT-6.3-Astra）仅凭 PPA 与验证反馈从零编写 C++ 布局布线工具，在 45nm/7nm 的 7 个 RISC-V 设计上 0 DRC/DRV、12/14 满足 setup 时序，5 项 PPA 指标超越 OpenROAD 与主流商业流程 | 亚洲·中国 | [arXiv 2612.35488](https://arxiv.org/abs/2612.35488) |
| 2026-12-22 | 新加坡用户发布面向 Tiny Tapeout 的芯片设计 agent **TapeLoop** | 亚洲·新加坡 | https://x.com/nikhilrdev/status/2135371316794724615 |

---

## 二、历年全球各地区活跃度数据与地图气泡参考 (Multi-Year Regional Popularity for World Maps)

> 使用说明：
> - **可核实数据**：来自本文列出的官方页面、新闻稿或 X 帖子原文，可用于气泡旁的标注或脚注。
> - **相对热度（定性评估）**：根据本素材库收集到的证据给出的主观分级（高 / 中 / 初兴 / 未见证据），**不是统计数据**，建议在图注中写明“示意”。
> - 由于缺乏统一口径的全球分国家统计，本文不提供任何推算的“人数”或“帖子量”。

### 2.1 可核实的量化数据汇总

| 时间 | 指标 | 数值 | 来源 |
| --- | --- | --- | --- |
| 2021-04 | 首个 Google 赞助 Open MPW 班车 | 40 个名额全部占满；约 60% 来自非 IC 专业背景者 | [SkyWater](https://www.skywatertechnology.com/first-google-sponsored-mpw-shuttle-launched-at-skywater-with-40-open-source-community-submitted-designs/) |
| 2021-07 | Efabless + Google 计划累计 | “nearly 100 tapeouts”（SKY130） | https://x.com/openroad_eda/status/1418631276634857474 |
| 2021-12 | MPW-3 / OpenROAD 累计 | MPW-3 新增 41 次流片；OpenROAD 支持 “> 140 tapeouts” | https://x.com/openroad_eda/status/1473578068211994627 |
| 2022-08 | Google/SkyWater 两年累计 | 6 个 SkyWater 班车；350+ 个不同设计提交；约 240 个制造 | [Google OSS Blog](https://opensource.googleblog.com/2022/08/GlobalFoundries-joins-Googles-open-source-silicon-initiative.html) |
| 2022-09 | Tiny Tapeout 01 | 152 个项目；15,000 标准单元；772mm 连线；Discord 206 人；邮件列表 380 人 | [TT01](https://tinytapeout.com/news/tt01-launch/) |
| 2023-11 | Google Open MPW 累计 | 8 个 SKY130 班车 + 1 个 GF180MCU 试运行；600+ 份投稿来自 19 个国家；制造 360 个设计 | [Google OSS Blog](https://opensource.googleblog.com/2023/11/open-source-pdks-joining-linux-foundation-chips-alliance.html) |
| 2024-11 | Tiny Tapeout 9 | 369 个设计，来自 21 个国家，95% 利用率；美国工作坊 250+ 人 | [Zero to ASIC](https://zerotoasiccourse.com/post/tinytapeout09/) |
| 2026-09 | OpenSUSI-MPW 第一轮 | 49 个 slot（企业、大学、高专、高校、个人） | [PR TIMES](https://prtimes.jp/main/html/rd/p/000000014.000182004.html) |
| 2026-10 | 巴拿马 LACSS 2026 工作坊 | 41 名参与者，来自 8 个拉美国家 | [TT LACSS](https://www.tinytapeout.com/news/ieee-lacss-2026/) |
| 2026-12 | 新加坡 ArtScience Museum 工作坊 | 9 场，约 400 名参与者 | https://x.com/tinytapeout/status/2135314405780771105 |
| 2025-09~2026-01 | ECOS 首批 ICS55 流片 | 26 个 OSOC 核、4 款数字芯片、2 款模拟芯片及若干 PLL/SRAM 测试芯片 | https://x.com/openecos/status/2059598128500920524 |
| 2026-11 | 深圳首届开源芯片 Meetup | 60+ 人报名 | https://x.com/openecos/status/2130562526501028017 |
| 2025-02 | 丹麦 DTU Compute 首届 Tiny Tapeout 工作坊 | 80+ 人参加（学生、工程师、教授） | [DTU Compute](https://www.compute.dtu.dk/newsarchive/2025/02/great-interest-in-a-four-hour-chip-design-workshop) |
| 2025-05 | PULP Basilisk（ETH Zürich / University of Bologna）实测 | 34 mm²、2.7 MGE；62 MHz@1.2V、最高 102 MHz@1.64V | [arXiv:2505.10060](https://arxiv.org/abs/2505.10060) |
| 2025 全年 | Tiny Tapeout 年度汇总 | 向 3 家晶圆厂投送 12 颗芯片（平均每月 1 颗）；8 场工作坊覆盖 500 人；TT06 进入近地轨道 | [TT 2025 Review](https://tinytapeout.com/news/2025-review/) |
| 2026-05 | 丹麦 DTU Compute 本科生芯片设计课程流片 | 13 周、个人笔记本用 LibreLane + SKY130，经 ChipFoundry 流片（10 mm²，100 颗封装芯片 $15,000） | [DTU FSiC 2026 演讲](https://wiki.f-si.org/images/6/65/Student-tapeout-fsic2026.pdf) |
| 2022-11 | SSCS PICO 开源 Chipathon 2022 | 22 支队伍（目标 SKY130），含智利/阿根廷/乌拉圭联合队与埃及 El-Minia + Ain Shams 队 | [IEEE SSCM](https://ieeexplore.ieee.org/document/9950763/) |
| 2023-03 | SSCS PICO Open-Source Chipathon 2023 | 12 个小组来自 7 个国家（埃及、日本、哥伦比亚、巴基斯坦、韩国、巴西、智利），GF180MCU | [IEEE SSCM](https://ieeexplore.ieee.org/document/10320410/) |
| 2024-05 起 | IHP Free MPW（FMD-QNC 资助）Tape-in 日期 | 2024-05-10、2024-11-11、2024-11-22、2025-04-07、2025-05-09、2025-07-18、2025-09-14 | [IHP-Open-DesignLib](https://ihp-open-ip.readthedocs.io/) |
| 2025 | IEEE SSCS PICO Chipathon 2025（印尼参与） | 约 300 名参与者中约 50 名为印尼人；最终 26 名印尼人、8 支队伍获得流片资格（LinkedIn 个人回顾） | [LinkedIn](https://www.linkedin.com/posts/abdillahaziz_ieee-sscs-pico-chipathon-2025-personal-activity-7410239597269454848-mx_w) |
| 2026-10-30 | 西班牙 BSC/UPC Tiny Tapeout 工作坊 | 64 名参与者 | [TT news](https://tinytapeout.com/news/bsc-workshop/) |
| 2026-11-10~11 | 危地马拉 IEEE CONCAPAN XLIV Tiny Tapeout 工作坊 | 40 名学生，39 个 tapeout | [TT news](https://tinytapeout.com/news/ieee-guatemala/) |
| 2026-01 | 德国 RPTU 与 Tiny Tapeout 的 LLM 辅助芯片设计教学案例 | 18 名高中生在 90 分钟内开发出 8 个可工作的 130nm VGA 芯片设计 | [arXiv 2601.13815](https://arxiv.org/abs/2601.13815) |
| 2026-12-20 | wafer.space Run 3 高中生流片 | 约 30 名高中生把芯片设计送往晶圆厂（DeepAI 赞助流片名额） | https://x.com/KevinBaragona/status/2134473112716738866 |
| 2023 春 | CMU 18-224 “Intro to Open Source Chip Design” | 27 名学生，期末提交芯片送 SkyWater 制造 | [CMU ECE](https://www.ece.cmu.edu/news-and-events/story/2023/08/introducing-students-to-open-source-chip-design.html) |
| 2024-11 | 美国 Tiny Tapeout 工作坊（Hackaday Supercon、UCSD、Stanford） | 约 250 人参加 | [TT news](https://tinytapeout.com/news/usa-events/) |
| 2025 | ChipFoundry 年度回顾 | 下半年两个班车共 57 次流片；553 个 TinyTapeout 设计 | [LinkedIn](https://www.linkedin.com/posts/chipfoundry_semiconductors-chipdesign-asic-activity-7407107844509982720-e5vz) |
| 2023–2025 | 印度 RV College of Engineering COE-ICAS | 通过 Tiny Tapeout 完成 17 次流片 | [LinkedIn](https://www.linkedin.com/posts/dr-shylashree-n-1a9504148_tinytapeout-semiconductors-vlsi-activity-7375564492128071680-gBsZ) |
| 2026-02 | 慕尼黑应用科技大学 Design Your Chip 2026 | 76 名学生、15 个小组，14 组完成可制造 GDS，5 组用 IHP SG13G2 提交流片 | [AEMY](https://aemy.cs.hm.edu/2026/04/20/design-your-chip-2026.html) |
| 2026-05 | 英国谢菲尔德大学 Tiny Tapeout 工作坊 | 来自 10 所英国大学的 120+ 名学生 | [Sheffield](https://sheffield.ac.uk/eee/news/largest-uk-tiny-tapeout-workshop-university-sheffield-brings-hands-chip-design-120-students) |
| 2026-10 | 拉脱维亚里加工业大学 Chipathon 2026 Tiny Tapeout 工作坊 | 90 名参与者提交 75 个 tapeout | [TT news](https://tinytapeout.com/news/chipathon-rtu/) |
| 2026-11 | 美国 Hackaday Supercon 2026 Tiny Tapeout 工作坊 | 29 名参与者 | [TT news](https://www.tinytapeout.com/news/hackaday-supercon-2026/) |
| 2026-11 / 2026-12 | Chipalooza Challenge #2 / #3 | #2（IHP SG13CMOS5L）18 个模拟 IP；#3（GF180MCU，Wafer.Space）16 个项目 | [Chipalooza](https://opencircuitdesign.com/chipalooza/) |

#### Tiny Tapeout 各批次设计数（来源：[tinytapeout.com/chips](https://tinytapeout.com/chips/)，2026-12-23 读取）

| 批次 | 截止 | 工艺/班车 | 设计数 |
| --- | --- | --- | --- |
| TT01 | 2022-09-01 | MPW7 (SKY130) | 152 |
| TT02 | 2022-12-02 | CI-2211Q | 165 |
| TT03 | 2023-04-23 | CI-2304C | 100 * |
| TT04 | 2023-09-08 | CI-2309 | 143 |
| TT05 | 2023-11-04 | CI-2311 | 174 |
| TT06 | 2024-04-19 | CI-2404 | 238 |
| TT07 | 2024-06-01 | CI-2406 | 120 |
| TT08 | — | — | 135 |
| TT09 | 2024-11-10 | CI-2411 | 369 |
| TT10 | Cancelled | — | — |
| TTIHP0p2 | 2024-11-04 | IHP-2504 | 95 |
| TTIHP25a | 2025-03-28 | IHP-2504 | 547 |
| TTIHP25b | 2025-09-01 | IHP-2509 | 81 |
| TTSKY25a | 2025-09-15 | CI-2509 | 237 |
| TTSKY25b | 2025-11-10 | CI-2511 | 316 |
| TTGF0p2 | 2025-11-24 | WS-2512 (wafer.space) | 52 |
| TTIHP26a | 2026-03-23 | IHP-2603 | 283 |
| TTSKY26a | 2026-05-11 | CI-2605 | 289 |
| TTSKY26b | 2026-05-18 | CI-2605 | 273 |
| TTGF26a | 2026-06-22 | WS-2606 | 95 |
| TTGF26b | 2026-06-22 | WS-2606 | 90 |
| TTGF0p3 | 2026-07-07 | WS-2606 | 32 |
| TTSKY26c | 2026-09-07 | CI-2609 | 242 |
| TTIHP26b | 2026-09-21 | IHP-2609 | 123 |
| TTSKY26d | 2026-11-30 | CI-2612 | 286 |
| TTSKY26e | 2026-11-30 | CI-2612 | 211 |
| TTGF26c | 2026-12-07 | w.s Run #3 | 76 |
| TTGF26d | 2026-12-07 | w.s Run #3 | 156 |
| TTGF26e | 2026-12-07 | w.s Run #3 | 140 |
| TTGF26f | 2026-12-07 | w.s Run #3 | 174 |
| TTBOAT26 | 2026-12-07 | w.s Run #3 | 39 |
| TTGF26g | 2026-12-11 | w.s Run #3 | 135 |
| TTIHP27a | 开放中（2027-03-08 截止） | IHP-2703 | — |

> 注：TT 官方 chips 页面未提供按国家拆分的设计数；上表可用于展示全球总量随时间的增长，以及 2025 年起从单一 SkyWater/Efabless 班车扩展到 IHP、wafer.space（GF180MCU）多工艺并行的趋势。页面中 “*” 为原表标注。

### 2.2 分年份 × 大洲/国家的相对热度（定性评估，供气泡大小示意）

| 年份 | 亚洲 | 欧洲 | 美洲 | 大洋洲 | 非洲 |
| --- | --- | --- | --- | --- | --- |
| 2020 前 | 初兴：中国一生一芯启动（2019）；印度 VSD/VSDOpen、韩国 POSTECH 与 OpenROAD 互动 | 初兴：奥地利 Yosys（2013）；法国 GHDL（2002 起）；FOSSi 社区形成 | 高：美国 Berkeley Magic、Verilator、DARPA/UCSD OpenROAD；巴西 UFRGS 获 OpenROAD 社区贡献奖；cocotb（2013）、美国 qflow（2013）、OpenRAM（2016）、OpenSTA（2018）、OpenTitan 宣布（2019） | 未见明确证据 | 未见明确证据 |
| 2020 | 初兴：香港媒体报道 SKY130；日本出现质疑声音 | 中：FOSSi Dial-Up 成为发布与讨论平台 | 高：SKY130、OpenLane、Open MPW、ASAP7 | 中：Tim Ansell（悉尼）主导 SKY130 发布 | 背景：埃及 AUC 的 Mohamed Shalan 团队参与 OpenLANE（ICCAD 2020 论文）及 Fault、DFFRAM 等开源 EDA（本次未取得其本人帖子） |
| 2021 | 初兴：巴基斯坦 Ghazi-SoC 流片；日本个人上手 OpenLane | 中：FOSSi 持续报道首批班车；瑞典 Olof Kindgren 将 FuseSoC 接到 SiliconCompiler；波兰 Antmicro 参与 SKY130 与开源 SystemVerilog 工具；Matt Venn（Tiny Tapeout）在 MPW3/MPW4 集成 OpenRAM 宏；Hazard3 开源 RISC-V 核仓库创建 | 高：多轮 MPW、OpenFASoC 数模混合流片；SSCS PICO 首届开源 Chipathon（9 国 18 队）；斯坦福 EE272B 用 SKY130 开设流片课 | 未见明确证据 | 未见明确证据 |
| 2022 | 初兴：北京、印度、巴基斯坦用户参与 TT01/TT2 | 高：Tiny Tapeout 在欧洲发起（TT01 152 个项目）；奥地利 JKU 发布 IIC-OSIC-TOOLS 容器；法国巴黎举办 FSiC 2022；瑞典 FuseSoC+OpenLANE；波兰 Antmicro 用 OpenLane 在 SKY130 上集成 CAN 核 | 高：GF180MCU 发布；课程引入 OpenROAD；SSCS PICO Chipathon 第二届；SiliconCompiler 0.9 | 初兴：Tim Ansell 分享 TT2 | 初兴：埃及 El-Minia 与 Ain Shams 组队参加 Chipathon 2022 |
| 2023 | 初兴–中：中国团队获 AI 设计竞赛第二名；iEDA 论文与 110nm/28nm 流片；香港 ChatEDA、RTLLM；日本与韩国组队参加 SSCS Chipathon 2023；新加坡、印度关注 TT | 高：IHP 开源 PDK 发布；JKU IIC-OSIC-TOOLS 集成 IHP；丹麦 DTU 探索 Chisel + TT；巴黎 FSiC 2023；TT 持续迭代；波兰 Antmicro 适配 OpenTitan 与 Yosys/UHDM 流程 | 高：Chip-Chat；Google MPW 累计 19 国；首届 Code-a-Chip（UMich / OpenFASoC）；智利 UTFSM/AC3E 获 Code-a-Chip；巴西、哥伦比亚组队参加 Chipathon 2023；加拿大 OpenHW Group 发布 CORE-V MCU DevKit；CMU 开设 18-224 开源芯片设计流片课 | 初兴：UNSW Sydney 的 Hammond Pearce 任 Efabless AI 设计竞赛评委 | 背景：Efabless 预告 Mohamed Shalan 的 tinyML 讲座；埃及入选 Chipathon 2023 参赛国名单 |
| 2024 | 中：印度 IITG OpenROAD 工作坊；以色列 Uri Shaked 的 TT5 项目 | 高：PULP 发布 Basilisk 与 Croc（MLEM）；JKU 在 TT5 验证自动化模拟版图；TT 支持数模混合；ORConf 哥德堡；瑞典 FuseSoC 2.4；欧洲开源 EDA 路线图；比利时 Sylvain Munaut 组合两批 TT 开源芯片搭出 SDR；德国 IHP Free MPW（FMD-QNC）首次 Tape-in；英国 lowRISC 宣布 OpenTitan 商业可用；法国 Silice 与瑞典 Spade 新型 HDL 上 Tiny Tapeout；英国 Luke Wren 的开源 Hazard3 核用于 RP2350；Tiny Tapeout 首颗 IHP SG13G2 实验芯片 |  高：OpenLane 2；TT09 369 个设计；Efabless Chipalooza 推广 xschem/ngspice/CACE 模拟流程；智利 UTFSM 完成该国首颗 RISC-V 开源流片；墨西哥 Uriel Jaramillo（CINVESTAV Guadalajara）称收到该国首批用 SKY130 开源 PDK 设计的芯片（LinkedIn）；巴西 UFJF 用 Sky130 做 3T 像素研究（LinkedIn）；美国 GLayout 模拟版图自动化（MLCAD 2024）；Cornell C2S2 本科生开源芯片团队；美国 Tiny Tapeout 工作坊约 250 人 | 初兴：UNSW Hammond Pearce 主讲 Efabless LLM 硬件设计 webinar | 未见明确证据 |
| 2025 | 中：中国 ICS55 发布、ECOS/retroSoC；日本社区讨论 Efabless 关停；印尼约 50 人参加 Chipathon 2025；韩国汉阳大学 Tiny Tapeout 硕士论文；印度 RVCE COE-ICAS 的 Tiny Tapeout 流片 | 高：Basilisk 启动 Linux；ETH VLSI 课全面转向 Croc+IHP 开源流；丹麦 DTU 80+ 人 TT 工作坊；JKU 跨 SKY130/GF180 流片；TTIHP25a 547 个项目；FSiC 2025；LibreLane；奥地利 TU Graz Greyhound（IHP130 开源 RISC-V+FABulous eFPGA）流片回片、JKU 2025.07 镜像切换至 LibreLane 与 VACASK；英国 Michael Bell TinyQV 经 LibreLane 登 wafer.space GF180MCU；TT 全年 12 芯片/500 人工作坊；匈牙利 HUNITY 卫星搭载 Tiny Tapeout 芯片；捷克 Tropic Square 可审计安全芯片 TROPIC01 量产 | 中：Efabless 关停、ChipFoundry 接盘；tiny tpot 赞助；危地马拉 LADIB 拉丁美洲数字 IC 设计训练营；wafer.space Run 1 上线、ChipFoundry 年度 57 次流片 | 中：Tim Ansell 创立 wafer.space | 背景：LibreLane 源自埃及开发者参与的 OpenLane 2 |
| 2026 | 高：中国 55nm 首轮班车回片；日本 OpenSUSI-MPW 49 slot 与 Code-a-Chip 获奖；印度 eChipHub–SCL；新加坡 400 人工作坊与 TapeLoop agent；中国台湾个人跑通 SKY130A 全定制模拟流程；南京大学等 arXiv:2612.35488（LLM Agent 从零写 C++ 布局布线工具）；中文社区 KlayoutClaw MCP 与 ic-eda-flow；新加坡个人开源 EEG 放大器芯片与三周 TT 工作坊；韩国 VLSI Korea 分析开源 EDA signoff 差距；巴基斯坦个人 OpenLane 2 流程；斯里兰卡 UNIC-CASS PLL 团队 | 高：丹麦 DTU 本科生用 LibreLane+ChipFoundry 首片；JKU 44GHz 开源 EDA 论文与 IHP 流片；PULP MonteBianco/TMRX/EFCL 意大利暑校；LibreLane 3.0；Agent 模拟芯片；TT 多工艺班车；拉脱维亚里加 Chipathon 2026；希腊个人 TT 设计；西班牙 BSC/UPC 64 人工作坊；葡萄牙里斯本与波尔图工作坊；芬兰坦佩雷等参与 Edu4Chip；荷兰 MOSbius 赛道；波兰 Antmicro Topwrap 与 Verilator 改进；捷克 Tropic Square 公开 TROPIC01 开放 RTL；德国 18 名高中生 LLM 辅助 Tiny Tapeout 设计案例；英国谢菲尔德 120+ 人 TT 工作坊、慕尼黑 Design Your Chip、KIT TT 工作坊、EPFL AION | 中：拉美 LACSS 41 人；Latch-Up 2026 加拿大；高中生 wafer.space 流片；美国 Texas A&M 举办 IEEE Open Silicon 数字 IC 流片训练营（LinkedIn）；IEEE SSCS Chipathon 2026（GF180MCUD）；危地马拉 40 人工作坊 39 个 tapeout；玻利维亚 UMSA Tiny Tapeout 训练营（秘鲁、哥伦比亚线上参加）；伯克利 EECS151 Tapeout 学生课程计划用 SKY130 流片；多伦多大学 UofT ASIC、Chipalooza #2/#3 模拟 IP 流片、Brown/Michigan ReLay | 中：悉尼首届 Down Underflow（2026-02-28~03-01）及澳大利亚首场开放 Tiny Tapeout 工作坊 | 初兴：尼日利亚、南非用户表达兴趣 |

### 2.3 地图制作建议
- 气泡定位建议用国家质心；跨国组织（FOSSi、Tiny Tapeout）可放在其活动/总部所在地，并在图例注明。
- 2025–2026 年亚洲气泡应明显增大，依据：ICS55/ECOS、OpenSUSI、eChipHub–SCL、新加坡工作坊。
- 非洲与大洋洲多数年份缺乏可核实数据，建议用空心或最浅色表示“数据不足”，而不是“无活动”。
- 2026 年大洋洲可标为“中”：悉尼 Down Underflow 与澳大利亚首场开放 Tiny Tapeout 工作坊。2022–2026 年阿根廷/乌拉圭、哥伦比亚、巴西（2023 起）、危地马拉、玻利维亚、秘鲁，以及 2023–2024 年智利、2026 年拉脱维亚、希腊、葡萄牙、芬兰、荷兰、匈牙利，以及 2021–2026 年波兰（Antmicro）与 2025–2026 年捷克（Tropic Square），以及 2026 年斯里兰卡（UNIC-CASS PLL 团队）和巴基斯坦（个人 OpenLane 2 流程）为新增或补充的国家点，气泡宜小，并在图注标明证据类型（竞赛获奖、会议/工作坊、个人设计）。

---

## 三、按年份 + 大洲 + 国家整理的详细素材库 (Chronological & Continent-Tour Material Library)

> 排列规则：年份从早到晚 → 同一年内按 亚洲 → 欧洲 → 美洲 → 大洋洲 → 非洲 → 同一大洲内按国家。
> 归类依据：优先按作者/机构所在国家；机构账号按其总部所在国归类；FOSSi Foundation 为跨国非营利组织、活动重心在欧洲，本文统一归入「欧洲 · 跨国组织（FOSSi Foundation）」；作者所在国无法确认的条目归入该大洲的「地区未确认」小节，并注明资料中的 location 字段。
> 日期均为新加坡时间（UTC+8）。

### 2020 年以前（pre-2020）

#### 亚洲

##### 中国
- **日期**：2019-06（DAC 2019） ｜ **分类**：[EDA] ｜ **作者/机构**：Yibo Lin 等（论文发表时作者单位为 UT Austin 与 NVIDIA；Lin 现任教于北京大学集成电路学院）
  - **来源**：[Web] https://dl.acm.org/doi/10.1145/3316781.3317803
  - **要点**：DAC 2019 论文 *DREAMPlace: Deep Learning Toolkit-Enabled GPU Acceleration for Modern VLSI Placement*：把解析式布局问题等价转化为神经网络训练，基于 PyTorch 实现 GPU 加速，论文摘要称全局布局相比当时最先进的多线程布局器 RePlAce 加速超过 30 倍且质量不下降。开源仓库 limbo018/DREAMPlace（BSD-3-Clause，GitHub 创建于 2019-02-28）后来成为 GPU 加速布局的代表性开源项目。归类说明：论文本身完成于美国 UT Austin，因第一作者现任职北京大学而放入中国小节，写作时建议注明这一点。
- **日期**：2019-08 ｜ **分类**：[教育/学术] ｜ **作者/机构**：国科大 / 中科院计算所
  - **来源**：[Web] https://ysyx.oscc.cc/project/intro.html
  - **要点**：「一生一芯」（OSOC）计划于 2019 年 8 月由中国科学院大学与中国科学院计算技术研究所启动，面向计算机系统能力培养，让学生完成处理器芯片设计直至流片。
- **日期**：2019-12 ｜ **分类**：[教育/学术] ｜ **作者/机构**：国科大新闻网
  - **来源**：[Web] https://news.ucas.ac.cn/kyrw/aecc101ef2054a1d849a1d10f479e5e0.htm
  - **要点**：一生一芯首期 5 位本科生完成 64 位 RISC-V 处理器 SoC 设计，2020 年 7 月芯片回片并成功运行 Linux；可作为中国开源/教育芯片路线的起点。

##### 印度
- **日期**：早年背景（页面未标注具体流片年份） ｜ **分类**：[个人/社区] [流片平台] ｜ **作者/机构**：IIT Madras（SHAKTI Processors）
  - **来源**：[Web] https://shakti.org.in/tapeout.html
  - **要点**：印度理工学院马德拉斯分校开源 RISC-V 处理器 **SHAKTI IRIS-LV**（C-Class，RV64IMAFC，200 万 NAND 门，9×9 mm²，80 MHz）在印度本土晶圆厂 **SCL 180nm CMOS** 流片，是印度开源处理器与本土晶圆厂结合的早期代表（为 2026 年 eChipHub–SCL 开源 PDK 班车的重要本土背景）。
- **日期**：2019-10-19 ｜ **分类**：[EDA] [教育/学术] ｜ **作者/机构**：OpenROAD 项目
  - **来源**：https://x.com/openroad_eda/status/1185376155253268480
  - **要点**：OpenROAD 宣布 Andrew Kahng 教授在印度 VSD（VLSI System Design）主办的线上会议 VSDOpen 2019 上回答提问，说明 OpenROAD 早期即与印度开源 VLSI 教育社区互动。
- **日期**：2019-12-13 ｜ **分类**：[EDA] [教育/学术] ｜ **作者/机构**：OpenROAD 项目
  - **来源**：https://x.com/openroad_eda/status/1205162485046824960
  - **要点**：OpenROAD 宣布将在 Bengaluru 举行的 VLSID 会议上做「Open-Source EDA and Machine Learning for IC Design」教程，并公开准备材料。

##### 韩国
- **日期**：2019-10-19 ｜ **分类**：[EDA] [教育/学术] ｜ **作者/机构**：OpenROAD 项目
  - **来源**：https://x.com/openroad_eda/status/1185473204502052864
  - **要点**：“OpenROAD is recruiting in Korea!”：感谢 POSTECH 的 Seokhyeong Kang 教授帮助联系韩国年轻的 EDA 研究者，体现项目早期在东亚的人才招募与传播。

#### 欧洲

##### 奥地利
- **日期**：2013 ｜ **分类**：[EDA] ｜ **作者/机构**：Clifford Wolf / 维也纳工业大学
  - **来源**：[Web] https://yosyshq.readthedocs.io/projects/yosys/en/latest/bib.html
  - **要点**：Yosys 开源综合套件源于 2013 年维也纳工业大学本科论文 “Design and implementation of the yosys open synthesis suite”（C. Wolf），后来成为几乎所有开源 RTL-to-GDS 流程的前端综合工具。

##### 欧洲（国家未确认，Xschem 作者文章）
- **日期**：2019-11-02（页面标注） ｜ **分类**：[EDA] [模拟/数模混合] ｜ **作者/机构**：stefan S.（LinkedIn 署名 “stefan S.”，即 Xschem 作者 Stefan Schippers）
  - **来源**：[LinkedIn] https://www.linkedin.com/pulse/xschem-schematic-editor-ngspice-xspice-integration-stefan-schippers
  - **要点**：LinkedIn 文章 “XSCHEM schematic editor - NGSPICE and XSPICE integration”：XSCHEM 在已集成 Icarus Verilog 与 GHDL 之后新增 ngspice 支持，并能正确生成 ngspice 内置 XSPICE 事件驱动子系统的网表；同一原理图可不改动地生成 VHDL、Verilog 与 SPICE 网表。

##### 法国
- **日期**：早年起源（持续维护） ｜ **分类**：[EDA] ｜ **作者/机构**：Sorbonne Université / LIP6（法国巴黎）
  - **来源**：[Web] https://github.com/lip6/coriolis
  - **要点**：法国索邦大学 LIP6 实验室维护的 **Coriolis Open EDA Tool**：自由 VLSI 数据库与布局布线工具，与老牌符号版图工具链 Alliance（lip6/alliance）一脉相承，是欧洲历史最悠久的开源物理设计工具之一。
- **日期**：2002 起（Awesome HDL 记载） ｜ **分类**：[EDA] ｜ **作者/机构**：Tristan Gingold（GHDL 维护者）
  - **来源**：[Web] https://hdl.github.io/awesome/items/ghdl/
  - **要点**：Awesome HDL 条目：GHDL 是开源 VHDL 分析、编译、仿真与（实验性）综合工具，由 Tristan Gingold 维护，GPL-2.0-or-later，“Since 2002”；支持 VHDL 1987/1993/2002 与部分 2008，并列出 ghdl-yosys-plugin（基于 GHDL 的 VHDL 综合插件）。Antmicro 2022 年的 SKY130 ASIC 项目即用 GHDL yosys 插件把 VHDL CAN 核转换为 Verilog（见 2022 年波兰小节）。

#### 美洲

##### 美国
- **日期**：1983-02 ｜ **分类**：[EDA] ｜ **作者/机构**：UC Berkeley（John Ousterhout 等）
  - **来源**：[Web] https://en.wikipedia.org/wiki/Magic_(software)
  - **要点**：Magic VLSI 版图工具 1983 年 2 月在 UC Berkeley 开始开发，4 月已有可用的初级版本；BSD 许可；仓库现由 RTimothyEdwards 维护。Magic 至今仍是开源模拟/数字版图与 DRC 的核心工具。
- **日期**：1993 ｜ **分类**：[EDA] [模拟/数模混合] ｜ **作者/机构**：ngspice 项目（Paolo Nenzi 等，现由 Holger Vogt 等维护）
  - **来源**：[Web] https://en.wikipedia.org/wiki/Ngspice
  - **要点**：ngspice 是开源混合信号电路仿真器，基于 Berkeley SPICE 3f5，以及 Xspice、Cider；Wikipedia 记载首次发布于 1993 年，采用 BSD-3-Clause，稳定版 47 发布于 2026-08-11。它后来成为 SKY130/GF180MCU/IHP 开源模拟流程中的标准仿真器。
- **日期**：1994 / 1998 / 2001 ｜ **分类**：[EDA] ｜ **作者/机构**：DEC / Wilson Snyder
  - **来源**：[Web] https://verilator.org/guide/latest/contributors.html
  - **要点**：Verilator 1994 年由 DEC 的 Paul Wasson 构思，1998 年 Digital 同意公开源码，2001 年 Wilson Snyder 发布首个打包公开版本；2019 年加入 CHIPS Alliance。
- **日期**：2018-07 ｜ **分类**：[EDA] ｜ **作者/机构**：DARPA / UC San Diego
  - **来源**：[Web] https://openroad.org/about/timeline.html
  - **要点**：DARPA 2017 年 7 月启动 ERI；2018 年 7 月 ERI Summit 公布 UCSD（Andrew Kahng 任 PI）牵头的 OpenROAD 项目；2018–2023 年为 DARPA ERI 支持下的技术验证期。
- **日期**：2019-08-31 ｜ **分类**：[EDA] ｜ **作者/机构**：OpenROAD 项目（UCSD）
  - **来源**：https://x.com/openroad_eda/status/1167471437042421760
  - **要点**：OpenROAD 官方账号首帖：“Hello from the OpenROAD project!”，附官网链接，标签 #opensourceEDA #RTLtoGDS。
- **日期**：2019-10-07 ｜ **分类**：[EDA] ｜ **作者/机构**：OpenROAD 项目
  - **来源**：https://x.com/openroad_eda/status/1180997221707390976
  - **要点**：宣布 OpenDB 数据库以 BSD-3 开源，是 OpenROAD 基础设施开源的早期节点。
- **日期**：2019-11-17 ｜ **分类**：[EDA] ｜ **作者/机构**：OpenROAD 项目
  - **来源**：https://x.com/openroad_eda/status/1195753731083644928
  - **要点**：OpenDB 获得 WOSET（Workshop on Open-Source EDA Technology）相关奖项。
- **日期**：2019-11-18 ｜ **分类**：[EDA] ｜ **作者/机构**：OpenROAD 项目 / Google / Tim Ansell
  - **来源**：https://x.com/openroad_eda/status/1196423316199944192
  - **要点**：Google 与 Tim Ansell 向 UCSD 提供 17.5 万美元捐赠，支持 OpenROAD 研发。
- **日期**：2019-12-12 ｜ **分类**：[EDA] ｜ **作者/机构**：OpenROAD 项目
  - **来源**：https://x.com/openroad_eda/status/1204883064150798341
  - **要点**：OpenROAD 宣布加入 CHIPS Alliance。
- **日期**：2013-04 ｜ **分类**：[EDA] ｜ **作者/机构**：Tim Edwards / Open Circuit Design
  - **来源**：[Web] https://github.com/RTimothyEdwards/qflow
  - **要点**：Tim Edwards 的 **qflow** 是基于全开源软件与开源标准单元库的端到端数字综合与布局布线流程（综合用 Yosys/Odin-II + ABC，布局 graywolf，布线 qrouter）；仓库 README 记录首个打包版本 v1.0 发布于 2013 年 4 月（此前以脚本集合形式发布在 Open Circuit Design 网站）。它是 OpenLane 之前个人/教学场景常用的开源 RTL-to-GDS 流程之一。
- **日期**：2016（ICCAD） ｜ **分类**：[EDA] [PDK] ｜ **作者/机构**：Matthew Guthaus（UC Santa Cruz, VLSIDA）与 James Stine 等
  - **来源**：[Web] https://openram.org/
  - **要点**：**OpenRAM** 开源 SRAM 编译器：Python 框架，可生成 SRAM 的版图、网表、时序/功耗模型与布局布线模型，支持商用与开源流程、预测性与可制造工艺；BSD-3-Clause；项目论文发表于 ICCAD 2016（*OpenRAM: An Open-Source Memory Compiler*），GitHub 仓库 VLSIDA/OpenRAM 创建于 2016-11-02。此后成为 SKY130 等开源 PDK 上生成 SRAM 宏的主要开源工具。
- **日期**：2018-09-28（Release 2.0.0） ｜ **分类**：[EDA] ｜ **作者/机构**：Parallax Software（James Cherry）
  - **来源**：[Web] https://github.com/parallaxsw/OpenSTA/blob/master/doc/ChangeLog.md
  - **要点**：**OpenSTA** 门级静态时序分析器，输入 Verilog 网表、Liberty、SDC、SDF；更新日志记录 Release 2.0.0 日期为 2018/09/28。后被 OpenROAD 集成，是开源数字流程中时序分析的核心组件（GPL-3.0）。
- **日期**：2019-11（项目宣布） ｜ **分类**：[个人/社区] [流片平台] ｜ **作者/机构**：Google / lowRISC 与合作伙伴
  - **来源**：[Web] https://opentitan.org/history/
  - **要点**：OpenTitan 官方历史页：Google 于 2018 年与 lowRISC 及合作伙伴启动 OpenTitan 项目，目标是完全透明、可信的安全硅平台；时间线列出 2019 年 11 月 “Start of OpenTitan — OpenTitan, the First Transparent Silicon Root of Trust, announced”。
- **日期**：2013-06-12（首次公开提交） ｜ **分类**：[EDA] ｜ **作者/机构**：cocotb 项目（Philipp Wagner 等维护）
  - **来源**：[Web] https://www.cocotb.org/2023/06/12/10-years-of-cocotb.html
  - **要点**：cocotb 十周年回顾：基于 Python 协程的协同仿真测试平台框架，用 Python 编写 VHDL 与 SystemVerilog RTL 的验证代码；“cocotb had its first public commit on June 12, 2013”。此后成为 Tiny Tapeout 等开源芯片流程中常用的开源验证工具。
- **日期**：2013-06-12（GitHub 仓库创建） ｜ **分类**：[EDA] ｜ **作者/机构**：cocotb/cocotb
  - **来源**：[Web] https://github.com/cocotb/cocotb
  - **要点**：cocotb 仓库： “cocotb: Python-based chip (RTL) verification”，BSD-3-Clause，GitHub 创建时间 2013-06-12。

##### 巴西
- **日期**：2019-09-06 ｜ **分类**：[EDA] [教育/学术] ｜ **作者/机构**：OpenROAD 项目 / UFRGS
  - **来源**：https://x.com/openroad_eda/status/1169694328450686976
  - **要点**：OpenROAD 首个「Open-Source Community Contribution Award」授予巴西 UFRGS 本科生团队 Vitor Bandeira、Eder Monteiro、Isadora Oliveira 的 FastRoute4-lefdef 贡献，是拉美参与开源 EDA 的早期案例。

#### 大洋洲
- 本时间段未检索到可核实的大洋洲 X 帖子。（Tim Ansell 本人位于悉尼，但他主导的 SKY130 发布发生在 2020 年，见 2020 年部分。）

#### 非洲
- 本时间段未检索到可核实的非洲 X 帖子或 Web 来源。

### 2020 年

#### 亚洲

##### 中国香港
- **日期**：2020-07-07 ｜ **分类**：[PDK] [流片平台] ｜ **作者/机构**：cnx-software（@cnxsoft）
  - **来源**：https://x.com/cnxsoft/status/1280456423474786305
  - **要点**：报道 Google 与 Efabless 合作发布开源 SkyWater PDK，并可免费制造开源 SoC 项目，显示 SKY130 消息在亚洲硬件媒体圈的传播。

##### 日本（作者 location 为 Palo Alto）
- **日期**：2020-11-05 ｜ **分类**：[PDK] ｜ **作者/机构**：@snishizawa
  - **来源**：https://x.com/snishizawa/status/1324238471867760640
  - **要点**：日文评论：对 Google 的 SkyWater PDK 文件“乱糟糟”表示怀疑，并质疑 Efabless 在没有 DRC/LVS/RC 抽取规则的情况下如何验证 SRAM 与 picoRV32。可用来呈现 2020 年开源 PDK 早期的不成熟与社区疑虑。

#### 欧洲

##### 跨国组织（FOSSi Foundation）
- **日期**：2020-06-28 ｜ **分类**：[PDK] ｜ **作者/机构**：FOSSi Foundation
  - **来源**：https://x.com/fossifoundation/status/1277212954778382336
  - **要点**：预告首场 FOSSi Dial-Up 将由 @mithro 介绍开源 PDK（日期更正为 6 月 30 日 16:00 GMT）。
- **日期**：2020-07-01 ｜ **分类**：[PDK] ｜ **作者/机构**：FOSSi Foundation
  - **来源**：https://x.com/fossifoundation/status/1278026462159876099
  - **要点**：回顾 Dial-Up：约 300 名观众观看了 Tim Ansell 发布开源 PDK 的演讲。
- **日期**：2020-07-01 ｜ **分类**：[PDK] [流片平台] ｜ **作者/机构**：FOSSi Foundation
  - **来源**：https://x.com/fossifoundation/status/1278089922788970497
  - **要点**：原话：“An open source process development kit (PDK). An open to all shuttle program to manufacture real chips. For free.” 概括 SKY130 发布的两大要点。
- **日期**：2020-08-22 ｜ **分类**：[PDK] ｜ **作者/机构**：FOSSi Foundation / Efabless（Mohamed Kassem）
  - **来源**：https://x.com/FossiFoundation/status/1296903613361655809
  - **要点**：预告 Mohamed Kassem 在 Dial-Up 上介绍基于开源 SkyWater PDK 的开源 RISC-V striVe SoC 系列。
- **日期**：2020-09-18 ｜ **分类**：[PDK] ｜ **作者/机构**：FOSSi Foundation
  - **来源**：https://x.com/fossifoundation/status/1306826290155204610
  - **要点**：预告 James Stine 介绍为开源 SkyWater PDK 开发的标准单元库。
- **日期**：2020-10-19 ｜ **分类**：[PDK] ｜ **作者/机构**：FOSSi Foundation
  - **来源**：https://x.com/fossifoundation/status/1318217352169857024
  - **要点**：预告 Matthew Guthaus 介绍面向开源 SkyWater PDK 的 OpenRAM。
- **日期**：2020-10-20 ｜ **分类**：[PDK] [EDA] ｜ **作者/机构**：FOSSi Foundation
  - **来源**：https://x.com/FossiFoundation/status/1318569961690927112
  - **要点**：“Less than an hour until our #FOSSiDialUp with @mguthaus about OpenRAM for the open source Skywater PDK!”：OpenRAM 面向开源 SkyWater PDK 的移植在 SKY130 发布后数月内即成为 FOSSi 社区讨论主题。
- **日期**：2020-11-13 ｜ **分类**：[PDK] ｜ **作者/机构**：FOSSi Foundation / Tim Edwards
  - **来源**：https://x.com/FossiFoundation/status/1327208568941064192
  - **要点**：预告 Efabless 的 Tim Edwards 在 Dial-Up 上介绍开源 SkyWater PDK 的 DRC 检查。

##### 英国（Hackaday，location 为 Everywhere）
- **日期**：2020-09-15 ｜ **分类**：[PDK] [个人/社区] ｜ **作者/机构**：Hackaday
  - **来源**：https://x.com/hackaday/status/1305588730191904770
  - **要点**：预告 SkyWater PDK Hack Chat，嘉宾 Tim “mithro” Ansell、Mohamed Kassem、Michael Gielda，体现创客社区对开源 PDK 的关注。

#### 美洲

##### 美国
- **日期**：2020-06-30 ｜ **分类**：[PDK] [流片平台] ｜ **作者/机构**：FOSSi Foundation（Philipp Wagner）
  - **来源**：[Web] https://fossi.foundation/blog/2020-06-30-skywater-pdk
  - **要点**：Tim Ansell 发布 SkyWater PDK，这是首个可制造的开源 PDK；Google 与 Efabless 宣布提供免费制造，2020 年 11 月一次，2021 年还有多次。
- **日期**：2020-06-30 ｜ **分类**：[PDK] [EDA] ｜ **作者/机构**：OpenROAD 项目
  - **来源**：https://x.com/openroad_eda/status/1277734652237799425
  - **要点**：期待 @mithro 次日的 Dial-Up 演讲，称之为“should be a milestone for open-source hardware, open-source EDA, and the research community”。
- **日期**：2020-11-12 ｜ **分类**：[流片平台] [EDA] ｜ **作者/机构**：SkyWater Technology / Google / Efabless
  - **来源**：[Web] https://www.skywatertechnology.com/google-partners-with-skywater-and-efabless-to-enable-open-source-manufacturing-of-custom-asics/
  - **要点**：Google 赞助的 Open MPW 开始接受投稿；Efabless 发布 Apache 2.0 许可的 OpenLane RTL-to-GDS 流程。
- **日期**：2020-12-16 ｜ **分类**：[PDK] ｜ **作者/机构**：OpenROAD 项目 / ASU
  - **来源**：https://x.com/openroad_eda/status/1338959037509947393
  - **要点**：宣布 ASAP7 预测性 7nm PDK 在 GitHub 以 BSD3 许可开源，致谢 Larry Clark 教授、Vinay Vashishtha 博士及 ASU 团队。
- **日期**：2020-12-24 ｜ **分类**：[EDA] ｜ **作者/机构**：OpenROAD 项目
  - **来源**：https://x.com/openroad_eda/status/1341889373118197762
  - **要点**：感谢 Google 与 Tim Ansell 再次向 UCSD 捐赠，推动 OpenROAD 走向开源 RTL-to-GDS。
- **日期**：2020-07 ｜ **分类**：[EDA] [教育/学术] ｜ **作者/机构**：UC Berkeley（ADEPT Lab / BAR）
  - **来源**：[Web] https://www.computer.org/csdl/magazine/mi/2020/04/09099108/1k2pIdnWPUA
  - **要点**：IEEE Micro 2020 年 7/8 月刊发表 *Chipyard: Integrated Design, Simulation, and Implementation Framework for Custom SoCs*：Chipyard 是面向 Chisel SoC 的敏捷开发框架，集成 Rocket Chip 等可配置生成器 IP，并配套 **Hammer** 物理设计流程（ucb-bar/hammer，支持 Sky130 工艺库插件）。

#### 大洋洲
- 2020 年的 SKY130 发布由位于悉尼的 Tim Ansell（@mithro）主导（见 FOSSi 博客），但本次未检索到其 2020 年的相关原帖。

#### 非洲

##### 埃及
- 说明：Efabless 的 OpenLane 与设计服务团队中 Mohamed Shalan（开罗美国大学 AUC 教授）扮演关键角色，但本次 X 检索未取得可确认属于他本人的帖子（@mshalan 账号资料与其不符），此处仅作背景提示，写作时建议另查其个人页面核实。
- **日期**：页面未标注日期 ｜ **分类**：[EDA] [教育/学术] ｜ **作者/机构**：开罗美国大学（AUC）
  - **来源**：[Web] https://www.aucegypt.edu/fac/mohamed-shalan
  - **要点**：AUC 教师页：Mohamed Shalan 为计算机科学与工程系终身教授，研究兴趣包括 open-source EDA；曾任 Mentor Graphics、Motorola、Mindspeed 工程师。
- **日期**：2020（论文发表年） ｜ **分类**：[EDA] ｜ **作者/机构**：开罗美国大学 AUC 开源硬件实验室（Mohamed Shalan、Mohamed Gaber 等）
  - **来源**：[Web] https://www1.aucegypt.edu/faculty/cse/mshalan/auc_oshw_lab.html
  - **要点**：AUC「Open Source Hardware Lab」页面列出成员 Mohamed Shalan、Manar Abdelatty（Fault）、Mohamed Gaber（CloudV、Fault、DFFRAM），项目包括 DFFRAM（基于标准单元的存储编译器）、Fault（开源 DFT 工具链）、CloudV（云端数字 ASIC IDE）与 SoCGen。页面列出的论文包括 Mohamed Shalan 与 Tim Edwards 的 “Building OpenLANE: A 130nm OpenROAD-based Tapeout-Proven Flow”（ICCAD 2020），说明 OpenLane 的埃及学术源头。

### 2021 年

#### 亚洲

##### 中国
- **日期**：2021-07（流片）/ 2022-01（回片） ｜ **分类**：[教育/学术] [个人/社区] ｜ **作者/机构**：香山（XiangShan）团队 / 微核芯 / 鹏城实验室
  - **来源**：[Web] https://docs.xiangshan.cc/zh-cn/latest/tapeout/
  - **要点**：香山官方文档：第一代香山处理器「雁栖湖」（YQH）由香山团队联合微核芯和鹏城实验室于 2021 年 7 月交付流片，2022 年 1 月回片；28nm 工艺下达到 1.3GHz，可运行 Debian，实测 7.03/GHz@SPECint2006。香山是中国开源高性能 RISC-V 处理器的代表（注：文档未说明其后端是否使用开源 EDA）。

##### 巴基斯坦
- **日期**：2021-01-01 ｜ **分类**：[流片平台] [教育/学术] ｜ **作者/机构**：MERL @ UIT University（Karachi）
  - **来源**：https://x.com/MERLUIT/status/1344680539236741120
  - **要点**：宣称“Pakistan first ever RISC-V based SoC Tape Out”：Ghazi-SoC 用 Verilog 编写，基于 130nm SkyWater PDK 制造，感谢 Google、Efabless、FOSSi Foundation 与 UIT。
- **日期**：2021-05-19 ｜ **分类**：[教育/学术] ｜ **作者/机构**：UIT University
  - **来源**：https://x.com/UITUniversity/status/1395006651925766147
  - **要点**：祝贺 Zeeshan Rafique 入选 Google Summer of Code 2021，与 FOSSi Foundation 合作。

##### 日本
- **日期**：2021-10-25 ｜ **分类**：[EDA] [PDK] ｜ **作者/机构**：@keropiyo_（Fukuoka）
  - **来源**：https://x.com/keropiyo_/status/1452520362223104003
  - **要点**：日文帖：先在 Efabless 网站上使用 Sky130 环境，又在 Docker 中尝试 OpenLane + SkyWater PDK，反映日本个人开发者开始上手开源流程。

#### 欧洲

##### 西班牙
- **日期**：2021-11-12 ｜ **分类**：[流片平台] [EDA] ｜ **作者/机构**：Matt Venn（Tiny Tapeout）
  - **来源**：https://x.com/matthewvenn/status/1458926274102112263
  - **要点**：“MPW3 tapeout tomorrow! ... Also, we have succeeded in getting a 1kb OpenRAM macro in! That took a lot of work from Pawel over the last few weeks.”：OpenRAM 生成的 SRAM 宏首次进入 Tiny Tapeout/MPW 班车。
- **日期**：2021-12-18 ｜ **分类**：[流片平台] [EDA] ｜ **作者/机构**：Matt Venn（Tiny Tapeout）
  - **来源**：https://x.com/matthewvenn/status/1471902847386415104
  - **要点**：“We have added @UCSC_OpenRAM support to the #ASIC multi project tools for MPW4.”：Tiny Tapeout 多项目工具加入 OpenRAM 支持，并展示从 SRAM 读出数据送到 DAC 的函数发生器演示。

##### 跨国组织（FOSSi Foundation）
- **日期**：2021-03-02 ｜ **分类**：[流片平台] ｜ **作者/机构**：FOSSi Foundation / Efabless
  - **来源**：https://x.com/FossiFoundation/status/1366760542128508928
  - **要点**：预告 Mohamed Kassem 介绍首个开源 SkyWater PDK 班车中的 40 个项目。
- **日期**：2021-03-08 ｜ **分类**：[流片平台] [个人/社区] ｜ **作者/机构**：FOSSi Foundation
  - **来源**：https://x.com/fossifoundation/status/1368622210173333509
  - **要点**：引用 Mohamed Kassem：“It is for the first time in my life in the semiconductor industry that I have seen this level of engagement.”
- **日期**：2021-05-21 ｜ **分类**：[流片平台] ｜ **作者/机构**：FOSSi Foundation / Efabless
  - **来源**：https://x.com/fossifoundation/status/1395438050973569032
  - **要点**：转发 Efabless 消息并称“ASIC for the masses”。
- **日期**：2021-06-13 ｜ **分类**：[流片平台] ｜ **作者/机构**：FOSSi Foundation
  - **来源**：https://x.com/fossifoundation/status/1403798570290057222
  - **要点**：特别版 Dial-Up：首个 SkyWater/Google 开源 MPW 班车的设计者分享流程体验与心得。
- **日期**：2021-11-09 ｜ **分类**：[个人/社区] ｜ **作者/机构**：FOSSi Foundation
  - **来源**：https://x.com/fossifoundation/status/1458009238517829633
  - **要点**：El Correo Libre 月刊提到 Cocotb、Matt Venn 关于“world's first FOSSi chips”的报告等。

##### 欧洲（国家未确认）
- **日期**：2021-05-10 ｜ **分类**：[流片平台] ｜ **作者/机构**：@erikvanzijst（location: EU）
  - **来源**：https://x.com/erikvanzijst/status/1391678007622787072
  - **要点**：指出 Efabless 为真正开源、基于 SkyWater PDK 的 ASIC 设计提供免费班车，目前由 Google 承担费用。

##### 瑞典
- **日期**：2021-12-19 ｜ **分类**：[EDA] ｜ **作者/机构**：Olof Kindgren（FuseSoC / SERV）
  - **来源**：https://x.com/OlofKindgren/status/1472545553208811523
  - **要点**：预览把 FuseSoC 作为 SiliconCompiler 前端的方案：FuseSoC 继续管理 IP 库，同时可以面向更多 ASIC 流程。瑞典的 FuseSoC 包管理器由此接入开源 ASIC 编译流程。

##### 波兰
- **日期**：2021-09-16 ｜ **分类**：[EDA] ｜ **作者/机构**：Antmicro（波兰）/ Google Open Source Blog
  - **来源**：[Web] https://opensource.googleblog.com/2021/09/open-source-systemverilog-tools-in-asic-design.html
  - **要点**：Antmicro 撰文介绍 CHIPS Alliance 中的开源 SystemVerilog 生态：由 Google 与 Antmicro 牵头开发 Verible、Surelog、UHDM 与 sv-tests，并与 Yosys、Verilator 集成（在 SymbiFlow 项目下），这些项目正移交 CHIPS Alliance。
- **日期**：2021-12-13 ｜ **分类**：[流片平台] [PDK] ｜ **作者/机构**：Antmicro（波兰）
  - **来源**：[Web] https://antmicro.com/blog/2021/12/sw-driven-asics-with-skywater-shuttle
  - **要点**：“Software-driven ASIC prototyping using the open source SkyWater Shuttle”：回顾 SKY130 发布时 Antmicro 负责开发 PDK 自动整理与文档工具；介绍 Google 资助、Efabless 运营的 Open MPW 班车，以及与 Google、Efabless、SkyWater 合作让班车设计使用 LiteX、Renode 等软件驱动的硬件开发工具。

##### 英国
- **日期**：2021-05-22（GitHub 仓库创建） ｜ **分类**：[个人/社区] [开源 IP] ｜ **作者/机构**：Luke Wren（Wren6991，Cambridge, England）
  - **来源**：[Web] https://github.com/Wren6991/Hazard3
  - **要点**：开源三级流水线 RISC-V 处理器 **Hazard3** 仓库（“3-stage RV32IMACZb* processor with debug”，Apache-2.0，GitHub 创建于 2021-05-22）；README 建议 ASIC 流片使用 stable 分支。该核后来用于 Raspberry Pi RP2350（见 2024 年英国小节）。

#### 美洲

##### 美国
- **日期**：2021-04 / 2021-06 / 2021-07 ｜ **分类**：[教育/学术] [模拟/数模混合] [流片平台] ｜ **作者/机构**：IEEE Solid-State Circuits Society（SSCS）PICO 计划
  - **来源**：[Web] https://sscs.ieee.org/technical-committees/tc-ose/sscs-pico-program/
  - **要点**：SSCS PICO（Platform for IC Design Outreach）活动时间线：2021 年 4 月举办免费线上工作坊 “Democratizing IC Design”，超过 970 人参加；2021 年 6 月通过 Efabless chipIgnite 赞助 4 个开源设计流片，特别面向本科生与 IC 设计代表性不足的地区；2021 年 7 月举办首届开源 IC 设计竞赛（后称 Chipathon），收到 61 份投稿，选出 9 个国家的 18 支队伍，合并填满 6 个 SSCS 赞助的班车席位，覆盖模拟与数字电路。这是面向全球学生与社区的模拟/数模混合开源流片计划的起点。
- **日期**：2021-04-06 ｜ **分类**：[流片平台] ｜ **作者/机构**：SkyWater Technology
  - **来源**：[Web] https://www.skywatertechnology.com/first-google-sponsored-mpw-shuttle-launched-at-skywater-with-40-open-source-community-submitted-designs/
  - **要点**：首个 Google 赞助 MPW 班车投片：40 个名额全部占满，约 60% 的提交来自非 IC 专业背景者；使用 Caravel 载具。
- **日期**：2021-07-22 ｜ **分类**：[EDA] [模拟/数模混合] ｜ **作者/机构**：OpenROAD / UMich FASoC
  - **来源**：https://x.com/openroad_eda/status/1418106514678550528
  - **要点**：祝贺 FASoC 团队用 OpenROAD 完成 OpenTitan SoC 的 GF12LP 流片。
- **日期**：2021-07-24 ｜ **分类**：[流片平台] [EDA] ｜ **作者/机构**：OpenROAD 项目
  - **来源**：https://x.com/openroad_eda/status/1418631276634857474
  - **要点**：称 Efabless + Google 的计划已在 SkyWater 开源 130nm PDK 上实现“nearly 100 tapeouts”。
- **日期**：2021-07-30 ｜ **分类**：[EDA] ｜ **作者/机构**：OpenROAD 项目 / Efabless
  - **来源**：https://x.com/openroad_eda/status/1420936942913425409
  - **要点**：转载“Efabless & OpenROAD Advance Commercial Open Source Chip Design”，向 OpenLane 团队致意。
- **日期**：2021-12-22 ｜ **分类**：[流片平台] [EDA] ｜ **作者/机构**：OpenROAD 项目
  - **来源**：https://x.com/openroad_eda/status/1473578068211994627
  - **要点**：MPW-3 新增 41 次流片；OpenROAD 累计支持 “> 140 tapeouts”。
- **日期**：2021-12-24 ｜ **分类**：[模拟/数模混合] [EDA] ｜ **作者/机构**：OpenROAD / UMich（Mehdi Saligane）
  - **来源**：https://x.com/openroad_eda/status/1474055379344510978
  - **要点**：UMich 团队用 OpenROAD 流片 OpenTitan 风格 SoC，集成 OpenFASoC 自动生成的模拟/数模混合模块，覆盖 GF 12LP 与 SkyWater 130；首个先进 FinFET 节点流片，350MHz signoff Fmax。
- **日期**：2021-12-30 ｜ **分类**：[EDA] ｜ **作者/机构**：OpenROAD / University of Waterloo（Andrew Kennings）
  - **来源**：https://x.com/openroad_eda/status/1476353771277938688
  - **要点**：感谢加拿大 University of Waterloo 的 Andrew Kennings 教授为 OpenROAD 贡献新的 Detailed Placement Optimizer（DPO）。（贡献者来自加拿大）
- **日期**：2021 年春季学期 ｜ **分类**：[教育/学术] [PDK] ｜ **作者/机构**：Stanford University EE272B（Priyanka Raina）
  - **来源**：[Web] https://priyanka-raina.github.io/ee272b-spring2021/
  - **要点**：斯坦福 EE272B “Design Projects in VLSI Systems II”（2020-2021 春季，Priyanka Raina 授课）：学生两人一组设计并流片自己的数字/模拟/数模混合芯片，“tape it out in the open-source SkyWater 130 nm technology”；通过 Efabless chipIgnite MPW 班车流片（caravel 载具，100 颗封装芯片与 5 块板）；模拟流程使用 xschem、ngspice、magic、netgen，数字流程使用 OpenLane 或基于 mflowgen 的（以商业工具为主的）流程。

#### 大洋洲
- 本年度未检索到可核实的大洋洲条目。

#### 非洲
- 本年度未检索到可核实的非洲条目。

### 2022 年

#### 亚洲

##### 中国
- **日期**：2022-11-10 ｜ **分类**：[流片平台] [个人/社区] ｜ **作者/机构**：@bovensiepen（Beijing）
  - **来源**：https://x.com/bovensiepen/status/1590499458466226176
  - **要点**：“The 2. Tiny Tapeout has just started.” 北京的个人用户转发 Tiny Tapeout 2 开放投稿的消息。

##### 印度
- **日期**：2022-08-31 ｜ **分类**：[流片平台] [个人/社区] ｜ **作者/机构**：@angsuman（India）
  - **来源**：https://x.com/angsuman/status/1564741836056711168
  - **要点**：转发“TinyTapeout: Get your design on an actual ASIC”，显示 TT 上线后在印度社区被关注。

##### 巴基斯坦
- **日期**：2022-09-01 ｜ **分类**：[流片平台] [教育/学术] ｜ **作者/机构**：@shahzaib2028（Karachi）
  - **来源**：https://x.com/shahzaib2028/status/1565058605333766150
  - **要点**：提交了一个 4-2 编码器与 2-4 译码器到 Tiny Tapeout，称“The flow of designing is so smooth”。

##### 日本
- **日期**：2022-10-16 ｜ **分类**：[EDA] [PDK] ｜ **作者/机构**：@Processing_Unit（圓山宗智，京都府京都市）
  - **来源**：https://x.com/Processing_Unit/status/1581656073647190016
  - **要点**：日文帖：在家中运行 OpenRAM 编译 RAM；16KB（32bit×4096word）在 SkyWater 130nm 上占 3.5mm²、约 67MHz，2KB 为 0.4mm²、120MHz，因此认为切成小块更好。

#### 欧洲

##### 德国
- **日期**：2022-08-31 ｜ **分类**：[个人/社区] ｜ **作者/机构**：Hirosh Dabui（X 显示名 “asic destroyer”）（@splinedrive，Berlin）
  - **来源**：[X] https://x.com/splinedrive/status/1564939183847882753
  - **要点**：“#tinytapeout rulez”，KianV RISC-V SoC 作者对 TT 上线的早期关注。

##### 西班牙
- **日期**：2022-08-31 ｜ **分类**：[个人/社区] ｜ **作者/机构**：Matt Venn（@matthewvenn，Valencia）
  - **来源**：https://x.com/matthewvenn/status/1564730504963915776
  - **要点**：TT01 投稿期间 Matt Venn 与社区的互动回复（短帖）。
- **日期**：2022-11-23 ｜ **分类**：[流片平台] ｜ **作者/机构**：Matt Venn / Tiny Tapeout
  - **来源**：https://x.com/matthewvenn/status/1595379472802398213
  - **要点**：Tiny Tapeout 2 截止日期延长至 12 月 2 日，“There are 134 chips left!”
- **日期**：2022-12-07 ｜ **分类**：[流片平台] ｜ **作者/机构**：Matt Venn / Tiny Tapeout
  - **来源**：https://x.com/matthewvenn/status/1600188626372993025
  - **要点**：说明 TT2 价格：“The chip + board + design was $100 and design only was $25”，并预告次年 TT03。

##### 英国
- **日期**：2022-09-04 ｜ **分类**：[流片平台] [个人/社区] ｜ **作者/机构**：Tiny Tapeout Team
  - **来源**：[Web] https://tinytapeout.com/news/tt01-launch/
  - **要点**：TT01 提交至 Efabless 免费 Google MPW7（SkyWater 130nm）班车：2022-08-17 上线，09-01 截止，152 个项目；设计者使用 Wokwi、Verilog、XLS、Chisel、Amaranth，共 15,000 个标准单元、772mm 连线，每个 tile 仅 100×100 µm；社区 Discord 206 人、邮件列表 380 人。
- **日期**：2022-11-27 ｜ **分类**：[个人/社区] ｜ **作者/机构**：@wren6991（Cambridge）
  - **来源**：https://x.com/wren6991/status/1596600701743812608
  - **要点**：为 Tiny Tapeout 2 设计 16 位串行处理器，“It jiggles its registers to save area.”

##### 荷兰
- **日期**：2022-10-26 ｜ **分类**：[流片平台] ｜ **作者/机构**：@krekr（The Hague）
  - **来源**：https://x.com/krekr/status/1585000297512198144
  - **要点**：“Tiny Tapeout allows you to have your custom IC's manufactured via pooling.” 概括 TT 的拼片模式。

##### 法国
- **日期**：2022-02-07 ｜ **分类**：[个人/社区] ｜ **作者/机构**：@mmu_man（François Revol）
  - **来源**：https://x.com/mmu_man/status/1490658700603895808
  - **要点**：预告 Free Silicon Conference 将于 2022 年 7 月 7、8、9 日在巴黎举行（视 COVID 情况）。
- **日期**：2022-07-07~09 ｜ **分类**：[教育/学术] [EDA] [模拟/数模混合] ｜ **作者/机构**：Free Silicon Conference（FSiC）组委会
  - **来源**：[Web] https://wiki.f-si.org/index.php?title=FSiC2022
  - **要点**：FSiC 2022 于 2022 年 7 月 7–9 日在巴黎索邦大学（Sorbonne Université）举行，wiki 称其建立在 2019 年版本之上；目标是汇聚希望构建完整自由/开源 CAD 生态的专家与爱好者，覆盖模拟与数字集成电路，议题从系统架构到版图与验证。周六专为非职业参与者安排。

##### 瑞典
- **日期**：2022-01-20 ｜ **分类**：[EDA] [个人/社区] ｜ **作者/机构**：Olof Kindgren（FuseSoC / SERV）
  - **来源**：https://x.com/OlofKindgren/status/1483930699396788229
  - **要点**：用 OpenLANE + Sky130 PDK 跑通 BitlogIT 的 Misato RISC-V 核，并称这可能是首个通过 FuseSoC+Edalize、用 OpenLANE 构建的 Amaranth 设计。

##### 跨国组织（FOSSi Foundation）
- **日期**：2022-03-18 ｜ **分类**：[教育/学术] [模拟/数模混合] ｜ **作者/机构**：Wladek Grabinski（转述 Naveed Sherwani）
  - **来源**：[LinkedIn] https://www.linkedin.com/posts/wladekgrabinski_naveed-sherwani-2022-sscs-pico-open-source-activity-6910577766509723648--ZJc
  - **要点**：发布 “2022 SSCS ‘PICO’ Open-Source Chipathon Proposal deadline: May 1, 2022”；Naveed Sherwani 在评论中说明 IEEE Solid-State Circuits Society 在 PICO（Platform for IC Design Outreach）计划下宣布第二届开源 IC 设计竞赛，面向任何个人或团队，鼓励中学生、本科生以及 IC 设计社区中代表性不足的地区参加。（日期由 LinkedIn activity ID 时间戳换算为新加坡时间）
- **日期**：2022-08-10 ｜ **分类**：[PDK] ｜ **作者/机构**：FOSSi Foundation
  - **来源**：https://x.com/fossifoundation/status/1557105101373747201
  - **要点**：El Correo Libre 月刊介绍来自 GlobalFoundries 与 SkyWater 的新开源 PDK。

##### 奥地利
- **日期**：2022-12-09 ｜ **分类**：[EDA] [模拟/数模混合] ｜ **作者/机构**：Efabless / JKU（Harald Pretl）
  - **来源**：https://x.com/efabless/status/1600995430724423680
  - **要点**：JKU 教授 Harald Pretl 发布 `2022.12` 版 Docker 化开源 IC 设计环境（IIC-OSIC-TOOLS），降低开源数模芯片工具链安装门槛。

##### 欧洲（国家未确认，Xschem 作者文章）
- **日期**：2022-02-01（页面标注） ｜ **分类**：[EDA] [模拟/数模混合] ｜ **作者/机构**：stefan S.（Xschem 作者 Stefan Schippers）
  - **来源**：[LinkedIn] https://www.linkedin.com/pulse/waveform-display-xschem-stefan-schippers
  - **要点**：LinkedIn 文章 “Waveform display with Xschem”：作者称开发 Xschem（开源 VLSI/ASIC 原理图编辑器）以来一直难以找到合适的波形查看器，因此把波形显示直接做进 Xschem，SPICE 仿真数据可直接在原理图中查看，图形配置随原理图保存，模拟与数字数据（含总线）均可显示。

##### 波兰
- **日期**：2022-12-01 ｜ **分类**：[EDA] [PDK] ｜ **作者/机构**：Antmicro（波兰）
  - **来源**：[Web] https://antmicro.com/blog/2022/12/open-source-can-core-for-a-custom-asic/
  - **要点**：“Adapting an open source CAN core for a custom ASIC”：在一个面向 SkyWater 130nm 的商业项目中，Antmicro 用 OpenLane 流程与 Caravel 集成基于捷克技术大学（CTU）CAN FD 控制器的 MIT 许可 VHDL IP；用 GHDL yosys 插件把 VHDL 转为 Verilog，并用 Migen 开发 Wishbone 封装，再用 Renode 与 Verilator 搭建测试环境。

#### 美洲

##### 美国
- **日期**：2022-01-11 ｜ **分类**：[EDA] ｜ **作者/机构**：OpenROAD 项目
  - **来源**：https://x.com/openroad_eda/status/1480727048289067019
  - **要点**：转发 Asianometry 关于开源 EDA（OpenROAD、OpenLane）意义的视频：“breaking down cost and access barriers”。
- **日期**：2022-03-12 ｜ **分类**：[EDA] ｜ **作者/机构**：SiliconCompiler（Zero ASIC，Cambridge, MA）
  - **来源**：https://x.com/siliconcompiler/status/1502667785708748802
  - **要点**：“SiliconCompiler now has 400 stars on github.” 同一天的系列帖介绍其发布在 PyPI、可用 pip 安装，并用 Python 而非 YAML 定义流程。
- **日期**：2022-03-20 ｜ **分类**：[教育/学术] [模拟/数模混合] ｜ **作者/机构**：IEEE Solid-State Circuits Society（@SSCSociety）
  - **来源**：https://x.com/SSCSociety/status/1505514640679358465
  - **要点**：发布 2022 SSCS PICO Open-Source Chipathon 的提案征集：目标是把 IC 设计新手、爱好者与有经验的导师组织到一起，按提案质量遴选参与者。
- **日期**：2022-05-21 ｜ **分类**：[EDA] ｜ **作者/机构**：SiliconCompiler
  - **来源**：https://x.com/siliconcompiler/status/1527735191812329473
  - **要点**：发布 SiliconCompiler 0.9.0：“A major update to SiliconCompiler is now live!”，安装方式为 pip install --upgrade siliconcompiler。
- **日期**：2022-08-03 ｜ **分类**：[PDK] [流片平台] ｜ **作者/机构**：Google Open Source Blog
  - **来源**：[Web] https://opensource.googleblog.com/2022/08/GlobalFoundries-joins-Googles-open-source-silicon-initiative.html
  - **要点**：Google 与 GlobalFoundries 以 Apache 2.0 发布 GF180MCU PDK；文中称两年内已进行六个 SkyWater 班车，350+ 个不同设计提交，约 240 个完成制造。
- **日期**：2022-08-16 ｜ **分类**：[EDA] [流片平台] ｜ **作者/机构**：SiliconCompiler
  - **来源**：https://x.com/siliconcompiler/status/1559233490230599680
  - **要点**：“Someone (not us) has taped out a large chip at a FinFET node using @siliconcompiler.” 说明该开源编译流程已被外部用于先进节点流片。
- **日期**：2022-08-30 ｜ **分类**：[个人/社区] ｜ **作者/机构**：@azzeloof（New Jersey）
  - **来源**：https://x.com/azzeloof/status/1564395865044881410
  - **要点**：“Just submitted my design for @matthewvenn's #TinyTapeout!”
- **日期**：2022-08-31 ｜ **分类**：[流片平台] [个人/社区] ｜ **作者/机构**：Adafruit（New York）
  - **来源**：https://x.com/adafruit/status/1565003742029783044
  - **要点**：介绍“TinyTapeout: Making it easier to get a chip design manufactured”。
- **日期**：2022-09-28 ｜ **分类**：[EDA] [教育/学术] ｜ **作者/机构**：OpenROAD 项目
  - **来源**：https://x.com/openroad_eda/status/1574908134140694531
  - **要点**：OpenROAD 工具将进入 UCSC Silicon Valley Extension 的 VLSI 设计课程，涵盖物理设计、时序分析等。
- **日期**：2022-12-03 ｜ **分类**：[流片平台] [PDK] ｜ **作者/机构**：Efabless
  - **来源**：https://x.com/efabless/status/1598749774140047360
  - **要点**：“Submit your Tiny Tapeout design on GF180!” 并提供 GF180 开源 Slack 频道，说明 TT 计划向 GF180MCU 扩展。
- **日期**：2022 年春季学期 ｜ **分类**：[教育/学术] [PDK] ｜ **作者/机构**：Stanford University EE372（Priyanka Raina）
  - **来源**：[Web] https://priyanka-raina.github.io/ee372-spring2022/
  - **要点**：斯坦福 EE372（原 EE272B）“Design Projects in VLSI Systems II”：学生两人一组提出芯片方案，生成版图并进行物理验证，“finally tape it out in the open-source SkyWater 130 nm technology”，通过 Efabless chipIgnite MPW 班车；存储器可选 OpenRAM SRAM 宏或 DFFRAM 编译器。

##### 阿根廷 / 乌拉圭（与智利联合组队）
- **日期**：2022-11-15（IEEE SSCM 刊出） ｜ **分类**：[教育/学术] [模拟/数模混合] ｜ **作者/机构**：IEEE Solid-State Circuits Magazine（SSCS PICO Chronicles）
  - **来源**：[Web] https://ieeexplore.ieee.org/document/9950763/
  - **要点**：介绍 2022 年 SSCS PICO 开源 Chipathon 的 22 支队伍（目标 SKY130）。其中 “Team Chile/Argentina/Uruguay”（智利 AC3E/UTFSM、阿根廷 Universidad Nacional del Sur、乌拉圭 Universidad Católica del Uruguay）设计面向 CubeSat 的三电平飞跨电容 DC-DC 降压变换器；文中称 AC3E/USM 的 IC 设计组刚起步，得到乌拉圭与阿根廷团队支持，并提到该地区获取 IC 设计工具、PDK 与流片的困难。

#### 大洋洲

##### 澳大利亚
- **日期**：2022-11-11 ｜ **分类**：[流片平台] ｜ **作者/机构**：Tim Ansell（@mithro，Sydney）
  - **来源**：https://x.com/mithro/status/1590825029843193857
  - **要点**：分享 Tiny Tapeout 2 视频“From idea to chip design in minutes!”

#### 非洲

##### 埃及
- **日期**：2022-11-15（IEEE SSCM 刊出） ｜ **分类**：[教育/学术] [模拟/数模混合] ｜ **作者/机构**：IEEE Solid-State Circuits Magazine（SSCS PICO Chronicles）
  - **来源**：[Web] https://ieeexplore.ieee.org/document/9950763/
  - **要点**：同一篇专栏介绍 “Team Egypt 2”（El-Minia University 与开罗 Ain Shams University）：研究生与教师设计 CMOS Power Oscillator Test Chip，比较 915MHz ISM 频段远场无线充电用的 C、E、F 类差分功率放大器，目标 SKY130。

### 2023 年

#### 亚洲

##### 中国
- **日期**：2023-03-31 ｜ **分类**：[流片平台] ｜ **作者/机构**：@HackerNewsZh
  - **来源**：https://x.com/HackerNewsZh/status/1641674202204741633
  - **要点**：中文 HN 机器人转发“Tiny Tapeout：从想法到芯片设计只需几分钟!”
- **日期**：2023-07-22 ｜ **分类**：[Agent+IC] [教育/学术] ｜ **作者/机构**：Efabless / 清华-伯克利深圳学院
  - **来源**：https://x.com/efabless/status/1682439509151981596
  - **要点**：清华-伯克利深圳学院的 Xinze Wang、Guohua Yin、Yifei Zhu 获 Efabless AI-Generated Design Contest 第二名，作品为 RISC-V CPU 设计。
- **日期**：2023-08-03 ｜ **分类**：[EDA] ｜ **作者/机构**：iEDA 团队（arXiv 论文）
  - **来源**：[Web] https://arxiv.org/abs/2308.01857
  - **要点**：论文 “iEDA: An Open-Source Intelligent Physical Implementation Toolkit and Library”：iEDA 覆盖物理设计全流程（Floorplan、Placement、CTS、Routing、Timing Optimization 等）以及 STA、功耗分析；团队用 iEDA 在 110nm 与 28nm 上实现并流片了 3 颗规模从 70 万到 150 万门的芯片。项目主页 ieda.oscc.cc。

##### 中国香港
- **日期**：2023-08（arXiv v1；页面版本 v3 为 2023-11-11） ｜ **分类**：[Agent+IC] [教育/学术] ｜ **作者/机构**：香港科技大学（Yao Lu、Zhiyao Xie 等）
  - **来源**：[Web] https://arxiv.org/abs/2308.05345
  - **要点**：论文 “RTLLM: An Open-Source Benchmark for Design RTL Generation with Large Language Model”：提出用自然语言生成 RTL 的开源基准，按语法、功能、设计质量三个递进目标自动量化评估 LLM 方案。
- **日期**：2023-08-20 ｜ **分类**：[Agent+IC] [EDA] ｜ **作者/机构**：ChatEDA 作者（Zhuolun He、Bei Yu 等）
  - **来源**：[Web] https://arxiv.org/abs/2308.10204
  - **要点**：论文 “ChatEDA: A Large Language Model Powered Autonomous Agent for EDA”：以 LLM（AutoMage）为自主 agent、EDA 工具为执行器，负责任务分解、脚本生成与执行，把设计流程从 RTL 推进到 GDSII；论文称微调后的 AutoMage 优于 GPT-4 等模型。后发表于 IEEE TCAD。

##### 印度
- **日期**：2023-01-29 ｜ **分类**：[个人/社区] ｜ **作者/机构**：@angsuman（India）
  - **来源**：https://x.com/angsuman/status/1619626818289688576
  - **要点**：再次分享“Designing My Own ASIC with Tiny Tapeout”。

##### 新加坡
- **日期**：2023-01-26 ｜ **分类**：[个人/社区] ｜ **作者/机构**：@MisterTechBlog（Singapore）
  - **来源**：https://x.com/MisterTechBlog/status/1618379632482603009
  - **要点**：转发“Designing an ASIC with Tiny Tapeout”。
- **日期**：2023-05-01 ｜ **分类**：[个人/社区] ｜ **作者/机构**：@hsianghui（Singapore）
  - **来源**：https://x.com/hsianghui/status/1652881290155421696
  - **要点**：分享 Tiny Tapeout。

##### 日本
- **日期**：2023-07-05 ｜ **分类**：[模拟/数模混合] [教育/学术] ｜ **作者/机构**：@keropiyo_（Fukuoka）
  - **来源**：https://x.com/keropiyo_/status/1676540763453407232
  - **要点**：“IEEE SSCS Open-Source Ecosystem Chipathon 2023の日本チームにワタシの名前が載っているのうれしいなあ”：作者看到自己列入 Chipathon 2023 日本团队名单，并提到当晚的团队会议。
- **日期**：2023-07-17 ｜ **分类**：[EDA] [模拟/数模混合] ｜ **作者/机构**：@keropiyo_（Fukuoka）
  - **来源**：https://x.com/keropiyo_/status/1680687329021919232
  - **要点**：在 IEEE SSCS Chipathon 期间用 JKU 的 IIC-OSIC-TOOLS Docker 容器在浏览器中启动 Xschem 与 KLayout。
- **日期**：2023-07-23 ｜ **分类**：[EDA] [模拟/数模混合] ｜ **作者/机构**：@maple0705 / ISHI会
  - **来源**：https://x.com/maple0705/status/1683127147198808064
  - **要点**：日本 ISHI会组建 SSCS PICO Open-Source Chipathon 团队，在 M1 Mac 上完成 IIC-OSIC-TOOLS 环境搭建并尝试 PLL/RF 设计。
- **日期**：2023-08-24 ｜ **分类**：[EDA] [模拟/数模混合] ｜ **作者/机构**：@Sadakata_Lab（Fukuoka）
  - **来源**：https://x.com/Sadakata_Lab/status/1694712949456470075
  - **要点**：使用 IIC-OSIC-TOOLS Docker 容器中的 Xschem 绘制电路图并尝试仿真，体现该容器在日本社区的普及。

##### 韩国
- **日期**：2023-11-17（IEEE SSCM 刊出） ｜ **分类**：[教育/学术] ｜ **作者/机构**：IEEE Solid-State Circuits Magazine（SSCS PICO Chronicles）
  - **来源**：[Web] https://ieeexplore.ieee.org/document/10320410/
  - **要点**：截至 2023 年 3 月，SSCS PICO Open-Source Chipathon 2023 有来自 7 个国家（埃及、日本、哥伦比亚、巴基斯坦、韩国、巴西、智利）的 12 个小组，主题为 “Working Toward the Lab Bench on a Chip”，使用 GF180MCU 开源 PDK；VLSI 2023（京都）Code-a-Chip 差旅奖三位获奖者之一为韩国汉阳大学本科生 HyungJoo Park。

#### 欧洲

##### 法国
- **日期**：2023-02-23 ｜ **分类**：[教育/学术] ｜ **作者/机构**：Efabless（报道法国会议）
  - **来源**：https://x.com/efabless/status/1628516233443442689
  - **要点**：“FSiC2023 - The 2023 Free Silicon Conference (FSiC) will take place in Paris (Sorbonne) from July 10 - 12, 2023.”
- **日期**：2023-07-19 ｜ **分类**：[EDA] [教育/学术] ｜ **作者/机构**：PULP Platform
  - **来源**：https://x.com/pulp_platform/status/1681579484477116416
  - **要点**：FSiC2023 上周在巴黎举行；Thomas Benz 报告 “Industry-Grade SystemVerilog IPs And The Open Flow: How We Synthesized Iguana”。Iguana 是后来 Basilisk 的早期开发代号。

##### 英国
- **日期**：2023-06（RTL freeze）/ 2023-11（Earl Grey tapeout） ｜ **分类**：[个人/社区] [流片平台] ｜ **作者/机构**：lowRISC / OpenTitan 联盟
  - **来源**：[Web] https://opentitan.org/history/
  - **要点**：OpenTitan 时间线：2023 年 6 月 Earl Grey（首个 OpenTitan 芯片）离散版本 RTL 冻结；2023 年 11 月 “Earl Grey tapeout”——首个包含信任根（RoT）功能的 SoC 安全执行环境的早期版本。

##### 德国
- **日期**：2023-03 ｜ **分类**：[PDK] [模拟/数模混合] ｜ **作者/机构**：IHP GmbH
  - **来源**：[Web] https://github.com/IHP-GmbH/IHP-Open-PDK
  - **要点**：IHP-Open-PDK 仓库自述：“130nm BiCMOS Open Source PDK, dedicated for Analog, Mixed Signal and RF Design.”
- **日期**：2023-03-11 ｜ **分类**：[PDK] [模拟/数模混合] ｜ **作者/机构**：HN 转发机器人
  - **来源**：https://x.com/hn_frontpage/status/1634547742189002755
  - **要点**：Hacker News 热帖标题：“IHP open source 130 nm BiCMOS PDK with 500 GHz fmax transistors”，同日被多国用户转发。
- **日期**：2023-08-18 ｜ **分类**：[EDA] ｜ **作者/机构**：YosysHQ
  - **来源**：https://x.com/yosyshq/status/1692491559965466794
  - **要点**：Yosys 用户组第 2 期：演示面向 OpenLane ASIC 流程的新形式等价检查器。

##### 瑞士 / 奥地利
- **日期**：2023-01-20 ｜ **分类**：[个人/社区] ｜ **作者/机构**：PULP Platform（ETH Zürich）
  - **来源**：https://x.com/pulp_platform/status/1616430649467977734
  - **要点**：预告 FOSSi 2023 年活动：Latch-Up 3 月 31 日–4 月 2 日于 Santa Barbara，ORConf 9 月 15–17 日于 Munich。
- **日期**：2023-03-06 ｜ **分类**：[PDK] ｜ **作者/机构**：@wladek60（Commugny，瑞士）
  - **来源**：https://x.com/wladek60/status/1632747720199872514
  - **要点**：转发 IHP 招聘“Research Associate for Open SiGe-BiCMOS PDK Development”。
- **日期**：2023-03-17 ｜ **分类**：[PDK] [EDA] ｜ **作者/机构**：@wladek60 / Harald Pretl（JKU，奥地利）
  - **来源**：https://x.com/wladek60/status/1636625294432796673
  - **要点**：介绍第三版开源 IC 设计环境，内含 IHP 130nm BiCMOS 开源 PDK 的首个 drop，由 Harald Pretl 教授的 IIC 团队整理。

##### 西班牙
- **日期**：2023-09-19 ｜ **分类**：[模拟/数模混合] ｜ **作者/机构**：Matt Venn / Harald Pretl
  - **来源**：https://x.com/matthewvenn/status/1704070751530193024
  - **要点**：采访 Harald Pretl 的 Tiny Tapeout 3 设计：仅用数字标准单元实现 ASIC 数模混合电路。
- **日期**：2023-10-26 ｜ **分类**：[流片平台] ｜ **作者/机构**：Matt Venn / Tiny Tapeout
  - **来源**：https://x.com/matthewvenn/status/1717546627202777295
  - **要点**：“TinyTapeout 2 chips arrived last week from @efabless and the chips work!”

##### 荷兰
- **日期**：2023-05-23 ｜ **分类**：[Agent+IC] ｜ **作者/机构**：Wevolver（Amsterdam）/ Efabless
  - **来源**：https://x.com/WevolverApp/status/1660967166290669568
  - **要点**：AI-Generated Open-Source Silicon Design Challenge：用生成式 AI（ChatGPT、Bard 等）生成完整 Verilog 模型，奖金/支持 9,750 美元。

##### 丹麦
- **日期**：2023-07-13 ｜ **分类**：[EDA] [流片平台] [教育/学术] ｜ **作者/机构**：Martin Schoeberl（@MartinSchoeberl，DTU）
  - **来源**：https://x.com/MartinSchoeberl/status/1679212076953137171
  - **要点**：将 Matt Venn 的 Tiny Tapeout 示例用 Chisel 跑通（`tt04-chisel-demo`），是 DTU 将 Chisel 与 Tiny Tapeout 结合用于教学的起点。
- **日期**：2023-11-10 ｜ **分类**：[教育/学术] [个人/社区] ｜ **作者/机构**：Martin Schoeberl（DTU）
  - **来源**：https://x.com/MartinSchoeberl/status/1722702820875366911
  - **要点**：在哥本哈根 Digital Tech Summit 上推广 Tiny Tapeout。

##### 意大利
- **日期**：2023-07-12 ｜ **分类**：[个人/社区] [教育/学术] ｜ **作者/机构**：FOSSi Foundation / University of Bologna（Davide Rossi）
  - **来源**：https://x.com/fossifoundation/status/1679083668743102465
  - **要点**：回顾 PULP Platform 起源：最初基于 OpenRISC，2013 年由博洛尼亚大学的 Davide Rossi 在 ORConf 2013 上首次发布。
- **日期**：2023-08-14 ｜ **分类**：[个人/社区] ｜ **作者/机构**：FOSSi Foundation / PULP Platform
  - **来源**：https://x.com/fossifoundation/status/1690995250100088832
  - **要点**：ORConf 2023 亮点预告：Davide Rossi（@duav_red）回顾 PULP Platform 十年历程，与 Andrew Kahng（OpenROAD）同场。

##### 波兰
- **日期**：2023-03-24 ｜ **分类**：[EDA] [个人/社区] ｜ **作者/机构**：Antmicro（波兰）
  - **来源**：[Web] https://antmicro.com/blog/2023/03/adapting-opentitan-for-fpga-prototyping-and-tooling-development
  - **要点**：“Adapting OpenTitan for open source FPGA prototyping and tooling development”：Antmicro 与 Google 在 CHIPS Alliance 内合作，用 Surelog 与 UHDM SystemVerilog 前端扩展 Yosys；为 OpenTitan 增加可生成适配普通 FPGA 开发板的 custom-tiny 配置，并推动该配置在全开源 Yosys/UHDM 流程中可用。

#### 美洲

##### 美国
- **日期**：2023-02 ｜ **分类**：[EDA] ｜ **作者/机构**：OpenROAD Initiative
  - **来源**：[Web] https://openroad.org/about/timeline.html
  - **要点**：OpenROAD Initiative 于 2023 年 2 月以 501(c)(3) 非营利组织形式成立。
- **日期**：2023-03-08 ｜ **分类**：[模拟/数模混合] [教育/学术] ｜ **作者/机构**：University of Michigan ECE
  - **来源**：https://x.com/UMichECE/status/1633135665046061058
  - **要点**：计算机工程本科生 Ali Hammoud 获得首届国际 Code-a-Chip 竞赛冠军，项目基于开源硬件设计工具 OpenFASoC，指导教师为 Dr. Mehdi Saligane。
- **日期**：2023-05 ｜ **分类**：[Agent+IC] ｜ **作者/机构**：NYU（arXiv）
  - **来源**：[Web] https://arxiv.org/abs/2305.13243
  - **要点**：论文 “Chip-Chat: Challenges and Opportunities in Conversational Hardware Design”。
- **日期**：2023-06-17 ｜ **分类**：[Agent+IC] ｜ **作者/机构**：Efabless / NYU（Pearce Hammond）
  - **来源**：https://x.com/efabless/status/1669776227878711298
  - **要点**：NYU 的 Pearce Hammond 博士赢得 Efabless AI-Generated Silicon 竞赛，访谈中讨论 Chip-Chat 项目探索生成式 AI 语言模型的能力与局限。
- **日期**：2023-08-24 ｜ **分类**：[PDK] [流片平台] ｜ **作者/机构**：Efabless / Matt Venn、Luca Horn
  - **来源**：https://x.com/efabless/status/1694569121424560182
  - **要点**：Matt Venn 与 Luca Horn 讨论 GF180 芯片 bring-up 的视频访谈。
- **日期**：2023-09（NVIDIA 研究页日期；arXiv v2 为 2023-12-10） ｜ **分类**：[Agent+IC] ｜ **作者/机构**：NVIDIA（Mingjie Liu、Nathaniel Pinckney、Brucek Khailany、Haoxing Ren）
  - **来源**：[Web] https://arxiv.org/abs/2309.07544
  - **要点**：论文 “VerilogEval: Evaluating Large Language Models for Verilog Code Generation”：用 HDLBits 的 156 道题评估 LLM 的 Verilog 生成能力，从简单组合电路到有限状态机，并通过仿真输出与标准答案比较自动判定功能正确性。
- **日期**：2023-09-02 ｜ **分类**：[教育/学术] [流片平台] ｜ **作者/机构**：Efabless
  - **来源**：https://x.com/efabless/status/1697660522437677391
  - **要点**：推广 chipIgnite University Program，面向高校的芯片制造项目。
- **日期**：2023-09-26 ｜ **分类**：[Agent+IC] ｜ **作者/机构**：Efabless
  - **来源**：https://x.com/efabless/status/1706344483393294720
  - **要点**：第三届 AI-Generated Open-Source AI Contest：用 AI 生成的外设增强 Caravel SoC 平台。
- **日期**：2023-10-10 ｜ **分类**：[流片平台] ｜ **作者/机构**：Efabless
  - **来源**：https://x.com/efabless/status/1711755412905849228
  - **要点**：Efabless 完成 630 万美元 Series A-1 扩展轮融资，GlobalFoundries 与 Synopsys、New North Ventures 共同投资。
- **日期**：2023-10-19 ｜ **分类**：[流片平台] ｜ **作者/机构**：Efabless
  - **来源**：https://x.com/efabless/status/1714764255235608861
  - **要点**：“Efabless has shipped Tiny Tapeout 2 chips.”
- **日期**：2023-10-30 ｜ **分类**：[流片平台] [PDK] ｜ **作者/机构**：Efabless / Google
  - **来源**：https://x.com/efabless/status/1719004022332686740
  - **要点**：Google 赞助的 GFMPW-1 开始接受投稿，截止 2023-12-11。
- **日期**：2023-10-31（arXiv v1 提交） ｜ **分类**：[Agent+IC] ｜ **作者/机构**：NVIDIA（Mingjie Liu、Teodor-Dumitru Ene、Robert Kirby 等）
  - **来源**：[Web] https://arxiv.org/abs/2311.00176
  - **要点**：论文 “ChipNeMo: Domain-Adapted LLMs for Chip Design”：面向工业芯片设计，采用领域自适应分词、领域继续预训练、领域指令对齐与领域检索模型等适配技术，并在工程助手聊天机器人、EDA 脚本生成、缺陷摘要与分析三个应用上评估；摘要称最大的 ChipNeMo-70B 在工程助手与 EDA 脚本生成两项上优于 GPT-4。
- **日期**：2023-11-08 ｜ **分类**：[PDK] [流片平台] ｜ **作者/机构**：Google Open Source Blog
  - **来源**：[Web] https://opensource.googleblog.com/2023/11/open-source-pdks-joining-linux-foundation-chips-alliance.html
  - **要点**：累计 8 个 SKY130 班车 + 1 个 GF180MCU 试运行；600+ 份投稿来自 19 个国家，制造 360 个设计；SKY130/GF180MCU PDK 将加入 Linux Foundation 旗下 CHIPS Alliance；GF180MCU MPW-1 截止 2023-12-11。
- **日期**：2023-11-08（arXiv 提交；DAC 2024） ｜ **分类**：[Agent+IC] ｜ **作者/机构**：New York University、UNSW、University of Calgary（Shailja Thakur、Jason Blocklove、Hammond Pearce、Benjamin Tan、Siddharth Garg、Ramesh Karri）
  - **来源**：[Web] https://arxiv.org/abs/2311.04887
  - **要点**：论文 “AutoChip: Automating HDL Generation Using LLM Feedback”：自称首个反馈驱动、全自动利用 LLM 生成 HDL 的方法，将对话式 LLM 与 Verilog 编译器和仿真输出结合迭代生成模块；在 HDLBits 的设计提示与测试平台上评估，加入最新编译/仿真反馈后通过 89.19% 的测试用例，比 zero-shot 高 24.2%；评估脚本与数据集开源。
- **日期**：2023-08-09 ｜ **分类**：[教育/学术] ｜ **作者/机构**：Carnegie Mellon University ECE（Anish Singhani，指导教师 Prof. Bill Nace）
  - **来源**：[Web] https://www.ece.cmu.edu/news-and-events/story/2023/08/introducing-students-to-open-source-chip-design.html ／ [Web] https://github.com/asinghani/open-eda-course
  - **要点**：CMU ECE 新闻介绍新课程 “Introduction to Open-Source FPGA and ASIC Chip Design”：2023 年春季首次开设，27 名学生（从大一到博士），用 Yosys、cocotb、Verilator 与 OpenLane 设计验证，期末每位学生提交芯片送 SkyWater 制造。课程仓库说明：课程编号 18-224 “Intro to Open Source Chip Design”，学生设计经多路复用合并到同一颗芯片，通过 ChipIgnite 班车送 SkyWater 制造；2022 年秋季曾开设实验性工作坊版本。

##### 加拿大
- **日期**：2023-01-26 ｜ **分类**：[个人/社区] ｜ **作者/机构**：Winston Tang（@winsontang，Vancouver）
  - **来源**：https://x.com/winsontang/status/1618360444695244800
  - **要点**：分享“Designing My Own ASIC with Tiny Tapeout”。
- **日期**：2023-08-16 ｜ **分类**：[个人/社区] [流片平台] ｜ **作者/机构**：OpenHW Group（加拿大渥太华）
  - **来源**：[Web] https://riscv.org/blog/openhw-group-announces-tape-out-of-risc-v-based-core-v-mcu-development-kit-for-iot-built-with-open-source-hardware-software/ ／ [Web] https://docs.openhwgroup.org/projects/core-v-mcu-devkit-user-manual/en/latest/doc-src/hardware-description.html
  - **要点**：OpenHW Group 宣布 CORE-V MCU 开发套件（DevKit）开放订购：包含集成 CORE-V MCU 的开源 PCB、带 Eclipse IDE 的 SDK 与 AWS IoT ExpressLink 连接。DevKit 文档说明 CORE-V MCU 是 OpenHW 社区开发的 ASIC，“fabricated in Global Foundry’s 22FDX process”，基于 CV32E40P 嵌入式 RISC-V 核。（注：22FDX 为商业工艺，文档未说明是否使用开源 EDA。）

##### 哥伦比亚
- **日期**：2023-11-17（IEEE SSCM 刊出） ｜ **分类**：[教育/学术] ｜ **作者/机构**：IEEE Solid-State Circuits Magazine（SSCS PICO Chronicles）
  - **来源**：[Web] https://ieeexplore.ieee.org/document/10320410/
  - **要点**：截至 2023 年 3 月，SSCS PICO Open-Source Chipathon 2023 的参赛小组来自埃及、日本、哥伦比亚、巴基斯坦、韩国、巴西、智利 7 个国家（共 12 个小组），使用 GF180MCU 开源 PDK，是哥伦比亚参与国际开源芯片设计竞赛的记录。

##### 巴西
- **日期**：2023-11-17（IEEE SSCM 刊出） ｜ **分类**：[教育/学术] ｜ **作者/机构**：IEEE Solid-State Circuits Magazine（SSCS PICO Chronicles）
  - **来源**：[Web] https://ieeexplore.ieee.org/document/10320410/
  - **要点**：截至 2023 年 3 月，SSCS PICO Open-Source Chipathon 2023 的参赛小组来自埃及、日本、哥伦比亚、巴基斯坦、韩国、巴西、智利 7 个国家（共 12 个小组），使用 GF180MCU 开源 PDK，是巴西参与国际开源芯片设计竞赛的记录。

##### 智利
- **日期**：2023-05-09 ｜ **分类**：[教育/学术] [模拟/数模混合] ｜ **作者/机构**：Universidad Técnica Federico Santa María（@usantamaria）
  - **来源**：https://x.com/usantamaria/status/1655686574741377025
  - **要点**：“Equipo del @AC3E_cl ganó la competencia de circuitos integrados IEEE SSCS "Code-a-Chip".” AC3E 团队获得 IEEE SSCS Code-a-Chip 竞赛，提出一种集成电力电子电路的设计自动化新方法。这是拉美团队进入 SSCS 开源电路竞赛的案例。

#### 大洋洲

##### 澳大利亚
- **日期**：2023-08-31 ｜ **分类**：[Agent+IC] [教育/学术] ｜ **作者/机构**：Efabless / UNSW Sydney（Hammond Pearce）
  - **来源**：https://x.com/efabless/status/1697265561661759551
  - **要点**：UNSW Sydney 计算机科学与工程学院助理教授 Hammond Pearce 加入第二届 Efabless AI Generated Open-Source Silicon Design Challenge 评审团。

#### 非洲

##### 埃及
- **日期**：2023-10-24 ｜ **分类**：[EDA] [教育/学术] ｜ **作者/机构**：Efabless（Mohamed Shalan）
  - **来源**：https://x.com/efabless/status/1716486017967173868
  - **要点**：预告 10 月 31 日 tinyML 讲座 “Unlocking TinyML: A Cost-Efficient Approach to Custom Microcontroller Design for AI Applications”，讲者为 Efabless 设计与 EDA 负责人 Mohamed Shalan。（发布账号为美国 Efabless；Shalan 为开罗美国大学教授，故归入埃及。）
- **日期**：2023-11-17（IEEE SSCM 刊出） ｜ **分类**：[教育/学术] ｜ **作者/机构**：IEEE Solid-State Circuits Magazine（SSCS PICO Chronicles）
  - **来源**：[Web] https://ieeexplore.ieee.org/document/10320410/
  - **要点**：Chipathon 2023 参赛国家名单中包括埃及（与日本、哥伦比亚、巴基斯坦、韩国、巴西、智利并列）。

### 2024 年

#### 亚洲

##### 印度
- **日期**：2024-01-12 ｜ **分类**：[EDA] [教育/学术] ｜ **作者/机构**：OpenROAD 项目 / IIT Guwahati
  - **来源**：https://x.com/openroad_eda/status/1745582634544291930
  - **要点**：OpenROAD Workshop（1 月 17–24 日）由 IITG 举办，主题为低成本 ASIC 设计与快速创新，含讲座、动手实验与专家报告。
- **日期**：2024-11-22 ｜ **分类**：[流片平台] ｜ **作者/机构**：@Maneeshsit（Mumbai/Hyderabad/Delhi-NCR）
  - **来源**：https://x.com/Maneeshsit/status/1859655158650765639
  - **要点**：分享“Tiny Tapeout :: Quicker, easier and cheaper to make your own chip!”

##### 以色列
- **日期**：2024-06-30 ｜ **分类**：[个人/社区] ｜ **作者/机构**：Uri Shaked（@UriShaked）
  - **来源**：https://x.com/UriShaked/status/1807089506161398175
  - **要点**：“Tiny Tapeout 5 works. My project on Tiny Tapeout 5 works!”
- **日期**：2024-07-11 ｜ **分类**：[个人/社区] ｜ **作者/机构**：Uri Shaked
  - **来源**：https://x.com/UriShaked/status/1811421595195654273
  - **要点**：“Reflecting on Tiny Tapeout 5”。

##### 泰国
- **日期**：2024-08-07 ｜ **分类**：[教育/学术] ｜ **作者/机构**：@goufpeera2（Samut Prakan）
  - **来源**：https://x.com/goufpeera2/status/1821032677962809776
  - **要点**：转发“Build Your First Chip with Tiny Tapeout”网络研讨会视频。

##### 中国香港
- **日期**：2024-05-24（arXiv v1，UTC 2024-05-23 提交；作者含香港大学、UT Austin） ｜ **分类**：[Agent+IC] [模拟/数模混合] ｜ **作者/机构**：Yao Lai、Ping Luo（香港大学）与 David Z. Pan（UT Austin）等
  - **来源**：[Web] https://arxiv.org/abs/2405.14918
  - **要点**：论文 *AnalogCoder: Analog Circuit Design via Training-Free Code Generation*：自称首个通过 Python 代码生成设计模拟电路的免训练 LLM agent，带反馈增强流程与领域提示，并建立电路工具库保存成功设计作为可复用子电路；在基准上成功设计 20 个电路，比标准 GPT-4o 多 5 个。

#### 欧洲

##### 西班牙
- **日期**：2024-02-02 ｜ **分类**：[流片平台] [模拟/数模混合] ｜ **作者/机构**：Matt Venn / Tiny Tapeout
  - **来源**：https://x.com/matthewvenn/status/1753403960537309393
  - **要点**：Tiny Tapeout 6 开放投稿：“adds power gating for all designs, mixed signal support and analog pins”。
- **日期**：2024-06-16 ｜ **分类**：[模拟/数模混合] ｜ **作者/机构**：Matt Venn
  - **来源**：https://x.com/matthewvenn/status/1802057561924837861
  - **要点**：发布 Tiny Tapeout 5 模拟设计测试视频。
- **日期**：2024-10-10 ｜ **分类**：[模拟/数模混合] ｜ **作者/机构**：Matt Venn / Tiny Tapeout
  - **来源**：https://x.com/matthewvenn/status/1844079947150979218
  - **要点**：“@tinytapeout now supports analog and mixed signal!”
- **日期**：2024-11-27 ｜ **分类**：[流片平台] ｜ **作者/机构**：Matt Venn
  - **来源**：[LinkedIn] https://www.linkedin.com/posts/matt-venn_asic-opensource-tinytapeout-activity-7267224300313616384-Py53
  - **要点**：“So cool to have an open source chip with its own 700 page datasheet!”，介绍自己撰写的 Tiny Tapeout 9 介绍文章，并感谢 Efabless 赞助及贡献者与提交者。（日期由 LinkedIn activity ID 换算）
- **日期**：2024-11-29 ｜ **分类**：[模拟/数模混合] ｜ **作者/机构**：Matt Venn
  - **来源**：https://x.com/matthewvenn/status/1862474055032406124
  - **要点**：展示自己首批 Tiny Tapeout 数模混合设计之一的芯片内部结构：左上方方块为锯齿波发生器，右下方为 DAC。
- **日期**：2024-12-31 ｜ **分类**：[流片平台] [个人/社区] ｜ **作者/机构**：Matt Venn
  - **来源**：[LinkedIn] https://www.linkedin.com/posts/matt-venn_asic-opensource-riscv-activity-7279556029233704960-d5ZO
  - **要点**：“Wow, I just booted uLinux on custom silicon!”：Tiny Tapeout 6 上有 Hirosh Dabui 的 KianV uLinux，是 TT 能容纳的最大设计之一（16 tiles）；内存在外部，使用社区开发的 PMOD；按 Uri Shaked 的说明刷写 PMOD 并启动 Linux，感谢 Mike Bell 与 Leo Moser 制作该 PMOD。（日期由 LinkedIn activity ID 换算）

##### 德国
- **日期**：2024-08-10 ｜ **分类**：[流片平台] [模拟/数模混合] ｜ **作者/机构**：Hirosh Dabui（X 显示名 “asic destroyer”）（@splinedrive，Berlin）
  - **来源**：[X] https://x.com/splinedrive/status/1821981679411695689
  - **要点**：介绍 TT08 改进：“Analog support, lower latency, 3.3v support & GDS Art”。
- **日期**：2024-11-04 ｜ **分类**：[PDK] ｜ **作者/机构**：@__ReJ__
  - **来源**：https://x.com/__ReJ__/status/1853154078018167038
  - **要点**：展示在 IHP 130nm BiCMOS 开源 PDK 上综合的 Z80 的 Metal 3 与 Metal 4 连线。（作者 location 为 “Frozen Lands”，国家未确认）
- **日期**：2024-05-10（首次 Tape-in） ｜ **分类**：[流片平台] [PDK] ｜ **作者/机构**：IHP（IHP-Open-DesignLib）
  - **来源**：[Web] https://ihp-open-ip.readthedocs.io/
  - **要点**：**IHP Free MPW**：IHP-Open-DesignLib 是使用 IHP SG13G2 的开源 IC 设计集合，也是德国公共项目 FMD-QNC（16ME083）资助的免费 MPW 流片的提交入口；资金仅用于高校教学、科研等非商业设计。页面列出的 Tape-in 日期：2024-05-10（SG13G2，10 mm²）、2024-11-11（SG13CMOS，220 mm²）、2024-11-22、2025-04-07（140 mm²）、2025-05-09、2025-07-18、2025-09-14。

##### 英国
- **日期**：2024-02-22 ｜ **分类**：[个人/社区] ｜ **作者/机构**：lowRISC（Cambridge, UK）
  - **来源**：https://x.com/lowRISC/status/1760451591264506041
  - **要点**：“@IEEESpectrum has the story on OpenTitan - the 1st #opensource #silicon project to reach commercial availability, with validated chips in hand.”
- **日期**：2024-02-13 ｜ **分类**：[个人/社区] [流片平台] ｜ **作者/机构**：lowRISC C.I.C.（Cambridge, England）
  - **来源**：[Web] https://lowrisc.org/news/opentitan-commercial-availability/
  - **要点**：lowRISC 与 OpenTitan 联盟宣布 OpenTitan 成为首个达到商业可用、拿到已验证芯片的开源芯片项目；联盟成员包括 Google、Winbond、Nuvoton、zeroRISC、Rivos、Western Digital、Seagate、ETH Zurich 与 Giesecke+Devrient。新闻稿并提到 2023 年 6 月完成首次离散硅片流片。
- **日期**：2024-09-25 ｜ **分类**：[个人/社区] [开源 IP] ｜ **作者/机构**：Luke Wren（Raspberry Pi）
  - **来源**：[Web] https://www.raspberrypi.com/news/risc-v-on-raspberry-pi-pico-2/
  - **要点**：“RISC-V on Raspberry Pi Pico 2”：RP2350 上的 Hazard3 RISC-V 核由 Raspberry Pi 的 Luke Wren 在业余时间设计并开源，任何人都可以下载设计文件；Hazard3 是其为 RISCBoy 游戏机设计的五级流水线 Hazard5 的分支，面向微控制器场景做了产品化，全部用 Yosys、nextpnr、GTKWave 等开源工具构建。

##### 瑞士
- **日期**：2024-05-06 ｜ **分类**：[PDK] ｜ **作者/机构**：@wladek60（Commugny）
  - **来源**：https://x.com/wladek60/status/1787510996921168190
  - **要点**：分享 Latch-Up 上 Frank Vater 的报告“IHP Open Source PDK: Announcement, Setup, Current State and Experiences, and look ahead”。
- **日期**：2024-06-21 ｜ **分类**：[EDA] [PDK] [教育/学术] ｜ **作者/机构**：PULP Platform（ETH Zürich & University of Bologna）
  - **来源**：[Web] https://arxiv.org/abs/2406.15107
  - **要点**：论文 *Basilisk: An End-to-End Open-Source Linux-Capable RISC-V SoC in 130nm CMOS*：首个在 IHP 130nm 开源工艺上流片的端到端全开源、可运行 Linux 的 RISC-V SoC（早期开发代号 Iguana）。
- **日期**：2024-06-24 ｜ **分类**：[EDA] [PDK] ｜ **作者/机构**：PULP Platform（@pulp_platform）
  - **来源**：https://x.com/pulp_platform/status/1805186297641701534
  - **要点**：正式发布 Basilisk：64 位 RISC-V 核、全数字 HyperRAM DRAM 控制器、USB 1.1 与 VGA 等外设，全开源 RTL-to-GDS。
- **日期**：2024-06-25 ｜ **分类**：[教育/学术] ｜ **作者/机构**：PULP Platform
  - **来源**：https://x.com/pulp_platform/status/1805562322741506307
  - **要点**：Paul Scheffler 在 DAC 2024（SSH-SoC）报告 Basilisk，获选最佳研究报告。
- **日期**：2024-06-26 ｜ **分类**：[EDA] [教育/学术] ｜ **作者/机构**：PULP Platform
  - **来源**：https://x.com/pulp_platform/status/1805979420450070982
  - **要点**：Thomas Benz 在慕尼黑 RISC-V Summit Europe 展示 Basilisk 海报，讨论如何用开源 EDA 在 Linux 级 RISC-V SoC 上获得有竞争力的性能。
- **日期**：2024-09-11 ｜ **分类**：[EDA] ｜ **作者/机构**：PULP Platform（Frank K. Gürkaynak）
  - **来源**：https://x.com/pulp_platform/status/1833557615852376327
  - **要点**：在布鲁日 ESSERC 2024 上基于 Basilisk 探讨开源数字设计流程是否已具备主流可用性。
- **日期**：2024-11 ｜ **分类**：[教育/学术] [PDK] ｜ **作者/机构**：PULP Platform（ETH Zürich & University of Bologna）
  - **来源**：[Web] https://github.com/pulp-platform/croc
  - **要点**：面向教学的精简 RISC-V SoC **Croc** 于 2024 年 11 月由 ETHZ 本科生项目流片为 **MLEM** 芯片（IHP 130nm，EZ130 8T 标准单元与 5 层金属 CMOS5L），并于 2026 年初完成硅片验证。

##### 法国
- **日期**：2024-06-03 ｜ **分类**：[EDA] [个人/社区] ｜ **作者/机构**：@sylefeb（Sylvain Lefebvre，France）
  - **来源**：https://x.com/sylefeb/status/1797337985681158216
  - **要点**：“The design is written in #Silice and exported to Verilog, and then synthesized to #ASIC through the amazing #TinyTapeout framework. The terrain renderer fits on only two tiles.”
- **日期**：2024-09-11 ｜ **分类**：[EDA] [个人/社区] ｜ **作者/机构**：@sylefeb（France）
  - **来源**：https://x.com/sylefeb/status/1833568035237728681
  - **要点**：仿照 Tiny Tapeout 在 GitHub Actions 中完成全部综合，并把 Silice 无缝集成：“commit+push, and get back an ASIC design ready to submit to Tiny Tapeout”。
- **日期**：2024-09-11 ｜ **分类**：[EDA] [个人/社区] ｜ **作者/机构**：@sylefeb（Sylvain Lefebvre，France）
  - **来源**：https://x.com/sylefeb/status/1833568032406573148
  - **要点**：为 TT09 准备了 Silice 模板（tt09-silice-template），并提到自己的 TT07、TT08 设计尚待回片。

##### 瑞典
- **日期**：2024-05-08 ｜ **分类**：[EDA] [流片平台] ｜ **作者/机构**：Olof Kindgren
  - **来源**：https://x.com/OlofKindgren/status/1787937595457945613
  - **要点**：在 Latch-Up 的 Efabless 抽奖中获得一个 Tiny Tapeout slot，随后为 Edalize 编写 TT 后端，以便给 SERV 增加 TT target 并通过 FuseSoC 运行。
- **日期**：2024-07-18 ｜ **分类**：[个人/社区] ｜ **作者/机构**：FOSSi Foundation
  - **来源**：https://x.com/fossifoundation/status/1813669859387142410
  - **要点**：公布 ORConf 2024 第一批讲者。
- **日期**：2024-09-28 ｜ **分类**：[个人/社区] ｜ **作者/机构**：Olof Kindgren / Qamcom、Harvard、Pragmatic
  - **来源**：https://x.com/OlofKindgren/status/1839997712080449819
  - **要点**：公布与 Qamcom、Harvard、Pragmatic 合作两年的项目：首个完全可编程的通用印刷电子 SoC，并说明其使用 SERV。
- **日期**：2024-10-07 ｜ **分类**：[EDA] ｜ **作者/机构**：Olof Kindgren
  - **来源**：https://x.com/OlofKindgren/status/1843045005281399134
  - **要点**：发布 FuseSoC 2.4，主要新特性是 EDAM filter functions。
- **日期**：2024-11-20 ｜ **分类**：[流片平台] ｜ **作者/机构**：@kbeckmann（Malmö）
  - **来源**：https://x.com/kbeckmann/status/1859229319114981787
  - **要点**：“so nice to see an almost fully allocated tiny tapeout!”（TT09 接近满额）
- **日期**：2024-06-27（作者 Mastodon 帖） ｜ **分类**：[EDA] [个人/社区] ｜ **作者/机构**：Frans Skarman（TheZoq2），Spade HDL 作者
  - **来源**：[Web] https://mastodon.social/@thezoq2/112688381333657936
  - **要点**：“My #tinytapeout 4 submission lives!”：TT4 投稿是一个由单个 NAND 与 128 个寄存器组成的时分复用 NAND 处理器，芯片与运行其上的“电路”均用 **Spade**（spade-lang.org）编写；七段译码器部分作者写了一个简单的 Yosys 后端。体现新型 HDL 直接面向 Tiny Tapeout 流片。

##### 荷兰
- **日期**：2024-09-12 ｜ **分类**：[模拟/数模混合] ｜ **作者/机构**：@obr2021（Groningen）
  - **来源**：https://x.com/obr2021/status/1834150223133687850
  - **要点**：转发“Mixed signal support on Tiny Tapeout - affordable analog ASICs!”

##### 跨国组织（FOSSi Foundation）
- **日期**：2024-08-19 ｜ **分类**：[EDA] ｜ **作者/机构**：FOSSi Foundation
  - **来源**：https://x.com/FossiFoundation/status/1825425395304313075
  - **要点**：FOSSi Foundation 受邀起草欧洲开源 EDA 路线图，将于 9 月 13 日的 ORConf 上发布。

##### 奥地利
- **日期**：2024-06-15 ｜ **分类**：[模拟/数模混合] [EDA] ｜ **作者/机构**：Matt Venn / JKU（Harald Pretl & Jakob Ratschenberger）
  - **来源**：https://x.com/matthewvenn/status/1801655798642160100
  - **要点**：揭秘 Tiny Tapeout 5 上的“秘密模拟设计”：由 JKU 的 Harald Pretl 与 Jakob Ratschenberger 使用自动化模拟版图工具 **RALF** 完成的环形振荡器与 DAC，验证成功为 TT06 正式开放模拟支持打下基础。

##### 匈牙利
- **日期**：2024-06-01（TT07 截止） ｜ **分类**：[模拟/数模混合] [个人/社区] ｜ **作者/机构**：Kolos Koblasz（Tiny Tapeout 07 项目 233）
  - **来源**：[Web] https://tinytapeout.com/chips/tt07/tt_um_KolosKoblasz_mixer
  - **要点**：TT07 项目 “Gilbert Mixer”：用于上/下变频的 Gilbert 单元混频器，数字控制部分可产生不同频率的内部本振，也可接入外部本振；作者反馈感谢 TNT（Sylvain Munaut）的帮助，实测下变频可用。（页面未标注作者国籍；匈牙利归属依据比利时一节已收录的 Sylvain Munaut SDR 组合中使用该混频器，以及作者姓名与公开资料，写作时建议再核实。）

##### 比利时
- **日期**：2024（Hackster 报道，页面显示 “2 years ago”） ｜ **分类**：[模拟/数模混合] [流片平台] [个人/社区] ｜ **作者/机构**：Sylvain Munaut（tnt，比利时 Section 47 sprl）
  - **来源**：[Web] https://hackster.io/news/sylvain-munaut-combines-two-tiny-tapeout-projects-to-create-an-open-silicon-software-defined-radio-0bc2981b3ff3
  - **要点**：将两批 Tiny Tapeout（SKY130）上的社区开源芯片——Carsten Wulff 在 TT06 流片的 8-bit SAR ADC 与 Kolos Koblász 在 TT07 流片的 RF 混频器——与 Glasgow USB 接口及 GNU Radio 软件组合，搭出一套可用的全开源硅片软件定义无线电（SDR）演示系统。

##### 欧洲（Tiny Tapeout 官方）
- **日期**：2024-08-10 ｜ **分类**：[流片平台] [PDK] ｜ **作者/机构**：Tiny Tapeout
  - **来源**：[Web] https://tinytapeout.com/news/ihp-pdk-partnership/
  - **要点**：“First experimental tapeout on IHP SG13G2 process”：Tiny Tapeout 开始支持 IHP 130nm BiCMOS PDK，计划两颗测试芯片，首个公开班车定于 2025 年年中；首颗 IHP SG13G2 实验芯片含 24 个 Tiny Tapeout 用户设计（多个 RISC-V 核、USB CDC、VGA 项目、AY-3-8913 PSG 复刻与小型 FPGA 设计），整颗芯片以 Apache 2.0 开源；感谢 SwissChips 与 ETH Zürich 支持。

#### 美洲

##### 美国
- **日期**：2024-01-26 ｜ **分类**：[Agent+IC] ｜ **作者/机构**：NYU Tandon
  - **来源**：[Web] https://engineering.nyu.edu/news/chip-chat-chip-hand-nyu-tandon-researchers-fabricate-worlds-first-chip-designed-through
  - **要点**：NYU 宣布通过与 AI 对话设计的芯片完成制造，标题称其为“world's first chip designed through conversations with an AI”。
- **日期**：2024-02-02 ｜ **分类**：[EDA] ｜ **作者/机构**：Zero ASIC（@zeroasic，Cambridge, MA）
  - **来源**：https://x.com/zeroasic/status/1753094722246373690
  - **要点**：“Convert Verilog to GDS in one line.” 示例：pip install siliconcompiler，然后 sc <yourmodule>.v。
- **日期**：2024-03-04 ｜ **分类**：[模拟/数模混合] [EDA] ｜ **作者/机构**：Efabless
  - **来源**：https://x.com/efabless/status/1764414571635216632
  - **要点**：Chipalooza 工作坊聚焦用 xschem 与 ngspice 等开源工具做模拟与数模混合设计。
- **日期**：2024-03-25 ｜ **分类**：[流片平台] ｜ **作者/机构**：LinuxGizmos（@linuxdevices）
  - **来源**：https://x.com/linuxdevices/status/1771950517196918849
  - **要点**：报道 Tiny Tapeout 6 可“Design your Custom Silicon for Just $300”。
- **日期**：2024-04-18 ｜ **分类**：[模拟/数模混合] [EDA] ｜ **作者/机构**：Efabless / Tim Edwards
  - **来源**：https://x.com/efabless/status/1780720981855838257
  - **要点**：预告 Tim Edwards 在 Latch-Up 上的报告 “CACE Study: Open Source Analog and Mixed-Signal Design Flow”（4 月 20 日）。CACE（Circuit Automatic Characterization Engine）用于模拟/数模混合电路的自动表征。
- **日期**：2024-04-19 ｜ **分类**：[EDA] ｜ **作者/机构**：Efabless
  - **来源**：https://x.com/efabless/status/1781000542212493374
  - **要点**：“We're thrilled to announce the launch of OpenLane 2. Create custom flows like never before”。
- **日期**：2024-09-19 ｜ **分类**：[EDA] ｜ **作者/机构**：Zero ASIC（@zeroasic）
  - **来源**：https://x.com/zeroasic/status/1836441753538204157
  - **要点**：称 SiliconCompiler 重大升级为 “pip/npm for hardware”：用 Python 导入 siliconcompiler，并通过 chip.use() 拉取设计依赖。
- **日期**：2024-11-15 ｜ **分类**：[流片平台] ｜ **作者/机构**：Zero to ASIC Course
  - **来源**：[Web] https://zerotoasiccourse.com/post/tinytapeout09/
  - **要点**：TT09 以 95% 利用率截止，369 个设计来自 21 个国家；数字项目包括 Atari 2600、多种 CPU 与 SDR，模拟项目包括 PLL、运放、ADC、DAC、TDC；美国工作坊吸引 250+ 人参加。
- **日期**：2024-08-20（arXiv v1） ｜ **分类**：[Agent+IC] ｜ **作者/机构**：NVIDIA（Nathaniel Pinckney、Mingjie Liu 等）与 Cornell University（Christopher Batten）
  - **来源**：[Web] https://arxiv.org/abs/2408.11053
  - **要点**：论文 *Revisiting VerilogEval: A Year of Improvements in Large-Language Models for Hardware Code Generation*：在改进后的 VerilogEval 基准上评估 VerilogEval 发布以来的新模型；GPT-4o 在规格到 RTL 任务上通过率 63%，开源 Llama3.1 405B 为 58%，领域专用的 RTL-Coder 6.7B 为 34%。
- **日期**：2024-09-09~11（MLCAD 2024） ｜ **分类**：[模拟/数模混合] [Agent+IC] [EDA] ｜ **作者/机构**：University of Michigan（Ali Hammoud、Chetanya Goyal 等）
  - **来源**：[Web] https://ieeexplore.ieee.org/document/10740211
  - **要点**：MLCAD 2024 论文 *Human Language to Analog Layout Using GLayout Layout Automation Framework*：GLayout 把模拟版图转成富有表达力、与工艺无关的紧凑文本表示，通过微调与 RAG 上下文学习让 LLM 理解模拟版图；用不到 50 个不同电路的数据集训练 3.8B、7B、22B 参数的量化 LLM，22B 模型完成评估集 70% 的任务，44% 的评估通过 DRC 与 LVS，已验证正确的模块最多 4 个晶体管。
- **日期**：2024-05-06 ｜ **分类**：[教育/学术] ｜ **作者/机构**：Cornell Custom Silicon Systems（C2S2；指导教师 Christopher Batten、Hunter Adams）
  - **来源**：[Web] https://news.cornell.edu/stories/2024/05/students-revive-classic-microchip-fabrication-open-source-tools
  - **要点**：Cornell Chronicle：过去两年，本科生项目团队 C2S2 用新兴开源硬件设计、测试并制造自己的芯片，与 Cornell 鸟类学实验室合作开发为雌性鸦科鸟类记录叫声的轻量低功耗芯片；通过 Efabless 在大型本土代工厂的小批量中分得部分面积；团队负责人 Aidan McNay 称“we have almost taped out four chips”；团队现有 25 名成员。
- **日期**：2024-11-06 ｜ **分类**：[模拟/数模混合] [流片平台] ｜ **作者/机构**：Tiny Tapeout（Matt Venn）
  - **来源**：[Web] https://tinytapeout.com/news/analog-infrastructure/
  - **要点**：“TT06 analog infrastructure confirmed working”：Matt Venn 的首个数模混合设计产生锯齿波，证明 TT06 的模拟基础设施可以工作，TT06、TT07、TT08 上的模拟设计者可以在 Tiny Tapeout 硅片上构建和测试模拟电路。
- **日期**：2024-11-10 ｜ **分类**：[教育/学术] [个人/社区] ｜ **作者/机构**：Tiny Tapeout
  - **来源**：[Web] https://tinytapeout.com/news/usa-events/
  - **要点**：“USA Workshops - 250 People Tape Out”：Tiny Tapeout 在美国与 Hackaday Supercon、UCSD、Stanford 合作举办工作坊，共约 250 人参加，多数成功完成 tapeout；Pasadena 的 Hackaday Supercon 工作坊 40 人满员，参与者提交 60 多个 tapeout，平均评分 4.7/5；感谢 UCSD、Efabless、Precision Innovation 与 IEEE 赞助。

##### 加拿大
- **日期**：2024-09-23 ｜ **分类**：[个人/社区] ｜ **作者/机构**：Winston Tang（Vancouver）
  - **来源**：https://x.com/winsontang/status/1838113480538501326
  - **要点**：分享“Tiny Tapeout VGA Playground”。

##### 北美（国家未确认）
- **日期**：2024-04-30 ｜ **分类**：[模拟/数模混合] [个人/社区] ｜ **作者/机构**：Pat Deegan（@PsychogenicTech）
  - **来源**：https://x.com/PsychogenicTech/status/1785193068662022154
  - **要点**：发布其在 FOSSi Latch-Up（Boston）上的演讲，介绍自己的 ASIC 项目（含数模混合）与 Tiny Tapeout PCB 工作。
- **日期**：2024-06-16 ｜ **分类**：[模拟/数模混合] ｜ **作者/机构**：Pat Deegan
  - **来源**：https://x.com/PsychogenicTech/status/1802073556970250557
  - **要点**：“The supersecret analog design test on tinytapeout 5 works, which is great news for everyone who submitted analog/mixed-signal on TT06!”

##### 智利
- **日期**：2024-10-11 ｜ **分类**：[教育/学术] [流片平台] ｜ **作者/机构**：RISC-V International / UTFSM
  - **来源**：[Web] https://riscv.org/blog/chiles-first-steps-with-risc-v-paving-the-way-for-technological-innovation/
  - **要点**：UTFSM 团队完成智利首颗 RISC-V 流片，使用开源 SKY130 PDK 与 OpenLane；芯片把单周期 CPU 扩展为支持 RV32I，并于 8 月抵达以供测试（博客未写明年份）。UTFSM 已把 RISC-V 纳入电子工程本科必修的计算机体系结构课程，并与其他智利高校合作编写西班牙语教材。文中提到的学术负责人包括 Jorge Marín。
- **日期**：2024-10-18 ｜ **分类**：[教育/学术] ｜ **作者/机构**：RISC-V International（@risc_v）
  - **来源**：https://x.com/risc_v/status/1847026300189397123
  - **要点**：转发介绍智利 RISC-V 进展的文章：“Chile has officially embarked on an exciting journey into the world of RISC-V!”

##### 巴西
- **日期**：2024-12-11 ｜ **分类**：[教育/学术] [模拟/数模混合] ｜ **作者/机构**：Estevao Teixeira（巴西 UFJF，LinkedIn）
  - **来源**：[LinkedIn] https://pt.linkedin.com/posts/estevao-teixeira-87797972_sky130-opensource-integratedcircuits-activity-7272243311443128320-r4Ru
  - **要点**：葡萄牙语帖：在 UFJF 第 30 届科研启蒙研讨会（SEMIC 2024）上，工作 “Estudo da linearidade da saída do pixel 3T-APS” 入选现场报告；研究使用开放的 SkyWater Sky130 PDK 中不同晶体管模型与开源工具分析 3T 像素的输出线性度，作者称这是 “Open Silicon 文化进入教学与研究机构”。（日期由 LinkedIn activity ID 换算）

##### 墨西哥
- **日期**：2024-01-12 ｜ **分类**：[流片平台] [个人/社区] ｜ **作者/机构**：Efabless Corporation（转载 Uriel Jaramillo 帖子）
  - **来源**：[LinkedIn] https://www.linkedin.com/posts/efabless_uriel-jaramillos-impressive-work-in-developing-activity-7151266400869797888-L1ol
  - **要点**：Uriel Jaramillo 称一年半前在 Efabless MPW-7 中抽中 AES128 加密芯片的制造名额，使用 SkyWater 130nm 开源 PDK；“the first chips designed in Mexico with this PDK finally arrived, using exclusively opensource design tools”；并称这是他在攻读博士的 Centro de Investigación y de Estudios Avanzados, Unidad Guadalajara 的一个里程碑，项目由包括 Google 在内的公司赞助。（日期由 LinkedIn activity ID 换算）

#### 大洋洲

##### 澳大利亚
- **日期**：2024-04-19 ｜ **分类**：[Agent+IC] [教育/学术] ｜ **作者/机构**：Efabless / UNSW Sydney（Hammond Pearce）
  - **来源**：https://x.com/efabless/status/1781095652979810344
  - **要点**：Webinar “LLMs for Hardware Design: Tips and Techniques”，特邀讲者是 UNSW Sydney 助理教授 Hammond Pearce。

#### 非洲
- 本年度未检索到可核实的非洲条目。

### 2025 年

#### 亚洲

##### 中国
- **日期**：2025-02-13 ｜ **分类**：[个人/社区] ｜ **作者/机构**：Yuchi Miao（@maksyuki，Beijing）
  - **来源**：https://x.com/maksyuki/status/1889856202001273007
  - **要点**：收到 TT07 Tiny Tapeout 开发板；并表示 retroSoC 即将完成，计划把一个精简版提交到 TT10 班车。
- **日期**：2025-03-03 ｜ **分类**：[流片平台] ｜ **作者/机构**：@HeddaMacDonald5（Hunan）
  - **来源**：https://x.com/HeddaMacDonald5/status/1896489729132298634
  - **要点**：转发“Well-known open-source chip platform announces shutdown!”，反映 Efabless 关停消息在中国社区的传播。
- **日期**：2025-05-01 ｜ **分类**：[EDA] [个人/社区] ｜ **作者/机构**：Yuchi Miao（@maksyuki）
  - **来源**：https://x.com/maksyuki/status/1917860954454573253
  - **要点**：在 Latch-Up 2025 上介绍 retroSoC，分别使用两种后端流程流片：“Yosys+iEDA+SMIC110 and OpenLane2+SKY130(Tiny Tapeout)”。
- **日期**：2025-07-02 ｜ **分类**：[EDA] [PDK] ｜ **作者/机构**：Yuchi Miao（@maksyuki）/ ECOS
  - **来源**：https://x.com/maksyuki/status/1940322789480890855
  - **要点**：在 IHP 主办的 FSiC2025 上分享最新工作：“EDA cloud platform, open PDK and IPs”。
- **日期**：2025-10 ｜ **分类**：[PDK] ｜ **作者/机构**：浙江创芯 / 浙江大学集成电路学院 / 中科院计算所 ECOS 团队
  - **来源**：[Web] https://icsproutpdk.openecos.com/zh-cn/latest/
  - **要点**：ICS55（浙江创芯 55nm 开源 PDK）首次发布于 2025 年 10 月，由浙江创芯与浙大 IC 研发、ECOS 团队维护发布；文档称其为“截止发布时业界最先进的开源工艺节点”，以预览版形式提供，首次工程批流片班车暂定 2025 年 12 月，仅支持人才培养、学术研究等小批量测试流片。

##### 中国香港
- **日期**：2025-03-02 ｜ **分类**：[流片平台] ｜ **作者/机构**：cnx-software（@cnxsoft）
  - **来源**：https://x.com/cnxsoft/status/1896129932813861154
  - **要点**：“eFabless has closed. No more custom chips for small projects.”
- **日期**：2025-03-19（arXiv；会议为 ICCAD 2024） ｜ **分类**：[Agent+IC] ｜ **作者/机构**：香港科技大学（Shang Liu、Zhiyao Xie 等）
  - **来源**：[Web] https://arxiv.org/abs/2503.15112
  - **要点**：论文 *OpenLLM-RTL: Open Dataset and Benchmark for LLM-Aided Design RTL Generation*：介绍 RTLLM 2.0（扩展到 50 个手工编写的设计，每个提供设计描述、测试用例与正确 RTL）、评估 LLM 生成 RTL 断言能力的 AssertEval（18 个设计），以及含 8 万条指令-代码样本的 RTLCoder-Data，并发布经功能验证的 7 千条高质量样本。
- **日期**：2025-08-04（arXiv v1） ｜ **分类**：[Agent+IC] [模拟/数模混合] ｜ **作者/机构**：香港大学、UT Austin、香港中文大学（Yao Lai、David Z. Pan、Bei Yu、Ping Luo 等）
  - **来源**：[Web] https://arxiv.org/abs/2508.02518
  - **要点**：论文 *AnalogCoder-Pro: Unifying Analog Circuit Generation and Optimization via Multi-modal LLMs*：多模态 LLM 框架，用仿真错误信息与波形图像进行诊断-修复反馈，从目标规格生成电路拓扑并提取参数，再用贝叶斯优化完成器件尺寸设计；在覆盖 13 类电路的基准上成功设计 28 个电路。

##### 日本
- **日期**：2025-03-02 ｜ **分类**：[流片平台] ｜ **作者/机构**：@arutema47
  - **来源**：https://x.com/arutema47/status/1896040703786140120
  - **要点**：日文：“efabless倒産..”
- **日期**：2025-03-02 ｜ **分类**：[流片平台] [个人/社区] ｜ **作者/机构**：@Kanta_107（Kitakyushu）
  - **来源**：https://x.com/Kanta_107/status/1896061528060887488
  - **要点**：“来年度tiny tapeoutしてみようと思ってただけに、残念”（本打算明年参加 TT，很遗憾）。
- **日期**：2025-03-15 ｜ **分类**：[流片平台] ｜ **作者/机构**：@IpceAkitovski
  - **来源**：https://x.com/IpceAkitovski/status/1900580375564533842
  - **要点**：转发大原雄介的评论“急転直下で破綻したeFabless 原因はオープンソース「ただ乗り」問題か”，讨论 Efabless 失败是否与开源“搭便车”问题有关（个人观点）。
- **日期**：2025-04-23 ｜ **分类**：[流片平台] ｜ **作者/机构**：ISHI会（@Ishi_Kai_ASIC）
  - **来源**：https://x.com/Ishi_Kai_ASIC/status/1914939735367410073
  - **要点**：称已故 Efabless 的“後継会社”出现，氛围与 Efabless 几乎一样；价格从 1 万美元涨到 1.5 万美元。（指代对象需结合链接核实）

##### 中国台湾
- **日期**：2025-08-21 ｜ **分类**：[个人/社区] ｜ **作者/机构**：@rajm2016
  - **来源**：https://x.com/rajm2016/status/1958255620127093226
  - **要点**：分享 COSCUP25 上 Matt Venn 的 Tiny Tapeout 演讲视频。

##### 印度尼西亚
- **日期**：2025-12-27 ｜ **分类**：[教育/学术] [模拟/数模混合] ｜ **作者/机构**：Abdillah Aziz（印度尼西亚 ITB，LinkedIn）
  - **来源**：[LinkedIn] https://www.linkedin.com/posts/abdillahaziz_ieee-sscs-pico-chipathon-2025-personal-activity-7410239597269454848-mx_w
  - **要点**：“IEEE SSCS PICO Chipathon 2025: Personal Retrospective”：竞赛 2025 年 6 月开始；约 300 名参与者中约 50 名是印尼人（主要来自 ITB 与 ITS），提案阶段约 40 名印尼人分属 14 支队伍，最终 26 名印尼人、8 支队伍获得流片资格；其 GenYZ 团队用 gLayout 设计面向 EEG 信号的斩波开关阵列仪表放大器（目标 4 通道）。（日期由 LinkedIn activity ID 换算）

##### 印度
- **日期**：2025-09-22（LinkedIn，按 activity ID 换算） ｜ **分类**：[教育/学术] ｜ **作者/机构**：Dr. Shylashree N（RV College of Engineering, Bengaluru，COE-ICAS 协调人）
  - **来源**：[LinkedIn] https://www.linkedin.com/posts/dr-shylashree-n-1a9504148_tinytapeout-semiconductors-vlsi-activity-7375564492128071680-gBsZ
  - **要点**：班加罗尔 RV College of Engineering 电子与通信工程系集成电路与系统卓越中心（COE-ICAS）宣布通过 Tiny Tapeout 完成 17 次流片：Tiny Tapeout SKY 25a（2025）11 个设计（如 Trivium 流密码、SRAM BIST、DMA 控制器、自定义 ALU）；Tiny Tapeout 10（2025）2 个（16 位对数近似浮点乘法器、4 位 SAR ADC）；Tiny Tapeout 8（2024）2 个；Tiny Tapeout 7（2023，2024 年收到开发板）2 个。

##### 韩国
- **日期**：2025-08（硕士论文） ｜ **分类**：[教育/学术] ｜ **作者/机构**：이동준（Lee Dong-jun），한양대학교 공학대학원，指导教师 한재덕
  - **来源**：[Web] https://www.riss.kr/search/detail/DetailView.do?p_mat_type=be54d9b8bc7cdb09&control_no=e185086e47fc12c2ffe0bdc3ef48d419&keyword=
  - **要点**：韩国汉阳大学工学大学院硕士论文《Tiny Tapeout을 활용한 디지털 회로 설계 및 적합성 검증》（Design and Suitability Evaluation of Digital Circuits Using the Tiny Tapeout，2025.8）：用 Tiny Tapeout 设计基于 FSM 的数字电路，完成到流片前一步的全部流程，并用自建自动验证系统与基于 Verilog 的 EDA 验证工具评估；结论是仅用开源工具、不依赖昂贵商业 EDA 也能完成电路设计。

#### 欧洲

##### 西班牙
- **日期**：2025-01-15 ｜ **分类**：[个人/社区] ｜ **作者/机构**：Matt Venn
  - **来源**：[LinkedIn] https://www.linkedin.com/posts/matt-venn_my-open-source-silicon-highlights-of-2024-activity-7285283827281764352-aHEd
  - **要点**：发布视频 “My open source silicon highlights of 2024 and goals for 2025”，回顾 2024 年并给出 2025 年目标与预测；致谢名单包括 OSHWA、Harald Pretl、Tiny Tapeout、Efabless、FOSSi Foundation、YosysHQ、Olof Kindgren、Stefan Wallentowitz、Pat Deegan、Leo Moser、IHP、Hirosh Dabui、Carsten Wulff、ETH Zürich 等。（日期由 LinkedIn activity ID 换算）
- **日期**：2025-03-12 ｜ **分类**：[模拟/数模混合] ｜ **作者/机构**：Matt Venn
  - **来源**：https://x.com/matthewvenn/status/1899850938275570113
  - **要点**：测试 Ricardo Nunes 在 Tiny Tapeout 7 上的 12bit SAR ADC，称 SAR ADC 是很好的数模混合示例：数字部分协调内部 DAC 的二分搜索。
- **日期**：2025-03-25 ｜ **分类**：[个人/社区] ｜ **作者/机构**：Matt Venn
  - **来源**：https://x.com/matthewvenn/status/1904546915175329969
  - **要点**：为 Hackaday Berlin lightning talk 将半导体与音乐结合，介绍 Tiny Tapeout 最新动态。
- **日期**：2025-06-25 ｜ **分类**：[模拟/数模混合] [教育/学术] ｜ **作者/机构**：Matt Venn
  - **来源**：https://x.com/matthewvenn/status/1937854004433694804
  - **要点**：“Hands-on experience is key in learning analog design - but waiting months for a tapeout slows everything down. Peter Kinget built MOSbius, an ‘analog FPGA’ that lets students experiment with real circuits in real time.”

##### 欧洲（Tiny Tapeout 官方）
- **日期**：2025-02-27 ｜ **分类**：[流片平台] ｜ **作者/机构**：Tiny Tapeout（location: EU）
  - **来源**：https://x.com/tinytapeout/status/1895108083489349980
  - **要点**：“Last few days for Tiny Tapeout 10!”，截止时间为 3 月 10 日（周一）21:00 CET。TT10 随后因 Efabless 关停被取消。
- **日期**：2025-11-17 ｜ **分类**：[个人/社区] ｜ **作者/机构**：Tiny Tapeout
  - **来源**：https://x.com/tinytapeout/status/1990430628920074358
  - **要点**：“Our 6th community built #TinyTapeout chip is heading into Low Earth Orbit”，即 SpASICs 太空任务。
- **日期**：2025-06-26 ｜ **分类**：[流片平台] ｜ **作者/机构**：Tiny Tapeout / ChipFoundry
  - **来源**：[Web] https://tinytapeout.com/news/sky130-confirmed/
  - **要点**：“ChipFoundry Sky130 Shuttle Confirmed”：ChipFoundry 9 月的 Sky130 班车（ChipCreate MPW CC2509）确认开跑；Tiny Tapeout 首次允许 4 个 tile 高的设计，并首次同时开放两个班车。
- **日期**：2025-08-01 ｜ **分类**：[流片平台] [PDK] ｜ **作者/机构**：Tiny Tapeout / Tillitis AB
  - **来源**：[Web] https://tinytapeout.com/news/tillitis-globalfoundries/
  - **要点**：“Tillitis AB sponsors GlobalFoundries 180MCU development for Tiny Tapeout”：FSiC 2025 上宣布 Tillitis AB 赞助把 GF180MCU 引入 Tiny Tapeout 生态，分 4 个工作包，前两个已启动（最小可行芯片走通提交流程；数字专用最小可行 Tiny Tapeout 芯片，预计 2025 年 10–11 月经 wafer.space）；wafer.space、IEEE EDS 与 Synopsys 提供支持信。
- **日期**：2025-09-26 ｜ **分类**：[流片平台] ｜ **作者/机构**：Tiny Tapeout
  - **来源**：[Web] https://tinytapeout.com/news/wafer-space-partnership/
  - **要点**：“Wafer.space - new silicon fabrication partner”：Tim Ansell 创立新加坡注册的 wafer.space，填补 Efabless 2025 年初关停后的空缺；$7,000 可获得 1,000 颗成品芯片（裸片或 CoB）；Tiny Tapeout 在 Tillitis 与 Wit 支持下移植 GF180MCU，预计 2026 年年中可订购 GF180 芯片，GF180 上密度约为 SKY130 的一半。

##### 瑞士
- **日期**：2025-02-07 ｜ **分类**：[教育/学术] [PDK] ｜ **作者/机构**：PULP Platform（ETH Zürich & University of Bologna）
  - **来源**：[Web] https://arxiv.org/abs/2502.05090
  - **要点**：论文 *Croc: An End-to-End Open-Source Extensible RISC-V MCU Platform to Democratize Silicon*（RISC-V Summit Europe, Paris 2025），以面向芯片设计民主化与高校教学为目标。
- **日期**：2025-02-10 ｜ **分类**：[教育/学术] ｜ **作者/机构**：PULP Platform
  - **来源**：https://x.com/pulp_platform/status/1888849043662491929
  - **要点**：在 X 发布面向动手教学与创新的可扩展 RISC-V MCU 平台 Croc 及 arXiv 论文（内含 MLEM 芯片）。
- **日期**：2025-02-21 ｜ **分类**：[教育/学术] [EDA] [PDK] ｜ **作者/机构**：PULP Platform（ETH Zürich）
  - **来源**：https://x.com/pulp_platform/status/1892951137407438861
  - **要点**：宣布自 2025 年起，ETH Zürich 动手 IC 设计课程（VLSI2）转向开源流程：开源 EDA + 开源 IP（Croc）+ IHP 开源 PDK，并公开课程资料。
- **日期**：2025-02-24 ｜ **分类**：[EDA] [Agent+IC] ｜ **作者/机构**：PULP Platform
  - **来源**：https://x.com/pulp_platform/status/1894023982736679407
  - **要点**：展示用自研 GDSII 渲染与芯片艺术工具 ArtistIC 生成的 MLEM 275 Gpx 高清版图渲染，借助 DeepSeek 与 ChatGPT 导出为可缩放网页地图。
- **日期**：2025-03-26 ｜ **分类**：[PDK] [个人/社区] ｜ **作者/机构**：PULP Platform（ETH Zürich）
  - **来源**：https://x.com/pulp_platform/status/1904808950010126846
  - **要点**：“Basilisk, our second attempt at using the IHP 130nm Open PDK, has shown first signs of life (Hello World)”。
- **日期**：2025-05-01 ｜ **分类**：[PDK] [EDA] ｜ **作者/机构**：PULP Platform
  - **来源**：https://x.com/pulp_platform/status/1917814959670530058
  - **要点**：Basilisk 启动 Linux 的视频；称其为“end-to-end open-source application class SoC design (open RTL, open EDA, open PDK) manufactured in IHP 130nm”。
- **日期**：2025-05-15 ｜ **分类**：[EDA] [PDK] ｜ **作者/机构**：PULP Platform（ETH Zürich & University of Bologna）
  - **来源**：[Web] https://arxiv.org/abs/2505.10060
  - **要点**：Basilisk 硅片实测论文 *Basilisk: A 34 mm² End-to-End Open-Source 64-bit Linux-Capable RISC-V SoC in 130nm BiCMOS*：34 mm²、2.7 MGE、124 MB/s DRAM 控制器、USB 1.1、视频输出、62 Mb/s 全数字 C2C；改进 Yosys 流程使时序提升 2.3×、面积缩小 1.6×，调优 OpenROAD 缩小芯片面积 12%；实测 1.2V 下 62 MHz、1.64V 下最高 102 MHz。
- **日期**：2025-06-14 ｜ **分类**：[个人/社区] ｜ **作者/机构**：PULP Platform / JKU / IHP
  - **来源**：https://x.com/pulp_platform/status/1933793668965499201
  - **要点**：Frank Gürkaynak 在东京 Open Source Silicon Workshop 卫星活动与 Harald Pretl（JKU Linz）、Frank Vater（IHP）同场交流并分享“End-to-end open-source IC design”演讲。
- **日期**：2025-09-12 ｜ **分类**：[模拟/数模混合] [教育/学术] ｜ **作者/机构**：@wladek60
  - **来源**：https://x.com/wladek60/status/1966531069328457786
  - **要点**：转发印度 FOSSEE 的“eSim Marathon – Circuit Design & Simulation with IHP SG13G2”。
- **日期**：2025-11-24 ｜ **分类**：[教育/学术] [流片平台] ｜ **作者/机构**：PULP Platform
  - **来源**：https://x.com/pulp_platform/status/1992887663016202739
  - **要点**：介绍当年 VLSI 课程的学生芯片 Chiffre（在示例设计 Croc 基础上加入透明 SPI 外设），并注明 “Supported via the FMD-QNC project”，说明德国 FMD-QNC 资助的 IHP 免费流片支撑了 ETH 课程的学生流片。

##### 德国
- **日期**：2025-08-18 ｜ **分类**：[EDA] [教育/学术] ｜ **作者/机构**：PULP Platform / Heidelberg University
  - **来源**：https://x.com/pulp_platform/status/1957375435538305156
  - **要点**：PULP 成员参加 Dirk Koch 在海德堡大学组织的 HeiChips 2025 Summer School，课程介绍了 LibreLane 开源 ASIC 流程。
- **日期**：2025-10-03 ｜ **分类**：[个人/社区] [流片平台] ｜ **作者/机构**：Hirosh Dabui（X 显示名 “asic destroyer”，@splinedrive，Berlin）
  - **来源**：[X] https://x.com/splinedrive/status/1973844238728331575
  - **要点**：“Teardown Session 56: … with @mithro & Moser  ASIC 4 you!”，宣传与 Tim Ansell（mithro）、Leo Moser 一起做的 KianV 拆解/讲解节目。
- **日期**：2025-10-16 ｜ **分类**：[个人/社区] ｜ **作者/机构**：Hirosh Dabui（X 显示名 “asic destroyer”，@splinedrive，Berlin）
  - **来源**：[X] https://x.com/splinedrive/status/1978843374846390359
  - **要点**：回复 @Dingo7852 解释显示名来历：“I got the name after my Linux SoC design destroyed @tinytapeout .”
- **日期**：2025-11-26 ｜ **分类**：[EDA] [个人/社区] ｜ **作者/机构**：Hirosh Dabui（X 显示名 “asic destroyer”）（Berlin）
  - **来源**：[X] https://x.com/splinedrive/status/1993367751361282252
  - **要点**：KianV Linux SoC，提及 @mithro、LibreLane、RISC-V、xv6 与 GF180MCU。

##### 英国
- **日期**：2025（文档版本持续迭代，含 2025–2026 流片） ｜ **分类**：[EDA] [流片平台] ｜ **作者/机构**：FABulous 项目（Dirk Koch / Manchester & Heidelberg）
  - **来源**：[Web] https://fabulous.readthedocs.io/en/latest/
  - **要点**：**FABulous** 开源嵌入式 FPGA（eFPGA）框架：以 CSV 架构定义（fabric.csv）生成完整 eFPGA 阵列并集成 Yosys + nextpnr 综合布局布线与比特流生成流程，支持基于帧的部分动态重配置；已在 TSMC 180nm、SkyWater 130nm、IHP SG13G2、GF180MCU 与 28nm CMOS 上多次硅验证。
- **日期**：2025-03-03 ｜ **分类**：[流片平台] ｜ **作者/机构**：@DJone01（London）
  - **来源**：https://x.com/DJone01/status/1896231692391559393
  - **要点**：转发 Tom's Hardware：“Efabless shuts down, fate of Tiny Tapeout chip production projects unclear”。
- **日期**：2025-11-25 ｜ **分类**：[流片平台] ｜ **作者/机构**：SHaRC（University of Sheffield）
  - **来源**：[LinkedIn] https://www.linkedin.com/posts/sharc-sheffield_tinytapeout-waferspace-opensilicon-activity-7399001434886889472-2LNB
  - **要点**：称已向最新的 Tiny Tapeout GF180MCU 班车提交设计，虽是最后一刻的 hackathon 式冲刺，仍不愿错过 Tiny Tapeout 与 wafer.space 的首个合作班车；项目为 “Aeolus CPU Core + SPI RAM”，署名 James Ashie Kotey、Bowen Shi、Mohammad Eissa。（日期由 LinkedIn activity ID 换算）
- **日期**：2025-12（wafer.space Run 1） ｜ **分类**：[流片平台] [个人/社区] ｜ **作者/机构**：Michael Bell（TinyQV）
  - **来源**：[Web] https://wafer.space/tinytapeouts/ttgf0p2/ws-run1-ttp2/projects/039.html
  - **要点**：个人开源 **TinyQV RISC-V SoC**（4-bit 串行 RV32EC+Zcb+Zicond，配 QSPI RAM/Flash PMOD）使用 **LibreLane 3.0.0.dev45** 登上 Tiny Tapeout GF 0.2 / wafer.space Run 1（GF180MCU），占 3×4 tiles（1076×737 µm，0.793 mm²，24 MHz，平均逻辑单元密度 25k/mm²）。
- **日期**：2025-02-10 ｜ **分类**：[个人/社区] ｜ **作者/机构**：lowRISC（Cambridge, UK）
  - **来源**：https://x.com/lowRISC/status/1888937978635936148
  - **要点**：“@Google has been working with lowRISC & partners to create #OpenTitan, the 1st #opensource silicon RoT. We’re excited they’ve announced that fabrication has started on the 1st production OpenTitan silicon for Chromebooks, with datacenter integrations next!”

##### 跨国组织（FOSSi Foundation）
- **日期**：2025-07-17（页面标注） ｜ **分类**：[EDA] ｜ **作者/机构**：FOSSi Foundation（Mohamed Gaber）
  - **来源**：[Web] https://fossi.foundation/blog/2025-08-17-librelane
  - **要点**：OpenLane 2 于 2022 年在 Efabless 由 Mohamed Gaber、Kareem Farid、Mohamed Shalan 启动，2024 年 2 月软发布；Efabless 关停后更名为 LibreLane，归于 FOSSi Foundation。
- **日期**：2025-08-18 ｜ **分类**：[EDA] ｜ **作者/机构**：Mohamed Gaber（LinkedIn 账号 nnod）
  - **来源**：[LinkedIn] https://www.linkedin.com/posts/nnod_announcing-the-release-of-librelane-activity-7363191001219317761-nwK2
  - **要点**：“Announcing the Release of LibreLane”：称 LibreLane 是 “the community-driven successor to the world's most popular open-source silicon flow”，提到前雇主关停后 6 个月的不确定期；感谢 FOSSi Foundation 同事尤其是 Leo Moser 在 Efabless 关停后协助维护流程，感谢 Efabless 时期的 Mohamed Shalan 与 Kareem Farid，以及 Silimate 的 Ann Wu 与 Akash Levy。所附 FOSSi Foundation 帖称 LibreLane 是 2019 年风靡的 OpenLane ASIC 实现流程的继任者。（日期由 LinkedIn activity ID 换算）
- **日期**：2025-04-06（GitHub 仓库创建） ｜ **分类**：[PDK] [EDA] ｜ **作者/机构**：Mohamed Gaber（donn）/ FOSSi Foundation
  - **来源**：[Web] https://github.com/fossi-foundation/ciel ／ [Web] https://pypi.org/project/ciel/
  - **要点**：Ciel：开源 PDK 版本管理器（“Open-source PDK version manager”），PyPI 描述为面向 open_pdks 格式 PDK 的构建与版本管理工具，作者 Mohamed Gaber，Apache-2.0；其前身为 Efabless 的 Volare（sky130 与 gf180mcu 开源 PDK 的版本管理与构建工具），JKU 的 IIC-OSIC-TOOLS 2025.07 已从 Volare 切换到 Ciel。
- **日期**：2025-05-22 ｜ **分类**：[模拟/数模混合] [Agent+IC] ｜ **作者/机构**：Wladek Grabinski（LinkedIn）
  - **来源**：[LinkedIn] https://www.linkedin.com/posts/wladekgrabinski_36704743685971-activity-7331286248688402432-D_vw
  - **要点**：介绍 GLayout 在模拟版图自动化上的创新：紧凑的文本表示 “strict syntax”；基于 GDSFactory、与 PDK 无关的 Python API；用三步流程把人类语言翻译成版图的 LLM 方法；开源框架与评估基准。转述的研究说明：22B 参数模型完成 70% 的评估任务，44% 的评估通过 DRC 与 LVS。（日期由 LinkedIn activity ID 换算；作者国家未注明，沿用前文将其 LinkedIn 帖归入 FOSSi 小节的做法）

##### 奥地利
- **日期**：2025-01-21 ｜ **分类**：[模拟/数模混合] [教育/学术] ｜ **作者/机构**：@wladek60 / JKU（Jakob Ratschenberger & Harald Pretl）
  - **来源**：https://x.com/wladek60/status/1881390149444993366
  - **要点**：Springer 出版专著 *From Code to Chip: Open-Source Automated Analog Layout Design*（ISBN 978-3-031-68562-0），系统总结开源自动化模拟版图设计方法。
- **日期**：2025-04（流片）/ 2025-07（FSiC 2025 报告） ｜ **分类**：[EDA] [PDK] [流片平台] ｜ **作者/机构**：Leo Moser（TU Graz）
  - **来源**：[Web] https://wiki.f-si.org/index.php?title=Greyhound:_A_RISC-V_SoC_with_tightly_coupled_eFPGA_on_IHP_SG13G2
  - **要点**：发布 **Greyhound**：首个基于 **IHP SG13G2** 130nm BiCMOS 的全开源 RISC-V（OpenHW CV32E40X）+ 紧耦合 **FABulous** eFPGA SoC（784× LUT4+FF、7× SRAM、7× MAC、14× 寄存器堆），eFPGA 可作自定义指令扩展、外设或独立 32-IO FPGA，用户比特流由上游 Yosys + nextpnr 生成；2025 年 4 月经德国公共项目 FMD-QNC（16ME083）资助的 IHP Free MPW 流片。
- **日期**：2025-05-12 ｜ **分类**：[EDA] [教育/学术] ｜ **作者/机构**：@vikramskr
  - **来源**：https://x.com/vikramskr/status/1921735668117684281
  - **要点**：发布开源芯片设计工具搭建教程，以拉取 JKU 的 `iic-osic-tools` Docker 镜像为核心步骤（获 50 赞），体现该容器的社区标准地位。
- **日期**：2025-07-29 ｜ **分类**：[EDA] [模拟/数模混合] [PDK] ｜ **作者/机构**：Harald Pretl（JKU Linz）
  - **来源**：[LinkedIn] https://www.linkedin.com/posts/harald-pretl-4911ba10_github-iic-jkuiic-osic-tools-iic-osic-tools-activity-7355907848087728128-_9yU
  - **要点**：发布 IIC-OSIC-TOOLS 2025.07 Docker 镜像：从 OpenLane(2) 切换至 **LibreLane**（Mohamed Gaber、Leo Moser）、从 Volare 切换至 **Ciel**；重新加入 Hdl21、openEMS、Fault，新增 Kactus2、najaeda、Veryl、Chisel，并引入 Árpád Bűrmen 开发的开源模拟电路仿真器 **VACASK**；仓库说明已覆盖 SKY130/GF180/IHP130/ICS55/TR-1um。（日期由 LinkedIn activity ID 换算）
- **日期**：2025-11 / 2025-12 ｜ **分类**：[模拟/数模混合] [流片平台] ｜ **作者/机构**：JKU Linz（Department for Integrated Circuits）
  - **来源**：[Web] https://github.com/iic-jku/open-source-chip-gallery
  - **要点**：JKU 开源芯片画廊记录其 2025 年末两次开源流片：SkyWater SKY130A 上的 IQ Modulator（Tiny Tapeout `ttsky25b`，2025-11），以及 GF180MCU 上的 4mm×5mm Multi-Project Chip（`wafer.space` Run 1，2025-12）。
- **日期**：2025-12-10 ｜ **分类**：[流片平台] [EDA] ｜ **作者/机构**：Leo Moser（TU Graz）
  - **来源**：[LinkedIn] https://www.linkedin.com/posts/leo-moser_opensource-chip-asic-activity-7404459107300249600-kBQ7
  - **要点**：“Greyhound has arrived!”：宣布其硕士论文设计的 Greyhound 开源芯片（CV32E40X + FABulous eFPGA，用 **LibreLane** 与开源 PDK 实现）已回片，并回到 Graz University of Technology 嵌入式架构与系统组（导师 Tobias Scheipel、Meinhard Kissich，组长 Marcel Baunach）拍摄芯片照片、准备焊接 PCB 点亮。（日期由 LinkedIn activity ID 换算）
- **日期**：2025-12-24 ｜ **分类**：[模拟/数模混合] [流片平台] [教育/学术] ｜ **作者/机构**：Simon Dorrer（JKU Linz）
  - **来源**：[LinkedIn] https://www.linkedin.com/posts/simon-dorrer-47168a189_tetris-stacker-risc-activity-7409332331792019456-jJQw
  - **要点**：称 11–12 月在 Tiny Tapeout 与 wafer.space 的全开源流片上提交了 1 个模拟和 2 个数字设计：Würzburg 大学（Jonathan Hager、Matthias Jung）与 JKU（Simon Dorrer、Harald Pretl）合作实现完全支持 WSPR 的发射机 TinyWhisper（数模混合，130nm SkyWater 开源 PDK）；12 月与 Jonathan 向 wafer.space（GF 180nm 开源 PDK）提交多项目芯片，含 13 个来自学生或研究部门的项目，亮点包括 HTBLA Leonding 的 Tetris、Linzer Technikum 的 Stacker 和用于 TinyWhisper 的 RISC-V CPU；本人还提交了硕士论文中的自适应事件驱动 ADC 数字核心。感谢 Leo Moser 等。（日期由 LinkedIn activity ID 换算）

##### 匈牙利
- **日期**：2025-05-02 ｜ **分类**：[个人/社区] [流片平台] ｜ **作者/机构**：Tiny Tapeout Team 采访 Tibor Herman（布达佩斯技术与经济大学纳米卫星团队）
  - **来源**：[Web] https://tinytapeout.com/news/interview-hunity/
  - **要点**：HUNITY（Hungarian University and Unity）是布达佩斯技术与经济大学建造的 3 单元 PocketQube 卫星；Pat Deegan 设计了把 Tiny Tapeout ASIC 装到 HUNITY 实验载荷板上的 PCB，任何人都可以用 MicroPython 提交在轨实验，结果可通过无线电接收。

##### 丹麦
- **日期**：2025-02-19 ｜ **分类**：[教育/学术] [流片平台] ｜ **作者/机构**：DTU Compute（Martin Schoeberl & Luca Pezzarossa）
  - **来源**：[Web] https://www.compute.dtu.dk/newsarchive/2025/02/great-interest-in-a-four-hour-chip-design-workshop
  - **要点**：2025 年 2 月 15 日，DTU Compute 在丹麦 Lyngby 首次联合 Tiny Tapeout 举办 4 小时动手芯片设计工作坊，吸引 80+ 名学生、IT 从业者与教授参加；Martin Schoeberl 称 Tiny Tapeout 是芯片设计教育的“game changer”。

##### 捷克
- **日期**：2025-06-19 ｜ **分类**：[个人/社区] ｜ **作者/机构**：Pavol Rusnak（SatoshiLabs / Trezor）
  - **来源**：https://x.com/PavolRusnak/status/1935668056493023548
  - **要点**：“Yes, it’s a TROPIC01 chip wafer! Come and talk to the @tropicsquare team at the @satoshilabs booth. @BTCPrague #btcprague”：在 BTC Prague 2025 展示捷克 Tropic Square 的 TROPIC01 安全芯片晶圆。
- **日期**：2025-10-06 ｜ **分类**：[个人/社区] [流片平台] ｜ **作者/机构**：Tropic Square（捷克布拉格）
  - **来源**：[Web] https://tropicsquare.com/news-and-events/tropic01-the-future-proof-secure-element-now-in-full-production-and-available-worldwide
  - **要点**：新闻稿：TROPIC01 进入全面量产并全球供货；称其为本年度早些时候发布、被称为业界首款“open, auditable, and continuously tested secure chip”的安全芯片，团队在六个月内从工程样品推进到量产发货；不同于受 NDA 限制的传统安全芯片，TROPIC01 文档公开。
- **日期**：2025-10-17（GitHub 仓库创建） ｜ **分类**：[个人/社区] ｜ **作者/机构**：tropicsquare/tropic01
  - **来源**：[Web] https://github.com/tropicsquare/tropic01
  - **要点**：TROPIC01 主仓库 README：TROPIC01 是围绕 RISC-V 核与名为 SPECT 的定制密码协处理器构建的可审计安全芯片；“The hardware RTL, firmware source, and security architecture are open for review and audit”；公开内容包括 SystemVerilog RTL（tropic01-rtl）、应用固件、内部 SDK、SPECT 编译器与固件；引导加载程序因与硅 IP 供应商的法律问题暂不能公开。

#### 美洲

##### 美国
- **日期**：2025 ｜ **分类**：[教育/学术] [Agent+IC] [模拟/数模混合] ｜ **作者/机构**：IEEE SSCS Open-Source Ecosystem（SSCS Chipathon 2025）
  - **来源**：[Web] https://github.com/sscs-ose/sscs-chipathon-2025
  - **要点**：**SSCS Chipathon 2025** 以 “Blocks & Bots: An Open Chip Playground augmented with LLMs” 为主题，仓库整合 IIC-OSIC-TOOLS、MOSbius、Digital Building Blocks 与 Analog Automation（gLayout）赛道，推动 LLM 与开源芯片设计竞赛结合。
- **日期**：2025-02-21 ｜ **分类**：[流片平台] ｜ **作者/机构**：Efabless
  - **来源**：https://x.com/efabless/status/1892734347377312030
  - **要点**：关停前不久仍在举办 Chip Chat #5 直播问答（2 月 21 日）。
- **日期**：2025-03-02 ｜ **分类**：[流片平台] ｜ **作者/机构**：Tom's Hardware
  - **来源**：[Web] https://www.tomshardware.com/tech-industry/semiconductors/efabless-shuts-down-fate-of-tiny-tapeout-chip-production-projects-unclear
  - **要点**：Efabless 以融资困难为由关停；TT08 等待封装、TT09 仍在 SkyWater；TT10 暂停；提供退款；与 IHP、GF 洽谈。
- **日期**：2025-03-02 ｜ **分类**：[流片平台] ｜ **作者/机构**：@blip_tm（NYC）
  - **来源**：https://x.com/blip_tm/status/1895886581912969464
  - **要点**：“extremely sad to see efabless shutting down, especially because it affects tinytapeout”。
- **日期**：2025-03-02 ｜ **分类**：[流片平台] ｜ **作者/机构**：Andreas Olofsson（评论区：Tim Edwards）
  - **来源**：[LinkedIn] https://www.linkedin.com/posts/andreasolofsson_chipignite-tinytapeout-activity-7301634865857269761-pg_a
  - **要点**：“Efabless looks to be shutting down.”，感谢多年打造 chipIgnite 与 Tiny Tapeout 技术的团队，并点名感谢 Tim Edwards、Tim Ansell、Uri Shaked、Pat Deegan、Matt Venn、Boris Murmann、Mehdi Saligane 等。Tim Edwards 在评论中称在 Efabless 工作约十二年，并特别提到 Jeff Carr（前 Digital Ocean）发起 SKY130 开源 PDK、说服一家代工厂成为首个开源 PDK 的代工厂。（日期由 LinkedIn activity ID 换算）
- **日期**：2025-09-03 ｜ **分类**：[流片平台] ｜ **作者/机构**：ChipFoundry / GlobeNewswire
  - **来源**：[Web] https://www.globenewswire.com/news-release/2025/09/03/3143962/0/en/chipfoundry-acquires-efabless-assets-to-propel-custom-silicon-innovation.html
  - **要点**：ChipFoundry（Umbralogic Technologies LLC，San Carlos）收购 Efabless IP 与技术资产，含 15 项授权专利与 3 项申请中专利；CEO Jeff DiCorpo；计划 2025 年 9 月与 11 月班车。
- **日期**：2025-09-29 ｜ **分类**：[流片平台] [个人/社区] ｜ **作者/机构**：John McMaster（@i2cjak）/ American Embedded
  - **来源**：https://x.com/i2cjak/status/1972387050952552608
  - **要点**：宣布首届“tiny tpot”，与 Avi Brown、Adam Taylor 一起为 11 月班车提供 8 个全额赞助名额（模拟或数字），面向负担不起投稿费的人。
- **日期**：2025-12-02 ｜ **分类**：[流片平台] ｜ **作者/机构**：ChipFoundry（LinkedIn 公司页）
  - **来源**：[LinkedIn] https://www.linkedin.com/posts/chipfoundry_chipignite-semiconductor-tapeout-activity-7401491798948536320-pngS
  - **要点**：宣布根据反馈与需求更新 2026 年 chipIgnite 班车时间表：原定 4 月 7 日与 6 月 6 日的名额合并为 2026 年 5 月 13 日；列出 5 月 13 日（Q2）、9 月 16 日（Q3），12 月（Q4）待定、预计 8 月前公布细节。（日期由 LinkedIn activity ID 换算）
- **日期**：2025-12-04 ｜ **分类**：[EDA] ｜ **作者/机构**：Breaking Taps
  - **来源**：https://x.com/BreakingTaps/status/1996591026098798978
  - **要点**：芯片用 Spade HDL 编写，转译为 SystemVerilog 后交给 LibreLane 流程生成版图：“All open source!”
- **日期**：2025-12-31 ｜ **分类**：[EDA] [教育/学术] ｜ **作者/机构**：nanoHUB（Purdue University）
  - **来源**：https://x.com/nanoHUBnews/status/2006092928993595881
  - **要点**：将 LibreLane 引入 nanoHUB 的 Chipshub 平台，称其为模块化开源 ASIC 设计基础设施，提供云端可访问的 RTL-to-GDS 流程。
- **日期**：2025-12-18（LinkedIn，按 activity ID 换算） ｜ **分类**：[流片平台] ｜ **作者/机构**：ChipFoundry（LinkedIn 公司页）
  - **来源**：[LinkedIn] https://www.linkedin.com/posts/chipfoundry_semiconductors-chipdesign-asic-activity-7407107844509982720-e5vz
  - **要点**：“ChipFoundry 2025 Year in Review”：自 5 月开始运营以来，下半年两个班车共完成 57 次成功流片（tapeouts），支持 553 个 TinyTapeout 设计；推出 chipIgnite SoC Builder（借助 NativeChips.ai 自动集成外设）、基于 FPGA 测试的 ChipDiscover，以及开源硬件流程中的 ReRAM 与商业级 SRAM 支持。

##### 加拿大
- **日期**：2025-03-03 ｜ **分类**：[PDK] ｜ **作者/机构**：@k1thR95（Vancouver）
  - **来源**：https://x.com/k1thR95/status/1896431383754731910
  - **要点**：Efabless 关停后开始学习 IHP SG13G2 开源 PDK，称其“potential replacement for SKY130”。

##### 墨西哥
- **日期**：2025-03-04 ｜ **分类**：[流片平台] ｜ **作者/机构**：@dsp8bit（Guadalajara）
  - **来源**：https://x.com/dsp8bit/status/1896719164158673283
  - **要点**：“This is so sad!!!” 回应 Efabless 关停，显示拉美社区的关注。

##### 危地马拉
- **日期**：2025-07-07~11 ｜ **分类**：[教育/学术] ｜ **作者/机构**：Universidad Galileo（危地马拉）
  - **来源**：[Web] https://www.galileo.edu/fisicc/historias-de-exito/ladib-ugalileo-co-organiza-bootcamp-internacional-acerca-de-diseno-circuitos-integrados/
  - **要点**：2025 年 7 月 7–11 日，Universidad Galileo 主办 LATAM Digital IC Design Bootcamp（LADIB），与圣卡洛斯大学（USAC）合办、IEEE 危地马拉分会支持；内容涵盖 CMOS 基础、逻辑综合、布局布线与时序分析，最终实践环节设计的电路“甚至可能在未来的 Tiny Tapeout 批次中制造”；讲师包括智利的 Víctor Grimblatt 与厄瓜多尔 USFQ 的 Ariana Musello。

#### 大洋洲

##### 新西兰
- **日期**：2025-07-05 ｜ **分类**：[个人/社区] ｜ **作者/机构**：@anoidkiwi（New Zealand）
  - **来源**：https://x.com/anoidkiwi/status/1941226464537608439
  - **要点**：称赞 Tiny Tapeout：“Tiny Tapeout is the duck nutz 😁👍 totally awesome.”

##### 澳大利亚 / 新加坡（wafer.space）
- **日期**：2025（Efabless 倒闭后） ｜ **分类**：[流片平台] ｜ **作者/机构**：wafer.space（Tim 'mithro' Ansell）
  - **来源**：[Web] https://wafer.space/about
  - **要点**：wafer.space 由 Tim 'mithro' Ansell 创立；页面称在 Efabless 2025 年倒闭后，他看到重建信任、扩大机会的迫切需要，于是建立透明、面向社区的硅拼片服务。公司页面地址为新加坡 143 Cecil Street。
- **日期**：2025-10-02 ｜ **分类**：[流片平台] ｜ **作者/机构**：wafer.space（Tim Ansell）
  - **来源**：[Web] https://wafer.space/news/gf180mcu-run1-live
  - **要点**：“GF180MCU Run 1 is Live!”：wafer.space 首个 GF180MCU Run 1 在 Crowd Supply 上线；$7k 获得 1,000 颗 die（约 $7/颗），约 20mm²；11 月 28 日为购买 slot 最后一天，12 月 3 日 GDS 提交截止，目标 2026 年 3 月 15 日向客户发货。
- **日期**：2025-11-14 ｜ **分类**：[个人/社区] ｜ **作者/机构**：wafer.space / Tholin（Avalon Semiconductors）
  - **来源**：[Web] https://wafer.space/news/tholin-feature
  - **要点**：wafer.space 介绍首轮班车项目：Tholin 用开源工具重新实现并扩展历史上的 Signetics 2650 微处理器（AS2650 与 AS2650-2），这些芯片已设计、仿真、流片，并通过自制测试板和固件重新运行；AS2650-2 使用面向 GF180MCU 的自定义标准单元库。
- **日期**：2025-11-25（LinkedIn，按 activity ID 换算） ｜ **分类**：[流片平台] ｜ **作者/机构**：wafer.space（LinkedIn 公司页）
  - **来源**：[LinkedIn] https://www.linkedin.com/posts/waferspacesg_tiny-tapeout-and-waferspace-better-together-activity-7398967558357319681-Slno
  - **要点**：“Tiny Tapeout and wafer.space - better together!”：wafer.space 与 Tiny Tapeout 合作，把 Tiny Tapeout 基础设施移植到 GF180MCU；谢菲尔德大学 SHaRC 在评论中表示已向该班车提交自己的设计。

#### 非洲
- 本年度未检索到可核实的非洲条目。LibreLane/OpenLane 2 的核心开发者 Mohamed Shalan 来自埃及，见 FOSSi LibreLane 公告。

### 2026 年

#### 亚洲

##### 中国
- **日期**：2026-05-26 ｜ **分类**：[PDK] [流片平台] ｜ **作者/机构**：ECOS 团队（@openecos）
  - **来源**：https://x.com/openecos/status/2059202904884744282
  - **要点**：宣布成功流片并点亮“the world’s first fully open-source 55nm RISC-V processor chip”，全部基于开源 EDA、IP、SoC 与 PDK（ICsprout 55nm）。
- **日期**：2026-05-27 ｜ **分类**：[流片平台] [教育/学术] ｜ **作者/机构**：ECOS 团队
  - **来源**：https://x.com/openecos/status/2059598128500920524
  - **要点**：2025 年 9 月开放首批流片申请，2026 年 1 月向 ICsprout 提交 GDSII；该批次包括 26 个 OSOC 核、4 款数字芯片、2 款模拟芯片及若干 PLL/SRAM 测试芯片。
- **日期**：2026-05-28 ｜ **分类**：[EDA] ｜ **作者/机构**：ECOS 团队
  - **来源**：https://x.com/openecos/status/2059817712399073536
  - **要点**：ECOS Studio 是基于开源 EDA、IP 与 PDK（ICsprout 55nm）的芯片设计 IDE，支持 RTL 到 GDS 全流程。
- **日期**：2026-05-29 ｜ **分类**：[流片平台] ｜ **作者/机构**：ECOS 团队
  - **来源**：https://x.com/openecos/status/2060258074129207503
  - **要点**：自 2025 年 12 月班车以来收到大量来自全球学生、研究者与爱好者的低成本流片请求；2026 年起计划至少每半年组织一次班车。
- **日期**：2026-06-16 ｜ **分类**：[教育/学术] ｜ **作者/机构**：ECOS 团队 / 一生一芯
  - **来源**：https://x.com/openecos/status/2066769064425632098
  - **要点**：在 ETH Zürich 主办的 EFCL Winter School 2026 上，4 位“一生一芯”助教向欧洲学者介绍 ECOS 首颗 55nm 全开源芯片，并向 PULP Platform 与 Tiny Tapeout 展示开发板。
- **日期**：2026-06-16 ｜ **分类**：[个人/社区] ｜ **作者/机构**：ECOS 团队
  - **来源**：https://x.com/openecos/status/2066775167423176877
  - **要点**：2026 年 3 月参加第二届 Pakistan Semiconductor Summit，首次展示由 55nm 全开源芯片驱动的“XiaoXin”Mambo 机器人。
- **日期**：2026-09-04 ｜ **分类**：[PDK] [模拟/数模混合] ｜ **作者/机构**：ECOS 团队
  - **来源**：https://x.com/openecos/status/2095892765959934045
  - **要点**：ICsprout 55nm 开源 PDK 的 SRAM 与 PLL IP 上线：SRAM 为同步高密度单端口、最大 640 Kib，不提供 GDS，仅在 SoC 级做过硅验证；PLL 输入 5–40 MHz、输出 0.5–1.2 GHz，已硅验证。
- **日期**：2026-09-15 ｜ **分类**：[流片平台] ｜ **作者/机构**：ECOS 团队
  - **来源**：https://x.com/openecos/status/2099782333184532521
  - **要点**：ECOS-ICS55-2610 免费流片投稿截止、项目评审中；下一次 ICS55 班车征集计划中；MPC（Multi Project Chip）有望把未来流片成本降至几百元人民币。
- **日期**：2026-09-22 ｜ **分类**：[流片平台] ｜ **作者/机构**：ECOS 团队
  - **来源**：https://x.com/openecos/status/2102398250636722543
  - **要点**：首轮开源 55nm 班车的多颗芯片成功 bring-up，覆盖 RISC-V SoC、存储、PLL 与 AI 加速器，验证了开源 EDA + IP + PDK 流程。
- **日期**：2026-09-22 ｜ **分类**：[PDK] ｜ **作者/机构**：ECOS 团队
  - **来源**：https://x.com/openecos/status/2102400618912780757
  - **要点**：ECOS Factory 为 ICsprout 55nm 建设硅验证 IP 库：自称“the world's first SRAM Compiler for an open-source 55nm process”、在线 ROM Compiler 与开源 PLL。
- **日期**：2026-09-22 ｜ **分类**：[流片平台] [教育/学术] ｜ **作者/机构**：ECOS
  - **来源**：[Web] https://openecos.com/en/news/20260922_1st_55nm_tapeout_results
  - **要点**：首轮开源流片结果：YSYX-8-C1 集成 4 个一生一芯处理器核与 1 个共享 SoC，C2、C3 各集成 13 个一生一芯处理器核与 1 个共享 SoC；验证用核为流水线架构、支持 RV32E、带 cache；ECOS T1 首次成功验证 PLL 倍频与分频。
- **日期**：2026-10-27 ｜ **分类**：[个人/社区] ｜ **作者/机构**：Matt Venn
  - **来源**：https://x.com/matthewvenn/status/2115067787395706972
  - **要点**：询问深圳的 FPGA/ASIC/硬件爱好者是否参加首届开源芯片 meetup。
- **日期**：2026-12-06 ｜ **分类**：[Agent+IC] [EDA] ｜ **作者/机构**：@CommunismHaruh1（简介为中文大学生，location 未标注）
  - **来源**：https://x.com/CommunismHaruh1/status/2129253636798894195
  - **要点**：介绍面向 Codex 与 Claude Code 的开源 RTL-to-GDSII skills 项目 R2GSkills：Yosys 综合，OpenROAD 布局布线与 CTS/时序分析，KLayout 物理验证，以及 DRC、LVS、寄生抽取，直到 GDSII；并强调验证失败后的反馈循环。（♥177）
- **日期**：2026-12-07 ｜ **分类**：[Agent+IC] [EDA] ｜ **作者/机构**：@TommyLin777（中文社区，资料未标注地点）
  - **来源**：[X] https://x.com/TommyLin777/status/2129844610033647948
  - **要点**：介绍开源项目 **KlayoutClaw**（KLayout MCP 服务，本地 8765 端口，可直接接入 Claude Code / Codex），支持在 KLayout 中自然语言新建版图、画图形、自动布线、截图供 AI 自查及版本回退。
- **日期**：2026-12-09 ｜ **分类**：[个人/社区] ｜ **作者/机构**：ECOS 团队 / Outerfab
  - **来源**：https://x.com/openecos/status/2130562526501028017
  - **要点**：Outerfab 于 2026-11-11 主办深圳首届 Open Source Silicon Meetup，60+ 人报名，内容涉及 Tiny Tapeout 与 ECOS Open Silicon，话题包括共享流片、芯片设计与打线。
- **日期**：2026-12-12 ｜ **分类**：[个人/社区] ｜ **作者/机构**：ECOS 团队
  - **来源**：https://x.com/openecos/status/2131753989071142937
  - **要点**：ECOS Open Silicon 将于 2026-12-12~13 首次参加深圳 Maker Faire（展位 I10）。
- **日期**：2026-12-19 ｜ **分类**：[Agent+IC] [模拟/数模混合] [EDA] ｜ **作者/机构**：@CommunismHaruh1（中文社区，资料未标注地点）
  - **来源**：[X] https://x.com/CommunismHaruh1/status/2133962903946776609
  - **要点**：介绍 GitHub 开源项目 **Agent-Based IC Flow**（ic-eda-flow），为 Codex 内置 13 个 IC/EDA 专项 Agent Skill，覆盖 ngspice 晶体管级仿真、Verilog-A、gm/ID、SAR ADC、StrongArm 比较器、LDO、Verilator、Magic 版图提取与 OpenROAD 物理设计（获 181 赞）。
- **日期**：2026-12-21（arXiv 提交） ｜ **分类**：[Agent+IC] [EDA] ｜ **作者/机构**：南京大学等（Ming Chen、Chengrui Gao、Rong-Xi Tan、Peng Xie、Ke Xue、Chao Qian 等）
  - **来源**：[Web] https://arxiv.org/abs/2612.35488
  - **要点**：论文 *LLM Agents Can Beat Commercial EDA Tool from Scratch*：仅凭 PPA 与验证反馈，LLM agent（GPT-6.3-Astra）从零为 45nm 与 7nm 的 7 个 RISC-V 设计各编写一套 C++ 布局布线工具（不依赖现有 EDA 引擎），在全部 14 个用例上实现 0 DRC/DRV、5 项 PPA 指标均优于 OpenROAD 与主流商业流程，setup 时序满足率 12/14（商业流程 10/14）。
- **日期**：2026-12-22 ｜ **分类**：[Agent+IC] [模拟/数模混合] ｜ **作者/机构**：Pandaily（@thePandaily，Beijing）
  - **来源**：https://x.com/thePandaily/status/2135275892742255041
  - **要点**：转述 MiniMax Analog Design Bench（帖中称 ICLR 2027；50 个 SKY130+ngspice 任务，2 小时上限）的跨模型 Pass@1：GPT-6.2-Astra 100%，Claude Opus 5.5 97.3%，开源 MiniMax M4 88.7%，Kimi K3.1 Pro 88.0%，DeepSeek-V4.1-Flash 80.0%。数字为该帖转述，写作时宜对照原始基准。
- **日期**：2026-12-23 ｜ **分类**：[Agent+IC] [EDA] ｜ **作者/机构**：@omeganyanya（location: Master's Lap，国家未确认）
  - **来源**：[X] https://x.com/omeganyanya/status/2135411859364737140
  - **要点**：对 arXiv:2612.35488 做详尽技术复核：指出 setup slack 改进与“自建小代码库秒级重跑”胜过“在庞大 OpenROAD 上改 Tcl”的启示，但也指出多处面积/功耗胜幅极小、仅测典型角（typical corner）与学术 PDK、仍依赖商业 signoff 工具充当裁判等局限。
- **日期**：2026-12-17 ｜ **分类**：[EDA] [个人/社区] ｜ **作者/机构**：@shinonome_tk
  - **来源**：https://x.com/shinonome_tk/status/2133438839343468791
  - **要点**：中文回复：“现在小孩基本都是LibreLane + Verilator + cocotb做仿真之后使用FPGA，零花钱多的才会跟人拼车去流片。”反映 LibreLane、Verilator 与 cocotb 已成为中文社区青少年硬件爱好者的常用组合。

##### 中国台湾
- **日期**：2026-12-18 ｜ **分类**：[模拟/数模混合] [EDA] [个人/社区] ｜ **作者/机构**：Chang Wei 昌维（@changwei1006，Taipei）
  - **来源**：https://x.com/changwei1006/status/2133949371423293508
  - **要点**：用完全开源的 EDA 与 PDK 跑通 full custom 流程：在 SkyWater SKY130A 上设计反相器；xschem 画原理图并导出网表做 LVS，ngspice 仿真，Magic 画版图并导出 GDSII。（♥272）
- **日期**：2026-12-24 ｜ **分类**：[模拟/数模混合] [个人/社区] ｜ **作者/机构**：@mosfetism（Huda et al.，Taiwan Tech 硕士生，时域 ADC 研究）
  - **来源**：https://x.com/mosfetism/status/2135770649318854829
  - **要点**：回复帖（印尼语）：“vibe 5Msps 12 bit SAR ADC sudah tapeout di waferspace run 3 seminggu yang lalu”，即用 AI 辅助（vibe）设计的 5 Msps 12 位 SAR ADC 一周前已在 wafer.space Run 3 流片；附工具仓库 github.com/mthudaa/mg。

##### 日本
- **日期**：2026-10-16 ｜ **分类**：[流片平台] [PDK] ｜ **作者/机构**：一般社団法人 OpenSUSI
  - **来源**：[Web] https://prtimes.jp/main/html/rd/p/000000014.000182004.html
  - **要点**：OpenSUSI-MPW 于 2026 年 6 月开始，9 月 18 日结束第一轮募集，企业、大学、高专、高校与个人共申请 49 个 slot；工艺为东海理化 1µm CMOS/2 层金属；芯片 2.5×2.5 mm；价格 20 万日元（不含税，含 5 个 16-pin DIP）；2025 年 10 月宣布 PDK 开放；芯片预计 2027 年 2 月左右交付。
- **日期**：2026-11-11 ｜ **分类**：[流片平台] ｜ **作者/机构**：@wladek60
  - **来源**：https://x.com/wladek60/status/2120447727951581279
  - **要点**：转发“First OpenSUSI MPW. The manufactured chips are scheduled to be delivered to users around February 2027”。
- **日期**：2026-11-27 ｜ **分类**：[个人/社区] ｜ **作者/机构**：岡村淳一（@jun1okamura，OpenSUSI）
  - **来源**：https://x.com/jun1okamura/status/2126100978810470666
  - **要点**：OpenSUSI 将与 RISE-A 共同举办第二届国际活动“Open Source Silicon Workshop in Tokyo 2027”。
- **日期**：2026-11-30 ｜ **分类**：[个人/社区] ｜ **作者/机构**：@tks
  - **来源**：https://x.com/tks/status/2127353903742345597
  - **要点**：在 JST 网站介绍 ECOS 的工作与中国开源半导体活动：“中国ECOSプロジェクトの挑戦―オープンソース半導体設計と学生による55nmチップ製造”。
- **日期**：2026-12-03 ｜ **分类**：[Agent+IC] [模拟/数模混合] ｜ **作者/机构**：@arutema47
  - **来源**：https://x.com/arutema47/status/2128351791255581022
  - **要点**：发布 TSUMIKI 预印本：用本地开源权重 27B 模型、Python 版图 API 和仅基于 GDS 的验证器（Magic/KLayout/Netgen/ngspice）做模拟 IC 版图；称版图接近 gpt-6.1-terra，并可扩展到 16nm FinFET。（作者 location 为 “EE/CS”，简介为日文，国家未完全确认，暂归日本。）
- **日期**：2026-12-04 ｜ **分类**：[教育/学术] [Agent+IC] ｜ **作者/机构**：ISHI会（@Ishi_Kai_ASIC）
  - **来源**：https://x.com/Ishi_Kai_ASIC/status/2128760360832553460
  - **要点**：祝贺 @Penguininin_ 获得 Code-a-Chip Award：称其夏天刚开始尝试半导体设计，并在 AI 辅助下完成，获得 IEEE SSCS 的奖项。
- **日期**：2026-12-06 ｜ **分类**：[EDA] [PDK] ｜ **作者/机构**：@Penguininin_
  - **来源**：https://x.com/Penguininin_/status/2129556829177061824
  - **要点**：获 IEEE SSCS Code-a-Chip Winner，将在 ISSCC 2027 做海报展示；内容为三值逻辑版 HDL→GDS 流程，使用日本开源 PDK「OpenSUSI TR-1um」。
- **日期**：2026-12-07 ｜ **分类**：[教育/学术] [PDK] ｜ **作者/机构**：岡村淳一（OpenSUSI）
  - **来源**：https://x.com/jun1okamura/status/2129812765724586211
  - **要点**：日本高专学生 Okazaki 使用 TR-1um OpenPDK 与 OpenSUSI-MPW 平台，在 ISSCC 2027 “Code-a-Chip” 设计竞赛中获奖。
- **日期**：2026-12-11 ｜ **分类**：[EDA] [个人/社区] ｜ **作者/机构**：ISHI会（@Ishi_Kai_ASIC）
  - **来源**：https://x.com/Ishi_Kai_ASIC/status/2131059903049683272
  - **要点**：开源半导体 Advent Calendar 第 11 天：ほうた氏的文章 “KLayoutでシリコンフォトニクス設計環境を作ってみた！ — PCellと光導波路Router”。
- **日期**：2026-12-17 ｜ **分类**：[Agent+IC] [模拟/数模混合] ｜ **作者/机构**：blueqat（@blueqat_os，Tokyo）
  - **来源**：https://x.com/blueqat_os/status/2133407942053638475
  - **要点**：“With AI agents and an open PDK, we designed a 130nm cryo-CMOS qubit control chip ready for tape-out.”
- **日期**：2026-12-18 ｜ **分类**：[Agent+IC] ｜ **作者/机构**：ISHI会（@Ishi_Kai_ASIC）
  - **来源**：https://x.com/Ishi_Kai_ASIC/status/2133675649890230689
  - **要点**：开源半导体 Advent Calendar 第 14 天文章“Vibe Tapeoutで分かったこと”，讨论 AI 参与半导体设计的实践。
- **日期**：2026-12-21 ｜ **分类**：[个人/社区] [教育/学术] ｜ **作者/机构**：テクイベ（@tekuibe）
  - **来源**：https://x.com/tekuibe/status/2134982232066720133
  - **要点**：预告 “Open Source Silicon Workshop in Tokyo 2027”：2027-01-29 在 RISE GATE NIHONBASHI，配合 ASP-DAC 2027，日美欧开源硅相关人士演讲，议题包括 Chipathon、开源 EDA 与 Google Toolchains。
- **日期**：2026-12-22 ｜ **分类**：[Agent+IC] [流片平台] ｜ **作者/机构**：岡村淳一（OpenSUSI）
  - **来源**：https://x.com/jun1okamura/status/2135153724259700973
  - **要点**：发布文章“AI-Assisted Semiconductor Design Platform”，介绍计划作为 OpenSUSI-MPW 班车服务一部分推出的平台：“From specification to GDSII”。
- **日期**：2026-11-02 ｜ **分类**：[EDA] [PDK] ｜ **作者/机构**：@regymm0（Tokyo）
  - **来源**：https://x.com/regymm0/status/2117154301617537267
  - **要点**：“another GDS! Targeting ICSprout 55 nm. This is with Cadence tool stack.”：指出版图右上角两个硬核是 32-bit×8 的 OpenRAM 与全数字 PLL，显示 OpenRAM 也被用于 ICS55 目标设计（后端为商业工具）。
- **日期**：2026-12-09 ｜ **分类**：[流片平台] [个人/社区] ｜ **作者/机构**：ISHI会（@Ishi_Kai_ASIC）
  - **来源**：https://x.com/Ishi_Kai_ASIC/status/2130554698176581998
  - **要点**：“#waferspace RUN2のチップが届きました！”：wafer.space Run 2 芯片到货，自制 breakout 板同时到手，计划作为 Advent Calendar 内容发布动作确认速报；链接指向 ISHI会 GF180 班车页面。
- **日期**：2026-12-15 ｜ **分类**：[教育/学术] [流片平台] ｜ **作者/机构**：ISHI会（@Ishi_Kai_ASIC）
  - **来源**：https://x.com/Ishi_Kai_ASIC/status/2132768037313114486
  - **要点**：“#waferspace RUN3へのRISC-V Day Tokyo 2026 Autumn の CMOSインバータ設計と半導体チップ製作ワークショップのチップの投稿が完了しました！”：RISC-V Day Tokyo 2026 秋季 CMOS 反相器设计与芯片制作工作坊的芯片已提交至 wafer.space Run 3。

##### 印度
- **日期**：2026 ｜ **分类**：[流片平台] [PDK] [模拟/数模混合] ｜ **作者/机构**：eChipHub–SCL
  - **来源**：[Web] https://verify.echiphub.in/faq
  - **要点**：eChipHub–SCL MPW Shuttle 支持在 SCL Mohali 使用 1.2 µm 与 0.8 µm 工艺制造；数字与模拟设计均可提交；当前投稿与制造免费，含封装与寄送；支持 SCL 1.2 µm 与 0.8 µm 开源 PDK。页面未标注启动日期。
- **日期**：2026-04-03 ｜ **分类**：[EDA] [个人/社区] ｜ **作者/机构**：@ssamarth27（Bangalore）
  - **来源**：https://x.com/ssamarth27/status/2039992294150205557
  - **要点**：用 OpenLane 2 在 SKY130 上把 UART 收发器做到 GDS：515 个标准单元、49.3% 利用率、0 DRC、0 LVS、50MHz 下 13.99ns slack。
- **日期**：2026-12-06 ｜ **分类**：[流片平台] ｜ **作者/机构**：ISHI会（日本）
  - **来源**：https://x.com/Ishi_Kai_ASIC/status/2129573768880402722
  - **要点**：介绍印度开源半导体班车“eChipHub–SCL MPW Shuttle”，1.2µm 与 0.8µm CMOS，支持数字与模拟；并称主要国家的班车已基本齐备，“現在の参戦国：米国・ドイツ・日本・中国・インド”。
- **日期**：2026（芯片画廊标注） ｜ **分类**：[教育/学术] [模拟/数模混合] ｜ **作者/机构**：IIT Delhi INTRINSIC Lab（Santhosh Sivasubramani）
  - **来源**：[Web] https://web.iitd.ac.in/~ssivasub/chip-design.html
  - **要点**：IIT Delhi INTRINSIC Lab 的开源神经形态硅画廊：首套数模混合模块（PVT 检测、随机 LIF 推理、片上 STDP 学习、交叉开关编程）通过 Tiny Tapeout 在 SkyWater SKY130 开源工艺上流片，全部采用全开源设计流程；后续计划 GF26A（6 tiles）与 GF26B（12 tiles）GlobalFoundries 班车。
- **日期**：2026-10-31 ｜ **分类**：[教育/学术] [流片平台] ｜ **作者/机构**：IRIS, NITK Surathkal（学生硬件团队）
  - **来源**：https://x.com/irisnitk/status/2116201463429115976
  - **要点**：“NetStream placed 3rd in the Silicon to Systems Contest & won a fully sponsored tapeout by Chipfoundry!”：NITK Surathkal 的 Labs Hardware Team 以 NetStream 获 Silicon to Systems 竞赛第三名，并赢得 ChipFoundry 全额赞助的流片；链接仓库 adulu-bang/NetStream-Caravel。

##### 新加坡
- **日期**：2026-08-01 ｜ **分类**：[流片平台] ｜ **作者/机构**：wafer.space（Tim 'mithro' Ansell）
  - **来源**：[Web] https://wafer.space/news/run3-announcement
  - **要点**：GF180MCU Run 3 开放：新增 0.5×0.5 quarter slot（4.9 mm²），1,000 dies 低至 $2,000（$2/die）；购买截止 2026-12-09，GDS 截止 2026-12-16，2027 年 Q2 发货。页面地址为新加坡。
- **日期**：2026-11-28 ｜ **分类**：[教育/学术] ｜ **作者/机构**：@nikhilrdev（Singapore）
  - **来源**：https://x.com/nikhilrdev/status/2126659564099756282
  - **要点**：参加 ArtScience Museum 的 Tiny Tapeout 工作坊，Pat Deegan 授课；感谢 Pat、Tiny Tapeout、Open Silicon SG 与 Vensa。
- **日期**：2026-12-04 ｜ **分类**：[模拟/数模混合] [流片平台] [个人/社区] ｜ **作者/机构**：@jackietanyen（Singapore）
  - **来源**：[X] https://x.com/jackietanyen/status/2128738274202259922
  - **要点**：在新加坡 Sanctuary as Care（In the Ether 3.0）与 @audreyt、@bunniestudios、Pat Deegan 同台发言：针对脑机接口动辄 $2k–$50k 的成本，先以约 $500 重做开源 EEG 板，再为 Tiny Tapeout 设计个人开源 EEG 放大器芯片。
- **日期**：2026-12-09 ｜ **分类**：[Agent+IC] [个人/社区] ｜ **作者/机构**：@nikhilrdev
  - **来源**：https://x.com/nikhilrdev/status/2130621418941579751
  - **要点**：用 AI 助手提醒工作坊报名，并称已将自己的 smolcpu 提交到 Tiny Tapeout 班车。
- **日期**：2026-12-22 ｜ **分类**：[教育/学术] [个人/社区] ｜ **作者/机构**：Tiny Tapeout
  - **来源**：https://x.com/tinytapeout/status/2135314405780771105
  - **要点**：在新加坡 ArtScience Museum 举办 9 场 “Make Your Own Chip” 工作坊，约 400 名参与者，包括工程师、家庭、教师、青少年和儿童。
- **日期**：2026-12-22 ｜ **分类**：[Agent+IC] ｜ **作者/机构**：@nikhilrdev
  - **来源**：https://x.com/nikhilrdev/status/2135371316794724615
  - **要点**：发布 TapeLoop：“a chip design agent for Tiny Tapeout that takes you from initial concept to a shuttle-ready design”，运行在终端中，基于 Pi agent harness，可接入任意模型。
- **日期**：2026-12-22 ｜ **分类**：[教育/学术] [流片平台] ｜ **作者/机构**：Pat Deegan（@PsychogenicTech）
  - **来源**：[X] https://x.com/PsychogenicTech/status/2135367738193244610
  - **要点**：结束在新加坡为期三周的 Tiny Tapeout 线下工作坊教学，感谢 Tiny Tapeout、Vensa 及所有在新加坡参与制作芯片的协助者与学员。

##### 韩国
- **日期**：2026-11-17 ｜ **分类**：[EDA] ｜ **作者/机构**：VLSI Korea（编辑 Chase Na）
  - **来源**：[Web] https://www.vlsi.kr/en/open-source-eda-signoff-gap-en/
  - **要点**：韩国半导体媒体 VLSI Korea 分析文章 “Can Open-Source EDA Reach Tapeout? Why Sign-Off Still Runs on Commercial Tools”：结论是开源 EDA 已经能走到流片，但仍止步于 signoff；文中梳理 SKY130（2020）、GF180MCU（2022）等开源 PDK，以及 OpenROAD 报告的 600 多次流片。

##### 巴基斯坦
- **日期**：2026-12-23 ｜ **分类**：[个人/社区] [EDA] ｜ **作者/机构**：@Amaar_Ali12（Pakistan）
  - **来源**：https://x.com/Amaar_Ali12/status/2135659217025466406
  - **要点**：回复帖列出全开源流程：“RTL: SystemVerilog in VS Code (WSL/Ubuntu). Sim: Icarus Verilog + GTKWave. … P&R: Yosys → SKY130 stdcells → OpenLane 2 (OpenROAD, Magic, netgen, KLayout, OpenSTA) → GDSII. All open-source — no commercial EDA.”

##### 斯里兰卡
- **日期**：2026-07-10（arXiv，UTC+8）/ 2026-09-27（LinkedIn） ｜ **分类**：[模拟/数模混合] [教育/学术] ｜ **作者/机构**：Manimohan Thiriloganathan 等（UNIC-CASS 项目团队；PI Kithmin Wickremasinghe）
  - **来源**：[LinkedIn] https://www.linkedin.com/posts/tmanimohan_icdesign-rfic-cmos-activity-7509967111998439424-ImY4 ／ [Web] https://arxiv.org/abs/2607.08852
  - **要点**：LinkedIn：团队向 IEEE CASS 的 UNIC-CASS Program 2025 提交流片，设计为 2.4 GHz Type-II ΔΣ 分数分频 PLL，配 Type-IV 交叉耦合 LC-VCO，在 IHP SG13G2 130nm BiCMOS 上用全开源 EDA 流程实现，含自设计 4 nH 螺旋电感（Q ≈ 16.8），完成 DRC、LVS、PEX 与前后仿真；论文发表于 SMACD 2026（德国 Dresden）。arXiv 摘要：LC-VCO 灵敏度约 120 MHz/V，PLL 在 1 MHz 偏移处相位噪声 -100.8 dBc/Hz。项目仓库位于 SkillSurf 组织（斯里兰卡科伦坡）；PI Kithmin Wickremasinghe 曾任斯里兰卡 University of Moratuwa 初级讲师，现居温哥华。

#### 欧洲

##### 西班牙
- **日期**：2026-04-15 ｜ **分类**：[模拟/数模混合] ｜ **作者/机构**：Matt Venn / Carsten Wulff（NTNU）
  - **来源**：https://x.com/matthewvenn/status/2044443859464180174
  - **要点**：发布 Carsten Wulff 在 TT06 上的 SAR ADC 渲染图。Wulff 是挪威 NTNU 的模拟 IC 研究者；本帖作者位于西班牙。
- **日期**：2026-10-23 ｜ **分类**：[Agent+IC] [模拟/数模混合] ｜ **作者/机构**：Matt Venn
  - **来源**：https://x.com/matthewvenn/status/2113603474156110086
  - **要点**：“I designed an analog mixed-signal radio chip with an AI agent: about 700 prompts in a week, and it's now submitted for tapeout.” 并复盘 agent 自信出错的环节及如何发现。
- **日期**：2026-12-04 ｜ **分类**：[模拟/数模混合] ｜ **作者/机构**：Matt Venn
  - **来源**：https://x.com/matthewvenn/status/2128873400089112929
  - **要点**：第二颗射频芯片：433.92 MHz FSK 收发器，占 4 个 Tiny Tapeout tile，GlobalFoundries 180 nm，用 5 个反相器组成的环与精密 DAC 产生载波。
- **日期**：2026-10-30（工作坊） ｜ **分类**：[教育/学术] ｜ **作者/机构**：Tiny Tapeout Team / Barcelona Supercomputing Center
  - **来源**：[Web] https://tinytapeout.com/news/bsc-workshop/
  - **要点**：巴塞罗那超级计算中心（BSC）与巴塞罗那市议会合作，于 2026 年 10 月 30 日（周五）在加泰罗尼亚理工大学（UPC）举办芯片设计工作坊，64 名参与者（多为本科、硕士、博士生及部分教师）用开源工具上手芯片设计。

##### 瑞士
- **日期**：2026-03-31 ｜ **分类**：[EDA] [PDK] ｜ **作者/机构**：@wladek60
  - **来源**：https://x.com/wladek60/status/2038899628943266246
  - **要点**：“The launch of LibreLane 3.0”，支持新班车：ihp-sg13g2、ihp-sg13cmos5l 以及 wafer.space。
- **日期**：2026-06-24 ｜ **分类**：[教育/学术] [EDA] ｜ **作者/机构**：PULP Platform（ETH Zürich & University of Bologna）
  - **来源**：[Web] https://arxiv.org/abs/2606.25673
  - **要点**：论文 *Croc: Training the Next Generation Chip Designers on Domain-Specific End-to-End Open Source Silicon*，系统总结围绕 Croc 构建的端到端开源领域专用 SoC 教学与流片流程。
- **日期**：2026-10-28 ｜ **分类**：[EDA] ｜ **作者/机构**：PULP Platform
  - **来源**：https://x.com/pulp_platform/status/2115461922812272868
  - **要点**：发布 PULP benchmark suite：一组实用 SystemVerilog 设计，配套 Yosys 综合脚本、Verilator 支持与 ASAP7 SDC 文件。
- **日期**：2026-11-26 ｜ **分类**：[EDA] [PDK] ｜ **作者/机构**：PULP Platform
  - **来源**：https://x.com/pulp_platform/status/2125877372985520415
  - **要点**：在 ETH Zürich OAT 演讲端到端开源芯片设计，介绍基于 IHP 130nm 开源 PDK 的流程以及 Croc、Basilisk 与 Ristretto。
- **日期**：2026-12-04 ｜ **分类**：[Agent+IC] [EDA] ｜ **作者/机构**：PULP Platform
  - **来源**：https://x.com/pulp_platform/status/2128830473065418974
  - **要点**：发布 **MonteBianco**：使用 Claude Code 构建的 LLM 流水线，将香山（Xiangshan）CPU 从 Chisel 翻译为可读 SystemVerilog。
- **日期**：2026-12-05 ｜ **分类**：[模拟/数模混合] [PDK] ｜ **作者/机构**：@wladek60
  - **来源**：https://x.com/wladek60/status/2129220135596544411
  - **要点**：介绍 sg13g2-gmid-toolbox：面向 IHP SG13G2 开源 PDK 的开源 gm/ID 尺寸设计工具箱，基于 ngspice 提取的查找表。
- **日期**：2026-12-15 ｜ **分类**：[EDA] [PDK] ｜ **作者/机构**：@jdmurray21
  - **来源**：https://x.com/jdmurray21/status/2132681822396207240
  - **要点**：社区讨论指出，目前可查到的仅使用开源 EDA 工具链流片的最大芯片就是 ETH Zürich 的 Basilisk（270 万门，IHP 130nm）。
- **日期**：2026-12-16 ｜ **分类**：[EDA] ｜ **作者/机构**：PULP Platform
  - **来源**：https://x.com/pulp_platform/status/2133113672373325839
  - **要点**：发布 **TMRX**：开源 Yosys 插件，用于选择性网表级自动化三模冗余（TMR）插入，并在 Croc RISC-V SoC 上演示。
- **日期**：2026-12-20 ｜ **分类**：[Agent+IC] [模拟/数模混合] ｜ **作者/机构**：@Zhishuai_Zhang（Zurich）
  - **来源**：https://x.com/Zhishuai_Zhang/status/2134445529400836097
  - **要点**：用 AI agent “vibe-code” 一颗真实 130nm 模拟芯片并流片：零手工版图、零 GUI 点击，100% 开源 PDK 与 EDA；79.5 dB PEX SNDR、301 µW、0.036 mm²、0 DRC、LVS 通过；已在 Tiny Tapeout 流片。
- **日期**：2026-12-22 ｜ **分类**：[Agent+IC] [模拟/数模混合] ｜ **作者/机构**：@Zhishuai_Zhang（Zurich）
  - **来源**：https://x.com/Zhishuai_Zhang/status/2135395538493141295
  - **要点**：BeyondDRC：雇 2 名专业模拟版图工程师、耗时 248 小时手工绘制 30 个 SKY130 版图，并对 9 个 LLM agent 做基准测试；前沿模型 DRC/LVS/PEX SPICE 通过率 87–100%，但 94.5% 在物理应力条件下仍落后于人类。
- **日期**：2026-12-04（arXiv v1） ｜ **分类**：[Agent+IC] [EDA] ｜ **作者/机构**：EPFL Embedded Systems Laboratory（Filippo Quadri、Davide Schiavone、David Mallasén、David Atienza）
  - **来源**：[Web] https://arxiv.org/abs/2612.07261 ／ [Web] https://tinytapeout.com/chips/ttihp26b/tt_um_aion
  - **要点**：论文 *The Model Draws, the Tools Decide*：提出全开源 RTL-to-GDS 流程 **AION**，由 LLM agent 为 IHP SG13G2 130nm 开源 PDK 的标准单元库扩展面向目标设计的新单元；agent 只负责编写基于正确性构造原语的 Python 版图生成程序，是否采纳由 DRC、LVS 与可布线性检查决定。在 2026 年 9 月流片于 Tiny Tapeout tile 的双精度 posit ALU 上，扩展库相对仅用 PDK 单元的基线使标准单元面积减少 8.37%、布线长度减少 11.50%。Tiny Tapeout 项目页：自定义单元由 AI agent 绘制并用开源工具验证，tile 用 LibreLane 完成；AION 单元版本标准单元面积 111,546 µm²（PDK 版本 121,741 µm²），典型角估算总功耗降低 23.1%。

##### 德国
- **日期**：2026-05-25 ｜ **分类**：[流片平台] [个人/社区] ｜ **作者/机构**：Hirosh Dabui（X 显示名 “asic destroyer”，@splinedrive，Berlin）
  - **来源**：[X] https://x.com/splinedrive/status/2058648246147506218
  - **要点**：介绍在 Tiny Tapeout（8×4 tiles）上用 IHP PDK 实现的可运行 Linux 的 RISC-V SoC ASIC，带 Sv32 MMU，可运行 xv6、µLinux（noMMU）并启动主线 Linux（含 Linux 7.0）；外部 BootROM 通过与 SD 卡、以太网控制器等共用的 SPI 总线加载，以太网支持 IPv4/IPv6；从外部 PSRAM 全速运行，带两个 512 行的指令/数据缓存和 TLB；称性能大致相当于 80 年代末到 90 年代初的 Unix 工作站；130nm、1.7 mm × 0.7 mm，连线超过两米；CPU 与 SoC 完全从零设计，ASIC 集成在一个假期周内独立完成；自称职业为 embedded/Linux 开发者，业余做逻辑设计约五年。感谢 Uri Shaked、Leo Moser、Matt Venn。
- **日期**：2026-05-29 ｜ **分类**：[个人/社区] [流片平台] ｜ **作者/机构**：Hirosh Dabui（X 显示名 “asic destroyer”，@splinedrive，Berlin）
  - **来源**：[X] https://x.com/splinedrive/status/2060124764220387783
  - **要点**：“I ported Zephyr to my TinyTapeout06 KianV RISC-V uLinux/RTOS SoC ASIC.”
- **日期**：2026-05-30 ｜ **分类**：[个人/社区] [流片平台] ｜ **作者/机构**：Hirosh Dabui（X 显示名 “asic destroyer”，@splinedrive，Berlin）
  - **来源**：[X] https://x.com/splinedrive/status/2060504211717005676
  - **要点**：“My ASIC KianV TT05/TT06 now supports dual boot with Zephyr RTOS or MicroPython.”
- **日期**：2026-07-16 ｜ **分类**：[个人/社区] [流片平台] ｜ **作者/机构**：Hirosh Dabui（X 显示名 “asic destroyer”，@splinedrive，Berlin）
  - **来源**：[X] https://x.com/splinedrive/status/2077437484842041775
  - **要点**：感谢 Tiny Tapeout 团队、Uri Shaked、Leo Moser、Matt Venn、Mike Bell 等：“Because of you, I learned a bit about ASIC design.”；随后回复补充感谢 @YosysHQ：“Without this tool, none of this ASIC work would have been possible.”
- **日期**：2026-08-17 ｜ **分类**：[个人/社区] ｜ **作者/机构**：Hirosh Dabui（X 显示名 “asic destroyer”，@splinedrive，Berlin）
  - **来源**：[X] https://x.com/splinedrive/status/2089293320463778009
  - **要点**：“This is exactly why we need more open source silicon. More transparency, more open PDKs, more people able to build and verify their own chips. We need to democratize chip design.”
- **日期**：2026-10-24 ｜ **分类**：[教育/学术] [个人/社区] ｜ **作者/机构**：Hirosh Dabui（X 显示名 “asic destroyer”，@splinedrive，Berlin）
  - **来源**：[X] https://x.com/splinedrive/status/2113743349459124261
  - **要点**：“My son Kian was only nine years old when he made his first @tinytapeout asic design.”（2026-11-06 他又发帖 “That's my son! Thanks to Tiny Tapeout for featuring his design.”，对应 Tiny Tapeout 的 Chip of the Week 介绍。）
- **日期**：2026-11-14 ｜ **分类**：[个人/社区] ｜ **作者/机构**：Hirosh Dabui（X 显示名 “asic destroyer”，@splinedrive，Berlin）
  - **来源**：[X] https://x.com/splinedrive/status/2121330368771178912
  - **要点**：“KianV Legacy ASIC rework”：微架构大幅修订、缓存重大改进、修复大量 bug，45–50 MHz、接近 10 MIPS；“If it gets taped out, I'll update the GitHub repositories.”（属改版计划，未称已流片）
- **日期**：2026-12-01 ｜ **分类**：[流片平台] ｜ **作者/机构**：Hirosh Dabui（X 显示名 “asic destroyer”）
  - **来源**：[X] https://x.com/splinedrive/status/2127461964477559026
  - **要点**：下一颗 RISC-V 芯片 KianV StealthV Lite 将进入 wafer.space WS03；GF180MCU 设计在 48 MHz 时序收敛。
- **日期**：2026-12-02 ｜ **分类**：[流片平台] ｜ **作者/机构**：Hirosh Dabui（X 显示名 “asic destroyer”，@splinedrive，Berlin）
  - **来源**：[X] https://x.com/splinedrive/status/2127831487818903902
  - **要点**：引用其 WS03 帖：“And thanks to @KevinBaragona for giving me the slot and advancing open source silicon”。
- **日期**：2026-12-02 ｜ **分类**：[流片平台] [个人/社区] ｜ **作者/机构**：Hirosh Dabui（X 显示名 “asic destroyer”，@splinedrive，Berlin）
  - **来源**：[X] https://x.com/splinedrive/status/2127907609806242035
  - **要点**：回复 @riscv_a：“Hello Japan … ! I taped out a simpler Linux SoC with a multicycle CPU using 5V standard cells a year ago, and it's working. It also runs NetBSD.”
- **日期**：2026-12-15 ｜ **分类**：[流片平台] [个人/社区] ｜ **作者/机构**：Hirosh Dabui（X 显示名 “asic destroyer”）（Berlin）
  - **来源**：[X] https://x.com/splinedrive/status/2132567843887616196
  - **要点**：wafer.space WS02 芯片到货并一次成功：硅验证的 KianV Legacy RISC-V Linux SoC，含 Sv32 MMU、SDRAM、GPIO、SPI 以太网、SD 卡与 SPI NOR；与 WS01 相同设计，但从 5V 改为 3.3V 标准单元。
- **日期**：2026-12-19 ｜ **分类**：[流片平台] [个人/社区] ｜ **作者/机构**：Hirosh Dabui（X 显示名 “asic destroyer”，@splinedrive，Berlin）
  - **来源**：[X] https://x.com/splinedrive/status/2134079418049978871
  - **要点**：“Run 2 is on my desk now, with the 3.3 V standard cells swapped in. Linux boots, I compile C on it, run vi and BASIC, and ping … over IPv6. All on our own silicon. Run 3 will be a beast.”
- **日期**：2026-01-20（arXiv） ｜ **分类**：[教育/学术] [Agent+IC] ｜ **作者/机构**：RPTU Kaiserslautern-Landau（Lukas Krupp、Norbert Wehn）与 Tiny Tapeout（Matthew Venn）
  - **来源**：[Web] https://arxiv.org/abs/2601.13815
  - **要点**：论文 *From RTL to Prompt Coding: Empowering the Next Generation of Chip Designers through LLMs*：在 Tiny Tapeout 生态之上构建浏览器端工作流，集成 LLM 聊天助手，从设计想法引导到可流片的芯片；案例研究中 18 名高中生在 90 分钟内开发出 8 个可工作的 130nm VGA 芯片设计，所有小组都完成了可流片项目。
- **日期**：2026-02-07（活动）/ 2026-02-23（页面更新） ｜ **分类**：[教育/学术] ｜ **作者/机构**：KIT Chipdesign House（Karlsruher Institut für Technologie）
  - **来源**：[Web] https://www.itiv.kit.edu/11302.php
  - **要点**：“Tiny Tapeout Workshop am KIT”：2026 年 2 月 7 日 KIT 举办 Tiny Tapeout 工作坊，由 KIT Chipdesign House 组织，Matt Venn 现场主持；工作坊中完成的设计将送去制造，芯片到货后计划安排学生测试自己电路的活动。
- **日期**：2026-04-20 ｜ **分类**：[教育/学术] ｜ **作者/机构**：Hochschule München AEMY 研究组（Daniel Arevalos）
  - **来源**：[Web] https://aemy.cs.hm.edu/2026/04/20/design-your-chip-2026.html
  - **要点**：“Design Your Chip 2026”：2026 年 2 月 9–20 日在慕尼黑应用科技大学（Hochschule München）开设为期两周的全日制学分课程，76 名本科与硕士生分成 15 个小组，用全开源工具链走完 RTL-to-GDS，其中 14 组完成可制造 GDS，5 组在 3 月底前用 IHP SG13G2 提交流片；该团队此前组织了 2025 年底智利的 ChipUSM Summer Camp 与 2026 年葡萄牙的 POEMS Spring School。

##### 英国
- **日期**：2026-05-05 ｜ **分类**：[教育/学术] ｜ **作者/机构**：University of Sheffield EEE / SHaRC（Dr Mohammad Eissa）
  - **来源**：[Web] https://sheffield.ac.uk/eee/news/largest-uk-tiny-tapeout-workshop-university-sheffield-brings-hands-chip-design-120-students
  - **要点**：“Largest UK Tiny Tapeout workshop at University of Sheffield brings hands-on chip design to 120+ students”：来自 10 所英国大学的 120 多名学生在一个下午内用 Tiny Tapeout 从概念走到设计并提交流片，由 EnSilica 及多家产业赞助方支持；报道称这被认为是迄今全球规模最大的 Tiny Tapeout 工作坊与集中流片群体。
- **日期**：2026-08 ｜ **分类**：[教育/学术] ｜ **作者/机构**：Tiny Tapeout（Stuart、Kris）
  - **来源**：[Web] https://tinytapeout.com/news/oshcamp-2026/
  - **要点**：“Tiny Tapeout at OSHCamp 2026”：约 80 人参加英国 Hebden Bridge 的 OSHCamp；Tiny Tapeout 团队的 Stuart 讲解用 chip-on-board（COB）打线把裸片连接到 PCB，Kris 以自己的两个设计为例讲解如何设计并制造自定义芯片。


##### 欧洲（Tiny Tapeout 官方）
- **日期**：2026-01-08 ｜ **分类**：[流片平台] [教育/学术] ｜ **作者/机构**：Tiny Tapeout Team
  - **来源**：[Web] https://tinytapeout.com/news/2025-review/
  - **要点**：发布 *2025 Year in Review*：2025 年向 3 家晶圆厂（SkyWater、IHP、GlobalFoundries，经由 ChipFoundry 与 wafer.space）发送 12 颗芯片（平均每月 1 颗），举办 8 场工作坊覆盖 500 人，TT06 搭载火箭进入近地轨道；致谢 SwissChips、Frank Kagan Gurkaynak、Tillitis AB、Tim Ansell 等。
- **日期**：2026-07-01 ｜ **分类**：[教育/学术] ｜ **作者/机构**：Tiny Tapeout
  - **来源**：https://x.com/tinytapeout/status/2072258926138253435
  - **要点**：预告面向任何人、任何地点的两天线 Tiny Tapeout 线上工作坊。
- **日期**：2026-10-05 ｜ **分类**：[流片平台] ｜ **作者/机构**：Tiny Tapeout
  - **来源**：https://x.com/tinytapeout/status/2107126875021574213
  - **要点**：TTIHP26b 于 9 月 21 日截止，123 个项目提交至 IHP-2609 班车。
- **日期**：2026-10-28 ｜ **分类**：[模拟/数模混合] [个人/社区] ｜ **作者/机构**：Tiny Tapeout
  - **来源**：https://x.com/tinytapeout/status/2115424089515192775
  - **要点**：“WE'RE BUILDING THE BOAT!”：汇集 TT 优秀设计，包括 Mini Mosbius（用于学习模拟微电子的 analog FPGA）、Leo Moser 与 Fabulous 团队的 tiny FPGA 等。
- **日期**：2026-11-17 ｜ **分类**：[流片平台] [个人/社区] ｜ **作者/机构**：Tiny Tapeout / Jane Street
  - **来源**：https://x.com/tinytapeout/status/2122706336052027450
  - **要点**：Jane Street 新竞赛：设计开源、可重编程的协议模拟器 ASIC，最具新颖性的设计将在 2027 年 3 月的 IHP 班车上制造，截止 1 月 18 日。
- **日期**：2026-12-02 ｜ **分类**：[流片平台] ｜ **作者/机构**：Tiny Tapeout
  - **来源**：https://x.com/tinytapeout/status/2128144156652396687
  - **要点**：TTSKy26d 与 TTSKY26e 两个班车关闭，为今年在 SkyWater 上的第 4、5 个班车。
- **日期**：2026-12-03 ｜ **分类**：[流片平台] [个人/社区] ｜ **作者/机构**：Tiny Tapeout（英国 Mike Bell 作品）
  - **来源**：[X] https://x.com/tinytapeout/status/2128476847491190858
  - **要点**：Chip of the Week 展示 Mike Bell 的 *Pachelbel's Canon* 芯片（TT08 Demoscene 竞赛音效组第二名），芯片直接输出 VGA 画面与 PWM 音频。
- **日期**：2026-12-14 ｜ **分类**：[流片平台] ｜ **作者/机构**：Tiny Tapeout
  - **来源**：https://x.com/tinytapeout/status/2132489789597192262
  - **要点**：“The Tiny Tapeout BOAT design are in!”
- **日期**：2026-06-16 ｜ **分类**：[模拟/数模混合] [教育/学术] ｜ **作者/机构**：Tiny Tapeout
  - **来源**：https://x.com/tinytapeout/status/2066847762507776263
  - **要点**：介绍受 Peter Kinget 的 MOSBius 项目启发、由 Andrew Kang 制作的 Mini MOSBius：“like an FPGA, but for learning analog electronics”，包含晶体管、电流镜、差分对与运放；并宣布 Mini MOSbius 将包含在此后所有 SKY130 Tiny Tapeout 芯片中。
- **日期**：2026-06-01 ｜ **分类**：[模拟/数模混合] [教育/学术] ｜ **作者/机构**：Matt Venn（Tiny Tapeout）
  - **来源**：[Web] https://tinytapeout.com/news/mini-mosbius/
  - **要点**：“Mini MOSBius: A playground for analog microelectronics on TTSKY25a and all future Sky shuttles”；文中用 Sylvain Munaut 的配置器连线，演示可调反相器与 SR 锁存器。
- **日期**：2026-02-27 ｜ **分类**：[教育/学术] [流片平台] ｜ **作者/机构**：Tiny Tapeout / SwissChips
  - **来源**：[Web] https://tinytapeout.com/news/free-silicon/
  - **要点**：“SwissChips — free silicon for Switzerland”：在 SwissChips 支持下，居住在瑞士的参与者可获得 TTIHP26a 免费投稿券与免费的 PCB 开发套件芯片；3 月 10 日举办免费线上讲座。
- **日期**：2026-04-30 ｜ **分类**：[流片平台] [PDK] ｜ **作者/机构**：Tiny Tapeout / wafer.space
  - **来源**：[Web] https://tinytapeout.com/news/wafer-space-gf180/
  - **要点**：“wafer.space GF180 — first functional tapeout confirmed”：Tiny Tapeout 首颗 wafer.space 流片芯片（VGA screensaver）确认功能正常，验证了与 wafer.space 的合作及 GF180 工艺。
- **日期**：2026-11-15 ｜ **分类**：[教育/学术] [流片平台] ｜ **作者/机构**：Tiny Tapeout（Pat Deegan）
  - **来源**：[Web] https://www.tinytapeout.com/news/hackaday-supercon-2026/
  - **要点**：“Tiny Tapeout at Hackaday Supercon 2026”：第十届 Supercon（11 月 6–8 日，Pasadena ArtCenter）上 Pat Deegan 主持 Tiny Tapeout 工作坊，29 名参与者用在线数字设计工具生成基于开源 Sky130 PDK 的 GDS，可选择提交到下一个班车 TTSky26d；工作坊由 ChipFoundry.io 赞助。

##### 荷兰
- **日期**：2026-01-27 ｜ **分类**：[模拟/数模混合] [教育/学术] ｜ **作者/机构**：@emmanuelinnocUD（Delft, Nederland）
  - **来源**：https://x.com/emmanuelinnocUD/status/2015857342609314226
  - **要点**：“We competed in the MOSbius Track, proposing a Read-Out IC for Compute-in-Memory (ROIC-CIM) application for the open-source version of the educational MOSbius IC platform.”

##### 拉脱维亚
- **日期**：2026-11-05 ｜ **分类**：[教育/学术] [模拟/数模混合] ｜ **作者/机构**：Tiny Tapeout
  - **来源**：https://x.com/tinytapeout/status/2118035295178571916
  - **要点**：回顾 10 月 16–18 日在里加工业大学（Rīgas Tehniskā universitāte）举办的 Chipathon 2026。

##### 希腊
- **日期**：2026-12-15 ｜ **分类**：[个人/社区] [流片平台] ｜ **作者/机构**：Greek Inventors（Theodore 与 George Kosmidis Kourtidis）
  - **来源**：https://x.com/GreekInventors/status/2132569808851861644
  - **要点**：希腊语帖：第一次尝试芯片设计，完成 2 选 1 MUX，8 种输入组合均通过，并得到 GDSII 物理版图；配图为 KLayout 的 2.5D 视图。标签 #TinyTapeout #ASIC。

##### 葡萄牙
- **日期**：2026-12-11 ｜ **分类**：[个人/社区] ｜ **作者/机构**：@no1089（Portugal）
  - **来源**：https://x.com/no1089/status/2131143955970449829
  - **要点**：Jane Street 竞赛协议模拟器设计的 SRAM 版本：每个状态机一个 64×16 IHP macro，共 4 个；256 字版本在该 floorplan 下无法布线。
- **日期**：2026-12-20 ｜ **分类**：[Agent+IC] [EDA] ｜ **作者/机构**：@elvismei627（Braga, Portugal）
  - **来源**：[X] https://x.com/elvismei627/status/2134681063548981305
  - **要点**：介绍 MIT 开源项目 r2g-skills（基于 OpenROAD、Yosys、KLayout），称 coding agent 的 skill 已从 Web 应用跨入物理硅片版图。
- **日期**：2026-11-24 / 11-26（工作坊） ｜ **分类**：[教育/学术] ｜ **作者/机构**：Tiny Tapeout Team（Synopsys 赞助）
  - **来源**：[Web] https://tinytapeout.com/news/portugal-workshop-2026/
  - **要点**：Tiny Tapeout 工作坊首次来到葡萄牙里斯本与波尔图，分别于 2026 年 11 月 24 日和 26 日举行，每次 5 小时，参与者以大学生为主，目标是理解 Tiny Tapeout 并把设计提交到下一批次制造。

##### 跨国讨论
- **日期**：2026-11-26 ｜ **分类**：[PDK] [个人/社区] ｜ **作者/机构**：@skyvense
  - **来源**：https://x.com/skyvense/status/2125910384246682084
  - **要点**：中文介绍 Vitalik Buterin 的《开源芯片设计浅谈》：从 Verilog 讲到 GDS，认为真正可检验的开源硬件必须公开到 GDS；列举 GF180、SkyWater SKY130 与 IHP；引用“不是你的硅片，就不是你的密钥。”
- **日期**：2026-12-22（arXiv） ｜ **分类**：[Agent+IC] [EDA] ｜ **作者/机构**：Shaohua Dong（国家/机构未注明）
  - **来源**：[Web] https://arxiv.org/abs/2612.36377
  - **要点**：论文 *Chip Design by Conversation: A 125 mm² NPU Array from RTL to Layout*：一位没有芯片设计背景的作者仅通过与 LLM（Anthropic Claude Opus 5.5）对话、只用开源工具完成芯片实现；模型编写并验证 transformer NPU 的 RTL，并用 Yosys 与 OpenROAD 把 GEMM 阵列从 RTL 做到 GDSII。阵列在 125 mm² 的 ASAP7 die 上有 262,144 个 MAC，由同一 tile 的 128 个副本构成；最终版图在慢角与典型角满足 700 MHz setup、在快角满足 hold。论文说明结果是标称角下的收敛而非流片就绪：在统一的片上偏差 derate 下，顶层 hold 约有 0.4% 失败。（作者所在国家未注明，故归入跨国讨论）

##### 意大利
- **日期**：2026-11-04 ｜ **分类**：[教育/学术] ｜ **作者/机构**：PULP Platform / EFCL
  - **来源**：https://x.com/pulp_platform/status/2117955235284922732
  - **要点**：2027 年 7 月 5–9 日在意大利巴里（Bari）举办的 EFCL Open Source IC and System Design 暑期学校开放报名（四条并行轨道 + PULP LX）。
- **日期**：2026-12-23 ｜ **分类**：[个人/社区] [Agent+IC] ｜ **作者/机构**：PULP Platform（Davide Rossi）
  - **来源**：https://x.com/pulp_platform/status/2135503989428908422
  - **要点**：预告 2027 年 1 月东京 Open Source Silicon Workshop：Davide Rossi 将介绍 PULP 最新研究进展及通过意大利 CHIPS-IT 的技术转移，同期另有 AI-EDA 范式报告。

##### 奥地利
- **日期**：2026-03 ｜ **分类**：[模拟/数模混合] [流片平台] ｜ **作者/机构**：JKU Linz（Department for Integrated Circuits）
  - **来源**：[Web] https://github.com/iic-jku/open-source-chip-gallery
  - **要点**：JKU 开源芯片画廊记录 2026 年 3 月在 IHP SG13CMOS（130nm）MPW 班车上流片 **SPARX**（1mm×1.4mm）与 **TinyWhisper**（2mm×2mm），并提供 SKY130A、GF180MCU、IHP SG13G2 与 SG13CMOS5L 四个开源数模混合芯片模板。
- **日期**：2026-05-07 ｜ **分类**：[EDA] [PDK] ｜ **作者/机构**：@wladek60 / JKU
  - **来源**：https://x.com/wladek60/status/2052288438393544739
  - **要点**：IIC-OSIC-Tools `2026.04` 发布：新增支持 OpenROAD LEC 的 `kepler-formal`、IHP SG13CMOS5L PDK、SVCK、Verible 与 VACASK 集成。
- **日期**：2026-10-30 ｜ **分类**：[模拟/数模混合] [PDK] ｜ **作者/机构**：@wladek60 / JKU（Patrick Fath & Harald Pretl）
  - **来源**：https://x.com/wladek60/status/2115865943406428373
  - **要点**：论文 *A 44-GHz Logarithmic Power Detector with 62 dB Dynamic Range and –56 dBm Sensitivity in 130-nm SiGe BiCMOS Using Open-Source EDA*（IEEE APCCAS 2026，福冈），将开源 EDA 推进到 44 GHz 毫米波射频模拟领域。
- **日期**：2026-11-09 ｜ **分类**：[Agent+IC] [模拟/数模混合] ｜ **作者/机构**：Matt Venn / Harald Pretl（JKU）& Carsten Wulff（NTNU）
  - **来源**：https://x.com/matthewvenn/status/2119768751679705315
  - **要点**：Matt Venn 用 Claude 在 7 天内设计射频芯片后，邀请模拟设计教授 Harald Pretl 与 Carsten Wulff 探讨“如何借助 AI 而不跳过学习”（505 赞）。
- **日期**：2026-11-20 ｜ **分类**：[Agent+IC] [教育/学术] ｜ **作者/机构**：Matt Venn / Harald Pretl（JKU）& Carsten Wulff（NTNU）
  - **来源**：https://x.com/matthewvenn/status/2123471836566700151
  - **要点**：访谈金句——Harald Pretl：“Use the efficiency, not as a shortcut.”；Carsten Wulff：“You have to choose to go into slow time and do something hard manually.”
- **日期**：2026-12 ｜ **分类**：[EDA] [PDK] ｜ **作者/机构**：JKU Linz（IIC-OSIC-TOOLS）
  - **来源**：[Web] https://github.com/iic-jku/IIC-OSIC-TOOLS
  - **要点**：截至 2026 年底，IIC-OSIC-TOOLS 容器（支持 amd64/arm64）已同时预装 **SkyWater SKY130A、GF180MCU、IHP SG13G2 与 SG13CMOS5L、ICsprout ICS55（数字）、东海理化 TR-1um 以及 ASAP7**，几乎覆盖全球全部主流开源 PDK。
- **日期**：2026-12-14 ｜ **分类**：[Agent+IC] [EDA] ｜ **作者/机构**：@Tanatonium
  - **来源**：https://x.com/Tanatonium/status/2132400399881507023
  - **要点**：推荐 IIC-OSIC-TOOLS 作为免折腾的开源版图/IC 设计环境，并为其编写了安装脚本与 MCP 服务（连接 AI Agent 与 IIC-OSIC-TOOLS）。

##### 芬兰
- **日期**：2026-09-22（arXiv） ｜ **分类**：[教育/学术] ｜ **作者/机构**：Edu4Chip 项目（DTU、Tampere University SoC Hub、KTH、Mines Saint-Étienne、TUM）
  - **来源**：[Web] https://arxiv.org/abs/2609.26970
  - **要点**：论文 *Bringing Chip Tapeout Into University Education*：Edu4Chip 是为期四年的欧洲合作项目，参与高校包括 TUM、KTH、DTU、坦佩雷大学（TAU）与 IMT 下属的 Mines Saint-Étienne；DTU 2026 年春季学生芯片（SKY130，LibreLane）包含 11 个 OpenRAM 存储器。

##### 丹麦
- **日期**：2026-07-06 ｜ **分类**：[教育/学术] [EDA] [流片平台] ｜ **作者/机构**：DTU Compute（Martin Schoeberl，FSiC 2026）
  - **来源**：[Web] https://wiki.f-si.org/images/6/65/Student-tapeout-fsic2026.pdf
  - **要点**：FSiC 2026 演讲 *First Student Tape-Out at the Technical University of Denmark*：DTU Compute 自 2001/2002 年来首次流片（`dtu-soc-2026`）；大三计算机工程学生在 13 周内完全在个人笔记本上用 **LibreLane + SkyWater 130nm** 完成 RTL-to-GDSII，并于 **2026 年 5 月**通过 **ChipFoundry** 流片（10 mm²，100 颗封装芯片 $15,000 + 测试板），课件与教材全部开源（`os-chip-design`）。
- **日期**：2026-09-25 ｜ **分类**：[教育/学术] ｜ **作者/机构**：@WGOV / DTU 等欧洲高校
  - **来源**：https://x.com/WGOV/status/2103240369915765166
  - **要点**：论文 *Bringing Chip Tapeout Into University Education*（Luca Pezzarossa、Martin Schoeberl 等，投稿 IEEE Computer），汇集 DTU 与坦佩雷大学、圣艾蒂安矿业学院、慕尼黑工大等高校的开源芯片教学流片经验。

##### 欧洲（国家未确认，wafer.space）
- **日期**：2026-01-23 ｜ **分类**：[流片平台] [EDA] ｜ **作者/机构**：Leo Moser
  - **来源**：[LinkedIn] https://www.linkedin.com/posts/leo-moser_opensource-asic-waferspace-activity-7420360393044344832-8l0n
  - **要点**：“The first wafer.space shuttle is now officially in production!”：wafer.space 提供 GF180MCU 工艺的 MPW 班车，可用开源 gf180mcu PDK 设计；列举该班车上的设计：可运行 Linux 的 RISC-V SoC、基于 SERV 的 23 核 RISC-V SoC、RISC-V 游戏机、Z80 复刻、带 DFT 扫描链的 SoC、八核国际象棋走法生成器，以及他自己基于 FABulous 框架的小型 FPGA；Tiny Tapeout 与 MOSbius 也在班车上；幕后工作包括基于 LibreLane 的项目模板、改进 PDK、precheck 与 reticle 拼接。（日期由 LinkedIn activity ID 换算；作者国家未在帖中说明）

##### 波兰
- **日期**：2026-12-10 ｜ **分类**：[EDA] ｜ **作者/机构**：Antmicro（@antmicro，波兰）
  - **来源**：https://x.com/antmicro/status/2131021472256643520
  - **要点**：“Antmicro’s tool for ASIC and FPGA design entry, Topwrap, received new features: library support and an initial plugin system.”团队之间可本地或远程共享组件，并可通过插件扩展 Topwrap 以更好地集成工具链。
- **日期**：2026-12-16（CHIPS Alliance 博客帖） ｜ **分类**：[EDA] ｜ **作者/机构**：CHIPS Alliance / Antmicro
  - **来源**：https://x.com/CHIPSAlliance/status/2132942998191083840
  - **要点**：“In our latest blog, @antmicro explores improving constrained randomization in Verilator with near-uniform result distribution.”
- **日期**：2026-12-19 ｜ **分类**：[Agent+IC] [个人/社区] ｜ **作者/机构**：pryzmatpl（Wrocław）/ @notquantyet（Jaisiu）
  - **来源**：https://x.com/pryzmat_tech/status/2134225103495868669 ／ https://x.com/notquantyet/status/2134225197192384833
  - **要点**：“One INT8 inference engine, two lanes”：FPGA 通道在真实硅上逐位一致，ASIC 通道是同一引擎在 IHP SG13G2 上完成布局布线的 die；仓库 github.com/pryzmatpl/chipotle（GPL-3.0，fpga/ 子目录 Apache-2.0）。@notquantyet 的资料写明从事 agentic harness 工作。

##### 捷克
- **日期**：2026-11-27 ｜ **分类**：[个人/社区] ｜ **作者/机构**：Tropic Square（@tropicsquare，Prague）
  - **来源**：https://x.com/tropicsquare/status/2126301805495624164
  - **要点**：“Secure elements are the most closed part of the stack, and they hold your keys. … We’ve spent 6 years opening one up: TROPIC01, a RISC-V secure element with open RTL and firmware.”
- **日期**：2026-12-10 ｜ **分类**：[个人/社区] ｜ **作者/机构**：tech.eu
  - **来源**：https://x.com/tech_eu/status/2130976107750957176
  - **要点**：“From secrecy to open source transparency: Tropic Square challenges the semiconductor security playbook”：报道捷克 Tropic Square 以开源透明方式挑战半导体安全芯片的传统做法。

#### 美洲

##### 美国
- **日期**：2026-03-05 ｜ **分类**：[教育/学术] [流片平台] ｜ **作者/机构**：Fidel Omusilibwa（IEEE Open Silicon）
  - **来源**：[LinkedIn] https://www.linkedin.com/posts/fidel-makatia-hsc-mieee_ieee-opensilicon-chipdesign-activity-7435190451336404992-ZpmF
  - **要点**：“Led Our First Digital IC Tapeout Bootcamp”：在 IEEE Open Silicon 计划下主持首个数字 IC 流片训练营，报名者来自 Texas A&M University 电子与计算机工程系；学生用 100% 开源 EDA 工具在 SkyWater SKY130 上从写 Verilog 到生成芯片版图，覆盖 RTL → 仿真 → 综合 → 布局布线 → 验证 → 流片；提交设计是从零设计的 8 位累加器 CPU SoC（33 条指令 ISA、硬件调用栈、UART、定时器、8 位 GPIO、32 字程序 ROM 与 32 字节数据 RAM），目标 Tiny Tapeout SKY26a 的 1×2 tile，约 5 MHz，GDS 生成与 precheck 通过。（日期由 LinkedIn activity ID 换算；帖文未说明组织者所属国家，按活动所在的美国归类）
- **日期**：2026-05-01（报名截止） ｜ **分类**：[教育/学术] [流片平台] ｜ **作者/机构**：IEEE Solid-State Circuits Society（SSCS PICO Chipathon 2026）
  - **来源**：[Web] https://sscs.ieee.org/about/tc-ose/sscs-pico-design-contest
  - **要点**：2026 年 SSCS PICO 开源 Chipathon 主题为 “Build It. Test It. Publish It.”，目标 PDK 为 **GF180MCUD**，强调开源设计、可复现性、硅片实测与配套研讨会发表，继续鼓励中学生、本科生与代表性不足地区参与。
- **日期**：2026-11-23 ｜ **分类**：[Agent+IC] ｜ **作者/机构**：John McMaster（@i2cjak）
  - **来源**：https://x.com/i2cjak/status/2124764326997393528
  - **要点**：“letting neon design whatever it wants on an 8x2 tiny tapeout slot”（让 AI 自主设计 TT slot）。
- **日期**：2026-11-24 ｜ **分类**：[Agent+IC] [个人/社区] ｜ **作者/机构**：Jonathan Bobrow（Brooklyn）
  - **来源**：https://x.com/JonathanBobrow/status/2124912598722162878
  - **要点**：尝试用 Claude 设计真实芯片：RV328 是兼容 ATmega328PB 32 引脚的开源 RISC-V 微控制器，“Open core, open PDK, open tools”，尚未流片。
- **日期**：2026-12-01 ｜ **分类**：[EDA] [个人/社区] ｜ **作者/机构**：@gojimmypi（California, USA）
  - **来源**：[X] https://x.com/gojimmypi/status/2127536343077302553
  - **要点**：社区讨论中推荐 Leo Moser 的 “tiny FABulous FPGA fabric, ready for use with Yosys and nextpnr”。
- **日期**：2026-12-01 ｜ **分类**：[Agent+IC] [模拟/数模混合] ｜ **作者/机构**：@WWVY（转引 University of Michigan / Mehdi Saligane 等论文）
  - **来源**：[X] https://x.com/WWVY/status/2127659481379090785
  - **要点**：发布 arXiv 论文 *From Layout to Physics: Physics-Grounded Modeling for Label-Efficient Analog Layout Automation*（Minxing Chu、Xinting Jiang、Ruichen Qi、Junyi Luo、Quan Cheng、Mehdi Saligane）。
- **日期**：2026-12-20 ｜ **分类**：[流片平台] [教育/学术] ｜ **作者/机构**：@KevinBaragona（SF Bay Area）
  - **来源**：https://x.com/KevinBaragona/status/2134473112716738866
  - **要点**：“About 30 high schoolers just sent their own chip designs to a real fab.” wafer.space Run 3 在 GlobalFoundries GF180MCU 上投产，DeepAI 赞助了一批开源芯片的流片名额。
- **日期**：2026-12-22 ｜ **分类**：[EDA] [PDK] ｜ **作者/机构**：James E. Stine, Jr.（Lincoln, NE；OpenRAM 联合创始人）
  - **来源**：https://x.com/JamesStineJr/status/2135379925754671596
  - **要点**：“OpenRAM is still an awesome tool that I had the pleasure to work on with Matt Guthaus at UCSC. It is still being actively developed.”
- **日期**：2026-12-22 ｜ **分类**：[EDA] [Agent+IC] ｜ **作者/机构**：Evan Stenger（@TheMalcore，Massachusetts, USA）
  - **来源**：https://x.com/TheMalcore/status/2135214471589359663
  - **要点**：“OpenRAM is really great, but the area efficiency of small SRAMs is quite poor. Using Claude I created OpenLATCH to generate latch arrays for 130SKY PDK.”：用 AI 辅助编写面向 SKY130 的锁存器阵列存储编译器。
- **日期**：2026 年春季学期 ｜ **分类**：[教育/学术] [PDK] ｜ **作者/机构**：UC Berkeley EECS151 Tapeout（学生自主课程 Decal）
  - **来源**：[Web] https://151tapeout.berkie.ee/course-info/
  - **要点**：伯克利 EECS151 Tapeout 是学生自主开设的课程，带学生完成从 SoC 设计到流片的全过程：用 Chisel 与 Chipyard 把学生的 EECS151 ASIC 核或自定义 IP 集成进完整 SoC，用 Berkeley 的 Hammer 工具做物理设计；“One (or more …) class SoCs are planned to be taped out in the open-source Skywater 130nm process”；页面显示 2026 年春季报名已结束。
- **日期**：2026-10-28（arXiv） ｜ **分类**：[模拟/数模混合] [Agent+IC] ｜ **作者/机构**：Brown University 与 University of Michigan（Minxing Chu、Mehdi Saligane 等）
  - **来源**：[Web] https://arxiv.org/abs/2610.38426
  - **要点**：论文 *The Code Behind the Layout: AI Agents for Analog Layout Generators*：在 SKY130 上对 gLayout 做对照实验，发现让模型直接绘制版图的主要障碍是时间与 token 成本，而基于生成器框架的优势在于可复用性；模型从所属版图家族的生成器源码出发、在最可能失败的家族成员上测试每次修改，一次经验证的修改即可改进该生成器产生的所有版图。
- **日期**：2026-08-17（LinkedIn，按 activity ID 换算） ｜ **分类**：[模拟/数模混合] [流片平台] ｜ **作者/机构**：Tim Edwards（Open Circuit Design）
  - **来源**：[LinkedIn] https://www.linkedin.com/posts/tim-edwards-4376a18_announcing-the-start-of-chipalooza-3-gf180mcu-activity-7495092030562349057-ua25
  - **要点**：“Announcing the start of Chipalooza #3: GF180MCU through Wafer.Space”：提案 8 月 31 日截止；指出 GF180MCU 上此前模拟设计不多，本轮工作对开源 PDK 很关键，厚氧化层使从两种 130nm 开源 PDK 移植更困难；将用 3.3V 逻辑库与 3.3V core/5.0V 外围 I/O 库制作测试芯片；挑战由慈善组织 Vensa 资助。
- **日期**：2026-11-19（arXiv v1） ｜ **分类**：[Agent+IC] [模拟/数模混合] ｜ **作者/机构**：Brown University 与 University of Michigan（Minxing Chu 等，Mehdi Saligane）
  - **来源**：[Web] https://arxiv.org/abs/2611.25328
  - **要点**：论文 *ReLay: Bidirectional Layout-Code Translation and Library Evolution for Reusable and Process-Portable Analog Design*：从已有模拟版图中恢复生成器程序，支持跨 PDK 移植与参数化重设尺寸；提出首个版图代码基准，含三种开源 PDK 上 27 个电路系列的 1,050 个手绘版图；前沿 LLM agent 使用 ReLay 生成新版图时，每个完成任务的 API 成本比直接生成几何低 64–77%。
- **日期**：2026-12 ｜ **分类**：[模拟/数模混合] [流片平台] ｜ **作者/机构**：Open Circuit Design（Chipalooza Challenge，Vensa 资助）
  - **来源**：[Web] https://opencircuitdesign.com/chipalooza/ ／ [Web] https://opencircuitdesign.com/chipalooza/schedule-3.html
  - **要点**：Chipalooza Challenge 页面：目标是为三大开源 PDK 提供高质量开源模拟 IP 库；Challenge #1 由 Efabless 于 2024 年在 Sky130 上举办，两颗测试芯片；Challenge #2（IHP SG13CMOS5L，经 IHP）于 2026-11-09 流片，harness 芯片上有 18 个模拟 IP；Challenge #3（GF180MCU，经 Wafer.Space）于 2026-12-15 流片，16 个项目，预计 2027-05-31 回片；Challenge #4（Sky130，经 Chip Foundry）已接受 44 份提案，计划 2027-05-19 流片。

##### 巴拿马 / 拉丁美洲
- **日期**：2026-10-02 ｜ **分类**：[教育/学术] ｜ **作者/机构**：Pat Deegan（@PsychogenicTech）
  - **来源**：https://x.com/PsychogenicTech/status/2105854942473040180
  - **要点**：巴拿马 IEEE Latin America & the Caribbean Semiconductor Summit 上 Tiny Tapeout 工作坊第一天；感谢助教 Andrea、Denis、Josue、Oriel，以及 Fernando 与 @IEEEPanama。
- **日期**：2026-10-05 ｜ **分类**：[教育/学术] ｜ **作者/机构**：Tiny Tapeout Team
  - **来源**：[Web] https://www.tinytapeout.com/news/ieee-lacss-2026/
  - **要点**：2026-10-01~02，Pat Deegan 在巴拿马城 IEEE LACSS 2026 主持为期两天的工作坊；来自巴拿马、哥伦比亚、厄瓜多尔、秘鲁、巴西、墨西哥、萨尔瓦多、危地马拉的 41 名参与者完成设计，将随 TTSKY26d 流片；平均评分 4.9/5。
- **日期**：2026-10-21 ｜ **分类**：[教育/学术] ｜ **作者/机构**：Tiny Tapeout
  - **来源**：https://x.com/tinytapeout/status/2112876570117562836
  - **要点**：X 上同步 LACSS 2026 巴拿马工作坊：41 名参与者完成设计并进入制造。

##### 危地马拉
- **日期**：2026-11-10~11（工作坊） ｜ **分类**：[教育/学术] ｜ **作者/机构**：Tiny Tapeout Team / IEEE Guatemala
  - **来源**：[Web] https://tinytapeout.com/news/ieee-guatemala/
  - **要点**：“IEEE Guatemala, 40 students, 39 tapeouts”：Tiny Tapeout 与 IEEE Guatemala 于 2026 年 11 月 10–11 日在 IEEE 中美洲与巴拿马大会（CONCAPAN XLIV）期间举办为期两天的工作坊，由 Pat Deegan 主讲，面向本科生，最终提交 39 个 tapeout；感谢 Galileo Universidad 与 IEEE Division I Open Silicon Initiative。

##### 玻利维亚
- **日期**：2026-09-02~09（四次课） ｜ **分类**：[教育/学术] ｜ **作者/机构**：IEEE CASS UMSA Student Branch / K-Lab Bolivia / IEEE NANO UMSA
  - **来源**：[Web] https://events.vtools.ieee.org/m/573960
  - **要点**：在拉巴斯举办 “Tiny Tapeout Bootcamp: Microchip Design”，分 9 月 2、4、7、9 日四次课；玻利维亚学生线下参加，秘鲁与哥伦比亚学生线上参加；由 IEEE Division I 的 IEEE Open Silicon Initiative 支持，使用 SiliWiz、Wokwi 与 Verilog，优秀项目有机会在后续 Tiny Tapeout 芯片上流片。（页面未写明年份，活动地点标注 “La Paz, Bolivia 2026”。）

##### 加拿大
- **日期**：2026-05-01 ｜ **分类**：[个人/社区] ｜ **作者/机构**：Pat Deegan
  - **来源**：https://x.com/psychogenictech/status/2050183682602807600
  - **要点**：抵达 Waterloo 参加 FOSSi Foundation 的 Latch-Up 2026。
- **日期**：2026-05-01~03 ｜ **分类**：[个人/社区] ｜ **作者/机构**：University of Waterloo
  - **来源**：[Web] https://uwaterloo.ca/electrical-computer-engineering/events/latch-2026-conference-free-and-open-source-silicon
  - **要点**：Latch-Up 2026: Conference on Free and Open Source Silicon。
- **日期**：2026-12-04（团队博客） ｜ **分类**：[教育/学术] [个人/社区] ｜ **作者/机构**：UofT ASIC（多伦多大学本科生团队）
  - **来源**：[Web] https://uoftasic.com/
  - **要点**：UofT ASIC 自称“Undergraduates at the University of Toronto who design, verify and tape out integrated circuits, working entirely in the open-source flow”：三颗学生芯片已流片；2025-11-10 向 TTSKY25b 提交 8 位处理器 SimProc（四 tile），2026-05 两颗单 tile 设计 tinyCGRA 与 PCS Lite 在 TTSKY26b 上流片，2026-12-04 SimProc 从晶圆厂返回并开始硅后 bring-up；另有 8 位 400 kS/s SAR ADC CrossWalk 等项目进行中。

##### 北美（国家未确认）
- **日期**：2026-01-10 ｜ **分类**：[个人/社区] ｜ **作者/机构**：Pat Deegan
  - **来源**：https://x.com/psychogenictech/status/2009996192193659050
  - **要点**：收到送入近地轨道的 spasics 模块首批数据，模块搭载 Tiny Tapeout ASIC，位于 HUNITY pocketqube 上。
- **日期**：2026-12-22 ｜ **分类**：[Agent+IC] [EDA] ｜ **作者/机构**：@rongxitan1
  - **来源**：https://x.com/rongxitan1/status/2135047801113350442
  - **要点**：“LLM Agents Can Beat Commercial EDA Tool from Scratch”：称首次展示 LLM agent 能在全芯片物理设计中超越商业 EDA 软件。（作者所在地未标注）

#### 大洋洲

##### 澳大利亚
- **日期**：2026-02-28~03-01 ｜ **分类**：[个人/社区] [教育/学术] ｜ **作者/机构**：FOSSi Foundation
  - **来源**：[Web] https://fossi-foundation.org/downunderflow/2026
  - **要点**：FOSSi Foundation 首届 Down Underflow 于 2026 年 2 月 28 日与 3 月 1 日在澳大利亚悉尼举行，是面向南半球自由与开源硅社区的周末会议；页面显示注册已因满员关闭。
- **日期**：2026-03-01 ｜ **分类**：[教育/学术] [流片平台] ｜ **作者/机构**：ASTC / IQonIC Works
  - **来源**：[Web] https://iqonicworks.com/from-ideas-to-chips-iqonic-works-backs-tiny-tapeout-workshop-debut-in-australia/
  - **要点**：在 FOSSi Down Underflow 2026 期间，ASTC/IQonIC Works 主办澳大利亚首场开放的 Tiny Tapeout 工作坊（3 月 1 日），由 IQonIC 的 Anton Maurovic 带领；31 名参与者完成 21 个不同设计，其中许多在 IQonIC 赞助下流片。

##### 澳大利亚 / 新加坡（wafer.space）
- **日期**：2026-05-27 ｜ **分类**：[流片平台] ｜ **作者/机构**：wafer.space（Tim Ansell）
  - **来源**：[Web] https://wafer.space/news/run1-wafers-arrived
  - **要点**：“Run 1 Wafers Have Arrived”：经过 GlobalFoundries 12 周制造，Run 1 晶圆返回；晶圆切割后由机器人分拣 die，裸片与 chip-on-board 部件已开始发货；Run 2 在 Crowd Supply 开放，slot 可购买至 2026-06-30，全尺寸 slot $7,500、半尺寸 $4,500，每个 slot 含 1,000 颗 die。

#### 非洲

##### 尼日利亚
- **日期**：2026-12-03 ｜ **分类**：[模拟/数模混合] [EDA] ｜ **作者/机构**：@hamstronics（Abuja）
  - **来源**：https://x.com/hamstronics/status/2128236994270552564
  - **要点**：回复中提到 LibreLane 或 JKU 的工具在芯片设计生态（尤其模拟设计）中流行。

##### 南非
- **日期**：2026-12-19 ｜ **分类**：[个人/社区] ｜ **作者/机构**：@Troysthatkid（South Africa）
  - **来源**：https://x.com/Troysthatkid/status/2134043092537737435
  - **要点**：“Open source silicon/ semiconductor... We need that”，反映非洲社区的兴趣，但缺乏本地项目证据。
---

## 四、关键人物、组织与 X 账号索引 (Key Accounts & Reference Index)

> 仅列出本次检索中实际出现或核实过的账号。“核实状态”说明：✅ = 通过 X 用户查询确认存在且身份相符；⚠️ = 存在但身份存疑或非官方。

### 亚洲
| 账号/机构 | 地区 | 角色 | 核实状态 |
| --- | --- | --- | --- |
| @openecos（ECOS 团队） | 中国 | ICS55、ECOS Studio、ECOS Factory、55nm 班车 | ✅ |
| @maksyuki（Yuchi Miao） | 中国·北京 | retroSoC、Latch-Up 2025、FSiC2025 | ✅ |
| 一生一芯（OSOC） | 中国 | 教育芯片计划 | Web 来源 |
| iEDA 团队 / OSCC | 中国 | 开源物理设计基础设施 iEDA（2023 年论文，110nm/28nm 流片） | Web 来源 |
| ChatEDA（Bei Yu 等，香港中文大学 / 上海 AI Lab）；RTLLM（港科大） | 中国香港 | 2023 年 LLM agent 驱动 EDA、RTL 生成基准 | Web 来源 |
| @cnxsoft（cnx-software） | 中国香港 | 硬件媒体，报道 SKY130 与 Efabless 关停 | ✅（帖子中出现） |
| @Ishi_Kai_ASIC（ISHI会） | 日本 | 日本开源半导体社区，关注 Efabless 后续、印度班车、AI 设计 | ✅ |
| @jun1okamura（岡村淳一） | 日本 | OpenSUSI 代表理事 | 帖子内容自述 |
| @Penguininin_ | 日本 | OpenSUSI TR-1um、ISSCC Code-a-Chip | 帖子内容 |
| @blueqat_os | 日本·东京 | AI agent + 开源 PDK 设计 cryo-CMOS | 帖子内容 |
| @proppy | 日本·东京 | 开源硬件社区 | ✅ |
| @ssamarth27 | 印度·班加罗尔 | OpenLane 2 + SKY130 个人实践 | 帖子内容 |
| @VLSISystemDes（VSD） | 印度 | VLSI 教育 | ✅ |
| eChipHub–SCL | 印度 | SCL 开源 PDK 班车 | Web 来源 |
| @nikhilrdev | 新加坡 | TapeLoop agent、TT 工作坊 | 帖子内容 |
| @jackietanyen | 新加坡 | 开源 EEG 板与 Tiny Tapeout 开源 EEG 放大器芯片 | 帖子内容 |
| 南京大学（Chao Qian、Ke Xue 等） | 中国·南京 | arXiv:2612.35488（LLM Agent 从零编写 C++ 布局布线工具超越 OpenROAD 与商业流程） | Web 来源 |
| IIT Madras（SHAKTI） | 印度·马德拉斯 | SHAKTI IRIS-LV 开源 RISC-V SoC（SCL 180nm 流片） | Web 来源 |
| @UriShaked（Uri Shaked） | 以色列 | TT5 项目 | 帖子内容 |
| @MERLUIT / @UITUniversity | 巴基斯坦·卡拉奇 | Ghazi-SoC | 帖子内容 |
| 香山（XiangShan）团队 / 微核芯 / 鹏城实验室 | 中国 | 开源高性能 RISC-V 处理器，第一代「雁栖湖」2021-07 流片 | Web 来源 |
| Yibo Lin（DREAMPlace 第一作者，现北京大学） | 中国（论文完成于美国 UT Austin） | GPU 加速开源布局器 DREAMPlace（DAC 2019） | Web 来源 |
| VLSI Korea | 韩国 | 2026 年开源 EDA signoff 差距分析文章 | Web 来源 |
| Abdillah Aziz（ITB） | 印度尼西亚 | IEEE SSCS PICO Chipathon 2025 印尼参与情况回顾 | [LinkedIn] 帖子 |
| @regymm0 | 日本·东京 | ICS55 目标设计中使用 OpenRAM 硬核 | 帖子内容 |
| 香港大学 / UT Austin（Yao Lai、Ping Luo、David Z. Pan 等） | 中国香港 / 美国 | AnalogCoder（2024）与 AnalogCoder-Pro（2025）模拟电路设计 LLM agent | Web 来源 |
| 香港科技大学（Zhiyao Xie 等） | 中国香港 | RTLLM 2.0 / OpenLLM-RTL（ICCAD 2024） | Web 来源 |
| @shinonome_tk | 中国（语言为中文，所在地未标注） | 提及 LibreLane + Verilator + cocotb 组合 | 帖子内容 |
| 斯里兰卡 UNIC-CASS PLL 团队（Manimohan Thiriloganathan 等） | 斯里兰卡 | IHP SG13G2 全开源流程 2.4 GHz 分数分频 PLL（UNIC-CASS 2025、SMACD 2026） | [LinkedIn] 帖子与 arXiv |
| IIT Delhi INTRINSIC Lab（Santhosh Sivasubramani） | 印度·德里 | SKY130 Tiny Tapeout 开源神经形态模块 | Web 来源 |
| RV College of Engineering COE-ICAS | 印度·班加罗尔 | 通过 Tiny Tapeout 完成 17 次流片 | [LinkedIn] 帖子 |
| @mosfetism | 中国台湾·Taiwan Tech | wafer.space Run 3 的 12 位 SAR ADC | 帖子内容 |
| @Amaar_Ali12 | 巴基斯坦 | OpenLane 2 + SKY130 全开源流程 | 帖子内容 |

### 欧洲
| 账号/机构 | 地区 | 角色 | 核实状态 |
| --- | --- | --- | --- |
| @tinytapeout | 欧洲（location: EU） | Tiny Tapeout 官方 | ✅ |
| @matthewvenn（Matt Venn） | 西班牙·瓦伦西亚 | Tiny Tapeout / Zero to ASIC 创始人 | ✅ |
| @FossiFoundation | 跨国（欧洲为主） | FOSSi 基金会、Dial-Up、ORConf、Latch-Up、LibreLane | ✅（注意不是 @fossi_foundation） |
| @splinedrive（Hirosh Dabui；X 显示名 “asic destroyer”，简介 “building chips from scratch”，资料地点 Berlin） | 德国·柏林 | KianV RISC-V Linux SoC（Tiny Tapeout TT05/TT06 上的 IHP 版 uLinux SoC；wafer.space WS01/WS02 的 KianV Legacy；WS03 的 StealthV Lite）；2025-10-16 自述显示名来自 “my Linux SoC design destroyed @tinytapeout” | ✅（按显示名 “asic destroyer” 检索用户，首位即此账号） |
| @pulp_platform | 瑞士·苏黎世 / 意大利·博洛尼亚 | ETH Zürich 与博洛尼亚大学联合项目：Basilisk（IHP 130nm Linux SoC）、Croc/MLEM、MonteBianco、TMRX | ✅ |
| @wladek60 | 瑞士 | IHP PDK、LibreLane、OpenSUSI 信息转发 | ✅ |
| @YosysHQ / @yosyshq | 欧洲 | Yosys | ✅ |
| @sylefeb | 法国 | Silice + GitHub Actions ASIC 流程 | 帖子内容 |
| FSiC 组委会 / @mmu_man | 法国·巴黎 | Free Silicon Conference 2022–2023 | Web 与帖子 |
| @kbeckmann | 瑞典 | 开源 FPGA/ASIC 社区 | 帖子内容 |
| @OlofKindgren（Olof Kindgren） | 瑞典 | FuseSoC、SERV；2025 年 1 月表示离开 X | ✅（资料写明 No longer active here） |
| @GreekInventors | 希腊 | 2026 年 Tiny Tapeout 个人设计 | 帖子内容 |
| IHP GmbH | 德国 | SG13G2 开源 PDK、FSiC 2025 | Web 来源 |
| University of Bologna / CHIPS-IT（Luca Benini、Davide Rossi） | 意大利 | 与 ETH Zürich 联合发起并维护 PULP Platform（Basilisk、Croc 等） | 通过 @pulp_platform 与 Web 核实 |
| JKU Linz / ICD（Harald Pretl、Jakob Ratschenberger） | 奥地利·林茨 | IIC-OSIC-TOOLS（2025.07 切换至 LibreLane 与 VACASK）、开源自动化模拟版图（RALF）、44GHz 开源 RF 论文、多工艺开源流片 | [LinkedIn] 帖子、Web 与 X 提及核实（未找到本人 X 账号） |
| @MartinSchoeberl（Martin Schoeberl） | 丹麦·DTU Compute | Chisel + Tiny Tapeout、DTU 80+ 人工作坊、DTU 本科生全开源芯片流片（LibreLane + ChipFoundry） | ✅ |
| Carsten Wulff（NTNU） | 挪威 | 模拟 IC 教授，参与开源模拟 + AI Agent 设计讨论 | 通过 @matthewvenn 访谈核实 |
| Stefan Schippers（Xschem 作者；LinkedIn 署名 “stefan S.”） | 欧洲（国家未在文章中注明） | Xschem 原理图编辑器：2019 年集成 ngspice/XSPICE，2022 年在原理图内显示波形 | [LinkedIn] 文章 |
| Simon Dorrer（JKU Linz） | 奥地利·林茨 | TinyWhisper WSPR 数模混合发射机、wafer.space GF180 多项目芯片 | [LinkedIn] 帖子 |
| Leo Moser（TU Graz） | 奥地利·格拉茨 | Greyhound（IHP SG13G2 开源 RISC-V + FABulous eFPGA SoC）、LibreLane 维护、wafer.space 首个班车模板/PDK/precheck/拼接 | [LinkedIn] 帖子与 F-Si Wiki |
| SHaRC（University of Sheffield） | 英国·谢菲尔德 | Tiny Tapeout + wafer.space GF180MCU 首个合作班车投稿（Aeolus CPU Core + SPI RAM） | [LinkedIn] 帖子 |
| Michael Bell（Mike Bell） | 英国 | TinyQV RISC-V SoC（wafer.space GF180MCU / LibreLane）、TT08 Demoscene 获奖芯片 | Web 与 @tinytapeout 帖子 |
| Dirk Koch / FABulous | 英国·曼彻斯特 / 德国·海德堡 | FABulous 开源 eFPGA 框架（硅验证覆盖 SKY130/GF180MCU/IHP SG13G2 等）、HeiChips 暑校 | Web 与 @pulp_platform 帖子 |
| Sylvain Munaut（@tnt4all） | 比利时 | 组合两批 Tiny Tapeout 开源芯片构建 SDR；开源 FPGA/ASIC 社区核心贡献者 | ✅（@tnt4all 为公开回复副号）与 Hackster 报道 |
| Sorbonne Université / LIP6（Coriolis） | 法国·巴黎 | Coriolis 开源 VLSI 布局布线工具、Alliance 工具链 | Web 来源 |
| lowRISC（@lowRISC） | 英国·剑桥 | OpenTitan 开源硅信任根；2024-02 宣布商业可用 | 帖子与 Web 来源 |
| IHP Free MPW / FMD-QNC | 德国 | 公共资助的免费 IHP SG13G2 流片（2024-05 首次 Tape-in） | Web 来源 |
| @sylefeb（Sylvain Lefebvre，INRIA） | 法国 | Silice HDL 与 Tiny Tapeout 设计 | 帖子内容 |
| Frans Skarman（TheZoq2） | 瑞典 | Spade HDL，TT4 投稿 | Mastodon 帖（Web） |
| Kolos Koblasz | 匈牙利（归属待核实） | TT07 Gilbert Mixer 射频混频器 | Web 来源 |
| 布达佩斯技术与经济大学 HUNITY 团队（Tibor Herman） | 匈牙利 | 搭载 Tiny Tapeout 芯片的 PocketQube 卫星 | Web 来源 |
| Barcelona Supercomputing Center（BSC）/ UPC | 西班牙·巴塞罗那 | 2026-10 64 人 Tiny Tapeout 工作坊 | Web 来源 |
| Tampere University SoC Hub 等（Edu4Chip） | 芬兰等 | 欧洲 Edu4Chip 高校流片教学合作项目 | Web 来源 |
| @emmanuelinnocUD | 荷兰·代尔夫特 | MOSbius 赛道 ROIC-CIM 提案 | 帖子内容 |
| Antmicro（@antmicro） | 波兰·波兹南 | 开源 EDA 与 ASIC 工程：SKY130 PDK 整理工具、CHIPS Alliance SystemVerilog 工具（Surelog/UHDM）、OpenTitan 适配、Topwrap | Web 与 X 帖子 |
| Tropic Square（@tropicsquare） | 捷克·布拉格 | 可审计安全芯片 TROPIC01（开放 RTL 与固件） | ✅（资料地点 Prague）与 Web 来源 |
| Tristan Gingold（GHDL） | 法国 | GHDL 开源 VHDL 仿真与综合（ghdl-yosys-plugin） | Web 来源 |
| RPTU Kaiserslautern-Landau（Lukas Krupp、Norbert Wehn） | 德国 | 面向高中生的 LLM 辅助 Tiny Tapeout 教学平台（arXiv 2601.13815） | Web 来源 |
| Mohamed Gaber（Ciel / Volare） | 欧洲（FOSSi Foundation） | Ciel 开源 PDK 版本管理器（Volare 的继任） | Web 来源 |
| @wren6991（Luke Wren） | 英国·Cambridge | 开源 Hazard3 RISC-V 核（RP2350） | ✅（帖子中出现） |
| University of Sheffield SHaRC / KIT / Hochschule München AEMY | 英国 / 德国 | Tiny Tapeout 工作坊与 Design Your Chip 课程 | Web 来源 |
| EPFL ESL（AION） | 瑞士·洛桑 | LLM agent 扩展 IHP SG13G2 标准单元库，Tiny Tapeout 流片 | Web 来源 |

### 美洲
| 账号/机构 | 地区 | 角色 | 核实状态 |
| --- | --- | --- | --- |
| @efabless | 美国·Palo Alto | Open MPW、chipIgnite、OpenLane、Caravel（2025 年关停） | ✅ |
| @SSCSociety（IEEE Solid-State Circuits Society） | 美国（学会账号，location: Piscataway） | PICO、Chipathon、Code-a-Chip | ✅ |
| @OpenROAD_EDA / @openroad_eda | 美国 | OpenROAD | ✅ |
| @PsychogenicTech / @psychogenictech（Pat Deegan） | 北美 | Tiny Tapeout 基础设施、模拟、SpASICs、拉美工作坊 | ✅ |
| @i2cjak（John McMaster） | 美国 | tiny tpot 赞助 | 帖子内容 |
| @UriShaked | — | 见亚洲·以色列 | — |
| @winsontang / @k1thR95 | 加拿大·温哥华 | TT 个人实践、IHP PDK | 帖子内容 |
| @usantamaria（UTFSM）/ AC3E | 智利 | 2023 年 Code-a-Chip 获奖；2024 年该国首颗 RISC-V 开源流片 | ✅（高校官方账号） |
| ChipFoundry | 美国·San Carlos | 收购 Efabless 资产 | Web 来源；X 账号 ⚠️（@chipfoundry 与 @_chipfoundry 均无法确认官方身份） |
| @zeroasic | 美国 | 开源 FPGA/ASIC | ✅ |
| University of Michigan ECE / Mehdi Saligane | 美国 | OpenFASoC；首届 Code-a-Chip | 帖子内容 |
| @siliconcompiler | 美国·Cambridge, MA | SiliconCompiler 开源编译流程 | ✅ |
| ChipFoundry（LinkedIn 公司页） | 美国 | 2026 年 chipIgnite 班车时间表（5 月 13 日、9 月 16 日） | [LinkedIn] 帖子 |
| Andreas Olofsson / Tim Edwards（LinkedIn） | 美国 | Efabless 关停讨论；Tim Edwards 评论提及 Jeff Carr 发起 SKY130 开源 PDK | [LinkedIn] 帖子 |
| Fidel Omusilibwa（IEEE Open Silicon） | 美国（活动在 Texas A&M） | 首个数字 IC 流片训练营（SKY130，Tiny Tapeout SKY26a） | [LinkedIn] 帖子 |
| Uriel Jaramillo（CINVESTAV Guadalajara） | 墨西哥·瓜达拉哈拉 | MPW-7 AES128 加密芯片，称墨西哥首批用 SKY130 开源 PDK 设计的芯片 | [LinkedIn]（Efabless 转载） |
| Matthew Guthaus（UC Santa Cruz，VLSIDA）/ @UCSC_OpenRAM | 美国 | OpenRAM 开源 SRAM 编译器 | Web 来源与 X 提及 |
| James E. Stine, Jr.（@JamesStineJr） | 美国·Lincoln, NE | OpenRAM 联合创始人 | 帖子内容 |
| Tim Edwards / Open Circuit Design | 美国 | qflow、Magic 等开源 EDA | Web 来源 |
| Parallax Software（James Cherry） | 美国 | OpenSTA 静态时序分析 | Web 来源 |
| UC Berkeley ADEPT Lab / BAR | 美国 | Chipyard SoC 生成框架与 Hammer 物理设计流程 | Web 来源 |
| Peter Kinget（Columbia University） | 美国 | MOSbius 可重构模拟 IC 教学平台 | 通过 @matthewvenn 与 Tiny Tapeout 帖子核实 |
| Estevao Teixeira（UFJF） | 巴西 | 用 Sky130 开放 PDK 研究 3T 像素线性度 | [LinkedIn] 帖子 |
| Universidad Galileo（LADIB）/ IEEE Guatemala | 危地马拉 | 2025 拉丁美洲数字 IC 设计训练营；2026 Tiny Tapeout 工作坊 | Web 来源 |
| IEEE CASS UMSA Student Branch / K-Lab Bolivia | 玻利维亚 | 2026 Tiny Tapeout 训练营（秘鲁、哥伦比亚线上参加） | Web 来源 |
| Universidad Nacional del Sur；Universidad Católica del Uruguay | 阿根廷；乌拉圭 | 与智利联合组队参加 Chipathon 2022 | Web 来源（IEEE SSCM） |
| Stanford EE272B / EE372（Priyanka Raina） | 美国 | 基于 SKY130 与 Efabless chipIgnite 的学生流片课程（2021、2022） | Web 来源 |
| UC Berkeley EECS151 Tapeout | 美国 | 学生自主课程：Chipyard + Hammer，计划在 SKY130 流片 | Web 来源 |
| cocotb 项目（Philipp Wagner 等） | 国际开源项目 | Python RTL 验证框架（2013 年首次公开提交） | Web 来源 |
| University of Michigan（GLayout；Chetanya Goyal、Mehdi Saligane 等） | 美国 | GLayout 模拟版图自动化框架（MLCAD 2024），与 LLM 结合 | Web 与 LinkedIn |
| NVIDIA 与 Cornell University（VerilogEval） | 美国 | Revisiting VerilogEval（2024） | Web 来源 |
| OpenHW Group | 加拿大·渥太华 | CORE-V MCU（CV32E40P）及 DevKit（GF 22FDX） | Web 来源 |
| CMU 18-224 / Cornell C2S2 | 美国 | 开源芯片设计流片课程与本科生团队 | Web 来源 |
| UofT ASIC | 加拿大·多伦多 | 本科生开源流程流片团队（SimProc 等） | Web 来源 |
| Open Circuit Design（Chipalooza Challenge） | 美国 | 三大开源 PDK 的模拟 IP 流片挑战 | Web 来源 |

### 大洋洲
| 账号/机构 | 地区 | 角色 | 核实状态 |
| --- | --- | --- | --- |
| @mithro（Tim Ansell） | 澳大利亚·悉尼 | SKY130 / Open MPW 推动者、wafer.space 创始人 | ✅ |
| FOSSi Foundation Down Underflow | 澳大利亚·悉尼 | 2026 年首届南半球开源硅会议 | Web 来源 |
| UNSW Sydney（Hammond Pearce） | 澳大利亚 | Efabless AI 设计竞赛评委、LLM 硬件设计 webinar | 通过 @efabless 帖子核实 |
| wafer.space（新闻页） | 新加坡注册 / 澳大利亚创始人 | GF180MCU Run 1/2/3 进展 | Web 来源 |

### 非洲
| 人物/机构 | 地区 | 角色 | 说明 |
| --- | --- | --- | --- |
| Mohamed Shalan | 埃及 | OpenLane / OpenLane 2 核心开发者之一 | 本次未找到可确认的本人 X 账号；@mshalan ⚠️ 资料不符 |
| Mohamed Gaber / AUC Open Source Hardware Lab | 埃及·开罗 | OpenLane 2 / LibreLane、Fault、DFFRAM、CloudV | Web 来源 |
| @hamstronics | 尼日利亚·阿布贾 | 社区讨论 | 帖子内容 |
| Mohamed Gaber（LinkedIn 账号 nnod） | 埃及（LibreLane 主导开发者，现与 FOSSi Foundation 合作） | 2025-08 发布 LibreLane | [LinkedIn] 帖子 |
| El-Minia University / Ain Shams University（Team Egypt 2） | 埃及 | Chipathon 2022 CMOS 功率振荡器测试芯片 | Web 来源（IEEE SSCM） |

### 未能核实或不存在的 handle（任务清单中提及）
- @fossi_foundation → 实际为 @FossiFoundation
- @vlsisystemdesig → 实际为 @VLSISystemDes
- @urish → 并非 Uri Shaked，实际为 @UriShaked
- @RTimothyEdwards、@librelane、@IHP_Microelec、@haraldpret、@wafer_space → 本次未找到

---

## 附：主要缺口与使用注意
1. **非洲**：仍几乎没有埃及本地作者的 X 原帖。本次补入 AUC 开源硬件实验室页面、Shalan 教师页，以及 Efabless 预告 Shalan tinyML 讲座的帖子；Mabrains（开罗）仅核实到 GitHub 组织位于开罗并维护 IHP-Open-PDK 相关仓库，未找到可引用的 X 帖，故未单列。肯尼亚、突尼斯、摩洛哥仍无核实条目。
2. **大洋洲**：2026 年补入悉尼 Down Underflow 与澳大利亚首场开放 Tiny Tapeout 工作坊（Web）；2023–2024 年补入 UNSW Hammond Pearce 相关帖。新西兰仍只有 2025 年一条称赞 TT 的回复。
3. **早期年份（pre-2020）**：X 资料主要来自 @OpenROAD_EDA，Magic、Verilator、Yosys 依赖 Web 来源。
4. **ECOS TENON**：本次检索未找到公开页面描述 TENON 的 solo-chip / shared-IO / shared-SoC 模式，故未写入；ECOS 相关内容以 @openecos 帖子与 ICS55 文档为准。
5. **印度 eChipHub–SCL 的启动日期与投稿数**：仅在搜索摘要中出现，未在抓取页面中确认，故未采用。
6. **肯尼亚/尼日利亚 TT 工作坊（2026-03）**：仅见于搜索摘要，未核实，故未收录。
7. **X 检索偏差**：关键词搜索结果偏向 2025–2026 年；早期年份通过账号时间线补足，但仍可能遗漏。
8. **模拟工具作者**：Xschem 作者 Stefan Schippers 本轮在 LinkedIn 找到两篇本人文章（2019、2022）并已写入；KLayout 仍未找到适合作为来源的本人技术帖；@StefanSchippers 近期时间线以非芯片内容为主，故模拟工具证据主要来自使用者帖子（xschem、ngspice、KLayout、Magic）和 ngspice 的 Wikipedia 条目。ALIGN、Coriolis、gdsfactory、CACE 仅核实到项目文档，未找到对应的高影响力 X 原帖，未单独成条；CACE 通过 Efabless 预告 Latch-Up 报告的帖子体现。
9. **Agent+IC 早期论文**：本轮已从 arXiv 页面核实并写入 ChipNeMo（2023-10-31）与 AutoChip（2023-11-08）；ChatEDA、RTLLM、VerilogEval、iEDA 以 arXiv 页面为准。
10. **拉丁美洲**：新增智利（2023 Code-a-Chip、2024 首颗 RISC-V 开源流片）。巴西除 2019 年 UFRGS 与 2026 年 LACSS 参与者名单外，未找到新的本地开源芯片项目帖。
11. **LinkedIn 日期**：LinkedIn 帖子页面只显示 “1y”“9mo” 等相对时间，本轮对 /posts/ 链接的日期按 LinkedIn activity ID 内嵌时间戳换算为新加坡时间（UTC+8），已在对应条目注明；/pulse/ 文章使用页面标注的发布日期。LinkedIn 内容均以实际抓取到的页面正文为准，仅搜索摘要可见、页面无法抓取的条目（如 Jaber J. 的 MENA TPU、Ali Sahafi 的 IHP 模拟扩展）未写入。
12. **@splinedrive 的历史帖**：其时间线与搜索主要返回 2025–2026 年内容，2022–2024 年仅保留原有两条；FPGA 演示类帖子（如 DDR 控制器、Genesys 2 上的 StealthV）不属于流片素材，未收录。
13. **第五轮补充说明**：DREAMPlace 的 DAC 2019 论文作者单位为美国 UT Austin 与 NVIDIA，因第一作者 Yibo Lin 现任教北京大学而归入中国小节，条目中已注明。Kolos Koblasz 的 TT07 Gilbert Mixer 页面未标注作者国籍，匈牙利归属待核实。玻利维亚 UMSA Tiny Tapeout 训练营页面未写明年份，仅在地点处标注 “2026”。
14. **仍偏薄**：开源硅光子学（gdsfactory / SiEPIC，UBC）本轮只检索到零散的产品或转发帖，未找到与开源 PDK/流片生态直接相关的可核实一手素材，未单独成条；Europractice 亦未找到可核实的开源芯片班车条目。波兰、捷克、芬兰 Aalto TheSyDeKick、西班牙 IMSE-CNM/UC3M、南非高校（Stellenbosch/UCT）、突尼斯、摩洛哥、肯尼亚、新西兰高校仍无可直接核实的本地流片帖。MOSbius 以 Matt Venn、Tiny Tapeout 与参赛者帖子体现，Columbia 官方新闻页本轮抓取超时。
15. **第六轮补充说明**：AnalogCoder 作者来自香港大学与 UT Austin 等，按第一作者所在的香港大学归入中国香港。OpenHW Group CORE-V MCU 采用 GlobalFoundries 22FDX 商业工艺，文档未说明是否使用开源 EDA，作为开源 RISC-V 硬件生态的参照收录。UC Berkeley EE194/290 课程页面显示为 TSMC 16nm 并需签署 NDA，不属于开源 PDK 流片，故改收 EECS151 Tapeout（SKY130）。Antmicro 的联系页面（antmicro.com/about/contact）列出位于波兰波兹南、弗罗茨瓦夫、格但斯克的办公室，因此归入波兰。
16. **第六轮仍偏薄**：NYU Abu Dhabi 与 KAUST 未找到可核实的开源 PDK 流片素材；KU Leuven（MICAS）公开仓库以加速器设计空间探索为主，未见开源 PDK 流片记录；Slang 只检索到用户讨论帖，未取得可核实的发布日期或官方帖；高中生方向未找到 TJHSST 的可核实流片记录，已收录德国 18 名高中生案例与既有的 wafer.space 高中生条目。
17. **第七轮补充说明**：斯里兰卡条目依据 UNIC-CASS 团队项目仓库所在的 SkillSurf 组织（科伦坡）及 PI Kithmin Wickremasinghe 曾任 University of Moratuwa 初级讲师；PI 现居温哥华，归属以团队来源为准。Shaohua Dong 的 *Chip Design by Conversation* 未注明作者国家，归入 2026 年“跨国讨论”；其使用的 ASAP7 为预测性开源 PDK，论文自称标称角收敛而非流片就绪。wafer.space 相关条目按其新加坡注册地址与澳大利亚创始人归入“澳大利亚 / 新加坡（wafer.space）”。
18. **第七轮仍偏薄**：MIT、Harvey Mudd、Georgia Tech（其模拟课程流片于 TI 商业工艺）、RWTH Aachen、Politecnico di Torino/Milano、Cambridge/Bristol 未找到可核实的开源 PDK 流片课程或团队页面；巴西、阿根廷、哥伦比亚、埃及及其他非洲国家本轮未新增可核实条目；ChipFoundry 官方 X 账号仍无法确认。
