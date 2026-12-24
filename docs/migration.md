# 素材迁移与审核

[查看核对报告](migration-report.md) · [原文行段对照表](../data/library/mapping.tsv) · [清单和校验值](../data/library/manifest.json)

本次把 [b68c07e 的 info.md](https://github.com/retroSoC/material/blob/b68c07ee6dde988c7bd29c81e10c86cc0c44afa0/info.md) 全文迁入 [data/library/](../data/library/)。原文在根目录按原样保留，作为冻结的档案和旧链接入口。新整理的事实及译稿按[数据规范](data-model.md)维护。三个预览案例继续从顶层 YAML 和配对 Markdown 读取，网站不会自动载入迁移目录。

## 复现

在仓库根目录使用锁定的 Node 和 pnpm 版本。安装依赖后，迁移及校验均可离线完成。

```sh
pnpm install --frozen-lockfile
pnpm migrate
pnpm migrate:check
pnpm check
```

- `pnpm migrate` 解析原文、生成索引、运行审计，最后写入派生文件。重复执行应显示零文件变化。仅更新内容有变化的文件。
- `pnpm migrate:check` 在内存中重新生成数据并逐文件比对，不写文件。缺失、过期或意外文件都会令检查失败。`pnpm validate` 和 CI 已包含此检查。
- `pnpm check` 运行类型、单元、数据、构建与端到端检查。审核发现与程序错误分开。已登记的资料分歧可以随档案保留，不自动进入网站。

## 如何追查一条记录

1. 通过 `mapping.tsv` 的 `start` 和 `end` 查到原文行段和记录 ID。每个原始行号只属于一个片段。`kind` 指向同名 JSONL 文件，表头、说明和格式行统一放在 `context.jsonl`。`headings` 指向该行段的上级标题行号。
2. 在 `milestone`、`detail`、`metric`、`tapeout`、`account` 五个文件中查原始字段。`targets` 指向 `entries.jsonl`，同条记录可涉及多个主题。`sources` 指向 `sources.jsonl`，保留原始 URL、不同写法和反向引用。账号索引只根据名称栏的明确账号或已记录的归并决定建立。`indexRefs` 只表示原帖路径与索引中的账号匹配。
3. 查 `entries.jsonl` 中的 `records`、`measures` 和 `preview`。它们分别关联原记录、结构化观测和已有双语样例。主题对象按共同事实或同一报道对象归档，保留全部独立帖文。主题的来源列表是成员引用的并集，使用具体主张时需回到原记录确认依据。
4. 查 `review.json` 中的 `issues` 和 `candidates`。`hold` 表示当前暂停使用有分歧的字段，`gap` 表示证据缺失，`explained` 列出已有解释。条目携带的 `holds` 提醒编辑核查关联材料。`measurements.jsonl` 单独标出涉及统计的暂停项。

例如，第 39、113、147 和 556–558 行都关联 `tt01`。`tt01-opens` 与 `tt01-closes` 分列开放和截止日。第 556 行的日期仍是原报道日期。统计只读取 `tt01-designs` 的一条观测。第 126、711、844、849 和 871 行共同对应 `chipathon-2023`，按国家保留文章摘记，按赛事保留一项队伍数。第 409 行则关联雁栖湖流片和回片两个不同月份。

## 数据边界

- 对行段保留 UTF-8 原文的 SHA-256。记录 ID 取类型与内容摘要，同文重复出现时追加序号。来源 ID 取规范化后的链接标识。可复用的主题和预览 ID 独立于行号。原文行号只在当前基准中作为定位依据。
- `context.jsonl` 保存原始说明、表头、八行定性热度、制图建议、区域缺口、账号更正和附录。热度单元格不能推算参与人数。批次继承第 143 行列出的来源及读取日。截止日期不代表流片完成。
- `date.raw` 保留原文。`date.parts` 区分年、月、日、连续区间和分散日期，保留注记。没有日期的记录使用空数组。除明确拆分的事项外，不把正文中出现的每个日期都升级为事件。`entries.date` 只在有明确依据且需要区分时提供。
- `measurements.jsonl` 保存结构化数值、日期、单位和限定词。每条量化原文另保留 `value` 与拆分片段。批次及量化表中重复的同一设计数只保留一个观测。缺失值不是零，星号保留原表限定。回顾中的累计数据、分批数据和统计范围不同的数值不可直接相加。
- 这里没有对 455 个来源逐条重新联网核验。所有内容仍须经过原始证据、作者归属、翻译及双语编辑审核。资料已入库与允许公开是两个独立状态。

## 判断依据

[解析器](../tools/migration/parse.ts)区分原始行段和 URL。X 帖子按数字 ID 归并，LinkedIn 的活动链接按活动 ID 归并。普通网页保留路径和有意义的查询参数，例如 Wiki 页名。只有同名账号、完全一致的材料或[明确审阅的对应关系](../tools/migration/links.ts)才能归并。其余相近文本用规范化后的字符三元组做 Dice 比对，相似度达到 0.50 时列入复查，保留候选对及理由。

[检查规则](../tools/migration/audit.ts)检查采集日、年份分区、原帖时间、账号路径、批次状态和可比的投稿数。对于语义问题，另将人工可追查的原文行、证据和处理理由写入核查结果。以下几项尤其需要区别对待。

- [ECOS 的提交回顾](https://x.com/openecos/status/2059598128500920524)与[分片测试结果](https://openecos.com/en/news/20260922_1st_55nm_tapeout_results)的计数对象未必相同。未确认前不将集成核数等同于独立项目数。
- [FOSSi 的 LibreLane 公告](https://fossi.foundation/blog/2025-08-17-librelane)页面署期是 7 月 17 日。网址中的月份和社交媒体发文时间分开保存。
- [X ID 文档](https://docs.x.com/fundamentals/x-ids)及 [LinkedIn 时间戳分析](https://maynier.eu/blog/2025/08/02/timestamps-and-linkedin/)用于核查候选日期。ID 按大整数处理并换算为新加坡时间。不同平台的显示时区或活动时间可能与记录语义不同，故只标记差异，不自动改日期。

## 后续修订

派生数据和报告均可重建。修改映射请编辑 `tools/migration/links.ts`，修改统计解释请编辑 `measurements.ts`，修改审核结论请编辑 `audit.ts` 并保留证据。不要直接改生成结果。

变更原文基准时先审阅 Git 差异，再核对行号映射、日期解释、数量与对应测试。当前导入器在输入摘要变化时拒绝按旧行号套用决策。每次生成都会用五类结构化记录和上下文反向还原全文，对照每个片段及整个文件的摘要。统一 CRLF 为 LF 后必须完全一致。
