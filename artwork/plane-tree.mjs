// Offline rebuild: node artwork/plane-tree.mjs /path/to/lod0.glb /path/to/lod2.glb
// Source versions and CC0 licence are listed in public/plane-tree.txt.
import * as T from 'three'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'
import {readTevy,encodeGLB,webp} from './tevy.mjs'

if(process.argv.length!==4)throw Error('Usage: node artwork/plane-tree.mjs lod0.glb lod2.glb')
const dir='src/scene/materials/plane_'
const tree=new T.Group()
for(const [index,path] of process.argv.slice(2).entries()){
  const source=await readTevy(path),wood=[]
  const add=(geometry,name)=>{
    const mesh=new T.Mesh(geometry,new T.MeshStandardMaterial({vertexColors:true}))
    mesh.name=name+index
    tree.add(mesh)
  }
  for(const m of source.children){
    const leaves=m.name.startsWith('leaves')
    if(!index&&(leaves||m.name==='trunk')){
      const type=leaves?'leaves':'bark'
      webp(dir+type+'.webp',m.material.map,89,leaves?1536:1024)
      webp(dir+type+'_normal.webp',m.material.normalMap,85,512)
    }
    // Expand quantised coordinates before merging branches and trunk.
    // Keep the artist's ambient occlusion and per-vertex wind weights.
    const geometry=new T.BufferGeometry()
    for(const [key,a] of Object.entries(m.geometry.attributes)){
      const pack=key==='color'||key==='_wind'
      const Attribute=pack?T.Uint8BufferAttribute:T.Float32BufferAttribute
      const v=new Attribute(a.count*a.itemSize,a.itemSize,pack)
      for(let i=0;i<a.count;i++)for(let j=0;j<a.itemSize;j++)v.setComponent(i,j,a.getComponent(i,j))
      geometry.setAttribute(key==='_wind'?'wind':key,v)
    }
    geometry.setIndex(m.geometry.index)
    geometry.applyMatrix4(m.matrixWorld)
    if(leaves)add(geometry,'leaves')
    else wood.push(geometry)
  }
  add(mergeGeometries(wood),'bark')
}
await encodeGLB(dir+'tree.glb',tree)
