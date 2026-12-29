import * as T from 'three'

// Use only the previous, fully resolved HDR image. Its alpha stores positive
// eye-space depth, so min/max reduction needs no depth-buffer conversion.
export function screenReflections(data){
  const make=()=>new T.WebGLRenderTarget(1,1,{type:T.HalfFloatType,format:T.RGFormat,
    minFilter:T.NearestFilter,magFilter:T.NearestFilter,depthBuffer:false})
  const coarse=make(),fine=make()
  const reduction=new T.ShaderMaterial({
    depthTest:false,depthWrite:false,
    uniforms:{source:{value:null},baseLevel:{value:true}},
    vertexShader:'void main(){gl_Position=vec4(position.xy,0.,1.);}',
    fragmentShader:`
      uniform sampler2D source;
      uniform bool baseLevel;
      void main(){
        ivec2 at=ivec2(gl_FragCoord.xy)*4;
        ivec2 edge=textureSize(source,0)-1;
        vec2 range=vec2(65000.,0.);
        for(int y=0;y<4;y++)for(int x=0;x<4;x++){
          vec4 z=texelFetch(source,min(edge,at+ivec2(x,y)),0);
          vec2 hit=baseLevel?z.aa:z.rg;
          range=vec2(min(range.x,hit.x),max(range.y,hit.y));
        }
        gl_FragColor=vec4(range,0.,1.);
      }`
  })
  const uniforms=data.ssr={
    screenActive:{value:0},lastView:{value:new T.Matrix4()},screenImage:{value:null},
    fineDepth:{value:fine.texture},coarseDepth:{value:coarse.texture}
  }
  return {
    begin(previous,pv,reuse){
      const enabled=data.quality.value===3&&reuse
      uniforms.screenActive.value=enabled?1:0
      uniforms.lastView.value.copy(pv)
      uniforms.screenImage.value=enabled?previous.texture:null
    },
    end(){uniforms.screenActive.value=0;uniforms.screenImage.value=null},
    update(source,draw){
      const enabled=data.quality.value===3
      for(const target of [fine,coarse]){
        target.setSize(enabled?Math.ceil(source.width/4):1,enabled?Math.ceil(source.height/4):1)
        if(!enabled)continue
        reduction.uniforms.source.value=source.texture
        reduction.uniforms.baseLevel.value=target===fine
        reduction.uniformsNeedUpdate=true
        draw(reduction,target)
        source=target
      }
    }
  }
}

// March in pixel coordinates. Descend from a 16 px tile into a 4 px tile
// and then a texel only when the perspective-correct ray interval overlaps
// the depth range. Thin contacts, disocclusions and off-screen rays fall
// back to the completed, parallax-corrected radiance probe.
export const trace=`
  uniform sampler2D screenImage,fineDepth,coarseDepth;
  uniform float screenActive;
  uniform mat4 lastView;
  vec3 screenHit(vec3 point,vec3 ray,float blur,vec3 fallback){
    if(screenActive<.5||blur>1.36)return fallback;
    vec4 start=lastView*vec4(point+ray*.27,1.);
    vec4 stepRay=lastView*vec4(ray,0.);
    if(start.w<.3||start.w>26.)return fallback;
    float reach=stepRay.w<0.?min(48.,(.2-start.w)/stepRay.w):48.;
    vec4 end=start+stepRay*reach;
    vec2 size=vec2(textureSize(screenImage,0));
    vec2 origin=(start.xy/start.w*.5+.5)*size;
    vec2 span=(end.xy/end.w*.5+.5)*size-origin;
    float extent=max(abs(span.x),abs(span.y));
    if(extent<3.)return fallback;
    vec2 direction=span/extent;
    vec2 inv=sign(direction)/max(vec2(.000001),abs(direction));
    float cursor=1.5,scale=16.;
    for(int i=0;i<30;i++){
      if(cursor>extent)break;
      vec2 p=origin+cursor*direction;
      if(any(lessThan(p,vec2(.5)))||any(greaterThan(p,size-.5)))break;
      vec2 cell=floor(p/scale);
      vec2 off=((cell+step(vec2(0.),direction))*scale-p)*inv;
      if(abs(direction.x)<.000001)off.x=1e6;
      if(abs(direction.y)<.000001)off.y=1e6;
      float next=cursor+min(off.x,off.y)+.035;
      vec2 z=1./mix(vec2(1./start.w),vec2(1./end.w),vec2(cursor,next)/extent);
      vec2 range;
      if(scale>8.)range=texelFetch(coarseDepth,ivec2(cell),0).rg;
      else if(scale>2.)range=texelFetch(fineDepth,ivec2(cell),0).rg;
      else range=texelFetch(screenImage,ivec2(cell),0).aa;
      float thickness=.037+.006*z.x;
      if(min(z.x,z.y)<=range.y+thickness&&max(z.x,z.y)>=range.x-.012){
        if(scale>1.){scale*=.25;continue;}
        vec2 uv=p/size;
        float edge=max(abs(uv.x-.5),abs(uv.y-.5));
        float accept=(1.-smoothstep(.38,.494,edge))*smoothstep(5.,28.,cursor);
        float error=abs(range.x-.5*(z.x+z.y));
        accept*=1.-smoothstep(.4*thickness,thickness+.5*abs(z.x-z.y),error);
        vec2 cone=vec2(1.,.6)*(blur*blur)*min(4.,cursor*.018)/size;
        vec3 sampleLight=.5*texture2D(screenImage,uv).rgb+
          .25*(texture2D(screenImage,uv+cone).rgb+texture2D(screenImage,uv-cone).rgb);
        return mix(fallback,min(sampleLight,vec3(5.)),accept*.52*(1.-.36*blur));
      }
      cursor=next;
      scale=min(16.,scale*4.);
    }
    return fallback;
  }`
