// node artwork/architecture.mjs /path/to/<tevy-slug>.glb files. The input
// directory also contains the matching tevy models.json saved as tevy.json.
import {mkdir,readFile,writeFile} from 'node:fs/promises'
import {createHash} from 'node:crypto'
import {join} from 'node:path'
import {fileURLToPath} from 'node:url'
import * as T from 'three'
import {readTevy,encodeGLB,webp} from './tevy.mjs'

const dir=process.argv[2],root=fileURLToPath(new URL('../src/scene/architecture/',import.meta.url))
const output=new T.Scene(),index=JSON.parse(await readFile(join(dir,'tevy.json'),'utf8'))
await mkdir(root,{recursive:true})
const list=[`杭州铁人三项 · 建筑及屋顶构件

作者和原始发布者均为 tevy（https://tevy.dev/）。版本 v1，LOD0。
清单 https://tevy.dev/models.json ，索引时间 ${index.generated}
以下每项均已核对索引许可、GLB copyright 和原文件 SHA-256。
许可 CC0 1.0，允许改制和再分发，无署名要求。
https://creativecommons.org/publicdomain/zero/1.0/

原始 GLB 按网页末段标识加 .glb 命名，索引保存为 tevy.json。
用 node artwork/architecture.mjs <原件目录> 处理。运行时仅读取本地文件。
保留各主网格，展开节点变换，对齐墙面中线，去除静态发光玻璃，
由游戏动态窗光替代。材质贴图降采样后另存 WebP。
产物位于 src/scene/architecture/，构件名对应各贴图文件名前缀。\n`]
for(const [name,slug,node,dx] of [
  ['balcony','housing-facade-balcony','facade_balcony_mesh',-3],
  ['grille','housing-facade-caged-window','facade_cage_mesh',-3],
  ['tank','rooftop-water-tank','water_tank_body',0],
  ['air','rooftop-air-handler','hvac_unit_body',0],
  ['mullions','facade-office-module','facade',-6]
]){
  const source=index.models.find(m=>m.slug===slug)
  const file=source.files.find(f=>f.lod===0)
  const path=join(dir,slug+'.glb'),bytes=await readFile(path)
  const doc=JSON.parse(bytes.toString('utf8',20,20+bytes.readUInt32LE(12)))
  if(source.license!=='CC0-1.0'||source.version!==1||doc.asset.copyright!=='CC0 1.0, https://tevy.dev'||
    createHash('sha256').update(bytes).digest('hex')!==file.sha256)throw Error('Check licence and version of '+slug)
  const input=(await readTevy(path)).getObjectByName(node)
  const geometry=input.geometry.clone()
  for(const [key,a] of Object.entries(geometry.attributes)){
    if(!a.normalized)continue
    const values=new Float32Array(a.count*a.itemSize)
    for(let i=0;i<values.length;i++)values[i]=a.getComponent(Math.floor(i/a.itemSize),i%a.itemSize)
    geometry.setAttribute(key,new T.BufferAttribute(values,a.itemSize))
  }
  geometry.applyMatrix4(input.matrixWorld)
  geometry.translate(dx,0,0)
  const mat=new T.MeshStandardMaterial({metalness:input.material.metalness,roughness:input.material.roughness})
  for(const slot of ['map','normalMap','roughnessMap']){
    const tex=input.material[slot]
    if(tex)webp(join(root,name+'-'+slot+'.webp'),tex,slot==='map'?90:94,Math.min(slot==='map'?1024:512,tex.image.width))
  }
  const m=new T.Mesh(geometry,mat)
  m.name=name;output.add(m)
  list.push(`${name} · ${source.name} · ${source.updated}
https://tevy.dev/models/${slug}
https://tevy.dev${file.path}
SHA-256 ${file.sha256}\n`)
}
await encodeGLB(join(root,'modules.glb'),output)
await writeFile(new URL('../public/architecture.txt',import.meta.url),list.join('\n'))
