import './style.css'
import './street.css'
import './chapter.css'
import './shift.css'
import {assistCost,hasAssist,rates,needsRent,hasOffer,matchRide,carOnline} from './fleet.js'
import {dishes,hungry} from './shift.js'
import {collectMeal,currentMeal,carriedMeal,focusMeal,prioritise,nextPickup,readyDelay,dueOffer} from './delivery.js'
import {incidentDue} from './incidents.js'
import {parcelDialog} from './parcels.js'
import {deliveryOffer} from './delivery-ui.js'
import * as storage from './storage.js'
import {watchPage} from './background.js'
import {icon} from './icons.js'
import * as audio from './audio.js'
import {dist,spots,stops,destinations,sights,places,distance,signalClock,district,nearest,metres} from './world.js'
import {fresh,dispatch,accept,change,settle,handleParcel,offerDelivery,decideDelivery,handOver,closeDay,nextDay,destination,jobNames,jobIcons,
  cash,time,modes,HOURS,repeatJobs,chooseVehicle,rent,eat,setRate,updateShift,releaseOrder,refreshApproaches} from './economy.js'
import {story,parcel,kitchen,gate,extraStop,stack,incident,ready} from './stories.js'
import {ensureTraffic} from './flow.js'
import {newDrive,drive,arrived,droppingOff,waitForDropoff,autopilot,range,selectPass,toggleWrong,toggleDriving} from './simulation.js'
import {qualityNames} from './scene/quality.js'
import {mapView} from './map.js'
import {enrol,trainingText} from './licence.js'
import {unpaid,payTickets} from './traffic.js'
import * as ui from './ui.js'
import * as creation from './creation.js'
import {makeOrigin,preset,basicLiving,inIntro,advance,sellRemainder} from './origin.js'
import {chapter,skipPanel,originPanel} from './opening.js'
const {btn,sq,title,actions,option}=ui
const el=id=>document.getElementById(id)
const overlay=el('overlay')
let s=null,playing=false,d=newDrive(),view=null,screen='',level=1,pending=null,
  clock=0,last=0,lastHUD=0,lastSave=0,toastId=0
let touring=null,preview=false,tourLight=null,settlementChoice=null
let rentalIntent=null
let saved=storage.read()
let sceneModule
function loadScene(){
  if(!sceneModule)sceneModule=import('./renderer.js').catch(()=>null)
  return sceneModule
}
function save(){
  if(!s||preview)return
  saved=s
  if(storage.available&&!storage.write(s))toast('本机存储不足，刷新后可能丢失进度。',6500)
}
// A second tab that takes over the save must not be overwritten on pagehide.
function syncSave(){
  saved=storage.read()
  if(playing||screen==='loading'||screen==='opening'||screen==='skip'){
    s=null
    mainMenu()
    show('sync',title('存档已更新','disk')+'<p>另一页更新了本机进度。已暂停当前游戏，返回标题后可以读取最新进度。</p>'+actions(btn('close','知道了','gold')))
  }else if(!screen)mainMenu()
}
addEventListener('storage',event=>{
  if((event.key===storage.key||event.key===null)&&!storage.currentSave())syncSave()
})
function toast(msg,ms=3200){
  clearTimeout(toastId)
  el('toast').textContent=msg
  toastId=setTimeout(()=>el('toast').textContent='',ms)
}
function toggleUtility(){
  const full=document.fullscreenElement
  const on=audio.playing()
  el('utility').innerHTML=btn('preview','逛杭州','radio','map')+
    btn('audio',on?'音乐开':'听音乐',on?'radio live':'radio',on?'sound':'mute')+
    (document.fullscreenEnabled?sq('fullscreen',full?'shrink':'expand',full?'退出全屏':'进入全屏'):'')
}
document.addEventListener('radio',()=>{
  const b=el('utility').querySelector('[data-act="audio"]'),on=audio.playing()
  const score=overlay.querySelector('[data-act="score"]')
  if(score){
    score.title=on?'关闭音乐和音效':'开启音乐和音效'
    score.setAttribute('aria-label',score.title)
    score.innerHTML=icon(on?'sound':'mute')
  }
  if(b&&b.classList.contains('live')!==on){
    b.outerHTML=btn('audio',on?'音乐开':'听音乐',on?'radio live':'radio',on?'sound':'mute')
  }
})
function mainMenu(){
  audio.setScore('home')
  pending=null
  if(preview)s=null
  playing=false;preview=false
  leaveTour()
  hide()
  el('home').hidden=false;el('utility').hidden=false;el('play').hidden=true
  el('menu').innerHTML=(saved?btn('resume','继续游戏','gold','play'):'')+
    btn('new',saved?'新游戏':'开始游戏',saved?'':'gold',saved?'plus':'play')+
    btn('help','玩法说明','','book')
  const progress=!saved?'':inIntro(saved)?'序章':'第 '+saved.day+' 天　'+time(saved.minute)
  const label=saved?.origin?.name||'本机存档'
  el('saved').textContent=storage.damaged?'无法读取存档，新游戏将替换旧数据':storage.available?(saved?label+' · '+progress:'进度仅保存在本机'):'无法使用本机存储，仅本次会话可玩'
  el('forget').hidden=!storage.available||(!saved&&!storage.damaged)
  toggleUtility()
}
function resetInput(){
  d=newDrive()
  if(el('nub'))el('nub').style.transform=''
}
// Read-only panels should not recreate the driver, the planned route or
// velocity. Mandatory choices and pause still stop the city clock.
const rollingPanels=new Set(['map','orders','ledger','origin','driver','tickets','garage','rates'])
function live(id=screen){
  return playing&&d.auto&&rollingPanels.has(id)&&(id!=='orders'||!!s.job)
}
function resumeRoute(){
  if(!d.auto&&s.job?.cruise&&!s.stop&&s.job.stage==='drive'&&!arrived(s))autopilot(d,s)
}
function updatePanel(){
  const bar=el('liveClock')
  if(!bar)return
  const arrivedNow=arrived(s)
  bar.textContent=(arrivedNow?'已到达':d.auto?'L2.9智驾':'已接管')+' · '+time(s.minute)+' · '+Math.round(d.kmh)+' km/h'
  el('takeover').textContent=arrivedNow?'返回街头':'接管'
  const offer=el('liveOffer')
  offer.hidden=!carOnline(s)||!hasOffer(s)
  if(!offer.hidden){
    const left=Math.ceil(s.hail.until-s.minute)
    offer.textContent='快车来单 · '+cash(s.orders[2].fee)+(left>0?' · 剩 '+left+' 分钟':'')+'　查看'
  }
  if(screen==='map'){
    mapView(el('bigmap'),s,true,d)
    el('mapstreet').textContent=district(s.player)+' · '+nearest(s.player).name
    if(el('mapdist')&&destination(s))el('mapdist').textContent=metres(distance(s.player,destination(s)))
    for(const span of overlay.querySelectorAll('[data-dist]')){
      const value=metres(distance(s.player,destinations[span.dataset.dist]))
      if(span.textContent!==value)span.textContent=value
    }
  }
  if(screen==='orders'&&s.job)ui.updateTrip(s)
  const cost=el('ledgerCost')
  if(cost)cost.textContent=cash(s.income)+' / '+cash(s.out)
  const earnings=el('ledgerEarnings')
  if(earnings)earnings.textContent=cash(s.income-s.out)
  const money=el('ledgerBalance')
  if(money)money.textContent=cash(s.balance)
  const vitality=el('ledgerEnergy')
  if(vitality)vitality.textContent=s.energy
  const latest=el('ledgerFlow')?.firstElementChild
  const entry=s.log.at(-1)
  if(latest&&entry){
    latest.firstElementChild.textContent=entry.time+'　'+entry.name
    latest.lastElementChild.textContent=cash(entry.amount)
  }
}
function detach(){
  d.keys={}
  d.stick={x:0,y:0};d.pointer=null;d.brake=false
  if(el('nub'))el('nub').style.transform=''
}
function stopAuto(){
  if(s?.job)s.job.cruise=false
  resetInput()
}
function hide(){
  release()
  screen='';overlay.hidden=true;overlay.innerHTML=''
  if(playing){resumeRoute();renderUI()}
}
function show(id,body){
  if(live(id)){
    detach()
    body='<div class="rolling"><span id="liveClock"></span><button id="takeover" data-act="takeover">接管</button><button id="liveOffer" data-act="orders" hidden></button></div>'+body
  }else if(d.auto&&['pause','help','food','orders'].includes(id)||
    playing&&!d.auto&&(rollingPanels.has(id)||id==='pause'||id==='help'))detach()
  else resetInput()
  if(playing&&!preview)ui.updateHud(s,d,signalClock(s))
  screen=id
  overlay.dataset.screen=id
  overlay.classList.toggle('roadside',id==='roadside'&&view?.is3D)
  overlay.innerHTML='<section class="panel" role="dialog" aria-modal="true" aria-label="'+(id==='opening'?'序章':'游戏菜单')+'">'+body+'</section>'
  overlay.hidden=false
  el('home').inert=true;el('play').inert=true;el('utility').inert=true
  const panel=overlay.firstElementChild
  panel.tabIndex=-1
  panel.focus({preventScroll:true})
  panel.scrollTop=0
  updatePanel()
}
function release(){
  el('home').inert=false;el('play').inert=false;el('utility').inert=false
}
function close(){
  if(s?.stop&&playing&&!preview)return
  if(playing&&(s.firstRental!=null||screen==='rental')){s.firstRental=null;rentalIntent=null;save()}
  if(screen==='result'){s.record=null;save()}
  if(['new','budget','overwrite'].includes(screen))pending=null
  if(playing&&screen==='end')audio.setScore('city')
  hide()
  if(playing&&s.minute>=HOURS&&!s.job&&!s.ended&&!s.summary)endShift()
}
function newGame(draft){
  loadScene()
  pending=null
  level=draft?.config.level??1
  show('new',creation.identity(draft?.role))
  const form=el('identity')
  const read=()=>creation.readIdentity(form,draft?.role)
  const update=()=>el('match').innerHTML=creation.match(read())
  update()
  form.addEventListener('input',update)
  form.addEventListener('submit',e=>{
    e.preventDefault()
    const role=read()
    if(!role)return
    const same=role.age===draft?.role.age&&role.salary===draft?.role.salary
    budget({role,config:same?draft.config:null})
  })
}
function budget({role,config}){
  show('budget',creation.budget(role,config,level))
  const form=el('setup')
  const rental=preset(role).mortgage===0
  const suggested=()=>basicLiving(Number(form.elements.family.value),rental&&!Number(form.elements.mortgage.value))
  let last=suggested()
  function update(){
    const inputs=form.elements
    const amount=suggested()
    if(last!==amount&&Number(inputs.living.value)===last)inputs.living.value=amount
    last=amount
    pending=creation.updateBudget(form,role,level)
  }
  update()
  form.addEventListener('input',update)
  form.addEventListener('submit',e=>{
    e.preventDefault()
    update()
    if(saved||storage.damaged)show('overwrite',title('替换当前存档？','disk','edit')+'<p>确认后，新角色的故事和账本会覆盖当前浏览器里的旧进度。旧存档无法恢复。</p>'+actions(btn('edit','返回修改')+btn('start','确认开始','gold'),true))
    else start()
  })
}
function start(){
  if(!pending)return
  const {role,config}=pending
  s=fresh(config)
  s.origin=makeOrigin(role,config)
  pending=null
  save()
  showChapter()
}
let beatCount=0
const nextFrame=new Image()
nextFrame.fetchPriority='low'
function showChapter(){
  const page=chapter(s,audio.playing())
  beatCount=page.count
  playing=false
  el('play').hidden=true
  show('opening',page.card)
  if(page.nextSet)nextFrame.src='/story/'+page.nextSet+'.webp'
  audio.setScore(page.music)
  if(s.origin.step==='message')audio.sound('message')
  if(s.origin.step==='crash')audio.sound('fine')
}
function nextBeat(step,choice){
  if(screen!=='opening'||!Number.isInteger(choice)||choice<0||choice>=beatCount)return
  if(!advance(s,step,choice))return
  if(inIntro(s)){
    save()
    showChapter()
    return
  }
  const k=s.origin.work
  if(needsRent(s,k))s.firstRental=k
  else accept(s,k)
  save()
  if(s.job)audio.sound('accept')
  enter().then(()=>{
    if(playing&&!screen&&s.job)tripTip(true)
  })
}
function skipStory(){
  if(screen!=='skip')return
  while(inIntro(s)&&s.origin.step!=='street'){
    if(!advance(s,s.origin.step))return
  }
  save()
  showChapter()
}
async function enter(first=false){
  audio.setScore(s.summary||s.ended?'home':'city')
  if(!view){
    const expected=s
    show('loading',title('正在打开杭州','map','')+'<div class="row"><span id="loadingText">读取三维场景</span><em id="loadPct">5%</em></div><progress id="loadingBar" value="5" max="100" aria-label="街道加载进度"></progress>')
    const report=async(n,label)=>{
      if(s!==expected||screen!=='loading')return
      el('loadingText').textContent=label
      el('loadPct').textContent=n+'%'
      el('loadingBar').value=n
      await new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)))
    }
    const module=await loadScene()
    await report(24,'初始化图形设备')
    if(s!==expected||screen!=='loading')return
    if(module)try{view=await module.makeView(el('city'),report)}catch{view=null}
    if(s!==expected||screen!=='loading')return
    if(!view){
      const {fallback}=await import('./scene/fallback.js')
      if(s!==expected)return
      const old=el('city'),canvas=old.cloneNode(false)
      old.replaceWith(canvas)
      view=fallback(canvas)
    }
    await report(92,'准备首帧画面')
    if(s!==expected||screen!=='loading')return
    if(view.is3D)el('city').addEventListener('webglcontextlost',()=>{
      if(!playing||preview)return
      save()
      toast('图形设备暂时不可用，进度已保存。',6500)
      if(!screen)pause()
    })
  }
  playing=true
  el('home').hidden=true;el('utility').hidden=true;el('play').hidden=false
  el('hud').innerHTML=ui.hud(view.is3D);el('controls').innerHTML=ui.controls()
  bindStick()
  resetInput()
  view.reset()
  view.resize()
  ensureTraffic(s)
  view.draw(s,clock,false,d)
  if(screen==='loading'){
    el('loadingBar').value=100;el('loadPct').textContent='100%'
    el('loadingText').textContent='街道已就绪'
    await new Promise(resolve=>requestAnimationFrame(resolve))
    if(screen!=='loading'||!playing)return
  }
  hide()
  if(preview){
    if(view.is3D)tour(0)
    else{
      mainMenu()
      show('device',title('当前使用简化地图','map')+'<p>这个浏览器没有提供 WebGL 2，暂时无法打开 3D 观景。你仍然可以在平面地图上正常跑单。</p>'+actions(btn('close','知道了','gold')))
    }
    return
  }
  if(s.stop)show('roadside',ui.roadside(s))
  else if(s.summary||s.ended)show('summary',ui.summary(s))
  else if(s.record)show('result',ui.result(s))
  else if(s.job&&s.job.stage!=='drive')showEvent()
  else if(s.firstRental!=null&&!s.job)openRental(s.firstRental,true)
  else if(!s.job&&(first||s.minute>=HOURS))openOrders()
  else if(!storage.available)toast('本机存储不可用，刷新后进度会丢失。')
}
function renderUI(){
  ui.updateHud(s,d,signalClock(s))
  mapView(el('mini'),s,false,d)
  if(screen)updatePanel()
}
function openOrders(){
  if(s.record||s.firstRental!=null){s.record=null;s.firstRental=null;save()}
  if(!s.job&&s.minute>=HOURS){endShift();return}
  refreshApproaches(s)
  show('orders',ui.orders(s))
}
function graphics(){
  if(!view?.quality)return ''
  return '<div class="graphics" role="group" aria-label="画质"><span>画质</span>'+
    qualityNames.map((label,i)=>`<button data-act="quality-${i}" aria-pressed="${view.quality.value===i}">${label}</button>`).join('')+'</div>'
}
function pause(){
  if(touring!==null||s.stop)return
  save()
  show('pause',title('已暂停','pause')+
    '<p class="dim">第 '+s.day+' 天 · '+time(s.minute)+'　'+(storage.available?'进度已存到本机':'存储不可用，请勿刷新')+'</p>'+
    graphics()+'<label class="volume">音乐和音效<input id="volume" type="range" min="0" max="100" value="'+audio.volume+'"><span id="vol">'+audio.volume+'%</span></label>'+
    actions(btn('close','继续游戏','gold','play')+btn('help','玩法说明','','book')+
    btn('audio',audio.playing()?'关闭音乐和音效':'开启音乐和音效','',audio.playing()?'sound':'mute')+
    (document.fullscreenEnabled?btn('fullscreen',document.fullscreenElement?'退出全屏':'进入全屏','','expand'):'')+btn('home','返回标题','','home')))
}
function endShift(){
  if(s.stop||s.job)return
  if(unpaid(s).length)show('tickets',ui.ticketPanel(s,true))
  else {audio.setScore('home');show('end',ui.endPanel(s))}
}
function settleFines(onsite,end){
  const result=payTickets(s,onsite)
  if(!result)return
  save()
  const msg='已缴 '+cash(result.fine)+(result.points?' · 记 '+result.points+' 分':'')+(onsite?' · 用时 20 分钟':'')+
    (result.locked?' · 驾驶分用完，网约车已停运':'')
  if(end)endShift()
  else if(result.locked)show('exam',ui.examPanel(s,true))
  else if(!onsite&&s.minute<HOURS)show('tickets',ui.ticketPanel(s))
  else close()
  toast(msg,5000)
}
function tour(i){
  if(!view.is3D||!sights[i])return
  resetInput();hide()
  touring=i
  el('play').classList.add('touring')
  el('tour').hidden=false
  el('tour').innerHTML=ui.tourPanel(s,i,preview,tourLight,graphics())
  view.orbitAt(sights[i])
}
function leaveTour(){
  if(touring===null)return
  touring=null;tourLight=null
  el('tour').hidden=true;el('tour').innerHTML=''
  el('play').classList.remove('touring')
  view.reset()
  if(playing)view.draw(s,clock,false,d)
}
function restPanel(i){
  if(i===0){endShift();return}
  if(i===4){show('food',ui.food(s));return}
  const disabled=[
    false,s.breaks>=2,s.applied&&!s.offer,s.visit.includes(3),s.meals>=2,s.code&&s.license>0
  ]
  const text=['',
    '在湖边坐一会儿。休息 20 分钟，恢复 16 体力。每天可休息两次。',
    s.offer?'上次面试的团队发来了录用通知。接受后本局将以重返职场收尾。':'前同事帮你留了内推通道。花 60 分钟修改作品集、面试，累计 4 天后有机会入职。进度 '+s.apps+'/4。',
    '小哥驿站有热水和免费充电。休息 15 分钟，恢复 12 体力和 2 点服务分，每天一次。',
    '',
    '办小哥码花 20 分钟，部分小区亮码就能进。游戏中记满 12 分后网约车停运。确认重考后，连续 15 天每天扣 40 体力。'
  ]
  const button=i===5?(btn('code','办小哥码','gold','phone',s.code)+btn('exam',s.license?'驾驶分 '+s.license:s.courseStart?'查看重考':'重考驾照','','car',!!s.license)):
    btn('use-'+i,disabled[i]?'今天已使用':i===2&&s.offer?'接受录用':stops[i],'gold','',disabled[i])
  show('visit',title(spots[i].name,'pin')+'<p>'+text[i]+'</p>'+actions(button,i===5)+actions(btn('close','稍后再说')))
}
function visit(i){
  if(s.job||!destinations[i]||dist(s.player,destinations[i])>range)return
  if(destinations[i].kind==='sight'&&view.is3D){
    s.waypoint=null;save()
    tour(sights.indexOf(destinations[i]))
    return
  }
  if(i>=spots.length){
    s.waypoint=null
    dispatch(s,destinations[i])
    save()
    openOrders()
    return
  }
  s.waypoint=null;save();restPanel(i)
}
function spend(a,msg){
  change(s,a);save()
  close()
  if(msg)toast(msg)
}
function use(i){
  if(i===1){s.breaks++;spend({min:20,energy:16},'湖风吹过，体力恢复了。')}
  if(i===2){
    if(s.offer){s.ended='hired';audio.setScore('home');save();show('summary',ui.summary(s));return}
    s.applied=true;s.apps++
    change(s,{min:60,energy:-5})
    s.offer=s.apps>=4
    save()
    if(s.offer)restPanel(2)
    else show('visit',title('投递进度 '+s.apps+' / 4','book')+'<p>'+['','招聘方回复：“岗位偏初级，可能不太合适。” 你把旧项目整理成了演示视频。','一位技术负责人看了视频，给你发来一道系统设计题。','面试官请你明天再来聊聊。回家的路上，你给家里打了个电话。'][s.apps]+'</p>'+actions(btn('close','回到街头','gold')))
  }
  if(i===3){s.visit.push(3);spend({min:15,energy:12,score:2},'体力 +12 · 服务分 +2')}
}
function eventData(){
  if(s.job.parcels&&s.job.stage!=='incident')return parcelDialog(s)
  return {story,gate,kitchen,parcel,stack,incident}[s.job.stage](s)
}
function eventMeal(j){
  return j.stage==='incident'?carriedMeal(j)||currentMeal(j):currentMeal(j)
}
function showEvent(){
  if(s.job.stage==='bundle'){show('event',deliveryOffer(s));return}
  const a=eventData(),o=eventMeal(s.job)
  const food=o?'<small>'+places[o.picked?o.to:o.from].name+' · '+places[o.from].dish+'　尾号 '+o.serial+'</small>':''
  show('event',title(a.title,jobIcons[s.job.k],'')+
    food+
    (s.job.stage==='story'&&s.job.gateText?'<p class="green">'+s.job.gateText+'</p>':'')+'<p>'+a.text+'</p><div class="notice">现在 '+time(s.minute)+'　送达时限 '+time(o?.deadline??s.job.deadline)+'　体力 '+s.energy+'</div>'+
    a.choices.map((q,i)=>option('choice-'+i,q.title,q.detail)).join(''))
}
function stage(name){
  s.job.stage=name
  save()
  showEvent()
}
function offerOnRoute(){
  if(!dueOffer(s.job)||!offerDelivery(s))return false
  save();showEvent();audio.sound('alert')
  return true
}
function finishMealStop(msg){
  const j=s.job,pickup=nextPickup(j)
  if(pickup)collectMeal(s)
  else{
    const bill=handOver(s)
    if(!bill)return
    audio.sound(bill.late?'fine':'paid')
    if(!s.job){
      s.record.msg=msg
      save();show('result',ui.result(s))
      return
    }
    msg='尾号 '+j.serial+' 已送达，净赚 '+cash(bill.net)+'。'
  }
  j.step++;j.stage='drive'
  focusMeal(j)
  if(offerOnRoute())return
  save();close()
  toast(msg+' 下一站'+(nextPickup(j)?'取餐':'送餐')+' · '+destination(s).name)
}
function nextStop(msg){
  const j=s.job
  if(j.food){finishMealStop(msg);return}
  if(!j.k&&!j.step&&j.stack&&j.stage!=='stack'){
    stage('stack')
    audio.sound('alert')
    return
  }
  if(!j.step){
    const leg=distance(s.player,places[j.points[1]])
    j.incidentDistance=j.distance+leg*j.incidentAt
  }
  j.step++;j.stage='drive'
  if(j.step>=j.points.length){
    settle(s).msg=msg;save()
    show('result',ui.result(s,msg))
    audio.sound(s.record.late?'fine':'paid')
  }else{
    const next=j.parcels&&j.step===3?' 回'+destination(s).name+'交异常件。':' 下一站去'+destination(s).name+'。'
    save();close();toast(msg+next)
  }
}
function answer(i){
  if(screen!=='event'||!s.job)return
  if(s.job.stage==='bundle'){
    const reply=decideDelivery(s,i)
    if(reply){save();close();toast(reply,3800)}
    return
  }
  const j=s.job,a=eventData().choices[i],o=eventMeal(j)
  if(!a)return
  if(a.priority!=null){changeNextStop(a.priority);return}
  change(s,{...a,label:'行程事件'})
  if(a.remember){
    const id=o?.to??destination(s).id
    if(!s.known.includes(id))s.known.push(id)
  }
  if(a.cost)j.baseCost=Math.round((j.baseCost+a.cost)*100)/100
  if(a.add!==undefined){
    j.stackFee=a.tip
    j.points.push(a.add)
    j.km+=a.extra
    j.batch++
  }
  if(a.via){
    const p=extraStop(j)
    j.km+=a.extra||0
    if(a.updated)Object.assign(j,a.updated)
    j.points.splice(1,0,p.id)
  }
  j.tip+=a.tip||0
  if(o){
    if(a.meet)o.meet=true
    o.tip+=a.tip||0
    o.deadline+=a.extend||0
    j.deadline=currentMeal(j).deadline
  }else j.deadline+=a.extend||0
  if(j.parcels&&j.stage!=='incident'){
    if(a.contact){stage('story');return}
    handleParcel(s,a)
    nextStop(a.after)
  }else if(j.stage==='incident'){
    j.stage='drive'
    save();close();toast(a.after)
  }else if(j.stage==='gate'){
    if(!a.sneak&&!o?.meet&&!s.known.includes(destination(s).id))s.known.push(destination(s).id)
    j.gateText=a.after
    if(a.delivered)nextStop(a.after)
    else if(j.customer||a.sneak)stage('story')
    else nextStop(a.after+' 送到门口了，顾客说了声谢谢。')
  }else{
    if(!j.k&&!j.food&&j.stage==='story'){
      j.scenario=(j.scenario+1+Math.floor(Math.random()*5))%6
      j.gateText=''
      j.roll=Math.random()
    }
    nextStop(a.after)
  }
}
function changeNextStop(index){
  if(!prioritise(s.job,index))return
  resetInput()
  save();close()
  toast('改走 '+destination(s).name+'，其他单的时限不变。')
}
function interact(){
  if(!arrived(s)||droppingOff(s)||(s.free||s.job?.k===2)&&(d.velocity||d.moved))return
  const j=s.job
  if(!j){visit(s.waypoint);return}
  if(j.parcels){stage('parcel');return}
  if(nextPickup(j)){
    if(!j.k){
      if(j.food?readyDelay(s,currentMeal(j)):j.slow)stage('kitchen')
      else{change(s,{min:1+j.extraTime});nextStop(ready(j))}
    }else if(j.k===1)stage('parcel')
    else if(j.customer)stage('story')
    else{change(s,{min:1+j.extraTime});nextStop('“尾号 '+j.serial+'，对吧？师傅，走吧。”')}
  }else if(!j.k)stage('gate')
  else if(j.k===1&&j.step===1&&j.customer)stage('story')
  else if(j.k===2&&j.step<j.points.length-1){change(s,{min:3});nextStop('朋友上车了，系好安全带再出发。')}
  else if(j.k===1){
    change(s,{min:7})
    nextStop(j.step===1?'这栋楼的都签收了，还剩最后一站。':'最后一件也送到了，后箱总算空了。')
  }
}
function tripTip(first=false){
  const help=hasAssist(s)?'L2.9智驾另收 7.5%':'沿绿线手动开，点速度表调速'
  toast((first?'第一单':'已接单')+' · 去'+destination(s).name+'，'+help,4200)
}
function toggleAuto(){
  if(!destination(s)||arrived(s))return
  if(!hasAssist(s)){
    toast('这辆车需要手动驾驶，点「驾驶」查看车辆。')
    return
  }
  const message=autopilot(d,s)
  if(message){toast(message);return}
  const j=s.job
  const fee=j?' · 本单智驾费 '+cash(assistCost(j))+'（7.5%）':' · 巡游不收智驾费'
  toast(d.auto?'L2.9智驾已开启'+fee:'已接管驾驶',2200)
  save()
  renderUI()
}
function openRental(k,take=false){
  if(!needsRent(s,k)||s.job||k===2&&!s.license)return
  rentalIntent={k,take}
  show('rental',ui.rental(s,k,take))
}
function takeOrder(k){
  if(s.job)return
  if(needsRent(s,k)){openRental(k,k!==2||hasOffer(s));return}
  if(!accept(s,k)){
    openOrders()
    return
  }
  stopAuto()
  save();close();audio.sound('accept')
  tripTip()
}
function beginCruise(){
  if(!chooseVehicle(s,2))return
  const options=destinations.filter(q=>['metro','office'].includes(q.kind)&&distance(s.player,q)>1750)
  const nearest=options.sort((a,b)=>distance(s.player,a)-distance(s.player,b))[0]
  stopAuto()
  s.waypoint=destinations.indexOf(nearest)
  save();close()
  toast('去'+nearest.name+'附近转转。留意快车提示，空驶也会扣成本。',3400)
}
function buyLease(k,plan){
  if(screen!=='rental'||k!==rentalIntent?.k||!rent(s,k,plan))return
  const take=rentalIntent.take
  rentalIntent=null
  s.firstRental=null
  save()
  if(take){takeOrder(k);return}
  if(k===2&&!hasOffer(s))beginCruise()
  else openOrders()
}
function changeRate(n){
  if(setRate(s,n))save()
  if(screen==='rates')close()
  renderUI()
  toast((n===60?'1 秒 = 1 分钟':'时间 '+n+'×')+(s.job?' · 本单仍按 '+s.job.rate+'× 结算':''),2000)
}
function newWaypoint(i){
  if(s.job||i!==null&&!destinations[i])return
  const ongoing=d.auto
  stopAuto()
  s.waypoint=i
  if(ongoing&&i!==null)autopilot(d,s)
  save();close()
}

function doAction(act){
  if(!act)return
  const [a,v,n]=act.split('-'),i=Number(v)
  if(s?.stop&&!preview&&playing&&a!=='confirm')return
  switch(a){
    case 'preview':
      preview=true
      s=fresh({level:1,money:0,car:0,mortgage:0,living:0})
      enter()
      return
    case 'tour':tour(i);return
    case 'quality':
      if(!view?.quality||!qualityNames[i])return
      view.setQuality(i)
      document.querySelectorAll('.graphics button').forEach(button=>{
        button.setAttribute('aria-pressed',String(button.dataset.act===act))
      })
      if(screen==='pause')view.draw(s,clock,false,d)
      return
    case 'light':
      tourLight=i
      el('tour').innerHTML=ui.tourPanel(s,touring,preview,tourLight,graphics())
      return
    case 'backmap':
      if(preview)mainMenu()
      else {leaveTour();doAction('map')}
      return
    case 'go':leaveTour();doAction('spot-'+i);return
    case 'rates':show('rates',ui.ratePanel(s));return
    case 'rate':changeRate(i);return
    case 'food':show('food',ui.food(s));return
    case 'eat':{
      if(screen!=='food')return
      const points=eat(s,i)
      if(points===false)return
      save();close();toast(dishes[i].text+' 体力 +'+points)
      return
    }
    case 'garage':show('garage',ui.garage(s));return
    case 'rent':openRental(i);return
    case 'lease':buyLease(i,Number(n));return
    case 'ride':
      if(chooseVehicle(s,i)){
        stopAuto();save();close()
        toast(i===2?'已出车，开起来更容易接到单。':'取好车了，去接单吧。')
      }
      return
    case 'cruise':beginCruise();return
    case 'takeover':if(!arrived(s))stopAuto();save();close();return
    case 'steering':{
      const message=toggleDriving(d,s)
      if(message){close();toast(message);return}
      save();close()
      toast(s.free?'自由驾驶 · 1×　左右转向，下压制动，停稳后倒车':'已回到车道驾驶 · '+s.config.rate+'×',3600)
      return
    }
    case 'driver':show('driver',ui.driving(s));return
    case 'camera':
      if(!view.is3D)return
      s.camera=s.camera==='first'?'sky':s.camera==='sky'?'follow':'first'
      view.reset();save();renderUI()
      return
    case 'shift':{
      if(s.vehicle===2)return
      const message=selectPass(s,d,i)
      if(!d.auto&&s.job&&!arrived(s))s.job.cruise=false
      if(message){save();renderUI();toast(message,2100)}
      return
    }
    case 'priority':if(screen==='orders')changeNextStop(i);return
    case 'lane':{
      const message=toggleWrong(s,d)
      if(!d.auto&&s.job)s.job.cruise=false
      save();close();toast(message)
      return
    }
    case 'helmet':
      if(s.vehicle===2)return
      s.helmet=!s.helmet
      s.helmetAt=s.ridden+60+Math.random()*70
      save();close();toast(s.helmet?'头盔戴好了，扣紧再出发。':'没戴头盔，骑行容易受伤，也可能被罚款。')
      return
    case 'tickets':show('tickets',ui.ticketPanel(s));return
    case 'pay':settleFines(false,false);return
    case 'payend':settleFines(false,true);return
    case 'confirm':
      if(s.stop?.step!==i)return
      if(i===3)settleFines(true,false)
      else{s.stop.step++;save();show('roadside',ui.roadside(s))}
      return
    case 'audio': audio.toggle();toggleUtility();if(playing)pause();break
    case 'fullscreen':
      if(document.fullscreenElement)document.exitFullscreen().catch(()=>{})
      else document.documentElement.requestFullscreen?.().catch(()=>{})
      break
    case 'help':show('help',ui.help(playing));break
    case 'pause':pause();break
    case 'close':close();break
    case 'forget':
      show('forget',title('清除本机存档？','disk')+'<p>这将清除当前浏览器中的家庭账本、金额和游戏进度，无法恢复。</p>'+actions(btn('close','保留存档','gold')+btn('erase','确认清除'),true))
      break
    case 'erase':
      if(storage.erase()){s=null;saved=null;mainMenu()}
      else show('error',title('未能清除存档','disk')+'<p>本机存储不可访问，请检查浏览器设置。</p>')
      break
    case 'new':if(playing)mainMenu();newGame();break
    case 'identity':newGame(pending);break
    case 'edit':budget(pending);break
    case 'beat':nextBeat(v,Number(n));return
    case 'score':audio.toggle();return
    case 'putaway':save();mainMenu();return
    case 'skip':show('skip',skipPanel(s));return
    case 'backstory':showChapter();return
    case 'fast':skipStory();return
    case 'origin':show('origin',originPanel(s));return
    case 'sell':
      settlementChoice=screen==='end'?i:null
      show('sell',title('卖出剩余持仓？','wallet','nosale')+'<p>卖出后 '+cash(s.origin.held)+' 转到可用余额。本局不再持有这只股票。</p>'+
        actions(btn('nosale','先留着')+btn('redeem','确认卖出','gold'),true))
      return
    case 'nosale':
    case 'redeem':
      if(a==='redeem'&&sellRemainder(s))save()
      if(settlementChoice===null)show('origin',originPanel(s))
      else show('end',ui.endPanel(s,settlementChoice))
      return
    case 'level':
      level=i
      pending.config.level=i
      document.querySelectorAll('.tabs button').forEach((b,n)=>b.classList.toggle('selected',i===n))
      el('levelHint').textContent=modes[i].desc
      break
    case 'start':start();break
    case 'resume':s=saved;if(inIntro(s))showChapter();else enter();break
    case 'home':save();mainMenu();break
    case 'orders':openOrders();break
    case 'ledger':show('ledger',ui.ledger(s));break
    case 'mapview':{
      const canvas=el('bigmap')
      if(!canvas||screen!=='map')return
      const city=canvas.dataset.city!=='true'
      canvas.dataset.city=String(city)
      overlay.querySelector('[data-act="mapview"]').textContent=city?'看行程':'看全城'
      mapView(canvas,s,true,d)
      return
    }
    case 'map':
      show('map',ui.mapPanel(s,view.is3D))
      mapView(el('bigmap'),s,true,d)
      el('bigmap').addEventListener('navigate',event=>doAction('spot-'+event.detail))
      break
    case 'spot':newWaypoint(i);break
    case 'clear':newWaypoint(null);break
    case 'visit':visit(i);break
    case 'use':use(i);break
    case 'code':s.code=true;spend({min:20},'已办好小哥码，亮码小区可以快速通行。');break
    case 'exam':
      if(!s.license)show('exam',ui.examPanel(s))
      break
    case 'enrol':
      if(screen!=='exam'||!enrol(s))return
      save();close();toast(trainingText(s),4600)
      break
    case 'interact':interact();break
    case 'auto':toggleAuto();break
    case 'refresh':
      if(s.job)return
      s.minute+=5;s.cycle++
      dispatch(s,null,matchRide(s));save();openOrders()
      break
    case 'repeat':
      if(!v)show('repeat',ui.repeatPanel(s))
      else{
        const a=repeatJobs(s,i)
        if(!a)return
        stopAuto();save();close();toast('熟线完成 · 净赚 '+cash(a.amount)+' · 体力 −'+a.work)
        audio.sound('paid')
      }
      break
    case 'take':takeOrder(i);return
    case 'cancel':
      change(s,{score:-5,money:-4,label:'取消订单',min:3});stopAuto();releaseOrder(s);dispatch(s);save();close();toast('已取消 · 服务分 −5 · 调度费 −¥4');break
    case 'choice':answer(i);break
    case 'end':
      s.record=null
      if(!s.job)endShift()
      break
    case 'evening':show('end',ui.endPanel(s,i));break
    case 'finish':if(unpaid(s).length||s.job){endShift();return}closeDay(s,i);save();show('summary',ui.summary(s));break
    case 'next':nextDay(s);save();enter(true);break
  }
}
document.addEventListener('input',e=>{
  if(e.target.id==='volume'){
    audio.setVolume(e.target.value)
    el('vol').textContent=audio.volume+'%'
    if(audio.volume&&!audio.enabled)audio.toggle()
    const b=overlay.querySelector('[data-act="audio"]')
    if(b)b.outerHTML=btn('audio',audio.playing()?'关闭音乐和音效':'开启音乐和音效','',audio.playing()?'sound':'mute')
  }
})
document.addEventListener('click',e=>{
  const b=e.target.closest('[data-act]')
  if(!b||b.disabled)return
  if(!['audio','score'].includes(b.dataset.act))audio.startAudio()
  audio.sound()
  doAction(b.dataset.act)
})
document.addEventListener('fullscreenchange',()=>{toggleUtility();if(screen==='pause')pause()})
function escape(){
  if(screen==='loading')return
  if(touring!==null){doAction('backmap');return}
  if(playing&&s.stop)return
  if(!screen){if(playing)pause();return}
  if(screen==='help'&&playing){pause();return}
  if(screen==='overwrite'){budget(pending);return}
  if(screen==='budget'){newGame(pending);return}
  if(screen==='skip'){showChapter();return}
  if(screen==='opening'){doAction('putaway');return}
  if(screen==='sell'){doAction('nosale');return}
  if(screen==='origin'){doAction('ledger');return}
  if(['summary','event'].includes(screen)||screen==='end'&&s.minute>=HOURS)return
  close()
}
addEventListener('keydown',e=>{
  if(e.code==='Escape'){escape();return}
  if(screen==='opening'&&!e.metaKey&&!e.ctrlKey&&!e.altKey&&!e.target.closest('button:focus-visible')){
    const index=/^Digit[123]$/.test(e.code)?Number(e.key)-1:beatCount===1&&['Enter','Space'].includes(e.code)?0:-1
    if(index>=0){
      e.preventDefault()
      if(!e.repeat)nextBeat(s.origin.step,index)
    }
    return
  }
  if(playing&&live()&&e.code==='Space'&&!e.repeat&&!e.target.closest('button:focus-visible')){
    e.preventDefault();doAction('takeover');return
  }
  if(playing&&screen==='map'&&e.code==='KeyM'&&!e.repeat){close();return}
  if(live()&&!e.repeat&&!e.metaKey&&!e.ctrlKey&&!e.altKey&&/^Digit[1-5]$/.test(e.code)){
    changeRate(rates[Number(e.code.at(-1))-1])
    return
  }
  if(!playing||screen||e.metaKey||e.ctrlKey||e.altKey)return
  if(touring!==null){
    if(e.code==='ArrowRight'||e.code==='ArrowLeft')tour((touring+(e.code==='ArrowRight'?1:-1)+sights.length)%sights.length)
    return
  }
  if(e.code==='Space'&&e.target.closest('button:focus-visible'))return
  if(['KeyA','KeyW','KeyD','KeyS','ArrowLeft','ArrowRight','ArrowUp','ArrowDown','ShiftLeft','ShiftRight'].includes(e.code)){
    e.preventDefault();d.keys[e.code]=true
  }
  if(e.repeat)return
  if(/^Digit[1-5]$/.test(e.code))changeRate(rates[Number(e.code.at(-1))-1])
  if(e.code==='KeyF'&&!e.ctrlKey&&!e.metaKey&&!e.altKey)doAction('steering')
  if(e.code==='KeyM')doAction('map')
  if(e.code==='KeyC')doAction('camera')
  if(e.code==='KeyH')doAction('helmet')
  if(e.code==='KeyL')doAction('lane')
  if(s.vehicle!==2&&e.code==='KeyQ')doAction('shift-0')
  if(s.vehicle!==2&&e.code==='KeyR')doAction('shift-1')
  if(e.code==='KeyE')doAction(s.job&&arrived(s)?'interact':el('action').dataset.act)
  if(e.code==='Space'){e.preventDefault();toggleAuto()}
})
addEventListener('keyup',e=>{delete d.keys[e.code]})
function bindStick(){
  const stick=el('stick'),nub=el('nub'),brake=el('brake')
  brake.onpointerdown=e=>{brake.setPointerCapture(e.pointerId);d.brake=true}
  brake.onlostpointercapture=()=>{d.brake=false}
  function move(e){
    if(e.pointerId!==d.pointer)return
    const bounds=stick.getBoundingClientRect()
    let x=e.clientX-bounds.x-bounds.width/2,y=e.clientY-bounds.y-bounds.height/2
    const size=Math.hypot(x,y)
    if(size<7){x=0;y=0}
    const k=Math.max(1,size/38)
    nub.style.transform='translate('+x/k+'px,'+y/k+'px)'
    if(s.free){
      x/=k;y/=k
      if(Math.abs(x)<1.5)x=0
      if(Math.abs(y)<1.5)y=0
    }else{
      if(Math.abs(x)<Math.abs(y)*.38)x=0
      if(Math.abs(y)<Math.abs(x)*.38)y=0
    }
    d.stick={x,y}
  }
  stick.onpointerdown=e=>{stick.setPointerCapture(e.pointerId);d.pointer=e.pointerId;move(e)}
  stick.onpointermove=move
  stick.onlostpointercapture=()=>{d.pointer=null;d.stick={x:0,y:0};nub.style.transform=''}
}
function arrivalTip(){
  if(s.free&&d.velocity){toast('已进入目标范围，请刹车停稳。',2400);return}
  toast(droppingOff(s)?'已靠边 · 停稳 1.5 秒自动送达':'已到达 '+destination(s).name+' · 请互动',2400)
}
const canRunAway=()=>playing&&!preview&&s&&touring===null&&(!screen||live())&&!s.stop&&!arrived(s)
function saveAway(){
  if(!playing||preview)return
  if(!storage.currentSave()){syncSave();return}
  save()
}
function advanceAway(seconds){
  if(!storage.currentSave()){syncSave();return}
  // The same drive/dispatch loop stops at the first required choice or
  // arrival. No automatic picks, simulated keystrokes, or offline income.
  while(seconds>.00001&&canRunAway()){
    const rate=s.config.rate
    // In a long device freeze a parked player has no trajectory to compute.
    // Keep dispatch, hunger, fatigue and the shift cutoff on the city clock.
    const parked=!d.auto&&!d.velocity&&seconds*rate>90
    const dt=Math.min(seconds,parked?30/rate:d.auto?Math.min(.25,3/rate):1)
    advanceStreet(dt,true,parked)
    seconds-=dt
  }
  const now=performance.now()
  if(!canRunAway()||now-lastSave>3000){saveAway();lastSave=now}
}
watchPage({
  active:canRunAway,
  detach:()=>{if(playing){detach();if(!d.auto)d.velocity=d.kmh=0}},
  save:saveAway,advance:advanceAway,
  resume(){
    last=performance.now()
    if(!storage.currentSave()){syncSave();return}
    if(!playing||preview||!s||touring!==null)return
    view.draw(s,clock,false,d)
    renderUI()
    if(!screen&&arrived(s))arrivalTip()
    saveAway()
  }
})
function advanceStreet(dt,away=false,parked=false){
  // Integrate slow frames in short steps so traffic checks never skip a stop line.
  let remaining=parked?0:dt
  const empty=hungry(s)
  let matched=false
  if(parked){
    clock+=dt
    matched=!!updateShift(s,dt*s.config.rate,0,false)
  }
  while(remaining>.00001){
    const step=Math.min(remaining,.05)
    clock+=step
    const event=drive(d,s,signalClock(s),step)
    if(updateShift(s,d.seconds,d.metres,d.assisting))matched=true
    remaining-=step
    if(!away&&s.minute<1410&&waitForDropoff(s,d,step)&&!event){
      nextStop('车停稳了，乘客拿好随身物品下了车。')
      return
    }
    if(!event&&d.assisting&&!d.auto&&arrived(s))break
    if(event){
      audio.sound(s.stop?'whistle':event.collision?'impact':'fine');save()
      if(event.locked){
        if(!away)view.draw(s,clock,false,d)
        show('exam',ui.examPanel(s,true))
        return
      }
      if(s.stop){
        if(!away)view.draw(s,clock,false,d)
        show('roadside',ui.roadside(s))
        return
      }
      toast(event.text,4800)
      break
    }
  }
  if(matched){
    audio.sound('message')
    save()
    toast('快车来单！点「查看快车」 · 保留 6 分钟',2800)
  }else if(!empty&&hungry(s))toast('肚子开始叫了，点左上角的体力栏吃饭。',3300)
  const job=s.job
  if(!arrived(s)&&offerOnRoute())return
  if(incidentDue(s)&&!arrived(s)){
    s.lastIncident[job.k]=job.incident
    job.encounter=job.incident
    job.incident=-1
    stage('incident');audio.sound('alert')
    return
  }
  const at=arrived(s)
  if(at&&!d.near){
    if(screen&&droppingOff(s))hide()
    else if(!away&&screen)updatePanel()
    save()
    audio.sound('arrive')
    arrivalTip()
  }
  d.near=at
  if(!s.job&&(s.minute>=s.interval||dist(s.player,s.dispatchOrigin)>1100)){
    dispatch(s)
    if(!carOnline(s)&&s.waypoint===null&&!el('toast').textContent)toast('附近有新派单 · 点接单查看',1800)
  }
  if(!s.job&&s.minute>=HOURS){endShift();return}
  if(s.job&&s.minute>=1410){
    stopAuto();releaseOrder(s)
    change(s,{money:-10,score:-6,label:'深夜强制撤单'})
    save();endShift();return
  }
  return true
}
function loop(now){
  requestAnimationFrame(loop)
  const dt=Math.min(.5,Math.max(0,(now-last)/1000))
  last=now
  if(!playing||document.hidden||screen&&screen!=='roadside'&&!live())return
  if(touring!==null||screen==='roadside'){
    clock+=dt
    const sceneState=tourLight===null?s:{...s,...ui.tourPresets[tourLight].sky}
    view.draw(sceneState,clock,false,d)
    return
  }
  if(!advanceStreet(dt))return
  view.draw(s,clock,d.moved,d)
  if(now-lastHUD>95){renderUI();lastHUD=now}
  if(now-lastSave>3000){save();lastSave=now}
}
document.querySelectorAll('[data-icon]').forEach(n=>n.innerHTML=icon(n.dataset.icon))
for(let i=0;i<36;i++){
  const point=document.createElement('i')
  point.style.cssText=`top:${42+Math.random()*62}%;left:${Math.random()*100}%;width:${i%3+2}px;height:${i%3+2}px;animation-duration:${4+Math.random()*8}s;animation-delay:-${Math.random()*10}s`
  el('lights').append(point)
}
mainMenu()
requestAnimationFrame(loop)
