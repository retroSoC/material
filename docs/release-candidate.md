# 首发候选版验收记录

2026-12-24，编辑 maksyuki 批准校样 `452cb3e6` 的九个批次。[生效快照](../editorial/history/000001.json)固定了中英文、事实、术语与界面版本。[审核决定](../editorial/reviews/)记录原始证据核对结果。这里的版本 1 指内容版本，线上部署另有提交号和产物编号。

| 范围 | 核对结果 |
| --- | --- |
| 迁移 | 原文 2,128 行，715 条原始记录，578 个整理后的条目，未映射 0 条 |
| 首发关联 | 36 条原始记录至少有一个目标关联首发内容，另 679 条留在编辑库。部分原始记录拆成多个目标，按原行去重。 |
| 编辑 | 9 批生效，批次待审 0，首发缺译 0，过期审核 0。未选入的素材依然需要独立核实和编辑。 |
| 内容 | 17 个百科条目、19 个事件、14 篇报道、17 个来源。两种语言共用事实 ID。 |
| 页面 | 中文和英文各 56 页，另有根目录跳转和错误页。桌面与移动宽度合计检查 224 次，站内目标 132 个，片段链接 160 个，错误 0 个。 |
| 待核项 | 编辑库有 7 项暂停使用、7 项证据缺口和 7 项已解释差异。另有 11 组近似匹配供复核。首版没有采用暂停汇总的数字。 |

## 核验与取舍

共检查 17 条来源。下表的 16 条来源可于 2026-12-24 打开。另 1 条原帖在下节单列。原始出处、已有查阅日期和原文行号见[来源清单](../data/sources.yaml)。

| 项目 | 证据与处理 |
| --- | --- |
| Magic | [伯克利报告](https://www2.eecs.berkeley.edu/Pubs/TechRpts/1983/5295.html)只标 1983 年。[ISPD 回顾第 2 页](https://www.ifte.de/mitarbeiter/lienig/ISPD24_Krinke_pp137_142.pdf#page=2)支持开发始于 1983 年 2 月。 |
| LEON、OpenCores、RISC-V | [AB Open 回顾](https://abopen.com/news/digital-fossils-a-history-of-free-and-open-source-silicon/)区分 1999 年的社区起源和 10 月的模型发布。[RISC-V 回顾](https://riscv.org/blog/14-years-of-risc-v-a-journey-of-innovation-and-firsts/)说明 2010 年的起点早于命名。 |
| SKY130、Open MPW、OpenLane | [FOSSi](https://fossi-foundation.org/blog/2020-06-30-skywater-pdk)记录工艺公告。[开征公告](https://www.skywatertechnology.com/google-partners-with-skywater-and-efabless-to-enable-open-source-manufacturing-of-custom-asics/)确认工具当时已可用。[首轮结果](https://www.skywatertechnology.com/first-google-sponsored-mpw-shuttle-launched-at-skywater-with-40-open-source-community-submitted-designs/)列出 40 个名额。 |
| Tiny Tapeout | 对照 [TT01 报道](https://tinytapeout.com/news/tt01-launch/)、[官方批次表](https://tinytapeout.com/chips/)和 [IHP 试验报告](https://tinytapeout.com/news/ihp-pdk-partnership/)。TT01 开放、截止和报道分别在 2022 年 8 月 17 日、9 月 1 日、9 月 4 日。152 项只统计一次。IHP 的 24 项另列。 |
| 香山、一生一芯 | [香山记录](https://docs.xiangshan.cc/zh-cn/latest/tapeout/)以月记录 2021 年 7 月交付流片和 2022 年 1 月回片。[项目概述](https://ysyx.oscc.cc/project/intro.html)与[国科大报道](https://news.ucas.ac.cn/kyrw/aecc101ef2054a1d849a1d10f479e5e0.htm)区分启动、成果发布与文章日期。 |
| iEDA、ICS55、ECOS | [iEDA 论文](https://arxiv.org/abs/2308.01857)所述三颗芯片是两种工艺的合计。[ICS55 文档](https://icsproutpdk.openecos.com/zh-cn/latest/)把首次发布记到月，页面的发文日未知。[ECOS 报告](https://openecos.com/en/news/20260922_1st_55nm_tapeout_results)支持板级测试及 UART1、I²C 异常。 |

### 单独复核的原帖和数字

- 2026-12-24 自动访问 [TT10 原帖](https://x.com/maksyuki/status/1889856202001273007)失败。编辑复核[作者身份](https://github.com/maksyuki)和原帖后批准。保留原帖日期 2025-02-13，标注投稿意向。官方批次表显示取消，未计入完成流片。
- [ECOS 计数差异](../data/library/review.json)涉及 GDSII 提交回顾中的 26 核和回片报道中 4、13、13 个位置。后者合计 30 个集成位置。两者无法直接推出独立设计数，保留两种记录，暂停汇总。首发采用独立核对的板级测试事实。

## 从同一提交复现

使用仓库固定的 Node 和 pnpm，安装锁定依赖和 Playwright Chromium。Windows PowerShell 下运行以下命令。已有受支持的 Chrome 时可以设置 `PLAYWRIGHT_CHANNEL=chrome`。

```powershell
pnpm install --frozen-lockfile
$env:SITE_BASE = '/material/'
$env:SITE_ORIGIN = 'https://retrosoc.github.io'
pnpm validate
pnpm check
pnpm release:verify --launch --screenshots
```

- `pnpm validate` 会重新计算迁移结果并比较文件。按[原文映射](../data/library/mapping.tsv)的起止行或 `rowId` 查目标，沿 [entries.jsonl](../data/library/entries.jsonl) 的 `preview` 和 `holds` 找关联内容与暂停项。一条记录可能只选入部分主张。
- `pnpm check` 包含真实发布包检查。额外的 `--launch` 只用于复现首版，要求首批案例和签核与当前草稿完全吻合。后续普通修订仍可保留上一对生效文本。
- `.cache/release/report.json` 包含逐行映射、批次状态、版本和浏览器检查。`proofs/v1/` 生成只读双语校样，`files.json` 保存每个产物的指纹。`--screenshots` 另存桌面和手机宽度截图。手机宽度属于模拟，未使用实体手机。
- 只有 `.cache/editorial/public/` 可以作为发布产物。`dist/` 是编辑预览。`manifest.json` 列出实际页面、记录与内容版本。复查时将托管工作流的提交与该次构建指纹配对，避免混用不同环境的构建结果。
