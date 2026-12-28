import {dist,length,nearest,nodes,other,route} from './world.js'
import {approach,curve,commitAt,driverSide,lanes,makeTurn,poseAt,forwardU,laneOf,link,outgoing,solidStart,turnLane} from './lanes.js'

// Pricing uses the unweighted street graph. Only assisted navigation trades
// extra metres for less time in slow or stopped traffic.
export function congestion(s){
  const delays=new Map()
  for(const car of s.flow?.cars||[]){
    if((s.vehicle===2)===(car.lane===2)||car.v>6)continue
    const key=car.dir*(car.edge+1)
    delays.set(key,(delays.get(key)||0)+(car.v<1?95:37))
  }
  return delays
}
export function planRoute(s,goal,keepDirection=false,closed=null){
  const p=s.player,{e,n,dir,distance:gap}=approach(s),destination=nearest(goal)
  const lane=laneOf(s)
  const committed=s.turn&&s.turn.node===n.id&&gap<=commitAt(e,n)
  const leaving=s.turn&&s.turn.node!==n.id&&e.length-gap<=(s.turn.span??curve)
  const fixed=keepDirection||committed||leaving
  const simple=route(p,goal)
  const restricted=lane!==2&&n.edges.length>=3&&(fixed||simple[1]===n)&&gap<=solidStart(e,n)+13
  if(e===destination&&!fixed)return simple.slice(1)
  const delays=congestion(s)
  if(!delays.size&&!fixed&&!restricted)return simple.slice(1)
  const cost=new Float64Array(nodes.length).fill(Infinity)
  const prev=new Int16Array(nodes.length).fill(-1),todo=[]
  const nextCost=(edge,d)=>Math.min(540,delays.get(d*(edge.id+1))||0)
  function visit(node,m,from=-1){
    if(m>=cost[node.id])return
    if(cost[node.id]===Infinity)todo.push(node)
    cost[node.id]=m
    prev[node.id]=from
  }
  let best=Infinity,last=null
  if(e===destination&&forwardU(goal,e,dir)>e.length-gap)return [goal]
  visit(n,gap+nextCost(e,dir)*gap/e.length)
  if(!fixed&&!restricted)visit(other(n,e),e.length-gap+75+nextCost(e,-dir)*(1-gap/e.length))
  while(todo.length){
    let at=0
    for(let i=1;i<todo.length;i++)if(cost[todo[i].id]<cost[todo[at].id])at=i
    const point=todo[at],base=cost[point.id]
    todo[at]=todo.at(-1);todo.pop()
    if(base>=best)break
    for(const edge of point.edges){
      if(edge===e&&prev[point.id]<0&&!(committed&&s.turn.to===e.id))continue
      if(point===n&&prev[n.id]<0){
        if(edge===closed)continue
        const need=turnLane(e,n,edge)
        if(committed?edge.id!==s.turn.to:restricted&&need>=0&&lane!==need)continue
      }
      const extra=nextCost(edge,outgoing(edge,point))
      const end=other(point,edge)
      if(edge===destination){
        const d=dist(goal,point),total=base+d+extra*d/edge.length
        if(total<best){best=total;last=point}
      }else visit(end,base+edge.length+extra,point.id)
    }
  }
  if(!last){
    if(closed)return null
    // A legal branch can be a cul-de-sac. A shortest path tree normally
    // excludes returning via the same node, so plan that manoeuvre explicitly.
    if(restricted||committed){
      let via=null
      for(const edge of n.edges){
        const need=turnLane(e,n,edge)
        if(committed?edge.id!==s.turn.to:need>=0&&need!==lane)continue
        const end=other(n,edge)
        const onward=route({x:end.x,y:end.y,edge:edge.id},goal).slice(1)
        const candidate=edge===destination?[n,goal]:[n,end,...onward]
        if(!via||length(candidate)<length(via))via=candidate
      }
      if(via)return via
    }
    return simple.slice(1)
  }
  const path=[goal]
  for(let q=last;q;q=nodes[prev[q.id]])path.push(q)
  return path.reverse()
}
// Manual drivers see a legal continuation if they miss the dashed section.
// Cache only the decision at this intersection, never the moving start point.
const previews=new WeakMap()
export function travelLine(s,d,goal){
  if(d?.auto&&d.path.length)return [s.player,...d.path]
  const direct=route(s.player,goal)
  if(s.vehicle!==2||s.wrong)return direct
  const {e,n,distance:gap}=approach(s)
  if(direct[1]!==n||gap>solidStart(e,n)+13)return direct
  const need=nextLane(s,direct)
  if(need<0||need===laneOf(s))return direct
  const last=previews.get(s),lane=laneOf(s),committed=s.turn?.to
  if(last&&last.e===e&&last.n===n&&last.goal===goal&&last.lane===lane&&last.committed===committed)
    return [s.player,...last.path]
  const path=planRoute(s,goal,true)
  previews.set(s,{e,n,goal,lane,committed,path})
  return [s.player,...path]
}
export function nextLane(s,line){
  const {e,n}=approach(s)
  const next=line[1]===n?link(n,line[2]):null
  return next?turnLane(e,n,next):s.job?.k===2&&line.length===2?1:-1
}

// A single offset guide is shared by WebGL and the lightweight canvas view.
// The turn control points are the same ones that move the vehicle bodies.
export function laneGuide(s,d,goal,range=1500){
  const line=travelLine(s,d,goal),points=[]
  let span=0,side=Math.abs(driverSide(s)),turn=s.turn
  for(let i=1;i<line.length&&span<range;i++){
    const a=line[i-1],b=line[i],length=dist(a,b)
    if(length<.001)continue
    const e=a.edges?link(a,b):nearest(a)
    if(!e)break
    const dir=(b.x-a.x)*e.dx+(b.y-a.y)*e.dy>0?1:-1
    const out=b.edges?link(b,line[i+1]):null
    const need=out&&s.vehicle===2?turnLane(e,b,out):-1
    const desired=!out&&s.job?.k===2?lanes[1]:need<0?side:lanes[need]
    const exit=line[i+1]
    const transfer=out&&s.job?.k===2&&exit===goal?1:out&&s.vehicle===2&&exit?.edges&&out.length<=curve+solidStart(out,exit)+28?
      turnLane(out,exit,link(exit,line[i+2])):-1
    const next=out?makeTurn(e,b,out,desired,transfer<0?desired:lanes[transfer]):null
    const start=forwardU(a,e,dir),count=Math.ceil(length/8)
    for(let j=i===1?0:1;j<=count;j++){
      const at=j/count*length
      const t=Math.min(1,at/Math.max(5,Math.min(35,length-curve)))
      const offset=side+(desired-side)*t
      points.push(poseAt(e,dir,start+at,offset,turn&&start+at<=(turn.span??curve)?turn:next))
    }
    span+=length
    turn=next;side=next?.exit??desired
  }
  return points
}
