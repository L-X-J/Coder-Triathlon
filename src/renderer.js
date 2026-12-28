import * as T from 'three'
import {dist,roads,nodes,clamp,signalClock,nearest,along,signaled,light,police,home} from './world.js'
import {hold,playerPose,curbPoint,curbRadius} from './lanes.js'
import {laneGuide,travelLine} from './navigator.js'
import {hasArrow} from './signals.js'
import {arrived} from './simulation.js'
import {laneBoard,makeSignals} from './scene/signs.js'
import {traffic} from './scene/vehicles.js'
import {destination} from './economy.js'
import {streetGlow} from './scene/lighting.js'
import {atmosphere} from './scene/weather.js'
import {buildCity} from './scene/city.js'
import {landmarks} from './scene/landmarks.js'
import {person,walk} from './scene/actors.js'
import {scooter} from './scene/scooter.js'
import {prepareRider} from './scene/courier.js'
import {cab} from './scene/cab.js'
import {householdCars} from './scene/motors.js'
import {carBody} from './fleet.js'
import {box,drum,ring,textSign,mesh,unitBox} from './scene/shapes.js'
import {fallback} from './scene/fallback.js'

const skyDay=0xc9eaf2
const deltaAngle=(a,b)=>Math.atan2(Math.sin(b-a),Math.cos(b-a))
function makeRoadside(scene){
  const signals=makeSignals(scene)
  const officer=person(true),people=[officer,...[0xffb83b,0x93cce8,0xcf4643,0x7f58ab,0xf8deb3].map(c=>person(false,c))]
  const walkers=Array.from({length:32},(_,i)=>{
    const m=people[i<6?0:1+i%5].clone()
    scene.add(m);return m
  })
  return (s,t,near)=>{
    let i=0,cop=0,k=6
    const p=s.player
    for(const n of nodes){
      if(!signaled(n)||dist(n,p)>385)continue
      const phase=light(n,signalClock(s))
      if(police(n,s.day)&&cop<6){
        const m=walkers[cop++]
        m.visible=true;m.position.set(n.x+28,.23,n.y+28)
      }
      for(const e of n.edges){
        if(i===signals.length)break
        const sign=n===e.a?1:-1
        const where=hold(n,e)-16
        const loc=along(e,sign>0?where:e.length-where,-sign*27.6)
        const {group,update}=signals[i++]
        group.visible=!s.stop||dist(loc,p)>53
        group.position.set(loc.x,.2,loc.y)
        const go=e.h===phase.h
        update(go,s.vehicle===2&&hasArrow(n,e),-sign,e)
      }
    }
    for(const e of near){
      if(k>=walkers.length)break
      const pt=along(e,e.length*(.5+Math.sin(t*.19+e.id)*.25),e.id%2?28:-28)
      if(dist(p,pt)>320)continue
      const m=walkers[k++]
      m.position.set(pt.x,.16+Math.abs(Math.sin(t*5+k))*.14,pt.y)
      walk(m,t*5+k)
      m.rotation.y=-Math.atan2(e.dy,e.dx)+(Math.cos(t*.19+e.id)>0?0:Math.PI)
      m.visible=!s.stop||dist(pt,p)>43
    }
    for(;cop<6;cop++)walkers[cop].visible=false
    for(;k<walkers.length;k++)walkers[k].visible=false
    for(;i<signals.length;i++)signals[i].group.visible=false
  }
}
function navigation(scene){
  const bright=new T.MeshBasicMaterial({color:0x40ffca})
  const stripe=new T.InstancedMesh(unitBox,bright,220)
  stripe.frustumCulled=false
  const m=new T.Object3D()
  scene.add(stripe)
  const pad=new T.Group()
  const gold=new T.MeshBasicMaterial({color:0xffc546,transparent:true,opacity:.89,depthWrite:false})
  ring(pad,gold,.98,16,.66)
  const arrow=drum(pad,gold,0,16,0,5.2,0,10,6)
  scene.add(pad)
  let label,last
  return (s,t,focus,drive)=>{
    const goal=s.stop||focus?null:destination(s)
    pad.visible=!!goal;stripe.visible=!!goal
    if(!goal)return
    if(last!==goal){
      if(label){pad.remove(label);label.material.map.dispose();label.material.dispose()}
      label=textSign(goal.name,'#ffcb47','#1c2439',9)
      label.position.y=33;pad.add(label)
      last=goal
    }
    const line=laneGuide(s,drive,goal)
    const end=line.at(-1)??playerPose(s)
    const curb=s.job?.k===2
    const target=curb?curbPoint(s,goal,travelLine(s,drive,goal)):dist(end,goal)<36?end:goal
    const distance=dist(goal,s.player)
    const at=arrived(s)
    pad.position.set(target.x,.26,target.y)
    pad.scale.setScalar(curb?curbRadius/16:.5+.5*T.MathUtils.smoothstep(distance,20,135))
    label.visible=distance>110
    arrow.visible=!at
    arrow.position.y=19+Math.sin(t*4)*1.35
    gold.opacity=at?.64+Math.sin(t*4)*.16:.89
    stripe.visible=!at
    if(at)return
    let count=0
    for(let i=1;i<line.length&&count<220;i++){
      const a=line[i-1],b=line[i]
      if(dist(s.player,a)>1550)break
      const d=dist(a,b)
      if(d<.1)continue
      const angle=Math.atan2(b.y-a.y,b.x-a.x)
      for(let at=0;at<d&&count<220;at+=14){
        const len=Math.min(9,(d-at)*.78)
        const k=(at+len/2)/d
        m.position.set(a.x+(b.x-a.x)*k,.43,a.y+(b.y-a.y)*k)
        m.rotation.y=-angle;m.scale.set(len,.2,1.76)
        m.updateMatrix()
        stripe.setMatrixAt(count++,m.matrix)
      }
    }
    stripe.count=count;stripe.instanceMatrix.needsUpdate=true
  }
}
function softwareRendering(){
  // Antialiasing is immutable once WebGL creates the game context.
  const probe=document.createElement('canvas')
  probe.width=probe.height=1
  const gl=probe.getContext('webgl2',{powerPreference:'high-performance'})
  if(!gl)return false
  const debug=gl.getExtension('WEBGL_debug_renderer_info')
  const cpu=debug&&/swiftshader|llvmpipe|software|lavapipe/i.test(gl.getParameter(debug.UNMASKED_RENDERER_WEBGL))
  gl.getExtension('WEBGL_lose_context')?.loseContext()
  return !!cpu
}
export async function makeView(canvas,report){
  const cpu=softwareRendering()
  const gl=canvas.getContext('webgl2',{alpha:false,antialias:!cpu,powerPreference:'high-performance'})
  if(!gl)return fallback(canvas)
  const renderer=new T.WebGLRenderer({canvas,context:gl,antialias:!cpu})
  const scene=new T.Scene()
  scene.userData.software=cpu
  scene.userData.sightLine={value:new T.Vector4()}
  scene.background=new T.Color(skyDay);scene.fog=new T.FogExp2(skyDay,.00092)
  const camera=new T.PerspectiveCamera(58,1,.65,3600)
  const ambient=new T.HemisphereLight(0xeaf5ff,0xffdeba,1.8)
  const sun=new T.DirectionalLight(0xffedd0,2.08)
  sun.position.set(-700,1000,360)
  scene.add(ambient,sun,sun.target)
  renderer.shadowMap.enabled=!cpu
  renderer.shadowMap.type=T.PCFShadowMap
  sun.castShadow=!cpu
  sun.shadow.mapSize.setScalar(cpu||innerWidth<920?1024:1536)
  Object.assign(sun.shadow.camera,{left:-235,right:235,top:235,bottom:-235,near:60,far:2400})
  sun.shadow.camera.updateProjectionMatrix()
  sun.shadow.normalBias=.22
  sun.shadow.bias=-.000125
  sun.shadow.autoUpdate=false
  let lightX=Infinity,lightZ=Infinity,shadowTime=-1
  const night={value:0}
  const weather=atmosphere(scene),glow=streetGlow(scene)
  await report(33,'装配骑手和电动车')
  await prepareRider()
  await report(39,'铺设道路和街区')
  const shops=buildCity(scene,night)
  await report(60,'布置杭州地标')
  const icons=landmarks(scene,night)
  await report(75,'装配车辆和信号灯')
  const cells=scene.children.filter(m=>m.userData.range)
  const npc=traffic(scene,night),board=laneBoard(scene),street=makeRoadside(scene),nav=navigation(scene)
  const rides=householdCars(night)
  const models=[scooter(false,true,night),scooter(true,true,night),rides.electric,scooter(false,false,night),scooter(true,false,night),rides.used,rides.compact,rides.crossover]
  const character=new T.Group(),interior=cab()
  character.add(interior)
  models.forEach(m=>{
    character.add(m)
    m.traverse(o=>{if(o.isMesh)o.castShadow=o.receiveShadow=true})
  })
  scene.add(character)
  const shade=mesh(scene,new T.CircleGeometry(1,20),new T.MeshBasicMaterial({color:0x19202b,transparent:true,opacity:.39}))
  shade.rotation.x=-Math.PI/2
  const headlight=new T.SpotLight(0xfff7cb,0,84,.57,.58,1.3)
  character.add(headlight,headlight.target)
  headlight.position.set(6,5,0);headlight.target.position.set(28,0,0)
  const patrol=person(true),patrolShadow=shade.clone()
  patrol.scale.setScalar(1.22)
  scene.add(patrol,patrolShadow)
  let lastStop,stopTime=0,prevSpeed=0,lastMetres=0,firstPerson=false
  let last=0,yaw=null,tilt=0,focus=null,orbit=0,centre=null,near=[],scale=1,camOffset=0,zoom=1,drag
  let opening=false,recent=0,budget=cpu?515000:2000000,frames=0
  const orbitAt=p=>{focus=p;orbit=0;camOffset=0;zoom=1;yaw=null;opening=false}
  function projection(){
    const portrait=innerWidth<innerHeight
    camera.aspect=innerWidth/innerHeight
    camera.fov=firstPerson?(portrait?84:73):portrait?68:57
    camera.near=firstPerson?.16:.65
    camera.updateProjectionMatrix()
  }
  function resize(){
    const w=innerWidth,h=innerHeight
    projection()
    scale=Math.min(devicePixelRatio,Math.sqrt(budget/(w*h)),1.75)
    renderer.setPixelRatio(scale);renderer.setSize(w,h)
  }
  resize()
  addEventListener('resize',resize)
  canvas.onpointerdown=e=>{
    opening=false
    drag={x:e.clientX,y:e.clientY,id:e.pointerId};canvas.setPointerCapture(e.pointerId)
  }
  canvas.onpointermove=e=>{
    if(!drag||e.pointerId!==drag.id)return
    const dx=e.clientX-drag.x
    if(focus)orbit+=dx*.008
    else{
      camOffset+=dx*.008
      if(firstPerson)camOffset=clamp(camOffset,-1.42,1.42)
      tilt=clamp(tilt+(e.clientY-drag.y)*.004,firstPerson?-.43:-.14,firstPerson?.42:.64)
    }
    drag.x=e.clientX;drag.y=e.clientY
  }
  canvas.onlostpointercapture=()=>{drag=null}
  canvas.onwheel=e=>{zoom=clamp(zoom+e.deltaY*.001,.69,2)}
  function draw(s,t,moving,d){
    if(t>last&&t-last<1){
      recent+=(t-last)
      if(++frames===36){
        if(recent/frames>.042&&budget>405000){
          budget=Math.max(400000,budget*.64)
          resize()
        }
        frames=recent=0
      }
    }
    const dt=clamp(t-last,0,.24)
    last=t
    const p=s.player
    if(!centre||dist(p,centre)>230){
      centre={...p}
      near=roads.filter(e=>dist(p,e.a)<990||dist(p,e.b)<990||e===nearest(p))
    }
    night.value=clamp((s.minute-1050)/148,0,1)
    const cloudy=s.weather!=='晴',evening=clamp(1-Math.abs(s.minute-1060)/120,0,1)
    scene.fog.density=focus?.00066:s.weather==='雨'?.00138:.00087
    ambient.intensity=(cloudy?1.64:1.47)-night.value*.96
    sun.intensity=(cloudy?.95:2.32)*(1-night.value*.95)
    sun.color.set(0xffefd8).lerp(new T.Color(0xff945a),evening)
    headlight.intensity=night.value*355
    const pose=playerPose(s),a=pose.angle
    const follow=s.camera!=='sky'
    const first=s.camera==='first'&&!focus&&!s.stop
    if(first!==firstPerson){
      firstPerson=first
      projection()
    }
    if(yaw===null){
      yaw=a;character.rotation.y=-a
      if(!focus&&follow&&!first&&dist(p,home)<85&&s.day===1&&s.total===0&&Math.cos(a)>.9){
        // Frame Leifeng Pagoda on the first ride, including on narrow phones.
        opening=true
        const short=camera.aspect<.92&&innerHeight<710
        camOffset=short?-.486:camera.aspect<.92?-.536:-.12
        tilt=short?-.36:camera.aspect<.92?-.25:-.134
      }
    }
    if(first)yaw=a
    else if(!moving||d?.auto||d?.forward||s.vehicle===2)yaw+=deltaAngle(yaw,a)*Math.min(1,dt*5.5)
    if((opening||d?.auto||first&&!drag)&&moving){
      camOffset*=Math.exp(-dt*4.4);tilt*=Math.exp(-dt*4.4)
      if(Math.abs(camOffset)<.002)opening=false
    }
    if(!follow)yaw=-Math.PI/2
    const heading=yaw+camOffset
    if(d)d.yaw=(first?a:heading)+Math.PI/2
    const x=pose.x,z=pose.y
    character.position.set(x,.27+(moving&&!first?.07*Math.sin(t*32):0),z)
    character.rotation.y=-a
    const current=s.vehicle===2?(rides[carBody(s)]||models[2]):models[s.vehicle+(s.helmet?0:3)]
    const travel=Math.max(0,(d?.travel??0)-lastMetres)
    const speed=d?.velocity||0,curvature=pose.curvature||0
    current.userData.animate?.(speed,speed<prevSpeed-.25||d?.stopped,travel,curvature)
    lastMetres=d?.travel??0;prevSpeed=speed
    const car=s.vehicle===2
    interior.visible=first&&car
    if(interior.visible)interior.userData.steer(curvature,d?.kmh??0)
    models.forEach(m=>m.visible=m===current&&!interior.visible)
    if(current.userData.rider)current.userData.rider.visible=!first
    headlight.position.set(car?6:2.41,car?5:4.03,0)
    shade.position.set(x+.58,.32,z-.62);shade.scale.set(car?7:3.88,car?3.9:s.vehicle===1?1.88:1.455,1);shade.rotation.z=-a
    if(s.stop!==lastStop){
      lastStop=s.stop;stopTime=t
    }
    patrol.visible=patrolShadow.visible=!!s.stop
    if(s.stop){
      const tall=camera.aspect<1.11
      const faceX=Math.cos(a),faceZ=Math.sin(a)
      const walk=(s.stop.step===0?Math.max(0,1-(t-stopTime)/1.1):0)
      const behind=7+(s.vehicle===2?3:0)+walk*5,side=3+walk*6
      patrol.position.set(x+faceX*behind-faceZ*side,.29+Math.sin(walk*23)*.14,z+faceZ*behind+faceX*side)
      patrol.rotation.y=-a-Math.PI-.55
      patrolShadow.position.set(patrol.position.x+1,.31,patrol.position.z-1)
      patrolShadow.scale.set(3.2,2.1,1)
      character.rotation.y=-a
      const w=innerWidth,h=innerHeight
      camera.setViewOffset(w,h,tall?0:Math.min(258,w*.24),tall?h*.26:0,w,h)
      const r=(tall?Math.max(23,13/camera.aspect):22)+(s.vehicle===2?7:0)
      const sideAngle=a+Math.PI*.5+.23
      const cx=x+faceX*2.2,cz=z+faceZ*2.2
      camera.position.set(cx+Math.cos(sideAngle)*r,10.6,cz+Math.sin(sideAngle)*r)
      camera.lookAt(cx,4.8,cz)
    }else if(focus){
      orbit+=dt*.12
      const item=icons.find(v=>v.p===focus)
      const r=Math.max(item.radius,item.width/(.85*camera.aspect))*zoom
      const x=focus.site.x,z=focus.site.y
      const start=item.start
      camera.position.set(x+Math.sin(orbit+start)*r,item.height*.8+r*item.pitch,z+Math.cos(orbit+start)*r)
      camera.lookAt(x,item.height*.46,z)
    }else if(first){
      const [forward,height,side]=car?[.13,4.88,-1.23]:s.vehicle===1?[1.46,5.36,0]:[.02,5.95,0]
      const eye=camera.position
      eye.set(x+forward*Math.cos(a)-side*Math.sin(a),height,z+forward*Math.sin(a)+side*Math.cos(a))
      camera.lookAt(eye.x+Math.cos(heading),height-Math.tan((car?.075:.205)+tilt),eye.z+Math.sin(heading))
    }else{
      const distance=(follow?(car?49:44):226)*zoom
      const pitch=follow?.35+tilt:.96
      const f=distance*Math.cos(pitch)
      camera.position.set(x-Math.cos(heading)*f,(car?6:4.8)+distance*Math.sin(pitch),z-Math.sin(heading)*f)
      const lead=follow?34:15
      camera.lookAt(x+Math.cos(heading)*lead,3,z+Math.sin(heading)*lead)
    }
    if(!s.stop&&camera.view?.enabled)camera.clearViewOffset()
    const sightLine=scene.userData.sightLine
    if(focus){
      const info=icons.find(v=>v.p===focus)
      sightLine.value.set(focus.site.x,info.height*.39,focus.site.y,Math.min(75,info.width*.32))
    }else sightLine.value.set(x,5,z,s.stop?10:4.5)
    weather(camera,s,t,dt,night.value,evening)
    camera.updateMatrixWorld()
    // Skip distant groups before submitting their geometry to the GPU.
    const anchor=focus?.site||p
    // Snap the shadow camera to a world-space grid. Static geometry remains
    // stable while panning, and only the nearby blocks need a depth pass.
    const ax=Math.round(anchor.x/10)*10,az=Math.round(anchor.y/10)*10
    if(lightX!==ax||lightZ!==az||t-shadowTime>(cpu?.25:.065)){
      lightX=ax;lightZ=az;shadowTime=t
      sun.target.position.set(ax,0,az)
      sun.position.set(ax-700,1000,az+360)
      sun.shadow.needsUpdate=true
    }
    for(const cell of cells){
      const {center,radius}=cell.boundingSphere
      const range=cell.userData.range*(cpu?.52:1)+Math.min(radius,cpu?280:415)+(focus?240:0)
      cell.visible=(center.x-anchor.x)**2+(center.z-anchor.y)**2<range*range
    }
    const reading=destination(s)
    for(const {model,sign,p:spot} of shops){
      const loc=model.position
      const ox=camera.position.x-x,oz=camera.position.z-z
      const closest=clamp(((loc.x-x)*ox+(loc.z-z)*oz)/(ox*ox+oz*oz),0,1)
      const covered=closest>.01&&closest*camera.position.y<30&&Math.hypot(loc.x-x-ox*closest,loc.z-z-oz*closest)<24
      model.visible=!covered&&dist(spot,focus?.site||p)<(cpu?650:1200)
      sign.visible=model.visible&&!focus&&!s.stop&&dist(p,spot)<285&&dist(p,spot)>58&&spot!==reading
      if(sign.visible){
        const at=sign.position.clone().project(camera)
        sign.visible=at.z<1&&Math.abs(at.x)<.77&&Math.abs(at.y)<.87
        // Cap the screen size when passing under a sign on a narrow phone.
        const size=Math.min(5.8,dist(p,spot)*Math.min(camera.aspect,1)*.076)
        sign.scale.set(size*(spot.name.length+1)*.8,size,1)
      }
    }
    for(const {m,label,p:point,height} of icons){
      const len=dist(focus?.site||p,point.site)
      m.visible=len<(cpu?1400:2500)
      label.visible=!focus&&len<1200&&len>110&&!s.stop&&!(opening&&innerHeight<710)
      if(label.visible){
        const narrow=camera.aspect<.86?.87:1
        label.scale.set(Math.max(19,len*.044)*point.name.length*narrow,Math.max(18,len*.05)*narrow,1)
      }
    }
    npc(s,!!focus)
    board(s,!!focus||!!s.stop)
    if(!focus)street(s,t,near)
    glow(camera,s,near,night.value,focus||s.stop)
    nav(s,t,focus,d)
    renderer.render(scene,camera)
  }
  return {draw,resize,orbitAt,reset(){orbitAt(null);tilt=0},is3D:true}
}
