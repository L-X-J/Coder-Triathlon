import {icon} from './icons.js'
import {btn,sq,title,actions,row,option,escapeText} from './components.js'
import {dist,metres,distance,length,district,spots,stops,destinations,sights,nearest,signaled,light} from './world.js'
import {hasOffer,hasAssist,topSpeed,needsRent,carOnline} from './fleet.js'
import {contractText} from './work-ui.js'
import {hungry} from './shift.js'
import {hasArrow,canTurnRight} from './signals.js'
import {destination,jobIcons,pickup,delivery,daily,time,cash,gain,HOURS} from './economy.js'
import {hold,inSolid} from './lanes.js'
import {parcelTask} from './parcels.js'
import {itinerary} from './delivery-ui.js'
import {nextPickup,earliestDue} from './delivery.js'
import {travelLine,nextLane} from './navigator.js'
import {arrived,droppingOff,dropoffSeconds,approach,range,guidance} from './simulation.js'
import {training,trainingText,courseDays,courseCost,canStartToday} from './licence.js'
import {driver} from './physics.js'
import {validFrame,lineDistance} from './red-light.js'
import {stageText,unpaid} from './traffic.js'
import mapData from './hangzhou.json?url'
import streetsData from './scene/fronts.json?url'

export function hud(is3D){
  return `<div class="glass dash"><div id="date"></div><button data-act="ledger" id="balance"></button><button id="vitals" data-act="food" aria-label="吃饭恢复体力" title="靠边吃饭"></button></div>
    <div class="hudbuttons">${sq('ledger','wallet','家庭账本')+sq('map','map','杭州地图')+sq('pause','pause','暂停')}</div>
    <button class="glass minimap" data-act="map" aria-label="展开地图"><canvas width="152" height="94" id="mini"></canvas><span id="area"></span></button>
    <div class="driveBar">${is3D?'<button class="glass" id="camera" data-act="camera" aria-label="切换跟车、第一人称或俯视镜头"></button>':''}
    <button id="driver" data-act="driver" class="glass" title="驾驶设置"></button></div>
    <button class="glass speed" id="speed" data-act="rates" aria-label="调整时间倍率" title="实时调速（数字 1–5）"></button>
    <a class="attribution" href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">© OpenStreetMap contributors</a>
    <button class="glass mission" id="mission"></button><div id="signal"></div>`
}
export function controls(){
  return `<div id="stick"><i>▲</i><i>▶</i><i>▼</i><i>◀</i><b id="nub"></b></div>
    <div class="glass shortcut"><kbd>WASD</kbd> 驾驶 <kbd>C</kbd> 镜头 <kbd>F</kbd> 切换驾驶 <kbd>M</kbd> 地图</div>
    <div class="glass laneSwitch" id="pedals" hidden><button id="brake">刹车 <kbd>Shift</kbd></button></div>
    <div class="glass laneSwitch" id="lanes" hidden>
      <button data-act="shift-0" id="inner" aria-label="从左侧超车"><span>↖</span>超车 <kbd>Q</kbd></button>
      <button data-act="shift-1" id="outer" aria-label="安全靠右"><span>↘</span>靠右 <kbd>R</kbd></button>
    </div>
    <div class="buttons"><button id="assist" class="btn"></button><button id="action" class="btn gold"></button></div>`
}
const el=id=>document.getElementById(id)
function set(id,html){
  const node=el(id)
  if(node._last!==html){node.innerHTML=html;node._last=html}
}
export function updateHud(s,d,t){
  const p=s.player,j=s.job,target=destination(s)
  const line=target?travelLine(s,d,target):[]
  el('play').classList.toggle('cockpit',s.camera==='first'&&!!el('camera'))
  el('play').classList.toggle('depart',s.day===1&&!s.total&&dist(p,spots[0])<85&&!d.moved)
  const at=arrived(s),visit=destinations.findIndex(q=>dist(p,q)<=range)
  set('date','第 '+s.day+' 天　'+time(s.minute)+'　'+s.weather)
  set('balance',cash(s.balance))
  set('vitals',icon('bolt')+' '+s.energy+'　'+icon('star')+' '+s.score+'　'+icon('heart')+' '+s.family+' <i>'+icon('meal')+'</i>')
  el('vitals').classList.toggle('hungry',hungry(s)||s.energy<=20)
  set('area',nearest(p).name||district(p))
  if(el('camera'))set('camera',s.camera==='first'?'第一人称':s.camera==='sky'?'2.5D 俯视':'3D 跟车')
  set('driver',s.wrong?'<span class="red">逆行中</span>':s.vehicle!==2&&!s.helmet?'<span class="red">没戴盔</span>':s.free?'自由驾驶':s.vehicle===2?'驾驶 · '+s.license+'分':'驾驶')
  const car=s.vehicle===2
  el('lanes').hidden=!!s.free||car||s.wrong
  el('pedals').hidden=!s.free
  el('inner').setAttribute('aria-pressed',String(!!s.pass))
  el('outer').setAttribute('aria-pressed',String(!s.pass))
  set('speed','<b>'+(d.velocity<0?'R ':'')+Math.round(d.kmh)+'</b> km/h <span>'+s.config.rate+'× ▾</span>')
  const task=j?.parcels?parcelTask(j):j?(j.step&&j.step<j.points.length-1&&j.k===2?'接朋友':(nextPickup(j)?pickup:delivery)[j.k]):target?(stops[s.waypoint]||(target.kind==='sight'?'观景':'附近单')):'平台派单'
  const due=j?earliestDue(j)-s.minute:0
  const remain=Math.sign(due)*Math.ceil(Math.abs(due))
  const count=j?.food?.length>1?(j.step+1)+'/'+j.points.length+' ':''
  const offer=!j&&hasOffer(s)&&!needsRent(s,2)
  const online=carOnline(s)
  const wait=online&&!offer
  const orderText=offer?'快车来单 · 查看':wait?'巡游中 · 等乘客':s.license?'查看附近派单':'2 份订单 · 停运中'
  el('mission').dataset.act=j||offer?'orders':target?'map':'orders'
  el('mission').classList.toggle('multi',!!count)
  set('mission',target&&!offer?`<strong>${icon(j?jobIcons[j.k]:'pin')} ${count}${task} · ${target.name}</strong><small>${at?'已到达':metres(length(line))}　${j?`<span class="${remain<8?'red':''}">${remain<0?'超时 '+(-remain):(count?'最早 ':'剩余 ')+remain} 分钟</span>`:'自由探索'}</small>`:
    `<strong>${icon('phone')} ${s.minute>=HOURS?'准备收工':orderText}</strong><small>${offer?'快车 '+cash(s.orders[2].fee)+' · '+(s.hail.until>s.minute?'剩 '+Math.ceil(s.hail.until-s.minute)+' 分钟':'引导单'):wait?'原地难等 · 空驶 '+cash(s.hail.cost):'今日 '+cash(gain(s))+' / '+cash(daily(s.config))}</small>`)
  const stopping=at&&(s.free||j?.k===2)&&(d.velocity||d.moved)
  const parked=stopping||at&&droppingOff(s)
  el('action').disabled=parked
  const act=parked?'':offer?'orders':target?(at?'interact':j?'orders':'map'):visit>=0?'visit-'+visit:'orders'
  el('action').dataset.act=act
  const prompt=stopping?'请刹车停稳':'停稳送达 '+Math.max(.1,dropoffSeconds-d.dwell).toFixed(1)+' s'
  set('action',parked?prompt:(offer?'查看快车':target?(at?task:j?'行程':'地图'):visit>=0?(stops[visit]||(destinations[visit].kind==='sight'?'观景':'附近单')):'接单')+'<kbd>E</kbd>')
  const smart=hasAssist(s)
  const browse=visit>=0&&visit<spots.length||offer
  el('assist').dataset.act=target?smart?'auto':'driver':wait?'cruise':browse?'orders':'end'
  el('assist').hidden=!!at
  el('assist').classList.toggle('on',d.auto)
  set('assist',target?smart?icon('route')+(d.auto?'接管智驾':'L2.9智驾')+'<kbd>空格</kbd>':'手动驾驶':wait?'去找客':browse?'接单':'收工')
  const {n,e,distance:gap}=approach(s)
  const cue=target&&!at?guidance(p,line):null
  const curb=j?.k===2&&line.length===2&&dist(p,target)<300
  const need=cue&&s.vehicle===2&&(gap<270||curb)?nextLane(s,line):-1
  const must=need>=0&&need!==s.lane
  const direction=need<0?'':need?'外道':'内道'
  const solid=s.vehicle===2&&!s.wrong&&inSolid(e,n,gap)
  const parking=s.wrong?'先结束逆行':s.lateral?'等变道完成':s.lane===0?(solid?'过实线后绕回外道':'向右并入外道 →'):'外道黄圈内停稳'
  const guide=curb&&!at&&cue?.turn!=='掉头'?'<div class="glass guide">'+parking+'</div>':cue?`<div class="glass guide">${cue.metres?metres(cue.metres)+'　':''}${cue.turn}${cue.road?' · '+cue.road:''}${direction?'　<span class="'+(must?'goldtext':'green')+'">'+direction+'</span>':''}</div>`:''
  const reasons={curb:'碰到路沿，反向驶出',queue:'跟车排队',exit:'出口有车，等候通行',yield:'路口让行',merge:'等待并线',impact:'碰撞停车',backing:'退让中，等前车通过'}
  const state=d.recovered>0?'已退到路口前，重新通行':reasons[d.reason]||
    (s.pass?s.pass.returning?'等空位靠右':'超车中':d.reroute>0?'已重新规划':s.lateral?'变道中':solid?'实线禁变道':car&&!s.wrong&&!s.turn?(s.lane?'外道 ↑ ↱':'内道 ↰ ↑'):'')
  let status=''
  if(signaled(n)&&gap>=hold(n,e)-10&&gap<245){
    const l=light(n,t),red=l.h!==e.h
    const arrow=s.vehicle===2&&hasArrow(n,e)
    const right=arrow?'<span class="'+(red?'red':'green')+'"> ↱ 右转'+(red?'红灯':'绿灯')+'</span>':red&&canTurnRight(n,e)?' · 右转让行':''
    status=`<span class="${red?'red':'green'}">● ${red?'红灯':'绿灯'} ${Math.ceil(l.left*10/s.config.rate)}s</span>${right}`
  }
  if(status&&s.camera==='first'&&!s.turn&&gap<hold(n,e)+26){
    const remaining=lineDistance(driver(s),n)
    status+=remaining<0?' · 已越线':' · 距线 '+remaining.toFixed(1)+' m'
  }
  if(state)status+=(status?'　':'')+state
  set('signal',guide+(status?'<div class="glass roadstate">'+status+'</div>':''))

}

export const credits=`<small class="credits"><a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">© OpenStreetMap contributors</a> · <a href="${mapData}" download="hangzhou.json">地图数据 · ODbL</a> · <a href="${streetsData}" download="fronts.json">街区</a> · <a href="/map-data.txt" target="_blank" rel="noopener">说明</a></small>`
const views=[
  ['西湖南岸','南山路拐过来，隔着树就能看见塔尖。'],
  ['钱江新城','太阳一样的金色球体，和旁边弯月形的大剧院凑成了日月同辉。'],
  ['钱江新城','绕到江边看看那片银色的月牙屋顶。'],
  ['奥体中心','从高处往下看，白色的花瓣围着一圈绿色赛场。'],
  ['奥体博览城','两座塔楼隔江望向钱江新城，在云端连成一道门。'],
  ['月轮山','山脚下，钱塘江大桥从塔旁伸向对岸。'],
  ['白堤东端','脚下是西湖。沿着白堤走，就往孤山去了。'],
  ['吴山','从河坊街往山上望，树梢之上那几层飞檐就是城隍阁。'],
  ['宝石山','一座细瘦的塔，跟南岸的雷峰塔隔湖相望。'],
  ['京杭大运河','沿着运河看过去，环球中心的尖顶特别好认。']
]
export const tourPresets=[
  {label:'白天',sky:{minute:540,weather:'晴'}},
  {label:'黄昏',sky:{minute:1070,weather:'晴'}},
  {label:'夜景',sky:{minute:1260,weather:'晴'}},
  {label:'阴天',sky:{minute:780,weather:'阴'}},
  {label:'雨夜',sky:{minute:1218,weather:'雨'}}
]
export function tourPanel(s,i,fromTitle=false,hour=null,graphics=''){
  const p=sights[i],n=destinations.indexOf(p)
  const period=hour??(s.weather==='雨'&&s.minute>=1150?4:s.weather==='阴'&&s.minute<990?3:s.minute<990?0:s.minute<1150?1:2)
  return `<div class="glass tourInfo"><small>杭 州　${String(i+1).padStart(2,'0')} / ${sights.length}　·　${views[i][0]}</small><h2>${p.name}</h2><p>${views[i][1]}</p>
      <div class="hours">${tourPresets.map(({label},index)=>`<button data-act="light-${index}" aria-pressed="${period===index}">${label}</button>`).join('')}</div>${graphics}</div>
    <div class="tourKeys"><span>拖动画面环顾 · 观景时暂停计时</span>
    <div>${btn('tour-'+(i+sights.length-1)%sights.length,'上一站')}${btn('backmap',fromTitle?'回标题':'回地图','gold')}${btn('tour-'+(i+1)%sights.length,'下一站')}</div>
    ${!s.job&&!fromTitle?btn('go-'+n,'导航到这里 · '+metres(distance(s.player,p)),'teal','route'):''}</div>`
}
export function mapPanel(s,is3D){
  const q=destination(s)
  return title('杭州地图','map')+
    `<div class="maphead"><span id="mapstreet">${district(s.player)} · ${nearest(s.player).name}</span>${is3D?btn('tour-0','3D 观景','teal','pin'):''}</div>
    <canvas id="bigmap" width="720" height="798" aria-label="杭州主城区地图"></canvas>
    <div class="mapkey"><span class="red">▲ 你</span><span class="green">━ 导航</span>${s.job?.food?.length>1?'<em>┅ 后续</em><button class="link" data-act="mapview">看全城</button>':'<em>● 地标</em><span>· 取送点</span>'}</div>`+
    (q?`<p>${s.job?s.job.k===2?'快车行程':'配送中':'目的地'}　<em>${q.name}</em>　<span id="mapdist">${metres(distance(s.player,q))}</span></p>`:'<small>点地图选最近的地点，也可以从下面选一个导航过去。</small>')+
    (s.job?.food?.length>1?itinerary(s.job,true):'')+
    '<div class="mapgrid">'+spots.map((p,i)=>option('spot-'+i,(i+1)+' '+p.name,stops[i]+' · <span data-dist="'+i+'">'+metres(distance(s.player,p))+'</span>',!!s.job)).join('')+'</div>'+
    '<h3>杭州地标</h3><div class="sightlist">'+sights.map((p,i)=>`<div class="row"><span>${p.name}</span>${is3D?'<button class="link" data-act="tour-'+i+'">观景</button>':''}<button class="link" data-act="spot-${destinations.indexOf(p)}" ${s.job?'disabled':''}>导航 · <span data-dist="${destinations.indexOf(p)}">${metres(distance(s.player,p))}</span></button></div>`).join('')+'</div>'+
    actions(btn('close','返回街头','gold')+(s.waypoint!==null?btn('clear','清除导航'):''),s.waypoint!==null)+credits
}
export function driving(s){
  const car=s.vehicle===2
  return title('驾驶设置',jobIcons[s.vehicle])+
    `<p>${contractText(s,s.vehicle)}<br>最高 ${topSpeed(s)} km/h${s.vehicle===0&&hasAssist(s)?' · 智驾 25 km/h':''}　${s.weather==='雨'?'下雨了，路滑减速。':''}</p>
    <div class="inset">${row('行驶方向',s.wrong?'正在逆行':'靠右行驶',s.wrong?'red':'green')}${car?row('驾驶分',s.license+' / 12'):row('头盔',s.helmet?'已戴好':'未佩戴',s.helmet?'green':'red')}</div>
    ${actions(btn('steering',(s.free?'切回车道驾驶':'自由驾驶 · 切到 1×')+' <kbd>F</kbd>','teal'))}
    <p>${s.free?'W 加速，A / D 连续转向，松开滑行。S 先刹车，停稳后继续按可倒车。按住 Shift 或「刹车」只制动。摇杆上下控制前进和倒车，左右转向。到站请自行刹停，开启智驾会切回车道驾驶。':'车道驾驶松开后逐渐刹停。自由驾驶可以转向、滑行和倒车。切换时会调到 1×，新单按当前倍率报价，已接单保留原价。'}</p>
    <p>${car?'内道直行或左转，外道直行或右转。'+(s.free?'':'用 ← →、A / D 或左右推摇杆提前变道，路口按住对应方向转弯。')+'实线变道、违反禁转标志罚 ¥100 记 1 分，逆行罚 ¥200 记 3 分，闯红灯罚 ¥150 记 6 分。电子抓拍自动扣款记分。':(s.free?'请在绿色车道内行驶。':'在绿色车道内，遇到慢车会找空位超车。按 Q 或点「超车」从左侧通过，按 R 提前靠右。')+'路口等前车先走。逆行、闯红灯、不戴头盔可能被拦停，路边没人也可能被抓拍。'}</p>
    <p>普通圆灯红灯时右转须让行，汽车遇红色右转箭头需停车。红灯请停在线前。游戏依次记录线前、整车越线、继续前移三个位置。碰撞会扣体力。</p>
    <p class="notice">${hasAssist(s)?'L2.9智驾会选道、让行和跟车。开启时驾驶体力消耗减少 35%，用过智驾的订单另扣 7.5%。':car?'原月薪低于 ¥15,000 的自有车和普通租车仅限手动驾驶。':'普通电动车和站点配车仅限手动驾驶，租用智驾款可开启 L2.9智驾。'}</p>`+
    actions(btn('garage','我的车辆','','car')+btn('rates','调速 · '+s.config.rate+'×','','clock'),true)+
    (car&&s.free?'':actions((car?'':btn('helmet',s.helmet?'摘下头盔':'戴好头盔',s.helmet?'':'teal'))+
      (s.free?'':btn('lane',s.wrong?'回到右侧':'切入逆向车道',s.wrong?'teal':'')),!car&&!s.free))+
    actions(btn('tickets','违章记录 · '+unpaid(s).length+' 条待处理','','book')+btn('close','回到路上','gold'))
}
function evidence(frames){
  if(!Array.isArray(frames)||frames.length!==3||!frames.every(validFrame))return ''
  const labels=['停止线前','整车越线','继续前移']
  return '<details><summary>查看红灯抓拍示意</summary><div class="captures">'+frames.map((f,i)=>{
    const tenths=Math.floor(f.t*100)%600
    const stamp=time(f.t/6)+':'+(tenths/10).toFixed(1).padStart(4,'0')
    return `<div><svg viewBox="0 0 42 48" aria-hidden="true">
      <rect width="42" height="48" rx="2" fill="#314352"/>
      <path d="M1 26H41 M13 26V48 M29 26V48" stroke="#ebf3ee" stroke-width=".9"/>
      <g transform="translate(${21+f.side-frames[0].side} ${26-f.u}) rotate(${f.angle*180/Math.PI})">
        <rect x="-3.55" y="-7.55" width="7.1" height="15.1" rx="1.6" fill="#76efcf"/>
        <path d="M-3 -4H3L2 -2H-2Z M-2 3H2L3 5H-3Z" fill="#15344a"/>
      </g>
      <circle cx="5" cy="5" r="2.4" fill="#ff514c"/>
    </svg>${labels[i]}<small>${stamp}</small></div>`
  }).join('')+'</div></details>'
}
const record=t=>`<div class="fine"><small>第 ${t.day} 天　${time(t.at)} · ${t.road} · ${t.how==='electronic'?'电子抓拍 · 已自动扣款记分':t.how==='camera'?'抓拍':'现场'}</small>${row((t.car?'网约车':'电动车')+' · '+t.label,cash(t.fine)+(t.points?' / '+t.points+' 分':''),t.paid?'':'red')}${evidence(t.evidence)}</div>`
function due(s){
  const items=unpaid(s)
  const points=items.reduce((v,t)=>v+t.points,0)
  const amount=items.reduce((v,t)=>v+t.fine,0)
  return `<div class="inset">${items.map(record).join('')}<div class="cut"></div>${row('合计待处理',cash(amount)+(points?' · 记 '+points+' 分':''),'goldtext')}${points&&s.license<=points?'<small class="red">处理后驾驶分用完，将停止网约车行程。可在这里确认重考。</small>':''}</div>`
}
export function ticketPanel(s,end=false){
  const old=s.tickets.filter(t=>t.paid).reverse()
  return title(end?'收工前处理违章':'违章记录','book',end&&s.minute>=HOURS?'':'close')+
    `<p>网约车剩余驾驶分　${s.license} / 12　·　已处理 ${old.length} 条</p>`+
    (end?'':examLink(s))+
    (unpaid(s).length?due(s)+actions(btn(end?'payend':'pay','核对并缴款','gold','wallet')):'<p class="green">没有待处理的记录。</p>')+
    (old.length?'<h3>历史记录</h3>'+old.map(record).join(''):'')+
    (end?'':actions(btn('close','返回街头')))
}
export function examLink(s){
  if(s.license)return ''
  return option('exam',trainingText(s),s.courseStart?'查看进度与复工日期':'确认后连续 15 天自动学习，每天体力 −40')
}
export function examPanel(s,stopped=false){
  const c=training(s)
  const begin=c.start||s.day+(canStartToday(s)?0:1)
  const back=begin+courseDays-c.credit
  const last=s.tickets.filter(t=>t.car&&t.paid).at(-1)
  return title(c.active?'驾照重考进度':'记满 12 分，网约车停运','car')+
    (stopped&&last?record(last):'')+
    (stopped?'<p>平台已经暂停你的网约车资格。在途车单会取消，已跑的里程照算成本。</p>':'')+
    '<p>重考要连续学习 '+courseDays+' 天，每天自动扣 '+courseCost+' 体力。期间不能跑网约车，可以接外卖和快递。</p>'+
    '<div class="inset">'+row('已完成',c.completed+' / '+courseDays+' 天')+
    row(c.active?'开始学习':'预计开始','第 '+begin+' 天'+(begin===s.day?'（今天）':begin===s.day+1?'（明早）':''))+
    row('恢复接单','第 '+back+' 天早上','green')+
    (c.active?'<small>'+trainingText(s)+'</small>':begin===s.day?'<small>确认后立即扣除 40 体力，今天还剩 '+(s.energy-40)+'。</small>':'<small>今天体力不足或已收工，明早起扣。</small>')+'</div>'+
    '<div class="note">自动扣款记分及重考时长为游戏设定。退出游戏不会推进天数。</div>'+
    actions(c.active?btn('close','继续跑单','gold'):btn('close','稍后再说')+btn('enrol','确认重考','gold'),!c.active)
}
export function roadside(s){
  const [line,lesson,reply]=stageText(s)
  return title('交警示意靠边','flag','')+
    `<small>第 ${s.stop.step+1} / 4 步　·　现场处理约 20 分钟</small>
    <p class="copline">${line}</p><p class="notice">${lesson}</p>${s.stop.step===2?due(s):''}`+
    actions(btn('confirm-'+s.stop.step,reply,'gold'))+
    '<div class="note">情节经过简化。真实执法以现场告知和决定书为准。</div>'
}
