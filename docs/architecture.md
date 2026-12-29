# 街区与地标取材

开发和预览均从本地加载模型。新增五个建筑模块的作者、下载地址、版本、许可、SHA-256、改制过程和对应文件见[建筑资产清单](../public/architecture.txt)，可用[转换脚本](../artwork/architecture.mjs)重新生成。模型选用 tevy 的 CC0 构件，复用项目的 [Poly Haven 混凝土和草地](../public/street-materials.txt)。也评估过 [Poly Haven 的住宅立面套件](https://polyhaven.com/a/modular_urban_apartments_facade)，因尺度、建筑风格和贴图预算没有纳入。下列建筑资料只用于研究空间关系、构造和比例。招贴画、字体排版、地标和其余体块均由本地代码绘制，没有把参考照片贴到场景中。

## 街区

- [湖滨银泰改造设计方 10 Design](https://10design.co/zh/news/10-designs-interactive-bridge-connects-the-community-ith-dynamic-renovation)介绍了步行连桥和媒体立面。[杭州网的区位报道](https://hznews.hangzhou.com.cn/chengshi/content/2024-05/30/content_8737295.htm)描述了延安路和湖滨商圈之间的布局。在延安路 391 号路段约 485 米内，以街巷一侧的连廊、转角侧门、错层商业体、遮阳格栅和室内陈列组织空间。店名与具体位置为游戏创作。
- 依据[杭州市文物保护中心的北山路建筑群档案](https://wbdl.hzwbzx.cn/house?id=97)和[历史街区介绍](https://hznews.hangzhou.com.cn/chengshi/content/2021-09/11/content_8051848_2.htm)，北山一带加入砖木色调、院落和赭色屋脊，南山一带采用深灰瓦顶及廊柱。河坊街使用分段坡屋顶、隔火山墙、木窗和挑檐。
- [采荷老社区更新报道](https://hznews.hangzhou.com.cn/chengshi/content/2022-03/05/content_8189038_0.htm)用于区分老式街坊与新住宅。采荷路北侧采用旧公寓模块，组合晾晒阳台、钢窗、外挂空调、地库和围墙。楼梯井、医院、学校、酒店和工业库房的具体落点均为美术布景，无新增交互。
- 参考[杭州市国内合作项目册](https://zjjcmspublic.oss-cn-hangzhou-zwynet-d01-a.internet.cloud.zj.gov.cn/jcms_files/jcms1/web3183/site/picture/olduploads/P020140730356544660198.pdf#page=34)，市民中心沿既有地块排布六段弧形主楼和低矮裙楼，会议中心与大剧院之间的视线保留。现代写字楼、钱江和奥体的高层玻璃塔采用不同的退台、异形平面和设备层。滨江以中等高度的办公园区为主。
- [天际线与沿街体块](../src/scene/architecture.js)使用现有[地图和地块](../public/map-data.txt)，共用同一组定向剔除范围。只有邻近地块装配高细节构件。门前装饰预留空间不更改车道、玩家碰撞、寻路、订单或存档。车库和楼间通道仅供观赏。
- [窗光](../src/scene/facade.js)按窗格、楼层和房间组计算。依据暖色住宅墙与冷色办公幕墙约定区分晚间占用曲线，时钟平滑调节亮灯率。玻璃内部仍使用视差房间和橱窗三维陈列的组合，不提供可进入楼层。

## 地标

- [雷峰塔重建资料](https://m.thepaper.cn/baijiahao_6867916)、[六和塔文保资料](https://wbdl.hzwbzx.cn/house?id=2)、[城隍阁造型说明](https://www.jjckb.cn/2022-05/24/c_1310602941.htm)和[断桥档案](https://www.hzarchives.org.cn/info/6791)用于校对八角屋面、隔层外廊、副顶装饰和东侧碑亭。保俶塔另加叠涩窗套及砖构。
- [国家体育总局的大莲花介绍](https://www.sport.gov.cn/n315/n20066836/c20622448/content.html)说明外壳有 28 片大花瓣和 27 片小花瓣。[华东院的杭州之门竣工说明](https://www.gzw.sh.gov.cn/shgzw_zxzx_gqdt/20230203/3098fa59ece748a3835fb1e49379eea4.html)用于校对玻璃双塔和鞍形屋面。[钛建材项目图录](https://www.nipponsteel.com/product/catalog_download/pdf/T006.pdf#page=3)用于大剧院银色屋面、弧形边框和玻璃门厅。
- 地标保留游戏观景锚点和相机包络。塔身和桥面沿用游戏夸张比例，以便在固定观景镜头内辨认，也保持白堤既有接点。湖岸、地标和楼高均非测绘复原，城市远处仍可能出现规则阵列、简化轮廓及构件换级。
