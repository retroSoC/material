# 36–38 采集范围、修订分流与本地提案 · Intake pilot

从仓库根目录执行。此轮只做本地试点。命令不会安装定时任务，采集器不持有签核、发布或合并权限。工作单、来源指纹和编辑判断留在被 Git 忽略的专用状态目录。不得保存第三方文章正文、账号凭据或个人信息。

## 36　预览采集范围

```sh
pnpm intake sources check
pnpm intake tick --scope pilot
pnpm intake tick --scope yosys-releases,xiangshan-blog
```

不传 --execute 时只读，不联网。pilot 固定选择 yosys-releases、xiangshan-blog、tiny-news、lowrisc-news。也可传逗号分隔的已启用 ID。显式空清单、空成员、重复、未知或已停用项会报错。不带 --scope 的原有手动 tick 仍按整个启用列表计划。不要用它代替四源试点。

| 字段 | 含义 |
| --- | --- |
| scope、excluded | 选中和排除的来源。排除来源不发请求，不推进游标 |
| eligible、sources | 按频率到期的来源、扣除当天已经记录的来源后交给采集器的列表 |
| runnable、paused | 可发请求、达到连续失败阈值的来源。STOP 和时间窗仍有优先权 |
| missingByFeed、missing | 每个日更源从首次纳入起缺少记录的日期，以及这些日期的并集。旧日志缺少范围时按旧的全量模式解释 |
| mode、plannedDate、window | 手动采集 manual、显式补采 resume、手动调度 tick、外部排程标记 scheduled 或模拟 drill。日期按北京时间归档 |
| sources[].result | paused 未尝试。failed 请求或解析失败。empty 无窗口内内容，unchanged 未修改。ok 时另看 observed、added、revised 和 held |
| elapsedMs、modelCalls、machineCost | 毫秒为运行耗时，采集器的外部模型调用为 0。机器成本未知时保留 null |

在实际运行环境、账户、责任人和预算另行确定后，才由外部排程器使用 `pnpm intake tick --scope pilot --scheduled --execute`。相同参数去掉 --execute 可预览。每次调用按当时最新的日期、锁与状态重新计算。--scheduled 是调用方声明，需要对照独立调度日志。不能用手动运行或 14 日模拟替代任务 39。

实际 tick 会在 .intake/operations.json 保存逐日、逐源数据和当次队列快照。原有 .intake/state.json 保留最近 100 次运行，包含手动补采。失败与暂停单独核对，按[运营手册](intake-operations.md)单源恢复。不要通过删除状态重新计数。

## 37　按当前修订分流

```sh
pnpm intake queue --status pending --json
pnpm intake queue --status routed --json
```

从候选组取完整 id 和 version，在 .intake/example.triage.yaml 中准备一项决定。示例中的标识需替换为实际摘要。所有判断仅用于本地队列。

```yaml
group: "<候选组的完整 id>"
version: "<候选组的完整 version>"
outcome: link-event
event: ics55-release
reason: "同一套件，同一发布月份，官网报道另有发布日期"
minutes: null
```

```sh
pnpm intake triage --batch example
pnpm intake triage --batch example --apply
```

第一条只预览。第二条在写入锁内重读候选，核对版本并追加决定。只有 link-event 需要现有 event ID。new-event 表示新事件，need-evidence 表示待补证，reject 表示驳回，correction 表示更正交接。补证后可再次分流，同一版本仅首次分流计入时效。驳回和待补证的组不能生成新校样。退役出处须单独核对。关联事件、引用来源发生更正或撤回时，旧回执保留，候选重新进入优先队列。无法确认重新入队时间时不计算逾期。非空 reason 只供编辑使用，不写入公开文件。

- firstSeen 保留原始入库时间。queuedAt 是当前组最后一个成员的当前修订入队时间。重抓相同指纹不延后计时，新修订保留原决定并重新排队。旧记录的多次修订缺少可靠时间时保留 null。
- workload 是整个队列的统计。pending 仅含尚未分流的新工作，known-source 单独保留；routed 包括已分流工作。overdue 使用等待时间大于或等于 48 小时的已知项，unknown 另列。oldestWaitMs 不用优先级队首代替。suggested 最多列 20 项。
- daily 按北京时间列出决定次数、首次分流、逾期、未知时间、已知编辑分钟数与缺少时长的次数。minutes 填 0–1440 的实际分钟数，无记录时填 null。缺失项不能解释为零工时。

## 38　两条双语校样路径

沿用[工作单步骤](intake-editorial.md)，每次只选择一组并完成中英文标题、摘要、复核说明。运行 extract 后，逐项检查原文、归因、日期和实体，保存 locator、source 指纹和 supported 判断。check-facts 给出事实与校样摘要。对照原文决定是否满足 originalChecked 和 safeForPublicReview，不能从分流决定推断。

| 路径 | 允许的范围 | 验收 |
| --- | --- | --- |
| 新事件 | 已登记 LibreLane 或 SiliconCompiler 的正式数字版本，单一已有实体，先分流 new-event。沿用正式版提案字段 | 一条来源、一个 release 事件、一篇报道和明确的批次引用。保留标签、原始发行 ID 和 published_at |
| 追加报道 | ECOS 中文官网，单条已核实报道指向已有 release。先分流 link-event，在提案中用 existingEvent 指定同一个 ID，去掉 kind、eventTitle、eventSummary | 只增加来源、报道和批次选择，不改原事件。实体与事件匹配，ECOS 为事件主体或关联方。context 主张的 on 保持原事件精度，locator 定位到正文 |

例一使用 [LibreLane 3.1.1](https://github.com/librelane/librelane/releases/tag/3.1.1)。例二使用 [ECOS 中文公告](https://openecos.com/news/20251020_icsprout55_pdk_release/) 和 [ICS55 既有事件](https://retrosoc.github.io/material/zh/events/ics55-release/)。2025-10-20 是报道发布日期，事件保留 2025-10。没有足够证据的优先级和性能结论留待复核。

```sh
pnpm intake propose --batch example --dry-run
pnpm intake check-facts --batch example
pnpm intake stage --batch example
```

stage 输出拟追加的 records、共享批次 related、发布基线 baseline、是否复用事件 linked 及 localOnly。新增路径仅预览，--apply 与 PR 交接均拒绝。原 Yosys 授权边界保持独立。多来源、冲突、预发布、原文改稿、历史 URL 重用、制造或回片判断、新实体和未解决主张转人工复核。工作单和样例不属于公开发布快照。

## 本地复验 · Verification

```sh
pnpm test:unit tests/intake
pnpm intake replay --fixture pilot --twice
pnpm intake drill
pnpm validate
pnpm check
```

The four-feed pilot is opt-in. Preview tick without --execute. Record routing by the full group ID and revision, keeping unknown times and costs explicit. A new revision resets the review clock. Both additional proposal paths are local only. Neither grants editorial approval or submits a PR. A controlled host and natural scheduling evidence belong to task 39.
