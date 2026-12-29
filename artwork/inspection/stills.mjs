import {open} from './browser.mjs'
import {views} from './views.mjs'
import {mkdir,writeFile} from 'node:fs/promises'
const [folder='checks',port='5292',ids='all',w='1920',format='png']=process.argv.slice(2)
const out='test-results/phase3/'+folder
await mkdir(out,{recursive:true})
const {browser,page}=await open(Number(w),Number(w)*9/16,3)
try{
  await page.route('**/src/renderer.js*',async route=>{
    const r=await route.fetch()
    const source=await r.text()
    const key='weather(camera,s,t,dt,night.value,evening)'
    if(!source.includes(key))throw Error('Camera insertion missing')
    await route.fulfill({response:r,body:source.replace(key,'window.frameCamera?.(camera,x,z,a);'+key)})
  })
  await page.route('**/inspect.html',r=>r.fulfill({contentType:'text/html',body:'<canvas id="city"></canvas>'}))
  await page.goto('http://127.0.0.1:'+port+'/inspect.html')
  console.log(await page.evaluate(async()=>{
    const [{makeView},world,{fresh,rent,updateShift},{newDrive,drive,autopilot},{ensureTraffic}]=await Promise.all(['renderer','world','economy','simulation','flow'].map(m=>import('/src/'+m+'.js')))
    const view=await makeView(city,async()=>{})
    const gl=city.getContext('webgl2')
    if(!view.is3D||view.quality?.value!==3)throw Error('hardware 3D required')
    window.photo=async([label,id,u,minute,weather='晴',cam,absolute,elapsed],format)=>{
      resetSeed()
      const e=world.roads[id],s=fresh({money:9000,living:3000,car:0,mortgage:0,rate:1,level:1,noCar:!!elapsed})
      if(elapsed)rent(s,2,1)
      Object.assign(s,{vehicle:2,weather,minute,camera:cam==='first'?'first':'follow',
        player:{...world.along(e,Math.min(u,e.length-12)),angle:Math.atan2(e.dy,e.dx)}})
      ensureTraffic(s)
      const d=newDrive()
      if(elapsed){
        s.waypoint=11
        autopilot(d,s)
        for(let i=0;i<30*elapsed;i++){
          drive(d,s,world.signalClock(s),1/30)
          updateShift(s,d.seconds,d.metres,d.assisting)
        }
      }
      view.reset();view.resize()
      if(typeof cam==='string'&&cam!=='first')view.orbitAt(world.place(cam))
      window.frameCamera=(camera,x,z,a)=>{
        if(!Array.isArray(cam)&&!absolute)return
        const [f,h,b,l,v,r,fov]=absolute||cam
        const pt=(i,j,k)=>absolute?[i,j,k]:[x+i*Math.cos(a)-k*Math.sin(a),j,z+i*Math.sin(a)+k*Math.cos(a)]
        camera.position.set(...pt(f,h,b))
        camera.lookAt(...pt(l,v,r))
        camera.fov=fov
        camera.updateProjectionMatrix()
      }
      for(let i=0;i<15;i++){
        await new Promise(requestAnimationFrame)
        view.draw(s,12+i/60,false,d)
      }
      return city.toDataURL('image/'+format,.97).split(',')[1]
    }
    return [gl.getParameter(gl.getExtension('WEBGL_debug_renderer_info').UNMASKED_RENDERER_WEBGL),city.width,city.height,!!gl.getExtension('EXT_disjoint_timer_query_webgl2')]
  }))
  for(const n of ids==='all'?views.map((_,i)=>i+1):ids.split(',').map(Number)){
    const start=Date.now()
    const data=await page.evaluate(({desc,format})=>photo(desc,format),{desc:views[n-1],format})
    await writeFile(out+'/'+String(n).padStart(2,'0')+'.'+format,Buffer.from(data,'base64'))
    console.log(n,views[n-1][0],Date.now()-start)
  }
}finally{await browser.close()}
