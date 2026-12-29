// Offline conversion. Pass the folder of versioned LOD1 downloads named in
// public/street-props.txt. No external request is made by the game or build.
import {mkdir} from 'node:fs/promises'
import {join} from 'node:path'
import {fileURLToPath} from 'node:url'
import * as T from 'three'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'
import {readTevy,encodeGLB,webp} from './tevy.mjs'

const root=fileURLToPath(new URL('../src/scene/street-props/',import.meta.url))
const output=new T.Scene()
await mkdir(root,{recursive:true})
for(const [prop,slug] of Object.entries({
  hydrant:'fire-hydrant',cycle:'step-through-shopping-bicycle',stall:'street-food-stall-cart',stand:'newsstand-kiosk'
})){
  const model=await readTevy(join(process.argv[2],slug+'.glb')),groups=new Map()
  model.traverse(o=>{
    if(!o.isMesh)return
    const geo=o.geometry.clone()
    for(const [key,a] of Object.entries(geo.attributes)){
      if(!a.normalized)continue
      const array=new Float32Array(a.count*a.itemSize)
      for(let j=0;j<array.length;j++)array[j]=a.getComponent(Math.floor(j/a.itemSize),j%a.itemSize)
      geo.setAttribute(key,new T.BufferAttribute(array,a.itemSize))
    }
    geo.applyMatrix4(o.matrixWorld)
    if(!groups.has(o.material))groups.set(o.material,[])
    groups.get(o.material).push(geo)
  })
  let index=0
  for(const [source,geos] of groups){
    const id=prop+index++
    const material=source.clone()
    material.name=id
    material.emissiveIntensity=Math.min(1.5,source.emissiveIntensity)
    for(const [key,quality] of [['map',88],['roughnessMap',88],['normalMap',94],['emissiveMap',90]]){
      if(!source[key])continue
      const texture=source[key]
      webp(join(root,id+'-'+key+'.webp'),texture,quality,Math.min(texture.image.width,512))
      material[key]=null
    }
    material.aoMap=material.metalnessMap=null
    const mesh=new T.Mesh(mergeGeometries(geos),material)
    mesh.name=id;mesh.userData.prop=prop
    output.add(mesh)
  }
}
await encodeGLB(join(root,'street.glb'),output)
