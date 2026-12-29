import * as T from 'three'
import {HDRLoader} from 'three/examples/jsm/loaders/HDRLoader.js'
import asphalt from './materials/asphalt_04_diff.webp'
import normal from './materials/asphalt_04_nor_gl.webp'
import asphaltARM from './materials/asphalt_04_arm.webp'
import asphaltHeight from './materials/asphalt_04_disp.webp'
import pavingNormal from './materials/concrete_pavement_02_nor_gl.webp'
import pavingARM from './materials/concrete_pavement_02_arm.webp'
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
  if(data.software)return
  const loader=new T.TextureLoader()
  const anisotropy=Math.min(8,renderer.capabilities.getMaxAnisotropy())
  const maps={asphalt,normal,wear,paving,plaster,bark,grass,asphaltARM,asphaltHeight,pavingNormal,pavingARM}
  const colorMaps=new Set(['asphalt','wear','paving','plaster','bark','grass'])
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
    localStreet:data.localProbe,probeWeight:data.probeWeight})
  shader.fragmentShader=shader.fragmentShader.replace('#include <common>',`
    #include <common>
    uniform vec3 skyLight,sunRay;
    uniform sampler2D probe;
    uniform samplerCube localStreet;
    uniform float probeWeight;
    uniform float streetNight,wetness;
    vec3 reflectStreet(vec3 ray,float blur){
      vec3 env=${probe.value?'textureLod(probe,equirectUv(ray),blur).rgb':'mix(vec3(.04,.05,.06),skyLight,smoothstep(-.1,.58,ray.y))'};
      env=env*1.64/(vec3(1.)+env*.88);
      float horizon=smoothstep(.02,.66,ray.y);
      vec3 clouds=mix(vec3(.76,.84,.9),skyLight,smoothstep(.1,.94,ray.y));
      float day=1.-streetNight;
      vec3 city=mix(env,vec3(dot(env,vec3(.21,.72,.07))),.48*wetness);
      city*=mix(vec3(.047,.076,.124),vec3(1.),day)*(1.-.34*wetness);
      city=mix(city,clouds*(.18+.82*day),horizon*.78);
      if(probeWeight>0.){
        vec3 live=textureLod(localStreet,ray,max(.0,blur)).rgb;
        city=mix(city,live,probeWeight*(1.-smoothstep(2.,6.,blur)));
      }
      float shine=pow(max(0.,dot(ray,sunRay)),240.);
      return city+vec3(1.,.84,.62)*shine*day*(1.-wetness)*2.15;
    }
  `)
}
