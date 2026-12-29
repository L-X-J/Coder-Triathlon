import {dist,length,nearest,signaled,light,other,roads} from './world.js'
import {minRadius} from './chassis.js'
import {tick} from './dynamics.js'
import {freeStep,joinLane,pedals,takeWheel} from './free-drive.js'
import {topSpeed,hasAssist} from './fleet.js'
import {rightOnRed} from './signals.js'
import {observeRed} from './red-light.js'
import {destination,change,setRate} from './economy.js'
import {inspect,roadCheck} from './traffic.js'
import {approach,hold,curve,curbRadius,divider,incoming,inSolid,lanes,link,driverSide,shoulder,makeTurn,outgoing,pointAt,shiftPose,solidStart,turnLane,commitAt} from './lanes.js'
import {ensureTraffic,tickTraffic} from './flow.js'
import {driver,body,clearLane,contact,impact,cornerSpeed,headway,planMotion,sweep,trafficBodies,retreat} from './physics.js'
import {planRoute} from './navigator.js'
import {requestPass,passStep} from './passing.js'

export {approach}
export const range=35
export function arrived(s){
  const dest=destination(s)
  if(!dest)return false
  if(s.job?.k===2)return s.vehicle===2&&s.lane===1&&!s.wrong&&!s.lateral&&!s.turn&&
    nearest(s.player)===nearest(dest)&&(!s.free||driverSide(s)<=shoulder)&&
    Math.hypot(dist(s.player,dest),s.free?driverSide(s)-lanes[1]:0)<=curbRadius
  return dist(s.player,dest)<=range&&(!s.turn||dist(s.player,dest)<8)
}
export const dropoffSeconds=1.5
export const droppingOff=s=>s.job?.k===2&&s.job.stage==='drive'&&s.job.step===s.job.points.length-1
export function waitForDropoff(s,d,dt){
  // Only stationary foreground frames count. This timer belongs to the
  // driver, never to the accelerated city clock or a persisted trip.
  if(!droppingOff(s)||!arrived(s)||d.velocity||d.moved)d.dwell=0
  else d.dwell+=dt
  return d.dwell>=dropoffSeconds-1e-9
}
export function newDrive(){
  return {auto:false,dwell:0,assisting:false,held:false,path:[],moved:false,stopped:false,near:false,keys:{},stick:{x:0,y:0},pointer:null,
    brake:false,service:false,down:false,backing:false,blocked:0,pinned:null,side:0,shifted:false,
    kmh:0,travel:0,roll:0,velocity:0,carry:0,wheel:0,curvature:0,braking:false,yaw:0,reason:'',waiting:0,recover:0,reroute:0}
}
export function toggleDriving(d,s){
  ensureTraffic(s)
  const message=s.free?joinLane(s):takeWheel(s)
  if(message)return message
  if(s.free)setRate(s,1)
  if(s.job)s.job.cruise=false
  const velocity=Math.max(0,d.velocity)
  const {yaw,travel,roll,carry}=d
  Object.assign(d,newDrive(),{velocity,kmh:velocity*3.6,yaw,travel,roll,carry})
}
export function autopilot(d,s){
  if(!destination(s)||arrived(s)||!hasAssist(s))return
  ensureTraffic(s)
  if(s.free){
    const message=joinLane(s)
    if(message)return message
    d.velocity=Math.max(0,d.velocity)
  }
  d.auto=!d.auto
  if(s.job)s.job.cruise=d.auto
  if(d.auto){
    if(s.lateral?.progress===0){s.lane=s.lateral.from;s.lateral=null}
    d.path=planRoute(s,destination(s))
    d.waiting=0
  }
  d.keys={};d.stick={x:0,y:0}
}
function steering(d,s){
  const k=d.keys
  const x=Number(!!(k.KeyD||k.ArrowRight))-Number(!!(k.KeyA||k.ArrowLeft))||d.stick.x
  const y=Number(!!(k.KeyS||k.ArrowDown))-Number(!!(k.KeyW||k.ArrowUp))||d.stick.y
  // Steering a car is always relative to its heading, even in the map
  // view or when the driver looks out of a side window.
  const side=s.vehicle===2?Math.sign(x):0
  // Brake before changing direction. A fresh press from rest can turn back.
  if(y<=0)d.service=false
  else if(d.velocity>0&&!d.down)d.service=true
  const reverse=y>0&&!d.down&&!d.service
  d.down=y>0
  if(side!==d.side){d.side=side;d.shifted=false}
  d.forward=y<-Math.abs(x)*.6
  d.braking=!!(d.service||d.keys.ShiftLeft||d.keys.ShiftRight||!x&&!y&&!d.auto)
  if(d.braking){
    d.auto=false
    if(!d.velocity)return null
    return {x:Math.cos(s.player.angle),y:Math.sin(s.player.angle),dir:approach(s).dir,side:0,brake:true}
  }
  if(!x&&!y)return null
  d.auto=false
  if(s.vehicle===2||s.camera==='first'){
    const flip=reverse&&!s.turn&&!s.lateral
    const a=s.player.angle+(flip?Math.PI:Math.sign(x)*Math.PI/2)
    return {x:Math.cos(a),y:Math.sin(a),dir:approach(s).dir*(flip?-1:1),side:flip?0:side}
  }
  const a=Math.atan2(y,x)+d.yaw
  return {x:Math.cos(a),y:Math.sin(a)}
}
function manualExit(e,n,stick,lane){
  let best=-Infinity,out
  for(const edge of n.edges){
    if(edge===e&&n.edges.length>1)continue
    let score=outgoing(edge,n)*(edge.dx*stick.x+edge.dy*stick.y)
    // At a T, holding straight follows the lane arrow. An explicit steering
    // input can still take a different branch and trigger its restriction.
    if(lane!==2&&-outgoing(e,n)*(stick.x*e.dx+stick.y*e.dy)>.93){
      const required=turnLane(e,n,edge)
      if(required>=0&&lane!==required)score-=1.6
    }
    if(score>best){best=score;out=edge}
  }
  return out
}
export function toggleWrong(s,d){
  if(s.free)return '自由驾驶时请直接转向。'
  if(s.turn||s.lateral||s.pass)return '路口或变道中，先保持方向。'
  ensureTraffic(s)
  const all=trafficBodies(s,d.velocity)
  if(contact(driver({...s,wrong:!s.wrong}),all))return '旁边有车，不能切入。'
  d.auto=false
  s.wrong=!s.wrong
  s.wrongMetres=0
  return s.wrong?'正在逆行，小心迎面来车。':'已回到右侧车道。'
}
function beginShift(s,a,next,all,length){
  if(s.turn||s.lateral||s.wrong||a.lane===next||!clearLane(a,next,all))return false
  s.lateral={from:a.lane,progress:0,length}
  s.lane=next
  return true
}
export function selectPass(s,d,lane){
  if(s.free||s.vehicle===2||lane!==0&&lane!==1)return
  ensureTraffic(s)
  return requestPass(s,trafficBodies(s,d.velocity),lane===1)
}
// Peak curvature of the quintic is bounded by 5.78 * lane width / length².
// Choose a longer path at speed, never squeeze it into the junction.
const minShift=Math.sqrt(5.78*(lanes[1]-lanes[0])*minRadius)
const shiftDistance=v=>Math.max(minShift,v*3.3)
function manualShift(s,d,a,stick,all,gap,span){
  if(d.shifted||s.wrong||s.lateral)return false
  const length=shiftDistance(a.v)
  if(s.turn||gap<span+length||a.lane===(stick.side>0?1:0)){
    d.shifted=true
    return false
  }
  if(!beginShift(s,a,1-a.lane,all,length)){d.mergeBlocked=true;return false}
  d.shifted=true
  return true
}
function orient(d,s,stick,a,all){
  if(s.turn||!d.auto&&s.lateral)return a
  const e=a.e,p=s.player
  if(d.auto)while(d.path.length>1&&dist(p,d.path[0])<.001)d.path.shift()
  if(d.auto&&s.job?.k===2&&d.path.length===1&&(s.lateral||dist(p,d.path[0])<.001)&&!s.wrong)return a
  const aim=d.auto?d.path[0]:stick
  if(!aim)return
  const dot=d.auto?(aim.x-p.x)*e.dx+(aim.y-p.y)*e.dy:stick.x*e.dx+stick.y*e.dy
  const dir=!d.auto&&stick.dir?stick.dir:
    !d.auto&&(Math.abs(dot)<.29||d.forward&&s.camera!=='sky')?a.dir:dot>=0?1:-1
  if(dir===a.dir&&!(d.auto&&s.wrong))return a
  if(d.velocity>0){a.brake=1;return a}
  const player={...p,angle:Math.atan2(dir*e.dy,dir*e.dx)}
  const next=driver({...s,player,wrong:d.auto?false:s.wrong},0)
  if(contact(next,all))return
  Object.assign(p,player)
  if(d.auto){s.wrong=false;s.wrongMetres=0}
  d.velocity=0
  s.redEntry=null
  return next
}
function findExit(s,d,a,stick){
  const n=incoming(a.e,a.dir)
  if(s.turn?.node===n.id)return roads[s.turn.to]
  if(!d.auto)return manualExit(a.e,n,stick,a.lane)
  if(d.path[0]===n)return link(n,d.path[1])
  return null
}
function reroute(d,s,closed=null){
  const goal=destination(s)
  if(!d.auto||!goal)return
  d.waiting=0
  const path=planRoute(s,goal,true,closed)
  if(!path)return
  if(closed){
    const extra=length([s.player,...path])-length([s.player,...d.path])
    // One missed light should never send a rider to a distant river crossing.
    if(extra>topSpeed(s,s.vehicle,true)/3.6*45)return
  }
  if(path.some((p,i)=>p!==d.path[i]))d.reroute=20
  d.path=path
}
function departureLane(s,d,a,out){
  if(!d.auto||a.lane===2||!out)return a.lane
  if(s.job?.k===2&&d.path.length===2)return 1
  const n=d.path[1]
  if(!n?.edges||out.length>curve+solidStart(out,n)+28)return a.lane
  const need=turnLane(out,n,link(n,d.path[2]))
  // Closely spaced junctions have too little dashed line between them.
  // Exit the preceding turn directly into the next permitted receiving lane.
  return need<0?a.lane:need
}
// Rare legacy lock: both swept paths can be trapped even in reverse.
// Re-stage on the street we entered from, behind its line, with room for
// the entire vehicle. Never advance the route, erase traffic or undo a fine.
function returnToLine(s,d,a,all){
  const e=a.turn?roads[a.turn.from]:a.e
  const n=a.turn?e.a.id===a.turn.node?e.a:e.b:incoming(e,a.dir)
  const dir=-outgoing(e,n),line=e.length-hold(n,e)
  for(let u=line;u>=curve+1;u-=2){
    const bay=body(e,dir,u,a.lane,lanes[a.lane],null,0,0,a.spec)
    if(contact(bay,all)||all.some(b=>b.id&&b.e===e&&b.dir===dir&&b.lane===a.lane&&
      Math.abs(u-b.u)<a.half+b.half+2))continue
    Object.assign(s.player,pointAt(e,dir,u),{angle:Math.atan2(dir*e.dy,dir*e.dx)})
    s.turn=null;s.lateral=null;s.pass=null;s.redEntry=null;s.wrong=false;s.contact=null
    if(d.auto)d.path=planRoute(s,destination(s),true)
    return true
  }
  return false
}
function wait(d,reason){
  d.reason=reason;d.stopped=true;d.velocity=0
  return {step:0}
}
function collision(s,d,a,b){
  const curb=b.id===-1
  const response=s.free&&!curb?impact(a,b):null
  if(response){
    const vehicle=s.flow.cars.find(v=>v.id===b.id)
    if(vehicle)vehicle.v=response.other
  }
  d.velocity=response?.self??0
  d.stopped=!d.velocity
  d.reason=curb?'curb':'queue'
  const relative=response?.closing??Math.hypot(a.dx*a.v-b.dx*b.v,a.dy*a.v-b.dy*b.v)
  if(d.auto||s.contact?.id===b.id||relative<1.6)return
  s.contact={id:b.id}
  s.crashes=(s.crashes||0)+1
  d.recover=1.6
  const hard=relative>=7
  change(s,{energy:hard?-3:-1})
  return {text:curb?'碰到路沿，反向驶出。体力 −'+(hard?3:1):
    hard?'撞上了，先缓一缓。体力 −3':'蹭到车了，保持车距。体力 −1',collision:true}
}
function examine(s,d,a,next,n,gap,after,step,out,crossing,t,dt){
  const e=a.e
  const evidence=observeRed(s,a,next,n,out,t,dt)
  let event
  if(evidence){
    s.traffic++
    event=inspect(s,'red',n,evidence)||{text:'刚才闯了红灯。别抢了，下一盏等绿灯。'}
  }
  if(!d.auto&&s.vehicle===2&&!event?.locked&&s.finedNode!==n.id){
    const solid=crossing&&(inSolid(e,n,gap)||inSolid(e,n,after))
    const required=turnLane(e,n,out)
    const turn=(s.free?out:!a.turn&&next.turn)&&required>=0&&s.lane!==required
    if(solid||turn){
      s.finedNode=n.id
      event=inspect(s,solid?'solid':'turn',n)
    }
  }
  return event||roadCheck(s,e,n,step)
}

// The driver's and the NPCs' trajectories are evaluated on the same clock.
// A player can disregard a signal, but can never drive through solid traffic.
function advance(d,s,t,dt,stick,limitKph){
  const initial=driver(s,d.velocity)
  const cross=incoming(initial.e,initial.dir)
  if(!s.free&&(d.auto?d.path[0]===cross:stick)){
    const out=findExit(s,d,initial,stick)
    initial.next=out?.id
    initial.exitLane=departureLane(s,d,initial,out)
    // Side-by-side riders can arrive at exactly the same stop line. The
    // passing rider gets the tie, but never cuts off a rider already ahead.
    const first=!s.pass||!s.flow.cars.some(v=>v.lane===2&&v.edge===initial.e.id&&v.dir===initial.dir&&v.u>initial.u+.01)
    initial.priority=first&&initial.e.length-initial.u<=hold(cross,initial.e)+.5&&(!signaled(cross)||light(cross,t).h===initial.e.h)
  }
  const all=tickTraffic(s,initial,t,dt)
  d.reroute=Math.max(0,d.reroute-dt)
  d.recovered=Math.max(0,(d.recovered||0)-dt)
  if(s.contact&&s.contact.id!==-1&&!all.some(b=>b.id===s.contact.id&&dist(initial,b)<21))s.contact=null
  if(d.recover>0){
    d.recover-=dt
    if(!s.free||!d.velocity)return wait(d,'impact')
    stick={steering:0,drive:0,brake:true}
    d.reason='impact'
  }
  if(s.free){
    const {step,hit,next,after,out,crossing,lane}=freeStep(d,s,initial,all,dt,stick,limitKph/3.6)
    d.stopped=!d.velocity
    if(hit){
      const bump=collision(s,d,{...next,v:d.velocity},hit)
      if(bump)d.bump=bump
    }else if(step&&s.contact?.id===-1)s.contact=null
    if(!step)return {step:0}
    if(s.job)s.job.distance+=step
    const gap=initial.e.length-initial.u
    const event=examine(s,d,initial,next,cross,gap,after,step,out,crossing,t,dt)
    if(!event?.locked){
      if(lane!==2)s.lane=lane
      if(s.player.edge!==initial.e.id)s.finedNode=null
    }
    return {step,event}
  }
  if(!d.auto&&!stick)return wait(d,'')
  if(d.pinned){
    const other=all.find(b=>b.id===d.pinned.id)
    if(!other||other.v>.25||dist(initial,other)>19)d.pinned=null
    else if((d.pinned.seconds+=dt)>14&&returnToLine(s,d,initial,all)){
      d.pinned=null;d.backing=false;d.blocked=0;d.recovered=s.config.rate*2.2
      return wait(d,'backing')
    }
  }
  if(d.backing){
    const next=retreat(initial,all,dt)
    if(next){
      Object.assign(s.player,pointAt(next.e,next.dir,next.u))
      s.turn=next.turn
      return wait(d,'backing')
    }
    d.backing=false
  }
  let a=orient(d,s,stick,initial,all)
  if(!a)return wait(d,'yield')
  all[0]=a
  if(d.auto&&s.job?.k===2&&arrived(s)){
    d.auto=false
    return wait(d,'')
  }
  const {e,dir}=a,n=incoming(e,dir),gap=e.length-a.u
  const signal=signaled(n)&&light(n,t).h!==e.h
  let out=findExit(s,d,a,stick)
  if(d.auto&&s.redEntry?.node===n.id&&signal&&t<s.redEntry.until&&s.redEntry.frames.length<3&&!rightOnRed(n,e,out,a.lane===2))return wait(d,'red')
  if(!d.auto&&stick.side&&manualShift(s,d,a,stick,all,gap,commitAt(e,n)))all[0]=a=driver(s,d.velocity)
  const parking=d.auto&&s.job?.k===2&&!out&&d.path.length===1
  if(parking&&!s.turn&&!s.lateral&&a.lane!==1){
    if(!beginShift(s,a,1,all,shiftDistance(a.v)))return wait(d,'merge')
    all[0]=a=driver(s,d.velocity)
  }
  if(d.auto&&s.vehicle===2&&!s.turn&&!s.lateral&&out){
    const required=turnLane(e,n,out)
    if(required>=0&&required!==a.lane){
      if(gap<=Math.max(solidStart(e,n)+shiftDistance(a.v)/2,commitAt(e,n)+shiftDistance(a.v))&&n.edges.length>=3){
        reroute(d,s)
        out=findExit(s,d,a,stick)
      }else if(beginShift(s,a,required,all,shiftDistance(a.v))){
        all[0]=a=driver(s,d.velocity)
      }else if(gap<solidStart(e,n)+47){
        d.waiting+=dt
        return wait(d,'merge')
      }
    }
  }
  if(a.lane===2&&!stick?.brake)all[0]=a=passStep(s,a,all,dt,limitKph/3.6)
  a.exitLane=departureLane(s,d,a,out)
  // Manual input can disregard a light, but never reserve the same
  // crossing as a car already turning across the rider's path.
  const limit=headway(a,all,out,t,!d.auto)
  const planned=s.turn||(out?makeTurn(e,n,out,a.side,d.auto||s.pass?lanes[a.exitLane]:a.side):null)
  const shift=s.lateral
  const laneLimit=shift?.length?shift.length/3.3:Infinity
  // Approach the stop under braking before the existing arrival catch.
  // Free driving has no catch and requires the driver to stop in the bay.
  const goal=destination(s)
  const remaining=goal&&nearest(goal)===e&&!s.turn&&!s.lateral&&
    (s.job?.k!==2||a.lane===1&&!s.wrong)?
    (goal.x-s.player.x)*dir*e.dx+(goal.y-s.player.y)*dir*e.dy:Infinity
  const stopRange=s.job?.k===2?curbRadius:range
  const approachLimit=remaining>stopRange?Math.sqrt(1+4.8*(remaining-stopRange)):Infinity
  const max=Math.min(limitKph/3.6,laneLimit,approachLimit,cornerSpeed(a,planned,s.weather==='雨'))
  if(stick?.brake)a.brake=d.service||d.keys.ShiftLeft||d.keys.ShiftRight?1:.52
  const motion=planMotion(a,limit,dt,max,s.weather==='雨',planned)
  const toGoal=d.auto&&!out&&d.path.length&&!(parking&&s.lateral)?dist(s.player,d.path[0]):Infinity
  const amount=Math.min(motion.step,toGoal)
  const progress=m=>shift?Math.min(1,shift.progress+m/(shift.length??14)):1
  const project=m=>{
    const offset=shift?shiftPose(shift,a.lane,progress(m)):null
    const side=offset?.side??a.side
    let turn=s.turn
    if(!turn&&planned&&gap-m<=commitAt(e,n)){
      turn=shift?makeTurn(e,n,out,side,lanes[a.exitLane]):planned
    }
    return body(e,dir,a.u+m,a.lane,side,turn,motion.v,0,a.spec,offset?.angle)
  }
  const {step,hit,next}=sweep(a,all,amount,project)
  d.velocity=motion.v
  d.braking=motion.braking
  d.reason=limit.room<45&&motion.v<max*.88?limit.reason:''
  if(d.reason==='queue'&&!limit.lead)d.reason='exit'
  d.stopped=step<.001
  if(hit&&amount>0){
    const crossing=hit.e!==a.e||hit.lane!==a.lane||hit.dir!==a.dir||hit.turn?.from!==a.turn?.from
    if((crossing||a.turn&&hit.turn?.side!==a.turn.side)&&hit.v<.2&&(gap<hold(n,e)||a.turn)){
      if(!d.pinned||d.pinned.id!==hit.id)d.pinned={id:hit.id,seconds:0}
    }
    if(d.pinned&&gap<hold(n,e)&&hit.v<.2){
      d.blocked=(d.blocked||0)+dt
      if(d.blocked>1.25){d.backing=true;d.blocked=0}
    }
    const bump=collision(s,d,{...a,v:motion.v},hit)
    if(bump)d.bump=bump
    if(crossing||d.pinned)d.reason='yield'
  }else d.blocked=0
  if(d.auto&&step<dt*.65&&d.reason!=='red'){
    d.waiting+=dt
    if(d.waiting>12&&!shift&&!s.turn){
      if(gap>solidStart(e,n)+15)reroute(d,s)
      else if(limit.reason==='queue'&&!limit.lead&&out&&Math.abs(gap-hold(n,e))<1)reroute(d,s,out)
    }
  }else d.waiting=0
  if(!step)return {step:0}
  const travelled=dist(a,next)
  d.travel+=travelled;d.roll+=travelled
  const crossing=!!shift&&shift.progress<.5&&progress(step)>=.5
  if(shift){
    shift.progress=progress(step)
    if(shift.progress>=1||next.turn)s.lateral=null
  }
  s.turn=next.turn
  if(s.turn)s.pass=null
  const p=s.player
  const after=gap-step
  Object.assign(p,pointAt(e,dir,a.u+step))
  if(s.job)s.job.distance+=step
  const event=examine(s,d,a,next,n,gap,after,step,out,crossing,t,dt)
  if(event?.locked)return {event,step}
  if(after<.0001&&out){
    const forward=outgoing(out,n)
    if(s.vehicle===2&&s.turn?.exit>0)s.lane=s.turn.exit<divider?0:1
    Object.assign(p,pointAt(out,forward,0),{angle:Math.atan2(forward*out.dy,forward*out.dx)})
    if(d.auto&&d.path[0]===n)d.path.shift()
    s.finedNode=null
  }else if(s.turn&&s.turn.node!==n.id&&a.u+step>(s.turn.span??curve)){
    if(s.redEntry?.node===s.turn.node)s.redEntry=null
    s.turn=null
  }
  if(d.auto&&arrived(s)){d.auto=false;d.velocity=0;d.reason=''}
  return {event,step}
}

export function drive(d,s,t,dt){
  if(s.stop)return
  ensureTraffic(s)
  let stick=s.free?pedals(d):steering(d,s)
  d.mergeBlocked=false
  if(d.auto&&!hasAssist(s))d.auto=false
  d.assisting=d.auto
  if(!stick||!arrived(s))d.held=false
  if(d.held)stick=null
  const approaching=!s.free&&stick&&!arrived(s)
  if(s.job&&(stick||!d.auto&&!arrived(s)))s.job.cruise=false
  const kph=topSpeed(s,s.vehicle,d.auto)*(s.weather==='雨'?.82:1)*(s.vehicle!==2&&s.energy<15?.8:1)
  // Fractional real frames accumulate into identical game-time ticks.
  const seconds=dt*s.config.rate+d.carry
  let elapsed=0,moved=0,event
  d.reason=''
  d.bump=null
  while(elapsed+tick<=seconds+1e-9){
    const result=advance(d,s,t+elapsed/10,tick,stick,kph)
    elapsed+=tick
    moved+=result.step
    // At high clock rates a single display frame can span the whole marker.
    // Catch its first crossing. Releasing the stick lets the driver pull away.
    if(approaching&&result.step&&arrived(s)){
      d.held=true
      d.velocity=0
      stick=null
    }
    event=result.event||d.bump
    if(event)break
  }
  if(!d.reason&&d.mergeBlocked&&!s.lateral)d.reason='merge'
  d.carry=event?0:Math.max(0,seconds-elapsed)
  d.metres=moved
  d.seconds=elapsed
  if(elapsed)d.moved=moved>1e-6
  d.kmh=Math.abs(d.velocity)*3.6
  return event
}

// A quiet bend in the same street needs no prompt. Name the next turn that
// actually changes direction, or the destination when it comes first.
export function guidance(p,line){
  const ahead=line[1]
  if(!ahead)return null
  let angle=Math.atan2(ahead.y-p.y,ahead.x-p.x)
  if(Math.cos(angle-p.angle)<-.55)return {turn:'掉头',road:nearest(p).name,metres:0}
  let length=0
  for(let i=1;i<line.length;i++){
    const point=line[i],next=line[i+1]
    length+=dist(line[i-1],point)
    if(!next)return {turn:'直行',road:point.name,metres:length}
    const theta=Math.atan2(next.y-point.y,next.x-point.x)
    const diff=Math.atan2(Math.sin(theta-angle),Math.cos(theta-angle))
    if(Math.abs(diff)>.44&&point.edges?.length>=3){
      const e=point.edges.find(v=>other(point,v)===next||v.id===next.edge)
      return {turn:Math.abs(diff)>2.86?'掉头':diff>0?'右转':'左转',road:e?.name,metres:length}
    }
    angle=theta
  }
}
