import * as T from 'three'
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'
import {clone} from 'three/addons/utils/SkeletonUtils.js'
import {along,dist,light,signalClock,signaled} from '../world.js'
import {contactShadow} from './lighting.js'

const files=import.meta.glob('./walkers/*.{glb,webp}',{query:'?url',import:'default',eager:true})
export async function prepareWalkers(scene){
  const data=scene.userData
  if(data.software)return
  const models=new GLTFLoader(),images=new T.TextureLoader()
  const people=await Promise.allSettled(['casual-walker','dog-walker','cyclist','hiker','road-worker'].map(async id=>{
    const path='./walkers/'+id
    const [model,map]=await Promise.all([models.loadAsync(files[path+'.glb']),images.loadAsync(files[path+'.webp'])])
    map.colorSpace=T.SRGBColorSpace
    map.flipY=false
    model.scene.traverse(m=>{
      if(!m.isMesh)return
      m.material.map=map
      m.castShadow=m.receiveShadow=true
    })
    return {...model,id}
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
  const parasol=new T.ConeGeometry(.574,.222,10)
  const stem=new T.Mesh(new T.CylinderGeometry(.012,.009,.85,6),new T.MeshLambertMaterial({color:0x4c4c4a}))
  stem.position.set(.21,-.439,.115);stem.rotation.z=.31
  const palette=[0x263344,0x79413a,0x23545f,0x969687,0xae7552]
  const tint=[0xbfd6e9,0xf3e6ce,0xfff4ed,0xd4e8d4,0x998788,0xffffff]
  const pools=data.pedestrians.map(({scene:source,animations,id},kind)=>{
    const figures=Array.from({length:id==='road-worker'?3:9},(_,i)=>{
      const figure=clone(source)
      figure.traverse(o=>{if(o.isMesh)o.material=o.material.clone()})
      const rig=new T.Group(),shadow=shade.clone()
      const umbrella=new T.Mesh(parasol,new T.MeshStandardMaterial({color:palette[(kind+i)%5],roughness:.64,side:T.DoubleSide}))
      umbrella.add(stem.clone())
      umbrella.position.set(.085,2.031,.091)
      umbrella.rotation.z=.102
      umbrella.castShadow=true
      rig.add(figure,shadow,umbrella)
      shadow.position.y=.006
      const mixer=new T.AnimationMixer(figure)
      const action=name=>mixer.clipAction(animations.find(a=>a.name===name)).play()
      const walk=action('walk'),idle=action(animations.some(a=>a.name==='look_around')&&i%2?'look_around':'idle')
      scene.add(rig)
      return {figure,rig,mixer,walk,idle,umbrella}
    })
    return {figures,id,near:[]}
  })
  const crew=pools.find(v=>v.id==='road-worker')
  const publicPools=pools.filter(v=>v!==crew)
  const smooth=T.MathUtils.smoothstep
  return (s,t,streets,hide)=>{
    const rain=s.weather==='雨'
    const rush=s.minute<575||s.minute>991&&s.minute<1150
    const quiet=s.minute>1290||s.minute<425
    const limit=[2,4,6,9][data.quality.value]
    for(const group of pools)group.near.length=0
    if(!hide)for(const e of streets){
      const centre=along(e,e.length*.5)
      if(e.length<84||dist(centre,s.player)>e.length*.5+165||/大桥|立交/.test(e.name))continue
      const busy=/延安路|武林路|平海路|湖滨|河坊街|南山路/.test(e.name)
      const heading=-Math.atan2(e.dy,e.dx)
      const submit=(key,u,side,off,turn,motion,worker=false)=>{
        const p=along(e,u,side*off),d=dist(p,s.player)
        if(d>146||s.stop&&d<43)return
        const group=worker?crew:publicPools[key%publicPools.length]
        group?.near.push({p,d,heading:heading+turn,key,motion})
      }
      // Each person owns one stretch of pavement. Ease through a short
      // pause and a half turn at its ends without stepping into a planter.
      const count=Math.max(1,Math.floor((e.length-48)/(busy?10:22)))
      const span=(e.length-48)/count
      for(let i=0;i<count;i++){
        const key=e.id*317+i*83,side=key%2?1:-1
        if(key%13>=(quiet?4:rain?8:rush?13:10))continue
        const length=span-1.5,pace=1.04+.09*(key%6)+(rain?.12:0)
        const stop=1.68,half=length/pace+stop,phase=(t+key*.37)%(2*half)
        const reverse=phase>=half,progress=phase%half,advance=Math.min(length,progress*pace)
        const u=24.75+span*i+(reverse?length-advance:advance)
        const blend=smooth(progress,half-stop+.24,half-.21)
        const motion=Math.min(smooth(progress,0,.33),1-smooth(progress,half-stop-.25,half-stop+.16))
        const turn=(reverse?-1:1)*Math.PI*(.5-blend)
        submit(key,u,side,12.92+.11*Math.sin(key),turn,motion)
      }
      for(const side of [-1,1]){
        const node=side>0?e.b:e.a
        if(!signaled(node)||quiet)continue
        const waiting=light(node,signalClock(s)).h===e.h
        const number=(busy?2:1)+(waiting&&rush?1:0)
        for(let j=0;j<number;j++){
          const pos=Math.max(16,(side>0?e.holdB:e.holdA)-3.35)+1.09*j
          submit(e.id*797+31+j+(side>0?8:0),side>0?e.length-pos:pos,side,11.2+(j%2)*.41,
            (side>0?Math.PI:0)+.16*(j-1),0)
        }
      }
      for(const {type,u,side} of data.pavementEvents?.get(e.id)||[]){
        if(type==='bin'||type==='works'&&(quiet||rain)||type==='cafe'&&(quiet||rain||s.minute<505))continue
        const count=type==='bus'?(quiet?1:rush?5:3):type==='works'?1:2
        for(let k=0;k<count;k++){
          const key=909311+Math.floor(u)*7+e.id*827+k
          const offset=type==='works'?2.8:type==='cafe'?1.27+.8*k:(k-2)*1.02
          submit(key,u+offset,side,type==='bus'?13.5:14.03,
            (side>0?Math.PI:0)+Math.sin(key)*.79,0,type==='works')
        }
      }
    }
    for(const {near,figures,id} of pools){
      near.sort((a,b)=>a.d-b.d)
      const visible=near.slice(0,limit)
      const needed=new Set(visible.map(v=>v.key))
      for(const item of figures)item.rig.visible=false
      for(const {p,heading,key,motion} of visible){
        const item=figures.find(item=>item.key===key)||figures.find(item=>!needed.has(item.key))
        if(!item)continue
        const {figure,rig,mixer,walk,idle,umbrella}=item
        if(item.key!==key){
          item.key=key
          figure.traverse(o=>{if(o.isMesh)o.material.color.set(tint[key%tint.length])})
        }
        rig.visible=true
        rig.position.set(p.x,.245,p.y);rig.rotation.y=heading
        rig.scale.setScalar(.92+.024*(key%7))
        umbrella.visible=rain&&id!=='road-worker'&&key%5!==0
        walk.setEffectiveWeight(motion);idle.setEffectiveWeight(1-motion)
        mixer.setTime(t*(.92+.047*(key%5))+key%47*.41)
      }
    }
  }
}
