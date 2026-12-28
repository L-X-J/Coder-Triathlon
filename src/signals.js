import {signaled,light,nodes} from './world.js'
import {turnLane} from './lanes.js'

// A reproducible distribution among signalised junctions, independent of
// the weather, date and save. Returning to the same corner keeps its arrow.
const arms=new Set(),arrows=new Set()
const key=(n,e)=>n.id*4096+e.id
for(const n of nodes){
  if(!signaled(n))continue
  const hash=Math.imul(n.id+57,0x9e3779b1)>>>0
  for(const e of n.edges){
    if(!n.edges.some(out=>out!==e&&turnLane(e,n,out)===1))continue
    arms.add(key(n,e))
    if(hash/4294967296<.22)arrows.add(key(n,e))
  }
}
export const canTurnRight=(n,e)=>arms.has(key(n,e))
export const hasArrow=(n,e)=>arrows.has(key(n,e))
export const rightOnRed=(n,e,out,bike)=>!!out&&turnLane(e,n,out)===1&&(bike||!hasArrow(n,e))
export const mustWait=(n,e,out,bike,t)=>signaled(n)&&light(n,t).h!==e.h&&!rightOnRed(n,e,out,bike)
