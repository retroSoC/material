# Phase 12 · 从新闻回顾到可核对的选题

## 112　首页与订阅

首页把最近原文、倒推七天的回顾、编辑选择和同一事件的后续报道分开。七天以最近有完整发布日期的原文为终点。后续报道需要同一事件下两个不同的原始来源，且能确定先后日期。两个日期不会被当成站内的更新记录，后续报道也不表示独立印证。

每种语言的资源页新增 `resources/#insight-feeds`。在 `{lang}/feeds/insights/` 下提供 `feed.xml`、`atom.xml`、`feed.json`。一篇专题只有一个稳定的专题 URL，原有新闻订阅仍以报道 URL 为唯一标识。专题按截止日倒序展示，截止日仅描述内容范围。首次通过精选订阅发布或修订专题时，编辑在专题中填写对应签核版号 `feedRevision`，由该版本的签核时间生成更新时间。RSS 的 `dc:date`、Atom 的 `updated` 与 JSON Feed 的 `date_modified` 使用同一签核时间。无关版本不得改变条目时间。订阅由读者主动选择，不会自动修改已有关注。

| 简中 | 台灣繁中 | English | 日本語 |
| --- | --- | --- | --- |
| 最新报道 | 最新報導 | Latest news | 最新ニュース |
| 七日回顾 | 七日回顧 | Seven-day review | 7日間の振り返り |
| 编辑精选 | 編輯精選 | Editor’s picks | 編集部のおすすめ |
| 同一事件的后续报道 | 同一事件的後續報導 | Follow-up reports | 同じ出来事の続報 |

## 本地 Blit 选题

在本机完成 `pnpm release:verify` 后运行。编辑从下列命令中选择一期和一种语言，可将标准输出保存在本地工作目录。原有按日期生成候选报告的命令保留。

```powershell
pnpm --silent dataset blit layout-after-checks zh
pnpm --silent dataset blit adc-evidence-week zh-tw
pnpm --silent dataset blit open-flows-july en
pnpm --silent dataset blit open-flows-july ja
```

导出先对照本地验收记录中的版本入口摘要，再打开索引。输出前重新读取版本入口。文本包含版本、专题、报道、事件、原文日期、链接、作者和已核对的范围说明。只读本地已验收数据，不读取采集队列，不接收远程路径，不向 Blit 或 GitHub 发布。历史归档中已撤回或缺失的专题不可导出。

## 113　版本化索引和只读 MCP

从 `api/v1/editions.json` 读取当前版本，按清单核对版本号、字节数和 SHA-256。v116 起读取 `editions/{revision}/news-index.json`。使用旧严格 Schema 的客户端应先更新读取器，再读取 v115 起的可选报道证据字段 `coverage`。旧包缺少新索引时报告不可用。

| 字段 | 含义 |
| --- | --- |
| reports | 报道 ID、原文日期、来源 ID、事件 ID、逐事件主张和限制 |
| events | 事件 ID、起始日期、直接关联报道 ID |
| byPublication / byStart | 原始精度的日期到 ID 列表。缺原文日期使用 undated，不能补成特定日 |
| issues | 当前通过审核且证据摘要匹配的四语专题，含选稿说明、章节、引用和截止日 |

订阅、数据和网页使用同一份已签核专题列表。发布验证还会重新读取签核界面内容，逐项比对标题、正文、证据和实际路由。离线读取时须从可信位置取得入口摘要。包内自带的校验值不能证明来源身份。

```powershell
pnpm --silent dataset news-index
'{"lang":"en","period":"week","until":"2026-12-24","basis":"published"}' | pnpm --silent knowledge news_window -
'{"lang":"zh","event":"librelane-announcement"}' | pnpm --silent knowledge compare_reports -
'{"lang":"ja","period":"month"}' | pnpm --silent knowledge list_insights -
```

`news_window` 的 basis 可为 published 或 event，默认按原文日。报道去重、关联事件和全库同期开始事件分别计数。按事件日查询时，`news_window` 返回符合日期范围的事件 ID 及报道出处。用 `ask` 提问时，答案还会列出命中事件的起始日、标题和相应证据。例如 `Reports day 2026-11-24 event` 只列里斯本，11 月 26 日才列波尔图。比较只在用户明确选择事件后展示同一事件的其他报道，可能包含窗口外的后续说明。MCP 请求可带 revision 限定当前版本，版本不符时拒绝返回数据。

## 114　问答与纠错

| 简中 | 台灣繁中 | English | 日本語 |
| --- | --- | --- | --- |
| 最近七天有哪些报道？ | 最近七天有哪些報導？ | Latest 7 days of news | 最新記事までの7日間のニュース |
| 2026年12月有哪些新闻？ | 2026年12月有哪些新聞？ | News in 2026-12 | 2026年12月のニュース |
| 报道查询 day 2022-09-01 event | 報導查詢 day 2022-09-01 event | Reports day 2022-09-01 event | 記事検索 day 2022-09-01 event |
| 对读报道 librelane-announcement | 比對報導 librelane-announcement | Compare reports librelane-announcement | 記事比較 librelane-announcement |

按期问答最多展开五篇原文，所有匹配 ID 和数量保留在结果中。单篇报道不足以回答多稿对读问题。空期只能说明当前档案中没有可确定归期的记录。关注链接仅供预览，读者确认后才保存。

从专题、对读页或答案进入具体报道的更正表单。可选 `reportEvent` 必须属于该报道，不能与设计实例范围混用。重复、空值或不存在的范围须重新选择。草稿含签核版号、报道 ID、事件 ID（如有）、原文及建议。客户端生成草稿，提交由读者完成。编辑端复核时检查同版关联和原文，对同一篇报道涉及不同事件的更正分别去重。

[四语服务测试](../tests/news-services.test.ts)和[读者路径测试](../tests/e2e/news-services.spec.ts)覆盖时间窗、原文范围、损坏的索引与跨语言纠错。任务 39、45 的持续运营验收仍暂缓。
