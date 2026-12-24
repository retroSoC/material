# 数据规范 · Data model

[原始版本](https://github.com/retroSoC/material/blob/b68c07ee6dde988c7bd29c81e10c86cc0c44afa0/info.md)是本批次的出处。`sources.lines` 按该版本的一整行或连续行段定位，网页同时显示外部原文和仓库出处。顶层 YAML 供三组双语样例使用。另见[全量编辑素材库的格式与核查](migration.md)。

## Records

Each top-level YAML file in `data/` contains a YAML array. The file stem is its key in the [combined JSON Schema](../schemas/archive.schema.json). IDs are lowercase ASCII slugs, globally unique and independent of names, languages and dates. The same localized record builds both routes.

| File | Role | Links and constraints |
| --- | --- | --- |
| sources.yaml | Original evidence | Direct HTTPS URL, bilingual name, author, source grade, verification, optional report date and line references. |
| entities.yaml | Project profile | Bilingual name, aliases, introduction and sources. Optional silicon measurements share one source and one set of values across languages. Each profile has `zh.md` and `en.md` under `content/wiki/<id>/`. |
| events.yaml | Historical occurrence | The occurrence date and optional end use the same precision. Each event references an entity, evidence and optionally a shuttle or location. |
| news.yaml | Coverage | References an original source and one or more events. The source supplies the publication date when known. |
| tapeouts.yaml | Shuttle | The parent is an ID. An outer host and an inner submission are distinct. Cycles are invalid. |
| metrics.yaml | Measurement | One submitted-project count per submitted run. Parent and cancelled runs have no submission count in this preview. |
| geography.yaml | Place and its role | Venue, institution, author or foundry. Empty until evidence establishes a place for the relevant role. |

The [Zod model](../schemas/archive.ts) defines shape and date syntax. [Cross-record checks](../tools/archive.ts) validate IDs, references, interval ordering, distinct measurements and paired articles. A JSON Schema validator on its own cannot enforce all of these rules. The preview fingerprint covers all sample records and wiki text. Independent batch reviews bind the shared facts, both languages, terminology, interface copy and prior publication version.

## 时间与证据

- 引用日期保留为字符串，支持年、年月和真实日历日期。X 原帖以原始素材库的新加坡时间日期为准。没有发布日期时不借用事件日期。
- S 为正式公告、项目文档或原始论文，A 为维护者说明，B 为媒体或机构报道，C 为社区讨论或转发。证据等级和是否已查阅原文是独立字段。
- 一条经核实的维护者自述可以用于三个栏目。只归纳原帖能支持的主张。计划、暂停和取消按各自证据记录。
- 每个草稿预览页面都带有禁止索引的标记，任何双语修订均需编辑重新审核。[发布构建](editorial.md)只读取已审核的历史快照，独立生成页面、搜索、订阅和导出。

## Example relationships

`tt01-report` supplies the publication date of `tt01-on-mpw7`. That report links `tt01-opens` and `tt01-closes`. Both events refer to `tt01`, whose parent is `mpw7`. The single metric `tt01-projects` is looked up by the run ID. Switching language changes the rendered text while retaining the same events and measurements.
