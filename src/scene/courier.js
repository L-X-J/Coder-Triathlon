import * as T from 'three'
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'
import url from './rider.glb?url'
import {bevel} from './motors.js'
import {ball,bar,box,drum,mesh,paint} from './shapes.js'

let seated
export async function prepareRider(){
  if(!seated)seated=(await new GLTFLoader().loadAsync(url)).scene
}

const dark=0x142237,bright=0xfff4d5
function helmet(g,color){
  // Low back, raised brow, brow peak and a fitted chin strap.
  const cap=mesh(g,new T.SphereGeometry(1,24,12,0,Math.PI*2,0,1.76),color,.42,8.86,0)
  cap.scale.set(.87,.83,.755)
  cap.rotation.z=.12
  const band=drum(g,dark,.424,8.716,0,.765,.74,.12,24)
  band.scale.x=1.145;band.rotation.z=.12
  const tape=drum(g,bright,.389,9.063,0,.716,.765,.107,24)
  tape.scale.x=1.15;tape.rotation.z=.12
  const peak=ball(g,dark,1.093,8.795,0,.48,.072,.639,20)
  peak.rotation.z=-.137
  ball(g,color,1.088,8.826,0,.473,.066,.631,20).rotation.z=-.137
  bevel(g,0xf1492c,-.409,8.891,0,.10,.141,.574,.04).rotation.z=.17
  for(const z of [-1,1]){
    ball(g,dark,.301,8.449,z*.517,.353,.463,.124,16)
    ball(g,0x59606b,.245,8.46,z*.638,.146,.147,.036,10)
    bar(g,dark,[.526,8.36,z*.56],[.799,7.979,z*.235],.059)
    ball(g,dark,.403,9.615,z*.259,.295,.029,.063,12).rotation.z=.083
  }
}
// Fit a windbreaker to the posed mesh. Elliptical cross sections vary at
// the hem, waist, shoulder blades and neckline. Profile space is local to
// the saddle, so sleeve and safety bands keep their positions when leaning.
function jacket(g,color){
  const profile=[
    [4.99,-.428,.813,.988],[5.19,-.347,.854,1.061],[5.33,-.32,.899,1.078],
    [5.624,-.251,.837,1.03],[5.959,-.149,.87,1.071],[6.12,-.119,.901,1.142],
    [6.356,-.086,.957,1.202],[6.721,-.086,.971,1.24],[6.855,-.081,.943,1.246],
    [7.073,-.076,.921,1.296],[7.391,-.043,.84,1.355],[7.59,-.018,.704,1.227],[7.793,.087,.548,.567]
  ]
  const xyz=[],indices=[],colors=[]
  function point(i,k){
    const [y,x,w,d]=profile[i],a=k*Math.PI/12
    return [x+w*Math.cos(a),y,d*Math.sin(a)]
  }
  for(let i=0;i<profile.length-1;i++){
    for(let k=0;k<24;k++){
      const side=Math.min(Math.abs(k-5.5),Math.abs(k-17.5))
      const c=i===7||i===4&&side<1?bright:i===0||i<=5&&side<2?dark:color
      const offset=xyz.length/3
      xyz.push(...point(i,k),...point(i+1,k),...point(i+1,k+1),...point(i,k+1))
      indices.push(offset,offset+1,offset+2,offset,offset+2,offset+3)
      const rgb=new T.Color(c).toArray()
      colors.push(...rgb,...rgb,...rgb,...rgb)
    }
    bar(g,dark,point(i,0),point(i+1,0),.028,6)
  }
  const geo=new T.BufferGeometry()
  geo.setAttribute('position',new T.Float32BufferAttribute(xyz,3))
  geo.setAttribute('color',new T.Float32BufferAttribute(colors,3))
  geo.setIndex(indices)
  geo.computeVertexNormals()
  mesh(g,geo,new T.MeshLambertMaterial({vertexColors:true}))
}
export function courier(g,color,parcel,wearsHelmet){
  const figure=seated.clone()
  figure.traverse(m=>{
    if(m.name==='Jacket')m.material=paint(color)
  })
  g.add(figure)
  jacket(g,color)
  // Weatherproof collar, reflective shoulder tape, jacket zip and cuffs.
  drum(g,dark,.128,7.845,0,.512,.643,.31,18).rotation.z=-.21
  drum(g,color,.105,7.791,0,.57,.668,.215,18).rotation.z=-.21
  for(const side of [-1,1]){
    const z=side*1.57
    bar(g,dark,[1.37,6.14,z],[1.649,6.132,z],.342,14)
    bar(g,bright,[1.255,6.15,z],[1.379,6.14,z],.348,14)
    bar(g,bright,[.182,6.77,side*1.366],[.25,6.606,side*1.412],.439,16)
    bar(g,dark,[.868,8.48,.35*side],[.338,8.49,.499*side],.035,7)
    ball(g,dark,.984,8.539,.23*side,.099,.152,.215,12)
    const foot=side*1.221
    bevel(g,bright,1.237,1.645,foot,1.558,.168,.725,.079)
    bevel(g,dark,1.21,1.842,foot,1.568,.401,.739,.174)
    bevel(g,0x344661,1.006,1.969,foot,1.093,.425,.74,.158).rotation.z=-.096
    box(g,bright,1.068,1.9,side*1.596,.462,.096,.015).rotation.z=.16
  }
  if(wearsHelmet)helmet(g,color)
  else{
    ball(g,0x241f28,.393,9.074,0,.615,.348,.48)
    ball(g,0x241f28,.705,9.011,.118,.393,.231,.394)
  }
}
