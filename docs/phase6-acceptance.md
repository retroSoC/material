# Phase 6 · 工程验收记录

## 交付边界

任务 39 及任务 45 的持续运营验收继续暂缓。此次验收不注册定时任务，不统计自然调度、稿件积压、转化或编辑工时。Blit 只生成本地演练结果。问答只使用已核验档案与确定性规则。

| 范围 | 版本 | 本地 | 托管与上线 |
| --- | --- | --- | --- |
| 46–48，技术关系与流片对比 | 71–72 | [查询与对比说明](phase6-evidence.md) | [PR #95](https://github.com/retroSoC/material/pull/95) · [CI](https://github.com/retroSoC/material/actions/runs/51949576135) · [main](https://github.com/retroSoC/material/actions/runs/51950539740) · [Pages 与线上比对](https://github.com/retroSoC/material/actions/runs/51951453394) |
| 49–52，分类、工艺、开放层与历史 | 73–74 | [逐项证据](phase6-profiles.md) | [PR #96](https://github.com/retroSoC/material/pull/96) · [CI](https://github.com/retroSoC/material/actions/runs/51956125532) · [保护检查](https://github.com/retroSoC/material/actions/runs/51957157223) · [main](https://github.com/retroSoC/material/actions/runs/51957228623) · [Pages 与线上比对](https://github.com/retroSoC/material/actions/runs/51958189802) |
| 53–55，证据清单与机器查询 | 75–76 | 从 [bb7c107](https://github.com/retroSoC/material/commit/bb7c107c1408f64d70265e4db12289da5d072ac2) 验收 | [PR #97](https://github.com/retroSoC/material/pull/97) · [主分支检查](https://github.com/retroSoC/material/actions/workflows/check.yml?query=branch%3Amain) · [Pages 上线记录](https://github.com/retroSoC/material/deployments/github-pages) |

## 数据与界面

第 70 版有 482 个事件、697 个来源。第 74 版有 498 个事件、722 个来源。第 75、76 版复用第 74 版的档案与百科正文。相邻差异中的新增、修改、移除、引用发生变化均为零。签核批次变化不会单独触发事实更正。

- [证据清单](../site/src/lib/trace.ts)由详情页、技术关系图、批次对比和 MCP 共用。原文日期、查阅日、事件起止、阶段上界、技术版本、批次与整站版本分别展示。只开放当前相邻差异。
- [浏览器读取](../site/src/lib/read-trace.ts)仅在展开时取当前版本清单、全量快照和相邻差异，核对文件长度、摘要及版本，再核对版本入口。失败时不展示旧缓存。未签核预览不会代用线上记录。
- [回放测试](../tests/trace.test.ts)使用第 43 版真实更正，验证 rvce-recap 同时影响三个记录时只列一次。第 74 版样例覆盖纯界面变动、重复批次、未知指标、错误版本和索引损坏。
- 在独立临时站点验证已打开的页面遇到换版与撤回时清除证据。另在第 75 版模拟读取中途换版、断网、内容损坏及刷新恢复。没有撤回实际内容。
- 浏览器使用 Chromium，验收截图为 1320 与 390 像素宽度。手机界面采用模拟视口。中文和英文分别遍历 63 种技术目标组合、255 种功能组合、56 个批次、19 条阶段说明及 32 个工艺匹配。验证键盘、刷新、返回、分享与语言切换。

## 查询和选题

[静态索引](dataset.md)包含 5 个同版案例、10 条直接关系、56 个批次和 82 个引用来源。索引由已签核数据在构建时派生，不增加档案类别。服务继续通过本机 stdio 提供 9 个只读工具。

| 样本 | 固定版本 | 每种语言的检查 |
| --- | --- | --- |
| [首轮](../tests/knowledge-cases.ts) | 64 | 30 道事实题，10 道边界或更正题 |
| [独立样本](../tests/knowledge-independent.ts) | 68 | 14 道事实题，6 道边界或限定题 |
| [本轮](../tests/knowledge-phase6.ts) | 74 | 14 道可回答或需要限定的题，6 道证据不足题 |

新增 20 对问题在扩展前的第 74 版测试中，每种语言有 5/14 道事实题完整命中，6/6 道边界题正确。扩展后使用同一版本，每种语言均达 14/14 和 6/6。对多项事实逐条检查前三候选、值和必要引用。固定回放保留第 63→64 版的差异题。当前版重测时该题必须返回证据不足，不得公开旧差异。题库结果不能代表任意自然语言问题的准确率。

[Blit 示例](blit-example.mjs)以 2024 年 6 月为回顾窗口。中文和英文选题草稿均收录 basilisk-release，版本、事件日期、双语摘要与 [论文](https://arxiv.org/abs/2406.15107)链接一致。不能从工具支持或共同出现推断直接使用关系。

## 第 75 版本地验收结果

- 类型检查零错误、零警告。52 个测试文件的 263 项单元测试、90 项浏览器测试全部通过。1,896 页、3,792 个视图、1,916 个链接和 3,564 个锚点检查通过。静态数据验证覆盖 1,815 个文件，共 2,963,410 字节。发布包检查报告错误数为零。
- 通过真实 stdio 客户端重放 80 对问题，中文与英文各 80 次。每种语言验证 118 次事实引用的来源 ID、等级和地址。每种语言核对 63 组交集、56 条批次、12 个视图的证据清单，均与静态索引或网页对应。旧的第 63→64 版差异在当前包中按预期拒绝。
- 49–52 已合并的第 74 版在线抽查包括中英文工艺页、UMSA 和 TT08。第 76 版的线上验收以对应合并提交的主分支检查、Pages 部署和线上文件比对为准。可核对[版本入口](https://retrosoc.github.io/material/api/v1/editions.json)、[关系索引](https://retrosoc.github.io/material/api/v1/editions/76/relations.json)与[相邻变更](https://retrosoc.github.io/material/api/v1/changes/75-76.json)。上线新版本后，历史版本的静态文件会下架。

## 交付审查补正

第 76 版将来源分成两层。事件来源支撑日期与摘要，技术关系的来源只支撑相应工具、工艺或指令集的使用。批次中每个非计划事件的日期都能追到事件 ID 和来源。TT02 的发货报道及测试报道不能当作投稿窗口。新增来源引用复用了既有签核记录，档案数据未增加。第 75 版统计保留为本地基线，最终检查结果见 [PR #97](https://github.com/retroSoC/material/pull/97) 和对应的主分支检查。

## Reproduction

From the repository root, run the full suite with the configured project base. It builds and verifies the local release. The commands below read that verified release. They neither deploy it nor start a collector.

```powershell
$env:SITE_BASE='/material/'
pnpm check
pnpm dataset relations
node docs/blit-example.mjs
pnpm intake digest --period blit --revision 76 --until 2024-06-30 --dry-run
'{"lang":"zh","ids":["tt01-on-mpw7"]}' | pnpm --silent knowledge trace_evidence -
'{"lang":"en","targets":["yosys","openroad","risc-v"]}' | pnpm --silent knowledge find_cases -
'{"lang":"zh","ids":["tt01","tt02","ecos-55-first"]}' | pnpm --silent knowledge compare_tapeouts -
```
