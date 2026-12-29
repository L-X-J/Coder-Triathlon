import * as T from 'three'
import {RoundedBoxGeometry} from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
import {bar,bake,mesh} from './shapes.js'

// Original trim and brake light guides. The ends of the extrusion follow
// the sweep of the boot lid instead of intersecting the tail-light lenses.
export function rearTrim(car,type,plates){
  const dark=0x10151c,alloy=0xb9c3ce
  const frame=new T.Group(),emitter=new T.Group()
  function strip(g,color,x,y,z,w,h,d,curve=0){
    const geo=new RoundedBoxGeometry(w,h,d,2,Math.min(h*.46,.009))
    if(curve){
      const p=geo.attributes.position
      for(let i=0;i<p.count;i++)p.setX(i,p.getX(i)+curve*p.getZ(i)**2)
      geo.computeVertexNormals()
    }
    return mesh(g,geo,color,x,y,z)
  }
  for(const [x,y] of plates){
    const outside=Math.sign(x)
    strip(frame,dark,x-.009*outside,y,0,.016,.143,.538)
    for(const z of [-.234,.234])strip(frame,alloy,x+.001*outside,y+.048,z,.008,.009,.01)
  }
  const [x,y]=type==='sedan'?[-2.247,.965]:type==='suv'?[-2.262,1.091]:[-2.24,.955]
  const width=type==='sedan'?1.13:1.17
  const curve=type==='sedan'?.072:.057
  strip(frame,dark,x,y,0,.038,.087,width,curve)
  strip(frame,alloy,x-.019,y-.043,0,.005,.006,width-.025,curve)
  strip(emitter,0xff1520,x-.022,y+.008,0,.008,.015,width-.023,curve)
  // The silver inlay echoes an arch bridge crossing the lake.
  for(const s of [-1,1]){
    bar(frame,alloy,[x-.027,y-.108,0],[x-.027,y-.139,s*.061],.007)
    bar(frame,alloy,[x-.027,y-.139,s*.061],[x-.027,y-.139,0],.006)
    strip(frame,dark,x-.008,y-.124,s*.026,.038,.064,.072)
  }
  const trim=bake(frame),stop=bake(emitter)
  trim.material=new T.MeshStandardMaterial({vertexColors:true,metalness:.55,roughness:.26,side:T.DoubleSide})
  stop.material=new T.MeshBasicMaterial({color:0xff1420})
  car.add(trim,stop)
  return braking=>stop.material.color.setRGB(braking?3.95:.62,braking?.048:.009,.006)
}
