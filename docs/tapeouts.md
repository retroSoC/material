# 流片批次与投稿统计 · Shuttle records and submissions

[工艺缺口与制造阶段的证据表 · Process and stage evidence](phase5-evidence.md)

运行 `pnpm tapeouts:report`，按最近一次已发布的双语快照生成只读 JSON 报告。报告列出上下级批次、直接关联的事件与报道、计数指标及证据 ID。编辑中的数据不参与计算。报告不会更新公开文件。

Run `pnpm tapeouts:report` for a read-only JSON report from the latest published edition. It lists parent and child runs, directly linked events and reports, metric and evidence IDs. Draft edits do not change this report.

| 字段 / Field | 口径 / Meaning |
| --- | --- |
| records | 用户选中的唯一批次 ID 数，含承载批次。Distinct selected records, including hosts. |
| statuses | 承载、已提交、征集、取消分别统计。Host, submitted, open and cancelled are distinct recorded states. |
| measured | 有投稿指标的已提交批次数。Submitted runs with an explicit measurement. |
| submissions | 每个已提交批次的投稿项目数只加一次。无指标时为 null。Sum of measured submissions, once per submitted run. No measurements yields null. |
| gaps | 缺工艺、日期或投稿数的 ID。承载记录不要求子批次字段，投稿数仅检查已提交批次。Missing process, date or submission IDs. Hosts are excluded, and counts apply only to submitted runs. |

TT01 挂靠 Google MPW7，152 个投稿项目只计入 TT01。投稿量是各批次记录值的合计，不能据此推算独立设计数量或成功制造次数。TT10 已取消，个人计划的发布日期不作批次日期。征集窗口经过截止日后不再列为开放机会，批次保留最后一次核实的日程。年份取直接关联的非计划事件起止日期及征集窗口端点，不借用新闻发布时间或子批次日期。

TT01 contributes 152 submissions once, even when Google MPW7 is selected too. Totals measure reported submissions, not unique designs or completed fabrication runs. A proposal for cancelled TT10 contributes neither a submission nor a run date. After a deadline, a call leaves the open opportunities list while its verified schedule remains available. Year filters use endpoints of directly linked non-plan events and call windows. They exclude news dates and dates of child runs.
