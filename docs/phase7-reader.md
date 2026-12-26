# 从报道到历史和关注 · Reading paths and subscriptions

## 59　同一事件的报道

新闻默认按原文日期排序，未标明的排在最后。选择“按事件浏览”后按事件日期排列，每组展示直接关联的原文和作者，组内仍按报道日期从新到旧排列。年份依据独立选择。事件年、地区、项目及主题必须在同一次事件同时成立。

第 78 版基线有 196 篇报道、212 个有报道的事件和 218 条直接关联。21 篇报道涉及多个事件，6 个事件各有两篇报道。一篇报道可以出现在两组，页首报道总数只计一次。Basilisk 的论文和平台报道可以互查。LibreLane 的沿革文章链接两个事件，不能因此合并两件事或推荐间接相连的文章。

News defaults to publication order, undated last. Select **By event** to sort groups by occurrence. The total counts distinct reports. A shared article never merges two events. The year control independently selects publication year or event year.

## 60　从首页进入历史

首页分别读取报道原文日期、签核版次、精选专题截止日。打开主线可查看 OpenCores、LEON、RISC-V、SKY130、Open MPW 和 TT01，也能转入国内路径。点击日期跳至相应年份，点击标题查阅事件和原文。导读只引用本版记录。撤回其中一个节点后，重建时隐藏该条导读，其余完整导读保留。

Home shows the latest publication date, the approved edition and the featured insight’s cutoff separately. Follow a guide, jump to a year by date or open the underlying event by title. The language switch preserves the selected guide and the return link. An incomplete guide drops out of the next build.

## 61　明确选择关注范围

从报道或答案选择一个项目与分类，到“我的关注”核对组合和当前匹配数，再决定是否保存。一个组合内取交集，多个组合间取并集。多次命中同一动态仍只提醒一次。没有独立项目的技术和机构可查阅原记录，工具交集和多批次对比保留精确筛选链接。链接中不传递问题。关注仍保存在当前浏览器，可手动导出和导入。

Choose a project and topic on a report or answer. Check the match count before saving in **Following**. The two conditions must match the same event. Several saved rules may match one update, which appears once. Tool intersections and run comparisons link to the exact selection. Subscription preferences remain local to this browser.

## 复测与回退 · Verification and rollback

运行 `pnpm check`。重点回放 `reader-connections`、`knowledge-browser` 和隔离发布测试，覆盖语言切换、键盘返回、仅界面变版、更正和撤回。任务 39 及任务 45 的持续运营验收保持暂停。回退通过后续审查恢复上一界面并签核新版，保留原发布历史和关注存储格式。

Run `pnpm check`. A rollback restores the previous UI through another reviewed edition. Preserve the approval history and the existing local subscription format.
