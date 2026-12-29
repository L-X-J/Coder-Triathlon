import {parcelStatus,returns} from './parcels.js'
import {icon} from './icons.js'
import {km,places,gateNames} from './world.js'
import {jobNames,jobIcons,daily,costName,time,cash,rush,tier,future,bill,gain,familiar,HOURS,fixed,evening,forecast} from './economy.js'
import {messages} from './stories.js'
import {deliveryTrip,deliveryStats,receipts} from './delivery-ui.js'
import {homeMessage,firstShift} from './family.js'
import {btn,actions,title,row,option,escapeText} from './components.js'
import {unpaid} from './traffic.js'
import {training,trainingText} from './licence.js'
import {assistCost,hasAssist,hasOffer,needsRent,lease} from './fleet.js'
import {searchCard,contractText,assistNote} from './work-ui.js'
import {credits,examLink} from './city-ui.js'
export * from './components.js'
export * from './work-ui.js'
export * from './city-ui.js'
export function help(inGame){
  return title('玩法说明','book',inGame?'pause':'close')+
    `<p>先撑过 <em>30 天</em>。每晚结账后，余额不能为负，家庭关系也不能归零。也可以在滨江投简历，争取重返职场。</p>
    <h3>${icon('id')} 你的故事</h3>
    <p>新游戏输入姓名、年龄和原月薪，核对家庭、资产和每月开支。序章自动存档，可以按回车继续，数字 1 至 3 选对话和第一单。进入街头后，从家庭账本点开「出发之前」查看裁员、欠薪或剩余持仓。</p>
    <h3>${icon('route')} 在杭州跑单</h3>
    <p><em>电脑</em>按 WASD 或方向键驾驶，车道模式松开后逐渐刹停。E 互动，空格切换 L2.9智驾，M 地图，C 换镜头，Esc 暂停。<em>手机</em>拖动左下摇杆，点右下操作键。拖动画面环顾，点镜头按钮切换跟车、第一人称和俯视，地图里能逛杭州地标。</p>
    <p>沿薄荷色路线前往黄标。L2.9智驾会排队让行，开地图、账本、行程仍会继续走。移动可以随时接管。车道驾驶到站会刹停。按 F 或在驾驶设置里切换自由驾驶。A / D 转向，W 加速，松开滑行。按住 S 先刹停再倒车，按住 Shift 或「刹车」只制动。取货、交付需要自己点。点暂停可停下时钟。</p>
    <p>自有车原月薪达到 ¥15,000 才有智驾。无车可以租普通车或智驾车，30 天预付一次。外卖要租电动车，快递可以用站点配车。每笔用过智驾的订单另收 7.5%，开启期间驾驶体力消耗减少 35%。</p>
    <p>点速度表或按数字 1 到 5 随时调速。默认 60×，现实一秒走游戏一分钟。进入自由驾驶会调到实时 1×，切回车道驾驶后可自行调速。切到后台仍会走时，智驾会跑到下一站或等你做决定。想停下来请点暂停。点体力栏买饭，饿肚子时干活更累。</p>
    <h3>${icon('phone')} 三份工作</h3>
    <p>${icon('meal')} 外卖取餐后还有同店加单、途中跨店单。接之前看绕路和超时风险。点行程可调整取送顺序，每份餐要先取再送，送达一单结一单。<br>${icon('box')} 快递开站点三轮车，分区扫码装车，两站逐批交付。未投妥和拒收件带回网点，不计派费。<br>${icon('car')} 网约车在外道黄圈停稳接人，终点停稳 1.5 秒自动送达。按载客里程和起步价计费，空驶接人也算成本。每单先扣平台服务费，再加补贴。特惠价低至 ¥1.20/km，普通快车和返佣单另计，都是模拟报价。首单后开车巡游找客，原地等单成功率低，早、中、晚高峰机会更多。</p>
    <p>实际跑单时，参考价连同补贴、服务分和难度调整，乘以接单时的时间倍率。油电成本也按里程和倍率估算。账单、罚款、打赏按标注金额算。超时扣钱扣服务分。按流程进门，以后再来可以更快通行。同一工种亲手完成 3 趟后，可在接单页连续跑熟线。</p>
    <h3>${icon('clock')} 留意红灯和账单</h3>
    <p>点「驾驶」切换头盔（H），车道驾驶可切换逆行（L）。骑车闯红灯、逆行、不戴头盔可能被抓，现场处理占用 20 分钟。服务分低于 70 会降低单价。</p>
    <p>车道驾驶时，骑车按 Q 超车、R 靠右，手机点「超车」「靠右」。遇到慢车也会自动找空位。开车用 ← →、A / D 或左右推摇杆变道，路口按住对应方向转弯。内道直行或左转，外道直行或右转。提前在虚线区变道。圆灯红灯时右转须让行。汽车遇到红色右转箭头必须等。实线变道或违反禁转标志，游戏中罚 ¥100、记 1 分。网约车违章自动扣款记分，累计 12 分停运。在账本确认重考，连续 15 天每天自动扣 40 体力，次日复工。</p>
    <p>去地图里的休息点恢复体力。19:00 前回家能改善家庭关系，22:00 停止派单，23:30 未完成的行程强制撤单。收工可从账本进入，每三天还有一次家庭选择。</p>
    <div class="cut"></div><small>游戏以杭州为背景。路网做了简化，订单、取送点和对白为虚构。电动车闯红灯罚 20 元，逆行 50 元。未戴头盔在游戏中按近 180 天同类记录模拟罚 20、30 或 50 元，现实也可能警告。普通道路机动车闯红灯 150 元记 6 分，逆行 200 元记 3 分。电子扣款、概率、教育和重考流程均为玩法设定。车速为游戏数值，请遵守交通法规。</small>${credits}`+
    actions(btn(inGame?'pause':'close','知道了','gold'))
}
function fare(o){
  if(o.fare){
    const f=o.fare
    const bill=`${f.name} · ¥${o.base.toFixed(2)}/km × ${(o.loaded/1000).toFixed(2)} km`+(o.loaded*o.base<f.minimum*1000?' · 起步 '+cash(f.minimum):'')
    return bill+'<br>乘客 '+cash(f.gross)+' − 平台服务费 '+f.pct+'%（'+cash(f.commission)+'）'+(o.subsidy?' + 补贴 '+cash(o.subsidy):'')+
      (f.adjustment?' · 调整 '+cash(f.adjustment):'')+'<br>司机到手 '+cash(o.price)+' × '+o.rate+' 倍'+(Number.isFinite(o.km)?' · 接客空驶 '+km(Math.max(0,o.km-o.loaded))+' km':'')
  }
  if(o.legacy)return '旧版已接单，保留原报酬'
  const unit=o.k===0?'外卖 '+cash(o.base)+'/单':o.k===1?cash(o.base)+'/件 × '+(o.batch-(o.parcels?returns(o).length:0)):cash(o.base)+'/km × '+(o.loaded/1000).toFixed(2)+' km'+(o.loaded*o.base<7000?' · 保底 ¥7':'')
  return unit+(o.subsidy?' · 补 '+cash(o.subsidy):'')+(o.real!==o.price?' · 经调整':'')+'　'+cash(o.price)+' × '+o.rate
}
const expectedNet=j=>cash(j.fee+j.tip-j.baseCost-(j.assisted?assistCost(j):0))
export function updateTrip(s){
  const j=s.job
  if(j.food){
    const area=document.getElementById('deliveryStats')
    const stats=deliveryStats(s)
    if(area&&area._last!==stats){area.innerHTML=stats;area._last=stats}
    return
  }
  const label=document.getElementById('assistLabel')
  if(j.assisted&&label&&label.textContent!=='已使用'){
    label.textContent='已使用'
    document.getElementById('expectedNet').textContent=expectedNet(j)
  }
  const minutes=Math.ceil(Math.abs(j.deadline-s.minute))
  document.getElementById('tripProgress').textContent=km(j.distance)+' km · '+(j.deadline<s.minute?'已超时 ':'还剩 ')+minutes+' 分钟'
}
export function orders(s){
  const active=s.job
  if(active?.food)return deliveryTrip(s)
  if(active)return title('当前行程',jobIcons[active.k])+`<p>${active.points.map(id=>places[id].name).join(' → ')}</p><small>${fare(active)}</small>${active.parcels?'<p>'+parcelStatus(active)+'</p>':''}<div class="inset">${row('预计报酬',cash(active.fee+active.tip))}${row('限时送达',time(active.deadline))}${row('预计运营成本',cash(active.baseCost))}${assistNote(s,active)}${row('预计净赚','<span id="expectedNet">'+expectedNet(active)+'</span>','green')}${row('实跑里程','<span id="tripProgress">'+km(active.distance)+' km</span>')}${row('当前车辆',contractText(s,active.k))}</div><p>主动取消将扣除 5 点服务分和 ¥4 调度费。</p>`+
    actions(btn('cancel','取消订单')+btn('close','继续行程','gold'),true)
  const list=s.orders.map(o=>{
    const k=o.k,p=places[o.points[1]]
    if(k===2&&s.license&&(!hasOffer(s)||needsRent(s,2)))return searchCard(s)
    const missing=needsRent(s,k)
    const blocked=s.energy<o.work||k===2&&s.license===0
    const details=o.local?'原地接单':k===0?places[o.points[0]].dish+' · '+(p.kind==='office'?'写字楼':s.known.includes(p.id)?'熟悉门岗':gateNames[p.gate]):k===1?o.batch+' 件 · 两站联送':'单程 · 驾驶分 '+s.license
    return `<button class="order job${k}" data-act="take-${k}" ${blocked?'disabled':''}>
      <span class="order-top">${icon(jobIcons[k])}${jobNames[k]}<small>${details}</small><b>${cash(o.fee)}</b></span>
      <span class="path">${o.points.map(id=>places[id].name).join(' → ')}</span>
      <small class="pricing">${fare(o)}</small>
      <small>${blocked?(k===2&&!s.license?trainingText(s):'体力不足，先休息'):`${km(o.km)} km　${o.minutes} 分钟　体力约 −${o.work}　成本 ${cash(o.baseCost)}${o.fare?' · 预计净赚 '+cash(o.fee-o.baseCost):''}`}</small>
      <small class="vehicleHint">${missing?'先租车 · ¥600 / 月起':contractText(s,k)}${hasAssist(s,k)?' · 智驾另扣 '+cash(assistCost(o)):''}</small></button>`
  }).join('')
  return title('平台派单','phone')+
    `<div class="row"><small>第 ${s.day} 天　${time(s.minute)} · ${s.weather}　${rush(s.minute)?'高峰加价':s.minute>=420&&s.minute<570?'快车早高峰':'平峰'}${s.weather==='雨'?' · 雨补':''}</small><span class="green">${tier(s)} · ${s.score} 分</span></div>`+
    examLink(s)+(s.passedDay===s.day?'<p class="notice">重考通过！驾驶分已恢复到 12，可以重新接网约车单。</p>':'')+
    `<div class="worklinks"><button data-act="food">${icon('meal')} 吃饭 · 体力 ${s.energy}</button><button data-act="garage">${icon('car')} 我的车辆</button></div>`+list+
    `<div class="row"><small>${s.skills.some(v=>v>=3)?'有熟线可跑':'每个工种完成 3 趟解锁熟线'}</small><button class="link" data-act="refresh">等 5 分钟</button></div>`+
    actions(btn('close','自由探索','','map')+btn('repeat','跑熟线','teal','bolt',!s.skills.some(v=>v>=3)),true)
}
export function repeatPanel(s){
  return title('继续跑熟线','bolt','orders')+'<p>手动跑 90 分钟熟线，网约车需要先有派单。平峰快车含候客，跑 2 趟，高峰可跑 3 趟。21:00 后回家会影响家庭关系。</p>'+
  jobNames.map((n,k)=>{
    const a=familiar(s,k),done=s.skills[k]
    const msg=done<3?'亲手完成 '+done+'/3 趟':s.energy<a.work?'体力不足':k===2&&!s.license?'网约车停运':needsRent(s,k)?'先租车':k===2&&!hasOffer(s)?'先开车巡游找客':s.minute+a.min>HOURS?'收工前时间不足':''
    return option('repeat-'+k,icon(jobIcons[k])+' '+n+'　'+cash(a.amount),msg||cash(a.price)+' × '+s.config.rate+' 倍 × '+a.trips+' 趟 − '+cash(a.cost)+' · 体力 −'+a.work+(a.commission?' · 已扣服务费 '+cash(a.commission):''),!!msg)
  }).join('')+actions(btn('orders','返回派单'))
}
export function ledger(s){
  const b=bill(s)
  return title('家庭账本','wallet')+`<div class="row"><span>余额</span><h3 id="ledgerBalance" class="green" style="margin:0">${cash(s.balance)}</h3></div>
    <div class="inset">${row('今日收入 / 运营支出','<span id="ledgerCost">'+cash(s.income)+' / '+cash(s.out)+'</span>')}${row('今日净赚 / 日均目标','<span id="ledgerEarnings">'+cash(gain(s))+'</span> / '+cash(daily(s.config)),'goldtext')}${row('今晚扣款',cash(b.total))}<small>${future(s)} · 每月固定支出 ${cash(fixed(s.config))}</small></div>
    <p>房贷 ${cash(s.config.mortgage)} / 10 日　车贷 ${cash(s.config.car)} / 20 日<br>日常开销 ${cash(s.config.living)} / 月，今日分摊 ${cash(b.spend)}</p>
    <div class="worklinks"><button data-act="food">${icon('meal')} 靠边吃饭</button><button data-act="garage">${icon('car')} 我的车辆</button></div>
    ${[0,2].filter(k=>lease(s,k)).map(k=>row(k===0?'电动车':'汽车',contractText(s,k))).join('')}
    <div class="cut"></div><p>家庭关系 ${s.family} / 100　体力 <span id="ledgerEnergy">${s.energy}</span> / 100<br>平台服务 ${s.score} 分　驾驶分 ${s.license} / 12　${s.code?'已办小哥码':'未办小哥码'}<br>熟悉门岗 ${s.known.length} 处　闯红灯 ${s.traffic} 次　碰撞 ${s.crashes||0} 次</p>
    <p class="dim">${s.skills.map((v,k)=>jobNames[k]+' '+v+' 趟').join('　')}<br>投简历 ${s.apps} / 4 次　${s.offer?'已获录用通知':'可去滨江软件园求职'}</p>
    ${s.origin?option('origin','出发之前 · '+escapeText(s.origin.name)+'，'+s.origin.age+' 岁',s.origin.held?'剩余持仓 '+cash(s.origin.held)+' · 可卖出':s.origin.arrears?'欠薪 '+cash(s.origin.arrears)+' · 查看经历':'查看赔偿和投资记录'):''}
    ${examLink(s)}
    ${option('tickets','交通违章 · '+unpaid(s).length+' 条待处理','查看抓拍、历史罚款和记分')}
    ${s.log.length?'<h3>今日流水</h3><div id="ledgerFlow">'+s.log.slice().reverse().map(a=>row(a.time+'　'+a.name,cash(a.amount),a.amount<0?'red':'green')).join('')+'</div>':''}
    ${s.history.length?'<h3>往日结余</h3>'+s.history.slice(0,7).map(h=>row('第 '+h.day+' 天 · '+h.done+' 趟',cash(h.net),h.net<0?'red':'green')).join(''):''}`+
    actions(btn('end','回家收工','gold','home',!!s.job)+btn('close','返回街头'),true)+(s.job?'<div class="note">完成或取消当前行程后才能收工</div>':'')
}
export function endPanel(s,choice=0){
  const b=bill(s),event=evening(s),next=forecast(s,choice)
  const late=s.minute>=1260
  const preview=event?`<h3>${event[0]}</h3><p>${event[1]}</p>${[0,1].map(i=>{
    const [name,m,love,tired]=event[i+2]
    return `<button class="option ${choice===i?'chosen':''}" data-act="evening-${i}" aria-pressed="${choice===i}"><span>${choice===i?'▸ ':''}${name}</span><small>${m===0?'无花费':(m>0?'+':'')+cash(m)} · 家庭 ${love>=0?'+':''}${love} · 明日体力${tired?' −'+tired:'不变'}</small></button>`
  }).join('')}`:`<p class="dim">${s.origin?homeMessage(s):messages[(s.day-1)%messages.length]}</p>`
  return title('今天就到这里？','home',s.minute>=HOURS?'':'close')+
  `<p>${time(s.minute)}　${s.minute<=1140?'赶得上和家人聊聊，家庭关系 +6。':late?'回到家已经很晚了，家庭关系 −7，明早体力只有 85。':'回来得有些晚，家庭关系 −2。'}</p>
  ${preview}
  ${training(s,s.day+1)?.charged?'<p class="notice">明天重考第 '+training(s,s.day+1).completed+' 天，预计体力已扣 40。</p>':training(s,s.day+1)?.finished?'<p class="notice">明早重考通过，恢复接单。</p>':''}
  <div class="inset">${row('今日工作净收入',cash(gain(s)))}${row('可用余额',cash(s.balance))}${row('生活开销',cash(-b.spend))}${b.mortgage?row('房贷还款',cash(-b.mortgage)):''}${b.car?row('车贷还款',cash(-b.car)):''}${next.extra?row(next.name,cash(next.extra)):''}${row('扣款后余额',cash(next.balance),next.balance<0?'red':'green')}<small>预计家庭关系 ${Math.max(0,Math.min(100,s.family+next.family))}　明日体力 ${next.energy}</small></div>
  ${s.origin?.held?option('sell-'+choice,'卖出持仓 · '+cash(s.origin.held),'转到可用余额，重新算今晚的账'):''}
  ${next.balance<0||s.family+next.family<=0?'<p class="red">余额不足或家庭关系归零，结账后本局将结束。</p>':''}`+actions((s.minute<HOURS?btn('close','再等等'):'')+btn('finish-'+choice,'确认收工','gold'),s.minute<HOURS)
}
export function summary(s){
  const h=s.summary
  const names={month:'在杭州撑过了一个月',debt:'还款日的缺口',burnout:'留一点时间给家人',hired:'重新写代码的早晨'}
  const copy={month:'三十天的账单都结清了。最后一笔划掉，你终于把闹钟往后拨了半小时。可以继续挑战下个月。',debt:'这次没能凑齐账单。你把手机里的账单一笔笔抄在纸上，给家里拨了个电话。',burnout:'无数个深夜之后，你决定先停下来，和家人好好谈谈。',hired:'第四次面试后，小团队发来了录用通知。'+(s.origin?.age??35)+' 岁，你重新领到了一张工牌。'}
  return title(s.ended?names[s.ended]:'第 '+s.day+' 天 · 收工','flag','')+
    (s.ended?'<p>'+copy[s.ended]+'</p>':'')+
    '<div class="inset">'+row('坚持天数',s.day+' 天')+row('今天完成',s.done+' 趟')+
    row('累计亲自完成',s.skills.reduce((a,b)=>a+b,0)+' 趟')+
    row('今日工作净收入',cash(gain(s)))+(h?.extra?row(h.name,cash(h.extra)):'')+(h?row('今晚账单',cash(-h.b.total))+row('今日结余',cash(h.net),h.net<0?'red':'green'):'')+row('余额',cash(s.balance),'goldtext')+row('家庭关系',s.family+' / 100')+'</div>'+
    actions((!s.ended||s.ended==='month'?btn('next',s.ended?'继续下个月':'睡一觉，明天继续','gold','play'):btn('new','重新开始','gold','play'))+btn('home','返回标题'))
}
export function result(s,msg=''){
  const a=s.record
  msg=msg||a.msg||''
  return title(a.food?.length>1?a.food.length+' 单送达 · '+a.food.filter(o=>!o.receipt.late).length+' 单准时':a.late?'超时 '+a.late+' 分钟':'准时完成！',jobIcons[a.k],'')+
    receipts(a)+
    (a.parcelStatus?'<p>'+a.parcelStatus+'</p>':'')+
    (msg?'<p class="dim">'+msg+'</p>':'')+
    (s.origin&&s.skills[a.k]===(a.food?.length||1)?'<p>'+firstShift(s,a.k)+'</p>':'')+
    (a.fare?'<p class="dim">'+fare(a)+' · 实跑 '+km(a.distance)+' km</p>':'')+
    '<div class="inset">'+row(jobNames[a.k]+(a.fare?' · 已扣服务费':' · 基础报酬'),cash(a.fee))+ (a.tip?row(a.food?'打赏与调整':'加单与事件',cash(a.tip)):'')+(a.assist?row('L2.9智驾服务费 · 7.5%',cash(-a.assist),'goldtext'):'')+(a.late?row('超时扣款',cash(-a.loss),'red'):'')+row(costName(s,a.k),cash(-a.cost))+row('本趟净赚',cash(a.net),'green')+'</div>'+
    (a.assist?'<small>L2.9智驾减少了约 '+(a.saved||0).toFixed(1)+' 点体力消耗。</small>':'')+
    row('体力 −'+a.work+'　服务分 '+(a.score>0?'+':'')+a.score,'余额 '+cash(s.balance))+
    '<p class="notice">今日净赚 '+cash(gain(s))+' / '+cash(daily(s.config))+'　'+(s.skills[a.k]>=3&&s.skills[a.k]-(a.food?.length||1)<3?'已解锁熟线':future(s))+'</p>'+
    actions(s.minute>=HOURS?btn('end','回家收工','gold'):btn('close','稍作休整')+btn('orders','继续接单','gold','phone'),s.minute<HOURS)
}
