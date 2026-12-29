import * as T from 'three'
import {lanes,bikeCentre,divider,shoulder,roadHalf,pointAt,stopLine,incoming,solidStart} from '../lanes.js'
import {lampsAlong} from './lighting.js'
import {surface} from './surfaces.js'
import {foliage,treeCrown,treeTrunk} from './foliage.js'
import {person} from './actors.js'
import {finishStop,shopStyle,nameplate} from './stops.js'
import {parking} from './parking.js'
import {sidewalk} from './sidewalk.js'
import {curbside} from './curbside.js'
import {skylineTower} from './architecture.js'
import {facade} from './facade.js'
import {streetBlocks} from './frontages.js'
import {parks,hills,shadePlane,shadowMaterial} from './parks.js'
import {unitBox,batch,randomSource,box,mesh,textSign,drum,bar} from './shapes.js'
import {water,roads,nodes,blocks,sights,places,nearest,dist,offset,along,signaled,clamp} from '../world.js'
const rng=randomSource(37)
const pick=list=>list[Math.floor(rng()*list.length)]
const disks=new T.CylinderGeometry(1,1,1,14)
const grass=0x758b56
const roadColor=0x53565a
const sand=0xb2ab9f
const lambert=new T.MeshLambertMaterial()
const shore=water.map(([shell,...holes])=>{
  const loop=points=>points.map(([x,y])=>new T.Vector2(x,-y))
  const shape=new T.Shape(loop(shell))
  shape.holes=holes.map(h=>new T.Path(loop(h)))
  return shape
})
function wetMap(scene){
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
  const depth=document.createElement('canvas')
  depth.width=mask.width;depth.height=mask.height
  const channel=depth.getContext('2d')
  channel.filter='blur(2.3px)'
  channel.drawImage(mask,0,0)
  const shoreline=new T.CanvasTexture(depth)
  shoreline.flipY=false
  scene.userData.shoreDepth={value:shoreline}
  const values=ctx.getImageData(0,0,mask.width,mask.height).data
  return (x,z)=>values[(Math.floor(x/10)+Math.floor((z+1700)/10)*1450)*4+3]>100
}
function towers(scene,night,wet){
  const buildings=batch(scene,unitBox,facade(scene),670,1550,true)
  function put(...args){
    scene.userData.wall?.(...args)
    buildings(...args)
  }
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
    // Keep the south shore below the crown line of the Leifeng woodland.
    if(x>3930&&x<4580&&z>8000&&z<8540)height=Math.min(height,6.7)
    const color=cbd?pick([0xa6becd,0x81b8cf,0x82a2b5,0x80babc]):pick(tint)
    const bounds=[x,z,w,d,height+1,angle]
    const cast=Math.min(22,height*.55)
    shade(x+cast*.62,.268,z-cast*.3,w*1.08,1,d*1.1,0xffffff,angle)
    if(!scene.userData.software&&skylineTower(put,trim,{x,z,w,d,angle,height,color,bounds,cbd,old,plaza,scene}))return
    put(x,height/2-.78,z,w,height+1.56,d,color,angle,bounds)
    trim(x,height+.45,z,w+1,1,d+1,old?0x40546a:0xc4c2b7,angle,bounds)
    if(height>30){
      trim(x,height+2.4,z,w*.45,4,d*.43,0x969e9f,angle,bounds)
      trim(x,height+4.6,z,w*.35,.72,d*.36,0x647583,angle,bounds)
      trim(x,height*.61,z,w+.5,1.15,d+.5,0x687b84,angle,bounds)
      if(height>65)trim(x,height-.84,z,w+1.5,1.04,d+1.4,0x384c65,angle,bounds)
    }else{
      trim(x,height-1,z,w+.5,.61,d+.54,old?0x896d56:0xe2d0b8,angle,bounds)
      trim(x,-.47,z,w+.35,2.24,d+.35,0x69747a,angle,bounds)
      if(old)trim(x,height+1.22,z,w*.84,.86,d*.87,0x334459,angle,bounds)
    }
  }
  for(const [x,z,w,d,deg,h] of blocks){
    if(special(x,z,Math.max(w,d)*.55)||places.some(p=>dist(p,{x,y:z})<64))continue
    tower(x,z,w,d,-deg*Math.PI/180,h)
    taken.add(Math.round(x/52)+':'+Math.round(z/52))
  }
  streetBlocks(scene,night,put,trim,shade,wet)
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
  buildings.finish();trim.finish();shade.finish()
}
function landscape(scene,wet){
  const turf=surface(scene,'grass')
  turf.color.set(grass)
  const field=mesh(scene,new T.PlaneGeometry(28000,28000,96,96).rotateX(-Math.PI/2),turf,6700,-1.5,5700)
  field.receiveShadow=true
  field.layers.set(1)
  const mat=surface(scene,'water')
  mat.color.set(0x326262)
  const lake=mesh(scene,new T.ShapeGeometry(shore),mat,0,-.94,0)
  lake.rotation.x=-Math.PI/2
  lake.layers.set(1)
  hills(scene,wet)
}
function stopSide(p,e){
  if(p.side)return p.side
  if(p.x<5750&&p.y>5550&&p.y<8230)return e.dy>0?-1:1
  if(p.y>8200&&p.y<8800&&p.x<5000)return Math.sign(e.dx)||1
  return p.id%2?-1:1
}
function streets(scene,wet){
  const ground=surface(scene,'road'),grow=randomSource(771)
  const doorways=scene.userData.gates||new Map()
  for(const p of places)if(p.kind!=='sight'){
    const e=nearest(p)
    if(!doorways.has(e.id))doorways.set(e.id,[])
    doorways.get(e.id).push({u:offset(p,e),side:stopSide(p,e)})
  }
  sidewalk(scene,doorways,wet)
  const put=batch(scene,unitBox,ground),disk=batch(scene,disks,ground)
  const shade=batch(scene,shadePlane,shadowMaterial,365,420)
  const leaves=batch(scene,treeCrown(scene.userData.software),foliage(scene),390,620,true)
  const bark=scene.userData.maps.bark?.value
  if(bark)bark.repeat.set(1,3.2)
  const trunkMaterial=bark?new T.MeshLambertMaterial({map:bark}):lambert
  const trunks=batch(scene,treeTrunk(scene.userData.software),trunkMaterial,380,555,true)
  const poles=batch(scene,unitBox,lambert,380,555,true)
  const streetLights=batch(scene,unitBox,new T.MeshBasicMaterial(),380,530,true)
  const lamps=batch(scene,unitBox,lambert,380,530,true)
  for(const n of nodes){
    disk(n.x,-.22,n.y,15.9,.35,15.9,sand)
    disk(n.x,.0904,n.y,roadHalf,.06,roadHalf,roadColor)
  }
  for(const e of roads){
    const mid=along(e,e.length/2),a=-Math.atan2(e.dy,e.dx)
    const entrances=doorways.get(e.id)||[]
    const reserved=(t,side,pad)=>scene.userData.pavementEvents?.get(e.id)?.some(v=>
      v.side===side&&Math.abs(v.u-t)<pad+(v.type==='bus'?3.3:v.type==='works'?2.5:1.1))
    const inDoorway=(t,side)=>entrances.some(p=>side===p.side&&Math.abs(p.u-t)<9)
    put(mid.x,-.41,mid.y,e.length,.73,32,sand,a)
    put(mid.x,.045,mid.y,e.length,.15,roadHalf*2,roadColor,a)
    for(const side of [-1,1]){
      const line=(off,width,y,h,color,pad=roadHalf)=>{
        const p=along(e,e.length/2,off*side)
        put(p.x,y,p.y,e.length-2*pad,h,width,color,a)
      }
      line(bikeCentre,2.94,.121,.002,0x364d45)
      line(shoulder,.15,.1235,.003,0xdeddd4)
      line(.18,.14,.1235,.003,0xf1b54a)
      const trim=Math.max(e.holdA,e.holdB)-6
      line(13.08,5.85,.087,.31,sand,trim)
      line(10.24,.18,.177,.19,0xaea899,trim)
      // Raised kerbs end before the crosswalk. Vary the crowns and leave
      // breaks in the planting at entrances and the lamp foundations.
      for(let t=21;t<e.length-16;t+=15){
        if(inDoorway(t,side))continue
        const {x,y}=along(e,t,side*11.55)
        if(wet(x,y)){
          const p=along(e,t,side*10.65)
          poles(p.x,1.24,p.y,15.1,.14,.17,0xded7bc,a)
          poles(p.x,.73,p.y,15.1,.62,.23,0xb0aa99,a)
        }else if(rng()>.14){
          const h=8.4+rng()*5,r=3.62+rng()*1.83,tree=[x,y,3.25,3.25,h*1.36,a]
          shade(x,.279,y,r,1,r*.83,0xffffff,.36)
          const green=pick([0x699248,0x538041,0x9ea943,0x728239,0x638940,0x7fa546])
          trunks(x,h*.32,y,.224,h*.64,.224,bark?0xc7c4bc:0x635546,a+t,tree)
          poles(x,.241,y,1.52,.014,1.52,0x51412c,a)
          for(const end of [-1,1]){
            const b=along(e,t+end*.742,side*11.55)
            poles(b.x,.251,b.y,.04,.025,1.52,0x756f61,a)
          }
          leaves(x,h*.83,y,r*.94,h*.358,r,green,a+t,tree)
          for(let i=0;i<(scene.userData.software?2:4);i++){
            const theta=i*2.4+t,radius=r*(.57+grow()*.35)
            const width=r*(.52+grow()*.27),centre=h*(.6+grow()*.24)
            leaves(x+radius*Math.cos(theta),centre,y+radius*Math.sin(theta),
              width,h*(.16+grow()*.122),width*.88,i===1?0x90a445:green,a+theta,tree)
          }
          if(e.id%4!==0&&!reserved(t,side,3.2)){
            const q=along(e,t,side*14.95)
            poles(q.x,.41,q.y,6.04,.35,1.04,0x747265,a)
            leaves(q.x,.83,q.y,4.45,.67,.89,0x58712d,a)
          }
          if(!scene.userData.software){
            const q=along(e,t+5,side*11.37)
            const shade=e.id%3===0?0x4c753b:0x506d26
            poles(q.x,.345,q.y,5.46,.23,1.21,0x989284,a)
            leaves(q.x,.667,q.y,3.68,.662,.91,shade,a)
            const shrub=along(e,t+6.42,side*11.41)
            leaves(shrub.x,.785,shrub.y,1.7,.64,.94,0x719433,a)
          }
        }
      }
      const scenic=mid.x<5950&&mid.y>5200&&mid.y<9700
      if(scenic||e.id%4===1)for(let t=31;t<e.length-20;t+=62){
        const loc=along(e,t,side*14)
        if(wet(loc.x,loc.y)||inDoorway(t,side)||reserved(t,side,2.9))continue
        const add=(u,off,h,w,d,y,color)=>{
          const p=along(e,t+u,side*off)
          poles(p.x,y,p.y,w,h,d,color,a)
        }
        for(const j of [-1,1]){
          add(j*.83,14,.47,.08,.47,.46,0x414846)
          add(j*.83,14.22,.58,.08,.08,.83,0x414846)
          add(j*2.1,14,.45,1.17,.84,.46,0xa59579)
          const p=along(e,t+j*2.1,side*14)
          leaves(p.x,.82,p.y,.63,.34,.45,0x50864a,a)
        }
        add(0,14,.09,2.29,.57,.69,0x925333)
        add(0,14.25,.13,2.29,.07,.89,0x8e5232)
        add(0,14.25,.13,2.29,.07,1.08,0x965934)
      }
      lampsAlong(e,side,(p,u,v)=>{
        const lamp=[u.x,u.y,.52,3.95,8.5,a]
        lamps(p.x,4.1,p.y,.123,8.2,.123,0x414f51,0,lamp)
        lamps(p.x,.68,p.y,.29,1.3,.29,0x364456,0,lamp)
        lamps(p.x,1.63,p.y,.148,.17,.148,0xc9b570,0,lamp)
        lamps(u.x,8.13,u.y,.19,.147,3.16,0x536165,a,lamp)
        lamps(v.x,8.13,v.y,.45,.21,1.16,0x465960,a,lamp)
        streetLights(v.x,8.01,v.y,.39,.05,1.02,0xfff7de,a,lamp)
      })
    }
    for(const dir of [-1,1]){
      const n=incoming(e,dir),junction=n.edges.length>=3
      const stripe=(gap,side,len,w,c=0xebe9df,turn=0,z=.122)=>{
        const p=pointAt(e,dir,e.length-gap,side)
        put(p.x,z,p.y,len,.0025,w,c,a-turn)
      }
      const stop=stopLine(n,e),solid=junction?solidStart(e,n):11
      for(let d=solid+3;d<e.length-12;d+=10)stripe(d,divider,Math.min(4,(e.length-11-d)*2),.16)
      if(!junction)continue
      stripe((stop+solid)/2,divider,solid-stop,.17)
      for(let i=-9.5;i<=9.5;i+=1)stripe(stop-3.2,i,3.55,.48,0xdcdcd4,0,.124)
      stripe(stop,5.13,.42,9.95,0xf6f3e1,0,.124)
      for(let lane=0;lane<2;lane++){
        const d=stop+8,l=lanes[lane],k=lane===1?1:-1
        stripe(d,l,4.32,.23)
        for(const sign of [-1,1])stripe(d-1.55,l+sign*.38,1.4,.258,undefined,-sign*.59)
        stripe(d+.51,l+.48*k,1.37,.23,undefined,-k*.68)
        stripe(d+.19,l+.92*k,.31,.85)
        stripe(d+.43,l+1.18*k,.84,.26)
      }
    }
  }
  for(const b of [put,disk,leaves,trunks,poles,lamps,streetLights,shade])b.finish()
  curbside(scene,doorways,wet)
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
    const {x,y}=along(e,offset(p,e),side*20.5)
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
    model.scale.setScalar(.365)
    model.position.set(x,.24,y);model.rotation.y=-a+(side>0?Math.PI:0)
    scene.add(model)
    const sign=textSign(p.name,style?.sign||'#153b48','#fff5d5',5.8)
    const loc=along(e,offset(p,e),side*13)
    sign.position.set(loc.x,p.kind==='park'?6:9.4,loc.y)
    sign.material.depthTest=false;sign.renderOrder=2;scene.add(sign)
    return {p,model,sign}
  })
}
export function buildCity(scene,night){
  const wet=wetMap(scene)
  landscape(scene,wet)
  towers(scene,night,wet)
  parking(scene,wet)
  streets(scene,wet)
  parks(scene,wet)
  return {shops:shops(scene),wet}
}
