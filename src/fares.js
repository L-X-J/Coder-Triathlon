// Locked quotes use yuan before time compression. The percentage is part of
// the offer. The fare, service fee and any subsidy are rounded once in fen.
export const cents=n=>Math.round(n*100)/100
const plans=[
  {name:'特惠一口价',base:1.2,pct:18,minimum:6},
  {name:'普通快车',base:1.55,pct:22,minimum:7},
  {name:'普通快车',base:1.65,pct:21,minimum:7},
  {name:'普通快车',base:1.6,pct:24,minimum:7},
  {name:'返佣快车',base:1.5,pct:14,minimum:7},
  {name:'普通快车',base:1.7,pct:23,minimum:7}
]
export function rideQuote(loaded,plan=1,subsidy=0,factor=1,rate=1){
  const {base,pct,minimum,name}=plans[plan]
  const gross=Math.max(minimum,cents(loaded*base/1000))
  const commission=cents(gross*pct/100)
  const real=cents(gross-commission+subsidy)
  const price=cents(real*factor)
  const fare={name,plan,pct,minimum,gross,commission,factor,adjustment:cents(price-real)}
  return {fare,base,rate,subsidy,real,price,fee:cents(price*rate)}
}
export function extendRide(j,extra){
  const loaded=j.loaded+extra
  const quote=rideQuote(loaded,j.fare.plan,cents(j.subsidy+.8),j.fare.factor,j.rate)
  return {...quote,loaded}
}
export function choosePlan(first,peak){
  // Commuting peaks bring more ordinary rides, but cheap fixed fares persist.
  if(first)return 0
  const n=Math.random()
  if(n<(peak?.15:.33))return 0
  if(n<.46)return 1
  if(n<.63)return 2
  if(n<.77)return 3
  return n<.9?4:5
}
export const serviceCost=o=>o.fare?cents(o.fare.commission*o.rate):0
export const fareDetails=o=>o.fare?{fare:o.fare,base:o.base,price:o.price,rate:o.rate,loaded:o.loaded,subsidy:o.subsidy}:{}
