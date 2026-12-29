// node artwork/vehicles.mjs /path/to/originals
// See public/vehicle-assets.txt for pinned CC0 inputs and filenames.
import * as T from 'three'
import {join} from 'node:path'
import {fileURLToPath} from 'node:url'
import {mkdir} from 'node:fs/promises'
import {readTevy,encodeGLB,webp} from './tevy.mjs'
import {chassis,carAxles,carScale,halfTrack,bikeWheels,bikeScale} from '../src/chassis.js'

const folder=process.argv[2]
if(!folder)throw Error('Pass the local GLB source directory')
const output=fileURLToPath(new URL('../src/scene/garage/',import.meta.url))
await mkdir(output,{recursive:true})
const byte=v=>Math.round(255*T.MathUtils.clamp(v,0,1))
const short=v=>Math.round(32767*T.MathUtils.clamp(v,-1,1))

// Forward +Z in the source, +X in the simulation. Pin both axles, then fit
// only the overhangs to the game's collision rectangle. Keep tyres circular.
function fit(source,bike){
  const wheels=bike?['F','R']:['FL','FR','RL','RR']
  const centers={},pivots={}
  const target=bike?bikeWheels.map(([x])=>x*bikeScale):[carAxles[1]*carScale[0],carAxles[0]*carScale[0]]
  const half=chassis(bike?0:2).half
  const bounds=new T.Box3().setFromObject(source,true)
  for(const key of wheels){
    const center=source.getObjectByName('wheel_'+key).getWorldPosition(new T.Vector3())
    centers[key]=center
    pivots[key]=new T.Vector3(target[Number(key[0]==='R')],center.y,bike?0:(key[1]==='L'?-1:1)*halfTrack*carScale[2])
  }
  const front=centers[wheels[0]].z,rear=centers[wheels.at(-1)].z
  const scaleZ=bike?1:halfTrack*carScale[2]/centers.FL.x
  function forward(z){
    if(z>front)return T.MathUtils.mapLinear(z,front,bounds.max.z,target[0],half-.01)
    if(z<rear)return T.MathUtils.mapLinear(z,bounds.min.z,rear,-half+.01,target[1])
    return T.MathUtils.mapLinear(z,rear,front,target[1],target[0])
  }
  return {pivots,centers,forward,scaleZ}
}

// Bake the atlas AO to the mesh while UVs are still in their source atlas.
// At runtime the only changing surface factors are paint and the lamps.
function occlusion(map,u,v){
  if(!map)return 1
  const {data,width,height}=map.image
  const ix=Math.min(width-1,Math.floor(u*width)),iy=Math.min(height-1,Math.floor(v*height))
  return .36+.64*data[4*(ix+iy*width)]/255
}
const kinds={paint:1,projector:2,light_front:3,lamp:3,light_rear:4,red:4,tire:5,
  mirror_glass:6,mirror:6,glass:7,lens:8,lens_red:9,'delivery-scooter_body0':10}

async function convert(name,lod){
  const file=name+lod
  const source=await readTevy(join(folder,file+'.glb'))
  const bike=name==='delivery-scooter'
  const {pivots,centers,forward,scaleZ}=fit(source,bike)
  const batches=new Map()
  const p=new T.Vector3(),n=new T.Vector3()
  source.traverse(m=>{
    if(!m.isMesh||m.name.startsWith('kickstand'))return
    const material=m.material,key=material.name.replace(/_body$/,'')
    const kind=kinds[key]||0
    let wheel=null,caliper=m.name.match(/^caliper_(F[RL])$/)?.[1]
    for(let part=m;part;part=part.parent)if(/^wheel_[FR][RL]?$/.test(part.name))wheel=part.name.slice(6)
    const pivot=wheel||caliper
    const group=lod?'body':m.name.startsWith('exhaust')?'exhaust':wheel?'wheel_'+wheel:caliper?'brake_'+caliper:kind>=7&&kind<=9?'glass':'body'
    if(!batches.has(group))batches.set(group,{origin:pivot&&!lod?pivots[pivot]:new T.Vector3(),positions:[],normals:[],colors:[],surface:[],uv:[],indices:[]})
    const b=batches.get(group)
    const {position,normal,uv}=m.geometry.attributes,start=b.positions.length/3
    const normalMatrix=new T.Matrix3().getNormalMatrix(m.matrixWorld)
    const color=key==='caliper'?new T.Color(0xa33727):material.color
    for(let i=0;i<position.count;i++){
      p.fromBufferAttribute(position,i).applyMatrix4(m.matrixWorld)
      n.fromBufferAttribute(normal,i).applyNormalMatrix(normalMatrix)
      if(pivot){
        p.sub(centers[pivot])
        p.set(p.z,p.y,-p.x).add(pivots[pivot])
      }else p.set(forward(p.z),p.y,-p.x*scaleZ)
      p.sub(b.origin)
      b.positions.push(short(p.x/3),short(p.y/3),short(p.z/3))
      b.normals.push(short(n.z),short(n.y),short(-n.x))
      const u=uv?.getX(i)||0,v=uv?.getY(i)||0
      const ao=occlusion(material.aoMap,u,v)
      b.colors.push(byte(color.r),byte(color.g),byte(color.b))
      b.surface.push(byte(material.roughness),byte(material.metalness),kind,byte(ao))
      if(!lod&&(bike||wheel))b.uv.push(Math.round(u*65535),Math.round(v*65535))
    }
    for(const index of m.geometry.index.array)b.indices.push(start+index)
    if(kind===5&&name==='sedan'&&!lod&&wheel==='FL')webp(join(output,'tyre.webp'),material.normalMap,96)
    if(bike&&m.name==='body'){
      webp(join(output,'courier.webp'),material.map,92,1024)
      webp(join(output,'courier-normal.webp'),material.normalMap,93,1024)
      webp(join(output,'courier-rough.webp'),material.roughnessMap,88,512)
    }
  })
  const scene=new T.Scene(),surface=new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide})
  for(const [part,b] of batches){
    const g=new T.BufferGeometry()
    g.setAttribute('position',new T.Int16BufferAttribute(b.positions,3,true))
    g.setAttribute('normal',new T.Int16BufferAttribute(b.normals,3,true))
    g.setAttribute('color',new T.Uint8BufferAttribute(b.colors,3,true))
    g.setAttribute('surface',new T.Uint8BufferAttribute(b.surface,4,true))
    if(b.uv.length)g.setAttribute('uv',new T.Uint16BufferAttribute(b.uv,2,true))
    g.setIndex(b.indices)
    const mesh=new T.Mesh(g,surface)
    mesh.name=part
    mesh.position.copy(b.origin)
    mesh.scale.setScalar(3)
    scene.add(mesh)
  }
  const destination=join(output,file+'.glb')
  await encodeGLB(destination,scene)
  console.log(destination,[...batches.values()].reduce((n,b)=>n+b.indices.length/3,0),'triangles')
}
for(const name of ['sedan','hatchback','suv'])for(const lod of [0,2])await convert(name,lod)
await convert('delivery-scooter',0)
