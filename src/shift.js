// Fatigue is accumulated in fractions over game time. Don't round at a
// frame boundary or a short ride would cost either nothing or a full point.
export const dishes=[
  {name:'葱包桧加豆浆',price:6,min:8,energy:12,text:'趁脆咬一口，酱都蹭到手套上了。'},
  {name:'雪菜肉片儿川',price:14,min:20,energy:25,text:'面吃完了，碗底还藏着两片笋。'},
  {name:'两荤一素盖饭',price:22,min:30,energy:35,text:'老板又给你浇了一勺肉汁，吃完有劲了。'}
]
export const hungry=s=>s.minute-(s.lastMeal??480)>=300
export const eatWait=s=>Math.max(0,Math.ceil((s.lastMeal??480)+(s.meals?120:0)-s.minute))
export const canEat=(s,dish)=>!!dish&&!s.stop&&!s.summary&&!s.ended&&s.balance>=dish.price&&s.meals<3&&!eatWait(s)&&s.energy<100
export const hourly=[12.6,13.2,9.3]
export const effort=(k,min,factor)=>Math.max(1,Math.ceil(min/60*hourly[k]*factor))
export function labour(s,min,factor,auto=false,batch=null){
  const k=batch??s.job?.k??s.vehicle
  const working=batch!==null||!!s.job
  const rate=(working?hourly[k]:k===2?6:5)*factor/60
  const hungryAt=(s.lastMeal??480)+300
  const extra=Math.min(min,Math.max(0,s.minute+min-hungryAt))
  const duration=(min+extra*.37)*rate
  const charge=duration*(auto?.65:1)
  const accumulated=(s.fatigue||0)+charge
  const points=Math.floor(accumulated+1e-8)
  s.fatigue=Math.max(0,accumulated-points)
  s.energy=Math.max(0,s.energy-points)
  if(s.job){
    s.job.spent=(s.job.spent||0)+points
    if(auto)s.job.saved=(s.job.saved||0)+duration-charge
  }
  return points
}
