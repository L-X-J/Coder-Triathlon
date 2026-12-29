import * as T from 'three'
import {sidewall} from './vehicle-details.js'
import {noise} from './surfaces.js'
import {trace} from './screen-reflections.js'
import {environment} from './materials.js'

// Surface factors share a normalised RGBA8 attribute, packed by
// artwork/vehicles.mjs. A single draw can include rubber, aluminium,
// lacquer, the brake circuit and headlamp projectors.
export function coachwork(data,color,part,braking,radius=.334){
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
  if(part==='wheel')material.defines.TYRE_MARKS=1
  if(glass||body)material.defines.PANEL_FINISH=1
  material.customProgramCacheKey=()=> 'tevy-'+part
  material.onBeforeCompile=shader=>{
    environment(shader,data)
    const glossy=data.ssr&&(body||glass)
    if(glossy){
      Object.assign(shader.uniforms,data.ssr)
      shader.fragmentShader=trace+'\n'+shader.fragmentShader
    }
    shader.uniforms.carPaint={value:new T.Color(color)}
    shader.uniforms.stopLight=braking
    shader.uniforms.speckles={value:noise}
    if(part==='wheel'){
      shader.uniforms.lettering={value:sidewall()}
      shader.uniforms.radius={value:radius}
    }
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
      uniform sampler2D speckles;
      #ifdef TYRE_MARKS
        uniform sampler2D lettering;
        uniform float radius;
      #endif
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
        float dirt=0.,fleck=0.,drop=0.;
        vec2 bead=vec2(0.);
        if(coated)diffuseColor.rgb=carPaint;
        if(layer==7)diffuseColor.rgb=vec3(.009,.022,.029);
        if(layer==5)diffuseColor.rgb*=.56;
        #ifdef TYRE_MARKS
          if(layer==5){
            float section=length(panelPosition.xy)/radius;
            float angle=atan(-sign(panelPosition.z)*panelPosition.x,panelPosition.y)/6.283185;
            float stamp=texture2D(lettering,vec2(angle,(section-.725)*5.3)).r;
            float mark=smoothstep(.717,.749,section)*(1.-smoothstep(.898,.925,section));
            diffuseColor.rgb*=1.+mark*(stamp-.2)*1.85;
          }
        #endif
        #ifdef PANEL_FINISH
          vec2 panel=panelPosition.xz+panelPosition.y*vec2(.48,1.21);
          float footprint=length(fwidth(panel));
          float nearPanel=1.-smoothstep(.001,.009,footprint);
          if(coated||layer==7){
            float salt=texture2D(speckles,panel*1.84).r;
            float film=texture2D(speckles,panel*.054).r;
            float micro=texture2D(speckles,panel*vec2(.078,3.46)).r;
            float scratch=smoothstep(.69,.84,micro)*step(.62,film);
            float lower=1.-smoothstep(.32,.87,panelPosition.y);
            dirt=(.027+.29*lower)*(.41*film+.59*salt)*(.94-.55*wetness);
            fleck=(salt-.5)*nearPanel;
            vec2 cells=panel*157.;
            float coverage=texture2D(speckles,(floor(cells)+.5)/256.).r;
            bead=fract(cells)-.5;
            drop=wetness*nearPanel*smoothstep(.65,.86,coverage)*
              (1.-smoothstep(.05,.28,length(bead)));
            if(coated){
              diffuseColor.rgb*=.83+fleck*.32;
              diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.13,.117,.097),dirt*.34);
              diffuseColor.rgb+=vec3(.017,.019,.018)*nearPanel*scratch;
            }
          }
          // Darken the recess around projector lenses, not the bulb or DRL.
          if(layer==0&&panelPosition.x>2.&&abs(panelPosition.z)>.39&&finishFactors.y>.97&&
             panelPosition.y>.663&&panelPosition.y<.779)diffuseColor.rgb*=.23;
        #endif
        diffuseColor.rgb*=finishFactors.w;
      `)
      .replace('#include <roughnessmap_fragment>',`
        #include <roughnessmap_fragment>
        roughnessFactor=layer==10?max(.16,roughnessFactor):finishFactors.x;
        if(coated)roughnessFactor=clamp(.286-.119*wetness+fleck*.085+dirt*.25,.1,.53);
      `)
      .replace('#include <metalnessmap_fragment>',`
        float metalnessFactor=coated?.637:finishFactors.y;
      `)
      .replace('#include <normal_fragment_maps>',`
        #ifdef PANEL_FINISH
        if(coated||layer==7)normal=normalize(normal+vec3(bead*drop*.83,.0));
        #endif
        if(layer==5||layer==10){
          #include <normal_fragment_maps>
        }
      `)
      .replace('#include <lights_physical_fragment>',`
        #include <lights_physical_fragment>
        #ifdef USE_CLEARCOAT
          material.clearcoat*=coated?1.-.74*dirt:.0;
          material.clearcoatRoughness+=dirt*.26;
        #endif
      `)
      .replace('#include <emissivemap_fragment>',part==='parked'?'':`
        float head=max(streetNight,wetness*.45);
        if(layer==11)totalEmissiveRadiance+=vec3(.83,.92,.69)*(.44+.85*streetNight);
        if(layer==2)totalEmissiveRadiance+=vec3(.8,.94,1.)*(.15+head*6.);
        if(layer==3)totalEmissiveRadiance+=vec3(.87,.96,1.)*(1.35+head*2.8);
        if(layer==4)totalEmissiveRadiance+=vec3(1.,.017,.008)*(.46+streetNight*.54+stopLight*4.8);
      `)
      .replace('#include <opaque_fragment>',`
        if(coated||layer==6||layer==7||layer==8||layer==9){
          vec3 eye=normalize(vViewPosition);
          vec3 ray=inverseTransformDirection(reflect(-eye,normal),viewMatrix);
          float fresnel=pow(1.-saturate(dot(eye,normal)),5.);
          vec3 site=cameraPosition-transpose(mat3(viewMatrix))*vViewPosition;
          float blur=coated?.43+roughnessFactor*1.28+dirt*1.7:.26;
          vec3 reflected=reflectAt(ray,blur,site);
          ${glossy?'reflected=screenHit(site,ray,blur,reflected);':''}
          if(coated){
            vec3 pigment=mix(vec3(1.),carPaint,.39);
            float coat=clamp(.145+.65*fresnel+.038*wetness-.11*dirt,.06,.85);
            outgoingLight=mix(outgoingLight,reflected*pigment*finishFactors.w,coat);
            outgoingLight+=max(fleck,0.)*.065*reflected*finishFactors.w;
          }else if(layer==6){
            outgoingLight=reflected*.88;
          }else if(layer==7){
            vec3 tint=vec3(.65,.76,.74);
            outgoingLight=mix(vec3(.004,.013,.014),tint*reflected,.39+.57*fresnel);
            diffuseColor.a=.405+fresnel*.55+drop*.18;
            outgoingLight+=drop*vec3(.09,.112,.13)*(1.-.8*streetNight);
            if(panelPosition.x<-.87&&abs(panelPosition.z)<.61){
              float heating=(panelPosition.x+.047*panelPosition.z*panelPosition.z)*19.;
              float wires=(1.-smoothstep(.015,.064,abs(fract(heating)-.5)))*(1.-smoothstep(.15,.45,fwidth(heating)));
              outgoingLight*=1.-wires*.35;
              diffuseColor.a+=.13*wires;
            }
          }else{
            float prism=sin(panelPosition.y*776.)*sin(panelPosition.z*587.)*(1.-smoothstep(.002,.006,length(fwidth(panelPosition))));
            outgoingLight=mix(diffuseColor.rgb*(layer==9?.33:.015),reflected,.18+.63*fresnel);
            diffuseColor.a=(layer==9?.44:.142)+fresnel*.41+prism*.037;
          }
        }
        #include <opaque_fragment>
      `)
  }
  return material
}
