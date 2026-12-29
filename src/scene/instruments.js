import * as T from 'three'
import {district,nearest,roads} from '../world.js'
import {time} from '../economy.js'
import {mesh} from './shapes.js'
import {environment} from './materials.js'

function display(model,x,y,z,w,h,pixels,angle){
  const canvas=document.createElement('canvas')
  canvas.width=pixels;canvas.height=Math.round(pixels*h/w)
  const map=new T.CanvasTexture(canvas)
  map.colorSpace=T.SRGBColorSpace
  map.anisotropy=4
  const panel=mesh(model,new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({map}),x,y,z)
  panel.rotation.set(0,-Math.PI/2,angle,'ZYX')
  return {c:canvas.getContext('2d'),map}
}

function dial(c,x,y,fraction,color){
  const start=.74*Math.PI,arc=Math.PI*1.52
  const sweep=(a,b,width,stroke)=>{
    c.lineWidth=width;c.strokeStyle=stroke
    c.beginPath();c.arc(x,y,81,start+arc*a,start+arc*b);c.stroke()
  }
  sweep(0,1,9,'#243944')
  sweep(0,Math.max(.01,fraction),9,color)
  for(let j=0;j<=20;j++){
    const theta=start+arc*j/20
    const tick=j%5===0
    c.lineWidth=tick?3:1.4;c.strokeStyle=tick?'#e5f4f5':'#7796a3'
    c.beginPath()
    for(const r of [tick?60:67,72])c.lineTo(x+Math.cos(theta)*r,y+Math.sin(theta)*r)
    c.stroke()
  }
}

export function instruments(model){
  const cluster=display(model,2.297,3.545,-1.23,1.696,.51,768,-.27)
  const centerDisplay=display(model,1.879,3.453,.774,1.198,.832,576,-.22)
  let lastSpeed,backing,lastRoad,lastMinute,lastX=Infinity,lastY=Infinity,lastHeading
  return (kmh,reverse,s)=>{
    const speed=Math.round(Math.abs(kmh))
    if(speed!==lastSpeed||backing!==reverse){
      lastSpeed=speed;backing=reverse
      const {c,map}=cluster
      const glow=c.createLinearGradient(0,0,0,231)
      glow.addColorStop(0,'#1c313a');glow.addColorStop(.56,'#0a131b');glow.addColorStop(1,'#111d28')
      c.fillStyle=glow;c.fillRect(0,0,768,231)
      dial(c,129,123,speed/60,'#6de1da')
      dial(c,639,123,speed/60,'#acbadb')
      c.textAlign='center'
      c.fillStyle='#91f3cf';c.font='bold 60px sans-serif';c.fillText(reverse?'R':'D',129,144)
      c.fillStyle='#c9e1ed';c.font='bold 30px sans-serif';c.fillText('km/h',639,130)
      c.fillStyle='#f1f7ff';c.font='bold 119px sans-serif';c.fillText(speed,384,142)
      map.needsUpdate=true
    }
    if(!s)return
    const p=s.player,minute=Math.floor(s.minute),edge=nearest(p)
    if(lastRoad===edge&&minute===lastMinute&&Math.hypot(p.x-lastX,p.y-lastY)<3&&Math.abs(p.angle-lastHeading)<.035)return
    lastRoad=edge;lastMinute=minute;lastX=p.x;lastY=p.y;lastHeading=p.angle
    const {c,map}=centerDisplay
    c.fillStyle='#0e1b24';c.fillRect(0,0,576,400)
    c.save()
    c.beginPath();c.rect(0,66,576,258);c.clip()
    c.fillStyle='#243440';c.fillRect(0,66,576,258)
    c.translate(288,224);c.rotate(-p.angle-Math.PI/2)
    c.lineCap='round'
    for(const road of roads){
      if(Math.abs(road.a.x-p.x)>road.length+800||Math.abs(road.a.y-p.y)>road.length+800)continue
      c.strokeStyle=road===edge?'#42c4be':'#4c656e'
      c.lineWidth=road===edge?12:5
      c.beginPath();c.moveTo((road.a.x-p.x)*.48,(road.a.y-p.y)*.48)
      c.lineTo((road.b.x-p.x)*.48,(road.b.y-p.y)*.48);c.stroke()
    }
    c.restore()
    c.fillStyle='#f3fbff'
    c.beginPath();c.moveTo(288,196);c.lineTo(309,245);c.lineTo(288,236);c.lineTo(267,245);c.closePath();c.fill()
    c.font='bold 35px "PingFang SC",sans-serif'
    c.fillText(district(p),29,47);c.fillText(time(s.minute),445,47)
    c.fillStyle='#8cddd5';c.font='bold 38px "PingFang SC",sans-serif'
    c.fillText(edge.name||'杭州',30,377,410)
    c.fillStyle='#9aaeba';c.font='30px sans-serif';c.fillText(s.weather,487,375)
    map.needsUpdate=true
  }
}

// A narrow rear-facing field of view in car space keeps the horizon stable
// when looking around inside. Reuse the live street cube, no extra camera.
export function mirror(model,lighting,x,y,z,width,height,side){
  if(lighting.software)return
  const mat=new T.MeshBasicMaterial()
  mat.customProgramCacheKey=()=> 'rear-view'
  mat.onBeforeCompile=shader=>{
    environment(shader,lighting)
    shader.uniforms.side={value:side}
    shader.vertexShader='varying vec3 behind; uniform float side;\n'+shader.vertexShader.replace('#include <begin_vertex>',`
      #include <begin_vertex>
      vec2 uvInMirror=uv-.5;
      behind=mat3(modelMatrix)*vec3(uvInMirror.x*.93+side*.46,uvInMirror.y*.37-.035,1.);
    `)
    shader.fragmentShader='varying vec3 behind;\n'+shader.fragmentShader.replace('#include <opaque_fragment>',`
      outgoingLight=reflectStreet(normalize(behind),.19)*vec3(.52,.63,.67);
      #include <opaque_fragment>
    `)
  }
  const glass=mesh(model,new T.PlaneGeometry(width,height),mat,x,y,z)
  glass.rotation.y=-Math.PI/2
}
