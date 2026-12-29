import * as T from 'three'
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'
import file from './materials/garden_trees.glb?url'
import {batch,randomSource,TAU} from './shapes.js'

const textures=import.meta.glob('./materials/garden_*.webp',{eager:true,import:'default'})
export async function gardenAssets(data,load){
  const library={}
  const photos=Object.entries(textures).map(async([path,url])=>{
    const key=path.split('/garden_')[1].split('.')[0]
    library[key]=await load(url,!key.endsWith('normal'))
  })
  const [glb]=await Promise.all([new GLTFLoader().loadAsync(file),...photos])
  const species={}
  for(const name of ['ginkgo','evergreen','bamboo','shoots']){
    species[name]={
      model:glb.scene,leaves:library[name+'_leaves'],leafRelief:library[name+'_leaves_normal'],
      bark:library[name+'_bark'],barkRelief:library[name+'_bark_normal']
    }
  }
  data.gardens=species
}

// The beech branching scaffold is reshaped into a spreading camphor or a
// compact sweet olive. Preserve the shared root, including in the depth pass.
function wind(shader,data){
  shader.uniforms.windTime=data.season
  shader.uniforms.storm=data.rainLevel
  shader.vertexShader='attribute vec4 _wind;uniform float windTime,storm;\n'+shader.vertexShader.replace('#include <begin_vertex>',`
    #include <begin_vertex>
    vec2 foot=instanceMatrix[3].xz;
    float phase=dot(foot,vec2(.047,.113));
    float kind=sin(phase*3.17);
    float crown=smoothstep(.3,13.,position.y);
    float lean=sin(phase*7.74);
    transformed.xz*=1.+crown*(vec2(.17,-.092)*kind+.084*sin(position.y*.54+phase));
    transformed.xz+=vec2(.061*lean,.034*kind)*max(position.y-.6,0.)*crown;
    transformed.y+=.088*position.z*kind*crown;
    float gust=sin(windTime*1.47+phase)+.52*sin(windTime*2.37-phase*.57);
    float branch=sin(phase*2.1+windTime*2.85+position.x*.77+position.z*.29);
    float flutter=sin(dot(position,vec3(.73,.74,.4))+windTime*5.12)*_wind.z;
    transformed+=vec3(.34,.062,.13)*(gust*_wind.x*(.94+.36*kind)+.32*branch*_wind.y+.21*flutter)*(1.+storm*.95);`)
}

// One complementary mask for both LODs. The main view, sun shadow and
// reflection cameras all select the same transition bands on the CPU.
export function coverage(shader,attrs,expression){
  shader.vertexShader=attrs+'varying float coverageWeight;\n'+shader.vertexShader.replace('#include <project_vertex>',`
    #include <project_vertex>
    coverageWeight=${expression};
    if(coverageWeight==0.)gl_Position=vec4(3.,3.,3.,1.);`)
  shader.fragmentShader='varying float coverageWeight;\n'+shader.fragmentShader.replace('#include <clipping_planes_fragment>',`
    #include <clipping_planes_fragment>
    if(abs(coverageWeight)<.9999){
      float dither=fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));
      if(coverageWeight>=0.?dither>=coverageWeight:dither<1.+coverageWeight)discard;
    }`)
}

export function transmitted(shader,data){
  Object.assign(shader.uniforms,{sunAxis:data.sun,streetNight:data.night,directSun:data.sunPower})
  shader.fragmentShader='uniform vec3 sunAxis; uniform float streetNight,directSun;\n'+shader.fragmentShader
    .replace('#include <opaque_fragment>',`
      vec3 forwardLight=inverseTransformDirection(normalize(vViewPosition),viewMatrix);
      vec3 leafAxis=inverseTransformDirection(normal,viewMatrix);
      float through=pow(max(0.,dot(-forwardLight,sunAxis)),3.);
      float vein=.24+.76*abs(dot(leafAxis,sunAxis));
      float attenuation=clamp(dot(reflectedLight.directDiffuse,vec3(1.7,2.3,1.2)),.15,1.);
      outgoingLight+=diffuseColor.rgb*vec3(1.07,1.17,.78)*(.115*(1.-streetNight)
        +directSun*vein*(.24+through*1.38)*(.46+.54*attenuation));
      // Street fittings point down. Bound the point-light approximation
      // where leaf sprays intersect the top of a luminaire.
      float peak=max(max(outgoingLight.r,outgoingLight.g),outgoingLight.b);
      vec3 litLeaf=outgoingLight/(1.+peak*4.9);
      vec3 limit=.005+(.57+.51*abs(leafAxis.y))*diffuseColor.rgb;
      outgoingLight=mix(outgoingLight,min(litLeaf,limit),streetNight);
      #include <opaque_fragment>`)
}

export function streetLibrary(scene,capacity){
  const data=scene.userData
  const nursery={plane:data.planeTree}
  if(data.gardens)Object.assign(nursery,{ginkgo:data.gardens.ginkgo,evergreen:data.gardens.evergreen})
  const library={},all=[]
  for(const [name,tree] of Object.entries(nursery)){
    const groups=library[name]=[[],[]]
    for(const leaves of [true,false]){
      const mat=new T.MeshStandardMaterial(leaves?{vertexColors:true,map:tree.leaves,normalMap:tree.leafRelief,
        normalScale:new T.Vector2(.49,.49),side:T.DoubleSide,alphaTest:.34,alphaToCoverage:true,roughness:.72}:
        {vertexColors:true,map:tree.bark,normalMap:tree.barkRelief,roughness:.89})
      const depth=new T.MeshDepthMaterial({depthPacking:T.RGBADepthPacking,map:leaves?mat.map:null,alphaTest:mat.alphaTest})
      for(const pass of [mat,depth]){
        pass.customProgramCacheKey=()=>leaves?'leaf-wind':'wood-wind'
        pass.onBeforeCompile=shader=>{
          wind(shader,data)
          coverage(shader,'attribute float lodMix;','lodMix')
          if(pass===mat&&leaves)transmitted(shader,data)
        }
      }
      for(const [i,lod] of groups.entries()){
        const part=leaves?'leaves':'bark'
        const geo=tree.model.getObjectByName(name==='plane'?part+i:name+'_'+part+i*2).geometry
        const m=new T.InstancedMesh(geo,mat,i&&leaves?2*capacity:capacity)
        geo.setAttribute('lodMix',new T.InstancedBufferAttribute(new Float32Array(m.instanceMatrix.count),1).setUsage(T.DynamicDrawUsage))
        m.customDepthMaterial=depth
        m.castShadow=m.receiveShadow=true
        m.instanceMatrix.setUsage(T.DynamicDrawUsage)
        m.count=0;scene.add(m);lod.push(m);all.push(m)
      }
    }
  }
  return {library,all}
}

// Vary species by block and planting row. Avenues keep several matching
// trees in succession and the smaller cultivars stay inside a single bay.
export function streetTree(library,obj,color,u,v,h,twist,range,near,limit){
  const row=Math.cos(Math.floor((u+v)*.0123)*2.198)
  const cultivar=Math.sin(u*1.74+v*.28)
  const small=row<-.67&&cultivar<-.27
  const ginkgo=library.ginkgo&&row>.66
  const evergreen=library.evergreen&&!ginkgo&&(row<-.21||cultivar<-.63)
  const stock=ginkgo?library.ginkgo:evergreen?library.evergreen:library.plane
  const height=h*(ginkgo?1.19:evergreen?small?.84:1.07:1.22)
  const scale=height/(ginkgo?13.6:evergreen?25:22.46)
  const width=scale*(.97+.14*Math.cos(u*.13+v))*(evergreen?small?1.35:1.21:1)
  obj.position.set(u,.22,v);obj.rotation.y=twist;obj.scale.set(width,scale,width*(1.+.12*cultivar))
  obj.updateMatrix()
  const brightness=1.09+.19*Math.sin(u+v*.83)
  if(ginkgo)color.setRGB(.22+.09*cultivar,.51+.07*cultivar,.62)
  else if(evergreen)color.setRGB(.77+.09*cultivar,1.06,1.34)
  else color.setRGB(1.01+.09*cultivar,1.08,1.04)
  color.multiplyScalar(brightness)
  const blend=near?T.MathUtils.smoothstep(range,near*.86,near*1.14):1
  const outer=T.MathUtils.smoothstep(range,limit*.82,limit)
  function instance(m,weight,leaf){
    m.setMatrixAt(m.count,obj.matrix)
    if(leaf)m.setColorAt(m.count,color)
    m.geometry.attributes.lodMix.setX(m.count++,weight)
  }
  if(blend<1)stock[0].forEach((m,i)=>instance(m,1-blend,i===0))
  if(blend>0){
    const weight=outer?1-outer:-blend
    stock[1].forEach((m,i)=>instance(m,weight,i===0))
    if(!evergreen){
      obj.rotation.y+=2.21;obj.scale.y*=.95;obj.updateMatrix()
      instance(stock[1][0],weight,true)
    }
  }
}

export function bamboo(scene,wet,busy){
  const data=scene.userData
  if(!data.gardens)return
  const rng=randomSource(723)
  for(const name of ['bamboo','shoots']){
    const tree=data.gardens[name]
    const mat=new T.MeshLambertMaterial({vertexColors:true,map:tree.leaves,alphaTest:.37,alphaToCoverage:true,side:T.DoubleSide})
    mat.onBeforeCompile=shader=>{wind(shader,data);transmitted(shader,data)}
    const put=batch(scene,tree.model.getObjectByName(name+'_leaves2').geometry,mat,190,217,true)
    for(const [x,z] of [[4360,8559],[4031,8630],[4091,5289],[4485,5250],[5070,7607],[4841,8231],[4950,8101],[3911,8816]]){
      for(let i=0;i<16;i++){
        const u=x+rng()*42-21,v=z+rng()*24-12
        if(wet(u,v)||busy(u,v))continue
        const scale=.71+rng()*.61
        put(u,-1.49,v,scale,scale,scale,.5<rng()?0xdceac8:0xbacbaf,TAU*rng(),[u,v,4,4,scale*6.5,0])
      }
    }
    put.finish()
  }
}
