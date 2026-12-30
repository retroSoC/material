# GitHub Pages 发布与恢复

> 四语包逐字节核对四份首页、四份 JSON Feed、公开清单、Pagefind 清单和全量档案，共 11 项。手动恢复时，v1–v97 双语包保留 7 项，v98–v105 三语包保留 9 项。自动部署仅接受四语正式包。见[四语发布](japanese.md)。

项目站点使用 [中文首页](https://retrosoc.github.io/material/zh/) 和 [English](https://retrosoc.github.io/material/en/)。仓库 Pages 的发布源为 GitHub Actions，源站为 `https://retrosoc.github.io`，所有内容位于 `/material/`。更改域名前同时检查组织站点的域名继承和两个语言版本的规范链接。

## 从审核到上线

1. 按[编辑指南](editorial.md)核对四语版本和来源。`pnpm check` 会分别构建草稿和公开版本。草稿目录 `dist/`、编辑历史、签核与验收记录都不能传到 Pages。
2. [检查工作流](../.github/workflows/check.yml)对 PR 执行类型、数据、迁移、单元、构建、Pagefind 和浏览器检查。只有 `main` 的 push 能在通过检查后保存 `material-<提交 SHA>-<尝试次数>`，保留 30 天。包里包含通过浏览器验收的 `public/` 和构建凭据 `build.json`。
3. [部署工作流](../.github/workflows/pages.yml)验证仓库、工作流 ID 和文件、事件、提交、尝试次数和成功步骤，校验下载摘要并复算完整目录的文件指纹。只将 `public/` 交给 Pages。发布任务只运行固定版本的官方部署动作。它不检出代码，也不执行仓库脚本。
4. 在 [部署历史](https://github.com/retroSoC/material/actions/workflows/pages.yml) 中查看每次上线的来源提交、检查运行编号、内容版本、文件数量、指纹及 Pages 产物编号。最后一个任务逐字节核对四种语言的首页和 JSON Feed、Pagefind 清单、[版本清单](https://retrosoc.github.io/material/manifest.json)及完整 JSON 数据，共十一项。上线后还应在浏览器中切换语言并尝试项目别名查询。

PR 不上传站点。失败、跳过、手动触发的预览检查或已被更新取代的推送均不能自动上线。部署工作流的手动入口仅接收来自该仓库、已通过验证且仍有产物的 `main` 推送。

## 四语页面的浏览器检查

[v107 首次主分支运行](https://github.com/retroSoC/material/actions/runs/52552606278/attempts/1)的桌面语言菜单测试超过 30 秒。该用例包含键盘操作和连续 12 次来源页导航，日志没有定位到某一次点击。[同提交重跑](https://github.com/retroSoC/material/actions/runs/52552606278/attempts/2)通过，发布作业用了 14 分 56 秒，其中 13 分 34 秒用于浏览器遍历。

- 菜单测试在每种设备上共用一个独立会话，依次检查键盘和关闭行为、四段各三次的语言切换。每次点击都验证查询串、锚点、页面语言、可见来源和保存的偏好。运行 `pnpm test:e2e tests/e2e/language.spec.ts --grep "native language menu"` 可单独复测。CI 日志列出各段耗时。
- 草稿和正式包的本机测试服务器只为本次构建中带指纹的脚本、样式、字体和 WebP 设置浏览器缓存。页面、数据和检索索引仍按原方式请求。草稿结束时复查资源内容。正式包在验证前后复算全目录指纹，文件增删或变更都将阻止发布。线上响应头不受影响。
- `preview` 仍在全部前置作业通过后验证同一份公开包。至少有 4 个可用逻辑处理器且清单达到 1,000 页时，每个视口使用两个隔离的浏览器上下文分担页面，否则每个视口使用一个。查看 `BROWSER_CHECK` 和 `VIEW_SHARD` 确认实际并发数和耗时。按视口核对每条路径恰好一次，再检查所有片段目标。独立上下文不能相互补足缺页或缺失锚点。

## 检查耗时和故障定位

[v91 主分支首次检查](https://github.com/retroSoC/material/actions/runs/52129392991/attempts/1)中，160 个 Playwright 用例耗时约 491 秒，随后公开包验证耗时约 302 秒。计入准备环境、类型检查、单元测试和构建后，任务在上传前达到 15 分钟上限。[同一提交重跑](https://github.com/retroSoC/material/actions/runs/52129392991/attempts/2)耗时 14 分 37 秒。[同机并行试验](https://github.com/retroSoC/material/actions/runs/52197109234)中，草稿全站遍历与公开包验证争用资源，桌面遍历触发原有时限。

本地继续用 `pnpm check` 串行执行完整套件。Actions 在同一提交上分配以下任务，每个运行器都按锁文件独立安装，不共享草稿或构建目录。

- `quality` 执行类型检查和全部单元测试。
- `browser_1` 和 `browser_2` 分别执行含数据校验的 `pnpm build`，再用 Playwright [分片](https://playwright.dev/docs/test-sharding)执行完整测试集的两半。可在本地构建后依次运行 `pnpm test:e2e --shard=1/2` 和 `pnpm test:e2e --shard=2/2` 排查问题。
- 必需检查 `preview` [始终检查前置结果](https://docs.github.com/en/actions/reference/workflows-and-actions/workflow-syntax#jobsjob_idneeds)。前三项都成功且提交、运行编号、尝试编号一致后，才执行 `pnpm release:verify`。桌面与手机模拟独立遍历同一份签核公开包，并分别核对每个锚点。仅通过验证的主分支包可暂存上传。

出现失败时先查看各任务的首个失败步骤。若确认需重试，请重跑整个工作流，单独重试失败任务不能为当前尝试补齐其他任务的凭据。比较耗时时按最早任务开始到最后任务完成计算，另行记录排队时间。并发任务的运行器用时需分别计入资源消耗。

## 恢复已验证的产物

出现搜索、链接或翻译异常时，先查明上一次可用的检查运行编号和 40 位提交 SHA。确认恢复不会重新公开已撤回的内容。使用以前的 `Check bilingual preview` 推送运行编号。请区分检查编号、部署编号和产物编号。

```sh
gh run list --repo retroSoC/material --workflow check.yml --branch main --event push --status success --json databaseId,headSha,url
gh workflow run pages.yml --repo retroSoC/material --ref main -f check_run=CHECK_RUN_ID -f commit=SOURCE_COMMIT_SHA
```

在部署历史中核对 `prepare`、`deploy` 和 `online` 三个任务，打开该包内的全部语言，搜索 `TT01` 与 `香山`，比对清单的 `revision` 和 `api/v1/archive.json` 的数据版本。每次新的 `main` 推送通过检查后都会正常发布。需要持久修复时，通过新 PR 更正内容或代码并检查最新产物。

若产物已过期，在独立分支恢复对应提交的可用实现并保留现有审核历史，按需补做编辑复核。通过 PR 重建并重新验证。撤稿或错误更正请优先使用[版本化撤回](editorial.md)，确保两个语言版本和所有渠道同时更新。

## 隔离演练

运行 `pnpm release:rehearse`。脚本在临时目录中重放当前签核历史，构建 A，模拟撤回 IHP 来源得到 B，再恢复保存的 A。演练根据当前有效快照查找引用这条来源的全部批次，按稳定 ID 合并其余批次。每一步都核对发布清单的完整记录与页面集合、各语言订阅和公开数据，并在浏览器中验证搜索与报道地址。记录位于 `.cache/release/rehearsal.json`，临时撤回不进入真实发布历史。

例如，内容版本 6 中的 `shuttles` 和 `open-processes` 都引用 `ihp-pilot-report`。在隔离副本里撤回这条来源，页面由 282 减为 240。恢复后回到 282 页，843 个文件的指纹全部与原包一致。页面增减量会随着批次引用关系变化。

2026-12-24 首次上线前在本地完成演练，结果如下。跨平台构建可能产生不同的资源文件名，恢复对比以同一份备份为准。

| 操作 | 内容版本 | 页面 | 文件 | 目录 SHA-256 |
| --- | --- | --- | --- | --- |
| A | 1 | 112 | 395 | `041fe4a0100dfbcf2debba2fceed3b1f306c56575c481b072c0b71c5420932a0` |
| B，仅演练 | 2 | 104 | 373 | `a6e8305dd6ca7561b5158a5e16eb457e60a7e63e732b9d08a18a52f772b3a065` |
| 恢复 A | 1 | 112 | 395 | `041fe4a0100dfbcf2debba2fceed3b1f306c56575c481b072c0b71c5420932a0` |

配置可参照 [GitHub Pages 自定义工作流](https://docs.github.com/en/pages/getting-started-with-github-pages/using-custom-workflows-with-github-pages)和 [Astro 的 GitHub Pages 指南](https://docs.astro.build/en/guides/deploy/github/)。
