import * as T from 'three'
import {environment} from './materials.js'

// One draw per city cell. A room is one repeat of the wall coordinates.
// Project the sight line through its window onto the back, sides and floor.
const room=`
  uniform float cityMinute;
  float windowSeed(vec2 p){
    vec3 q=fract(p.xyx*vec3(.1031,.103,.0973));
    q+=dot(q,q.yzx+33.33);
    return fract((q.x+q.y)*q.z);
  }
  vec3 interiorRoom(vec2 uv,vec3 ray,vec3 outward,float id){
    vec3 origin=vec3(uv,0.);
    vec3 dir=vec3(dot(ray,cross(vec3(0.,1.,0.),outward)),ray.y,max(.01,-dot(ray,outward)));
    vec3 hit=(step(vec3(0.),dir)-origin)/mix(min(dir,vec3(-.00001)),max(dir,vec3(.00001)),step(0.,dir));
    vec3 wall=origin+min(min(hit.x,hit.y),hit.z)*dir;
    float ceiling=step(hit.y,hit.z)*step(hit.y,hit.x)*step(.0,dir.y);
    float back=step(hit.z,min(hit.x,hit.y));
    float corner=min(min(wall.x,1.-wall.x),min(wall.y,1.-wall.y));
    float light=mix(.15,.68,ceiling)+back*.24+corner*.3;
    float jamb=step(hit.x,min(hit.y,hit.z));
    light+=jamb*.14;
    // Cabinets, suspended lights and desks at different depths in the room.
    float object=step(wall.y,.15+.28*fract(6.*id))*step(.42+id*.23,wall.z);
    light*=1.-object*.74;
    vec3 desk=origin+(.46+id*.25)*dir/dir.z;
    float x=.27+.45*fract(id*17.);
    float table=step(abs(desk.x-x),.26)*step(abs(desk.y-.277),.021);
    float screen=step(abs(desk.x-x-.044),.097)*step(abs(desk.y-.39),.059);
    float lamp=step(abs(desk.x-x+.17),.049)*step(abs(desk.y-.45),.064);
    float legs=step(abs(abs(desk.x-x)-.213),.018)*step(desk.y,.27);
    float chair=step(abs(desk.x-x-.176),.076)*step(abs(desk.y-.216),.12);
    float inside=step(.0,min(desk.x,desk.y))*step(max(desk.x,desk.y),1.);
    light*=1.-.84*max(max(legs,chair),max(table,screen))*step(.35,fract(id*67.))*inside;
    light+=lamp*.33*step(.58,fract(id*15.));
    light+=ceiling*step(abs(wall.x-.5),.25)*step(abs(wall.z-.53),.084)*.65;
    light*=.37+.63*smoothstep(.02,.36,wall.y);
    return vec3(light)*mix(vec3(1.1,1.,.78),vec3(.73,.92,1.06),fract(id*29.));
  }
`
const walls=`
  #include <color_fragment>
  vec2 w=fract(wall);
  vec2 px=max(vec2(.008),fwidth(wall)*.56);
  float distant=smoothstep(.18,.61,max(px.x,px.y));
  float detail=1.-smoothstep(.054,.19,px.x+px.y);
  float curtainWall=business;
  float strips=(1.-curtainWall)*step(26.,height)*step(.82,building);
  vec2 cell=floor(wall);
  float lit=windowSeed(cell+building*79.);
  float level=windowSeed(vec2(cell.y,building*211.));
  float bay=windowSeed(vec2(floor(cell.x/mix(2.,5.,business)),cell.y)+building*33.);
  // Adjacent offices share switches. Apartments are occupied later and
  // turn off at different times. Smooth thresholds avoid clock-step flashes.
  float localTime=cityMinute+44.*(level-.5);
  float work=1.-smoothstep(1070.,1320.,localTime);
  float home=smoothstep(1020.,1170.,localTime)*(1.-smoothstep(1290.,1450.,localTime));
  float occupancy=mix(.13+.49*home,.12+.55*work,business);
  float grouped=mix(.19*level+.29*bay+.52*lit,.49*level+.37*bay+.14*lit,business);
  float powered=smoothstep(grouped-.034,grouped+.04,occupancy);
  float pane=0.;
  vec3 roomLight=vec3(0.);
  if(roof<.5){
    vec3 normalW=inverseTransformDirection(normalize(vNormal),viewMatrix);
    vec3 viewRay=inverseTransformDirection(-normalize(vViewPosition),viewMatrix);
    vec2 rim=.5-abs(w-vec2(.5,.49));
    vec2 pad=mix(vec2(.137,.162),vec2(.024,.055),curtainWall);
    pad=mix(pad,vec2(.033,.189),strips);
    vec2 edge=smoothstep(-px,px,rim-pad+.026);
    float recess=edge.x*edge.y;
    edge=smoothstep(-px,px,rim-pad-.011);
    pane=mix(edge.x*edge.y,mix(.46,.79,curtainWall),distant);
    recess=mix(recess,pane,distant);
    float strip=step(.74,fract(building*16.));
    float mullion=1.-smoothstep(.005,.014,min(abs(w.x-.5),abs(abs(w.x-.5)-.21)+.2*(1.-strip)));
    float bar=1.-smoothstep(.004,.014,abs(w.y-.724));
    float metal=max(mullion,bar*.91)*detail;
    vec2 local=clamp((w-pad)/(1.-2.*pad),.001,.999);
    vec3 room=interiorRoom(local,viewRay,normalW,lit);
    float blinds=step(.51,lit)*smoothstep(.33,.36,local.y-(.87-mix(lit,bay,.51))*1.3);
    blinds*=mix(.48,1.,business);
    float slat=.78+.22*smoothstep(.32,.58,fract(local.y*24.))*detail;
    float curtain=step(.52,fract(lit*13.))*step(.19+lit*.22,abs(local.x-.5));
    float folds=.71+.27*sin(local.x*71.)*detail;
    room=mix(room,vec3(.56,.519,.48)*folds,curtain);
    room=mix(room,vec3(.48,.48,.47)*slat,blinds);
    float fin=(1.-smoothstep(.004,.014,min(w.x,1.-w.x)))*detail;
    float band=(1.-smoothstep(.004,.013,min(w.y,1.-w.y)))*detail;
    vec3 base=diffuseColor.rgb;
    #ifdef STONE_MAP
      vec3 stain=texture2D(masonry,wall*.53+building).rgb;
      float runs=texture2D(masonry,wall*vec2(2.77,.123)+building).g;
      float below=1.-smoothstep(0.,.67,mod(pad.y-w.y,1.));
      float corner=1.-smoothstep(.0,.069,abs(rim.x-pad.x));
      base*=clamp(.54+stain*2.63,.56,1.33);
      base*=1.-below*(.18+.36*corner)*clamp(.77-runs*2.3,.0,1.);
      vec2 panelUV=wall*vec2(3.,4.);
      vec2 joint=abs(fract(panelUV)-.5);
      float seam=smoothstep(.472,.499,max(joint.x,joint.y))*detail;
      float patch=step(.93,windowSeed(floor(wall*vec2(1.4,2.))+building*74.));
      float oxidised=(1.-business)*(.14+.63*building);
      float skirt=1.-smoothstep(.01,2.75,face.y*height);
      float runoff=texture2D(masonry,wall*vec2(1.15,.047)+building).g;
      base*=1.-oxidised*clamp(.72-runoff*2.74,0.,.64)*(.41+.49*below+skirt);
      base*=1.-.24*wetness*(.78+stain.g)-seam*.14+patch*.092;
    #endif
    base=mix(base,vec3(.14,.17,.18),strips*.48);
    base*=1.-.065*step(.75,fract(floor(wall.x)*.192+building));
    base*=1.-.24*band-.17*fin;
    base*=1.-detail*(1.-curtainWall)*(.17*exp(-19.*abs(w.y-.923))+.31*exp(-19.*abs(w.y-.119)));
    base*=.55+.45*smoothstep(.0,4.2,face.y*height);
    float sill=step(.015,w.y-pad.y)*step(w.y-pad.y,.046)*detail;
    base+=sill*vec3(.17,.16,.149);
    vec3 glass=room*vec3(.15,.186,.204)*(.74+lit*.4);
    glass=mix(glass,vec3(.037,.075,.092),distant);
    diffuseColor.rgb=mix(base,vec3(.026,.035,.043),recess);
    pane*=1.-metal;
    diffuseColor.rgb=mix(diffuseColor.rgb,glass,pane);
    float illuminated=powered*(.43+.91*bay)*(.55+.63*fract(lit*31.));
    vec3 warm=mix(vec3(1.66,.74,.27),vec3(1.38,1.02,.68),bay);
    vec3 cold=mix(vec3(.83,1.08,1.19),vec3(1.13,1.02,.89),level);
    vec3 lamp=mix(warm,cold,clamp(business*.68+.34*lit,0.,1.));
    roomLight=room*lamp*illuminated*pane;
    roomLight=mix(roomLight,lamp*(.019+.162*occupancy),distant);
  }else diffuseColor.rgb*=.78;
`
const glass=`
  if(pane>.0){
    vec3 eye=normalize(vViewPosition);
    vec3 ray=inverseTransformDirection(reflect(-eye,normal),viewMatrix);
    float rim=pow(1.-clamp(dot(eye,normal),0.,1.),3.);
    // Tiny panel-to-panel changes break up the reflected street silhouette.
    vec2 barrel=(w-.5)*(1.-distant);
    ray.y+=(lit-.5)*.019+(.012+.026*dot(barrel,barrel))*barrel.y;
    ray.xz+=barrel.x*.028*vec2(ray.z,-ray.x);
    vec3 env=reflectStreet(normalize(ray),.62+distant*2.4+lit*.44);
    env*=mix(vec3(.82,.95,1.),vec3(.62,.87,.95),curtainWall);
    // Keep a coherent glass coating across floors. At skyline distance
    // the area-filtered panes would otherwise average to one flat colour.
    float shaft=smoothstep(17.,49.,height);
    float coating=fract(building*9.437);
    vec3 tint=mix(vec3(.48,.67,.76),vec3(1.14,1.08,.94),coating);
    tint*=.58+.43*smoothstep(.02,.83,face.y);
    float jamb=min(face.x,1.-face.x);
    float edge=1.-smoothstep(.02,.08,jamb);
    float riser=smoothstep(.957,.966,face.y);
    float variation=.65+.44*fract(building*7.61);
    env*=mix(vec3(1.),tint*variation*(1.-.42*edge-.24*riser),shaft);
    float sheen=.264+.56*rim+.18*curtainWall;
    float overhang=.66+.34*smoothstep(.008,.104,1.-w.y);
    env*=mix(1.,overhang,detail);
    outgoingLight=mix(outgoingLight,env,pane*sheen*(1.-.36*streetNight));
    outgoingLight+=roomLight*streetNight;
  }
  #include <opaque_fragment>
`
export function facade(scene){
  const material=new T.MeshStandardMaterial({roughness:.81})
  const {plaster}=scene.userData.maps
  if(plaster)material.defines={STONE_MAP:1}
  material.onBeforeCompile=shader=>{
    environment(shader,scene.userData)
    if(plaster)shader.uniforms.masonry=plaster
    shader.uniforms.cityMinute=scene.userData.minute??{value:540}
    const vary='varying vec2 wall,face; varying float roof,building,height,business;\n'
    shader.vertexShader=vary+shader.vertexShader.replace('#include <begin_vertex>',`
      #include <begin_vertex>
      vec3 extent=vec3(length(instanceMatrix[0].xyz),length(instanceMatrix[1].xyz),length(instanceMatrix[2].xyz));
      roof=abs(normal.y);
      height=extent.y-1.56;
      face=vec2(uv.x,(uv.y*extent.y-1.56)/height);
      building=fract(instanceMatrix[3].x*.304+instanceMatrix[3].z*.071);
      // Blue-grey architectural glass and pale residential masonry have
      // distinct base reflectances, including the secondary skyline.
      business=step(instanceColor.r+.048,instanceColor.b);
      wall=face*max(vec2(1.),floor(vec2(abs(normal.x)>.5?extent.z:extent.x,height)/vec2(3.3,3.4)+.0001));`)
    shader.fragmentShader=vary+'uniform sampler2D masonry;\n'+room+shader.fragmentShader
      .replace('#include <color_fragment>',walls)
      .replace('#include <roughnessmap_fragment>',`
        #include <roughnessmap_fragment>
        roughnessFactor=mix(.81-.16*wetness,.13+lit*.074,pane);`)
      .replace('#include <opaque_fragment>',glass)
  }
  return material
}
