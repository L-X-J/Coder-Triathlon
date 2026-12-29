// A still for the title screen. Keep the chapter UI independent of WebGL.
// The delivery bike, rider, pagoda, boats and water come from the street view.
import * as T from 'three'
import {box,drum,bar,ball,bake,mesh,randomSource} from '../src/scene/shapes.js'
import {pagoda} from '../src/scene/landmarks.js'
import {scooter} from '../src/scene/scooter.js'
import {noise,surface} from '../src/scene/surfaces.js'
import {reflections} from '../src/scene/reflections.js'
import {prepareMaterials} from '../src/scene/materials.js'
import {prepareCars} from '../src/scene/garage.js'
import {prepareTrees} from '../src/scene/foliage.js'
import {pleasureBoat} from '../src/scene/lakeside.js'
import {finish} from '../src/scene/finish.js'
import {bikeScale} from '../src/chassis.js'

const ink=0x273c49,bronze=0xba7743
const shine=color=>new T.MeshBasicMaterial({color:new T.Color(color).multiplyScalar(4.)})

// Draw the same horizon from the eye and from the reflected camera.
// Successive wooded ridges lose contrast through the valley mist.
function dusk(scene){
  const mat=new T.ShaderMaterial({
    side:T.BackSide,depthWrite:false,
    uniforms:{grain:{value:noise},sun:scene.userData.sun},
    vertexShader:`varying vec3 ray;
      void main(){ray=position;gl_Position=projectionMatrix*vec4(mat3(viewMatrix)*ray,1.);gl_Position.z=gl_Position.w;}`,
    fragmentShader:`
      varying vec3 ray;
      uniform sampler2D grain;
      uniform vec3 sun;
      float haze(vec2 p){
        float v=0.;
        for(int i=0;i<8;i++){
          v+=texture2D(grain,p).r*exp2(-float(i)-1.);
          p=mat2(1.89,.84,-.84,1.89)*p;
        }
        return v;
      }
      void main(){
        vec3 d=normalize(ray);
        float height=max(0.,d.y),dist=length(sun-d);
        float sunward=exp(-2.7*dist);
        vec3 saffron=vec3(3.51,1.35,.38);
        vec3 air=mix(vec3(1.35,.475,.264),saffron,sunward);
        vec3 blue=vec3(.027,.184,.43);
        vec3 col=mix(air,blue,1.-exp(-6.9*height));
        vec2 uv=d.xz/(height+.035);
        float vapor=haze(uv*.013);
        float cloud=smoothstep(.49,.677,vapor)*smoothstep(.015,.18,height);
        vec3 lit=mix(vec3(1.63,.73,.39),vec3(.59,.42,.43),smoothstep(.49,.72,vapor));
        col=mix(col,lit,cloud*.84);
        col+=vec3(1.,.64,.24)*(2.6*exp(-dist*13.)+12.*exp(-dist*47.));
        col+=vec3(26.,19.,12.)*(1.-smoothstep(.029,.03,dist))*(1.-cloud*.69);
        float x=atan(d.x,-d.z);
        for(int j=0;j<6;j++){
          float f=float(j),u=x+.317*f;
          float crest=.145-.024*f+.029*sin(7.4*u+.7*f)+.012*cos(u*18.+1.8);
          crest+=.056*(haze(vec2(u*.071,17.12+f))-.5);
          crest+=.084*smoothstep(.33,.79,abs(x));
          crest-=.065*exp(-pow(abs(x-.103)*6.,2.));
          crest=max(.003,crest);
          float valley=1.-smoothstep(.0,.094,crest-height);
          float detail=haze(vec2(u*1.68,d.y*.912));
          vec3 near=vec3(.014,.058,.084)*(.29+detail);
          float sunlight=exp(-abs(x-.11)*9.);
          vec3 ridge=mix(near,vec3(.51,.199,.146)+vec3(1.18,.67,.28)*sunlight,
            exp(-.54*f)*(.96-.46*valley+.15*detail));
          ridge+=vec3(.21,.099,.044)*exp(-max(0.,d.y)*28.)*sunlight;
          col=mix(col,ridge,1.-smoothstep(crest-.00048,crest+.00048,height));
        }
        gl_FragColor=vec4(col,1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`
  })
  mesh(scene,new T.SphereGeometry(630,32,28),mat).renderOrder=20
}

function landscape(scene){
  const r=randomSource(120),g=new T.Group()
  pagoda(g,5)
  const tower=bake(g)
  tower.rotation.y=-Math.PI/8
  tower.scale.setScalar(.349)
  tower.position.set(61,1.5,-132)
  scene.add(tower)
  const tree=scene.userData.planeTree
  const part=(name,map,alphaTest=0)=>{
    const m=new T.InstancedMesh(tree.model.getObjectByName(name+'1').geometry,
      new T.MeshLambertMaterial({map,alphaTest,side:T.DoubleSide,vertexColors:true}),214)
    scene.add(m)
    return m
  }
  const wood=part('bark',tree.bark),leaves=part('leaves',tree.leaves,.3)
  const island=ball(scene,0x35462c,69,-9,-128,55,15,24,64)
  island.material=new T.MeshStandardMaterial({color:0x4f5327,roughness:1})
  const obj=new T.Object3D()
  for(let i=0;i<leaves.count;i++){
    const a=i*2.4,k=.28+.68*Math.sqrt(r())
    obj.position.set(67+Math.sin(a)*k*51,Math.sqrt(1.-k*k)*15.-9.72,-128+Math.cos(a)*k*23)
    obj.rotation.y=r()*6.28
    obj.scale.setScalar(.298+r()*.23)
    obj.updateMatrix()
    wood.setMatrixAt(i,obj.matrix)
    leaves.setMatrixAt(i,obj.matrix)
    leaves.setColorAt(i,new T.Color([0x90c363,0xc2c47a,0xe39738,0xa2c580][i%4]))
  }
  const boat=pleasureBoat()
  for(const [x,z,s] of [[-2.5,-35,.48],[28,-54,.48],[40,-84,.42]]){
    const craft=boat.clone()
    craft.position.set(x,-.76,z);craft.scale.setScalar(s);craft.rotation.y=-.27
    scene.add(craft)
  }
  const wings=[]
  for(const [x,y,w] of [[-8,26,.54],[-6,27,.86],[-4.4,25.3,.62],[-2,27.8,.78],[-1.6,25.9,.38],[1,28.6,.58],[2.1,26.4,.42]]){
    for(const sign of [-1,1]){
      const span=w*sign,flap=w*(.22+.19*Math.cos(2*y)+sign*Math.sin(x)*.17)
      wings.push(x,y,-42,x+span*.55,y+flap,-42,x+span*.56,y+flap-w*.14,-42,
        x,y,-42,x+span*.56,y+flap-w*.14,-42,x,y-w*.17,-42,
        x+span*.55,y+flap,-42,x+span,y+flap-w*.085,-42,x+span*.56,y+flap-w*.14,-42)
    }
  }
  const birds=new T.BufferGeometry()
  birds.setAttribute('position',new T.Float32BufferAttribute(wings,3))
  mesh(scene,birds,new T.MeshBasicMaterial({color:0x384150,side:T.DoubleSide}))
  const depth=new T.DataTexture(new Uint8Array([255,255,255,255]),1,1)
  depth.needsUpdate=true
  scene.userData.shoreDepth={value:depth}
  const water=mesh(scene,new T.PlaneGeometry(1370,950),surface(scene,'water'),0,-.94,-476)
  water.rotation.x=-Math.PI/2
  water.material.fog=false
  water.layers.set(1)
}
function willow(scene,side){
  const g=new T.Group(),r=randomSource(174+side)
  for(let i=0;i<74;i++){
    let x=side*(8+r()*19),y=21.7+r()*7,z=3+r()*4
    const n=Math.floor((10+18*r())*(side===1&&x<16?.28:.78)*(.1+Math.max(0,Math.min(1,(Math.abs(x)-5)/10))))
    const color=[0x496349,0x869336,0x214436,0xcca42d,0x417252,0x42673c][i%6]
    const lean=(r()-.42)*.32
    for(let j=0;j<n;j++){
      const old=[x,y,z]
      x-=lean+.094*side*Math.sin(2.7+j*.24+i);y-=.32+.17*r();z+=.05
      bar(g,0x383827,old,[x,y,z],.021,4)
      for(const a of [-1,1]){
        const l=.48+.42*r()
        const leaf=ball(g,color,x+a*.147,y-.42,z,.05+.041*r(),l,.026,8)
        leaf.rotation.z=a*(.16+.46*r())+.4*Math.cos(j*.2+i)-lean
        leaf.rotation.y=r()*1.48
      }
    }
  }
  scene.add(bake(g))
}
function walkway(scene){
  const g=new T.Group(),r=randomSource(503)
  const plinth=0x887463
  for(let j=0;j<18;j++){
    const z=-8+j*2
    for(let i=-12;i<12;i++){
      const color=[0xbb9681,0xb98e77,0xcba58f,0xab8676,0xbc9278,0xb7a090,0xb59280][Math.floor(r()*7)]
      box(g,color,i*4+j%2*2,-.14,z,3.982,.26,1.982)
    }
  }
  box(g,plinth,0,.15,-8.9,122,.59,1.3)
  for(let i=-8;i<8;i++){
    const x=i*8+1
    box(g,ink,x,2.15,-8.65,.45,3.75,.45)
    box(g,ink,x,.64,-8.65,.94,.52,.94)
    box(g,bronze,x,3.48,-8.65,.66,.18,.66)
    box(g,bronze,x,4.05,-8.65,.67,.16,.67)
    ball(g,bronze,x,4.43,-8.65,.32,.36,.32,8)
    for(let j=1;j<8;j++)box(g,ink,x+j,1.92,-8.65,.1,2.17,.11)
    for(const y of [.87,2.9,3.69])box(g,ink,x+4,y,-8.65,8,.16,.18)
    box(g,0x995a3b,x+4,3.84,-8.65,8,.19,.38)
  }
  for(let j=0;j<100;j++){
    const x=-28+r()*58,z=-6+r()*23
    const leaf=drum(g,j%2?0xffb119:0xe77321,x,.04,z,.2,.15,.04,5)
    leaf.scale.x=1.6;leaf.rotation.y=r()*6.28
  }
  const path=bake(g);path.rotation.y=-.125
  path.material=new T.MeshStandardMaterial({vertexColors:true,roughness:.58})
  path.material.onBeforeCompile=shader=>{
    shader.uniforms.tile=scene.userData.maps.paving
    shader.vertexShader='varying vec3 slab;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nslab=position;')
    shader.fragmentShader='varying vec3 slab;uniform sampler2D tile;\n'+shader.fragmentShader.replace('#include <color_fragment>',`
      #include <color_fragment>
      if(slab.y<.01)diffuseColor.rgb*=.09+texture2D(tile,slab.xz/14.).rgb*2.;
    `)
  }
  scene.add(path)
  const rider=new T.Group(),bike=scooter(false,true,scene.userData)
  bike.scale.setScalar(1/bikeScale)
  bike.position.y=0
  rider.add(bike)
  rider.scale.setScalar(1.06)
  rider.rotation.y=2.53
  rider.position.set(9.65,-.14,0)
  scene.add(rider)
  const c=document.createElement('canvas')
  c.width=c.height=128
  const ctx=c.getContext('2d'),gradient=ctx.createRadialGradient(64,64,0,64,64,64)
  gradient.addColorStop(0,'#190f20d2');gradient.addColorStop(.5,'#190f204a');gradient.addColorStop(1,'#190f2000')
  ctx.fillStyle=gradient;ctx.fillRect(0,0,128,128)
  const shadow=new T.MeshBasicMaterial({map:new T.CanvasTexture(c),transparent:true,depthWrite:false})
  for(const x of [-3.1,3.45,0]){
    const shade=mesh(rider,new T.PlaneGeometry(x?4:14,x?2.8:5.7),shadow,x,.152,0)
    shade.rotation.x=-Math.PI/2
  }
  for(const [x,z] of [[-18,-5.8],[21,-4.2]]){
    drum(scene,ink,x,7.4,z,.22,.28,14.8)
    for(const [y,h,a,b] of [[.95,2,.5,.85],[2.14,.34,.41,.59],[12.5,.27,.48,.36],[14,.56,1.18,.38],[16.29,.6,.4,1.47],[16.9,.76,.05,.38]]){
      drum(scene,y===12.5?bronze:ink,x,y,z,a,b,h,6)
    }
    drum(scene,shine(0xffec9d),x,15.1,z,1.06,.85,1.95,6)
    for(let i=0;i<6;i++){
      const a=i*Math.PI/3,dx=Math.sin(a),dz=Math.cos(a)
      bar(scene,ink,[x+dx*.85,14,z+dz*.85],[x+dx*1.08,16,z+dz*1.08],.068)
    }
  }
  willow(scene,1);willow(scene,-1)
  return rider
}
export async function lake(scene,camera,renderer){
  const data=scene.userData
  const night={value:.075}
  Object.assign(data,{quality:{value:3},evening:{value:.9},sunPower:{value:1},
    rainLevel:{value:0},season:{value:3.25},sky:{value:new T.Color(0x628fc2)},
    sun:{value:new T.Vector3(.109,.149,-1).normalize()}})
  scene.fog=new T.FogExp2(0xffac7b,.00161)
  scene.environmentIntensity=.29
  camera.position.set(0,10,33)
  camera.lookAt(0,8.6,0)
  camera.updateMatrixWorld()
  const reflect=reflections(scene,camera,renderer)
  await Promise.all([prepareMaterials(scene,renderer,night),prepareCars(data),prepareTrees(scene)])
  scene.add(new T.HemisphereLight(0xc4d9ff,0xffb590,1.24))
  const fill=new T.DirectionalLight(0xffe6c4,1.3)
  fill.position.set(-21,26,14)
  const key=new T.DirectionalLight(0xffb158,6.3)
  key.position.copy(data.sun.value).multiplyScalar(90)
  key.castShadow=true
  Object.assign(key.shadow.camera,{near:.5,far:166,left:-34,right:34,top:26,bottom:-26})
  key.shadow.mapSize.set(4096,4096)
  key.shadow.bias=-.000018
  key.shadow.normalBias=.029
  scene.add(fill,key)
  data.sunDepth=key.shadow
  dusk(scene)
  landscape(scene)
  const rider=walkway(scene)
  const render=finish(scene,camera,renderer)
  return ()=>{
    reflect(-.94,rider,0,false)
    render(0,0)
  }
}
