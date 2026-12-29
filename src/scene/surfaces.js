import * as T from 'three'
import {ripples,waterLight} from './lake-water.js'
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
varying float high,centreY;
`
const position=`
  #include <begin_vertex>
  #ifdef USE_INSTANCING
    site=(modelMatrix*instanceMatrix*vec4(transformed,1.)).xyz;
    centreY=instanceMatrix[3].y;
    size=vec2(length(instanceMatrix[0].xyz),length(instanceMatrix[2].xyz));
    road=position.xz*size;
  #else
    site=(modelMatrix*vec4(transformed,1.)).xyz;
    road=site.xz;size=vec2(0.);centreY=site.y;
  #endif
  high=position.y;
`
const base=`
  #include <color_fragment>
  vec2 q=site.xz;
  float grit=texture2D(grain,q*.147).r;
  float stains=texture2D(grain,q*.0032).r;
  float fade=1.-smoothstep(30.,175.,length(cameraPosition.xz-q));
`
const stone=`
  float pool=0.;
  vec2 relief=vec2(0.);
  float aggregate=1.,surfaceRoughness=.83,elevation=.5;
  float materialAO=1.;
  #ifdef PAVEMENT_MAPS
    // Perturb continuous world UVs before sampling *all* PBR channels.
    vec2 warp=vec2(stains,texture2D(grain,q*.0015).r)-.5;
    vec2 stoneUV=(vec2(q.x,-q.y)+warp*.144)/3.06;
    aggregate=texture2D(aggregateMap,stoneUV).g*4.84;
    relief=(texture2D(slopeMap,stoneUV).rg-.5)*1.9;
    relief*=fade;
    #ifdef ROAD_RELIEF
      vec3 arm=texture2D(aggregateARM,stoneUV).rgb;
      materialAO=arm.r;
      surfaceRoughness=clamp(arm.g,.59,.96);
      elevation=texture2D(heightField,stoneUV).r;
    #endif
  #endif
  float rough=texture2D(grain,q*.036).r;
  float facing=1.-abs(normalize(cameraPosition-site).y);
  bool vehicleLane=centreY>.02&&centreY<.115;
  bool cycleLane=size.y>2.8&&size.y<3.&&centreY>.115;
  if(centreY<.01||site.y>.2||centreY>.15){
    #ifdef PAVEMENT_MAPS
      vec2 grid=road/2.7;
      vec3 slab=texture2D(paverMap,grid).rgb;
      vec2 joint=abs(fract(grid*6.)-.5);
      float gap=smoothstep(.458,.5,max(joint.x,joint.y));
      diffuseColor.rgb*=mix(vec3(1.),slab*vec3(2.65,3.1,3.72),.87);
      diffuseColor.rgb*=(1.-.25*gap*fade)*(1.-.22*rainLevel);
      #ifdef ROAD_RELIEF
        vec2 tileSlope=(texture2D(paverSlope,grid).rg-.5);
        relief=tileSlope*fade;
        vec3 tileARM=texture2D(paverARM,grid).rgb;
        materialAO=tileARM.r;
        surfaceRoughness=tileARM.g;
      #endif
      #ifdef WORN_ROAD
        if(size.y<.25){
          vec3 granite=texture2D(kerbMap,road*.54).rgb;
          float seam=smoothstep(.483,.499,abs(fract(road.x*.985)-.5));
          diffuseColor.rgb=mix(diffuseColor.rgb,granite*.99,.69)*(1.-seam*.55*fade);
        }
      #endif
      pool=rainLevel*(.07+.14*stains);
    #else
    vec2 grid=road*vec2(1.45,2.9);
    grid.x+=.5*mod(floor(grid.y),2.);
    vec2 p=abs(fract(grid)-.5);
    vec2 edge=smoothstep(vec2(.46)-fwidth(grid)*.34,vec2(.5)+fwidth(grid)*.34,p);
    float tint=texture2D(grain,(floor(grid)+.5)/256.).r;
    diffuseColor.rgb*=.81+.27*tint+.094*grit-.36*max(edge.x,edge.y)*fade+.085*stains;
    #endif
  }else if(vehicleLane||cycleLane){
    float path=abs(mod(abs(road.y)-.15+.12*(stains-.5),3.5)-1.75);
    float approach=smoothstep(11.,27.,size.x*.5-abs(road.x))*step(20.,size.y);
    float tyre=(1.-smoothstep(.07,.49,abs(path-.79)))*approach;
    float seam=smoothstep(.045,.16,abs(path-1.69));
    float streak=mix(stains,texture2D(grain,road*vec2(.0007,.012)).r,approach);
    // Depressions collect a continuous film first. Deep water covers the
    // high-frequency aggregate and yields a much sharper reflection.
    float basin=texture2D(grain,q*.00089).r;
    float rut=texture2D(grain,road*vec2(.0017,.0069)).r;
    float level=.38*basin+.21*stains+.25*(1.-elevation)+.16*mix(basin,rut,approach)+.045*tyre;
    float puddle=smoothstep(.49,.686,level);
    pool=rainLevel*(.083+.84*puddle)*(.78+.22*rainLevel);
    float wear=.44*(streak-.5)+.25*(stains-.5)+.18*(grit-.5)+.19*(rough-.5);
    #ifdef PAVEMENT_MAPS
      // Macro wear is world-locked, so there is no seam at a junction.
      vec2 crackUV=q/26.+.006*vec2(stains,basin);
      float cracks=mix(texture2D(wearMap,crackUV).g,
        texture2D(wearMap,vec2(-q.y,q.x)*.018).g,smoothstep(.2,.8,basin)*.59);
      float patches=texture2D(grain,q*.00037).r;
      float scar=mix(1.,clamp(cracks*7.4,.18,2.15),.4+.45*patches);
      float gritMix=mix(1.,clamp(aggregate,.28,2.6),.72);
      diffuseColor.rgb*=scar*gritMix;
      #ifdef WORN_ROAD
        float oldMix=smoothstep(.28,.73,patches+.18*(1.-elevation));
        float erosion=texture2D(wornMap,mat2(.8,.6,-.6,.8)*q*.46).g;
        float speck=texture2D(aggregateMap,q*1.44).r;
        vec3 chips=vec3(1.035,.995,.938)*clamp(erosion*14.2,.35,3.6);
        diffuseColor.rgb*=mix(vec3(1.),chips,(.18+.44*oldMix)*fade);
        diffuseColor.rgb*=mix(1.,clamp(speck*4.74,.39,2.53),.37*fade);
        relief+=(vec2(erosion,speck)-vec2(.07,.21))*.19*fade;
        surfaceRoughness=clamp(surfaceRoughness+.055*oldMix-.12*tyre,.44,.95);
      #endif
      pool*=clamp(1.12-(aggregate-1.)*.28,.53,1.);
      vec2 patchUV=(road+vec2(size.x*.5+size.x*.31,1.231))*vec2(.077,.295);
      vec2 cut=abs(fract(patchUV)-.5);
      float seed=texture2D(grain,(floor(patchUV)+.5)/256.).r;
      float gap=max(cut.x-.157,cut.y-.275)+.026*(stains-.5)+.009*(rough-.5);
      float repair=step(.73,seed)*approach*fade;
      float tar=(1.-smoothstep(.0,.024,abs(gap)))*repair;
      diffuseColor.rgb*=1.-repair*(1.-smoothstep(-.009,.006,gap))*.29-tar*.42;
      surfaceRoughness-=tar*.18;
    #endif
    float gutter=smoothstep(.44,1.45,abs(road.y))*(1.-step(3.,size.y));
    diffuseColor.rgb*=.99+(wear-.31*tyre+.04*seam*approach-.35*gutter)*fade-.35*pool-.11*rainLevel;
  }else{
    float outline=min(size.y*.5-abs(road.y),size.x*.5-abs(road.x));
    float abrasion=1.-smoothstep(.0,.031,outline);
    float chip=smoothstep(.44,.87,grit*.67+rough*.33+.18*abrasion);
    float flake=1.-smoothstep(.43,.83,aggregate);
    float wear=(.63*chip+.53*flake+.18*stains+.13*abrasion)*fade;
    if(wear>.89)discard;
    diffuseColor.rgb=mix(diffuseColor.rgb*.83,vec3(.091,.095,.102),clamp(wear,0.,1.))*(1.-.24*rainLevel);
    pool=.28*rainLevel;
    relief*=.61;
  }
  diffuseColor.rgb*=mix(1.,materialAO,.76);
  if(vehicleLane||cycleLane)diffuseColor.rgb*=.68;
  surfaceRoughness=mix(surfaceRoughness,.115,pool*.91);
  if(raining>.0){
    float age=fract(season*1.86+texture2D(grain,(floor(q*2.7)+.5)/256.).r);
    float ring=abs(length(fract(q*2.7)-.5)-age*.52);
    float impact=(1.-smoothstep(.01,.057,ring))*(1.-age)*pool*fade;
    relief+=(fract(q*2.7)-.5)*impact*.31;
  }

`
const microNormal=`
  #include <normal_fragment_maps>
  if(high>.49){
    vec3 slope=vec3(relief.x,0.,-relief.y);
    normal=normalize(normal+mat3(viewMatrix)*slope*(.81-.59*pool));
  }
`
const mirrorUV=`
  vec3 planar(vec3 point,vec2 distortion,float lod,vec3 fallback){
    vec4 p=projector*vec4(point,1.);
    vec2 uv=p.xy/max(.001,p.w)*.5+.5+distortion;
    vec2 edge=min(uv,1.-uv);
    float mask=smoothstep(.001,.046,min(edge.x,edge.y))*step(.01,p.w);
    return mix(fallback,textureLod(reflection,clamp(uv,.002,.998),lod).rgb,mask);
  }
`
const wetRoad=`
  if(pool>.0&&high>.49){
    vec3 reflected=haze*.53;
    if(plane>.0){
      vec2 streak=vec2((grit-.5)*.012,(rough-.5)*.054+(grit-.5)*.032)*fade;
      vec2 ripples=(streak+relief*.066)*(1.-.63*pool);
      ripples+=vec2(.007,.026)*(texture2D(grain,q*.005).rr-.5)*fade*(1.-pool);
      float blur=.48+4.35*surfaceRoughness;
      reflected=planar(site,ripples,blur,reflected);
    }
    // Do not extinguish direct headlights and the specular BRDF under water.
    float f=pow(facing,3.8);
    outgoingLight=mix(outgoingLight,reflected,min(.8,pool*(.11+.92*f)))+
      reflectedLight.directSpecular*pool*.33;
  }
`
const ground=`
  float turf=texture2D(grain,q*.00045).r;
  #ifdef GRASS_MAP
    vec3 blades=texture2D(lawnMap,q*.245).rgb;
    diffuseColor.rgb=mix(diffuseColor.rgb,blades*vec3(.56,.97,.62),.51);
  #endif
  diffuseColor.rgb*=.72+.46*turf+(.32*stains+.14*grit-.21)*fade;
`
export function surface(scene,kind){
  const mat=kind==='road'&&!scene.userData.software?new T.MeshStandardMaterial():new T.MeshLambertMaterial()
  if(kind==='road')mat.userData.pavement=true
  if(scene.userData.software&&kind==='grass')return mat
  const {maps}=scene.userData
  if(kind==='road'&&maps.asphalt&&maps.normal&&maps.paving&&maps.wear)mat.defines.PAVEMENT_MAPS=1
  if(kind==='road'&&maps.asphaltARM&&maps.asphaltHeight&&maps.pavingNormal&&maps.pavingARM)mat.defines.ROAD_RELIEF=1
  if(kind==='road'&&maps.granite&&maps.worn)mat.defines.WORN_ROAD=1
  if(kind==='grass'&&maps.grass)mat.defines={GRASS_MAP:1}
  const effect={road:stone,water:ripples,grass:ground}[kind]
  const finish={road:wetRoad,water:waterLight}[kind]||''
  mat.customProgramCacheKey=()=>kind+'-street-v2'
  mat.onBeforeCompile=shader=>{
    const {rainLevel,season,reflection,projector,plane,sky,sun}=scene.userData
    Object.assign(shader.uniforms,{grain:{value:noise},rainLevel,season,reflection,projector,plane,
      haze:{value:scene.fog.color},zenith:sky,solar:sun})
    if(kind==='road'){
      shader.uniforms.rainLevel=scene.userData.surfaceWater
      shader.uniforms.raining=rainLevel
      Object.assign(shader.uniforms,{wornMap:maps.worn,kerbMap:maps.granite,aggregateMap:maps.asphalt,slopeMap:maps.normal,wearMap:maps.wear,paverMap:maps.paving,
        aggregateARM:maps.asphaltARM,heightField:maps.asphaltHeight,paverSlope:maps.pavingNormal,paverARM:maps.pavingARM})
      shader.fragmentShader='uniform float raining; uniform sampler2D wornMap,kerbMap,aggregateMap,slopeMap,wearMap,paverMap,aggregateARM,heightField,paverSlope,paverARM;\n'+
        shader.fragmentShader.replace('#include <normal_fragment_maps>',microNormal)
          .replace('#include <roughnessmap_fragment>','float roughnessFactor=surfaceRoughness;')
    }
    if(kind==='water'){
      shader.uniforms.shoreDepth=scene.userData.shoreDepth
      shader.uniforms.sunPower=scene.userData.sunPower
      shader.fragmentShader='uniform sampler2D shoreDepth; uniform float sunPower;\n'+shader.fragmentShader
    }
    if(kind==='grass'){
      shader.uniforms.lawnMap=maps.grass
      shader.fragmentShader='uniform sampler2D lawnMap;\n'+shader.fragmentShader
    }
    shader.uniforms.streetNight=scene.userData.night
    shader.vertexShader=top+shader.vertexShader.replace('#include <begin_vertex>',position)
    shader.fragmentShader=top+`uniform sampler2D grain,reflection; uniform float rainLevel,season,plane,streetNight;
      uniform mat4 projector; uniform vec3 haze,zenith,solar;\n`+mirrorUV+
      shader.fragmentShader.replace('#include <color_fragment>',base+effect)
        .replace('#include <opaque_fragment>',finish+'\n#include <opaque_fragment>')
  }
  return mat
}
