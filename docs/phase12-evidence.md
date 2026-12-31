# Phase 12 · 报道对读、补充证据和新闻精选

## 109　以报道和事件为单位对读

一篇报道可以关联多个事件。可选字段 `news[].coverage[]` 在现有的 `events` 中选择一个事件，沿用该报道唯一的 `source`。每个事件在同一篇内只能注明一次。原文作者、日期、证据等级和链接从原始来源读取，缺日期时保留未知。

`role` 表示这篇报道在该事件中的作用。四语 `claim` 描述原文可以支持的结论，`limit` 交代范围、日期或未证实事项。只接受已查阅的来源，四语分别计算修订摘要。对读页只显示仍在当前签核版本中直接关联该事件的报道。缺少说明时显示关系待核，撤回一篇后不再把它用于对读。来源数量不能用作独立性评分。

| 事件 ID | 两份材料与核对结论 |
| --- | --- |
| openlane2-preview | [Efabless 公告](https://x.com/efabless/status/1781000542212493374)介绍定制流程。2 月试用时间来自 [Gaber 后来的回顾](https://fossi.foundation/blog/2025-08-17-librelane) |
| basilisk-release | [论文](https://arxiv.org/abs/2406.15107)与 [PULP 团队介绍](https://x.com/pulp_platform/status/1805186297641701534)属于同一项工作。论文提交日不能代替流片日 |
| librelane-announcement | [发布文章](https://fossi.foundation/blog/2025-08-17-librelane)与[后续解释](https://www.linkedin.com/posts/nnod_announcing-the-release-of-librelane-activity-7363191001219317761-nwK2)出自同一作者。日期采用署名栏 |
| sg13-pll-submitted | [7 月论文](https://arxiv.org/abs/2607.08852)支持设计与仿真，[9 月披露](https://www.linkedin.com/posts/tmanimohan_icdesign-rfic-cmos-activity-7509967111998439424-ImY4)支持团队报告提交。该报道未证实制造或交付 |
| efabless-closure | [运营方说明](https://www.tinytapeout.com/news/efabless-shutsdown/)与[媒体报道](https://www.tomshardware.com/tech-industry/semiconductors/efabless-shuts-down-fate-of-tiny-tapeout-chip-production-projects-unclear)共享班车信息来源，不能据此确定最终交付 |
| tt-usa-2024 | [Tiny Tapeout](https://tinytapeout.com/news/usa-events/)和 [Zero to ASIC](https://zerotoasiccourse.com/post/tinytapeout09/)均以组织者身份回顾活动。人数保留各自估算，369 项设计是整批 TT09 的口径 |

上述 12 条对应关系涉及 11 篇不同报道。其中 LibreLane 文章既回顾早期试用，也公告更名。部分社交链接无法再次公开读取，沿用已有签核版本中已核实的作者归因和内容边界。未增加新的社交来源。

## 110　国内外六个案例

| 案例 | 新增证据及边界 |
| --- | --- |
| 雁栖湖 | [团队论文第 478 页](https://crad.ict.ac.cn/cn/article/pdf/preview/10.7544/issn1000-1239.202221036.pdf#page=3)支持 2021 年 7 月首次 28 nm 投片与 2022 年 1 月回片。两个事件共用一份新证据，日期仍精确到月 |
| ECOS | [StarrySky-L4 手册](https://embedded.openecos.com/en/latest/page/brd/starry-sky-l/v4.0/)提供板级接口背景。YSYX-8-C2 和 YSYX-8-C3 的异常来自[测试报告](https://openecos.com/en/news/20260922_1st_55nm_tapeout_results)，原因未定 |
| iEDA | [团队讲义第 68 页](https://ieda.oscc.cc/res/slides/iEDA_Tutorial-2.pdf#page=68)与[论文第 3 页](https://arxiv.org/pdf/2308.01857#page=3)支持两次 110 nm 和一次 28 nm。保留预印本提交日期，百科同步注明当时的回片状态 |
| TT01 | [批次页](https://tinytapeout.com/chips/tt01/)与[公告](https://tinytapeout.com/news/tt01-launch/)均支持 9 月 1 日截止和 152 项投稿。9 月 4 日的公告已称递交，批次页列 9 月 5 日。递交日待核 |
| OpenROAD | [DARPA](https://www.darpa.mil/news/2018/system-on-chip-design)说明计划在 2017 年已公布，2018 年峰会公布入选团队。[峰会海报](https://eri-summit.darpa.mil/docs/ERIPoster_Designs_IDEA_UCSD.pdf)支持 OpenROAD 的归属与负责人。保留 2018 年 7 月的时间精度 |
| TTGF0p2 | [社区实测清单](https://tinytapeout.com/chips/silicon-proven/)也列出 VGA 屏保。4 月 30 日是[报道日期](https://tinytapeout.com/news/wafer-space-gf180/)。具体测试日和整批表现未确认 |

共增加 7 个来源，补充 7 个事件，保留 198 篇报道、507 个事件与 5,568 项投稿的原有计数。新增出处不自动成为新的新闻、事件或批次。

## 111　按原文日选稿

| 专题 ID | 截止日与范围 | 选入报道 / 期内报道 | 选题角度 |
| --- | --- | --- | --- |
| layout-after-checks | 2026-12-22 单日 | 2 / 5 | 数字时序收敛与模拟版图压力测试 |
| adc-evidence-week | 2026-12-18 至 24 日 | 2 / 13 | 版图后仿真与设计目标的证据边界 |
| open-flows-july | 2025-07-01 至 31 日 | 2 / 3 | 当月会议和一篇回顾早期试用的更名公告 |

新样刊的 `selection` 四语字段说明选稿理由。每段必须引用期内发表的报道，附同一事件的来源。早于窗口的事件标作背景，同篇报道跨事件只计一次。定稿时复核证据摘要，窗口改变、证据修订或撤回会使旧样刊退出公开列表。未采用该字段的原有三篇专题沿用事件口径。ECOS 材料更新后已复核旧月度专题的证据摘要，正文保留。

在仓库根目录执行 `pnpm insights:proof` 检查所有证据摘要和四语选稿草稿，执行 `pnpm dataset replay` 回放已签版本。回归测试见 [数据与撤回](../tests/report-evidence.test.ts) 及 [浏览器互查](../tests/e2e/report-evidence.spec.ts)。这些样刊由编辑选择，不承诺每日发刊。任务 39 和任务 45 持续运营验收保持暂缓。
