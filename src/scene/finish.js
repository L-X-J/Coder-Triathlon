import * as T from 'three'
import {screenReflections} from './screen-reflections.js'
import {ambient} from './indirect.js'
import {resolve,grade,meter} from './resolve.js'

// Keep lighting and bloom in scene-linear HDR. Tone map exactly once, on
// the screen. The HTML instruments and the map are outside this pipeline.
export function finish(scene,camera,renderer){
  const data=scene.userData
  const programmed=new Set()
  const direct=()=>{
    // Include the hidden close traffic, cockpit and storefront pools while
    // loading. Compile against the actual target (HDR or canvas) and lights.
    const level=data.quality.value
    if(!data.software&&data.cells&&!programmed.has(level)){
      programmed.add(level)
      renderer.compile(scene,camera)
    }
    renderer.render(scene,camera)
  }
  if(data.software)return direct
  renderer.toneMapping=T.AgXToneMapping
  renderer.toneMappingExposure=1.26
  if(!renderer.extensions.has('EXT_color_buffer_float'))return direct
  const gl=renderer.getContext()
  const samples=gl.getInternalformatParameter(gl.RENDERBUFFER,gl.RGBA16F,gl.SAMPLES)
  const frame=new T.WebGLRenderTarget(1,1,{
    type:T.HalfFloatType,depthTexture:new T.DepthTexture(1,1),
    samples:samples.find(n=>n<=4)??0
  })
  const ssr=screenReflections(data)
  const buffer=(count=1)=>new T.WebGLRenderTarget(1,1,{type:T.HalfFloatType,depthBuffer:false,count})
  const history=Array.from({length:2},()=>({effects:buffer(2),colour:buffer(),meter:buffer()}))
  const uniforms={
    frame:{value:frame.texture},depth:{value:frame.depthTexture},effects:{value:null},geometryField:{value:null},
    previousEffects:{value:null},previousGeometry:{value:null},previousColour:{value:null},
    exposure:{value:null},colour:{value:null},phase:{value:0},reuse:{value:0},deltaTime:{value:0},
    inverseProjection:{value:camera.projectionMatrixInverse},pixel:{value:new T.Vector2()},
    currentProjection:{value:camera.projectionMatrix},worldFromView:{value:camera.matrixWorld},
    toPrevious:{value:new T.Matrix4()},sunView:{value:new T.Vector3()},sunPower:data.sunPower,
    shadowField:{value:null},toShadow:{value:new T.Matrix4()},speed:{value:0},focusDistance:{value:0},
    quality:data.quality,night:data.night,wetness:data.rainLevel,dusk:data.evening
  }
  const pass=fragmentShader=>new T.ShaderMaterial({
    uniforms,depthTest:false,depthWrite:false,
    vertexShader:`varying vec2 coord;
      void main(){coord=uv;gl_Position=vec4(position.xy,0.,1.);}`,
    fragmentShader:`varying vec2 coord;
      uniform sampler2D frame,depth,effects,geometryField,previousEffects,previousGeometry;
      uniform sampler2D previousColour,colour,exposure;
      uniform vec2 pixel;
      uniform vec3 sunView;
      uniform sampler2D shadowField;
      uniform mat4 toShadow,worldFromView,currentProjection,toPrevious,inverseProjection;
      uniform float sunPower,phase,reuse,deltaTime;
      uniform float night,wetness,quality,speed,focusDistance,dusk;
      `+fragmentShader
  })
  const detail=pass(ambient),combine=pass(resolve),expose=pass(meter),display=pass(grade)
  const screen=new T.Mesh(new T.PlaneGeometry(2,2),detail)
  screen.frustumCulled=false
  const ortho=new T.OrthographicCamera(-1,1,1,-1,0,1)
  function draw(material,target){
    screen.material=material
    renderer.setRenderTarget(target)
    renderer.render(screen,ortho)
  }
  const pv=new T.Matrix4(),base=new T.Matrix4(),eye=new T.Vector3(),rotation=new T.Quaternion()
  const jitter=[[0,-.167],[-.25,.167],[.25,-.389],[-.375,-.056],[.125,.278],[-.125,-.278],[.375,.056],[0,.389]]
  let index=0,oldLevel=-1,oldTime=-1,oldNight=-1,oldWet=-1,oldFov=-1
  return (speed,tourDistance)=>{
    const level=data.quality.value
    renderer.toneMappingExposure=1.35+.25*data.night.value+.04*data.rainLevel.value
    const {width:w,height:h}=renderer.domElement
    const resize=w!==frame.width||h!==frame.height
    if(oldLevel!==level||resize&&level){
      frame.setSize(level?w:1,level?h:1)
      history.forEach((pair,i)=>{
        const enabled=level>1||level===1&&i===0
        pair.effects.setSize(enabled?Math.ceil(w*.5):1,enabled?Math.ceil(h*.5):1)
        pair.colour.setSize(enabled?w:1,enabled?h:1)
      })
      uniforms.pixel.value.set(1/w,1/h)
    }
    if(!level){oldLevel=level;return direct()}
    const time=data.season.value,dt=time-oldTime
    const reuse=level>=2&&!resize&&oldLevel===level&&dt>0&&dt<.14&&oldFov===camera.fov&&
      eye.distanceToSquared(camera.position)<12**2&&Math.abs(rotation.dot(camera.quaternion))>.986&&
      Math.abs(oldNight-data.night.value)<.03&&Math.abs(oldWet-data.rainLevel.value)<.2
    oldTime=time;oldLevel=level;oldFov=camera.fov;oldNight=data.night.value;oldWet=data.rainLevel.value
    if(!reuse)index=0
    eye.copy(camera.position);rotation.copy(camera.quaternion)
    uniforms.reuse.value=reuse?1:0
    uniforms.phase.value=level>=2?(index*.618034)%1:0
    uniforms.deltaTime.value=Math.max(0,dt)
    uniforms.sunView.value.copy(data.sun.value).transformDirection(camera.matrixWorldInverse)
    uniforms.speed.value=Math.abs(speed)
    uniforms.focusDistance.value=tourDistance
    const current=history[index%2],previous=history[1-index%2]
    uniforms.previousEffects.value=previous.effects.textures[0]
    uniforms.previousGeometry.value=previous.effects.textures[1]
    uniforms.previousColour.value=previous.colour.texture
    uniforms.exposure.value=previous.meter.texture
    uniforms.toPrevious.value.multiplyMatrices(pv,camera.matrixWorld)
    // Only jitter the main view. Do not shift the mirrors, shadow maps,
    // floating labels or the camera used for visibility checks.
    const projection=camera.projectionMatrix
    base.copy(projection)
    if(level>=2){
      const [x,y]=jitter[index%jitter.length]
      projection.elements[8]+=x*1.38/w
      projection.elements[9]+=y*1.38/h
      camera.projectionMatrixInverse.copy(projection).invert()
    }
    ssr.begin(previous.colour,pv,reuse)
    pv.multiplyMatrices(projection,camera.matrixWorldInverse)
    renderer.setRenderTarget(frame)
    direct()
    ssr.end()
    if(level>=2){
      const shadow=data.sunDepth
      uniforms.shadowField.value=shadow.map?.texture??null
      uniforms.toShadow.value.multiplyMatrices(shadow.matrix,camera.matrixWorld)
    }
    draw(detail,current.effects)
    draw(expose,current.meter)
    uniforms.exposure.value=current.meter.texture
    uniforms.effects.value=current.effects.textures[0]
    uniforms.geometryField.value=current.effects.textures[1]
    draw(combine,current.colour)
    ssr.update(current.colour,draw)
    uniforms.colour.value=current.colour.texture
    draw(display,null)
    projection.copy(base)
    camera.projectionMatrixInverse.copy(base).invert()
    index++
  }
}
