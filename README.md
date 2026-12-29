# Open Silicon · 开源芯片档案

[访问中文站](https://retrosoc.github.io/material/zh/) · [English site](https://retrosoc.github.io/material/en/) · [发布与恢复](docs/pages.md) · [English](#english) · [素材库](info.md) · [数据规范](docs/data-model.md) · [参与贡献](CONTRIBUTING.md) · [版权与来源](docs/credits.md)

Open Silicon 汇集全球开源芯片时间线、新闻与百科，本地预览提供简体中文、台湾繁体中文和英文。原始素材保存在 [info.md](info.md)，715 条原始记录均可追溯。[首版](docs/release-candidate.md)后的增量内容见[逐批审核记录](docs/batch-log.md)。[当前发布清单](https://retrosoc.github.io/material/manifest.json)列出有效版本、记录 ID 和页面数。

[新闻采集](docs/intake.md) · [四语采编与内容 PR](docs/intake-editorial.md) · [运营与恢复手册](docs/intake-operations.md) · [试点验收](docs/phase3-acceptance.md)

[开发者指南 · Developer walkthrough](docs/developer-guide.md) · [数据接口 · Datasets](docs/dataset.md) · [MCP 与四语问答 · MCP and quadrilingual answers](docs/knowledge.md)

[四语专题与读者反馈 · Insights and reader feedback](docs/insights.md)

## 浏览档案

- [首页](http://127.0.0.1:4321/zh/)展示精选项目、最新报道、流片日程和里程碑。按 `/` 或 `Ctrl+K` 打开搜索框，使用方向键选择、回车打开、Esc 关闭。
- 在桌面页头展开“探索”，或在手机上打开主菜单，可进入专题、技术全景、地图、统计、来源及订阅页。按 Esc 关闭菜单。精选封面和专题中的 AI 概念图仅作插图，详见[素材说明](docs/credits.md)。
- [流片目录](http://127.0.0.1:4321/zh/tapeouts/)可勾选最多三个批次进行比较。投稿数只汇总有指标的批次。阶段记录和原始来源可逐项核对。
- [新闻](http://127.0.0.1:4321/zh/news/)按报道日期排列，[时间线](http://127.0.0.1:4321/zh/timeline/)按发生日期排列。年份、项目、技术、地区、里程碑和排序可组合，并随链接分享。
- [百科](http://127.0.0.1:4321/zh/wiki/)按项目、组织、人物或技术浏览。开放性表按证据给出设计各层的可用情况和硅验证阶段。点击有出处的状态可以定位原文。
- 试试[国科大报道的筛选结果](http://127.0.0.1:4321/zh/news/?year=2020&project=ysyx&region=cn)。进入事件和百科后切换语言，再点返回新闻，仍能看到同一组结果。

| 案例 | 本地路径 | 核对重点 |
| --- | --- | --- |
| Tiny Tapeout 01 | [中文](http://127.0.0.1:4321/zh/wiki/tiny-tapeout/) · [English](http://127.0.0.1:4321/en/wiki/tiny-tapeout/) | 开放、截止和报道日期各自独立，父子批次共享同一份统计。 |
| 香山雁栖湖 | [中文](http://127.0.0.1:4321/zh/wiki/xiangshan/) · [English](http://127.0.0.1:4321/en/wiki/xiangshan/) | 同一来源记录流片、回片两个事件，精度保留到月。 |
| retroSoC | [中文](http://127.0.0.1:4321/zh/wiki/retrosoc/) · [English](http://127.0.0.1:4321/en/wiki/retrosoc/) | 开发者的投稿计划和 TT10 取消状态分别标明证据。 |

## 分批处理剩余素材

[45 批审核计划](docs/review-plan.md)覆盖首版未关联的 679 条原始记录。运行 `pnpm review:plan` 查看实时关联进度，附加批次编号可查看该批的原文行号、去重目标、疑点和本版公开记录。

## 四语审核与发布

[订阅与数据下载](docs/data-services.md) · [编辑操作指南](docs/editorial.md) · [审核批次](editorial/batches.yaml) · [术语和别名](editorial/glossary.yaml)

用 `pnpm editorial status` 查看待审稿和生效版本，用 `pnpm editorial review tt01` 生成四语对照校样。`pnpm build:public` 只从已批准并选入发布的快照生成本地发布包。`pnpm release:verify` 在项目子路径下复核生效版本，输出验收记录至 `.cache/release/`。普通 `pnpm build` 仍构建草稿预览。

## 迁移与核查

[核对报告](docs/migration-report.md) · [逐行对照表](data/library/mapping.tsv) · [迁移说明](docs/migration.md) · [结构化素材库](data/library/)

运行 `pnpm migrate` 可离线复现迁移，`pnpm migrate:check` 只检查不写入。原文保留作档案。迁移记录、归并后的编辑索引、公开内容分别统计。

## 在本地运行

使用 [.node-version](.node-version) 和 [package.json](package.json) 指定的 Node.js 26.14.0、pnpm 12.25.1。在仓库根目录执行以下命令。

```sh
pnpm install --frozen-lockfile
pnpm dev
```

打开[简体中文](http://127.0.0.1:4321/zh/)、[繁體中文](http://127.0.0.1:4321/zh-tw/)、[英文](http://127.0.0.1:4321/en/)或[日文首页](http://127.0.0.1:4321/ja/)。首页可切换三个项目，在新闻、时间线、项目和原始来源之间跳转。开发服务仅监听本机。

[站点入口](http://127.0.0.1:4321/)优先使用在本浏览器中通过页头手动选择的语言。没有可用记录时，按浏览器偏好顺序匹配。明确的简繁文字标签优先于地区。台湾、香港和澳门的中文偏好默认进入台湾繁中版，其余中文默认简中，均未匹配时进入英文站。直接打开指定语言的链接不会改变偏好。禁用脚本时可在入口手动选择。

## 四语预览与验收

参阅[日文译稿、字体与四语 v1](docs/japanese.md)及[繁中术语说明](docs/trilingual.md)。四种语言共用事实和来源，各自保存完整译文。此版本需要四语首发签核，未签核时可执行 `pnpm release:rehearse:quadrilingual --screenshots` 在隔离副本中验证。演练不授权发布。

## 检查与构建

```sh
pnpm exec playwright install chromium
pnpm check
pnpm preview
```

`pnpm check` 执行类型检查、单元测试、数据与 Schema 检查、静态构建、端到端测试和发布包验收。Playwright 在本地 4382 端口启动独立的测试预览，测试结束后关闭。只生成静态预览可运行 `pnpm build`。

默认站点路径为 `/`。若要模拟项目站点，在构建和预览时同时设置 `SITE_BASE=/material/`。PR 仅检查与预览。`main` 推送通过后，独立部署工作流会校验并发布同一份公开产物。预览可包含待审稿，禁止将 `dist/` 当作正式发布包。

## English

[Local intake](docs/intake.md) · [Editorial handoff](docs/intake-editorial.md) · [News operations](docs/intake-operations.md) · [Pilot evidence](docs/phase3-acceptance.md)

[Feeds, search and downloads](docs/data-services.md) · [Preview the directory](http://127.0.0.1:4321/en/resources/)

This repository holds an open silicon archive in Simplified Chinese, Taiwan Traditional Chinese, English and Japanese. The original [material library](info.md) remains intact. All 715 input records have been migrated to a separate [editorial archive](data/library/). See the [audit](docs/migration-report.md) and [reproduction guide](docs/migration.md). See the [launch audit](docs/release-candidate.md), [subsequent reviews](docs/batch-log.md) and [current manifest](https://retrosoc.github.io/material/manifest.json). Run `pnpm review:plan` to inspect the [review plan](docs/review-plan.md) and its progress. Use `/` to search or share a filtered URL. Language switching keeps the selected record and filter state. The development preview includes drafts. Run `pnpm release:verify` to test the approved edition.

Use Node.js 26.14.0 and pnpm 12.25.1. Run `pnpm install --frozen-lockfile`, then `pnpm dev` and open the [English preview](http://127.0.0.1:4321/en/). For a complete check, install Chromium with `pnpm exec playwright install chromium` and run `pnpm check`. Browser tests use an independent local preview on port 4382.

The [editorial workflow](docs/editorial.md#english-quick-reference) separates translations, human approvals and versioned local releases. Use `pnpm editorial status` to inspect the queue.

The [site entry](http://127.0.0.1:4321/) remembers your last language switch in this browser. Otherwise it uses the first supported language in your browser preferences, falling back to English. Direct links keep their language without changing your preference. With scripts disabled, use the four links on the entry page.

Read the [contribution guide](CONTRIBUTING.md), [data model](docs/data-model.md), [repository license](LICENSE) and [source notes](docs/credits.md). Only a verified main push can trigger automatic publication. See [deployment and recovery](docs/pages.md).


Use **Explore** on desktop or the main menu on mobile to reach insights, the landscape, atlas, statistics, sources and feeds. Press Esc to close the menu. [Cover illustrations](docs/credits.md) are conceptual. Compare up to three runs in the [directory](http://127.0.0.1:4321/en/tapeouts/). Check stage evidence separately from submission totals.
