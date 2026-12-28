# GitHub Pages 发布与恢复

项目站点使用 [中文首页](https://retrosoc.github.io/material/zh/) 和 [English](https://retrosoc.github.io/material/en/)。仓库 Pages 的发布源为 GitHub Actions，源站为 `https://retrosoc.github.io`，所有内容位于 `/material/`。更改域名前同时检查组织站点的域名继承和两个语言版本的规范链接。

## 从审核到上线

1. 按[编辑指南](editorial.md)核对双语版本和来源。`pnpm check` 会分别构建草稿和公开版本。草稿目录 `dist/`、编辑历史、签核与验收记录都不能传到 Pages。
2. [检查工作流](../.github/workflows/check.yml)对 PR 执行类型、数据、迁移、单元、构建、Pagefind 和浏览器检查。只有 `main` 的 push 能在通过检查后保存 `material-<提交 SHA>-<尝试次数>`，保留 30 天。包里包含通过浏览器验收的 `public/` 和构建凭据 `build.json`。
3. [部署工作流](../.github/workflows/pages.yml)验证仓库、工作流 ID 和文件、事件、提交、尝试次数和成功步骤，校验下载摘要并复算完整目录的文件指纹。只将 `public/` 交给 Pages。发布任务只运行固定版本的官方部署动作。它不检出代码，也不执行仓库脚本。
4. 在 [部署历史](https://github.com/retroSoC/material/actions/workflows/pages.yml) 中查看每次上线的来源提交、检查运行编号、内容版本、文件数量、指纹及 Pages 产物编号。最后一个任务逐字节核对两种语言的首页和 JSON Feed、Pagefind 清单、[版本清单](https://retrosoc.github.io/material/manifest.json)及完整 JSON 数据，共七项。上线后还应在浏览器中切换语言并尝试项目别名查询。

PR 不上传站点。失败、跳过、手动触发的预览检查或已被更新取代的推送均不能自动上线。部署工作流的手动入口仅接收来自该仓库、已通过验证且仍有产物的 `main` 推送。

## 检查耗时和故障定位

[v91 主分支首次检查](https://github.com/retroSoC/material/actions/runs/52129392991/attempts/1)的 160 个浏览器用例耗时约 491 秒，随后公开包验证耗时约 302 秒。两者串行执行，计入安装、类型、单元测试和构建后，任务在上传前达到 15 分钟上限。[同一提交重跑](https://github.com/retroSoC/material/actions/runs/52129392991/attempts/2)耗时 14 分 37 秒。对比不同运行时，分别查看任务总耗时、完整检查步骤和上传步骤，排队时间单独计算。

`preview` 仍在一个运行器中执行完整的 `pnpm check`。类型检查、单元测试和包含数据校验的构建依次通过后，锁定版本的 pnpm [并行执行两个脚本](https://pnpm.io/cli/run#running-multiple-scripts)。日志按脚本名区分。

- `pnpm test:e2e` 在 4382 端口检查草稿站点，执行全部桌面和手机项目。发布场景的测试副本各自使用临时目录。
- `pnpm release:verify` 从签核快照独立构建公开包，在 4399 端口检查。两个视口分别遍历同一份完整页面清单，并分别核对每个锚点。以 `RELEASE_CHECK` 中的版本、页面数、访问次数、错误数和文件摘要核对结果。

`--no-bail` 让另一组在出现失败后继续完成，任一组失败都会使整步失败。只有两组成功后才可暂存和上传本次公开包。定位问题时可分别运行两个脚本，单独重跑其中之一不能作为发布依据。

## 恢复已验证的产物

出现搜索、链接或翻译异常时，先查明上一次可用的检查运行编号和 40 位提交 SHA。确认恢复不会重新公开已撤回的内容。使用以前的 `Check bilingual preview` 推送运行编号。请区分检查编号、部署编号和产物编号。

```sh
gh run list --repo retroSoC/material --workflow check.yml --branch main --event push --status success --json databaseId,headSha,url
gh workflow run pages.yml --repo retroSoC/material --ref main -f check_run=CHECK_RUN_ID -f commit=SOURCE_COMMIT_SHA
```

在部署历史中核对 `prepare`、`deploy` 和 `online` 三个任务，打开两种语言，搜索 `TT01` 与 `香山`，比对清单的 `revision` 和 `api/v1/archive.json` 的数据版本。每次新的 `main` 推送通过检查后都会正常发布。需要持久修复时，通过新 PR 更正内容或代码并检查最新产物。

若产物已过期，在独立分支恢复对应提交的可用实现并保留现有审核历史，按需补做编辑复核。通过 PR 重建并重新验证。撤稿或错误更正请优先使用[版本化撤回](editorial.md)，确保两个语言版本和所有渠道同时更新。

## 隔离演练

运行 `pnpm release:rehearse`。脚本在临时目录中重放当前签核历史，构建 A，模拟撤回 IHP 来源得到 B，再恢复保存的 A。演练根据当前有效快照查找引用这条来源的全部批次，按稳定 ID 合并其余批次。每一步都核对发布清单的完整记录与页面集合、双语订阅和公开数据，并在浏览器中验证搜索与报道地址。记录位于 `.cache/release/rehearsal.json`，临时撤回不进入真实发布历史。

例如，内容版本 6 中的 `shuttles` 和 `open-processes` 都引用 `ihp-pilot-report`。在隔离副本里撤回这条来源，页面由 282 减为 240。恢复后回到 282 页，843 个文件的指纹全部与原包一致。页面增减量会随着批次引用关系变化。

2026-12-24 首次上线前在本地完成演练，结果如下。跨平台构建可能产生不同的资源文件名，恢复对比以同一份备份为准。

| 操作 | 内容版本 | 页面 | 文件 | 目录 SHA-256 |
| --- | --- | --- | --- | --- |
| A | 1 | 112 | 395 | `041fe4a0100dfbcf2debba2fceed3b1f306c56575c481b072c0b71c5420932a0` |
| B，仅演练 | 2 | 104 | 373 | `a6e8305dd6ca7561b5158a5e16eb457e60a7e63e732b9d08a18a52f772b3a065` |
| 恢复 A | 1 | 112 | 395 | `041fe4a0100dfbcf2debba2fceed3b1f306c56575c481b072c0b71c5420932a0` |

配置可参照 [GitHub Pages 自定义工作流](https://docs.github.com/en/pages/getting-started-with-github-pages/using-custom-workflows-with-github-pages)和 [Astro 的 GitHub Pages 指南](https://docs.astro.build/en/guides/deploy/github/)。
