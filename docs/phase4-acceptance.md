# Phase 4 验收记录 · Acceptance record

任务 32–35 在 [#90 合并后的基线](https://github.com/retroSoC/material/commit/c3231b3f7055c71157cac67a54abb25489118ba1) 上本地验证。第 65 版仅更新界面，TT01 的事实、译文及术语摘要均与原签核一致。第 64→65 版新增、直接修改、移除和引用失效各为 0。

以下为第 65 版的本地验收基线。交付审查后，第 66 版将纠错草稿绑定到所读页面版本，拒绝跨版本草稿，并处理损坏的浏览器订阅状态。两版均保留在审核历史中。最终部署结果见 [PR #91](https://github.com/retroSoC/material/pull/91) 对应的 main 检查与 Pages 运行记录。

The table records the v65 pre-release checks against a hosted v64. Revision 66 adds stale-page rejection and local storage recovery. Check the main push and its Pages run for hosted evidence.

| 范围 / Scope | 证据 / Evidence |
| --- | --- |
| 29–31 合并 / Merge | [PR #90](https://github.com/retroSoC/material/pull/90) · [preview](https://github.com/retroSoC/material/actions/runs/51914943111) · [protected review](https://github.com/retroSoC/material/actions/runs/51915947631) · [main](https://github.com/retroSoC/material/actions/runs/51916207852) · [Pages](https://github.com/retroSoC/material/actions/runs/51916948401) |
| 32–35 本地 / Local | Node 26.14.0 · pnpm 12.25.1 · SITE_BASE=/material/ · VITEST_MAX_WORKERS=1 · pnpm check passed |
| 单元 / Unit | 42 files · 237 tests passed, including 40 bilingual question pairs at fixed edition 64 |
| 浏览器 / Browser | 64 Playwright tests passed. Reviewed both languages at 1320 and 390 CSS pixels. Mobile emulation only |
| 公开包 / Public build | 1,650 dataset files verified · 1,792 pages · 3,584 viewport checks · 0 errors |
| 摘要 / Artifact digest | ad358eef5000c2137cef0b5b0c238b011faf3655c8c58cf270f7dd0a1787f291 |
| 远端 / Hosted | The standalone Blit example ran against the v64 public site from an empty folder. No hosted CI or live browser test of v65 |

## 演练与局限 · Rehearsal and limits

- [订阅和纠错测试](../tests/community.test.ts)验证组合去重、来源更正、重复反馈、退回、签核、撤回、下载中断及旧快照拒绝。隔离副本重建后，检索与问答不再返回撤回材料。新旧版本的测试数据不写入真实审核记录。
- [浏览器测试](../tests/e2e/publication.spec.ts)覆盖导出、清空、导入、语言切换、断网、纠错草稿、撤回后的链接清理、Pagefind 与订阅源。没有实际发送 GitHub issue。
- [开发者指南](developer-guide.md)中的 Yosys 样例已分别核对本地 v65 与线上 v64。纠错命令对模拟输入依次返回 needs-editor、duplicate 和 return-for-revision。Blit 双语选题仅作 dry-run。
- Recovery was simulated with isolated packages. A truncated download and a prior package pinned to the current digest both failed closed. No production rollback, remote issue submission or automatic publication was performed.
- The question service uses templates. A question about reopening cancelled TT10 may return the cancellation with status answered. This does not establish a reopening date.
