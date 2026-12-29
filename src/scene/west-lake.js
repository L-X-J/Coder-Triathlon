import * as T from 'three'
import {blocks,roads,sights,places} from '../world.js'
import {randomSource} from './shapes.js'
import {noise} from './surfaces.js'
import dem from './materials/west_lake.dem?url'

const span=320,step=32,left=-3648,top=3104
const {smoothstep,clamp}=T.MathUtils

export async function loadElevation(data){
  const response=await fetch(dem)
  if(!response.ok)return
  const buffer=await response.arrayBuffer()
  if(buffer.byteLength===span*span*2)data.elevation=new DataView(buffer)
}

// Visit only DEM posts in the padded bounding rectangle of a feature.
// An entire diagonal is reserved outside every paved surface, so even a
// triangle straddling a bend or a junction cannot lift it above grade.
function setbacks(){
  const mask=new Float32Array(span*span).fill(1)
  function stamp(x0,z0,x1,z1,pad,fade,distance){
    const reach=pad+fade
    const minX=Math.max(0,Math.ceil((x0-reach-left)/step)),minZ=Math.max(0,Math.ceil((z0-reach-top)/step))
    const maxX=Math.min(span-1,Math.floor((x1+reach-left)/step)),maxZ=Math.min(span-1,Math.floor((z1+reach-top)/step))
    for(let z=minZ;z<=maxZ;z++)for(let x=minX;x<=maxX;x++){
      const k=z*span+x
      if(mask[k])mask[k]=Math.min(mask[k],smoothstep(distance(left+x*step,top+z*step),pad,reach))
    }
  }
  function disk(x,z,r,d){
    stamp(x,z,x,z,r,d,(u,v)=>Math.sqrt((u-x)**2+(v-z)**2))
  }
  for(const {a,b,length,dx,dy} of roads){
    stamp(Math.min(a.x,b.x),Math.min(a.y,b.y),Math.max(a.x,b.x),Math.max(a.y,b.y),78,164,(x,z)=>{
      const t=clamp((x-a.x)*dx+(z-a.y)*dy,0,length)
      return Math.sqrt((x-a.x-dx*t)**2+(z-a.y-dy*t)**2)
    })
  }
  for(const [x,z,w,d] of blocks)if(x<6800&&z>2800)disk(x,z,.5*Math.hypot(w,d)+41,69)
  for(const {site:{x,y},kind} of places)if(kind!=='sight')disk(x,y,63,82)
  for(const {site:{x,y}} of sights)disk(x,y,109,105)
  return mask
}

function canopyMaterial(){
  const mat=new T.MeshLambertMaterial({vertexColors:true})
  mat.onBeforeCompile=shader=>{
    shader.uniforms.crownNoise={value:noise}
    const varying='varying vec2 hillside;\n'
    shader.vertexShader=varying+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nhillside=position.xz;')
    shader.fragmentShader=varying+'uniform sampler2D crownNoise;\n'+shader.fragmentShader.replace('#include <color_fragment>',`
      #include <color_fragment>
      vec2 uv=hillside/256.;
      float large=texture2D(crownNoise,uv*.017).r;
      vec2 cluster=uv*.135+large*.012;
      float crowns=texture2D(crownNoise,cluster).r;
      float branch=texture2D(crownNoise,uv*.36).r;
      diffuseColor.rgb*=mix(vec3(.76,.87,.84),vec3(1.21,1.16,.86),large);
      diffuseColor.rgb*=.51+.57*crowns+.38*branch;
    `)
  }
  return mat
}

// 32 m grid of decimetre samples derived from the N30E120 Skadi tile.
// Retain the measured relief outside the clearance strips. Ignore the
// eastern city and isolated surface returns from buildings in the plain.
export function lakeRelief(scene,wet){
  const {elevation}=scene.userData
  if(!elevation)return
  const mask=setbacks(),ground=new Float32Array(span*span)
  const rng=randomSource(5807),green=new T.Color(),tea=new T.Color(0x74824c)
  const material=canopyMaterial()
  for(let j=0;j<span;j++)for(let i=0;i<span;i++){
    const p=i+j*span,x=left+i*step,z=top+j*step
    const raw=elevation.getInt16(p*2,true)*.1-10
    const border=Math.min(i,j,span-i-1,span-j-1)
    const east=1-smoothstep(x,z<7400?4140:5770,z<7400?4830:6420)
    const urban=1-smoothstep(x,800,2470)*(1-smoothstep(z,3860,4710))
    const height=raw*smoothstep(raw,10,29)*mask[p]*smoothstep(border,0,8)*east*urban
    const blocked=height<.15||x>=0&&(
      wet(x,z)||wet(x+32,z)||wet(x-32,z)||wet(x,z-32)||wet(x,z+32))
    ground[p]=blocked?-2.4:height-2.4+(rng()-.5)*5*smoothstep(height,4,24)
  }
  // Adjacent tiles share vertex heights, gradients and colours. Keeping
  // the normals in world space avoids a light seam at frustum boundaries.
  const tile=40,origin=new T.Vector3()
  for(let tz=0;tz<span-1;tz+=tile)for(let tx=0;tx<span-1;tx+=tile){
    const endX=Math.min(tx+tile,span-1),endZ=Math.min(tz+tile,span-1)
    const indices=[],stride=endX-tx+1
    for(let z=tz;z<endZ;z++)for(let x=tx;x<endX;x++){
      const p=z*span+x,k=(z-tz)*stride+x-tx
      if(Math.max(ground[p],ground[p+1],ground[p+span],ground[p+span+1])< -1.5)continue
      indices.push(k,k+stride,k+1,k+1,k+stride,k+stride+1)
    }
    if(!indices.length)continue
    const xyz=[],normals=[],colors=[]
    for(let j=tz;j<=endZ;j++)for(let i=tx;i<=endX;i++){
      const x=left+i*step,z=top+j*step,p=i+j*span,h=ground[p]
      const point=(u,v)=>ground[clamp(i+u,0,span-1)+span*clamp(j+v,0,span-1)]
      xyz.push(x,h,z)
      origin.set(point(-1,0)-point(1,0),2*step,point(0,-1)-point(0,1)).normalize()
      normals.push(...origin.toArray())
      const hollow=(point(-2,0)+point(2,0)+point(0,2)+point(0,-2))*.25-h
      const broad=.28+.13*Math.cos(.009*x+.006*z)+.17*Math.sin(.027*z-.012*x)
      green.set(0x334f38).lerp(tea,broad+.13*Math.sin(p*3.5))
      green.multiplyScalar(clamp(.91-hollow*.018,.56,1.13))
      colors.push(...green.toArray())
    }
    const geometry=new T.BufferGeometry()
    geometry.setAttribute('position',new T.Float32BufferAttribute(xyz,3))
    geometry.setAttribute('normal',new T.Float32BufferAttribute(normals,3))
    geometry.setAttribute('color',new T.Float32BufferAttribute(colors,3))
    geometry.setIndex(indices)
    const m=new T.Mesh(geometry,material)
    m.receiveShadow=true
    scene.add(m)
  }
  return (x,z)=>{
    const u=(x-left)/step,v=(z-top)/step
    if(u<0||v<0||u>=span-1||v>=span-1)return -2.4
    const i=Math.floor(u),j=Math.floor(v),a=u-i,b=v-j,p=i+j*span
    if(a+b<1)return ground[p]*(1-a-b)+ground[p+1]*a+ground[p+span]*b
    return ground[p+1]*(1-b)+ground[p+span]*(1-a)+ground[p+span+1]*(a+b-1)
  }
}
