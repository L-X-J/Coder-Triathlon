// Record the actual production canvas and the game's existing local radio.
// No capture-page shaders, time control or out-of-game camera paths.
import {open} from './browser.mjs'
import {placeDriver,resume,routes} from './route.mjs'
import {mkdir,open as create,writeFile} from 'node:fs/promises'
import {execFileSync} from 'node:child_process'
import {key} from '../../src/storage.js'

const [port='5296',...selected]=process.argv.slice(2)
const dir='test-results/phase3'
const out=dir+'/delivery/videos'
await mkdir(out,{recursive:true})
const shots={
  day:{route:[389,53,542,'晴',11],seconds:130,cockpit:73},
  dusk:{route:[468,61,1027,'晴',1],seconds:36},
  rain:{route:[391,107,1218,'雨',30],seconds:39,cockpit:15}
}
for(const name of selected.length?selected:Object.keys(shots)){
  const {route,seconds,cockpit}=shots[name]
  const {browser,page}=await open(1200,675,3)
  let file
  try{
    routes.film=route
    await placeDriver(page,'film')
    await resume(page,port)
    const base=dir+'/'+name+'-capture'
    file=await create(base,'w')
    await page.exposeFunction('receivePart',async b64=>file.writeFile(Buffer.from(b64,'base64')))
    const result=await page.evaluate(async({seconds,cockpit,key})=>{
      const canvas=document.getElementById('city')
      if(canvas.width!==1920||canvas.height!==1080)throw Error('Unexpected drawing buffer')
      const stream=canvas.captureStream(30)
      const radio=document.getElementById('radio-track')
      if(!radio.paused)for(const t of radio.captureStream().getAudioTracks())stream.addTrack(t)
      const audio=!!stream.getAudioTracks().length
      const formats=['video/mp4;codecs=avc1.640028'+(audio?',mp4a.40.2':''),
        'video/webm;codecs=vp9'+(audio?',opus':'')].filter(f=>MediaRecorder.isTypeSupported(f))
      const track=[]
      const start=performance.now()
      function log(){
        const s=JSON.parse(localStorage.getItem(key))
        const {edge,x,y}=s.player
        track.push({t:(performance.now()-start)/1000,edge,x,y,minute:s.minute,camera:s.camera,crashes:s.crashes,weather:s.weather})
      }
      const timer=setInterval(log,3000)
      log()
      const recorder=new MediaRecorder(stream,{mimeType:formats[0],videoBitsPerSecond:18000000,audioBitsPerSecond:160000})
      let chain=Promise.resolve(),parts=0
      recorder.ondataavailable=({data})=>{
        if(!data.size)return
        chain=chain.then(async()=>{
          const value=await new Promise((ok,fail)=>{
            const file=new FileReader()
            // MediaRecorder may include a comma in the audio/video codec list.
            file.onload=()=>ok(file.result.slice(file.result.lastIndexOf(',')+1))
            file.onerror=()=>fail(file.error)
            file.readAsDataURL(data)
          })
          if(Math.abs(value.length*3/4-data.size)>2)throw Error('Incomplete browser capture')
          await window.receivePart(value)
          parts++
        })
      }
      await new Promise((ok,fail)=>{
        recorder.onstop=ok
        recorder.onerror=e=>fail(e.error)
        recorder.start(1000)
        if(cockpit)setTimeout(()=>{
          for(const kind of ['keydown','keyup'])window.dispatchEvent(new KeyboardEvent(kind,{code:'KeyC',key:'c'}))
        },cockpit*1000)
        setTimeout(()=>recorder.stop(),seconds*1000)
      })
      clearInterval(timer);log()
      await chain
      stream.getTracks().forEach(t=>t.stop())
      return {audio,parts,mime:recorder.mimeType,track}
    },{seconds,cockpit,key})
    await file.close();file=null
    const target=out+'/'+name+'.mp4'
    const codec=result.mime.startsWith('video/mp4')?['-c','copy']:['-c:v','libx264','-crf','17','-preset','veryfast','-c:a','aac','-b:a','160k']
    execFileSync('ffmpeg',['-y','-hide_banner','-loglevel','error','-i',base,...codec,'-movflags','+faststart',target])
    const probe=JSON.parse(execFileSync('ffprobe',['-v','error','-show_entries','stream=codec_name,width,height,avg_frame_rate,duration,nb_frames:format=duration,size','-of','json',target]))
    const meta={route,seconds,cockpit,quality:3,viewport:[1200,675],dpr:1,browser:browser.version(),...result,probe}
    await writeFile(out+'/'+name+'.json',JSON.stringify(meta,null,2))
    console.log(name,result.mime,probe,result.track.at(-1))
    const video=probe.streams.find(s=>s.width)
    if(!video||video.duration<seconds-1||video.width!==1920||video.height!==1080)throw Error('Incomplete recording')
  }finally{
    await file?.close()
    await browser.close()
  }
}
