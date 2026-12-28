import {extendRide,cents} from './fares.js'
import {places,gateNames,distance} from './world.js'
import {destination,quote,cash,rush,roadCost} from './economy.js'
import {currentMeal,eligible,foodType,readyDelay} from './delivery.js'
export {incident} from './incidents.js'

// Choices can change the wallet immediately, or the fee on the job still in progress.
function pick(title,detail,effects,after){
  return {title,detail,...effects,after}
}
const dialog=(title,text,...choices)=>({title,text,choices})
export function gate(s){
  const p=destination(s),j=s.job
  const friendly=p.gate==='friendly',strict=p.gate==='strict'
  const allowed=s.code&&!strict
  const side=(j.serial+p.id)%3===0
  if(currentMeal(j)?.meet)return dialog(p.name+' · 门口交接','你发了条消息，约好碰面的顾客就在入口等你。',
    pick('核对尾号，当面交餐','1 分钟',{min:1,delivered:true},'顾客接过袋子，冲你眨了眨眼。'))
  if(j.food&&p.kind==='office'){
    const known=s.known.includes(p.id)
    const min=known?2:5
    return dialog(p.name+' · 写字楼',known?'你认得配送入口。顾客发来消息：“放楼下取餐柜也行，记得发我柜号。”':
      '前台指了指闸机：“上楼要登记，旁边也有取餐柜。”顾客回了消息，同意放柜。',
      pick('扫码入柜，发送取餐通知','3 分钟',{min:3,delivered:true},'柜门锁好，顾客收到了取餐码。'),
      pick('登记后走货梯，当面交餐',min+' 分钟 · 服务分 +1',{min,score:1,delivered:true},'核对楼层和尾号，顾客当面接过了餐。'))
  }
  if(s.known.includes(p.id))return dialog('熟悉的面孔 · '+p.name,'你认得配送入口，直接把订单递给门岗核验。',
    pick('出示订单，按指引进门','熟悉门岗 · 2 分钟',{min:2},'省下排队的时间。'),
    pick('帮门岗整理错放的外卖','6 分钟 · 服务分 +3',{min:6,score:3},'正找餐的住户给你点了个好评。'))
  if(friendly)return dialog('门岗 · 熟门熟路','“小哥，往右拐，坐第二部电梯，头一部坏了。渴不？这儿有水。”保安师傅给你指了条近路。',
    pick('谢谢师傅，走连廊','用时 2 分钟',{min:2},'一路绿灯，电梯正好到了。'),
    pick('接杯水，顺便歇脚','用时 5 分钟 · 体力 +4',{min:5,energy:4},'冰凉的水下肚，缓过来了一点。'))
  const a=dialog(gateNames[p.gate]+' · '+p.name,
    strict?'“哎哎哎，刹车！你们几个怎么又往里冲？车放外头，登记。要不让业主给你开。”'+(side?'告示上写着东门有临时配送通道。':'东门正在检修，围挡上挂着锁。'):
    '“有小哥码没？有就扫一下。没有？后面排队啊。”队伍已经拐到公交站了。'+(s.code?'你已在市民中心办过码。':'空闲时可以去市民中心免费办码。'))
  if(allowed)a.choices.push(pick('出示杭州小哥码','用时 1 分钟',{min:1},'核验成功，保安抬杆放行。'))
  if(strict)a.choices.push(pick('绕到东门','观察告示，通道开放时更快',side?{min:3}:{min:14,energy:-2},side?'配送通道很畅通。':'东门果然锁着，只能原路折返登记。'))
  a.choices.push(pick('登记后步行送入','用时 8 分钟 · 体力 −2',{min:8,energy:-2},'登记完楼栋，上楼多走了几步。'),
    pick('联系业主远程放行','接通只要 3 分钟，没人接则要等 12 分钟',j.roll<.65?{min:3}:{min:12},j.roll<.65?'业主按了开门键。':'响了两遍都没人接，最终还是排队登记。'),
    pick('趁开门跟车进去','有被保安拦下的风险',j.roll<.7?{min:16,score:-5,sneak:true}:{min:1,sneak:true},j.roll<.7?'保安把你拦下，登记完才肯放行。物业还投诉了。':'这次没被拦下，心却一直跳。'))
  return a
}
const meals=[
  ['别敲门，也别打电话','备注写着“宝宝刚睡，千万别敲”。门把手上却已经挂了三袋外卖。',
    ['放门边垫好，拍照发消息','3 分钟 · 服务分 +1',{min:3,score:1},'对方回了一个轻轻的“谢谢”。'],
    ['挤上门把手','1 分钟 · 有洒汤风险',{min:1,tip:-5,score:-3},'门一开，最底下那杯豆浆翻了。']],
  ['一楼还是十一楼','订单是 1 楼，电话那头说：“哎哟，漏打了个 1。是十一楼。电梯坏了，你腿脚快，帮帮忙呗。”',
    ['爬上十一楼','9 分钟 · 体力 −5 · 加 ¥6',{min:9,energy:-5,tip:6},'客户塞来一瓶冰水，补了跑腿费。'],
    ['协商在楼下交接','5 分钟 · 服务分 −1',{min:5,score:-1},'他穿着拖鞋下了楼，嘴里还嘟囔着。']],
  ['送给一只橘猫','顾客说：“人不在，放门口就好。”一只胖橘正伸爪子扒拉餐袋。',
    ['挂高一点，发张照片','2 分钟 · 服务分 +2',{min:2,score:2},'客户说橘猫是楼上惯犯。'],
    ['请邻居抱走猫，放好餐再拍照','6 分钟 · 体力 +2',{min:6,energy:2},'猫被抱回家了，顾客收到了取餐照片。']],
  ['同一个楼号','顾客问：“我在南区，你是不是走到北区了？”你抬头一看，小区的南北两区各有一幢 3 号楼。',
    ['向门岗核对楼幢','4 分钟 · 服务分 +1',{min:4,score:1},'你沿门岗指的连廊赶到南区，交了餐。'],
    ['到另一栋门口碰面','7 分钟 · 体力 −2',{min:7,energy:-2},'客户终于认出你手上的袋子。']],
  ['能顺手扔垃圾吗','“反正你也下楼，帮我带一下呗。”还没接过饭，顾客先从门缝里递出两大袋滴着水的垃圾。',
    ['解释餐箱卫生要求','1 分钟',{min:1},'顾客点点头，自己拎下了楼。'],
    ['送完单单独帮忙','6 分钟 · 体力 −2 · 加 ¥4',{min:6,energy:-2,tip:4},'下楼又折返洗了手，手机跳出一笔打赏。']],
  ['给自己过生日','门口放着一张纸：“可以祝我生日快乐吗？今天一个人过。”',
    ['隔着门唱两句','3 分钟 · 服务分 +3',{min:3,score:3},'里面传来笑声，你也笑了。'],
    ['在平台留言祝福','1 分钟 · 服务分 +1',{min:1,score:1},'聊天框多了一朵小花。']]
]
const boxes=[
  ['没接通的六个电话','“打个屁啊，这家从来不接电话，扔我这儿得了。”驿站老板腾出一个空格子。可面单上写着“务必上门”。',
    ['发消息等确认','6 分钟 · 服务分 +2',{min:6,score:2},'对方在开会，回复同意暂存。'],
    ['直接放驿站','1 分钟 · 投诉风险',{min:1,score:-6,tip:-4},'对方投诉未征得同意，平台扣了服务分。']],
  ['六楼的猫砂','“放门口就行。”你看了眼地址，六楼，没电梯。再看后箱，整整三箱猫砂。',
    ['借爬楼车','7 分钟 · 体力 −2',{min:7,energy:-2},'门岗借的爬楼车帮了大忙。'],
    ['分几趟扛上去','4 分钟 · 体力 −6 · 加 ¥3',{min:4,energy:-6,tip:3},'你喘得说不出话，住户给了辛苦费。']],
  ['货到付款的惊喜','“我没买啊！上回那盒就花了我三百多。”大爷眯着眼看了半天。面单写着货到付款。',
    ['核对订单，协助拒收','5 分钟 · 服务分 +3',{min:5,score:3},'大爷的女儿打来电话道谢。'],
    ['联系站点处理','3 分钟 · 少 ¥2',{min:3,tip:-2},'退回站里，少算一件。']],
  ['两个陈先生','同楼层同姓，取件人报的尾号和你手里的包裹不一样。',
    ['重新核对手机号','3 分钟 · 服务分 +2',{min:3,score:2},'隔壁房门打开，另一位陈先生出来了。'],
    ['按门牌交给他','1 分钟 · 可能错投',{min:1,score:-4,tip:-5},'跑了趟回头路，还赔了一张运费券。']],
  ['融化倒计时','冷链泡沫箱开始渗水，客户临时说要两个小时后才回家。',
    ['联系客户交给邻居冷藏','4 分钟 · 服务分 +1',{min:4,score:1},'邻居腾出半格冰箱。'],
    ['送回站点冷柜','9 分钟 · 体力 −2',{min:9,energy:-2},'站长签字确认，安排稍后再投。']],
  ['当场试穿','顾客拎出七条长裙：“小哥等等，我试完了你再把不要的拿回去。”',
    ['说明退件要单独下单','2 分钟',{min:2},'你教她在手机上预约了上门取件。'],
    ['等她试完再揽收','13 分钟 · 加 ¥8',{min:13,tip:8},'退了六条，今天的揽件指标有了。']]
]
const rides=[
  ['顺路再接个人','乘客刚坐稳就指着禁停路段：“我朋友马上来，停一下嘛。”',
    ['请他加途经点，约在停车区','增加一站 · 加 ¥9 · 延时 10 分钟',{min:2,tip:9,extend:10,via:true},'朋友正赶去上客区，行程已更新。'],
    ['说明情况，按原路线走','2 分钟 · 服务分 −1',{min:2,score:-1},'乘客让朋友另叫一辆，脸色不太好。']],
  ['隔着一道护栏','乘客在主路，你在辅路，两人隔着护栏面对面看着对方。',
    ['约在前面安全上车点','5 分钟 · 服务分 +1',{min:5,score:1},'终于接上了，乘客核对了车牌。'],
    ['绕一圈去接','10 分钟 · 额外油费 ¥3',{min:10,money:-3},'车开了一公里，两个人却只差十米。']],
  ['我不坐，蛋糕坐','一只三层奶油蛋糕被递进后座，订单上的人却没打算上车。',
    ['请下单人随车护送','4 分钟 · 服务分 +1',{min:4,score:1},'下单人坐进后排，把蛋糕扶稳了。'],
    ['等店员来随车','8 分钟 · 加 ¥5',{min:8,tip:5},'店员坐进后排，嘱咐你开慢一点。']],
  ['空调开到十六度','副驾一上来就嚷，“这车里跟蒸笼一样，空调开大点能费几个钱？”后座已经把外套裹上了。',
    ['调整分区出风口','2 分钟 · 服务分 +2',{min:2,score:2},'车里终于安静下来。'],
    ['按乘客要求调低','额外能耗 ¥2',{money:-2},'后座默默拉紧了拉链。']],
  ['导航里的断头路','“我天天打车走这儿，你糊弄谁呢？”乘客拿手机指着一条刚封起来的路。',
    ['请乘客确认变更路线','3 分钟 · 服务分 +2',{min:3,score:2},'乘客看见围挡，自己按下确认。'],
    ['直接绕开施工路段','1 分钟 · 投诉风险',{min:1,score:-4,tip:-3},'乘客投诉绕路，平台调整了账单。']],
  ['一车的折叠椅','乘客来上车，手里提着一大袋折叠椅，后备箱还有你的装备。',
    ['整理后备箱再装车','5 分钟 · 体力 −2 · 加 ¥4',{min:5,energy:-2,tip:4},'椅子刚好放下，后视镜也没挡住。'],
    ['请他把大件单独托运','3 分钟',{min:3},'他请同事把椅子带了回去。']]
]
export function story(s){
  const j=s.job,[title,text,...answers]=[meals,boxes,rides][j.k][j.scenario]
  if(j.k===2&&j.scenario===2&&destination(s).kind!=='shop'){
    return dialog('后排安全带在哪儿？','乘客坐进后排，“师傅，插扣是不是被座套挡住了？”',
      pick('停车帮忙找出插扣','2 分钟 · 服务分 +1',{min:2,score:1},'从座垫缝里翻出了插扣，乘客系好了安全带。'),
      pick('请乘客换到另一侧系好','1 分钟',{min:1},'后排咔哒一声，可以出发了。'))
  }
  const result=dialog(title,text,...answers.map(a=>pick(...a)))
  if(j.k===2&&j.scenario===0&&!j.step&&!j.legacy){
    const [start,end]=j.points.map(id=>places[id])
    const via=extraStop(j)
    const extra=distance(start,via)+distance(via,end)-distance(start,end)
    const cost=roadCost(2,extra,j.rate)
    // Keep the old marginal fare on a trip already accepted before service fees.
    const updated=j.fare?extendRide(j,extra):null
    const price=updated?cents(updated.price-j.price):Math.round((Math.max(7,(j.loaded+extra)*.0016)-Math.max(7,j.loaded*.0016)+.8)*10)/10
    const tip=updated?0:cents(price*j.rate)
    Object.assign(result.choices[0],{extra,updated,tip,cost,detail:'经'+via.name+' · 到手加 '+cash(price)+' × '+j.rate+' · 延时 10 分钟'})
  }
  return result
}
export function parcel(s){
  const j=s.job,ok=j.serial,station=places[j.points[1]]
  const codes=[ok,ok+10>9999?ok-10:ok+10,ok===9999?ok-1:ok+1]
  const ix=ok%3
  return dialog('扫描面单','站长扯着嗓子喊：“'+station.name+'那笼，尾号 '+ok+'！把它放外面，别又压底下了。”',...codes.slice(ix).concat(codes.slice(0,ix)).map(n=>
    pick('面单  '+n,'',n===ok?{min:4}:{min:11,energy:-2},n===ok?'一次扫对了，装车完毕。':'分拣机亮红灯，重新装车多花了 7 分钟。')))
}
export function ready(j){
  if(j.food){
    const o=currentMeal(j),p=places[o.from]
    return ['“'+o.serial+'，'+p.dish+'。别拿错了啊！”',
      '“'+p.dish+'好啦！小票在袋子上，核一下尾号。”',
      '“取餐架靠窗那排，'+o.serial+' 就是你的。”',
      '“'+p.dish+'在这儿，袋口封好了啊。”'][j.extraTime]
  }
  return [
    '“尾号 '+j.serial+'？拿走拿走，筷子在袋里了！”',
    '“小哥，来得巧，刚出锅！汤我给你套了两层。”',
    '“取餐架第二排，贴黄签那袋就是。”',
    '“哎，别急着走，这瓶可乐也是他的！”'
  ][j.extraTime]
}
export function kitchen(s){
  const j=s.job,p=destination(s)
  const wait=j.food?Math.max(1,readyDelay(s,currentMeal(j))):[7,10,12,8][j.extraTime]
  const type=foodType(p)
  const quotes={
    drink:'“前面公司团购二十多杯，封口机偏偏卡了。你这杯还得等会儿！”',
    snack:'“这屉刚卖空了，下一锅还没好。小哥，你先坐会儿？”',
    noodle:'“我知道你急，灶上就这两口锅，先来后到啊！”',
    meal:'“刚才那位拿错袋了，给你重做。对不住，小哥。”'
  }
  const report=Math.max(0,wait-2),help=Math.max(1,wait-3)
  const a=dialog(p.name+' · 餐还没好',j.food?quotes[type]:[
    '“催个屁啊！就俩灶，前头还有三碗面。”老板把勺子往锅沿上磕了两下。',
    '“马上马上，就差那个菜。”你往后厨瞄一眼，厨师刚把冻肉从冰柜里拿出来。',
    '老板抓了抓头发，“完了，这单怎么没打出来？小哥，给我十来分钟，算我欠你的。”',
    '“刚才那个骑手把你这份拿错了。我再给你炒一碗，成不？”'
  ][j.extraTime],
    pick('报备出餐慢，等一会儿','等 '+wait+' 分钟'+(report?' · 这单顺延 '+report+' 分钟':''),{min:wait,extend:report},'核对完尾号，老板把袋子递了过来。'),
    pick('我帮忙装袋，您先做我的','等 '+help+' 分钟 · 体力 −2',{min:help,energy:-2},'你搭了把手，拎上袋子赶紧走了。'),
    pick('打给顾客，换份现成的','3 分钟 · 贴 ¥3 差价',{min:3,money:-3},'“行，就换你说的那份。麻烦你了。”'))
  const next=j.food?j.points.findIndex((_,i)=>eligible(j,i)):-1
  if(next>=0)a.choices.push(pick('先送去'+places[j.points[next]].name,'回头再取，原来的时限不变',{priority:next},''))
  return a
}
export const messages=[
 '老婆：早上面试那边回话了吗？孩子给你留了两个煎饺。',
 '女儿：爸爸，今天老师问你的职业，我说你会写代码，也认识全杭州的路。',
 '招聘软件上，昨天那句“薪资能再谈谈”还是已读。',
 '老婆：房贷扣款的卡我查过了。咱们一起算算还差多少。',
 '前同事：我们组也散了。滨江那边有个团队还在招人，你试试。',
 '女儿：明天要画全家福，你能早点回来当我的模特吗？',
 '老婆：晚饭在锅里。今天辛苦了，别忘了给车充电。'
]

export function extraStop(j){
  const [start,end]=j.points.map(i=>places[i])
  const estimate=p=>distance(start,p)+distance(p,end)
  const list=places.filter(p=>p!==start&&p!==end&&['office','metro','park','flat'].includes(p.kind))
  return list.sort((a,b)=>estimate(a)-estimate(b))[0]
}

export function stack(s){
  const j=s.job,first=places[j.points[1]]
  const to=places.filter(p=>p.kind==='flat'&&p!==first).sort((a,b)=>distance(a,first)-distance(b,first))[0]
  const added=distance(first,to)
  const order=quote(0,distance(places[j.points[0]],to),1,rush(s.minute),s.weather==='雨',s.config.level,s.score,j.rate)
  const minutes=Math.ceil(added/300)+9
  return dialog('再带一单？','你刚要扣上餐箱，手机又响了。还是这家店，送到'+to.name+'。多跑 '+(added/1000).toFixed(1)+' 公里，那边是'+gateNames[to.gate]+'。两单一起算时间。',
    pick('接了，一起送','再赚 '+cash(order.price)+' × '+order.rate+' = '+cash(order.fee)+' · 顺延 '+minutes+' 分钟 · 体力 −2',{add:to.id,extra:added,cost:roadCost(0,added,order.rate),tip:order.fee,extend:minutes,min:2,energy:-2},'两份都装稳了，先送原来那份。'),
    pick('算了，这单别迟到就好','路线和时限不变',{},'加单给了隔壁那位小哥。'))
}
