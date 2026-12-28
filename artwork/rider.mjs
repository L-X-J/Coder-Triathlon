// Offline build: node artwork/rider.mjs <Quaternius base character.glb>
// Quaternius, Universal Base Characters (CC0), Superhero_Male_FullBody.
// The shipped GLB is a posed, clothed static mesh with no animation rig.
import fs from 'node:fs'
import * as T from 'three'
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'
import {GLTFExporter} from 'three/addons/exporters/GLTFExporter.js'

const raw=fs.readFileSync(process.argv[2])
const {scene}=await new GLTFLoader().parseAsync(raw.buffer.slice(raw.byteOffset,raw.byteOffset+raw.byteLength),'')
scene.updateMatrixWorld(true)
const bones=new Map(),meshes=[]
const vec=(x=0,y=0,z=0)=>new T.Vector3(x,y,z)
const world=bone=>bone.getWorldQuaternion(new T.Quaternion())
const point=name=>bones.get(name).node.getWorldPosition(vec())
scene.traverse(node=>{
  if(node.isBone)bones.set(node.name,{node,rest:world(node)})
  if(node.isSkinnedMesh)meshes.push(node)
})
const read=(m,i)=>m.getVertexPosition(i,vec()).applyMatrix4(m.matrixWorld)
const rest=meshes.map(m=>Array.from({length:m.geometry.attributes.position.count},(_,i)=>read(m,i)))
const rotate=(bone,q)=>{
  const {node,rest}=bones.get(bone)
  node.quaternion.copy(world(node.parent).invert().multiply(q).multiply(rest))
  node.updateMatrixWorld(true)
}
const pitch=angle=>new T.Quaternion().setFromAxisAngle(vec(1,0,0),angle)
const restHip=point('pelvis')
rotate('spine_01',pitch(.24))
rotate('spine_03',pitch(.30))
rotate('neck_01',pitch(.18))
rotate('Head',pitch(.095))
for(const s of [1,-1]){
  const side=s>0?'_l':'_r'
  const limb=(name,axis,target)=>rotate(name+side,new T.Quaternion().setFromUnitVectors(axis.normalize(),target.normalize()))
  limb('thigh',vec(0,-1,0),vec(s*.18,-.11,.972))
  limb('calf',vec(0,-.456,-.051),vec(s*.03,-.93,-.36))
  rotate('foot'+side,pitch(0))
  limb('upperarm',vec(s,0,-.03),vec(s*.25,-.89,.39))
  limb('lowerarm',vec(s,0,.03),vec(s*.05,-.04,1))
  const grip=angle=>pitch(angle).multiply(new T.Quaternion().setFromAxisAngle(vec(0,1,0),-s*Math.PI/2))
  rotate('hand'+side,grip(.23))
  for(const finger of ['index','middle','ring','pinky']){
    rotate(finger+'_01'+side,grip(.91))
    rotate(finger+'_02'+side,grip(1.98))
    rotate(finger+'_03'+side,grip(2.72))
  }
}
scene.updateMatrixWorld(true)
const scale=5.55
const local=p=>vec(-.57+(p.z-restHip.z)*scale,4.58+(p.y-restHip.y)*scale,-p.x*scale)
if(process.env.RIDER_FIT)for(const name of ['pelvis','upperarm_l','lowerarm_l','hand_l','middle_02_l','thigh_l','calf_l','foot_l','Head']){
  console.log(name,local(point(name)).toArray().map(z=>z.toFixed(2)))
}
const tones={Jacket:0xffae0c,Pants:0x273750,Cuff:0x132238,
  Boots:0x304259,Gloves:0x1b263a,Hair:0x26222a,Face:0xd88a53,Eyes:0x302834}
function part(mesh,p){
  if(mesh.name==='Eyes')return 'Eyes'
  if(mesh.name==='Eyebrows')return 'Hair'
  const x=Math.abs(p.x),y=p.y,z=p.z
  if(x>.34&&y>1.30){
    if(x>.693)return 'Gloves'
    if(x>.631)return 'Cuff'
    return 'Jacket'
  }
  if(y>1.549){
    if(y>1.745+z*.38||z<-.049&&y>1.609||x>.063&&z<.035&&y>1.671)return 'Hair'
    return 'Face'
  }
  if(y<.14)return 'Boots'
  if(y<.21)return 'Cuff'
  if(y<1.076)return 'Pants'
  return 'Jacket'
}
const group=new T.Group()
group.name='HangzhouCourier'
const output=new Map()
meshes.forEach((mesh,m)=>{
  const shape=mesh.geometry.index.array,base=rest[m]
  const positions=base.map((p,i)=>{
    const original=read(mesh,i)
    // Preserve the original joint weights. Add some ease at the waist,
    // around the jacket sleeves and above the work boots.
    const x=Math.abs(p.x),y=p.y
    if(y>1&&y<1.38&&x<.205){
      const loose=Math.sin((y-1)*Math.PI/.38)
      original.x*=1+.12*loose
      original.z+=p.z*loose*.13
    }
    if(y>.16&&y<.87)original.x+=(p.x-Math.sign(p.x)*.114)*.13
    if(y<.135){
      original.x=Math.sign(original.x)*.219+(original.x-Math.sign(original.x)*.219)*.75
      original.z-=.026*Math.max(0,1-y/.125)
    }
    return local(original)
  })
  const geometry=new T.BufferGeometry()
  geometry.setAttribute('position',new T.Float32BufferAttribute(positions.flatMap(v=>v.toArray()),3))
  geometry.setIndex(Array.from(shape));geometry.computeVertexNormals()
  for(let i=0;i<shape.length;i+=3){
    const ids=shape.slice(i,i+3)
    const p=vec()
    for(const id of ids)p.add(base[id])
    const name=part(mesh,p.multiplyScalar(1/3))
    if(!output.has(name))output.set(name,{ids:new Map(),xyz:[],normal:[],index:[]})
    const section=output.get(name)
    for(const id of ids){
      const key=m*100000+id
      if(!section.ids.has(key)){
        section.ids.set(key,section.ids.size)
        section.xyz.push(...positions[id].toArray())
        section.normal.push(...vec().fromBufferAttribute(geometry.attributes.normal,id).toArray())
      }
      section.index.push(section.ids.get(key))
    }
  }
})
for(const [name,part] of output){
  const geometry=new T.BufferGeometry()
  geometry.setAttribute('position',new T.Float32BufferAttribute(part.xyz,3))
  geometry.setAttribute('normal',new T.Float32BufferAttribute(part.normal,3))
  geometry.setIndex(part.index)
  const mesh=new T.Mesh(geometry,new T.MeshStandardMaterial({color:tones[name]}))
  mesh.name=name
  group.add(mesh)
}
// GLTFExporter reads blobs through FileReader in a browser.
globalThis.FileReader=class{
  async readAsArrayBuffer(blob){
    this.result=await blob.arrayBuffer()
    this.onloadend()
  }
}
const glb=await new GLTFExporter().parseAsync(group,{binary:true})
fs.writeFileSync(new URL('../src/scene/rider.glb',import.meta.url),new Uint8Array(glb))
