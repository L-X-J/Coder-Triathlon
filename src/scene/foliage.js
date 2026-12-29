import * as T from 'three'
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'
import {randomSource,TAU} from './shapes.js'
import treeFile from './materials/plane_tree.glb?url'
import leavesFile from './materials/plane_leaves.webp'
import leavesNormal from './materials/plane_leaves_normal.webp'
import barkFile from './materials/plane_bark.webp'
import barkNormal from './materials/plane_bark_normal.webp'

// The two authored LODs share the same textures. Street generation still
// builds a lightweight crown for the distance and for failed downloads.
export async function prepareTrees(scene){
  if(scene.userData.software)return
  const loader=new T.TextureLoader()
  const load=async(url,color=false)=>{
    const t=await loader.loadAsync(url)
    t.flipY=false
    t.wrapS=t.wrapT=T.RepeatWrapping
    t.anisotropy=2
    if(color)t.colorSpace=T.SRGBColorSpace
    return t
  }
  try{
    const [model,leaves,leafRelief,bark,barkRelief]=await Promise.all([
      new GLTFLoader().loadAsync(treeFile),load(leavesFile,true),load(leavesNormal),load(barkFile,true),load(barkNormal)
    ])
    scene.userData.planeTree={model:model.scene,leaves,leafRelief,bark,barkRelief}
  }catch{ /* The generated canopy is also available offline. */ }
}

// Irregular, bent fans share a mipmapped spray. Normals follow the envelope
// rather than the card, so adjacent sprays read as one volume in sunlight.
export function treeCrown(low){
  if(low)return new T.IcosahedronGeometry(1,1)
  const random=randomSource(691),p=[],n=[],uv=[],idx=[]
  for(let i=0;i<13;i++){
    const a=2.4*i,y=(i+.5)/6.5-1,r=Math.sqrt(1-y*y)
    const axis=new T.Vector3(Math.cos(a)*r,y,Math.sin(a)*r)
    const left=new T.Vector3(-Math.sin(a),0,Math.cos(a))
    const out=new T.Vector3().crossVectors(left,axis)
    const width=.63+random()*.33,l=.71+random()*.39
    const reach=.29+random()*.43
    for(const [x,z] of [[-1,-1],[1,-1],[1,1],[-1,1],[0,0]]){
      const point=axis.clone().multiplyScalar(x?reach:reach+.26)
        .addScaledVector(left,x*width).addScaledVector(out,z*l)
      point.y+=.23*(random()-.5)
      p.push(point.x,point.y,point.z)
      n.push(...point.addScaledVector(axis,.4).normalize().toArray())
      uv.push(.5+x*.5,.5+z*.5)
    }
    const j=i*5
    for(let k=0;k<4;k++)idx.push(j+k,j+4,j+(k+1)%4)
  }
  const geometry=new T.BufferGeometry()
  geometry.setAttribute('position',new T.Float32BufferAttribute(p,3))
  geometry.attributes.position.name='crown'
  geometry.setAttribute('normal',new T.Float32BufferAttribute(n,3))
  geometry.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
  geometry.setIndex(idx)
  return geometry
}

export function treeTrunk(low){
  if(low)return new T.CylinderGeometry(.48,1,1,7)
  const p=[],uv=[],idx=[],random=randomSource(719)
  // Sweep the trunk and forks in metres before applying the narrow trunk
  // transform. Open ends are buried in adjacent wood or the leaf clusters.
  function sweep(nodes,sides){
    let start=p.length/3
    for(let i=0;i<nodes.length;i++){
      const [x,y,z,r]=nodes[i]
      for(let j=0;j<=sides;j++){
        const t=j/sides
        p.push(x+r*Math.cos(t*TAU),y,z+r*Math.sin(t*TAU))
        uv.push(t,y+.5)
        if(i&&j){
          const a=start+j,b=a-sides-1
          idx.push(b-1,a-1,b,b,a-1,a)
        }
      }
      start+=sides+1
    }
  }
  sweep([[0,-.5,0,1.45],[.03,-.39,.05,.94],[-.18,-.13,.17,.8],[.02,.03,.12,.76],[.39,.33,-.24,.45],[-.06,.61,-.6,.19]],8)
  for(let i=0;i<6;i++){
    const a=2.4*i,c=Math.cos(a),s=Math.sin(a),reach=3.5+random()*3.3
    const x=c*reach,z=s*reach,y=.22+i*.049
    sweep([[0,-.06+i*.044,0,.58],[x*.53,y-.09,z*.53,.45],[x,y,z,.34],[x+c*4,y+.28,z+s*4,.09]],5)
    for(const d of [-.9,.9])sweep([[x,y,z,.29],[x+Math.cos(a+d)*6,y+.16+random()*.18,z+Math.sin(a+d)*6,.076]],4)
  }
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(p,3))
  g.attributes.position.name='trunk'
  g.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
  g.setIndex(idx);g.computeVertexNormals()
  return g
}

let spray
function branchMap(){
  if(spray)return spray
  const canvas=document.createElement('canvas')
  canvas.width=canvas.height=512
  const c=canvas.getContext('2d'),rng=randomSource(600)
  c.translate(256,256)
  for(let i=0;i<19;i++){
    c.save()
    c.rotate(i*2.4)
    const length=126+rng()*88
    c.lineWidth=3
    c.strokeStyle='#50452e'
    c.beginPath();c.moveTo(-6,0);c.quadraticCurveTo(length*.47,16,length,0);c.stroke()
    for(let j=0;j<9;j++){
      c.save()
      c.translate((.17+j*.098)*length,6)
      c.rotate((j%2?1:-1)*(.63+rng()*.72))
      const end=33+rng()*32
      c.strokeStyle='#786643';c.lineWidth=1.7
      c.beginPath();c.moveTo(0,0);c.lineTo(end,0);c.stroke()
      for(let k=0;k<11;k++){
        const l=(k%2?1:-1)*(.3+rng()*1.25),at=rng()*end
        const v=Math.floor(72+rng()*109+j*6)
        c.fillStyle='rgb('+v+','+(v+8)+','+(v*.83)+')'
        c.beginPath();c.ellipse(at+Math.cos(l)*9,Math.sin(l)*11,8+rng()*9,4+rng()*5,l,0,TAU);c.fill()
      }
      c.restore()
    }
    c.restore()
  }
  spray=new T.CanvasTexture(canvas)
  return spray
}

function transmitted(shader,data){
  Object.assign(shader.uniforms,{sunAxis:data.sun,streetNight:data.night})
  shader.fragmentShader='uniform vec3 sunAxis; uniform float streetNight;\n'+shader.fragmentShader
    .replace('#include <opaque_fragment>',`
      vec3 forwardLight=inverseTransformDirection(normalize(vViewPosition),viewMatrix);
      float through=pow(max(0.,dot(-forwardLight,sunAxis)),4.);
      outgoingLight+=diffuseColor.rgb*vec3(1.28,1.07,.65)*(.28+through*.99)*(1.-streetNight);
      #include <opaque_fragment>`)
}

export function foliage(scene){
  if(scene.userData.software)return new T.MeshLambertMaterial()
  const mat=new T.MeshLambertMaterial({map:branchMap(),side:T.DoubleSide,alphaTest:.24,alphaToCoverage:true})
  mat.onBeforeCompile=shader=>{
    transmitted(shader,scene.userData)
    shader.uniforms.windTime=scene.userData.season
    shader.vertexShader='uniform float windTime; varying float shade;\n'+shader.vertexShader.replace('#include <begin_vertex>',`
      #include <begin_vertex>
      float gust=dot(instanceMatrix[3].xz,vec2(.148,.331))+windTime*1.54;
      transformed.xz+=vec2(.026,.012)*sin(gust+position.x*1.55+position.z)*(.65+.4*position.y);
      shade=.44+.68*smoothstep(-.83,.81,position.y);`)
    shader.fragmentShader='varying float shade;\n'+shader.fragmentShader
      .replace('#include <color_fragment>','#include <color_fragment>\ndiffuseColor.rgb*=vec3(.95,1.08,1.14)*shade;')
  }
  return mat
}

function sway(shader,data){
  shader.uniforms.windTime=data.season
  shader.uniforms.storm=data.rainLevel
  shader.vertexShader='attribute vec4 _wind;uniform float windTime,storm;\n'+shader.vertexShader.replace('#include <begin_vertex>',`
    #include <begin_vertex>
    float phase=dot(instanceMatrix[3].xz,vec2(.047,.113));
    float gust=sin(windTime*1.47+phase)+.46*sin(windTime*2.53-phase*.57);
    float flutter=sin(dot(position,vec3(.73,.74,.4))+windTime*5.12)*_wind.z;
    transformed+=vec3(.34,.062,.13)*(gust*_wind.x+.25*flutter)*(1.+storm*1.2);`)
}

// A single buffer for tufts at the roots, with scattered fallen leaves on
// the paving. It follows the street rather than the tree's random rotation.
function treePit(){
  const rng=randomSource(874),p=[],colors=[],idx=[]
  function fan(x,y,z,a,w,h,c){
    const u=Math.cos(a)*w,v=Math.sin(a)*w,i=p.length/3
    p.push(x-u,y,z-v,x+u,y,z+v,x-v*1.4,y+h*.83,z+u*1.4,x-v*3.2,y+h,z+u*3.2)
    const shade=c.clone().multiplyScalar(.38)
    colors.push(...shade.toArray(),...shade.toArray(),...c.toArray(),...c.toArray())
    idx.push(i,i+1,i+2,i+2,i+1,i+3)
  }
  for(let i=0;i<26;i++){
    const a=i*2.4,d=.34+rng()*.34
    for(let j=0;j<8;j++){
      const col=new T.Color(j%3?0x759449:0x557345).multiplyScalar(.61+.64*rng())
      fan(Math.cos(a)*d,.272,Math.sin(a)*d,rng()*TAU,.011+rng()*.044,.08+rng()*.19,col)
    }
  }
  for(let i=0;i<35;i++){
    const l=.8+rng()**2*4
    const c=new T.Color(i%3?0xb38849:0x968649).multiplyScalar(.46+.66*rng())
    fan(l*(i%2?1:-1),.247,2.27*rng()-1.135,TAU*rng(),.023+rng()*.031,.016,c)
  }
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(p,3))
  g.setAttribute('color',new T.Float32BufferAttribute(colors,3))
  g.setIndex(idx);g.computeVertexNormals()
  return g
}

// A small clump, repeated along the length of a planter without stretching
// the blades. Folded pairs of leaves are lit independently on either side.
function planting(){
  const rng=randomSource(43),p=[],c=[],idx=[]
  function leaf(x,y,z,t,w,h,l,color){
    const i=p.length/3,dx=Math.cos(t),dz=Math.sin(t)
    p.push(x,y,z,x+dx*l*.5+dz*w,y+h*.61,z+dz*l*.5-dx*w,x+dx*l,y+h,z+dz*l,
      x+dx*l*.35-dz*w,y+h*.72,z+dz*l*.35+dx*w)
    const rgb=new T.Color(color).multiplyScalar((.6+.46*rng())*(.69+Math.max(y,0)*.84))
    const darker=rgb.clone().multiplyScalar(.54)
    c.push(...darker.toArray(),...rgb.toArray(),...rgb.toArray(),...darker.toArray())
    idx.push(i,i+2,i+1,i,i+3,i+2)
  }
  for(let i=0;i<116;i++){
    const a=i*2.4,r=Math.sqrt(rng())*.41
    const x=r*Math.cos(a),z=r*Math.sin(a),y=.11+(.21+.12*rng())*Math.sqrt(1-r*r*5.7)-.14*rng()
    leaf(x*.6,-.07,z*.6,a,.025,y+.13,r*.4,0x415228)
    for(let j=0;j<3;j++){
      const t=a+j*2.09
      const fall=r*Math.cos(t-a)
      leaf(x,y,z,t,.028+rng()*.035,.06+.08*rng()-.36*fall,.067+.12*rng(),j%3?0x648141:0x79953f)
    }
    if(i%11===0){
      for(let j=0;j<6;j++)leaf(x,y+.12,z,j*TAU/6,.026,.053,.062,j%2?0xe2b199:0xeacec1)
    }
  }
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(p,3))
  g.setAttribute('color',new T.Float32BufferAttribute(c,3))
  g.setIndex(idx);g.computeVertexNormals()
  return g
}

// Both depth and colour passes use the main camera's selection. A mirror
// camera must never expose a second, overlapping copy of a street tree.
function replaceNear(mat,selection,depth){
  const compile=mat.onBeforeCompile,key=mat.customProgramCacheKey()
  mat.customProgramCacheKey=()=>key+'-street-lod'
  mat.onBeforeCompile=function(shader,renderer){
    compile.call(this,shader,renderer)
    shader.uniforms.grove=selection
    const attr=depth?'attribute vec4 footprint; attribute vec3 envelope;':''
    shader.vertexShader=attr+'uniform vec4 grove;\n'+shader.vertexShader.replace('#include <project_vertex>',`
      #include <project_vertex>
      vec2 delta=footprint.xy-grove.xy;
      if((abs(envelope.x-1.625)<.001&&dot(delta,delta)<grove.z)||
         (envelope.z<1.5&&dot(delta,delta)<grove.w))gl_Position=vec4(3.,3.,3.,1.);
    `)
  }
}

export function streetTrees(scene){
  const data=scene.userData,tree=data.planeTree
  if(!tree)return
  const selection={value:new T.Vector4()},materials=new Map(),bins=[]
  for(const cell of data.cells){
    const type=cell.geometry?.attributes.position?.name
    if(type!=='trunk'&&type!=='crown')continue
    const mat=cell.material
    if(!materials.has(mat)){
      const depth=new T.MeshDepthMaterial({depthPacking:T.RGBADepthPacking,map:mat.map,alphaTest:mat.alphaTest})
      replaceNear(mat,selection,false)
      replaceNear(depth,selection,true)
      materials.set(mat,depth)
    }
    cell.customDepthMaterial=materials.get(mat)
    bins.push(cell)
  }
  const capacity=128
  const leafMat=new T.MeshStandardMaterial({vertexColors:true,map:tree.leaves,normalMap:tree.leafRelief,
    normalScale:new T.Vector2(.39,.39),side:T.DoubleSide,alphaTest:.36,alphaToCoverage:true,roughness:.77})
  const woodMat=new T.MeshStandardMaterial({vertexColors:true,map:tree.bark,normalMap:tree.barkRelief,roughness:.88})
  const groups=[[],[]]
  for(const leaves of [true,false]){
    const mat=leaves?leafMat:woodMat
    mat.customProgramCacheKey=()=>leaves?'plane-leaves':'plane-wood'
    mat.onBeforeCompile=shader=>{
      sway(shader,data)
      if(leaves)transmitted(shader,data)
    }
    const depth=new T.MeshDepthMaterial({depthPacking:T.RGBADepthPacking,map:leaves?mat.map:null,alphaTest:mat.alphaTest})
    depth.onBeforeCompile=shader=>sway(shader,data)
    for(const [i,lod] of groups.entries()){
      const geo=tree.model.getObjectByName((leaves?'leaves':'bark')+i).geometry
      const m=new T.InstancedMesh(geo,mat,i&&leaves?2*capacity:capacity)
      m.customDepthMaterial=depth
      m.castShadow=m.receiveShadow=true
      m.instanceMatrix.setUsage(T.DynamicDrawUsage)
      m.count=0;scene.add(m);lod.push(m)
    }
  }
  const base=new T.InstancedMesh(treePit(),new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide}),capacity)
  base.receiveShadow=true
  scene.add(base)
  const shrubs=new T.InstancedMesh(planting(),new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide}),480)
  shrubs.receiveShadow=shrubs.castShadow=true
  scene.add(shrubs)
  const obj=new T.Object3D(),color=new T.Color()
  let lastQuality=-1,lastHeight=0
  data.updateTrees=camera=>{
    const q=data.quality.value,{x,y,z}=camera.position
    if(q===lastQuality&&(x-selection.value.x)**2+(z-selection.value.y)**2+(y-lastHeight)**2<1.5)return
    lastQuality=q;lastHeight=y
    const near=[0,0,26,50][q],reach=Math.sqrt(Math.max(0,[0,43,78,126][q]**2-(y-7)**2))
    const hedgeLimit=Math.max(0,[0,17,30,45][q]**2-y*y)
    const visible=[]
    shrubs.count=0
    if(reach)for(const cell of bins){
      const {center,radius}=cell.boundingSphere
      const {position,footprint,envelope}=cell.geometry.attributes
      const hedge=position.name==='crown'
      if((center.x-x)**2+(center.z-z)**2>((hedge?Math.sqrt(hedgeLimit):reach)+radius)**2)continue
      for(let j=0;j<cell.count;j++){
        if(hedge&&envelope.getZ(j)>=1.5)continue
        const u=footprint.getX(j),v=footprint.getY(j),r2=(u-x)**2+(v-z)**2
        if(hedge){
          if(r2>=hedgeLimit)continue
          const a=cell.instanceMatrix.array,w=2*envelope.getX(j),d=2*envelope.getY(j)
          // Planter centres and rims match the three verge sizes in streets().
          const width=w>4?5.87:w>3?5.24:w
          const n=Math.ceil(width/.74),h=a[16*j+5],bottom=w>4?.51:w>1?.384:.64
          const dx=footprint.getZ(j),dz=-footprint.getW(j)
          for(let k=0;k<n&&shrubs.count<shrubs.instanceMatrix.count;k++){
            const t=((k+.5)/n-.5)*width
            obj.position.set(u+dx*t,bottom,v+dz*t)
            obj.scale.set(d*1.2,h*(1.52+.19*Math.cos(k+u)),d*1.2)
            obj.rotation.y=k*2.4+u
            obj.updateMatrix()
            shrubs.setMatrixAt(shrubs.count++,obj.matrix)
          }
          continue
        }
        if(r2<reach*reach)visible.push({r2,u,v,j,cell})
      }
    }
    visible.sort((a,b)=>a.r2-b.r2)
    const limit=visible[capacity]?.r2??reach*reach
    selection.value.set(x,z,limit,hedgeLimit)
    base.count=0
    for(const lod of groups)for(const m of lod)m.count=0
    for(const {r2,u,v,j,cell} of visible){
      if(r2>=limit)break
      const a=cell.instanceMatrix.array,k=j*16
      const target=data.sightLine.value
      const dx=target.x-x,dz=target.z-z
      const t=T.MathUtils.clamp(((u-x)*dx+(v-z)*dz)/Math.max(.01,dx*dx+dz*dz),0,1)
      if((u-x-dx*t)**2+(v-z-dz*t)**2<2&&y+(target.y-y)*t<12)continue
      const twist=Math.atan2(a[k+8],a[k]),scale=a[k+5]/(22.46*.64)
      const width=scale*(.94+.21*Math.cos(u*.13+v))
      obj.position.set(u,.22,v);obj.rotation.y=twist;obj.scale.set(width,scale*1.16,width)
      obj.updateMatrix()
      const brightness=1.24+.23*Math.sin(u+v*.83)
      color.setRGB(brightness*1.12,brightness,1.04)
      const lod=groups[r2+(y-7)**2<near*near?0:1]
      for(const m of lod){
        m.setMatrixAt(m.count,obj.matrix)
        if(m.material===leafMat)m.setColorAt(m.count,color)
        m.count++
      }
      if(lod===groups[1]){
        // Restore crown coverage at distance, where mipmapping removes
        // some fine twigs from the sparsest leaf mesh.
        obj.rotation.y+=2.21
        obj.scale.y*=.95
        obj.updateMatrix()
        lod[0].setMatrixAt(lod[0].count,obj.matrix)
        lod[0].setColorAt(lod[0].count++,color)
      }
      if(r2<42*42){
        const {footprint}=cell.geometry.attributes
        obj.position.y=0;obj.scale.setScalar(1)
        obj.rotation.y=Math.atan2(footprint.getW(j),footprint.getZ(j))
        obj.updateMatrix()
        base.setMatrixAt(base.count++,obj.matrix)
      }
    }
    for(const m of [base,shrubs,...groups[0],...groups[1]]){
      m.visible=m.count>0
      if(!m.visible)continue
      m.instanceMatrix.needsUpdate=true
      if(m.instanceColor)m.instanceColor.needsUpdate=true
      m.computeBoundingSphere()
    }
  }
}
