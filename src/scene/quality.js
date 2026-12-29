// Graphics preferences belong to this device. They never change a save or
// the simulation tick, and still work for a session without localStorage.
export const tiers=[
  {pixels:920000,scale:1,range:.52,shadows:[768],cube:0,mirror:0},
  {pixels:1550000,scale:1.1,range:.74,shadows:[1536],cube:96,mirror:480},
  {pixels:2700000,scale:1.28,range:1,shadows:[2048,1536],cube:192,mirror:832},
  {pixels:8600000,scale:1.6,range:1.36,shadows:[4096,3072],cube:384,mirror:1600}
]
export const qualityNames=['低','中','高','极致']
const key='hz.graphics'
export function preferences(cpu){
  let level=innerWidth<920?1:2
  try{
    const saved=localStorage.getItem(key)
    if(/^[0-3]$/.test(saved))level=Number(saved)
  }catch{}
  const quality={value:cpu?0:level}
  return {quality,set(index){
    if(cpu||!Number.isInteger(index)||!tiers[index]||index===quality.value)return false
    quality.value=index
    try{localStorage.setItem(key,String(index))}catch{}
    return true
  }}
}

// Keep only active neighbourhoods in the scene graph. Otherwise even invisible
// batches take part in each matrix update, including the six probe views.
export function districts(scene){
  const {cells,quality,software}=scene.userData
  let x=Infinity,y=Infinity,previous,wasTour
  return (anchor,tour)=>{
    const index=quality.value
    if(previous===index&&wasTour===tour&&(anchor.x-x)**2+(anchor.y-y)**2<24*24)return
    previous=index;wasTour=tour;x=anchor.x;y=anchor.y
    for(const cell of cells){
      const {center,radius}=cell.boundingSphere
      const range=cell.userData.range*tiers[index].range+Math.min(radius,software?280:460)+(tour?270:20)
      const active=(center.x-x)**2+(center.z-y)**2<range*range
      if(active&&!cell.parent)scene.add(cell)
      else if(!active&&cell.parent)scene.remove(cell)
    }
  }
}
