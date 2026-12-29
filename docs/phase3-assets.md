# 杭州铁人三项 · 三维场景素材与授权

第三阶段补充了公交及物流车辆、建筑构件、植被、行人、路面与内饰材质，以及西湖附近的高程格网。可从[本地文件索引](phase3-files.csv)逐项核对交付文件大小、SHA-256、来源清单和使用许可。下表中的链接指向随游戏保存的清单，包含各模型的原站链接、作者、源版本、转换方法与再分发条件。下载和转换均在开发时完成，运行时从本地包加载。

[tevy 原件对照表](phase3-tevy.csv)涵盖新旧 26 个模型、32 份不同 LOD 的源文件，逐条核对了站方目录中的发布版本、许可和下载路径。表中的哈希对应素材站原件，本地文件索引的哈希对应改制结果，不能互换。原始乘用车 GLB 未在本轮重新下载，保留既有模型版本和转换结果。

## 本轮引入

| 实际使用的资源 | 作者、版本与原件记录 | 游戏内改制 |
| --- | --- | --- |
| 住宅阳台、防盗窗、幕墙构件、屋顶水箱及空调机组 | tevy，v1 LOD0。[逐件哈希及授权](../public/architecture.txt) | [合并构件](../artwork/architecture.mjs)，按项目轴向装配，移除自带常亮窗，接入时段窗光 |
| 城市公交车、高顶货车、出租车 | tevy，v1 LOD1。[交通资产清单](../public/transit-assets.txt) | [合并刚体、量化几何](../artwork/transit.mjs)，出租车对齐原有底盘，公交与货车只作静态布景 |
| 皮革法线 Fabric Leather 01 | Rob Tuytel，Poly Haven 1K OpenGL，版本由[原图 MD5](../public/transit-assets.txt)标识 | 转为 WebP，用于车内皮革 |
| 银杏、欧洲山毛榉、成竹丛、幼竹丛 | tevy，v1，树木 LOD0/2、竹丛 LOD2。[六个原件及许可](../public/gardens.txt) | [拆分枝叶、树皮与法线](../artwork/hangzhou-trees.mjs)，保留顶点遮蔽和风动权重。香樟、桂花借用山毛榉骨架调整枝冠，未按树种分别实地扫描 |
| 徒步者、道路作业人员 | tevy，v1 LOD1。[原件和骨骼动画](../public/pedestrians.txt) | [按骨骼合批并转换颜色图](../artwork/pedestrians.mjs)，按活动状态混合行走、等待和环顾动作 |
| Worn Asphalt、Granite Tile 04 | Amal Kumar，Poly Haven，1K JPG。[原文件地址、日期、MD5](../public/street-materials.txt) | 转为 WebP，叠加到旧路、路边石和维修层。高度、ARM 和法线部分来自原有扫描集 |
| 西湖周边南北山体 | Mapzen Terrain Tiles，Skadi N30E120，2016-04-24 版，1 角秒。[来源、校验及归属](../public/gardens.txt) | [裁剪和双线性重采样](../artwork/west-lake-dem.mjs)，输出 320 × 320、间距 32 米的分米高程。水面及路网留出安全带 |

[tevy 的模型目录](https://tevy.dev/models.json)和模型单页均提供许可信息，例如[公交车](https://tevy.dev/models/city-bus)、[银杏](https://tevy.dev/models/ginkgo-tree)、[住宅阳台](https://tevy.dev/models/housing-facade-balcony)和[道路作业人员](https://tevy.dev/models/road-worker)。本次采用的模型、随附贴图及 [Poly Haven 美术资产](https://polyhaven.com/license)均按 [CC0 1.0](https://creativecommons.org/publicdomain/zero/1.0/)提供，允许修改和再分发。该许可范围不包含素材站网页、预览图和其他权利人的商标。

[Terrain Tiles 官方登记页](https://registry.opendata.aws/terrain-tiles/)指向 [Tilezen 的分数据源归属说明](https://github.com/tilezen/joerd/blob/master/docs/attribution.md)。本地保留所用全球公共领域高程数据的来源声明，包括 USGS、NASA、NGA、NOAA。这里的地表修形用于游戏视觉，不能用作实际高程测量或导航。

## 保留和复用

- [普通轿车、两厢车、SUV、外卖电动车](../public/vehicle-assets.txt)，[法桐](../public/plane-tree.txt)，[行人、遛狗者与骑车人](../public/pedestrians.txt)，[自行车、消防栓、书报亭和餐车](../public/street-props.txt)沿用 tevy v1 的本地改制版。乘用车的基础曲面和内饰空间仍受这些模型约束。
- [Poly Haven 原有材质](../public/street-materials.txt)包括沥青、混凝土、法桐树皮、草地及 Wide Street 02 HDR。[站方目录](https://api.polyhaven.com/assets?t=textures)和 [HDR 记录](https://api.polyhaven.com/info/wide_street_02)中，对应的首次发布日依次为 Aerial Asphalt 01（2020-08-10）、Asphalt 04（2023-11-16）、Bark Platanus（2024-12-05）、Concrete（2018-06-23）、Concrete Pavement 02（2024-03-29）、Leafy Grass（2023-05-27）及 Wide Street 02（2020-11-09 UTC）。发布日期只用于识别条目。没有单独版本号的历史贴图按本地文件指纹识别，无法由转换后的 WebP 反推出原站旧文件的校验值。
- 骑手沿用 [Quaternius Universal Base Characters](https://quaternius.com/packs/universalbasecharacters.html) 的 CC0 模型。既有 [GLB 取材说明](https://github.com/programasweights/avatar/blob/main/ASSETS.md) 和[姿势转换脚本](../artwork/rider.mjs)记录了来源与调整过程。
- 路网、水体和建筑轮廓沿用 [OpenStreetMap 贡献者数据](../public/map-data.txt)。数据遵循 [ODbL 1.0](https://opendatacommons.org/licenses/odbl/1-0/)，继续保留[归属及数据库分发信息](https://www.openstreetmap.org/copyright)与游戏内下载入口。本轮没有改动地理数据库。
- Three.js r180 继续随仓库保留 [MIT 许可](../public/Three-LICENSE.txt)。地标、室内摆件、局部车身附件、街道标牌及水面特效由项目代码构建。参考街景和建筑研究资料见[街区与地标取材](architecture.md)，未将新闻图、商用游戏文件或第三方效果图用作纹理。
- 标题、剧情图和本地音乐沿用项目原文件，未新增外部音乐或重制既有非街景素材。项目原创内容遵循[项目许可](../LICENSE)，第三方素材分别适用其原许可。
