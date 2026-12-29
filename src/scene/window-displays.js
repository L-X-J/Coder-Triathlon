import * as T from 'three'
import {bake,ball,bar,box,drum,mesh,randomSource} from './shapes.js'
import {environment} from './materials.js'

// Display goods live between the back wall and the outer glazing, so they
// shift against the interior as the driver passes a store at an oblique angle.
function shelves(vinyl){
  const g=new T.Group(),r=randomSource(62)
  const count=vinyl?6:14
  for(let j=0;j<3;j++){
    const y=.56+j*.44
    box(g,0x795544,0,y,.36,2.74,.047,.375)
    for(let i=0;i<count;i++){
      const h=vinyl?.32:.21+r()*.13
      const x=((i+.5)/count-.5)*2.69
      const color=[0xb56e3c,0x773024,0x927868,0x3b6662,0xd4bb83,0x564258,0x324056][Math.floor(r()*7)]
      box(g,color,x,y+.027+h*.5,.354,vinyl?.335:.161,h,.187)
      if(vinyl){
        drum(g,0x202225,x,y+.19,.459,.141,.141,.019,15).rotation.x=Math.PI*.5
        drum(g,0xe1c096,x,y+.19,.474,.049,.049,.016,8).rotation.x=Math.PI*.5
      }else box(g,0xefe2c6,x,y+.104,.455,.13,.028,.01)
    }
  }
  return bake(g)
}
function florist(){
  const g=new T.Group(),r=randomSource(94)
  box(g,0x483324,0,.38,.341,2.64,.32,.42)
  const leaf=new T.OctahedronGeometry(1)
  for(let i=0;i<5;i++){
    const x=(i-2)*.492,h=.35+r()*.24
    drum(g,i%2?0xccaa89:0xa96f45,x,.54+h*.5,.382,.188,.13,h,9)
    for(let n=0;n<8;n++){
      const u=x+r()*.45-.225,v=.42+r()*.28-.14,y=h+.72+r()*.46
      bar(g,0x4b6b39,[x,h+.41,.381],[u,y,v],.011,4)
      const blade=mesh(g,leaf,n%2?0x30532b:0x647449,u,y-.13,v)
      blade.scale.set(.057,.19,.045);blade.rotation.z=r()*2.2-1.1
      for(let j=0;j<4;j++){
        const a=j*Math.PI*.5
        const petal=mesh(g,leaf,[0xf1c479,0xf5d7be,0xcb6057,0xe1aab4,0xffe7ad][i],u+.052*Math.sin(a),y+.052*Math.cos(a),v)
        petal.scale.set(.064,.077,.043)
      }
    }
  }
  return bake(g)
}
function drapery(){
  const g=new T.Group()
  bar(g,0xc6ad89,[-1.34,2.31,.35],[1.34,2.31,.35],.021)
  for(let i=0;i<4;i++){
    const cloth=new T.PlaneGeometry(.685,1.975,14,8)
    const p=cloth.attributes.position
    for(let j=0;j<p.count;j++){
      const x=p.getX(j),y=p.getY(j)
      p.setXYZ(j,x*(.87-.116*y),y+.024*Math.sin(x*9.),.022*Math.sin(x*39.+y*.712)+.027*y*y)
    }
    cloth.computeVertexNormals()
    mesh(g,cloth,[0x35655f,0xbfa999,0x9a423c,0xcaa771][i],(i-1.5)*.66,1.326,.37)
    drum(g,0xf3e0ae,(i-1.5)*.66,.38,.504,.072,.073,.58,12).rotation.z=Math.PI*.5
  }
  return bake(g)
}
function diner(){
  const g=new T.Group()
  for(const side of [-1,1]){
    const x=side*.73
    drum(g,0x80563b,x,.94,.348,.302,.305,.075,12)
    drum(g,0x423c36,x,.487,.348,.036,.042,.88,6)
    drum(g,0x4e4640,x,.233,.348,.171,.197,.055,8)
    drum(g,0xffedcf,x,1.043,.348,.064,.042,.146,8)
    for(const sign of [-1,1]){
      const u=x+sign*.476
      box(g,0x48433d,u,.632,.359,.29,.067,.296)
      for(const k of [-1,1])bar(g,0x624e38,[u+k*.145,.07,.45],[u+k*.104,.65,.37],.024,5)
      box(g,0x845837,u,.928,.455,.32,.272,.043)
    }
    drum(g,0x353432,x,2.776,.382,.013,.013,.877,5)
    drum(g,0xae7441,x,2.226,.382,.071,.218,.25,12)
    drum(g,0xffda8c,x,2.097,.382,.184,.184,.022,12)
  }
  return bake(g)
}

function lobby(){
  const g=new T.Group()
  box(g,0x64513f,0,.61,.348,2.33,.87,.355)
  box(g,0x9e917a,0,1.078,.348,2.43,.087,.44)
  for(let i=-8;i<=8;i++)box(g,0x93745a,i*.128,.62,.54,.049,.826,.035)
  box(g,0x353839,.57,1.24,.317,.055,.3,.067)
  box(g,0x29343c,.57,1.448,.364,.51,.316,.035)
  box(g,0xe0d4b8,-.73,1.264,.395,.271,.282,.088)
  return bake(g)
}
function outfit(){
  const g=new T.Group()
  for(const side of [-1,1]){
    const x=side*.625,coat=side===1?0xb36946:0x395f61
    const linen=0xdfd3b8
    box(g,0x675948,x,.29,.37,1.13,.173,.57)
    for(const sign of [-1,1]){
      const u=x+sign*.148
      bar(g,0x292e35,[u,.45,.41],[x+sign*.087,1.22,.35],.084,7)
      box(g,0x302d2b,u,.422,.433,.139,.083,.245)
      bar(g,coat,[x+sign*.218,1.78,.35],[x+sign*.328,1.27,.393],.076,7)
    }
    const jacket=drum(g,coat,x,1.48,.35,.263,.228,.632,11)
    jacket.scale.z=.59
    box(g,linen,x,1.47,.507,.017,.61,.021)
    drum(g,linen,x,1.88,.35,.068,.091,.223,8)
    ball(g,linen,x,2.029,.35,.109,.157,.115,10)
  }
  return bake(g)
}
function optician(){
  const g=new T.Group()
  for(let j=0;j<4;j++){
    const y=.73+j*.327
    box(g,0x927153,0,y,.342,2.56,.043,.36)
    for(let i=0;i<5;i++){
      const x=(i-2)*.468,col=[0x332e25,0x454241,0x673e29,0x393431][(i+j)%4]
      box(g,0xd8cfb6,x,y+.076,.376,.242,.102,.155)
      for(const sign of [-1,1]){
        const frame=mesh(g,new T.TorusGeometry(.059,.009,4,10),col,x+sign*.074,y+.175,.405)
        frame.scale.y=.77
      }
      box(g,col,x,y+.175,.405,.044,.013,.015)
    }
  }
  return bake(g)
}

function glazing(data){
  const mat=new T.MeshLambertMaterial({transparent:true,depthWrite:false,color:0x34545a})
  mat.onBeforeCompile=shader=>{
    environment(shader,data)
    shader.fragmentShader=shader.fragmentShader.replace('#include <opaque_fragment>',`
      vec3 eye=normalize(vViewPosition);
      vec3 r=inverseTransformDirection(reflect(-eye,normal),viewMatrix);
      float edge=pow(1.-clamp(dot(eye,normal),0.,1.),4.);
      outgoingLight=reflectStreet(r,.37)*vec3(.68,.83,.9);
      diffuseColor.a=(.265+.55*edge)*(1.-streetNight*.44);
      #include <opaque_fragment>`)
  }
  return new T.Mesh(new T.PlaneGeometry(1,1),mat)
}

export function shopWindows(data,pool){
  const glass=pool(glazing(data),160,false)
  const displays=[shelves(false),shelves(true),florist(),drapery(),diner(),lobby(),outfit(),optician()].map(m=>pool(m,52,false))
  const styles=[[0,3,0,2,0,2,3,3,0,0],[0,0,4,4,3,3,3,0,3,0],[7,0,2,4,6,1,1,0,4,3],[],[1,4,4,0,3,3,4,0,0,4]]
  return (b,u,id,distance)=>{
    for(const side of [-1,1]){
      const draw=displays[b.style===3?side<0?5:id%3===0?0:4:styles[b.style][id]]
      const at=u+side*.329*b.span
      glass(b,at,.24+b.lintel*.391,.745,b.span*.32,b.lintel*.682)
      if(draw&&distance<55){
        const scale=Math.min(b.lintel/4.38,1.19)
        draw(b,at,.24,.063,Math.min(b.span*.1,scale*1.15),scale)
      }
    }
  }
}
