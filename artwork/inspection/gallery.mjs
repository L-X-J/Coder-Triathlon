// Build a portable file:// inspector. The slider references the two unmodified
// PNGs. Do not load every 4K pair when only one is visible.
import {readFile,writeFile,copyFile,mkdir} from 'node:fs/promises'
import {views} from './views.mjs'
import {roads} from '../../src/world.js'
const root='test-results/phase3/delivery'
const pad=n=>String(n).padStart(2,'0')
const notes=[
  '沿街商铺有了不同的进深。比较橱窗、行人、树池和车底接触阴影。',
  '同一段延安路。观察积水的边界、招牌倒影、车尾灯和树冠受光。',
  '平海路的低角度日光穿过树冠。留意楼顶的天空亮度和车身侧面。',
  '阴天没有直射阳光。比较楼间补光、树下暗部和路面颗粒。',
  '比较前灯透镜、机盖的清漆高光和进气格栅。',
  '观察车门接缝、轮毂、尾灯和商铺映在侧窗上的轮廓。',
  '车顶、侧窗和前挡各有不同的粗糙度。车窗还能看到座椅与头枕。',
  '左侧外后视镜和中央后视镜使用各自的相机。中控显示本地路网。',
  '比较雨刷扫过的区域、玻璃上的雨滴和后视镜里的路灯。',
  '延安路商业街的竖向格栅、退入式入口、橱窗陈列和街边书报亭。',
  '采荷路的阳台、外挂空调、住宅入口和地下车库。车库仅供观赏。',
  '河坊街的坡顶、木框、挑檐、灯笼和分段店面。',
  '观察枝干分叉、树皮、叶簇造成的阴影，以及树根旁的落叶。',
  '低机位看标线磨损、井盖边缘、细颗粒沥青和车辙。微起伏只影响着色。',
  '从断桥看北山街。比较水波打散的倒影、桥栏和沿岸树木。',
  '从湖面看向雷峰塔。近岸浅水、石块、柳枝和林下阴影在同一镜头内。',
  '西湖南侧的山脊来自高程数据。道路、建筑和景点附近做了避让。',
  '从钱塘江看城市阳台。注意天际线的退台、建筑侧翼和玻璃明暗。',
  '日落后，观察会议中心幕墙的分格、剧院弧顶和写字楼分组亮灯。',
  '延安路同一段智驾回放的第 59 秒。排队车流、骑手和信号来自游戏模拟。'
]
if(notes.length!==views.length)throw Error('Missing scene notes')
const scenes=views.map(([name,id,u,minute,weather='晴',pose,absolute,seconds],i)=>{
  const t=minute+Math.floor((seconds||0)/60)
  return {name,id:pad(i+1),spot:typeof pose==='string'&&pose!=='first'?pose:roads[id].name,
    clock:pad(Math.floor(t/60))+':'+pad(t%60),weather,note:notes[i],edge:id,offset:u,pose,absolute,seconds}
})
const template=await readFile(new URL('viewer.html',import.meta.url),'utf8')
const stats=await readFile(root+'/performance.json','utf8').catch(()=> '[]')
const runs=JSON.parse(stats)
for(const run of runs){
  const {samples}=JSON.parse(await readFile(root+'/'+run.file,'utf8'))
  const count=Math.round(+run.seconds)
  const buckets=Array.from({length:count},()=>[])
  let ms=0
  for(const s of samples){
    ms+=s.dt
    buckets[Math.min(count-1,Math.floor(ms/1000))].push(s)
  }
  const mean=a=>a.length?a.reduce((sum,n)=>sum+n,0)/a.length:null
  const round=n=>n==null?null:+n.toFixed(2)
  run.profile=buckets.map(a=>{
    if(!a.length)return [null,null,null,null]
    return [Math.max(...a.map(s=>s.dt)),mean(a.map(s=>s.gpu).filter(Number.isFinite)),
      mean(a.map(s=>s.cpu)),mean(a.map(s=>s.kmh))].map(round)
  })
}
const films=[]
for(const [key,title] of [['day','白天 · 延安路至凤起路'],['dusk','黄昏 · 平海路'],['rain','雨夜 · 延安路']]){
  const info=await readFile(root+'/videos/'+key+'.json','utf8').then(JSON.parse).catch(()=>null)
  if(info)films.push({key,title,seconds:Number(info.probe.format.duration).toFixed(2),cockpit:info.cockpit})
}
const output=template.replace('/* SCENES */',()=>JSON.stringify(scenes))
  .replace('/* RUNS */',()=>JSON.stringify(runs)).replace('/* FILMS */',()=>JSON.stringify(films))
await writeFile(root+'/index.html',output)
await mkdir(root+'/sources',{recursive:true})
for(const name of ['map-data','gardens','architecture','transit-assets','vehicle-assets','plane-tree','pedestrians','street-props','street-materials','Three-LICENSE']){
  await copyFile('public/'+name+'.txt',root+'/sources/'+name+'.txt')
}
for(const file of ['phase3-files.csv','phase3-tevy.csv'])await copyFile('docs/'+file,root+'/sources/'+file)
await writeFile(root+'/capture.json',JSON.stringify({seed:732091,quality:3,viewport:[2400,1350],dpr:1,
  drawingBuffer:[3840,2160],frames:15,startTime:12,step:1/60,views},null,2))
// Keep the exported folder portable. Code links still name the repository
// files in prose, while reports and licence records are local to this bundle.
const local={
  'phase3-assets.md':'assets.md','phase3-rendering.md':'rendering.md',
  'phase3-performance.md':'performance.md','architecture.md':'architecture.md',
  'phase3-files.csv':'sources/phase3-files.csv','phase3-tevy.csv':'sources/phase3-tevy.csv',
  '../artwork/inspection/views.mjs':'capture.json','../artwork/inspection/':'index.html','../LICENSE':'sources/LICENSE.txt'
}
await copyFile('LICENSE',root+'/sources/LICENSE.txt')
for(const doc of ['phase3-rendering.md','phase3-assets.md','architecture.md']){
  const text=await readFile('docs/'+doc,'utf8')
  const content=text.replace(/\[([^\]]+)\]\(([^)]+)\)/g,(link,label,path)=>{
    if(/^https?:/.test(path))return link
    const url=path.startsWith('../public/')?'sources/'+path.slice(10):local[path]
    return url?'['+label+']('+url+')':label+'（仓库 '+path.replace(/^\.\.\//,'')+'）'
  })
  await writeFile(root+'/'+local[doc],content)
}
console.log(scenes.length,'pairs,',films.length,'recordings,',JSON.parse(stats).length,'runs')
