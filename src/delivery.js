import {places,restaurants,customers,dist,distance,choose,clamp} from './world.js'
import {cents} from './fares.js'
import {isPeak} from './fleet.js'

// Each meal keeps its own clock and receipt. The flat points array still
// drives the navigator. The same counter can hand out two bags in one visit.
export const currentMeal=j=>j?.food?.find(o=>!o.receipt&&(o.picked?o.to:o.from)===j.points[j.step])
// While heading to another pickup, a spill or a phone call concerns one
// of the bags already on board. Keep the dialog and its settlement in sync.
export function carriedMeal(j){
  const next=currentMeal(j)
  return next?.picked?next:j.food?.find(o=>o.picked&&!o.receipt)
}
export const nextPickup=j=>j.food?!currentMeal(j)?.picked:!j.step
export const mealFor=(j,id)=>j.food.find(o=>o.to===id)||j.food.find(o=>o.from===id)
export const earliestDue=j=>j.food?Math.min(...j.food.filter(o=>!o.receipt).map(o=>o.deadline)):j.deadline
export const readyDelay=(s,o)=>o?.slow?Math.max(0,Math.ceil(o.readyAt-s.minute)):0

export function rememberOffer(s,start,end){
  s.recentFood=[[start.id,end.id],...(s.recentFood||[])].slice(0,8)
}
export function varied(s,list,origin,min,max,column){
  const recent=(s.recentFood||[]).map(pair=>pair[column])
  const all=list.map(p=>({p,d:distance(p,origin)})).sort((a,b)=>a.d-b.d)
  const near=all.filter(({d})=>d>=min&&d<=max)
  const pool=near.length>=3?near:all.filter(({d})=>d>=min*.65).slice(0,5)
  if(!pool.length)return all[0].p
  for(let back=recent.length;back>0;back--){
    const options=pool.filter(({p})=>!recent.slice(0,back).includes(p.id))
    if(options.length)return choose(options).p
  }
  return choose(pool).p
}
export function foodType(p){
  const dish=p.dish||''
  if(/茶|热美式|拿铁|咖啡|果切|浓缩|米乳|冰美式|玛奇朵|奶绿|酸奶|杨枝甘露|多肉葡萄/.test(dish))return 'drink'
  if(/面|拌川|米粉|馄饨|粉丝|米线|汤|粥|牛肉粉|麻辣烫/.test(dish))return 'noodle'
  if(/酥|糕|团|包|饼|吐司|贝果|小笼|锅贴|烧麦|豆浆|生煎|蛋挞|千层/.test(dish))return 'snack'
  return 'meal'
}
function meal(s,from,to,serial,fee,deadline,attrs){
  const kind=foodType(from)
  const peak=isPeak(s.minute)
  const probability=({drink:.14,snack:.13,noodle:.22,meal:.27})[kind]+(peak?.18:0)+(s.weather==='雨'?.07:0)
  const slow=Math.random()<probability
  const extraTime=Math.floor(Math.random()*4)
  const wait=(kind==='drink'||kind==='snack'?[4,6,7,5]:[7,10,12,8])[extraTime]
  const approach=distance(from,s.player)/360
  return {from:from.id,to:to.id,serial,fee,deadline,extraTime,slow,
    readyAt:s.minute+approach+(slow?wait:0),scenario:attrs.scenario,roll:attrs.roll,customer:attrs.customer,
    picked:false,assisted:false,tip:0}
}
export function focusMeal(j){
  const o=currentMeal(j)
  for(const key of ['serial','slow','extraTime','scenario','roll','customer','deadline'])j[key]=o[key]
  j.gateText=''
}
export function eligible(j,index){
  if(!j?.food||!Number.isInteger(index)||index<=j.step)return false
  const id=j.points[index],o=mealFor(j,id)
  return !!o&&!o.receipt&&(o.picked?o.to:o.from)===id
}
export function prioritise(j,index){
  if(!eligible(j,index)||!['drive','kitchen'].includes(j.stage))return false
  const [id]=j.points.splice(index,1)
  j.points.splice(j.step,0,id)
  j.stage='drive'
  focusMeal(j)
  return true
}
export function startFood(s){
  const j=s.job,[store,client]=j.points.map(i=>places[i])
  const first=!s.skills[0]
  j.food=[meal(s,store,client,j.serial,j.fee,j.deadline,j)]
  j.stack=false
  j.combine=first||Math.random()<(isPeak(s.minute)?.8:.49)?'road':Math.random()<.36?'counter':null
  j.trainingRoute=first&&store.name==='南山茶社'&&client.name==='鼓楼人家'
  focusMeal(j)
}
export function collectMeal(s){
  const j=s.job,o=currentMeal(j)
  if(!o||o.picked)return false
  o.picked=true
  const next=places[j.points[j.step+1]]
  const remaining=distance(s.player,next)
  if(!j.step)j.incidentDistance=j.distance+remaining*j.incidentAt
  if(j.combine){
    j.pingAt=j.distance+(j.combine==='counter'?0:clamp(remaining*.17,42,375))
  }
  return true
}
export const dueOffer=j=>!!(j?.food&&j.combine&&Number.isFinite(j.pingAt)&&j.distance>=j.pingAt&&j.stage==='drive')
function routeLength(p,ids){
  let length=0
  for(const id of ids){length+=distance(p,places[id]);p=places[id]}
  return length
}
function routePlan(s,ids,added,base){
  const j=s.job
  let p=s.player,minutes=0,metres=0,late=0,least=Infinity,oldDelay=0
  const times=[]
  for(const id of ids){
    const q=places[id],o=added.from===id||added.to===id?added:mealFor(j,id)
    const leg=distance(p,q)
    metres+=leg
    minutes+=leg/(s.weather==='雨'?218:276)
    if(id===o.from){
      const wait=readyDelay(s,o)
      minutes=Math.max(minutes,wait)+1
    }else{
      minutes+=q.kind==='office'?3:s.known.includes(id)||q.gate==='friendly'?2:q.gate==='code'&&s.code?1:6
      const margin=Math.floor(o.deadline-s.minute-minutes)
      if(o!==added){
        least=Math.min(least,margin)
        oldDelay=Math.max(oldDelay,Math.ceil(minutes-(base?.find(v=>v.id===id)?.min??minutes)))
      }
      late+=Math.max(0,-margin)
    }
    times.push({id,min:minutes})
    p=q
  }
  return {ids,metres,least,late,oldDelay,times,minutes:Math.ceil(minutes)}
}
// Only a pickup along the outstanding journey is eligible. Try every insertion
// of its delivery without shuffling the commitments already made to customers.
function shortlist(s,atStore){
  const j=s.job,remaining=j.points.slice(j.step),target=places[remaining[0]]
  const initial=routeLength(s.player,remaining)
  const used=new Set(j.points)
  const pickupRange=distance(target,s.player)
  const shops=atStore?[places[j.food[0].from]]:restaurants.filter(p=>!used.has(p.id)&&dist(s.player,p)<1800)
    .map(p=>{
      const approach=distance(p,s.player),exit=distance(p,target)
      return {p,approach,exit,extra:approach+exit-pickupRange}
    }).filter(o=>o.approach>=64&&o.approach<Math.min(2200,pickupRange+450)&&o.extra<Math.min(1050,pickupRange*.52+160))
    .sort((a,b)=>a.extra-b.extra+(a.approach-b.approach)*.13).slice(0,10).map(a=>a.p)
  const pairs=[]
  const recent=new Set((s.recentFood||[]).slice(0,4).flat())
  for(const store of shops){
    for(const drop of customers){
      if(used.has(drop.id)||dist(store,drop)>4300)continue
      const loaded=distance(store,drop)
      if(loaded<380||loaded>4800)continue
      let extra=Infinity
      const routes=[]
      for(let i=0;i<=remaining.length;i++){
        const ids=remaining.slice()
        ids.splice(i,0,drop.id)
        if(!atStore)ids.unshift(store.id)
        const delta=routeLength(s.player,ids)-initial
        if(delta>Math.min(2050,850+initial*.66))continue
        extra=Math.min(extra,delta)
        routes.push(ids)
      }
      if(!routes.length)continue
      const weight=extra+(recent.has(store.id)?310:0)+(recent.has(drop.id)?260:0)
      pairs.push({store,drop,loaded,routes,weight})
    }
  }
  return pairs.sort((a,b)=>a.weight-b.weight).slice(0,10)
}
export function propose(s,quote,mode,peak){
  const j=s.job
  if(!dueOffer(j))return false
  let counter=j.combine==='counter'
  j.combine=null;j.pingAt=null
  if(j.food.length>=3||s.minute>=1320||s.energy<3||!j.food.some(o=>o.picked&&!o.receipt))return false
  const remaining=j.points.slice(j.step)
  if(!remaining.length)return false
  const base=routePlan(s,remaining,{from:-1,to:-1})
  let candidates=shortlist(s,counter)
  if(!candidates.length)return false
  const tutorial=j.trainingRoute&&j.food.length===1
  const example=tutorial&&candidates.find(a=>a.store.name==='芳庭咖啡'&&a.drop.name==='长桥里')
  const pair=example||choose(candidates.slice(0,5))
  const {store,drop,loaded,routes}=pair
  const price=quote(0,loaded,1,peak,s.weather==='雨',s.config.level,s.score,j.rate)
  const via=counter?0:distance(s.player,store)
  const allowance=Math.ceil(((loaded+via)/(s.weather==='雨'?212:280)+17)*mode.time)
  let serial=1000+Math.floor(Math.random()*9000)
  while(j.food.some(o=>o.serial===serial))serial=serial===9999?1000:serial+1
  const item=meal(s,store,drop,serial,price.fee,s.minute+allowance,{
    scenario:(j.scenario+1+Math.floor(Math.random()*5))%6,roll:Math.random(),customer:Math.random()<.54})
  if(counter){item.picked=true;item.readyAt=s.minute;item.slow=false}
  const plans=routes.map(ids=>{
    const a=routePlan(s,ids,item,base.times)
    return {ids,extra:Math.max(0,Math.round(a.metres-base.metres)),minutes:a.minutes,delay:a.oldDelay,spare:a.least,late:a.late}
  }).sort((a,b)=>a.late-b.late||a.minutes-b.minutes||a.delay-b.delay)
  j.offer={item,counter,plans}
  j.stage='bundle'
  rememberOffer(s,store,drop)
  return true
}
export function choosePlan(s,index,priceForRoad){
  const j=s.job,a=j?.offer
  if(!a||j.stage!=='bundle'||!Number.isInteger(index)||index<0||index>a.plans.length)return
  const plan=a.plans[index]
  j.offer=null;j.stage='drive'
  if(!plan)return '没接加单，照原路线送。'
  j.food.push(a.item)
  j.batch=j.food.length
  j.fee=cents(j.fee+a.item.fee)
  j.points.splice(j.step,j.points.length,...plan.ids)
  j.km+=plan.extra
  j.baseCost=priceForRoad(0,j.km,j.rate)
  if(!a.counter&&!j.trainingRoute&&j.batch===2&&isPeak(s.minute)&&s.energy>10&&Math.random()<.38)j.combine='road'
  focusMeal(j)
  return a.counter?'两袋都装好了，先核对尾号。':'已接顺路单，去'+places[a.item.from].name+'取'+places[a.item.from].dish+'。'
}
export function validFood(s){
  const j=s.job
  if(!j?.food)return j?.stage!=='bundle'
  if(j.k!==0||!Array.isArray(j.food)||!j.food.length||j.food.length>3||!Number.isInteger(j.step))return false
  const ok=o=>o&&places[o.from]?.kind==='food'&&['flat','office'].includes(places[o.to]?.kind)&&
    [o.serial,o.deadline,o.readyAt,o.fee,o.tip,o.roll].every(Number.isFinite)&&o.fee>=0&&
    Number.isInteger(o.scenario)&&o.scenario>=0&&o.scenario<6&&typeof o.picked==='boolean'&&
    (!o.receipt||o.picked&&[o.receipt.earn,o.receipt.net,o.receipt.cost,o.receipt.assist].every(Number.isFinite))
  if(!j.food.every(ok)||!currentMeal(j)||j.points.length>6)return false
  const validPath=(ids,orders)=>{
    const expected=[]
    for(const o of orders){
      if(o.receipt)continue
      if(!o.picked){
        if(ids.indexOf(o.from)>=ids.indexOf(o.to))return false
        expected.push(o.from)
      }
      expected.push(o.to)
    }
    return expected.length===ids.length&&new Set(ids).size===ids.length&&expected.every(id=>ids.includes(id))
  }
  if(!validPath(j.points.slice(j.step),j.food))return false
  if(j.stage!=='bundle')return !j.offer
  const a=j.offer
  return j.food.length<3&&a&&ok(a.item)&&!a.item.receipt&&Array.isArray(a.plans)&&a.plans.length>0&&a.plans.length<=3&&
    a.plans.every(p=>Array.isArray(p.ids)&&validPath(p.ids,[...j.food,a.item])&&Number.isFinite(p.extra)&&p.extra>=0)
}
