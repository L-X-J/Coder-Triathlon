// The background is a fictional character preset. Money in the prologue is
// accounted for separately from the first day's delivery income and expenses.
export const families=['独自在杭','已婚，暂无孩子','已婚，正在备孕','一个女儿','两个孩子']
export const deals=['欠薪三个月','拿到 2N 赔偿','拿到两个月工资']
export const familyFor=age=>age<27?0:age<31?1:age<37?2:age<43?3:4
export const tenureFor=age=>Math.max(1,Math.min(8,age-24))
export function parseSalary(input){
  const value=String(input).trim().normalize('NFKC').replace(/[，,\s¥￥]/g,'')
  const match=value.match(/^(\d+(?:\.\d{1,4})?)\s*([kK万]?)元?$/)
  if(!match)return NaN
  return Math.round(Number(match[1])*(match[2]==='万'?10000:match[2]?1000:1))
}
export const basicLiving=(family,rental)=>[2300,3200,3800,4750,6300][family]+(rental?1800:0)
export function preset({age,salary,family=familyFor(age)}){
  const rentals=age<24||salary<9000
  const zone=rentals?'拱墅 · 祥符':salary<14000?'上城 · 丁桥':salary<22000?'临安 · 青山湖':salary<34000?'余杭 · 未来科技城':'滨江 · 长河'
  const mortgage=rentals?0:salary<14000?3850:salary<22000?6500:salary<34000?8900:13500
  const tesla=salary>=16000&&age>=20
  const car=tesla?3060:salary<9500||age<20?0:salary<12500?1180:1960
  const model=tesla?'特斯拉 Model Y':!car?'二手代步车':car===1180?'二手紧凑轿车':'国产纯电轿车'
  const living=basicLiving(family,rentals)
  return {zone,mortgage,car,model,tesla,living,money:Math.max(1500,Math.round(salary*.45/100)*100)}
}
export function property(role,bills){
  const plan=preset(role)
  const rental=plan.mortgage===0&&!bills.mortgage
  const paid=!!plan.mortgage&&!bills.mortgage
  const zone=plan.mortgage||!bills.mortgage?plan.zone:'上城 · 丁桥'
  const home=zone+(rental?'租房':paid?'（无月供）':'的房子')
  const model=bills.noCar?'无车':plan.car||!bills.car?plan.model:'家用轿车'
  const body=bills.noCar?'none':plan.tesla?'crossover':plan.car===1960?'electric':plan.car||bills.car?'compact':'used'
  return {home,model,body,zone,rental,paid,tesla:plan.tesla&&bills.car===3060}
}
export function makeOrigin(role,bills,random=Math.random){
  const r=random()
  const deal=r<.8?0:r<.9?1:2
  const variant=Math.floor(random()*3)
  const {salary,years}=role
  const payout=[0,2*years*salary,2*salary][deal]
  const arrears=deal?0:salary*3
  const cash=bills.money+payout
  const trial=deal?Math.max(1,Math.floor(cash*.1)):0
  const profit=deal?Math.max(1,Math.round(trial*[.061,.088,.074][variant])):0
  const invested=deal?cash+profit:0
  const drop=deal?[76,81,73][variant]:0
  const value=Math.floor(invested*(100-drop)/100)
  return {...role,...property(role,bills),deal,variant,arrears,payout,trial,profit,invested,drop,value,
    before:bills.money,held:0,released:0,step:'keys',response:0,work:0,confided:false}
}
export const inIntro=s=>!!s?.origin?.step
export const familyKind=s=>s.origin?.family??3
export function sequence(o){
  return ['keys','office','answer','terms','message',...(o.deal?['trial','peak','crash']:['arrears']),'rejected','street']
}
export function stockSale(o,bills,partial){
  const due=bills.living+bills.car+bills.mortgage
  const cash=partial&&due>0?Math.min(due,o.value):o.value
  return {cash,held:o.value-cash}
}
// The button carries the current step. Late clicks, stale tabs and resuming
// after a reload must never credit an award or sell the same shares twice.
export function advance(s,expected,choice=0){
  const o=s.origin
  if(!o||!o.step||o.step!==expected)return false
  const order=sequence(o),i=order.indexOf(o.step)
  if(i<0)return false
  if(expected==='message'){
    o.response=choice
    if(choice===1)s.family=Math.min(100,s.family+2)
  }
  if(expected==='terms')s.balance=o.before+o.payout
  if(expected==='trial')s.balance=o.invested
  if(expected==='peak'){
    s.balance=0
    o.held=o.value
  }
  if(expected==='crash'){
    const sale=stockSale(o,s.config,choice===1)
    s.balance=sale.cash;o.held=sale.held;o.released=sale.cash
  }
  if(expected==='arrears')o.evidence=choice===0
  if(expected==='street')o.work=choice
  o.step=order[i+1]||null
  return true
}
export function sellRemainder(s){
  const o=s.origin
  if(!o?.held||inIntro(s))return 0
  const amount=o.held
  o.held=0
  o.released+=amount
  s.balance=Math.round((s.balance+amount)*100)/100
  return amount
}
export function validOrigin(o){
  if(o==null)return true
  const integer=(v,lo,hi)=>Number.isSafeInteger(v)&&v>=lo&&v<=hi
  if(typeof o.name!=='string'||!o.name.trim()||o.name.length>16||
    !integer(o.salary,1,999999)||!integer(o.age,18,65)||!integer(o.years,1,Math.max(1,o.age-18))||
    !integer(o.family,0,families.length-1)||!integer(o.deal,0,deals.length-1)||
    !integer(o.variant,0,2)||!integer(o.response,0,1)||!integer(o.work,0,2)||
    ![o.home,o.zone,o.model].every(a=>typeof a==='string')||
    !['used','compact','crossover','electric','none'].includes(o.body))return false
  if(o.step!==null&&!sequence(o).includes(o.step))return false
  const money=[o.before,o.arrears,o.payout,o.trial,o.profit,o.invested,o.value,o.held,o.released]
  if(!money.every(v=>Number.isSafeInteger(v)&&v>=0)||o.held+o.released>o.value)return false
  if(!o.deal)return o.arrears===o.salary*3&&o.payout===0&&o.value===0&&o.drop===0
  return o.arrears===0&&o.payout===o.salary*2*(o.deal===1?o.years:1)&&
    o.before+o.payout+o.profit===o.invested&&integer(o.drop,70,100)&&
    o.value===Math.floor(o.invested*(100-o.drop)/100)&&
    (o.step!==null||o.held+o.released===o.value)
}
