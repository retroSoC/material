# Phase 7 工程验收 · Engineering acceptance

本阶段包含 [56–58](phase7-search.md)、[59–61](phase7-reader.md) 和 [62–64](phase7-evidence.md)。任务 65 核对固定样本和交付时的有效版本。任务 39、任务 45 的持续运营验收继续暂缓。本轮不运行采集、定时任务或公网模型服务。

## 签核版本 · Editions

| 项目 | v76 基线 | v80 |
| --- | ---: | ---: |
| 百科条目 | 184 | 184 |
| 事件 | 498 | 506 |
| 1999–2009 年事件 | 7 | 13 |
| 报道 / 已报道事件 / 直接关联 | 196 / 212 / 218 | 196 / 212 / 218 |
| 双报道事件 / 多事件报道 | 6 / 21 | 6 / 21 |
| 技术案例 / 直接关系 | 5 / 10 | 10 / 18 |
| 非空技术目标组合 | 63 | 2,047 |
| 非空功能组合 | 255 | 255 |
| 有阶段证据的非母批次 | 12 / 34 | 21 / 34 |
| 全部批次 / 有投稿指标的批次 | 56 / 31 | 56 / 31 |
| 投稿项目数合计 | 5,568 | 5,568 |
| 人物和组织中尚未关联事件的条目 | 21 | 8 |

技术目标组合包括没有命中项的查询。两版分别枚举 6 个和 11 个技术目标的所有非空子集。功能筛选使用同一组 8 项定义对比两版。阶段日期是证据上界。新增记录不改变既有批次的投稿统计。

- v77、v78 和 v79 的七类档案及百科正文没有变化。界面签核包含问答证据日期约束和同设计配对修正。
- v79 → v80 增加 8 条，23 条已有记录补充出处、角色、技术关系或批次进度，删除 0 条。29 条间接引用需刷新，不重复计入修改。独立的工艺配置索引含 4 个套件、5 条工具说明。
- 10 批签核涉及 161 个去重来源。未变化的来源记录按内容指纹复用既有原文和身份审核。未成功读取的社交帖不用于建立新的贡献关系。

The seven archive groups and wiki text are unchanged across v76–79. Version 80 adds eight events and enriches 23 records. It removes none. A further 29 dependent records need refreshing. The PDK supplement is separately verified and excluded from archive-change counts. See the [candidate ledger](phase7-evidence.md) for unresolved attributions and dates.

## 固定回放 · Reproduction

1. 用 `pnpm validate` 核对生成的 Schema、迁移输出和签核历史。用 `pnpm insights:proof` 在本地核对专题与报告草稿。三个专题的证据指纹与 v80 一致。
2. 用 `pnpm check` 检查类型、单元测试、构建、桌面及手机模拟和公开文件。关键回归位于 `tests/knowledge-browser.test.ts`、`tests/news-years.test.ts`、`tests/reader-connections.test.ts`、`tests/kit-answers.test.ts`、`tests/phase7-evidence.test.ts` 与 `tests/phase7-consistency.test.ts`。
3. 保留原有 80 对问题和预先冻结的 20 对改写题。历史版本的差异题在相应版本测试，当前版不会回放已退役的正文。比较两端的状态、事实 ID、限定语和每项原文链接。60 组年份筛选覆盖两种语言、两种年份依据和 15 种年份值。
4. 在隔离发布测试中更改或撤回小样本，检查检索、关注提醒和不可用状态。对过期版本、摘要不符、断网、恢复和语言切换单独测试。真实发布历史保留。

第 80 版签核包的 Chromium 本地回放中，每种语言的 100 次提问分别得到 66 次直接回答、7 次限定回答、4 次前提纠正、23 次证据不足和 146 条逐项引用。新增的 14 对可回答样本全部命中，6 对边界样本全部拒绝无依据的推断。配置说明和新增技术交集另测，未并入 100 对基准。

普通搜索和切换到提问时未请求问答数据。首问读取 1,268,214 字节，包含两次版本入口、清单、档案、配置和上版差异，未计脚本、字体或压缩效果。四次本机回环测量使用中文及英文的 1320 和 390 像素视口，首问 225–289 ms，复问 47–181 ms。复问重查入口，复用同版档案和配置。手机为模拟视口，时延仅代表本机样本。

Local Chromium replay of v80 used 100 prompts per language, including 14 answerable holdouts and six boundary cases. All holdouts matched their expected records and sources. The first question read 1,268,214 raw data bytes. Four loopback samples took 225–289 ms for the initial request and 47–181 ms for the follow-up. These are local desktop and mobile emulation measurements.

## v81　独立复审修正 · Review corrections

本版只修正问答。档案新增、修改、撤回和引用刷新均为零。文章与论文日期限定于文献，设计的流片日期不能归给参与者、工具或工艺。若工具证据已撤回，变体资料仍可查询，工具问题返回证据不足。

第 81 版两种语言的 100 对问题与 v80 的回答状态一致。中文保留 146 条引用，英文 145 条。英文查询 ICS55 文档的确切发布日期时去掉了不相关的工艺发布记录。新增反例与论文、设计的正例单独验证。四组本地签核版 Chromium 样本首问 205–295 ms，复问 79–100 ms，首问读取 1,266,758 字节。

The archive delta is empty. The 100-pair replay retains all statuses and 146 Chinese citations. The English count drops to 145 because a documentation-date question no longer cites an unrelated PDK launch. Participant names and paper dates cannot establish chip milestones. Explicit tool questions require surviving tool evidence.

## v82　版本号回归 · Release-number regression

复审时发现 ngspice 的历史发行包可能按部分数字命中其他版本。现在按系列和完整编号查询。正例覆盖 Rework 4、13、15、16 以及 ngspice 47。对缺少签核条目的 Rework 14 和 140 及一次请求多个版本的问法，返回证据不足。此项仅修正查询，保留 v80 的全部资料。历史版本的完整正文不会随新版数据包重新发布。

The query requires a complete package identifier. Rework 14 cannot inherit the date of Rework 4. The change leaves the archive and subscriptions intact. Consumers with strict field validation should adopt the current [archive schema](../schemas/archive.schema.json) for optional event contributions.

## 上线核查与回退 · Hosted checks and rollback

按当前 PR 的基线、提交、独立审查、预览和受保护复核逐项核对。合并后另查 main 推送、Pages 来源及线上双语文件。以已核验的线上清单和归档运行本地只读 MCP，再与同版浏览器对照。部署结果另存交付记录。本地检查不代替线上结果。

Release verification requires the exact reviewed commit, the tested merge, a separate main push, its linked Pages deployment and the live bilingual files. Compare the browser with a local read-only MCP session using the verified online package. To roll back, restore the affected behavior and evidence through a new reviewed edition, retaining earlier signatures and the original archive.
