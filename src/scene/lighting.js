import * as T from 'three'
import {along,dist} from '../world.js'
import {npcPose,playerPose} from '../lanes.js'

// Emissive lamp halos and soft pools of light share one atlas and two draw
// calls. A point light per car and street lamp would be costly on phones.
function softSpot(){
  const pixels=new Uint8Array(128*128*4).fill(255)
  for(let i=0;i<128*128;i++){
    const r=Math.hypot(i%128-63.5,Math.floor(i/128)-63.5)/64
    pixels[4*i+3]=Math.round(255*Math.pow(Math.max(0,1-r),2.35))
  }
  const texture=new T.DataTexture(pixels,128,128)
  texture.minFilter=T.LinearMipmapLinearFilter
  texture.magFilter=T.LinearFilter
  texture.generateMipmaps=true;texture.needsUpdate=true
  return texture
}
const color=new T.Color()
export function streetGlow(scene){
  const obj=new T.Object3D()
  const material=new T.MeshBasicMaterial({map:softSpot(),depthWrite:false,transparent:true,blending:T.AdditiveBlending})
  const plane=new T.PlaneGeometry(1,1)
  const bloom=new T.InstancedMesh(plane,material,360)
  const pool=new T.InstancedMesh(plane,material,340)
  for(const mesh of [bloom,pool]){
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
  return (camera,s,streets,night,hide)=>{
    const rain=s.weather==='雨',factor=night+(rain?.21:0)
    pool.visible=bloom.visible=!hide&&factor>.025
    if(!pool.visible)return
    a=b=0;frame=camera.quaternion
    for(const e of streets){
      if(Math.min(dist(e.a,s.player),dist(e.b,s.player))>510&&e.id!==s.player.edge)continue
      for(let i=64;i<e.length-32;i+=115)for(const sign of [-1,1]){
        const p=along(e,i,sign*22.4)
        if(dist(p,s.player)>405)continue
        shine(p.x,15.2,p.y,13,0xffd898,.73)
        const g=along(e,i,sign*18)
        ground(g.x,g.y,51,34,Math.atan2(e.dy,e.dx),0xffd48c,rain?.51:.42)
      }
    }
    function vehicle(pos,bike,brake,inside=false){
      const dx=Math.cos(pos.angle),dz=Math.sin(pos.angle)
      const front=bike?2.45:7.41,back=bike?-3.38:-7.56
      const rear=(camera.position.x-pos.x)*dx+(camera.position.z-pos.y)*dz<0
      const col=rear?0xff3316:0xffffe6
      const v=rear?back:front
      if(!inside)for(const sign of bike?[0]:[-1,1]){
        const w=sign*2.28
        shine(pos.x+dx*v-dz*w,bike?rear?1.89:4.13:3.32,pos.y+dz*v+dx*w,rear?5.65:6.7,col,rear&&!brake?.21:.54)
      }
      ground(pos.x+dx*18,pos.y+dz*18,32,bike?8:13,pos.angle,0xd4f0ff,bike?.17:.29)
      if(rain||brake){
        const tail=bike?5:12
        ground(pos.x-dx*tail,pos.y-dz*tail,rain?16:10,6.9,pos.angle,0xff2715,brake?.44:.21)
      }
    }
    vehicle(playerPose(s),s.vehicle!==2,true,s.camera==='first')
    for(const v of s.flow?.cars||[]){
      const pos=npcPose(v)
      if(dist(s.player,pos)<316)vehicle(pos,v.lane===2,v.braking)
    }
    material.opacity=Math.min(1,factor)
    pool.count=b;bloom.count=a
    for(const m of [pool,bloom])if(m.count){
      m.instanceMatrix.needsUpdate=true;m.instanceColor.needsUpdate=true
    }
  }
}
