# Phase 8 工程验收 · Entity scopes and evidence

## 版本与口径

- [66–68](phase8-entities.md) 在 v82 冻结样本，v83–84 交付百科关系、新闻和时间线互查。主体是事件主记录，参与者来自显式关联。只在同一事件和技术版本内查直接技术关系。
- [69–71](phase8-query.md) 在 v85–87 增加功能筛选、对象关注、技术交集、静态对象索引和问答。旧版本的检索别名不能自动转成关注对象。平台名称与首批 ID 即使在一方撤回后也须区分。
- [72–74](phase8-evidence.md) 按证据补录资料。旧内容与新输入的 ID 和判断分别核对。新增 36 条记录，修改 26 条，未移除记录。另有 174 条依赖需刷新，不作为新增或直接修正重复计数。

| 检查项 | v82 | v88 |
| --- | ---: | ---: |
| 项目功能分类 | 30 / 114 | 54 / 114 |
| 项目至少一层有据可查 | 54 / 114 | 62 / 114 |
| 事件 / 有地点的事件 | 506 / 64 | 507 / 71 |
| 报道 / 直接报道的事件 / 对应关系 | 196 / 212 / 218 | 198 / 214 / 220 |
| 非母批次有阶段依据 | 21 / 34 | 23 / 34 |
| 案例 / 直接技术关系 | 10 / 18 | 13 / 24 |
| 非空技术目标组合 | 2,047 | 4,095 |
| 非空功能组合 | 255 | 255 |
| 批次数 / 投稿指标数 / 投稿总数 | 56 / 31 / 5,568 | 56 / 31 / 5,568 |

The two new reports contribute one new event and one additional link to an existing event. Four batches gain a stage. Two of those batches already had submission evidence. Technical filters refer to the same case and version. Empty intersections remain empty.

## 75　复测顺序

1. 执行 `pnpm schema` 并核对可选仓库和维护者字段，执行 `pnpm validate` 核对结构、迁移和签核记录。执行 `pnpm insights:proof` 检查专题与报告草稿。
2. 执行 `pnpm check`，覆盖类型、单元、构建、浏览器和公开文件。用 `tests/subjects.test.ts` 核对全部 184 个对象及三种范围。用 `tests/phase8-follows.test.ts` 对照百科和全景的功能筛选、撤回与提醒去重，用 `tests/phase8-data.test.ts` 校验当前版扩展后的技术组合和阶段来源。
3. 保留历史 100 对问题。使用开发前冻结的 [20 对题目](../tests/knowledge-phase8.ts) 和 [查询测试](../tests/phase8-query.test.ts) 核对 v82 原始集合。12 对事实题必须返回正确的出处，8 对边界题保持限定、前提纠正或证据不足。按当前版另算，保留历史期望。OpenROAD 的参与事件由 7 变成 9 个，Yosys 与 OpenROAD 的直接交集从 2 变成 4 个。新增 NPU 和 TMRX 案例后，进一步要求实现 RISC-V 仍只命中 Basilisk。
4. 两种语言分别在桌面与手机模拟中检查焦点、筛选、分享、返回、关注预览、保存和导入导出。通过隔离样本检查部分撤回、失效版本、损坏文件和恢复。普通搜索不得下载问答数据。首问数据按原始字节计算，包括核对入口、清单、档案、工艺和对象索引、相邻版本变化，再次提问重用同版快照。
5. 按精确提交核对独立审查、PR 预览和受保护复核。合并后核对 main 推送和对应 Pages 运行。在正式站点比较数据文件和代表记录摘要，使用验证后的线上版运行本地只读 MCP 与浏览器重放。线上结果另存交付记录。回退通过新签核的修复版执行，保留原始档案和审核记录。

Keep the 100 historical pairs and the 20 newly frozen pairs separate from current-edition counts. Run the same prompts through both browser languages and the local MCP client. Check status, record IDs, scope, evidence and URL identity. Preserve unknowns and reject stale indexes. A browser viewport emulates a phone. It does not establish physical device coverage.

任务 39 及任务 45 的持续运营验收继续暂缓。本阶段没有新增排程、付费模型或自动发布授权。

## v89　归因复核 · Attribution review

恢复 retroSoC 的 TT10 计划和 Tiny Tapeout 的 2024 IHP 记录原有版本，代码快照通过独立字段和引用展示。SimProc 样品的证据只能回答指定样品或是否有回片证据。v88 与 v89 的记录总数、分类、地理和指标相同。当前相邻变化集只含这三条修正及其引用更新，表中 v82 至 v88 的增量另计。

The v89 correction separates historical silicon scope from later code snapshots and identifies the reported SimProc sample. Whole-run delivery and other designs remain unconfirmed. Historical tests replay v80 submission bounds independently of the v89 evidence.
