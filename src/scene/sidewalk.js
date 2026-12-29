import * as T from 'three'
import {along,roads} from '../world.js'
import {batch,bake,bar,drum,box} from './shapes.js'

function shelter(){
  const g=new T.Group(),steel=0x27383d,edge=0xc1bda5
  for(const x of [-2.8,-.52,2.8]){
    box(g,steel,x,1.245,-.31,.116,2.49,.12)
    box(g,edge,x,.16,-.31,.19,.32,.22)
    bar(g,steel,[x,1.91,-.31],[x,2.44,.76],.044)
  }
  box(g,steel,0,2.48,0,6.2,.11,1.58).rotation.x=.028
  box(g,0x91ac9e,0,2.542,0,6.05,.038,1.45).rotation.x=.028
  box(g,edge,0,2.457,.792,6.18,.037,.021)
  for(const z of [-.14,.02,.18])box(g,0x836444,1.09,.49,z,2.76,.065,.131)
  for(const x of [.03,2.15])box(g,steel,x,.22,.06,.094,.44,.36)
  box(g,0x275951,-1.67,1.35,-.26,2.06,1.66,.13)
  box(g,0xf3e8ca,-1.67,1.26,-.18,1.93,1.34,.031)
  for(let i=0;i<6;i++){
    const y=1.78-i*.201
    box(g,i%3?0x2a636c:0x953521,-2.39,y,-.16,.31,.106,.026)
    box(g,steel,-1.485,y,-.16,1.28,.03,.022)
    for(let j=0;j<10;j++)box(g,0x627673,-2+j*.12,y,-.141,.05,.06,.02)
  }
  return bake(g)
}

function coffee(){
  const g=new T.Group(),wood=0x9c6848,metal=0x38312b
  drum(g,wood,0,.73,0,.333,.333,.051)
  drum(g,metal,0,.361,0,.034,.045,.69)
  drum(g,metal,0,.025,0,.215,.235,.05)
  for(const s of [-1,1]){
    const x=s*.582
    drum(g,wood,x,.442,0,.193,.201,.058)
    for(const i of [-1,1]){
      bar(g,metal,[x+.15*s,0,.13*i],[x+.22*s,.799,.13*i],.019)
      bar(g,metal,[x-.144*s,0,.13*i],[x-.119*s,.443,.13*i],.019)
    }
    box(g,wood,x+.22*s,.745,0,.039,.162,.351)
    drum(g,0xf3e4d2,s*.13,.817,0,.044,.034,.121)
    drum(g,metal,s*.13,.885,0,.046,.046,.019)
  }
  bar(g,metal,[0,.76,0],[0,2.58,0],.023)
  drum(g,0x477366,0,2.34,0,.06,1.035,.45,10)
  drum(g,0x285349,0,2.094,0,1.035,1.035,.056,10)
  return bake(g)
}

function utilities(){
  const g=new T.Group()
  for(const [x,c] of [[-.236,0x3b7261],[.236,0x45576b]]){
    box(g,c,x,.41,0,.437,.77,.404)
    box(g,0x181e1d,x,.664,.207,.32,.137,.029)
    box(g,0xaaa88c,x,.809,0,.461,.046,.433)
    box(g,0xf3f1dc,x,.45,.211,.141,.152,.017)
    box(g,c,x,.45,.224,.074,.089,.015)
  }
  return bake(g)
}

function roadwork(){
  const g=new T.Group(),steel=0x797c79
  for(const i of [-1,1]){
    box(g,steel,i*1.61,.68,0,.084,1.36,.094)
    box(g,0x354146,i*1.61,.082,0,.39,.16,.48)
    drum(g,0xc65423,i*1.61,1.39,0,.076,.077,.13)
  }
  box(g,0x2d727e,0,.741,0,3.17,1.01,.067)
  for(let j=-6;j<=6;j++)box(g,0xf3e7cc,j*.239,.297,0,.123,.154,.071).rotation.z=-.42
  for(const s of [-1,1]){
    box(g,0x323332,s*2,.032,.14,.42,.064,.42)
    drum(g,0xcd5a25,s*2,.352,.14,.041,.179,.616,12)
    drum(g,0xe3ded4,s*2,.413,.14,.077,.108,.114,12)
  }
  return bake(g)
}

// The sign is on the kerb-facing side of the shelter, never a HUD sprite.
function busPanel(){
  const canvas=document.createElement('canvas')
  canvas.width=1024;canvas.height=96
  const c=canvas.getContext('2d')
  c.fillStyle='#12423d';c.fillRect(0,0,1024,96)
  c.fillStyle='#f3ead1';c.font='600 60px "PingFang SC",sans-serif';c.fillText('杭 州 公 交',47,68)
  c.font='500 31px sans-serif';c.fillText('HANGZHOU PUBLIC TRANSPORT',415,60)
  c.fillStyle='#fac862';c.fillRect(0,86,1024,10)
  const map=new T.CanvasTexture(canvas)
  map.colorSpace=T.SRGBColorSpace
  return new T.Mesh(new T.PlaneGeometry(5.64,.42),new T.MeshBasicMaterial({map}))
}

export function sidewalk(scene,doorways,wet){
  const data=scene.userData
  if(data.software)return
  const events=data.pavementEvents=new Map()
  const part=model=>batch(scene,model.geometry,model.material,280,148,true)
  const platform=part(shelter()),panel=part(busPanel()),table=part(coffee()),bins=part(utilities()),works=part(roadwork())
  for(const e of roads){
    if(e.length<93||/大桥|隧道|立交/.test(e.name))continue
    const sites=[],commercial=/延安路|武林路|解放路|湖滨|庆春路|河坊街|南山路/.test(e.name)
    const draw=(which,t,side,off,y=.243,shift=0)=>{
      const p=along(e,t,side*off)
      which(p.x,y,p.y,1,1,1,0xffffff,-Math.atan2(e.dy,e.dx)+(side>0?Math.PI:0)+shift)
    }
    function site(type,u,side){
      const p=along(e,u,side*14.73)
      if(wet(p.x,p.y)||doorways.get(e.id)?.some(d=>side===d.side&&Math.abs(u-d.u)<12))return
      if(sites.some(v=>side===v.side&&Math.abs(u-v.u)<10))return
      if(type==='bus'){
        draw(platform,u,side,14.45)
        draw(panel,u,side,13.733,2.456)
      }else if(type==='cafe')draw(table,u,side,14.752)
      else if(type==='works')draw(works,u,side,14.34)
      else draw(bins,u,side,14.63)
      sites.push({u,side,type})
    }
    for(const stop of data.busStops?.get(e.id)||[])site('bus',stop.u,stop.side)
    if(e.id===391){
      site('cafe',126,1);site('cafe',142,-1);site('works',251,1);site('bus',332,-1)
    }
    if(e.id%11===2)site('works',e.length*.53,-1)
    for(let u=44+e.id%23;u<e.length-24;u+=93){
      const side=((e.id+Math.floor(u/93))%2?1:-1)
      site(commercial?'cafe':'bin',u,side)
      site('bin',u-6,-side)
    }
    if(sites.length)events.set(e.id,sites)
  }
  for(const place of [platform,panel,table,bins,works])place.finish()
}
