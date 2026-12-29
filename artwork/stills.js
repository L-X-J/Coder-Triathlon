// Run in a dev-server browser only. The game loads the resulting WebPs, not the sets.
import * as T from 'three'
import {lake} from './lake.js'
import {prepareRider} from '../src/scene/courier.js'
export async function shoot(name,w=2560,h=1440){
  const renderer=new T.WebGLRenderer({antialias:true,preserveDrawingBuffer:true})
  renderer.setSize(w,h)
  renderer.shadowMap.enabled=true
  renderer.shadowMap.type=T.PCFSoftShadowMap
  const scene=new T.Scene(),camera=new T.PerspectiveCamera(42,w/h,.1,1000)
  let render
  if(name==='lake'){await prepareRider();render=await lake(scene,camera,renderer)}
  else (await import('./interiors.js')).interior(scene,camera,name)
  scene.traverse(m=>{
    if(m.isMesh&&!m.material.isMeshBasicMaterial&&!m.material.isShaderMaterial&&m.layers.isEnabled(0)){m.castShadow=true;m.receiveShadow=true}
  })
  camera.updateProjectionMatrix()
  if(render)render()
  else renderer.render(scene,camera)
  const data=renderer.domElement.toDataURL('image/webp',.94)
  renderer.dispose()
  renderer.forceContextLoss()
  return data
}
