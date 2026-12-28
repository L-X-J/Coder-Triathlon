import * as T from 'three'
import {dist} from '../world.js'
import {npcPose} from '../lanes.js'
import {scooter} from './scooter.js'
import {sedan,enamel} from './motors.js'
import {unitBox} from './shapes.js'

export function traffic(scene,night){
  const colors=[0xd45940,0x3585b8,0xfff8df,0xf1ba42,0x548075,0x7787a6,0xc3ccdd]
  const clearcoat=scene.userData.software?null:enamel(night,.18)
  const models=[...colors.map((c,i)=>{
    const body=sedan(c,i)
    if(clearcoat)body.material=clearcoat
    return body
  }),scooter()]
  const pool=[]
  const brake=new T.InstancedMesh(unitBox,new T.MeshBasicMaterial({color:0xff2817}),160)
  const shadow=new T.InstancedMesh(new T.CircleGeometry(1,14),
    new T.MeshBasicMaterial({color:0x10192b,transparent:true,opacity:.46,depthWrite:false}),80)
  const obj=new T.Object3D()
  for(const group of [brake,shadow]){
    group.frustumCulled=false
    group.instanceMatrix.setUsage(T.DynamicDrawUsage)
    scene.add(group)
  }
  return (s,hide)=>{
    let active=0,lights=0
    if(!hide)for(const v of s.flow?.cars||[]){
      const pos=npcPose(v),distance=dist(s.player,pos)
      if(distance>(scene.userData.software?470:990))continue
      const bike=v.lane===2
      const source=models[bike?colors.length:v.id%colors.length]
      let m=pool[active]
      if(!m){
        pool.push(m=source.clone())
        m.castShadow=m.receiveShadow=true
        scene.add(m)
      }else if(m.geometry!==source.geometry){
        m.geometry=source.geometry
        m.material=source.material
        m.scale.copy(source.scale)
      }
      m.visible=true
      m.position.set(pos.x,.28,pos.y)
      m.rotation.y=-pos.angle
      obj.position.set(pos.x+.6,.305,pos.y-.65)
      obj.rotation.set(-Math.PI/2,0,-pos.angle,'YXZ')
      obj.scale.set(bike?3.92:7.9,bike?1.47:4,1)
      obj.updateMatrix()
      shadow.setMatrixAt(active++,obj.matrix)
      if(!v.braking||distance>370)continue
      const dx=Math.cos(pos.angle),dz=Math.sin(pos.angle)
      for(const sign of [-1,1]){
        const x=bike?-3.34:-7.47,z=(bike?.245:2.14)*sign
        obj.position.set(pos.x+x*dx-z*dz,bike?1.89:3.21,pos.y+x*dz+z*dx)
        obj.rotation.set(0,-pos.angle,0)
        obj.scale.set(.31,bike?.201:.38,bike?.261:1.55)
        obj.updateMatrix()
        brake.setMatrixAt(lights++,obj.matrix)
      }
    }
    for(let i=active;i<pool.length;i++)pool[i].visible=false
    brake.count=lights;shadow.count=active
    shadow.instanceMatrix.needsUpdate=brake.instanceMatrix.needsUpdate=true
  }
}
