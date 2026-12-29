import * as T from 'three'
import {blocks,district,nearest,roads,route,water} from '../world.js'
import {time,destination} from '../economy.js'
import {carBody} from '../fleet.js'
import {mesh} from './shapes.js'

function display(model,x,y,z,w,h,pixels,angle){
  const canvas=document.createElement('canvas')
  canvas.width=pixels;canvas.height=Math.round(pixels*h/w)
  const map=new T.CanvasTexture(canvas)
  map.colorSpace=T.SRGBColorSpace
  map.anisotropy=4
  const panel=mesh(model,new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({map}),x,y,z)
  panel.rotation.set(0,-Math.PI/2,angle,'ZYX')
  return {c:canvas.getContext('2d'),map}
}

const colors={electric:'#53dfcf',crossover:'#f2b976',compact:'#ff794a',used:'#a4b9cb'}

function dial(c,x,y,fraction,color){
  const start=.74*Math.PI,arc=Math.PI*1.52
  const sweep=(a,b,width,stroke,radius=82)=>{
    c.lineWidth=width;c.strokeStyle=stroke
    c.beginPath();c.arc(x,y,radius,start+arc*a,start+arc*b);c.stroke()
  }
  sweep(0,1,2,'#547184',91)
  sweep(0,1,7,'#243944')
  sweep(0,Math.max(.01,fraction),7,color)
  for(let j=0;j<=24;j++){
    const theta=start+arc*j/24,tick=j%4===0
    c.lineWidth=tick?3:1.4;c.strokeStyle=tick?'#e5f4f5':'#7796a3'
    c.beginPath()
    for(const r of [tick?61:67,72])c.lineTo(x+Math.cos(theta)*r,y+Math.sin(theta)*r)
    c.stroke()
  }
}

function clusterFace(c,speed,reverse,style){
  const glow=c.createLinearGradient(0,0,0,231),accent=colors[style]
  const classic=style==='compact'||style==='used'
  glow.addColorStop(0,classic?'#231f24':'#102432')
  glow.addColorStop(.56,'#091117');glow.addColorStop(1,'#121b21')
  c.fillStyle=glow;c.fillRect(0,0,768,231)
  c.textAlign='center'
  c.fillStyle=accent
  if(classic){
    dial(c,160,112,speed/60,accent)
    dial(c,608,112,speed/60,accent)
  }else{
    for(const side of [-1,1]){
      for(let j=0;j<19;j++){
        c.fillStyle=(j<=speed*.3)?accent:'#36505a'
        const x=384+side*(294-6*j)
        c.fillRect(x,157-5*j,side*3,-11-j*.7)
      }
      c.fillStyle='#617b89'
      c.fillRect(384+side*113,43,1.5,87)
    }
  }
  c.fillStyle=accent
  c.font='bold 51px sans-serif';c.fillText(reverse?'R':'D',167,126)
  c.fillStyle='#c9e1ed';c.font='bold 27px sans-serif';c.fillText('km/h',599,121)
  c.fillStyle='#f1f7ff';c.font='600 101px sans-serif';c.fillText(speed,384,113)
  c.fillStyle=accent;c.fillRect(320,132,128,3)
}

// Only rebuild the neighbourhood when the car leaves its cached centre.
// Paths are world-locked and rotate together with the active road and route.
function neighbourhood(p){
  const land=new Path2D(),lakes=new Path2D(),street=new Path2D()
  for(const [x,y,w,d,a] of blocks){
    if(Math.abs(x-p.x)>1560||Math.abs(y-p.y)>1560)continue
    const cos=Math.cos(a*Math.PI/180),sin=Math.sin(a*Math.PI/180)
    land.moveTo(x+(-w*cos+d*sin)*.5,y+(-w*sin-d*cos)*.5)
    for(const [u,v] of [[1,-1],[1,1],[-1,1]]){
      land.lineTo(x+(u*w*cos-v*d*sin)*.5,y+(u*w*sin+v*d*cos)*.5)
    }
    land.closePath()
  }
  for(const lake of water)for(const loop of lake){
    loop.forEach(([x,y],i)=>i?lakes.lineTo(x,y):lakes.moveTo(x,y))
    lakes.closePath()
  }
  for(const road of roads){
    if(Math.abs(road.a.x-p.x)>road.length+1540||Math.abs(road.a.y-p.y)>road.length+1540)continue
    street.moveTo(road.a.x,road.a.y);street.lineTo(road.b.x,road.b.y)
  }
  return {land,lakes,street,x:p.x,y:p.y}
}

export function instruments(model){
  const cluster=display(model,2.297,3.545,-1.23,1.696,.51,768,-.27)
  const centerDisplay=display(model,1.879,3.453,.774,1.198,.832,576,-.22)
  let lastSpeed,backing,lastRoad,lastMinute,lastX=Infinity,lastY=Infinity,lastHeading,style,local,lastGoal
  return (kmh,reverse,s)=>{
    const speed=Math.round(Math.abs(kmh)),body=carBody(s)||'electric'
    if(speed!==lastSpeed||backing!==reverse||body!==style){
      if(body!==style)lastRoad=null
      lastSpeed=speed;backing=reverse;style=body
      clusterFace(cluster.c,speed,reverse,style)
      cluster.map.needsUpdate=true
    }
    const p=s.player,minute=Math.floor(s.minute),edge=nearest(p),goal=destination(s)
    if(lastRoad===edge&&minute===lastMinute&&lastGoal===goal&&Math.hypot(p.x-lastX,p.y-lastY)<3&&Math.abs(p.angle-lastHeading)<.035)return
    lastRoad=edge;lastMinute=minute;lastX=p.x;lastY=p.y;lastHeading=p.angle;lastGoal=goal
    const {c,map}=centerDisplay
    if(!local||Math.hypot(p.x-local.x,p.y-local.y)>396)local=neighbourhood(p)
    c.fillStyle='#10191f';c.fillRect(0,0,576,400)
    c.save()
    c.beginPath();c.rect(0,61,576,263);c.clip()
    c.fillStyle='#1d2b35';c.fillRect(0,61,576,263)
    c.translate(288,223);c.rotate(-p.angle-Math.PI/2)
    c.scale(.325,.325);c.translate(-p.x,-p.y)
    c.fillStyle='#32444e';c.fill(local.land)
    c.fillStyle='#165779';c.fill(local.lakes,'evenodd')
    c.lineCap='round';c.lineJoin='round'
    c.strokeStyle='#566e7a';c.lineWidth=14;c.stroke(local.street)
    c.strokeStyle=colors[style];c.lineWidth=28
    c.beginPath()
    const line=goal?route(p,goal):[edge.a,edge.b]
    for(const q of line)c.lineTo(q.x,q.y)
    c.stroke()
    c.restore()
    c.fillStyle='#152635';c.beginPath();c.arc(288,223,29,0,Math.PI*2);c.fill()
    c.fillStyle='#f3fbff'
    c.beginPath();c.moveTo(288,201);c.lineTo(305,238);c.lineTo(288,230);c.lineTo(271,238);c.closePath();c.fill()
    c.font='600 31px "PingFang SC",sans-serif'
    c.fillText(district(p),22,41);c.fillText(time(s.minute),457,41)
    c.fillStyle=colors[style];c.font='bold 36px "PingFang SC",sans-serif'
    c.fillText(edge.name||'杭州',22,375,404)
    c.fillStyle='#a2b4bc';c.font='29px sans-serif';c.fillText(s.weather,493,373)
    map.needsUpdate=true
  }
}
