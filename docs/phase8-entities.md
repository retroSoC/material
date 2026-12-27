# 对象与事件 · Entity and event navigation

任务 66–68 在 v82 冻结六个条目的预期 ID 和二十对双语提问，见 [knowledge-phase8.ts](../tests/knowledge-phase8.ts)。首轮使用现有档案。问答范围将在查询服务中单独验证。

| 对象 | 主体事件 | 关联参与 | 报道 | 直接技术案例 |
| --- | ---: | ---: | ---: | ---: |
| RISC-V | 13 | 9 | 4 | 3 |
| Yosys | 2 | 5 | 7 | 2 |
| OpenROAD | 18 | 7 | 10 | 2 |
| ECOS | 10 | 2 | 9 | 0 |
| ICS55 | 1 | 2 | 3 | 1 |
| retroSoC | 2 | 0 | 2 | 0 |

在百科点击数字进入对应范围。新闻和时间线使用 `entity` 选择项目、技术、人物或机构。可用 `scope=primary` 表示事件主体，`scope=related` 表示其余明确参与者。省略范围或使用 `all` 合并两组。原来的 `project` 链接仍可使用。冲突条件和未知 ID 显示错误，清空筛选即可恢复。按事件浏览时，一个事件内必须满足全部条件。跨事件报道的总数按报道 ID 去重。

Select a count on a wiki page to open its scope. On News and Timeline, choose a project, technology, person or organization. The event subject comes from `entity`, other participants from `related`. Reports follow direct event links only. The same report may cover several events and contributes only once to the total.

有版本和来源的直接技术关系按事件与版本计数。同场出现、工具安装配置或角色署名无法证明设计实际使用。历史缺口保持未知。切换语言和从详情页返回时保留筛选和列表焦点。

Direct technical uses require a versioned edge and its citation. Configuration, co-occurrence or a contributor credit alone cannot create a case. Keep filters and focus on return. Roll back through a new reviewed interface edition without deleting published history.
