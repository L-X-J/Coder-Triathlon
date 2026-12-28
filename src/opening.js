import {icon} from './icons.js'
import {btn,actions,title,row,escapeText,sq} from './components.js'
import {cash,daily,fixed,jobNames,jobIcons} from './economy.js'
import {needsRent} from './fleet.js'
import {places} from './world.js'
import {sequence,families,deals,stockSale} from './origin.js'

const contacts=['妈','老婆','老婆','女儿','老婆']
const familyScenes=[
  ['妈发来一段语音','“小区门口板栗熟了。你不是爱吃吗？我给你寄了点，别忘了取。”','她老问你在杭州过得好不好。你每次都说挺好，这回也一样。','我挺好的，您别老惦记我。','下班给您打电话，教我怎么炒。'],
  ['她刚签了合同','“房东同意降两百啦！哦对了，我那个转正名额又往后推了。今晚吃顿好的，先庆祝省两百。”','你想告诉她今天发生的事。手机捏热了，最后只发了句吃什么。','去吃你爱吃的那家拌川。','我来买菜，回家做。'],
  ['两道杠','“老公，你看！两道杠！我又测了一次，还是两道。我怀孕了！”','盼了这么久，第一句该说什么，你练过好多次。“我被裁了”四个字，打了又删。','我要当爸爸了！晚上早点回。','明天我陪你去医院。今天先报个喜。'],
  ['女儿借你的工牌','“爸爸，明天班里讲家长的工作，我能带你的工牌吗？我跟同桌说你会做游戏。”','打了个“好”又删掉。十分钟前，你把那张蓝色卡片交还给了前台。','卡在公司呢，给你带张照片吧。','今晚回去，咱俩画一张新的。'],
  ['家长群里一张表','“老大秋游要请家长帮忙，老二同一天开家长会。你那天还发版吗？”','上一次你答应了要去，临时上线，空了一张小板凳。这次倒有了时间。','你挑一个，剩下的我来。','都记下了。这回我一定到。']
]
const sampleCompany=['云杉互联','橙湾科技','桥西数科']
const tickers=['云岫智算','潮生微电','逐浪机器人']
const layoffs=[
  ['刚开完站会。你电脑上还跑着昨晚没跑完的测试。','“进小会议室一下。别带电脑，工牌带上。”'],
  ['早上还在群里收下周排期，午饭后，你突然被移出了项目群。','“今天就交接吧。代码仓库已经收权限了，把文档发给小刘。”'],
  ['同事把你叫到茶水间，偷偷问你门禁还能不能刷。你试了两次，都是红灯。','“不是卡坏了。名单上有你。来签一下离职交接表。”']
]
const jobSearch=[
  '“技术没问题。就是我们组最老的才 29，您来了怕是跟他们聊不到一块儿。”',
  '“简历我推了。对面一看毕业年份，就让我先放人才库。哥，真不是我没帮你说。”',
  '“八千能接受吗？周六也得来。要不这样，你先回去等消息。”'
]
const speak=(who,words)=>`<p class="spoken"><b>${who}</b>${words}</p>`
const detail=(key,value,color='')=>`<div class="slip">${row(key,value,color)}</div>`
function history(o,c){
  const zone=escapeText(o.zone),model=escapeText(o.model)
  const home=o.rental?'你在'+zone+'租了套房。门锁用的是前一个租客留下的密码。':
    o.paid?'你在'+zone+'有套不用再还贷的房子。':
    o.zone.includes('青山湖')?'2023 年，'+([1,2].includes(o.family)?'为了结婚，你们':'你')+'在临安青山湖买下这套房。楼上同户型刚成交，价格只剩当年的一半。月供还是 '+cash(c.mortgage)+'。':
    '你在'+zone+'买的房子每月要还 '+cash(c.mortgage)+'。厨房里那面墙，到现在也没舍得贴砖。'
  const car=c.noCar?'这些年挤地铁惯了。你打开租车软件，算了算，光是普通车每月就要 2,800 块。':o.tesla?'2025 年 6 月，赶上五年零息，你付了 79,900 元首付提了辆特斯拉 Model Y。现在每月还要还 3,060 元。':
    c.car?'楼下那辆'+model+'，每个月还得还 '+cash(c.car)+'。':'楼下那辆'+model+'没车贷，仪表盘上的划痕是你第一次搬家时蹭的。'
  return `<p>${home}</p><p>${car}</p>`
}
function chat(o){
  const [heading,words,after,a,b]=familyScenes[o.family]
  const lead=o.family===1&&!o.rental?'“咱们的婚礼照片洗出来啦。对了，我那个转正名额又往后推了。今晚还回来吃饭吗？”':words
  return {heading:o.family===1?'今晚回来吃饭吗？':heading,copy:`<div class="chat"><span>${['妈','❤','❤','囡','❤'][o.family]}</span><div><small>微信 · ${contacts[o.family]}</small><p>${lead.slice(1,-1)}</p></div></div><p>${after}</p>${o.family===2?'<div class="unsent" aria-label="没发出去的消息，我被裁了"><span>我被裁了</span><i></i><small>未发送</small></div>':''}`,choices:[a,b+' <small>家庭 +2</small>']}
}
function chart(o,collapse){
  const prices=collapse?[48,56,52,69,77,75,94,100,87,76,83,61,54,59,43,35,100-o.drop]:
    [22,24,21,28,39,35,48,46,58,64,60,71,83,78,85,96,100]
  const coords=prices.map((n,i)=>[i*20,72-n*.64])
  const line=coords.map(p=>p.join(',')).join(' ')
  const center=collapse?7:16
  return `<div class="stock ${collapse?'loss':''}"><div class="row"><b>${tickers[o.variant]} <small>虚构个股</small></b><strong>${collapse?'−'+o.drop+'%':'涨到新高'}</strong></div>
    <svg viewBox="0 0 320 80" aria-hidden="true">
    <path d="M0 24H320M0 45H320M0 66H320" stroke="#ffffff26"/>
    <polygon points="0,78 ${line} 320,78" fill="currentColor" opacity=".11"/>
    <polyline points="${line}" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linejoin="round"/>
    <circle cx="${center*20}" cy="8" r="4" fill="#ffcd68"/>
    <path d="M${center*20} 16V76" stroke="#ffcd68" stroke-dasharray="3 4"/>
    <text x="${center*20-6}" y="20" fill="#ffda8b" font-size="11" text-anchor="end">${collapse?'满仓买入':'当前股价'}</text></svg>
    ${row(collapse?'持仓市值':'满仓投入',cash(collapse?o.value:o.invested))}</div>`
}
function scene(s,id){
  const o=s.origin,c=s.config
  const name=escapeText(o.name),salary=cash(o.salary),v=o.variant
  const common={time:'10 月 8 日 · 滨江',set:'desk',music:'pass'}
  switch(id){
    case 'keys':return {set:'room'+[1,2,2,3,4][o.family],time:'2026 · 杭州',heading:'两把钥匙',music:'home',
      copy:`<p class="nameTag">${name}　${o.age} 岁　·　${families[o.family]}</p>`+history(o,c)+detail('原月薪 / 每月固定开支',salary+' / '+cash(fixed(c))),
      choices:['去公司上班']}
    case 'office':return {...common,heading:'最后一次打卡',
      copy:`<p>${layoffs[v][0]}</p>`+speak('人事',layoffs[v][1])+speak('人事','“公司决定裁掉你这个岗位。今天是最后一天。”')+
        detail(sampleCompany[v]+' · 研发部','在职 '+o.years+' 年'),choices:['等等，工资和赔偿怎么算？']}
    case 'answer':return {...common,set:'meeting',heading:o.deal?'白纸黑字':'一毛钱都没有？',
      copy:o.deal===0?speak(name,'“七月、八月、九月，整整三个月没发工资。现在你说裁就裁，赔偿呢？”')+
        speak('老板','“我赔你妈个逼！你们就是一群蛀虫，天天假装努力！”')+
        '<p>他把门甩上了。玻璃墙外，几个工位上的人齐刷刷低下了头。</p>':
        o.deal===1?speak('人事','“这次是公司违法解除。按你在这儿的年限，赔 2N，写进协议。”')+
        speak(name,'“去年让我带的新人，今天就是他接我的活？”')+'<p>她没抬头，把盖好章的那一份推了过来。</p>':
        speak('老板','“最多两个月。你知道公司现在这鸟样，再多真没有了。”')+speak(name,'“昨晚两点你还让我改线上故障。那会儿怎么不跟我说？”')+'<p>他把手机翻过来扣在了桌上。</p>',
      choices:[o.deal?'核对到账金额':'拿回自己的东西']}
    case 'terms':return {...common,heading:o.deal?'手机响了一声':'最后一张工资条',
      copy:o.deal?`<p>银行短信显示，${deals[o.deal].slice(2)}到账。你在电梯里把那串数字数了两遍。</p>
        <div class="slip">${row('手头存款',cash(o.before))}${row(o.deal===1?salary+' × '+o.years+' 年 × 2':salary+' × 2 个月','+'+cash(o.payout),'green')}${row('可用现金',cash(o.before+o.payout),'goldtext')}</div>
        <p>“省着点花，至少能安心找阵子工作吧。”</p>`:
        `<p>纸箱里只有半包挂耳咖啡、一个键盘，还有工位上那盆快死的绿萝。</p><div class="slip">${row('公司赔偿','¥0','red')}${row('拖欠工资 · 3 个月',cash(o.arrears),'red')}${row('实际可用',cash(o.before),'goldtext')}</div><p>工资没到账，明天也不用来了。</p>`,
      choices:['打开刚收到的微信']}
    case 'message':return {time:'10 月 8 日 · 电梯口',set:'lift',music:'home',...chat(o)}
    case 'arrears':return {...common,set:'lift',time:'10 月 8 日 · 公司楼下',heading:'群里还有七个人',
      copy:speak('前同事阿哲','“你也没拿到？我这儿还有考勤表。要不要一起把欠薪的事理一理？”')+'<p>你从回收站里翻出工资条。以前每天都嫌工作群吵，现在连一张截图都舍不得删。</p>'+
        detail('还没拿到的工资',cash(o.arrears),'red'),choices:['把工资条和考勤表存好','先给几个同行打电话问岗位']}
    case 'trial':return {time:'10 月 9 日 · 深夜',heading:'原来这么容易？',set:'trial',music:'market',
      copy:'<p>前同事群里有人晒收益。你写了几行选股代码，拿 '+cash(o.trial)+' 试了试。没几天，居然赚了。</p>'+
        detail('小仓位卖出 · 已赚','+'+cash(o.profit),'green')+
        speak(name,['“我写了这么多年的算法，总比群里这帮瞎猜的强吧。”','“早知道这么好赚，我还熬什么夜、修什么破故障？”','“这模型我自己写的，涨不涨，我还不清楚？”'][v]),
      choices:['打开自选股']}
    case 'peak':return {time:'10 月 14 日 · 开盘',heading:'再晚就上不了车了',set:'peak',music:'market',
      copy:'<p>行情大涨。群里刷着“还能翻倍”。你把赔偿、存款和刚赚的钱全转了进去。</p>'+chart(o,false),
      choices:['全部买入 · '+cash(o.invested)]}
    case 'crash':{
      const partial=stockSale(o,c,true)
      return {set:'trading',time:'10 月 30 日 · 收盘前',heading:'山顶上只剩你了',music:'pass',
        copy:chart(o,true)+`<p>当初投了 ${cash(o.invested)}，现在亏了 <em>${cash(o.invested-o.value)}</em>。卖出按钮点开又关上。下个月的账单可不会等你回本。</p>`,
        choices:['全部卖掉，拿回 '+cash(o.value),...(partial.held>0&&partial.cash>0?['先卖 '+cash(partial.cash)+' 顶一个月开支']:[])]}
    }
    case 'rejected':return {set:'search',time:'10 月 31 日 · 招聘软件',heading:'“有消息再联系”',music:'pass',
      copy:`<p>${name}，${o.age} 岁，程序员。投了 ${[47,62,39][v]} 份简历。最后一次对话，停在了上周五。</p>`+
        speak(o.age>=35?(v===1?'前同事':'招聘方'):'招聘方',o.age>=35?jobSearch[v]:'“岗位先冻结了。等明年有了名额，我再帮你问问。”')+
        speak('阿哲','“我白天跑快递，饭点送餐，晚上开车接人。你要是想试试，明早南山路见。”'),choices:['回他一句“我来”']}
    case 'street':return {set:'lake',time:'11 月 1 日 · 南山路集合点',heading:'铁人三项，先跑哪一项？',music:'city',
      copy:(o.family===2?'<p>你跟老婆说“去上班了”。她发来一张小袜子的照片。到了南山路，阿哲已经替你领好了送餐箱。</p>':'<p>阿哲在南山路口冲你挥手，递来一个饭团。“先垫垫。第一单别慌，有事打我电话。”</p>')+
        detail('手头现金 / 每天要净赚',cash(s.balance)+' / '+cash(daily(c)))+
        '<small>外卖先租电动车，快递站有配车。'+(c.noCar?'跑网约车得先租辆车。':'')+(s.orders[2].fare?'快车 ¥'+s.orders[2].base.toFixed(2)+'/km，报价已扣 '+s.orders[2].fare.pct+'% 服务费。':'')+'</small>',
      choices:s.orders.map((order,i)=>`${icon(jobIcons[i])} ${jobNames[i]} <small>${needsRent(s,i)?'先选租车':places[order.points[0]].name}</small><strong>${cash(order.fee)}</strong>`)}
  }
}

export function chapter(s,playing){
  const o=s.origin,id=o.step,list=sequence(o),page=scene(s,id)
  const number=list.indexOf(id)+1
  const card=`<div class="reel reel-${page.set}" aria-hidden="true"></div>
    <div class="filmHead"><span><b>序章</b>　${String(number).padStart(2,'0')} / ${list.length}</span>
      <nav>${sq('score',playing?'sound':'mute',playing?'关闭音乐和音效':'开启音乐和音效')}${btn('putaway','存档退出','miniBtn')}${id==='street'?'':btn('skip','跳过','miniBtn')}</nav></div>
    <div class="dialogue ${id==='street'?'workChoice':''}">
      <div class="chapterTime">${page.time}</div>
      <h2>${page.heading}</h2>
      <div class="lines">${page.copy}</div>
      <div class="beats">${page.choices.map((text,i)=>btn('beat-'+id+'-'+i,text+(page.choices.length===1?icon('arrow'):''),i===0&&id!=='street'?'gold':'')).join('')}</div>
    </div>`
  const next=list[number]
  return {card,music:page.music,nextSet:next?scene(s,next).set:null,count:page.choices.length}
}
export function skipPanel(s){
  const o=s.origin
  const unsold=o.deal&&sequence(o).indexOf(o.step)<=sequence(o).indexOf('crash')
  return title('直接去接第一单？','route','backstory')+
    '<p>本局的裁员结果会保留。'+(unsold?'赔偿线会先经历炒股亏损，然后全部卖出。':'还没做的对话选择会采用第一项。')+'这段经历可以在家庭账本里回看。</p>'+
    actions(btn('backstory','接着看')+btn('fast','跳到接单','gold'),true)
}
export function originPanel(s){
  const o=s.origin
  return title('出发之前','id','ledger')+
    `<h3>${escapeText(o.name)} · ${o.age} 岁</h3><p>${o.family===2?'老婆怀孕了':families[o.family]}　${escapeText(o.home)}　${escapeText(o.model)}</p>
    <div class="inset">${row('裁员前月薪',cash(o.salary))}${row('在职年限',o.years+' 年')}${row('原存款',cash(o.before))}${row(deals[o.deal],o.deal?'+'+cash(o.payout):'赔偿 ¥0')}
    ${o.deal?row('最初试水赚到','+'+cash(o.profit),'green')+row('满仓投入',cash(o.invested))+row('高点至今 −'+o.drop+'%',cash(o.value-o.invested),'red')+row('已卖出到账',cash(o.released))+row('剩余持仓',cash(o.held),'goldtext'):
      row('拖欠工资 · 未计入现金',cash(o.arrears),'red')}</div>
    <p>${o.deal?'你拿赔偿金试了试手气。第一笔小赚后，所有的钱都追进了'+tickers[o.variant]+'。股价跌下去的时候，你正好站在山顶。':o.evidence?'老板没付赔偿，还欠三个月工资。你和阿哲各自留了一份考勤表。':'你先联系了同行。最后递来工作的，是也在跑单的阿哲。'}</p>
    <p>${o.family===2?(o.confided?'你终于跟老婆说了实话。':'她说怀孕了那天，你没敢说自己也刚丢了工作。'):familyScenes[o.family][2]}</p>
    <p>第一单，${jobNames[o.work]}。</p>`+
    (o.held?actions(btn('sell','卖出剩余持仓 · '+cash(o.held),'gold'))+'<div class="note">持仓按序章末的虚构市值固定结算，不计入跑单收入。</div>':'')+
    actions(btn('ledger','回到账本'))
}
