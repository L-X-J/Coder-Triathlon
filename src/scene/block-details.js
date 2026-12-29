import * as T from 'three'
import {bake,bar,box,clearSight,drum,mesh} from './shapes.js'
import {shopWindows} from './window-displays.js'

// Reusable shop bays and window assemblies in local coordinates. The rear
// wall is at z = 0 and the pavement runs toward positive z.
function entrance(){
  const g=new T.Group(),frame=0x293337,steel=0xb5a88b
  for(let j=-3;j<=3;j++){
    const door=Math.abs(j)<2
    box(g,frame,j*1.65,1.61,door?.26:.689,.077,3.2,.105)
  }
  for(const side of [-1,1]){
    box(g,frame,side*1.65,1.66,.456,.087,3.31,.56)
    box(g,steel,side*.14,1.3,.365,.046,.8,.045)
    for(const h of [.976,1.622])box(g,steel,side*.14,h,.322,.046,.053,.118)
    box(g,0x544c42,side*3.32,.142,.39,3.31,.225,.731)
    box(g,0x1e2529,side*3.32,2.51,.69,3.3,.075,.113)
    box(g,0xffe4b9,side*3.32,3.16,.452,2.73,.038,.055)
  }
  box(g,frame,0,2.51,.26,3.3,.071,.118)
  box(g,frame,0,3.2,.667,10,.14,.24)
  box(g,0xb9ae9c,0,.047,.532,3.27,.087,.941)
  box(g,0x262f34,0,4.38,.793,9.97,.1,.15)
  return bake(g)
}
function awning(){
  const g=new T.Group()
  for(const side of [-1,1])bar(g,0x454b4b,[side*4.7,2.65,.68],[side*4.7,3.04,1.71],.022)
  box(g,0xffffff,0,3.144,1.19,9.69,.067,1.23).rotation.x=.22
  box(g,0xffffff,0,2.927,1.773,9.69,.202,.06)
  box(g,0xf4d298,0,2.855,1.813,9.69,.022,.02)
  return bake(g)
}
function windowFrame(curtain){
  const g=new T.Group(),alloy=curtain?0x68777b:0x4e5558
  if(curtain){
    box(g,alloy,-.494,.5,.074,.025,1,.2)
    box(g,0x354046,0,.018,.045,1,.037,.113)
    box(g,0x9facae,0,.048,.11,1,.017,.069)
  }else{
    box(g,0xe4dfd4,0,.121,.119,.794,.058,.359)
    box(g,0xbcbab0,0,.838,.084,.766,.055,.26)
    for(const side of [-1,1])box(g,0xcdcbc4,side*.371,.475,.07,.035,.673,.182)
    box(g,alloy,0,.475,.051,.018,.677,.124)
    box(g,alloy,0,.72,.061,.739,.018,.112)
  }
  return bake(g)
}
function condenser(){
  const g=new T.Group()
  box(g,0xcac5b7,0,0,.234,.88,.57,.405)
  for(const s of [-1,1]){
    box(g,0x4e565c,s*.29,-.296,.237,.049,.058,.513)
    bar(g,0x41474a,[s*.29,-.55,0],[s*.29,-.31,.429],.019,5)
  }
  drum(g,0x474e4a,-.084,0,.446,.237,.237,.032,14).rotation.x=Math.PI*.5
  for(let k=-4;k<=4;k++)box(g,0x828787,-.084,.049*k,.47,Math.sqrt(.232-.0096*k*k),.017,.032)
  box(g,0x455d65,.291,.14,.448,.184,.057,.02)
  return bake(g)
}
function roofPlant(){
  const g=new T.Group()
  box(g,0x666665,0,.14,0,4.56,.28,2.15)
  box(g,0x9f9c94,0,.81,0,4.4,1.09,2)
  for(let i=-1;i<=1;i++){
    drum(g,0xbab9b4,i*1.47,1.495,0,.68,.71,.314,12)
    drum(g,0x393c3d,i*1.47,1.646,0,.562,.6,.082,12)
    for(let j=0;j<4;j++)box(g,0x6e7476,i*1.47,1.7,0,1.17,.04,.046,j*Math.PI*.25)
  }
  for(const s of [-1,1])for(let i=0;i<5;i++)box(g,0x626665,0,.438+i*.167,s*1.007,4.13,.065,.041)
  return bake(g)
}

function lantern(night){
  const g=new T.Group(),profile=[]
  for(let i=0;i<=10;i++){
    const angle=Math.PI*(i/10-.5)
    profile.push(new T.Vector2(.071+.13*Math.cos(angle),.274*Math.sin(angle)))
  }
  mesh(g,new T.LatheGeometry(profile,16),0xd13e23,0,-.516,0)
  for(const y of [-.802,-.231]){
    drum(g,0x603625,0,y,0,.112,.112,.065,14)
    drum(g,0xe4bc5b,0,y,0,.114,.114,.022,14)
  }
  drum(g,0x402820,0,-.09,0,.016,.016,.255,6)
  drum(g,0xdf9b4d,0,-.934,0,.014,.033,.229,7)
  const model=bake(g)
  model.material=new T.MeshStandardMaterial({vertexColors:true,roughness:.62})
  model.material.onBeforeCompile=shader=>{
    shader.uniforms.streetNight=night
    shader.fragmentShader='uniform float streetNight;\n'+shader.fragmentShader.replace('#include <emissivemap_fragment>',`
      #include <emissivemap_fragment>
      float shade=step(.4,vColor.r)*step(vColor.g,.15);
      totalEmissiveRadiance+=vec3(1.74,.183,.036)*shade*(.13+streetNight);
    `)
  }
  return model
}

// Keep pools bounded. No city-wide copies of furniture, window bars or
// mechanical plant are needed. Each assembly costs one draw in the main pass.
export function blockDetails(scene){
  if(scene.userData.software)return ()=>{}
  const grid=new Map(),pools=[],items=[],lights=[]
  scene.userData.shopLights=lights
  const data=scene.userData,obj=new T.Object3D(),tint=new T.Color()
  function pool(model,max,casts=true,painted=false){
    const geo=model.geometry
    const footprint=new T.InstancedBufferAttribute(new Float32Array(max*4),4)
    const envelope=new T.InstancedBufferAttribute(new Float32Array(max*3),3)
    geo.setAttribute('footprint',footprint);geo.setAttribute('envelope',envelope)
    const mat=model.material.isMeshLambertMaterial&&model.material.vertexColors?new T.MeshStandardMaterial({
      vertexColors:true,roughness:.61,metalness:.16
    }):model.material
    const m=new T.InstancedMesh(geo,clearSight(mat,data.sightLine),max)
    // Compile the coloured variant even if this block has no visible instances.
    if(painted)m.setColorAt(0,tint.set(0xffffff))
    if(!casts)m.layers.set(1)
    m.castShadow=casts;m.receiveShadow=true
    m.instanceMatrix.setUsage(T.DynamicDrawUsage)
    m.count=0;m.visible=false
    scene.add(m);pools.push(m)
    return (lot,u,y,out,w=1,h=1,d=1,rot=0,color=0xffffff)=>{
      if(m.count===max)return
      const i=m.count++,{x,z,c,s,angle,depth,bounds}=lot
      const v=depth*.5+out
      obj.position.set(x+c*u+s*v,y,z-s*u+c*v)
      obj.rotation.y=angle+rot;obj.scale.set(w,h,d)
      obj.updateMatrix();m.setMatrixAt(i,obj.matrix)
      if(painted)m.setColorAt(i,tint.set(color))
      footprint.setXYZW(i,x,z,c,s)
      envelope.setXYZ(i,bounds[2]*.5,bounds[3]*.5,bounds[4])
    }
  }
  const windows=shopWindows(data,pool)
  const door=pool(entrance(),240),fabric=pool(awning(),115,true,true)
  const sash=pool(windowFrame(false),1300,false),fin=pool(windowFrame(true),1700,false)
  const ac=pool(condenser(),140),plant=pool(roofPlant(),46)
  const paper=pool(lantern(data.night),80)
  const fittings=pool(new T.Mesh(new T.BoxGeometry(),new T.MeshStandardMaterial({roughness:.56,metalness:.29})),980,true,true)
  const pipe=pool(new T.Mesh(new T.CylinderGeometry(.068,.068,1,8),new T.MeshStandardMaterial({roughness:.42,metalness:.48})),96)
  const modules={}
  for(const m of data.architecture||[]){
    const slots={balcony:38,grille:26,mullions:21,tank:13,air:30}
    modules[m.name]=pool(m,slots[m.name],true,true)
  }
  const props={}
  for(const m of data.streetProps||[]){
    const key=m.userData.prop
    if(!props[key])props[key]=[]
    props[key].push(pool(m,key==='cycle'?44:16))
  }
  function place(key,...args){
    for(const draw of props[key]||[])draw(...args)
  }
  function dress(b,distance,quality){
    const {x,z,s,c,depth,w,h,bays,span,seed,lintel,style,front,tone,decor}=b
    const heritage=style===1||style===4,working=style===3||b.podium
    if(b.shops)for(let j=0;j<bays;j++){
      const u=(j+.5)*span-w*.5,id=(seed+j*3)%10
      const v=depth*.5+1.87
      lights.push({x:x+u*c+s*v,y:lintel*.68,z:z-u*s+c*v,color:working?0xcceaff:id%3?0xffc680:0xffeac8})
      door(b,u,.24,.05,(span-.12)*.1,lintel/4.38)
      if(heritage){
        for(const side of [-1,1])paper(b,u+span*.32*side,lintel+.217,1.93)
      }else if(!working&&id%3===0)fabric(b,u,.24,0,span*.1,lintel/4.38,1,0,[0x185244,0x763629,0x253d4d,0x914324][id%4])
      if(quality&&distance<85)windows(b,u,id,distance)
    }
    // Keep bicycles on the hardstanding, clear of the raised planters and
    // the accessible route along the kerb. Each bike projects about 0.95 m.
    if(b.shops&&distance<(quality===0?31:78)){
      if(front>18.48&&(decor%2===0||w>25)){
        for(let j=0;j<2+decor%4;j++)place('cycle',b,j*.91-w*.41,.255,front-16.62,1,1,1,1.08+j*.071)
      }
      if(front>18.67&&w>22)place(decor%2?'stand':'stall',b,w*.31,.24,1.94)
      if(front>16.5&&decor%3!==1)place('hydrant',b,w*.5-.4,.24,1.23)
    }
    if(!quality)return
    if(b.podium){
      const mall=b.kind==='arcade'||b.kind==='gallery'
      if(b.kind==='depot')return
      if(mall){
        const roof=Math.min(h-1.1,lintel+.66+(b.kind==='arcade'?7.9:5.15))
        const capped=h-roof>2.8
        modules.air?.(b,0,capped?h+.51:roof+.445,-depth*.54)
      }else{
        const tower=b.kind==='tower',hotel=b.kind==='hotel'
        const span=tower?.71:hotel?.49:b.kind==='office'?.79:.88
        const at=(b.k%2?1:-1)*w*(1-span)*.37
        modules.air?.(b,at,h+.48,-depth*.5)
        if((tower||b.kind==='office')&&distance<68){
          const lower=Math.min(h*.44,lintel+6.26)
          const count=Math.max(1,Math.round(w*span/12))
          const tw=w*span/count
          for(let y=lower+.42;y<h-10;y+=16){
            for(let n=0;n<count;n++)modules.mullions?.(b,at+tw*(n+.5-count*.5),y,-depth*.1805+.11,
              tw/12,Math.min(1,(h-y)/16))
          }
        }
      }
      return
    }
    if(!heritage){
      const top=h+.91
      if(b.housing&&modules.tank){
        modules.tank(b,w*.29,top,-depth*.34,.73,.73,.73)
        modules.air?.(b,-w*.21,top,-depth*.71)
      }else{
        plant(b,w*.21,top,-depth*.7)
        fittings(b,-w*.19,top+.986,-depth*.42,5.3,2.04,3.6,0,0x818180)
        fittings(b,-w*.19,top+2,-depth*.42,5.61,.214,3.92,0,0x464e50)
      }
      for(const side of [-1,1]){
        fittings(b,side*(w*.5-.046),top+.22,-depth*.5,.15,.56,depth+.06,0,tone)
        fittings(b,0,top+.22,(side-1)*depth*.5,w,.56,.14,0,tone)
      }
    }else{
      fittings(b,0,lintel+.289,3.68,w+.66,.18,.168,0,0x422e21)
      for(let i=0;i<=bays;i++)fittings(b,i*span-w*.5,lintel+.072,1.938,.17,.243,3.31,0,0x4d3528)
    }
    for(const k of [-1,1]){
      const at=(w*.5-.22)*k
      fittings(b,at,h*.5,.07,.32,h,.26,0,heritage?0x463124:tone)
      if(k>0&&!working)pipe(b,at-.28,h*.5,.23,1,h)
    }
    // Match the actual shader grid. A complete window is one instance,
    // with different profiles for curtain walls and masonry openings.
    const across=Math.max(1,Math.floor(w/3.3)),high=Math.floor(h/3.4)
    const pitch=w/across,rise=h/high
    const curtain=tint.set(tone).b-tint.r>.048
    const levels=Math.min(high,[0,3,6,12][quality])
    const roomPairs=Math.floor(across/2)
    for(let i=1;i<levels;i++){
      const at=rise*i
      if(at>lintel+.5)fittings(b,0,at,.115,w+.02,.149,.289,0,heritage?0x55382d:tone)
      for(let j=0;j<across;j++){
        const u=(j+.5)*pitch-w*.5
        if(at+rise*.14<lintel+.55)continue
        if(b.housing&&quality>=1&&distance<87&&modules.grille&&modules.balcony){
          const pair=Math.floor(j*.5)
          const offset=(pair+.5)*2*pitch-w*.5
          if(pair<roomPairs&&Math.abs(offset-(b.k%2?1:-1)*w*.196)>pitch+1.77){
            const type=(pair+seed)%3
            const balcony=(type===0||type===2&&b.kind==='flats')&&(i+seed+pair)%4!==1
            const bars=!balcony&&b.kind!=='flats'&&((pair+i*3+seed)%4===0||i===2&&pair%2)
            if(balcony||bars){
              if(j%2===0){
                const f=balcony?modules.balcony:modules.grille
                const tone=[0xe8dacc,0xb3b9bb,0xffdfb7,0xc6d2df][(i+pair+seed)%4]
                f(b,offset,at,.185,pitch/3,rise/3,.96,0,tone)
              }
              continue
            }
          }
        }
        if(heritage){
          fittings(b,u,at+rise*.48,.169,.088,rise*.734,.153,0,0x563a2e)
          for(const side of [-1,1])fittings(b,u+side*pitch*.253,at+rise*.48,.14,.073,rise*.734,.147,0,0x513427)
          continue
        }
        if(curtain)fin(b,u,at,.022,pitch,rise)
        else sash(b,u,at,.013,pitch,rise)
        if(!working&&!heritage&&!curtain&&i>=2&&(i*7+j+seed)%4===0&&distance<85)ac(b,u+pitch*.28,at,.205)
      }
    }
  }
  let previous=''
  data.updateBlocks=anchor=>{
    const quality=data.quality?.value??2
    const key=[Math.floor(anchor.x/10),Math.floor(anchor.y/10),quality].join()
    if(previous===key)return
    previous=key
    for(const m of pools)m.count=0
    items.length=lights.length=0
    const range=[48,75,119,178][quality]
    for(let i=Math.floor((anchor.x-range)/160);i<=Math.floor((anchor.x+range)/160);i++)
      for(let j=Math.floor((anchor.y-range)/160);j<=Math.floor((anchor.y+range)/160);j++){
        for(const b of grid.get(i+j*256)||[]){
          b.distance=Math.hypot(b.x-anchor.x,b.z-anchor.y)
          if(b.distance<range)items.push(b)
        }
      }
    items.sort((a,b)=>a.distance-b.distance)
    for(const item of items)dress(item,item.distance,quality)
    for(const m of pools){
      m.visible=m.count>0
      if(!m.visible)continue
      m.computeBoundingSphere()
      for(const attr of [m.instanceMatrix,m.instanceColor,m.geometry.attributes.footprint,m.geometry.attributes.envelope]){
        if(!attr)continue
        attr.clearUpdateRanges();attr.addUpdateRange(0,attr.itemSize*m.count);attr.needsUpdate=true
      }
    }
  }
  return b=>{
    const id=Math.floor(b.x/160)+Math.floor(b.z/160)*256
    if(!grid.has(id))grid.set(id,[])
    b.c=Math.cos(b.angle);b.s=Math.sin(b.angle)
    grid.get(id).push(b)
  }
}
