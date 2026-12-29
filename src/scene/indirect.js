// The source depth is nearest-filtered. Always pair a depth with the centre
// of its own texel, including along grazing walls and distant lane markings.
export const ambient=`
  #include <packing>
  layout(location=1) out vec4 geometryHistory;
  vec3 viewPoint(vec2 uv){
    vec2 center=(floor(clamp(uv,vec2(0.),1.-pixel)/pixel)+.5)*pixel;
    float z=texture2D(depth,center).x;
    vec4 p=inverseProjection*vec4(vec3(center,z)*2.-1.,1.);
    return p.xyz/p.w;
  }
  vec3 tangent(vec3 p,vec2 uv,vec2 delta){
    vec3 a=p-viewPoint(uv-delta),b=viewPoint(uv+delta)-p;
    return abs(a.z)<abs(b.z)?a:b;
  }
  float contact(vec3 p,vec3 n,float noise){
    if(sunPower<.1||dot(n,sunView)<.04||p.z< -38.)return 0.;
    float blocked=0.;
    for(int k=0;k<5;k++){
      float f=(float(k)+noise)*.2;
      vec3 q=p+n*.019+sunView*(.023+.65*f*f);
      vec4 pos=currentProjection*vec4(q,1.);
      vec2 uv=pos.xy/pos.w*.5+.5;
      if(pos.w<=.0||any(greaterThan(abs(uv-.5),vec2(.5))))break;
      float dz=viewPoint(uv).z-q.z;
      blocked=max(blocked,smoothstep(.013,.037,dz)*(1.-smoothstep(.08,.19,dz))*(1.-.72*f));
    }
    return blocked*.18*sunPower*(1.-smoothstep(21.,38.,-p.z));
  }
  void main(){
    vec2 uv=(floor(coord/pixel)+.5)*pixel;
    vec3 p=viewPoint(uv);
    float occlusion=0.;
    vec3 light=vec3(0.);
    vec3 c=texture2D(frame,uv).rgb;
    vec3 normalW=vec3(0.);
    float noise=fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715)))+phase);
    if(p.z> -142.){
      vec3 n=normalize(cross(tangent(p,uv,vec2(pixel.x,0.)),tangent(p,uv,vec2(0.,pixel.y))));
      normalW=mat3(worldFromView)*n;
      // Integrate only newly exposed angular bands. Angular coverage is
      // attenuated by finite thickness, normal slope and world-space range.
      int spokes=quality>2.?6:4,steps=quality>2.?5:quality>1.?4:2;
      float radius=clamp(-p.z*.24,.48,6.);
      vec2 span=vec2(pixel.x/pixel.y,1.)*min(.21,-radius/(2.*p.z*inverseProjection[1][1]));
      float angle=6.283185*noise;
      vec2 dir=vec2(cos(angle),sin(angle));
      mat2 turn=quality>2.?mat2(.5,.8660254,-.8660254,.5):mat2(0.,1.,-1.,0.);
      vec3 bent=n;
      for(int i=0;i<6;i++){
        if(i>=spokes)break;
        float horizon=.0;
        for(int j=0;j<5;j++){
          if(j>=steps)break;
          float f=(float(j)+.56+.38*fract(noise*2.3+float(i)*.618))/float(steps);
          vec2 sampleUV=uv+dir*(pixel*1.4+span*f*f);
          if(any(greaterThan(abs(sampleUV-.5),vec2(.4999))))break;
          vec3 d=viewPoint(sampleUV)-p;
          float r2=max(.00001,dot(d,d));
          vec3 axis=d*inversesqrt(r2);
          float facing=max(0.,dot(n,axis)-.064-.002*inversesqrt(r2));
          float nearField=1.-smoothstep(.025,.64,r2);
          float weight=facing*(1.-smoothstep(.01*radius*radius,radius*radius,r2));
          float area=max(0.,weight-horizon);
          horizon=max(horizon,weight);
          occlusion+=area*(.84+.48*nearField);
          bent-=axis*area/float(spokes);
          if(quality>1.&&area>.001){
            vec3 incident=texture2D(frame,sampleUV).rgb;
            incident=min(incident,vec3(2.35));
            light+=incident*area*(.37+.63*max(0.,-axis.z));
          }
        }
        dir=turn*dir;
      }
      float fade=(1.-smoothstep(63.,142.,-p.z))/float(spokes);
      float exposed=(mat3(worldFromView)*normalize(bent)).y-normalW.y;
      occlusion=occlusion*fade*1.18-clamp(exposed,-.4,.4)*.085;
      if(quality>2.)occlusion+=contact(p,n,noise);
      // Bound the diffuse response of dark receivers. Preserve hue without
      // adding a bright fringe where a lit sky touches a silhouette.
      light*=fade*(.093+.37*sqrt(clamp(c,vec3(0.),vec3(.85))))*(1.-smoothstep(.1,.98,-p.z)*.08);
    }
    float luma=max(max(c.r,c.g),c.b);
    vec3 bright=min(c,vec3(6.))*smoothstep(mix(1.26,.49,night),2.,luma);
    if(sunPower>.02&&quality>=2.){
      vec3 ray=normalize(p);
      float fogLength=min(146.,length(p));
      float mu=max(0.,dot(ray,sunView));
      float scatter=.026+.13*pow(mu,3.)+.71*pow(mu,18.);
      int steps=quality>2.?12:6;
      vec3 interval=mat3(toShadow)*ray*(fogLength/float(steps));
      vec3 probe=toShadow[3].xyz+noise*interval;
      float lit=0.;
      for(int i=0;i<12;i++){
        if(i>=steps)break;
        float d=unpackRGBAToDepth(texture2D(shadowField,probe.xy));
        vec2 edge=abs(probe.xy-.5);
        lit+=step(probe.z-.000032,d)*(1.-smoothstep(.42,.5,max(edge.x,edge.y)));
        probe+=interval;
      }
      vec3 tint=mix(vec3(1.,.91,.76),vec3(1.,.47,.15),dusk);
      light+=tint*sunPower*lit/float(steps)*scatter*(1.-exp(-fogLength*.006))*.42;
    }
    vec4 value=vec4(light+bright*.075,clamp(occlusion,0.,.59));
    geometryHistory=vec4(normalW,-p.z);
    if(reuse>.5&&p.z< -1.6&&p.z> -142.){
      vec4 clip=toPrevious*vec4(p,1.);
      vec2 past=clip.xy/clip.w*.5+.5;
      if(clip.w>0.&&all(lessThan(abs(past-.5),vec2(.499)))){
        vec4 surface=texture2D(previousGeometry,past);
        float valid=smoothstep(.78,.973,dot(normalW,surface.xyz))*
          (1.-smoothstep(.01,.036,abs(surface.w-clip.w)/clip.w));
        vec4 history=texture2D(previousEffects,past);
        vec4 limit=vec4(.043,.043,.043,.165)+.37*value;
        value=mix(value,clamp(history,value-limit,value+limit),valid*.76);
      }
    }
    gl_FragColor=value;
  }`
