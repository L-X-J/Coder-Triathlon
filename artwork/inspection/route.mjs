import {roads,along} from '../../src/world.js'
import {fresh,rent} from '../../src/economy.js'
import {ensureTraffic} from '../../src/flow.js'
import {key} from '../../src/storage.js'

export const routes={
  day:[391,107,540,'晴',30],
  drive:[391,235,537,'晴',30],
  junction:[389,53,540,'晴',11],
  rain:[391,107,1218,'雨',30],
  cab:[391,107,540,'晴',30,'first'],
  lake:[249,52,885,'晴',1],
  fast:[389,56,542,'晴',11,'follow',5],
  dusk:[391,100,1040,'晴',30],
  storm:[391,107,1218,'雨',30,'first']
}
export async function placeDriver(page,route){
  const [id,u,minute,weather,waypoint,camera='follow',rate=1]=routes[route]
  const e=roads[id]
  let seed=732091
  const previous=Math.random
  Math.random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296)
  const s=fresh({money:12000,living:3000,car:0,mortgage:0,noCar:true,rate,level:1})
  rent(s,2,1)
  Object.assign(s,{minute,weather,camera,waypoint,player:{...along(e,u),angle:Math.atan2(e.dy,e.dx)}})
  ensureTraffic(s)
  Math.random=previous
  await page.addInitScript(({key,s})=>localStorage.setItem(key,JSON.stringify(s)),{key,s})
}
export async function resume(page,port){
  await page.goto('http://127.0.0.1:'+port)
  await page.evaluate(()=>document.addEventListener('click',()=>window.enteredAt=performance.now(),{once:true,capture:true}))
  await page.locator('[data-act="resume"]').click()
  await page.waitForFunction(()=>!document.querySelector('#play').hidden&&document.querySelector('#overlay').hidden&&document.querySelector('#city').width>400,null,{timeout:120000})
  await page.waitForTimeout(1550)
  await page.keyboard.press('Space')
}
