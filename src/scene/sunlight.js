import * as T from 'three'
import {tiers} from './quality.js'

// A pair of nested, world-aligned orthographic maps. Blend by the projected
// footprint, so a rear-view probe or a mirror can use the SAME shadows. The
// second light only holds depth, never an extra copy of the sun's energy.
const lights=T.ShaderChunk.lights_fragment_begin
const cascades=lights.slice(0,lights.indexOf('#if ( NUM_DIR_LIGHTS'))+`
  #if ( NUM_DIR_LIGHTS > 0 ) && defined( RE_Direct )
    getDirectionalLightInfo( directionalLights[0], directLight );
    #if defined( USE_SHADOWMAP ) && NUM_DIR_LIGHT_SHADOWS > 0
      if(receiveShadow && directLight.visible){
        vec2 edge=abs(vDirectionalShadowCoord[0].xy-.5);
        float fade=smoothstep(.397,.498,max(edge.x,edge.y));
        float nearVisibility=1.,farVisibility=1.;
        if(fade<1.){
          DirectionalLightShadow a=directionalLightShadows[0];
          nearVisibility=getShadow(directionalShadowMap[0],a.shadowMapSize,a.shadowIntensity,
            a.shadowBias,a.shadowRadius,vDirectionalShadowCoord[0]);
        }
        #if NUM_DIR_LIGHT_SHADOWS > 1
          if(fade>0.){
            DirectionalLightShadow b=directionalLightShadows[1];
            vec2 outer=abs(vDirectionalShadowCoord[1].xy-.5);
            farVisibility=getShadow(directionalShadowMap[1],b.shadowMapSize,b.shadowIntensity,
              b.shadowBias,b.shadowRadius,vDirectionalShadowCoord[1]);
            farVisibility=mix(farVisibility,1.,smoothstep(.38,.5,max(outer.x,outer.y)));
          }
        #endif
        directLight.color*=mix(nearVisibility,farVisibility,fade);
      }
    #endif
    RE_Direct(directLight,geometryPosition,geometryNormal,geometryViewDir,geometryClearcoatNormal,material,reflectedLight);
  #endif
`+lights.slice(lights.indexOf('#if ( NUM_RECT_AREA_LIGHTS'))

function receivers(scene){
  const seen=new Set()
  function install(o){
    const m=o.material
    if(!m||seen.has(m)||!(m.isMeshLambertMaterial||m.isMeshPhongMaterial||m.isMeshStandardMaterial))return
    seen.add(m)
    const prepare=m.onBeforeCompile,key=m.customProgramCacheKey()
    m.customProgramCacheKey=()=>key+'-sun'
    m.onBeforeCompile=function(shader,renderer){
      prepare.call(this,shader,renderer)
      shader.fragmentShader=shader.fragmentShader.replace('#include <lights_fragment_begin>',cascades)
    }
  }
  scene.traverse(install)
  scene.userData.cells.forEach(install)
}

export function sunlight(scene,renderer){
  const {software,quality,sun}=scene.userData
  const fill=new T.HemisphereLight(0xc2dcff,0xe1c4a8)
  const main=new T.DirectionalLight(),outer=new T.DirectionalLight(0xffffff,0)
  scene.add(fill,main,main.target,outer,outer.target)
  scene.userData.sunDepth=outer.shadow
  renderer.shadowMap.enabled=!software
  renderer.shadowMap.type=T.PCFSoftShadowMap
  if(!software)receivers(scene)
  const center=new T.Vector3(),right=new T.Vector3(),up=new T.Vector3()
  const maps=[main,outer].map((light,i)=>{
    const shadow=light.shadow
    shadow.autoUpdate=false
    let last=-Infinity,width=0
    return (x,z,t,index,tour,night)=>{
      const sizes=tiers[index].shadows
      const pixels=sizes[i]
      light.castShadow=!!pixels&&!software
      const radius=tour?(i?446:130):i?182:sizes.length===1?82:38
      const moved=(light.target.position.x-x)**2+(light.target.position.z-z)**2
      const changed=width!==radius||pixels!==shadow.mapSize.x
      const delay=i?(index===3?.1:.22):index===3?0:index===2?.031:.067
      if(!changed&&moved<16&&t>=last&&t-last<delay)return
      if(!pixels||software){
        light.target.position.set(x,0,z)
        light.position.copy(sun.value).multiplyScalar(650).add(light.target.position)
        return
      }
      if(changed){
        width=radius
        if(shadow.map&&shadow.map.width!==pixels){shadow.map.dispose();shadow.map=null}
        shadow.mapSize.setScalar(pixels)
        Object.assign(shadow.camera,{left:-radius,right:radius,top:radius,bottom:-radius,near:1,far:1400})
        shadow.camera.updateProjectionMatrix()
        const step=2*radius/pixels
        shadow.normalBias=Math.min(.23,.009+step*.65)
        shadow.bias=-.000003-step*.00013
      }
      last=t
      // Snap in the light's basis, never to an arbitrary world-space metre.
      center.set(x,tour?38:3,z)
      right.set(sun.value.z,0,-sun.value.x).normalize()
      up.crossVectors(sun.value,right)
      const size=2*radius/pixels
      for(const axis of [right,up]){
        const offset=center.dot(axis)
        center.addScaledVector(axis,Math.round(offset/size)*size-offset)
      }
      light.target.position.copy(center)
      light.position.copy(center).addScaledVector(sun.value,650)
      shadow.needsUpdate=changed||night<.995||!shadow.map
    }
  })
  const tint=new T.Color(),earth=new T.Color()
  return (anchor,t,tour,night,evening,weather)=>{
    const gray=weather!=='晴'
    const rain=weather==='雨'
    const index=quality.value
    fill.color.set(gray?0xd5e4ff:0xc6dfff).lerp(tint.set(0xffe4d6),evening*.45).lerp(tint.set(0x93b7ff),night)
    fill.groundColor.set(gray?0xa7998d:0xd6b496).lerp(earth.set(0x837a8e),night)
    fill.intensity=(gray?1.93:1.23)*(1.-night*.79)
    main.intensity=(gray?rain?.4:.95:5.15-1.42*evening)*(1.-night)
    main.color.set(gray?0xf3f8ff:0xfff1d8).lerp(tint.set(0xff9046),evening)
    scene.environmentIntensity=(gray?.34:.46)*(1.-night*.92)
    for(const update of maps)update(anchor.x,anchor.y,t,index,tour,night)
  }
}
