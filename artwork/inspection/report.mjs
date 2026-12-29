// Work from immutable raw samples, including long frames at the beginning
// and at intersections. Use frame times, not averages of per-frame FPS.
import {readdir,readFile,writeFile} from 'node:fs/promises'
import {routes} from './route.mjs'
import {qualityNames} from '../../src/scene/quality.js'
const out='test-results/phase3/delivery'
const labels={day:'延安路白天',junction:'延安路路口',cab:'白天座舱',lake:'南山路湖畔',
  fast:'五倍速穿街',dusk:'黄昏商业街',rain:'雨夜跟车',storm:'雨夜座舱',tour:'雷峰塔观景'}
const f=(v,d=2)=>Number.isFinite(v)?v.toFixed(d):'—'
const average=a=>a.reduce((s,n)=>s+n,0)/a.length
const mib=n=>f(n/1048576,1)
const pct=(a,q)=>a[Math.ceil(q*a.length)-1]
const table=(head,rows)=>['| '+head.join(' | ')+' |','| '+head.map((_,i)=>i?'---:':'---').join(' | ')+' |',
  ...rows.map(row=>'| '+row.join(' | ')+' |')].join('\n')
const report=[]
for(const group of ['perf','repeat','baseline']){
  const list=await readdir(out+'/'+group).catch(()=>[])
  for(const path of list.filter(f=>f.endsWith('.json'))){
    const [route,q,h,mode]=path.slice(0,-5).split('-')
    const file=group+'/'+path
    const data=JSON.parse(await readFile(out+'/'+file,'utf8'))
    const {samples:a,initial,final,firstDraw:first,timeline}=data
    const values=k=>a.map(s=>s[k]).filter(Number.isFinite).sort((a,b)=>a-b)
    const dt=values('dt'),cpu=values('cpu'),gpu=values('gpu'),kmh=values('kmh')
    const size=h*16/9+'x'+h
    if(dt.length!==a.length||!a.length||a.some(s=>!(s.dt>0))||data.elapsed<60000||
      dt.reduce((sum,v)=>sum+v,0)<60000||data.viewport.join('x')!==size||data.dpr!==1||
      !data.gpu.includes('M2 Max')||!gpu.length||
      mode==='fixed'&&(timeline.length!==1||timeline[0].size!==size))throw Error('Invalid samples '+file)
    if(route!=='tour'&&(!data.auto||data.travel<100||data.crashes))console.warn('Check driving',file)
    const id=group==='repeat'?'复测':group==='baseline'?'旧版':''
    const phases=group==='repeat'?Array.from({length:4},(_,i)=>
      f(average(a.filter((s,k)=>k%4===i&&Number.isFinite(s.gpu)).map(s=>s.gpu)))):[]
    const r={group,route,q:+q,h:+h,file,phases,label:labels[route]+id,quality:qualityNames[q],
      mode:mode==='fixed'?'固定':q==='3'?'默认上限':'自适应',
      viewport:data.viewport.join('×'),dpr:data.dpr,screen:data.screen.join('×'),
      sizes:[...new Set(timeline.map(t=>t.size.replace('x','×')))].join(' / '),
      timeline:timeline.map(t=>f(t.ms/1000,1)+'s '+t.size.replace('x','×')).join(' → '),
      seconds:f(data.elapsed/1000),frames:a.length,fps:f(1000/average(dt)),low:f(1000/average(dt.slice(-Math.ceil(dt.length*.01)))),
      p95:f(pct(dt,.95)),p99:f(pct(dt,.99)),max:f(dt.at(-1)),slow:a.filter(s=>s.dt>33.4).length,
      cpu:f(average(cpu)),cpu95:f(pct(cpu,.95)),render:f(average(values('render'))),
      gpu:f(average(gpu)),gpu95:f(pct(gpu,.95)),count:gpu.length,interval:data.interval??4,
      calls:f(average(values('calls')),0),tri:f(average(values('triangles'))/10000,1),
      geoStart:mib(initial.geometry),geo:mib(final.geometry),texStart:mib(initial.texture),tex:mib(final.texture),
      gcount:initial.geometries+'→'+final.geometries,tcount:initial.textures+'→'+final.textures,
      heapStart:mib(initial.heap),heapEnd:mib(final.heap),heap:mib(final.heap-initial.heap),
      ready:f(first.ready,0),load:f(first.load,0),draw:f(first.render,1),compile:f(first.compile,1),firstGPU:f(first.row.gpu,1),
      programs:first.programs+'→'+(a.at(-1).programs??'—'),travel:f(data.travel,0),maxKmh:f(kmh.at(-1),0),
      running:f(kmh.filter(s=>s>1).length/kmh.length*100,0),edges:[...new Set(a.map(s=>s.edge))].join('→'),
      crashes:data.crashes,auto:data.auto?'开':'关',browser:data.browser}
    report.push(r)
  }
}
const order=['perf','repeat','baseline']
report.sort((a,b)=>order.indexOf(a.group)-order.indexOf(b.group)||Number(a.mode!=='固定')-Number(b.mode!=='固定')||
  a.q-b.q||a.h-b.h||a.route.localeCompare(b.route))
const cols={label:'场景',quality:'画质',mode:'策略',viewport:'视口 CSS px',dpr:'DPR',screen:'虚拟屏幕 px',sizes:'内部像素',timeline:'分辨率变化',
  seconds:'时长 s',frames:'帧间隔数',fps:'平均 FPS',low:'1% Low FPS',p95:'P95 ms',p99:'P99 ms',max:'最长 ms',slow:'大于33.4ms次数',
  cpu:'CPU均值 ms',cpu95:'CPU P95 ms',render:'绘制提交均值 ms',gpu:'GPU均值 ms',gpu95:'GPU P95 ms',count:'GPU有效样本',interval:'每N帧采样',
  calls:'平均 Draw Calls',tri:'三角形 万',geoStart:'几何初始 MiB',geo:'几何结束 MiB',texStart:'纹理初始 MiB',tex:'纹理结束 MiB',
  gcount:'几何对象',tcount:'纹理对象',heapStart:'JS堆初始 MiB',heapEnd:'JS堆结束 MiB',heap:'JS堆变化 MiB',
  ready:'导航至首帧 ms',load:'点击至首帧 ms',draw:'首帧提交 ms',compile:'compile调用 ms',firstGPU:'首帧GPU ms',programs:'程序数',
  travel:'距离 m',maxKmh:'峰值 km/h',running:'时速超过1的帧占比 %',edges:'路段',crashes:'新增碰撞',auto:'智驾',browser:'Chrome',file:'原始记录'}
const csv=[Object.values(cols),...report.map(r=>Object.keys(cols).map(k=>r[k]))]
await writeFile(out+'/performance.csv','\ufeff'+csv.map(row=>row.map(s=>'"'+String(s).replaceAll('"','""')+'"').join(',')).join('\r\n')+'\r\n')
await writeFile(out+'/performance.json',JSON.stringify(report,null,2))
const key=r=>r.label+' '+r.quality+' '+r.h+(r.mode==='固定'?'':' · '+r.mode)
const matrix=(head,fn,rows=report)=>table(['场景及视口高度',...head],rows.map(r=>[key(r),...fn(r)]))
const now=report.filter(r=>r.group==='perf')
const drive=now.filter(r=>r.route!=='tour')
const time=drive.reduce((sum,r)=>sum+Number(r.seconds),0)
const auto=now.filter(r=>r.mode!=='固定')
const insights=report.filter(r=>r.q===2&&r.h===1080&&r.mode==='固定')
const matched=now.filter(r=>r.mode==='固定'&&r.h===1080&&r.route==='day')
const read=(group,route,q,h,mode='固定')=>report.find(r=>r.group===group&&r.route===route&&r.q===q&&r.h===h&&r.mode===mode)
const day=read('perf','day',2,1080),wet=read('perf','rain',2,1080)
const repeat=read('repeat','day',2,1080),repeatRain=read('repeat','rain',2,1080)
const storm=read('perf','storm',3,2160),autoRain=read('perf','rain',2,2160,'自适应')
const conclusions=[]
if(day&&wet&&repeat&&repeatRain&&storm&&autoRain){
  conclusions.push('**高档接近 60 FPS，长帧仍需处理。** 固定 1080p 白天首轮平均 '+day.fps+' FPS，最慢帧 '+day.max+' 毫秒，复测平均 '+repeat.fps+' FPS、最慢帧 '+repeat.max+' 毫秒。雨夜首轮和复测的 1% Low 分别为 '+wet.low+' 和 '+repeatRain.low+' FPS。只有一次常规采集和一次改变计时频率的复测，不能据此承诺所有路段稳定 60 FPS。')
  conclusions.push('**4K 视口与 4K 内部渲染需分开。** 高档雨夜在 3840 × 2160 视口下由产品默认预算渲染 '+autoRain.sizes+'，平均 '+autoRain.fps+' FPS。极致固定 4K 雨夜座舱平均 '+storm.fps+' FPS、1% Low '+storm.low+' FPS。两者镜头、效果和像素数均不同。极致档更适合观景和采集原图。')
  conclusions.push('**首次进入的成本较高。** 高档白天首轮点击继续至首帧提交 '+f(day.load/1000,2)+' 秒，复测 '+f(repeat.load/1000,2)+' 秒。雨夜座舱的极致 4K 样本每帧平均提交 '+storm.calls+' 次绘制、约 '+storm.tri+' 万个三角形，包含跨视角重复。下一步应优先分析镜面可见集、阴影更新和着色器预热。')
}
const lines=[
  '# 杭州铁人三项 · 第三阶段实机性能',
  'Apple M2 Max，38 核 GPU、96 GiB 统一内存，macOS 27.0，Chrome '+now[0]?.browser+'，ANGLE Metal，Three.js r180，WebGL 2。采集于 2026 年 12 月 29 日。共 '+drive.length+' 段主驾驶样本，合计 '+f(time/60,1)+' 分钟。观景、旧版基准和补充复测单列，不计入驾驶时长。',
  ...conclusions,
  '## 同路线四档对照',
  '固定 1920 × 1080，晴天 09:00，从延安路第 391 段的第 107 米起步，到同一导航目标。其他分辨率的矩阵覆盖多种场景，避免把不同路线间的差异全部归因于画质档。',
  matrix(['平均 FPS','1% Low','P95 帧时','GPU 均值','Draw Calls','三角形万/帧','行驶米数'],r=>[r.fps,r.low,r.p95,r.gpu,r.calls,r.tri,r.travel],matched),
  '## 新旧版与逐帧计时复测',
  '以下各段均为高档、固定 1920 × 1080。新旧版都从同一份路线配置起步。场景细节和材质随版本变化。旧版来自本轮开始前的工作区副本，包含当时未提交的改动。',
  matrix(['平均 FPS','1% Low','P95 帧时','最大帧时','GPU 均值','GPU P95','GPU 样本数'],r=>[r.fps,r.low,r.p95,r.max,r.gpu,r.gpu95,r.count],insights),
  '60 FPS 的单帧预算约为 16.67 毫秒。平均提交频率接近显示刷新率时，仍需看长帧和 GPU 分位数。首轮与复测均保留。首次进入、着色器缓存、浏览器排队和后台调度会影响单次运行，最大帧时不可直接归因于编译。',
  '## 帧时间与分辨率',
  '所有时间列均为毫秒，时长列为秒。视口高度 1080、1440、2160 分别对应 1920 × 1080、2560 × 1440、3840 × 2160 CSS 像素。每组 DPR 均为 1，浏览器报告的虚拟屏幕与视口同尺寸。实际测量对象为无头浏览器的绘图缓冲，没有物理屏幕扫描输出。机器内屏原生 3456 × 2234，外屏原生 5120 × 2880，外屏系统界面 2560 × 1440、60 Hz。不能把测试结果理解成外屏 5K 刷新率。',
  matrix(['内部尺寸','秒','平均 FPS','1% Low','P95','P99','最大','>33.4 次数'],r=>[r.sizes,r.seconds,r.fps,r.low,r.p95,r.p99,r.max,r.slow]),
  '固定组只在独立验收构建里强制像素比 1 并停止自动调节，能超过各档的默认像素预算。普通组走游戏默认预算，低、中、高分别为 92、155、270 万像素，上限以内仍取决于视口、设备像素比及每档最低倍率。每 60 帧判断一次，负载过高按 0.8 倍像素下调，连续五轮稳定后按 1.24 倍恢复。极致上限 860 万，按产品设定没有动态降档。采集过程中未减少交通、地块、阴影、反射或光照。',
  matrix(['首帧及采样期间的尺寸变更'],r=>[r.timeline],auto),
  auto.some(r=>r.timeline.includes('→'))?'箭头标出驾驶过程中发生的画布尺寸变化。':'这些默认预算样本在采集窗口内没有触发二次缩放。极致的 3910 × 2199 来自默认倍率和 860 万像素上限，比 4K 视口略大。',
  '## CPU 与 GPU',
  'CPU 从游戏循环入口计至主视图、模拟和当帧界面更新提交结束。绘制列仅包围 view.draw。GPU 用 EXT_disjoint_timer_query_webgl2 包围同一次绘制，包含该帧全部阴影、镜面、探针和后期。异步回收结果，丢弃 disjoint 区间和未返回的样本。主矩阵每四帧取一次，可能与分帧反射或阴影更新同相，所以另做每帧查询的复测。GPU 时间可能含队列等待，CPU 也可能在驱动中等待，两列不能相加。',
  '部分 GPU 查询均值明显长于相邻提交间隔。参考 [ANGLE Metal 查询实现](https://chromium.googlesource.com/angle/angle/+/main/src/libANGLE/renderer/metal/QueryMtl.mm)与[命令缓冲区计时](https://chromium.googlesource.com/angle/angle/+/main/src/libANGLE/renderer/metal/mtl_command_buffer.mm)，其主线实现会切分命令缓冲并累计各缓冲区的 GPU 时长。并行执行可能产生时间重叠，查询本身也可能改变调度。这里保留扩展原读数，没有据此换算屏幕帧率或物理 GPU 利用率。未单独匹配 Chrome 所带 ANGLE 的具体源码版本。',
  ...report.filter(r=>r.group==='repeat').map(r=>'把'+r.label+'的逐帧 GPU 样本按帧序号除以 4 的余数分成四组，各组均值依次为 '+r.phases.join('、')+' 毫秒。该段共收到 '+r.count+' 个有效 GPU 返回值。'),
  matrix(['CPU 均值','CPU P95','绘制','GPU 均值','GPU P95','GPU 样本数','Draw Calls','三角形万/帧'],r=>[r.cpu,r.cpu95,r.render,r.gpu,r.gpu95,r.count,r.calls,r.tri]),
  '相邻提交完成的 performance.now() 之差为帧时。平均 FPS 等于 1000 除以平均帧时，1% Low 等于 1000 除以最慢 1% 帧的平均帧时，样本数向上取整。P95、P99 用最近秩，不剔除卡顿。每帧清零一次 renderer.info，所有视角与通道合并计数。',
  '## 进入场景与着色器',
  '每段用新 Chrome 进程和独立临时进度。导航列从页面开始到首帧提交，包含标题页。进入列从点击继续或逛杭州开始，旧版未单独记录此时间。首绘包含 GPU 资源上传、同步编译等待、预热和首次提交。compile 是同步调用 renderer.compile 的 CPU 耗时，已包含在首绘内。WebGL 没有提供纯着色器编译阻塞总时长，不能将两者等同。图形驱动缓存未清空。',
  matrix(['导航','进入','首绘','compile','首帧 GPU','程序数首→末'],r=>[r.ready,r.load,r.draw,r.compile,r.firstGPU,r.programs]),
  '## 占用与增长',
  '以 MiB 计。对活动场景和未激活分块持有的顶点、索引、实例数组按底层缓冲区去重。材质和已绑定 uniform 的纹理按尺寸、格式、面数和贴图层级估计，不包含所有隐藏资源、独立后期附件、驱动对齐或 MSAA 存储。对象列取 renderer.info.memory 的几何/纹理对象数。JS 堆使用 performance.memory.usedJSHeapSize，含垃圾回收波动。这些数值都不能代表独占显存，单段增长不能判定泄漏。',
  matrix(['几何初→末','纹理初→末','几何对象','纹理对象','JS 堆初→末','堆变化'],r=>[r.geoStart+'→'+r.geo,r.texStart+'→'+r.tex,r.gcount,r.tcount,r.heapStart+'→'+r.heapEnd,r.heap]),
  '几何及贴图估计值在各档间接近，原因是基础资产在进入街景时一起读取，档位主要改变视距、采样与通道开销。低档对加载和常驻内存的帮助有限。估算还未计入全部离屏目标，例如一张 3840 × 2160 的 RGBA16F 单采样纹理本身就约 63.3 MiB。',
  '## 实际驾驶与采样边界',
  '从标题页读入种子 732091 的临时存档。载入后等约 1.55 秒，按空格开启内置智驾。真实模拟包含红灯、让行、排队、转向和制动，驾驶时长包含正常停车。运动占比是速度超过 1 km/h 的帧占比。其余帧包括停车和低速挪车。五倍速组使用游戏时钟，车辆物理限速未变。湖畔组在南山路行驶，独立观景组使用标题页的雷峰塔环绕相机，后者不计作驾驶。表中不同路线用于压力覆盖，不宜据此直接给档位排名。',
  matrix(['帧数','行驶米数','峰值 km/h','运动占比','碰撞','经过路段'],r=>[r.frames,r.travel,r.maxKmh,r.running+'%',r.crashes,r.route==='tour'?'观景':r.edges]),
  '主测试的起点记录在 artwork/inspection/route.mjs。道路编号、沿路偏移、时间与天气如下。里程从游戏里程计读取，含弯道。',
  table(['场景','道路','偏移米','起始分钟','天气','倍率'],Object.entries(routes).filter(([k])=>labels[k]).map(([k,v])=>[labels[k],v[0],v[1],v[2],v[3],v[6]||1])),
  '## 复现',
  '在仓库根目录先启动验收用生产构建，再从另一个终端按顺序采集。全程保持相同工作区，避免同时录屏或运行其他 3D 负载。基线来自当时保留的原版副本。每次重新采集会写入同名验收结果，复现时可将输出目录另取名字。',
  '```sh\nnode artwork/inspection/build.mjs current 5294\n# 另一终端\nnode artwork/inspection/bench.mjs delivery/perf 5294 61 day-2-1080-fixed rain-2-1080-fixed cab-2-1440-fixed lake-2-2160-fixed junction-1-1080-fixed fast-1-1440-fixed day-1-2160-fixed day-0-1080-fixed junction-0-1440-fixed rain-0-2160-fixed day-3-1080-fixed dusk-3-1440-fixed storm-3-2160-fixed day-2-1080-auto rain-2-2160-auto junction-0-1080-auto cab-1-1440-auto lake-3-2160-auto tour-2-1440-fixed day-1-1080-fixed\nGPU_INTERVAL=1 node artwork/inspection/bench.mjs delivery/repeat 5294 61 day-2-1080-fixed rain-2-1080-fixed\nnode artwork/inspection/report.mjs\nnode artwork/inspection/gallery.mjs\n```'
]
const text=lines.join('\n\n')+'\n'
await writeFile(out+'/performance.md',text)
if(process.argv.includes('--write-docs')){
  if(now.length!==20||insights.length!==6||matched.length!==4||!conclusions.length)throw Error('Missing runs')
  await writeFile('docs/phase3-performance.md',text)
}
console.log(report.length,'runs,',f(time/60,1),'min')
for(const r of report)console.log(key(r),r.sizes,r.fps,r.low,r.gpu,r.gpu95,r.max,r.travel)
