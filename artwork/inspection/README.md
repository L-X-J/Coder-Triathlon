# 第三阶段实机采集

工具使用仓库已有的 Vite、Playwright 和 Three.js，录制还需要系统 Chrome、FFmpeg 及 ffprobe。所有采集只写入本地 `test-results/phase3/`。使用独立浏览器进程、测试进度和固定随机种子，不读取玩家的浏览器数据。拍照、录制、性能采样需要分开运行，避免相互影响。

## 对照图

先在改动前保留这次要比较的实际工作树，至少包含 src、public、package.json、index.html 和 vite.config.js。此次旧版放在 `test-results/phase3/original/`。不要把已修改的工作树再次复制成旧版，也不要拿 Git HEAD 代替原有未提交代码。分别在两个终端启动两个开发入口。

```sh
node_modules/.bin/vite test-results/phase3/original --host 127.0.0.1 --port 5291 --strictPort
node_modules/.bin/vite --host 127.0.0.1 --port 5292 --strictPort
```

两版使用同一份 [views.mjs](views.mjs)，按顺序完整渲染。脚本将验收相机插在场景更新之前，直接调用游戏渲染器。2400 是 CSS 宽度，极致默认倍率 1.6 对应 3840 像素。临时查看部分机位可用 `1,2,14` 代替 all，另取输出路径。

```sh
node artwork/inspection/stills.mjs delivery/before 5291 all 2400 png
node artwork/inspection/stills.mjs delivery/after 5292 all 2400 png
```

## 持续驾驶

[测量报告](../../docs/phase3-performance.md)末尾列出实际使用的参数。仪器只经 [Vite 验收插件](build.mjs)注入隔离的生产构建。用 original 参数可对旧版副本做同样的构建。固定模式只锁定内部像素，auto 沿用产品质量预算。不要用验收构建代替正式游戏。

```sh
node artwork/inspection/build.mjs original 5293
# 在另一个终端执行
node artwork/inspection/bench.mjs delivery/baseline 5293 61 day-2-1080-fixed rain-2-1080-fixed
```

新建浏览器后脚本从标题继续，按空格启用游戏智驾。每段保存一份逐帧 JSON 和结束时带 HUD 的浏览器截图。文件名依次表示[场景](route.mjs)、画质编号、视口高度、像素策略。0 至 3 对应低至极致。观景样本使用标题页入口。主样本每四帧发起一次 GPU 查询，GPU_INTERVAL=1 表示每帧查询。两组数据不能相互覆盖。

## 录像与交付目录

录像使用未经测量插件处理的正常构建，直接录制 WebGL 画布。默认录制白天、黄昏和雨夜，也可以在端口后给出 day、dusk 或 rain。切入第一人称用游戏的 C 键，始终保持真实时间。浏览器支持时同步采集游戏内电台，不录麦克风和桌面内容。优先直接录制 H.264/AAC 并无损重新封装，只有录制端缺少此格式时才从 WebM 转码。

```sh
npm run build
npm run preview -- --host 127.0.0.1 --port 5296 --strictPort
# 在另一个终端执行
node artwork/inspection/record.mjs 5296
node artwork/inspection/inventory.mjs
node artwork/inspection/report.mjs --write-docs
node artwork/inspection/gallery.mjs
```

直接打开 `test-results/phase3/delivery/index.html`。对照页只使用相对路径和本地数据，移动时保留整个 delivery 目录。完整原图见 before 和 after，视频见 videos，性能记录见 perf、repeat 和 baseline，原始机位在 capture.json。report.mjs 默认只写本地输出目录，完整矩阵通过验收后才用 --write-docs 同步仓库文档。
