import * as T from 'three'

// Collect actual building solids as the district batches are created. Index
// them once, independently of visibility, so a wall behind the eye still
// colours the pavement. One texel is two metres on the street.
const n=128,step=2,reach=32,span=n*step
export function streetIrradiance(scene){
  const {sun,quality,software}=scene.userData
  if(software)return
  const bins=new Map()
  const grid=new Float32Array(n*n*8),pixels=new Uint8Array(n*n*8)
  const map=new T.DataTexture(pixels,n,n*2)
  map.magFilter=map.minFilter=T.LinearFilter
  const center=new T.Vector2(1e6,1e6),direction=new T.Vector3()
  const color=new T.Color()
  scene.userData.bounceGrid={value:map}
  scene.userData.bounceOrigin={value:center}
  scene.userData.wall=(x,y,z,w,h,d,rgb,angle=0)=>{
    if(y-h*.5>6||h<5)return
    const c=Math.cos(angle),s=Math.sin(angle)
    color.set(rgb)
    const wall={x,z,u:w*.5,v:d*.5,c,s,h:y+h*.5,
      rx:(Math.abs(w*c)+Math.abs(d*s))*.5+reach,rz:(Math.abs(w*s)+Math.abs(d*c))*.5+reach,
      r:color.r,g:color.g,b:color.b}
    const id=Math.floor(x/span)*256+Math.floor(z/span)
    if(!bins.has(id))bins.set(id,[])
    bins.get(id).push(wall)
  }
  function splat({x,z,u,v,c,s,h,rx,rz,r,g,b}){
    const dx=x-center.x,dz=z-center.y
    const a=Math.max(0,Math.floor((dx-rx)/step+n/2)),e=Math.min(n,Math.ceil((dx+rx)/step+n/2))
    const j=Math.max(0,Math.floor((dz-rz)/step+n/2)),k=Math.min(n,Math.ceil((dz+rz)/step+n/2))
    if(e<=a||k<=j)return
    for(let row=j;row<k;row++)for(let col=a;col<e;col++){
      const X=(col+.5-n/2)*step-dx,Z=(row+.5-n/2)*step-dz
      const p=X*c-Z*s,q=X*s+Z*c
      let nx=p-Math.max(-u,Math.min(u,p)),nz=q-Math.max(-v,Math.min(v,q))
      if(!nx&&!nz){
        if(u-Math.abs(p)<v-Math.abs(q))nx=p<0?-1:1
        else nz=q<0?-1:1
      }
      const d2=nx*nx+nz*nz
      if(d2>=reach*reach)continue
      const distance=Math.sqrt(d2),length=Math.max(.001,distance)
      const ax=(nx*c+nz*s)/length,az=(nz*c-nx*s)/length
      const angular=h/(h+distance)*Math.min(1,(u+v)/(distance+3))
      const w=angular*(1-distance/reach)**2
      const L=w*(.18+Math.max(0,ax*direction.x+az*direction.z)*1.62)
      const index=(row*n+col)*8
      grid[index]+=r*L;grid[index+1]+=g*L;grid[index+2]+=b*L
      grid[index+3]+=w
      grid[index+4]-=ax*w;grid[index+5]-=az*w;grid[index+6]+=w*h
      grid[index+7]+=angular*(1-distance/reach)
    }
  }
  scene.userData.updateIrradiance=anchor=>{
    if(quality.value<2)return
    if(Math.abs(anchor.x-center.x)<36&&Math.abs(anchor.y-center.y)<36&&direction.distanceToSquared(sun.value)<.002)return
    center.set(Math.round(anchor.x/step)*step,Math.round(anchor.y/step)*step)
    direction.copy(sun.value)
    grid.fill(0)
    const ix=Math.floor(center.x/span),iz=Math.floor(center.y/span)
    for(let i=ix-1;i<=ix+1;i++)for(let j=iz-1;j<=iz+1;j++){
      const walls=bins.get(i*256+j)
      if(walls)for(const wall of walls)splat(wall)
    }
    for(let i=0;i<n*n;i++){
      const a=i*4,b=a+n*n*4,j=i*8
      const w=Math.max(.00001,grid[j+3]),scale=255/Math.max(1,w*1.35)
      for(let k=0;k<3;k++)pixels[a+k]=Math.min(255,grid[j+k]*scale)
      pixels[a+3]=Math.min(255,grid[j+7]*153)
      pixels[b]=128+127*grid[j+4]/w
      pixels[b+1]=128+127*grid[j+5]/w
      pixels[b+2]=Math.min(255,2*grid[j+6]/w)
      pixels[b+3]=Math.min(255,w*255)
    }
    map.needsUpdate=true
  }
  map.needsUpdate=true
}

// Texture top and bottom encode an incident colour/sky mask and the first
// horizontal moment, mean roof height and confidence, respectively.
export const cachePars=`
  uniform sampler2D bounceGrid;
  uniform vec2 bounceOrigin;
  uniform float bounceDay,bounceNight;
`
export const irradianceTransfer=`
  #if defined(RE_IndirectDiffuse)
    if(streetTier>1.){
      vec3 worldN=inverseTransformDirection(geometryNormal,viewMatrix);
      vec3 at=cameraPosition+transpose(mat3(viewMatrix))*geometryPosition;
      vec2 coord=(at.xz-bounceOrigin+worldN.xz*.83)/256.;
      float edge=1.-smoothstep(.34,.49,max(abs(coord.x),abs(coord.y)));
      if(edge>0.){
        vec2 uv=(coord+.5)*vec2(1.,.5);
        vec4 wall=texture2D(bounceGrid,uv);
        vec4 direction=texture2D(bounceGrid,uv+vec2(0.,.5));
        float below=1.-smoothstep(direction.z*76.,direction.z*128.+2.,at.y);
        float cover=wall.a*below*edge;
        vec2 inward=direction.rg*2.-1.;
        float facing=clamp(dot(worldN.xz,inward)+.78*worldN.y,.0,1.);
        float sky=1.-cover*(.32+.24*facing);
        irradiance*=sky;
        iblIrradiance*=sky;
        vec3 reflected=wall.rgb*(.23+.84*bounceDay);
        vec3 shop=vec3(.35,.186,.074)*wall.a*bounceNight*direction.a;
        irradiance+=edge*below*(facing+.16)*(reflected*(1.-bounceNight)+shop);
      }
    }
  #endif
`
