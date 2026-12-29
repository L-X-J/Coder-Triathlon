import * as T from 'three'
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'
import {clone} from 'three/addons/utils/SkeletonUtils.js'
import {along,dist} from '../world.js'
import {contactShadow} from './lighting.js'

const files=import.meta.glob('./walkers/*.{glb,webp}',{query:'?url',import:'default',eager:true})
export async function prepareWalkers(scene){
  const data=scene.userData
  if(data.software)return
  const models=new GLTFLoader(),images=new T.TextureLoader()
  const people=await Promise.allSettled(['casual-walker','dog-walker','cyclist'].map(async id=>{
    const path='./walkers/'+id
    const [model,map]=await Promise.all([models.loadAsync(files[path+'.glb']),images.loadAsync(files[path+'.webp'])])
    map.colorSpace=T.SRGBColorSpace
    map.flipY=false
    model.scene.traverse(m=>{
      if(!m.isMesh)return
      m.material.map=map
      m.castShadow=m.receiveShadow=true
    })
    return model
  }))
  data.pedestrians=people.filter(r=>r.status==='fulfilled').map(r=>r.value)
}

// Pools share textures and geometry, but each skeleton keeps its own phase.
// The stream is purely visual. Save data and the traffic random seed stay intact.
export function walkers(scene){
  const data=scene.userData
  if(!data.pedestrians?.length)return
  const shade=new T.Mesh(new T.PlaneGeometry(.88,.63).rotateX(-Math.PI/2),contactShadow(.68))
  shade.layers.set(1)
  const pools=data.pedestrians.map(({scene:source,animations})=>{
    const figures=Array.from({length:8},()=>{
      const figure=clone(source)
      const rig=new T.Group(),shadow=shade.clone()
      rig.add(figure,shadow)
      shadow.position.y=.006
      const mixer=new T.AnimationMixer(figure)
      const walk=mixer.clipAction(animations.find(a=>a.name==='walk')).play()
      const idle=mixer.clipAction(animations.find(a=>a.name==='idle')).play()
      scene.add(rig)
      return {rig,mixer,walk,idle}
    })
    return {figures,near:[]}
  })
  return (s,t,streets,hide)=>{
    const limit=[2,4,6,8][data.quality.value]
    for(const group of pools)group.near.length=0
    if(!hide)for(const e of streets){
      const centre=along(e,e.length*.5)
      if(e.length<84||dist(centre,s.player)>e.length*.5+165||/大桥|立交/.test(e.name))continue
      const count=Math.max(1,Math.floor((e.length-48)/(/延安路|武林路|平海路|湖滨/.test(e.name)?23:39)))
      const span=(e.length-48)/count
      for(let i=0;i<count;i++){
        const key=e.id*197+i*67,side=key%2?1:-1
        const parked=key%5===0
        const period=2*span,phase=(t*1.26+key*.37)%period
        const u=24+span*i+(parked?.46*span:Math.min(phase,period-phase))
        const p=along(e,u,side*(parked?13.48:12.96+.13*Math.sin(key)))
        const d=dist(p,s.player)
        if(d>155||s.stop&&d<43)continue
        const heading=-Math.atan2(e.dy,e.dx)+(parked?side<0?Math.PI:0:phase<span?Math.PI/2:-Math.PI/2)
        pools[key%pools.length].near.push({p,d,heading,key,parked})
      }
    }
    for(const {near,figures} of pools){
      near.sort((a,b)=>a.d-b.d)
      for(let i=0;i<figures.length;i++){
        const {rig,mixer,walk,idle}=figures[i]
        rig.visible=i<limit&&!!near[i]
        if(!rig.visible)continue
        const {p,heading,key,parked}=near[i]
        rig.position.set(p.x,.247,p.y);rig.rotation.y=heading
        rig.scale.setScalar(.93+.021*(key%7))
        walk.enabled=!parked;idle.enabled=parked
        mixer.setTime((t+key*.42)%(parked?idle:walk).getClip().duration)
      }
    }
  }
}
