import * as T from 'three'
import {randomSource} from './shapes.js'

// Shared, seamless single-channel noise. The mip chain keeps road grain
// and fine leaf detail from shimmering at a distance on a phone.
const random=randomSource(1832)
const values=Uint8Array.from({length:256*256},()=>random()*256)
export const noise=new T.DataTexture(values,256,256,T.RedFormat)
noise.generateMipmaps=true
noise.magFilter=T.LinearFilter
noise.minFilter=T.LinearMipmapLinearFilter
noise.wrapS=noise.wrapT=T.RepeatWrapping
noise.needsUpdate=true

const top=`
varying vec3 site;
varying vec2 road;
varying vec2 size;
varying float high;
`
const position=`
  #include <begin_vertex>
  #ifdef USE_INSTANCING
    site=(modelMatrix*instanceMatrix*vec4(transformed,1.)).xyz;
    size=vec2(length(instanceMatrix[0].xyz),length(instanceMatrix[2].xyz));
    road=position.xz*size;
  #else
    site=(modelMatrix*vec4(transformed,1.)).xyz;
    road=site.xz;size=vec2(0.);
  #endif
  high=position.y;
`
const base=`
  #include <color_fragment>
  vec2 q=site.xz;
  float grit=texture2D(grain,q*.027).r;
  float stains=texture2D(grain,q*.0013).r;
  float fade=1.-smoothstep(95.,450.,length(cameraPosition.xz-q));
`
const stone=`
  if(site.y<.01&&size.y>29.) {
    vec2 grid=road*.45;
    vec2 p=abs(fract(grid)-.5);
    vec2 edge=smoothstep(vec2(.46)-fwidth(grid)*.5,vec2(.486)+fwidth(grid)*.5,p);
    float tint=texture2D(grain,(floor(grid)+.5)/256.).r;
    diffuseColor.rgb*=.86+.16*tint+.055*grit-.19*max(edge.x,edge.y)*fade;
  }else if(site.y<.17&&size.y>6.9){
    float track=abs(mod(abs(road.y)+.05,9.28)-4.64);
    float tyre=(1.-smoothstep(.12,1.4,abs(track-2.53)))*step(49.,size.y);
    float band=.06*sin(road.y*.69+stains*.21)+.045*sin(road.y*2.7);
    float pool=smoothstep(.37,.68,stains)*rainLevel;
    diffuseColor.rgb*=.94+(.19*(stains-.5)+.26*(grit-.5)-.124*tyre+band)*fade-.27*pool;
    float reflection=pow(1.-abs(normalize(cameraPosition-site).y),3.);
    diffuseColor.rgb+=reflection*pool*vec3(.145,.202,.238);
  }else diffuseColor.rgb*=.95+.07*grit;
`
const ground=`
  float turf=texture2D(grain,q*.00019).r;
  diffuseColor.rgb*=.79+.28*turf+(.2*stains+.18*grit-.16)*fade;
`
const canopy=`
  float speckle=texture2D(grain,q*.009+site.y*.004).r;
  diffuseColor.rgb*=.76+high*.36+speckle*.28+(grit-.5)*.21;
  diffuseColor.rgb+=max(0.,high)*vec3(.029,.031,.003);
`
const ripples=`
  vec2 wind=vec2(season*.012,season*.003);
  float a=texture2D(grain,vec2(q.x*.00091,q.y*.0047)+wind).r;
  float b=texture2D(grain,vec2(q.y*.011,q.x*.002)-wind*.44).r;
  float glint=smoothstep(.72,.91,a*.6+b*.4);
  float facing=pow(1.-abs(normalize(cameraPosition-site).y),2.4);
  diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.31,.59,.66),facing*.54);
  diffuseColor.rgb+=(a-.5)*.065+glint*vec3(.52,.51,.43)*(.52+facing*.48);
`
export function surface(scene,kind){
  const mat=new T.MeshLambertMaterial()
  if(scene.userData.software&&['grass','trees'].includes(kind))return mat
  const effect={road:stone,trees:canopy,water:ripples,grass:ground}[kind]
  mat.customProgramCacheKey=()=>kind+'-street-v1'
  mat.onBeforeCompile=shader=>{
    shader.uniforms.grain={value:noise}
    shader.uniforms.rainLevel=scene.userData.rainLevel
    shader.uniforms.season=scene.userData.season
    shader.vertexShader=top+shader.vertexShader.replace('#include <begin_vertex>',position)
    shader.fragmentShader=top+'uniform sampler2D grain; uniform float rainLevel,season;\n'+
      shader.fragmentShader.replace('#include <color_fragment>',base+effect)
  }
  return mat
}

export function treeCrown(low){
  const model=new T.IcosahedronGeometry(1,low?0:1)
  const p=model.attributes.position,v=new T.Vector3()
  for(let i=0;i<p.count;i++){
    v.fromBufferAttribute(p,i)
    const r=1+.1*Math.sin(v.x*15+v.y*9)*Math.cos(v.z*13+v.y*2)
    p.setXYZ(i,v.x*r,v.y*(r+.06),v.z*r)
  }
  return model
}
