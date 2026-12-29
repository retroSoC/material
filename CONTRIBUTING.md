# Contributing · 参与贡献

## Git 与 GitHub 协作

请遵循[开发、审查与分支清理规范](docs/delivery.md)。分支名、提交、PR 标题和正文、Issue、审核、评论、合并说明、发布说明及自动化协作文字一律使用英文。网站四语内容和中文文档保留原文。提交 PR 时使用[英文模板](.github/PULL_REQUEST_TEMPLATE.md)。

See the [delivery policy](docs/delivery.md). Use English for Git and GitHub collaboration. Open a draft, then mark it ready for independent review. Retain the remote branch until production acceptance and clean up the merged local branch manually.

原始 715 条记录已进入[编辑素材库](data/library/)。从[迁移对照表](data/library/mapping.tsv)定位记录，按[迁移说明](docs/migration.md)处理疑点。

## 内容审核

参见[编辑审核与发布指南](docs/editorial.md)。翻译工作单和校样留在本地。审核决定由编辑填写并通过 Git 评审。发布或撤回时新增历史记录，不覆盖历史版本。

1. 查阅原始证据，记录来源名称、作者、直接链接和原始行号。普通网页使用页面日期，社交媒体日期保留素材库标明的时区。只知道月份时不要补日期。
2. 检索已有 ID 和别名。新增报道引用已有事实。多个日期可能需要多个事件，多个来源也可能指向同一个事件。
3. 同时核对简中、台湾繁中、英文和日文的标题、摘要、正文与共用事实。AI 可起草译文，编辑对照原文复核术语、单位、否定词和归因。事实或任一语言发生变化，旧稿的审核结论不能沿用。
4. 运行 `pnpm validate`。将输出的批次摘要、待核来源、修改原因和证据链接附在评审说明中。正文或数据变化会改变摘要。该摘要用于辨认待审版本，不构成批准。
5. 运行 `pnpm check`，对照四种语言检查主张、日期、跳转、来源和阅读体验。预览允许展示带状态的编辑样例，内容发布另行审核。

## Review checklist

- Keep one stable ID per record. Link each report to its events, and each event to its project and sources. Check [the data model](docs/data-model.md) before adding fields.
- Check Simplified Chinese, Taiwan Traditional Chinese, English and Japanese together. Compare names, units, numbers, dates and uncertainty against the sources. Credit a claim to its author.
- Include the motivation, original links, unresolved evidence, review revision, test results and screenshots for visual changes in the change description.
- Run `pnpm schema` after a contract change. Review the schema diff and run `pnpm check`. The workflow runs on pull requests, pushes to main and manual dispatch. The check includes the release audit. Only verified main push artifacts are eligible for automatic deployment.
