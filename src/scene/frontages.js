import * as T from 'three'
import {roads,along} from '../world.js'
import frontages from './fronts.json' with {type:'json'}
import {batch,randomSource,unitBox} from './shapes.js'
import {environment} from './materials.js'
import {infill} from './infill.js'
import {blockDetails} from './block-details.js'
import {programme,profile,compose} from './architecture.js'
import {displays} from './directory.js'

// The business names here are scenery. Interactive restaurants and staffed
// gates have their own address, nameplate, props and order logic in stops.js.
const names=[
  ['邻里超市','洗衣坊','良方药房','绿芽鲜果','快印图文','朝晖花店','四季理发','缝补改衣','电动车维修','匠心五金'],
  ['钱塘笔庄','和春药铺','清河茶行','知味糕团','江南布艺','西泠印坊','杭绣','临水书社','云锦丝绸','竹木小器'],
  ['拾光眼镜','湖滨书局','小满花房','白露烘焙','悦动服饰','漫游唱片','时光相馆','小春百货','一日三餐','江南丝绸'],
  ['数码体验','晨光文印','开放工坊','江畔中心','智谷大厦','城市展厅','钱江广场','联合办公','青禾科技','新城书店'],
  ['南山画廊','湖畔咖啡','桂雨茶室','听风书房','小筑客栈','手作陶艺','梧桐里','湖山文创','三潭书屋','望山茶舍']
]
const colors=[
  ['#ac432e','#37666a','#297857','#cd702f','#184b80','#824f63'],
  ['#502f23','#902f22','#433128','#27483c'],
  ['#102c35','#8a3524','#30433e','#edd7b3','#202332','#803932','#303c55','#275747','#be5032','#312423'],
  ['#20445d','#244e5f','#263348','#dadbd2','#233842'],
  ['#624336','#4b5947','#273c3e','#f3dba7']
]
const walls=[
  [0xffe4b9,0xbfc6bc,0xffead1,0xeac39e,0xcba287],
  [0xf1e6cc,0xfff2da,0xe8d9c5],
  [0xe6d9c9,0xa3afae,0x9b887d,0xe6e3d6,0x787b7a,0xb5aaa1],
  [0x92bbcc,0x91b6b7,0x9ec8d8,0x8eacc9],
  [0xfcebd3,0xf2e2c2,0xd3b698]
]

// A section through a shopfront. The fascia and display plinth come
// forward, leaving room for the glass, doors and display cases in between.
function shopSection(){
  const pos=[],uv=[],index=[]
  for(const [y,z] of [[0,.69],[.049,.69],[.049,0],[.738,0],[.738,.74],[1,.74]]){
    const k=pos.length/3
    pos.push(-.5,y-.5,z,.5,y-.5,z);uv.push(0,y,1,y)
    if(k)index.push(k-2,k-1,k,k,k-1,k+1)
  }
  const geo=new T.BufferGeometry()
  geo.setAttribute('position',new T.Float32BufferAttribute(pos,3))
  geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
  geo.setIndex(index)
  const out=geo.toNonIndexed()
  out.computeVertexNormals()
  return out
}

const taglines=['SPECTACLES','BOOKS & COFFEE','FLORIST','BAKERY & CAFÉ','ACTIVE WEAR','RECORDS','PHOTO STUDIO','DEPARTMENT STORE','HANGZHOU CUISINE','SILK & TEXTILE']
function storefronts(scene){
  const canvas=document.createElement('canvas'),w=288,h=150
  canvas.width=3840;canvas.height=1000
  const c=canvas.getContext('2d'),random=randomSource(738)
  c.scale(4/3,4/3)
  const rect=(color,...args)=>{c.fillStyle=color;c.fillRect(...args)}
  for(const [style,row] of names.entries())for(const [i,name] of row.entries()){
    const old=style===1||style===4,office=style===3
    const frame=old?'#4b3025':office?'#2b4052':'#344147'
    const base=colors[style][i%colors[style].length]
    const ink=/^#[def]/.test(base)?'#25303a':'#ffefce'
    c.save();c.translate(i*w,style*h)
    rect(frame,0,0,w,h)
    const glass=c.createLinearGradient(0,32,0,146)
    glass.addColorStop(0,office?'#192d41':'#352f29')
    glass.addColorStop(.46,old?'#93603f':office?'#7497a6':['#71736d','#72604f','#4c614e','#795245','#768481'][i%5])
    glass.addColorStop(1,old?'#483322':'#16242b')
    rect(glass,3,40,w-6,106)
    for(let j=0;j<6;j++){
      const x=6+46*j
      if(j===2||j===3){
        rect('#182934aa',x+3,62,41,81)
        rect('#ebd3a9',x+(j===2?37:6),90,2,19)
        rect('#ffedcb60',x+4,79,39,3)
      }else if(!office&&(style===0||i===1||i===7)){
        for(let y=85;y<=119;y+=17){
          rect(frame,x+1,y,41,3)
          for(let n=0;n<6;n++){
            const height=4+random()*10
            rect(['#ffe2a9','#af5334','#6d9081','#d59243','#ece1cc'][Math.floor(random()*5)],x+3+n*6.3,y-height,5.32,height)
          }
        }
      }else if(office){
        rect('#c9e1de66',x+1,88,42,8)
        rect('#f3cf8c',x+4,46,32,3)
      }else{
        const step=i%2?5:13
        for(let k=0;k<42;k+=step)rect(i%2?'#cf947a43':'#5b50494b',x+k,64,2,73)
        if(style===2&&i===5){
          c.fillStyle='#1c191c';c.beginPath();c.arc(x+22,86,14,0,Math.PI*2);c.fill()
          c.fillStyle='#a46148';c.beginPath();c.arc(x+22,86,4,0,Math.PI*2);c.fill()
        }
      }
      rect('#1e374658',x,43,43,99)
      rect(frame,x-2,39,4,105)
      rect('#ffdb99',x+10,49,21,2.5)
      if(old)for(let m=0;m<4;m++)rect(frame,x+m*11,39,2,26)
    }
    rect(frame,0,61,w,4)
    rect('#574e49',0,142,w,8)
    rect(base,4,2,w-8,37)
    if(old)rect(ink,7,35,w-14,1.1)
    c.font=old?'bold 26px "Songti SC",serif':style===2?'600 20px "PingFang SC",sans-serif':'bold 25px "PingFang SC",sans-serif'
    c.textAlign='center';c.textBaseline='middle';c.fillStyle=ink
    c.shadowColor='#150f0dba';c.shadowOffsetY=1.6;c.shadowBlur=1
    c.fillText([...name].join(old||style===2?'  ':' '),144,style===2?16:20,226)
    c.shadowOffsetY=c.shadowBlur=0
    if(style===2){
      c.font='600 6px Helvetica,sans-serif'
      c.fillText([...taglines[i]].join(' '),144,30,190)
      for(const x of [30,258])rect(ink,x-14,19,28,.9)
    }
    if(office){
      rect(ink,23,11,7,15);rect(ink,33,7,7,19)
    }
    c.restore()
  }
  const texture=new T.CanvasTexture(canvas)
  texture.colorSpace=T.SRGBColorSpace;texture.anisotropy=4
  const mat=new T.MeshLambertMaterial({map:texture})
  mat.onBeforeCompile=shader=>{
    environment(shader,scene.userData)
    // Instance colour carries the centre of a tile in UV space.
    shader.vertexShader=shader.vertexShader.replace('#include <uv_vertex>',`
      #include <uv_vertex>
      vMapUv=instanceColor.xy+(uv-0.5)*vec2(.099,.197);
    `).replace('#include <color_vertex>','vColor=vec3(1.);')
    shader.fragmentShader=shader.fragmentShader.replace('#include <opaque_fragment>',`
      vec2 tile=fract(vMapUv*vec2(10.,5.));
      float lit=streetNight+.13*wetness;
      if(tile.y>.739){
        float signInk=smoothstep(.28,.75,dot(diffuseColor.rgb,vec3(.27,.57,.16)));
        outgoingLight+=diffuseColor.rgb*(.22+lit*(.69+signInk*.8));
      }else if(tile.y>.06){
        vec3 eye=normalize(vViewPosition);
        vec3 r=inverseTransformDirection(reflect(-eye,normal),viewMatrix);
        float rim=pow(1.-clamp(dot(eye,normal),0.,1.),3.);
        vec3 display=diffuseColor.rgb*mix(vec3(.32,.27,.24),vec3(2.23,1.58,1.1),lit);
        vec3 reflected=reflectStreet(r,.55);
        outgoingLight=mix(outgoingLight*.52+display,reflected, (.16+.62*rim)*(1.-.38*lit));
      }
      #include <opaque_fragment>
    `)
  }
  return mat
}

// The projecting nameboards face approaching pedestrians and traffic.
// Both sides use the same typography, read from top to bottom.
function blades(night){
  const canvas=document.createElement('canvas')
  canvas.width=1120;canvas.height=2000
  const c=canvas.getContext('2d')
  c.textAlign='center';c.textBaseline='middle'
  for(const [style,row] of names.entries())for(const [i,name] of row.entries()){
    c.save();c.translate(i*112,style*400)
    const old=style===1||style===4,base=colors[style][i%colors[style].length]
    c.fillStyle=base;c.fillRect(0,0,112,400)
    c.fillStyle=c.strokeStyle=/^#[def]/.test(base)?'#2e2926':'#fff1db'
    c.lineWidth=2;c.strokeRect(7,8,98,384)
    c.font=old?'bold 64px "Songti SC",serif':'600 60px "PingFang SC",sans-serif'
    const step=Math.min(84,338/name.length)
    for(let j=0;j<name.length;j++)c.fillText(name[j],56,200+(j-(name.length-1)*.5)*step)
    c.restore()
  }
  const map=new T.CanvasTexture(canvas)
  map.colorSpace=T.SRGBColorSpace;map.anisotropy=4
  const material=new T.MeshLambertMaterial({map})
  material.onBeforeCompile=shader=>{
    shader.uniforms.streetNight=night
    shader.vertexShader=shader.vertexShader.replace('#include <uv_vertex>',`
      #include <uv_vertex>
      vMapUv=instanceColor.xy+vec2(uv.x-.5,uv.y-.5)*vec2(.098,.198)*abs(normal.z);
    `).replace('#include <color_vertex>','vColor=vec3(1.);')
    shader.fragmentShader='uniform float streetNight;\n'+shader.fragmentShader.replace('#include <emissivemap_fragment>',`
      #include <emissivemap_fragment>
      totalEmissiveRadiance+=diffuseColor.rgb*(.19+streetNight*1.74);
    `)
  }
  return material
}

function pitchedRoof(){
  const roof=new T.BoxGeometry(1,1,1)
  const pos=roof.attributes.position
  for(let i=0;i<pos.count;i++)if(pos.getY(i)>0){
    pos.setZ(i,pos.getZ(i)*.039)
    pos.setX(i,pos.getX(i)*.86)
  }
  roof.computeVertexNormals()
  return roof
}

function roofTiles(scene){
  const mat=new T.MeshStandardMaterial({roughness:.76})
  mat.onBeforeCompile=shader=>{
    shader.uniforms.rainLevel=scene.userData.rainLevel
    const vary='varying vec2 tiles;\n'
    shader.vertexShader=vary+shader.vertexShader.replace('#include <begin_vertex>',`
      #include <begin_vertex>
      tiles=position.xy*vec2(length(instanceMatrix[0].xyz)*5.5,length(instanceMatrix[1].xyz)*4.4);`)
    shader.fragmentShader=vary+'uniform float rainLevel;\n'+shader.fragmentShader
      .replace('#include <color_fragment>',`
        #include <color_fragment>
        float sharp=1.-smoothstep(.12,.61,length(fwidth(tiles)));
        float roundTile=cos(tiles.x*6.283);
        float lap=1.-smoothstep(.012,.13,fract(tiles.y));
        float tint=fract(sin(dot(floor(tiles),vec2(11.239,37.75)))*3471.);
        diffuseColor.rgb*=.91+sharp*(.22*roundTile-.34*lap+.21*tint)-.17*rainLevel;
      `).replace('#include <roughnessmap_fragment>',`
        #include <roughnessmap_fragment>
        roughnessFactor-=.35*rainLevel+.076*sharp*roundTile;
      `)
  }
  return mat
}
const minHeights=[20,11,16,45,10],floors=[5,2,4,11,2]
export function streetBlocks(scene,night,put,trim,shade,wet){
  const random=randomSource(11419)
  const matte=new T.MeshStandardMaterial({roughness:.72,metalness:.09})
  const roof=batch(scene,pitchedRoof(),roofTiles(scene),420,935,true)
  // OSM sites are constructed first. Finish their roof ridges in the same
  // batches as street fronts before generating the untagged second row.
  for(const wing of scene.userData.lakesideRoofs||[])roof(...wing)
  scene.userData.lakesideRoofs=null
  const sign=batch(scene,shopSection(),storefronts(scene),320,320,true)
  const edges=batch(scene,unitBox,matte,420,440,true)
  const board=batch(scene,unitBox,blades(night),320,290,true)
  const add=blockDetails(scene)
  const poster=displays(scene,night)
  const neighbours=new Map(),gates=new Map()
  scene.userData.gates=gates
  const swatches=Array.from({length:50},(_,i)=>new T.Color((i%10+.5)/10,1-(Math.floor(i/10)+.5)/5,1))
  const lots=scene.userData.software?frontages:frontages.concat(infill(frontages,wet,lot=>{scene.userData.lotOccupied=lot}))
  for(const [id,at,w,depth,style,front=16] of lots){
    const e=roads[id],side=Math.sign(at),u=Math.abs(at)
    const angle=-Math.atan2(e.dy,e.dx)+(side>0?Math.PI:0)
    const xy=(du=0,extra=0)=>along(e,u-du*side,side*(front-extra))
    const {x,y:z}=xy(0,-depth/2)
    const size=Math.min(depth<10?16:Infinity,minHeights[style]+Math.floor(random()*floors[style])*5)
    const base=walls[style][Math.floor(random()*walls[style].length)]
    const kind=programme(e,u,side,style,w,depth,x,z)
    const plan=profile(kind,e,u,side,w,depth,size,base,style)
    const {h,tone,housing,podium,lintel,bays,k}=plan
    const heritage=kind==='lane'||kind==='villa'
    const rim=heritage?0x483b36:podium?0x404347:tone
    const span=w/bays
    const bounds=[x,z,w,depth+2,h+5,angle]
    // Leave an opening through the planting and fence. Street lamps are
    // on a separate grid, so only use entrances with a clear approach.
    const gateList=gates.get(id)||[]
    const gated=housing&&w>27&&depth>13&&(k%5===0||id===726&&u<100)&&
      Math.abs((u-29)-43*Math.round((u-29)/43))>5&&
      !gateList.some(g=>side===g.side&&Math.abs(u-g.u)<170)
    if(gated){
      gateList.push({u,side})
      gates.set(id,gateList)
    }
    const lot={...plan,x,z,w,depth,angle,style,bounds,front,span,kind,gated,
      corner:id===391&&side===1&&(u===221||u===273)?(u===221?-1:1):0,
      bridge:id===391&&side===1&&u===221,ad:id===391&&u>105&&u<150?0:z<4950&&x<5950&&k%3===0?4:null}
    compose(lot,put,trim,edges,roof,poster)
    shade(x+3,.262,z-1,w*1.07,1,depth*1.15,0xffffff,angle)
    const walk=xy(0,(front-15.9)*.5)
    trim(walk.x,-.679,walk.y,w,1.837,front-15.7,0x928c81,angle,bounds)
    const face=xy(0,.14)
    // The same shop must not repeat on either side of a building joint.
    const key=id*16+side*4+style,used=neighbours.get(key)||[]
    neighbours.set(key,used)
    const decor=Math.floor(random()*10)
    let seed=decor,clearance=-1
    for(let k=0;k<10;k++){
      const choice=(decor+k)%10
      let gap=Infinity
      for(let j=0;j<bays;j++){
        const spot=u-side*((j+.5)*span-w/2),code=(choice+j*3)%10
        for(const other of used)if(other.code===code)gap=Math.min(gap,Math.abs(other.spot-spot))
      }
      if(gap>clearance){clearance=gap;seed=choice}
      if(gap>68)break
    }
    const shops=!gated&&kind!=='depot'
    add({...lot,seed,decor,shops})
    if(!shops)continue
    for(let j=0;j<bays;j++){
      const dx=(j+.5)*span-w/2,p=xy(dx,.06)
      used.push({spot:u-side*dx,code:(seed+j*3)%10})
      const swatch=swatches[style*10+(seed+j*3)%10]
      sign(p.x,lintel/2+.24,p.y,span-.125,lintel,1,swatch,angle,bounds)
      if(style!==3&&(j+decor)%3===0){
        const b=xy(dx+span*.47,1.22)
        const tall=(decor+j)%2===1,mid=tall?7.15:3.9
        board(b.x,mid,b.y,tall?1.34:.77,tall?4.98:2.48,.195,swatch,angle+Math.PI*.5,bounds)
        const pole=xy(dx+span*.47,.51)
        edges(pole.x,mid,pole.y,.107,tall?3.4:1.68,1.02,0x303940,angle,bounds)
      }
    }
    trim(face.x,lintel+.44,face.y,w+.36,.42,heritage?4.55:2.46,rim,angle,bounds)
    for(let j=0;j<=bays;j++){
      const col=xy(j*span-w/2,.43)
      edges(col.x,lintel/2+.12,col.y,.36,lintel+.23,.91,heritage?0x684532:0x565554,angle,bounds)
    }
    if(heritage){
      const cap=xy(0,1.39)
      roof(cap.x,lintel+1.13,cap.y,w+.85,1.86,4.66,0x36464d,angle,bounds)
      for(let j=0;j<5;j++){
        const post=xy(w*(j-2)/4,.465)
        edges(post.x,(lintel+h)/2,post.y,.46,h-lintel,.68,0x583f32,angle,bounds)
      }
    }
  }
  poster.finish()
  roof.finish();sign.finish();edges.finish();board.finish()
}
