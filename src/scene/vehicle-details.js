import * as T from 'three'
import {bake,bar,box,drum,mesh} from './shapes.js'

// A common sidewall atlas. Glyphs are embossed by the wheel material and
// rotate with the rubber, including opposite winding on the right side.
let lettering
export function sidewall(){
  if(lettering)return lettering
  const canvas=document.createElement('canvas')
  canvas.width=1024;canvas.height=128
  const c=canvas.getContext('2d')
  c.fillStyle='#393939';c.fillRect(0,0,1024,128)
  c.fillStyle='#c8c8c8'
  c.fillRect(0,4,1024,3);c.fillRect(0,114,1024,3)
  c.font='italic bold 47px sans-serif';c.fillText('QIANTANG',26,84,265)
  c.font='bold 29px sans-serif'
  c.fillText('RADIAL    TUBELESS',326,78,168)
  c.fillText('TOURING    XL',568,78,178)
  c.font='bold 20px sans-serif';c.fillText('OUTSIDE',820,77,80)
  for(let i=0;i<9;i++)c.fillRect(918+i*9,38,3,48)
  lettering=new T.CanvasTexture(canvas)
  lettering.wrapS=T.RepeatWrapping
  lettering.anisotropy=4
  return lettering
}

// Measured against the two pairs of projector centres on the family sedan.
// The shroud sits behind the original transparent lens and running lights.
export function projectorTrim(shell){
  const frame=new T.Group(),ink=0x101921,chrome=0x9dabaf
  for(const side of [-1,1]){
    for(const [x,y,z] of [[2.231,.7168,.5359],[2.2161,.7158,.6557]]){
      for(const [r,t,c,dx] of [[.029,.006,ink,-.007],[.026,.0022,chrome,0],[.017,.003,ink,.0008]]){
        mesh(frame,new T.TorusGeometry(r,t,7,28),c,x+dx,y,z*side).rotation.y=Math.PI*.5-side*.1
      }
    }
    for(const z of [.484,.601,.715,.747,.777]){
      const x=2.236-(z-.48)*.195
      bar(frame,ink,[x,.688,side*z],[x-.004,.742,side*(z-.013)],.0025,6)
    }
    bar(frame,chrome,[2.295,.731,0],[2.295,.707,side*.046],.0045)
    bar(frame,chrome,[2.295,.707,side*.046],[2.295,.707,0],.0045)
    for(let i=0;i<6;i++){
      const z=side*(.602+i*.026)
      box(frame,0x435057,2.211-.466*(Math.abs(z)-.602),.436,z,.008,.009,.018)
    }
  }
  drum(frame,ink,2.281,.719,0,.051,.051,.018,32).rotation.z=Math.PI*.5
  const detail=bake(frame)
  detail.material=new T.MeshStandardMaterial({side:T.DoubleSide,vertexColors:true,metalness:.67,roughness:.27})
  shell.add(detail)
}
