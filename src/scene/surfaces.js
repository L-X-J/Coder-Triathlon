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
    vec2 stoneUV=vec2(q.x,-q.y)/4.04;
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
  if(site.y>.2||site.y<.01){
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
      pool=rainLevel*(.07+.14*stains);
    #else
    vec2 grid=road*vec2(1.45,2.9);
    grid.x+=.5*mod(floor(grid.y),2.);
    vec2 p=abs(fract(grid)-.5);
    vec2 edge=smoothstep(vec2(.46)-fwidth(grid)*.34,vec2(.5)+fwidth(grid)*.34,p);
    float tint=texture2D(grain,(floor(grid)+.5)/256.).r;
    diffuseColor.rgb*=.81+.27*tint+.094*grit-.36*max(edge.x,edge.y)*fade+.085*stains;
    #endif
  }else if(site.y<.142&&size.y>2.8){
    float path=abs(mod(abs(road.y)-.15+.12*(stains-.5),3.5)-1.75);
    float tyre=(1.-smoothstep(.07,.48,abs(path-.79)))*step(20.,size.y);
    float seam=smoothstep(.045,.16,abs(path-1.69));
    float streak=texture2D(grain,road*vec2(.0007,.012)).r;
    // Depressions collect a continuous film first. Deep water covers the
    // high-frequency aggregate and yields a much sharper reflection.
    float basin=texture2D(grain,road*vec2(.00079,.0022)).r;
    float level=.45*basin+.31*stains+.24*(1.-elevation)-.094*tyre;
    pool=rainLevel*(.13+.87*smoothstep(.285,.665,level));
    float wear=.44*(streak-.5)+.25*(stains-.5)+.18*(grit-.5)+.19*(rough-.5);
    #ifdef PAVEMENT_MAPS
      // Macro wear is world-locked, so there is no seam at a junction.
      vec2 crackUV=q/26.+.006*vec2(stains,basin);
      float cracks=mix(texture2D(wearMap,crackUV).g,
        texture2D(wearMap,vec2(-q.y,q.x)*.018).g,smoothstep(.2,.8,basin)*.59);
      float patches=texture2D(grain,road*vec2(.00033,.0019)).r;
      float scar=mix(1.,clamp(cracks*7.4,.18,2.15),.4+.45*patches);
      float gritMix=mix(1.,clamp(aggregate,.28,2.6),.72);
      diffuseColor.rgb*=scar*gritMix;
      pool*=clamp(1.12-(aggregate-1.)*.28,.53,1.);
      vec2 patchUV=road*vec2(.061,.22);
      vec2 cut=abs(fract(patchUV)-.5);
      float seed=texture2D(grain,(floor(patchUV)+.5)/256.).r;
      float gap=max(cut.x-.157,cut.y-.275)+.026*(stains-.5)+.009*(rough-.5);
      float repair=step(.82,seed)*step(19.,size.y)*fade;
      float tar=(1.-smoothstep(.0,.024,abs(gap)))*repair;
      diffuseColor.rgb*=1.-repair*(1.-smoothstep(-.009,.006,gap))*.19-tar*.24;
      surfaceRoughness-=tar*.18;
    #endif
    float gutter=smoothstep(1.12,1.45,abs(road.y))*(1.-step(3.,size.y));
    diffuseColor.rgb*=.99+(wear-.23*tyre+.04*seam-.23*gutter)*fade-.43*pool;
  }else{
    float chip=smoothstep(.41,.88,grit*.7+rough*.3);
    float flake=1.-smoothstep(.43,.83,aggregate);
    float wear=(.4*chip+.65*flake+.17*stains)*fade;
    diffuseColor.rgb=mix(diffuseColor.rgb*.83,vec3(.091,.095,.102),clamp(wear,0.,1.))*(1.-.24*rainLevel);
    pool=.28*rainLevel;
    relief*=.61;
  }
  diffuseColor.rgb*=mix(1.,materialAO,.76);
  if(site.y<.142&&size.y>2.8)diffuseColor.rgb*=.77;
  surfaceRoughness=mix(surfaceRoughness,.095,pool*.96);

`
const microNormal=`
  #include <normal_fragment_maps>
  if(high>.49){
    vec3 slope=vec3(relief.x,0.,-relief.y);
    normal=normalize(normal+mat3(viewMatrix)*slope*(.67-.57*pool));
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
      vec2 ripples=(streak+relief*.057)*(1.-.73*pool);
      reflected=planar(site,ripples,.24+3.5*surfaceRoughness,reflected);
    }
    // Do not extinguish direct headlights and the specular BRDF under water.
    float f=pow(facing,2.65);
    outgoingLight=mix(outgoingLight,reflected,min(.84,pool*(.16+.78*f)))+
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
const ripples=`
  vec2 wind=vec2(season*.009,season*.0035);
  vec2 fetch=mat2(.875,.484,-.484,.875)*q;
  float a=texture2D(grain,fetch*vec2(.0016,.0108)+wind).r;
  float b=texture2D(grain,vec2(fetch.y*.016,fetch.x*.0037)-wind*.56).r;
  float swell=texture2D(grain,q*.00066+wind*.28).r;
  vec2 chop=vec2(sin(dot(q,vec2(.39,.69))+season*1.04+swell*5.7),
                 sin(dot(q,vec2(-.93,.16))-season*1.41+swell*7.6));
  vec3 wave=normalize(vec3(.18*(b-.5)+chop.x*.029,1.,.23*(a-.5)+chop.y*.028));
  vec3 eye=normalize(cameraPosition-site);
  float fresnel=pow(1.-clamp(dot(wave,eye),0.,1.),4.1);
  // A blurred hydrography mask estimates shallows. Trace the refracted
  // direction into a sediment layer, then apply coloured extinction.
  float bay=texture2D(shoreDepth,(q+vec2(0.,1700.))/vec2(14500.,17500.)).a;
  float depth=.24+4.2*smoothstep(.46,.997,bay);
  vec3 ray=refract(-eye,wave,1./1.333);
  vec2 bed=q+ray.xz*depth/max(.1,-ray.y);
  float silt=texture2D(grain,bed*.039).r;
  vec3 shallow=vec3(.285,.31,.185)*(.61+.65*silt);
  vec3 extinction=exp(-vec3(.94,.47,.42)*depth);
  diffuseColor.rgb=mix(vec3(.016,.084,.082),shallow,extinction)*(.85+.25*a);
`
const waterLight=`
  vec3 reflected=mix(haze,zenith,clamp(eye.y,0.,1.));
  if(plane<-.5&&plane>-1.5){
    vec2 bend=wave.xz*vec2(.075,.208);
    reflected=planar(site,bend,.38+.81*stains,reflected);
  }
  float shine=max(0.,dot(reflect(-eye,wave),solar));
  vec3 glint=vec3(1.,.8,.51)*(pow(shine,740.)*4.2+pow(shine,80.)*.11)*sunPower;
  outgoingLight=mix(outgoingLight,reflected,.21+.72*fresnel)+glint;
`
export function surface(scene,kind){
  const mat=kind==='road'&&!scene.userData.software?new T.MeshStandardMaterial():new T.MeshLambertMaterial()
  if(kind==='road')mat.userData.pavement=true
  if(scene.userData.software&&kind==='grass')return mat
  const {maps}=scene.userData
  if(kind==='road'&&maps.asphalt&&maps.normal&&maps.paving&&maps.wear)mat.defines.PAVEMENT_MAPS=1
  if(kind==='road'&&maps.asphaltARM&&maps.asphaltHeight&&maps.pavingNormal&&maps.pavingARM)mat.defines.ROAD_RELIEF=1
  if(kind==='grass'&&maps.grass)mat.defines={GRASS_MAP:1}
  const effect={road:stone,water:ripples,grass:ground}[kind]
  const finish={road:wetRoad,water:waterLight}[kind]||''
  mat.customProgramCacheKey=()=>kind+'-street-v2'
  mat.onBeforeCompile=shader=>{
    const {rainLevel,season,reflection,projector,plane,sky,sun}=scene.userData
    Object.assign(shader.uniforms,{grain:{value:noise},rainLevel,season,reflection,projector,plane,
      haze:{value:scene.fog.color},zenith:sky,solar:sun})
    if(kind==='road'){
      Object.assign(shader.uniforms,{aggregateMap:maps.asphalt,slopeMap:maps.normal,wearMap:maps.wear,paverMap:maps.paving,
        aggregateARM:maps.asphaltARM,heightField:maps.asphaltHeight,paverSlope:maps.pavingNormal,paverARM:maps.pavingARM})
      shader.fragmentShader='uniform sampler2D aggregateMap,slopeMap,wearMap,paverMap,aggregateARM,heightField,paverSlope,paverARM;\n'+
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
