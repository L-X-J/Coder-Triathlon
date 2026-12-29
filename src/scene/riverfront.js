import {water} from '../world.js'
import {batch,randomSource,unitBox} from './shapes.js'
import * as T from 'three'

// Two-level viewing platform along the Qiantang flood wall. The plaza axis
// points between the opera house and the sphere. Keep the simulated road
// deck at grade, reserving an uninterrupted strip at the end of Jiefang Rd.
export function riverfront(scene,busy,tree){
  const river=water.find(([ring])=>ring.some(([x,z])=>x===10657&&z===7583))
  if(!river)return
  const coast=river[0],index=coast.findIndex(([x,z])=>x===10657&&z===7583)
  const granite=batch(scene,unitBox,new T.MeshLambertMaterial(),540,1460,true)
  const windows=batch(scene,unitBox,new T.MeshStandardMaterial({metalness:.31,roughness:.25}),510,1330,true)
  const lights=new T.MeshBasicMaterial({color:0xf5b865})
  lights.onBeforeCompile=shader=>{
    shader.uniforms.dusk=scene.userData.night
    shader.fragmentShader='uniform float dusk;\n'+shader.fragmentShader.replace('#include <color_fragment>',
      '#include <color_fragment>\ndiffuseColor.rgb*=.33+1.71*dusk;')
  }
  const putLight=batch(scene,unitBox,lights,510,1340)
  const rng=randomSource(10042)
  for(let j=index-1;j<=index+1;j++){
    const [x,z]=coast[j],[u,v]=coast[j+1],length=Math.hypot(u-x,v-z)
    const dx=(u-x)/length,dz=(v-z)/length,a=-Math.atan2(dz,dx)
    const point=(t,r)=>[x+dx*t-dz*r,z+dz*t+dx*r]
    function add(t,r,y,w,h,d,color,put=granite){
      const [cx,cz]=point(t,r)
      put(cx,y,cz,w,h,d,color,a)
    }
    const n=Math.round(length/13),bay=length/n
    for(let i=0;i<n;i++){
      const t=(i+.5)*bay,main=j===index&&Math.abs(t-354)<160
      if(!busy(...point(t,-8))){
        add(t,-5,-.95,bay+.22,1.96,12,0x8b8b82)
        add(t,.96,.03,bay+.06,.32,.38,0xded8c7)
        add(t,-5,-.02,bay,.21,3,0xb89876)
      }
      // Alternating shrub beds and tree rows frame the river walk.
      for(const r of [-17,-35,-58,-84,-118,-153]){
        const [cx,cz]=point(t,r)
        if(busy(cx,cz)||main&&(r> -81||Math.abs(t-354)<40))continue
        if(r> -59)add(t,r,-.8,bay+.17,1.24,17,i%9?0x5a7545:0xb2aba0)
        if(i%8!==0&&rng()<.67)tree(cx+rng()*5,cz+rng()*5,7+7*rng(),i%7===1?1:0,r> -59?-.25:-1.43)
      }
      if(!main)continue
      add(t,37,2.76,bay+.08,6.2,66,0x626969,windows)
      add(t,73,4.5,bay+.12,5.9,1.1,0x345260,windows)
      add(t,76,1.06,bay+.14,1.12,8,0xbdbba9)
      add(t,5,7.43,bay+.1,1.19,150,0xd3d2c5)
      add(t,80,7.64,bay+.09,.47,.59,0xfff1c5,putLight)
      add(t,78,8.59,bay+.08,.12,.19,0x839091)
      add(t,78,9.13,bay+.08,.18,.21,0x979d94)
      for(let m=-1;m<=1;m++){
        add(t+bay*m/3,78,8.54,.19,1.23,.18,0x8b8f8e)
        add(t+bay*m/3,73.62,4.39,.19,5.71,.31,0xa8b4b5)
      }
      add(t,74,-.52,1.7,5.4,2,0x646769)
      add(t,63,8.09,bay,.14,1,0x8c8678)
      if(Math.abs(t-354)>33){
        for(const r of [-43,-21,24,42]){
          if(i%6===0)continue
          add(t,r,8.31,bay-.54,.64,10,0x888b7e)
          add(t,r,8.67,bay-.97,.34,9,0x68854b)
          if(i%4!==1)tree(...point(t,r),6+rng()*4,0,8.8)
        }
        if(i%2===0){
          add(t,55,10.5,.37,5,.38,0x5a6670)
          add(t,55,13,6.53,.56,4.1,0xe5daba)
        }
      }
      for(let k=0;k<15;k++)add(t,-71-k*1.8,7.74-k*.54,bay+.02,.56,1.85,0xb8b4a8)
    }
  }
  for(const part of [granite,windows,putLight])part.finish()
}
