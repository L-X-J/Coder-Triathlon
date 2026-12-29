import * as T from 'three'
import {noise} from './surfaces.js'
import {environment} from './materials.js'

// Anchor the rain to the sloping pane between the A-pillars. Positions
// on the glass are in metres, so turning the camera also turns the sweep.
export function windshield(data){
  const {season,rainLevel,night}=data
  const pane=new T.BufferGeometry()
  pane.setAttribute('position',new T.Float32BufferAttribute([
    4.04,3.1,-3.06, 4.04,3.1,3.06, 1.91,6.11,2.58, 1.91,6.11,-2.58
  ],3))
  pane.setIndex([0,1,2,0,2,3])
  const material=new T.ShaderMaterial({
    transparent:true,side:T.DoubleSide,depthWrite:false,forceSinglePass:true,
    uniforms:{time:season,rain:rainLevel,night,dirt:{value:noise}},
    vertexShader:`
      varying vec2 glass;
      varying vec3 site,face;
      void main(){
        glass=vec2(position.z*.26,(position.y-3.1)*.342);
        site=(modelMatrix*vec4(position,1.)).xyz;
        face=mat3(modelMatrix)*vec3(.994,1.,.028*position.z);
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
      }`,
    fragmentShader:`
      #include <common>
      varying vec2 glass;
      varying vec3 site,face;
      uniform sampler2D dirt;
      uniform float time,rain,night;

      // The two arms share a motor. Return blade coverage and how much
      // water has accumulated since this point was last swept.
      vec2 wiper(vec2 p,float reach,float phase){
        float radius=length(p);
        float angle=atan(p.y,p.x);
        float limit=1.74;
        float sweep=limit*(.5-.5*cos(phase*6.283));
        float crossTrack=abs(sin(angle-sweep)*radius);
        float width=mix(.0038,.008,smoothstep(.23,.26,radius));
        width+=.004*(1.-smoothstep(.016,.028,abs(radius-.29)));
        float blade=1.-smoothstep(width-.001,width+.002,crossTrack);
        blade*=step(abs(angle-sweep),1.5)*step(radius,reach);
        float wiped=smoothstep(.108,.132,radius)*(1.-smoothstep(reach-.006,reach,radius));
        wiped*=step(0.,angle)*step(angle,limit);
        float pass=acos(clamp(1.-2.*angle/limit,-1.,1.))/6.283;
        float age=min(fract(phase-pass),fract(phase+pass));
        return vec2(blade,mix(1.,.04+.82*age,wiped));
      }

      vec3 random3(vec2 cell){
        vec3 p=fract(cell.xyx*vec3(.1031,.103,.0973));
        p+=dot(p,p.yxz+33.33);
        return fract((p.xxy+p.yzz)*p.zyx);
      }
      vec2 droplets(vec2 uv,float water,float density){
        vec3 rnd=random3(floor(uv));
        vec2 d=fract(uv)-.17-.66*rnd.xy;
        float age=fract(time*(.27+.27*rnd.x)+rnd.y);
        d.y+=.17*age*age;
        d.y*=.79;
        float r=length(d)/(.037+.092*rnd.z);
        float amount=smoothstep(.0,.19,age)*(1.-smoothstep(.85,1.,age));
        amount*=smoothstep(rnd.z-.16,rnd.z+.09,density*water);
        float edge=(1.-smoothstep(.67,1.1,r))*amount;
        float spec=smoothstep(-.063,.049,-d.y+d.x*.32)*smoothstep(.12,.74,r);
        return vec2(edge*spec,edge);
      }

      void main(){
        float shade=smoothstep(.896,1.033,glass.y);
        vec3 ray=normalize(site-cameraPosition);
        vec3 lens=normalize(face);
        float border=smoothstep(.42,.74,abs(glass.x));
        float dust=smoothstep(.68,.98,texture2D(dirt,glass*2.4).r);
        float grazing=pow(1.-clamp(dot(ray,lens),.0,1.),4.);
        vec3 bounce=reflectAt(reflect(ray,lens),1.41,site);
        float alpha=.032+shade*.26+border*.033+.066*grazing;
        vec4 result=vec4(.009+.56*bounce,alpha+.025*dust*border);
        if(rain>.5){
          float phase=fract(time*.59);
          vec2 a=wiper(glass-vec2(-.50,.091),.91,phase);
          vec2 b=wiper(glass-vec2(.052,.091),.708,phase);
          float water=min(a.y,b.y);
          vec2 beads=droplets(glass*31.,water,.87)+droplets(glass*65.+.43,water,.48)*.77;
          vec3 sky=mix(vec3(.83,.91,1.),vec3(.28,.39,.55),night);
          result.rgb=mix(result.rgb,sky,clamp(beads.x*1.86,0.,1.));
          result.a=min(1.,result.a+beads.y*.64);
          result=mix(result,vec4(.005,.009,.012,1.),max(a.x,b.x));
        }
        gl_FragColor=result;
        #include <colorspace_fragment>
      }`
  })
  material.onBeforeCompile=shader=>environment(shader,data)
  return new T.Mesh(pane,material)
}
