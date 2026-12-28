import {water,roads,spots,sights,destinations,places,route} from './world.js'
import {travelLine} from './navigator.js'
import {destination} from './economy.js'
const ink='#14233b',gold='#ffc64b',mint='#51f1ce'
const layers=new Map()
export function roadMap(c,px,py,k){
  c.fillStyle='#35465a'
  c.fillRect(0,0,c.canvas.width,c.canvas.height)
  c.fillStyle='#397462'
  c.beginPath();c.moveTo(px(0),py(4540))
  for(const [x,y] of [[3950,5280],[5100,8230],[5450,11350],[1940,12780],[0,12880]])c.lineTo(px(x),py(y))
  c.fill()
  c.fillStyle='#1f7fa9'
  for(const lake of water){
    c.beginPath()
    for(const loop of lake){
      loop.forEach(([x,y],i)=>i?c.lineTo(px(x),py(y)):c.moveTo(px(x),py(y)));c.closePath()
    }
    c.fill('evenodd')
  }
  c.beginPath()
  for(const e of roads){c.moveTo(px(e.a.x),py(e.a.y));c.lineTo(px(e.b.x),py(e.b.y))}
  c.lineWidth=Math.max(1,k*31);c.strokeStyle='#8795a8';c.stroke()
}
const itineraries=new WeakMap()
function itinerary(j){
  if(!j?.food||j.food.length<2)return
  const key=j.step+':'+j.points.join('-')
  if(itineraries.get(j)?.key===key)return itineraries.get(j)
  const stops=j.points.slice(j.step).map(id=>places[id])
  const legs=[]
  for(let i=1;i<stops.length;i++)legs.push(...route(stops[i-1],stops[i]))
  const trip={key,stops,legs}
  itineraries.set(j,trip)
  return trip
}
// Keep the map steady while driving. Reframe only after a stop, a change
// of order, or a detour beyond the bounds of the last preview.
function frame(trip,line,w,h,p){
  const previous=trip.frame
  if(previous&&Math.abs(p.x-previous.x)*previous.k<w/2-20&&Math.abs(p.y-previous.y)*previous.k<h/2-20)return previous
  const points=[...line,...trip.legs],xs=points.map(p=>p.x),ys=points.map(p=>p.y)
  const l=Math.min(...xs),r=Math.max(...xs),u=Math.min(...ys),b=Math.max(...ys)
  return trip.frame={x:(l+r)/2,y:(u+b)/2,k:Math.min(.28,(w-96)/(r-l),(h-94)/(b-u))}
}
export function mapView(canvas,s,large=false,d=null){
  const c=canvas.getContext('2d'),w=canvas.width,h=canvas.height,p=s.player,q=destination(s)
  const trip=itinerary(s.job),line=q?travelLine(s,d,q):[]
  const focus=large&&trip&&canvas.dataset.city!=='true'?frame(trip,line,w,h,p):null
  const k=focus?.k??(large?Math.min((w-28)/13600,(h-24)/15200):w/3250)
  const X=x=>(x-(focus?.x??(large?6800:p.x)))*k+w/2,Y=y=>(y-(focus?.y??(large?6000:p.y)))*k+h/2
  if(large){
    const key=focus?'trip':'map'
    if(!layers.has(key)||focus&&layers.get(key)!==focus.layer){
      const bg=document.createElement('canvas');bg.width=w;bg.height=h
      roadMap(bg.getContext('2d'),X,Y,k)
      layers.set(key,bg)
      if(focus)focus.layer=bg
    }
    c.drawImage(layers.get(key),0,0)
  }else{
    if(!layers.has('mini')){
      const bg=document.createElement('canvas')
      bg.width=1680;bg.height=1840
      roadMap(bg.getContext('2d'),x=>x*.09+210,y=>y*.09+350,.09)
      layers.set('mini',bg)
    }
    const width=w/k*.09,height=h/k*.09
    c.drawImage(layers.get('mini'),p.x*.09+210-width/2,p.y*.09+350-height/2,width,height,0,0,w,h)
  }
  const label=(t,x,y,size=21,color='#fffbec')=>{
    c.font='bold '+size+'px sans-serif';c.textBaseline='middle';c.textAlign='center'
    c.lineWidth=5;c.strokeStyle=ink;c.strokeText(t,x,y);c.fillStyle=color;c.fillText(t,x,y)
  }
  const dot=(a,r,col)=>{
    c.beginPath();c.arc(X(a.x),Y(a.y),r,0,Math.PI*2);c.fillStyle=col;c.fill();c.strokeStyle=ink;c.lineWidth=2;c.stroke()
  }
  if(large){
    for(const [name,x,y] of [['西 湖',3690,6810],['钱 塘 江',8640,9780],['武林',4700,3840],['城东',10920,1720],['滨江',9200,12200],['钱江新城',10300,5270],['奥体',12300,10040],['拱墅',4380,540]])label(name,X(x),Y(y),23)
    for(const a of destinations)if(!focus||a.kind==='food')dot(a,focus?4:2.7,a.kind==='food'?'#ffd799':'#eff1ed')
  }
  for(const a of sights){
    dot(a,large?7:4,gold)
    if(large&&['雷峰塔','大金球','杭州之门','断桥残雪','六和塔'].includes(a.name))label(a.name,X(a.x)+({大金球:-36,杭州之门:2,雷峰塔:-30}[a.name]||0),Y(a.y)+19,18,gold)
  }
  if(q){
    if(trip?.legs.length){
      c.save();c.beginPath()
      for(const u of trip.legs)c.lineTo(X(u.x),Y(u.y))
      c.setLineDash(large?[13,8]:[5,4])
      c.strokeStyle=ink;c.lineWidth=large?9:4.5;c.stroke()
      c.strokeStyle=gold;c.lineWidth=large?5:2.5;c.stroke()
      c.restore()
    }
    c.beginPath()
    for(const u of line)c.lineTo(X(u.x),Y(u.y))
    c.strokeStyle=ink;c.lineWidth=8;c.stroke()
    c.strokeStyle=mint;c.lineWidth=5;c.stroke()
    if(!trip)dot(q,8,gold)
  }
  if(!large&&s.flow){
    for(const v of s.flow.cars){
      if(v.v>1.6)continue
      const e=roads[v.edge],u=v.dir>0?v.u:e.length-v.u
      c.fillStyle='#ff9452'
      c.fillRect(X(e.a.x+e.dx*u)-1.7,Y(e.a.y+e.dy*u)-1.7,3.4,3.4)
    }
  }
  if(large&&!trip)spots.forEach((a,i)=>label(String(i+1),X(a.x),Y(a.y),24,mint))
  if(trip){
    for(let i=trip.stops.length-1;i>=0;i--){
      const a=trip.stops[i]
      dot(a,large?16:6,i?gold:mint)
      if(large){
        c.font='bold 22px sans-serif';c.fillStyle=ink
        c.fillText(String(i+s.job.step+1),X(a.x),Y(a.y))
      }
    }
  }
  c.save();c.translate(X(p.x),Y(p.y));c.rotate(p.angle)
  c.fillStyle='#ff7259';c.strokeStyle='white';c.lineWidth=2
  c.beginPath();c.moveTo(13,0);c.lineTo(-9,9);c.lineTo(-5,0);c.lineTo(-9,-9);c.closePath();c.fill();c.stroke();c.restore()
  if(large&&!s.job)canvas.onclick=ev=>{
    const rect=canvas.getBoundingClientRect()
    const x=(ev.clientX-rect.left)*w/rect.width,y=(ev.clientY-rect.top)*h/rect.height
    const dd=a=>Math.hypot(X(a.x)-x,Y(a.y)-y)
    const target=destinations.reduce((a,b)=>dd(a)<dd(b)?a:b)
    canvas.dispatchEvent(new CustomEvent('navigate',{detail:destinations.indexOf(target)}))
  }
}
