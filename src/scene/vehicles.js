import * as T from 'three'
import {chassis} from '../chassis.js'
import {dist} from '../world.js'
import {npcPose} from '../lanes.js'
import {scooter} from './scooter.js'
import {sedan,enamel} from './motors.js'
import {detailedCar,trafficCar} from './garage.js'
import {contactShadow} from './lighting.js'
import {unitBox} from './shapes.js'

export function traffic(scene){
  const data=scene.userData
  const colors=[0xc14c33,0x375973,0xe7e4dc,0xc58d3c,0x167463,0x747a88,0xabb4bc]
  const types=['compact','crossover','electric','used',data.garage?.transit?'city-taxi':'compact','crossover','electric']
  const clearcoat=data.software?null:enamel(data,.2)
  const groups=[]
  function instances(geometry,material,count=80){
    const m=new T.InstancedMesh(geometry,material,count)
    m.instanceMatrix.setUsage(T.DynamicDrawUsage)
    m.frustumCulled=false
    groups.push(m);scene.add(m)
    return m
  }
  function batch(source){
    const m=instances(source.geometry,source.material)
    m.receiveShadow=true
    return {m,scale:source.scale}
  }
  const far=colors.map((c,i)=>{
    const body=sedan(c,i)
    if(clearcoat)body.material=clearcoat
    return batch(body)
  })
  const middle=colors.map((c,i)=>{
    const source=trafficCar(data,types[i],c,false)
    if(!source)return far[i]
    const group=batch(source)
    group.m.castShadow=true
    return group
  })
  // Bound the number of high-poly actors independently of traffic density.
  // More distant vehicles use a single rigid draw per paint and body style.
  const close=colors.map((c,i)=>{
    if(types[i]==='city-taxi')return
    const m=detailedCar(data,types[i],c)
    if(!m)return
    m.visible=false
    m.traverse(part=>{if(part.isMesh)part.castShadow=part.receiveShadow=true})
    scene.add(m)
    return m
  })
  const rider=batch(scooter())
  // Reuse a bounded pool of the articulated scooter in the near lanes.
  // Vehicle transforms stay outside the lean animation.
  const riders=data.garage?.bike?Array.from({length:2},()=>{
    const actor=new T.Group(),bike=scooter(false,true,data)
    actor.add(bike)
    actor.userData.animate=bike.userData.animate
    actor.traverse(m=>{if(m.isMesh)m.castShadow=m.receiveShadow=true})
    scene.add(actor)
    return actor
  }):[]
  const brake=instances(unitBox,new T.MeshBasicMaterial({color:0xff2817}),160)
  const shadow=instances(new T.PlaneGeometry(2,2),contactShadow())
  shadow.layers.set(1)
  const obj=new T.Object3D()
  function append(m){
    obj.updateMatrix()
    m.setMatrixAt(m.count++,obj.matrix)
  }
  return (s,hide)=>{
    const level=data.quality.value
    for(const m of groups)m.count=0
    for(const m of close)if(m)m.visible=false
    for(const m of riders)m.visible=false
    if(!hide)for(const v of s.flow?.cars||[]){
      const pos=npcPose(v),distance=dist(s.player,pos)
      if(distance>(data.software?470:990))continue
      const bike=v.lane===2,index=v.id%colors.length
      const m=bike?riders[v.id%2]:close[index],spec=chassis(bike?0:2)
      obj.position.set(pos.x,.173,pos.y)
      obj.rotation.set(-Math.PI/2,0,-pos.angle,'YXZ')
      obj.scale.set(spec.half*1.29,spec.width*1.65,1)
      append(shadow)
      if(m&&!m.visible&&distance<[0,10,23,39][level]){
        const same=m.userData.driver===v.id
        const travel=same?Math.hypot(m.position.x-pos.x,m.position.z-pos.y):0
        m.userData.driver=v.id
        m.visible=true
        m.position.set(pos.x,bike?.148:.121,pos.y)
        m.rotation.y=-pos.angle
        m.userData.animate(v.v,v.braking,Math.min(travel,10),pos.curvature||0,1/60)
        continue
      }
      const taxi=!bike&&types[index]==='city-taxi'
      const group=bike?rider:taxi||distance<[44,96,152,240][level]?middle[index]:far[index]
      obj.rotation.set(0,-pos.angle,0)
      obj.position.set(pos.x,.121,pos.y)
      obj.scale.copy(group.scale)
      append(group.m)
      if(!v.braking||distance>240)continue
      const dx=Math.cos(pos.angle),dz=Math.sin(pos.angle)
      const glb=!bike&&group!==far[index]
      for(const sign of [-1,1]){
        const x=glb?-spec.half*.98:(bike?-4.97:-7.47)*group.scale.x
        const z=sign*(glb?.67:(bike?.43:2.14)*group.scale.z)
        const y=glb?taxi?.913:types[index]==='crossover'?1.2:1.067:(bike?2.38:2.94)*group.scale.y+.17
        obj.position.set(pos.x+x*dx-z*dz,y,pos.y+x*dz+z*dx)
        obj.scale.set(.075,bike?.076:.06,bike?.085:.29)
        append(brake)
      }
    }
    for(const m of groups){
      m.visible=m.count>0
      if(m.visible)m.instanceMatrix.needsUpdate=true
    }
  }
}
