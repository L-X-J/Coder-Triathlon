import * as T from 'three'
import {environment} from './materials.js'

// Surface factors share a normalised RGBA8 attribute, packed by
// artwork/vehicles.mjs. A single draw can include rubber, aluminium,
// lacquer, the brake circuit and headlamp projectors.
export function coachwork(data,color,part,braking){
  const glass=part==='glass',body=part==='body',bike=part==='courier'
  const material=body?new T.MeshPhysicalMaterial({clearcoat:.94,clearcoatRoughness:.086}):new T.MeshStandardMaterial()
  material.side=T.DoubleSide
  material.vertexColors=true
  if(glass){
    material.transparent=true
    material.depthWrite=false
    material.forceSinglePass=true
  }
  const maps=data.garage
  if(bike){
    material.map=maps.courier
    material.normalMap=maps.courierNormal||null
    material.roughnessMap=maps.courierRough||null
    material.normalScale.setScalar(.64)
  }
  if(part==='wheel'&&maps.tyre){
    material.normalMap=maps.tyre
    material.normalScale.setScalar(1.18)
  }
  material.customProgramCacheKey=()=> 'tevy-'+part
  material.onBeforeCompile=shader=>{
    environment(shader,data)
    shader.uniforms.carPaint={value:new T.Color(color)}
    shader.uniforms.stopLight=braking
    shader.vertexShader='varying vec3 panelPosition; attribute vec4 _surface; varying vec4 finishFactors;\n'+
      shader.vertexShader.replace('#include <begin_vertex>',`
        #include <begin_vertex>
        finishFactors=_surface; panelPosition=position*3.;
      `)
    // Tags are constant across a triangle. Keep the original UV atlas only
    // on the scooter and tyre skins, never on the discs, chrome or lamps.
    shader.fragmentShader=`varying vec3 panelPosition; varying vec4 finishFactors;
      uniform vec3 carPaint;
      uniform float stopLight;
    `+shader.fragmentShader
      .replace('#include <map_fragment>',`
        int layer=int(floor(finishFactors.z*255.+.5));
        bool coated=layer==1;
        #ifdef USE_MAP
          if(layer==10){
            #include <map_fragment>
            float dye=smoothstep(.03,.2,diffuseColor.r-diffuseColor.g*1.6);
            diffuseColor.rgb=mix(diffuseColor.rgb,carPaint*min(1.,diffuseColor.r*2.5),dye);
          }
        #endif`)
      .replace('#include <color_fragment>',`
        #include <color_fragment>
        if(coated)diffuseColor.rgb=carPaint;
        if(layer==7)diffuseColor.rgb=vec3(.009,.022,.029);
        if(layer==5)diffuseColor.rgb*=.41;
        diffuseColor.rgb*=finishFactors.w;
      `)
      .replace('#include <roughnessmap_fragment>',`
        #include <roughnessmap_fragment>
        roughnessFactor=layer==10?max(.16,roughnessFactor):finishFactors.x;
        if(coated)roughnessFactor=mix(.255,.16,wetness);
      `)
      .replace('#include <metalnessmap_fragment>',`
        float metalnessFactor=coated?.61:finishFactors.y;
      `)
      .replace('#include <normal_fragment_maps>',`
        if(layer==5||layer==10){
          #include <normal_fragment_maps>
        }
      `)
      .replace('#include <lights_physical_fragment>',`
        #include <lights_physical_fragment>
        #ifdef USE_CLEARCOAT
          material.clearcoat*=coated?1.:.0;
        #endif
      `)
      .replace('#include <emissivemap_fragment>',part==='parked'?'':`
        float head=max(streetNight,wetness*.45);
        if(layer==2)totalEmissiveRadiance+=vec3(.8,.94,1.)*(.15+head*6.);
        if(layer==3)totalEmissiveRadiance+=vec3(.87,.96,1.)*(1.35+head*2.8);
        if(layer==4)totalEmissiveRadiance+=vec3(1.,.017,.008)*(.46+streetNight*.54+stopLight*4.8);
      `)
      .replace('#include <opaque_fragment>',`
        if(coated||layer==6||layer==7||layer==8||layer==9){
          vec3 eye=normalize(vViewPosition);
          vec3 ray=inverseTransformDirection(reflect(-eye,normal),viewMatrix);
          float fresnel=pow(1.-saturate(dot(eye,normal)),5.);
          vec3 reflected=reflectStreet(ray,coated?.92:.31);
          if(coated){
            vec3 pigment=mix(vec3(1.),carPaint,.62);
            outgoingLight+=reflected*pigment*(.088+.59*fresnel+.034*wetness)*finishFactors.w;
          }else if(layer==6){
            outgoingLight=reflected*.88;
          }else if(layer==7){
            vec3 tint=vec3(.52,.67,.78);
            outgoingLight=mix(vec3(.005,.014,.021),tint*reflected,.43+.54*fresnel);
            diffuseColor.a=.37+fresnel*.61;
            if(panelPosition.x<-.87&&abs(panelPosition.z)<.61){
              float heating=(panelPosition.x+.047*panelPosition.z*panelPosition.z)*19.;
              float wires=(1.-smoothstep(.015,.064,abs(fract(heating)-.5)))*(1.-smoothstep(.15,.45,fwidth(heating)));
              outgoingLight*=1.-wires*.35;
              diffuseColor.a+=.13*wires;
            }
          }else{
            outgoingLight=mix(diffuseColor.rgb*.38,reflected,.22+.63*fresnel);
            diffuseColor.a=(layer==9?.39:.19)+fresnel*.55;
          }
        }
        #include <opaque_fragment>
      `)
  }
  return material
}
