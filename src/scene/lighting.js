import * as T from 'three'
import {along,dist} from '../world.js'
import {npcPose,playerPose} from '../lanes.js'
import {chassis} from '../chassis.js'

export const streetLampRange=22
export function lampsAlong(e,sign,add){
  for(let i=29;i<e.length-16;i+=43){
    add(along(e,i,sign*10.67),along(e,i,sign*9.14),along(e,i,sign*7.78))
  }
}

// Emissive lamp halos and soft pools of light share one atlas and two draw
// calls. A point light per car and street lamp would be costly on phones.
function softSpot(shadow=false,underbody=false){
  const pixels=new Uint8Array(128*128*4).fill(255)
  for(let i=0;i<128*128;i++){
    const x=Math.abs(i%128-63.5)/64,y=Math.abs(Math.floor(i/128)-63.5)/64
    const r=underbody?(x**4+y**4)**.25:Math.hypot(x,y)
    pixels[4*i+3]=Math.round(255*(shadow?1-T.MathUtils.smoothstep(r,underbody?.51:.31,1):Math.pow(Math.max(0,1-r),2.35)))
  }
  const texture=new T.DataTexture(pixels,128,128)
  texture.minFilter=T.LinearMipmapLinearFilter
  texture.magFilter=T.LinearFilter
  texture.generateMipmaps=true;texture.needsUpdate=true
  return texture
}
const shadow=softSpot(true)
export const contactShadow=(opacity=.81)=>new T.MeshBasicMaterial({
  color:0x10161e,map:shadow,transparent:true,opacity,depthWrite:false
})
export function chassisShadow(){
  return new T.MeshBasicMaterial({map:softSpot(true,true),transparent:true,depthWrite:false,opacity:.91,color:0x080d12})
}
const color=new T.Color()
export function streetGlow(scene){
  const illuminate=localLights(scene)
  const obj=new T.Object3D()
  const material=new T.MeshBasicMaterial({map:softSpot(),depthWrite:false,transparent:true,blending:T.AdditiveBlending})
  const plane=new T.PlaneGeometry(1,1)
  const bloom=new T.InstancedMesh(plane,material,360)
  const pool=new T.InstancedMesh(plane,material,340)
  pool.layers.set(1)
  for(const mesh of [bloom,pool]){
    mesh.setColorAt(0,new T.Color(0xffffff))
    mesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
    mesh.frustumCulled=false
    scene.add(mesh)
  }
  let frame=null,a=0,b=0
  function shine(x,y,z,w,rgb,gain){
    if(a>=bloom.instanceMatrix.count)return
    obj.position.set(x,y,z);obj.scale.set(w,w,1)
    obj.quaternion.copy(frame)
    obj.updateMatrix();bloom.setMatrixAt(a,obj.matrix)
    bloom.setColorAt(a++,color.set(rgb).multiplyScalar(gain))
  }
  function ground(x,z,l,w,angle,rgb,gain){
    if(b>=pool.instanceMatrix.count)return
    obj.position.set(x,.303,z)
    obj.scale.set(l,w,1)
    obj.rotation.set(-Math.PI/2,-angle,0,'YXZ')
    obj.updateMatrix();pool.setMatrixAt(b,obj.matrix)
    pool.setColorAt(b++,color.set(rgb).multiplyScalar(gain))
  }
  return (camera,s,streets,night,hide,braking)=>{
    const rain=s.weather==='雨'
    const factor=Math.min(1,night+(rain?.19:0)+scene.userData.evening.value*.21)
    illuminate(camera,s,streets,factor,hide,braking)
    pool.visible=bloom.visible=!hide&&factor>.025
    if(!pool.visible)return
    a=b=0;frame=camera.quaternion
    for(const e of streets){
      if(Math.min(dist(e.a,s.player),dist(e.b,s.player))>510&&e.id!==s.player.edge)continue
      for(const sign of [-1,1])lampsAlong(e,sign,(base,arm,p)=>{
        if(dist(p,s.player)>234)return
        shine(p.x,8,p.y,3.35,0xffda9c,.32)
        ground(p.x,p.y,23,14,Math.atan2(e.dy,e.dx),0xffd48c,rain?.117:.14)
      })
    }
    function vehicle(pos,kind,brake,inside=false){
      const dx=Math.cos(pos.angle),dz=Math.sin(pos.angle)
      const bike=kind!==2,{half,width}=chassis(kind)
      const rear=(camera.position.x-pos.x)*dx+(camera.position.z-pos.y)*dz<0
      const col=rear?0xff2910:0xfff5cb
      const v=rear?-half:bike?half*.65:half
      if(!inside)for(const sign of kind===0?[0]:[-1,1]){
        const w=sign*width*.71
        shine(pos.x+dx*v-dz*w,bike?rear?.63:1.21:.93,pos.y+dz*v+dx*w,rear?.85:1.79,col,rear?brake?.26:.10:.38)
      }
      ground(pos.x+dx*6.5,pos.y+dz*6.5,13,bike?2.6:4.25,pos.angle,0xd4f0ff,bike?.075:.095)
      if(rain||brake){
        const tail=half*1.53
        ground(pos.x-dx*tail,pos.y-dz*tail,rain?6.5:3.8,width*2.6,pos.angle,0xff2715,brake?.145:.064)
      }
    }
    vehicle(playerPose(s),s.vehicle,braking,s.camera==='first')
    for(const v of s.flow?.cars||[]){
      const pos=npcPose(v)
      if(dist(s.player,pos)<316)vehicle(pos,v.lane===2?0:2,v.braking)
    }
    material.opacity=Math.min(1,factor)
    pool.count=b;bloom.count=a
    for(const m of [pool,bloom])if(m.count){
      m.instanceMatrix.needsUpdate=true;m.instanceColor.needsUpdate=true
    }
  }
}

// Use inverse-square lights near the eye. A fixed budget keeps the program
// count independent of the number of windows or cars on this particular block.
// Crossfade the last two candidates instead of popping lights as the car moves.
function localLights(scene){
  const make=count=>Array.from({length:count},()=>{
    const light=new T.PointLight(0xffffff,0)
    scene.add(light)
    return light
  })
  const data=scene.userData
  if(data.software)return ()=>{}
  const lamps=make(4),windows=make(3),traffic=make(2)
  const candidates=[]
  function select(pool,list,count,scale,eye,reach){
    for(const source of list)source.distance=(source.x-eye.x)**2+(source.z-eye.z)**2
    list.sort((a,b)=>a.distance-b.distance)
    const edge=Math.min(reach**2,list[count]?.distance??Infinity)
    for(let i=0;i<pool.length;i++){
      const light=pool[i],p=list[i]
      light.visible=i<count
      light.intensity=0
      if(!light.visible||!p||p.distance>edge)continue
      light.position.set(p.x,p.y,p.z)
      light.color.set(p.color)
      light.distance=p.radius
      light.intensity=p.power*scale*(1-T.MathUtils.smoothstep(p.distance,edge*.64,edge))
    }
  }
  const eye=new T.Vector3()
  return (camera,s,streets,factor,hide,braking)=>{
    const level=data.quality.value
    const count=[0,1,2,4][level]
    camera.getWorldDirection(eye).multiplyScalar(11).add(camera.position)
    const energy=hide?0:factor
    candidates.length=0
    if(energy)for(const e of streets){
      if(Math.min(dist(e.a,s.player),dist(e.b,s.player))>425&&e.id!==s.player.edge)continue
      for(const side of [-1,1])lampsAlong(e,side,(_,__,p)=>{
        if(dist(p,s.player)<80)candidates.push({x:p.x,y:7.63,z:p.y,color:0xffdba7,power:262,radius:streetLampRange})
      })
    }
    select(lamps,candidates,count,energy,eye,61)
    candidates.length=0
    if(energy)for(const p of data.shopLights||[]){
      candidates.push({...p,radius:9.5,power:37})
    }
    select(windows,candidates,Math.min(count,3),energy,eye,42)
    candidates.length=0
    if(energy){
      function emit(p,bike,stop){
        const sign=stop?-1:1,r=bike?1.19:stop?3.15:2.7
        candidates.push({x:p.x+sign*r*Math.cos(p.angle),y:stop?.41:.81,z:p.y+sign*r*Math.sin(p.angle),
          color:stop?0xff1607:0xe1efff,power:stop?.98:11,radius:stop?4.2:8.7})
      }
      if(braking)emit(playerPose(s),s.vehicle!==2,true)
      for(const v of s.flow?.cars||[]){
        const p=npcPose(v)
        if(dist(p,s.player)<42)emit(p,v.lane===2,v.braking)
      }
    }
    select(traffic,candidates,Math.min(2,count),energy,camera.position,31)
  }
}
