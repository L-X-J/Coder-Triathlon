import {validFree} from './free-drive.js'
import {lanes,makeTurn,passingSide} from './lanes.js'
import {validEntry} from './red-light.js'
import {validFlow,validTurn} from './flow.js'
import {validLicence} from './licence.js'
import {rates,validFleet,newMarket,hasAssist} from './fleet.js'
import {validIncident} from './incidents.js'
import {validParcels} from './parcels.js'
import {validFood} from './delivery.js'
import {validOrigin} from './origin.js'
import {onRoad,roads,nodes,along,offset,places,destinations,spawn,distance,dist,nearest} from './world.js'
import {modes,fresh,dispatch} from './economy.js'
export const key='hangzhou.35.save.v1'
export let available=true
export let damaged=false
let lastRead=null
// A suspended tab can wake before its pending "storage" event is delivered.
export function currentSave(){
  if(!available)return true
  try{return localStorage.getItem(key)===lastRead}
  catch{available=false;return true}
}
// v1 ran on a square grid. Map a former address to its stable ID. Do not
// overwrite the old record until the user actually resumes a validated game.
function migrate(old){
  const legacySpeed=[25,22,52]
  if(!Number.isFinite(old.player?.x)||!Number.isFinite(old.player?.y)||!old.config)throw new Error('Invalid v1')
  const initial=fresh({...old.config,rate:10})
  const s={...initial,...old,config:initial.config,version:2}
  const j=s.job
  const legacyGrid=[0,1,2,3,5,6,7]
  const anchors=places.slice(0,38).map(p=>({id:p.id,x:116+232*legacyGrid[p.id%7],y:169+188*Math.floor(p.id/7)}))
  const near=anchors.reduce((best,p)=>dist(old.player,best)<dist(old.player,p)?best:p)
  const id=j&&j.stage!=='drive'?j.points[j.step]:near.id
  const address=places[id],edge=nearest(address)
  s.player=id===12&&!j?spawn():{x:address.x,y:address.y,edge:edge.id,angle:Math.atan2(edge.dy,edge.dx)}
  if(j){
    const points=j.points.slice(j.step).map(i=>places[i])
    const remaining=points.reduce((v,q,i)=>v+distance(i?points[i-1]:s.player,q),0)
    Object.assign(j,{legacy:true,distance:0,km:remaining,rate:1,slow:false,stack:false,
      incident:-1,customer:true,extraTime:1,deadline:Math.max(j.deadline,s.minute+remaining*.075/legacySpeed[j.k]+15)})
  }
  dispatch(s)
  return s
}
// Version 2 used separate centrelines for several nearly coincident forks.
// Reproject only players on those exact old segments. All address IDs survive.
const oldForks={
  348:[270,352,1127],470:[352,361,1127],1010:[741,778,1128],1011:[741,780,1128],
  1061:[782,790,1129],1062:[782,796,1129],1073:[792,820,1072],1070:[791,795,1075]
}
function restoreFork(s){
  const p=s.player
  if(!p||!Object.hasOwn(oldForks,p.edge)||onRoad(p))return
  const [i,j,common]=oldForks[p.edge],a=nodes[i],b=nodes[j],length=dist(a,b)
  const old={a,b,length,dx:(b.x-a.x)/length,dy:(b.y-a.y)/length}
  if(dist(p,along(old,offset(p,old)))>=2)return
  const choices=[roads[common],roads[p.edge]].map(e=>along(e,offset(p,e)))
  choices.sort((a,b)=>dist(p,a)-dist(p,b))
  Object.assign(p,choices[0])
  s.redEntry=null
  s.turn=null
  s.flow=null
}
function addFleet(s){
  // Honour accepted orders without retroactively charging a rental.
  s.version=3
  s.config.noCar=false
  s.leases={}
  s.lastMeal=480
  s.fatigue=0
  s.lastIncident=[-1,-1,-1]
  s.hail=newMarket(s.minute)
  if(s.job){
    s.job.loaner=s.job.k!==2
    s.job.spent=0;s.job.saved=0
    s.job.cruise=false;s.job.assisted=false
    if(s.job.incident==null)s.job.incident=-1
  }else if(s.vehicle===0)s.vehicle=1
  if(!s.job&&!s.record&&!s.stop&&!s.summary)dispatch(s)
}
// Only the cross-section changed. Preserve longitudinal positions, vehicle
// identities, active contracts and tickets. Incomplete evidence references
// the former stop line and cannot be joined to a new observation.
function metricRoads(s){
  const side=x=>Math.sign(x)*(
    Math.abs(x)<9.4?lanes[0]:Math.abs(x)<18.5?lanes[1]:Math.abs(x)<21?passingSide:lanes[2])
  function convert(t){
    if(!t||!validTurn(t))return null
    return makeTurn(roads[t.from],nodes[t.node],roads[t.to],side(t.side),side(t.exit))
  }
  s.version=4
  s.turn=convert(s.turn)
  s.redEntry=null
  if(validFlow(s.flow)&&s.flow)for(const v of s.flow.cars)v.turn=convert(v.turn)
}
function validShift(s){
  const h=s.hail,j=s.job
  return Number.isInteger(s.day)&&s.day>=1&&Number.isFinite(s.lastMeal)&&
    Number.isFinite(s.fatigue)&&s.fatigue>=0&&s.fatigue<1&&h&&
    [h.next,h.until,h.moved,h.empty,h.cost].every(n=>Number.isFinite(n)&&n>=0)&&
    s.lastIncident?.length===3&&s.lastIncident.every((id,k)=>validIncident(k,id))&&
    (!j||validIncident(j.k,j.incident)&&(j.stage!=='incident'||j.encounter>=0&&validIncident(j.k,j.encounter))&&
      rates.includes(j.rate)&&Number.isFinite(j.spent)&&Number.isFinite(j.saved)&&
      (!j.cruise||hasAssist(s))&&(!j.assisted||hasAssist(s)))
}
export function read(){
  let raw
  try{lastRead=raw=localStorage.getItem(key)}
  catch{available=false;return null}
  damaged=false
  if(!raw)return null
  try{
    const data=JSON.parse(raw)
    const s=data.version===undefined?migrate(data):data
    restoreFork(s)
    if(s.version===2)addFleet(s)
    if(s.version===3)metricRoads(s)
    const order=o=>[0,1,2].includes(o.k)&&o.points.length>=2&&o.points.every(id=>!!places[id])
    if(s.version!==4||!validFleet(s)||!validShift(s)||!validLicence(s)||!validOrigin(s.origin)||!validFood(s)||!validParcels(s.job)||
      (s.origin?.step&&(s.day!==1||s.job||s.stop||s.summary||s.ended||s.record))||
      !rates.includes(s.config.rate)||!Number.isFinite(s.player.angle)||
      !onRoad(s.player)||!modes[s.config.level]||!Number.isFinite(s.balance)||
      !Array.isArray(s.tickets)||!s.tickets.every(t=>Number.isFinite(t.fine)&&Number.isFinite(t.points))||
      (s.stop&&(![0,1,2,3].includes(s.stop.step)||!s.tickets.some(t=>!t.paid)))||
      !Number.isFinite(s.minute)||!s.skills||!s.log||!s.history||!s.events||
      s.orders.length!==3||!s.orders.every(order)||
      (s.job&&(!order(s.job)||!places[s.job.points[s.job.step]]||
      !['drive','kitchen','gate','parcel','bundle','stack','story','incident'].includes(s.job.stage)))||
      (s.waypoint!==null&&!destinations[s.waypoint]))throw new Error('Invalid save')
    if(!Array.isArray(s.recentFood)||s.recentFood.length>8||
      !s.recentFood.every(pair=>Array.isArray(pair)&&pair.length===2&&pair.every(id=>places[id])))s.recentFood=[]
    // Traffic can be regenerated independently without risking the household or an order.
    if(!validFlow(s.flow))s.flow=null
    if(!validTurn(s.turn))s.turn=null
    if(s.redEntry&&!validEntry(s.redEntry))s.redEntry=null
    if(![0,1].includes(s.lane))s.lane=1
    if(s.lateral&&(s.vehicle!==2||s.lateral.length!=null&&!(Number.isFinite(s.lateral.length)&&s.lateral.length>0)||
      ![0,1].includes(s.lateral.from)||!(s.lateral.progress>=0&&s.lateral.progress<=1)))s.lateral=null
    if(s.pass&&(s.vehicle===2||s.wrong||s.turn||!Number.isFinite(s.pass.at)||!Number.isInteger(s.pass.target)||
      !Number.isFinite(s.pass.progress)||s.pass.progress<0||s.pass.progress>1))s.pass=null
    if(s.free&&!validFree(s))s.free=null
    if(!s.orders[2].fare&&!s.job&&!s.summary&&!s.stop){
      const refreshed={...s}
      dispatch(refreshed)
      s.orders[2]=refreshed.orders[2]
    }
    return s
  }catch{damaged=true;return null}
}
export function write(state){
  if(!available)return false
  try{
    const raw=JSON.stringify(state)
    localStorage.setItem(key,raw)
    lastRead=raw
    damaged=false
    return true
  }catch{available=false;return false}
}
export function erase(){
  try{
    localStorage.removeItem(key)
    lastRead=null
    damaged=false
    return true
  }catch{return false}
}
