// West Lake at the start of a shift. The rider and the pagoda are the live models.
import * as T from 'three'
import {box,drum,bar,ball,bake,mesh,randomSource} from '../src/scene/shapes.js'
import {pagoda} from '../src/scene/landmarks.js'
import {scooter} from '../src/scene/scooter.js'

const ink=0x273c49,bronze=0xba7743,tile=0x315060
const shine=color=>new T.MeshBasicMaterial({color})
function dawn(){
  const c=document.createElement('canvas'),r=randomSource(200)
  c.width=2560;c.height=1440
  const x=c.getContext('2d')
  function path(points,color){
    x.fillStyle=color;x.beginPath()
    points.forEach(([a,b],i)=>i?x.lineTo(a,b):x.moveTo(a,b));x.closePath();x.fill()
  }
  function gradient(stops,start=0,end=820){
    const g=x.createLinearGradient(0,start,0,end)
    stops.forEach((a,i)=>g.addColorStop(i/(stops.length-1),a))
    return g
  }
  x.fillStyle=gradient(['#41859f','#9ec8c4','#ffcc96','#ffa375','#ffdeac'])
  x.fillRect(0,0,c.width,c.height)
  const sx=1490,sy=439
  const sun=x.createRadialGradient(sx,sy,0,sx,sy,740)
  for(const [at,a] of [[0,'#fff9bd'],[.16,'#fff9ba'],[.24,'#ffe8a6c5'],[.66,'#ffbc835e'],[1,'#ffcd8700']])sun.addColorStop(at,a)
  x.fillStyle=sun;x.fillRect(0,0,c.width,c.height)
  for(let i=0;i<52;i++){
    const u=r()*2700-270,v=32+r()*495,w=60+r()*460,h=w*(.015+r()*.08)
    path([[u,v],[u+.07*w,v-.09*h],[u+.18*w,v-.53*h],[u+.36*w,v-.5*h],[u+.56*w,v-h],[u+.78*w,v-.39*h],[u+.92*w,v-.27*h],[u+w,v]],i%3?'#fffad938':'#ffddb655')
    x.fillStyle='#ffebc94d'
    x.fillRect(u-.2*w,v+5,w*.7,3)
  }
  x.fillStyle='#fffbe0';x.beginPath();x.arc(sx,sy,104,0,Math.PI*2);x.fill()
  for(let j=0;j<5;j++){
    const y0=470+j*54,pts=[[-20,760]]
    let f=0
    for(let k=0;k<93;k++){
      f=f*.76+(r()-.5)*23
      const u=k*30-30,v=y0+61*Math.cos((u-sx)/(145+j*12))+f+28*Math.cos(u/69+j)-Math.max(0,Math.abs(u-sx)-360)*.113
      pts.push([u,v])
    }
    path([...pts,[2750,760]],gradient([['#e49b80','#ffd99f'],['#d38f81','#ffd59e'],['#aa7f83','#f9bf8e'],['#686e82','#deb492'],['#335c70','#729497']][j],y0-110,729))
  }
  for(let i=0;i<10;i++){
    const u=1080+r()*290,v=160+r()*215,k=.28+r()
    path([[u-23*k,v-8*k],[u-10*k,v-8*k],[u,v-1*k],[u+8*k,v-12*k],[u+26*k,v-17*k],[u+9*k,v-8*k],[u,v+4*k],[u-11*k,v-5*k]],'#4e5561')
  }
  x.fillStyle=gradient(['#ffcf98','#93b8b4','#4d96a4','#235976'],724,1170)
  x.fillRect(0,724,2560,800)
  for(let i=0;i<3350;i++){
    const y=724+r()**1.35*450,u=r()*2560,w=(3+r()*146)*(.25+(y-720)*.0034),h=.6+r()*(1+(y-720)*.026)
    const dx=Math.abs(u-sx)
    const col=dx<r()*(100+(y-724)*.75)?['#ffbe75','#fff0b7','#fffad9','#fff8bf'][i%4]:['#ffc88042','#12486020','#fffedc44','#2d648c27','#fff4bc60'][i%5]
    path([[u-w/2,y],[u+w*.45,y],[u+w*.32,y+h],[u-w/3,y+h*.81]],col)
  }
  const map=new T.CanvasTexture(c);map.colorSpace=T.SRGBColorSpace
  return map
}

function boat(scene,x,z,size){
  const g=new T.Group()
  const wood=0x8b4932
  box(g,wood,0,.4,0,13,.84,4)
  box(g,bronze,0,.9,0,13.4,.27,4.26)
  for(const a of [-1,1]){
    box(g,wood,a*7,.83,0,3,.67,3.2).rotation.z=a*.34
    for(const b of [-1,1]){
      bar(g,wood,[4*a,1,1.8*b],[4*a,4.3,1.8*b],.19)
      ball(g,shine(0xffb34f),4*a,3.7,2*b,.48,.66,.48,8)
    }
    box(g,tile,0,4.72,a*1.33,10.4,.68,3).rotation.x=a*.38
  }
  box(g,ink,0,5.4,0,10,.56,.56)
  box(g,wood,0,1.1,1.97,9,.65,.26)
  const craft=bake(g)
  craft.position.set(x,-1.78,z);craft.scale.setScalar(size);craft.rotation.y=-.17
  scene.add(craft)
}
function landscape(scene){
  const r=randomSource(120)
  const island=new T.Group(),g=new T.Group()
  pagoda(g,5)
  g.rotation.y=-Math.PI/8
  island.add(g)
  ball(island,0x315450,10,-9,0,152,23,46,11)
  for(let i=0;i<215;i++){
    const x=r()*280-114,h=2+15*Math.max(0,1-Math.abs(x)/118)
    const z=19+r()*18
    ball(island,[0x154642,0x184451,0x798455,0x5c622f,0xde7c2e][i%5],x,Math.max(0,h-6)+r()*6,z,5+8*r(),6+9*r(),7,7)
  }
  const b=bake(island)
  b.scale.setScalar(.36);b.position.set(63,-2.5,-132)
  scene.add(b)
  boat(scene,-2.5,-35,.58)
  boat(scene,27,-41,.55)
  boat(scene,38,-79,.43)
}
function willow(scene,side){
  const g=new T.Group(),r=randomSource(174+side)
  for(let i=0;i<74;i++){
    let x=side*(8+r()*19),y=21.7+r()*7,z=3+r()*4
    const n=Math.floor((10+18*r())*(side===1&&x<16?.28:.78)*(.1+Math.max(0,Math.min(1,(Math.abs(x)-5)/10))))
    const color=[0x4c7958,0x9da934,0x315645,0xebaa32,0x417252,0x42673c][i%6]
    for(let j=0;j<n;j++){
      const old=[x,y,z]
      x-=.14*side*Math.sin(2.7+j*.13+i);y-=.45;z+=.05
      bar(g,0x383827,old,[x,y,z],.026,4)
      for(const a of [-1,1]){
        const leaf=ball(g,color,x+a*.17,y-.28,z,.104,.63,.078,5)
        leaf.rotation.z=a*.47+.43*Math.cos(j*.2+i)
      }
    }
  }
  scene.add(bake(g))
}
function walkway(scene){
  const g=new T.Group(),r=randomSource(503)
  const plinth=0x887463
  for(let j=0;j<18;j++){
    const z=-8+j*2
    for(let i=-12;i<12;i++){
      const color=[0xbb9681,0xb98e77,0xcba58f,0xab8676,0xbc9278,0xb7a090,0xb59280][Math.floor(r()*7)]
      box(g,color,i*4+j%2*2,-.14,z,3.982,.26,1.982)
    }
  }
  box(g,plinth,0,.15,-8.9,122,.59,1.3)
  for(let i=-8;i<8;i++){
    const x=i*8+1
    box(g,ink,x,2.15,-8.65,.45,3.75,.45)
    box(g,ink,x,.64,-8.65,.94,.52,.94)
    box(g,bronze,x,3.48,-8.65,.66,.18,.66)
    box(g,bronze,x,4.05,-8.65,.67,.16,.67)
    ball(g,bronze,x,4.43,-8.65,.32,.36,.32,8)
    for(let j=1;j<8;j++)box(g,ink,x+j,1.92,-8.65,.1,2.17,.11)
    for(const y of [.87,2.9,3.69])box(g,ink,x+4,y,-8.65,8,.16,.18)
    box(g,0x995a3b,x+4,3.84,-8.65,8,.19,.38)
  }
  for(let j=0;j<100;j++){
    const x=-28+r()*58,z=-6+r()*23
    const leaf=drum(g,j%2?0xffb119:0xe77321,x,.04,z,.2,.15,.04,5)
    leaf.scale.x=1.6;leaf.rotation.y=r()*6.28
  }
  const path=bake(g);path.rotation.y=-.125
  scene.add(path)
  const rider=scooter()
  rider.scale.setScalar(1.06)
  rider.rotation.y=2.53
  rider.position.set(9.65,-.14,0)
  scene.add(rider)
  const c=document.createElement('canvas')
  c.width=c.height=128
  const ctx=c.getContext('2d'),gradient=ctx.createRadialGradient(64,64,0,64,64,64)
  gradient.addColorStop(0,'#190f20d2');gradient.addColorStop(.5,'#190f204a');gradient.addColorStop(1,'#190f2000')
  ctx.fillStyle=gradient;ctx.fillRect(0,0,128,128)
  const shadow=new T.MeshBasicMaterial({map:new T.CanvasTexture(c),transparent:true,depthWrite:false})
  for(const x of [-3.1,3.45,0]){
    const shade=mesh(rider,new T.PlaneGeometry(x?4:14,x?2.8:5.7),shadow,x,.152,0)
    shade.rotation.x=-Math.PI/2
  }
  for(const [x,z] of [[-18,-5.8],[21,-4.2]]){
    drum(scene,ink,x,7.4,z,.22,.28,14.8)
    for(const [y,h,a,b] of [[.95,2,.5,.85],[2.14,.34,.41,.59],[12.5,.27,.48,.36],[14,.56,1.18,.38],[16.29,.6,.4,1.47],[16.9,.76,.05,.38]]){
      drum(scene,y===12.5?bronze:ink,x,y,z,a,b,h,6)
    }
    drum(scene,shine(0xffec9d),x,15.1,z,1.06,.85,1.95,6)
    for(let i=0;i<6;i++){
      const a=i*Math.PI/3,dx=Math.sin(a),dz=Math.cos(a)
      bar(scene,ink,[x+dx*.85,14,z+dz*.85],[x+dx*1.08,16,z+dz*1.08],.068)
    }
  }
  willow(scene,1);willow(scene,-1)
}
export function lake(scene,camera){
  scene.background=dawn()
  scene.fog=new T.FogExp2(0xffc396,.003)
  camera.position.set(0,10,33)
  camera.lookAt(0,8.6,0)
  scene.add(new T.HemisphereLight(0xfff9ec,0xd5b3de,1.4))
  const fill=new T.DirectionalLight(0xffe2b5,1.5)
  fill.position.set(-21,26,14)
  scene.add(fill)
  const key=new T.DirectionalLight(0xffc273,3.4)
  key.position.set(23,25,-45)
  key.castShadow=true
  Object.assign(key.shadow.camera,{near:.5,far:105,left:-34,right:34,top:26,bottom:-26})
  key.shadow.mapSize.set(4096,4096)
  key.shadow.bias=-.0001
  key.shadow.normalBias=.027
  scene.add(key)
  landscape(scene)
  walkway(scene)
}
