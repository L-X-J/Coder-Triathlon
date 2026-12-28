import {along,clamp,nearest,nodes,offset,other,roads} from './world.js'

// The street meshes and vehicle models share a magnified cross-section for
// legibility on a phone. Longitudinal distances stay in street-graph metres.
// Both bicycle tracks fit between the painted shoulder and the kerb.
// The shop-side track is the default. The inner one is for passing only.
export const lanes=[4.85,13.9,24.05]
export const bikeCentre=22.2,passingSide=20.45
export const bikeSide=t=>lanes[2]+(passingSide-lanes[2])*t*t*(3-2*t)
export const divider=9.4,shoulder=18.5,roadHalf=26,stopAt=46,curve=33
export const incoming=(e,dir)=>dir===1?e.b:e.a
export const outgoing=(e,n)=>e.a===n?1:-1
export const signOf=(p,e)=>Math.cos(p.angle)*e.dx+Math.sin(p.angle)*e.dy>0?1:-1
export const laneOf=s=>s.vehicle===2?s.lane??1:2
export const forwardU=(p,e,dir)=>dir>0?offset(p,e):e.length-offset(p,e)
export const pointAt=(e,dir,u,side=0)=>along(e,dir>0?u:e.length-u,dir*side)
export const solidStart=(e,n)=>Math.max(n?hold(n,e)+3:46,Math.min(96,e.length-66))
export const inSolid=(e,n,gap)=>n.edges.length>=3&&gap>=hold(n,e)-8&&gap<=solidStart(e,n)
// Acute slip roads need an earlier holding line. At a very narrow fork
// the two branches are separated past the shared conflict area.
for(const n of nodes){
  n.hold=stopAt
  for(const e of n.edges){
    let limit=stopAt
    for(const b of n.edges)if(e!==b){
      const cosine=(e.dx*b.dx+e.dy*b.dy)*outgoing(e,n)*outgoing(b,n)
      if(cosine>.31)limit=Math.max(limit,14+26*Math.sqrt((1+cosine)/Math.max(.01,1-cosine)))
    }
    const line=Math.min(99,Math.round(limit),e.length-47)
    n.hold=Math.max(n.hold,line)
    if(n===e.a)e.holdA=line
    else e.holdB=line
  }
}
export const hold=(n,e)=>n===e.a?e.holdA:e.holdB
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
export function driverSide(s){
  const side=lanes[laneOf(s)],l=s.lateral
  if(s.wrong)return -side
  if(s.vehicle!==2)return s.pass?bikeSide(s.pass.progress):side
  if(!l)return side
  const t=l.progress
  return lanes[l.from]+(side-lanes[l.from])*t*t*(3-2*t)
}
// Keep the simulation serializable. For a turn only the two links, node and
// entry/exit offsets are needed to reconstruct a tangent-continuous curve.
export function makeTurn(e,n,out,side,exit=side){
  return {node:n.id,from:e.id,to:out.id,side,exit}
}
function crossing(turn,distance){
  const n=nodes[turn.node],a=roads[turn.from],b=roads[turn.to]
  const ai=-outgoing(a,n),bi=outgoing(b,n)
  const ax=a.dx*ai,ay=a.dy*ai,bx=b.dx*bi,by=b.dy*bi
  const startX=n.x-ax*curve-ay*turn.side,startY=n.y-ay*curve+ax*turn.side
  const endX=n.x+bx*curve-by*turn.exit,endY=n.y+by*curve+bx*turn.exit
  const x=endX-startX,y=endY-startY
  const h=turn.from===turn.to?Math.max(9,Math.abs(turn.side)*1.4):clamp(Math.hypot(x,y)*.37,6,35)
  const t=clamp(.5+distance/(2*curve),0,1),k=1-t
  const m=t*t*(3-2*t),first=3*k*k*t*h,last=-3*k*t*t*h
  const dx=2*k*t*x+ax*h*k*(k-2*t)+bx*h*t*(t-2*k)
  const dy=2*k*t*y+ay*h*k*(k-2*t)+by*h*t*(t-2*k)
  return {x:startX+x*m+ax*first+bx*last,y:startY+y*m+ay*first+by*last,angle:Math.atan2(dy,dx)}
}
export function poseAt(e,dir,u,side,turn){
  if(turn){
    if(turn.from===e.id&&u>=e.length-curve)return crossing(turn,u-e.length)
    if(turn.to===e.id&&u<=curve)return crossing(turn,u)
  }
  const p=pointAt(e,dir,u,side)
  p.angle=Math.atan2(dir*e.dy,dir*e.dx)
  return p
}
export function playerPose(s){
  const e=nearest(s.player),dir=signOf(s.player,e)
  return poseAt(e,dir,forwardU(s.player,e,dir),driverSide(s),s.turn)
}
export const npcPose=v=>poseAt(roads[v.edge],v.dir,v.u,lanes[v.lane],v.turn)
