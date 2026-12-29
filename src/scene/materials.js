import * as T from 'three'
import {HDRLoader} from 'three/examples/jsm/loaders/HDRLoader.js'
import asphalt from './materials/asphalt_04_diff.webp'
import normal from './materials/asphalt_04_nor_gl.webp'
import asphaltARM from './materials/asphalt_04_arm.webp'
import asphaltHeight from './materials/asphalt_04_disp.webp'
import pavingNormal from './materials/concrete_pavement_02_nor_gl.webp'
import pavingARM from './materials/concrete_pavement_02_arm.webp'
import worn from './materials/worn_asphalt_diff.webp'
import granite from './materials/granite_tile_04_diff.webp'
import wear from './materials/aerial_asphalt_01_diff.webp'
import paving from './materials/concrete_pavement_02_diff.webp'
import plaster from './materials/concrete_diff.webp'
import bark from './materials/bark_platanus_diff.webp'
import grass from './materials/leafy_grass_diff.webp'
import sky from './materials/wide_street_02_1k.hdr?url'

// Keep the maps local and share one set across all city cells. A missing
// asset must not prevent the street view from starting on a slow connection.
export async function prepareMaterials(scene,renderer,night){
  const data=scene.userData
  data.night=night
  data.maps={}
  data.probe={value:null}
  data.localProbe={value:null}
  data.probeWeight={value:0}
  data.oldProbe={value:null}
  data.probeMix={value:1}
  data.probeCenter={value:new T.Vector3()}
  data.previousCenter={value:new T.Vector3()}
  data.probeAxis={value:new T.Vector3(1,0,0)}
  if(data.software)return
  const loader=new T.TextureLoader()
  const anisotropy=Math.min(8,renderer.capabilities.getMaxAnisotropy())
  const maps={asphalt,normal,wear,worn,granite,paving,plaster,bark,grass,asphaltARM,asphaltHeight,pavingNormal,pavingARM}
  const colorMaps=new Set(['asphalt','wear','worn','granite','paving','plaster','bark','grass'])
  const photos=Object.entries(maps).map(async([name,file])=>{
    const map=await loader.loadAsync(file)
    if(colorMaps.has(name))map.colorSpace=T.SRGBColorSpace
    map.wrapS=map.wrapT=T.RepeatWrapping
    map.anisotropy=anisotropy
    data.maps[name]={value:map}
  })
  const light=new HDRLoader().loadAsync(sky).then(map=>{
    map.wrapS=T.RepeatWrapping
    if(renderer.extensions.has('EXT_color_buffer_float')){
      map.generateMipmaps=true
      map.minFilter=T.LinearMipmapLinearFilter
      const filter=new T.PMREMGenerator(renderer)
      scene.environment=filter.fromEquirectangular(map).texture
      filter.dispose()
    }
    data.probe.value=map
  })
  await Promise.allSettled([...photos,light])
}

// A live radiance cube supplies nearby silhouettes. Keep a prefiltered HDR
// base for very rough reflections, the first frame and low quality devices.
export function environment(shader,data){
  const {probe,sky,night,sun,rainLevel}=data
  Object.assign(shader.uniforms,{probe,skyLight:sky,streetNight:night,sunRay:sun,wetness:rainLevel,
    localStreet:data.localProbe,probeWeight:data.probeWeight,oldStreet:data.oldProbe,
    probeMix:data.probeMix,probeCenter:data.probeCenter,previousCenter:data.previousCenter,probeAxis:data.probeAxis})
  shader.fragmentShader=shader.fragmentShader.replace('#include <common>',`
    #include <common>
    uniform vec3 skyLight,sunRay;
    uniform sampler2D probe;
    uniform samplerCube localStreet,oldStreet;
    uniform vec3 probeCenter,previousCenter,probeAxis;
    uniform float probeMix;
    uniform float probeWeight;
    uniform float streetNight,wetness;
    // Project to the near street canyon. Use the world ray above its roof
    // and beyond the proxy, where parallax correction would bend the sky.
    vec3 projectStreet(vec3 p,vec3 ray,vec3 center){
      vec3 side=vec3(-probeAxis.z,0.,probeAxis.x);
      mat3 basis=mat3(probeAxis,vec3(0.,1.,0.),side);
      vec3 d=ray*basis;
      vec3 at=(p-center)*basis;
      vec3 bounds=mix(vec3(-34.,-1.15,-17.),vec3(34.,24.,17.),step(vec3(0.),d));
      vec3 span=(bounds-at)/mix(min(d,vec3(-.0001)),max(d,vec3(.0001)),step(vec3(0.),d));
      float t=min(min(span.x,span.y),span.z);
      vec3 delta=p-center;
      float weight=(1.-smoothstep(6.,15.,length(delta)))*(1.-smoothstep(.33,.9,ray.y))*smoothstep(.0,.75,t);
      return normalize(ray+weight*delta/max(.35,t));
    }
    vec3 reflectAt(vec3 ray,float blur,vec3 p){
      vec3 env=${probe.value?'textureLod(probe,equirectUv(ray),blur).rgb':'mix(vec3(.04,.05,.06),skyLight,smoothstep(-.1,.58,ray.y))'};
      env=env*1.64/(vec3(1.)+env*.88);
      float horizon=smoothstep(.02,.66,ray.y);
      vec3 clouds=mix(vec3(.76,.84,.9),skyLight,smoothstep(.1,.94,ray.y));
      float day=1.-streetNight;
      vec3 city=mix(env,vec3(dot(env,vec3(.21,.72,.07))),.48*wetness);
      city*=mix(vec3(.047,.076,.124),vec3(1.),day)*(1.-.34*wetness);
      city=mix(city,clouds*(.18+.82*day),horizon*.78);
      if(probeWeight>0.){
        vec3 live=textureLod(localStreet,projectStreet(p,ray,probeCenter),max(.0,blur)).rgb;
        if(probeMix<.999){
          vec3 old=textureLod(oldStreet,projectStreet(p,ray,previousCenter),max(.0,blur)).rgb;
          live=mix(old,live,probeMix);
        }
        city=mix(city,live,probeWeight*(1.-smoothstep(2.,6.,blur)));
      }
      float shine=pow(max(0.,dot(ray,sunRay)),240.);
      return city+vec3(1.,.84,.62)*shine*day*(1.-wetness)*2.15;
    }
    vec3 reflectStreet(vec3 ray,float blur){
      return reflectAt(ray,blur,probeCenter);
    }
  `)
}
