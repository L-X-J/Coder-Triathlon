import * as T from 'three'
import {bar,bake,box} from './shapes.js'
import {carScale,wheelbase} from '../chassis.js'
import {bevel,enamel} from './motors.js'
import {carBody} from '../fleet.js'
import {curvedFascia,steeringWheel} from './interior-trim.js'
import {instruments} from './instruments.js'
import {rearViews} from './rear-views.js'
import {windshield} from './windshield.js'

// Grain stays attached to the trim as the driver looks around.
function upholstery(lighting,accent){
  const mat=new T.MeshStandardMaterial({vertexColors:true,roughness:.66,side:T.DoubleSide})
  const leather=lighting.garage?.leather
  if(!leather)return mat
  mat.onBeforeCompile=shader=>{
    shader.uniforms.grain={value:leather}
    shader.uniforms.inlay=accent
    const coords='varying vec3 part;\n'
    shader.vertexShader=coords+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\npart=position;')
    shader.fragmentShader=coords+'uniform sampler2D grain; uniform vec3 inlay;\n'+shader.fragmentShader
      .replace('#include <color_fragment>',`
        #include <color_fragment>
        vec2 loc=vec2(part.y+.67*part.x,part.z-.48*part.x);
        vec2 textureSlope=texture2D(grain,loc*.94).rg*2.-1.;
        float metal=smoothstep(.11,.23,diffuseColor.g);
        float accent=step(.17,diffuseColor.g)*step(diffuseColor.b,diffuseColor.r*.96);
        diffuseColor.rgb=mix(diffuseColor.rgb,inlay,accent);
        diffuseColor.rgb*=1.+(1.-metal)*clamp(textureSlope.x*.32+textureSlope.y*.29,-.27,.27);`)
      .replace('#include <roughnessmap_fragment>','float roughnessFactor=mix(.62,.29,metal);')
      .replace('#include <metalnessmap_fragment>','float metalnessFactor=metal*.79;')
      .replace('#include <normal_fragment_maps>',`
        normal=normalize(normal+vec3(textureSlope,.0)*.68*(1.-metal));`)
      .replace('#include <opaque_fragment>',`
        outgoingLight+=diffuseColor.rgb*.074;
        #include <opaque_fragment>`)
  }
  return mat
}

// Render the gauge cluster in driver space, independent of exterior LOD.
export function cab(lighting){
  const shell=new T.Group(),dark=0x20272f,trim=0x89949d
  const bonnet=new T.Group()
  bevel(bonnet,0x125461,4.94,2.84,0,3.74,.38,6.16,.18).rotation.z=-.09
  for(const z of [-2.12,2.12])bar(bonnet,trim,[3.55,3.16,z],[6.6,2.88,z*.91],.035)
  bevel(shell,dark,2.87,2.86,0,1.85,.86,6.37,.32)
  bevel(shell,0x10191e,1.95,2.98,0,.11,.115,6.1,.05)
  bevel(shell,0x9fafb2,1.91,3.01,0,.055,.027,6.07,.012)
  bevel(shell,0x131820,2.652,3.5,-1.23,.52,.669,1.91,.15)
  curvedFascia(shell)
  bevel(shell,0x0c1017,2.368,3.53,-1.23,.09,.625,1.831,.043).rotation.z=-.27
  // Raised console, ventilation slots and a stitched leather brow.
  bevel(shell,0x0b1015,1.946,3.444,.774,.109,.927,1.296,.052).rotation.z=-.22
  bevel(shell,0x7f919e,2.008,3.446,.774,.057,.94,1.311,.026).rotation.z=-.22
  for(let i=0;i<122;i++){
    const z=-3.01+i*.049
    box(shell,0xa99a7b,2.068,3.239,z,.007,.006,.031)
  }
  // Black headliner, a suspended rear view mirror and its ball joint.
  bevel(shell,0x10171b,.617,5.54,0,1.25,.187,5.26,.084)
  bar(shell,0x0d1014,[2.09,5.54,.096],[1.978,5.96,.096],.052)
  bevel(shell,0x10141a,1.947,5.347,.096,.137,.343,1.136,.067)
  bevel(shell,0x27323c,1.879,5.347,.096,.036,.293,1.067,.017)
  for(const z of [-2.63,2.34]){
    bevel(shell,0x091821,2.35,3.3,z,.6,.035,.68,.017)
    for(let i=0;i<10;i++)box(shell,0x414851,2.12+i*.055,3.324,z,.014,.012,.59).rotation.z=-.4
    for(const side of [-1,1])bar(shell,trim,[2.08,3.32,z+.318*side],[2.63,3.32,z+.318*side],.009)
  }
  for(const side of [-1,1]){
    bar(shell,dark,[3.66,3.1,3.06*side],[.62,5.39,2.38*side],.16)
    bar(shell,0x0f1820,[3.64,3.1,2.915*side],[.62,5.39,2.232*side],.048)
    bar(shell,trim,[3.56,3.08,2.938*side],[.55,5.37,2.262*side],.014)
    bevel(shell,dark,.326,2.42,3.1*side,6.41,1.83,.39,.14)
    bar(shell,trim,[-2.76,3.31,2.986*side],[3.46,3.31,2.986*side],.035)
    bar(shell,0x0d1824,[-2.76,3.38,3.11*side],[3.46,3.38,3.11*side],.049)
    box(shell,dark,2.17,2.68,2.56*side,.22,.29,.66)
    bevel(shell,0x0d151e,2.228,3.808,3.597*side,.21,.381,.765,.088)
    bevel(shell,0x0c1115,2.121,3.808,3.597*side,.035,.338,.69,.017)
    bar(shell,0x26303c,[2.372,3.69,side*3.531],[2.32,3.39,side*2.99],.062)
    bevel(shell,0x4b3d35,.172,2.808,side*2.931,2.383,.643,.242,.117)
    bevel(shell,trim,.644,3.004,side*2.846,.582,.106,.11,.049)
    bevel(shell,0x101821,.025,2.689,side*2.754,1.65,.177,.376,.087)
    const seat=side*1.341
    bevel(shell,0x312c29,-.236,1.898,seat,1.82,.432,1.68,.193)
    bevel(shell,0x242429,-1.086,2.892,seat,.43,2.022,1.679,.202).rotation.z=.21
    bevel(shell,0x45362e,-1.223,4.092,seat,.5,.727,.888,.207)
  }
  const model=bake(shell),accent={value:new T.Color()}
  model.scale.set(...carScale)
  const hood=bake(bonnet)
  hood.material=enamel(lighting,.29)
  model.add(hood)
  const mirror=rearViews(model,lighting)
  mirror(1.852,5.347,.096,1.009,.246,0)
  for(const side of [-1,1])mirror(2.099,3.808,3.597*side,.64,.293,side)
  const wheel=steeringWheel()
  wheel.position.set(1.812,3.472,-1.23)
  model.add(wheel)
  if(!lighting.software){
    model.material=wheel.material=upholstery(lighting,accent)
    model.add(windshield(lighting))
  }
  const update=instruments(model)
  let lastStyle
  const pigment=[]
  const vertex=hood.geometry.attributes.color
  for(let i=0;i<vertex.count;i++)if(vertex.getX(i)<.1)pigment.push(i)
  const paint={used:0x778fa1,compact:0xad2e2b,electric:0x125461,crossover:0xf1f4ee}
  model.userData.steer=(k,kmh,reverse,state)=>{
    const style=carBody(state)||'electric'
    if(lastStyle!==style){
      lastStyle=style
      accent.value.set(({used:0xb79d82,compact:0xe26847,electric:0x94b9bf,crossover:0xd6ac71})[style])
      const hoodColor=hood.geometry.attributes.color,base=new T.Color(paint[style])
      for(const i of pigment)hoodColor.setXYZ(i,base.r,base.g,base.b)
      hoodColor.needsUpdate=true
      wheel.scale.set(1,style==='compact'?.936:1,style==='crossover'?1.042:1)
    }
    wheel.rotation.x=Math.atan(wheelbase*k)*4
    update(kmh,reverse,state)
  }
  return model
}
