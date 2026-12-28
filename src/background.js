// Browser timers may be throttled to one callback per minute, or frozen
// entirely. Charge elapsed time once, only while this same page is open.
export function watchPage({active,detach,save,advance,resume}){
  let since=null,timer=null,leaving=false
  function clear(){
    clearInterval(timer)
    timer=null
    since=null
  }
  function tick(){
    if(since===null)return
    const now=Date.now()
    const seconds=Math.max(0,(now-since)/1000)
    since=now
    if(active()&&seconds>0)advance(seconds)
    if(!active())clear()
  }
  function change(){
    if(leaving)return
    if(document.hidden){
      detach()
      if(since!==null)return
      save()
      if(active()){
        since=Date.now()
        timer=setInterval(tick,1000)
      }
    }else{
      tick()
      clear()
      resume()
    }
  }
  document.addEventListener('visibilitychange',change)
  addEventListener('blur',detach)
  addEventListener('pagehide',()=>{
    leaving=true
    tick()
    clear()
    save()
  })
  addEventListener('pageshow',()=>{
    if(!leaving)return
    leaving=false
    change()
  })
}
