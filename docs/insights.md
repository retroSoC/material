# 43–44 四语专题与读者反馈 · Insights and reader feedback

## 读者入口 · Reader paths

首页和页脚均可打开 /zh/insights/ 与 /en/insights/。归档按截止日期降序排列。编辑指定第一篇为首页推荐，列表顺序与推荐位置分开。中英文共用文章 ID、时间窗、引用和版本。全站搜索可用任一语言的标题找到当前语言的专题。

Open Insights from the homepage or footer. The archive sorts by cutoff, with a separately featured lead. Switching languages keeps the issue and its evidence IDs. Search with either title to open the local-language article.

| 期次 / Issue | 截止 / Through | 事件 / Events | 报道 / Reports | 未标日期 / Undated | 日期跨界 / Uncertain |
| --- | --- | ---: | ---: | ---: | ---: |
| [从开放 PDK 到真实回片](../data/insights.yaml) · from-pdk-to-silicon | 2026-09-30 | 10 | 4 | 2 | 2 |
| 验证从哪里开始？ · verification-week | 2026-12-21 | 20 | 8 | 2 | 4 |
| 从课堂到实现 · learning-in-2025 | 2025-12-31 | 85 | 34 | 2 | 0 |

这些数字来自第 68 版校样与第 69 版签核构建。事件数按事件起始日，报道数按原始来源发布日期。周选包含截止日在内的七天。月度专题与年度回顾从月初或年初起算。年、月精度的日期只有完全落入窗口才计入。早期案例标为背景。未标日期和跨界项目单列，均不进入本期总数。

Counts are calculated from the current reviewed archive using event start dates and source publication dates. A week ends on the chosen cutoff and includes six preceding days. Month and year start at their calendar boundaries. Partial dates must lie completely inside the window. Background cases, undated records and boundary overlaps do not contribute to the period totals.

## 编辑流程 · Editorial workflow

1. 运行 pnpm intake digest 选取已有签核版本，按 week、month 或 year 复核候选与原始出处。编辑工作目录只在本地使用。不要向公开仓库提交原文快照。
2. 编辑 data/insights.yaml。每篇使用唯一 ID、period、until 和四语 title、intro。每节用 event 关联单一事件，选填 news 和 run。sources 至少列出一个可支撑本节的来源，另填四语 heading 与 body。只写经过核实的编辑叙述。
3. 首次编写时用 64 个零作临时 pin 字符串。运行 pnpm insights:proof 核对按期生成的两份原始报告草稿和一份对照校样。产物在 .cache/insights/v版本号/。同名但有改动的文件需先保留到其他目录。仅在核对原文和所有引用后，才把输出的证据摘要填回 pin。
4. 运行 pnpm build 检查草稿。专题正文参与全站界面版本计算，变更会使旧签核失效。编辑核对四语、单位、时间和证据后，按[编辑操作指南](editorial.md)明确签核。签核确认文章和界面，不能用证据摘要替代签核。
5. 发布构建只把当前仍可核对的专题放进隔离目录。缺少关联记录、证据内容变化、时间超界或版本不一致时，文章从首页推荐、归档、详情、站点地图和搜索输出移除。处理更正时先恢复证据、复核文字和新校样，再签核。所有文章均失效时，栏目入口和列表一并隐藏。

Use the digest to select material, then review all four translations and evidence pin. An issue needs at least one event inside its period. A cited report must refer to that event and include its source. An attached shuttle must match the event. The pin covers event, report, shuttle and source content. The editorial review also binds the complete issue file to the interface revision. When evidence changes, rebuild against the latest release and re-review the issue before restoring it.

## 订阅与纠错 · Changes and corrections

在“我的关注”点击“只看变更”。同一报道命中多个筛选组合仍只显示一条。更正旁的链接进入对应记录并展开纠错区，可核对记录 ID、版本、原出处。更换来源后核查链接同步变化。点击生成草稿不发送信息，公开提交仍需读者另行操作。浏览器仅保存关注和已读状态，不保存纠错正文。

Use Changes only to isolate updates. A corrected story links to its correction panel. Inspect the displayed edition and original source. Invalid input and an outdated release have separate messages. Only the reader can submit the draft externally. Marking an update read applies across both languages in this browser.

## 问答与回归 · Questions and regression tests

```powershell
pnpm insights:proof
pnpm knowledge ask zh 'TT10 何时重新开放？'
pnpm knowledge ask en 'Which country hosted ORConf 2012?'
pnpm knowledge ask zh 'TTIHP27a 采用什么工艺？'
pnpm test:unit tests/knowledge.test.ts tests/knowledge-independent.test.ts tests/insights.test.ts
pnpm check
```

保留第 64 版的[原 40 对问题](../tests/knowledge-cases.ts)，用第 68 版的[另 20 对问题](../tests/knowledge-independent.ts)独立检查。新题包含 14 对可答题和 6 对需要保留未知或加限定语的问题。TT10 取消记录不能回答未来日期。TT02 回片报告只能给出已知上界。地点问题仅按有活动场地证据的记录回答。会址不能证明参会者来源或制造地点，工艺配置不能确定 PDK 发布日期，取消记录也不能代替取消日期。两套结果分开报告，不能用于推断自由提问的总体准确率。

Keep the 40 original pairs at revision 64 separate from the 20 new pairs at revision 68. Check expected values, IDs, source URLs, language and status. A cancellation does not establish a future opening. A bring-up report can bound the return date without identifying the precise delivery day. Run the correction and withdrawal scenarios in disposable fixtures only.
