# 失业模拟器 · 杭州铁人三项

**[在线游玩](https://game.icxl.net/)** · [玩家手册](docs/guide.md) · [本地运行](#本地运行) · [许可与商用](#许可与商用)

刚交回工牌，房贷还有十天就要扣款。午高峰还能多接一单，但滨江的面试也快开始了。你会怎么安排失业后的第一个月？

[![游戏标题画面，西湖落日下骑手在雷峰塔对岸等单](docs/title.jpg)](https://game.icxl.net/)

## 在杭州过 30 天

- **送外卖**。等出餐、拼顺路单、过门禁。高峰期最多同时跑三单。看绕路里程和各单时限，决定要不要接、先去哪家取、先给谁送。
- **送快递**。网点免费提供厢式电动三轮车。按片区扫码装车，自己排两站的顺序。上门交件、经同意投柜，遇到失联或拒收要处理异常件。
- **开网约车**。高峰去哪里找客，平峰要不要空驶，乘客临时加途经点接不接，都影响当天的收入。接送乘客要在外道黄圈内停稳，终点停满 1.5 秒自动结算。
- **回家结账**。吃饭、休息、还贷、陪家人，也可以抽时间去滨江找工作。撑过 30 天后能继续下个月，接受录用也能结束本局。

只想看风景？在标题页点「逛杭州」，无需建档就能游览 10 处地标，切换白天、黄昏、夜景、阴天和雨夜。观景和暂停菜单都能切换低、中、高、极致四档画质。详见[街景渲染与性能](docs/rendering.md)。

## 第一次上路

电脑用 **WASD** 或方向键驾驶，按 **E** 互动、**M** 打开地图、**C** 切换跟车、第一人称和俯视镜头、**Esc** 暂停。手机用左下摇杆和右侧按钮。

- **车道驾驶**是默认模式。开车时用 **A / D** 变道，路口按住对应方向转弯。骑车按 **Q** 超车、**R** 靠右。松开后逐渐刹停。支持智驾的车辆可按空格切换，到站后仍要自己取送货。
- **自由驾驶**按 **F** 或在「驾驶」里开启，自动切到实时 **1×**。**W** 加速、**A / D** 转向，松开滑行，按住 **S** 刹停后倒车，按住 **Shift** 或「刹车」只制动。手机摇杆上下控制前进和倒车，左右转向。到站请自行刹停。
- 再按 **F** 或启用智驾可回到车道驾驶。切回后保留当前倍率，可点速度表调整。已接订单保留原倍率，新单按当前倍率报价。

存档只在当前浏览器的 `localStorage` 中。换设备、换域名或清除网站数据都会影响读档。临时离开前请先暂停，切到后台后游戏时间仍可能继续。详见[操作、计价与存档说明](docs/guide.md)。

## 本地运行

使用 Node.js 22.12+ 或 24 和 npm。项目基于 Vite、JavaScript 和 Three.js，无需数据库、API 密钥或游戏服务器。

```sh
git clone https://github.com/L-X-J/Coder-Triathlon.git
cd Coder-Triathlon
npm ci
npm run dev
```

打开终端显示的本地网址。支持 WebGL 2 的浏览器会显示三维街景，缺少支持时会切换到平面地图。

```sh
npm run build
npm run preview
```

构建产物在 `dist/`。运行 `node --test tests/intersection.test.mjs` 可回放旧存档中骑手与转弯车相互阻挡的场景。预览时可以分别点「开始游戏」和「逛杭州」，确认能进入角色创建和观景模式。

## 代码导航

| 想改什么 | 从哪里开始 |
| --- | --- |
| 开局、剧情与家庭选择 | [建档](src/creation.js)、[序章](src/opening.js)、[家庭](src/family.js) |
| 店铺、派单和收入 | [店铺](src/stores.js)、[配送](src/delivery.js)、[计价](src/fares.js)、[账本](src/economy.js) |
| 杭州路网与驾驶 | [地图](src/world.js)、[导航](src/navigator.js)、[行驶](src/simulation.js)、[自由驾驶](src/free-drive.js)、[动力学](src/dynamics.js)、[碰撞](src/physics.js) |
| 街景与标题画面 | [渲染器](src/renderer.js)、[三维场景](src/scene/)、[布景渲染入口](artwork/stills.js) |
| 存档和旧版迁移 | [存储](src/storage.js)、[后台计时](src/background.js) |

## 发布与贡献

Cloudflare Pages 项目 `coder-triathlon` 监听此仓库的 `main` 分支。推送或合并到 `main` 后，Pages 在仓库根目录执行 `npm run build`，将 `dist/` 发布到 [game.icxl.net](https://game.icxl.net/)。静态响应头由 [public/_headers](public/_headers) 配置。其他分支不会自动发布。

欢迎[反馈问题](https://github.com/L-X-J/Coder-Triathlon/issues)或提交 Pull Request。请附复现步骤、浏览器和验证结果，截图时遮住个人信息。修改存档或地点编号时请检查旧档能否继续。提交前请确认有权按本项目许可提供相关改动，并注明第三方素材来源。

## 许可与商用

原创部分采用[声笺](https://github.com/L-X-J/VoiceMinutes)使用的 Sustainable Use License 1.0，并附加**免费游戏商用授权**。本项目公开源码，保留对付费游戏商业使用的限制。

- 允许学习、修改和企业内部使用，也允许免费游戏通过广告或赞助获得收入。分发时请附上许可并保留版权声明，修改版须显著标明改动。
- 付费游戏商用须事先与 [L-X-J](https://github.com/L-X-J) 协商并取得授权。可通过 [GitHub Issues](https://github.com/L-X-J/Coder-Triathlon/issues/new) 联系。具体条款见 [LICENSE](LICENSE)。
- 地图数据 © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright)，来自 [Geofabrik 浙江提取包](https://download.geofabrik.de/asia/china/zhejiang.html)。[基础地图](src/hangzhou.json)和[沿街地块](src/scene/fronts.json)依 [ODbL 1.0](https://opendatacommons.org/licenses/odbl/1-0/) 提供，详见[地图说明](public/map-data.txt)。路网为游戏做过简化，请勿用于现实导航。
- 骑手使用 [Quaternius 的 Universal Base Characters](https://quaternius.com/packs/universalbasecharacters.html)（CC0）改制，姿势和服装制作见[玩家手册](docs/guide.md#素材与取材)。
- 路面、墙面、树皮、草地贴图和环境全景来自 [Poly Haven](https://polyhaven.com/license)（CC0），详见[街景材质清单](public/street-materials.txt)。
- [车辆](public/vehicle-assets.txt)、[行道树](public/plane-tree.txt)、[行人](public/pedestrians.txt)及[街头设施](public/street-props.txt)包含 tevy 的 CC0 模型和贴图。各清单记录源文件、版本和本地转换方法。
- Three.js 遵循 [MIT 许可](public/Three-LICENSE.txt)。第三方组件保留各自许可。
