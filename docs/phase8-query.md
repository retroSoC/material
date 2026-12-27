# 精确关注与对象索引 · Scoped subscriptions and subject index

## 功能筛选 · Project functions

百科与全景都接受 `role=ip,soc`，同时满足所有条件。主题描述活动，功能描述对象。全景仅列项目，百科用 `type=project` 后可与它对照。`role=unclassified` 表示暂时没有经审核的功能标签。没有标签的项目仍可按名称搜索。

The landscape lists projects. On the wiki, restrict the type to project before comparing the two lists. Functions intersect on one entry. Event topics are a different dimension. Unclassified means there is no recorded function in the edition.

## 我的关注 · Following

在订阅页选择项目和主题、对象和关系，或同一案例的技术交集。保存前可以查看数量和样本。对象关系有全部、主体和参与三种范围。直接技术关系要求同一事件、同一技术版本的证据。每篇报道或没有报道的事件计一条动态。案例数按事件和版本计，一篇报道可以涉及多个事件。

The preview separates versioned cases from stories. Save explicitly. A rule for an entry and role does not include other list filters. Selecting two targets on the technology map gives one intersection, unlike saving two independent rules. The browser keeps preferences locally. A withdrawn condition never becomes a wildcard.

旧版项目与主题规则可继续导入，纯旧版规则导出版本 1。含对象或技术交集的文件导出为版本 2。只接受已知 ID、合法组合和不重复的目标，失败时保留原关注。多个规则同时命中一条动态只提醒一次。分享链接只包含指定的选择。请在公开阅读器中继续使用原订阅地址。

## 同版查询 · Edition-bound queries

从当前清单验证 `editions/{revision}/subjects.json` 的长度、摘要和版本。按 ID 读取主体事件、参与事件、去重报道、带来源和版本的直接技术关系及功能标签。网页与 MCP 都从验证过的档案重新计算并比对这些关系。旧包没有此文件时可以从事件记录复算主体与参与关系，不提供缺少依据的功能筛选。回退通过新签核版完成，保留旧账本。

Verify subjects.json against the current manifest. It provides event, report and versioned technical references, and the approved function tags. For news, choose the publication or event year explicitly. `get_record` includes a subject summary on entries. `search` accepts an entry scope for news or events, or a kind and functions for entities.

```powershell
pnpm dataset subjects
'{"entity":"risc-v","scope":"primary","lang":"zh"}' | pnpm --silent knowledge list_events -
'{"entity":"ecos","group":"news","yearBasis":"published","lang":"en"}' | pnpm --silent knowledge search -
'{"group":"entities","kind":"project","roles":["ip","soc"]}' | pnpm --silent knowledge search -
pnpm knowledge ask zh 'RISC-V 作为主体有多少个事件？'
pnpm knowledge ask en 'Which cases have direct evidence of using FABulous?'
```

Counts refer only to the current signed corpus. The first 20 event matches are displayed along with a link to the full selection. Unknown or ambiguous subjects return insufficient evidence. The 82 baseline stays pinned in the test suite.
