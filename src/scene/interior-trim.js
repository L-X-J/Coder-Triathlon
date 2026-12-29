import * as T from 'three'
import {bar,bake,box,drum,mesh,TAU} from './shapes.js'
import {bevel} from './motors.js'

// Work in the same local coordinates as cab.js. The rim and the thread
// share one profile, so both stay on the surface as the wheel rotates.
export function steeringWheel(){
  const hub=new T.Group(),silver=0x939da2,graphite=0x1c2125
  function profile(a,b){
    const cos=Math.cos(a),sin=Math.sin(a)
    const grip=Math.exp(-((sin-.27)**2)*31)
    const radius=.705+.08*Math.cos(b)-grip*.02*(1-Math.cos(b))
    return [(.086+grip*.024)*Math.sin(b),Math.max(-.62,sin*.705)+(radius-.705)*sin,radius*cos]
  }
  const xyz=[],faces=[],count=124,sides=24
  for(let i=0;i<count;i++)for(let j=0;j<sides;j++){
    xyz.push(...profile(TAU*i/count,TAU*j/sides))
    const a=i*sides+j,b=i*sides+(j+1)%sides
    faces.push(a,b,(a+sides)%(count*sides),b,(b+sides)%(count*sides),(a+sides)%(count*sides))
  }
  const rim=new T.BufferGeometry()
  rim.setAttribute('position',new T.Float32BufferAttribute(xyz,3))
  rim.setIndex(faces);rim.computeVertexNormals()
  mesh(hub,rim,0x222529)
  for(let i=0;i<160;i++){
    const a=i*TAU/160
    if(Math.abs(Math.sin(a))<.21)continue
    bar(hub,0xa69986,profile(a,3.82),profile(a+.028,3.97),.0037,4)
  }
  for(const a of [.55,Math.PI-.55,3.68,TAU-.54]){
    for(let j=0;j<12;j++)bar(hub,0x0e1114,profile(a,j*TAU/12),profile(a,(j+1)*TAU/12),.0047,4)
  }
  for(const side of [-1,1]){
    const z=side*.465
    bevel(hub,0x171d24,0,-.033,z,.136,.273,.55,.065).rotation.x=side*.147
    bar(hub,silver,[-.071,-.119,side*.245],[-.071,-.16,side*.608],.022)
    bevel(hub,0x0a0c0d,-.078,-.028,z,.066,.21,.259,.029)
    for(const k of [-1,1]){
      bevel(hub,0x393e44,-.107,.026,z+k*.073,.021,.076,.072,.01)
      box(hub,0xb9bdba,-.119,.025,z+k*.073,.003,.006,.031)
      if(k===1)box(hub,0xb9bdba,-.119,.025,z+k*.073,.003,.029,.006)
    }
    bevel(hub,0x30383e,-.11,-.079,z,.02,.072,.219,.009)
    drum(hub,silver,-.125,-.067,z,.029,.029,.099,20).rotation.x=Math.PI/2
    for(let j=-4;j<=4;j++)box(hub,graphite,-.154,-.067,z+j*.01,.006,.033,.004)
    bar(hub,silver,[0,-.163,side*.165],[0,-.647,side*.089],.037)
    bar(hub,graphite,[.027,-.163,side*.128],[.027,-.625,side*.064],.057)
    bar(hub,0xb4b8b6,[-.157,.082,0],[-.157,.013,side*.11],.014)
    bar(hub,0xb4b8b6,[-.157,.013,side*.11],[-.157,.013,0],.011)
  }
  bevel(hub,0x2a2d30,0,0,0,.287,.531,.62,.134)
  bevel(hub,0x10171d,-.142,.044,0,.018,.121,.278,.008)
  return bake(hub)
}

export function curvedFascia(shell){
  const rim=0x989ea0,dark=0x1a2023
  // A raised eyebrow masks the instrument recess. The driver-facing lip
  // tapers into a continuous curved hood rather than a flat block.
  const path=[]
  for(let i=-14;i<=14;i++){
    const t=i/14
    path.push(new T.Vector3(2.215+.139*t*t,3.89-.263*t**6,-1.23+.957*t))
  }
  for(const [dy,r,color] of [[-.017,.051,0x13171b],[-.059,.009,rim]]){
    const curve=new T.CatmullRomCurve3(path.map(p=>new T.Vector3(p.x,p.y+dy,p.z)))
    mesh(shell,new T.TubeGeometry(curve,48,r,10,false),color)
  }
  const xyz=[],tri=[]
  for(const [i,p] of path.entries()){
    xyz.push(p.x,p.y+.03,p.z,2.99,p.y-.057,p.z)
    const k=i*2
    if(i)tri.push(k-2,k,k-1,k-1,k,k+1)
  }
  const hood=new T.BufferGeometry()
  hood.setAttribute('position',new T.Float32BufferAttribute(xyz,3))
  hood.setIndex(tri);hood.computeVertexNormals()
  mesh(shell,hood,dark)
  for(const side of [-1,1]){
    bevel(shell,0x15191d,.973,5.43,side*1.214,.73,.085,2.03,.042).rotation.z=-.146
    bar(shell,0x383b3d,[1.272,5.39,side*.419],[1.272,5.39,side*1.98],.019)
    // Indicator stalk, backlit ring and knurled end cap.
    const z=-1.23
    bar(shell,0x15181b,[2.036,3.36,z+side*.29],[2.063,3.444,z+side*.84],.039)
    for(const [offset,r,c] of [[.816,.066,0x202428],[.878,.069,0xa6acae],[.939,.071,0x292e31]]){
      drum(shell,c,2.063,3.444,z+side*offset,r,r,offset===.878?.017:.106,16).rotation.x=Math.PI*.5
    }
    for(let j=0;j<6;j++)box(shell,0x67747c,1.993,3.444,z+side*(.9+j*.014),.006,.046,.006)
  }
  const vent=new T.Group()
  for(const z of [-2.633,2.4]){
    bevel(vent,0x0b0c0f,1.977,3.092,z,.117,.302,.681,.05)
    for(let j=0;j<6;j++)box(vent,0x414b50,1.905,2.99+.041*j,z,.071,.008,.587).rotation.z=-.1
    for(let j=-3;j<=3;j++)box(vent,0x1d2022,1.923,3.092,z+j*.081,.022,.227,.009)
    bevel(vent,rim,1.868,3.087,z,.025,.023,.148,.008)
    for(const side of [-1,1])box(vent,rim,1.922,3.093+side*.132,z,.014,.012,.591)
  }
  shell.add(vent)
}
