import * as T from 'three'
import {bevel,enamel} from './motors.js'
import {box,drum,bar,ball,bake} from './shapes.js'
const ink=0x152138,steel=0xaabbc1,white=0xfff7d9,skin=0xe8a366,orange=0xffaf08
function wheel(g,x,z,r){
  for(const [col,size,len] of [[ink,r,1.15],[steel,r*.61,1.18],[0x374352,r*.37,1.23]]){
    drum(g,col,x,r+.16,z,size,size,len,16).rotation.x=Math.PI/2
  }
}
function cargoLabel(parcel,bw){
  const canvas=document.createElement('canvas')
  canvas.width=416;canvas.height=202
  const c=canvas.getContext('2d')
  c.fillStyle=parcel?'#124486':'#fdb824'
  c.beginPath();c.roundRect(5,5,406,192,22);c.fill()
  c.strokeStyle=c.fillStyle=parcel?'#edfffc':'#262731'
  c.lineWidth=6;c.stroke()
  c.font='900 70px "PingFang SC",sans-serif';c.textAlign='center';c.textBaseline='middle'
  c.fillText(parcel?'钱塘速运':'杭城外卖',208,83,359)
  c.font='bold 36px monospace'
  c.fillText(parcel?'HZ / 035':'>> 035 <<',208,151)
  const map=new T.CanvasTexture(canvas);map.colorSpace=T.SRGBColorSpace
  const label=new T.Mesh(new T.PlaneGeometry(bw-.68,1.72),new T.MeshBasicMaterial({map,transparent:true}))
  label.position.set(-5.96,5.25,0);label.rotation.y=-Math.PI/2
  return label
}
function details(g,c,bw,parcel,helmet){
  const dark=0x273541,rim=0x525763
  bevel(g,ink,-3.62,3.28,0,4.6,.29,bw+.42)
  bevel(g,dark,-4.05,6.48,0,3.94,.23,bw+.52)
  bevel(g,c,-4,7.12,0,3.92,.42,bw+.48,.15)
  bevel(g,dark,-4.52,2.1,0,1.6,1.02,1.54)
  bevel(g,0xff4225,-5.31,2.25,0,.16,.54,1.29,.075)
  bevel(g,0xadcfc1,-5.22,1.55,0,.1,.68,1.39,.048).rotation.z=.11
  bevel(g,ink,2.89,6.01,0,.64,.16,.98).rotation.z=.44
  bevel(g,0x8dede3,2.83,6.095,0,.56,.05,.82,.02).rotation.z=.44
  bar(g,ink,[2.2,5.31,-.61],[2.13,6.03,-.61],.078)
  bevel(g,ink,2.04,6.16,-.65,.27,1.18,.74,.093).rotation.z=.27
  bevel(g,0x7bd9cb,1.89,6.15,-.65,.05,.93,.62,.02).rotation.z=.27
  for(const sign of [-1,1]){
    const z=(bw*.5-.115)*sign
    bevel(g,ink,-5.8,4.98,z,.26,2.79,.23,.05)
    bevel(g,rim,-5.923,6.39,z,.14,.38,.3,.042)
    bevel(g,ink,-4.22,4.98,sign*(bw*.5+.21),.22,2.97,.09,.035)
    bevel(g,0xffecaf,-4,4.06,sign*(bw*.5+.235),3.54,.12,.07,.021)
    for(let i=0;i<3;i++)box(g,i%2?markerColor:0xfff2ce,-5.91,3.92,sign*(.43+i*.46),.095,.24,.41)
    bar(g,rim,[3.39,1.51,sign*.66],[2.75,4.46,sign*.66],.15,10)
    bar(g,steel,[3.32,1.93,sign*.67],[3.04,3.18,sign*.67],.16)
    bar(g,c,[.19,4.71,sign*1.04],[-.18,6.65,sign*1.2],.17)
    ball(g,c,.12,6.57,sign*1.07,.82,.68,.66)
    ball(g,c,.63,5.35,sign*1.52,.52,.58,.55)
    bar(g,white,[.62,5.54,sign*1.56],[.7,5.35,sign*1.62],.522)
    bar(g,ink,[.42,6.46,sign*1.64],[.6,6.09,sign*1.73],.116)
    box(g,0x3b4e5e,1.19,1.69,sign*1.24,1.66,.15,.89)
    if(helmet){
      ball(g,ink,.2,8.42,sign*1.36,.4,.39,.14)
      ball(g,steel,.18,8.43,sign*1.44,.17,.17,.072)
    }
    if(parcel){
      bevel(g,ink,-4,8.02,sign*1.17,3,1.8,.103,.04)
      box(g,white,-5.51,7.92,sign*.55,.063,.79,.79)
    }
  }
  if(helmet){
    bevel(g,markerColor,-1.16,8.92,0,.18,.29,1.17,.079)
    for(const z of [-.42,.42])bevel(g,ink,-.54,9.98,z,.72,.13,.17,.054).rotation.z=.52
    ball(g,0x305375,1.16,8.28,0,.53,.72,1.22)
  }
}
const markerColor=0xf44929

export function scooter(parcel=false,helmet=true,night=null){
  const c=parcel?0x398fe5:orange,g=new T.Group()
  wheel(g,3.45,0,1.45)
  if(parcel)for(const z of [-2,2])wheel(g,-3.1,z,1.45)
  else wheel(g,-3.1,0,1.45)
  box(g,c,0,1.65,0,6,.85,2.2)
  bevel(g,c,-2.2,2.65,0,4.7,1.6,2.15,.56)
  bevel(g,ink,-1.3,3.65,0,4,.8,2.6,.32)
  box(g,0xf34228,-4.6,2.86,0,.4,.6,1.7)
  bar(g,c,[3.8,1.8,0],[2.5,5.7,0],.83)
  bar(g,ink,[2.55,5.46,-2.4],[2.55,5.46,2.4],.18)
  ball(g,c,3,5.1,0,1.2,1.1,1.4)
  ball(g,white,3.86,5.1,0,.6,.68,.97)
  for(const side of [-1,1]){
    const z=side*1.95
    bar(g,ink,[2.5,5.5,z],[2.7,6.65,z*1.16],.1)
    ball(g,ink,2.67,6.74,z*1.16,.21,.47,.58,8)
    ball(g,steel,2.55,6.74,z*1.16,.15,.38,.47,8)
  }
  const bw=parcel?5.3:3.7
  bevel(g,ink,-4,5.24,0,3.55,3.84,bw+.18,.18)
  bevel(g,c,-4,5.24,0,3.7,3.55,bw+.28,.19)
  box(g,ink,-4,6.38,0,3.83,.26,bw+.43)
  box(g,c,-4,6.89,0,3.8,.69,bw+.4)
  for(const z of [-1,1]){
    box(g,ink,-4.8,5.01,z*(bw/2+.17),.22,2.4,.08)
    box(g,0xffd646,-5.89,4.12,z*(bw/2-.5),.08,.33,.7)
  }
  if(parcel){
    box(g,0xd2843a,-5.88,5,0,.07,1.7,1.7)
    box(g,white,-5.94,5.53,0,.08,.7,.44)
    box(g,0xd99a5b,-4,8,0,2.8,1.6,4)
    box(g,0xfbe2a1,-4,8,0,2.9,1.7,.55)
  }else{
    // Double chevrons identify the food box from either side.
    for(const side of [-1,1])for(const x of [-4.03,-3.13]){
      for(const sign of [-1,1])box(g,ink,x,5.13+.32*sign,side*2.018,.39,.96,.064).rotation.z=sign*.64
    }
    if(!night)box(g,ink,-5.9,5.45,-.16,.08,1.27,.58).rotation.x=.54
    if(!night)box(g,ink,-5.91,4.76,.16,.08,1.2,.59).rotation.x=.54
  }
  // Knees, shoes, elbows and handlebars are separate solids.
  for(const sign of [-1,1]){
    const z=sign*.92
    bar(g,ink,[-.45,4,z],[1.31,3.46,z*1.23],.52)
    bar(g,ink,[1.31,3.46,z*1.23],[.84,2,z*1.29],.43)
    box(g,white,1.18,1.92,z*1.33,1.6,.49,.84)
    bar(g,c,[0,6,z*1.3],[.73,5,z*1.7],.5)
    bar(g,c,[.73,5,z*1.7],[2.28,5.5,z*1.87],.4)
    ball(g,ink,2.3,5.5,z*1.87,.48,.34,.46,8)
  }
  drum(g,c,-.2,5.56,0,1.48,1.13,3.15,10).rotation.z=-.18
  drum(g,ink,-.2,5.49,0,1.4,1.3,.41,10).rotation.z=-.18
  drum(g,white,-.16,5.89,0,1.42,1.37,.2,10).rotation.z=-.18
  ball(g,skin,.32,7.98,0,1.12,1.32,1.14)
  ball(g,ink,.1,8.29,0,1.19,1.28,1.25)
  box(g,ink,1.32,8.22,0,.23,.39,2.12)
  if(helmet){
    ball(g,c,.23,8.82,0,1.42,1.43,1.47)
    drum(g,ink,.29,8.42,0,1.55,1.48,.33)
    drum(g,white,.23,9.04,0,1.41,1.45,.25)
    box(g,0xfde3b0,1.56,8.61,0,1,.17,2.42)
  }
  if(night)details(g,c,bw,parcel,helmet)
  const model=bake(g)
  if(night){
    model.material=enamel(night,.087)
    model.add(cargoLabel(parcel,bw))
    const brake=bevel(model,new T.MeshBasicMaterial({color:0xff432b}),-5.42,2.27,0,.094,.33,1.16,.04)
    model.userData.animate=(v,braking,travel,angle)=>{
      brake.visible=braking||v<.15
      const lean=parcel?.042:.112
      model.rotation.x=T.MathUtils.lerp(model.rotation.x,angle*lean,.2)
    }
  }
  model.scale.setScalar(1.08)
  return model
}
export function person(police=false,shirt=0x529bb5){
  const g=new T.Group(),skeleton=new T.Group()
  const vest=police?0xd2e637:shirt
  const jacket=police?0x303f56:shirt
  const dark=0x203142
  const hair=shirt===0xcf4643||shirt===0xf8deb3?0x512f28:0x202b36
  const tallHair=shirt===0x7f58ab||shirt===0xcf4643
  const limb=(parts,name,x,y,z)=>{
    const m=bake(parts)
    m.name=name
    m.position.set(x,y,z)
    skeleton.add(m)
    m.castShadow=true
  }
  for(const sign of [-1,1]){
    const leg=new T.Group()
    bar(leg,dark,[0,0,0],[.1,-1.51,0],.424)
    ball(leg,dark,.1,-1.53,0,.39,.4,.39,8)
    bar(leg,dark,[.1,-1.54,0],[0,-2.89,0],.358)
    bevel(leg,ink,.2,-2.87,0,1.16,.56,.78,.21)
    bevel(leg,police?0x28323c:white,.19,-3.09,0,1.22,.18,.82,.084)
    limb(leg,'leg'+sign,0,3.21,sign*.457)
    const arm=new T.Group(),wave=police&&sign===1&&shirt!==0x354763
    const elbow=wave?[.85,.21,.11]:[-.18,-.89,.17*sign]
    const wrist=wave?[1.48,1.27,.15]:[.27,-1.78,.17*sign]
    ball(arm,jacket,0,0,0,.37,.43,.365,9)
    bar(arm,jacket,[0,0,0],elbow,.35)
    ball(arm,jacket,...elbow,.345,.345,.345,9)
    bar(arm,jacket,elbow,wrist,.27)
    ball(arm,skin,...wrist,.296,.376,.313,10)
    limb(arm,'arm'+sign,0,5.01,sign*1.008)
  }
  bevel(g,vest,0,4.18,0,1.26,2.43,1.995,.38)
  drum(g,skin,0,5.49,0,.424,.447,.78,10)
  drum(g,jacket,0,5.34,0,.59,.65,.28,12)
  ball(g,skin,.07,6.41,0,.93,1.044,.977,14)
  ball(g,hair,-.18,6.72,0,.957,.966,1.05,14)
  if(tallHair)ball(g,hair,-.77,6.12,0,.46,1.21,.974,10)
  for(const i of [-1,1]){
    ball(g,skin,0,6.31,i*.953,.166,.274,.144,9)
    ball(g,ink,.935,6.407,i*.36,.085,.117,.089,8)
    bar(g,hair,[.93,6.68,i*.45],[.942,6.66,i*.244],.033)
  }
  ball(g,skin,1.017,6.221,0,.09,.1,.095,8)
  bar(g,0x9e4736,[.926,6.01,-.13],[.927,6.01,.13],.033)
  if(police){
    const cap=shirt===0x354763?ink:0xf4f0df
    drum(g,cap,.055,7.29,0,1.079,.992,.64,15)
    drum(g,ink,.063,7.031,0,1.054,1.01,.24,16)
    ball(g,ink,.91,6.958,0,.56,.12,.952)
    bevel(g,ink,0,3.32,0,1.31,.374,2.04,.118)
    box(g,steel,.68,3.32,0,.09,.27,.41)
    ball(g,0xebbe59,1.134,7.31,0,.08,.247,.189,9)
    for(const i of [-1,1])box(g,white,.629,4.37,i*.661,.07,1.52,.17)
    bevel(g,white,0,4.033,0,1.32,.18,2.06,.056)
    box(g,0x18334b,.679,4.79,-.214,.15,.5,.527)
    bar(g,dark,[.71,5.02,-.41],[.7,5.34,-.41],.035)
  }else{
    ball(g,hair,.24,7.055,.23,.719,.54,.83,10)
    if(!tallHair){
      bevel(g,0x2e4454,-.796,4.221,0,.74,1.94,1.53,.26)
      for(const i of [-1,1])bar(g,dark,[.5,5.19,i*.659],[.569,3.77,i*.839],.086)
    }
  }
  const torso=bake(g)
  torso.castShadow=true
  skeleton.add(torso)
  return skeleton
}

export function walk(person,phase){
  const swing=Math.sin(phase)*.39
  for(let i=0;i<4;i++)person.children[i].rotation.z=(i===0||i===3?swing:-swing)
}
