// Opt-in instrumentation in an isolated Vite production build. Never imported
// by the game's entry. Fixed tests override only the pixel count, never a tier.
import {build,preview} from 'vite'
import {resolve} from 'node:path'
const [mode='current',p='5294']=process.argv.slice(2)
const root=mode==='original'?resolve('test-results/phase3/original'):process.cwd()
const outDir=resolve('test-results/phase3',mode+'-build')
function insert(code,match,replacement){
  if(!code.includes(match))throw Error('Missing inspection anchor '+match)
  return code.replace(match,replacement)
}
await build({root,logLevel:'warn',build:{outDir},plugins:[{
  name:'inspection',enforce:'pre',
  transform(code,file){
    if(file.endsWith('/src/renderer.js')){
      code=insert(code,'renderer.setPixelRatio(scale)','if(window.measure.fixed)scale=1;renderer.setPixelRatio(scale)')
      code=insert(code,'if(t>last&&','if(!window.measure.fixed&&t>last&&')
      code=insert(code,'  const scene=new T.Scene()', '  const scene=new T.Scene();window.measure.install(renderer,scene)')
      return insert(code,'return {draw,resize,orbitAt,','return {draw:window.measure.wrap(draw),resize,orbitAt,')
    }
    if(file.endsWith('/src/main.js')){
      code=insert(code,'function loop(now){','function loop(now){window.measure.cpuStart=performance.now()')
      code=insert(code,'view.draw(sceneState,clock,false,d)','view.draw(sceneState,clock,false,d)\n    window.measure.complete(s,d)')
      return insert(code,'  if(now-lastSave>3000){save();lastSave=now}', '  if(now-lastSave>3000){save();lastSave=now}\n  window.measure.complete(s,d)')
    }
  }
}]})
const server=await preview({root,build:{outDir},preview:{host:'127.0.0.1',port:Number(p),strictPort:true}})
server.printUrls()
