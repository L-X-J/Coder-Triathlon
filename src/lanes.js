import {minRadius} from './chassis.js'
import {along,clamp,nearest,nodes,offset,other,roads} from './world.js'

// Metres right of the centreline, including two 3.5 m motor lanes.
// Both bicycle tracks fit between the painted shoulder and the kerb.
// The shop-side track is the default. The inner one is for passing only.
export const lanes=[1.9,5.4,9.35]
export const bikeCentre=8.65,passingSide=7.95
export const bikeSide=t=>lanes[2]+(passingSide-lanes[2])*t*t*(3-2*t)
export const divider=3.65,shoulder=7.15,roadHalf=10.15,stopAt=20,curve=13
export const incoming=(e,dir)=>dir===1?e.b:e.a
export const outgoing=(e,n)=>e.a===n?1:-1
export const signOf=(p,e)=>Math.cos(p.angle)*e.dx+Math.sin(p.angle)*e.dy>0?1:-1
export const laneOf=s=>s.vehicle===2?s.lane??1:2
export const forwardU=(p,e,dir)=>dir>0?offset(p,e):e.length-offset(p,e)
export const pointAt=(e,dir,u,side=0)=>along(e,dir>0?u:e.length-u,dir*side)
export const solidStart=(e,n)=>Math.max(n?hold(n,e)+3:stopAt,Math.min(45,e.length-30))
export const inSolid=(e,n,gap)=>n.edges.length>=3&&gap>=stopLine(n,e)&&gap<=solidStart(e,n)
// Acute slip roads need an earlier holding line. At a very narrow fork
// the two branches are separated past the shared conflict area.
for(const n of nodes){
  n.hold=stopAt
  for(const e of n.edges){
    let limit=stopAt
    for(const b of n.edges)if(e!==b){
      const cosine=(e.dx*b.dx+e.dy*b.dy)*outgoing(e,n)*outgoing(b,n)
      if(cosine>.31)limit=Math.max(limit,6+roadHalf*Math.sqrt((1+cosine)/Math.max(.01,1-cosine)))
    }
    const line=Math.min(42,Math.round(limit),e.length-21)
    n.hold=Math.max(n.hold,line)
    if(n===e.a)e.holdA=line
    else e.holdB=line
  }
}
export const hold=(n,e)=>n===e.a?e.holdA:e.holdB
// The queue target leaves room for the front bumper before the paint.
export const stopLine=(n,e)=>hold(n,e)-2.9
export function signedTurn(e,n,out){
  const a=-outgoing(e,n),b=outgoing(out,n)
  if(e===out)return -Math.PI
  return Math.atan2(a*b*(e.dx*out.dy-e.dy*out.dx),a*b*(e.dx*out.dx+e.dy*out.dy))
}
export function turnLane(e,n,out){
  if(n.edges.length<3||!out)return -1
  const a=signedTurn(e,n,out)
  return Math.abs(a)<.44||e.name===out.name&&Math.abs(a)<.78?-1:a>0?1:0
}
export const link=(n,q)=>q?n.edges.find(e=>e.id===q.edge||other(n,e)===q):null
export function approach(s){
  const p=s.player,e=nearest(p),dir=signOf(p,e)
  return {e,dir,n:incoming(e,dir),distance:e.length-forwardU(p,e,dir),forward:dir>0}
}
// Passenger stops use the outer lane of the approach, even when the
// driver is still in the inside lane. The street graph stores centrelines.
export const curbRadius=8
export function curbPoint(s,goal,line){
  const e=nearest(goal)
  const dir=e===nearest(s.player)?signOf(s.player,e):outgoing(e,line.at(-2))
  return pointAt(e,dir,forwardU(goal,e,dir),lanes[1])
}
// A quintic lane change has zero steering angle and curvature at both ends.
// Keep old in-progress saves on their original cubic path.
export function shiftPose(shift,lane,t=shift.progress){
  const from=lanes[shift.from],width=lanes[lane]-from
  if(!shift.length)return {side:from+width*t*t*(3-2*t),angle:0,curvature:0}
  const slope=width*30*t*t*(1-t)*(1-t)/shift.length
  const second=width*60*t*(1-t)*(1-2*t)/shift.length**2
  return {side:from+width*t**3*(10-15*t+6*t*t),angle:Math.atan(slope),curvature:second/(1+slope*slope)**1.5}
}
export function driverSide(s){
  if(s.free){
    const p=s.player,e=nearest(p)
    return signOf(p,e)*((s.free.y-p.y)*e.dx-(s.free.x-p.x)*e.dy)
  }
  const side=lanes[laneOf(s)]
  if(s.wrong)return -side
  if(s.vehicle!==2)return s.pass?bikeSide(s.pass.progress):side
  return s.lateral?shiftPose(s.lateral,s.lane).side:side
}
// Sharp right turns need longer tangents to keep the outside track from
// folding back. On short links the two junctions must not overlap.
function available(e,n){
  const h=hold(n,e)
  return Math.min(h-.5,(e.length-1)*h/(e.holdA+e.holdB))
}
function turnSpan(e,n,out,angle){
  if(angle<=0)return curve
  const tangent=Math.max(lanes[1]+minRadius,lanes[2]+2.2)*Math.tan(angle/2)
  return clamp(tangent,curve,Math.min(available(e,n),available(out,n)))
}
// Commit before the earliest tangent on this approach. Changing the exit
// later could place the car halfway along a tighter arc in a single frame.
for(const n of nodes)for(const e of n.edges){
  const span=Math.max(...n.edges.map(out=>turnSpan(e,n,out,signedTurn(e,n,out))))
  if(n===e.a)e.commitA=span
  else e.commitB=span
}
export const commitAt=(e,n)=>n===e.a?e.commitA:e.commitB
export function makeTurn(e,n,out,side,exit=side){
  const angle=signedTurn(e,n,out),span=turnSpan(e,n,out,angle)
  const turn={node:n.id,from:e.id,to:out.id,side,exit,span,angle}
  // Intersect the two offset tangents. A positive turn goes to the right.
  if(side===exit&&Math.abs(angle)>.001){
    turn.radius=span/Math.tan(angle/2)-side
  }
  return turn
}
function crossing(turn,distance){
  const n=nodes[turn.node],a=roads[turn.from],b=roads[turn.to]
  const ai=-outgoing(a,n),bi=outgoing(b,n)
  const ax=a.dx*ai,ay=a.dy*ai,bx=b.dx*bi,by=b.dy*bi
  const span=turn.span??curve
  const startX=n.x-ax*span-ay*turn.side,startY=n.y-ay*span+ax*turn.side
  const t=clamp(.5+distance/(2*span),0,1),k=1-t
  const r=turn.radius
  if(r&&r*turn.angle>0){
    const a=turn.angle*t,s=Math.sin(a)*r,c=(1-Math.cos(a))*r
    return {x:startX+ax*s-ay*c,y:startY+ay*s+ax*c,angle:Math.atan2(ay,ax)+a,curvature:1/r}
  }
  // Lane transfers and saved curves from earlier versions use a cubic.
  const endX=n.x+bx*span-by*turn.exit,endY=n.y+by*span+bx*turn.exit
  const x=endX-startX,y=endY-startY
  const h=turn.from===turn.to?Math.max(3.5,Math.abs(turn.side)*1.4):clamp(Math.hypot(x,y)*.37,2.3,15)
  const m=t*t*(3-2*t),first=3*k*k*t*h,last=-3*k*t*t*h
  const dx=2*k*t*x+ax*h*k*(k-2*t)+bx*h*t*(t-2*k)
  const dy=2*k*t*y+ay*h*k*(k-2*t)+by*h*t*(t-2*k)
  const ddx=2*(k-t)*x+h*(ax*(6*t-4)+bx*(6*t-2))
  const ddy=2*(k-t)*y+h*(ay*(6*t-4)+by*(6*t-2))
  const curvature=(dx*ddy-dy*ddx)/(3*Math.max(.001,dx*dx+dy*dy)**1.5)
  // Magnitude of d(position)/d(graph distance) for a lane transfer.
  const pathScale=Math.max(.05,3*Math.hypot(dx,dy)/(2*span))
  return {x:startX+x*m+ax*first+bx*last,y:startY+y*m+ay*first+by*last,angle:Math.atan2(dy,dx),curvature,pathScale}
}
export function poseAt(e,dir,u,side,turn){
  if(turn){
    if(turn.from===e.id&&incoming(e,dir).id===turn.node&&u>=e.length-(turn.span??curve))return crossing(turn,u-e.length)
    if(turn.to===e.id&&u<=(turn.span??curve))return crossing(turn,u)
  }
  const p=pointAt(e,dir,u,side)
  p.angle=Math.atan2(dir*e.dy,dir*e.dx)
  return p
}
export function playerPose(s){
  if(s.free)return {...s.free,angle:s.player.angle}
  const e=nearest(s.player),dir=signOf(s.player,e)
  const p=poseAt(e,dir,forwardU(s.player,e,dir),driverSide(s),s.turn)
  if(s.lateral){
    const shift=shiftPose(s.lateral,s.lane)
    p.angle+=shift.angle
    p.curvature=shift.curvature
  }
  return p
}
export const npcPose=v=>poseAt(roads[v.edge],v.dir,v.u,lanes[v.lane],v.turn)
