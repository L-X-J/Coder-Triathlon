import {nearest,dist,police,clamp,roads} from './world.js'
import {placeVehicle} from './physics.js'
import {change,dispatch,roadCost,costName,releaseOrder} from './economy.js'

// Fixed Zhejiang penalties stay fixed. Prior tickets are reconciled separately.
// Only the helmet penalty has a range; the escalation within it is a game rule.
export const rules={
  red:['闯红灯',20,150,6,'红灯亮了要在停止线前停下，别抢那几秒。'],
  wrong:['逆向行驶',50,200,3,'顺着车流靠右走。路口绕一点，也比迎头撞上好。'],
  solid:['违反禁止标线（实线变道）',0,100,1,''],
  turn:['违反车道禁转标志',0,100,1,''],
  helmet:['没戴头盔',20,0,0,'戴上还得把带子扣紧。摔倒的时候，挂在车把上可护不住你。']
}
// Legacy unpaid records and new electronic tickets use one suspension path.
function deduct(s,points){
  if(!points||!s.license)return false
  s.license=clamp(s.license-points,0,12)
  if(s.license)return false
  s.study=0
  s.courseStart=null
  if(s.vehicle===2){
    if(s.job?.k===2){
      const cost=roadCost(2,s.job.distance||0,s.job.rate||s.config.rate)
      if(cost)change(s,{money:-cost,label:'停运前'+costName(s,2)})
      releaseOrder(s)
    }
    Object.assign(s,{vehicle:1,free:null,wrong:false,wrongMetres:0,redEntry:null,turn:null,lateral:null,pass:null,lane:1,finedNode:null})
    placeVehicle(s)
    dispatch(s)
  }
  return true
}
export function ticket(s,type,how,evidence){
  const car=s.vehicle===2
  if(s.stop||!rules[type]||(car?type==='helmet':!rules[type][1]))return
  const [label,bikeFine,autoFine,pts,lesson]=rules[type]
  const prior=s.tickets.filter(t=>t.type===type&&t.car===car&&s.day-t.day<180).length
  const fine=car?autoFine:type==='helmet'?[20,30,50][Math.min(2,prior)]:bikeFine
  const item={type,label,car,day:s.day,at:s.minute,road:nearest(s.player).name,how,
    fine,points:car?pts:0,paid:false,prior}
  if(car&&evidence){
    item.evidence=evidence.frames
    item.road=roads[evidence.edge].name
    item.at=evidence.frames[2].t/6
  }
  s.tickets.push(item)
  if(car){
    item.how='electronic'
    item.paid=true
    change(s,{money:-fine,label:'电子抓拍 · '+label})
    const locked=deduct(s,pts)
    return {text:label+' · 已扣 ¥'+fine+'，记 '+pts+' 分 · 剩 '+s.license+' 分',electronic:true,locked}
  }
  if(how==='camera')return {text:'收到抓拍通知：'+label+'。可在账本核对，收工前需处理。',camera:true}
  s.stop={step:0,lesson}
  return {text:'交警示意靠边'}
}
export function inspect(s,type,n,evidence){
  if(s.stop)return
  if(s.vehicle===2)return ticket(s,type,'electronic',evidence)
  const visible=n&&dist(s.player,n)<90&&police(n,s.day)
  const hidden=s.job ? .68 : .47
  if(visible||Math.random()<hidden)return ticket(s,type,visible?'patrol':'hidden')
  if(type!=='helmet'&&Math.random()<.28)return ticket(s,type,'camera')
}
export const unpaid=s=>s.tickets.filter(t=>!t.paid)
export function payTickets(s,onsite){
  const list=unpaid(s)
  if(!list.length)return
  const fine=list.reduce((v,t)=>v+t.fine,0)
  const points=list.reduce((v,t)=>v+t.points,0)
  change(s,{money:-fine,label:onsite?'现场处理违章':'处理抓拍记录',min:onsite?20:0})
  for(const item of list)item.paid=true
  const locked=deduct(s,points)
  if(onsite){
    s.helmet=true;s.wrong=false
    s.stop=null
  }
  return {fine,points,locked}
}
export function roadCheck(s,e,n,travel){
  if(travel<=0||s.stop)return
  s.ridden+=travel
  s.wrongMetres=s.wrong?s.wrongMetres+travel:0
  if(s.wrongMetres>=65){
    s.wrongMetres=-285
    const event=inspect(s,'wrong',n)
    if(event)return event
  }
  if(s.vehicle!==2&&!s.helmet&&s.ridden>=s.helmetAt){
    s.helmetAt=s.ridden+240+Math.random()*380
    return inspect(s,'helmet',n)
  }
}
export function stageText(s){
  const t=s.tickets.at(-1),n=unpaid(s).length-1
  const opening=t.how==='hidden'?'刚过路口，一位交警从路边停着的车后走了出来，朝你打手势。':'路口的交警朝你挥手，示意你靠边停好。'
  return [
    [opening,'“师傅，先停一下。看这段录像，'+t.road+'这辆车，当时是你'+(t.car?'开':'骑')+'的吧？”','没错，是我。'],
    ['“这次是'+t.label+'。'+(t.prior?'前面还有 '+t.prior+' 次同类记录。':'')+'你看清楚了，有什么情况可以说。”',s.stop.lesson,'我认错，这次是我没守规矩。'],
    ['“这次罚 '+t.fine+' 元'+(t.points?'，记 '+t.points+' 分':'')+'。'+(n?'之前还有 '+n+' 条抓拍没处理，核对一下。':'')+'”','核对记录后按决定书缴款。已缴过的不会再收。','我认罚，核对过了。'],
    ['“行，今天就讲到这儿。'+(t.car?'下个路口别着急。':'头盔扣紧，往右边走。')+'”','现场教育和处理共用掉 20 分钟，订单还在计时。','记住了，下次不再犯了。']
  ][s.stop.step]
}
