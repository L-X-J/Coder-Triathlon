import * as T from 'three'
import {dist,roads,nodes,clamp,signalClock,nearest,along,signaled,light,police,home} from './world.js'
import {playerPose,curbPoint,curbRadius} from './lanes.js'
import {laneGuide,travelLine} from './navigator.js'
import {hasArrow,signalPost} from './signals.js'
import {arrived} from './simulation.js'
import {laneBoard,makeSignals} from './scene/signs.js'
import {traffic} from './scene/vehicles.js'
import {destination} from './economy.js'
import {playerChassis} from './physics.js'
import {chassisShadow,contactShadow,streetGlow} from './scene/lighting.js'
import {streetIrradiance} from './scene/irradiance.js'
import {sunlight} from './scene/sunlight.js'
import {finish} from './scene/finish.js'
import {reflections} from './scene/reflections.js'
import {tyreSpray} from './scene/spray.js'
import {atmosphere} from './scene/weather.js'
import {prepareMaterials} from './scene/materials.js'
import {prepareArchitecture} from './scene/architecture.js'
import {buildCity} from './scene/city.js'
import {landmarks} from './scene/landmarks.js'
import {person,walk} from './scene/actors.js'
import {scooter} from './scene/scooter.js'
import {preferences,tiers,districts} from './scene/quality.js'
import {prepareWalkers,walkers as animatedWalkers} from './scene/pedestrians.js'
import {prepareTrees} from './scene/foliage.js'
import {prepareStreetProps} from './scene/curbside.js'
import {prepareCars} from './scene/garage.js'
import {prepareRider} from './scene/courier.js'
import {cab} from './scene/cab.js'
import {householdCars} from './scene/motors.js'
import {carBody} from './fleet.js'
import {box,drum,ring,textSign,mesh,unitBox} from './scene/shapes.js'
import {fallback} from './scene/fallback.js'

const skyDay=0xc9eaf2
const deltaAngle=(a,b)=>Math.atan2(Math.sin(b-a),Math.cos(b-a))
function makeRoadside(scene){
  const signals=makeSignals(scene),crowd=animatedWalkers(scene)
  const officer=person(true),people=crowd?[officer]:[officer,...[0xffb83b,0x93cce8,0xcf4643,0x7f58ab,0xf8deb3].map(c=>person(false,c))]
  const walkers=Array.from({length:crowd?6:32},(_,i)=>{
    const m=people[i<6?0:1+i%5].clone()
    m.scale.setScalar(.224)
    scene.add(m);return m
  })
  return (s,t,near,hidden)=>{
    crowd?.(s,t,near,hidden)
    if(hidden){
      for(const person of walkers)person.visible=false
      for(const signal of signals)signal.group.visible=false
      return
    }
    let i=0,cop=0,k=6
    const p=s.player
    for(const n of nodes){
      if(!signaled(n)||dist(n,p)>385)continue
      const phase=light(n,signalClock(s))
      if(police(n,s.day)&&cop<6){
        const m=walkers[cop++]
        m.visible=true;m.position.set(n.x+11,.25,n.y+11)
      }
      for(const e of n.edges){
        if(i===signals.length)break
        const loc=signalPost(n,e)
        const {group,update}=signals[i++]
        group.visible=!s.stop||dist(loc,p)>53
        const go=e.h===phase.h
        update(go,s.vehicle===2&&hasArrow(n,e),loc)
      }
    }
    for(const e of near){
      if(k>=walkers.length)break
      const pt=along(e,e.length*.5+Math.sin(t*.063+e.id)*20,e.id%2?12.94:-12.94)
      if(dist(p,pt)>320)continue
      const m=walkers[k++]
      m.position.set(pt.x,.25+Math.abs(Math.sin(t*5+k))*.032,pt.y)
      walk(m,t*5+k)
      m.rotation.y=-Math.atan2(e.dy,e.dx)+(Math.cos(t*.063+e.id)>0?0:Math.PI)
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
  stripe.layers.set(1)
  pad.traverse(m=>m.layers.set(1))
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
    pad.position.set(target.x,.207,target.y)
    pad.scale.setScalar(curb?curbRadius/16:.25+.25*T.MathUtils.smoothstep(distance,20,135))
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
      for(let at=0;at<d&&count<220;at+=5){
        const len=Math.min(3.25,(d-at)*.78)
        const k=(at+len/2)/d
        m.position.set(a.x+(b.x-a.x)*k,.195,a.y+(b.y-a.y)*k)
        m.rotation.y=-angle;m.scale.set(len,.035,.39)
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
  const prefs=preferences(cpu),quality=prefs.quality
  Object.assign(scene.userData,{software:cpu,quality,cells:[]})
  scene.userData.sightLine={value:new T.Vector4()}
  scene.background=new T.Color(skyDay);scene.fog=new T.FogExp2(skyDay,.00092)
  const camera=new T.PerspectiveCamera(58,1,.65,3600)
  const night={value:0}
  scene.userData.evening={value:0}
  scene.userData.sunPower={value:0}
  scene.userData.minute={value:540}
  const weather=atmosphere(scene),glow=streetGlow(scene),mirror=reflections(scene,camera,renderer)
  await report(33,'加载街景材质和车辆')
  await Promise.all([
    prepareRider(),prepareMaterials(scene,renderer,night),prepareCars(scene.userData),prepareArchitecture(scene.userData),
    prepareStreetProps(scene),prepareTrees(scene),prepareWalkers(scene)
  ])
  const render=finish(scene,camera,renderer),spray=tyreSpray(scene)
  await report(39,'铺设道路和街区')
  streetIrradiance(scene)
  const {shops,wet}=buildCity(scene,night)
  delete scene.userData.wall
  await report(60,'布置杭州地标')
  const icons=landmarks(scene,night)
  await report(75,'装配车辆和信号灯')
  const activate=districts(scene)
  const npc=traffic(scene),board=laneBoard(scene),street=makeRoadside(scene),nav=navigation(scene)
  const rides=householdCars(scene.userData)
  const models=[scooter(false,true,scene.userData),scooter(true,true,scene.userData),rides.electric,scooter(false,false,scene.userData),scooter(true,false,scene.userData),rides.used,rides.compact,rides.crossover]
  const character=new T.Group(),interior=cab(scene.userData)
  character.add(interior)
  models.forEach(m=>{
    character.add(m)
    m.traverse(o=>{if(o.isMesh)o.castShadow=o.receiveShadow=true})
  })
  scene.add(character)
  const shade=mesh(scene,new T.PlaneGeometry(2,2),chassisShadow())
  shade.rotation.x=-Math.PI/2
  // Hiding the body from its reflection must not remove a light. Changing
  // the number of lights would recompile every PBR program for the cube.
  const lamps=new T.Group(),headlight=new T.SpotLight(0xe1efff,0,49,.37,.67,1.82)
  lamps.add(headlight,headlight.target)
  scene.add(lamps)
  headlight.target.position.set(15,.12,0)
  const patrol=person(true),patrolShadow=shade.clone()
  patrolShadow.material=contactShadow()
  patrol.scale.setScalar(.234)
  scene.add(patrol,patrolShadow)
  shade.layers.set(1);patrolShadow.layers.set(1)
  interior.traverse(m=>m.layers.set(1))
  const lightCity=sunlight(scene,renderer)
  let lastStop,stopTime=0,lastRoll=0,lastDrive=null,firstPerson=false
  let last=0,yaw=null,tilt=0,focus=null,orbit=0,centre=null,near=[],scale=1,camOffset=0,zoom=1,drag
  let maxBudget=cpu?515000:tiers[quality.value].pixels
  let opening=false,recent=0,budget=maxBudget,frames=0,stable=0
  const orbitAt=p=>{focus=p;orbit=0;camOffset=0;zoom=1;yaw=null;opening=false}
  function projection(){
    const portrait=innerWidth<innerHeight
    camera.aspect=innerWidth/innerHeight
    camera.fov=firstPerson?(portrait?84:71):portrait?66:55
    camera.near=firstPerson?.07:.21
    camera.updateProjectionMatrix()
  }
  function resize(){
    const w=innerWidth,h=innerHeight
    projection()
    scale=Math.min(Math.max(devicePixelRatio,tiers[quality.value].scale),Math.sqrt(budget/(w*h)),2)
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
    if(t>last&&t-last<.25&&quality.value!==3){
      recent+=(t-last)
      if(++frames===60){
        // Recover resolution slowly after a heavy intersection or a tour.
        const mean=recent/frames
        stable=mean<.021?stable+1:0
        const old=budget
        if(mean>.0215)budget=Math.max(cpu?400000:maxBudget*.5,Math.min(canvas.width*canvas.height,budget)*.8)
        else if(stable>=5&&budget<maxBudget){
          budget=Math.min(maxBudget,budget*1.24)
          stable=0
        }
        if(budget!==old)resize()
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
    scene.userData.minute.value=s.minute
    night.value=clamp((s.minute-1050)/148,0,1)
    const cloudy=s.weather!=='晴',evening=clamp(1-Math.abs(s.minute-1060)/120,0,1)
    scene.fog.density=focus?(cloudy?.00095:.00032):s.weather==='雨'?.00395:cloudy?.00225:.00157
    headlight.intensity=focus?0:(night.value+(cloudy?.16:0))*220
    const pose=playerPose(s),a=pose.angle
    const car=s.vehicle===2,followPitch=car?.185:.214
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
        camOffset=short?-.486:camera.aspect<.92?-.536:-.155
        tilt=(short?-.32:camera.aspect<.92?-.226:-.22)+.243-followPitch
      }
    }
    if(first)yaw=a
    else if(!moving||d?.auto||d?.forward||s.free||s.vehicle===2)yaw+=deltaAngle(yaw,a)*Math.min(1,dt*5.5)
    if((opening||d?.auto||first&&!drag)&&moving){
      camOffset*=Math.exp(-dt*4.4);tilt*=Math.exp(-dt*4.4)
      if(Math.abs(camOffset)<.002)opening=false
    }
    if(!follow)yaw=-Math.PI/2
    const heading=yaw+camOffset
    if(d)d.yaw=(first?a:heading)+Math.PI/2
    const x=pose.x,z=pose.y
    character.position.set(x,.148,z)
    character.visible=shade.visible=!focus
    character.rotation.y=-a
    lamps.position.copy(character.position)
    lamps.rotation.y=-a
    const current=s.vehicle===2?(rides[carBody(s)]||models[2]):models[s.vehicle+(s.helmet?0:3)]
    const roll=d?.roll??0,travel=d&&lastDrive===d?roll-lastRoll:0
    const speed=d?.velocity||0,curvature=(s.free?d?.curvature:pose.curvature)||0
    const braking=d?.braking||d?.stopped||Math.abs(speed)<.1
    current.userData.animate?.(speed,braking,travel,curvature,dt)
    lastDrive=d;lastRoll=roll
    interior.visible=first&&car
    if(interior.visible)interior.userData.steer(curvature,d?.kmh??0,speed<0,s)
    models.forEach(m=>m.visible=m===current&&!interior.visible)
    if(current.userData.rider)current.userData.rider.visible=!first
    const spec=playerChassis(s)
    headlight.position.set(spec.half,car?.88:1.17,0)
    shade.position.set(x,.18,z)
    shade.scale.set(spec.half*1.34,spec.width*1.66,1)
    shade.rotation.z=-a
    if(s.stop!==lastStop){
      lastStop=s.stop;stopTime=t
    }
    patrol.visible=patrolShadow.visible=!!s.stop
    if(s.stop){
      const tall=camera.aspect<1.11
      const faceX=Math.cos(a),faceZ=Math.sin(a)
      const walk=(s.stop.step===0?Math.max(0,1-(t-stopTime)/1.1):0)
      const behind=spec.half+1+walk*1.6,side=spec.width+.43+walk*1.8
      patrol.position.set(x+faceX*behind-faceZ*side,.19+Math.sin(walk*23)*.036,z+faceZ*behind+faceX*side)
      patrol.rotation.y=-a-Math.PI-.55
      patrolShadow.position.set(patrol.position.x,.228,patrol.position.z)
      patrolShadow.scale.set(.58,.46,1)
      character.rotation.y=-a
      const w=innerWidth,h=innerHeight
      camera.setViewOffset(w,h,tall?0:Math.min(258,w*.24),tall?h*.26:0,w,h)
      const r=(tall?Math.max(6.2,3.9/camera.aspect):6.2)+(car?2:0)
      const sideAngle=a+Math.PI*.5+.23
      const cx=x+faceX*.68,cz=z+faceZ*.68
      camera.position.set(cx+Math.cos(sideAngle)*r,2.66,cz+Math.sin(sideAngle)*r)
      camera.lookAt(cx,1.23,cz)
    }else if(focus){
      orbit+=dt*.12
      const item=icons.find(v=>v.p===focus)
      const r=Math.max(item.radius,item.width/(.85*camera.aspect))*zoom
      const x=focus.site.x,z=focus.site.y
      const start=item.start
      camera.position.set(x+Math.sin(orbit+start)*r,item.height*.8+r*item.pitch,z+Math.cos(orbit+start)*r)
      camera.lookAt(x,item.height*.46,z)
    }else if(first){
      const [forward,height,side]=car?[.04,1.38,-.32]:s.vehicle===1?[.48,1.84,0]:[.065,1.80,0]
      const eye=camera.position
      eye.set(x+forward*Math.cos(a)-side*Math.sin(a),height,z+forward*Math.sin(a)+side*Math.cos(a))
      camera.lookAt(eye.x+Math.cos(heading),height-Math.tan((car?.075:.205)+tilt),eye.z+Math.sin(heading))
    }else{
      const distance=(follow?(car?8.35:6.55):98)*zoom
      const pitch=follow?followPitch+tilt:.96
      const f=distance*Math.cos(pitch)
      camera.position.set(x-Math.cos(heading)*f,(car?1.55:1.45)+distance*Math.sin(pitch),z-Math.sin(heading)*f)
      const lead=follow?7.4:9
      camera.lookAt(x+Math.cos(heading)*lead,.65,z+Math.sin(heading)*lead)
    }
    if(!s.stop&&camera.view?.enabled)camera.clearViewOffset()
    const sightLine=scene.userData.sightLine
    if(focus){
      const info=icons.find(v=>v.p===focus)
      sightLine.value.set(focus.site.x,info.height*.39,focus.site.y,Math.min(75,info.width*.32))
    }else sightLine.value.set(x,1.45,z,s.stop?2.65:1.12)
    scene.userData.evening.value=evening
    scene.userData.sunPower.value=cloudy?0:1-night.value
    weather(camera,s,t,dt,night.value,evening)
    camera.updateMatrixWorld()
    // Skip distant groups before submitting their geometry to the GPU.
    const anchor=focus?.site||p
    scene.userData.updateIrradiance?.(anchor)
    lightCity(anchor,t,!!focus,night.value,evening,s.weather)
    activate(anchor,!!focus)
    scene.userData.updateBlocks?.(anchor)
    scene.userData.updateTrees?.(camera)
    const reading=destination(s)
    for(const {model,sign,p:spot} of shops){
      const loc=model.position
      const ox=camera.position.x-x,oz=camera.position.z-z
      const closest=clamp(((loc.x-x)*ox+(loc.z-z)*oz)/(ox*ox+oz*oz),0,1)
      const covered=closest>.01&&closest*camera.position.y<11&&Math.hypot(loc.x-x-ox*closest,loc.z-z-oz*closest)<9.2
      model.visible=!covered&&dist(spot,focus?.site||p)<(cpu?650:1200)
      sign.visible=model.visible&&!focus&&!s.stop&&dist(p,spot)<285&&dist(p,spot)>58&&spot!==reading
      if(sign.visible){
        const at=sign.position.clone().project(camera)
        sign.visible=at.z<1&&Math.abs(at.x)<.77&&Math.abs(at.y)<.87
        // Cap the screen size when passing under a sign on a narrow phone.
        const size=Math.min(3.85,dist(p,spot)*Math.min(camera.aspect,1)*.076)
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
    street(s,t,near,!!focus)
    glow(camera,s,near,night.value,focus||s.stop,braking)
    nav(s,t,focus,d)
    spray(s,t,speed,focus||s.stop,canvas.height)
    // Prioritise the road while driving in rain. On dry streets only pay
    // for a reflection when water is near the camera or in the view ahead.
    const lake=focus||wet(x,z)||wet(x+Math.cos(heading)*45,z+Math.sin(heading)*45)||
      wet(x+Math.cos(heading-.65)*95,z+Math.sin(heading-.65)*95)||
      wet(x+Math.cos(heading+.65)*95,z+Math.sin(heading+.65)*95)
    mirror(s.stop?null:!focus&&scene.userData.surfaceWater.value>.09?.12:lake?-.94:null,character,t,!!focus)
    if(interior.visible)scene.userData.updateMirrors?.(renderer,scene,camera,character,t)
    render(speed,focus?Math.hypot(camera.position.x-anchor.x,camera.position.z-anchor.y):0)
  }
  function setQuality(level){
    if(!prefs.set(level))return
    budget=maxBudget=tiers[level].pixels
    frames=recent=stable=0
    resize()
  }
  return {draw,resize,orbitAt,quality:cpu?null:quality,setQuality,reset(){orbitAt(null);tilt=0},is3D:true}
}
