# 本地知识服务 · Local knowledge service

查询已核验的[公开数据集](dataset.md)。同一次会话固定一个版本。命令行和 MCP 共用索引、语言字段与原始证据。没有网络监听、写入工具、模型调用、网页抓取或自动发布。

Query a verified public edition locally. The CLI and MCP share a bilingual index and use approved fields for answers. No model, network listener or account is required.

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
pnpm knowledge ask en 'Compare editions 73 and 74'
'{"lang":"en","region":"cn","project":"ysyx","limit":2}' | pnpm --silent knowledge list_events -
'{"from":73,"to":74,"limit":10}' | pnpm --silent knowledge compare_editions -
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
| search | query，选填 group 与筛选条件 | 匹配原因、标题、记录 ID、原始证据。跨语言检索别名 |
| get_record | id，选填 group | 双语原始字段、批次、实体正文和来源 |
| get_evidence | id，选填 group | 作者、链接、等级、日期和可用的原文位置 |
| list_events | 筛选条件 | 按事件起始日期排序，日期精度保持不变 |
| compare_editions | from、to | 只支持当前相邻版本。新增、直接修改、移除和引用失效分开计数，移除项只返回键 |
| ask | question | 状态、带证据的事实、说明和候选 ID。支持项目释义、日期、时间线、投稿项目数和版本差异 |

所有工具可传 lang 和 revision，指定其他版本会报错。search、list_events、compare_editions 使用 offset 和 limit 分页，默认 5 条，最多 20 条。筛选字段为 project、year（四位字符串）、region、status、source。多项事件条件必须在同一事件上成立。报道的 source 是报道出处。region=unknown 表示没有地区依据。项目、原文和地理筛选分别使用稳定 ID、来源 ID、地区代码。

All tools accept lang and revision. Search, event listing and edition comparison accept offset and limit (default 5, maximum 20). Search and event filters use a stable project ID, year string, region code, run status and direct source ID. A missing region is unknown. Location roles are distinct. Search reasons identify matched titles, text, aliases and event types.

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
pnpm test:unit tests/knowledge.test.ts
```

[双语题库](../tests/knowledge-cases.ts)固定第 64 版，共 40 对问题。每种语言包含 30 道可答题、5 道证据不足题和 5 道错误前提或需限定的题。[测试](../tests/knowledge.test.ts)检查候选记录、预期值、证据 ID 和原始链接，并通过官方客户端启动独立进程。该题库用于防止已知行为退化，不能代表自由提问的总体准确率。

The regression set covers 80 queries in two languages at edition 64. It checks expected values, records and citation links, as well as a real stdio client. It is not an estimate of general question-answering accuracy.
