// All lengths use the same metres as the shore geometry. The crosswind
// capillaries are advected more slowly than the long wind-driven waves.
export const ripples=`
  float bay=texture2D(shoreDepth,(q+vec2(0.,1700.))/vec2(14500.,17500.)).a;
  float openWater=smoothstep(.46,.993,bay);
  float distanceToEye=length(cameraPosition-site);
  float waveTime=season*(1.+.45*rainLevel);
  mat2 winds=mat2(.875,.484,-.484,.875);
  vec2 fetch=winds*q;
  vec2 drift=waveTime*vec2(.00075,.0022);
  float windPocket=texture2D(grain,fetch*.000086-drift*.1).r;
  float swell=texture2D(grain,q*.00086-drift*.28).r;
  float longWave=sin(dot(fetch,vec2(.27,.96))-waveTime*2.17+swell*3.9);
  vec2 crossWave=vec2(
    texture2D(grain,fetch*vec2(.0017,.0058)-drift).r,
    texture2D(grain,fetch*vec2(-.0048,.0153)-drift*2.73).r)-.5;
  vec2 fine=vec2(texture2D(grain,fetch*vec2(.011,.042)-drift*5.27).r,
    texture2D(grain,fetch.yx*vec2(.064,.021)+drift.yx*6.52).r)-.5;
  vec2 slope=vec2(.014,.021)*longWave+crossWave*vec2(.094,.146);
  slope+=fine*vec2(.051,.086)*(1.-smoothstep(45.,220.,distanceToEye));
  slope=transpose(winds)*slope*(.67+.61*windPocket+.36*rainLevel)*(.69+.31*openWater);
  vec3 wave=normalize(vec3(slope.x,1.,slope.y));
  vec3 eye=normalize(cameraPosition-site);
  float cosEye=clamp(dot(wave,eye),.015,1.);
  float fresnel=.0204+.9796*pow(1.-cosEye,5.);
  // Refracted distance through the water column is longer at low angles.
  // The blurred OSM mask approximates the shoreline gradient, not bathymetry.
  float depth=mix(.25,2.84+.74*windPocket,openWater);
  vec3 ray=refract(-eye,wave,1./1.333);
  float pathLength=depth/max(.1,-ray.y);
  vec2 bed=q+ray.xz*pathLength;
  float silt=texture2D(grain,bed*.031).r;
  vec3 shallow=vec3(.156,.169,.091)*(.44+.79*silt);
  vec3 extinction=exp(-vec3(1.26,.72,.84)*pathLength);
  vec3 scatter=mix(vec3(.027,.066,.052),vec3(.024,.079,.066),windPocket);
  diffuseColor.rgb=mix(scatter,shallow,extinction)*(.93+.11*swell);
`

export const waterLight=`
  vec3 rayR=reflect(-eye,wave);
  vec3 reflected=mix(haze,zenith,smoothstep(.0,.67,rayR.y));
  if(plane<-.5&&plane>-1.5){
    vec3 flatRay=reflect(-eye,vec3(0.,1.,0.));
    // Project the perturbed and flat rays into the *same* mirror camera.
    // This keeps wave distortion in world space when the camera rotates.
    float reach=min(64.,distanceToEye*.43);
    vec4 hit=projector*vec4(site+rayR*reach,1.);
    vec4 rest=projector*vec4(site+flatRay*reach,1.);
    vec2 bend=.5*(hit.xy/max(.1,hit.w)-rest.xy/max(.1,rest.w));
    float blur=.26+.52*windPocket+.44*rainLevel+.61*smoothstep(83.,245.,distanceToEye);
    reflected=planar(site,bend,blur,reflected);
  }
  float shine=max(0.,dot(rayR,solar));
  float scale=smoothstep(.0,.16,solar.y);
  vec3 glint=vec3(1.,.83,.59)*(pow(shine,1860.)*5.5+pow(shine,146.)*.18)*sunPower*(.54+.46*scale);
  outgoingLight=mix(outgoingLight,reflected,.055+fresnel*.86)+glint;
`
