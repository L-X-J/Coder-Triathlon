import {icon} from './icons.js'
import {actions,btn,escapeText,option,row,title} from './components.js'
import {earliestDue} from './delivery.js'
import {cash,time,jobIcons} from './economy.js'
import {assistCost,carOnline,hasAssist,isPeak,lease,models,needsRent,ownsCar,rates,rentDays,termLeft,vehicleName} from './fleet.js'
import {canEat,dishes,eatWait,hungry} from './shift.js'

export function rental(s,k,take=false){
  const car=k===2
  return title(car?'租车跑网约车':'租辆电动车',jobIcons[k],'orders')+
    '<p>现金 <em>'+cash(s.balance)+'</em>　租期第 '+s.day+' 至 '+(s.day+rentDays-1)+' 天</p>'+
    '<small>按 30 个游戏日一次预付。到期不自动续费，停运时租期照算。'+(take?'选好就接下这单。':'')+'</small>'+
    models[k].map(({rent,name},i)=>{
      const enough=s.balance>=rent
      const performance=car?'最高 52 km/h':i?'手动 45 · 智驾 25 km/h':'手动 50 km/h'
      return option('lease-'+k+'-'+i,name+'　'+cash(rent)+' / 月',
        performance+(i?' · L2.9智驾':' · 仅手动')+'<br>'+(enough?'确认预付，余 '+cash(s.balance-rent):'还差 '+cash(rent-s.balance)),!enough)
    }).join('')+
    '<p class="notice">L2.9智驾开启时，驾驶体力消耗减少 35%。用过智驾的订单会多收 7.5% 服务费，手动开不收。</p>'+
    '<small>现金不够可以先送快递，站点有免费配车。电动车速度为游戏参数。</small>'+
    actions(btn('orders','先看其他订单')+btn('garage','我的车辆','','car'),true)
}
export function contractText(s,k){
  const title=escapeText(vehicleName(s,k))
  if(needsRent(s,k))return k===2?'无车 · 先租车':'需租电动车'
  return title+(hasAssist(s,k)?' · L2.9智驾':' · 手动')+(lease(s,k)&&(k!==1||hasAssist(s,k))?' · 剩 '+termLeft(s,k)+' 天':'')
}
export function garage(s){
  const item=k=>{
    const missing=needsRent(s,k)
    const ours=k===2&&ownsCar(s)
    const label=missing?k===2?'租车跑网约车':'租电动车':k===1?'快递配车':ours?'自有汽车':k===2?'月租汽车':'月租电动车'
    const detail=missing?k===2?'普通 ¥2,800 / 智驾 ¥4,500 每月':'普通 ¥600 / 智驾 ¥900 每月':contractText(s,k)
    return option(missing?'rent-'+k:'ride-'+k,icon(jobIcons[k])+' '+label+(s.vehicle===k?' · 使用中':''),
      k===2&&!s.license?'已停运　'+detail:detail,!!s.job||s.vehicle===k||k===2&&!s.license)
  }
  return title('我的车辆','car')+'<p>现金 '+cash(s.balance)+'　·　第 '+s.day+' 天</p>'+
    item(2)+item(0)+item(1)+
    '<p class="dim">'+(s.job?'这趟结束后可以换车。':'点选车辆即可上路。')+'快递站免费提供厢式电动三轮车，最高 20 km/h。租用智驾电动车期间，三轮车也能使用智驾。</p>'+
    (ownsCar(s)?'<small>原月薪达到 ¥15,000 的自有汽车配备 L2.9智驾。租车按所选车型决定。</small>':'')+
    actions(btn('orders','查看派单','','phone')+btn('close','返回街头','gold'),true)
}
export function assistNote(s,o){
  if(!hasAssist(s,o.k))return ''
  return row('<span id="assistLabel">'+(o.assisted?'已使用':'若使用')+'</span> L2.9智驾 · 7.5%',cash(-assistCost(o)),o.assisted?'goldtext':'')
}
export function searchCard(s){
  const needs=needsRent(s,2)
  const online=carOnline(s)
  const info=needs?'无车 · 普通月租 ¥2,800 起':online?(isPeak(s.minute)?'高峰期':'平峰期')+' · 还没匹配到乘客':'切换到汽车，去人多的地方转转'
  return `<button class="order job2" data-act="${needs?'rent-2':'cruise'}">
    <span class="order-top">${icon('car')} 跑网约车<b>${needs?'去租车':'巡游找客'}</b></span>
    <span class="path">${info}</span><small>地铁口和写字楼适合巡游。原地等单机会小，空驶也要算成本。</small></button>`
}
export function ratePanel(s){
  return title('时间倍率','clock')+
    '<p>现实 1 秒 = 游戏 <em>'+(s.config.rate===60?'1 分钟':s.config.rate+' 秒')+'</em></p>'+
    '<div class="gears">'+rates.map((v,i)=>'<button data-act="rate-'+v+'" aria-pressed="'+(v===s.config.rate)+'">'+v+'×<kbd>'+(i+1)+'</kbd></button>').join('')+'</div>'+
    '<p>1× 按现实时间驾驶。自由驾驶建议保持 1×，车道驾驶可试试 5× 或 10×。</p>'+
    '<small>新单报价与里程成本同步换档。'+(s.job?'当前订单按接单时的 '+s.job.rate+'× 结算。':'已接订单保留原倍率。')+'租金、饭钱和罚款不变。</small>'+
    actions(btn('close','返回街头','gold'))
}
export function food(s){
  const why=s.meals>=3?'今天已经吃了三顿。':s.energy>=100?'现在体力满了。':eatWait(s)?'过 '+eatWait(s)+' 分钟再吃。':hungry(s)?'肚子咕咕叫，干活比平时累了。':'路边有家小店，老板问你想吃点啥。'
  return title('靠边吃点东西','meal')+
    '<div class="row"><span>'+time(s.minute)+'　体力 '+s.energy+' / 100</span><em>'+cash(s.balance)+'</em></div>'+
    '<p>'+why+'</p>'+
    dishes.map((a,i)=>option('eat-'+i,a.name+'　'+cash(a.price),
      '用时 '+a.min+' 分钟 · 体力 +'+a.energy+(s.balance<a.price?' · 钱不够':''),!canEat(s,a))).join('')+
    '<small>每天最多 3 顿，间隔 2 小时。超过 5 小时不吃饭，体力消耗会增加。'+(s.job?'吃饭时订单仍计时，最早送达时限 '+time(earliestDue(s.job))+'。':'')+'</small>'+
    actions(btn('close','回到路上','gold'))
}
