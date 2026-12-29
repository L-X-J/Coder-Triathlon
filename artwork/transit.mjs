// node artwork/transit.mjs <source directory>. See public/transit-assets.txt.
import * as T from 'three'
import {join} from 'node:path'
import {fileURLToPath} from 'node:url'
import {readFile} from 'node:fs/promises'
import {createHash} from 'node:crypto'
import {readTevy,encodeGLB} from './tevy.mjs'

const output=fileURLToPath(new URL('../src/scene/garage/transit.glb',import.meta.url))
const scene=new T.Scene()
const layers={paint:1,light_front:3,light_rear:4,tire:5,mirror_glass:6,glass:7,roof_sign:11}
for(const [name,hash] of [
  ['city-bus','b77c1ef7774139f916c35126565b2e91e8d99553b0090bdf01079bf9ed844bae'],
  ['delivery-van','5629d3762a3c91f007bcc592ee362e1ec77788714777a59449748aa0e73327b0'],
  ['city-taxi','b660abd59a7648947f9836695ca18be601d18bb2c74e199c2b74aed4174d9f2c']
]){
  const path=join(process.argv[2],name+'.glb')
  if(createHash('sha256').update(await readFile(path)).digest('hex')!==hash)throw Error('Unexpected input '+path)
  const src=await readTevy(path),indices=[],xyz=[],normals=[],colors=[],surface=[]
  const p=new T.Vector3(),n=new T.Vector3()
  // Keep each static prop one batch. +Z becomes +X and the taxi fits
  // the standard NPC. No bus or van is driven with car-sized collision.
  const length=name==='city-taxi'?.979:1
  const extent=name==='city-bus'?7:3
  const byte=x=>Math.round(255*T.MathUtils.clamp(x,0,1))
  const short=x=>Math.round(32767*T.MathUtils.clamp(x,-1,1))
  src.traverse(m=>{
    if(!m.isMesh)return
    const mat=m.material,part=mat.name.replace(/_body$/,'')
    const {position,normal,uv}=m.geometry.attributes
    const first=xyz.length/3,normalMatrix=new T.Matrix3().getNormalMatrix(m.matrixWorld)
    for(let i=0;i<position.count;i++){
      p.fromBufferAttribute(position,i).applyMatrix4(m.matrixWorld)
      n.fromBufferAttribute(normal,i).applyNormalMatrix(normalMatrix)
      xyz.push(short(length*p.z/extent),short(p.y/extent),short(-p.x/extent))
      normals.push(short(n.z),short(n.y),short(-n.x))
      colors.push(...mat.color.toArray().map(byte))
      const ao=mat.aoMap?.image
      let factor=1
      if(ao&&uv){
        const x=Math.min(ao.width-1,Math.floor(uv.getX(i)*ao.width))
        const y=Math.min(ao.height-1,Math.floor(uv.getY(i)*ao.height))
        factor=.28+.72*ao.data[4*(y*ao.width+x)]/255
      }
      surface.push(byte(mat.roughness),byte(mat.metalness),layers[part]||0,byte(factor))
    }
    for(const index of m.geometry.index.array)indices.push(first+index)
  })
  const geometry=new T.BufferGeometry()
  geometry.setAttribute('position',new T.Int16BufferAttribute(xyz,3,true))
  geometry.setAttribute('normal',new T.Int16BufferAttribute(normals,3,true))
  geometry.setAttribute('color',new T.Uint8BufferAttribute(colors,3,true))
  geometry.setAttribute('surface',new T.Uint8BufferAttribute(surface,4,true))
  geometry.setIndex(indices)
  const body=new T.Mesh(geometry,new T.MeshStandardMaterial({vertexColors:true}))
  body.name=name
  body.scale.setScalar(extent)
  scene.add(body)
}
await encodeGLB(output,scene)
