import * as T from 'three'
import {box,mesh,drum,ring,bar,ball,bake,TAU,textSign} from './shapes.js'
import {sights} from '../world.js'

const gold=0xffbe58,ivory=0xffefd1,red=0xa24130,slate=0x244150,cyan=0x63afce,glass=0x30789d
function surface(g,color,u,v,point){
  const vertices=[],triangles=[]
  for(let i=0;i<=u;i++)for(let j=0;j<=v;j++){
    vertices.push(...point(i/u,j/v))
    if(i&&j){
      const a=i*(v+1)+j,b=a-v-1
      triangles.push(b-1,b,a,b-1,a,a-1)
    }
  }
  const geo=new T.BufferGeometry()
  geo.setAttribute('position',new T.Float32BufferAttribute(vertices,3))
  geo.setIndex(triangles);geo.computeVertexNormals()
  mesh(g,geo,color)
}
export function pagoda(g,levels){
  drum(g,0x718b68,0,8,0,47,78,16,14)
  drum(g,0x909996,0,18,0,35,40,6,8)
  drum(g,ivory,0,22,0,31,33,3,8)
  let summit=23
  for(let i=0;i<levels;i++){
    const r=24-i*8/levels,y=summit
    const h=levels>6?8:14
    drum(g,red,0,y+h/2,0,r*.83,r*.86,h,8)
    drum(g,0xffc985,0,y+1,0,r,r,2,8)
    drum(g,slate,0,y+2.5,0,r*.87,r*.88,1,8)
    for(let k=0;k<8;k++){
      const a=TAU*k/8,b=a+TAU/8
      const at=(t,m)=>[m*(Math.cos(a)*(1-t)+Math.cos(b)*t),m*(Math.sin(a)*(1-t)+Math.sin(b)*t)]
      const [x,z]=at(0,r*.955)
      drum(g,0xd45731,x,y+h*.52,z,1,1,h,6)
      for(const t of [.24,.5,.76]){
        const [u,v]=at(t,r*.88)
        box(g,0xffcc72,u,y+h*.6,v,r*.132,h*.46,1.4,Math.PI/2-(a+b)/2)
      }
      surface(g,k%2?slate:0x325769,8,4,(u,v)=>{
        const [x,z]=at(u,r*(1.27-v*.57))
        return [x,y+h+v*v*6+Math.pow(Math.abs(u-.5)*2,4)*(1-v)*3,z]
      })
      for(let m=0;m<6;m++){
        const point=t=>{const [u,v]=at(t,r*1.27);return [u,y+h+Math.pow(Math.abs(t-.5)*2,4)*3,v]}
        bar(g,gold,point(m/6),point((m+1)/6),.5,4)
      }
    }
    summit+=h+3
  }
  drum(g,0x234459,0,summit+6,0,1,14,11,8)
  drum(g,gold,0,summit+18,0,.25,1.5,20)
  for(let i=0;i<5;i++)drum(g,gold,0,summit+12+i*2,0,3.2-i*.4,3.5-i*.4,1.3)
}
function sun(g){
  for(let i=0;i<5;i++){
    drum(g,i%2?glass:0xd4a05d,0,2+i*4,0,66-i,68-i,4,36)
    ring(g,ivory,4+i*4,67-i,.7)
  }
  // Two levels of glazed podium, fluted mullions and the roof promenade.
  drum(g,0xdcc9a5,0,20.2,0,62.1,62.4,.52,80)
  for(let k=0;k<68;k++){
    const a=k*TAU/68,u=Math.sin(a),v=Math.cos(a)
    for(const [r,y] of [[66.8,5.94],[64.73,13.91]]){
      box(g,0x805731,u*r,y,v*r,.29,3.64,.52,a)
    }
    box(g,0xad8851,u*58,21.34,v*58,.22,1.92,.23,a)
    if(!(k%4))box(g,ivory,u*61.4,21.03,v*61.4,6.25,1.18,.66,a)
  }
  ring(g,ivory,22.26,58,.174)
  ring(g,0xc89c51,21.6,58,.117)
  for(let k=0;k<8;k++){
    const a=k*TAU/8,x=Math.sin(a),z=Math.cos(a)
    box(g,0x795c49,x*67,6.1,z*67,12,.48,5,a)
    box(g,0x3b6474,x*67.64,2.99,z*67.64,9.5,5.92,.61,a)
    for(const q of [-1,1])bar(g,ivory,[x*69+z*5.2*q,0,z*69-x*5.2*q],[x*69+z*5.2*q,6.13,z*69-x*5.2*q],.185)
  }
  ball(g,0xe3a646,0,53,0,48,48,48,80)
  for(let i=-8;i<=8;i++){
    const angle=i*.151
    ring(g,i%2?0xc48128:0xffda72,53+Math.sin(angle)*48,Math.cos(angle)*48,.36)
  }
  for(let i=0;i<30;i++){
    const a=i*TAU/30
    const rib=mesh(g,new T.TorusGeometry(48.055,.195,5,68),i%2?0xffdc78:0xe89e37)
    rib.position.y=53;rib.rotation.y=a/2
  }
  drum(g,gold,0,99,0,12,16,2,32)
}
function lotus(g){
  drum(g,0xbacdd1,0,4,0,147,158,8,48).scale.z=.82
  drum(g,0x517997,0,21,0,127,116,32,48).scale.z=.79
  for(let j=0;j<6;j++)ring(g,ivory,10+j*5,122+j,.95,.79)
  drum(g,0x274862,0,39,0,115,117,5,52).scale.z=.8
  drum(g,0x51aa7b,0,42,0,78,76,1,46).scale.z=.72
  for(let i=0;i<28;i++){
    const a=TAU*i/28
    for(const side of [-1,1])surface(g,side>0?0xf5fcff:0xbdd7e2,10,4,(u,v)=>{
      const t=a+side*.16*(.09+Math.sin(u*Math.PI)**.65)*v
      const r=140+u*23-u*u*84-6*v
      return [r*Math.cos(t),8+u*44+Math.sin(u*Math.PI)*(37-v*v*12)+Math.cos(2*a)*6*u,r*.8*Math.sin(t)]
    })
  }
  for(let i=0;i<28;i++){
    const a=TAU*(i+.5)/28
    surface(g,0xeaf2f5,6,6,(u,v)=>{
      const t=a+(v-.5)*.24*Math.sin(u*Math.PI)
      const r=154+u*12-u*u*46
      return [r*Math.cos(t),5+u*38+Math.sin(u*Math.PI)*16,r*.8*Math.sin(t)]
    })
  }
}
function gate(g){
  box(g,0xd9ccab,0,6,0,205,12,105)
  for(const sign of [-1,1]){
    const fx=t=>sign*(60+Math.sin(t*Math.PI)*15-t*t*32)
    const width=t=>28-7*Math.sin(t*Math.PI)
    for(let i=0;i<38;i++){
      const t=i/38,h=8.1,w=width(t)
      const y=9+h*i
      box(g,i%2?cyan:0x4f98b5,fx(t),y+4,0,w*2,h+.4,54)
      box(g,0x31678a,fx(t),y,0,w*2+.4,.85,54.5)
      for(const z of [-28,28]){
        for(const q of [-1,1])bar(g,ivory,[fx(t)+w*q,y,z],[fx(t+1/38)+width(t+1/38)*q,y+h,z],1.55,4)
        if(i%2===0)bar(g,0x95c6d8,[fx(t),y,z],[fx(t+2/38),y+2*h,z],.9,4)
      }
    }
    box(g,ivory,fx(1),317,0,57,3,57)
  }
  box(g,glass,0,272,0,100,25,36)
  for(let i=0;i<6;i++)box(g,ivory,0,260+i*5,0,100,.9,37)
}
function theatre(g){
  drum(g,0x698493,0,6,0,77,82,12,36)
  ball(g,cyan,0,12,0,64,32,51,28)
  for(let i=0;i<4;i++)ring(g,ivory,10+3*i,67-i,1,.82)
  surface(g,0xe9f3f6,44,6,(u,v)=>{
    const t=(u*.85-.425)*TAU
    const r=89-v*(18+Math.cos(t)*15)
    return [r*Math.sin(t),35+Math.cos(t)*22+10*Math.sin(v*Math.PI),-r*.82*Math.cos(t)+v*12]
  })
}
function bridge(g){
  // A low single arch and stone balustrades, along the axis of Bai Causeway.
  const top=x=>1.2+6.5*(1-x*x/(62*62))
  const bottom=x=>Math.abs(x)<23?Math.sqrt(1-x*x/(23*23))*6-.6:-1
  for(const side of [-1,1]){
    surface(g,0xb9af95,96,2,(u,v)=>{
      const x=(u-.5)*124
      return [x,top(x)*v+bottom(x)*(1-v),8.8*side]
    })
    for(let i=0;i<30;i++){
      const point=t=>{const a=t*Math.PI;return [23.5*Math.cos(a),6.35*Math.sin(a)-.35,side*8.94]}
      bar(g,i%2?0xf4e7c6:0xe8d6bb,point(i/30),point((i+1)/30),.53,4)
    }
    for(let i=-60;i<=60;i+=5){
      box(g,0xe9e3cf,i,top(i)+1.42,8.1*side,.84,2.95,.84)
      drum(g,ivory,i,top(i)+3.05,8.1*side,.4,.67,.55,5)
      if(i===60)continue
      for(const y of [1,2.32])bar(g,ivory,[i,top(i)+y,side*8.1],[i+5,top(i+5)+y,side*8.1],.32,4)
    }
  }
  surface(g,0xe3dac3,64,2,(u,v)=>[(u-.5)*124,top((u-.5)*124),(v-.5)*17.6])
  for(let i=-50;i<=50;i+=10){
    const z=Math.sin(i*2)*5
    drum(g,[red,cyan,0xc1b586,slate][Math.abs(i/10)%4],i,top(i)+1.55,z,.62,.71,2.4,6)
    drum(g,0x413234,i,top(i)+3,z,.48,.51,.73,6)
  }
}
function spire(g){
  drum(g,0x717767,0,2,0,17,21,5,8)
  for(let i=0;i<7;i++){
    const r=10-i*.82,y=4+i*9.6
    drum(g,0x8b6550,0,y+4.2,0,r*.94,r,8.7,8)
    drum(g,0xc6a275,0,y+7.8,0,r+1.1,r,.96,8)
    drum(g,0x5b5650,0,y+8.7,0,r*.89,r+1.5,1.4,8)
    for(let j=0;j<4;j++){
      const a=TAU*j/4+Math.PI/8
      box(g,0x312e35,Math.cos(a)*r*.91,y+4.4,Math.sin(a)*r*.91,r*.37,4.4,.65,Math.PI*.5-a)
    }
  }
  drum(g,0x5a4942,0,74,0,.55,5.2,8,8)
  drum(g,0x3d4642,0,80,0,.22,.65,15,8)
  for(let i=0;i<4;i++)drum(g,0xb99b78,0,79+i*1.3,0,1.3-.19*i,1.5-.2*i,.65,8)
}
function tower(g){
  drum(g,0x94adbf,0,8,0,61,65,16,24)
  for(let i=0;i<3;i++)ring(g,ivory,7+i*4,65-i,.8)
  drum(g,0x38677b,0,94,0,24,34,167,12)
  for(let i=0;i<32;i++){
    const r=34-i*.31
    drum(g,0xa4bec8,0,17+i*5,0,r+.53,r+.66,.89,12)
  }
  for(let i=0;i<12;i++){
    const a=i*TAU/12
    bar(g,ivory,[33.8*Math.cos(a),16,33.8*Math.sin(a)],[24.1*Math.cos(a),177,24.1*Math.sin(a)],1.22,4)
  }
  for(let i=0;i<5;i++)drum(g,i%2?ivory:slate,0,178+i*3,0,28-i,28-i,3,12)
  drum(g,cyan,0,195,0,14,21,14,12)
  drum(g,ivory,0,208,0,4,16,14,12)
  drum(g,ivory,0,224,0,1,3,25)
}
function pavilion(g){
  // Wushan Chenghuang Pavilion has broad rectangular wings and a cluster of roofs.
  drum(g,0x62815e,0,7,0,57,88,15,14)
  box(g,0xc3c4ad,0,17,0,97,9,65)
  function tier(x,y,z,r,h,top=false){
    box(g,red,x,y+h/2,z,r*1.38,h,r)
    box(g,0xffe3ae,x,y+.85,z,r*1.65,1.7,r*1.3)
    for(const sign of [-1,1]){
      for(let i=-3;i<=3;i++){
        box(g,0x673728,x+i*r*.2,y+h*.5,z+sign*r*.52,r*.16,h*.73,.65)
        box(g,0xd96236,x+i*r*.225,y+h*.5,z+sign*r*.57,1.2,h,1.2)
      }
      surface(g,slate,16,6,(u,v)=>{
        const f=u*2-1
        return [x+r*f*(1-v*.44),y+h+v*v*(top?13:7)+Math.pow(f,6)*(5-v*3),z+sign*r*.83*(1-v)]
      })
      for(let i=-8;i<8;i++){
        const edge=t=>[x+r*t,y+h+Math.pow(t,6)*5,z+sign*r*.83]
        bar(g,0xbb945b,edge(i/8),edge((i+1)/8),.59,4)
      }
    }
  }
  tier(0,21,0,49,12)
  tier(0,37,0,34,13)
  for(const x of [-34,34])for(const z of [-17,17])tier(x,38,z,17,10,true)
  tier(0,54,0,28,12)
  tier(0,70,0,23,12,true)
  drum(g,gold,0,100,0,.1,1,10,8)
}
function liuhe(g){
  drum(g,0x657e52,0,8,0,43,79,16,12)
  drum(g,0xc1ad90,0,18,0,34,39,7,8)
  for(let i=0;i<13;i++){
    const r=26-i*.83,y=21+i*7.35,h=5.6
    drum(g,0xa36345,0,y+h*.5,0,r*.75,r*.76,h,8)
    drum(g,0x412f2a,0,y+.37,0,r*.86,r*.88,.9,8)
    drum(g,0x623a2d,0,y+h-.88,0,r,r*.96,.87,8)
    for(let j=0;j<8;j++){
      const a=TAU*j/8,b=a+TAU/8
      const px=Math.cos(a),pz=Math.sin(a)
      drum(g,0xb86e3c,px*r*.83,y+h*.5,pz*r*.83,.67,.78,h,5)
      box(g,0x443537,Math.cos((a+b)/2)*r*.7,y+h*.5,Math.sin((a+b)/2)*r*.7,r*.28,3,.38,Math.PI/2-(a+b)/2)
      surface(g,j%2?0x3c494a:0x536669,6,3,(u,v)=>{
        const d=r*(1.12-v*.45)
        return [d*(px*(1-u)+Math.cos(b)*u),y+h+v*v*3.4+Math.pow(u*2-1,6)*2*(1-v),d*(pz*(1-u)+Math.sin(b)*u)]
      })
    }
  }
  drum(g,slate,0,118,0,.54,12,8,8)
  drum(g,0xd3a464,0,126,0,.2,1.1,15,8)
  for(let i=0;i<5;i++)drum(g,0xa96c34,0,122+i*1.43,0,2.2-i*.2,2.7-i*.2,.8,8)
}
// Height, orbit radius, width, initial azimuth and reveal angle per landmark.
const plans=[
  [g=>pagoda(g,5),138,227,78,.7,.19],
  [sun,104,192,129,.9,.24],
  [theatre,72,216,173,2.47,.26],
  [lotus,84,350,315,-.48,.28],
  [gate,321,539,213,.73,.12],
  [liuhe,135,232,80,1.5,.24],
  [bridge,19,138,126,.24,.19],
  [pavilion,115,180,80,-.77,.28],
  [spire,89,147,50,-.2,.18],
  [tower,236,400,100,.85,.23]
]
export function landmarks(scene,night){
  return sights.map((p,i)=>{
    const [build,height,radius,width,start=.45,pitch=.25]=plans[i]
    const group=new T.Group()
    build(group)
    const m=bake(group)
    m.castShadow=m.receiveShadow=true
    if(i===1)m.material=new T.MeshPhongMaterial({vertexColors:true,side:T.DoubleSide,shininess:46,specular:0xb58841})
    // Uplighting keeps architectural details legible at dusk.
    m.material.onBeforeCompile=shader=>{
      shader.uniforms.eveningLights=night
      if(i===1){
        shader.vertexShader='varying vec3 dome;\n'+shader.vertexShader.replace('#include <begin_vertex>',`
          #include <begin_vertex>
          dome=position-vec3(0.,53.,0.);
        `)
        shader.fragmentShader='varying vec3 dome;\n'+shader.fragmentShader.replace('#include <opaque_fragment>',`
          if(dome.y>-32.45&&length(dome)<48.4){
            vec3 R=inverseTransformDirection(reflect(-normalize(vViewPosition),normal),viewMatrix);
            float t=atan(R.x,R.z);
            vec2 g=vec2(t*11.,R.y*27.);
            float buildings=.035+.31*fract(71.1*sin(floor(t*13.)+.37));
            float windows=step(.4,fract(g.x))*step(.31,fract(g.y));
            float high=smoothstep(buildings-.026,buildings+.04,R.y);
            float panel=fract(sin(dot(floor(vec2(atan(dome.x,dome.z)*9.55,dome.y*.151)),vec2(7.51,17.89)))*253.17);
            vec3 sky=mix(vec3(1.,.89,.64),vec3(.62,.51,.38),smoothstep(.12,.84,R.y));
            vec3 facade=vec3(.29,.195,.094)+windows*vec3(.16,.106,.041);
            vec3 reflection=mix(facade,sky,high);
            vec3 sun=mix(outgoingLight,reflection*vec3(1.,.77,.41),.58)+vec3(.079,.044,.02)*panel;
            sun+=.27*exp(-pow(abs(R.y-.015)*6.,2.))*vec3(1.,.78,.45);
            vec3 glow=vec3(1.,.45,.06)*(.41+.46*panel+.27*high);
            outgoingLight=mix(sun,glow,eveningLights);
          }
          #include <opaque_fragment>`)
      }
      shader.fragmentShader='uniform float eveningLights;\n'+shader.fragmentShader.replace('#include <emissivemap_fragment>',`
        #include <emissivemap_fragment>
        vec3 tint=mix(vec3(.22,.43,.72),vec3(1.,.59,.23),smoothstep(.29,.71,vColor.r-vColor.b+.31));
        totalEmissiveRadiance+=eveningLights*(vColor.rgb*.31+tint*max(.03,vColor.g)*.51);
      `)
    }
    const {x,y}=p.site
    m.position.set(x,0,y)
    if(i===4)m.rotation.y=.88
    if(i===6)m.rotation.y=.93
    scene.add(m)
    const label=textSign(p.name,'#132640','#ffdb78',15)
    label.position.set(x,height+13,y)
    scene.add(label)
    return {p,m,label,height,radius,width,start,pitch}
  })
}
