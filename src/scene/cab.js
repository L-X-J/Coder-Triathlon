import * as T from 'three'
import {bar,bake,box,mesh} from './shapes.js'
import {wheelbase} from '../chassis.js'
import {bevel} from './motors.js'

// Exterior car windows are opaque. Use a separate interior for the driver's
// seat so the bonnet, windscreen pillars and steering wheel frame the road.
export function cab(){
  const shell=new T.Group(),dark=0x162330,trim=0x425564
  bevel(shell,0x31505e,4.94,2.84,0,3.74,.38,6.16,.18).rotation.z=-.09
  for(const z of [-2.12,2.12])bar(shell,trim,[3.55,3.16,z],[6.6,2.88,z*.91],.035)
  bevel(shell,dark,2.87,2.86,0,1.85,.86,6.37,.32)
  bevel(shell,trim,1.97,2.97,0,.07,.06,6.1,.028)
  bevel(shell,0x0c1924,2.98,3.46,-1.23,1.04,.59,1.8,.15)
  for(const z of [-2.63,.68,1.54]){
    bevel(shell,0x091821,2.35,3.3,z,.6,.035,.68,.017)
    for(let i=0;i<5;i++)box(shell,trim,2.11+i*.11,3.325,z,.025,.012,.6)
  }
  for(const side of [-1,1]){
    bar(shell,dark,[3.66,3.1,3.06*side],[.62,5.39,2.38*side],.16)
    bar(shell,trim,[3.55,3.26,3*side],[.69,5.43,2.36*side],.055)
    box(shell,dark,2.17,2.68,2.56*side,.22,.29,.66)
  }
  const model=bake(shell),hub=new T.Group()
  mesh(hub,new T.TorusGeometry(.71,.073,10,48),dark).rotation.y=Math.PI/2
  for(const side of [-1,1])bar(hub,trim,[0,0,0],[0,.05,side*.7],.055)
  bar(hub,trim,[0,0,0],[0,-.7,0],.08)
  bevel(hub,dark,0,0,0,.21,.43,.58,.09)
  box(hub,0x8cd7c7,0,.71,0,.155,.15,.06)
  const wheel=bake(hub)
  wheel.position.set(1.63,3.01,-1.23)
  model.add(wheel)
  const canvas=document.createElement('canvas')
  canvas.width=512;canvas.height=136
  const c=canvas.getContext('2d'),map=new T.CanvasTexture(canvas)
  map.colorSpace=T.SRGBColorSpace
  const panel=mesh(model,new T.PlaneGeometry(1.52,.404),new T.MeshBasicMaterial({map}),2.31,3.56,-1.23)
  panel.rotation.set(0,-Math.PI/2,-.48,'ZYX')
  let last=-1
  model.userData.steer=(k,kmh)=>{
    wheel.rotation.x=Math.atan(wheelbase*k)*4
    const speed=Math.round(kmh)
    if(speed===last)return
    last=speed
    c.fillStyle='#081720';c.fillRect(0,0,512,136)
    c.lineWidth=8;c.textAlign='center'
    for(let i=0;i<=26;i++){
      c.strokeStyle=2*i<=speed?'#5cf2cb':'#2d4858'
      c.beginPath();c.moveTo(34+i*17,109);c.lineTo(39+i*17,92);c.stroke()
    }
    c.fillStyle='#8bf3ce';c.font='bold 42px sans-serif';c.fillText('D',55,67)
    c.fillStyle='#edf8ff';c.font='bold 74px sans-serif';c.fillText(speed,256,74)
    c.font='30px sans-serif';c.fillText('km/h',412,65)
    map.needsUpdate=true
  }
  return model
}
