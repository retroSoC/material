# 从公开数据到可核对的选题 · Developer walkthrough

[数据契约 / Data contract](dataset.md) · [MCP 工具 / MCP tools](knowledge.md) · [编辑审核 / Editorial review](editorial.md) · [署名与使用 / Credits](credits.md)

工程协作统一使用英文。PR 审查、自动合并前置条件及分支清理见[交付规范](delivery.md)。四语切换和客户端升级见[日文与四语发布说明](japanese.md)。

## 1　准备可重现的环境 · Reproduce a release

从干净的工作区进入仓库根目录。使用 .node-version 和 package.json 中锁定的 Node 与 pnpm 版本。首次运行需要 Playwright Chromium。下列 PowerShell 命令安装锁定依赖，验证已签核的公开页面并生成可信文件清单。不会部署网站。

From a clean checkout, use the pinned Node and pnpm versions. Install Chromium once. The following PowerShell session creates and checks the public build locally. The public directory is .cache/editorial/public/. Never distribute the draft dist/ or the private .intake/ queue.

```powershell
node --version
pnpm --version
pnpm install --frozen-lockfile
pnpm exec playwright install chromium
$env:SITE_BASE='/material/'
$env:SITE_ORIGIN='https://retrosoc.github.io'
pnpm release:verify
pnpm dataset changes
node docs/blit-example.mjs
```

若已有核验记录，可用下列命令在本机打开已签核版本，再浏览 /material/zh/resources/ 或 /material/en/resources/。开发预览的选择会随刷新重置，不能代替发布包验收。

To view the signed site, serve its directory with the project base. The draft preview resets selections on refresh and cannot produce a submittable correction.

```powershell
node --input-type=module -e "import {preview} from 'astro';import {resolve} from 'node:path';await preview({outDir:resolve('.cache/editorial/public'),server:{host:'127.0.0.1',port:4321}})"
```

## 2　下载与校验 · Download and verify

[独立样例 / Standalone example](blit-example.mjs) 只依赖 Node。默认用本次核验生成的 .cache/release/files.json 里的 api/v1/editions.json 摘要。联网模式只读取 Material 的公开 API。只有确认线上和本地对应同一份发布物时才可复用本地摘要。版本不同、文件截断或摘要不符时停止，重新取得可信清单。不要拿待验证文件自行计算的摘要当作信任凭据。

The example uses only Node built-ins. It verifies the catalog, manifest, snapshot and adjacent changes before following any record links. For a live run provide the digest from a trusted check of the same deployment. Recheck the root before using the result. Do not proceed on a mismatch or fall back to stale files.

```powershell
$pin = (Get-Content .cache/release/files.json -Raw | ConvertFrom-Json).'api/v1/editions.json'
node docs/blit-example.mjs --online $pin
```

第 63→64 版新增 3 条记录，分别为来源、事件和新闻。第 64→65 版和第 65→66 版只有界面变动。三次都没有直接修改或删除事实。需要查询更早版本时，请在受控的本地环境运行 pnpm dataset replay。旧正文不通过公开 API 提供。

The v63→64 delta has three records for one story. The v64→65 and v65→66 deltas have no fact changes. Compare IDs and content hashes, not batch timestamps. A missed revision requires a verified full snapshot. Keep replay reports private.

运行 `pnpm dataset relations` 导出当前同版关系与流片索引。下面的例子复查 2024 年 6 月的 Blit 选题。各语言版本通过同一个事件 ID 追到 Basilisk 论文。工具共同出现的资料不计入交集。

Use the current edition for a retrospective June 2024 Blit brief. The example verifies the manifest and traces the Basilisk milestone to a version-specific tool chain and its paper.

```powershell
pnpm intake digest --period blit --revision 89 --until 2024-06-30 --dry-run
node docs/blit-example.mjs
'{"lang":"en","targets":["yosys","openroad","risc-v"]}' | pnpm --silent knowledge find_cases -
```

## 3　从 Blit 选题追到原文 · Trace a Blit lead

```powershell
pnpm knowledge get_record zh yosys-072-news
pnpm knowledge get_record en yosys-072-release
pnpm knowledge get_evidence zh yosys-072-release
pnpm knowledge ask en 'When was Yosys 0.72 released?'
pnpm intake digest --period blit --revision 89 --until 2026-12-31 --dry-run
```

以 Yosys 为例。报道的 events 指向 yosys-072-release，事件的 sources 与报道的 source 共同指向 yosys-072-source。对照 [YosysHQ 发布说明](https://github.com/YosysHQ/yosys/releases/tag/v0.72)核对版本、日期和命令拼写。Blit 可以提出“prep 的新选项如何影响形式验证前的设计展开？”这个问题。性能提升需要另找测试证据。样例展示追溯方法，不保证该篇自动入选当月前五。演练用完整月份，实际使用时调整版本和截止日。

Follow the report to its event and common upstream source. A useful editorial question is how the new prep option affects elaboration before formal verification. Do not infer a speedup from release notes. The dry run checks the December window without sending a brief or promising that this example ranks among the five leads. Pick the current verified revision and reporting cutoff for real use.

在 MCP 客户端按[配置示例](knowledge.md)启动 stdio。先用 search 搜索 Yosys，再用 get_record 和 get_evidence 查同一 ID。compare_editions 的 from 和 to 必须是当前相邻版本。ask 返回的状态、证据、来源日期与资料库版本需要一起展示。

Start the stdio server using the linked configuration. Use search, get_record and get_evidence on the same stable ID. Pass the pinned revision to each tool. Reload the verified package and restart on a changed edition root. Display the answer status and source precision, including partial dates and uncertainty.

[专题、订阅变更与纠错操作 · Insights and reader feedback](insights.md)

## 4　浏览器关注 · Follow projects and topics

在“订阅与数据下载”选择项目或主题，组合时两者需在同一事件上命中。一个报道关联多个事件也只计一次。单选可联动现有 RSS、Atom 和 JSON Feed。导出只含筛选规则，不含阅读历史。导入会合并同一组合，最多 30 组。浏览器本地保存关注规则、版本、记录 ID 和摘要，不同步账号，也不定时发信。首次关注建立基线。随后打开该页时比较新旧版本，在更新后查看新增、更正和撤回。撤回只显示 ID。离线或缓存过旧时暂停展示，联网刷新后再核验。

Open Feeds & downloads. A project and topic must match the same event. Reports are deduplicated across rules and languages. A single selection also picks the matching feed where available. Export and import move preferences only, up to 30 distinct combinations. Each browser tracks its own baseline. Refresh the page to check for changes and use Mark read to dismiss them. Offline or stale views show the last sync and hide unverified items. Clear all removes this site's saved preferences.

## 5　纠错与移交 · Submit and review a correction

在新闻、事件、百科或流片详情的原始出处下展开“建议更正”。页面版本与当前发布版本不同时，先刷新并核对原文。选原出处、填写建议和公开 HTTPS 证据链接。提交到 GitHub 的 Issue 标题、正文和标签使用英文。引用读者原文、原始链接和必要复现文本时附英文说明。复制后由读者自己粘贴并提交到 GitHub。公开提交前去掉私密信息。页面不会发送内容，也不会代替编辑签核。

On a detail page select Suggest a correction. Refresh an outdated page and review the current record before drafting. Pick the original source and supply a proposed change and a public HTTPS link. Use English for issue titles, labels and explanations. Keep the original wording as a quotation where needed. Nothing is posted automatically. Review the draft for private information before choosing to paste it into a public issue.

编辑只将每份草稿末尾的单行 JSON 放入本地文件，一行一份。以下命令读取标准输入、核对当前版本和原出处，不请求新链接、不修改档案。重复识别范围为本次输入。先检查同类旧反馈，再核对作者、原始材料和四语变动，通过编辑流程重新签核。对有害或错误信息可先撤回，再处理更正。

Editors can copy the last JSON line of each draft into a local file, one per line. The command never visits proposed URLs or writes to the archive. Deduplication applies within that input. Check earlier issues separately, review provenance, update all four languages, and use the normal approval process before any publication.

```powershell
Get-Content .cache/corrections.jsonl -Encoding utf8 | pnpm --silent corrections
```

| 返回状态 / Status | 编辑动作 / Action |
| --- | --- |
| duplicate | 合并重复反馈，保留原议题 / Link the existing issue |
| return-for-revision | 请补正 ID、版本或证据 / Request a valid record, edition and evidence |
| needs-editor | 待核实，不能直接发布 / Verify and obtain a new editorial decision |

## 6　验收与恢复 · Acceptance and recovery

```powershell
pnpm test:unit tests/community.test.ts tests/dataset.test.ts tests/knowledge.test.ts
pnpm check
```

使用隔离副本演练审核退回、来源更正、撤回、下载中断和旧包重放。对照网页、Pagefind、静态数据、MCP、问答和浏览器关注。恢复应用代码时保留当前审核历史，在当前撤回规则下重新构建并核验。若无法核实，停止对外分发。已被外部复制的内容无法远程删除。

The fixtures exercise rejected changes, corrected evidence, withdrawal, truncated downloads and rollback. Preserve current withdrawal history when restoring application code. Verify again before serving any rebuilt package. External copies cannot be remotely recalled. See [deployment recovery](pages.md) for the separate hosted procedure.

引用资料注明稳定 ID、版本、作者、原文链接和查阅时间。原始资料沿用各自权利条款。代码许可不代替第三方转载授权。

Cite the record ID, edition, author, original URL and consultation date. Check the rights for each source before redistribution. The repository code license does not grant rights to third-party material.

## 版本化工艺查询 · Versioned process queries

[工艺与证据](phase7-evidence.md)说明 `editions/{revision}/kits.json` 的证据边界。按同版清单校验此文件，结合该版归档中的来源 ID 查询。人物与机构在事件中的贡献见可选字段 `events[].contributions[]`，其中 `actor` 为参与者 ID，`role` 为四语说明，`source` 为事件引用的来源。

Check the [configuration guide](phase7-evidence.md) before using `find_kits`. Match the file against the edition manifest and resolve citations only in that snapshot. Each optional event contribution names its actor, role in four languages and a source listed on the same event.

v80 起，严格拒绝未知字段的 v1 读取器需要同步 [Archive Schema](../schemas/archive.schema.json)。旧版事件没有贡献字段，不得从相邻条目推断贡献角色。

Strict v1 readers must update the [archive schema](../schemas/archive.schema.json) for the optional contributions field introduced in v80. An absent role is unknown.

[对象与关注查询 / Subject queries and precise subscriptions](phase8-query.md)

## 第 88 版兼容性 · Edition 88

严格验证档案的客户端需要同步 [JSON Schema](../schemas/archive.schema.json)。项目的 `disclosure.repository` 可携带固定版本、示例文件和仓库声明，`disclosure.maintainers` 单独记录文档明确列出的维护者。两项均为可选字段。配置、使用、实现与一般参与分开计数。

Strict readers should load the updated schema for optional repository and maintainer facts. A repository owner alone does not identify a project maintainer. Missing fields stay unknown. See [Phase 8 evidence](phase8-evidence.md).

第 89 版为单个样品的进度增加可选字段 `sample`。严格读取器应同步 Schema。仓库快照版本和硅进度版本分别返回，不能将本次代码提交当成旧批次所用版本。

The optional progress field `sample` narrows a stage to a named sample. Keep the separate repository revision and silicon scope distinct. Refresh strict readers before loading this edition.


## 地理证据与地区订阅 · Geography and regional feeds

[新版查询与验收示例](phase9-acceptance.md)涵盖 `geo`、`region`、`placeRole`、`locations.json` 及按地区订阅。静态索引包含全部事件和带来源的地点关联。

[Geography examples](phase9-acceptance.md#english-query-examples) cover event evidence, region and role filters, the new versioned location index and the regional feeds. Read the current edition before resolving a link.

## 项目比较、证据和关注 · Project evidence · v102

在百科或全景选择 2–3 个项目，可切换四种语言、复制链接、进入证据页再返回。使用 `?compareProjects=opentitan,tropic01,tinyqv#project-compare` 复现。技术层只说明列出的模块和版本。代码提交、硅片进展和主体事件关联的批次分别核对。项目名相近时用稳定 ID。无效或重复的选择需由读者修正。

在「專案全景」或百科選擇兩至三個專案，查看各技術層和原始資料。「資料未說明」表示證據不足，「不適用」須有明確的範圍依據。點選「追蹤這些專案」可預覽清單，確認新增後才會儲存在目前的瀏覽器。

Select two or three projects in Wiki or Landscape, then check the scope and sources for each layer. A repository revision can differ from the version behind a silicon milestone. Use the project IDs for an unambiguous comparison. A shared link previews the selection without saving it.

| 入口 | 示例 |
| --- | --- |
| 项目比较 | `landscape/?compareProjects=opentitan,tropic01#project-compare` |
| 四语问答 | 哪些项目只有部分 RTL 开放？ ／ 哪些專案只有部分 RTL 開放？ ／ Which projects have partially open RTL? ／ RTL の一部だけを公開しているプロジェクトは？ |
| 条件交集 | `projects layer=gds access=open role=analog` |
| 关注预览 | `resources/?layer=rtl&access=partial#following` |

项目条件按同一条目、同一技术层匹配。组合语法支持 `purpose`、`role` 以及成对的 `layer` 与 `access`。新关注针对项目档案和出处变化，与原来的新闻和事件规则分别计算。含项目规则的导出文件采用 v4，继续接受旧格式。比较组中有成员退出时整组暂停。不同规则命中同一项目只列一次。

Project rules track profile and evidence changes. Combine purpose, roles and a layer/status pair within one project. A missing member pauses a saved comparison. Files with project rules use v4. Older imports keep their original news and event scope.

```powershell
pnpm dataset projects
'{"lang":"en","layer":"rtl","access":"partial"}' | pnpm --silent knowledge find_projects -
'{"lang":"zh-tw","ids":["opentitan","tropic01"]}' | pnpm --silent knowledge compare_projects -
pnpm knowledge ask zh 'OpenTitan 是否全芯片开源？'
pnpm knowledge ask en 'Compare projects opentitan and tropic01'
```

使用本地经验证的版本运行命令。详见[数据读取与完整性](dataset.md)和[只读 MCP](knowledge.md)。

## 设计与批次 · Design instances · v109

从流片页选两到三个设计。按批次、项目、角色或阶段缩小范围。比较页将每条观察与其出处并列。先预览单个设计或整个批次，再选择是否保存。纠错草稿带版本、设计 ID 和当前事件的出处，需要你手动提交。

從投片頁挑選兩至三個設計，核對目錄編號、程式碼版本及各次觀察的出處。可預覽追蹤單一設計或整批，確認後才儲存。更正草稿保留版本、設計 ID 與該事件的出處，需自行送出。

Choose two or three designs on the tapeouts page. Compare the entry, pinned commit and evidence for each observation. Preview one design or a whole run before saving a follow. Review the edition, design ID and source in the correction draft before submitting it yourself.

シャトル一覧から設計を 2～3 件選び、掲載番号、コミット、観測ごとの出典を比較します。設計単位またはシャトル単位のフォローは、プレビューを確認してから保存します。訂正案の版、設計 ID、当該イベントの出典を確認し、自分で送信してください。

```powershell
pnpm dataset designs
'{"lang":"en","run":"tt06","stage":"tested"}' | pnpm --silent knowledge find_designs -
'{"lang":"ja","ids":["ttgf0p2-039-tinyqv","ttgf0p2-033-vga"]}' | pnpm --silent knowledge compare_designs -
pnpm knowledge ask zh 'TinyQV 参加了哪个流片批次？'
pnpm knowledge ask zh-tw 'TTGF0p2 #039 的提交版本'
pnpm knowledge ask en 'Does SimProc receipt mean the whole run was delivered?'
pnpm knowledge ask ja 'TT06 に収録された設計は何ですか？'
```

[验收与两条导读 · Acceptance and reading guides](phase11-acceptance.md)

## 四语新闻回顾与 Blit · News reviews and Blit

参阅[任务 112–114 使用指南](phase12-services.md)，核对精选订阅、手动选题、按期查询与逐篇纠错。

See the [news services walkthrough](phase12-services.md) for the separate insight feeds, local editorial export, windowed queries and corrections.
