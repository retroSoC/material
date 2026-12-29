# 订阅、搜索与数据下载 · Feeds, search and downloads

进入 `zh/resources/`、`zh-tw/resources/`、`en/resources/` 或 `ja/resources/`，选择全站、项目、地区或技术分类。复制订阅地址，或直接下载带来源的四语数据。编辑预览显示待审内容的范围和数量。只有公开构建才提供下载和订阅地址。

Choose a feed in `zh/resources/`, `zh-tw/resources/`, `en/resources/` or `ja/resources/`. Downloads include all four languages. The editorial preview shows draft counts. Feed links and downloads become available in published builds.

## 地址 · Paths

以站点根路径为起点，例如 `/material/`。`{lang}` 取 `zh`、`zh-tw`、`en` 或 `ja`，订阅与站点地图的语言标签依次为 `zh-Hans`、`zh-Hant-TW`、`en` 和 `ja`。原有简中和英文地址继续有效。

Resolve these paths against the project base, for example `/material/`. Use `zh`, `zh-tw`, `en` or `ja` in URLs. Feeds and sitemaps identify these languages as `zh-Hans`, `zh-Hant-TW`, `en` and `ja`. Append `feed.xml` (RSS 2.0), `atom.xml` (Atom) or `feed.json` (JSON Feed 1.1) to each feed directory.

| 内容 / Coverage | 路径 / Path |
| --- | --- |
| 全站新闻 / All news | `{lang}/` |
| 项目 / Project | `{lang}/feeds/project/{id}/` |
| 技术分类 / Topic | `{lang}/feeds/topic/{id}/` |
| 地区 / Region | `{lang}/feeds/region/{code}/` |
| 站点地图 / Sitemaps | `sitemap.xml`, `{lang}/sitemap.xml` |
| 发布清单 / Manifest | `manifest.json` |
| 四语档案 / Four-language archive | `api/v1/archive.json` |
| 分组记录 / Datasets | `api/v1/{entities,projects,events,news,sources,metrics,tapeouts,geography}.json` |
| 批量下载 / Bulk downloads | `api/v1/{entities,events}.csv`, `api/v1/{entities,events}.jsonl` |
| [版本清单与静态查询 / Versioned datasets](dataset.md) | `api/v1/editions.json`, `api/v1/records/{group}/{id}.json` |

[本地检索、MCP 和证据问答 · Local search, MCP and answers](knowledge.md)

## 统计与版本 · Counts and versions

- `totals.pages` 统计各语言的内容和导航页，省略根目录跳转与错误页。`events` 按事实 ID 计数，`news` 按报道 ID 计数。关联多个事件的报道在每个匹配频道各出现一次。
- `totals.pages` counts localized pages, excluding the root redirect and error page. Events and reports have separate stable IDs. Each matching feed lists a report once even when several events match.
- `revision` 和 `updatedAt` 表示发布序号和发布时间。清单和数据集顶层使用整站版本，分组记录和 `archive.json` 的 `versions` 使用仍在生效且包含该 ID 的最近一次批次版本。`sourceUrls` 指向证据。`on` 是事件日期，`published` 是原始来源日期，两者保留原始精度。
- The manifest and dataset envelopes carry the edition number and time. Per-record metadata and `archive.json`’s `versions` use the newest active batch containing that ID. Follow `sourceUrls` to the evidence. Event dates (`on`) and source dates (`published`) retain their original precision.
- CSV 使用带 BOM 的 UTF-8，字段内的引号会转义。可能触发表格公式的值会添加单引号前缀。完整嵌套字段请使用 JSONL 或 JSON。
- CSV uses UTF-8 with a BOM, doubles embedded quotes and prefixes possible formulas with an apostrophe. Use JSONL or JSON for lossless nested records.

四语版在原有 CSV 表尾追加两列，实体与事件共用以下表头。旧客户端应按列名取值，移除固定列数限制。JSONL 沿用同组 JSON 的记录结构。本地化文本、百科正文和记录的页面地址均使用 `zh`、`zh-tw`、`en`、`ja` 作键。详见[迁移和旧缓存处理](dataset.md)。

The last two columns add the Japanese title and summary. Read headers by name and remove fixed-width assumptions. JSONL items match the corresponding JSON group. The [migration guide](dataset.md) explains when to replace cached data.

```csv
"id","kind","zh","en","summary_zh","summary_en","on","end","entity","source_ids","source_urls","revision","updated_at","zh-tw","summary_zh-tw","ja","summary_ja"
```

## 验证 · Verification

`pnpm build:public` 仅重放公开历史，输出到 `.cache/editorial/public/`。配置 `SITE_ORIGIN` 为实际源站（不含子路径），`SITE_BASE` 为项目路径。无有效批次时没有可部署的页面。请勿发布 `dist/`，其中包含待审内容。

Run `pnpm build:public` to replay approved history into `.cache/editorial/public/`. Set `SITE_ORIGIN` to the origin without the project path and `SITE_BASE` to the project path. No active batches means no deployable pages. Keep the draft `dist/` private.

公开搜索先匹配名称和别名，再按当前语言载入 Pagefind 全文索引。索引不可用时，保留快速匹配并提示读者。撤回后重新构建，核对各语言版本、订阅、站点地图和导出。

Search matches names and aliases immediately, then adds full-text Pagefind matches in the current language. If the index is unavailable, a notice accompanies the quick results. Rebuild after withdrawals and check all languages, feeds, sitemaps and exports.
