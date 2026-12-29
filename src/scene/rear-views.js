import * as T from 'three'
import {environment} from './materials.js'
import {mesh} from './shapes.js'

// Mirrors look back along local -X. Each lens has its own viewpoint and
// projection, fixed to the shell even while the driver turns their head.
export function rearViews(model,data){
  if(data.software)return ()=>{}
  const lenses=[],frustum=new T.Frustum(),clip=new T.Matrix4(),aim=new T.Vector3()
  const last=new T.Vector3(1e5,0,1e5)
  function add(x,y,z,w,h,side){
    const camera=new T.PerspectiveCamera(side?31:16,w/h,.1,430)
    camera.layers.enable(2)
    const material=new T.MeshBasicMaterial()
    const ready={value:0},image={value:null}
    material.customProgramCacheKey=()=> 'independent-mirrors'
    material.onBeforeCompile=shader=>{
      environment(shader,data)
      Object.assign(shader.uniforms,{side:{value:side},ready,image})
      const vars='varying vec2 glassUV;varying vec3 behind;uniform float side;\n'
      shader.vertexShader=vars+shader.vertexShader.replace('#include <begin_vertex>',`
        #include <begin_vertex>
        glassUV=uv;
        behind=mat3(modelMatrix)*vec3((uv.x-.5)*1.1+side*.45,(uv.y-.5)*.43-.05,1.);
      `)
      shader.fragmentShader=vars+'uniform sampler2D image;uniform float ready;\n'+shader.fragmentShader
        .replace('#include <opaque_fragment>',`
          vec2 p=glassUV-.5;
          vec2 roundCorner=abs(p)*vec2(2.,1.)-vec2(.92,.42);
          if(length(max(roundCorner,0.))>.08)discard;
          vec2 uv=p*(1.+abs(side)*.12*(dot(p,p)-.5))+.5;
          vec3 rear=ready>.5?texture2D(image,vec2(1.-uv.x,uv.y)).rgb:reflectStreet(normalize(behind),.17);
          outgoingLight=rear*vec3(.68,.76,.79)*(1.-.24*dot(p,p));
          #include <opaque_fragment>
        `)
    }
    const pane=mesh(model,new T.PlaneGeometry(w,h),material,x,y,z)
    pane.rotation.y=-Math.PI/2
    lenses.push({side,camera,pane,ready,image,last:-Infinity,target:null})
  }
  data.updateMirrors=(renderer,scene,eye,character,time)=>{
    const level=data.quality.value
    const cut=last.distanceToSquared(character.position)>64
    last.copy(character.position)
    clip.multiplyMatrices(eye.projectionMatrix,eye.matrixWorldInverse)
    frustum.setFromProjectionMatrix(clip)
    const previous=renderer.getRenderTarget(),auto=renderer.shadowMap.autoUpdate,visible=character.visible
    character.updateMatrixWorld(true)
    // Suppress the entire cockpit and its render-target samplers. Reuse
    // the street shadow maps instead of scheduling three new shadow passes.
    renderer.shadowMap.autoUpdate=false
    character.visible=false
    try{
      for(const lens of lenses){
        const {side,pane,camera}=lens
        const w=(side?[0,0,208,384]:[0,256,384,640])[level]
        if(!w){
          lens.target?.dispose()
          lens.target=lens.image.value=null
          lens.ready.value=0
          continue
        }
        if(!frustum.intersectsObject(pane)){
          lens.ready.value=0
          continue
        }
        const interval=side?(level===3?.032:.063):[0,.085,.04,.025][level]
        if(!cut&&lens.ready.value&&lens.target.width===w&&time>=lens.last&&time-lens.last<interval)continue
        const h=Math.round(w/camera.aspect)
        lens.target??=new T.WebGLRenderTarget(w,h,{type:renderer.extensions.has('EXT_color_buffer_float')?T.HalfFloatType:T.UnsignedByteType})
        lens.target.setSize(w,h)
        camera.position.setFromMatrixPosition(pane.matrixWorld)
        aim.set(-1,side?-.083:-.044,side*.427).applyQuaternion(character.quaternion)
        camera.lookAt(aim.add(camera.position))
        renderer.setRenderTarget(lens.target)
        renderer.render(scene,camera)
        lens.image.value=lens.target.texture
        lens.ready.value=1
        lens.last=time
      }
    }finally{
      renderer.setRenderTarget(previous)
      character.visible=visible
      renderer.shadowMap.autoUpdate=auto
    }
  }
  return add
}
