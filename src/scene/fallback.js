import {chassis} from '../chassis.js'
import {playerChassis} from '../physics.js'
import {hasArrow,signalPost} from '../signals.js'
import {roadMap} from '../map.js'
import frontages from './fronts.json' with {type:'json'}
import {places,blocks,dist,roads,signaled,light,signalClock,along} from '../world.js'
import {destination} from '../economy.js'
import {curbPoint,curbRadius,bikeCentre,divider,shoulder,roadHalf,stopLine,incoming,pointAt,solidStart,npcPose,playerPose} from '../lanes.js'
import {laneGuide,travelLine} from '../navigator.js'

function streets(c,s,k){
  const near=roads.filter(e=>Math.abs(e.a.x-s.player.x)<e.length+innerWidth/k&&Math.abs(e.a.y-s.player.y)<e.length+innerHeight/k)
  const line=(e,dir,side,width,color,start=0,end=e.length)=>{
    const a=pointAt(e,dir,start,side),b=pointAt(e,dir,end,side)
    c.beginPath();c.moveTo(a.x,a.y);c.lineTo(b.x,b.y)
    c.lineWidth=width;c.strokeStyle=color;c.stroke()
  }
  c.lineCap='round'
  for(const e of near)line(e,1,0,roadHalf*2+7,'#d5cbb5')
  for(const e of near)line(e,1,0,roadHalf*2,'#465367')
  c.lineCap='butt'
  for(const e of near)for(const dir of [-1,1]){
    const n=incoming(e,dir),stop=e.length-stopLine(n,e)
    const until=n.edges.length>2?e.length-solidStart(e,n):e.length-roadHalf
    line(e,dir,bikeCentre,2.94,'#346866',roadHalf,e.length-roadHalf)
    line(e,dir,shoulder,.15,'#f4ecd8',roadHalf,e.length-roadHalf)
    line(e,dir,.18,.14,'#ffc44f',roadHalf,e.length-roadHalf)
    c.setLineDash([4,6])
    line(e,dir,divider,.16,'#f4ecd8',roadHalf,until)
    c.setLineDash([])
    if(n.edges.length<3)continue
    line(e,dir,divider,.17,'#f4ecd8',until,stop)
    line(e,dir,5.13,9.95,'#f4ecd8',stop-.21,stop+.21)
    for(let y=-9.5;y<=9.5;y++)line(e,dir,y,.48,'#bdbfc0',stop+1.43,stop+4.97)
  }
  // Paint signals last so the opposite crosswalk cannot cover them.
  for(const e of near)for(const dir of [-1,1]){
    const n=incoming(e,dir)
    if(!signaled(n))continue
    const {x,y,angle,reach}=signalPost(n,e)
    c.save();c.translate(x,y);c.rotate(angle+Math.PI/2)
    c.strokeStyle='#132338';c.lineWidth=.4
    c.beginPath();c.moveTo(0,0);c.lineTo(-reach,0);c.stroke()
    c.translate(-reach,0)
    c.beginPath();c.arc(0,0,1.25,0,Math.PI*2)
    c.fillStyle=light(n,signalClock(s)).h===e.h?'#50ff8b':'#ff4942';c.fill();c.stroke()
    if(s.vehicle===2&&hasArrow(n,e)){
      c.font='bold 3.8px sans-serif';c.lineWidth=.95
      c.strokeText('➜',1.6,1.2);c.fillText('➜',1.6,1.2)
    }
    c.restore()
  }
}
function vehicle(c,p,bike,color,braking,main){
  c.save();c.translate(p.x,p.y);c.rotate(p.angle)
  const parcel=main?.vehicle===1,helmet=main?.helmet??true
  const spec=main?playerChassis(main):chassis(bike?0:2)
  c.scale(spec.half/(parcel?7:bike?6:7.35),spec.width/(parcel?2.65:bike?2.3:3.45))
  const w=bike?4.6:6.9,l=bike?12:14.7
  const box=(x,y,b,h,fill)=>{c.fillStyle=fill;c.fillRect(x,y,b,h)}
  box(-l/2-.4,-w/2+.7,l+.6,w,'#0c1828a8')
  if(parcel){
    box(-6.6,-2.65,8.1,5.3,'#f8f9f5')
    for(const side of [-1,1]){
      box(-4.9,side*2.52-.39,2.6,.78,'#101927')
      box(-6.6,side*2.12-.2,.4,.48,'#e33335')
      box(-6.1,side*1.93-.1,7,.2,'#b3c3c9')
    }
    box(-6.1,-.52,7,1.04,color)
    box(1.6,-2.28,3.87,4.56,'#ffffff')
    box(5.3,-2.15,.78,4.3,'#72b0c2')
    box(6.08,-.55,1,1.1,'#101927')
  }else if(bike){
    box(-6,-.8,11.8,1.6,'#101927')
    box(-5.5,-2.2,4,4.4,color)
    box(-1,-1.6,4,3.2,color)
    box(3,-2,.65,4,'#12223b')
    c.beginPath();c.arc(1,0,1.6,0,Math.PI*2);c.fillStyle=helmet?'#fff8d8':'#d27d54';c.fill()
  }else{
    box(-7.25,-3.4,14.5,6.8,color)
    box(-4.3,-2.85,8.7,5.7,'#183246')
    box(-3,-2.4,5.1,4.8,color)
    if(main)box(-1.9,-1.72,1.8,3.44,'#effff0')
    for(const side of [-2.2,2.2]){
      box(6.5,side-.77,1,1.54,'#fffedc')
      box(-7.65,side-.89,1.2,1.78,braking?'#ff180d':'#9d3835')
    }
  }
  if(main){
    c.lineWidth=.68;c.strokeStyle='#fffdb1'
    c.beginPath();c.arc(0,0,10,0,Math.PI*2);c.stroke()
    c.fillStyle='#fffdb1';c.beginPath();c.moveTo(14,0);c.lineTo(9,-2.6);c.lineTo(9,2.6);c.fill()
  }
  c.restore()
}
export function fallback(canvas){
  const c=canvas.getContext('2d')
  function resize(){
    const r=Math.min(devicePixelRatio||1,2)
    canvas.width=innerWidth*r;canvas.height=innerHeight*r
    canvas.style.width=innerWidth+'px';canvas.style.height=innerHeight+'px'
    c.setTransform(r,0,0,r,0,0)
  }
  const roofs=['#aa8571','#54606c','#d8b996','#7d99aa','#6d6c5b']
  const sites=frontages.map(([id,u,w,d,style])=>{
    const e=roads[id],p=along(e,Math.abs(u),Math.sign(u)*(16+d/2))
    return [p.x,p.y,w,d,Math.atan2(e.dy,e.dx)*180/Math.PI,roofs[style]]
  })
  const outlines=blocks.concat(sites)
  resize();addEventListener('resize',resize)
  function draw(s,t,move,d){
    const p=playerPose(s),goal=destination(s),k=innerWidth>700?6.7:5.3
    const X=x=>(x-p.x)*k+innerWidth*.5,Y=y=>(y-p.y)*k+innerHeight*.5
    if(d)d.yaw=0
    roadMap(c,X,Y,k)
    for(const [x,z,w,b,a,roof] of outlines){
      if(Math.abs(x-p.x)>innerWidth/k||Math.abs(z-p.y)>innerHeight/k)continue
      c.save();c.translate(X(x),Y(z));c.rotate(a*Math.PI/180)
      c.fillStyle='#736958';c.fillRect(-w*k/2,-b*k/2,w*k,b*k)
      c.fillStyle=typeof roof==='string'?roof:'#dac9ab';c.fillRect(-w*k/2,-b*k/2-7,w*k,b*k)
      c.restore()
    }
    c.save()
    c.translate(innerWidth*.5,innerHeight*.5);c.scale(k,k);c.translate(-p.x,-p.y)
    streets(c,s,k)
    if(goal){
      c.beginPath()
      for(const u of laneGuide(s,d,goal))c.lineTo(u.x,u.y)
      c.setLineDash([3,1]);c.lineWidth=.47;c.strokeStyle='#6affd7';c.stroke();c.setLineDash([])
      if(s.job?.k===2){
        const pad=curbPoint(s,goal,travelLine(s,d,goal))
        c.beginPath();c.arc(pad.x,pad.y,curbRadius,0,Math.PI*2)
        c.strokeStyle='#ffc546';c.lineWidth=.35;c.stroke()
      }
    }
    const paints=['#ffdd8b','#73a0d1','#d45444','#b7c3d8','#e5e2cd']
    for(const v of s.flow?.cars||[])vehicle(c,npcPose(v),v.lane===2,paints[v.id%paints.length],v.braking)
    vehicle(c,p,s.vehicle!==2,['#ffb129','#398fe5','#16bfad'][s.vehicle],d?.braking,s)
    c.restore()
    for(const q of places){
      if(dist(p,q)>800)continue
      c.fillStyle='#14243d';c.fillRect(X(q.x)-43,Y(q.y)-46,86,24)
      c.textAlign='center';c.font='bold 14px sans-serif'
      c.fillStyle=q===goal?'#ffcd44':'#ffffff'
      c.fillText(q.name,X(q.x),Y(q.y)-28)
    }
  }
  return {draw,resize,orbitAt(){},reset(){},is3D:false}
}
