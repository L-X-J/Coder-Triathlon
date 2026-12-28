import {mustWait} from './signals.js'
import {dist,nearest,offset,along,roads} from './world.js'
import {rush} from './economy.js'
import {hold,incoming,outgoing,lanes,makeTurn,turnLane,signedTurn,curve,signOf,forwardU,npcPose} from './lanes.js'
import {driver,motor,contact,sweep,headway,cornerSpeed,planMotion,body,retreat} from './physics.js'

// The stream is part of the local save. A pause, reload or a menu does not
// roll new positions, change lights or clear a queue in front of the player.
function random(f){
  f.seed=(Math.imul(1664525,f.seed)+1013904223)>>>0
  return f.seed/4294967296
}
function exit(f,e,dir,lane){
  const n=incoming(e,dir)
  const choices=n.edges.filter(out=>out!==e)
  if(!choices.length)return e
  const legal=choices.filter(out=>lane===2||turnLane(e,n,out)<0||turnLane(e,n,out)===lane)
  const pool=legal.length?legal:choices
  const ahead=pool.find(out=>Math.abs(signedTurn(e,n,out))<.43)
  return ahead&&random(f)<.74?ahead:pool[Math.floor(random(f)*pool.length)]
}
export const busy=s=>rush(s.minute)||s.minute>=420&&s.minute<570
export const capacity=s=>(busy(s)?46:31)+(s.weather==='雨'?6:0)
function add(f,all,e,dir,u,lane,cruise){
  if(u<hold(incoming(e,-dir),e)+1||u>e.length-hold(incoming(e,dir),e)-1)return
  if(e.length<160&&all.some(b=>b.e===e&&b.dir===dir&&b.lane===lane))return
  const out=exit(f,e,dir,lane)
  const required=turnLane(e,incoming(e,dir),out)
  if(lane!==2&&required>=0)lane=required
  const max=cruise||(lane===2?4.5+random(f)*2.4:lane===0?11+random(f)*3.2:8.4+random(f)*4.6)
  const v={edge:e.id,dir,u,lane,id:f.nextId,max,v:max*.65,next:out.id,turn:null,braking:false}
  const a=motor(v)
  if(contact(a,all)||all.some(b=>b.e===e&&b.dir===dir&&b.lane===lane&&Math.abs(b.u-u)<25))return
  f.nextId++
  f.cars.push(v)
  all.push(a)
}
function fill(s,first){
  const f=s.flow,p=s.player,e=nearest(p),dir=signOf(p,e),u=forwardU(p,e,dir)
  if(!first)f.cars=f.cars.filter(v=>dist(npcPose(v),p)<1120)
  let count=capacity(s)
  if(f.cars.length>=count)return
  const all=[driver(s),...f.cars.map(motor)]
  if(first){
    // A slower delivery rider, taxis and morning commuters share the first road.
    for(const [delta,lane,v] of [[68,1,8.5],[110,0,11],[135,1,10],[170,2,5.7],[206,0,13],[263,1,9.6],[307,1,9.1]]){
      add(f,all,e,dir,u+delta,lane,v)
    }
    for(let i=70;i<330;i+=78)add(f,all,e,-dir,e.length-u-i,(i/78|0)%2)
  }
  const near=[]
  for(const edge of roads){
    if(edge.length<105||Math.abs(p.x-edge.a.x)>edge.length+930||Math.abs(p.y-edge.a.y)>edge.length+930)continue
    if(dist(along(edge,offset(p,edge)),p)<930)near.push(edge)
  }
  count=Math.min(count,Math.max(18,Math.ceil(near.reduce((sum,r)=>sum+r.length,0)/250)))
  for(let i=0;near.length&&f.cars.length<count&&i<210;i++){
    const edge=near[Math.floor(random(f)*near.length)]
    const dir=random(f)<.5?-1:1
    const u=49+random(f)*(edge.length-99)
    const range=dist(along(edge,dir===1?u:edge.length-u),p)
    if(range<(first?40:410)||range>990)continue
    const lane=random(f)<.2?2:random(f)<.55?1:0
    add(f,all,edge,dir,u,lane)
    if(f.cars.length<count&&random(f)<(busy(s)?.44:.14))add(f,all,edge,dir,u-29-random(f)*18,lane)
  }
}
export function ensureTraffic(s){
  if(!s.flow){
    s.flow={seed:(Math.random()*4294967296)>>>0,cars:[],nextId:1,refill:3}
    fill(s,true)
  }
}
export function validFlow(f){
  if(!f)return true
  if(!Number.isInteger(f.seed)||!Number.isInteger(f.nextId)||!Number.isFinite(f.refill)||
    !Array.isArray(f.cars)||f.cars.length>75)return false
  return f.cars.every(v=>{
    const e=roads[v.edge]
    return e&&[1,-1].includes(v.dir)&&[0,1,2].includes(v.lane)&&Number.isInteger(v.id)&&
      v.u>=0&&v.u<=e.length&&v.v>=0&&v.v<=16&&v.max>0&&v.max<=16&&
      incoming(e,v.dir).edges.includes(roads[v.next])&&validTurn(v.turn)
  })
}
export function validTurn(t){
  if(!t)return true
  const a=roads[t.from],b=roads[t.to]
  const n=a&&(a.a.id===t.node?a.a:a.b.id===t.node?a.b:null)
  return !!n&&n.edges.includes(b)&&Number.isFinite(t.side)&&Number.isFinite(t.exit)&&
    (t.span==null||Number.isFinite(t.span)&&t.span>0&&t.span<=99&&Number.isFinite(t.angle)&&
      (t.radius==null||Number.isFinite(t.radius)))
}
function advance(s,v,all,i,t,dt){
  const a=all[i],e=a.e,dir=v.dir,n=incoming(e,dir)
  const gap=e.length-a.u
  if(v.backing){
    const next=retreat(a,all,dt)
    if(next){
      v.u=next.u;v.turn=next.turn;v.v=0;v.braking=true
      next.next=v.next
      all[i]=next
      return
    }
    v.backing=false
  }
  let out=roads[v.next],limit=headway(a,all,out,t)
  // Three short links can form a full box, each vehicle waiting for the next
  // one to move. At the line take an open, permitted exit instead.
  if(v.wait>=9&&limit.reason==='queue'&&!limit.lead&&Math.abs(gap-hold(n,e))<1){
    for(const candidate of n.edges){
      if(candidate===e||candidate===out)continue
      const need=turnLane(e,n,candidate)
      if(v.lane!==2&&need>=0&&need!==v.lane)continue
      const possible=headway(a,all,candidate,t)
      if(possible.room<4)continue
      a.next=v.next=candidate.id
      out=candidate
      limit=possible
      break
    }
  }
  if(v.wait>2&&gap<hold(n,e)&&limit.lead?.turn?.node===n.id&&limit.lead.e!==e&&limit.room<.05){
    v.backing=true
  }
  const planned=v.turn||makeTurn(e,n,out,a.side)
  const max=Math.min(v.max*(s.weather==='雨'?.8:1),cornerSpeed(a,planned,s.weather==='雨'))
  const motion=planMotion(a,limit,dt,max,s.weather==='雨',planned)
  const turn=v.turn||(gap-motion.step<=planned.span?planned:null)
  let step=motion.step,hit=false
  if(step>0){
    const result=sweep(a,all,step,d=>body(e,dir,v.u+d,v.lane,a.side,turn,motion.v,v.id))
    step=result.step
    hit=!!result.hit
    // If a vehicle leaving the junction is wedged against this one,
    // make room on the approach. Never push it through a solid object.
    if(hit&&v.wait>2&&gap<hold(n,e)&&result.hit.u<(result.hit.turn?.span??curve)&&result.hit.turn?.node===n.id)v.backing=true
    v.u+=step
    all[i]=result.next
  }
  v.v=hit?0:motion.v
  v.wait=v.v<.2?(v.wait||0)+dt:0
  v.braking=motion.braking||hit
  if(v.u>=e.length-.00001){
    v.u=0;v.edge=out.id;v.dir=outgoing(out,n)
    v.next=exit(s.flow,out,v.dir,v.lane).id
    v.turn=turn
    all[i]=motor(v)
  }else{
    v.turn=turn&&turn.node!==n.id&&v.u>(turn.span??curve)?null:turn
    all[i].v=v.v
    all[i].next=v.next
  }
}
// Update sequentially so a vehicle that claims a junction this tick is seen
// by every conflicting stream before it crosses its own stop line.
export function tickTraffic(s,player,t,dt){
  const f=s.flow
  f.refill-=dt
  if(f.refill<=0){fill(s,false);f.refill=6}
  const all=[player,...f.cars.map(motor)]
  // The longest-standing lead car gets first chance at the next gap.
  // Front-to-back order prevents a permanently yielding minor road.
  const order=f.cars.map((v,i)=>i)
  order.sort((i,j)=>(f.cars[j].wait||0)-(f.cars[i].wait||0))
  const reserved=new Set()
  if(player.priority)reserved.add(incoming(player.e,player.dir))
  for(const i of order){
    if(!(f.cars[i].wait>10))break
    const a=all[i+1],n=incoming(a.e,a.dir)
    if(reserved.has(n)||Math.abs(a.e.length-a.u-hold(n,a.e))>.1)continue
    if(mustWait(n,a.e,roads[a.next],a.lane===2,t))continue
    if(headway(a,all,roads[a.next],t).reason==='queue')continue
    a.priority=true
    reserved.add(n)
  }
  for(const i of order)advance(s,f.cars[i],all,i+1,t,dt)
  return all
}
