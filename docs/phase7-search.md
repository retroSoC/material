# Phase 7 · 新闻日期、共用查询与双语提问

## 56　新闻年份

[站点](../site/src/components/Browse.astro)继续按报道日期排序。年份开关只改变筛选依据。原有网址默认按报道年，MCP 旧调用仍按事件年。两端共用[事件筛选规则](../site/src/lib/event-filter.ts)。项目、地区、主题和里程碑必须由同一事件满足。跨年报道保留各个关联日期，同一列表按报道 ID 计一次。

| 查询 | 预期结果 |
| --- | --- |
| news/?year=2023 | TT02 的送制情况报道，原文日期 2023-01-02 |
| news/?year=2022&yearBasis=event | 同篇报道，投稿截止 2022-12-02 |
| news/?year=undated | yanqihu-silicon 和 ics55-news |
| news/?year=2024&yearBasis=event&topic=community | LibreLane 的 2024 年试用与 2025 年公告不能拼成一次符合条件的活动 |

[新闻回归](../tests/news-years.test.ts)以第 76 版的 196 篇报道为样本，含 11 篇报道对应的 12 条跨年关联。两种语言各比较 15 个年份选项与两种依据，共 60 组记录 ID。对没有明确发布日期的报道不推测年份。

## 57　复用查询规则

- [查询核心](../site/src/lib/knowledge/library.ts)接收已校验的签核快照和相邻变更。浏览器按快照推导关系，Node 还核对静态索引与快照一致。规则、排序和比较共用同一份实现。
- [Node 入口](../tools/knowledge/library.ts)继续校验可信摘要和命令参数，使用本地 stdio。网页不需要运行 MCP 服务。公开构建中不包含 Node 文件接口、MCP 服务模块或本机目录。
- [浏览器会话](../site/src/lib/knowledge/session.ts)只在提交问题时加载。首次读取核对版本入口、清单、快照和相邻差异，完成后再次核对版本入口。并发提问共享在途读取，连续提问重查入口。取消、换版或读取出错时不用旧答案补位。
- 问题留在当前页面内存，切回关键词搜索或关闭弹窗即清空。分享按钮只复制站内条目的规范地址。失去网络、页面恢复或版本检查失败时清除失效回答。外部原文由读者主动打开。

## 58　使用与复核

按斜线键或点击放大镜打开弹窗，默认是原有的搜索。切换到“提问”，可选择示例或用自己的问题。Enter 提交，Shift+Enter 换行，Esc 退出。答案语言按钮切换同一问题的显示语言。条目和原文在新标签页中打开，保留提问现场。投稿指标返回批次详情。旧版间的差异仍按当前签核范围判断。

Start in Search, then choose Ask. Answers display the edition, constraints and links to individual records and sources. The session uses reviewed text and rules. It can decline unsupported questions. Switching answer language does not submit the prompt to an external service. The signed build supports answers. Draft mode keeps keyword search available and explains why the draft has no verified answers.

| 本轮问题 | 第 76 版原逻辑 | 共用逻辑，固定同一档案 |
| --- | ---: | ---: |
| 中文事实题（含限定） | 6/14 | 14/14 |
| 英文事实题（含限定） | 11/14 | 14/14 |
| 中文边界题 | 6/6 | 6/6 |
| 英文边界题 | 6/6 | 6/6 |

[20 对新题](../tests/knowledge-phase7.ts)在调整问答前固定，核对候选中的必要记录、预期值和原始出处。[同版对照](../tests/knowledge-browser.test.ts)包含之前的 80 对问题。第 64、68、74 版原始测试仍独立运行。第 63→64 版差异题在当前包中应返回证据不足。题库覆盖范围不等于任意自然语言提问的准确率。

## 本地复现

从仓库根目录执行。签核站需要 HTTP 服务，不能直接双击 HTML 文件查看。以下命令只在本机提供预览。查阅 [MCP 使用指南](knowledge.md)了解如何显式指定新闻年份。

```powershell
$env:SITE_BASE='/material/'
pnpm check
node --input-type=module -e "import {preview} from 'astro'; import {resolve} from 'node:path'; await preview({outDir:resolve('.cache/editorial/public'),server:{host:'127.0.0.1',port:4567}})"
```

访问 [中文预览](http://127.0.0.1:4567/material/zh/) 或 [English preview](http://127.0.0.1:4567/material/en/)，按 Ctrl+C 停止预览。浏览器测试覆盖 [默认搜索与日期切换](../tests/e2e/search-ask.spec.ts) 及 [隔离签核、断网与撤回](../tests/e2e/publication.spec.ts)。

## 第 78 版审查修正

技术关系引用只有工具源码时，浏览器不再额外附上公告日期。项目下的多种设计不能共用一对流片与回片时间，只有经核对的同一设计可配对。多伦多大学 ASIC 团队的 tinyCGRA 与 PCS Lite 属于 TTSKY26b，SimProc 回片对应另一设计。新闻检索保留关联事件的起止日期。

The answer panel shows an event date only with the event evidence. The paired milestones must identify the same design. The search response now retains both endpoints of dated intervals.

## 第 77 版本地验收

第 76→77 版在七类档案和百科正文上的差异为零。新签核覆盖新闻过滤、问答规则及交互界面。[PR #98](https://github.com/retroSoC/material/pull/98) 包含本地基线及第 78 版复审修正。任务 39 与任务 45 的持续运营验收继续暂缓。

- 本地 pnpm check 通过。267 项单元测试、94 项浏览器测试通过。公开构建校验 1,815 个数据文件、1,896 个页面、3,792 个视图、1,916 个站内链接与 3,564 个锚点，错误数为零。
- 在签核版 Chromium 页面与独立只读 stdio MCP 客户端中分别重测 100 对问题。两端对每种语言的 100 个问题返回相同的状态、事实 ID 和 146 条引用。两种语言各有 66 次直接回答、7 次限定回答、4 次纠正前提、23 次证据不足。逐年查询的 60 组 ID 集合一致。
- 仅普通搜索和切换到提问时未请求问答数据。签核包首次提问的 API 文件原始字节共 1,244,728，不含脚本、字体及普通搜索文件。每次复问核对版本入口，重用同一会话的全量快照。桌面 1320 与手机模拟 390 像素、中文和英文各实测一次，首次 180–274 ms，复问 66–86 ms。数据仅反映本机回环测试，不能推算公网延迟。
- 已复测旧版本、损坏文件、断网、恢复、剪贴板、快捷键与中英文切换。模拟撤回在隔离副本中完成，真实档案未撤回。提示词不写入网址或浏览器存储。仅在用户主动点击时使用原文链接。

The local v77 release preserves the v76 archive. All 200 bilingual prompts and 60 sets of news filters matched between the browser and a local read-only MCP client. Tests used Chromium desktop and mobile emulation. Hosted CI and deployment are outside this local iteration.
