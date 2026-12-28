import * as T from 'three'
import {carAxles,carTyre,halfTrack,wheelbase} from '../chassis.js'
import {rollWheels} from './wheels.js'
import {RoundedBoxGeometry} from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
import {ball,bar,bake,box,drum,mesh,TAU} from './shapes.js'

const ink=0x10202d,glass=0x163147,alloy=0xbac5ca,tyre=0x171b22
const paint=0xf1f4ee,marker=0xe82b23
const geometry=new Map()
export function bevel(g,c,x,y,z,w,h,d,r=.1){
  const key=[w,h,d,r].join(',')
  if(!geometry.has(key))geometry.set(key,new RoundedBoxGeometry(w,h,d,1,r))
  return mesh(g,geometry.get(key),c,x,y,z)
}
// Cross-sections are longitudinal bounds, shoulder width, and front and
// rear radii. The smooth beltline, rocker and greenhouse share this curve.
function shell(g,color,sections,samples=4){
  const xyz=[],indices=[],count=(samples+1)*4
  for(const [i,[y,back,nose,w,rx,rz]] of sections.entries()){
    for(let quadrant=0;quadrant<4;quadrant++){
      const x=quadrant===0||quadrant===3?nose-rx:back+rx
      const z=quadrant<2?w-rz:-w+rz
      for(let t=0;t<=samples;t++){
        const a=(quadrant+t/samples)*Math.PI/2
        xyz.push(x+Math.cos(a)*rx,y,z+Math.sin(a)*rz)
      }
    }
    if(!i)continue
    for(let j=0;j<count;j++){
      const a=count*(i-1)+j,b=count*(i-1)+(j+1)%count
      indices.push(a,a+count,b,b,a+count,b+count)
    }
  }
  for(let i=1,end=xyz.length/3-count;i<count-1;i++){
    indices.push(0,i,i+1,end,end+i+1,end+i)
  }
  const shape=new T.BufferGeometry()
  shape.setAttribute('position',new T.Float32BufferAttribute(xyz,3))
  shape.setIndex(indices)
  shape.computeVertexNormals()
  return mesh(g,shape,color)
}
// A soft horizon, roofline and sky are reflected in the moving bodywork.
// Evaluate in world space so highlights remain fixed while the camera pans.
export function enamel(night,gloss=.22){
  const material=new T.MeshPhongMaterial({vertexColors:true,shininess:60,side:T.DoubleSide,specular:0x616569})
  material.customProgramCacheKey=()=> 'enamel-v2'
  material.onBeforeCompile=shader=>{
    shader.uniforms.roadNight=night
    shader.uniforms.glossAmount={value:gloss}
    shader.fragmentShader='uniform float roadNight,glossAmount;\n'+shader.fragmentShader.replace('#include <opaque_fragment>',`
      vec3 eye=normalize(vViewPosition);
      vec3 refl=inverseTransformDirection(reflect(-eye,normal),viewMatrix);
      float skyline=.035+.17*fract(44.1*sin(floor(14.*atan(refl.x,refl.z))+.433));
      float sky=smoothstep(skyline-.02,skyline+.03,refl.y);
      float rim=pow(1.-max(0.,dot(normal,eye)),2.);
      float panes=step(diffuseColor.r,.045)*step(.042,diffuseColor.b)*step(.016,diffuseColor.g);
      vec3 horizon=mix(vec3(.84,.88,.79),vec3(.18,.49,.8),smoothstep(.04,.9,refl.y));
      vec3 cubemap=mix(vec3(.035,.068,.079),horizon,sky)*(1.-roadNight*.91);
      float coat=glossAmount*(.42+.5*rim)+.15*panes;
      outgoingLight=mix(outgoingLight,cubemap,coat*clamp(diffuseColor.g*40.,.12,1.));
      outgoingLight+=vec3(.93,.067,.022)*step(.61,diffuseColor.r)*(1.-step(.065,diffuseColor.g))*.34;
      #include <opaque_fragment>`)
  }
  return material
}
function tyreUnit(detail){
  const g=new T.Group()
  for(const [col,r,width] of [[tyre,carTyre,.92],[0x252a31,1.32,.99],[alloy,1.04,1.01],[0x27313e,.93,1.04],[alloy,.28,1.12]]){
    drum(g,col,0,0,0,r,r,width,detail?28:12).rotation.x=Math.PI/2
  }
  if(detail)for(const z of [-.55,.55]){
    for(let j=0;j<10;j++){
      const a=j*TAU/10
      box(g,j%2?alloy:0x869594,Math.cos(a)*.57,Math.sin(a)*.57,z,.81,.115,.09).rotation.z=a+.18
    }
    drum(g,ink,0,0,z*1.08,.145,.145,.06,12).rotation.x=Math.PI/2
  }
  return bake(g)
}
function tailSign(electric){
  const canvas=document.createElement('canvas')
  canvas.width=320;canvas.height=90
  const c=canvas.getContext('2d')
  const fill=c.createLinearGradient(0,0,0,90)
  fill.addColorStop(0,electric?'#eeffee':'#4378be');fill.addColorStop(1,electric?'#45d68f':'#214b9a')
  c.fillStyle=fill;c.fillRect(0,0,320,90)
  c.strokeStyle=c.fillStyle=electric?'#04282b':'#ffffff'
  c.lineWidth=4;c.strokeRect(4,4,312,82)
  c.textAlign='center';c.textBaseline='middle'
  c.font='700 60px "PingFang SC",sans-serif'
  c.fillText(electric?'浙A·D35HZ':'浙A·35HZ',160,46,291)
  const texture=new T.CanvasTexture(canvas)
  texture.colorSpace=T.SRGBColorSpace
  const plate=new T.Mesh(new T.PlaneGeometry(2.67,.77),new T.MeshBasicMaterial({map:texture}))
  plate.rotation.y=-Math.PI/2
  return plate
}
function panels(g,c,tall,detail=true){
  const roof=tall?5.92:5.27,belt=tall?3.55:3.21
  const n=detail?5:2
  shell(g,ink,[[.78,-6.92,6.89,2.91,1,.93],[1.18,-7.2,7.21,3.16,1.1,.8],[1.58,-7.3,7.28,3.32,1.22,.82]],n)
  shell(g,c,[
    [1.15,-7.18,7.22,3.18,1.26,.84],[1.52,-7.38,7.42,3.36,1.4,.93],
    [2.22,-7.41,7.43,3.41,1.17,.92],[belt-.35,-7.32,7.24,3.38,1.34,1.17],
    [belt,-7.24,6.66,3.31,1.21,1.18],[belt+.22,-7.08,4.93,3.15,1.44,1.31],
    [belt+.3,-6.6,4.2,2.93,1.5,1.38]],n)
  shell(g,glass,[
    [belt+.09,-6.8,4.35,3.16,1.37,1.1],[belt+.44,-6.38,3.8,3.13,1.4,1.27],
    [roof-.24,-3.65,1.56,2.66,1.3,1.18],[roof,-2.97,1.16,2.48,1.22,1.07],
    [roof+.035,-2.38,.55,1.97,.92,1]],n)
  shell(g,tall?0x142735:c,[[roof-.16,-3.53,1.47,2.62,1.3,1.15],[roof+.045,-2.92,1.01,2.5,1.21,1],[roof+.105,-2.2,.53,1.99,1.2,.98]],n)
  const r=detail?bevel:(g,c,x,y,z,w,h,d)=>box(g,c,x,y,z,w,h,d)
  r(g,ink,-7.31,belt-.33,0,.19,.56,4.89,.09)
  r(g,marker,-7.43,belt-.23,0,.12,.145,4.65,.052)
  r(g,ink,7.36,1.72,0,.23,.48,4.17,.105)
  r(g,ink,-7.42,1.43,0,.23,.44,5.05,.12)
  if(detail){
    r(g,ink,-7.45,2.14,0,.18,.95,2.95,.12)
    r(g,c,-7.06,belt+.27,0,.63,.15,4.87,.067)
    r(g,0xdee7ea,-7.41,belt-.16,0,.16,.28,.38,.07)
    bar(g,ink,[-3.2,roof,-.02],[-3.5,roof+.45,-.02],.097)
    for(let j=-4;j<=4;j++)box(g,0x465160,7.49,1.7,j*.42,.044,.36,.096).rotation.z=.17
  }else box(g,0x72d8a4,-7.445,2.14,0,.1,.65,2.39)
  for(const sign of [-1,1]){
    const at=q=>sign*q
    bar(g,c,[-5.3,belt+.16,at(3.03)],[-2.92,roof-.08,at(2.46)],.155)
    bar(g,c,[3.51,belt+.16,at(3.04)],[1,roof-.07,at(2.47)],.135)
    bar(g,ink,[-.51,belt+.19,at(3.16)],[-.76,roof-.07,at(2.59)],.137)
    bar(g,ink,[2.6,belt+.37,at(2.96)],[2.78,belt+.5,at(3.61)],.085)
    ball(g,c,2.88,belt+.5,at(3.72),.37,.23,.49,10)
    if(detail)ball(g,ink,2.74,belt+.49,at(3.72),.29,.192,.47,10)
    r(g,marker,-7.32,belt-.32,at(2.59),.18,.32,1.22,.07).rotation.y=at(.38)
    r(g,0xfffcdb,7.19,belt-.5,at(2.12),.23,.25,1.74,.08).rotation.y=-at(.22)
    if(!detail)continue
    bar(g,ink,[-5.16,belt+.1,at(3.2)],[3.64,belt+.1,at(3.16)],.065)
    bar(g,alloy,[-2.98,roof-.07,at(2.58)],[.71,roof-.07,at(2.59)],.089)
    box(g,0x313942,0,1.26,at(3.31),8.45,.18,.19)
    for(const x of [-2.67,.26])r(g,ink,x,belt-.48,at(3.405),.7,.115,.065,.03)
    for(const x of [-3.1,-.55,3]){
      bar(g,ink,[x,1.33,at(3.32)],[x-.1,2.18,at(3.408)],.024)
      bar(g,ink,[x-.1,2.18,at(3.408)],[x+.03,belt,at(3.328)],.024)
    }
    for(const x of carAxles){
      const arch=new T.TorusGeometry(1.516,.14,6,20,Math.PI)
      mesh(g,arch,0x1a252c,x,1.5,at(3.364))
    }
    r(g,marker,-7.43,1.53,at(2.09),.13,.118,.64,.043)
    r(g,0xfffcdf,7.04,2.44,at(2.65),.19,.16,.7,.06)
    for(let i=0;i<4;i++)box(g,alloy,-7.51,1.29,at(.81+i*.31),.095,.24,.032)
  }
}
export function sedan(c,index=0){
  const g=new T.Group(),wheel=tyreUnit(false)
  const tall=index===1||index===5
  panels(g,c,tall,false)
  box(g,0x344552,7.4,2.08,0,.16,.83,3.16)
  box(g,0x71c897,7.53,2.12,0,.112,.65,2.37)
  if(index===4){
    box(g,0x304157,-.58,5.46,0,1.26,.31,2.46)
    box(g,0xffdf7b,-.58,5.95,0,.91,.76,2.34)
    for(const side of [-1,1])box(g,0xfaf4d2,0,2.65,side*3.39,7.63,.7,.08)
  }
  for(const side of [-1,1]){
    box(g,0x182339,0,1.25,side*3.29,8.23,.24,.14)
    for(const x of [-2.64,.53])box(g,ink,x,tall?3:2.71,side*3.397,.68,.11,.08)
  }
  for(const side of [-1,1])for(const x of carAxles){
    const m=wheel.clone()
    m.position.set(x,1.52,3.02*side)
    g.add(m)
  }
  const model=bake(g)
  wheel.geometry.dispose()
  return model
}

export function householdCars(night){
  const wheels=tyreUnit(true),clearcoat=enamel(night,.28)
  const decals=[tailSign(false),tailSign(true)]
  const handbrake=new T.MeshBasicMaterial({color:0xff503c})
  function build(c,tall,electric){
    const car=new T.Group(),parts=new T.Group()
    panels(parts,c,tall)
    const body=bake(parts)
    body.material=clearcoat
    car.add(body)
    const plate=decals[+electric].clone()
    plate.position.set(-7.557,2.145,0)
    car.add(plate)
    const running=[]
    for(const sign of [-1,1])for(const x of carAxles){
      const w=wheels.clone()
      w.position.set(x,1.5,halfTrack*sign)
      car.add(w);running.push(w)
    }
    const brakes=new T.Group(),belt=tall?3.55:3.21
    for(const k of [-1,1]){
      bevel(brakes,marker,-7.458,belt-.32,k*2.5,.132,.28,1.2,.052).rotation.y=k*.31
      box(brakes,marker,-7.51,belt-.22,k*1.7,.057,.15,.92)
    }
    const high=tall?5.76:5.11
    bevel(brakes,marker,-3.86,high-.12,0,.15,.126,2.45,.05)
    const brake=bake(brakes)
    brake.material=handbrake
    car.add(brake)
    let lastMotion=0
    car.userData.animate=(v,braking,travel,curvature)=>{
      rollWheels(running,car.scale,carTyre,wheelbase,travel,curvature)
      const angle=T.MathUtils.clamp(v*v*curvature/2.8,-1,1)
      brake.visible=braking||v<.15
      const acceleration=T.MathUtils.clamp((v-lastMotion)*.008,-.023,.012)
      lastMotion=v
      body.rotation.z+=(acceleration-body.rotation.z)*.23
      body.rotation.x=T.MathUtils.lerp(body.rotation.x,angle*.045,.24)
      plate.rotation.z=body.rotation.x
      plate.position.y=2.145-body.rotation.z*7.557
      brake.rotation.copy(body.rotation)
    }
    return car
  }
  const used=build(0x778fa1,false,false),compact=build(0xad2e2b,false,false)
  used.scale.set(.91,.95,.94);compact.scale.set(.95,.97,.96)
  return {used,compact,electric:build(0x209a9b,false,true),crossover:build(paint,true,true)}
}
