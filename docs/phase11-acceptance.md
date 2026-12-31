# Phase 11 工程验收 · v110

## 从证据到设计

| 任务 | 交付与复查 |
| --- | --- |
| 96–98 | [冻结清单](phase11-audit.md)和[设计证据规则](phase11-designs.md)保留原有计量与日期语义。 |
| 99–101 | [项目与工艺复核](phase11-evidence.md)覆盖后续 21 个项目和 18 个批次。33 个具名工艺的非母批次均有对应出处。TT10 保留已取消、工艺未知。 |
| 102 | [比较与返回测试](../tests/e2e/design-comparison.spec.ts)核对目录编号、版本、筛选、重复参数、键盘和跨语言返回。未复核项目不进入项目比较或下载。 |
| 103 | [服务对账](../tests/phase11-service.test.ts)逐项比对问答与 MCP 的设计 ID、角色、阶段和来源。15 组四语问法含 8 组限定、纠正或拒答。 |
| 104 | [关注与纠错](../tests/phase11-follows.test.ts)检查增补、更正、撤回、恢复、跨规则去重和来源范围。[导读测试](../tests/e2e/design-trails.spec.ts)沿报道、事件、实例、批次到原始出处。 |
| 105 | 本地重放与浏览器检查、PR 预览、合并提交检查、Pages 部署和线上验收分别留证。正式部署状态以对应提交的 [Actions 记录](https://github.com/retroSoC/material/actions) 为准。 |

v109 引入设计查询，v110 修正比较选择、切换语言时的纠错范围和问答展开条数。两次签核范围为 `tt01`、`education`、`shuttle-expansion` 的界面版本。三批 51 个不同来源沿用一致的原文核验。与 v108 相比，事实、事件日期、归因、计量和独立百科正文未改动。四语共用 1,031 个来源、184 个百科对象、507 个事件、198 篇报道和 56 个批次。

在 114 个已复核项目中，14 个项目和 13 个批次有直接设计关系。27 个实例对应 28 条观察，含 retroSoC 的一项 TT10 投稿意向。仅对 31 条投稿指标求和，仍为 5,568。目录收录、单片测试、批次交付的口径不同，不能累加。未知关联不从平台活动、同名或通用检索别名补全。

## 两条人工核对路线

- [Tiny Tapeout](https://retrosoc.github.io/material/zh/timeline/?trail=tt-designs#guide-tt-designs) 从 TT01 截止与报道日期开始，比较 TTGF0p2 #039 和 #033。前者有代码版本，后者有 VGA 演示。不能把该演示推广至同批的处理器。
- [ECOS](https://retrosoc.github.io/material/zh/timeline/?trail=ecos-designs#guide-ecos-designs) 从 ICS55 适用范围追到首轮测试。分别核对 C2、C3 接口现象与 T2 的独立 PLL，保留样品范围。

可沿这些路径手动选择报道。关注预览不写入偏好，读者确认后才在本机保存。v5 格式支持设计或批次，旧规则范围不变。纠错仅生成带版本与出处的草稿。没有新建采集环境或启用定时任务。任务 39 与任务 45 的持续运营验收暂缓。

## 复算与上线检查

在仓库根目录按[开发者指南](developer-guide.md)配好环境，使用正式站点的路径前缀。运行以下命令。

```sh
pnpm validate
pnpm insights:proof
pnpm dataset replay
pnpm exec tsx tools/design-audit.ts --history 110
pnpm check
pnpm release:rehearse
```

在签核版本用空白浏览器会话，分别以 1320 和 390 像素宽度打开四语首页。输入 TinyQV 时不得预取问答数据。选择问答示例，计入首问实际读取的全部静态 API 正文字节，包括重复核对入口。分别为简中 1,167,357、台湾繁中 1,170,557、英文 1,188,658、日文 1,266,401，均低于 1,500,000。预览单个设计时应仅有该设计且尚未保存。打开 KianV 纠错时仅提供该事件中所选设计的出处。

按[发布指南](pages.md)检查生产版本、部署样本和验证包。对照本地签核文件校验版本入口、清单、设计索引、各语言问答包及原始档案，复测上述路线。恢复时保留已撤回记录的限制，不能用旧档案覆盖新的撤回决定。
