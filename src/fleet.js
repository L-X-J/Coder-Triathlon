import {cents} from './fares.js'

export const rates=[1,5,10,30,60]
export const rateDefault=60
export const smartSalary=15000
export const rentDays=30
export const trikeSpeed=20
export const models={
  0:[{name:'普通电动车',rent:600},{name:'智驾电动车',rent:900}],
  2:[{name:'普通纯电轿车',rent:2800},{name:'智驾纯电轿车',rent:4500}]
}
export const ownsCar=s=>!s.config.noCar
export const lease=(s,k)=>{
  const slot=s.leases?.[k===2?2:0]
  return slot&&slot.start<=s.day&&s.day<slot.start+rentDays?slot:null
}
export const termLeft=(s,k)=>lease(s,k)?lease(s,k).start+rentDays-s.day:0
export const needsRent=(s,k)=>k===0?!lease(s,k)&&!s.job?.loaner:k===2&&!ownsCar(s)&&!lease(s,k)
export function hasAssist(s,k=s.vehicle){
  if(k===2&&ownsCar(s))return (s.origin?.salary??0)>=smartSalary
  if(k!==2&&s.job?.loaner)return true
  return lease(s,k)?.plan===1
}
export function vehicleName(s,k=s.vehicle){
  if(k===2&&ownsCar(s))return s.origin?.model||'自有轿车'
  if(k!==2&&s.job?.loaner)return '过渡用车'
  if(k===1)return '快递电动三轮车'
  const l=lease(s,k)
  return l?models[k][l.plan].name:'未租车'
}
export const carBody=s=>ownsCar(s)?s.origin?.body:hasAssist(s,2)?'crossover':'electric'
export function topSpeed(s,k=s.vehicle,auto=false){
  if(k===2)return 52
  if(k===1)return trikeSpeed
  return hasAssist(s,k)?auto?25:45:50
}
export function rentalOffer(s,k,plan){
  const model=models[k]?.[plan]
  if(!model||s.job||s.stop||s.summary||s.ended||!needsRent(s,k)||(k===2&&!s.license))return null
  return model
}
export function validFleet(s){
  if(!s.leases||typeof s.leases!=='object'||![0,1,2].includes(s.vehicle)||typeof s.config.noCar!=='boolean')return false
  if(s.config.noCar&&s.config.car!==0||ownsCar(s)&&s.leases[2])return false
  for(const key of Object.keys(s.leases)){
    const l=s.leases[key]
    if(!['0','2'].includes(key)||!l||![0,1].includes(l.plan)||!Number.isInteger(l.start)||l.start<1||l.start>s.day)return false
  }
  if(s.job?.loaner&&s.job.k===2)return false
  return !needsRent(s,s.vehicle)&&(!s.job||s.vehicle===s.job.k)
}
// Tips and refunds are not commissionable. Each stacked delivery is a
// separate order, so round its service fee independently to the nearest fen.
export const smartCharge=fee=>Math.round(Math.round(fee*100)*75/1000)/100
export const assistCost=j=>j.food?cents(j.food.reduce((sum,o)=>sum+(o.receipt?.assist??smartCharge(o.fee)),0)):
  cents(smartCharge(j.fee)+(j.stackFee?smartCharge(j.stackFee):0))
export const isPeak=m=>m>=420&&m<570||m>=660&&m<810||m>=1020&&m<1200
export const introRide=s=>s.day===1&&!s.total&&!s.cycle&&s.minute<488
export const carOnline=s=>s.vehicle===2&&!s.job&&!!s.license&&!needsRent(s,2)
export const hasOffer=s=>!!s.license&&(introRide(s)||carOnline(s)&&s.hail?.until>s.minute)
export const newMarket=minute=>({next:minute+3,until:0,moved:0,empty:0,cost:0})
export function chance(s,moving){
  const rush=isPeak(s.minute)
  const p=moving?(rush?.71:.32):(rush?.095:.027)
  return Math.min(.92,p*(s.weather==='雨'?1.24:1)*(s.score<70?.81:1))
}
// No roll on opening a panel or reloading. Only completed search intervals
// can win a six-minute offer, and only unoccupied car mileage counts.
export function matchRide(s,random=Math.random){
  const h=s.hail
  if(!h||!carOnline(s)||s.minute>=1320||introRide(s))return false
  if(h.until>s.minute||s.minute<h.next)return false
  const hit=random()<chance(s,h.moved>=180)
  h.until=hit?s.minute+6:0
  h.next=s.minute+(hit?9:3)
  h.moved=0
  return hit
}
