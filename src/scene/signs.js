import * as T from 'three'
import {box,bake} from './shapes.js'
import {approach,divider,pointAt,solidStart} from '../lanes.js'

// The two posted prohibitions are in addition to the road arrows. Draw each
// board once and reuse the same texture on the approach the driver sees.
function signTexture(){
  const canvas=document.createElement('canvas')
  canvas.width=768;canvas.height=210
  const c=canvas.getContext('2d')
  c.fillStyle='#165789'
  c.fillRect(0,0,768,210)
  c.strokeStyle='#f2f8ef';c.lineWidth=6
  c.strokeRect(6,6,756,198)
  c.fillStyle='#f2f8ef';c.fillRect(382,10,4,190)
  for(const i of [0,1]){
    c.save()
    c.translate(96+384*i,105)
    c.fillStyle='#fffdf6';c.beginPath();c.arc(0,0,73,0,Math.PI*2);c.fill()
    c.save();c.scale(i?-1:1,1)
    c.lineWidth=17;c.strokeStyle='#15263b'
    c.beginPath();c.moveTo(-16,46);c.lineTo(-16,-9);c.quadraticCurveTo(-16,-22,-3,-22);c.lineTo(26,-22);c.stroke()
    c.fillStyle='#15263b';c.beginPath();c.moveTo(49,-22);c.lineTo(13,-49);c.lineTo(13,6);c.fill()
    c.restore()
    c.lineWidth=13;c.strokeStyle='#da3735';c.beginPath();c.arc(0,0,67,0,Math.PI*2);c.stroke()
    c.beginPath();c.moveTo(-48,-48);c.lineTo(48,48);c.stroke()
    c.fillStyle='#ffffff';c.font='bold 54px "PingFang SC", sans-serif';c.textAlign='center'
    c.fillText(i?'外侧车道':'内侧车道',176,-12,183)
    c.fillText(i?'禁左转':'禁右转',176,55,186)
    c.restore()
  }
  const map=new T.CanvasTexture(canvas)
  map.colorSpace=T.SRGBColorSpace
  return map
}
export function laneBoard(scene){
  const group=new T.Group()
  const face=new T.Mesh(new T.PlaneGeometry(19.8,5.42),new T.MeshBasicMaterial({map:signTexture()}))
  face.position.set(0,15,.54)
  group.add(face)
  box(group,0x4c5f68,18.2,8.3,0,.69,16.6,.69)
  box(group,0x4c5f68,4.5,15,0,28.1,.62,.68)
  group.scale.setScalar(.39)
  scene.add(group)
  return (s,hidden)=>{
    const {e,n,dir,distance}=approach(s)
    const gap=Math.min(e.length-29,solidStart(e,n)+24)
    group.visible=!hidden&&s.vehicle===2&&n.edges.length>=3&&distance>gap-24&&distance<gap+310
    if(!group.visible)return
    const p=pointAt(e,dir,e.length-gap,divider)
    group.position.set(p.x,.22,p.y)
    group.rotation.y=Math.atan2(-dir*e.dx,-dir*e.dy)
  }
}

function signalTextures(arrow,go){
  const canvas=document.createElement('canvas')
  canvas.width=arrow?480:345;canvas.height=136
  const c=canvas.getContext('2d')
  c.fillStyle='#121c21';c.strokeStyle='#52616a';c.lineWidth=6
  c.beginPath();c.roundRect(4,4,canvas.width-8,128,18);c.fill();c.stroke()
  const red='#ff3229',green='#45ffb0'
  for(const [x,color,on] of [[63,red,!go],[173,'#ffc14e',false],[283,green,go]]){
    c.fillStyle='#030911';c.beginPath();c.arc(x,68,50,0,Math.PI*2);c.fill()
    c.save();c.globalAlpha=on?1:.12
    if(on){c.shadowColor=color;c.shadowBlur=24}
    c.fillStyle=color;c.beginPath();c.arc(x,68,41,0,Math.PI*2);c.fill()
    c.restore()
  }
  if(arrow){
    c.fillStyle='#020811';c.fillRect(345,10,10,116)
    c.fillStyle=c.shadowColor=go?green:red;c.shadowBlur=21
    c.beginPath();c.moveTo(369,57);c.lineTo(410,57);c.lineTo(410,26)
    c.lineTo(460,68);c.lineTo(410,110);c.lineTo(410,79);c.lineTo(369,79);c.fill()
  }
  const map=new T.CanvasTexture(canvas)
  map.colorSpace=T.SRGBColorSpace
  return new T.MeshBasicMaterial({map,transparent:true,alphaTest:.3})
}
// Face the incoming stream even when the opposite curb is at an angle.
export function makeSignals(scene){
  const lights=[signalTextures(false,false),signalTextures(false,true),signalTextures(true,false),signalTextures(true,true)]
  const geo=new T.PlaneGeometry(1,1)
  const post=new T.Group()
  box(post,0x435160,0,8.25,0,.58,16.51,.58)
  box(post,0x213644,0,1.42,0,1.02,2.84,1.02)
  const pole=bake(post)
  return Array.from({length:36},()=>{
    const group=new T.Group()
    group.scale.setScalar(.39)
    group.add(pole.clone())
    const arm=box(group,0x3b4a56,0,16.43,0,1,.55,.61)
    const back=box(group,0x34414b,0,14.85,0,1,3.42,.8)
    const face=new T.Mesh(geo,lights[0])
    face.position.set(0,14.85,.46)
    group.add(face)
    scene.add(group)
    return {group,update(go,arrow,{x,y,angle,reach}){
      reach/=group.scale.x
      group.position.set(x,.2,y)
      group.rotation.y=-angle-Math.PI/2
      arm.position.x=-reach/2
      arm.scale.x=Math.abs(reach)+.62
      back.position.x=face.position.x=-reach
      face.material=lights[(arrow?2:0)+Number(go)]
      face.scale.set(arrow?12.74:9.2,3.6,1)
      back.scale.x=face.scale.x-.2
    }}
  })
}
