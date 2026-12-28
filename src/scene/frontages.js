import * as T from 'three'
import {roads,along} from '../world.js'
import frontages from './fronts.json' with {type:'json'}
import {batch,randomSource,unitBox} from './shapes.js'

// The business names here are scenery. Interactive restaurants and staffed
// gates have their own address, nameplate, props and order logic in stops.js.
const names=[
  ['邻里超市','洗衣坊','良方药房','绿芽鲜果','快印图文','朝晖花店','四季理发','缝补改衣','电动车维修','匠心五金'],
  ['钱塘笔庄','和春药铺','清河茶行','知味糕团','江南布艺','西泠印坊','杭绣','临水书社','云锦丝绸','竹木小器'],
  ['拾光眼镜','边走边读','小满花房','白露烘焙','悦动健身','漫游唱片','时光相馆','小春百货','一日三餐','湖滨鞋店'],
  ['数码体验','晨光文印','开放工坊','江畔中心','智谷大厦','城市展厅','钱江广场','联合办公','青禾科技','新城书店'],
  ['南山画廊','湖畔咖啡','桂雨茶室','听风书房','小筑客栈','手作陶艺','梧桐里','湖山文创','三潭书屋','望山茶舍']
]
const colors=[
  ['#ac432e','#37666a','#297857','#cd702f','#184b80','#824f63'],
  ['#502f23','#902f22','#433128','#27483c'],
  ['#134956','#f1d7a4','#773d41','#ce5730','#263743','#3b6957'],
  ['#20445d','#244e5f','#263348','#dadbd2','#233842'],
  ['#624336','#4b5947','#273c3e','#f3dba7']
]
const walls=[
  [0xffe4b9,0xbfc6bc,0xffead1,0xeac39e,0xcba287],
  [0xf1e6cc,0xfff2da,0xe8d9c5],
  [0xf3dfc7,0xb2bbba,0xf8e3bc,0xe6e3d6],
  [0x92bbcc,0x91b6b7,0x9ec8d8,0x8eacc9],
  [0xfcebd3,0xf2e2c2,0xd3b698]
]

// Batched storefronts share one locally drawn atlas, including the interior,
// recesses and glazing. The raised canopies, piers and roofs are geometry.
function storefronts(night){
  const canvas=document.createElement('canvas'),w=288,h=150
  canvas.width=w*10;canvas.height=h*5
  const c=canvas.getContext('2d'),random=randomSource(738)
  const rect=(color,...args)=>{c.fillStyle=color;c.fillRect(...args)}
  for(const [style,row] of names.entries())for(const [i,name] of row.entries()){
    const old=style===1||style===4,office=style===3
    const frame=old?'#4b3025':office?'#2b4052':'#344147'
    const base=colors[style][i%colors[style].length]
    const ink=base.startsWith('#f')||base.startsWith('#d')&&office?'#25303a':'#ffefce'
    c.save();c.translate(i*w,style*h)
    rect(frame,0,0,w,h)
    const glass=c.createLinearGradient(0,32,0,146)
    glass.addColorStop(0,office?'#192d41':'#352f29')
    glass.addColorStop(.46,old?'#c38650':office?'#7497a6':'#a1b2ac')
    glass.addColorStop(1,old?'#483322':'#273b43')
    rect(glass,3,40,w-6,106)
    for(let j=0;j<6;j++){
      const x=6+46*j
      if(j===2||j===3){
        rect('#182934aa',x+3,62,41,81)
        rect('#ebd3a9',x+(j===2?37:6),90,2,19)
        rect('#ffedcb60',x+4,79,39,3)
      }else if(!office){
        for(let y=85;y<=119;y+=17){
          rect(frame,x+1,y,41,3)
          for(let n=0;n<6;n++){
            const height=4+random()*10
            rect(['#ffe2a9','#af5334','#6d9081','#d59243','#ece1cc'][Math.floor(random()*5)],x+3+n*6.3,y-height,5.32,height)
          }
        }
      }else{
        rect('#c9e1de66',x+1,88,42,8)
        rect('#f3cf8c',x+4,46,32,3)
      }
      rect('#1e374658',x,43,43,99)
      rect(frame,x-2,39,4,105)
      rect('#ffdb99',x+10,49,21,2.5)
      if(old)for(let m=0;m<4;m++)rect(frame,x+m*11,39,2,26)
    }
    c.fillStyle='#c6eff522'
    for(const x of [-12,68,207]){
      c.beginPath();c.moveTo(x,134);c.lineTo(x+38,41);c.lineTo(x+71,41);c.lineTo(x+28,134);c.fill()
    }
    rect(frame,0,61,w,4)
    rect('#b9afa0',0,142,w,8)
    rect(base,4,2,w-8,37)
    rect(ink,7,35,w-14,1.6)
    c.font=(old?'bold 26px "Songti SC",serif':'bold 25px "PingFang SC",sans-serif')
    c.textAlign='center';c.textBaseline='middle';c.fillStyle=ink
    c.fillText([...name].join(old?'  ':' '),144,20,226)
    if(office){
      rect(ink,23,11,7,15);rect(ink,33,7,7,19)
    }else if(old){
      for(const x of [17,270]){rect('#ca3922',x-7,34,14,23);rect('#f6bd55',x-6,55,12,3)}
    }else if(!(i%3)){
      for(let n=0;n<16;n++)rect(n%2?'#f6dda9':base,3+n*17.6,38,17.8,12)
      rect('#17263685',3,50,282,5)
    }
    c.restore()
  }
  const texture=new T.CanvasTexture(canvas)
  texture.colorSpace=T.SRGBColorSpace;texture.anisotropy=4
  const mat=new T.MeshLambertMaterial({map:texture})
  mat.onBeforeCompile=shader=>{
    shader.uniforms.streetNight=night
    // Instance colour carries the centre of a tile in UV space.
    shader.vertexShader=shader.vertexShader.replace('#include <uv_vertex>',`
      #include <uv_vertex>
      vMapUv=instanceColor.xy+(uv-0.5)*vec2(.099,.197);
    `).replace('#include <color_vertex>','vColor=vec3(1.);')
    shader.fragmentShader='uniform float streetNight;\n'+shader.fragmentShader.replace('#include <emissivemap_fragment>',`
      #include <emissivemap_fragment>
      totalEmissiveRadiance+=diffuseColor.rgb*vec3(1.32,1.12,.89)*streetNight;
    `)
  }
  return mat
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
const minHeights=[29,18,23,51,16],floors=[5,2,4,11,2]
export function streetBlocks(scene,night,put,trim,shade){
  const random=randomSource(11419)
  const matte=new T.MeshLambertMaterial()
  const roof=batch(scene,pitchedRoof(),matte,590,870,true)
  const sign=batch(scene,new T.PlaneGeometry(1,1),storefronts(night),490,560,true)
  const edges=batch(scene,unitBox,matte,420,440,true)
  const swatches=Array.from({length:50},(_,i)=>new T.Color((i%10+.5)/10,1-(Math.floor(i/10)+.5)/5,1))
  for(const [id,at,w,depth,style] of frontages){
    const e=roads[id],side=Math.sign(at),u=Math.abs(at)
    const angle=-Math.atan2(e.dy,e.dx)+(side>0?Math.PI:0)
    const xy=(du=0,extra=0)=>along(e,u-du*side,side*(34.5-extra))
    const {x,y:z}=xy(0,-depth/2)
    const h=minHeights[style]+Math.floor(random()*floors[style])*6
    const bounds=[x,z,w,depth+1,h+3,angle]
    const heritage=style===1||style===4
    const tone=walls[style][Math.floor(random()*walls[style].length)]
    const rim=heritage?0x483b36:style===3?0x324e5d:0xcebaa1
    const lintel=style===3?14:heritage?10:12
    put(x,h/2,z,w,h,depth,tone,angle,bounds)
    shade(x+3,.262,z-1,w*1.07,1,depth*1.15,0xffffff,angle)
    if(heritage){
      trim(x,h+.49,z,w+1.6,1.2,depth+3,0x313f48,angle,bounds)
      roof(x,h+3.42,z,w+1.8,5.15,depth+3.5,0x465360,angle,bounds)
      trim(x,h+6,z,w*.89,.49,.94,0x2d414c,angle,bounds)
    }else{
      trim(x,h+.48,z,w+.88,1,depth+.99,rim,angle,bounds)
      if(h>36)trim(x,h+2.21,z,w*.51,3.38,depth*.59,0x97a5ab,angle,bounds)
    }
    const walk=xy(0,1.46)
    trim(walk.x,.021,walk.y,w,.242,3.31,0xc7bfb1,angle,bounds)
    const face=xy(0,.14)
    const bays=Math.max(1,Math.round(w/(style===3?36:25)))
    const span=w/bays,seed=Math.floor(random()*10)
    for(let j=0;j<bays;j++){
      const p=xy((j+.5)*span-w/2,.19)
      sign(p.x,lintel/2+.18,p.y,span-.125,lintel,1,swatches[style*10+(seed+j*3)%10],angle,bounds)
    }
    trim(face.x,lintel+.43,face.y,w+.44,.81,heritage?4.55:3.35,rim,angle,bounds)
    for(let j=0;j<=bays;j++){
      const col=xy(j*span-w/2,.411)
      edges(col.x,lintel/2,col.y,.83,lintel,.87,heritage?0x684532:0xb7aaa0,angle,bounds)
    }
    if(heritage){
      const cap=xy(0,1.39)
      roof(cap.x,lintel+1.13,cap.y,w+.85,1.86,4.66,0x36464d,angle,bounds)
      for(let j=0;j<5;j++){
        const post=xy(w*(j-2)/4,.465)
        edges(post.x,(lintel+h)/2,post.y,.46,h-lintel,.68,0x583f32,angle,bounds)
      }
    }else if(style===0){
      for(let y=lintel+4.96;y<h-3;y+=9.6){
        const bal=xy(0,.88)
        edges(bal.x,y,bal.y,w*.9,.638,2.36,0xe1d8c6,angle,bounds)
        const rail=xy(0,1.91)
        edges(rail.x,y+1.31,rail.y,w*.87,1.92,.233,0x556874,angle,bounds)
      }
    }else if(style===3){
      for(const k of [-.45,.45]){
        const col=xy(w*k,.45)
        trim(col.x,(lintel+h)/2,col.y,1.23,h-lintel,.99,0xc7d2d4,angle,bounds)
      }
    }
  }
  roof.finish();sign.finish();edges.finish()
}
