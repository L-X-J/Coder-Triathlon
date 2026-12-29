import {readdir,readFile,writeFile,access} from 'node:fs/promises'
import {createHash} from 'node:crypto'

function source(path){
  if(path==='src/hangzhou.json')return ['map-data','OpenStreetMap contributors','ODbL 1.0']
  if(path==='src/scene/fronts.json')return ['../docs/architecture.md','杭州铁人三项街面布景','项目许可']
  if(path.endsWith('/rider.glb'))return ['../docs/guide.md','Quaternius','CC0 1.0']
  if(path.endsWith('/west_lake.dem'))return ['gardens','Mapzen / USGS / NASA / NGA / NOAA','公有领域高程']
  if(path.endsWith('/leather-normal.webp'))return ['transit-assets','Rob Tuytel / Poly Haven','CC0 1.0']
  const lists=[['/garage/transit.glb','transit-assets'],['/garage/','vehicle-assets'],
    ['/architecture/','architecture'],['/walkers/','pedestrians'],['/street-props/','street-props'],
    ['/materials/garden_','gardens'],['/materials/plane_','plane-tree']]
  for(const [fragment,notice] of lists)if(path.includes(fragment))return [notice,'tevy','CC0 1.0']
  if(path.includes('/materials/'))return ['street-materials','Poly Haven 及清单所列作者','CC0 1.0']
  throw Error('Unclassified '+path)
}

const summary=['游戏内文件,字节,SHA-256,作者或来源,许可,来源明细']
const paths=(await readdir('src',{recursive:true})).filter(s=>/\.(json|glb|webp|hdr|dem)$/.test(s)).sort()
for(const name of paths){
  const path='src/'+name
  const [notice,author,license]=source(path)
  const link=notice.startsWith('../')?notice.slice(3):'public/'+notice+'.txt'
  await access(link)
  const buf=await readFile(path)
  summary.push([path,buf.length,createHash('sha256').update(buf).digest('hex'),author,license,link].join(','))
}
await writeFile('docs/phase3-files.csv','\ufeff'+summary.join('\r\n')+'\r\n')
console.log(paths.length,'local scene and map assets')
