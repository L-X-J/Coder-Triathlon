import * as T from 'three'
import {randomSource} from './shapes.js'
import {noise} from './surfaces.js'
import {clamp} from '../world.js'

// A camera-centred sky keeps the horizon stable on turns and across a long ride.
export function atmosphere(scene){
  scene.userData.season={value:0}
  scene.userData.rainLevel={value:0}
  const random=randomSource(274)
  const sky=new T.Mesh(new T.SphereGeometry(2950,32,14),new T.ShaderMaterial({
    side:T.BackSide,depthWrite:false,
    uniforms:{horizon:{value:scene.fog.color},high:{value:new T.Color()},sun:{value:new T.Vector3()},
      dusk:{value:0},overcast:{value:0},wind:{value:0},pattern:{value:noise}},
    vertexShader:`varying vec3 ray;
      void main(){ray=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader:`varying vec3 ray;
      uniform vec3 horizon,high,sun;
      uniform float dusk,overcast,wind;
      uniform sampler2D pattern;
      float octave(vec2 p){return texture2D(pattern,p).r;}
      void main(){
        vec3 direction=normalize(ray);
        float height=max(0.,direction.y);
        vec3 col=mix(horizon,high,smoothstep(0.,.52,height));
        float d=length(sun-direction);
        vec3 glow=mix(vec3(1.,.87,.61),vec3(.5,.69,.93),dusk);
        col+=glow*(.25*exp(-5.*d)+(1.-smoothstep(.044,.047,d)))*(1.-overcast);
        vec2 uv=direction.xz/(.23+height)*.0085+vec2(wind*.00013,0.);
        float textureCloud=octave(uv)*.51+octave(uv*2.04)*.27+octave(uv*4.17)*.145+octave(uv*10.2)*.075;
        float cloud=smoothstep(.475-overcast*.16,.68-overcast*.15,textureCloud)*smoothstep(.007,.15,height);
        vec3 vapor=mix(vec3(.71,.8,.86),vec3(1.1,1.035,.94),smoothstep(.57,.73,textureCloud));
        vapor*=mix(vec3(1.),vec3(.54,.63,.74),overcast);
        vapor=mix(vapor,mix(vec3(.84,.32,.23),vec3(.027,.044,.103),smoothstep(.22,1.,dusk)),smoothstep(0.,.48,dusk));
        col=mix(col,vapor,cloud*.9);
        float stars=smoothstep(.967,.994,octave(direction.xz*.72));
        gl_FragColor=vec4(col+stars*dusk*(1.-cloud)*.64,1.);
        #include <colorspace_fragment>
      }`
  }))
  sky.renderOrder=50
  scene.add(sky)
  const cap=sky.material.uniforms
  const streaks=780,pos=new Float32Array(streaks*6)
  for(let i=0;i<pos.length;i+=6){
    pos[i]=random()*152-76;pos[i+1]=random()*96-54;pos[i+2]=random()*152-76
    pos[i+3]=pos[i]+.35;pos[i+4]=pos[i+1]-2.5;pos[i+5]=pos[i+2]-.22
  }
  const geom=new T.BufferGeometry()
  geom.setAttribute('position',new T.BufferAttribute(pos,3))
  const rain=new T.LineSegments(geom,new T.LineBasicMaterial({color:0xdff7ff,transparent:true,opacity:.55,depthWrite:false}))
  scene.add(rain)
  const sunset=new T.Color(0xffbd85),dark=new T.Color(0x14243f),indigo=new T.Color(0x365994)
  const deep=new T.Color(0x080f27)
  return (camera,s,t,dt,night,evening)=>{
    const cloudy=s.weather!=='晴'
    scene.background.set(cloudy?0x9db6c5:0xc8e3ec).lerp(sunset,evening*.86).lerp(dark,night)
    scene.fog.color.copy(scene.background)
    sky.position.copy(camera.position)
    cap.high.value.set(cloudy?0x7a93ac:0x3889ce).lerp(indigo,evening).lerp(deep,night)
    cap.sun.value.set(clamp((700-s.minute)/400,-1,1),.1+Math.max(0,Math.sin((s.minute-360)*.0043))*.67,.36).normalize()
    cap.dusk.value=night;cap.overcast.value=cloudy?.92:0
    cap.wind.value=t
    scene.userData.season.value=t
    scene.userData.rainLevel.value=s.weather==='雨'?1:0
    rain.visible=s.weather==='雨'
    if(!rain.visible)return
    rain.position.copy(camera.position)
    for(let i=0;i<pos.length;i+=6){
      pos[i+1]-=dt*63
      if(pos[i+1]<-54)pos[i+1]+=96
      pos[i+4]=pos[i+1]-2.5
    }
    geom.attributes.position.needsUpdate=true
  }
}
