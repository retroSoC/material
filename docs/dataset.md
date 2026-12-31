# 版本化数据集与静态查询 · Versioned data and static queries

## 四语迁移 · Four-language migration

四语版沿用 `api/v1/`、`schemaVersion: 1` 和既有 ID。站点 `manifest.json`、API 的 `editions.json` 及 `editions/{revision}/manifest.json` 均声明以下字段。此处只列语言信息。

```json
{ "format": "quadrilingual", "languages": ["zh", "zh-tw", "en", "ja"] }
```

应用升级时，先让读取器识别格式和完整语言列表，再更换数据。两个 API 清单必须一致。切换格式后应清除旧分片、索引及快照，按新清单重新读取。只有第 1–97 版的历史双语包可同时省略两个声明。新版缺字段、语言混用、摘要不符或语言次序错误时停止读取。双语包不提供 `zh-tw` 或 `ja`。v98–v105 必须标明 `trilingual`，按 `zh`、`zh-tw`、`en` 的顺序声明语言，不能请求 `ja`。严格三语客户端应在四语首发前升级。

The paths, IDs and schema version stay stable. Read both API markers before opening a package. Upgrade strict field lists first, then replace the entire local cache on a format change. Only historical editions 1–97 may omit both declarations. Reject partial declarations, inconsistent languages or missing translations. The checked [Blit client](blit-example.mjs) checks all three historical formats and rejects mixed editions.

三语迁移增加繁中，四语迁移再增加日文。记录与整包的 `contentHash` 包含全部译文。`changes.modified` 只按迁移前已存在的字段比较，新增译文不会单独触发更正。后续四语版本的任一译文变化均参与比较。关注规则和已读状态沿用原存储，实际更正及撤回继续提示。

Full content hashes include every translation. At the first transition, the change list compares the fields present in the previous edition. Adding Traditional Chinese or Japanese alone at the respective migration creates no correction alert. Later translation edits count as changes. Existing follows and read state carry forward, including real corrections and withdrawals.

## 本地复现 · Local reproduction

从仓库根目录运行。首次构建会从空目录重放已签核版本，替换本地公开预览，不发布到网上。PowerShell 示例使用项目子路径。

Run from the repository root. The public build uses a clean staging directory and replaces only the local published preview. These commands do not deploy.

```powershell
$env:SITE_BASE='/material/'
$env:SITE_ORIGIN='https://retrosoc.github.io'
pnpm dataset replay
pnpm build:public
pnpm dataset get events tt01-opens
pnpm dataset get events yosys-072-release
pnpm dataset events 2022 unknown
pnpm dataset events - cn
pnpm dataset changes
```

本地回放报告位于 `.cache/dataset/replay.json`，只供核对。公开文件位于 `.cache/editorial/public/api/v1/`。保留[既有下载、订阅及路径](data-services.md)。静态主机按文件名查询，组合筛选由客户端取交集。

Keep the full replay report private. Resolve API paths against the site base, e.g. `/material/api/v1/`. Use the client to intersect event IDs across static indexes.

## 读取顺序与校验 · Reading and integrity

1. 从当前可信站点的 `manifest.json` 取得整站版本，再取 API 下的 `editions.json`。只接受 `schemaVersion=1` 且 `revision` 与预期一致、列在 `available` 中的版本。旧版范围 `superseded` 只提供当前替代版本，历史内容不对外提供。
2. 按 `manifest.bytes` 与 `manifest.sha256` 核对 `editions/{revision}/manifest.json` 的原始字节。清单含七类 `counts`、总数 `total`、时间 `updatedAt`、内容摘要和文件表。读取文件时逐级核对长度、SHA-256 和版本。完整快照 `editions/{revision}/archive.json` 与当前 `archive.json` 内容相同，沿用原始格式。
3. 单条查询使用键 `{group}/{id}`。对 JSON 字符串形式的键（含双引号）以 UTF-8 求 SHA-256，取首个小写十六进制字符作为 `catalog/{字符}.json` 文件名。先按清单校验该分片，再按其 `records[key]` 校验 `records/{group}/{id}.json`。沿 `sourceIds` 以同一方式查询来源。
4. `years/{year}.json` 按事件起始年份索引，`regions/{code}.json` 仅使用事件明确关联的地理对象。缺失位置或代码放在 `regions/unknown.json`。保留地理角色，机构所在地不等于举办地。索引只列有记录的键，未知文件、缺字段、错误摘要或混用版本均停止读取。对有效索引取交集可以得到空数组。
5. `changes/{previous}-{revision}.json` 仅覆盖最近一次相邻变更，首版没有该文件。`added`、`modified`、`removed` 和 `invalidated` 都是键数组。最后一类记录自身未修改，因引用变化需要刷新。删除只保留键。跳过多个版本时重新拉取完整当前快照，清理不再有效的缓存。

Pin the current trusted site revision before reading the API. Check the edition root, then the byte length and SHA-256 of the version manifest, each requested catalog shard and each record. Use the first hex digit of SHA-256 over the UTF-8 bytes of JSON.stringify(group + '/' + id) for the shard. Follow sourceIds through the same checked reader. The latest adjacent diff distinguishes direct edits from dependent records needing a refresh. After missing a revision, replace the entire snapshot. Index by start year and explicit geography only.

离线样例可将需要的文件按相对路径放入空目录，目录根是 `api/v1/`。第 64 版 TT01 示例需要版本入口、清单、事件及两条来源的分片和记录。可用 [openDataset](../tools/dataset/reader.ts) 的 `reads` 获取文件列表。示例命令使用已核对的第 64 版。

For an offline subset, copy just the relative paths in the reader’s `reads` map. Supply a previously verified revision. File checksums detect corruption, they do not authenticate a replaced catalog. Offline copies cannot detect later withdrawals until refreshed.

```powershell
pnpm dataset get events tt01-opens --api .cache/editorial/public/api/v1 --revision 64
```

## 关系索引 · Relationship index

第 76 版起，`editions/{revision}/relations.json` 随版本清单一同校验。运行 `pnpm dataset relations` 可读取。七类归档记录保持不变。

- cases 中的每一项对应一个主体、事件及技术版本。sources 说明摘要和日期的事件级证据，edges 中的 target、relation 和 sources 指向明确的技术关系与原始证据。不得合并两个版本或用共同出现代替直接证据。
- runs 按批次列出状态、工艺、阶段记录、指标与事件明细。dates 中的每个日期都来自 events 中可定位的非计划事件或有来源的 call 日程。window 只筛选开放与截止事件。只按唯一批次的 metric.value 合计，保留未知值。sources 为引用的原始出处。
- 旧版清单未列出该文件时，本地读取器从通过核验的快照推导相同结构。已列出的文件若缺失、损坏或与快照矛盾则停止。

The manifest covers the compact relation index. Each case has one subject, event and technical version. Intersect direct targets within that case. Count submitted-project metrics once per run. A missing measurement remains unknown. A missing file advertised by the manifest is an error. Check [the Blit example](blit-example.mjs) for a read-only client.

## 字段与来源 · Contract and evidence

[档案字段定义及取值范围](../schemas/archive.schema.json)由 [archive.ts](../schemas/archive.ts) 生成。每个 `record` 直接使用对应组的严格类型，缺失的可选字段省略。日期精度保留年、月或日。四语版的本地化文本和百科正文均使用非空 `{zh,"zh-tw",en,ja}`。稳定 ID 在全库唯一。

| 组 / Group | 字段及语义 / Fields |
| --- | --- |
| sources | name、author、authorUrl?、url、grade、verification、published?、consulted?、lines?。原文日期、查阅日与素材行号分开 |
| entities | name、intro、aliases、kind、sources、disclosure?、silicon?。工艺为 nm，频率为 GHz，技术层与芯片状态各有证据。项目为 kind=project 子集 |
| events | title、summary、kind、topics?、milestone?、on、end?、entity、related?、shuttle?、location?、sources。日期区间不补造日 |
| news | title、summary、source、events。报道日期取对应来源的 published |
| tapeouts | name、parent?、status、call?、process?、sources。征稿起止和截至日期与真实流片进度分开 |
| metrics | shuttle、measure、value、sources。submitted-projects 为投稿项目数，以批次和指标去重 |
| geography | name、region?、role、sources。角色为场地、机构、作者或制造厂 |

单条文件另含 `schemaVersion`、整站 `revision`、`group`、`record`、最新有效批次 `batch.{revision,updatedAt}`、`references`、`sourceIds`、各语言的 `pages` 和 `contentHash`。只有实体包含 `wiki`。来源的 sourceIds 指向自身。没有独立详情的来源、指标和地理对象分别链接到来源、统计和地图页。

内容摘要使用 [digest](../tools/editorial/batch.ts) 对 `[group,record,wiki或null]` 求值，递归按键名排序，保留数组次序。整站摘要取记录键到内容摘要的映射。批次、构建时间及页面地址不影响事实变化。版本号改变时应更新缓存，即使差异为空。

Each record follows the generated schema. Optional properties are omitted. Dates retain year, month or day precision. Batch stamps identify the latest active batch carrying the ID. Content hashes cover the group, raw facts and localized wiki text, ignoring batch stamps, build times and page routes. Object keys are sorted recursively and array order is significant.

第 67 版增加可选的 events[].technologyLinks、tapeouts[].processSource 与 tapeouts[].progress。旧版记录和查询地址保持可用。使用严格字段白名单的客户端先更新 Schema。详见[证据表](phase5-evidence.md)。

Edition 67 adds optional technology links on events and process citations and stage evidence on shuttles. Strict readers should update their schema. Preserve the event date and the stage evidence cutoff separately.

## 边界与验收 · Scope and checks

- 62→63 无事实变化。63→64 新增 Yosys 的来源、事件和新闻共 3 条。TT01 开放投稿为 2022-08-17，原报道为 2022-09-04。2021-07 的雁栖湖事件保持月精度。
- `pnpm check` 覆盖签核回放、证据更正、旧版或损坏包、撤回后重建、各语言链接及全部有效记录。已下载副本无法远程撤回。重新联网须先刷新版本入口。
- 参照[署名说明](credits.md)区分代码、原创说明与第三方资料。此试点未改变 LICENSE 或授予新的再分发权。批量转载原创说明或复用第三方内容前，需分别确认授权。
- The pilot adds no license grant. Check the existing credits and obtain appropriate permission for redistribution. Keep intake, drafts, review records and historical reports out of the public package.

## 第 102 版起的项目索引 · Project index from v102

从 `editions.json` 取得当前版本号并核对清单，以下文件均位于 `editions/{revision}/`。只读取清单列出的文件。旧版继续使用当时的公开契约，未提供项目索引的版本不能返回项目比较结果。

- `projects.json` 的 `projects` 按 ID 排序。每行提供名称、用途、功能及来源、版本、仓库快照、范围说明、原文位置、六层状态与各自的来源 ID、硅片阶段和主体事件指向的批次。用 `sourceIds` 回查原文。筛选时在同一个层元素上同时检查 `layer` 与 `access`。只有 `open` 明确表示已开放。`na` 有范围依据，`unknown` 没有对应层的主张。
- `questions.json` 是 v102–108 浏览器使用的无损 JSON 表示。对象首项索引对应 `shapes` 中的列名，数组以 null 开头。`batches` 将记录 ID 指向 `stamps` 中的版本与时间。浏览器先核对此文件，重建后再次按原始 `archive.json` 的字节数和 SHA-256 校验。普通关键字搜索不读取问答包。切换版本、数据损坏或撤回时不使用旧缓存。

For v102 and later, resolve `projects.json` through the pinned edition manifest. Match the access status and layer on the same cell. Each affirmative cell links to a source ID. An undocumented layer has no claim. Read `repository` and the silicon record independently. In v102–108 the browser verifies both the compact question payload and the reconstructed archive. External clients may keep using the full archive. See the [walkthrough](developer-guide.md) for queries.

## v109 · Design instances and browser answers

- Read `editions/{revision}/designs.json` through the verified manifest. `designs[]` contains one row per stable ID with project and run IDs, entry, source revision, process and process source. A null value remains unknown. `byProject` and `byRun` contain ID arrays pointing to those rows. Join `claims[].event` and `claims[].sources` to the same edition. The date belongs to the event. The design revision denotes a source commit and the edition revision denotes an archive version.
- From v109, the browser reads one `answers-{lang}.json` on demand. Its manifest entry pins the bytes. Its archive fingerprint and locale bind the projection to the requested snapshot. Verification regenerates all four projections from that snapshot. The full archive and lossless `questions.json` remain available. Reject a changed root, mixed versions or failed integrity checks.
- v109 起可用 `pnpm dataset designs` 双向反查。按设计 ID 去重，角色与阶段必须出自同一条观察。旧版不提供本索引。查询旧数据需按原版本核对原文，不从名称或同篇报道推断批次。浏览器只读取当前语言的问答包，保留跨语言检索所需字段。

## v116 · News index

The signed manifest lists `editions/{revision}/news-index.json`. Read the [field definitions and upgrade notes](phase12-services.md). Update strict pre-v115 clients before reading coverage-bearing news. News and insight feeds have independent IDs.
