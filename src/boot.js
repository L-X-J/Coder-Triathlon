// Advance only on completed startup tasks, not a timer or a guessed byte count.
const boot=document.getElementById('boot')
const stage=document.getElementById('bootStage')
const pct=document.getElementById('bootPct')
const bar=boot.querySelector('progress')
function step(percent,label){
  stage.textContent=label
  pct.textContent=percent+'%'
  bar.value=percent
}
async function start(){
  step(8,'正在载入杭州路网')
  const picture=new Image()
  picture.src='/story/lake.webp'
  const ready=picture.decode().catch(()=>{})
  await import('./world.js')
  step(42,'正在载入角色和订单')
  await import('./main.js')
  step(86,'正在打开西湖夜景')
  await ready
  step(100,'准备就绪')
  document.getElementById('app').hidden=false
  boot.remove()
}
start().catch(()=>{
  stage.innerHTML='载入失败，请检查网络后<a href="">重新加载</a>'
  bar.hidden=pct.hidden=true
})
