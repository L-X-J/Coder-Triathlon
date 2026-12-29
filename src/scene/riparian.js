import * as T from 'three'
import {batch,randomSource,TAU} from './shapes.js'
import {transmitted} from './arbor.js'

// Narrow paired leaves on hanging sprays. Each strip bends at four joints
// with its tips moving farther than the twigs near the crown.
export function willowSprays(scene){
  const canvas=document.createElement('canvas')
  canvas.width=256;canvas.height=512
  const c=canvas.getContext('2d'),rng=randomSource(18009)
  for(let i=0;i<9;i++){
    const x=20+29*i,lean=43*(rng()-.5),length=375+126*rng()
    c.strokeStyle='#74623e';c.lineWidth=1.5
    c.beginPath();c.moveTo(x,0);c.lineTo(x+lean,length);c.stroke()
    for(let j=0;j<60;j++){
      const t=rng(),s=j%2?1:-1
      c.fillStyle=['#8d9952','#728540','#879a4a','#627a42'][j%4]
      c.beginPath();c.ellipse(x+lean*t+s*5,length*t,2.5,12+rng()*10,-s*(.31+.44*rng()),0,TAU);c.fill()
    }
  }
  const atlas=new T.CanvasTexture(canvas)
  atlas.colorSpace=T.SRGBColorSpace
  const mat=new T.MeshLambertMaterial({map:atlas,alphaTest:.23,side:T.DoubleSide,alphaToCoverage:true})
  mat.onBeforeCompile=shader=>{
    transmitted(shader,scene.userData)
    shader.uniforms.timeGrove=scene.userData.season
    shader.vertexShader='uniform float timeGrove;\n'+shader.vertexShader.replace('#include <begin_vertex>',`
      #include <begin_vertex>
      float beat=timeGrove*1.32+instanceMatrix[3].x*.38+position.z*6.;
      transformed.xz+=vec2(.061,.018)*(1.-uv.y)*sin(beat);`)
  }
  const xyz=[],uv=[],idx=[]
  for(let i=0;i<31;i++){
    const angle=i*2.4,dx=Math.cos(angle),dz=Math.sin(angle)
    const w=.17+.22*rng(),drop=.32+.37*rng(),radius=.56+.34*rng(),top=.72+.15*rng()
    for(let j=0;j<=4;j++){
      const t=j/4,r=radius*(1.-.56*(1.-t)**4)+.07*t
      for(const side of [-1,1]){
        const u=side*w*(1.-t*.31)
        xyz.push(dx*r+dz*u,top-drop*t,dz*r-dx*u)
        uv.push(.5+side*.5,1.-t)
      }
      const k=xyz.length/3-2
      if(j)idx.push(k-2,k,k+1,k+1,k-1,k-2)
    }
  }
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(xyz,3))
  g.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
  g.setIndex(idx);g.computeVertexNormals()
  return batch(scene,g,mat,350,725,true)
}

function shoreTuft(){
  const rng=randomSource(15),xyz=[],colors=[],indices=[]
  for(let i=0;i<37;i++){
    const a=i*2.4,d=rng()*.83,w=.02+rng()*.046,h=.38+rng()*.59
    const x=Math.cos(a)*d,z=Math.sin(a)*d
    const u=w*Math.cos(a),v=w*Math.sin(a),k=xyz.length/3
    const tip=.17+rng()*.44
    xyz.push(x+u,-.25,z+v,x-u,-.25,z-v,x-u-v*3,h*.68,z-v+u*3,x+tip*Math.sin(a),h,z+tip*Math.cos(a))
    indices.push(k,k+1,k+2,k,k+2,k+3)
    for(const rgb of [0x26311d,0x344429,0x698443,i%4?0x91a758:0xbea865])colors.push(...new T.Color(rgb).toArray())
  }
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(xyz,3))
  g.setAttribute('color',new T.Float32BufferAttribute(colors,3))
  g.setIndex(indices);g.computeVertexNormals()
  return g
}

// Modify only the land side of the mapped shore. Fine geometry follows
// the actual water line, not the coarser 10 m land-use lookup.
export function reeds(scene,shore,rock,busy,tree,trees){
  const rng=randomSource(92835)
  const put=batch(scene,shoreTuft(),new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide}),305,325)
  const soil=batch(scene,new T.DodecahedronGeometry(1,1),new T.MeshLambertMaterial(),350,630)
  for(let j=0;j<shore.length;j++){
    const [x,z]=shore[j],[a,b]=shore[(j+1)%shore.length]
    const span=Math.hypot(a-x,b-z),dx=(a-x)/span,dz=(b-z)/span
    const site=(t,inset)=>[x+t*dx+inset*dz,z+t*dz-inset*dx]
    const headland=x>3970&&x<4570&&z>7980&&z<8390
    const scenic=headland||x>3880&&x<4990&&z<5940
    if(!scenic)continue
    for(let i=1;i<span;i+=2+rng()*2){
      const [u,v]=site(i,1.4)
      if(busy(u,v))continue
      const [bx,bz]=site(i,.36-rng()*.8)
      const radius=.75+rng()*1.42
      rock(bx,-.78,bz,radius,.42+rng()*.63,radius*.74,rng()<.5?0x635d4f:0x7b7868,rng()*TAU)
      if(rng()<.7){
        for(let k=0;k<5;k++){
          const [px,pz]=site(i+rng()*3,-.74-rng()*.97)
          put(px,-.93,pz,.92,.66+rng()*.82,.8,0xffffff,rng()*TAU)
        }
      }
      if(i%9<3){
        const [px,pz]=site(i,7+rng()*3)
        soil(px,-1.19,pz,10+rng()*3,1.48+1.63*rng(),6+rng()*3,0x5d753c,-Math.atan2(dz,dx))
        if(headland&&rng()<.4)tree(px,pz,10+5*rng(),2,.2)
        const [fx,fz]=site(i,1.8+rng()*1.7)
        trees(fx,.67,fz,1.55+rng()*3,.63+rng()*.9,1.64,0x4c6835,i)
      }
    }
  }
  put.finish();soil.finish()
}
