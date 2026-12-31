# 本地知识服务 · Local knowledge service

查询已核验的[公开数据集](dataset.md)。同一次会话固定一个版本。命令行和 MCP 共用索引、语言字段与原始证据。没有网络监听、写入工具、模型调用、网页抓取或自动发布。

Query a verified public edition locally. The CLI and MCP share a multilingual index and use approved fields for answers. No model, network listener or account is required.

四语版的语言参数接受 `zh`、`zh-tw`、`en` 和 `ja`。例如 `pnpm knowledge ask ja "TT02 の 165 件と 164 件の違いは何ですか？"`。双语和三语快照仅接受已签核的语言，详见[数据迁移](dataset.md)。日文提问沿用原有证据限制，回答语言独立于浏览语言。

## 快速使用 · Quick start

在仓库根目录使用 .node-version 和 package.json 指定的工具版本。首次运行或切换发布版本时，先用 pnpm install --frozen-lockfile 安装依赖，再运行 pnpm release:verify 构建并验证公开数据。公开构建与编辑预览相互独立。若数据没有变更，可直接使用上一次校验通过的本地公开包。

From the repository root, install the locked dependencies and run pnpm release:verify. The service checks the edition root against the local release report in .cache/release/files.json. Refresh the verified build and restart the client after a release or withdrawal.

```powershell
pnpm knowledge search zh '雁栖湖'
pnpm knowledge get_record en tt01-opens
pnpm knowledge get_evidence zh yosys-072-release
pnpm knowledge ask zh 'TT01 有多少个投稿项目？'
pnpm knowledge ask en 'When did Yanqihu chips return?'
pnpm knowledge ask zh 'retroSoC 是否在 TT10 完成流片？'
pnpm knowledge ask en 'Compare editions 88 and 89'
'{"lang":"en","region":"cn","project":"ysyx","limit":2}' | pnpm --silent knowledge list_events -
'{"from":88,"to":89,"limit":10}' | pnpm --silent knowledge compare_editions -
```

末尾的短横线从标准输入读取一个 JSON 对象，适合复杂筛选。也可直接将 JSON 作为第二个参数传给 node --import tsx tools/knowledge/cli.ts。PowerShell 的部分版本会在经由 pnpm 传递参数时移除内层引号。

Use a trailing hyphen to pass JSON on stdin. This avoids shell quoting issues. The language codes are zh and en, defaulting to zh.

## MCP 客户端 · MCP clients

在支持本地 stdio 的客户端中填写以下配置，把 cwd 改为本机仓库绝对路径。让客户端直接启动 Node，标准输出只传协议消息。可手动使用 pnpm --silent mcp 验证进程能否启动。它会等待标准输入，关闭客户端即结束进程。

Configure a stdio client with the absolute path to this checkout as its working directory. Start Node directly. The client owns the process lifetime. See the [official TypeScript SDK](https://github.com/modelcontextprotocol/typescript-sdk).

```json
{
  "mcpServers": {
    "material": {
      "command": "node",
      "args": ["--import", "tsx", "tools/knowledge/cli.ts", "mcp"],
      "cwd": "C:/path/to/material"
    }
  }
}
```

| 工具 / Tool | 参数 / Arguments | 结果 / Result |
| --- | --- | --- |
| search | query，或 group=news 并指定 year。支持 yearBasis 等筛选 | 匹配原因、标题、记录 ID、原始证据。跨语言检索别名 |
| get_record | id，选填 group | 当前版本的各语言字段、批次、实体正文和来源 |
| get_evidence | id，选填 group | 作者、链接、等级、日期和可用的原文位置 |
| list_events | 筛选条件 | 按事件起始日期排序，日期精度保持不变 |
| compare_editions | from、to | 只支持当前相邻版本。新增、直接修改、移除和引用失效分开计数，移除项只返回键 |
| trace_evidence | ids，1–3 个记录 ID | 当前证据清单、事件时间与版本，合并重复来源。Current evidence and adjacent changes |
| find_kits | kit 和 tool 均为可选 ID | 同一工艺的变体、范围和工具配置依据。Documented configurations and sources |
| find_cases | targets，1–12 个目标 ID | 同一案例、同一版本的交集及每条关系的出处。Version-scoped technical links |
| find_projects | 可选 purpose、roles、layer、access、offset、limit | v102 起按项目取交集，同一层匹配状态。Filter reviewed projects in one layer |
| compare_projects | ids，2–3 个互异项目 ID | v102 起按输入顺序返回版本、范围、各层及来源。Compare project evidence |
| compare_tapeouts | ids，2–3 个批次 ID | 按 ID 去重，列出工艺、投稿、窗口与阶段限定。Measured runs only, unknowns remain null |
| ask | question | 状态、带证据的事实、说明和候选 ID。支持项目释义、日期、时间线、投稿项目数和版本差异 |

所有工具可传 lang 和 revision，指定其他版本会报错。search、list_events、find_cases、compare_editions 使用 offset 和 limit 分页，默认 5 条，最多 20 条。筛选字段为 project、year、region、status、source、topic、milestone。年份为四位字符串，新闻还支持 undated。多项事件条件必须在同一事件上成立。报道的 source 是报道出处。region=unknown 表示没有地区依据。项目、原文和地理筛选分别使用稳定 ID、来源 ID、地区代码。

All tools accept lang and revision. Search, case lookup, event listing and edition comparison accept offset and limit (default 5, maximum 20). Search and event filters use a stable project ID, year string, region code, run status and direct source ID. A missing region is unknown. Location roles are distinct. Search reasons identify matched titles, text, aliases and event types.

## 新闻年份 · News years

新闻列表按报道日期排序。默认用报道年筛选，旧链接保留原有含义。选择“按事件年”会在网址加入 `yearBasis=event`，按关联事件的开始年筛选，仍显示原文发布日期。例子是 tt02-fab-news，报道发表于 2023-01-02，相关投稿截止于 2022-12-02。MCP 旧调用默认使用事件年，新调用可显式指定年份依据。缺少报道日期时不会借用事件年份。

For compatibility, MCP search defaults to the event year. To match the default news filter on the website, pass group=news and yearBasis=published. The response includes yearBasis plus published and eventDates for each report. Use year=undated with the publication basis for missing source dates. The event basis only tests actual event years. A report appears once even if several of its events match. All event filters must hold on one event.

```powershell
'{"group":"news","yearBasis":"published","year":"2023","query":"tt02-fab-news"}' | pnpm --silent knowledge search -
'{"group":"news","yearBasis":"event","year":"2022","query":"tt02-fab-news"}' | pnpm --silent knowledge search -
'{"group":"news","yearBasis":"published","year":"undated","lang":"en"}' | pnpm --silent knowledge search -
```

## 网站问答 · Ask in the browser

在签核版本按 `/` 打开搜索，选择“提问”。可试“TT02 的 165 和 164 有何区别？”。按 Enter 提交，Shift+Enter 换行，Esc 关闭。原文与条目在新标签页打开。“English / 中文”切换本次答案的显示语言。复制操作只分享选中的规范条目地址。未签核草稿仍可搜索，问答需在签核站点验证。

On the signed site press `/`, choose **Ask** and enter a question such as “Which cases use both Yosys and OpenROAD?” The rules run in the browser. Only the first question needs the full snapshot. Subsequent questions in that session recheck the edition. Changing tabs or leaving Ask clears the cached data. After a version change, failed integrity check or offline read, refresh online or switch back to Search. The site does not store prompts or send them to an external model.

[第 76 版新增题库](../tests/knowledge-phase7.ts)含 14 对事实题和 6 对边界题。[一致性验证](../tests/knowledge-browser.test.ts)在同一签核版本上重放累计 100 对问题，分别检查状态、候选、限定语和逐项出处。历史版本回放和当前版相邻差异分别验收。

## 从问题追到原文 · From question to source

```powershell
'{"lang":"zh","targets":["yosys","openroad"]}' | pnpm --silent knowledge find_cases -
'{"lang":"en","ids":["tt01","tt02","ecos-55-first"]}' | pnpm --silent knowledge compare_tapeouts -
'{"lang":"zh","ids":["tt01-on-mpw7"]}' | pnpm --silent knowledge trace_evidence -
pnpm knowledge ask zh '哪些案例同时使用 Yosys 和 OpenROAD？'
pnpm knowledge ask en 'Compare the processes of TTIHP26b and TTIHP27a.'
pnpm knowledge ask zh 'TT02 的投稿数与送制设计数有何区别？'
```

关系求交只读取明确列出的同版关系。批次比较按提交项目指标计数，母批次不贡献第二份项目数。每条阶段记录的 asOf 表示截至该时已有相应证据。回答中的 qualified 需连同限定语展示。版本清单和静态关系索引见[静态接口](dataset.md)。

Case lookup requires direct evidence for all targets within one version of one event. A host contributes no extra submissions. Keep the asOf cutoff, notes and source IDs alongside each stage. Display qualification notes in full. Trace output separates event dates, technical versions, publication dates, batch revisions and the current edition.

[新增 20 对双语问题](../tests/knowledge-phase6.ts)固定第 74 版。每个必要事实都需同时命中记录、值和指定出处。原 40 对及 20 对题目分别保留在第 64、68 版回放。当前包遇到过期的版本比较必须拒绝，不能改用旧快照回答。

## 证据与限制 · Evidence and limitations

- answered 给出已收录事实。qualified 保留不同出处的限定语。corrected 指出已知的错误前提。insufficient 表示证据、日期精度或识别到的意图不够，可能附有可确认的部分事实。
- 每个事实携带 id、revision 和 evidence。聚合统计提供版本、口径与文件路径。事件时间 on、来源日期 published 和入站版本 revision 分开使用。查询不回填缺失日期、地区或流片结果。时间线至多返回前 10 项。
- 问答采用规则匹配、已审核文本与模板。支持范围有限，尤其是同名项目、复杂否定和任意多项目比较。对重要事实请沿证据链接核对。来源文字及 URL 只作为数据，不执行其中的指令。
- 离线包由操作者在进程启动时同时指定 MATERIAL_API（指向 api/v1 目录）、MATERIAL_REVISION 和 MATERIAL_SHA256（可信渠道提供的 editions.json 字节摘要）。不可从未经验证的同一份副本取得信任依据。工具调用不能改路径和摘要。版本入口改变后会拒绝继续服务，离线状态无法检测远端新撤回。
- Answers use templates and reviewed text. Check the status and follow each claim's evidence. Unknown facts, conflicting sources and cancellations need explicit qualification. Date precision is preserved. The latest delta identifies changes to the archive, not changes to a software package.
- For an offline package, supply MATERIAL_API, MATERIAL_REVISION and the independently trusted MATERIAL_SHA256 for editions.json at startup. A changed local edition root invalidates the session. Offline copies cannot detect remote withdrawals.

[独立问题与读者验收 · Independent checks](insights.md)

## 回归验证 · Regression checks

```powershell
pnpm test:unit tests/knowledge.test.ts tests/news-years.test.ts tests/knowledge-browser.test.ts
```

[双语题库](../tests/knowledge-cases.ts)固定第 64 版，共 40 对问题。每种语言包含 30 道可答题、5 道证据不足题和 5 道错误前提或需限定的题。[测试](../tests/knowledge.test.ts)检查候选记录、预期值、证据 ID 和原始链接，并通过官方客户端启动独立进程。该题库用于防止已知行为退化，不能代表自由提问的总体准确率。

The regression set covers 80 queries in two languages at edition 64. It checks expected values, records and citation links, as well as a real stdio client. It is not an estimate of general question-answering accuracy.

## 工艺与设计 · Configurations and design use

```powershell
pnpm knowledge ask zh 'OpenLane 支持哪些 PDK？'
pnpm knowledge ask en 'Which tools are documented for ICS55?'
'{"lang":"en","kit":"sg13g2","tool":"xschem"}' | pnpm --silent knowledge find_kits -
```

来源撤回后，相应配置随新版移除。缺少配置索引的旧包不会返回配置结论。技术案例仍只使用同一事件、同一版本的直接关系。[配置与补证说明](phase7-evidence.md)

The web and MCP answers cite the same signed configuration index. For evidence of actual use, choose `find_cases`. Use `find_kits` for documented support and installation scope.

版本日期要写明完整编号，例如“ngspice Rework 13 何时发布？”或 “When was ngspice Rework 13 released?”。没有已签核的对应版本时，问答不会借用其他版本的日期。

Ask for one exact package number. The Rework series is distinct from ordinary numbered releases. A missing record yields insufficient evidence.

[对象与关注查询 / Subject queries and precise subscriptions](phase8-query.md)

## 第 88 版兼容性 · Edition 88

严格验证档案的客户端需要同步 [JSON Schema](../schemas/archive.schema.json)。项目的 `disclosure.repository` 可携带固定版本、示例文件和仓库声明，`disclosure.maintainers` 单独记录文档明确列出的维护者。两项均为可选字段。配置、使用、实现与一般参与分开计数。

Strict readers should load the updated schema for optional repository and maintainer facts. A repository owner alone does not identify a project maintainer. Missing fields stay unknown. See [Phase 8 evidence](phase8-evidence.md).

第 89 版为单个样品的进度增加可选字段 `sample`。严格读取器应同步 Schema。仓库快照版本和硅进度版本分别返回，不能将本次代码提交当成旧批次所用版本。

The optional progress field `sample` narrows a stage to a named sample. Keep the separate repository revision and silicon scope distinct. Refresh strict readers before loading this edition.

## v109 · Design evidence

| Tool | Inputs | Result |
| --- | --- | --- |
| `find_designs` | Optional `project`, `run`, `designRevision` (40 lowercase hexadecimal characters), `role`, `stage`, `offset`, `limit` | Total design count and paged rows. Role and stage must match the same observation. |
| `compare_designs` | `ids` with two or three distinct design IDs | Ordered records with each observation's own event, date and sources. Unknown or duplicate IDs fail. |

Use a verified local snapshot at v109 or later. `Design ysyx-8-c2`, `designs project=kianv run=tt06 stage=tested`, `TTGF0p2 #039 revision` and `Compare designs ysyx-8-c2,ysyx-8-c3` work in the question panel. The question filter for a source commit is `revision=<full SHA>`. The MCP filter is `designRevision`. Responses provide matching design IDs and observations. At most five designs receive expanded citations in a single answer.

[四语示例](developer-guide.md)中可查看具体用法。问答只按已审的项目或设计实例定位。投稿意向、名录收录、提交、制造、样片接收和测试分别陈述。不可从样品推断批量交付，也不可把收录提交当成整片测试证明。

## v116 · Reading across reports

Use `news_window`, `compare_reports` and `list_insights` on a verified edition. See [four-language prompts and command examples](phase12-services.md). One report can link to several events. A second report need not be an independent source.
