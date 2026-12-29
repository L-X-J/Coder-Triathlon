import * as T from 'three'
import {reeds} from './riparian.js'
import {bake,bar,batch,box,randomSource,TAU} from './shapes.js'
import {sights,water,roads,blocks} from '../world.js'

// Closed hull, raised bow and stern, pitched canopy and open passenger bays.
// These replace the single solid cabins floating on the lake.
export function pleasureBoat(){
  const g=new T.Group()
  for(let i=-7;i<=7;i++){
    const t=i/7,y=t**4
    const w=4.04-1.93*t**4
    box(g,0x523428,i,-.51+y,0,1.11,1.24,w)
    box(g,0x9a502e,i,.12+y,0,1.1,.27,w+.18)
    box(g,0xe1b678,i,.285+y,0,1.08,.075,w-.21)
  }
  for(const s of [-1,1]){
    box(g,0x733d28,0,.89,s*1.78,10,.13,.14)
    box(g,0x513027,0,2.59,s*1.75,10.1,.36,.21)
    for(let i=-4;i<=4;i+=2){
      box(g,0x824229,i,1.42,s*1.76,.14,2.42,.14)
      box(g,0xbc7251,i,1.95,s*1.76,.22,.14,.23)
    }
    for(let i=-5;i<=5;i++)box(g,0x7c4426,i,.72,s*1.77,.08,.55,.08)
    box(g,0x40423c,0,3.13,s*1.02,10.7,.19,2.32).rotation.x=.36*s
    box(g,0x7e4624,0,2.74,s*2.07,10.84,.19,.11)
    bar(g,0x905838,[-1,.8,s*1.7],[-3,-.65,s*3.4],.079,5)
  }
  box(g,0x67523a,0,3.52,0,10.87,.21,.25)
  return bake(g)
}

function embankment(scene,rings){
  const xyz=[],index=[],colors=[]
  const bands=[[-1.2,-1.8,0x515445],[-.54,-.83,0x736f5d],[.23,.01,0x969278],[3.8,-.25,0x718052],[8,-1.55,0x56613b]]
  for(const ring of rings){
    const count=ring.length,base=xyz.length/3
    for(let i=0;i<count;i++){
      // The OSM shore has opposite winding on islands. A right-handed
      // perpendicular always points towards land, including inside holes.
      const [x,z]=ring[i],[u,v]=ring[(i+count-1)%count],[a,b]=ring[(i+1)%count]
      const norm=Math.hypot(a-u,b-v)||1
      for(let j=0;j<bands.length;j++){
        const [d,height,tint]=bands[j]
        xyz.push(x+d*(b-v)/norm,height,z-d*(a-u)/norm)
        colors.push(...new T.Color(tint).toArray())
        if(!j)continue
        const p=base+i*bands.length+j,q=base+((i+1)%count)*bands.length+j
        index.push(p-1,q,p,p-1,q-1,q)
      }
    }
  }
  const geo=new T.BufferGeometry()
  geo.setAttribute('position',new T.Float32BufferAttribute(xyz,3))
  geo.setAttribute('color',new T.Float32BufferAttribute(colors,3))
  geo.setIndex(index);geo.computeVertexNormals()
  const bank=new T.Mesh(geo,new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide}))
  bank.receiveShadow=true
  scene.add(bank)
}

// The far tree line absorbs the silhouettes of the bare, simplified islands.
// Nearby branches use the same cutout material as park trees.
export function lakeGardens(scene,wet,busy,tree,trees,pieces,relief){
  const random=randomSource(7893)
  const rock=batch(scene,new T.DodecahedronGeometry(1),new T.MeshLambertMaterial(),280,325)
  const shore=water.find(([outer])=>outer.some(([u,v])=>u<2500&&v>5500&&v<8500)&&outer.some(([u,v])=>u>5000&&u<5800&&v<6100))
  if(!shore)return
  embankment(scene,shore)
  const tones=[0x49653c,0x678041,0x516636,0x5d7345,0x63753a,0x405d40]
  const tint=()=>tones[Math.floor(random()*tones.length)]
  for(const ring of shore)for(let j=0;j<ring.length;j++){
    const [x,z]=ring[j],[a,b]=ring[(j+1)%ring.length]
    const span=Math.hypot(a-x,b-z)
    for(let i=5;i<span;i+=11+random()*6){
      const inset=2+random()*4
      const u=x+((a-x)*i+(b-z)*inset)/span
      const v=z+((b-z)*i-(a-x)*inset)/span
      if(busy(u,v)||Math.hypot(u-4525,v-5445)<58)continue
      if(!wet(u,v)){
        const h=9+random()*9
        tree(u,v,h,random()<.06?2:0)
        if(random()<.54)trees(u+4,.69,v-1,6,2,4,tint(),u)
      }
      for(let k=0;k<3;k++){
        const r=1.03+random()*1.5
        rock(u+(random()-.5)*9,-.87,v+(random()-.5)*6,r,r*.69,r*.92,k%2?0x82755d:0x807f70,i)
      }
    }
  }
  // Dense, uneven woodland around Sunset Hill and the foot of Baoshi Hill.
  // Reserve the stairs, the terrace and all motor routes.
  for(const id of [0,8]){
    const {x,y:z}=sights[id].site
    const radius=id===0?254:182
    const count=id===0?960:380
    for(let i=0;i<count;i++){
      const a=random()*TAU,d=(id===0?41:23)+random()*radius
      const u=x+d*Math.cos(a),v=z+d*Math.sin(a)
      if(wet(u,v)||busy(u,v)||id===0&&Math.abs(x-u)<12&&v>z&&v<z+117)continue
      const ground=id===0&&d<78?Math.min(15.5,(78-d)*.445)-.73:Math.max(-1.31,relief?.(u,v)??-2)
      const h=8+random()*14
      if(i%3===0&&d>72)tree(u,v,h,random()<.13?1:0,ground)
      else{
        const scale=.74+random()*.52
        trees(u,ground+h*.38,v,h*.51*scale,h*.44,h*.56,tint(),a)
        trees(u+2,ground+h*.64,v-3,h*.31,h*.32,h*.34,tint(),a+.8)
      }
    }
  }
  // Irregular reeds, flowering borders and a stone revetment on Bai Causeway.
  for(const [a,b] of [[[4408,5594],[4488,5494]],[[4561,5396],[4579,5366]]]){
    const length=Math.hypot(b[0]-a[0],b[1]-a[1]),dx=(b[0]-a[0])/length,dz=(b[1]-a[1])/length
    const angle=-Math.atan2(dz,dx)
    for(const side of [-1,1]){
      const half=a[0]===4408?14.27:8.09
      for(let d=0;d<length;d+=1.5){
        const x=a[0]+dx*d-dz*side*half,z=a[1]+dz*d+dx*side*half
        rock(x,-.73,z,1.08+random(),.7+random()*.43,1.3+random(),d%4?0x7d7560:0x857e74,d)
        if(random()>.4)trees(x,.41+random()*.22,z,1.47,.83,1.41,tint(),d)
        if(d%3===0)pieces(x-dz*side*-.57,.13,z+dx*side*-.57,3.04,.64,.65,0xac9b81,angle)
      }
    }
  }
  reeds(scene,shore[0],rock,busy,tree,trees)
  rock.finish()
}

// Landscape relief only. A softened exclusion zone keeps the ground below
// the original flat roads, shop entrances and mapped building footprints.
export function southernHills(scene,wet,trees){
  const rng=randomSource(2039)
  const peaks=[
    [4030,9970,830,750,196],[3770,9480,650,504,139],[4300,9320,465,480,103],
    [4730,10470,700,680,175],[5130,9600,585,905,146],[5210,8890,370,547,73],
    [5410,8260,372,413,48],[5050,8460,242,260,31],[3280,9740,535,740,86]
  ]
  const lanes=roads.filter(e=>Math.min(e.a.x,e.b.x)<6130&&Math.max(e.a.x,e.b.x)>2590&&
    Math.min(e.a.y,e.b.y)<11500&&Math.max(e.a.y,e.b.y)>7400)
  const sites=blocks.filter(([x,z])=>x>2600&&x<6150&&z>7440&&z<11530)
    .map(([x,z,w,d])=>[x,z,Math.hypot(w,d)*.5])
  const spacing=19,nx=172,nz=182
  const xyz=[],uv=[],index=[],colors=[],tint=new T.Color(),light=new T.Color(0x718346)
  const range=T.MathUtils.smoothstep
  for(let j=0;j<nz;j++)for(let i=0;i<nx;i++){
    const x=2640+i*spacing,z=7750+j*spacing
    let height=0
    for(const [u,v,w,d,h] of peaks){
      const r=1-((u-x)/w)**2-((v-z)/d)**2
      if(r>0)height=Math.max(height,h*r*r)
    }
    if((height>0||x>3440&&x<5400&&z>8620&&z<9660)&&!wet(x,z)){
      let clearance=1e5
      for(const e of lanes){
        const t=T.MathUtils.clamp((x-e.a.x)*e.dx+(z-e.a.y)*e.dy,0,e.length)
        clearance=Math.min(clearance,(x-e.a.x-e.dx*t)**2+(z-e.a.y-e.dy*t)**2)
      }
      clearance=Math.sqrt(clearance)-58
      for(const [u,v,r] of sites){
        if(Math.abs(u-x)<350&&Math.abs(v-z)<350)clearance=Math.min(clearance,Math.hypot(x-u,z-v)-r-29)
      }
      height*=range(clearance,0,166)*(.91+.092*Math.sin(.021*x+.014*z)+.041*Math.cos(.053*x-.019*z))
      if(height<=4&&clearance>-6&&rng()<.48){
        const h=6+rng()*9
        trees(x+10*rng(),h*.47,z+10*rng(),h,h*.75,h*.96,rng()>.5?0x425e36:0x58713a,rng()*TAU)
      }
    }else height=0
    const forest=range(height,0,11)
    const canopy=rng()
    const k=xyz.length/3
    const ground=height-2.1+canopy*forest*6.5
    xyz.push(x,ground,z)
    if(ground>2&&rng()<.29)trees(x,ground+6,z,14,10,17,rng()>.5?0x4d6936:0x617e4c,i)
    uv.push(x/31,z/31)
    tint.set(0x375133).lerp(light,canopy*.69)
    tint.multiplyScalar(.78+forest*.34)
    colors.push(...tint.toArray())
    if(i&&j&&[k,k-1,k-nx,k-nx-1].some(v=>xyz[v*3+1]>-1.5))index.push(k,k-nx,k-1,k-1,k-nx,k-nx-1)
  }
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(xyz,3))
  g.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
  g.setAttribute('color',new T.Float32BufferAttribute(colors,3))
  g.setIndex(index);g.computeVertexNormals()
  const mat=new T.MeshLambertMaterial({vertexColors:true,map:scene.userData.maps.grass?.value??null})
  if(mat.map)mat.color.multiplyScalar(4.9)
  const m=new T.Mesh(g,mat)
  m.receiveShadow=true
  scene.add(m)
}
