import * as T from 'three'
import {lanes,bikeCentre,divider,shoulder,roadHalf,pointAt,stopLine,incoming,solidStart} from '../lanes.js'
import {surface,treeCrown} from './surfaces.js'
import {person} from './actors.js'
import {finishStop,shopStyle,nameplate} from './stops.js'
import {streetBlocks} from './frontages.js'
import {parks,diskGeometry,shadowMaterial} from './parks.js'
import {unitBox,batch,randomSource,box,mesh,TAU,textSign,drum,bar} from './shapes.js'
import {water,roads,nodes,blocks,sights,places,nearest,dist,offset,along,signaled,clamp} from '../world.js'
const rng=randomSource(37)
const pick=list=>list[Math.floor(rng()*list.length)]
const disks=new T.CylinderGeometry(1,1,1,14)
const grass=0x6ba469
const roadColor=0x424b59
const sand=0xc7bfb1
const lambert=new T.MeshLambertMaterial()
const shore=water.map(([shell,...holes])=>{
  const loop=points=>points.map(([x,y])=>new T.Vector2(x,-y))
  const shape=new T.Shape(loop(shell))
  shape.holes=holes.map(h=>new T.Path(loop(h)))
  return shape
})
function wetMap(){
  const mask=document.createElement('canvas')
  mask.width=1450;mask.height=1750
  const ctx=mask.getContext('2d')
  ctx.scale(.1,.1);ctx.translate(0,1700)
  for(const lake of water){
    ctx.beginPath()
    for(const line of lake){
      line.forEach(([x,y],i)=>i?ctx.lineTo(x,y):ctx.moveTo(x,y));ctx.closePath()
    }
    ctx.fill('evenodd')
  }
  const values=ctx.getImageData(0,0,mask.width,mask.height).data
  return (x,z)=>values[(Math.floor(x/10)+Math.floor((z+1700)/10)*1450)*4+3]>100
}
function facade(night){
  const material=new T.MeshLambertMaterial()
  material.onBeforeCompile=shader=>{
    shader.uniforms.night=night
    const vary='varying vec2 wall,face; varying float roof,building,height;\n'
    shader.vertexShader=vary+shader.vertexShader.replace('#include <begin_vertex>',`
      #include <begin_vertex>
      vec3 extent=vec3(length(instanceMatrix[0].xyz),length(instanceMatrix[1].xyz),length(instanceMatrix[2].xyz));
      roof=abs(normal.y);
      height=extent.y;
      face=uv;
      building=fract(instanceMatrix[3].x*.304);
      wall=uv*max(vec2(1.),floor(vec2(abs(normal.x)>.5?extent.z:extent.x,height)/vec2(5.15,4.65)));`)
    shader.fragmentShader=vary+'uniform float night;\n'+shader.fragmentShader.replace('#include <color_fragment>',`
      #include <color_fragment>
      vec2 w=fract(wall);
      float glassfront=step(36.,height)*step(.15,building);
      float lit=fract(sin(dot(floor(wall),vec2(5.621,45.775))+building)*6554.37);
      float pane=0.;
      if(roof<.5){
        vec2 rim=vec2(.5)-abs(w-vec2(.5,.49));
        vec2 pad=mix(vec2(.14,.177),vec2(.028,.076),glassfront);
        float uvEdge=min(rim.x-pad.x,rim.y-pad.y);
        float detail=1.-smoothstep(.09,.31,fwidth(wall.x)+fwidth(wall.y));
        float recess=smoothstep(-.04,.018,uvEdge);
        pane=smoothstep(.003,.03,uvEdge);
        float mullion=(1.-smoothstep(.009,.022,abs(w.x-.5)))*detail;
        float blinds=step(.72,lit)*smoothstep(.51,.59,w.y);
        float reflected=sin(face.x*20.+building*7.)*.034+sin(face.x*71.)*.02;
        vec3 glass=mix(vec3(.055,.132,.18),vec3(.32,.53,.67),face.y+reflected);
        glass*=.65+.21*w.y+.15*lit;
        glass=mix(glass,vec3(.38,.43,.39),blinds*.57);
        vec3 base=diffuseColor.rgb*(.8+.2*face.y);
        base*=1.-.15*detail*(step(.89,w.y)+recess);
        diffuseColor.rgb=mix(base,vec3(.037,.067,.088),recess);
        diffuseColor.rgb=mix(diffuseColor.rgb,glass,pane*(1.-mullion*.85));
        diffuseColor.rgb*=.72+.28*smoothstep(0.,.26,face.y);
        pane*=1.-mullion;
      }else diffuseColor.rgb*=.85;
    `).replace('#include <emissivemap_fragment>',`
      #include <emissivemap_fragment>
      vec3 bulb=mix(vec3(1.,.51,.14),vec3(.58,.8,.94),step(.9,lit));
      totalEmissiveRadiance+=bulb*step(.645,lit)*night*pane*(.45+.46*lit);
    `)
  }
  return material
}
function towers(scene,night,wet){
  const put=batch(scene,unitBox,facade(night),670,1550,true)
  const trim=batch(scene,unitBox,lambert,470,740,true)
  const shade=batch(scene,new T.PlaneGeometry(1,1).rotateX(-Math.PI/2),shadowMaterial,400,660)
  const tint=[0xffdaad,0xefe5c8,0xd69f82,0xc4d0d5,0xf3debf,0xbcd0d1,0xf9f1d9]
  const safety=[150,135,112,220,157,99,65,158,81,88]
  const special=(x,y,r)=>sights.some((p,i)=>dist(p.site,{x,y})<r+safety[i])
  const taken=new Set()
  function tower(x,z,w,d,angle,h){
    const cbd=(x>8800&&z>4900&&z<8300)||(x>10800&&z>8700)
    const old=x<5930&&z>5080&&z<9100
    let height=old?Math.min(26,h||12+rng()*15):h?clamp(h,8,166):cbd?38+110*rng():14+49*rng()
    const plaza=Math.min(...sights.map((p,i)=>Math.hypot(x-p.site.x,z-p.site.y)-safety[i]))
    height=Math.min(height,20+Math.max(plaza,0)*.38)
    const color=cbd?pick([0xa6becd,0x81b8cf,0x82a2b5,0x80babc]):pick(tint)
    const bounds=[x,z,w,d,height+1,angle]
    const cast=Math.min(22,height*.55)
    shade(x+cast*.62,.268,z-cast*.3,w*1.08,1,d*1.1,0xffffff,angle)
    put(x,height/2,z,w,height,d,color,angle,bounds)
    trim(x,height+.45,z,w+1,1,d+1,old?0x40546a:0xc4c2b7,angle,bounds)
    if(height>30){
      trim(x,height+2.4,z,w*.45,4,d*.43,0x969e9f,angle,bounds)
      trim(x,height+4.6,z,w*.35,.72,d*.36,0x647583,angle,bounds)
      trim(x,height*.61,z,w+.5,1.15,d+.5,0x687b84,angle,bounds)
      if(height>65)trim(x,height-.84,z,w+1.5,1.04,d+1.4,0x384c65,angle,bounds)
    }else{
      trim(x,height-1,z,w+.5,.61,d+.54,old?0x896d56:0xe2d0b8,angle,bounds)
      trim(x,1.33,z,w+.52,3,d+.52,0x758286,angle,bounds)
      if(old)trim(x,height+1.22,z,w*.84,.86,d*.87,0x334459,angle,bounds)
    }
  }
  for(const [x,z,w,d,deg,h] of blocks){
    if(special(x,z,Math.max(w,d)*.55)||places.some(p=>dist(p,{x,y:z})<64))continue
    tower(x,z,w,d,-deg*Math.PI/180,h)
    taken.add(Math.round(x/52)+':'+Math.round(z/52))
  }
  streetBlocks(scene,night,put,trim,shade)
  // Untagged blocks now sit in the second row behind the street façades.
  for(const e of roads)for(let at=65;at<e.length-52;at+=76){
    for(const side of [-1,1]){
      const {x,y}=along(e,at,side*(91+rng()*21))
      const key=Math.round(x/52)+':'+Math.round(y/52)
      if(taken.has(key)||x<5050&&y>5100&&y<12500||wet(x,y)||special(x,y,42))continue
      if(places.some(p=>dist(p,{x,y})<87)||rng()>.65)continue
      const near=nearest({x,y})
      if(dist(along(near,offset({x,y},near)),{x,y})<87)continue
      taken.add(key)
      tower(x,y,32+rng()*16,32,-Math.atan2(e.dy,e.dx),0)
    }
  }
  put.finish();trim.finish();shade.finish()
}
function landscape(scene,wet){
  const turf=surface(scene,'grass')
  turf.color.set(grass)
  box(scene,turf,6700,-5,5700,60000,7,60000).receiveShadow=true
  const mat=surface(scene,'water')
  mat.color.set(0x3096a9)
  const lake=mesh(scene,new T.ShapeGeometry(shore),mat,0,-.94,0)
  lake.rotation.x=-Math.PI/2
  const hill=batch(scene,new T.IcosahedronGeometry(1,1),new T.MeshLambertMaterial({flatShading:true}),1200,3000)
  for(let i=0;i<205;i++){
    const x=rng()*7100-3200,z=4700+rng()*7400
    if(x>550&&z<9600||x>2000&&z<10900)continue
    const r=370+rng()*790
    if(x+r>0){
      const e=nearest({x,y:z})
      if(dist(along(e,offset({x,y:z},e)),{x,y:z})<r+70||
        sights.some(p=>dist(p.site,{x,y:z})<r+180)||wet(x,z))continue
    }
    hill(x,-40,z,r,185+rng()*280,r*.69,pick([0x579974,0x438e75,0x538f76,0x79b67e]))
  }
  hill.finish()
}
function stopSide(p,e){
  if(p.side)return p.side
  if(p.x<5750&&p.y>5550&&p.y<8230)return e.dy>0?-1:1
  if(p.y>8200&&p.y<8800&&p.x<5000)return Math.sign(e.dx)||1
  return p.id%2?-1:1
}
function streets(scene,wet){
  const ground=surface(scene,'road')
  const put=batch(scene,unitBox,ground),disk=batch(scene,disks,ground)
  const shade=batch(scene,diskGeometry,shadowMaterial,365,420)
  const leaves=batch(scene,treeCrown(scene.userData.software),surface(scene,'trees'),390,620,true)
  const trunks=batch(scene,new T.CylinderGeometry(.68,1,1,7),lambert,380,555,true)
  const poles=batch(scene,unitBox,lambert,380,555,true)
  const streetLights=batch(scene,unitBox,new T.MeshBasicMaterial(),380,530,true)
  const lamps=batch(scene,unitBox,lambert,380,530,true)
  const sparkle=batch(scene,unitBox,new T.MeshBasicMaterial({transparent:true,opacity:.42}),700,1150)
  for(let i=0;i<16000;i++){
    const x=rng()*14430,y=rng()*15300
    if(wet(x,y))sparkle(x,-.83,y,3+rng()*21,.05,1.2,0xc7fffc)
  }
  for(const n of nodes){
    disk(n.x,-.22,n.y,32,.35,32,sand)
    disk(n.x,.095,n.y,roadHalf,.06,roadHalf,roadColor)
  }
  for(const e of roads){
    const mid=along(e,e.length/2),a=-Math.atan2(e.dy,e.dx)
    const entrances=places.filter(p=>p.edge===e.id&&p.kind!=='sight')
    const inDoorway=(t,side)=>entrances.some(p=>side===stopSide(p,e)&&Math.abs(offset(p,e)-t)<22)
    put(mid.x,-.41,mid.y,e.length,.73,64,sand,a)
    put(mid.x,.02,mid.y,e.length,.15,roadHalf*2,roadColor,a)
    for(const side of [-1,1]){
      const at=along(e,e.length/2,shoulder*side)
      const bike=along(e,e.length/2,bikeCentre*side)
      put(bike.x,.15,bike.y,e.length-52,.035,7.3,0x315553,a)
      put(at.x,.18,at.y,e.length-52,.07,.49,0xffefd4,a)
      const center=along(e,e.length/2,.64*side)
      put(center.x,.18,center.y,e.length-53,.08,.56,0xf9bc4e,a)
      for(let t=43;t<e.length-39;t+=36){
        if(inDoorway(t,side))continue
        const {x,y}=along(e,t,side*31)
        const isBridge=wet(x,y)
        if(isBridge){
          const p=along(e,t,side*28)
          poles(p.x,1.65,p.y,36.3,.95,.9,0xded7bc,a)
          poles(p.x,.55,p.y,36.3,.9,.95,0xb0aa99,a)
        }else if(rng()>.19){
          const h=11+rng()*8,tree=[x,y,11.2,10.5,h*1.32,a]
          shade(x+5,.277,y-2,9,1,6,0xffffff,.36)
          const green=pick([0x3a7849,0x367557,0x719b47,0x598c44,0x4a905b,0x74994d])
          trunks(x,h*.29,y,.89,h*.7,.89,0x634c3b,0,tree)
          poles(x,.24,y,3.9,.41,3.9,0x5d6550,a)
          leaves(x,h*.84,y,6.9,h*.4,6.7,green,a,tree)
          leaves(x+2.9,h*1.08,y-1,5.4,h*.32,5.4,0x7ea64b,a,tree)
          leaves(x-3.6,h*.98,y+1.8,5.6,h*.3,4.5,green,a,tree)
          if(e.id%4!==0){
            const q=along(e,t,side*34.5)
            leaves(q.x,.49,q.y,6.8,2.3,2.3,0x51824e,a)
          }
        }
      }
      // Leave the inner pavement for pedestrians. Put benches and low
      // planting behind the paving at shaded intervals on scenic routes.
      const scenic=mid.x<5950&&mid.y>5200&&mid.y<9700
      if(scenic||e.id%4===1)for(let t=61;t<e.length-55;t+=144){
        const loc=along(e,t,side*36.2)
        if(wet(loc.x,loc.y)||inDoorway(t,side))continue
        const add=(u,off,h,w,d,y,color)=>{
          const p=along(e,t+u,side*off)
          poles(p.x,y,p.y,w,h,d,color,a)
        }
        add(0,34.5,.62,23,6.15,-.12,0xbfb6a3)
        for(const j of [-1,1]){
          add(j*3.4,34,.97,.78,2.59,.77,0x414846)
          add(j*3.4,34.84,2.66,.44,.44,1.91,0x414846)
          add(j*8.38,34,1.32,4.31,3.11,.76,0xa59579)
          const p=along(e,t+j*8.38,side*34)
          leaves(p.x,1.72,p.y,2.23,1.13,1.48,0x50864a,a)
        }
        add(0,33.98,.39,9.58,2.43,1.42,0xa6603c)
        add(0,35.1,.57,9.58,.34,2.45,0xae673d)
        add(0,35.1,.54,9.58,.34,3.2,0xa8623c)
      }
      for(let t=64;t<e.length-32;t+=115){
        const p=along(e,t,side*28),u=along(e,t,side*25)
        const lamp=[u.x,u.y,1.08,7.5,16.3,a]
        lamps(p.x,8,p.y,.38,16,.38,0x3e5358,0,lamp)
        lamps(p.x,1.18,p.y,.81,2.45,.81,0x3c4e58,0,lamp)
        lamps(p.x,3.4,p.y,.47,.32,.47,0xcdb472,0,lamp)
        lamps(u.x,16,u.y,.49,.36,6.4,0x42555e,a,lamp)
        const v=along(e,t,side*22.4)
        lamps(v.x,16,v.y,1.07,.53,3.21,0x465960,a,lamp)
        streetLights(v.x,15.69,v.y,.88,.18,2.91,0xfff7de,a,lamp)
      }
    }
    for(const dir of [-1,1]){
      const n=incoming(e,dir),junction=n.edges.length>=3
      const stripe=(gap,side,len,w,c=0xeceedd,turn=0,z=.195)=>{
        const p=pointAt(e,dir,e.length-gap,side)
        put(p.x,z,p.y,len,.064,w,c,a-turn)
      }
      const stop=stopLine(n,e),solid=junction?solidStart(e,n):27
      for(let d=solid+6;d<e.length-29;d+=18)stripe(d,divider,Math.min(9,(e.length-27-d)*2),.58)
      if(!junction)continue
      stripe((stop+solid)/2,divider,solid-stop,.62)
      for(let i=-23;i<=24;i+=3.5)stripe(stop-7.5,i,6.6,1.74,0xe1e0d3,0,.224)
      stripe(stop,13,1.12,25.1,0xfff4d9,0,.23)
      if(stop+31>e.length-31)continue
      // Straight-left and straight-right lane arrows, mirrored for the two approaches.
      for(let lane=0;lane<2;lane++){
        const d=stop+19,l=lanes[lane],k=lane===1?1:-1
        stripe(d,l,11,.78)
        for(const sign of [-1,1])stripe(d-4.1,l+sign,3.8,.83,undefined,-sign*.59)
        stripe(d+1.3,l+1.32*k,3.5,.77,undefined,-k*.68)
        stripe(d+.49,l+2.35*k,.8,2.2)
        stripe(d+1.14,l+3*k,2.28,.75)
      }
    }
  }
  for(const b of [put,disk,leaves,trunks,poles,lamps,streetLights,sparkle,shade])b.finish()
}
function premises(p,style){
  const g=new T.Group(),store=p.kind==='food'
  const color=store?style.trim:p.kind==='depot'?0x2977a3:0x2c6267
  if(p.kind!=='park'&&p.kind!=='metro'){
    box(g,style?.wall??0xf7e4bc,0,11,0,42,23,27)
    box(g,0x304a5d,0,5,13.7,35,10,1)
    box(g,0x6f807b,0,.82,0,42.5,1.76,27.55)
    for(let i=-14;i<=14;i+=4.7){
      box(g,0x548799,i,4.7,14.16,4.36,7.73,.18)
      box(g,0x9bb9ba,i,7.9,14.24,4.26,1.1,.13)
      box(g,0x6e4e37,i-2.24,4.9,14.34,.24,9.3,.32)
    }
    for(const side of [-1,1]){
      const face=side*21.08
      for(let i=-8;i<=9;i+=8){
        box(g,0x294450,face,15.43,i,.17,7.6,5.6)
        box(g,0x6d96a0,face+side*.1,15.43,i,.17,7.13,5.1)
        box(g,0xe9ddc5,face+side*.25,15.42,i,.19,7.24,.22)
        box(g,0xeff0db,face+side*.33,11.7,i,.74,.48,6.47)
        box(g,0x3f5057,face,6.13,i,.26,5.3,5.49)
        box(g,0x527482,face+side*.12,6.05,i,.15,4.68,4.96)
      }
      box(g,color,face,10,0,.51,1.12,27.36)
      box(g,0x39464d,face,20.7,0,.47,.56,27.57)
      box(g,0xb9a88e,face,11,-12.6,.41,22,.42)
      if(store&&style.kind!=='drink')for(const x of [12,18]){
        bar(g,0x594337,[x*side,10,17],[x*side,8,17],.062)
        drum(g,0xc7341c,x*side,7.27,17,1.02,1.04,1.67,10)
        drum(g,0xffbe49,x*side,6.33,17,.78,.78,.29,10)
      }
    }
    for(let i=-15;i<=15;i+=6){
      box(g,0x4b7586,i,17,13.7,4.5,7,.5)
      box(g,0x91b3b3,i,19,14,4,2,.4)
    }
    box(g,0x394960,0,23,0,45,2,30)
    if(store&&style.kind==='noodle'){
      for(let j=0;j<6;j++)box(g,0x37414b,0,24+j*.76,0,44-j*1.28,.82,28-j*4.58)
    }
    if(store&&style.kind==='drink'){
      for(const x of [-15,15]){
        box(g,0x99683f,x,1,17.17,5,2,1.92)
        box(g,0x3e7243,x,2.5,17.17,4.75,1.32,1.84)
      }
    }
    box(g,color,0,12,14,43,4,1.2)
    if(store&&style.n===1){
      box(g,color,0,9.3,16,40,.71,5.34)
      box(g,0xffda88,0,9.32,18.68,40,.28,.16)
    }else if(store||p.kind==='shop'){
      for(let i=-9;i<=9;i++)box(g,i%2?color:0xffebba,i*2.25,9.3,16,2.3,.84,5).rotation.x=.23
    }else if(p.kind!=='office'){
      box(g,color,0,9.5,17.35,39,.63,6.49)
      box(g,0xeaddb1,0,9.38,20.58,39,.42,.24)
    }
    for(const u of [-17,17])box(g,0x733b32,u,5,14.3,.8,10,.7)
  }else if(p.kind==='park'){
    box(g,0xa7673b,0,3,10,17,5,1)
    for(const u of [-7,7])box(g,0x54352b,u,1,10,1,5,1)
  }
  // Apartments have a staffed entrance. Green signs mark a friendly gate.
  if(p.kind==='flat'){
    const color=p.gate==='strict'?0xd04a33:p.gate==='code'?0x3581b1:0x2da77a
    box(g,0xf6e7c7,-13,4.5,19,10,9,6.6)
    box(g,0x354f63,-13,5.8,22.5,8,4,.6)
    box(g,color,-13,9.1,19,11.7,1.5,8)
    box(g,0x20435a,9,2,21,2.8,4,2.2)
    for(let j=0;j<7;j++)box(g,j%2?0xdc4328:0xfff4de,7-j*2,3.5,21,2,.69,.58)
  }
  return finishStop(g,p,style)
}
function shops(scene){
  const sentry=person(true,0x354763),templates=new Map()
  return places.filter(p=>p.kind!=='sight').map(p=>{
    const e=nearest(p),a=Math.atan2(e.dy,e.dx),side=stopSide(p,e)
    const {x,y}=along(e,offset(p,e),side*46)
    const style=shopStyle(p)
    const key=style?style.kind+style.n:p.kind+(p.kind==='flat'?p.gate:'')
    if(!templates.has(key))templates.set(key,premises(p,style))
    const model=templates.get(key).clone()
    if(p.kind!=='park')model.add(nameplate(p,style))
    model.castShadow=model.receiveShadow=true
    if(p.kind==='flat'){
      const guard=sentry.clone()
      guard.position.set(-6,.15,19);guard.rotation.y=-1.17;model.add(guard)
    }
    model.position.set(x,0,y);model.rotation.y=-a+(side>0?Math.PI:0)
    scene.add(model)
    const sign=textSign(p.name,style?.sign||'#153b48','#fff5d5',5.8)
    const loc=along(e,offset(p,e),side*29)
    sign.position.set(loc.x,p.kind==='park'?13:20.8,loc.y)
    sign.material.depthTest=false;sign.renderOrder=2;scene.add(sign)
    return {p,model,sign}
  })
}
export function buildCity(scene,night){
  const wet=wetMap()
  landscape(scene,wet)
  towers(scene,night,wet)
  streets(scene,wet)
  parks(scene,wet)
  return shops(scene)
}
