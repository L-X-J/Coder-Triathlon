import {places,metres,km,gateNames} from './world.js'
import {cash,time} from './economy.js'
import {smartCharge} from './fleet.js'
import {currentMeal,eligible,mealFor,readyDelay} from './delivery.js'
import {btn,title,row,actions} from './components.js'
import {icon} from './icons.js'

export function deliveryOffer(s){
  const j=s.job,{item:o,plans,counter}=j.offer
  const store=places[o.from],drop=places[o.to]
  const wait=readyDelay(s,o)
  const lead=j.food.filter(a=>!a.receipt).sort((a,b)=>a.deadline-b.deadline)[0]
  const instruction=counter?'店员喊住你，“这袋也好了，顺手带过去吗？”':
    wait?'商家说还得约 '+wait+' 分钟。等餐时，原单也在计时。':'取餐架上已备好，报尾号 '+o.serial+' 就能拿。'
  return title(counter?'同店加单':'途中有顺路单','meal','')+
    `<div class="offerPay"><strong>+${cash(o.fee)}</strong><small>${cash(o.fee/j.rate)} × ${j.rate}　${time(o.deadline)} 前送到</small></div>
    <div class="routeSteps">
      <div><b>取</b><span>${store.name} <small>${store.dish}</small></span></div>
      <div><b>送</b><span>${drop.name} <small>${drop.kind==='office'?'写字楼':gateNames[drop.gate]}</small></span></div>
    </div><p>${instruction}</p><small>现在 ${time(s.minute)}　原单最早 ${time(lead.deadline)} 到期</small>`+
    plans.map((plan,i)=>{
      const path=plan.ids.map(id=>(places[id].kind==='food'?'取 ':'送 ')+places[id].name).join(' → ')
      const risk=plan.late?'合计超时约 '+plan.late+' 分钟':plan.spare<=4?'原单时间紧':'预计能赶上'
      const detour=plan.extra>30?'多跑 '+metres(plan.extra):'基本不绕路'
      return `<button class="option${i?'':' chosen'}" data-act="choice-${i}"><span>${i?'换个顺序':'接这单'} · ${detour}</span>
        <small>${path}</small><small class="${plan.late?'red':plan.spare<=4?'goldtext':'green'}">${plan.delay?'原单多用 '+plan.delay+' 分钟':'预计不耽误原单'} · ${risk}</small></button>`
    }).join('')+actions(btn('choice-'+plans.length,'不接，照原路线送'))
}
export function itinerary(j,compact=false){
  return '<div class="routeSteps">'+j.points.map((id,i)=>{
    const p=places[id],m=mealFor(j,id),picked=p.kind==='food',done=i<j.step
    const info=picked?p.dish:'尾号 '+m.serial+' · '+(m.receipt?'已结清':time(m.deadline)+' 前')
    const go=!compact&&eligible(j,i)?'<button class="link" data-act="priority-'+i+'">先去这里</button>':''
    return `<div class="${done?'past':i===j.step?'now':''}"><b>${done?'✓':i+1}</b><span>${picked?'取':'送'} · ${p.name}<small>${info}</small></span>${go}</div>`
  }).join('')+'</div>'
}
export function deliveryStats(s){
  const j=s.job
  const paid=j.food.filter(o=>o.receipt).reduce((v,o)=>v+o.receipt.net,0)
  const fees=j.food.reduce((v,o)=>v+(o.assisted?smartCharge(o.fee):0),0)
  const active=currentMeal(j),left=Math.ceil(Math.abs(active.deadline-s.minute))
  const remaining=active.deadline<s.minute?'已超时 ':'还剩 '
  return row('本趟实跑',km(j.distance)+' km')+row('当前单 · '+active.serial,remaining+left+' 分钟',left<6||s.minute>active.deadline?'red':'')+
    row('合计报价',cash(j.fee))+(fees?row('已使用智驾的订单 · 7.5%',cash(-fees)):'')+
    row('预计总里程成本',cash(-j.baseCost))+(paid?row('已入账净额',cash(paid),'green'):'')
}
export function deliveryTrip(s){
  const j=s.job,n=j.food.filter(o=>!o.receipt).length
  return title('外卖 · '+n+' 单待送','meal')+itinerary(j)+
    '<div id="deliveryStats" class="inset">'+deliveryStats(s)+'</div>'+
    '<small>取完才能送。调换顺序不会重置时限。取消剩余行程会扣 5 点服务分和 ¥4 调度费，已完成的单照常结算。</small>'+
    actions(btn('cancel','取消剩余订单')+btn('close','继续跑单','gold','route'),true)
}
export function receipts(a){
  if(!a.food)return ''
  return '<div class="foodReceipts">'+a.food.map(o=>{
    const bill=o.receipt
    return `<div>${icon('meal')}<span>${places[o.from].name} → ${places[o.to].name}<small>${time(bill.at)} 送达 · ${bill.late?'超时 '+bill.late+' 分钟':'准时'}${bill.assist?' · 智驾 −'+cash(bill.assist):''}</small></span><b>${cash(bill.net)}</b></div>`
  }).join('')+'</div>'
}
