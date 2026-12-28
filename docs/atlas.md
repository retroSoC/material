# 全球生态地图 · Global atlas

访问 [中文地图](https://retrosoc.github.io/material/zh/atlas/)或 [English atlas](https://retrosoc.github.io/material/en/atlas/)。地图与时间线共用事件和[地点证据](evidence-coverage.md)。公开构建只读取当前审核通过的快照。

[第 67 版的地点与技术关系核对 · Edition 67 evidence review](phase5-evidence.md)

[第 95 版地图查询、二次补证和验收 · Map filters and acceptance](phase9-acceptance.md)

[第 94 版全量复核与 23 份校样清单 · Review of 424 events](phase9-geography.md)

[第 92 版地图核对及 12 条试点 · Edition 92 pilot and audit](phase9-atlas.md)

## 统计口径 · Counting

- 每个有已核实国家或地区的事件 ID 计一次。单个事件可以有多个地点，各国按事件去重，跨国合作只计入全球合计一次。日期范围按起始年筛选，保留原始精度。
- 国家筛选限定事件列表。地图与国家列表显示同一组年份、主题和地点类型下的各国计数。覆盖率与未定位入口按年份、主题计算。欧洲放大只切换视野，欧洲汇总不再计入合计。
- 机构所在地与活动举办地分别标明，不据此推断作者所在地或制造地。灰色表示当前筛选下缺少地理记录。颜色不代表产业规模。原始素材的大洲定性观察独立保留。
- 选择事件后可查看原始来源，切换语言再返回地图时保留筛选与焦点。若某事件的位置缺少国家代码，不猜测位置。

Each event counts once globally and once per documented country. Coverage and the link to unlocated events follow the start year and topic. The country selector narrows the evidence list. The map retains other countries for comparison. Europe detail changes the viewport only. Missing coverage carries no conclusion about activity. Source grades refer to individual citations.

A shareable example is [Portuguese venues in 2026](https://retrosoc.github.io/material/en/atlas/?role=venue&year=2026&region=pt&zoom=europe).

## 底图 · Base map

底图来自 [Natural Earth 1:110m Admin 0](https://www.naturalearthdata.com/downloads/110m-cultural-vectors/110m-admin-0-countries/)，使用[公有领域数据](https://www.naturalearthdata.com/about/terms-of-use/)。[原始 GeoJSON](https://raw.githubusercontent.com/nvkelso/natural-earth-vector/v5.1.2/geojson/ne_110m_admin_0_countries.geojson) 固定为仓库标签 v5.1.2。站点不请求远程瓦片或定位服务。

The simplified basemap uses Natural Earth country polygons and label points. Each marker represents an entire country. No facility coordinates are used. The display uses longitude and latitude on a rectangular grid with layout-dependent scaling, rounded to 0.1 degrees. Antarctica is omitted. Boundaries follow this dataset at small scale. This is a directory of archive records, with no jurisdictional assertions.

将上述源文件下载到本地缓存后，可在仓库根目录重新生成底图。生成脚本在写入前检查 SHA-256，输出仅保留轮廓、标签点及欧洲视图分组。新增国家需核对对应代码和标记排版，列表及国家选择器独立于标记位置。底图的 TypeScript 模块与界面一同签核。已核实但缺少轮廓或引线布局的地区使用独立的具名按钮。没有记录的国家代码保留筛选条件，不能把其他地区的记录当作匹配结果。

```sh
node tools/atlas-geometry.mjs .cache/ne-admin-110m-v5.1.2.json
git diff -- site/src/lib/atlas-geometry.ts
pnpm test:unit tests/atlas.test.ts
```
