// Build with node artwork/hangzhou-trees.mjs /directory/containing/the/glbs
// Source filenames, pinned versions and licences are in public/gardens.txt.
import {readFile} from 'node:fs/promises'
import {join} from 'node:path'
import * as T from 'three'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'
import {readTevy,encodeGLB,webp} from './tevy.mjs'

const folder=process.argv[2],dir='src/scene/materials/garden_'
const garden=new T.Group()
for(const [model,name] of [['ginkgo-tree','ginkgo'],['european-beech','evergreen'],['bamboo-clump','bamboo'],['young-bamboo-clump','shoots']]){
  const grove=name==='bamboo'||name==='shoots'
  for(const index of grove?[2]:[0,2]){
    const path=join(folder,model+index+'.glb')
    const file=await readFile(path)
    const {asset}=JSON.parse(file.subarray(20,20+file.readUInt32LE(12)))
    if(asset.copyright!=='CC0 1.0, https://tevy.dev')throw Error('Unrecognised license for '+model)
    const source=await readTevy(path),wood=[]
    const add=(geometry,part)=>{
      const m=new T.Mesh(geometry,new T.MeshStandardMaterial({vertexColors:true}))
      m.name=name+'_'+part+index
      garden.add(m)
    }
    const parts=[]
    source.traverse(m=>{if(m.isMesh)parts.push(m)})
    for(const m of parts){
      if(m.name.startsWith('tree_grate'))continue
      const leaves=grove||m.name.startsWith('leaves')
      if(grove||!index&&(leaves||m.name==='trunk')){
        const stem=dir+name+(leaves?'_leaves':'_bark')
        webp(stem+'.webp',m.material.map,89,grove?undefined:leaves?1024:512)
        if(!grove)webp(stem+'_normal.webp',m.material.normalMap,83,512)
      }
      const geo=new T.BufferGeometry()
      for(const [key,a] of Object.entries(m.geometry.attributes)){
        const pack=key==='color'||key==='_wind'
        const Attribute=pack?T.Uint8BufferAttribute:T.Float32BufferAttribute
        const v=new Attribute(a.count*a.itemSize,a.itemSize,pack)
        for(let i=0;i<a.count;i++)for(let j=0;j<a.itemSize;j++)v.setComponent(i,j,a.getComponent(i,j))
        geo.setAttribute(key==='_wind'?'wind':key,v)
      }
      geo.setIndex(m.geometry.index)
      geo.applyMatrix4(m.matrixWorld)
      if(leaves)add(geo,'leaves')
      else wood.push(geo)
    }
    if(wood.length)add(mergeGeometries(wood),'bark')
  }
}
await encodeGLB(dir+'trees.glb',garden)
