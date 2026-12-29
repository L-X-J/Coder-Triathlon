import {dist,signaled,light,nodes} from './world.js'
import {forwardU,lanes,outgoing,pointAt,roadHalf,signedTurn,stopLine,turnLane} from './lanes.js'

// Mirror the crosswalk across the junction, then snap to an actual curb.
// At narrow forks keep the target within one road width of the centre.
const curb=roadHalf+1.6
function farSidePost(n,e){
  const incoming=-outgoing(e,n),dx=e.dx*incoming,dy=e.dy*incoming
  const across=e.length+Math.min(stopLine(n,e)-7.5,roadHalf*2)
  const right=pointAt(e,incoming,across,curb),left=pointAt(e,incoming,across)
  let best,sign,distance=Infinity
  for(const out of n.edges){
    if(out===e)continue
    const dir=outgoing(out,n),alignment=dir*(out.dx*dx+out.dy*dy)
    for(const side of [-1,1]){
      // Extend the arm over the road, away from the buildings behind the curb.
      const fromRight=side*alignment>=0,target=fromRight?right:left
      let u=forwardU(target,out,dir)
      // At a skew corner, start the sidewalk where the two curb lines meet.
      for(const cross of n.edges)if(cross!==out){
        const turn=signedTurn(out,n,cross)
        u=Math.max(u,-side*curb*Math.tan(turn/2))
      }
      const p=pointAt(out,dir,u,side*curb),d=dist(target,p)
      if(d<distance){best=p;sign=fromRight?1:-1;distance=d}
    }
  }
  // Reach back over the approach lanes, leaving room for the widest arrow panel.
  const offset=(best.y-n.y)*dx-(best.x-n.x)*dy-lanes[1]
  const reach=sign*Math.max(7.5,sign*offset)
  return {x:best.x,y:best.y,angle:Math.atan2(dy,dx),reach}
}

// A reproducible distribution among signalised junctions, independent of
// the weather, date and save. Returning to the same corner keeps its arrow.
const posts=new Map(),arms=new Set(),arrows=new Set()
const key=(n,e)=>n.id*4096+e.id
for(const n of nodes){
  if(!signaled(n))continue
  const hash=Math.imul(n.id+57,0x9e3779b1)>>>0
  for(const e of n.edges){
    posts.set(key(n,e),farSidePost(n,e))
    if(!n.edges.some(out=>out!==e&&turnLane(e,n,out)===1))continue
    arms.add(key(n,e))
    if(hash/4294967296<.22)arrows.add(key(n,e))
  }
}
export const signalPost=(n,e)=>posts.get(key(n,e))
export const canTurnRight=(n,e)=>arms.has(key(n,e))
export const hasArrow=(n,e)=>arrows.has(key(n,e))
export const rightOnRed=(n,e,out,bike)=>!!out&&turnLane(e,n,out)===1&&(bike||!hasArrow(n,e))
export const mustWait=(n,e,out,bike,t)=>signaled(n)&&light(n,t).h!==e.h&&!rightOnRed(n,e,out,bike)
