import * as T from 'three'
import {box,drum,bar,ball,bake,mesh,ring,randomSource} from '../src/scene/shapes.js'
import {person} from '../src/scene/actors.js'

const ink=0x1c3041,paper=0xfff7e1,wood=0xbd7447,honey=0xe29d5b,clay=0xcc6745,metal=0x8094a5,
  emerald=0x37877a,coffee=0x4f2c23,steel=0x273648
const glow=color=>new T.MeshBasicMaterial({color})
function group(g,x,y,z,angle=0,scale=1){
  const p=new T.Group()
  p.position.set(x,y,z);p.rotation.y=angle;p.scale.setScalar(scale)
  g.add(p)
  return p
}
function windows(scene,night,cosy){
  const r=randomSource(night?335:332)
  const back=new T.Group()
  scene.background=new T.Color(night?0x142551:cosy?0xffd4a3:0xb6dbe5)
  scene.fog=new T.FogExp2(night?0x0f316c:cosy?0xffdbb1:0xc6def0,.019)
  for(let i=0;i<18;i++){
    const w=3+r()*6,x=(i-8)*7,z=-28-r()*24,h=15+r()*24
    box(back,night?0x152756:i%2?0x638098:0x60798c,x,h/2-18,z,w,h,w)
    for(let y=-17;y<h-19;y+=2){
      for(let dx=-w/2+.6;dx<w/2-.6;dx+=1.5){
        if(night&&r()<.58)continue
        box(back,night?(r()<.45?0xf8c069:0x5082a2):0x99c0d2,x+dx,y,z+w/2,1,1.28,.18)
      }
    }
  }
  const city=bake(back)
  city.material=new T.MeshBasicMaterial({vertexColors:true})
  scene.add(city)
  for(let i=-4;i<5;i++){
    const x=i*8-2
    box(scene,ink,x,5,-8,.27,29,.56)
    box(scene,metal,x-.18,5,-7.76,.08,29,.06)
  }
  for(const y of [0,2,14])box(scene,ink,0,y,-8,75,.27,.56)
  if(!cosy)for(let i=0;i<9;i++){
    box(scene,night?0x173756:0xa5b0ad,0,14-i*.64,-7.63,66,.11,.72).rotation.x=.71
  }
  if(cosy)for(const [x,k] of [[-17,21],[15,12]]){
    for(let i=0;i<k;i++){
      const part=drum(scene,i%2?0x2e6b72:0x25636a,x+i*.52,5,-7.46+(i%2)*.3,.71,.87,26,7)
      part.rotation.z=-.02*r()
    }
  }
  box(scene,cosy?0x7e9f93:0x526377,0,-3.8,-8,65,7.56,1)
  box(scene,cosy?honey:metal,0,.07,-7.37,54,.35,1.7)
}
function plant(g,x,y,z,size,seed=32){
  const r=randomSource(seed),p=group(g,x,y,z,0,size)
  drum(p,clay,0,.78,0,1.1,.74,1.6,11)
  drum(p,0xef9770,0,1.48,0,1.14,1.1,.34,11)
  drum(p,coffee,0,1.67,0,.94,.94,.1,11)
  for(let i=0;i<15;i++){
    const a=i*2.13,k=.04+r()*1.67,h=2.47+r()*2
    const pos=[Math.cos(a)*k,h,Math.sin(a)*k]
    bar(p,0x3f6841,[0,1.4,0],pos,.051)
    const leaf=ball(p,[0x518649,0x90aa47,0x497b40,0x226456][i%4],...pos,.45,.94,.2,6)
    leaf.rotation.order='YXZ';leaf.rotation.y=-a;leaf.rotation.z=-.54-r()*.58
  }
}
function mug(g,x,z,c=emerald,size=1){
  const p=group(g,x,0,z,.44,size)
  drum(p,c,0,.8,0,.73,.68,1.6,12)
  drum(p,paper,0,1.57,0,.735,.735,.11,12)
  drum(p,coffee,0,1.633,0,.65,.65,.031,12)
  const handle=ring(p,c,.83,.47,.14)
  handle.position.x=.76;handle.rotation.x=0
}
function sheet(g,x,y,z,rot,sign=false){
  const p=group(g,x,y,z,rot)
  box(p,paper,0,0,0,3.12,.056,4.4)
  box(p,metal,0,.035,-1.67,1.8,.03,.27)
  for(let i=0;i<11;i++)box(p,metal,-.15*(i%3),.035,i*.21-1.12,2.6-.3*(i%3),.02,.06)
  if(sign)ring(p,clay,.05,.41,.06).position.set(.63,.05,1.28)
}
function desk(g,cosy){
  for(let j=-6;j<8;j++){
    box(g,cosy?[0xb5673f,0xc17947,0xb97243][(j+6)%3]:0x93735f,0,-.4,j*1.3,60,.8,1.292)
  }
}
function breakfast(scene,count){
  const root=group(scene,0,0,-1,-.17)
  desk(root,true)
  plant(root,13,0,-2,1.57)
  const frame=group(root,7.66,0,-1,-.32)
  frame.rotation.x=-.11
  box(frame,wood,0,2.98,0,7.42,5.99,.61)
  box(frame,paper,0,2.98,.33,6.92,5.52,.09)
  box(frame,0x76acc3,0,2.98,.4,6.4,5.06,.081)
  ball(frame,0xffdf8c,1.48,4.05,.52,.83,.83,.06,14)
  for(let i=0;i<4;i++)ball(frame,[0x236051,0x4b9768][i%2],i*1.43-2.26,1.9,.51,1,1.46-(i%2)*.62,.05,8)
  box(frame,0x397389,0,1.36,.54,6.38,1.77,.025)
  for(let i=0;i<7;i++)box(frame,0xffecb4,(i%2?1:-1)*2.06,.7+i*.222,.6,1.9-.37*(i%3),.055,.03)
  // A small photograph taken by the lake, before the layoff.
  const positions=[[-.36],[-.93,.93],[-1.55,1.55,0],[-1.98,1.98,-.68,.68]][count-1]
  positions.forEach((x,i)=>{
    const figure=person(false,[0xe79342,0xed7774,0x3598ba,0xffb871][i])
    const scale=(i===0?.54:i===1?.5:i===2?.39:.32)
    figure.rotation.y=-Math.PI/2
    figure.scale.set(.06,scale,scale)
    figure.position.set(x,.51,.79);frame.add(figure)
    if(i===1||i===2){
      ball(frame,ink,x,scale*6.34+.5,.64,scale*1.38,scale*1.64,.09,9)
      ball(frame,ink,x+.55,scale*7.36+.5,.66,scale*.7,scale*.86,.13,8)
    }
  })
  box(frame,0xfff4d4,2.36,5.6,.46,1.9,.58,.09).rotation.z=.21
  mug(root,2.54,.47,0x176972,1.35)
  for(const [y,c] of [[.22,ink],[.72,0xe6ab60]]){
    const book=group(root,1.5,y,4,y*.56)
    box(book,c,0,0,0,4.35,.48,5.29)
    box(book,paper,0,0,.04,4.25,.31,5.31)
    box(book,ink,1.37,.27,0,.22,.06,5.41)
  }
  const keys=group(root,7.36,.28,4.46,-.43,1.25)
  ring(keys,0xc8dce3,0,.86,.135)
  const fob=group(keys,0,.03,.87,-1.1)
  box(fob,metal,0,0,1.48,1.44,.39,2.32)
  box(fob,ink,0,.06,1.48,1.33,.44,2.25)
  for(const z of [.97,1.43,1.89])box(fob,0xc4d7e0,0,.31,z,.78,.1,.16)
  bar(fob,metal,[0,0,0],[0,0,.65],.12)
  const key=group(keys,.6,0,.13,.89)
  drum(key,0xe7b556,.4,0,0,.59,.59,.22,8)
  drum(key,coffee,.22,0,0,.2,.2,.24,8)
  box(key,0xf0bc51,1.82,0,0,2.34,.22,.38)
  for(let i=0;i<3;i++)box(key,0xf0bc51,2.76-.41*i,0,.23,.18,.22,.37)
  plant(scene,-5,0,-3,1.35,44)
}
function monitor(g,x,y,z,name){
  const p=group(g,x,y,z,-.19)
  box(p,steel,0,.12,0,5,.28,2)
  box(p,steel,0,1.92,0,1,3.6,.59)
  box(p,ink,0,5,0,11.95,7.45,.52)
  box(p,glow(0x0d233b),0,5,.28,11.55,7.02,.07)
  box(p,glow(0x2b4356),0,8.25,.38,11.44,.42,.03)
  for(let i=0;i<3;i++)ball(p,glow([0xeb753a,0xf7c946,0x4ad2b5][i]),-5.39+i*.31,8.22,.42,.094,.094,.03,6)
  const r=randomSource(54)
  const market=['trial','peak','trading'].includes(name)
  if(name==='search'){
    box(p,glow(0x183344),0,4.74,.41,11.2,6.48,.05)
    for(let i=0;i<5;i++){
      const y=7.4-i*1.26
      box(p,glow(i===0?0x255464:0x284459),0,y,.52,10.96,1.12,.05)
      drum(p,glow([0xffbd66,0xea9485,0x6eccb8,0x6db0d9,0xc291d2][i]),-4.73,y,.6,.42,.42,.1,9).rotation.x=Math.PI/2
      box(p,glow(0xbededb),-2.4,y+.19,.58,2.98,.15,.02)
      box(p,glow(0x749cae),-1.25,y-.19,.58,5.3,.11,.02)
      for(const k of [-1,1])box(p,glow(0xff8a7a),4.58,y,.6,.14,.78,.07).rotation.z=k*.79
    }
  }else if(market){
    for(let i=0;i<9;i++)box(p,glow(0x244258),0,2.05+i*.69,.4,10.9,.035,.012)
    const pts=name==='trial'?[4,5,4,6,7,5,8,7,9,10,8,9,7,5,6,7,5,8,10,9,11,12,14,10,12,11,13,11,13]:
      name==='peak'?[2,3,4,3,5,4,7,5,5,7,6,8,8,9,7,8,11,10,12,14,13,15,14,16,17,15,16,18,19]:
      [2,3,4,5,4,6,6,8,9,7,10,12,13,12,14,16,19,17,15,16,13,10,8,9,6,5,4,2,4]
    for(let j=1;j<pts.length;j++){
      const x=-5.13+(j-1)*.378,h=pts[j],low=pts[j-1],c=glow(h>=low?0xff675b:0x29d4a5)
      const mid=2.63+(h+low)*.13,d=Math.max(.075,Math.abs(h-low)*.26)
      box(p,c,x,mid,.45,.236,d,.03)
      box(p,c,x,mid,.45,.034,d+.22+r()*.4,.04)
      box(p,c,x,2.04,.45,.24,.13+r()*.7,.036)
    }
  }else{
    box(p,glow(0x182f46),-4.57,4.76,.39,2.32,6.48,.07)
    const shades=[0xef7871,0xe29146,0x59beff,0x91d4df,0xc2e995]
    for(let j=0;j<21;j++){
      const y=7.77-j*.288
      box(p,glow(0x52637a),-4.63+r()*.35,y,.45,.67+r()*.8,.084,.045)
      let start=-3.06+(j%6===0?0:j%2===1?.44:.83)
      for(let k=0;k<3+r()*4;k++){
        const w=.2+1.34*r()
        if(start+w>5.28)break
        box(p,glow(shades[Math.floor(r()*5)]),start+w/2,y,.46,w,.098,.03)
        start+=w+.18
      }
    }
  }
  box(p,0xffc54a,4.18,1.38,.46,1.63,1.45,.073).rotation.z=.12
  const keyboard=group(p,-.54,0,4.18,-.03)
  box(keyboard,steel,0,.13,0,8.17,.27,2.37)
  for(let i=0;i<16;i++)for(let j=0;j<5;j++){
    box(keyboard,i===0&&j===0?clay:market?(i%3?0x3c648c:0x42706d):0xc3d5d1,i*.5-3.75,.345,(j-2)*.45,.43,.22,.39)
  }
  ball(p,ink,5.17,.27,4.21,.69,.53,1.22)
}
function workspace(scene,name){
  const market=name!=='desk'
  const root=group(scene,.51,0,-.82,-.02)
  desk(root,false)
  monitor(root,6.24,0,-.51,name)
  mug(root,12.02,2.27,market?metal:0xf19245,1.34)
  sheet(root,10.26,.03,6,.17,true)
  plant(root,13.82,0,-2.67,1.11)
  plant(root,-3,0,-3.17,1.21,83)
  if(market){
    const lamp=group(root,-1.86,0,-1.42)
    drum(lamp,steel,0,.22,0,1.58,1.59,.51)
    bar(lamp,steel,[0,0,0],[-1,4.9,0],.21)
    bar(lamp,steel,[-1,4.9,0],[1.2,7.2,0],.21)
    const shade=group(lamp,1.2,7.15,0)
    shade.rotation.z=.42
    drum(shade,honey,0,-.71,0,.7,1.52,1.52)
    drum(shade,glow(0xffdfa9),0,-1.51,0,1.5,1.5,.14)
    for(const [color,x,y,z,power] of [[0xffa959,.18,5,-1,75],[0x5fb6f8,7,3,2,75],[0xe21c58,10,6,2,48]]){
      const light=new T.PointLight(color,power,16)
      light.position.set(x,y,z);scene.add(light)
    }
    return
  }
  const pack=group(root,-.25,0,3.92,.21)
  box(pack,0xc17a44,0,2,0,6.18,4,4.66)
  box(pack,0xf1b972,0,2,.1,1.1,4.02,4.67)
  box(pack,honey,0,3.33,0,6.4,1.4,4.82)
  box(pack,coffee,0,3.27,2.42,1.88,.35,.036)
  box(pack,0x594331,0,4.03,0,5.93,.12,4.58)
  plant(pack,-1.1,3.83,0,.82)
  for(let i=0;i<3;i++)box(pack,[ink,paper,0x6f97a6][i],.28+i*.54,5.08,0,.49,4,2.86).rotation.z=.35
  const badge=group(root,5,.07,6.53,-.31)
  box(badge,0x4587ad,0,.02,0,2.52,.12,1.72)
  box(badge,paper,.44,.08,0,1.45,.042,1.52)
  for(let i=0;i<4;i++)box(badge,ink,.44,.108,i*.22-.38,1.06,.032,.092)
  for(let i=0;i<2;i++)bar(badge,0x2d6382,[-1.3,.054,i*.9-.45],[-3.6,.05,i*.67-.21],.106)
}

function meeting(scene){
  const root=group(scene,0,0,0,-.13)
  const suit=0x25374b,skin=0xecac74
  box(root,wood,0,-.53,5.13,43,1,10.26)
  box(root,0xad774f,0,0,5.12,43,.14,10.24)
  sheet(root,6,.14,3.84,-.33,true)
  sheet(root,7,.21,3.67,-.12,true)
  mug(root,10.62,2.38,paper,1.34)
  bar(root,ink,[4,.28,3.41],[4.76,.28,6.28],.139)
  box(root,ink,11.74,.2,5.26,2.11,.26,3.79,-.44)
  const boss=group(root,7,.23,-1.78,-.48)
  box(boss,ink,0,.76,-1.57,5.64,9.74,1)
  box(boss,suit,0,.88,0,4.32,6.21,2.76)
  box(boss,paper,0,2.44,1.39,1.77,3,.19)
  box(boss,0xa42c21,0,2.17,1.54,.56,3.37,.18)
  drum(boss,skin,0,4.08,0,.77,.85,1.29,9)
  ball(boss,skin,0,6.01,0,1.94,2.26,1.74,11)
  ball(boss,ink,0,7.29,-.43,2.11,1.61,1.99,12)
  for(const a of [-1,1]){
    ball(boss,skin,a*1.89,5.98,0,.31,.51,.31,8)
    box(boss,ink,a*.68,6.13,1.69,1.26,.92,.24)
    box(boss,0x456477,a*.68,6.13,1.83,1.01,.66,.11)
    box(boss,ink,a*.68,6.83,1.6,1.12,.192,.28).rotation.z=a*.32
    box(boss,suit,a*1.26,2.38,1.53,1.28,3.45,.31).rotation.z=-a*.42
    bar(boss,suit,[a*1.72,3.21,0],[a*2.67,.57,.64],.79)
    bar(boss,suit,[a*2.67,.57,.64],[a*1.34,.56,3.22],.73)
    ball(boss,skin,a*1.22,.53,3.64,.75,.58,.77,9)
  }
  box(boss,ink,0,6.2,1.68,.58,.13,.24)
  box(boss,coffee,0,5.03,1.56,.88,.125,.17)
  plant(scene,14,-2,-5,2.32)
  plant(scene,1,-2,-4,2.17)
}
export function interior(scene,camera,name){
  const night=['trading','trial','search'].includes(name),cosy=name.startsWith('room')
  const cameraPoint=cosy?[0,10,20]:name==='meeting'?[0,7,21]:[0,9.76,23]
  camera.position.set(...cameraPoint)
  camera.lookAt(0,cosy?2.93:name==='meeting'?3.74:4,0)
  windows(scene,night,cosy)
  if(cosy)breakfast(scene,Number(name.slice(-1)))
  else if(name==='lift')elevator(scene)
  else if(name==='meeting')meeting(scene)
  else workspace(scene,name)
  const sky=new T.HemisphereLight(night?0xa6cafa:0xe8f6ff,night?0x805a93:0xffcebf,night?.74:1.46)
  scene.add(sky)
  const key=new T.DirectionalLight(night?0x91bdff:cosy?0xffcb7e:0xffedc7,night?.93:cosy?3.4:2.7)
  key.position.set(14,18,-25)
  key.castShadow=true
  Object.assign(key.shadow.camera,{near:.5,far:85,left:-26,right:26,top:26,bottom:-26})
  key.shadow.mapSize.set(3072,3072)
  key.shadow.bias=-.00014
  key.shadow.normalBias=.019
  scene.add(key)
  const fill=new T.DirectionalLight(night?0xb7d4ff:cosy?0xffe7bc:0xe4ecff,night?.43:1.25)
  fill.position.set(-21,26,14)
  scene.add(fill)
}

function elevator(scene){
  const wall=group(scene,0,0,-4.7,-.12)
  box(wall,0x435363,0,6,-1.25,70,42,2)
  for(const i of [-1,1]){
    const x=i*4.22
    box(wall,0x7c93a3,x,4,.21,8.32,18,.7)
    box(wall,0x98acb1,x-1.6*i,4,.61,.16,18,.02)
    box(wall,ink,8.65*i,4,0,.3,18.7,1.56)
  }
  box(wall,ink,0,13,.12,18,.68,1.6)
  box(wall,steel,10,5,0,1.43,8,.65)
  for(const n of [4,5.23]){
    drum(wall,0xd7d7d7,10,n,.39,.48,.48,.2,14).rotation.x=Math.PI/2
    drum(wall,steel,10,n,.52,.35,.35,.06,14).rotation.x=Math.PI/2
  }
  for(let i=0;i<2;i++)for(const k of [-1,1])box(wall,glow(0xffb535),10+k*.19,7.23+i*.53,.51,.19,.65,.1).rotation.z=k*-.79
  for(let i=0;i<5;i++)box(wall,0x667b8b,14.66+i*1.2,6,.1,.4,32,.64)
  const handset=group(scene,4.9,4.24,4.1,-.36,1.04)
  handset.rotation.z=.155
  handset.rotation.x=-.32
  box(handset,ink,0,0,0,4.9,9.6,.68)
  box(handset,glow(0x235266),0,0,.36,4.49,9.14,.06)
  box(handset,glow(0x327e80),0,1.1,.42,4.48,6.9,.02)
  box(handset,ink,0,4.38,.48,1.41,.33,.08)
  for(const y of [2,.12]){
    box(handset,glow(0xe7f1e7),0,y,.45,3.96,1.59,.03)
    box(handset,glow(0x48bb83),-1.3,y,.49,.91,.91,.04)
    ball(handset,glow(paper),-1.31,y,.55,.33,.27,.04,9)
    box(handset,glow(0x507475),.44,y+.22,.49,2.02,.16,.05)
    box(handset,glow(0x719292),.22,y-.19,.49,1.58,.14,.05)
  }
  bar(handset,0x163243,[.53,-3.4,-2],[2.5,-10,.5],1.87)
  ball(handset,0xe29365,.49,-2.11,-.89,2.39,2.3,1.29,9)
  for(let j=0;j<4;j++)ball(handset,0xf5a875,-2.39,-.15-j*1.02,.07,.64-j*.022,.52,.66,8)
  ball(handset,0xe79661,2.16,-3.1,-.04,.89,1.56,.87,9)
  bar(handset,0xe79661,[.9,-4.28,-.79],[2.27,-3.11,.27],.76)
  bar(handset,0xfbba86,[2.5,-3.21,.48],[1.43,-1.61,.81],.63)
  ball(handset,0xfcb882,1.43,-1.61,.81,.63,.63,.63,8)
}
