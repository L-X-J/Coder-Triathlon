import * as T from 'three'
import {bevel} from './motors.js'
import {environment} from './materials.js'
import {box,bar,drum,mesh} from './shapes.js'

const white=0xf4f7ef,trim=0xb5c4c9,ink=0x243449,red=0xdc3339,blue=0x1264ba

// Open-sided cab and a separate lockable box. Coordinates share the
// seated rider's hand, foot and wheel positions with the delivery bike.
export function trike(g){
  bevel(g,ink,-2.3,1.53,0,10.2,.36,3.75)
  bevel(g,white,.82,1.78,0,4.47,.28,4.88)
  bevel(g,white,-.52,2.74,0,2.2,1.86,4.23,.23)
  bevel(g,ink,-.55,3.91,0,2.19,.55,4.37,.2)
  bevel(g,ink,-1.4,5,0,.43,2.01,3.84,.2)
  bevel(g,white,-1.65,6.33,0,.29,7.53,4.94)
  bevel(g,white,.46,10.19,0,4.78,.34,5.38,.16)
  bevel(g,ink,.46,10,0,4.81,.12,5.39,.06)
  bevel(g,white,3.44,4.41,0,1.32,3.24,4.98,.51)
  bevel(g,white,3.42,2.73,0,2.2,.29,1.72,.13)
  bar(g,ink,[-5.96,1.38,-2.29],[-5.96,1.38,2.29],.24)
  bar(g,ink,[2.55,5.77,-2.03],[2.55,5.77,2.03],.14)
  bar(g,ink,[3.43,2.31,0],[2.55,5.77,0],.21)
  for(const [x,r,c] of [[4.11,.78,ink],[4.19,.66,trim],[4.26,.55,0xfff8ce]]){
    drum(g,c,x,4.58,0,r,r,.18,24).rotation.z=Math.PI/2
  }
  for(const side of [-1,1]){
    const z=side*2.38
    bar(g,trim,[3.43,1.38,side*.52],[3.17,3.67,side*.52],.14)
    bar(g,white,[3.97,5.68,z],[2.47,10.09,z],.18)
    bar(g,ink,[3.93,5.83,z*.934],[2.51,9.96,z*.934],.09)
    bar(g,ink,[3.56,6.66,z],[3.32,7,z*1.17],.062)
    bevel(g,ink,3.32,7.12,z*1.17,.24,.81,.48)
    drum(g,0xffa91e,4.1,4.57,side*1.56,.26,.26,.14).rotation.z=Math.PI/2
    bar(g,trim,[-1.44,2,z],[2.97,2,z],.1)
    box(g,ink,-7.39,1.44,2.2*side,.15,1.84,1.06)
  }
  bar(g,ink,[3.99,6.14,-.53],[3.61,7.16,.8],.048)
  bar(g,ink,[3.7,6.92,-.58],[3.52,7.42,1.64],.062)

  bevel(g,ink,-5.36,2.68,0,7.23,.5,3.54)
  bevel(g,white,-5.36,5.91,0,7.37,5.72,5.84,.12)
  for(const y of [3.02,8.77])bevel(g,trim,-5.36,y,0,7.52,.19,5.99,.07)
  for(const side of [-1,1]){
    const z=side*2.93
    box(g,red,-5.36,6.74,z,7.36,.21,.04)
    for(const x of [-8.98,-1.75])box(g,trim,x,5.88,z,.13,5.78,.11)
    for(const x of [-8.59,-2.11])bar(g,trim,[x,8.84,z*.9],[x,9.17,z*.9],.072)
    bar(g,trim,[-8.59,9.17,z*.9],[-2.11,9.17,z*.9],.072)
    box(g,white,-9.08,5.88,side*1.43,.105,5.52,2.71)
    box(g,red,-9.15,6.74,side*1.43,.04,.21,2.7)
    // Extruded door gaskets, locking bars and bolted hinge leaves.
    for(const x of [-8.95,-1.89])for(const y of [3.32,8.51]){
      box(g,trim,x,y,z,.29,.375,.145)
      bar(g,ink,[x,y,z],[x,y,z+side*.088],.045)
    }
    for(let j=0;j<14;j++){
      const x=-8.68+j*.508
      box(g,0xd1d8d8,x,3.702,z,.051,1.07,.043)
      box(g,0xd1d8d8,x,7.838,z,.051,1.596,.043)
    }
    bar(g,ink,[-9.146,3.22,side*.11],[-9.146,8.57,side*.11],.023)
    bar(g,trim,[-9.207,3.76,side*.495],[-9.207,6.475,side*.495],.048)
    for(const y of [3.79,5.66,6.426]){
      bevel(g,ink,-9.18,y,side*.495,.114,.138,.313,.021)
      box(g,trim,-9.256,y,side*.495,.049,.081,.272)
    }
    for(const y of [4.02,7.91]){
      bevel(g,0x566275,-9.175,y,side*2.54,.092,.229,.59,.042)
      bar(g,trim,[-9.203,y-.146,side*2.741],[-9.203,y+.146,side*2.741],.062)
      for(const z of [2.324,2.486])bar(g,trim,[-9.24,y,side*z],[-9.19,y,side*z],.041,6)
    }
    for(let i=0;i<4;i++){
      box(g,i%2?0xd7e1e1:red,-2.339-i*.627,3.425,z,.616,.147,.088)
      box(g,i%2?red:0xd7e1e1,-8.443+i*.627,3.425,z,.616,.147,.088)
    }
    bevel(g,ink,-5.96,2.881,z*.877,3.208,.182,.917,.08)
    for(let j=0;j<3;j++)box(g,0x626c7a,-7.478,1.773+.13*j,side*2.20,.049,.051,.78)
    box(g,ink,-9.11,2.58,side*2.12,.24,.68,1.43)
    box(g,0xffa637,-9.26,2.58,side*2.57,.1,.43,.3)
    box(g,red,-9.26,2.58,side*1.95,.1,.43,.78)
    for(let i=0;i<4;i++)box(g,i%2?white:red,-9.17,3.4,side*(.38+.65*i),.05,.22,.64)
  }
  box(g,ink,-9.07,5.9,0,.14,5.5,.078)
  box(g,ink,-9.19,4.38,0,.13,.22,1.06)
  box(g,trim,-9.22,4.17,0,.15,.41,.29)
  bevel(g,trim,-9.17,2.13,0,.31,.18,5.87)
  box(g,blue,-9.22,2.61,0,.11,.73,1.77)
}

function lettering(text,color){
  const canvas=document.createElement('canvas')
  canvas.width=512;canvas.height=152
  const c=canvas.getContext('2d')
  c.fillStyle=color;c.font='900 112px "PingFang SC",sans-serif';c.textAlign='center'
  c.fillText(text,256,116,490)
  const map=new T.CanvasTexture(canvas);map.colorSpace=T.SRGBColorSpace
  return new T.MeshBasicMaterial({map,transparent:true})
}
export function trikeDetails(model,brake,lighting){
  const glass=new T.MeshStandardMaterial({color:0x426075,roughness:.13,transparent:true,opacity:.32,side:T.DoubleSide,depthWrite:false,forceSinglePass:true})
  if(!lighting.software)glass.onBeforeCompile=shader=>{
    environment(shader,lighting)
    shader.fragmentShader=shader.fragmentShader.replace('#include <opaque_fragment>',`
      vec3 ray=inverseTransformDirection(reflect(-normalize(vViewPosition),normal),viewMatrix);
      outgoingLight=mix(outgoingLight,reflectStreet(ray,.64),.52);
      #include <opaque_fragment>`)
  }
  mesh(model,new T.PlaneGeometry(4.55,4.4),glass,3.24,7.88,0).rotation.set(0,Math.PI/2,.33,'ZYX')
  const decal=lettering('钱塘速运','#1255ad')
  mesh(model,new T.PlaneGeometry(1.67,.58),lettering('HZ 035','#fff'),-9.29,2.61,0).rotation.y=-Math.PI/2
  for(const side of [-1,1]){
    mesh(model,new T.PlaneGeometry(5.87,1.74),decal,-5.36,5.08,side*2.955).rotation.y=side<0?Math.PI:0
    for(const dx of [-.32,.24])for(const dy of [-1,1]){
      box(model,blue,-5.36+side*dx,7.68+dy*.24,side*2.946,.24,.72,.07).rotation.z=side*dy*.76
    }
    box(brake,0xff3325,-9.34,2.58,side*1.95,.08,.41,.75)
  }
  mesh(model,new T.PlaneGeometry(4.65,1.38),decal,-9.18,7.69,0).rotation.y=-Math.PI/2
}
