import {along,blocks,places,roads,sights} from '../world.js'
import {hold} from '../lanes.js'
import {randomSource} from './shapes.js'

// Distances in the source lots are signed along the street. Reserve both the
// surveyed building rectangles and the playable entrances before subdividing
// any vacant frontage. No added scenery participates in route finding.
function reservations(){
  const grid=new Map(),span=96
  function each(x,z,dx,dz,visit){
    for(let i=Math.floor((x-dx)/span);i<=Math.floor((x+dx)/span);i++)
      for(let j=Math.floor((z-dz)/span);j<=Math.floor((z+dz)/span);j++)
        if(visit(i+j*256))return true
    return false
  }
  function lot(x,z,w,d,c,s,check=false){
    const a=w*.5,b=d*.5,dx=a*Math.abs(c)+b*Math.abs(s),dz=b*Math.abs(c)+a*Math.abs(s)
    const bounds={x,z,a,b,c,s}
    return each(x,z,dx,dz,id=>{
      if(!check){
        if(!grid.has(id))grid.set(id,[])
        grid.get(id).push(bounds)
        return
      }
      // Four separating axes, in the proposed and neighbouring lot frames.
      for(const p of grid.get(id)||[]){
        const u=p.x-x,v=p.z-z,co=Math.abs(p.c*c+p.s*s),si=Math.abs(p.s*c-p.c*s)
        if(Math.abs(c*u+s*v)<a+p.a*co+p.b*si&&Math.abs(s*u-c*v)<b+p.a*si+p.b*co&&
          Math.abs(p.c*u+p.s*v)<p.a+a*co+b*si&&Math.abs(p.s*u-p.c*v)<p.b+a*si+b*co)return true
      }
    })
  }
  for(const [x,z,w,d,deg] of blocks){
    const angle=deg*Math.PI/180
    lot(x,z,w+1,d+1,Math.cos(angle),Math.sin(angle))
  }
  for(const {a,b,dx,dy,length} of roads)lot((a.x+b.x)*.5,(a.y+b.y)*.5,length+30,32,dx,dy)
  for(const p of places){
    if(p.kind==='sight')continue
    const e=roads[p.edge],r=p.kind==='park'?68:23
    lot(p.x,p.y,r,60,e.dx,e.dy)
  }
  const clearances=[355,335,280,482,362,235,205,335,226,240]
  sights.forEach(({site},i)=>lot(site.x,site.y,clearances[i],clearances[i],1,0))
  return lot
}

export function infill(fronts,wet,onComplete){
  if(!wet)return []
  const lot=reservations(),out=[],rand=randomSource(792)
  for(const [id,at,w,d] of fronts){
    const e=roads[id],p=along(e,Math.abs(at),Math.sign(at)*(16+d/2))
    lot(p.x,p.y,w+1.8,d+1,e.dx,e.dy)
  }
  for(const e of roads){
    const {x,y}=along(e,e.length*.5)
    if(/桥|立交|白堤|机场|平台/.test(e.name)||x<5300&&y>4780&&y<10800)continue
    const commercial=/延安路|平海路|武林路|解放路|庆春路|西湖大道|凤起路|浣纱路|中山中路/.test(e.name)
    const historic=/河坊街|中山南路|十五奎|小河路/.test(e.name)
    const modern=x>8800&&y>4850&&y<8140||x>10800&&y>8600
    const downtown=commercial||historic||modern||x>5280&&x<8700&&y>2990&&y<7760
    const style=historic?1:modern?3:commercial?2:x<5600&&y>5200?4:downtown&&rand()>.46?2:0
    for(const side of [-1,1]){
      if(!downtown&&rand()>.48)continue
      const stop=e.length-Math.max(29,hold(e.b,e)+8)
      for(let u=Math.max(29,hold(e.a,e)+8);u<stop-13;){
        const w=Math.min(stop-u,22+rand()*24),front=16.65+rand()**2*4
        let fit=false
        for(const d of [14.4,8.2]){
          const p=along(e,u+w/2,side*(front+d/2))
          if(lot(p.x,p.y,w+.4,d,e.dx,e.dy,true))continue
          const dry=[-1,0,1].every(i=>[-1,1].every(j=>!wet(p.x+e.dx*i*w*.5-e.dy*j*d*.5,p.y+e.dy*i*w*.5+e.dx*j*d*.5)))
          if(!dry)break
          out.push([e.id,side*(u+w/2),w,d,style,front])
          lot(p.x,p.y,w,d,e.dx,e.dy)
          u+=w+(commercial?.85:2)+rand()**3*(downtown?13:47)
          fit=true
          break
        }
        if(!fit)u+=8
      }
    }
  }
  onComplete?.(lot)
  return out
}
