import * as T from 'three'
import {roads,along} from '../world.js'
import {batch,randomSource,unitBox} from './shapes.js'
import {contactShadow} from './lighting.js'
import {trafficCar} from './garage.js'

// Reserve parking only in dry gaps behind the pavement. No new collider
// or change to the bicycle track, the road graph or the dispatch addresses.
export function parking(scene,wet){
  const data=scene.userData,lot=data.lotOccupied
  if(!lot)return
  data.lotOccupied=null
  const colors=[0xcaced1,0x1e323b,0x852c26,0xe8e5d9,0x495d77,0x25272b]
  const cars=colors.map((color,i)=>{
    const car=trafficCar(data,['compact','electric','crossover'][i%3],color)
    if(!car)return
    return {draw:batch(scene,car.geometry,car.material,164,183,true),scale:car.scale}
  }).filter(Boolean)
  if(!cars.length)return
  const pavement=batch(scene,unitBox,new T.MeshStandardMaterial({roughness:.91}),255,340)
  const contact=batch(scene,new T.PlaneGeometry(1,1).rotateX(-Math.PI/2),contactShadow(.93),193,200)
  const random=randomSource(592)
  for(const e of roads){
    if(e.length<120||/立交|大桥|隧道/.test(e.name))continue
    const angle=-Math.atan2(e.dy,e.dx)
    for(const side of [-1,1]){
      for(let t=44+random()*29;t<e.length-42;t+=38+random()*48){
        const centre=along(e,t,side*19.14)
        const {x,y:z}=centre
        if(lot(x,z,8.9,6.04,e.dx,e.dy,true))continue
        if([-4,0,4].some(u=>[16,22].some(v=>{
          const p=along(e,t+u,side*v)
          return wet(p.x,p.y)
        })))continue
        lot(x,z,8.9,6.04,e.dx,e.dy)
        pavement(x,-.73,z,8.9,1.94,6.37,0x777777,angle)
        for(const u of [-4.26,-1.42,1.42,4.26]){
          const p=along(e,t+u,side*19.14)
          pavement(p.x,.248,p.y,.083,.012,5.4,0xd5d6c7,angle)
        }
        for(const u of [-2.84,0,2.84]){
          if(u&&random()<.38)continue
          const p=along(e,t+u+random()*.23-.1,side*(19.24+random()*.32))
          const {draw,scale}=cars[Math.floor(random()*cars.length)]
          const yaw=angle+(random()<.33?-1:1)*Math.PI*.5+(random()-.5)*.106
          draw(p.x,.245,p.y,scale.x,scale.y,scale.z,0xffffff,yaw,[p.x,p.y,4.65,2.1,2,yaw])
          contact(p.x,.26,p.y,6.7,1,3.5,0xffffff,yaw)
        }
      }
    }
  }
  pavement.finish();contact.finish()
  for(const car of cars)car.draw.finish()
}
