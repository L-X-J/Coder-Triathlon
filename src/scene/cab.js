import * as T from 'three'
import {bar,bake,box,mesh} from './shapes.js'
import {carScale,wheelbase} from '../chassis.js'
import {bevel,enamel} from './motors.js'
import {noise} from './surfaces.js'
import {mirror,instruments} from './instruments.js'
import {windshield} from './windshield.js'

// Grain stays attached to the trim as the driver looks around.
function upholstery(){
  const mat=new T.MeshStandardMaterial({vertexColors:true,roughness:.61,metalness:.16,side:T.DoubleSide})
  mat.onBeforeCompile=shader=>{
    shader.uniforms.grain={value:noise}
    const coords='varying vec3 part;\n'
    shader.vertexShader=coords+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\npart=position;')
    shader.fragmentShader=coords+'uniform sampler2D grain;\n'+shader.fragmentShader.replace('#include <color_fragment>',`
      #include <color_fragment>
      vec2 loc=vec2(part.x+part.y*.72,part.z-part.y*.8);
      diffuseColor.rgb*=.68+.64*texture2D(grain,loc*.67).r;`)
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
  bevel(shell,0x131820,2.652,3.51,-1.23,.52,.72,1.93,.15)
  bevel(shell,0x111b21,2.655,3.858,-1.23,.6,.12,1.962,.059).rotation.z=-.046
  bevel(shell,trim,2.334,3.866,-1.23,.029,.018,1.749,.009)
  bevel(shell,0x0c1017,2.368,3.53,-1.23,.09,.625,1.831,.043).rotation.z=-.27
  // Raised console, ventilation slots and a stitched leather brow.
  bevel(shell,0x0b1015,1.946,3.444,.774,.109,.927,1.296,.052).rotation.z=-.22
  bevel(shell,0x7f919e,2.008,3.446,.774,.057,.94,1.311,.026).rotation.z=-.22
  for(const z of [-2.62,2.36]){
    bevel(shell,0x0b0c0f,1.973,3.092,z,.104,.289,.598,.044)
    for(let j=0;j<4;j++)bevel(shell,0x68747c,1.905,3.004+.058*j,z,.04,.012,.539,.005)
  }
  for(let i=0;i<65;i++){
    const z=-3.01+i*.092
    box(shell,0xa99a7b,2.068,3.239,z,.014,.009,.061)
  }
  // Black headliner, a suspended rear view mirror and its ball joint.
  bevel(shell,0x10171b,.617,5.54,0,1.25,.187,5.26,.084)
  bar(shell,0x0d1014,[2.09,5.54,.096],[1.978,5.96,.096],.052)
  bevel(shell,0x10141a,1.947,5.347,.096,.137,.343,1.136,.067)
  bevel(shell,0x27323c,1.879,5.347,.096,.036,.293,1.067,.017)
  for(const z of [-2.63,2.34]){
    bevel(shell,0x091821,2.35,3.3,z,.6,.035,.68,.017)
    for(let i=0;i<7;i++)box(shell,trim,2.12+i*.074,3.324,z,.015,.014,.6).rotation.z=-.4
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
    bevel(shell,0x0d151e,2.282,3.808,3.597*side,.29,.385,.771,.138)
    bar(shell,0x26303c,[2.372,3.69,side*3.531],[2.32,3.39,side*2.99],.062)
    bevel(shell,0x4b3d35,.172,2.808,side*2.931,2.383,.643,.242,.117)
    bevel(shell,trim,.644,3.004,side*2.846,.582,.106,.11,.049)
    bevel(shell,0x101821,.025,2.689,side*2.754,1.65,.177,.376,.087)
    bar(shell,0x161b20,[2.06,3.281,-1.23],[2.06,3.36,-1.23+side*.908],.053)
    bevel(shell,0x313b42,2.056,3.373,-1.23+side*.876,.131,.134,.274,.054)
    const seat=side*1.341
    bevel(shell,0x312c29,-.236,1.898,seat,1.82,.432,1.68,.193)
    bevel(shell,0x242429,-1.086,2.892,seat,.43,2.022,1.679,.202).rotation.z=.21
    bevel(shell,0x45362e,-1.223,4.092,seat,.5,.727,.888,.207)
  }
  const model=bake(shell),hub=new T.Group()
  model.scale.set(...carScale)
  const hood=bake(bonnet)
  hood.material=enamel(lighting,.29)
  model.add(hood)
  mirror(model,lighting,1.852,5.347,.096,1.009,.246,0)
  for(const side of [-1,1])mirror(model,lighting,2.13,3.808,3.554*side,.534,.237,side)
  mesh(hub,new T.TorusGeometry(.71,.084,24,88),0x151a1e).rotation.y=Math.PI/2
  mesh(hub,new T.TorusGeometry(.653,.007,6,72),trim,-.061).rotation.y=Math.PI/2
  for(const side of [-1,1]){
    bevel(hub,0x171d24,0,-.033,side*.456,.136,.264,.536,.063).rotation.x=side*.134
    bar(hub,trim,[-.066,-.111,side*.199],[-.066,-.16,side*.61],.024)
    bevel(hub,0x313640,-.089,-.037,side*.459,.063,.186,.232,.026)
    for(let i=-1;i<=1;i++)bevel(hub,0xa0afba,-.126,i*.054-.036,side*.464,.012,.012,.091,.005)
    bar(hub,0xaab2b5,[-.161,.066,0],[-.161,-.007,side*.115],.018)
    bar(hub,0xaab2b5,[-.161,-.007,side*.115],[-.161,-.007,0],.013)
  }
  bar(hub,trim,[0,0,0],[0,-.7,0],.08)
  bevel(hub,dark,0,0,0,.287,.513,.628,.136)
  mesh(hub,new T.TorusGeometry(.71,.086,16,6,.086),0x8cd7c7).rotation.set(-.043,Math.PI/2,Math.PI/2,'XYZ')
  const wheel=bake(hub)
  wheel.position.set(1.752,3.426,-1.23)
  model.add(wheel)
  if(!lighting.software){
    model.material=wheel.material=upholstery()
    model.add(windshield(lighting))
  }
  const update=instruments(model)
  model.userData.steer=(k,kmh,reverse,state)=>{
    wheel.rotation.x=Math.atan(wheelbase*k)*4
    update(kmh,reverse,state)
  }
  return model
}
