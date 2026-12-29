import * as T from 'three'
import {noise} from './surfaces.js'
import {TAU} from './shapes.js'

// A small fleet travels continuously on open-water loops. Use a separate
// layer for foam so the planar reflection captures boats but never foam.
export function cruises(scene,wet,boat){
  const routes=[
    [4230,7885,118,1.41,1.92],[3930,7950,147,4.64,2.27],
    [4505,5650,112,4.43,1.73],[4520,6130,293,3.52,1.82],
    [3470,6910,251,2.17,1.93],[4660,6880,298,1.21,2.31],
    [4110,6730,179,4.15,1.89],[4580,7640,154,2.81,2.17]
  ].filter(([x,z,r])=>{
    for(let i=0;i<96;i++){
      const a=TAU*i/96
      for(const d of [r-16,r,r+16])if(!wet(x+d*Math.cos(a),z+d*Math.sin(a)))return false
    }
    return true
  })
  if(!routes.length)return
  const hulls=new T.InstancedMesh(boat.geometry,boat.material,routes.length)
  hulls.castShadow=hulls.receiveShadow=true
  const material=new T.MeshBasicMaterial({transparent:true,depthWrite:false,color:0xc6e1d4,side:T.DoubleSide})
  material.onBeforeCompile=shader=>{
    Object.assign(shader.uniforms,{waveTime:scene.userData.season,night:scene.userData.night,foam:{value:noise}})
    const varying='varying vec2 offsetHull;\n'
    shader.vertexShader=varying+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\noffsetHull=position.xz;')
    shader.fragmentShader=varying+'uniform float waveTime,night; uniform sampler2D foam;\n'+shader.fragmentShader
      .replace('#include <color_fragment>',`
        #include <color_fragment>
        vec2 p=offsetHull;
        float run=max(0.,6.-p.x);
        float foamCells=texture2D(foam,p*vec2(.013,.023)+vec2(.022,-.001)*waveTime).r;
        float surge=texture2D(foam,p*.004+vec2(waveTime*.006,.0)).r;
        float v=abs(p.y-.0026*run*run);
        float crest=v-.222*run-(surge-.5)*.53;
        float side=exp(-abs(crest)*2.);
        float wash=(1.-smoothstep(0.,1.9+run*.13,v))*smoothstep(10.,17.,run);
        float curl=pow(.5+.5*sin(crest*5.4+surge*1.18-waveTime*2.24),3.);
        float wake=(side*.44+.25*wash+.19*curl*exp(-abs(crest)*.62));
        diffuseColor.a=wake*smoothstep(.0,4.,run)*(1.-smoothstep(11.,42.,run))*(.35+.95*foamCells);
        diffuseColor.rgb*=1.-.94*night;
      `)
  }
  const strip=new T.PlaneGeometry(46,40).rotateX(-Math.PI/2).translate(-14,0,0)
  const foam=new T.InstancedMesh(strip,material,routes.length)
  foam.layers.set(1)
  scene.add(hulls,foam)
  const obj=new T.Object3D()
  const refresh=scene.userData.updateTrees
  scene.userData.updateTrees=camera=>{
    refresh?.(camera)
    const t=scene.userData.season.value
    hulls.visible=foam.visible=camera.position.x<7430&&camera.position.z>2800&&camera.position.z<10800
    if(!hulls.visible)return
    routes.forEach(([x,z,r,start,speed],i)=>{
      const a=start+t*speed/r
      obj.position.set(x+r*Math.cos(a),-.924,z+r*Math.sin(a))
      obj.rotation.set(0,-a-Math.PI/2,0,'YXZ')
      obj.updateMatrix()
      foam.setMatrixAt(i,obj.matrix)
      obj.position.y=-.71+.034*Math.sin(t*1.43+i)
      obj.rotation.x=Math.sin(1.22*t+i)*.016
      obj.rotation.z=Math.sin(t*.93-i)*.005
      obj.updateMatrix()
      hulls.setMatrixAt(i,obj.matrix)
    })
    for(const m of [hulls,foam]){
      m.instanceMatrix.needsUpdate=true
      m.computeBoundingSphere()
    }
  }
  return (x,z)=>routes.some(([u,v,r])=>Math.abs(Math.hypot(u-x,v-z)-r)<28)
}
