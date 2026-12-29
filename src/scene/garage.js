import * as T from 'three'
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'
import {bikeWheels,bikeScale,carScale,chassis,wheelbase} from '../chassis.js'
import {rollWheels} from './wheels.js'
import {projectorTrim} from './vehicle-details.js'
import {rearTrim} from './tailgate.js'
import {coachwork} from './coachwork.js'
import sedan0 from './garage/sedan0.glb?url'
import sedan2 from './garage/sedan2.glb?url'
import hatchback0 from './garage/hatchback0.glb?url'
import hatchback2 from './garage/hatchback2.glb?url'
import suv0 from './garage/suv0.glb?url'
import suv2 from './garage/suv2.glb?url'
import bike from './garage/delivery-scooter0.glb?url'
import tyre from './garage/tyre.webp'
import courier from './garage/courier.webp'
import courierNormal from './garage/courier-normal.webp'
import courierRough from './garage/courier-rough.webp'
import transit from './garage/transit.glb?url'
import leather from './garage/leather-normal.webp'

// Each vehicle can fall back independently to the local procedural model.
// The source meshes are reused by parked cars, traffic and player variants.
export async function prepareCars(data){
  if(data.software)return
  const garage=data.garage={}
  const loader=new GLTFLoader(),images=new T.TextureLoader()
  const models=Object.entries({sedan0,sedan2,hatchback0,hatchback2,suv0,suv2,bike,transit})
  const textures=Object.entries({tyre,courier,courierNormal,courierRough,leather})
  await Promise.allSettled([
    ...models.map(async([key,url])=>{garage[key]=(await loader.loadAsync(url)).scene}),
    ...textures.map(async([key,url])=>{
      const map=await images.loadAsync(url)
      map.flipY=false
      if(key==='leather')map.wrapS=map.wrapT=T.RepeatWrapping
      if(key==='courier')map.colorSpace=T.SRGBColorSpace
      map.anisotropy=4
      garage[key]=map
    })
  ])
}

const carType=model=>model==='crossover'?'suv':model==='compact'?'hatchback':'sedan'
const plateLayout={
  // Front and rear positions measured at the plate recess on each GLB.
  sedan:[[2.294,.46],[-2.264,.625]],
  hatchback:[[2.302,.477],[-2.292,.739]],
  suv:[[2.301,.604],[-2.294,.866]]
}
const axleScale=model=>chassis(2,model).scale.map((v,i)=>v/carScale[i])

// The user can change body, camera and graphics level while the simulation
// is moving. Preserve the caller's wheelbase, chassis scale and spin history.
export function detailedCar(data,model,color,plate){
  const type=carType(model)
  const src=data.garage?.[type+'0']
  if(!src)return
  const car=new T.Group(),suspension=new T.Group(),braking={value:0}
  const body=coachwork(data,color,'body',braking)
  const glass=coachwork(data,color,'glass',braking)
  const wheels=coachwork(data,color,'wheel',braking,src.getObjectByName('wheel_FL').position.y)
  const running=[],calipers=[]
  car.scale.set(...axleScale(model))
  car.position.y=-.027
  car.add(suspension)
  for(const source of src.children){
    if(source.name==='exhaust'&&model!=='used')continue
    const part=source.clone()
    const wheel=part.name.startsWith('wheel_'),caliper=part.name.startsWith('brake_')
    part.material=wheel?wheels:part.name==='glass'?glass:body
    if(wheel)running.push(part)
    if(caliper)calipers.push(part)
    if(wheel||caliper)car.add(part)
    else suspension.add(part)
  }
  if(plate)for(const [x,y] of plateLayout[type]){
    const decal=plate.clone()
    decal.scale.set(.276,.215,1)
    decal.rotation.y=Math.sign(x)*Math.PI/2
    decal.position.set(x,y,0)
    suspension.add(decal)
  }
  if(plate&&type==='sedan')projectorTrim(suspension)
  const lights=plate&&rearTrim(suspension,type,plateLayout[type])
  let last=0
  car.userData.animate=(speed,brake,travel,curvature,dt)=>{
    rollWheels(running,car.scale,running[0].position.y,wheelbase,travel,curvature)
    for(let i=0;i<calipers.length;i++)calipers[i].rotation.y=running[i].rotation.y
    braking.value=brake||Math.abs(speed)<.15?1:0
    lights?.(braking.value)
    const bank=T.MathUtils.clamp(speed*speed*curvature/2.8,-1,1)
    const pitch=T.MathUtils.clamp((speed-last)*.003/Math.max(.01,dt),-.023,.012)
    last=speed
    suspension.rotation.z=T.MathUtils.damp(suspension.rotation.z,pitch,9,dt)
    suspension.rotation.x=T.MathUtils.damp(suspension.rotation.x,-bank*.035,9,dt)
  }
  return car
}

export function trafficCar(data,model,color,parked=true){
  const prop=data.garage?.transit?.getObjectByName(model)
  if(prop){
    const car=prop.clone()
    car.material=coachwork(data,color,parked?'parked':'taxi',{value:0})
    return car
  }
  const source=data.garage?.[carType(model)+'2']?.children[0]
  if(!source)return
  const car=source.clone()
  car.material=coachwork(data,color,parked?'parked':'traffic',{value:0})
  car.scale.multiply(new T.Vector3(...axleScale(model)))
  return car
}

export function deliveryBike(data,rider,label){
  if(!data.garage?.bike||!data.garage.courier)return
  const model=new T.Group(),wheels=[],brake={value:0}
  const paint=coachwork(data,0xf7a619,'courier',brake)
  const glass=coachwork(data,0,'glass',brake)
  for(const source of data.garage.bike.children){
    const part=source.clone()
    part.material=part.name==='glass'?glass:paint
    if(part.name.startsWith('wheel_'))wheels.push(part)
    model.add(part)
  }
  model.position.y=-.024
  rider.scale.setScalar(bikeScale)
  rider.position.x=-.067
  label.position.set(-1.022,1.106,0)
  label.scale.set(.135,.138,1)
  model.userData.rider=rider
  model.add(rider,label)
  model.userData.animate=(v,braking,travel,curvature)=>{
    brake.value=braking||Math.abs(v)<.15?1:0
    rollWheels(wheels,model.scale,wheels[0].position.y,(bikeWheels[0][0]-bikeWheels[1][0])*bikeScale,travel,curvature)
    model.rotation.x=T.MathUtils.lerp(model.rotation.x,Math.atan(v*v*curvature/9.80665),.2)
  }
  return model
}
