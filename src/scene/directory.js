import * as T from 'three'
import {batch} from './shapes.js'

// Original campaign graphics. The wall signs have real frames, distance
// mipmaps and a light level independent of their daytime print reflectance.
export function displays(scene,night){
  const page=document.createElement('canvas'),tile=640
  page.width=3*tile;page.height=3*tile
  const c=page.getContext('2d')
  const labels=[
    ['湖 滨','H U B I N   ·   H A N G Z H O U','#172932','#417782','#ebdcb9'],
    ['西 子 望 月','W E S T   L A K E   ·   艺 术 季','#633325','#ae6750','#ffe1af'],
    ['绫 罗','S I L K   /   H A N G Z H O U','#32232e','#714157','#f2e8e4'],
    ['山 水 之 间','H A N G Z H O U   ·   E X P O','#142e30','#718474','#e6d5a3'],
    ['武 林','W U L I N   ·   广 场','#121c2c','#494f67','#dedac6'],
    ['澜 庭','H O T E L','#222323','#604d39','#dec89c'],
    ['地 库 入 口    ↓','P','#1e3939','#284247','#e8eddc'],
    ['服 务 中 心','S E R V I C E','#233642','#3b6670','#e8eddc'],
    ['江 南','J I A N G N A N','#255342','#638773','#fff3d8']
  ]
  for(let i=0;i<labels.length;i++){
    c.save();c.translate(i%3*tile,Math.floor(i/3)*tile)
    const [title,sub,base,light,ink]=labels[i]
    const gradient=c.createLinearGradient(0,0,400,640)
    gradient.addColorStop(0,base);gradient.addColorStop(.72,light);gradient.addColorStop(1,base)
    c.fillStyle=gradient;c.fillRect(0,0,tile,tile)
    c.textAlign='center';c.textBaseline='middle';c.fillStyle=ink;c.strokeStyle=ink
    if(i===6){
      c.font='bold 100px "PingFang SC",sans-serif'
      c.scale(1,3.7)
      c.fillText('P   地库入口   ↓',320,90,520)
    }else{
      c.save();c.globalAlpha=.64
      c.beginPath();c.arc(460,354,88,0,Math.PI*2);c.fill()
      for(let j=0;j<47;j++){
        c.lineWidth=1.6;c.beginPath()
        c.moveTo(0,438+j*3)
        c.bezierCurveTo(210,320+j*1.2,290,692-j*4,640,377+j*4)
        c.stroke()
      }
      c.restore()
      c.font='600 78px "Songti SC",serif';c.fillText(title,320,176,484)
      c.font='500 20px "PingFang SC",sans-serif';c.fillText(sub,320,257,480)
      c.lineWidth=2;c.strokeRect(17,17,606,606)
    }
    c.restore()
  }
  const map=new T.CanvasTexture(page)
  map.colorSpace=T.SRGBColorSpace;map.anisotropy=4
  const material=new T.MeshLambertMaterial({map})
  material.onBeforeCompile=shader=>{
    shader.uniforms.streetNight=night
    shader.vertexShader=shader.vertexShader.replace('#include <uv_vertex>',`
      #include <uv_vertex>
      vMapUv=instanceColor.xy+(uv-.5)*.329;
    `).replace('#include <color_vertex>','vColor=vec3(1.);')
    shader.fragmentShader='uniform float streetNight;\n'+shader.fragmentShader.replace('#include <emissivemap_fragment>',`
      #include <emissivemap_fragment>
      totalEmissiveRadiance+=diffuseColor.rgb*(.29+1.55*streetNight);
    `)
  }
  const draw=batch(scene,new T.PlaneGeometry(),material,470,480,true)
  const inks=labels.map((_,i)=>new T.Color((i%3+.5)/3,1-(Math.floor(i/3)+.5)/3,1))
  const put=(x,y,z,w,h,slot,a,bounds)=>draw(x,y,z,w,h,1,inks[slot],a,bounds)
  put.finish=draw.finish
  return put
}
