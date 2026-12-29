import {chromium} from 'playwright'
export async function open(width,height,quality,seed=732091){
  const browser=await chromium.launch({channel:'chrome',headless:true,args:['--enable-gpu','--use-angle=metal','--disable-background-timer-throttling','--disable-renderer-backgrounding']})
  const page=await browser.newPage({viewport:{width,height},deviceScaleFactor:1})
  page.on('pageerror',e=>console.error(e.stack))
  page.on('console',m=>{if(['error','warning'].includes(m.type()))console.error(m.text().slice(0,4000))})
  await page.addInitScript(({quality,seed})=>{
    localStorage.setItem('hz.graphics',String(quality))
    window.resetSeed=(n=seed)=>Math.random=()=>((n=(Math.imul(n,1664525)+1013904223)>>>0)/4294967296)
    resetSeed()
  },{quality,seed})
  return {browser,page}
}
