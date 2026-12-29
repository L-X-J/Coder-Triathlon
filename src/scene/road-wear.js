import * as T from 'three'
import {along,roads} from '../world.js'
import {batch,randomSource} from './shapes.js'

// Hairline branching fractures require finer coverage than the surface
// material's periodic macro noise. Stamp a mipmapped mask into the existing
// carriageway, allowing the underlying roughness and grain to show through.
function damage(rand,braking){
  const bitmap=document.createElement('canvas')
  bitmap.width=1024;bitmap.height=512
  const ctx=bitmap.getContext('2d')
  function branch(x,y,angle,length,width,n){
    const count=Math.ceil(length/6)
    for(let k=0;k<count;k++){
      const direction=angle+(rand()-.5)*1.64
      const dx=x+Math.cos(direction)*6,dy=y+Math.sin(direction)*6
      ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(dx,dy)
      ctx.strokeStyle='rgba(26,23,20,.22)'
      ctx.lineWidth=width*3.1;ctx.stroke()
      ctx.lineWidth=width*(.49+rand());ctx.strokeStyle='rgba(23,21,20,.74)';ctx.stroke()
      if(n&&k>3&&rand()<.069)branch(x,y,angle+(rand()<.5?-1:1)*(rand()*.6+.55),length*(.07+rand()*.23),width*.62,n-1)
      x=dx;y=dy;angle+=(rand()-.5)*.18
    }
  }
  if(braking){
    for(const y of [90,423]){
      for(let i=-19;i<20;i++){
        const a=rand()*.14
        const stripe=ctx.createLinearGradient(0,0,1024,0)
        stripe.addColorStop(0,'transparent')
        stripe.addColorStop(.35,'rgba(12,11,10,'+(a+.3)+')')
        stripe.addColorStop(.73,'rgba(12,11,10,'+(a+.09)+')')
        stripe.addColorStop(1,'transparent')
        ctx.beginPath();ctx.moveTo(0,y+i)
        ctx.quadraticCurveTo(650,y+i+3,1024,y+i+43)
        ctx.strokeStyle=stripe;ctx.lineWidth=.85+rand();ctx.stroke()
      }
    }
  }else{
    branch(87,280,-.12,861,2.34,3)
    branch(585,262,1.24,210,1.78,2)
    for(let i=0;i<270;i++){
      const x=498+(rand()-.5)*265,y=265+(rand()-.5)*145
      ctx.fillStyle='rgba(32,23,14,.043)'
      ctx.beginPath();ctx.ellipse(x,y,11*rand()+1,13*rand()+3,rand()*6,0,Math.PI*2);ctx.fill()
    }
  }
  ctx.globalCompositeOperation='destination-in'
  for(const [w,h] of [[1024,0],[0,512]]){
    const falloff=ctx.createLinearGradient(0,0,w,h)
    for(const stop of [0,.14,.86,1])falloff.addColorStop(stop,stop===0||stop===1?'transparent':'white')
    ctx.fillStyle=falloff;ctx.fillRect(0,0,1024,512)
  }
  const map=new T.CanvasTexture(bitmap)
  map.colorSpace=T.SRGBColorSpace;map.anisotropy=8
  return map
}
export function wearMasks(scene){
  const rand=randomSource(54534)
  const plane=new T.PlaneGeometry(1,1).rotateX(-Math.PI/2)
  function decals(brake){
    const mat=new T.MeshBasicMaterial({map:damage(rand,brake),transparent:true,opacity:brake?.53:.7,
      depthWrite:false,polygonOffset:true,polygonOffsetFactor:-.22,polygonOffsetUnits:-1})
    return batch(scene,plane,mat,200,100)
  }
  const crack=decals(false),rubber=decals(true)
  for(const e of roads){
    const a=-Math.atan2(e.dy,e.dx)
    function mark(draw,u,v,w,h,turn){
      const p=along(e,u,v)
      draw(p.x,.1208,p.y,w,1,h,0xffffff,a+turn)
    }
    for(let u=24+rand()*31;u<e.length-15;u+=16+rand()*42){
      const side=(rand()<.5?1:-1)*(.88+rand()*5.25)
      mark(crack,u,side,2.1+rand()*4.37,.85+rand()*1.69,rand()*Math.PI)
    }
    for(const sign of [-1,1]){
      const n=sign===1?e.b:e.a
      if(n.edges.length<3||e.length<105||rand()<.42)continue
      const d=n.hold+4.8+rand()*5
      mark(rubber,sign>0?e.length-d:d,sign*(rand()>.5?5.4:1.9),8.7+rand()*5,2.42,sign===1?Math.PI:0)
    }
  }
  rubber.finish();crack.finish()
}
