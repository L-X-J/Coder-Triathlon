// HTML audio also plays on mobile browsers where an AudioContext is suspended.
const tracks={home:'/score/home.mp3',pass:'/score/pass.mp3',market:'/score/market.mp3',city:'/lake-radio.mp3'}
let score='home',ramp=0
const music=new Audio(tracks[score])
music.hidden=true
music.id='radio-track'
document.body.append(music)
music.loop=true
music.preload='auto'
let context,master,started=false
const cues={message:[83,90,86],tap:[76,81],arrive:[74,81],paid:[72,76,79,84],fine:[56,51,45],whistle:[96,98,100,100,96],accept:[67,72,79],alert:[84,79,84]}
export let enabled=true,volume=65
try{
  enabled=localStorage.getItem('hz.audio')!=='off'
  const stored=Number(localStorage.getItem('hz.volume')??65)
  if(stored>=0&&stored<=100)volume=stored
}catch{}
export function setVolume(v){
  volume=Math.min(100,Math.max(0,Number(v)||0))
  cancelAnimationFrame(ramp)
  music.muted=volume===0
  music.volume=volume/100
  if(master)master.gain.value=volume/230
  try{localStorage.setItem('hz.volume',String(volume))}catch{}
}
music.muted=volume===0
music.volume=volume/100
// Keep the unlocked element across chapter changes for mobile Safari.
export function setScore(next){
  if(next===score||!tracks[next])return
  score=next
  cancelAnimationFrame(ramp)
  music.src=tracks[next]
  music.volume=volume/100
  if(!started||!enabled||document.hidden)return
  const begin=performance.now()
  function fade(now){
    const gain=Math.min(1,Math.max(0,(now-begin)/480))
    music.volume=gain*volume/100
    if(gain<1)ramp=requestAnimationFrame(fade)
  }
  fade(begin)
  startAudio()
}
export function startAudio(){
  if(!enabled||document.hidden)return
  started=true
  if(music.paused)music.play().catch(()=>{ /* retry on next gesture */ })
  const AudioEngine=window.AudioContext||window.webkitAudioContext
  if(!AudioEngine)return
  if(!context){
    context=new AudioEngine()
    master=context.createGain()
    master.gain.value=volume/230
    master.connect(context.destination)
  }
  if(context.state!=='running')context.resume().catch(()=>{})
}
export function sound(name='tap'){
  if(!enabled||!context||!volume||document.hidden)return
  if(name==='impact'){
    const length=Math.ceil(context.sampleRate*.27)
    const noise=context.createBuffer(1,length,context.sampleRate)
    const data=noise.getChannelData(0)
    for(let i=0;i<length;i++)data[i]=(Math.random()*2-1)*Math.exp(-i/length*6)
    const source=context.createBufferSource(),filter=context.createBiquadFilter()
    source.buffer=noise
    filter.type='lowpass'
    filter.frequency.setValueAtTime(1850,context.currentTime)
    filter.frequency.exponentialRampToValueAtTime(96,context.currentTime+.19)
    source.connect(filter);filter.connect(master);source.start()
    return
  }
  cues[name].forEach((pitch,i)=>{
    const source=context.createOscillator(),envelope=context.createGain()
    const at=context.currentTime+i*.075
    source.frequency.value=440*2**((pitch-69)/12)
    source.type='triangle'
    envelope.gain.setValueAtTime(.0001,at)
    envelope.gain.exponentialRampToValueAtTime(.19,at+.009)
    envelope.gain.exponentialRampToValueAtTime(.0001,at+.24)
    source.connect(envelope);envelope.connect(master)
    source.start(at);source.stop(at+.26)
  })
}
function silence(){
  music.pause()
  context?.suspend().catch(()=>{})
}
export function toggle(){
  if(enabled&&(!started||music.paused||!volume))startAudio()
  else enabled=!enabled
  try{localStorage.setItem('hz.audio',enabled?'on':'off')}catch{}
  if(enabled){
    if(!volume)setVolume(65)
    startAudio()
  }else silence()
  update()
}
export const playing=()=>enabled&&!music.paused&&volume>0
function update(){document.dispatchEvent(new Event('radio'))}
for(const event of ['playing','pause','error'])music.addEventListener(event,update)
for(const event of ['pointerdown','touchend','keydown']){
  document.addEventListener(event,e=>{
    if(!e.target.closest?.('[data-act="audio"],[data-act="score"]')&&(!started||music.paused))startAudio()
  },{passive:true})
}
document.addEventListener('visibilitychange',()=>{if(document.hidden)silence();else if(started)startAudio()})
