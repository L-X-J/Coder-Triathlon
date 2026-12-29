import * as T from 'three'
import {tiers} from './quality.js'

// The mirror sees opaque street objects (0). Road and water, decals, rain
// and the cockpit (1) never sample themselves. Only the cube sees asphalt (2).
export function reflections(scene,camera,renderer){
  const data=scene.userData
  const reflection={value:null},projector={value:new T.Matrix4()},plane={value:-100}
  Object.assign(data,{reflection,projector,plane})
  camera.layers.enable(1)
  if(data.software)return ()=>{}
  const mirror=new T.PerspectiveCamera(),look=new T.Vector3()
  const config={type:renderer.extensions.has('EXT_color_buffer_float')?T.HalfFloatType:T.UnsignedByteType,
    generateMipmaps:true,minFilter:T.LinearMipmapLinearFilter}
  const target=new T.WebGLRenderTarget(1,1,config)
  const cube=new T.WebGLCubeRenderTarget(1,config)
  const probe=new T.CubeCamera(.24,265,cube)
  probe.layers.enable(2)
  probe.coordinateSystem=renderer.coordinateSystem
  probe.updateCoordinateSystem()
  const last=new T.Vector3(1e5,0,1e5),origin=new T.Vector3()
  let updated=-1,face=0,skyState=-1,mirrorTime=-1
  function capture(tier,character,t,tour){
    const resolution=tiers[tier].cube
    const state=data.night.value+2*data.rainLevel.value
    // In landmark view the saved vehicle can be kilometres away. Keep
    // the probe on the viewing side of the building, above the street.
    if(tour){
      const focus=data.sightLine.value
      origin.set(focus.x,focus.y,focus.z).lerp(camera.position,.63)
    }else{
      origin.copy(character.position)
      origin.y=1.28
    }
    const fresh=!data.probeWeight.value||cube.width!==resolution||t<updated||
      Math.abs(state-skyState)>.14||last.distanceToSquared(origin)>20**2
    if(!resolution){data.probeWeight.value=0;return}
    if(!fresh&&t>=updated&&t-updated<[0,.115,.047,.014][tier])return
    if(fresh)cube.setSize(resolution,resolution)
    updated=t
    const savedPlane=plane.value,visible=character.visible
    plane.value=-100
    data.probeWeight.value=0
    data.localProbe.value=null
    character.visible=false
    try{
      // Refresh all six faces on relocation. Otherwise amortize the cost
      // across frames and build the mip chain once per complete cycle.
      if(fresh||face===0){
        skyState=state
        last.copy(origin)
        probe.position.copy(last)
        probe.updateMatrixWorld()
      }
      if(fresh){
        probe.update(renderer,scene)
        face=0
      }else{
        cube.texture.generateMipmaps=face===5
        renderer.setRenderTarget(cube,face)
        renderer.render(scene,probe.children[face])
        face=(face+1)%6
      }
    }finally{
      cube.texture.generateMipmaps=true
      character.visible=visible
      data.localProbe.value=cube.texture
      data.probeWeight.value=.93
      plane.value=savedPlane
    }
  }
  return (height,character,t,tour)=>{
    const tier=data.quality.value
    const width=tiers[tier].mirror
    const auto=renderer.shadowMap.autoUpdate
    renderer.shadowMap.autoUpdate=false
    const previous=plane.value
    plane.value=height!=null&&width?height:-100
    try{
      capture(tier,character,t,tour)
      if(plane.value===-100)return
      // The old projection is valid until the next update; never move a
      // reflection with the screen when reusing it between frames.
      const interval=tier===3?0:tier===2?.028:.055
      if(previous===height&&t>mirrorTime&&t-mirrorTime<interval)return
      mirrorTime=t
      const canvas=renderer.domElement
      const ratio=Math.min(.72,width/Math.max(canvas.width,canvas.height))
      target.setSize(Math.max(1,Math.round(canvas.width*ratio)),Math.max(1,Math.round(canvas.height*ratio)))
      mirror.position.copy(camera.position)
      mirror.position.y=height*2-camera.position.y
      camera.getWorldDirection(look)
      look.y*=-1
      mirror.lookAt(look.add(mirror.position))
      mirror.projectionMatrix.copy(camera.projectionMatrix)
      // Overscan leaves room for waves and roughness at the viewport edge.
      mirror.projectionMatrix.elements[0]*=.89
      mirror.projectionMatrix.elements[5]*=.89
      mirror.updateMatrixWorld()
      projector.value.multiplyMatrices(mirror.projectionMatrix,mirror.matrixWorldInverse)
      renderer.setRenderTarget(target)
      renderer.render(scene,mirror)
      reflection.value=target.texture
    }finally{
      renderer.setRenderTarget(null)
      renderer.shadowMap.autoUpdate=auto
    }
  }
}
