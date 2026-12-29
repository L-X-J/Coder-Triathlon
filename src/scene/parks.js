import * as T from 'three'
import {willowSprays} from './riparian.js'
import {riverfront} from './riverfront.js'
import {cruises} from './cruises.js'
import {bamboo} from './arbor.js'
import {lakeRelief} from './west-lake.js'
import {lakeGardens,pleasureBoat,southernHills} from './lakeside.js'
import {batch,unitBox,randomSource,TAU} from './shapes.js'
import {foliage,streetTrees,treeCrown,treeTrunk} from './foliage.js'
import {contactShadow} from './lighting.js'
import {sights,roads} from '../world.js'

// Nearby trees and buildings use the same soft contact shadow as traffic.
const greens=[0x445f42,0x606f40,0x758750,0x557442,0x42644b,0x748335,0x567043]
export const shadowMaterial=contactShadow(.31)
export const shadePlane=new T.PlaneGeometry(2,2).rotateX(-Math.PI/2)
export function parks(scene,wet){
  streetTrees(scene)
  const random=randomSource(85),uneven=randomSource(7198)
  const relief=lakeRelief(scene,wet)
  const lamp=new T.MeshLambertMaterial()
  const low=scene.userData.software
  const willow=low?null:willowSprays(scene)
  const trees=batch(scene,treeCrown(low),foliage(scene),330,low?740:1160,true)
  const bark=scene.userData.maps.bark?.value
  const trunks=batch(scene,treeTrunk(low),bark?new T.MeshLambertMaterial({map:bark}):lamp,330,580,true)
  const patches=batch(scene,new T.CylinderGeometry(1,1,1,32),lamp,580,1020)
  const pieces=batch(scene,unitBox,lamp,330,580,true)
  const shade=batch(scene,shadePlane,shadowMaterial,330,390)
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
    if(relief&&y<0)y=Math.max(y,relief(x,z)-.44)
    const col=greens[Math.floor(random()*greens.length)]
    const r=h*(.32+uneven()*.12),bounds=[x,z,r*1.45,r*1.45,y+h,0]
    const cluster=(u,v,at,w,height,d,color,angle=0)=>trees(u,y+h*at,v,w,h*height,d,color,angle,bounds)
    shade(x+2,y+.27,z-2,r*1.2,1,r,0xffffff)
    trunks(x,y+h*.285,z,h*.021,h*.64,h*.021,bark?0xd3cdc1:0x77513d,x,bounds)
    if(style===1){
      for(let k=0;k<4;k++){
        const w=r*(.82-k*.18)
        cluster(x,z,.39+k*.185,w,.24,w,k>1?0x40663e:0x30553a,x+k*2.4)
      }
    }else{
      const width=.65+.23*uneven(),tilt=uneven()*TAU
      cluster(x,z,.64,r*width,.29,r*.79,col,z)
      for(let j=0;j<3;j++){
        const a=tilt+2.4*j,span=r*(.38+uneven()*.36)
        cluster(x+Math.cos(a)*span,z+Math.sin(a)*span,.61+uneven()*.24,r*(.46+uneven()*.21),
          .16+uneven()*.13,r*(.42+uneven()*.21),j===1?0x6f813c:col,a)
      }
      if(style===2){
        if(willow)willow(x,y,z,r*1.21,h,r*1.21,0xf6f9dc,z,bounds)
        else for(let i=0;i<4;i++){
          const a=i*TAU/4
          cluster(x+.79*r*Math.cos(a),z+.79*r*Math.sin(a),.5,.15*r,.33,.34*r,0x678135,-a)
        }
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
      if(i!==0)ring(x,z,r+11,20,17,1)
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
  const boat=pleasureBoat()
  const reserved=low?null:cruises(scene,wet,boat)
  const boats=batch(scene,boat.geometry,boat.material,410,1190,true)
  for(let i=0;i<800;i++){
    const x=1800+random()*3550,z=5430+random()*2870
    if(!wet(x,z)||busy(x,z))continue
    if(wet(x-36,z)&&wet(x+36,z)&&wet(x,z-36)&&wet(x,z+36)){
      if(random()>.12)continue
      const a=random()*TAU
      if(!reserved?.(x,z))boats(x,-.72,z,1,1,1,0xffffff,a,[x,z,16,4.6,3.6,a])
    }else{
      for(let j=0;j<10;j++){
        const u=x+random()*12,v=z+random()*12
        pieces(u,-.72,v,2.3,.3,1.5,0x6aa84e,random()*TAU)
        if(j===2)trees(u,-.25,v,.86,.8,.82,0xff9eb6)
      }
    }
  }
  if(!low){
    lakeGardens(scene,wet,busy,tree,trees,pieces,relief)
    if(relief)mountainTrees(scene,relief,busy,wet)
    else southernHills(scene,wet,trees)
    bamboo(scene,wet,busy)
    civicSquare(wet,busy,pieces,tree)
    riverfront(scene,busy,tree)
  }
  willow?.finish()
  for(const b of [pieces,trees,shade,patches,trunks,boats])b.finish()
}


// A continuous shaded canopy covers the terrain. Add separate cutouts on
// slopes nearest the shore for parallax and an irregular horizon line.
function mountainTrees(scene,relief,busy,wet){
  const rng=randomSource(3407)
  const material=foliage(scene)
  const put=batch(scene,treeCrown(false),material,580,1630)
  for(const [x0,z0,w,d,n] of [[2120,4220,2300,1610,5300],[2750,7920,3420,2780,7800],[810,8850,3400,3750,4500]]){
    for(let i=0;i<n;i++){
      const x=x0+w*rng(),z=z0+d*rng(),y=relief(x,z)
      if(y<2)continue
      const h=7+rng()*8
      const color=[0x3c5a3e,0x54713c,0x416342,0x526537,0x697844][i%5]
      put(x,y+h*.19,z,h*(.74+.23*rng()),h*.71,h*.92,color,TAU*rng())
    }
  }
  for(let i=0;i<3500;i++){
    const x=2550+3010*rng(),z=8560+1590*rng(),y=relief(x,z)
    if(y>3||busy(x,z)||wet(x,z)||Math.sin(x*.026+z*.017)<-.52)continue
    const h=6+8*rng()
    put(x,Math.max(-1.5,y)+h*.35,z,h,h*.86,h*.95,i%3?0x4d6941:0x6c803c,x)
  }
  put.finish()
}

// The conference centre and theatre share a promenade facing the river. Stay
// below the road surface and outside the mapped waterfront and driveways.
function civicSquare(wet,busy,put,tree){
  const a=sights[1].site,b=sights[2].site
  const length=Math.hypot(b.x-a.x,b.y-a.y)
  const dx=(b.x-a.x)/length,dz=(b.y-a.y)/length,turn=-Math.atan2(dz,dx)
  const random=randomSource(1527)
  const point=(t,v)=>[a.x+dx*t-dz*v,a.y+dz*t+dx*v]
  const reserved=(x,z)=>busy(x,z)||wet(x,z)
  for(let row=-13;row<=14;row++)for(let column=-6;column<=28;column++){
    const t=column*12,v=row*12,[x,z]=point(t,v)
    if(reserved(x,z)||Math.hypot(t,v)<76||Math.hypot(length-t,v)<77)continue
    if([-7,7].some(u=>[-7,7].some(w=>wet(...point(t+u,v+w)))))continue
    const boulevard=Math.abs(column-11)<3||Math.abs(row)<3
    const bed=!boulevard&&column%4!==0&&row%4!==0
    put(x,-.84,z,12.03,1.58,12.03,bed?0x577646:random()>.45?0xbdb4a6:0xd0c7b9,turn)
    if(bed){
      if(column%2||row%2)tree(x,z,7+random()*7,0,-.05)
      continue
    }
    for(const r of [0,1]){
      const [px,pz]=point(t+6*r,v+6*(1-r))
      put(px,-.044,pz,12,.023,.19,0x77695d,turn+r*Math.PI*.5)
    }
    if(Math.abs(column-11)!==2||Math.abs(row)<2)continue
    put(x,.19,z,2.73,.59,9.2,0x837d71,turn)
    put(x,.54,z,2.5,.29,8.9,0x598046,turn)
    if(row%2===0)tree(x,z,8.5,0,.61)
  }
}

// Distant ridges vary along each contour, unlike a scaled ellipsoid.
export function hills(scene,wet){
  if(scene.userData.elevation)return
  const rng=randomSource(981)
  const ridge=new T.PlaneGeometry(2,2,28,28).rotateX(-Math.PI/2)
  const p=ridge.attributes.position
  for(let i=0;i<p.count;i++){
    const x=p.getX(i),z=p.getZ(i)
    const erosion=.77+.1*Math.cos(8*x+2*z)+.08*Math.sin(12*z-5*x)+.06*rng()
    p.setY(i,Math.max(0,1-x*x-z*z)**1.4*erosion)
  }
  ridge.computeVertexNormals()
  const hills=batch(scene,ridge,new T.MeshLambertMaterial(),970,3450)
  for(let i=0;i<112;i++){
    const x=rng()*4800-3200,z=4300+rng()*8600
    if(wet(x,z)||x>0&&z<9850)continue
    const r=490+rng()*850
    const gap=r+48
    if(x+r>0&&roads.some(e=>{
      const u=Math.max(0,Math.min(e.length,(x-e.a.x)*e.dx+(z-e.a.y)*e.dy))
      return (x-e.a.x-u*e.dx)**2+(z-e.a.y-u*e.dy)**2<gap*gap
    }))continue
    hills(x,-4,z,r,180+rng()*370,r*.73,i%2?0x3b5b4c:0x485f4e)
  }
  hills.finish()
}
