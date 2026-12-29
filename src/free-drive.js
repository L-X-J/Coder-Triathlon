import {along,clamp,dist,offset} from './world.js'
import {commitAt,divider,incoming,roadHalf,signOf,playerPose} from './lanes.js'
import {contact,driver,sweep,trafficBodies} from './physics.js'
import {integrate,steer} from './dynamics.js'

// Keep routing, stops and pricing on the centreline. Only switch to a link
// connected at this junction, never to a bridge passing over the road.
function roadDistance(p,e){
  const u=offset(p,e)
  return Math.hypot(p.x-e.a.x-u*e.dx,p.y-e.a.y-u*e.dy)
}
function roadAt(a){
  // At a perpendicular crossing the centre can be closer to the cross
  // street for several metres even though the car is travelling straight.
  const score=e=>{
    const gap=roadDistance(a,e)
    return gap+(gap>roadHalf?roadHalf:0)+roadHalf*(1-Math.abs(e.dx*a.dx+e.dy*a.dy))
  }
  let edge=a.e,best=score(edge)
  const n=a.u<a.e.length/2?incoming(a.e,-a.dir):incoming(a.e,a.dir)
  if(dist(n,a)<roadHalf*1.6){
    for(const e of n.edges){
      const rank=score(e)
      if(rank+.12<best){edge=e;best=rank}
    }
  }
  return edge
}

// The paved area is the union of adjacent road strips and their round
// junctions. Check the corners and long sides, including while reversing.
function inside(a){
  const e=a.e,n=dist(a,e.a)<dist(a,e.b)?e.a:e.b
  for(const x of [-a.half,0,a.half])for(const z of [-a.width,a.width]){
    const p={x:a.x+x*a.dx-z*a.dy,y:a.y+x*a.dy+z*a.dx}
    if(roadDistance(p,e)>roadHalf&&!n.edges.some(b=>b!==e&&roadDistance(p,b)<=roadHalf))return false
  }
  return true
}
export function validFree(s){
  return Number.isFinite(s.free.x)&&Number.isFinite(s.free.y)&&dist(s.free,s.player)<roadHalf+.5&&
    !s.turn&&!s.pass&&!s.lateral&&inside(driver(s))
}
export function takeWheel(s){
  if(s.turn||s.lateral||s.pass)return '等转弯、变道或超车完成后再切换。'
  const {x,y}=playerPose(s)
  s.free={x,y}
}
// Joining a guided lane must not put the vehicle inside another driver.
// Check the lateral path too. A failed handover leaves the controls intact.
export function joinLane(s){
  const all=trafficBodies(s),a=all[0]
  // Inside the tangent a guided turn would start partway around its arc.
  if(a.e.length-a.u<commitAt(a.e,incoming(a.e,a.dir)))return '驶出路口后再切回车道驾驶。'
  const lane=s.vehicle===2?Number(Math.abs(a.side)>=divider):1
  const next=driver({...s,free:null,lane,wrong:false})
  const angle=Math.atan2(a.dx*next.dy-a.dy*next.dx,a.dx*next.dx+a.dy*next.dy)
  const count=Math.ceil((dist(next,a)+Math.abs(angle)*a.half)/.25)
  for(let i=1;i<=count;i++){
    const t=i/count,yaw=s.player.angle+angle*t
    if(contact({...next,x:a.x+(next.x-a.x)*t,y:a.y+(next.y-a.y)*t,dx:Math.cos(yaw),dy:Math.sin(yaw)},all))
      return '并入车道的路线上有车，挪到空位后再切换。'
  }
  s.player.angle=Math.atan2(next.dy,next.dx)
  Object.assign(s,{free:null,lane,wrong:false,wrongMetres:0})
}
export function pedals(d){
  const k=d.keys
  const x=Number(!!(k.KeyD||k.ArrowRight))-Number(!!(k.KeyA||k.ArrowLeft))
  const y=Number(!!(k.KeyW||k.ArrowUp))-Number(!!(k.KeyS||k.ArrowDown))
  return {steering:x||clamp(d.stick.x/38,-1,1),drive:y||clamp(-d.stick.y/38,-1,1),
    brake:d.brake||k.ShiftLeft||k.ShiftRight}
}

const curb={id:-1,v:0,dx:0,dy:0}
export function freeStep(d,s,a,all,dt,input,limit){
  const rain=s.weather==='雨',v=a.v
  const {wheel,curvature,slip}=steer(a.spec,v,input.steering,d.wheel,rain,dt)
  d.wheel=wheel;d.curvature=curvature
  const brake=input.brake||input.drive*v<0
  d.braking=!!brake
  const move=integrate(a.spec,v,input.drive,brake?1:0,curvature,rain,dt,
    (v||input.drive)<0?a.spec.reverse:limit)
  const amount=Math.abs(move.distance),sign=Math.sign(move.distance)
  const project=m=>{
    const delta=curvature*m*sign,yaw=s.player.angle+delta
    const mid=s.player.angle+delta*.5+slip
    return {...a,x:a.x+sign*m*Math.cos(mid),y:a.y+sign*m*Math.sin(mid),
      dx:Math.cos(yaw),dy:Math.sin(yaw),v:move.v}
  }
  if(!amount){d.velocity=0;return {step:0}}
  const result=sweep(a,all,amount,project,b=>inside(b)?null:curb)
  const {next,step}=result
  d.velocity=move.v
  if(!step)return result
  const e=roadAt(next),p=along(e,offset(next,e))
  p.angle=Math.atan2(next.dy,next.dx)
  const side=signOf(p,e)*((next.y-p.y)*e.dx-(next.x-p.x)*e.dy)
  const lane=s.vehicle===2?Number(Math.abs(side)>=divider):2
  const out=e!==a.e&&incoming(a.e,a.dir).edges.includes(e)?e:null
  result.out=out
  result.crossing=e===a.e&&lane!==a.lane&&side>0&&a.side>0
  result.after=a.e.length-a.u-(next.x-a.x)*a.e.dx*a.dir-(next.y-a.y)*a.e.dy*a.dir
  result.lane=lane
  s.free={x:next.x,y:next.y}
  Object.assign(s.player,p)
  s.wrong=side<-.12
  d.travel+=step
  d.roll+=sign*step
  return result
}
