// Coordinates are metres east and south of 120.10° E, 30.31° N.
// Generalised street graph and hydrography © OpenStreetMap contributors, ODbL.
import data from './hangzhou.json' with {type:'json'}
import {directory} from './stores.js'
export const {blocks, water}=data
export const clamp=(x,a,b)=>Math.max(a,Math.min(b,x))
export const dist=(a,b)=>Math.hypot(b.x-a.x,b.y-a.y)
export const choose=a=>a[Math.floor(Math.random()*a.length)]
export const km=d=>(d/1000).toFixed(1)
export const metres=d=>d<950?Math.round(d)+' m':km(d)+' km'
export const nodes=data.points.map(([x,y],id)=>({x,y,id,edges:[]}))
export const roads=data.links.map(([i,j,name],id)=>{
  const a=nodes[i],b=nodes[j],length=dist(a,b)
  const dx=(b.x-a.x)/length,dy=(b.y-a.y)/length
  const e={a,b,id,name,dx,dy,length,h:Math.abs(dx)>Math.abs(dy)}
  a.edges.push(e);b.edges.push(e)
  return e
})
export const junctions=nodes.filter(n=>n.edges.length>=3)
export const signaled=n=>n.edges.length>3||n.edges.length===3&&n.id%4!==0
export const other=(n,e)=>n===e.a?e.b:e.a
export const police=(n,day)=>signaled(n)&&((n.id*29+day*7)%17===0)
// A 90 game-second cycle. Use the saved city clock so reloading can't flip a light.
export const signalClock=s=>s.minute*6
export function light(n,t){
  const phase=(t+n.id*3.237)%9
  return {h:phase<4.5,left:4.5-(phase%4.5)}
}
export function along(e,d,side=0){
  return {x:e.a.x+e.dx*d-e.dy*side,y:e.a.y+e.dy*d+e.dx*side,edge:e.id}
}
export function offset(p,e){
  return clamp((p.x-e.a.x)*e.dx+(p.y-e.a.y)*e.dy,0,e.length)
}
export function nearest(p){
  if(roads[p.edge])return roads[p.edge]
  let best=Infinity,result
  for(const e of roads){
    const d=dist(along(e,offset(p,e)),p)
    if(d<best){best=d;result=e}
  }
  return result
}
export const onRoad=p=>p&&dist(along(nearest(p),offset(p,nearest(p))),p)<2
export function nearNode(p){
  const e=nearest(p)
  return offset(p,e)<e.length/2?e.a:e.b
}
// Cache a shortest-path tree per destination, not a dense matrix of road pairs.
const trees=new Map()
function tree(q){
  const e=nearest(q),id=e.id+':'+q.x+':'+q.y
  if(trees.has(id))return trees.get(id)
  const cost=new Float64Array(nodes.length).fill(Infinity)
  const next=new Int16Array(nodes.length).fill(-1)
  const todo=[e.a,e.b],pending=new Set(todo)
  for(const n of todo)cost[n.id]=dist(n,q)
  for(let i=0;i<todo.length;i++){
    const n=todo[i];pending.delete(n)
    for(const edge of n.edges){
      const b=other(n,edge),d=cost[n.id]+edge.length
      if(d<cost[b.id]){
        cost[b.id]=d;next[b.id]=n.id
        if(!pending.has(b)){pending.add(b);todo.push(b)}
      }
    }
  }
  if(trees.size>=300)trees.delete(trees.keys().next().value)
  trees.set(id,{cost,next})
  return {cost,next}
}
export function route(p,q){
  const from=nearest(p)
  if(from===nearest(q))return [p,q]
  const {cost,next}=tree(q)
  const a=from.a,b=from.b
  let n=dist(a,p)+cost[a.id]<dist(b,p)+cost[b.id]?a:b
  const path=[p]
  while(n){if(dist(path.at(-1),n)>.001)path.push(n);n=nodes[next[n.id]]}
  path.push(q)
  return path
}
export const length=line=>line.reduce((l,p,i)=>i?l+dist(p,line[i-1]):0,0)
export function distance(p,q){
  const e=nearest(p)
  if(e===nearest(q))return dist(p,q)
  const {cost}=tree(q)
  return Math.min(dist(p,e.a)+cost[e.a.id],dist(p,e.b)+cost[e.b.id])
}
export const district=p=>p.x>10100&&p.y>8200?'奥体博览城':p.y>10400||p.x>8200&&p.y>9500?'滨江区':p.x>9400&&p.y<3900?'城东新城':p.x>8760?'钱江新城':p.y<2300?'拱墅运河':p.x<5300&&p.y>4900?'西湖景区':p.y>7200?'吴山南宋御街':p.y<5000?'武林商圈':'湖滨商圈'
export const gateNames={friendly:'友好门岗',strict:'严格门岗',code:'亮码通行'}
// First 38 IDs are stable across the move from the old square grid.
const addresses=[
 ['北山书屋',3950,5210,'shop'],['云栖里',1640,4250],['武林银泰',5750,4170,'office'],['武林面馆',5270,4550,'food'],
 ['东站西广场',10040,2030,'office'],['东城驿站',9470,3340,'depot'],['明月公寓',11010,3040],
 ['湖滨小馆',5660,6390,'food'],['青橙花园',6530,5800],['小河直街',3290,-270,'park'],['万象公馆',10080,6140],['桂花弄',7850,4990],
 ['南山路集合点',4060,8686,'home'],['龙翔桥站',5730,5850,'metro'],['钱江商厦',9360,7050,'office'],['市民中心',10273,7092,'office'],['新城里',10770,6050],
 ['南山茶社',4540,8630,'food'],['柳浪闻莺',5080,7470,'park'],['定安路站',6078,6843,'metro'],['运河分拨站',5830,3370,'depot'],
 ['江畔大厦',8920,8410,'office'],['江南小厨',9660,11220,'food'],['星光小区',10460,11310],
 ['鼓楼人家',6430,7880],['河坊馄饨',6110,7470,'food'],['吴山广场',5680,7340,'park'],['长乐新村',6380,4510],
 ['滨江软件园',7590,12190,'office'],['创客大厦',9070,12250,'office'],['白马湖苑',8760,13310],
 ['复兴南苑',5560,11040],['复兴驿站',6120,9290,'depot'],['南星家园',7060,8850],['老杭帮菜',6830,6740,'food'],
 ['星光大道',9830,10765,'office'],['滨江驿站',8290,11680,'depot'],['西兴家园',11610,11940],
 ['雷峰塔',4329,8444,'sight'],['大金球',10499,7224,'sight'],['杭州大剧院',10660,7020,'sight'],['大莲花',11970,8650,'sight'],
 ['杭州之门',12754,8900,'sight'],['六和塔',2558,12385,'sight'],['断桥残雪',4525,5445,'sight'],['武林广场',5650,3990,'park'],
 ['城隍阁',5764,7882,'sight'],['保俶塔',4173,5174,'sight'],['西湖文化广场',5612,3348,'sight'],
 ['凤起驿站',6570,5130,'depot'],['奥体便当',11850,9320,'food'],['小河拌川',4300,1270,'food'],['东站米线',10100,2780,'food'],
 ['采荷新村',8500,6150],['黄龙公寓',2530,4490],['朝晖新村',6370,2700],['江陵小区',11160,11000],['潮鸣苑',7100,5540],
 ['清泰小区',7370,6950],['玉皇山庄',4180,9410],['胜利河驿站',4560,1320,'depot'],['文三食堂',3140,3610,'food'],
 ['翠苑一区',1900,2440],['长庆街道',6910,4430],['钱塘江大桥',2870,12450,'park']
]
export const places=[]
const specialties={3:'猪肝拌川',7:'西湖牛肉羹',17:'龙井虾仁饭',22:'酱爆鸡丁饭',25:'鲜虾馄饨',34:'笋干老鸭煲',50:'照烧饭',51:'腰花拌川',52:'砂锅米线',61:'红烧大排饭'}
for(const [name,x,y,kind='flat'] of addresses){
  const p={x,y}
  let best=Infinity,spot
  for(const e of roads){
    const at=along(e,clamp(offset(p,e),39,e.length-39))
    const delta=dist(at,p)
    if(delta<best&&!places.some(b=>dist(b,at)<75)){best=delta;spot=at}
  }
  const id=places.length
  const gate=['code','strict','friendly','strict','code','friendly'][id%6]
  places.push({...spot,id,name,kind,gate:id===8?'strict':gate,site:p,dish:specialties[id]})
}
// Append-only IDs keep both saved orders and saved destination indices stable.
directory.forEach(([name,tag],i)=>{
  const [edge,u]=data.bays[i],e=roads[edge],side=Math.sign(u),id=places.length
  const kind=tag==='flat'||tag==='office'?tag:'food'
  const gate=['strict','friendly','code','strict','code','friendly'][id%6]
  places.push({...along(e,Math.abs(u)),id,name,kind,gate,side,site:along(e,Math.abs(u),side*46),
    dish:kind==='food'?tag:undefined})
})
export const restaurants=places.filter(p=>p.kind==='food')
export const customers=places.filter(p=>p.kind==='flat'||p.kind==='office')
export const frontages=data.fronts
export const place=name=>places.find(p=>p.name===name)
export const home=place('南山路集合点')
export const sights=places.filter(p=>p.kind==='sight')
export const spots=['南山路集合点','柳浪闻莺','滨江软件园','运河分拨站','南山茶社','市民中心'].map(place)
export const destinations=[...spots,...places.filter(p=>!spots.includes(p))]
export const stops=['回家收工','湖边休息','投递简历','骑手驿站','茶社用餐','办理小哥码']
export const closest=p=>places.reduce((a,b)=>dist(p,a)<dist(p,b)?a:b)
export function spawn(){
  const e=nearest(home)
  const d=offset(home,e)
  const sign=e.dx>0?1:-1
  return {...along(e,clamp(d-sign*65,3,e.length-3)),angle:Math.atan2(sign*e.dy,sign*e.dx)}
}
