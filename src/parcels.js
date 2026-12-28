import {places,distance,metres} from './world.js'

// Group the routine handovers at each address. One waybill per stop needs
// individual attention. Its outcome and its destination stay together.
export function startParcels(j){
  const count=Math.ceil(j.batch/2)
  j.parcels=[count,j.batch-count].map((size,i)=>({
    count:size,serial:1000+(j.serial-1000+i*count)%9000,
    issue:j.customer&&i===j.extraTime%2&&j.scenario!==5?j.scenario:5+i,outcome:null
  }))
}
export const returns=j=>j.parcels.filter(p=>p.outcome==='retry'||p.outcome==='refused')
export const parcelTask=j=>!j.step?'分拣装车':j.step===3?'回站交件':'派件 '+j.parcels[j.step-1].count+' 件'
export function parcelStatus(j){
  const back=returns(j).length
  const delivered=j.parcels.reduce((sum,p)=>sum+(p.outcome?p.count:0),0)-back
  return '已交付 '+delivered+' / '+j.batch+' 件'+(back?' · '+back+' 件'+(j.step>3?'已交回网点':'待回站'):'')
}
function option(title,detail,effects,after){
  return {title,detail,...effects,after}
}
function loading(j){
  const [depot,...stops]=j.points.map(id=>places[id])
  return {title:depot.name+' · 分拣出库',
    text:'卸车后按片区拣出 '+j.batch+' 件。逐票扫码录入派送，先送的放在厢门边。选一站先走，另一站的件先装车。',
    choices:stops.map((p,i)=>option('先送'+p.name+' · '+j.parcels[i].count+' 件',
      '分拣装车 5 分钟 · 两站共 '+metres(distance(depot,p)+distance(p,stops[1-i])),
      {min:5,reverse:!!i},'出库扫描完成，'+p.name+'的件在外侧。'))}
}
function handoff(p,office){
  const direct=option('按约上门，当面验收','4 分钟 · 服务分 +1',{min:4,score:1,outcome:'signed'},'核对尾号，收件人验货后签收了。')
  const retry=option('登记未妥投，带回网点再派','1 分钟 · 本件不计派费 · 需回站',{min:1,outcome:'retry'},'已登记待再投，包裹单独放回车厢。')
  switch(p.issue){
    case 0:return ['电话一直没人接，也没有代收或投柜授权。',
      option('发短信，等收件人回复','6 分钟',{min:6,outcome:'signed'},'对方回电，赶下来当面签收了。'),retry]
    case 1:return [office?'一箱打印纸，收件人要求送到办公室。':'一箱猫砂要送上六楼，这幢楼没有电梯。',
      option('借用'+(office?'平板车，走货梯':'爬楼车')+'送上门','6 分钟 · 体力 −1',{min:6,energy:-1,outcome:'signed'},'收件人核对了面单，当面签收。'),
      option('自己搬上楼交给本人','4 分钟 · 体力 −4',{min:4,energy:-4,outcome:'signed'},'搬到门口，等收件人验收后才下楼。')]
    case 2:return ['这票要货到付款，收件人查了订单，确定没买过，明确拒收。',
      option('记录拒收原因，回站交接退件','3 分钟 · 本件不计派费',{min:3,outcome:'refused'},'已扫码登记拒收，包裹待交回网点。')]
    case 3:return ['同一层有两位陈先生。来拿快递的这位报的手机尾号对不上。',
      option('核对门牌，联系面单上的本人','3 分钟 · 服务分 +1',{min:3,score:1,outcome:'signed'},'隔壁那位陈先生接了电话，核对无误后签收。'),retry]
    case 4:return ['收件人临时外出，电话里指定'+(office?'公司前台':'隔壁邻居')+'代收。',
      option('核实代收人，交件后通知收件人','3 分钟',{min:3,outcome:'proxy'},'代收人验收确认，已把交接信息发给收件人。'),retry]
    case 6:return ['收件人说正在下楼，约在'+(office?'一楼大堂':'小区门口')+'见面，提醒你别把包裹放在地上。',
      option('等本人到场，核对尾号签收','3 分钟',{min:3,outcome:'signed'},'对方赶到了，核对尾号后当面签收。'),
      option('再确认碰面位置，迎过去交件','2 分钟 · 体力 −1',{min:2,energy:-1,outcome:'signed'},'你们在入口碰上了，核对无误后当面交件。')]
    default:return ['收件人回了电话：“我现在方便收，也可以放楼下快递柜。”',
      direct,option('按授权投柜，发送取件通知','2 分钟',{min:2,outcome:'locker'},'核对柜号，关好柜门，取件码已发送。')]
  }
}
export function parcelDialog(s){
  const j=s.job,place=places[j.points[j.step]]
  if(!j.step)return loading(j)
  if(j.step===3)return {title:place.name+' · 回站交接',
    text:returns(j).map(p=>'尾号 '+p.serial+(p.outcome==='retry'?' · 待再投':' · 拒收退回')).join('，')+'。核对实物，交给网点处理。',
    choices:[option('扫描交回，核销清单','2 分钟',{min:2},'网点已接收异常件，按实际交付件数结算。')]}
  const p=j.parcels[j.step-1],office=place.kind==='office'
  if(j.stage==='parcel'){
    const normal=p.count-1,min=normal+(s.known.includes(place.id)?0:1)
    return {title:place.name+' · 到站清点',
      text:'本批 '+p.count+' 件。停车取件，锁好车厢。核对'+(office?'公司和楼层':'楼幢和门牌')+'，按预约逐户交件。另外一票尾号 '+p.serial+' 需要电话确认。',
      choices:[option('上门交付 '+normal+' 件，联系最后一位收件人',min+' 分钟',{min,contact:true},'')]}
  }
  const [text,...choices]=handoff(p,office)
  return {title:place.name+' · 尾号 '+p.serial,text:'其余 '+(p.count-1)+' 件已当面签收。'+text,choices}
}

export function validParcels(j){
  if(j?.parcels==null)return true
  if(j.k!==1||!Array.isArray(j.parcels)||j.parcels.length!==2||
    !Number.isInteger(j.step)||j.step<0||j.step>3||
    !['drive','parcel','story','incident'].includes(j.stage)||j.stage==='story'&&![1,2].includes(j.step))return false
  if(!j.parcels.every((p,i)=>p&&Number.isInteger(p.count)&&p.count>=2&&Number.isInteger(p.serial)&&
    Number.isInteger(p.issue)&&p.issue>=0&&p.issue<7&&
    (i+1<j.step?['signed','proxy','locker','retry','refused'].includes(p.outcome):p.outcome===null)))return false
  return Number.isFinite(j.dispatchScore)&&(!returns(j).length||Number.isFinite(j.returnMinutes))&&j.parcels[0].count+j.parcels[1].count===j.batch&&
    (returns(j).length?j.points.length===4&&j.points[3]===j.points[0]:j.points.length===3)
}
