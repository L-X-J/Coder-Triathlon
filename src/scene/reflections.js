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
  // Two finished cubes and one write-only target. Rotating the three
  // keeps half-captured faces and stale mip levels out of the shading pass.
  const chain=Array.from({length:3},()=>new T.WebGLCubeRenderTarget(1,config))
  const probe=new T.CubeCamera(.24,265,chain[0])
  probe.layers.enable(2)
  probe.coordinateSystem=renderer.coordinateSystem
  probe.updateCoordinateSystem()
  const last=new T.Vector3(1e5,0,1e5),origin=new T.Vector3(),heading=new T.Vector3()
  let updated=-1,face=0,skyState=-1,mirrorTime=-1,front=0,complete=-1,previousFront=0
  function capture(tier,character,t,tour){
    const resolution=tiers[tier].cube
    if(!resolution){
      if(data.probeWeight.value)for(const target of chain)target.setSize(1,1)
      data.probeWeight.value=0
      data.localProbe.value=data.oldProbe.value=null
      return
    }
    const state=data.night.value+2*data.rainLevel.value
    if(tour){
      const focus=data.sightLine.value
      origin.set(focus.x,focus.y,focus.z).lerp(camera.position,.63)
    }else{
      origin.copy(character.position)
      origin.y=1.28
    }
    const fresh=!data.probeWeight.value||chain[0].width!==resolution||t<updated||
      Math.abs(state-skyState)>.14||last.distanceToSquared(origin)>20**2
    const interval=[0,.078,.031,.014][tier]
    data.probeMix.value=T.MathUtils.smoothstep(t-complete,0,interval*5.)
    if(!fresh&&t-updated<interval)return
    if(fresh)for(const cube of chain)cube.setSize(resolution,resolution)
    const next=(front+1)%3,cube=chain[next]
    updated=t
    const savedPlane=plane.value,visible=character.visible
    plane.value=-100
    data.probeWeight.value=0
    data.localProbe.value=data.oldProbe.value=null
    character.visible=false
    try{
      if(fresh||face===0){
        skyState=state
        last.copy(origin)
        probe.position.copy(last)
        probe.updateMatrixWorld()
      }
      if(fresh){
        probe.renderTarget=cube
        probe.update(renderer,scene)
        face=0
      }else{
        cube.texture.generateMipmaps=face===5
        renderer.setRenderTarget(cube,face)
        renderer.render(scene,probe.children[face])
        face=(face+1)%6
      }
      if(face===0){
        complete=fresh?t-1:t
        data.previousCenter.value.copy(fresh?last:data.probeCenter.value)
        data.probeCenter.value.copy(last)
        heading.set(1,0,0).applyQuaternion(character.quaternion)
        data.probeAxis.value.copy(heading)
        data.probeMix.value=fresh?1:0
        previousFront=fresh?next:front
        front=next
      }
    }finally{
      cube.texture.generateMipmaps=true
      character.visible=visible
      data.localProbe.value=chain[front].texture
      data.oldProbe.value=chain[previousFront].texture
      data.probeWeight.value=.94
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
