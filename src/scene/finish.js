import * as T from 'three'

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
  const effects=new T.WebGLRenderTarget(1,1,{type:T.HalfFloatType,depthBuffer:false})
  const uniforms={
    frame:{value:frame.texture},depth:{value:frame.depthTexture},effects:{value:effects.texture},
    inverseProjection:{value:camera.projectionMatrixInverse},pixel:{value:new T.Vector2()},
    sunView:{value:new T.Vector3()},sunPower:data.sunPower,
    shadowField:{value:null},toShadow:{value:new T.Matrix4()},speed:{value:0},focusDistance:{value:0},
    quality:data.quality,night:data.night,wetness:data.rainLevel,dusk:data.evening
  }
  const pass=fragmentShader=>new T.ShaderMaterial({
    uniforms,depthTest:false,depthWrite:false,
    vertexShader:`varying vec2 coord;
      void main(){coord=uv;gl_Position=vec4(position.xy,0.,1.);}`,
    fragmentShader:`varying vec2 coord;
      uniform sampler2D frame,depth,effects;
      uniform vec2 pixel;
      uniform vec3 sunView;
      uniform sampler2D shadowField;
      uniform mat4 toShadow;uniform float sunPower;
      uniform mat4 inverseProjection;
      uniform float night,wetness,quality,speed,focusDistance,dusk;
      `+fragmentShader
  })
  const detail=pass(ambient),display=pass(grade)
  const screen=new T.Mesh(new T.PlaneGeometry(2,2),detail)
  screen.frustumCulled=false
  const ortho=new T.OrthographicCamera(-1,1,1,-1,0,1)
  return (speed,tourDistance)=>{
    const level=data.quality.value
    renderer.toneMappingExposure=1.39+.24*data.night.value+.04*data.rainLevel.value
    if(!level){
      if(frame.width>1){
        frame.setSize(1,1)
        effects.setSize(1,1)
      }
      return direct()
    }
    const {width:w,height:h}=renderer.domElement
    if(w!==frame.width||h!==frame.height){
      frame.setSize(w,h)
      effects.setSize(Math.ceil(w*.5),Math.ceil(h*.5))
      uniforms.pixel.value.set(1/w,1/h)
    }
    uniforms.sunView.value.copy(data.sun.value).transformDirection(camera.matrixWorldInverse)
    uniforms.speed.value=Math.abs(speed)
    uniforms.focusDistance.value=tourDistance
    renderer.setRenderTarget(frame)
    direct()
    if(level>=2){
      const shadow=data.sunDepth
      uniforms.shadowField.value=shadow.map?.texture??null
      uniforms.toShadow.value.multiplyMatrices(shadow.matrix,camera.matrixWorld)
    }
    screen.material=detail
    renderer.setRenderTarget(effects)
    renderer.render(screen,ortho)
    screen.material=display
    renderer.setRenderTarget(null)
    renderer.render(screen,ortho)
  }
}

// Depth is nearest-filtered. Reprojecting a texel at the neighbouring sample's
// fractional UV produces stripes on flat surfaces. Use its exact centre for
// both the normal and the spiral, rejecting discontinuities across silhouettes.
const ambient=`
  #include <packing>
  vec3 viewPoint(vec2 uv){
    vec2 centre=(floor(clamp(uv,vec2(0.),1.-pixel)/pixel)+.5)*pixel;
    float z=texture2D(depth,centre).x;
    vec4 p=inverseProjection*vec4(vec3(centre,z)*2.-1.,1.);
    return p.xyz/p.w;
  }
  vec3 tangent(vec3 p,vec2 uv,vec2 delta){
    vec3 a=p-viewPoint(uv-delta),b=viewPoint(uv+delta)-p;
    return abs(a.z)<abs(b.z)?a:b;
  }
  void main(){
    vec2 uv=(floor(coord/pixel)+.5)*pixel;
    vec3 p=viewPoint(uv);
    float occlusion=0.;
    vec3 bounce=vec3(0.);
    if(p.z> -135.){
      vec3 n=normalize(cross(tangent(p,uv,vec2(pixel.x,0.)),tangent(p,uv,vec2(0.,pixel.y))));
      float radius=clamp(-p.z*.104,.23,3.75);
      vec2 extent=vec2(pixel.x/pixel.y,1.)*min(.13,-radius/(2.*p.z*inverseProjection[1][1]));
      float angle=6.283*fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.0671,.00584))));
      vec2 dir=vec2(cos(angle),sin(angle));
      int samples=quality>2.?20:quality>1.?12:7;
      for(int i=0;i<20;i++){
        if(i>=samples)break;
        float f=(float(i)+.7)/float(samples);
        vec2 offset=uv+dir*extent*(.06+.94*f*f);
        vec3 d=viewPoint(offset)-p;
        float l=max(.0001,length(d));
        float facing=max(0.,(dot(n,d)-.002)/l-.084);
        float hit=facing*(1.-smoothstep(.04,radius,l));
        occlusion+=hit;
        // One diffuse screen-space bounce. Reject out-of-radius light and
        // clamp small emitters to prevent single-pixel fireflies.
        if(quality>=2.)bounce+=min(texture2D(frame,offset).rgb,vec3(1.5))*hit;
        dir=mat2(-.73737,.67549,-.67549,-.73737)*dir;
      }
      float weight=(1.-smoothstep(70.,135.,-p.z))/float(samples);
      occlusion*=weight*3.45;
      bounce*=weight*.82;
    }
    vec3 c=texture2D(frame,uv).rgb;
    float luma=max(max(c.r,c.g),c.b);
    vec3 bright=min(c,vec3(5.))*smoothstep(mix(1.06,.49,night),1.86,luma);
    // March along the eye ray in the outer sun map. The step starts inside
    // the first interval, so nearby tree and roof silhouettes split the beam.
    if(sunPower>.02&&quality>=2.){
      vec3 ray=normalize(p);
      float fogLength=min(132.,length(p));
      float mu=max(0.,dot(ray,sunView));
      float scatter=.11+.38*pow(mu,3.)+1.3*pow(mu,18.);
      int steps=quality>2.?14:7;
      float offset=fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.0671,.00584))));
      vec3 interval=mat3(toShadow)*ray*(fogLength/float(steps));
      vec3 probe=toShadow[3].xyz+offset*interval;
      float lit=0.;
      for(int i=0;i<14;i++){
        if(i>=steps)break;
        float d=unpackRGBAToDepth(texture2D(shadowField,probe.xy));
        vec2 edge=abs(probe.xy-.5);
        lit+=step(probe.z-.000032,d)*(1.-smoothstep(.42,.5,max(edge.x,edge.y)));
        probe+=interval;
      }
      vec3 tint=mix(vec3(1.,.91,.76),vec3(1.,.47,.15),dusk);
      bounce+=tint*sunPower*lit/float(steps)*scatter*(1.-exp(-fogLength*.009))*.76;
    }
    gl_FragColor=vec4(bright+bounce,min(.62,occlusion));
  }`

const grade=`
  float distanceAt(vec2 uv){
    float z=texture2D(depth,uv).x*2.-1.;
    return 1./max(.0001,inverseProjection[2].w*z+inverseProjection[3].w);
  }
  void main(){
    vec2 dx=vec2(pixel.x,0.),dy=vec2(0.,pixel.y);
    vec3 c=texture2D(frame,coord).rgb;
    vec3 adjacent=.25*(texture2D(frame,coord+dx).rgb+texture2D(frame,coord-dx).rgb+
                       texture2D(frame,coord+dy).rgb+texture2D(frame,coord-dy).rgb);
    float dist=distanceAt(coord);
    // Reserve defocus for distant subjects in the landmark viewer. Keep
    // the driver, dashboards, traffic signals and the vanishing point sharp.
    float farBlur=focusDistance>0.?smoothstep(focusDistance*1.7,focusDistance*4.,dist):0.;
    c+=clamp((c-adjacent)*.13,-.06*c,.042+c*.07);
    c=mix(c,adjacent,.48*farBlur);
    vec2 corner=coord*2.-1.;
    if(quality>1.&&speed>8.&&dist>1.8){
      vec2 motion=pixel*corner*min(2.4,(speed-8.)*.38)*smoothstep(.28,1.18,dot(corner,corner));
      c=mix(c,.5*(texture2D(frame,coord+motion).rgb+texture2D(frame,coord-motion).rgb),.32);
    }
    vec4 centre=texture2D(effects,coord);
    float ao=centre.a*2.,total=2.;
    vec3 halo=centre.rgb*.18;
    for(int i=0;i<4;i++){
      vec2 uv=coord+pixel*1.7*vec2((i%2==0)?1.:-1.,(i<2)?1.:-1.);
      vec4 sampleLight=texture2D(effects,uv);
      float weight=1.-smoothstep(.014,.13,abs(distanceAt(uv)-dist)/dist);
      ao+=sampleLight.a*weight;
      total+=weight;
      halo+=sampleLight.rgb*.095;
    }
    vec2 dir=vec2(1.,0.);
    for(int i=0;i<8;i++){
      halo+=texture2D(effects,coord+pixel*dir*(4.5+float(i)*1.65)).rgb*.055;
      dir=mat2(-.73737,.67549,-.67549,-.73737)*dir;
    }
    c*=1.-ao/total;
    c+=halo*(.124+.052*night);
    float l=dot(c,vec3(.2126,.7152,.0722));
    vec3 tint=mix(vec3(.925,.994,1.085),vec3(1.037,1.008,.963),smoothstep(.04,.51,l));
    c=mix(vec3(l),c,1.02)*tint;
    c*=1.-.064*dot(corner,corner);
    gl_FragColor=vec4(max(c,vec3(0.)),1.);
    #include <tonemapping_fragment>
    vec3 mapped=gl_FragColor.rgb;
    float gray=dot(mapped,vec3(.2126,.7152,.0722));
    mapped=mix(vec3(gray),mapped,1.145-.094*night);
    gl_FragColor.rgb=pow(max(vec3(0.),mapped),vec3(1.145-.108*night));
    #include <colorspace_fragment>
  }`
