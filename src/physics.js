import {chassis} from './chassis.js'
import {carBody} from './fleet.js'
import {deceleration,integrate} from './dynamics.js'
import {mustWait} from './signals.js'
import {clamp,nearest,roads} from './world.js'
import {hold,curve,driverSide,forwardU,incoming,laneOf,lanes,outgoing,poseAt,pointAt,signOf,makeTurn,shiftPose} from './lanes.js'

export const playerChassis=s=>chassis(s.vehicle,s.vehicle===2?carBody(s):null)
export function body(e,dir,u,lane,side,turn,v,id,spec=chassis(lane===2?0:2),steer=0){
  const p=poseAt(e,dir,u,side,turn)
  return {e,dir,u,lane,side,turn,v,id,x:p.x,y:p.y,dx:Math.cos(p.angle+steer),dy:Math.sin(p.angle+steer),
    spec,half:spec.half,width:spec.width,curvature:p.curvature??0,pathScale:p.pathScale??1}
}
export function driver(s,v=0){
  const p=s.player,e=nearest(p),dir=signOf(p,e)
  const shift=s.lateral?shiftPose(s.lateral,s.lane):null
  const a=body(e,dir,forwardU(p,e,dir),laneOf(s),shift?.side??driverSide(s),s.turn,v,0,playerChassis(s),shift?.angle)
  if(s.free){
    a.x=s.free.x;a.y=s.free.y;a.dx=Math.cos(p.angle);a.dy=Math.sin(p.angle)
  }
  if(shift){
    a.leaving=s.lateral.from
    a.pathScale=1/Math.cos(shift.angle)
    a.curvature=shift.curvature
  }
  return a
}
export function motor(v){
  const a=body(roads[v.edge],v.dir,v.u,v.lane,lanes[v.lane],v.turn,v.v,v.id)
  a.next=v.next
  return a
}
export const trafficBodies=(s,v=0)=>[driver(s,v),...s.flow.cars.map(motor)]

// Separating-axis tests for the four face normals of two oriented rectangles.
// A positive overlap is penetration. A stopped bumper remains a solid obstacle.
export function overlap(a,b){
  const x=b.x-a.x,y=b.y-a.y
  if(x*x+y*y>305)return -1
  const co=Math.abs(a.dx*b.dx+a.dy*b.dy),si=Math.abs(a.dy*b.dx-a.dx*b.dy)
  return Math.min(
    a.half+co*b.half+si*b.width-Math.abs(x*a.dx+y*a.dy),
    a.width+si*b.half+co*b.width-Math.abs(y*a.dx-x*a.dy),
    b.half+co*a.half+si*a.width-Math.abs(x*b.dx+y*b.dy),
    b.width+si*a.half+co*a.width-Math.abs(y*b.dx-x*b.dy))
}
// Inelastic impact along the least-penetrating SAT axis. The traffic
// controller constrains each vehicle to its heading and NPCs cannot reverse.
export function impact(a,b){
  let depth=Infinity,ca=0,cb=0
  for(const [x,y] of [[a.dx,a.dy],[-a.dy,a.dx],[b.dx,b.dy],[-b.dy,b.dx]]){
    const d=(b.x-a.x)*x+(b.y-a.y)*y
    const reach=m=>m.half*Math.abs(x*m.dx+y*m.dy)+m.width*Math.abs(x*m.dy-y*m.dx)
    const overlap=reach(a)+reach(b)-Math.abs(d)
    if(overlap>=depth)continue
    depth=overlap
    ca=(x*a.dx+y*a.dy)*Math.sign(d)
    cb=(x*b.dx+y*b.dy)*Math.sign(d)
  }
  const closing=Math.max(0,a.v*ca-b.v*cb)
  const impulse=closing/Math.max(1e-8,ca*ca/a.spec.mass+cb*cb/b.spec.mass)
  const other=Math.max(0,Math.min(16,b.v+impulse*cb/b.spec.mass))
  const projected=a.v-impulse*ca/a.spec.mass
  const self=projected*ca>other*cb+.001?0:clamp(projected,Math.min(0,a.v),Math.max(0,a.v))
  return {self,other,closing}
}
export function contact(proposed,all,previous){
  for(const b of all){
    if(b.id===proposed.id||Math.abs(proposed.x-b.x)>18||Math.abs(proposed.y-b.y)>18)continue
    // Bridges and ramps can overlap in a top-down projection. Only links
    // connected at grade share a collision space.
    if(proposed.e!==b.e){
      const e=proposed.e,n=b.e.a===e.a||b.e.b===e.a?e.a:b.e.a===e.b||b.e.b===e.b?e.b:null
      if(!n)continue
    }
    const depth=overlap(proposed,b)
    if(depth>.00001&&(!previous||depth>=overlap(previous,b)-.00001))return b
  }
  return null
}
// Steps are shorter than the narrowest vehicle. Resolve contact at the last
// safe position rather than snapping back a full simulation tick.
export function sweep(a,all,step,project,boundary){
  const full=project(step),hit=boundary?.(full)||contact(full,all,a)
  if(!hit)return {step,next:full}
  let lo=0,hi=step,next=a
  for(let i=0;i<8;i++){
    const mid=(lo+hi)*.5,part=project(mid)
    if(boundary?.(part)||contact(part,all,a))hi=mid
    else{lo=mid;next=part}
  }
  return {step:lo,next,hit}
}
// When two crossing paths are already touching (including older saves),
// the vehicle still on the approach can roll back to its own stop line.
// Reverse steps must be clear of the following queue too.
export function retreat(a,all,dt){
  const e=a.e,line=e.length-hold(incoming(e,a.dir),e)
  const step=Math.min(a.u-line,dt*2.8)
  if(step<.0001||a.u<=curve||a.turn&&a.turn.node!==incoming(e,a.dir).id)return
  const u=a.u-step,turn=e.length-u<=(a.turn?.span??curve)?a.turn:null
  const next=body(e,a.dir,u,a.lane,a.side,turn,0,a.id,a.spec)
  if(!contact(next,all,a))return next
}
const occupies=(b,lane)=>b.lane===lane||b.leaving===lane
export function clearLane(a,desired,all){
  for(const b of all){
    if(a.id===b.id||b.e!==a.e||b.dir!==a.dir||!occupies(b,desired))continue
    const delta=b.u-a.u
    const closing=delta<0?b.v-a.v:a.v-b.v
    if(Math.abs(delta)<a.half+b.half+4+Math.max(0,closing)*1.55)return false
  }
  return true
}
function clearZone(n,e,dir){
  return Math.min(hold(n,e)-3,e.length-hold(incoming(e,dir),e)-1)
}
// Sample each swept lane once. Only competing movements reserve the same
// junction. Parallel through lanes, for example, run on the same green.
const crossings=new Map()
function passage(n,e,out,lane,exitLane){
  const dir=-outgoing(e,n),side=lanes[lane],turn=makeTurn(e,n,out,side,lanes[exitLane])
  const path=[]
  for(let d=-hold(n,e);d<=hold(n,out);d+=1.25){
    const r=d<0?body(e,dir,e.length+d,lane,side,turn,0,0,chassis(lane===2?1:2)):
      body(out,outgoing(out,n),d,exitLane,lanes[exitLane],turn,0,0,chassis(lane===2?1:2))
    path.push(r)
  }
  return path
}
function conflictsAt(n,e,out,lane,exit,from,to,otherLane,otherExit){
  const key=[n.id,e.id,out.id,lane,exit,from.id,to.id,otherLane,otherExit].join('.')
  if(crossings.has(key))return crossings.get(key)
  const first=passage(n,e,out,lane,exit),second=passage(n,from,to,otherLane,otherExit)
  const conflict=first.some(r=>second.some(b=>overlap(r,b)>-.24))
  if(crossings.size>16000)crossings.clear()
  crossings.set(key,conflict)
  return conflict
}
function conflict(a,n,out,b){
  const within=incoming(b.e,b.dir)===n&&(b.e.length-b.u<hold(n,b.e)-.00001||b.priority)
  const leaving=incoming(b.e,-b.dir)===n&&b.u<clearZone(n,b.e,b.dir)
  if(!(within||leaving))return false
  const turn=b.turn?.node===n.id?b.turn:null
  if(leaving&&!turn&&b.u>=curve){
    return a.e!==b.e&&outgoing(a.e,n)*b.dir*(a.e.dx*b.e.dx+a.e.dy*b.e.dy)>.32
  }
  const from=turn?roads[turn.from]:b.e
  const target=turn?roads[turn.to]:within?roads[b.next]:null
  if(!out||!target)return true
  const exit=a.exitLane??a.lane
  const entry=turn?lanes.indexOf(turn.side):b.lane
  const end=turn?lanes.indexOf(turn.exit):b.exitLane??b.lane
  if(entry<0||end<0)return true
  if(a.e===from&&out===target&&a.lane===entry&&exit===entry&&entry===end&&
    Math.abs(a.side-(turn?.side??b.side))<.1&&
    a.dir*outgoing(out,n)*(a.e.dx*out.dx+a.e.dy*out.dy)>.984)return false
  return conflictsAt(n,a.e,out,a.lane,exit,from,target,entry,end)
}
export function headway(a,all,out,t,manual=false){
  const e=a.e,n=incoming(e,a.dir),gap=e.length-a.u
  const line=hold(n,e),entering=gap>=line-.00001
  let room=Infinity,reason='',lead=null
  if(!manual&&entering&&mustWait(n,e,out,a.lane===2,t)){
    room=gap-line
    reason='red'
  }
  const nextDir=out&&outgoing(out,n)
  for(const b of all){
    if(a.id===b.id||b.e!==e&&b.e!==out&&b.e.a!==n&&b.e.b!==n)continue
    if(entering&&room>gap-line&&a.lane===2&&a.side<lanes[2]-.1&&b.e===e&&b.dir===a.dir&&
      b.lane===2&&b.u>a.u+.01&&e.length-b.u<line+3){
      room=gap-line;reason='yield';lead=null
    }
    if(b.e===e&&b.dir===a.dir&&b.u>a.u&&(occupies(b,a.lane)||a.leaving!=null&&occupies(b,a.leaving))){
      // Two scooters may run side by side inside the green strip. Even
      // then they must yield to one another when the paths converge.
      const parallel=a.lane===2&&!a.turn&&!b.turn&&Math.abs(a.side-b.side)>a.width+b.width+.10
      if(!parallel){
        const space=b.u-a.u-a.half-b.half-1.8
        if(!manual&&space<room){room=space;reason='queue';lead=b}
      }
    }else if(gap<125&&out&&b.e===out&&b.dir===nextDir&&occupies(b,a.exitLane??a.lane)){
      const clear=entering&&b.u<clearZone(n,out,nextDir)+a.half+b.half+9
      const space=clear?gap-line:gap+b.u-a.half-b.half-2
      if((!manual||clear)&&space<room){room=space;reason='queue';lead=clear?null:b}
    }
    if(entering&&gap<line+60&&room>gap-line&&conflict(a,n,out,b)){
      room=gap-line;reason='yield';lead=null
    }
  }
  return {room:Math.max(0,room),reason,lead}
}
// Limit lateral acceleration on the actual lane arc. Begin braking on the
// approach, and keep the limit through the second half on the outgoing link.
export function cornerSpeed(a,turn,rain){
  if(turn?.angle==null||Math.abs(turn.angle)<.1)return Infinity
  const radius=Math.abs(turn.radius??(2*turn.span/turn.angle))
  const grip=rain?1.9:2.8
  const approach=turn.node===incoming(a.e,a.dir).id?Math.max(0,a.e.length-a.u-turn.span):0
  return Math.sqrt(Math.max(1,radius)*grip+2*grip*approach)
}
// Route progress is still in graph metres for pricing and saved positions.
// Consume speed along the actual arc, including steps that straddle a tangent.
function routeStep(a,turn,distance){
  if(!turn?.radius||turn.radius*turn.angle<=0||a.leaving!=null)return distance/a.pathScale
  const ratio=turn.radius*turn.angle/(2*turn.span)
  const entering=turn.node===incoming(a.e,a.dir).id
  const straight=entering?Math.max(0,a.e.length-a.u-turn.span):0
  if(distance<=straight)return distance
  const remaining=entering?turn.span:Math.max(0,turn.span-a.u)
  const arc=Math.min(remaining*ratio,distance-straight)
  return distance-arc+arc/ratio
}
export function planMotion(a,limit,dt,max,rain,turn){
  const {room,lead}=limit
  const following=lead?Math.min(lead.v+Math.max(0,(room-3)*.52),room*1.28):Infinity
  const brake=deceleration(a.spec,rain)
  const safe=Math.min(max,Math.sqrt(2*brake*room),following)
  const braking=a.brake||safe<a.v-.001
  const move=integrate(a.spec,a.v,braking?0:1,braking?(a.brake||1):0,a.curvature,rain,dt,safe)
  const v=braking&&!a.brake?Math.max(safe,move.v):move.v
  const distance=v===move.v?move.distance:(a.v+v)*.5*dt
  const step=Math.min(routeStep(a,turn,distance),room,a.e.length-a.u)
  return {step,v:room<=step+.001?0:v,braking:!!braking||v<.5}
}

// At a job change the player parks one vehicle and picks up the other.
// Choose a free bay on the same street before inserting the new body.
export function placeVehicle(s){
  if(!s.flow?.cars?.length)return
  const cars=s.flow.cars.map(motor)
  const p=s.player,e=nearest(p),dir=signOf(p,e),at=forwardU(p,e,dir)
  const choices=s.vehicle===2?[1,0]:[2]
  for(let span=0;span<=e.length;span+=3){
    for(const sign of span?[1,-1]:[1]){
      const u=at+span*sign
      if(u<0||u>e.length)continue
      for(const lane of choices){
        const candidate=body(e,dir,u,lane,lanes[lane],null,0,0,playerChassis(s))
        if(contact(candidate,cars))continue
        if(lane!==2)s.lane=lane
        Object.assign(p,pointAt(e,dir,u))
        return
      }
    }
  }
}
