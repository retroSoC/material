# 项目与批次复核 · 任务 89–91

复核基准为 [v100](phase10-projects.md) 和 [冻结的 v99 清单](../tests/phase10-v99.json)。v101 更新了 102 个项目和 11 个子批次，新增 104 个来源。58 个有关联的编辑批次逐批核对并在同一版生效，避免同一实体出现不一致的快照。

## 项目覆盖

| 统计对象 | v100 | v101 |
| --- | ---: | ---: |
| 项目 | 114 | 114 |
| 已按三语复核用途 | 12 | 114 |
| 至少一项功能有据 | 58 | 92 |
| 有版本或模块说明 | 66 | 85 |
| 至少有一层技术证据 | 65 | 82 |
| 至少有一层明确开放 | 61 | 78 |
| 有硅片进展记录 | 18 | 26 |
| 有实测记录 | 4 | 5 |

- **89**　按 v99 分组核对 13 个缺功能、5 个缺层证据及 39 个两项均缺的项目。57 个项目均有三语取舍说明。
- **90**　复核另 45 个已有两类记录的项目。连同试点及补缺组，核对 v99 全部 75 个原功能关联和 67 条技术层记录。现有 141 个逐功能引用，统计分母仅含项目。仅技术对象的 PDK 标签继续沿用专门的工艺档案。
- **91**　复核 5 个母批次下的 11 个子批次。保留已有 32 条阶段记录，新增 11 条。34 个非母批次均有阶段依据。31 条投稿指标合计 5,568，母批次不重复计数。

114 个项目共 684 个“项目 × 技术层”组合。94 个开放，4 个部分开放，241 个不适用，345 个证据不足。82 个有技术层证据的项目包含仅部分开放的项目。其余 32 个项目不据此判为封闭。

## 如何核对

`pnpm exec tsx tools/project-audit.ts` 导出最新草稿的逐项 TSV，增加 `--public` 时逐组比较签核构建和草稿，复查角色索引。按 `group` 区分项目、批次和原无事件关联对象。项目行的 `evidence` 给出用途、功能、分层及阶段的来源 ID。各阶段的 `asOf` 代表证据日期，具体语义以相应说明为准。

| 子批次 | 母批次 | 提交依据日期 | 原始资料 |
| --- | --- | --- | --- |
| TTSKY26b | ci-2605 | 2026-06-13 | [tapeout-ci2605](https://github.com/TinyTapeout/tinytapeout-sky-26b/releases/tag/tapeout-ci2605) |
| TTSKY26c | ci-2609 | 2026-09-09 | [tapeout-ci2609](https://github.com/TinyTapeout/tinytapeout-sky-26c/releases/tag/tapeout-ci2609) |
| TTIHP26b | ihp-2609 | 2026-09-21 | [tapeout-2609](https://github.com/TinyTapeout/tinytapeout-ihp-26b/releases/tag/tapeout-2609) · [提交公告](https://tinytapeout.com/news/ttihp26b-closes/) |
| TTSKY26d | ci-2612 | 2026-12-01 | [tapeout-ci2612](https://github.com/TinyTapeout/tinytapeout-sky-26d/releases/tag/tapeout-ci2612) |
| TTSKY26e | ci-2612 | 2026-12-01 | [tapeout-ci2612](https://github.com/TinyTapeout/tinytapeout-sky-26e/releases/tag/tapeout-ci2612) |
| TTGF26c | ws-run-3 | 2026-12-07 | [tapeout-ws2612](https://github.com/TinyTapeout/tinytapeout-gf-26c/releases/tag/tapeout-ws2612) |
| TTGF26d | ws-run-3 | 2026-12-07 | [tapeout-ws2612](https://github.com/TinyTapeout/tinytapeout-gf-26d/releases/tag/tapeout-ws2612) |
| TTGF26e | ws-run-3 | 2026-12-07 | [tapeout-ws2612](https://github.com/TinyTapeout/tinytapeout-gf-26e/releases/tag/tapeout-ws2612) |
| TTGF26f | ws-run-3 | 2026-12-07 | [tapeout-ws2612](https://github.com/TinyTapeout/tinytapeout-gf-26f/releases/tag/tapeout-ws2612) |
| TTBOAT26 | ws-run-3 | 2026-12-11 | [tapeout-ws2612](https://github.com/TinyTapeout/tinytapeout-boat-26/releases/tag/tapeout-ws2612) |
| TTGF26g | ws-run-3 | 2026-12-12 | [tapeout-ws2612](https://github.com/TinyTapeout/tinytapeout-gf-26g/releases/tag/tapeout-ws2612) |

除 TTIHP26b 采用提交公告日外，日期均取 Tiny Tapeout 对应该批次的正式送制包发布日期（UTC）。TTIHP26b 公告日期为 9 月 21 日，正式提交包发布于次日。草稿、征集截止时间、预计到货或预计发货不替代这些证据。发布送制文件本身无法确定工厂签收日或制造进度。

## 边界和差异

- [TinyQV 第 039 项](https://wafer.space/tinytapeouts/ttgf0p2/ws-run1-ttp2/projects/039.html)的[收录记录](https://github.com/TinyTapeout/tinytapeout-gf-0p2/blob/7416232bbc6b59ebd6b3665de3b2da161c1819d3/projects/tt_um_MichaelBell_tinyQV/commit_id.json)指向 `05c3ee5be9`。与后续 `82c1b8df96` 比较，确认 `src/project.v` 的 Git 文件对象相同。层证据与许可均绑定收录版。
- GLayout 仓库许可和子包标记存在差异。KianV 的 ALU 文件有独立声明。UNIC-CASS 联合版与独立 PLL 分开标注。cocotb 的维护文档和包元数据分别列出六人及五人。
- [SCL](https://www.scl.gov.in/pdk.html) 明确称其 1.2 µm PDK 开源。[下载验证公告](https://www.pib.gov.in/PressReleasePage.aspx?PRID=2288610&lang=1&reg=48)描述的是计划，实际执行情况及完整再利用条款待核。
- 本轮 8 个仅有 X 来源的项目依据原素材的具名摘要和既有签核复核，页面列出对应行号。未重新读取的原帖不能用于扩大许可、流片或测试结论。
- TT10 已取消，retroSoC 的投稿意向仍保留。ECOS 仅记录 T1 和 T2 的锁相环实测，TTSKY25b 的回片仅限 SimProc 样品。
