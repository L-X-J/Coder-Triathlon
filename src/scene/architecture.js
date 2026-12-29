import * as T from 'three'
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'
import modules from './architecture/modules.glb?url'
const maps=import.meta.glob('./architecture/*.webp',{eager:true,import:'default'})

// Furniture and fittings are optional. Do not leave half a set of materials
// on the scene when a map fails to load.
export async function prepareArchitecture(data){
  if(data.software)return
  try{
    const loader=new T.TextureLoader()
    const [{scene},images]=await Promise.all([
      new GLTFLoader().loadAsync(modules),
      Promise.all(Object.entries(maps).map(async([path,url])=>{
        const map=await loader.loadAsync(url)
        const [name,slot]=path.split('/').pop().slice(0,-5).split('-')
        if(slot==='map')map.colorSpace=T.SRGBColorSpace
        map.flipY=false
        map.anisotropy=4
        return {name,slot,map}
      }))
    ])
    for(const {name,slot,map} of images){
      const m=scene.getObjectByName(name)
      m.material[slot]=map
      if(slot==='roughnessMap')m.material.metalnessMap=map
      if(slot==='normalMap')m.material.normalScale.set(.68,-.68)
    }
    data.architecture=scene.children
  }catch(error){
    console.warn('建筑构件加载失败，保留基础立面',error)
  }
}

// All heights use street level as the datum. Each wing gets real exposed
// returns and an independent window grid. Retain one visibility envelope for
// the site, including all connecting galleries and rooftop plant.
function volumes(put,trim,{x,z,w,d,angle,bounds}){
  const c=Math.cos(angle),s=Math.sin(angle)
  function wall(u,v,lo,hi,width,depth,color,turn=0){
    put(x+c*u+s*v,(hi+lo)/2-.78,z-s*u+c*v,width,hi-lo+1.56,depth,color,angle+turn,bounds)
  }
  function sill(u,v,y,width,height,depth,color,turn=0){
    trim(x+c*u+s*v,y,z-s*u+c*v,width,height,depth,color,angle+turn,bounds)
  }
  return {wall,sill}
}

const hash=(x,z)=>Math.abs(Math.imul(Math.round(x*13),73856093)^Math.imul(Math.round(z*23),19349663))
const glass=[0x718c91,0x82a3ae,0x73868c,0x77828a,0x586f7c,0x8b9fa6]
const cool=0x93aab4,steel=0x465358,stone=0xb9b6aa

// The six 120 m wings come from the existing ring of OSM sites at the
// Civic Center. Low pavilions outside that ring leave its court open.
export function skylineTower(put,trim,site){
  const {x,z,w,d,angle,height:h,color,bounds,cbd,old,plaza,scene}=site
  const radius=Math.hypot(x-10121,z-6768)
  const civic=radius<169
  const {wall,sill}=volumes(put,trim,site)
  if(x===10485&&z===7006){
    // The narrow 112 x 11 m untagged footprint is transverse to the main
    // axis of the plaza. Keep the riverside view of the Civic Center open.
    wall(0,0,0,4.83,w,d,0x677a80)
    sill(0,0,4.92,w+1.4,.52,d+2.35,0xa8b1b0)
    for(let i=-6;i<=6;i++)sill(i*8.9,d/2+.35,2.38,.41,4.76,.49,0xc7bda8)
    return true
  }
  if(civic){
    if(radius<100&&w<65&&d<38){
      const a=Math.atan2(x-10121,z-6768)
      for(const j of [-1,0,1]){
        const phi=a+j*.256
        const u=81*Math.sin(phi)+10121-x,v=81*Math.cos(phi)+6768-z
        const dx=u*Math.cos(angle)-v*Math.sin(angle),dz=u*Math.sin(angle)+v*Math.cos(angle)
        wall(dx,dz,0,113,22.3,28,0x758e9a,phi-angle)
        sill(dx,dz,113.23,22.4,1.24,28.7,steel,phi-angle)
      }
    }else if(radius>100){
      wall(0,0,0,17,w*.83,d*.31,cool)
      wall(-w*.28,-d*.23,0,17,w*.24,d*.35,cool)
    }
    return true
  }
  const k=hash(x,z)
  if(scene.userData.lakesideRoofs!==null&&x<5520&&z>4930&&z<9770&&Math.min(w,d)>9){
    // Lower the second row around Beishan and Nanshan. A shallow front
    // wing and shorter return leave a garden inside the surveyed bounds.
    const north=z<6100
    const ridge=north&&k%3===0?0x8b5d49:0x40494b
    const high=Math.min(8.1+(k%3)*2.83,h)
    const plaster=north?0xcebca3:0xd6cfbc
    wall(0,-d*.16,0,high,w*.89,d*.56,plaster)
    wall(-.22*w,d*.258,0,high*.74,w*.37,d*.34,0xc5baa6)
    const tiles=scene.userData.lakesideRoofs??=[]
    const timber=north?0xe0d3be:0x473027
    const roof=(u,v,y,width,depth,peak,facing)=>{
      const c=Math.cos(angle),s=Math.sin(angle)
      tiles.push([x+c*u+s*v,y+peak/2,z-s*u+c*v,width,peak,depth,ridge,angle+facing,bounds])
      sill(u,v,y,width+.09,.41,depth+.14,timber,facing)
      sill(u,v,y+peak,width*.88,.27,.42,0x373a3a,facing)
    }
    roof(0,-d*.16,high,w*.972,d*.686,Math.min(4.3,d*.145),0)
    roof(-.22*w,d*.258,high*.74,d*.434,w*.43,Math.min(3.67,w*.127),Math.PI/2)
    const count=Math.max(3,Math.round(w/4.2))
    for(const sign of [-1,1]){
      const v=d*(-.16+sign*.312)
      for(let i=0;i<=count;i++)sill(w*.84*(i/count-.5),v,high*.51,.31,high,.33,timber)
      sill(0,v,high*.7,w*.935,.24,1.27,timber)
      sill(0,v,high*.61,w*.94,.13,1.19,0x6c4b34)
      sill(0,v,high*.09,w*.96,.53,d*.076,0xa89a83)
    }
    bounds[4]=high+4.6
    return true
  }
  if(old||Math.min(w,d)<14||h<25)return false
  if(!cbd&&k%5<2)return false
  const top=cbd?Math.min(h*(.88+(k%7)*.057),24+plaza*.49):h
  const podium=Math.min(19,top*.32)
  const face=cbd?glass[k%glass.length]:color
  const edge=k%2?steel:stone
  bounds[4]=top+4
  wall(0,0,0,podium,w,d,k%2?0xb9b4a8:0x8b8984)
  sill(0,0,podium,w+.23,.87,d+.24,edge)
  if(cbd&&k%4===0){
    // Chamfered octagon made from two intersecting shafts. No corners
    // project beyond the original parcel on the ground.
    const r=Math.min(w,d)*.7
    wall(0,0,podium,top,r,r,face)
    wall(0,0,podium,top-.21,r,r,face,Math.PI*.25)
    sill(0,0,top,r+.5,1.52,r+.5,edge)
    sill(0,0,top-.21,r+.5,1.52,r+.5,edge,Math.PI*.25)
    wall(0,0,top,top+3.8,r*.74,r*.74,0x526875)
  }else if(k%3===0){
    const waist=top*.72
    wall(0,0,podium,waist,w*.85,d*.87,face)
    wall(.071*w,-.05*d,waist,top,w*.65,d*.65,face)
    sill(0,0,waist,w*.88,1.6,d*.89,edge)
    sill(.071*w,-.05*d,top,w*.67,1.33,d*.68,edge)
    sill(.16*w,-.13*d,top+1.84,w*.33,2.93,d*.29,0x576975)
  }else{
    const mirror=k%2?1:-1
    const lower=top*(.59+(k%6)*.054)
    wall(-mirror*w*.13,d*.052,podium,top,w*.58,d*.81,face)
    wall(mirror*w*.28,-d*.093,podium,lower,w*.34,d*.71,cbd?glass[(k+3)%6]:face)
    sill(-mirror*w*.13,d*.052,top,w*.595,1.14,d*.82,edge)
    sill(mirror*w*.28,-d*.093,lower,w*.36,.84,d*.72,edge)
    if(cbd){
      for(const side of [-1,1])sill(-mirror*w*.13+side*.267*w,d*.052,(podium+top)/2,
        .83,top-podium,d*.831,0xb4c4cb)
      sill(-mirror*w*.13,d*.052,top*.67,w*.59,2.11,d*.825,steel)
    }
  }
  return true
}

// A building programme is tied to a plot, not to the order of iteration.
// Keep the metro reservation on the eastern side of Yan'an Road open.
export function programme(e,u,side,style,w,depth,x,z){
  const seed=hash(x,z),cbd=x>8800&&z>4900&&z<8300||x>10800&&z>8700
  if(style===1)return 'lane'
  if(style===4)return e.name==='北山街'?'villa':'lane'
  if(e.id===391)return side>0?(u>170&&u<295?'arcade':u<70||u>340?'gallery':'arcade'):
    u>280&&u<380?'hotel':u<110||u>220&&u<280?'gallery':'arcade'
  if(e.name==='采荷路'&&side<0&&u<420)return 'walkup'
  if(style===0){
    if(depth>18&&w>40&&(z>10800||x>10300&&z<4800)&&seed%3===0)return 'depot'
    if(w>36&&depth>16&&seed%19===4)return seed%2?'clinic':'school'
    if(depth>12&&(z>7900&&x<7350||x>10950&&z<4400)&&seed%4===0)return 'village'
    return (z<3500||x<8650&&z<7700)&&seed%4!==2?'walkup':'flats'
  }
  if(style===3)return seed%7===1?'hotel':cbd?'tower':'office'
  if(/延安路|湖滨|东坡路|平海路|武林路|庆春路/.test(e.name)){
    if(seed%7===0&&depth>13)return 'hotel'
    return x<5750&&z>5750||seed%3===0?'gallery':'arcade'
  }
  if(z>10300&&x>7200&&w>30)return 'office'
  return seed%4===1?'gallery':seed%4===2&&w>31?'arcade':'highstreet'
}

export function profile(kind,e,u,side,w,depth,h,tone,style){
  const k=hash(e.id+35,u*side)
  const heights={
    arcade:[17,20,26,23,32],gallery:[11,14,18,13],hotel:[37,43,51,33],
    tower:[59,81,113,68,41],office:[31,42,54,37],clinic:[26,34],school:[14,18],
    village:[11,14,18],depot:[8,10],walkup:[17.1,20.5,20.5,24],flats:[27.4,34.2,44.4,37.6],
    lane:[8.6,10.6,11.3,9.5],villa:[9,12,12]
  }[kind]
  if(heights)h=heights[k%heights.length]
  if(depth<10)h=Math.min(h,19)
  if(e.id===391&&side>0&&u>195&&u<295)h=u<250?22:17
  if(kind==='walkup')tone=[0xbdb09c,0xb8b6ab,0xc7baaa,0xab977d][k%4]
  if(kind==='lane')tone=[0xe2decc,0xd4cdba,0xe2dfd5][k%3]
  const housing=kind==='flats'||kind==='walkup'||kind==='village'
  const podium=['arcade','gallery','hotel','office','tower','clinic','school','depot'].includes(kind)
  const lintel=kind==='gallery'?5.12:kind==='arcade'?4.7+(k%3)*.44:style===3?5.35:
    style===1||style===4?3.86:housing?3.92:4.38
  const bays=Math.max(1,Math.round(w/(kind==='gallery'?15:kind==='arcade'?12.6:style===3?14:10)))
  return {h,tone,housing,podium,lintel,bays,k}
}

// Several types have taller galleries than the neighbouring street. The
// window shader's cell size is computed afresh for each independent volume.
export function compose(b,put,trim,edges,roof,poster){
  const {x,z,w,h,depth:d,angle,bounds,kind,k,tone,lintel}=b
  const {wall,sill}=volumes(put,trim,{x,z,w,d,angle,bounds})
  const c=Math.cos(angle),s=Math.sin(angle)
  const fit=(u,y,v,width,height,depth,col,rot=0)=>{
    v+=d/2
    edges(x+u*c+s*v,y,z-s*u+c*v,width,height,depth,col,angle+rot,bounds)
  }
  const screen=(u,y,v,width,height,index,rot=0)=>{
    fit(u,y,v,width+.28,height+.28,.24,0x303031,rot)
    const f=d/2+v
    poster(x+u*c+s*f+.131*Math.sin(angle+rot),y,z-s*u+c*f+.131*Math.cos(angle+rot),
      width,height,index,angle+rot,bounds)
  }
  const floor=lintel+.66
  const dark=k%3===0?0x293437:0x413c39
  const accent=[0x9e7b51,0x95735b,0x626765,0x98796a,0x5a655e][k%5]
  if(kind==='arcade'||kind==='gallery'){
    const mall=kind==='arcade',direction=k%2?1:-1
    const top=Math.min(h-1.1,floor+(mall?7.9:5.15))
    const panels=Math.max(3,Math.round(w/(mall?5:3.8)))
    const facing=mall?[0x81776f,0x675b52,0x414b52,0xa39787][k%4]:[0xbcb4a6,0xd1cabc,0x9f9380][k%3]
    const H=top-floor
    wall(0,0,0,floor,w,d,dark)
    wall(0,-.63,floor,top,w-.96,d-1.38,k%2?0x708691:0x677a7c)
    sill(0,0,top+.19,w+.44,.51,d+.74,facing)
    const wing=(k%3? .61:.82)*w
    if(h-top>2.8){
      wall(direction*(w-wing)*.31,-d*.116,top,h,wing,d*.69,0x718086)
      sill(direction*(w-wing)*.31,-d*.116,h+.23,wing+.45,.56,d*.69+.5,dark)
      sill(-direction*w*.26,-d*.04,top+1.08,w*.26,1.48,d*.41,0x716e66)
    }
    // The fluted screen stands in front of the recessed gallery. Its open
    // bays cast actual slanting shadows on the glass and the soffit.
    for(let i=0;i<=panels;i++){
      const u=(i/panels-.5)*(w-.64)
      fit(u,floor+H/2,-.57,mall?.49:.26,H,1.78,facing)
      if(i===panels||!mall)continue
      for(let j=1;j<=3;j++){
        const at=u+j*(w-.64)/panels*.25
        fit(at,floor+H/2,-.12,.15,H,.63,accent,.25+direction*Math.sin(i*.62)*.51)
      }
    }
    for(const sign of [-1,1])fit(sign*(w/2-.42),floor+H*.51,-d*.5,.73,H+.26,d+.51,facing)
    fit(0,top-.32,-.04,w,.58,.83,facing)
    fit(0,floor+.24,-.22,w,.42,2.23,dark)
    if(!mall)fit(0,floor+H*.52,-.51,w,.24,1.74,facing)
    const adWidth=Math.min(w*(mall?.46:.38),H*1.71)
    const billboard=b.ad??(k%4)
    if(mall||k%3===0){
      screen(direction*(w*.45-adWidth/2),floor+H*.505,.54,adWidth,H-.42,billboard)
    }
    if(b.corner){
      // Return the shop into the pedestrian passage below the gallery.
      const end=b.corner,turn=end*Math.PI/2,at=end*w*.5
      fit(at+end*.22,floor+.26,-d*.38,d*.78,.54,1.85,dark,turn)
      for(let j=0;j<=6;j++){
        const v=-.32-(d-.64)*j/6
        fit(at+end*.42,floor+H*.51,v,.175,H-.32,.46,accent,turn)
        if(j<5)fit(at+end*.21,floor*.48,v,.083,floor,.49,dark,turn)
      }
      const gate=Math.min(4,d*.31)
      fit(at+end*.22,2.15,-gate,gate*1.5,4,.29,0x243537,turn)
      fit(at+end*.38,3.92,-gate,gate*1.61,.31,.86,accent,turn)
      fit(at+end*.57,2.07,-gate,.093,3.63,.17,0x9b9077,turn)
      for(const sign of [-1,1]){
        fit(at+end*.57,2,-gate+sign*gate*.69,.13,3.73,.24,accent,turn)
        fit(at+end*.6,1.67,-gate+sign*.17,.07,1.16,.1,0xe2d3b4,turn)
      }
      fit(at+end*.68,.258,-gate,gate*1.56,.11,1.52,0x8f8e84,turn)
    }
    // The second building on Yan'an Road forms the opposite abutment.
    if(b.bridge){
      const t=-23
      wall(t,-d*.5+4.3,8.5,12.95,12.8,5.53,0x6d8d98)
      for(const y of [7.1,13])fit(t,y,-d+4.3,12.95,.35,6.28,stone)
      for(let j=-4;j<=4;j++)fit(t+j*1.32,10.02,-d+7.14,.14,5.78,.27,steel)
    }
    return
  }

  if(kind==='depot'){
    wall(0,-2.4,0,h,w,d-4.8,0x7f8581)
    sill(0,0,h,w+.5,.54,d+.65,0x516770)
    const bays=Math.max(2,Math.floor(w/8.5))
    for(let j=0;j<bays;j++){
      const at=w*((j+.5)/bays-.5)
      fit(at,2.64,-4.7,6.37,5.4,.28,0x303a40)
      for(let i=0;i<9;i++)fit(at,4.84-i*.42,-4.5,5.8,.394,.2,0x839196)
      for(const sign of [-1,1])fit(at+sign*2.93,1.03,-2.5,.27,1.81,.33,0xd7a637)
    }
    fit(0,5.64,-2.33,w,.36,5.64,steel)
    return
  }

  if(b.podium){
    const lobby=kind==='clinic'||kind==='school',tower=kind==='tower'
    const base=lobby?floor+.97:Math.min(h*.44,floor+5.6)
    const alpha=kind==='hotel'?.49:tower?.71:lobby?.88:.79
    const mark=k%2?1:-1,upper=mark*w*(1-alpha)*.37
    const palette=kind==='hotel'?0xbba589:kind==='school'?0xa17c62:kind==='clinic'?0xe1ddd0:glass[k%6]
    wall(0,0,0,base,w,d,0x768f99)
    sill(0,0,base,w+.5,.81,d+.49,steel)
    wall(upper,-d*.067,base,h,alpha*w,d*.773,palette)
    sill(upper,-d*.067,h+.22,alpha*w+.32,.52,d*.773+.43,steel)
    if(tower||kind==='hotel')wall(-mark*w*.31,d*.036,base,h*.72,w*.315,d*.81,glass[(k+2)%6])
    if(lobby){
      for(let y=base+3.49;y<h;y+=3.59)sill(upper,-d*.067,y,alpha*w+.51,.74,d*.773+1.17,0xe4e2d8)
      fit(-mark*w*.34,base*.67,.48,3.2,base*1.16,2.04,palette)
    }else{
      for(const sign of [-1,1])sill(upper+sign*(alpha*w*.47),-.066*d,(h+base)*.5,1,h-base,d*.84,stone)
      for(let u=-w*.45;u<w*.48;u+=3.5)fit(u,base*.5,.32,.41,base,.9,k%3?steel:accent)
      if(kind==='hotel')screen(-mark*w*.31,base+4,-d*.059+.19,4.74,8.48,5)
    }
    return
  }
  wall(0,0,0,h,w,d,tone)
  if(kind==='lane'||kind==='villa'){
    const villa=kind==='villa'
    const ridge=villa?0x855545:0x354044
    sill(0,0,h+.18,w+1.16,.64,d+1.73,0x3a302b)
    const count=Math.max(1,Math.floor(w/14.5))
    for(let i=0;i<count;i++){
      const u=w*((i+.5)/count-.5),peak=2.6+((k+i)%3)*.47
      roof(x+u*c,h+.5+peak/2,z-u*s,w/count+.97,peak,d+2,ridge,angle,bounds)
      sill(u,0,h+.51+peak,w/count*.91,.36,.57,0x30393a)
      if(i===count-1||villa)continue
      // Stepped fire walls divide adjacent tiled roofs.
      const end=u+w/count*.5
      for(let j=0;j<3;j++){
        const rise=1.7+j*1.21,span=d*(1-j*.31)+.1
        sill(end,0,h+rise/2,.42,rise,span,0xd6d1c5)
        sill(end,0,h+rise,.68,.22,span+.38,ridge)
      }
    }
    for(let j=0;j<=b.bays*3;j++){
      const at=w*(j/(b.bays*3)-.5)
      fit(at,(h+floor)*.5,.22,.17,h-floor,.49,villa?0xd8cdb2:0x452f22)
    }
    fit(0,floor+.75,.62,w,.19,1.6,0x422d24)
    fit(0,floor+1.56,1.23,w,.095,.1,0x372c25)
    return
  }
  sill(0,0,h+.44,w+.55,.94,d+.48,kind==='village'?0xa35741:tone)
  if(b.housing){
    const at=(k%2?1:-1)*w*.196
    if(kind!=='village'){
      wall(at,-d*.07,0,h+.92,3.96,d*1.25,kind==='walkup'?0x957c68:0x6a7579)
      sill(at,-d*.07,h+1.09,4.34,.52,d*1.26,0xb4aea1)
    }
    if(kind==='flats'){
      wall(-at,-d*.068,h,h+4.32,w*.31,d*.53,0x837d71)
      for(const sign of [-1,1])fit(sign*w*.46,h*.5,.6,.74,h,1.44,0xd0cbbf)
    }
    if(kind==='village')for(const sign of [-1,1])fit(sign*w*.31,h*.54,.39,w*.156,h*.92,1.04,0x927c6a)
    if(b.gated){
      const span=w*.5-3.86
      for(const sign of [-1,1]){
        fit(sign*(3.86+span*.5),.72,2.24,span,1.36,.43,0x938779)
        fit(sign*(3.86+span*.5),1.48,2.24,span,.19,.58,0x484747)
        fit(sign*(3.86+span*.5),.83,1.6,span,1.36,.95,0x455832)
        fit(sign*3.8,1.73,2.11,.65,3.45,.96,0x7b766d)
      }
      fit(0,2.18,.07,7.1,4.35,.25,0x131d20)
      fit(0,3.64,1.18,8.9,.39,4,0x514335)
      fit(2.19,.64,1.99,.37,1.07,.38,0xba8a3c)
      fit(.02,1.05,2.1,4.43,.18,.13,0xe5e1d4)
      for(let i=-2;i<=2;i++)fit(i*.79,1.05,2.18,.35,.19,.04,0xc4472d)
      screen(0,3.69,3.35,7.7,.95,6)
    }
  }
}
