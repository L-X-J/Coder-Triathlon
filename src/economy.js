import {cents,rideQuote,choosePlan,serviceCost,fareDetails} from './fares.js'
import {rates,rateDefault,trikeSpeed,needsRent,carOnline,carBody,assistCost,smartCharge,hasOffer,newMarket,matchRide,rentalOffer,isPeak,introRide} from './fleet.js'
import {startFood,currentMeal,rememberOffer,varied,propose,choosePlan as chooseFoodPlan} from './delivery.js'
import {labour,effort,canEat,dishes} from './shift.js'
import {startParcels,returns,parcelStatus} from './parcels.js'
import {rollIncident} from './incidents.js'
import {placeVehicle} from './physics.js'
import {startDrivingDay,nextEnergy} from './licence.js'
import {eveningStory} from './family.js'
import {places,place,home,destinations,distance,choose,clamp,spawn,dist,restaurants,customers} from './world.js'

export const modes=[
  {name:'缓冲',rate:1.22,time:1.45,cost:.83,desc:'报酬多 22%，时限宽松，体力消耗低。适合先熟悉城市。'},
  {name:'现实',rate:1,time:1,cost:1,desc:'正常计价。午晚高峰多跑几单，给还款日留点余地。'},
  {name:'极限',rate:.92,time:.83,cost:1.17,desc:'报酬少 8%，时限收紧，更容易疲惫。需要规划路线。'}
]
export const jobNames=['送外卖','送快递','跑网约车']
export const jobIcons=['meal','box','car']
export const pickup=['取餐','装车','接乘客']
export const delivery=['送餐','派件','送乘客']
export const costName=(s,k)=>k===2&&!['electric','crossover'].includes(carBody(s))?'油费与折旧':'充电与折旧'
export const roadCost=(k,metres,rate)=>cents(metres*[.000024,.000036,.00035][k]*rate)
export const fmt=m=>m.toLocaleString('zh-CN',{maximumFractionDigits:2})
export const cash=m=>(m<0?'−':'')+'¥'+fmt(Math.abs(m))
export const time=m=>[Math.floor(m/60)%24,Math.floor(m%60)].map(n=>String(n).padStart(2,'0')).join(':')
export const rush=m=>m>=660&&m<810||m>=1020&&m<1200
export const monthDay=s=>(s.day-1)%30+1
export const fixed=c=>c.mortgage+c.car+c.living
export const daily=c=>Math.ceil(fixed(c)/30)
export const gain=s=>s.income-s.out
export const tier=s=>s.score>=90?'优选':s.score>=70?'普通':'观察期'
export const GOAL=30
export const HOURS=22*60
export function bill(s){
  const {mortgage,car,living}=s.config,d=monthDay(s)
  const spend=Math.floor(living*d/30)-Math.floor(living*(d-1)/30)
  return {spend,mortgage:d===10?mortgage:0,car:d===20?car:0,
    total:spend+(d===10?mortgage:0)+(d===20?car:0)}
}
export function future(s){
  const d=monthDay(s)
  const a=[[10,'房贷',s.config.mortgage],[20,'车贷',s.config.car]].filter(x=>x[2])
  const b=a.find(x=>x[0]>=d)||a[0]
  if(!b)return '本月无贷款'
  const left=(b[0]-d+30)%30
  return (left?left+' 天后':'今晚')+'扣'+b[1]+' '+cash(b[2])
}
export function fresh(config){
  const s={config:{rate:rateDefault,noCar:false,...config},version:4,
    leases:{},hail:newMarket(480),fatigue:0,lastMeal:480,lastIncident:[-1,-1,-1],courseStart:null,lane:1,crashes:0,tickets:[],redEntry:null,stop:null,helmet:true,helmetAt:100,wrong:false,ridden:0,wrongMetres:0,lastStory:[-1,-1,-1],study:0,day:1,minute:480,player:spawn(),balance:config.money,energy:100,
    score:90,license:12,family:75,apps:0,skills:[0,0,0],weather:'晴',vehicle:1,income:0,out:0,
    done:0,total:0,traffic:0,log:[],orders:[],job:null,waypoint:null,code:false,meals:0,breaks:0,applied:false,
    visit:[],offer:false,history:[],ended:null,known:[],interval:0,cycle:0,events:[0,0,0],record:null}
  dispatch(s)
  return s
}
export function change(s,a){
  s.score=clamp(s.score+(a.score||0),0,100)
  s.energy=clamp(s.energy+(a.energy||0),0,100)
  s.family=clamp(s.family+(a.family||0),0,100)
  if(s.job&&a.min&&!a.rest)labour(s,a.min,modes[s.config.level].cost)
  s.minute+=a.min||0
  if(a.money){
    s.balance=cents(s.balance+a.money)
    if(a.money>0)s.income=cents(s.income+a.money)
    else s.out=cents(s.out-a.money)
    s.log.push({time:time(s.minute),name:a.label,amount:a.money})
  }
}
// Prices are RMB before time compression. The contract locks both the rate and
// all route distances when dispatched. Fines and household bills stay nominal.
export function quote(k,metres,count,peak,rain,level,score,rate,plan=1){
  const km=metres/1000
  const base=k===0?5.4+Math.max(0,km-2)*1.25:1
  const subsidy=(peak&&k!==1?1.2:0)+(rain?1:0)
  const quality=score<70?.93:1
  if(k===2)return rideQuote(metres,plan,subsidy,quality*modes[level].rate,rate)
  const real=Math.round((base*count+subsidy)*10)/10
  const price=Math.round(real*quality*modes[level].rate*10)/10
  return {base:Math.round(base*10)/10,price,rate,subsidy,real,fee:Math.round(price*rate*100)/100}
}
function pickNear(list,origin,min,max){
  const sorted=list.map(p=>[p,distance(p,origin)]).sort((a,b)=>a[1]-b[1])
  const range=sorted.filter(([,d])=>d>=min&&d<=max)
  return (choose(range.length?range:sorted.slice(0,2)))[0]
}
// An offer can stay on the phone while the driver is cruising. Update only
// the approach distance and operating costs when they open the order card.
function refreshApproach(s,o){
  o.km=o.loaded+distance(s.player,places[o.points[0]])
  o.baseCost=roadCost(o.k,o.km,o.rate)
  return o
}
export function refreshApproaches(s){
  if(!s.job)for(const o of s.orders)refreshApproach(s,o)
}
export function dispatch(s,nearby=null,newRide=false){
  const intro=!nearby&&introRide(s)&&dist(s.player,home)<182
  const mode=modes[s.config.level],rain=s.weather==='雨'
  s.orders=jobNames.map((_,k)=>{
    if(k===2&&!newRide&&s.orders[2]&&s.hail.until>s.minute){
      return refreshApproach(s,s.orders[2])
    }
    const from=k===0?restaurants:places.filter(p=>k===1?p.kind==='depot':['metro','office','flat','sight','home'].includes(p.kind))
    const local=nearby&&(nearby.kind==='food'?0:nearby.kind==='depot'?1:2)===k
    const guided=intro&&(k!==0||!s.orders[0])
    const start=local?nearby:guided?place(['南山茶社','凤起驿站','柳浪闻莺'][k]):k===0?
      varied(s,from,s.player,0,2250,0):pickNear(from,s.player,0,k===2?1750:2550)
    const dest=k===2?places.filter(p=>p!==start&&p.kind!=='food'&&p.kind!=='depot'):customers
    const end=guided?place(['鼓楼人家','潮鸣苑','大金球'][k]):k===0?
      varied(s,dest,start,780,3500,1):pickNear(dest,start,k===2?2700:700,k===2?7600:3500)
    if(!k)rememberOffer(s,start,end)
    const points=[start.id,end.id]
    if(k===1)points.push(pickNear(dest.filter(p=>p!==end),end,300,2000).id)
    const loaded=points.slice(1).reduce((d,id,i)=>d+distance(places[points[i]],places[id]),0)
    const metres=loaded+distance(s.player,start)
    const batch=k===1?5+Math.floor(Math.random()*5):1
    const peak=k===2?isPeak(s.minute):rush(s.minute)
    const pricing=quote(k,loaded,batch,peak,rain,s.config.level,s.score,s.config.rate,k===2?choosePlan(intro,peak):1)
    const baseCost=roadCost(k,metres,s.config.rate)
    const cruise=k===2?52:k===1?trikeSpeed:25
    const travel=metres*.06/cruise*(rain?1.4:1.22)*(k===2?(peak?1.45:1.26):1.15)
    const minutes=Math.ceil((travel+[15,25,10][k])*mode.time)+(guided?6:0)
    const work=effort(k,travel+[9,17,5][k],mode.cost)
    return {k,local:!!local,points,batch,...pricing,loaded,baseCost,minutes,work,serial:1000+Math.floor(Math.random()*9000),km:metres}
  })
  s.interval=s.minute+12
  s.dispatchOrigin={...s.player}
}
export function available(s,k){
  return !!s.orders[k]&&!s.job&&!s.stop&&!s.summary&&!s.ended&&s.minute<HOURS&&!needsRent(s,k)&&
    (k!==2||hasOffer(s))&&s.energy>=s.orders[k].work
}
export function accept(s,k){
  if(!available(s,k))return false
  const o=s.orders[k]
  // All random outcomes are rolled once and persisted, including unfinished encounters.
  let scenario=Math.floor(Math.random()*6)
  if(s.lastStory[k]===scenario)scenario=(scenario+1+Math.floor(Math.random()*5))%6
  s.lastStory[k]=scenario
  refreshApproach(s,o)
  s.firstRental=null
  s.job={...o,spent:0,saved:0,assisted:false,cruise:false,points:[...o.points],step:0,deadline:s.minute+o.minutes,tip:0,stage:'drive',distance:0,
    roll:Math.random(),scenario,
    incident:-1,incidentAt:.22+Math.random()*.47,
    customer:Math.random()<.72,extraTime:Math.floor(Math.random()*4)}
  if(k===0)startFood(s)
  if(k===1){
    startParcels(s.job)
    s.job.dispatchScore=s.score
  }
  s.job.incident=rollIncident(s,k)
  s.waypoint=null
  switchVehicle(s,k)
  s.hail=newMarket(s.minute)
  s.events[k]++
  s.cycle++
  return true
}

function switchVehicle(s,k){
  if(s.vehicle===k)return
  Object.assign(s,{vehicle:k,free:null,redEntry:null,wrong:false,wrongMetres:0,lane:1,lateral:null,pass:null,turn:null,finedNode:null,contact:null})
  placeVehicle(s)
}
export function chooseVehicle(s,k){
  if(![0,1,2].includes(k)||s.job||s.summary||s.ended||s.stop||needsRent(s,k)||k===2&&!s.license)return false
  if(s.vehicle!==k){
    s.firstRental=null
    switchVehicle(s,k)
    s.hail=newMarket(s.minute)
  }
  return true
}
export function rent(s,k,plan){
  const model=rentalOffer(s,k,plan)
  if(!model||s.balance<model.rent)return false
  s.leases[k]={plan,start:s.day}
  change(s,{money:-model.rent,label:model.name+' · 30 天租金'})
  chooseVehicle(s,k)
  return true
}
export function releaseOrder(s){
  if(s.job?.food){
    const j=s.job
    const unpaid=cents(roadCost(0,j.distance,j.rate)-posted(j,'cost'))
    if(unpaid>0)change(s,{money:-unpaid,label:'撤单前'+costName(s,0)})
  }
  clearOrder(s)
}
function clearOrder(s){
  s.job=null
  if(needsRent(s,s.vehicle))switchVehicle(s,1)
  s.hail=newMarket(s.minute)
}
export function setRate(s,rate){
  if(!rates.includes(rate)||s.config.rate===rate)return false
  s.config.rate=rate
  // Current orders (including add-ons) have their own immutable rate.
  for(const o of s.orders){
    o.rate=rate
    o.fee=cents(o.price*rate)
    o.baseCost=roadCost(o.k,o.km,rate)
  }
  return true
}
export function eat(s,i){
  const dish=dishes[i]
  if(!canEat(s,dish))return false
  const before=s.energy
  change(s,{min:dish.min,money:-dish.price,energy:dish.energy,label:dish.name,rest:true})
  s.meals++
  s.lastMeal=s.minute
  if(!s.job)dispatch(s)
  return s.energy-before
}
// Track unpaid cruising separately from driving to a confirmed pickup. Roll
// up small distance charges so a long cruise remains a single ledger line.
export function updateShift(s,seconds,metres,auto){
  const min=seconds/60
  if(s.job||metres>0){
    if(s.job&&auto&&metres>0){
      s.job.assisted=true
      for(const meal of s.job.food||[])if(!meal.receipt)meal.assisted=true
    }
    labour(s,min,modes[s.config.level].cost,auto)
  }
  s.minute+=min
  if(!carOnline(s))return
  const h=s.hail
  if(metres>0){
    if(s.minute>=h.until)h.moved+=metres
    h.empty+=metres*s.config.rate
    const cost=roadCost(2,h.empty,1)
    if(cost!==h.cost){
      const a=s.log.at(-1),delta=cents(h.cost-cost)
      h.cost=cost
      change(s,{money:delta,label:'巡游空驶'})
      if(a?.name==='巡游空驶'){
        a.amount=cents(a.amount+delta)
        a.time=s.log.pop().time
      }
    }
  }
  if(matchRide(s)){
    dispatch(s,null,true)
    return true
  }
}

export function destination(s){
  const j=s.job
  return j?places[j.points[j.step]]:s.waypoint!==null?destinations[s.waypoint]:null
}
export const offerDelivery=s=>propose(s,quote,modes[s.config.level],rush(s.minute))
export const decideDelivery=(s,index)=>chooseFoodPlan(s,index,roadCost)
const posted=(j,key)=>cents(j.food.reduce((sum,o)=>sum+(o.receipt?.[key]||0),0))
function timing(minute,order){
  const late=Math.ceil(Math.max(0,minute-order.deadline))
  const loss=late?Math.min(Math.floor(order.fee*.65),Math.ceil(late*.9)+2):0
  return {late,loss,score:late?-(late>10?5:2):2,earn:cents(Math.max(0,order.fee+order.tip-loss))}
}
// Credit a customer's delivery immediately. A later delay, cancellation or
// reload must not charge that customer a second time or undo money received.
export function handOver(s){
  const j=s.job,o=currentMeal(j)
  if(!o?.picked||o.receipt)return
  const final=j.step===j.points.length-1
  const {late,loss,score,earn}=timing(s.minute,o)
  const travelled=final?Math.max(j.km,j.distance):j.distance
  const cost=cents(roadCost(0,travelled,j.rate)-posted(j,'cost'))
  const assist=o.assisted?smartCharge(o.fee):0
  const net=cents(earn-cost-assist)
  o.receipt={at:s.minute,late,loss,score,earn,cost,assist,net}
  change(s,{score,money:earn,label:'外卖送达 · '+o.serial})
  if(assist)change(s,{money:-assist,label:'L2.9智驾服务费'})
  if(cost)change(s,{money:-cost,label:costName(s,0)})
  s.done++;s.total++;s.skills[0]++
  if(!final)return o.receipt
  const result={k:0,distance:j.distance,fee:j.fee,tip:j.tip,work:j.spent,saved:j.saved,
    late:Math.max(...j.food.map(a=>a.receipt.late)),food:j.food}
  for(const key of ['net','earn','score','loss','cost','assist'])result[key]=posted(j,key)
  clearOrder(s)
  dispatch(s)
  s.record=result
  return o.receipt
}
// Keep the accepted multiplier, subsidy and quality tier when an exception
// reduces the payable piece count. Return travel still costs time and mileage.
export function handleParcel(s,a){
  const j=s.job
  if(a.reverse){
    j.points.splice(1,2,j.points[2],j.points[1])
    j.parcels.reverse()
    const [depot,first,last]=j.points.map(id=>places[id])
    const approach=j.km-j.loaded
    j.loaded=distance(depot,first)+distance(first,last)
    j.km=approach+j.loaded
    j.baseCost=roadCost(1,j.km,j.rate)
  }
  if(!a.outcome)return
  j.parcels[j.step-1].outcome=a.outcome
  const back=returns(j).length
  if(back&&j.points.length===3){
    j.points.push(j.points[0])
    const leg=distance(places[j.points[2]],places[j.points[0]])
    j.km+=leg
    j.baseCost=roadCost(1,j.km,j.rate)
    j.returnMinutes=Math.ceil(leg*.06/trikeSpeed*(s.weather==='雨'?1.6:1.4))+2
  }
  if(back){
    Object.assign(j,quote(1,j.loaded,j.batch-back,false,!!j.subsidy,s.config.level,j.dispatchScore,j.rate))
    if(j.step===2)j.deadline+=j.returnMinutes
  }
}
export function settle(s){
  const j=s.job
  const {late,loss,score,earn}=timing(s.minute,j)
  const extra=roadCost(j.k,Math.max(0,j.distance-j.km),j.rate||s.config.rate)
  const cost=cents(j.baseCost+extra)
  const commission=serviceCost(j)
  const assist=j.assisted?assistCost(j):0
  change(s,{score,money:cents(earn+commission),label:jobNames[j.k]+'结算'})
  if(commission)change(s,{money:-commission,label:'平台服务费'})
  if(assist)change(s,{money:-assist,label:'L2.9智驾服务费'})
  change(s,{money:-cost,label:costName(s,j.k)})
  s.done++;s.total++;s.skills[j.k]++
  const result={k:j.k,...fareDetails(j),distance:j.distance,late,loss,cost,earn,fee:j.fee,tip:j.tip,work:j.spent||0,saved:j.saved||0,assist,score,net:cents(earn-cost-assist)}
  if(j.parcels)result.parcelStatus=parcelStatus(j)
  clearOrder(s)
  dispatch(s)
  s.record=result
  return result
}
export function familiar(s,k){
  // A repeat block stands for an hour and a half of work on a known route.
  const rain=s.weather==='雨'
  const loaded=[1900,3600,5500][k]
  const peak=k===2?isPeak(s.minute):rush(s.minute)
  const trips=k!==2||peak?3:2
  const per=quote(k,loaded,k===1?6:1,peak,rain,s.config.level,s.score,s.config.rate,k===2?s.orders[2].fare?.plan:1)
  const cost=roadCost(k,(loaded+750)*trips,s.config.rate)
  const amount=cents(per.fee*trips-cost)
  const work=labour({...s,job:null},90,modes[s.config.level].cost,false,k)
  return {amount,work,trips,min:90,price:per.price,cost,commission:cents(serviceCost(per)*trips)}
}
export function repeatJobs(s,k){
  if(!Number.isInteger(k)||k<0||k>2||s.job||s.stop||s.ended||s.summary||s.skills[k]<3||needsRent(s,k)||k===2&&!hasOffer(s))return
  const a=familiar(s,k)
  if(s.energy<a.work||s.minute+a.min>HOURS)return
  s.done+=a.trips;s.total+=a.trips;s.cycle++
  switchVehicle(s,k)
  s.waypoint=null
  labour(s,a.min,modes[s.config.level].cost,false,k)
  change(s,{min:a.min,money:cents(a.amount+a.commission),label:jobNames[k]+'熟线'})
  if(a.commission)change(s,{money:-a.commission,label:'熟线平台服务费'})
  s.hail=newMarket(s.minute)
  dispatch(s)
  return a
}
export function closeDay(s,choice=0){
  const b=bill(s)
  const {family,energy,balance,extra,name}=forecast(s,choice)
  s.balance=Math.round(balance*100)/100
  const result={day:s.day,balance:s.balance,net:gain(s)+extra-b.total,extra,name,energy,done:s.done,income:s.income,out:s.out,b,family}
  s.history.unshift(result);s.history=s.history.slice(0,30)
  if(s.origin&&s.day===3)s.origin.confided=choice===0
  change(s,{family})
  if(s.balance<0)s.ended='debt'
  else if(s.family<=0)s.ended='burnout'
  else if(s.day%GOAL===0)s.ended='month'
  s.summary=result
  s.job=null;s.waypoint=null
}
export function nextDay(s){
  const energy=s.summary?.energy??nextEnergy(s,100)
  Object.assign(s,{day:s.day+1,minute:480,income:0,out:0,log:[],done:0,record:null,summary:null,
    weather:choose(['晴','晴','阴','雨','雨']),meals:0,breaks:0,applied:false,visit:[],ended:null,
    player:spawn(),vehicle:1,free:null,hail:newMarket(480),firstRental:null,lastMeal:480,fatigue:0,energy,wrong:false,wrongMetres:0,redEntry:null,lane:1,lateral:null,pass:null,turn:null,
    flow:null,finedNode:null,contact:null})
  startDrivingDay(s)
  dispatch(s)
}

// Household choices are previewed before settlement. They only take effect when the player confirms.
const familyEvents=[
  ['女儿的科学展','女儿想做一台会亮灯的小车，明天要带去学校。',
    ['陪她用旧键盘改装',0,7,12],['买一套现成材料',-68,3,0]],
  ['临时的外包','老同事的系统凌晨要上线，请你帮忙看一次日志。',
    ['关掉电脑，陪妻子看电影',0,6,0],['熬夜处理故障',130,-6,25]],
  ['结婚纪念日','妻子翻出十年前的合照。那时你们还挤在城西的单间里。',
    ['下厨做当年的葱油面',-16,5,6],['订一桌她喜欢的杭帮菜',-156,12,0]],
  ['旧电脑的风扇','家里唯一的电脑吵得像直升机，女儿还得用它上网课。',
    ['自己拆机清灰',-8,2,15],['请师傅上门维修',-85,3,0]],
  ['前同事的电话','他新开的面馆需要一个点单页面，问你能否连夜做出来。',
    ['婉拒，早点睡',0,3,0],['接下这笔小活',185,-5,32]],
  ['周末家长会','女儿的班级要做一本家庭职业图册，她问你现在的工作该怎么画。',
    ['一起画今天跑过的街道',0,8,10],['找出旧工牌，讲以前的故事',0,2,0]],
  ['换季的雨衣','妻子发现你的雨衣背后破了个洞，冬天快到了。',
    ['一起缝补一下',-5,3,6],['买件加厚的新雨衣',-79,6,0]],
  ['临时照看','妻子明早要提早出门，女儿的早饭还没人准备。',
    ['早点起床做早饭',0,6,9],['提前订好早餐',-28,2,0]],
  ['最后一班车','老同事赶不上末班地铁，想请你去接一趟。',
    ['帮他叫辆车',-34,2,0],['自己绕路过去',38,-3,16]],
  ['一张全家福','女儿把画了一整月的全家福送给你，画里三个人都在西湖边。',
    ['一起装进相框',-35,9,0],['在冰箱上贴好',0,4,0]]
]
export const evening=s=>s.origin?eveningStory(s):s.day%3===0?familyEvents[(s.day/3-1)%familyEvents.length]:null
export function forecast(s,choice=0){
  const event=evening(s)
  const [name,extra,love,tired]=event?event[choice+2]:['',0,0,0]
  const family=(s.minute<=1140?6:s.minute>=1260?-7:-2)+love
  const energy=nextEnergy(s,(s.minute>=1260?85:100)-tired)
  return {name,extra,family,energy,balance:s.balance+extra-bill(s).total}
}
