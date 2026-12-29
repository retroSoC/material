# 台湾繁中术语与历史三语发布

> 本页记录 v98–v105 的三语发布规范，保留用词依据及历史演练说明。当前流程见[日文与四语发布](japanese.md)、[四语数据迁移](dataset.md)与[编辑指南](editorial.md)。

## 阅读与语言偏好

简中、台湾繁中、英文沿用同一套记录 ID 和路由。以 TT01 为例，三种页面为 `zh/tapeouts/tt01/`、`zh-tw/tapeouts/tt01/` 和 `en/tapeouts/tt01/`，部署时均加上站点基础路径。HTML 和订阅分别标识为 `zh-Hans`、`zh-Hant-TW`、`en`。

通过页头菜单切换语言时，目标链接保留原有筛选和锚点。浏览器在当前基础路径下长期保存主动选择。已有的 `zh`、`en` 不迁移到其他含义。问答中的回答语言只影响本题。进入明确的内容链接或 404 不触发首页重定向。

从根入口访问时，先使用本地偏好，再依次判断浏览器提供的语言。明确的 Hans、Hant 优先于地区。台湾、香港和澳门的中文偏好默认显示台湾繁中，其余中文默认显示简中。第一个受支持的语言生效，全部未匹配时使用英文。浏览器禁止写入时仍能切换，禁用脚本时入口保留三种语言链接。

## 编辑与术语维护

使用 [现行术语表](../editorial/glossary.yaml) 和 [审核流程](editorial.md)。每个本地化字段独立保存三种文案，百科正文对应 `content/wiki/<id>/{zh,zh-tw,en}.md`。相同事实只记录一次。译文工作单在本机缓存中，未完成的草稿不要写入正式内容扫描目录。

1. 运行 `pnpm editorial translate tt01-on-mpw7 zh-tw` 生成工作单。繁中稿参照简中原文、英文、来源和同批次记录，保留已有译文。只编辑目标文案，完成复核后再运行 `pnpm editorial apply tt01-on-mpw7 zh-tw`。保存工作单期间若原始材料、词表或已有译文已改变，重新核对差异，不能覆盖新稿。
2. AI 维护词表时，先核对原始资料中该词的含义，再查台湾机构和产业用例。记录译法、来源、语境和修订原因。词表变化后检索原稿、译稿和界面中相关词条，重新校对命中处。工作单及批次签核仍采用完整词表摘要，旧审核不能沿用。译名有歧义时保留英文并写明适用范围。
3. 单独检查日期精度、单位、作者、否定与不确定性。TT01 的 152 为投稿数。TT02 的投稿量与实际排入佈局的设计数要分别列示。TT10 取消及 retroSoC 当时的投稿意向不能写成完成投片。机构所在地不能推定制造地。
4. 在本地运行 `pnpm validate` 和 `pnpm editorial review tt01` 查看校样。每个批次须同时核对事实、三种语言、术语、界面、图注和原始证据。来源已查阅不等于获批。授权签核后才可生成正式发布历史。

### 术语依据与适用范围

首轮用词核查于 2026-12-28。繁中稿以 OpenCC 的台湾词汇转换辅助起草，另行校对上下文与专业用法。站点运行时读取独立保存的译文，不在线转换正文。

| 词义 | 台湾繁中 | 核对依据和边界 |
|---|---|---|
| chip、process、IP | 晶片、製程、矽智財 | [台湾半导体研究中心晶片制作申请说明](https://www.tsri.org.tw/soc/pdf/chipapply.pdf)。IP 在地址或网络语境下另行判断 |
| HDL、synthesis、layout、routing | 硬體描述語言、邏輯合成、佈局、繞線 | [中原大学电机实验室](https://ecelab.cycu.edu.tw/%E7%B7%A3%E8%B5%B7/%E5%AF%A6%E9%A9%97%E5%AE%A4%E7%9A%84%E5%BB%BA%E5%88%B6%E8%88%87%E8%A6%8F%E5%8A%83)、[台南大学 VHDL 教材](https://csd.nutn.edu.tw/VHDL/Lin/CH1.pdf) |
| tape-out、fabrication、silicon return | 投片、製造、收到晶片 | [巨有科技的制造服务](https://www.pgc.com.tw/)及[台积公司封装服务](https://www.tsmc.com/chinese/dedicatedFoundry/services/advanced-packaging)。出现「下線」时需结合具体证据区分申请与实际进展 |
| analog、simulation | 類比、模擬 | 依电路类别或工具行为判断。analog circuit 是類比電路，circuit simulation 是電路模擬 |

### 台湾繁中复审补充

- 区分电路类型和验证方法。Analog 与 mixed signal 合称「類比與混合訊號」。仿真、模拟器等工具行为仍用「模擬」。参考[台积公司技术平台说明](https://pr.tsmc.com/chinese/news/2702)。
- 将 layout 与 placement 分开。前者用「佈局」，后者指决定元件位置，使用「擺置」。详细布局优化用「細部擺置」，place and route 用「擺置與繞線」。参考[清华大学细部摆置研究](https://ndltd.ncl.edu.tw/cgi-bin/gs32/gsweb.cgi/login?o=dnclcdr&s=id%3D%22109NTHU5392114%22.&searchmode=basic)。
- 电路中的 flip-flop 与 latch 分别用「正反器」「栓鎖器」。cocotb 的 trigger 是软件事件触发机制，保留「觸發器」。参考[朝阳科技大学正反器研究](https://ir.lib.cyut.edu.tw/bitstream/310901800/39521/1/109CYUT0652016-002.pdf#page=17)。
- PLL 用「鎖相迴路」，phase noise 用「相位雜訊」。SNDR 同时计入杂讯与失真，不能简写为讯杂比。参考[锁相迴路介绍](https://thesis.lib.nycu.edu.tw/bitstreams/451b9e96-3fbf-4271-836f-e1a11f9ab678/download#page=20)和[资料转换器指标说明](https://ir.lib.nycu.edu.tw/bitstream/11536/41086/1/253401.pdf#page=37)。
- TMR 指「三重模組冗餘」，柔性电子使用「可撓式電子」。参考[中山大学的电路保护研究](https://etd.lis.nsysu.edu.tw/ETD-db/ETD-search-c/view_etd?URN=etd-0106124-005309)和[交通大学的电晶体研究](https://ir.lib.nycu.edu.tw/bitstream/11536/44807/1/552401.pdf#page=11)。
- 制造、收到晶片、实测与出货分开标示。来源机构名仅调整阅读界面的繁中显示，署名、原始链接与下载数据中的署名字段保持原状。

## 数据、版本与回退

- 三语仍使用 `api/v1/` 和 `schemaVersion: 1`。必须同时确认 `format: trilingual`、完整语言清单、内容版本和文件摘要。旧版严格双语客户端需升级，具体字段见[数据迁移说明](dataset.md)和[订阅与下载](data-services.md)。
- v1–v97 按原有双语规则回放，不补写繁中或改历史摘要。首次正式切换需要同时覆盖全部生效批次。之后独立批次可分别发布，同一批次必须三语一起通过。多批共用的记录若有冲突，须共同更正。旧版界面不能为新源码提供签核。
- 回退要先检查撤回与更正记录，不能重新公开已撤内容。仅按[恢复流程](pages.md)手动恢复已核验的旧包，旧双语包保留原 7 项核对，新包核对 9 项。演练产物永远不可部署。

## 本地验收

`pnpm check` 保留真实签核门槛。历史仍是双语版时，正式发布验证应拒绝使用它构建三语站点。历史命令 `pnpm release:rehearse:trilingual --screenshots` 曾使用 `.cache/hant/rehearsal.json`。目前此命令是四语演练的兼容入口，当前证据写入 `.cache/ja/rehearsal.json`。仅在隔离副本中模拟决定，`--reuse` 只复查旧副本，改稿后须重新生成。

检查三种语言的目录、站点地图、检索、订阅、API、CLI、MCP，以及两个对端链接。按公开清单对桌面、手机两个视口分别遍历，根入口和 404 另测。字体应以浏览器实际使用的字形为准，包含中文、数字、代码和加载失败时的回退，参见[字体说明](credits.md)。
