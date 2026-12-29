import {light,signaled,nodes,roads} from './world.js'
import {outgoing,stopLine} from './lanes.js'
import {canTurnRight,hasArrow,rightOnRed} from './signals.js'

// Project both bumpers and the outer corners onto the original approach,
// even after the centre of the vehicle has joined the outgoing road.
function frame(a,n,e,t){
  const dir=-outgoing(e,n)
  const x=a.x-n.x,y=a.y-n.y,dx=dir*e.dx,dy=dir*e.dy
  const cos=a.dx*dx+a.dy*dy,sin=a.dy*dx-a.dx*dy
  const reach=a.half*Math.abs(cos)+a.width*Math.abs(sin)
  const u=x*dx+y*dy+stopLine(n,e)
  return {t,u,side:y*dx-x*dy,angle:Math.atan2(sin,cos),front:u+reach,rear:u-reach}
}
export function lineDistance(a,n){
  return -frame(a,n,a.e,0).front
}
function interpolate(a,b,t){
  const q=(t-a.t)/(b.t-a.t)
  const f={t}
  for(const k of ['u','side','angle','front','rear'])f[k]=a[k]+(b[k]-a[k])*q
  return f
}
export const validFrame=f=>f&&[f.t,f.u,f.side,f.angle,f.front,f.rear].every(Number.isFinite)
export function validEntry(r){
  return nodes[r.node]?.edges.includes(roads[r.edge])&&Number.isFinite(r.until)&&
    Array.isArray(r.frames)&&r.frames.length>=1&&r.frames.length<=3&&
    r.frames.every(f=>validFrame(f)&&f.t<r.until)
}
// Keep all three observations in one red phase. A parked vehicle can skip
// entire cycles between calls, including while the tab is in the background.
export function observeRed(s,a,b,n,out,t,dt){
  let r=s.redEntry,e=a.e
  if(r&&a.turn?.node===r.node&&a.turn.from===r.edge){
    n=nodes[r.node];e=roads[r.edge];out=roads[a.turn.to]
  }
  if(r&&(r.edge!==e.id||r.node!==n.id||r.frames.length<3&&t>=r.until))r=s.redEntry=null
  if(!signaled(n)||!r&&e.length-b.u>stopLine(n,e)+10)return
  const end=t+dt/10
  const before=frame(a,n,e,t),after=frame(b,n,e,end)
  if(!r&&before.front<=0&&after.front>0){
    const at=t+(end-t)*(-before.front)/(after.front-before.front)
    const phase=light(n,at)
    if(phase.h===e.h)return
    const start=at+phase.left-4.5
    if(start>=at)return
    const first=start<=t?before:interpolate(before,after,start)
    r=s.redEntry={edge:e.id,node:n.id,until:at+phase.left,frames:[first]}
  }
  if(!r)return
  const frames=r.frames
  if(frames.length<3){
    const last=end<r.until?after:interpolate(before,after,Math.max(t,r.until-1e-9))
    if(frames.length===1&&last.rear>0){
      // Sample just after the rear clears rather than at the next display frame.
      const fraction=(.001-before.rear)/(last.rear-before.rear)
      frames.push(before.rear<=0&&fraction<1?interpolate(before,last,t+(last.t-t)*fraction):last)
    }else if(frames.length===2&&last.rear>0){
      // "Noticeable displacement" is qualitative. Use a quarter body length
      // along the direction of travel to exclude jitter and sideways movement.
      const f=frames[1]
      if((last.u-f.u)*Math.cos(f.angle)+(last.side-f.side)*Math.sin(f.angle)>=a.half*.5)frames.push(last)
    }
    if(frames.length<3){
      if(end>=r.until)s.redEntry=null
      return
    }
  }
  // An early steering input isn't proof of which exit was actually taken.
  const bike=s.vehicle!==2
  if(!(s.free?out:b.turn)&&canTurnRight(n,e)&&(bike||!hasArrow(n,e)))return
  s.redEntry=null
  if(!rightOnRed(n,e,out,bike))return r
}
