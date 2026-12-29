// Store linear colour and positive eye-space depth. Sky and road need
// different rejection thresholds, especially along wire fences and foliage.
export const resolve=`
  float distanceAt(vec2 uv){
    float z=texture2D(depth,uv).x*2.-1.;
    return 1./max(.0001,inverseProjection[2].w*z+inverseProjection[3].w);
  }
  void main(){
    vec2 dx=vec2(pixel.x,0.),dy=vec2(0.,pixel.y);
    vec3 c=texture2D(frame,coord).rgb;
    vec3 east=texture2D(frame,coord+dx).rgb,west=texture2D(frame,coord-dx).rgb;
    vec3 up=texture2D(frame,coord+dy).rgb,down=texture2D(frame,coord-dy).rgb;
    vec3 adjacent=.25*(east+west+up+down);
    vec3 low=min(c,min(min(east,west),min(up,down)));
    vec3 high=max(c,max(max(east,west),max(up,down)));
    float dist=distanceAt(coord);
    // Reconstruct the half-resolution effect with edge-aware weights. A
    // missing neighbour never lends an occluder from the wrong side of a car.
    vec2 size=vec2(textureSize(effects,0));
    vec2 grid=coord*size-.5,base=floor(grid),fraction=fract(grid);
    vec4 sum=vec4(0.);
    float total=.0;
    for(int j=0;j<4;j++){
      vec2 cell=vec2(j%2,j/2);
      vec2 uv=(base+cell+.5)/size;
      vec2 bilinear=mix(1.-fraction,fraction,cell);
      float z=texture2D(geometryField,uv).w;
      float keep=1.-smoothstep(.009,.058,abs(z-dist)/max(.1,dist));
      float w=(bilinear.x*bilinear.y+.041)*keep;
      sum+=texture2D(effects,uv)*w;
      total+=w;
    }
    vec4 illumination=sum/max(.12,total);
    vec3 halo=vec3(0.);
    vec2 dir=vec2(1.,0.);
    for(int i=0;i<8;i++){
      halo+=texture2D(effects,coord+pixel*dir*(4.5+float(i)*2.)).rgb*.063;
      dir=mat2(-.73737,.67549,-.67549,-.73737)*dir;
    }
    // Suppress occlusion on bright emitters and keep the bounce in linear space.
    float peak=max(c.r,max(c.g,c.b));
    // History already contains the lighting. Transform neighbourhood
    // bounds into the same space, so an accepted sample is lit only once.
    float gain=1.-illumination.a*(1.-smoothstep(.38,1.44,peak)*.81);
    vec3 added=illumination.rgb*.84+halo*(.39+.49*night);
    c=c*gain+added;
    adjacent=adjacent*gain+added;
    low=low*gain+added;
    high=high*gain+added;
    vec4 position=inverseProjection*vec4(coord*2.-1.,1.,1.);
    vec4 last=toPrevious*vec4(position.xyz*dist,1.);
    vec2 past=last.xy/max(.01,last.w)*.5+.5;
    vec2 velocity=coord-past;
    vec2 corner=coord*2.-1.;
    float weight=0.;
    if(reuse>.5&&last.w>.0&&dist>1.6&&all(lessThan(abs(past-.5),vec2(.499)))){
      vec4 history=texture2D(previousColour,past);
      float dz=abs(history.a-last.w)/last.w;
      vec3 range=high-low;
      vec3 slack=.018*max(c,vec3(.03))+range*.035;
      vec3 clipped=clamp(history.rgb,low-slack,high+slack);
      float shift=length(velocity/pixel);
      float reactive=length(clipped-history.rgb)/(.09+length(c));
      weight=(1.-smoothstep(.004,.024,dz))*(1.-smoothstep(.03,.29,reactive));
      weight*=mix(.73,.21,smoothstep(1.,26.,shift));
      weight*=smoothstep(1.6,3.8,dist);
      c=mix(c,clipped,weight);
      // At driving speed, use only short reprojected trails in the periphery.
      if(speed>8.&&shift>1.&&dist>3.){
        vec2 offset=velocity*min(.17,2.15/shift);
        vec3 motion=.5*(texture2D(frame,coord-offset).rgb+texture2D(frame,coord+offset).rgb);
        c=mix(c,clamp(motion*gain+added,low,high),.27*smoothstep(.44,1.36,dot(corner,corner)));
      }
    }
    float farBlur=focusDistance>0.?smoothstep(focusDistance*1.9,focusDistance*4.6,dist):0.;
    c=mix(c,adjacent,.33*farBlur);
    c+=clamp((c-adjacent)*(.11+.065*weight),-.056*c,.025+c*.055);
    gl_FragColor=vec4(max(c,vec3(0.)),dist);
  }`

export const meter=`
  void main(){
    float total=0.;
    for(int i=0;i<8;i++)for(int j=0;j<6;j++){
      vec2 uv=(vec2(float(i),float(j))+.5)/vec2(8.,6.);
      vec3 sampleLight=texture2D(frame,uv*vec2(.89,.66)+vec2(.055,.205)).rgb;
      total+=log2(.018+dot(sampleLight,vec3(.2126,.7152,.0722)));
    }
    float target=clamp(pow(mix(.21,.048,night)/exp2(total/48.),.235),.81,1.27);
    float old=texture2D(exposure,vec2(.5)).r;
    float adapt=1.-exp(-deltaTime*(target<old?2.9:1.52));
    gl_FragColor=vec4(reuse>.5?mix(old,target,adapt):target,0.,0.,1.);
  }`

export const grade=`
  void main(){
    vec3 c=texture2D(colour,coord).rgb*texture2D(exposure,vec2(.5)).r;
    float l=dot(c,vec3(.2126,.7152,.0722));
    vec3 tint=mix(vec3(.946,.997,1.07),vec3(1.032,1.004,.963),smoothstep(.04,.51,l));
    vec2 corner=coord*2.-1.;
    c*=tint*(1.-.048*dot(corner,corner));
    gl_FragColor=vec4(max(c,vec3(0.)),1.);
    #include <tonemapping_fragment>
    vec3 mapped=gl_FragColor.rgb;
    float gray=dot(mapped,vec3(.2126,.7152,.0722));
    mapped=mix(vec3(gray),mapped,1.121-.089*night);
    gl_FragColor.rgb=pow(max(vec3(0.),mapped),vec3(1.131-.105*night));
    #include <colorspace_fragment>
  }`
