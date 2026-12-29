import * as T from 'three'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
export const TAU=2*Math.PI
export const unitBox=new T.BoxGeometry(1,1,1)
const materials=new Map()
export function paint(color){
  if(color.isMaterial)return color
  if(!materials.has(color))materials.set(color,new T.MeshLambertMaterial({color,flatShading:true}))
  return materials.get(color)
}
export function mesh(g,geometry,color,x=0,y=0,z=0){
  const m=new T.Mesh(geometry,paint(color))
  m.position.set(x,y,z);g.add(m);return m
}
export function box(g,color,x,y,z,w,h,d,angle=0){
  const m=mesh(g,unitBox,color,x,y,z)
  m.scale.set(w,h,d);m.rotation.y=angle;return m
}
export function drum(g,color,x,y,z,top,base,h,n=16){
  return mesh(g,new T.CylinderGeometry(top,base,h,n),color,x,y,z)
}
export function ball(g,color,x,y,z,w,h,d,segments=16){
  const m=mesh(g,new T.SphereGeometry(1,segments,Math.max(6,Math.floor(segments/2))),color,x,y,z)
  m.scale.set(w,h,d);return m
}
export function bar(g,color,a,b,r,n=8){
  const p=new T.Vector3(...a),q=new T.Vector3(...b)
  const d=p.distanceTo(q)
  const m=drum(g,color,(a[0]+b[0])/2,(a[1]+b[1])/2,(a[2]+b[2])/2,r,r,d,n)
  m.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),q.sub(p).normalize())
  return m
}
export function ring(g,color,y,r,w,zscale=1){
  const m=mesh(g,new T.TorusGeometry(r,w,6,48),color,0,y,0)
  m.rotation.x=Math.PI/2;m.scale.y=zscale;return m
}
// Collapse small parts of each local model. No per-window or per-spoke draw calls.
export function bake(g){
  const list=[]
  g.updateMatrixWorld()
  g.traverse(m=>{
    if(!m.isMesh)return
    const geo=m.geometry.index?m.geometry.toNonIndexed():m.geometry.clone()
    geo.applyMatrix4(m.matrixWorld)
    geo.deleteAttribute('uv')
    if(geo.attributes.color&&m.material.vertexColors){list.push(geo);return}
    const colors=new Float32Array(geo.attributes.position.count*3)
    for(let i=0;i<colors.length;i+=3)m.material.color.toArray(colors,i)
    geo.setAttribute('color',new T.BufferAttribute(colors,3))
    list.push(geo)
  })
  const out=new T.Mesh(mergeGeometries(list),new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide}))
  list.forEach(item=>item.dispose())
  return out
}
export function textSign(text,background='#142841',color='#fff7d5',size=5){
  const canvas=document.createElement('canvas')
  canvas.width=64*Math.max(2,text.length+1);canvas.height=80
  const c=canvas.getContext('2d')
  c.fillStyle=background;c.beginPath();c.roundRect(0,0,canvas.width,80,12);c.fill()
  c.fillStyle=color;c.font='bold 50px "PingFang SC",sans-serif';c.textAlign='center';c.textBaseline='middle'
  c.fillText(text,canvas.width/2,42)
  const map=new T.CanvasTexture(canvas)
  map.colorSpace=T.SRGBColorSpace
  const item=new T.Sprite(new T.SpriteMaterial({map,transparent:true,depthWrite:false}))
  item.layers.set(1)
  item.scale.set(size*canvas.width/80,size,1)
  return item
}
export function randomSource(seed){
  return ()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
}
// Bucket static instances spatially so distant streets are frustum-culled together.
// Remove an obstructing building or tree as a whole, preserving depth on the
// rest of the street. This also keeps a rotating tour clear in portrait mode.
export function clearSight(material,sightLine){
  const compile=material.onBeforeCompile,previous=material.customProgramCacheKey()
  const mat=material.clone()
  mat.customProgramCacheKey=()=>previous+'-street'
  mat.onBeforeCompile=shader=>{
    compile.call(mat,shader)
    shader.uniforms.sightLine=sightLine
    shader.vertexShader='uniform vec4 sightLine; attribute vec4 footprint; attribute vec3 envelope;\n'+
      shader.vertexShader.replace('#include <project_vertex>',`
        #include <project_vertex>
        // All parts of one lamp, tree or building use the same oriented
        // bounds. Clip the camera ray against both horizontal slabs.
        vec3 eye=cameraPosition-sightLine.xyz;
        mat2 local=mat2(footprint.z,footprint.w,-footprint.w,footprint.z);
        vec2 axis=local*eye.xz;
        vec2 center=local*(footprint.xy-sightLine.xz);
        vec2 halfSize=envelope.xy+min(2.55,sightLine.w*.49);
        vec2 safe=mix(vec2(.0001),axis,step(vec2(.0001),abs(axis)));
        vec2 lo=(center-halfSize)/safe,hi=(center+halfSize)/safe;
        vec2 enter=min(lo,hi),leave=max(lo,hi);
        float start=max(.005,max(enter.x,enter.y));
        float end=min(1.,min(leave.x,leave.y));
        if(start<end && envelope.z>sightLine.y+start*eye.y-2.3){
          gl_Position=vec4(3.,3.,3.,1.);
        }
      `)
  }
  return mat
}
export function batch(parent,geometry,material,span=480,range=700,occludes=false){
  if(occludes)material=clearSight(material,parent.userData.sightLine)
  const bins=new Map(),dummy=new T.Object3D(),col=new T.Color()
  function put(x,y,z,width,height,depth,color,rotation=0,bounds=null){
    const id=Math.floor(x/span)+','+Math.floor(z/span)
    if(!bins.has(id))bins.set(id,[])
    bins.get(id).push([x,y,z,width,height,depth,color,rotation,bounds])
  }
  put.finish=()=>{
    for(const bin of bins.values()){
      // Share vertex and index buffers. Only the per-instance bounds vary
      // by cell. Reusing the original geometry here would mix their data.
      const geo=occludes?new T.BufferGeometry():geometry
      if(occludes){
        geo.index=geometry.index
        geo.attributes={...geometry.attributes}
        geo.setAttribute('footprint',new T.InstancedBufferAttribute(new Float32Array(bin.length*4),4))
        geo.setAttribute('envelope',new T.InstancedBufferAttribute(new Float32Array(bin.length*3),3))
      }
      const group=new T.InstancedMesh(geo,material,bin.length)
      bin.forEach(([x,y,z,w,h,d,color,angle,bounds],i)=>{
        if(occludes){
          const [cx,cz,width,depth,top,a]=bounds||[x,z,w,d,y+h*.5,angle]
          geo.attributes.footprint.setXYZW(i,cx,cz,Math.cos(a),Math.sin(a))
          geo.attributes.envelope.setXYZ(i,width*.5,depth*.5,top)
        }
        dummy.position.set(x,y,z);dummy.rotation.y=angle;dummy.scale.set(w,h,d)
        dummy.updateMatrix();group.setMatrixAt(i,dummy.matrix);group.setColorAt(i,col.set(color))
      })
      group.computeBoundingSphere()
      group.matrixAutoUpdate=false
      group.userData.range=range
      group.castShadow=occludes&&!material.isMeshBasicMaterial
      group.receiveShadow=!!(material.isMeshLambertMaterial||material.isMeshStandardMaterial||material.isMeshPhongMaterial)
      if(material.userData.pavement||material.transparent)group.layers.set(1)
      if(material.userData.pavement)group.layers.enable(2)
      if(parent.userData.cells)parent.userData.cells.push(group)
      else parent.add(group)
    }
    bins.clear()
  }
  return put
}
