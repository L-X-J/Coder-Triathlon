// Build-time only. Browser CSP need not allow WebAssembly, workers or blob
// URLs. Decode geometry and texture atlases from local, licensed GLB files.
import {readFile,writeFile} from 'node:fs/promises'
import {createRequire} from 'node:module'
import {compileFunction} from 'node:vm'
import {dirname} from 'node:path'
import {execFileSync} from 'node:child_process'
import {DataTexture} from 'three'
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'
import {GLTFExporter} from 'three/addons/exporters/GLTFExporter.js'
import {MeshoptDecoder} from 'three/addons/libs/meshopt_decoder.module.js'

// The Basis distribution bundled with Three is a classic script. Compile
// that pinned dependency only. The GLB is always treated as binary data.
const require=createRequire(import.meta.url)
const lib=require.resolve('three/addons/libs/basis/basis_transcoder.js')
const init=compileFunction(await readFile(lib,'utf8')+'\nreturn BASIS',['require','__dirname'])
const basis=await init(require,dirname(lib))({wasmBinary:await readFile(lib.replace(/\.js$/,'.wasm'))})
basis.initializeBasis()
function decode(data){
  const file=new basis.KTX2File(new Uint8Array(data))
  try{
    if(!file.isValid()||!file.startTranscoding())throw Error('Invalid KTX2')
    const rgba=new Uint8Array(file.getImageTranscodedSizeInBytes(0,0,0,13))
    if(!file.transcodeImage(rgba,0,0,0,13,0,-1,-1))throw Error('KTX2 to RGBA failed')
    return new DataTexture(rgba,file.getWidth(),file.getHeight())
  }finally{file.close();file.delete()}
}

export async function readTevy(path,animated=false){
  const data=await readFile(path)
  const loader=new GLTFLoader().setMeshoptDecoder(MeshoptDecoder)
  loader.register(parser=>({
    name:'KHR_texture_basisu',
    async loadTexture(id){
      const {source}=parser.json.textures[id].extensions.KHR_texture_basisu
      const image=parser.json.images[source]
      const texture=decode(await parser.getDependency('bufferView',image.bufferView))
      texture.name=image.name
      return texture
    }
  }))
  const {scene,animations}=await loader.parseAsync(data.buffer.slice(data.byteOffset,data.byteOffset+data.byteLength),'')
  if(animated)scene.animations=animations
  scene.updateMatrixWorld()
  return scene
}

// Export merged geometry and material factors. Store shared maps separately.
export async function encodeGLB(path,scene,animations=[]){
  globalThis.FileReader??=class{
    async readAsArrayBuffer(blob){
      this.result=await blob.arrayBuffer()
      this.onloadend()
    }
  }
  const glb=await new GLTFExporter().parseAsync(scene,{binary:true,trs:true,animations})
  await writeFile(path,new Uint8Array(glb))
}

export function webp(path,texture,quality=90,size){
  const {width,height,data}=texture.image
  execFileSync('ffmpeg',['-y','-loglevel','error','-f','rawvideo','-pix_fmt','rgba','-s',width+'x'+height,
    '-i','pipe:0',...(size?['-vf','scale='+size+':-1']:[]),'-frames:v','1','-c:v','libwebp','-q:v',String(quality),String(path)],{input:data})
}
