import * as T from 'three'
import {bevel,enamel} from './motors.js'
import {ball,bar,box,drum,bake,mesh} from './shapes.js'
import {bikeWheels,trikeWheels,bikeRim,bikeTube,bikeScale,trikeScale} from '../chassis.js'
import {trike,trikeDetails} from './trike.js'
import {deliveryBike} from './garage.js'
import {rollWheels} from './wheels.js'
import {courier} from './courier.js'

const dark=0x142439,gunmetal=0x425163,alloy=0xb8cbd0,cream=0xfff7df
function wheel(g,x,z){
  const tyre=mesh(g,new T.TorusGeometry(bikeRim,bikeTube,9,30),0x171c24,x,1.38,z)
  tyre.scale.z=1.52
  for(const [r,w,c] of [[.958,.675,alloy],[.83,.69,gunmetal],[.386,.817,0x9ba8b3],[.207,.83,dark]]){
    drum(g,c,x,1.38,z,r,r,w,20).rotation.x=Math.PI/2
  }
  for(const k of [-1,1])for(let i=0;i<6;i++){
    const a=i*Math.PI/3
    const spoke=box(g,alloy,x+Math.cos(a)*.603,1.38+Math.sin(a)*.603,z+k*.351,.583,.107,.047)
    spoke.rotation.z=a+.23
  }
}
function runningGear(g,c){
  bevel(g,gunmetal,.22,1.33,0,5.96,.38,1.75,.163)
  bevel(g,dark,.762,1.488,0,3.285,.184,2.545,.084)
  bevel(g,dark,-1.496,2.133,0,2.08,1.626,1.965,.287)
  bevel(g,c,-1.236,2.887,0,1.588,1.47,2.089,.336).rotation.z=-.14
  bevel(g,c,-2.314,3.05,0,3.357,.882,2.059,.307).rotation.z=-.107
  bevel(g,dark,-1.17,3.844,0,3.272,.689,1.753,.306).rotation.z=-.065
  bevel(g,gunmetal,-3.993,2.231,0,1.28,.616,1.5,.232)
  bevel(g,0xff4028,-4.718,2.379,0,.332,.374,1.231,.159)
  bevel(g,0xb9ded7,-4.67,1.792,0,.115,.583,1.017,.055).rotation.z=.247
  for(const sign of [-1,1]){
    const z=sign*.536
    bar(g,dark,[-3.114,1.378,z],[-1.134,1.824,z],.197,10)
    bar(g,alloy,[-3.113,1.378,z],[-2.411,3.174,z],.104,9)
    bar(g,gunmetal,[-2.911,1.921,z],[-2.472,3.076,z],.18,10)
    bevel(g,dark,-2.011,2.86,1.024*sign,1.803,.26,.13,.055).rotation.z=-.065
    bevel(g,cream,-1.502,2.85,1.097*sign,.649,.078,.04,.025)
    bar(g,gunmetal,[3.431,1.368,sign*.45],[2.982,3.352,sign*.45],.135,10)
    bar(g,alloy,[3.454,1.337,sign*.47],[3.235,2.44,sign*.47],.111,10)
    bar(g,alloy,[3.113,2.241,sign*.467],[2.686,3.351,sign*.465],.073)
  }
  mesh(g,new T.TorusGeometry(1.42,.177,7,20,2.458),c,3.428,1.38,0).scale.z=3.312
  bar(g,dark,[2.556,1.455,0],[3.315,3.349,0],.318,13)
  bevel(g,c,3.055,3.714,0,1.126,3.043,1.801,.525).rotation.z=.255
  bevel(g,dark,3.052,4.685,0,.887,1.428,1.876,.383).rotation.z=.299
  bar(g,gunmetal,[2.833,4.982,0],[2.478,5.855,0],.26,12)
  bevel(g,c,2.822,5.643,0,1.047,.876,1.82,.345).rotation.z=.113
  bevel(g,dark,3.362,5.652,0,.28,.736,1.493,.132)
  bevel(g,cream,3.474,5.674,0,.143,.543,1.129,.064)
  bar(g,gunmetal,[2.433,5.767,-1.888],[2.433,5.767,1.888],.117)
  for(const s of [-1,1]){
    bar(g,dark,[2.414,5.77,s*1.21],[2.407,5.773,s*2.055],.137)
    bar(g,dark,[2.641,5.843,s*1.214],[2.939,6.829,s*1.855],.054)
    ball(g,dark,2.935,6.855,s*1.866,.133,.248,.374,14)
    ball(g,0x96c2d2,2.835,6.863,s*1.865,.061,.191,.306,14)
    bevel(g,0xffad13,3.317,4.418,s*.853,.208,.496,.145,.062).rotation.z=.203
  }
  bar(g,dark,[2.387,5.725,-.648],[2.139,6.109,-.649],.067)
  bevel(g,dark,2.159,6.278,-.649,.163,.997,.564,.067).rotation.z=.427
  bevel(g,0x51eace,2.083,6.316,-.649,.023,.817,.46,.011).rotation.z=.427
}
function cargo(g,c){
  const w=3.351,x=-3.659,y=4.8
  for(const side of [-1,1]){
    bar(g,gunmetal,[-4.951,3.402,side*.752],[-3.031,2.13,side*.68],.101)
    bar(g,dark,[-4.953,3.42,side*.749],[-1.736,3.673,side*.745],.113)
  }
  bevel(g,dark,x,3.498,0,3.568,.244,w+.116,.084)
  bevel(g,c,x,y,0,3.159,2.454,w,.16)
  bevel(g,dark,x,5.83,0,3.274,.218,w+.135,.089)
  bevel(g,c,x,6.081,0,3.313,.357,w+.18,.122)
  for(const s of [-1,1]){
    const z=s*(w*.5+.018)
    box(g,dark,-4.913,4.663,z,.165,2.221,.093)
    box(g,dark,-2.329,4.663,z,.165,2.221,.093)
    box(g,cream,x,3.902,z,2.421,.12,.074)
    bevel(g,dark,-5.272,4.776,z*.908,.155,2.242,.154,.046)
    bevel(g,cream,-5.343,4.115,z*.865,.061,.29,.226,.018)
    for(const a of [-3.981,-3.271])for(const d of [-1,1]){
      box(g,dark,a,4.891+.245*d,z,.284,.76,.073).rotation.z=d*.704
    }
  }
  for(const z of [-1.347,-.894,-.441,.441,.894,1.347])box(g,Math.abs(z)===.894?cream:0xf25432,-5.269,3.863,z,.072,.181,.447)
}
function label(){
  const canvas=document.createElement('canvas')
  canvas.width=384;canvas.height=214
  const c=canvas.getContext('2d')
  c.fillStyle='#172739'
  c.beginPath();c.roundRect(4,4,376,206,23);c.fill()
  c.fillStyle='#ffcb44'
  c.font='900 72px "PingFang SC",sans-serif';c.textAlign='center';c.textBaseline='middle'
  c.fillText('杭城外卖',192,84,344)
  c.font='bold 38px monospace';c.fillStyle='#fcf7de'
  c.fillText('» 035 «',192,156)
  const map=new T.CanvasTexture(canvas);map.colorSpace=T.SRGBColorSpace
  const sign=new T.Mesh(new T.PlaneGeometry(2.638,1.49),new T.MeshBasicMaterial({map,transparent:true}))
  sign.position.set(-5.263,4.896,0);sign.rotation.y=-Math.PI/2
  return sign
}
export function scooter(parcel=false,helmet=true,lighting=null){
  const c=parcel?0x3183dc:0xffac09
  const g=new T.Group()
  const size=parcel?trikeScale:bikeScale
  const rider=lighting?new T.Group():g
  courier(rider,c,parcel,helmet)
  if(lighting&&!parcel&&lighting.garage?.bike){
    const imported=deliveryBike(lighting,bake(rider),label())
    if(imported)return imported
  }
  if(parcel)trike(g)
  else{runningGear(g,c);cargo(g,c)}
  const wheels=[]
  const positions=parcel?trikeWheels:bikeWheels
  const wheelbase=positions[0][0]-positions[1][0]
  for(const [x,z] of positions){
    if(!lighting){wheel(g,x,z);continue}
    const tyre=new T.Group()
    wheel(tyre,0,0)
    tyre.position.y=-1.38
    const axle=bake(tyre)
    axle.position.set(x,1.38,z)
    wheels.push(axle)
  }
  if(!lighting&&!parcel)for(const s of [-1,1])box(g,dark,-5.253,4.855+s*.301,0,.08,.796,.22).rotation.x=s*.747
  const model=bake(g)
  if(lighting){
    model.material=enamel(lighting,.09)
    const brake=new T.Group()
    model.userData.rider=bake(rider)
    model.add(model.userData.rider,...wheels,brake)
    if(parcel)trikeDetails(model,brake,lighting)
    else{
      model.add(label())
      bevel(brake,0xff432b,-4.898,2.377,0,.078,.261,1.015,.038)
    }
    const light=new T.MeshBasicMaterial({color:0xff432b})
    for(const lamp of brake.children)lamp.material=light
    model.userData.animate=(v,braking,travel,curvature)=>{
      brake.visible=braking||Math.abs(v)<.15
      rollWheels(wheels,model.scale,bikeRim+bikeTube,wheelbase,travel,curvature)
      const angle=Math.atan(v*v*curvature/9.80665)
      model.rotation.x=T.MathUtils.lerp(model.rotation.x,angle*(parcel?.09:1),.2)
    }
  }
  // Centre the longer chassis on the existing wide collision rectangle.
  if(parcel)model.position.x=2.27*size
  if(lighting)model.position.y=-.027
  model.scale.setScalar(size)
  return model
}
