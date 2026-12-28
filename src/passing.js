import {bikeSide,curve,hold,incoming,lanes,passingSide} from './lanes.js'
import {body,contact} from './physics.js'

// Passing is a lateral move within the cycle strip, never a lane exemption.
// Keep the same crossing, speed, right-of-way and collision rules throughout.
function roomToPass(a){
  return !a.turn&&a.side>0&&a.u>curve+5&&a.e.length-a.u>hold(incoming(a.e,a.dir),a.e)+32
}
function nearestAhead(a,all){
  let first
  for(const b of all){
    if(b.e!==a.e||b.dir!==a.dir||b.lane!==2||b.u<=a.u||b.u-a.u>48)continue
    if(!first||b.u<first.u)first=b
  }
  return first
}
function clearTrack(a,all,side){
  for(const b of all){
    if(!b.id||b.e!==a.e||b.dir!==a.dir)continue
    if(Math.abs(side-b.side)>a.width+b.width+.1)continue
    const delta=b.u-a.u
    const closing=delta<0?b.v-a.v:a.v-b.v
    if(Math.abs(delta)<a.half+b.half+2.5+Math.max(0,closing)*1.2)return false
  }
  return true
}
function start(s,a,all,first){
  if(!roomToPass(a)||!clearTrack(a,all,passingSide))return false
  s.pass={progress:0,at:s.ridden,target:first?.id??0,returning:false}
  return true
}
export function requestPass(s,all,back){
  const a=all[0]
  if(s.wrong)return '先回到右侧非机动车道。'
  if(back){
    if(!s.pass)return '已经靠右了。'
    if(!s.pass.progress){s.pass=null;return '已取消超车。'}
    s.pass.returning=true
    return clearTrack(a,all,lanes[2])?'正在靠右。':'旁边有车，拉开距离后自动靠右。'
  }
  if(s.pass)return '正在超车，拉开距离后会自动靠右。'
  if(!roomToPass(a))return '路口别抢，过了路口再超车。'
  return start(s,a,all,nearestAhead(a,all))?'从左侧超车，留意前方。':'左侧空间不够，等一等。'
}

export function passStep(s,a,all,dt,cruise){
  if(a.lane!==2||s.wrong||s.turn)return a
  if(!s.pass&&roomToPass(a)){
    const first=nearestAhead(a,all)
    if(first&&first.u-a.u<Math.max(22,a.v*2.6)&&first.v<cruise-.45&&
      (a.v>first.v+.2||first.u-a.u<16))start(s,a,all,first)
  }
  const p=s.pass
  if(!p)return a
  const focus=all.find(b=>b.id===p.target&&b.e===a.e&&b.dir===a.dir)
  const gap=a.e.length-a.u-hold(incoming(a.e,a.dir),a.e)
  if(gap<26||p.target&&(!focus||a.u-focus.u>12)||!p.target&&s.ridden-p.at>54||
    s.ridden-p.at>135&&(!focus||focus.u-a.u>14))p.returning=true
  const back=p.returning&&clearTrack(a,all,lanes[2])
  const q=Math.max(0,Math.min(1,p.progress+(back?-1:1)*dt/1.55))
  if(q===p.progress){
    if(!q)s.pass=null
    return a
  }
  // Sweep sideways even from rest. Tying lateral movement to forward speed
  // makes the first centimetre impossible when stopped at a rear wheel.
  const next=body(a.e,a.dir,a.u,2,bikeSide(q),null,a.v,0,s.vehicle===1)
  if(contact(next,all,a))return a
  p.progress=q
  if(!q)s.pass=null
  return next
}
