import {open} from './browser.mjs'
import {placeDriver,resume} from './route.mjs'
import {meter} from './meter.mjs'
import {mkdir,writeFile} from 'node:fs/promises'
const [path='perf',port='5294',seconds='61',...runs]=process.argv.slice(2)
const folder='test-results/phase3/'+path
await mkdir(folder,{recursive:true})
for(const run of runs){
  const [route,q,h,mode]=run.split('-')
  const {browser,page}=await open(h*16/9,+h,+q)
  try{
    const interval=Number(process.env.GPU_INTERVAL||4)
    if(!Number.isInteger(interval)||interval<1)throw Error('Invalid GPU query interval')
    await page.addInitScript(meter,{fixed:mode==='fixed',interval})
    if(route==='tour'){
      await page.goto('http://127.0.0.1:'+port)
      await page.evaluate(()=>document.addEventListener('click',()=>window.enteredAt=performance.now(),{once:true,capture:true}))
      await page.locator('[data-act="preview"]').click()
      await page.waitForSelector('#tour:visible',{timeout:120000})
      await page.waitForTimeout(1550)
    }else{
      await placeDriver(page,route)
      await resume(page,port)
    }
    await page.evaluate(()=>measure.begin())
    await page.waitForFunction(ms=>measure.elapsed>ms,Number(seconds)*1000,{timeout:120000+seconds*1000})
    const data=await page.evaluate(()=>measure.result())
    data.browser=browser.version()
    await writeFile(folder+'/'+run+'.json',JSON.stringify(data))
    console.log(new Date().toISOString(),run,data.timeline,data.samples.length,'frames',data.travel.toFixed(1),'m',data.samples.find(s=>s.gpu)?.gpu,'ms GPU',data.auto,data.crashes)
    await page.screenshot({path:folder+'/'+run+'.jpg',quality:85})
  }catch(e){console.error(run,e)}
  finally{await browser.close()}
}
