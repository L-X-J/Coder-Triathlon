import * as T from 'three'
import {environment} from './materials.js'

// One draw per city cell. A room is one repeat of the wall coordinates.
// Project the sight line through its window onto the back, sides and floor.
const room=`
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
    light*=1.-.84*max(table,screen)*step(.41,fract(id*67.));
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
  float curtainWall=step(34.,height)*step(.24,building);
  float strips=(1.-curtainWall)*step(.66,building);
  float lit=fract(sin(dot(floor(wall),vec2(5.621,45.775))+building)*6554.37);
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
    float blinds=step(.54,lit)*smoothstep(.33,.36,local.y-(.87-lit)*1.3);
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
      base*=1.-.24*wetness*(.78+stain.g);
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
    float illuminated=step(.56,lit)*(.36+1.04*fract(lit*43.));
    roomLight=room*mix(vec3(1.56,.77,.26),vec3(.83,1.09,1.24),step(.89,lit))*illuminated*pane;
    roomLight=mix(roomLight,vec3(.075,.052,.035),distant);
  }else diffuseColor.rgb*=.78;
`
const glass=`
  if(pane>.0){
    vec3 eye=normalize(vViewPosition);
    vec3 ray=inverseTransformDirection(reflect(-eye,normal),viewMatrix);
    float rim=pow(1.-clamp(dot(eye,normal),0.,1.),3.);
    // Tiny panel-to-panel changes break up the reflected street silhouette.
    ray.y+=(lit-.5)*.036+(w.x-.5)*.012;
    vec3 env=reflectStreet(normalize(ray),.62+distant*2.4+lit*.44);
    env*=mix(vec3(.82,.95,1.),vec3(.62,.87,.95),curtainWall);
    float sheen=.35+.47*rim+.12*curtainWall;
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
    const vary='varying vec2 wall,face; varying float roof,building,height;\n'
    shader.vertexShader=vary+shader.vertexShader.replace('#include <begin_vertex>',`
      #include <begin_vertex>
      vec3 extent=vec3(length(instanceMatrix[0].xyz),length(instanceMatrix[1].xyz),length(instanceMatrix[2].xyz));
      roof=abs(normal.y);
      height=extent.y-1.56;
      face=vec2(uv.x,(uv.y*extent.y-1.56)/height);
      building=fract(instanceMatrix[3].x*.304);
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
