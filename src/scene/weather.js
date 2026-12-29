import * as T from 'three'
import {randomSource} from './shapes.js'
import {noise} from './surfaces.js'
import {clamp} from '../world.js'

// A camera-centred sky keeps the horizon stable on turns and across a long ride.
export function atmosphere(scene){
  scene.userData.season={value:0}
  scene.userData.rainLevel={value:0}
  const wet=scene.userData.surfaceWater={value:0}
  let previous=-1,previousMinute=-1
  const random=randomSource(274)
  const sky=new T.Mesh(new T.SphereGeometry(2950,32,14),new T.ShaderMaterial({
    side:T.BackSide,depthWrite:false,
    uniforms:{horizon:{value:scene.fog.color},high:{value:new T.Color()},sun:{value:new T.Vector3()},
      dusk:{value:0},afterglow:scene.userData.evening,overcast:{value:0},wind:{value:0},pattern:{value:noise}},
    vertexShader:`varying vec3 ray;
      void main(){ray=position;gl_Position=projectionMatrix*vec4(mat3(viewMatrix)*position,1.);gl_Position.z=gl_Position.w;}`,
    fragmentShader:`varying vec3 ray;
      uniform vec3 horizon,high,sun;
      uniform float dusk,overcast,wind,afterglow;
      uniform sampler2D pattern;
      float octave(vec2 p){return texture2D(pattern,p).r;}
      float density(vec2 uv){
        return octave(uv)*.43+octave(uv*2.04)*.254+octave(uv*4.17)*.151+
               octave(uv*8.3)*.086+octave(uv*17.4)*.049+octave(uv*32.)*.03;
      }
      void main(){
        vec3 direction=normalize(ray);
        float height=max(0.,direction.y);
        float cosSun=clamp(dot(direction,sun),-1.,1.);
        float d=length(sun-direction);
        float clear=(1.-overcast)*(1.-dusk);
        // Long paths through the atmosphere lose blue first at low sun.
        // The horizon remains tied to the city's aerial perspective colour.
        float air=1./(.092+height);
        vec3 opticalDepth=vec3(.043,.095,.204)*air;
        vec3 transmission=exp(-opticalDepth);
        float phaseR=.75*(1.+cosSun*cosSun);
        vec3 blue=high*(1.-transmission)*vec3(5.8,4.3,3.26)*phaseR;
        vec3 col=mix(horizon,mix(blue,high,smoothstep(.21,.92,height)),smoothstep(.0,.44,height));
        float g=.79;
        float phaseM=(1.-g*g)/pow(1.+g*g-2.*g*cosSun,1.5);
        vec3 glow=mix(vec3(1.,.91,.76),vec3(1.,.45,.12),afterglow);
        col+=glow*(.031*phaseM+1.66*exp(-63.*d))*clear;
        col+=glow*afterglow*clear*exp(-height*6.)*(.46+.62*cosSun*cosSun);
        vec2 uv=direction.xz/(.105+height)*.0061+vec2(wind*.000071,wind*.000019);
        vec2 highUV=direction.xz/(.095+height)*vec2(.0021,.0071)-wind*vec2(.000021,.000028);
        float cirrus=density(highUV+vec2(.19,.31));
        float veil=smoothstep(.49,.72,cirrus)*smoothstep(.018,.28,height);
        col=mix(col,mix(vec3(.87,.87,.92),vec3(.036,.048,.084),dusk),veil*.35);
        float layer=density(uv);
        float cloud=smoothstep(.512-overcast*.175,.69-overcast*.16,layer)*smoothstep(.012,.16,height);
        float rim=clamp((layer-density(uv+sun.xz*.00175))*3.,-.5,.5);
        vec3 vapor=mix(vec3(.55,.63,.76),vec3(1.29,1.24,1.13),.62+rim);
        vapor*=mix(vec3(1.),vec3(.48,.55,.64),overcast);
        vapor=mix(vapor,vec3(.84,.375,.263)*(.76+rim),afterglow*.83);
        vapor=mix(vapor,vec3(.016,.028,.071)*(.81+rim),dusk);
        float shadow=density(uv+sun.xz*.0054);
        float optical=smoothstep(.49,.77,shadow+.33*(layer-.45));
        vapor*=mix(vec3(1.03,.99,.95),vec3(.62,.71,.83),optical);
        vapor+=glow*clear*pow(max(0.,cosSun),12.)*(1.-optical)*.55;
        col=mix(col,vapor,cloud*.95);
        col+=glow*clear*14.*(1.-smoothstep(.007,.0095,d))*(1.-cloud*.995);
        float stars=smoothstep(.967,.994,octave(direction.xz*.72));
        // The fogged ground reaches the far clipping plane below the
        // horizon in aerial views. Match it before adding the glow above.
        col+=stars*dusk*(1.-cloud)*.64;
        gl_FragColor=vec4(mix(horizon,col,smoothstep(-.022,.036,direction.y)),1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`
  }))
  sky.renderOrder=50
  scene.add(sky)
  const cap=sky.material.uniforms
  scene.userData.sun=cap.sun
  scene.userData.sky=cap.high
  const streaks=1250,pos=new Float32Array(streaks*6)
  for(let i=0;i<pos.length;i+=6){
    pos[i]=random()*48-24;pos[i+1]=random()*30-16;pos[i+2]=random()*48-24
    pos[i+3]=pos[i]+.073;pos[i+4]=pos[i+1]-.62;pos[i+5]=pos[i+2]-.05
  }
  const geom=new T.BufferGeometry()
  geom.setAttribute('position',new T.BufferAttribute(pos,3))
  const rain=new T.LineSegments(geom,new T.LineBasicMaterial({color:0xdff7ff,transparent:true,opacity:.28,depthWrite:false}))
  rain.renderOrder=-1
  rain.layers.set(1)
  scene.add(rain)
  const sunset=new T.Color(0xffbd85),dark=new T.Color(0x182743),indigo=new T.Color(0x465e97)
  const deep=new T.Color(0x080f27)
  return (camera,s,t,dt,night,evening)=>{
    const cloudy=s.weather!=='晴'
    scene.background.set(cloudy?0x9db6c5:0xc4dbea).lerp(sunset,evening*(cloudy?.36:.91)).lerp(dark,night)
    scene.fog.color.copy(scene.background)
    sky.position.copy(camera.position)
    cap.high.value.set(cloudy?0x7a93ac:0x2c80cb).lerp(indigo,evening).lerp(deep,night)
    const hour=clamp((s.minute-360)/720,0,1)*Math.PI
    cap.sun.value.set(Math.cos(hour),.057+Math.sin(hour)*.89,.42).normalize()
    cap.dusk.value=night;cap.overcast.value=cloudy?s.weather==='雨'?1:.78:0
    cap.wind.value=t
    scene.userData.season.value=t
    const amount=s.weather==='雨'?1:0
    scene.userData.rainLevel.value=amount
    // Initial loads and discontinuous tour presets start at equilibrium.
    // During a ride the film fills rapidly, then evaporates on dry pavement.
    if(previous<0||t<previous||Math.abs(s.minute-previousMinute)>8)wet.value=amount
    else wet.value=T.MathUtils.damp(wet.value,amount,amount?.59:cloudy?.043:.084,dt)
    previous=t;previousMinute=s.minute
    rain.visible=s.weather==='雨'
    if(!rain.visible)return
    rain.position.copy(camera.position)
    for(let i=0;i<pos.length;i+=6){
      pos[i+1]-=dt*14
      if(pos[i+1]<-16)pos[i+1]+=30
      pos[i+4]=pos[i+1]-.62
    }
    geom.attributes.position.needsUpdate=true
  }
}
