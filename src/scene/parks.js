import * as T from 'three'
import {batch,unitBox,randomSource,TAU} from './shapes.js'
import {surface,treeCrown} from './surfaces.js'
import {sights,roads} from '../world.js'

// The compact canopy meshes and simple discs keep the parks cheap on phones.
const foliage=[0x337856,0x579949,0x86b957,0x6cad63,0x449061,0xa6c03e,0x559459]
export const shadowMaterial=new T.MeshBasicMaterial({transparent:true,opacity:.23,color:0x223b48,depthWrite:false})
export const diskGeometry=new T.CircleGeometry(1,10).rotateX(-Math.PI/2)
export function parks(scene,wet){
  const random=randomSource(85)
  const lamp=new T.MeshLambertMaterial()
  const trees=batch(scene,treeCrown(scene.userData.software),surface(scene,'trees'),330,680,true)
  const canopy=batch(scene,new T.ConeGeometry(1,1,7),lamp,330,740,true)
  const patches=batch(scene,new T.CylinderGeometry(1,1,1,32),lamp,580,1020)
  const pieces=batch(scene,unitBox,lamp,330,580,true)
  const shade=batch(scene,diskGeometry,shadowMaterial,330,390)
  const mask=document.createElement('canvas')
  mask.width=1450;mask.height=1750
  const ctx=mask.getContext('2d')
  ctx.scale(.1,.1);ctx.translate(0,1700)
  ctx.lineWidth=73;ctx.lineCap='round'
  for(const {a,b} of roads){ctx.moveTo(a.x,a.y);ctx.lineTo(b.x,b.y)}
  ctx.stroke()
  const values=ctx.getImageData(0,0,mask.width,mask.height).data
  const busy=(x,z)=>values[(Math.floor(x/10)+Math.floor((z+1700)/10)*1450)*4+3]>65
  function tree(x,z,h,style=0,y=-1){
    const col=foliage[Math.floor(random()*foliage.length)]
    const r=h*.4
    shade(x+2,y+.27,z-2,r*1.2,1,r,0xffffff)
    pieces(x,y+h*.31,z,h*.083,h*.67,h*.085,0x77513d)
    if(style===1){
      for(let k=0;k<3;k++)canopy(x,y+h*(.52+k*.20),z,r*(1-k*.19),h*.61,r*(1-k*.19),k?0x438864:0x397057)
    }else{
      trees(x,y+h*.69,z,r,h*.45,r,col)
      trees(x-r*.49,y+h*.8,z+r*.31,r*.7,h*.32,r*.74,0x89b94b)
      if(style===2)for(let i=0;i<12;i++){
        const a=i*TAU/12
        pieces(x+r*Math.cos(a),y+h*.43,z+r*Math.sin(a),.48,h*(.38+random()*.38),.9,0x90bd48)
      }
    }
  }
  function path(a,b,width,height,color){
    const dx=b[0]-a[0],dz=b[1]-a[1]
    pieces((a[0]+b[0])/2,height,(a[1]+b[1])/2,Math.hypot(dx,dz)+.6,.64,width,color,-Math.atan2(dz,dx))
  }
  const ring=(x,z,r,n,h,opt=0,offset=0)=>{
    for(let i=0;i<n;i++){
      const a=(i+offset)*TAU/n,u=x+r*Math.cos(a),v=z+r*Math.sin(a)
      if(!busy(u,v)&&!wet(u,v))tree(u,v,h*(.75+.45*random()),opt,.03)
    }
  }
  sights.forEach(({site},i)=>{
    const {x,y:z}=site
    if(i===6)return
    if([0,5,7,8].includes(i)){
      const r=[78,0,0,0,0,76,0,87,22][i]
      const radius=i===8?182:i===5?204:300
      for(let j=0;j<430;j++){
        const a=TAU*random(),d=r+(radius-r)*Math.sqrt(random())
        const u=x+Math.cos(a)*d,v=z+Math.sin(a)*d
        if(wet(u,v)||busy(u,v)||Math.abs(x-u)<10&&v>z)continue
        tree(u,v,9+17*random(),random()<.26?1:0)
      }
      ring(x,z,r+11,20,17,1)
      if(i!==8){
        const length=i===5?72:104
        for(let j=0;j<24;j++)pieces(x,15-j*.675,z+r*.62+j*1.65,14,.82,1.78,j%4?0xdacaba:0xbbb3a5)
        path([x,z+r*.62+39],[x,z+length+1],13,-.46,0xd5c2a2)
      }
    }else{
      const r=[0,88,83,194,139,0,0,0,0,91][i]
      patches(x,-.75,z,r+.8,1,r+.8,0x978b79)
      patches(x,-.7,z,r,1.12,r,0xe9d8bf)
      patches(x,-.61,z,r-8,1.02,r-8,0xb9b9ad)
      patches(x,-.48,z,r-13,1,r-13,0xe3d3b9)
      const n=i===3?56:28
      ring(x,z,r-2,n,10)
      for(let j=0;j<8;j++){
        const a=j*TAU/8
        const u=x+Math.cos(a)*r*.94,v=z+Math.sin(a)*r*.94
        if(!busy(u,v)){
          pieces(u,.43,v,9,.95,2.4,0x764935,-a+Math.PI*.5)
          pieces(u,1.54,v,9,1.42,2.1,0x69a245,-a+Math.PI*.5)
        }
      }
      for(let j=0;j<90;j++){
        const a=TAU*random(),d=r+13+random()*68
        const u=x+Math.cos(a)*d,v=z+Math.sin(a)*d
        if(busy(u,v)||wet(u,v)||sights.some(q=>q.site!==site&&Math.hypot(q.site.x-u,q.site.y-v)<r))continue
        tree(u,v,6+9*random())
      }
    }
  })
  // West Lake's pedestrian causeway is a scenic path, separate from motor routes.
  const causeway=[[3868,6265],[3971,6148],[4164,5925],[4236,5827],[4408,5594],[4488,5494]]
  for(let i=1;i<causeway.length;i++){
    const a=causeway[i-1],b=causeway[i],length=Math.hypot(b[0]-a[0],b[1]-a[1])
    path(a,b,29,-.12,0x6fa55d)
    path(a,b,16,.04,0xc2bda8)
    for(let d=8;d<length-3;d+=27)for(const side of [-1,1]){
      const k=d/length
      tree(a[0]*(1-k)+b[0]*k+side*9,a[1]*(1-k)+b[1]*k+side*7,12+random()*6,2,.24)
    }
  }
  path([4561,5396],[4579,5366],16,-.03,0xe6d8b9)
  for(const side of [-1,1])for(let j=0;j<4;j++){
    tree(4566+side*12+j*5,5388+side*6-j*7,16,2)
  }
  for(let i=0;i<800;i++){
    const x=1800+random()*3550,z=5430+random()*2870
    if(!wet(x,z)||busy(x,z))continue
    if(wet(x-36,z)&&wet(x+36,z)&&wet(x,z-36)&&wet(x,z+36)){
      if(random()>.12)continue
      const a=random()*TAU
      pieces(x,.16,z,16,1.8,4.6,0x714136,a)
      pieces(x,1.2,z,14,.5,4,0xdda660,a)
      pieces(x,2.2,z,8,1.8,3.4,0xffe69a,a)
      pieces(x,3.1,z,10,.5,4.3,0x654a39,a)
    }else{
      for(let j=0;j<10;j++){
        const u=x+random()*12,v=z+random()*12
        pieces(u,-.72,v,2.3,.3,1.5,0x6aa84e,random()*TAU)
        if(j===2)trees(u,-.25,v,.86,.8,.82,0xff9eb6)
      }
    }
  }
  for(const b of [pieces,trees,shade,patches,canopy])b.finish()
}
