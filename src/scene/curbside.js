import * as T from 'three'
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'
import props from './street-props/street.glb?url'
import {wearMasks} from './road-wear.js'
import {along,roads} from '../world.js'
import {bake,batch,box,drum,randomSource,TAU} from './shapes.js'

const atlases=import.meta.glob('./street-props/*.webp',{eager:true,import:'default'})

export async function prepareStreetProps(scene){
  if(scene.userData.software)return
  const loader=new T.TextureLoader()
  try{
    const [{scene:street},maps]=await Promise.all([
      new GLTFLoader().loadAsync(props),
      Promise.all(Object.entries(atlases).map(async([path,file])=>{
        const map=await loader.loadAsync(file)
        map.flipY=false;map.anisotropy=4
        const [part,slot]=path.split('/').pop().slice(0,-5).split('-')
        if(slot==='map'||slot==='emissiveMap')map.colorSpace=T.SRGBColorSpace
        return {part,slot,map}
      }))
    ])
    for(const {part,slot,map} of maps){
      const material=street.getObjectByName(part).material
      material[slot]=map
      if(slot==='roughnessMap')material.metalnessMap=map
      if(slot==='normalMap')material.normalScale.set(.75,-.75)
    }
    scene.userData.streetProps=street.children
  }catch(error){
    // A bad CDN response for an optional model must not prevent driving.
    console.warn('街头设施加载失败',error)
  }
}

function railing(){
  const g=new T.Group(),iron=0x354545,cap=0xabad99
  for(let i=-1;i<=1;i++){
    const x=i*2.28
    box(g,iron,x,.427,0,.072,.85,.072)
    box(g,0x293641,x,.071,0,.176,.139,.17)
    box(g,cap,x,.84,0,.099,.035,.099)
    box(g,0xefd270,x,.691,0,.078,.085,.078)
  }
  for(const y of [.19,.78])box(g,iron,0,y,0,4.56,.055,.058)
  for(let i=-12;i<=12;i++)if(i%6)box(g,iron,i*.19,.48,0,.018,.56,.026)
  return bake(g)
}
function bollard(){
  const g=new T.Group()
  for(const x of [-.94,.94]){
    drum(g,0x485050,x,.32,0,.085,.099,.64,10)
    drum(g,0xf1e1a8,x,.541,0,.089,.092,.064,10)
    drum(g,0x354048,x,.037,0,.142,.156,.074,10)
    drum(g,0xa7ac9d,x,.65,0,.078,.091,.034,10)
  }
  return bake(g)
}
function stencil(draw){
  const canvas=document.createElement('canvas')
  canvas.width=canvas.height=384
  const c=canvas.getContext('2d')
  c.translate(192,192)
  draw(c)
  const map=new T.CanvasTexture(canvas)
  map.anisotropy=4
  map.colorSpace=T.SRGBColorSpace
  return map
}
function cover(c){
  const edge=c.createRadialGradient(0,0,111,0,0,192)
  edge.addColorStop(0,'#191b1b')
  edge.addColorStop(.34,'#151819eb')
  edge.addColorStop(.67,'#21222266')
  edge.addColorStop(1,'transparent')
  c.fillStyle=edge;c.fillRect(-192,-192,384,384)
  c.scale(.735,.735)
  c.fillStyle='#313333'
  c.beginPath();c.arc(0,0,191,0,TAU);c.fill()
  for(const r of [188,174,169,151,70,63]){
    c.strokeStyle=r===174?'#16171c':'#767772'
    c.lineWidth=r===174?7:3
    c.beginPath();c.arc(0,0,r,0,TAU);c.stroke()
  }
  for(let i=0;i<44;i++){
    c.rotate(TAU/44)
    c.fillStyle='#68695f'
    c.fillRect(-5,79,9,27);c.fillRect(-6,117,12,27)
  }
  c.font='bold 44px sans-serif';c.textAlign='center'
  c.fillText('雨水',0,16)
}
function cycle(c){
  c.strokeStyle='white';c.lineJoin=c.lineCap='round';c.lineWidth=13
  for(const x of [-96,96]){
    c.beginPath();c.ellipse(x,49,61,61,0,0,TAU);c.stroke()
  }
  c.beginPath()
  for(const [x,y] of [[-96,49],[-46,-35],[70,-35],[0,49],[-96,49],[-46,-35],[0,49],[-58,-59],[-76,-59],[-27,-59]])c.lineTo(x,y)
  c.moveTo(96,49);c.lineTo(56,-82);c.lineTo(93,-82);c.stroke()
  c.beginPath();c.moveTo(-55,-111);c.lineTo(0,-144);c.lineTo(55,-111);c.stroke()
  c.globalCompositeOperation='destination-out'
  const random=randomSource(27)
  for(let i=0;i<4100;i++)c.fillRect(random()*384-192,random()*384-192,random()*3,random()*5)
}
function drain(){
  const g=new T.Group()
  box(g,0x25282a,0,.003,0,.83,.009,.345)
  for(const z of [-.155,.155])box(g,0x575552,0,.007,z,.83,.012,.038)
  for(let i=-10;i<=10;i++)box(g,0x615f5b,i*.04,.008,0,.021,.013,.31)
  return bake(g)
}

// Near-field geometry only. The meshes are reused along both verges, with
// gaps at crossings and entrances. Paint and metal covers lie on the road.
export function curbside(scene,doorways,wet){
  if(scene.userData.software)return
  wearMasks(scene)
  const instances=m=>batch(scene,m.geometry,m.material,155,132,true)
  const rail=instances(railing()),posts=instances(bollard()),grate=instances(drain())
  const paint=(draw,opacity)=>{
    const mat=new T.MeshLambertMaterial({map:stencil(draw),transparent:true,opacity,depthWrite:false})
    return batch(scene,new T.PlaneGeometry(1,1).rotateX(-Math.PI/2),mat,184,167)
  }
  const disk=paint(cover,.91),mark=paint(cycle,.73)
  for(const e of roads){
    const a=-Math.atan2(e.dy,e.dx)
    for(const side of [-1,1]){
      const set=(put,t,off,y,w=1,d=1,angle=a)=>{
        const p=along(e,t,side*off)
        put(p.x,y,p.y,w,1,d,0xffffff,angle)
      }
      for(let t=31;t<e.length-25;t+=25){
        set(grate,t,9.92,.123)
        const p=along(e,t,side*10.51)
        if(wet(p.x,p.y)||doorways.get(e.id)?.some(b=>side===b.side&&Math.abs(t-b.u)<7))continue
        if((Math.round(t/25)+e.id)%3===0)set(posts,t,10.53,.24)
        else set(rail,t,10.48,.242)
      }
      for(let t=43;t<e.length-22;t+=69)set(mark,t,8.68,.124,1.26,2.25,a-side*Math.PI/2)
      for(let t=side>0?35:58;t<e.length-26;t+=73)set(disk,t,4.24,.122,1.13,1.13,a+t)
    }
  }
  for(const put of [rail,posts,grate,disk,mark])put.finish()
}
