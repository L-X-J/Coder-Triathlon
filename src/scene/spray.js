import * as T from 'three'
import {npcPose,playerPose} from '../lanes.js'
import {randomSource} from './shapes.js'

// Each of the two wakes starts at a rear tyre contact patch. Velocity and
// surface moisture drive the density. No particle participates in collisions.
export function tyreSpray(scene){
  const data=scene.userData
  if(data.software)return ()=>{}
  const count=19,cap=12,rng=randomSource(187),positions=new Float32Array(count*cap*6)
  const radii=new Float32Array(count*cap*2),alpha=new Float32Array(count*cap*2)
  const drops=Array.from({length:count},()=>[rng(),rng(),rng(),rng()])
  const geo=new T.BufferGeometry()
  geo.setAttribute('position',new T.BufferAttribute(positions,3))
  geo.setAttribute('radius',new T.BufferAttribute(radii,1))
  geo.setAttribute('opacity',new T.BufferAttribute(alpha,1))
  const uniforms={water:data.surfaceWater,night:data.night,scale:{value:1}}
  const points=new T.Points(geo,new T.ShaderMaterial({
    uniforms,transparent:true,depthWrite:false,
    vertexShader:`attribute float radius,opacity;
      uniform float scale;
      varying float a;
      void main(){
        vec4 pos=modelViewMatrix*vec4(position,1.);
        gl_Position=projectionMatrix*pos;
        gl_PointSize=clamp(radius*scale/max(.1,-pos.z),1.,110.);
        a=opacity*(1.-smoothstep(26.,69.,-pos.z));
      }`,
    fragmentShader:`varying float a;
      uniform float water,night;
      void main(){
        vec2 p=(gl_PointCoord-.5)*2.;
        float vapor=1.-smoothstep(.0,1.,dot(p,p));
        gl_FragColor=vec4(mix(vec3(.51,.58,.63),vec3(.25,.21,.18),night),vapor*a*water);
        #include <colorspace_fragment>
      }`
  }))
  points.layers.set(1);points.frustumCulled=false
  scene.add(points)
  return (s,t,speed,hidden,height)=>{
    points.visible=!hidden&&data.surfaceWater.value>.12&&data.quality.value>0
    if(!points.visible)return
    let n=0
    uniforms.scale.value=height
    function spray(p,v,seed){
      if(v<2||n>=radii.length||(p.x-s.player.x)**2+(p.y-s.player.y)**2>70*70)return
      const dx=Math.cos(p.angle),dz=Math.sin(p.angle),power=Math.min(1,(v-2)*.104)
      for(const side of [-1,1])for(const [offset,x,y,z] of drops){
        const life=(t*(1.67+x*.84)+seed+offset+side*.311)%1
        const w=side*(.784+life*(.2+.4*z))
        const back=1.46+life*v*(.12+.27*x)
        positions[3*n]=p.x-back*dx-dz*w
        positions[3*n+1]=.166+life*(1.-life)*power*(.33+1.15*y)
        positions[3*n+2]=p.y-back*dz+dx*w
        radii[n]=.089+life*(.47+.44*y)
        alpha[n++]=power*.15*(1.-life)
      }
    }
    if(s.vehicle===2&&s.camera!=='first')spray(playerPose(s),speed,1)
    for(const car of s.flow?.cars||[])if(car.lane!==2)spray(npcPose(car),car.v,car.id*.873)
    geo.setDrawRange(0,n);points.visible=n>0
    if(n)for(const a of Object.values(geo.attributes))a.needsUpdate=true
  }
}
