// node artwork/pedestrians.mjs <directory with the source GLBs>
import {join} from 'node:path'
import {mkdir} from 'node:fs/promises'
import {MeshStandardMaterial} from 'three'
import {readTevy,encodeGLB,webp} from './tevy.mjs'

const dest=new URL('../src/scene/walkers/',import.meta.url)
await mkdir(dest,{recursive:true})
const ids=process.argv.slice(3)
for(const id of ids.length?ids:['casual-walker','dog-walker','cyclist','hiker','road-worker']){
  const scene=await readTevy(join(process.argv[2],id+'.glb'),true)
  const clips=scene.animations.filter(a=>['walk','idle','look_around'].includes(a.name))
  if(!['walk','idle'].every(name=>clips.some(a=>a.name===name)))throw Error('Missing walk cycle for '+id)
  scene.traverse(o=>{
    if(!o.isSkinnedMesh)return
    webp(new URL(id+'.webp',dest).pathname,o.material.map,89,512)
    o.material=new MeshStandardMaterial({roughness:.76})
  })
  await encodeGLB(new URL(id+'.glb',dest),scene,clips)
}
