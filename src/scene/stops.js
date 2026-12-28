import * as T from 'three'
import {box,drum,bar,bake} from './shapes.js'
import {foodType} from '../delivery.js'

// Local units match the enlarged vehicles. The road is in front (+Z).
// These details are merged with the entrance to avoid a draw per parcel.
function lockers(g,x,z,rows,columns){
  const w=columns*2.1
  box(g,0x34444a,x,3.53,z,w+.43,7,1.94)
  box(g,0xf3a72d,x,7.23,z,w+.64,.6,2.41)
  const step=6.57/rows
  for(let i=0;i<columns;i++)for(let j=0;j<rows;j++){
    const u=x+(i-(columns-1)*.5)*2.1, y=.25+step*(j+.5)
    if(i===1&&j===rows-2){
      box(g,0x132832,u,y,z+1,2,step-.12,.28)
      box(g,0x6cbfbe,u,y,z+1.18,1.35,step*.54,.11)
    }else{
      box(g,j===rows-1?0xe49238:0xe1e6dc,u,y,z+1,1.97,step-.13,.25)
      box(g,0x627074,u+.72,y,z+1.2,.16,.33,.15)
    }
  }
}
function parcel(g,x,y,z,size,style){
  const c=[0xc78852,0xb47a42,0xdbc08c][style%3]
  box(g,c,x,y+size*.38,z,size,size*.76,size*.78)
  box(g,0xd6a264,x,y+size*.4,z,size*.18,size*.755,size*.82)
  box(g,0xf9f5e6,x+size*.19,y+size*.46,z+size*.397,size*.31,.51,.046)
}
function riderStop(g,home){
  lockers(g,-10,16.03,home?3:4,5)
  // Retractable shutter and a canopy with diagonal braces.
  if(!home)for(let j=0;j<9;j++)box(g,0x648393,9,5.8+.4*j,14.81,14.5,.34,.35)
  for(const i of [-1,1]){
    box(g,0x344450,i*18,4.6,19.3,.49,9.2,.54)
    bar(g,0x45717c,[i*18,6.1,19.28],[i*18,9.5,15.97],.22)
  }
  if(home){
    box(g,0xf8e2a3,8,4,14.85,12,6,.4)
    for(let i=0;i<5;i++)box(g,i===2?0xffc04e:0x1c6c78,8+(i-2)*2.16,4,15.22,1.76,4.9,.78)
    box(g,0xa67947,7,1.88,18,14,.53,2.96)
    for(const i of [2,7,12])box(g,0x324756,i,1,18,.76,1.78,2.1)
  }else{
    box(g,0x633f27,8,.42,17.4,12,.66,5.4)
    for(let i=0;i<4;i++)for(let j=0;j<(i<2?2:1);j++){
      parcel(g,3.8+i*2.8,.75+1.99*j,16.9,2.59,i+j)
    }
    parcel(g,4,.04,21,3.3,1)
    parcel(g,7.41,.04,20.82,2.89,2)
    parcel(g,4.11,2.57,21,2.3,0)
  }
}
function metro(g){
  box(g,0x45525d,0,1,0,39,1.92,27)
  box(g,0x213640,0,5,-11,33,8,2)
  box(g,0x70a0ac,0,8,0,34,11,20)
  for(const side of [-1,1]){
    box(g,0x97c1cb,side*17.3,6,1,.42,11,25)
    box(g,0x3e4c58,side*17,1,1,1.25,2.1,25.8)
    for(let i=-2;i<=2;i++)box(g,0xe7eee9,side*17.68,6.5,1+i*6,.51,12.8,.52)
  }
  for(let j=-4;j<=4;j++){
    box(g,0x364950,j*4.16,8.5,10,.33,8,.66)
    box(g,0xbcdce6,j*4.16,13.6,.15,4.04,.51,28)
  }
  for(const i of [-1,1])box(g,0xf4f1df,i*15,6,12,1.5,12,1.52)
  box(g,0x263848,0,11.6,13.8,36,4,1.4)
  for(let j=0;j<6;j++){
    box(g,0xcdd4cf,0,1.64-j*.315,13.4+j*.98,28,.53,1.48)
  }
  for(const x of [-13.88,0,13.88]){
    for(const i of [0,1,2])box(g,0x5f6f74,x,2.77-i*.72,12+3.53*i,.29,4,.29)
    bar(g,0x57626b,[x,4.8,12],[x,3.28,19.6],.23)
  }
}
const themes={
  drink:[['#176652',0xdde5cb],['#21466d',0xd8e6e4],['#5c3930',0xf4d3a2]],
  noodle:[['#9f361d',0xf8dbab],['#243f4e',0xf1dec1],['#624134',0xf1e9d6]],
  meal:[['#a03427',0xecc9a0],['#88482b',0xffedc0],['#24463c',0xe6ede2]],
  snack:[['#a74d19',0xffedbe],['#ac4151',0xfbe1cc],['#8c3222',0xfff0d4]]
}
export function shopStyle(p){
  if(p.kind!=='food')return null
  const kind=foodType(p),n=p.id%3
  const [sign,wall]=themes[kind][n]
  return {kind,sign,wall,n,trim:parseInt(sign.slice(1),16)}
}
function kitchen(g,id,style){
  box(g,0x5c3624,0,2.12,15.42,11.85,4.43,1.83)
  box(g,0xbf8f58,0,4.46,15.26,12.67,.44,2.77)
  for(let i=0;i<3;i++){
    const x=i*3.43-3.28
    box(g,0xffedc4,x,5.43,15.26,2.55,1.48,1.48)
    box(g,0xa03121,x,5.5,16.03,1.15,.61,.09)
  }
  if(style.kind==='drink'){
    box(g,0xd9b978,12,2.14,16,9.75,4.47,2.72)
    for(let j=0;j<5;j++){
      const x=8+j*1.86
      drum(g,0xecd9ad,x,5.19,16,.66,.48,1.57,10)
      drum(g,style.trim,x,5.98,16,.714,.714,.158,10)
      bar(g,0xffffff,[x,5.94,16],[x+.15,6.7,16],.07)
    }
  }else if(style.kind==='snack'){
    box(g,0x9b6743,12,2.72,16,9,5.22,2.93)
    for(let j=0;j<3;j++){
      box(g,0x533c32,12,1.08+1.63*j,17.51,8.27,1.39,.52)
      for(let i=0;i<4;i++)drum(g,0xf9c887,9+i*2,1.01+1.63*j,17.93,.44,.73,.82,9)
    }
  }else for(let j=0;j<3;j++){
    const x=10.45+j*2.53
    drum(g,style.kind==='meal'?0x849999:0xc79151,x,2,16,1.26,1.18,3.68,12)
    drum(g,style.kind==='meal'?0xe6e2d1:0xeab46a,x,3.88,16,1.4,1.39,.32,12)
  }
  box(g,0x86442c,-10,2.73,18,5.2,5.54,.55)
  box(g,0x1b3737,-10,2.74,18.34,4.51,4.93,.18)
  for(let i=0;i<4;i++)box(g,i===0?0xffc168:0xe1dbae,-10,4.29-i,18.49,3.36-((id+i)%3)*.36,.16,.11)
}
const colors={metro:'#172b3d',home:'#103e46',food:'#9d351e',depot:'#224972',flat:'#285050',office:'#21414a',shop:'#553c32'}
export function nameplate(p,style){
  const canvas=document.createElement('canvas')
  canvas.width=512;canvas.height=64
  const c=canvas.getContext('2d')
  c.fillStyle=style?.sign||colors[p.kind]
  c.fillRect(0,0,512,64)
  const metro=p.kind==='metro'
  c.fillStyle=metro?'#cd332d':'#eec37a'
  c.fillRect(0,0,512,4)
  c.fillRect(0,60,512,4)
  c.fillStyle='#fffae5'
  c.font='bold 42px "PingFang SC",sans-serif'
  c.textAlign='center';c.textBaseline='middle'
  c.fillText(metro?'地铁   '+p.name+'    ↓':p.kind==='home'?'南山路 · 骑手补给站':[...p.name].join('  '),256,32,496)
  const map=new T.CanvasTexture(canvas)
  map.colorSpace=T.SRGBColorSpace;map.anisotropy=4
  const sign=new T.Mesh(new T.PlaneGeometry(metro?35:42,3.94),new T.MeshBasicMaterial({map}))
  sign.position.set(0,metro?11.6:12,14.65)
  return sign
}
export function finishStop(g,p,style){
  if(p.kind==='metro')metro(g)
  if(p.kind==='food')kitchen(g,p.id,style)
  if(['depot','home'].includes(p.kind))riderStop(g,p.kind==='home')
  if(p.kind==='office'){
    for(let i=-2;i<=2;i++)box(g,0xe8d7b7,i*7.6,4.8,17.4,1.1,9.52,1.1)
    box(g,0x8a9ea7,0,10,15,38,.82,7.4)
    for(const side of [-1,1]){
      box(g,0x856549,side*15.5,1.08,20,6.3,2.14,2.72)
      box(g,0x426d4d,side*15.5,2.78,20,5.81,1.46,2.37)
    }
  }
  return bake(g)
}
