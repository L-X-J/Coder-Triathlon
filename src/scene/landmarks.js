import * as T from 'three'
import {box,mesh,drum,ring,bar,ball,bake,TAU,textSign} from './shapes.js'
import {sights} from '../world.js'
import {environment} from './materials.js'

const gold=0xffbe58,ivory=0xffefd1,red=0xa24130,slate=0x244150,cyan=0x63afce,glass=0x30789d
function surface(g,color,u,v,point){
  const vertices=[],triangles=[]
  for(let i=0;i<=u;i++)for(let j=0;j<=v;j++){
    vertices.push(...point(i/u,j/v))
    if(i&&j){
      const a=i*(v+1)+j,b=a-v-1
      triangles.push(b-1,b,a,b-1,a,a-1)
    }
  }
  const geo=new T.BufferGeometry()
  geo.setAttribute('position',new T.Float32BufferAttribute(vertices,3))
  geo.setIndex(triangles);geo.computeVertexNormals()
  mesh(g,geo,color)
}
export function pagoda(g,levels){
  const stone=0xbcad95,wood=0x672b1f,vermilion=0x993e27,copper=0xb87a3a
  drum(g,0x657f50,0,7,0,46,81,18,36)
  drum(g,0x867767,0,16.21,0,43,44,1.55,16)
  drum(g,stone,0,17.07,0,42.88,43.1,.59,16)
  drum(g,0x816550,0,19.52,0,33.1,34,5.38,8)
  drum(g,0xd5c5ad,0,22.28,0,35.87,35.2,.65,8)
  for(const [i,r] of [35.11,34.7,34.31].entries())drum(g,stone,0,22.67+i*.22,0,r,r+.28,.24,8)
  // The front stair continues from the park path to the octagonal podium.
  for(let i=0;i<16;i++)box(g,i%2?stone:0xb29f88,0,17.54+i*.345,43.2-i*.83,14,.53,.88)
  for(const s of [-1,1]){
    bar(g,stone,[s*7.18,17.56,43.7],[s*7.18,23.29,30.78],.53,4)
    bar(g,ivory,[s*7.18,19.08,43.7],[s*7.18,24.81,30.78],.2,5)
  }
  for(let j=0;j<48;j++){
    if(Math.abs(j-12)<=1)continue
    const point=(k,y)=>[41.92*Math.cos(k*TAU/48),y,41.92*Math.sin(k*TAU/48)]
    const [x,,z]=point(j,0)
    box(g,stone,x,18.33,z,.48,2.22,.48,-j*TAU/48)
    if(j!==10)for(const y of [17.99,19.02])bar(g,stone,point(j,y),point(j+1,y),.17,4)
  }
  let summit=23
  for(let i=0;i<levels;i++){
    const r=24.4-i*7.4/levels,y=summit
    const h=levels>6?8:14
    const floor=i?2.46:0
    drum(g,wood,0,y+h*.5,0,r*.73,r*.76,h,8)
    drum(g,0x663522,0,y+.91+floor,0,r*1.012,r*.998,.78,8)
    drum(g,0xc99156,0,y+1.4+floor,0,r*1.052,r*1.018,.35,8)
    drum(g,0x453126,0,y+h-.71,0,r*.988,r*.94,1.16,8)
    for(let k=0;k<8;k++){
      const a=TAU*k/8,b=a+TAU/8,angle=Math.PI/2-(a+b)/2
      const at=(t,m)=>[m*(Math.cos(a)*(1-t)+Math.cos(b)*t),m*(Math.sin(a)*(1-t)+Math.sin(b)*t)]
      const point=(t,m,dy)=>{const [x,z]=at(t,r*m);return [x,y+dy,z]}
      const [x,z]=at(0,r*.945)
      drum(g,vermilion,x,y+h*.52,z,.72,.79,h,10)
      drum(g,0xd4984f,x,y+h-2,z,.87,.87,.42,8)
      // Each bay is recessed behind the outer columns. Dark mullions frame
      // the bronze lattice and keep a strip of shadow under the gallery.
      for(const t of [.19,.4,.6,.81]){
        const [u,v]=at(t,r*.765),dy=y+(h+floor)*.5
        box(g,0x452721,u,dy,v,r*.141,7.22,.58,angle)
        box(g,0xad7846,u,dy,v,r*.112,6.71,.64,angle)
        box(g,wood,u,dy,v,.17,6.77,.75,angle)
        for(const y0 of [-1.54,1.6,2.48])box(g,wood,u,dy+y0,v,r*.132,.22,.74,angle)
      }
      for(const t of [0,.25,.5,.75]){
        const [u,v]=at(t,r*.965)
        if(t!==0)drum(g,vermilion,u,y+(h+floor)*.5,v,.32,.38,h-floor,8)
        // Staggered corbels cantilever past the beam under the tiled roof.
        for(let j=0;j<3;j++){
          const [x,z]=at(t,r*(.982+j*.052))
          box(g,j===1?0x31544f:0x9e5634,x,y+h-1.94+j*.57,z,1.04+j*.79,.54,1.52+j*.76,angle)
        }
      }
      for(const y0 of [1.87,3.32])bar(g,0xbc6940,point(0,1.02,floor+y0),point(1,1.02,floor+y0),.145,5)
      for(let j=0;j<10;j++)bar(g,vermilion,point(j/10,1.02,floor+1.53),point(j/10,1.02,floor+3.45),j%5?.105:.21,4)
      const roof=(u,v,offset=0)=>point(u,1.35-v*.63,h+offset+v*(.78+v*4.35)+Math.pow(Math.abs(u-.5)*2,5)*(1-v)*3.46)
      surface(g,k%2?0x2c4249:0x344951,16,6,roof)
      // Exposed tails support the eaves. The shadowed underside follows
      // the same sweep as the copper roof rather than an open single sheet.
      surface(g,0x523a2e,16,4,(u,v)=>roof(u,v,-.73))
      for(let j=0;j<9;j++)bar(g,0x8c5938,roof((j+.5)/9,.01,-.74),roof((j+.5)/9,.44,-.95),.129,4)
      surface(g,0x4a2e25,16,1,(u,v)=>roof(u,0,-v*.74))
      for(let j=0;j<10;j++)bar(g,0xbf8644,roof(j/10,0),roof((j+1)/10,0),.19,5)
      for(let j=0;j<6;j++)bar(g,0x62604f,roof(0,j/6,.24),roof(0,(j+1)/6,.24),.45,5)
      const [u,top,v]=roof(0,0)
      drum(g,copper,u,top+.48,v,.12,.52,1.3,7)
      bar(g,0x402a1b,[u,top,v],[u,top-2.25,v],.058,4)
      drum(g,copper,u,top-2.28,v,.18,.46,.72,8)
    }
    summit+=h+3
  }
  // A separate octagonal hip roof, bronze lotus base and tapering finial.
  drum(g,0x283d42,0,summit+6,0,1.7,14.3,10.6,8)
  for(let i=0;i<8;i++){
    const a=i*TAU/8
    bar(g,0x6d654e,[Math.sin(a)*14,summit+1.34,Math.cos(a)*14],[0,summit+12.6,0],.36,6)
  }
  drum(g,copper,0,summit+18,0,.19,1.63,19.4,12)
  drum(g,0x68432b,0,summit+11,0,3.6,4.6,1.36,16)
  for(let i=0;i<7;i++)drum(g,0xd8a35f,0,summit+12.46+i*1.37,0,3.03-i*.34,3.36-i*.34,.79,20)
  ball(g,0xd3a059,0,summit+24,0,.68,.98,.68,12)
}
function sun(g){
  for(let i=0;i<5;i++){
    drum(g,i%2?glass:0xd4a05d,0,2+i*4,0,66-i,68-i,4,36)
    ring(g,ivory,4+i*4,67-i,.7)
  }
  // Two levels of glazed podium, fluted mullions and the roof promenade.
  drum(g,0xdcc9a5,0,20.2,0,62.1,62.4,.52,80)
  for(let k=0;k<68;k++){
    const a=k*TAU/68,u=Math.sin(a),v=Math.cos(a)
    for(const [r,y] of [[66.8,5.94],[64.73,13.91]]){
      box(g,0x805731,u*r,y,v*r,.29,3.64,.52,a)
    }
    box(g,0xad8851,u*58,21.34,v*58,.22,1.92,.23,a)
    if(!(k%4))box(g,ivory,u*61.4,21.03,v*61.4,6.25,1.18,.66,a)
  }
  ring(g,ivory,22.26,58,.174)
  ring(g,0xc89c51,21.6,58,.117)
  for(let k=0;k<8;k++){
    const a=k*TAU/8,x=Math.sin(a),z=Math.cos(a)
    box(g,0x795c49,x*67,6.1,z*67,12,.48,5,a)
    box(g,0x3b6474,x*67.64,2.99,z*67.64,9.5,5.92,.61,a)
    for(const q of [-1,1])bar(g,ivory,[x*69+z*5.2*q,0,z*69-x*5.2*q],[x*69+z*5.2*q,6.13,z*69-x*5.2*q],.185)
  }
  ball(g,0xe3a646,0,53,0,48,48,48,80)
  for(let i=-8;i<=8;i++){
    const angle=i*.151
    ring(g,i%2?0xc48128:0xffda72,53+Math.sin(angle)*48,Math.cos(angle)*48,.36)
  }
  for(let i=0;i<30;i++){
    const a=i*TAU/30
    const rib=mesh(g,new T.TorusGeometry(48.055,.195,5,68),i%2?0xffdc78:0xe89e37)
    rib.position.y=53;rib.rotation.y=a/2
  }
  drum(g,gold,0,99,0,12,16,2,32)
  // Distinct concourse and ballroom levels below the sphere.
  for(const y of [4.1,12.1,19.6]){
    const r=68-y*.248
    ring(g,0x99753d,y,r,.52)
    ring(g,0x493927,y-.58,r-.23,.24)
  }
  for(let j=0;j<9;j++){
    const a=j*TAU/9
    const px=Math.sin(a),pz=Math.cos(a)
    box(g,0x877659,64*px,8.19,64*pz,12.4,.32,11,a)
    for(const side of [-1,1])bar(g,0xcaaf7a,
      [px*68+side*pz*4.92,.2,pz*68-side*px*4.92],
      [px*65+side*pz*5.24,8.15,pz*65-side*px*5.24],.28,6)
  }
}
function lotus(g){
  drum(g,0xbacdd1,0,4,0,147,158,8,48).scale.z=.82
  drum(g,0x517997,0,21,0,127,116,32,48).scale.z=.79
  for(let j=0;j<6;j++)ring(g,ivory,10+j*5,122+j,.95,.79)
  drum(g,0x274862,0,39,0,115,117,5,52).scale.z=.8
  drum(g,0x51aa7b,0,42,0,78,76,1,46).scale.z=.72
  for(let i=0;i<28;i++){
    const a=TAU*i/28
    for(const side of [-1,1])surface(g,side>0?0xf5fcff:0xbdd7e2,10,4,(u,v)=>{
      const t=a+side*.16*(.09+Math.sin(u*Math.PI)**.65)*v
      const r=140+u*23-u*u*84-6*v
      return [r*Math.cos(t),8+u*44+Math.sin(u*Math.PI)*(37-v*v*12)+Math.cos(2*a)*6*u,r*.8*Math.sin(t)]
    })
  }
  // The secondary whorl has one fewer petal than the upper canopy.
  for(let i=0;i<27;i++){
    const a=TAU*(i+.5)/27
    surface(g,0xeaf2f5,6,6,(u,v)=>{
      const t=a+(v-.5)*.24*Math.sin(u*Math.PI)
      const r=154+u*12-u*u*46
      return [r*Math.cos(t),5+u*38+Math.sin(u*Math.PI)*16,r*.8*Math.sin(t)]
    })
  }
}
function gate(g){
  box(g,0x858881,0,6,0,205,12,105)
  for(const y of [4,8,12])box(g,0x415d6e,0,y,0,204.5,2.72,106)
  for(const sign of [-1,1]){
    // Rule the facade between smooth floor outlines. Continuous vertical
    // strips avoid the stepped silhouette of a stack of rectangular floors.
    const contour=(t,u,v)=>[
      sign*(56+16*Math.sin(t*Math.PI)-22*t*t)+u*(29-6.2*Math.sin(t*Math.PI)),
      11+299*t+t**8*(sign*u*3.72+4.8*(v*v-1)),
      v*(26+2*Math.cos(t*Math.PI*2))
    ]
    for(const side of [-1,1]){
      surface(g,0x4a768d,15,56,(u,v)=>contour(v,u*2-1,side))
      surface(g,0x406982,15,56,(u,v)=>contour(v,side,u*2-1))
      for(let j=0;j<76;j++){
        const t=(j+.5)/76
        bar(g,j%14===0?0x8a9da0:0x375062,contour(t,-1,side*1.005),contour(t,1,side*1.005),j%14===0?.64:.21,4)
        bar(g,0x40525e,contour(t,side*1.005,-1),contour(t,side*1.005,1),.2,4)
      }
      for(let i=0;i<=10;i++){
        const u=i/5-1
        for(let j=0;j<16;j++)bar(g,i%5?0x899ca2:0xc7ced0,contour(j/16,u,side*1.007),
          contour((j+1)/16,u,side*1.007),i%5?.13:.53,4)
      }
    }
    surface(g,0x819193,22,12,(u,v)=>contour(1,u*2-1,v*2-1))
  }
  box(g,0x527b8f,0,270,0,94,21,36)
  for(let i=0;i<=5;i++)box(g,0xaab5b5,0,259.5+i*4.2,0,94,.61,37)
  for(let j=-11;j<=11;j++)box(g,0x627580,j*3.2,270,0,.27,21,37)
  surface(g,0xe5e5df,32,10,(u,v)=>[u*88-44,303+7*(u*2-1)**2-3*(v*2-1)**2,v*50-25])
}
function theatre(g){
  // Terrace, glazed foyer and the folded silver crescent. Define both
  // faces of the roof so its rim also has a silhouette from below.
  for(let j=0;j<6;j++)drum(g,j%2?0xada8a0:0xd2c6b4,0,.5+j*.73,0,82-j,83-j,.85,80).scale.z=.91
  drum(g,0x456478,0,9.6,0,72,69,10.9,80).scale.z=.86
  ball(g,0x376175,0,12,0,65,33,53,72)
  for(let j=0;j<5;j++)ring(g,0xbacbd1,5+j*2.45,69+j*.76,.32,.86)
  for(let k=0;k<96;k++){
    const a=k*TAU/96,x=Math.cos(a),z=Math.sin(a)*.86
    bar(g,0xd6dcdc,[69*x,4.6,69*z],[72*x,15,72*z],.26,5)
    const arch=t=>[x*65.1*Math.cos(t),12+33.1*Math.sin(t),z*61.8*Math.cos(t)]
    for(let j=0;j<10;j++)bar(g,0xb5c8cd,arch(.135*j),arch(.135*(j+1)),.123,4)
  }
  for(let j=1;j<11;j++)ring(g,0x98b0bb,12+33*Math.sin(.128*j),65.2*Math.cos(.128*j),.143,53/65)
  const shell=(u,v,offset=0)=>{
    const t=(u*.85-.425)*TAU
    const r=89-v*(18+Math.cos(t)*15)
    return [r*Math.sin(t),35+Math.cos(t)*22+10*Math.sin(v*Math.PI)+offset,-r*.82*Math.cos(t)+v*12]
  }
  surface(g,0xd4dee6,112,18,shell)
  surface(g,0x536775,112,12,(u,v)=>shell(u,v,-1.8))
  for(const side of [0,1]){
    surface(g,0xaab8be,112,1,(u,v)=>shell(u,side,-1.8*v))
    surface(g,0x607177,18,1,(u,v)=>shell(side,u,-1.8*v))
  }
  // A double fascia, terrace glazing and canopied entrances distinguish
  // the glazed foyer from the titanium shell at street level.
  for(const v of [.025,.96])for(let i=0;i<80;i++)bar(g,0x899ca4,shell(i/80,v,.18),shell((i+1)/80,v,.18),.29,5)
  for(const side of [-1,1]){
    const x=side*22
    box(g,0x65777c,x,11.39,57.7,23.5,.41,13.7)
    for(let i=-4;i<=4;i++)box(g,0x294d60,x+i*2.46,7.84,56,2.27,6.5,1.1)
    for(const s of [-1,1])drum(g,0xb4c3c4,x+10*s,7.62,62.1,.39,.46,7.35,8)
  }
  for(let j=0;j<=80;j++){
    const t=j/80
    for(let k=0;k<9;k++)bar(g,0x98a8b4,shell(t,k/9,.04),shell(t,(k+1)/9,.04),.123,4)
    if(j%4)continue
    const [x,,z]=shell(t,.46)
    for(const side of [-1,1]){
      bar(g,0xc8ced0,[x*.86,10,z*.86],shell(t+side*.023,.73,-1.38),.79,8)
    }
  }
}
function bridge(g){
  // A low single arch and stone balustrades, along the axis of Bai Causeway.
  const top=x=>1.2+6.5*(1-x*x/(62*62))
  const bottom=x=>Math.abs(x)<23?Math.sqrt(1-x*x/(23*23))*6-.6:-1
  // The eastern abutment carries the stele pavilion. The long masonry
  // approaches still meet the endpoints of the existing game causeway.
  const px=62,pz=-10
  drum(g,0x857962,px,-.01,pz,9,10,2.5,8)
  drum(g,0xb6ab95,px,1.26,pz,8.72,9,.41,8)
  box(g,0x685c50,px,3.57,pz,1.97,4.23,.79)
  box(g,0xcab99c,px,1.75,pz,2.79,.59,1.43)
  for(let j=0;j<4;j++){
    const a=TAU*j/4+Math.PI/4,b=a+Math.PI/2
    drum(g,0x7b3024,px+Math.cos(a)*5.74,4.28,pz+Math.sin(a)*5.74,.21,.28,5.83,8)
    surface(g,slate,12,6,(u,v)=>{
      const r=8.5*(1-v)
      return [px+r*(Math.cos(a)*(1-u)+Math.cos(b)*u),7+v*v*4.08+Math.pow(u*2-1,6)*1.38*(1-v),
        pz+r*(Math.sin(a)*(1-u)+Math.sin(b)*u)]
    })
  }
  drum(g,0x756145,px,11.52,pz,.12,.47,1.44,8)
  // The arch is a vault, not just two decorated faces. The reveal and
  // underside also appear below the deck in the reflected view.
  surface(g,0x746f64,48,2,(u,v)=>[23*Math.cos(u*Math.PI),6*Math.sin(u*Math.PI)-.6,17.6*v-8.8])
  for(const side of [-1,1]){
    surface(g,0xb9af95,96,2,(u,v)=>{
      const x=(u-.5)*124
      return [x,top(x)*v+bottom(x)*(1-v),8.8*side]
    })
    for(let i=0;i<30;i++){
      const point=t=>{const a=t*Math.PI;return [23.5*Math.cos(a),6.35*Math.sin(a)-.35,side*8.94]}
      bar(g,i%2?0xf4e7c6:0xe8d6bb,point(i/30),point((i+1)/30),.53,4)
    }
    for(let i=-60;i<=60;i+=5){
      box(g,0xe9e3cf,i,top(i)+1.42,8.1*side,.84,2.95,.84)
      box(g,0xaca696,i,top(i)+.28,8.1*side,1.22,.51,1.09)
      drum(g,ivory,i,top(i)+3.05,8.1*side,.4,.67,.55,8)
      ball(g,0xd8cfbe,i,top(i)+3.34,8.1*side,.38,.43,.38,8)
      if(i===60)continue
      for(const [dy,r,c] of [[-.21,.31,0x958d80],[.07,.17,0xd8cdb8]]){
        bar(g,c,[i,top(i)+dy,side*8.87],[i+5,top(i+5)+dy,side*8.87],r,5)
      }
      for(const f of [1.5,3.5])box(g,0xbcb5a7,i+f,top(i+f)+1.64,8.1*side,.22,1.36,.24)
      for(const y of [1,2.32])bar(g,ivory,[i,top(i)+y,side*8.1],[i+5,top(i+5)+y,side*8.1],.32,4)
    }
  }
  surface(g,0xe3dac3,64,2,(u,v)=>[(u-.5)*124,top((u-.5)*124),(v-.5)*17.6])
  for(let i=-50;i<=50;i+=10){
    const z=Math.sin(i*2)*5,y=top(i)
    const coat=[red,cyan,0xc1b586,slate][Math.abs(i/10)%4]
    for(const side of [-1,1]){
      bar(g,0x28333c,[i,y+1.07,z+side*.14],[i+side*.27,y,z+side*.13],.132,5)
      bar(g,coat,[i,y+1.72,z+side*.32],[i-side*.29,y+1,z+side*.41],.115,5)
    }
    drum(g,coat,i,y+1.37,z,.42,.345,.96,7)
    ball(g,0xc6906d,i,y+2.1,z,.265,.325,.267,8)
    ball(g,0x382b28,i,y+2.23,z,.274,.229,.274,8)
  }
}
function spire(g){
  drum(g,0x717767,0,2,0,17,21,5,8)
  for(let i=0;i<7;i++){
    const r=10-i*.82,y=4+i*9.6
    drum(g,0x8b6550,0,y+4.2,0,r*.94,r,8.7,8)
    drum(g,0xc6a275,0,y+7.8,0,r+1.1,r,.96,8)
    drum(g,0x5b5650,0,y+8.7,0,r*.89,r+1.5,1.4,8)
    for(let j=0;j<4;j++){
      const a=TAU*j/4+Math.PI/8
      const angle=Math.PI*.5-a
      const face=(tone,v,w,h,out)=>box(g,tone,Math.cos(a)*(r*.91+out),y+v,Math.sin(a)*(r*.91+out),w,h,.47,angle)
      face(0xac896b,4.1,r*.52,5.51,.05)
      face(0x453933,4.3,r*.34,4.12,.22)
      face(0x9e7852,6.38,r*.54,.42,.32)
      face(0x93745b,2.13,r*.61,.46,.33)
      face(0x947152,4.26,.19,4.2,.42)
    }
  }
  drum(g,0x5a4942,0,74,0,.55,5.2,8,8)
  drum(g,0x3d4642,0,80,0,.22,.65,15,8)
  for(let i=0;i<4;i++)drum(g,0xb99b78,0,79+i*1.3,0,1.3-.19*i,1.5-.2*i,.65,8)
}
function tower(g){
  drum(g,0x94adbf,0,8,0,61,65,16,24)
  for(let i=0;i<3;i++)ring(g,ivory,7+i*4,65-i,.8)
  drum(g,0x38677b,0,94,0,24,34,167,12)
  for(let i=0;i<32;i++){
    const r=34-i*.31
    drum(g,0xa4bec8,0,17+i*5,0,r+.53,r+.66,.89,12)
  }
  for(let i=0;i<12;i++){
    const a=i*TAU/12
    bar(g,ivory,[33.8*Math.cos(a),16,33.8*Math.sin(a)],[24.1*Math.cos(a),177,24.1*Math.sin(a)],1.22,4)
  }
  for(let i=0;i<5;i++)drum(g,i%2?ivory:slate,0,178+i*3,0,28-i,28-i,3,12)
  drum(g,cyan,0,195,0,14,21,14,12)
  drum(g,ivory,0,208,0,4,16,14,12)
  drum(g,ivory,0,224,0,1,3,25)
}
function pavilion(g){
  // Wushan Chenghuang Pavilion has broad rectangular wings and a cluster of roofs.
  drum(g,0x62815e,0,7,0,57,88,15,14)
  box(g,0xc3c4ad,0,17,0,97,9,65)
  function tier(x,y,z,r,h,top=false){
    box(g,red,x,y+h/2,z,r*1.38,h,r)
    box(g,0xffe3ae,x,y+.85,z,r*1.65,1.7,r*1.3)
    for(const sign of [-1,1]){
      for(let i=-3;i<=3;i++){
        box(g,0x673728,x+i*r*.2,y+h*.5,z+sign*r*.52,r*.16,h*.73,.65)
        box(g,0xd96236,x+i*r*.225,y+h*.5,z+sign*r*.57,1.2,h,1.2)
      }
      surface(g,slate,16,6,(u,v)=>{
        const f=u*2-1
        return [x+r*f*(1-v*.44),y+h+v*v*(top?13:7)+Math.pow(f,6)*(5-v*3),z+sign*r*.83*(1-v)]
      })
      for(let i=-8;i<8;i++){
        const edge=t=>[x+r*t,y+h+Math.pow(t,6)*5,z+sign*r*.83]
        bar(g,0xbb945b,edge(i/8),edge((i+1)/8),.59,4)
      }
    }
  }
  tier(0,21,0,49,12)
  tier(0,37,0,34,13)
  for(const x of [-34,34])for(const z of [-17,17])tier(x,38,z,17,10,true)
  tier(0,54,0,28,12)
  tier(0,70,0,23,12,true)
  drum(g,gold,0,100,0,.1,1,10,8)
  for(const x of [-34,34])for(const z of [-17,17]){
    ball(g,0xb38b42,x,61.82,z,1.84,.84,1.26,8)
    for(const side of [-1,1])bar(g,0xc3954e,[x,61.91,z],[x+side*4.6,64.2,z],.36,4)
  }
  ball(g,0xaf8042,0,98.26,0,1.78,1.92,1.78,12)
  ball(g,0xdba952,0,101.36,0,1.17,1.31,1.17,12)
}
function liuhe(g){
  drum(g,0x657e52,0,8,0,43,79,16,12)
  drum(g,0xc1ad90,0,18,0,34,39,7,8)
  for(let i=0;i<13;i++){
    const r=26-i*.83,y=21+i*7.35,h=5.6
    drum(g,0xa36345,0,y+h*.5,0,r*.75,r*.76,h,8)
    drum(g,0x412f2a,0,y+.37,0,r*.86,r*.88,.9,8)
    drum(g,0x623a2d,0,y+h-.88,0,r,r*.96,.87,8)
    for(let j=0;j<8;j++){
      const a=TAU*j/8,b=a+TAU/8
      const px=Math.cos(a),pz=Math.sin(a)
      if(i%2===0){
        const deck=(t,v)=>[r*.86*(px*(1-t)+Math.cos(b)*t),v+y,r*.86*(pz*(1-t)+Math.sin(b)*t)]
        for(const v of [.98,2.26])bar(g,0x86442c,deck(0,v),deck(1,v),.156,4)
        for(let n=0;n<6;n++)bar(g,0x633627,deck(n/6,.41),deck(n/6,2.34),.105,4)
      }
      drum(g,0xb86e3c,px*r*.83,y+h*.5,pz*r*.83,.67,.78,h,5)
      box(g,0x443537,Math.cos((a+b)/2)*r*.7,y+h*.5,Math.sin((a+b)/2)*r*.7,r*.28,3,.38,Math.PI/2-(a+b)/2)
      surface(g,j%2?0x3c494a:0x536669,6,3,(u,v)=>{
        const d=r*(1.12-v*.45)
        return [d*(px*(1-u)+Math.cos(b)*u),y+h+v*v*3.4+Math.pow(u*2-1,6)*2*(1-v),d*(pz*(1-u)+Math.sin(b)*u)]
      })
    }
  }
  drum(g,slate,0,118,0,.54,12,8,8)
  drum(g,0xd3a464,0,126,0,.2,1.1,15,8)
  for(let i=0;i<5;i++)drum(g,0xa96c34,0,122+i*1.43,0,2.2-i*.2,2.7-i*.2,.8,8)
}
// Height, orbit radius, width, initial azimuth and reveal angle per landmark.
const plans=[
  [g=>pagoda(g,5),138,227,78,.7,.19],
  [sun,104,192,129,.9,.24],
  [theatre,72,216,173,2.47,.26],
  [lotus,84,350,315,-.48,.28],
  [gate,321,539,213,.73,.12],
  [liuhe,135,232,80,1.5,.24],
  [bridge,19,138,126,.24,.19],
  [pavilion,115,180,80,-.77,.28],
  [spire,89,147,50,-.2,.18],
  [tower,236,400,100,.85,.23]
]
// Local coordinates keep the stone courses horizontal around the arch.
function masonry(shader,maps){
  shader.uniforms.wallStone=maps.plaster
  shader.uniforms.turf=maps.grass
  const coords='varying vec3 localSite;\n'
  shader.vertexShader=coords+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nlocalSite=position;')
  shader.fragmentShader=coords+'uniform sampler2D wallStone,turf;\n'+shader.fragmentShader.replace('#include <color_fragment>',`
    #include <color_fragment>
    vec3 p=localSite;
    vec2 wall=abs(normalize(cross(dFdx(p),dFdy(p))).y)>.48?p.xz:vec2(p.x+p.z*.64,p.y);
    float stain=texture2D(wallStone,wall*.088).g;
    diffuseColor.rgb*=clamp(.78+1.3*stain,.68,1.26);
    #ifdef BRIDGE
      float side=step(8.77,abs(p.z));
      vec2 block=mix(vec2(p.x*.76,p.z*1.16),vec2(p.x*.54,p.y*1.27),side);
      block.x+=.5*mod(floor(block.y),2.);
      vec2 gap=abs(fract(block)-.5);
      float line=smoothstep(.43,.497,max(gap.x,gap.y));
      float deck=step(1.2,p.y)*step(abs(p.z),8.77)*step(p.y,7.71-.00169*p.x*p.x);
      float fade=1.-smoothstep(.16,.63,length(fwidth(block)));
      diffuseColor.rgb*=(1.-.36*line*fade*max(side,deck))*(.37+.63*smoothstep(-1.,2.6,p.y));
      diffuseColor.rgb*=1.-deck*.21*smoothstep(6.,8.6,abs(p.z));
    #else
      if(vColor.g>vColor.r*1.26&&p.y<16.1){
        diffuseColor.rgb*=vec3(.39,.48,.33)+texture2D(turf,p.xz*.052).rgb*1.65;
      }
      if(vColor.b>vColor.r*1.48){
        float angle=atan(p.x,p.z);
        float ribs=sin(angle*158.)*(1.-smoothstep(.009,.026,fwidth(angle)));
        float tile=cos(length(p.xz)*6.13)*(1.-smoothstep(.1,.55,length(fwidth(p.xz))));
        diffuseColor.rgb*=1.14+.3*ribs+.16*tile;
      }
    #endif`)
}
// Metallic cladding, fire-glazed tile and glass share a geometry buffer.
// The original material colour of each baked part selects its finish.
function landmarkMaterial(scene,i,night){
  const data=scene.userData,heritage=[0,5,6,7,8].includes(i)
  const mat=new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide,roughness:.82})
  const stone=heritage&&data.maps.plaster&&data.maps.grass
  mat.customProgramCacheKey=()=>i===1?'gold-sphere':heritage?'historic-'+(i===6):'glazed'
  mat.onBeforeCompile=shader=>{
    shader.uniforms.eveningLights=night
    if(stone)masonry(shader,data.maps)
    if(!heritage){
      environment(shader,data)
      shader.vertexShader='varying vec3 venue;\n'+shader.vertexShader.replace('#include <begin_vertex>',`
        #include <begin_vertex>
        venue=position;`)
      shader.fragmentShader='varying vec3 venue;\n'+shader.fragmentShader.replace('#include <metalnessmap_fragment>',`
        #include <metalnessmap_fragment>
        float gold=0.;
        #ifdef GOLD_DOME
          gold=step(20.55,venue.y)*step(length(venue-vec3(0.,53.,0.)),48.61);
        #endif
        float glass=step(vColor.r*1.49,vColor.b)*(1.-gold);
        float polished=max(gold,glass);
        float alloy=(1.-polished)*smoothstep(.42,.72,min(vColor.r,vColor.b));
        roughnessFactor=mix(roughnessFactor,.34,alloy);
        roughnessFactor=mix(roughnessFactor,.21,polished);
        metalnessFactor=gold*.73+glass*.13+alloy*.56;
      `).replace('#include <opaque_fragment>',`
        if(polished>.0){
          vec3 eye=normalize(vViewPosition);
          vec3 ray=inverseTransformDirection(reflect(-eye,normal),viewMatrix);
          float rim=pow(1.-max(0.,dot(eye,normal)),4.);
          vec2 panel=floor(vec2(atan(venue.x,venue.z)*15.28,venue.y*.41));
          float seed=fract(sin(dot(panel,vec2(5.318,7.171)))*1241.);
          ray.y+=(seed-.5)*.034;
          vec3 reflected=reflectStreet(normalize(ray),.94+seed*.6);
          vec3 tint=mix(vec3(.44,.72,.88),vec3(1.37,.89,.36),gold);
          outgoingLight=mix(outgoingLight,reflected*tint,.4+.16*gold+.27*rim);
          // The theatre dome is a single space. Only the foyer beneath
          // the roof has individually lit groups of bays.
          float lampOn=.43+.27*sin(atan(venue.x,venue.z)*12.);
          lampOn*=1.-smoothstep(12.,15.,venue.y);
          float heightBand=abs(fract(venue.y*.292)-.5);
          float slat=1.-smoothstep(.36,.487,heightBand);
          outgoingLight+=glass*eveningLights*lampOn*slat*vec3(.16,.105,.063);
          #ifdef GOLD_DOME
            // The floodlights follow the mullions. Between them the dark
            // glass must still pick up the skyline, including at night.
            vec3 sphere=normalize(venue-vec3(0.,53.,0.));
            vec2 grid=vec2(atan(sphere.x,sphere.z)*9.5493,asin(clamp(sphere.y,-1.,1.))/.151);
            vec2 aa=clamp(fwidth(grid),.005,.22);
            vec2 seam=1.-smoothstep(vec2(.013),.025+aa,abs(fract(grid+.5)-.5));
            float frame=max(seam.x,seam.y);
            float uplight=pow(1.-smoothstep(-.76,.56,sphere.y),1.84);
            float grazing=pow(1.-abs(dot(eye,normal)),2.);
            vec3 lamp=vec3(1.,.318,.034);
            vec3 bronze=vec3(.047,.016,.005)+lamp*(.042+uplight*.41+grazing*.092);
            vec3 glazing=bronze*(.41+seed*.65)+reflected*tint*.68;
            glazing+=vec3(.42,.184,.047)*smoothstep(.73,.98,seed)*uplight;
            vec3 ribs=lamp*(.39+.43*uplight+.22*grazing);
            outgoingLight=mix(outgoingLight,mix(glazing,ribs,frame),gold*eveningLights);
          #endif
        }
        #include <opaque_fragment>`)
    }else{
      shader.fragmentShader=shader.fragmentShader.replace('#include <metalnessmap_fragment>',`
        #include <metalnessmap_fragment>
        float brass=step(.34,vColor.r)*step(vColor.b*2.,vColor.g)*step(vColor.g*1.21,vColor.r);
        float tile=step(vColor.r*1.48,vColor.b);
        metalnessFactor=brass*.37;
        roughnessFactor-=.43*brass+.36*tile;`)
    }
    shader.fragmentShader='uniform float eveningLights;\n'+shader.fragmentShader.replace('#include <emissivemap_fragment>',`
      #include <emissivemap_fragment>
      vec3 tint=mix(vec3(.22,.43,.72),vec3(1.,.59,.23),smoothstep(.29,.71,vColor.r-vColor.b+.31));
      #ifdef GOLD_DOME
        float strip=1.-smoothstep(.014,.063,abs(fract(venue.y*.25+.5)-.5));
        float glassStrip=step(vColor.r*1.49,vColor.b);
        totalEmissiveRadiance+=eveningLights*(vColor.rgb*.037+tint*(.028+strip*.31+glassStrip*.05));
      #else
        float materialLit=step(.41,vColor.g);
        totalEmissiveRadiance+=eveningLights*(vColor.rgb*.17+tint*(.037+.22*materialLit));
      #endif
      #ifdef PAGODA
        float pane=1.-smoothstep(.01,.05,length(vColor.rgb-vec3(.418,.188,.061)));
        totalEmissiveRadiance+=eveningLights*pane*vec3(1.48,.71,.16);
      #endif`)
  }
  if(stone)mat.defines[i===6?'BRIDGE':'PAGODA']=1
  if(i===1)mat.defines.GOLD_DOME=1
  return mat
}

export function landmarks(scene,night){
  return sights.map((p,i)=>{
    const [build,height,radius,width,start=.45,pitch=.25]=plans[i]
    const group=new T.Group()
    build(group)
    const m=bake(group)
    m.castShadow=m.receiveShadow=true
    m.material=landmarkMaterial(scene,i,night)
    const {x,y}=p.site
    m.position.set(x,0,y)
    if(i===4)m.rotation.y=.88
    if(i===6)m.rotation.y=.93
    scene.add(m)
    const label=textSign(p.name,'#132640','#ffdb78',15)
    label.position.set(x,height+13,y)
    scene.add(label)
    return {p,m,label,height,radius,width,start,pitch}
  })
}
